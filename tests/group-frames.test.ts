// @vitest-environment jsdom
// A group's border around an arrow label that runs past it (the user's bug report,
// 2026-11-28: "Edge text falls off side of group"; the look, Q317). Mermaid 12.3 trims a
// group's box to its nodes and arrow lines after ELK made room for the labels too; the
// box keeps that size, and `outlineGroupLabels` runs the group's border around the label.
import { afterEach, describe, expect, test } from 'vitest';
import { outlineGroupLabels, readableGroupTitles } from '../src/group-frames';

afterEach(() => { document.body.innerHTML = ''; });

const NS = 'http://www.w3.org/2000/svg';
const group = (sub: string, x: number, y: number, w: number, h: number, style = '') =>
  `<g class="cluster" id="c-${sub}"><rect style="${style}" x="${x}" y="${y}" width="${w}" height="${h}"></rect>`
  + `<g class="cluster-label" transform="translate(${x + w / 2 - 20}, ${y})"><foreignObject width="40" height="24"><p>T</p></foreignObject></g></g>`;
const label = (x: number, y: number, w: number, h: number) =>
  `<g class="edgeLabel" transform="translate(${x}, ${y})"><g class="label" transform="translate(${-w / 2}, ${-h / 2})">`
  + `<foreignObject width="${w}" height="${h}"><div class="labelBkg"><span class="edgeLabel"><p>L</p></span></div></foreignObject></g></g>`;
