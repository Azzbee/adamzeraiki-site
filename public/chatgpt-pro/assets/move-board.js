/*
 * MoveBoard: an original knight-led portfolio explorer.
 * No chess engine, external assets, animation loop or WebGL dependency.
 *
 * const board = MoveBoard.mount(element, { onVisit(square, moves, state) {},
 *   onOpenEntry(id) {} });
 * board.reset(); board.undo(); board.focus(); board.getState(); board.destroy();
 *
 * Revisited squares are allowed: this is exploration, not a scored tour puzzle.
 */
(function () {
  'use strict';

  const FILES = 'abcdefgh';
  const OFFSETS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const START = 'b1';
  const DEFAULT_BEACONS = {
    c3: { id: 'alfred', label: 'AI', title: 'Alfred' },
    d5: { id: 'ariadne', label: 'BIO', title: 'ARIADNE Bio' },
    f6: { id: 'paris-builds', label: 'IRL', title: 'Paris Builds' },
    e4: { id: 'teaching-style-spectra', label: 'LLM', title: 'Teaching-style spectra' }
  };
  const instances = new WeakMap();
  let sequence = 0;

  function point(square) {
    if (typeof square !== 'string' || !/^[a-h][1-8]$/.test(square)) return null;
    return [FILES.indexOf(square[0]), 8 - Number(square[1])];
  }
  function squareAt(x, y) { return FILES[x] + (8 - y); }
  function legalMoves(square) {
    const p = point(square);
    if (!p) return [];
    return OFFSETS.map(([dx, dy]) => [p[0] + dx, p[1] + dy])
      .filter(([x, y]) => x >= 0 && x < 8 && y >= 0 && y < 8)
      .map(([x, y]) => squareAt(x, y));
  }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function svgElement(tag, attributes) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes || {})) node.setAttribute(key, value);
    return node;
  }

  // Drawn for this portfolio: a clean horse profile, sculpted neck and plinth.
  // It is deliberately a shape, not a font glyph or a third-party chess icon.
  function knight() {
    const svg = svgElement('svg', { viewBox: '0 0 100 124', 'aria-hidden': 'true', focusable: 'false', class: 'mb-knight-art' });
    const profile = 'M25 98C27 85 31 77 40 67C48 58 50 50 47 43L34 51L25 62L12 57L9 48L26 30L32 11L43 23C57 21 68 30 72 45C77 62 74 82 66 98Z';
    svg.append(
      svgElement('ellipse', { cx: '51', cy: '113', rx: '37', ry: '8', class: 'mb-piece-shadow' }),
      svgElement('path', { d: profile, transform: 'translate(5 3)', class: 'mb-knight-side' }),
      svgElement('path', { d: profile, class: 'mb-knight-face' }),
      svgElement('path', { d: 'M45 28C57 28 65 37 67 49C70 64 66 80 59 91', class: 'mb-knight-carve' }),
      svgElement('path', { d: 'M31 36L35 32', class: 'mb-knight-eye' }),
      svgElement('path', { d: 'M13 52L21 55L28 48', class: 'mb-knight-nose' }),
      svgElement('path', { d: 'M25 94H68L74 102H19Z', class: 'mb-knight-side' }),
      svgElement('path', { d: 'M22 96H68L72 104H18Z', class: 'mb-knight-face' }),
      svgElement('path', { d: 'M18 104H74L79 113H13Z', class: 'mb-knight-side' }),
      svgElement('path', { d: 'M17 103H71L75 110H13Z', class: 'mb-knight-base' })
    );
    return svg;
  }

  function mount(host, options = {}) {
    if (!host || typeof host.replaceChildren !== 'function') throw new TypeError('MoveBoard.mount needs a DOM element.');
    instances.get(host)?.destroy();
    const uid = 'move-board-' + (++sequence);
    const beacons = Object.fromEntries(Object.entries(DEFAULT_BEACONS).map(([square, beacon]) => [square, { ...beacon, ...(options.beacons?.[square] || {}) }]));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const removers = [];
    const originalNodes = [...host.childNodes];
    const originalClass = host.className;
    let disposed = false, path = [START], focusSquare = START, arrivalTimer = 0, motionTimer = 0;
    const buttons = new Map();

    host.classList.add('move-board');
    const frame = element('div', 'mb-frame');
    const ranks = element('div', 'mb-ranks');
    ranks.setAttribute('aria-hidden', 'true');
    for (let rank = 8; rank > 0; rank--) ranks.append(element('span', '', String(rank)));
    const field = element('div', 'mb-field');
    const grid = element('div', 'mb-grid');
    grid.setAttribute('role', 'grid');
    grid.setAttribute('aria-label', 'Explore the portfolio with a knight');
    grid.setAttribute('aria-describedby', uid + '-instructions');
    grid.setAttribute('aria-rowcount', '8');
    grid.setAttribute('aria-colcount', '8');

    for (let row = 0; row < 8; row++) {
      const rowNode = element('div', 'mb-row');
      rowNode.setAttribute('role', 'row');
      rowNode.setAttribute('aria-rowindex', String(row + 1));
      for (let col = 0; col < 8; col++) {
        const square = squareAt(col, row);
        const cell = element('div', 'mb-cell' + ((row + col) % 2 ? ' mb-cell-dark' : ''));
        cell.setAttribute('role', 'gridcell');
        cell.setAttribute('aria-colindex', String(col + 1));
        const button = element('button', 'mb-square');
        button.type = 'button';
        button.dataset.square = square;
        button.tabIndex = square === START ? 0 : -1;
        const beacon = beacons[square];
        if (beacon) {
          button.dataset.project = beacon.id;
          const seal = element('span', 'mb-beacon', beacon.label);
          seal.setAttribute('aria-hidden', 'true');
          button.append(seal);
        }
        buttons.set(square, button);
        cell.append(button); rowNode.append(cell);
      }
      grid.append(rowNode);
    }
    const trail = svgElement('svg', { class: 'mb-trail', viewBox: '0 0 800 800', 'aria-hidden': 'true', focusable: 'false' });
    const trailLine = svgElement('path', { class: 'mb-trail-line', d: '' });
    const recentLine = svgElement('path', { class: 'mb-trail-recent', d: '' });
    trail.append(trailLine, recentLine);
    const piece = element('div', 'mb-piece');
    piece.setAttribute('aria-hidden', 'true');
    piece.append(knight());
    field.append(grid, trail, piece);
    const files = element('div', 'mb-files');
    files.setAttribute('aria-hidden', 'true');
    for (const file of FILES) files.append(element('span', '', file));
    frame.append(ranks, field, files);
    const instructions = element('p', 'mb-sr-only', 'Move the knight to a marked square. The knight moves two squares in one direction and one across. Arrow keys explore the board; Enter or Space moves. Landing on AI, BIO, IRL or LLM selects that project.');
    instructions.id = uid + '-instructions';
    const status = element('p', 'mb-sr-only');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    status.setAttribute('aria-atomic', 'true');
    host.replaceChildren(frame, instructions, status);

    function listen(target, type, callback, opts) {
      target.addEventListener(type, callback, opts);
      removers.push(() => target.removeEventListener(type, callback, opts));
    }
    function current() { return path[path.length - 1]; }
    function state() {
      return {
        square: current(), moves: path.length - 1, path: [...path],
        legalMoves: legalMoves(current()),
        visitedProjects: [...new Set(path.filter(square => beacons[square]).map(square => beacons[square].id))],
        canUndo: path.length > 1
      };
    }
    function setFocus(square, focus) {
      if (!buttons.has(square)) return;
      buttons.get(focusSquare).tabIndex = -1;
      focusSquare = square;
      const button = buttons.get(square);
      button.tabIndex = 0;
      if (focus) button.focus({ preventScroll: true });
    }
    function segment(from, to) {
      const [x, y] = point(from).map(v => v * 100 + 50);
      const [tx, ty] = point(to).map(v => v * 100 + 50);
      const middle = Math.abs(tx - x) > Math.abs(ty - y) ? [tx, y] : [x, ty];
      return 'M' + x + ' ' + y + 'L' + middle[0] + ' ' + middle[1] + 'L' + tx + ' ' + ty;
    }
    function clearTimers() {
      window.clearTimeout(arrivalTimer); window.clearTimeout(motionTimer);
      arrivalTimer = motionTimer = 0;
      piece.removeAttribute('data-moving');
    }
    function render(message, moved = false) {
      const square = current(), legal = legalMoves(square), visited = new Set(path.slice(0, -1));
      const [col, row] = point(square);
      host.dataset.square = square;
      host.dataset.moves = String(path.length - 1);
      piece.style.left = ((col + 0.5) * 12.5) + '%';
      piece.style.top = ((row + 0.7) * 12.5) + '%';
      piece.dataset.moving = String(moved && !reduced.matches);
      if (moved && !reduced.matches) motionTimer = window.setTimeout(() => { piece.removeAttribute('data-moving'); motionTimer = 0; }, 430);
      const segments = path.slice(1).map((to, i) => segment(path[i], to));
      trailLine.setAttribute('d', segments.slice(0, -1).join(''));
      recentLine.setAttribute('d', segments.slice(-1).join(''));
      for (const [name, button] of buttons) {
        const active = name === square;
        const canMove = legal.includes(name);
        const beacon = beacons[name];
        button.dataset.current = String(active);
        button.dataset.legal = String(canMove);
        button.dataset.visited = String(visited.has(name));
        button.setAttribute('aria-disabled', String(!canMove && !active));
        if (active) button.setAttribute('aria-current', 'location');
        else button.removeAttribute('aria-current');
        const labels = [name.toUpperCase()];
        if (active) labels.push('knight here');
        if (canMove) labels.push('legal move');
        if (beacon) labels.push(beacon.title + (active ? ', select project' : ', project destination'));
        if (visited.has(name)) labels.push('visited');
        button.setAttribute('aria-label', labels.join(', '));
      }
      status.textContent = message || 'Knight on ' + square.toUpperCase() + '. Choose a marked square.';
    }
    function notify() { if (typeof options.onVisit === 'function') options.onVisit(current(), path.length - 1, state()); }
    function openEntry(square) {
      const beacon = beacons[square];
      if (beacon && typeof options.onOpenEntry === 'function') options.onOpenEntry(beacon.id);
    }
    function move(square) {
      if (disposed || !buttons.has(square)) return false;
      if (square === current()) { openEntry(square); return false; }
      if (!legalMoves(current()).includes(square)) {
        status.textContent = 'From ' + current().toUpperCase() + ', choose ' + legalMoves(current()).map(s => s.toUpperCase()).join(', ') + '.';
        return false;
      }
      clearTimers();
      path.push(square);
      setFocus(square, false);
      const beacon = beacons[square];
      render('Knight moved to ' + square.toUpperCase() + (beacon ? '. ' + beacon.title + '.' : '. Choose another marked square.'), true);
      notify();
      if (beacon && typeof options.onOpenEntry === 'function') {
        if (reduced.matches) openEntry(square);
        else arrivalTimer = window.setTimeout(() => { arrivalTimer = 0; if (!disposed && current() === square) openEntry(square); }, 420);
      }
      return true;
    }
    function reset() {
      if (disposed) return;
      clearTimers(); path = [START]; setFocus(START, false);
      render('Knight returned to B1. Move to a marked square.'); notify();
    }
    function undo() {
      if (disposed || path.length === 1) return false;
      clearTimers(); path.pop(); setFocus(current(), false);
      render('Move undone. Knight on ' + current().toUpperCase() + '.', true); notify();
      return true;
    }
    function destroy() {
      if (disposed) return;
      disposed = true; clearTimers();
      removers.forEach(remove => remove());
      host.className = originalClass;
      delete host.dataset.square; delete host.dataset.moves;
      host.replaceChildren(...originalNodes);
      if (instances.get(host) === api) instances.delete(host);
    }

    listen(grid, 'click', event => {
      const button = event.target.closest?.('button[data-square]');
      if (button && grid.contains(button)) move(button.dataset.square);
    });
    listen(grid, 'focusin', event => {
      const square = event.target.dataset?.square;
      if (square) setFocus(square, false);
    });
    listen(grid, 'keydown', event => {
      const square = event.target.dataset?.square;
      if (!square || !buttons.has(square)) return;
      const [x, y] = point(square);
      const deltas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (deltas[event.key]) {
        event.preventDefault();
        const [dx, dy] = deltas[event.key];
        setFocus(squareAt(Math.max(0, Math.min(7, x + dx)), Math.max(0, Math.min(7, y + dy))), true);
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault(); setFocus(squareAt(event.key === 'Home' ? 0 : 7, y), true);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); move(square);
      }
    });
    listen(reduced, 'change', () => {
      if (reduced.matches) { piece.removeAttribute('data-moving'); window.clearTimeout(motionTimer); motionTimer = 0; }
    });
    const api = {
      reset, undo, destroy,
      focus() { if (!disposed) setFocus(current(), true); },
      getState: state
    };
    instances.set(host, api);
    render('Knight on B1. Move to a marked square to explore.');
    return api;
  }

  window.MoveBoard = Object.freeze({ mount, legalMoves });
}());
