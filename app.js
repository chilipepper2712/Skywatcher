{
'use strict';
/* ========== Geometry ========== */
const BB = {s: 10.72, w: 106.615, n: 10.885, e: 106.86};
const LAT0 = 10.8, LON0 = 106.73;
const KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KY = 110574;
const xy = ([la, lo]) => [(lo - LON0) * KX, (la - LAT0) * KY];
const ll = ([x, y]) => [LAT0 + y / KY, LON0 + x / KX];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const circle = (c, r, n = 44) => { const p = xy(c), o = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; o.push(ll([p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)])); } return o; };
const box = (s, w, n, e) => [[s, w], [s, e], [n, e], [n, w]];
function pip(pt, poly) { // poly in xy
  let c = false; const [x, y] = pt;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  let t = L ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
}
function polyDist(p, poly) { // signed: negative inside
  let m = Infinity; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) m = Math.min(m, segDist(p, poly[j], poly[i]));
  return pip(p, poly) ? -m : m;
}
function bboxOf(poly) { let a = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of poly) { a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; } return a; }

/* ========== Zones (DEMO) ========== */
// Runway axis of Tân Sơn Nhất from OSM runway geometry
const RWA = xy([10.8237, 106.66953]), RWB = xy([10.81137, 106.63683]);
const rdx = (RWB[0] - RWA[0]) / dist(RWA, RWB), rdy = (RWB[1] - RWA[1]) / dist(RWA, RWB);
const along = (p, d, off) => [p[0] + rdx * d - rdy * off, p[1] + rdy * d + rdx * off];
const rect = (p1, d1, p2, d2, h1, h2) => [along(p1, d1, h1), along(p2, d2, h2), along(p2, d2, -h2), along(p1, d1, -h1)].map(ll);
const TSN_C = ll([(RWA[0] + RWB[0]) / 2, (RWA[1] + RWB[1]) / 2]);
const ZONES = [
  {id: 'tsn-core', name: 'Sân bay Tân Sơn Nhất, vùng lõi', lv: 'P', kind: 'Sân bay', pts: rect(RWA, -1500, RWB, 1500, 1350, 1350), note: 'Đường băng, sân đỗ, khu quân sự trong sân bay'},
  {id: 'tsn-app-e', name: 'Hành lang tiếp cận TSN, hướng đông bắc', lv: 'P', kind: 'Sân bay', pts: rect(RWA, -1500, RWA, -6500, 1100, 1900), note: 'Tàu bay hạ cánh/cất cánh thấp'},
  {id: 'tsn-app-w', name: 'Hành lang tiếp cận TSN, hướng tây nam', lv: 'P', kind: 'Sân bay', pts: rect(RWB, 1500, RWB, 6500, 1100, 1900), note: 'Tàu bay hạ cánh/cất cánh thấp'},
  {id: 'tsn-ctr', name: 'Vùng kiểm soát quanh TSN', lv: 'R', ceil: 30, kind: 'Sân bay', pts: circle(TSN_C, 4300, 60), note: 'Chỉ bay thấp, cần phép bay'},
  {id: 'qk7', name: 'Khu vực Bộ Tư lệnh Quân khu 7', lv: 'P', kind: 'Quân sự', pts: circle([10.7992, 106.6668], 420), note: 'Vị trí ước lượng'},
  {id: 'btl', name: 'Khu vực Bộ Tư lệnh TP.HCM', lv: 'P', kind: 'Quân sự', pts: circle([10.7792, 106.6772], 300), note: 'Vị trí ước lượng'},
  {id: 'catlai', name: 'Cảng Cát Lái', lv: 'P', kind: 'Quân sự / cảng', pts: box(10.752, 106.780, 10.768, 106.800), note: 'Khu cảng do quân đội quản lý'},
  {id: 'dinh', name: 'Dinh Độc Lập', lv: 'P', kind: 'Cơ quan nhà nước', pts: circle([10.7770, 106.6955], 320), note: ''},
  {id: 'ubnd', name: 'Trụ sở UBND TP', lv: 'P', kind: 'Cơ quan nhà nước', pts: circle([10.7765, 106.7012], 200), note: ''},
  {id: 'uscg', name: 'Khu lãnh sự quán Lê Duẩn', lv: 'P', kind: 'Ngoại giao', pts: circle([10.7833, 106.7003], 220), note: ''},
  {id: 'cbd', name: 'Cụm cao tầng trung tâm Q.1', lv: 'R', ceil: 60, kind: 'Cao tầng', pts: [[10.7690, 106.6985], [10.7700, 106.7075], [10.7790, 106.7088], [10.7815, 106.7040], [10.7760, 106.6985]], note: 'Nhiều toà >100 m, nhiễu GPS'},
  {id: 'tt', name: 'Khu đô thị Thủ Thiêm', lv: 'R', ceil: 60, kind: 'Cao tầng', pts: box(10.7690, 106.7110, 10.7840, 106.7270), note: 'Công trình đang xây, cẩu tháp'},
  {id: 'pmh', name: 'Cụm cao tầng Phú Mỹ Hưng', lv: 'R', ceil: 60, kind: 'Cao tầng', pts: box(10.7225, 106.7085, 10.7335, 106.7250), note: ''},
  {id: 'l81', name: 'Cụm Landmark / Vinhomes Central Park', lv: 'R', ceil: 60, kind: 'Cao tầng', pts: circle([10.7948, 106.7215], 550), note: 'Toà 461 m'},
  {id: 'bt', name: 'Chợ Bến Thành và phố đi bộ', lv: 'R', ceil: 50, kind: 'Đông người', pts: [[10.7705, 106.6968], [10.7716, 106.7005], [10.7745, 106.7048], [10.7760, 106.7040], [10.7735, 106.6990], [10.7722, 106.6960]], note: 'Không bay ngang qua đám đông'},
  {id: 'cr', name: 'Bệnh viện Chợ Rẫy (bãi trực thăng)', lv: 'R', ceil: 40, kind: 'Y tế', pts: circle([10.7579, 106.6593], 300), note: 'Ưu tiên trực thăng cấp cứu'},
  {id: 'svd', name: 'Sân vận động Thống Nhất', lv: 'R', ceil: 50, kind: 'Đông người', pts: circle([10.7612, 106.6636], 230), note: 'Khi có sự kiện'},
];
for (const z of ZONES) z.ceil = z.ceil || 0;
const SVC = [[10.790, 106.628], [10.842, 106.630], [10.846, 106.672], [10.826, 106.712], [10.858, 106.752], [10.882, 106.786], [10.882, 106.842], [10.848, 106.858], [10.800, 106.858], [10.770, 106.812], [10.742, 106.762], [10.722, 106.742], [10.722, 106.688], [10.742, 106.662], [10.748, 106.645], [10.765, 106.640]];
const SVCxy = SVC.map(xy);
const HUBS = [
  {id: 'H7', name: 'Hub Q.7 Tân Phong', p: [10.7392, 106.7032]},
  {id: 'H2', name: 'Hub Q.2 An Phú', p: [10.8015, 106.7488]},
  {id: 'H5', name: 'Hub Q.5 Chợ Lớn', p: [10.7538, 106.6688]},
  {id: 'H9', name: 'Hub Q.9 Khu Công nghệ cao', p: [10.8432, 106.7962]},
];
const DIST_LABELS = [['Q.1', 10.7756, 106.7004], ['Q.3', 10.7845, 106.6840], ['Q.4', 10.7590, 106.7045], ['Q.5', 10.7550, 106.6670], ['Q.2', 10.7870, 106.7500], ['Q.7', 10.7360, 106.7230], ['Q.9', 10.8420, 106.8120], ['Tân Bình', 10.7970, 106.6480]];
const nearDist = p => { let b = null, m = Infinity; for (const d of DIST_LABELS) { const k = (d[1] - p[0]) ** 2 + (d[2] - p[1]) ** 2; if (k < m) { m = k; b = d[0]; } } return b; };

