import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { bayWallZ, carZ, finishes, garageBay, houseMesh, trackDepth } from "../src/scene/model.js";
import { cars } from "../src/scene/cars.js";
import { carSurface } from "../src/scene/paintwork.js";
import { uniforms } from "../src/scene/scene.js";

const svg = readFileSync(new URL("../src/energy-flow.svg", import.meta.url), "utf8");

test("the built card carries its pictures inline (both cars, the festive window): its snapshots draw the svg as an image, which loads nothing", () => {
  const bundle = readFileSync(new URL("../dist/energy-flow-card.js", import.meta.url), "utf8");
  assert.equal(bundle.match(/href=\\"data:image\/webp;base64,/g)?.length, 5);
  assert.ok(!/href=\\"[\w-]+\.webp/.test(bundle));
});

test("each car has its picture and its shadow, and only the sedan shows before the card configures it", () => {
  for (const car of ["sedan", "suv"]) {
    const group = svg.match(new RegExp(`<g data-car="${car}"[^>]*>([\\s\\S]*?)</g>`));
    assert.ok(group, car);
    assert.equal(/display="none"/.test(group[0].split(">")[0]), car !== "sedan", car);
    for (const file of [`${car}.webp`, `${car}-shadow.webp`]) {
      assert.ok(group[1].includes(`href="${file}"`), file);
      assert.ok(existsSync(new URL(`../src/cars/${file}`, import.meta.url)), file);
    }
  }
});

test("the garage has no left jamb: the doorway runs off the card's left edge", () => {
  assert.ok(!svg.includes("ef-jamb-l"));
  assert.ok(!svg.includes('class="ef-open-jamb" d="M0 711'));
});

// The 3D scene's cars (src/scene/cars.js, their paint in paintwork.js): what each adds to the house, by finish.
const materials = Object.keys(finishes), names = Object.keys(cars);
const BODY = ["pearl", "cladding", "gloss", "skid"];
const corners = (mesh, names) => {
  const ids = names.map((name) => materials.indexOf(name)), points = [];
  for (let i = 0; i < mesh.vertices.length; i += 9)
    if (ids.includes(mesh.vertices[i + 8])) points.push([...mesh.vertices.subarray(i, i + 3)]);
  return points;
};
const range = (points, axis) => points.reduce(([low, high], p) => [Math.min(low, p[axis]), Math.max(high, p[axis])], [Infinity, -Infinity]);

test("the scene parks the car the config asks for, a saloon unless it is the SUV", () => {
  assert.deepEqual(names.sort(), ["sedan", "suv"]);
  assert.equal(uniforms({ battery1: {}, battery2: {} }).car, "sedan");
  assert.equal(uniforms({ battery1: {}, battery2: {}, car: "suv" }).car, "suv");
  const height = (mesh) => range(corners(mesh, ["pearl"]), 1)[1];
  assert.equal(height(houseMesh()), height(houseMesh({}, "sedan")));
  assert.ok(height(houseMesh({}, "suv")) > height(houseMesh()) + .15, "the SUV stands taller");
});

test("the paint is glossy unless it is satin", () => {
  assert.equal(uniforms({ battery1: {}, battery2: {} }).satin, 0);
  assert.equal(uniforms({ battery1: {}, battery2: {}, carSatin: true }).satin, 1);
});

test("the car's paint is the scene's own unless one is chosen", () => {
  const at = 3 * materials.indexOf("pearl"), paint = (state) => uniforms({ battery1: {}, battery2: {}, ...state }).colours.slice(at, at + 3);
  assert.deepEqual(paint({ carPaint: [.5, .25, .125] }), [.5, .25, .125]);
  assert.deepEqual(paint({ carPaint: null }), paint({}));
  assert.notDeepEqual(paint({}), [.5, .25, .125]);
  const others = (state) => uniforms({ battery1: {}, battery2: {}, ...state }).colours.toSpliced(at, 3);
  assert.deepEqual(others({ carPaint: [.5, .25, .125] }), others({}), "and nothing else turns that colour");
});

for (const car of names) {
  const mesh = houseMesh({}, car);

  test(`the ${car}'s mesh is sound: whole numbers, unit normals, within 16-bit indices`, () => {
    const { vertices, indices, interior, paint, wheels, flatEnd } = mesh, count = vertices.length / 9;
    assert.ok(vertices.every(Number.isFinite));
    assert.ok(count < 65536 && indices.every((i) => i < count));
    assert.ok(interior < paint && paint < wheels && wheels < flatEnd && flatEnd < indices.length);
    for (let i = 0; i < vertices.length; i += 9)
      assert.ok(Math.abs(Math.hypot(...vertices.subarray(i + 3, i + 6)) - 1) < 1e-3, `vertex ${i / 9}`);
  });

  test(`the ${car} fits the garage: clear of the shutter, the walls, the floor and the lintel`, () => {
    const points = corners(mesh, BODY), [tail, nose] = range(points, 0), [low, high] = range(points, 1), [left, right] = range(points, 2);
    assert.ok(tail > trackDepth + .03, `tail ${tail}`);
    assert.ok(nose - tail > 4.4 && nose < 6.5, `length ${nose - tail}`);
    assert.ok(low > .1 && high > 1.3 && high < garageBay.height - .3, `height ${low} to ${high}`);
    assert.ok(left > bayWallZ + .6 && right < garageBay.centre + garageBay.width / 2 - .1, `width ${left} to ${right}`);
    assert.ok(Math.abs(left + right - 2 * carZ) < 1e-3, "the same on both sides");
  });

  test(`the ${car}'s faces look outwards and its charging plug sits on its flank`, () => {
    const { vertices, indices } = mesh, paint = materials.indexOf("pearl");
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => vertices.subarray(indices[i + k] * 9, indices[i + k] * 9 + 9));
      // (but the parts off the skin, and under the SUV's spoiler)
      if (a[8] !== paint || a[6] > 15 || car === "suv" && a[7] <= 1 && a[6] >= 8 && a[6] <= 9) continue;
      const u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (Math.hypot(...n) < 1e-7) continue;
      const middle = [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3 - [2.5, .8, carZ][k]);
      // from its middle outwards, but for the slight hollows (under the tail's lamp, over the bumper, along the shoulder)
      assert.ok(n[0] * middle[0] + n[1] * middle[1] + n[2] * middle[2] > -.25 * Math.hypot(...n), `triangle ${i / 3}`);
    }
    const [x, y, out] = cars[car].plug;
    const near = corners(mesh, ["pearl"]).filter((p) => p[2] < carZ && Math.hypot(p[0] - x, p[1] - y) < .08);
    assert.ok(near.length && near.every((p) => Math.abs(carZ - p[2] - out) < .05), "the paint under the plug");
  });

  test(`the ${car}'s wheels stand on the floor inside its arches`, () => {
    const { rearAxle, frontAxle, wheelRadius, archRadius } = cars[car], tyres = corners(mesh, ["rubber"]).filter((p) => Math.abs(p[2] - carZ) < 1.1 && p[1] < 1);
    assert.ok(archRadius > wheelRadius + .02);
    assert.ok(Math.abs(range(tyres, 1)[0]) < .01, `lowest ${range(tyres, 1)[0]}`);
    for (const axle of [rearAxle, frontAxle]) assert.ok(tyres.some((p) => Math.abs(p[0] - axle) < .05 && Math.abs(p[1] - 2 * wheelRadius) < .01), `a tyre's top over ${axle}`);
  });

  test(`the ${car}'s shader is written out in full`, () => {
    const code = carSurface(car);
    assert.ok(code.startsWith("#version 300 es"));
    assert.ok(!/undefined|NaN|\[object/.test(code));
  });
}
