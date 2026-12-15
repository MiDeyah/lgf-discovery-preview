# media/w10 — "Meet Faraway", the narrated tour (Refinement 10)

**Prototype narration for founder review.** Not an approved brand voice.

| | |
|---|---|
| File | `tour.mp3` · 92.2 s · MP3 44.1 kHz mono 96 kbps · −24.9 LUFS integrated, −5.4 dBFS peak (matched to the other prototype narrations, about −24.5 LUFS) |
| Provider | ElevenLabs (the founders' existing account, through the connected ElevenLabs connector) |
| Voice | Library voice **Anne Marie – Warm & Engaging Narrator**, voice ID `auaFJTTQOO9J6Fpt05qJ` (category: professional library voice; not a clone, not a designed voice, not Finch's or Mallow's voice) |
| Model | `eleven_v4`, default voice settings, one continuous take (one generation of the whole script). Audio tags used: `[warmly]`, `[curious]`, `[long pause]` between chapters, `[pause]` before "Let's go Faraway". |
| Post | 0.6 s silence added in front, 1.5 s behind; two-pass `loudnorm` (I −24.5, TP −3, linear); re-encoded with LAME. No music, no effects. |
| Auditions | The Welcome chapter in Emma (`Gdj2QBsAjgQnu3rwg2ZN`), Anne Marie and Oliver (`lo1O1Dz1Tu4FWVEPaxuT`); kept out of the repo in `_review/narrated/auditions/`. |
| Credits | 3 auditions × 115 + full take 753 = **1,098 credits** (about US$0.18 at the shown rate). Word alignment (Scribe on the take): 0 credits. No retakes. |
| Cues | `tour.cues.json` (generated from `assets/tour-manifest.js`, which the page reads). Measured from this file; see `_review/narrated/components.md` to re-measure after a new take. |
| Transcript | `tour.transcript.md` |

The other prototype recordings (intro, stories, greetings) use the Google Cloud stock voice “Kore” and
Google stock voices for Finch and Mallow. This voice sounds different; whether the brand keeps one
narrator across all recordings is the founders' call.
