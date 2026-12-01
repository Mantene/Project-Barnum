// Brand tokens. Starting values come from style board option 2 + 4; locked at the end of Phase 0.
export const tokens = {
  colors: {
    teal: '#1fa5a0',
    tealDark: '#178c88',
    orange: '#ff8a3d',
    yellow: '#ffd43b',
    ink: '#1b1e27',
    navy: '#151a33',
    paper: '#fbfaf6',
  },
  fonts: {display: 'Baloo 2', kinetic: 'Archivo Black', body: 'Inter'},
  // Extra colors used only by the professor puppet (at most 3).
  puppet: {tweed: '#8b6b3d', tweedDark: '#6b5130', feather: '#4a6283'},
} as const;
