import { finishes, firBase, trackDepth, bayWallZ, chargerX, chargerY, carZ, GLOW_REACH, meterBox, gridCut, garageBay } from "./model.js";
import { common, atmosphere, moveShutter, moveCar, beamPool, firPlace, strandLit } from "./shaders.js";

export const names = Object.keys(finishes);
export const materialNames = names.map((name,i) => `const int M_${name} = ${i};`).join("\n");

// The pulses' own colours: solar's, and the grid's when power comes in from the street.
export const SOLAR_PULSE = [1,.782,.24], GRID_PULSE = [.96,.98,1];
const vec3 = (c) => `vec3(${c.map(v => v.toFixed(3)).join()})`;

// A power line's pulse here, for its tube (surface, conduit) and its halo (glowFragment): its colour, lit to full by its
// strongest channel and no further, so a colour stays itself (light added on top clipped both batteries' pulses to the
// same pale cyan), and pushed a third further from its grey, so it burns vivid rather than pastel; and how strong it is
// here, 0 to 1. Needs uv and mat.
const pulseLight = `
uniform vec4 flow; // signed intensities for solar, pack 1, pack 2 and grid
uniform float homePulse;
uniform vec3 pulseBeat; // distance since crossing, cycle distance, the cycle's number modulo 12
uniform vec4 evMix;
uniform vec3 evColor;
uniform vec3 packPulse[2]; // each battery's own colour (the card's, or the more colourful of its chosen finishes)
// The colours of battery 1's, battery 2's and the grid's own lines, each on 12 beats: the sources take turns (scene.js, beatTints).
uniform vec3 lineTint[36];
const vec3 gold = ${vec3(SOLAR_PULSE)};
const vec3 white = ${vec3(GRID_PULSE)};
uniform vec4 lineLag; // an outgoing pulse's wait in the meter box, as U: solar, pack 1, pack 2, grid (model.js, lags)
uniform float homeLag; // and the house lanes'
float boxLag() {
  return mat==M_solar ? lineLag.x : mat==M_pack1 ? lineLag.y : mat==M_pack2 ? lineLag.z : mat==M_grid ? lineLag.w : homeLag;
}
// U is zero at the box. An incoming head reaches zero as the beat does; the outgoing head leaves it boxLag later, the
// time the pulse takes to cross the box. Modulo also allows several heads on the grid.
float wirePulse(float direction) {
  float behind = mod(pulseBeat.x-direction*uv.x-max(direction,0.)*boxLag(),pulseBeat.y);
  return smoothstep(0.,2.,behind)*(1.-smoothstep(4.,148.,behind));
}
float pulseStrength() {
  return mat==M_solar ? flow.x : mat==M_grid ? flow.w : mat==M_pack1 ? flow.y : mat==M_pack2 ? flow.z : homePulse;
}
// The colour of the pulse that is at u along this line.
vec3 pulseColour(float u) {
  vec3 colour = mat==M_solar ? gold : white;
  // Colours that take turns go by the beat at the box when this pulse left. Its tail keeps
  // the same colour even after the next pulse has started.
  float launch = pulseBeat.z+floor((pulseBeat.x-u-boxLag())/pulseBeat.y);
  int line = mat==M_pack1 ? 0 : mat==M_pack2 ? 1 : mat==M_grid ? 2 : -1;
  if (line>=0) colour = lineTint[line*12+int(mod(launch,12.))];
  else if (mat==M_home) {
    if (uv.y<.5) colour = gold;
    else if (uv.y<2.5) {
      colour = packPulse[uv.y<1.5 ? 0 : 1];
      int beat = int(mod(launch,2.));
      colour = mix(colour,evColor,evMix[(uv.y<1.5 ? 0 : 2)+beat]);
    }
  }
  vec3 vivid = colour/max(.001,max(colour.r,max(colour.g,colour.b)));
  vivid = max(vec3(0.),mix(vec3(dot(vivid,vec3(.2126,.7152,.0722))),vivid,1.33));
  return vivid/max(.001,max(vivid.r,max(vivid.g,vivid.b)));
}
vec4 pulseLight() {
  float strength = pulseStrength();
  return vec4(pulseColour(uv.x),abs(strength)*wirePulse(sign(strength)));
}
// The solar line's top runs up over the eave and on under the array's lowest row (model.js). It is drawn in front of
// the roof at every turn of the camera, so the roof's edge never cuts it; the panels hide its end, which is worked out
// here: how much of the line shows at w, 0 where the sight line through it (toEye: the way to the eye) meets the
// lowest frames (the foot of their lower edge, 3.387 m down the slope from the ridge and .094 m above it; model.js,
// roof), 1 clear of them, a pixel's width between.
float solarShown(vec3 w, vec3 toEye) {
  const vec3 normal = vec3(0.,.859855,.510538), down = vec3(0.,-.510538,.859855);
  vec3 r = w-vec3(0.,4.24,${garageBay.centre});
  float t = (dot(r,normal)-.094)/max(dot(toEye,normal),.05);
  float edge = dot(r-t*toEye,down)-3.387;
  return clamp(edge/max(fwidth(edge),1e-5)+.5,0.,1.);
}`;

