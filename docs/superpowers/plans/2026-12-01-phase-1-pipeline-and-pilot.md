# Phase 1: Episode Pipeline and Pilot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a repeatable pipeline that turns an approved episode script into an upload-ready package, then use it to produce the pilot "Why do we say OK?".

**Architecture:**
- **Episode folder:** each episode lives in `episodes/NNN-slug/` with `brief.md` and `script.json`, which are committed.
- **CLI:** `scripts/episode.ts` runs one stage at a time (`validate | voice | assets | render | short | thumbnail | package`). Every stage caches by content hash, so re-running only redoes what changed.
- **Media:** generated media goes to the git-ignored `media/episodes/NNN/`, and anything the renderer needs is copied to `public/media/episodes/NNN/`.
- **Rendering:** Remotion renders `Episode` (16:9), `Short` (9:16) and `Thumbnail` stills from one resolved `EpisodeManifest`.

**Tech Stack:**
- Existing: Remotion 4.0.548, TypeScript, vitest, sharp, FFmpeg.
- New: `zod` for the script schema.
- APIs: ElevenLabs (TTS with timestamps, sound generation) and OpenAI `gpt-image-2.6`.

**Spec:** `docs/superpowers/specs/2026-12-01-origins-channel-design.md` (sections 2, 4, 6, 7, 8, 9). Phase 0 code is in `src/pipeline/`, `src/puppet/` and `scripts/`.

## Global Constraints

**Format and loudness**
- Main video: 3–5 minutes, 16:9, 1920×1080, 30 fps.
- Script length: about 450–750 words, with a joke beat roughly every 10–15 seconds.
- Short: 9:16, 1080×1920, under 60 s. It is a separate composition that reuses the episode's assets, not a crop.
- Thumbnails: 2 variants, 1280×720.
- Final audio −14 LUFS (`loudnorm` from Phase 0).

**Story and content**
- Story shape (a guide, varied per video): cold-open gag → question → popular, often wrong, explanation → real story with evidence → twist or modern payoff → sign-off gag.
- Adulting episodes (`series: "adulting"`) use the collage look for props and end with a "this is history, not advice" card. No "you should…", no product or rate comparisons.
- Every factual claim traces to a source listed in the description.
- Vary scene layouts between videos: no single fixed timeline template (YouTube inauthentic-content guardrail, spec §6).
- Gags must be ones the puppet can actually show. Prop gags that need puppet variants not yet built (for example, spectacles off the beak) are out of scope.

**Budget and services**
- About 10 minutes of generated speech per episode, including retakes. Re-voice only changed scenes.
- About $2 of images per episode. The monthly OpenAI budget is $10; ask the owner before exceeding it.
- Keys are proxy-injected. Send the placeholder `proxy-injected`, and run scripts via `npm run script` (which sets `NODE_USE_ENV_PROXY=1`).

**Delivery**
- Finished MP4s go to the owner through `SendUserFile`, not Google Drive.
- Drive (`config/drive.json` root `1jBG5W2-oeWJuRCTO10K0U-TIVpVLaI8f`) holds only files under 3.1 MB: thumbnails, `description.txt`, `captions.srt`, `cost.md`.
- Music comes from `assets/music/<id>.mp3`, committed alongside the owner's attribution file `<id>.txt`. Tracks so far: `thingamajig` (Audionautix, CC BY 3.0) and `thatched-villagers-v2` (Kevin MacLeod, CC BY 4.0). More tracks can be pulled from the owner's Drive `music` folder (`1FACSe96_yyjlROa-xdmvOmyLtxw5fOxA`; each under 3.1 MB).
- CC BY music must be credited: the description includes the track's `.txt` lines verbatim.
- `EpisodeScript` gets a `music: string` field (a track id that must exist in `assets/music/`).

## Review Focus

