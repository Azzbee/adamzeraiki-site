/* Progressive enhancement for the playable poster.
   Never moves the knight without the visitor pressing Play. */
(() => {
  'use strict';
  const board = document.querySelector('#move-board');
  const figure = document.querySelector('.board-figure');
  const title = document.querySelector('#project-title');
  const projectLink = document.querySelector('#project-open');
  const controls = document.querySelector('.board-bottom');
  if (!board || !figure || !title || !projectLink || !controls) return;

  const path = [
    {square: 'c3', name: 'Alfred'},
    {square: 'd5', name: 'ARIADNE Bio'},
    {square: 'f6', name: 'Paris Builds'},
    {square: 'e4', name: 'How models teach'}
  ];
  const strip = document.createElement('div');
  strip.className = 'guided-tour';
  strip.innerHTML = '<div class="guided-tour-copy"><strong>New to the board?</strong><span>Four knight moves, four pieces of work.</span></div><button class="guided-tour-action" type="button" aria-pressed="false">Play the route <span aria-hidden="true">↗</span></button>';
  const tourButton = strip.querySelector('button');
  controls.after(strip);

  const mobile = document.createElement('div');
  mobile.className = 'mobile-selection';
  mobile.innerHTML = '<span class="mobile-selection-label">Selected work</span><strong class="mobile-selection-title"></strong><a class="mobile-selection-link" href="#">Read project <span aria-hidden="true">↗</span></a>';
  strip.after(mobile);
  const mobileTitle = mobile.querySelector('.mobile-selection-title');
  const mobileLink = mobile.querySelector('a');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const steps = document.createElement('div');
  steps.className = 'tour-progress';
  steps.setAttribute('aria-hidden', 'true');
  path.forEach(({name}) => {
    const mark = document.createElement('span');
    mark.title = name;
    steps.append(mark);
  });
  strip.append(steps);

  let running = false;
  let index = 0;
  let timer = null;
  let completed = false;
  let destroyed = false;

  function syncSelection() {
    mobileTitle.textContent = title.textContent;
    mobileLink.href = projectLink.getAttribute('href') || './minimal/';
    mobileLink.setAttribute('aria-label', 'Read ' + title.textContent);
  }
  const observer = new MutationObserver(syncSelection);
  observer.observe(title, {childList: true, characterData: true, subtree: true});
  syncSelection();

  function clearTimer() {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
  }
  function update() {
    tourButton.setAttribute('aria-pressed', String(running));
    tourButton.firstChild.textContent = running ? 'Stop the tour ' : completed ? 'Replay the route ' : 'Play the route ';
    strip.classList.toggle('is-touring', running);
    strip.classList.toggle('is-complete', completed);
    [...steps.children].forEach((step, i) => step.classList.toggle('is-reached', i < index));
  }
  function stop() {
    if (!running) return;
    running = false;
    clearTimer();
    update();
  }
  function next() {
    timer = null;
    if (!running || document.hidden) { stop(); return; }
    if (index >= path.length) {
      running = false;
      completed = true;
      update();
      return;
    }
    const target = board.querySelector('[data-square="' + path[index].square + '"]');
    if (!target || target.dataset.legal !== 'true') { stop(); return; }
    target.click();
    index += 1;
    update();
    timer = window.setTimeout(next, reducedMotion.matches ? 360 : 1000);
  }
  function start() {
    const reset = document.querySelector('#board-reset');
    if (!reset) return;
    clearTimer();
    reset.click();
    index = 0;
    completed = false;
    running = true;
    update();
    timer = window.setTimeout(next, reducedMotion.matches ? 0 : 220);
  }
  function toggle() {
    if (running) stop();
    else start();
  }
  function onBoardInput(event) {
    // Programmatic .click() from next() does not emit pointerdown or keydown.
    if (running && event.isTrusted !== false) stop();
  }
  function onManualControls() { stop(); }
  function onVisibility() { if (document.hidden) stop(); }
  function onArchiveOpen() { stop(); }
  function cleanup(event) {
    if (event.persisted || destroyed) return;
    destroyed = true;
    stop();
    observer.disconnect();
    tourButton.removeEventListener('click', toggle);
    board.removeEventListener('pointerdown', onBoardInput);
    board.removeEventListener('keydown', onBoardInput);
    document.querySelector('#board-undo')?.removeEventListener('click', onManualControls);
    document.querySelector('#board-reset')?.removeEventListener('click', onManualControls);
    document.removeEventListener('visibilitychange', onVisibility);
    document.querySelectorAll('[data-open-archive], [data-open-entry]').forEach(node => node.removeEventListener('click', onArchiveOpen));
    window.removeEventListener('pagehide', cleanup);
  }
  tourButton.addEventListener('click', toggle);
  board.addEventListener('pointerdown', onBoardInput);
  board.addEventListener('keydown', onBoardInput);
  document.querySelector('#board-undo')?.addEventListener('click', onManualControls);
  document.querySelector('#board-reset')?.addEventListener('click', onManualControls);
  document.addEventListener('visibilitychange', onVisibility);
  document.querySelectorAll('[data-open-archive], [data-open-entry]').forEach(node => node.addEventListener('click', onArchiveOpen));
  window.addEventListener('pagehide', cleanup);
  update();
})();
