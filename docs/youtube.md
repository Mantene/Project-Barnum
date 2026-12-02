# YouTube: channel setup and uploading

Claude cannot sign in to YouTube, so the owner does these steps. Claude prepares every file and
every field value. Steps marked *[Likely]* follow YouTube Studio's layout as of late 2026;
menu names do move around.

## One-time channel setup

1. **Create the channel.**
   - Sign in to YouTube with the Google account you want to own it, then go to **profile picture → Settings → Add or manage your channel(s) → Create a channel**. *[Likely]* Doing it this way makes a *Brand Account*, so you can add other managers later and the channel isn't tied to your personal name.
   - Name: **The Muddled Lectures**.
2. **Claim the handle** `@MuddledLectures`.
   - In YouTube Studio: **Customization → Basic info → Handle**.
   - It was unclaimed on 2026-12-01; claim it quickly.
3. **Verify the account** at youtube.com/verify (phone).
   - *[Likely]* This is needed for **custom thumbnails** and videos over 15 minutes.
4. **Branding** (**Customization → Branding**). Files are in `out/channel/` and the Drive folder `Project Barnum/channel`:
   - Picture: `avatar.png` (800×800; YouTube shows it as a circle).
   - Banner: `banner.png` (2560×1440). The title and the professor's face sit inside the area every device shows.
   - Video watermark: optional. Skip it for now.
5. **Basic info**:
   - Description (paste as is):

     > Why is it like this? Professor Ambrose Muddle, a slightly clumsy heron who really knows his subject, digs up the surprising stories behind everyday words and things. Short, funny, animated, and properly sourced. New lectures regularly. Class is in session.

   - Links: **Patreon**: https://www.patreon.com/cw/MuddledLectures
6. **Playlists**: create **Word Origins**, **Origins of Everyday Things** and **Adulting Origins**.
7. **Upload defaults** (**Settings → Upload defaults**):
   - Category: **Education**.
   - Language: **English**.
   - Description: leave empty, because every episode's `description.txt` is complete already.
8. **Audience setting** (**Settings → Channel → Advanced settings**). This is the owner's decision, and it has legal weight (COPPA).
   - The channel is a cartoon, but it is written for teens and adults: history, wordplay, an attack-ad joke.
   - *[Likely]* That fits **"No, set this channel as not made for kids."**
   - If you choose "made for kids", comments and some features switch off.

## Every episode

Open `out/episodes/NNN/upload.md`. Claude generates it with each episode, and it lists every field below.

1. **Studio → Create → Upload videos →** `main.mp4`.
2. **Title:** from `upload.md`.
3. **Description:** paste `description.txt`, everything above the "Tags:" line. It already includes the chapters, sources, Patreon link and the music credit that the CC BY licence requires.
4. **Thumbnail:** `thumb-0.png`. *[Likely]* If the "Test & compare" option shows, add `thumb-1.png` and let YouTube pick the winner.
5. **Playlist** as listed. **Audience** as per your channel setting.
6. **Show more:**
   - Altered or synthetic content: **No**. YouTube only requires this for realistic-looking people, places or events; a cartoon heron isn't.
   - Tags: from `upload.md`. Category: Education.
7. **Subtitles:** **Add → Upload file → With timing →** `captions.srt`.
8. **End screen:** every episode ends with a 20 s "Class dismissed" card made for this. Use **Element → Subscribe** and drag it over the big round avatar on the left. Use **Element → Video → Best for viewer** and drag it over the dashed "next lecture" box on the right. Stretch both to cover the full last 20 s.
9. **Visibility:** Public, or schedule it.
10. **Short:** upload `short.mp4` the same way, with the title and description from `upload.md`. Then set **Related video** to the main video, so viewers can jump to the full lecture.
    This option only appears once the channel's verification has finished, which took about a day for us (December 2026). Until then, skip it and add it later from Studio → Content → Shorts.

## Later: monetization

- *[Likely]* The YouTube Partner Program needs either 1,000 subscribers plus 4,000 public watch hours in 12 months, or 1,000 subscribers plus 10 million Shorts views in 90 days.
- The channel was designed for YouTube's "inauthentic content" rules:
  - original researched scripts, with sources in every description;
  - visuals that vary from video to video;
  - a narrator who is an obvious cartoon, never presented as a human expert.

## Later: automatic uploads

Claude could upload directly through the YouTube Data API, but that needs a Google Cloud project with OAuth. YouTube tokens expire within an hour, and this environment's key injection can't refresh them.

Options when you want this:
- a YouTube connector, if one becomes available in Claude;
- a small helper run on your own computer;
- keep uploading by hand, which takes about 5 minutes per episode with `upload.md`.
