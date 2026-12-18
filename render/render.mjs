// Render chunk frame three.js via headless Chrome + SwiftShader (CDP).
// Pakai: node render/render.mjs --scene scenes/dunia-vekto --duration 16 --fps 30 --chunk 0 --chunks 8 --out frames
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > -1 ? process.argv[i + 1] : d; };
const SCENE = path.resolve(arg('scene', 'scenes/dunia-vekto'));
const DUR = parseFloat(arg('duration', '16'));
const FPS = parseInt(arg('fps', '30'));
const CHUNK = parseInt(arg('chunk', '0'));
const CHUNKS = parseInt(arg('chunks', '1'));
const OUT = path.resolve(arg('out', 'frames'));
const W = parseInt(arg('width', '1080')), H = parseInt(arg('height', '1920'));
const HQ = arg('quality', 'standard') === 'hq';
const DSF = HQ ? 2 : 1; // HQ: supersampling 2160x3840, downscale saat merge
const CHROME = process.env.CHROME_BIN || 'google-chrome';
const N = Math.round(FPS * DUR);
const per = Math.ceil(N / CHUNKS);
const start = CHUNK * per, end = Math.min(N, start + per);
fs.mkdirSync(OUT, { recursive: true });
const PORT = 9200 + (CHUNK % 50);
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--no-sandbox', '--disable-gpu',
  '--allow-file-access-from-files', '--use-gl=swiftshader', '--enable-unsafe-swiftshader',
  `--user-data-dir=/tmp/rumus-render-chrome-${CHUNK}`, `--window-size=${W},${H}`,
  '--force-device-scale-factor=1', '--hide-scrollbars',
  'file://' + path.join(SCENE, 'scene.html') + (HQ ? '?hq=1' : '')
], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function main() {
  let targets;
  for (let i = 0; i < 60; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      if (targets && targets.length) break; } catch {}
    await sleep(500);
  }
  const page = targets.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 0; const pending = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise(r => {
    const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',
    { width: W, height: H, deviceScaleFactor: DSF, mobile: false });
  let ready = false;
  for (let i = 0; i < 120; i++) {
    const r = await send('Runtime.evaluate',
      { expression: 'JSON.stringify({ready:!!window.__ready,err:window.__err||null})', returnByValue: true });
    const v = JSON.parse(r.result?.result?.value || '{}');
    if (v.err) { console.log('PAGE ERR:', v.err); chrome.kill(); process.exit(1); }
    if (v.ready) { ready = true; break; }
    await sleep(500);
  }
  if (!ready) { console.log('TIMEOUT nunggu scene ready'); chrome.kill(); process.exit(1); }
  const t0 = Date.now();
  for (let f = start; f < end; f++) {
    await send('Runtime.evaluate', { expression: `window.renderFrame(${f / FPS})` });
    const shot = await send('Page.captureScreenshot',
      { format: 'jpeg', quality: HQ ? 95 : 92, captureBeyondViewport: false });
    fs.writeFileSync(path.join(OUT, String(f).padStart(5, '0') + '.jpg'),
      Buffer.from(shot.result.data, 'base64'));
    if ((f - start) % 30 === 0) console.log('frame', f, 'elapsed s', ((Date.now() - t0) / 1000).toFixed(1));
  }
  console.log(`DONE chunk ${CHUNK}/${CHUNKS} frame ${start}-${end - 1} dalam ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  chrome.kill(); process.exit(0);
}
main().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
