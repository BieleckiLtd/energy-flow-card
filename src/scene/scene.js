import { houseMesh, firMesh, packFir, FIR_STRIDE, firBase, finishes, garageBay, shutterPose, packFront, packLineY, packs, meterBox, lineGap, chargerX, chargerY, bayWallZ, carZ, GLOW_STRIDE, GLOW_REACH, BOX_CROSS, layCable } from "./model.js";
import { ARC, GHOSTS, screenVertex, environment, optics, shadowVertex, firShadowVertex, depthOnly, stillFragment, pastFragment, cableVertices, bulbCount, strandVertex, strandFragment, ICICLE_STRIDE, icicleMesh, icicleVertex, icicleFragment } from "./shaders.js";
import { vertex, surface, firVertex, firFragment, FIR_CARD, firCardVertex, firCardFragment, names, glowVertex, glowFragment, bloomVertex, bloomFragment, LAMP_SPOTS, lampVertex, lampFragment, SOLAR_PULSE, GRID_PULSE } from "./surfaces.js";
import { cars, tailLamp } from "./cars.js";
import { carSurface, BACKING } from "./paintwork.js";
import { carValet } from "./valet.js";
import { catalogue, starView, starVertex, starFragment } from "./stars.js";
import { onScreen, windPush, windStorm, WIND_EASE } from "../gpu-layer.js";
import { RAIN_WIND } from "../skies.js";
import { SNOW_CARRY, BLIZZARD_CARRY, BLIZZARD_FALL } from "../winter.js";
import { PULSE_SPEED } from "../pulse-painter.js";

// The Moon's near side and the bright stars ride in the card as base64 (SCENE_LUNAR and SCENE_STARS, see build.mjs):
// their bytes, read once on the page (sceneBytes), go to wherever the scene draws, which decodes them once
// (sceneAssets: on the page for every scene there, in a worker for its own).
let bytesRead;
function sceneBytes() {
  bytesRead ??= (() => {
    const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
    return { lunar: bytes(SCENE_LUNAR), stars: bytes(SCENE_STARS).buffer };
  })();
  return bytesRead;
}
let assets;
function sceneAssets({ lunar: picture, stars }) {
  assets ??= (async () => {
    let lunar = null;
    try { lunar = await createImageBitmap(new Blob([picture], { type: "image/webp" })); } catch { /* a plain Moon */ }
    return { lunar, stars: catalogue(stars) };
  })();
  return assets;
}

const radians = n => n * Math.PI / 180;
const saturate = x => Math.max(0, Math.min(1, x));
// The device's tilt, asked for once a page (iOS); once granted its events reach every open scene.
let tiltAsked = false;
function smooth(a,b,x) {
  const v = saturate((x-a)/(b-a));
  return v*v*(3-2*v);
}
const looks = { // cloud cover, direct visibility, rain
  clear: [0,1,0], partly: [.54,.72,0], cloudy: [1,.065,0],
  fog: [.89,0,0], drizzle: [.95,.02,.22], rain: [1,0,.52],
  heavy: [1,0,.86], storm: [1,0,1], snow: [.97,.09,0],
};

// What each detail level (the card's) draws, how sharp and how often. density: the share of the device's pixel ratio
// the picture is drawn at, up to cap and to about pixels in all. mirror: the floor's mirrored pass, as a share of
// High's size (0: none, the floor reflects nothing). Their shaders also differ (DETAIL in shaders.js): fewer cloud
// octaves on Medium and Low. fps: while power flows or rain or snow falls, on a starry night, otherwise; orbit:
// while the camera follows the pointer (the page steps the camera and lays the card's labels out no more often
// either). still: how often all of it is drawn while only the power lines' pulses and the rain or snow need the rate
// above; the frames between copy the rest (sceneEngine, render). ghosts: the lens ghosts under a clear Sun. tilt:
// whether the camera leans with the device's tilt: a phone in the hand never holds still, so with it the scene and its
// labels never rest. flatFir: the fir as a flat picture (drawFirCard). High's pixels take in a 2880 by 1800 screen whole: drawn smaller and scaled up to it, the picture
// was soft and its lines' edges stepped.
export const DETAILS = {
  high:   { level: 0, density: 1,  cap: 2.5,  pixels: 5e6,   mirror: 1,  fps: [60,15,8], still: 15, orbit: Infinity, ghosts: true,  tilt: true },
  medium: { level: 1, density: .8, cap: 2,    pixels: 1.3e6, mirror: .5, fps: [30,12,8], still: 10, orbit: 30,       ghosts: true,  tilt: true },
  low:    { level: 2, density: .75, cap: 1.6, pixels: 8e5,   mirror: 0,  fps: [20,10,5], still: 5,  orbit: 20,       ghosts: false, tilt: false, flatFir: true },
};
const detailOf = state => DETAILS[state.detail] ?? DETAILS.high;

const defaults = {
  weather: "cloudy", light: false, solar: 1000, grid: 500, home: 400,
  battery1: { soc: 55, power: -600 }, battery2: { soc: 57, power: -500 },
  sky: { sun: { altitude: 53, progress: .502 } },
  elevation: 16.26,
};

// The sky arc (ARC) for a frame: 0 for the card's crop, 1 for a wide one.
export function arcFor(wide) {
  const span = ([card, far]) => card+(far-card)*wide;
  return [span(ARC.horizon), span(ARC.rise), ARC.ease];
}
// How far the horizon has fallen at the right edge of a frame this wide (width over height), in picture units
// (shaders.js, horizonFall): level up to a square one, all of the curve from 16:10.
export function horizonCurve(aspect) {
  return .155*smooth(1,1.6,aspect);
}
// Where a body stands on the arc, in the picture.
export function skyPoint([horizon, rise, ease], azimuth, sinAltitude) {
  return [.5+ARC.across*(azimuth+Math.PI/4), horizon-rise*Math.sign(sinAltitude)*Math.abs(sinAltitude)**ease];
}
// A body's direction for the light, and its place along the arc. Centred on the
// resting camera's view (-45°) and eased like the sky arc, so cast shadows align
// with where the body stands in the sky.
export function body({progress, altitude}) {
  const az = (progress-.5)*Math.PI-Math.PI/4, s = Math.sin(radians(altitude));
  const y = Math.sign(s)*Math.abs(s)**ARC.ease, h = Math.sqrt(Math.max(0,1-y*y));
  return { direction: [Math.cos(az)*h,y,Math.sin(az)*h], east: [-Math.sin(az),0,Math.cos(az)], az, s };
}

// Only sources allocated to the house participate. A zero height hides a run. A lone run lies in line with the one
// battery that has power flowing, charging too (storage: the batteries' watts), else halfway between their lines; with
// one battery on the wall (single), always in line with it.
export function houseRuns({ solar, b1, b2, ev, grid } = {}, storage = [], single = false) {
  const [busy1,busy2] = [0,1].map(i => Math.abs(storage[i] ?? 0)>=50);
  const lone = single ? packLineY : busy1===busy2 ? packLineY-lineGap/2 : busy1 ? packLineY : packLineY-lineGap;
  const heights = [0,0,0,0];
  if (b1 || b2 || ev) {
    if (b1 || !b2) heights[1] = packLineY;
    if (b2) heights[2] = packLineY-lineGap;
    if (solar) heights[0] = (heights[1] || heights[2])+lineGap;
    if (grid) heights[3] = (heights[2] || heights[1])-lineGap;
    if (!b1 && !b2 && !solar && !grid && busy1!==busy2) heights[1] = lone;
  } else if (solar && grid) {
    heights[0] = packLineY;
    heights[3] = packLineY-lineGap;
  } else {
    heights[solar ? 0 : 3] = lone; // keep one idle pipe with no flow
  }
  // The EV alternates on the lowest active battery run, or uses the upper run alone.
  return { houseY: heights, evRun: [ev ? (b2 ? 2 : 1) : 0, +(!!b1 || !!b2)] };
}

// How long the festive string's run takes from end to end (ms), switching on or off (shaders.js, strandLit).
export const STRAND_RUN = 3500;
// Whether any of the string is lit: [tail, head] of its run. And whether it is on its way on or off.
const strung = ([tail, head]) => tail<head;
const stringing = ({ strandRun: [tail, head] = [0,0], bulbs }) => bulbs ? tail>0 || head<1 : tail<head;

// The frost's crystals glint only while the Sun moves: how far it has to go (degrees) for all of it, and how soon they
// are dull again once it stands (ms). A leap to another time of day (SUN_LEAP) is no movement: the look dissolves.
const GLINT_TURN = 3, GLINT_FADE = 350;

// Animate the display, never the readings. Repeated meter samples with the
// same direction don't restart a fade. A reversal passes through darkness.
export function flowAnimator() {
  const tracks = new Map();
  return (values, now, still) => {
    let moving = false;
    function ease(key, goal, ms = 560) {
      let track = tracks.get(key);
      if (!track || still || track.goal!==goal) {
        const from = still ? goal : track?.value ?? goal;
        track = { from, goal, start: now, value: from };
        tracks.set(key,track);
      }
      if (track.value===goal) return goal;
      const t = (now-track.start)/ms;
      if (t>=1) return track.value = goal;
      moving = true;
      const { from } = track;
      track.value = from*goal<0
        ? from*(1-smooth(0,.5,t))+goal*smooth(.5,1,t)
        : from+(goal-from)*smooth(0,1,t);
      return track.value;
    }
    // The string lights as a run from its left end to the fir's foot, its head lighting each bulb in turn, and goes
    // out the same way, its tail following. Switched back on while going out, the run turns back the way it came.
    function strandRun(on) {
      let run = tracks.get("strand");
      if (!run || still) tracks.set("strand", run = { on, tail: on ? 0 : 1, head: 1, at: now });
      if (run.on!==on) Object.assign(run, { on, at: now });
      const step = Math.max(0,now-run.at)/STRAND_RUN;
      run.at = now;
      if (!on) run.tail = Math.min(run.head,run.tail+step);
      else if (!strung([run.tail,run.head])) Object.assign(run, { tail: 0, head: Math.min(1,step) });
      else if (run.tail>0) run.tail = Math.max(0,run.tail-step);
      else run.head = Math.min(1,run.head+step);
      if (on ? run.tail>0 || run.head<1 : strung([run.tail,run.head])) moving = true;
      return [run.tail,run.head];
    }
    // How much the Sun is on the move, 0 (it stands) to 1.
    function sunTurn(at) {
      const last = tracks.get("sun"), turned = last && !still ? Math.hypot(...at.map((v,i) => v-last.at[i]))*180/Math.PI : 0;
      const left = last && !still ? last.turn*Math.exp(-Math.max(0,now-last.now)/GLINT_FADE) : 0;
      const turn = Math.min(1,left+(turned>SUN_LEAP ? 0 : turned/GLINT_TURN));
      tracks.set("sun",{ at, now, turn: turn<.01 ? 0 : turn });
      if (turn>=.01) moving = true;
      return tracks.get("sun").turn;
    }
    values.sunTurn = values.source ? sunTurn(values.source) : 0;
    values.strandRun = strandRun(!!values.bulbs);
    // Never together with the lit string: gone before its run gets round to the eave, back once it is all out.
    values.icicles = ease("icicles", strung(values.strandRun) ? 0 : values.ice, 700);
    function firEase(goal) {
      let track = tracks.get("fir");
      if (!track || still || track.goal!==goal) {
        const from = still ? goal : track?.value ?? goal;
        track = { from, goal, start: now, value: from };
        tracks.set("fir",track);
      }
      if (track.value===goal) return goal;
      const t = (now-track.start)/(goal ? 1050 : 800);
      if (t>=1) return track.value = goal;
      moving = true;
      const k = goal ? 1-(1-t)**3 : t<.5 ? 4*t*t*t : 1-(-2*t+2)**3/2;
      return track.value = track.from+(goal-track.from)*k;
    }
    values.festive = firEase(+!!values.firGoal);
    const { power, storage, runs } = values;
    const direction = w => Math.abs(w)>=50 ? Math.sign(w) : 0;
    values.flow = [power[0], ...storage, power[2]].map((w,i) => ease("flow"+i,-direction(w)));
    values.homePulse = ease("home",direction(power[1]));
    values.evFlow = ease("ev",direction(values.ev));
    values.evColor = values.evTint.map((v,i) => ease("tint"+i,v));
    values.lineTint = values.lineTints.map((v,i) => ease("line"+i,v));
    const [lane,shared] = runs.evRun;
    // EV colour weight on even and odd beats of each battery line.
    values.evMix = [1,2].flatMap(i => [0,1].map(odd =>
      ease("mix"+i+odd, +(lane===i && (!shared || odd)))));
    values.houseAlpha = runs.houseY.map((y,i) => ease("alpha"+i, +!!y, 420));
    values.houseY = runs.houseY.map((y,i) => {
      const key = "height"+i;
      // Fade in at the correct height and fade out in place, never slide to the ground.
      if (!y) {
        if (!values.houseAlpha[i]) tracks.delete(key);
        return tracks.get(key)?.value ?? 0;
      }
      return ease(key,y);
    });
    return moving;
  };
}

// Dawn and dusk in the sky: its colours all across (dusk) and the gold round the Sun (duskGlow). Under a sky the
// clouds close over (cloudy, fog, snow, rain) there is no golden hour: the gold goes and only a dim warmth is left,
// as the picture's sky does (view.js, --ef-twilight and --ef-dusk); rain dims it further.
function twilight(altitude, cover, wet) {
  const hour = smooth(-12,-3,altitude)*(1-smooth(-2,9,altitude))*(1-wet*.74), overcast = smooth(.6,1,cover);
  return { dusk: hour*(1-.8*overcast), duskGlow: hour*(1-overcast) };
}

// A line's colour on each of 12 beats (what 1 to 4 sources taking turns repeat over): the pulses going out to the street
// or into a battery are their sources', as on the sources' own lines; the others, and with no source known, the line's own.
export function beatTints(from, sources, own) {
  const tints = (from?.length ? from : [own]).map(name => sources[name]);
  return Array.from({ length: 12 },(_,beat) => tints[beat%tints.length]).flat();
}