1. **A script edited after voicing:** only scenes whose narration changed are re-voiced; unchanged scenes reuse the cached audio and spend no credits. Test: `voiceStage.test.ts::re-voices only changed scenes`.
2. **Narration with digits or abbreviations** ("1839", "O.K."): lip-sync still moves, using ElevenLabs `normalized_alignment` when present, and validation warns about digits. Tests: `voice.test.ts::stores normalized alignment`, `schema.test.ts::warns on digits`.
3. **A beat or SFX cue naming a word that isn't in the scene's narration:** validation fails with the scene id and the word, rather than the cue silently never firing. Test: `schema.test.ts::rejects cue word not in narration`.
4. **Scenes shorter than YouTube's 10-second chapter minimum:** they are merged into the previous chapter, and the first chapter is always 0:00. Test: `describe.test.ts::merges short chapters`.
5. **A music track shorter or longer than the episode:** short tracks loop, and every track fades out over the last 2 s. With no music, the render still works and prints a warning. Test: `music.test.ts::loops and fades`.

---

### Task 1: Soften patch seams

The faint square outline at the crest and eye patch edges, noted at the end of Phase 0.

**Files:**
- Modify: `src/puppet/sprites/build.ts`
- Test: `tests/puppet/build.test.ts`

**Interfaces:**
- `composePose` and `composePatch` keep their signatures.
- Add `FEATHER_PX = 3`. Both functions use the same feathered region mask: the region rasterized, then `blur(FEATHER_PX)`. The patch keeps `edited × F`, and the pose cut removes `grownMaster × F`, so the base and the patch cross-fade across the border.

- [ ] **Step 1:** Add test `feathered border sums to opaque`.
  - Use a synthetic opaque master and an opaque edit.
  - At a pixel 1 px inside the beak-region border, base alpha + patch alpha is within ±8 of 255, and both values are strictly between 0 and 255.
