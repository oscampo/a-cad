"""Desde esta carpeta, python3 navegador.py > resultados.json (Playwright y Chromium)."""
import gzip, json, shutil, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
files = ["src/solido.js", "tools/evaluacion-geonel/prueba.mjs"]
for folder in ["geonel", "replicad-opencascadejs"]:
    files += [str(p.relative_to(root)) for p in (root / "node_modules" / folder / "dist").iterdir()
              if p.suffix in (".mjs", ".js", ".wasm") and not any(x in p.name for x in ("_mt", "_multi"))]

class Local(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/":
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.end_headers()
            self.wfile.write(b"<!doctype html><title>CAD</title>")
        elif self.path[1:] in files:
            super().do_GET()
        else:
            self.send_error(404)

    def translate_path(self, path):
        return str(root / path[1:])

    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(("127.0.0.1", 0), Local)
threading.Thread(target=server.serve_forever, daemon=True).start()
sizes = {}
for path in files:
    if path.endswith(".wasm"):
        data = (root/path).read_bytes()
        sizes[path] = dict(bytes=len(data), gzip9=len(gzip.compress(data, 9)))
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    runs = []
    for name in ["geonel", "occt", "occt", "geonel", "geonel", "occt"]:
        ctx = browser.new_context()
        page = ctx.new_page()
        page.goto("http://127.0.0.1:%d/" % server.server_port)
        result = page.evaluate("""name=>new Promise((ok,fail)=>{
          const w=new Worker('/tools/evaluacion-geonel/prueba.mjs',{type:'module'});
          const timer=setTimeout(()=>{w.terminate(); fail('timeout')},90000);
          w.onerror=e=>fail(e.message);
          w.onmessage=e=>{clearTimeout(timer);w.terminate();ok(e.data)};
          w.postMessage(name);
        })""",name)
        if 'error' in result:
            raise RuntimeError(result['error'])
        runs.append(result)
        ctx.close()
    print(json.dumps(dict(chromium=browser.version, wasm=sizes, runs=runs),indent=2))
    browser.close()
server.shutdown()
