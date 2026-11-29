import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

// Run with: node --test tests/move-board.test.mjs
// Execute the shipped controller with controlled DOM events and browser timers.
// This checks interaction behavior, not browser layout or assistive-technology output.
const source = readFileSync(new URL('../public/chatgpt-pro/assets/move-board.js', import.meta.url), 'utf8');
const plain = value => JSON.parse(JSON.stringify(value));

function eventTarget() {
  const listeners = new Map();
  return {
    addEventListener(type, callback) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(callback);
    },
    removeEventListener(type, callback) { listeners.get(type)?.delete(callback); },
    emit(type, event = {}) { for (const callback of [...(listeners.get(type) || [])]) callback(event); },
    listenerCount() { return [...listeners.values()].reduce((sum, callbacks) => sum + callbacks.size, 0); }
  };
}

function harness({ reducedMotion = false } = {}) {
  const nodes = [];
  let document;
  class Element {
    constructor(tag) {
      Object.assign(this, eventTarget());
      this.tagName = tag;
      this.childNodes = [];
      this.parentNode = null;
      this.dataset = {};
      this.style = {};
      this.attributes = new Map();
      this.className = '';
      this.tabIndex = -1;
      this.textContent = '';
      this.classList = {
        add: value => { this.className = [...new Set([...this.className.split(/\s+/).filter(Boolean), value])].join(' '); }
      };
      nodes.push(this);
    }
    append(...children) {
      for (const child of children) {
        if (child.parentNode) child.parentNode.childNodes = child.parentNode.childNodes.filter(node => node !== child);
        child.parentNode = this;
        this.childNodes.push(child);
      }
    }
    replaceChildren(...children) {
      for (const child of this.childNodes) child.parentNode = null;
      this.childNodes = [];
      this.append(...children);
    }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    getAttribute(name) { return this.attributes.get(name) ?? null; }
    removeAttribute(name) {
      this.attributes.delete(name);
      if (name.startsWith('data-')) delete this.dataset[name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())];
    }
    contains(node) { return this === node || this.childNodes.some(child => child.contains(node)); }
    closest(selector) {
      assert.equal(selector, 'button[data-square]', 'Extend the DOM sink if the controller needs a new selector.');
      return this.tagName === 'button' && this.dataset.square ? this : this.parentNode?.closest(selector) ?? null;
    }
    dispatch(type, detail = {}) {
      const event = { target: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...detail };
      for (let node = this; node; node = node.parentNode) node.emit(type, event);
      return event;
    }
    focus() { document.activeElement = this; this.dispatch('focusin'); }
  }

  document = {
    activeElement: null,
    createElement: tag => new Element(tag),
    createElementNS: (_, tag) => new Element(tag)
  };
  const media = { ...eventTarget(), matches: reducedMotion };
  let now = 0, nextTimer = 0;
  const timers = new Map();
  const window = {
    matchMedia: () => media,
    setTimeout(callback, delay = 0) { timers.set(++nextTimer, { callback, at: now + delay }); return nextTimer; },
    clearTimeout(id) { timers.delete(id); }
  };
  function advance(milliseconds) {
    const until = now + milliseconds;
    while (true) {
      const next = [...timers].filter(([, timer]) => timer.at <= until).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (!next) break;
      const [id, timer] = next;
      now = timer.at;
      timers.delete(id);
      timer.callback();
    }
    now = until;
  }
  function descendants(node, predicate) {
    return [...(predicate(node) ? [node] : []), ...node.childNodes.flatMap(child => descendants(child, predicate))];
  }

  new vm.Script(source, { filename: 'move-board.js' }).runInNewContext({ window, document }, { timeout: 1500 });
  const host = new Element('section');
  host.className = 'board-fixture';
  const original = new Element('p');
  original.textContent = 'Board fallback';
  host.append(original);
  const visits = [], opened = [];
  const callbacks = {
    onVisit(square, moves, state) { visits.push({ square, moves, state: plain(state) }); },
    onOpenEntry(id) { opened.push(id); }
  };
  const api = window.MoveBoard;
  const board = api.mount(host, callbacks);
  return {
    api, board, host, original, callbacks, document, media, visits, opened, advance,
    get buttons() { return descendants(host, node => node.tagName === 'button'); },
    square(name) { return this.buttons.find(button => button.dataset.square === name); },
    node(className) { return descendants(host, node => node.className.split(/\s+/).includes(className))[0]; },
    click(name, { child = false } = {}) {
      const button = this.square(name);
      assert.ok(button, `Missing square ${name}`);
      return (child ? button.childNodes[0] : button).dispatch('click');
    },
    key(key, name = document.activeElement?.dataset.square) { return this.square(name).dispatch('keydown', { key }); },
    get pendingTimers() { return timers.size; },
    get listenerCount() { return nodes.reduce((sum, node) => sum + node.listenerCount(), media.listenerCount()); }
  };
}

