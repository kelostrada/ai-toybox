#!/bin/sh
# Everything the house needs, in pieces, so that other people get their turn at Blender in between.
cd "$(dirname "$0")"
for k in wide tall; do
  ./blender.sh outside.py $k --job house "$@"; ./blender.sh outside.py $k --job ground "$@"
  for r in 0 1 2 3 4 5; do ./blender.sh outside.py $k --job spill$r "$@"; done
  ./blender.sh outside.py $k --job lamps "$@"
done
echo "## house final done"
