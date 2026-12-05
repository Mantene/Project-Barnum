# Project Barnum — The Muddled Lectures

A YouTube channel of short, funny, animated origin stories ("why is it like this?"), hosted by
**Professor Ambrose Muddle**, a clumsy British heron, voiced by ElevenLabs "Chris Brift".
Claude produces each episode end to end; the owner approves the script and the final package.

- Design: `docs/superpowers/specs/2026-12-01-origins-channel-design.md`
- **Read before every episode: `docs/lessons-learned.md`** (mistakes we already made once)
- YouTube channel setup and uploading: `docs/youtube.md`

## Making an episode

1. Research: `episodes/NNN-slug/brief.md`. Claims tagged verified / summary-only / dropped. Only verified claims go in the script.
2. Script: `episodes/NNN-slug/script.json`. Then `npm run script scripts/episode.ts episodes/NNN-slug validate` must show 0 errors and ideally 0 warnings.
3. **Owner approves the script** (send `out/episodes/NNN-script-review.md`). No paid generation before approval.
4. `npm run script scripts/episode.ts episodes/NNN-slug all`. This takes about 12 minutes for a 3-minute episode, so run it in the background.
5. QA yourself (the checklist in `docs/lessons-learned.md`), then send `main.mp4`, `short.mp4` and the thumbnails with SendUserFile. Upload the small files to Drive.
6. **Owner reviews the package.** Fix, re-render (only changed parts cost money), then commit.

## Rules that are easy to forget

- Run scripts with `npm run script …`. It sets the proxy env, and Node's fetch ignores the proxy without it.
- API keys are proxy-injected. Send the literal `proxy-injected`, and never write real keys anywhere.
- Budgets: OpenAI $10 per month (ask before exceeding it), ElevenLabs 121k credits per month. `ledger/` tracks spend, so commit it.
- Drive connector: at most ~3.1 MB per file. Videos go to the owner through SendUserFile (77 MB worked).
- Files imported by compositions must be browser-safe: no `node:` imports (see `src/episode/schema.ts`).
- Remotion is pinned at 4.0.548 and needs zod 4.6.7. Renders use the pre-installed Chromium (`remotion.config.ts`).
- The owner wants confidence tags ([Certain]/[Likely]/[Guessing]) on claims, and no "Great question", "Absolutely" or similar.
- Every description includes the Patreon link (`config/channel.json`) and the music credit (`assets/music/<id>.txt`).
