import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ANCHORS, arcFor, beatTints, body, flowAnimator, frostLight, horizonCurve, houseRuns, newLook, orient, pace, project, RAIN_SLANT, skyPoint, SNOW_DRIFT, tapOutlines, windAim, windDrive, uniforms } from "../src/scene/scene.js";
import { windPush, windStorm } from "../src/gpu-layer.js";
import { shadowVertex } from "../src/scene/shaders.js";
import { finishes, firMesh, garageBay, houseMesh, panelHeight, shutterPose } from "../src/scene/model.js";
import { LEADS_3D, leadOver, leadPath, leadPlace } from "../src/view.js";

test("each battery stays at its input height, with EV pulses on the lower active run", () => {
  const check = (fed, heights, ev) => {
    const { houseY, evRun } = houseRuns(fed);
    assert.deepEqual(houseY.map(y => Math.round(y*1000)), heights);
    if (ev) assert.deepEqual(evRun, ev);
    else assert.equal(evRun[0], 0);
  };
  check({b2:true}, [0,0,1264,0]);
  check({b2:true,ev:true}, [0,0,1264,0], [2,1]);
  check({b1:true,ev:true}, [0,1414,0,0], [1,1]);
  check({ev:true}, [0,1414,0,0], [1,0]);
  check({b1:true,b2:true}, [0,1414,1264,0]);
  check({solar:true,b1:true,b2:true,grid:true}, [1564,1414,1264,1114]);
  check({solar:true,b1:true,b2:true,ev:true,grid:true}, [1564,1414,1264,1114], [2,1]);
  check({solar:true,b2:true,ev:true,grid:true}, [1414,0,1264,1114], [2,1]);
  check({solar:true,grid:true}, [1414,0,0,1264]);
  check({solar:true}, [1339,0,0,0]);
  check({grid:true}, [0,0,0,1339]);
});

test("a lone house run lies in line with the one battery that is charging", () => {
  const heights = (fed, storage) => houseRuns(fed,storage).houseY.map(y => Math.round(y*1000));
  assert.deepEqual(heights({grid:true},[0,-900]), [0,0,0,1264]);
  assert.deepEqual(heights({grid:true},[-900,0]), [0,0,0,1414]);
  assert.deepEqual(heights({solar:true},[0,-900]), [1264,0,0,0]);
  assert.deepEqual(heights({ev:true},[0,-900]), [0,1264,0,0]);
  assert.deepEqual(heights({},[0,-900]), [0,0,0,1264]);
  assert.deepEqual(heights({grid:true},[-900,-900]), [0,0,0,1339]);
  assert.deepEqual(heights({grid:true},[20,-20]), [0,0,0,1339]);
  assert.deepEqual(heights({solar:true,grid:true},[0,-900]), [1414,0,0,1264]);
  const { runs } = uniforms({weather:"clear",fed:{grid:true},battery1:{power:0},battery2:{power:-900}});
  assert.equal(Math.round(runs.houseY[3]*1000),1264);
});

test("with one battery on the wall a lone house run is in line with it, idle too", () => {
  const heights = (more) => uniforms({weather:"clear",battery1:{power:0},battery2:{power:0},...more}).runs.houseY;
  const lone = (more) => heights({pack2:false,...more});
  assert.equal(Math.round(lone({fed:{solar:true}})[0]*1000),1414);
  assert.equal(Math.round(lone({fed:{grid:true}})[3]*1000),1414);
  assert.equal(Math.round(lone({fed:{}})[3]*1000),1414);
  assert.equal(Math.round(lone({fed:{grid:true},battery1:{power:-900}})[3]*1000),1414);
  assert.equal(Math.round(heights({fed:{solar:true}})[0]*1000),1339,"between two idle ones");
});

