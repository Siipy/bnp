/* Night Shift: one canvas, one real week of Britain's grid, driven by scroll.
   Stack from the ground up: nuclear (the steady line), wind, gas (smoke on top).
   Scenes: hero (whole week draws in) → week (cursor scrubs the week) → cliff (stations switch off)
           → dim panels → partners (illustration: 3× nuclear) → join. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = window.STILL_WEEK, N = D.nuclear.length, T0 = Date.parse(D.start);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/* ---------- intro ---------- */
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('in')));
const top = $('.top');

/* ---------- canvas ---------- */
const cv = $('#grid'), x = cv.getContext('2d');
let W, H, dpr, phone, stars = [], puffs = [], puffImg;
function makePuff() {
  const c = document.createElement('canvas'), s = 128; c.width = c.height = s;
  const g = c.getContext('2d'), r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, 'rgba(255,196,120,.55)'); r.addColorStop(.5, 'rgba(201,162,122,.22)'); r.addColorStop(1, 'rgba(201,162,122,0)');
  g.fillStyle = r; g.fillRect(0, 0, s, s); return c;
}
function size() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = cv.clientHeight || innerHeight; phone = W < 760;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  stars = Array.from({ length: Math.round(W * H / 9000) }, () => ({ x: rnd() * W, y: rnd() * H * .7, a: .15 + rnd() * .55, r: rnd() < .1 ? 1.3 : .8, t: rnd() * 6 }));
  puffs = Array.from({ length: phone ? 36 : 64 }, () => ({ u: rnd(), v: rnd(), s: .6 + rnd() * 1.1, sp: .3 + rnd() * .7 }));
  if (!puffImg) puffImg = makePuff();
}
addEventListener('resize', () => { size(); measure(); });

/* ---------- scene state (eased toward targets every frame) ---------- */
const S = { cliff: 0, hc: .36, reveal: RM ? 1 : 0, focus: 0, cur: N - 1, dim: 0, mul: 1, st: [1, 1, 1, 1, 1], hpc: 0, ticks: 1 };
const G = { ...S, st: [...S.st] };   // targets
const born = performance.now();

/* ---------- scroll → targets ---------- */
let M = {};
const sections = $$('[data-scene]');
function abs(el) { return el.getBoundingClientRect().top + scrollY; }
function measure() {
  M.week = $('#week'); M.cliff = $('#cliff');
  M.wT = abs(M.week); M.wH = M.week.offsetHeight;
}
function onScroll() {
  const y = scrollY, mid = innerHeight * .5;
  top.classList.toggle('solid', y > innerHeight * .6);
  let scene = 'hero';
  for (const s of sections) { const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) scene = s.dataset.scene; }
  $$('.steps').forEach(box => {
    const steps = $$('.step', box); let cur = -1;
    steps.forEach((st, i) => { if (st.getBoundingClientRect().top < innerHeight * .62) cur = i; });
    steps.forEach((st, i) => st.classList.toggle('on', i === cur));
    box.dataset.cur = cur;
  });
  // defaults
  G.focus = 0; G.dim = 0; G.hc = .36; G.cliff = 0; G.mul = 1; G.st = [1, 1, 1, 1, 1]; G.hpc = 0; G.ticks = 1;
  if (scene === 'week') {
    const i = Math.max(0, +$('#week .steps').dataset.cur);
    G.focus = 1; G.cur = [20, 103, 137, N - 1][i]; G.hc = .5;   // Wed 20:00 wind peak, Sun 07:00 wind low, Mon 17:00 gas peak, end
    if (i === 0 && $('#week .step').getBoundingClientRect().top > innerHeight * .62) G.cur = 0;
  } else if (scene === 'cliff') {
    const on = +$('#cliff .steps').dataset.cur + 1;
    if (on >= 2) G.st[0] = G.st[1] = 0;
    if (on >= 3) { G.st[2] = G.st[3] = 0; G.hpc = 1; }
    stationsText(on); G.hc = .5; G.cliff = 1;
  } else if (scene === 'dim') { G.dim = 1; }
  else if (scene === 'partners') { G.mul = 3; G.dim = .1; G.hc = phone ? .3 : .4; }
  else if (scene === 'join') { G.dim = .55; G.hc = .3; }
  stations.style.opacity = scene === 'cliff' ? 1 : 0;
  if (scene !== 'week') G.cur = N - 1;
}
addEventListener('scroll', onScroll, { passive: true });

