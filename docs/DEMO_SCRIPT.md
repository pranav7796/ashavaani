# AshaVaani demo script

One take, on the phone. Target **2:34**. Cut anything that slips so the upload stays **3:00 or under**. The offline ASHA visit is the centrepiece (through 1:52). The patient beat is **1:52–2:28**, about 35 seconds.

Voiceover is English. The visit line is spoken with the **Gboard mic** (offline) or the app mic if it still returns text. If the app mic shows `Offline: type the visit or use on-device dictation`, tap the keyboard mic instead. Do not claim the browser’s cloud speech works offline.

The visit sentence is English, so the read-back on the black panel ends **Is this correct?** and names the pregnancy BP rule and swelling. You still confirm by saying **Sahi hai**.

## Take

| Time | On screen | Taps | Says to the app | Voiceover |
| --- | --- | --- | --- | --- |
| 0:00–0:06 | Paper register, or the phone lock screen. No app yet. | None. | — | She still copies the register into forms at night. |
| 0:06–0:14 | Quick settings. Airplane mode switches **on**, on camera. | Pull down the shade. Turn airplane mode on. | — | Signal off. |
| 0:14–0:22 | AshaVaani opens on **Namaste, didi**. Header says **Offline**. | Open the icon. | — | The register still opens. |
| 0:22–0:40 | Keyboard mic, or the app mic, then the text box fills. | Tap the app mic. If it errors, tap the text box and the Gboard mic. | BP 150 by 100, 6 months pregnant, swelling | Six months pregnant. BP 150 by 100. Swelling. |
| 0:40–0:52 | Card. BP **150 / 100**. Swelling. Red **Refer to PHC today**. Black read-back. | Wait. | — | The checklist says refer today. |
| 0:52–1:02 | Saved. Badge **1 pending**. | Say it, or tap **Save karo**. | Sahi hai | Saved on the phone. One visit waiting. |
| 1:02–1:12 | Airplane mode switches **off**, on camera. | Turn airplane mode off. Do not tap sync. | — | Signal back. |
| 1:12–1:22 | Header **Online**. Toast **Synced ✓**. Badge gone. | None. Wait. | — | It syncs itself. |
| 1:22–1:30 | Supervisor. The visit with **Refer to PHC today**. | Tap **Supervisor** in the bottom bar. | — | The supervisor sees the flag. |
| 1:30–1:36 | Home. **Aaj ke visit**. Bottom bar: Home, Inbox, History, Supervisor, Settings. | Tap **Home**. | aaj kiske ghar jaana hai | Who is due today. |
| 1:36–1:46 | Meena card, then weight **56**. | Two lines. | BP 140 by 90, weight 58 kilo. Then: weight 56 hai | One correction. The rest stays. |
| 1:46–1:52 | Read-back ends **Sari ide?** | Tap **ಕನ್ನಡ** if you want the chip, then speak. | BP 150 by 100, weight 62 kilo, iron tablet kottide | Same loop in Kannada. |
| 1:52–1:58 | **Patient / family**. Pick **Meena Devi**. DEMO, no login. | Scroll to the bottom, tap **Patient / family**, then Meena. | — | Same phone. Meena's family. |
| 1:58–2:08 | Text box fills, then the red **Danger: go now** answer. | Gboard mic or the app mic. | bahut tez sir dard aur dhundhla dikh raha hai, 7 mahine pregnant | Severe headache, blurred vision, seven months. |
| 2:08–2:14 | **Yeh khatre ka lakshan ho sakta hai. Abhi PHC ya hospital jaayein. Ambulance ke liye 108 call karein.** Big red **Call 108** button. | None. Hold. | — | Not a diagnosis. PHC or 108 now. |
| 2:14–2:22 | Green **Advice**: the iron (IFA) answer, with its source line. Status: **Answered by AshaVaani**. | Speak the next line in the same box, then **Send**. | loha ki goli khane ka tarika | A routine question gets a written answer. The ASHA is not called. |
| 2:22–2:28 | ASHA home. The red **Need you now** box shows Meena and the headache line. | Scroll to the bottom, tap **ASHA**. | — | Only the danger sign reached the ASHA. |
| 2:28–2:34 | Home. DEMO DATA banner. | None. | — | Speak it once. Sync when the signal comes back. |

## Exact lines

Say these, in order. Do not paraphrase the patient lines.

1. `BP 150 by 100, 6 months pregnant, swelling`
2. `Sahi hai`
3. `aaj kiske ghar jaana hai`
4. `BP 140 by 90, weight 58 kilo`
5. `weight 56 hai`
6. `BP 150 by 100, weight 62 kilo, iron tablet kottide`
7. `bahut tez sir dard aur dhundhla dikh raha hai, 7 mahine pregnant`
8. `loha ki goli khane ka tarika`

Line 7 is the escalation. Line 8 is the routine question. It gets the iron answer. It does not escalate.

## Before you record

1. Gboard: download the **Hindi** and **Kannada** offline voice packs. Settings → System → Languages, or the keyboard’s voice-typing download. The browser’s cloud recognizer does not work in airplane mode. The keyboard mic does, after the pack is on the phone.
2. Phone TTS: install a Hindi voice and a Kannada voice (Settings → Accessibility or Text-to-speech output → Install voice data). If a voice is missing, the black read-back panel is what you show.
3. On Wi‑Fi, open AshaVaani **once** from the installed icon and leave it until the page is fully loaded. Open **Patient / family** once too. That fills the cache, including `/patient`. Only then can a cold open work in airplane mode.
4. **Settings → Reset demo data** so Today’s visits is empty and the supervisor says no synced visits today.
5. Screen record at 1080p with the mic on. `adb reverse tcp:3000 tcp:3000` while you are still online. Airplane mode can drop that USB link. If **Synced ✓** never appears, turn airplane mode off, run `adb reverse` again, and wait. Do not tap a sync button.

## Upload

YouTube, **Unlisted** until a judge needs it public.

Title: `AshaVaani — a visit with no signal`

Description:

```text
AshaVaani logs an ASHA home visit with airplane mode on. The phone extracts BP 150/100, six months of pregnancy, and swelling, shows the checklist flag, and saves. One visit stays pending. When airplane mode goes off, it syncs with no extra tap, and the supervisor sees the flag. A short patient beat then reports severe headache with blurred vision, which shows the emergency answer and reaches the ASHA inbox, and asks a routine iron question, which AshaVaani answers on its own.

DEMO DATA only. No real patients. No Aadhaar. The checklist is not treatment advice.

docker compose up runs it with no API keys.
```