// The power lines' halos (model.js, houseMesh's glow), placed as their tubes are (the house's lanes, battery 2, the
// solar line's elbow). Each ribbon faces the camera: across the line as it is seen, it reaches GLOW_REACH past the
// tube's outline on either side alike, and as far past each end. It then lies flat on the tube's back (towards the
// wall or the ground it runs on), moved only along the line of sight, which in this parallel view leaves it where it is
// on screen: in front of the wall, behind the meter box and the packs, which hide it as they hide the tube.
// spot: across and along from the line's middle, metres; inner: the tube's half-width as seen, metres.
export const glowVertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 tangent;
layout(location=2) in vec2 tex;
layout(location=3) in float id;
layout(location=4) in vec2 corner;
layout(location=5) in vec3 across;
layout(location=6) in vec3 back;
uniform vec3 right, up, eye, target;
uniform vec2 size;
uniform float width, pass, pack2, panels;
uniform vec4 houseY;
uniform vec3 lift;
out vec3 world;
out vec2 uv, spot;
out float inner;
flat out int mat;
void main() {
  mat = int(id);
  vec3 centre = position;
  float height = mat==${names.indexOf("home")} ? houseY[int(tex.y)] : 1.;
  if (height==0. || pack2<.5 && mat==${names.indexOf("pack2")} || panels<.5 && mat==${names.indexOf("solar")}) {
    gl_Position = vec4(0.,0.,2.,1.);
    return;
  }
  if (mat==${names.indexOf("home")}) centre.y += height;
  if (mat==${names.indexOf("solar")} && centre.y>2.05) centre += lift;
  vec3 side = cross(tangent,eye);
  float l = length(side);
  side = l>1e-4 ? side/l : right;
  vec3 b = dot(back,eye)>0. ? -back : back;
  inner = abs(dot(across,side))+.03*abs(dot(normalize(cross(tangent,across)),side));
  spot = corner*vec2(inner+${GLOW_REACH},${GLOW_REACH});
  world = centre+side*spot.x+tangent*spot.y;
  world += eye*clamp((dot(world-centre,b)-.026)/max(-dot(eye,b),.05),-.5,.5);
  uv = tex;
  vec3 p = world*vec3(1.,pass,1.)-target;
  gl_Position = vec4(dot(p,right)*2./width, dot(p,up)*2./width*size.x/size.y, -dot(p,eye)/22.,1.);
}`;
// Added onto what lies behind, only outside the tube's outline (the tube itself burns, conduit): brightest at its edge,
// falling off softly to nothing at the reach, rounded past the ends. It fades with the line (the grid's into the
// distance, a house lane with its feed, all as the camera turns far), and in the light theme a little, where the wall
// behind is pale.
export const glowFragment = `#version 300 es
precision highp float;
${materialNames}
in vec3 world;
in vec2 uv, spot;
in float inner;
flat in int mat;
uniform vec4 houseAlpha;
uniform float lineFade, light;
uniform vec3 eye;
out vec4 pixel;
${pulseLight}
void main() {
  vec2 past = vec2(max(abs(spot.x)-inner,0.),abs(spot.y));
  // Nothing over the tube (adding nothing rather than discarding, which costs a tiled GPU more), but for a pixel inside
  // its outline, where it fades out: the tube's own depth hides it there, sample by sample, so the two meet as smoothly
  // as the tube's edge is drawn. Cut off sharply at the outline, pixel by pixel, the halo left dark notches along it.
  float over = max(clamp((abs(spot.x)-inner)/max(fwidth(spot.x),1e-6)+1.,0.,1.),clamp(abs(spot.y)/max(fwidth(spot.y),1e-6),0.,1.));
  float e = length(past)/${GLOW_REACH};
  float halo = .42*exp(-e*4.)*(1.-smoothstep(.45,1.,e))*over;
  vec4 lit = pulseLight();
  float fade = lineFade*(1.-.35*light);
  if (mat==M_grid) fade *= 1.-smoothstep(3.42,5.07,world.z);
  if (mat==M_home) fade *= houseAlpha[int(uv.y+.5)];
  float shown = solarShown(world,eye);
  if (mat==M_solar) fade *= shown;
  pixel = vec4(lit.rgb*(lit.a*halo*fade),1.);
}`;

// The bloom round each pulse's head: a teardrop of the pulse's colour, added over the tube and the wall alike, so it
// brightens the head too. The halo above keeps to the wall and ends square at the head, which alone left the head's
// front bare. Each is a shape of its own, laid out where its head is now (scene.js, drawBlooms), not part of the
// line's ribbon: that folds over itself inside a tight bend, where a glow this wide broke into spikes.
// place: metres ahead of the head and across it, as seen; how far the bloom reaches across; and the line's U there
// (below 0 the line is inside the meter box). line: a U just inside the head (its colour's), the lane, the material.
export const bloomVertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec4 place;
layout(location=2) in vec3 line;
uniform vec3 right, up, eye, target;
uniform vec2 size;
uniform float width, pass;
out vec3 world;
out vec4 spot;
out vec2 uv;
flat out int mat;
void main() {
  mat = int(line.z);
  uv = line.xy;
  spot = place;
  world = position;
  vec3 p = world*vec3(1.,pass,1.)-target;
  gl_Position = vec4(dot(p,right)*2./width, dot(p,up)*2./width*size.x/size.y, -dot(p,eye)/22.,1.);
}`;
// Round before its middle, which lies 4 cm inside the pulse: there it closes in a little over half its reach, so it
// hugs the head's front and does not run on down the line. Behind, it is drawn out to a point two and a half times its
// reach back, fading as it narrows. It stops where the line goes into the meter box, so it does not light the box, and
// fades with its line as the halo does.
export const bloomFragment = `#version 300 es
precision highp float;
${materialNames}
in vec3 world;
in vec4 spot;
in vec2 uv;
flat in int mat;
uniform vec4 houseAlpha;
uniform float lineFade, light;
uniform vec3 eye;
out vec4 pixel;
${pulseLight}
void main() {
  float reach = spot.z, along = -spot.x-.04;
  float back = clamp(along/(2.5*reach),0.,1.);
  float r = along>0. ? abs(spot.y)/(reach*max(1.-back,1e-3)) : length(vec2(spot.y,1.8*along))/reach;
  float glare = .5*exp(-3.5*r*r)*(1.-smoothstep(.6,1.,r))*pow(1.-back,1.5)*clamp(spot.w/max(fwidth(spot.w),1e-6)+.5,0.,1.);
  float fade = lineFade*(1.-.35*light);
  if (mat==M_grid) fade *= 1.-smoothstep(3.42,5.07,world.z);
  if (mat==M_home) fade *= houseAlpha[int(uv.y+.5)];
  float shown = solarShown(world,eye);
  if (mat==M_solar) fade *= shown;
  pixel = vec4(pulseColour(uv.x)*(abs(pulseStrength())*glare*fade),1.);
}`;

