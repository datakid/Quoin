import { h } from './dom.js';

const GAP = 4;
const EDGE = 8;
const MAX_HEIGHT = 320;
const TYPED_MS = 700;

export function stepIndex(key, index, count, page = 10) {
  if (count === 0) return -1;
  switch (key) {
    case 'ArrowDown': return Math.min(count - 1, index + 1);
    case 'ArrowUp': return Math.max(0, index - 1);
    case 'Home': return 0;
    case 'End': return count - 1;
    case 'PageDown': return Math.min(count - 1, index + page);
    case 'PageUp': return Math.max(0, index - page);
    default: return index;
  }
}

export function matchTyped(labels, typed, from) {
  const t = typed.toLowerCase();
  if (!t || labels.length === 0) return -1;
  const repeated = [...t].every((c) => c === t[0]);
  const needle = repeated ? t[0] : t;
  const start = repeated ? from + 1 : from;
  for (let k = 0; k < labels.length; k++) {
    const i = (start + k) % labels.length;
    if (labels[i].toLowerCase().startsWith(needle)) return i;
  }
  return -1;
}

export function placeList(box, natural, view) {
  const below = view.height - box.bottom - GAP - EDGE;
  const above = box.top - GAP - EDGE;
  const flip = below < natural && above > below;
  const room = Math.max(0, flip ? above : below);
  const height = Math.min(natural, MAX_HEIGHT, room);
  const top = flip ? box.top - GAP - height : box.bottom + GAP;
  const left = Math.max(EDGE, Math.min(box.left, view.width - EDGE - box.width));
  return { top, left, maxHeight: Math.min(MAX_HEIGHT, room), flip };
}

let made = 0;

