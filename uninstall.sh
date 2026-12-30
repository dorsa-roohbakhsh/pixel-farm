#!/bin/bash
# Removes the app and its saved game. Your files stay in ~/Farm.
pkill -x PixelFarm 2>/dev/null || true
rm -rf "$HOME/Applications/Pixel Farm.app" "$HOME/Library/Application Support/PixelFarm"
echo "Pixel Farm is removed. Your files are still in ~/Farm."