/* ---------- text readouts ---------- */
const readout = $('#readout'), stations = $('#stations');
let lastCur = -1;
function readoutText(i) {
  i = Math.round(clamp(i, 0, N - 1)); if (i === lastCur) return; lastCur = i;
  const d = new Date(T0 + i * 3600e3), hh = String(d.getUTCHours()).padStart(2, '0');
  const sep = phone ? ' · ' : '\n';
  readout.innerHTML = `<b>${DAYS[d.getUTCDay()]} ${d.getUTCDate()} Nov · ${hh}:00 GMT</b>${phone ? '<br>' : '\n'}<span class="w">Wind ${D.wind[i].toFixed(1)} GW</span>${sep}<span class="g">Gas ${D.gas[i].toFixed(1)} GW</span>${sep}<span class="n">Nuclear ${D.nuclear[i].toFixed(1)} GW</span>`;
}
let lastOn = -1;
function stationsText(on) {
  if (on === lastOn) return; lastOn = on;
  const off28 = on >= 2, off30 = on >= 3;
  const l = (name, off, when) => off ? `<s>${name} · off ${when}</s>` : `${name}`;
  stations.innerHTML = [
    'Schematic, not to scale',
    l('Heysham 1', off28, '2028'), l('Hartlepool', off28, '2028'),
    l('Heysham 2', off30, '2030'), l('Torness', off30, '2030'),
    'Sizewell B',
    off30 ? '<span class="dash">Hinkley Point C · aimed for 2030</span>' : ''
  ].filter(Boolean).join('\n');
}

