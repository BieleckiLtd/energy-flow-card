// The 3D scene's detail levels: High draws as it always did, and what the cheaper drawing order relies on holds.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DETAILS, ghostBoxes, layBlooms, linesSpan, occluders, orient, pace, uniforms } from "../src/scene/scene.js";
import { GHOSTS } from "../src/scene/shaders.js";
import { firBase, firMesh, FIR_SPAN, FIR_STRIDE, houseMesh, finishes, meterBox, packFir } from "../src/scene/model.js";
import { firFragment, surface } from "../src/scene/surfaces.js";

test("High draws at the screen's own resolution up to 5 megapixels, with the mirror and the ghosts, at up to 60 frames a second", () => {
  assert.deepEqual(DETAILS.high, { level: 0, density: 1, cap: 2.5, pixels: 5e6, mirror: 1, fps: [60, 15, 8], still: 15, orbit: Infinity, ghosts: true, tilt: true });
  for (const [name, d] of Object.entries(DETAILS)) {
    assert.ok(d.density <= 1 && d.cap <= 2.5 && d.pixels <= DETAILS.high.pixels, name);
    assert.ok(d.fps.every((f, i) => f <= DETAILS.high.fps[i]), name);
  }
  assert.equal(DETAILS.low.mirror, 0);  // Low draws no mirrored floor
  assert.deepEqual(Object.keys(DETAILS).filter((name) => DETAILS[name].flatFir), ["low"]);
});

