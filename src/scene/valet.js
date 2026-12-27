// The car's coming and going when another is chosen for the garage: its charging cable is unplugged and put back on the
// wall box, the car reverses out, stops to look, and leaves the picture; the other drives in, brakes to its place and is
// plugged in. Speeds, not a timeline: whatever is chosen meanwhile, the car on the move brakes first and then goes the
// other way. Metres, seconds and radians; x runs from the garage's door inwards, 0 where the car parks.

// How hard it pulls away and brakes (m/s²), and how fast it goes: out through the door, away down the drive, and in.
const PULL = 1.35, BRAKE = 2.7, SPEED_OUT = 1.6, SPEED_AWAY = 4.2, SPEED_IN = 2.7;
// Where it stops to look before it backs out onto the drive, its tail clear of the door.
export const LOOK_AT = -1.15;
// Foot on the brake: before the gear goes in and before it sets off, for the look, to turn round, and once parked.
const SHIFT = .3, SET_OFF = .75, LOOK = .55, TURN_ROUND = .6, HOLD = .8;
const EMPTY = .45;  // the drive, between the two cars
// The cable: how long its pulses are given to fade before it is touched, and its way between the car and the wall box.
const FADE = .6, CABLE = 1.5;
// The body on its springs: how far it leans for each m/s² (nose down as it brakes going in, tail down as it brakes
// going out), how fast it rocks (radians a second) and how soon that dies away.
const LEAN = .0092, ROCK = 8.2, DAMP = .3;
// The lamps are LEDs: how fast they come on and go off.
const LAMP_ON = .05, LAMP_OFF = .11;
const STEP = 1/120;

// look: the car and its paint, { car, ... }. Only another car sets it going: a new paint goes on the one that is there,
// or on the one to come. radius(car): its wheels', which turn as it drives.
export function carValet(look, radius) {
  let wanted = look, busy = false;
  let at = "in";  // its place, "road" (on its way) or "away" (the picture without a car)
  let x = 0, v = 0, lean = 0, rocking = 0, spin = 0, plug = 1;
  let waited = 0, wait = 0;  // how long it has stood, and how long it is to stand
  let foot = false, reverse = false, looked = false;
  const lamps = [0,0];
  const leaving = () => look.car!==wanted.car;
  const stand = seconds => { waited = 0; wait = seconds; };

  // How its speed changes on the way to a place, no faster than top and stopping there.
  function towards(to, top) {
    const left = Math.max(Math.abs(to-x),1e-4), way = Math.sign(to-x) || 1, speed = v*way;
    if (speed<0) return way*BRAKE;  // still going the other way
    const needed = speed*speed/(2*left);  // to stop there from here
    if (needed>=BRAKE) return -way*Math.min(needed,BRAKE*1.4);
    return speed<top ? way*PULL : 0;
  }
  function drive(dt) {
    const out = leaving(), check = out && !looked && x>LOOK_AT, to = check ? LOOK_AT : out ? -1e3 : 0;
    const push = towards(to,check ? SPEED_OUT : out ? SPEED_AWAY : SPEED_IN), before = v;
    foot = push*v<0;
    v += push*dt;
    if (before*v<0 || foot && Math.abs(v)<.03) v = 0;
    x += v*dt;
    spin -= v*dt/radius(look.car);
    if (v) reverse = v<0;
    else if (Math.abs(to-x)>.03) stand(TURN_ROUND);
    else {
      x = to;
      if (out) { looked = true; stand(LOOK); }
      else { at = "in"; reverse = false; stand(HOLD); }
    }
    return push;
  }
  // One step. Returns whether anything is still to come.
  function step(dt, { open, ready, cable, away }) {
    const out = leaving();
    let push = 0;
    waited += dt;
    foot = false;
    if (at==="away") {
      look = wanted;
      if (waited<wait || !ready) return true;
      at = "road";
      x = -away;
      v = SPEED_IN;
      stand(0);
    } else if (at==="road") {
      if (waited<wait) {
        foot = true;
        if (waited>=SHIFT) reverse = out;
      } else push = drive(dt);
      if (out && x<=-away) {
        at = "away";
        v = push = lean = rocking = lamps[0] = lamps[1] = 0;
        foot = reverse = false;
        stand(EMPTY);
      }
    } else if (!out) {
      foot = waited<wait;
      if (!foot) plug = cable ? Math.min(1,plug+dt/CABLE) : 1;
    } else if (!open) waited = 0;
    else {
      if (waited>=FADE) plug = cable ? Math.max(0,plug-dt/CABLE) : 0;
      if (!plug) { at = "road"; looked = false; stand(SET_OFF); }
    }
    rocking += (ROCK*ROCK*(LEAN*push-lean)-2*DAMP*ROCK*rocking)*dt;
    lean += rocking*dt;
    [foot,reverse].forEach((on,i) => { lamps[i] += (+on-lamps[i])*(1-Math.exp(-dt/(on ? LAMP_ON : LAMP_OFF))); });
    return at!=="in" || leaving() || plug<1 || Math.abs(lean)+Math.abs(rocking)/ROCK>2e-4 || Math.max(...lamps)>.004;
  }
  // At once in its place, as chosen: nothing seen of the way there.
  function settle() {
    look = wanted;
    at = "in";
    busy = foot = reverse = false;
    x = v = lean = rocking = lamps[0] = lamps[1] = 0;
    plug = 1;
    stand(0);
  }
  return {
    settle,
    // What is to be in the garage. Returns whether that has it on its way.
    want(next) {
      const was = leaving();
      wanted = next;
      if (!leaving()) look = next;
      else if (!busy || !was && at==="in") { busy = true; stand(0); }
      return busy;
    },
    // dt: seconds since the last; open: whether the shutter is up; ready: whether the car to come can be drawn; cable:
    // whether there is one; away: how far out a car has left the picture (metres). Returns whether it is still on its way.
    drive(dt, place) {
      for (let left = Math.min(dt,.25); busy && left>1e-6; left -= STEP) if (!step(Math.min(left,STEP),place)) settle();
      return busy;
    },
    get busy() { return busy; },
    // The car that is there now, and whether the cable is in it, to stay.
    get look() { return look; },
    get charging() { return !busy || at==="in" && !leaving() && plug===1; },
    get plug() { return plug; },
    // How far it has driven, how its body leans (nose up is +) and how far its wheels have turned.
    get ride() { return [x,lean,spin]; },
    // Its brake and reverse lamps, 0 to 1.
    get lamps() { return [...lamps]; },
  };
}
