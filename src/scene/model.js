import { packBody, packGlass } from "../pack-colours.js";
import { X, Y, Z, axes, add, sub, mul, unit, dot, cross } from "./vectors.js";
import { cars, carBody, carWheels } from "./cars.js";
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
  alloy:    [0xb5bbc4, 0xc1c7ce],
  graphite: [0x343840, 0x3e424a],
  // The car's own (cars.js): its body (glass, lamps and all, see paintwork.js) in its paint unless another is chosen,
  // black trim, plain and polished, and brushed metal.
  pearl:    [0x3f5566, 0x4a6275],
  cladding: [0x17191c, 0x1c1e22],
  gloss:    [0x08090c, 0x0a0b0e],
  skid:     [0xa3a9b0, 0xaeb4bb],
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
  boxGlass: [0x676973, 0x9d9fa7],  // the meter box's round glass: the colour of its lid (metal)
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

export const garageBay = { centre: -3.02, width: 4.84, height: 2.252 };
// The finished wall and its skirting sit beyond the left jamb.
export const bayWallZ = garageBay.centre-garageBay.width/2-.06;
export const chargerX = 2.22, chargerY = .835, carZ = -2.76;
export const panelHeight = .54, trackDepth = .265;
export const packDepth = .16, packFront = packDepth+.012;
export const packLineY = 1.414, lineGap = .15;
// The batteries on the wall: the middle of each (x), its width and its height.
export const packs = [{ x: .84, width: .826, height: 1.47 }, { x: 2, width: .769, height: 1.311 }];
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

