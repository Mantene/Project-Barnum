# Lessons learned

Each entry says what went wrong, what we changed, and what to do next time. Add to this file
after every episode. New mistakes are welcome; repeats are not.

## From the pilot (episode 001, "Why do we say OK?", December 2026)

### The professor (puppet)

1. **Pose art can paint its own face.**
   - **What happened:** the "oops" pose came back with an open beak painted in, so a second lower beak showed under the lip-sync beak.
   - **Fix:** new poses are generated with the face-locked mask (`pose-face-locked`), and `clearJaw` lists poses whose art has a painted beak.
   - **Next time:** after adding a pose, check it with **every** beak shape (at least `A` and `rest`) and two eye states before using it.
2. **Closed or half-closed eyes read as "eyes shut" on screen.**
   - "happy" (closed crescents) and "smug" (half-lidded) now hold for only 1.1 s and 2 s, then the eyes open (`CLOSED_EYES_HOLD_S` in `src/puppet/timeline.ts`).
   - **In scripts:** treat happy and smug as quick accents, not moods for a whole scene.
3. **Gags must be things the puppet can actually do.**
   - The "spectacles on my head" joke failed because he always wears a pair on his beak.
   - Before writing a physical gag, check the poses and props that exist (`src/puppet/poses.ts`, `public/puppet/`). If it needs new art, plan the art first.
4. **Patch seams.**
   - Patches (crest, eyes, beak) stack in a fixed order and fade only at their outer edge.
   - Never fade two patches into each other: alpha does not add up, and you get see-through lines.
5. **Wings and props pass behind the beak.**
   - Don't clear the jaw area in poses that don't need it ("triumph" and "point" would lose wing and pointer pixels).
5b. **Jacket seam under a raised arm (spotted by the owner in episode 005).**
   - **What happened:** pose edits lock the master's torso only up to x≈655. In the master the right arm hangs over the jacket's side, so a raised-arm pose had to invent that side. It came out as a thin strip with a second outline beside the master's (all six raised-arm poses).
   - **Fix (December 2026, from episode 006 on):** `scripts/puppet-jacket-fix.ts` repaints just that strip on the finished sprite (one edit per pose, about $0.055). Episodes 001–005 were rendered before the fix and were left as they are.
   - **Next time:** a new raised-arm pose needs its own polygon in that script. Keep the polygon's left edge at x≈642 so the jacket's front edge and pocket survive. Lay the edit over the sprite; don't cut the sprite first (that left a faint see-through line).

### On screen

6. **Kinetic "collapse" text** (oll korrect → ok) must close the gaps using **measured** glyph widths.
   - Estimated widths overshot, and the k landed on the o.
7. **Scenes without the host** (`kinetic-full`, `prop-full`) start on an empty screen unless their first text or prop is cued on word 1–2. Validation warns about this.
8. **The Short's hook card** covers the first scene's text, so scene text is hidden for the first 2.5 s of a Short.
8b. **Long title cards overflowed (episode 005).** Titles took their size from the box height only, so a long one wrapped onto extra lines and spilled out ("I CAME, I SNEEZED, I CONQUERED" ran off the bottom of the frame; a 9-word quote filled the screen). Titles now shrink to fit (`src/components/titleFit.ts`). Still, keep titles short: a long quote reads better as a label or a smaller title.
8c. **The Short silently drops scenes past 58 s (episode 005).** `shortPlan` keeps whole scenes in order and stops at the first one that doesn't fit, so the Tiberius punchline vanished. When choosing `short.sceneIds`, add up the scene lengths (`media/episodes/NNN/manifest.json`, timeline) and check `short.mp4`'s duration after rendering.

### Sound

9. **Sound effects were jarring.**
   - Some peaked at 0 dBFS (the record scratch and crowd gasp).
   - Now: gentle prompts ("soft", "subtle", "warm"), every effect peak-normalized to −6 dBFS (`scripts/sfx-library.ts`), and playback at `SFX_VOLUME = 0.32`.
   - When adding an effect, write a gentle prompt and run `scripts/sfx-library.ts`, which generates and normalizes it.
10. **Bells:** the owner liked the bell idea but not an electric school bell. The library has a brass teacher's hand bell.
11. **Sound effects cut off at scene ends.** They now play in their own layer (`SceneSfx`) so their tails ring on.
12. **Music in the Short must fade at the Short's own end**, not the episode's end.
    - Looping music needs `loopVolumeCurveBehavior="extend"`, or the fade restarts every loop.
13. **Pauses:** a scene can start with `pauseBefore` (up to 3 s) and an `atSceneStart` sound. This is how the bell rings before "Class dismissed" instead of over the voice.

