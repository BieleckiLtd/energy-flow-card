import { finishes, panelHeight, trackDepth, firBase, FIR_SPAN, gridCut, carZ } from "./model.js";
import { FOOT_FADE } from "../gpu-layer.js";

// The sky arc, shared by the Sun and Moon discs (scene.js) and the sky the glass reflects. Azimuth sweeps east to west
// across the whole frame: a body rises at the left edge and sets at the right. Height eases with altitude, so even a
// low winter Sun climbs and comes down again. In picture units: x across the frame, y down from the top in frame
// widths (1.204 at the bottom of the card's 1170 x 1408 picture). The arc's horizon and height go with the frame,
// [card, wide]: in the card's close crop the roofs fill the left of the sky, so a body rises from behind them and
// arcs over them; a wide frame has open sky down to the haze.
export const ARC = { across: .3, horizon: [.19, .36], rise: [.155, .3], ease: .5 };

// On a wide frame the horizon curves a little, as the Earth's does from high up: at its highest behind the house and
// falling away to both sides. How far it lies below its highest at a place across the frame (0 to 1), in picture units;
// curve: that at the right edge (scene.js, horizonCurve).
export const horizonFall = `
uniform float curve;
float horizonFall(float across) {
  float off = (across-.3)/.7;
  return curve*off*off;
}
`;

// Coordinates on film are measured down from the top left in frame widths.
export const screenVertex = `#version 300 es
out vec2 film;
uniform vec2 size;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  film = vec2(p.x, (1.-p.y)*size.y/size.x);
  gl_Position = vec4(p*2.-1., 0., 1.);
}`;

// A single orthographic depth map of the two buildings from the sun's direction.
export const solarProjection = `
uniform vec3 source, east;
vec3 fromSun(vec3 p) {
  vec3 q = p-vec3(4.,2.,-4.);
  return vec3(dot(q,east),dot(q,cross(source,east)),-dot(q,source))/11.;
}
`;

// Each section pivots about its lower roller. Use the same rigid transform
// for the doorway, its floor reflection and its sunlight shadow.
export const moveShutter = `
uniform vec4 rollers[4];
void articulate(inout vec3 p, inout vec3 n) {
  if (int(id)!=${Object.keys(finishes).indexOf("shutter")}) return;
  int i = int(tex.x);
  vec4 hinge = rollers[i];
  mat2 turn = mat2(hinge.w,-hinge.z,hinge.z,hinge.w);
  p.xy = hinge.xy + turn*(p.xy-vec2(${trackDepth},float(i)*${panelHeight}));
  n.xy = turn*n.xy;
}
`;
// The car's two dipped beams on level ground: they widen and overlap ahead of it.
export const beamPool = `
uniform vec3 beams; // how far in the lamps are, how high, and how far to either side of the car's middle
vec3 beamPool(vec2 p) {
  vec2 q = p-vec2(beams.x,${carZ});
  float spread = .27+.24*max(0.,q.x);
  return vec3(.23,.26,.30)*smoothstep(.03,.84,q.x)*exp(-sq((q.x-1.22)/1.73))
    *(exp(-sq((q.y-beams.z)/spread))+exp(-sq((q.y+beams.z)/spread)));
}`;
// The car on its way in or out (valet.js): the whole of it along the drive, its body leaning on its springs, its wheels
// turning, but for their brake calipers (gloss, as is the hub's cap, which looks the same however it is turned).
export const moveCar = `
uniform float part; // what is drawn: 0 the house, 1 the car's body, 2 its wheels
uniform vec3 ride;  // how far the car is from its place (metres), its body's lean and its wheels' turn (radians)
uniform vec3 axles; // the rear one's and the front one's place, and their height
void moveCar(inout vec3 p, inout vec3 n) {
  if (part<.5) return;
  bool wheel = part>1.5;
  float a = !wheel ? ride.y : int(id)==${Object.keys(finishes).indexOf("gloss")} ? 0. : ride.z;
  vec2 hub = vec2(!wheel ? .5*(axles.x+axles.y) : abs(p.x-axles.x)<abs(p.x-axles.y) ? axles.x : axles.y,axles.z);
  mat2 turn = mat2(cos(a),sin(a),-sin(a),cos(a));
  p.xy = hub+turn*(p.xy-hub);
  n.xy = turn*n.xy;
  p.x += ride.x;
}
`;
// The power lines (every finish from "solar" on, see model.js) cast no sun shadow: they are put beyond the map's far
// side, where they are clipped away. Their soft contact shade on the wall and the ground is painted (surfaces.js).
export const growFir = `
uniform float festive;
vec3 firGrow(vec3 p) {
  vec3 b = vec3(${firBase.join(",")});
  vec3 q = p-b;
  q.xz *= mix(.35,1.,smoothstep(0.,.85,festive));
  q.y = q.y*mix(.45,1.,festive)-(1.-festive)*1.45;
  return b+q;
}
`;
const firstLine = Object.keys(finishes).indexOf("solar");
export const shadowVertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=2) in vec2 tex;
layout(location=3) in float id;
${solarProjection}
${moveShutter}
${moveCar}
uniform float pack2, panels; // 0 when battery 2 or solar panels are not there: neither casts a shadow
void main() {
  vec3 p = position, n = vec3(0.);
  articulate(p,n);
  moveCar(p,n);
  int m = int(id);
  bool gone = pack2<.5 && (${["body2","face2","led2"].map(n => `m==${Object.keys(finishes).indexOf(n)}`).join(" || ")})
    || panels<.5 && (m==${Object.keys(finishes).indexOf("frame")} || m==${Object.keys(finishes).indexOf("glass")}
      || m==${Object.keys(finishes).indexOf("recess")} && p.y>2.4);
  gl_Position = id>${firstLine-.5} || gone ? vec4(0.,0.,2.,1.) : vec4(fromSun(p),1.);
}`;
export const depthOnly = `#version 300 es
precision highp float;
void main() {}`;
// The fir's vertices as they are packed (model.js, packFir), and its own shadow.
export const firPlace = `
layout(location=0) in vec4 place;  // from the fir's foot, and how far out along its limb (-1: the trunk)
layout(location=1) in vec4 facing; // the normal, and 1 at a blade's tip
${growFir}
vec3 firPoint() { return firGrow(vec3(${firBase.join(",")})+place.xyz*${FIR_SPAN.toFixed(1)}); }
`;
export const firShadowVertex = `#version 300 es
${firPlace}
${solarProjection}
void main() {
  vec3 p = firPoint();
  p.y = max(0.,p.y);
  gl_Position = vec4(fromSun(p),1.);
}`;
// The part of the picture that holds still between frames (scene.js, keepStill), copied back pixel for pixel.
export const stillFragment = `#version 300 es
precision highp float;
uniform sampler2D stillMap;
out vec4 pixel;
void main() { pixel = vec4(texelFetch(stillMap,ivec2(gl_FragCoord.xy),0).rgb,1.); }`;
// The last look of the scene, fading away over the new one (scene.js, hold).
export const pastFragment = `#version 300 es
precision highp float;
uniform sampler2D pastMap;
uniform float veil;
out vec4 pixel;
void main() { pixel = vec4(texelFetch(pastMap,ivec2(gl_FragCoord.xy),0).rgb,veil); }`;

export const common = `
precision highp float;
${solarProjection}
uniform vec2 size;
uniform vec3 right, up, eye, target;
uniform float width, light, day, dusk, duskGlow, sun, clock, wet, snow, fog;
uniform float frost; // the cold in the air: the halo and the panels' sheen
uniform float lying, rime; // snow lying on what faces up, and frost on the bare ground and the panels (scene.js)
uniform float sunTurn; // how much the Sun is on the move, 0 to 1: the frost glints only then (scene.js, flowAnimator)
uniform vec4 box;
uniform float flare; // how much of the Sun's disc shows past the buildings: its glare and lens flare go with it
uniform float lineFade; // the power lines (and their painted shade) fade out as the camera turns far from rest
uniform float offgrid; // 1 off grid: the grid's pipe is cut on the ground, a red cross over the cut (model.js, gridCut)
uniform vec2 disc, skyShift;
uniform sampler2D noiseMap;
uniform highp sampler2DShadow shadowMap;
out vec4 pixel;

