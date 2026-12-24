import { expect, it } from "vitest";

import { type AABB, createQuadtree } from "../src/index.js";

it("redistributes in child order and returns spanning objects once in DFS order", () => {
  const bounds = { x: 0, y: 0, width: 8, height: 8 };
  const tree = createQuadtree<AABB>({ bounds, maxObjects: 1, maxLevels: 2 });
  const reads: number[] = [];
  const points = [0, 1, 2, 3].map((i) => ({
    get x() {
      reads.push(i);
      return (i % 2) * 4;
    },
    y: i < 2 ? 0 : 4,
    width: 0,
    height: 0,
  }));
  for (const point of points) tree.insert(point);
  reads.length = 0;
  // Each child now splits, reading its stored point twice on the x axis.
  tree.insert(bounds);
  expect(reads).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  const expected = [bounds, ...points.reverse()];
  expect(tree.retrieve(bounds)).toEqual(expected);
  expect(tree.retrieveInto(bounds, [])).toEqual(expected);
});
