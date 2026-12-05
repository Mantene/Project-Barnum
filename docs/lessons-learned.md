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
5b. **Jacket seam under a raised arm (owner, episodes 005 and 006).**
   - **What happened:** pose edits locked the master's torso (`REGIONS.torso`) out to the inside edge of its hanging sleeves. With an arm raised, the edit had to invent the jacket's side panels, and met the master mid-cloth. That gave a doubled edge on one side and a vertical line through the flap pocket on the other, in all six raised-arm poses.
   - **First fix (wrong):** in 006 we repainted only the right-hand strip. The owner still saw the left-hand seam. Host-right layouts mirror the puppet, so the seam we hadn't fixed sat on screen right, and we never looked there.
   - **Real fix (December 2026, used from the 006 re-render on):** `scripts/puppet-regen-poses.ts` regenerates the six poses from the master with a narrow lock (`torsoCenterMask`).
     - The lock is the scarf tails, waistcoat and belly only, grown through the black outline around them. The edit repaints the whole jacket, and the join lies on the waistcoat's outline.
     - The current sprite goes in as a second image, so the approved gesture is kept. Editing the sprite itself lost the raised wing. Editing the master alone changed the gestures.
     - `matchTweed` pulls the repainted tweed back to the master's colours. Whole-jacket edits drift darker or lighter and flatter, which would flash on every pose change.
     - About $0.07 per pose. The December 2026 re-renders of 002–005 use the new sprites; only 001 still has the old ones.
   - **Next time:**
     - A new raised-arm pose goes through `puppet-regen-poses.ts`. Its compare sheet (old, new, mirrored) and the zooms at the belly edges come first.
     - The lock follows colours, so growing it into anything but outline pixels leaves cut-off slivers of feather. That happened twice before the growth was limited.
     - Check both jacket sides **and the mirrored view** in every QA.

### On screen

6. **Kinetic "collapse" text** (oll korrect → ok) must close the gaps using **measured** glyph widths.
   - Estimated widths overshot, and the k landed on the o.
7. **Scenes without the host** (`kinetic-full`, `prop-full`) start on an empty screen unless their first text or prop is cued on word 1–2. Validation warns about this.
8. **The Short's hook card** covers the first scene's text, so scene text is hidden for the first 2.5 s of a Short.
8b. **Long title cards overflowed (episode 005).** Titles took their size from the box height only, so a long one wrapped onto extra lines and spilled out ("I CAME, I SNEEZED, I CONQUERED" ran off the bottom of the frame; a 9-word quote filled the screen). Titles now shrink to fit (`src/components/titleFit.ts`). Still, keep titles short: a long quote reads better as a label or a smaller title.
8b2. **Kinetic text ran off the screen edge (owner, episode 006).**
   - **What happened:** kinetic words were sized from the character count. Wide letters (M, W, D) overflowed, and "AVERAGE = DAMAGE" showed as "AVERAGE = DAMAC".
   - **Why it got through:** the cut-off text was visible in my own contact sheet, and I missed it.
   - **Fix:** `kineticFontSize` (`src/components/titleFit.ts`) uses measured glyph widths and fills at most 92% of the box.
   - **Next time:** in the contact sheet, read every kinetic line letter by letter to its last character.
8c. **The Short silently drops scenes past 58 s (episode 005).** `shortPlan` keeps whole scenes in order and stops at the first one that doesn't fit, so the Tiberius punchline vanished. When choosing `short.sceneIds`, add up the scene lengths (`media/episodes/NNN/manifest.json`, timeline) and check `short.mp4`'s duration after rendering.

8c2. **A cue fired on an earlier word (owner, episode 007).**
   - **What happened:** in "There are three theories. One: … Two: … Three: …", the cue `Three:` matched the "three" in "three theories". Cues ignore case and punctuation, so the "3." label showed first and "2." stayed up through theory three. A beat cued on "Was" ("Was he yelling?") fired at "customer was Mark Twain".
   - **Fix:** `validate` now warns when a cue is spelled exactly like a later word but matches an earlier one, and says which `occurrence` to set.
   - **Next time:** treat that warning as a bug. Numbered lists ("One: … Two: … Three:") almost always need `occurrence` on the last item.
8c3. **Punchlines need a beat of silence and a picture (owner, episode 007).**
   - The owner replaced a spoken joke ("Was he yelling? He was yelling.") with a picture: Twain in a speech bubble shouting "I AM YELLING, PROFESSOR!" (a nod to a popular book series).
   - Text kind `speech` draws a comic bubble whose tail points at the right-hand prop slot. `pauseAfter` (up to 3 s) holds a scene after its last word so the gag can be read.
   - When a joke ends a scene, give it `pauseAfter` of about 2 s. Otherwise the next scene cuts in 0.35 s after the last word.
8c4. **Props in `kinetic-full` render tiny (episode 008, caught in QA).** That layout gives props only the strip above the text box (about 20% of the frame), so the gold solidus showed as a coin-sized dot in an empty teal screen. Validation now warns. Use `prop-full` for a host-less scene with a prop; keep `kinetic-full` for text only.

8d. **The Short ends on a 3 s card (owner, from episode 007):** "See the full episode at" with the channel URL (`config/channel.json`, `youtube`). `shortPlan` reserves its time, so the scenes must fit in 55 s, not 58. Only the 002, 003 and 007 Shorts have it; the other Shorts were rendered before it.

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
- [ ] Every kinetic and title line is whole: read each one to its last letter, nothing touches the frame edge.
- [ ] The jacket under every raised arm, on both sides, in a host-left **and** a host-right (mirrored) scene: one outline, one flap pocket.
- [ ] Every pose change that has an open beak: one beak only.
- [ ] Eyes are not closed for more than about 2 s anywhere.
- [ ] Each kinetic collapse lands cleanly (frame just after `collapseAt`).
- [ ] Loudness: main and Short both at −14 ±1 LUFS; the last 0.4 s of the Short is quiet (fade).
- [ ] The Short ends on the "See the full episode" card, with the URL whole.
- [ ] The description has chapters (3+, first at 0:00), sources, the Patreon link and the music credit.
- [ ] `cost.md` is within budget.
