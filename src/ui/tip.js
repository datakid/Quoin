import { h } from './dom.js';

export const TIP_SHOW_MS = 450;
export const TIP_HIDE_MS = 150;
const TIP_ID = 'quoin-tip';
const GAP = 6;
const EDGE = 8;

export function placeTip(anchor, size, view) {
  const room = view.height - anchor.bottom - GAP - EDGE;
  const below = room >= size.height;
  const top = below ? anchor.bottom + GAP : Math.max(EDGE, anchor.top - GAP - size.height);
  const centred = anchor.left + anchor.width / 2 - size.width / 2;
  const left = Math.min(Math.max(EDGE, centred), Math.max(EDGE, view.width - EDGE - size.width));
  return { left, top, side: below ? 'below' : 'above' };
}

export function installTips(doc = document) {
  const win = doc.defaultView;
  let anchor = null;
  let dismissed = null;
  let node = null;
  let describedBefore = null;
  let showTimer = 0;
  let hideTimer = 0;

  const tipOf = (target) => (target && target.closest ? target.closest('[data-tip]') : null);
  const stop = () => {
    win.clearTimeout(showTimer);
    win.clearTimeout(hideTimer);
    showTimer = 0;
    hideTimer = 0;
  };

  const hide = () => {
    stop();
    if (node) {
      node.remove();
      node = null;
    }
    if (anchor) {
      if (describedBefore === null) anchor.removeAttribute('aria-describedby');
      else anchor.setAttribute('aria-describedby', describedBefore);
      anchor = null;
      describedBefore = null;
    }
  };

  const show = (el) => {
    const text = el.getAttribute('data-tip');
    if (!text || !el.isConnected) return;
    hide();
    anchor = el;
    describedBefore = el.getAttribute('aria-describedby');
    node = h('div', { class: 'tooltip tip', role: 'tooltip', id: TIP_ID, text });
    (el.closest('dialog[open]') || doc.body).append(node);
    const box = el.getBoundingClientRect();
    const size = node.getBoundingClientRect();
    const at = placeTip(box, { width: size.width, height: size.height }, { width: win.innerWidth, height: win.innerHeight });
    node.style.left = `${Math.round(at.left)}px`;
    node.style.top = `${Math.round(at.top)}px`;
    node.dataset.side = at.side;
    el.setAttribute('aria-describedby', describedBefore ? `${describedBefore} ${TIP_ID}` : TIP_ID);
  };

  const later = () => {
    stop();
    hideTimer = win.setTimeout(hide, TIP_HIDE_MS);
  };

  const onOver = (ev) => {
    if (ev.pointerType === 'touch') return;
    if (node && node.contains(ev.target)) {
      stop();
      return;
    }
    const el = tipOf(ev.target);
    if (!el) return;
    if (el === dismissed) {
      stop();
      return;
    }
    if (el === anchor) {
      stop();
      return;
    }
    stop();
    showTimer = win.setTimeout(() => show(el), TIP_SHOW_MS);
  };

  const onOut = (ev) => {
    const el = tipOf(ev.target);
    const inTip = node && node.contains(ev.target);
    const into = ev.relatedTarget;
    if (dismissed && el === dismissed && !(into && el.contains(into))) dismissed = null;
    if (!el && !inTip) return;
    if (into && ((el && el.contains(into)) || (node && node.contains(into)))) return;
    if (node) later();
    else stop();
  };

  const onFocusIn = (ev) => {
    const el = tipOf(ev.target);
    if (!el || el === dismissed) return;
    if (el.matches(':focus-visible')) show(el);
  };

  const onFocusOut = (ev) => {
    if (dismissed && !(ev.relatedTarget && dismissed.contains(ev.relatedTarget))) dismissed = null;
    hide();
  };

  const onKey = (ev) => {
    if (ev.key !== 'Escape' || !node) return;
    ev.preventDefault();
    ev.stopPropagation();
    dismissed = anchor;
    hide();
  };

  const watcher = new win.MutationObserver(() => {
    if (anchor && !anchor.isConnected) hide();
  });
  watcher.observe(doc.documentElement, { childList: true, subtree: true });

  const events = [
    ['pointerover', onOver, false],
    ['pointerout', onOut, false],
    ['focusin', onFocusIn, false],
    ['focusout', onFocusOut, false],
    ['keydown', onKey, true],
    ['pointerdown', hide, true],
    ['wheel', hide, { capture: true, passive: true }],
    ['scroll', hide, true]
  ];
  for (const [name, fn, opts] of events) doc.addEventListener(name, fn, opts);
  win.addEventListener('resize', hide);

  return {
    hide,
    dispose() {
      watcher.disconnect();
      hide();
      for (const [name, fn, opts] of events) doc.removeEventListener(name, fn, opts);
      win.removeEventListener('resize', hide);
    }
  };
}
