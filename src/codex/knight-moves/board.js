const files = 'abcdefgh';
const offsets = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const puzzles = [
  { start: 'b1', end: 'g8' },
  { start: 'g2', end: 'b7' },
  { start: 'a8', end: 'h1' },
];

function parse(square) {
  return [files.indexOf(square[0]), 8 - Number(square[1])];
}

function notation(x, y) {
  return files[x] + (8 - y);
}

function moves(square) {
  const [x, y] = parse(square);
  return offsets
    .map(([dx, dy]) => [x + dx, y + dy])
    .filter(([file, rank]) => file >= 0 && file < 8 && rank >= 0 && rank < 8)
    .map(([file, rank]) => notation(file, rank));
}

function shortestRoute(start, end) {
  const queue = [[start]];
  const seen = new Set([start]);
  for (const path of queue) {
    const last = path[path.length - 1];
    if (last === end) return path;
    for (const square of moves(last)) {
      if (seen.has(square)) continue;
      seen.add(square);
      queue.push([...path, square]);
    }
  }
  return [];
}

function moveCount(count) {
  return count + (count === 1 ? ' move' : ' moves');
}

const root = document.querySelector('[data-knight-game]');
const board = root.querySelector('.board');
const canvas = root.querySelector('[data-trail]');
const ctx = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const squares = new Map([...board.querySelectorAll('[data-square]')].map(button => [button.dataset.square, button]));
const status = root.querySelector('[data-game-status]');
const undo = root.querySelector('[data-undo]');
const hintButton = root.querySelector('[data-hint]');
const rankMark = new Path2D('M10 55v-8c9-4 16-10 19-18l-7 3-7 6-9-3-3-7 10-12 3-6 1-8 10 6 7-1 7-6 3 8c13 4 18 15 17 28l-2 18z');
const knightBase = new Path2D('M8 57h53l2 6H6z');

let puzzleIndex = 0;
let puzzle = puzzles[0];
let path = [puzzle.start];
let best = 0;
let hint = null;
let focus = puzzle.start;
let travel = null;
let frame = 0;
let size = 1;

function current() {
  return path[path.length - 1];
}

function focusable(square, shift = false) {
  squares.get(focus).tabIndex = -1;
  focus = square;
  const button = squares.get(focus);
  button.tabIndex = 0;
  if (shift) button.focus({ preventScroll: true });
}

function center(square) {
  const [x, y] = parse(square);
  return [(x + .5) * size / 8, (y + .5) * size / 8];
}

