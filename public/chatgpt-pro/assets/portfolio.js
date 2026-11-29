/* The board is an optional way into the same four directly accessible projects. */
(() => {
  'use strict';
  const root = document.querySelector('#move-board');
  if (!root || !window.MoveBoard) return;
  const projects = {
    alfred: {square: 'c3', title: 'Alfred', category: 'AI systems', summary: 'A multilingual assistant with policy and approval gates.'},
    ariadne: {square: 'd5', title: 'ARIADNE Bio', category: 'Research software', summary: 'A biomedical knowledge graph and evidence workbench.'},
    'paris-builds': {square: 'f6', title: 'Paris Builds', category: 'Community', summary: 'Unaite’s 36-hour AI and robotics hackathon.'},
    'teaching-style-spectra': {square: 'e4', title: 'How models teach', category: 'Preprint', summary: 'Research on teaching styles across 13 language models.'}
  };
  const squareToId = Object.fromEntries(Object.entries(projects).map(([id, project]) => [project.square, id]));
  const title = document.querySelector('#project-title');
  const summary = document.querySelector('#project-summary');
  const category = document.querySelector('#project-category');
  const squareLabel = document.querySelector('#project-square');
  const openLink = document.querySelector('#project-open');
  const undo = document.querySelector('#board-undo');
  const reset = document.querySelector('#board-reset');
  const status = document.querySelector('#board-status');
  const helper = document.querySelector('#board-help');
  const coordinate = document.querySelector('#board-coordinate');
  const preview = document.querySelector('#project-preview');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let activeId = 'alfred';
  let transition = null;
  function showProject(id, activate = false) {
    const project = projects[id];
    if (!project) return;
    const changed = activeId !== id || activate;
    activeId = id;
    title.textContent = project.title;
    title.dataset.long = String(project.title.length > 11);
    summary.textContent = project.summary;
    category.textContent = project.category;
    squareLabel.textContent = project.square;
    openLink.href = `./minimal/?entry=${id}`;
    openLink.dataset.openEntry = id;
    openLink.setAttribute('aria-label', `Explore ${project.title}`);
    document.querySelectorAll('[data-project]').forEach(link => link.classList.toggle('is-current', link.dataset.project === id));
    if (changed && !reducedMotion.matches && typeof preview.animate === 'function') {
      transition?.cancel();
      transition = preview.animate([{opacity: .25, transform: 'translateY(7px)'}, {opacity: 1, transform: 'translateY(0)'}], {duration: 220, easing: 'ease-out'});
    }
  }
  function onVisit(square, moves, state) {
    coordinate.textContent = square;
    undo.disabled = !state.canUndo;
    const id = squareToId[square];
    if (id) showProject(id, true);
    else if (moves === 0) showProject('alfred');
    const discovery = id ? ` ${projects[id].title} is selected.` : '';
    status.textContent = `Knight on ${square}. ${moves} ${moves === 1 ? 'move' : 'moves'}.${discovery} Choose a marked square to continue.`;
    helper.textContent = id ? `${projects[id].title} selected. Keep exploring.` : moves ? 'A knight moves two squares, then one.' : 'Choose a marked square.';
  }
  const board = window.MoveBoard.mount(root, {onVisit, onOpenEntry: showProject});
  const undoMove = () => board.undo();
  const resetBoard = () => board.reset();
  undo.addEventListener('click', undoMove);
  reset.addEventListener('click', resetBoard);
  showProject('alfred');
  window.addEventListener('pagehide', event => {
    if (event.persisted) return;
    transition?.cancel();
    board.destroy();
    undo.removeEventListener('click', undoMove);
    reset.removeEventListener('click', resetBoard);
  });
})();
