"""Проверка маршрута по сиду без доверия карте из браузера.

Сверяется с makeMap из docs/js/engine.mjs тестом test_map_matches_engine.
"""
from functools import lru_cache

MAP_LAYOUT = 6


def _random(seed):
    mask = 0xFFFFFFFF
    state = 2166136261
    for ch in seed:
        state = ((state ^ ord(ch)) * 16777619) & mask

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & mask
        x = ((state ^ (state >> 15)) * (state | 1)) & mask
        x ^= (x + (x ^ (x >> 7)) * (x | 61)) & mask
        return (x ^ (x >> 14)) / 4294967296

    return draw


@lru_cache(maxsize=384)
def tower(seed, act, ascension=0, layout=MAP_LAYOUT):
    if act == 4:
        return {'a4f1x2': dict(id='a4f1x2', x=2, y=1, type='boss', next=[])}
    draw = _random(f'{seed}/map/{act}')

    def pick(values):
        return values[int(draw() * len(values))]

    def closest(row, x):
        return min(row, key=lambda node: abs(node['x'] - x))

    nodes, prev = {}, []
    kinds = ('fight',) * 5 + ('event', 'event', 'shop', 'rest', 'elite')
    for y in range(1, 16):
        columns = [2] if y == 15 else ([0, 1, 3, 4] if draw() > .63 else [0, 2, 4])
        if y == 14:
            columns = [1, 3]
        row = []
        for x in columns:
            kind = pick(kinds)
            if y == 1 or y <= 4 and kind == 'elite':
                kind = 'fight'
            if act == 1 and x == 0 and y < 5:
                kind = ('', 'fight', 'shop', 'rest', 'event')[y]
            if y >= 14:
                kind = 'rest' if y == 14 else 'boss'
            uid = f'a{act}f{y}x{x}'
            nodes[uid] = dict(id=uid, type=kind, x=x, y=y, next=[])
            row.append(nodes[uid])
        if y in (5, 9, 12):
            pick(row)['type'] = 'elite'
        if y == 7:
            pick(row)['type'] = 'shop'
        if y == 6:
            pick(row)['type'] = 'rest'
        if 4 < y < 14 and all(n['type'] != 'fight' for n in row):
            fight = pick(row)
            fight['type'] = 'fight'
            if layout >= 6 and y == 6 and not any(n['type'] == 'rest' for n in row):
                next(n for n in row if n is not fight)['type'] = 'rest'

        if prev:
            for a in prev:
                a['next'].append(closest(row, a['x'])['id'])
            for b in row:
                if not any(b['id'] in n['next'] for n in prev):
                    closest(prev, b['x'])['next'].append(b['id'])
            order = prev.copy()
            for i in range(len(order) - 1, 0, -1):
                j = int(draw() * (i + 1))
                order[i], order[j] = order[j], order[i]
            for a in order:
                for b in row:
                    if b['id'] in a['next'] or abs(a['x'] - b['x']) > 2 or draw() > .67:
                        continue
                    if not any((n['x'] - a['x']) * (nodes[k]['x'] - b['x']) < 0
                               for n in prev for k in n['next']):
                        a['next'].append(b['id'])
        prev = row
    # В v3 при Возвышении I+ на выбранных этажах сохраняется хотя бы один обычный бой.
    # Меняем только тип комнаты после генерации, не расходуя числа из потока карты.
    if ascension >= 1:
        # В старых раскладках сохраняем дополнительную элиту на восьмом этаже.
        for y in ((10, 13) if layout >= 5 and not (layout >= 6 and ascension >= 11) else (8, 10, 13)):
            row = [n for n in nodes.values() if n['y'] == y]
            regular = next((n for n in row if n['type'] == 'fight'), None)
            candidate = next((n for n in row if n is not regular and n['type'] != 'elite'), None)
            if layout >= 4 and y != 10:
                candidate = next((n for n in row if n is not regular and n['type'] == 'fight'), candidate)
            if candidate:
                candidate['type'] = 'elite'
    if layout >= 6 and ascension >= 4:
        risk = _random(f'{seed}/hazards/{act}')
        for node in nodes.values():
            y = node['y']
            if y <= 1 or y >= 14:
                continue
            if (node['type'] == 'rest' and y != 6 and not (act == 1 and node['x'] == 0 and y < 5)
                    and risk() < .39):
                node['type'] = 'event' if risk() < .5 else 'fight'
            if (node['type'] == 'fight' and y >= 5 and ascension >= 7
                    and risk() < (.42 if ascension >= 11 and y >= 8 else .22)):
                node['hazard'] = True
    if ascension == 15 and act == 3:
        nodes['a3f15x2']['next'] = ['a3f16x2']
        nodes['a3f16x2'] = dict(id='a3f16x2', type='boss', x=2, y=16, next=[])
    return nodes
