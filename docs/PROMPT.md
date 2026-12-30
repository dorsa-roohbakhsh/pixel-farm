# The prompt

Paste one of these into Claude Code, for example the Code tab in the Claude app on your Mac. Normal chat cannot install things on your Mac. You need macOS 13 or newer.

| | Exactly this farm | Build your own |
|---|---|---|
| Result | The same farm as in the picture | Very close, a little different every time |
| Uses the files in this repository | Yes | No |

## Exactly this farm

```text
Put the app "Pixel Farm" on my Mac desktop. The finished files are here: https://github.com/dorsa-roohbakhsh/pixel-farm

It is a farm game that sits behind my windows. Files on my Desktop lie on the grass, and I carry them to a building to file them. I want exactly this farm, so use the files as they are. Do not redesign or rewrite anything.

I may be a beginner. Speak my language, use short simple sentences, and do the technical steps yourself.

1. Check that this is a Mac with macOS 13 or newer, and that Apple's Command Line Tools are installed (xcode-select -p). If they are missing, run xcode-select --install, tell me which button to click, and wait until it is done.

2. Download the files into a new folder, ~/pixel-farm. Read README.md, install.sh and app/main.swift before you run anything. Tell me in two or three sentences what the app can touch on my Mac.

3. Ask me two questions and wait for my answers:
   - What should the farm dog be called?
   - Should the old folders on my Desktop go into one folder, so the farm starts clean?

4. Only if I say yes to the second question: move the folders from my Desktop into ~/Farm/Documents/Old Desktop. Leave single files where they are, because they are the first things I will carry. Never delete or overwrite anything. Leave out anything that is open in an app or is the folder you are working in. If my screenshot app saves into a folder on the Desktop, leave that folder there, move only what is inside it, and add its path to "inboxes" in ~/Library/Application Support/PixelFarm/config.json. If my Desktop is synced with iCloud, tell me what that means and ask again before you move anything. Save a list of every move, and count the files before and after.

5. Run bash install.sh --dog "NAME" with the name I chose. If the build fails, show me the error and fix only what is needed to build.

6. macOS will ask for access to my Desktop. Tell me to read it and choose Allow myself. Do not click it for me.

7. Check that it works: the app is running, and ~/Farm has the folders Myself, Work, Documents, Study and Screenshots. Make one test file on my Desktop, ask me if I see it land on the grass, then remove that test file.

8. End with a short guide: how to walk, carry a file, pet an animal, water today's plant and open the shop, where my files are now, how to undo a move, and how to remove the farm.

Do not change any system settings and do not turn on "Open at login". I can do that from the leaf in the menu bar.
```

## Build your own from scratch