- [ ] **Step 2:** Run `npx vitest run tests/puppet/build.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the shared feathered mask in `build.ts`.
- [ ] **Step 4:** Run the whole suite. Expected: PASS.
  - Re-run `npm run script scripts/mascot-sprites.ts`; it makes no API calls because every raw edit is cached.
  - Inspect a 2× crop of the crest and eyes from `pose-neutral` with `eyes-smug`. Expected: no visible rectangle.
- [ ] **Step 5:** Commit `fix: feather puppet patch borders`, including the regenerated `public/puppet/*`.

### Task 2: Episode script schema and validation

**Files:**
- Create: `src/episode/schema.ts`
- Test: `tests/episode/schema.test.ts`, `tests/fixtures/script-min.json`

**Interfaces (produces):**

```ts
type Series = 'words' | 'things' | 'adulting';
type Layout = 'host-left' | 'host-right' | 'host-small' | 'prop-full' | 'kinetic-full';
type Cue = {atWord: string; occurrence?: number}; // 1-based occurrence of the word in this scene
type Scene = {
  id: string;                       // unique, [a-z0-9-]
  layout: Layout;
  narration: string;                // what the professor says
  background?: 'teal' | 'navy' | 'paper' | 'chalkboard';
  beats: (Cue & {pose: Pose; emotion?: Emotion})[];
  props: {id: string; prompt: string; at?: Cue; position?: 'left' | 'right' | 'center'}[];
  text: (Cue & {kind: 'kinetic' | 'title' | 'label' | 'stamp'; content: string; keep?: number[]; collapseAt?: Cue})[];
  sfx: (Cue & {id: string})[];      // id of a library sound, see Task 4
  chapter?: string;                 // starts a YouTube chapter
};
type EpisodeScript = {
  number: number; slug: string; title: string; series: Series;
  sources: {label: string; url: string}[];          // at least 2
  scenes: Scene[];                                    // at least 3
  short: {sceneIds: string[]; hook: string};          // hook = on-screen opening line
  thumbnail: {texts: [string, string]; pose: Pose; emotion: Emotion; prop?: string};
};
parseScript(json: unknown): {script: EpisodeScript; warnings: string[]}  // throws ScriptError (message lists every problem)
wordCount(s: EpisodeScript): number
```

- [ ] **Step 1:** Write tests.
  - `accepts the minimal fixture`.
  - `rejects duplicate scene ids`.
  - `rejects cue word not in narration`: the error message contains `scene "intro"` and `"bananas"`. Matching is case-insensitive and ignores punctuation.
  - `rejects unknown pose`.
  - `rejects short sceneIds that don't exist`.
  - `requires 2+ sources with https urls`.
  - `warns on digits`: narration `"in 1839"` gives a warning containing `1839` and `spell numbers out`.
  - `warns outside 450–750 words`.
  - `adulting requires a closing card`: the last scene must contain a `text` with `kind: 'title'` whose content includes `not advice`.
- [ ] **Step 2:** Run `npx vitest run tests/episode/schema.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Install `zod` (pinned exact version) and implement `schema.ts`.
  - Build the type with zod, then cross-field checks in a `superRefine`.
  - `Pose` and `Emotion` come from `src/puppet/poses.ts`.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit `feat: episode script schema`.

### Task 3: Voice stage, normalized alignment and episode timing

**Files:**
- Modify: `src/pipeline/voice.ts` (store `normalized_alignment`)
- Create: `src/episode/paths.ts`, `src/episode/voiceStage.ts`, `src/episode/timing.ts`
- Test: `tests/pipeline/voice.test.ts`, `tests/episode/voiceStage.test.ts`, `tests/episode/timing.test.ts`

**Interfaces:**
- **voice.ts:** `synthesize` also returns and writes `normalizedAlignment` (`<out>.normalized.json`) when the API sends `normalized_alignment`. Visemes use normalized alignment when present; on-screen word cues still use the plain alignment.
- **paths.ts:** `episodePaths(dir: string): {root, media, public, voice, props, out}`. Media goes to `media/episodes/<NNN>/…` and public files to `public/media/episodes/<NNN>/…`, where NNN comes from `script.number` zero-padded to 3.
- **voiceStage.ts:** `voiceStage(script, dir, deps?): Promise<VoicedScene[]>`.
  - `VoicedScene = {id, audio: string /* public-relative path */, durationS: number, alignment: CharAlignment, mouthAlignment: CharAlignment}`.
  - File name: `<sceneId>-<sha1(voiceId+model+narration).slice(0,10)>.mp3`. Skips files that already exist.
  - Uses `identity.voiceId` and purpose `ep<NNN>-voice`.
  - Duration comes from `ffprobe`.
- **timing.ts:** `buildTimeline(scenes: VoicedScene[], fps = 30, gapS = 0.35): Timeline`.
  - `Timeline = {fps, totalFrames, scenes: {id, startFrame, durationFrames, audioStartFrame}[]}`.
  - The leading pad before scene 1 is 0.5 s, the gap between scenes is `gapS`, and the tail is 1.5 s.
  - `cueTime(scene: VoicedScene, cue: Cue): number` gives seconds from the scene audio start, or throws.

- [ ] **Step 1:** Write tests.
  - `voice.test.ts::stores normalized alignment`.
  - `voiceStage.test.ts::re-voices only changed scenes`: a mocked fetch is called 2 times for 2 scenes, then 1 time after one narration changes. The ledger credits equal the changed text length.
  - `timing.test.ts::lays scenes end to end with gaps` (durations 2 s and 3 s at 30 fps give starts 15 and 15+60+11).
  - `timing.test.ts::cueTime finds the nth occurrence` and `::cueTime throws on missing word`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement the code.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit `feat: voice stage with per-scene caching and episode timing`.

### Task 4: Asset stage (props, SFX library, music)

**Files:**
- Create: `src/pipeline/sfx.ts`, `src/episode/assetStage.ts`, `src/episode/music.ts`, `prompts/house-style.json`, `assets/sfx/library.json`
- Test: `tests/pipeline/sfx.test.ts`, `tests/episode/assetStage.test.ts`, `tests/episode/music.test.ts`

**Interfaces:**
- **sfx.ts:** `generateSfx({text, durationSeconds, outPath, purpose}, deps?)`.
  - POST `https://api.elevenlabs.io/v1/sound-generation` with `{text, duration_seconds}`; the response body is the MP3.
  - Ledger credits are `Math.ceil(durationSeconds * 40)`, provisional; confirm against the account's subscription usage after the first call and fix the constant.