test("runs fade in place, slide together and reverse through zero without restarting on polls", () => {
  const sample = flowAnimator();
  const v = {runs:houseRuns({b1:true,b2:true,grid:true}), power:[0,900,300],
    storage:[300,300], ev:0, evTint:[1,0,1], lineTints:[]};
  assert.equal(sample(v,0),false);
  const before = v.houseY.slice();
  v.runs = houseRuns({b1:true,grid:true});
  v.storage = [300,-300];
  assert.equal(sample(v,100),true);
  assert.equal(v.flow[2],-1);
  sample(v,310);
  assert.equal(v.houseAlpha[2],.5);
  assert.equal(v.houseY[2],before[2]);
  assert.ok(v.houseY[3]>before[3] && v.houseY[3]<before[2]);
  v.storage = [250,-400];
  sample(v,380);
  assert.equal(v.flow[2],0);
  assert.equal(sample(v,660),false);
  assert.equal(v.flow[2],1);
  assert.deepEqual(v.houseY,v.runs.houseY);
  v.storage = [250,0];
  sample(v,700);
  sample(v,900);
  const interrupted = v.flow[2];
  assert.ok(interrupted>0 && interrupted<1);
  v.storage = [250,300];
  sample(v,900);
  assert.equal(v.flow[2],interrupted);
  assert.equal(sample(v,901,true),false);
  assert.equal(v.flow[2],-1);
});

const svg = readFileSync(new URL("../src/energy-flow.svg", import.meta.url), "utf8");
const degrees = (lean) => Math.atan(Math.abs(lean)) * 180 / Math.PI;
const kmh = (n, from = 270) => ({ speed: n / 3.6, from });

test("the four garage panels stay joined and rigid through the turn onto the ceiling", () => {
  for (let step=0; step<=100; step++) {
    const pose = shutterPose(step/100);
    assert.equal(pose.length,16);
    for (let i=0; i<16; i+=4) {
      const [x,y,dx,dy] = pose.slice(i);
      assert.ok(Math.abs(Math.hypot(dx,dy)-1)<.00002);
      if (i<12) {
        assert.ok(Math.abs(x+panelHeight*dx-pose[i+4])<1e-8);
        assert.ok(Math.abs(y+panelHeight*dy-pose[i+5])<1e-8);
      }
      if (!step) assert.ok(dx===0 && Math.abs(y-i/4*panelHeight)<1e-8);
      if (step===100) assert.ok(dy===0 && y>garageBay.height);
    }
  }
});

test("the middle garage panels turn separately and the upper one levels off first", () => {
  const pose = shutterPose(.57);
  assert.equal(pose[2], 0);
  assert.ok(pose[6] > .5 && pose[7] > .5);
  assert.equal(pose[11], 0);
  assert.equal(pose[15], 0);
});

test("the garage lining and adjoining house clear the full doorway", () => {
  const { vertices, indices } = houseMesh();
  const { centre, width, height } = garageBay;
  const bounds = [[.01, 6.7], [.01, height], [centre-width/2, centre+width/2]];
  const names = Object.keys(finishes);
  for (let i=0; i<indices.length; i+=3) {
    const material = names[vertices[indices[i]*9+8]];
    if (material !== "lining" && material !== "wall") continue;
    const triangle = Array.from(indices.subarray(i,i+3), index => index*9);
    assert.ok(bounds.some(([low, high], axis) =>
      triangle.every(v => vertices[v+axis] <= low+.001) ||
      triangle.every(v => vertices[v+axis] >= high-.001)), material+" intrudes into the bay");
  }
});

test("pulses on the grid's and the batteries' lines take their sources' colours in turn, else the line's own", () => {
  const sources = { solar: [1,0,0], b1: [0,1,0], b2: [0,0,1], ev: [1,1,0], grid: [1,1,1] };
  const beats = (from) => { const t = beatTints(from,sources,"grid"); return Array.from({ length: 12 },(_,i) => t.slice(3*i,3*i+3)); };
  assert.ok(beats(["solar"]).every(c => c.join()==="1,0,0"));
  assert.deepEqual(beats(["solar","b1","b2"]).slice(0,4), [sources.solar,sources.b1,sources.b2,sources.solar]);
  assert.deepEqual(beats([]), beats(undefined));
  assert.ok(beats([]).every(c => c.join()==="1,1,1"));
  // battery 1, battery 2, the grid: battery 1 charged by solar, battery 2 by solar and the grid, nothing exported
  const tints = uniforms({ lineFrom: { b1: ["solar"], b2: ["solar","grid"], grid: [] } }).lineTints;
  const { lineTints: own, packPulse } = uniforms({});
  const at = (list, line, beat) => list.slice(3*(12*line+beat),3*(12*line+beat)+3);
  const gold = at(tints,0,0), white = at(own,2,0);
  assert.equal(tints.length,108);
  assert.ok(gold[0]>.9 && gold[2]<.5);
  assert.deepEqual([at(tints,0,1),at(tints,1,0),at(tints,1,1),at(tints,2,0)], [gold,gold,white,white]);
  assert.deepEqual([at(own,0,0),at(own,1,0)], [packPulse.slice(0,3),packPulse.slice(3)]);
});

