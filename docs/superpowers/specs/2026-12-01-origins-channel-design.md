# Project Barnum: "Origins" YouTube Channel — Design

Date: 2026-12-01 · Status: approved by owner 2026-12-01

## 1. Intent

The owner wants a side-project YouTube channel of short, funny, animated
educational videos, produced end to end by Claude (research, script, voice,
animation, render, packaging). The owner approves topics and final cuts but
does not do production work.

Why this niche: the owner wants high search demand with weak competition, and
videos with staying power (evergreen, not news-driven). Word and phrase
origins is a personal interest of the owner.

## 2. The channel

**Topic:** "Why is it like this?" origin stories of everyday words and things.

- **Core series — Word origins.** Why do we say "OK", "goodbye", "nerd"…
- **Everyday things.** Why are pencils yellow, why is a week seven days…
- **Sub-series — Adulting origins.** The *history* behind grown-up paperwork
  and money words: "mortgage", the credit score, US tax day, the 9-to-5. These
  are told as history, never as advice (see §6).

**Format:**
- Main videos: 3–5 minutes, 16:9, one question per video. *(Claude's call:
  research showed competitor videos in this range; long enough for a story
  with a twist, short enough to keep a joke density of roughly one gag every
  10–15 seconds.)*
- One YouTube Short (9:16, under 60 s) cut from each main video, re-edited and
  re-framed, not a crop of the same timeline (§6).
