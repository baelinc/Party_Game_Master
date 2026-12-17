# Party Game Master

A Windows party-game host for events. Run it on a laptop connected to a big screen or projector. Guests scan a QR code on their phones and play. No app install, no internet needed.

## Quick start
1. Run `PartyGameMaster.exe` (or `Start Party Game Master.bat` if running from source with Node 18+).
2. Run `Allow Firewall (run once as admin).bat` one time so phones can reach the program.
3. The host control page opens automatically. Open `/display` on the projector for a read-only big-screen view.
4. In the Controls panel, open **Wi-Fi QR code**, enter your network name and password. The lobby then shows two QR codes: **1. join the Wi-Fi**, **2. join the game**.
5. Players scan, enter their name, and wait in the lobby. Pick a game.

Controlling from your phone: use the `/host?pin=XXXX` address printed in the Controls panel.

## Connections: hotspot vs router
- **No limit in the app.** Tested with 1,500 simulated players.
- **Windows Mobile Hotspot is limited to about 8 devices.** For more than a handful of guests, use a Wi-Fi router or access point (plug the laptop in by cable if you can). Any inexpensive router works; it does not need internet.
- Turn **off** "AP / client isolation" on the router, or phones cannot reach the laptop.
- Windows hotspot address is `192.168.137.1`; the app prefers it automatically. On a router, pick the correct address in the Controls panel if several are shown.

## Games
Bingo (75-ball, 90-ball, custom words, Music Bingo with decade lists; every winning pattern, card numbers, host verify screen showing the winning cells) • Trivia Showdown • Buzzer Battle • Live Poll / Would You Rather • Word Cloud • Closest Guess • Raffle / Door Prize • Heads or Tails (play until one is left) • Tap Frenzy • Lightning Reflexes • Doodle / Photo / Caption Contest • Team Game Show (Jeopardy board, Survey Says, team trivia) • Announcements.

## Music Bingo
Pick a decade preset (1950s-2020s or mixed). The call list shows song title and artist. Spotify: the "Now playing" box has buttons to open the song in your own Spotify app/web or YouTube. To play audio directly, drop MP3s in the `music` folder (see `music/README.txt`).

## Other notes
- Session is saved to `party-session.json` and restored if under 12 hours old. Start with `--fresh` to ignore it. `--no-open` skips opening the browser.
- Uses port 80, or 3000 if 80 is taken by another program (or set `PORT`). Players just scan the QR code, so the port does not matter.
- The exe has no embedded icon; use `build/icon.ico` for a desktop shortcut.
- If the window closes instantly, use `Start Party Game Master (shows errors).bat`; errors are also saved to `party-error.log`.
- Build from source: `npm install && npm run build`.

## Hosting on the web (e.g. party.abasthan.com)
Players use a normal web link instead of Wi-Fi, so any number of phones can join over their own data or venue Wi-Fi.
1. Deploy this repo to a host that keeps a Node app running and allows WebSockets (Render, Railway, Fly.io, or a VPS). A `Dockerfile` is included. Run exactly ONE instance.
2. Set environment variables:
   - `PUBLIC_URL` = `https://party.abasthan.com` (your final address, no trailing slash)
   - `HOST_PIN` = a long secret you choose (otherwise a random 8-digit PIN is printed in the server log)
   - `DATA_DIR` = a persistent disk folder (optional; keeps the session if the server restarts)
3. In your DNS, point the subdomain at the host (CNAME to the address the service gives you). The service issues the https certificate.
4. Host screen: `https://party.abasthan.com/host?pin=YOURPIN`. Projector: `https://party.abasthan.com/display?pin=YOURPIN`. Players just scan the QR code.
Notes: the host page must be open in your own browser to play Music Bingo audio. Put MP3s in the repo's `music` folder (or a mounted disk) before deploying.
