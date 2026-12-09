// Pose library for Professor Ambrose Muddle (painted sprites in public/puppet/pose-<pose>.png).
// Props are painted into the pose art: point holds a pointer, think holds a book, toast holds a wine glass, hotdog holds a hot dog in a bun.
export const POSES = ['neutral', 'explain', 'point', 'triumph', 'oops', 'shrug', 'think', 'toast', 'hotdog'] as const;
export type Pose = (typeof POSES)[number];

export const EMOTIONS = ['neutral', 'happy', 'surprised', 'smug', 'flustered'] as const;
export type Emotion = (typeof EMOTIONS)[number];

export const poses: Record<Pose, {description: string}> = {
  neutral: {description: 'standing, wings relaxed'},
  explain: {description: 'right wing open, palm up'},
  point: {description: 'right wing raised with a wooden pointer'},
  triumph: {description: 'both wings thrown up'},
  oops: {description: 'wings flung out in a clumsy flail'},
  shrug: {description: 'wings out at elbow height, apologetic'},
  think: {description: 'left wing on hip, reading a small red book'},
  toast: {description: 'right wing raised at shoulder height, holding up a wine glass as if proposing a toast'},
  hotdog: {description: 'right wing raised at shoulder height, holding up a hot dog in a bun with a stripe of mustard'},
};