// What the scene's uniforms say about a moment, as uniforms() in scene.js gives them: an overcast day, nothing flowing.
const moment = (patch) => ({ power: [0, 0, 0], storage: [0, 0], wet: 0, snow: 0, snowfall: 1, cover: 1, day: 1, twinkle: 0, ...patch });

test("the roof lights glimmer on an otherwise still night, except on Low", () => {
  const still = moment({ cover: 0, day: 0 });
  assert.equal(pace(still, "high").moving, false);
  const lit = { ...still, bulbs: 1 };
  assert.equal(pace(lit, "high").moving, true);
  assert.equal(pace(lit, "medium").moving, true);
  assert.equal(pace(lit, "low").moving, false);
});

test("on Low the scene's rain, snow and pulses still move, at a lower rate; clouds alone hold still there", () => {
  for (const [what, values] of [
    ["rain", moment({ wet: .52 })],
    ["drizzle", moment({ wet: .22 })],
    ["snow", moment({ snow: 1, cover: .97 })],
    ["pulses", moment({ power: [1200, 400, 0] })],
    ["a battery's pulses", moment({ storage: [-600, 0] })],
    ["charging the car", moment({ ev: 3700 })],
    ["the car powering the home", moment({ ev: -900 })],
  ]) {
    const low = pace(values, "low"), high = pace(values, "high");
    assert.ok(low.moving, `${what} moves on Low`);
    assert.ok(high.moving, `${what} moves on High`);
    assert.ok(low.fps > 0 && low.fps < high.fps, `${what}: a lower rate on Low (${low.fps} fps)`);
  }
  assert.equal(pace(moment({}), "low").moving, false, "only clouds: held still on Low");
  assert.equal(pace(moment({}), "high").moving, true, "clouds drift on High");
  assert.equal(pace(moment({}), "medium").moving, true, "and on Medium");
  // the card's own snow falls over the scene on Medium and High: the scene's has nothing to move for it
  assert.equal(pace(moment({ snow: 1, snowfall: 0 }), "low").moving, false);
});

test("the wind is read as the picture reads it", () => {
  assert.deepEqual(windAim(null), { push: 0, storm: 0 });
  assert.deepEqual(windAim(undefined), { push: 0, storm: 0 });
  for (const n of [0, 10, 20, 40, 60, 90]) for (const from of [90, 270]) {
    assert.deepEqual(windAim(kmh(n, from)), { push: windPush(kmh(n, from)), storm: windStorm(kmh(n, from)) });
  }
});

// The way the wind blows, as the scene eases to it: a wind's own, else still air's (rain to the left, snow to the right).
const drive = (wind, snow) => {
  const { push, storm } = windAim(wind);
  return windDrive({ push, storm, dir: Math.sign(push) || (snow ? 1 : -1) }, snow);
};

test("the wind leans the scene's rain, more as it grows, but even a gale's falls mostly down", () => {
  const calm = drive(null, false);
  assert.equal(calm.lean, -RAIN_SLANT, "still air: the rain leans to the left, as it always did");
  assert.equal(calm.carry, 0);
  let last = 0;
  for (const n of [20, 40, 60, 90]) {
    const { lean } = drive(kmh(n), false);
    assert.ok(lean > 0, `a westerly leans it to the right (${n} km/h)`);
    assert.ok(lean > last, `more in a stronger wind (${n} km/h)`);
    last = lean;
    assert.equal(drive(kmh(n, 90), false).lean, -lean, `an easterly leans it to the left as much (${n} km/h)`);
  }
  assert.ok(degrees(last) > 18 && degrees(last) < 25, `a gale's rain leans about 21° (${degrees(last).toFixed(1)}°)`);
});

