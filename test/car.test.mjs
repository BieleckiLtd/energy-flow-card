import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { bayWallZ, cablePath, carZ, finishes, garageBay, houseMesh, layCable, trackDepth } from "../src/scene/model.js";
import { cars, tailLamp } from "../src/scene/cars.js";
import { LAMP_SPOTS } from "../src/scene/surfaces.js";
import { carSurface } from "../src/scene/paintwork.js";
import { cameraFrame, driveOut, uniforms } from "../src/scene/scene.js";
import { carValet } from "../src/scene/valet.js";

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

test("the scene parks the car the config asks for, a saloon by default", () => {
  assert.deepEqual(names.sort(), ["executive", "hatchback", "mpv", "sedan", "suv"]);
  for (const car of names) assert.equal(uniforms({ battery1: {}, battery2: {}, car }).car, car);
  assert.equal(uniforms({ battery1: {}, battery2: {} }).car, "sedan");
  const height = (mesh) => range(corners(mesh, ["pearl"]), 1)[1];
  assert.equal(height(houseMesh()), height(houseMesh({}, "sedan")));
  assert.ok(height(houseMesh({}, "mpv")) > height(houseMesh({}, "suv")) + .2, "the MPV has a high roof");
  assert.ok(height(houseMesh({}, "suv")) > height(houseMesh()) + .15, "the SUV stands taller");
});

test("the MPV has dished spokes on all four wheels at both levels of detail", () => {
  const { vertices, indices, wheels, flatEnd } = houseMesh({}, "mpv");
  const { rearAxle, frontAxle, wheelRadius } = cars.mpv;
  for (const span of [indices.subarray(wheels,flatEnd), indices.subarray(flatEnd)]) {
    const alloy = Array.from(new Set(span)).map(i => vertices.subarray(9*i,9*i+9)).filter(v => v[8] === materials.indexOf("alloy"));
    for (const x of [rearAxle,frontAxle]) for (const side of [-1,1]) {
      const spokes = alloy.filter(v => side*(v[2]-carZ) > 0 && Math.abs(v[0]-x) < wheelRadius && v[6] > .07 && v[6] < .25);
      const depths = spokes.map(v => side*(v[2]-carZ));
      assert.ok(depths.length && Math.max(...depths)-Math.min(...depths) > .04);
    }
  }
});


test("the MPV brake glow follows the bar and both upright ends within the lamp budget", () => {
  const spots = tailLamp("mpv");
  assert.ok(spots.length <= LAMP_SPOTS);
  assert.ok(spots.some(([, y, z]) => y > 1.2 && Math.abs(z) < .1));
  for (const side of [-1, 1]) {
    const heights = spots.filter(([, , z]) => z * side > .90).map(([, y]) => y).sort((a, b) => a - b);
    assert.ok(heights[0] < .75 && heights.at(-1) > 1.2);
    assert.ok(heights.every((h, i) => i === 0 || h - heights[i - 1] < .16), "no break in the glow");
  }
});

test("the paint is metallic unless it is solid or satin", () => {
  const lacquer = (carFinish) => uniforms({ battery1: {}, battery2: {}, carFinish }).lacquer;
  assert.deepEqual(["metallic", "satin", "solid"].map(lacquer), [0, 1, 2]);
  assert.deepEqual([undefined, "gloss", "chrome"].map(lacquer), [0, 0, 0]);  // (gloss: metallic's old name)
});

// The swap: another car chosen, step by step at 60 frames a second. Each step's state is kept.
const place = { open: true, ready: true, cable: true, away: 9 };
const lookOf = (car, paint = "red") => ({ car, paint });
function swap(valet, seconds, each = () => {}, where = place) {
  const film = [];
  for (let i = 0; i < seconds * 60 && valet.busy; i++) {
    each(i / 60);
    valet.drive(1 / 60, where);
    const [x, lean] = valet.ride, [brake, reverse] = valet.lamps, before = film.at(-1);
    film.push({ t: i / 60, car: valet.look.car, x, lean, brake, reverse, plug: valet.plug, v: before && before.car === valet.look.car ? (x - before.x) * 60 : 0 });
  }
  return film;
}

