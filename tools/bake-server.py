#!/usr/bin/env python3
"""Local server for baking: serves the puffies folder and saves PUT /baked/<style>/<id>.webp.

Run from the puffies folder:  python3 tools/bake-server.py 8825
then open http://127.0.0.1:8825/tools/bake.html
"""
import http.server, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OK = re.compile(r"^/baked/[a-z-]+/([a-z0-9-]+\.webp|faces\.json)$")

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def do_PUT(self):
        if not OK.match(self.path):
            self.send_error(400, "bad path")
            return
        n = int(self.headers.get("Content-Length", 0))
        if n <= 0 or n > 2_000_000:
            self.send_error(400, "bad size")
            return
        dest = os.path.join(ROOT, self.path.lstrip("/"))
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, "wb") as f:
            f.write(self.rfile.read(n))
        self.send_response(204)
        self.end_headers()

    def log_message(self, *a):
        pass

port = int(sys.argv[1]) if len(sys.argv) > 1 else 8825
http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