test("the wind drives the scene's snow: a gale nearly three times as fast across as it falls, a blizzard nearly level", () => {
  const calm = drive(null, true);
  assert.deepEqual([calm.lean, calm.carry, calm.fall, calm.gale], [SNOW_DRIFT, 0, 1, 0], "still air: a light drift to the right");
  const across = (d) => d.lean + d.carry / d.fall;  // across for each unit down, all told
  let last = across(calm);
  for (const n of [20, 30, 40]) {
    const d = drive(kmh(n), true);
    assert.ok(across(d) > last, `driven harder in a stronger wind (${n} km/h)`);
    last = across(d);
  }
  const gale = windDrive({ push: 1, storm: 0, dir: 1 }, true);  // a gale, short of a storm
  assert.ok(Math.abs(gale.carry / gale.fall - 2.6) < .01, "a gale: about 2.6 times as fast across as it falls");
  const blizzard = drive(kmh(90), true);
  assert.ok(blizzard.fall > 1.3, "a blizzard brings it down faster too");
  assert.ok(degrees(across(blizzard)) > 80, `a blizzard drives it nearly level (${degrees(across(blizzard)).toFixed(0)}° from upright)`);
  const easterly = drive(kmh(90, 90), true);
  assert.ok(across(easterly) < -6, "an easterly drives it to the left");
});

// The camera at rest on the card's frame (scene.js frameValues: 45° bearing, 16.26° up, the close crop), and with the
// pointer at a corner (the orbit's most: 3.2° and 1.65°).
function camera(yaw = 0, pitch = 0) {
  const values = { width: 10.05, target: [3.55, 2.36, 0], size: [1170, 1408] };
  orient(values, 45 + yaw, 16.26 + pitch);
  return values;
}
// Whether a point lies in one of the outlines a tap can land on (convex, all turning the same way).
const lands = (outlines, [x, y]) => outlines.some((o) => o.every(([ax, ay], i) => {
  const [bx, by] = o[(i + 1) % o.length];
  return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= -1e-9;
}));

test("a tap lands on each part of the model the labels name, wherever the camera has it", () => {
  const names = Object.keys(finishes), { vertices } = houseMesh({ solar: 1, pack1: 1, pack2: 1, home: 1, grid: 1, ev: 1 });
  const parts = { battery1: ["face1", "body1"], battery2: ["face2", "body2"], solar: ["glass"], grid: ["metal"] };
  for (const [yaw, pitch] of [[0, 0], [-12, 6], [12, -6]]) {
    const values = { ...camera(yaw, pitch), car: "sedan" }, taps = tapOutlines(values);
    for (const [part, materials] of Object.entries(parts)) {
      let seen = 0;
      for (let i = 0; i < vertices.length; i += 9) {
        if (!materials.includes(names[vertices[i + 8]])) continue;
        // of the metal parts only the meter box, on the front wall
        if (part === "grid" && (vertices[i] < 2.9 || vertices[i] > 3.3 || vertices[i + 2] < 0)) continue;
        seen++;
        assert.ok(lands(taps[part], project(vertices.subarray(i, i + 3), values)), `${part} at ${yaw}, ${pitch}`);
      }
      assert.ok(seen, part);
    }
    assert.ok(taps.ev[0].every((p) => lands(taps.garage, p)), "the car shows only through the doorway");
  }
  const behind = tapOutlines({ ...camera(180, 0), car: "suv" });
  for (const part of ["home", "battery1", "battery2", "grid", "window", "garage", "ev"]) assert.deepEqual(behind[part], [], part);
});

const anchorsFor = (values) => Object.fromEntries(Object.entries(ANCHORS).map(([name, point]) => [name, project(point, values)]));
const ends = (d) => d.match(/-?[\d.]+/g).map(Number);  // M x y L x y

test("the seasonal fir stays in the crop past the house through the phone's tilt", () => {
  const tree = firMesh();
  assert.ok(tree.length && tree.length % 27 === 0 && tree.every(Number.isFinite));
  for (const yaw of [-3.2, 0, 3.2]) {
    const view = camera(yaw);
    const edge = project([7.42, 2.3, .18], view)[0];
    for (let i = 0; i < tree.length; i += 9) {
      const [x, y] = project(tree.subarray(i, i+3), view);
      assert.ok(x > edge && x < 1 && y > .3 && y < .7);
    }
  }
});

