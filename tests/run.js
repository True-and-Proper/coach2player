// Logic tests. Run with: npm test   (from the tests folder)
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { execFileSync } = require('child_process');
const { load, inlineScript, HTML_PATH } = require('./load');

let failed = 0;
function test(name, fn) {
  try { fn(); console.log('ok   ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').join('\n     ')); }
}

// Helpers that drive the page the way a coach would.
function setInput(w, id, value) {
  const el = w.document.getElementById(id);
  el.value = String(value);
  el.dispatchEvent(new w.Event('change', { bubbles: true }));
  return el;
}
function addPlays(w, names) {
  const input = w.document.getElementById('newPlayText');
  names.forEach(n => { input.value = n; w.document.getElementById('addPlayBtn').click(); });
}
function click(w, selector) { w.document.querySelector(selector).click(); }
const state = w => w.eval('state');
const names = n => Array.from({ length: n }, (_, i) => 'Play ' + (i + 1));
// Slot numbers are column-major: slot index = column * rows + row.
const rowOf = (idx, rows) => idx % rows;

test('inline script passes node --check', () => {
  const tmp = path.join(os.tmpdir(), 'wristband-inline-' + process.pid + '.js');
  fs.writeFileSync(tmp, inlineScript(fs.readFileSync(HTML_PATH, 'utf8')));
  try { execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); }
  finally { fs.unlinkSync(tmp); }
});

test('number of cards is limited to 1 to 3', () => {
  const w = load();
  assert.strictEqual(state(w).cards.length, 3);
  assert.strictEqual(setInput(w, 'cardCount', 9).value, '3');
  assert.strictEqual(state(w).cards.length, 3);
  assert.strictEqual(setInput(w, 'cardCount', 0).value, '1');
  assert.strictEqual(state(w).cards.length, 1);
  assert.strictEqual(setInput(w, 'cardCount', 2).value, '2');
  assert.strictEqual(state(w).cards.length, 2);
  const el = w.document.getElementById('cardCount');
  assert.deepStrictEqual([el.min, el.max], ['1', '3']);
});

test('columns are limited to 1 to 3', () => {
  const w = load();
  assert.strictEqual(setInput(w, 'gridCols', 4).value, '3');
  assert.strictEqual(state(w).cards[0].slots.length, 30);
  assert.strictEqual(setInput(w, 'gridCols', 0).value, '1');
  assert.strictEqual(state(w).cards[0].slots.length, 10);
  const el = w.document.getElementById('gridCols');
  assert.deepStrictEqual([el.min, el.max], ['1', '3']);
});

test('rows are limited to 8 to 12', () => {
  const w = load();
  assert.strictEqual(setInput(w, 'gridRows', 20).value, '12');
  assert.strictEqual(state(w).cards[0].slots.length, 24);
  assert.strictEqual(setInput(w, 'gridRows', 1).value, '8');
  assert.strictEqual(state(w).cards[0].slots.length, 16);
  assert.strictEqual(setInput(w, 'gridRows', 'abc').value, '8');   // not a number: keeps the last good value
  const el = w.document.getElementById('gridRows');
  assert.deepStrictEqual([el.min, el.max], ['8', '12']);
});

test('saying no to the renumbering warning keeps the old size', () => {
  const w = load();
  addPlays(w, names(5));
  click(w, '#poolSortLoaded');
  w.confirm = () => false;
  assert.strictEqual(setInput(w, 'gridRows', 12).value, '10');
  assert.strictEqual(state(w).cards[0].slots.length, 20);
});

test('seven colors, all different, with readable text', () => {
  const w = load();
  const sw = Array.from(w.eval('SWATCHES'));   // copied into this realm, so deepStrictEqual compares values
  assert.deepStrictEqual(sw.map(s => s.name).sort(), ['Black', 'Blue', 'Green', 'Orange', 'Red', 'White', 'Yellow']);
  assert.strictEqual(new Set(sw.map(s => s.hex.toLowerCase())).size, 7);
  // Any two colors are far apart (distance in RGB), so they are not mistaken for each other.
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  for (let a = 0; a < sw.length; a++) for (let b = a + 1; b < sw.length; b++) {
    const [x, y] = [rgb(sw[a].hex), rgb(sw[b].hex)];
    const d = Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
    assert.ok(d > 100, `${sw[a].name} and ${sw[b].name} are too close (${d.toFixed(0)})`);
  }
  // WCAG contrast of the number on its badge is at least 4.5 for every color.
  const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const L = h => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  sw.forEach(s => {
    const badge = w.eval(`badgeFill('${s.hex}').hex`), text = w.eval(`contrastText('${s.hex}')`);
    const [hi, lo] = [L(badge), L(text)].sort((p, q) => q - p);
    const ratio = (hi + 0.05) / (lo + 0.05);
    assert.ok(ratio >= 4.5, `${s.name}: number contrast ${ratio.toFixed(2)}`);
  });
  // each card editor shows exactly the seven swatches
  assert.strictEqual(w.document.querySelectorAll('.card-editor[data-card="card1"] .swatch').length, 7);
});

