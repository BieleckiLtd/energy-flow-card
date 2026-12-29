import { bayWallZ, carZ, garageBay } from "./model.js";
import { cars, wheelSize } from "./cars.js";
import { common, atmosphere } from "./shaders.js";
import { names, materialNames, gridLines } from "./surfaces.js";

// Each car's outlines, drawn on its skin by distances in metres (under 0 inside): a, how far round the car from the
// middle of its tail; z, how far out from its centreline; y up and x along. And the folds in its panels.
const drawn = {
  suv: { lines: `
// The tail lamp, one piece from corner to corner: slim across the boot, opening out into the corners, its ends cut on
// the slant. How far it has opened, and the middle of its height. LAMP: half its height across the boot and in the
// corners, and where it ends. FILM: the tint of its glass.
const vec3 LAMP = vec3(.020,.0525,1.50), FILM = vec3(1.);
float opened(float a) { return rise(.26,.68,a); }
float lampMiddle(float a) { return 1.029-.0105*opened(a); }
float lampEdge(float a, float y) {
  float foot = mix(1.009,.966,opened(a)), head = mix(1.049,1.071,opened(a));
  return smax(max(foot-y,y-head),a-LAMP.z-1.5*(y-1.018),.012);
}
// The rear window's black surround, and the shut line round the boot's lid.
float windowEdge(float z, float y) {
  return smax(smax(z-(.668-.27*(y-1.17)),1.172+.05*z*z-y,.06),y-1.60,.03);
}
float lidEdge(float z, float y, float x) {
  return smax(z-.655+.02*rise(1.07,1.18,y),.655-y,.16);
}
// The side windows: one long opening that rises from a point over the rear wheel; the pillars between them.
float sideEdge(float x, float y) {
  float back = max(0.,2.40-x), front = max(0.,x-2.70);
  float head = 1.492-.150*back*back-.055*back-.42*front*front;
  return smax(y-head,1.196+.014*back-.02*front-y,.05);
}
float pillars(float x, float y) { return min(abs(x-1.66+.10*(y-1.1))-.014,abs(x-2.60+.10*(y-1.1))-.045); }
// The doors' shut lines.
float doorEdge(float x, float y) {
  if (y>1.19 || y<.36) return 1e3;
  return min(abs(x-1.60-1.2*sq(max(0.,y-.78))),min(abs(x-2.66+.05*(y-.9)),abs(x-3.62-.1*(y-.9))));
}
// A dark glass panel in the painted roof, and the windscreen.
float roofEdge(float x, float z) { return smax(z-.47,smax(1.52-x,x-2.80,.05),.09); }
float screenEdge(float x, float z) { return smax(z-(.55+.13*(x-2.95)),smax(2.95-x,x-3.68,.04),.08); }
// The black lower half of the bumper, and the diffuser under it.
float bumperEdge(float a, float y) { return y-(.492-.215*rise(.60,1.02,a)); }
float diffuserEdge(float a, float y) { return y-(.362-.130*rise(.50,.78,a)); }
// The air outlets at the bumper's corners: tall slanted slots.
float ventLean(float a, float y) { return a-.95-.62*(y-.52); }
float ventEdge(float a, float y) { return smax(abs(ventLean(a,y))-.034-.05*(y-.415),abs(y-.520)-.118,.02); }
float reflectorEdge(float a, float y) {
  vec2 q = abs(vec2(a-.60-.1*(y-.4),y-.432))-vec2(.105,.013)+.008;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-.008;
}
// The glass's lowest edge, how high the lid's shut line shows, half the charging flap, whether a spoiler stands over the
// window, the last row of the net with glass in it; the handles: midway between the two, half the way from one to the
// other, and how high; the heater's wires: from, to and apart; the cabin: its corners, its two rows of seats and how far
// lower they are than the SUV's.
// The brake lamp high in the window: how high, and half its width and height.
const vec3 THIRD = vec3(1.468,.17,.0075);
const float GLASS = 1.14, LID = 1.22, FLAP = .085, SPOILER = 1., LAST_GLASS = 8.5;
const vec3 HANDLES = vec3(2.37,.47,.985), WIRES = vec3(1.21,1.45,.0165), CABIN_LOW = vec3(.52,1.03,-.72), CABIN_HIGH = vec3(3.35,1.60,.72), SEATS = vec3(1.52,2.62,0.);`, folds: `
// The folds pressed into the panels: how steeply they climb round the car and upwards. The flank: a shoulder line that
// runs on forward from the lamp's tip, a line over the rear wheel that falls away into the door, the edge of the hollow
// low in the doors, rising towards the tail, and one down the rear pillar. The tail: one line across its whole width
// under the lamps; the lip over them; and a ledge along the bumper that climbs over the outlets.
vec2 folds(float a, float z, float x, float y, vec2 hub, bool tail, float pillar, float soft) {
  vec2 s = vec2(0.);
  if (!tail) {
    float fall = max(0.,x-2.6);
    s += .42*vec2(.016+.12*fall,1.)*fold(y-1.046+.016*(x-.9)+.06*fall*fall,.05,.15,soft)*rise(.86,1.02,x)*rise(3.7,2.9,x);
    float r = length(hub), turn = atan(hub.y,-hub.x);  // turn: 0 behind the wheel, up over it
    s += .34*hub/r*fold(r-.553,.07,.04,soft)*rise(-.25,.35,turn)*rise(2.7,1.9,turn)*rise(1.9,1.7,x);
    s += .40*vec2(.0583,1.)*fold(y-.500-.0583*(3.45-x),.20,.05,soft)*rise(1.62,1.95,x)*rise(3.50,3.2,x);
    s += .26*vec2(.78,-.62)*fold((pillar-.50)*.23,.06,.06,soft)*rise(1.19,1.30,y)*rise(1.50,1.42,y)*rise(1.7,1.5,x);
  } else {
    s += .36*vec2(-.05*z,1.)*fold(y-.868-.025*z*z,.05,.17,soft)*rise(.84,.62,z);
    s += .26*vec2(0.,1.)*fold(y-1.082,.03,.02,soft)*rise(.84,.66,z);
  }
  s += .42*vec2(-.095*rate(.72,1.02,a),1.)*fold(y-.592-.095*rise(.72,1.02,a),.045,.05,soft)*rise(1.36,1.08,a);
  return s*rise(.0,.03,lampEdge(a,y));
}`, trim: `
  if (x>3.9 && !plain) frontLight(col,vec2(z+.57*(4.90-x),y-.842),px);` },
  mpv: {
    sideEnd: "4.86", hinge: ".64", shade: "1.68,1.77", frontSeat: "3.58", reverseSlot: true,
    lines: `
// The rear light follows the lower edge of the glass and turns down both corners.
const vec3 LAMP = vec3(.030,.050,1.40), FILM = vec3(.94,.064,.053);
float opened(float a) { return rise(.63,.96,a); }
float lampMiddle(float a) { return 1.257+.012*opened(a); }
float upright(float y) { return 1.091+.064*(y-.94); }
float lampEdge(float a, float y) {
  float h = y-lampMiddle(a);
  float bar = smax(abs(h)-mix(LAMP.x,LAMP.y,opened(a)),a-LAMP.z-.9*h,.032);
  float leg = smax(abs(a-upright(y))-.032-.044*rise(.65,1.24,y),abs(y-.964)-.322,.052);
  return -smax(-bar,-leg,.092);
}
float reverseLight(vec2 p, float px) {
  return rise(px,-px,smax(abs(p.x-.738)-.084,abs(p.y-1.252)-.013,.012));
}
float belt(float x) { return 1.331-.026*rise(2.45,4.67,x); }
float windowEdge(float z, float y) { return max(1.278-y,y-1.766+.018*z*z); }
float lidEdge(float z, float y, float x) {
  return smax(z-.840+.023*rise(.6,1.20,y),.434+.008*z*z-y,.112);
}
// The quarter windows meet the rear glass at a black pillar. The top edge runs into the roof.
float sideEdge(float x,float y) {
  float post = x-4.748+1.435*(y-1.30);
  float head = 1.818-.021*sq(max(0.,1.99-x))-.140*sq(max(0.,x-3.32));
  return max(belt(x)-y,smax(y-head,post,.159));
}
float pillars(float x,float y) {
  float dy = y-1.33;
  return min(min(abs(x-1.708-.10*dy)-.057,abs(x-2.969-.12*dy)-.087),abs(x-4.112+.12*dy)-.031);
}
float doorEdge(float x,float y) {
  if (y>belt(x) || y<.254) return 1e3;
  float back = x-1.735-.055*rise(.90,.45,y)+.022*rise(.95,1.33,y);
  float centre = x-2.968+.035*rise(1.27,.96,y)-.026*rise(.87,.51,y);
  float front = x-4.047-.103*rise(.86,1.36,y);
  return min(abs(back),min(abs(centre),abs(front)));
}
float roofEdge(float x,float z) { return smax(z-.708,max(.792-x,x-3.846),.089); }
float screenEdge(float x,float z) { return 1e3; }
float bumperEdge(float a,float y) { return y-.385+.10*rise(.75,1.04,a)+.06*rise(1.16,1.44,a); }
float diffuserEdge(float a,float y) { return y-.260-.037*rise(.67,.86,a)+.072*rise(.93,1.15,a); }
float ventLean(float a,float y) { return 0.; }
float ventEdge(float a,float y) { return 1e3; }
float reflectorEdge(float a,float y) { return smax(abs(a-.892)-.105,abs(y-.313+.18*(a-.88))-.011,.012); }
const vec3 THIRD = vec3(1.814,.272,.009);
const float GLASS = 1.27, LID = 1.31, FLAP = .078, SPOILER = 1., LAST_GLASS = 8.32;
const vec3 HANDLES = vec3(2.95,.116,1.129), WIRES = vec3(1.332,1.733,.019);
const vec3 CABIN_LOW = vec3(.39,1.291,-.87), CABIN_HIGH = vec3(4.61,1.825,.87), SEATS = vec3(1.12,2.34,-.093);
`,
    parts: `
  // The wheel turns with the car. The highlights stay with the light above the bay.
  if (mat==M_alloy || mat==M_graphite || (mat==M_gloss && y<.84) || (mat==M_skid && uv.y>.76 && uv.y<.94)) {
    float radius = max(.001,length(spoke));
    float height = rolled.y/radius, depth = rise(.78,.96,uv.y);
    float well = 1.-.43*rise(.18,.35,rolled.y);
    float key = max(0.,dot(n,vec3(-.38,.79,.48*sign(across))));
    float strip = exp(-sq((r.y-.51)/.19));
    float softbox = exp(-sq((r.y+.51)/.26));
    vec3 sky = min(seen,vec3(1.5)), silver = vec3(.89,.935,1.);
    if (mat==M_alloy) {
      float lathe = dot(rolled/radius,vec2(.38,.925));
      float fan = pow(abs(lathe),10.);
      float bevel = 1.-rise(.60,.97,abs(n.z));
      float shine = .155+.31*key+.135*fan+.42*strip+.195*softbox+.11*height;
      float ring = rise(.255,.265,radius);
      float polish = 1.+.12*ring-.027*sin(1320.*radius)*rise(.006,.001,px);
      vec3 face = silver*(shine+.105*lit.g)+.16*sky+.12*bevel*key;
      float sink = rise(.073,.168,radius);
      return face*min(1.,.36+.70*lit.g)*polish*well*(.52+.48*depth)*(.85+.15*sink);
    }
    if (mat==M_graphite) {
      vec3 wall = vec3(.055,.068,.092)*(.54+key)+.082*sky+.101*strip+.045*softbox;
      if (radius<.072) {
        float angle = atan(spoke.y*sign(across),spoke.x)-.31;
        float dist = length(vec2(radius-.056,(mod(angle,1.047198)-.523599)*radius));
        wall *= 1.-.9*rise(.014+px,.008,dist);
        wall += .21*rise(.002+px,0.,abs(dist-.012));
      }
      return wall*well*(.18+.82*depth);
    }
    if (mat==M_skid) {
      if (radius<.07) return silver*(.35+.41*rise(.056,.062,radius));
      // Brushed rotor behind the spokes.
      float cut = .022*sin(radius*1880.)*rise(.004,.001,px);
      vec2 drill = vec2(atan(spoke.y,spoke.x)*4.77465+radius*19.,(radius-.112)*54.);
      float holes = length((fract(drill)-.5)*vec2(radius*.20944,.0185));
      vec3 disc = silver*(.19+.12*height+cut+.072*key)+.062*sky;
      return disc*well*(1.-.89*rise(.0045+px,.0045-px,holes)*min(1.,.005/px));
    }
    if (radius<.05) {
      float emblem = abs(length(spoke)-.020)-.002;
      float wing = max(abs(spoke.y+.31*abs(spoke.x))-.002,abs(spoke.x)-.018);
      return silver*(.068+.074*key+.046*height+.61*rise(px,-px,min(emblem,wing)))+.085*sky;
    }
    // Satin bronze calliper, fixed to the axle.
    float groove = rise(.004+px,.001,abs(abs(spoke.y+.39*spoke.x)-.049));
    vec3 bronze = vec3(.53,.37,.215)*(.45+.40*key+.12*height)+.083*sky;
    return bronze*(1.-.41*groove);
  }
  if (mat==M_rubber && uv.y>.65 && uv.x>.265 && uv.x<.392) {
    // Raised piping and a fine shoulder tread over the rounded sidewall.
    float r0 = uv.x, tilt = abs(n.z);
    float angle = atan(spoke.y,spoke.x);
    float ribs = sin(142.*angle+uv.y*57.)*rise(.010,.003,px);
    float edge = min(abs(r0-.286),abs(r0-.357));
    float band = rise(.0024+px,.0008,edge)*min(1.,.0035/px);
    float gleam = pow(max(0.,.7*n.y+.71*tilt),6.);
    float shoulder = rise(.340,.371,r0);
    float crown = exp(-sq((r0-.322)/.028));
    float rubber = .035+.042*tilt+.063*band+.022*ribs*shoulder+.089*gleam;
    rubber += crown*(.041+.017*sin(9.*angle)*rise(.013,.004,px));
    rubber *= 1.-.37*rise(.349,.353,r0)*rise(.359,.355,r0);
    float occlusion = .98-.53*rise(.17,.37,rolled.y)-.36*rise(-.24,-.381,rolled.y);
    return (vec3(.81,.88,1.)*rubber+.048*min(seen,vec3(1.3)))*occlusion*mix(.74,1.,lit.g);
  }
  if (mat==M_gloss && y>1.2) {
    vec3 shell = vec3(.021,.026,.041)+min(seen,vec3(1.65))*(.076+.24*fresnel)+.052*max(n.y,0.);
    float strip = abs(y-1.397)-.003;
    shell += vec3(.17,.18,.20)*pow(max(0.,dot(r,normalize(vec3(.57,.36,.74*sign(across))))),23.);
    return mix(shell,vec3(.67,.70,.76),rise(px,-px,strip)*rise(.02,.34,n.x));
  }`,
    coat: `
  // Gloss-black upper body, continuous from the back window to the windscreen surround.
  if (plain && y<.89) paint *= .44+.43*abs(n.z);
  if (y>1.227 && x<5.12) {
    vec3 roof = vec3(.017,.024,.039)+min(seen,vec3(1.4))*(.065+.17*fresnel)+.048*max(n.y,0.);
    float join = mix(1.265,belt(x)-.005,rise(1.02,1.23,a));
    float lower = min(y-join+.011*rise(4.70,4.97,x),1.105-.248*min(z*z,.69)-.87*(x-4.14)-.50*(1.82-y));
    paint = mix(paint,roof,rise(-px,px,lower));
  }`,
    tint: `
    float front = rise(3.01,3.12,x);
    pane = vec3(pane.g)*mix(.09,.30,front)+vec3(.021,.035,.062)+front*vec3(.014,.035,.056);
    pane += vec3(.096,.136,.186)*sq(rise(1.575,1.30,y));`,
    folds: `
vec2 folds(float a,float z,float x,float y,vec2 hub,bool tail,float pillar,float soft) {
  vec2 s = vec2(0.);
  if (tail) {
    s += .32*vec2(0.,1.)*fold(y-.435,.053,.022,soft)*rise(.85,.723,z);
  } else {
    float r = length(hub);
    s += .17*hub/max(.01,r)*fold(r-.490,.080,.058,soft)*rise(.30,.58,y)*rise(.96,.785,y);
    s += .20*vec2(.023,1.)*fold(y-.453+.023*(x-2.86),.177,.065,soft)*rise(1.71,2.17,x)*rise(4.13,3.73,x);
    s += .162*vec2(.015,1.)*fold(y-1.181+.015*(x-1.45),.076,.151,soft)*rise(5.36,4.96,x);
    s += .175*vec2(.0,1.)*fold(y-.836,.048,.114,soft)*rise(5.29,5.55,x);
  }
  return s*rise(.0,.024,lampEdge(a,y));
}`, guide: `
    float bar = abs(g.y-lampMiddle(g.x));
    float leg = max(abs(g.x-upright(g.y)),.680-g.y);
    line = min(bar,leg);
    up = sign(off);
    thick = .011;`, trim: `
  if (tail && !top) {
    float brake = smax(z-THIRD.y,abs(y-THIRD.x)-THIRD.z,.011);
    col = mix(col,vec3(.22,.016,.013),rise(px,-px,brake)*step(9.,uv.x));
  }
  if (!tail && !top) {
    // Flush handles sharing the shut line, a polished sill and a slim repeater on the wing.
    float pull = smax(abs(x-2.947)-.229,abs(y-1.129)-.019,.026);
    col = mix(col,paint*(.85+.24*rise(1.113,1.142,y))+.042,rise(px,-px,pull));
    col *= 1.-.42*rise(.002+px,.0,abs(pull));
    float skirt = smax(abs(x-2.95)-.963,abs(y-.276)-.016,.017);
    col = mix(col,plastic,rise(px,-px,skirt));
    col = mix(col,satin+.20,rise(px,-px,abs(y-.269)-.006)*rise(.003,-.020,skirt));
    float repeater = smax(abs(x-4.31)-.081,abs(y-1.092)-.016,.012);
    col = mix(col,paint*.85+.13,rise(px,-px,repeater));
    // Dot gradient on the rear pillar, beneath the glass.
    if (x<1.71 && y>1.33 && y<1.81) {
      vec2 lattice = vec2(x+.28*y,y)/.029;
      lattice.x += .5*mod(floor(lattice.y),2.);
      float dots = length(fract(lattice)-.5);
      float fade = rise(1.24,1.69,x+.16*(y-1.4));
      col = mix(col,vec3(.072,.093,.127),fade*rise(.39,.23,dots)*min(1.,.011/px));
    }
    float sill = abs(y-belt(x)+.004);
    if (y>1.365) col *= 1.-.67*rise(.015+px,.0,abs(side-.005));
    col = mix(col,satin*.66+vec3(.45,.47,.5),rise(.007+px,.007-px,sill)*rise(4.767,4.69,x)*rise(1.05,1.2,a));
  }
  if (x>4.84 && y<1.31) {
    // A thin running light high across the nose, independently lit projectors in the bumper.
    float u = z+.72*(5.538-x);
    float h = y-1.083-.018*u*u;
    float mask = smax(abs(h)-.031,u-1.179-.82*h,.027);
    vec3 ice = vec3(.85,.932,1.);
    if (mask<.030) {
      float led = max(abs(h)-.0065,u-1.071);
      float seam = abs(u-.538)-.006;
      vec3 bezel = vec3(.020,.028,.043)+.055*min(seen,vec3(1.3))+.046*rise(-.015,.026,h);
      bezel += ice*(.45+.87*headlights.x)*rise(px,-px,led)*rise(-px,px,seam);
      bezel += ice*headlights.x*.12*exp(-abs(h)/.015);
      col = mix(col,bezel,rise(px,-px,mask));
      col *= 1.-.47*rise(px+.003,0.,abs(mask));
    }
    // Bonnet edges return from the ends of the running light to the base of the windscreen.
    float shut = z-.910+.323*(y-1.12);
    col *= 1.-.41*rise(px+.004,0.,abs(shut))*rise(1.122,1.135,y)*rise(1.30,1.28,y);
    // Wing-shaped badge on the short bonnet.
    if (z<.12 && y>1.13 && x>5.30) {
      float crest = (x-5.464)*.62;
      float outline = smax(z-.089,abs(crest+.028*z)-.020+.16*z,.009);
      float disc = length(vec2(z,crest))-.022;
      vec3 chrome = vec3(.69,.73,.79)+.29*sin(crest*192.+z*72.);
      col = mix(col,chrome,rise(px,-px,min(disc,outline)));
      col *= 1.-.58*rise(.003+px,.0,abs(min(disc,outline)));
      col *= 1.-.77*rise(px,-px,abs(disc+.009)-.005);
    }
    if (x>5.19 && y<.95) {
      u = z+.71*(5.64-x);
      float v = y-.711-.018*(u-.65);
      float lens = smax(abs(u-.790+.121*v)-.212,abs(v+.005)-.074,.083);
      float cheek = smax(abs(u-.995-.08*v)-.011-.021*rise(.48,.697,y),abs(y-.513)-.187,.018);
      float lower = smax(abs(u-.854)-.159,abs(v+.085+.172*(u-.838))-.018,.024);
      float recess = min(cheek,lower);
      col = mix(col,plastic*.52,rise(px,-px,recess));
      if (lens<.025) {
        float led = smax(abs(abs(u-.752)-.061)-.040,abs(v-.004)-.029,.017);
        float bevel = abs(lens+.008);
        vec3 optic = vec3(.039,.053,.075)+.112*min(seen,vec3(1.38))+.082*rise(-.017,.042,v);
        optic += ice*(.27*rise(.005+px,.0,abs(led))+.17*rise(.004+px,.0,bevel));
        optic += ice*rise(px,-px,led)*(.027+1.42*headlights.y);
        optic += ice*(.20+.36*headlights.y)*exp(-sq((v-.044)/.006)-sq((u-.82)/.102));
        optic += ice*.26*rise(.006+px,0.,abs(v+.044))*rise(.976,.83,u);
        optic += ice*(.14+.36*headlights.y)*exp(-sq((v-.027)/.009)-sq((u-.725)/.098));
        col = mix(col,plastic*.28,rise(px,-px,lens-.008));
        col = mix(col,optic,rise(px,-px,lens));
        col += ice*headlights.y*.22*exp(-max(0.,lens)/.022)*rise(.025,.009,lens);
      }
      float mouth = smax(u-.622+.78*(y-.33),abs(y-.316)-.078,.037);
      float wing = smax(u-.983,abs(y-.302-.037*rise(.65,1.04,u))-.026,.036);
      float slot = min(mouth,wing);
      float vane = min(abs(y-.304),abs(y-.354));
      float ribs = abs(fract((u+.37*y)/.106)-.5)*.106;
      vec3 grille = vec3(.012,.018,.028)+.077*rise(.005+px,.0,vane)+.040*rise(.005+px,.0,ribs);
      col = mix(col,plastic*.72,rise(px,-px,slot-.011));
      col = mix(col,grille,rise(px,-px,slot));
      float radar = smax(z-.076,abs(y-.326)-.062,.053);
      col = mix(col,vec3(.083,.093,.118)+.085*rise(.26,.39,y),rise(px,-px,radar));
      col *= 1.-.7*rise(.004+px,0.,abs(radar));
      col = mix(col,satin+.44,rise(.010+px,.010-px,abs(y-.215-.017*rise(.61,.92,u)))*rise(1.058,.93,u));
    }
  }`, windscreen: `
  if (x>3.70 && y>1.222) {
    float down = .87*(x-4.14)+.5*(1.82-y);
    float screen = smax(z-.773-.082*down,max(-.084-down,down-1.058+.311*z*z),.079);
    float frit = rise(-.029+px,-.029-px,screen);
    vec3 glass = mix(vec3(.009,.016,.027),vec3(.040,.073,.113)+.061*rise(1.02,-.11,down),frit);
    glass += min(seen,vec3(1.24))*(.083+.20*fresnel);
    float head = smax(abs(z-.36)-.121,abs(down-.506)-.105,.058);
    float seat = smax(abs(z-.36)-.226,.595-down,.091);
    glass -= vec3(.027,.032,.045)*frit*rise(.014,-.014,min(head,seat));
    float mirror = smax(z-.129,abs(down-.123)-.042,.036);
    glass *= 1.-.42*frit*rise(px,-px,min(mirror,max(z-.037,down-.09)));
    float rim = abs(length(vec2(across-.361,.84*(down-.921)))-.151)-.016;
    glass *= 1.-.35*frit*rise(.013,-.013,rim);
    glass += vec3(.038,.057,.083)*rise(.93,.01,down)*exp(-sq((across+.196)/.388));
    glass *= 1.-.50*rise(.87,.950,down+.275*z*z);
    float wiper = abs(down-.993+.292*z*z+.026*across);
    glass = mix(glass,plastic,rise(.009+px,.009-px,wiper)*rise(.769,.691,z));
    col = mix(col,glass,rise(px,-px,screen));
    col *= 1.-.56*rise(.006+px,0.,abs(screen));
  }
  if (x<1.19 && y<.47) {
    float lip = abs(bumperEdge(a,y)-.011);
    vec3 metal = mix(vec3(.48,.47,.45),vec3(.85,.64,.42),rise(.64,.98,a));
    col = mix(col,metal,rise(.006+px,.006-px,lip)*rise(1.43,1.19,a));
  }` },
  hatchback: { reverseSlot: true, lines: `
// Two tall, inset ruby lenses that follow the rake of the hatch, with a short return around each shoulder.
const vec3 LAMP = vec3(.128,.137,1.01), FILM = vec3(.96,.068,.055);
float opened(float a) { return rise(.66,.86,a); }
float lampMiddle(float a) { return .882+.016*opened(a); }
float lampEdge(float a, float y) {
  float h = y-lampMiddle(a);
  return smax(abs(a-.807-.34*h)-.157+.23*smax(0.,-h,.035),
              abs(h)-.137+.42*smax(0.,a-.865,.068),.079);
}
// The white reversing light has its own aperture inside the red loop.
float reverseLight(vec2 p, float px) {
  float h = p.y-lampMiddle(p.x);
  float slot = smax(abs(p.x-.801-.34*h)-.061,abs(h+.013)-.018,.017);
  return rise(px,-px,slot);
}
float windowEdge(float z, float y) {
  return smax(smax(z-.646+.22*(y-1.07),1.044+.044*z*z-y,.068),y-1.391,.045);
}
float lidEdge(float z, float y, float x) {
  return smax(z-.602-.032*rise(.82,1.07,y),.565+.044*z*z-y,.11);
}
float sideEdge(float x, float y) {
  float back = max(0.,1.65-x), front = max(0.,x-2.24);
  float head = 1.386-.058*back*back-.41*front*front;
  float sill = 1.014-.028*(x-2.)+.107*rise(1.55,.93,x);
  return smax(smax(y-head,sill-y,.048),.964+.53*(y-1.1)-x,.064);
}
float pillars(float x, float y) { return abs(x-2.155+.135*(y-1.))-.048; }
float doorEdge(float x, float y) {
  if (y>1.014-.028*(x-2.) || y<.238) return 1e3;
  float back = 1.385+.105*rise(.79,.38,y);
  return min(abs(x-back),min(abs(x-2.188+.052*(y-.72)),abs(x-3.09+.035*(y-.72))));
}
float roofEdge(float x, float z) { return smax(z-.652,smax(.48-x,x-2.61,.035),.065); }
// Across the roof and upper flank, so the glass follows the rounded A-pillars.
float screenEdge(float x, float z) { return 1e3; }
// The outer end turns onto the wing. The light guide runs just inside the top and outside edges.
float headlamp(float u, float v) {
  float end = abs(u-.625-.22*v)-.255;
  return smax(end,abs(v)-.093-.024*rise(.39,.67,u),.087);
}
vec3 headlampGlass(vec2 at, float d, vec3 n, vec3 view, float side, float px) {
  vec3 white = vec3(.82,.936,1.);
  // Curved cover over the black seal. Let the view move across the optics behind the cover.
  vec3 along = normalize(vec3(-n.z*side,0.,n.x*side));
  vec3 up = cross(along,n)*side;
  float u = at.x, v = at.y;
  float edge = sq(rise(-.014,0.,d));
  vec2 turn = vec2(headlamp(u+.002,v)-headlamp(u-.002,v),headlamp(u,v+.002)-headlamp(u,v-.002))/.004;
  vec3 glass = normalize(n+up*(v*1.8+turn.y*edge)+along*(.34*(u-.62)+turn.x*edge));
  vec3 ray = refract(-view,glass,1./1.49);
  vec2 slip = vec2(dot(ray,along),dot(ray,up))/max(.48,-dot(ray,n));
  vec2 deep = at+.044*slip;
  float face = clamp(dot(glass,view),0.,1.);
  vec3 mirror = min(bayAt(world,reflect(-view,glass)),vec3(1.7));
  vec3 col = vec3(.018,.025,.034)+.046*rise(-.06,.075,deep.y);
  // A milled ring around a deep blue projector, with a second reflection behind the glass.
  vec2 eye = (deep-vec2(.682,-.003))*vec2(.79,1.);
  float r = length(eye), angle = eye.y/max(.001,r);
  float ring = abs(r-.057);
  float cut = rise(px+.009,px*.2,ring);
  col += cut*(.14+.48*sq(angle)+.25*angle)*vec3(.79,.86,1.);
  col += .28*rise(.002+px,0.,abs(r-.068))*min(1.,.004/px);
  vec2 q = eye-.014*slip;
  float dist = length(q);
  float gleam = exp(-sq((q.y-.019+6.*q.x*q.x)/.005)-sq(q.x/.037));
  vec3 crystal = vec3(.016,.032,.060)+vec3(.08,.18,.26)*rise(.014,.044,dist)
    +vec3(.08,.24,.35)*exp(-sq((q.y+.025)/.011)-sq(q.x/.038))+.67*gleam;
  float dipped = headlights.y;
  crystal += dipped*white*(1.7-.68*rise(.004,.043,dist));
  col = mix(col,crystal,rise(.044+px,.044-px,dist));
  // Three stepped reflector blades on the inboard side of the projector.
  float blades = (deep.x-.49-.23*deep.y)/.036;
  float blade = smax(abs(fract(blades+.5)-.5)*.036-.010,abs(deep.y+.005)-.026,.009);
  float bank = rise(px,-px,max(blade,(abs(blades)-1.45)*.036));
  col += bank*white*(.10+.30*rise(-.017,.020,deep.y)+.45*dipped);
  // A floating eyebrow that hooks around the projector and returns along the bottom.
  vec2 g = at+.009*slip;
  float rail = headlamp(g.x,g.y)+.029;
  float stop = .441+.158*rise(.03,-.04,g.y)-g.x;
  float guide = smax(abs(rail)-.011,stop,.012);
  float core = rise(px,-px,guide)*min(1.,.022/px);
  float running = headlights.x;
  col = mix(col,white*(.26+.07*turn.y+running*.90),core);
  col += white*(running*.30*exp(-max(0.,guide)/.016)+dipped*.52*exp(-dist/.069));
  // A chrome fillet under the clear rim and a reflection that follows the viewing angle.
  float glint = exp(-sq((v-.059+.074*view.y+.12*sq(u-.58))/.019));
  col += mirror*(.045+.42*pow(1.-face,4.))+.092*glint;
  col += vec3(.18,.19,.20)*rise(.003+px,0.,abs(d+.012))*min(1.,.004/px);
  return mix(col,mirror*.16,edge);
}
float mouth(float u, float y) {
  return smax(u-.57+.46*(y-.33),abs(y-.33-.026*u*u)-.09,.064);
}
float bumperEdge(float a, float y) { return y-.370-.083*rise(.41,.72,a)+.22*rise(.84,1.18,a); }
float diffuserEdge(float a, float y) { return y-.285+.094*rise(.48,.72,a); }
float ventLean(float a, float y) { return 0.; }
float ventEdge(float a, float y) { return 1e3; }
float reflectorEdge(float a, float y) {
  return smax(abs(a-.733)-.084,abs(y-.392-.112*(a-.733))-.015,.013);
}
const vec3 THIRD = vec3(1.422,.227,.009);
const float GLASS = .954, LID = 1.14, FLAP = .066, SPOILER = 1., LAST_GLASS = 8.4;
const vec3 HANDLES = vec3(1.975,.403,.876), WIRES = vec3(1.098,1.346,.017), CABIN_LOW = vec3(.47,.954,-.706), CABIN_HIGH = vec3(3.18,1.44,.706), SEATS = vec3(1.31,2.21,.117);`, folds: `
vec2 folds(float a, float z, float x, float y, vec2 hub, bool tail, float pillar, float soft) {
  vec2 s = vec2(0.);
  if (x>3.28) {
    // The ledge above the lower intake.
    s += .33*vec2(.08*z,1.)*fold(y-.487-.055*z*z,.044,.090,soft)*rise(3.95,4.19,x);
  }
  if (tail) {
    s += .36*vec2(-.08*z,1.)*fold(y-.722-.04*z*z,.046,.115,soft)*rise(.72,.54,z);
    s += .24*vec2(0.,1.)*fold(y-1.014,.025,.052,soft);
  } else {
    s += .36*vec2(.04,1.)*fold(y-1.004+.04*(x-1.),.04,.11,soft)*rise(.71,1.,x)*rise(3.75,3.25,x);
    float r = length(hub);
    s += .32*hub/max(.01,r)*fold(r-.455,.068,.04,soft)*rise(.26,.54,y)*rise(.87,.76,y);
    s += .33*vec2(.072,1.)*fold(y-.36-.072*(3.-x),.15,.04,soft)*rise(1.44,1.8,x)*rise(3.18,2.91,x);
  }
  s += .29*vec2(-.058*rate(.59,.92,a),1.)*fold(y-.517-.058*rise(.59,.92,a),.06,.037,soft)*rise(1.18,.9,a);
  return s*rise(0.,.03,lampEdge(a,y));
}`, trim: `
  if (!top && uv.x>9. && y>1.35 && x<2.6) col = mix(col,black,rise(9.,9.2,uv.x));
  // The bonnet shut line follows the wings and sweeps round the front lip.
  if (x>3.22 && y>.80) {
    float seam = smax(z-.681+.12*(x-3.31),x-4.20+.26*z*z,.166);
    col *= 1.-.75*rise(.004+px,0.,abs(seam))*min(1.,.006/px)*rise(.805,.89,y)*rise(3.22,3.31,x);
  }
  if (x>3.92 && y<.93) {
    // Distance around each corner and height relative to the rising headlamp centreline.
    float u = z+.57*(4.28-x), v = y-.708-.082*(u-.59);
    float lens = headlamp(u,v);
    float brow = smax(u-.49,abs(y-.750-.067*u*u)-.019-.035*u*u,.025);
    vec3 bridge = black*.66+.115*rise(.735,.767,y-.086*u*u);
    col = mix(col,bridge,rise(px,-px,brow));
    if (lens<.04) {
      vec3 optic = headlampGlass(vec2(u,v),lens,bare,view,sign(across),px);
      col *= 1.-.55*exp(-max(0.,lens)/.008);
      col = mix(col,black*.32,rise(px,-px,lens-.007));
      col = mix(col,optic,rise(px,-px,lens));
      col += vec3(.10,.135,.17)*headlights.y*exp(-max(0.,lens)/.013)*rise(.04,.02,lens);
    }
    // A low, wide cooling slot with recessed horizontal vanes and a painted lip.
    float intake = mouth(u,y);
    if (intake<.03) {
      float slat = abs(fract((y-.026*u*u)/.039)-.5)*.039;
      vec3 grille = vec3(.012,.015,.020)+vec3(.097,.103,.116)*rise(px+.004,0.,slat)*min(1.,.008/px);
      col = mix(col,plastic,rise(px,-px,intake-.018));
      col = mix(col,grille,rise(px,-px,intake));
      col += .14*rise(px+.004,0.,abs(intake-.005))*rise(.32,.23,y);
    }
    // Narrow air curtains turn round the bumper ends above the splitter.
    float vent = smax(abs(u-.797-.28*(y-.39))-.042,abs(y-.39)-.125,.042);
    col = mix(col,plastic*.45,rise(px,-px,vent));
    col = mix(col,satin*.56,rise(px+.004,0.,abs(vent+.010))*rise(.80,.77,u));
    col = mix(col,plastic,rise(px,-px,y-.208-.025*rise(.49,.78,u))*rise(3.92,4.07,x));
  }
  // The high stop light and wiper sit against the glass.
  if (tail && !top && uv.x<10.) {
    // Recessed black handle below the window with a narrow satin edge.
    float handle = smax(z-.136,abs(y-.989)-.017,.019);
    col = mix(col,black,rise(px,-px,handle));
    col = mix(col,satin,rise(px,-px,abs(y-.999)-.0035)*rise(.124,.107,z));
    float brake = smax(z-THIRD.y,abs(y-THIRD.x)-THIRD.z,.009);
    col = mix(col,vec3(.33,.017,.012),rise(px,-px,brake)*step(9.,uv.x));
    float blade = length(vec2(max(abs(across-.123)-.191,0.),y-1.108+.032*across))-.009;
    float arm = length(vec2(max(abs(across-.041)-.093,0.),y-1.092-.106*across))-.011;
    col = mix(col,plastic,rise(px,-px,min(arm,blade))*step(y,1.16));
  }`, guide: `
    // The guide follows the whole perimeter, close enough to the cover to clear the rim at grazing angles.
    vec2 path = at+slip*(i==0 ? .038 : .006);
    float arc = lampEdge(path.x,path.y)+.039;
    line = abs(arc);
    up = sign(arc)*sign(off);
    thick = .015;`, windscreen: `
  if (x>2.44 && x<3.29 && y>1.00) {
    float post = max(1.407-.555*(x-2.58)-y,z-.719+.068*(y-1.));
    col = mix(col,black,rise(px,-px,post)*rise(2.44,2.54,x)*rise(3.29,3.24,x)*rise(.0,.016,side));
  }
  if (x>2.53 && y>.954) {
    float glass = smax(z-.58-.145*(x-2.58),smax(2.535-x,x-3.31+.16*z*z,.055),.135);
    vec3 screen = vec3(.033,.051,.066)+min(seen,vec3(1.7))*(.12+.27*fresnel);
    // The dashboard and a pair of headrests behind the tinted glass.
    float head = smax(abs(z-.337)-.108,abs(x-2.96)-.107,.076);
    float seat = smax(abs(z-.337)-.184,3.073-x,.104);
    float post = max(abs(abs(z-.337)-.055)-.009,abs(x-3.068)-.037);
    screen += vec3(.075,.102,.138)*rise(3.29,2.65,x);
    screen -= vec3(.018,.022,.025)*rise(.012,-.012,min(head,min(seat,post)));
    screen *= 1.-.32*rise(3.14,3.23,x+.13*z*z);
    screen *= .55+.45*rise(-.009,-.048,glass);
    col = mix(col,screen,rise(px,-px,glass));
    col *= 1.-.54*rise(.005+px,0.,abs(glass));
  }
` },
  sedan: { lines: `
// (Each of these as for the SUV.) The lamp: one even bar of ruby glass from corner to corner, under the lip.
const vec3 LAMP = vec3(.022,.029,1.25), FILM = vec3(.36,.075,.075);
float opened(float a) { return rise(.30,.90,a); }
float lampMiddle(float a) { return .870-.003*opened(a); }
float lampEdge(float a, float y) {
  float foot = mix(.848,.836,opened(a)), head = mix(.892,.898,opened(a));
  return smax(max(foot-y,y-head),a-LAMP.z-1.2*(y-.867),.012);
}
// A fastback: the rear window tapers between its painted pillars, and the lid is one piece with it: its cut runs over the
// glass, down beside it to the lamps and, narrowing, under them. (Up there the skin lies nearly flat: hence the fours.)
float windowEdge(float z, float y) {
  return smax(smax(z-(.505-.45*(y-1.02)),1.018+.05*z*z-y,.08),(y-1.318+.10*z*z)*4.,.07);
}
float lidEdge(float z, float y, float x) {
  float beside = .523-.14*(x-.86)+.62*sq(max(0.,.80-x)), under = .690-.42*(.90-y);
  return smax(smax(z-(y>.90 ? beside : under),.618+.05*z*z-y,.07),(y-1.329+.13*z*z)*4.,.05);
}
float sideEdge(float x, float y) {
  float back = max(0.,2.62-x), front = max(0.,x-2.84);
  float head = 1.306-.172*back*back-.050*back-.50*front*front;
  return smax(y-head,1.000+.010*back-.02*front-y,.018);
}
float pillars(float x, float y) { return min(abs(x-1.632-.55*(y-1.))-.010,abs(x-2.72+.12*(y-1.))-.040); }
// The rear door's cut comes down from the glass and sweeps forward round the wheel's arch to the sill.
float doorEdge(float x, float y) {
  if (y>1.006 || y<.29) return 1e3;
  float back = 1.612+.135*rise(.86,.42,y)+1.0*sq(max(0.,y-.86));
  return min(abs(x-back),min(abs(x-2.755+.05*(y-.7)),abs(x-3.66-.1*(y-.7))));
}
float roofEdge(float x, float z) { return smax(z-.375-.085*(x-2.04),smax(2.04-x,x-2.98,.05),.09); }
float screenEdge(float x, float z) { return smax(z-(.50+.13*(x-3.12)),smax(3.12-x,x-3.70,.04),.08); }
float bumperEdge(float a, float y) { return y-(.505-.130*rise(.62,1.25,a)); }
float diffuserEdge(float a, float y) { return y-(.385-.150*rise(.50,.84,a)); }
float ventLean(float a, float y) { return 0.; }
float ventEdge(float a, float y) { return 1e3; }  // none
float reflectorEdge(float a, float y) {
  vec2 q = abs(vec2(a-.58,y-.468+.02*sq(a)))-vec2(.140,.0085)+.006;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-.006;
}
const vec3 THIRD = vec3(1.286,.15,.006);
const float GLASS = .980, LID = 1.40, FLAP = .055, SPOILER = 0., LAST_GLASS = 11.;
const vec3 HANDLES = vec3(2.45,.51,.812), WIRES = vec3(1.085,1.285,.0060), CABIN_LOW = vec3(.92,.970,-.68), CABIN_HIGH = vec3(3.55,1.360,.68), SEATS = vec3(1.95,2.90,.225);`, folds: `
vec2 folds(float a, float z, float x, float y, vec2 hub, bool tail, float pillar, float soft) {
  vec2 s = vec2(0.);
  if (!tail) {
    float fall = max(0.,x-2.6);
    s += .42*vec2(.012+.10*fall,1.)*fold(y-.866+.010*(x-.9)+.03*fall*fall,.045,.13,soft)*rise(.86,1.02,x)*rise(3.8,3.0,x);
    float r = length(hub), turn = atan(hub.y,-hub.x);
    s += .14*hub/r*fold(r-.500,.05,.10,soft)*rise(-.25,.35,turn)*rise(2.6,1.8,turn)*rise(1.9,1.7,x)*rise(.86,.80,y);
    s += .40*vec2(.050,1.)*fold(y-.395-.050*(3.45-x),.16,.045,soft)*rise(1.60,1.93,x)*rise(3.55,3.25,x);
  }
  s += .42*vec2(.060*rate(.80,1.10,a),1.)*fold(y-.600+.060*rise(.80,1.10,a),.05,.04,soft)*rise(1.36,1.08,a);
  return s*rise(.0,.03,lampEdge(a,y));
}`, trim: `
  if (x>3.9 && !plain) frontLight(col,vec2(z+.57*(5.02-x),y-.652),px);` },
  executive: { reverseSlot: true, calm: "1.", spill: "*exp(-max(0.,burning(vec2(a,y)).x)/.022)", lines: `
// Solid dark glass: nothing is drawn behind it. The colour under what it mirrors.
#define DARK_GLASS vec3(.012,.014,.018)+vec3(.010,.012,.015)*rise(1.10,1.36,y)
// The lamp: one black glass across the tail, slim over the boot. Its head is level; its foot steps down twice on the way
// out, runs level under the lit bracket, and climbs in one curve to a point on the flank.
const vec3 LAMP = vec3(.029,.055,1.352);
float opened(float a) { return clamp((a-.518)/.082,0.,1.); }
float lampFoot(float a) {
  return 1.008-.022*clamp((a-.151)/.052,0.,1.)-.031*opened(a)+.0025*rise(.65,.95,a)+.0815*pow(clamp((a-.80)/.552,0.,1.),2.7);
}
float lampHead(float a) { return 1.066-.025*pow(max(0.,(a-.98)/.372),1.6); }
float lampMiddle(float a) { return .5*(lampFoot(a)+lampHead(a)); }
float lampEdge(float a, float y) {
  return smax(max((lampFoot(a)-y)*.94,y-lampHead(a)),(a-LAMP.z)*.6,.006);
}
#define OWN_LAMP
// What burns behind it. x: the way to the bracket, a line under the lamp's head that swells as it goes out, turns the
// corner and thins as it runs down; y: to the reverse light under it. z: how hot the bracket is there, the corner most.
vec3 burning(vec2 p) {
  const vec2 from = vec2(.380,1.0465), turn = vec2(.866,1.0465), foot = vec2(.884,.977);
  float t = clamp((p.x-from.x)/(turn.x-from.x),0.,1.), u = clamp(dot(p-turn,foot-turn)/dot(foot-turn,foot-turn),0.,1.);
  float along = length(p-mix(from,turn,t))-.0083*(.12+.88*rise(0.,.62,t));
  float down = length(p-mix(turn,foot,u))-.0083*(1.-.66*rise(.25,1.,u));
  float bar = clamp((p.x-.560)/.281,0.,1.);
  float white = max(abs(p.y-1.0215)-.0062*(.12+.88*rise(0.,.7,bar)),abs(p.x-.7005)-.1405);
  return vec3(min(along,down),white,min(.35+.65*t,1.-.55*u));
}
vec3 lampGlass(vec2 at, float lamp, vec3 n, vec3 round, vec3 rising, vec3 view, float px) {
  // the lens, its edge rolled back; and how far the ray on through it slips for each metre further in
  const float e = .002;
  vec2 edge = vec2(lampEdge(at.x+e,at.y)-lampEdge(at.x-e,at.y),lampEdge(at.x,at.y+e)-lampEdge(at.x,at.y-e))/(2.*e);
  float roll = sq(clamp(1.+lamp/.010,0.,1.));
  vec3 lens = normalize(n+(round*edge.x+rising*edge.y)*.8*roll);
  float facing = max(.12,dot(lens,view)), fresnel = .045+.95*pow(1.-min(1.,facing),5.);
  vec3 into = refract(-view,lens,1./1.42);
  vec2 slip = vec2(dot(into,round),dot(into,rising))/max(.35,-dot(into,n));
  vec3 col = vec3(.0075,.008,.0095)*(1.+.8*rise(-.03,0.,lamp));
  // the bracket stands .045 deep: its dim sides run back from the bright face behind the glass
  vec3 red = vec3(1.,.035,.018);
  for (int i=4; i>=0; i--) {
    float back = float(i)/4.;
    vec3 fire = burning(at+slip*(.012+.045*back));
    vec2 there = vec2(rise(px,-px,fire.x),rise(px,-px,fire.y))*min(1.,.014/px);
    if (i>0) {
      there *= .55;
      col = mix(col,vec3(.017,.010,.011)+lamps.x*red*(.30-.20*back)*fire.z,there.x);
      col = mix(col,vec3(.018)+lamps.y*vec3(.30,.29,.27)*(1.-.6*back),there.y);
      continue;
    }
    float core = rise(0.,-.007,fire.x);
    vec3 lit = lamps.x*(red*(.62+.45*fire.z)+vec3(.30,.27,.19)*core*sq(fire.z));
    col = mix(col,vec3(.050,.017,.018)+lit,there.x);
    col = mix(col,vec3(.052,.054,.060)+lamps.y*vec3(1.,.985,.94)*1.12,there.y);
    // and the haze round them in the glass
    col += lamps.x*vec3(.24,.007,.005)*fire.z*exp(-max(0.,fire.x)/.013)+lamps.y*vec3(.23,.225,.21)*exp(-max(0.,fire.y)/.013);
  }
  // what it mirrors, and the light along its rolled upper edge
  col += min(bayAt(world,reflect(-view,lens),.8*roll),vec3(mix(3.,.7,roll)))*(fresnel*1.1+.012);
  col += vec3(.30,.31,.34)*roll*sq(max(0.,edge.y))*min(1.,.0025/px);
  return col;
}
// The foot of the rear window, where the lid's cut runs under it. (The glass itself is drawn below: glassTop.)
float windowEdge(float z, float y) { return 1.163-.075*z*z-y; }
float lidEdge(float z, float y, float x) {
  float side = .705+.069*rise(1.04,.74,y)-.045*rise(.68,.60,y);
  return smax(smax(y>1.10 ? z-.650 : z+max(0.,x-.36)-side,.606-y,.03),x-.625,.06);
}
// The bright strip along the foot of the side windows: slim beside the doors, a step up behind them and then a flat blade.
vec2 stripAt(float x) {
  float t = (x-2.375)/1.29;
  float low = mix(((.0108*t-.0056)*t-.0865)*t+1.0461,1.127-.0345*(x-.97),rise(1.55,1.30,x));
  return vec2(low,low+.0125+.0165*rise(1.435,1.285,x)-.0085*rise(1.285,.94,x));
}
float sideEdge(float x, float y) {
  float t = clamp((x-2.375)/1.29,-1.,1.);
  float head = (((((.1461*t-.0843)*t-.2265)*t+.0463)*t-.2922)*t-.0322)*t+1.4287;
  float foot = stripAt(x).y;
  return smax((y-head)*.93,foot-y,.006)+max(0.,abs(x-2.375)-1.285);
}
float pillars(float x, float y) {
  float main = abs(x-2.5475+.155*(y-1.))-.0755+.052*(y-1.);
  return min(main,min(abs(x-1.647)-.006,min(abs(x-3.539+.375*(y-.96)),abs(x-1.334+.5*(y-1.08)))-.006));
}
float cube(float v) { return v*v*v; }
// The doors, and where the bumpers meet the wings.
float doorEdge(float x, float y) {
  if (y>1.115 || y<.25) return 1e3;
  float front = x-3.727+9.1*cube(max(0.,y-.80))+.05*sq(max(0.,.60-y));
  float centre = x-2.606+.0283*(y-.25)+4.9*cube(max(0.,y-.85));
  float back = y>.715 ? x-1.520-.75*sq(max(0.,.93-y))-12.*cube(max(0.,y-.93)) : 1e3;
  float gap = min(abs(front),min(abs(centre),abs(back)));
  float tailCut = abs(x-.954-.688*(.95-y))*.824, noseCut = abs(y-.822+.42*(4.582-x))*.92;
  if (x<1.14 && y>.70 && y<1.04) gap = min(gap,tailCut);
  return x>4.40 && x<4.582 ? min(gap,noseCut) : gap;
}
float roofEdge(float x, float z) { return 1e3; }
float screenEdge(float x, float z) { return 1e3; }
float bumperEdge(float a, float y) { return y-.603+.262*rise(.97,1.53,a); }
float diffuserEdge(float a, float y) { return smax(abs(y-.428)-.056,a-.93-.5*(.484-y),.02); }
float ventLean(float a, float y) { return 0.; }
float ventEdge(float a, float y) { return 1e3; }
float reflectorEdge(float a, float y) { return smax(abs(a-.735)-.225,abs(y-.4705)-.0145,.006); }
// All the glass on top, from the bonnet to the boot, from above.
float glassTop(float x, float z) {
  float wide = x<1.45 ? .546+.066*(1.43-x) : x<3.09 ? .5795-.053*sq(x-2.35) : .560+.225*(x-3.09)+.05*sq(x-3.09);
  return smax(z-wide,max(.592+.075*z*z-x,x-3.854+.36*z*z+.10*sq(z*z)),.045);
}
const vec3 THIRD = vec3(1.380,.15,.0035);
const float GLASS = .955, LID = 1.30, FLAP = .076, SPOILER = 0., LAST_GLASS = -1.;
const vec3 HANDLES = vec3(0.,0.,9.), WIRES = vec3(0.,0.,1.);  // (its own handles, below; no wires)
float handleEdge(float x, float y) {
  vec2 h = x>2.3 ? vec2(x-2.805,y-.889) : vec2(x-1.761,y-.960);
  h = abs(vec2(h.x,h.y+.058*h.x))-vec2(.110,.0165)+.011;
  return length(max(h,0.))+min(max(h.x,h.y),0.)-.011;
}
// Round the nose, from its middle: b, as a is round the tail.
float noseLamp(float b, float y) {
  float t = clamp((b-.92)/.41,-1.02,1.);
  float head = (((-.0172*t+.0204)*t-.0047)*t+.0274)*t+.7953;
  float foot = (((((.0780*t-.0134)*t-.0397)*t+.0550)*t-.0046)*t+.0269)*t+.7273;
  return max(max(y-head,foot-y)*.95,max((.505+1.25*(.727-y)-b)*.62,b-1.324));
}
float grilleSide(float b, float y) { return smax((b-.507-.30*(y-.544))*.96,.4255+.087*b-y,.075); }
float grilleEdge(float b, float y) { return smax(grilleSide(b,y),max(y-.717,(b+y-1.207)*.707),.008); }
// The black band the grille and the lamps stand in, and what hangs from it to the ground between the wheels.
float maskEdge(float b, float y) {
  float upper = max(smax((b-.702-.36*(y-.464))*.94,.344+.11*(b-.44)-y,.11),y-min(.7235,max(.7235-.83*(b-.5),.672+.13*(b-.555))));
  return min(upper,max(y-.37,max((b-.44-1.51*(.344-y))*.55,b-.60)));
}`, parts: `
  if (mat==M_gloss && y<.75 && z>.7) {
    // the calipers and the hubs' caps: dark metal
    return vec3(.085,.088,.096)*(.35+.9*lit)+min(seen,vec3(1.6))*(fresnel*.6+.02);
  }`, folds: `
// (its light and its hollows are in the net: only two faint lines more, along the shoulder and over the doors' foot)
vec2 folds(float a, float z, float x, float y, vec2 hub, bool tail, float pillar, float soft) {
  vec2 s = vec2(0.);
  if (!tail) s += .13*vec2(.05,1.)*fold(y-.955+.05*(x-1.6),.05,.10,soft)*rise(1.0,1.35,x)*rise(4.1,3.5,x);
  return s*rise(.0,.03,lampEdge(a,y));
}`, trim: `
  if (!tail && !top) {
    // the handles, flush in the doors
    float pull = handleEdge(x,y);
    col = mix(col,paint*(.88+.20*rise(.88,.99,y)),rise(px,-px,pull));
    col *= 1.-.55*rise(.0024+px,0.,abs(pull))*min(1.,.004/px);
    vec2 blade = stripAt(x);
    float strip = max(max(blade.x-y,y-blade.y),max(.975-x,x-3.66));
    vec3 chrome = vec3(.42,.43,.45)*(.35+.65*lit)+vec3(.62)*min(seen,vec3(1.6));
    col *= 1.-.55*rise(.005+px,0.,abs(strip))*step(0.,strip)*min(1.,.006/px);
    col = mix(col,chrome,rise(px,-px,strip)*min(1.,.012/px+.35));
    // the black foot of the doors, ribbed, and a bright line under it
    float skirt = max(y-.371+.042*(x-2.25),max(1.975-x+(y-.246)*1.38,x-3.62+(y-.246)*1.87)*.6);
    col = mix(col,plastic*(.8+.35*lines(vec2(y/.0098,.5),vec2(.3,0.))),rise(px,-px,skirt));
    col = mix(col,plastic,rise(px,-px,y-.246)*step(.9,x)*step(x,4.7));
    if (x>1.8 && x<3.88) col = mix(col,chrome*.8,rise(.0045+px,.0045-px,abs(y-.2475))*min(1.,.0065/px));
  }
  if (tail && !top) {
    // the hollow in the boot's lid
    float hollow = smax(z-.285,abs(y-.800)-.075,.04);
    col *= 1.-.16*rise(.006,-.006,hollow)*rise(.72,.90,y)-.34*rise(.004+px,0.,abs(hollow))*min(1.,.005/px);
  }
  if (x>3.6 && z<.86) {
    // the bonnet's shut line
    float lid = smax(z-.793+.093*cube(max(0.,(4.5-x)/.81)),x-5.126+.09*z*z+.90*cube(z*z),.05);
    if (y>.70) col *= 1.-.80*rise(.0028+px,0.,abs(lid))*min(1.,.0045/px);
  }
  if (x>4.45) {
    float b = z+max(0.,5.05-x);
    vec3 white = vec3(.86,.93,1.);
    float mask = maskEdge(b,y);
    col *= 1.-.5*rise(.004+px,0.,abs(mask));
    vec3 gloss = black*(.8+.4*lit);
    col = mix(col,gloss,rise(px,-px,mask));
    if (mask<0.) {
      // the grille: a dark panel of bright lozenges that shrink on their way down, in a frame of light
      float side = grilleSide(b,y), panel = grilleEdge(b,y);
      vec2 cell = vec2(z/.0520,(.7105-y)/.0122);
      float row = floor(cell.y);
      vec2 q = abs(vec2(fract(cell.x+.5*mod(row,2.))-.5,fract(cell.y)-.5))*vec2(.0520,.0122);
      float size = mix(1.,.34,rise(.715,.44,y)), fine = min(1.,.016/px);
      float lozenge = q.x*.42+q.y*.91-.0066*size;
      vec3 mesh = vec3(.010,.011,.013)+vec3(.30,.31,.33)*(.25+.75*lit)*size*mix(.22,rise(px,-px,lozenge),fine)+.05*min(seen,vec3(1.));
      col = mix(col,mesh,rise(px,-px,panel));
      float frame = max(abs(side-.0118)-.0062,y-.664), burn = headlights.x;
      // the slats of light beside it, and the dark eye beyond them
      float slats = max(max(.026-side,b-.602-.49*(y-.572)),max(y-.664,.462-y));
      float bars = rise(.5+.5*px/.0135,.5-.5*px/.0135,abs(fract(y/.0135)-.5)*2.-.12);
      col = mix(col,vec3(.11,.115,.125)*(.4+.8*lit)+white*burn*.95,rise(px,-px,slats)*mix(.55,bars,min(1.,.008/px)));
      float eye = max(max((b-.757-.1*(y-.62))*1.,.678+.55*(y-.66)*step(.66,y)-.36*(.66-y)*step(y,.66)-b),max(.590-y,y-.688+.55*(b-.688)));
      col = mix(col,vec3(.018,.019,.022)+.06*min(seen,vec3(1.4)),rise(px,-px,eye));
      col = mix(col,vec3(.30,.31,.33)*(.4+.7*lit)+white*burn*1.15,rise(px,-px,frame)*min(1.,.011/px+.2));
      col += white*burn*.26*exp(-max(0.,frame)/.014);
      // the mouth under them: two slats across the dark, and the posts behind
      float mouth = max(max(y-.392+.55*max(0.,b-.27)*max(0.,b-.27)*2.,.214-y),(b-.355-1.575*(.374-y))*.53);
      vec3 inside = vec3(.006,.0065,.0075)+vec3(.02)*rise(.004+px,0.,abs(abs(z-.21)-.07)-.002);
      float slat = min(abs(y-.283),abs(y-.342))-.0045;
      inside = mix(inside,plastic*.9+.07*min(seen,vec3(1.2)),rise(px,-px,slat));
      col = mix(col,inside,rise(px,-px,mouth));
    }
    // the lamps: black glass, a blade of light along the foot, two hooks over it
    float lamp = noseLamp(b,y);
    if (lamp<.02) {
      float t = clamp((b-.92)/.41,-1.02,1.);
      float foot = (((((.0780*t-.0134)*t-.0397)*t+.0550)*t-.0046)*t+.0269)*t+.7273;
      float up = y-foot-.0045, tall = mix(.030,.0125,rise(.66,.92,b))*(1.-.45*rise(1.0,1.24,b));
      float blade = max(max(-up,up-tall),lamp+.004);
      vec2 h = vec2(b,y);
      float hook = min(length(h-vec2(clamp(b,.86,.985),.772+.20*(clamp(b,.86,.985)-.86)+.9*sq(max(0.,clamp(b,.86,.985)-.93)))),
        length(h-vec2(clamp(b,.70,.80),.7435+.10*(clamp(b,.70,.80)-.70)+1.6*sq(max(0.,clamp(b,.70,.80)-.755)))))-.0030;
      vec3 glass = vec3(.009,.010,.012)+.02*rise(-.015,0.,lamp);
      glass += white*headlights.x*.10*exp(-max(0.,blade)/.012);
      glass = mix(glass,vec3(.17,.18,.195)*(.45+.75*lit)+white*(headlights.x*.95+headlights.y*.55),rise(px,-px,blade));
      glass = mix(glass,vec3(.13,.138,.15)*(.45+.75*lit)+white*headlights.x*.9,rise(px,-px,hook)*min(1.,.006/px+.2));
      glass += min(seen,vec3(3.))*(fresnel*1.2+.012);
      col *= 1.-.6*rise(.004+px,0.,max(lamp,0.));
      col = mix(col,glass,rise(px,-px,lamp));
      col += white*(headlights.x*.10+headlights.y*.30)*exp(-max(0.,lamp)/.016)*rise(.02,.008,lamp);
    }
    // a slot for the air behind the corner, the black lip under it all and the bright line on its shoulder
    float slot = max(abs(b-1.1475+.185*(y-.272))-.0125,abs(y-.410)-.140);
    col = mix(col,vec3(.012,.013,.015),rise(px,-px,slot));
    float chin = .219+.034*rise(.60,.98,b);
    col = mix(col,plastic,rise(px,-px,y-mix(.200,chin-.004,rise(.58,.66,b))));
    vec3 line = vec3(.40,.41,.43)*(.35+.65*lit)+vec3(.55)*min(seen,vec3(1.5));
    col = mix(col,line,rise(.0045+px,.0045-px,abs(y-chin))*rise(.60,.68,b)*rise(4.62,4.70,x)*min(1.,.007/px));
  }`, windscreen: `
  // Glass from the bonnet to the boot, in one: the rear window, the roof and the windscreen, parted by a black joint.
  if (x>.50 && x<3.95 && y>.95) {
    float above = glassTop(x,z), whole = rise(px,-px,above);
    float joint = min(abs(x-1.4535+.07*z*z),abs(x-3.1085+.085*z*z))-.003;
    float clear = rise(-.020+px,-.026-px,above)*rise(.018-px,.024+px,joint);
    vec3 pane = vec3(.009,.010,.012)+vec3(.012,.0145,.018)*clear+min(seen,vec3(5.))*(fresnel*1.3+.02);
    pane *= 1.-.75*rise(px,-px,joint)*min(1.,.006/px);
    // the wipers, parked in the black under the windscreen
    float cowl = 3.854-.36*z*z-.10*z*z*z*z;
    float blade = min(max(abs(x-cowl+.050+.03*(across+.62))-.007,abs(across+.30)-.33),max(abs(x-cowl+.044+.03*(across-.10))-.007,abs(across-.36)-.30));
    pane = mix(pane,plastic*.55,rise(px,-px,blade)*min(1.,.012/px));
    col = mix(col,pane,whole);
    col *= 1.-.7*rise(.0035+px,0.,abs(above))*min(1.,.005/px);
    float well = max(max(cowl-x,x-cowl-.030),z-.70);
    col = mix(col,plastic*.35,rise(px,-px,well));
    if (tail && lamps.x>0.) {
      float bar = max(z-THIRD.y,abs(y-THIRD.x)-THIRD.z);
      col = mix(col,vec3(1.,.13,.09),lamps.x*rise(px,-px,bar)*min(1.,.012/px))+lamps.x*vec3(.34,.012,.008)*exp(-max(bar,0.)/.009);
    }
  }`, foot: `
  if (x<1.2 && y<.56) {
    // a bright line round the bumper's hollow
    vec3 bright = vec3(.40,.41,.43)*(.35+.65*lit)+vec3(.55)*min(seen,vec3(1.5));
    float rail = max(abs(smax((a-1.09)*.8,y-.4965,.115))-.0058,.392-y);
    col *= 1.-.5*rise(.005+px,0.,max(rail,0.));
    col = mix(col,bright,rise(px,-px,rail)*min(1.,.010/px));
  }` },
};

