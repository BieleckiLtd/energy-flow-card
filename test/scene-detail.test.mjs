// The 3D scene's detail levels: High draws as it always did, and what the cheaper drawing order relies on holds.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DETAILS, ghostBoxes, linesSpan, occluders } from "../src/scene/scene.js";
import { GHOSTS } from "../src/scene/shaders.js";
import { houseMesh, finishes } from "../src/scene/model.js";

test("High keeps the resolution, the mirror, the frame rates and the ghosts it had", () => {
  assert.deepEqual(DETAILS.high, { level: 0, density: 1, cap: 2.5, pixels: 2.2e6, mirror: 1, fps: [24, 15, 8], orbit: Infinity, ghosts: true });
  for (const [name, d] of Object.entries(DETAILS)) {
    assert.ok(d.density <= 1 && d.cap <= 2.5 && d.pixels <= 2.2e6, name);
    assert.ok(d.fps.every((f, i) => f <= DETAILS.high.fps[i]), name);
  }
  assert.equal(DETAILS.low.mirror, 0);  // Low draws no mirrored floor
});

// optics' ghost(), with p as the shader works it out from the pixel's centre.
function ghostLight(px, py, { size: [w, h], disc, skyShift }) {
  const across = 1.204 * w / h;
  const film = [px / w, (h - py) / w];  // py from the foot, as gl_FragCoord
  const p = [(film[0] - disc[0] - skyShift[0]) * across, film[1] * across - disc[1] - skyShift[1]];
  const axis = [(.5 - disc[0] - skyShift[0]) * across, .548 - disc[1] - skyShift[1]];
  return GHOSTS.some(([at, r]) => Math.hypot(p[0] - at * axis[0], p[1] - at * axis[1]) / r < 1);
}

test("every pixel a lens ghost lights lies in exactly one of the boxes drawn", () => {
  let seed = 1;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let n = 0; n < 24; n++) {
    const w = 150 + Math.round(random() * 250), h = 150 + Math.round(random() * 300);
    const values = { size: [w, h], disc: [random(), .1 + .5 * random()], skyShift: [(random() - .5) * .05, (random() - .5) * .03] };
    const drawn = new Uint8Array(w * h);
    for (const [bx, by, bw, bh] of ghostBoxes(values))
      for (let y = Math.max(0, by); y < Math.min(h, by + bh); y++)
        for (let x = Math.max(0, bx); x < Math.min(w, bx + bw); x++) drawn[y * w + x]++;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const inside = drawn[y * w + x];
      if (inside > 1) assert.fail(`overlap at ${x},${y}`);
      if (!inside && ghostLight(x + .5, y + .5, values)) assert.fail(`ghost outside its box at ${x},${y} (${JSON.stringify(values)})`);
    }
  }
});

// The power lines may be see-through, so they are drawn last, over the sky; nothing else may be drawn with them, and
// none of them may go down in the depth pass (what lies behind would not be drawn).
test("the power lines are one span of the house's indices, and none of them is an occluder", () => {
  const mesh = houseMesh(), lines = Object.keys(finishes).indexOf("solar");
  const material = (i) => mesh.vertices[mesh.indices[i] * 9 + 8];
  const [from, to] = linesSpan(mesh);
  assert.ok(from < to);
  for (let i = 0; i < mesh.indices.length; i += 3)
    assert.equal(material(i) >= lines, i >= from && i < to, `triangle ${i / 3}`);
  const near = occluders(mesh);
  assert.ok(near.length > 0);
  for (let i = 0; i < near.length; i += 3) assert.ok(mesh.vertices[near[i] * 9 + 8] < lines);
});
