# AshaVaani

Voice-first field register for ASHA and ANM workers. Speak a home visit in Hindi, Kannada, or mixed speech. The app fills a visit card, reads it back, and saves it on the phone.

Hackathon demo for “India Runs on Voice” (healthcare access). Households are fictional and labelled **DEMO DATA**. No Aadhaar. No government system.

## Run

No API keys and no `.env` file are required.

```bash
docker compose up --build
```

Open http://localhost:3000

Lakshmi Bai (pregnant, 32 weeks) is selected. Type this if you have no microphone:

```text
BP 140 by 90, weight 58 kilo, iron tablets di, pete dard hai
```

The card should say **Refer to PHC today**. Type `weight 56 hai` to correct it. Say or type `haan` or `sahi hai`, or tap **Save visit**.

The visit is stored on the phone first. A header badge counts visits that are not synced yet. When the phone is online, the app POSTs them to `/api/sync`, which upserts them by id into SQLite on the `ashavaani-data` volume. Open http://localhost:3000/supervisor for today's synced visits. High-risk visits are listed first.

After one online load, the service worker keeps the register available offline. Typing still uses the on-phone parser. Speech needs a network, and the screen says so.

## Optional keys

Copy `.env.example` to `.env`. `.env` is gitignored.

- `GNANI_API_KEY` — Gnani speech-to-text and text-to-speech, called only from server routes. Without it, the screen says the browser voice is in use.
- `LLM_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL` — one OpenAI-compatible call to fill the card. `LLM_BASE_URL` is the API root, for example `https://api.openai.com/v1`. Without a key, a built-in parser handles romanized Hindi and Kannada.
- `SARVAM_API_KEY` — reserved for a later provider. Not used yet.
