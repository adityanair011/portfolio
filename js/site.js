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
}