/* ========== Grid & routing ========== */
const CELL = 100, ORG = xy([BB.s, BB.w]), END = xy([BB.n, BB.e]);
const GW = Math.ceil((END[0] - ORG[0]) / CELL), GH = Math.ceil((END[1] - ORG[1]) / CELL), N = GW * GH;
const blocked = new Uint8Array(N), cost = new Float32Array(N), ceil = new Uint16Array(N), rzone = new Int16Array(N), water = new Uint8Array(N);
const cxy = i => [ORG[0] + (i % GW + .5) * CELL, ORG[1] + (Math.floor(i / GW) + .5) * CELL];
const cellAt = p => { const c = Math.floor((p[0] - ORG[0]) / CELL), r = Math.floor((p[1] - ORG[1]) / CELL); return (c < 0 || r < 0 || c >= GW || r >= GH) ? -1 : r * GW + c; };
let waterPolys = [];
function rasterPoly(poly, fn) {
  const b = bboxOf(poly);
  const c0 = Math.max(0, Math.floor((b[0] - ORG[0]) / CELL)), c1 = Math.min(GW - 1, Math.floor((b[2] - ORG[0]) / CELL));
  const r0 = Math.max(0, Math.floor((b[1] - ORG[1]) / CELL)), r1 = Math.min(GH - 1, Math.floor((b[3] - ORG[1]) / CELL));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = r * GW + c; if (pip(cxy(i), poly)) fn(i); }
}
function buildGrid() {
  blocked.fill(0); ceil.fill(120); rzone.fill(-1);
  ZONES.forEach((z, zi) => {
    z.xy = z.pts.map(xy); z.bb = bboxOf(z.xy);
    if (z.lv === 'P') rasterPoly(z.xy, i => { blocked[i] = 1; });
    else rasterPoly(z.xy, i => { if (z.ceil < ceil[i]) { ceil[i] = z.ceil; rzone[i] = zi; } });
  });
  // clearance: cells within ~100 m of a prohibited cell get a penalty
  const near = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (blocked[i]) {
    const r = Math.floor(i / GW), c = i % GW;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && cc >= 0 && rr < GH && cc < GW) near[rr * GW + cc] = 1; }
  }
  for (let i = 0; i < N; i++) {
    if (blocked[i]) { cost[i] = Infinity; continue; }
    let k = water[i] ? .72 : 1;
    if (rzone[i] >= 0) k += 1.3;
    if (near[i]) k += 1.2;
    cost[i] = k;
  }
}
class Heap { constructor() { this.a = []; this.f = []; } push(i, f) { const a = this.a, F = this.f; let n = a.length; a.push(i); F.push(f); while (n) { const p = (n - 1) >> 1; if (F[p] <= f) break; a[n] = a[p]; F[n] = F[p]; n = p; } a[n] = i; F[n] = f; }
  pop() { const a = this.a, F = this.f, top = a[0], li = a.pop(), lf = F.pop(), L = a.length; if (L) { let n = 0; for (;;) { let c = 2 * n + 1; if (c >= L) break; if (c + 1 < L && F[c + 1] < F[c]) c++; if (F[c] >= lf) break; a[n] = a[c]; F[n] = F[c]; n = c; } a[n] = li; F[n] = lf; } return top; } get size() { return this.a.length; } }
const G = new Float32Array(N), FROM = new Int32Array(N), CLOSED = new Uint8Array(N);
function astar(s, t) {
  if (s < 0 || t < 0 || blocked[t]) return null;
  G.fill(Infinity); CLOSED.fill(0); FROM.fill(-1);
  const tc = t % GW, tr = Math.floor(t / GW), h = i => { const dx = Math.abs(i % GW - tc), dy = Math.abs(Math.floor(i / GW) - tr); return .72 * (Math.max(dx, dy) + .4142 * Math.min(dx, dy)); };
  const H = new Heap(); G[s] = 0; H.push(s, h(s));
  const D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
  while (H.size) {
    const i = H.pop(); if (CLOSED[i]) continue; if (i === t) break; CLOSED[i] = 1;
    const c = i % GW, r = Math.floor(i / GW);
    for (const [dc, dr, w] of D) {
      const cc = c + dc, rr = r + dr; if (cc < 0 || rr < 0 || cc >= GW || rr >= GH) continue;
      const j = rr * GW + cc; if (blocked[j] || CLOSED[j]) continue;
      if (dc && dr && (blocked[r * GW + cc] || blocked[rr * GW + c])) continue;
      const g = G[i] + w * (cost[i] + cost[j]) / 2;
      if (g < G[j]) { G[j] = g; FROM[j] = i; H.push(j, g + h(j)); }
    }
  }
  if (!isFinite(G[t])) return null;
  const path = []; for (let i = t; i !== -1; i = FROM[i]) path.push(i); return path.reverse();
}
function lineCells(a, b) { const n = Math.max(1, Math.ceil(dist(a, b) / (CELL / 3))), o = []; for (let k = 0; k <= n; k++) o.push(cellAt([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n])); return o; }
function smooth(pts, cells) {
  const out = [pts[0]]; let i = 0;
  while (i < pts.length - 1) {
    let best = i + 1;
    for (let j = pts.length - 1; j > i + 1; j--) {
      let mx = 0; for (let k = i; k <= j; k++) mx = Math.max(mx, cost[cells[k]] || 1);
      if (lineCells(pts[i], pts[j]).every(c => c >= 0 && !blocked[c] && cost[c] <= mx + 1e-6)) { best = j; break; }
    }
    out.push(pts[best]); i = best;
  }
  return out;
}
let CRUISE = 100;
function planLeg(aLL, bLL) {
  const A = xy(aLL), B = xy(bLL), s = cellAt(A), t = cellAt(B);
  const cells = astar(s, t); if (!cells) return null;
  const raw = cells.map(cxy); raw[0] = A; raw[raw.length - 1] = B;
  const sm = smooth(raw, cells);
  // densify into waypoints where ceiling changes
  const wps = []; let crossed = new Set();
  const altAt = p => { const c = cellAt(p); return Math.max(20, Math.min(CRUISE, c >= 0 && ceil[c] < 120 ? ceil[c] - 5 : CRUISE)); };
  for (let k = 0; k < sm.length; k++) {
    const p = sm[k]; wps.push({p, alt: altAt(p)});
    if (k < sm.length - 1) {
      const q = sm[k + 1], n = Math.floor(dist(p, q) / 50); let last = altAt(p);
      for (let m = 1; m < n; m++) {
        const r = [p[0] + (q[0] - p[0]) * m / n, p[1] + (q[1] - p[1]) * m / n], a = altAt(r), c = cellAt(r);
        if (c >= 0 && rzone[c] >= 0) crossed.add(ZONES[rzone[c]].name);
        if (a !== last) { wps.push({p: r, alt: Math.min(a, last)}); last = a; }
      }
    }
  }
  const P = wps.map(w => w.p), cum = [0]; for (let k = 1; k < P.length; k++) cum.push(cum[k - 1] + dist(P[k - 1], P[k]));
  return {wps, P, cum, len: cum[cum.length - 1], crossed: [...crossed], maxAlt: Math.max(...wps.map(w => w.alt))};
}
function legBlocked(leg, fromS) { // does remaining path cross prohibited cells?
  for (let k = 0; k < leg.P.length - 1; k++) { if (leg.cum[k + 1] < fromS) continue; if (lineCells(leg.P[k], leg.P[k + 1]).some(c => c >= 0 && blocked[c])) return true; }
  return false;
}