test("a point of the model lands where the house's vertex shader draws it", () => {
  const values = camera();
  assert.deepEqual(project(values.target, values), [.5, .5]);
  // a metre along the camera's right is a tenth of the frame or so across, a metre up as much (in widths) up
  const [x] = project([values.target[0] + values.right[0], values.target[1], values.target[2] + values.right[2]], values);
  assert.ok(Math.abs(x - (.5 + 1 / values.width)) < 1e-9);
  const [, y] = project(values.target.map((v, i) => v + values.up[i]), values);
  assert.ok(Math.abs(y - (.5 - 1170 / 1408 / values.width)) < 1e-9);
});

test("over the 3D scene each leader runs from its label straight down (or up) to the middle of its part", () => {
  const rest = anchorsFor(camera());
  const placed = (classes) => ({ contains: (c) => classes.includes(c) });
  for (const [id, lead] of Object.entries(LEADS_3D)) {
    const [x, y1, y2] = ends(svg.match(new RegExp(`<path class="ef-lead" id="${id}" d="([^"]+)"`))[1]);
    assert.ok(lead.from[0] === x && [y1, y2].includes(lead.from[1]), `${id} starts at its label's end of the picture's leader`);
    for (const classes of [["ef-ev-on"], ["ef-no-b1"]]) {
      const aside = !!lead.slid?.(placed(classes)), [u] = rest[aside ? lead.aside : lead.to];
      const [ax, , bx, by] = ends(leadPath(lead, rest, placed(classes)));
      assert.equal(ax, bx, `${id} (${classes}) is upright at rest`);
      assert.ok(Math.abs(bx - (1170 * u - (aside ? lead.by : 0))) < .1, `${id} (${classes}) meets its part`);
      assert.ok(Math.abs(bx - x) < 140, `${id} (${classes}) stays near the picture's leader: ${bx} against ${x}`);
      assert.ok(by > 0 && by < 1408, `${id} ends in the frame`);
    }
    if (!lead.by) continue;
    // a label the svg slides aside takes its leader by as much (the svg's own rule), and that end still meets its part
    const rule = svg.match(new RegExp(`#${id}\\)\\{transform:translateX\\((-?\\d+)px\\)`));
    assert.ok(rule, `${id}: the svg slides it`);
    assert.equal(Number(rule[1]), lead.by, `${id} slides as far as the svg slides it`);
  }
});

test("the leaders' ends follow the pointer's orbit, a little", () => {
  const rest = anchorsFor(camera());
  for (const [yaw, pitch] of [[3.2, 1.65], [-3.2, -1.65], [3.2, -1.65]]) {
    const moved = anchorsFor(camera(yaw, pitch));
    let most = 0;
    for (const name of Object.keys(ANCHORS)) {
      const dx = 1170 * (moved[name][0] - rest[name][0]), dy = 1408 * (moved[name][1] - rest[name][1]);
      most = Math.max(most, Math.hypot(dx, dy));
      assert.ok(Math.hypot(dx, dy) < 40, `${name} moves with the model, not away from it`);
    }
    assert.ok(most > 10, `the orbit moves the ends (${most.toFixed(1)} units at most)`);
  }
});

test("under the orbit each leader stays upright and its label slides across with its part", () => {
  const placed = { contains: () => false };
  for (const [yaw, pitch] of [[3.2, 1.65], [-3.2, -1.65]]) {
    const moved = anchorsFor(camera(yaw, pitch));
    for (const [id, lead] of Object.entries(LEADS_3D)) {
      const [ax, ay, bx] = ends(leadPath(lead, moved, placed)), { shift } = leadPlace(lead, moved, placed);
      assert.equal(ax, bx, `${id} is upright`);
      assert.equal(ay, lead.from[1], `${id} still starts at its label's height`);
      assert.ok(Math.abs(lead.from[0] + shift - ax) < .2, `${id}: its label slid as far as the leader (${shift})`);
      assert.ok(lead.label.every((label) => svg.includes(`<g id="${label}">`) || svg.includes(`<foreignObject id="${label}"`)),
        `${id}: its label is a group (or the home's list of loads)`);
    }
  }
});

test("the power lines cast no sun shadow, the house and the batteries do", () => {
  const names = Object.keys(finishes), first = names.indexOf("solar");
  const lines = ["solar", "home", "grid", "pack1", "pack2"].map((name) => names.indexOf(name));
  assert.ok(first > 0 && lines.every((id) => id >= first), "every power line comes from \"solar\" on");
  const cut = Number(shadowVertex.match(/id>([\d.]+)/)[1]);
  assert.ok(lines.every((id) => id > cut), "every power line is clipped from the shadow map");
  assert.ok(names.slice(0, first).every((_, id) => id < cut), "the house, roof and batteries still cast");
});

