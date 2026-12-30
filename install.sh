#!/bin/bash
# Builds Pixel Farm on this Mac and opens it. Nothing is downloaded and no password is needed.
#   bash install.sh              build, install in ~/Applications, open
#   bash install.sh --dog Rex    choose the dog's name
#   bash install.sh --no-open    build and install only
set -euo pipefail
cd "$(dirname "$0")"
dog=""; open_it=1; flags="${SWIFT_FLAGS:-}"
while [ $# -gt 0 ]; do case "$1" in
  --dog) dog="${2:-}"; shift 2;; --no-open) open_it=0; shift;; *) echo "Unknown option: $1"; exit 1;; esac; done

[ "$(uname)" = Darwin ] || { echo "Pixel Farm needs a Mac."; exit 1; }
[ "$(sw_vers -productVersion | cut -d. -f1)" -ge 13 ] || { echo "Pixel Farm needs macOS 13 or newer."; exit 1; }
xcode-select -p >/dev/null 2>&1 || { echo "First install Apple's free Command Line Tools: run  xcode-select --install  and then start this script again."; exit 1; }

apps="${PIXELFARM_APPS:-$HOME/Applications}"; app="$apps/Pixel Farm.app"; support="${PIXELFARM_SUPPORT:-$HOME/Library/Application Support/PixelFarm}"
build="$(mktemp -d)"; trap 'rm -rf "$build"' EXIT
new="$build/Pixel Farm.app"; mkdir -p "$new/Contents/MacOS" "$new/Contents/Resources" "$apps" "$support"
echo "Building..."
swiftc -O $flags app/main.swift -o "$new/Contents/MacOS/PixelFarm"
cp app/Info.plist "$new/Contents/Info.plist"; cp app/AppIcon.icns "$new/Contents/Resources/"; cp -R web "$new/Contents/Resources/web"
codesign --force --sign - "$new" 2>/dev/null

if [ ! -f "$support/config.json" ]; then printf '{"dog":"Pixel","inboxes":[]}\n' > "$support/config.json"; fi
if [ -n "$dog" ]; then python3 - "$support/config.json" "$dog" <<'P'
import json, sys
p, d = sys.argv[1:]; c = json.load(open(p)); c["dog"] = d; json.dump(c, open(p, "w"), ensure_ascii=False)
P
fi
[ $open_it = 1 ] && { pkill -x PixelFarm 2>/dev/null || true; sleep 1; }
rm -rf "$app"; mv "$new" "$app"
echo "Installed: $app"
[ $open_it = 1 ] && open "$app" && echo "The farm is on your desktop. If macOS asks for access to the Desktop folder, choose Allow." || true
