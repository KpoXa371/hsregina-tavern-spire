"""Интеграционные тесты на одноразовых HTTP-портах и БД в памяти."""
import asyncio
import base64
import shutil
import subprocess
import hashlib
import hmac
import json
import secrets
import sqlite3
import tempfile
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


def signed(token, *, age=0, user_id=1234, nickname=None, first_name=None):
    user = {'id': user_id}
    if first_name:
        user['first_name'] = first_name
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
    ascension = ticket['ascension'] if ticket.get('version') == 3 else 0
    act, floor = 1, 0
    for i in range(total):
        act, floor = server.floor_at(i, ascension)
        nodes = server.tower(ticket['seed'], act, ascension, ticket.get('layout', 3))
        options = [n for n in nodes.values() if n['y'] == 1] if floor == 1 else [
            nodes[key] for key in nodes[history[-1]['id']]['next']]
        choice = max(options, key=lambda n: (n['type'] == 'fight', n['x']))
        history.append(dict(id=choice['id'], type=choice['type']))
    fights = [n for n in (history[:-1] if phase == 'battle' else history)
              if n['type'] in ('fight', 'elite', 'boss')]
    counters = dict(fights=len(fights), bosses=sum(n['type'] == 'boss' for n in fights),
                    elites=sum(n['type'] == 'elite' for n in fights), perfect=0)
    return dict(ticket, act=act, floor=floor, totalFloor=total, phase=phase,
                won=won, hp=44, maxHp=70, gold=12, history=history, stats=counters,
                deck=[dict(id='strike', gold=True)], relics=['charm'], potions=[],
                battle={'hand': [{'id': 'strike'}]} if phase == 'battle' else None)