test('legal destinations cover corners, edges and interior squares without wrapping', () => {
  const h = harness();
  const cases = {
    a1: ['b3', 'c2'], h1: ['f2', 'g3'], a8: ['b6', 'c7'], h8: ['f7', 'g6'],
    a4: ['b2', 'b6', 'c3', 'c5'], d1: ['b2', 'c3', 'e3', 'f2'],
    d4: ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5']
  };
  for (const [square, expected] of Object.entries(cases)) assert.deepEqual(plain(h.api.legalMoves(square)).sort(), expected, square);
  for (const invalid of ['z9', 'a0', 'a9', 'A1', '', null, undefined, 42]) assert.deepEqual(plain(h.api.legalMoves(invalid)), []);

  let directedMoves = 0;
  for (const file of 'abcdefgh') for (let rank = 1; rank <= 8; rank++) {
    const square = file + rank, legal = h.api.legalMoves(square);
    assert.equal(new Set(legal).size, legal.length, `${square}: duplicate destination`);
    for (const destination of legal) {
      assert.match(destination, /^[a-h][1-8]$/);
      const displacement = [Math.abs(destination.charCodeAt(0) - file.charCodeAt(0)), Math.abs(Number(destination[1]) - rank)].sort();
      assert.deepEqual(displacement, [1, 2], `${square} → ${destination}: not a knight move`);
      assert.ok(h.api.legalMoves(destination).includes(square), `${square} → ${destination}: reverse move missing`);
      directedMoves++;
    }
  }
  assert.equal(directedMoves, 336);
  h.board.destroy();
});

test('mount exposes 64 named squares, one tab stop and the correct initial move choices', () => {
  const h = harness();
  assert.equal(h.buttons.length, 64);
  assert.equal(h.node('mb-grid').getAttribute('role'), 'grid');
  assert.equal(h.buttons.filter(button => button.tabIndex === 0).length, 1);
  assert.equal(h.square('b1').tabIndex, 0);
  assert.equal(h.square('b1').getAttribute('aria-current'), 'location');
  assert.deepEqual(h.buttons.filter(button => button.dataset.legal === 'true').map(button => button.dataset.square).sort(), ['a3', 'c3', 'd2']);
  for (const button of h.buttons) assert.ok(button.getAttribute('aria-label').startsWith(button.dataset.square.toUpperCase()));
  assert.match(h.square('c3').getAttribute('aria-label'), /legal move.*Alfred/);
  assert.equal(h.square('a8').getAttribute('aria-disabled'), 'true');
  assert.equal(h.visits.length, 0, 'Mount leaves initial readout rendering to its caller.');
  const initial = plain(h.board.getState());
  assert.deepEqual({ ...initial, legalMoves: initial.legalMoves.sort() }, { square: 'b1', moves: 0, path: ['b1'], legalMoves: ['a3', 'c3', 'd2'], visitedProjects: [], canUndo: false });
  assert.throws(() => h.api.mount(null), /DOM element/);
  h.board.destroy();
});

test('the intentional four-project path selects each real project after its landing', () => {
  const h = harness();
  const route = [
    ['c3', 'alfred'], ['d5', 'ariadne'], ['f6', 'paris-builds'], ['e4', 'teaching-style-spectra']
  ];
  for (const [index, [square, id]] of route.entries()) {
    assert.equal(h.square(square).dataset.legal, 'true');
    h.click(square, { child: true });
    assert.equal(h.board.getState().square, square);
    assert.equal(h.board.getState().moves, index + 1);
    assert.equal(h.visits.at(-1).square, square);
    assert.equal(h.opened.length, index, 'The callback waits for visual arrival.');
    h.advance(419);
    assert.equal(h.opened.length, index);
    h.advance(1);
    assert.equal(h.opened.at(-1), id);
    h.advance(10);
    assert.equal(h.pendingTimers, 0);
  }
  assert.deepEqual(h.opened, route.map(([, id]) => id));
  assert.deepEqual(plain(h.board.getState().path), ['b1', ...route.map(([square]) => square)]);
  assert.deepEqual(plain(h.board.getState().visitedProjects), route.map(([, id]) => id));
  h.board.destroy();
});

