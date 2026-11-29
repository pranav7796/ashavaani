# AshaVaani demo script

One take, on the phone. Target **2:55**. Cut anything that slips so the upload stays **3:00 or under**.

Voiceover is English. The visit line is spoken with the **Gboard mic** (offline) or the app mic if it still returns text. If the app mic shows `Offline: type the visit or use on-device dictation`, tap the keyboard mic instead. Do not claim the browser’s cloud speech works offline.

The visit sentence is English, so the read-back on the black panel ends **Is this correct?** and names the pregnancy BP rule and swelling. You still confirm by saying **Sahi hai**.

## Take

| Time | On screen | Taps | Says to the app | Voiceover |
| --- | --- | --- | --- | --- |
| 0:00–0:08 | Paper register, or the phone lock screen. No app yet. | None. | — | She still copies the register into forms at night. |
| 0:08–0:18 | Quick settings. Airplane mode switches **on**, on camera. | Pull down the shade. Turn airplane mode on. | — | Signal off. |
| 0:18–0:28 | AshaVaani opens from the icon. Header badge says **Offline**. Greeting: Namaste, main AshaVaani hoon. | Open the AshaVaani icon. | — | The register still opens. |
| 0:28–0:50 | Keyboard mic, or the app mic, then the text box fills. | Tap the app mic. If it errors, tap the text box and the Gboard mic. | BP 150 by 100, 6 months pregnant, swelling | Six months pregnant. BP 150 by 100. Swelling. |
| 0:50–1:08 | Card. BP **150 / 100**. Pregnancy week **24**. Swelling. Red **Refer to PHC today** with both rules. Black read-back panel. | Wait. Do not tap past it. | — | The checklist says refer today. She can read it with no speaker. |
| 1:08–1:20 | **Daura save ho gaya. Network nahi hai, pending sync.** | Tap the mic or the text box, then **Save karo** if the words do not save it. | Sahi hai | Sahi hai. Saved on the phone. |
| 1:20–1:30 | Header badge **1 pending**. | None. Hold. | — | One visit waiting. |
| 1:30–1:42 | Quick settings. Airplane mode switches **off**, on camera. | Turn airplane mode off. | — | Signal back. |
| 1:42–1:56 | Header **Online**. Toast **Synced ✓**. Badge gone. No sync button. | None. Wait. | — | It syncs itself. |
| 1:56–2:08 | Supervisor. The visit with **Refer to PHC today**. | Tap **Supervisor**. | — | The supervisor sees the flag. |
| 2:08–2:20 | Home. **Aaj ke visit** at the top: Meena today, Lakshmi overdue. | Tap **AshaVaani**. Tap the mic or the box. | aaj kiske ghar jaana hai | Who is due today. It reads the names. |
| 2:20–2:36 | A Meena card is open, then weight changes to **56**. BP stays. | Speak the first line, then the correction. | BP 140 by 90, weight 58 kilo. Then: weight 56 hai | One correction. The rest of the card stays. |
| 2:36–2:48 | Read-back ends **Sari ide?** | Tap **ಕನ್ನಡ** if you want the chip visible, then speak. | BP 150 by 100, weight 62 kilo, iron tablet kottide, hottu novu ide | Same loop in Kannada. |
| 2:48–2:55 | Home. **Online** or **Offline** still in the header. DEMO DATA banner. | None. | — | Speak it once. Sync when the signal comes back. |

## Before you record

1. Gboard: download the **Hindi** and **Kannada** offline voice packs. Settings → System → Languages, or the keyboard’s voice-typing download. The browser’s cloud recognizer does not work in airplane mode. The keyboard mic does, after the pack is on the phone.
2. Phone TTS: install a Hindi voice and a Kannada voice (Settings → Accessibility or Text-to-speech output → Install voice data). If a voice is missing, the black read-back panel is what you show.
3. On Wi‑Fi, open AshaVaani **once** from the installed icon and leave it until the page is fully loaded. That fills the cache. Only then can a cold open work in airplane mode.
4. **Settings → Reset demo data** so Today’s visits is empty and the supervisor says no synced visits today.
5. Screen record at 1080p with the mic on. `adb reverse tcp:3000 tcp:3000` while you are still online. Airplane mode can drop that USB link. If **Synced ✓** never appears, turn airplane mode off, run `adb reverse` again, and wait. Do not tap a sync button.

## Upload

YouTube, **Unlisted** until a judge needs it public.

Title: `AshaVaani — a visit with no signal`

Description:

```text
AshaVaani logs an ASHA home visit with airplane mode on. The phone extracts BP 150/100, six months of pregnancy, and swelling, shows the checklist flag, and saves. One visit stays pending. When airplane mode goes off, it syncs with no extra tap, and the supervisor sees the flag.

DEMO DATA only. No real patients. No Aadhaar. The checklist is not treatment advice.

docker compose up runs it with no API keys.
```
