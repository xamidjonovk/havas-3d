"""Build an allowlisted static bundle. Local speech recognition weights are PUBLIC in this variant."""
from pathlib import Path
from hashlib import sha256
import json
import sys
import subprocess
from zipfile import ZipFile, ZIP_DEFLATED

tools = Path(__file__).resolve().parent
site = tools.parent
pages = "--pages" in sys.argv
out_dir = site / "dist"
out_dir.mkdir(exist_ok=True)
archive = out_dir / ("Havas-3D-pages.zip" if pages else "Havas-3D-local-STT.zip")
assets = [
    "index.html", "_headers", "assistant.css", "brand/havas.svg",
    "brand/fonts/Circe-Regular.woff", "brand/fonts/Circe-Bold.woff",
    "brand/fonts/Circe-ExtraBold.woff", "brand/fonts/Montserrat-LICENSE.txt",
    "speech/LICENSE-tinyasr.txt", "speech/stt/recognizer.js", "speech/stt/microphone.js",
    "speech/stt/stt.tzf", "speech/stt/tinyasr.wasm", "speech/stt/silero_vad.onnx",
    "speech/clips/CREDITS.txt", "speech/clips/start.mp3", "speech/clips/checkout.mp3",
    "speech/clips/partial.mp3", "speech/clips/stop.mp3",
]
bundle = subprocess.check_output([
    "node", "-e",
    "process.stdout.write(require('esbuild').buildSync({"
    "entryPoints: [process.argv[1]], bundle: true, minify: true, write: false,"
    "format: 'esm', target: 'es2022'}).outputFiles[0].contents)",
    str(site / "assistant.mjs"),
], cwd=tools)
if any(marker in bundle for marker in [b"tts-worker", b"/tts/", b"sourceMappingURL"]):
    raise ValueError("Unexpected code in browser bundle")
tmp = archive.with_suffix(".zip.tmp")
extra = {"assistant.mjs":bundle}
if pages:
    model = "speech/stt/stt.tzf"
    worker = "speech/stt/recognizer.js"
    assets.remove(model)
    assets.remove(worker)
    weights = (site / model).read_bytes()
    chunk_size = 20 * 1024 * 1024
    chunks = []
    for start in range(0, len(weights), chunk_size):
        data = weights[start:start+chunk_size]
        name = f"stt-{sha256(data).hexdigest()[:16]}.bin"
        extra["speech/stt/" + name] = data
        chunks.append([name, len(data)])
    js = (site / worker).read_text(encoding="utf-8")
    if js.count("loadBytes('stt.tzf')") != 1:
        raise ValueError("Unexpected recognizer source")
    loader = """
async function loadWeights() {
  const parts = PARTS;
  const output = new Uint8Array(parts.reduce((n, [, size]) => n + size, 0));
  let offset = 0;
  await Promise.all(parts.map(async ([name, size]) => {
    const start = offset;
    offset += size;
    const data = await loadBytes(name);
    if (data.length !== size) throw Error("Invalid model size");
    output.set(data, start);
  }));
  return output;
}
""".replace("PARTS", json.dumps(chunks))
    extra[worker] = (js.replace("loadBytes('stt.tzf')", "loadWeights()") + loader).encode()
    extra["_headers"] = (site / "_headers").read_bytes().rstrip() + (
        b"\n  ! Access-Control-Allow-Origin\n"
        b"\n/speech/stt/stt-*.bin\n  Cache-Control: public, max-age=31536000, immutable\n"
    )
    assets.remove("_headers")
    extra["404.html"] = b'<!doctype html><title>404</title><a href="/">Havas 3D</a>'
with ZipFile(tmp, "w", ZIP_DEFLATED, compresslevel=6) as output:
    for name in assets:
        file = (site / name).resolve()
        if not file.is_relative_to(site.resolve()):
            raise ValueError(name)
        output.write(file, name)
    for name, content in extra.items():
        output.writestr(name, content)
with ZipFile(tmp) as check:
    if check.testzip() or set(check.namelist()) != {*assets, *extra}:
        raise ValueError("Bad archive")
    if pages:
        if max(file.file_size for file in check.infolist()) > 25 * 1024 * 1024:
            raise ValueError("Exceeded Pages file size limit")
        if b"".join(check.read("speech/stt/" + name) for name, _ in chunks) != weights:
            raise ValueError("Model integrity error")
tmp.replace(archive)
print(archive, archive.stat().st_size, "bytes")