test("sun shadows align with the sun's position on the sky arc", () => {
  const rest = camera();
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const noon = body({ progress: .5, altitude: 14.2 });
  assert.ok(Math.abs(Math.hypot(...noon.direction) - 1) < 1e-9, "unit light direction");
  assert.ok(Math.abs(dot(noon.direction, noon.east)) < 1e-9, "east is orthogonal to light direction");
  assert.ok(Math.abs(dot(noon.direction, rest.right)) < 1e-9, "midday light comes straight from behind the house");
  assert.ok(Math.abs(skyPoint(arcFor(0), noon.az, noon.s)[0] - .5) < 1e-9, "midday disc stays centred");
  // Winter noon shadow length follows the eased sky height instead of stretching 11 m+ across the yard.
  const firShadow = 2.88 * Math.hypot(noon.direction[0], noon.direction[2]) / noon.direction[1];
  assert.ok(firShadow > 4 && firShadow < 6, `winter noon fir shadow is moderate (${firShadow.toFixed(1)} m)`);
  // Morning and afternoon cast symmetric shadows to the right and left.
  const am = body({ progress: .25, altitude: 30 }), pm = body({ progress: .75, altitude: 30 });
  assert.ok(dot(am.direction, rest.right) < -.3, "morning sun is to the left");
  assert.ok(Math.abs(dot(am.direction, rest.right) + dot(pm.direction, rest.right)) < 1e-9, "morning and afternoon are symmetric");
});

test("only a new look dissolves: other weather, light or dark, or a leap of the sun, not the day going by", () => {
  const sky = (altitude) => ({ sun: { altitude, progress: .5 } });
  const state = { weather: "sunny", light: true, sky: sky(40), solar: 3 };
  assert.equal(newLook(state, { weather: "snowy" }), true);
  assert.equal(newLook(state, { light: false }), true);
  assert.equal(newLook(state, { sky: sky(-10) }), true);
  assert.equal(newLook(state, { sky: sky(41), solar: 2, light: true, weather: "sunny" }), false);
  assert.equal(newLook(state, {}), false);
  const snowing = { ...state, weather: "snow", celsius: -1 };
  assert.equal(newLook(snowing, { celsius: 1 }), true, "the lying snow melts");
  assert.equal(newLook(snowing, { celsius: -4 }), false);
  assert.equal(newLook({ ...state, celsius: -1 }, { celsius: 1 }), false, "frost comes and goes by itself");
});

test("icicles hang from -5 °C, longest at -10 °C, and never while the festive string shows", () => {
  const ice = (celsius) => +uniforms({ weather: "clear", celsius }).ice.toFixed(2);
  assert.deepEqual([undefined, null, 3, 0, -4.9].map(ice), [0, 0, 0, 0, 0]);
  assert.deepEqual([-5, -7.5, -10, -20].map(ice), [.35, .68, 1, 1]);
  const animate = flowAnimator(), at = (now, bulbs) => {
    const values = uniforms({ weather: "clear", celsius: -10, bulbs });
    animate(values, now, false);
    return values;
  };
  assert.equal(at(0, false).icicles, 1);
  // switched on, the string runs round the gable first: it lights at the eave from 56 of its 192 lights on
  let gone = null;
  for (let now = 10; now <= 4000; now += 10) {
    const { icicles, strandRun: [, head] } = at(now, true);
    if (icicles === 0) gone ??= head;
    else assert.ok(head < 56 / 192, `ice at the eave with the string lit to ${head}`);
  }
  assert.ok(gone < 56 / 192);
  // switched off, they come back only once all of it is out
  let back = false;
  for (let now = 4010; now <= 9000; now += 10) {
    const { icicles, strandRun: [tail, head] } = at(now, false);
    if (tail < head) assert.equal(icicles, 0);
    back = icicles === 1;
  }
  assert.ok(back);
});

