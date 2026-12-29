const EMAIL = 'akshat.anandforbusiness@gmail.com';

const go = (url) => () => { location.href = url; };

// everything in the cmd+k menu
const commands = [
  ['home', go('index.html')],
  ['experience', go('experience.html')],
  ['projects', go('projects.html')],
  ['shelf', go('shelf.html')],
  ['copy email', copyEmail],
  ['linkedin', go('https://linkedin.com/in/akshat-anand-ATL')],
  ['github', go('https://github.com/akshat-anand-develops')],
];

const shortcuts = {
  h: 'index.html',
  e: 'experience.html',
  p: 'projects.html',
  s: 'shelf.html',
};

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();

  // cmd+k on a mac, ctrl+k on windows
  if ((event.metaKey || event.ctrlKey) && key === 'k') {
    event.preventDefault();
    toggleMenu();
    return;
  }

  // leave browser shortcuts like ctrl+p alone, and typing in the menu
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (document.querySelector('dialog[open]')) return;
  if (shortcuts[key]) location.href = shortcuts[key];
  if (key === 't') toggleTerminal();
});


// ---- terminal mode (the look is at the bottom of style.css) ----

const terminalLink = document.getElementById('terminal');

function toggleTerminal() {
  const on = document.documentElement.classList.toggle('terminal');
  terminalLink.setAttribute('aria-pressed', on);
  try {
    localStorage.setItem('terminal', on ? 'on' : 'off');
  } catch {
    // storage is blocked, so it just won't carry over to the next page
  }
}

terminalLink.setAttribute('aria-pressed', document.documentElement.classList.contains('terminal'));
terminalLink.addEventListener('click', toggleTerminal);


// ---- cmd+k menu ----

const menu = document.createElement('dialog');
menu.id = 'menu';
menu.setAttribute('aria-label', 'command menu');
menu.innerHTML = `
  <input type="text" placeholder="go to..." autocomplete="off" spellcheck="false"
    role="combobox" aria-label="search" aria-expanded="true" aria-controls="menu-list">
  <ul id="menu-list" role="listbox"></ul>`;
document.body.append(menu);

const search = menu.querySelector('input');
const list = menu.querySelector('ul');
let matches = [];
let selected = 0;

function toggleMenu() {
  if (menu.open) {
    menu.close();
    return;
  }
  if (document.querySelector('dialog[open]')) return;
  search.value = '';
  filterMenu();
  menu.showModal();
  search.focus();
}

function filterMenu() {
  const text = search.value.trim().toLowerCase();
  matches = commands.filter(([name]) => name.includes(text));
  selected = 0;
  drawMenu();
}

function drawMenu() {
  list.replaceChildren(...matches.map(([name], i) => {
    const item = document.createElement('li');
    item.id = `menu-${i}`;
    item.textContent = name;
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', i === selected);
    item.addEventListener('click', () => choose(i));
    return item;
  }));
  search.setAttribute('aria-activedescendant', matches.length ? `menu-${selected}` : '');
}

async function choose(i) {
  if (!matches[i]) return;
  const [name, run] = matches[i];
  if (name === 'copy email') {
    if (await run()) list.children[i].textContent = 'copied';
    setTimeout(() => menu.close(), 700);
  } else {
    menu.close();
    run();
  }
}

search.addEventListener('input', filterMenu);

search.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    choose(selected);
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (!matches.length) return;
    const step = event.key === 'ArrowDown' ? 1 : -1;
    selected = (selected + step + matches.length) % matches.length;
    drawMenu();
  }
});

// a click outside the box lands on the dialog itself
menu.addEventListener('click', (event) => {
  if (event.target !== menu) return;
  const box = menu.getBoundingClientRect();
  const inside = event.clientX >= box.left && event.clientX <= box.right
    && event.clientY >= box.top && event.clientY <= box.bottom;
  if (!inside) menu.close();
});


// ---- home page ----

