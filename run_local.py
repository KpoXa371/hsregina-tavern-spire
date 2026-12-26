"""Минимальный статический сервер. Не публикует .env, тесты или служебные папки."""
from __future__ import annotations

import argparse
import threading
import sys
import errno
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

SITE = Path(__file__).resolve().parent / 'docs'


def http_server(port=8790, base='/'):
    class Pages(SimpleHTTPRequestHandler):
        extensions_map = dict(SimpleHTTPRequestHandler.extensions_map,
                              **{'.mjs': 'text/javascript', '.js': 'text/javascript', '.ttf': 'font/ttf'})

        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(SITE), **kwargs)

        def log_message(self, fmt, *args):
            if len(args) > 1 and str(args[1]).startswith(('4', '5')):
                print('HTTP', args[1], urlsplit(self.path).path)

        def list_directory(self, path):
            return self.send_error(404)

        def send_head(self):
            path = unquote(urlsplit(self.path).path)
            if not path.startswith(base) or '..' in path.split('/') or chr(92) in path:
                return self.send_error(404)
            self.path = '/' + path[len(base):]
            return super().send_head()

    class AssetsServer(ThreadingHTTPServer):
        # При первой загрузке браузер запрашивает стили и граф модулей одновременно.
        request_queue_size = 48
        # В Windows повторное использование адреса может отдать запросы старой копии игры.
        allow_reuse_address = sys.platform != 'win32'

    return AssetsServer(('127.0.0.1', port), Pages)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Шпиль Таверны · HSRegina')
    parser.add_argument('--port', type=int)
    parser.add_argument('--open', action='store_true')
    args = parser.parse_args()
    try:
        serving = http_server(8790 if args.port is None else args.port)
    except OSError as err:
        if args.port is not None or err.errno not in (errno.EADDRINUSE, 10048):
            raise
        print('Порт 8790 занят. Запускаю на 8791. Браузер хранит прогресс для каждого порта отдельно.', flush=True)
        serving = http_server(8791)
    with serving as httpd:
        url = f'http://localhost:{httpd.server_port}/'
        print('HSRegina ·', url, flush=True)
        if args.open:
            threading.Timer(.35, webbrowser.open, (url,)).start()
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