// The white lengths of each car's lamp as it backs: from and to, round the car (a) from the middle of its tail.
export const BACKING = { suv: [.47,.70], sedan: [.44,.68], hatchback: [.709,.755], mpv: [.654,.822], executive: [.560,.700] };
// A car's body and wheels (cars.js), in a shader of its own, made the first time that car is in the garage: the house's
// need not know of either. Its body is one skin; everything on it is drawn here.
export function carSurface(car) {
  const { rearAxle, frontAxle, wheelRadius, archRadius, plug } = cars[car];
  const { lines, folds, trim = "", guide, parts = "", coat = "", tint = "", sideEnd = "4.", shade = "1.43,1.50",
    hinge = "1.40", frontSeat, reverseSlot, spill = reverseSlot ? "*rise(.03,.005,lamp)" : "", foot = "", calm = "rise(2.,2.6,x)" } = drawn[car];
  // (the detail is the Sun's shadow's alone, and none falls in here: one shader does for every level)
  return `#version 300 es
#define DETAIL 0
${common}
${atmosphere}
${materialNames}
in vec3 world, N, base, own;  // own: where this is on the car as it stands parked: its lines are drawn there
in vec2 uv;
flat in int mat;
uniform vec3 colours[${names.length}];
uniform float pass, evBox;
uniform float lacquer; // 0 metallic, 1 satin, 2 solid
uniform vec3 ride;     // its way out of the garage (shaders.js, moveCar)
uniform vec2 lamps;    // its brake and reverse lamps, 0 to 1
uniform vec2 headlights; // its running lights and dipped beams
const vec2 BACKING = vec2(${BACKING[car].map(v => v.toFixed(3))});

${gridLines}
// The sky the doorway lets in: the picture's own (shaders.js, sky) without its clouds, its Sun and its Moon, which a
// curved panel would only smear, and which cost most of the time it takes to make this shader.
vec3 openSky(float up) {
  vec3 col = mix(skyLow(),skyHigh(),smoothstep(.1,.9,up))+dusk*vec3(.21,.087,.076)+duskGlow*vec3(.73,.318,.069)*.5*(1.-up);
  return col*(1.-downpour())+.106*snow;
}
// The garage as the car's lacquer and glass mirror it: where a ray from here meets the bay's walls, its floor, its
// ceiling with two light strips along it, or the open doorway with the sky and the drive outside. Every edge is soft,
// so nothing in it steps or shimmers on a curved panel; haze blurs it all, as a satin lacquer does.
vec3 inBay(vec3 p, vec3 r, float haze) {
  p.x = max(p.x,.01);
  const vec3 lo = vec3(0.,0.,${bayWallZ.toFixed(3)}), hi = vec3(6.82,2.37,${(2*garageBay.centre-bayWallZ).toFixed(3)});
  r += vec3(1e-5)*(step(0.,r)*2.-1.);
  vec3 way = max((lo-p)/r,(hi-p)/r);
  vec3 q = p+r*min(way.x,min(way.y,way.z));
  vec3 lining = colours[M_lining];
  vec3 col = lining*(.2+.62*smoothstep(0.,2.3,q.y));
  col = mix(colours[M_slab]*.24,col,smoothstep(0.,.3+.6*haze,q.y));
  float above = smoothstep(2.02-.9*haze,2.36,q.y);
  vec2 off = abs(vec2(q.z)-vec2(-1.72,-4.05)), strips = .8*smoothstep(vec2(.46+.7*haze),vec2(.06-.06*haze),off)+(1.7-.9*haze)*smoothstep(vec2(.19+.6*haze),vec2(.01),off);
  float lamps = above*(strips.x+strips.y)*smoothstep(.3,.9,q.x)*(1.-smoothstep(5.8,6.5,q.x));
  col = mix(col,lining*.8,above)+vec3(1.,.985,.95)*(3.6-2.7*haze)*lamps;
  float open = (1.-smoothstep(.02,.3+1.6*haze,q.x))*smoothstep(2.35,2.1-1.1*haze,q.y)*smoothstep(2.6,1.5-1.2*haze,abs(q.z-(${garageBay.centre})));
  if (open>0.) {
    vec3 drive = mix(vec3(.1,.102,.112),vec3(.9,.913,.933),light)*(.55+.45*max(day,light));
    col = mix(col,mix(drive,1.25*openSky(abs(r.y)),smoothstep(-.12-.4*haze,.1+.4*haze,r.y)),open);
  }
  return col;
}

// And out on the drive: the sky, the ground, and the garage's own wall with the bay open in it. (inBay is written out
// here once: every copy of it takes a browser a good while longer to build this shader.)
float outdoors(float x) { return smoothstep(.28,-.6,x); }
vec3 bayAt(vec3 p, vec3 r, float haze) {
  float away = outdoors(p.x);
  vec3 q = p-r*(min(p.x,0.)/max(r.x,.001)), bay = inBay(q,r,haze);  // q: where it goes in through the doorway
  if (away<=0.) return bay;
  vec3 ground = mix(vec3(.085,.087,.096),vec3(.84,.853,.873),light);
  vec3 col = mix(ground,1.1*openSky(abs(r.y)),smoothstep(-.05-.4*haze,.07+.4*haze,r.y));
  float soft = .03+.8*haze, across = abs(q.z-(${garageBay.centre})), ahead = step(.001,r.x);
  float wall = smoothstep(soft,-soft,q.y-4.24+.594*across)*smoothstep(-soft,soft,q.y)*smoothstep(soft,-soft,across-3.02);
  float door = smoothstep(soft,-soft,max(across-${(garageBay.width/2).toFixed(3)},q.y-${garageBay.height}));
  col = mix(col,colours[M_wall]*mix(.62,.9,day),wall*ahead);
  return mix(bay,mix(col,.8*bay,door*ahead),away);
}
// (behind glass, or in small pieces, the bay will do, on the drive too)
vec3 bayAt(vec3 p, vec3 r) { return inBay(vec3(max(p.x,0.),p.yz),r,0.); }

float smax(float a, float b, float r) { return max(a,b)+max(r-abs(a-b),0.)*max(r-abs(a-b),0.)*.25/r; }
float roundTail(vec3 p) { return abs(p.z-(${carZ}))+max(0.,p.x-.36); }
float rise(float a, float b, float x) { return smoothstep(a,b,x); }
// The saloon's and the SUV's front lamps: a slim bar from wing to wing that opens into a lens at either end. at: how far
// round the nose from its middle, and how high against the bar.
void frontLight(inout vec3 col, vec2 at, float px) {
  float lens = smax(abs(at.x-.90)-.215,abs(at.y)-.027-.012*smoothstep(.7,1.1,at.x),.022);
  float lamp = min(lens,smax(at.x-.80,abs(at.y)-.0075,.006));
  vec3 white = vec3(.82,.936,1.);
  float eye = length(vec2(max(0.,abs(at.x-.86)-.10),at.y));
  vec3 lit = vec3(.045,.055,.07)+white*(.14+.86*headlights.x)*smoothstep(.013,.006,abs(lens+.011)+.6*step(0.,lens))
    +white*headlights.y*1.5*exp(-sq(eye/.013));
  if (lens>0.) lit = white*(.20+.85*headlights.x);
  col = mix(col,vec3(.010),smoothstep(px,-px,lamp-.007));
  col = mix(col,lit,smoothstep(px,-px,lamp));
  col += white*(.22*headlights.x+.34*headlights.y)*exp(-max(0.,lamp)/.016)*smoothstep(.06,.02,lamp);
}
${lines}

// How far the skin stands proud, metres: the shut lines' grooves, the steps round the lamps, the bumper and the outlets.
// soft: the width a step takes, no less than a pixel.
float relief(float a, float z, float x, float y, bool tail, float soft) {
  float h = 0.;
  #define STEP(edge) rise(-soft,soft,edge)
  if (x<1.25) h = .010*STEP(lampEdge(a,y))+.005*STEP(bumperEdge(a,y))+.012*STEP(ventEdge(a,y))+.007*STEP(reflectorEdge(a,y))-.034;
  if (!tail) return h+.007*STEP(sideEdge(x,y));
  return h-.0030*exp(-sq(lidEdge(z,y,x)/soft))*STEP(windowEdge(z,y)-soft)*STEP(lampEdge(a,y)-soft)*rise(LID,LID-.03,y);
}

// A fold in a panel: a crisp ridge along d = 0 that dies away over up metres above it and down metres below. How
// steeply the panel then climbs with d; soft: a pixel, or the edge's own rounding.
float fold(float d, float up, float down, float soft) {
  return -clamp(d/soft,-1.,1.)*exp(-abs(d)/(d>0. ? up : down));
}
// How fast rise climbs.
float rate(float a, float b, float x) { float t = clamp((x-a)/(b-a),0.,1.); return 6.*t*(1.-t)/(b-a); }
${folds}
// Turned metal: the lathe's fine rings round the axle spread a highlight across them, so it burns in two opposite fans
// that swing as the eye moves.
vec3 turned(vec3 n, vec3 view, vec2 spoke, vec3 metal, float lit) {
  vec3 ring = normalize(vec3(-spoke.y,spoke.x,0.)+vec3(0.,0.,1e-4));
  float fans = 0.;
  const vec3 lampA = vec3(-.35,.86,.36), lampB = vec3(.55,.72,-.42);
  float a = dot(ring,normalize(view+lampA)), b = dot(ring,normalize(view+lampB));
  fans = pow(max(0.,1.-a*a),11.)+.7*pow(max(0.,1.-b*b),16.);
  vec3 r = reflect(-view,n);
  r = normalize(r-ring*dot(r,ring)*.15);
  // the rings themselves, where they are wide enough to see
  metal *= 1.-.16*lines(vec2(length(spoke)/.0042,.5),vec2(.2,0.));
  return metal*(.60*lit+.80*fans+.85*min(bayAt(world,r,0.),vec3(1.25)));
}

#ifndef DARK_GLASS
vec3 seatHide(vec2 p, float lit) {
  // a headrest over a seat back, stitched down the middle
  p.y += SEATS.z;
  vec2 h = abs(vec2(p.x,p.y-1.42))-vec2(.125,.075)+.05, s = abs(vec2(p.x,p.y-1.09))-vec2(.235,.225)+.08;
  float head = length(max(h,0.))+min(max(h.x,h.y),0.)-.05, back = length(max(s,0.))+min(max(s.x,s.y),0.)-.08;
  return vec3(min(head,back),lit*(.7+.6*rise(1.12,1.48,p.y)),head);
}
// The cabin seen through the glass: where the ray meets the seats, front and rear, then the far windows, the lining, the
// parcel shelf.
vec3 cabinAt(vec3 p, vec3 r, float px) {
  p = own-vec3(0.,0.,${carZ});
  r += vec3(1e-5)*(step(0.,r)*2.-1.);
  const vec3 lo = CABIN_LOW, hi = CABIN_HIGH;
  vec3 way = max((lo-p)/r,(hi-p)/r);
  float t = min(way.x,min(way.y,way.z));
  vec3 q = p+r*t, col = vec3(.060,.061,.066);
  vec3 outside = bayAt(world+r*t,r);
  if (way.y<=t && r.y<0.) col = vec3(.095,.096,.10)*(.6+.5*rise(1.6,.8,q.x));
  else if (way.y<=t) col = vec3(.05,.05,.054);
  else if (way.z<=t) {
    float pane = max(abs(q.y+SEATS.z-1.36)-.140,min(abs(q.x-1.72)-.04,min(abs(q.x-2.62)-.04,1.)));
    pane = max(pane,-min(abs(q.x-1.72)-.04,abs(q.x-2.62)-.045));
    col = mix(col*1.2,outside*.75,rise(px,-px,pane)*rise(1.3,1.5,q.x));
  } else col = mix(col,outside*.8,rise(1.14,1.20,q.y+SEATS.z));
  for (int i=${frontSeat ? 2 : 1}; i>=0; i--) {
    float s = ((i==0 ? SEATS.x : ${frontSeat ? `i==2 ? ${frontSeat} : ` : ""}SEATS.y)-p.x)/r.x;
    if (s<=0. || s>t) continue;
    vec3 w = p+r*s;
    vec3 seat = seatHide(vec2(abs(w.z)-.36,w.y),1.);
    vec3 hide = vec3(.36,.185,.105)*seat.y*(1.-.55*exp(-sq((seat.x+.004)/.012)));
    col = mix(col,hide,rise(px,-px,seat.x));
  }
  return col;
}
#endif
#ifndef OWN_LAMP

// The tail lamp's glass and what stands behind it. at: how far round the car and how high; lamp: the way to its edge
// (lampEdge); n, round, rising: the skin here, its way out, round and up.
vec3 lampGlass(vec2 at, float lamp, vec3 n, vec3 round, vec3 rising, vec3 view, float px) {
  const float back = .070;  // the housing's depth, metres
  const float size = LAMP.y/.0525;
  float wide = opened(at.x), tall = mix(LAMP.x,LAMP.y,wide), mid = lampMiddle(at.x);
  // the lens: full over its middle, its edges rolled well back
  const float e = .002;
  vec2 edge = vec2(lampEdge(at.x+e,at.y)-lampEdge(at.x-e,at.y),lampEdge(at.x,at.y+e)-lampEdge(at.x,at.y-e))/(2.*e);
  float roll = sq(clamp(1.+lamp/mix(.009,.013,wide),0.,1.)), bulge = clamp((at.y-mid)/tall,-1.,1.);
  vec3 lens = normalize(n+(round*edge.x+rising*edge.y)*1.5*roll+rising*.34*bulge);
  float facing = clamp(dot(lens,view),0.,1.), fresnel = .05+.95*pow(1.-facing,5.);
  // the ray on through it, for each metre further in: how far it slips round the car and up
  vec3 into = refract(-view,lens,1./1.42);
  vec2 slip = vec2(dot(into,round),dot(into,rising))/max(.35,-dot(into,n));

  // the housing's back: rows of small polished mirrors, each hollow, that catch what light there is
  vec2 deep = at+slip*back;
  float outside = lampEdge(deep.x,deep.y);
  vec2 cell = vec2(deep.x/.046,(deep.y-mid)/(size*mix(.017,.034,wide))+.5), f = fract(cell)-.5;
  vec3 hollow = normalize(n*.80-round*f.x*1.25-rising*f.y*1.25);
  vec3 caught = min(bayAt(world,reflect(into,hollow)),vec3(2.6));
  float seam = max(abs(f.x),abs(f.y));
  vec3 inner = (vec3(.030,.031,.034)+vec3(.50,.51,.54)*caught*(.35+.65*rise(.62,.1,length(f))))*mix(.7,1.,wide);
  inner = mix(inner,vec3(.010),rise(.40,.47,seam));
  // the middle row behind a ruby film, dark with nothing lit: a band from one corner to the other
  inner *= mix(vec3(1.),vec3(.62,.10,.11),step(fract(floor(cell.y)*.5),.25));
  // its walls and floor, lighter towards the glass
  if (outside>-.001) {
    float reach = clamp(-lamp/max(outside-lamp,1e-4),0.,1.);
    inner = mix(vec3(.105,.108,.118),vec3(.014),rise(0.,.9,reach))*(slip.y<0. && deep.y<mid ? 1.35 : .8);
  }
  // two shelves standing out from the back, parting as the lamp opens: the top of each shows, and its bright front edge
  for (int i=0; i<2; i++) {
    float level = mid+(i==0 ? .0175 : -.0165)*size*rise(.40,.72,at.x), reach = (level-at.y)/min(slip.y,-.02);
    float width = max(.0011,.7*px), front = .034;
    float inLamp = rise(.50,.72,at.x)*rise(LAMP.z-.05,LAMP.z-.07,at.x+slip.x*front-1.2*(at.y-mid));
    if (reach>front && reach<back) {
      float ribs = .5+.5*sin((at.x+slip.x*reach)*700.);
      inner = mix(inner,vec3(.085,.088,.096)*(.45+.9*rise(back,front,reach))*(.85+.15*ribs),inLamp*rise(-px,px,-lamp-.002));
    }
    float lipAt = at.y+slip.y*front-level;
    inner = mix(inner,vec3(.36,.37,.40),rise(width+px,width-px,abs(lipAt))*inLamp*min(1.,.0022/px));
  }

  // the light guide, unlit: one frosted rod across the boot that parts in two as the lamp opens, runs along it above and
  // below and closes at its end; and its shadow on what lies behind
  float line = 1e3, up = 0., thick = .0050;
  for (int i=0; i<2; i++) {
    vec2 g = at+slip*(i==0 ? .052 : .022);
    float off = g.y-lampMiddle(g.x)+(i==0 ? .007 : 0.);
    ${guide ?? `float ring = smax(abs(off)-.0345*size*rise(.33,.74,g.x),(g.x-LAMP.z+.059-1.2*off)*.64,.012);
    line = abs(ring);
    up = sign(ring)*sign(off);`}
    if (i==0) inner *= 1.-.6*rise(.012,.002,line);
  }
  float across = clamp(line/thick,0.,1.);
  up *= across;
  float bulk = sqrt(max(0.,1.-across*across));
  vec3 frosted = vec3(.60,.62,.66)*(.20+.50*bulk+.42*max(0.,up))+.35*exp(-sq((up-.45)/.22));
  inner = mix(inner,frosted*(.85+.15*light),rise(thick+px,thick-px,line)*min(1.,.0075/px));

  // the glass itself: smoked, thicker to look through at its rim, the rim's inner edge a bright line set back in it
  vec3 col = inner*FILM*mix(vec3(.80,.80,.83),vec3(.20,.19,.20),roll);
  // The brake guide floods the housing with red. Keep the reversing light white.
  if (lamps.x+lamps.y>0.) {
    float white = lamps.y*${reverseSlot ? "reverseLight(at+slip*.012,px)" :
      "rise(BACKING.x-.004-px,BACKING.x+.004+px,at.x)*rise(BACKING.y+.004+px,BACKING.y-.004-px,at.x)"};
    float rod = rise(thick+px,thick-px,line), flood = exp(-line/.016);
    vec3 red = vec3(.86,.012,.010)*(.42+.62*flood)+rod*vec3(.55,.30,.20);
    vec3 clear = vec3(1.,.97,.90)*(${reverseSlot ? "1.16" : ".50+.75*flood"});
    col = mix(col*(1.-.6*lamps.x),vec3(0.),white)+(lamps.x*(1.-white)*red+white*clear)*(1.-.62*roll);
  }
  vec2 sunk = at+slip*.009;
  float inset = abs(lampEdge(sunk.x,sunk.y)+.0085);
  col += vec3(.17,.175,.19)*rise(.0010+px,0.,inset)*min(1.,.0026/px)*(.5+.5*edge.y);
  // what it mirrors: the garage, sharp, and a long soft pane of light over its upper half
  float fine = min(1.,.0016/px);
  col += min(bayAt(world,reflect(-view,lens)),vec3(mix(5.,mix(.8,5.,fine),roll)))*(fresnel*1.35+.02);
  float pane = clamp(.95-1.5*view.y,.05,.80);
  float sheenAt = rise(pane-.34,pane-.27,bulge)*rise(pane+.22,pane+.12,bulge)*(1.-roll);
  col += vec3(.155,.165,.185)*sheenAt*(.35+.65*rise(.2,.8,dot(n,vec3(-1.,0.,0.))))*(.55+.45*day);
  // its rolled edge catches the light along the top
  col += vec3(.55,.57,.62)*roll*sq(max(0.,edge.y))*(.25+.75*max(0.,lens.y))*mix(.3,.55,fine);
  return col;
}
#endif

vec3 crossover(vec3 n, vec3 view) {
  float x = own.x, y = own.y, across = own.z-(${carZ}), z = abs(across), a = roundTail(own);
  bool skin = mat==M_pearl, plain = uv.x>15., tail = uv.y<1.5 && x<2.6, top = uv.x>10.01 && !plain;
  float px = max(.0006,.5*(fwidth(own.x)+fwidth(own.y)+fwidth(own.z)));  // about a pixel, metres
  float axle = abs(x-${rearAxle})<abs(x-${frontAxle.toFixed(3)}) ? ${rearAxle.toFixed(3)} : ${frontAxle.toFixed(3)};
  vec2 hub = vec2(x-axle,y-${wheelRadius}), spoke = hub*${(wheelSize/wheelRadius).toFixed(4)};  // spoke: as the wheel was drawn (cars.js)
  vec2 rolled = vec2(world.x-ride.x-axle,world.y-${wheelRadius})*${(wheelSize/wheelRadius).toFixed(4)};  // and as it stands now, turned
  // round the car and up it, on the skin
  vec3 round = normalize(cross(vec3(0.,1.,0.),n)+vec3(1e-6,0.,0.));
  round *= dot(round,vec3(1.,0.,sign(across)))<0. ? -1. : 1.;
  vec3 rising = cross(n,round);
  rising *= rising.y<0. ? -1. : 1.;
  vec3 bare = n;
  float steep = 0.;  // how sharply a groove or a step turns the skin here
  if (skin && !plain) {
    if (y<${(wheelRadius+archRadius+.08).toFixed(3)} && length(vec2(hub.x,max(hub.y,0.)))<${archRadius.toFixed(3)} && z>.6) discard;
    // the skin's steps and grooves, as they catch the light
    float soft = max(.0035,px*1.5), e = max(.0015,px*.6);
    float here = relief(a,z,x,y,tail,soft);
    vec2 slope = vec2(relief(a+e,z+e*abs(round.z),x+e*max(0.,round.x),y,tail,soft)-here,
      relief(a,z+e*rising.z*sign(across),x+e*rising.x,y+e*max(.2,rising.y),tail,soft)-here)/e;
    slope *= min(1.,.0035/soft*1.4);
    steep = length(slope);
    slope *= .75/max(.75,steep);
    // and the folds pressed into the panels
    slope += folds(a,z,x,y,hub,tail,uv.y-2.,max(.0025,px));
    n = normalize(n-round*slope.x-rising*slope.y);
  }
  vec3 r = reflect(-view,n);
  float facing = clamp(dot(n,view),0.,1.), fresnel = .045+.955*pow(1.-facing,5.);
  // The front, seen only as the car drives, is drawn from fewer faces (cars.js): its bonnet mirrors softly.
  float bonnet = rise(3.55,3.95,x);
  fresnel *= 1.-.65*bonnet;
  // (a groove's lips, and there a crest, are far narrower than a pixel: what they mirror is kept from glittering)
  vec3 seen = mix(bayAt(world,r,.8*bonnet),vec3(.35),max(rise(.12,.5,steep),rise(.10,.45,length(fwidth(r)))*${calm}));
  // The light on it: the strips above, the doorway behind, and what the walls and the floor hand back.
  float under = rise(.10,.75,world.y);
  vec3 lit = vec3(.30+.2*under)+vec3(.46,.457,.448)*max(0.,n.y)-.30*max(0.,-n.y)+vec3(.21,.22,.235)*(.45+.55*day)*max(0.,-n.x)
    +.1*max(0.,abs(n.z)-.2);
  // Out on the drive: the sky's light, as on the house (surfaces.js), and the Sun's.
  float away = outdoors(world.x), beam = 0.;
  if (away>0.) {
    beam = away*daylightAt(world+.02*n);
    vec3 skyTint = nightLight(mix(mix(vec3(.60,.68,.86),vec3(.94,1.,1.09),light),vec3(1.+.09*light),day));
    float fill = (.83+.246*n.y-.409*n.x-.179*n.z)*mix(.55,1.,rise(-.1,.6,world.y));
    lit = mix(lit,.60*mix(.72,1.,max(day,light))*fill*skyTint,away)+beam*max(0.,dot(n,source))*mix(vec3(.79,.347,.12),vec3(.56,.517,.44),day);
  }

  // The wheels.${parts}
  if (mat==M_rubber) {
    // tyre: its wall's fine ribs, a lighter raised ring; the wells are bare black
    float wall = step(.27,uv.x)*step(uv.x,.391)*step(.9,uv.y), rib = lines(vec2(atan(spoke.y,spoke.x)*36.,.5),vec2(.12,0.));
    float ringed = exp(-sq((uv.x-.362)/.0022))+exp(-sq((uv.x-.298)/.002));
    vec3 col = vec3(.026,.027,.029)*lit*(1.4+wall*(.9+.5*ringed+.35*rib*step(.363,uv.x)));
    return col+min(seen,vec3(1.2))*(.018+.10*pow(1.-facing,3.))*(.4+.6*under);
  }
  // the brake disc, drilled
  bool disc = mat==M_skid && uv.x>=.09 && uv.x<=.187 && uv.y>=.79 && uv.y<=.83 && length(spoke)<=.187;
  if (mat==M_alloy || disc) {
    vec2 cell = vec2(atan(spoke.y,spoke.x)*30./6.2832+uv.x*22.,(uv.x-.105)/.0226);
    vec2 d = (fract(cell)-.5)*vec2(uv.x*6.2832/30.,.0226);
    float hole = rise(.0045+px,.0045-px,length(d))*step(.106,uv.x)*step(uv.x,.173);
    return turned(n,view,rolled,disc ? vec3(.42,.43,.45) : colours[M_alloy],disc ? lit.g : lit.g*1.1)*(disc ? (1.-.8*hole)*.62 : 1.);
  }
  if (mat==M_graphite) {
    // the wheel's painted pockets: dark lacquer
    float deep = rise(.80,.935,uv.y);
    return vec3(.050,.053,.060)*lit*(.45+.8*deep)+min(seen,vec3(2.5))*(fresnel+.01)*(.15+.6*deep);
  }
  vec3 plastic = colours[M_cladding]*lit*1.15+.03*min(seen,vec3(1.5))+.05*pow(1.-facing,3.);
  if (mat==M_skid) {
    if (z<.7) return plastic*1.5+.05*min(seen,vec3(1.));  // the diffuser's fins: a dark satin edge
    return colours[M_skid]*(.30+.55*lit+.45*min(seen,vec3(1.2)));
  }
  if (mat==M_gloss) {
    if (length(spoke)<.22 && length(spoke)>.05 && z>.7) {
      // the caliper, in red
      return vec3(.42,.028,.024)*(.35+.9*lit)+min(seen,vec3(2.))*(fresnel+.02);
    }
    return colours[M_gloss]*lit+min(seen,vec3(4.))*fresnel;
  }
  if (mat==M_cladding) return plastic;

  // Metallic paint under lacquer: flakes that brighten towards the light and fall away quickly from it, so every curve
  // shows; then the bay's own reflection on top.
  vec3 pigment = colours[M_pearl];
  vec3 flake = normalize(view+vec3(-.25,1.5,.35));
  float sheen = pow(max(0.,dot(n,flake)),7.)*(1.-.6*away);
  float turnedAway = pow(facing,1.4);
  // (and a second gloss, from the light of the doorway behind the car)
  sheen += .75*pow(max(0.,dot(n,normalize(view+vec3(-1.,.62,.12)))),14.);
  vec3 paint = pigment*lit*(.34+.62*turnedAway)+pigment*(.42*sheen)+pigment*.12*min(seen,vec3(2.))+min(seen,vec3(4.))*fresnel;
  if (lacquer>1.5) {
    // solid: no flakes, one full even colour whichever way it is turned, under the same clear lacquer
    paint = pigment*lit*(.98+.06*turnedAway)+pigment*.05*min(seen,vec3(2.))+min(seen,vec3(4.))*fresnel;
  } else if (lacquer>.5) {
    // under a satin lacquer the same light comes back hazy: broad, soft and without a mirror's edge
    vec3 soft = mix(bayAt(world,r,1.),vec3(.35),rise(.12,.5,steep));
    float glow = pow(max(0.,dot(n,flake)),3.);
    paint = pigment*lit*(.40+.40*turnedAway)+pigment*(.30*glow+.50*soft)+soft*(.012+.30*fresnel);
  }
  paint += beam*vec3(1.,.95,.86)*(lacquer>.5 && lacquer<1.5 ? .22*pow(max(0.,dot(r,source)),9.) : 1.6*pow(max(0.,dot(r,source)),420.)+.10*pow(max(0.,dot(r,source)),24.));
${coat}
  if (plain) return paint;
  vec3 black = colours[M_gloss]*lit+min(seen,vec3(4.))*fresnel;
  // shade gathered under the spoiler, round the arches, low down
  paint *= 1.-.30*exp(-max(0.,length(vec2(hub.x,max(hub.y,-.1)))-${(archRadius+.03).toFixed(3)})*20.)*step(y,1.);
  vec3 col = paint, satin = colours[M_skid]*(.25+.55*lit+.5*min(seen,vec3(1.2)));

  // Rear window, on the tail; side windows along the flank.
  float rear = windowEdge(z,y), side = sideEdge(x,y);
  float edge = tail ? rear : side;
  float inside = rise(px,-px,edge)*(tail ? step(uv.x,LAST_GLASS) : 1.);
  if (y>GLASS && !top && inside>0. && x<${sideEnd}) {
    vec3 into = refract(-view,n,1./1.25);
    float frit = rise(-.050+px,-.050-px,edge);
    if (!tail) frit = rise(-.018+px,-.018-px,edge)*rise(-px,px,pillars(x,y));
#ifdef DARK_GLASS
    vec3 pane = DARK_GLASS;
#else
    vec3 room = cabinAt(world,into,.012+px);
    vec3 pane = room*vec3(.78,.84,.86);${tint}
#endif
    if (tail) {
      float wires = lines(vec2((y-WIRES.x)/WIRES.z,.5),vec2(.035,0.));
      pane += .02*wires*rise(WIRES.x+.005,WIRES.x+.02,y)*rise(WIRES.y,WIRES.y-.02,y)*rise(.56,.54,z);
      pane *= 1.-.6*rise(-.10,-.05,edge);
      pane *= 1.-SPOILER*.55*rise(${shade},y);  // the spoiler's shade
    }
    vec3 glazed = mix(vec3(.006,.007,.008),pane,frit)+min(seen,vec3(5.))*(fresnel*1.35+.02);
    col = mix(col,glazed,inside);
  }
  if (tail && !top && y>GLASS-.01 && uv.x<LAST_GLASS) col *= 1.-.8*rise(.004+px,0.,abs(rear-.002))*min(1.,.006/px);
#ifndef DARK_GLASS
  if (!tail && y>GLASS-.02) col = mix(col,satin,rise(px,-px,abs(edge-.006)-.006));
#endif

${trim}
  // The brake lamp high in the window: a slim bar, seen only as it burns.
  if (tail && !top && lamps.x>0.) {
    vec2 q = vec2(max(z-THIRD.y,0.),y-THIRD.x);
    float bar = length(q)-THIRD.z;
    col = mix(col,vec3(1.,.13,.09),lamps.x*rise(px,-px,bar)*min(1.,THIRD.z*2./px))+lamps.x*vec3(.34,.012,.008)*exp(-max(bar,0.)/.022);
  }

  // the spoiler's underside
  if (SPOILER>0. && tail && !top) col = mix(col,plastic*.6,rise(7.98,8.04,uv.x)*rise(9.02,8.96,uv.x)*rise(.93,.80,uv.y));

  // The roof: a dark glass panel in a painted frame.
  if (top) {
    float panel = roofEdge(x,z), whole = rise(px,-px,panel);
    vec3 pane = vec3(.012,.013,.016)+min(seen,vec3(5.))*(fresnel*1.3+.02);
    col = mix(col,pane,whole);
    col *= 1.-.7*rise(.004+px,0.,abs(panel))*min(1.,.005/px);
    float screen = screenEdge(x,z);
    col = mix(col,pane,rise(px,-px,screen));
    col *= 1.-SPOILER*.7*rise(.003+px,0.,abs(x-${hinge}-.10*z*z))*min(1.,.004/px);  // the lid's hinge line
  }

${drawn[car].windscreen ?? ""}
  // The bumper's black half, its satin edge, the diffuser and the corner outlets.
  if (y<.72) {
    float bumper = bumperEdge(a,y), dark = rise(px,-px,bumper)*step(x,1.2);
    vec3 trim = plastic*(1.-.35*rise(.02,0.,-bumper));
    float slot = reflectorEdge(a,y);
    vec3 lens = vec3(.30,.018,.022)*(.5+.9*lit)*(.75+.5*lines(vec2(a*110.,y*110.),vec2(.12)))+min(seen,vec3(2.))*(fresnel+.02);
    trim = mix(trim,trim*.35,rise(px,-px,slot-.010));
    trim = mix(trim,lens,rise(px,-px,slot));
    float diffuser = diffuserEdge(a,y);
    trim = mix(trim,trim*.62,rise(px,-px,diffuser));
    trim = mix(trim,plastic*1.5+.05*min(seen,vec3(1.)),rise(px,-px,abs(diffuser)-.006)*rise(.82,.78,a));
    col = mix(col,trim,dark);
    col = mix(col,black,rise(px,-px,abs(bumper-.004)-.004)*step(x,1.2));
    float vent = ventEdge(a,y);
    if (vent<.03 && x<1.1) {
      // black slats, set back
      vec3 into = -view, slip = into/max(.35,dot(-into,n))*.045+n*.045;
      float yy = y+slip.y, aa = a+slip.z*sign(across)+slip.x, back = ventEdge(aa,yy);
      float slats = rise(.30,.55,abs(fract((yy-.12*aa)/.036)-.5)*2.);
      vec3 depth = vec3(.010,.011,.012)+plastic*.75*slats*rise(px,-.012,back);
      col = mix(col,depth,rise(px,-px,vent));
      col = mix(col,satin*.5,rise(px,-px,abs(vent-.006)-.005)*rise(-.02,.03,ventLean(a,y)));
    }
  }
${foot}

  // The tail lamp, switched off: a thick, rounded lens of smoked glass over a deep dark housing.
  float lamp = lampEdge(a,y);
  if (lamp<.03 && x<1.25) {
    col *= 1.-.5*exp(-max(lamp,0.)/.007);  // it sits in a groove
    if (lamps.x+lamps.y>0.) {
      // lit, it shines on the paint round it
      float white = lamps.y*rise(BACKING.x-.05,BACKING.x+.02,a)*rise(BACKING.y+.05,BACKING.y-.02,a);
      float spill = exp(-max(lamp,0.)/.02)${spill};
      col += (lamps.x*(1.-white)*vec3(.42,.010,.008)+white*vec3(.30,.29,.27))*spill;
    }
    vec3 glass = lampGlass(vec2(a,y),lamp,bare,round,rising,view,px);
    col = mix(col,vec3(.006),rise(px,-px,lamp-.0045));
    col = mix(col,glass,rise(px,-px,lamp));
  }

  // Shut lines: the boot's lid, the rear doors, the front doors, the sill; the handles, flush; the charging flap.
  float gap = 1e3;
  if (tail) gap = lamp>.004 && rear>0. && y<LID ? abs(lidEdge(z,y,x)) : 1e3;
  else gap = doorEdge(x,y);
  col *= 1.-.82*rise(.0028+px,0.,gap)*min(1.,.0045/px);
  if (!tail && x>1.) {
    float handle = length(vec2(max(abs(abs(x-HANDLES.x)-HANDLES.y)-.085,0.),y-HANDLES.z))-.014;
    col = mix(col,col*.55,rise(.003+px,0.,abs(handle)));
    if (across<0.) {
      vec2 q = abs(vec2(x-${plug[0]},world.y-${plug[1]}))-FLAP+.02;
      float flap = length(max(q,0.))+min(max(q.x,q.y),0.)-.02;
      col = mix(col,mix(black,plastic,.5),rise(px,-px,flap)*step(.5,evBox));
    }
  }
  return col;
}

void main() {
  vec3 col = crossover(normalize(N),eye*vec3(1.,pass,1.));
  col = mix(col,vec3(.38,.414,.49)+light*.32,fog*(.12+.28*smoothstep(0.,6.,-world.z)));
  pixel = vec4(col+grain()*.012,1.);
}`;
}
