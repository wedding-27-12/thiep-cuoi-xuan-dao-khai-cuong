"""Chạy thử thiệp cưới ở local.

    python serve.py

Mặc định mở http://127.0.0.1:8123

Khác với `python -m http.server`, server này tự trả `index.html` cho các link
cá nhân hóa, nên các địa chỉ sau đều xem được:

    /index.html/thienan
    /index.html/thienan/
    /thienan
    /?khach=thienan
"""

import os
import posixpath
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("PORT", "8123"))
HOST = os.environ.get("HOST", "0.0.0.0")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_GET(self):
        parts = urlsplit(self.path)
        path = unquote(parts.path)
        local = os.path.normpath(os.path.join(ROOT, path.lstrip("/")))
        inside = local == ROOT or local.startswith(ROOT + os.sep)

        if not (inside and os.path.isfile(local)) and self._is_page(path):
            self.path = "/index.html"
            if parts.query:
                self.path += "?" + parts.query

        super().do_GET()

    @staticmethod
    def _is_page(path):
        """Đường dẫn không phải file tĩnh thì coi là link thiệp."""
        if path.endswith("/"):
            return "/index.html/" in path or "." not in posixpath.basename(path)
        return "." not in posixpath.basename(path)

    def log_message(self, fmt, *args):
        pass


def main():
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"Thiệp đang chạy tại http://127.0.0.1:{PORT}")
    print(f"Thử link khách: http://127.0.0.1:{PORT}/index.html/thienan/")
    print("Điện thoại cùng Wi-Fi: http://<IP-máy-tính>:%d" % PORT)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