float daylightAt(vec3 point) {
  if (sun<=0.) return 0.;
  vec3 p = fromSun(point)*.5+.5;
  float edge = max(abs(p.x-.5),abs(p.y-.5));
  float visible = texture(shadowMap,p);
  return sun*mix(visible,1.,smoothstep(.415,.5,edge));
}

float noiseAt(vec2 p) {
  vec2 f = fract(p);
  return textureLod(noiseMap,(floor(p)+f*f*(3.-2.*f)+.5)/128.,0.).r;
}
// Five octaves on High; Medium leaves out the finest and Low the two finest, each for its mean.
float cloud(vec2 p) {
#if DETAIL == 0
  return noiseAt(p)*.51 + noiseAt(p*2.1)*.255 + noiseAt(p*4.3)*.13
    + noiseAt(p*8.7)*.07 + noiseAt(p*18.2)*.035;
#elif DETAIL == 1
  return noiseAt(p)*.51 + noiseAt(p*2.1)*.255 + noiseAt(p*4.3)*.13
    + noiseAt(p*8.7)*.07 + .0175;
#else
  return noiseAt(p)*.51 + noiseAt(p*2.1)*.255 + noiseAt(p*4.3)*.13 + .0525;
#endif
}
float grain() {
  return fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))) - .5;
}
float sq(float x) { return x*x; }
float glow(vec2 p) { return exp(-dot(p,p)); }
float fleck(vec2 p) {
  vec3 v = fract(p.xyx*vec3(.1031,.11369,.13787));
  v += dot(v,v.yzx+19.19);
  return fract((v.x+v.y)*v.z);
}
// Frost crystals that catch the Sun as it moves: sparse flashes that stay where they are on what they lie on (p in
// metres, so many cells to the metre), each as its own face comes round to the Sun, and none while it stands still.
// Weigh them by the sunlight that reaches there. Not on Low.
float iceSparkle(vec2 p, float scale) {
#if DETAIL < 2
  if (sunTurn<=0.) return 0.;
  vec2 t = p*scale, d = abs(fract(t)-.5);
  float key = fleck(floor(t)+124.8);
  float flash = pow(max(0.,cos(370.*key+dot(source,vec3(13.,17.,11.))*(.5+key))),14.);
  return sunTurn*smoothstep(.79,.97,key)*flash*(exp(-dot(d,d)*125.)+.29*exp(-min(d.x,d.y)*38.-length(d)*4.));
#else
  return 0.;
#endif
}
`;

// A panoramic sky shared by the backdrop and the materials, on the sky arc (ARC
// above). Midday lies straight behind the house along the resting view (-45°).
export const atmosphere = `
${horizonFall}uniform float cover, storm;
uniform vec4 moon; // position, illumination, tilt (radians)
uniform float moonlight;
uniform sampler2D lunarMap;

