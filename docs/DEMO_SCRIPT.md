# AshaVaani demo script

Record on the phone. Target **2:45**. Keep the YouTube upload **3:00 or under**. Voiceover is English. Lines in “Says to the app” are the only words spoken to the phone.

Home opens in Hindi: “Namaste, main AshaVaani hoon. Kis ghar ka daura shuru karein?” The big button is **Bolne ke liye dabayein**. Meena Devi is first in the household list (pregnant, month 5).

The checklist ticks only while the card is open. Turn airplane mode on before save, or the visit syncs within about 5 seconds and the pending badge will not hold.

## Take 1

| Time | On screen | Taps | Says to the app | Voiceover |
| --- | --- | --- | --- | --- |
| 0:00–0:12 | Hindi home. Greeting. **Aaj ke visit** shows Meena today and Lakshmi overdue. | Open the AshaVaani icon. | aaj kiske ghar jaana hai | ASHA workers still copy a paper register into forms at night. The due list is already on the phone. |
| 0:12–0:30 | Mic turns to “Ruko”, then the Meena card. | Tap the mic. | Meena ka daura, BP 140 by 90, weight 58 kilo, iron tablets di, pete dard hai | She speaks the visit once. |
| 0:30–0:46 | Read-back ends “Sahi hai?” Red banner **Refer to PHC today**. The pregnancy line of the checklist is filled. | None. Let it finish. | — | BP 140/90, so the checklist says refer to the ANM or PHC today. |
| 0:46–1:02 | BP fields change to **130** and **80**. The red banner goes. Weight stays 58. | Tap the mic. | BP 130 by 80, nahi 140 | One correction. The rest of the card stays. |
| 1:02–1:14 | Green line “Daura save ho gaya.” If the phone is still online the badge may clear quickly. | Tap the mic. | sahi hai, save karo | Sahi hai. It saves on the phone. |
| 1:14–1:28 | Airplane mode on. “Network nahi hai, pending sync.” Badge **1 pending**. | Turn airplane mode on before the save if you still need the badge. Ask: | kitne visit pending hain? | The phone answers how many visits are waiting. |
| 1:28–1:42 | Airplane mode off. Badge clears. | Turn airplane mode off. | — | Signal back. It syncs itself. |
| 1:42–1:56 | Supervisor. Meena Devi and **Refer to PHC today** if you saved the 140/90 card. For the corrected 130/80 card, show the TB row instead. | Tap **Supervisor**. | — | The supervisor sees the flagged visit first. |
| 1:56–2:10 | Type `hb 6.2` for Meena. The card names **Severe anaemia in pregnancy (Hb below 7)**. The checklist source line stays visible. | Type it and tap **Card bharo**. | — | Hb under 7 in pregnancy is on the checklist. It says refer. It does not give a treatment. |
| 2:10–2:22 | Settings. The disclaimer is on screen. | Tap **Settings**. | — | It is a reminder aid. Not a diagnosis. Demo data only. Never enter Aadhaar. |
| 2:22–2:36 | Laptop, no `.env`. `docker compose up`. Blue “Gnani key not set” line. | Cut to the laptop recording. | — | No key required. Docker opens the same register. |
| 2:36–2:45 | Hindi home, greeting visible. | None. | — | Speak the visit once. Leave the night-time forms. |

Read-back after the Meena line:

`Meena, ANC visit. BP 140/90, wazan 58 kg, iron tablets di gayi, shikayat: pete dard. BP 140/90 hai, isliye high-risk flag. Aaj ANM ya PHC ko refer karein. Sahi hai?`

After “BP 130 by 80, nahi 140” the referral sentence drops. Weight and pete dard stay.

If the mic transcript is wrong, type the exact line and tap **Card bharo** or **Theek karo**. **Phir se sunao** replays. **Save karo** saves without speaking.

## Take 2

Do not add this to the same upload. Same clock. Tap **ಕನ್ನಡ** first. Replace only the visit line with:

`BP 150 by 100, weight 62 kilo, iron tablet kottide, hottu novu ide`

The read-back ends **Sari ide?** Confirm with `haudu`. For an English pass, tap **English** and say `weight 58 kg, gave iron tablets, stomach pain`. That read-back ends **Is this correct?**

## Before you record

1. Keyed server for the phone: `.env` with `GNANI_API_KEY`, then `docker compose up`. The phone never sees the key.
2. `adb reverse tcp:3000 tcp:3000`, then Chrome on the phone opens `http://localhost:3000`. Install the app. Open it once while online.
3. Screen record 1080p, mic on, Do Not Disturb, show taps. Language on the phone stays Hindi unless you are shooting Take 2.
4. Open **Settings** and tap **Reset demo data**. Confirm Today’s list is empty and `/supervisor` says **No synced visits today.**
5. Record the no-key Docker shot separately, after the phone story.

## Upload

YouTube, **Unlisted** until a judge needs it public.

Title: `AshaVaani — speak the visit, skip the night-time forms`

Description:

```text
AshaVaani is a voice register for ASHA and ANM workers. Speak a home visit in Hindi, Kannada, or English. Hear the card, correct it, and save it on the phone.

DEMO DATA only. Fictional households. No real patients, no Aadhaar.

The danger-sign line is a checklist, not treatment advice. Pregnant with BP 140/90 or higher, or a TB follow-up with 3 missed doses or haemoptysis, means refer to the ANM or PHC today.

Built for India Runs on Voice. docker compose up runs it with no API keys. This recording uses a speech key so the mic path is live.
```