export const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 tex;
layout(location=3) in float id;
uniform vec3 right, up, eye, target;
uniform vec2 size;
uniform float width, pass;
uniform vec4 houseY;
uniform float pack2; // 0 when battery 2 is not there: its pack, glass, light and power line leave the wall
uniform float panels; // 0 when solar is not there: roof panels, their mounting recess and solar line leave
uniform float evBox; // 0 when EV is off: wallbox, feed pipe, charging cable and car plug leave
uniform float offgrid; // 1 off grid: the cross over the grid's cut pipe and the cut's caps are drawn (model.js)
uniform vec3 colours[${names.length}];
uniform vec2 wallbox; // how far the wallbox moves on the bay wall to stay in view (scene.js): along, up
uniform vec3 lift; // how far the solar line's elbow moves from where it is laid, to face the camera as it turns
out vec3 world, N, base;
out vec3 own; // where it is on the car as it stands parked and level (paintwork.js)
out vec2 uv;
flat out int mat;
${moveShutter}
${moveCar}
void main() {
  mat = int(id);
  world = own = position;
  if (mat==${names.indexOf("home")}) {
    float height = houseY[int(tex.y)];
    if (height==0.) {
      gl_Position = vec4(0.,0.,2.,1.);
      return;
    }
    world.y += height;
  }
  N = normal;
  articulate(world,N);
  moveCar(world,N);
  // The elbow is lifted towards the camera at rest (model.js); it follows the camera, so from any side it clears the
  // eave the same way and keeps its smoke-pipe look.
  if (mat==${names.indexOf("solar")} && world.y>2.05) world += lift;
  if (panels<.5 && (mat==${names.indexOf("frame")} || mat==${names.indexOf("glass")} || mat==${names.indexOf("solar")}
      || mat==${names.indexOf("recess")} && world.y>2.4)) {
    gl_Position = vec4(0.,0.,2.,1.);
    return;
  }
  bool isPlug = part<.5 && mat==${names.indexOf("graphite")};
  bool isWallbox = mat==${names.indexOf("charger")} || mat==${names.indexOf("indicator")} || mat==${names.indexOf("evFeed")}
      || part<.5 && mat==${names.indexOf("rubber")} && world.z<${bayWallZ+.2} && world.y>.4 && world.y<1.2 && abs(world.x-${chargerX})<.25;
  if (evBox<.5 && (isWallbox || mat==${names.indexOf("evCable")} || isPlug)) {
    gl_Position = vec4(0.,0.,2.,1.);
    return;
  }
  // The wallbox, its feed and the top of its cable slide along the bay wall; the cable keeps its plug on the car, or,
  // unplugged, on the box.
  if (isWallbox)
    world.xy += wallbox;
  else if (mat==${names.indexOf("evCable")} || isPlug)  // the cable's top rises with the box, its run on the floor stays down
    world.xy += wallbox*(1.-smoothstep(${bayWallZ+.15},${carZ-1.3},world.z))*vec2(1.,smoothstep(.25,.6,world.y));
  uv = tex;
  base = colours[mat];
  vec3 p = world*vec3(1.,pass,1.)-target;
  if (pack2<.5 && (${["body2","face2","led2","pack2"].map(n => `mat==${names.indexOf(n)}`).join(" || ")})) {
    gl_Position = vec4(0.,0.,2.,1.);  // beyond the far plane: not drawn
    return;
  }
  if (offgrid<.5 && (mat==${names.indexOf("mark")} || mat==${names.indexOf("grid")} && tex.y>1.5)) {
    gl_Position = vec4(0.,0.,2.,1.);
    return;
  }
  gl_Position = vec4(dot(p,right)*2./width, dot(p,up)*2./width*size.x/size.y,
                     -dot(p,eye)/22.,1.);
}`;

// Shared by the house's shader and the SUV's (below).
export const gridLines = `// Analytically filter both the gaps between cells and the much finer busbars.
float lines(vec2 cell, vec2 gap) {
  vec2 footprint = max(fwidth(cell),vec2(.001));
  vec2 d = abs(fract(cell+.5)-.5);
  vec2 line = clamp((gap+.5*footprint-d)/footprint,0.,1.)*min(vec2(1.),2.*gap/footprint);
  line = mix(line,2.*gap,smoothstep(.45,1.1,footprint));
  return max(line.x,line.y);
}
`;
const skyDome = `// Sample the surrounding sky dome at the hit point of the reflected ray.
// The finite dome gives the moving cloud layer parallax even in dimetric view.
vec3 environmentAt(vec3 ray) {
  vec3 origin = world-vec3(4.,2.,-4.);
  float b = dot(origin,ray);
  float t = sqrt(b*b+24.*24.-dot(origin,origin))-b;
  return sky(skyUV(normalize(origin+t*ray)),1.,false);
}

