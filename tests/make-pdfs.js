// Builds sample PDFs into tests/out and, when pdftoppm (poppler) is installed, renders them to
// PNG so the print layout can be looked at. Run with: npm run pdf
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { load } = require('./load');

const OUT = path.join(__dirname, 'out');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const PLAYS = ['Beast Right 25 Buck', 'Beast Left 24 Buck', 'Trips Right 38 Sweep', 'Trips Left 37 Sweep', 'I Right 32 Dive',
  'I Left 33 Dive', 'Spread Right 818 Pass', 'Spread Left 919 Pass', 'Wing Right 46 Counter', 'Wing Left 45 Counter',
  'Gun Trips Right Mesh', 'Gun Trips Left Mesh', 'Pistol 21 Zone Read', 'Jumbo 40 Wedge'];

function set(w, id, value) {
  const el = w.document.getElementById(id);
  el.value = String(value);
  el.dispatchEvent(new w.Event('change', { bubbles: true }));
}
function addPlays(w, list) {
  const input = w.document.getElementById('newPlayText');
  list.forEach(n => { input.value = n; w.document.getElementById('addPlayBtn').click(); });
}
function save(w, expr, name) {
  w.__doc = w.eval(expr);
  const bytes = Buffer.from(w.eval('__doc.output("arraybuffer")'));
  const file = path.join(OUT, name + '.pdf');
  fs.writeFileSync(file, bytes);
  return file;
}

const files = [];

// 1. One wristband page per color, part filled and shuffled (shows the open slots at the bottom).
{
  const w = load();
  set(w, 'cardCount', 1);
  addPlays(w, PLAYS);
  w.document.getElementById('poolSortLoaded').click();
  w.document.querySelector('[data-action="randomize"]').click();
  for (const s of w.eval('SWATCHES')) {
    w.eval(`state.cards[0].color = '${s.hex}'; state.cards[0].name = '${s.name} Card'; renderAll();`);
    files.push(save(w, 'buildWristbandsDoc(state.cards, "TEST")', 'wristband-' + s.name.toLowerCase()));
  }
}

// 2. Smallest and largest grids.
for (const [cols, rows] of [[1, 8], [3, 12]]) {
  const w = load();
  set(w, 'cardCount', 1);
  set(w, 'gridCols', cols);
  set(w, 'gridRows', rows);
  addPlays(w, PLAYS);
  w.document.getElementById('poolSortLoaded').click();
  files.push(save(w, 'buildWristbandsDoc(state.cards, "TEST")', `wristband-${cols}x${rows}`));
}

// 3. The matched set: three cards (blue, white, orange) and the coaches card.
{
  const w = load();
  addPlays(w, [...PLAYS, ...PLAYS.map(p => p + ' Alt'), ...PLAYS.map(p => p + ' Pass')]);
  w.document.getElementById('poolSortLoaded').click();
  w.eval(`state.cards[1].color = '#FFFFFF'; state.cards[2].color = '#F26A00'; renderAll();`);
  files.push(save(w, 'buildMatchedDoc("TEST")', 'matched-set'));
}

// 4. Long names on the tightest grid: each one should shrink or wrap, never lose a word.
{
  const w = load();
  set(w, 'cardCount', 1);
  set(w, 'gridCols', 3);
  set(w, 'gridRows', 12);
  addPlays(w, ['I Right 32 Dive', 'Beast Right 25 Buck', 'Spread Right 818 Pass', 'Trips Right 38 Sweep Alt',
    'Gun Trips Left Mesh Pass Alt', 'Pistol 21 Zone Read Alt', 'Jumbo 40 Wedge']);
  w.document.getElementById('poolSortLoaded').click();
  files.push(save(w, 'buildWristbandsDoc(state.cards, "TEST")', 'wristband-long-names-3x12'));
}

let rendered = false;
try {
  for (const f of files) execFileSync('pdftoppm', ['-r', '110', '-png', f, f.replace(/\.pdf$/, '')]);
  rendered = true;
} catch (e) {
  console.log('pdftoppm not found: PDFs written, not rendered. Install poppler to render them.');
}
console.log(`${files.length} PDFs in ${OUT}` + (rendered ? ', rendered to PNG' : ''));
