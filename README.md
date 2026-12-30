# Pixel Farm

A small farm game that is your Mac desktop. Files on the Desktop lie on the grass. Pick one up, walk it to a building, and it really moves into that folder.

![A pixel-art farm on a Mac desktop, with a farmer carrying a file to a red barn](media/farm.png)

## Install

**The easy way:** paste the first prompt in [docs/PROMPT.md](docs/PROMPT.md) into Claude Code. It installs the farm and explains each step.

**By hand:** You need a Mac with macOS 13 or newer and Apple's free Command Line Tools (`xcode-select --install`).

```bash
git clone https://github.com/dorsa-roohbakhsh/pixel-farm.git
cd pixel-farm
bash install.sh --dog Rex
```

The app is built on your own Mac and goes to `~/Applications/Pixel Farm.app`. macOS asks once for access to your Desktop: choose Allow, or the farm stays empty.

## Play

- Click the grass or use the arrow keys / WASD to walk. Space does the nearest thing.
- Click a file, then a building, to carry it. Or drag the file there. One file at a time. Escape puts it down.
- Double-click a file or a building to open it. Hover over a file to see a preview.
- Pet animals, collect milk, wool and eggs, water today's plant on the calendar.
- The notice board is the Farm shop. The sun turns day into night.
- The leaf in the menu bar: hide the farm, undo the last move, open at login, quit.

## Your files

| Building | Folder |
|---|---|
| Cottage | `~/Farm/Myself` |
| Windmill | `~/Farm/Work` |
| Red barn | `~/Farm/Documents` |
| Tree house | `~/Farm/Study` |
| Chicken coop | `~/Farm/Screenshots` |

- Nothing is overwritten: a second `Resume.pdf` becomes `Resume 2.pdf`.
- The basket in the Dock is the normal macOS Trash.
- Every move is written to `~/Library/Application Support/PixelFarm/moves.log`.
- The farm shows the 40 newest things on the Desktop. The app never goes online.

Settings are in `~/Library/Application Support/PixelFarm/config.json`: the dog's name, and `inboxes`, extra folders whose files should also land on the grass (for example the folder your screenshot app saves to).

Remove it with `bash uninstall.sh`. Your files stay in `~/Farm`.

## Inside

- `web/`: the game. `sprites.js` and `icons.js` draw every picture in code, `game.js` is the farm, `game.css` the panels. Open it in a browser with `python3 -m http.server 4501 --directory web` to play with sample files.
- `app/main.swift`: the window behind your other windows, and the only code that touches files.
- `tools/`: draws the sprite sheet and the app icon.

All pixel art is original. Fonts: Pixelify Sans and Jersey 15, [SIL Open Font License](web/fonts/OFL.txt).