test("another car: the one there is unplugged, reverses out and leaves, and only then does the new one drive in and get plugged in", () => {
  const valet = carValet(lookOf("sedan"), () => .38);
  assert.equal(valet.want(lookOf("suv")), true);
  const film = swap(valet, 40);
  assert.equal(valet.busy, false, "it comes to an end");
  assert.ok(film.length / 60 < 11, `${film.length / 60} s`);
  const out = film.filter((f) => f.car === "sedan"), back = film.filter((f) => f.car === "suv");
  assert.ok(film.findIndex((f) => f.car === "suv") === out.length, "one after the other");
  assert.ok(out.every((f) => f.x === 0 || f.plug === 0), "it does not move with the cable in");
  assert.ok(back.every((f) => f.plug === 0 || Math.abs(f.x) < .03), "nor is the new one plugged in before it stands");
  assert.ok(out.at(-1).x < -8, "out of the picture");
  assert.ok(out.every((f, i) => !i || f.x <= out[i - 1].x + 1e-9), "backwards all the way");
  assert.ok(back.every((f, i) => !i || f.x >= back[i - 1].x - .03), "and the new one forwards");
  assert.deepEqual(valet.ride.slice(0, 2), [0, 0]);
  assert.deepEqual([valet.plug, valet.look.car, ...valet.lamps], [1, "suv", 0, 0]);
});

test("the brake lamps burn as it slows, the reverse lamps as it backs out, and neither in a parked car", () => {
  const valet = carValet(lookOf("suv"), () => .39);
  assert.deepEqual(valet.lamps, [0, 0]);
  valet.want(lookOf("sedan"));
  const film = swap(valet, 40);
  for (const [i, f] of film.entries()) {
    const slowing = [1, 2, 3, 4, 5, 6].every((k) => film[i - k] && Math.abs(film[i - k].v) - Math.abs(film[i - k + 1].v) > .02 && film[i - k].car === f.car);
    if (slowing) assert.ok(f.brake > .8, `slowing at ${f.t}: ${f.brake}`);
    if (f.v < -.3 && f.x > -8) assert.ok(f.reverse > .9, `backwards at ${f.t}`);
    if (f.v > .3 && f.car === "sedan") assert.ok(f.reverse < .05, `forwards at ${f.t}`);
  }
});

test("it backs out in one go: once it moves it neither stops nor slows until it is gone", () => {
  const valet = carValet(lookOf("suv"), () => .39);
  valet.want(lookOf("sedan"));
  const film = swap(valet, 40), out = film.filter((f) => f.car === "suv" && f.x < 0);
  assert.ok(film.find((f) => f.brake > .9 && f.x === 0), "with its foot on the brake until then");
  assert.ok(out.length > 60 && out.every((f, i) => !i || f.v <= out[i - 1].v + 1e-6));
});

test("the body leans on its springs: nose down as it brakes going in and as it pulls away backwards, level when parked", () => {
  const valet = carValet(lookOf("suv"), () => .39);
  valet.want(lookOf("sedan"));
  const film = swap(valet, 40), leans = film.map((f) => f.lean), degrees = (r) => r * 180 / Math.PI;
  const going = film.filter((f) => f.car === "sedan"), backing = film.filter((f) => f.car === "suv");
  assert.ok(degrees(Math.min(...going.map((f) => f.lean))) < -1, "nose down");
  assert.ok(degrees(Math.min(...backing.map((f) => f.lean))) < -.6, "nose down as it pulls away backwards");
  assert.ok(leans.every((l) => Math.abs(degrees(l)) < 3), "and never like a boat");
  assert.ok(leans.every((l, i) => !i || film[i].car !== film[i - 1].car || Math.abs(degrees(l - leans[i - 1])) < .5), "without a jerk");
});

