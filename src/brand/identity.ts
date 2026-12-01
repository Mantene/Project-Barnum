// Owner choices made during Phase 0 (2026-12-01). Every field is filled in before Phase 1.
export const identity: {
  channelName: string | null;
  professorName: string | null;
  voiceId: string | null;
  conceptId: string | null;
} = {
  channelName: 'The Muddled Lectures', // handle @MuddledLectures returned "not found" on 2026-12-01
  professorName: 'Professor Ambrose Muddle',
  voiceId: 'UEKYgullGqaF0keqT8Bu', // ElevenLabs Voice Library "Chris Brift", added to the account
  conceptId: 'heron',
};
