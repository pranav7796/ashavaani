# AshaVaani

Two demo modes on one phone. **ASHA** is the field register: speak a home visit in Hindi, Kannada, or mixed speech, fill a visit card, read it back, and save it. **Patient / family** lets a patient or family member ask in their language: AshaVaani answers routine questions and tells the ASHA only when she is needed.

Hackathon demo for “India Runs on Voice” (healthcare access).

![AshaVaani home screen](docs/home.png)

## Demo data

Households are fictional and labelled **DEMO DATA** in the app. No real patients. No Aadhaar. No government system.

## Run

No API keys and no `.env` file are required.

```bash
docker compose up
```

Open http://localhost:3000

The home screen opens in Hindi. Meena Devi (pregnant, month 5) is first. Type this if you have no microphone:

```text
BP 140 by 90, weight 58 kilo, iron tablets di, pete dard hai
```

The Hindi read-back includes **Refer** via “Aaj ANM ya PHC ko refer karein. Sahi hai?” Say `BP 130 by 80, nahi 140` to correct it, then `sahi hai, save karo`. **Demo visit 1** and **Demo visit 2** prefill Meena’s ANC visit and Ramesh’s TB follow-up.

One tap switches Hindi, Kannada, and English. The choice is remembered. Read-back follows the language of the utterance. “kitne visit pending hain?” speaks the pending count. On a flagged saved visit, **Share** uses the phone share sheet, or WhatsApp, and drops any run of 10 digits. **Download FHIR-like JSON** saves a small Bundle labelled for a future ABDM sandbox. It is not a validated FHIR document.

`docker compose up` builds the image the first time. Synced visits are stored in SQLite on the `ashavaani-data` volume, so they are still there after a restart.

## Modes

