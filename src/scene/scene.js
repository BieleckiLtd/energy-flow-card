import { houseMesh, finishes } from "./model.js";
import { ARC, screenVertex, environment, optics, shadowVertex, depthOnly } from "./shaders.js";
import { vertex, surface } from "./surfaces.js";
import { catalogue, starView, starVertex, starFragment } from "./stars.js";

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
function smooth(a,b,x) {
  const v = saturate((x-a)/(b-a));
  return v*v*(3-2*v);
}
const looks = { // cloud cover, direct visibility, rain
  clear: [0,1,0], partly: [.54,.72,0], cloudy: [1,.065,0],
  fog: [.89,0,0], drizzle: [.95,.02,.22], rain: [1,0,.52],
  heavy: [1,0,.86], storm: [1,0,1], snow: [.97,.09,0],
};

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

function uniforms(state) {
  const { weather, light, battery1, battery2, sky } = state;
  const [cover,visibility,wet] = looks[weather] ?? looks.cloudy;
  const sun = sky?.sun ?? defaults.sky.sun;
  const moon = sky?.moon ?? { altitude:-90, progress:0 };
  const solar = body(sun), lunar = body(moon);
  const level = pack => saturate((pack?.soc ?? 0)/100);
  return {
    ...(sky?.horizon && starView(sky)),
    twinkle: 1-smooth(.05,.4,cover), snowfall: state.snowfall ?? 1,
    cover, wet, storm: +(weather==="storm"), fog: +(weather==="fog"), snow: +(weather==="snow"),
    day: smooth(-12,12,sun.altitude), dusk: smooth(-12,-3,sun.altitude)*(1-smooth(-2,9,sun.altitude))*(1-wet*.74),
    source: solar.direction, east: solar.east, sun: visibility*smooth(-.27,5,sun.altitude),
    lunar: lunar.direction, moon: [0,0,moon.illuminated ?? 0,radians(moon.tilt ?? 0)],
    bodies: [solar,lunar],  // placed on the arc for each frame's shape (frameValues)
    moonlight: visibility*(1-smooth(-8,0,sun.altitude))*smooth(-.27,2,moon.altitude),
    light: +light, colours: Object.values(finishes).flatMap(pair => [16,8,0].map(shift => ((pair[+light]>>shift)&255)/255)),
    charge: [level(battery1),level(battery2)], storage: [battery1?.power ?? 0,battery2?.power ?? 0],
    power: [state.solar ?? 0,state.home ?? 0,state.grid ?? 0],
  };
}

