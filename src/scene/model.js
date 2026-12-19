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
  pearl:    [0xe8e9f2, 0xf3f4fc],
  canopy:   [0x111420, 0x161b27],
  tail:     [0x26151b, 0x30171c],
  valance:  [0x33353e, 0x393b45],
  alloy:    [0x8c909e, 0x999ca9],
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
  solar:    [0x48484c, 0x808493],
  home:     [0x48484c, 0x808493],
  grid:     [0x48484c, 0x808493],
  pack1:    [0x48484c, 0x808493],
  pack2:    [0x48484c, 0x808493],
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
export const chargerX = 2.22, chargerY = .835, carZ = -2.59;
export const panelHeight = .54, trackDepth = .265;
export const packDepth = .16, packFront = packDepth+.012;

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

  // Sweep a rectangular section around the bends. Adjacent lengths meet on
  // the angle bisector. U counts picture units away from the meter box.
  // The pipe continues under its fittings, but the pulse runs edge to edge.
  function line(material, path, width, inset = 0, sharedScale) {
    const thickness = .06, start = vertices.length;
    const across = path[0][0] === path[1][0] ? X : Y;
    let along = 0, previous;
    path.forEach((p, i) => {
      const incoming = i && unit(sub(p,path[i-1]));
      const outgoing = i<path.length-1 && unit(sub(path[i+1],p));
      const tangent = incoming && outgoing ? unit(add(incoming,outgoing)) : incoming || outgoing;
      const side = mul(across, width/2);
      const depth = mul(cross(tangent,across), thickness/(2*dot(tangent,incoming || outgoing)));
      const section = [add(add(p,side),depth), add(sub(p,side),depth),
                       sub(sub(p,side),depth), sub(add(p,side),depth)];
      if (!i) face(material,section,mul(tangent,-1),0);
      else {
        const end = along+Math.hypot(...sub(p,path[i-1]));
        for (let j=0; j<4; j++) {
          const k = (j+1)%4;
          const n = unit(cross(sub(previous[k],previous[j]),incoming));
          const a = vertex(previous[j],n,material,along,0);
          const b = vertex(previous[k],n,material,along,1);
          const c = vertex(section[k],n,material,end,1);
          const d = vertex(section[j],n,material,end,0);
          indices.push(a,b,c,a,c,d);
        }
        along = end;
      }
      if (!outgoing) face(material,section,tangent,along);
      previous = section;
    });
    const scale = sharedScale ?? (routes[material] ?? 1)/(along-inset);
    for (let i=start+6; i<vertices.length; i+=9) vertices[i] = (vertices[i]-inset)*scale;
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
  const mx = 3.08, my = 1.292, halfWidth = .162, halfHeight = .329;
  const pack1X = .84, pack2X = 2, pack1Width = .826, pack2Width = .769;
  const point = (y,z) => [mx,y,z];
  // Lift the elbow towards the dimetric camera along its viewing direction.
  // It clears the lip of the eave without a second visible bend. The offset
  // tapers to zero where the straight section enters the fuse box.
  const elbow = vertices.length;
  // End the taper on the lid. Extending it inside the case let the lifted
  // front of the tube stick out through the face just below the top edge.
  line("solar",[point(my+halfHeight,.06),point(2.325,.06),point(2.364,.057),point(2.4,.046),
    point(2.43,.027),point(2.454,-.003),point(2.556,-.164)],.112);
  for (let i=elbow; i<vertices.length; i+=9) {
    if (vertices[i+1]<2) continue;
    vertices[i] -= .218;
    vertices[i+1] += .09;
    vertices[i+2] += .218;
  }
  line("home", [[mx,my+.037,.06],[5.018,my+.037,.06]],.098,halfWidth);
  // Both pack fronts stand equally far out from the wall, hiding the same
  // extra length of pipe. Taking the difference cancels that overlap and
  // gives both parallel lines one scale, so their heads travel abreast.
  const spacing = (pack2X+pack2Width/2)-(pack1X+pack1Width/2);
  const packScale = routes.pack1 > routes.pack2 ? (routes.pack1-routes.pack2)/spacing : 1;
  line("pack1", [[mx,1.414,.06],[pack1X,1.414,.06]],.09,halfWidth,packScale);
  line("pack2", [[mx,1.264,.06],[pack2X,1.264,.06]],.09,halfWidth,packScale);
  const bend = [point(1.02,.06),point(.2,.06)];
  for (let i=1; i<=10; i++) {
    const a = i*Math.PI/20;
    bend.push(point(.2-.167*Math.sin(a),.227-.167*Math.cos(a)));
  }
  line("grid", [...bend,point(.033,5.18)],.129,1.02-(my-halfHeight));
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
  box("slab",[3.62,-.025,-3.02],[6.8,.05,5.98]);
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
  curve([wx-.84,.095,cableZ+1.04],[.84,.65,carZ-1.22],[.67,.65,carZ-.88]);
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
  function ring(rear,y,w,front,shoulder=0) {
    const points = [];
    for (const side of [-1,1]) {
      const flank = [[0,0],[.005,.27],[.019,.49],[.042,.66],[.071,.776],[.107,.852],
        [.152,.912],[.209,.953],[.282,.98],[.371,.995],[.5,1],[(front-rear)*.64,1],
        [front-rear-.31,.96],[front-rear-.09,.81],[front-rear,.55]];
      for (const [x,z] of side<0 ? flank : flank.reverse())
        if (z || side<0) points.push([rear+x,y+shoulder*z**4,carZ+side*z*w]);
    }
    return points;
  }
  const sections = [ring(.585,.155,.815,4.97)], paints = [];
  function band(material,...shape) {
    paints.push(material);
    sections.push(ring(...shape));
  }
  // Tuck the lower diffuser up into the bumper, with a thin painted lip.
  band("rubber",.446,.205,.923,5.06,-.024);
  band("valance",.389,.272,.957,5.08,-.061);
  band("valance",.369,.356,.971,5.11,-.103);
  band("valance",.365,.378,.975,5.11,-.104);
  band("pearl",.361,.402,.982,5.12,-.102);
  band("pearl",.361,.45,.988,5.13,-.065);
  band("pearl",.381,.492,.992,5.13,-.033);
  band("pearl",.426,.534,.991,5.13,-.006);
  band("pearl",.463,.587,.982,5.11,.012);
  band("pearl",.474,.658,.977,5.09,.026);
  band("pearl",.449,.727,.974,5.07,.033);
  band("pearl",.407,.773,.976,5.06,.036);
  // The lamp wraps up over the haunches, under the kick of the deck lid.
  band("tail",.385,.806,.978,5.05,.033);
  band("tail",.378,.853,.975,5.04,.026);
  band("pearl",.371,.878,.969,5.03,.02);
  band("pearl",.387,.899,.957,5.02,.014);
  band("pearl",.451,.905,.943,4.99,.018);
  band("pearl",.574,.909,.923,4.59,.036);
  band("pearl",.68,.935,.902,4.22,.049);
  // A continuous sweep of glass from the hatch into the roof.
  band("canopy",.791,.981,.874,4.07,.045);
  band("canopy",1.022,1.11,.827,3.85,.019);
  band("canopy",1.269,1.232,.792,3.6,-.012);
  band("canopy",1.544,1.326,.75,3.37,-.042);
  band("canopy",1.836,1.379,.71,3.11,-.053);
  band("canopy",2.102,1.398,.68,2.95,-.049);
  const count = sections[0].length;
  function bodyVertex(row,i,paint) {
    const points = sections[row];
    const p = points[i], across = sub(points[(i+1)%count],points[(i+count-1)%count]);
    const before = sections[row-1], after = sections[row+1];
    const incoming = before && unit(sub(p,before[i])), outgoing = after && unit(sub(after[i],p));
    const along = incoming && outgoing ? add(incoming,outgoing) : incoming || outgoing;
    vertex(p,unit(cross(along,across)),paint,p[2]-carZ,p[1]);
  }
  paints.forEach((paint,row) => {
    const start = vertices.length/9;
    for (let i=0; i<count; i++) {
      bodyVertex(row,i,paint);
      bodyVertex(row+1,i,paint);
      const a = start+2*i, b = start+2*((i+1)%count);
      indices.push(a,a+1,b,b,a+1,b+1);
    }
  });
  face("pearl",sections.at(-1),Y);
  for (const z of [-.48,-.22,.22,.48]) box("rubber",[.487,.237,carZ+z],[.152,.097,.021],.005);
  for (const side of [-1,1]) {
    for (const x of [1.091,4.23]) {
      const hub = [x,.35,carZ+side*.883];
      const rim = (i,d,r=.35) => add(hub,[r*Math.cos(i*Math.PI/12),r*Math.sin(i*Math.PI/12),side*d]);
      for (let i=0; i<24; i++) {
        const a = rim(i,.129), b = rim(i+1,.129);
        face("rubber",[a,b,rim(i+1,-.129),rim(i,-.129)],sub(a,hub));
        face("rubber",[a,b,add(hub,[0,0,side*.129])],mul(Z,side));
        face("alloy",[rim(i,.131,.27),rim(i+1,.131,.27),rim(i+1,.131,.255),rim(i,.131,.255)],mul(Z,side));
        if (i%3===0) face("alloy",[rim(i,.131,.255),rim(i+1,.131,.255),rim(i+2,.131,.06),
          rim(i,.131,.06)],mul(Z,side));
      }
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), interior };
}