const drawn = (clusters: string, labels: string) => {
  document.body.innerHTML = `<svg xmlns="${NS}" id="chart1" viewBox="0 0 400 500"><g class="root"><g class="clusters">${clusters}</g>`
    + `<g class="edgeLabels">${labels}</g></g></svg>`;
  return document.querySelector('svg')!;
};
const rects = (svg: SVGSVGElement, sub: string) => [...svg.querySelectorAll<SVGRectElement>(`#c-${sub} > rect`)];
const box = (r: Element) => ['x', 'y', 'width', 'height'].map((a) => Number(r.getAttribute(a)));
/** The holes a rectangle's mask cuts: each black rectangle's box. */
const holes = (svg: SVGSVGElement, r: Element) => {
  const id = /url\(#(.+)\)/.exec(r.getAttribute('mask') ?? '')?.[1];
  return [...svg.querySelectorAll(`mask#${id} > rect[fill="black"]`)].map(box);
};

describe('a group\'s border runs around an arrow label that passes it', () => {
  test('a label past the box\'s side: the box keeps its size, and the label\'s shape joins it, touching it', () => {
    // The shape of the user's report, as Mermaid drew it: the group trimmed to 12..236,
    // the 200 px label centered at 180.5, so it ran 44.5 px past the right side. The
    // copies reach half the group's border past the label's pill, so the border touches
    // the pill: 0.5 px as drawn, and more for the window's marks (`style.css`).
    const svg = drawn(group('a', 12, 12, 224, 375), label(180.5, 190.5, 200, 43));
    outlineGroupLabels(svg);
    // The fill copy comes before the group's rectangle (under it), the border copy after.
    const [fill, own, line, ...rest] = rects(svg, 'a');
    expect(rest).toEqual([]);
    expect(own.classList.contains('label-outline')).toBe(false);
    expect(box(own)).toEqual([12, 12, 224, 375]);
    const grow = 'var(--label-outline-grow, 0.5px)';
    for (const copy of [fill, line]) {
      expect(copy.classList.contains('label-outline')).toBe(true);
      expect(box(copy)).toEqual([80, 168.5, 201, 44]);
      expect(copy.getAttribute('style')).toContain(`x: calc(80.5px - ${grow})`);
      expect(copy.getAttribute('style')).toContain(`width: calc(200px + 2 * ${grow})`);
      expect(copy.getAttribute('style')).toContain(`rx: calc(21.5px + ${grow})`);
    }
    expect(fill.style.getPropertyValue('stroke')).toBe('none');
    expect(fill.hasAttribute('mask')).toBe(false);
    expect(line.style.getPropertyValue('fill')).toBe('none');
    // The box is hidden inside the pill, 1 px short of its edge, and the border copy inside the box.
    expect(holes(svg, own)).toEqual([[81.5, 170, 198, 41]]);
    expect(holes(svg, line)).toEqual([[12, 12, 224, 375]]);
    // The title stays where Mermaid put it.
    expect(svg.querySelector('#c-a > g.cluster-label')!.getAttribute('transform')).toBe(`translate(${12 + 224 / 2 - 20}, 12)`);
  });

  test('a box that already holds its label is not changed', () => {
    const svg = drawn(group('a', 0, 0, 300, 300), label(150, 150, 100, 24));
    outlineGroupLabels(svg);
    expect(rects(svg, 'a').length).toBe(1);
    expect(rects(svg, 'a')[0].hasAttribute('mask')).toBe(false);
    expect(svg.querySelector('mask')).toBeNull();
  });

  test('a label whose center lies outside every group changes nothing', () => {
    const svg = drawn(group('a', 0, 0, 100, 100), label(150, 50, 120, 24));
    outlineGroupLabels(svg);
    expect(rects(svg, 'a').length).toBe(1);
    expect(svg.querySelector('mask')).toBeNull();
  });

  test('groups inside groups each run their border around the label where it passes them', () => {
    // Label 140..260 wide: past the inner box (24..224) and the outer one (0..300)? Only the inner.
    const svg = drawn(group('outer', 0, 0, 300, 300) + group('inner', 24, 40, 200, 200), label(200, 140, 120, 24));
    outlineGroupLabels(svg);
    expect(rects(svg, 'inner').length).toBe(3);
    expect(rects(svg, 'outer').length).toBe(1);
    // A wider label, 110..310, passes both.
    const both = drawn(group('outer', 0, 0, 300, 300) + group('inner', 24, 40, 200, 200), label(210, 140, 200, 24));
    outlineGroupLabels(both);
    expect(box(rects(both, 'inner')[0])).toEqual([109.5, 127.5, 201, 25]);
    expect(box(rects(both, 'outer')[0])).toEqual([109.5, 127.5, 201, 25]);
  });

  test('each mask has its own id, under the drawing\'s id', () => {
    const svg = drawn(group('a', 0, 0, 100, 100) + group('b', 200, 0, 100, 100), label(90, 50, 60, 20) + label(290, 50, 60, 20));
    outlineGroupLabels(svg);
    const ids = [...svg.querySelectorAll('defs > mask')].map((m) => m.id);
    expect(ids).toEqual(['chart1-label-outline-1', 'chart1-label-outline-2', 'chart1-label-outline-3', 'chart1-label-outline-4']);
  });

  test('a group\'s own colors reach the pill, which is its copy', () => {
    const svg = drawn(group('a', 12, 12, 224, 375, 'fill:#ffeecc !important;stroke:#d08a2a !important'), label(180.5, 190.5, 200, 43));
    outlineGroupLabels(svg);
    expect(rects(svg, 'a')[0].getAttribute('style')).toMatch(/fill:\s*rgb\(255, 238, 204\)/);
    expect(rects(svg, 'a')[2].getAttribute('style')).toMatch(/stroke:\s*rgb\(208, 138, 42\)/);
  });

  test('the label keeps the pill color of a label inside a group (Q176)', () => {
    // The user, 2026-11-28: the label that sticks out and one inside the group should
    // have the same fill; the rule for labels inside a group colors both.
    const svg = drawn(group('a', 12, 12, 224, 375, 'fill:#ffeecc !important'), label(180.5, 190.5, 200, 43));
    outlineGroupLabels(svg);
    expect(svg.querySelector<HTMLElement>('.labelBkg')!.getAttribute('style')).toBeNull();
    expect(svg.querySelector<HTMLElement>('span.edgeLabel')!.getAttribute('style')).toBeNull();
  });

  test('a drawing with no groups is left as it is', () => {
    const svg = drawn('', label(50, 50, 300, 24));
    const before = svg.outerHTML;
    outlineGroupLabels(svg);
    expect(svg.outerHTML).toBe(before);
  });
});

describe('a group title reads on its group color (Q318)', () => {
  const titled = (fill: string, ink: string) => {
    document.body.innerHTML = `<svg xmlns="${NS}"><g class="root"><g class="cluster"><rect style="fill:${fill}" x="0" y="0" width="100" height="100"></rect>`
      + `<g class="cluster-label"><foreignObject width="40" height="24"><div><span class="nodeLabel" style="color:${ink}"><p style="color:${ink}">T</p></span></div></foreignObject></g></g></g></svg>`;
    const svg = document.querySelector('svg')!;
    readableGroupTitles(svg);
    return svg.querySelector<HTMLElement>('.cluster-label p')!.style.color;
  };

  test('a light title on a light swatch turns dark', () => {
    expect(titled('#fff3bf', '#c8d4d6')).toBe('rgb(42, 51, 54)');
  });

  test('a title that already reads keeps its color', () => {
    expect(titled('#fff3bf', '#333333')).toBe('rgb(51, 51, 51)');
  });

  test('a dark title on a dark fill turns light', () => {
    expect(titled('#0e262c', '#2a3336')).toBe('rgb(230, 238, 239)');
  });
});