/* ========== Map ========== */
const probe = document.createElement('i'); probe.style.display = 'none'; document.body.appendChild(probe);
const css = n => { probe.style.color = `var(${n})`; return getComputedStyle(probe).color; };
const map = L.map('map', {preferCanvas: true, zoomControl: true, minZoom: 11, maxZoom: 17, maxBounds: [[BB.s - .03, BB.w - .05], [BB.n + .03, BB.e + .05]], attributionControl: true}).setView([10.79, 106.72], 13);
map.attributionControl.setPrefix(false).addAttribution('Nền © OpenStreetMap contributors (ODbL) · Vùng bay: dữ liệu demo');
const canvas = L.canvas({padding: .3});
map.createPane('zonesPane').style.zIndex = 420;
map.createPane('routePane').style.zIndex = 440;
const zoneR = L.canvas({padding: .3, pane: 'zonesPane'}), routeR = L.svg({pane: 'routePane'});
const base = {};
function dec(a) { let x = 0, y = 0; const o = []; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; o.push([(y + 1072000) / 1e5, (x + 10661500) / 1e5]); } return o; }
function styleBase() {
  const S = {w: {fillColor: css('--sea'), fillOpacity: 1, stroke: false}, k: {fillColor: css('--park'), fillOpacity: 1, stroke: false},
    r: {color: css('--sea'), weight: 3}, c: {color: css('--sea'), weight: 2}, t: {color: css('--r3'), weight: 1.2}, s: {color: css('--r2'), weight: 1.6},
    p: {color: css('--r2'), weight: 2.4}, m: {color: css('--r1'), weight: 2.6}, a: {color: css('--mute'), weight: 1, dashArray: '4 4', fill: false}, rw: {color: css('--mute'), weight: 5}};
  for (const k in base) base[k].setStyle(S[k]);
}
function drawBase(D) {
  const polys = ['w', 'k'], order = ['k', 'w', 'r', 'c', 't', 's', 'p', 'm', 'a', 'rw'];
  for (const k of order) {
    const g = D[k].map(dec);
    base[k] = polys.includes(k) ? L.polygon(g.map(r => [r]), {renderer: canvas, interactive: false}) : L.polyline(g, {renderer: canvas, interactive: false, smoothFactor: 1.2});
    if (k !== 't') base[k].addTo(map);
  }
  styleBase();
  // water cells become preferred corridor
  waterPolys = D.w.map(r => dec(r).map(xy)).filter(p => p.length > 3);
  for (const p of waterPolys) rasterPoly(p, i => { water[i] = 1; });
  map.on('zoomend', () => { if (map.getZoom() >= 14) base.t.addTo(map); else base.t.remove(); });
}
const layers = {P: L.layerGroup().addTo(map), R: L.layerGroup().addTo(map), svc: L.layerGroup().addTo(map), routes: L.layerGroup().addTo(map), trails: L.layerGroup().addTo(map), hubs: L.layerGroup().addTo(map), labels: L.layerGroup().addTo(map), drones: L.layerGroup().addTo(map)};
function drawZones() {
  layers.P.clearLayers(); layers.R.clearLayers(); layers.svc.clearLayers();
  L.polygon(SVC, {renderer: zoneR, color: css('--ink'), weight: 1.5, dashArray: '6 6', fill: false, interactive: false, opacity: .55}).addTo(layers.svc);
  for (const z of ZONES) {
    const P = z.lv === 'P', c = css(P ? '--bad' : '--warn');
    L.polygon(z.pts, {renderer: zoneR, color: c, weight: z.tfr ? 2.5 : 1.4, dashArray: z.tfr ? '6 5' : null, fillColor: c, fillOpacity: P ? .2 : .14})
      .bindTooltip(`<b>${esc(z.name)}</b><br>${P ? 'Cấm bay' : 'Hạn chế, trần ' + z.ceil + ' m'} · ${esc(z.kind)}${z.note ? '<br>' + esc(z.note) : ''}`, {sticky: true})
      .addTo(layers[z.lv]);
  }
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
function drawStatic() {
  for (const h of HUBS) L.marker(h.p, {icon: L.divIcon({className: '', html: `<div class="hub">${h.id.slice(1)}</div>`, iconSize: [0, 0]}), keyboard: false}).bindTooltip(h.name).addTo(layers.hubs);
  for (const d of DIST_LABELS) L.marker([d[1], d[2]], {icon: L.divIcon({className: '', html: `<div class="dl">${d[0]}</div>`, iconSize: [0, 0]}), interactive: false, keyboard: false}).addTo(layers.labels);
}

/* ========== State ========== */
const CLIENTS = ['Nhà thuốc Minh Tâm', 'Sài Gòn Fresh Mart', 'Lab xét nghiệm Hoà Bình', 'K-Tech linh kiện', 'Tiệm bánh Mây', 'Văn phòng phẩm Thiên Long Phát', 'Phòng khám Đa khoa An Tâm', 'Cà phê Rang Mộc'];
const PRI = ['Thường', 'Gấp', 'Y tế'];
const MODELS = [{m: 'Quad X4', kg: 5, spd: 15}, {m: 'Hexa H6', kg: 8, spd: 13}];
const S = {t: 0, speed: 5, sel: null, selOrder: null, filter: 'all', pick: null, tfrMode: false, orders: [], drones: [], alerts: [], seq: 1024, aseq: 1, tfrN: 1, draft: null};
const now0 = new Date(); now0.setHours(9, 12, 0, 0); const T0 = now0.getTime();
const clockStr = t => new Date(T0 + t * 1000).toLocaleTimeString('vi-VN', {hour12: false});
let rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function randDest(ctr, R = 6000) {
  const C = xy(ctr);
  for (let k = 0; k < 400; k++) {
    const a = rnd() * 2 * Math.PI, rr = 1200 + rnd() * (R - 1200), q = [C[0] + rr * Math.cos(a), C[1] + rr * Math.sin(a)], p = ll(q), c = cellAt(q);
    if (pip(q, SVCxy) && c >= 0 && !blocked[c] && cost[c] < 2) return p;
  }
  return [10.78, 106.70];
}
function mkDrones() {
  const spec = [['H7', 0], ['H7', 1], ['H7', 0], ['H2', 0], ['H2', 0], ['H2', 1], ['H5', 0], ['H5', 1], ['H9', 0], ['H9', 0]];
  spec.forEach(([h, mi], i) => { const hub = HUBS.find(x => x.id === h), M = MODELS[mi];
    S.drones.push({id: 'SKY-' + String(i + 1).padStart(2, '0'), model: M.m, kg: M.kg, spd: M.spd, hub, pos: xy(hub.p), alt: 0, hdg: 0, bat: 70 + Math.round(rnd() * 30), state: 'idle', mis: null, trail: [], seed: rnd() * 100, alerts: new Set(), vs: 0, gs: 0}); });
}
function mkOrder(client, hub, dest, kg, pri) {
  const o = {id: 'DH-' + (S.seq++), client, hub, dest, kg, pri, status: 'wait', drone: null, t: S.t, area: nearDist(dest)};
  S.orders.unshift(o); return o;
}
const STATE_VI = {idle: 'Sẵn sàng', climb: 'Cất cánh', cruise: 'Đang bay', descend: 'Hạ độ cao', drop: 'Thả hàng', land: 'Hạ cánh', charge: 'Đang sạc'};
const ORDER_VI = {wait: 'Chờ phân công', fly: 'Đang giao', done: 'Đã giao', fail: 'Huỷ / lỗi'};

/* ========== Dispatch ========== */
const needBat = (len, d) => len * 2 / 1000 * (d.kg > 5 ? 4.6 : 4.1) + 3 + 15; // round trip + hover + 15% reserve
const candidates = (hub, kg, len) => S.drones.filter(d => d.state === 'idle' && d.hub === hub && d.kg >= kg && d.bat >= needBat(len, d)).sort((a, b) => b.bat - a.bat);
function pickDrone(o, plan) { return candidates(o.hub, o.kg, plan.len)[0] || null; }
function assign(o) {
  const out = planLeg(o.hub.p, o.dest); if (!out) { o.status = 'fail'; o.reason = 'Không tìm được lộ trình'; return false; }
  const d = pickDrone(o, out); if (!d) return false;
  const back = planLeg(o.dest, o.hub.p); if (!back) return false;
  o.status = 'fly'; o.drone = d; o.tStart = S.t; o.eta = S.t + (out.len / d.spd) + 60;
  d.mis = {o, legs: [out, back], li: 0, s: 0, hold: 0}; d.state = 'climb'; d.trail = [];
  addAlert('info', d, null, 'dispatch', `${d.id} nhận ${o.id}, ${(out.len / 1000).toFixed(1)} km, trần ${out.maxAlt} m`);
  return true;
}
function autoDispatch() {
  if (!$('#autoAssign').checked) return;
  for (const o of [...S.orders].reverse().sort((a, b) => b.pri - a.pri)) if (o.status === 'wait') assign(o);
}

/* ========== Simulation ========== */
function legPos(leg, s) {
  let k = 1; while (k < leg.cum.length - 1 && leg.cum[k] < s) k++;
  const a = leg.P[k - 1], b = leg.P[k], seg = leg.cum[k] - leg.cum[k - 1] || 1, f = Math.max(0, Math.min(1, (s - leg.cum[k - 1]) / seg));
  return {p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], hdg: Math.atan2(b[0] - a[0], b[1] - a[1]), alt: leg.wps[k].alt, k};
}
function stepDrone(d, dt) {
  const m = d.mis; d.gs = 0; d.vs = 0;
  if (d.state === 'idle') { d.bat = Math.min(100, d.bat + dt * .02); return; }
  if (d.state === 'charge') { d.bat = Math.min(100, d.bat + dt * .25); if (d.bat >= 85) d.state = 'idle'; return; }
  const leg = m.legs[m.li];
  d.bat = Math.max(0, d.bat - dt * (d.state === 'cruise' ? (d.kg > 5 ? .075 : .062) : .085));
  if (d.state === 'climb') { const tgt = leg.wps[0].alt; d.vs = 5; d.alt = Math.min(tgt, d.alt + 5 * dt); if (d.alt >= tgt) d.state = 'cruise'; return; }
  if (d.state === 'cruise') {
    m.s = Math.min(leg.len, m.s + d.spd * dt); d.gs = d.spd;
    const L = legPos(leg, m.s); d.hdg = L.hdg;
    const t = d.t || 0, w = 16 * Math.sin(S.t / 21 + d.seed) + 9 * Math.sin(S.t / 6.3 + d.seed * 2);
    const fade = Math.min(1, m.s / 150, (leg.len - m.s) / 150);
    d.pos = [L.p[0] + Math.cos(L.hdg) * w * fade, L.p[1] - Math.sin(L.hdg) * w * fade];
    let tgt = L.alt; for (let k = L.k; k < leg.wps.length && leg.cum[k] - m.s < 450; k++) tgt = Math.min(tgt, leg.wps[k].alt);
    const da = tgt - d.alt; d.vs = Math.sign(da) * Math.min(3, Math.abs(da) / dt); d.alt += d.vs * dt;
    if (m.s >= leg.len) d.state = 'descend';
    return;
  }
  if (d.state === 'descend') { const floor = m.li === 0 ? 15 : 0; d.vs = -4; d.alt = Math.max(floor, d.alt - 4 * dt); if (d.alt <= floor) { if (m.li === 0) { d.state = 'drop'; m.hold = 35; } else land(d); } return; }
  if (d.state === 'drop') { m.hold -= dt; if (m.hold <= 0) { const o = m.o; o.status = 'done'; o.tDone = S.t; addAlert('info', d, null, 'done', `${o.id} đã giao tại ${o.area}`); m.li = 1; m.s = 0; d.state = 'climb'; } }
}
function land(d) { d.alt = 0; d.state = 'charge'; d.pos = xy(d.hub.p); d.mis = null; }
function geofence(d) {
  if (!d.mis || d.state === 'charge' || d.state === 'idle') { d.alerts.clear(); d.level = 0; return; }
  let level = 0; const now = new Set();
  for (const z of ZONES) {
    const [x, y] = d.pos; if (x < z.bb[0] - 400 || x > z.bb[2] + 400 || y < z.bb[1] - 400 || y > z.bb[3] + 400) continue;
    const dd = polyDist(d.pos, z.xy);
    if (z.lv === 'P') {
      if (dd < 0) { now.add('in:' + z.id); level = 2; if (!d.alerts.has('in:' + z.id)) addAlert('crit', d, z, 'breach', `${d.id} đang ở TRONG vùng cấm ${z.name}`); }
      else if (dd < 150) { now.add('near:' + z.id); level = Math.max(level, 1); if (!d.alerts.has('near:' + z.id)) addAlert('warn', d, z, 'near', `${d.id} cách vùng cấm ${z.name} ${Math.round(dd)} m`); }
    } else if (dd < 0 && d.alt > z.ceil + 2) {
      now.add('ceil:' + z.id); level = Math.max(level, 1);
      if (!d.alerts.has('ceil:' + z.id)) addAlert('warn', d, z, 'ceil', `${d.id} bay ${Math.round(d.alt)} m, vượt trần ${z.ceil} m tại ${z.name}`);
    }
  }
  d.alerts = now; d.level = level;
}
function addAlert(sev, d, z, type, msg, ack) {
  const a = {id: S.aseq++, t: S.t, sev, drone: d ? d.id : null, zone: z ? z.name : null, type, msg, ack: sev === 'info' || !!ack};
  S.alerts.unshift(a); if (S.alerts.length > 200) S.alerts.length = 200;
  if (sev !== 'info' && booted) toast(a);
  dirty = true;
}
function toast(a) {
  const el = document.createElement('div'); el.className = 'toast ' + a.sev; el.textContent = clockStr(a.t) + '  ' + a.msg;
  $('#toasts').prepend(el); setTimeout(() => el.remove(), 6000);
  while ($('#toasts').children.length > 4) $('#toasts').lastChild.remove();
}
function reroute(d, why) {
  const m = d.mis; if (!m) return;
  const here = ll(d.pos);
  if (m.li === 0) {
    const nl = planLeg(here, m.o.dest);
    if (!nl) { m.o.status = 'fail'; m.o.reason = 'Điểm giao nằm trong vùng cấm'; const bk = planLeg(here, d.hub.p); if (bk) { m.legs = [bk, bk]; m.li = 1; m.s = 0; d.state = 'cruise'; } addAlert('crit', d, null, 'abort', `${m.o.id} huỷ: điểm giao bị cấm. ${d.id} quay về hub`); return; }
    m.legs[0] = nl; m.s = 0; const bk = planLeg(m.o.dest, d.hub.p); if (bk) m.legs[1] = bk;
  } else { const bk = planLeg(here, d.hub.p); if (bk) { m.legs[1] = bk; m.s = 0; } }
  if (d.state === 'climb' || d.state === 'descend') d.state = d.state === 'climb' ? 'climb' : 'cruise';
  addAlert('info', d, null, 'reroute', `${d.id} đã tái định tuyến${why ? ' (' + why + ')' : ''}`);
}
function checkRoutes(zone) {
  for (const d of S.drones) if (d.mis) {
    const m = d.mis, leg = m.legs[m.li]; let hit = legBlocked(leg, m.s) || (m.li === 0 && legBlocked(m.legs[1], 0));
    if (!hit) continue;
    if ($('#autoReroute').checked) { addAlert('warn', d, zone, 'conflict', `Lộ trình ${d.id} cắt ${zone.name}, đã tự tái định tuyến`, true); reroute(d, zone.name); }
    else addAlert('crit', d, zone, 'conflict', `Lộ trình ${d.id} cắt ${zone.name}. Cần tái định tuyến`);
  }
}

