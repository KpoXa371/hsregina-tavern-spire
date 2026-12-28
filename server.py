"""Шпиль Таверны · HSRegina. HTTP API, SQLite и Telegram long polling."""
from __future__ import annotations

import asyncio
import base64
import binascii
import threading
import hashlib
import hmac
import json
import logging
import os
import re
import secrets
import sqlite3
import sys
import time
from contextlib import contextmanager, nullcontext, suppress
from http.client import HTTPSConnection, HTTPException
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import parse_qsl, urlsplit
from uuid import uuid4

import font_cache
from route import MAP_LAYOUT, tower

try:
    from aiohttp import ClientError, ClientSession, ClientTimeout, web
except ModuleNotFoundError as exc:
    if exc.name != 'aiohttp':
        raise
    web = None
    ClientError = OSError

ROOT = Path(__file__).resolve().parent
MSK = timezone(timedelta(hours=3))
HEROES = ('keeper', 'chrono', 'alchemist', 'mech', 'pack', 'pirate', 'dragon', 'murloc')
PHASES = ('gift', 'map', 'battle', 'reward', 'shop', 'rest', 'event', 'accessory', 'result')
TITLES = {
    'first': ('Первый тост', 'Завершить первый поход'),
    'elite': ('Не по зубам', 'Победить элиту'),
    'clean': ('Без царапин', 'Победить трижды без потери здоровья за один забег'),
    'boss': ('Этажом выше', 'Одолеть первого босса'),
    'gold': ('Всё блестит', 'Закончить забег с пятью золотыми картами'),
    'collector': ('Полная стойка', 'Собрать десять реликвий за забег'),
    'daily': ('На связи', 'Завершить забег дня'),
    'win': ('Топ-1!', 'Покорить Шпиль'),
    'trio': ('Золотой триплет', 'Победить тремя разными героями'),
    'squad': ('За одним столом', 'Победить четырьмя разными героями'),
    'fellowship': ('Пятый стул', 'Победить пятью разными героями'),
    'seven': ('Семеро у огня', 'Победить семью разными героями'),
    'armada': ('Адмирал Золотого Флота', 'Победить за Капитана Золотого Флота'),
    'drake': ('Хозяин Гнезда', 'Победить за Владыку Драконов и Пламени'),
    'surf': ('Уха на всю Таверну', 'Победить за Вождя Мурлоков и Прибоя'),
    'hotStreak': ('Трижды Топ-1', 'Одержать три победы подряд'),
    'summit': ('Выше звёзд', 'Победить на Возвышении V'),
    'peak': ('Вершина Шпиля', 'Победить на Возвышении XV'),
    'trueEnd': ('По ту сторону броска', 'Разбить Печать и победить Архонта'),
}
LOG = logging.getLogger('spire')


def load_env():
    path = ROOT / '.env'
    if not path.is_file():
        return
    for line in path.read_text(encoding='utf-8-sig').splitlines():
        if line.strip() and not line.lstrip().startswith('#') and '=' in line:
            key, value = line.split('=', 1)
            key, value = key.strip(), value.strip()
            if key in {'TELEGRAM_BOT_TOKEN', 'PUBLIC_WEBAPP_URL', 'PORT', 'HOST', 'SPIRE_FETCH_FONTS'}:
                if len(value) > 1 and value[0] == value[-1] and value[0] in '"\'':
                    value = value[1:-1]
                os.environ.setdefault(key, value)


def day():
    return datetime.now(MSK).date().isoformat()


def daily_seed(iso_date):
    return hashlib.sha256(iso_date.encode('ascii')).hexdigest()


def daily_hero(iso_date):
    return HEROES[int(daily_seed(iso_date)[:8], 16) % len(HEROES)]


