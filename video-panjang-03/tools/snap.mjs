// Snapshot QC: node tools/snap.mjs <outDir> t1,t2,... [width height]
import puppeteer from "/home/hatch/workspace/perkenalan-3d/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js";
import http from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const MIME = { ".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".json":"application/json",
  ".png":"image/png", ".woff2":"font/woff2", ".wav":"audio/wav" };
const server = http.createServer(async (req, res) => {
  try {
    const path = normalize(join(root, decodeURIComponent(new URL(req.url, "http://x").pathname)));
    if (!path.startsWith(root)) throw new Error("outside");
    const data = await readFile(path);
    res.writeHead(200, { "Content-Type": MIME[extname(path)] || "application/octet-stream" });
    res.end(data);
  } catch { res.writeHead(404); res.end("not found"); }
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const [outDir, tsArg, w="1920", h="1080", extra=""] = process.argv.slice(2);
await mkdir(outDir, { recursive: true });
const browser = await puppeteer.launch({
  executablePath: "/home/hatch/workspace/tools/chromium/browsers/chromium/linux-1774680/chrome-linux/chrome",
  args: ["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--enable-webgl","--no-sandbox"],
});
const page = await browser.newPage();
await page.setViewport({ width:+w, height:+h, deviceScaleFactor: 1 });
page.on("console", m => console.log("[console]", m.text()));
page.on("pageerror", e => console.log("[pageerror]", e.message));
await page.goto(`http://127.0.0.1:${port}/index.html?w=${w}${extra}`, { waitUntil:"networkidle0", timeout:60000 });
await page.waitForFunction("window.__ready === true", { timeout:30000 });
for (const t of tsArg.split(",").map(Number)) {
  const t0 = Date.now();
  await page.evaluate(tt => window.__seek(tt), t);
  await page.screenshot({ path: `${outDir}/f_${t.toFixed(2).padStart(6,"0")}.png` });
  console.log(t.toFixed(2), ((Date.now()-t0)/1000).toFixed(2)+"s");
}
await browser.close();
server.close();
