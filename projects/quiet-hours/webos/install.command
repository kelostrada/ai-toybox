#!/bin/zsh -f
# Run in Terminal or double-click in Finder. Pair only through LG's own CLI.
set -eu
installer=${0:A}
cd -- "${installer:h}"
if ! command -v node >/dev/null; then
  path=(/opt/homebrew/bin /usr/local/bin "$HOME"/.nvm/versions/node/*/bin(NOn) $path)
fi
if ! command -v ares-package >/dev/null; then
  if [[ "${1-}" == --with-cli ]] || ! command -v npm >/dev/null; then
    print -u2 'Install Node.js 20 or newer with npm, then open this installer again.'
    exit 1
  fi
  print "Loading LG’s webOS CLI with npm…"
  exec npm exec --yes --package=@webos-tools/cli@3.2.6 -- /bin/zsh -f "$installer" --with-cli
fi

app=pl.kelostrada.quiethours
version=$(node -p "require('./appinfo.json').version")
ipk="build/${app}_${version}_all.ipk"
[[ -s "$ipk" ]] || node build.mjs

print "Quiet Hours   ·   Install on LG TV"
print "Open Developer Mode on the TV. Leave Dev Mode on."
print "For first-time pairing, turn on Key Server. Type the passphrase only at LG’s prompt."
read -r 'ip?TV IPv4 address shown in Developer Mode (Return to cancel): '
[[ -n "$ip" ]] || exit 0
if ! node -e "process.exit(require('node:net').isIPv4(process.argv[1]) ? 0 : 1)" -- "$ip"; then
  print -u2 'Please use the IPv4 address displayed on your TV.'
  exit 1
fi

# Reuse a working pairing, without changing the default or replacing other keys.
profiles=$(ares-setup-device --list)
device=$(awk -v target="prisoner@$ip:9922" '$2==target || $3==target {print $1; exit}' <<< "$profiles")
if [[ -z "$device" ]] || ! ares-device --device "$device" --system-info >/dev/null 2>&1; then
  device="quiet-hours-${ip//./-}"
  if ! awk -v name="$device" -v target="prisoner@$ip:9922" '$1==name && ($2==target || $3==target) {found=1} END {exit !found}' <<< "$profiles"; then
    ares-setup-device --add "$device" --info "host=$ip" --info port=9922 --info username=prisoner --info default=false >/dev/null
  fi
  ares-novacom --device "$device" --getkey
  ares-device --device "$device" --system-info >/dev/null
fi
ares-install --device "$device" "$ipk"
print "Installed. Turn off Key Server and open Quiet Hours from LG Home."
