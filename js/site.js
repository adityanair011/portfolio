{
const $ = s => document.querySelector(s);
const projects = [...document.querySelectorAll('.project')], home = $('#home');

// Each project is a view opened by its #name; any other #name is a section of the home page.
const route = first => {
  const id = location.hash.slice(1);
  const open = projects.find(p => p.id === id);
  if (id === 'contact') { if (first !== true) return; }   // the footer is on every view
  projects.forEach(p => p.classList.toggle('on', p === open));
  home.classList.toggle('off', !!open);
  document.title = open ? open.querySelector('h1').textContent + ', Aditya Nair' : 'Aditya Nair portfolio';
  if (first === true && !id) return;
  const jump = y => scrollTo({ top: y, behavior: 'instant' });
  if (open || id === 'home' || id === 'work' || !id) { jump(0); if (first !== true) (open || home).querySelector('h1').focus({ preventScroll: true }); }
  else document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
};
addEventListener('hashchange', route);
route(true);

// Enlarge drawings
const box = $('#box');
let set = [], at = 0;
const show = i => {
  at = (i + set.length) % set.length;
  const img = set[at].querySelector('img');
  box.querySelector('img').src = set[at].href;
  box.querySelector('img').alt = img.alt;
  box.querySelector('p').textContent = set[at].parentElement.querySelector('figcaption')?.textContent || img.alt;
};
document.addEventListener('click', e => {
  const a = e.target.closest('.row a, .lead, .zoom');
  if (!a) return;
  e.preventDefault();
  set = [...(a.closest('.project') || home).querySelectorAll('.row a, .lead, .zoom')];
  show(set.indexOf(a));
  $('#prev').hidden = $('#nextimg').hidden = set.length < 2;
  box.showModal();
});
$('#prev').onclick = () => show(at - 1);
$('#nextimg').onclick = () => show(at + 1);
$('#close').onclick = () => box.close();
box.onclick = e => { if (e.target === box) box.close(); };
box.onkeydown = e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); };

// Honeycomb roof: a perforated plate, tilted, drawn in isometric
const draw = () => {
  const [r, w, d, a] = ['hr', 'hw', 'hd', 'ha'].map(i => +$('#' + i).value);
  $('#hro').value = r.toFixed(1) + ' m'; $('#hwo').value = w.toFixed(2) + ' m';
  $('#hdo').value = d.toFixed(1) + ' m'; $('#hao').value = a + '°';
  const X = 20, Y = 16, t = Math.tan(a * Math.PI / 180), k = 16;
  const pt = (x, y, z) => (320 + (x - y) * .866 * k).toFixed(1) + ' ' + (175 + (x + y - (X + Y) / 2) * .5 * k - z * k).toFixed(1);
  const path = (ps, z) => 'M' + ps.map(([x, y]) => pt(x, y, z(x))).join('L') + 'Z';
  const pitch = r * Math.sqrt(3) + w, rise = pitch * Math.sqrt(3) / 2, cells = [];
  const nx = Math.floor((X - w - pitch / 2) / pitch), ny = Math.floor((Y - w - 2 * r) / rise) + 1;
  const ox = (X - (nx - .5) * pitch) / 2, oy = (Y - (ny - 1) * rise) / 2;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const cx = ox + i * pitch + (j % 2) * pitch / 2, cy = oy + j * rise;
    cells.push([0, 1, 2, 3, 4, 5].map(n => { const q = (n * 60 + 30) * Math.PI / 180; return [cx + r * Math.cos(q), cy + r * Math.sin(q)]; }));
  }
  const edge = [[0, 0], [X, 0], [X, Y], [0, Y]];
  const plate = z => [edge, ...cells].map(c => path(c, z)).join('');
  const top = x => (x - X / 2) * t + 1, low = x => top(x) - d, side = (p, q) => `M${pt(...p, top(p[0]))}L${pt(...q, top(q[0]))}L${pt(...q, low(q[0]))}L${pt(...p, low(p[0]))}Z`;
  $('#hex').innerHTML = `<path d="${plate(() => -6)}" fill="#a9c9d1" fill-rule="evenodd"/>` +
    `<path d="${plate(low)}" fill="#2a7180" fill-rule="evenodd"/>` +
    `<path d="${side([0, Y], [X, Y])}" fill="#4f93a1"/><path d="${side([X, 0], [X, Y])}" fill="#1d4a5c"/>` +
    `<path d="${plate(top)}" fill="#fff" stroke="#2a7180" stroke-width=".7" fill-rule="evenodd"/>`;
};
['hr', 'hw', 'hd', 'ha'].forEach(i => $('#' + i).addEventListener('input', draw));
draw();

