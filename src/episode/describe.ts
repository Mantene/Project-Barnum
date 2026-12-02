// YouTube title, description (with chapters, sources and credits) and tags.
import channel from '../../config/channel.json';
import {wordsOf, type EpisodeScript} from './schema';
import type {Timeline} from './timing';

const MIN_CHAPTER_S = 10;

const clock = (s: number) => {
  const t = Math.floor(s);
  const h = Math.floor(t / 3600);
  const m = Math.floor(t / 60) % 60;
  const sec = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};

/** YouTube chapters: first at 0:00, each at least 10 s, and at least 3 of them (else none). */
export function chapters(script: EpisodeScript, timeline: Timeline): {start: string; title: string}[] {
  const list: {s: number; title: string}[] = [];
  script.scenes.forEach((sc, i) => {
    if (i === 0) list.push({s: 0, title: sc.chapter ?? 'Intro'});
    else if (sc.chapter) list.push({s: timeline.scenes[i].startFrame / timeline.fps, title: sc.chapter});
  });
  const total = timeline.totalFrames / timeline.fps;
  // Merge any chapter shorter than the minimum into the one before it.
  for (let i = 1; i < list.length; ) {
    if (list[i].s - list[i - 1].s < MIN_CHAPTER_S) list.splice(i, 1);
    else i++;
  }
  while (list.length > 1 && total - list[list.length - 1].s < MIN_CHAPTER_S) list.pop();
  return list.length >= 3 ? list.map((c) => ({start: clock(c.s), title: c.title})) : [];
}

export function description(script: EpisodeScript, timeline: Timeline, musicCredit: string[]): string {
  const first = script.scenes[0].narration.replace(/\s+/g, ' ').trim();
  const summary = first.length > 200 ? `${first.slice(0, 197).replace(/\s+\S*$/, '')}…` : first;
  const ch = chapters(script, timeline);
  const parts = [
    script.title,
    '',
    summary,
    ...(ch.length ? ['', 'Chapters:', ...ch.map((c) => `${c.start} ${c.title}`)] : []),
    '',
    `Support the channel on Patreon: ${channel.patreon}`,
    '',
    'Sources:',
    ...script.sources.map((s) => `- ${s.label}: ${s.url}`),
    '',
    'Narrated by an AI voice; animated by The Muddled Lectures.',
    ...(script.series === 'adulting' ? ['This video is history, not financial or legal advice.'] : []),
    '',
    ...musicCredit,
  ];
  return parts.join('\n').trim() + '\n';
}

const STOP = new Set(['why', 'do', 'we', 'say', 'the', 'a', 'an', 'is', 'it', 'of', 'to', 'and', 'in', 'on', 'what', 'who', 'how', 'did', 'does', 'are', 'was']);
const SERIES_TAGS: Record<EpisodeScript['series'], string[]> = {
  words: ['word origins', 'etymology', 'english language'],
  things: ['history of everyday things', 'origins'],
  adulting: ['adulting', 'history of money', 'origins'],
};

export function tags(script: EpisodeScript): string[] {
  const fromTitle = wordsOf(script.title).filter((w) => !STOP.has(w) && w.length > 1);
  const all = [...SERIES_TAGS[script.series], script.title.replace(/[?!]/g, '').toLowerCase(), ...fromTitle, 'the muddled lectures', 'animated explainer', 'funny history', 'professor ambrose muddle'];
  return [...new Set(all)].slice(0, 15);
}

const PLAYLIST: Record<EpisodeScript['series'], string> = {
  words: 'Word Origins',
  things: 'Origins of Everyday Things',
  adulting: 'Adulting Origins',
};

/** Everything to type into YouTube Studio for the main video and its Short. */
export function uploadSheet(script: EpisodeScript, timeline: Timeline, musicCredit: string[]): string {
  const shortTitle = `${script.short.hook} #Shorts`;
  return [
    `# Upload sheet: ${script.title}`,
    '',
    '## Main video (`main.mp4`)',
    '',
    `- Title: ${script.title}`,
    '- Description: copy everything inside the box below',
    '',
    '```text',
    description(script, timeline, musicCredit).trim(),
    '```',
    '',
    `- Thumbnail: \`thumb-0.png\` (or \`thumb-1.png\`; YouTube's "Test & compare" can try both)`,
    `- Playlist: ${PLAYLIST[script.series]}`,
    '- Audience: No, it\'s not made for kids (see docs/youtube.md)',
    '- Altered or synthetic content: No (it is clearly an animated cartoon)',
    `- Tags: ${tags(script).join(', ')}`,
    '- Language: English · Caption certification: none',
    '- Category: Education',
    '- Captions: Subtitles → Upload file → With timing → `captions.srt`',
    '- Chapters: automatic from the timestamps in the description',
    '- End screen (last 20 s, the "Class dismissed" card): Subscribe element over the round avatar on the left; Video element, "Best for viewer", over the dashed "next lecture" box on the right',
    '',
    '## Short (`short.mp4`)',
    '',
    `- Title: ${shortTitle}`,
    '- Description: copy everything inside the box below',
    '',
    '```text',
    `${script.title} The full story is on the channel. Support us on Patreon: ${channel.patreon}`,
    ...(musicCredit.length ? ['', ...musicCredit] : []),
    '```',
    '',
    '- Related video: link the main video (Shorts → "Related video"; available once the channel\'s verification finishes)',
    '- Audience: No, it\'s not made for kids · Altered content: No · Category: Education',
    '',
  ].join('\n');
}

/** A readable scene-by-scene version of a script, for the owner's approval. */
export function scriptReview(script: EpisodeScript): string {
  const words = script.scenes.reduce((n, s) => n + wordsOf(s.narration).length, 0);
  const lines = [
    `# Script for review: ${script.title}`,
    '',
    `${words} words, about ${(words / 150).toFixed(1)} min of narration (plus pauses), ${script.scenes.length} scenes. Series: ${script.series}. Music: ${script.music}.`,
    '',
  ];
  script.scenes.forEach((s, i) => {
    lines.push(`## ${i + 1}. ${s.id} · ${s.layout} on ${s.background ?? 'auto'}${s.chapter ? ` · chapter: "${s.chapter}"` : ''}${s.pauseBefore ? ` · ${s.pauseBefore}s pause first` : ''}`);
    lines.push(`> ${s.narration}`, '');
    for (const b of s.beats) lines.push(`- pose **${b.pose}**/${b.emotion ?? 'neutral'} at "${b.atWord}"`);
    for (const t of s.text) lines.push(`- ${t.kind} **${t.content}** at "${t.atWord}"`);
    for (const p of s.props) lines.push(`- prop *${p.prompt}* at "${p.at?.atWord ?? 'start'}"`);
    for (const x of s.sfx) lines.push(`- sound ${x.id} at ${x.atSceneStart ? 'scene start' : `"${x.atWord}"`}`);
    lines.push('');
  });
  if (script.outro) lines.push(`**Closing card (20 s):** the professor mutters: "${script.outro.mutter}"`, '');
  lines.push(`**Short (9:16):** scenes ${script.short.sceneIds.join(', ')}, with the hook "${script.short.hook}"`);
  lines.push(`**Thumbnails:** "${script.thumbnail.texts[0]}" and "${script.thumbnail.texts[1]}" (pose ${script.thumbnail.pose}, ${script.thumbnail.emotion}${script.thumbnail.prop ? `, prop ${script.thumbnail.prop}` : ''})`);
  return lines.join('\n') + '\n';
}