test('illegal selections leave state and callbacks unchanged and announce available moves', () => {
  const h = harness();
  const before = plain(h.board.getState());
  for (const square of ['a8', 'b2', 'c1', 'b1']) h.click(square);
  h.key('Enter', 'h8');
  assert.deepEqual(plain(h.board.getState()), before);
  assert.equal(h.visits.length, 0);
  assert.equal(h.opened.length, 0);
  assert.equal(h.pendingTimers, 0);
  const announcement = h.host.childNodes.find(node => node.getAttribute('role') === 'status').textContent;
  for (const legal of ['A3', 'C3', 'D2']) assert.ok(announcement.includes(legal));
  h.board.destroy();
});

test('undo and reset restore the path, project history and available moves', () => {
  const h = harness({ reducedMotion: true });
  assert.equal(h.board.undo(), false);
  for (const square of ['c3', 'd5', 'f6', 'e4']) h.click(square);
  assert.equal(h.board.undo(), true);
  assert.equal(h.board.getState().square, 'f6');
  assert.equal(h.board.getState().moves, 3);
  assert.deepEqual(plain(h.board.getState().visitedProjects), ['alfred', 'ariadne', 'paris-builds']);
  assert.equal(h.square('e4').dataset.legal, 'true');
  assert.equal(h.opened.length, 4, 'Undo does not reopen a prior project.');
  assert.equal(h.visits.at(-1).square, 'f6');
  h.board.reset();
  assert.deepEqual(plain(h.board.getState().path), ['b1']);
  assert.deepEqual(plain(h.board.getState().visitedProjects), []);
  assert.equal(h.board.getState().moves, 0);
  assert.equal(h.board.getState().canUndo, false);
  assert.equal(h.square('b1').tabIndex, 0);
  assert.equal(h.square('c3').dataset.legal, 'true');
  assert.equal(h.board.undo(), false);
  assert.equal(h.opened.length, 4);
  assert.equal(h.visits.at(-1).moves, 0);
  h.board.destroy();
});

test('revisiting squares is allowed and returned state cannot mutate the board', () => {
  const h = harness({ reducedMotion: true });
  for (const square of ['c3', 'b1', 'c3']) h.click(square);
  assert.equal(h.board.getState().moves, 3);
  assert.deepEqual(plain(h.board.getState().path), ['b1', 'c3', 'b1', 'c3']);
  assert.deepEqual(plain(h.board.getState().visitedProjects), ['alfred']);
  const snapshot = h.board.getState();
  snapshot.path.push('g8');
  snapshot.legalMoves.length = 0;
  snapshot.visitedProjects.push('invented');
  snapshot.square = 'g8';
  assert.equal(h.board.getState().square, 'c3');
  assert.equal(h.board.getState().path.length, 4);
  assert.ok(h.board.getState().legalMoves.length > 0);
  assert.deepEqual(plain(h.board.getState().visitedProjects), ['alfred']);
  h.click('c3');
  assert.equal(h.opened.length, 3, 'The current project can be selected again without another move.');
  assert.equal(h.board.getState().moves, 3);
  h.board.destroy();
});

test('keyboard navigation uses one tab stop, stays in bounds and moves only on activation', () => {
  const h = harness({ reducedMotion: true });
  h.board.focus();
  assert.equal(h.document.activeElement, h.square('b1'));
  for (const key of ['ArrowUp', 'ArrowRight', 'ArrowUp']) assert.equal(h.key(key).defaultPrevented, true);
  assert.equal(h.document.activeElement, h.square('c3'));
  assert.equal(h.board.getState().moves, 0, 'Arrow navigation does not move the knight.');
  assert.equal(h.key('Enter').defaultPrevented, true);
  assert.equal(h.board.getState().square, 'c3');
  for (const key of ['ArrowUp', 'ArrowRight', 'ArrowUp']) h.key(key);
  assert.equal(h.document.activeElement, h.square('d5'));
  assert.equal(h.key(' ').defaultPrevented, true);
  assert.equal(h.board.getState().square, 'd5');
  h.key('Home');
  assert.equal(h.document.activeElement, h.square('a5'));
  h.key('ArrowLeft');
  assert.equal(h.document.activeElement, h.square('a5'));
  h.key('End');
  assert.equal(h.document.activeElement, h.square('h5'));
  h.key('ArrowRight');
  assert.equal(h.document.activeElement, h.square('h5'));
  for (let i = 0; i < 10; i++) h.key('ArrowUp');
  assert.equal(h.document.activeElement, h.square('h8'));
  for (let i = 0; i < 10; i++) h.key('ArrowDown');
  assert.equal(h.document.activeElement, h.square('h1'));
  assert.equal(h.key('Tab').defaultPrevented, false, 'Tab retains its native behavior.');
  assert.equal(h.buttons.filter(button => button.tabIndex === 0).length, 1);
  h.board.focus();
  assert.equal(h.document.activeElement, h.square('d5'));
  assert.equal(h.board.getState().moves, 2);
  h.board.destroy();
});