test("a change of mind on the way brings the same car back in; a new paint alone never sets it off", () => {
  const valet = carValet(lookOf("sedan"), () => .38);
  assert.equal(valet.want(lookOf("sedan", "blue")), false);
  assert.equal(valet.look.paint, "blue");
  valet.want(lookOf("suv", "blue"));
  let far = 0;
  const film = swap(valet, 40, (t) => {
    far = Math.min(far, valet.ride[0]);
    if (valet.ride[0] < -3 && valet.look.car === "sedan") valet.want(lookOf("sedan", "blue"));
  });
  assert.ok(film.every((f) => f.car === "sedan"));
  assert.ok(far < -3 && far > -6, `it brakes on the drive: ${far}`);
  assert.deepEqual([valet.busy, valet.plug, valet.ride[0]], [false, 1, 0]);
  assert.ok(film.every((f, i) => !i || Math.abs(f.v - film[i - 1].v) < .1), "no jump in its speed");
});

test("a shut garage is waited for, and with no wall charger there is no cable to wait for", () => {
  const valet = carValet(lookOf("sedan"), () => .38);
  valet.want(lookOf("suv"));
  const shut = swap(valet, 3, undefined, { ...place, open: false });
  assert.ok(shut.every((f) => f.x === 0 && f.plug === 1 && f.brake === 0));
  const start = (cable) => { const v = carValet(lookOf("sedan"), () => .38); v.want(lookOf("suv")); return swap(v, 40, undefined, { ...place, cable }).find((f) => f.x < 0).t; };
  assert.ok(start(false) < start(true) - .8);
});

test("the new car sets off for the garage once it can be drawn", () => {
  const valet = carValet(lookOf("sedan"), () => .38);
  valet.want(lookOf("suv"));
  const film = swap(valet, 30, undefined, { ...place, ready: false });
  assert.ok(film.at(-1).x === -9 || film.at(-1).x < -9, "the old one is gone");
  assert.equal(valet.busy, true);
  assert.deepEqual(valet.lamps, [0, 0]);
  swap(valet, 20);
  assert.deepEqual([valet.busy, valet.look.car], [false, "suv"]);
});

test("chosen where nothing can be seen, the new car is simply there", () => {
  const valet = carValet(lookOf("sedan"), () => .38);
  valet.want(lookOf("suv"));
  valet.settle();
  assert.deepEqual([valet.busy, valet.look.car, valet.plug, ...valet.ride.slice(0, 2), ...valet.lamps], [false, "suv", 1, 0, 0, 0, 0]);
});

test("a car has left the picture only when none of it is in the frame", () => {
  for (const size of [[1440, 900], [390, 760], [760, 390]]) {
    const values = uniforms({ battery1: {}, battery2: {} });
    cameraFrame(values, { elevation: 16.26 }, size, 0, 0, 1);
    for (const car of names) {
      const out = driveOut(values, car);
      assert.ok(out > 5 && out < 32, `${car} in ${size}: ${out}`);
    }
  }
});