- **assets/sfx/library.json:** `{[id]: {prompt, durationSeconds}}`. Starter set: `pop`, `whoosh`, `boing`, `thud`, `paper-rustle`, `chalk-squeak`, `ding`, `record-scratch`, `stamp`, `crowd-gasp`. Each id is generated once into `assets/sfx/<id>.mp3` and committed (they are small).
- **assetStage.ts:** `assetStage(script, dir, deps?): Promise<{props: Record<string, string>; sfx: Record<string, string>}>`, mapping each id to a public-relative path.
  - Props use `gpt-image-2.6`, `1024x1024`, `quality: 'medium'`, `background: 'transparent'`.
  - The prompt is `houseStyle[series === 'adulting' ? 'collage' : 'flat'] + prop.prompt`.
  - Props are cached by `sha1(prompt)`, with purpose `ep<NNN>-props`.
  - Unknown SFX ids fail validation and list the known ids.
- **music.ts:** `type MusicPlan = {loop: boolean; fadeOutStartS: number; volume: number}` and `musicPlan(trackDurationS: number | null, episodeS: number): MusicPlan | null`.
  - `volume` is 0.12.
  - Returns null (and the caller warns) when there is no track.

- [ ] **Step 1:** Write tests.
  - `sfx.test.ts`: request shape, file written, ledger, budget checked first.
  - `assetStage.test.ts::uses collage style for adulting`, `::caches props by prompt hash`, `::rejects unknown sfx id`.
  - `music.test.ts::loops and fades` (a 60 s track for a 200 s episode loops and fades from 198 s), `::null without track`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement the code. Write `prompts/house-style.json`:
  - **flat:** "Flat vector cartoon prop, thick clean ink outlines, solid fills with one soft shadow tone, palette teal #1fa5a0, orange #ff8a3d, mustard #ffd43b, ink #1b1e27, single object, transparent background, no text unless asked."
  - **collage:** "Cut-paper collage prop, torn paper edges, visible paper grain, slight drop shadow, muted archival colors with mustard and teal accents, single object, transparent background."
- [ ] **Step 4:** Run the tests. Expected: PASS. Then generate the 10-sound SFX library once (real calls), listen to 3 by eye-checking their durations with `ffprobe`, and commit them.
- [ ] **Step 5:** Commit `feat: asset stage with props, SFX library and music plan`.

### Task 5: Scene components

**Files:**
- Create: `src/episode/manifest.ts`, `src/components/Backdrop.tsx`, `src/components/PropCard.tsx`, `src/components/KineticText.tsx`, `src/components/TitleCard.tsx`, `src/components/layouts.ts`
- Test: `tests/components/layouts.test.ts`, `tests/components/kinetic.test.ts`

**Interfaces:**
- **manifest.ts:** `EpisodeManifest = {script: EpisodeScript; timeline: Timeline; voiced: VoicedScene[]; props: Record<string,string>; sfx: Record<string,string>; music: {src: string; plan: MusicPlan} | null}`. This is the single input prop of every composition.
- **layouts.ts:** `layoutFor(layout: Layout, frame: {w: number; h: number}): {host: {x, y, scale} | null; propSlots: Record<'left'|'right'|'center', {x, y, size}>; textBox: {x, y, w, h}}`.
  - `host-left` puts the professor at x ≈ 9% of the width; `host-right` mirrors it.
  - `host-small` puts the host at scale 0.35 in a bottom corner.
  - `prop-full` and `kinetic-full` have no host (`host: null`).
  - Must work for 1920×1080 and 1080×1920.
