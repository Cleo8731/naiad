/**
 * A group's box around its arrow labels (the user's bug report, 2026-11-28: "Edge text
 * falls off side of group"). ELK sizes each group to hold its nodes, its arrows and
 * their labels, but Mermaid 12.3's ELK drawing then trims every group's box back to its
 * nodes and its arrows' lines (`evenGroupFrames` in its ELK chunk), leaving out the
 * labels. A label beside an arrow inside a group, such as one of two arrows between the
 * same two nodes, then runs past the group's edge. This grows each group's box to hold
 * the labels whose center lies in it, with Mermaid's own 24 px of room, and keeps the
 * group's title centered at its top. Groups inside groups go first, so an outer group
 * holds an inner one as it grew. The box never grows past the one ELK made, which held
 * the label with the same room, so it covers nothing new. Drawing only: the file and
 * the layout are not touched.
 */

/** Mermaid's room between a group's box and what it holds (`SUBGRAPH_PADDING`). */
const ROOM = 24;
/** Mermaid's room around the whole drawing (its `diagramPadding`). */
const EDGE = 8;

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
const holds = (outer: Box, inner: Box) =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h;
const union = (a: Box, b: Box): Box => {
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};
const grown = (b: Box, by: number): Box => ({ x: b.x - by, y: b.y - by, w: b.w + 2 * by, h: b.h + 2 * by });

export function fitGroupsToLabels(svg: SVGSVGElement): void {
  let reach: Box | null = null;
  for (const root of svg.querySelectorAll<SVGGElement>('g.root')) {
    const groups = [...root.querySelectorAll<SVGRectElement>('g.cluster > rect')].map((rect) => {
      const [dx, dy] = offset(rect.parentElement, root);
      const box = { x: num(rect, 'x') + dx, y: num(rect, 'y') + dy, w: num(rect, 'width'), h: num(rect, 'height') };
      return { rect, dx, dy, was: box, box };
    });
    if (groups.length === 0) continue;
    const labels = [...root.querySelectorAll<SVGGElement>('g.edgeLabel')].flatMap((label) => {
      const fo = label.querySelector('foreignObject');
      const w = fo ? num(fo, 'width') : 0, h = fo ? num(fo, 'height') : 0;
      if (!w || !h) return [];
      // Mermaid places a label's group at the label's center.
      const [x, y] = offset(label, root);
      return [{ cx: x, cy: y, box: { x: x - w / 2, y: y - h / 2, w, h } }];
    });
    // Inner groups first: a group held by fewer others is further out.
    const depth = (g: (typeof groups)[number]) => groups.filter((o) => o !== g && holds(o.was, g.was)).length;
    const order = [...groups].sort((a, b) => depth(b) - depth(a));
    for (const g of order) {
      const inside = (cx: number, cy: number) => cx >= g.was.x && cx <= g.was.x + g.was.w && cy >= g.was.y && cy <= g.was.y + g.was.h;
      let box = g.box;
      for (const l of labels) if (inside(l.cx, l.cy)) box = union(box, grown(l.box, ROOM));
      for (const o of groups) if (o !== g && holds(g.was, o.was) && o.box !== o.was) box = union(box, grown(o.box, ROOM));
      if (box.x === g.was.x && box.y === g.was.y && box.w === g.was.w && box.h === g.was.h) continue;
      g.box = box;
      g.rect.setAttribute('x', String(box.x - g.dx));
      g.rect.setAttribute('y', String(box.y - g.dy));
      g.rect.setAttribute('width', String(box.w));
      g.rect.setAttribute('height', String(box.h));
      // The title sits centered at the box's top: it moves with the box's center and top.
      const title = g.rect.parentElement?.querySelector<SVGGElement>(':scope > g.cluster-label');
      const m = /translate\(\s*(-?[\d.e+-]+)(?:[\s,]+(-?[\d.e+-]+))?\s*\)/.exec(title?.getAttribute('transform') ?? '');
      if (title && m) {
        const tx = Number(m[1]) + (box.x + box.w / 2) - (g.was.x + g.was.w / 2);
        const ty = Number(m[2] ?? 0) + box.y - g.was.y;
        title.setAttribute('transform', `translate(${tx}, ${ty})`);
      }
      const [rx, ry] = offset(root, svg);
      const onSvg = { ...box, x: box.x + rx, y: box.y + ry };
      reach = reach ? union(reach, onSvg) : onSvg;
    }
  }
  // A box that grew past the drawing's frame widens the frame, with Mermaid's room.
  const view = svg.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
  if (!reach || !view || view.length !== 4 || view.some((n) => !Number.isFinite(n))) return;
  const frame = { x: view[0], y: view[1], w: view[2], h: view[3] };
  const need = grown(reach, EDGE);
  if (holds(frame, need)) return;
  const next = union(frame, need);
  svg.setAttribute('viewBox', `${next.x} ${next.y} ${next.w} ${next.h}`);
}
