import { packBody, packGlass } from "../pack-colours.js";
// Metres, +Y up. The origin is the foot of the garage's near corner.
// Colours are sRGB under the overcast sky. Both finishes share the same mesh.
export const finishes = {
  wall:     [0x18191c, 0xdedfe3],
  reveal:   [0x1e1f22, 0xa5a7ae],
  roof:     [0x393a3d, 0x828590],
  edge:     [0x292a2d, 0x54575d],
  recess:   [0x0d0e11, 0x393c43],
  shutter:  [0x363840, 0x898e96],
  lining:   [0x39393c, 0x928f8c],
  slab:     [0x343539, 0x777577],
  rubber:   [0x121318, 0x191a1e],
  silver:   [0xaab2bd, 0xb2bac4],
  canopy:   [0x0c111a, 0x101620],
  tail:     [0x140f15, 0x191319],
  valance:  [0x1d2026, 0x24272d],
  alloy:    [0xb5bbc4, 0xc1c7ce],
  graphite: [0x343840, 0x3e424a],
  charger:  [0xebe9e6, 0xfaf9f6],
  evFeed:   [0x606169, 0x959599],
  evCable:  [0x202127, 0x28282d],
  indicator:[0x67f6ba, 0x4ee9a9],
  door:     [0x454649, 0x85888c],
  porch:    [0xffdaa1, 0xffe8bc],
  frame:    [0x101217, 0x22262c],
  glass:    [0x1e2736, 0x34435a],
  body1:    packBody,
  body2:    packBody,
  face1:    packGlass,
  face2:    packGlass,
  led1:     [0x97d7ae, 0x59bf87],
  led2:     [0x90bdf7, 0x569de1],
  window:   [0xc8a680, 0xefd4ac],
  trim:     [0x17171a, 0x52555e],
  metal:    [0x676973, 0x9d9fa7],
  nickel:   [0x999ba3, 0xb5bac1],
  fir:      [0x395b49, 0x41674d],
  solar:    [0x48484c, 0x808493],
  home:     [0x48484c, 0x808493],
  grid:     [0x48484c, 0x808493],
  pack1:    [0x48484c, 0x808493],
  pack2:    [0x48484c, 0x808493],
  // The cross over the grid's cut pipe while off grid (gridCut), red as the picture's for a grid outage. A power line's
  // finish in that it fades with the lines and casts no shadow, but it carries no pulse.
  mark:     [0xff453a, 0xff3b30],
};

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], axes = [X, Y, Z];
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map(v => v * k);
const unit = a => mul(a, 1 / Math.hypot(...a));
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];

export const garageBay = { centre: -3.02, width: 4.84, height: 2.252 };
// The finished wall and its skirting sit beyond the left jamb.
export const bayWallZ = garageBay.centre-garageBay.width/2-.06;
export const chargerX = 2.22, chargerY = .835, carZ = -2.76;
export const rearAxle = 1.035, frontAxle = 4.23, wheelRadius = .355, archRadius = .389;
export const panelHeight = .54, trackDepth = .265;
export const packDepth = .16, packFront = packDepth+.012;
export const packLineY = 1.414, lineGap = .15;
// The power lines' halos (houseMesh's glow): floats per vertex, and how far each reaches past its tube's outline (m).
export const GLOW_STRIDE = 17, GLOW_REACH = .07;
// The meter box, centred on the power lines: halfway between the battery lines, as between the house's outer lanes.
export const meterBox = { x: 3.08, y: packLineY-lineGap/2, halfWidth: .162, halfHeight: .329 };
// How long a pulse stays inside the meter box, as the length it would cover meanwhile at its own line's speed (m): a
// pulse leaving the box waits that long (houseMesh's lags), rather than starting out the moment the ones coming in
// arrive. Half the way from the middle of one side round to the middle of the next: the whole way read as a stall.
export const BOX_CROSS = (meterBox.halfWidth+meterBox.halfHeight)/2;
// Off grid, the grid's pipe is cut where it runs on the ground, a red cross lying over the cut (houseMesh): the cut's
// middle (z) and half its length (m).
export const gridCut = { z: 1.7, half: .2 };

// In the gap past the window, inside the card's crop even when the phone tilts.
export const firBase = [8.33,0,.73];