// Keep a hint of cool moonlight on charcoal after twilight in dark mode.
// The warm windows and coloured power flows keep their own colours.
vec3 nightLight(vec3 colour) {
  float night = (1.-light)*(1.-smoothstep(0.,.36,day));
  float grey = dot(colour,vec3(.2126,.7152,.0722));
  return mix(colour,vec3(grey),.82*night);
}
// What the open sky lights the house and the snow with: white by day, cool after dark. The light picture is a pale one
// day and night, near-white ground under a soft sky, its night a little bluer (pale: how far it is that night).
vec3 skyLight() {
  return nightLight(mix(mix(vec3(.66,.737,.916),vec3(1.03,1.085,1.17),light),vec3(1.+.09*light),day));
}
float pale() { return light*(1.-day); }
// The same light on lying snow: in the light picture next to white, where a bluer one would turn it violet.
vec3 snowLight() { return mix(skyLight(),vec3(1.13,1.11,1.07),light); }
// How much rain and thunder darken the sky: less in the light picture, so what is written there stays readable.
float downpour() { return (.26*wet+.23*storm)*(1.-.76*light); }

// The sky's colour high up and down at the haze, without the Sun, clouds and weather. A pale one makes room for the
// twilight's colours, which would burn out to white on top of it.
vec3 skyHigh() {
  return (mix(vec3(.078,.102,.182),mix(vec3(.293,.46,.689),vec3(.312,.352,.454),cover),day)
    +light*mix(vec3(.615,.680,.728),vec3(.275,.356,.397),day))*(1.-.56*pale()*dusk);
}
vec3 skyLow() {
  return (mix(vec3(.087,.106,.174),vec3(.193,.204,.25),day)+light*mix(vec3(.833,.842,.822),vec3(.70,.715,.71),day))
    *(1.-light*dusk*(.56-.24*day));
}

uniform vec3 arc; // the arc's horizon, height and easing for this frame (scene.js)
vec2 skyUV(vec3 ray) {
  return vec2(.5+${ARC.across}*(atan(ray.z,ray.x)+${Math.PI/4}), arc.x-arc.y*sign(ray.y)*pow(abs(ray.y),arc.z));
}

// The Moon's radius, a little larger on the light picture's pale sky, where it stands out less.
float moonSize() { return mix(.028,.036,light); }

// Resolve the Moon as a lit sphere. The phase and rotation of the terminator
// follow the lab's illumination and tilt, including a little earthshine.
vec3 moonDisc(vec3 background,vec2 q,float aa) {
  float r = length(q);
  vec3 halo = vec3(.125,.145,.195)*pow(moon.z,.75)*(.67*glow(q*.54)+.33*glow(q*.23));
  vec3 around = background+halo;
  if (light>.5) {
    float off = max(0.,r-1.);
    around = background+max(vec3(0.),1.02-background)*min(1.,.80*exp(-3.4*off)+.30*exp(-.9*off))*(.55+.45*moon.z);
  }
  if (r>1.+aa) return around;
  vec3 n = vec3(q,sqrt(max(0.,1.-r*r)));
  float k = 2.*moon.z-1.;
  vec3 lamp = vec3(vec2(cos(moon.w),sin(moon.w))*sqrt(max(0.,1.-k*k)),k);
  float facing = dot(n,lamp);
  float phase = smoothstep(-aa,aa,facing);
  // NASA SVS, Ernie Wright, LRO / LROC WAC (ASU). Near hemisphere of
  // lroc_color_poles_1k.jpg, https://science.nasa.gov/svs/cgi-moon-kit/
  vec2 st = .5+vec2(atan(n.x,max(.0001,n.z)),asin(clamp(n.y,-1.,1.)))/3.14159265;
  float lod = log2(max(1.,90.*aa))+.41*(1.-n.z);
  float albedo = textureLod(lunarMap,st,lod).r;
  float reflectance = clamp(1.13*albedo+.14,.24,1.);
  float incidence = max(0.,facing);
  float scattering = 2.*incidence/max(.002,incidence+n.z);
  vec3 lit = vec3(.956,.972,1.)*reflectance*(.65+.22*scattering+.16*sqrt(incidence));
  vec3 earthshine = background*.74+vec3(.044,.052,.068)*albedo;
  if (light>.5) {
    // On the light picture's pale sky a part of a disc alone reads as a chip of something. There the whole ball shows:
    // the lit face white with slate seas, the rest a shade of the sky with the seas faint in it, a bright rim all
    // round and a white glow about it.
    float seas = smoothstep(.30,.86,albedo+.10);
    lit = mix(vec3(.60,.665,.765),vec3(1.),seas);
    earthshine = background*mix(vec3(.80,.815,.84),vec3(.90,.905,.915),seas);
    float limb = smoothstep(.84,.985,r);
    lit = mix(lit,vec3(1.),.85*limb);
    earthshine = mix(earthshine,vec3(.97,.985,1.),.42*limb);
    phase = smoothstep(-.05-aa,.09+aa,facing);
  }
  return mix(around,mix(earthshine,lit,phase),1.-smoothstep(1.-aa,1.+aa,r));
}

