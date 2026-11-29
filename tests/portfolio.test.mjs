import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import vm from 'node:vm';

// Run with: node --test tests/portfolio.test.mjs
// These checks inspect the shipped files and execute the actual Canvas renderer.
// The drawing stub does not establish browser layout, GPU quality or accessibility.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicRoot = resolve(root, 'public');
const pages = [
  resolve(publicRoot, 'chatgpt-pro/index.html'),
  resolve(publicRoot, 'chatgpt-pro/minimal/index.html'),
];
const origin = 'https://portfolio.test';
const archivePath = resolve(publicRoot, 'chatgpt-pro/assets/archive.js');
const source = file => readFileSync(file, 'utf8');
const label = file => relative(root, file);
const pageURL = file => new URL('/' + relative(publicRoot, file).split(sep).join('/'), origin);
const evidenceLinks = new Set([
  'https://github.com/Azzbee',
  'https://github.com/Azzbee/Builddddd',
  'https://github.com/Azzbee/noura-safe-city-walks',
  'https://github.com/Azzbee/noura-backend',
  'https://github.com/Azzbee/ariadne-bio',
  'https://github.com/Azzbee/f1-statistical-analysis',
  'https://github.com/Azzbee/adamzeraiki-site',
  'https://www.linkedin.com/in/adam-zeraiki',
  'https://linkedin.com/in/adam-zeraiki',
  'mailto:adamzeraiki@gmail.com',
]);

