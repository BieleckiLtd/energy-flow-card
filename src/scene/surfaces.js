import { finishes, trackDepth, bayWallZ, chargerX, chargerY, carZ } from "./model.js";
import { common, atmosphere, moveShutter } from "./shaders.js";

export const names = Object.keys(finishes);

export const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 tex;
layout(location=3) in float id;
uniform vec3 right, up, eye, target;
uniform vec2 size;
uniform float width, pass;
uniform vec3 colours[${names.length}];
out vec3 world, N, base;
out vec2 uv;
flat out int mat;
${moveShutter}
void main() {
  mat = int(id);
  world = position;
  N = normal;
  articulate(world,N);
  uv = tex;
  base = colours[mat];
  vec3 p = world*vec3(1.,pass,1.)-target;
  gl_Position = vec4(dot(p,right)*2./width, dot(p,up)*2./width*size.x/size.y,
                     -dot(p,eye)/22.,1.);
}`;

export const surface = `#version 300 es
${common}
${atmosphere}
${names.map((name,i) => `const int M_${name} = ${i};`).join("\n")}
in vec3 world, N, base;
uniform vec3 colours[${names.length}];
in vec2 uv;
flat in int mat;
uniform vec3 lunar;
uniform float pass;
uniform vec2 charge;
uniform vec3 power; // solar, home, grid
uniform vec2 storage;
uniform vec2 pulseBeat; // distance since the last junction crossing, cycle distance
uniform vec2 evMotion; // direction and beat, negative holds a steady light
uniform vec3 evColor;

float shadow(vec2 p,vec2 halfSize,float spread) {
  vec2 dist = max(abs(p)-halfSize,0.);
  return exp(-length(dist)/spread);
}

// Analytically filter both the gaps between cells and the much finer busbars.
float lines(vec2 cell, vec2 gap) {
  vec2 footprint = max(fwidth(cell),vec2(.001));
  vec2 d = abs(fract(cell+.5)-.5);
  vec2 line = clamp((gap+.5*footprint-d)/footprint,0.,1.)*min(vec2(1.),2.*gap/footprint);
  line = mix(line,2.*gap,smoothstep(.45,1.1,footprint));
  return max(line.x,line.y);
}
// GGX lobe, Smith masking and Schlick Fresnel for the dielectric top sheet.
float specular(vec3 n,vec3 view,vec3 lamp,float rough) {
  vec3 h = normalize(view+lamp);
  float nv = max(.001,dot(n,view)), nl = max(0.,dot(n,lamp));
  float a2 = sq(rough*rough);
  float D = a2/(3.14159*sq(sq(max(dot(n,h),0.))*(a2-1.)+1.));
  float G = .5/max(.001,nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2));
  float F = .036+.964*pow(1.-clamp(dot(view,h),0.,1.),5.);
  return nl*D*G*F;
}
// Sample the surrounding sky dome at the hit point of the reflected ray.
// The finite dome gives the moving cloud layer parallax even in dimetric view.
vec3 environmentAt(vec3 ray) {
  vec3 origin = world-vec3(4.,2.,-4.);
  float b = dot(origin,ray);
  float t = sqrt(b*b+24.*24.-dot(origin,origin))-b;
  return sky(skyUV(normalize(origin+t*ray)),1.,false);
}

// The glass is seen from a lens a little way off rather than by the parallel camera, for its reflections only. The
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
    col *= 1.-.73*shadow(world.xy-vec2(2.,.661),vec2(.38,.66),.078);
    col *= 1.-.52*shadow(world.xy-vec2(3.098,1.271),vec2(.167,.337),.058);
    col *= 1.-.31*exp(-sq((world.x-3.1)*11.));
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

const vec3 mint = vec3(.48,.915,.634);
const vec3 blue = vec3(.436,.675,1.);
const vec3 gold = vec3(1.,.782,.24);
const vec3 white = vec3(.96,.98,1.);
// U is zero at the box. An incoming head reaches zero exactly as the
// outgoing head leaves it. Modulo also allows several heads on the grid.
float wirePulse(float direction) {
  float behind = mod(pulseBeat.x-direction*uv.x,pulseBeat.y);
  return smoothstep(0.,2.,behind)*(1.-smoothstep(4.,148.,behind));
}
// The power lines are translucent tubes: the wall and the ground show through the faces turned to the eye, the sides
// read denser, and each pulse glows inside with a light of its own, whatever the daylight, solid at its head (as the
// picture's lanes). Nothing of it spills onto the wall.
vec4 conduit(vec3 col, vec3 n, vec3 view, float beam) {
  float watts = mat==M_solar ? -power.x : mat==M_grid ? -power.z :
    mat==M_pack1 ? -storage.x : mat==M_pack2 ? -storage.y : power.y;
  vec3 colour = mat==M_solar ? gold : mat==M_grid ? white : mat==M_pack1 ? mint :
    mat==M_pack2 ? blue : normalize(gold*power.x + mint*max(storage.x,0.) +
    blue*max(storage.y,0.) + white*max(power.z,.001));
  float pulse = step(50.,abs(watts))*wirePulse(sign(watts));
  float facing = clamp(dot(n,view),0.,1.);
  vec3 tube = col*(.74+.38*facing)+beam*specular(n,view,source,.38);
  vec3 glow = colour*(1.+.35*pulse)+.1*pulse*pulse;
  return vec4(mix(tube,glow,pulse),mix(mix(.78,.4,facing),1.,sqrt(pulse)));
}