vec3 sky(vec2 p, float aspect, bool camera) {
  if (camera) p -= skyShift;
  // The pale night's sky lightens towards the right, where the charts lie over it, and sooner towards the ground.
  float low = smoothstep(0.,.63-.2*pale(),camera ? p.y-horizonFall(p.x) : p.y);
  vec3 col = mix(skyHigh(),skyLow(),low+(1.-low)*.72*pale()*smoothstep(.2,.95,p.x));
  float warmth = glow((p-disc)*vec2(2.2,3.4));
  col += dusk*vec3(.21,.087,.076)+duskGlow*vec3(.73,.318,.069)*warmth;
  col *= 1.-downpour();
  col += .106*snow;
  float blur = 1.204/size.y;
  vec2 d = (p-disc)*vec2(aspect,1.);
  float r = length(d);
  float high = smoothstep(.03,.46,pow(max(0.,source.y),${(1/ARC.ease).toFixed(2)}));
  vec3 beam = mix(vec3(1.,.712,.435),vec3(1.,.971,.926),high);
  float clear = smoothstep(.4,1.,sun);
  float core = exp(-sq(r/.032));
  float bloom = .59*exp(-r*11.)+.235*exp(-r*4.);
  // The sharp solar lobe on the glass is evaluated separately by its BRDF.
  col += beam * (sun*(camera ? core+bloom*flare : .43*bloom)+day*.248*cover*glow(d*vec2(5.,10.)));
  if (camera && clear*flare>0.) {
    float angle = atan(d.y,d.x);
    float rays = pow(abs(cos(angle*6.+.82)),28.)+.62*pow(abs(cos(angle*9.+1.9)),39.);
    float ring = (r-.264)*81.;
    vec3 spectrum = exp(-pow(abs(vec3(ring)+vec3(1.13,0.,-1.13)),vec3(2.)));
    col += clear*flare*(spectrum*.031+beam*(.192*rays*exp(-r*9.)+.062*exp(-r*2.)));
  }
  // On the light picture's pale sky a low sun's glow would burn out to white: there it keeps its colour, and only
  // the disc itself is white.
  col = mix(col,col/max(1.,max(col.r,max(col.g,col.b))),light*(1.-high)*(1.-pale())*(1.-exp(-sq(r/.075))));
  // The ice halo follows the visible disc. Keep it out of the reflected sky:
  // the panels have their own highlight, independent of the halo's strength.
  if (camera && frost>0.) {
    bool solar = sun>0.;
    float radius = length((p-(solar ? disc : moon.xy))*vec2(aspect,1.));
    float arcIce = radius-(solar ? .186 : .102);
    float intensity = frost*(solar ? .50 : .25);
    vec3 prismatic = exp(-pow(abs((vec3(arcIce)+vec3(.003,0.,-.003))*125.),vec3(2.)));
    col += intensity*(.154*prismatic+vec3(.095,.16,.236)*exp(-sq(arcIce*33.))*.59+
      vec3(.094,.15,.227)*exp(-radius*8.));
  }
  if (moonlight > 0.) {
    vec2 q = (p-moon.xy)*vec2(aspect,1.)/moonSize();
    if (camera) col = mix(col,moonDisc(col,q,blur/moonSize()*.72),moonlight);
    else col += vec3(.16,.18,.21)*glow(q*.4)*moonlight*moon.z;
  }
  // (Worked out only where they show: they are gone from .525 down, the band above the haze.)
  if (camera) {
    p -= skyShift*.52;
    p.y -= horizonFall(p.x);
  }
  float aloft = cover > 0. ? 1.-smoothstep(.23,.525,p.y) : 0.;
  if (aloft > 0.) {
    // Two wind-sheared strata flatten as they recede toward the horizon.
    float depth = .68/max(.68-p.y,.126);
    vec2 q = vec2((p.x-.5)*depth,depth);
    vec2 far = q*6.2 + vec2(17.-clock*.022,4.);
    vec2 near = q*2.8 + vec2(3.-clock*.039,37.)-(camera ? skyShift*1.63 : vec2(0.));
    near += .47*vec2(noiseAt(far*.33),noiseAt(far*.28));
    float haze = cloud(far);
    float n = cloud(near), top = cloud(near-vec2(.067,.18));
    float edge = clamp(.49+2.7*(n-top)+.61*(haze-.5),0.,1.);
    float amount = smoothstep(.64-.39*cover,.92-.30*cover,n*.79+haze*.21);
    vec3 grey = mix(vec3(.114,.138,.194),vec3(.425,.454,.524),day) + light*mix(vec3(.60,.617,.63),vec3(.37),day);
    vec3 lit = grey*(.54+edge*.89-(.39*wet+.24*storm)*(1.-.76*light)) + dusk*vec3(.36,.18,.084);
    lit += (sun+.58*day*cover)*glow(d*vec2(5.,9.))*vec3(.38,.328,.26)+snow*.13;
    col = mix(col,lit,(.09*haze+amount*.46)*(.69+.31*cover)*aloft);
  }
  return nightLight(mix(col,vec3(.46,.49,.56)+light*.31,fog*.61));
}

`;

export const environment = `#version 300 es
${common}
${atmosphere}
in vec2 film;
uniform sampler2D mirror;
uniform float festive;
uniform vec3 ride;  // the car's way out (moveCar)
uniform vec2 lamps; // its brake and reverse lamps, 0 to 1
uniform vec2 headlights; // running lights and dipped beams
${beamPool}

