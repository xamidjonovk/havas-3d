"""Serve the local Havas 3D demo with Python's standard library."""

import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path, PurePosixPath
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parent.parent
PAGES = {
    "index.html", "speech-check.html", "assistant.css", "assistant.mjs",
    "autopilot.mjs", "order.mjs", "speech.mjs",
}
RESOURCE_TYPES = {
    "brand": {".png", ".svg", ".woff", ".woff2", ".txt"},
    "speech": {".js", ".mp3", ".onnx", ".tzf", ".wasm", ".txt"},
}


class DemoHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".wasm": "application/wasm",
        ".mp3": "audio/mpeg",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        path = PurePosixPath(unquote(urlsplit(self.path).path).lstrip("/"))
        parts = path.parts
        allowed = not parts or (
            len(parts) == 1 and parts[0] in PAGES
        ) or (
            len(parts) > 1
            and all(not part.startswith(".") and "\\" not in part for part in parts)
            and path.suffix in RESOURCE_TYPES.get(parts[0], ())
        )
        target = ROOT / (str(path) if parts else "index.html")
        if not allowed or not target.is_file() or ROOT not in target.resolve().parents:
            self.send_error(404, "File not found")
            return None
        return super().send_head()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), DemoHandler) as server:
        print(f"Havas 3D: http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
