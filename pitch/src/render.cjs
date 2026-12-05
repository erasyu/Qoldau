// Renders the film.
//   node pitch/src/render.cjs stills <lang> <outDir> <t1,t2,...> [--plain]
//   node pitch/src/render.cjs video  <lang> <outFile.mp4>
// Needs: web/node_modules (three), a Chromium for Playwright and ffmpeg.
// Override the lookups with PLAYWRIGHT_CORE, CHROMIUM and FFMPEG.
const fs = require("fs");
const http = require("http");
const path = require("path");
const { execSync, spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "../..");
const FPS = 30;
const DURATION = 33;

const playwright = require(
  process.env.PLAYWRIGHT_CORE ??
    path.join(execSync("npm root -g").toString().trim(), "@playwright/cli/node_modules/playwright-core"),
);

function chromiumPath() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const base = path.join(process.env.LOCALAPPDATA ?? "", "ms-playwright");
  const dir = fs.existsSync(base) && fs.readdirSync(base).filter((d) => /^chromium-\d+$/.test(d)).sort().pop();
  return dir ? path.join(base, dir, "chrome-win64/chrome.exe") : undefined;
}

const ffmpegPath = () =>
  process.env.FFMPEG ?? execSync('python -c "import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())"').toString().trim();

// Serves only what the film needs: never the whole repo (it holds secrets).
const ALLOWED = ["/pitch/src/", "/web/node_modules/three/", "/web/public/models/", "/web/public/draco/"];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".wasm": "application/wasm", ".woff2": "font/woff2" };

function serve() {
  const server = http.createServer((req, res) => {
    const url = path.posix.normalize(decodeURIComponent(req.url.split("?")[0]));
    const file = path.join(ROOT, url);
    if (!ALLOWED.some((p) => url.startsWith(p)) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done(server)));
}

(async () => {
  const [mode, lang, target, times] = process.argv.slice(2);
  const plain = process.argv.includes("--plain");
  const shift = process.argv.find((a) => a.startsWith("--shift="));
  const server = await serve();
  const browser = await playwright.chromium.launch({
    executablePath: chromiumPath(),
    args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--force-color-profile=srgb"],
  });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const base = `http://127.0.0.1:${server.address().port}`;
  await page.goto(`${base}/pitch/src/film/film.html?lang=${lang}${plain ? "&plain" : ""}${shift ? `&shift=${shift.slice(8)}` : ""}`);
  await page.waitForFunction(() => window.ready || window.failed, null, { timeout: 120000 });
  const failed = await page.evaluate(() => window.failed);
  if (failed) throw new Error(failed);

  const cdp = await page.context().newCDPSession(page);
  const grab = async (t, format, quality) => {
    // two animation frames: the canvas and the DOM titles are both presented
    await page.evaluate((at) => new Promise((done) => {
      window.renderAt(at);
      requestAnimationFrame(() => requestAnimationFrame(done));
    }), t);
    const { data } = await cdp.send("Page.captureScreenshot", { format, ...(quality ? { quality } : {}) });
    return Buffer.from(data, "base64");
  };

  if (mode === "stills") {
    fs.mkdirSync(target, { recursive: true });
    for (const t of times.split(",").map(Number)) {
      fs.writeFileSync(path.join(target, `${lang}-${t.toFixed(2).padStart(5, "0")}.png`), await grab(t, "png"));
    }
  } else {
    const ffmpeg = spawn(ffmpegPath(), [
      "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
      "-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p",
      "-c:v", "libx264", "-preset", "slow", "-crf", "18",
      "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
      "-movflags", "+faststart", target,
    ], { stdio: ["pipe", "inherit", "inherit"] });
    const finished = new Promise((done, fail) => ffmpeg.on("close", (code) => (code ? fail(new Error(`ffmpeg ${code}`)) : done())));
    const frames = DURATION * FPS;
    const started = Date.now();
    for (let i = 0; i < frames; i++) {
      const jpg = await grab(i / FPS, "jpeg", 96);
      if (!ffmpeg.stdin.write(jpg)) await new Promise((done) => ffmpeg.stdin.once("drain", done));
      if (i % 150 === 149) console.log(`${lang}: ${i + 1}/${frames}  ${((Date.now() - started) / 1000).toFixed(0)}s`);
    }
    ffmpeg.stdin.end();
    await finished;
    console.log(`${lang}: done in ${((Date.now() - started) / 1000).toFixed(0)}s -> ${target}`);
  }
  if (errors.length) console.log("page errors:\n" + [...new Set(errors)].slice(0, 8).join("\n"));
  await browser.close();
  server.close();
})().catch((e) => {
  console.error("FAIL", e.message.slice(0, 900));
  process.exit(1);
});
