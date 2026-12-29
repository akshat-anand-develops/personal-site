// h / e / p / s jump between pages
const pages = {
  h: 'index.html',
  e: 'experience.html',
  p: 'projects.html',
  s: 'shelf.html',
};

const viewer = document.getElementById('viewer');

document.addEventListener('keydown', (event) => {
  // leave browser shortcuts like ctrl+p alone
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (viewer && viewer.open) return;

  const page = pages[event.key.toLowerCase()];
  if (page) location.href = page;
});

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

// click a thumbnail: open the full image. click anywhere or press escape to close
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