/* ========== Rendering ========== */
const $ = s => document.querySelector(s);
const droneSvg = c => `<svg viewBox="-15 -15 30 30"><g stroke="${c}" stroke-width="2.2" fill="var(--panel)"><path d="M-8 -8L8 8M8 -8L-8 8"/><circle cx="-8" cy="-8" r="4"/><circle cx="8" cy="-8" r="4"/><circle cx="-8" cy="8" r="4"/><circle cx="8" cy="8" r="4"/></g><path d="M0 -13L4 -6H-4Z" fill="${c}"/><circle r="3" fill="${c}"/></svg>`;
const markers = new Map(), trails = new Map();
function droneColor(d) { return d.level === 2 ? css('--bad') : d.level === 1 ? css('--warn') : d === S.sel ? css('--route') : css('--ink'); }
function renderDrones() {
  for (const d of S.drones) {
    let mk = markers.get(d);
    if (!mk) {
      mk = L.marker(ll(d.pos), {icon: L.divIcon({className: '', html: `<div class="dr"><div class="rot"></div><em></em></div>`, iconSize: [0, 0]}), zIndexOffset: 1000}).addTo(layers.drones);
      mk.on('click', () => select(d)); markers.set(d, mk); mk._c = '';
    }
    const hidden = d.state === 'idle' || d.state === 'charge';
    mk.setOpacity(hidden ? 0 : 1);
    if (hidden) continue;
    mk.setLatLng(ll(d.pos));
    const el = mk.getElement(); if (!el) continue;
    const col = droneColor(d); if (mk._c !== col) { el.querySelector('.rot').innerHTML = droneSvg(col); mk._c = col; }
    el.querySelector('.rot').style.transform = `rotate(${d.hdg}rad)`;
    el.querySelector('em').textContent = `${d.id} · ${Math.round(d.alt)}m`;
  }
}
let routeLines = [];
function renderRoutes() {
  for (const l of routeLines) l.remove(); routeLines = [];
  for (const d of S.drones) if (d.mis) {
    const m = d.mis, sel = d === S.sel || (S.selOrder && S.selOrder.drone === d);
    m.legs.forEach((leg, i) => {
      if (i < m.li) return;
      const l = L.polyline(leg.P.map(ll), {renderer: routeR, color: css('--route'), weight: sel ? 3.5 : 2, opacity: sel ? .95 : .45, dashArray: i === 1 ? '2 6' : null, interactive: false}).addTo(layers.routes);
      routeLines.push(l);
    });
    if (m.li === 0) routeLines.push(L.circleMarker(ll(xy(m.o.dest)), {renderer: routeR, radius: 5, color: css('--route'), fillColor: css('--panel'), fillOpacity: 1, weight: 2.5}).bindTooltip(`${m.o.id} · ${esc(m.o.client)}`).addTo(layers.routes));
  }
  if (S.draft && S.draft.plan) {
    routeLines.push(L.polyline(S.draft.plan.P.map(ll), {renderer: routeR, color: css('--route'), weight: 3, dashArray: '8 6', interactive: false}).addTo(layers.routes));
  }
  if (S.draft && S.draft.dest) routeLines.push(L.circleMarker(S.draft.dest, {renderer: routeR, radius: 7, color: css('--route'), fillColor: css('--route'), fillOpacity: .5, weight: 2}).addTo(layers.routes));
}
function renderTrails() {
  for (const d of S.drones) {
    let t = trails.get(d); if (!t) { t = L.polyline([], {renderer: canvas, color: css('--ink'), weight: 1.5, opacity: .45, interactive: false}).addTo(layers.trails); trails.set(d, t); }
    if (d.mis && (d.state === 'cruise' || d.state === 'climb' || d.state === 'descend')) { d.trail.push(ll(d.pos)); if (d.trail.length > 90) d.trail.shift(); }
    else if (!d.mis) d.trail = [];
    t.setLatLngs(d.trail);
  }
}
const fmtKm = m => (m / 1000).toFixed(1) + ' km';
const fmtDur = s => s < 60 ? Math.round(s) + ' s' : Math.round(s / 60) + ' ph';
function etaOf(d) {
  const m = d.mis; if (!m) return null; let rem = 0;
  if (m.li === 0) rem = (m.legs[0].len - m.s) / d.spd + (d.state === 'climb' ? 20 : 0) + 25;
  return rem;
}
function renderOrders() {
  const f = S.filter, L0 = S.orders.filter(o => f === 'all' || o.status === f || (f === 'done' && o.status === 'fail'));
  $('#orderList').innerHTML = L0.length ? L0.map(o => {
    const st = o.status === 'fly' ? 'fly' : o.status === 'done' ? 'ok' : o.status === 'fail' ? 'bad' : 'wait';
    const extra = o.status === 'fly' && o.drone ? `${o.drone.id} · còn ${fmtDur(etaOf(o.drone) || 0)}` : o.status === 'done' ? `giao lúc ${clockStr(o.tDone).slice(0, 5)}` : o.status === 'fail' ? esc(o.reason || '') : 'chưa có drone phù hợp';
    return `<button class="row${S.selOrder === o ? ' sel' : ''}" data-o="${o.id}"><div class="t"><span>${o.id} · ${esc(o.client)}</span><span class="st ${st}">${ORDER_VI[o.status]}</span></div>
      <div class="s"><span>${o.hub.id} → ${esc(o.area)} · ${o.kg} kg${o.pri ? ' · <b style="color:var(--bad)">' + PRI[o.pri] + '</b>' : ''}</span><span>${extra}</span></div>
      ${o.status === 'wait' ? `<div class="bar" style="margin:6px 0 0"><span class="btn sm" data-assign="${o.id}" role="button">Phân công ngay</span></div>` : ''}</button>`;
  }).join('') : '<p class="small">Không có đơn nào ở mục này.</p>';
}
function renderFleet() {
  $('#fleetList').innerHTML = S.drones.map(d => {
    const b = Math.round(d.bat), cls = b < 25 ? 'crit' : b < 45 ? 'low' : '';
    const st = d.mis ? (d.level === 2 ? 'bad' : 'fly') : d.state === 'charge' ? 'wait' : 'ok';
    return `<button class="row${S.sel === d ? ' sel' : ''}" data-d="${d.id}"><div class="t"><span>${d.id} <span class="small">${d.model}, ${d.kg} kg</span></span><span class="st ${st}">${STATE_VI[d.state]}</span></div>
      <div class="s"><span>${d.hub.name}</span><span>${d.mis ? Math.round(d.alt) + ' m · ' + Math.round(d.gs * 3.6) + ' km/h · ' + d.mis.o.id : ''}</span></div>
      <div class="batt" title="Pin ${b}%"><i class="${cls}" style="width:${b}%"></i></div></button>`;
  }).join('');
}
function renderAlerts() {
  const A = [...S.alerts].sort((x, y) => (x.ack - y.ack) || (y.t - x.t));
  $('#alertList').innerHTML = A.length ? A.slice(0, 80).map(a => `<div class="row al ${a.sev}${a.ack ? ' done' : ''}" data-a="${a.id}"><div class="t"><span>${a.sev === 'crit' ? 'Nghiêm trọng' : a.sev === 'warn' ? 'Cảnh báo' : 'Thông tin'}</span><span class="small">${clockStr(a.t)}</span></div>
    <div style="font-size:14px">${esc(a.msg)}</div>
    ${a.sev !== 'info' && !a.ack ? `<div class="bar" style="margin:6px 0 0">${a.drone ? `<button class="btn sm" data-go="${a.drone}">Xem drone</button>` : ''}${a.type === 'conflict' || a.type === 'breach' || a.type === 'near' ? `<button class="btn sm" data-rr="${a.drone}">Tái định tuyến</button>` : ''}<button class="btn sm" data-ack="${a.id}">Đã xử lý</button></div>` : ''}</div>`).join('') : '<p class="small">Chưa có cảnh báo.</p>';
}
function renderZoneList() {
  $('#zoneList').innerHTML = ZONES.map(z => `<div class="row" data-z="${z.id}"><div class="t"><span>${esc(z.name)}</span><span class="st ${z.lv === 'P' ? 'bad' : 'wait'}">${z.lv === 'P' ? 'Cấm' : 'Trần ' + z.ceil + ' m'}</span></div>
    <div class="s"><span>${esc(z.kind)}${z.note ? ' · ' + esc(z.note) : ''}</span>${z.tfr ? `<button class="btn sm" data-del="${z.id}">Gỡ</button>` : ''}</div></div>`).join('');
}
function renderDetail() {
  const el = $('#detail'), d = S.sel || (S.selOrder && S.selOrder.drone && S.selOrder.status === 'fly' ? S.selOrder.drone : null);
  const o = S.selOrder;
  if (!d && !o) { el.classList.remove('on'); return; }
  el.classList.add('on');
  if (!d) { el.innerHTML = `<h3>${o.id}<button class="btn sm" id="closeDet">Đóng</button></h3><div class="small">${esc(o.client)} · ${o.hub.name} → ${esc(o.area)} (${o.dest[0].toFixed(5)}, ${o.dest[1].toFixed(5)}) · ${o.kg} kg · ${PRI[o.pri]} · ${ORDER_VI[o.status]}${o.reason ? ' · ' + esc(o.reason) : ''}</div>`; return; }
  const m = d.mis, leg = m ? m.legs[m.li] : null;
  const next = leg && d.state === 'cruise' ? legPos(leg, d.mis.s).k : 0;
  el.innerHTML = `<h3><span>${d.id} <span class="small">${d.model}, tải ${d.kg} kg</span></span><button class="btn sm" id="closeDet">Đóng</button></h3>
    <div class="small">${STATE_VI[d.state]}${m ? ' · ' + m.o.id + ' · ' + esc(m.o.client) + ' · ' + (m.li === 0 ? 'chiều đi' : 'quay về ' + d.hub.id) : ' · tại ' + d.hub.name}</div>
    <div class="tele"><div><b>${Math.round(d.alt)} m</b><span>độ cao</span></div><div><b>${Math.round(d.gs * 3.6)}</b><span>km/h</span></div><div><b>${Math.round(d.bat)}%</b><span>pin</span></div><div><b>${m && m.li === 0 ? fmtDur(etaOf(d)) : '–'}</b><span>tới điểm giao</span></div></div>
    ${leg ? `<div class="small" style="margin-bottom:4px">Chặng hiện tại ${fmtKm(leg.len)}, trần cao nhất ${leg.maxAlt} m${leg.crossed.length ? ', qua vùng hạn chế: ' + leg.crossed.map(esc).join(', ') : ''}</div>
    <table><thead><tr><th>WP</th><th>Vĩ độ</th><th>Kinh độ</th><th>Độ cao</th></tr></thead><tbody>${leg.wps.map((w, i) => { const p = ll(w.p); return `<tr style="${i === next ? 'font-weight:800;color:var(--route)' : i < next ? 'opacity:.5' : ''}"><td>${i + 1}</td><td>${p[0].toFixed(5)}</td><td>${p[1].toFixed(5)}</td><td>${w.alt} m</td></tr>`; }).join('')}</tbody></table>
    <div class="bar" style="margin-top:8px"><button class="btn sm" id="copyWp">Copy waypoint JSON</button><button class="btn sm" id="rrBtn">Tái định tuyến</button><button class="btn sm" id="follow" aria-pressed="${S.follow ? 'true' : 'false'}">${S.follow ? 'Bỏ bám theo' : 'Bám theo'}</button></div>` : ''}`;
}
function renderKpis() {
  const fly = S.drones.filter(d => d.mis).length, wait = S.orders.filter(o => o.status === 'wait').length, done = S.orders.filter(o => o.status === 'done').length, al = S.alerts.filter(a => !a.ack).length;
  $('#kFly').textContent = `${fly}/${S.drones.length}`; $('#kWait').textContent = wait; $('#kDone').textContent = done; $('#kAlert').textContent = al;
  $('#bOrders').textContent = S.orders.filter(o => o.status === 'wait' || o.status === 'fly').length; $('#bFleet').textContent = fly;
  const b = $('#bAlerts'); b.textContent = al; b.classList.toggle('hot', al > 0);
  $('#clock').textContent = clockStr(S.t);
}
let dirty = true, booted = false;
function renderPanels() {
  const tab = document.querySelector('.tabs [aria-selected=true]').dataset.tab;
  if (tab === 'orders') renderOrders(); else if (tab === 'fleet') renderFleet(); else if (tab === 'alerts') renderAlerts();
  renderDetail(); renderKpis();
}

