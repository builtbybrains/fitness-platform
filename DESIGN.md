# BUILT design system: the week, in colour

Full redesign, owner request 2026-12-27: "Forget about the old design. Start a full redesign, only
keep the brand colours." This file replaces the previous system. The brand colours, the logo, the
name and the voice carry over. Layout, type, components, objects, photos and motion do not.

## The idea

BUILT writes your week and rewrites it when life changes. So the week is the brand's picture, and
colour is information, the same on the website and in the app:

- **Black is done.**
- **Green is now.** The one thing to do next. One green area leads a screen.
- **White is ahead.**
- **Stone is the ground** everything lies on.

A screen changes colour because the person's day changed, never for decoration.

## Colour

| Role | Value |
| --- | --- |
| Built Green | `#A3FF3D`, pressed `#8FE62E` |
| Deep Black | `#080808` |
| Carbon (panels on black) | `#1F1F1F` |
| Stone (ground) | `#E9E9E9`, one step down `#DCDCDC` |
| White | `#FFFFFF` |
| Quiet text on Stone or White | `#525252`, floor `#626262` |
| Quiet text on Black | `#B0B0B0` |

Green is a fill with Deep Black ink. Never green text, icons or thin lines on a light ground (it
fails contrast); green text and icons only on Black. No tints of green, no gradients, no glows, no
glass, no shadows on resting things. Error `#B3261E` and warning `#6B4700` exist for messages only.

## Type

One face, **Albert Sans**. Display 800, tracking about -0.035em, leading about 1.0, sentence case.
Text 400/500/600, 16px or more for anything read, 14px floor for labels (13px in the tab bar).
Sizes are few and far apart: one very large thing per screen, then text. Tabular figures for numbers.

## Form

- Blocks are cut, not rounded: radius 8 for panels, 6 for controls, none on full-bleed fields. No pills.
- Areas are separated by a change of colour or by space, not by lines. Hairlines only between rows of
  one list. No cards in cards.
- Buttons: Black with a White label on light and green grounds; Green with a Black label on Black.
  56px tall in the app, 52 to 56px on the web. One leading action per screen.
- Selected is Green with Black ink. Ticked or finished is Black with a green tick.
- Icons: one 2px outline set, only where they carry meaning. Never an icon in a tinted circle above text.
- The coach is the B mark on Black.

## Never

Small caps labels above headings, numbered section labels, rows of equal cards, stat-tile grids,
stock or generated photos of people and food, 3D objects, dumbbell or sparkle ornaments, placeholder
pictures (no picture means no picture box), centred text on task screens, em dashes in copy.

## Logo

The heavy forward-leaning B in Built Green, "UILT" in White on Black and in Deep Black on light
grounds. The B is always green, so on a green field the logo sits on a Black block. App icon and
favicon are unchanged. Minimum 20px for the mark, 96px wide for the lockup.

## Voice

Short, direct, second person. No guilt, no hype. Tagline: **Build your best.** The four pillars:
Train, Nutrition, AI Coach, Progress.

## App (`mobile/`)

Tokens in `mobile/src/design.ts`: `C` for light grounds, `D` for anything on a Black block, `T` type,
`R` radius. `Block` (`src/components/Block.tsx`) is the full-bleed field; `TONE` gives its colours.

- **Shape of a tab screen:** a full-bleed field at the top that runs under the status bar and says
  the one thing that matters in very large type, then White panels and lists on Stone.
- **Today:** the field is today's session. Green while it is still to do, Black once done, White on a
  rest day. It holds the session name as the largest type on the screen, its facts, the week as seven
  blocks, and the one button. Under it: food left today, the next meal, water, the coach's line.
- **Plan:** the week is seven full-width day bands, coloured by state; the chosen day opens in place
  and shows its exercises.
- **Food:** a Black field with the calories left as a very large number and the day's macros as
  solid bars; meals below in the order of the day.
- **Progress:** a Black field with the streak as a very large number, then the calendar and charts in
  Black; only today is Green.
- **Coach:** White messages from the coach, Black from the person.
- **Tab bar:** White, the active icon on a green block.

## Website (repo root)

Chapters: full-bleed flat fields that butt together, one job each, one 12-column grid, equal outer
margins, headings on the same left edge, two lines at most at every width. The live thing is the week
board in the first screen: say what changed and the week rewrites itself. Product pictures are real
screens of the app. The contact form's destination and payload are fixed.

## Motion

150 to 400ms, ease-out, transform and opacity only (clip-path for one reveal). Motion shows a change
of state: a block turning black, a bar filling, the week being rewritten. Press gives to 0.97.
Sign-up pages slide like pushed screens (`PageSlide`, 280ms). Reduced motion shows the final state at
once. Nothing loops.

## Access

4.5:1 for all text, 44px targets, visible 3px focus ring in the ink colour of the ground, 16px form
fields, safe areas respected, works at 360px with no sideways scroll.