class Refusal(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def check(condition, message='Некорректное состояние похода.', status=400):
    if not condition:
        raise Refusal(message, status)


def wanderer(player):
    return 'Странник ' + hashlib.sha256(player.encode()).hexdigest()[:6]


def game_name(player, raw):
    """Те же допустимые символы, что у клиента и private.spire_game_name."""
    if isinstance(raw, str):
        name = re.sub(' +', ' ', raw.strip(' ').removeprefix('@').strip(' '))
        if (re.fullmatch(r'[A-Za-zА-Яа-яЁё0-9_ -]{2,24}', name)
                and re.search(r'[A-Za-zА-Яа-яЁё0-9]', name) and 'http' not in name.lower()):
            return name
    return wanderer(player)


def telegram_identity(init_data, token, now=None):
    """Проверяем исходную строку initData до обращения к каким-либо полям профиля."""
    try:
        pairs = parse_qsl(init_data, keep_blank_values=True, strict_parsing=True,
                          max_num_fields=50, errors='strict')
        fields = dict(pairs)
        if not token or len(fields) != len(pairs):
            raise ValueError
        signature = fields.pop('hash')
        if not re.fullmatch('[0-9a-f]{64}', signature):
            raise ValueError
        data = '\n'.join(f'{key}={fields[key]}' for key in sorted(fields))
        secret = hmac.digest(b'WebAppData', token.encode(), 'sha256')
        if not hmac.compare_digest(signature, hmac.digest(secret, data.encode(), 'sha256').hex()):
            raise ValueError
        age = (time.time() if now is None else now) - int(fields['auth_date'])
        if not -60 <= age <= 86400:
            raise ValueError
        user = json.loads(fields['user'])
        user_id = user['id']
        if type(user_id) is not int or not 0 < user_id < 2**53:
            raise ValueError
        key = 'tg:' + str(user_id)
        return key, wanderer(key)
    except (ValueError, KeyError, TypeError, RecursionError):
        raise Refusal('Подпись Telegram неверна или устарела. Откройте игру через бота заново.', 401) from None


def identity(headers, token, local):
    init_data = headers.get('X-Telegram-Init-Data')
    if token and (init_data or not local):
        return telegram_identity(init_data or '', token)
    guest = headers.get('X-Guest-Id', '')
    check(re.fullmatch(r'[a-zA-Z0-9_-]{16,96}', guest),
          'Не удалось определить гостевой профиль.', 401)
    tag = hashlib.sha256(guest.encode()).hexdigest()
    key = 'guest:' + tag
    return key, wanderer(key)


def fresh_profile(name):
    return {'name': name, 'runs': 0, 'wins': 0, 'best': 0, 'ascension': 0,
            'heroAscension': {hero: 0 for hero in HEROES}, 'peak': False,
            'streak': 0, 'bestStreak': 0,
            'achievements': [], 'cards': [], 'unlocks': [], 'crown': False}


def wardrobe_wins(profile):
    return {'armada': 'pirate' in profile['unlocks'], 'drake': 'dragon' in profile['unlocks'],
            'surf': 'murloc' in profile['unlocks'], 'hotStreak': profile['bestStreak'] >= 3}


def migrate_profile(profile):
    profile.setdefault('unlocks', [])
    profile.setdefault('streak', 0)
    profile.setdefault('bestStreak', profile['streak'])
    profile['achievements'].extend(k for k, earned in wardrobe_wins(profile).items()
                                   if earned and k not in profile['achievements'])
    profile.setdefault('crown', False)
    profile.setdefault('peak', 'peak' in profile['achievements'])
    levels = profile.get('heroAscension')
    if not isinstance(levels, dict):
        levels = {hero: max(1, min(5, profile['ascension'])) for hero in profile['unlocks'] if hero not in ('pack', 'pirate', 'dragon', 'murloc')}
    profile['heroAscension'] = {hero: min(15, max(0, levels.get(hero, 0))) for hero in HEROES}
    profile['ascension'] = max(profile['heroAscension'].values())
    return profile


def public_profile(profile):
    return dict(profile, badges={k: v[0] for k, v in TITLES.items()},
                challenges={k: v[1] for k, v in TITLES.items()})


def record(profile, run, score):
    migrate_profile(profile)
    win = run['won']
    stats = run['stats']
    profile['runs'] += 1
    profile['streak'] = profile['streak'] + 1 if win else 0
    profile['bestStreak'] = max(profile['bestStreak'], profile['streak'])
    profile['crown'] = profile.get('crown', False) or run.get('trueEnding', False)
    profile['best'] = max(profile['best'], score)
    if win:
        profile['wins'] += 1
        if run['hero'] not in profile['unlocks']:
            profile['unlocks'].append(run['hero'])
        if run['mode'] == 'normal':
            levels = profile['heroAscension']
            hero = run['hero']
            levels[hero] = min(15, max(levels[hero], run['ascension'] + 1))
            profile['ascension'] = max(levels.values())
            profile['peak'] |= run['ascension'] == 15
    seen = {card['id'] for card in run['deck']}
    profile['cards'] = sorted(set(profile['cards']) | seen)
    winners = len(set(profile['unlocks']).intersection(HEROES))
    achieved = {
        **wardrobe_wins(profile), 'seven': winners >= 7,
        'first': True, 'elite': stats['elites'] > 0, 'clean': stats['perfect'] >= 3,
        'boss': stats['bosses'] > 0, 'gold': sum(c.get('gold', False) for c in run['deck']) >= 5,
        'collector': len(run['relics']) >= 10, 'daily': run['mode'] == 'daily', 'win': win,
        'trio': winners >= 3, 'squad': winners >= 4, 'fellowship': winners >= 5,
        'summit': win and run['ascension'] >= 5,
        'trueEnd': profile['crown'], 'peak': profile['peak'],
    }
    profile['achievements'] = [k for k in TITLES if achieved[k] or k in profile['achievements']]


def as_int(source, field, lo, hi):
    val = source.get(field)
    check(type(val) is int and lo <= val <= hi, f'Недопустимое значение {field}.')
    return val


def validate_loadout(snapshot):
    """Проверяем только публичную сводку. Полный состав колоды и ход боя в рейтинг не входят."""
    if snapshot is None:
        return
    message = 'Некорректная сборка игрока.'

    def identifier(value):
        return isinstance(value, str) and re.fullmatch(r'[A-Za-z0-9_]{1,40}', value)

    keys = {'build', 'deckSize', 'cards', 'relics'}
    check(isinstance(snapshot, dict) and keys <= snapshot.keys() <= (keys | {'title'}), message, 422)
    if 'title' in snapshot:
        title = snapshot['title']
        check(isinstance(title, str) and (title == 'classic' or title in TITLES), message, 422)
    size, cards, relics = snapshot['deckSize'], snapshot['cards'], snapshot['relics']
    check(type(size) is int and 0 <= size <= 999 and
          (snapshot['build'] is None or identifier(snapshot['build'])) and
          isinstance(cards, list) and len(cards) <= min(4, size) and
          isinstance(relics, list) and len(relics) <= 24 and all(map(identifier, relics)), message, 422)
    for card in cards:
        check(isinstance(card, dict) and card.keys() == {'id', 'gold', 'triplet'} and
              identifier(card['id']) and type(card['gold']) is bool and type(card['triplet']) is bool,
              message, 422)


def score_for(run):
    stats = run.get('stats')
    check(isinstance(stats, dict) and type(run.get('won')) is bool)
    level = as_int(run, 'ascension', 0, 15)
    double = level == 15
    regular_floor, regular_bosses = 45 + double, 3 + double
    floor = as_int(run, 'totalFloor', 0, regular_floor + 1)
    shards, secret = run.get('shards', []), run.get('trueEnding', False)
    check(isinstance(shards, list) and len(shards) <= 3 and type(secret) is bool
          and all(k in ('rest', 'shop', 'elite') for k in shards) and len(set(shards)) == len(shards),
          'Неверные осколки или концовка.', 422)
    fights = as_int(stats, 'fights', 0, floor)
    elites = as_int(stats, 'elites', 0, fights)
    rooms = min(3, floor // 15) + max(0, floor - 45)
    bosses = as_int(stats, 'bosses', 0, min(fights, rooms))
    perfect = as_int(stats, 'perfect', 0, fights)
    check(elites + bosses <= fights and bosses >= run['act'] - 1)
    if run['act'] == 4:
        check(len(shards) == 3 and elites > 0 and bosses >= regular_bosses, 'Для входа в четвёртый акт нужны три осколка.', 422)
    complete = floor == regular_floor and bosses == regular_bosses and run['act'] == 3
    check(not complete or len(shards) < 3, 'Путь к Архонту ещё открыт.', 422)
    check(secret == (floor == regular_floor + 1 and bosses == regular_bosses + 1 and run['act'] == 4)
          and run['won'] == (complete or secret), 'Неверно указана концовка похода.', 422)
    if run['won']:
        check(run['hp'] > 0 and run['phase'] == 'result', 'Победа требует завершения похода.', 422)
    base = floor * 50 + fights * 20 + elites * 70 + bosses * 200 + perfect * 30
    score = (base + (1000 if run['won'] else 0)) * (100 + 10 * level) // 100
    check(0 <= score <= 32500, 'Счёт выходит за допустимые пределы.', 422)
    return score


def floor_at(position, ascension):
    # Индекс в истории начинается с нуля. На XV первый узел IV акта идёт за вторым боссом III.
    if ascension == 15 and position == 45:
        return 3, 16
    act, level = divmod(position - int(ascension == 15 and position > 45), 15)
    return act + 1, level + 1


def validate_history(run, previous, layout=MAP_LAYOUT):
    history = run.get('history')
    check(isinstance(history, list) and len(history) == run['totalFloor'], 'Неполная история этажей.', 422)
    if previous:
        prior = previous['history'][:]
        if (previous['phase'] == 'event' and prior and len(history) >= len(prior)
                and isinstance(history[len(prior)-1], dict) and history[len(prior)-1].get('gladiator') is True):
            prior[-1] = dict(prior[-1], gladiator=True)
        check(history[:len(prior)] == prior, 'Маршрут уже пройден.', 409)
    shards = run.get('shards', [])
    if previous:
        old = previous.get('shards', [])
        check(shards[:len(old)] == old, 'Собранные осколки не могут исчезнуть.', 409)
    encounters = []
    empowered_at = None
    shard_sites = []
    last = None
    level_of_difficulty = run['ascension'] if run.get('version') == 3 else 0
    for pos, entry in enumerate(history):
        act, level = floor_at(pos, level_of_difficulty)
        check(isinstance(entry, dict) and isinstance(entry.get('id'), str)
              and re.fullmatch(fr'a{act}f{level}x[0-4]', entry['id']),
              'Неверный номер узла карты.', 422)
        node = tower(run['seed'], act, level_of_difficulty, layout).get(entry['id'])
        kind = entry.get('type')
        check(node is not None and node['type'] == kind and
              (level == 1 or entry['id'] in last['next']), 'Маршрут не соответствует сиду.', 422)
        last = node
        enhanced = entry.get('empowered', False)
        check(type(enhanced) is bool and (not enhanced or kind == 'elite' and empowered_at is None),
              'Некорректная усиленная битва.', 422)
        if enhanced:
            empowered_at = len(encounters)
        if kind in ('rest', 'shop') or enhanced:
            shard_sites.append(kind)
        check('gladiator' not in entry or kind == 'event' and entry['gladiator'] is True)
        if entry.get('gladiator'):
            encounters.append('fight')
        elif kind in ('fight', 'elite', 'boss'):
            encounters.append(kind)
    stats = run['stats']
    if run['phase'] == 'battle':
        check(history and (history[-1]['type'] in ('fight', 'elite', 'boss') or history[-1].get('gladiator')))
        encounters.pop()
    elif (run['phase'] == 'result' and not run['won'] and history and
          (history[-1]['type'] in ('fight', 'elite', 'boss') or history[-1].get('gladiator')) and stats['fights'] == len(encounters) - 1):
        encounters.pop()
    check(('elite' in shards) == (empowered_at is not None and empowered_at < len(encounters)),
          'Осколок элиты выдаётся за победу в усиленном бою.', 422)
    sites = iter(shard_sites)
    check(all(k in sites for k in shards), 'Осколки не соответствуют маршруту.', 422)
    check(stats['fights'] == len(encounters) and stats['elites'] == encounters.count('elite')
          and stats['bosses'] == encounters.count('boss'), 'Счёт не соответствует маршруту.', 422)


def validate(run, ticket, previous):
    check(isinstance(run, dict) and ticket, 'Поход не начат.', 409)
    check(all(type(run.get(k)) is type(v) and run[k] == v for k, v in ticket.items()),
          'Параметры похода или сид не совпадают.', 422)
    if ticket['mode'] == 'daily':
        check(ticket['seed'] == daily_seed(ticket['date']), 'Неверный сид дня.', 422)
    act = as_int(run, 'act', 1, 4)
    double = ticket.get('ascension') == 15
    floor = as_int(run, 'floor', 0, 1 if act == 4 else 15 + (act == 3 and double))
    total = (act - 1) * 15 + floor + (act == 4 and double)
    check(run.get('totalFloor') == total and run.get('phase') in PHASES)
    maximum = as_int(run, 'maxHp', 1, 100000)
    as_int(run, 'hp', -100000, maximum)
    as_int(run, 'gold', 0, 10000000)
    slots = 2 if ticket.get('version') == 3 and ticket['ascension'] >= 11 else 3
    for field in ('deck', 'relics'):
        check(isinstance(run.get(field), list) and len(run[field]) <= 500)
    if 'potionBag' in run['relics']:
        slots += 1
    check(isinstance(run.get('potions'), list) and len(run['potions']) <= slots)
    for card in run['deck']:
        check(isinstance(card, dict) and isinstance(card.get('id'), str)
              and re.fullmatch(r'[a-zA-Z0-9_-]{1,64}', card['id']) and type(card.get('gold', False)) is bool)
    if previous:
        check(run['totalFloor'] >= previous['totalFloor'], 'Нельзя вернуться на предыдущий этаж.', 409)
        if previous['phase'] == 'result':
            # При публикации можно добавить сборку и выбрать подпись, сам результат неизменен.
            saved = previous if 'loadout' in previous or 'loadout' not in run else dict(previous, loadout=run['loadout'])
            check(dict(saved, displayName=None) == dict(run, displayName=None),
                  'Итог похода уже определён.', 409)
    validate_loadout(run.get('loadout'))
    computed = score_for(run)
    validate_history(run, previous, ticket.get('layout', 3))
    check('score' not in run or run['score'] == computed, 'Неверное количество очков.', 422)
    return computed


def pack(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(',', ':'))


class Store:
    def __init__(self, path):
        if str(path) != ':memory:':
            Path(path).parent.mkdir(parents=True, exist_ok=True)
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.db.executescript("""
            PRAGMA journal_mode = WAL;
            PRAGMA foreign_keys = ON;
            CREATE TABLE IF NOT EXISTS players (
                player TEXT PRIMARY KEY, name TEXT NOT NULL, profile TEXT NOT NULL,
                revision INTEGER NOT NULL DEFAULT 0, ticket TEXT, state TEXT
            );
            CREATE TABLE IF NOT EXISTS results (
                run_id TEXT PRIMARY KEY, player TEXT NOT NULL REFERENCES players(player),
                played_on TEXT NOT NULL, mode TEXT NOT NULL, hero TEXT NOT NULL,
                floor INTEGER NOT NULL, score INTEGER NOT NULL, win INTEGER NOT NULL,
                finished INTEGER NOT NULL, ascension INTEGER NOT NULL DEFAULT 0, loadout TEXT
            );
            CREATE INDEX IF NOT EXISTS board ON results(played_on, mode, score DESC);
            CREATE INDEX IF NOT EXISTS personal ON results(player, score DESC);
        """)

        columns = {row['name'] for row in self.db.execute('PRAGMA table_info(results)')}
        if 'ascension' not in columns:
            self.db.execute('ALTER TABLE results ADD COLUMN ascension INTEGER NOT NULL DEFAULT 0')
        if 'loadout' not in columns:
            self.db.execute('ALTER TABLE results ADD COLUMN loadout TEXT')
        # До игровых имён оба поля содержали личную подпись Telegram.
        # Переносим даже имена без @, сохраняя все записи и ревизии.
        with self.db:
            if 'game_name_set' not in {r['name'] for r in self.db.execute('PRAGMA table_info(players)')}:
                self.db.execute('ALTER TABLE players ADD COLUMN game_name_set INTEGER NOT NULL DEFAULT 0')
            rows = self.db.execute('SELECT player, profile FROM players WHERE game_name_set=0').fetchall()
            for row in rows:
                alias = wanderer(row['player'])
                profile = json.loads(row['profile'])
                profile['name'] = alias
                self.db.execute('UPDATE players SET name=?, profile=?, game_name_set=1 WHERE player=?',
                                (alias, pack(profile), row['player']))

    def close(self):
        self.db.close()

    def top(self, player, period, limit=50):
        today = day()
        monday = (date.fromisoformat(today) - timedelta(days=date.fromisoformat(today).weekday())).isoformat()
        check(period in ('day', 'week', 'all'), 'Неизвестный период таблицы.')
        group = 'guest:*' if player.startswith('guest:') else 'tg:*'
        query = """
            WITH ranked AS (
                SELECT player, hero, floor, score, win, finished, ascension, loadout,
                       row_number() OVER (PARTITION BY player ORDER BY score DESC, finished, run_id) AS n
                FROM results
                WHERE player GLOB ? AND played_on >= ? AND played_on <= ? AND (? != 'day' OR mode='daily')
            )
            SELECT player, name, game_name_set, profile, hero, floor, score, win, ascension, loadout
            FROM ranked JOIN players USING (player)
            WHERE n = 1 ORDER BY score DESC, finished, player LIMIT ?
        """
        start = {'day': today, 'week': monday, 'all': '0001-01-01'}[period]
        rows = self.db.execute(query, (group, start, today, period, limit))
        return {'date': today, 'items': [
            dict(name=game_name(r['player'], r['name'] if r['game_name_set'] else None), hero=r['hero'], floor=r['floor'], score=r['score'],
                 win=bool(r['win']), me=r['player'] == player, verified=r['player'].startswith('tg:'),
                 loadout=json.loads(r['loadout']) if r['loadout'] else None,
                 ascension=r['ascension'], crown=bool(profile.get('crown')), peak=bool(profile.get('peak')))
            for r in rows for profile in [json.loads(r['profile'])]]}

    def request(self, player, name, action, payload):
        # Сохраняем сигнатуру локального API, не используем подпись из авторизации.
        name = wanderer(player)
        with self.db:
            self.db.execute("""
                INSERT INTO players(player, name, profile, game_name_set) VALUES(?, ?, ?, 1)
                ON CONFLICT(player) DO NOTHING
            """, (player, name, pack(fresh_profile(name))))
            row = self.db.execute('SELECT * FROM players WHERE player=?', (player,)).fetchone()
            profile = migrate_profile(json.loads(row['profile']))
            profile['name'] = game_name(player, row['name'] if row['game_name_set'] else None)
            revision = row['revision']
            today = day()
            previous = json.loads(row['state']) if row['state'] else None
            if action == 'profile':
                return dict(profile=public_profile(profile), run=previous, revision=revision,
                            date=today, dailySeed=daily_seed(today), dailyHero=daily_hero(today),
                            guest=player.startswith('guest:'))
            run = payload.get('run')
            if action == 'finish' and isinstance(run, dict) and isinstance(run.get('runId'), str):
                existing = self.db.execute(
                    'SELECT score FROM results WHERE player=? AND run_id=?', (player, run['runId'])
                ).fetchone()
                if existing:
                    return dict(profile=public_profile(profile), score=existing['score'], revision=revision)
            check(type(payload.get('revision')) is int and payload['revision'] == revision,
                  'Сохранение обновлено в другом окне. Перезагрузите игру.', 409)
            revision += 1
            if action == 'start':
                mode, hero = payload.get('mode'), payload.get('hero')
                if mode == 'daily':
                    hero = daily_hero(today)
                check(mode in ('normal', 'daily') and hero in HEROES, 'Неизвестный режим или герой.')
                level = as_int(payload, 'ascension', 0, profile['heroAscension'][hero] if mode == 'normal' else 0)
                ticket = dict(version=3, layout=MAP_LAYOUT, runId=uuid4().hex, seed=daily_seed(today) if mode == 'daily' else secrets.token_hex(32),
                              date=today, mode=mode, hero=hero, ascension=level)
                self.db.execute('UPDATE players SET revision=?, ticket=?, state=NULL WHERE player=?',
                                (revision, pack(ticket), player))
                return dict(ticket, revision=revision)

            ticket = json.loads(row['ticket']) if row['ticket'] else None
            score = validate(run, ticket, previous)
            if action == 'save':
                self.db.execute('UPDATE players SET revision=?, state=? WHERE player=?',
                                (revision, pack(run), player))
                return {'revision': revision}
            check(action == 'finish' and run['phase'] == 'result', 'Поход ещё не завершён.', 422)
            check('score' not in payload or payload['score'] == score, 'Неверное количество очков.', 422)
            snapshot = run.get('loadout')
            if 'loadout' in payload:
                validate_loadout(payload['loadout'])
                check(snapshot is None or snapshot == payload['loadout'], 'Сборки не совпадают.', 422)
                snapshot = payload['loadout']
            profile['name'] = game_name(player, run.get('displayName', payload.get('displayName')))
            record(profile, run, score)
            self.db.execute("""
                INSERT INTO results(run_id, player, played_on, mode, hero, floor, score, win, finished, ascension, loadout)
                VALUES(?,?,?,?,?,?,?,?,?,?,?)
            """, (run['runId'], player, run['date'] if run['mode'] == 'daily' else today,
                  run['mode'], run['hero'], run['totalFloor'], score, run['won'], time.time_ns(), run['ascension'],
                  pack(snapshot) if snapshot is not None else None))
            self.db.execute('UPDATE players SET revision=?, profile=?, name=?, game_name_set=1, '
                            'ticket=NULL, state=NULL WHERE player=?',
                            (revision, pack(profile), profile['name'], player))
            return dict(revision=revision, profile=public_profile(profile), score=score)


def validate_public_url(url):
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError('PUBLIC_WEBAPP_URL должен быть публичным HTTPS-адресом.')


async def telegram_request(token, method, params, timeout):
    """Без редиректов и журналирования URL, в котором находится секрет бота."""
    path = f'/bot{token}/{method}'
    if web is not None:
        async with ClientSession(timeout=ClientTimeout(total=timeout)) as session:
            async with session.post('https://api.telegram.org' + path,
                                    json=params, allow_redirects=False) as response:
                data = await response.json()
    else:
        # В автономном режиме каждый HTTP-запрос и бот обслуживаются отдельными потоками.
        client = HTTPSConnection('api.telegram.org', timeout=timeout)
        try:
            client.request('POST', path, pack(params).encode(), {'Content-Type': 'application/json'})
            data = json.loads(client.getresponse().read())
        finally:
            client.close()
    if not data.get('ok'):
        LOG.warning('Telegram %s: код %s', method, data.get('error_code'))
        raise ValueError
    return data['result']


async def bot_loop(store, token, public_url, lock=None, stopped=None):
    async def api(method, **params):
        return await telegram_request(token, method, params, 42)

    offset = 0
    while stopped is None or not stopped.is_set():
        try:
            updates = await api('getUpdates', offset=offset, timeout=30, allowed_updates=['message'])
            for update in updates:
                if stopped is not None and stopped.is_set():
                    break
                offset = update['update_id'] + 1
                m = update.get('message', {})
                text = m.get('text', '').strip()
                if not text:
                    continue
                cmd = text.split()[0].split('@')[0].lower()
                params = {'chat_id': m['chat']['id']}
                if cmd == '/start':
                    params['text'] = (
                        '🏰 Шпиль Таверны · HSRegina\n\n'
                        'За дальним столом шепчутся о золотом триплете. '
                        'Выбери героя, собери колоду и открой все 15 уровней Возвышения. '
                        'В забеге дня у всех один маршрут. Сверяй рекорды через /top.\n\n'
                        'Честный ролл, без скама! 💜'
                    )
                    if m['chat']['type'] == 'private':
                        params['reply_markup'] = {'inline_keyboard': [[{
                            'text': '⚔️ Войти в Шпиль Таверны', 'web_app': {'url': public_url}
                        }]]}
                    else:
                        params['text'] += '\nЧтобы играть, пришли /start в личку боту.'
                elif cmd == '/top':
                    with lock or nullcontext():
                        if stopped is not None and stopped.is_set():
                            break
                        result = store.top('tg:', 'day', 10)
                    lines = [f"🏆 Шпиль Таверны · {result['date']}"]
                    for rank, entry in enumerate(result['items'], 1):
                        badges = (' 👑' if entry['crown'] else '') + (' 🔥 XV' if entry['peak'] else '')
                        lines.append(f"{rank}. {entry['name']}{badges} — {entry['score']} · этаж {entry['floor']}")
                    if len(lines) == 1:
                        lines.append('Пока тихо. Кто первым откроет счёт?')
                    params['text'] = '\n'.join(lines)
                else:
                    continue
                await api('sendMessage', **params)
        except (ClientError, asyncio.TimeoutError, ValueError, OSError, HTTPException):
            LOG.warning('Нет связи с Bot API. Повтор через 6 секунд.')
            await asyncio.sleep(6)


MAX_BODY = 9 * 1024 * 1024
STATIC_HEADERS = {'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff',
                  'Referrer-Policy': 'no-referrer'}
API_HEADERS = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}
ROUTES = {'GET': ('top', 'profile'), 'POST': ('start', 'save', 'finish', 'share')}


def local_request(remote, host, headers):
    return (remote in ('127.0.0.1', '::1') and
            re.fullmatch(r'(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?', host, re.I) and
            not any(h in headers for h in ('Forwarded', 'X-Forwarded-For', 'CF-Connecting-IP')))


def static_file(part):
    check(re.fullmatch(r'(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.[a-zA-Z0-9]+', part),
          'Не найдено.', 404)
    root = (ROOT / 'docs').resolve()
    target = (root / part).resolve()
    check(root in target.parents and target.is_file(), 'Не найдено.', 404)
    known = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
             '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png',
             '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
             '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8'}
    headers = dict(STATIC_HEADERS)
    headers['Content-Type'] = known.get(target.suffix.lower(), 'application/octet-stream')
    return target, headers