13b. **End-screen space:** the owner wanted the YouTube end-screen elements to stop covering the lesson. Every episode now ends with a 20 s closing card (`src/components/Outro.tsx`, `OUTRO_S`). The big avatar sits under the Subscribe element and a dashed box marks the video element. The professor mutters a different "I'm late" line each episode (`outro.mutter` in the script; validation warns if it's missing).

### Script and research

14. **Spell numbers out** in narration ("eighteen thirty-nine"). Lip-sync uses ElevenLabs' normalized alignment, but captions and cues use the written words.
15. **Only verified claims.**
    - Reference sites (Merriam-Webster, Etymonline, Smithsonian, Wikipedia web) are blocked here. Wikipedia works through the `api-anything` connector (`wikipedia.getArticleText`).
    - Drop anything you can't verify, and don't infer timing ("within weeks") the source doesn't state.
    - For contested theories (e.g. Choctaw "okeh"), say "most dictionaries now side with…", not "wrong".
15b. **Primary sources (added December 2026):** the environment now allows archive.org, en.wikipedia.org, www.merriam-webster.com and www.etymonline.com.
    - Etymonline still blocks scripts with a bot check.
    - For old periodicals, archive.org's full text works through `https://archive.org/stream/<id>/<id>_djvu.txt`. Find the id with `archive.org/advancedsearch.php`. The `/download/` links redirect to hosts that aren't allowed.
    - This is how we quoted the 1879 *Notes and Queries* "week-end" query word for word.
    - **Never script a remembered quote or an invented "fact-shaped" joke.** The owner caught "Tuesday blue", a joke that sounded like a fact but wasn't. Jokes must be clearly jokes, or true.
7b. **Empty openings also happen in host-small and closing scenes.** Episode 3's chalkboard and sign-off scenes sat for a few seconds with only a small professor before their first text or prop. Cue something on screen within the first two or three words of every scene, not only host-less ones.
15c. **Mine the channel's own subject for jokes.** We missed "etymology vs. entomology" in the bug episode, and the owner spotted it after rendering. When scripting, look for wordplay between the topic and words about words: etymology, lexicon, dictionary, spelling, definitions.
16. **Length:** the first draft was 391 words (about 2.6 min). Aim for 450–600 words for 3–4 minutes.
16b. **Use contractions (episode 005).** The owner found "it is… it is… it is" stiff. Mix "it is" with "it's", and contract elsewhere too ("isn't", "what's", "I'll"). Keep the full form only for emphasis, or for the first of a repeated phrase ("does not", then "doesn't" the next time). A cue word that changes (e.g. `does` → `doesn't,`) must be updated, or validation fails.
17. **The owner adds ideas at script review** (the bell). Script review is cheap, so give them a readable scene-by-scene version (`out/episodes/NNN-script-review.md`).

### Environment and tooling

18. **Network blocks:**
    - Google Fonts and `remotion.media` are blocked, so fonts are self-hosted in `public/fonts` and renders use `/opt/pw-browsers/chromium_headless_shell`.
    - ElevenLabs preview URLs on `api.us.elevenlabs.io` work if rewritten to `api.elevenlabs.io`.
19. **Node fetch ignores the proxy** unless `NODE_USE_ENV_PROXY=1`. Always use `npm run script`.
20. **Google Drive connector:** at most about 3.1 MB per file. Send videos through SendUserFile.
21. **The shell safety check** sometimes rejects long heredocs. Write files with the Write tool instead.
22. **Remotion:**
    - Remotion needs zod 4.6.7, not 3.
    - Anything imported by a composition must not import `node:` modules.
23. **OpenAI:**
    - `gpt-image-1-mini` doesn't exist on this account. Drafts use `gpt-image-2`; finals use `gpt-image-2.6` (`-sunburst`).
    - Costs are about $0.05 per high-quality edit and about $0.04 per medium prop.
24. **ElevenLabs:** sound effects cost about 10 credits per second (estimated 40 at first). The pilot's voice cost about 2,500 credits.
25. **Rendering:** a 3-minute episode plus its Short takes about 12–13 minutes. Run it in the background, and re-render only after batching fixes.
26. **Paid caches are in git** (`media/episodes/NNN/voice` and `props`). The voice and asset stages skip any file that already exists, so a fresh session can re-render an old episode for free. Commit new voice and prop files after every paid generation. Everything else in `media/` and `public/media/` is regenerated and stays ignored.

## QA checklist (before sending anything to the owner)

- [ ] `validate`: 0 errors, and every warning read.
- [ ] Contact sheet: one frame every 12–15 s of `main.mp4` (`ffmpeg -vf "fps=1/12,scale=480:-1,tile=4x4"`). Check for empty screens and overlapping text.
- [ ] Every pose change that has an open beak: one beak only.
- [ ] Eyes are not closed for more than about 2 s anywhere.
- [ ] Each kinetic collapse lands cleanly (frame just after `collapseAt`).
- [ ] Loudness: main and Short both at −14 ±1 LUFS; the last 0.4 s of the Short is quiet (fade).
- [ ] The description has chapters (3+, first at 0:00), sources, the Patreon link and the music credit.
- [ ] `cost.md` is within budget.