/* ========== Interaction ========== */
function select(d) { S.sel = d; S.selOrder = d.mis ? d.mis.o : null; if (d.mis) map.panTo(ll(d.pos)); renderRoutes(); renderPanels(); }
function hint(t) { const h = $('#hint'); h.textContent = t || ''; h.classList.toggle('on', !!t); map.getContainer().style.cursor = t ? 'crosshair' : ''; }
document.querySelector('.tabs').addEventListener('click', e => {
  const b = e.target.closest('[data-tab]'); if (!b) return;
  document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
  document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + b.dataset.tab));
  if (b.dataset.tab === 'zones') renderZoneList(); renderPanels();
});
document.querySelector('.seg').addEventListener('click', e => { const b = e.target.closest('[data-sp]'); if (!b) return; S.speed = +b.dataset.sp; document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
$('#oFilter').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; S.filter = b.dataset.f; document.querySelectorAll('#oFilter button').forEach(x => x.setAttribute('aria-pressed', x === b)); renderOrders(); });
$('#orderList').addEventListener('click', e => {
  const a = e.target.closest('[data-assign]');
  if (a) { const o = S.orders.find(x => x.id === a.dataset.assign); if (!assign(o)) { addAlert('warn', null, null, 'nodrone', `${o.id}: không có drone rảnh đủ pin/tải ở ${o.hub.name}`); toast(S.alerts[0]); } renderRoutes(); renderPanels(); return; }
  const r = e.target.closest('[data-o]'); if (!r) return; const o = S.orders.find(x => x.id === r.dataset.o);
  S.selOrder = o; S.sel = o.status === 'fly' ? o.drone : null; map.panTo(o.dest); renderRoutes(); renderPanels();
});
$('#fleetList').addEventListener('click', e => { const r = e.target.closest('[data-d]'); if (!r) return; const d = S.drones.find(x => x.id === r.dataset.d); select(d); if (!d.mis) map.panTo(d.hub.p); });
$('#alertList').addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.ack) { const a = S.alerts.find(x => x.id === +t.dataset.ack); a.ack = true; }
  if (t.dataset.go) { const d = S.drones.find(x => x.id === t.dataset.go); select(d); }
  if (t.dataset.rr) { const d = S.drones.find(x => x.id === t.dataset.rr); if (d && d.mis) reroute(d, 'thủ công'); S.alerts.filter(a => a.drone === t.dataset.rr && a.type === 'conflict').forEach(a => a.ack = true); renderRoutes(); }
  renderAlerts(); renderKpis();
});
$('#ackAll').onclick = () => { S.alerts.forEach(a => a.ack = true); renderAlerts(); renderKpis(); };
$('#detail').addEventListener('click', e => {
  const id = e.target.id;
  if (id === 'closeDet') { S.sel = null; S.selOrder = null; S.follow = false; renderRoutes(); renderPanels(); }
  if (id === 'rrBtn' && S.sel) { reroute(S.sel, 'thủ công'); renderRoutes(); }
  if (id === 'follow') { S.follow = !S.follow; renderDetail(); }
  if (id === 'copyWp' && S.sel && S.sel.mis) {
    const leg = S.sel.mis.legs[S.sel.mis.li], js = JSON.stringify({drone: S.sel.id, order: S.sel.mis.o.id, waypoints: leg.wps.map((w, i) => { const p = ll(w.p); return {seq: i + 1, lat: +p[0].toFixed(6), lon: +p[1].toFixed(6), alt_m: w.alt}; })}, null, 1);
    navigator.clipboard.writeText(js).then(() => { e.target.textContent = 'Đã copy'; }, () => { e.target.textContent = 'Trình duyệt chặn copy'; });
  }
});
$('#zoneList').addEventListener('click', e => {
  const del = e.target.dataset.del;
  if (del) { const i = ZONES.findIndex(z => z.id === del); ZONES.splice(i, 1); buildGrid(); drawZones(); renderZoneList(); addAlert('info', null, null, 'tfr', 'Đã gỡ vùng cấm tạm thời'); return; }
  const r = e.target.closest('[data-z]'); if (r) { const z = ZONES.find(x => x.id === r.dataset.z); map.fitBounds(z.pts, {maxZoom: 15}); }
});
$('#copyZones').onclick = e => {
  const gj = {type: 'FeatureCollection', note: 'DEMO data, not authoritative', features: ZONES.map(z => ({type: 'Feature', properties: {id: z.id, name: z.name, level: z.lv === 'P' ? 'prohibited' : 'restricted', ceiling_m: z.lv === 'P' ? 0 : z.ceil, kind: z.kind}, geometry: {type: 'Polygon', coordinates: [[...z.pts, z.pts[0]].map(p => [+p[1].toFixed(6), +p[0].toFixed(6)])]}}))};
  navigator.clipboard.writeText(JSON.stringify(gj)).then(() => { e.target.textContent = 'Đã copy GeoJSON'; }, () => { e.target.textContent = 'Trình duyệt chặn copy'; });
};
$('#cruise').onchange = e => { CRUISE = +e.target.value; };
document.querySelector('.legend').addEventListener('change', e => { const k = e.target.dataset.l; if (!k) return; e.target.checked ? layers[k].addTo(map) : layers[k].remove(); });
// new order
function fillHubs() { $('#fHub').innerHTML = HUBS.map(h => `<option value="${h.id}">${h.name}</option>`).join(''); }
function openForm(on) { $('#orderForm').hidden = !on; $('#newOrder').hidden = on; if (!on) { S.draft = null; S.pick = null; hint(''); renderRoutes(); } else { S.draft = {}; $('#fDest').value = ''; $('#fPlan').innerHTML = '<span class="small">Chọn điểm giao để xem lộ trình dự kiến.</span>'; $('#fSubmit').disabled = true; $('#fClient').value = CLIENTS[Math.floor(rnd() * CLIENTS.length)]; } }
$('#newOrder').onclick = () => { openForm(true); S.pick = 'dest'; hint('Bấm vào bản đồ để chọn điểm giao. Esc để huỷ.'); };
$('#pickDest').onclick = () => { S.pick = 'dest'; hint('Bấm vào bản đồ để chọn điểm giao. Esc để huỷ.'); };
$('#fCancel').onclick = () => openForm(false);
function previewDraft() {
  const D = S.draft; if (!D || !D.dest) return;
  const hub = HUBS.find(h => h.id === $('#fHub').value), kg = +$('#fKg').value, q = xy(D.dest), c = cellAt(q);
  let err = '';
  if (!pip(q, SVCxy)) err = 'Điểm giao nằm ngoài vùng phục vụ.';
  else if (c < 0 || blocked[c]) err = 'Điểm giao nằm trong vùng cấm bay.';
  else if (!(kg > 0 && kg <= 8)) err = 'Khối lượng phải từ 0,1 đến 8 kg.';
  D.plan = err ? null : planLeg(hub.p, D.dest);
  if (!err && !D.plan) err = 'Không tìm được lộ trình tránh vùng cấm.';
  if (err) { $('#fPlan').innerHTML = `<span class="err">${err}</span>`; $('#fSubmit').disabled = true; renderRoutes(); return; }
  const P = D.plan, avail = candidates(hub, kg, P.len).length, direct = dist(xy(hub.p), q);
  $('#fPlan').innerHTML = `<b>${fmtKm(P.len)}</b> (đường chim bay ${fmtKm(direct)}) · khoảng <b>${fmtDur(P.len / 15 + 50)}</b> · ${P.wps.length} waypoint · trần ${P.maxAlt} m
    ${P.crossed.length ? '<br>Qua vùng hạn chế: ' + P.crossed.map(esc).join(', ') : '<br>Không qua vùng hạn chế.'}<br>${avail ? avail + ' drone sẵn sàng đủ pin và tải ở hub này' : '<span class="err">Hub này chưa có drone rảnh đủ pin/tải cho chặng này, đơn sẽ vào hàng chờ.</span>'}`;
  $('#fSubmit').disabled = false; renderRoutes();
}
['#fHub', '#fKg'].forEach(s => $(s).addEventListener('change', previewDraft));
$('#orderForm').addEventListener('submit', e => {
  e.preventDefault(); const D = S.draft; if (!D || !D.plan) return;
  const o = mkOrder($('#fClient').value.trim() || 'Khách lẻ', HUBS.find(h => h.id === $('#fHub').value), D.dest, +$('#fKg').value, +$('#fPri').value);
  assign(o); openForm(false); S.selOrder = o; S.sel = o.drone; S.filter = 'all'; renderRoutes(); renderPanels();
});
$('#tfrBtn').onclick = () => { S.tfrMode = !S.tfrMode; $('#tfrBtn').setAttribute('aria-pressed', S.tfrMode); S.pick = S.tfrMode ? 'tfr' : null; hint(S.tfrMode ? 'Bấm vào bản đồ để đặt vùng cấm tạm thời bán kính 400 m (sự cố, sự kiện, cứu hộ).' : ''); };
map.on('click', e => {
  const p = [e.latlng.lat, e.latlng.lng];
  if (S.pick === 'dest') { S.draft = S.draft || {}; S.draft.dest = p; $('#fDest').value = `${nearDist(p)} · ${p[0].toFixed(4)}, ${p[1].toFixed(4)}`; S.pick = null; hint(''); previewDraft(); }
  else if (S.pick === 'tfr') {
    const z = {id: 'tfr' + S.tfrN, name: 'Vùng cấm tạm thời #' + S.tfrN++, lv: 'P', kind: 'Tạm thời', tfr: true, ceil: 0, pts: circle(p, 400), note: 'Do điều phối viên đặt lúc ' + clockStr(S.t).slice(0, 5)};
    ZONES.push(z); buildGrid(); drawZones(); addAlert('info', null, z, 'tfr', `Đặt ${z.name} tại ${nearDist(p)}`); checkRoutes(z);
    S.tfrMode = false; S.pick = null; $('#tfrBtn').setAttribute('aria-pressed', 'false'); hint(''); renderRoutes(); renderPanels();
  }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && S.pick) { S.pick = null; S.tfrMode = false; $('#tfrBtn').setAttribute('aria-pressed', 'false'); hint(''); } });
