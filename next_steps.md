
# Next steps

Ordered by what players will notice most. Each item has what it is, why it matters, and how we'll know it's done.

---

## Now: finish and ship online mode

### 1. Test and deploy online play

- Run the checklist in two windows (one normal, one private):
  create → join → moves both ways → promotion → refresh mid-game → close a tab (*Offline* shown) → third visitor (*full*) → draw offer declined and then accepted → resign → rematch (colors swap).
- Add the five Firebase variables in GitHub (Settings → Secrets and variables → Actions → Variables), push, and repeat the main tests on the live site with a phone on mobile data.

**Done when:** a full game, refresh and rematch work on the live site between a laptop and a phone.

### 2. Small fixes found while documenting

- Change the home page note "Your games are saved on this device" until step 8 makes it true (for example: "No sign-up needed.").
- Delete the unused `App.css`.
- Replace the template `README.md` with a short description, a screenshot, how to run locally, and the Firebase setup.

---

## Next: make online games complete

### 3. Time controls

- Choices when creating a game: No clock, 3+2, 5+0, 10+0, 15+10. The pass-and-play and computer modes can reuse them later.
- Store each player's remaining time and the server timestamp of the last move. Each client counts down locally, and the database stays the source of truth.
- Running out of time loses, unless the opponent has insufficient material, in which case it's a draw.

**Done when:** both screens show the same clocks to within a second, and a flag-fall ends the game for both players.

### 4. Opponent left the game

- After the opponent has been offline for 60 seconds, offer the remaining player *Claim win* or *Call it a draw*.
- Add `{ kind: 'abandoned', loser }` to `result`, with a rule that the opponent must be marked offline.

**Done when:** closing a tab mid-game lets the other player end it fairly.

### 5. Rematch without depending on White

- Let whichever player's request completes the pair create the new game. `next` is write-once, so a second attempt simply fails, and the extra game it created is deleted.

**Done when:** a rematch works even if White closed the page after asking.

### 6. Clean up old games

- A scheduled Cloud Function, run daily, deletes games older than 7 days and games still waiting for a second player after 24 hours.
- Note: Cloud Functions need the pay-as-you-go Blaze plan, though this usage stays within the free allowance. A no-cost alternative is to delete a game from the client when both players leave after it ends.

**Done when:** the database size stays flat over time.

---

## Later: polish and reach

### 7. Spectators

- A third visitor watches read-only instead of seeing *full*, with a viewer count shown to the players.

### 8. Save local games

- Save computer and pass-and-play games to `localStorage` after every move, and offer *Continue game* on the home screen.

**Done when:** refreshing during a computer game brings it back.

### 9. Install and true offline (PWA)

- Add a web app manifest and a service worker (for example `vite-plugin-pwa`) so the app installs on phones and pass and play plus the computer open with no connection at all.

### 10. Takeback requests online

- Works like a draw offer: ask, the opponent accepts or declines, and the last move (or the last two) is removed.

### 11. Server-side move checking

- A Cloud Function, or a move to PartyKit or Cloudflare Durable Objects, validates every online move with `chess.js` before it's stored.
- Only worth doing if the game grows beyond friends playing friends.

### 12. Feel

- Move, capture, check and game-end sounds (with a mute toggle).
- Premoves in online games.
- A link preview image (`og:image`) so shared links look good in WhatsApp and similar apps.

### 13. Quality

- Unit tests for `syncFromServer`, the outcome logic and the online rules (Firebase Emulator).
- Run lint and a type check in the GitHub workflow before deploying.
