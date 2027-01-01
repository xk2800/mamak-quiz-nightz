# Mamak Quiz Night

A Malaysian party quiz board for a TV or laptop. Six cheeky categories, 30 questions from 200 to 1000 points, and a sip count on every tile if you're playing it as a drinking game.

## Categories

- **Teh Tarik Theory:** mamak food and drink trivia
- **Scam or Legit?:** real Malaysian headlines mixed with made-up ones
- **Jalan Sesak:** Malaysian geography and highways
- **Ringgit Rollercoaster:** what things cost in 2000 vs now
- **Git Push --Force:** tech and coding trivia
- **Kena Bagi Chop:** government office and adulting questions

## How to play

1. Set the number of players (1 to 8) at the top and type in everyone's names.
2. Pick a tile. The question opens full screen.
3. Press **Show answer**, then give or take the tile's points from whoever answered.
4. Press **Back to board** and the tile greys out. **Put tile back** reopens it if you opened the wrong one.
5. Use the −100 and +100 buttons under each player to fix scores.

Sips per tile: 200 = 1 sip, 400 and 600 = 2 sips, 800 and 1000 = 3 sips.

The game saves in your browser, so a refresh doesn't lose scores. **Reset game** (tap twice) clears scores and tiles but keeps the names. On the laptop, press Esc to go back to the board or A to show the answer.

## Laptop controls, TV shows the board

Press **Open TV board** on the laptop. It opens a second tab that shows only the board, the open question, revealed answers and scores, with no buttons. The laptop tab keeps every control, and while the TV board is connected it also shows you the answer before you reveal it. The two tabs stay in sync in the same browser, so a refresh on either side doesn't lose the game.

To get the TV board onto the TV:

- **Chromecast or Google TV:** in Chrome, drag the TV board tab into its own window, open Chrome's menu, choose **Cast, save and share** then **Cast**, pick your TV, and set **Sources** to **Cast tab**. Keep playing from the laptop tab.
- **HDMI cable:** set the TV as an extended display (not mirrored), drag the TV board window onto it and press **Full screen** there.

The two tabs only sync when the game is opened from a web address, so use a local server or a static host (below) rather than double-clicking the file.

## Running it

It's one self-contained `index.html` with no build step. Serve the folder as a static site, for example:

```
python3 -m http.server 8000
```

then open http://localhost:8000 in Chrome. Any static host works too, such as GitHub Pages.

## Notes

Prices in Ringgit Rollercoaster are rough and were checked in late December 2026. The fake headlines in Scam or Legit? were made up for the game.
