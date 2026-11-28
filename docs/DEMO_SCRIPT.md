# AshaVaani demo script

Record on an Android phone, then cut in one laptop shot. Target **2:45**. Keep the uploaded video **3:00 or under**. Voiceover is English. Lines in the “Says to the app” column are the only words spoken to the phone, and they are the lines checked against `/api/extract`.

The household is already **Lakshmi Bai · 26 · pregnant, 32 weeks**. Leave that selected. Take 1 stays on **Hindi hi-IN**.

The checklist ticks only while the visit card is open. Shoot that close-up before “haan”. After save, the same flag is the red **Refer to PHC today** tag on Today’s visits.

Turn airplane mode on before “haan”. Sync runs about every 5 seconds while the browser is online, so a save on Wi‑Fi will not hold the pending badge.

## Take 1 (record this)

| Time | On screen | Taps | Says to the app | Voiceover |
| --- | --- | --- | --- | --- |
| 0:00–0:15 | Phone lock screen, then the AshaVaani home screen: DEMO DATA banner, Lakshmi Bai selected, danger-sign list still empty. | Open the installed AshaVaani icon. | — | ASHA workers still copy a paper register into forms late at night. AshaVaani takes the visit by voice, in the home. |
| 0:15–0:33 | Mic button reads “Tap to speak”, then “Stop”. | Tap **Tap to speak**. | BP 140 by 90, weight 58 kilo, iron tablets di, pete dard hai | She speaks the visit the way she already says it. |
| 0:33–0:52 | Visit card. BP **140 / 90**, weight **58 kg**, iron **yes**, complaint **stomach pain**. Red banner **Refer to PHC today**. The app reads the card aloud and ends on “Sahi hai?” | None. Let the read-back finish. | — | The card comes back at once, and she hears it: Sahi hai? |
| 0:52–1:07 | Same card, weight changes to **56 kg**. BP, iron, stomach pain, and the red banner stay. | Tap **Tap to speak**. | weight 56 hai | One correction. The rest of the card stays. |
| 1:07–1:20 | Close on the danger-sign list. **Pregnant and BP 140/90 or higher** is filled. The other five lines are empty. Red banner still says **Refer to PHC today**. | None. | — | Pregnant, and BP 140 by 90. The checklist says refer to the PHC today. Nothing else is advice. |
| 1:20–1:28 | Airplane mode turns on. Offline line: “You are offline. Typing and the on-phone parser still work. Speech needs a network.” | Open quick settings. Turn **airplane mode on**. | — | The signal drops. The visit is still on the phone. |
| 1:28–1:40 | Green line “Saved Lakshmi Bai on this phone. Not synced.” Header badge **1 pending**. Today’s visits shows Lakshmi Bai and **Refer to PHC today**. | Tap **Tap to speak**. | haan | Haan. It saves on the phone, and it is not synced yet. |
| 1:40–1:55 | Hold on the **1 pending** badge and the unsynced row. | None. | — | One visit, waiting. |
| 1:55–2:10 | Airplane mode off. Badge disappears. The row reads **synced**. | Turn **airplane mode off**. Wait until the badge goes. | — | Signal back. It syncs itself. |
| 2:10–2:24 | Supervisor page. DEMO DATA banner. Lakshmi Bai, **Demo ASHA**, **Refer to PHC today**, and “Pregnant and BP 140/90 or higher”. | Tap **Supervisor view**. | — | The supervisor sees today’s high-risk visit first. |
| 2:24–2:38 | Laptop terminal, then the browser. No `.env`. Blue notice: “Gnani key not set, using browser voice.” | In a second recording: `docker compose up --build`, then open the page. | — | No API key required. Docker starts the same screen. |
| 2:38–2:45 | Phone on the home screen, DEMO DATA banner visible. | None. | — | Speak the visit once. Leave the night-time forms. |

Read-back the app should speak after the first line:

`Lakshmi Bai. ANC visit. register 32 weeks. BP 140 by 90. weight 58 kilo. iron tablets di. complaint stomach pain. Refer to PHC today. Sahi hai?`

