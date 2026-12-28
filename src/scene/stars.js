import { horizonFall } from "./shaders.js";

// Hoffleit & Warren, Bright Star Catalogue (BSC5), via NASA HEASARC
// https://heasarc.gsfc.nasa.gov/W3Browse/star-catalog/bsc5p.html
// 2068 entries through V=5.2. Little-endian J2000 RA, Dec, V, B-V.
export function catalogue(buffer) {
  const data = new DataView(buffer);
  const points = new Float32Array(buffer.byteLength/6*5);
  for (let i=0,j=0; i<buffer.byteLength; i+=6) {
    const a = data.getUint16(i,true)*2*Math.PI/65535;
    const d = (data.getUint16(i+2,true)/65535-.5)*Math.PI;
    points[j++] = Math.cos(a)*Math.cos(d);
    points[j++] = Math.sin(a)*Math.cos(d);
    points[j++] = Math.sin(d);
    points[j++] = data.getUint8(i+4)/32-2;
    points[j++] = data.getUint8(i+5)/100-.4;
  }
  return points;
}

// A fixed chart of the sky towards the equator (south in the north, north in the south), centred 35 degrees up with
// its horizon low in the picture, so stars fill the sky down to the haze. Fixed to the ground, it turns steadily with the Earth all night: the stars
// rise on the left and set on the right, like the Sun and the Moon. Not glued to the Moon, whose arc across the picture
// is drawn to its own scale.
const CHART_ALTITUDE = 35, CHART_SCALE = .72, CHART_HORIZON = .4;
export function starView(sky) {
  const { horizon } = sky;
  const a = (horizon[8] >= 0 ? 180 : 0) * Math.PI / 180, b = CHART_ALTITUDE * Math.PI / 180;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  return {
    horizon,
    chart: [-sa,-sb*ca,cb*ca, -ca,sb*sa,-cb*sa, 0,cb,sb],
    anchor: [.5, CHART_HORIZON - CHART_SCALE*Math.tan(b/2)],
  };
}

export const starVertex = `#version 300 es
layout(location=0) in vec3 direction;
layout(location=1) in vec2 photometry;
uniform mat3 horizon,chart;
uniform vec2 size,anchor,skyShift;
uniform float day,cover,clock,twinkle,light;
${horizonFall}out vec3 radiance;
void main() {
  vec3 local = horizon*direction;
  vec3 p = chart*local;
  // Stereographic projection preserves local angles in the constellations.
  vec2 projected = ${CHART_SCALE}*vec2(p.x*size.y/size.x,-p.y)/max(.001,1.+p.z);
  vec2 film = (anchor+skyShift)*vec2(1.,1./1.204)+projected/1.204;
  gl_Position = vec4(2.*film.x-1.,1.-2.*film.y,0.,1.);
  float level = film.y-horizonFall(film.x)/1.204;
  if (local.z<=0. || p.z<-.84 || level>.52) gl_Position.x=3.;
  float bright = pow(10.,-.153*(photometry.x-1.));
  float air = smoothstep(0.,.22,local.z)*(1.-smoothstep(.21,.5,level));
  vec3 tint = mix(vec3(.78,.87,1.),vec3(1.,.81,.63),smoothstep(.18,1.55,photometry.y));
  radiance = tint*min(.98,bright*.92)*air*(1.-smoothstep(.02,.52,day))*(1.-cover)*(1.-.4*light);
  // A clear night's stars twinkle a little, each at its own slow beat, more through the thicker air low down.
  float seed = fract(sin(float(gl_VertexID)*12.9898)*43758.5453);
  float beat = 4.+7.*seed;
  float flicker = sin(clock*beat+seed*40.)*sin(clock*beat*.63+seed*91.);
  radiance *= 1.+twinkle*(.5-.28*local.z)*flicker;
  gl_PointSize = max(3.,(3.+3.5*bright)*size.y/740.);
}`;
export const starFragment = `#version 300 es
precision highp float;
in vec3 radiance;
uniform vec2 size,skyShift;
uniform vec4 moon;
uniform float moonlight, light;
out vec4 pixel;
void main() {
  vec2 p = vec2(gl_FragCoord.x/size.x,(1.-gl_FragCoord.y/size.y)*1.204);
  float separation = length((p-moon.xy-skyShift)*vec2(1.204*size.x/size.y,1.));
  vec2 q = gl_PointCoord-.5;
  float v = dot(q,q);
  float visibility = mix(1.,smoothstep(.028+.008*light,.073+.02*light,separation),moonlight);
  pixel = vec4(radiance*(exp(-36.*v)+.11*exp(-12.*v))*visibility,1.);
}`;
