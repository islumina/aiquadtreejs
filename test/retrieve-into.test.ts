import { expect, it } from "vitest";

import { type AABB, createQuadtree, QuadtreeError } from "../src/index.js";

const bounds = { x: 0, y: 0, width: 8, height: 8 };
const left = { x: 1, y: 1, width: 0, height: 0 };
const right = { x: 6, y: 6, width: 0, height: 0 };

function twoPointTree() {
  const tree = createQuadtree({ bounds, maxObjects: 1 });
  tree.insert(left);
  tree.insert(right);
  return tree;
}

it("preserves outer candidates when target.push queries the same tree", () => {
  const tree = twoPointTree();
  const expected = tree.retrieve(bounds);
  class QueryBuffer extends Array<AABB> {
    override push(item: AABB): number {
      if (this.length === 0) expect(tree.retrieve(right)).toEqual([right]);
      return super.push(item);
    }
  }

  const target = new QueryBuffer();
  expect(tree.retrieveInto(bounds, target)).toBe(target);
  expect([...target]).toEqual(expected);
});

it("preserves outer candidates when clearing the target starts a nested retrieveInto", () => {
  const tree = twoPointTree();
  const expected = tree.retrieve(bounds);
  const nested: AABB[] = [];
  const target = new Proxy<AABB[]>([left], {
    set(array, key, value) {
      if (key === "length" && value === 0) tree.retrieveInto(left, nested);
      return Reflect.set(array, key, value);
    },
  });

  expect(tree.retrieveInto(bounds, target)).toBe(target);
  expect(nested).toEqual([left]);
  expect(target).toEqual(expected);
});

it.each(["clear", "dispose"] as const)("stops writing pending candidates after %s", (method) => {
  const tree = twoPointTree();
  const [first] = tree.retrieve(bounds);
  class ResetBuffer extends Array<AABB> {
    override push(item: AABB): number {
      tree[method]();
      return super.push(item);
    }
  }
  const nested = new ResetBuffer();
  class OuterBuffer extends Array<AABB> {
    override push(item: AABB): number {
      tree.retrieveInto(bounds, nested);
      return super.push(item);
    }
  }
  const target = new OuterBuffer();
  tree.retrieveInto(bounds, target);
  expect([...nested]).toEqual([first]);
  expect([...target]).toEqual([first]);
});

it("validates the region before clearing a pre-filled target", () => {
  const tree = twoPointTree();
  const target = [left];
  const query = () => tree.retrieveInto({ ...bounds, width: -1 }, target);
  expect(query).toThrow(QuadtreeError);
  expect(query).toThrow(/^aiquadtreejs: retrieve region width must be >= 0$/);
  expect(target).toEqual([left]);
});