function draw(now = performance.now()) {
  if (!ctx) return;

  ctx.clearRect(0, 0, size, size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let index = 1; index < path.length; index++) {
    const [x, y] = center(path[index - 1]);
    const [endX, endY] = center(path[index]);
    const bend = Math.abs(endX - x) > Math.abs(endY - y) ? [endX, y] : [x, endY];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(...bend);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = '#1b2c9c8f';
    ctx.lineWidth = Math.max(3.7, size * .012);
    ctx.stroke();
    ctx.strokeStyle = '#fff1a1';
    ctx.lineWidth = Math.max(1.7, size * .0061);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y, Math.max(2.4, size * .0085), 0, Math.PI * 2);
    ctx.fillStyle = '#27399f';
    ctx.fill();
  }

  let [x, y] = center(current());
  let lift = 0;
  if (travel) {
    const [fromX, fromY] = center(travel.from);
    const part = motion.matches ? 1 : Math.min(1, (now - travel.started) / 285);
    const eased = part * part * (3 - 2 * part);
    x = fromX + (x - fromX) * eased;
    y = fromY + (y - fromY) * eased;
    lift = Math.sin(Math.PI * part);
    if (part >= 1) travel = null;
  }

  const unit = size / 8 * (.74 + lift * .055) / 64;
  ctx.save();
  ctx.translate(x - 31 * unit, y - (33 + lift * 10) * unit);
  ctx.scale(unit, unit);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#e0e8ff';
  ctx.fillStyle = '#172362';
  ctx.stroke(rankMark);
  ctx.fill(rankMark);
  ctx.stroke(knightBase);
  ctx.fill(knightBase);
  ctx.fillStyle = '#f8eb9a';
  ctx.beginPath();
  ctx.arc(21.2, 20, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function animate(now) {
  frame = 0;
  draw(now);
  if (travel) frame = requestAnimationFrame(animate);
}

function show(message, from = null) {
  const square = current();
  const won = square === puzzle.end;
  const legal = won ? [] : moves(square);
  const count = path.length - 1;
  const visited = new Set(path.slice(0, -1));
  root.dataset.solved = String(won);
  for (const [id, button] of squares) {
    button.toggleAttribute('data-current', id === square);
    button.toggleAttribute('data-legal', legal.includes(id));
    button.toggleAttribute('data-target', id === puzzle.end);
    button.toggleAttribute('data-hint', id === hint);
    const labels = [id];
    if (id === square) labels.push('knight');
    if (id === puzzle.end) labels.push('target');
    if (legal.includes(id)) labels.push('legal move');
    if (id === hint) labels.push('suggested move');
    if (visited.has(id)) labels.push('visited');
    button.setAttribute('aria-label', labels.join(', '));
  }
  root.querySelector('[data-route]').textContent = puzzle.start + ' → ' + puzzle.end;
  root.querySelector('[data-best]').textContent = moveCount(best);
  root.querySelector('[data-move-count]').textContent = moveCount(count);
  undo.setAttribute('aria-disabled', String(count === 0));
  hintButton.setAttribute('aria-disabled', String(won));
  status.textContent = message;

  cancelAnimationFrame(frame);
  frame = 0;
  travel = from && ctx && !motion.matches ? { from, started: performance.now() } : null;
  if (travel) frame = requestAnimationFrame(animate);
  else draw();
}

function start() {
  puzzle = puzzles[puzzleIndex];
  path = [puzzle.start];
  hint = null;
  best = shortestRoute(puzzle.start, puzzle.end).length - 1;
  focusable(puzzle.start);
  show('Your knight is on ' + puzzle.start + '. Pick a marked square to move.');
}

board.addEventListener('focusin', event => {
  const square = event.target.dataset.square;
  if (square) focusable(square);
});
board.addEventListener('keydown', event => {
  const square = event.target.dataset.square;
  const deltas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const delta = deltas[event.key];
  if (!square || (!delta && event.key !== 'Home' && event.key !== 'End')) return;
  event.preventDefault();
  const [x, y] = parse(square);
  if (event.key === 'Home') focusable(notation(0, y), true);
  else if (event.key === 'End') focusable(notation(7, y), true);
  else {
    const [dx, dy] = delta;
    const nextX = Math.max(0, Math.min(7, x + dx));
    const nextY = Math.max(0, Math.min(7, y + dy));
    focusable(notation(nextX, nextY), true);
  }
});
board.addEventListener('click', event => {
  const square = event.target.closest('[data-square]')?.dataset.square;
  if (!square) return;
  const from = current();
  if (from === puzzle.end) {
    status.textContent = 'Puzzle solved. You can undo or try a new puzzle.';
    return;
  }
  if (!moves(from).includes(square)) {
    status.textContent = 'The knight can move to ' + moves(from).join(', ') + '.';
    return;
  }
  path.push(square);
  hint = null;
  const count = path.length - 1;
  let message = 'Knight on ' + square + '. Next target: ' + puzzle.end + '.';
  if (square === puzzle.end) {
    message = count === best
      ? 'Solved in ' + moveCount(count) + ', the shortest route.'
      : 'Solved in ' + moveCount(count) + '. The shortest route takes ' + moveCount(best) + '.';
  }
  show(message, from);
});

hintButton.addEventListener('click', () => {
  if (current() === puzzle.end) return;
  hint = shortestRoute(current(), puzzle.end)[1];
  show('Try ' + hint + '. It is on a shortest route to ' + puzzle.end + '.');
});
undo.addEventListener('click', () => {
  if (path.length === 1) return;
  const from = path.pop();
  hint = null;
  focusable(current());
  show('Move undone. Your knight is on ' + current() + '.', from);
});
root.querySelector('[data-reset]').addEventListener('click', start);
root.querySelector('[data-next]').addEventListener('click', () => {
  puzzleIndex = (puzzleIndex + 1) % puzzles.length;
  start();
});

if (ctx) {
  new ResizeObserver(() => {
    const pixelRatio = Math.min(2, devicePixelRatio || 1);
    size = canvas.clientWidth || 1;
    canvas.width = Math.max(1, Math.round(size * pixelRatio));
    canvas.height = canvas.width;
    ctx.setTransform(canvas.width / size, 0, 0, canvas.width / size, 0, 0);
    draw();
  }).observe(canvas.parentElement);
}
start();