def secret_state(ticket):
    # Сохраняем один достижимый путь на каждый узел и набор посещённых комнат.
    paths = {('', frozenset()): []}
    ascension = ticket.get('ascension', 0)
    total = 47 if ascension == 15 else 46
    for position in range(total):
        act, floor = server.floor_at(position, ascension)
        nodes = server.tower(ticket['seed'], act, ascension)
        step = {}
        for (prev, visited), history in paths.items():
            choices = ([n for n in nodes.values() if n['y'] == 1] if floor == 1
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
                 elites=sum(n['type'] == 'elite' for n in history), bosses=total - 42, perfect=2)
    return dict(state(ticket, total, won=True), history=history, shards=shards, trueEnding=True, stats=stats)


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
        assert server.telegram_identity(raw, token) == ('tg:1234', server.wanderer('tg:1234'))
        assert server.telegram_identity(signed(token), token)[1].startswith('Странник')
        for invalid in [raw + '&query_id=extra', raw.replace('1234', '4321'),
                        signed(token, age=86410), signed(token, age=-130), signed(token, user_id=True),
                        signed(secrets.token_hex(16)), raw[:-3], '', 'hash=abc']:
            with self.assertRaises(server.Refusal):
                server.telegram_identity(invalid, token)


    def test_game_name_rules(self):
        key = 'tg:1234'
        fallback = 'Странник ' + hashlib.sha256(key.encode()).hexdigest()[:6]
        for name in ('', None, [], {}, 23, 'X', 'x' * 25, '@ Ё', '_-', '@@Echo', 'Ё\nлка',
                     'Ник\tник', '\u200bКто', 'Ё\u202eж', '<Игрок>', 'Игрок!', '🎲', '123\u00a0456',
                     '\x00Искра', 'foo@bar', 't.me/sky', 'httPS', 'abcHTTPabc', 'πt', '東京'):
            assert server.game_name(key, name) == fallback, repr(name)
        for raw, expected in [('  @  Ёж   и  ёлка-1_2  ', 'Ёж и ёлка-1_2'), ('04', '04'),
                              ('Я_' * 12, 'Я_' * 12), ('@Atlas', 'Atlas')]:
            assert server.game_name(key, raw) == expected

    def test_anonymous_telegram_profile(self):
        token = secrets.token_urlsafe(32)
        expected = server.telegram_identity(signed(token), token)
        for raw in [signed(token, first_name='Искра'),
                    signed(token, nickname='spire_member', first_name='Искра')]:
            assert server.telegram_identity(raw, token) == expected
        assert server.telegram_identity(signed(token, user_id=1235), token)[1] != expected[1]

    def test_renaming_keeps_previous_score(self):
        token = secrets.token_urlsafe(32)
        tg = {'X-Telegram-Init-Data': signed(token, nickname='private_name', first_name='Личное')}

        async def flow(s):
            for headers in (GUEST, tg):
                old = (await s.api('profile', headers=headers))['profile']['name']
                self.assertRegex(old, r'^Странник [0-9a-f]{6}$')
                first = await s.api('start', start(), headers)
                finished = state(first, 3)
                await s.api('save', dict(run=finished, revision=1), headers)
                result = await s.api('finish', dict(run=dict(finished, displayName='@Ёж   23'), revision=2), headers)
                assert result['profile']['name'] == 'Ёж 23'
                next_ticket = await s.api('start', start(3, 'normal'), headers)
                second = dict(run=state(next_ticket, 1), revision=4, displayName='Ворон_2')
                await s.api('finish', second, headers)
                assert (await s.api('profile', headers=headers))['profile']['name'] == 'Ворон_2'
                for period in ('day', 'week', 'all'):
                    item, = (await s.api('top?period=' + period, headers=headers))['items']
                    assert item['score'] == result['score'] and item['name'] == 'Ворон_2'
                assert 'private_name' not in server.pack(item)
                assert 'Личное' not in server.pack(item)
        exercise(flow, token)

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
            assert top['name'] == server.wanderer('tg:1234') and top['me']
        exercise(flow, token)


    def test_daily_seed(self):
        assert server.HEROES == ('keeper', 'chrono', 'alchemist', 'mech', 'pack', 'pirate', 'dragon', 'murloc')
        # Те же контрольные даты, что и у клиента и PostgreSQL.
        for day, hero in [(1, 'dragon'), (2, 'pack'), (3, 'keeper'), (4, 'mech'), (6, 'chrono'), (10, 'murloc'), (20, 'pirate'), (26, 'alchemist')]:
            assert server.daily_hero(f'2026-01-{day:02d}') == hero
        today = server.day()
        tomorrow = (date.fromisoformat(today) + timedelta(days=1)).isoformat()
        seed = hashlib.sha256(today.encode()).hexdigest()
        assert server.daily_seed(today) == seed != server.daily_seed(tomorrow)

        async def flow(s):
            today_hero = server.HEROES[int(seed[:8], 16) % len(server.HEROES)]
            assert (await s.api('profile'))['dailyHero'] == today_hero
            first = await s.api('start', start())
            second = await s.api('start', start(1, hero='chrono'))
            third = await s.api('start', start(2, mode='normal'))
            assert first['seed'] == second['seed'] == seed != third['seed']
            assert first['runId'] != second['runId']
            assert first['hero'] == second['hero'] == today_hero
        exercise(flow)

    def test_pack_and_murloc_daily_ranking(self):
        async def flow(s):
            ticket = await s.api('start', start())
            assert ticket['hero'] == hero
            done = await s.api('finish', dict(run=state(ticket, 45, won=True), revision=1))
            assert done['profile']['heroAscension'][hero] == 0
            for period in ('day', 'week', 'all'):
                entry, = (await s.api('top?period=' + period))['items']
                assert entry['hero'] == hero and entry['score'] == done['score']

        for day, hero in [('2026-01-02', 'pack'), ('2026-01-10', 'murloc')]:
            with patch.object(server, 'day', return_value=day):
                exercise(flow)

    def test_loadout_after_migration(self):
        with tempfile.TemporaryDirectory(dir=server.ROOT) as folder:
            filename = Path(folder) / 'legacy.db'
            db = sqlite3.connect(filename)
            try:
                db.execute("""
                    CREATE TABLE results(
                        run_id TEXT PRIMARY KEY, player TEXT NOT NULL, played_on TEXT NOT NULL,
                        mode TEXT NOT NULL, hero TEXT NOT NULL, floor INTEGER NOT NULL,
                        score INTEGER NOT NULL, win INTEGER NOT NULL, finished INTEGER NOT NULL,
                        ascension INTEGER NOT NULL DEFAULT 0
                    )
                """)
                db.execute('CREATE TABLE players(player TEXT PRIMARY KEY, name TEXT NOT NULL, '
                           'profile TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 0, ticket TEXT, state TEXT)')
                db.execute('INSERT INTO players(player,name,profile) VALUES(?,?,?)',
                           ('tg:123', 'Личное', server.pack(server.fresh_profile('Личное'))))
                db.execute("INSERT INTO results VALUES('before','tg:123',?,'daily','keeper',3,170,0,1,0)",
                           (server.day(),))
                db.commit()
            finally:
                db.close()
            for i in range(2):
                store = server.Store(filename)
                try:
                    expected = 'Лисёнок' if i else server.wanderer('tg:123')
                    assert store.top('tg:123', 'all')['items'][0]['name'] == expected
                    profile = store.request('tg:123', '@spire_member', 'profile', {})['profile']
                    assert profile['name'] == expected
                    assert 'Личное' not in store.db.execute('SELECT profile FROM players').fetchone()[0]
                    for period in ('day', 'week', 'all'):
                        item, = store.top('tg:123', period)['items']
                        assert item['score'] == 170 and item['loadout'] is None and item['name'] == expected
                    if not i:
                        ticket = store.request('tg:123', '@spire_member', 'start', start(mode='normal'))
                        store.request('tg:123', '@spire_member', 'finish',
                                      dict(run=dict(state(ticket, 1), displayName='Лисёнок'), revision=1))
                finally:
                    store.close()

    def test_loadout_rankings(self):
        async def flow(s):
            card = dict(id='strike', gold=True, triplet=False)
            first = dict(build=None, deckSize=1, cards=[card], relics=['charm'])
            best = dict(first, build='bastion', cards=[dict(card, triplet=True)], title='hotStreak')
            for index, (mode, floor, snapshot) in enumerate([
                    ('daily', 1, None), ('daily', 3, first), ('normal', 8, best), ('daily', 2, None)]):
                ticket = await s.api('start', start(2 * index, mode))
                run = state(ticket, floor)
                payload = dict(run=run, revision=ticket['revision'])
                if mode == 'normal':
                    run['deck'] = best['cards']
                    payload['loadout'] = snapshot
                else:
                    run['loadout'] = snapshot
                done = await s.api('finish', payload)
                assert done == await s.api('finish', payload)
                if not index:
                    assert (await s.api('top'))['items'][0]['loadout'] is None
            for period in ('day', 'week', 'all'):
                item, = (await s.api('top?period=' + period))['items']
                assert item['loadout'] == (first if period == 'day' else best)
                assert 'deck' not in item and 'state' not in item and 'seed' not in item
        with patch.object(server, 'day', return_value='2026-01-05'):
            exercise(flow)

    def test_loadout_validation(self):
        card = dict(id='bash_2', gold=False, triplet=True)
        reference = dict(build='bastion', deckSize=13, cards=[card], relics=['ironVeil'])
        invalid = [False, 'x', [], {}, dict(reference, displayName='secret'),
                   {k: v for k, v in reference.items() if k != 'build'}]
        for key, values in [
            ('build', [False, '!', 'a' * 41, 'a-F', 'a\n']),
            ('title', [None, False, {}, [], 'x' * 41, '<svg>', '__proto__', 'fakeTitle']),
            ('deckSize', [None, False, '3', 0, 1000, 0.1]),
            ('cards', [None, {}, [None], [card] * 5, [dict(card, triplet=1)], [dict(card, gold='true')],
                       [dict(card, id='💜')], [dict(card, extra=0)], [dict(id='bash', gold=True)]]),
            ('relics', [False, ['bone'] * 25, [False], [''], ['<unsafe>'], ['имя'], ['a' * 41]])
        ]:
            invalid.extend(dict(reference, **{key: v}) for v in values)
        for snapshot in invalid:
            with self.subTest(snapshot=snapshot), self.assertRaises(server.Refusal):
                server.validate_loadout(snapshot)
        server.validate_loadout(dict(reference, build='A' * 40, deckSize=999, cards=[card] * 4, relics=['x' * 40] * 24))
        for title in ['classic', *server.TITLES]:
            server.validate_loadout(dict(reference, title=title))

        async def flow(s):
            ticket = await s.api('start', start())
            run = state(ticket)
            await s.api('finish', dict(run=dict(run, loadout=invalid[-1]), revision=1), status=422)
            await s.api('finish', dict(run=run, loadout=invalid[0], revision=1), status=422)
            assert not (await s.api('top'))['items']
            saved = await s.api('save', dict(run=run, revision=1))
            late = dict(run, loadout=reference)
            await s.api('finish', dict(run=dict(late, gold=55), revision=saved['revision']), status=409)
            await s.api('finish', dict(run=late, revision=saved['revision']))
            assert (await s.api('top'))['items'][0]['loadout'] == reference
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
                ticket = await s.api('start', start(2 * i, 'normal', hero, 0))
                run = state(ticket, 45, won=True)
                data = dict(run=run, revision=ticket['revision'])
                finished = await s.api('finish', data)
                assert finished == await s.api('finish', data)
                profile = finished['profile']
                assert profile['wins'] == profile['runs'] == i + 1
                assert profile['ascension'] == profile['heroAscension'][hero] == 1
                assert sum(profile['heroAscension'].values()) == i + 1
                assert ('squad' in profile['achievements']) == (i >= 3)
                assert ('fellowship' in profile['achievements']) == (i >= 4)
                assert ('seven' in profile['achievements']) == (i >= 6)
                assert ('surf' in profile['achievements']) == ('murloc' in profile['unlocks'])
                assert hero in profile['unlocks'] and 'strike' in profile['cards']
                base = 45 * 50 + 20 * run['stats']['fights'] + 70 * run['stats']['elites'] + 3 * 200 + 1000
                assert finished['score'] == base
            assert 'trio' in profile['achievements']
            assert (await s.api('profile'))['run'] is None
            assert not (await s.api('top'))['items']
            assert len((await s.api('top?period=week'))['items']) == 1
        exercise(flow)


    def test_v2_profile_and_route_migration(self):
        p = server.fresh_profile('Старый профиль')
        del p['heroAscension'], p['peak']
        p.update(unlocks=['keeper', 'chrono'], ascension=4)
        server.migrate_profile(p)
        assert p['heroAscension'] == dict(keeper=4, chrono=4, alchemist=0, mech=0, pack=0, pirate=0, dragon=0, murloc=0)
        assert not p['peak']
        ticket = dict(mode='normal', hero='chrono', ascension=4, seed='v2', runId='legacy')
        run = state(ticket, 45, won=True)
        score = server.validate(run, ticket, None)
        server.record(p, run, score)
        assert p['heroAscension'] == dict(keeper=4, chrono=5, alchemist=0, mech=0, pack=0, pirate=0, dragon=0, murloc=0)

    def test_v3_profile_migration(self):
        p = server.fresh_profile('Странник')
        old = dict(keeper=4, chrono=10, alchemist=15, mech=3)
        p.update(heroAscension=old.copy(), achievements=['squad', 'peak'], peak=True)
        server.migrate_profile(p)
        assert p['heroAscension'] == dict(old, pack=0, pirate=0, dragon=0, murloc=0)
        p['heroAscension']['pack'] = 7
        server.migrate_profile(p)
        assert p['heroAscension'] == dict(old, pack=7, pirate=0, dragon=0, murloc=0)
        assert p['peak'] and p['ascension'] == 15
        assert p['achievements'] == ['squad', 'peak']

    def test_v52_wardrobe(self):
        old = server.fresh_profile('Странник')
        old.update(unlocks=['pirate', 'dragon'], bestStreak=3)
        for _ in range(2):
            server.migrate_profile(old)
            assert old['achievements'] == ['armada', 'drake', 'hotStreak']
        fresh = server.fresh_profile('Гость')
        for index, hero in enumerate(('dragon', 'keeper', 'pirate', 'pirate')):
            ticket = dict(mode='normal', hero=hero, ascension=0, seed='v52', runId=str(index))
            win = index < 3
            server.record(fresh, state(ticket, 45 if win else 1, won=win), 100)
            assert ('hotStreak' in fresh['achievements']) == (index >= 2)
        assert fresh['streak'] == 0 and fresh['bestStreak'] == 3
        assert {'armada', 'drake', 'hotStreak'} <= set(fresh['achievements'])

    def test_individual_ascension_and_double_boss(self):
        async def flow(s):
            revision = 0
            for level in range(16):
                await s.api('start', start(revision, 'normal', 'chrono', 1), status=400)
                await s.api('start', start(revision, 'normal', 'keeper', level + 1), status=400)
                ticket = await s.api('start', start(revision, 'normal', 'keeper', level))
                revision = ticket['revision']
                if level in (0, 10, 11, 15):
                    slots = 3 if level >= 11 else 4
                    full = dict(state(ticket, 1, 'battle'), potions=['fire'] * slots, obtainedRelics=['potionBag'])
                    await s.api('save', dict(run=full, revision=revision), status=400)
                    full['relics'].append('potionBag')
                    excess = dict(full, potions=['fire'] * (slots + 1))
                    await s.api('save', dict(run=excess, revision=revision), status=400)
                    revision = (await s.api('save', dict(run=full, revision=revision)))['revision']
                if level == 15:
                    short = state(ticket, 45, won=True)
                    await s.api('finish', dict(run=short, revision=revision), status=422)
                    short.update(won=False, phase='map')
                    saved = await s.api('save', dict(run=short, revision=revision))
                    revision = saved['revision']
                    battle = state(ticket, 46, phase='battle')
                    assert battle['history'][-1]['id'] == 'a3f16x2'
                    saved = await s.api('save', dict(run=battle, revision=revision))
                    revision = saved['revision']
                run = state(ticket, 46 if level == 15 else 45, won=True)
                done = await s.api('finish', dict(run=run, revision=revision))
                revision = done['revision']
                p, stats = done['profile'], run['stats']
                base = (run['totalFloor'] * 50 + stats['fights'] * 20 + stats['elites'] * 70
                        + stats['bosses'] * 200 + 1000)
                assert done['score'] == base * (100 + 10 * level) // 100
                assert p['heroAscension']['keeper'] == p['ascension'] == min(15, level + 1)
                assert p['peak'] == ('peak' in p['achievements']) == (level == 15)
            ticket = await s.api('start', start(revision, 'normal', 'keeper', 15))
            won = secret_state(ticket)
            assert won['act'] == 4 and won['totalFloor'] == 47 and won['stats']['bosses'] == 5
            done = await s.api('finish', dict(run=won, revision=ticket['revision']))
            assert done['profile']['crown'] and done['profile']['peak']
            board = (await s.api('top?period=all'))['items'][0]
            assert board['peak'] and board['crown'] and board['ascension'] == 15
            ticket = await s.api('start', start(done['revision']))
            await s.api('finish', dict(run=state(ticket), revision=ticket['revision']))
            day = (await s.api('top'))['items'][0]
            assert day['peak'] and day['crown'] and day['ascension'] == 0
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
            db.request('tg:42', '@knight', 'finish', dict(run=state(ticket), revision=1, displayName='Рыцарь'))
            with self.assertRaises(asyncio.CancelledError):
                asyncio.run(server.bot_loop(db, secrets.token_hex(16), 'https://example.test'))
            assert len(replies) == 2
            button = replies[0]['reply_markup']['inline_keyboard'][0][0]
            assert button == {'text': '⚔️ Войти в Шпиль Таверны', 'web_app': {'url': 'https://example.test'}}
            assert '1. Рыцарь — ' in replies[1]['text'] and 'knight' not in replies[1]['text']
            profile = json.loads(db.db.execute('SELECT profile FROM players').fetchone()[0])
            profile.update(peak=True, crown=True)
            db.db.execute('UPDATE players SET profile=?', (server.pack(profile),))
            with self.assertRaises(asyncio.CancelledError):
                asyncio.run(server.bot_loop(db, secrets.token_hex(16), 'https://example.test'))
            assert 'Рыцарь 👑 🔥 XV —' in replies[-1]['text']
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

    @unittest.skipUnless(shutil.which('node'), 'Для сравнения с браузерным генератором нужен Node.js')
    def test_ascension_map_matches_engine(self):
        source = '''
          import {makeMap} from './docs/js/engine.mjs'
          for (const layout of [5,6])for (let i=0;i<84;i++){
            const data={version:3,layout,seed:'asc-'+i,act:1+i%3,ascension:[1,4,7,8,11,14,15][i%7]}
            makeMap(data)
            if(data.act===3 && data.ascension===15){
              const other={...data,phase:'map',floor:15,stats:{bosses:3}}
              makeMap(other)
              data.map.at(-1).next.push(other.map[0].id)
              data.map.push(...other.map)
            }
            data.map.forEach(n=>delete n.bossId)
            console.log(JSON.stringify(data))
          }
        '''
        lines = subprocess.check_output(['node', '--input-type=module', '-e', source], cwd=server.ROOT)
        for line in lines.splitlines():
            data = json.loads(line)
            expected = list(server.tower(data['seed'], data['act'], data['ascension'], data['layout']).values())
            self.assertEqual(expected, data['map'])

    def test_previous_layout_keeps_elite_positions(self):
        src = '''
          import {makeMap} from './docs/js/engine.mjs'
          for (const layout of [3,4,5])for (let i=0;i<60;i++){
            const data={version:3,seed:'legacy-'+i,ascension:6,act:i%3+1,layout}
            makeMap(data)
            data.map.forEach(n=>delete n.bossId)
            console.log(JSON.stringify(data))
          }
        '''
        revisions = {3: 0, 4: 0}
        for line in subprocess.check_output(['node', '--input-type=module', '-e', src], cwd=server.ROOT).splitlines():
            data = json.loads(line)
            layout = data['layout']
            old = server.tower(data['seed'], data['act'], 6, layout)
            self.assertEqual(list(old.values()), data['map'])
            current = server.tower(data['seed'], data['act'], 6, 5)
            if layout == 5:
                self.assertEqual(old, current)
                continue
            self.assertEqual([n['next'] for n in old.values()], [n['next'] for n in current.values()])
            changes = [n for k, n in old.items() if n['type'] != current[k]['type']]
            if layout == 4:
                assert all(n['y'] == 8 and n['type'] == 'elite' for n in changes)
            revisions[layout] += bool(changes)
        assert all(revisions.values())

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
          import {decide,decideSecret} from './tests/simulate_balance.mjs'
          import {createRun,act,score,canShard,available} from './docs/js/engine.mjs'
          import {readFileSync} from 'node:fs'
          const s = createRun(JSON.parse(readFileSync(0,'utf8')))
          const log = () => console.log(JSON.stringify({run:s, score:score(s)}))
          log()
          for (let n=0;s.phase!=='result';n++) {
            if(n>5500)throw Error('campaign overrun')
            const before=s.phase
            const choice=process.argv[1]==='shards'?decideSecret(s):decide(s)
            act(s,choice)
            if(s.phase!==before || n%25===0)log()
          }
        """

        async def flow(s):
            revision = 0
            seeds = dict(keeper=(0, 2004), chrono=(1, 2000), alchemist=(0, 2001), mech=(0, 2027), pack=(0, 2001), pirate=(0, 2001), dragon=(0, 2006), murloc=(47, 2036))
            for i, hero in enumerate(server.HEROES * 2):
                variant = i // len(server.HEROES)
                challenge = ('normal', 'shards')[variant]
                key = f'tavern-test-{seeds[hero][variant]}'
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
                assert data['run']['won'] and data['run']['trueEnding'] == (variant == 1), (hero, variant)
            profile = (await s.api('profile'))['profile']
            assert profile['runs'] == 2 * len(server.HEROES) and profile['best'] > 0 and profile['crown']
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
        async def flow(s):
            ticket = await s.api('start', start())
            won = secret_state(ticket)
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