// Snow lies while it snows at 0 °C or below; above that it melts as it lands. With no temperature known, it lies.
const snowLies = ({ weather, celsius }) => weather==="snow" && !(celsius>0);
// Frost on the bare ground and the panels: none at 0 °C, all of it from -10 °C, half by -4 °C. Lying snow covers it.
const RIME_FULL = -10;
const rimeOn = state => snowLies(state) ? 0 : saturate((state.celsius ?? 0)/RIME_FULL)**.7;
// Icicles hang from the eave from -5 °C, the longest at -10 °C.
const ICE_START = -5;
const iceOn = ({ celsius }) => celsius!=null && celsius<=ICE_START ? .35+.65*saturate((ICE_START-celsius)/(ICE_START-RIME_FULL)) : 0;

// Whether a change turns the scene to another look, which it dissolves into (turnLook): other weather, snow that comes
// to lie or melts, light to dark or back, or the sun a good way off where it was. Its slow way over the day is drawn as
// it goes.
const LOOK_FADE = 900, SUN_LEAP = 15;  // ms, degrees
export function newLook(state, patch) {
  const next = {};
  for (const key of ["weather","celsius"]) next[key] = patch[key]===undefined ? state[key] : patch[key];
  const changed = (key) => key in patch && patch[key]!==undefined && patch[key]!==state[key];
  const height = (s) => (s?.sun ?? defaults.sky.sun).altitude;
  return changed("weather") || snowLies(next)!==snowLies(state) || "light" in patch && !!patch.light!==!!state.light ||
    !!patch.sky && Math.abs(height(patch.sky)-height(state.sky))>SUN_LEAP;
}

export function uniforms(state) {
  const { weather, light, battery1, battery2, sky } = state;
  const [cover,visibility,wet] = looks[weather] ?? looks.cloudy;
  const sun = sky?.sun ?? defaults.sky.sun;
  const moon = sky?.moon ?? { altitude:-90, progress:0 };
  const solar = body(sun), lunar = body(moon);
  const level = pack => saturate((pack?.soc ?? 0)/100);
  const evTint = state.ev == null || !state.evColor ? [.4,.98,.74] : state.evColor;
  const packPulse = [[.48,.915,.634],[.436,.675,1]].map((tint,i) => state.packColours?.["pulse"+(i+1)] ?? tint);
  const sources = { solar: SOLAR_PULSE, b1: packPulse[0], b2: packPulse[1], grid: GRID_PULSE, ev: evTint };
  return {
    lying: +snowLies(state), rime: rimeOn(state), ice: iceOn(state),
    runs: houseRuns(state.fed,[battery1?.power,battery2?.power],state.pack2===false),
    ...(sky?.horizon && starView(sky)),
    firGoal: +!!state.festive, festive: +!!state.festive, bulbs: +!!state.bulbs,
    offgrid: +!!state.offgrid,  // the grid's pipe cut, a red cross over the cut (model.js, gridCut)
    twinkle: 1-smooth(.05,.4,cover), snowfall: state.snowfall ?? 1,
    cover, wet, storm: +(weather==="storm"), fog: +(weather==="fog"), snow: +(weather==="snow"),
    day: smooth(-12,12,sun.altitude), ...twilight(sun.altitude, cover, wet),
    source: solar.direction, east: solar.east, sun: visibility*smooth(-.27,5,sun.altitude),
    lunar: lunar.direction, moon: [0,0,moon.illuminated ?? 0,radians(moon.tilt ?? 0)],
    bodies: [solar,lunar],  // placed on the arc for each frame's shape (frameValues)
    moonlight: visibility*(1-smooth(-8,0,sun.altitude))*smooth(-.27,2,moon.altitude),
    light: +light, colours: names.flatMap(name => (name==="pearl" && state.carPaint) || state.packColours?.[name] ||
      [16,8,0].map(shift => ((finishes[name][+light]>>shift)&255)/255)),
    charge: [level(battery1),level(battery2)], storage: [battery1?.power ?? 0,battery2?.power ?? 0],
    power: [state.solar ?? 0,state.home ?? 0,state.grid ?? 0],
    ev: state.garage ? state.ev : 0,
    pack2: state.pack2===false ? 0 : 1,  // battery 2 on the wall, unless the card leaves it out
    panels: state.panels===false ? 0 : 1,  // solar panels and roof conduit, unless the card leaves them out
    evBox: state.evBox===false ? 0 : 1,  // wallbox, feed pipe and cable, unless EV is off
    car: sceneCar(state.car),  // which one is in the garage (model.js)
    lacquer: Math.max(0,["metallic","satin","solid"].indexOf(state.carFinish)),  // its paint (paintwork.js)
    evTint, packPulse: packPulse.flat(),
    lineTints: ["b1","b2","grid"].flatMap(name => beatTints(state.lineFrom?.[name],sources,name)),
  };
}

// At rest the 45° bearing gives X and Z identical projected lengths. Moving
// the camera also moves the mirrored viewpoint and the panel reflection rays.
export function orient(values, bearing, elevation) {
  const a = radians(bearing), b = radians(elevation);
  const sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
  values.right = [ca,0,sa];
  values.up = [sa*sb,cb,-ca*sb];
  values.eye = [-sa*cb,sb,ca*cb];
}

// Whether the scene moves (unless the system asks for reduced motion), and at most how many frames a second. A clear
// night keeps going for the stars' twinkle. At every detail the pulses, the rain and the snow move; on Low at a lower
// rate, and there the clouds and the stars hold still on their own, as the picture's do.
export function pace(values, detail) {
  const flowing = Math.abs(values.ev)>=50 || values.power.some(w => Math.abs(w)>=50) || values.storage.some(w => Math.abs(w)>=50);
  const starry = !!values.horizon && values.day<.52 && values.twinkle>0;
  const falling = values.wet>0 || values.snow*values.snowfall>0;
  const low = detail==="low", fps = (DETAILS[detail] ?? DETAILS.high).fps;  // [flowing or falling, starry, otherwise]
  return {
    moving: flowing || falling || !low && (values.cover>0 || starry || !!values.bulbs),
    // (snow that the card's own layer draws needs no more here than the glints of what lies)
    fps: flowing || falling ? fps[0] : starry || values.lying ? fps[1] : fps[2],
  };
}

// A point of the model (metres) in the picture, by the camera in values (orient, frameValues): [across, down] as
// shares of the frame's width and height, as the house's vertex shader places it.
export function project(point, { right, up, target, width, size: [w,h] }) {
  const p = point.map((v,i) => v-target[i]);
  const along = axis => p[0]*axis[0]+p[1]*axis[1]+p[2]*axis[2];
  return [.5+along(right)/width, .5-along(up)/width*w/h];
}

