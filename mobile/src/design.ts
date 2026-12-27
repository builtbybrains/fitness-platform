/* BUILT design tokens (see DESIGN.md, "The week, in colour").
   Flat blocks of brand colour, and the colour is the information:
   black is done, green is now, white is ahead, on a Stone ground.
   One typeface, Albert Sans, loaded in app/_layout.tsx before the splash
   screen hides; on web each family carries a system fallback stack.
   `C` is for Stone and White grounds (and for ink on Green). `D` is for
   anything drawn on a Black block. */

import { Platform, TextStyle, ViewStyle } from 'react-native';

export const C = {
  bg: '#E9E9E9', // Stone: the ground of every screen
  surface: '#DCDCDC', // one step into the ground: tracks, wells, skeletons
  card: '#FFFFFF', // White: ahead, still to do
  raised: '#DCDCDC', // quiet controls on White or Stone
  pressed: '#CBCBCB',
  line: '#DCDCDC', // between rows of one list only
  lineStrong: '#B4B4B4',
  inputBorder: '#767676', // 3:1 or better on White and on Stone
  text: '#080808', // Deep Black ink
  carbon: '#1F1F1F',
  muted: '#525252',
  faint: '#626262', // the floor for text on Stone and White
  green: '#A3FF3D', // a fill only: never text or thin strokes on a light ground
  greenPressed: '#8FE62E',
  onGreen: '#080808',
  danger: '#B3261E',
  dangerFill: '#FFDAD6',
  warn: '#6B4700',
  warnFill: '#FFE3A3',
} as const;

/** On a Black block. */
export const D = {
  bg: '#080808',
  card: '#1F1F1F', // Carbon
  raised: '#333333',
  pressed: '#454545',
  text: '#FFFFFF',
  muted: '#B0B0B0',
  quiet: '#808080', // fills only, never text
  green: '#A3FF3D',
} as const;

function family(name: string, fallback: string): string {
  return Platform.OS === 'web' ? `"${name}", ${fallback}` : name;
}

const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export const FONT = {
  display: family('AlbertSans_800ExtraBold', SANS),
  displaySemi: family('AlbertSans_700Bold', SANS),
  body: family('AlbertSans_400Regular', SANS),
  bodyMedium: family('AlbertSans_500Medium', SANS),
  bodySemi: family('AlbertSans_600SemiBold', SANS),
  bodyBold: family('AlbertSans_700Bold', SANS),
} as const;

/** Blocks are cut, not rounded: one small corner everywhere. Full-bleed
    blocks have none. */
export const R = {
  card: 8,
  input: 6,
  tile: 6,
  pill: 6,
} as const;

/** Few sizes, far apart: one very large thing per screen, then text. */
export const T = {
  hero: { fontFamily: FONT.display, fontSize: 46, lineHeight: 46, letterSpacing: -1.8, color: C.text },
  h1: { fontFamily: FONT.display, fontSize: 34, lineHeight: 36, letterSpacing: -1.2, color: C.text },
  h2: { fontFamily: FONT.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.7, color: C.text },
  h3: { fontFamily: FONT.displaySemi, fontSize: 18, lineHeight: 24, letterSpacing: -0.3, color: C.text },
  body: { fontFamily: FONT.body, fontSize: 16, lineHeight: 24, color: C.text },
  bodyStrong: { fontFamily: FONT.bodySemi, fontSize: 16, lineHeight: 22, color: C.text },
  meta: { fontFamily: FONT.body, fontSize: 15, lineHeight: 21, color: C.muted },
  small: { fontFamily: FONT.bodyMedium, fontSize: 14, lineHeight: 18, color: C.muted },
  number: { fontFamily: FONT.display, fontSize: 72, lineHeight: 70, letterSpacing: -3.2, color: C.text, fontVariant: ['tabular-nums'] },
  button: { fontFamily: FONT.displaySemi, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
} satisfies Record<string, TextStyle>;

export const screen: ViewStyle = {
  flex: 1,
  backgroundColor: C.bg,
};

export const card: ViewStyle = {
  backgroundColor: C.card,
  borderRadius: R.card,
  padding: 20,
};

/** Page padding and the loose gap between groups. */
export const PAGE = { padding: 20, gap: 24 } as const;