test('reduced motion selects projects synchronously without animation timers', () => {
  const h = harness({ reducedMotion: true });
  h.click('c3');
  assert.deepEqual(h.opened, ['alfred']);
  assert.equal(h.pendingTimers, 0);
  assert.notEqual(h.node('mb-piece').dataset.moving, 'true');
  h.board.undo();
  assert.equal(h.pendingTimers, 0);
  h.board.destroy();
});

test('a changed motion preference ends the moving state and governs subsequent moves', () => {
  const h = harness();
  h.click('c3');
  assert.equal(h.node('mb-piece').dataset.moving, 'true');
  h.media.matches = true;
  h.media.emit('change');
  assert.notEqual(h.node('mb-piece').dataset.moving, 'true');
  h.advance(500);
  assert.deepEqual(h.opened, ['alfred']);
  assert.equal(h.pendingTimers, 0);
  h.click('d5');
  assert.deepEqual(h.opened, ['alfred', 'ariadne']);
  assert.equal(h.pendingTimers, 0);
  h.media.matches = false;
  h.media.emit('change');
  h.click('f6');
  assert.equal(h.node('mb-piece').dataset.moving, 'true');
  assert.equal(h.opened.length, 2);
  h.advance(500);
  assert.equal(h.opened.at(-1), 'paris-builds');
  assert.equal(h.pendingTimers, 0);
  h.board.destroy();
});

for (const action of ['move away', 'undo', 'reset', 'destroy']) {
  test(`${action} cancels a pending project arrival`, () => {
    const h = harness();
    h.click('c3');
    h.advance(100);
    if (action === 'move away') h.click('b1');
    else h.board[action]();
    h.advance(1000);
    assert.deepEqual(h.opened, []);
    assert.equal(h.pendingTimers, 0);
    if (action !== 'destroy') assert.equal(h.board.getState().square, 'b1');
    h.board.destroy();
  });
}

test('destroy removes listeners and timers, restores the host and makes old controls inert', () => {
  const h = harness();
  h.click('c3');
  const oldSquare = h.square('d5');
  const lastState = plain(h.board.getState());
  assert.ok(h.listenerCount > 0);
  h.board.destroy();
  h.board.destroy();
  assert.equal(h.listenerCount, 0);
  assert.equal(h.pendingTimers, 0);
  assert.equal(h.host.className, 'board-fixture');
  assert.deepEqual(h.host.childNodes, [h.original]);
  oldSquare.dispatch('click');
  oldSquare.dispatch('keydown', { key: 'Enter' });
  h.media.emit('change');
  h.board.reset();
  assert.equal(h.board.undo(), false);
  h.board.focus();
  h.advance(1000);
  assert.deepEqual(plain(h.board.getState()), lastState);
  assert.deepEqual(h.opened, []);
  assert.equal(h.listenerCount, 0);
});

test('remount cleans the previous instance without allowing it to destroy the new board', () => {
  const h = harness();
  h.click('c3');
  const oldBoard = h.board;
  const newBoard = h.api.mount(h.host, h.callbacks);
  assert.equal(h.buttons.length, 64);
  assert.equal(newBoard.getState().square, 'b1');
  assert.equal(h.pendingTimers, 0);
  oldBoard.destroy();
  oldBoard.reset();
  assert.equal(h.buttons.length, 64);
  h.click('c3');
  h.advance(500);
  assert.equal(newBoard.getState().square, 'c3');
  assert.deepEqual(h.opened, ['alfred'], 'Only the mounted instance delivers its arrival callback.');
  newBoard.destroy();
  assert.equal(h.listenerCount, 0);
  assert.deepEqual(h.host.childNodes, [h.original]);
});