// Where the card's leader lines meet the model (metres, see model.js), by label: each at the middle of its part, as
// it looks from the camera at rest. Solar meets the middle of the front array; home the top rail of the window into
// the home, at its middle; the grid a little below its pipe on the ground, so its leader stops short of the pipe's
// glowing line instead of crossing it; each battery below the middle of its pack's foot (glass edge at y .012), its
// leader stopping as far short of the pack as the grid's does of its pipe; EV the top of the garage opening.
// "Slid": where a label that slides aside (see the svg: solar's with no car, the grid's with no battery 1) meets
// the same part.
// The two buildings as solids for the Sun's glare: the corners of each one's walls and roof (overhangs and all, see
// model.js). Seen from anywhere, a solid's outline is the hull of its corners.
const BUILDINGS = [[0,7.22,-.2,7.41,-3.02,4.24],[.34,7.56,.14,7.76,-7.68,4.88]].map(([l,r,rl,rr,ridge,height]) => [
  ...[l,r].flatMap(x => [[x,0,ridge-3.02],[x,0,ridge+3.02]]),
  ...[rl,rr].flatMap(x => [[x,height+.068,ridge],[x,height-.047-1.9,ridge-3.2],[x,height-.047-1.9,ridge+3.2]]),
]);
// Which way o to a to b turns: positive one way, negative the other. Every hull below turns the positive way.
const turn = (o,a,b) => (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
// The convex hull of points [x, y] (monotone chain).
function hull(points) {
  const p = [...points].sort((a,b) => a[0]-b[0] || a[1]-b[1]);
  const half = list => list.reduce((h,q) => {
    while (h.length>1 && turn(h[h.length-2],h[h.length-1],q)<=0) h.pop();
    h.push(q);
    return h;
  },[]);
  const lower = half(p), upper = half(p.reverse());
  return [...lower.slice(0,-1),...upper.slice(0,-1)];
}
// What of one hull lies inside another.
function within(poly, frame) {
  return frame.reduce((kept,a,i) => {
    const side = p => turn(a,frame[(i+1)%frame.length],p);
    return kept.flatMap((p,j) => {
      const q = kept[(j+1)%kept.length], s = side(p), t = side(q);
      const cross = s<0!==t<0 ? [p.map((v,k) => v+(q[k]-v)*s/(s-t))] : [];
      return s<0 ? cross : [p,...cross];
    });
  },poly);
}
// How far a point lies outside a convex polygon (negative inside).
function outside(q, poly) {
  let inside = -Infinity, nearest = Infinity;
  const area = poly.reduce((s,a,i) => { const b = poly[(i+1)%poly.length]; return s+a[0]*b[1]-b[0]*a[1]; },0);
  poly.forEach((a,i) => {
    const b = poly[(i+1)%poly.length], e = [b[0]-a[0],b[1]-a[1]], len = Math.hypot(...e) || 1;
    const side = Math.sign(area)*((q[0]-a[0])*e[1]-(q[1]-a[1])*e[0])/len;  // + outside this edge
    inside = Math.max(inside,side);
    const t = Math.max(0,Math.min(1,((q[0]-a[0])*e[0]+(q[1]-a[1])*e[1])/(len*len)));
    nearest = Math.min(nearest,Math.hypot(q[0]-a[0]-t*e[0],q[1]-a[1]-t*e[1]));
  });
  return inside>0 ? nearest : inside;
}
// How much of the Sun's disc shows past the buildings in this frame (0 to 1), in the sky shader's units (the frame's
// height is 1.204, see sky in shaders.js): its glare and lens flare go as it goes behind a roof.
export function sunShows(values, disc = values.disc, radius = .035) {
  const [w,h] = values.size, aspect = 1.204*w/h;
  const centre = [(disc[0]+values.skyShift[0])*aspect,disc[1]+values.skyShift[1]];
  const at = point => { const [x,y] = project(point,values); return [x*aspect,y*1.204]; };
  return BUILDINGS.reduce((shows,corners) => shows*smooth(-radius,radius,outside(centre,hull(corners.map(at)))),1);
}

// Cold glass catches light only from a visible disc. Use the projected roof outline
// and frame edges for both the halo and the extra panel sheen, without dimming the scene.
export function frostLight(values) {
  const { sun, moonlight, moon, disc, skyShift, size } = values;
  const solar = sun>0;
  const light = solar ? sun*values.flare : moonlight*smooth(0,.10,moon[2]);
  if (!light) return 0;
  const [x,y] = solar ? disc : moon;
  const radius = solar ? .035 : values.light ? .036 : .028;  // (the Moon's: shaders.js, moonSize)
  const u = x+skyShift[0], v = y+skyShift[1];
  const edge = Math.min(Math.min(u,1-u)*1.204*size[0]/size[1],v,1.204-v);
  if (edge<=-radius) return 0;
  return light*smooth(-radius,radius,edge)*(solar ? 1 : sunShows(values,moon,radius));
}

// The car as a box (metres) for what it hides on the bay wall, and whether a box lies on the ray from a point
// towards the camera (slab test).
const sceneCar = car => typeof car==="string" && Object.hasOwn(cars,car) ? car : "sedan";
const carBoxes = car => (cars[car] ?? cars.sedan).boxes.map(([[x,y,out],[far,top]]) => [[x,y,carZ-out],[far,top,carZ+out]]);
// How far out along the drive (metres) a car must be to have left this frame (values, see project), its shade and the
// glow of its lamps too.
export function driveOut(values, car = values.car) {
  const corners = carBoxes(car).flatMap(([lo,hi]) => block(lo,hi)), clear = .7/values.width, tall = clear*values.size[0]/values.size[1];
  for (let out=5; out<32; out += .5) {
    const seen = corners.map(([x,y,z]) => project([x-out,y,z],values));
    if (seen.every(([u]) => u<-clear) || seen.every(([u]) => u>1+clear) || seen.every(([,v]) => v>1+tall)) return out;
  }
  return 32;
}
function blocks([lo,hi], from, eye) {
  let near = 0, far = Infinity;
  for (let i=0; i<3; i++) {
    if (Math.abs(eye[i])<1e-9) { if (from[i]<lo[i] || from[i]>hi[i]) return false; continue; }
    let a = (lo[i]-from[i])/eye[i], b = (hi[i]-from[i])/eye[i];
    if (a>b) [a,b] = [b,a];
    near = Math.max(near,a);
    far = Math.min(far,b);
  }
  return near<=far;
}

// Where the wallbox may go on the bay wall ([along, up], metres from its place; + deeper into the bay), nearest first:
// up to a metre towards the doorway, as deep as the back wall allows, and up to 0.8 m higher (moving up counts double).
const WALLBOX_PLACES = [];
for (let i=-10; i<=44; i++) for (let j=0; j<=8; j++) WALLBOX_PLACES.push([i*.1,j*.1]);
WALLBOX_PLACES.sort((a,b) => Math.abs(a[0])+2*a[1]-Math.abs(b[0])-2*b[1] || b[0]-a[0]);
// Where the wallbox goes on the bay wall to stay in view for this frame's camera (values, see project): the nearest
// place where all of its front shows through the doorway (under the lintel, past the jambs), past the car and inside
// the frame; failing that, where most of it shows. It stays put when it shows already. Null where none of it can.
export function wallboxSlide(values) {
  const { centre, width, height } = garageBay;
  const aspect = values.size[0]/values.size[1];
  const flat = ([x,y]) => [x*aspect,y];
  const doorway = [[-1,height],[1,height],[1,0],[-1,0]].map(([side,y]) => flat(project([0,y,centre+side*width/2],values)));
  const front = bayWallZ+.171, margin = .012, boxes = carBoxes(values.car);
  // the share of nine points over its front that show
  const shows = (dx,dy) => [-1,0,1].flatMap(sx => [-1,0,1].map(sy => [sx,sy])).filter(([sx,sy]) => {
    const point = [chargerX+dx+sx*.105,chargerY+dy+sy*.146,front], [u,v] = project(point,values);
    return u>margin && u<1-margin && v>margin && v<1-margin && outside(flat([u,v]),doorway)< -margin
      && !boxes.some(box => blocks(box,point,values.eye));
  }).length/9;
  let best = null, most = 0;
  for (const place of WALLBOX_PLACES) {
    const share = shows(...place);
    if (share===1) return place;
    if (share>most) [best,most] = [place,share];
  }
  return best;
}

// What a tap on the picture can land on, each part as solids or flat faces of the model (their corners, metres, see
// model.js), with the way they face: turned from the camera, there is nothing of them to tap. The batteries reach a
// little past their outline, the meter box and the grid's pipe further, thin as they are for a finger.
const SIDE = [-1,0,0], FRONT = [0,0,1];
const block = ([x,y,z],[far,top,out]) => [x,far].flatMap(a => [y,top].flatMap(b => [z,out].map(c => [a,b,c])));
const TAPS = {
  home: [[FRONT,block([0,0,0],[7.22,2.45,0])]],
  // the panels on each roof's front half, a little above its slope (.143)
  solar: [[3.61,4.24,-3.02],[3.95,4.88,-7.68]].map(([x,height,ridge]) => {
    const down = [0,-.5105,.8599], out = [0,.8599,.5105];
    return [out,[-3.315,3.315].flatMap(a => [.33,3.392].map(d =>
      [x+a,height+.143*out[1]+d*down[1],ridge+.143*out[2]+d*down[2]]))];
  }),
  grid: [
    block([meterBox.x-meterBox.halfWidth-.1,meterBox.y-meterBox.halfHeight-.1,0],
      [meterBox.x+meterBox.halfWidth+.1,meterBox.y+meterBox.halfHeight+.1,.11]),
    block([meterBox.x-.2,0,0],[meterBox.x+.2,meterBox.y,.12]),
    block([meterBox.x-.25,0,0],[meterBox.x+.25,.07,5.18]),
  ].map(corners => [FRONT,corners]),
  ...Object.fromEntries(packs.map(({ x, width, height },i) => [`battery${i+1}`,
    [[FRONT,block([x-width/2-.05,-.03,0],[x+width/2+.05,height+.07,packFront])]]])),
  window: [[FRONT,block([5.08,.65,0],[6.96,2.1,0])]],
  garage: [[SIDE,block([0,0,garageBay.centre-garageBay.width/2],[0,garageBay.height,garageBay.centre+garageBay.width/2])]],
};
// Where they are for this frame's camera (values, see project): by name, the convex outlines ([across, down] as shares
// of the frame) that make each up. The car (ev) shows only through the garage's doorway.
export function tapOutlines(values) {
  const flat = corners => hull(corners.map(p => project(p,values)));
  const facing = way => way.reduce((sum,v,i) => sum+v*values.eye[i],0)>0;
  const outlines = Object.fromEntries(Object.entries(TAPS).map(([name,parts]) =>
    [name,parts.filter(([way]) => facing(way)).map(([,corners]) => flat(corners))]));
  const car = flat(carBoxes(values.car).flatMap(([lo,hi]) => block(lo,hi)));
  outlines.ev = outlines.garage.map(doorway => within(car,doorway)).filter(shape => shape.length>2);
  return outlines;
}

const WALLBOX_GLIDE = 900;  // ms
const MIRROR_SLACK = .12;  // degrees the camera may turn and tilt before the floor's mirror is drawn again (render)
const LOST_LIMIT = 2500;  // ms: how long the browser may take to give a lost drawing context back (createEnergyScene, watch)
const FRAME_EARLY = 4;  // ms: how far ahead of its beat a frame is still drawn (sceneEngine, render)

// Filling a dashboard (state.fill): the card's own crop at full height, EXTEND metres in from the frame's left edge
// (only a little: the house framed at the left much as on the card, with room for the car's label at the box's left
// edge); right of the card's box the scene goes on as empty sky and ground, room for what the dashboard puts there. A frame taller than the card (a phone held upright) fills the same
// way upwards and downwards: the card's crop in the middle, more sky above and more ground below.
// values.box: the card's box, [left, width, top, height] as shares of the frame.
const CARD_ASPECT = 1170/1408, CARD_WIDTH = Math.max(10.05,CARD_ASPECT*11.83), CARD_TALL = CARD_WIDTH/CARD_ASPECT;
const CARD_TARGET = [3.55,2.36,0];
const EXTEND = .5, FILL_LEAD = EXTEND/CARD_TALL;  // metres; the same as a share of the frame's height
// The narrowest frame (width over height) that fills: the card's box and the strip left of it.
const FILL_ASPECT = (CARD_WIDTH+EXTEND)/CARD_TALL;
// The card lays its box out for fill by these (the scene's own names stay inside it in the build).
const FILL_SHAPE = { lead: FILL_LEAD, aspect: FILL_ASPECT };
function fillFrame(values, aspect) {
  const width = CARD_TALL*aspect, across = width/2-EXTEND-CARD_WIDTH/2;
  values.width = width;
  values.target = CARD_TARGET.map((v,i) => v+across*values.right[i]);
  values.box = [EXTEND/width,CARD_WIDTH/width,0,1];
}
// A frame narrower than the card's: the card's own crop (its width and target, as the scene has it there anyway),
// centred top to bottom.
function tallFrame(values, aspect) {
  const share = aspect/CARD_ASPECT;
  values.width = CARD_WIDTH;
  values.target = [...CARD_TARGET];
  values.box = [0,1,(1-share)/2,share];
}
// The card's box wherever a dashboard puts it (state.fillBox: [left, width, top, height] as shares of the frame, the
// box in the card's shape): the card's crop there, the scene going on all round it.
function boxFrame(values, aspect, [left,share,top,tall]) {
  const high = CARD_TALL/tall, wide = high*aspect, across = (left+share/2-.5)*wide, down = (top+tall/2-.5)*high;
  values.width = wide;
  values.target = CARD_TARGET.map((v,i) => v-across*values.right[i]+down*values.up[i]);
  values.box = [left,share,top,tall];
}
// A share of the frame to one of the card's box (fillFrame), for what the card lays over the scene.
const inBox = ([u,v], [left,share,top=0,tall=1]) => [(u-left)/share,(v-top)/tall];

// How far the solar line's elbow is lifted towards the camera at rest (model.js: .218 across, .09 up).
const ELBOW_LIFT = .321;

export const ANCHORS = {
  solar: [3.61,3.413,-1.347], solarSlid: [2.966,3.305,-1.165],
  home: [6.02,2.1,-.05],
  battery1: [.84,-.114,packFront], battery2: [2,-.114,packFront],
  // the pipe (y .033, about .065 thick) runs along z: straight below it on screen is straight down in y
  grid: [3.08,-.15,4.236], gridSlid: [3.08,-.15,2.596],
  ev: [0,2.252,-3.02],
};

// The wind for the rain and the snow, from the weather's ({ speed (m/s), from (degrees), gust }), read as the card's
// own weather reads it: push −1 to 1, a gale to the left or the right (windPush); storm 0 to 1, past a gale
// (windStorm).
export function windAim(wind) {
  return { push: windPush(wind), storm: windStorm(wind) };
}
// In still air the rain leans to the left, about 9°; a wind leans it its own way, as much more as it leans the
// picture's rain (RAIN_WIND, skies.js): about 21° in a gale, still mostly down. Snow drifts a little in still air,
// and a wind carries it across as it carries the picture's flakes (winter.js): a gale about 2.6 times as fast as it
// falls, a blizzard (storm 1) about six times, nearly level, and brings it down faster too.
export const RAIN_SLANT = .165, SNOW_DRIFT = .21;
// What the shader is told for a wind ({ push, storm, dir }: dir −1 to 1, the way it blows, eased): the lean of the
// rain or the drift of the snow (across for each unit down, + to the right), how fast the wind carries the snow across
// and how fast it falls (for each unit of still air's fall), and the wind's strength (0 to 1).
export function windDrive({ push, storm, dir }, snow) {
  const gale = Math.abs(push);
  if (!snow) return { lean: dir*(RAIN_SLANT+RAIN_WIND*gale), carry: 0, fall: 1, gale };
  const fall = 1+BLIZZARD_FALL*storm;
  return { lean: dir*SNOW_DRIFT, carry: dir*gale*(SNOW_CARRY+BLIZZARD_CARRY*storm)*fall, fall, gale };
}

// Only sets the driver to work: it builds several programs at once, as long as none is asked how it went, which is left
// to its first use.
function program(gl, vs, fs) {
  const id = gl.createProgram();
  const shaders = [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].map(([kind,code]) => {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(id,shader);
    return shader;
  });
  gl.linkProgram(id);
  let setters;
  function use(values) {
    setters ??= programUniforms(gl,id,shaders);
    gl.useProgram(id);
    for (const set of setters) set(values);
  }
  // Whether the browser has built it, seconds for a large one the first time; to use it before that holds up everything.
  // (true too where the browser won't say)
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  use.built = () => !!setters || !parallel || !!gl.getProgramParameter(id,parallel.COMPLETION_STATUS_KHR);
  return use;
}
function programUniforms(gl, id, shaders) {
  if (!gl.getProgramParameter(id,gl.LINK_STATUS))
    throw Error(shaders.map(shader => gl.getShaderInfoLog(shader)).find(log => log) || gl.getProgramInfoLog(id));
  for (const shader of shaders) gl.deleteShader(shader);
  gl.useProgram(id);
  const setters = [];
  for (let i=0; i<gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS); i++) {
    const info = gl.getActiveUniform(id,i);
    const name = info.name.replace("[0]","");
    const loc = gl.getUniformLocation(id,info.name);
    if (info.type===gl.SAMPLER_2D || info.type===gl.SAMPLER_2D_SHADOW)
      gl.uniform1i(loc, { noiseMap:0, mirror:1, shadowMap:2, lunarMap:3, stillMap:4, firCard:5, pastMap:6 }[name]);
    else if (info.type===gl.FLOAT_MAT3)
      setters.push(uniformSetter(name,(v) => gl.uniformMatrix3fv(loc,false,v)));
    else {
      const set = ({[gl.FLOAT]:gl.uniform1f, [gl.FLOAT_VEC2]:gl.uniform2fv,
        [gl.FLOAT_VEC3]:gl.uniform3fv, [gl.FLOAT_VEC4]:gl.uniform4fv})[info.type];
      setters.push(uniformSetter(name,(v) => set.call(gl,loc,v)));
    }
  }
  return setters;
}

// A program keeps its uniforms between draws, so each is sent to the GPU only when its value has changed since it was
// last sent (most hold still from frame to frame: the finishes, the light, the Sun): a frame then sends a few dozen
// calls rather than a couple of hundred. Kept as a copy, since some values are changed in place (values.moon).
export function uniformSetter(name, send) {
  let kept = null;
  return values => {
    const v = values[name];
    if (typeof v==="number") {
      if (kept===v) return;
      kept = v;
    } else if (v && typeof v.length==="number") {
      if (kept?.length===v.length) {
        let same = true;
        for (let i=0; i<v.length; i++) if (kept[i]!==Math.fround(v[i])) { same = false; break; }
        if (same) return;
        kept.set(v);
      } else kept = Float32Array.from(v);
    } else kept = null;  // not a value of its own: sent as it is, as before
    send(v);
  };
}

// The span of the house's indices that holds the power lines (every finish from "solar" on, model.js), [from, to).
// They may be see-through (alpha in surfaces.js: the grid's fades out towards the front), so they are drawn after the
// sky and the floor, over them; the rest is opaque and is drawn first.
export function linesSpan({ vertices, indices }) {
  const lines = Object.keys(finishes).indexOf("solar");
  let from = indices.length, to = indices.length;
  for (let i=0; i<indices.length; i+=3) if (vertices[indices[i]*9+8]>=lines) {
    from = Math.min(from,i);
    to = i+3;
  }
  return [from,to];
}

// The parts whose depth goes down before the house's colours (depthFirst): the arrays' glass and the frames, the
// nearest surfaces over most of what lies behind (roof, recesses). Any opaque parts give the same picture; these few
// spare most of the hidden shading for a quarter of the depth pass that all of them would cost.
const OCCLUDERS = ["glass","frame"];
export function occluders({ vertices, indices }) {
  const near = [], ids = OCCLUDERS.map(name => Object.keys(finishes).indexOf(name));
  for (let i=0; i<indices.length; i+=3)
    if (ids.includes(vertices[indices[i]*9+8])) near.push(indices[i],indices[i+1],indices[i+2]);
  return near;
}

