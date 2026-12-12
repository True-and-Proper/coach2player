// Loads ../wristband-builder.html into jsdom the way a browser would, except that the two CDN
// libraries are replaced: jsPDF comes from node_modules (same version as the page asks for) and
// SortableJS is a stub, because jsdom cannot drag.
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const HTML_PATH = path.join(__dirname, '..', 'wristband-builder.html');

function inlineScript(html) {
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('no inline <script> found');
  return m[1];
}

function load() {
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  const script = inlineScript(html);
  const page = html
    .replace(/<script src="[^"]*"><\/script>\s*/g, '')
    .replace(/<script>[\s\S]*?<\/script>/, '');
  // jsdom has no canvas; jsPDF only probes for one at load, so that message is noise.
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', e => { if (!/HTMLCanvasElement/.test(e.message)) console.error(e.message); });
  const dom = new JSDOM(page, { runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole });
  const w = dom.window;
  w.confirm = () => true;
  w.Sortable = { create: () => ({ destroy() {} }) };
  // Scripts added as elements run in the page's global scope, like the real page, so the app's
  // top-level `state` and functions can be reached with w.eval('state').
  const run = code => {
    const el = w.document.createElement('script');
    el.textContent = code;
    w.document.body.appendChild(el);
  };
  run(fs.readFileSync(require.resolve('jspdf/dist/jspdf.umd.min.js'), 'utf8'));
  run(script);
  return w;
}

module.exports = { load, inlineScript, HTML_PATH };
