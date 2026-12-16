// Live "Matcha Network" background
// Matcha nodes connected like a network, strawberry-pink data packets travelling
// along the links, and strawberries / matcha leaves drifting by.
// Light on CPU: capped pixel ratio, fewer nodes on small screens, pauses when the
// tab is hidden, and stays still for visitors who prefer reduced motion.
(function () {
  const canvas = document.getElementById('bg');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const root = document.documentElement;
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');

  let W = 0, H = 0, DPR = 1;
  let nodes = [], packets = [], floaters = [], pulses = [];
  let colors = {};
  let running = true, rafId = 0, last = 0, spawnClock = 0;
  const mouse = { x: -9999, y: -9999, active: false };
  const LINK = () => (W < 700 ? 110 : 150);

  function readColors() {
    const cs = getComputedStyle(root);
    const v = n => cs.getPropertyValue(n).trim();
    colors = {
      node: v('--bg-node') || '127,160,90',
      line: v('--bg-line') || '102,136,77',
      packet: v('--bg-packet') || '228,106,126',
      lineAlpha: parseFloat(v('--bg-line-alpha')) || 0.22,
      fruitAlpha: parseFloat(v('--bg-fruit-alpha')) || 0.5
    };
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    build();
  }

  function build() {
    const count = Math.max(26, Math.min(85, Math.round((W * H) / 17000)));
    nodes = Array.from({ length: count }, () => ({
      x: rand(0, W), y: rand(0, H),
      vx: rand(-0.18, 0.18), vy: rand(-0.18, 0.18),
      r: rand(1.6, 3.2),
      secure: Math.random() < 0.14 // drawn with a shield ring
    }));
    const fc = W < 700 ? 11 : 22;
    floaters = Array.from({ length: fc }, (_, i) => makeFloater(i, true));
    packets = []; pulses = [];
  }

  function makeFloater(i, anywhere) {
    const kinds = ['berry', 'leaf', 'berry', 'boba', 'berry', 'leaf'];
    return {
      kind: kinds[i % kinds.length],
      x: rand(0, W),
      y: anywhere ? rand(0, H) : H + 40,
      s: rand(14, W < 700 ? 24 : 32),
      vy: rand(-0.12, -0.32),
      sway: rand(0.4, 1.2), phase: rand(0, Math.PI * 2),
      rot: rand(0, Math.PI * 2), vr: rand(-0.004, 0.004)
    };
  }

  // ---------- drawing helpers ----------
  function drawBerry(s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.62);
    ctx.bezierCurveTo(-s * 0.62, s * 0.2, -s * 0.58, -s * 0.38, 0, -s * 0.34);
    ctx.bezierCurveTo(s * 0.58, -s * 0.38, s * 0.62, s * 0.2, 0, s * 0.62);
    ctx.fillStyle = '#e46a7e'; ctx.fill();
    ctx.fillStyle = '#fde5e9';
    for (const [sx, sy] of [[-.22, -.08], [.2, -.1], [0, .1], [-.16, .28], [.16, .3], [0, -.16]]) {
      ctx.beginPath(); ctx.ellipse(sx * s, sy * s, s * .035, s * .055, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#5d8a3e';
    for (let k = -2; k <= 2; k++) {
      ctx.save(); ctx.translate(0, -s * 0.34); ctx.rotate(k * 0.5);
      ctx.beginPath(); ctx.ellipse(0, -s * 0.1, s * 0.07, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  function drawLeaf(s) {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.55);
    ctx.quadraticCurveTo(s * 0.5, -s * 0.1, 0, s * 0.55);
    ctx.quadraticCurveTo(-s * 0.5, -s * 0.1, 0, -s * 0.55);
    ctx.fillStyle = '#7fa05a'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,253,247,.7)'; ctx.lineWidth = Math.max(1, s * 0.04);
    ctx.beginPath(); ctx.moveTo(0, -s * 0.45); ctx.lineTo(0, s * 0.5); ctx.stroke();
  }
  function drawBoba(s) {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = '#bcd29c'; ctx.fill();
    ctx.beginPath(); ctx.arc(-s * 0.08, -s * 0.08, s * 0.08, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill();
  }
  function drawShield(x, y, r) {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.85, y - r * 0.55);
    ctx.lineTo(x + r * 0.7, y + r * 0.35);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.7, y + r * 0.35);
    ctx.lineTo(x - r * 0.85, y - r * 0.55);
    ctx.closePath();
    ctx.strokeStyle = `rgba(${colors.node},.55)`; ctx.lineWidth = 1.2; ctx.stroke();
  }

  // ---------- simulation ----------
  function spawnPacket() {
    const a = nodes[(Math.random() * nodes.length) | 0];
    let best = null, bd = Infinity;
    const L = LINK();
    for (const b of nodes) {
      if (b === a) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < L && d < bd && Math.random() < 0.7) { bd = d; best = b; }
    }
    if (best) packets.push({ a, b: best, t: 0, speed: rand(0.006, 0.014), hops: (Math.random() * 3) | 0 });
  }

  function step(dt) {
    const k = dt / 16.7;
    for (const n of nodes) {
      n.x += n.vx * k; n.y += n.vy * k;
      if (n.x < -20) n.x = W + 20; else if (n.x > W + 20) n.x = -20;
      if (n.y < -20) n.y = H + 20; else if (n.y > H + 20) n.y = -20;
      if (mouse.active) {
        const dx = mouse.x - n.x, dy = mouse.y - n.y, d = Math.hypot(dx, dy);
        if (d < 170 && d > 1) { n.x += (dx / d) * 0.25 * k; n.y += (dy / d) * 0.25 * k; }
      }
    }
    spawnClock += dt;
    const interval = W < 700 ? 420 : 260;
    while (spawnClock > interval) { spawnClock -= interval; if (packets.length < 28) spawnPacket(); }
    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets[i];
      p.t += p.speed * k;
      if (p.t >= 1) {
        pulses.push({ x: p.b.x, y: p.b.y, r: 2, a: 0.6, secure: p.b.secure });
        if (p.hops > 0) {
          // hop onwards to a neighbour, like a packet being routed
          const from = p.b; let next = null; const L = LINK();
          for (const c of nodes) {
            if (c !== from && c !== p.a && Math.hypot(c.x - from.x, c.y - from.y) < L && Math.random() < 0.5) { next = c; break; }
          }
          if (next) { p.a = from; p.b = next; p.t = 0; p.hops--; continue; }
        }
        packets.splice(i, 1);
      }
    }
    for (let i = pulses.length - 1; i >= 0; i--) {
      const q = pulses[i]; q.r += 0.45 * k; q.a -= 0.012 * k;
      if (q.a <= 0) pulses.splice(i, 1);
    }
    for (let i = 0; i < floaters.length; i++) {
      const f = floaters[i];
      f.y += f.vy * k; f.phase += 0.01 * k; f.rot += f.vr * k;
      if (f.y < -50) floaters[i] = makeFloater(i, false);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const L = LINK();
    // links
    ctx.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        if (Math.abs(dx) > L || Math.abs(dy) > L) continue;
        const d = Math.hypot(dx, dy);
        if (d < L) {
          ctx.strokeStyle = `rgba(${colors.line},${(1 - d / L) * colors.lineAlpha})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
      if (mouse.active) {
        const d = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (d < 170) {
          ctx.strokeStyle = `rgba(${colors.packet},${(1 - d / 170) * 0.45})`;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
      }
    }
    // nodes
    for (const n of nodes) {
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${colors.node},.7)`; ctx.fill();
      if (n.secure) drawShield(n.x, n.y, n.r + 5);
    }
    // pulses ("handshake" rings)
    for (const q of pulses) {
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${q.secure ? colors.node : colors.packet},${q.a})`; ctx.lineWidth = 1.5; ctx.stroke();
    }
    // packets with a short glowing trail
    for (const p of packets) {
      const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
      const tx = p.a.x + (p.b.x - p.a.x) * Math.max(0, p.t - 0.18), ty = p.a.y + (p.b.y - p.a.y) * Math.max(0, p.t - 0.18);
      const g = ctx.createLinearGradient(tx, ty, x, y);
      g.addColorStop(0, `rgba(${colors.packet},0)`); g.addColorStop(1, `rgba(${colors.packet},.85)`);
      ctx.strokeStyle = g; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${colors.packet},1)`; ctx.fill();
    }
    // floating strawberries, leaves and boba
    for (const f of floaters) {
      ctx.save();
      ctx.globalAlpha = colors.fruitAlpha;
      ctx.translate(f.x + Math.sin(f.phase) * 18 * f.sway, f.y);
      ctx.rotate(f.rot);
      if (f.kind === 'berry') drawBerry(f.s); else if (f.kind === 'leaf') drawLeaf(f.s); else drawBoba(f.s);
      ctx.restore();
    }
  }

  function loop(ts) {
    const dt = Math.min(48, ts - (last || ts)); last = ts;
    step(dt); draw();
    if (running) rafId = requestAnimationFrame(loop);
  }

  function shouldRun() {
    return !document.hidden && !reduceMQ.matches && root.getAttribute('data-motion') !== 'off';
  }
  function sync() {
    const want = shouldRun();
    if (want && !running) { running = true; last = 0; rafId = requestAnimationFrame(loop); }
    else if (!want && running) { running = false; cancelAnimationFrame(rafId); draw(); }
    else if (!want) draw();
  }

  // ---------- events ----------
  let rT;
  addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(() => { resize(); if (!running) draw(); }, 150); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; } }, { passive: true });
  document.addEventListener('pointerleave', () => { mouse.active = false; });
  document.addEventListener('visibilitychange', sync);
  reduceMQ.addEventListener && reduceMQ.addEventListener('change', sync);
  addEventListener('motionchange', sync);
  addEventListener('themechange', () => { readColors(); if (!running) draw(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { readColors(); if (!running) draw(); });

  readColors(); resize();
  running = false; // let sync() decide
  if (shouldRun()) { running = true; rafId = requestAnimationFrame(loop); } else draw();
})();
