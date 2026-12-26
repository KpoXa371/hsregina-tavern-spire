"""Запуск браузерных тестов в изолированном гостевом мире без записей в data/spire.db."""
from pathlib import Path
import os
import subprocess
import sys
import threading

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from run_local import http_server


def main():
    base = '/hsregina-spire-tma/'
    with http_server(int(os.environ.get('TEST_PORT', 0)), base) as httpd:
        env = dict(os.environ, APP_URL=f'http://localhost:{httpd.server_port}{base}')
        print(env['APP_URL'], flush=True)
        worker = threading.Thread(target=httpd.serve_forever, daemon=True)
        worker.start()
        try:
            subprocess.run(['node', 'tests/mobile.cjs', *sys.argv[1:]], cwd=ROOT, env=env, check=True)
        finally:
            httpd.shutdown()
            worker.join(timeout=3)


if __name__ == '__main__':
    main()
