#!/bin/sh
# Joins the flats into one script for the page.
cd "$(dirname "$0")"
{ cat <<'JS'
/* Quiet Hours: who does what, and when.

   The pictures come out of a miniature puppet theatre (see art/ in the project).
   Every flat has a resting picture and a few layers of poses laid over it; this
   file only decides which pose is up, by asking the Reader what is being played.
     pose(s, put)  put('layer', number) for every layer that is not at rest
     air(c, s)     steam, light, notes: drawn on top
     dark(c, s)    what can be made out when the lamp is off
     gag           what happens when you lean in and tap */
(function (root) {
  'use strict';
  const QH = root.QH,
    P = QH.P,
    h = QH.hash;
  const { lerp, clamp, ease, TAU } = P;
  const { sin, cos, PI, abs, min, max, floor, exp } = Math;
  QH.rooms = {};
  QH.flat = (id, o) => (QH.rooms[id] = o);
JS
for f in flats/*.js; do echo; sed 's/^/  /' "$f" | sed 's/[ ]*$//'; done
echo "})(typeof window !== 'undefined' ? window : globalThis);"; } > "${1:-../../../public/quiet-hours/js/flats.js}"
