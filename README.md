# AshaVaani

Voice-first field register for ASHA and ANM workers. Speak a home visit in Hindi, Kannada, or mixed speech. The app fills a visit card, reads it back, and saves it on the phone.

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

Lakshmi Bai (pregnant, 32 weeks) is selected. Type this if you have no microphone:

```text
BP 140 by 90, weight 58 kilo, iron tablets di, pete dard hai
```

The card should say **Refer to PHC today**. Type `weight 56 hai` to correct it. Say or type `haan` or `sahi hai`, or tap **Save visit**.

`docker compose up` builds the image the first time. Synced visits are stored in SQLite on the `ashavaani-data` volume, so they are still there after a restart.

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
5. Open **Supervisor view**. High-risk visits are listed first.

The shot list for a short recording is in [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md). **Reset demo data** clears the phone and the server visits between takes.

## Architecture

Next.js PWA. Voice goes through a small server provider interface (`lib/voice`): Gnani when `GNANI_API_KEY` is set, otherwise the browser Web Speech API. One extract function uses the LLM when `LLM_API_KEY` is set, otherwise the rules parser. Visits sit in IndexedDB on the phone (`synced: false`) and upsert by id into SQLite. Docker keeps that file on a volume. On Vercel the file is `/tmp/ashavaani.db`, or an in-memory list if SQLite will not load, so a live deploy can drop server visits. Run Docker when the sync list should persist.

## Swap the voice provider

STT and TTS for Gnani live in `lib/voice/gnani.ts` and match the `ServerVoiceProvider` shape in `lib/voice/types.ts`. A Sarvam provider is a new file with that same shape, called from the server routes. The API key stays on the server.

## Vercel

Pranav imports the repo himself. Framework preset: **Next.js**. No env vars are required. Optional: `GNANI_API_KEY`, `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `SARVAM_API_KEY`. The supervisor page says that server sync data on the live demo may reset.