// returns true if it worked. if the browser blocks copying, open a mail app
async function copyEmail() {
  try {
    await navigator.clipboard.writeText(EMAIL);
    return true;
  } catch {
    location.href = `mailto:${EMAIL}`;
    return false;
  }
}

const email = document.getElementById('email');

if (email) {
  email.addEventListener('click', async (event) => {
    event.preventDefault();
    if (!(await copyEmail())) return;
    if (email.textContent === 'copied') return;
    const before = email.offsetWidth;
    email.textContent = 'copied';
    // take the extra width out of the gap, so the other links don't move
    email.style.marginRight = `${16 - (email.offsetWidth - before)}px`;
    setTimeout(() => {
      email.textContent = 'email';
      email.style.marginRight = '';
    }, 1500);
  });
}

// click my name: the ball rolls across once (the animation is in style.css)
const ball = document.getElementById('ball');

if (ball) {
  document.getElementById('name').addEventListener('click', () => {
    ball.classList.add('rolling');
  });
  ball.addEventListener('animationend', () => {
    ball.classList.remove('rolling');
  });
}


// ---- experience page ----

// margin notes: hover with a mouse, tap on a phone
const marks = [...document.querySelectorAll('.mark')];
const noteFor = (mark) => document.getElementById(mark.getAttribute('aria-controls'));

function showNote(shown) {
  marks.forEach((mark) => {
    noteFor(mark).classList.toggle('open', mark === shown);
    mark.setAttribute('aria-expanded', mark === shown);
  });
}

marks.forEach((mark) => {
  // no text yet, so no number either
  mark.hidden = !noteFor(mark).textContent.trim();

  mark.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') showNote(mark);
  });
  mark.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') showNote(null);
  });
  mark.addEventListener('click', (event) => {
    const tappedOpen = event.pointerType === 'touch' && noteFor(mark).classList.contains('open');
    showNote(tappedOpen ? null : mark);
  });
  mark.addEventListener('blur', () => showNote(null));
});

if (marks.length) {
  // tap anywhere else, or press escape, to close
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.mark, .note')) showNote(null);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') showNote(null);
  });
}


// the rail: gold fills down each list as you scroll
const jobLists = [...document.querySelectorAll('.jobs')];

if (jobLists.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const onScreen = new Set();
  let waiting = false;

  const fillRails = () => {
    waiting = false;
    const canScroll = document.documentElement.scrollHeight - innerHeight;
    const progress = canScroll > 1 ? Math.min(1, Math.max(0, scrollY / canScroll)) : 1;

    // the gold reaches down to the middle of the screen. on a short page the
    // last entries never get up that far, so the line slides down from the
    // middle as you scroll, just enough to finish at the end of the page
    const end = jobLists.at(-1).getBoundingClientRect().bottom + scrollY;
    const missing = Math.max(0, end - (canScroll + innerHeight / 2));
    const reach = innerHeight / 2 + missing * progress;

    onScreen.forEach((list) => {
      const box = list.getBoundingClientRect();
      const fill = progress > 0.995 ? 1 : (reach - box.top) / box.height;
      list.style.setProperty('--fill', Math.min(1, Math.max(0, fill)));
      for (const job of list.children) {
        job.classList.toggle('passed', progress > 0.995 || job.getBoundingClientRect().top + 13 <= reach);
      }
    });
  };

  const askForFill = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(fillRails);
  };

  // only lists on or near the screen get updated
  const watcher = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) onScreen.add(target);
      else onScreen.delete(target);
    });
    askForFill();
  }, { rootMargin: '50% 0px' });

  jobLists.forEach((list) => watcher.observe(list));
  addEventListener('scroll', askForFill, { passive: true });
  // a new window size, or a note opening on a phone, changes the page height
  new ResizeObserver(askForFill).observe(document.body);
}


// ---- shelf page ----

