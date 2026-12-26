"""Локальный кэш неизменённых шрифтов Google Fonts и соответствующих лицензий OFL.

python font_cache.py — заблаговременная загрузка при наличии доступа к GitHub.
При обычном запуске server.py загрузка фоновая. Для отключения SPIRE_FETCH_FONTS=0.
"""
from __future__ import annotations

import hashlib
import logging
import os
import struct
import threading
import time
from http.client import HTTPException, HTTPSConnection
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import quote

DIRECTORY = Path(__file__).resolve().parent / 'docs' / 'assets' / 'fonts'
HOST = 'raw.githubusercontent.com'
# https://github.com/google/fonts/blob/main/ofl/inter/METADATA.pb
# https://github.com/google/fonts/blob/main/ofl/russoone/METADATA.pb
SOURCES = {
    'Inter': ('inter', 'Inter[opsz,wght].ttf', 'Inter-Variable.ttf', '400 900'),
    'Russo One': ('russoone', 'RussoOne-Regular.ttf', 'RussoOne-Regular.ttf', '400'),
}
LOG = logging.getLogger('spire.fonts')
_warming = threading.Event()


def _download(folder, filename):
    # Не используем перенаправления, cookies, прокси или параметры запросов к игре.
    client = HTTPSConnection(HOST, timeout=4)
    maximum = 65536 if filename == 'OFL.txt' else 3 * 1024 * 1024
    deadline = time.monotonic() + 6
    try:
        path = f'/google/fonts/main/ofl/{folder}/{quote(filename, safe=",")}'
        client.request('GET', path, headers={'User-Agent': 'Tavern-Spire-font-cache/1'})
        stream = client.getresponse()
        if stream.status != 200 or stream.length is not None and stream.length > maximum:
            raise ValueError('Не удалось получить файл из Google Fonts')
        length = stream.length
        buf = bytearray()
        while True:
            if time.monotonic() > deadline:
                raise TimeoutError
            chunk = stream.read1(65536)
            if not chunk:
                break
            buf.extend(chunk)
            if len(buf) > maximum:
                raise ValueError('Превышен размер файла')
        if length is not None and length != len(buf):
            raise ValueError('Неполная загрузка')
        return bytes(buf)
    finally:
        client.close()


def _validate(family, license_text, font):
    if b'Copyright' not in license_text or b'SIL OPEN FONT LICENSE Version 1.1' not in license_text:
        raise ValueError('Нет лицензии OFL')
    license_text.decode('utf-8')
    if not font.startswith(b'\0\1\0\0') or len(font) < 12000:
        raise ValueError('Неверный формат TTF')
    tables = int.from_bytes(font[4:6], 'big')
    if not 3 <= tables <= 256:
        raise ValueError('Повреждены таблицы TTF')
    tags = set()
    for i in range(tables):
        tag, _, offset, size = struct.unpack_from('>4sIII', font, 12 + i * 16)
        if offset + size > len(font):
            raise ValueError('Неполный файл шрифта')
        tags.add(tag)
    needed = {b'head', b'name', b'cmap', b'glyf'}
    if family == 'Inter':
        needed.add(b'fvar')
    if not needed <= tags or family.encode('utf-16-be') not in font:
        raise ValueError('Не совпадает семейство шрифта')


def _files(family):
    folder, _, filename, _ = SOURCES[family]
    return DIRECTORY / filename, DIRECTORY / (folder + '-OFL.txt')


def _commit(path, content):
    with NamedTemporaryFile(dir=DIRECTORY, prefix='.spire-', delete=False) as handle:
        temp = Path(handle.name)
        try:
            handle.write(content)
        except OSError:
            handle.close()
            temp.unlink(missing_ok=True)
            raise
    try:
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def fill():
    ok = True
    for family, (folder, source, _, _) in SOURCES.items():
        font, license_file = _files(family)
        try:
            if font.is_file() and license_file.is_file():
                try:
                    _validate(family, license_file.read_bytes(), font.read_bytes())
                    continue
                except ValueError:
                    pass
            license_text = _download(folder, 'OFL.txt')
            content = _download(folder, source)
            _validate(family, license_text, content)
            if DIRECTORY.resolve() != DIRECTORY:
                raise ValueError('Каталог шрифтов находится вне проекта')
            DIRECTORY.mkdir(parents=True, exist_ok=True)
            _commit(license_file, license_text)
            _commit(font, content)
            LOG.info('В кэше %s', family)
        except (HTTPException, OSError, ValueError):
            LOG.info('%s недоступен. Используется системная замена.', family)
            ok = False
    return ok


def start():
    if os.getenv('SPIRE_FETCH_FONTS', '1').strip().lower() in ('0', 'false', 'off', 'no'):
        return

    def warm():
        try:
            fill()
        finally:
            _warming.clear()

    _warming.set()
    threading.Thread(target=warm, name='font-cache', daemon=True).start()


def stylesheet(if_none_match=None):
    state = 'pending' if _warming.is_set() else 'ready'
    lines = [f':root{{--spire-fonts-state:{state}}}']
    for family, (_, _, _, weight) in SOURCES.items():
        font, license_file = _files(family)
        sources = ['local("Inter Variable")', 'local("InterVariable")'] if family == 'Inter' else []
        if font.is_file() and license_file.is_file():
            sources.append(f'url("./fonts/{font.name}?v={font.stat().st_mtime_ns:x}") format("truetype")')
        sources.append(f'local("{family}")')
        if family == 'Russo One':
            sources.append('local("RussoOne-Regular")')
        lines.append(f'@font-face{{font-family:"{family}";font-style:normal;font-weight:{weight};'
                     f'font-display:swap;src:{",".join(sources)}}}')
    body = '\n'.join(lines).encode()
    tag = '"' + hashlib.sha256(body).hexdigest()[:24] + '"'
    headers = {'ETag': tag, 'Cache-Control': 'no-cache', 'Content-Type': 'text/css; charset=utf-8',
               'X-Content-Type-Options': 'nosniff'}
    return (304, b'', headers) if if_none_match == tag else (200, body, headers)


if __name__ == '__main__':
    logging.basicConfig(level=logging.INFO, format='%(message)s')
    ready = fill()
    (DIRECTORY.parent / 'fonts.css').write_bytes(stylesheet()[1])
    raise SystemExit(0 if ready else 1)