/* ---------- drawing ---------- */
function geom() {
  const base = H - (phone ? 6 : 10);
  const hC = H * S.hc * (phone ? .82 : 1);
  return { base, k: hC / 32 };   // 32 GW fills the chart height
}
function series() {
  const kept = S.st.reduce((a, b) => a + b, 0) / 5;
  const n = [], w = [], g = [];
  for (let i = 0; i < N; i++) {
    const nu = D.nuclear[i];
    let nn = nu * kept * S.mul;
    let gg = D.gas[i] + nu * (1 - kept);                 // what nuclear stops making, gas makes
    if (S.mul > 1) gg = Math.max(.25, gg - nu * (S.mul - 1));   // illustration: extra nuclear displaces gas
    n.push(nn); w.push(D.wind[i]); g.push(gg);
  }
  return { n, w, g };
}
function path(xs, ylo, yhi, upTo) {
  x.beginPath();
  x.moveTo(xs[0], yhi[0]);
  for (let i = 1; i <= upTo; i++) x.lineTo(xs[i], yhi[i]);
  for (let i = upTo; i >= 0; i--) x.lineTo(xs[i], ylo[i]);
  x.closePath();
}
function frame(now) {
  const t = (now - born) / 1000;
  // ease
  const e = RM ? 1 : .08;
  S.reveal = RM ? 1 : clamp((t - .5) / 2.6);
  S.reveal = 1 - Math.pow(1 - S.reveal, 3);
  for (const k of ['focus', 'dim', 'mul', 'hpc', 'hc', 'cliff']) S[k] = lerp(S[k], G[k], e);
  S.cur = lerp(S.cur, G.cur, RM ? 1 : .07);
  for (let i = 0; i < 5; i++) S.st[i] = lerp(S.st[i], G.st[i], RM ? 1 : .05);
  if (S.focus > .05) readoutText(S.cur);
  readout.style.opacity = S.focus.toFixed(2);

  x.fillStyle = '#04070D'; x.fillRect(0, 0, W, H);
  const { base, k } = geom();
  const xs = [], step = W / (N - 1);
  for (let i = 0; i < N; i++) xs.push(i * step);

  // sky: daylight hours a touch lighter (approx. 07:00–16:30 GMT in November)
  for (let d = 0; d < 7; d++) {
    const a = (d * 24 + 7) * step, b = (d * 24 + 16.5) * step;
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(12,35,64,0)'); g.addColorStop(1, 'rgba(12,35,64,.55)');
    x.fillStyle = g; x.fillRect(a, 0, b - a, H);
  }
  // stars
  for (const s of stars) {
    x.globalAlpha = s.a * (RM ? 1 : .75 + .25 * Math.sin(t * 1.1 + s.t));
    x.fillStyle = '#CFE4FF'; x.fillRect(s.x, s.y, s.r, s.r);
  }
  x.globalAlpha = 1;

  const { n, w, g } = series();
  const yB = [], yN = [], yW = [], yG = [];
  for (let i = 0; i < N; i++) {
    yB.push(base); yN.push(base - n[i] * k); yW.push(yN[i] - w[i] * k); yG.push(yW[i] - g[i] * k);
  }
  const upTo = Math.max(1, Math.round(S.reveal * (N - 1)));

  // GAS: amber haze + drifting smoke, clipped to its band
  path(xs, yW, yG, upTo);
  let gr = x.createLinearGradient(0, base - 30 * k, 0, base);
  gr.addColorStop(0, 'rgba(255,181,71,.30)'); gr.addColorStop(1, 'rgba(201,162,122,.10)');
  x.fillStyle = gr; x.fill();
  x.save(); x.clip();
  x.globalCompositeOperation = 'screen';
  for (const p of puffs) {
    const sp = RM ? 0 : t * .012 * p.sp;
    const px = ((p.u + sp) % 1) * W, i = Math.min(N - 1, Math.round(px / step));
    const lo = yW[i], hi = yG[i], py = lerp(lo, hi, (p.v + (RM ? 0 : t * .03 * p.sp)) % 1);
    const r = (28 + 40 * p.s) * (phone ? .7 : 1);
    x.globalAlpha = .32; x.drawImage(puffImg, px - r, py - r, r * 2, r * 2);
  }
  x.restore(); x.globalAlpha = 1;
  // gas top edge
  x.beginPath(); for (let i = 0; i <= upTo; i++) i ? x.lineTo(xs[i], yG[i]) : x.moveTo(xs[i], yG[i]);
  x.strokeStyle = 'rgba(255,181,71,.75)'; x.lineWidth = 1.2; x.stroke();

  // WIND: pale band with flowing streamlines
  path(xs, yN, yW, upTo);
  x.fillStyle = 'rgba(191,233,227,.14)'; x.fill();
  x.save(); x.clip();
  x.setLineDash([18, 26]); x.lineDashOffset = RM ? 0 : -t * 40;
  for (let f = 1; f <= 4; f++) {
    const q = f / 5;
    x.beginPath(); for (let i = 0; i <= upTo; i++) { const yy = lerp(yN[i], yW[i], q); i ? x.lineTo(xs[i], yy) : x.moveTo(xs[i], yy); }
    x.strokeStyle = `rgba(191,233,227,${.18 + .1 * f})`; x.lineWidth = 1; x.stroke();
  }
  x.restore(); x.setLineDash([]);
  x.beginPath(); for (let i = 0; i <= upTo; i++) i ? x.lineTo(xs[i], yW[i]) : x.moveTo(xs[i], yW[i]);
  x.strokeStyle = 'rgba(191,233,227,.8)'; x.lineWidth = 1.2; x.stroke();

  // HINKLEY POINT C (dashed promise, cliff scene)
  if (S.hpc > .01) {
    const hpcGW = 1.6, yy = yN.map(v => v), top2 = yN.map(v => v - hpcGW * k);
    x.save(); x.globalAlpha = S.hpc;
    path(xs, yy, top2, upTo); x.setLineDash([6, 6]); x.strokeStyle = 'rgba(159,216,255,.9)'; x.lineWidth = 1.2; x.stroke(); x.setLineDash([]);
    x.restore();
  }

  // NUCLEAR: the steady line
  path(xs, yB, yN, upTo);
  gr = x.createLinearGradient(0, base - 16 * k, 0, base);
  gr.addColorStop(0, 'rgba(61,139,255,.95)'); gr.addColorStop(1, 'rgba(12,35,64,.9)');
  x.fillStyle = gr; x.fill();
  // station strata (visible as the cliff closes stations)
  const kept = S.st.reduce((a, b) => a + b, 0);
  if (S.cliff > .02) {
    x.save(); x.strokeStyle = `rgba(4,7,13,${.55 * S.cliff})`; x.lineWidth = 1;
    for (let s = 1; s < Math.round(kept); s++) { x.beginPath(); for (let i = 0; i <= upTo; i++) { const yy = lerp(yB[i], yN[i], s / kept); i ? x.lineTo(xs[i], yy) : x.moveTo(xs[i], yy); } x.stroke(); }
    x.restore();
  }
  x.save(); x.globalCompositeOperation = 'screen';
  x.beginPath(); for (let i = 0; i <= upTo; i++) i ? x.lineTo(xs[i], yN[i]) : x.moveTo(xs[i], yN[i]);
  x.strokeStyle = 'rgba(61,139,255,.25)'; x.lineWidth = 10; x.stroke();
  x.strokeStyle = 'rgba(159,216,255,.5)'; x.lineWidth = 4; x.stroke();
  x.strokeStyle = '#DDF1FF'; x.lineWidth = 1.6; x.stroke();
  x.restore();

  // day labels in the nuclear band
  x.font = `500 ${phone ? 8.5 : 9.5}px "Martian Mono", monospace`; x.textBaseline = 'alphabetic';
  for (let d = 0; d < 7; d++) {
    const i = d * 24; if (i > upTo) break;
    const lx = xs[i];
    x.fillStyle = 'rgba(221,241,255,.12)'; x.fillRect(lx, yN[i] - 2, 1, base - yN[i] + 2);
    x.fillStyle = 'rgba(221,241,255,.75)';
    const dd = new Date(T0 + i * 3600e3);
    if (!phone || d % 2 === 0) x.fillText(DAYS[dd.getUTCDay()].toUpperCase() + ' ' + dd.getUTCDate(), lx + 6, base - 6);
  }

  // drawing head during the intro
  if (S.reveal < 1) {
    x.fillStyle = '#DDF1FF'; x.beginPath(); x.arc(xs[upTo], yN[upTo], 3, 0, 7); x.fill();
  }

  // WEEK scene: cursor and the future dimmed
  if (S.focus > .01) {
    const cx = S.cur * step, i = Math.round(clamp(S.cur, 0, N - 1));
    x.fillStyle = `rgba(4,7,13,${.62 * S.focus})`; x.fillRect(cx, 0, W - cx, H);
    x.globalAlpha = S.focus;
    x.fillStyle = 'rgba(221,241,255,.55)'; x.fillRect(cx, yG[i] - 26, 1, base - yG[i] + 26);
    for (const [yy, c] of [[yN[i], '#DDF1FF'], [yW[i], '#BFE9E3'], [yG[i], '#FFB547']]) { x.fillStyle = c; x.beginPath(); x.arc(cx, yy, 3.2, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }

  // keep the type readable: dark from the top, and from the left on wide screens
  gr = x.createLinearGradient(0, 0, 0, H * .62);
  gr.addColorStop(0, 'rgba(4,7,13,.7)'); gr.addColorStop(1, 'rgba(4,7,13,0)');
  x.fillStyle = gr; x.fillRect(0, 0, W, H * .62);
  if (!phone) {
    gr = x.createLinearGradient(0, 0, W * .6, 0);
    gr.addColorStop(0, 'rgba(4,7,13,.55)'); gr.addColorStop(1, 'rgba(4,7,13,0)');
    x.fillStyle = gr; x.fillRect(0, 0, W * .6, H);
  }
  if (S.dim > .01) { x.fillStyle = `rgba(4,7,13,${.82 * S.dim})`; x.fillRect(0, 0, W, H); }

  if (!document.hidden) requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(frame); });

/* ---------- bars ---------- */
$$('.bars').forEach(ol => ol.style.setProperty('--max', ol.dataset.max));
const bio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); bio.unobserve(e.target); } }), { threshold: .4 });
$$('.bars').forEach(b => bio.observe(b));

