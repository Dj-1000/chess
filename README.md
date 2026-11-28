
# Chess

Play chess in the browser: against the computer, against a friend through a shared link, or with two players on one screen. No sign-up, nothing to install.

**▶ Play now:** https://dj-1000.github.io/chess/

<!-- Add a screenshot: save it as docs/screenshot.png and uncomment the line below -->

<!-- ![Chess home screen](docs/screenshot.png) -->

## Ways to play

| Mode                           | What it is                                                                             |
| ------------------------------ | -------------------------------------------------------------------------------------- |
| **Play the computer**    | Six levels, from Beginner to full-strength Stockfish. Choose White, Black or Random.   |
| **Play a friend online** | Create a game, send the link, and your friend joins with one click. No account needed. |
| **Pass and play**        | Two players, one device, with an optional board flip after each move.                  |

## Features

- Pick a character as your face and name in every game
- Two board themes: Classic and Walnut
- Drag-and-drop or click-to-move, with legal-move hints
- Highlights for the last move, check and checkmate
- Captured pieces and material lead for each player
- Undo, draw offers, resign and rematch
- All endings detected: checkmate, stalemate, insufficient material, threefold repetition, 50-move rule
- Copy the game as PGN to analyse elsewhere
- Online games survive a page refresh and show when your opponent disconnects
- Works on phones and desktops

## Tech stack

- [React](https://react.dev) + TypeScript, built with [Vite](https://vite.dev)
- [chess.js](https://github.com/jhlywa/chess.js) for the rules
- [react-chessboard](https://github.com/Clariity/react-chessboard) for the board
- [Stockfish](https://stockfishchess.org) 19 (WebAssembly) running in a Web Worker
- [Firebase](https://firebase.google.com) Realtime Database and anonymous sign-in for online play
- GitHub Pages, deployed with GitHub Actions

## Run it locally

You need Node.js 22.

```bash
git clone https://github.com/Dj-1000/chess.git
cd chess
npm ci
npm run dev
```

Open the address Vite prints (usually http://localhost:5173).

The computer and pass-and-play modes work straight away. Online play needs a Firebase project, described below.

### Set up online play

1. Create a project in the [Firebase console](https://console.firebase.google.com). Google Analytics isn't needed.
2. **Authentication → Sign-in method:** enable **Anonymous**.
3. **Realtime Database → Create database:** start in locked mode, then paste the contents of `database.rules.json` into the **Rules** tab and click **Publish**.
4. **Project settings → Your apps:** add a Web app and copy its config.
5. Create `.env.local` in the project root:

   ```bash
   VITE_FIREBASE_API_KEY=AIza...
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.<region>.firebasedatabase.app
   VITE_FIREBASE_PROJECT_ID=your-project
   VITE_FIREBASE_APP_ID=1:...:web:...
   ```
6. Restart `npm run dev`.

To test online play by yourself, use a normal window and a private window. Two normal tabs share the same player identity.

These Firebase values are public by design. They end up in the site's JavaScript, and the database rules are what protect the data.

## Deploy

Every push to `main` builds the site and publishes it to GitHub Pages (see `.github/workflows`).

For online play to work on the live site, add the same five values under **Settings → Secrets and variables → Actions → Variables**, using the same names. Enter the values without quotes.

## Project structure

```
src/
  App.tsx            Screens and navigation
  Game.tsx           Board and side panel, shared by all modes
  engine.ts          Stockfish wrapper
  online.ts          Firebase: create, join and play online games
  OnlineRoom.tsx     Online lobby, share link and game
  levels.ts          Computer levels
  characters.ts      Player characters
  themes.ts          Board themes
  config.ts          Computer think time and draw-offer settings
public/
  engine/            Stockfish
  pieces/            Piece images
  avatars/           Character portraits
```

More detail:

- [design.md](design.md): how everything works, including the online data model and security rules
- [next_steps.md](next_steps.md): the roadmap

## Credits

- Chess pieces by **Toan Hoang** (MIT license)
- Chess engine: **Stockfish** (GPL-3.0)