// books and records: hover with a mouse. on a phone the first tap picks one up,
// and a second tap opens it
const shelfItems = [...document.querySelectorAll('.books li, .crate li')];

function pickUp(item) {
  shelfItems.forEach((other) => other.classList.toggle('open', other === item));
  if (!item) return;

  // center the note over the item, without going off the side
  const note = item.querySelector('.about');
  const box = item.getBoundingClientRect();
  const phone = matchMedia('(max-width: 600px)').matches;
  const room = phone
    ? item.closest('.scroller').getBoundingClientRect()
    : { left: 10, right: document.documentElement.clientWidth - 10 };
  const left = box.left + (box.width - note.offsetWidth) / 2;
  const most = room.right - note.offsetWidth;
  note.style.left = `${Math.max(room.left, Math.min(left, most)) - box.left}px`;
}

shelfItems.forEach((item) => {
  const link = item.querySelector('a');
  item.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') pickUp(item);
  });
  item.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') pickUp(null);
  });
  link.addEventListener('focus', () => {
    if (link.matches(':focus-visible')) pickUp(item);
  });
  link.addEventListener('blur', () => pickUp(null));
  link.addEventListener('click', (event) => {
    if (event.pointerType !== 'touch' || item.classList.contains('open')) return;
    event.preventDefault();
    pickUp(item);
  });
});

if (shelfItems.length) {
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.books li, .crate li')) pickUp(null);
  });
}


// ---- projects page ----

// hover a project name: its picture floats along next to the mouse
const projectNames = document.querySelectorAll('.projects strong');

if (projectNames.length) {
  const preview = document.createElement('div');
  preview.id = 'preview';
  preview.setAttribute('aria-hidden', 'true');
  preview.innerHTML = '<img alt="">';
  document.body.append(preview);

  const picture = preview.firstChild;
  const lag = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0.15;
  let x = 0;
  let y = 0;
  let toX = 0;
  let toY = 0;
  let moving = false;

  const aim = (event, name) => {
    const line = name.getBoundingClientRect();
    const height = preview.offsetHeight + 14; // a bit extra for the tilt
    toX = Math.min(event.clientX + 20, innerWidth - 300);
    toY = Math.max(event.clientY + 20, line.bottom + 6);
    // no room below? go above the line instead
    if (toY + height > innerHeight && line.top - height - 10 > 0) toY = line.top - height - 10;
  };

  const place = () => { preview.style.transform = `translate(${x}px, ${y}px)`; };

  const follow = () => {
    x += (toX - x) * lag;
    y += (toY - y) * lag;
    place();
    moving = Math.abs(toX - x) + Math.abs(toY - y) > 0.3;
    if (moving) requestAnimationFrame(follow);
  };

  projectNames.forEach((name) => {
    const thumb = name.closest('li').querySelector('.thumb');
    if (!thumb) return;

    name.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse') return;
      const { naturalWidth, naturalHeight } = thumb.querySelector('img');
      picture.style.aspectRatio = `${naturalWidth} / ${naturalHeight}`;
      picture.src = thumb.href;
      aim(event, name);
      x = toX;
      y = toY;
      place();
      preview.classList.add('on');
    });
    name.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      aim(event, name);
      if (moving) return;
      moving = true;
      requestAnimationFrame(follow);
    });
    name.addEventListener('pointerleave', () => preview.classList.remove('on'));
  });
}

// click a thumbnail: open the full image. click anywhere or press escape to close
const viewer = document.getElementById('viewer');

if (viewer) {
  document.querySelectorAll('.thumb').forEach((thumb) => {
    thumb.addEventListener('click', (event) => {
      // ctrl/cmd/shift click still opens the image in a new tab
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();

      const image = viewer.querySelector('img');
      image.src = thumb.href;
      image.alt = thumb.querySelector('img').alt;
      viewer.querySelector('p').textContent = thumb.dataset.caption;
      viewer.showModal();
    });
  });
  viewer.addEventListener('click', () => viewer.close());
}
