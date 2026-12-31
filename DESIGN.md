---
name: A2EFlow
description: The Grading Suite. A neutral room, footage as the only colour, one brass signal line.
colors:
  room: "#1b1b1c"
  bench: "#252526"
  rail: "#3a3a3c"
  edge: "#77767a"
  bone: "#ece9e2"
  pewter: "#aeaca6"
  brass: "#c6a566"
  port-image: "#86aebd"
  port-video: "#d28f78"
  port-audio: "#97b18c"
  ok: "#8cc3a4"
  danger: "#e59486"
typography:
  display:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 5vw, 4.5rem)"
    fontWeight: 350
    lineHeight: 1.02
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 118"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 3vw, 2.5rem)"
    fontWeight: 400
    lineHeight: 1.12
    fontVariation: "'wdth' 112"
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 550
    lineHeight: 1.3
  body:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
rounded:
  media: "2px"
  control: "4px"
  node: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  2xl: "64px"
  3xl: "112px"
components:
  button-primary:
    backgroundColor: "{colors.bone}"
    textColor: "{colors.room}"
    rounded: "{rounded.control}"
    padding: "14px 24px"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.room}"
    textColor: "{colors.bone}"
    rounded: "{rounded.control}"
    padding: "14px 24px"
    height: "48px"
  node:
    backgroundColor: "{colors.bench}"
    textColor: "{colors.bone}"
    rounded: "{rounded.node}"
    padding: "16px"
---

# Design System: A2EFlow

## Overview
**Creative North Star: "The Grading Suite"**

A colourist's room is neutral grey so that nothing biases the picture. A2EFlow works the same way: the interface has almost no colour, and the generated media supplies it. Brass is the hardware, used on the one line that shows work moving from brief to delivery.

Luxury here means space, alignment, large media and few words. Workflow means the visitor can always see what goes in, what comes out and what it costs.

**Key characteristics:**
- One signal line that carries the page through real stages: Brief, Frame, Motion, Finish.
- Media large and unframed. Controls quiet.
- Plain statements about price and provenance, each said once.

## Colors
Neutral graphite, bone and a single brass.