- Cadence target: 1 main video + 1 Short per week. *(Claude's call; adjustable.)*

**Recurring story shape** (a guide, not a fixed template; vary it):
cold-open gag → the question → the popular (often wrong) explanation → the
real story with evidence → a twist or modern payoff → sign-off gag.
"Myth vs. real story" is the channel's signature angle, because folk
etymologies are common and debunking them is both funny and differentiating.

**Market evidence (from research, 2026-12-01):** YouTube searches for word
origins return ~20 videos each, mostly tiny low-effort AI channels (1–200
views); the best results get 5k–120k views. The strongest faceless competitor
("History of Simple Things") mixes word and object origins. Competition is
numerous but low quality, so the edge is quality and real humor, not volume.

## 3. Goals, non-goals, anti-goals

**Goals**
- A repeatable pipeline where Claude turns an approved topic into a finished,
  upload-ready package.
- A recognizable identity: one mascot host, one palette, one type system.
- Accuracy: every factual claim traceable to a cited source.
- Stay eligible for the YouTube Partner Program under the 2025–2026
  "inauthentic content" rules.

**Non-goals (for now)**
- Automated upload to YouTube (owner uploads manually; API upload may come later).
- Analytics dashboards, comment management, other platforms (TikTok/Instagram).
- Channel branding beyond what videos need (banner/avatar come in Phase 0 only
  as simple renders of the mascot).

**Anti-goals (failure even if it "works")**
- Looking like AI slop: same template, stock visuals, flat narration.
- Spreading folk etymologies as fact.
- Anything that reads as financial, legal, health or political advice.
- A realistic synthetic human anywhere.
- Using other creators' footage, music or art.

## 4. Look and sound (decided by the owner)

**Visual style:** flat vector cartoon with a **mascot host**, combined with
**kinetic typography** for word reveals (style board option 2 + 4:
https://claude.ai/artifact/K5MQwcvcxYsVvQZqd6YVzo). One shared palette and
font set across everything.

**Mascot approach (owner chose "C"):**
- The mascot is designed by exploring concepts with OpenAI `gpt-image-2.6`;
  the owner picks one.
- Claude rebuilds the chosen design as an **SVG puppet** (separate body, eyes,
  brows, arms, 6–8 mouth shapes, a pose library) animated in Remotion, so it is
  identical in every video and can lip-sync.
- `gpt-image-2.6` is also used per video for **props and backgrounds** (an 1839
  newspaper, a vintage tax form) in a matching flat style, which keeps videos
  visually distinct from each other.
- The mascot is the narrator: the ElevenLabs voice is the mascot's voice.

**Mascot approach, revised by the owner (2026-12-01, after the vector puppet test):**
The vector puppet was too simple for the character. The professor is now a
**painted cut-out puppet** made with `gpt-image-2.6`:
- **Master:** one high-quality master image (transparent background), redrawn
  from the chosen heron concept.
- **Poses:** each pose is a *masked edit* that repaints only the arm and wing
  areas. The head, neck, torso and legs stay pixel-identical to the master.
- **Mouths and eyes:** each mouth shape and eye or emotion state is a masked
  edit of only the beak or eye region, cut out as a patch.
- **Assembly:** Remotion stacks pose sprite + eye patch + beak patch. The
  patches line up in every pose because the head never changes.
- **Pose changes:** poses switch with a quick cartoon snap (limited-animation
  style), not smooth arm rotation.
- **Storage:** the sprite set is a permanent brand asset. It is committed to
  git under `public/puppet/` and backed up to Drive. The puppet-building code
  (geometry, masks, compositing) is also in the repo, so the set can be
  extended later with new poses.

The vector puppet (§4 option C above) is superseded.

**Mascot character (owner's brief):** a somewhat clumsy British professor
who really knows his subject. The comedy comes from that contrast: he is
completely sure of the facts and keeps fumbling the physical world (dropped
books, tangled chalk, a pointer that won't behave). He is a cartoon academic,
never a realistic human. His name and look are developed in Phase 0, where
Claude proposes options and the owner picks. The voice should be a British
male voice to match (auditioned in Phase 0).

**Sub-series look (owner decided):** Adulting origins uses the paper-collage
treatment (style board option 3) for its scenes and props: cut paper,
stop-motion stepping and archival textures. The professor still hosts, in his
usual flat-vector style, so the channel's identity carries across.

**Voice:** ElevenLabs (owner has a Creator subscription). Voice choice happens
in Phase 0 alongside the mascot.

## 5. Tools and accounts

| Need | Tool | Status |
|---|---|---|
| Rendering | Remotion 4.0.548 (React) | From owner's list. Checked LICENSE.md 2026-12-01: the Free License covers an individual (and for-profit organizations with up to 3 employees), including commercial use. Renders use the pre-installed headless Chromium (`/opt/pw-browsers/chromium_headless_shell`), because the container cannot download Remotion's own. |
| Motion | Remotion's own `interpolate`/`spring` | *Claude's call:* Remotion-native animation renders frame-accurately with no extra setup. `greensock/gsap-skills` (owner's list) is used as a reference for easing and choreography ideas, not as the runtime. |
| Voice + word timing | ElevenLabs TTS "with timestamps" endpoint | Key saved on the `project-barnum` environment, injected by proxy. Verified working. |
| Images | OpenAI `gpt-image-2.6` | Key saved on `project-barnum`, injected by proxy. Verified working. |
| Sound effects | ElevenLabs sound-effects generation (owner's suggestion), with `Leonxlnx/earshot` for simple free effects | ElevenLabs effects use the same monthly credits, so generate each effect once and reuse it from a shared SFX library. Read earshot's code before running it. |
| Music | YouTube Audio Library (owner decided) | The library needs a signed-in YouTube account, so the owner downloads a starter set of about 10 tracks into a `music/` folder in the channel's Google Drive. Claude picks a track per episode and records it in the episode metadata, so any required attribution goes into the description. |
| Post-processing | FFmpeg (loudness to −14 LUFS, encode) | Available. |
| Research | Web (Etymonline, Wiktionary, Library of Congress *Chronicling America*, Google Books), plus the `api-anything` YouTube reads for competition checks | Some sites may need hosts added to the environment. |

Keys are never written into the repo or environment variables. Code that
expects a key variable gets the placeholder `proxy-injected`.

## 6. YouTube policy guardrails

Based on research of the July 2025 and July 2026 policy updates (confidence:
Likely; vendor and press summaries, not the full policy text):

1. Every script is original and researched, with sources listed in the description.
2. Scene structure, props and backgrounds vary per video; no one-timeline
   template with swapped text.
3. The narrator is an obvious cartoon, never presented as a human expert.
4. Adulting episodes tell history only. No "you should…", no product or rate
   comparisons, no tax/legal/medical guidance. Each such script ends with a
   one-line "this is history, not advice" gag or card.
5. Shorts are re-edited, not mechanical duplicates.
6. The "altered or synthetic content" disclosure box is not needed for
   obviously animated content; tick it only if a video ever contains a
   realistic synthetic person, place or event.

## 7. Operating model, storage and budget (decided by the owner)

**How work starts.** The owner opens a session and says "make the next
video" (or "the next three"). Claude takes the next topic from the list
(§9) and works through the stages, pausing at each ★ gate within that
session. No scheduler or automation runs between sessions.

**Storage.**
- **Git (this repo):** code, the Remotion project, the mascot SVG puppet,
  prompts, topic briefs, scripts, source lists, and per-episode metadata.
  Small enough to version.
- **Delivery update (owner, 2026-12-01):** the Drive connector accepts at
  most about 3.1 MB per file, so finished videos are sent to the owner
  directly in the Claude session. Drive holds the small files: thumbnails,
  descriptions, sources and concept art. Larger cloud storage is under
  discussion.
- **Google Drive** (via the session's Drive connector): every generated or
  rendered binary: voice audio, generated images, `main.mp4`, `short.mp4`,
  thumbnails, plus a copy of the title/description. One folder per episode
  inside a channel folder. This is what the owner opens to review and
  download. Generated media is git-ignored.
- Because containers are wiped, each stage ends by pushing its outputs
  (git and/or Drive) so a later session can resume an episode.
- *Claude's call:* the pilot confirms the Drive connector accepts large
  MP4s. If it does not, fall back to Git LFS for finished videos only.
  *Phase 0 result (2026-12-01):* a 2.9 MB 1080p MP4 uploaded fine using the
  connector's file-reference upload. Full episodes, at roughly 30–150 MB,
  are still untested; the pilot checks them.

**Budget.**
- **ElevenLabs Creator:** 121k credits per month (about 120 minutes of
  speech). Target about 10 minutes of generated speech per episode,
  including retakes. Re-voice only the scenes that changed. The Short reuses
  the main episode's audio where it can. At about 4 episodes a month this
  uses about a third of the quota, which leaves room for Phase 0 voice
  auditions.
- **OpenAI images:** a $10 per month soft limit, which auto-adds another
  $10 when reached. *Claude's call:* treat $10 per month as the budget, and
  ask the owner before going past it. Aim for about $2 per episode. Use a
  cheaper model (`gpt-image-2` (gpt-image-1-mini is not available on this account; checked 2026-12-01)) for drafts and exploration, and
  `gpt-image-2.6` for final assets. Phase 0 mascot exploration is a one-off,
  capped at about $5.
- Every episode package includes a cost note covering credits and dollars
  used, plus the running monthly totals.

## 8. Production pipeline (per video)

Each video lives in its own folder (`episodes/NNN-slug/`) and moves through
these stages. Two **owner approval gates** are marked ★.

1. **Topic brief.** Question, angle, the myth(s) to bust, 3+ sources, list of
   claims each tagged verified / disputed / unknown.
2. **Script** ★ — narration plus joke beats plus scene directions, in a
   structured file (scene list with narration lines, on-screen text, mascot
   pose/emotion, props needed, SFX cues). Roughly 450–750 words. Owner
   approves the script (and the topic implicitly) before any paid generation.
3. **Voice.** ElevenLabs renders narration per scene with timestamps; the
   alignment drives captions, kinetic type and mouth shapes.
4. **Assets.** gpt-image props/backgrounds generated from a shared house-style
   prompt; SFX from earshot; music bed selected.
5. **Animation and render.** Remotion composition built from reusable
   components (mascot puppet, kinetic-word reveals, caption track, prop/scene
   layouts, transitions) arranged per the script, not a fixed timeline.
6. **Short.** A separate 9:16 composition reusing the episode's assets.
7. **Thumbnail.** Rendered as a Remotion still; 2 variants.
8. **Package** ★: uploaded to the episode's Google Drive folder. It
   contains `main.mp4` (1080p), `short.mp4`, thumbnails, a title, a
   description with sources, tags, chapter marks, and a cost note. The owner
   reviews the package and uploads it to YouTube.

## 9. First topic list

**Produced:** 001 "OK" (#1), 002 "bug" (#11), 003 "mortgage" (#19),
004 the weekend (#22).

**Next slate, episodes 005–008 (owner approved, 2026-12-02).** The series
alternate so that two Adulting episodes never run back to back.

| Episode | Topic | Series and look |
|---|---|---|
| 005 | "Bless you" after a sneeze (#3) | Words, flat |
| 006 | Why is it called a "deductible"? (new; the owner's pick) | Adulting, paper collage |
| 007 | Why QWERTY? (#17) | Everyday things, flat until the series gets its own look |
| 008 | "Salary" and Roman salt (#6) | Adulting, paper collage (moved from Words by the owner: it's a money word) |

"Why is a week seven days?" (#16) is held back because it overlaps with 004.

**Produced:** 005 "bless you", 006 "deductible", 007 QWERTY, 008 "salary".
Salary, bless you and weekend got the most views so far (owner, 2026-12-09).
What they share (Claude's reading, from three data points): something
everyone does or has heard, plus a famous story tested against the evidence.

**Next slate, episodes 009–012 (owner approved, 2026-12-09).**

| Episode | Topic | Series and look |
|---|---|---|
| 009 | Why do we clink glasses? (#18) | Everyday things, flat |
| 010 | "Hot dog" (#5) | Words, flat |
| 011 | Why do we "tip"? The fake "To Insure Prompt Service" acronym (new) | Adulting, paper collage |
| 012 | Why is a week seven days? (#16), the follow-up to 004 | Everyday things, flat |

*Claude's call:* the order keeps Adulting episodes apart and puts 012 eight
episodes after 004. Benched for now: tax day (no myth), "posh" (the myth is
better known in Britain than the US), raining cats and dogs (the real answer is
"nobody knows").

**Difficult topics (owner, 2026-12-09):** the channel can take on dark
histories by switching that episode to a serious, sombre tone (a sombre music
bed, no slapstick, no jokes at the victims' expense). "Deadline" (#10) is
tabled until then.

Each needs fact-checking in stage 1; "Myth?" marks topics where a popular
explanation is likely false, which is good material.

**Word origins**
1. Why do we say "OK"? (1839 Boston joke: "oll korrect") — **pilot candidate**
2. "Goodbye" — from "God be with ye"
3. "Bless you" after a sneeze — Myth? (plague story)
4. "Nerd" — first printed in a 1950 Dr. Seuss book
5. "Hot dog" — Myth? (the famous cartoon story)
6. "Salary" and Roman salt — Myth? (now filed under Adulting; see the slate above)
7. "Robot" — coined for a 1920 Czech play
8. "Muscle" — Latin for "little mouse"
9. "Sincere" — "without wax" — Myth?
10. "Deadline" — a literal line in a Civil War prison camp
11. "Computer bug" — Myth? (the moth story; the word is older)
12. "Clue" — a ball of thread in a labyrinth
13. "Hello" — and the telephone
14. "Raining cats and dogs" — Myth? (thatched roofs)

**Everyday things**
15. Why are pencils yellow?
16. Why is a week seven days?
17. Why QWERTY? — Myth? (the "slow typists down" story)
18. Why do we clink glasses? — Myth? (poison story)

**Adulting origins (sub-series)**
19. "Mortgage" literally means "death pledge"
20. Who invented the credit score?
21. Why is US tax day April 15th?
22. Where did the 9-to-5, five-day week come from?
23. Who wrote the first résumé? (the Leonardo da Vinci letter claim)
24. "Bankrupt" — a broken bench? — Myth?
25. Why do Social Security numbers exist?

## 10. Phases

- **Phase 0 — Identity.** Mascot concept exploration with gpt-image (owner
  picks); concept prompts ask for simple, rig-friendly shapes (flat fills, few
  overlapping parts, a clear face). SVG puppet build, aiming to be faithful to
  the concept's silhouette, colors and expression, simplified for rigging.
  **Owner approves the puppet** (a short test clip of it talking and posing)
  before any episode work, since every video builds on it. *(Claude's call,
  added after review.)* Voice audition in ElevenLabs, with British male
  voices shortlisted (owner picks). Palette and fonts locked. Claude proposes
  channel and professor names, and the owner picks.
  **Status: done (2026-12-01).** Professor Ambrose Muddle, a painted
  gpt-image-2.6 heron cut-out puppet; voice "Chris Brift" (ElevenLabs id
  `UEKYgullGqaF0keqT8Bu`); channel name **The Muddled Lectures**
  (@MuddledLectures, not yet claimed). Phase 0 image spend was $2.44.
- **Phase 1 — Pipeline + pilot.** Build the Remotion project and pipeline
  scripts; produce the pilot ("Why do we say OK?") through every stage.
  **Status: done (2026-12-02).** Pilot "Why do we say OK?" approved by the owner
  (3:15 main + 51 s Short). Pipeline in `scripts/episode.ts`. Lessons in
  `docs/lessons-learned.md`, and YouTube setup and upload steps in `docs/youtube.md`.
- **Phase 2 — Batch.** Produce episodes 2–4 (including one adulting episode)
  to prove the pipeline varies enough between videos.

## 11. Open items

**Owner decides (not blocking the design):**
- Channel name and the professor's name. Claude proposes options in
  Phase 0, and the owner picks.
- Download the starter music set into Drive before the pilot's audio stage.

**Left to the builder:**
- Repo layout, scripting language for pipeline steps, Remotion component
  structure, exact ElevenLabs model/voice settings, prompt wording for the
  house image style, caption styling details, how scene layouts are varied.

## 12. Approaches considered

- **Niche:** insurance/adulting paperwork (highest CPM, but in YouTube's grey
  zone for AI narrators), pet behaviour, tech for non-technical people
  (rejected: goes stale), word origins. Owner chose origins of words *and*
  things (broader topic pool, proven by the leading competitor) over words
  only, and folded adulting in as history.
- **Visual style:** line art (cheap but common), flat vector + mascot,
  paper collage (hard to vary without image generation), kinetic type.
  Owner chose flat vector + mascot with kinetic type.
- **Mascot:** (A) AI sprite sheets directly — fast but drifts between poses;
  (B) AI concept → SVG puppet — consistent, lip-syncs; (C) B plus AI props and
  backgrounds. Owner chose C.
- **Voice:** VibeVoice (needs a GPU, which the cloud session lacks), Kokoro/
  Piper (free, lower quality), ElevenLabs (owner already pays for it). Chose
  ElevenLabs.
