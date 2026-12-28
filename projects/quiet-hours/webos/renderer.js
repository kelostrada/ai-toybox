QH.tv.showFrameRate = function (stage) {
  const meter = document.createElement('div');
  meter.id = 'tv-fps';
  meter.setAttribute('aria-hidden', 'true');
  meter.textContent = '– FPS';
  document.body.appendChild(meter);

  // Count scene draws, even on a TV whose display refreshes much faster.
  // Read the real elapsed time, not the game's clamped animation delta.
  let then, first, timer;
  function reset() {
    clearInterval(timer);
    if (document.hidden || meter.hidden) return;
    then = performance.now();
    first = stage.frame;
    timer = setInterval(() => {
      const now = performance.now();
      const fps = Math.round((stage.frame - first) * 1000 / (now - then));
      const text = Math.max(0, fps) + ' FPS';
      if (meter.textContent !== text) meter.textContent = text;
      first = stage.frame;
      then = now;
    }, 1000);
  }
  addEventListener('keydown', e => {
    if (e.repeat || (e.keyCode !== 406 && e.keyCode !== 48 && e.key?.toLowerCase() !== 'f')) return;
    e.preventDefault();
    meter.hidden = !meter.hidden;
    reset();
  });
  document.addEventListener('visibilitychange', reset);
  reset();
};
