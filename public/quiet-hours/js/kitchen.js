/* Quiet Hours: the kitchen. A worker that cooks sounds to order, so the
   drawing never has to wait for a cello. */
importScripts('score.js' + self.location.search, 'synth.js' + self.location.search, 'fx.js' + self.location.search, 'fx2.js' + self.location.search);
self.onmessage = (m) => {
  const { key, sr, e, loop } = m.data;
  if (loop) {
    const rate = loop === 'wind' || loop === 'purr' ? sr / 2 : sr,
      data = self.QH.synth.LOOPS[loop](rate);
    self.postMessage({ key, data, rate }, [data.buffer]);
    return;
  }
  const { data, rate } = self.QH.synth.makeSound(sr, e);
  self.postMessage({ key, data, rate }, [data.buffer]);
};
self.postMessage({ ready: true });