test('play names use one text color per card, readable on both row stripes', () => {
  const w = load();
  for (const s of Array.from(w.eval('SWATCHES'))) {
    const text = w.eval(`rowTextColor('${s.hex}', 0.18, 0.32)`);
    for (const i of [0, 1]) {
      const ratio = w.eval(`contrastRatio(rowShade('${s.hex}', ${i}, 0.18, 0.32).hex, '${text}')`);
      assert.ok(ratio >= 4, `${s.name} stripe ${i}: contrast ${ratio.toFixed(2)}`);
    }
  }
});

test('a white card still has stripes, a visible number badge and gray grid lines', () => {
  const w = load();
  assert.notStrictEqual(w.eval(`rowShade('#FFFFFF', 0, 0.18, 0.32).hex`), w.eval(`rowShade('#FFFFFF', 1, 0.18, 0.32).hex`));
  assert.notStrictEqual(w.eval(`badgeFill('#FFFFFF').hex`).toLowerCase(), '#ffffff');
  assert.strictEqual(w.eval(`badgeFill('#1D4ED8').hex`), '#1D4ED8');   // other colors keep the card color
});

test('the call name of each color is the plain color word', () => {
  const w = load();
  w.eval('SWATCHES').forEach(s => assert.strictEqual(w.eval(`colorNameForHex('${s.hex}')`), s.name.toUpperCase()));
});

test('Randomize on one card lays plays out left to right, open slots at the bottom', () => {
  for (const [cols, rows, count] of [[2, 10, 7], [3, 8, 10], [3, 12, 1], [2, 10, 20], [1, 9, 4]]) {
    const w = load();
    setInput(w, 'cardCount', 1);
    setInput(w, 'gridCols', cols);
    setInput(w, 'gridRows', rows);
    addPlays(w, names(count));
    click(w, '#poolSortLoaded');
    const before = state(w).cards[0].slots.filter(Boolean).sort();
    click(w, '[data-action="randomize"][data-card="card1"]');
    const slots = state(w).cards[0].slots;
    assert.deepStrictEqual(slots.filter(Boolean).sort(), before, 'no play lost or added');
    // Rows fill from the top: every full row comes before the partly filled one, and within the
    // last row the plays sit in the left columns.
    const fullRows = Math.floor(count / cols), extra = count % cols;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const shouldBeFilled = r < fullRows || (r === fullRows && c < extra);
      assert.strictEqual(!!slots[c * rows + r], shouldBeFilled, `${cols}x${rows} with ${count}: column ${c + 1} row ${r + 1}`);
    }
  }
});

test('Randomize All and Add Random also leave the open slots at the bottom', () => {
  const w = load();
  addPlays(w, names(23));
  click(w, '#poolSortRandom');
  click(w, '#randomizeAllBtn');
  const all = state(w).cards.flatMap(c => c.slots.filter(Boolean));
  assert.strictEqual(all.length, 23);
  assert.strictEqual(new Set(all).size, 23);
  state(w).cards.forEach(card => {
    const filledRows = card.slots.map((id, i) => id ? rowOf(i, 10) : -1).filter(r => r >= 0);
    const emptyRows = card.slots.map((id, i) => id ? -1 : rowOf(i, 10)).filter(r => r >= 0);
    if (filledRows.length && emptyRows.length) assert.ok(Math.max(...filledRows) <= Math.min(...emptyRows));
  });
});

test('A to Z on one card is unchanged: it fills slot 1, 2, 3 in order', () => {
  const w = load();
  setInput(w, 'cardCount', 1);
  addPlays(w, ['Delta', 'Alpha', 'Charlie', 'Bravo']);
  click(w, '#poolSortLoaded');
  click(w, '[data-action="alpha"][data-card="card1"]');
  const s = state(w);
  assert.deepStrictEqual(Array.from(s.cards[0].slots).slice(0, 5).map(id => id ? s.playsById[id].text : null), ['Alpha', 'Bravo', 'Charlie', 'Delta', null]);
});

test('Quick Add fills row by row across columns', () => {
  const w = load();
  setInput(w, 'cardCount', 1);
  addPlays(w, names(3));
  click(w, '#poolSortLoaded');
  const s = state(w);
  const at = i => s.cards[0].slots[i] && s.playsById[s.cards[0].slots[i]].text;
  assert.deepStrictEqual([at(0), at(10), at(1)], ['Play 1', 'Play 2', 'Play 3']);   // slot 1, slot 11, slot 2
});

