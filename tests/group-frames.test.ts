// @vitest-environment jsdom
// A group's box around its arrow labels (the user's bug report, 2026-11-28: "Edge text
// falls off side of group"). Mermaid 12.3 trims a group's box to its nodes and arrow
// lines after ELK made room for the labels too; `fitGroupsToLabels` grows it back.
import { afterEach, describe, expect, test } from 'vitest';
import { fitGroupsToLabels } from '../src/group-frames';

afterEach(() => { document.body.innerHTML = ''; });

const NS = 'http://www.w3.org/2000/svg';
const group = (sub: string, x: number, y: number, w: number, h: number) =>
  `<g class="cluster" id="c-${sub}"><rect x="${x}" y="${y}" width="${w}" height="${h}"></rect>`
  + `<g class="cluster-label" transform="translate(${x + w / 2 - 20}, ${y})"><foreignObject width="40" height="24"></foreignObject></g></g>`;
const label = (x: number, y: number, w: number, h: number) =>
  `<g class="edgeLabel" transform="translate(${x}, ${y})"><g class="label" transform="translate(${-w / 2}, ${-h / 2})">`
  + `<foreignObject width="${w}" height="${h}"></foreignObject></g></g>`;
const drawn = (clusters: string, labels: string, viewBox = '0 0 400 500') => {
  document.body.innerHTML = `<svg xmlns="${NS}" viewBox="${viewBox}"><g class="root"><g class="clusters">${clusters}</g>`
    + `<g class="edgeLabels">${labels}</g></g></svg>`;
  return document.querySelector('svg')!;
};
const box = (svg: SVGSVGElement, sub: string) =>
  ['x', 'y', 'width', 'height'].map((a) => Number(svg.querySelector(`#c-${sub} > rect`)!.getAttribute(a)));
const title = (svg: SVGSVGElement, sub: string) => svg.querySelector(`#c-${sub} > g.cluster-label`)!.getAttribute('transform');

describe('a group\'s box holds its arrow labels', () => {
  test('a label that runs past the box\'s side widens the box, with 24 px of room, and the title stays centered', () => {
    // The shape of the user's report, as Mermaid drew it: the group trimmed to 12..236,
    // the 200 px label centered at 180.5, so it ran 44.5 px past the right side.
    const svg = drawn(group('a', 12, 12, 224, 375), label(180.5, 190.5, 200, 43));
    fitGroupsToLabels(svg);
    expect(box(svg, 'a')).toEqual([12, 12, 292.5, 375]);
    expect(title(svg, 'a')).toBe(`translate(${12 + 292.5 / 2 - 20}, 12)`);
  });

  test('a box that already holds its label, with room, is not changed', () => {
    const svg = drawn(group('a', 0, 0, 300, 300), label(150, 150, 100, 24));
    fitGroupsToLabels(svg);
    expect(box(svg, 'a')).toEqual([0, 0, 300, 300]);
    expect(title(svg, 'a')).toBe('translate(130, 0)');
  });

  test('a label whose center lies outside every group changes no box', () => {
    const svg = drawn(group('a', 0, 0, 100, 100), label(150, 50, 120, 24));
    fitGroupsToLabels(svg);
    expect(box(svg, 'a')).toEqual([0, 0, 100, 100]);
  });

  test('a group inside another grows first, and the outer one holds it as it grew', () => {
    const svg = drawn(group('outer', 0, 0, 300, 300) + group('inner', 24, 40, 200, 200), label(200, 140, 120, 24));
    fitGroupsToLabels(svg);
    // Label 140..260 wide: the inner box reaches 284, the outer box 308.
    expect(box(svg, 'inner')).toEqual([24, 40, 260, 200]);
    expect(box(svg, 'outer')).toEqual([0, 0, 308, 300]);
  });

  test('a box that grows past the drawing\'s frame widens the frame, with Mermaid\'s 8 px', () => {
    const svg = drawn(group('a', 8, 8, 200, 200), label(190, 100, 120, 24), '0 0 216 216');
    fitGroupsToLabels(svg);
    expect(box(svg, 'a')).toEqual([8, 8, 266, 200]);
    expect(svg.getAttribute('viewBox')).toBe('0 0 282 216');
  });

  test('a drawing with no groups is left as it is', () => {
    const svg = drawn('', label(50, 50, 300, 24), '0 0 100 100');
    fitGroupsToLabels(svg);
    expect(svg.getAttribute('viewBox')).toBe('0 0 100 100');
  });
});
