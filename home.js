// everything that only happens on the home page

const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');


// ---- markets, energy, AI: a note under each word ----

const wordButtons = [...document.querySelectorAll('.word')];
const strip = document.getElementById('notes');
let closing;

const popFor = (button) => document.getElementById(button.getAttribute('aria-controls'));

function openWord(button) {
  clearTimeout(closing);
  wordButtons.forEach((other) => {
    popFor(other).classList.toggle('open', other === button);
    other.setAttribute('aria-expanded', other === button);
  });
  if (!button) return;

  // line it up with the word, but keep it inside the column
  const pop = popFor(button);
  const left = button.getBoundingClientRect().left - strip.getBoundingClientRect().left;
  pop.style.left = `${Math.max(0, Math.min(left, strip.clientWidth - pop.offsetWidth))}px`;
}

// a short wait, so there's time to move from the word down to the link
function closeSoon() {
  clearTimeout(closing);
  closing = setTimeout(() => openWord(null), 200);
}

wordButtons.forEach((button) => {
  [button, popFor(button)].forEach((part) => {
    part.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') openWord(button);
    });
    part.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse') closeSoon();
    });
  });
  button.addEventListener('click', (event) => {
    const tappedOpen = event.pointerType !== 'mouse' && popFor(button).classList.contains('open');
    openWord(tappedOpen ? null : button);
  });
});

document.addEventListener('click', (event) => {
  if (!event.target.closest('.word, .pop')) openWord(null);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') openWord(null);
});


// ---- dot grid ----

const canvas = document.getElementById('dots');
const pen = canvas.getContext('2d');
const GAP = 24; // px between dots
const REACH = 120; // how far the cursor's heat goes
const GRAY = [217, 220, 223];
const GOLD = [179, 163, 105];

// where the heat is, how strong it is (0 to 1), and where both are headed
const heat = { x: 0, y: 0, power: 0, toX: 0, toY: 0, toPower: 0 };
let drawing = false;

function drawDots() {
  pen.clearRect(0, 0, innerWidth, innerHeight);
  for (let y = GAP / 2; y < innerHeight; y += GAP) {
    for (let x = GAP / 2; x < innerWidth; x += GAP) {
      const near = Math.max(0, 1 - Math.hypot(x - heat.x, y - heat.y) / REACH);
      const warm = near * near * (3 - 2 * near) * heat.power; // smooth at both ends
      const color = GRAY.map((gray, i) => Math.round(gray + (GOLD[i] - gray) * Math.min(1, warm * 3)));
      pen.fillStyle = `rgba(${color}, ${0.09 + 0.91 * warm})`;
      pen.beginPath();
      pen.arc(x, y, 0.75 + 0.45 * warm, 0, Math.PI * 2);
      pen.fill();
    }
  }
}

function sizeDots() {
  const sharp = devicePixelRatio || 1;
  canvas.width = innerWidth * sharp;
  canvas.height = innerHeight * sharp;
  pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  drawDots();
}

// glide toward the cursor, and stop drawing once it gets there
function followCursor() {
  heat.x += (heat.toX - heat.x) * 0.25;
  heat.y += (heat.toY - heat.y) * 0.25;
  heat.power += (heat.toPower - heat.power) * 0.12;
  drawDots();

  const left = Math.abs(heat.toX - heat.x) + Math.abs(heat.toY - heat.y)
    + Math.abs(heat.toPower - heat.power) * 100;
  drawing = left > 0.5;
  if (drawing) requestAnimationFrame(followCursor);
}

function startDrawing() {
  if (drawing) return;
  drawing = true;
  requestAnimationFrame(followCursor);
}

sizeDots();
addEventListener('resize', sizeDots);

document.addEventListener('pointermove', (event) => {
  // phones and reduced motion just get the still grid
  if (event.pointerType !== 'mouse' || lessMotion.matches) return;
  if (heat.power < 0.01) {
    heat.x = event.clientX;
    heat.y = event.clientY;
  }
  heat.toX = event.clientX;
  heat.toY = event.clientY;
  heat.toPower = 1;
  startDrawing();
});

document.documentElement.addEventListener('pointerleave', () => {
  if (heat.toPower === 0) return;
  heat.toPower = 0;
  startDrawing();
});


// ---- local time ----

const clock = document.getElementById('clock');

function tick() {
  const time = new Date().toLocaleTimeString('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    minute: '2-digit',
  });
  clock.textContent = `atlanta, ${time.toLowerCase()}`;
  // wait until the next minute starts
  setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
}

tick();