// At rest the 45° bearing gives X and Z identical projected lengths. Moving
// the camera also moves the mirrored viewpoint and the panel reflection rays.
function orient(values, bearing, elevation) {
  const a = radians(bearing), b = radians(elevation);
  const sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
  values.right = [ca,0,sa];
  values.up = [sa*sb,cb,-ca*sb];
  values.eye = [-sa*cb,sb,ca*cb];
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

function renderer(gl, { lunar, stars }) {
  const house = program(gl,vertex,surface);
  const sky = program(gl,screenVertex,environment);
  const starlight = program(gl,starVertex,starFragment);
  const overlay = program(gl,screenVertex,optics);
  const shadow = program(gl,shadowVertex,depthOnly);
  const mesh = houseMesh();
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,mesh.vertices,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.indices,gl.STATIC_DRAW);
  for (const [i,count,offset] of [[0,3,0],[1,3,3],[2,2,6],[3,1,8]]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,count,gl.FLOAT,false,36,offset*4);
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
  let lastSun;
  function updateShadow(values) {
    // Static geometry. Cloud drift, pulses and charge changes reuse this map.
    if (!values.sun || lastSun?.every((v,i) => v===values.source[i])) return;
    lastSun = values.source;
    gl.bindFramebuffer(gl.FRAMEBUFFER,sunBuffer);
    gl.viewport(0,0,1024,1024);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.3,2);
    gl.bindVertexArray(vao);
    shadow(values);
    gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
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
  function drawHouse(values,pass) {
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.frontFace(pass>0 ? gl.CCW : gl.CW);
    gl.bindVertexArray(vao);
    values.pass = pass;
    house(values);
    gl.drawElements(gl.TRIANGLES,mesh.indices.length,gl.UNSIGNED_SHORT,0);
    gl.bindVertexArray(null);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DEPTH_TEST);
  }
  return values => {
    const [w,h] = values.size;
    updateShadow(values);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    // Whole 8-texel blocks keep the first three mip levels aligned.
    const scale = Math.min(.65,512/w,384/h);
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
    drawHouse(values,-1);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,resolved);
    gl.blitFramebuffer(0,0,rw,rh,0,0,rw,rh,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.viewport(0,0,w,h);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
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
    drawHouse(values,1);
    if (values.wet || values.snow*values.snowfall || values.sun>.4) {
      if (values.sun>.4) gl.blendFunc(gl.ONE,gl.ONE);
      overlay(values);
      gl.drawArrays(gl.TRIANGLES,0,3);
      if (values.sun>.4) gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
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
  let yaw = 0, pitch = 0, aimX = 0, aimY = 0, lastMotion = 0;
  sceneAssets().then((a) => {
    if (gone) return;
    loaded = a;
    if (!gl.isContextLost()) draw = renderer(gl,a);
    refresh();
  });
  function aim(x,y) {
    aimX = x;
    aimY = y;
    if (!frame && (yaw!==x || pitch!==y)) frame = requestAnimationFrame(render);
  }
  function centre() { aim(0,0); }
  function follow(event) {
    if (event.pointerType!=="mouse" || still.matches || state.orbit===false) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = saturate((event.clientX-rect.left)/rect.width);
    const y = saturate((event.clientY-rect.top)/rect.height);
    aim(3.2*(1-2*x),1.65*(1-2*y));
  }
  // The camera and the picture's size into the uniforms, ready to draw.
  function frameValues() {
    orient(values,45+yaw,state.elevation+pitch);
    values.clock = time;
    values.size = [canvas.width,canvas.height];
    // Ease from the card's close crop to a view centred on both buildings.
    const aspect = canvas.width/canvas.height;
    values.skyShift = [-.36*radians(yaw)/(1.204*aspect),-.36*radians(pitch)];
    const wide = smooth(1170/1408,1.405,aspect);
    const [solar,lunar] = values.bodies;
    values.arc = arcFor(wide);
    values.disc = skyPoint(values.arc,solar.az,solar.s);
    [values.moon[0],values.moon[1]] = skyPoint(values.arc,lunar.az,lunar.s);
    values.width = state.width ?? Math.max(10.05,aspect*(11.83-.56*wide));
    values.target = state.target ?? [3.55,2.36,-5.33*wide];
  }
  function render(now) {
    frame = 0;
    if (!visible || document.hidden || still.matches) {
      yaw = pitch = aimX = aimY = lastMotion = 0;
    }
    if (!draw || !visible || document.hidden || gl.isContextLost() || !canvas.width) return;
    const orbiting = yaw!==aimX || pitch!==aimY;
    if (orbiting) {
      // Exponential easing is independent of input and display refresh rates.
      const dt = lastMotion ? now-lastMotion : 16;
      const blend = 1-Math.exp(-dt/115);
      yaw += (aimX-yaw)*blend;
      pitch += (aimY-pitch)*blend;
      if (Math.abs(aimX-yaw)+Math.abs(aimY-pitch)<.012) {
        yaw = aimX;
        pitch = aimY;
      }
    }
    lastMotion = yaw===aimX && pitch===aimY ? 0 : now;
    const flowing = values.power.some(w => Math.abs(w)>=50) || values.storage.some(w => Math.abs(w)>=50);
    // A clear night keeps going for the stars' twinkle.
    const starry = !!values.horizon && values.day<.52 && values.twinkle>0;
    const moving = !still.matches && state.animate!==false && (flowing || values.cover>0 || starry);
    if (moving || lastMotion) frame = requestAnimationFrame(render);
    const fps = flowing || values.wet || values.snow ? 24 : starry ? 15 : 8;
    if (!orbiting && last && now-last<1000/fps-1) return;
    if (moving && last) time += Math.min(.2,(now-last)/1000);
    last = now;
    frameValues();
    draw(values);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last = 0;
    frame = requestAnimationFrame(render);
  }
  function resize() {
    const {width,height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(devicePixelRatio,2.5,Math.sqrt(2200000/(width*height)));
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    refresh();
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
  listen(pointer,"pointercancel",centre);
  listen(window,"blur",centre);
  listen(document,"visibilitychange",refresh);
  listen(still,"change",refresh);
  listen(canvas,"webglcontextlost",e => { e.preventDefault(); draw = null; });
  listen(canvas,"webglcontextrestored",() => { if (loaded) draw = renderer(gl,loaded); resize(); });
  return {
    get ready() { return !!draw; },
    update(patch) { Object.assign(state,patch); values = uniforms(state); refresh(); },
    // Draws a frame now and copies it into a 2D context, for what is laid over the scene (the drops on the glass
    // refract it). The drawing buffer is only good until the frame is shown, so it is drawn and copied at once.
    capture(context, width, height) {
      if (!draw || gl.isContextLost() || !canvas.width) return false;
      frameValues();
      draw(values);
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
