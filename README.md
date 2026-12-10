# Puka Puka Fight Helper

A fan-made helper for Puka Puka Fight, the board minigame in hololive Dreams. Find the level you are playing, and
[Fairy-Stockfish](https://github.com/fairy-stockfish/Fairy-Stockfish) chooses your moves while you copy the opponent's
moves from the game.

It covers the game's normal stages and its challenge levels. There is no free board editor, and multiplayer's starting
position is not offered: the helper is for the single-player levels only.

## Running it on your computer

You need [Python 3](https://www.python.org/). Download or clone this repository, then:

- **Windows:** double-click `start.bat`.
- **macOS, Linux:** run `python3 serve.py` in this folder.

It opens http://127.0.0.1:8792/ in your browser; close the window (or press Ctrl+C) to stop it. `--port` picks another
port and `--no-open` skips opening the browser. The server listens on this computer only and uses only Python's
standard library.

Opening `index.html` straight from the disk does not work: the engine runs in several threads, which browsers allow
only on pages served with cross-origin isolation.

## Licences and credits

- **This project** is licensed under the GNU General Public License v3.0 ([`LICENSE`](LICENSE)).
- **Fairy-Stockfish** by Fabian Fichter and contributors, here as fairy-stockfish-nnue.wasm 1.1.12, is licensed under
  the GPL-3.0 ([`engine/Copying.txt`](engine/Copying.txt), [`engine/AUTHORS`](engine/AUTHORS)). Its source code:
  [fairy-stockfish.wasm](https://github.com/fairy-stockfish/fairy-stockfish.wasm) and
  [Fairy-Stockfish](https://github.com/fairy-stockfish/Fairy-Stockfish).
- **coi-serviceworker** 0.1.7 by Guido Zuidhof and contributors is licensed under MIT
  ([`coi-serviceworker.LICENSE.txt`](coi-serviceworker.LICENSE.txt));
  [source](https://github.com/gzuidhof/coi-serviceworker).
- **The piece images, the diamond icon and the level layouts** come from hololive Dreams and belong to their owners.

This is an unofficial fan site and is not affiliated with or endorsed by COVER Corporation, QualiArts, Inc., or any
hololive talents. hololive Dreams and all related assets belong to their respective owners.