test("the executive saloon has nothing behind its glass, and five pairs of blades on every wheel", () => {
  const code = carSurface("executive"), before = code.slice(0, code.indexOf("vec3 seatHide"));
  assert.ok(before.includes("#define DARK_GLASS") && before.trimEnd().endsWith("#ifndef DARK_GLASS"), "the cabin is left out");
  assert.ok(!carSurface("sedan").includes("#define DARK_GLASS") && !carSurface("sedan").includes("#define OWN_LAMP"));
  const { vertices, indices, wheels, flatEnd } = houseMesh({}, "executive"), { rearAxle, frontAxle, wheelRadius } = cars.executive;
  for (const span of [indices.subarray(wheels, flatEnd), indices.subarray(flatEnd)]) for (const axle of [rearAxle, frontAxle]) for (const side of [-1, 1]) {
    // the bright faces half way out, by the turn they stand at
    const turns = new Set();
    for (let i = 0; i < span.length; i += 3) {
      const at = [0, 1, 2].map((k) => vertices.subarray(span[i + k] * 9, span[i + k] * 9 + 9));
      if (at.some((v) => v[8] !== materials.indexOf("alloy") || Math.abs(v[0] - axle) > .4 || (v[2] - carZ) * side < 0)) continue;
      const [x, y] = [0, 1].map((k) => (at[0][k] + at[1][k] + at[2][k]) / 3 - [axle, wheelRadius][k]), out = Math.hypot(x, y);
      if (out < .12 || out > .245) continue;
      turns.add(Math.round((Math.atan2(y, x) / (2 * Math.PI) * 5 + 5) % 1 * 40));
      assert.ok(at[0][5] * side > .5, "facing out");
    }
    assert.ok(turns.size > 1 && turns.size < 24, `${turns.size}`);
  }
  // the glow of its lamps keeps to the corners: the band between them is dark
  const spots = tailLamp("executive");
  assert.ok(spots.length <= 24 && spots.every(([, y, out]) => Math.abs(out) > .4 && y > .93 && y < 1.07));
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
    assert.ok((car === "hatchback" ? nose - tail > 3.9 && nose - tail < 4.1 : nose - tail > 4.4) && nose < 6.5, `length ${nose - tail}`);
    assert.ok(low > .1 && high > 1.3 && high < garageBay.height - .3, `height ${low} to ${high}`);
    assert.ok(left > bayWallZ + .6 && right < garageBay.centre + garageBay.width / 2 - .1, `width ${left} to ${right}`);
    assert.ok(Math.abs(left + right - 2 * carZ) < 1e-3, "the same on both sides");
  });

  test(`the ${car}'s front lamps are on its nose, either side of the middle`, () => {
    const [x, y, out] = cars[car].beams, near = corners(mesh, ["pearl"]).filter((p) => Math.abs(p[1] - y) < .12 && Math.abs(Math.abs(p[2] - carZ) - out) < .12);
    assert.ok(near.length && Math.abs(Math.max(...near.map((p) => p[0])) - x) < .2, `${x} against ${Math.max(...near.map((p) => p[0]))}`);
  });

  test(`the ${car}'s faces look outwards and its charging plug sits on its flank`, () => {
    const { vertices, indices } = mesh, paint = materials.indexOf("pearl");
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => vertices.subarray(indices[i + k] * 9, indices[i + k] * 9 + 9));
      // (but the parts off the skin, and under the spoilers)
      if (a[8] !== paint || a[6] > 15 || car !== "sedan" && a[7] <= 1 && a[6] >= 8 && a[6] <= 9) continue;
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

  test(`the ${car}'s charging cable stays whole between the car and the wall box`, () => {
    const at = (plug) => cablePath(car, plug), [x, y, out] = cars[car].plug, rest = at(1);
    assert.deepEqual(rest.end.map((v) => +v.toFixed(3)), [x, y, carZ - out].map((v) => +v.toFixed(3)), "plugged in");
    for (let plug = 1; plug >= -1e-9; plug -= .05) {
      const { path, end } = at(Math.max(0, plug)), next = at(Math.max(0, plug - .05));
      assert.deepEqual(path[0], rest.path[0], "it hangs from the box");
      assert.deepEqual(path.at(-1), end, "and ends in the plug");
      assert.ok(path.every((p) => p[1] > .03 && p[2] > bayWallZ), "over the floor, off the wall");
      assert.ok(Math.hypot(...end.map((v, i) => next.end[i] - v)) < .25, "in one smooth way");
    }
    const { from, to } = mesh.cable;
    assert.deepEqual(layCable(mesh, car, 1), mesh.vertices.slice(from, to));
    const laid = layCable(mesh, car, .4);
    assert.equal(laid.length, to - from);
    for (let i = 0; i < laid.length; i += 9) assert.ok(Math.abs(Math.hypot(...laid.subarray(i + 3, i + 6)) - 1) < 1e-3);
  });

  test(`the ${car}'s shader is written out in full`, () => {
    const code = carSurface(car);
    assert.ok(code.startsWith("#version 300 es"));
    assert.ok(!/undefined|NaN|\[object/.test(code));
  });
}
