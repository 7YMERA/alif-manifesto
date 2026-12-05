import { TOUR_SITES } from './city/tourSites.js';
import { GOAL_PINS } from './pins.js';

/**
 * The Showcase tour UI (spec 3, part 1): a big "Tour the plan" button, an orbiting camera round one highlighted site, a bottom bar of site
 * cards, Prev / Next, an Auto toggle, a 2026 | 2036 switch (key B, or hold) and a "Show connections" toggle. The camera lives in scene.js;
 * this file owns the DOM, the keys and the before / after ratio. No per-frame allocations once running.
 */

// which of each stage's pins belong to each site: [goal key, pin index]
const SITE_PINS = {
  lane: [['lane', 0], ['lane', 1], ['lane', 2], ['lane', 3]],
  stops: [['stops', 0], ['stops', 1], ['stops', 2], ['stops', 3], ['stops', 4], ['stops', 5]],
  tunnel: [['lane', 5]],
  under: [['under', 0], ['under', 1], ['under', 2], ['under', 3]],
  station: [['station', 0], ['station', 1], ['station', 2], ['station', 4]],
  bridge: [['bridges', 0], ['bridges', 1], ['bridges', 2]],
  crossing: [['crossing', 0], ['crossing', 1], ['crossing', 3]],
  transit: [['transit', 0], ['transit', 1], ['transit', 2], ['transit', 4], ['transit', 5], ['transit', 6]],
  home: [['stops', 6], ['lane', 6]],
  deck: [['deck', 0], ['deck', 1], ['deck', 2], ['deck', 3]],
  shared: [['shared', 0], ['shared', 1], ['shared', 2], ['shared', 3]],
};