- **KineticText:** `kineticState(tSinceAppear: number, tSinceCollapse: number | null, text: string, keep: number[]): {char, y, rot, opacity, scale, kept}[]`. This is a pure function, rendered by the `<KineticText>` component. It generalizes the Phase 0 "oll korrect" effect.
- `<Backdrop kind>`, `<PropCard src slot enterAt>` (spring pop-in, slight idle wobble) and `<TitleCard text>`.

- [ ] **Step 1:** Write tests.
  - `layouts.test.ts::host never overlaps the text box` for every layout × both frame sizes.
  - `::prop-full has no host`.
  - `::everything stays inside the frame`.
  - `kinetic.test.ts::letters pop in staggered`, `::non-kept letters fall after collapse`, `::kept letters stay`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement the code. Components use only the `tokens` colors and `fonts` from Phase 0.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then register a `ComponentSheet` still (one of each component and layout) and inspect it visually.
- [ ] **Step 5:** Commit `feat: scene components and layouts`.

### Task 6: Episode, Short and Thumbnail compositions

**Files:**
- Create: `src/compositions/Episode.tsx`, `src/compositions/Short.tsx`, `src/compositions/Thumbnail.tsx`, `src/episode/sceneRender.tsx`
- Modify: `src/Root.tsx`
- Test: `tests/episode/shortPlan.test.ts`

**Interfaces:**
- **Episode:** `<Episode manifest>` with `calculateMetadata` giving `durationInFrames = timeline.totalFrames`.
  - Each scene is a `<Sequence from={startFrame}>` rendering backdrop, host, props, text and sfx `<Audio>`.
  - Scene audio goes at `audioStartFrame`, and the music bed follows `musicPlan`.
  - Host state: `puppetStateAt` over the beats converted to seconds with `cueTime`; `mouthAt` over `mouthAlignment`; `isBlinking`.
  - Pose changes use the squash snap from Phase 0.
- **Short:** `shortPlan(manifest): {scenes: {id, fromFrame, durationFrames}[]; totalFrames}`. It takes `short.sceneIds` in order and trims so the total is at most 58 s, cutting at whole scenes and dropping trailing scenes first.
  - The Short renders 1080×1920 with `layoutFor(..., {w: 1080, h: 1920})`.
  - The hook text is shown for the first 2.5 s.
- **Thumbnail:** 1280×720, `variant: 0 | 1` picks `thumbnail.texts[variant]`. Large professor plus a prop plus 2–4 words in `fonts.display`.

- [ ] **Step 1:** Write tests.
  - `shortPlan.test.ts::keeps order and stays under 58 s`.
  - `::drops trailing scenes, not partial ones`.
  - `::throws when the first scene alone exceeds 58 s`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement the compositions and register `Episode`, `Short`, `Thumbnail` and `ComponentSheet`.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then build a 3-scene fixture manifest from `tests/fixtures/script-min.json` using the Phase 0 audition audio, and render 5 stills from `Episode`, 2 from `Short` and both thumbnails. Inspect them.
- [ ] **Step 5:** Commit `feat: episode, short and thumbnail compositions`.

### Task 7: Package stage and episode CLI

**Files:**
- Create: `src/episode/describe.ts`, `src/episode/srt.ts`, `scripts/episode.ts`
- Test: `tests/episode/describe.test.ts`, `tests/episode/srt.test.ts`

