"""Serves Puka Puka Fight Helper on this computer and opens it in the browser.

    python serve.py              # then use http://127.0.0.1:8792/ ; Ctrl+C stops it
    python serve.py --port 9000 --no-open

It sends the headers the engine needs (cross-origin isolation), listens on 127.0.0.1 only, and uses only Python's
standard library.
"""
import argparse
import os
import socket
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

HERE = os.path.dirname(os.path.abspath(__file__))
TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json',
    '.wasm': 'application/wasm',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ini': 'text/plain; charset=utf-8',
}


class Server(ThreadingHTTPServer):
    """Takes the port for itself: on Windows, address reuse would let a second copy bind the same port."""
    allow_reuse_address = False
    daemon_threads = True

    def server_bind(self):
        if hasattr(socket, 'SO_EXCLUSIVEADDRUSE'):
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


class Handler(SimpleHTTPRequestHandler):
    hosts = ()
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, **TYPES}

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=HERE, **kwargs)

    def log_request(self, code='-', size='-'):
        if str(code).isdigit() and int(code) >= 400:
            super().log_request(code, size)

    def end_headers(self):
        self.send_header('Cross-Origin-Opener-Policy', 'same-origin')
        self.send_header('Cross-Origin-Embedder-Policy', 'require-corp')
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def allowed(self):
        # another site can't reach this server under its own name (DNS rebinding)
        if self.headers.get('Host') not in self.hosts:
            self.send_error(403)
            return False
        # files and folders whose names start with a dot aren't part of the site
        if any(part.startswith('.') for part in unquote(urlsplit(self.path).path).split('/') if part):
            self.send_error(404)
            return False
        return True

    def do_GET(self):
        if self.allowed():
            super().do_GET()

    def do_HEAD(self):
        if self.allowed():
            super().do_HEAD()

    def list_directory(self, path):
        self.send_error(404)


def main():
    ap = argparse.ArgumentParser(description='Serve Puka Puka Fight Helper on this computer.')
    ap.add_argument('--port', type=int, default=8792)
    ap.add_argument('--no-open', action='store_true', help="don't open the page in the browser")
    args = ap.parse_args()

    Handler.hosts = (f'127.0.0.1:{args.port}', f'localhost:{args.port}')
    url = f'http://127.0.0.1:{args.port}/'
    try:
        server = Server(('127.0.0.1', args.port), Handler)
    except OSError as e:
        sys.exit(f'Port {args.port} is busy ({e.strerror}). If the helper is already running, use {url}; '
                 'otherwise pass --port with another number.')
    print(f'Puka Puka Fight Helper: {url}')
    print('Ctrl+C stops it.', flush=True)
    if not args.no_open:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
