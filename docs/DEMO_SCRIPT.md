# AshaVaani demo script

One take, on the phone. Target **2:50**. Cut anything that slips so the upload stays **3:00 or under**. Airplane mode stays on for the visit. That visit is the centrepiece, through **1:36**. The patient beat and the live supervisor row are **1:36–2:44**.

Voiceover is English. Speak with the **Gboard mic** (offline) or the round app mic if it still returns text. If the mic shows `Offline: type the visit or use on-device dictation`, tap **Type karein**. Do not claim the browser’s cloud speech works offline.

Line 1 is Hindi-first. Chrome may write it in Devanagari or in Latin letters. Both fill the same card: BP **150/100**, six months, swelling, **Refer to PHC today**, and a read-back that ends **Sahi hai?**. The complaint name on the card stays the English checklist line, “face or hand swelling”.

## Take

| Time | On screen | Taps | Says to the app | Voiceover |
| --- | --- | --- | --- | --- |
| 0:00–0:08 | **Demo reset** on the home strip. Confirm. The demo village is back. **DEMO** strip. | Tap **Demo reset**. Confirm. | — | Clean register. Demo households only. |
| 0:08–0:16 | Quick settings. Airplane mode switches **on**, on camera. | Turn airplane mode on. | — | Signal off. |
| 0:16–0:26 | **Namaste, didi**. Pill **Offline**. Amber banner **Offline**. Round mic. Hint **Bolne ke liye dabayein**. | Open the icon. | — | The register still opens. |
| 0:26–0:48 | **Type karein** is open. The text box fills. | Tap **Type karein** if the box is closed. | बीपी 150 बाय 100, 6 महीने प्रेग्नेंट, पैर में सूजन | BP 150 by 100. Six months pregnant. Swelling. |
| 0:48–1:02 | Red **Refer to PHC today**. Both rules. Black read-back ends **Sahi hai?**. | Wait. | — | The checklist says refer today. |
| 1:02–1:12 | **Daura save ho gaya. Network nahi hai, pending sync.** Banner **Offline: 1 visit waiting to sync**. Badge **1 pending**. | Say it, or tap **Save karo**. | Sahi hai | Saved on the phone. One visit waiting. |
| 1:12–1:20 | Airplane mode switches **off**, on camera. | Turn airplane mode off. Do not tap sync. | — | Signal back. |
| 1:20–1:30 | Pill **Online**. Banner turns green **Synced ✓ 1 visit**, then fades. Toast **Synced ✓**. | None. Wait. | — | It syncs itself. |
| 1:30–1:38 | Supervisor. The visit with **Refer to PHC today**. Bottom bar: **Home**, **Inbox**, **History**, **Supervisor**, **Settings**. | Tap **Supervisor**. | — | The supervisor sees the flag. |
| 1:38–1:48 | Home. Heading **Aaj kahan jaana hai**. | Tap **Home**. | aaj kiske ghar jaana hai | Who is due today. |
| 1:48–1:56 | **Patient / family**. **Aap kaun hain?** Pick **Meena Devi**. | Tap **Patient / family**, then Meena. | — | Same phone. Meena’s family. |
| 1:56–2:10 | **Namaste, Meena**. **Likh kar poochhein**. Then **Bhejo**. | Open the box if it is closed. | bahut tez sir dard aur dhundhla dikh raha hai, 7 mahine pregnant | Severe headache, blurred vision, seven months. |
| 2:10–2:20 | Tag **Khatra: abhi jaayein**. **Yeh khatre ka lakshan ho sakta hai. Abhi PHC ya hospital jaayein. Ambulance ke liye 108 call karein.** Button **108 call karein**. | None. Hold. | — | Not a diagnosis. PHC or 108 now. |
| 2:20–2:32 | Tag **Salah**. Iron answer. Status **AshaVaani ne jawab diya**. **Draft content for review, not medical advice**. | Same box, then **Bhejo**. | loha ki goli khane ka tarika | A routine question. The ASHA is not called for this one. |
| 2:32–2:44 | **Supervisor**. Meena’s row appears under **Patient escalations** and stays highlighted. No refresh. | Tap **Supervisor**. | — | The danger sign lands while she is looking. |
| 2:44–2:50 | Home. **DEMO** strip. | Tap **Home**. | — | Speak it once. Sync when the signal comes back. |

## Exact lines

Say these, in order. Do not paraphrase lines 1, 4, or 5.

1. `बीपी 150 बाय 100, 6 महीने प्रेग्नेंट, पैर में सूजन`
2. `Sahi hai`
3. `aaj kiske ghar jaana hai`
4. `bahut tez sir dard aur dhundhla dikh raha hai, 7 mahine pregnant`
5. `loha ki goli khane ka tarika`

Line 1 is the visit. If the phone writes Latin letters, `BP 150 by 100, 6 mahine pregnant, pair mein sujan` is the same card. The read-back ends **Sahi hai?**. Line 2 saves it. Line 4 escalates. Line 5 opens the iron card and does not escalate.

## Before you record

1. Gboard: download the **Hindi** and **Kannada** offline voice packs. Settings → System → Languages, or the keyboard’s voice-typing download. The browser’s cloud recognizer does not work in airplane mode. The keyboard mic does, after the pack is on the phone.
2. Phone TTS: install a Hindi voice and a Kannada voice (Settings → Accessibility or Text-to-speech output → Install voice data). If a voice is missing, the black read-back panel is what you show.
3. On Wi‑Fi, open AshaVaani **once** from the installed icon and leave it until the page is fully loaded. Open **Patient / family** once too. That fills the cache, including `/patient`. Only then can a cold open work in airplane mode.
4. Tap **Demo reset** and confirm, so today’s visits are empty and the supervisor starts clean. The same button is under **Settings**.
5. Screen record at 1080p with the mic on. `adb reverse tcp:3000 tcp:3000` while you are still online. Airplane mode can drop that USB link. If **Synced ✓** never appears, turn airplane mode off, run `adb reverse` again, and wait. Do not tap a sync button.

## Upload

YouTube, **Unlisted** until a judge needs it public.

Title: `AshaVaani — a visit with no signal`

Description:

```text
AshaVaani logs an ASHA home visit with airplane mode on. The phone extracts BP 150/100, six months of pregnancy, and swelling, reads it back, and saves. The amber banner counts the visit waiting. When airplane mode goes off, the banner turns green and the visit syncs. A family member then reports a danger sign, which appears on the supervisor screen, and asks a routine iron question, which AshaVaani answers from a fixed card.

DEMO DATA only. No real patients. No Aadhaar. The checklist is not treatment advice.

docker compose up runs it with no API keys.
```
