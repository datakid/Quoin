import { h, onOutside, placeBelow } from './dom.js';
import { openLayer, closeLayer, isTop } from './dialogs.js';

let uid = 0;
let current = null;

function rowsOf(select) {
  const rows = [];
  for (const child of select.children) {
    if (child.tagName === 'OPTGROUP') {
      rows.push({ heading: child.label });
      for (const option of child.children) if (option.tagName === 'OPTION') rows.push({ option });
    } else if (child.tagName === 'OPTION') rows.push({ option: child });
  }
  return rows;
}

function nameOf(select) {
  const own = select.getAttribute('aria-label');
  if (own) return own;
  const label = select.labels && select.labels[0];
  return label ? label.textContent.trim() : null;
}

function stop(ev) {
  ev.preventDefault();
  ev.stopPropagation();
}

function openSelectMenu(select) {
  if (current) current.close();
  const id = `select-list-${++uid}`;
  const list = h('ul', { class: 'select-list', role: 'listbox', id, 'aria-label': nameOf(select) });
  const items = [];
  rowsOf(select).forEach((row, n) => {
    if (row.heading !== undefined) {
      list.append(h('li', { class: 'select-heading', role: 'presentation' }, row.heading));
      return;
    }
    const option = row.option;
    const li = h('li', { class: 'select-option', role: 'option', id: `${id}-${n}`, 'aria-selected': String(option.selected), 'aria-disabled': option.disabled ? 'true' : null },
      h('span', { class: 'select-check', 'aria-hidden': 'true' }, option.selected ? '\u2713' : ''),
      h('span', { class: 'select-text' }, option.textContent));
    items.push({ li, option });
    list.append(li);
  });
  if (!items.length) return null;

  let active = items.findIndex((x) => x.option.selected && !x.option.disabled);
  if (active < 0) active = Math.max(0, items.findIndex((x) => !x.option.disabled));
  const paint = (scroll) => {
    items.forEach((x, i) => x.li.classList.toggle('is-active', i === active));
    select.setAttribute('aria-activedescendant', items[active].li.id);
    if (scroll) items[active].li.scrollIntoView({ block: 'nearest' });
  };
  const next = (from, dir) => {
    let i = from;
    for (let k = 0; k < items.length; k++) {
      i = (i + dir + items.length) % items.length;
      if (!items[i].option.disabled) return i;
    }
    return from;
  };
  const edge = (dir) => next(dir > 0 ? items.length - 1 : 0, dir);

  let closed = false;
  const choose = (i) => {
    const x = items[i];
    if (!x || x.option.disabled) return;
    const changed = select.selectedIndex !== x.option.index;
    select.selectedIndex = x.option.index;
    close();
    if (changed) {
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  let typed = '';
  let typedAt = 0;
  const typeahead = (ch) => {
    const now = performance.now();
    typed = now - typedAt > 700 ? ch : typed + ch;
    typedAt = now;
    const from = typed.length === 1 ? active : active - 1;
    const probe = typed.toLowerCase();
    for (let k = 1; k <= items.length; k++) {
      const i = (from + k + items.length) % items.length;
      if (!items[i].option.disabled && items[i].option.textContent.trim().toLowerCase().startsWith(probe)) {
        active = i;
        paint(true);
        return;
      }
    }
  };

  const key = (ev) => {
    if (!isTop(layer)) return;
    if (!select.isConnected) {
      close();
      return;
    }
    const k = ev.key;
    if (k === 'Escape') {
      stop(ev);
      close();
    } else if (k === 'Tab') {
      choose(active);
    } else if (k === 'ArrowDown' && !ev.altKey) {
      stop(ev);
      active = next(active, 1);
      paint(true);
    } else if (k === 'ArrowUp' && !ev.altKey) {
      stop(ev);
      active = next(active, -1);
      paint(true);
    } else if (k === 'Home' || k === 'End') {
      stop(ev);
      active = edge(k === 'Home' ? 1 : -1);
      paint(true);
    } else if (k === 'PageDown' || k === 'PageUp') {
      stop(ev);
      active = Math.max(0, Math.min(items.length - 1, active + (k === 'PageDown' ? 8 : -8)));
      paint(true);
    } else if (k === 'Enter' || (k === ' ' && !typed) || (ev.altKey && (k === 'ArrowUp' || k === 'ArrowDown'))) {
      stop(ev);
      choose(active);
    } else if (k.length === 1 && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      stop(ev);
      typeahead(k);
    }
  };
  const onScroll = (ev) => {
    if (!list.contains(ev.target)) close();
  };
  const onResize = () => close();
  const onBlur = () => close();

  list.addEventListener('mousedown', (ev) => ev.preventDefault());
  list.addEventListener('mousemove', (ev) => {
    const li = ev.target.closest('.select-option');
    const i = items.findIndex((x) => x.li === li);
    if (i >= 0 && i !== active && !items[i].option.disabled) {
      active = i;
      paint(false);
    }
  });
  list.addEventListener('click', (ev) => {
    const li = ev.target.closest('.select-option');
    choose(items.findIndex((x) => x.li === li));
  });

  list.style.minWidth = `${Math.round(select.getBoundingClientRect().width)}px`;
  placeBelow(list, select, 'left', select.closest('dialog') || document.body);
  if (!select.hasAttribute('aria-haspopup')) select.setAttribute('aria-haspopup', 'listbox');
  const layer = openLayer(select, list, () => close());
  const off = onOutside(list, (ev) => {
    if (ev.target !== select) close(true);
  });
  document.addEventListener('keydown', key, true);
  document.addEventListener('scroll', onScroll, true);
  window.addEventListener('resize', onResize);
  select.addEventListener('blur', onBlur);
  select.setAttribute('aria-controls', id);
  paint(true);

  function close(afterPointer) {
    if (closed) return;
    closed = true;
    off();
    document.removeEventListener('keydown', key, true);
    document.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('resize', onResize);
    select.removeEventListener('blur', onBlur);
    select.removeAttribute('aria-activedescendant');
    select.removeAttribute('aria-controls');
    closeLayer(layer, select, afterPointer === true);
    if (current === api) current = null;
  }

  const api = { select, close };
  current = api;
  return api;
}

export function installSelectMenus() {
  const selectOf = (ev) => (ev.target instanceof Element ? ev.target.closest('select') : null);
  const plain = (s) => !!s && !s.disabled && !s.multiple && s.size <= 1;
  document.addEventListener('focusin', (ev) => {
    const s = selectOf(ev);
    if (plain(s) && !s.hasAttribute('aria-haspopup')) s.setAttribute('aria-haspopup', 'listbox');
  }, true);
  document.addEventListener('mousedown', (ev) => {
    if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
    const s = selectOf(ev);
    if (!plain(s)) return;
    ev.preventDefault();
    s.focus({ preventScroll: true });
    if (current && current.select === s) current.close();
    else openSelectMenu(s);
  }, true);
  document.addEventListener('keydown', (ev) => {
    if (current) return;
    const s = selectOf(ev);
    if (!plain(s) || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'F4' || (ev.altKey && ev.key === 'ArrowDown')) {
      stop(ev);
      openSelectMenu(s);
    }
  }, true);
}
