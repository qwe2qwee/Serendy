// Serendy screenshot tool — captures every app surface across sizes and themes.
//
// Zero dependencies: uses Node's built-in `fetch` (>=18) and `WebSocket` (>=22)
// to talk to Chrome/Edge over the DevTools Protocol (CDP).
//
// Usage:
//   1) npx expo start --web --port 8081     (separate window; must be reachable first)
//   2) node scripts/shoot.mjs
//
// Env overrides:
//   PORT       dev-server port                      (default 8081)
//   BROWSER    explicit path to chrome.exe/msedge.exe
//   SHOOT_DIR  output directory                     (default C:\Users\ameer\Desktop\shoots)
//   ONLY       capture a single surface by name     (e.g. ONLY=search_query)

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PORT = Number(process.env.PORT ?? 8081);
const BASE_URL = `http://localhost:${PORT}`;
const DEBUG_PORT = Number(process.env.DEBUG_PORT ?? 9222);
const SHOOT_DIR = process.env.SHOOT_DIR ?? 'C:/Users/ameer/Desktop/shoots';
const ONLY = process.env.ONLY ?? '';
const DEVICE_SCALE_FACTOR = 2;

/** Every surface we want documented, with an optional route query. */
const SURFACES = [
  { name: 'discover', route: '/' },
  { name: 'search_default', route: '/search' },
  { name: 'search_query', route: '/search?q=bag' },
  { name: 'search_no_results', route: '/search?q=zzzz' },
  { name: 'saved', route: '/saved' },
  { name: 'assistant', route: '/assistant' },
  { name: 'product_detail', route: '/product/demo-prod-1' },
  { name: 'settings', route: '/settings' },
  { name: 'voice', route: '/voice' },
  { name: 'feedback', route: '/feedback' },
  { name: 'not_found', route: '/not-a-route' },
];

const SIZES = [
  { w: 320, h: 568 },
  { w: 375, h: 667 },
  { w: 390, h: 844 },
  { w: 1100, h: 900 },
];

const THEMES = ['dark', 'light'];

const CHROME_CANDIDATES = [
  process.env.BROWSER,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function log(...args) {
  console.log('[shoot]', ...args);
}

/** Minimal CDP client over the built-in WebSocket. */
class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 0;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener('message', (event) => this.#handle(event.data));
  }

  #handle(raw) {
    let msg;
    try {
      msg = JSON.parse(typeof raw === 'string' ? raw : String(raw));
    } catch {
      return;
    }
    if (typeof msg.id === 'number') {
      const entry = this.pending.get(msg.id);
      if (!entry) return;
      this.pending.delete(msg.id);
      if (msg.error) entry.reject(new Error(`${entry.method}: ${msg.error.message}`));
      else entry.resolve(msg.result);
      return;
    }
    const set = this.listeners.get(msg.method);
    if (set) for (const cb of set) cb(msg.params);
  }

  send(method, params = {}) {
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, cb) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(cb);
    return () => this.listeners.get(method)?.delete(cb);
  }

  once(method, timeoutMs) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        off();
        resolve(null);
      }, timeoutMs);
      const off = this.on(method, (params) => {
        clearTimeout(timer);
        off();
        resolve(params);
      });
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {
      /* already closed */
    }
  }
}

async function waitForHttp(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (res.ok) return await res.json().catch(() => ({}));
    } catch {
      /* not up yet */
    }
    await sleep(500);
  }
  return null;
}

async function findPageTarget() {
  const list = await waitForHttp(`http://127.0.0.1:${DEBUG_PORT}/json/list`, 30000);
  if (!Array.isArray(list)) return null;
  return list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl) ?? null;
}

async function connect() {
  const target = await findPageTarget();
  if (!target) throw new Error('Could not find a Chrome page target on the debug port.');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', () => reject(new Error('CDP websocket failed to open.')), {
      once: true,
    });
  });
  return new CdpClient(ws);
}

/** Waits until react-native-web has mounted its root (#root) with children. */
async function waitForAppMount(cdp, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const { result } = await cdp.send('Runtime.evaluate', {
      expression:
        "(() => { const r = document.getElementById('root'); return document.readyState === 'complete' && !!r && r.childElementCount > 0; })()",
      returnByValue: true,
    });
    if (result?.value === true) return true;
    await sleep(400);
  }
  return false;
}