// The blooms round the pulses' heads (bloomFragment): a strip for each head, laid out each frame. It is cut
// across its line every few centimetres from the bloom's nose back to the end of its tail, each cut square to the
// line as that is seen there, so the bloom follows the line round a bend (one flat shape pointed off the pipe just
// after one). Inside a bend tighter than the bloom is wide, neighbouring cuts would cross and the strip fold over
// itself into spikes, so there a cut ends where it meets its neighbour: the cuts fan out from the bend's middle.
// Each end of a cut is then moved along the line of sight onto a plane 4 cm in front of the tube's middle, parallel
// to the wall or the ground the tube runs on: in front of the tube, behind the fronts of the meter box and the
// packs. Per corner (BLOOM_STRIDE): its place (3), bloomVertex's place (4) and line (3).
// It runs on every frame of flowing power, so it makes nothing anew: the cuts (a, here, the middle, across the line as
// seen, the face's way out, the middle as seen, the reach to either side) and the two corners of each lie in cut and
// ends, and the triangles go into out ({ data, length }), whose data grows when it must.
const BLOOM_STRIDE = 10, BLOOM_CUTS = 16, solarLine = names.indexOf("solar");
const flowOf = { [solarLine]: 0, [names.indexOf("pack1")]: 1, [names.indexOf("pack2")]: 2, [names.indexOf("grid")]: 3 };
const CUTS = BLOOM_CUTS+3, CUT = 14, cut = new Float64Array(CUTS*CUT), ends = new Float64Array(CUTS*2*BLOOM_STRIDE);
const BLOOM_HEAD = (CUTS-1)*6*BLOOM_STRIDE, BLOOM_TURN = [0,1,3,0,3,2].map(corner => corner*BLOOM_STRIDE);
export function layBlooms(values, lit, out) {
  const [beat,cycle] = values.pulseBeat, { eye, right, up, lift } = values;
  out.length = 0;
  if (!(cycle>0)) return;
  for (const { id, lane, path, us, across, width, scale } of lit) {
    const home = !(id in flowOf), way = Math.sign(home ? values.homePulse : values.flow[flowOf[id]]);
    if (!way) continue;
    const reach = width/2+2*GLOW_REACH, last = us.at(-1), tail = 2.5*reach+.06, nose = reach/1.8;
    // A head is where the pulse's distance behind it is 0 (wirePulse): every cycle along the line. One running
    // away from the meter box is behind by its wait in the box (model.js, BOX_CROSS).
    const first = way>0 ? ((beat-BOX_CROSS*scale)%cycle+cycle)%cycle : cycle-beat;
    for (let u = first; u<=last; u += cycle) {
      let count = 0, sx = 0, sy = 0;
      for (let step=0; step<CUTS; step++) {
        const a = step<3 ? nose*(1-step/2) : -tail*(step-2)/BLOOM_CUTS;  // metres ahead of the head
        const here = u+way*a*scale;
        // Where the line is at this U, and which of its lengths that is on.
        let i = 1;
        while (i<us.length-1 && us[i]<here) i++;
        const p = path[i-1], q = path[i], f = (here-us[i-1])/(us[i]-us[i-1] || 1);  // past either end, straight on
        let x = p[0]+(q[0]-p[0])*f, y = p[1]+(q[1]-p[1])*f, z = p[2]+(q[2]-p[2])*f;
        if (home) y += values.houseY[lane];
        else if (id===solarLine && y>2.05) { x += lift[0]; y += lift[1]; z += lift[2]; }
        const lx = (q[0]-p[0])*way, ly = (q[1]-p[1])*way, lz = (q[2]-p[2])*way;  // the way the pulse runs here
        const seenX = lx*right[0]+ly*right[1]+lz*right[2], seenY = lx*up[0]+ly*up[1]+lz*up[2], span = Math.hypot(seenX,seenY);
        // across the line as it is seen (seen end on: as at the cut before)
        if (span>1e-4) { sx = -seenY/span; sy = seenX/span; }
        if (!sx && !sy) continue;
        // out of the tube's face, towards the eye
        const nx = ly*across[2]-lz*across[1], ny = lz*across[0]-lx*across[2], nz = lx*across[1]-ly*across[0];
        const size = Math.hypot(nx,ny,nz)*Math.sign(nx*eye[0]+ny*eye[1]+nz*eye[2] || 1), k = CUT*count++;
        cut[k] = a; cut[k+1] = here;
        cut[k+2] = x; cut[k+3] = y; cut[k+4] = z;
        cut[k+5] = sx; cut[k+6] = sy;
        cut[k+7] = nx/size; cut[k+8] = ny/size; cut[k+9] = nz/size;
        cut[k+10] = x*right[0]+y*right[1]+z*right[2]; cut[k+11] = x*up[0]+y*up[1]+z*up[2];
        cut[k+12] = cut[k+13] = reach;
      }
      // Where a cut meets the one before it, on the picture: neither reaches further that side.
      for (let q=CUT; q<count*CUT; q+=CUT) {
        const p = q-CUT, dx = cut[q+10]-cut[p+10], dy = cut[q+11]-cut[p+11];
        const turn = cut[p+6]*cut[q+5]-cut[p+5]*cut[q+6];
        if (Math.abs(turn)<1e-5) continue;
        const far = (cut[q+5]*dy-cut[q+6]*dx)/turn, near = (cut[p+5]*dy-cut[p+6]*dx)/turn;
        if (far*near<=0) continue;
        const side = far>0 ? 13 : 12;
        cut[p+side] = Math.min(cut[p+side],Math.abs(far));
        cut[q+side] = Math.min(cut[q+side],Math.abs(near));
      }
      for (let n=0; n<count*2; n++) {
        const k = (n>>1)*CUT, e = n*BLOOM_STRIDE, c = n&1 ? cut[k+13] : -cut[k+12];
        const ox = (right[0]*cut[k+5]+up[0]*cut[k+6])*c, oy = (right[1]*cut[k+5]+up[1]*cut[k+6])*c;
        const oz = (right[2]*cut[k+5]+up[2]*cut[k+6])*c, nx = cut[k+7], ny = cut[k+8], nz = cut[k+9];
        const t = (.04-(ox*nx+oy*ny+oz*nz))/Math.max(eye[0]*nx+eye[1]*ny+eye[2]*nz,.05);
        ends[e] = cut[k+2]+ox+eye[0]*t; ends[e+1] = cut[k+3]+oy+eye[1]*t; ends[e+2] = cut[k+4]+oz+eye[2]*t;
        ends[e+3] = cut[k]; ends[e+4] = c; ends[e+5] = reach; ends[e+6] = cut[k+1];
        ends[e+7] = u-way*.5; ends[e+8] = lane; ends[e+9] = id;
      }
      if (out.length+BLOOM_HEAD>out.data.length) {
        const data = new Float32Array(2*out.data.length+BLOOM_HEAD);
        data.set(out.data);
        out.data = data;
      }
      for (let k=0; k<count-1; k++) for (const corner of BLOOM_TURN) {
        const e = k*2*BLOOM_STRIDE+corner;
        for (let n=0; n<BLOOM_STRIDE; n++) out.data[out.length++] = ends[e+n];
      }
    }
  }
}

// Where the lens ghosts (GHOSTS, optics) can show, in the frame's pixels: [x, y from the foot, width, height]. Each
// pass adds all of them, so boxes that overlap are merged, or their overlap would be lit twice.
export function ghostBoxes({ size: [w,h], disc, skyShift }) {
  const across = 1.204*w/h;  // a picture unit across, in picture units down
  const ox = disc[0]+skyShift[0], oy = disc[1]+skyShift[1];
  const boxes = [];  // [left, top, right, bottom]
  for (const [at,r] of GHOSTS) {
    const x = ox+at*(.5-ox), y = oy+at*(.548-oy);
    let box = [Math.floor((x-r/across)*w)-2,Math.floor((y-r)*h/1.204)-2,Math.ceil((x+r/across)*w)+2,Math.ceil((y+r)*h/1.204)+2];
    for (let i=boxes.length; i--;) {
      const b = boxes[i];
      if (b[0]<box[2] && box[0]<b[2] && b[1]<box[3] && box[1]<b[3]) {
        boxes.splice(i,1);
        box = [Math.min(b[0],box[0]),Math.min(b[1],box[1]),Math.max(b[2],box[2]),Math.max(b[3],box[3])];
        i = boxes.length;  // the larger box may now meet one already passed
      }
    }
    boxes.push(box);
  }
  return boxes.map(([left,top,right,bottom]) => [left,h-bottom,right-left,bottom-top]);
}