**ASHA** (home, `/`) is the register: due list, visit card, checklist, offline save, and sync. **Patient / family** (`/patient`) lets a demo household speak or type a question. No login, no Aadhaar, no phone number. Switch with the chips at the top of the screen or in Settings. Details are under [Patient mode and the ASHA inbox](#patient-mode-and-the-asha-inbox).

## Features

- Hindi, Kannada, and English, with the read-back in the language that was spoken.
- Due list: households due today or overdue sit at the top. Ask “aaj kiske ghar jaana hai”.
- Register a household by voice: “naya ghar: Sunita, ward 3, pregnant 4 mahine”, then confirm.
- Number words such as “ek sau chalis by nabbe”, plus `140/90` and “140 over 90”.
- Checklist for pregnancy BP, severe anaemia, maternal and newborn danger signs, and missed TB doses. The source line is on the screen.
- Supervisor filters, today’s counts, CSV export, and last sync time.
- History keeps the voice corrections made before confirm.
- Large text and slow read-back in Settings. Typing works when the mic is unavailable.
- Share a flagged visit, or download FHIR-like JSON. No Aadhaar and no phone numbers.

## Patient mode and the ASHA inbox

Two modes share one app. Switch with the **ASHA** and **Patient / family** chips at the top of the screen or in Settings. Opening the app at `/` goes to patient mode once a household was picked there.

- **Patient / family** (`/patient`). The patient or a family member speaks or types a symptom or question in Hindi, Kannada, or English. AshaVaani triages it, answers routine questions, and tells the ASHA only when she is needed. The screen also has a **Call 108** button, today's medicines to tick off, the next check-up or vaccine date, and each question's status ("ASHA told", "ASHA has seen it").
- **ASHA worker** (`/`). The home screen shows who needs her now, with **Start visit**. **Inbox** in the bottom bar opens the full list (`/inbox`), and the supervisor page lists today's escalations.

Each message gets one of four levels:

| Level | When | Patient is told | ASHA sees it |
| --- | --- | --- | --- |
| Emergency | A danger sign from the checklist, or breathing trouble, fainting, chest pain, severe stomach pain, leaking fluid, thoughts of self-harm | Go to the PHC now, call 108 (or Tele-MANAS 14416) | **Need you now** |
| Urgent | Fever in pregnancy or after delivery, baby looks yellow, or the AI suspects danger | Get seen today | **Need you now** |
| Visit | A symptom with no written answer, a request for the ASHA, or a message nobody understood | ASHA will visit this week | **Visit this week** |
| Self-care | A routine question with a written answer (iron, calcium, food, early nausea, common discomforts, check-ups, breastfeeding, newborn care, mother's care, vaccines, TB medicine) | That answer | **Answered by AshaVaani**, where she can move it to a visit |

How a level is decided (`lib/triage/`):

1. **Rules first, on the phone.** `triageWithRules` reuses the visit parser and danger-sign checklist, so emergency advice shows even offline. Offline questions wait on the phone and go to the ASHA when the network returns.
2. **Written answers only.** Every answer comes from `lib/triage/content.ts` and shows its source (NHM, MoHFW, WHO, NTEP). The file has a version (`CONTENT_VERSION`) so a reviewed version can be named. The LLM never writes advice.
3. **Worry always reaches the ASHA.** "I am worried" or "chinta hai" makes it at least a visit, whatever else the message asks.
4. **The LLM can only raise a level.** With `LLM_API_KEY` set, the server also asks the LLM to read the message. It can raise the level and add a reason for the ASHA. It can pick a topic only when the rules matched nothing, and only if it reports no symptoms and no danger. If the LLM fails, the rules result stands.

**Before real patients use this:** the answers and rules in `lib/triage/` are a draft. A medical officer must review them, and a native speaker must review the Hindi and Kannada. There is no patient login: the demo picks a household from a list, and anyone can read any demo household's questions. A real deployment needs sign-in, consent under the DPDP Act, and a check of whether the triage counts as a medical device under CDSCO rules. The ASHA sees new cases when she opens the app (the badge refreshes every 15 seconds); there are no push notifications yet.

## What works with no keys

The typed visit, the built-in parser, the danger-sign checklist, on-phone save, offline reload after one online load, sync, and the supervisor page all work with no `.env`.

Copy `.env.example` to `.env` only for the optional pieces. `.env` is gitignored.

| Env var | What it turns on |
| --- | --- |
| `GNANI_API_KEY` | Gnani speech-to-text and text-to-speech, called only from server routes. Without it, the screen says browser voice is in use. Browser speech needs a network. |
| `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | One OpenAI-compatible call that fills the card. `LLM_BASE_URL` is the API root, for example `https://api.openai.com/v1`. Without a key, the built-in parser handles romanized Hindi and Kannada. |
| `SARVAM_API_KEY` | Reserved. Not used yet. |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Optional shared database for Vercel. Without them, the server keeps using the local SQLite file. |

On Vercel, set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` so every serverless instance reads the same visits and patient questions. Docker does not need them: `docker compose up` with no `.env` still stores SQLite on the `ashavaani-data` volume. The supervisor note about sync data resetting is hidden once Turso is configured.

## Offline

1. Open the app once while online so the service worker can cache the shell.
2. Turn the network off. Reload. The register still renders.
3. Type the visit and save. The header shows a pending count. Speech is off, and the screen says it needs a network.
4. Turn the network on. The app POSTs unsynced visits to `/api/sync` and the badge clears.
5. Open **Supervisor**. High-risk visits are listed first. **History** shows past visits for one household. **Settings** has the language switch, **Reset demo data**, and the disclaimer: documentation and reminder aid, not a diagnostic or prescribing tool, demo data only, never enter Aadhaar.

The shot list for a short recording is in [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md). **Reset demo data** clears the phone and the server visits between takes.

## Architecture

Next.js PWA. Voice goes through a small server provider interface (`lib/voice`): Gnani when `GNANI_API_KEY` is set, otherwise the browser Web Speech API. One extract function uses the LLM when `LLM_API_KEY` is set, otherwise the rules parser. Visits sit in IndexedDB on the phone (`synced: false`) and upsert by id into SQLite. Docker keeps that file on a volume. On Vercel the file is `/tmp/ashavaani.db`, or an in-memory list if SQLite will not load, unless `TURSO_DATABASE_URL` is set. With Turso, every instance shares one database. Without it, a live deploy can drop server visits.

## Swap the voice provider

STT and TTS for Gnani live in `lib/voice/gnani.ts` and match the `ServerVoiceProvider` shape in `lib/voice/types.ts`. A Sarvam provider is a new file with that same shape, called from the server routes. The API key stays on the server.

## Vercel

Pranav imports the repo himself. Framework preset: **Next.js**. No env vars are required. Optional: `GNANI_API_KEY`, `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `SARVAM_API_KEY`. For a shared server database set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. Without those, the supervisor page says that server sync data on the live demo may reset.