async function waitForFonts(cdp) {
  try {
    await cdp.send('Runtime.evaluate', {
      expression: 'document.fonts && document.fonts.ready ? document.fonts.ready.then(() => true) : true',
      awaitPromise: true,
      returnByValue: true,
    });
  } catch {
    /* fonts API unavailable */
  }
}

/** Length of the visible text in the DOM — a proxy for "the screen actually painted". */
async function readTextLength(cdp) {
  const { result } = await cdp.send('Runtime.evaluate', {
    expression:
      "(() => { const b = document.body; return b ? (b.innerText || '').trim().length : 0; })()",
    returnByValue: true,
  });
  return typeof result?.value === 'number' ? result.value : 0;
}

/**
 * react-native-web mounts the root synchronously but paints asynchronously, so a
 * screenshot taken right after mount can capture a blank (white) frame. Wait until
 * the DOM has real text before we consider the screen ready.
 */
async function waitForContent(cdp, timeoutMs = 20000, minChars = 2) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await readTextLength(cdp)) >= minChars) return true;
    await sleep(300);
  }
  return false;
}

/** Waits two animation frames so the last committed layout is actually painted. */
async function waitForPaint(cdp) {
  try {
    await cdp.send('Runtime.evaluate', {
      expression:
        'new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))',
      awaitPromise: true,
      returnByValue: true,
    });
  } catch {
    /* rAF unavailable */
  }
}

async function capture(cdp, surface, size, theme, index, total) {
  const url = `${BASE_URL}${surface.route}`;
  const file = path.join(SHOOT_DIR, `${surface.name}_${size.w}x${size.h}_${theme}.png`);

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: size.w,
    height: size.h,
    deviceScaleFactor: DEVICE_SCALE_FACTOR,
    mobile: size.w < 768,
  });
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value: theme }],
  });

  // A blank frame usually means we shot before the first paint; retry a couple of times.
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const loaded = cdp.once('Page.loadEventFired', 60000);
    await cdp.send('Page.navigate', { url });
    await loaded;
    await waitForAppMount(cdp);
    await waitForFonts(cdp);
    const painted = await waitForContent(cdp);
    await waitForPaint(cdp);
    await sleep(800);

    if (painted) break;
    if (attempt < 3) {
      log(`  … retry ${surface.name} ${size.w}x${size.h} ${theme} (blank frame)`);
    } else {
      log(`  ! ${surface.name} ${size.w}x${size.h} ${theme} still has no text after 3 attempts`);
    }
  }

  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: false,
  });
  await writeFile(file, Buffer.from(data, 'base64'));
  log(`(${index}/${total}) ${path.basename(file)}`);
}

async function main() {
  const chromePath = CHROME_CANDIDATES.find((p) => existsSync(p));
  if (!chromePath) {
    throw new Error('No Chrome or Edge executable found. Set BROWSER to its full path.');
  }

  log(`waiting for dev server at ${BASE_URL} ...`);
  const up = await waitForHttp(`${BASE_URL}/`, 60000);
  if (up === null) {
    throw new Error(`Dev server not reachable at ${BASE_URL}. Run: npx expo start --web --port ${PORT}`);
  }
  log('dev server is up.');

  await mkdir(SHOOT_DIR, { recursive: true });
  const profileDir = await mkdtemp(path.join(tmpdir(), 'serendy-shoot-'));

  log(`launching ${path.basename(chromePath)} (headless) ...`);
  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--hide-scrollbars',
      '--force-color-profile=srgb',
      '--disable-gpu',
      '--window-size=1400,1000',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  let cdp;
  try {
    cdp = await connect();
    await cdp.send('Page.enable');

    const surfaces = ONLY ? SURFACES.filter((s) => s.name === ONLY) : SURFACES;
    if (surfaces.length === 0) throw new Error(`ONLY=${ONLY} did not match any surface.`);

    const total = surfaces.length * SIZES.length * THEMES.length;
    let index = 0;
    for (const surface of surfaces) {
      for (const size of SIZES) {
        for (const theme of THEMES) {
          index += 1;
          await capture(cdp, surface, size, theme, index, total);
        }
      }
    }
    log(`done — ${total} screenshots written to ${SHOOT_DIR}`);
  } finally {
    cdp?.close();
    chrome.kill();
    await sleep(500);
    await rm(profileDir, { recursive: true, force: true }).catch(() => {});
  }
}

main().catch((error) => {
  console.error('[shoot] failed:', error.message);
  process.exitCode = 1;
});
