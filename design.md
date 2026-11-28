
# Chess — Design

A browser chess game with three ways to play: against the computer, against a friend online through a shared link, or two players on one device. No sign-up. It's built with React and TypeScript and deployed as a static site on GitHub Pages.

---

## 1. What the game can do

### Before playing

- **Characters.** On first visit, the player picks one of 8 characters (Akira, Dante, Kael, Kairo, Mira, Razen, Ryo, Zev) or presses *Surprise me*. The character is their face and name in every game and is saved on the device. It can be changed from the header, but only between games.
- **Board themes.** *Classic* (cream and green) and *Walnut* (wood tones). The choice is saved on the device and also changes the colors of the whole app.

### Mode 1: Play the computer

- Six levels, powered by Stockfish 19 (lite, single-threaded) running in a Web Worker:
  | Level        | Strength         | Character |
  | ------------ | ---------------- | --------- |
  | Beginner     | Skill 0, depth 1 | Ryo       |
  | Casual       | Skill 5, depth 4 | Mira      |
  | Intermediate | ~1600 Elo        | Dante     |
  | Advanced     | ~2000 Elo        | Kael      |
  | Master       | ~2600 Elo        | Zev       |
  | Maximum      | Full strength    | Razen     |
- Play as White, Black or Random.
- The computer waits 0.9–2.2 s before moving so replies feel natural (`THINK_MS`).
- **Undo** takes back your move and the computer's reply.
- **Draw offers.** The computer refuses before 20 half-moves (`DRAW_MIN_PLIES`). After that it accepts only if it isn't ahead by more than 30 centipawns (`DRAW_ACCEPT_CP`), judged by a 0.5 s evaluation.
- **Rematch** swaps colors.

### Mode 2: Play a friend online

- The host picks a color (White, Black or Random) and gets a link like `https://<site>/?game=k7f3q9mx`, with *Copy link* and the system *Share…* sheet where available.
- The friend opens the link. If they have no character yet, they pick one first, then join automatically.
- Moves appear on both screens in real time.
- **Refresh-safe.** Reloading puts a player back in the same seat and position.
- **Presence.** The opponent's strip shows *Offline* when their connection drops.
- **Resign** and **draw offers** are available on either player's turn. A declined offer is reported to the player who offered it.
- **Rematch** happens when both players ask. A new game opens for both with colors swapped.
- If a third person opens a link after both seats are taken, they see *This game is full*. An unknown link shows *Game not found*.
- No visible account. Each browser gets a hidden anonymous Firebase identity.

### Mode 3: Pass and play

- Two players on one device, with no network needed once the page has loaded.
- *Flip board* button and *Flip board after each move* toggle.
- Undo, draw offer (the other player accepts or declines in a dialog), and resign.

### On every board

- Drag-and-drop or click-to-move.
- Legal-move dots and capture rings (can be turned off with *Show legal moves*).
- Highlights for the selected square, the last move, and a king in check.
- On checkmate, *Winner* and *Checkmate* badges appear on both kings, then the result dialog opens.
- Promotion picker showing the four piece choices in the current piece set.
- Player strips with avatar, name, role, captured pieces and material lead (+N), plus a turn indicator.
- Move list in SAN, with an *i* button explaining en passant whenever one is played.
- Detected endings: checkmate, stalemate, insufficient material, threefold repetition, the 50-move rule, resignation and agreed draw.
- Result dialog with Rematch, New game, *Copy PGN* (with headers for players, date and result) and *Back to board*.
- Leaving a game in progress asks for confirmation.

### Accessibility and layout

- Dialogs focus their safe option, close with Escape, and use `alertdialog` and `dialog` roles.
- Respects `prefers-reduced-motion`: the checkmate pop-ups are skipped.
- Responsive: below 900 px wide, the board sits above the side panel. Text scales with the window.

---

## 2. Tech stack

| Area                      | Choice                                                             |
| ------------------------- | ------------------------------------------------------------------ |
| UI                        | React 19 + TypeScript, built with Vite                             |
| Rules and move validation | `chess.js`                                                       |
| Board                     | `react-chessboard`                                               |
| Engine                    | Stockfish 19 lite (WASM) in a Web Worker, spoken to over UCI       |
| Online                    | Firebase Realtime Database + Firebase anonymous sign-in            |
| Hosting                   | GitHub Pages, deployed by GitHub Actions on every push to `main` |

Credits shown in the footer: pieces by Toan Hoang (MIT), engine Stockfish (GPL-3.0).

---

## 3. Code structure