// The charging cable from the wall box: its middle line, and where its plug is (the plug's middle). plug: 1 in the car's
// flank, 0 put back on the side of the box, the cable hanging in a loop under it. Unplugged, the plug comes straight
// out of the car first, then goes over to the box while the cable follows and is taken up.
const cableZ = bayWallZ+.103;
export function cablePath(car, plug = 1) {
  const x = chargerX, y = chargerY, [px,py,pz] = cars[car].plug, port = [px,py,carZ-pz], holster = [x-.155,y-.02,bayWallZ+.085];
  const ease = t => t*t*(3-2*t), out = 1-plug, pull = ease(Math.min(1,out/.25)), over = ease(Math.max(0,(out-.17)/.83));
  // each point in the car's flank and on the box
  const between = (a, b) => a.map((v,i) => v+(b[i]-v)*over);
  const end = add(between(sub(port,[0,0,.2*pull]),holster),[0,.09*Math.sin(Math.PI*over),0]);
  const loop = .27;  // the hanging loop's foot
  const start = [x,y-.232,cableZ], middle = between([x-.58,.095,cableZ+.55],[x-.085,loop,cableZ]);
  const path = [start];
  // two tangent cubic curves
  function curve(b,c,d) {
    const a = path.at(-1);
    for (let i=1; i<=16; i++) {
      const t = i/16, s = 1-t;
      path.push(a.map((v,j) => s**3*v+3*s*s*t*b[j]+3*s*t*t*c[j]+t**3*d[j]));
    }
  }
  curve(between([x,.24,cableZ],[x,.40,cableZ]),between([x-.32,.095,cableZ+.06],[x-.005,loop,cableZ]),middle);
  curve(between([x-.84,.095,cableZ+1.04],[x-.155,loop,cableZ]),add(end,between([0,0,-.38],[0,-.28,0])),end);
  return { path, end };
}
// Round the cable: ten corners at each point of its path, { p, n, along (metres from its start) }. The circular section
// is carried around the bends without twisting.
const CABLE_SIDES = 10;
function cableRings({ path }) {
  let side = X, along = .04;
  return path.flatMap((p,i) => {
    const tangent = unit(sub(path[i+1] || p,path[i-1] || p));
    const depth = unit(cross(tangent,side));
    side = cross(depth,tangent);
    if (i) along += Math.hypot(...sub(p,path[i-1]));
    return Array.from({ length: CABLE_SIDES },(_,j) => {
      const a = j*2*Math.PI/CABLE_SIDES, n = add(mul(side,Math.cos(a)),mul(depth,Math.sin(a)));
      return { p: add(p,mul(n,.023)), n, along };
    });
  });
}
// The plug's and the cable's vertices (houseMesh's, from its cable.from on) with the plug on its way, or as they were.
export function layCable({ vertices, cable: { from, rings, to } }, car, plug) {
  const laid = vertices.slice(from,to);
  if (plug===1) return laid;
  const pose = cablePath(car,plug), shift = sub(pose.end,cablePath(car).end);
  for (let i=0; i<rings-from; i+=9) for (let k=0; k<3; k++) laid[i+k] += shift[k];
  cableRings(pose).forEach(({ p, n },i) => laid.set([...p,...n],rings-from+i*9));
  return laid;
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

// car: the one in the garage, a key in cars.js.
export function houseMesh(routes = {}, car = "sedan") {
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
  const [{ x: pack1X, width: pack1Width }, { x: pack2X, width: pack2Width }] = packs;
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
  // A flat round glass in the lid's own colour, flush with the fine metal rim that marks it out. Its UV runs from the
  // middle to the rim (-1 to 1), for the reflection across it (surfaces.js).
  const circle = (r,z) => Array.from({ length: 32 },(_,i) => {
    const a = i*Math.PI/16;
    return point(my-.19+r*Math.sin(a),z).map((v,axis) => axis ? v : v+r*Math.cos(a));
  });
  const rim = circle(.058,.1125), pane = circle(.052,.1125);
  sides("nickel",circle(.059,.109),rim);
  rim.forEach((p,i) => {
    const j = (i+1)%rim.length;
    face("nickel",[p,rim[j],pane[j],pane[i]],Z);
  });
  const middle = vertex(point(my-.19,.1125),Z,"boxGlass",0,0);
  pane.forEach((p,i) => {
    vertex(p,Z,"boxGlass",(p[0]-mx)/.052,(p[1]-my+.19)/.052);
    indices.push(middle,middle+1+i,middle+1+(i+1)%pane.length);
  });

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
  packs.forEach(({ x, width, height },i) => battery(x,height,width,i+1));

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
  box("rubber",[wx,wy-.243,cableZ],[.073,.066,.072],.012);
  // The plug lands on the quarter panel above the wheel opening.
  const shape = cars[car], cable = cablePath(car), plugStart = vertices.length;
  box("graphite",cable.end,[.096,.096,.089],.019);
  const cableStart = vertices.length, rings = cableRings(cable), distance = rings.at(-1).along;
  rings.forEach(({ p, n, along },i) => {
    const u = vertex(p,n,"evCable",along,0), v = u-i%CABLE_SIDES+(i+1)%CABLE_SIDES;
    if (i>=CABLE_SIDES) indices.push(u-CABLE_SIDES,v-CABLE_SIDES,u,u,v-CABLE_SIDES,v);
  });

  const feedLength = feedTop-feedZero;
  const evScale = (routes.ev ?? 1)/(feedLength+distance);
  for (let i=indicatorStart; i<feedEnd; i+=9) {
    const along = (i<feedStart ? indicatorY : feedZero)-vertices[i+1];
    vertices[i+6] = (feedLength+along)*evScale;
  }
  for (let i=cableStart+6; i<vertices.length; i+=9) vertices[i] = (feedLength+vertices[i])*evScale;
  const cableEnd = vertices.length;

  // The car, in a shader of its own (paintwork.js): paint, where in the indices it begins.
  const kit = { vertex, face, indices, z: carZ }, paint = indices.length;
  carBody(shape,kit);
  const wheels = indices.length;
  carWheels(shape,kit,true);
  const flatEnd = indices.length;
  carWheels(shape,kit,false);
  return { paint, vertices: new Float32Array(vertices), indices: new Uint16Array(indices), interior, wheels, flatEnd,
    cable: { from: plugStart, rings: cableStart, to: cableEnd },  // where the plug's and the cable's vertices are (layCable)
    glow: new Float32Array(glow), glowIndices: new Uint16Array(glowIndices), glowSpans,
    lineLag: ["solar","pack1","pack2","grid"].map(name => lags[name]), homeLag: lags.home };
}
