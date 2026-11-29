# AshaVaani demo script

Record on the phone. Target **2:40**. Keep the upload **3:00 or under**. Turn airplane mode on before the visit. The phone already opened the app once while online, so the shell is cached.

Voiceover is English. Lines in “Says to the app” are spoken or, if the mic says it needs a network, typed with the keyboard mic.

## Take

| Time | On screen | Taps | Says to the app | Voiceover |
| --- | --- | --- | --- | --- |
| 0:00–0:12 | Airplane mode already on. Open AshaVaani from the icon. Header says **Offline**. Greeting is on screen. **Aaj ke visit** lists who is due. | Open the icon. | — | The network is off. The register still opens. |
| 0:12–0:18 | If the mic errors, the line **Offline: type the visit or use on-device dictation** appears. Use the keyboard mic or type. | Tap the mic once so the fallback is visible, then focus the text box. | — | Cloud speech needs a network. The keyboard can still dictate. |
| 0:18–0:40 | The card. BP **150 / 100**. Pregnancy week **24**. Complaint swelling. Red **Refer to PHC today**, including the pregnancy BP rule and swelling. Read-back is on the black panel. | Type or dictate, then **Card bharo** if you did not use a successful mic result. | BP 150 by 100, 6 months pregnant, swelling | Six months pregnant, BP 150 by 100, swelling. The checklist says refer today. |
| 0:40–0:52 | **Daura save ho gaya. Network nahi hai, pending sync.** Badge **1 pending**. | Tap **Save karo**. | sahi hai, save karo | Saved on the phone. One visit is waiting. |
| 0:52–1:08 | Airplane mode off. Header flips to **Online**. Toast **Synced ✓**. Badge gone. | Turn airplane mode off. Do not tap sync. | — | The signal returns. It syncs by itself. |
| 1:08–1:22 | Supervisor. The visit is listed with **Refer to PHC today**. | Tap **Supervisor**. | — | The supervisor sees the flagged visit. |
| 1:22–1:38 | Back home. Hindi is still selected. Type a correction on a new Meena line if you want the second beat: `weight 56 hai` after a short visit. | Tap **AshaVaani**. Optional: **English** or **ಕನ್ನಡ** for one line. | weight 56 hai | The same card can be corrected by voice or by typing. Language follows the words. |
| 1:38–1:50 | Due list still at the top. | None. | aaj kiske ghar jaana hai | Ask who is due. It reads the names. |
| 1:50–2:05 | Settings. Large text and the disclaimer. | Tap **Settings**. | — | Demo data only. Not a diagnosis. Never enter Aadhaar. |
| 2:05–2:25 | Laptop, no `.env`. `docker compose up`. **Gnani key not set**. | Cut to the laptop. | — | No key required. Docker opens the same register. |
| 2:25–2:40 | Phone home, **Online** or **Offline** still visible. | None. | — | Speak it once, even with no signal. Sync when the signal comes back. |

That sentence is English, so the read-back ends **Is this correct?** and names the pregnancy BP rule and swelling. A Hindi sentence still ends **Sahi hai?**

## Before you record

1. On Wi‑Fi, open the installed app once so the service worker can cache the pages, scripts, and icons. Then you can open it again in airplane mode.
2. Download Hindi (and Kannada if you use it) for the keyboard. The browser’s cloud speech recognition does not work offline. The keyboard mic does, after the language is downloaded.
3. `adb reverse tcp:3000 tcp:3000` while you are online. Airplane mode can drop USB networking; if the badge never clears, plug in and run `adb reverse` again after you turn airplane mode off.
4. **Settings → Reset demo data** before the take. Screen record at 1080p with the mic on.

## Upload

YouTube, **Unlisted** until a judge needs it public.

Title: `AshaVaani — a visit with no signal`

Description:

```text
AshaVaani logs an ASHA home visit with the network off. The phone extracts BP, pregnancy month, and swelling, shows the checklist flag, and saves. When the signal returns, the visit syncs and the supervisor sees the flag.

DEMO DATA only. No real patients. No Aadhaar. The checklist is not treatment advice.

docker compose up runs it with no API keys.
```