test("the glow round each pulse's head is laid out in the same buffer frame after frame", () => {
  const mesh = houseMesh({ solar: 141, home: 160, pack1: 139, pack2: 33.5, grid: 463, ev: 132 });
  const values = { pulseBeat: [0, 170], eye: [-.68, .28, .68], right: [.707, 0, .707], up: [.198, .96, -.198],
    homePulse: 1, flow: [1, 1, -1, 1], houseY: [0, 0, 0, 0], lift: [0, 0, 0] };
  const out = { data: new Float32Array(1), length: 0 };
  for (let beat = 0; beat < 170; beat += 5) layBlooms({ ...values, pulseBeat: [beat, 170] }, mesh.glowSpans, out);
  const { data } = out;  // as large as it needs to be by now
  let most = 0;
  for (let beat = 0; beat < 170; beat += 5) {
    layBlooms({ ...values, pulseBeat: [beat, 170] }, mesh.glowSpans, out);
    assert.equal(out.data, data);
    assert.equal(out.length % 1080, 0);  // 18 quads of 6 corners, 10 numbers each
    assert.ok(data.subarray(0, out.length).every(Number.isFinite));
    most = Math.max(most, out.length);
  }
  assert.ok(most > 1080);
  layBlooms({ ...values, flow: [0, 0, 0, 0], homePulse: 0 }, mesh.glowSpans, out);
  assert.equal(out.length, 0);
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

test("every 3D power line measures its picture route from the edge of the box", () => {
  const routes = { solar: 141, home: 160, pack1: 139, pack2: 33.5, grid: 463, ev: 132 };
  const { vertices } = houseMesh(routes);
  const range = name => {
    const id = Object.keys(finishes).indexOf(name), u = [];
    for (let i=0; i<vertices.length; i+=9) if (vertices[i+8] === id) u.push(vertices[i+6]);
    return [Math.min(...u), Math.max(...u)];
  };
  assert.deepEqual(range("solar"), [0, routes.solar]);
  // The solar elbow must finish on the lid, clear of the chamfer at the front.
  const solar = Object.keys(finishes).indexOf("solar");
  const lid = meterBox.y+meterBox.halfHeight;
  for (let i=0; i<vertices.length; i+=9) if (vertices[i+8] === solar) {
    assert.ok(vertices[i+1] >= lid - 1e-6);
    if (vertices[i+6] === 0) {
      assert.ok(Math.abs(vertices[i+1] - lid) < 1e-6);
      assert.ok(vertices[i+2] < .11 - .009);
    }
  }
  assert.equal(range("grid")[1], routes.grid);
  assert.equal(range("home")[1], routes.home);
  assert.equal(range("evFeed")[0], 0);
  assert.equal(range("evCable")[1], routes.ev);
});

test("both battery pulse heads cross the box edge together and stay aligned in either direction", () => {
  const { vertices } = houseMesh({pack1: 139, pack2: 33.5});
  const names = Object.keys(finishes);
  // Sample the shader's interpolated U at equal distances left of the box.
  const at = (name, distance) => {
    const points = new Map();
    for (let i=0; i<vertices.length; i+=9) {
      if (names[vertices[i+8]] === name) points.set(vertices[i], vertices[i+6]);
    }
    const [[x0,u0],[x1,u1]] = points;
    return u0 + (u1-u0)*(3.08-.162-distance-x0)/(x1-x0);
  };
  assert.ok(Math.abs(at("pack1", 0)) < .001);
  for (const distance of [0, .1, .2, .3]) {
    assert.ok(Math.abs(at("pack1", distance)-at("pack2", distance)) < .001);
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

// Between whole frames only what moves fast is drawn again (scene.js, render).
test("the still part is drawn whole at a rate that divides each detail's own", () => {
  for (const [name, d] of Object.entries(DETAILS)) {
    assert.ok(d.still < d.fps[0], name);
    assert.equal(d.fps[0] % d.still, 0, name);
  }
});

test("snow that the card's own layer draws does not hold the scene at the full rate", () => {
  const idle = { solar: 0, grid: 0, home: 0, battery1: { power: 0 }, battery2: { power: 0 }, weather: "snow" };
  assert.deepEqual(pace(uniforms({ ...idle, snowfall: 0 }), "high"), { moving: true, fps: DETAILS.high.fps[1] });
  assert.deepEqual(pace(uniforms({ ...idle, snowfall: 1 }), "high"), { moving: true, fps: DETAILS.high.fps[0] });
  assert.equal(pace(uniforms({ ...idle, snowfall: 0, grid: 500 }), "high").fps, DETAILS.high.fps[0]);
});

test("the fir keeps its shape as it is packed, every triangle once and the nearest first", () => {
  const mesh = firMesh(), eye = [-.68, .28, .68], data = new DataView(packFir(mesh, eye));
  const count = mesh.length / 27;
  assert.equal(data.byteLength, count * 3 * FIR_STRIDE);
  const key = (v) => v.map((x) => Math.round(x * 200)).join();  // half centimetres
  const nearness = (get) => [0, 1, 2].reduce((s, k) => s + get(k).reduce((d, x, i) => d + x * eye[i], 0), 0);
  let last = Infinity;
  const packed = [];
  for (let t = 0; t < count; t++) {
    const get = (k) => [0, 1, 2].map((i) => data.getInt16((t * 3 + k) * FIR_STRIDE + i * 2, true) / 32767 * FIR_SPAN + firBase[i]);
    const near = nearness(get);
    assert.ok(near < last + 1e-3, `triangle ${t}`);
    last = near;
    packed.push(near);
  }
  const whole = Array.from({ length: count }, (_, t) => nearness((k) => [...mesh.subarray(t * 27 + k * 9, t * 27 + k * 9 + 3)])).sort((a, b) => b - a);
  assert.ok(whole.every((v, i) => Math.abs(v - packed[i]) < 1e-3));
  // the trunk's reach (-1), and a blade's tip
  const trunk = [], tips = [];
  for (let v = 0; v < count * 3; v++) {
    trunk.push(data.getInt16(v * FIR_STRIDE + 6, true) === -32767);
    tips.push(data.getInt32(v * FIR_STRIDE + 8, true) >> 30 & 3);
  }
  assert.equal(trunk.filter(Boolean).length, 30);
  assert.ok(tips.every((t) => t === 0 || t === 1));
  assert.equal(tips.filter(Boolean).length, count - 10);
});

test("the floor's reflection has a coarse fir the size of the real one", () => {
  const box = (mesh) => [0, 1, 2].flatMap((k) => { let lo = Infinity, hi = -Infinity; for (let i = k; i < mesh.length; i += 9) { lo = Math.min(lo, mesh[i]); hi = Math.max(hi, mesh[i]); } return [lo, hi]; });
  const whole = firMesh(), coarse = firMesh(true);
  assert.ok(coarse.length * 4 < whole.length);
  const a = box(whole), b = box(coarse);
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < .06, `side ${i}: ${v} and ${b[i]}`));
});

// So the frames that copy the still part lay the house's depth under the lines and not the fir's.
test("the fir never stands before a power line from where the lines show", () => {
  const { vertices } = houseMesh(), first = Object.keys(finishes).indexOf("solar"), home = Object.keys(finishes).indexOf("home");
  const points = [];
  for (let i = 0; i < vertices.length; i += 9) {
    const id = vertices[i + 8], [x, y, z] = vertices.subarray(i, i + 3);
    if (id >= first) points.push(...(id === home ? [1.1, 1.6] : [0]).map((lane) => [x, y + lane, z]));  // houseRuns
  }
  const shows = (yaw, pitch) => Math.abs(yaw) < 30 && Math.abs(pitch) < 30;  // lineFade
  const margin = .3;  // the glow round a pulse
  for (let yaw = -30; yaw <= 30; yaw += 5) for (let pitch = -15; pitch <= 30; pitch += 5) {
    if (!shows(yaw, pitch)) continue;
    const v = {};
    orient(v, 45 + yaw, 16.26 + pitch);
    const at = (p, axis) => p[0] * axis[0] + p[1] * axis[1] + p[2] * axis[2];
    const foot = at(firBase, v.up), drum = .95 * Math.abs(v.eye[1]);  // the fir as an upright drum .95 m in radius
    for (const p of points) {
      const beside = Math.abs(at(p, v.right) - at(firBase, v.right)) > .95 + margin;
      const clear = at(p, v.up) < foot - drum - margin || at(p, v.up) > foot + 2.95 * v.up[1] + drum + margin;
      const before = at(p, v.eye) > at(firBase, v.eye) + 2.95 * v.eye[1] + .95;
      assert.ok(beside || clear || before, `${p} from ${yaw}, ${pitch}`);
    }
  }
});

test("nothing opaque is drawn by a shader that cuts parts off", () => {
  const branch = surface.split("#if LINES")[1].split("#else");
  assert.match(branch[0], /discard/);
  assert.doesNotMatch(branch[1], /discard/);
  assert.doesNotMatch(surface.split("#if LINES")[0], /discard/);
  assert.match(firFragment, /#if GROWING\n[^#]*discard;\n#endif/);
  assert.equal(firFragment.match(/discard/g).length, 1);
});
