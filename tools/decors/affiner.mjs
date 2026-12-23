// Agrandit un décor peint (×2) en gardant des traits d'encre francs. Rien n'est inventé : le dessin est le même.
// node affiner.mjs <entrée> <sortie.webp> [resserrement] [netteté] [qualité] [longueur du lissage]
import { spawnSync } from 'node:child_process';
const [IN, OUT, FORCE = '1', NET = '0.5', Q = '80', LONG = '5'] = process.argv.slice(2);
const ff = (a, input) => { const r = spawnSync('ffmpeg', ['-v', 'error', ...a], { input, maxBuffer: 1 << 28 }); if (r.status) throw new Error(String(r.stderr)); return r.stdout; };
const [w0, h0] = String(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', IN]).stdout).trim().split(',').map(Number);
const W = w0 * 2, H = h0 * 2, N = W * H;
const src = ff(['-i', IN, '-vf', `scale=${W}:${H}:flags=lanczos+accurate_rnd+full_chroma_int+full_chroma_inp`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
let C = [0, 1, 2].map((c) => { const f = new Float32Array(N); for (let i = 0; i < N; i++) f[i] = src[i * 3 + c]; return f; });
const luma = (C) => { const y = new Float32Array(N); for (let i = 0; i < N; i++) y[i] = 0.299 * C[0][i] + 0.587 * C[1][i] + 0.114 * C[2][i]; return y; };
const flou = (a, sigma) => { const r = Math.ceil(sigma * 2.5), k = []; let s = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-(i * i) / (2 * sigma * sigma)); k.push(v); s += v; } for (let i = 0; i < k.length; i++) k[i] /= s;
  const t = new Float32Array(N), o = new Float32Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; const yo = y * W; for (let i = -r; i <= r; i++) { const xx = x + i < 0 ? 0 : x + i >= W ? W - 1 : x + i; v += a[yo + xx] * k[i + r]; } t[yo + x] = v; }
  for (let y = 0; y < H; y++) for (let i = -r; i <= r; i++) { const yy = (y + i < 0 ? 0 : y + i >= H ? H - 1 : y + i) * W, ki = k[i + r], yo = y * W; for (let x = 0; x < W; x++) o[yo + x] += t[yy + x] * ki; }
  return o; };
const gradient = (Y) => { const gx = new Float32Array(N), gy = new Float32Array(N); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; gx[i] = (Y[i - W + 1] + 2 * Y[i + 1] + Y[i + W + 1] - Y[i - W - 1] - 2 * Y[i - 1] - Y[i + W - 1]) / 8; gy[i] = (Y[i + W - 1] + 2 * Y[i + W] + Y[i + W + 1] - Y[i - W - 1] - 2 * Y[i - W] - Y[i - W + 1]) / 8; } return [gx, gy]; };
const lire = (a, x, y) => { x = x < 0 ? 0 : x > W - 1.001 ? W - 1.001 : x; y = y < 0 ? 0 : y > H - 1.001 ? H - 1.001 : y; const xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, i = yi * W + xi; return (a[i] * (1 - fx) + a[i + 1] * fx) * (1 - fy) + (a[i + W] * (1 - fx) + a[i + W + 1] * fx) * fy; };
// 1. la direction des traits
{
  const [gx, gy] = gradient(luma(C)); const xx = new Float32Array(N), xy = new Float32Array(N), yy = new Float32Array(N);
  for (let i = 0; i < N; i++) { xx[i] = gx[i] * gx[i]; xy[i] = gx[i] * gy[i]; yy[i] = gy[i] * gy[i]; }
  const E = flou(xx, 2.2), F = flou(xy, 2.2), G = flou(yy, 2.2);
  // 2. lissage le long du trait seulement : les marches d'escalier et le grain du JPEG partent, le bord reste franc
  const L = +LONG, s2 = 2 * (L / 2) ** 2, w = []; for (let k = 0; k <= L; k++) w.push(Math.exp(-(k * k) / s2));
  const S = C.map(() => new Float32Array(N));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; const e = E[i], f = F[i], g = G[i]; const d = Math.sqrt((e - g) * (e - g) + 4 * f * f), l1 = (e + g + d) / 2, an = d / (e + g + 1e-3);
    const m = Math.max(0, Math.min(1, (l1 - 2) / 14)) * Math.max(0, Math.min(1, (an - 0.25) / 0.45));
    if (m < 0.02) { for (let c = 0; c < 3; c++) S[c][i] = C[c][i]; continue; }
    // vecteur du trait : perpendiculaire au gradient dominant
    let tx = -f, ty = l1 - g; const n = Math.hypot(tx, ty); // (gradient = (l1-g, f))
    if (n < 1e-6) { tx = e >= g ? 0 : 1; ty = e >= g ? 1 : 0; } else { const gx1 = (l1 - g) / n, gy1 = f / n; tx = -gy1; ty = gx1; }
    for (let c = 0; c < 3; c++) { const a = C[c]; let v = a[i], p = 1; for (let k = 1; k <= L; k++) { v += (lire(a, x + tx * k, y + ty * k) + lire(a, x - tx * k, y - ty * k)) * w[k]; p += 2 * w[k]; } S[c][i] = a[i] * (1 - m) + (v / p) * m; } }
  C = S;
}
// 3. chaque pixel d'un bord va chercher sa couleur un peu plus loin de ce bord : la transition se resserre, sans halo
{
  const [gx, gy] = gradient(luma(C)); const M = new Float32Array(N); for (let i = 0; i < N; i++) M[i] = Math.min(24, Math.hypot(gx[i], gy[i]));
  const B = flou(M, 1.3), F = +FORCE, D = C.map(() => new Float32Array(N));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let dx = 0, dy = 0; if (x > 0 && x < W - 1 && y > 0 && y < H - 1) { dx = (B[i - 1] - B[i + 1]) * 0.5 * F; dy = (B[i - W] - B[i + W]) * 0.5 * F; const l = Math.hypot(dx, dy); if (l > F) { dx *= F / l; dy *= F / l; } } for (let c = 0; c < 3; c++) D[c][i] = lire(C[c], x + dx, y + dy); }
  C = D;
}
// 4. un peu de netteté, bornée par les couleurs voisines : pas de liseré clair autour des traits
const A = +NET, out = Buffer.alloc(N * 3);
for (let c = 0; c < 3; c++) { const a = C[c], b = flou(a, 1.2); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let mn = 255, mx = 0; for (let j = -2; j <= 2; j += 1) for (let k = -2; k <= 2; k += 2) { const yy = y + j < 0 ? 0 : y + j >= H ? H - 1 : y + j, xx = x + k < 0 ? 0 : x + k >= W ? W - 1 : x + k, v = a[yy * W + xx]; if (v < mn) mn = v; if (v > mx) mx = v; } const v = a[i] + (a[i] - b[i]) * A * 2; out[i * 3 + c] = Math.max(0, Math.min(255, Math.round(v < mn ? mn : v > mx ? mx : v))); } }
ff(['-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', '-', '-c:v', 'libwebp', '-quality', Q, '-compression_level', '6', '-preset', 'drawing', OUT], out);
console.log(OUT, `${W}x${H}`);
