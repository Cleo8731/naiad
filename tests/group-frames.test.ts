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
  test('a label past the box\'s side: the box keeps its size, and a pill of the label\'s shape joins it', () => {
    // The shape of the user's report, as Mermaid drew it: the group trimmed to 12..236,
    // the 200 px label centered at 180.5, so it ran 44.5 px past the right side.
    const svg = drawn(group('a', 12, 12, 224, 375), label(180.5, 190.5, 200, 43));
    outlineGroupLabels(svg);
    const [own, pill, ...rest] = rects(svg, 'a');
    expect(rest).toEqual([]);
    expect(box(own)).toEqual([12, 12, 224, 375]);
    expect(box(pill)).toEqual([80.5, 169, 200, 43]);
    expect(pill.classList.contains('label-outline')).toBe(true);
    expect(pill.style.getPropertyValue('rx')).toBe('21.5px');
    // The box's border is hidden inside the pill, and the pill's inside the box.
    expect(holes(svg, own)).toEqual([[80.5, 169, 200, 43]]);
    expect(holes(svg, pill)).toEqual([[12, 12, 224, 375]]);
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
    expect(rects(svg, 'inner').length).toBe(2);
    expect(rects(svg, 'outer').length).toBe(1);
    // A wider label, 110..310, passes both.
    const both = drawn(group('outer', 0, 0, 300, 300) + group('inner', 24, 40, 200, 200), label(210, 140, 200, 24));
    outlineGroupLabels(both);
    expect(box(rects(both, 'inner')[1])).toEqual([110, 128, 200, 24]);
    expect(box(rects(both, 'outer')[1])).toEqual([110, 128, 200, 24]);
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
    expect(rects(svg, 'a')[1].getAttribute('style')).toMatch(/fill:\s*rgb\(255, 238, 204\)/);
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