/* ---------- live mix (NESO Carbon Intensity API) ---------- */
const live = $('#live');
fetch('https://api.carbonintensity.org.uk/generation').then(r => r.json()).then(j => {
  const mix = Object.fromEntries((j.data.generationmix || []).map(f => [f.fuel, f.perc]));
  if (!('nuclear' in mix)) return;
  const p = v => Math.round(v) + '%';
  $('span', live).innerHTML = `Britain right now:<br> Nuclear ${p(mix.nuclear)} · Wind ${p(mix.wind)} · Gas ${p(mix.gas)}`;
  live.hidden = false;
}).catch(() => {});

/* ---------- join ---------- */
const form = $('#joinForm'), done = $('#done');
const fmsg = $('.form-msg', form), fbtn = $('.submit', form), nameIn = $('#j-name'), emailIn = $('#j-email'), consent = form.elements.consent;
const say = (t, ok) => { fmsg.textContent = t; fmsg.classList.toggle('ok', !!ok); };
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (form.elements.website.value) return;   // honeypot
  const email = emailIn.value.trim(), first = nameIn.value.trim();
  const bad = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  emailIn.classList.toggle('err', bad); consent.closest('label').classList.toggle('err', !consent.checked);
  if (bad) { say('Please enter a valid email address.'); emailIn.focus(); return; }
  if (!consent.checked) { say('Please tick the box so we can email you.'); consent.focus(); return; }
  if (!window.empDb || !window.empDb.ready) { say('Sign-ups open very soon. Nothing has been saved.'); return; }
  const consentText = $('.consent-text', form).textContent.replace(/\s+/g, ' ').trim();
  fbtn.disabled = true; say('Clocking you on…', 1);
  try { await window.empDb.join(email, first, consentText); }
  catch (_) { fbtn.disabled = false; say("Something went wrong and you weren't signed up. Please try again in a minute."); return; }
  fbtn.disabled = false; say('');
  const name = first.split(' ')[0];
  $('h3', done).textContent = name ? `${name}, you're on the shift.` : "You're on the shift.";
  form.hidden = true; done.hidden = false;
  if (total !== null && total >= 10) { total += 1; tN.textContent = total.toLocaleString('en-GB'); }
});
const url = location.origin + location.pathname, msg = 'Clean power that works the night shift. I just clocked on:';
$('#shareBtn').addEventListener('click', () => navigator.share ? navigator.share({ title: 'Night Shift', text: msg, url }).catch(() => {}) : navigator.clipboard.writeText(url));
$('#waBtn').href = 'https://wa.me/?text=' + encodeURIComponent(msg + ' ' + url);
$('#copyBtn').addEventListener('click', e => navigator.clipboard.writeText(url).then(() => { e.target.textContent = 'Copied'; }));

/* ---------- counter (sign-ups before this hour, rounded down to 10) ---------- */
const tally = $('#tally'), tN = $('#tallyN');
let total = null;
if (window.empDb && window.empDb.ready && window.empDb.count) {
  window.empDb.count().then(n => {
    if (typeof n !== 'number' || n < 10) return;   // too early to boast
    total = n; tN.textContent = n.toLocaleString('en-GB'); tally.hidden = false;
  }).catch(() => {});
}

/* ---------- go ---------- */
size(); measure(); onScroll(); stationsText(0); readoutText(0);
requestAnimationFrame(frame);
})();