function renderer(gl, { lunar, stars }, routes) {
  // Each detail level's own shaders (DETAIL and MIRROR in them), made the first time it draws.
  const variants = [];
  function programs({ level, mirror }) {
    const define = (code, more = "") => code.replace("#version 300 es",
      `#version 300 es\n#define DETAIL ${level}\n#define MIRROR ${mirror.toFixed(3)}${more}`);
    // The power lines and the opaque rest in shaders of their own: the lines' cuts parts off (discard), which costs a
    // phone's GPU its hidden surfaces wherever a shader may do it.
    return variants[level] ??= {
      house: program(gl,vertex,define(surface,"\n#define LINES 0")),
      lines: program(gl,vertex,define(surface,"\n#define LINES 1")),
      fir: [0,1].map(growing => {
        let made;
        return values => (made ??= program(gl,firVertex,define(firFragment,`\n#define GROWING ${growing}`)))(values);
      }),
      sky: program(gl,screenVertex,define(environment)),
      overlay: program(gl,screenVertex,define(optics)),
    };
  }
  const painted = {};  // each car's shader, made the first time it is in the garage
  const carPaint = car => painted[car] ??= program(gl,vertex,carSurface(car));
  const starlight = program(gl,starVertex,starFragment);
  const shadow = program(gl,shadowVertex,depthOnly);
  const depthPass = program(gl,vertex,depthOnly);
  function vertexArray(vertices) {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    for (const [i,count,offset] of [[0,3,0],[1,3,3],[2,2,6],[3,1,8]]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,count,gl.FLOAT,false,36,offset*4);
    }
    return array;
  }
  // The house with the car that is in its garage: each car's made the first time it is drawn, and kept.
  const houses = {};
  let mesh, vao, all, from, to, near, parked;
  function houseWith(car) {
    return houses[car] ??= (() => {
      const mesh = houseMesh(routes,car), near = occluders(mesh), vao = vertexArray(mesh.vertices);
      const vertices = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,Uint16Array.from([...mesh.indices,...near]),gl.STATIC_DRAW);  // the occluders after
      gl.bindVertexArray(null);
      const spots = tailLamp(car).slice(0,LAMP_SPOTS), { rearAxle, frontAxle, wheelRadius } = cars[car];
      return { mesh, near, vao, vertices, plug: 1, all: mesh.indices.length, span: linesSpan(mesh),
        axles: [rearAxle,frontAxle,wheelRadius], spots: spots.length,
        lampSpots: Array.from({ length: LAMP_SPOTS },(_,i) => spots[i] ?? [0,0,0]).flat() };
    })();
  }
  // plug: where its charging cable's is (model.js, cablePath).
  function parkCar(car = "sedan", plug = 1) {
    parked = houseWith(car);
    ({ mesh, near, vao, all, span: [from,to] } = parked);
    if (parked.plug===plug) return;
    parked.plug = plug;
    gl.bindBuffer(gl.ARRAY_BUFFER,parked.vertices);
    gl.bufferSubData(gl.ARRAY_BUFFER,mesh.cable.from*4,layCable(mesh,car,plug));
  }
  // Another car made ready before it is needed: its mesh, its shader and its lamps'. Returns whether it is.
  const fetched = new Set();
  function fetch(car) {
    lampProgram ??= program(gl,lampVertex,lampFragment);
    if (!fetched.has(car) && carPaint(car).built() && lampProgram.built()) fetched.add(car);
    houseWith(car);
    return fetched.has(car);
  }
  // Every car's shader set to work beforehand, so that whichever is chosen next need not be waited for.
  function warm() {
    lampProgram ??= program(gl,lampVertex,lampFragment);
    for (const car of Object.keys(cars)) carPaint(car);
  }
  // The glow round its lamps as they burn (lampVertex), over everything opaque.
  let lampProgram, lampArray;
  function drawLamps(values, pass) {
    if (!(values.lamps[0]+values.lamps[1]>.004) || !values.opening) return;
    lampArray ??= gl.createVertexArray();
    values.pass = pass;
    lampProgram(values);
    gl.bindVertexArray(lampArray);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    gl.drawArrays(gl.TRIANGLES,0,6*parked.spots);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
  }
  // The power lines' halos (glowVertex): their own ribbons, indices and program, made the first time one is drawn.
  let halo, haloProgram;
  // Only the lines carrying a pulse now: a house lane that is laid, battery 2 when it is there.
  function drawGlow(values) {
    const lit = mesh.glowSpans.filter(({ id, lane }) => id in flowOf
      ? values.flow[flowOf[id]] && (id!==names.indexOf("pack2") || values.pack2)
      : values.homePulse && values.houseY[lane]);
    if (!lit.length) return;
    if (!halo) {
      haloProgram = program(gl,glowVertex,glowFragment);
      halo = gl.createVertexArray();
      gl.bindVertexArray(halo);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,mesh.glow,gl.STATIC_DRAW);
      // middle, way along, U and V, material, place in the halo, wide side, back (model.js, ribbon)
      for (const [i,count,offset] of [[0,3,0],[1,3,3],[2,2,12],[3,1,14],[4,2,15],[5,3,6],[6,3,9]]) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,count,gl.FLOAT,false,GLOW_STRIDE*4,offset*4);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.glowIndices,gl.STATIC_DRAW);
    }
    haloProgram(values);
    gl.bindVertexArray(halo);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE);
    for (const { start, count } of lit) gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,start*2);
    drawBlooms(values,lit);  // over the tubes
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
  }
  let bloomProgram, bloomArray, bloomBuffer;
  const blooms = { data: new Float32Array(4*BLOOM_HEAD), length: 0 };
  function drawBlooms(values, lit) {
    layBlooms(values,lit,blooms);
    if (!blooms.length) return;
    if (!bloomProgram) {
      bloomProgram = program(gl,bloomVertex,bloomFragment);
      bloomArray = gl.createVertexArray();
      bloomBuffer = gl.createBuffer();
      gl.bindVertexArray(bloomArray);
      gl.bindBuffer(gl.ARRAY_BUFFER,bloomBuffer);
      for (const [i,count,offset] of [[0,3,0],[1,4,3],[2,3,7]]) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,count,gl.FLOAT,false,BLOOM_STRIDE*4,offset*4);
      }
    }
    bloomProgram(values);
    gl.bindVertexArray(bloomArray);
    gl.bindBuffer(gl.ARRAY_BUFFER,bloomBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,blooms.data,gl.DYNAMIC_DRAW,0,blooms.length);
    gl.drawArrays(gl.TRIANGLES,0,blooms.length/BLOOM_STRIDE);
  }
  // The fir, whole or coarse (model.js, firMesh), its triangles nearest first from the resting camera.
  const firs = [];
  let strand, firShadow;
  function drawFir(coarse = false) {
    const fir = firs[+coarse] ??= (() => {
      const array = gl.createVertexArray(), data = packFir(firMesh(coarse),restingEye);
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0,4,gl.SHORT,true,FIR_STRIDE,0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1,4,gl.INT_2_10_10_10_REV,true,FIR_STRIDE,8);
      return { array, count: data.byteLength/FIR_STRIDE };
    })();
    gl.bindVertexArray(fir.array);
    gl.drawArrays(gl.TRIANGLES,0,fir.count);
    gl.bindVertexArray(null);
  }
  function shadeFir(shaders,values,pass) {
    if (!values.festive) return;
    values.pass = pass;
    gl.enable(gl.DEPTH_TEST);
    shaders.fir[+(values.festive<1)](values);
    drawFir(pass<0);
    gl.disable(gl.DEPTH_TEST);
  }
  // The fir on Low (firCardVertex, surfaces.js): its picture is taken from the real one, anti-aliased, and again only
  // when its light changes or the camera has turned FIR_TURN degrees from where it was taken.
  const FIR_TURN = 2, CARD_SIZE = [320,480];
  const FIR_LIGHT = ["source","sun","day","light","colours","lying","fog","festive","strandRun"];
  let card;
  function takeFirCard(shaders, values) {
    if (!card) {
      const picture = texture(5,gl.LINEAR_MIPMAP_LINEAR), [cw,ch] = CARD_SIZE;
      gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(ch))+1,gl.RGBA8,cw,ch);
      gl.activeTexture(gl.TEXTURE1);
      const count = Math.min(4,gl.getParameter(gl.MAX_SAMPLES)), [taken,drawn] = [gl.createFramebuffer(),gl.createFramebuffer()];
      gl.bindFramebuffer(gl.FRAMEBUFFER,taken);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,picture,0);
      gl.bindFramebuffer(gl.FRAMEBUFFER,drawn);
      for (const [format,place] of [[gl.RGBA8,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT16,gl.DEPTH_ATTACHMENT]]) {
        const buffer = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER,buffer);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER,count,format,cw,ch);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,place,gl.RENDERBUFFER,buffer);
      }
      card = { taken, drawn, program: program(gl,firCardVertex,firCardFragment), array: gl.createVertexArray(), key: "" };
    }
    const { eye, right, up } = values;
    const lit = FIR_LIGHT.map(name => values[name]).join();
    const turned = !card.eye || eye[0]*card.eye[0]+eye[1]*card.eye[1]+eye[2]*card.eye[2]<Math.cos(radians(FIR_TURN));
    if (card.key===lit && !turned) return;
    card.key = lit;
    card.eye = eye;
    const [cw,ch] = CARD_SIZE, { width, below, above } = FIR_CARD;
    gl.bindFramebuffer(gl.FRAMEBUFFER,card.drawn);
    gl.viewport(0,0,cw,ch);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    shadeFir(shaders,{ ...values, size: CARD_SIZE, width, target: firBase.map((v,i) => v+up[i]*(above-below)/2) },1);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,card.taken);
    gl.blitFramebuffer(0,0,cw,ch,0,0,cw,ch,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.activeTexture(gl.TEXTURE5);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE1);
  }
  function drawFirCard(values) {
    gl.enable(gl.DEPTH_TEST);
    gl.bindVertexArray(card.array);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);  // its edges carry their colour already weighed by how much they cover
    for (const cut of [0,1]) {
      values.cut = cut;
      gl.depthMask(!!cut);
      gl.colorMask(!cut,!cut,!cut,!cut);
      card.program(values);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
    gl.colorMask(true,true,true,true);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
  }
  let icicles;
  function drawIcicles(values, pass) {
    if (!icicles) {
      const { vertices, indices } = icicleMesh();
      icicles = { count: indices.length, array: gl.createVertexArray(), program: program(gl,icicleVertex,icicleFragment) };
      gl.bindVertexArray(icicles.array);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
      for (const [at,count,from] of [[0,3,0],[1,4,3],[2,1,7]]) {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at,count,gl.FLOAT,false,4*ICICLE_STRIDE,4*from);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    }
    values.pass = pass;
    icicles.program(values);
    gl.enable(gl.DEPTH_TEST);
    gl.bindVertexArray(icicles.array);
    gl.drawElements(gl.TRIANGLES,icicles.count,gl.UNSIGNED_SHORT,0);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
  }
  function drawLights(values, viewportWidth) {
    strand ??= program(gl,strandVertex,strandFragment);
    values.strandWidth = viewportWidth;
    strand(values);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.drawArrays(gl.LINE_STRIP,0,cableVertices);
    gl.drawArrays(gl.POINTS,cableVertices,bulbCount);
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
  }
  const starArray = gl.createVertexArray();
  gl.bindVertexArray(starArray);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,stars,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);
  gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);
  gl.bindVertexArray(null);

  function texture(unit,filter) {
    gl.activeTexture(gl.TEXTURE0+unit);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
    if (unit) for (const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    return tex;
  }
  texture(0,gl.LINEAR);
  let seed = 7291;
  const noise = Uint8Array.from({length:128*128}, () => (seed = seed*16807%2147483647) & 255);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,128,128,0,gl.RED,gl.UNSIGNED_BYTE,noise);
  texture(3,gl.LINEAR_MIPMAP_LINEAR);
  if (lunar) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,lunar);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([150,150,150,255]));
  gl.generateMipmap(gl.TEXTURE_2D);

  const sunDepth = texture(2,gl.LINEAR);
  const sunBuffer = gl.createFramebuffer();
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT16,1024,1024);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,sunBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,sunDepth,0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  // The indices from a to b by what moves together (shaders.js, moveCar): the house, the car's body and its wheels.
  function byPart(values, [a,b], draw) {
    const { paint, wheels } = mesh;
    [[a,Math.min(b,paint)],[Math.max(a,paint),Math.min(b,wheels)],[Math.max(a,wheels),b]].forEach(([start,end],part) => {
      if (end<=start) return;
      values.part = part;
      draw(start,end);
    });
    values.part = 0;
  }
  let lastSun, lastShadowDoor, lastFir, lastPack2, lastPanels, lastCar;
  function updateShadow(values) {
    const car = [values.car,values.plug,...values.ride].join();
    if (!values.sun || lastFir===values.festive && lastPack2===values.pack2 && lastPanels===values.panels && lastCar===car
      && lastShadowDoor===values.rollers && lastSun?.every((v,i) => v===values.source[i])) return;
    lastFir = values.festive;
    lastPack2 = values.pack2;
    lastPanels = values.panels;
    lastCar = car;
    lastSun = values.source;
    lastShadowDoor = values.rollers;
    gl.bindFramebuffer(gl.FRAMEBUFFER,sunBuffer);
    gl.viewport(0,0,1024,1024);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.3,2);
    gl.bindVertexArray(vao);
    byPart(values,[0,mesh.flatEnd],(start,end) => {
      shadow(values);
      gl.drawElements(gl.TRIANGLES,end-start,gl.UNSIGNED_SHORT,start*2);
    });
    if (values.festive) {
      firShadow ??= program(gl,firShadowVertex,depthOnly);
      firShadow(values);
      drawFir();
    }
    gl.bindVertexArray(null);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.disable(gl.DEPTH_TEST);
  }

  // Resolve sub-pixel coverage before blurring the reflection. Thin highlights
  // and LED strips then contribute continuously, even between texel centres.
  const samples = Math.min(4,gl.getParameter(gl.MAX_SAMPLES));
  const reflection = texture(1,gl.LINEAR_MIPMAP_LINEAR);
  const resolved = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,resolved);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,reflection,0);
  const fbo = gl.createFramebuffer();
  const colour = gl.createRenderbuffer();
  const depth = gl.createRenderbuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  gl.bindRenderbuffer(gl.RENDERBUFFER,colour);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,colour);
  gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  let rw, rh;
  // spans: [from, to) of the indices, drawn in turn
  function drawHouse(house,values,pass,...spans) {
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.frontFace(pass>0 ? gl.CCW : gl.CW);
    gl.bindVertexArray(vao);
    values.pass = pass;
    house(values);
    for (const [start,end] of spans)
      if (end>start) gl.drawElements(gl.TRIANGLES,end-start,gl.UNSIGNED_SHORT,start*2);
    gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
  }
  // The opaque house and its car, which has a shader of its own (model.js, paint), by their spans.
  function drawSolid(shaders,values,pass,...spans) {
    const start = mesh.paint;
    drawHouse(shaders.house,values,pass,...spans.map(([a,b]) => [a,Math.min(b,start)]));
    const paint = carPaint(values.car);
    // (with the garage shut too, drawing nothing: its shader is then ready before the shutter first goes up)
    paint(values);
    for (const [a,b] of spans) byPart(values,[Math.max(a,start),b],(from,to) => drawHouse(paint,values,pass,[from,to]));
  }
  // The occluders' depth alone first, a little further off. The mesh lies some three deep where the arrays are, and
  // what they hide is then not worked out; the nearest surface still passes, and of equally near ones the first drawn,
  // as before.
  function depthFirst(values,pass) {
    gl.colorMask(false,false,false,false);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(0,16);
    drawHouse(depthPass,values,pass,[all,all+near.length]);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.colorMask(true,true,true,true);
  }
  // The still part of the picture, kept: all but the power lines, the glow round their pulses and the rain, the snow or
  // the lens ghosts over it. The frames between two whole ones (sceneEngine, render) copy it and draw those afresh.
  let stillMap, stillBuffer, still, sw, sh, blits;
  function keepStill(values,w,h) {
    if (sw!==w || sh!==h) {
      if (stillMap) gl.deleteTexture(stillMap);
      stillMap = texture(4,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGB8,w,h);
      gl.activeTexture(gl.TEXTURE1);
      stillBuffer ??= gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER,stillBuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,stillMap,0);
      [sw,sh] = [w,h];
    }
    // Straight into the texture where the canvas is of its format (WebGL 2 asks that of an anti-aliased one): a third
    // cheaper than a copy, which is resolved first. Whether it is, the first one says: no error, and the frame's
    // middle the same in both.
    if (blits!==false) {
      if (blits==null) while (gl.getError()!==gl.NO_ERROR && !gl.isContextLost());
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,stillBuffer);
      gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      if (blits==null) {
        const [there,here] = [null,stillBuffer].map(buffer => {
          const middle = new Uint8Array(4);
          gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
          gl.readPixels(w>>1,h>>1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,middle);
          return middle;
        });
        blits = gl.getError()===gl.NO_ERROR && [0,1,2].every(i => Math.abs(there[i]-here[i])<3);
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    if (!blits) {
      gl.activeTexture(gl.TEXTURE4);
      gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
      gl.activeTexture(gl.TEXTURE1);
    }
    drawStill(values);  // the lines go over the very same picture as in the frames that copy it, or their edges would flicker
  }
  function drawStill(values) {
    still ??= program(gl,screenVertex,stillFragment);
    gl.disable(gl.BLEND);
    still(values);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);
  }
  // The still part back, with the depth of what may hide a line laid again under it (no shading: next to nothing). Not
  // the fir's: it never stands before a line from where the lines show (lineFade; test/scene-detail.test.mjs).
  function layStill(values,...spans) {
    drawStill(values);
    gl.colorMask(false,false,false,false);
    for (const span of spans) byPart(values,span,(from,to) => drawHouse(depthPass,values,1,[from,to]));
    gl.colorMask(true,true,true,true);
  }
  // The frame just drawn, held as the last look of the scene; drawPast lays it over a frame of the new one, as strong
  // as values.veil says.
  let pastMap, past, pw, ph;
  function hold(w,h) {
    if (pw!==w || ph!==h) {
      if (pastMap) gl.deleteTexture(pastMap);
      pastMap = texture(6,gl.NEAREST);
      gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGB8,w,h);
      [pw,ph] = [w,h];
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.activeTexture(gl.TEXTURE6);
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,w,h);
    gl.activeTexture(gl.TEXTURE1);
  }
  function drawPast(values) {
    past ??= program(gl,screenVertex,pastFragment);
    past(values);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  // keep: hold on to the still part of this frame; reuse: take it from the last frame that did, instead of drawing it;
  // mirrored: draw the floor's mirror afresh, or leave it as it was last drawn.
  return Object.assign(render, { hold, fetch, warm });
  function render(values, detail, { keep = false, reuse = false, mirrored = true } = {}) {
    parkCar(values.car,values.plug);
    values.axles = parked.axles;
    values.lampSpots = parked.lampSpots;
    values.backing = BACKING[values.car];
    values.carShadow = cars[values.car].shadow ?? [2.72,2.12,.89];
    values.part = 0;
    values.lineLag = mesh.lineLag;  // the pulses' wait in the meter box (surfaces.js, wirePulse)
    values.homeLag = mesh.homeLag;
    const [w,h] = values.size;
    const end = values.opening ? mesh.flatEnd : mesh.interior;
    const shaders = programs(detail), { lines, sky, overlay } = shaders;
    carPaint(values.car);  // under way with the rest
    const opaque = values.opening && detail.level<2 ? [[0,from],[to,mesh.wheels],[mesh.flatEnd,all]] : [[0,from],[to,end]];
    if (reuse && sw===w && sh===h) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.viewport(0,0,w,h);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      layStill(values,...opaque);
      return drawMoving();
    }
    updateShadow(values);
    const flatFir = detail.flatFir && !!values.festive;
    if (flatFir) takeFirCard(shaders,values);
    if (detail.mirror && (mirrored || !rw)) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      // Whole 8-texel blocks keep the first three mip levels aligned.
      const scale = Math.min(.65,512/w,384/h)*detail.mirror;
      const aligned = n => 8*Math.ceil(n*scale/8);
      if (rw!==aligned(w) || rh!==aligned(h)) {
        rw = aligned(w);
        rh = aligned(h);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,rw,rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.bindRenderbuffer(gl.RENDERBUFFER,colour);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.RGBA8,rw,rh);
        gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,gl.DEPTH_COMPONENT16,rw,rh);
      }
      gl.viewport(0,0,rw,rh);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      drawSolid(shaders,values,-1,[0,from],[to,end]);
      drawLamps(values,-1);
      shadeFir(shaders,values,-1);
      drawHouse(lines,values,-1,[from,to]);
      if (values.icicles>0) drawIcicles(values,-1);
      if (strung(values.strandRun)) drawLights(values,rw);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,resolved);
      gl.blitFramebuffer(0,0,rw,rh,0,0,rw,rh,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.viewport(0,0,w,h);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    // The opaque house first, unblended (its alpha is 1). The sky and the stars then lie at the far plane, behind its
    // depth, and are worked out only where it leaves them open: the same picture, with the sky's shading spared under
    // the house.
    depthFirst(values,1);
    gl.disable(gl.BLEND);
    drawSolid(shaders,values,1,...opaque);
    if (!flatFir) shadeFir(shaders,values,1);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.depthRange(1,1);
    sky(values);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);
    if (values.horizon && values.day<.52 && values.cover<1) {
      starlight(values);
      gl.blendFunc(gl.ONE,gl.ONE);
      gl.bindVertexArray(starArray);
      gl.drawArrays(gl.POINTS,0,stars.length/5);
      gl.bindVertexArray(null);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.depthRange(0,1);
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    gl.disable(gl.DEPTH_TEST);
    drawLamps(values,1);
    if (flatFir) drawFirCard(values);
    if (values.icicles>0) drawIcicles(values,1);
    if (strung(values.strandRun)) drawLights(values,w);
    if (keep) keepStill(values,w,h);
    drawMoving();

    // What moves at the full rate: the power lines, their pulses' glow, and the rain, the snow or the lens ghosts.
    function drawMoving() {
      drawHouse(lines,values,1,[from,to]);
      // The pulses' halos, over the lines' depth: hidden inside the tubes and behind the meter box and the packs.
      if (values.lineFade>0 && detail.level<2) drawGlow(values);  // not on Low
      if (values.sun>.4 && values.flare>0) {
        if (detail.ghosts) {
          gl.blendFunc(gl.ONE,gl.ONE);
          overlay(values);
          gl.enable(gl.SCISSOR_TEST);
          for (const box of ghostBoxes(values)) {
            gl.scissor(...box);
            gl.drawArrays(gl.TRIANGLES,0,3);
          }
          gl.disable(gl.SCISSOR_TEST);
          gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        }
      } else if (values.wet || values.snow*values.snowfall) {
        overlay(values);
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
      if (values.veil>0) drawPast(values);
    }
  }
}

