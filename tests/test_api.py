"""Интеграционные тесты на одноразовых HTTP-портах и БД в памяти."""
import asyncio
import base64
import shutil
import subprocess
import hashlib
import hmac
import json
import secrets
import sys
import time
from datetime import date, timedelta
from pathlib import Path
from urllib.parse import urlencode

import unittest
from http.client import HTTPConnection
from threading import Thread
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server

GUEST = {'X-Guest-Id': secrets.token_hex(16)}


def signed(token, *, age=0, user_id=1234, nickname=None):
    user = {'id': user_id}
    if nickname:
        user['username'] = nickname
    fields = {'user': json.dumps(user), 'query_id': 'ab+c/def=', 'auth_date': str(int(time.time()) - age),
              'signature': secrets.token_urlsafe(64)}
    key = hmac.new(b'WebAppData', token.encode(), hashlib.sha256).digest()
    lines = '\n'.join(f'{k}={v}' for k, v in sorted(fields.items()))
    digest = hmac.new(key, lines.encode(), hashlib.sha256).hexdigest()
    return urlencode(dict(fields, hash=digest))


def start(revision=0, mode='daily', hero='keeper', ascension=0):
    return dict(revision=revision, mode=mode, hero=hero, ascension=ascension)


def state(ticket, total=3, phase='result', won=False):
    history = []
    for i in range(total):
        nodes = server.tower(ticket['seed'], i // 15 + 1)
        options = [n for n in nodes.values() if n['y'] == 1] if i % 15 == 0 else [
            nodes[key] for key in nodes[history[-1]['id']]['next']]
        choice = max(options, key=lambda n: (n['type'] == 'fight', n['x']))
        history.append(dict(id=choice['id'], type=choice['type']))
    act = max(0, total - 1) // 15 + 1
    fights = [n for n in (history[:-1] if phase == 'battle' else history)
              if n['type'] in ('fight', 'elite', 'boss')]
    counters = dict(fights=len(fights), bosses=sum(n['type'] == 'boss' for n in fights),
                    elites=sum(n['type'] == 'elite' for n in fights), perfect=0)
    return dict(ticket, act=act, floor=total - (act - 1) * 15, totalFloor=total, phase=phase,
                won=won, hp=44, maxHp=70, gold=12, history=history, stats=counters,
                deck=[dict(id='strike', gold=True)], relics=['charm'], potions=[],
                battle={'hand': [{'id': 'strike'}]} if phase == 'battle' else None)


class Session:
    def __init__(self, client=None, address=None):
        self.client = client
        self.address = address

    async def request(self, path, payload=None, headers=None):
        method = 'GET' if payload is None else 'POST'
        headers = dict(GUEST if headers is None else headers)
        if self.address:
            with_connection = HTTPConnection(*self.address, timeout=4)
            try:
                content = None if payload is None else json.dumps(payload).encode()
                headers['Content-Type'] = 'application/json'
                with_connection.request(method, path, content, headers)
                result = with_connection.getresponse()
                return result.status, result.read()
            finally:
                with_connection.close()
        async with self.client.request(method, path, json=payload, headers=headers) as res:
            return res.status, await res.read()

    async def api(self, action, payload=None, headers=None, status=200):
        code, raw = await self.request('/api/' + action, payload, headers)
        data = json.loads(raw)
        assert code == status, data
        return data


def exercise(test, token=''):
    with server.local_server(':memory:', '127.0.0.1', 0, token) as httpd:
        worker = Thread(target=httpd.serve_forever, args=(.01,), daemon=True)
        worker.start()
        try:
            asyncio.run(test(Session(address=httpd.server_address)))
        finally:
            httpd.shutdown()
            worker.join()
    if server.web is not None:
        from aiohttp.test_utils import TestClient, TestServer

        async def execute():
            async with TestClient(TestServer(server.create_app(':memory:', token=token))) as client:
                await test(Session(client))
        asyncio.run(execute())


class TestAPI(unittest.TestCase):
    def test_authentication(self):
        token = secrets.token_urlsafe(32)
        raw = signed(token, nickname='tavern_guest')
        assert server.telegram_identity(raw, token) == ('tg:1234', '@tavern_guest')
        assert server.telegram_identity(signed(token), token)[1].startswith('Странник')
        for invalid in [raw + '&query_id=extra', raw.replace('1234', '4321'),
                        signed(token, age=86410), signed(token, age=-130), signed(token, user_id=True),
                        signed(secrets.token_hex(16)), raw[:-3], '', 'hash=abc']:
            with self.assertRaises(server.Refusal):
                server.telegram_identity(invalid, token)


    def test_separated_guest_and_telegram(self):
        token = secrets.token_urlsafe(32)
        tg = {'X-Telegram-Init-Data': signed(token, nickname='spire_member')}

        async def flow(s):
            await s.api('profile', headers={'X-Telegram-Init-Data': 'user=bad', **GUEST}, status=401)
            await s.api('profile', headers={**GUEST, 'X-Forwarded-For': '127.0.0.1'}, status=401)
            assert not (await s.api('profile', headers=tg))['guest']
            assert (await s.api('profile'))['guest']
            ticket = await s.api('start', start(), tg)
            await s.api('finish', dict(run=state(ticket), revision=1), tg)
            assert not (await s.api('top'))['items']
            top = (await s.api('top', headers=tg))['items'][0]
            assert top['name'] == '@spire_member' and top['me']
        exercise(flow, token)


    def test_daily_seed(self):
        today = server.day()
        tomorrow = (date.fromisoformat(today) + timedelta(days=1)).isoformat()
        seed = hashlib.sha256(today.encode()).hexdigest()
        assert server.daily_seed(today) == seed != server.daily_seed(tomorrow)

        async def flow(s):
            today_hero = server.HEROES[int(seed[:8], 16) % 3]
            assert (await s.api('profile'))['dailyHero'] == today_hero
            first = await s.api('start', start())
            second = await s.api('start', start(1, hero='chrono'))
            third = await s.api('start', start(2, mode='normal'))
            assert first['seed'] == second['seed'] == seed != third['seed']
            assert first['runId'] != second['runId']
            assert first['hero'] == second['hero'] == today_hero
        exercise(flow)


    def test_save_reload_revision(self):
        async def flow(s):
            assert (await s.api('profile'))['revision'] == 0
            ticket = await s.api('start', start())
            snapshot = state(ticket, 1, 'battle')
            payload = dict(run=snapshot, revision=1)
            assert (await s.api('save', payload))['revision'] == 2
            loaded = await s.api('profile')
            assert loaded['run'] == snapshot and loaded['revision'] == 2
            await s.api('save', payload, status=409)
            await s.api('save', dict(run=state(ticket, 0), revision=2), status=409)
            await s.api('finish', dict(run=snapshot, revision=2), status=422)
            assert (await s.api('profile', headers={'X-Guest-Id': secrets.token_hex(16)}))['run'] is None
        exercise(flow)


    def test_anti_cheat(self):
        async def flow(s):
            await s.api('start', start(mode='normal', ascension=1), status=400)
            ticket = await s.api('start', start())
            run = state(ticket)
            for change, code in [({'seed': 'bad'}, 422), ({'hero': next(h for h in server.HEROES if h != ticket['hero'])}, 422),
                                 ({'score': 9999999}, 422), ({'won': True}, 422),
                                 ({'history': []}, 422), ({'floor': 42}, 400), ({'hp': True}, 400),
                                 ({'stats': dict(run['stats'], perfect=42)}, 400),
                                 ({'stats': dict(run['stats'], fights=0)}, 422)]:
                await s.api('finish', dict(run={**run, **change}, revision=1), status=code)
            assert not (await s.api('top'))['items']
        exercise(flow)


    def test_normal_unlocks_and_finish_retry(self):
        async def flow(s):
            for i, hero in enumerate(server.HEROES):
                ticket = await s.api('start', start(2 * i, 'normal', hero, i))
                run = state(ticket, 45, won=True)
                data = dict(run=run, revision=ticket['revision'])
                finished = await s.api('finish', data)
                assert finished == await s.api('finish', data)
                profile = finished['profile']
                assert profile['ascension'] == profile['wins'] == profile['runs'] == i + 1
                assert hero in profile['unlocks'] and 'strike' in profile['cards']
                base = 45 * 50 + 20 * run['stats']['fights'] + 70 * run['stats']['elites'] + 3 * 200 + 1000
                assert finished['score'] == base * (10 + i) // 10
            assert 'trio' in profile['achievements']
            assert (await s.api('profile'))['run'] is None
            assert not (await s.api('top'))['items']
            assert len((await s.api('top?period=week'))['items']) == 1
        exercise(flow)


    def test_top_periods(self):
        day_patch = patch.object(server, 'day')
        current = day_patch.start()
        self.addCleanup(day_patch.stop)

        async def flow(s):
            current.return_value = '2026-01-04'
            for guest, heights in [(GUEST, [3, 5, 1]), ({'X-Guest-Id': secrets.token_hex(16)}, [6])]:
                for i, height in enumerate(heights):
                    ticket = await s.api('start', start(2 * i), guest)
                    await s.api('finish', dict(revision=2 * i + 1, run=state(ticket, height)), guest)
            top = (await s.api('top?period=day'))['items']
            assert [r['floor'] for r in top] == [6, 5]
            assert top[1]['me'] and not top[0]['me']
            current.return_value = '2026-01-05'
            assert not (await s.api('top?period=week'))['items']
            assert not (await s.api('top?period=day'))['items']
            assert (await s.api('top?period=all'))['items'] == top
            await s.api('top?period=invalid', status=400)
        exercise(flow)


    def test_static_private_paths(self):
        async def flow(s):
            for path in ('/.env', '/data/spire.db', '/assets/.env', '/assets/..%5cserver.py'):
                status, _ = await s.request(path)
                assert status == 404
        exercise(flow)


    def test_bot_start_and_top_without_network(self):
        replies = []

        class Reply:
            def __init__(self, value):
                self.value = value

            async def __aenter__(self):
                return self

            async def __aexit__(self, *args):
                pass

            async def json(self):
                return {'ok': True, 'result': self.value}

        class OfflineChat(Reply):
            def post(self, url, json, allow_redirects):
                if url.endswith('/getUpdates'):
                    if json['offset']:
                        raise asyncio.CancelledError
                    return Reply([dict(update_id=index, message={
                        'chat': {'id': 42, 'type': 'private'}, 'text': command
                    }) for index, command in enumerate(['/start', '/top', '/unknown'], 1)])
                assert url.endswith('/sendMessage')
                replies.append(json)
                return Reply(True)

        replacements = patch.multiple(server, create=True, web=object(), ClientSession=lambda **kw: OfflineChat(None),
                                      ClientTimeout=lambda **kw: None, ClientError=OSError)
        replacements.start()
        self.addCleanup(replacements.stop)
        db = server.Store(':memory:')
        try:
            ticket = db.request('tg:42', '@knight', 'start', start())
            db.request('tg:42', '@knight', 'finish', dict(run=state(ticket), revision=1))
            with self.assertRaises(asyncio.CancelledError):
                asyncio.run(server.bot_loop(db, secrets.token_hex(16), 'https://example.test'))
            assert len(replies) == 2
            button = replies[0]['reply_markup']['inline_keyboard'][0][0]
            assert button == {'text': '⚔️ Войти в Шпиль Таверны', 'web_app': {'url': 'https://example.test'}}
            assert '1. @knight — ' in replies[1]['text']
        finally:
            db.close()


    @unittest.skipUnless(shutil.which('node'), 'Для сравнения с браузерным генератором нужен Node.js')
    def test_map_matches_engine(self):
        source = """
          import {makeMap} from './docs/js/engine.mjs'
          for (let i=0;i<64;i++){
            const data={seed:'spire-'+i,act:1+i%4}
            makeMap(data)
            console.log(JSON.stringify(data))
          }
        """
        lines = subprocess.check_output(['node', '--input-type=module', '-e', source], cwd=server.ROOT)
        for line in lines.splitlines():
            data = json.loads(line)
            expected = list(server.tower(data['seed'], data['act']).values())
            self.assertEqual(expected, data['map'])

    def test_same_level_forgery(self):
        async def flow(s):
            ticket = await s.api('start', start())
            run = state(ticket)
            run['history'][0]['type'] = 'elite'
            run['stats']['elites'] = 1
            await s.api('finish', dict(run=run, revision=1), status=422)
        exercise(flow)

    def test_prepare_and_expire_share(self):
        events = []

        class FakeTelegram:
            async def __aenter__(self):
                return self

            async def __aexit__(self, *exc):
                pass

            def post(self, url, json, allow_redirects):
                assert url.endswith('/savePreparedInlineMessage')
                events.append(json)
                return self

            async def json(self):
                return {'ok': True, 'result': {'id': 'shared-photo'}}

        async def flow():
            vault = server.Shares()
            data = dict(png=base64.b64encode((server.ROOT / 'docs/assets/hsregina-avatar.png').read_bytes()).decode(),
                        jpeg=base64.b64encode(b'\xff\xd8\xffabc\xff\xd9').decode())
            with self.assertRaises(server.Refusal):
                vault.add('guest:1', data, 'https://example.test')
            with self.assertRaises(server.Refusal):
                vault.add('tg:42', dict(data, png='not an image'), 'https://example.test')
            result = await server.prepare_share(vault, 'tg:42', data, secrets.token_hex(16), 'https://example.test')
            key = result['url'].rsplit('/', 1)[-1].removesuffix('.png')
            assert result['id'] == 'shared-photo' and events[0]['user_id'] == 42
            assert events[0]['result']['photo_url'] == 'https://example.test/share/' + key + '.jpg'
            assert vault.get(key, 'png') == base64.b64decode(data['png'])
            assert vault.get(key, 'jpg') == base64.b64decode(data['jpeg'])
            with self.assertRaises(server.Refusal):
                vault.add('tg:42', data, 'https://example.test')
            with patch.object(server.time, 'monotonic', return_value=time.monotonic() + 901):
                with self.assertRaises(server.Refusal):
                    vault.get(key, 'png')

        with patch.multiple(server, create=True, web=object(), ClientSession=lambda **kw: FakeTelegram(),
                            ClientTimeout=lambda **kw: None, ClientError=OSError):
            asyncio.run(flow())


    @unittest.skipUnless(shutil.which('node'), 'Для прохождения движком нужен Node.js')
    def test_engine_campaigns_over_http(self):
        # Играем реальными картами. Сеть может объединять действия внутри одной фазы.
        script = """
          import {decide} from './tests/simulate_balance.mjs'
          import {createRun,act,score,canShard,available} from './docs/js/engine.mjs'
          import {readFileSync} from 'node:fs'
          const s = createRun(JSON.parse(readFileSync(0,'utf8')))
          const log = () => console.log(JSON.stringify({run:s, score:score(s)}))
          log()
          for (let n=0;s.phase!=='result';n++) {
            if(n>5500)throw Error('campaign overrun')
            const before=s.phase
            let choice=decide(s)
            if(process.argv[1]==='shards'){
              if(s.phase==='map'){
                const elite=available(s).find(node=>node.type==='elite')
                if(elite&&canShard(s,'elite'))choice={type:'node',id:elite.id,empowered:true}
              }else if(canShard(s))choice={type:'shard'}
            }
            act(s,choice)
            if(s.phase!==before || n%25===0)log()
          }
        """

        async def flow(s):
            revision = 0
            for i, hero in enumerate(server.HEROES * 2):
                challenge = 'normal' if i < 3 else 'shards'
                key = f'tavern-test-{(0,4,0)[i]}' if i < 3 else f'case{(0,3,2)[i-3]}'
                seed = hashlib.sha256(key.encode()).hexdigest()
                with patch.object(server.secrets, 'token_hex', return_value=seed):
                    ticket = await s.api('start', start(revision, 'normal', hero))
                revision = ticket['revision']
                states = subprocess.check_output(
                    ['node', '--input-type=module', '-e', script, challenge], cwd=server.ROOT,
                    input=json.dumps(ticket).encode(), timeout=20)
                for frame in states.splitlines():
                    data = json.loads(frame)
                    done = data['run']['phase'] == 'result'
                    response = await s.api('finish' if done else 'save', dict(revision=revision, **data))
                    revision = response['revision']
                    if done:
                        assert response['score'] == data['score']
                assert done
            profile = (await s.api('profile'))['profile']
            assert profile['runs'] == 6 and profile['best'] > 0 and profile['crown']
        exercise(flow)


    def test_https_transport_without_network(self):
        class Connection:
            def __init__(self, host, timeout):
                assert host == 'api.telegram.org'
                assert timeout == 10

            def request(self, method, path, body, headers):
                assert method == 'POST' and path.endswith('/getUpdates')
                assert json.loads(body) == {'offset': 42}
                assert headers['Content-Type'] == 'application/json'

            def getresponse(self):
                return self

            def read(self):
                return b'{"ok":true,"result":[]}'

            def close(self):
                pass

        with patch.multiple(server, web=None, HTTPSConnection=Connection):
            data = asyncio.run(server.telegram_request(secrets.token_hex(16), 'getUpdates', {'offset': 42}, 10))
            assert data == []


    def test_share_http_with_authenticated_user(self):
        token = secrets.token_hex(16)
        telegram = {'X-Telegram-Init-Data': signed(token)}
        png = (server.ROOT / 'docs/assets/hsregina-avatar.png').read_bytes()
        encoded = {'png': base64.b64encode(png).decode(),
                   'jpeg': base64.b64encode(b'\xff\xd8\xffabc\xff\xd9').decode()}

        async def handler(s):
            await s.api('share', encoded, status=403)
            share = await s.api('share', encoded, headers=telegram)
            assert share['id'] == 'share-key'
            path = share['url'].removeprefix('https://example.test')
            status, received = await s.request(path)
            assert status == 200 and received == png
            status, received = await s.request(path.replace('.png', '.jpg'))
            assert status == 200 and received == base64.b64decode(encoded['jpeg'])

        with patch.object(server, 'bot_loop'), patch.object(
            server, 'telegram_request', return_value={'id': 'share-key'}
        ):
            with server.local_server(':memory:', '127.0.0.1', 0, token, 'https://example.test') as httpd:
                worker = Thread(target=httpd.serve_forever, args=(.01,), daemon=True)
                worker.start()
                try:
                    asyncio.run(handler(Session(address=httpd.server_address)))
                finally:
                    httpd.shutdown()
                    worker.join()
            if server.web is not None:
                from aiohttp.test_utils import TestClient, TestServer

                async def run():
                    app = server.create_app(':memory:', token=token, public_url='https://example.test')
                    async with TestClient(TestServer(app)) as client:
                        await handler(Session(client))
                asyncio.run(run())


    def test_secret_act_and_crown(self):
        def campaign(ticket):
            # Сохраняем один достижимый путь на каждый узел и набор посещённых комнат.
            paths = {('', frozenset()): []}
            for position in range(46):
                nodes = server.tower(ticket['seed'], position // 15 + 1)
                step = {}
                for (prev, visited), history in paths.items():
                    choices = ([n for n in nodes.values() if n['y'] == 1] if position % 15 == 0
                               else [nodes[uid] for uid in nodes[prev]['next']])
                    for node in choices:
                        kind = node['type']
                        entry = dict(id=node['id'], type=kind)
                        if kind == 'elite' and 'elite' not in visited:
                            entry['empowered'] = True
                        visited_now = visited | ({kind} if kind in ('rest', 'shop', 'elite') else set())
                        step[(entry['id'], visited_now)] = history + [entry]
                paths = step
            history = next(h for (_, visited), h in paths.items() if len(visited) == 3)
            shards = list(dict.fromkeys(n['type'] for n in history if n['type'] in ('rest', 'shop', 'elite')))
            stats = dict(fights=sum(n['type'] in ('fight', 'elite', 'boss') for n in history),
                         elites=sum(n['type'] == 'elite' for n in history), bosses=4, perfect=2)
            return dict(state(ticket, 46, won=True), history=history, shards=shards, trueEnding=True, stats=stats)

        async def flow(s):
            ticket = await s.api('start', start())
            won = campaign(ticket)
            for changed in [dict(shards=['shop','rest']),dict(shards=['rest','shop','shop']),
                            dict(trueEnding=False),dict(history=[{k:v for k,v in entry.items() if k != 'empowered'}
                                                                for entry in won['history']])]:
                await s.api('finish', dict(run={**won, **changed}, revision=1), status=422)
            before = dict(won, totalFloor=45, floor=0, phase='map', won=False, trueEnding=False,
                          history=won['history'][:-1], stats=dict(won['stats'], fights=won['stats']['fights']-1, bosses=3))
            await s.api('save', dict(run=before, revision=1))
            battle = dict(before, totalFloor=46, floor=1, phase='battle', history=won['history'])
            await s.api('save', dict(run=battle, revision=2))
            finished = await s.api('finish', dict(run=won, revision=3))
            assert finished['profile']['crown'] and 'trueEnd' in finished['profile']['achievements']
            ticket = await s.api('start', start(4))
            second = await s.api('finish',dict(run=state(ticket), revision=5))
            assert second['profile']['achievements'].count('trueEnd') == 1
            leader = (await s.api('top'))['items'][0]
            assert leader['floor'] == 46 and leader['crown']
        exercise(flow)