export function choice({ id = `choice-${++made}`, label, ariaLabel = null, className = '', options, value, onChange }) {
  const entries = options.map(([v, text]) => ({ value: String(v), text: String(text) }));
  let current = Math.max(0, entries.findIndex((e) => e.value === String(value)));
  let active = current;
  let list = null;
  let typed = '';
  let typedTimer = 0;
  let dialog = null;
  let watch = null;

  const text = h('span', { class: 'choice-text' }, entries[current] ? entries[current].text : '');
  const button = h('button', { id, type: 'button', class: className ? `choice ${className}` : 'choice', role: 'combobox', 'aria-label': ariaLabel, 'aria-haspopup': 'listbox', 'aria-expanded': false }, text, h('span', { class: 'choice-mark', 'aria-hidden': 'true' }));
  const optionId = (i) => `${id}-option-${i}`;

  const paint = () => {
    text.textContent = entries[current] ? entries[current].text : '';
    if (!list) return;
    [...list.children].forEach((el, i) => {
      el.setAttribute('aria-selected', String(i === current));
      el.classList.toggle('is-active', i === active);
    });
    button.setAttribute('aria-activedescendant', optionId(active));
    const el = list.children[active];
    if (el.offsetTop < list.scrollTop) list.scrollTop = el.offsetTop;
    else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight;
  };

  const place = () => {
    const box = button.getBoundingClientRect();
    list.style.minWidth = `${Math.round(box.width)}px`;
    list.style.maxHeight = `${MAX_HEIGHT}px`;
    const at = placeList(box, list.scrollHeight, { width: window.innerWidth, height: window.innerHeight });
    list.style.maxHeight = `${Math.round(at.maxHeight)}px`;
    list.style.left = `${Math.round(at.left)}px`;
    list.style.top = `${Math.round(at.top)}px`;
  };

  const guardCancel = (ev) => ev.preventDefault();
  const away = (ev) => {
    if (button.contains(ev.target) || (list && list.contains(ev.target))) return;
    close();
  };
  const onScroll = (ev) => {
    if (list && ev.target === list) return;
    close();
  };
  const onWheel = (ev) => {
    if (list && list.contains(ev.target)) return;
    close();
  };

  function close() {
    if (!list) return;
    list.remove();
    list = null;
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-controls');
    button.removeAttribute('aria-activedescendant');
    document.removeEventListener('pointerdown', away, true);
    document.removeEventListener('scroll', onScroll, true);
    document.removeEventListener('wheel', onWheel, true);
    window.removeEventListener('resize', close);
    if (dialog) dialog.removeEventListener('cancel', guardCancel);
    dialog = null;
    if (watch) watch.disconnect();
    watch = null;
  }

  function pick(i) {
    if (entries[i] && entries[i].disabled) return;
    const changed = i !== current;
    current = i;
    close();
    paint();
    if (changed) {
      button.dispatchEvent(new Event('input', { bubbles: true }));
      button.dispatchEvent(new Event('change', { bubbles: true }));
      if (onChange) onChange(entries[current].value);
    }
  }

  function open() {
    if (list || entries.length === 0) return;
    active = current;
    list = h('div', { class: 'choice-list', id: `${id}-list`, role: 'listbox', 'aria-label': label, tabindex: '-1', onmousedown: (ev) => ev.preventDefault() },
      ...entries.map((e, i) => h('div', {
        class: 'choice-option',
        role: 'option',
        id: optionId(i),
        'data-value': e.value,
        'aria-selected': i === current,
        'aria-disabled': e.disabled ? 'true' : null,
        text: e.text,
        onpointermove: () => {
          if (active === i) return;
          active = i;
          paint();
        },
        onclick: () => pick(i)
      })));
    dialog = button.closest('dialog[open]');
    (dialog || document.body).append(list);
    if (dialog) dialog.addEventListener('cancel', guardCancel);
    button.setAttribute('aria-expanded', 'true');
    button.setAttribute('aria-controls', list.id);
    place();
    paint();
    document.addEventListener('pointerdown', away, true);
    document.addEventListener('scroll', onScroll, true);
    document.addEventListener('wheel', onWheel, { capture: true, passive: true });
    window.addEventListener('resize', close);
    if (typeof MutationObserver !== 'undefined') {
      watch = new MutationObserver(() => {
        if (!button.isConnected) close();
      });
      watch.observe(document.body, { childList: true, subtree: true });
    }
  }

  const move = (to) => {
    if (to < 0) return;
    if (!list) open();
    active = to;
    paint();
  };

  button.addEventListener('click', (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (list) close();
    else open();
  });
  button.addEventListener('blur', close);
  button.addEventListener('keypress', (ev) => {
    if (ev.key === 'Enter') ev.preventDefault();
  });
  button.addEventListener('keyup', (ev) => {
    if (ev.key === ' ') ev.preventDefault();
  });
  button.addEventListener('keydown', (ev) => {
    if (ev.ctrlKey || ev.metaKey) return;
    const k = ev.key;
    if (k === 'Escape') {
      if (!list) return;
      ev.preventDefault();
      ev.stopPropagation();
      close();
      return;
    }
    if (k === 'Tab') {
      if (list) pick(active);
      return;
    }
    if (k === 'Enter' || (k === ' ' && !typed)) {
      ev.preventDefault();
      if (list) pick(active);
      else open();
      return;
    }
    if (k === 'F4') {
      ev.preventDefault();
      if (list) pick(active);
      else open();
      return;
    }
    if ((k === 'ArrowUp' || k === 'ArrowDown') && ev.altKey && list) {
      ev.preventDefault();
      pick(active);
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'PageDown', 'PageUp'].includes(k)) {
      ev.preventDefault();
      if (!list) {
        if (k === 'ArrowDown' || k === 'ArrowUp') open();
        else move(stepIndex(k, current, entries.length));
        return;
      }
      move(stepIndex(k, active, entries.length));
      return;
    }
    if (k.length === 1 && !ev.altKey) {
      ev.preventDefault();
      window.clearTimeout(typedTimer);
      typed += k;
      typedTimer = window.setTimeout(() => { typed = ''; }, TYPED_MS);
      move(matchTyped(entries.map((e) => e.text), typed, list ? active : current));
    }
  });

  Object.defineProperty(button, 'options', { get: () => entries });
  Object.defineProperty(button, 'value', {
    get: () => (entries[current] ? entries[current].value : ''),
    set: (v) => {
      const i = entries.findIndex((e) => e.value === String(v));
      if (i < 0) return;
      current = i;
      active = i;
      paint();
    }
  });
  return button;
}
