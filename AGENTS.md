# AGENTS.md: Fut de Terça

How to work in this repo. Read it before changing anything. `SPEC.md` says what to build. This file says how. When they disagree, follow `SPEC.md` for scope and point out the conflict.

## Working agreement

- Plan before code. For anything bigger than a small fix, propose the approach first and wait for an OK.
- Work phase by phase (`SPEC.md` §10, with the details of the current phase in its own section). A phase is done when its acceptance test passes. Don't build ahead.
- Ask when the spec leaves a real choice open. When you go ahead on an assumption, say what it is.
- Don't invent scope. New features need the owner's OK, even small ones.
- Keep this file current. Durable decisions go in the decisions log at the bottom.
- Ask before anything destructive or hard to undo: deleting data in Firebase, changing database rules, rewriting git history.

## Rules that matter most

- **Stats are derived, never accumulated.** Season totals come from `baseline` plus match events. Never write a counter like `player.goals += 1`. This is what makes editing a finished match safe.
- **Rules protect the data, not the UI.** Hiding a button from non-admins is convenience. The real check is in `database.rules.json`. Every new write path needs a rule.
- **Never touch `fut-terca/live`.** It belongs to the old app, which may still be in use. This app writes only under `futerca/`.
- **Phone first.** Design for a 360px wide screen, used outdoors, often one-handed. Tap targets are at least 44px. Test every screen at phone width before calling it done.
- **Shared state goes through transactions.** Two admins can tap at the same time on match night. Use `runTransaction` for anything that reads and then writes, like events, the timer or finishing a match.

## Code conventions

- TypeScript everywhere, `strict` on.
- Keep logic pure and testable in `src/lib/` (draw, cup, standings, stats, clock). Components render and call these. If a function decides something, it has a test.
- Firebase access lives in `src/data/`. Components don't import `firebase/*` directly.
- Comments explain why, not what.
- App text is in Brazilian Portuguese. Code, comments, commits and docs are in English.
- Errors and empty states say what happened and what to do: "Nenhuma partida em andamento. Comece uma na Copa."
- Respect `prefers-reduced-motion`. Keep keyboard focus visible.

## Commands

```bash
npm install
npm run dev          # http://localhost:5173, add --host to test on a phone on the same Wi-Fi
npm test             # Vitest, once
npm run test:watch   # Vitest in watch mode
npm run lint
npm run build        # typecheck and production build
```

Deploy: every push to `main` runs the GitHub Actions workflow that publishes to GitHub Pages.

When you add or change a script, update this block in the same commit.

## Git

- The owner works alone here, so commits go straight to `main`. Push after each finished piece of work.
- Small commits with a short imperative subject.
- No AI attribution in commits, pull requests or any text that leaves the machine.

## Firebase

- `database.rules.json` is the copy of record for the database rules. The project has no Firebase CLI deploy, so after changing the file, paste it into the console (Realtime Database → Rules) in the same session, and say so.
- The rules also keep the old app's `fut-terca/live` open. Leave that block alone while the old app is in use.
- Admins live at `futerca/admins/{emailKey}: true`, added by hand in the console (Realtime Database → Data). `emailKey` lowercases the email and swaps every "." for ",".
- Owners live at `futerca/owners/{emailKey}: true`, the same way. Only owners can read the change log at `futerca/log`.
- Every admin write goes through `writeWithLog` in `src/data/log.ts`. A new write path must too, and player or event writes must stamp the `logId`, or the rules refuse them.
- Auth uses a Google popup and falls back to a redirect when the browser blocks popups. `raiad-scaggion.github.io` is in the authorized domains.

## Secrets

- The Firebase web config is public and is committed in `src/data/firebaseConfig.ts`.
- Anything else secret (service account keys for the import script, tokens) stays out of the repo. `.env*` files are git-ignored. Keep `.env.example` with placeholder values only.

## Easy to get wrong

- Accumulating stats instead of deriving them.
- Writing outside `futerca/`, or to the old app's `fut-terca/live`.
- Adding a write path without a database rule.
- Using `BrowserRouter`. Deep links break on Pages, so use `HashRouter`.
- Forgetting Vite's `base` for the Pages subpath, which makes assets 404 in production.
- Using `Date.now()` for the match clock. Use the server time offset from `.info/serverTimeOffset`.
- Firebase drops empty arrays and can return arrays as objects. Normalize when reading.

## Decisions log

Newest first. Format: date, decision, one-line reason.

