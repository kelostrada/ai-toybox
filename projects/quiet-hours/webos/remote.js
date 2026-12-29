/* Quiet Hours on webOS. Loaded after the house scripts, before main.js. */
(() => {
  'use strict';
  const { QH } = window;

  // A classic script can load sibling files even when file: origins are opaque.
  // Take one sheet off the loading queue and release its source after decoding.
  function sheet(name) {
    return new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = 'art/' + name + '.webp.js';
      tag.onload = tag.onerror = () => {
        tag.remove();
        if (tag.sheet) resolve(tag.sheet);
        else reject(Error('Missing TV artwork ' + name));
        tag.sheet = null;
      };
      document.head.appendChild(tag);
    });
  }
  QH.Art.prototype.fetch = async function (s) {
    const data = await sheet(s.name);
    if (!window.createImageBitmap) return this.image(data);
    const blob = await (await fetch(data)).blob();
    // Bound texture memory even when zooming rapidly across several rooms.
    // UVs in art.js are fractions of the original sheet, independent of scale.
    const close = s.name.endsWith('-hi');
    const limit = Math.min(close ? 2560 : 2048, this.gl.maxTex);
    // Keep fine patterns on the facade and moving props. The large cast
    // sheets can coexist in memory when all the neighbours come outside.
    const detailed = close || /^s-(drapes|sky|wall|girls|cat|street)$/.test(s.name);
    const k = Math.min(detailed ? 1 : 0.8, limit / Math.max(s.w, s.h));
    return createImageBitmap(blob, {
      premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none',
      resizeWidth: Math.round(s.w * k), resizeHeight: Math.round(s.h * k), resizeQuality: 'high'
    });
  };

  function worker() {
    const url = URL.createObjectURL(new Blob([QH.kitchen], { type: 'text/javascript' }));
    try {
      return new Worker(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  for (const [lang, start, edge, hold, ring] of [
    ['en', 'Point at a window and press OK to throw a snowball. Roll the wheel to zoom.',
      'Point at the edge to look around. Press Back to see the whole house.',
      'Hold OK on a lit window to say good night.', 'Twenty-four bells, one button.'],
    ['pl', 'Wskażcie okno i naciśnijcie OK, żeby rzucić śnieżką. Kółko przybliża obraz.',
      'Wskażcie krawędź ekranu, żeby się rozejrzeć. Wstecz pokaże cały dom.',
      'Przytrzymajcie OK na jasnym oknie, żeby powiedzieć dobranoc.', 'Dwadzieścia cztery dzwonki, jeden guzik.']
  ]) {
    const say = QH.TEXT[lang].say;
    say.start[1] = say.touch[1] = start;
    say.edge[1] = say.drag[1] = edge;
    say.hold[1] = hold;
    say.ring[1] = ring;
  }

  function attach({ canvas, stage, mouse, engine, leave, flats, hands, poke, clock, current, active }) {
    const controls = document.getElementById('controls');
    const visible = () => Array.from(controls.children).filter(b => !b.disabled && b.offsetWidth);
    const root = document.documentElement;
    const clamp = (x, count) => Math.max(0, Math.min(x, count - 1));
    let selected = null, lastWindow = null, point = null, keyDown = false;
    let lastMove = null, lastLift = null;
    const ok = 'remote-ok';
    const simulated = 99;

    function release() {
      if (keyDown && hands.has(simulated)) {
        const { sx, sy } = hands.get(simulated);
        send('pointerup', sx, sy);
      }
      const hand = hands.get(ok);
      if (hand) stage.windows[hand.id].press = 0;
      hands.delete(ok);
      keyDown = false;
    }
    function select(button) {
      release();
      mouse.on = false;
      leave();
      point = null;
      selected = button;
      root.classList.add('five-way');
      button.focus({ preventScroll: true });
      const id = button.dataset.id;
      if (id) {
        lastWindow = id;
        stage.focus = id;
        if (stage.close) stage.leanIn(id);
      }
    }
    function navigate(code) {
      const dx = (code === 39) - (code === 37), dy = (code === 40) - (code === 38);
      const L = stage.L, buttons = visible();
      if (selected && controls.contains(selected)) {
        if (dy < 0) select(flats[lastWindow || current()]);
        else if (dx && buttons.length) select(buttons[clamp(buttons.indexOf(selected) + dx, buttons.length)]);
        return;
      }
      const from = selected?.dataset.id || stage.hover;
      const q = L.cells[from || lastWindow || current()];
      if (dy > 0 && q.row === L.rows - 1 && buttons.length) {
        select(buttons[Math.round(q.col * (buttons.length - 1) / (L.cols - 1))]);
        return;
      }
      const row = clamp(q.row + (from ? dy : 0), L.rows);
      const col = clamp(q.col + (from ? dx : 0), L.cols);
      select(flats[L.order.find(id => L.cells[id].row === row && L.cells[id].col === col)]);
    }

    // Same action as a pointer, even while the camera is moving to a new room.
    // The usual keyboard accessibility buttons toggle sleep on a second click.
    // On the remote a short press gets the joke and a long one says good night.
    function pressWindow(id) {
      const { cells, OW, OH } = stage.L, q = cells[id];
      engine.start();
      active();
      const p = { x: q.x + OW / 2, y: q.y + OH / 2, o: { kind: 'window', id, x: OW / 2, y: OH / 2 } };
      const mode = poke(p);
      if (mode === 'window') hands.set(ok, { id, t: clock(), mode, far: 0 });
    }
    function pointer(e) {
      if (selected) {
        release();
        selected.blur();
        selected = null;
        stage.focus = null;
        root.classList.remove('five-way');
      }
      point = { x: e.clientX, y: e.clientY };
      if (e.type === 'pointermove') lastMove = point;
    }
    function send(type, x, y) {
      canvas.dispatchEvent(new PointerEvent(type, {
        pointerId: simulated, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y,
        bubbles: true, buttons: type === 'pointerdown' ? 1 : 0
      }));
    }
    // Let the game handle native PointerEvents, including strokes across snow
    // and sky. Also handle mouse-only events and standalone clicks. Ignore
    // compatibility events that describe a press we have already delivered.
    addEventListener('pointermove', pointer, true);
    addEventListener('pointerdown', pointer, true);
    canvas.addEventListener('pointerup', e => {
      lastLift = { x: e.clientX, y: e.clientY, t: performance.now() };
    });
    canvas.addEventListener('mousemove', e => {
      if (lastMove?.x !== e.clientX || lastMove?.y !== e.clientY) send('pointermove', e.clientX, e.clientY);
      lastMove = null;
    });
    canvas.addEventListener('mousedown', e => {
      if (!e.button && !hands.size) send('pointerdown', e.clientX, e.clientY);
    });
    addEventListener('mouseup', e => {
      if (!e.button && hands.has(simulated)) send('pointerup', e.clientX, e.clientY);
    });
    canvas.addEventListener('click', e => {
      const { clientX: x, clientY: y } = e;
      const duplicate = lastLift && performance.now() - lastLift.t < 400 && Math.hypot(lastLift.x - x, lastLift.y - y) < 3;
      if (!duplicate && !hands.size) {
        send('pointerdown', x, y);
        send('pointerup', x, y);
      }
      lastLift = null;
    });

    addEventListener('keydown', e => {
      const code = e.keyCode;
      if (code === 461 && stage.close) {
        e.preventDefault();
        stage.back();
        return;
      }
      if (code !== 13 && (code < 37 || code > 40)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (code !== 13) return navigate(code);
      if (keyDown || e.repeat || hands.size) return;
      if (!selected && !point) select(flats[lastWindow || current()]);
      keyDown = true;
      if (selected?.dataset.id) pressWindow(selected.dataset.id);
      else if (selected) selected.click();
      else {
        const { x, y } = point;
        const button = document.elementFromPoint(x, y)?.closest('#controls button');
        if (button) button.click();
        else send('pointerdown', x, y);
      }
    }, true);
    addEventListener('keyup', e => {
      if (e.keyCode === 13) {
        e.preventDefault();
        release();
      }
    }, true);

    // One history entry for both closer views. Back from the whole house
    // remains webOS's own exit prompt. A scene change can also reset the zoom.
    let popping = false;
    function sync() {
      if (selected && controls.contains(selected) && !visible().includes(selected)) {
        select(visible()[0] || flats[lastWindow || current()]);
      }
      if (popping) return;
      if (stage.close && !history.state?.near) history.pushState({ near: true }, '');
      if (!stage.close && history.state?.near) {
        popping = true;
        history.back();
      }
    }
    new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    addEventListener('popstate', () => {
      if (!popping) stage.back();
      popping = false;
      sync();
    });
    function hidePointer() {
      if (stage.hover) lastWindow = stage.hover;
      point = null;
      mouse.on = false;
      if (!selected) leave();
    }
    document.addEventListener('cursorStateChange', e => {
      if (e.detail?.visibility === false) hidePointer();
    });
    function cancel() {
      release();
      hidePointer();
      for (const id of hands.keys()) canvas.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id }));
    }
    addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) return; // the existing handler resumes the music
      cancel();
      if (engine.ctx?.state === 'running') engine.ctx.suspend().catch(() => {});
    });
  }
  QH.tv = { worker, attach };
})();
