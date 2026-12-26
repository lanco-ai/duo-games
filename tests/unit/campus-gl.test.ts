import { describe, it, expect } from "vitest";
import { Builder, mat, project } from "../../web/src/games/arena/gl";

/** Every triangle's normal should point away from the shape's centre. */
function outward(b: Builder, c: number[]) {
  for (let i = 0; i < b.v.length; i += 27) {
    const cx = (b.v[i] + b.v[i + 9] + b.v[i + 18]) / 3,
      cy = (b.v[i + 1] + b.v[i + 10] + b.v[i + 19]) / 3,
      cz = (b.v[i + 2] + b.v[i + 11] + b.v[i + 20]) / 3;
    const dot = (cx - c[0]) * b.v[i + 3] + (cy - c[1]) * b.v[i + 4] + (cz - c[2]) * b.v[i + 5];
    expect(dot, `triangle ${i / 27}`).toBeGreaterThan(0);
  }
}

describe("low-poly renderer maths", () => {
  it("boxes, cones, cylinders and gems face outward, and flats face up", () => {
    let b = new Builder();
    b.box(3, 1, -2, 4, 6, 2, 0xffffff);
    outward(b, [3, 4, -2]);
    b = new Builder();
    b.cone(0, 0, 0, 3, 5, 0xffffff, 6);
    outward(b, [0, 1.2, 0]);
    b = new Builder();
    b.cone(0, 0, 0, 3, 5, 0xffffff, 8, 3);
    outward(b, [0, 2.5, 0]);
    b = new Builder();
    b.gem(1, 5, 1, 2, 0xffffff);
    outward(b, [1, 5, 1]);
    b = new Builder();
    b.flat(0, 0, 0, 10, 10, 0xffffff);
    expect(b.v[4]).toBe(1);
  });
  it("a point in front of the camera lands in the middle of the screen", () => {
    const vp = mat.mul(mat.perspective(1, 1.5, 0.5, 500), mat.lookAt([0, 10, 20], [0, 0, 0]));
    const c = project(vp, 0, 0, 0, 300, 200)!;
    expect(c.x).toBeCloseTo(150);
    expect(c.y).toBeCloseTo(100);
    const right = project(vp, 5, 0, 0, 300, 200)!;
    expect(right.x).toBeGreaterThan(150);
    expect(project(vp, 0, 10, 60, 300, 200)).toBeNull(); // behind
    // place() turns a point at +z toward +x for a quarter turn
    const m = mat.place(0, 0, 0, Math.PI / 2);
    expect(m[8] * 1).toBeCloseTo(1);
  });
});
