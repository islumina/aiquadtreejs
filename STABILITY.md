# aiquadtreejs Stability

## What 1.0 covers

From 1.0.0, every surface marked Stable below, and the behaviour this file documents for it, follows semantic versioning: removing or changing it incompatibly needs a new major version. Nothing in this package is experimental. The known behaviours marked "Kept as the 1.0 behaviour" in the repository's `REVIEW.md` are included. Where one of them differs from a general rule below, `REVIEW.md` describes the exception.

## Stable Surface

| Surface | Status | Notes |
| --- | --- | --- |
| `createQuadtree()` | Stable | Root factory. |
| `AABB`, `QuadtreeOptions`, `Quadtree<T>` | Stable | Public types. |
| `insert`, `retrieve`, `retrieveInto`, `clear`, `dispose` | Stable | Main methods. |
| `disposed` (read-only getter) | Stable | `true` once `dispose()` has been called. |
| Error classes | Stable | `QuadtreeError`, `QuadtreeDisposedError`. |

## Behavioral Contract

- Bounds use right-open coordinates.
- `createQuadtree()` validates before the tree exists, in this order: the options argument is an object, `bounds` is an object, the four `bounds` fields are finite (each read once), `width > 0`, `height > 0`, `maxObjects` is a positive integer, `maxLevels` is a positive integer.
- Nodes store their min/max edges. The root's exclusive edges are `x + width` and `y + height`, computed once; each child takes its parent's exact edges and midpoint, so no edge is ever re-derived from a width.
- Inserted object references are not cloned. They are re-read whenever their node subdivides, so an object moved before the next `clear()` is routed by its new coordinates.
- Retrieval is broadphase and deduplicated, and it is complete: every inserted object that shares a point with the query region inside `bounds` is returned. On each axis a zero extent is the point `{x}` and a positive extent is the right-open span `[x, x + width)`. Brute-force property tests pin this.
- `retrieve()` and `retrieveInto()` read each region field once and walk with the validated values.
- `retrieveInto()` checks that `target` is an array, validates the region and collects candidates before clearing the target and pushing the results. It preserves the target's identity.
- `clear()` drains node contents and scratch references.
- `dispose()` is idempotent and permanent. After it, every other method throws `QuadtreeDisposedError` before validating its arguments.
- Misuse errors are `QuadtreeError`; every message starts with `aiquadtreejs: `, and `error.name` equals the class name.
- A query region's getters run before traversal. A `retrieveInto()` target can also run user code when its length is set or its `push()` method is called. A nested query on the same tree uses its own candidates. Getters on inserted objects are re-read during `insert()` and later subdivisions and must not call back into the same tree. Separate trees are independent.

## Zero-Size Point Boundary Semantics

Zero-size points (width = 0, height = 0) follow right-open `[x, x+width)` semantics on the root boundary: a point exactly on the minimum `x/y` edge is **inclusive** and will be inserted and retrieved correctly. A point at the exclusive maximum edge (`bounds.x + bounds.width`, `bounds.y + bounds.height`) is outside the root and is ignored. This was a known bug in versions before 0.5.8; it is fixed and covered by tests as of 0.5.8.

## Out of Scope

Precise collision checks, physics integration, spatial hashing, and 3D octrees are outside the current package.
