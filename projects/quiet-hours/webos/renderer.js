QH.tv.showFrameRate = function (stage) {
  const meter = document.createElement('div');
  meter.id = 'tv-fps';
  meter.setAttribute('aria-hidden', 'true');
  meter.textContent = '– FPS';
  document.body.appendChild(meter);

  // Optional on-device measurement. Read completed game frames and use
  // monotonic elapsed time even if a slow frame exceeds the animation clamp.
  const sample = document.createElement('div');
  sample.id = 'tv-sample';
  sample.hidden = true;
  sample.setAttribute('aria-hidden', 'true');
  document.body.appendChild(sample);
  let task;
  function cancelSample() {
    cancelAnimationFrame(task);
    sample.hidden = true;
  }
  function measure() {
    if (!sample.hidden) return cancelSample();
    const intervals = [];
    let lastRefresh, gaps = 0;
    let start, previous, firstFrame, lastFrame, low = Infinity, high = 0, seconds = 0;
    sample.hidden = false;
    sample.textContent = '15 s';
    function tick(stamp) {
      const now = performance.now(), frame = stage.frame;
      if (start === undefined) {
        start = previous = now;
        firstFrame = lastFrame = frame;
        lastRefresh = stamp;
      } else if (frame !== lastFrame) {
        intervals.push(now - previous);
        if (stamp - lastRefresh > 25) gaps++;
        lastRefresh = stamp;
        previous = now;
        lastFrame = frame;
      }
      const height = stage.g.wh[1];
      low = Math.min(low, height);
      high = Math.max(high, height);
      const elapsed = now - start;
      if (elapsed < 15000 || !intervals.length) {
        const remaining = Math.max(0, Math.ceil(15 - elapsed / 1000));
        if (seconds !== remaining) sample.textContent = remaining + ' s';
        seconds = remaining;
        task = requestAnimationFrame(tick);
        return;
      }
      intervals.sort((a, b) => a - b);
      const fps = (frame - firstFrame) * 1000 / elapsed;
      const p95 = intervals[Math.ceil(intervals.length * .95) - 1];
      const size = (low === high ? high : low + '–' + high) + 'p';
      sample.textContent = fps.toFixed(1) + ' FPS · ' + size + '\np95 ' + p95.toFixed(1) + ' ms\n>25 ms × ' + gaps;
    }
    task = requestAnimationFrame(tick);
  }

  // Count scene draws, even on a TV whose display refreshes much faster.
  // Read the real elapsed time, not the game's clamped animation delta.
  let then, first, timer;
  function reset() {
    clearInterval(timer);
    cancelSample();
    if (document.hidden || meter.hidden) return;
    then = performance.now();
    first = stage.frame;
    meter.dataset.resolution = stage.g.wh[1] + 'p';
    timer = setInterval(() => {
      const now = performance.now();
      const fps = Math.round((stage.frame - first) * 1000 / (now - then));
      const text = Math.max(0, fps) + ' FPS';
      if (meter.textContent !== text) meter.textContent = text;
      const resolution = stage.g.wh[1] + 'p';
      if (meter.dataset.resolution !== resolution) meter.dataset.resolution = resolution;
      first = stage.frame;
      then = now;
    }, 1000);
  }
  addEventListener('keydown', e => {
    if (!e.repeat && (e.keyCode === 57 || e.key === '9')) {
      e.preventDefault();
      measure();
      return;
    }
    if (e.repeat || (e.keyCode !== 406 && e.keyCode !== 48 && e.key?.toLowerCase() !== 'f')) return;
    e.preventDefault();
    meter.hidden = !meter.hidden;
    reset();
  });
  document.addEventListener('visibilitychange', reset);
  reset();
};