function decode(text = '') {
  return text.replace(/&(?:#(x[0-9a-f]+|[0-9]+)|(amp|quot|apos|lt|gt|nbsp|mdash));/gi,
    (_, numeric, name) => numeric
      ? String.fromCodePoint(numeric[0].toLowerCase() === 'x' ? parseInt(numeric.slice(1), 16) : Number(numeric))
      : ({ amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', mdash: '\u2014' })[name.toLowerCase()]);
}

// Ignore comments and raw script/style bodies when inspecting document IDs.
// In particular, HTML strings inside application code must not become DOM nodes.
function parseHTML(html) {
  const nodes = [], scripts = [], styles = [];
  const token = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:[^"'<>]|"[^"]*"|'[^']*')*)>/g;
  let match;
  while ((match = token.exec(html))) {
    if (!match[2] || match[1]) continue;
    const tag = match[2].toLowerCase(), attrs = {};
    const attr = /([^\s=\/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let pair;
    while ((pair = attr.exec(match[3]))) attrs[pair[1].toLowerCase()] = decode(pair[2] ?? pair[3] ?? pair[4] ?? '');
    const node = { tag, attrs, offset: match.index };
    nodes.push(node);
    if (tag === 'script' || tag === 'style') {
      const close = new RegExp('</' + tag + '\\s*>', 'gi');
      close.lastIndex = token.lastIndex;
      const end = close.exec(html);
      assert.ok(end, `Unclosed ${tag} element`);
      node.code = html.slice(token.lastIndex, end.index);
      (tag === 'script' ? scripts : styles).push(node);
      token.lastIndex = close.lastIndex;
    }
  }
  return { nodes, scripts, styles };
}

function resolveLocal(ref, from) {
  const url = new URL(ref, pageURL(from));
  assert.equal(url.origin, origin, `External runtime request in ${label(from)}: ${ref}`);
  let file = resolve(publicRoot, '.' + decodeURIComponent(url.pathname));
  assert.ok(file === publicRoot || file.startsWith(publicRoot + sep), `Path leaves public/: ${ref}`);
  if (existsSync(file) && statSync(file).isDirectory()) file = resolve(file, 'index.html');
  assert.ok(existsSync(file) && statSync(file).isFile(), `Missing target from ${label(from)}: ${ref}`);
  return { file, hash: decodeURIComponent(url.hash.slice(1)) };
}

function importsIn(code) {
  // Static import/export-from and literal dynamic import. This detects dependency
  // closure without evaluating browser modules or relying on a package manager.
  const imports = [];
  const re = /\b(?:import|export)\s+(?:[\w*$\s{},]+?\s+from\s*)?["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)/g;
  for (const match of code.matchAll(re)) imports.push(match[1] || match[2]);
  return imports;
}

function allowedLink(href, context) {
  assert.equal(typeof href, 'string', `${context}: link must be a string`);
  const normalized = href.replace(/\/$/, '');
  assert.ok(evidenceLinks.has(normalized), `${context}: link has no entry in the reviewed source list: ${href}`);
  assert.ok(!/REPLACE_|YOUR_|example\.(?:com|org)|javascript:|^data:/i.test(href), `${context}: unsafe or placeholder link`);
}

function archive() {
  assert.ok(existsSync(archivePath), 'Shared archive asset is missing');
  const context = vm.createContext({ window: {} });
  new vm.Script(source(archivePath), { filename: label(archivePath) }).runInContext(context, { timeout: 1500 });
  assert.ok(Array.isArray(context.window.ATLAS_ARCHIVE), 'archive.js must expose window.ATLAS_ARCHIVE');
  return context.window.ATLAS_ARCHIVE;
}

for (const page of pages) {
  test(`${label(page)}: JavaScript and structured script blocks parse`, () => {
    for (const [index, script] of parseHTML(source(page)).scripts.entries()) {
      const type = script.attrs.type || 'text/javascript';
      const file = script.attrs.src ? resolveLocal(script.attrs.src, page).file : page;
      const code = script.attrs.src ? source(file) : script.code;
      if (type === 'importmap' || type === 'application/ld+json') {
        assert.doesNotThrow(() => JSON.parse(code), `Malformed ${type}`);
      } else if (type === 'module') {
        const result = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: code, encoding: 'utf8' });
        assert.equal(result.status, 0, `${label(page)} module ${index}: ${result.stderr}`);
      } else if (/^(?:text|application)\/javascript$/.test(type)) {
        assert.doesNotThrow(() => new vm.Script(code, { filename: `${label(file)}:script-${index}` }));
      }
    }
  });

  test(`${label(page)}: runtime assets and module dependencies are complete and same-origin`, () => {
    const html = parseHTML(source(page));
    const importMap = Object.assign({}, ...html.scripts.filter(s => s.attrs.type === 'importmap').map(s => JSON.parse(s.code).imports));
    const visited = new Set();
    function inspectJS(code, file) {
      for (const specifier of importsIn(code)) {
        const mapped = importMap[specifier];
        assert.ok(mapped || /^(?:[./]|https?:|\/\/)/.test(specifier), `Unmapped module: ${specifier}`);
        const next = resolveLocal(mapped || specifier, mapped ? page : file).file;
        if (!visited.has(next)) { visited.add(next); inspectJS(source(next), next); }
      }
    }
    for (const node of html.nodes) {
      if (node.attrs.src && !node.attrs.src.startsWith('data:')) {
        const file = resolveLocal(node.attrs.src, page).file;
        if (node.tag === 'script') { visited.add(file); inspectJS(source(file), file); }
      }
      if (node.tag === 'link' && /^(?:stylesheet|preload|modulepreload)$/.test(node.attrs.rel || '')) {
        resolveLocal(node.attrs.href, page);
      }
    }
    for (const script of html.scripts) if (!script.attrs.src && script.attrs.type !== 'importmap') inspectJS(script.code, page);
    for (const mapped of Object.values(importMap)) resolveLocal(mapped, page);
    for (const style of html.styles) {
      for (const match of style.code.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*))\s*\)/g)) {
        const ref = (match[1] ?? match[2] ?? match[3]).trim();
        if (!ref.startsWith('data:')) resolveLocal(ref, page);
      }
    }
  });

  test(`${label(page)}: IDs, ARIA references and links have destinations`, () => {
    const parsed = parseHTML(source(page)), ids = new Set();
    for (const node of parsed.nodes) {
      if ('id' in node.attrs) {
        assert.ok(node.attrs.id, 'Empty document ID');
        assert.ok(!ids.has(node.attrs.id), `Duplicate ID: ${node.attrs.id}`);
        ids.add(node.attrs.id);
      }
    }
    for (const node of parsed.nodes) {
      for (const name of ['aria-controls', 'aria-labelledby', 'aria-describedby', 'for']) {
        if (node.attrs[name]) for (const id of node.attrs[name].split(/\s+/)) assert.ok(ids.has(id), `${name} points to missing ID ${id}`);
      }
      if (node.tag !== 'a' || !node.attrs.href) continue;
      const href = node.attrs.href;
      if (/^(?:https?:|mailto:|tel:|javascript:|data:|\/\/)/i.test(href)) {
        allowedLink(href, `${label(page)} anchor`);
        if (node.attrs.target === '_blank') assert.match(node.attrs.rel || '', /\bnoopener\b/, 'New-tab link must isolate the opener');
      } else {
        const target = resolveLocal(href, page);
        if (target.hash) {
          const targetIds = target.file === page ? ids : new Set(parseHTML(source(target.file)).nodes.map(n => n.attrs.id));
          assert.ok(targetIds.has(target.hash), `Missing fragment destination: ${href}`);
        }
      }
    }
  });

  test(`${label(page)}: both portfolio variants and their navigation remain reachable`, () => {
    const nodes = parseHTML(source(page)).nodes;
    assert.ok(nodes.some(n => n.tag === 'nav' && (n.attrs['aria-label'] || n.attrs['aria-labelledby'])), 'No named navigation landmark');
    const other = pages.find(p => p !== page);
    const localLinks = nodes.filter(n => n.tag === 'a' && n.attrs.href && !/^(?:[a-z]+:|\/\/)/i.test(n.attrs.href));
    assert.ok(localLinks.some(n => resolveLocal(n.attrs.href, page).file === other), 'The other portfolio variant has no direct link');
    assert.ok(nodes.some(n => n.tag === 'a' && n.attrs.href?.startsWith('#')), 'No keyboard skip/in-page navigation');
  });

  test(`${label(page)}: public copy excludes phone numbers, em dashes and unqualified safety claims`, () => {
    const text = decode(source(page).replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' '));
    assert.ok(!text.includes('\u2014'), 'Public copy contains an em dash');
    assert.ok(!/\+\d{1,3}[ .()-]*(?:\d[ .()-]*){8,13}|\b0[1-9](?:[ .-]?\d{2}){4}\b/.test(text), 'Public copy appears to contain a phone number');
    assert.ok(!/the safest (?:walking )?(?:route|path)/i.test(text), 'Absolute routing safety claim was reintroduced');
    assert.ok(!/\b(?:an |current )?entry for the (?:Arc )?Virtual Cell Challenge/i.test(text), 'Challenge submission claim lacks submission evidence');
  });
}

test('shared archive entries are usable, unique, accurately scoped and link only to reviewed sources', () => {
  const entries = archive(), ids = new Set(), groups = new Set();
  assert.ok(entries.length > 0, 'Archive is empty');
  for (const entry of entries) {
    assert.match(entry.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Archive IDs must be stable URL-safe keys');
    assert.ok(!ids.has(entry.id), `Duplicate archive ID: ${entry.id}`); ids.add(entry.id);
    groups.add(entry.group);
    for (const field of ['title', 'group', 'eyebrow', 'summary']) assert.ok(typeof entry[field] === 'string' && entry[field].trim(), `${entry.id}: missing ${field}`);
    for (const field of ['body', 'tags']) assert.ok(Array.isArray(entry[field]) && entry[field].length && entry[field].every(s => typeof s === 'string' && s.trim()), `${entry.id}: invalid ${field}`);
    const text = [entry.title, entry.eyebrow, entry.summary, ...entry.body, ...entry.tags].join(' ');
    assert.ok(!text.includes('\u2014'), `${entry.id}: em dash in public copy`);
    assert.ok(!/\+\d{1,3}[ .()-]*(?:\d[ .()-]*){8,13}|\b0[1-9](?:[ .-]?\d{2}){4}\b/.test(text), `${entry.id}: possible private phone number`);
    assert.ok(!/\b(?:an |current )?entry for the (?:Arc )?Virtual Cell Challenge/i.test(text), `${entry.id}: unverified challenge entry`);
    assert.ok(!/the safest (?:walking )?(?:route|path)/i.test(text), `${entry.id}: absolute routing safety claim`);
    if (entry.link) {
      assert.ok(entry.link.label?.trim(), `${entry.id}: missing link label`);
      allowedLink(entry.link.href, entry.id);
    }
  }
  for (const group of ['Built', 'Research', 'Events', 'Contact']) assert.ok(groups.has(group), `Archive has lost its ${group} content`);
  for (const page of pages) {
    const scripts = parseHTML(source(page)).scripts;
    assert.ok(scripts.some(s => s.attrs.src && resolveLocal(s.attrs.src, page).file === archivePath), `${label(page)} does not load the shared archive`);
  }
});

function eventTarget() {
  const listeners = new Map();
  return {
    addEventListener(name, callback) { if (!listeners.has(name)) listeners.set(name, new Set()); listeners.get(name).add(callback); },
    removeEventListener(name, callback) { listeners.get(name)?.delete(callback); },
    dispatchEvent(event) { for (const callback of listeners.get(event.type) || []) callback(event); },
  };
}

function rendererHarness({ width, height, reduced }) {
  let now = 1000, frameID = 0, arcs = [];
  const pending = new Map(), captured = new Set();
  function numbers(values) { assert.ok(values.every(Number.isFinite), 'Renderer emitted non-finite coordinates'); }
  const context2d = {
    setTransform(...values) { numbers(values); },
    clearRect(...values) { numbers(values); arcs = []; },
    beginPath() {}, fill() {},
    moveTo(...values) { numbers(values); },
    arc(...values) { numbers(values); assert.ok(values[2] > 0, 'Nonpositive point radius'); arcs.push(values.slice(0, 3)); },
    fillRect(...values) { numbers(values); },
    createRadialGradient(...values) { numbers(values); return { addColorStop(offset) { assert.ok(offset >= 0 && offset <= 1); } }; },
  };
  const canvas = Object.assign(eventTarget(), {
    style: {}, getContext: kind => kind === '2d' ? context2d : null,
    setPointerCapture: id => captured.add(id), hasPointerCapture: id => captured.has(id), releasePointerCapture: id => captured.delete(id),
  });
  const stage = { getBoundingClientRect: () => ({ width, height, top: 0, left: 0 }) };
  const media = Object.assign(eventTarget(), { matches: reduced });
  const document = Object.assign(eventTarget(), {
    hidden: false, documentElement: { classList: { add() {} } },
    getElementById: id => ({ 'object-canvas': canvas, 'object-stage': stage })[id],
  });
  const window = Object.assign(eventTarget(), { devicePixelRatio: 3, matchMedia: () => media });
  class Observer { constructor(callback) { this.callback = callback; } observe() {} disconnect() {} }
  const context = vm.createContext({
    window, document, performance: { now: () => now },
    requestAnimationFrame: callback => { const id = ++frameID; pending.set(id, callback); return id; },
    cancelAnimationFrame: id => pending.delete(id),
    ResizeObserver: Observer, IntersectionObserver: Observer,
    Event: class Event { constructor(type) { this.type = type; } },
  });
  const script = parseHTML(source(pages[1])).scripts.find(s => /window\.minimalArt\s*=/.test(s.code || ''));
  assert.ok(script, 'Could not locate the shipped minimal renderer');
  new vm.Script(script.code, { filename: 'minimal-renderer' }).runInContext(context, { timeout: 3000 });
  return {
    art: window.minimalArt, canvas, document, media, pending, captured,
    points: () => arcs.map(p => [...p]),
    frame() { now += 16; const callbacks = [...pending.values()]; pending.clear(); callbacks.forEach(fn => fn(now)); },
  };
}

for (const dimensions of [{ width: 390, height: 560 }, { width: 1440, height: 780 }]) {
  test(`minimal renderer: finite, distinct, static sculptures at ${dimensions.width}px with reduced motion`, () => {
    const h = rendererHarness({ ...dimensions, reduced: true });
    assert.ok(h.art, 'Renderer did not initialize');
    assert.equal(h.pending.size, 0, 'Reduced motion must not schedule an idle animation');
    const snapshots = new Set();
    for (const mode of ['build', 'research', 'run', 'play']) {
      h.art.setMode(mode);
      const points = h.points();
      assert.ok(points.length > 500, `${mode}: sculpture has no substantive geometry`);
      assert.ok(points.every(([x, y]) => x > -dimensions.width && x < dimensions.width * 2 && y > -dimensions.height && y < dimensions.height * 2), `${mode}: projection diverged outside the stage`);
      const snapshot = JSON.stringify(points);
      snapshots.add(snapshot);
      h.art.burst();
      assert.equal(JSON.stringify(h.points()), snapshot, 'Burst must remain static when motion is reduced');
      assert.equal(h.pending.size, 0, 'Mode changes must not start idle motion');
    }
    assert.equal(snapshots.size, 4, 'Modes no longer produce four distinct sculptures');
    h.art.setMode('not-a-mode');
    assert.equal(h.art.mode, 'play', 'Unknown mode corrupts the selection');
    assert.ok(h.canvas.width <= dimensions.width * 1.75, 'Canvas pixel density exceeds the documented cap');
    h.art.dispose();
    assert.equal(h.pending.size, 0);
  });
}

test('minimal renderer pauses on hidden pages, system motion changes and disposal; vertical touch stays scrollable', () => {
  const h = rendererHarness({ width: 390, height: 560, reduced: false });
  assert.equal(h.pending.size, 1, 'Visible animation should have exactly one pending frame');
  h.frame();
  assert.equal(h.pending.size, 1, 'Animation frame scheduling duplicates work');
  h.document.hidden = true; h.document.dispatchEvent({ type: 'visibilitychange' });
  assert.equal(h.pending.size, 0, 'Hidden page continues animating');
  h.document.hidden = false; h.document.dispatchEvent({ type: 'visibilitychange' });
  assert.equal(h.pending.size, 1, 'Visible page fails to resume');
  h.media.matches = true; h.media.dispatchEvent({ type: 'change' });
  assert.equal(h.pending.size, 0, 'New system reduced-motion preference is ignored');
  assert.equal(h.art.motion, false);
  const point = { isPrimary: true, pointerType: 'touch', pointerId: 7, clientX: 100, clientY: 100 };
  h.canvas.dispatchEvent({ ...point, type: 'pointerdown' });
  h.canvas.dispatchEvent({ ...point, type: 'pointermove', clientX: 104, clientY: 240 });
  assert.equal(h.captured.size, 0, 'Vertical touch gesture is captured instead of remaining a scroll');
  h.canvas.dispatchEvent({ ...point, type: 'pointerup' });
  h.canvas.dispatchEvent({ ...point, type: 'pointerdown' });
  h.canvas.dispatchEvent({ ...point, type: 'pointermove', clientX: 210, clientY: 104 });
  assert.equal(h.captured.size, 1, 'Horizontal orbit gesture never captures its pointer');
  h.canvas.dispatchEvent({ ...point, type: 'pointercancel' });
  assert.equal(h.captured.size, 0, 'Cancelled pointer capture leaks');
  h.art.dispose();
  h.document.dispatchEvent({ type: 'visibilitychange' });
  assert.equal(h.pending.size, 0, 'Disposed renderer restarts');
});
