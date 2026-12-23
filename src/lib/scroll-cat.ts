// src/lib/scroll-cat.ts
// opens the scrollbar cat's mouth when it reaches a fish, the drawing is in global.css

const root = document.documentElement;
const BUTTON = 20; // these four match the scrollbar styles
const SHORTEST_CAT = 100;
const SPACING = 52; // height of fish.svg, the fish is 17.5 to 35 from its bottom
const OPEN = [9, 41];

function feed() {
  const track = innerHeight - 2 * BUTTON;
  const cat = Math.max(SHORTEST_CAT, Math.round(track * innerHeight / root.scrollHeight));
  const scrolled = scrollY / Math.max(1, root.scrollHeight - innerHeight);
  // the fish are lined up from the bottom of the track
  const left = Math.round((track - cat) * (1 - Math.min(1, Math.max(0, scrolled))));
  const fish = left % SPACING;
  root.style.setProperty('--fish', `${-fish}px`);
  // chrome only redraws the scrollbar after a real style change, and nothing shows this color because body sets its own
  root.style.color = `rgb(0 0 ${fish})`;
  root.classList.toggle('nom', left > OPEN[0] && fish > OPEN[0] && fish < OPEN[1]);
}

addEventListener('scroll', feed, { passive: true });
// the page also grows when the song player opens
new ResizeObserver(feed).observe(document.body);
addEventListener('resize', feed);