// Turned or tilted far past the pointer's parallax (degrees from the resting view), the power lines fade away (and the
// card's labels with them).
const lineFade = (yaw, pitch) => (1-smooth(16,30,Math.abs(yaw)))*(1-smooth(16,30,Math.abs(pitch)));

// The frame's camera for a turn, tilt and zoom (degrees, degrees, a factor) and a size in pixels, into values: its
// axes (orient), its size, how far the sky slides with the turn, the width of the model it shows and its target, and
// where the card's box lies in it (values.box: fillFrame, tallFrame, boxFrame). Returns how wide the frame is for the
// sky's arc (arcFor: 0 where the Sun and the Moon keep to the card's box, boxed) and how far the view is zoomed from
// its frame's own (|ln| of the widths: the zoom, or state.width in the card's own crop).
export function cameraFrame(values, state, size, yaw, pitch, zoom) {
  orient(values,45+yaw,state.elevation+pitch);
  values.size = size;
  const aspect = size[0]/size[1];
  values.skyShift = [-.36*radians(yaw)/(1.204*aspect),-.36*radians(pitch)];
  // Ease from the card's close crop to a view centred on both buildings.
  const wide = smooth(1170/1408,1.405,aspect);
  let framed = Math.max(10.05,aspect*(11.83-.56*wide));
  values.width = state.width ?? framed;
  values.target = state.target ?? [3.55,2.36,-5.33*wide];
  values.box = [0,1,0,1];
  const placed = state.fill && state.fillBox?.length===4, tall = state.fill && aspect<CARD_ASPECT;
  const boxed = !!(placed || state.fill && aspect>FILL_ASPECT || tall);
  if (boxed) {
    if (placed) boxFrame(values,aspect,state.fillBox);
    else if (tall) tallFrame(values,aspect);
    else fillFrame(values,aspect);
    framed = values.width;
  }
  // Zoomed about the frame's middle; the card's box stays where it is on the page, its parts moving within it.
  values.width /= zoom;
  return { wide: boxed ? 0 : wide, boxed, zoomed: Math.abs(Math.log(framed/values.width)) };
}

// The way to the eye of the camera at rest (orient, defaults.elevation).
const restingEye = (() => { const v = {}; orient(v,45,defaults.elevation); return v.eye; })();