- **Room** (#1b1b1c): page ground.
- **Bench** (#252526): nodes, menus, inputs. The only raised surface.
- **Rail** (#3a3a3c): decorative dividers only.
- **Edge** (#77767a): borders a person needs to see to use a control.
- **Bone** (#ece9e2): text and the primary button.
- **Pewter** (#aeaca6): secondary text.
- **Brass** (#c6a566): the signal line, the active step, the focus ring.
- **Ports** (image #86aebd, video #d28f78, audio #97b18c; text uses bone): typed connectors, always paired with a text label.

**The Picture Rule.** The largest area of colour in any viewport is media.
**The Hardware Rule.** Brass covers under 5% of a viewport and is never a button fill, text gradient or glow.

## Typography
One family, Archivo, self-hosted with its width and weight axes. Expanded and light for display, normal width for reading.

- **Display:** hero only, at most two lines on desktop.
- **Headline:** section openings, left aligned, no label above.
- **Title:** recipe names, node names.
- **Body:** 65 to 72 characters per line.
- **Label:** metadata and ports. 13px; nothing functional is ever below 12px.

**The Numbers Rule.** Prices, durations and counts use `font-variant-numeric: tabular-nums`. No monospace costume.

## Layout
- 12 columns, 1200px maximum, 24px gutters (16px below 640px).
- Text starts on one left edge down the whole page. The signal line sits in the gutter to its left.
- Section spacing 112px desktop, 64px mobile. Inside a group, 8 to 16px.
- Page order: hero with a runnable graph, one walkthrough, results, recipes, cost, questions, start.
- Recipes are rows (name, path, models, action), not a card grid.
- No horizontal overflow at 360px.

## Elevation & Depth
Flat. Depth comes from the Room to Bench step and a 1px Rail line. One shadow exists, for menus and dialogs: `0 16px 40px rgb(0 0 0 / .45)`. No glows, blur or glass.

## Shapes
Media 2px, controls 4px, nodes 8px. Ports are the only circles. A container never sits inside another container.

## Components
**Buttons.** Primary is solid bone on Room; hover `#ffffff`; active moves 1px down. Secondary has a 1px Edge border. Focus is a 2px brass outline, 3px offset. Disabled uses Pewter on Bench. Minimum height 44px.

**Node.** Bench surface, title, one line of purpose, labelled ports. States: idle, ready (Edge border), running (brass border and progress on the wire), done (Ok icon and word), failed (Danger, the reason and a retry).

**Signal line (signature).** 1.5px brass path with a port at each stage. Horizontal in the hero, vertical beside the sections and on mobile. It only connects things that really happen in order.

**Media frame.** Always has a poster. Caption below: model, type (actual output or illustration), duration.

**Navigation.** 64px, solid Room, one Rail underline. Links: Workflows, Models, Pricing, Sign in, Open the demo.

**Motion.** One authored moment: pressing Run sends the signal node to node in about 900ms, ease-out `cubic-bezier(.16,1,.3,1)`. With reduced motion, show the finished states at once.

## Do's and Don'ts

### Do:
- **Do** use one label per destination: "Open the demo" everywhere.
- **Do** spell the product "A2EFlow" everywhere.
- **Do** mark sample media "Illustrative" once, in its caption.
- **Do** state the cost beside the Run action.

### Don't:
- **Don't** use violet, purple gradients, gradient text or coloured glows.
- **Don't** put eyebrow labels or pill chips above headings.
- **Don't** number sections unless the order matters.
- **Don't** nest cards or build a section from identical icon-and-text cards.
- **Don't** set type below 12px.
- **Don't** show visitors internal words: registry, repository, Drive folder, provenance.
- **Don't** add testimonials, metrics or logos that aren't verified.

## Implementation notes

The spec above is enforced in code, not by convention:

- **Type.** Archivo is self-hosted as a variable woff2 with `wght 100–900` and `wdth 62–125` at [`src/app/fonts/archivo-var-latin.woff2`](src/app/fonts/archivo-var-latin.woff2), loaded through `next/font/local` so it is preloaded, hashed and never render-blocking. `--font-sans` and `--font-display` both resolve to it; `font-variation-settings: "wdth" 118` lives on `.studio-display`.
- **Numbers.** `.studio-nums` sets `font-variant-numeric: tabular-nums` for prices, durations and counts.
- **Buttons.** [`src/components/ui/ActionLink.tsx`](src/components/ui/ActionLink.tsx) is the single source for the primary and secondary action: 48px minimum height, `4px` radius, brass `2px` focus outline at `2px` offset.
- **Motion.** Tokens live in `globals.css` (`--dur-feedback` 140ms, `--dur-enter` 240ms, `--dur-scroll` 320ms). Landing sections use [`src/components/ui/Reveal.tsx`](src/components/ui/Reveal.tsx): the hidden state is applied only after mount and only below the fold, so server HTML stays visible, `prefers-reduced-motion` and no-JS visitors get the finished state, and the reveal costs 0.2 kB. Framer Motion is installed for orchestrated motion (the Run sequence); importing it for a 12px fade measured +29 kB on this route, so the reveal does not.
- **Skills.** Design and marketing playbooks used while working on this repo are vendored in [`.claude/skills/`](.claude/skills/README.md).

---

## Amendment: the public surface (the Format‑3 setting)

The landing page and the public header follow a second, explicitly requested setting modelled on
[format-3.co](https://format-3.co/). It replaces the Grading Suite **on the public surface only**;
the canvas, demo and account screens keep the tokens above.

What changes:

- **Palette becomes monochrome.** Ink `#0a0a0b` (page), raised `#111113`, hairline `#242427`,
  secondary `#8b8b90`, tertiary `#7c7c82`, paper `#ffffff`. Brass is not used on the landing page;
  focus rings are white so they stay visible on both grounds.
- **Type is set fused.** Display sizes use `letter-spacing: -0.045em` with `word-spacing: -0.07em`
  (`-0.04em` under 640px) so words sit close but stay distinct — the reference's signature, kept
  legible. Never applied to body copy.
- **Hero format.** The first section fills the viewport: the headline is split into its two
  phrases, one either side of the 3D A2E mark at the centre over a soft lime halo ("A creative
  pipeline," left, "not another prompt box." right). The mark is set huge — about 68vw wide on
  wide screens, roughly a quarter of the viewport — absolutely centred behind the phrases, and
  auto-rotates slowly and continuously in the hero (one full turn about every 29s; reduced
  motion holds it still), with a travelling shine light, drifting studio reflections and a
  breathing lime glow, so highlights sweep the metal as it turns. Scrolling on from the hero,
  that same rotating logo is pushed back — receding, shrinking and lifting as the hero leaves —
  and the page's stacked generated video clips arrive right after it; there is no second logo
  section. On wide screens the section
  fits exactly one viewport and the phrases are pinned to the left and right edges, level with
  the mark's centre; the product copy and calls to action sit in a small block at the foot left,
  and provable counts with the scroll badge close the foot right. Below wide breakpoints the
  mark sits in flow and the phrases stack around it, left phrase left, right phrase right.
- **Rules instead of cards.** Sections open with a hairline and a 13px label carrying its count as a
  superscript, e.g. `Workflows (6)`. Statistics are oversized numerals in display weight, never boxed.
- **Pills.** Primary actions are white pills with a trailing arrow; secondary actions are hairline pills.
- **Motion is CSS.** A marquee (duplicated track translated by half), a rotating circular scroll badge,
  and a clip‑path wipe on section statements. All of it stops under `prefers-reduced-motion`; none of it
  requires a script to read the page. No animation library.
- **Honesty survives the imitation.** Every full-bleed still keeps its credit line, every count on the
  page is a real count from the registry, and no rating, testimonial or client logo is invented.


---

## Product direction: the film-production journey

The Loopling reference informs the product journey, not a wholesale copy of its brand.
A2EFlow remains its own product and keeps the public Format-3 visual setting and the
internal Grading Suite tokens above.

**North star:** help a creator move from a creative brief to a finished, reviewable film
without losing the underlying control of a multi-provider production tool.

The product should tell one continuous story:

1. **Brief** — capture intent, references, format, duration, style and budget.
2. **Story** — shape the concept into a script, scene list and storyboard before paid runs.
3. **Frame** — use Director Studio for blocking, camera, lighting and shot planning.
4. **Motion** — select image, video and audio models; connect steps in the visual canvas.
5. **Review** — compare takes, inspect outputs, request a revision or re-run a shot.
6. **Finish** — assemble and deliver the selected outputs with clear asset and run history.

**Keep the canvas.** The node editor remains the advanced production surface and the
place where model providers, parameters, branching and reusable workflows are controlled.
The film journey is an orchestration layer around existing capabilities, not a replacement.

**Truthful production UX.**
- Show a cost only when an exact provider estimate is available; otherwise say it is unpriced.
- Distinguish generated output from illustrative/sample media.
- Never imply a film is rendering, reviewed or delivered unless the underlying run state proves it.
- Keep provider billing, A2EFlow credits and personal API balances distinct.
- A revision must preserve the source take and make the new take traceable.

**Visual application.**
- Public pages retain the monochrome Format-3 direction and existing cinematic media.
- Canvas, Director Studio and account/workspace screens use the neutral Grading Suite:
  graphite, bone, pewter and restrained brass; generated media supplies the colour.
- Avoid purple as a product accent, decorative glows, nested card stacks and oversized
  dashboard promo panels. Use hairlines, quiet controls, large media and clear stage labels.
- Keep accessible focus states, keyboard operation, mobile layouts and reduced-motion behaviour.

**Migration rule:** migrate existing screens in place and preserve their routes, data contracts,
provider integrations and saved workflows. Do not introduce duplicate project, review or
story entities until their existing data model has been inspected and mapped.