- 2026-12-08: A night can have any number of keepers (at least 2), and each match picks one per side from them. Keepers aren't on a team, so the cap of 2 only got in the way when a third one showed up.
- 2026-11-25: The night ends when every match is finished, not when the final is. The group played the final before the 3rd place match and then couldn't start it.
- 2026-11-24: The stat radar is a hand-written SVG (`components/StatRadar.tsx`, geometry in `lib/radar.ts`), not a chart library. Six axes don't justify a dependency.
- 2026-11-24: Tapping a team in the Copa table opens a small popover with its outfield players, not a sheet. The group wanted a quick check of who plays when the bibs don't match the team color. Keepers rotate, so they are left out.
- 2026-11-24: Outfield OVR is weighted by position again (`LINE_WEIGHTS`), replacing the 2026-11-09 plain average. Mose asked for it with a table of weights. Keepers keep the plain average, since the table has no keeper row.
- 2026-11-24: The Copa table counts the live match with its current score (`getLiveStandings`), but the knockout draw uses `getStandings`, which counts only finished matches. Xana asked to see the table move during a match, and a goal that isn't final must not change the semis.
- 2026-11-24: The clock starts with the match, replacing the 2026-10-30 tap on "Iniciar cronômetro". Medina asked for it, and "Pausar" still covers a team that isn't ready.
- 2026-11-23: The rules refuse a new `live/sessionId` while the current one is live, and edits to an existing event that change its type, player or team without a log. Two admins confirming at once made a second night, and the log could be skipped.
- 2026-11-23: A `live/matchId` left on a match that isn't running counts as free. Starting and finishing take two writes, and a lost second write used to block every new match.
- 2026-11-23: The rebalanceamento no longer probes the rules before opening. The private-vote rules are live, checked with an anonymous read that was denied.
- 2026-11-09: OVR is the plain average of the six stats, with no per-position weights. The group asked for it so admins rate each stat on its own, knowing every one counts the same.
- 2026-11-09: Stats moved to 0-100 with Drible and Físico, and keepers got their own six stats. The group asked for finer ratings, and a keeper's ratings meant little on outfield scales.
- 2026-11-09: The rebalanceamento keeps each admin's votes readable only by that admin and the owner, and only the owner calculates and publishes, after the group approves on WhatsApp. That's how the group asked for it, so nobody is swayed by others' votes.
- 2026-11-09: The admin to player link lives in `futerca/adminPlayers`, set by the owner in the app or imported once. E-mails stay out of the public repo.
- 2026-11-09: The voting page stays closed until the new rules are live, checked by reading a path the new rules deny. Under the old rules the votes would be public.

- 2026-11-04: Every admin change writes an entry to `futerca/log` in the same write, readable only by the owner. Someone changed ratings and nobody could tell who, since the database keeps no history. The rules were checked in the Firebase emulator before shipping.
- 2026-11-04: Explanations live in a tap-to-open "i" instead of text under each screen. Phones have no hover, and the notes below the table pushed it down and went unread.
- 2026-11-04: Goals, assists and titles are averaged per night, on the player sheet and in the Ranking table. Saves and goals conceded stay per game in goal. A night has many short games, so per-game numbers looked tiny and said little.
- 2026-11-04: The Ranking table is split into Linha and Goleiros, built in `lib/table.ts`. Each match is credited to the slot the player had in it, so someone who keeps goal for a night shows in both tables. Keepers have different numbers (conceded, clean sheets, howlers) that make no sense for outfield players.
- 2026-11-04: An own goal is an `ownGoal` event on the player's own side that scores for the other side, and a stat of its own that never takes a goal away. A howler (`howler`, "Frango") is marked on the keeper next to the goal and has no score effect. The group asked to track both, and a goal scored by mistake shouldn't erase real goals.
- 2026-11-04: A player's `role` is where they usually play, and Sorteio picks where they play tonight. Any line player can be picked for goal and any keeper for outfield, tagged "no gol" or "na linha", and rated with that night's weights. Medina kept goal on 2026-11-03 and the app had no way to pick him.
- 2026-11-04: The night of 2026-11-03 was played on the old app and imported as session `legacy-2026-11-03`, with Davi (`p70`) and Otavio (`p71`) created for it. The old app recorded no keepers, so Xester defends Time 4 (the champion) and Medina the other side, with no saves. The one-off importer was removed after use and lives in commit 4304ecf.
- 2026-10-30: Início is the landing page and takes the Partida tab's place. Six tabs don't fit a 360px phone, and a match is always reachable from Início, the Copa or the live bar.
- 2026-10-30: `futerca/admins` is no longer public, and each person can read only their own entry. The list holds friends' personal e-mails. A grant on `futerca/` would cascade to it, so reads are now granted per section.