```text
Build me a pixel-art farm game that is my real Mac desktop. Files on my Desktop lie on the grass, and I walk a little farmer around and carry each file to a building, which really moves it into a folder. Speak my language and keep it simple. Work in ~/pixel-farm. Ask me first what the farm dog should be called.

ART
Draw everything yourself in code, pixel by pixel. No image files, no emoji, nothing copied from an existing game. Use one low-resolution canvas, about 620 pixels wide, scaled up by a whole number with smoothing off, so every pixel on screen has the same size. Light comes from the top left. Every sprite has soft shading in 4 to 6 steps, a dark plum edge instead of black, and a flat shadow on the ground.
Colors, dark to light:
grass #3d7a44 #4f9447 #67ad4c #80c153 #a0d361 / leaves #1c4240 #265c45 #357a48 #52994a #7dba50 #b4d963 / pine #16353f #1d4d4a #2a6a52 #3f8a5a #69ab62 / wood #43262a #643a30 #8a5637 #b27a43 #d5a35a #efcb82 / barn red #5a1f35 #86293a #b23c3e #d25a48 #e98660 / roof blue #24305c #304c86 #4273ab #639fc8 #97cbdc / path #6f4634 #946241 #b58253 #cfa06a #e3bd86 / soil #432a2f #5b3a35 #75503f #8f684c / water #255d92 #3480b3 #4fa6cd #80cfe0 / cream #a87c62 #cfa67d #eacb9a #f7e4bd #fff5da / gold #c47a2c #eeaf3c #fbdb62 / ink #2a1c33
Fonts: Pixelify Sans for titles and signs, Jersey 15 for numbers and small text. Save them in the project so nothing loads from the internet.

THE MAP, seen from the front and slightly above
- Top edge: a dense forest, three rows of round trees, apple trees and pines.
- Upper left: a cream cottage with a blue shingle roof, red door, climbing plant and chimney smoke. Sign: Myself.
- Upper middle-left: a stone windmill with an orange roof, a blue door and turning sails. Sign: Work.
- Upper middle-right: a big red barn with white trim, crossed doors and a hay window. Hay bales beside it. Sign: Documents.
- Right: a huge oak with a round window, a purple door in the trunk and a pile of books. Sign: Study.
- Lower left: a small chicken coop with a red roof and a ramp. Sign: Screenshots.
- Center: a fenced vegetable field that is this month's calendar. Seven columns with S M T W T F S on top, one tile per day with its number. Past days are full-grown plants (pumpkin, sunflower, pink tulip, yellow tulip, carrot, berry bush), today is a young plant with a blinking gold frame, future days are seeds.
- Lower right: a pond with a stone edge and sparkles. Winding dirt paths join every door. Add bushes, wild flowers, street lamps and a wooden notice board left of the field.

WHO LIVES THERE
A farmer with a straw hat and blue overalls, with walk animations in four directions and a pose with both arms up for carrying. My dog follows the farmer and sits down when we stop. Two cows (Biscuit, Domino), a horse (Comet), three sheep (Pillow, Cloud, Mochi), two hens (Peanut, Marble) and two chicks (Pip, Pop). They wander near their own place, eat, and never walk through things.

HOW IT PLAYS
- Click the grass to walk there around obstacles (A* path finding), or use arrow keys / WASD. Space does the nearest thing.
- Click a file: the farmer walks to it and lifts it overhead. Click a building: the farmer walks to the door and files it. Five coins, sparkles, and the building hops. Only one file at a time. If my hands are full, say "Your hands are full. Bring this one to a building first." Dragging a file onto a building works too. Escape puts the file down.
- Click a building with empty hands to open a wooden window with its files. Double-click a file to open it.
- Petting an animal shows its name, a heart, a small hop and a soft sound. Once a day cows give milk, sheep wool and the horse a horseshoe, five coins each. Hens lay eggs worth two coins.
- Watering today's plant makes it grow and gives ten coins.
- Today list, top left: Water today's plant, Carry files home 0/2, Pet the animals 0/3. Each finished line gives ten coins, all three give twenty more.
- Farm shop at the notice board: beehive 25, scarecrow 30, two ducks for the pond 40, garden lamps 45, blossom trees 50, black sheep 60. What I buy appears on the farm and stays.
- Top right: a clock panel with time, date, coins, a sound button and a sun that switches to night with warm light in the windows, lamps and fireflies. Bottom: a wooden dock with pixel icons that open the real apps, and a basket that is the Trash.
- Make all sounds with Web Audio, short and quiet. Start with 15 coins. Save everything.

THE MAC APP
- The game is plain HTML, CSS and JavaScript, no build step. Around it, write one small Swift file with a borderless WKWebView window, compiled with swiftc. Window level: desktop icon level plus one, so it covers the Finder icons and stays behind every other window. It joins all Spaces, stays out of the Dock and Command-Tab, and accepts the first click.
- Keep the height of the real menu bar free at the top. If the real Dock is always visible, stop above it.
- Everything loose on ~/Desktop lies on the grass: photos for images, scrolls for documents, chests for folders. At most the 40 newest, never on top of a building, and each keeps its place. New files fall from the sky within a second. Hide unfinished downloads. Hovering shows the name and a real preview (QuickLook).
- The buildings are the folders ~/Farm/Myself, Work, Documents, Study and Screenshots.
- Moving a file must be safe: never overwrite (add a number instead), only touch the Desktop and ~/Farm, use the macOS Trash and never delete, write every move to a log, and show an Undo button after each move. If a move fails, the file goes back on the grass with a clear message.
- A leaf in the menu bar: show or hide the farm, open the farm folders, undo the last move, open at login (off by default), quit.
- Save battery: full speed only while I play, about 15 frames a second when I do not, and stop completely while windows cover the farm. When the day changes, today's plant and list start fresh.

HOW TO WORK
1. Draw a sheet with all sprites first and look at it. Redraw whatever is not clear at a glance.
2. Build the farm in the browser with sample files and play it yourself: carry, drag, pet, water, shop, night.
3. Build the Mac app and test it with a temporary Desktop folder, not my real files. Test two files with the same name, Undo and the Trash.
4. Then install it to ~/Applications and start it. macOS will ask for access to my Desktop: tell me to choose Allow myself.
5. Finish with a short guide in simple words. Do not move the files that are already on my Desktop unless I ask.
```