const reTheme = () => { styleBase(); drawZones(); renderRoutes(); for (const [, t] of trails) t.setStyle({color: css('--ink')}); for (const [, m] of markers) m._c = ''; };
new MutationObserver(reTheme).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', reTheme);

/* ========== Loop ========== */
let last = performance.now(), acc = 0, panelT = 0, routeT = 0, trailT = 0;
function tick(nowT) {
  const realDt = Math.min(.1, (nowT - last) / 1000); last = nowT;
  let simDt = realDt * S.speed;
  while (simDt > 0) { const dt = Math.min(.5, simDt); simDt -= dt; S.t += dt; for (const d of S.drones) { const had = d.mis; stepDrone(d, dt); if (had && !d.mis) dirty = true; } }
  acc += realDt;
  if (acc > .25) { acc = 0; for (const d of S.drones) geofence(d); autoDispatchTimer(); }
  renderDrones();
  if (S.follow && S.sel && S.sel.mis) map.panTo(ll(S.sel.pos), {animate: false});
  panelT += realDt; trailT += realDt;
  if (trailT > .4) { trailT = 0; renderTrails(); }
  if (panelT > .5 || dirty) { panelT = 0; if (dirty) renderRoutes(); dirty = false; renderPanels(); }
  requestAnimationFrame(tick);
}
let nextOrder = 40;
function genOrders() {
  if (!$('#autoGen').checked || S.t < nextOrder) return;
  nextOrder = S.t + 45 + rnd() * 75;
  if (S.orders.filter(o => o.status === 'wait').length >= 6) return;
  const hub = HUBS[Math.floor(rnd() * HUBS.length)], r = rnd();
  mkOrder(CLIENTS[Math.floor(rnd() * CLIENTS.length)], hub, randDest(hub.p, 7000), Math.round((.3 + rnd() * 4.5) * 10) / 10, r < .12 ? 2 : r < .3 ? 1 : 0);
  dirty = true;
}
let adT = 0; function autoDispatchTimer() { genOrders(); adT++; if (adT % 8 === 0) { const before = S.orders.filter(o => o.status === 'fly').length; autoDispatch(); if (S.orders.filter(o => o.status === 'fly').length !== before) dirty = true; } }