def decode(raw, mime, action):
    check(mime == 'application/json', 'Ожидается запрос JSON.', 415)
    check(len(raw) <= (MAX_BODY if action == 'share' else 1024 * 1024), 'Запрос слишком большой.', 413)
    try:
        body = json.loads(raw.decode('utf-8'))
        check(isinstance(body, dict), 'Ожидается объект JSON.')
        pack(body).encode('utf-8')
        return body
    except (ValueError, RecursionError, LookupError):
        raise Refusal('Некорректный JSON.') from None


@contextmanager
def local_server(db_path, host, port, token='', public_url=''):
    """Автономный режим для машин без доступа к репозиторию пакетов Python."""
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
    from urllib.parse import parse_qs, unquote

    check(host in ('localhost', '127.0.0.1'), 'Автономный режим доступен только на localhost.')
    if token and public_url:
        validate_public_url(public_url)
    store = Store(db_path)
    shares = Shares()
    stopped, lock = threading.Event(), threading.Lock()

    class LocalHandler(BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            pass

        def respond(self, status, content, headers):
            if isinstance(content, dict):
                content = pack(content).encode('utf-8')
                headers = dict(headers, **{'Content-Type': 'application/json; charset=utf-8'})
            self.send_response(status)
            for k, v in headers.items():
                self.send_header(k, v)
            if status != 304:
                self.send_header('Content-Length', str(len(content)))
            self.end_headers()
            if self.command != 'HEAD':
                self.wfile.write(content)

        def handle_route(self):
            parsed = urlsplit(self.path)
            route = unquote(parsed.path)
            method = 'GET' if self.command == 'HEAD' else self.command
            if route == '/assets/fonts.css' and method == 'GET':
                return self.respond(*font_cache.stylesheet(self.headers.get('If-None-Match')))
            if (route == '/' or route.startswith(('/assets/', '/js/', '/css/'))) and method == 'GET':
                target, headers = static_file('index.html' if route == '/' else route[1:])
                stat = target.stat()
                headers['ETag'] = f'"{stat.st_mtime_ns:x}-{stat.st_size:x}"'
                if headers['ETag'] == self.headers.get('If-None-Match'):
                    return self.respond(304, b'', headers)
                return self.respond(200, target.read_bytes(), headers)
            match = re.fullmatch(r'/share/([a-zA-Z0-9_-]+)\.(png|jpg)', route)
            if method == 'GET' and match:
                key, ext = match.groups()
                return self.respond(200, shares.get(key, ext), share_headers(ext))
            action = route.removeprefix('/api/')
            check(route.startswith('/api/') and action in ROUTES[method], 'Не найдено.', 404)
            local = local_request(self.client_address[0], self.headers.get('Host', ''), self.headers)
            player, name = identity(self.headers, token, local)
            body = {}
            if method == 'POST':
                size = self.headers.get('Content-Length', '')
                check(len(size) <= 10 and size.isascii() and size.isdigit(), 'Неверный размер запроса.', 411)
                check(int(size) <= MAX_BODY, 'Запрос слишком большой.', 413)
                body = decode(self.rfile.read(int(size)), self.headers.get_content_type(), action)
            if action == 'share':
                result = asyncio.run(prepare_share(shares, player, body, token, public_url))
                return self.respond(200, result, API_HEADERS)
            with lock:
                if action == 'top':
                    period = parse_qs(parsed.query).get('period', ['day'])[0]
                    result = store.top(player, period)
                else:
                    result = store.request(player, name, action, body)
            self.respond(200, result, API_HEADERS)

        def do_GET(self):
            try:
                self.handle_route()
            except Refusal as exc:
                self.respond(exc.status, {'error': str(exc)}, API_HEADERS)
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass

        do_HEAD = do_POST = do_GET

    class LocalHTTP(ThreadingHTTPServer):
        def service_actions(self):
            shares.expire()

    def poll():
        asyncio.run(bot_loop(store, token, public_url, lock, stopped))

    try:
        with LocalHTTP((host, port), LocalHandler) as server:
            if token and public_url:
                threading.Thread(target=poll, name='telegram', daemon=True).start()
            yield server
    finally:
        stopped.set()
        with lock:
            store.close()


def serve_local(db_path, host, port, token='', public_url=''):
    with local_server(db_path, host, port, token, public_url) as server:
        LOG.info('Локальный сервер http://%s:%s', *server.server_address)
        with suppress(KeyboardInterrupt):
            server.serve_forever()


class Shares:
    """PNG для загрузки, JPEG для Telegram InlineQueryResultPhoto. Только оперативная память."""

    def __init__(self):
        self.items = {}
        self.lock = threading.Lock()

    def expire(self):
        cutoff = time.monotonic() - 900
        with self.lock:
            for k in [k for k, item in self.items.items() if item[1] <= cutoff]:
                self.items.pop(k)

    def add(self, player, body, public_url):
        with self.lock:
            return self._add(player, body, public_url)

    def _add(self, player, body, public_url):
        check(player.startswith('tg:') and public_url, 'Публикация доступна через Telegram-бота.', 403)
        png = body.get('png')
        jpeg = body.get('jpeg')
        check(isinstance(png, str) and isinstance(jpeg, str), 'Не хватает изображений для публикации.')
        try:
            png = base64.b64decode(png, validate=True)
            jpeg = base64.b64decode(jpeg, validate=True)
        except (binascii.Error, ValueError):
            raise Refusal('Не удалось прочитать изображение.') from None
        check(max(len(png), len(jpeg)) <= 3 * 1024 * 1024, 'Лимит изображения 3 МБ.', 413)
        check(png.startswith(b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR') and
              png.endswith(b'IEND\xaeB\x60\x82') and
              0 < int.from_bytes(png[16:20], 'big') <= 4096 and
              0 < int.from_bytes(png[20:24], 'big') <= 4096 and
              jpeg.startswith(b'\xff\xd8\xff') and jpeg.endswith(b'\xff\xd9'),
              'Ожидаются PNG и JPEG.')
        now = time.monotonic()
        previous = [entry for entry in self.items.values() if entry[0] == player]
        check(not previous or now - previous[-1][1] > 2, 'Повтори через пару секунд.', 429)
        used = sum(len(v[2]) + len(v[3]) for v in self.items.values())
        check(len(self.items) < 512 and used + len(png) + len(jpeg) <= 64 * 1024 * 1024,
              'Хранилище занято. Сохрани картинку на устройство.', 503)
        key = secrets.token_urlsafe(27)
        self.items[key] = (player, now, png, jpeg)
        if web is not None:
            asyncio.get_running_loop().call_later(900, self.expire)
        return key, public_url.rstrip('/') + '/share/' + key

    def get(self, key, extension):
        with self.lock:
            item = self.items.get(key)
        check(item and time.monotonic() - item[1] < 900 and extension in ('png', 'jpg'),
              'Срок ссылки истёк.', 404)
        return item[2] if extension == 'png' else item[3]


async def prepare_share(vault, player, body, token, public_url):
    key, link = vault.add(player, body, public_url)
    result = {'id': None, 'url': link + '.png', 'filename': 'HSRegina-Spire.png'}
    photo = {'type': 'photo', 'id': key, 'photo_url': link + '.jpg', 'thumbnail_url': link + '.jpg',
             'caption': 'Шпиль Таверны · HSRegina'}
    payload = dict(user_id=int(player.split(':')[1]), result=photo, allow_user_chats=True,
                   allow_bot_chats=True, allow_group_chats=True, allow_channel_chats=True)
    try:
        prepared = await telegram_request(token, 'savePreparedInlineMessage', payload, 10)
        result['id'] = prepared['id']
    except (ClientError, asyncio.TimeoutError, OSError, ValueError, KeyError, HTTPException):
        LOG.warning('Telegram не подготовил сообщение. Ссылка PNG остаётся доступна 15 минут.')
    return result


def share_headers(ext):
    headers = dict(API_HEADERS)
    headers['Content-Type'] = 'image/png' if ext == 'png' else 'image/jpeg'
    if ext == 'png':
        headers.update({'Content-Disposition': 'attachment; filename="HSRegina-Spire.png"',
                        'Access-Control-Allow-Origin': 'https://web.telegram.org'})
    return headers


def create_app(db_path=ROOT / 'data' / 'spire.db', *, token='', public_url=''):
    app = web.Application(client_max_size=MAX_BODY)
    store = Store(db_path)
    shares = Shares()

    async def lifetime(application):
        task = None
        if token and public_url:
            validate_public_url(public_url)
            LOG.info('Включён бот Telegram.')
            task = asyncio.create_task(bot_loop(store, token, public_url))
        try:
            yield
        finally:
            if task:
                task.cancel()
                with suppress(asyncio.CancelledError):
                    await task
            store.close()

    app.cleanup_ctx.append(lifetime)

    async def handle_api(request):
        headers = API_HEADERS
        try:
            player, name = identity(request.headers, token, local_request(request.remote, request.host, request.headers))
            action = request.path.rsplit('/', 1)[-1]
            if action == 'top':
                result = store.top(player, request.query.get('period', 'day'))
            else:
                body = {}
                if request.method == 'POST':
                    body = decode(await request.read(), request.content_type, action)
                if action == 'share':
                    result = await prepare_share(shares, player, body, token, public_url)
                else:
                    result = store.request(player, name, action, body)
            return web.json_response(result, headers=headers, dumps=pack)
        except Refusal as exc:
            return web.json_response({'error': str(exc)}, status=exc.status, headers=headers)
        except web.HTTPRequestEntityTooLarge:
            return web.json_response({'error': 'Сохранение превышает 1 МБ.'}, status=413, headers=headers)
        except (ValueError, RecursionError, LookupError):
            return web.json_response({'error': 'Некорректный JSON.'}, status=400, headers=headers)

    async def static(request):
        part = request.match_info.get('part', 'index.html')
        if part == 'assets/fonts.css':
            status, body, headers = font_cache.stylesheet(request.headers.get('If-None-Match'))
            return web.Response(status=status, headers=headers, body=body)
        try:
            target, headers = static_file(part)
        except Refusal:
            raise web.HTTPNotFound
        return web.FileResponse(target, headers=headers)

    async def shared_file(request):
        ext = request.match_info['ext']
        try:
            content = shares.get(request.match_info['key'], ext)
        except Refusal:
            raise web.HTTPNotFound
        return web.Response(body=content, headers=share_headers(ext))

    app.router.add_get('/share/{key}.{ext}', shared_file)
    for name in ROUTES['GET']:
        app.router.add_get('/api/' + name, handle_api)
    for name in ROUTES['POST']:
        app.router.add_post('/api/' + name, handle_api)
    app.router.add_get('/', static)
    app.router.add_get('/{part:(?:assets|js|css)/.+}', static)
    return app


if __name__ == '__main__':
    load_env()
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')
    bot_token = os.getenv('TELEGRAM_BOT_TOKEN', '').strip()
    url = os.getenv('PUBLIC_WEBAPP_URL', '').strip()
    if not bot_token:
        LOG.warning('Гостевой режим разработки. Перед публикацией задайте TELEGRAM_BOT_TOKEN.')
    host, port = os.getenv('HOST', '127.0.0.1'), int(os.getenv('PORT', '8790'))
    font_cache.start()
    if '--open' in sys.argv:
        import webbrowser
        launch = threading.Timer(0.9, webbrowser.open, (f'http://localhost:{port}',))
        launch.daemon = True
        launch.start()
    if web is None:
        LOG.warning('aiohttp не установлен. Доступен резервный HTTP-сервер на localhost.')
        serve_local(ROOT / 'data' / 'spire.db', host, port, bot_token, url)
    else:
        web.run_app(create_app(token=bot_token, public_url=url), host=host, port=port, access_log=None)