- 2026-10-30: Photos are cut out in the browser with MediaPipe and saved as small WebP data URLs at `futerca/photos`. Firebase Storage needs the paid plan, and a separate path keeps the player list light. The model loads only when an admin adds a photo.
- 2026-10-30: Card art lives in one shared SVG definition block (`cardArt.tsx`). A page shows up to 47 cards, so per-card gradients and filters would be too slow on phones.
- 2026-10-30: Games and averages count only matches played in the app, because the Sheet has no games. Season totals still include the baseline.
- 2026-10-30: Real club crests are used by the owner's decision, since the app is non-commercial.

- 2026-10-30: The PWA has a manifest and no service worker. The app needs the live database anyway, and without a cache no phone can get stuck on an old version during a match.

- 2026-10-30: Exports draw a preview first and share on a separate tap. Phones refuse a share when the tap that asked for it is too old, and drawing a photo takes a moment.
- 2026-10-30: The night summary lists all players of the night instead of a top 3, because the group's feedback asked for everyone's stats.
- 2026-10-30: Canvas code lives in `src/exports/`, apart from `src/lib/`, because it needs the browser. What goes on the images comes from pure functions like `src/lib/nightSummary.ts`.

- 2026-10-30: Group table order is points, confronto direto, victories, goal difference, goals scored. With 3 or more teams level, confronto direto uses only the games among them and repeats if it separates just some. The group defined the first two criteria; the last two are our assumption.
- 2026-10-30: No penalties, so `winnerId` is gone. A tied semi or 3rd place match is decided by the group table, and the final can't finish level (Gol de ouro).

- 2026-10-30: Fixing a finished match edits its events in place instead of reopening it, so the numbers don't dip during the fix.
- 2026-10-30: A started match has its clock stopped until an admin taps "Iniciar cronômetro", because teams are rarely ready at the moment the match opens.
- 2026-10-30: The cup's rules are pure functions over the raw session (`src/lib/cup.ts`), so the transaction code in `src/data/match.ts` stays thin and the whole cup is tested without Firebase.

- 2026-10-30: The draw minimizes one cost (team total first, then positions, then repeated pairs) over 40 random starts and picks among the best results. Simpler than the old app's three passes, and a redraw gives different teams.
- 2026-10-30: Repeated pairs come from past sessions, so nothing extra is stored and discarded draws don't count.
- 2026-10-30: `weekly` lives in Firebase, not on the phone, so every admin sees the same draw and viewers see the teams. Auto and manual edit the same `teams`, so a draw can be tweaked by hand.
- 2026-10-30: Confirm creates the session with its 6 group matches and sets `live/sessionId` in one write. A session can be cancelled from Sorteio only until its first match starts.

- 2026-10-30: A title goes to the champion team's 4 players and to the keeper who defended that team in the final. The Ranking has a switch to hide keepers, who would otherwise pile up titles.
- 2026-10-30: Players can be deleted only if they appear in no session, with a confirmation step. Anyone who has played can only be deactivated, because sessions point to them.
- 2026-10-30: Ranking uses player cards with one tab per stat instead of a table, by request. Inactive players with numbers stay in, players at zero are left out, and ties share a position. Saves have no tab yet; they show on the player sheet.

- 2026-10-30: Imported rows with an invalid id get the key `p_row_N` and no `legacyId`, so a bad cell doesn't stop the import. Such rows can only match by name on a later import.
- 2026-10-28: Writes are allowed per section under `futerca/` (`$section`), never on `futerca/` itself. In Realtime Database rules a grant on a parent can't be revoked by a child, so a parent grant would let admins edit `admins/`.
- 2026-10-28: The account panel has a "Testar permissão de gravação" button that writes `futerca/meta/writeCheck`. It checks the rules from a real login without touching real data.

- 2026-10-28: The Sheet import is an admin screen in the app that reads the CSV, not a Node script. It uses the admin's login, so there's no service key to manage.
- 2026-10-28: Vite `base` is `/fut-terca/` for builds only, so dev stays on `/`. The deploy workflow runs the tests before building.

- 2026-10-28: Reuse the Firebase project `personal-bc014` under a new root `futerca/`. It's already set up, and the old app's path stays isolated.
- 2026-10-28: Realtime Database instead of Firestore. It has transactions, the server clock offset, and the live match code from the old app already works on it.
- 2026-10-28: Stats derived from events plus an imported baseline. Editing finished matches (group feedback) then needs no special handling.
- 2026-10-28: Goalkeepers are chosen per match, one per side, and get a "save" stat. Group feedback.
- 2026-10-28: Standings update when a match ends, not while it's being played. Clarified with the group.
- 2026-10-28: GitHub Pages from a public repo, with `HashRouter`. Free hosting, and the repo has no secrets.
