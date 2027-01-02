import http from "node:http"; import fs from "node:fs"; import path from "node:path";
import { chromium } from "playwright";
const ROOT = path.dirname(new URL(import.meta.url).pathname);
const mime = {".html":"text/html",".js":"text/javascript",".ttf":"font/ttf"};
const server = http.createServer((req,res)=>{
  const rel = decodeURIComponent(req.url.split("?")[0] === "/" ? "src/index.html" : req.url.split("?")[0].replace(/^\//,""));
  fs.readFile(path.join(ROOT, rel),(e,d)=>{ if(e){res.writeHead(404);res.end();} else {res.writeHead(200,{"Content-Type":mime[path.extname(rel)]||"application/octet-stream"});res.end(d);} });
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const port = server.address().port;
const browser = await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist","--no-sandbox"]});
const a=+process.argv[3], b=+process.argv[4], outdir=process.argv[5]||"frames";
fs.mkdirSync(path.join(ROOT,outdir),{recursive:true});
async function worker(w,total){
  const page = await browser.newPage({viewport:{width:1920,height:1080}});
  page.on("pageerror",e=>console.error("PAGEERROR",e.message));
  await page.goto(`http://127.0.0.1:${port}/src/index.html?cap=1`);
  await page.waitForFunction(()=>window.__ready,{timeout:60000});
  for(let f=a+w;f<b;f+=total){
    const out=path.join(ROOT,outdir,String(f).padStart(5,"0")+".jpg");
    await page.evaluate(t=>window.seek(t), f/30);
    await page.screenshot({path:out,type:"jpeg",quality:90});
  }
  await page.close();
}
await Promise.all([worker(0,2),worker(1,2)]);
await browser.close(); server.close();
console.log("done",a,b);