// Hand gestures: two 21-point hands, with a form lofted between their fingertips, one line per matching pair.
// Pinch opens the fingertips (height); rotation twists one end against the other.
const poses = {
  house: { a: [285, 125], b: [355, 395], pinch: 75, twist: 20 },
  table: { a: [320, 120], b: [320, 400], pinch: 60, twist: 150 },
  tent: { a: [125, 325], b: [515, 205], pinch: 25, twist: 95 }
};
const svg = $('#hands'), NS = 'http://www.w3.org/2000/svg';
const node = (t, o, to = svg) => { const e = document.createElementNS(NS, t); for (const k in o) e.setAttribute(k, o[k]); return to.appendChild(e); };
const form = node('g', {}), grips = ['a', 'b'].map(h => {
  const g = node('g', { class: 'grip' });
  node('circle', { r: 78, fill: 'transparent' }, g);
  node('g', { 'pointer-events': 'none' }, g);
  g.dataset.h = h;
  return g;
});
let pose = structuredClone(poses.house), tween = 0;
const gap = p => Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
const hold = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const inside = ([x, y]) => [hold(x, 110, 530), hold(y, 105, 415)];
const drawHands = () => {
  const { a, b, pinch, twist } = pose, d = gap(pose), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], v = [-u[1], u[0]];
  // along the axis, across it, and in depth, flattened to the page
  const at = (o, l, c, z) => [o[0] + u[0] * l + v[0] * c + z * .42, o[1] + u[1] * l + v[1] * c - z * .3];
  const high = 18 + pinch * 1.05, deep = 60;
  const ring = (dir, k) => [0, 1, 2, 3, 4].map(i => { const q = (i * 72 - 90 + dir * twist / 2) * Math.PI / 180; return [high * k * Math.cos(q), deep * k * Math.sin(q)]; });
  const ends = [ring(-1, 1), ring(1, 1)];
  const steps = 15; // slices only for depth sorting; they are not drawn
  const sections = Array.from({ length: steps }, (_, i) => {
    const t = i / (steps - 1);
    return ends[0].map((p, f) => { const q = ends[1][f], c = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; return [...at(a, d * t, c, z), z]; });
  });
  const pts = l => l.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  const faces = [];
  for (let i = 0; i < steps - 1; i++) for (let f = 0; f < 5; f++) {
    const q = [sections[i][f], sections[i][(f + 1) % 5], sections[i + 1][(f + 1) % 5], sections[i + 1][f]];
    faces.push([q.reduce((s, p) => s + p[2], 0), q, f]);
  }
  faces.sort((p, q) => q[0] - p[0]);
  const tone = ['#ffffff', '#f3d3bd', '#dd9a72', '#ecba9b', '#fbeee5'];
  form.innerHTML = '<g opacity=".85">' + faces.map(([, q, f]) => `<polygon points="${pts(q)}" fill="${tone[f]}" stroke="${tone[f]}" stroke-width=".8"/>`).join('') + '</g>' +
    [0, 1, 2, 3, 4].map(f => `<polyline points="${pts([sections[0][f], sections[steps - 1][f]])}" fill="none" stroke="#8f3a0e" stroke-width="1.8"/>`).join('') +
    [sections[0], sections[steps - 1]].map(s => `<polygon points="${pts(s)}" fill="none" stroke="#8f3a0e" stroke-width="1.8"/>`).join('');
  grips.forEach((g, n) => {
    const o = n ? b : a, out = n ? 1 : -1, wrist = at(o, out * 82, 0, 0), base = ring(out, .5);
    const line = [], dots = [wrist];
    ends[n].forEach((tip, f) => {
      const finger = [0, .4, .72, 1].map(t => at(o, out * 46 * (1 - t), base[f][0] + (tip[0] - base[f][0]) * Math.sqrt(t), base[f][1] + (tip[1] - base[f][1]) * Math.sqrt(t)));
      line.push(pts([wrist, ...finger])); dots.push(...finger);
    });
    const c = at(o, out * 30, 0, 0);
    g.firstChild.setAttribute('cx', c[0]); g.firstChild.setAttribute('cy', c[1]);
    g.lastChild.innerHTML = line.map(l => `<polyline points="${l}" fill="none" stroke="#1d1a17" stroke-width="1.6"/>`).join('') +
      dots.map((p, i) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i && i % 4 === 0 ? 5.5 : 3.6}" fill="#1d1a17"/>`).join('');
  });
  $('#gp').value = pinch; $('#gt').value = twist;
  $('#gpo').value = Math.round(pinch) + '%'; $('#gto').value = Math.round(twist) + '°';
};
const chips = [...document.querySelectorAll('[data-g]')];
const press = k => chips.forEach(c => c.setAttribute('aria-pressed', c.dataset.g === k));
const byHand = () => { cancelAnimationFrame(tween); press(''); };
chips.forEach(c => c.onclick = () => {
  cancelAnimationFrame(tween); press(c.dataset.g);
  const from = structuredClone(pose), to = poses[c.dataset.g], start = performance.now();
  const long = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 600;
  const step = now => {
    const t = hold((now - start) / long, 0, 1), e = t * t * (3 - 2 * t), mix = (x, y) => x + (y - x) * e;
    pose = { a: from.a.map((x, i) => mix(x, to.a[i])), b: from.b.map((x, i) => mix(x, to.b[i])), pinch: mix(from.pinch, to.pinch), twist: mix(from.twist, to.twist) };
    drawHands();
    if (t < 1) tween = requestAnimationFrame(step);
  };
  tween = requestAnimationFrame(step);
});
$('#gp').addEventListener('input', e => { byHand(); pose.pinch = +e.target.value; drawHands(); });
$('#gt').addEventListener('input', e => { byHand(); pose.twist = +e.target.value; drawHands(); });
grips.forEach(g => {
  let off = null;
  const where = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
  g.onpointerdown = e => { byHand(); g.setPointerCapture(e.pointerId); const p = where(e), o = pose[g.dataset.h]; off = [o[0] - p[0], o[1] - p[1]]; e.preventDefault(); };
  g.onpointermove = e => {
    if (!off) return;
    const p = where(e), next = { ...pose, [g.dataset.h]: inside([p[0] + off[0], p[1] + off[1]]) }, d = gap(next);
    if (d >= 140 && d <= 420) { pose = next; drawHands(); }
  };
  g.onpointerup = g.onpointercancel = () => { off = null; };
});
drawHands();
}

// Recordings are silent: play them while on screen, unless the visitor paused them or prefers less motion.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver(list => list.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) { if (!v.dataset.held) v.play().catch(() => {}); }
    else if (!v.paused) { v.dataset.auto = 1; v.pause(); }
  }), { threshold: .4 });
  document.querySelectorAll('.film video').forEach(v => {
    v.addEventListener('pause', () => { if (v.dataset.auto) delete v.dataset.auto; else v.dataset.held = 1; });
    v.addEventListener('play', () => { delete v.dataset.held; });
    seen.observe(v);
  });
}