`;
export const surface = `#version 300 es
${common}
${atmosphere}
${materialNames}
in vec3 world, N, base;
uniform vec3 colours[${names.length}];
in vec2 uv;
flat in int mat;
uniform vec3 lunar;
uniform float pass;
uniform vec2 charge;
uniform vec4 houseAlpha;
uniform vec2 evMotion; // direction and beat, negative holds a steady light
uniform vec2 wallbox;
uniform vec3 carShadow; // centre along the bay and half the shaded length and width
uniform float pack2, panels, evBox;
uniform vec3 ride; // the car's way out (shaders.js, moveCar)
uniform vec2 headlights; // its running lights and dipped beams
${beamPool}
// What the dipped beams throw on the garage's walls: bright up to the lamps' own height, where they are cut off.
float beamsOn(vec3 p, vec3 n) {
  float sum = 0.;
  for (int i=0; i<2; i++) {
    vec3 d = p-vec3(beams.x,beams.y,${carZ}+(i==0 ? beams.z : -beams.z));
    float ahead = max(d.x,.05), up = d.y/ahead;
    sum += smoothstep(0.,.6,d.x)*exp(-sq(d.z/(ahead*.72)))*smoothstep(.035,-.03,up)*exp(-sq(min(0.,up+.03)/.42))
      *max(0.,-dot(n,d))/(length(d)*(.55+.09*dot(d,d)));
  }
  return sum;
}
${strandLit}

float shadow(vec2 p,vec2 halfSize,float spread) {
  vec2 dist = max(abs(p)-halfSize,0.);
  return exp(-length(dist)/spread);
}

