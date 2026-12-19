// Banc Chrome headless piloté en CDP (Node 24 : WebSocket et fetch globaux).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

export async function launchChrome({ port = 9333, profileDir }) {
  fs.rmSync(profileDir, { recursive: true, force: true });
  fs.mkdirSync(profileDir, { recursive: true });
  const proc = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--mute-audio',
      '--autoplay-policy=no-user-gesture-required',
      '--window-size=1440,900',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      const list = await r.json();
      const page = list.find((t) => t.type === 'page');
      if (page) return { proc, wsUrl: page.webSocketDebuggerUrl };
    } catch {}
    await sleep(150);
  }
  proc.kill();
  throw new Error('Chrome ne répond pas sur le port ' + port);
}

export class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    this.errors = [];
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const cb of this.listeners.get(msg.method) ?? []) cb(msg.params);
      }
    });
  }

  static async open(wsUrl) {
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true });
      ws.addEventListener('error', rej, { once: true });
    });
    const page = new Page(ws);
    await page.send('Page.enable');
    await page.send('Runtime.enable');
    await page.send('Log.enable');
    page.on('Runtime.exceptionThrown', (p) => {
      page.errors.push('EXCEPTION ' + (p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text));
    });
    page.on('Runtime.consoleAPICalled', (p) => {
      if (p.type === 'error' || p.type === 'warning') {
        page.errors.push(
          p.type.toUpperCase() + ' ' + p.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 400)
        );
      }
    });
    page.on('Log.entryAdded', (p) => {
      if (p.entry.level === 'error') page.errors.push('LOG ' + p.entry.text.slice(0, 300));
    });
    return page;
  }

  on(method, cb) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(cb);
  }

  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error('Délai dépassé : ' + method));
        }
      }, 60000);
    });
  }

  async eval(expression) {
    const r = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (r.exceptionDetails) {
      throw new Error('eval : ' + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text));
    }
    return r.result.value;
  }

  async viewport({ width, height, dpr = 1, mobile = false }) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: dpr,
      mobile,
    });
    await this.send('Emulation.setTouchEmulationEnabled', mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
    await this.send('Emulation.setUserAgentOverride', {
      userAgent: mobile
        ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
        : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
    });
  }

  async goto(url, waitMs = 1200) {
    const loaded = new Promise((res) => {
      const cb = () => res();
      this.on('Page.loadEventFired', cb);
    });
    await this.send('Page.navigate', { url });
    await Promise.race([loaded, sleep(15000)]);
    await sleep(waitMs);
  }

  async waitFor(expression, timeout = 15000, step = 150) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      try {
        if (await this.eval(`Boolean(${expression})`)) return true;
      } catch {}
      await sleep(step);
    }
    return false;
  }

  // Centre d'un élément visible repéré par sélecteur CSS ou par texte.
  async locate({ selector, text, exact = false, nth = 0 }) {
    return this.eval(`(() => {
      const sel = ${JSON.stringify(selector ?? null)};
      const txt = ${JSON.stringify(text ?? null)}?.toLowerCase() ?? null;
      const exact = ${exact ? 'true' : 'false'};
      const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim().toLowerCase();
      let els = sel ? [...document.querySelectorAll(sel)] : [...document.querySelectorAll('button, a, [role=button], [role=tab], summary, label')];
      if (txt) els = els.filter((e) => {
        const t = norm(e.innerText || e.getAttribute('aria-label'));
        const a = norm(e.getAttribute('aria-label'));
        return exact ? (t === txt || a === txt) : (t.includes(txt) || a.includes(txt));
      });
      els = els.filter((e) => {
        const r = e.getBoundingClientRect();
        const cs = getComputedStyle(e);
        return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
      });
      const el = els[${nth}];
      if (!el) return null;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, count: els.length };
    })()`);
  }

  async click(target, { waitMs = 500 } = {}) {
    const pos = await this.locate(target);
    if (!pos) throw new Error('Introuvable : ' + JSON.stringify(target));
    await sleep(120);
    const pos2 = (await this.locate(target)) ?? pos;
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
      await this.send('Input.dispatchMouseEvent', {
        type,
        x: pos2.x,
        y: pos2.y,
        button: 'left',
        buttons: type === 'mousePressed' ? 1 : 0,
        clickCount: 1,
      });
    }
    await sleep(waitMs);
    return pos2;
  }

  async tap(target, { waitMs = 500 } = {}) {
    const pos = await this.locate(target);
    if (!pos) throw new Error('Introuvable : ' + JSON.stringify(target));
    await sleep(120);
    const p = (await this.locate(target)) ?? pos;
    await this.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] });
    await this.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(waitMs);
    return p;
  }

  async screenshot(file, { fullPage = false, maxHeight = 5200 } = {}) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    let params = { format: 'png' };
    if (fullPage) {
      const m = await this.send('Page.getLayoutMetrics');
      const w = Math.ceil(m.cssContentSize?.width ?? m.contentSize.width);
      const h = Math.min(maxHeight, Math.ceil(m.cssContentSize?.height ?? m.contentSize.height));
      params = { ...params, captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } };
    }
    const { data } = await this.send('Page.captureScreenshot', params);
    fs.writeFileSync(file, Buffer.from(data, 'base64'));
    return file;
  }

  async close() {
    try {
      this.ws.close();
    } catch {}
  }
}
