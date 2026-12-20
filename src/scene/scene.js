import { houseMesh, firMesh, finishes, garageBay, shutterPose, packFront, packLineY, lineGap, chargerX, chargerY, bayWallZ, carZ, GLOW_STRIDE } from "./model.js";
import { ARC, GHOSTS, screenVertex, environment, optics, shadowVertex, depthOnly, cableVertices, bulbCount, strandVertex, strandFragment } from "./shaders.js";
import { vertex, surface, names, glowVertex, glowFragment } from "./surfaces.js";
import { catalogue, starView, starVertex, starFragment } from "./stars.js";
import { windPush, windStorm, WIND_EASE } from "../gpu-layer.js";
import { RAIN_WIND } from "../skies.js";
import { SNOW_CARRY, BLIZZARD_CARRY, BLIZZARD_FALL } from "../winter.js";
import { PULSE_SPEED } from "../pulse-painter.js";

// The Moon's near side and the bright stars ride in the card as base64 (SCENE_LUNAR and SCENE_STARS, see build.mjs),
// decoded once, the first time a scene is made.
let assets;
function sceneAssets() {
  assets ??= (async () => {
    const bytes = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
    let lunar = null;
    try { lunar = await createImageBitmap(new Blob([bytes(SCENE_LUNAR)], { type: "image/webp" })); } catch { /* a plain Moon */ }
    return { lunar, stars: catalogue(bytes(SCENE_STARS).buffer) };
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
// while the camera follows the pointer. ghosts: the lens ghosts under a clear Sun.
export const DETAILS = {
  high:   { level: 0, density: 1,  cap: 2.5,  pixels: 2.2e6, mirror: 1,  fps: [60,15,8], orbit: Infinity, ghosts: true },
  medium: { level: 1, density: .8, cap: 2,    pixels: 1.3e6, mirror: .5, fps: [30,12,8], orbit: 30,       ghosts: true },
  low:    { level: 2, density: .6, cap: 1.25, pixels: 5e5,   mirror: 0,  fps: [20,10,5], orbit: 20,       ghosts: false },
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
// Where a body stands on the arc, in the picture.
export function skyPoint([horizon, rise, ease], azimuth, sinAltitude) {
  return [.5+ARC.across*(azimuth+.19), horizon-rise*Math.sign(sinAltitude)*Math.abs(sinAltitude)**ease];
}
// A body's direction for the light, and its place along the arc.
export function body({progress, altitude}) {
  const az = (progress-.5)*Math.PI-.19, alt = radians(altitude);
  const h = Math.cos(alt), s = Math.sin(alt);
  return { direction: [Math.cos(az)*h,s,Math.sin(az)*h], east: [-Math.sin(az),0,Math.cos(az)], az, s };
}

// Only sources allocated to the house participate. A zero height hides a run.
export function houseRuns({ solar, b1, b2, ev, grid } = {}) {
  const centre = packLineY-lineGap/2;
  const heights = [0,0,0,0];
  if (b1 || b2 || ev) {
    if (b1 || !b2) heights[1] = packLineY;
    if (b2) heights[2] = packLineY-lineGap;
    if (solar) heights[0] = (heights[1] || heights[2])+lineGap;
    if (grid) heights[3] = (heights[2] || heights[1])-lineGap;
  } else if (solar && grid) {
    heights[0] = packLineY;
    heights[3] = packLineY-lineGap;
  } else {
    heights[solar ? 0 : 3] = centre; // keep one idle pipe with no flow
  }
  // The EV alternates on the lowest active battery run, or uses the upper run alone.
  return { houseY: heights, evRun: [ev ? (b2 ? 2 : 1) : 0, +(!!b1 || !!b2)] };
}

// How long the festive string's run takes from end to end (ms), switching on or off (shaders.js, strandLit).
export const STRAND_RUN = 3500;
// Whether any of the string is lit: [tail, head] of its run.
const strung = ([tail, head]) => tail<head;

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
    values.strandRun = strandRun(!!values.bulbs);
    const { power, storage, runs } = values;
    const direction = w => Math.abs(w)>=50 ? Math.sign(w) : 0;
    values.flow = [power[0], ...storage, power[2]].map((w,i) => ease("flow"+i,-direction(w)));
    values.homePulse = ease("home",direction(power[1]));
    values.evFlow = ease("ev",direction(values.ev));
    values.evColor = values.evTint.map((v,i) => ease("tint"+i,v));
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

function uniforms(state) {
  const { weather, light, battery1, battery2, sky } = state;
  const [cover,visibility,wet] = looks[weather] ?? looks.cloudy;
  const sun = sky?.sun ?? defaults.sky.sun;
  const moon = sky?.moon ?? { altitude:-90, progress:0 };
  const solar = body(sun), lunar = body(moon);
  const level = pack => saturate((pack?.soc ?? 0)/100);
  return {
    runs: houseRuns(state.fed),
    ...(sky?.horizon && starView(sky)),
    festive: +!!state.festive, bulbs: +!!state.bulbs,
    offgrid: +!!state.offgrid,  // the grid's pipe cut, a red cross over the cut (model.js, gridCut)
    twinkle: 1-smooth(.05,.4,cover), snowfall: state.snowfall ?? 1,
    cover, wet, storm: +(weather==="storm"), fog: +(weather==="fog"), snow: +(weather==="snow"),
    day: smooth(-12,12,sun.altitude), ...twilight(sun.altitude, cover, wet),
    source: solar.direction, east: solar.east, sun: visibility*smooth(-.27,5,sun.altitude),
    lunar: lunar.direction, moon: [0,0,moon.illuminated ?? 0,radians(moon.tilt ?? 0)],
    bodies: [solar,lunar],  // placed on the arc for each frame's shape (frameValues)
    moonlight: visibility*(1-smooth(-8,0,sun.altitude))*smooth(-.27,2,moon.altitude),
    light: +light, colours: names.flatMap(name => state.packColours?.[name] ??
      [16,8,0].map(shift => ((finishes[name][+light]>>shift)&255)/255)),
    charge: [level(battery1),level(battery2)], storage: [battery1?.power ?? 0,battery2?.power ?? 0],
    power: [state.solar ?? 0,state.home ?? 0,state.grid ?? 0],
    ev: state.garage ? state.ev : 0,
    pack2: state.pack2===false ? 0 : 1,  // battery 2 on the wall, unless the card leaves it out
    evTint: state.ev == null || !state.evColor ? [.4,.98,.74] : state.evColor,
    packPulse: [[.48,.915,.634],[.436,.675,1]].flatMap((tint,i) => state.packColours?.["pulse"+(i+1)] ?? tint),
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
    fps: flowing || values.wet || values.snow ? fps[0] : starry ? fps[1] : fps[2],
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
// The convex hull of points [x, y] (monotone chain), counter-clockwise in y-down screen terms not needed: any winding.
function hull(points) {
  const p = [...points].sort((a,b) => a[0]-b[0] || a[1]-b[1]);
  const turn = (o,a,b) => (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const half = list => list.reduce((h,q) => {
    while (h.length>1 && turn(h[h.length-2],h[h.length-1],q)<=0) h.pop();
    h.push(q);
    return h;
  },[]);
  const lower = half(p), upper = half(p.reverse());
  return [...lower.slice(0,-1),...upper.slice(0,-1)];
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
export function sunShows(values) {
  const [w,h] = values.size, aspect = 1.204*w/h;
  const sun = [(values.disc[0]+values.skyShift[0])*aspect,values.disc[1]+values.skyShift[1]];
  const at = point => { const [x,y] = project(point,values); return [x*aspect,y*1.204]; };
  return BUILDINGS.reduce((shows,corners) => shows*smooth(-.035,.035,outside(sun,hull(corners.map(at)))),1);
}

// The car as a box (metres) for what it hides on the bay wall, and whether a box lies on the ray from a point
// towards the camera (slab test).
const CAR_BOXES = [[[.05,0,carZ-.98],[4.95,.98,carZ+.98]],[[.75,.98,carZ-.72],[3.9,1.42,carZ+.72]]];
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
  const front = bayWallZ+.171, margin = .012;
  // the share of nine points over its front that show
  const shows = (dx,dy) => [-1,0,1].flatMap(sx => [-1,0,1].map(sy => [sx,sy])).filter(([sx,sy]) => {
    const point = [chargerX+dx+sx*.105,chargerY+dy+sy*.146,front], [u,v] = project(point,values);
    return u>margin && u<1-margin && v>margin && v<1-margin && outside(flat([u,v]),doorway)< -margin
      && !CAR_BOXES.some(box => blocks(box,point,values.eye));
  }).length/9;
  let best = null, most = 0;
  for (const place of WALLBOX_PLACES) {
    const share = shows(...place);
    if (share===1) return place;
    if (share>most) [best,most] = [place,share];
  }
  return best;
}

const WALLBOX_GLIDE = 900;  // ms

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

function program(gl, vs, fs) {
  const id = gl.createProgram();
  for (const [kind,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(id,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(id));
  gl.useProgram(id);
  const setters = [];
  for (let i=0; i<gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS); i++) {
    const info = gl.getActiveUniform(id,i);
    const name = info.name.replace("[0]","");
    const loc = gl.getUniformLocation(id,info.name);
    if (info.type===gl.SAMPLER_2D || info.type===gl.SAMPLER_2D_SHADOW)
      gl.uniform1i(loc, { noiseMap:0, mirror:1, shadowMap:2, lunarMap:3 }[name]);
    else if (info.type===gl.FLOAT_MAT3)
      setters.push(values => gl.uniformMatrix3fv(loc,false,values[name]));
    else {
      const set = ({[gl.FLOAT]:gl.uniform1f, [gl.FLOAT_VEC2]:gl.uniform2fv,
        [gl.FLOAT_VEC3]:gl.uniform3fv, [gl.FLOAT_VEC4]:gl.uniform4fv})[info.type];
      setters.push(values => set.call(gl,loc,values[name]));
    }
  }
  return values => {
    gl.useProgram(id);
    for (const set of setters) set(values);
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
    const define = code => code.replace("#version 300 es",`#version 300 es\n#define DETAIL ${level}\n#define MIRROR ${mirror.toFixed(3)}`);
    return variants[level] ??= {
      house: program(gl,vertex,define(surface)),
      sky: program(gl,screenVertex,define(environment)),
      overlay: program(gl,screenVertex,define(optics)),
    };
  }
  const starlight = program(gl,starVertex,starFragment);
  const shadow = program(gl,shadowVertex,depthOnly);
  const depthPass = program(gl,vertex,depthOnly);
  const mesh = houseMesh(routes);
  const all = mesh.indices.length, [from,to] = linesSpan(mesh), near = occluders(mesh);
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
  const vao = vertexArray(mesh.vertices);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,Uint16Array.from([...mesh.indices,...near]),gl.STATIC_DRAW);  // the occluders after
  // The power lines' halos (glowVertex): their own ribbons, indices and program, made the first time one is drawn.
  let halo, haloProgram;
  // Only the lines carrying a pulse now: a house lane that is laid, battery 2 when it is there.
  const flowOf = { [names.indexOf("solar")]: 0, [names.indexOf("pack1")]: 1, [names.indexOf("pack2")]: 2, [names.indexOf("grid")]: 3 };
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
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
  }
  let fir, firCount, strand;
  function drawFir() {
    if (!fir) {
      const vertices = firMesh();
      fir = vertexArray(vertices);
      firCount = vertices.length/9;
    }
    gl.bindVertexArray(fir);
    gl.drawArrays(gl.TRIANGLES,0,firCount);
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
  let lastSun, lastShadowDoor, lastFir;
  function updateShadow(values) {
    if (!values.sun || lastFir===values.festive && lastShadowDoor===values.rollers && lastSun?.every((v,i) => v===values.source[i])) return;
    lastFir = values.festive;
    lastSun = values.source;
    lastShadowDoor = values.rollers;
    gl.bindFramebuffer(gl.FRAMEBUFFER,sunBuffer);
    gl.viewport(0,0,1024,1024);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.3,2);
    gl.bindVertexArray(vao);
    shadow(values);
    gl.drawElements(gl.TRIANGLES,mesh.flatEnd,gl.UNSIGNED_SHORT,0);
    if (values.festive) drawFir();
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
    // Only the opaque house and its reflection start at index zero.
    if (values.festive && spans[0][0]===0) drawFir();
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);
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
  return (values, detail) => {
    const [w,h] = values.size;
    const end = values.opening ? mesh.flatEnd : mesh.interior;
    const { house, sky, overlay } = programs(detail);
    updateShadow(values);
    if (detail.mirror) {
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
      drawHouse(house,values,-1,[0,end]);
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
    if (values.opening && detail.level<2)
      drawHouse(house,values,1,[0,from],[to,mesh.wheels],[mesh.flatEnd,all]);
    else drawHouse(house,values,1,[0,from],[to,end]);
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
    if (strung(values.strandRun)) drawLights(values,w);
    drawHouse(house,values,1,[from,to]);
    // The pulses' halos, over the lines' depth: hidden inside the tubes and behind the meter box and the packs.
    if (values.lineFade>0 && detail.level<2) drawGlow(values);  // not on Low
    if (values.sun>.4 && values.flare>0) {
      if (!detail.ghosts) return;
      gl.blendFunc(gl.ONE,gl.ONE);
      overlay(values);
      gl.enable(gl.SCISSOR_TEST);
      for (const box of ghostBoxes(values)) {
        gl.scissor(...box);
        gl.drawArrays(gl.TRIANGLES,0,3);
      }
      gl.disable(gl.SCISSOR_TEST);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    } else if (values.wet || values.snow*values.snowfall) {
      overlay(values);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  };
}

export function createEnergyScene(canvas, options={}) {
  const gl = canvas.getContext("webgl2",{alpha:false,antialias:true,powerPreference:"low-power"});
  if (!gl) throw Error("WebGL 2 unavailable");
  let draw = null, loaded = null, gone = false;
  const state = { ...defaults, ...options };
  let values = uniforms(state), frame, last = 0, time = 0, visible = false;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const animateFlow = flowAnimator();
  let fading = false;
  // Keep the travel clock separate from the weather and readings. A second
  // tap reverses from the last position, even in an otherwise idle scene.
  let travel, doorTime = 0, rollers = shutterPose(0), openedAt = null;
  const previewCable = now => values.ev == null && openedAt!=null && now-openedAt<5000 && !still.matches;
  function moveDoor(now) {
    const goal = state.garage ? 1 : 0;
    const delta = Math.max(0,now-doorTime)/1800;
    const next = still.matches || travel==null ? goal :
      goal ? Math.min(1,travel+delta) : Math.max(0,travel-delta);
    if (next!==travel) rollers = shutterPose(next);
    travel = next;
    if (travel<1) openedAt = null;
    else openedAt ??= now;
    doorTime = now;
  }
  let yaw = 0, pitch = 0, aimX = 0, aimY = 0, lastMotion = 0, viewed = "", sized = false;
  // The camera's zoom (state.zoom, from outside: 2 shows half the width), eased to as the turn is; and how far the
  // view is zoomed from its frame's own (|ln| of the widths: the zoom, or state.width in the card's own crop).
  let zoom = 1, zoomed = 0;
  const zoomAim = () => state.zoom>0 ? state.zoom : 1;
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
  // The camera moved or the frame changed size: the card lays its leader lines again (see anchors).
  function view() {
    const key = `${yaw} ${pitch} ${canvas.width} ${canvas.height} ${zoom} ${state.width} ${state.target}`;
    if (key === viewed) return;
    viewed = key;
    options.onView?.();
  }
  // How far the scene is from its first frame (0..1), for the card's progress bar: the assets decoded, the shaders
  // built (a frame is let through first, so the bar shows the step before the main thread compiles), then drawn.
  let shown = false;
  const progress = f => { if (!gone) options.onProgress?.(f); };
  progress(.1);
  sceneAssets().then(async (a) => {
    if (gone) return;
    progress(.4);
    await new Promise(r => requestAnimationFrame(() => setTimeout(r)));
    if (gone) return;
    loaded = a;
    if (!gl.isContextLost()) draw = renderer(gl,a,options.routes);
    progress(.75);
    refresh();
  });
  function aim(x,y) {
    aimX = x;
    aimY = y;
    if (!frame && (yaw!==x || pitch!==y)) frame = requestAnimationFrame(render);
  }
  // A view held from outside (the lab's turn and tilt, degrees), which the pointer's parallax then leaves alone.
  let held = null;
  function centre() { if (held) aim(...held); else if (tilt.aim) aim(...tilt.aim); else aim(0,0); }
  // On a phone or tablet the device's tilt stands in for the mouse: tilted away from the way it has lately been
  // held (that rest drifts after the device over a few seconds), the camera leans the same way the pointer
  // would take it, so held still the picture settles back to its resting view.
  const tilt = { rest: null, aim: null, at: 0, angle: 0 };
  function tilted(event) {
    if (event.beta==null || event.gamma==null) return;
    if (held || still.matches || state.orbit===false) { tilt.rest = tilt.aim = null; return; }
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
  let distance;
  // The camera and the picture's size into the uniforms, ready to draw.
  function frameValues(now = document.timeline?.currentTime ?? performance.now()) {
    fading = animateFlow(values,now,still.matches);
    values.rollers = rollers;
    values.opening = travel;
    // Use the picture's absolute beat even after a skipped frame, poll or scene switch.
    // The weather clock below intentionally caps elapsed time and would drift.
    const cycle = state.cycleDistance || 1;
    if (!still.matches || distance == null) distance = (now - (state.beatStart ?? 0))*PULSE_SPEED/1000;
    const beat = distance % cycle;
    values.pulseBeat = [beat, cycle, Math.floor(distance/cycle) % 2];
    // With no EV meter, briefly trace the connection when the door opens.
    // An idle or unavailable configured meter always leaves the cable still.
    const tracing = previewCable(doorTime);
    const direction = tracing ? 1 : values.evFlow;
    values.evMotion = [direction,still.matches ? -1 : beat];
    orient(values,45+yaw,state.elevation+pitch);
    values.clock = time;
    values.shimmer = still.matches || state.detail==="low" ? 0 : time;
    values.size = [canvas.width,canvas.height];
    // Ease from the card's close crop to a view centred on both buildings.
    const aspect = canvas.width/canvas.height;
    values.skyShift = [-.36*radians(yaw)/(1.204*aspect),-.36*radians(pitch)];
    const wide = smooth(1170/1408,1.405,aspect);
    const [solar,lunar] = values.bodies;
    values.arc = arcFor(wide);
    values.disc = skyPoint(values.arc,solar.az,solar.s);
    [values.moon[0],values.moon[1]] = skyPoint(values.arc,lunar.az,lunar.s);
    let framed = Math.max(10.05,aspect*(11.83-.56*wide));
    values.width = state.width ?? framed;
    values.target = state.target ?? [3.55,2.36,-5.33*wide];
    values.box = [0,1,0,1];
    const placed = state.fill && state.fillBox?.length===4, tall = state.fill && aspect<CARD_ASPECT;
    if (placed || state.fill && aspect>FILL_ASPECT || tall) {
      if (placed) boxFrame(values,aspect,state.fillBox);
      else if (tall) tallFrame(values,aspect);
      else fillFrame(values,aspect);
      framed = values.width;
      // the Sun and Moon over the card's box, where they are in the card
      values.arc = arcFor(0);
      const [left,share,top,height] = values.box, inFrame = ([x,y]) => [left+share*x,top+height*y];
      values.disc = inFrame(skyPoint(values.arc,solar.az,solar.s));
      [values.moon[0],values.moon[1]] = inFrame(skyPoint(values.arc,lunar.az,lunar.s));
    }
    // Zoomed about the frame's middle; the card's box stays where it is on the page, its parts moving within it.
    values.width /= zoom;
    zoomed = Math.abs(Math.log(framed/values.width));
    if (!drive) windNow(0,false);
    values.wind = [drive.lean,carried,fallen,drive.gale];
    values.drift = drive.carry/drive.fall;
    // Turned or tilted far past the pointer's parallax, the power lines fade away (the labels fade as they crowd).
    // The solar line's elbow was lifted along the resting view (model.js, about .32 m); lift it along this one instead.
    const rest = radians(state.elevation);
    const resting = [-Math.SQRT1_2*Math.cos(rest),Math.sin(rest),Math.SQRT1_2*Math.cos(rest)];
    values.lift = values.eye.map((v,i) => ELBOW_LIFT*(v-resting[i]));
    values.flare = values.sun>0 ? sunShows(values) : 0;
    values.wallbox = box.at;
    values.lineFade = lineFade();
    values.filled = state.fill ? 1 : 0;  // the lying snow fades out towards the frame's foot (shaders.js)
  }
  // The wallbox's place on the bay wall (wallboxSlide): looked for again only once the camera has settled, then
  // glided to over WALLBOX_GLIDE ms from wherever it is; the first place is taken at once.
  const box = { at: [0,0], from: [0,0], to: null, start: 0, key: "" };
  function placeWallbox(now) {
    const key = `${yaw} ${pitch} ${canvas.width} ${canvas.height}`;
    if (yaw===aimX && pitch===aimY && key!==box.key) {
      box.key = key;
      frameValues(now);
      const to = wallboxSlide(values);
      if (to && (!box.to || to[0]!==box.to[0] || to[1]!==box.to[1])) {
        const first = !box.to;
        box.to = to;
        box.from = [...box.at];
        box.start = now;
        if (first || still.matches) box.at = [...to];
      }
    }
    if (!box.to || (box.at[0]===box.to[0] && box.at[1]===box.to[1])) return false;
    const t = Math.min(1,(now-box.start)/WALLBOX_GLIDE), e = t*t*t*(t*(6*t-15)+10);
    box.at = t<1 ? box.from.map((v,i) => v+(box.to[i]-v)*e) : [...box.to];
    return t<1;
  }
  // Turned or tilted far past the pointer's parallax, the power lines fade away (and the card's labels with them).
  const lineFade = () => (1-smooth(16,30,Math.abs(yaw)))*(1-smooth(16,30,Math.abs(pitch)));
  // The card's labels fade with the lines, and also as the view zooms in or out from its frame's own: from about 4%
  // either way, gone by about 20%. The lines stay.
  const labelFade = () => lineFade()*(1-smooth(.04,.18,zoomed));
  function render(now) {
    frame = 0;
    if (!held && (!visible || document.hidden || still.matches)) {
      yaw = pitch = aimX = aimY = lastMotion = 0;
    }
    if (still.matches || !visible || document.hidden) zoom = zoomAim();
    if (!draw || !visible || document.hidden || gl.isContextLost() || !canvas.width) return;
    const orbiting = yaw!==aimX || pitch!==aimY || zoom!==zoomAim();
    if (orbiting) {
      // Exponential easing is independent of input and display refresh rates.
      const dt = lastMotion ? now-lastMotion : 16;
      const blend = 1-Math.exp(-dt/115);
      yaw += (aimX-yaw)*blend;
      pitch += (aimY-pitch)*blend;
      zoom += (zoomAim()-zoom)*blend;
      if (Math.abs(aimX-yaw)+Math.abs(aimY-pitch)<.012) {
        yaw = aimX;
        pitch = aimY;
      }
      if (Math.abs(Math.log(zoom/zoomAim()))<.002) zoom = zoomAim();
    }
    lastMotion = yaw===aimX && pitch===aimY && zoom===zoomAim() ? 0 : now;
    const gliding = placeWallbox(now);
    view();
    const { moving: busy, fps } = pace(values,state.detail);
    const tracing = previewCable(now);
    const moving = !still.matches && (busy || tracing);
    const lifting = travel!==(state.garage ? 1 : 0);
    const detail = detailOf(state);
    if (moving || lastMotion || lifting || gliding || fading) frame = requestAnimationFrame(render);
    const rate = orbiting || lifting || gliding ? detail.orbit : tracing || fading ? detail.fps[0] : fps;
    if (frame && last && now-last<1000/rate-1) return;
    moveDoor(now);
    const dt = moving && last ? Math.min(.2,(now-last)/1000) : 0;
    time += dt;
    windNow(dt,moving);
    last = now;
    frameValues(now);
    draw(values,detail);
    if (fading && !frame) frame = requestAnimationFrame(render);
    if (!shown) {
      shown = true;
      progress(1);
    }
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last = 0;
    frame = requestAnimationFrame(render);
  }
  function resize() {
    const {width,height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const { density, cap, pixels } = detailOf(state);
    const scale = Math.min(devicePixelRatio*density,cap,Math.sqrt(pixels/(width*height)));
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    sized = true;
    refresh();
    view();
  }
  const observer = new ResizeObserver(resize);
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); });
  observer.observe(canvas);
  visibility.observe(canvas);
  const events = new AbortController();
  const listen = (target,type,callback) => target.addEventListener(type,callback,{signal:events.signal});
  // The pointer over the canvas, or over what lies on it (the card's labels and taps).
  const pointer = options.pointer ?? canvas;
  listen(pointer,"pointermove",follow);
  listen(pointer,"pointerleave",centre);
  listen(window,"deviceorientation",tilted);
  if (globalThis.DeviceOrientationEvent?.requestPermission) listen(pointer,"pointerup",e => { if (e.pointerType!=="mouse") askTilt(); });
  listen(pointer,"pointercancel",centre);
  listen(window,"blur",() => { tilt.rest = tilt.aim = null; centre(); });
  listen(document,"visibilitychange",refresh);
  listen(still,"change",refresh);
  listen(canvas,"webglcontextlost",e => { e.preventDefault(); draw = null; });
  listen(canvas,"webglcontextrestored",() => { if (loaded) draw = renderer(gl,loaded,options.routes); resize(); });
  return {
    get ready() { return !!draw; },
    update(patch) {
      const detail = detailOf(state);
      if ("garage" in patch && !!patch.garage!==!!state.garage) doorTime = performance.now();
      Object.assign(state,patch);
      values = uniforms(state);
      if (shown) fading = animateFlow(values,document.timeline?.currentTime ?? performance.now(),still.matches);
      if (detailOf(state)!==detail) resize();  // drawn at the new level's resolution
      refresh();
    },
    // How far the power lines show for the camera now (1 at rest, 0 turned far).
    get lineFade() { return lineFade(); },
    // How far the card's labels show: with the lines, and faded out as the view zooms away from its frame's own. As of
    // the last frame laid out (a drawn one, or anchors).
    get labelFade() { return labelFade(); },
    // Turn and tilt the camera beyond the pointer's parallax (degrees from the resting view) and hold it there; null
    // gives the camera back to the pointer.
    hold(turn, tilt = 0) {
      held = turn==null ? null : [turn, Math.max(-state.elevation+2, Math.min(70-state.elevation, tilt))];
      centre();
    },
    // Where the leader lines' parts of the model (ANCHORS) are in the frame now, orbit and all: [across, down] as
    // shares of the canvas, by name. Null before the canvas has its size.
    anchors() {
      if (!sized || !canvas.width || !canvas.height) return null;
      frameValues();
      return Object.fromEntries(Object.entries(ANCHORS).map(([name,point]) => [name,inBox(project(point,values),values.box)]));
    },
    // Project the whole opening, including when the panels are overhead.
    doorway() {
      const { centre, width, height } = garageBay;
      return [[-1,height],[1,height],[1,0],[-1,0]].map(([side,y]) =>
        inBox(project([0,y,centre+side*width/2],values),values.box));
    },
    // Draws a frame now and copies it into a 2D context, for what is laid over the scene (the drops on the glass
    // refract it). The drawing buffer is only good until the frame is shown, so it is drawn and copied at once.
    capture(context, width, height) {
      if (!draw || gl.isContextLost() || !canvas.width) return false;
      frameValues();
      draw(values,detailOf(state));
      context.drawImage(canvas,0,0,width,height);
      return true;
    },
    destroy() {
      gone = true;
      events.abort();
      observer.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
createEnergyScene.fillShape = FILL_SHAPE;