// ---- The engine: what draws the scene
// The renderer, the readings' animation, the shutter, the wind and the wallbox, paced frame by frame. It runs in a
// worker of its own, the canvas handed over to it (sceneWorker), so nothing the page does holds up a frame: its
// layout, other cards redrawing, new readings, the labels. Where the browser cannot draw WebGL 2 in a worker it runs
// on the page itself. Either way the page (createEnergyScene) tells it all it needs in messages (receive):
//   state   { patch }: the readings and the look, as given to the scene's update
//   camera  { camera: { yaw, pitch, zoom, settled } }: the turn and tilt (degrees) and zoom now, and whether the turn
//           has come to rest (the wallbox is placed then)
//   size    { width, height }: the picture's pixels
//   show    { visible, still }: seen on the page (on the screen, the page shown, not paused); reduced motion
//   capture { width, height }: a frame drawn now, back as a picture that size (in a worker)
//   destroy
// and it answers with post: progress { f }, ready { ready }, failed, captured { bitmap }.
// init: { state, routes, size, camera, visible, still, origin (the page's time origin), assets (sceneBytes) }.
// Null where it cannot draw WebGL 2.
export function sceneEngine(canvas, post, init) {
  const gl = canvas.getContext("webgl2",{alpha:false,antialias:true,powerPreference:"low-power"});
  if (!gl) return null;
  // Frames as the display shows them; a worker with no requestAnimationFrame of its own keeps time by the clock.
  const nextFrame = typeof requestAnimationFrame==="function" ? requestAnimationFrame : f => setTimeout(() => f(performance.now()),16);
  const dropFrame = typeof cancelAnimationFrame==="function" ? cancelAnimationFrame : clearTimeout;
  // The time now: on the page the picture's own (its animations' timeline), in a worker the clock it shares with it.
  const clock = typeof document==="object" && document.timeline
    ? () => document.timeline.currentTime ?? performance.now() : () => performance.now();
  let draw = null, loaded = null, gone = false;
  const state = { ...defaults, ...init.state };
  // The car in the garage, which another one chosen sends off first (valet.js); what is drawn is the one that is there.
  const lookNow = () => ({ car: sceneCar(state.car), carPaint: state.carPaint, carFinish: state.carFinish });
  const valet = carValet(lookNow(),car => cars[car].wheelRadius);
  const seen = () => uniforms({ ...state, ...valet.look, ev: valet.charging || state.ev==null ? state.ev : 0 });
  const shutterUp = () => !!state.garage || valet.busy;
  let there = valet.look, charging = true, rodeAt = 0;
  let values = seen(), frame = 0, last = 0, due = 0, time = 0;
  let visible = !!init.visible, still = !!init.still, size = init.size ?? [0,0];
  if (size[0] && size[1]) { canvas.width = size[0]; canvas.height = size[1]; }
  let cam = { yaw: 0, pitch: 0, zoom: 1, settled: true, ...init.camera }, turned = false, dirty = true;
  let drawn = 0, whole = 0;  // frames drawn, and those of them drawn whole (stats)
  let kept = false, stillDue = 0;  // whether the renderer holds the still part of the picture, and until when it does
  let mirror = { due: 0 };  // the camera the floor's mirror was last drawn for, and until when it does
  // The page's clock (the readings' beatStart) to this one's: the pulses keep the picture's beat wherever they draw.
  const offset = (init.origin ?? performance.timeOrigin)-performance.timeOrigin;
  const animateFlow = flowAnimator();
  let fading = false;
  // Keep the travel clock separate from the weather and readings. A second
  // tap reverses from the last position, even in an otherwise idle scene.
  let travel, doorTime = 0, rollers = shutterPose(0), openedAt = null;
  const previewCable = now => values.evBox>.5 && values.ev == null && !valet.busy && openedAt!=null && now-openedAt<5000 && !still;
  function moveDoor(now) {
    const goal = shutterUp() ? 1 : 0;
    const delta = Math.max(0,now-doorTime)/1800;
    const next = still || travel==null ? goal :
      goal ? Math.min(1,travel+delta) : Math.max(0,travel-delta);
    if (next!==travel) rollers = shutterPose(next);
    travel = next;
    if (travel<1) openedAt = null;
    else openedAt ??= now;
    doorTime = now;
  }
  // The car on its way, if one is; what is drawn follows it.
  function moveCars(now) {
    const riding = valet.busy;
    if (riding) {
      const ready = draw.fetch(lookNow().car);
      if (still) valet.settle();
      else valet.drive(rodeAt ? Math.max(0,now-rodeAt)/1000 : 0,{ open: travel===1, ready, cable: values.evBox>.5, away: driveOut(cameraNow()) });
      rodeAt = now;
      if (!valet.busy) {
        rodeAt = 0;
        openedAt = travel===1 ? now : null;  // the connection traced again, with no meter to tell
      }
    }
    if (there!==valet.look || charging!==valet.charging) {
      there = valet.look;
      charging = valet.charging;
      values = seen();
    }
    return riding;
  }
  function cameraNow() {
    cameraFrame(gate,state,size,cam.yaw,cam.pitch,cam.zoom);
    gate.car = valet.look.car;
    return gate;
  }
  const gate = {};
  // The wind now, eased to the reading's over a few seconds (at once while held still), the way it last blew, and
  // how far it has carried the snow across and brought it down (seconds of still air's fall).
  let blow = null, way = 0, carried = 0, fallen = 0, drive = null;
  function windNow(dt, live) {
    const aim = windAim(state.wind);
    if (aim.push) way = Math.sign(aim.push);
    const dir = way || (values.snow ? 1 : -1);
    const k = blow && live ? 1-Math.exp(-dt/WIND_EASE) : 1;
    blow ??= { ...aim, dir };
    blow.push += (aim.push-blow.push)*k;
    blow.storm += (aim.storm-blow.storm)*k;
    blow.dir += (dir-blow.dir)*k;
    drive = windDrive(blow, !!values.snow);
    carried += drive.carry*dt;
    fallen += drive.fall*dt;
  }
  // How far the scene is from its first frame (0..1), for the card's progress bar: the assets decoded, the shaders
  // built (a frame is let through first, so on the page the bar shows the step before the shaders compile), then
  // drawn.
  let shown = false;
  const progress = f => { if (!gone) post({ type: "progress", f }); };
  function make() {
    kept = false;
    turnAt = null;
    try { draw = renderer(gl,loaded,init.routes); }
    catch (error) { draw = null; post({ type: "failed", error: String(error) }); return; }
    post({ type: "ready", ready: true });
  }
  sceneAssets(init.assets).then(async (a) => {
    if (gone) return;
    progress(.4);
    await new Promise(r => nextFrame(() => setTimeout(r)));
    if (gone) return;
    loaded = a;
    if (!gl.isContextLost()) make();
    progress(.75);
    refresh();
  });
  // One look dissolves into the next: from the last frame of the old one, held (renderer, hold), to the new one drawn
  // live under it, from its first frame on. turnAt: when that was (0: not drawn yet), null with no dissolve on.
  let turnAt = null;
  function turnLook(patch) {
    if (!shown || !visible || still || !draw || gl.isContextLost() || !size[0] || !size[1] || !newLook(state,patch)) return;
    const now = clock();
    frameValues(now);
    draw(values,detailOf(state));
    draw.hold(...size);
    turnAt = 0;
  }
  // How strong the old look still is over a frame drawn now, 1 to 0.
  function veilNow(now) {
    if (turnAt==null) return 0;
    if (still) { turnAt = null; return 0; }
    turnAt ||= now;
    const left = 1-smooth(0,1,(now-turnAt)/LOOK_FADE);
    if (!left) turnAt = null;
    return left;
  }
  let distance;
  // The camera and the picture's size into the uniforms, ready to draw.
  function frameValues(now) {
    fading = animateFlow(values,now,still);
    values.veil = veilNow(now);
    values.plug = valet.plug;
    values.ride = valet.ride;
    values.lamps = valet.lamps;
    // Running lights as the car leaves its spot, dipped beams as daylight fades; and where those shine from.
    const running = smooth(0,.12,-values.ride[0]), [front,high,out] = cars[values.car].beams;
    values.headlights = [running,running*smooth(.78,.38,values.day)];
    values.beams = [front+values.ride[0],high,out];
    values.rollers = rollers;
    values.opening = travel;
    // Use the picture's absolute beat even after a skipped frame, poll or scene switch.
    // The weather clock below intentionally caps elapsed time and would drift.
    const cycle = state.cycleDistance || 1;
    if (!still || distance == null) distance = (now-offset-(state.beatStart ?? 0))*PULSE_SPEED/1000;
    const beat = distance % cycle;
    values.pulseBeat = [beat, cycle, Math.floor(distance/cycle) % 12];
    // With no EV meter, briefly trace the connection when the door opens.
    // An idle or unavailable configured meter always leaves the cable still.
    const tracing = previewCable(doorTime);
    const direction = tracing ? 1 : values.evFlow;
    values.evMotion = [direction,still ? -1 : beat];
    const { wide, boxed } = cameraFrame(values,state,size,cam.yaw,cam.pitch,cam.zoom);
    values.clock = time;
    values.shimmer = still || state.detail==="low" ? 0 : time;
    // The Sun and the Moon on the arc for this frame's shape; filling a dashboard, over the card's box, where they
    // are in the card.
    const [solar,lunar] = values.bodies;
    values.arc = arcFor(wide);
    values.curve = horizonCurve(size[0]/size[1]);
    const [left,share,top,height] = values.box, inFrame = ([x,y]) => boxed ? [left+share*x,top+height*y] : [x,y];
    values.disc = inFrame(skyPoint(values.arc,solar.az,solar.s));
    [values.moon[0],values.moon[1]] = inFrame(skyPoint(values.arc,lunar.az,lunar.s));
    if (!drive) windNow(0,false);
    values.wind = [drive.lean,carried,fallen,drive.gale];
    values.drift = drive.carry/drive.fall;
    // Turned or tilted far past the pointer's parallax, the power lines fade away (the labels fade as they crowd).
    // The solar line's elbow was lifted along the resting view (model.js, about .32 m); lift it along this one instead.
    const rest = radians(state.elevation);
    const resting = [-Math.SQRT1_2*Math.cos(rest),Math.sin(rest),Math.SQRT1_2*Math.cos(rest)];
    values.lift = values.eye.map((v,i) => ELBOW_LIFT*(v-resting[i]));
    values.flare = values.sun>0 ? sunShows(values) : 0;
    values.frost = state.frost>0 ? state.frost*frostLight(values) : 0;
    values.wallbox = box.at;
    values.lineFade = lineFade(cam.yaw,cam.pitch);
    values.filled = state.fill ? 1 : 0;  // the lying snow fades out towards the frame's foot (shaders.js)
  }
  // The wallbox's place on the bay wall (wallboxSlide): looked for again only once the camera has settled, then
  // glided to over WALLBOX_GLIDE ms from wherever it is; the first place is taken at once.
  const box = { at: [0,0], from: [0,0], to: null, start: 0, key: "" }, spot = {};
  function placeWallbox(now) {
    if (values.evBox<.5) return false;
    const key = `${cam.yaw} ${cam.pitch} ${size[0]} ${size[1]}`;
    if (cam.settled && key!==box.key) {
      box.key = key;
      cameraFrame(spot,state,size,cam.yaw,cam.pitch,cam.zoom);
      const to = wallboxSlide(spot);
      if (to && (!box.to || to[0]!==box.to[0] || to[1]!==box.to[1])) {
        const first = !box.to;
        box.to = to;
        box.from = [...box.at];
        box.start = now;
        if (first || still) box.at = [...to];
      }
    }
    if (!box.to || (box.at[0]===box.to[0] && box.at[1]===box.to[1])) return false;
    const t = Math.min(1,(now-box.start)/WALLBOX_GLIDE), e = t*t*t*(t*(6*t-15)+10);
    box.at = t<1 ? box.from.map((v,i) => v+(box.to[i]-v)*e) : [...box.to];
    return t<1;
  }
  // A frame is drawn when something has changed (the camera, the readings, the size: turned, dirty) and, while
  // anything moves (pulses, rain, snow, clouds, stars, the shutter, the wallbox, a flow fading), at the detail's rate.
  function render(now) {
    frame = 0;
    if (gone || !draw || !visible || gl.isContextLost() || !size[0] || !size[1]) return;
    const gliding = placeWallbox(now);
    const { moving: busy, fps } = pace(values,state.detail);
    const tracing = previewCable(now);
    const moving = !still && (busy || tracing);
    const lifting = travel!==(shutterUp() ? 1 : 0) || valet.busy;
    const detail = detailOf(state);
    const turning = turnAt!=null;
    if (moving || lifting || gliding || fading || turning) frame = nextFrame(render);
    const growing = values.festive>0 && values.festive<1;
    const rate = turned || lifting || gliding || growing || turning ? detail.orbit : tracing || fading ? detail.fps[0] : fps;
    // Frames on an even beat of the rate (due), a few ms early allowed: a frame's time wavers (in a worker more), and
    // timed from the last frame alone a 30 fps scene drew at 24.
    if (last && now<due-FRAME_EARLY) {
      // too soon for this rate: what changed is drawn with the next frame due
      if (!frame && (turned || dirty)) frame = nextFrame(render);
      return;
    }
    const interval = 1000/rate;
    due = last && now-due<interval ? due+interval : now+interval;
    moveDoor(now);
    if (moveCars(now) && !frame) frame = nextFrame(render);
    const dt = moving && last ? Math.min(.2,(now-last)/1000) : 0;
    time += dt;
    windNow(dt,moving);
    last = now;
    // With only the pulses, the rain or the snow moving, the rest of the picture (the house, the floor and its mirror,
    // the sky) is drawn whole at the detail's still rate and copied in between: the clouds and the bulbs change too
    // little from one frame to the next to tell. Whole too: whatever changed it (dirty), the camera or a part of the
    // house on its way, a car's cable pulsing in the open garage, and the last frame before the scene rests.
    const cable = travel>0 && (tracing || !!values.evMotion?.[0]);
    const changing = turned || lifting || gliding || growing || stringing(values) || cable;
    const keep = !changing && !!frame && rate>detail.still;
    const reuse = keep && kept && !dirty && now<stillDue-FRAME_EARLY;
    // A camera that only just moves (a phone held in the hand) shifts the floor's reflection by less than its own
    // blur: it is drawn again at the still rate, or once the camera has gone a little further.
    const mirrored = dirty || !frame || lifting || gliding || growing || stringing(values) || now>=mirror.due-FRAME_EARLY
      || cam.zoom!==mirror.zoom || Math.abs(cam.yaw-mirror.yaw)+Math.abs(cam.pitch-mirror.pitch)>MIRROR_SLACK;
    if (mirrored && !reuse) mirror = { yaw: cam.yaw, pitch: cam.pitch, zoom: cam.zoom, due: now+1000/detail.still };
    frameValues(now);
    draw(values,detail,{ keep, reuse, mirrored });
    if (!reuse) {
      kept = keep;
      stillDue = now+1000/detail.still;
      whole++;
    }
    drawn++;
    turned = dirty = false;
    if (fading && !frame) frame = nextFrame(render);
    if (!shown) {
      shown = true;
      progress(1);
    }
  }
  // A frame soon. With none on its way, at once and with no time passing since the last (the scene may have rested).
  function refresh() {
    dirty = true;
    if (frame) return;
    last = 0;
    frame = nextFrame(render);
  }
  function update(patch) {
    if ("garage" in patch && !!patch.garage!==!!state.garage) doorTime = performance.now();
    turnLook(patch);
    Object.assign(state,patch);
    // Another car: seen to come and go where the scene is seen, else simply there.
    if (state.choosing) draw?.warm();  // a car is about to be chosen: its menu is open
    const riding = valet.busy;
    if (valet.want(lookNow()) && !(shown && visible && !still && draw)) valet.settle();
    if (valet.busy && !riding) {
      rodeAt = 0;
      if (!state.garage) doorTime = performance.now();
    }
    there = valet.look;
    charging = valet.charging;
    values = seen();
    if (shown) fading = animateFlow(values,clock(),still);
    refresh();
  }
  function capture(context, width, height) {
    if (!draw || gl.isContextLost() || !size[0] || !size[1]) return false;
    const now = clock();
    frameValues(now);
    const { veil } = values;
    values.veil = 0;  // the look it is turning to, not a mix of the two
    draw(values,detailOf(state));
    context.drawImage(canvas,0,0,width,height);
    if (veil) {  // and the canvas as it was
      values.veil = veil;
      draw(values,detailOf(state));
    }
    return true;
  }
  function destroy() {
    if (gone) return;
    gone = true;
    dropFrame(frame);
    frame = 0;
    draw = loaded = null;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  canvas.addEventListener("webglcontextlost",e => { e.preventDefault(); draw = null; post({ type: "ready", ready: false }); });
  canvas.addEventListener("webglcontextrestored",() => { if (loaded && !gone) make(); refresh(); });
  function receive(msg) {
    if (gone) return;
    switch (msg.type) {
      case "state": update(msg.patch); break;
      case "camera": {
        const c = msg.camera;
        if (c.yaw!==cam.yaw || c.pitch!==cam.pitch || c.zoom!==cam.zoom) turned = true;
        cam = c;
        if (!frame) frame = nextFrame(render);
        break;
      }
      case "size":
        size = [msg.width,msg.height];
        if (canvas.width!==msg.width || canvas.height!==msg.height) {
          turnAt = null;  // the old look is held at the old size
          canvas.width = msg.width;
          canvas.height = msg.height;
        }
        refresh();
        break;
      case "show":
        visible = !!msg.visible;
        still = !!msg.still;
        refresh();
        break;
      case "capture": {
        // Drawn and copied at once: a WebGL picture is only good until the frame is shown.
        let bitmap = null;
        try {
          const small = new OffscreenCanvas(msg.width,msg.height);
          // a few pixels are asked for to be read: ready in memory here, the page need not wait for the GPU to hand them over
          const read = msg.width*msg.height<4096;
          if (capture(small.getContext("2d",{ willReadFrequently: read }),msg.width,msg.height)) bitmap = small.transferToImageBitmap();
        } catch { bitmap = null; }
        post({ type: "captured", bitmap }, bitmap ? [bitmap] : []);
        break;
      }
      case "stats": post({ type: "stats", id: msg.id, frames: drawn, whole, size, worker: typeof document==="undefined" }); break;
      case "destroy": destroy(); break;
    }
  }
  return { receive, capture };
}

// The worker's side (build.mjs makes SCENE_WORKER of the scene's code and sceneWorker(self)): it says whether it can
// draw WebGL 2 at all (hello), then draws in the canvas it is handed (start) as the page asks.
export function sceneWorker(scope) {
  let engine = null;
  scope.onmessage = ({ data }) => {
    if (data.type==="start") {
      engine = sceneEngine(data.canvas,(msg, transfer = []) => scope.postMessage(msg,transfer),data.init);
      if (!engine) scope.postMessage({ type: "failed" });
    } else if (data.type==="destroy") {
      engine?.receive(data);
      scope.close();
    } else engine?.receive(data);
  };
  let webgl2 = false;
  try {
    const probe = new OffscreenCanvas(1,1).getContext("webgl2");
    webgl2 = !!probe;
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch { webgl2 = false; }
  scope.postMessage({ type: "hello", webgl2 });
}

// One script for every scene's worker on the page (SCENE_WORKER, only in the build).
let workerScript;
const workerURL = () => workerScript ??= URL.createObjectURL(new Blob([SCENE_WORKER],{ type: "text/javascript" }));
// Whether a scene may draw in a worker of its own: the build carries the worker's script and the browser can hand a
// canvas over to one. Whether it can draw WebGL 2 there the worker says (hello); if not, the scene draws on the page.
const workable = canvas => typeof SCENE_WORKER==="string" && typeof Worker==="function"
  && typeof OffscreenCanvas==="function" && typeof canvas.transferControlToOffscreen==="function";

// ---- The scene on the page
// The camera (the pointer, the device's tilt, a view held from outside, the zoom), what the card lays over the
// scene (anchors, taps, lineFade, labelFade), the canvas's size and whether it is seen; the drawing itself is
// the engine's (above), in a worker where it can be. options: the scene's state (the readings and the look), and
// pointer (what the camera follows), routes (the power lines' lengths, model.js), onView (the camera moved or the
// frame changed size), onProgress (0..1 to the first frame), onDraws (false: it cannot be drawn here, and
// the card says so in its place; true: it can again), worker (false: draw on the page).
export function createEnergyScene(canvas, options={}) {
  const { pointer: pointerOption, routes, onView, onProgress, onDraws, worker: allowWorker, ...initial } = options;
  const state = { ...defaults, ...initial };
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let gone = false, ready = false, sized = false, size = [0,0];
  let failed = false, lost = false;  // cannot draw for good; the context was taken away and not given back (watch)
  let waiting = false, losing = 0;  // without a context now
  let intersecting = false, paused = false;
  const shown = () => intersecting && !document.hidden && !paused;
  let yaw = 0, pitch = 0, aimX = 0, aimY = 0, lastMotion = 0, viewed = "", loop = 0;
  // A view held from outside (the lab's turn and tilt, degrees), which the pointer's parallax then leaves alone.
  let held = null;
  // The camera's zoom (state.zoom, from outside: 2 shows half the width), eased to as the turn is; and how far the
  // view is zoomed from its frame's own (cameraFrame), as of the last frame laid out here.
  let zoom = 1, zoomed = 0;
  const zoomAim = () => state.zoom>0 ? state.zoom : 1;
  const camera = () => ({ yaw, pitch, zoom, settled: yaw===aimX && pitch===aimY });
  let observer, visibility, snap = null;
  const events = new AbortController();
  const progress = f => { if (!gone) onProgress?.(f); };
  // Where the scene draws: an engine on this page, or a worker with the canvas handed over to it (handed).
  let engine = null, worker = null, handed = false;
  const send = msg => {
    if (gone) return;
    if (engine) engine.receive(msg);
    else if (handed) {
      try { worker.postMessage(msg); }
      catch (error) { console.warn("energy-flow-card: the 3D scene was not sent", msg.type, error); }  // not cloneable
    }
  };
  function hear(msg) {
    if (gone) return;
    if (msg.type==="progress") {
      progress(msg.f);
      if (msg.f>=.75 && !ready) watch();  // lost before it could be set up
    } else if (msg.type==="ready") {
      ready = msg.ready;
      watch();
    } else if (msg.type==="failed") fail();
    else if (msg.type==="captured") {
      snap?.bitmap.close();
      snap = msg.bitmap ? { bitmap: msg.bitmap, at: performance.now() } : null;
    } else if (msg.type==="stats") {
      asked.get(msg.id)?.(msg);
      asked.delete(msg.id);
    }
  }
  // What one change of the card brings (update) goes to the engine together, once the card is through with it. Sent piece
  // by piece, one in a worker drew the steps between: a dark house under the last sky, or the scene's own snow for a
  // moment before the card's layer took over. Sooner only where a frame is asked for (capture).
  let unsent = null;
  function sendState() {
    if (!unsent) return;
    send({ type: "state", patch: unsent });
    unsent = null;
  }
  const asked = new Map();  // stats asked for, by id
  const start = () => ({ state, routes, size, camera: camera(), visible: shown(), still: still.matches,
    origin: performance.timeOrigin, assets: sceneBytes() });
  function onPage() {
    engine = sceneEngine(canvas,hear,start());
    if (!engine) fail();
  }
  // No worker after all (it could not start or draw WebGL 2 there): the page draws.
  function fallBack() {
    worker?.terminate();
    worker = null;
    if (!gone) onPage();
  }
  // It cannot be drawn in this browser. The camera, the frame's size and what the card asks of them (anchors) go on.
  function fail() {
    if (gone || failed) return;
    failed = true;
    ready = false;
    clearTimeout(losing);
    engine?.receive({ type: "destroy" });
    engine = null;
    worker?.terminate();
    worker = null;
    handed = false;
    for (const resolve of asked.values()) resolve(null);
    asked.clear();
    if (!lost) tell(false);
  }
  // (a moment later: it can fail while it is still being made)
  function tell(draws) { queueMicrotask(() => { if (!gone) onDraws?.(draws); }); }
  // The browser can take the drawing context away (webglcontextlost), mostly to give it back in a moment. Where it
  // does not (Safari on a Mac whose GPU it cannot use loses each one as soon as it is made) the frame would stay black.
  // Judged only while the scene is seen: a phone takes it from a page in the background until the page is back.
  function watch() {
    clearTimeout(losing);
    if (gone || failed) return;
    waiting = !ready;
    if (ready) {
      if (lost) tell(true);
      lost = false;
    } else if (!lost && shown()) losing = setTimeout(() => {
      if (gone || failed || ready || !shown()) return;
      lost = true;
      tell(false);
    },LOST_LIMIT);
  }
  if (allowWorker!==false && workable(canvas)) {
    try {
      worker = new Worker(workerURL());
      worker.onmessage = ({ data }) => {
        if (data.type!=="hello") return hear(data);
        if (gone || handed || failed) return;
        if (!data.webgl2) return fallBack();
        let offscreen;
        try { offscreen = canvas.transferControlToOffscreen(); } catch { return fallBack(); }  // drawn on already
        handed = true;
        try { worker.postMessage({ type: "start", canvas: offscreen, init: start() },[offscreen]); } catch { fail(); }
      };
      // Before the canvas is handed over the page can still draw it; after, an error stays the worker's own.
      worker.onerror = e => { if (!handed) { e.preventDefault?.(); fallBack(); } };
    } catch {
      worker = null;
      onPage();
    }
  } else onPage();
  progress(.1);

  // The camera eases to its aim on this page, a step a frame while it moves, and the engine draws what it is sent.
  function sendCamera() { send({ type: "camera", camera: camera() }); }
  let sent = "", stepped = 0;
  function step(now) {
    loop = 0;
    // While it moves, no more often than the engine draws the move (the detail's orbit rate): each step lays the
    // card's labels and leaders out again on the page.
    if (lastMotion && now-stepped<1000/detailOf(state).orbit-FRAME_EARLY) return kick();
    stepped = now;
    const visible = shown();
    if (!held && (!visible || still.matches)) yaw = pitch = aimX = aimY = lastMotion = 0;
    if (still.matches || !visible) zoom = zoomAim();
    if (visible) {
      const goal = zoomAim();
      if (yaw!==aimX || pitch!==aimY || zoom!==goal) {
        // Exponential easing is independent of input and display refresh rates.
        const dt = lastMotion ? now-lastMotion : 16;
        const blend = 1-Math.exp(-dt/115);
        yaw += (aimX-yaw)*blend;
        pitch += (aimY-pitch)*blend;
        zoom += (goal-zoom)*blend;
        if (Math.abs(aimX-yaw)+Math.abs(aimY-pitch)<.012) {
          yaw = aimX;
          pitch = aimY;
        }
        if (Math.abs(Math.log(zoom/goal))<.002) zoom = goal;
      }
      lastMotion = yaw===aimX && pitch===aimY && zoom===goal ? 0 : now;
    }
    const key = `${yaw} ${pitch} ${zoom} ${yaw===aimX && pitch===aimY}`;
    if (key!==sent) {
      sent = key;
      sendCamera();
    }
    view();
    if (lastMotion) kick();
  }
  function kick() { if (!loop && !gone) loop = requestAnimationFrame(step); }
  function aim(x,y) {
    aimX = x;
    aimY = y;
    kick();
  }
  // The camera moved or the frame changed size: the card lays its leader lines again (see anchors).
  function view() {
    const key = `${yaw} ${pitch} ${size[0]} ${size[1]} ${zoom} ${state.width} ${state.target}`;
    if (key === viewed) return;
    viewed = key;
    onView?.();
  }
  function centre() { if (held) aim(...held); else if (tilt.aim) aim(...tilt.aim); else aim(0,0); }
  // On a phone or tablet the device's tilt stands in for the mouse: tilted away from the way it has lately been
  // held (that rest drifts after the device over a few seconds), the camera leans the same way the pointer
  // would take it, so held still the picture settles back to its resting view.
  const tilt = { rest: null, aim: null, at: 0, angle: 0 };
  function tilted(event) {
    if (event.beta==null || event.gamma==null) return;
    if (held || still.matches || state.orbit===false || !detailOf(state).tilt) { tilt.rest = tilt.aim = null; return; }
    const angle = screen.orientation?.angle ?? window.orientation ?? 0;
    const { beta: b, gamma: g } = event;
    // Across and down the screen as it is turned now, in degrees.
    const [x,y] = angle===90 ? [b,-g] : angle===-90 || angle===270 ? [-b,g] : angle===180 ? [-g,-b] : [g,b];
    const now = event.timeStamp || performance.now();
    if (!tilt.rest || angle!==tilt.angle || Math.abs(x-tilt.rest[0])>50 || Math.abs(y-tilt.rest[1])>50) {
      tilt.rest = [x,y];
      tilt.angle = angle;
    } else {
      const k = 1-Math.exp(-Math.min(200,now-tilt.at)/2500);
      tilt.rest = [tilt.rest[0]+(x-tilt.rest[0])*k,tilt.rest[1]+(y-tilt.rest[1])*k];
    }
    tilt.at = now;
    const lean = d => Math.max(-1,Math.min(1,d/14));
    // Rounded, so the sensor's jitter alone does not keep redrawing the scene.
    const round = v => Math.round(v*20)/20;
    tilt.aim = [round(-3.2*lean(x-tilt.rest[0])),round(-1.65*lean(tilt.rest[1]-y))];
    aim(...tilt.aim);
  }
  // iOS asks first, and only from a tap: asked on the first tap on the scene, once.
  function askTilt() {
    const ask = globalThis.DeviceOrientationEvent?.requestPermission;
    if (!ask || tiltAsked) return;
    tiltAsked = true;
    ask.call(DeviceOrientationEvent).catch(() => {});
  }
  function follow(event) {
    if (held || event.pointerType!=="mouse" || still.matches || state.orbit===false) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = saturate((event.clientX-rect.left)/rect.width);
    const y = saturate((event.clientY-rect.top)/rect.height);
    aim(3.2*(1-2*x),1.65*(1-2*y));
  }
  // Whether the scene is seen (on the screen, the page shown, not paused) and still: the engine draws only then, and
  // unseen or still the camera goes back to rest (step).
  function showing() {
    send({ type: "show", visible: shown(), still: still.matches });
    if (waiting) watch();
    kick();
  }
  function resize() {
    const {width,height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const { density, cap, pixels } = detailOf(state);
    const scale = Math.min(devicePixelRatio*density,cap,Math.sqrt(pixels/(width*height)));
    size = [Math.round(width*scale),Math.round(height*scale)];
    sized = true;
    send({ type: "size", width: size[0], height: size[1] });
    view();
  }
  observer = new ResizeObserver(resize);
  visibility = new IntersectionObserver(records => { intersecting = onScreen(records); showing(); });
  observer.observe(canvas);
  visibility.observe(canvas);
  const listen = (target,type,callback) => target.addEventListener(type,callback,{signal:events.signal});
  // The pointer over the canvas, or over what lies on it (the card's labels and taps).
  const pointer = pointerOption ?? canvas;
  listen(pointer,"pointermove",follow);
  listen(pointer,"pointerleave",centre);
  listen(window,"deviceorientation",tilted);
  if (globalThis.DeviceOrientationEvent?.requestPermission) listen(pointer,"pointerup",e => { if (e.pointerType!=="mouse" && detailOf(state).tilt) askTilt(); });
  listen(pointer,"pointercancel",centre);
  listen(window,"blur",() => { tilt.rest = tilt.aim = null; centre(); });
  listen(document,"visibilitychange",showing);
  listen(still,"change",showing);
  // The camera's frame on this page (cameraFrame), for what the card lays over the scene.
  const laid = {};
  function frameHere() {
    zoomed = cameraFrame(laid,state,size,yaw,pitch,zoom).zoomed;
    return laid;
  }
  function destroy() {
    if (gone) return;
    gone = true;
    events.abort();
    observer?.disconnect();
    visibility?.disconnect();
    cancelAnimationFrame(loop);
    clearTimeout(losing);
    engine?.receive({ type: "destroy" });
    engine = null;
    worker?.terminate();
    worker = null;
    snap?.bitmap.close();
    snap = null;
    for (const resolve of asked.values()) resolve(null);
    asked.clear();
  }
  return {
    get ready() { return ready; },
    // It cannot be drawn in this browser, at least for now (onDraws).
    get failed() { return failed || lost; },
    // Whether it draws anti-aliased: settled when it was made, by the detail it started at.
    // Where the scene draws: "worker", "page", or "" while that is being found out.
    get drawing() { return gone ? "" : handed ? "worker" : engine ? "page" : ""; },
    // How many frames it has drawn, and at what size (for the lab, and for measuring): a promise, null if it is not
    // drawing yet or no longer.
    stats() {
      if (gone || !engine && !handed) return Promise.resolve(null);
      const id = asked.size ? Math.max(...asked.keys())+1 : 1;
      const answer = new Promise(resolve => asked.set(id,resolve));
      send({ type: "stats", id });
      return answer;
    },
    update(patch) {
      const detail = detailOf(state);
      Object.assign(state,patch);
      if (!unsent) queueMicrotask(sendState);
      unsent = { ...unsent, ...patch };
      if (detailOf(state)!==detail) {
        sendState();
        resize();  // drawn at the new level's resolution
        if (tilt.aim && !detailOf(state).tilt) { tilt.rest = tilt.aim = null; centre(); }
      }
      if ("zoom" in patch) kick();
      view();
    },
    // Rests (the card's picture is covered, or off the page) or goes on.
    pause(on) {
      if (paused===!!on) return;
      paused = !!on;
      showing();
    },
    // How far the power lines show for the camera now (1 at rest, 0 turned far).
    get lineFade() { return lineFade(yaw,pitch); },
    // How far the card's labels show: with the lines, and faded out as the view zooms away from its frame's own: from
    // about 4% either way, gone by about 20%. The lines stay. As of the last frame laid out (anchors).
    get labelFade() { return lineFade(yaw,pitch)*(1-smooth(.04,.18,zoomed)); },
    // Turn and tilt the camera beyond the pointer's parallax (degrees from the resting view) and hold it there; null
    // gives the camera back to the pointer.
    hold(turn, tilt = 0) {
      held = turn==null ? null : [turn, Math.max(-state.elevation+2, Math.min(70-state.elevation, tilt))];
      centre();
    },
    // Where the leader lines' parts of the model (ANCHORS) are in the frame now, orbit and all: [across, down] as
    // shares of the canvas, by name. Null before the canvas has its size.
    anchors() {
      if (!sized) return null;
      const values = frameHere();
      return Object.fromEntries(Object.entries(ANCHORS).map(([name,point]) => [name,inBox(project(point,values),values.box)]));
    },
    // Where the parts a tap can land on are in it (tapOutlines), the garage's whole doorway too with its panels
    // overhead. Null before the canvas has its size.
    taps() {
      if (!sized) return null;
      const values = frameHere(), car = sceneCar(state.car);
      return Object.fromEntries(Object.entries(tapOutlines({ ...values, car })).map(([name,outlines]) =>
        [name,outlines.map(outline => outline.map(point => inBox(point,values.box)))]));
    },
    // A frame of the scene copied into a 2D context, for what is laid over it (the drops on the glass refract it).
    // On the page it is drawn and copied at once. From a worker it comes a moment later: asked for now (false), then
    // copied on the next call (true), as long as it is fresh.
    capture(context, width, height) {
      sendState();
      if (engine) return engine.capture(context,width,height);
      if (!handed || !ready) return false;
      if (snap && performance.now()-snap.at<1500 && snap.bitmap.width===width && snap.bitmap.height===height) {
        context.drawImage(snap.bitmap,0,0,width,height);
        snap.bitmap.close();
        snap = null;
        return true;
      }
      send({ type: "capture", width, height });
      return false;
    },
    destroy,
  };
}
createEnergyScene.fillShape = FILL_SHAPE;
