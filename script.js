/* Bubble Login V4
   Three independent bubbles (1 real emerald, 2 fakes). Fixed-timestep physics
   with render interpolation, solid bubble-to-bubble collisions,
   velocity-driven volume-preserving deformation. */
(() => {
  'use strict';

  const arena = document.getElementById('arena');
  const notice = document.getElementById('notice');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DEF = reduced ? 0.5 : 1;
  const STEP = 1 / 120;
  const MAX_FRAME = 0.05;
  const RADIUS_RATIO = 0.15;            // bubble radius as a fraction of arena radius
  const FAKE_PALETTES = ['p-lime', 'p-aqua', 'p-forest'];

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = t => t * t * (3 - 2 * t);
  const rand = (a, b) => a + Math.random() * (b - a);

  let R = 0, r = 0, cx = 0, cy = 0;
  let state = 'playing';                // 'playing' | 'won'
  let awake = false;
  const bubs = [];

  const cur = { x: 0, y: 0, sx: 0, sy: 0, vx: 0, vy: 0, t: 0, active: false };

  // ---------- geometry ----------
  function measure() {
    const rect = arena.getBoundingClientRect();
    const nR = rect.width / 2;
    if (R > 0) {
      const k = nR / R;
      for (const o of bubs) {
        o.x *= k; o.y *= k; o.vx *= k; o.vy *= k;
        o.px *= k; o.py *= k; o.pvx *= k; o.pvy *= k;
        o.hx *= k; o.hy *= k;
      }
    }
    R = nR; r = R * RADIUS_RATIO;
    cx = rect.left + nR; cy = rect.top + nR;
    arena.style.setProperty('--d', (r * 2).toFixed(2) + 'px');
  }

  // ---------- bubbles ----------
  function div(cls) { const e = document.createElement('div'); e.className = cls; return e; }

  function create(pal, real, x, y, hx, hy, animate) {
    const el = div('bubble ' + pal);
    const gl = div('cast glow ' + pal);
    const sh = div('cast shadow');
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', 'Bubble');
    if (animate) for (const e of [el, gl, sh]) e.classList.add('spawn');
    arena.append(sh, gl, el);
    const o = {
      el, gl, sh, real, hx, hy,
      x, y, vx: 0, vy: 0, px: x, py: y, pvx: 0, pvy: 0,
      ph: rand(0, 100), fq: rand(0.8, 1.25), impact: 0,
      dvx: 0, dvy: 0, aSx: 0, aSy: 0, svx: 0, svy: 0,
      ang: -Math.PI / 2, s: 0, sv: 0, wob: 0, wv: 0
    };
    el._o = o;
    bubs.push(o);
    return o;
  }

  function freeSpot() {
    let best = { x: 0, y: 0 }, score = -1;
    for (let i = 0; i < 48; i++) {
      const a = rand(0, Math.PI * 2), d = Math.sqrt(Math.random()) * (R - r - R * 0.05);
      const x = Math.cos(a) * d, y = Math.sin(a) * d;
      let m = 1e9;
      for (const o of bubs) m = Math.min(m, Math.hypot(x - o.x, y - o.y));
      if (cur.active) m = Math.min(m, Math.hypot(x - (cur.x - cx), y - (cur.y - cy)) * 0.6);
      if (m > score) { score = m; best = { x, y }; }
    }
    return best;
  }

  function popFake(o) {
    bubs.splice(bubs.indexOf(o), 1);
    for (const e of [o.el, o.gl, o.sh]) { e.classList.remove('spawn'); e.classList.add('pop'); }
    setTimeout(() => { o.el.remove(); o.gl.remove(); o.sh.remove(); }, 320);
    setTimeout(() => {
      if (state !== 'playing') return;
      const spot = freeSpot();
      const used = bubs.map(b => b.pal);
      const choices = FAKE_PALETTES.filter(p => !used.includes(p));
      const pal = (choices.length ? choices : FAKE_PALETTES)[Math.floor(Math.random() * (choices.length || 3))];
      const n = create(pal, false, spot.x, spot.y, o.hx, o.hy, true);
      n.pal = pal;
    }, 450);
  }

  function win(o) {
    state = 'won';
    o.el.classList.add('won');
    for (const b of bubs) if (b !== o) for (const e of [b.el, b.gl, b.sh]) e.classList.add('dim');
    notice.textContent = 'YOU HAVE LOGGED IN';
    notice.classList.add('win');
    notice.classList.remove('off');
    cur.active = false;
  }

  // ---------- physics ----------
  function step(dt, t) {
    for (const o of bubs) { o.px = o.x; o.py = o.y; o.pvx = o.vx; o.pvy = o.vy; }

    const a = 1 - Math.exp(-dt / 0.022);
    cur.sx += (cur.x - cur.sx) * a;
    cur.sy += (cur.y - cur.sy) * a;
    const cd = Math.exp(-dt / 0.09);
    cur.vx *= cd; cur.vy *= cd;

    const L = R - r - R * 0.012;
    const zw = r * 0.8;

    for (const o of bubs) {
      let ax = 0, ay = 0;
      const tt = t * o.fq + o.ph;

      // independent ambient drift, light buoyancy, weak pull to own home spot
      ax += r * (1.6 * Math.sin(tt * 0.37) + 1.0 * Math.sin(tt * 0.91 + 1.3)) * DEF;
      ay += r * (1.2 * Math.sin(tt * 0.29 + 2.0) + 0.8 * Math.sin(tt * 0.73)) * DEF - r * 0.7;
      ax -= 0.9 * (o.x - o.hx);
      ay -= 0.9 * (o.y - o.hy);

      // cursor repulsion
      if (cur.active) {
        const dx = o.x - (cur.sx - cx), dy = o.y - (cur.sy - cy);
        const d = Math.hypot(dx, dy) || 0.001;
        const reach = r * 4.4;
        if (d < reach) {
          let ex = dx / d, ey = dy / d;
          const f = 1 - d / reach;
          const closing = Math.max(0, cur.vx * ex + cur.vy * ey);
          const boost = 1 + Math.min(closing / (r * 9), 2.2);

          const p = Math.hypot(o.x, o.y);
          if (p > 1) {
            const nx = o.x / p, ny = o.y / p;
            const en = ex * nx + ey * ny;
            if (en > 0) {
              const w = clamp((p - (R - r) * 0.62) / ((R - r) * 0.38), 0, 1);
              const tx = -ny, ty = nx;
              let et = ex * tx + ey * ty;
              et += 0.6 * w * clamp(et / 0.3, -1, 1);
              const en2 = en * (1 - 0.85 * w);
              ex = nx * en2 + tx * et; ey = ny * en2 + ty * et;
              const m = Math.hypot(ex, ey) || 1; ex /= m; ey /= m;
            }
          }
          const A = r * 92 * Math.pow(f, 1.5) * boost;
          ax += ex * A; ay += ey * A;
        }
      }

      // soft cushion between bubbles
      const zone = r * 0.25;
      for (const q of bubs) {
        if (q === o) continue;
        const dx = o.x - q.x, dy = o.y - q.y;
        const d = Math.hypot(dx, dy) || 0.001;
        if (d < 2 * r + zone) {
          const pen = (2 * r + zone - d) / zone;
          const push = r * 45 * pen * pen;
          ax += (dx / d) * push; ay += (dy / d) * push;
        }
      }

      // soft wall cushion
      const p = Math.hypot(o.x, o.y);
      if (p > L - zw && p > 0) {
        const nx = o.x / p, ny = o.y / p;
        const pen = (p - (L - zw)) / zw;
        const vn = o.vx * nx + o.vy * ny;
        const push = r * 70 * pen * pen;
        ax -= nx * push; ay -= ny * push;
        if (vn > 0) { ax -= nx * vn * pen * 10; ay -= ny * vn * pen * 10; }
      }

      // integrate
      const sp = Math.hypot(o.vx, o.vy);
      const drag = 2.3 + 0.0013 * sp;
      o.vx += (ax - o.vx * drag) * dt;
      o.vy += (ay - o.vy * drag) * dt;
      const vmax = r * 22, s2 = Math.hypot(o.vx, o.vy);
      if (s2 > vmax) { o.vx *= vmax / s2; o.vy *= vmax / s2; }
      o.x += o.vx * dt;
      o.y += o.vy * dt;
    }

    // solid collisions + hard arena limit
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < bubs.length; i++) {
        for (let j = i + 1; j < bubs.length; j++) {
          const A = bubs[i], B = bubs[j];
          let dx = B.x - A.x, dy = B.y - A.y;
          let d = Math.hypot(dx, dy);
          const min = 2 * r;
          if (d < min) {
            if (d < 0.001) { dx = 1; dy = 0; d = 1; }
            const nx = dx / d, ny = dy / d, half = (min - d) / 2;
            A.x -= nx * half; A.y -= ny * half;
            B.x += nx * half; B.y += ny * half;
            const rel = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
            if (rel < 0) {
              const j2 = -(1 + 0.55) * rel / 2;
              A.vx -= nx * j2; A.vy -= ny * j2;
              B.vx += nx * j2; B.vy += ny * j2;
              A.impact += -rel / (r * 14) * 0.7;
              B.impact += -rel / (r * 14) * 0.7;
            }
          }
        }
      }
      for (const o of bubs) {
        const p = Math.hypot(o.x, o.y);
        if (p > L) {
          const nx = o.x / p, ny = o.y / p;
          o.x = nx * L; o.y = ny * L;
          const vn = o.vx * nx + o.vy * ny;
          if (vn > 0) {
            o.vx -= nx * vn * 1.3; o.vy -= ny * vn * 1.3;
            o.impact += vn / (r * 14);
          }
        }
      }
    }
  }

  // ---------- deformation ----------
  function deform(o, dt, vx, vy) {
    dt = Math.min(dt, 1 / 30);
    if (dt <= 0) return;

    const kA = 1 - Math.exp(-dt / 0.035);
    o.aSx += ((vx - o.dvx) / dt - o.aSx) * kA;
    o.aSy += ((vy - o.dvy) / dt - o.aSy) * kA;
    o.dvx = vx; o.dvy = vy;

    const kV = 1 - Math.exp(-dt / 0.05);
    o.svx += (vx - o.svx) * kV;
    o.svy += (vy - o.svy) * kV;
    const ssp = Math.hypot(o.svx, o.svy);
    const conf = smooth(clamp((ssp - 15) / 90, 0, 1));

    if (ssp > 1) {
      let da = Math.atan2(o.svy, o.svx) - o.ang;
      da = ((((da + Math.PI / 2) % Math.PI) + Math.PI) % Math.PI) - Math.PI / 2;
      o.ang += da * (1 - Math.exp(-dt / 0.045)) * conf;
    }

    let aAlong = 0, aPerp = 0;
    if (ssp > 1) {
      const ux = o.svx / ssp, uy = o.svy / ssp, n = r * 60;
      aAlong = clamp((o.aSx * ux + o.aSy * uy) / n, -1.2, 1.2);
      aPerp = clamp((ux * o.aSy - uy * o.aSx) / n, -1.2, 1.2);
    }

    const target = 0.30 * Math.tanh(ssp / (r * 7)) * DEF;
    o.sv -= o.impact * 4 * DEF; o.impact = 0;
    o.sv += (240 * (target - o.s) - 9 * o.sv + 50 * aAlong * conf * DEF) * dt;
    o.s = clamp(o.s + o.sv * dt, -0.25, 0.45);

    o.wv += (-200 * o.wob - 8 * o.wv - 55 * aPerp * conf * DEF) * dt;
    o.wob = clamp(o.wob + o.wv * dt, -0.35, 0.35);
  }

  function draw(o, x, y, t) {
    const sx = 1 + o.s, sy = 1 / sx;
    const br = 1 + 0.008 * Math.sin(t * 1.9 + o.ph);
    const A = o.ang + o.wob;
    const X = x.toFixed(2), Y = y.toFixed(2);
    o.el.style.transform =
      `translate3d(${X}px,${Y}px,0) rotate(${A.toFixed(4)}rad) ` +
      `scale(${(sx * br).toFixed(4)},${(sy * br).toFixed(4)}) rotate(${(-A).toFixed(4)}rad)`;
    o.gl.style.transform = `translate3d(${X}px,${Y}px,0)`;
    o.sh.style.transform =
      `translate3d(${(x + r * 0.16 + x * 0.05).toFixed(2)}px,${(y + r * 0.34 + y * 0.05).toFixed(2)}px,0)`;
  }

  // ---------- loop ----------
  let last = 0, acc = 0, simT = 0;

  function frame(now) {
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    acc += dt;
    while (acc >= STEP) { step(STEP, simT); simT += STEP; acc -= STEP; }
    const al = acc / STEP;
    for (const o of bubs) {
      const x = o.px + (o.x - o.px) * al, y = o.py + (o.y - o.py) * al;
      const vx = o.pvx + (o.vx - o.pvx) * al, vy = o.pvy + (o.vy - o.pvy) * al;
      deform(o, dt, vx, vy);
      draw(o, x, y, now / 1000);
    }
    if (state === 'playing') requestAnimationFrame(frame);
  }

  // ---------- interaction ----------
  function wake() {
    if (awake) return;
    awake = true;
    setTimeout(() => { if (state === 'playing') notice.classList.add('off'); }, 3500);
  }

  window.addEventListener('pointermove', e => {
    if (state !== 'playing') return;
    if (cur.active) {
      const dt = (e.timeStamp - cur.t) / 1000;
      if (dt > 0.001 && dt < 0.2) {
        cur.vx += ((e.clientX - cur.x) / dt - cur.vx) * 0.5;
        cur.vy += ((e.clientY - cur.y) / dt - cur.vy) * 0.5;
      }
    } else {
      cur.sx = e.clientX; cur.sy = e.clientY;
    }
    cur.x = e.clientX; cur.y = e.clientY; cur.t = e.timeStamp; cur.active = true;
    wake();
  }, { passive: true });

  window.addEventListener('pointerdown', e => {
    if (state !== 'playing') return;
    cur.x = cur.sx = e.clientX; cur.y = cur.sy = e.clientY;
    cur.t = e.timeStamp; cur.active = true;
    wake();
  }, { passive: true });

  const lose = e => { if (e.pointerType === 'touch') cur.active = false; };
  window.addEventListener('pointerup', lose);
  window.addEventListener('pointercancel', lose);
  document.addEventListener('mouseleave', () => { cur.active = false; });

  window.addEventListener('click', e => {
    if (state !== 'playing') return;
    const o = e.target && e.target._o;
    if (!o || !bubs.includes(o)) return;
    if (o.real) win(o); else popFake(o);
  });

  // keyboard: a focused bubble slips away when "pressed"
  arena.addEventListener('keydown', e => {
    wake();
    const o = e.target && e.target._o;
    if (!o || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    const a = rand(0, Math.PI * 2);
    o.vx += Math.cos(a) * r * 11;
    o.vy += Math.sin(a) * r * 11;
  });

  window.addEventListener('resize', measure);

  // ---------- start ----------
  measure();
  const base = rand(0, Math.PI * 2);
  const realSlot = Math.floor(Math.random() * 3);
  const fakes = FAKE_PALETTES.slice().sort(() => Math.random() - 0.5);
  let f = 0;
  for (let i = 0; i < 3; i++) {
    const ang = base + (i * Math.PI * 2) / 3;
    const hx = Math.cos(ang) * R * 0.4, hy = Math.sin(ang) * R * 0.4;
    const real = i === realSlot;
    const pal = real ? 'p-emerald' : fakes[f++];
    const o = create(pal, real, hx, hy, hx, hy, false);
    o.pal = pal;
    draw(o, o.x, o.y, 0);
  }
  requestAnimationFrame(t => { last = t; frame(t); });
})();
