/**
 * A group's border around an arrow label that runs past it (the user's bug report,
 * 2026-11-28: "Edge text falls off side of group"; the look, Q317, the user's idea). ELK
 * sizes each group to hold its nodes, its arrows and their labels, but Mermaid 12.3's ELK
 * drawing then trims every group's box back to its nodes and its arrows' lines
 * (`evenGroupFrames` in its ELK chunk), leaving out the labels. A label beside an arrow
 * inside a group, such as one of two arrows between the same two nodes, then runs past
 * the group's edge, onto the chart's background. The box keeps its trimmed size, so the
 * room beside the group stays as the layout left it; where a label runs past the box, the
 * group's border runs around the label's own pill. The label keeps the pill color of a
 * label inside a group (Q176, `label-pills.ts`), as the user asked on 2026-11-28.
 *
 * How it is drawn: each such pill gets two copies of the group's rectangle in the pill's
 * shape, grown by half the group's border (`GROW`), siblings of the rectangle, so they take the group's colors and
 * the window's hover, selection, highlight and drop marks: one holds only the fill, under
 * the rectangle, and one only the border, over it. A mask hides the rectangle inside the
 * copies, and the border copy inside the rectangle, so only the outline of the two
 * together shows, around one fill. Groups inside groups each get their own. The
 * pill lies where ELK made room for the label, so the outline covers nothing new; it is
 * drawn under the arrows and labels, as the group is. Drawing only: the file and the
 * layout are not touched.
 */

const NS = 'http://www.w3.org/2000/svg';
/** How far a mask reaches past what it masks, so a border's outer half and a highlight's halo stay whole. */
const REACH = 40;
/**
 * How far a copy reaches past its label's pill: half the group's border, so the border
 * runs just outside the pill, touching it (the user, 2026-11-28: a border on the pill's
 * own edge was half hidden under the pill, which is drawn above it, and room between the
 * two was not wanted). A border is drawn centered on its shape's edge. The width changes
 * with the group's state, so the stylesheet sets `--label-outline-grow` for each
 * (`style.css`); this is the drawn 1 px border's half, the fallback.
 */
const GROW = 0.5;
const GROW_VAR = `var(--label-outline-grow, ${GROW}px)`;

/** A copy's geometry in its style, from the label's pill `b`, grown by the group's state. */
function grow(tag: SVGElement, b: Box): void {
  const set = (k: string, v: string) => tag.style.setProperty(k, v);
  set('x', `calc(${b.x}px - ${GROW_VAR})`);
  set('y', `calc(${b.y}px - ${GROW_VAR})`);
  set('width', `calc(${b.w}px + 2 * ${GROW_VAR})`);
  set('height', `calc(${b.h}px + 2 * ${GROW_VAR})`);
  set('rx', `calc(${b.h / 2}px + ${GROW_VAR})`);
  set('ry', `calc(${b.h / 2}px + ${GROW_VAR})`);
}

interface Box { x: number; y: number; w: number; h: number }

/** How far an element's own `translate()` and its parents' move it, up to `root`. */
function offset(el: Element | null, root: Element): [number, number] {
  let x = 0;
  let y = 0;
  for (let at = el; at && at !== root; at = at.parentElement) {
    const m = /translate\(\s*(-?[\d.e+-]+)(?:[\s,]+(-?[\d.e+-]+))?\s*\)/.exec(at.getAttribute('transform') ?? '');
    if (m) { x += Number(m[1]); y += Number(m[2] ?? 0); }
  }
  return [x, y];
}

const num = (el: Element, name: string) => Number(el.getAttribute(name) ?? 0);
const holds = (b: Box, x: number, y: number) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
const passes = (outer: Box, inner: Box) =>
  inner.x < outer.x || inner.y < outer.y || inner.x + inner.w > outer.x + outer.w || inner.y + inner.h > outer.y + outer.h;

/** A rectangle element, with corners of radius `r` set in its style so no stylesheet rule rounds it otherwise. */
function shape(tag: SVGElement, b: Box, r: number, fill: string): SVGElement {
  tag.setAttribute('x', String(b.x));
  tag.setAttribute('y', String(b.y));
  tag.setAttribute('width', String(b.w));
  tag.setAttribute('height', String(b.h));
  (tag as SVGElement).style.setProperty('rx', `${r}px`);
  (tag as SVGElement).style.setProperty('ry', `${r}px`);
  if (fill) tag.setAttribute('fill', fill);
  return tag;
}

/** A mask that shows everything near `around` except the `holes`. */
function mask(defs: Element, id: string, around: Box, holes: { box: Box; r: number }[]): string {
  const m = document.createElementNS(NS, 'mask');
  m.id = id;
  const region = { x: around.x - REACH, y: around.y - REACH, w: around.w + 2 * REACH, h: around.h + 2 * REACH };
  m.setAttribute('maskUnits', 'userSpaceOnUse');
  m.setAttribute('maskContentUnits', 'userSpaceOnUse');
  for (const [k, v] of [['x', region.x], ['y', region.y], ['width', region.w], ['height', region.h]] as const) m.setAttribute(k, String(v));
  m.append(shape(document.createElementNS(NS, 'rect'), region, 0, 'white'));
  for (const hole of holes) m.append(shape(document.createElementNS(NS, 'rect'), hole.box, hole.r, 'black'));
  defs.append(m);
  return `url(#${id})`;
}

/** The radius of a rectangle's corners as drawn: the stylesheet's (the window rounds groups), else its own. */
function cornerOf(rect: SVGRectElement): number {
  const css = typeof getComputedStyle === 'function' ? parseFloat(getComputedStyle(rect).rx) : NaN;
  return Number.isFinite(css) ? css : num(rect, 'rx');
}

