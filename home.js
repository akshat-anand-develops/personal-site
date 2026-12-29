// everything that only happens on the home page

const lessMotion = matchMedia('(prefers-reduced-motion: reduce)');


// ---- split-flap line ----

const words = ['markets', 'energy', 'AI', 'valuation', 'the premier league'];
const board = document.getElementById('word');
const letters = 'abcdefghijklmnopqrstuvwxyz';

function setTiles(text) {
  board.replaceChildren(...[...text].map((letter) => {
    const tile = document.createElement('span');
    tile.className = 'tile';
    tile.textContent = letter;
    return tile;
  }));
}

function flipTo(word) {
  if (lessMotion.matches) {
    setTiles(word);
    return;
  }

  // enough tiles for the longer of the two words, blank where there's no letter
  const from = board.textContent;
  const length = Math.max(from.length, word.length);
  setTiles(from.padEnd(length));
  const tiles = [...board.children];

  // every 40ms is one flip. each tile starts one flip after the tile before it,
  // shows 5 random letters, then lands
  let flip = 0;
  const timer = setInterval(() => {
    tiles.forEach((tile, i) => {
      const step = flip - i;
      if (step >= 0 && step < 5) {
        tile.textContent = letters[Math.floor(Math.random() * letters.length)];
      }
      if (step === 5) tile.textContent = word[i] ?? ' ';
    });
    flip += 1;
    if (flip > length + 5) {
      clearInterval(timer);
      setTiles(word); // drops the blank tiles at the end
    }
  }, 40);
}

let wordIndex = 0;
setTiles(words[0]);
setInterval(() => {
  if (document.hidden) return;
  wordIndex = (wordIndex + 1) % words.length;
  flipTo(words[wordIndex]);
}, 3000);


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


// ---- local time, and is the nyse open ----

// from the nyse's published calendar, which goes through 2029:
// https://www.nyse.com/trade/hours-calendars
// add new years here when they come out
const HOLIDAYS = new Set([
  '2027-01-01', '2027-01-18', '2027-02-15', '2027-03-26', '2027-05-31',
  '2027-06-18', '2027-07-05', '2027-09-06', '2027-11-25', '2027-12-24',
  '2028-01-17', '2028-02-21', '2028-04-14', '2028-05-29', '2028-06-19',
  '2028-07-04', '2028-09-04', '2028-11-23', '2028-12-25',
  '2029-01-01', '2029-01-15', '2029-02-19', '2029-03-30', '2029-05-28',
  '2029-06-19', '2029-07-04', '2029-09-03', '2029-11-22', '2029-12-25',
]);

// these days it closes at 1:00 pm
const HALF_DAYS = new Set([
  '2027-11-26', '2028-07-03', '2028-11-24', '2029-07-03', '2029-11-23', '2029-12-24',
]);

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

// new york's clock, saved as if it were utc so it's easy to do math on
function newYork(date) {
  const parts = {};
  new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).formatToParts(date).forEach(({ type, value }) => { parts[type] = Number(value); });
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
}

function countdown(ms) {
  const minutes = Math.round(ms / MINUTE);
  const h = Math.floor(minutes / 60);
  return h ? `${h}h ${minutes % 60}m` : `${minutes}m`;
}

function nyseNote(date) {
  const now = newYork(date);
  const today = now - (now % DAY);

  for (let day = today; ; day += DAY) {
    const name = new Date(day).toISOString().slice(0, 10);
    const weekday = new Date(day).getUTCDay();
    if (weekday === 0 || weekday === 6 || HOLIDAYS.has(name)) continue;

    const opens = day + 9.5 * 60 * MINUTE;
    const closes = day + (HALF_DAYS.has(name) ? 13 : 16) * 60 * MINUTE;
    if (now >= closes) continue;
    if (now >= opens) return `nyse open, closes in ${countdown(closes - now)}`;

    // if the clocks change before then, the real wait is an hour off
    const offset = (moment) => newYork(new Date(moment)) - (moment - (moment % MINUTE));
    const change = offset(date.getTime() + (opens - now)) - offset(date.getTime());
    return `nyse closed, opens in ${countdown(opens - now - change)}`;
  }
}

const clock = document.getElementById('clock');
const nyse = document.createElement('span');
nyse.id = 'nyse';

function tick() {
  const now = new Date();
  const time = now.toLocaleTimeString('en-US', {
    timeZone: 'America/New_York',
    hour: 'numeric',
    minute: '2-digit',
  });
  nyse.textContent = `· ${nyseNote(now)}`;
  clock.replaceChildren(`atlanta, ${time.toLowerCase()} `, nyse);
  // wait until the next minute starts
  setTimeout(tick, MINUTE - (Date.now() % MINUTE) + 50);
}

tick();