// Separate, double-sided triangles so no branches are built or submitted out of season.
// As in houseMesh: position, normal, UV (exposure along the bough, shoot tip), material.
// coarse: two triangles for each
// spray in place of its ten blades, covering about as much, for the floor's small and blurred reflection.
export function firMesh(coarse = false) {
  const data = [], id = Object.keys(finishes).indexOf("fir");
  let seed = 74653;
  const random = () => (seed = seed*16807%2147483647)/2147483647;
  const radial = a => [Math.cos(a),0,Math.sin(a)];
  function triangle(a,b,c,n,reach,tip) {
    data.push(...a,...n,reach,0,id, ...b,...n,reach,0,id, ...c,...n,reach,tip,id);
  }
  const height = 2.88, crown = add(firBase,mul(Y,height));
  for (let i=0; i<10; i++) {
    const at = k => add(firBase,mul(radial(k*Math.PI/5),.063));
    triangle(at(i),at(i+1),crown,radial((i+.5)*Math.PI/5),-1,0);
  }
  // A main shoot and two rows of shorter, rising tips form each flat spray.
  function spray(root,axis,side,reach) {
    const r = Math.min(.055,Math.hypot(...axis)*.24);
    const normal = unit(add(unit(axis),mul(Y,.55+random())));
    function blade(at,tip,across) {
      if (!coarse) triangle(sub(at,across),add(at,across),tip,normal,reach,1);
    }
    const end = add(root,axis);
    if (coarse) {
      const middle = add(root,mul(axis,.55)), across = mul(side,r*1.7);
      triangle(sub(middle,across),add(middle,across),root,normal,reach,0);
      triangle(sub(middle,across),add(middle,across),end,normal,reach,1);
    }
    blade(root,end,mul(side,r));
    blade(root,end,mul(Y,r*.73));
    for (const sign of [-1,1]) for (let k=0; k<4; k++) {
      const t = .17*k+random()*.1;
      const start = add(root,mul(axis,t));
      const tip = add(add(start,mul(axis,.28+random()*.14)),
        add(mul(side,sign*r*(1.8-t)),mul(Y,r*(random()-.27))));
      blade(start,tip,mul(side,r*.54));
    }
  }
  // Stagger successive whorls. Older limbs sweep down, then turn up at their ends.
  for (let level=0; level<16; level++) {
    const t = level/16, branches = 9-Math.floor(t*4);
    const h = .5+t*2.32, radius = .83*(1-t)**.76;
    for (let i=0; i<branches; i++) {
      const a = level*2.4+(i+.42*random())*2*Math.PI/branches;
      const out = radial(a), side = radial(a+Math.PI/2);
      const length = radius*(.77+.25*random());
      const base = add(firBase,mul(Y,h+random()*.095));
      const droop = .54+random()*.26-.45*t;
      function limb(s) {
        return add(base,add(mul(out,length*s),mul(Y,length*s*(.45*s-droop))));
      }
      const steps = Math.ceil(3+length*5);
      for (let k=0; k<steps; k++) {
        const s = k/steps;
        for (const sign of [-1,1]) {
          const start = limb(s+.06*random());
          const dir = unit(add(out,mul(side,sign*(.52+random()*.66))));
          const span = (.065+length*.38)*(1-.57*s)*(.84+random()*.31);
          const axis = mul(add(dir,mul(Y,.48*t+.48*s+random()*.46-.51)),span);
          spray(start,axis,unit(cross(dir,Y)),s);
        }
      }
      spray(limb(.77),add(mul(out,.31*length),mul(Y,.072+random()*.08)),side,1);
    }
  }
  spray(add(crown,mul(Y,-.22)),mul(Y,.26),X,1);
  return new Float32Array(data);
}
// The fir as it goes to the GPU: a third of the mesh's bytes, its triangles nearest first as seen along eye (from the
// fir towards the camera at rest), so most of what the front branches hide is never shaded. Twelve bytes a vertex:
// its place from the fir's foot in FIR_SPANs and its reach (four 16-bit fractions), then its normal and its tip
// (10, 10, 10 and 2 bits).
export const FIR_SPAN = 3, FIR_STRIDE = 12;
export function packFir(mesh, eye) {
  const count = mesh.length/27, near = new Float32Array(count);
  for (let i=0; i<count; i++) for (let k=0; k<27; k+=9)
    near[i] += mesh[i*27+k]*eye[0]+mesh[i*27+k+1]*eye[1]+mesh[i*27+k+2]*eye[2];
  const order = Array.from(near.keys()).sort((a,b) => near[b]-near[a]);
  const packed = new DataView(new ArrayBuffer(count*3*FIR_STRIDE));
  order.forEach((from,to) => {
    for (let k=0; k<3; k++) {
      const v = (from*3+k)*9, at = (to*3+k)*FIR_STRIDE;
      for (let i=0; i<3; i++) packed.setInt16(at+i*2,Math.round((mesh[v+i]-firBase[i])/FIR_SPAN*32767),true);
      packed.setInt16(at+6,Math.round(mesh[v+6]*32767),true);
      const [x,y,z] = [3,4,5].map(i => Math.round(mesh[v+i]*511)&1023);
      packed.setInt32(at+8,x|y<<10|z<<20|mesh[v+7]<<30,true);
    }
  });
  return packed.buffer;
}

// A low-headroom door has two tracks. The hinges turn inside the opening,
// while the top roller takes a tighter bend so the closed door sits flush.
export function shutterPose(open) {
  const ceiling = 2.26, radius = .22, bend = ceiling-radius;
  const travel = bend+radius*Math.PI/2;
  function track(s,rise=bend) {
    if (s<=rise) return [trackDepth,s];
    const r = ceiling-rise, turn = r*Math.PI/2;
    // Both rails run flat immediately after the quarter turn.
    if (s>=rise+turn) return [trackDepth+r+s-rise-turn,ceiling];
    const a = (s-rise)/r;
    return [trackDepth+r*(1-Math.cos(a)),rise+r*Math.sin(a)];
  }
  const pose = [];
  // Ease at the stops and keep a steady speed through the middle hinges.
  const ramp = .16, edge = Math.min(open,1-open);
  const distance = edge<ramp ? edge*edge/(2*ramp) : edge-ramp/2;
  let s = travel*(open<.5 ? distance/(1-ramp) : 1-distance/(1-ramp));
  for (let i=0; i<4; i++) {
    const [x,y] = track(s);
    const rise = i===3 ? 4*panelHeight : bend;
    // Measure across the bend, keeping each pair of hinges one panel apart.
    if (s+panelHeight>rise && (s<travel || i===3)) {
      let lo = s+panelHeight, hi = lo+radius;
      for (let j=0; j<16; j++) {
        const mid = (lo+hi)/2, [u,v] = track(mid,rise);
        if (Math.hypot(u-x,v-y)<panelHeight) lo = mid;
        else hi = mid;
      }
      s = lo;
    } else s += panelHeight;
    const [u,v] = track(s,rise);
    pose.push(x,y,(u-x)/panelHeight,(v-y)/panelHeight);
  }
  return pose;
}