After “weight 56 hai”:

`Lakshmi Bai. ANC visit. register 32 weeks. BP 140 by 90. weight 56 kilo. iron tablets di. complaint stomach pain. Refer to PHC today. Sahi hai?`

If the mic transcript is wrong, tap **Stop** if it is still listening, replace the typed box with the exact line from the table, and tap **Correct or confirm**. “haan” in that box also saves. **Save visit** is the tap that saves without speaking.

## Take 2 (Kannada–English, alternate)

Same clock and same taps as Take 1. Before the first mic tap, tap **Kannada kn-IN**. Swap only the three lines said to the app. Do not put both takes in one upload.

| Instead of | Says to the app | Card that must appear |
| --- | --- | --- |
| The visit | BP 150 by 100, weight 62 kilo, iron tablet kottide, hottu novu ide | BP **150 / 100**, weight **62 kg**, iron **yes**, complaint **stomach pain**, language **mixed**, red **Refer to PHC today** |
| The correction | ತೂಕ 60 | Weight **60 kg**. BP 150/100, iron, stomach pain, and the red banner stay. |
| The confirm | haudu | Saves. Same card. Badge **1 pending** if the phone is offline. |

`kottide` is “gave” and `hottu novu ide` is “there is stomach pain”. The read-back stays Hinglish and still says “iron tablets di” and “Sahi hai?”. `sari ide` is an alternate confirm, same as `haudu`.

First read-back:

`Lakshmi Bai. ANC visit. register 32 weeks. BP 150 by 100. weight 62 kilo. iron tablets di. complaint stomach pain. Refer to PHC today. Sahi hai?`

After `ತೂಕ 60`:

`Lakshmi Bai. ANC visit. register 32 weeks. BP 150 by 100. weight 60 kilo. iron tablets di. complaint stomach pain. Refer to PHC today. Sahi hai?`

## Before you record

1. On the laptop, the phone’s server is the one **with** the key. Copy `.env.example` to `.env`, set `GNANI_API_KEY`, and start with `docker compose up --build`. The key stays on the server. The phone never gets it. The blue “key not set” line should be **gone** on this server.
2. USB debugging on. Then `adb reverse tcp:3000 tcp:3000`. On the phone, Chrome opens `http://localhost:3000`. A LAN `http://192.168…` address is not a secure page: Chrome will block the mic and the install.
3. Chrome menu → **Install app** / **Add to Home screen**. Open AshaVaani from the icon once while online so the shell caches.
4. Developer options → **Show taps**. Screen recorder: 1080p, 30 fps, mic on, system audio on if the phone offers it. Do Not Disturb on. Brightness up.
5. On the phone, while online, scroll to **Reset demo data** and tap it. The line **Demo data reset.** appears, Today’s visits says **No visits saved today.**, and the pending badge is gone. Reload `/supervisor` and confirm **No synced visits today.**
6. Record the laptop no-key shot separately, after the phone story. Stopping the keyed server early will strand the sync. For that shot, run compose in a folder with **no** `.env` file.
7. If airplane mode does not hold the badge (USB can keep the page “online”), leave airplane mode on and run `adb reverse --remove tcp:3000` before “haan”. After the badge shot, run `adb reverse tcp:3000 tcp:3000` again and turn airplane mode off.
8. Typed fallback, same strings as the table: **Fill the card**, then **Correct or confirm**, then **Save visit** or the confirm word.

## Upload

YouTube. Start **Unlisted** and send judges the link. Switch to Public only if the hackathon page asks for a public URL.

Title:

`AshaVaani — speak the visit, skip the night-time forms`

Description:

```text
AshaVaani is a voice register for ASHA and ANM workers. Speak a home visit in Hindi or Kannada, hear the card read back, correct it by voice, and save it on the phone.

DEMO DATA only. Fictional households. No real patients, no Aadhaar, no government system.

The danger-sign line is a checklist: pregnant with BP 140/90 or higher means "Refer to PHC today." It is not treatment advice.

Built for India Runs on Voice. The app runs with docker compose up and no API keys. This recording uses a speech key so the mic path is live.
```
