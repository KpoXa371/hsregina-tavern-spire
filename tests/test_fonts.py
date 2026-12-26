"""Проверки загрузки и кэширования шрифтов без обращения к внешней сети."""
import struct
import sys
import unittest
from http.client import HTTPConnection
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import font_cache
import server


def font_sample(family):
    """Минимальный заголовок таблиц TTF для проверки отбраковки оборванных ответов."""
    font = bytearray(16384)
    struct.pack_into('>IH', font, 0, 0x10000, 5)
    for index, field in enumerate([b'head', b'name', b'cmap', b'glyf', b'fvar']):
        struct.pack_into('>4sIII', font, 12 + index * 16, field, 0, 256 + index * 16, 16)
    font.extend(family.encode('utf-16-be'))
    return bytes(font)


def simulated_download(folder, filename):
    if filename == 'OFL.txt':
        return b'Copyright\nSIL OPEN FONT LICENSE Version 1.1'
    return font_sample('Inter' if folder == 'inter' else 'Russo One')


class FontTests(unittest.TestCase):
    def setUp(self):
        cache = TemporaryDirectory(dir=server.ROOT)
        self.addCleanup(cache.cleanup)
        self.fonts = Path(cache.name) / 'fonts'
        override = patch.object(font_cache, 'DIRECTORY', self.fonts)
        override.start()
        self.addCleanup(override.stop)

    def test_incomplete_download_never_published(self):
        with patch.object(font_cache, '_download', side_effect=TimeoutError):
            assert not font_cache.fill()
        with patch.object(font_cache, '_download', return_value=b'<html>failure</html>'):
            assert not font_cache.fill()
        assert not self.fonts.exists()
        _, css, _ = font_cache.stylesheet()
        assert b'url(' not in css and b'local("Inter")' in css and b'local("Russo One")' in css

    def test_warm_cache_and_conditional_request(self):
        cold = font_cache.stylesheet()[2]['ETag']
        with patch.object(font_cache, '_download', side_effect=simulated_download) as fetch:
            assert font_cache.fill() and fetch.call_count == 4
            assert font_cache.fill() and fetch.call_count == 4
        assert len(list(self.fonts.glob('*.ttf'))) == len(list(self.fonts.glob('*-OFL.txt'))) == 2
        status, css, headers = font_cache.stylesheet(cold)
        assert status == 200 and b'https:' not in css and css.count(b'./fonts/') == 2
        assert b'font-weight:400 900' in css
        assert font_cache.stylesheet(headers['ETag'])[:2] == (304, b'')

    def test_stylesheet_http_is_local(self):
        with patch.object(font_cache, '_download', side_effect=AssertionError):
            with server.local_server(':memory:', '127.0.0.1', 0) as httpd:
                worker = Thread(target=httpd.serve_forever, args=(.01,), daemon=True)
                worker.start()
                try:
                    headers = {}
                    for expected in [200, 304]:
                        conn = HTTPConnection(*httpd.server_address, timeout=4)
                        try:
                            conn.request('GET', '/assets/fonts.css', headers=headers)
                            result = conn.getresponse()
                            assert result.status == expected
                            assert result.getheader('Content-Type').startswith('text/css')
                            headers['If-None-Match'] = result.getheader('ETag')
                            assert result.read().count(b'@font-face') == (2 if expected == 200 else 0)
                        finally:
                            conn.close()
                finally:
                    httpd.shutdown()
                    worker.join()