/* ========== Boot ========== */
async function boot() {
  const r = await fetch('data/base.json'); if (!r.ok) throw new Error('base ' + r.status);
  const D = await r.json();
  drawBase(D); buildGrid(); drawZones(); drawStatic(); fillHubs(); mkDrones();
  // seed: delivered, in-flight and pending orders
  const seed = [[0, 'H7', 1.2, 0], [1, 'H2', 3.5, 0], [2, 'H5', 0.4, 2], [3, 'H9', 2.0, 1], [4, 'H7', 0.8, 0], [5, 'H2', 4.0, 0], [6, 'H5', 1.1, 2], [7, 'H9', 0.6, 0]];
  for (const [ci, h, kg, pri] of seed) { const hub = HUBS.find(x => x.id === h); mkOrder(CLIENTS[ci], hub, randDest(hub.p), kg, pri); }
  for (const [id, b] of [['SKY-08', 38], ['SKY-10', 44]]) { const d = S.drones.find(x => x.id === id); d.bat = b; d.state = 'charge'; }
  const os = [...S.orders].reverse();
  for (let k = 0; k < 6; k++) assign(os[k]);
  // fast-forward so the board opens mid-shift
  S.drones.filter(d => d.mis).forEach((d, i) => { for (let s = 0; s < 120 + i * 140; s++) stepDrone(d, 1); });
  S.t = 0;
  for (let k = 0; k < 3; k++) { const o = mkOrder(CLIENTS[k + 2], HUBS[k], randDest(HUBS[k].p), 1 + k, 0); o.status = 'done'; o.tDone = -600 - k * 400; }
  for (const d of S.drones) geofence(d);
  S.alerts = S.alerts.filter(a => a.sev !== 'info').concat(S.alerts.filter(a => a.sev === 'info').slice(0, 6));
  map.fitBounds(SVC, {padding: [10, 10]});
  booted = true; $('#loading').remove(); renderRoutes(); renderZoneList(); renderPanels();
  requestAnimationFrame(t => { last = t; tick(t); });
}
boot().catch(err => { $('#loading').textContent = 'Không tải được bản đồ nền: ' + err.message; });
}