// The ceiling and the bright garage opening reflected in the clear coat.
// UVs on the car are lateral distance from its centreline and height in metres.
vec3 fastback(vec3 n, vec3 view) {
  vec3 r = reflect(-view,n);
  float z = abs(uv.x), y = uv.y, x = world.x;
  float rim = pow(1.-clamp(dot(n,view),0.,1.),3.);
  float strip = exp(-sq((r.y+.19-.22*r.z)*9.))+.72*exp(-sq((r.y-.66)*6.));
  float sheen = .5+.5*smoothstep(-.48,.53,r.y);
  vec3 paint = colours[M_pearl]*(.61+.27*n.y+.10*sheen-.066*n.z)
      +vec3(.125,.13,.15)*strip+.14*rim;
  if (mat==M_canopy) {
    // Rounded bottom corners, dark ceramic surround and a panoramic roof.
    float edge = max(z+.37*(y-1.)+.142*exp(-sq((y-.94)*23.))-.69,max(.953-y,x-1.49+.25*z*z));
    float aa = max(.002,.5*fwidth(edge));
    float glass = 1.-smoothstep(-aa,aa,edge);
    float inside = 1.-smoothstep(-.045,-.022,edge);
    float reflection = glow(vec2((r.x-.41)*3.1,(r.z+.49)*3.8));
    vec3 smoked = base*(.46+.54*inside)+vec3(.088,.098,.13)*(.29*strip+reflection+.6*rim);
    // The backs of two headrests in silhouette behind the heated glass.
    float seat = 1.-smoothstep(.025,.061,length(max(vec2(abs(z-.365)-.101,y-1.126),0.)));
    float heater = lines(vec2(25.*(y-.98),.5),vec2(.048,0.));
    float sheenLine = exp(-sq((r.y+.32*r.z-.73)*12.));
    smoked += inside*(smoothstep(1.,1.29,y)*(.077-.064*seat)+.018*heater)+.032*sheenLine;
    return mix(paint,smoked,glass);
  }
  if (mat==M_valance) {
    float reflector = abs(y-.305+.083*pow(z,4.));
    float insert = (1.-smoothstep(.011,.021,reflector))*(1.-smoothstep(.108,.13,abs(z-.655)));
    return base*(.66+.28*n.y+.31*strip)+vec3(.71,.108,.065)*insert;
  }
  if (mat==M_tail) {
    // A slim continuous LED with brighter outer blades and tapered ends.
    float end = smoothstep(.53,.78,x);
    float d = abs(y-.817-.033*pow(z,4.)-.018*end);
    float aa = max(.002,.5*fwidth(d));
    float blade = .009+.007*smoothstep(.45,.8,z);
    float core = 1.-smoothstep(blade-aa,blade+aa,d);
    vec3 lightBar = base+.08*strip+vec3(.72,.092,.07)*(core+.13*exp(-sq(d/.033)));
    return mix(lightBar,paint,smoothstep(.038-.05*end,.044-.05*end,d));
  }
  // Inset hatch follows the shoulders and rounds into the bumper.
  vec2 q = vec2(z-.598-.22*(y-.57),.602-y);
  float seam = length(max(q,0.))+min(max(q.x,q.y),0.)-.072;
  float aa = max(.003,fwidth(seam));
  float joint = exp(-sq(seam/aa))*min(.38,.0034/aa)*(1.-smoothstep(.72,.9,x));
  return paint*(1.-joint);
}

