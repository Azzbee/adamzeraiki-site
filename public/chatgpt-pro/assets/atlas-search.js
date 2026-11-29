/* The Working Atlas: one shared collection, keyboard and touch navigation. */
(() => {
  'use strict';
  const entries = window.ATLAS_ARCHIVE;
  const dialog = document.querySelector('#collection-dialog');
  if (!Array.isArray(entries) || !dialog) return;
  const query = dialog.querySelector('#collection-query');
  const results = dialog.querySelector('#collection-results');
  const detail = dialog.querySelector('#collection-detail');
  const filters = dialog.querySelector('.collection-filters');
  const count = dialog.querySelector('#collection-count');
  const categories = [...dialog.querySelectorAll('[data-category]')];
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const groupOrder = ['Now', 'Built', 'Research', 'Roles', 'Events', 'Elsewhere', 'About', 'Contact'];
  let category = 'All', opener = null, resultId = null, selected = 0, visible = [];
  let previousOverflow = '';
  let backdropPointerDown = false;

  function matchesCategory(entry) {
    if (category === 'All') return true;
    if (category === 'Community') return ['Roles', 'Events'].includes(entry.group);
    if (category === 'Elsewhere') return ['Elsewhere', 'About'].includes(entry.group);
    return entry.group === category;
  }
  function resultButtons() { return [...results.querySelectorAll('[data-entry]')]; }
  function select(index, focus = false) {
    const buttons = resultButtons();
    if (!buttons.length) return;
    selected = (index + buttons.length) % buttons.length;
    buttons.forEach((button, i) => button.classList.toggle('is-selected', i === selected));
    if (focus) buttons[selected].focus({ preventScroll: true });
    if (focus) buttons[selected].scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  function render() {
    const terms = normalize(query.value.trim()).split(/\s+/).filter(Boolean);
    visible = entries.filter(entry => matchesCategory(entry) && terms.every(term =>
      normalize([entry.title, entry.eyebrow, entry.summary, ...entry.tags, ...entry.body].join(' ')).includes(term)
    )).sort((a, b) => groupOrder.indexOf(a.group) - groupOrder.indexOf(b.group));
    results.replaceChildren();
    let lastGroup = '';
    visible.forEach((entry, i) => {
      if (entry.group !== lastGroup) {
        const heading = document.createElement('h3');
        heading.textContent = entry.group === 'Events' ? 'Events by Unaite' : entry.group;
        results.append(heading);
        lastGroup = entry.group;
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'collection-result';
      button.dataset.entry = entry.id;
      const title = document.createElement('strong');
      const label = document.createElement('span');
      const arrow = document.createElement('i');
      title.textContent = entry.title;
      label.textContent = entry.eyebrow;
      arrow.textContent = '↗';
      arrow.setAttribute('aria-hidden', 'true');
      button.append(title, label, arrow);
      button.addEventListener('click', () => showEntry(entry.id));
      button.addEventListener('focus', () => select(i));
      results.append(button);
    });
    if (!visible.length) {
      const empty = document.createElement('div');
      empty.className = 'collection-empty';
      const heading = document.createElement('h3');
      heading.textContent = 'No match this time.';
      const copy = document.createElement('p');
      copy.textContent = 'Try a project name, a topic, or return to the whole collection.';
      const reset = document.createElement('button');
      reset.textContent = 'Show everything';
      reset.addEventListener('click', () => { query.value = ''; setCategory('All'); query.focus(); });
      empty.append(heading, copy, reset);
      results.append(empty);
    }
    count.textContent = `${visible.length} ${visible.length === 1 ? 'entry' : 'entries'} in the collection`;
    select(0);
  }
  function setCategory(value) {
    category = value;
    categories.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.category === value)));
    render();
    results.scrollTop = 0;
  }
  function showList(restore = false) {
    detail.hidden = true;
    results.hidden = false;
    filters.hidden = false;
    query.disabled = false;
    dialog.setAttribute('aria-labelledby', 'collection-title');
    if (restore && resultId) {
      const target = resultButtons().find(button => button.dataset.entry === resultId);
      if (target) { target.focus(); return; }
    }
    query.focus();
  }
  function showEntry(id) {
    const entry = entries.find(item => item.id === id);
    if (!entry) return;
    resultId = id;
    results.hidden = true;
    filters.hidden = true;
    detail.hidden = false;
    detail.querySelector('.collection-meta').textContent = `${entry.group} · ${entry.eyebrow}`;
    const title = detail.querySelector('h2');
    title.id = 'collection-entry-title';
    title.textContent = entry.title;
    dialog.setAttribute('aria-labelledby', title.id);
    detail.querySelector('.collection-body').replaceChildren(...entry.body.map(text => {
      const paragraph = document.createElement('p');
      paragraph.textContent = text;
      return paragraph;
    }));
    const destination = detail.querySelector('.collection-destination');
    destination.hidden = !entry.link;
    if (entry.link) {
      destination.href = entry.link.href;
      destination.textContent = entry.link.label;
      if (entry.link.href.startsWith('https://')) {
        destination.target = '_blank'; destination.rel = 'noopener noreferrer';
      } else { destination.removeAttribute('target'); destination.removeAttribute('rel'); }
    }
    detail.scrollTop = 0;
    title.focus({ preventScroll: true });
    count.textContent = entry.group === 'Events' ? 'Events by Unaite · Collective work' : 'Adam Zeraiki · The working collection';
  }
  function open() {
    if (dialog.open) return;
    backdropPointerDown = false;
    const other = document.querySelector('dialog[open]');
    if (other) other.close();
    opener = document.activeElement;
    previousOverflow = document.body.style.overflow;
    query.value = ''; resultId = null;
    setCategory('All');
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    showList();
    window.atlasScene?.setMotion(false);
  }
  document.querySelectorAll('[data-open-archive]').forEach(button => button.addEventListener('click', open));
  document.querySelectorAll('[data-open-entry]').forEach(link => link.addEventListener('click', event => {
    const id = link.dataset.openEntry;
    if (!entries.some(entry => entry.id === id)) return;
    event.preventDefault();
    open();
    showEntry(id);
  }));
  categories.forEach(button => button.addEventListener('click', () => { showList(); setCategory(button.dataset.category); }));
  query.addEventListener('input', () => { showList(); render(); });
  detail.querySelector('.collection-back').addEventListener('click', () => { render(); showList(true); });
  dialog.querySelector('[data-collection-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    backdropPointerDown = false;
    document.body.style.overflow = previousOverflow;
    window.atlasScene?.setMotion(document.documentElement.classList.contains('motion-on'));
    opener?.focus({ preventScroll: true });
  });
  function outsideDialog(event) {
    const box = dialog.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  }
  // A gesture must begin on the backdrop. Opening clicks and drags from inside
  // the dialog must not be mistaken for a request to dismiss it.
  dialog.addEventListener('pointerdown', event => {
    backdropPointerDown = event.target === dialog && outsideDialog(event);
  });
  dialog.addEventListener('pointercancel', () => { backdropPointerDown = false; });
  dialog.addEventListener('click', event => {
    const shouldClose = backdropPointerDown && event.target === dialog && outsideDialog(event);
    backdropPointerDown = false;
    if (shouldClose) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (detail.hidden && ['ArrowDown', 'ArrowUp'].includes(event.key) && (event.target === query || event.target.matches('[data-entry]'))) {
      event.preventDefault();
      const next = event.target === query ? (event.key === 'ArrowDown' ? 0 : visible.length - 1) : selected + (event.key === 'ArrowDown' ? 1 : -1);
      select(next, true);
    }
    if (detail.hidden && event.key === 'Enter' && event.target === query && visible[selected]) {
      event.preventDefault(); showEntry(visible[selected].id);
    }
  });
  document.addEventListener('keydown', event => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (dialog.open) dialog.close(); else open();
    }
  });
  const isMac = /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform || navigator.platform || '');
  document.querySelectorAll('.archive-key').forEach(key => { key.textContent = isMac ? '⌘ K' : 'Ctrl K'; });
})();
