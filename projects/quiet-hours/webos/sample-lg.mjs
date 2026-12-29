// Observe the installed game through the local tunnel printed by ares-inspect.
// No launch, input, changes to game state or device administration.
import { once } from 'node:events';

const [, , address, duration = '15'] = process.argv;
const seconds = Number(duration);
if (!address || !(seconds >= 1 && seconds <= 120)) {
  throw Error('Usage: node sample-lg.mjs "<local ares-inspect URL>" [seconds from 1 to 120]');
}
const url = new URL(address);
const target = url.searchParams.get('ws');
const ws = target ? new URL('ws://' + target) : url;
if (ws.protocol !== 'ws:' || !['localhost', '127.0.0.1', '[::1]'].includes(ws.hostname) ||
    !ws.pathname.startsWith('/devtools/page/')) throw Error('Expected the local webOS inspector URL');

async function observe(ms) {
  const game = window.QH?.debug;
  if (!game || !window.QH.tv) throw Error('Open the Quiet Hours TV app first');
  const { stage, engine } = game;
  const scene = () => ({ phase: game.phase, awake: game.perf.awake.size, zoom: stage.level });
  const audio = () => [engine.dropped, engine.hurried, engine.jumps, engine.cooked];
  const first = scene(), counters = audio(), intervals = [], refresh = [], heights = {};
  // Art.step receives the same animation time as the street, rooms and
  // snow. Compare its increments with consecutive refresh timestamps.
  const stepError = [];
  let animation, effect, updates = 0;
  const on = engine.on, focused = document.hasFocus();
  let start, previous, firstFrame, previousFrame, stamp, elapsed;
  await new Promise((resolve, reject) => {
    function tick(timestamp) {
      if (document.hidden) return reject(Error('The game was hidden during the sample'));
      const now = performance.now(), frame = stage.frame;
      if (start === undefined) {
        start = previous = now;
        firstFrame = previousFrame = frame;
        stamp = timestamp;
        animation = stage.art.now;
        effect = stage.windows.clock.when;
      } else if (frame !== previousFrame) {
        intervals.push(now - previous);
        refresh.push(timestamp - stamp);
        stepError.push(Math.abs((stage.art.now - animation) * 1000 - (timestamp - stamp)));
        animation = stage.art.now;
        if (stage.windows.clock.when !== effect) updates++;
        effect = stage.windows.clock.when;
        const height = stage.g.wh[1];
        heights[height] = (heights[height] || 0) + 1;
        previous = now;
        previousFrame = frame;
        stamp = timestamp;
      }
      elapsed = now - start;
      if (elapsed < ms) requestAnimationFrame(tick);
      else resolve();
    }
    requestAnimationFrame(tick);
  });
  if (!intervals.length) throw Error('No game frames rendered');
  const round = x => Math.round(x * 100) / 100;
  const quantile = (list, q) => round(list[Math.ceil(list.length * q) - 1]);
  const [dropped, hurried, jumps, cooked] = audio().map((n, i) => n - counters[i]);
  const frames = stage.frame - firstFrame;
  intervals.sort((a, b) => a - b);
  refresh.sort((a, b) => a - b);
  stepError.sort((a, b) => a - b);
  return {
    first, last: scene(), focus: [focused, document.hasFocus()], heights,
    ms: round(elapsed), frames, fps: round(frames * 1000 / elapsed),
    completionMs: { p50: quantile(intervals, 0.5), p95: quantile(intervals, 0.95), p99: quantile(intervals, 0.99) },
    animationTimestampMs: { p95: quantile(refresh, 0.95), over25: refresh.filter(x => x > 25).length },
    animationStepErrorMs: { p95: quantile(stepError, 0.95), p99: quantile(stepError, 0.99) },
    clockRoomEffectHz: round(updates * 1000 / elapsed),
    audio: { on: [on, engine.on], state: engine.ctx?.state, dropped, hurried, jumps, cooked },
    lost: stage.g.gl.isContextLost()
  };
}

const socket = new WebSocket(ws);
const timer = setTimeout(() => socket.close(), seconds * 1000 + 10000);
try {
  await once(socket, 'open');
  socket.send(JSON.stringify({
    id: 1, method: 'Runtime.evaluate',
    params: { expression: '(' + observe + ')(' + seconds * 1000 + ')', awaitPromise: true, returnByValue: true }
  }));
  const result = await new Promise((resolve, reject) => {
    socket.addEventListener('close', () => reject(Error('Inspector disconnected or sample timed out')));
    socket.addEventListener('message', ({ data }) => {
      const { id, result, error } = JSON.parse(data);
      if (id !== 1) return;
      if (error || result.exceptionDetails) {
        reject(Error(error?.message || result.exceptionDetails.exception?.description || result.exceptionDetails.text));
      } else resolve(result.result.value);
    });
  });
  console.log(JSON.stringify(result, null, 2));
} finally {
  clearTimeout(timer);
  socket.close();
  // Some LG inspector versions never acknowledge the WebSocket close.
  // Give stdout a turn to drain without waiting for a TCP timeout.
  setTimeout(() => process.exit(), 500).unref();
}
