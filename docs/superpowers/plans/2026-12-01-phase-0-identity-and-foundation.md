# Phase 0: Identity and Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the project skeleton and the paid-API clients, then use them to settle the channel's identity: the professor mascot as a lip-syncing SVG puppet, his voice, and the names. This phase ends with an owner-approved puppet test clip.

**Architecture:** This is a TypeScript monorepo-style project.
- A Remotion project in `src/` holds the compositions and the puppet.
- Small typed pipeline modules in `src/pipeline/` handle the API clients, the cost ledger and alignment.
- Thin CLI scripts in `scripts/` call those modules.
- Generated media goes to the git-ignored `media/` folder. Claude uploads it to Google Drive with the Drive MCP connector. That is a tool call, not code.

Phase 1, the episode pipeline and the pilot, gets its own plan once this phase's decisions are locked, because its components depend on the chosen puppet.

**Tech Stack:**
- Node 22, TypeScript
- Remotion 4.0.548 (`remotion`, `@remotion/cli`, `@remotion/google-fonts`)
- vitest for tests, `tsx` to run scripts
- FFmpeg 6.1
- OpenAI Images API and ElevenLabs API

**Spec:** `docs/superpowers/specs/2026-12-01-origins-channel-design.md`

## Global Constraints

- API keys are never written to the repo, `.env` files or environment variables. The proxy injects them. Code sends the literal placeholder `proxy-injected` in `Authorization: Bearer …` (OpenAI) and in `xi-api-key` (ElevenLabs).
- OpenAI budget is $10 per calendar month. Ask the owner before exceeding it. Phase 0 mascot exploration is capped at about $5. Use `gpt-image-2` for drafts and exploration and `gpt-image-2.6` (API model `gpt-image-2.6-sunburst`) for final assets.
- ElevenLabs quota is 121,000 credits per month. Phase 0 voice auditions are capped at 3,000 credits.
- The mascot is a somewhat clumsy British professor who really knows his subject. He is a cartoon, never a realistic human. His look is flat vector, so it matches style board option 2 + 4 (https://claude.ai/artifact/K5MQwcvcxYsVvQZqd6YVzo).
- The SVG puppet has separate body, eyes, brows and arms, 6–8 mouth shapes and a pose library.
- Concept prompts ask for simple, rig-friendly shapes: flat fills, few overlapping parts, a clear face.
- Final audio is normalized to −14 LUFS. Video renders at 1920×1080, 30 fps.
- Generated binaries never go into git. They live in `media/` (git-ignored), and owner-facing copies go to Google Drive under `Project Barnum/` (channel folder) → `phase-0/`.
- Every owner choice in this phase gets recorded in `src/brand/identity.ts` and committed.

## Review Focus

1. **An API call fails partway through a batch** (429, 5xx, or a content-policy 400). Expected: 429 and 5xx retry with backoff up to 3 times. A failed call adds no ledger entry. Files already generated are kept. Re-running the script skips outputs that already exist. Tests: `images.test.ts::retries 429 then succeeds`, `::does not charge ledger on failure`, and `scripts` skip-existing behaviour in Task 5.
2. **A request would break the budget.** Expected: the script stops *before* calling the API and prints the month's spend, the requested cost and the cap. Tests: `ledger.test.ts::assertWithinBudget throws BudgetExceededError`.
3. **Alignment text contains punctuation, digits, apostrophes or non-ASCII** ("O.K.", "1839", "don't", "café", "—"). Expected: words are still grouped correctly, and visemes fall back to `rest` for characters they don't know without crashing. Tests: `alignment.test.ts::handles punctuation and digits`, `visemes.test.ts::unknown characters map to rest`.
4. **The ledger file is missing, or the month rolls over** (December to January). Expected: a missing file counts as zero spend, and each month totals separately. Tests: `ledger.test.ts::missing file is zero`, `::months are separate`.
5. **Headless render runs before Google Fonts have loaded.** Expected: the text renders in the brand fonts, not a fallback. Test: the Task 6 still-render check compares against a fallback-font render. Fonts are self-hosted in `public/fonts` and loaded via `@remotion/fonts` `loadFont()` at module top level, which blocks the render until they're ready. (This replaced `@remotion/google-fonts`, because the render browser cannot reach Google Fonts here.)

---

### Task 1: Project scaffold and brand tokens

**Files:**
- Create: `package.json`, `tsconfig.json`, `remotion.config.ts`, `.gitignore`, `vitest.config.ts`
- Create: `src/index.ts` (registerRoot), `src/Root.tsx`, `src/brand/tokens.ts`, `src/brand/identity.ts`
- Test: `tests/brand/tokens.test.ts`

**Interfaces:**
- Produces:
  - `tokens.colors: { teal, tealDark, orange, yellow, ink, navy, paper }` (hex strings) and `tokens.fonts: { display: 'Baloo 2', kinetic: 'Archivo Black', body: 'Inter' }`
  - `identity: { channelName: string | null; professorName: string | null; voiceId: string | null; conceptId: string | null }`, with all values starting as `null`
  - npm scripts `test`, `studio`, `render`, `still`, `script` (`tsx`)

- [ ] **Step 1:** Write `tests/brand/tokens.test.ts`. It asserts that every color matches `/^#[0-9a-f]{6}$/` and that `tokens.colors` has exactly the 7 keys above. Starting values come from the style board: teal `#1fa5a0`, tealDark `#178c88`, orange `#ff8a3d`, yellow `#ffd43b`, ink `#1b1e27`, navy `#151a33`, paper `#fbfaf6`.
- [ ] **Step 2:** Run `npx vitest run tests/brand`. Expected: FAIL (module not found).
- [ ] **Step 3:** Create the scaffold.
  - Pin `remotion`, `@remotion/cli` and `@remotion/google-fonts` to exactly `4.0.548`.
  - `.gitignore` covers `node_modules/`, `media/` and `out/`.
  - `Root.tsx` registers one placeholder composition, `Hello` (1920×1080, 30 fps, 60 frames).
  - Before committing, read the Remotion license (`node_modules/remotion/LICENSE.md`) and add one line to the spec's §5 recording whether free use applies to an individual.
- [ ] **Step 4:** Run `npx vitest run` and `npx remotion compositions src/index.ts`. Expected: tests PASS, and `Hello` is listed.
- [ ] **Step 5:** Commit: `chore: scaffold Remotion project and brand tokens`.

### Task 2: Cost ledger and budget guard

**Files:**
- Create: `src/pipeline/ledger.ts`
- Test: `tests/pipeline/ledger.test.ts`

**Interfaces:**
- Produces:
  - `type Service = 'openai' | 'elevenlabs'`
  - `type LedgerEntry = { ts: string; service: Service; amount: number; unit: 'usd' | 'credits'; purpose: string; episode?: string }`
  - `recordSpend(entry: Omit<LedgerEntry,'ts'>, opts?: { dir?: string; now?: Date }): void`. It appends one JSON line to `ledger/YYYY-MM.jsonl` (default dir `ledger/`, committed).
  - `monthTotal(service: Service, opts?: { dir?: string; now?: Date }): number`
  - `totalByPurposePrefix(service: Service, prefix: string, opts?: { dir?: string }): number`. It sums all months, for phase caps such as `phase0-`.
  - `assertWithinBudget(service: Service, requested: number, opts?: { dir?: string; now?: Date; override?: boolean }): void`. It throws `BudgetExceededError` (with fields `service`, `spent`, `requested`, `cap`).
  - `BUDGET = { openai: 10, elevenlabs: 121000 }`

- [ ] **Step 1:** Write tests in a temp dir:
  - `records and totals spend`: two openai entries of 1.25 and 0.5 total `1.75`.
  - `missing file is zero`.
  - `months are separate`: an entry with `now = 2026-12-31` does not count toward `now = 2027-01-01`.
  - `assertWithinBudget throws BudgetExceededError` when spent is 9.5 and requested is 0.6. It does not throw with `override: true`.
  - `elevenlabs uses credits cap 121000`.
  - `totalByPurposePrefix sums across months`: entries with purposes `phase0-concepts` (December) and `phase0-round2` (January) are summed, and `episode-001` is excluded.
- [ ] **Step 2:** Run `npx vitest run tests/pipeline/ledger.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `ledger.ts` with synchronous `fs` append and read. Month key: `now.toISOString().slice(0,7)`.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add cost ledger and budget guard`.

### Task 3: OpenAI image client

**Files:**
- Create: `src/pipeline/http.ts`, `src/pipeline/images.ts`, `config/pricing.json`
- Test: `tests/pipeline/images.test.ts`

**Interfaces:**
- Consumes: `recordSpend`, `assertWithinBudget` (Task 2)
- Produces:
  - `fetchWithRetry(url: string, init: RequestInit, opts?: { retries?: number; baseDelayMs?: number; fetchImpl?: typeof fetch }): Promise<Response>`. It retries on 429 and 5xx, up to 3 times by default, with exponential backoff. It returns any other response as-is.
  - `class ApiError extends Error { status: number; body: string }`
  - `generateImage(req: { prompt: string; model: 'gpt-image-1-mini' | 'gpt-image-2.6'; size: '1024x1024' | '1536x1024' | '1024x1536'; quality?: 'low'|'medium'|'high'; background?: 'transparent'|'opaque'; outPath: string; purpose: string; episode?: string }, deps?: { fetchImpl?: typeof fetch; ledgerDir?: string }): Promise<{ path: string; costUsd: number }>`

- [ ] **Step 1:** Write tests with a mocked `fetchImpl`:
  - `posts to images/generations with placeholder auth`: URL `https://api.openai.com/v1/images/generations`, header `Authorization: Bearer proxy-injected`, body contains `model` and `prompt`.
  - `writes decoded PNG`: the response `data[0].b64_json` is decoded to `outPath`.
  - `records ledger cost from pricing.json`.
  - `retries 429 then succeeds`.
  - `does not charge ledger on failure`: a 400 throws `ApiError` and the ledger is empty.
  - `checks budget before calling`: with 9.99 already spent, `fetchImpl` is never called.
- [ ] **Step 2:** Run `npx vitest run tests/pipeline/images.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the client.
  - `config/pricing.json` maps `model → quality → size → usd`. Fill it from OpenAI's current pricing page at implementation time, and note the date checked in the file.
  - If the real API names the model differently (the account lists `gpt-image-2.6-sunburst` and `gpt-image-2.6-flare`), map `gpt-image-2.6` to the one that `GET /v1/models` and a single low-quality test call show works. Record the choice in `pricing.json`.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then make one real `gpt-image-1-mini` low-quality 1024×1024 call (prompt: "a flat vector teal circle"). Expected: a PNG is written and the ledger has one entry.
- [ ] **Step 5:** Commit: `feat: add OpenAI image client with retry and ledger`.

### Task 4: ElevenLabs voice client, alignment and visemes

**Files:**
- Create: `src/pipeline/voice.ts`, `src/pipeline/alignment.ts`, `src/puppet/visemes.ts`
- Test: `tests/pipeline/voice.test.ts`, `tests/pipeline/alignment.test.ts`, `tests/puppet/visemes.test.ts`, `tests/fixtures/alignment-ok.json`

**Interfaces:**
- Consumes: `fetchWithRetry`, `ApiError` (Task 3); ledger (Task 2)
- Produces:
  - `type CharAlignment = { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] }`
  - `type Word = { text: string; start: number; end: number }`
  - `listVoices(deps?): Promise<{ voiceId: string; name: string; labels: Record<string,string> }[]>`, using GET `https://api.elevenlabs.io/v1/voices`
  - `synthesize(req: { voiceId: string; text: string; modelId?: string; outPath: string; purpose: string; episode?: string }, deps?): Promise<{ audioPath: string; alignment: CharAlignment; credits: number }>`
    - Uses POST `/v1/text-to-speech/{voiceId}/with-timestamps` and writes `audio_base64` as MP3.
    - Writes the alignment JSON next to the audio as `<outPath>.alignment.json`.
    - Credits are recorded as `text.length`. Default model: the current ElevenLabs flagship multilingual model, confirmed from `GET /v1/models` at implementation time.
  - `charsToWords(a: CharAlignment): Word[]`
  - `type MouthShape = 'rest'|'A'|'E'|'I'|'O'|'U'|'MBP'|'FV'|'L'` (9 shapes, which covers the spec's "6–8" plus rest)
  - `mouthAt(timeSeconds: number, a: CharAlignment): MouthShape`

- [ ] **Step 1:** Write the failing tests.
  - **alignment:** `groups words`, where "Why do we say OK?" gives 5 words with the timings from the fixture. `handles punctuation and digits`: "O.K. in 1839, don't—café" gives `['O.K.','in','1839,',"don't—café"]`. Words split only on whitespace, and timing runs from the first character to the last.
  - **visemes:** `vowel maps to vowel shape` (a→A, e→E, i→I, o→O, u→U). `m/b/p → MBP`, `f/v → FV`, `l → L`. `silence between words → rest`. `unknown characters map to rest` (digits, `—`, `é` → `E` by NFD base letter, `€` → rest).
  - **voice:** `sends xi-api-key placeholder`, `writes audio and alignment files`, `records credits = text length`, `checks budget before calling`.
- [ ] **Step 2:** Run `npx vitest run tests/pipeline tests/puppet`. Expected: FAIL.
- [ ] **Step 3:** Implement the three modules.
  - `mouthAt` finds the character whose `[start,end)` contains the time. Spaces and times outside every character map to `rest`.
  - Consonants not listed above take the shape of the nearest vowel in the same word, falling back to `E`.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: `feat: add ElevenLabs client, word alignment and viseme mapping`.

### Task 5: Mascot concept exploration ★ owner picks

**Files:**
- Create: `prompts/mascot/concepts.yaml`, `scripts/mascot-concepts.ts`, `scripts/contact-sheet.ts`
- Modify: `src/brand/identity.ts` (`conceptId`)

**Interfaces:**
- Consumes: `generateImage` (Task 3)
- Produces: `media/phase0/concepts/<id>.png`, `media/phase0/concepts/sheet.html`, and the owner's chosen `conceptId`

- [ ] **Step 1:** Write `concepts.yaml` with 8 concept directions.
  - Each has an `id` and a full prompt. Every prompt shares a base: flat vector cartoon, thick clean outlines, flat fills, simple rig-friendly shapes, front three-quarter view, neutral pose, plain background, palette hint from `tokens`. Every prompt describes a somewhat clumsy British professor who knows his subject, a cartoon, not a realistic human.
  - Vary the directions: a human tweed professor, an owl, a walrus, a bespectacled bookworm, a living quill/inkpot, a tortoise, a heron, and a hedgehog. Each wears professor signifiers such as tweed, bow tie, half-moon glasses or a mortarboard.
- [ ] **Step 2:** Write `mascot-concepts.ts`.
  - It generates each concept with `gpt-image-1-mini`, `quality: 'medium'`, `1024x1024`, and purpose `phase0-concepts`.
  - It skips ids whose PNG already exists.
  - It stops before any call where `totalByPurposePrefix('openai','phase0-')` plus that call's price would exceed $5. `assertWithinBudget` still enforces the $10 monthly cap.
  - `contact-sheet.ts` writes a simple HTML grid of the PNGs with their ids.
- [ ] **Step 3:** Run `npm run script scripts/mascot-concepts.ts`. Expected: 8 PNGs, and total spend recorded under $5.
- [ ] **Step 4:** Owner review.
  - Publish the contact sheet as an Artifact, embedding the PNGs as data URIs.
  - Upload the PNGs to Drive at `Project Barnum/phase-0/concepts/`.
  - Ask the owner to pick one, or to ask for a round 2 that refines the 2 favourites with `gpt-image-2.6` at `high` quality, still within the $5 cap.
  - Also propose 6–8 professor names that fit the chosen direction, and ask the owner to pick or suggest one.
- [ ] **Step 5:** Record `conceptId` and `professorName` in `identity.ts`. Commit the prompts, scripts and identity: `feat: mascot concept exploration; owner chose <id>`.

### Task 6: Voice audition and names ★ owner picks

**Files:**
- Create: `scripts/voice-audition.ts`, `prompts/voice/audition-line.txt`
- Modify: `src/brand/identity.ts` (`voiceId`, `channelName`)

**Interfaces:**
- Consumes: `listVoices`, `synthesize` (Task 4)
- Produces: `media/phase0/voices/<voiceId>.mp3`, and the owner's chosen `voiceId` and `channelName`

- [ ] **Step 1:** Write the audition line (about 300 characters) in the professor's voice. It should have a confident fact, a clumsy stumble and a word origin. For example: "Ah — 'OK'! Born in Boston in 1839 as a joke… *oll korrect*. Dreadful spelling. Deliberately dreadful. Now where did I put my— ah. On my head. Splendid."
- [ ] **Step 2:** Write `voice-audition.ts`.
  - It filters `listVoices()` to labels `accent` containing `british` and `gender = male`. If more than 8 match, it takes the first 8 ordered by `name`.
  - It synthesizes the line for each voice, skipping any that already exist.
  - It refuses to start if 8 × the line length plus `totalByPurposePrefix('elevenlabs','phase0-')` would exceed the 3,000-credit phase-0 cap. Use purpose `phase0-voices`.
- [ ] **Step 3:** Run it. Expected: up to 8 MP3s plus alignment files, with about 2,400 credits recorded.
- [ ] **Step 4:** Owner review.
  - Upload the MP3s to Drive at `Project Barnum/phase-0/voices/` and list each with its voice name.
  - Owner picks a voice.
  - Propose 8 channel names that fit "why is it like this?" origins with the professor as host. Check each name's YouTube handle with the `api-anything` `youtube.getChannel`: an error or empty result means the handle may be free. Owner picks one.
- [ ] **Step 5:** Record `voiceId` and `channelName` in `identity.ts`. Commit: `feat: voice audition; owner chose voice and channel name`.

### Task 7: Professor SVG puppet

**Files:**
- Create: `src/puppet/Professor.tsx`, `src/puppet/parts/*.tsx` (one file per part: Body, Head, Eyes, Brows, Mouth, ArmLeft, ArmRight, Props), `src/puppet/poses.ts`, `src/puppet/fonts.ts`
- Test: `tests/puppet/professor.test.tsx`

**Interfaces:**
- Consumes: `MouthShape` (Task 4), `tokens` (Task 1), the concept PNG for `identity.conceptId` (Task 5)
- Produces:
  - `type Pose = 'neutral'|'explain'|'point'|'triumph'|'oops'|'shrug'|'think'`
  - `type Emotion = 'neutral'|'happy'|'surprised'|'smug'|'flustered'`
  - `<Professor pose: Pose; mouth: MouthShape; emotion?: Emotion; blink?: boolean; lookX?: number /* -1..1 */; scale?: number />`. It renders inside a 600×800 viewBox with its origin at the feet.
  - `poses: Record<Pose, { armLeft: number; armRight: number; bodyTilt: number; prop?: 'chalk'|'book'|'pointer' }>` (angles in degrees)

- [ ] **Step 1:** Write the tests with `react-dom/server` `renderToStaticMarkup`:
  - `renders every pose × mouth without throwing`: 7 × 9 combinations, each producing a non-empty `<svg`.
  - `mouth shape changes markup`: `A` differs from `MBP`.
  - `blink closes eyes`: the markup contains `data-eyes="closed"`.
- [ ] **Step 2:** Run `npx vitest run tests/puppet/professor.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Build the puppet.
  - Hand-trace the chosen concept into flat SVG parts, faithful to its silhouette, colors and expression, simplified for rigging.
  - Arms rotate about the shoulder pivot. Each mouth shape is its own path.
  - Use only `tokens.colors`, plus at most 3 extra puppet colors, defined in `tokens.ts` as `tokens.puppet`.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then render a still of each pose and emotion with `npx remotion still` from a `PuppetSheet` composition (a grid of all poses), and inspect it visually against the concept PNG.
- [ ] **Step 5:** Commit: `feat: professor SVG puppet with poses and mouth shapes`.

### Task 8: Puppet test clip ★ owner approves

**Files:**
- Create: `src/compositions/PuppetTest.tsx`, `scripts/render-puppet-test.ts`, `scripts/loudnorm.ts`
- Modify: `src/Root.tsx` (register `PuppetTest`, `PuppetSheet`)

**Interfaces:**
- Consumes: `Professor`, `poses` (Task 7); `mouthAt` (Task 4); the chosen voice's audition audio and alignment (Task 6)
- Produces:
  - `out/phase0/puppet-test.mp4` (1920×1080, 30 fps, −14 LUFS)
  - `loudnorm(inPath: string, outPath: string, targetLufs = -14): Promise<void>`, an FFmpeg two-pass `loudnorm` that Phase 1 reuses

- [ ] **Step 1:** Write `tests/pipeline/loudnorm.test.ts`. It generates a 2 s sine wave at −30 LUFS with FFmpeg, runs `loudnorm`, then measures with `ffmpeg -af ebur128` and asserts the integrated loudness is within ±1 of −14.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement `loudnorm.ts` and `PuppetTest.tsx`.
  - The clip runs about 15–20 s on the teal set.
  - The professor speaks the audition line, with lip-sync from `mouthAt` and blinks every 3–5 s.
  - He moves through `explain → point → oops → triumph`.
  - The "oops" beat is the clumsy gag: the chalk drops on a spring.
  - Kinetic type pops "oll korrect" and collapses it to "OK", reusing the style board motion.
- [ ] **Step 4:** Run the tests (expected: PASS), then `npm run script scripts/render-puppet-test.ts`. Expected: the MP4 exists, `ffprobe` shows 1920×1080 at 30 fps, and loudness measures −14 ±1 LUFS.
- [ ] **Step 5:** Owner review and Drive test.
  - Upload the MP4 to `Project Barnum/phase-0/` with the Drive connector's file-reference upload. This also checks whether the connector accepts large MP4s. Record the result and file size in the spec's §7. If it fails, note the fallback to Git LFS.
  - Owner approves, or requests changes, which loop back to Task 7.
- [ ] **Step 6:** Commit: `feat: puppet test clip and loudness normalization`.

### Task 7R: Painted sprite puppet (owner change, replaces Task 7's vector art)

The owner reviewed the Task 8 clip and found the vector puppet too simple. A spike
(`media/phase0/spike/`) proved that a masked `gpt-image-2.6` edit of the beak changes only
0.7% of pixels outside the mask. Those pixels are discarded by compositing.

**Files:**
- Modify: `src/pipeline/images.ts` (add `editImage`)
- Create: `src/puppet/sprites/geometry.ts` (regions), `src/puppet/sprites/build.ts` (masks and compositing via `sharp`), `prompts/mascot/sprites.json`, `scripts/mascot-sprites.ts`, `public/puppet/**`
- Modify: `src/puppet/Professor.tsx` (raster layers, same props minus vector-only ones)
- Test: `tests/pipeline/images.test.ts`, `tests/puppet/geometry.test.ts`, `tests/puppet/professor.test.tsx`

**Interfaces:**
- `editImage(req: ImageRequest & {images: string[]; mask?: string}, deps?)`. Uses POST `/v1/images/edits` (multipart), with the same budget, ledger and retry behaviour as `generateImage`.
- `REGIONS: {head: Polygon[]; torso: Polygon[]; legs: Polygon[]; beak: Polygon; eyes: Polygon}` in the 1024×1536 master space.
- The editable area for a pose edit is everything outside head ∪ torso ∪ legs.
- Sprite files:
  - `public/puppet/pose-<pose>.png`: full canvas, with the beak and eye regions cut out.
  - `public/puppet/beak-<shape>.png` and `public/puppet/eyes-<state>.png`: full canvas, opaque only inside their region.
  - Eye states are `neutral|happy|surprised|smug|flustered|closed`.
- `<Professor pose mouth emotion? blink? scale? hideProp? spareSpectacles?>`. It renders three stacked `<Img>` layers, and `data-*` attributes are kept for the tests. The `lookX`, `armLeft`, `armRight` and `headDy` overrides are removed. `bodyTilt` is kept as a whole-sprite rotation.

**Steps (TDD for the code; the owner reviews the art):**
1. Write the `editImage` tests (multipart to `/v1/images/edits`, mask attached, ledger and budget). See them fail, implement, see them pass.
2. Write the geometry tests: the beak and eye regions don't overlap, every region is inside the canvas, and the beak region sits inside head ∪ the beak extension. See them fail, implement, see them pass.
3. Run `scripts/mascot-sprites.ts`. It covers 6 pose edits, 8 beak edits and 6 eye edits, at about $1.10 total under the phase-0 $5 cap, and skips any output that already exists. Then build `public/puppet/`.
4. Visually check a sheet of every pose, beak and eye state. Regenerate any bad item by deleting it and re-running.
5. Update the Professor tests (layer srcs per pose, mouth and eye state; blink selects `eyes-closed`). See them fail, re-implement, see them pass.
6. Re-render `PuppetTest`, normalize loudness, upload to Drive and get the owner's review.

### Task 9: Lock Phase 0

**Files:**
- Modify: `src/brand/tokens.ts` (final palette, if the puppet changed it), `docs/superpowers/specs/2026-12-01-origins-channel-design.md` (§10, mark Phase 0 done with the chosen names, voice and concept)

- [ ] **Step 1:** Run `npx vitest run`. Expected: all PASS. Check that every field in `identity.ts` is non-null.
- [ ] **Step 2:** Update the spec's §10, and commit and push: `docs: Phase 0 complete`.
- [ ] **Step 3:** Hand off. Tell the owner Phase 0 is done, and start writing the Phase 1 plan (episode pipeline + pilot "Why do we say OK?").
