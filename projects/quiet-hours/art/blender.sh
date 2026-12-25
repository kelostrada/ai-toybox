#!/bin/sh
# Runs shoot.py (or the script named first) in Blender. One at a time on this computer (the lock waits), and gently.
# Blender is looked for in $BLENDER, in the file .blender next to this one, on the path and in /Applications.
# A hiccup of the graphics card now and then kills it while it compiles shaders: try again up to three times.
here=$(cd "$(dirname "$0")" && pwd); tmp="${TMPDIR:-/tmp}"
script="$here/shoot.py"; case "$1" in *.py) script="$here/$1"; shift;; esac
app="${BLENDER:-$(cat "$here/.blender" 2>/dev/null || command -v blender || echo /Applications/Blender.app/Contents/MacOS/Blender)}"
[ -x "$app" ] || { echo "there is no Blender at $app: say where it is with BLENDER=..."; exit 1; }
wait_for_it() { if command -v lockf >/dev/null; then lockf -k /tmp/qh-blender.lock "$@"; elif command -v flock >/dev/null; then flock /tmp/qh-blender.lock "$@"; else "$@"; fi; }
n=0
while :; do
  log=$(mktemp "$tmp/qh-blender.XXXXXX")
  wait_for_it nice -n 10 "$app" -b --factory-startup -P "$script" -- "$@" > "$log" 2>&1
  grep -E "^##|Error|error:|Traceback|line [0-9]+" "$log" | grep -v "Metal"
  if grep -q "Blender quit" "$log"; then rm -f "$log"; exit 0; fi
  n=$((n+1)); [ $n -ge 3 ] && { echo "gave up"; tail -20 "$log"; exit 1; }
  echo "## Blender fell over, trying again"
done