/** The group's fill as drawn, or '' where no style is computed (a drawing not in a page). */
function fillOf(rect: SVGRectElement): string {
  const fill = typeof getComputedStyle === 'function' ? getComputedStyle(rect).fill : '';
  return fill && fill !== 'none' ? fill : '';
}

/** A computed color, `rgb(...)` or `color(srgb ...)`, as 0-1 channels, or null. */
function channels(css: string): number[] | null {
  const rgb = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(css);
  if (rgb) return rgb.slice(1, 4).map((v) => Number(v) / 255);
  const srgb = /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/.exec(css);
  return srgb ? srgb.slice(1, 4).map(Number) : null;
}
const luminance = (c: number[]) => {
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** Text for a label on `fill`: the group title's color when it reads there (contrast 3 or more), else a dark or a light gray. */
function readable(ink: string, fill: string): string {
  const back = channels(fill);
  const own = channels(ink);
  if (!back) return ink;
  if (own && contrast(own, back) >= 3) return ink;
  return luminance(back) > 0.18 ? '#2a3336' : '#e6eeef';
}

/**
 * A group's title that reads on its group's color (Q318, the user, 2026-11-28): a
 * swatch's light fill in the dark theme left the theme's light title nearly invisible.
 * A title whose color reads below contrast 3 on its group's fill gets a dark or a light
 * gray instead; every other title keeps its color.
 */
export function readableGroupTitles(svg: SVGSVGElement): void {
  for (const rect of svg.querySelectorAll<SVGRectElement>('g.cluster > rect:not(.label-outline)')) {
    const fill = fillOf(rect);
    if (!fill) continue;
    const texts = [...(rect.parentElement?.querySelectorAll<HTMLElement>(':scope > g.cluster-label :is(span, p)') ?? [])];
    const ink = texts.length ? getComputedStyle(texts[texts.length - 1]).color : '';
    const next = readable(ink, fill);
    if (next !== ink) for (const t of texts) t.style.color = next;
  }
}

export function outlineGroupLabels(svg: SVGSVGElement): void {
  let count = 0;
  const prefix = `${svg.id || 'chart'}-label-outline`;
  for (const root of svg.querySelectorAll<SVGGElement>('g.root')) {
    const groups = [...root.querySelectorAll<SVGRectElement>('g.cluster > rect')].map((rect) => {
      const [dx, dy] = offset(rect.parentElement, root);
      const box = { x: num(rect, 'x') + dx, y: num(rect, 'y') + dy, w: num(rect, 'width'), h: num(rect, 'height') };
      return { rect, dx, dy, box };
    });
    if (groups.length === 0) continue;
    const labels = [...root.querySelectorAll<SVGGElement>('g.edgeLabel')].flatMap((label) => {
      const fo = label.querySelector('foreignObject');
      const w = fo ? num(fo, 'width') : 0, h = fo ? num(fo, 'height') : 0;
      if (!w || !h) return [];
      // Mermaid places a label's group at the label's center; its pill fills the foreignObject.
      const [x, y] = offset(label, root);
      return [{ label, cx: x, cy: y, box: { x: x - w / 2, y: y - h / 2, w, h } }];
    });
    for (const g of groups) {
      const out = labels.filter((l) => holds(g.box, l.cx, l.cy) && passes(g.box, l.box));
      if (out.length === 0) continue;
      let defs = svg.querySelector(':scope > defs');
      if (!defs) { defs = document.createElementNS(NS, 'defs'); svg.prepend(defs); }
      const local = (b: Box): Box => ({ x: b.x - g.dx, y: b.y - g.dy, w: b.w, h: b.h });
      const own = { box: local(g.box), r: cornerOf(g.rect) };
      const pills = out.map((l) => {
        const b = local(l.box);
        return { pill: b, box: { x: b.x - GROW, y: b.y - GROW, w: b.w + 2 * GROW, h: b.h + 2 * GROW }, r: b.h / 2 + GROW };
      });
      // The rectangle is hidden inside each pill, 1 px short of its edge: there the pill,
      // drawn above, covers it, and so no hairline shows where two smoothed edges would
      // meet (seen in the dark theme). Between the pill and the outline lies only the
      // outline's border, which is drawn over the rectangle.
      const short = pills.map(({ pill: b }) => ({ box: { x: b.x + 1, y: b.y + 1, w: b.w - 2, h: b.h - 2 }, r: b.h / 2 - 1 }));
      g.rect.setAttribute('mask', mask(defs, `${prefix}-${++count}`, own.box, short));
      let after: Element = g.rect;
      for (const pill of pills) {
        // Two copies: the fill, under the group's rectangle, so it shows where that one
        // is hidden; and the border, over it, hidden inside the group's rectangle.
        const fill = shape(g.rect.cloneNode() as SVGRectElement, pill.box, pill.r, '');
        grow(fill, pill.pill);
        fill.classList.add('label-outline');
        fill.style.setProperty('stroke', 'none', 'important');
        fill.removeAttribute('mask');
        g.rect.before(fill);
        const line = shape(g.rect.cloneNode() as SVGRectElement, pill.box, pill.r, '');
        grow(line, pill.pill);
        line.classList.add('label-outline');
        line.style.setProperty('fill', 'none', 'important');
        line.setAttribute('mask', mask(defs, `${prefix}-${++count}`, pill.box, [own]));
        after.after(line);
        after = line;
      }
    }
  }
}