// How far a point on the ground is from the buildings' walls, in metres.
float wallDistance(vec2 p) {
  return min(length(max(abs(p-vec2(3.61,-3.02))-vec2(3.61,3.02),0.)),
             length(max(abs(p-vec2(3.95,-7.68))-vec2(3.61,3.02),0.)));
}
float hash(vec2 p) {
  vec3 q = fract(p.xyx*.1031);
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
const float FIR_MARKS = 2.4; // metres from the fir's foot past which its shade and its drift are less than a colour step
vec2 groundStep; // how far the ground point moves from one pixel to the next (main), for the glints' size
// Filling the page (state.fill), the lying snow fades out over the frame's foot, as the falling snow does
// (gpu-layer.js, FOOT_FADE): 1 where it is gone (main).
uniform float filled;
float foot;

// The lying snow's surface, in metres above the ground: barely there, low swells and a fine grain (not on Low); a
// soft bank along the drip line a little out from the walls, the snow thin right under the eaves; and round the fir's
// foot a shallow well under its branches with a low bank just outside them.
float drifted(vec2 p) {
  float h = .1*noiseAt(p*.37+vec2(5.3,1.7))+.025*noiseAt(p*1.2+vec2(9.2,3.4));
#if DETAIL < 2
  h += .003*noiseAt(p*7.3+vec2(1.,6.));
#endif
  float wall = wallDistance(p);
  h += .05*exp(-sq((wall-.52)*3.1))-.03*exp(-wall*6.);
  float r = length(p-vec2(${firBase[0]},${firBase[2]}));
  if (festive>0. && r<FIR_MARKS) {
    h += festive*(.04*exp(-sq((r-1.)*2.4))-.05*glow(vec2(r*1.4)));
  }
  return h;
}

// Snow lying on the ground (while it snows and freezes), over the bare ground's colour. Shaded as the house is, by the sky's fill
// (brightest from up and to the left, surfaces.js) and the Sun where it reaches, so its low swells and banks just
// read; the hollows go a little cooler. Close in under the eaves and under the fir it lies thin, the ground showing in
// patches. Through the window the room's lamp throws a warm pool on it after dark, the glazing bars' shadows in it.
// Here and there a crystal's face catches the light: a speck that flashes and fades as the eye moves and with time.
vec3 snowCover(vec3 p, vec3 bare, float nearWall, float occlusion) {
  const float e = .035;
  float h = drifted(p.xz);
  vec2 slope = vec2(drifted(p.xz+vec2(e,0.))-h,drifted(p.xz+vec2(0.,e))-h)/e;
  vec3 n = normalize(vec3(-slope.x,1.,-slope.y));
  float fill = (.83+.246*n.y-.409*n.x-.179*n.z)/1.076;
  float beam = daylightAt(p);
  float key = beam*(max(0.,dot(n,source))-max(0.,source.y));
  vec3 skyTint = snowLight();
  vec3 col = vec3(.81,.857,.93)*skyTint*mix(.47,.97,light);
  col *= fill+1.4*key;
  col *= mix(vec3(.9,.94,1.),vec3(1.),smoothstep(.9,1.04,fill));
  col *= 1.-(.3-.12*light)*occlusion-.14*exp(-nearWall*7.);
  col *= 1.-mix(.22,.11,light)*(sun-beam);
  float cover = smoothstep(.02,.42,nearWall+.26*(noiseAt(p.xz*5.3)-.5));
  if (festive>0.) {
    vec2 d = p.xz-vec2(${firBase[0]},${firBase[2]});
    if (dot(d,d)<FIR_MARKS*FIR_MARKS) {
      col *= 1.-festive*(.34*glow(d*1.65)+.3*glow(d*10.));
      cover *= 1.-festive*.55*glow(d*2.1);
    }
  }
  // The lamp stands back in the room behind the window (facade, surfaces.js): a ray from it to here crosses the
  // window's plane where it says whether the glass, a bar or the wall is in the way.
  vec3 lamp = vec3(6.02,2.45,-1.6), ray = p-lamp;
  if (p.z>0.) {
    vec2 pane = lamp.xy+ray.xy*(-lamp.z/ray.z)-vec2(6.02,1.375);
    vec2 inside = smoothstep(vec2(.03),vec2(.12),vec2(.9,.69)-abs(pane));
    vec2 bars = smoothstep(.012,.05,abs(pane));
    float pool = inside.x*inside.y*bars.x*bars.y*ray.y*ray.y/pow(dot(ray,ray),1.5);
    col += vec3(1.,.66,.36)*pool*(1.-day)*mix(1.5,.5,light);
  }
  float hidden = mix(.42,1.,cover);
#if DETAIL < 2
  vec2 cells = p.xz*34., cell = floor(cells);
  vec2 at = .2+.6*vec2(hash(cell+17.3),hash(cell+31.7));
  float phase = hash(cell+5.1)*6.2832;
  vec2 offset = (fract(cells)-at)/max(groundStep*34.,vec2(1e-4));
  float flash = pow(max(0.,sin(phase+dot(eye,vec3(41.,23.,37.))+clock*(.35+.5*hash(cell+9.4)))),10.);
  float size = clamp(.5/max(groundStep.x,groundStep.y)/34.,0.,1.);
  float glint = step(.92,hash(cell))*flash*glow(offset*1.1)*size*cover;
  col += mix(vec3(1.,.95,.86),vec3(.82,.92,1.),at.x)*glint*(.26+.22*day+.14*light);
#endif
  return mix(bare,col,hidden);
}

// The mirror is rendered from below the floor. The cone of reflected light
// widens away from the wall. Rain reduces the roughness and disturbs the normal.
vec3 floorColour(vec3 p) {
  vec3 base = mix(vec3(.092,.094,.103),mix(vec3(.962,.974,.992),vec3(.958,.978,1.008),pale()),light);
  float nearWall = wallDistance(p.xz);
  float occlusion = exp(-nearWall*1.15);
  vec3 col = base*(1.-(.46-.18*light)*occlusion-.24*exp(-nearWall*7.));
  if (festive>0.) {
    vec2 d = p.xz-vec2(${firBase[0]},${firBase[2]});
    if (dot(d,d)<FIR_MARKS*FIR_MARKS) col *= 1.-festive*(.56*glow(d*1.65)+.39*glow(d*10.));
  }
  float beam = daylightAt(p);
  col *= 1.-mix(.28,.12,light)*(1.-foot)*(sun-beam);
  if (lying*(1.-foot)>0.) col = mix(col,snowCover(p,col,nearWall,occlusion),lying*(1.-foot));
#if DETAIL < 2  // Low has no mirror
  vec2 uv = gl_FragCoord.xy/size;
  uv.x += wet*.009*(noiseAt(p.xz*vec2(4.,57.))-.5);
  float footprint = (.063+.064*nearWall)*(1.-.51*wet);
  // MIRROR: the mirror's size as a share of High's (scene.js), for the same blur from a smaller one.
  float lod = log2(max((2.45-.42*wet)*MIRROR,footprint*float(textureSize(mirror,0).x)/width));
  vec4 reflected = textureLod(mirror,uv,lod);
  float amount = (.35+.15*wet)*exp(-nearWall*(.36-.17*wet))*(1.-.84*lying);
  col += (reflected.rgb-base*reflected.a)*amount;
#endif
  // Frost on the bare ground: a fine dusting round the house that thins out to nothing a few metres from it, the
  // polished floor still showing through, and more of it the colder it gets. Close in under the eaves there is little
  // of it, in patches, as with the snow.
  if (rime>0.) {
    float grains = fleck(floor(p.xz*98.));
    float dust = .65*noiseAt(p.xz*3.4)+.35*noiseAt(p.xz*11.);
    float open = mix(.16,1.,smoothstep(.05,1.5,nearWall+.7*(noiseAt(p.xz*2.3)-.5)));
    float amount = rime*(1.-foot)*(1.-smoothstep(.55,5.5,nearWall))*(.74+.26*dust)*.79*open;
    col = mix(col,vec3(.719,.817,.947),amount*(.156+.15*dust+.065*grains));
    col += amount*(.043*(grains-.45)+.98*beam*iceSparkle(p.xz,4.));
  }
  // The car out on the drive: the shade under it. And what its lamps throw on the ground behind it.
  if (ride.x<0.) {
    vec2 off = max(abs(p.xz-vec2(2.72+ride.x,${carZ}))-vec2(2.05,.80),0.);
    col *= 1.-.84*smoothstep(0.,.7,-ride.x)*exp(-length(off)/.24);
  }
  // Its dipped beams on the drive ahead of it, until its nose is through the door (surfaces.js has them inside).
  if (headlights.y>0. && beams.x<0.) col += headlights.y*smoothstep(0.,-.5,beams.x)*beamPool(p.xz);
  if (lamps.x+lamps.y>0.) {
    vec2 q = p.xz-vec2(.38+ride.x,${carZ});
    float pool = smoothstep(.12,-.5,q.x)*exp(-sq(min(0.,q.x+.35)/1.15)-sq(q.y/1.25));
    col += (1.-.7*light)*pool*(lamps.x*vec3(.27,.018,.012)+lamps.y*vec3(.21,.205,.19));
  }
  if (p.z>.17 && p.x>2.7 && p.x<3.5)
    col *= 1.-.47*lineFade*exp(-sq((p.x-3.09)*11.))*(1.-smoothstep(3.,5.1,p.z))
      *(1.-offgrid*(1.-smoothstep(${(gridCut.half-.03).toFixed(3)},${(gridCut.half+.01).toFixed(3)},abs(p.z-${gridCut.z.toFixed(3)}))));
  return col;
}

void main() {
  vec2 uv = vec2(film.x-.5,.5*size.y/size.x-film.y);
  vec3 pos = target+width*(uv.x*right+uv.y*up);
  vec3 ground = pos-eye*(pos.y/eye.y);
  groundStep = fwidth(ground.xz);
  foot = filled*smoothstep(${(1-FOOT_FADE).toFixed(3)},1.,film.y*size.x/size.y);
  vec2 p = vec2(film.x,film.y*size.x/size.y*1.204);
  float level = p.y-horizonFall(p.x), mist = smoothstep(.31,.724,level);
  vec3 col = level<.724 ? sky(p,1.204*size.x/size.y,true) : vec3(0.);
  if (mist>0.) col = mix(col,floorColour(ground),mist);
  col *= 1.-.115*dot(p-vec2(.5,.602),p-vec2(.5,.602));
  pixel = vec4(col+grain()/255.,1.);
}`;

// Follow the underside of the garage roof in model space. One continuous
// cable across both slopes and the eave, with a bulb in each shallow dip.
const roofBulbs = 28*2+54, firBulbs = 82;
export const cableVertices = 2*roofBulbs+1, bulbCount = roofBulbs+firBulbs;
// The string switches on and off as a run along it (scene.js, flowAnimator): from its far end on the left, at the foot
// of the garage's gable, over the gable and along the eave, then round the fir from its crown down to its foot.
// strandRun: the run's tail and head (0 to 1 of the way). A bulb lights as the head passes it and goes out as the tail
// does, each over STRAND_FADE bulbs' worth of the run; the warm light they throw on the walls and the fir goes with
// them. along: a place in the run, in bulbs from its start.
const STRAND_FADE = 6;
export const strandLit = `
uniform vec2 strandRun;
float strandLit(float along) {
  vec2 reach = strandRun*${bulbCount+STRAND_FADE}.-along;
  return clamp(reach.y/${STRAND_FADE}.,0.,1.)*clamp(1.-reach.x/${STRAND_FADE}.,0.,1.);
}
// The place in the run of the fir's bulbs at a height above its foot (metres): the spiral below, crown first.
float firAlong(float height) {
  float t = clamp((height-.47)/2.36,0.,1.);
  return ${bulbCount}.-${firBulbs}.*(1.-pow(1.-t,${(1/.62).toFixed(4)}));
}`;
export const strandVertex = `#version 300 es
uniform vec3 right, up, eye, target;
uniform vec2 size;
uniform float width, pass, strandWidth, shimmer;
${strandLit}
${growFir}
out float intensity;
void main() {
  const int wire = ${cableVertices};
  bool bulb = gl_VertexID>=wire;
  float s = bulb ? float(gl_VertexID-wire)+.5 : float(gl_VertexID)*.5;
  vec3 p;
  if (gl_VertexID>=wire+${roofBulbs}) {
    // Spiral around the branch tips, using fewer bulbs per turn near the crown.
    float t = 1.-pow(1.-(s-${roofBulbs}.)/${firBulbs}.,.62);
    float a = 34.56*t+.7;
    float r = .77*pow(1.-t,.76)+.025*sin(13.*s);
    p = firGrow(vec3(${firBase.join(",")})+vec3(r*cos(a),.47+2.36*t+.04*sin(3.*a),r*sin(a)));
    if (p.y<0.) { gl_Position = vec4(0.,0.,2.,1.); return; }
  } else {
    vec3 corner = vec3(-.205,2.276,.185);
    p = corner + vec3(7.62*max(0.,s-56.)/54.,1.9*(1.-abs(min(s,56.)/28.-1.)),3.2*(min(s,56.)/28.-2.));
    p.y -= .017*fract(s)*2.+(bulb ? .014 : 0.);
  }
  p.y *= pass;
  p -= target;
  gl_Position = vec4(dot(p,right)*2./width,dot(p,up)*2./width*size.x/size.y,-dot(p,eye)/22.,1.);
  gl_PointSize = max(5.,.17*strandWidth/width);
  float seed = fract(sin(s*19.17)*4732.);
  float wave = sin(shimmer*(1.7+seed*2.3)+s*7.3);
  float along = gl_VertexID>=wire+${roofBulbs} ? ${2*roofBulbs+firBulbs}.-s : s;  // the fir's crown first
  intensity = bulb ? strandLit(along)*(1.-.62*pow(max(0.,wave),4.)) : -1.;
}`;
export const strandFragment = `#version 300 es
precision highp float;
in float intensity;
uniform float fog, light, day;
out vec4 pixel;
void main() {
  if (intensity<0.) {
    pixel = vec4(.094,.09,.08,.45);
    return;
  }
  float r = length(gl_PointCoord-.5)*2.;
  float aa = .5*fwidth(r);
  float core = 1.-smoothstep(.2-aa,.2+aa,r);
  float halo = exp(-5.5*r*r);
  vec3 warm = mix(vec3(1.,.59,.16),vec3(1.,.96,.81),core);
  // Near-white would not show on a pale night's walls and ground: there the bulbs burn golden.
  warm = mix(warm,mix(vec3(1.,.66,.12),vec3(1.,.87,.42),core),light*(1.-day));
  pixel = vec4(warm,min(1.,core+.63*halo)*intensity*(1.-.32*fog));
}`;

// Icicles under the front eave, where the festive string hangs when it is lit (never both: scene.js, flowAnimator), and
// along the canopy over the door. Slim rods in a few loose clusters with bare eave between them, some long ones among the
// short, none where the solar conduit comes down the wall; more of them and longer the colder it gets (icicles, 0 to 1). Per vertex: the root (3), the angle
// round it, how far down it, its length and radius (metres), and a number of its own (0 to 1).
export const ICICLE_STRIDE = 8;
export function icicleMesh() {
  const vertices = [], indices = [], sides = 7, rings = 7;
  let seed = 4711;
  const chance = () => (seed = seed*16807%2147483647)/2147483647;
  function icicle(x,y,z,length,radius) {
    const start = vertices.length/ICICLE_STRIDE, own = chance();
    for (let r=0; r<=rings; r++) for (let s=0; s<sides; s++)
      vertices.push(x,y,z,s/sides*Math.PI*2,r/rings,length,radius,own);
    for (let r=0; r<rings; r++) for (let s=0; s<sides; s++) {
      const a = start+r*sides+s, b = start+r*sides+(s+1)%sides;
      indices.push(a,b,b+sides,a,b+sides,a+sides);
    }
  }
  for (let x=-.17; x<7.4; x+=.07+.13*chance()) {
    const cluster = .5+.5*Math.sin(x*2.1+.8)*Math.sin(x*5.3+2.), k = chance()**1.7;
    if (x>2.62 && x<3.2 || cluster<.45 && chance()<.8) continue;
    icicle(x,2.302,.168+.012*chance(),.06+.17*cluster+.5*cluster*k,.015+.02*k+.007*cluster);
  }
  for (let z=-8; z<-6.66; z+=.13+.18*chance()) icicle(-.295,2.222,z,.04+.2*chance()**1.6,.011+.01*chance());
  return { vertices: Float32Array.from(vertices), indices: Uint16Array.from(indices) };
}
export const icicleVertex = `#version 300 es
layout(location=0) in vec3 root;
layout(location=1) in vec4 shape; // angle, down it, length, radius
layout(location=2) in float own;
uniform vec3 right, up, eye, target;
uniform vec2 size;
uniform float width, pass, icicles;
out vec3 world, N;
out vec2 at; // down it, its own number
void main() {
  float grown = clamp(icicles*1.45-own*.45,0.,1.), t = shape.y, len = shape.z*grown;
  // Rippled down its length, as water freezes over it ring by ring.
  float ripple = sin(t*len*75.+own*9.);
  float radius = shape.w*(.45+.55*grown)*pow(1.-t,.72)*(1.+.13*ripple);
  vec3 way = vec3(cos(shape.x),0.,sin(shape.x));
  world = root+way*radius-vec3(0.,t*len,0.);
  N = normalize(way+vec3(0.,.2*ripple-.12,0.));
  at = vec2(t,own);
  vec3 p = world*vec3(1.,pass,1.)-target;
  gl_Position = grown<=0. ? vec4(0.,0.,2.,1.) :
    vec4(dot(p,right)*2./width,dot(p,up)*2./width*size.x/size.y,-dot(p,eye)/22.,1.);
}`;
export const icicleFragment = `#version 300 es
#define DETAIL 2
${common}
${atmosphere}
in vec3 world, N;
in vec2 at;
uniform float pass;
void main() {
  vec3 n = normalize(N), view = eye*vec3(1.,pass,1.);
  float rim = pow(1.-clamp(dot(n,view),0.,1.),1.6), across = dot(n,right);
  vec3 skyTint = skyLight();
  float fill = .83+.246*n.y-.409*n.x-.179*n.z;
  vec3 col = mix(vec3(.5,.6,.7),vec3(.9,.96,1.),rim)*skyTint*(.5+.5*day)*fill;
  // The light bent through it: a bright line down one side, a fainter one down the other, a darker core between.
  float line = exp(-sq((across+.42)*5.5))+.5*exp(-sq((across-.62)*8.));
  col += line*mix(vec3(.38,.44,.55),vec3(.62,.66,.7),day);
  float beam = daylightAt(world+.05*eye);
  col += beam*vec3(1.,.93,.8)*(.35*rim+.9*pow(max(0.,dot(n,normalize(view+source))),24.));
  // After dark the lit window glows in those round it, and here and there a tip winks.
  float near = exp(-sq(max(0.,abs(world.x-6.02)-.8)*1.5))*step(0.,world.z);
  col += (1.-day)*vec3(1.,.63,.3)*near*(.16+.5*line+.25*at.x);
  float wink = pow(max(0.,sin(at.y*40.+dot(eye,vec3(31.,17.,23.))+clock*(.5+at.y))),14.);
  col += .6*wink*smoothstep(.5,1.,at.x);
  col = mix(col,vec3(.38,.414,.49)+light*.32,.12*fog);
  pixel = vec4(col,mix(.5,.95,clamp(rim+line,0.,1.)));
}`;

// The lens ghosts: where on the axis from the Sun's disc through the frame's centre (0 at the disc), radius (picture
// units), colour and strength. Each is a disc with nothing outside it, so scene.js draws each in its own square.
export const GHOSTS = [
  [.34,.016,".74,.88,1.",.134], [.61,.051,".62,.81,1.",.05], [.87,.024,".44,1.,.79",.083],
  [1.19,.065,"1.,.77,.48",.043], [1.41,.031,".84,.62,1.",.059],
];

// Optical ghosts lie along the lens axis, independently of what surface
// is behind them. These are separate from the reflections on the geometry.
export const optics = `#version 300 es
${common}
in vec2 film;
uniform float snowfall; // 0 while the card's own snow (crystals and all) falls over the scene
// The wind (scene.js, windDrive): the rain's lean or the snow's drift (across for each unit down, + to the right),
// how far it has carried the snow across and brought it down (seconds of still air's fall) and its strength (0 to 1);
// and how fast it carries the snow across for each unit it falls.
uniform vec4 wind;
uniform float drift;
float ghost(vec2 q,float r) {
  float d = length(q)/r;
  return (1.-smoothstep(.69,1.,d))*(.33+.72*smoothstep(.41,.89,d));
}
float layer(vec2 p, float speed, float scale) {
  vec2 cells = p*scale;
  if (snow>0.) cells -= wind.yz*speed;
  else cells.y -= clock*speed;
  vec2 cell = floor(cells);
  float seed = noiseAt(cell);
  vec2 q = fract(cells)-(.22+.56*fract(vec2(143.2,635.7)*seed));
  if (snow>0.) {
    q.x += sin(seed*100.+clock*1.23)*.091;
    // carried fast, a flake blurs a little along its path; a wind drives more of them past
    vec2 path = normalize(vec2(drift,1.));
    float along = dot(q,path), blur = 1.+.3*wind.w*abs(path.x);
    q = (q-along*path)*blur+along*path/blur;
    return exp(-dot(q,q)*363.)*smoothstep(.3-.14*wind.w,.95,seed);
  }
  return exp(-sq(q.x*46.)-sq(q.y*5.)) * smoothstep(.84-wet*.55,1.,seed);
}
void main() {
  if (sun>.4) {
    vec2 ratio = vec2(1.204*size.x/size.y,1.);
    vec2 p = (vec2(film.x,film.y*ratio.x)-disc-skyShift)*ratio;
    vec2 axis = (vec2(.5,.548)-disc-skyShift)*ratio;
    vec3 c = ${GHOSTS.map(([at,r,colour,k]) => `vec3(${colour})*ghost(p-${at}*axis,${r})*${k}`).join("\n           + ")};
    pixel = vec4(c*smoothstep(.4,1.,sun)*flare,1.);
    return;
  }
  vec2 p = film;
  p.x -= wind.x*p.y;
  float a = snow>.5 ? layer(p,1.36,24.)+.55*layer(p,1.16,38.) :
    layer(p,32.,15.)+.59*layer(p,38.,24.);
  // fading out towards the frame's foot, so it does not stop short there (as the card's own snow and drops on the
  // glass do: gpu-layer.js, FOOT_FADE)
  a *= 1.-smoothstep(${(1-FOOT_FADE).toFixed(3)},1.,film.y*size.x/size.y);
  pixel = vec4(.86,.915,1.,a*(snow>.5?.91*snowfall:.21+.21*wet));
}`;
