// Brand fonts, self-hosted from public/fonts (OFL, copied from @fontsource packages) because the
// render browser cannot reach Google Fonts through the proxy. Loading at module top level makes
// Remotion wait for them, so no frame renders in a fallback font.
import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

const load = (family: string, file: string, weight: string) =>
  loadFont({family, url: staticFile(`fonts/${file}`), weight, format: 'woff2'});

void load('Archivo Black', 'archivo-black-latin-400-normal.woff2', '400');
void load('Baloo 2', 'baloo-2-latin-800-normal.woff2', '800');
void load('Inter', 'inter-latin-400-normal.woff2', '400');
void load('Inter', 'inter-latin-600-normal.woff2', '600');

export const fonts = {
  kinetic: '"Archivo Black", sans-serif',
  display: '"Baloo 2", sans-serif',
  body: 'Inter, sans-serif',
};
