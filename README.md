# AshaVaani

Two demo modes on one phone. **ASHA** is the field register: speak a home visit in Hindi, Kannada, or mixed speech, fill a visit card, read it back, and save it. **Patient / family** is a thin demo on top of the same checklist. A full patient app = phase 2.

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

**ASHA** (home, `/`) is the register: due list, visit card, checklist, offline save, and sync. **Patient / family** (`/patient`) lets a demo household — Meena, Radha, Kamala, or Ramesh — speak or type. No login, no Aadhaar, no phone number. Switch with the chips on the first screen or in Settings. A full patient app = phase 2. This build is the demo slice only.

Typed or spoken text in patient mode is checked only against the same danger-sign checklist. A match, or anything unclear, shows one fixed line: “Your ASHA has been notified. If severe, go to PHC / call 108 now.” Routine questions open a fixed card from `lib/info-cards.json` (version on the file). Cards are Hindi, Kannada, and English, cite NHM, MoHFW, WHO, or NTEP, and say “Approved demo content - reviewed list, not medical advice.” Patient mode does not call the LLM.

Escalations sit on the phone and sync through `/api/sync`. The ASHA home queue lists them. **Mark seen** or **Start visit**. The supervisor page lists them too.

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

## What works with no keys

The typed visit, the built-in parser, the danger-sign checklist, on-phone save, offline reload after one online load, sync, and the supervisor page all work with no `.env`.

Copy `.env.example` to `.env` only for the optional pieces. `.env` is gitignored.

| Env var | What it turns on |
| --- | --- |
| `GNANI_API_KEY` | Gnani speech-to-text and text-to-speech, called only from server routes. Without it, the screen says browser voice is in use. Browser speech needs a network. |
| `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` | One OpenAI-compatible call that fills the card. `LLM_BASE_URL` is the API root, for example `https://api.openai.com/v1`. Without a key, the built-in parser handles romanized Hindi and Kannada. |
| `SARVAM_API_KEY` | Reserved. Not used yet. |

## Offline

1. Open the app once while online so the service worker can cache the shell.
2. Turn the network off. Reload. The register still renders.
3. Type the visit and save. The header shows a pending count. Speech is off, and the screen says it needs a network.
4. Turn the network on. The app POSTs unsynced visits to `/api/sync` and the badge clears.
5. Open **Supervisor**. High-risk visits are listed first. **History** shows past visits for one household. **Settings** has the language switch, **Reset demo data**, and the disclaimer: documentation and reminder aid, not a diagnostic or prescribing tool, demo data only, never enter Aadhaar.

The shot list for a short recording is in [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md). **Reset demo data** clears the phone and the server visits between takes.

## Architecture

Next.js PWA. Voice goes through a small server provider interface (`lib/voice`): Gnani when `GNANI_API_KEY` is set, otherwise the browser Web Speech API. One extract function uses the LLM when `LLM_API_KEY` is set, otherwise the rules parser. Visits sit in IndexedDB on the phone (`synced: false`) and upsert by id into SQLite. Docker keeps that file on a volume. On Vercel the file is `/tmp/ashavaani.db`, or an in-memory list if SQLite will not load, so a live deploy can drop server visits. Run Docker when the sync list should persist.

## Swap the voice provider

STT and TTS for Gnani live in `lib/voice/gnani.ts` and match the `ServerVoiceProvider` shape in `lib/voice/types.ts`. A Sarvam provider is a new file with that same shape, called from the server routes. The API key stays on the server.

## Vercel

Pranav imports the repo himself. Framework preset: **Next.js**. No env vars are required. Optional: `GNANI_API_KEY`, `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `SARVAM_API_KEY`. The supervisor page says that server sync data on the live demo may reset.
