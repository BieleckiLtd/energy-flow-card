// Metres, +Y up. The origin is the foot of the garage's near corner.
// Colours are sRGB under the overcast sky. Both finishes share the same mesh.
export const finishes = {
  wall:     [0x18191c, 0xdedfe3],
  reveal:   [0x1e1f22, 0xa5a7ae],
  roof:     [0x393a3d, 0x828590],
  edge:     [0x292a2d, 0x54575d],
  recess:   [0x0d0e11, 0x393c43],
  shutter:  [0x292a2d, 0xd3d5db],
  door:     [0x454649, 0x85888c],
  porch:    [0xffdaa1, 0xffe8bc],
  frame:    [0x101217, 0x22262c],
  glass:    [0x1e2736, 0x34435a],
  enamel:   [0x27282d, 0x343539],
  face:     [0x202126, 0x272a31],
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

export function houseMesh() {
  // Each face has its own UVs, including a full 0..1 rectangle for each module.
  const vertices = [], indices = [], materials = Object.keys(finishes);
  function vertex(p, n, material, u, v) {
    const index = vertices.length / 9;
    vertices.push(...p, ...n, u, v, materials.indexOf(material));
    return index;
  }
  function face(material, points, normal) {
    const [a,b,c] = points;
    const n = unit(cross(sub(b,a), sub(c,a)));
    const flip = normal && dot(n, normal) < 0;
    const start = vertices.length / 9;
    points.forEach((p, i) => vertex(p, flip ? mul(n,-1) : n, material, +(i===1 || i===2), +(i>=2)));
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
  // the angle bisector. U counts metres, including around the eave and foot.
  function line(material, path, width = .112, thickness = .06) {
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
      if (!i) face(material,section,mul(tangent,-1));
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
      if (!outgoing) face(material,section,tangent);
      previous = section;
    });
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
      const corners = [[l,bottom],[r,bottom],[r,top],[l,top]];
      corners.forEach(([u,y],i) => {
        const [v,z] = corners[(i+1)%4];
        face("reveal",[at(u,y),at(v,z),at(v,z,depth),at(u,y,depth)],
          sub(at(centre,bottom+h/2),at(u,y)));
      });
      panel(l,r,bottom,top,depth,"recess");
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

  function rollerDoor(part,w,h) {
    for (let i=0; i<21; i++) part("shutter",0,.092+i*.101,.187,w-.146,.101,.036);
    for (const s of [-1,1]) part("edge",s*(w-.098)/2,(h-.094)/2,.106,.098,h-.094,.118,.007);
    part("metal",0,.038,.159,w-.16,.044,.05,.006);
    part("recess",0,h-.047,.134,w,.094,.118,.006);
  }
  // Each gable shares a centreline with its roof.
  const garage = -3.02, house = -7.68;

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
    {centre:garage,bottom:0,width:4.84,height:2.252,insert:rollerDoor},
  ],[
    {centre:6.02,bottom:.65,width:1.88,height:1.45,insert:windowFrame},
  ]);
  const entrance = -7.33;
  building(.34,4.88,house,[
    {centre:-9.43,bottom:.849,width:1.569,height:1.304,insert:windowFrame},
    {centre:entrance,bottom:.136,width:1.126,height:2.08,insert:entryDoor},
  ]);

  // Only the small canopy and the two steps extend beyond the house.
  box("edge",[.023,2.256,entrance],[.653,.079,1.401],.009);
  box("porch",[-.16,2.212,entrance],[.042,.012,.803]);
  box("edge",[.067,.097,entrance],[.588,.078,1.277],.009);
  box("trim",[-.088,.031,entrance],[.89,.062,1.474],.009);

  // Solar string, home supply, two storage circuits and the service entrance.
  const mx = 3.08, my = 1.292;
  const point = (y,z) => [mx,y,z];
  // Lift the elbow towards the dimetric camera along its viewing direction.
  // It clears the lip of the eave without a second visible bend. The offset
  // tapers to zero where the straight section enters the fuse box.
  const elbow = vertices.length;
  line("solar",[point(2.556,-.164),point(2.454,-.003),point(2.43,.027),point(2.4,.046),
    point(2.364,.057),point(2.325,.06),point(1.51,.06)]);
  for (let i=elbow; i<vertices.length; i+=9) {
    if (vertices[i+1]<2) continue;
    vertices[i] -= .218;
    vertices[i+1] += .09;
    vertices[i+2] += .218;
  }
  line("home", [[mx,my+.037,.06],[5.018,my+.037,.06]],.098);
  line("pack1", [[mx,1.414,.06],[.84,1.414,.06]],.09);
  line("pack2", [[mx,1.264,.06],[2.00,1.264,.06]],.09);
  const bend = [point(1.02,.06),point(.2,.06)];
  for (let i=1; i<=10; i++) {
    const a = i*Math.PI/20;
    bend.push(point(.2-.167*Math.sin(a),.227-.167*Math.cos(a)));
  }
  line("grid", [...bend,point(.033,5.18)],.129);
  box("metal",[mx,my,.055],[.324,.658,.11],.009);
  // Low domed push button, lit by the same environment as the fuse box.
  const tip = vertex(point(my-.19,.137),Z,"nickel",0,0);
  for (let i=0; i<20; i++) {
    const a = i*Math.PI/10, dx = Math.cos(a), dy = Math.sin(a);
    vertex([mx+dx*.052,my-.19+dy*.052,.111],unit([dx,dy,.82]),"nickel",0,0);
    indices.push(tip,tip+1+i,tip+1+(i+1)%20);
  }

  function battery(x,h,w,led) {
    box("recess",[x,h/2+.022,.064],[w-.08,h-.094,.13],.025);
    box("enamel",[x,h/2+.022,.171],[w,h,.211],.025);
    box("face",[x,h/2+.022,.279],[w-.032,h-.038,.018],.007);
    const left = x-w/2, bottom = .055, top = h-.045;
    box("recess",[left,(bottom+top)/2,.175],[.016,top-bottom+.035,.141],.005);
    // Only the diffuser emits. One UV interval from bottom to top, with
    // the bevels and reveal on the separate non-emissive backing.
    const at = (y,z) => [left-.011,y,z];
    face(led,[at(bottom,.123),at(top,.123),at(top,.227),at(bottom,.227)],[-1,0,0]);
  }
  battery(.84,1.47,.826,"led1");
  battery(2.00,1.311,.769,"led2");
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}
