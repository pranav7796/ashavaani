# AshaVaani demo script

One take, on the phone. Target **2:48**. Cut anything that slips so the upload stays **3:00 or under**. Airplane mode stays on for the visit. That visit is the centrepiece, through **1:40**. The patient beat and the inbox are **1:40–2:42**.

Voiceover is English. Speak the visit with the **Gboard mic** (offline) or the round app mic if it still returns text. If the mic shows `Offline: type the visit or use on-device dictation`, tap **Type karein**. Do not claim the browser’s cloud speech works offline.

Line 1 is Hinglish. The black read-back ends **Sahi hai?** and names BP 150/100 and face or hand swelling. The complaint on the card is the English checklist name, even though you said “pair mein sujan”.

## Take

| Time | On screen | Taps | Says to the app | Voiceover |
| --- | --- | --- | --- | --- |
| 0:00–0:06 | Paper register, or the phone lock screen. No app yet. | None. | — | She still copies the register into forms at night. |
| 0:06–0:14 | Quick settings. Airplane mode switches **on**, on camera. | Pull down the shade. Turn airplane mode on. | — | Signal off. |
| 0:14–0:24 | **Namaste, didi**. Pill **Offline**. Round mic. Hint **Bolne ke liye dabayein**. | Open the AshaVaani icon. | — | The register still opens. |
| 0:24–0:46 | **Type karein** is open. The text box fills. | Tap **Type karein** if the box is closed. Use the Gboard mic, or the round mic if it returns text. | BP 150 by 100, 6 mahine pregnant, pair mein sujan | Six months pregnant. BP 150 by 100. Swelling in the feet. |
| 0:46–1:00 | Red **Refer to PHC today**. Both rules: pregnant and BP 140/90 or higher, swelling of face or hands. Black read-back ends **Sahi hai?** | Wait. | — | The checklist says refer today. She can read it with no speaker. |
| 1:00–1:10 | **Daura save ho gaya. Network nahi hai, pending sync.** Badge **1 pending**. | Say it, or tap **Save karo**. | Sahi hai | Sahi hai. Saved on the phone. One visit waiting. |
| 1:10–1:18 | Airplane mode switches **off**, on camera. | Turn airplane mode off. Do not tap sync. | — | Signal back. |
| 1:18–1:28 | Pill **Online**. Toast **Synced ✓**. Badge gone. | None. Wait. | — | It syncs itself. |
| 1:28–1:36 | Supervisor. The visit with **Refer to PHC today**. | Tap **Supervisor** in the bottom bar. | — | The supervisor sees the flag. |
| 1:36–1:46 | Home. Heading **Aaj kahan jaana hai**. Bottom bar: **Home**, **Inbox**, **History**, **Supervisor**, **Settings**. | Tap **Home**. | aaj kiske ghar jaana hai | Who is due today. It reads the names. |
| 1:46–1:54 | **Patient / family**. **Aap kaun hain?** Pick **Meena Devi**. | Scroll to **Patient / family**, then Meena. | — | Same phone. Meena’s family. No login. |
| 1:54–2:08 | **Namaste, Meena**. **Likh kar poochhein**. Then the red answer. | Tap **Likh kar poochhein** if the box is closed. | bahut tez sir dard aur dhundhla dikh raha hai, 7 mahine pregnant | Severe headache, blurred vision, seven months. |
| 2:08–2:18 | Tag **Khatra: abhi jaayein**. **Yeh khatre ka lakshan ho sakta hai. Abhi PHC ya hospital jaayein. Ambulance ke liye 108 call karein.** Button **108 call karein**. | None. Hold. | — | Not a diagnosis. PHC or 108 now. |
| 2:18–2:30 | Tag **Salah**. The iron (IFA) answer. Status **AshaVaani ne jawab diya**. Source line, then **Draft content for review, not medical advice**. | Same box, then **Bhejo**. | loha ki goli khane ka tarika | A routine question gets a written answer. The ASHA is not called for this one. |
| 2:30–2:42 | **ASHA**. Home shows **Need you now** with Meena’s headache line. **Inbox**: **Patient inbox**, **Need you now**. | Tap **ASHA**, then **Inbox**. | — | Only the danger sign reached her. |
| 2:42–2:48 | Home. **DEMO** strip. | Tap **Home**. | — | Speak it once. Sync when the signal comes back. |

## Exact lines

Say these, in order. Do not paraphrase lines 1, 5, or 6.

1. `BP 150 by 100, 6 mahine pregnant, pair mein sujan`
2. `Sahi hai`
3. `aaj kiske ghar jaana hai`
4. `bahut tez sir dard aur dhundhla dikh raha hai, 7 mahine pregnant`
5. `loha ki goli khane ka tarika`

Line 1 is the visit. The read-back ends **Sahi hai?** Line 2 saves it. Line 4 is the escalation. Line 5 is the iron card. It does not escalate.

## Before you record

1. Gboard: download the **Hindi** and **Kannada** offline voice packs. Settings → System → Languages, or the keyboard’s voice-typing download. The browser’s cloud recognizer does not work in airplane mode. The keyboard mic does, after the pack is on the phone.
2. Phone TTS: install a Hindi voice and a Kannada voice (Settings → Accessibility or Text-to-speech output → Install voice data). If a voice is missing, the black read-back panel is what you show.
3. On Wi‑Fi, open AshaVaani **once** from the installed icon and leave it until the page is fully loaded. Open **Patient / family** once too. That fills the cache, including `/patient`. Only then can a cold open work in airplane mode.
4. **Settings → Reset demo data** so today’s visits are empty and the supervisor says no synced visits today.
5. Screen record at 1080p with the mic on. `adb reverse tcp:3000 tcp:3000` while you are still online. Airplane mode can drop that USB link. If **Synced ✓** never appears, turn airplane mode off, run `adb reverse` again, and wait. Do not tap a sync button.

## Upload

YouTube, **Unlisted** until a judge needs it public.

Title: `AshaVaani — a visit with no signal`

Description:

```text
AshaVaani logs an ASHA home visit with airplane mode on. The phone extracts BP 150/100, six months of pregnancy, and swelling, reads it back, and saves. One visit stays pending. When airplane mode goes off, it syncs with no extra tap, and the supervisor sees the flag. A family member then reports a danger sign, which reaches the ASHA inbox, and asks a routine iron question, which AshaVaani answers from a fixed card.

DEMO DATA only. No real patients. No Aadhaar. The checklist is not treatment advice.

docker compose up runs it with no API keys.
```
