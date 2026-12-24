/* Quiet Hours: company.

   If the page is open somewhere else at the same moment, everybody stands in
   front of the same house. Every page says which lights it believes are on,
   where its person stands and what they threw last, and whoever hears that
   keeps the newer version of each light. Nobody is in charge, so there is
   nothing to argue about: once everyone has heard everyone, all the houses are
   the same house. The music needs no help at all, it already runs off the time
   of day.

   Without a room (the page opened from a file, or by somebody who can't be let
   in) you simply have the street to yourself. */
(function () {
  'use strict';
  const QH = window.QH,
    IDS = QH.PART_IDS,
    clock = QH.clock,
    clamp = QH.P.clamp;
  const { abs, min, max, round } = Math;

  // A light is [version, on, the moment it changed]. The clock is on when the night begins.
  const fresh = () => Object.fromEntries(IDS.map((id) => [id, [0, id === 'clock' ? 1 : 0, 0]]));
  const newer = (a, b) => (a[0] !== b[0] ? a[0] > b[0] : a[2] !== b[2] ? a[2] > b[2] : a[1] > b[1]);
  const latest = (f) => IDS.reduce((m, id) => max(m, f[id] ? f[id][2] : 0), 0);

  let H = null,
    room = null,
    me = '',
    due = 0,
    company = 0,
    quiet = 0;
  let night = 0,
    flats = fresh(),
    home = false,
    ball = null,
    thrown = 0,
    coat = 0;
  const since = Date.now(),
    heard = new Map(),
    raw = new Map();

  /* ---------- listening ---------- */

  const whole = (x, top) => (Number.isInteger(x) && x >= 0 && x <= top ? x : 0),
    real = (x, a, b, d) => (typeof x === 'number' && x >= a && x <= b ? x : d);
  // What another page says about itself. None of it is taken on trust.
  function read(s) {
    const f = {},
      g = s.flats && typeof s.flats === 'object' ? s.flats : {},
      b = s.ball;
    for (const id of IDS) {
      const e = g[id];
      if (Array.isArray(e)) f[id] = [whole(e[0], 1e6), e[1] ? 1 : 0, real(e[2], 0, 1e11, 0)];
    }
    return {
      night: whole(s.night, 1e6),
      home: s.home === true,
      flats: f,
      at: real(s.at, 0, 1, 0.5),
      coat: whole(s.coat, QH.COATS.length - 1),
      since: real(s.since, 0, 1e15, 0),
      ball:
        Array.isArray(b) && (b[1] === 'flat' ? IDS.includes(b[2]) : b[1] === 'peer' || b[1] === 'air')
          ? {
              n: whole(b[0], 1e9),
              kind: b[1],
              ref: String(b[2]),
              x: real(b[3], -200, 200, 0),
              y: real(b[4], -200, 200, 0),
              T: real(b[5], 0, 1e11, 0)
            }
          : null
    };
  }
  // Their night is finished: they have gone in, or they left the page open and wandered off.
  const over = (s) => s.home || (IDS.every((id) => s.flats[id] && s.flats[id][1]) && latest(s.flats) < clock() - 60);

  function hear(peers) {
    const here = new Set();
    for (const p of peers) {
      if (p.sameTab) {
        me = p.peer;
        continue;
      }
      const s = p.presence;
      if (p.kind !== 'viewer' || !s || typeof s.at !== 'number') continue;
      here.add(p.peer);
      if (raw.get(p.peer) === s) continue;
      raw.set(p.peer, s);
      const said = read(s);
      heard.set(p.peer, said);
      meet(p.peer, said);
    }
    for (const k of [...heard.keys()])
      if (!here.has(k)) {
        heard.delete(k);
        raw.delete(k);
      }
    dress();
    merge();
  }

  /* ---------- the lights ---------- */

  function merge() {
    if (H.phase() !== 'night') return;
    let best = -1,
      done = -1,
      changed = false;
    for (const s of heard.values())
      if (over(s)) done = max(done, s.night);
      else best = max(best, s.night);
    if (best > night) {
      night = best;
      flats = fresh();
      changed = true;
    } else if (done >= night) {
      night = done + 1;
      changed = true;
    }
    for (const s of heard.values())
      if (s.night === night && !over(s))
        for (const id of IDS)
          if (s.flats[id] && newer(s.flats[id], flats[id])) {
            flats[id] = s.flats[id];
            changed = true;
          }
    if (changed) {
      apply();
      publish(0.8);
    }
  }
  // Make the house look the way we all think it does.
  function apply() {
    const t = clock();
    let i = 0;
    for (const id of H.stage.L.order) {
      const [, on, T] = flats[id];
      if (!!on === H.perf.awake.has(id)) continue;
      if (on) H.light(id, T > t - 1.5 && T < t + 2.5 ? T : t + 0.4 + 0.08 * i++, true);
      else H.dim(id, t, i++ % 3 > 0, true);
    }
  }
  function toggled(id, on, T) {
    flats[id] = [flats[id][0] + 1, on ? 1 : 0, T];
    publish();
  }
  // When the last of them woke up, as everybody will remember it.
  function last(T) {
    const t = clock(),
      m = latest(flats);
    return m > t - 60 && m < t + 5 ? m : T;
  }
  // Another night. Somebody else's if there is one going on, or else a new one.
  function anew() {
    let best = -1,
      done = night;
    for (const s of heard.values())
      if (over(s)) done = max(done, s.night);
      else best = max(best, s.night);
    home = false;
    night = best > night ? best : done + 1;
    flats = fresh();
    publish();
    for (const s of heard.values())
      if (s.night === night && !over(s)) for (const id of IDS) if (s.flats[id] && newer(s.flats[id], flats[id])) flats[id] = s.flats[id];
  }

  /* ---------- the people ---------- */

  function meet(k, s) {
    const st = H.street,
      land = H.stage.L;
    let o = st.others.get(k);
    if (!o) {
      const r = QH.hash(k.length * 31 + k.charCodeAt(0) * 7 + k.charCodeAt(k.length - 1), k.charCodeAt(k.length >> 1), 5);
      o = {
        x: s.at * land.W,
        y: 0,
        off: r * 22 - 9,
        goal: 0,
        dir: 0,
        thrown: -9,
        side: r > 0.5 ? 1 : -1,
        walk: 0,
        moving: 0,
        gone: s.home ? 1 : 0,
        inside: s.home,
        fade: 0,
        size: 1,
        k: r * 7,
        n: s.ball ? s.ball.n : 0
      };
      o.y = land.GY + 58 + o.off;
      st.others.set(k, o);
      if (!s.home) company = 1;
    }
    o.coat = QH.COATS[s.coat];
    if (s.home && !o.inside) {
      o.inside = true;
      st.goIn(o, clock() + o.k * 0.1);
    }
    if (!s.home) {
      if (o.inside) Object.assign(o, { inside: false, home: 0, pace: 0, gone: 0, fade: 0, size: 1, x: s.at * land.W, y: land.GY + 58 + o.off });
      o.goal = clamp(s.at, 0.03, 0.97) * land.W;
    }
    const b = s.ball;
    if (b && b.n !== o.n) {
      o.n = b.n;
      if (!o.inside) H.incoming(k, o, b, b.ref === me);
    }
  }
  // Two people in the same coat: whoever came later goes and finds another one.
  function dress() {
    const all = [...heard.entries()];
    if (!all.some(([k, s]) => s.coat === coat && !over(s) && (s.since < since || (s.since === since && k < me)))) return;
    const worn = new Set(all.map(([, s]) => s.coat)),
      free = QH.COATS.findIndex((_, i) => !worn.has(i));
    if (free < 0) return;
    coat = free;
    H.street.you.coat = QH.COATS[coat];
    publish();
  }
  function threw(kind, ref, x, y, T) {
    ball = [++thrown, kind, ref, round(x * 1000) / 1000, round(y * 1000) / 1000, round(T * 1000) / 1000];
    publish();
  }

  /* ---------- talking ---------- */

  function publish(wait) {
    const t = clock() + (wait || 0);
    due = due ? min(due, t) : t;
  }
  function send() {
    if (!room) return;
    const f = {};
    for (const id of IDS) f[id] = [flats[id][0], flats[id][1], round(flats[id][2] * 1000) / 1000];
    try {
      Promise.resolve(room.presence({ night, home, flats: f, at: round((H.street.you.goal / H.stage.L.W) * 1000) / 1000, coat, since, ball })).catch(
        () => {}
      );
    } catch (e) {
      /* on our own after all */
    }
  }

  function step(t, dt) {
    const st = H.street,
      you = st.you;
    const L = H.stage.L;
    for (const [k, o] of st.others) {
      const s = heard.get(k);
      o.fade = clamp(o.fade + (s ? dt : -dt) / 0.8, 0, 1);
      if (!s && !o.fade) st.others.delete(k);
    }
    if (heard.size) quiet = t;
    if (company === 1 && H.phase() === 'night') {
      company = 2;
      st.tag = t + 7;
      H.say('other', 7);
    } else if (company === 2 && t - quiet > 3) {
      company = 0;
      if (H.phase() === 'night') H.say('alone', 6);
    }
    // Don't stand in anybody.
    if (!you.home && !you.moving && t - you.thrown > 1.4)
      for (const [k, o] of st.others)
        if (!o.inside && k < me && abs(o.goal - you.goal) < 30) {
          you.goal += you.goal > L.W * 0.7 || (you.goal < o.goal && you.goal > L.W * 0.25) ? -38 : 38;
          you.wait = 0;
          publish();
          break;
        }
    if (due && t >= due) {
      due = 0;
      send();
    }
  }

  QH.together = {
    toggled,
    last,
    anew,
    apply,
    threw,
    step,
    wentIn() {
      home = true;
      publish();
    },
    get state() {
      return { night, flats, home, coat, me, connected: !!room, others: heard.size };
    },
    async join(hooks) {
      H = hooks;
      const t = clock();
      for (const id of IDS) if (H.perf.awake.has(id) !== !!flats[id][1]) flats[id] = [1, H.perf.awake.has(id) ? 1 : 0, t];
      try {
        const r = window.claude && window.claude.use ? await window.claude.use('room') : null;
        if (!r) return;
        room = r;
        r.onPeers(
          (c) => {
            try {
              hear(c.peers);
            } catch (e) {
              console.warn('quiet hours:', e);
            }
          },
          () => {
            room = null;
            hear([]);
          }
        );
        publish(0.2);
      } catch (e) {
        room = null;
      }
    }
  };
})();