export function houseMesh(routes = {}) {
  // Each face has its own UVs, including a full 0..1 rectangle for each module.
  const vertices = [], indices = [], materials = Object.keys(finishes);
  function vertex(p, n, material, u, v) {
    const index = vertices.length / 9;
    vertices.push(...p, ...n, u, v, materials.indexOf(material));
    return index;
  }
  function face(material, points, normal, u) {
    const [a,b,c] = points;
    const n = unit(cross(sub(b,a), sub(c,a)));
    const flip = normal && dot(n, normal) < 0;
    const start = vertices.length / 9;
    points.forEach((p, i) => vertex(p, flip ? mul(n,-1) : n, material, u ?? +(i===1 || i===2), +(i>=2)));
    for (let i = 2; i < points.length; i++) {
      if (flip) indices.push(start, start+i, start+i-1);
      else indices.push(start, start+i-1, start+i);
    }
  }

  // Oriented solid with optional cut edges. The chamfer is real so thin highlights
  // on an enclosure or sill survive changes of light and viewing direction.
  function box(material, centre, size, bevel = 0, basis = axes) {
    const half = size.map(v => v/2 - bevel);
    const corner = (signs, axis) => basis.reduce((p, dir, i) =>
      add(p, mul(dir, signs[i] * (half[i] + (axis === i ? bevel : 0)))), centre);
    for (let i = 0; i < 3; i++) {
      const j = (i+1)%3, k = (i+2)%3;
      for (const s of [-1,1]) {
        const at = (u,v) => {
          const signs = [];
          signs[i] = s; signs[j] = u; signs[k] = v;
          return signs;
        };
        face(material, [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => corner(at(u,v),i)), mul(basis[i],s));
        if (!bevel) continue;
        for (const t of [-1,1]) {
          const a = at(t,-1), b = at(t,1);
          face(material, [corner(a,i), corner(a,j), corner(b,j), corner(b,i)], mul(basis[i],s));
          if (i === 0) for (const signs of [a,b]) {
            face(material, [0,1,2].map(d => corner(signs,d)), mul(X,s));
          }
        }
      }
    }
  }

  // Each power line's halo (scene.js, drawGlow): a ribbon down the line, which the vertex shader turns to face the
  // camera and spreads to GLOW_REACH past the tube's outline on either side and past both ends. Per vertex
  // (GLOW_STRIDE): the line's middle (3), its way along (3), its wide side, half its width long (3), its back (3, the
  // way to the wall or the ground it runs on), the line's U and V (2), the material (1), and where the vertex lies in
  // the halo (2: across, -1 or 1, and past an end, -1, 0 or 1). glowSpans: each line's run of glowIndices, to draw only
  // the lines that carry a pulse.
  const glow = [], glowIndices = [], glowSpans = [];
  const lags = {};  // each line's wait in the meter box as U (BOX_CROSS), for surfaces.js, wirePulse
  const resting = [-.68,.28,.68];  // towards the camera at rest (scene.js, orient): a line's back faces away from it
  function ribbon(material, path, across, width) {
    const id = materials.indexOf(material), first = glow.length/GLOW_STRIDE, start = glowIndices.length;
    let along = 0;
    path.forEach((p, i) => {
      const incoming = i && unit(sub(p,path[i-1]));
      const outgoing = i<path.length-1 && unit(sub(path[i+1],p));
      const tangent = incoming && outgoing ? unit(add(incoming,outgoing)) : incoming || outgoing;
      let back = unit(cross(tangent,across));
      if (dot(back,resting) > 0) back = mul(back,-1);
      if (i) along += Math.hypot(...sub(p,path[i-1]));
      const ends = i === 0 ? [-1,0] : i === path.length-1 ? [0,1] : [0];
      for (const past of ends) for (const side of [-1,1])
        glow.push(...p, ...tangent, ...mul(across,width/2), ...back, along, 0, id, side, past);
    });
    const pairs = path.length+2;
    for (let i=0; i<pairs-1; i++) {
      const a = first+2*i;
      glowIndices.push(a,a+1,a+3,a,a+3,a+2);
    }
    glowSpans.push({ id, lane: 0, start, count: glowIndices.length-start });
  }

  // Sweep a rectangular section around the bends. Adjacent lengths meet on
  // the angle bisector. U counts picture units away from the meter box.
  // The pipe continues under its fittings, but the pulse runs edge to edge.
  function line(material, path, width, inset = 0, sharedScale) {
    const thickness = .06, start = vertices.length, glowStart = glow.length;
    const across = path[0][0] === path[1][0] ? X : Y;
    let along = 0;
    const tangents = [], reaches = [0];
    const sections = path.map((p, i) => {
      const incoming = i && unit(sub(p,path[i-1]));
      const outgoing = i<path.length-1 && unit(sub(path[i+1],p));
      const tangent = tangents[i] = incoming && outgoing ? unit(add(incoming,outgoing)) : incoming || outgoing;
      if (i) reaches[i] = Math.hypot(...sub(p,path[i-1]));
      const side = mul(across, width/2);
      const depth = mul(cross(tangent,across), thickness/(2*dot(tangent,incoming || outgoing)));
      return [add(add(p,side),depth), add(sub(p,side),depth), sub(sub(p,side),depth), sub(add(p,side),depth)];
    });
    // A bend is a run of short flat lengths. Each lit by its own face's normal, the bend showed a seam at every joint;
    // so where two lengths meet, a face takes the normal between theirs, and the light turns evenly round the bend. A
    // long straight run keeps its own normal to its very end (a length over three times its neighbour's), or it would
    // shade from one end to the other.
    const flat = (i,j) => unit(cross(sub(sections[i-1][(j+1)%4],sections[i-1][j]),unit(sub(path[i],path[i-1]))));
    const turned = (i,j) => {
      const before = i>0 && flat(i,j), after = i<path.length-1 && flat(i+1,j);
      if (!before || !after) return before || after;
      return reaches[i]>3*reaches[i+1] ? before : reaches[i+1]>3*reaches[i] ? after : unit(add(before,after));
    };
    path.forEach((p, i) => {
      const section = sections[i], previous = sections[i-1];
      if (!i) face(material,section,mul(tangents[i],-1),0);
      else {
        const end = along+reaches[i];
        for (let j=0; j<4; j++) {
          const k = (j+1)%4;
          const from = turned(i-1,j), to = turned(i,j);
          const a = vertex(previous[j],from,material,along,0);
          const b = vertex(previous[k],from,material,along,1);
          const c = vertex(section[k],to,material,end,1);
          const d = vertex(section[j],to,material,end,0);
          indices.push(a,b,c,a,c,d);
        }
        along = end;
      }
      if (i===path.length-1) face(material,section,tangents[i],along);
    });
    const scale = sharedScale ?? (routes[material] ?? 1)/(along-inset);
    lags[material] = BOX_CROSS*scale;
    for (let i=start+6; i<vertices.length; i+=9) vertices[i] = (vertices[i]-inset)*scale;
    ribbon(material, path, across, width);
    for (let i=glowStart+12; i<glow.length; i+=GLOW_STRIDE) glow[i] = (glow[i]-inset)*scale;
    // For the bloom round a pulse's head (scene.js, drawBlooms): the line's run, the U at each of its points, its U to
    // a metre, its wide side and its width.
    let run = 0;
    Object.assign(glowSpans.at(-1), { path: path.map(p => [...p]), across, width, scale,
      us: path.map((p,i) => ((run += i ? Math.hypot(...sub(p,path[i-1])) : 0)-inset)*scale) });
  }

  // Tile the outer wall around the openings. All inserts use the same local
  // coordinates: across the opening, up from its sill, and into the wall.
  function wall(origin, across, start, end, height, openings, peak) {
    const normal = cross(across,Y), basis = [across,Y,normal];
    const at = (u,y,d=0) => add(add(origin,mul(across,u)),sub(mul(Y,y),mul(normal,d)));
    function panel(l,r,b,t,d=0,material="wall") {
      if (t<=b || r<=l) return;
      const tl = at(l,t,d), tr = at(r,t,d);
      face(material,[at(l,b,d),at(r,b,d),tr,tl],normal);
      // Share each top edge with its own gable triangle. One long edge
      // spanning several wall sections can open hairline gaps on rotation.
      if (peak && t===height) face("wall",[tl,tr,peak],normal);
    }
    let cursor = start;
    for (const {centre,bottom,width:w,height:h,insert} of openings) {
      const l = centre-w/2, r = centre+w/2, top = bottom+h, depth = .23;
      panel(cursor,l,0,height);
      panel(l,r,0,bottom);
      panel(l,r,top,height);
      cursor = r;
      if (!insert) continue;  // shared space between the two buildings
      const corners = [[l,bottom],[r,bottom],[r,top],[l,top]];
      corners.forEach(([u,y],i) => {
        const [v,z] = corners[(i+1)%4];
        face("reveal",[at(u,y),at(v,z),at(v,z,depth),at(u,y,depth)],
          sub(at(centre,bottom+h/2),at(u,y)));
      });
      if (insert!==sectionalDoor) panel(l,r,bottom,top,depth,"recess");
      const part = (m,x,y,d,sx,sy,sd,b) =>
        box(m,at(centre+x,bottom+y,d),[sx,sy,sd],b,basis);
      insert(part,w,h);
    }
    panel(cursor,end,0,height);
  }

  function windowFrame(part,w,h) {
    const rail = .097, clear = h-2*rail;
    for (const s of [-1,1]) {
      part("trim",s*(w-rail)/2,h/2,.116,rail,clear,.128,.006);
      part("trim",0,h/2+s*(h-rail)/2,.116,w,rail,.128,.006);
    }
    part("window",0,h/2,.199,w-.14,h-.14,.024);
    part("trim",0,h/2,.148,.106,clear,.072,.006);
    for (const s of [-1,1]) part("trim",s*(w-2*rail+.106)/4,h/2,.148,
      (w-2*rail-.106)/2,.095,.072,.006);
    part("edge",0,.021,.027,w,.042,.052,.005);
  }

  function entryDoor(part,w,h) {
    for (const s of [-1,1]) part("trim",s*(w-.084)/2,(h-.078)/2,.101,.084,h-.078,.124,.005);
    part("trim",0,h-.039,.101,w,.078,.124,.005);
    part("door",0,(h-.078)/2,.177,w-.172,h-.098,.068,.009);
    part("trim",.361,.878,.134,.073,.143,.024,.005);
    part("metal",.361,.928,.077,.038,.035,.096,.006);
    part("metal",.284,.928,.026,.192,.036,.038,.006);
  }

  function sectionalDoor(part,w,h) {
    for (const s of [-1,1]) part("edge",s*(w-.098)/2,(h-.094)/2,.133,.098,h-.094,.194,.007);
    part("recess",0,h-.047,.134,w,.094,.19,.006);
    part("metal",0,h-.116,.093,w-.18,.047,.06,.007);
    for (let i=0; i<4; i++) {
      const start = vertices.length;
      part("shutter",0,(i+.5)*panelHeight,trackDepth,w-.115,panelHeight,.052,.004);
      // Both edges of a joint share a height but belong to different panels.
      for (let j=start; j<vertices.length; j+=9) {
        vertices[j+6] = i;
        vertices[j+7] = vertices[j+1]/panelHeight-i;
      }
    }
  }
  // Each gable shares a centreline with its roof.
  const garage = garageBay.centre, house = -7.68;

  function roof(cx, height, ridge) {
    // Each half is a simple slab cut vertically at the ridge and eaves.
    const length = 7.62, run = 3.2, fall = 1.9, depth = Math.hypot(run,fall);
    for (const side of [-1,1]) {
      const section = x => [[x,height+.068,ridge],[x,height+.068-fall,ridge+run*side],
        [x,height-.047-fall,ridge+run*side],[x,height-.047,ridge]];
      const l = section(cx-length/2), r = section(cx+length/2);
      face("roof",[l[0],r[0],r[1],l[1]],Y);
      face("edge",[l[1],r[1],r[2],l[2]],mul(Z,side));
      face("edge",[l[2],r[2],r[3],l[3]],mul(Y,-1));
      face("edge",l,mul(X,-1));
      face("edge",r,X);
    }
    // Local array space: x along the ridge, y above the roof, z down the slope.
    const down = [0,-fall/depth,run/depth], normal = cross(down,X);
    const basis = [X,normal,down];
    const onRoof = (x,y,z) => add([x,height,ridge], add(mul(normal,y), mul(down,z)));
    const part = (m,x,y,z,w,h,d,b) => box(m,onRoof(x,y,z),[w,h,d],b,basis);
    const width = length-.99, span = depth-.66;
    const w = width/6, d = span/4;
    part("recess",cx,.081,depth/2,width-.045,.04,span-.045);
    for (let row=0; row<4; row++) for (let col=0; col<6; col++) {
      const x = cx+(col-2.5)*w, z = depth/2+(row-1.5)*d;
      part("frame",x,.118,z,w-.009,.048,d-.009);
      const dx = w/2-.015, dz = d/2-.015;
      face("glass", [[-dx,-dz],[dx,-dz],[dx,dz],[-dx,dz]].map(([a,b]) => onRoof(x+a,.143,z+b)), normal);
    }
  }
  function building(left,height,ridge,side,front=[]) {
    const cx = left+3.61, eave = height-1.79;
    const near = ridge+3.02, far = ridge-3.02;
    const profile = x => [[x,0,near],[x,eave,near],[x,height,ridge],[x,eave,far],[x,0,far]];
    const a = profile(left), b = profile(left+7.22);
    wall([left,0,0],Z,far,near,eave,side,a[2]);
    wall([0,0,near],X,left,left+7.22,eave,front);
    face("wall",b,X);
    for (let i=1; i<5; i++) {
      const j = (i+1)%5;
      face("wall",[a[i],b[i],b[j],a[j]]);
    }
    roof(cx,height,ridge);
  }
  building(0,4.24,garage,[
    {...garageBay,bottom:0,insert:sectionalDoor},
  ],[
    {centre:6.02,bottom:.65,width:1.88,height:1.45,insert:windowFrame},
  ]);
  // The gables overlap. Stop both adjoining walls at the garage shell
  // below the eaves so neither cuts through the bay or the door track.
  const entrance = -7.33, setback = .34;
  const shared = (l,r) => ({centre:(l+r)/2,width:r-l,bottom:0,height:2.45});
  building(setback,4.88,house,[
    {centre:-9.43,bottom:.849,width:1.569,height:1.304,insert:windowFrame},
    {centre:entrance,bottom:.136,width:1.126,height:2.08,insert:entryDoor},
    shared(garage-3.02,house+3.02),
  ],[shared(setback,7.22)]);

  // Only the small canopy and the two steps extend beyond the house.
  box("edge",[.023,2.256,entrance],[.653,.079,1.401],.009);
  box("porch",[-.16,2.212,entrance],[.042,.012,.803]);
  box("edge",[.067,.097,entrance],[.588,.078,1.277],.009);
  box("trim",[-.088,.031,entrance],[.89,.062,1.474],.009);

  // Solar string, home supply, two storage circuits and the service entrance.
  const { x: mx, y: my, halfWidth, halfHeight } = meterBox;
  const pack1X = .84, pack2X = 2, pack1Width = .826, pack2Width = .769;
  const point = (y,z) => [mx,y,z];
  // Lift the elbow towards the dimetric camera along its viewing direction.
  // It clears the lip of the eave without a second visible bend. The offset
  // tapers to zero where the straight section enters the fuse box.
  const elbow = vertices.length, glowElbow = glow.length;
  // End the taper on the lid. Extending it inside the case let the lifted
  // front of the tube stick out through the face just below the top edge.
  // It ended in the open in front of the panels; it now runs on in the same line, a little way under the array's
  // lowest row (the last point). Lifted, it stands in front of the roof and of the panels alike, whichever way the
  // camera looks, so the panels cannot hide its end by depth: the shaders cut it where it passes behind their edge
  // (surfaces.js, solarShown).
  line("solar",[point(my+halfHeight,.06),point(2.325,.06),point(2.364,.057),point(2.4,.046),
    point(2.43,.027),point(2.454,-.003),point(2.556,-.164),point(2.642,-.299)],.112);
  for (const [list,from,stride] of [[vertices,elbow,9],[glow,glowElbow,GLOW_STRIDE]]) {
    for (let i=from; i<list.length; i+=stride) {
      if (list[i+1]<2) continue;
      list[i] -= .218;
      list[i+1] += .09;
      list[i+2] += .218;
    }
  }
  for (const p of glowSpans.at(-1).path) if (p[1]>=2) { p[0] -= .218; p[1] += .09; p[2] += .218; }  // its run too
  // The second UV coordinate identifies solar, pack 1, pack 2 and grid.
  for (let lane=0; lane<4; lane++) {
    const start = vertices.length, glowStart = glow.length;
    line("home", [[mx,0,.06],[5.018,0,.06]],.09,halfWidth);
    for (let i=start+7; i<vertices.length; i+=9) vertices[i] = lane;
    for (let i=glowStart+13; i<glow.length; i+=GLOW_STRIDE) glow[i] = lane;
    glowSpans.at(-1).lane = lane;
  }
  // Both pack fronts stand equally far out from the wall, hiding the same
  // extra length of pipe. Taking the difference cancels that overlap and
  // gives both parallel lines one scale, so their heads travel abreast.
  const spacing = (pack2X+pack2Width/2)-(pack1X+pack1Width/2);
  const packScale = routes.pack1 > routes.pack2 ? (routes.pack1-routes.pack2)/spacing : 1;
  line("pack1", [[mx,packLineY,.06],[pack1X,packLineY,.06]],.09,halfWidth,packScale);
  line("pack2", [[mx,packLineY-lineGap,.06],[pack2X,packLineY-lineGap,.06]],.09,halfWidth,packScale);
  const bend = [point(1.02,.06),point(.2,.06)];
  for (let i=1; i<=10; i++) {
    const a = i*Math.PI/20;
    bend.push(point(.2-.167*Math.sin(a),.227-.167*Math.cos(a)));
  }
  line("grid", [...bend,point(.033,5.18)],.129,1.02-(my-halfHeight));
  // Off grid only (surfaces.js, offgrid): the cut's two ends capped (V 2), and the cross in the cut at the pipe's height,
  // its arms square across each other and half across the pipe, as the picture's. The second arm a hair higher, over
  // the first.
  const capsFrom = vertices.length;
  const cap = z => [[mx+.0645,.063,z],[mx-.0645,.063,z],[mx-.0645,.003,z],[mx+.0645,.003,z]];
  face("grid",cap(gridCut.z-gridCut.half),Z,0);
  face("grid",cap(gridCut.z+gridCut.half),mul(Z,-1),0);
  for (let i=capsFrom+7; i<vertices.length; i+=9) vertices[i] = 2;
  [[1,1],[1,-1]].forEach(([x,z],i) => {
    const arm = unit([x,0,z]);
    box("mark",[mx,.04+.003*i,gridCut.z],[.6,.04,.07],.016,[arm,Y,cross(arm,Y)]);
  });
  box("metal",[mx,my,.055],[2*halfWidth,2*halfHeight,.11],.009);
  // Low domed push button, lit by the same environment as the fuse box.
  const tip = vertex(point(my-.19,.137),Z,"nickel",0,0);
  for (let i=0; i<20; i++) {
    const a = i*Math.PI/10, dx = Math.cos(a), dy = Math.sin(a);
    vertex([mx+dx*.052,my-.19+dy*.052,.111],unit([dx,dy,.82]),"nickel",0,0);
    indices.push(tip,tip+1+i,tip+1+(i+1)%20);
  }

  // Keep the corner centres fixed as the outline grows or shrinks.
  function roundedOutline(cx,cy,z,dx,dy,r) {
    const outline = [];
    for (let corner=0; corner<4; corner++) {
      const x = cx+(corner===0 || corner===3 ? dx : -dx);
      const y = cy+(corner<2 ? dy : -dy);
      for (let i=0; i<=6; i++) {
        const a = (corner+i/6)*Math.PI/2;
        outline.push([x+r*Math.cos(a),y+r*Math.sin(a),z]);
      }
    }
    return outline;
  }
  function sides(material,back,front) {
    back.forEach((p,i) => {
      const j = (i+1)%back.length;
      face(material,[p,back[j],front[j],front[i]]);
    });
  }

  function battery(x,h,w,n) {
    const y = h/2+.022, radius = .03, overhang = .01;
    const outline = (z,extra=0) => roundedOutline(x,y,z,w/2-radius,h/2-radius,radius+extra);
    // Extrude straight out from the wall, rounding only the four depth edges.
    sides("body"+n,outline(0),outline(packDepth));
    const back = outline(packDepth,overhang), glass = outline(packFront,overhang);
    face("face"+n,back,mul(Z,-1));
    sides("face"+n,back,glass);
    // Map the reflection continuously across the entire glass, including the arcs.
    const start = vertices.length/9;
    glass.forEach(p => vertex(p,Z,"face"+n,.5+(p[0]-x)/(w+2*overhang),.5+(p[1]-y)/(h+2*overhang)));
    for (let i=2; i<glass.length; i++) indices.push(start,start+i-1,start+i);

    // Flush charge strip with one UV interval from bottom to top.
    const bottom = .065, top = 2*y-bottom;
    const at = (y,t) => [x-w/2-.001,y,t*packDepth];
    face("led"+n,[at(bottom,.3),at(top,.3),at(top,.7),at(bottom,.7)],[-1,0,0]);
  }
  battery(pack1X,1.47,pack1Width,1);
  battery(pack2X,1.311,pack2Width,2);

  // Keep the bay last so the closed door can skip its geometry in both views.
  const interior = indices.length;
  // Only the top of the slab, level with the ground. The ground is painted
  // behind everything, so a thicker slab's front edge showed below the wall.
  face("slab",[[.22,0,-6.01],[7.02,0,-6.01],[7.02,0,-.03],[.22,0,-.03]],Y);
  for (const side of [-1,1]) {
    const z = garage+side*(garage-bayWallZ);
    box("lining",[3.55,1.225,z+side*.08],[6.66,2.45,.16]);
    box("rubber",[3.55,.036,z-side*.02],[6.66,.072,.045]);
  }
  box("lining",[6.9,1.26,-3.02],[.15,2.52,5.98]);
  box("lining",[3.55,2.41,garage],[6.66,.08,5.12]);

  // Rounded backplate and a satin cover with a rolled edge. The only
  // interruption on its face is the narrow vertical status light.
  const wx = chargerX, wy = chargerY;
  const cover = (depth,inset) => roundedOutline(wx,wy,bayWallZ+depth,.105,.146,.086-inset);
  let back = cover(0,0);
  function shell(material,depth,inset) {
    const front = cover(depth,inset);
    sides(material,back,front);
    back = front;
  }
  shell("rubber",.092,0);
  shell("rubber",.104,.009);
  shell("charger",.147,.011);
  shell("charger",.163,.016);
  shell("charger",.171,.029);
  face("charger",back,Z);
  // Measure from the ceiling through the LED and onto the flex. Skip the
  // hidden runs in the case, then scale the whole run to the picture's.
  const indicatorY = wy-.008, feedTop = 2.37, feedZero = wy+.14;
  const feedHeight = feedTop-(wy+.20);
  const indicatorStart = vertices.length;
  box("indicator",[wx,indicatorY,bayWallZ+.172],[.021,.154,.004]);
  const feedStart = vertices.length;
  box("evFeed",[wx,feedTop-feedHeight/2,bayWallZ+.05],[.098,feedHeight,.069],.008);
  const feedEnd = vertices.length;
  const cableZ = bayWallZ+.103;
  box("rubber",[wx,wy-.243,cableZ],[.073,.066,.072],.012);
  // Two tangent cubic curves through the bottom of the hanging cable.
  // Carry a circular cross-section around the bend without twisting it.
  const cable = [[wx,wy-.232,cableZ]];
  function curve(b,c,d) {
    const a = cable.at(-1);
    for (let i=1; i<=16; i++) {
      const t = i/16, s = 1-t;
      cable.push(a.map((v,j) => s**3*v+3*s*s*t*b[j]+3*s*t*t*c[j]+t**3*d[j]));
    }
  }
  curve([wx,.24,cableZ],[wx-.32,.095,cableZ+.06],[wx-.58,.095,cableZ+.55]);
  // The plug lands on the quarter panel above the wheel opening.
  const plug = [rearAxle,.851,carZ-1.009];
  box("graphite",plug,[.096,.096,.089],.019);
  curve([wx-.84,.095,cableZ+1.04],add(plug,[0,0,-.38]),plug);
  const cableStart = vertices.length;
  let side = X, distance = .04;
  cable.forEach((p,i) => {
    const tangent = unit(sub(cable[i+1] || p,cable[i-1] || p));
    const depth = unit(cross(tangent,side));
    side = cross(depth,tangent);
    if (i) distance += Math.hypot(...sub(p,cable[i-1]));
    const start = vertices.length/9;
    for (let j=0; j<10; j++) {
      const a = j*Math.PI/5, n = add(mul(side,Math.cos(a)),mul(depth,Math.sin(a)));
      vertex(add(p,mul(n,.023)),n,"evCable",distance,0);
      const u = start+j, v = start+(j+1)%10;
      if (i) indices.push(u-10,v-10,u,u,v-10,v);
    }
  });

  const feedLength = feedTop-feedZero;
  const evScale = (routes.ev ?? 1)/(feedLength+distance);
  for (let i=indicatorStart; i<feedEnd; i+=9) {
    const along = (i<feedStart ? indicatorY : feedZero)-vertices[i+1];
    vertices[i+6] = (feedLength+along)*evScale;
  }
  for (let i=cableStart+6; i<vertices.length; i+=9) vertices[i] = (feedLength+vertices[i])*evScale;

  // Horizontal body sections, nose in. Wrap each strip around the corners
  // and interpolate its normals across the width of the hatch.
  const wheelGaps = new Map();
  function ring(rear,y,w,front,shoulder=0,haunch=0,corner=0) {
    const points = [], length = front-rear;
    // Shorten both corner radii near the crown. The two ends of a section
    // must never pass one another, even on the shortest roof section.
    const scale = Math.min(1,length/1.12);
    const cut = y+shoulder <= wheelRadius+archRadius;
    const rearScale = cut ? Math.min(1,(rearAxle-archRadius-rear)/.25) : scale;
    const flank = [[0,0],[.003,.22],[.009,.4],[.018,.54],[.032,.66],[.052,.745],
      [.076,.81],[.108,.87],[.15,.917],[.205,.953],[.245,.97]].map(([x,z]) => [x*rearScale,z]);
    if (cut) {
      // The two edges of each opening follow the tyre above its centre
      // and continue vertically down to the sill.
      const dx = Math.sqrt(archRadius**2-Math.max(0,y+shoulder-wheelRadius)**2);
      flank.push([rearAxle-dx-rear,.994,rearAxle],[rearAxle+dx-rear,1,rearAxle],
        [2.2-rear,.989],[3.1-rear,.989],
        [frontAxle-dx-rear,1,frontAxle],[frontAxle+dx-rear,.994,frontAxle]);
    } else {
      // Follow the same stations up the shrinking cabin so the strips
      // above the wheel openings cannot fold across the adjoining panels.
      const along = t => .245*scale+t*(length-.435*scale);
      flank.push([along(.055),.994],[along(.133),1],[along(.38),.996],
        [along(.585),.996],[along(.817),1],[along(.91),.994]);
    }
    flank.push([length-.19*scale,.95],[length-.07*scale,.84],[length,.55]);
    for (const side of [-1,1]) {
      if (side>0) flank.reverse();
      for (const [i,[x,z,axle]] of flank.entries()) {
        if (axle && flank[i+1]?.[2]===axle) wheelGaps.set(points.length,axle);
        // The rear wings rise either side of the glass, then roll into the sides.
        const rise = shoulder*z**4 + haunch*Math.exp(-(((z-.84)/.15)**2))
          + corner*Math.max(0,Math.min(1,(z-.4)/.14,(.87-z)/.125));
        if (z || side<0) points.push([rear+x,y+rise,carZ+side*z*w]);
      }
    }
    return points;
  }
  const sections = [ring(.585,.155,.815,4.97)], paints = [];
  function band(material,...shape) {
    paints.push(material);
    sections.push(ring(...shape));
  }
  // The lower silver blade widens at each corner of the dark bumper.
  band("rubber",.467,.184,.923,5.06,-.022);
  band("valance",.423,.231,.949,5.08,-.042,0,-.011);
  band("silver",.403,.245,.958,5.09,-.044,0,-.011);
  band("silver",.38,.277,.964,5.1,-.046,0,.057);
  band("silver",.374,.293,.968,5.11,-.048,0,.057);
  band("valance",.392,.312,.972,5.11,-.048,0,.057);
  band("valance",.393,.37,.983,5.12,-.04,0,.016);
  band("valance",.378,.391,.988,5.13,-.032);
  band("valance",.367,.433,.992,5.13,-.024);
  band("valance",.374,.472,.995,5.13,-.017);
  // The painted bumper projects below the hatch, with a shallow top ledge.
  band("silver",.364,.483,.996,5.13,-.014);
  band("silver",.365,.506,.998,5.12,-.007);
  band("silver",.379,.526,.998,5.12,.003);
  band("silver",.412,.548,.998,5.11,.015);
  band("silver",.423,.57,.997,5.1,.021);
  band("silver",.424,.632,.996,5.09,.028);
  band("silver",.421,.666,.995,5.085,.031);
  band("silver",.416,.691,.994,5.08,.033);
  band("silver",.413,.704,.993,5.07,.038);
  const archTop = sections.length-1;
  band("silver",.409,.731,.992,5.06,.04);
  // Flush lenses and a rounded transition into the deck, without a spoiler.
  band("tail",.411,.785,.99,5.05,.04);
  band("tail",.418,.839,.986,5.04,.04);
  band("silver",.429,.858,.98,5.03,.037);
  band("silver",.451,.871,.97,5.02,.035,.006);
  band("silver",.49,.88,.961,4.97,.032,.021);
  band("silver",.575,.895,.946,4.65,.035,.049);
  band("silver",.658,.918,.938,4.26,.03,.068);
  band("canopy",.778,.972,.911,4.07,.015,.074);
  band("canopy",.956,1.061,.869,3.94,-.013,.059);
  band("canopy",1.184,1.172,.816,3.72,-.036,.025);
  band("canopy",1.415,1.262,.767,3.52,-.052,.005);
  band("canopy",1.656,1.319,.724,3.32,-.059);
  band("canopy",1.902,1.348,.695,3.11,-.053);
  band("canopy",2.12,1.357,.63,2.95,-.03);
  band("canopy",2.265,1.361,.496,2.829,-.012);
  const count = sections[0].length;
  function bodyVertex(row,i,paint) {
    const points = sections[row];
    const p = points[i], across = sub(points[(i+1)%count],points[(i+count-1)%count]);
    const before = sections[row-1], after = sections[row+1];
    // Average surface normals, not tangents: a strip changes length sharply
    // where it closes over a wheel or rolls into the sloped windscreen.
    const incoming = before && unit(cross(sub(p,before[i]),across));
    const outgoing = after && unit(cross(sub(after[i],p),across));
    const normal = incoming && outgoing ? unit(add(incoming,outgoing)) : incoming || outgoing;
    vertex(p,normal,paint,p[2]-carZ,p[1]);
  }
  paints.forEach((paint,row) => {
    const start = vertices.length/9;
    for (let i=0; i<count; i++) {
      bodyVertex(row,i,paint);
      bodyVertex(row+1,i,paint);
      if (row<archTop && wheelGaps.has(i)) continue;
      const a = start+2*i, b = start+2*((i+1)%count);
      indices.push(a,a+1,b,b,a+1,b+1);
    }
  });
  // Return the cut edges into the body and close the backs of the wells.
  for (const [i,axle] of wheelGaps) {
    const side = Math.sign(sections[0][i][2]-carZ);
    const edge = sections.slice(0,archTop+1);
    const lip = [...edge.map(row => row[i]),...edge.reverse().map(row => row[i+1])];
    const liner = lip.map(([x,y]) => [x,y,carZ+side*.63]);
    const centre = [axle,wheelRadius,carZ+side*.63];
    for (let j=0; j<liner.length; j++)
      face("rubber",[centre,liner[j],liner[(j+1)%liner.length]],mul(Z,side));
    for (let j=1; j<lip.length; j++)
      face("rubber",[lip[j-1],lip[j],liner[j],liner[j-1]],sub([axle,wheelRadius,carZ],lip[j]));
  }
  // Keep the glass coordinates continuous across the crown of the roof.
  const crown = vertex([2.55,1.365,carZ],Y,"canopy",0,1.365);
  sections.at(-1).forEach((p,i) => {
    const v = vertex(p,Y,"canopy",p[2]-carZ,p[1]);
    indices.push(crown,crown+1+(i+1)%count,v);
  });
  function wheel(x,side,flat) {
    const outward = mul(Z,side), segments = flat ? 30 : 48;
    const point = (angle,r,depth) => [x+r*Math.cos(angle),wheelRadius+side*r*Math.sin(angle),carZ+side*depth];
    // Revolve a radial section about the axle. Share normals around each
    // circumference but keep the machined edges between sections crisp.
    function lathe(material,...profile) {
      for (let k=1; k<profile.length; k++) {
        const [r,d] = profile[k-1], [s,e] = profile[k], start = vertices.length/9;
        for (let i=0; i<segments; i++) {
          const a = 2*Math.PI*i/segments;
          const n = unit([(e-d)*Math.cos(a),side*(e-d)*Math.sin(a),side*(r-s)]);
          vertex(point(a,r,d),n,material,0,0);
          vertex(point(a,s,e),n,material,0,0);
          const u = start+2*i, v = start+2*((i+1)%segments);
          indices.push(u,v,u+1,u+1,v,v+1);
        }
      }
    }
    function disc(material,r,d) {
      face(material,Array.from({length:segments},(_,i) => point(2*Math.PI*i/segments,r,d)),outward);
    }
    if (flat) {
      lathe("rubber",[wheelRadius,.67],[wheelRadius,.953]);
      disc("rubber",wheelRadius,.953);
      lathe("alloy",[.285,.955],[.269,.955]);
      disc("alloy",.054,.959);
      disc("rubber",.032,.961);
    } else {
      // The sidewall bulges past the rim, both inside the fender.
      lathe("rubber",[wheelRadius,.67],[wheelRadius,.919],[.349,.945],[.33,.961],[.308,.965],[.28,.951]);
      lathe("alloy",[.285,.951],[.28,.956],[.268,.956],[.259,.948]);
      lathe("graphite",[.259,.948],[.25,.916],[.221,.916]);
      disc("rubber",.223,.916);
      lathe("graphite",[.205,.918],[.108,.918],[.1,.925]);
      lathe("graphite",[.069,.917],[.069,.938]);
      lathe("alloy",[.069,.938],[.058,.943],[.037,.943],[.032,.939]);
      disc("graphite",.033,.939);
    }
    // The paired spokes flare out from the recessed hub to the rim.
    for (let i=0; i<5; i++) for (const s of [-1,1]) {
      const a = i*2*Math.PI/5+.14;
      const blade = (r,offset,d) => point(a+s*offset,r,flat ? .957 : d);
      const front = [blade(.052,.015,.927),blade(.274,.15,.94),
        blade(.274,.355,.94),blade(.052,.51,.927)];
      if (s<0) front.reverse();
      if (flat) {
        face("alloy",front,outward);
      } else {
        // A raised ridge gives each spoke a bright bevel and a shaded face.
        const [p,q,r,t] = front;
        const inner = blade(.052,.21,.933), outer = blade(.274,.22,.95);
        face("alloy",[p,q,outer,inner],outward);
        face("alloy",[inner,outer,r,t],outward);
        sides("graphite",front.map(p => sub(p,mul(outward,.014))),front);
      }
    }
  }
  // A low, oblique orbit exposes both axles through the garage opening.
  const wheels = indices.length;
  for (const axle of [rearAxle,frontAxle]) for (const side of [-1,1]) wheel(axle,side,true);
  const flatEnd = indices.length;
  for (const axle of [rearAxle,frontAxle]) for (const side of [-1,1]) wheel(axle,side,false);
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), interior, wheels, flatEnd,
    glow: new Float32Array(glow), glowIndices: new Uint16Array(glowIndices), glowSpans,
    lineLag: ["solar","pack1","pack2","grid"].map(name => lags[name]), homeLag: lags.home };
}
