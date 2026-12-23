// src/lib/stretch.ts
// grab a picture, heading or banner letter to stretch it like slime, let go and it wobbles back

const STRETCHY = '.char, h2, main img:not(dialog img), main dt svg';
const HOLD = 300; // ms before a finger grabs instead of scrolling

interface Toy {
  // the side opposite the grab stays put, everything else turns and stretches around it (px from the top left)
  anchor: DOMPoint;
  length: number; // from the anchor to the grabbed point at rest
  angle: number;
  swell: number; // how the width reacts: pictures get thinner, letters fatter or they'd turn into needles
  // both are 0 at rest. the size is a logarithm, so the wobble can't turn it inside out
  size: number;
  turn: number;
  sizeSpeed: number;
  turnSpeed: number;
}

const toys = new Map<HTMLElement, Toy>();
const still = matchMedia('(prefers-reduced-motion: reduce)');
let held: HTMLElement | null = null;
let pointer = { x: 0, y: 0 };
let offset = { x: 0, y: 0 }; // from the anchor to the grabbed point, minus the pointer on the page
let press = { x: 0, y: 0 };
let holdTimer = 0;
let dragged = false;
let frame = 0;
let last = 0;

function grab(el: HTMLElement) {
  let toy = toys.get(el);
  if (!toy) {
    // the hopping letters are measured flat
    el.style.setProperty('transform', 'none', 'important');
    const box = el.getBoundingClientRect();
    const x = press.x - box.left;
    const y = press.y - box.top;
    // from the middle to the grab, dead center counts as the top
    const dx = x / box.width - 0.5;
    const dy = y / box.height - 0.5 || -0.001;
    const reach = 2 * Math.max(Math.abs(dx), Math.abs(dy));
    const anchor = new DOMPoint((0.5 - dx / reach) * box.width, (0.5 - dy / reach) * box.height);
    toy = {
      anchor,
      length: Math.hypot(x - anchor.x, y - anchor.y),
      angle: Math.atan2(y - anchor.y, x - anchor.x),
      swell: box.width < 50 ? 0.45 : -0.3,
      size: 0, turn: 0, sizeSpeed: 0, turnSpeed: 0,
    };
    toys.set(el, toy);
    el.classList.add('stretching');
    document.documentElement.classList.add('stretching');
  }
  // caught mid wobble it carries on from its current shape
  const reach = toy.length * Math.exp(toy.size);
  offset = {
    x: Math.cos(toy.angle + toy.turn) * reach - (press.x + scrollX),
    y: Math.sin(toy.angle + toy.turn) * reach - (press.y + scrollY),
  };
  held = el;
  cancelAnimationFrame(frame);
  last = performance.now();
  frame = requestAnimationFrame(step);
}

function step(now: number) {
  const seconds = Math.min((now - last) / 1000, 1 / 30);
  last = now;

  for (const [el, toy] of toys) {
    let size = 0;
    let turn = 0;
    if (el === held) {
      const x = pointer.x + scrollX + offset.x;
      const y = pointer.y + scrollY + offset.y;
      size = Math.log(Math.max(0.2, Math.hypot(x, y) / toy.length));
      // the short way round from where it is now
      const change = Math.atan2(y, x) - toy.angle - toy.turn;
      turn = toy.turn + Math.atan2(Math.sin(change), Math.cos(change));
    }

    if (still.matches) {
      toy.size = size;
      toy.turn = turn;
    } else {
      const [pull, drag] = el === held ? [900, 45] : [500, 9];
      toy.sizeSpeed += ((size - toy.size) * pull - toy.sizeSpeed * drag) * seconds;
      toy.turnSpeed += ((turn - toy.turn) * pull - toy.turnSpeed * drag) * seconds;
      toy.size += toy.sizeSpeed * seconds;
      toy.turn += toy.turnSpeed * seconds;
    }

    const moving = Math.abs(toy.size) + Math.abs(toy.turn) + (Math.abs(toy.sizeSpeed) + Math.abs(toy.turnSpeed)) / 20;
    if (el !== held && moving < 0.004) {
      el.style.removeProperty('transform');
      el.classList.remove('stretching');
      toys.delete(el);
      continue;
    }

    const long = Math.exp(toy.size);
    const wide = Math.exp(toy.size * toy.swell);
    const { x, y } = toy.anchor;
    // important, because the letters' hop animation would win otherwise
    el.style.setProperty('transform',
      `translate(${x}px, ${y}px) rotate(${toy.angle + toy.turn}rad) scale(${long}, ${wide}) rotate(${-toy.angle}rad) translate(${-x}px, ${-y}px)`,
      'important');
  }

  if (toys.size) frame = requestAnimationFrame(step);
  else document.documentElement.classList.remove('stretching');
}

function release() {
  clearTimeout(holdTimer);
  held = null;
}

function poke(el: HTMLElement) {
  if (!still.matches) toys.get(el)!.sizeSpeed -= 5;
}

for (const el of document.querySelectorAll<HTMLElement>(STRETCHY)) {
  el.classList.add('stretchy');

  el.addEventListener('pointerdown', (event) => {
    if (event.button || !event.isPrimary) return;
    pointer = press = { x: event.clientX, y: event.clientY };
    if (event.pointerType === 'mouse') {
      grab(el);
      // a jiggle shows it can be grabbed, links already do something when clicked
      if (!el.closest('a')) poke(el);
    } else {
      clearTimeout(holdTimer);
      holdTimer = window.setTimeout(() => {
        dragged = true;
        grab(el);
        poke(el);
      }, HOLD);
    }
  });
  // no text selection or dragging a copy of the picture
  el.addEventListener('mousedown', (event) => { if (!event.button) event.preventDefault(); });
  // a held finger stretches, anything else still scrolls
  el.addEventListener('touchmove', (event) => { if (held) event.preventDefault(); }, { passive: false });
  el.addEventListener('contextmenu', (event) => { if (held) event.preventDefault(); });
}

addEventListener('pointerdown', () => { dragged = false; }, true);
addEventListener('pointermove', (event) => {
  if (!event.isPrimary) return;
  pointer = { x: event.clientX, y: event.clientY };
  if (Math.hypot(pointer.x - press.x, pointer.y - press.y) < 6) return;
  if (held) dragged = true;
  else clearTimeout(holdTimer);
});
addEventListener('pointerup', release);
addEventListener('pointercancel', release);
addEventListener('blur', release);
// letting go after a stretch isn't a click, detail is 0 for the keyboard
addEventListener('click', (event) => {
  if (!dragged || !event.detail) return;
  event.preventDefault();
  event.stopPropagation();
}, true);