test('the coaches card shows the same play at the same number as the wristband', () => {
  const w = load();
  addPlays(w, names(40));
  click(w, '#poolSortRandom');
  click(w, '[data-action="randomize"][data-card="card2"]');
  w.eval('renderAll()');
  const s = state(w);
  const blocks = w.document.querySelectorAll('#coachesPreview .coaches-block');
  const cardBlocks = Array.from(blocks).filter(b => b.querySelector('.coaches-grid'));
  assert.strictEqual(cardBlocks.length, s.cards.length);
  s.cards.forEach((card, ci) => {
    const cells = cardBlocks[ci].querySelectorAll('.cell');
    assert.strictEqual(cells.length, card.slots.length);
    card.slots.forEach((id, i) => {
      assert.strictEqual(cells[i].querySelector('.num').textContent, String(i + 1));
      const text = cells[i].textContent.slice(String(i + 1).length).trim();
      if (id) assert.strictEqual(text, s.playsById[id].text.toUpperCase());
      else assert.ok(text.includes('empty'));
    });
  });
});

test('removing a card or shrinking the grid sends plays back to the pool, none lost', () => {
  const w = load();
  setInput(w, 'gridCols', 3);
  setInput(w, 'gridRows', 12);
  addPlays(w, names(100));
  click(w, '#poolSortLoaded');
  setInput(w, 'gridRows', 8);
  setInput(w, 'cardCount', 1);
  const s = state(w);
  const onCards = s.cards.flatMap(c => c.slots.filter(Boolean));
  assert.strictEqual(new Set([...onCards, ...s.masterOrder]).size, 100);
  assert.strictEqual(onCards.length + s.masterOrder.length, 100);
});

// --- Play name fit ---------------------------------------------------------------------------
// The text jsPDF drew, in drawing order. A wrapped name is drawn as consecutive lines, so
// joining with spaces gives the full name back.
function pdfText(w, expr) {
  w.__doc = w.eval(expr);
  const raw = w.eval('__doc.output()');
  return [...raw.matchAll(/\(((?:\\.|[^\\)])*)\)\s*Tj/g)].map(m => m[1].replace(/\\(.)/g, '$1')).join(' ');
}
const LONG = ['Spread Right 818 Pass Alt', 'Beast Right 25 Buck Alt', 'Gun Trips Left Mesh Pass Alt', 'Pistol 21 Zone Read Alt'];
const SHORT = ['I Right 32 Dive', 'Jumbo 40 Wedge'];

test('a short name prints at full size on one line; a long one shrinks before it wraps', () => {
  const w = load();
  setInput(w, 'gridCols', 2);
  const box = w.eval('wristbandTextBox()');
  const short = w.eval(`fitText('I RIGHT 32 DIVE', ${box.maxWidth}, ${box.basePt}, PLAY_MIN_PT)`);
  assert.deepStrictEqual([short.pt, short.lines.length, short.fits], [box.basePt, 1, true]);
  const mid = w.eval(`fitText('BEAST RIGHT 25 BUCK ALT', ${box.maxWidth}, ${box.basePt}, PLAY_MIN_PT)`);
  assert.ok(mid.fits && mid.lines.length === 1 && mid.pt < box.basePt && mid.pt >= 7, JSON.stringify(mid));
});

test('no play name is ever cut off in the wristband or coaches PDF, even on 3 columns', () => {
  const w = load();
  setInput(w, 'gridCols', 3);
  addPlays(w, [...LONG, ...SHORT]);
  click(w, '#poolSortLoaded');
  for (const expr of ["buildWristbandsDoc(state.cards, 'TEST')", "buildCoachesDoc('TEST')"]) {
    const text = pdfText(w, expr);
    for (const name of [...LONG, ...SHORT]) assert.ok(text.includes(name.toUpperCase()), `${expr} is missing "${name.toUpperCase()}"`);
  }
});

test('names too long even at the smallest size are flagged red with how much to cut', () => {
  const w = load();
  setInput(w, 'gridCols', 3);
  addPlays(w, ['Gun Trips Left Mesh Pass Alt', 'I Right 32 Dive']);
  click(w, '#poolSortLoaded');
  const flagged = [...w.document.querySelectorAll('.slot-list li.too-long .txt')].map(e => e.textContent);
  assert.deepStrictEqual(flagged, ['Gun Trips Left Mesh Pass Alt']);
  const cut = w.document.querySelector('.slot-list li.too-long .fit-warn').textContent;
  assert.match(cut, /^cut \d+$/);
  // On one column the same name fits, so the flag goes away.
  setInput(w, 'gridCols', 1);
  assert.strictEqual(w.document.querySelectorAll('.too-long').length, 0);
});

test('the Add Plays hint shows how many characters fit, and changes with the layout', () => {
  const w = load();
  const hint = () => w.document.getElementById('fitHint').textContent;
  setInput(w, 'gridCols', 1);
  const one = Number(hint().match(/about (\d+) characters/)[1]);
  setInput(w, 'gridCols', 3);
  const three = Number(hint().match(/about (\d+) characters/)[1]);
  assert.ok(one > three * 2, `1 column fits ${one}, 3 columns fits ${three}`);
  assert.ok(!/—/.test(hint()), 'no em dashes in UI text');
});

console.log(failed ? `\n${failed} test(s) failed` : '\nall tests passed');
process.exit(failed ? 1 : 0);
