"""Demo server: serves the prototype and a tiny shared store, so a booking made on a phone
appears on the laptop's coach dashboard a moment later.

  python server.py              -> http://127.0.0.1:4410 (this computer only)
  python server.py --lan        -> also reachable from a phone on the same Wi-Fi (prints the address)

Data lives in data/demo-store.json (synthetic only). POST /api/reset clears it.
Production replaces this with the real booking API and database (see ../handoff.md)."""
import json
import socket
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
STORE = ROOT / "data" / "demo-store.json"
LOCK = threading.Lock()
PORT = 4630


def load():
    try:
        return json.loads(STORE.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError):
        return {"enquiries": [], "changes": {}}


def save(data):
    STORE.parent.mkdir(exist_ok=True)
    STORE.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def end_headers(self):
        # Prototype files change often during review: never serve a stale copy
        if "Cache-Control" not in "".join(h.decode("latin-1") for h in getattr(self, "_headers_buffer", [])):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > 100_000:
            raise ValueError("too large")
        return json.loads(self.rfile.read(n) or b"{}")

    def translate_path(self, path):
        # Clean addresses, as on Vercel: /about serves about.html
        p = super().translate_path(path)
        if not Path(p).exists() and Path(p + ".html").is_file():
            return p + ".html"
        return p

    def do_GET(self):
        # Clean addresses: /about.html redirects to /about, like Vercel's cleanUrls
        bare = self.path.split("?")[0].split("#")[0]
        if bare.endswith(".html") and not bare.startswith("/api"):
            q = self.path[len(bare):]
            self.send_response(308)
            self.send_header("Location", ("/" if bare == "/index.html" else bare[:-5]) + q)
            self.end_headers()
            return
        if self.path.startswith("/api/store"):
            with LOCK:
                return self._json(200, load())
        return super().do_GET()

    def do_POST(self):
        try:
            payload = self._body()
        except Exception:
            return self._json(400, {"error": "bad json"})
        with LOCK:
            data = load()
            if self.path == "/api/enquiries":
                data["enquiries"].append(payload)
            elif self.path == "/api/changes":
                # {id, patch}: status changes, enrolments, leave flags made in the dashboard
                data["changes"].setdefault(payload.get("id", "_"), {}).update(payload.get("patch", {}))
            elif self.path == "/api/reset":
                data = {"enquiries": [], "changes": {}}
            else:
                return self._json(404, {"error": "not found"})
            save(data)
        return self._json(200, {"ok": True})

    def log_message(self, fmt, *args):
        if "/api/" in (args[0] if args else ""):
            sys.stderr.write("%s\n" % (fmt % args))


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("8.8.8.8", 80))
        return s.getsockname()[0]
    except OSError:
        return "your-computer-ip"
    finally:
        s.close()


if __name__ == "__main__":
    lan = "--lan" in sys.argv
    host = "0.0.0.0" if lan else "127.0.0.1"
    print(f"Hanzala Musa demo on http://127.0.0.1:{PORT}")
    if lan:
        print(f"On a phone (same Wi-Fi): http://{lan_ip()}:{PORT}")
    ThreadingHTTPServer((host, PORT), Handler).serve_forever()
