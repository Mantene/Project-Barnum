// Pose library for Professor Ambrose Muddle.
// Arm angles are "outward raise" in degrees from hanging straight down (0 = at side,
// 90 = horizontal, 180 = straight up). Negative tucks the arm across the body.
// bodyTilt rotates the whole figure about the feet (positive leans right).
export const POSES = ['neutral', 'explain', 'point', 'triumph', 'oops', 'shrug', 'think'] as const;
export type Pose = (typeof POSES)[number];
export type Prop = 'chalk' | 'book' | 'pointer';
export type PoseSpec = {armLeft: number; armRight: number; bodyTilt: number; prop?: Prop};

export const poses: Record<Pose, PoseSpec> = {
  neutral: {armLeft: 4, armRight: 4, bodyTilt: 0},
  explain: {armLeft: 10, armRight: 70, bodyTilt: 2},
  point: {armLeft: 6, armRight: 135, bodyTilt: -2, prop: 'pointer'},
  triumph: {armLeft: 150, armRight: 150, bodyTilt: 0},
  oops: {armLeft: 95, armRight: 40, bodyTilt: 7, prop: 'chalk'},
  shrug: {armLeft: 55, armRight: 55, bodyTilt: 0},
  think: {armLeft: -20, armRight: 150, bodyTilt: -3, prop: 'book'},
};