void main() {
  vec3 n = normalize(N);
  vec3 view = eye*vec3(1.,pass,1.);
  float beam = daylightAt(world+.012*n);
  float key = max(0.,dot(n,source))*beam;
  float fill = .83+.246*n.y-.409*n.x-.179*n.z;
  vec3 skyTint = mix(vec3(.66,.737,.916),vec3(1.),day);
  vec3 direct = mix(vec3(.79,.347,.12),vec3(.56,.517,.44),day);
  vec3 col = base*(fill*skyTint+key*direct);
  if (light>.5) col = mix(col,vec3(.80)+.18*(1.-exp(-max(col-.80,0.)*5.55)),step(.80,col));
  float alpha = 1.;
  if (mat==M_glass) {
    col = panel(base*skyTint*.77,n);
  } else if (mat==M_roof && n.y>.5) {
    vec2 centre = world.z < -4.48 ? vec2(3.95,-6.08) : vec2(3.61,-1.42);
    col *= 1.-.74*shadow(world.xz-centre,vec2(3.305,1.317),.054);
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
    col *= .84-.46*exp(-abs(world.y-2.16)*8.)-.32*exp(-abs(abs(world.z+3.02)-2.347)*18.);
    // Only the part folding back into the bay passes into the lintel's shade.
    col *= 1.-.68*smoothstep(${trackDepth+.026},${trackDepth+.29},world.x);
    col *= .77+.23*smoothstep(.03,.45,world.y);
    col *= 1.-.5*lines(vec2(uv.y,.5),vec2(.011,0.));
    if (uv.x<.5 && uv.y<.068) col *= .25;
  } else if (mat>=M_lining && mat<=M_indicator) {
    // Soft ceiling light, with contact shade at the skirting and under the car.
    float pool = glow((world.xy-vec2(${chargerX+.165},${chargerY+.09}))*vec2(.85,1.14));
    if (mat==M_lining) {
      col = base*(.45+.42*pool)*(.58+.42*smoothstep(.0,.46,world.y));
      if (n.z>.9) col *= 1.-.61*shadow(world.xy-vec2(${chargerX},${chargerY}),vec2(.16,.204),.086);
    } else if (mat==M_slab) {
      col = base*(.68+.32*pool)*(1.-.86*shadow(world.xz-vec2(2.72,${carZ}),vec2(2.12,.89),.3));
      col *= .63+.37*smoothstep(.0,.3,world.z-(${bayWallZ}));
    } else if (mat>=M_pearl && mat<=M_valance) {
      col = fastback(n,view);
    } else if (mat==M_alloy) {
      col = base*(.43+.20*world.y);
    } else if (mat==M_rubber) {
      col = base*(1.+.57*n.y-.39*n.x);
    } else if (mat==M_charger) {
      col = base*(.61+.26*n.z+.25*n.y-.065*n.x+.15*(world.y-${chargerY}));
    } else {
      // The feed, LED and cable use the same distance coordinate so the
      // head of a pulse stays continuous in both charging directions.
      bool led = mat==M_indicator;
      float lit = abs(evMotion.x)*(evMotion.y<0. ? .58 : wirePulse(evMotion.x));
      col = led ? base : base*(.67+.47*abs(dot(n,view)));
      if (mat==M_evCable) col += .115*pow(max(0.,dot(n,normalize(view+vec3(-.45,.6,-.24)))),12.);
      col = mix(col,evColor*1.24+.12*lit,lit);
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
    col = mix(vec3(.065,.079,.094),base*1.055,lit);
  } else if (mat==M_metal || mat==M_nickel) {
    vec3 ray = reflect(-view,n);
    vec3 env = mix(vec3(.094),environmentAt(ray),smoothstep(-.55,.33,ray.y));
    col = mix(col,env,mat==M_nickel?.49:.14)+beam*specular(n,view,source,.32);
  } else if (mat>=M_solar) {
    vec4 line = conduit(col,n,view,beam);
    col = line.rgb;
    alpha = line.a;
  }
  // Illumination from the strip under the porch, evaluated in metres.
  if (world.z< -6.2 && world.x<.585 && world.y<2.206 && mat!=M_window) {
    vec3 lamp = vec3(-.16,2.212,clamp(world.z,-7.73,-6.93))-world;
    float spill = max(0.,dot(n,normalize(lamp))) * smoothstep(.0,.37,lamp.y);
    col += vec3(1.,.783,.61)*spill*(.28-.183*day)/(.45+dot(lamp,lamp));
  }
  if (snow>0. && n.y>.45 && (mat<M_shutter || mat>M_indicator) && mat!=M_window) {
    float dust = cloud(world.xz*vec2(1.4,3.2));
    float layer = mat==M_glass ? .76*smoothstep(.59,.81,dust+.22*pow(uv.y,4.)) : .76;
    col = mix(col,vec3(.81,.857,.93)*skyTint*(.81+.24*dust),layer*snow);
    alpha = max(alpha,layer*snow);  // snow lies solid on a power line
  }
  if (mat==M_grid) alpha *= 1.-smoothstep(3.42,5.07,world.z);  // the grid's pipe runs off into the distance
  col = mix(col,vec3(.38,.414,.49)+light*.32,fog*(.12+.28*smoothstep(0.,6.,-world.z)));
  pixel = vec4(mat==M_window || mat==M_door ? col : col+grain()*.012,alpha);
}`;