**Interfaces:**
- **srt.ts:** `toSrt(voiced: VoicedScene[], timeline: Timeline, maxChars = 42): string`. Lines are built from words, at most 2 lines per cue and at most 7 s per cue.
- **describe.ts:** `chapters(script, timeline): {start: string; title: string}[]` and `description(script, timeline): string`.
  - The description is: first line the title's question; a 2-sentence summary (the script's first `title` text or its first scene narration, trimmed to 200 characters); `Chapters:`; `Sources:` with one line per source; the line `Narrated by an AI voice; animated by The Muddled Lectures.`; the music credit (the track's `.txt` lines); and, for adulting, `This video is history, not financial or legal advice.`
  - `tags(script): string[]` holds at most 15 tags, derived from the title words plus the series.
- **scripts/episode.ts:** `npm run script scripts/episode.ts <episodeDir> <stage>`, where stage is one of `validate | voice | assets | render | short | thumbnail | package | all`.
  - `render` and `short` write raw MP4s, then run `loudnorm` to `out/episodes/NNN/main.mp4` and `short.mp4`.
  - `package` writes `out/episodes/NNN/{description.txt, captions.srt, cost.md, thumb-0.png, thumb-1.png}`. `cost.md` lists ledger entries whose `episode` equals `NNN` plus the month totals.
  - The script prints the list of files to send the owner.

- [ ] **Step 1:** Write tests.
  - `srt.test.ts::formats timestamps as 00:00:01,500`, `::wraps at 42 chars`, `::offsets by scene start`.
  - `describe.test.ts::first chapter is 0:00`, `::includes the music credit verbatim`, `::merges short chapters` (under 10 s), `::includes every source url`, `::adds not-advice line for adulting`, `::at most 15 tags`.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement the code.
- [ ] **Step 4:** Run the tests. Expected: PASS. Then run `episode.ts <fixtureDir> validate`. Expected: warnings printed, exit 0.
- [ ] **Step 5:** Commit `feat: package stage and episode CLI`.

### Task 8: Pilot "Why do we say OK?" (two owner gates ★)

**Files:**
- Create: `episodes/001-why-ok/brief.md`, `episodes/001-why-ok/script.json`

- [ ] **Step 1: Research brief.**
  - State the question and the angle (myth vs. real story).
  - List the myths to bust: Choctaw "okeh", Wolof "waw-kay", "Old Kinderhook" as the origin, which really only spread it, and the "0 killed" claim.
  - Each claim is tagged verified, disputed or unknown, with at least 3 sources. Allen Walker Read's 1963–64 *American Speech* articles are the anchor; also use the Boston Morning Post (23 March 1839) and Allan Metcalf's *OK: The Improbable Story of America's Greatest Word* (2011).
  - Use the web-fetch agent where a page is needed. Commit the brief.
- [ ] **Step 2: Script.**
  - Write `script.json`: about 600 words, 8–12 scenes, using at least 4 of the 5 layouts and 6 different poses.
  - Include a joke beat every 10–15 s, numbers spelled out, and gags the puppet can show.
  - Run `episode.ts validate` until there are zero errors.
- [ ] **Step 3: ★ Owner approves the script.** Send `script.json` rendered as readable text: scene, narration, what's on screen. Revise until approved. No paid generation happens before approval.
- [ ] **Step 4: Produce.**
  - Run `episode.ts … all`. Expected: `main.mp4` 3–5 min at about −14 ±1 LUFS, `short.mp4` under 60 s at 1080×1920, 2 thumbnails, `description.txt`, `captions.srt`, `cost.md`.
  - Check ElevenLabs credits used are under 9,000 and image spend under $2.
- [ ] **Step 5: ★ Owner reviews the package.**
  - Send the MP4s and thumbnails with `SendUserFile`.
  - Upload `description.txt`, `captions.srt`, `cost.md` and the thumbnails to Drive at `Project Barnum/episodes/001-why-ok/`.
  - Apply the owner's requested changes, re-running only the affected stages.
- [ ] **Step 6:** Commit the episode folder and ledger with `feat: pilot episode 001 why-ok`. Update spec §10 to mark Phase 1 done.
