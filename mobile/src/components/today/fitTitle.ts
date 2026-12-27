/* Sets a session name as large as its column allows: one or two lines,
   each on its own, so a long word never breaks and a short name fills the
   width. Pure, so it is unit tested. */

/** Average advance of Albert Sans ExtraBold with our tracking, in em. */
const ADVANCE = 0.55;

const widthOf = (line: string) => line.length * ADVANCE;

export function fitTitle(text: string, width: number, max = 56, min = 30): { lines: string[]; size: number } {
  const clean = text.trim().replace(/\s+/g, ' ');
  const words = clean.split(' ').filter((w) => w !== '·');
  // "Upper body · Volume" breaks at its own dot; anything else where the two
  // lines come out closest in length.
  const [head, ...tail] = clean.split(' · ');
  const candidates: string[][] = tail.length ? [[head, tail.join(', ')]] : [[clean]];
  if (!tail.length) for (let i = 1; i < words.length; i++) candidates.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
  let best = { lines: candidates[0], size: 0 };
  for (const lines of candidates) {
    const em = Math.max(...lines.map(widthOf), 0.01);
    const size = Math.min(max, Math.floor(width / em));
    if (size > best.size) best = { lines, size };
  }
  return { lines: best.lines, size: Math.max(min, best.size) };
}