test("snow lies at 0 °C and below, or with no temperature; without it frost grows on the ground and the panels from 0 to -10 °C", () => {
  const ground = (weather, celsius) => { const { snow, lying, rime } = uniforms({ weather, celsius }); return [snow, lying, +rime.toFixed(2)]; };
  assert.deepEqual(ground("snow", 4), [1, 0, 0], "it falls and melts");
  assert.deepEqual(ground("snow", .1), [1, 0, 0]);
  assert.deepEqual(ground("snow", 0), [1, 1, 0]);
  assert.deepEqual(ground("snow", -8), [1, 1, 0], "snow covers the frost");
  assert.deepEqual(ground("snow", null), [1, 1, 0]);
  assert.deepEqual(ground("clear", undefined), [0, 0, 0]);
  assert.deepEqual(ground("clear", 2), [0, 0, 0]);
  assert.deepEqual(ground("clear", 0), [0, 0, 0]);
  assert.deepEqual(ground("clear", -4), [0, 0, .53]);
  assert.deepEqual(ground("cloudy", -10), [0, 0, 1]);
  assert.deepEqual(ground("cloudy", -25), [0, 0, 1]);
});

test("frost glints only while the sun moves", () => {
  const animate = flowAnimator(), at = (now, progress, still = false) => {
    const values = uniforms({ weather: "clear", celsius: -10, sky: { sun: { altitude: 25, progress } } });
    return [animate(values, now, still), +values.sunTurn.toFixed(2)];
  };
  assert.deepEqual(at(0, .5), [false, 0], "it stands");
  assert.deepEqual(at(5000, .5), [false, 0]);
  for (let i = 1; i <= 20; i++) at(5000+16*i, .5+.004*i);  // the time dragged
  assert.deepEqual(at(5336, .584), [true, 1]);
  const [fading, left] = at(5700, .584);
  assert.ok(fading && left>.2 && left<.5, `dying away: ${left}`);
  assert.deepEqual(at(8000, .584), [false, 0], "it stands again");
  assert.ok(at(9000, .5854)[1]<.12, "a minute of the real sun is next to nothing");
  assert.deepEqual(at(12000, .2), [false, 0], "another time of day at a leap");
  assert.deepEqual(at(12016, .21, true), [false, 0], "with reduced motion never");
});

test("the horizon curves on wide frames only", () => {
  assert.equal(horizonCurve(1170/1408), 0, "level in the card's own shape");
  assert.equal(horizonCurve(390/844), 0, "and on a phone");
  assert.ok(horizonCurve(4/3)>0 && horizonCurve(4/3)<horizonCurve(16/10), "less of it on a squarer screen");
  assert.equal(horizonCurve(21/9), horizonCurve(16/10), "no deeper on the widest");
  assert.ok(horizonCurve(16/9)/1.204<.15, "a slight curve: under a seventh of the frame's height");
});

test("frost needs a visible light source, including on a freezing night", () => {
  const v = { size: [1170,1408], width: 10.05, target: [3.55,2.36,0], skyShift: [0,0],
    sun: 0, flare: 0, disc: [.72,.1], moonlight: 0, moon: [.72,.1,.5,0] };
  orient(v,45,30);
  assert.equal(frostLight(v),0,"moon below the horizon");
  v.moonlight = 1;
  assert.equal(frostLight(v),1,"clear moon");
  v.moon[2] = 0;
  assert.equal(frostLight(v),0,"new moon");
  v.moon = [.25,.44,.5,0];
  assert.equal(frostLight(v),0,"behind the roof");
  v.moon = [.72,.1,.5,0];
  v.skyShift = [.4,0];
  assert.equal(frostLight(v),0,"off screen");
  v.skyShift = [0,0];
  v.sun = 1;
  assert.equal(frostLight(v),0,"sun hidden by the roof");
  v.flare = 1;
  assert.equal(frostLight(v),1,"clear sun");
});

test("a leader knows where it crosses the panels", () => {
  const front = [[0, 100], [100, 100], [100, 200], [0, 200]], back = [[0, 40], [100, 60], [100, 80], [0, 60]];
  assert.deepEqual(leadOver(50, 0, 300, [front, back]), [[50, 70], [100, 200]]);
  assert.deepEqual(leadOver(50, 0, 150, [front]), [[100, 150]]);  // it ends on them
  assert.deepEqual(leadOver(150, 0, 300, [front, back]), []);     // beside them
  assert.deepEqual(leadOver(50, 0, 90, [front]), []);             // ends above them
  assert.deepEqual(leadOver(50, 0, 300, []), []);
});
