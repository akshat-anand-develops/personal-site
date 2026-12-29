// draws the data center dots on top of img/us-map.svg

const map = document.querySelector('#map svg');
const label = document.getElementById('label');
let dots = [];
let current = -1;

// longitude and latitude to a spot on the map (albers projection,
// the usual one for u.s. maps). the numbers match img/us-map.svg
function project(lon, lat) {
  const rad = Math.PI / 180;
  const n = (Math.sin(29.5 * rad) + Math.sin(45.5 * rad)) / 2;
  const c = Math.cos(29.5 * rad) ** 2 + 2 * n * Math.sin(29.5 * rad);
  const radius = (l) => Math.sqrt(c - 2 * n * Math.sin(l * rad)) / n;
  const angle = n * (lon + 96) * rad;
  return [
    326.9 + 875.35 * radius(lat) * Math.sin(angle),
    210.52 + 875.35 * (radius(lat) * Math.cos(angle) - radius(38)),
  ];
}

async function drawDots() {
  const response = await fetch('data/datacenters.csv');
  if (!response.ok) throw new Error(response.status);
  const text = await response.text();

  // skip the header row, then: company,state,lat,lon,mw
  dots = text.trim().split(/\r?\n/).slice(1).map((line) => {
    const [company, state, lat, lon, mw] = line.split(',');
    const [x, y] = project(Number(lon), Number(lat));
    // area goes with megawatts. no number in the file = small hollow dot
    const r = mw ? Math.max(2.5, 0.17 * Math.sqrt(mw)) : 2.5;
    return { company, state, mw: Number(mw), x, y, r };
  });

  // big dots first, so small ones end up on top
  dots.sort((a, b) => b.r - a.r);

  for (const dot of dots) {
    dot.circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.circle.setAttribute('cx', dot.x);
    dot.circle.setAttribute('cy', dot.y);
    dot.circle.setAttribute('r', dot.r);
    if (!dot.mw) dot.circle.classList.add('unknown');
    map.append(dot.circle);
  }
}

function show(i) {
  if (dots[current]) dots[current].circle.classList.remove('on');
  current = i;
  label.hidden = i < 0;
  if (i < 0) return;

  const dot = dots[i];
  dot.circle.classList.add('on');
  const size = dot.mw ? `${dot.mw.toLocaleString('en-US')} MW` : 'MW not disclosed';
  label.textContent = `${dot.company}, ${dot.state}, ${size}`;

  // sit just above the dot, without going off the side
  const scale = map.clientWidth / 640;
  const left = dot.x * scale - label.offsetWidth / 2;
  const most = map.clientWidth - label.offsetWidth;
  label.style.left = `${Math.max(0, Math.min(left, most))}px`;
  label.style.top = `${(dot.y - dot.r) * scale - label.offsetHeight - 6}px`;
}

// the closest dot to the mouse or finger, if it's near one
function nearest(event) {
  const box = map.getBoundingClientRect();
  const scale = box.width / 640;
  let best = -1;
  let bestDistance = Infinity;
  dots.forEach((dot, i) => {
    const distance = Math.hypot(
      event.clientX - box.left - dot.x * scale,
      event.clientY - box.top - dot.y * scale,
    );
    const reach = dot.r * scale + (event.pointerType === 'touch' ? 14 : 4);
    if (distance < reach && distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return best;
}

map.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'touch') show(nearest(event));
});
map.addEventListener('pointerleave', (event) => {
  if (event.pointerType !== 'touch') show(-1);
});
map.addEventListener('click', (event) => show(nearest(event)));

map.addEventListener('keydown', (event) => {
  if (!dots.length) return;
  if (event.key === 'ArrowRight') show((current + 1) % dots.length);
  if (event.key === 'ArrowLeft') show((current - 1 + dots.length) % dots.length);
  if (event.key === 'Escape') show(-1);
});
map.addEventListener('blur', () => show(-1));

drawDots().catch(() => {
  document.getElementById('map-note').textContent = "the dots didn't load, try refreshing.";
});