```
src/
  main.tsx            Entry point
  App.tsx             Screens and navigation, theme and character state, online links
  config.ts           App name, computer think time, draw-offer thresholds

  Home.tsx            Mode cards
  Setup.tsx           Computer: level and color
  OnlineSetup.tsx     Online: color choice, creates the game
  OnlineRoom.tsx      Online: join, waiting/share screen, presence, rematch switch
  ChooseCharacter.tsx Character picker

  Game.tsx            The board and side panel for all three modes
  PlayerStrip.tsx     Avatar, name, captured pieces, turn dot
  GameOverDialog.tsx  Result and next actions
  ConfirmDialog.tsx   Generic confirm dialog
  InfoDialog.tsx      Information card (en passant)
  Avatar.tsx          Round portrait

  engine.ts           Stockfish wrapper: bestMove(), evaluate()
  levels.ts           The six computer levels
  characters.ts       The eight characters
  players.ts          Saved character, opponent selection
  themes.ts           Board themes and piece sets
  pieces.tsx          Piece image renderers

  online.ts           Firebase: create, join, watch, moves, presence, draw, resign, rematch
  links.ts            Share link and ?game= URL helpers (no Firebase, so the main bundle stays small)

  index.css           All styles
public/
  avatars/            Character portraits
  pieces/jupiter/     Classic piece set
  pieces/juno/        Walnut piece set
  engine/             Stockfish worker and WASM
.github/workflows/    Build and deploy to GitHub Pages
```

### Screens (`App.tsx`)

`home` → `setup` → `computer`
`home` → `pass`
`home` → `online-setup` → `online`
Opening a `?game=` link → `online` (after the character picker on first visit)

`OnlineSetup`, `OnlineRoom` and Firebase are lazy-loaded, so they're downloaded only when the online mode is used.

### `Game.tsx` in each mode

- `mode`: `'pass' | 'computer' | 'online'`.
- `fixedSide` (computer or online) means the player controls one color and the board faces that color.
- In online mode, `Game` does not import Firebase. `OnlineRoom` passes in the shared state and an `actions` object (`sendMove`, `resign`, `offerDraw`, `answerDraw`, `requestRematch`).

---

## 4. Online mode in detail

### Data model (`/games/{id}`)

| Field                | Meaning                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------- |
| `createdAt`        | Server timestamp                                                                             |
| `host`             | Creator's anonymous uid                                                                      |
| `white`, `black` | `{ uid, character }`, or missing while the seat is open                                    |
| `moves/{n}`        | Move *n* in UCI form (`e2e4`, `e7e8q`); even *n* = White, odd = Black                |
| `drawOffer`        | `'w'` or `'b'` while an offer is open                                                    |
| `result`           | `{ kind: 'resign', loser }` or `{ kind: 'agreed' }`; the board decides all other endings |
| `rematch/{w,b}`    | `true` when that player asked for a rematch                                                |
| `online/{w,b}`     | Presence, set to `false` by the server on disconnect                                       |
| `next`             | ID of the rematch game                                                                       |
| `prev`             | ID of the game this rematch came from                                                        |

Game IDs are 8 characters from `abcdefghjkmnpqrstuvwxyz23456789`, a set without look-alike characters.

### Lifecycle

1. **Create.** The host signs in anonymously and writes the game with their seat filled.
2. **Join.** The visitor reads the game. If their uid already holds a seat, they get it back. Otherwise they claim the open seat, or see *full*.
3. **Play.** A move is applied locally, then written to `moves/{n}`. Both clients listen to the game and replay any new moves. If a write is rejected, the board resyncs from the server.
4. **End.** Checkmate or a draw rule on the board, or `result` from resign or an agreed draw.
5. **Rematch.** When both flags are set, White's client creates a new game with seats swapped and writes `next`. Both clients move to it.

### Security rules (enforced by Firebase)

- Anyone with the link can read a game. Nobody can list games.
- A game can only be created by the uid named as `host`.
- Each seat can be claimed once, by the person claiming it, and nobody can hold both seats.
- Move *n* can be written once, only by the player whose turn it is, only after both players have joined and before a result exists, and only in UCI format.
- A player can only resign for themselves, and can only accept a draw offered by the other side.
- Presence and rematch flags are writable only by their owner. `next` is writable once, by White.

### Configuration

Five build-time variables, read from `.env.local` locally and from GitHub repository Variables in CI:
`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_DATABASE_URL`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
These values are public by design; the security rules protect the data. Firebase starts only when online mode is used, so the other modes work even without this configuration.

---

## 5. What is saved where

| Data                             | Where                                  |
| -------------------------------- | -------------------------------------- |
| Chosen character                 | `localStorage` key `player`        |
| Board theme                      | `localStorage` key `theme`         |
| Anonymous online identity        | Firebase Auth (IndexedDB), per browser |
| Online games                     | Firebase Realtime Database             |
| Computer and pass-and-play games | Memory only, lost on refresh           |

---

## 6. Known limitations

- **Home page wording.** The note "Your games are saved on this device" is not accurate yet: computer and pass-and-play games are lost on refresh.
- **"Works offline"** for pass and play holds only once the page is loaded. There is no service worker, so it can't be opened from scratch without a connection.
- **No clocks** in any mode.
- **Online moves are not checked for legality on the server.** The rules check whose turn it is and the format; a tampered client could write an illegal move, which the other client then stops at.
- **Online games are never deleted** from the database.
- **Abandoned games.** If an opponent leaves for good, the game stays open with no way to claim the win.
- **Rematch depends on White.** If White closes the page after asking, the rematch game is never created.
- **No spectators.** A third visitor is turned away.
- **One identity per browser.** Two normal tabs in the same browser are the same player (use a private window to test).
- **Draw offers stay open** until answered, even after more moves.
- **Leftovers from the Vite template:** `App.css` is unused, and `README.md` is still the template text.
