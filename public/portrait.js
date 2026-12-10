const frame = document.querySelector('.portrait-player');
const video = frame.querySelector('video');
const control = frame.querySelector('button');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const labels = document.documentElement.lang === 'en'
  ? { play: 'Play portrait animation', pause: 'Pause portrait animation' }
  : { play: 'Reproduzir animação do retrato', pause: 'Pausar animação do retrato' };

let inView = false;
let enabled = !reduced.matches && !navigator.connection?.saveData;
let failed = false;

function updateControl() {
  const playing = !video.paused && !video.hidden;
  control.setAttribute('aria-label', playing ? labels.pause : labels.play);
  control.dataset.playing = String(playing);
}

function reconcile() {
  if (failed) return;
  if (!enabled || !inView || document.hidden) {
    video.pause();
    updateControl();
    return;
  }
  if (!video.hasAttribute('src')) video.src = video.dataset.src;
  video.hidden = false;
  video.muted = true;
  video.play().catch(error => {
    if (error.name === 'AbortError') return;
    enabled = false;
    video.hidden = true;
    updateControl();
  });
}

if (video.canPlayType('video/mp4')) {
  control.hidden = false;
  updateControl();
  video.addEventListener('playing', () => {
    video.hidden = false;
    updateControl();
  });
  video.addEventListener('pause', updateControl);
  video.addEventListener('error', () => {
    failed = true;
    video.hidden = true;
    control.hidden = true;
  });
  control.addEventListener('click', () => {
    enabled = video.paused;
    reconcile();
  });
  reduced.addEventListener('change', () => {
    enabled = !reduced.matches && !navigator.connection?.saveData;
    if (!enabled) video.hidden = true;
    reconcile();
  });
  document.addEventListener('visibilitychange', reconcile);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    reconcile();
  }).observe(frame);
}