${gridLines}// GGX lobe, Smith masking and Schlick Fresnel for the dielectric top sheet.
float specular(vec3 n,vec3 view,vec3 lamp,float rough) {
  vec3 h = normalize(view+lamp);
  float nv = max(.001,dot(n,view)), nl = max(0.,dot(n,lamp));
  float a2 = sq(rough*rough);
  float D = a2/(3.14159*sq(sq(max(dot(n,h),0.))*(a2-1.)+1.));
  float G = .5/max(.001,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
  float F = .036+.964*pow(1.-clamp(dot(view,h),0.,1.),5.);
  return nl*D*G*F;
}
${skyDome}// The glass is seen from a lens a little way off rather than by the parallel camera, for its reflections only. The
// mirrored direction then changes across the arrays, so the Sun's or the Moon's glint lands on whichever panels face
// it, on either roof, and moves over them with the body; and the sky in the glass shades from panel to panel.
const float LENS = 17.;
vec3 lensView() { return normalize((target+eye*LENS)*vec3(1.,pass,1.)-world); }

vec3 panel(vec3 col,vec3 n) {
  vec2 cell = uv*vec2(16.,12.);
  float border = lines(cell,vec2(.076));
  float wires = lines(cell*vec2(3.,1.),vec2(.041,.0));
  float tint = noiseAt(floor(cell)*1.01);
  float rim = lines(uv,vec2(.006));
  col *= (.864+tint*.196)*(1.-.85*border);
  col += .024*wires+.043*rim;
  vec3 view = lensView();
  vec3 ray = reflect(-view,n);
  vec3 reflected = environmentAt(ray);
  float fresnel = .026+.974*pow(1.-clamp(dot(n,view),0.,1.),5.);
  vec3 radiance = mix(col*col,reflected*reflected,fresnel);
  // The Sun and the Moon glint in the glass below them as the picture draws them, a soft patch on whichever panels,
  // on either roof, lie under the body, moving over them as it crosses the sky: as a low Sun on water, the eye reads
  // it as the reflection, though the parallel camera would mirror only a small patch of sky near the top. Brighter
  // the nearer the body stands to where the glass truly mirrors (skyUV(ray)). Only light in front of the glass
  // reflects: a Sun behind the array's plane gives none, and one grazing it (around 11:00 in winter, where the
  // shadow map would stripe the panels) fades in. The floor's mirrored pass leaves the glint out.
  vec2 q = vec2(gl_FragCoord.x/size.x,(1.-gl_FragCoord.y/size.y)*1.204)-skyShift;
  vec2 shape = vec2(1.204*size.x/size.y,1.);
  float mirrored = skyUV(ray).y, front = step(0.,pass);
  float sunSide = smoothstep(0.,.14,dot(n,source)), moonSide = smoothstep(0.,.14,dot(n,lunar));
  float beam = daylightAt(world+.03*n)*sunSide*front;
  vec2 toSun = (q-disc-vec2(0.,.25))*shape, toMoon = (q-moon.xy-vec2(0.,.25))*shape;
  float sunGlint = (.4+.6*exp(-sq((mirrored-disc.y)/.07)))*(1.1*glow(toSun/vec2(.07,.13))+.15*glow(toSun/vec2(.22,.32)));
  float moonGlint = (.4+.6*exp(-sq((mirrored-moon.y)/.07)))*(.3*glow(toMoon/vec2(.06,.12))+.05*glow(toMoon/vec2(.2,.3)));
  radiance += beam*vec3(1.,.903,.75)*sunGlint;
  radiance += moonlight*moon.z*moonSide*front*vec3(.66,.83,1.)*moonGlint;
  return sqrt(radiance/(1.+radiance));
}

vec3 facade(vec3 col) {
  float bottom = smoothstep(-.04,.64,world.y);
  col *= .68+.32*bottom;
  if (N.z>.9) {
    // Occlusion beneath the eaves, behind both packs and around the sill.
    col *= 1.-.61*exp(-abs(world.y-2.4)*6.);
    col *= 1.-.73*shadow(world.xy-vec2(.84,.722),vec2(.41,.727),.078);
    col *= 1.-.73*pack2*shadow(world.xy-vec2(2.,.661),vec2(.38,.66),.078);
    col *= 1.-.52*shadow(world.xy-vec2(${meterBox.x+.018},${meterBox.y-.021}),vec2(.167,.337),.058);  // the meter box
    col *= 1.-.31*lineFade*exp(-sq((world.x-3.1)*11.));
    col *= 1.-.17*shadow(world.xy-vec2(6.02,1.375),vec2(.94,.725),.03);
    col += vec3(.027,.017,.008)*glow((world.xy-vec2(6.02,1.375))*.91);
  } else if (N.x<-.9) {
    float rake = world.x>.1 ? 4.88-abs(world.z+7.68)*.593 : 4.24-abs(world.z+3.02)*.593;
    col *= 1.-.56*exp(-abs(world.y-rake)*8.);
    col *= 1.-.16*shadow(world.zy-vec2(-3.02,1.126),vec2(2.42,1.126),.025);
    col *= 1.-.22*shadow(world.zy-vec2(-7.33,1.176),vec2(.563,1.04),.045);
    col *= 1.-.14*shadow(world.zy-vec2(-9.43,1.501),vec2(.785,.652),.026);
  }
  return col;
}

${pulseLight}
// The power lines are translucent tubes: the wall and the ground show through the faces turned to the eye, the sides
// read denser, and each pulse glows inside with a light of its own, whatever the daylight, solid at its head (as the
// picture's lanes). No sunlight, shadow, glare, lamp, snow or fog falls on a tube: only the sky's ambient light, as on
// the house out of the Sun (fill, from main), so its top and the side turned to the open sky read lighter than its
// front and underside. A pulse burns like a blade: white-hot towards its head, its own colour down its tail, with a
// halo of that colour round it on the wall (glowFragment, drawn after). It keeps part of the tube's shading, so it
// still reads as a lit bar and not a flat stripe.
vec4 conduit(vec3 ambient, float fill, vec3 n, vec3 view) {
  vec4 lit = pulseLight();
  vec3 vivid = lit.rgb;
  float pulse = lit.a;
  float facing = clamp(dot(n,view),0.,1.);
  vec3 tube = ambient*(1.06+.26*facing);
  // The brightest face (towards the sky's fill, up and to the left) is 1, the front about .74 and the underside .7.
  float shade = 1.-.55*(1.-min(1.,fill/1.239));
  vec3 core = mix(vivid*(.95+.05*pulse)*mix(1.,shade,.75),vec3(mix(1.,shade,.4)),.5*pulse*pulse);
  return vec4(mix(tube,core,pulse),mix(mix(.78,.4,facing),1.,sqrt(pulse)));
}

#if LINES
void main() {
  // Off grid, the grid's pipe stops either side of the cut (model.js, gridCut), at its caps.
  if (mat==M_grid && offgrid>.5 && uv.y<1.5 && abs(world.z-${gridCut.z.toFixed(3)})<${(gridCut.half-.001).toFixed(3)} && world.y<.1)
    discard;
  vec3 n = normalize(N);
  vec3 view = eye*vec3(1.,pass,1.);
  float shown = solarShown(world,view);
  float fill = .83+.246*n.y-.409*n.x-.179*n.z;
  vec3 col;
  float alpha = 1.;
  if (mat==M_mark) {
    // A signal red that keeps to it by night: its top lit most, its sides a deeper red, as the picture's two-tone
    // stroke, and a gloss in the sun.
    float beam = daylightAt(world+.012*n);
    col = base*(.46+.44*max(n.y,0.)+.22*max(0.,dot(n,source))*beam)+.18*beam*specular(n,view,source,.3);
  } else {
    vec4 line = conduit(base*fill*nightLight(mix(vec3(.66,.737,.916),vec3(1.),day)),fill,n,view);
    col = line.rgb;
    alpha = line.a;
    if (mat==M_solar) alpha *= shown;
  }
  if (mat==M_grid) alpha *= 1.-smoothstep(3.42,5.07,world.z);  // the grid's pipe runs off into the distance
  if (mat==M_home) alpha *= houseAlpha[int(uv.y+.5)];
  pixel = vec4(col+grain()*.012,alpha*lineFade);
}
#else
void main() {
  vec3 n = normalize(N);
  vec3 view = eye*vec3(1.,pass,1.);
  float beam = daylightAt(world+.012*n);
  float key = max(0.,dot(n,source))*beam;
  float fill = .83+.246*n.y-.409*n.x-.179*n.z;
  vec3 skyTint = nightLight(mix(vec3(.66,.737,.916),vec3(1.),day));
  vec3 direct = mix(vec3(.79,.347,.12),vec3(.56,.517,.44),day);
  vec3 col = base*(fill*skyTint+key*direct);
  if (light>.5) col = mix(col,vec3(.80)+.18*(1.-exp(-max(col-.80,0.)*5.55)),step(.80,col));
  if (mat==M_glass) {
    col = nightLight(panel(base*skyTint*.77,n));
    // Frost creeps in from each panel's edges, in feathers and grains, further the colder it gets.
    if (rime>0.) {
      vec2 loc = world.xz, u = min(uv,1.-uv);
      float inset = min(u.x,u.y);
      float pockets = noiseAt(loc*4.9)+.57*noiseAt(loc*13.);
      vec2 slant = vec2(loc.x+loc.y*.73,loc.x-loc.y*.73);
      float feathers = .45*noiseAt(slant*vec2(83.,8.))+.55*noiseAt(slant*vec2(8.,71.));
      float reach = .009+rime*(.016+.15*sq(max(0.,pockets-.41))+.072*(feathers-.43));
      float lace = (1.-smoothstep(reach*.25,reach+.017,inset))*(.34+.38*fleck(floor(loc*93.))+.28*feathers);
      float rim = 1.-smoothstep(.001,.022,inset);
      col = mix(col,vec3(.76,.89,1.),rime*(.67*lace+.07*rim+.068*noiseAt(loc*4.)));
      col += rime*lace*beam*smoothstep(0.,.1,dot(n,source))*iceSparkle(loc,5.)*1.8;
    }
    // Measure across the card even when the dashboard extends beyond it.
    if (frost>0. && pass>0.) {
      float across = (gl_FragCoord.x/size.x-skyShift.x-(sun>0. ? disc.x : moon.x))/box.y;
      float axis = across*.97+.055*(world.z+2.);
      col += frost*vec3(.125,.211,.29)*exp(-sq(axis*8.5))*(.48+.52*noiseAt(world.xz*6.));
    }
  } else if (mat==M_roof && n.y>.5) {
    vec2 centre = world.z < -4.48 ? vec2(3.95,-6.08) : vec2(3.61,-1.42);
    col *= 1.-.74*panels*shadow(world.xz-centre,vec2(3.305,1.317),.054);
    col *= .918+world.y*.021;
  } else if (mat==M_wall) {
    col = facade(col);
  } else if (mat==M_reveal) {
    float inset = world.z>-.4 ? -world.z : world.x-(world.z < -6.2 ? .34 : 0.);
    col *= 1.-.61*smoothstep(.0,.16,inset);
  } else if (mat==M_door) {
    col *= .72+.18*smoothstep(.0,2.1,world.y);
  } else if (mat==M_porch) {
    col = base*(1.-.51*day);
  } else if (mat==M_shutter) {
    col = nightLight(col);
    col *= .84-.46*exp(-abs(world.y-2.16)*8.)-.32*exp(-abs(abs(world.z+3.02)-2.347)*18.);
    // Only the part folding back into the bay passes into the lintel's shade.
    col *= 1.-.68*smoothstep(${trackDepth+.026},${trackDepth+.29},world.x);
    col *= .77+.23*smoothstep(.03,.45,world.y);
    col *= 1.-.5*lines(vec2(uv.y,.5),vec2(.011,0.));
    if (uv.x<.5 && uv.y<.068) col *= .25;
  } else if (mat>=M_lining && mat<=M_indicator) {
    // Soft ceiling light, with contact shade at the skirting and under the car.
    float pool = glow((world.xy-vec2(${chargerX+.165},${chargerY+.09})-wallbox)*vec2(.85,1.14));
    if (mat==M_lining) {
      col = base*(.45+.42*pool)*(.58+.42*smoothstep(.0,.46,world.y));
      if (n.z>.9) col *= 1.-.61*evBox*shadow(world.xy-vec2(${chargerX},${chargerY})-wallbox,vec2(.16,.204),.086);
    } else if (mat==M_slab) {
      col = base*(.68+.32*pool)*(1.-.86*shadow(world.xz-vec2(carShadow.x+ride.x,${carZ}),carShadow.yz,.3));
      col *= .63+.37*smoothstep(.0,.3,world.z-(${bayWallZ}));
    } else if (mat==M_graphite) {
      float glint = exp(-sq((reflect(-view,n).y+.26)*5.));
      col = .68*base*(.32+.45*world.y+.32*n.y-.32*n.x+.33*glint);
    } else if (mat==M_rubber) {
      col = base*(1.+.57*n.y-.39*n.x);
    } else if (mat==M_charger) {
      col = base*(.61+.26*n.z+.25*n.y-.065*n.x+.15*(world.y-${chargerY}));
    } else {
      // The feed, LED and cable use the same distance coordinate so the
      // head of a pulse stays continuous in both charging directions.
      bool led = mat==M_indicator;
      float lit = abs(evMotion.x)*(evMotion.y<0. ? .58 : wirePulse(sign(evMotion.x)));
      col = led ? base : base*(.67+.47*abs(dot(n,view)));
      if (mat==M_evCable) col += .115*pow(max(0.,dot(n,normalize(view+vec3(-.45,.6,-.24)))),12.);
      col = mix(col,evColor*1.24+.12*lit,lit);
    }
    // A car with its lamps lit: their beams on the floor and the walls, and what those hand on to the rest of the garage.
    if (headlights.y>0. && mat!=M_indicator) {
      float within = smoothstep(-2.8,1.2,beams.x), deep = smoothstep(-1.5,5.5,world.x);
      vec3 beam = n.y>.9 && world.y<.05 ? beamPool(world.xz)*(.55+.45*within) : vec3(.78,.89,1.)*2.1*base*beamsOn(world,n);
      col += headlights.y*(beam+base*vec3(.86,.94,1.)*within*(.30+.75*deep))*max(1.-.8*col,0.);
    }
  } else if (mat==M_window) {
    // Untextured opal glass. Diffuse transmission and the grazing reflection
    // of the sky are evaluated again from the floor's mirrored viewpoint.
    float fresnel = .04+.96*pow(1.-clamp(dot(n,view),0.,1.),5.);
    vec3 tint = mix(base*.97,vec3(.518,.527,.541),day*.67);
    col = mix(tint,skyTint,fresnel);
  } else if (mat==M_body1 || mat==M_body2) {
    // Satin metal, with a little reflected light even on a black finish.
    vec3 sheen = (.07+.055*n.y)*skyTint+.045*environmentAt(reflect(-view,n));
    col = base*(skyTint*(.8+.08*n.y)+.12*key)+sheen*(1.-base);
  } else if (mat==M_face1 || mat==M_face2) {
    if (n.z>.98) {
      // Leave room for the diagonal reflection on white glass too.
      float polished = smoothstep(.98-1./size.y,.98+1./size.y,uv.x+.97*uv.y);
      float finish = mat==M_face1 ? .62 : .23;
      col = base*skyTint*(1.-.15*base)+polished*finish*(.28*skyTint+.26*environmentAt(reflect(-view,n)));
      col += .056*key;
    } else {
      col = .84*base*skyTint+(.065+.055*max(n.y,0.))*skyTint;
    }
  } else if (mat==M_led1 || mat==M_led2) {
    float level = mat==M_led1 ? charge.x : charge.y;
    float aa = .5*fwidth(uv.x);
    float lit = level<=0. ? 0. : level>=1. ? 1. : 1.-smoothstep(level-aa,level+aa,uv.x);
    // Above the charge the strip is the pack's own side, as the body is shaded: no dark track for the bar.
    vec3 body = colours[mat==M_led1 ? M_body1 : M_body2];
    vec3 sheen = (.07+.055*n.y)*skyTint+.045*environmentAt(reflect(-view,n));
    col = mix(body*(skyTint*(.8+.08*n.y)+.12*key)+sheen*(1.-body),base*1.055,lit);
  } else if (mat==M_metal || mat==M_nickel || mat==M_boxGlass) {
    vec3 ray = reflect(-view,n);
    vec3 env = mix(vec3(.094),environmentAt(ray),smoothstep(-.55,.33,ray.y));
    col = mix(col,env,mat==M_nickel?.49:.14)+beam*specular(n,view,source,.32);
    if (mat==M_boxGlass) {
      // One straight-edged reflection over half of it, as on the packs' glass: a curved one made it look domed. It only
      // adds light, so the glass is never darker than the lid round it.
      float across = uv.x+.97*uv.y, aa = .75*fwidth(across);
      col += .42*smoothstep(-aa,aa,across)*(.28*skyTint+.26*environmentAt(ray))*max(vec3(0.),1.-col);
    }
  }
  if (strandRun.x<strandRun.y && mat==M_wall) {
    bool front = n.z>.9;
    float gap = front ? 2.28-world.y : 4.18-.594*abs(world.z+3.02)-world.y;
    // Lit with the bulbs above (shaders.js, strandVertex): along the eave on the front, over the gable on the side.
    float along = front ? 56.+(world.x+.205)*7.0866 : (world.z+6.215)*8.75;
    if (world.z> -6.1 && (front || n.x<-.9))
      col += vec3(.22,.128,.045)*exp(-abs(gap)*6.)*strandLit(along);
  }
  // Illumination from the strip under the porch, evaluated in metres.
  if (world.z< -6.2 && world.x<.585 && world.y<2.206 && mat!=M_window) {
    vec3 lamp = vec3(-.16,2.212,clamp(world.z,-7.73,-6.93))-world;
    float spill = max(0.,dot(n,normalize(lamp))) * smoothstep(.0,.37,lamp.y);
    col += vec3(1.,.783,.61)*spill*(.28-.183*day)/(.45+dot(lamp,lamp));
  }
  if (lying>0. && n.y>.45 && (mat<M_shutter || mat>M_indicator) && mat!=M_window) {
    float dust = cloud(world.xz*vec2(1.4,3.2));
    float layer = mat==M_glass ? .76*smoothstep(.59,.81,dust+.22*pow(uv.y,4.)) : .76;
    col = mix(col,vec3(.81,.857,.93)*skyTint*(.81+.24*dust),layer*lying);
  }
  col = mix(col,vec3(.38,.414,.49)+light*.32,fog*(.12+.28*smoothstep(0.,6.,-world.z)));
  pixel = vec4(mat==M_window || mat==M_door ? col : col+grain()*.012,1.);
}
#endif`;

// The glow round a car's lamps as they burn: soft round spots over the tail, close enough to run together, added over the
// picture. Each faces the camera, a little in front of the lamp, so the body does not cut it but what hides the lamp does.
export const LAMP_SPOTS = 24;
export const lampVertex = `#version 300 es
uniform vec3 right, up, eye, target;
uniform vec2 size, lamps;
uniform float width, pass;
uniform vec3 ride, axles;
uniform vec3 lampSpots[${LAMP_SPOTS}]; // x and y, and how far out from the car's centreline
uniform vec2 backing; // how far out the white lengths are, from and to
out vec2 at;
flat out vec3 colour;
void main() {
  vec3 p = lampSpots[gl_VertexID/6];
  int corner = gl_VertexID%6;
  at = vec2(corner==0 || corner==3 || corner==5 ? -1. : 1.,corner<2 || corner==3 ? -1. : 1.);
  float out_ = abs(p.z), white = lamps.y*step(backing.x-.03,out_)*step(out_,backing.y+.03);
  colour = lamps.x*(1.-white)*vec3(.30,.016,.010)+white*vec3(.27,.265,.25);
  // turned away with the tail
  colour *= smoothstep(-.1,.35,-eye.x);
  p.y += (p.x-.5*(axles.x+axles.y))*ride.y;
  p += vec3(ride.x,0.,${carZ})+at.x*.34*right+at.y*.34*up+.34*eye;
  if (pass<0.) p.y = -p.y;
  p -= target;
  gl_Position = dot(colour,colour)<1e-6 ? vec4(0.,0.,2.,1.) :
    vec4(dot(p,right)*2./width,dot(p,up)*2./width*size.x/size.y,-dot(p,eye)/22.,1.);
}`;
export const lampFragment = `#version 300 es
precision highp float;
in vec2 at;
flat in vec3 colour;
uniform float light;
out vec4 pixel;
void main() {
  float r = length(at);
  pixel = vec4(colour*(1.-.35*light)*(.62*exp(-r*r*26.)+.38*exp(-r*r*6.))*(1.-smoothstep(.7,1.,r)),1.);
}`;

// The fir on Low: a flat picture of it on a card that always faces the camera, as old games drew their trees (scene.js,
// drawFirCard). The card stands upright on the fir's foot: where it shows on screen is the same, and the string's
// bulbs on the far side lie behind it. FIR_CARD: its width, how far it reaches below the foot and above it, as seen, metres.
export const FIR_CARD = { width: 2.1, below: .35, above: 2.8 };
export const firCardVertex = `#version 300 es
uniform vec3 right, up, eye, target;
uniform vec2 size;
uniform float width;
out vec2 at;
void main() {
  at = vec2(gl_VertexID&1,gl_VertexID>>1);
  vec3 p = vec3(${firBase.join(",")})+right*(at.x-.5)*${FIR_CARD.width.toFixed(2)}
    +vec3(0.,mix(${(-FIR_CARD.below).toFixed(2)},${FIR_CARD.above.toFixed(2)},at.y)/up.y,0.)-target;
  gl_Position = vec4(dot(p,right)*2./width, dot(p,up)*2./width*size.x/size.y, -dot(p,eye)/22.,1.);
}`;
// cut: 1 for its depth alone, only where the picture is at least half covered.
export const firCardFragment = `#version 300 es
precision highp float;
in vec2 at;
uniform sampler2D firCard;
uniform float cut;
out vec4 pixel;
void main() {
  pixel = texture(firCard,at);
  if (cut>.5 && pixel.a<.5) discard;
}`;

// The fir, in shaders of its own: a few lines, where the house's work out every material's, and drawn fifteen
// thousand triangles at a time. GROWING (scene.js) only while it comes up or goes: what is still under the ground is cut
// off, and a shader that cuts anything off costs a phone's GPU the rest of its hidden surfaces.
export const firVertex = `#version 300 es
${firPlace}
uniform vec3 right, up, eye, target;
uniform vec2 size;
uniform float width, pass;
${strandLit}
out vec3 world, N;
out vec3 leaf; // how far out along its limb, tip, and the string's light at its height
void main() {
  world = firPoint();
  N = facing.xyz;
  leaf = vec3(place.w,max(0.,facing.w),strandLit(firAlong(world.y)));
  vec3 p = world*vec3(1.,pass,1.)-target;
  gl_Position = vec4(dot(p,right)*2./width, dot(p,up)*2./width*size.x/size.y, -dot(p,eye)/22.,1.);
}`;
export const firFragment = `#version 300 es
${common}
${atmosphere}
in vec3 world, N, leaf;
uniform vec3 colours[${names.length}];
void main() {
#if GROWING
  if (world.y<0.) discard;
#endif
  vec3 n = normalize(N);
  float key = max(0.,dot(n,source))*daylightAt(world+.012*n);
  float reach = max(0.,leaf.x), tip = leaf.y;
  float needles = .74+.42*noiseAt(world.xz*88.+world.y*61.);
  float ambient = .4+.41*day+.22*light;
  vec3 col = colours[${names.indexOf("fir")}]*needles*(ambient*(.48+.56*reach+.35*tip)+.6*key);
  if (leaf.x<0.) col = vec3(.23,.153,.092)*(.52+.4*day+.33*key);
  else {
    // Cool tips open to the sky, warm spill only on the house side.
    col += (1.-day)*vec3(.065,.08,.1)*tip*reach;
    col += vec3(.17,.106,.034)*leaf.z*max(0.,-n.x)*reach;
    // Catch snow in clumps on the outer fans, leaving shaded needles underneath.
    if (lying>0.) {
      vec3 skyTint = nightLight(mix(vec3(.66,.737,.916),vec3(1.),day));
      float drift = noiseAt(world.xz*12.+world.y*17.);
      float layer = smoothstep(.77,1.34,.53*drift+.46*n.y+.45*reach+.21*tip);
      col = mix(col,vec3(.81,.857,.93)*skyTint*needles*(.63+.32*reach),layer*.92);
    }
  }
  col = mix(col,vec3(.38,.414,.49)+light*.32,fog*(.12+.28*smoothstep(0.,6.,-world.z)));
  pixel = vec4(col+grain()*.012,1.);
}`;