const ICON = {
  lane: '<path d="M4 20 8 4M20 20 16 4M12 5v3M12 11v3M12 17v3"/>',
  stops: '<rect x="4" y="3" width="16" height="13" rx="2"/><path d="M4 10h16M8 19v-3M16 19v-3"/>',
  tunnel: '<path d="M3 20v-6a9 9 0 0 1 18 0v6M8 20v-5a4 4 0 0 1 8 0v5"/>',
  under: '<path d="M3 6h18M6 6v14M18 6v14M10 20h4"/>',
  station: '<rect x="3" y="9" width="18" height="10" rx="1"/><path d="M3 9l9-5 9 5M8 19v-5h8v5"/>',
  transit: '<path d="M3 15h5l3 4h2l3-4h5M5 9h14M7 9v6M17 9v6M3 5h18"/>',
  bridge: '<path d="M2 17h20M4 17c0-6 5-9 8-9s8 3 8 9M12 8v9"/>',
  crossing: '<path d="M4 6h16M4 11h16M4 16h16M9 4v16M15 4v16"/>',
  home: '<path d="M3 11 12 3l9 8M5 10v10h14V10M10 20v-6h4v6"/>',
  deck: '<path d="M2 8h20M5 8v8M19 8v8M2 20c3-2 5 2 8 0s5 2 8 0"/>',
  shared: '<path d="M12 21c-5-3-8-6-8-10a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 4-3 7-8 10z"/>',
  connect: '<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h6a3 3 0 0 0 0-6h-2a3 3 0 0 1 0-6h6"/>',
  finale: '<path d="M4 20V10l3-2v12M10 20V6l4-3v17M17 20V9l3 2v9M2 20h20"/>',
};
const svg = (id, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[id] || ICON.finale}</svg>`;
const TOUR_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3.2-6.9"/><path d="M21 3v6h-6"/></svg>';

export function initTour(Scene, { reduced = () => false } = {}) {
  if (!Scene || !Scene.setTour) return null;
  const root = document.documentElement;
  const state = { on: false, i: 0, ratio: 1, hold: false, net: false, cmp: false, auto: false, raf: 0, last: -1 };

  // ── the DOM (built once) ─────────────────────────────────────────────────────────────────────────────────────────────────
  const el = document.createElement('div');
  el.className = 'tour'; el.id = 'tour'; el.hidden = true;
  el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Showcase tour');
  el.innerHTML = `
    <div class="tour__head">
      <button type="button" class="tour__back">&larr; Back to the story</button>
      <button type="button" class="tour__x" aria-label="Close the tour">&times;</button>
    </div>
    <div class="tour__caption" aria-live="polite">
      <span class="tour__eyebrow"></span>
      <h2 class="tour__title"></h2>
      <p class="tour__line"></p>
      <span class="tour__when"></span>
    </div>
    <div class="tour__pins" aria-hidden="true"></div>
    <div class="tour__dock">
      <div class="tour__row">
        <div class="tour__seg" role="group" aria-label="Before and after">
          <button type="button" data-r="0">2026</button><button type="button" data-r="1" class="is-on">2036</button>
        </div>
        <button type="button" class="tour__hold">Hold to see 2026</button>
        <button type="button" class="tour__tog" data-opt="net" aria-pressed="false">Show connections</button>
        <button type="button" class="tour__tog" data-opt="cmp" aria-pressed="false">Auto-compare</button>
        <button type="button" class="tour__tog" data-opt="auto" aria-pressed="false">Auto</button>
      </div>
      <div class="tour__bar">
        <button type="button" class="tour__nav tour__prev" aria-label="Previous site">&lsaquo; Prev</button>
        <div class="tour__cards" role="tablist" aria-label="Sites"></div>
        <button type="button" class="tour__nav tour__next" aria-label="Next site">Next &rsaquo;</button>
      </div>
    </div>`;
  document.body.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const eyebrow = $('.tour__eyebrow'), title = $('.tour__title'), line = $('.tour__line'), when = $('.tour__when');
  const cardsEl = $('.tour__cards'), pinsEl = $('.tour__pins');
  const segBtns = Array.from(el.querySelectorAll('.tour__seg button'));
  const holdBtn = $('.tour__hold');
  const cards = TOUR_SITES.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tour__card'; b.setAttribute('role', 'tab');
    b.innerHTML = `${svg(s.id, 'tour__ico')}<span class="tour__cname">${s.name}</span><span class="tour__cyear">${s.year}</span>`;
    b.addEventListener('click', () => go(i));
    cardsEl.appendChild(b);
    return b;
  });

  // pins for the sites (built once): [{ el, at, anchor, bad, win, ... }] per site
  const pinSets = TOUR_SITES.map((s) => {
    const list = [];
    const mk = (label, at, tone, extra = {}) => {
      const d = document.createElement('div');
      d.className = `sim-tag sim-tag--${tone}`;
      d.innerHTML = '<i class="sim-tag__line"></i><div class="sim-tag__box"><b></b></div>';
      d.querySelector('b').textContent = label;
      pinsEl.appendChild(d);
      list.push({ el: d, at, tone, shown: false, flip: false, bw: 160, ...extra });
    };
    (SITE_PINS[s.id] || []).forEach(([k, n]) => { const p = GOAL_PINS[k] && GOAL_PINS[k][n]; if (p) mk(p.label, p.at, p.tone); });
    if (s.id === 'connect') (GOAL_PINS.connect || []).forEach((p) => mk(p.label, p.at, p.tone, { anchor: p.anchor || null, win: p.win || null, old: p.when === 'old' }));
    return list;
  });

  // ── state changes ────────────────────────────────────────────────────────────────────────────────────────────────────────
  const ratioNow = () => (state.hold ? 0 : state.cmp ? (frac() < 0.25 ? 0 : 1) : state.ratio);
  const frac = () => { const p = Scene.getTourPhase(); return p - Math.floor(p); };
  function paintCards() {
    cards.forEach((c, k) => { c.classList.toggle('is-on', k === state.i); c.setAttribute('aria-selected', String(k === state.i)); });
    const on = cards[state.i];
    if (on && on.scrollIntoView) { try { on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduced() ? 'auto' : 'smooth' }); } catch (_) { on.scrollIntoView(); } }
  }
  function paintSite() {
    const s = TOUR_SITES[state.i];
    eyebrow.textContent = `${state.i + 1} of ${TOUR_SITES.length} · ${s.short}`;
    title.textContent = s.name;
    line.textContent = s.caption;
    paintCards();
    pinSets.forEach((set, k) => { if (k !== state.i) set.forEach((p) => { if (p.shown) { p.shown = false; p.el.classList.remove('is-shown'); } }); });
  }
  function paintRatio(r) {
    const after = r >= 0.5;
    segBtns.forEach((b) => b.classList.toggle('is-on', (b.dataset.r === '1') === after));
    when.textContent = state.cmp && !state.hold ? (after ? '2036' : 'Today · 2026') : after ? '2036' : 'Today · 2026';
    el.classList.toggle('is-before', !after);
  }
  function go(i) {
    const n = TOUR_SITES.length;
    state.i = ((i % n) + n) % n;
    Scene.tourGo(state.i);
    Scene.setTourOverlay(state.net || !!TOUR_SITES[state.i].net);
    paintSite(); measure();
  }
  function setOpt(name, on) {
    state[name] = on;
    const b = el.querySelector(`[data-opt="${name}"]`);
    if (b) b.setAttribute('aria-pressed', String(on));
    if (name === 'net') Scene.setTourOverlay(on || !!TOUR_SITES[state.i].net);
  }
  function setRatio(r) { state.ratio = r; state.cmp = false; setOpt('cmp', false); }

  function start(i = 0) {
    if (state.on || document.body.classList.contains('is-gated')) return;
    state.on = true; state.hold = false;
    root.classList.add('is-touring');
    el.hidden = false;
    window.dispatchEvent(new CustomEvent('tour:start'));
    state.i = Math.max(0, Math.min(TOUR_SITES.length - 1, i));
    Scene.setTour(true, state.i);
    Scene.setTourOverlay(state.net || !!TOUR_SITES[state.i].net);
    paintSite(); paintRatio(state.ratio); measure();
    state.raf = requestAnimationFrame(loop);
    const back = $('.tour__back');
    if (back) back.focus({ preventScroll: true });
  }
  function stop() {
    if (!state.on) return;
    state.on = false;
    cancelAnimationFrame(state.raf);
    Scene.setTour(false);
    Scene.setTourOverlay(false);
    Scene.setCompareRatio(null);
    root.classList.remove('is-touring');
    el.hidden = true;
    pinSets.forEach((set) => set.forEach((p) => { p.shown = false; p.el.classList.remove('is-shown'); }));
    window.dispatchEvent(new CustomEvent('tour:end'));
  }

  // ── the loop: ratio, auto-advance, pins ──────────────────────────────────────────────────────────────────────────────────
  const placed = new Float32Array(32);
  const rects = { cap: { left: 0, right: 0, top: 0, bottom: 0 }, dock: { top: 9999 } };
  const capEl = $('.tour__caption'), dockEl = $('.tour__dock');
  function measure() {   // the caption and dock boxes, read when the layout changes (never per frame)
    const c = capEl.getBoundingClientRect(), d = dockEl.getBoundingClientRect();
    rects.cap.left = c.left; rects.cap.right = c.right; rects.cap.top = c.top; rects.cap.bottom = c.bottom; rects.dock.top = d.top;
  }
  window.addEventListener('resize', () => { if (state.on) measure(); });
  function loop() {
    if (!state.on) return;
    const r = ratioNow();
    if (r !== state.last) { state.last = r; Scene.setCompareRatio(r); paintRatio(r); }
    if (state.auto && !reduced() && Scene.getTourPhase() >= 1) go(state.i + 1);
    const w = window.innerWidth, h = window.innerHeight, phone = w <= 720;
    const set = pinSets[state.i], site = TOUR_SITES[state.i];
    const after = r >= 0.5;
    const tt = site.net ? 0.04 + 0.93 * frac() : 0;
    let n = 0;
    const max = phone ? 2 : 4;
    const capR = rects.cap, dockR = rects.dock;
    for (let j = 0; j < set.length; j++) {
      const p = set[j];
      let show = false;
      const old = p.tone === 'bad' || p.old;
      if (n < max && (old ? !after : after) && (!p.win || (tt >= p.win[0] && tt <= p.win[1]))) {
        const at = p.anchor ? Scene.getAnchor(p.anchor) : p.at;
        if (at) {
          const q = Scene.project(at[0], at[1], at[2]);
          show = q.ok && q.x > 24 && q.x < w - 24 && q.y > 90 && q.y < dockR.top - 14;
          if (show) {
            const bw = p.bw;
            const flip = q.x > w - (phone ? 190 : 340) || q.x + 26 + bw > w - 6;
            const lx0 = flip ? q.x - 26 - bw : q.x + 26, lx1 = lx0 + bw, ly1 = q.y - 24, ly0 = ly1 - 34;
            if (lx0 < 6 || (lx1 > capR.left - 8 && lx0 < capR.right + 8 && ly1 > capR.top - 8 && ly0 < capR.bottom + 8)) show = false;
            for (let k = 0; show && k < n; k++) if (lx1 > placed[k * 4] - 6 && lx0 < placed[k * 4 + 2] + 6 && ly1 > placed[k * 4 + 1] - 6 && ly0 < placed[k * 4 + 3] + 6) show = false;
            if (show) {
              placed[n * 4] = lx0; placed[n * 4 + 1] = ly0; placed[n * 4 + 2] = lx1; placed[n * 4 + 3] = ly1; n++;
              if (flip !== p.flip) { p.flip = flip; p.el.classList.toggle('flip', flip); }
              p.el.style.transform = `translate3d(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px, 0)`;
            }
          }
        }
      }
      if (show !== p.shown) { p.shown = show; p.el.classList.toggle('is-shown', show); if (show && p.el.offsetWidth) { const b = p.el.querySelector('.sim-tag__box'); if (b && b.offsetWidth) p.bw = b.offsetWidth; } }
    }
    state.raf = requestAnimationFrame(loop);
  }

  // ── events ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
  segBtns.forEach((b) => b.addEventListener('click', () => { state.hold = false; setRatio(Number(b.dataset.r)); }));
  el.querySelectorAll('.tour__tog').forEach((b) => b.addEventListener('click', () => {
    const name = b.dataset.opt, on = b.getAttribute('aria-pressed') !== 'true';
    setOpt(name, on);
    if (name === 'cmp' && on) state.hold = false;
  }));
  const holdSet = (on) => { if (state.hold === on) return; state.hold = on; holdBtn.setAttribute('aria-pressed', String(on)); holdBtn.textContent = on ? 'Showing 2026 · release for 2036' : 'Hold to see 2026'; };
  holdBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { holdBtn.setPointerCapture(e.pointerId); } catch (_) {} holdSet(true); });
  ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture', 'blur'].forEach((ev) => holdBtn.addEventListener(ev, () => holdSet(false)));
  holdBtn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); holdSet(true); } });
  holdBtn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); holdSet(false); } });
  holdBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  $('.tour__prev').addEventListener('click', () => go(state.i - 1));
  $('.tour__next').addEventListener('click', () => go(state.i + 1));
  $('.tour__x').addEventListener('click', stop);
  $('.tour__back').addEventListener('click', stop);

  window.addEventListener('keydown', (e) => {
    if (!state.on) return;
    if (e.key === 'Escape') { e.preventDefault(); stop(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(state.i - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); go(state.i + 1); }
    else if (e.key === 'b' || e.key === 'B') { if (!e.target.closest || !e.target.closest('input, textarea')) { e.preventDefault(); state.hold = false; setRatio(state.ratio >= 0.5 ? 0 : 1); } }
    else if (e.key === ' ' || e.key === 'PageDown' || e.key === 'PageUp' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Home' || e.key === 'End') {
      if (!(e.target instanceof Element && e.target.closest('button'))) e.preventDefault();   // the page stays where it is
    }
  }, true);
  const block = (e) => { if (state.on && !(e.target instanceof Element && e.target.closest('.tour__cards'))) e.preventDefault(); };
  window.addEventListener('wheel', block, { passive: false, capture: true });
  window.addEventListener('touchmove', block, { passive: false, capture: true });

  // ── the buttons that open it ─────────────────────────────────────────────────────────────────────────────────────────────
  const open = (i) => start(typeof i === 'number' ? i : 0);
  document.querySelectorAll('.js-tour-open').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); open(Number(b.dataset.site) || 0); }));
  const nav = document.querySelector('.topbar-nav');
  if (nav && !nav.querySelector('.top-link--tour')) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'top-link top-link--tour'; b.setAttribute('aria-label', 'Tour the plan: an orbiting showcase');
    b.innerHTML = `${TOUR_ICON}<span>Tour</span>`;
    b.addEventListener('click', () => open(0));
    nav.insertBefore(b, nav.children[1] || null);
  }

  // deep link: ?tour=<site id or number>
  const q = new URLSearchParams(window.location.search).get('tour');
  if (q !== null) {
    let idx = TOUR_SITES.findIndex((s) => s.id === q);
    if (idx < 0) idx = Math.max(0, (parseInt(q, 10) || 1) - 1);
    const tryStart = () => {
      if (document.body.classList.contains('is-gated') || (Scene.isReady && !Scene.isReady())) return setTimeout(tryStart, 400);
      open(idx);
    };
    const trig = document.getElementById('bus-intro-trigger');
    if (trig) setTimeout(() => trig.click(), 1500);
    setTimeout(tryStart, 1800);
  }

  return { start: open, stop, go, state };
}
