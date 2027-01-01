#!/bin/sh
set -eu
cd "$(dirname "$0")/../../public/first-moves"

# Fill the corners of the tab icon so the phone can apply its own shape.
render_icon() {
  size=$1
  inset=$2
  rsvg-convert --background-color='#184e3a' \
    --page-width="$size" --page-height="$size" --left="$inset" --top="$inset" \
    --width="$((size - 2 * inset))" --output="$3" icon.svg
}

render_icon 180 9 apple-touch-icon.png
render_icon 192 10 icon-192.png
render_icon 512 26 icon-512.png
# Keep the knight and star inside the central 80% diameter safe circle.
render_icon 512 68 icon-maskable-512.png
