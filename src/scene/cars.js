import { Y, Z, add, sub, mul, unit, dot, cross } from "./vectors.js";

// The cars that park in the garage, nose in: metres; X runs from the tail to the nose, z from the centreline.
//
// A body is a net of points on its surface, a box's worth of faces: the tail, the flank, the top and the nose. Rows go
// up from its foot (0) over the waist (5, 6) to the edge of the roof (10); columns run forward along the flank from the
// tail's corner (0) to the nose's (8), each row its places along, its heights and its half widths. tail, nose: the
// centreline up the tail and down the nose, by row; top: over the top by column, between those two. crisp: edges kept
// sharp, [row, how sharp] across the tail and [row, column, how sharp] along the flank. A smooth skin is then drawn
// through it all (skinOf). snug: how many times it is drawn closer to the net's points; fewer leave it fairer, without a
// ripple. track: how far out the wheels' faces stand. arch: what the lips round the wheels are made of, and how broad.
// plug: where the charging plug sits on the flank: x, y and how far out. beams: the same of its two front lamps.
export const cars = {
  // An electric SUV with a falling roof, 4.6 m long, 1.95 m wide and 1.65 m high.
  suv: {
    beams: [4.86,.84,.72],
    snug: 12, track: .955, rearAxle: 1.1, frontAxle: 4.02, wheelRadius: .39, archRadius: .43, plug: [1.03,.90,.96],
    foot: .225, sill: .370, arch: ["cladding",1], mirror: [3.42,1.228,.945], boxes: [[[.33,0,.99],[4.92,1.17]],[[.85,1.17,.76],[3.5,1.64]]],
    crisp: { tail: [[2,1],[5,1],[9,2],[10,2]], flank: [[5,1,1],[5,2,1],[5,3,1],[10,1,1],[2,1,1]] },
    rows: [
      // x along the flank                               height                                              half width
      [[.700,.86,1.25,1.85,2.60,3.30,3.95,4.34,4.63], [.225,.225,.225,.225,.225,.225,.225,.225,.225], [.790,.850,.868,.868,.868,.868,.868,.850,.700]],
      [[.575,.80,1.25,1.85,2.60,3.30,3.95,4.36,4.72], [.360,.360,.360,.360,.360,.360,.360,.360,.360], [.845,.918,.935,.898,.888,.898,.932,.910,.760]],
      [[.520,.78,1.25,1.85,2.60,3.30,3.95,4.38,4.77], [.530,.530,.530,.530,.530,.530,.530,.520,.510], [.868,.948,.966,.912,.900,.914,.957,.935,.790]],
      [[.520,.77,1.25,1.85,2.60,3.30,3.95,4.38,4.78], [.720,.720,.720,.720,.720,.720,.720,.700,.680], [.868,.957,.986,.918,.902,.920,.968,.940,.800]],
      [[.545,.77,1.25,1.85,2.60,3.30,3.95,4.37,4.77], [.920,.920,.920,.910,.900,.895,.885,.850,.805], [.858,.956,.993,.945,.926,.940,.967,.930,.780]],
      [[.540,.78,1.25,1.85,2.60,3.30,3.95,4.35,4.75], [1.083,1.088,1.080,1.060,1.040,1.025,1.010,.960,.885], [.848,.943,.982,.948,.932,.940,.948,.900,.720]],
      [[.655,.92,1.33,1.87,2.60,3.30,3.90,4.32,4.73], [1.165,1.180,1.177,1.158,1.138,1.120,1.075,1.015,.925], [.752,.862,.917,.914,.905,.904,.895,.840,.660]],
      [[.905,1.13,1.46,1.95,2.58,3.16,3.84,4.30,4.70], [1.322,1.340,1.342,1.333,1.320,1.285,1.115,1.045,.940], [.692,.768,.812,.820,.815,.800,.830,.760,.600]],
      [[1.090,1.31,1.60,2.05,2.56,3.02,3.78,4.28,4.66], [1.450,1.476,1.493,1.500,1.488,1.435,1.145,1.065,.950], [.645,.692,.722,.730,.726,.712,.755,.660,.530]],
      [[1.078,1.33,1.66,2.10,2.57,2.98,3.74,4.27,4.60], [1.492,1.528,1.550,1.559,1.548,1.485,1.165,1.080,.960], [.622,.654,.680,.690,.686,.670,.690,.590,.450]],
      [[1.072,1.35,1.70,2.13,2.58,2.95,3.71,4.26,4.52], [1.524,1.562,1.586,1.597,1.584,1.514,1.180,1.090,.966], [.592,.606,.624,.632,.628,.610,.620,.520,.360]],
    ],
    tail: [[.545,.225],[.400,.360],[.328,.540],[.366,.705],[.402,.920],[.350,1.083],[.500,1.178],[.790,1.345],[1.070,1.492],[.972,1.518],[.960,1.553]],
    nose: [[4.74,.225],[4.85,.360],[4.91,.520],[4.92,.680],[4.91,.830],[4.895,.890],[4.870,.935],[4.835,.965],[4.790,.985],[4.730,1.003],[4.660,1.022]],
    top: [[1.33,1.612],[1.72,1.638],[2.14,1.648],[2.58,1.630],[2.98,1.555],[3.72,1.208],[4.26,1.128]],
  },
  // Long-wheelbase people carrier. The roof is nearly level, with a single rake from the
  // front doors to the short bonnet and a shoulder pressed along the sliding doors.
  mpv: {
    beams: [5.578,.716,.758], fullDetail: true, turbine: true, mirrorHousing: true, smoothApron: true, shadow: [2.99,2.47,.925],
    snug: 4, track: .955, rearAxle: 1.36, frontAxle: 4.54, wheelRadius: .380, archRadius: .421, plug: [1.41,.968,.988],
    foot: .194, sill: .237, arch: ["pearl",.384], mirror: [4.040,1.397,.962],
    boxes: [[[.34,0,1.01],[5.64,1.27]],[[.42,1.27,.94],[4.84,1.61]],[[.46,1.61,.86],[4.22,1.93]]],
    crisp: { tail: [[1,1],[2,1],[4,1],[5,1],[6,1],[8,1],[9,2],[10,1]], flank: [[2,1,1],[5,1,1],[5,2,1],[5,3,1],[5,4,1],[5,5,1],[5,6,1],[5,7,1],[10,1,1]] },
    rows: [
      [[.539,.82,1.36,2.03,2.95,3.73,4.54,5.12,5.45], [.194,.194,.194,.194,.194,.194,.194,.194,.194], [.836,.907,.913,.912,.910,.912,.919,.893,.831]],
      [[.469,.76,1.36,2.03,2.95,3.73,4.54,5.14,5.49], [.308,.302,.296,.296,.296,.296,.296,.296,.292], [.881,.953,.980,.972,.970,.973,.984,.962,.867]],
      [[.438,.73,1.36,2.03,2.95,3.73,4.54,5.15,5.50], [.485,.480,.480,.480,.480,.480,.480,.480,.466], [.886,.976,1.005,.967,.955,.964,1.003,.981,.886]],
      [[.449,.73,1.36,2.03,2.95,3.73,4.54,5.15,5.49], [.739,.739,.735,.735,.735,.735,.735,.735,.719], [.896,.982,1.009,.971,.959,.973,1.008,.990,.884]],
      [[.450,.73,1.36,2.03,2.95,3.73,4.54,5.13,5.44], [.979,.974,.969,.966,.963,.960,.950,.936,.920], [.899,.982,.992,.977,.971,.978,.996,.983,.871]],
      [[.441,.73,1.36,2.03,2.95,3.73,4.54,5.11,5.405], [1.176,1.178,1.178,1.174,1.170,1.161,1.147,1.118,1.080], [.893,.984,1.000,.998,.996,.998,1.000,.972,.881]],
      [[.458,.74,1.36,2.03,2.95,3.73,4.54,5.075,5.385], [1.322,1.331,1.335,1.336,1.333,1.326,1.317,1.226,1.113], [.870,.958,.974,.973,.971,.971,.966,.933,.856]],
      [[.500,.77,1.37,2.03,2.95,3.70,4.38,5.02,5.351], [1.550,1.555,1.563,1.568,1.567,1.552,1.468,1.267,1.137], [.850,.927,.942,.943,.943,.940,.927,.891,.827]],
      [[.564,.81,1.39,2.04,2.95,3.66,4.25,4.96,5.317], [1.748,1.761,1.777,1.790,1.794,1.757,1.591,1.285,1.146], [.819,.886,.895,.902,.903,.898,.884,.855,.797]],
      [[.490,.79,1.37,2.04,2.95,3.64,4.15,4.89,5.27], [1.791,1.808,1.826,1.841,1.845,1.815,1.670,1.301,1.163], [.796,.852,.866,.870,.870,.870,.843,.822,.756]],
      [[.474,.78,1.36,2.04,2.95,3.62,4.08,4.83,5.214], [1.824,1.851,1.865,1.881,1.891,1.865,1.735,1.329,1.189], [.750,.803,.819,.820,.822,.817,.800,.779,.710]],
    ],
    tail: [[.422,.194],[.353,.302],[.354,.460],[.390,.739],[.380,.979],[.342,1.176],[.366,1.322],[.414,1.553],[.476,1.757],[.370,1.808],[.378,1.856]],
    nose: [[5.592,.194],[5.636,.290],[5.636,.472],[5.640,.727],[5.623,.891],[5.543,1.041],[5.537,1.104],[5.521,1.142],[5.496,1.166],[5.452,1.194],[5.387,1.199]],
    top: [[.78,1.887],[1.36,1.903],[2.04,1.919],[2.95,1.926],[3.62,1.912],[4.19,1.811],[5.073,1.316]],
  },
  // Five-door city car, 3.97 m long. Short overhangs, a nearly upright hatch under a projecting lip
  // and a high, flat roof. The shoulders flare out above the two wheels.
  hatchback: {
    beams: [4.24,.71,.61], fullDetail: true, bonnet: [3.28,4.17], aero: true, shadow: [2.30,1.74,.81],
    snug: 7, track: .865, rearAxle: 1.04, frontAxle: 3.59, wheelRadius: .332, archRadius: .365, plug: [1.17,.832,.898],
    foot: .158, sill: .242, arch: ["gloss",.46], mirror: [3.02,1.082,.844], boxes: [[[.32,0,.90],[4.30,1.04]],[[.59,1.04,.72],[3.29,1.49]]],
    crisp: { tail: [[2,1],[3,1],[5,2],[6,1],[8,1],[9,2],[10,2]], flank: [[2,1,1],[5,1,1],[5,2,1],[5,3,1],[10,1,1],[10,2,1]] },
    rows: [
      [[.575,.72,1.06,1.64,2.28,2.91,3.56,3.92,4.10], [.158,.158,.158,.158,.158,.158,.158,.158,.158], [.728,.774,.800,.793,.788,.790,.800,.770,.653]],
      [[.495,.69,1.06,1.64,2.28,2.91,3.56,3.94,4.17], [.267,.267,.267,.267,.267,.267,.267,.267,.267], [.780,.842,.865,.822,.816,.825,.864,.813,.705]],
      [[.440,.66,1.06,1.64,2.28,2.91,3.56,3.95,4.18], [.410,.410,.410,.410,.410,.410,.410,.405,.388], [.803,.871,.890,.838,.826,.840,.883,.846,.737]],
      [[.455,.66,1.06,1.64,2.28,2.91,3.56,3.95,4.18], [.594,.594,.594,.590,.590,.590,.586,.565,.532], [.807,.885,.906,.854,.842,.855,.899,.851,.740]],
      [[.480,.67,1.06,1.64,2.28,2.91,3.56,3.94,4.16], [.810,.803,.798,.780,.770,.764,.762,.730,.686], [.798,.881,.906,.866,.850,.861,.896,.829,.700]],
      [[.530,.73,1.09,1.64,2.28,2.91,3.56,3.91,4.11], [1.015,1.018,1.010,.982,.953,.934,.936,.875,.791], [.762,.839,.878,.859,.843,.845,.864,.799,.647]],
      [[.605,.81,1.14,1.67,2.28,2.91,3.49,3.87,4.08], [1.073,1.079,1.070,1.044,1.015,.997,.965,.906,.842], [.708,.777,.808,.814,.814,.808,.807,.742,.635]],
      [[.698,.89,1.19,1.69,2.26,2.82,3.41,3.83,4.04], [1.228,1.248,1.258,1.250,1.238,1.177,.997,.928,.867], [.674,.729,.752,.760,.761,.750,.751,.686,.581]],
      [[.796,.98,1.25,1.72,2.25,2.72,3.36,3.79,4.01], [1.362,1.380,1.395,1.402,1.393,1.310,1.018,.949,.880], [.632,.678,.694,.702,.700,.678,.704,.636,.548]],
      [[.704,.96,1.26,1.74,2.24,2.66,3.32,3.76,3.96], [1.389,1.412,1.428,1.439,1.427,1.352,1.031,.956,.895], [.601,.640,.657,.663,.660,.634,.655,.584,.512]],
      [[.687,.95,1.26,1.74,2.24,2.62,3.29,3.71,3.90], [1.427,1.445,1.455,1.465,1.453,1.384,1.045,.969,.914], [.567,.594,.614,.620,.615,.591,.610,.549,.469]],
    ],
    tail: [[.487,.158],[.366,.267],[.320,.425],[.352,.594],[.428,.810],[.405,1.015],[.472,1.072],[.561,1.234],[.705,1.374],[.565,1.403],[.550,1.443]],
    nose: [[4.243,.158],[4.305,.236],[4.312,.410],[4.280,.549],[4.254,.659],[4.267,.785],[4.255,.841],[4.224,.875],[4.168,.902],[4.096,.924],[4.000,.946]],
    top: [[.94,1.470],[1.26,1.484],[1.74,1.495],[2.24,1.481],[2.62,1.418],[3.29,1.068],[3.71,1.010]],
  },
  // An electric saloon, a fastback: a narrow cabin set in between broad haunches, its roof running down in one long arc to
  // the lip of a short tail. 4.80 m long, 2.00 m wide and 1.39 m high.
  sedan: {
    beams: [4.99,.655,.72],
    snug: 3, track: .972, rearAxle: 1.24, frontAxle: 4.14, wheelRadius: .380, archRadius: .412, plug: [1.52,.815,.955],
    foot: .165, sill: .300, arch: ["pearl",.30], mirror: [3.44,1.010,.905], boxes: [[[.31,0,.99],[5.10,.98]],[[.95,.98,.70],[3.6,1.39]]],
    crisp: { tail: [[2,1],[3,1],[5,2]], flank: [[5,1,2],[5,2,1],[5,3,1],[5,4,1],[2,1,1],[3,1,1]] },
    rows: [
      [[.720,.920,1.240,1.900,2.600,3.300,4.020,4.460,4.820], [.165,.165,.165,.165,.165,.165,.165,.165,.165], [.755,.825,.862,.862,.862,.862,.862,.838,.680]],
      [[.545,.820,1.240,1.900,2.600,3.300,4.020,4.500,4.920], [.285,.285,.285,.285,.285,.285,.285,.285,.285], [.815,.903,.940,.885,.872,.885,.932,.905,.745]],
      [[.462,.790,1.240,1.900,2.600,3.300,4.020,4.530,4.980], [.440,.440,.440,.440,.440,.440,.440,.425,.405], [.868,.950,.985,.898,.878,.898,.958,.930,.775]],
      [[.470,.790,1.240,1.900,2.600,3.300,4.020,4.530,4.990], [.615,.612,.608,.605,.605,.605,.602,.575,.530], [.870,.966,1.012,.926,.900,.918,.972,.936,.785]],
      [[.555,.820,1.240,1.900,2.600,3.300,4.020,4.520,4.970], [.770,.772,.776,.775,.768,.765,.765,.735,.655], [.822,.938,1.006,.950,.920,.932,.974,.925,.765]],
      [[.505,.800,1.240,1.900,2.600,3.300,4.020,4.500,4.930], [.918,.930,.940,.928,.908,.900,.914,.862,.735], [.778,.886,.964,.942,.918,.922,.944,.884,.722]],
      [[.655,.930,1.330,1.950,2.620,3.300,3.980,4.470,4.900], [.956,.971,.984,.988,.978,.965,.944,.888,.768], [.655,.708,.768,.852,.884,.884,.882,.822,.668]],
      [[.985,1.180,1.500,2.020,2.660,3.300,3.900,4.420,4.850], [1.050,1.068,1.086,1.112,1.115,1.075,.967,.903,.792], [.540,.594,.660,.744,.790,.790,.810,.745,.615]],
      [[1.360,1.520,1.770,2.180,2.720,3.240,3.800,4.340,4.800], [1.180,1.208,1.234,1.260,1.262,1.186,.998,.920,.812], [.478,.524,.578,.648,.684,.680,.735,.650,.545]],
      [[1.650,1.780,1.980,2.320,2.770,3.200,3.750,4.290,4.750], [1.260,1.284,1.306,1.324,1.322,1.252,1.016,.932,.830], [.430,.470,.518,.580,.616,.614,.655,.570,.450]],
      [[1.870,1.990,2.160,2.430,2.800,3.170,3.710,4.260,4.700], [1.315,1.332,1.346,1.356,1.352,1.290,1.034,.942,.845], [.382,.414,.454,.506,.540,.538,.600,.490,.350]],
    ],
    tail: [[.520,.165],[.372,.285],[.330,.445],[.312,.610],[.374,.772],[.322,.950],[.560,.986],[.860,1.076],[1.230,1.194],[1.580,1.286],[1.850,1.338]],
    nose: [[4.960,.165],[5.040,.285],[5.068,.400],[5.064,.500],[5.048,.590],[5.020,.662],[4.985,.716],[4.935,.758],[4.870,.794],[4.800,.824],[4.720,.850]],
    top: [[1.995,1.360],[2.180,1.378],[2.460,1.388],[2.820,1.384],[3.200,1.316],[3.700,1.052],[4.240,.955]],
  },
  // An executive saloon, 4.92 m long, 1.90 m wide and 1.49 m high: a long, arched roof that runs down to the lip of the
  // boot, its glass dark from the bonnet to that lip. Its points stand off the skin (snug 0): they were worked out so
  // that the smooth skin itself lies where a far finer model has it, within 2 mm nearly everywhere.
  executive: {
    beams: [5.13,.705,.66], fullDetail: true, blades: true, wedgeMirrors: true, smoothApron: true, shadow: [2.80,2.16,.87],
    snug: 0, track: .930, rearAxle: 1.375, frontAxle: 4.270, wheelRadius: .3513, archRadius: .407, plug: [1.205,.910,.905],
    foot: .170, sill: .238, arch: ["cladding",.52], mirror: [3.435,1.052,.978], boxes: [[[.34,0,.93],[5.20,1.02]],[[.78,1.02,.76],[3.62,1.47]]],
    across: [[0,0,0],[.4,.07,.12],[.77,.34,.45],[1,1,1]],
    crisp: { tail: [], flank: [] },
    rows: [
      [[.851,1.225,1.670,2.171,2.718,3.290,3.862,4.434,5.018], [.170,.170,.170,.170,.170,.170,.170,.170,.170], [.914,.900,.913,.875,.881,.872,.904,.914,.857]],
      [[.661,1.153,1.665,2.186,2.740,3.319,3.880,4.431,4.981], [.275,.254,.258,.286,.320,.305,.259,.248,.222], [.931,.955,.959,.933,.947,.934,.952,.955,.901]],
      [[.556,1.109,1.655,2.190,2.756,3.348,3.898,4.431,4.905], [.562,.500,.476,.497,.543,.520,.456,.416,.368], [.932,.931,.966,.870,.883,.878,.952,.953,.917]],
      [[.686,1.090,1.613,2.177,2.763,3.356,3.909,4.446,4.956], [.697,.697,.676,.647,.631,.614,.601,.566,.515], [.899,.957,.957,.925,.910,.888,.956,.947,.916]],
      [[.585,1.055,1.585,2.165,2.764,3.357,3.918,4.466,5.020], [.888,.843,.838,.792,.743,.713,.721,.694,.649], [.895,.932,.947,.914,.927,.921,.947,.964,.878]],
      [[.467,1.042,1.609,2.189,2.778,3.363,3.922,4.474,5.099], [1.093,.987,.992,.961,.914,.853,.839,.810,.724], [.800,.863,.889,.875,.882,.878,.906,.937,.768]],
      [[.486,1.101,1.680,2.239,2.800,3.363,3.917,4.469,5.113], [1.104,1.087,1.085,1.053,1.008,.947,.938,.897,.748], [.731,.804,.801,.800,.817,.826,.827,.868,.689]],
      [[.669,1.240,1.792,2.317,2.835,3.357,3.893,4.439,5.024], [1.091,1.173,1.185,1.126,1.040,.969,.987,.926,.795], [.774,.752,.774,.776,.798,.790,.781,.778,.678]],
      [[.940,1.454,1.953,2.439,2.913,3.374,3.851,4.363,4.869], [1.194,1.294,1.303,1.228,1.116,.987,.987,.957,.851], [.747,.721,.725,.735,.786,.792,.768,.718,.661]],
      [[1.272,1.715,2.160,2.613,3.058,3.464,3.800,4.210,4.662], [1.315,1.394,1.400,1.342,1.218,1.048,1.012,.979,.908], [.689,.680,.665,.688,.723,.784,.729,.630,.553]],
      [[1.621,1.990,2.387,2.814,3.233,3.531,3.658,3.995,4.445], [1.406,1.453,1.461,1.435,1.323,1.096,1.012,1.017,.947], [.644,.635,.627,.655,.695,.778,.633,.512,.422]],
    ],
    tail: [[.556,.170],[.367,.298],[.270,.578],[.443,.672],[.333,.915],[.325,1.147],[.334,1.161],[.568,1.138],[.918,1.267],[1.329,1.383],[1.710,1.460]],
    nose: [[5.222,.170],[5.247,.200],[5.180,.342],[5.214,.476],[5.243,.613],[5.241,.710],[5.224,.728],[5.110,.792],[4.935,.854],[4.681,.920],[4.393,.968]],
    top: [[2.074,1.488],[2.422,1.488],[2.764,1.470],[3.103,1.400],[3.488,1.237],[3.810,1.029],[4.071,1.012]],
  },
};
// Where a car's tail lamps glow, from one corner round the tail to the other: points about the lamp's height, [x, y, out
// from the centreline], near enough to run together.
const LAMP_HEIGHTS = { suv: 1.029, sedan: .87 };
export function tailLamp(car) {
  // The MPV's light bar turns down both rear corners.
  if (car==="mpv") {
    const bar = range(14,t => [.365+.105*(2*t-1)**4,1.259,(2*t-1)*.92]);
    return bar.concat([-1,1].flatMap(side => range(3,t => [.519+.018*t,.719+.425*t,.919*side])));
  }
  // The executive saloon's lit bracket: along under the top of the lamp, then down.
  if (car==="executive") return [-1,1].flatMap(side => [[.36,1.046,.42*side],[.38,1.046,.50*side],...range(2,t => [.39+.03*t,1.036,(.57+.14*t)*side]),[.49,1.03,.755*side],[.495,.990,.757*side]]);
  // The hatch has separate upright lights, so there is no glow across the middle of the boot.
  if (car==="hatchback") return [-1,1].flatMap(side => [[.465,.80,.66*side],[.49,.89,.73*side],[.51,.98,.70*side]]);
  const { rows, tail } = cars[car], y = LAMP_HEIGHTS[car];
  const at = list => {
    const i = list.findIndex(p => p[1]>y), [a,b] = [list[i-1],list[i]], t = (y-a[1])/(b[1]-a[1]);
    return a.map((v,k) => v+(b[k]-v)*t);
  };
  const [back] = at(tail), [edge,side] = [0,1].map(c => at(rows.map(row => row.map(list => list[c]))));
  const half = [...ACROSS.map(([out,along]) => [back+(edge[0]-back)*along,edge[2]*out]),[side[0],side[2]]];
  const way = [...half.slice(1).reverse().map(([x,z]) => [x,-z]),...half], spots = [];
  // every .12 m along it
  let left = 0;
  for (let i=1; i<way.length; i++) {
    const [[x,z],[u,w]] = [way[i-1],way[i]], span = Math.hypot(u-x,w-z);
    for (; left<span; left += .12) spots.push([x+(u-x)*left/span,y,z+(w-z)*left/span]);
    left -= span;
  }
  return spots;
}
const ease = (a, b, x) => { const t = Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };
const range = (n, f) => Array.from({ length: n+1 }, (_, i) => f(i/n));

// Between the centreline (0) and the edge (1): how far out, how far forward (or back) and how far down.
// A car may have its own (across).
const ACROSS = [[0,0,0],[.40,.07,.12],[.77,.34,.45],[1,1,1]];

const key = (a, b) => a<b ? a*65536+b : b*65536+a;

// Points and faces of the net's half on the side of positive z (the other mirrors it); edges to keep crisp, and how crisp.
function netOf({ rows, tail, nose, top, crisp: sharp, across = ACROSS }) {
  const points = [], faces = [], index = new Map(), crisp = new Map(), over = [tail.at(-1),...top,nose.at(-1)];
  const at = p => {
    const k = Math.round(p[0]*1e4)*4e8+Math.round(p[1]*1e4)*2e4+Math.round(p[2]*1e4);
    if (!index.has(k)) index.set(k,points.push(p)-1);
    return index.get(k);
  };
  const flank = (r, c) => rows[r].map(list => list[c]);
  const between = (mid, edge, j) => {
    const [out,along,down] = across[j];
    return [mid[0]+(edge[0]-mid[0])*along,mid[1]+(edge[1]-mid[1])*down,edge[2]*out];
  };
  const grids = [
    ["tail",rows.map((_, r) => across.map((_, j) => between(tail[r],flank(r,0),j)))],
    ["flank",rows.map((row, r) => row[0].map((_, c) => flank(r,c)))],
    ["top",over.map((mid, c) => across.map((_, j) => between(mid,flank(10,c),j)))],
    ["nose",rows.map((_, r) => across.map((_, j) => between(nose[r],flank(r,8),j)))],
  ];
  for (const [name,rows] of grids) {
    const ids = rows.map(row => row.map(at));
    for (let r=1; r<ids.length; r++) for (let c=1; c<ids[r].length; c++) {
      const quad = [ids[r-1][c-1],ids[r-1][c],ids[r][c],ids[r][c-1]];
      // its place in the net: the row and, from 2 on, the column of the flank; under 1 how far out from the centreline
      const spot = (y, x) => name==="flank" ? [y,2+x] : name==="top" ? [10+y/8,x/3] : [y,x/3];
      faces.push({ quad, name, spots: [spot(r-1,c-1),spot(r-1,c),spot(r,c),spot(r,c-1)] });
    }
    if (name==="tail") for (const [r,much] of sharp.tail) for (let c=1; c<4; c++) crisp.set(key(ids[r][c-1],ids[r][c]),much);
    if (name==="flank") for (const [r,c,much] of sharp.flank) crisp.set(key(ids[r][c-1],ids[r][c]),much);
  }
  return { points, faces, crisp };
}
// What each point of a net touches. The net's open foot is a crisp edge; its middle is not one, as the mirror goes on.
const central = p => Math.abs(p[2])<1e-9;
function around({ points, faces, crisp }) {
  const edges = new Map(), near = points.map(() => ({ faces: [], edges: [] }));
  faces.forEach(({ quad },f) => quad.forEach((a,i) => {
    const b = quad[(i+1)%4], k = key(a,b);
    let edge = edges.get(k);
    if (!edge) {
      edges.set(k,edge = { a, b, faces: [], sharp: crisp.get(k) ?? 0, mirror: central(points[a]) && central(points[b]) });
      near[a].edges.push(edge);
      near[b].edges.push(edge);
    }
    near[a].faces.push(f);
    edge.faces.push(f);
  }));
  for (const edge of edges.values()) if (edge.faces.length<2 && !edge.mirror) edge.sharp = 99;
  return { edges, near };
}
function middle(list) {
  const total = list[0].map(() => 0);
  for (const p of list) for (let k=0; k<total.length; k++) total[k] += p[k];
  return total.map(v => v/list.length);
}
const flip = ([x,y,z]) => [x,y,-z];
// A point's neighbours along its edges (the crisp ones by themselves) and what stands across its faces, mirrored too
// where the point is on the middle.
function neighbours({ points }, { near }, i, across) {
  const both = central(points[i]), ends = [], sharp = [], faces = near[i].faces.map(across);
  for (const edge of near[i].edges) {
    const p = points[edge.a===i ? edge.b : edge.a], twice = both && !edge.mirror;
    ends.push(p);
    if (twice) ends.push(flip(p));
    if (edge.sharp) sharp.push(...twice ? [p,flip(p)] : [p]);
  }
  return { ends, sharp, faces: both ? [...faces,...faces.map(flip)] : faces };
}
const blend = (...parts) => [0,1,2].map(k => parts.reduce((s,[p,w]) => s+p[k]*w,0));
// Where a net's own points end up on the smooth skin.
function settle(net, touching = around(net)) {
  const { points, faces } = net;
  return points.map((p, i) => {
    const { ends, sharp, faces: far } = neighbours(net,touching,i,f => { const { quad } = faces[f]; return points[quad[(quad.indexOf(i)+2)%4]]; });
    if (sharp.length>2) return p;
    if (sharp.length===2) return blend([p,4/6],[sharp[0],1/6],[sharp[1],1/6]);
    const n = ends.length;
    return blend([p,n/(n+5)],[middle(ends),4/(n+5)],[middle(far),1/(n+5)]);
  });
}
// One Catmull-Clark step.
function finer(net) {
  const { points, faces } = net, touching = around(net), crisp = new Map();
  const centres = faces.map(({ quad }) => middle(quad.map(i => points[i])));
  const next = points.map((p, i) => {
    const { ends, sharp, faces: beside } = neighbours(net,touching,i,f => centres[f]);
    if (sharp.length>2) return p;
    if (sharp.length===2) return blend([p,.75],[sharp[0],.125],[sharp[1],.125]);
    const n = ends.length;
    return blend([p,(n-2)/n],[middle(ends),1/n],[middle(beside),1/n]);
  });
  const middles = new Map(), hearts = centres.map(p => next.push(p)-1);
  for (const [k,{ a, b, faces: beside, sharp, mirror }] of touching.edges) {
    const half = middle([points[a],points[b]]), sides = beside.map(f => centres[f]);
    const m = next.push(sharp ? half : middle([half,middle(mirror ? [sides[0],flip(sides[0])] : sides)]))-1;
    middles.set(k,m);
    if (sharp>1 && sharp<99) { crisp.set(key(a,m),sharp-1); crisp.set(key(m,b),sharp-1); }
  }
  return { points: next, crisp, faces: faces.flatMap(({ quad, spots, name },f) => {
    const sides = quad.map((a, i) => middles.get(key(a,quad[(i+1)%4]))), halves = spots.map((p, i) => middle([p,spots[(i+1)%4]])), heart = middle(spots);
    return quad.map((a, i) => ({ quad: [a,sides[i],hearts[f],sides[(i+3)%4]], spots: [spots[i],halves[i],heart,halves[(i+3)%4]], name }));
  }) };
}
function skinOf(car, steps) {
  const net = netOf(car), wanted = net.points, touching = around(net);
  for (let i=0; i<car.snug; i++) {
    const now = settle(net,touching);
    // (the nose, whose rows lie close together, only roughly: pressed further it would fold over itself)
    net.points = net.points.map((p, k) => i && wanted[k][0]>(car.bonnet?.[0] ?? 4.2) ? p : add(p,sub(wanted[k],now[k])));
  }
  let rough = net;
  for (let i=1; i<steps; i++) rough = finer(rough);
  const skin = finer(rough), points = settle(skin), quarters = f => skin.faces.slice(4*f,4*f+4);
  if (car.fullDetail) return {points, faces: skin.faces};
  // The last step leaves the front half as it is: the garage hides it, or shows it from afar. Along the seam the finer
  // side's extra points go onto the rougher side's straight edges, so there is no gap.
  const faces = rough.faces.flatMap((face, f) => {
    if (face.name!=="nose" && middle(face.quad.map(i => points[i]))[0]<2.4) return quarters(f);
    quarters(f).forEach(({ quad },i) => { points[quad[1]] = middle([points[face.quad[i]],points[face.quad[(i+1)%4]]]); });
    return [face];
  });
  return { points, faces };
}

// kit: the house mesh's own vertex, face and indices (model.js), and the car's centreline z.
export function carBody(car, { vertex, face, indices, z: centre }) {
  const { rearAxle, frontAxle, wheelRadius, archRadius, foot, sill: sillTop } = car;
  const at = ([x,y,z], side) => [x,y,centre+side*z];
  // Triangles facing the way their normal does.
  function tri(a, b, c, pa, pb, pc, n) {
    const m = cross(sub(pb,pa),sub(pc,pa));
    if (Math.hypot(...m)<1e-10) return;
    if (dot(m,n)<0) indices.push(a,c,b);
    else indices.push(a,b,c);
  }
  // A grid of { p, n, uv } with smooth normals.
  function sheet(finish, rows) {
    const made = rows.map(row => row.map(v => ({ ...v, i: vertex(v.p,v.n,finish,...v.uv) })));
    for (let j=1; j<made.length; j++) for (let i=1; i<made[j].length; i++) {
      const [a,b,c,d] = [made[j-1][i-1],made[j-1][i],made[j][i],made[j][i-1]];
      tri(a.i,b.i,c.i,a.p,b.p,c.p,add(a.n,c.n));
      tri(a.i,c.i,d.i,a.p,c.p,d.p,add(a.n,c.n));
    }
  }
  // A closed section swept along stations; smooth along its length, and round it where soft.
  function sweep(finish, stations, { soft = false, ends = true } = {}) {
    const count = stations[0].length;
    const middles = stations.map(s => mul(s.reduce(add),1/count));
    const flat = (i, k) => {
      const s = stations[i], before = stations[Math.max(0,i-1)], after = stations[Math.min(stations.length-1,i+1)], m = (k+1)%count;
      let n = cross(sub(s[m],s[k]),sub(add(after[k],after[m]),add(before[k],before[m])));
      if (Math.hypot(...n)<1e-12) n = sub(s[k],middles[i]);
      if (Math.hypot(...n)<1e-12) return Y;
      n = unit(n);
      return dot(n,sub(mul(add(s[k],s[m]),.5),middles[i]))<0 ? mul(n,-1) : n;
    };
    const uv = () => [20,0];  // (off the skin: plain)
    for (let k=0; k<count; k++) {
      const m = (k+1)%count;
      sheet(finish,stations.map((s,i) => {
        const n = flat(i,k), blend = j => { const q = add(n,flat(i,j)); return Math.hypot(...q)<1e-6 ? n : unit(q); };
        return [{ p: s[k], n: soft ? blend((k+count-1)%count) : n, uv: uv(s[k]) },{ p: s[m], n: soft ? blend(m) : n, uv: uv(s[m]) }];
      }));
    }
    if (ends) for (const [i,j] of [[0,1],[stations.length-1,stations.length-2]]) face(finish,stations[i],sub(middles[i],middles[j]),0);
  }

  // The skin, each part's faces wound one way: whichever has it look outwards.
  const { points, faces } = skinOf(car,3), normals = points.map(() => [0,0,0]);
  // Stamp the paired ribs into the bonnet before the shared vertex normals are computed.
  if (car.bonnet) {
    const [base,tip] = car.bonnet;
    for (const p of points) {
      const [x,y,z] = p;
      if (x<base || x>tip || y<.85) continue;
      const ridge = (z-.52+.165*(x-base))/.101;
      p[1] += .020*Math.exp(-ridge*ridge)*ease(base,base+.23,x)*ease(tip,tip-.24,x)*ease(.85,.938,y);
    }
  }
  const looks = { tail: [-1,0,0], nose: [1,0,0], top: Y, flank: Z }, turns = { tail: 0, nose: 0, top: 0, flank: 0 };
  const across = ([a,b,c,d]) => cross(sub(points[c],points[a]),sub(points[d],points[b]));
  for (const { quad, name } of faces) turns[name] += dot(across(quad),looks[name]);
  for (const { quad, name } of faces) {
    const n = across(quad), way = Math.sign(turns[name]);
    for (const i of quad) for (let k=0; k<3; k++) normals[i][k] += n[k]*way;
  }
  points.forEach((p, i) => { if (central(p)) normals[i][2] = 0; });
  for (const side of [1,-1]) {
    const made = new Map();
    for (const { quad, spots, name } of faces) {
      const [a,b,c,d] = quad.map((i, k) => {
        const id = 2*i+(name==="flank"), [nx,ny,nz] = normals[i];
        if (!made.has(id)) made.set(id,vertex(at(points[i],side),unit([nx,ny,side*nz]),"pearl",...spots[k]));
        return made.get(id);
      });
      indices.push(...turns[name]*side>0 ? [a,b,c,a,c,d] : [a,c,b,a,d,c]);
    }
  }

  // Where the skin lies: half its width at a place on the flank, or how far back the tail reaches at a height and width.
  const probe = (part, u, v, w) => {
    const shapes = faces.filter(f => f.name===part).flatMap(({ quad: [i,j,k,l] }) => [[i,j,k],[i,k,l]]).map(corners => {
      const [A,B,C] = corners.map(i => points[i]);
      return { A, B, C, u0: Math.min(A[u],B[u],C[u]), u1: Math.max(A[u],B[u],C[u]), v0: Math.min(A[v],B[v],C[v]), v1: Math.max(A[v],B[v],C[v]) };
    });
    return (a, b) => {
      let best = 0, near = Infinity;
      for (const { A, B, C, u0, u1, v0, v1 } of shapes) {
        const off = Math.max(u0-a,a-u1,v0-b,b-v1,0);
        if (off>=near) continue;
        const ux = B[u]-A[u], uy = B[v]-A[v], vx = C[u]-A[u], vy = C[v]-A[v], area = ux*vy-uy*vx;
        const s = ((a-A[u])*vy-(b-A[v])*vx)/area, t = (ux*(b-A[v])-uy*(a-A[u]))/area, out = Math.max(-s,-t,s+t-1,0);
        if (off+out*1e-3>=near) continue;
        near = off+out*1e-3;
        best = A[w]+s*(B[w]-A[w])+t*(C[w]-A[w]);
        if (!near) break;
      }
      return best;
    };
  };
  const flankAt = probe("flank",0,1,2), tailAt = probe("tail",2,1,0);

  // The wheel wells, and round each opening a lip that stands a little proud.
  const depth = .58, [lipFinish,broad] = car.arch;
  for (const axle of [rearAxle,frontAxle]) {
    const ring = range(36,t => {
      const a = Math.PI*(1.15-1.30*t), c = Math.cos(a), s = Math.sin(a);
      const place = r => [axle+(archRadius+r)*c,Math.max(foot+.007,wheelRadius+(archRadius+r)*s)];
      const [x,y] = place(0), z = flankAt(x,y);
      return { x, y, z, lip: [[-.004,-.07],[-.007,.006],[-.003,.013],[.006,.015],[.050,.013],[.060,.009],[.064,-.02]].map(([r,out]) => {
        const [px,py] = place(r*broad);
        return [px,py,Math.max(z-.03,flankAt(px,py))+(out>0 ? out*broad : out)];
      }) };
    });
    for (const side of [-1,1]) {
      const hub = at([axle,wheelRadius,depth],side);
      ring.forEach(({ x, y, z },i) => {
        const back = at([x,y,depth],side), last = ring[i-1];
        if (!last) return;
        const before = at([last.x,last.y,depth],side);
        face("rubber",[at([last.x,last.y,last.z],side),at([x,y,z],side),back,before],sub(hub,back));
        face("rubber",[hub,before,back],mul(Z,side));
      });
      sweep(lipFinish,ring.map(({ lip }) => lip.map(p => at(p,side))),{ ends: false });
    }
  }
  // The sills between them.
  const sill = range(12,t => {
    const x = rearAxle+archRadius+.045+t*(frontAxle-rearAxle-2*archRadius-.09);
    return [[foot+.001,-.07],[foot+.001,.012],[foot+.025,.024],[sillTop-.035,.020],[sillTop-.008,.010],[sillTop,-.03]].map(([y,out]) => [x,y,flankAt(x,y)+out]);
  });
  for (const side of [-1,1]) sweep("cladding",sill.map(s => s.map(p => at(p,side))));

  // The diffuser's four fins, each with a satin edge.
  for (const z of car.smoothApron ? [] : [-.47,-.17,.17,.47]) {
    const outline = [[.147,.010],[.135,-.014],[.100,-.028],[.055,-.030],[.020,-.018],[-.010,.010]].map(([up,out]) => [tailAt(Math.abs(z),foot+Math.max(.007,up))+out,foot+up]);
    const blade = (w, inset) => [...outline.map(([x,y]) => [x+inset,y,centre+z+w]),...[...outline].reverse().map(([,y]) => [.70,y,centre+z+w])];
    sweep("cladding",[blade(-.0085,.006),blade(.0085,.006)]);
    sweep("skid",outline.map(([x,y]) => [[x+.012,y,centre+z-.0055],[x,y,centre+z-.0045],[x,y,centre+z+.0045],[x+.012,y,centre+z+.0055]]));
  }

  // The door mirrors, each on a thin arm.
  const [mx,my,mz] = car.mirror;
  for (const side of [-1,1]) {
    const curve = v => Math.sign(v)*Math.abs(v)**.72;  // rounder than a box, squarer than an oval
    if (car.wedgeMirrors) {
      // A gloss-black wedge that tapers forwards from its flat glass, turned a little towards the car, on an arm from the
      // door. out, up and ahead: from its middle.
      const place = (out,up,ahead) => at([mx+.980*ahead-.199*out,my+up+.10*(.980*out+.199*ahead),mz+.980*out+.199*ahead],side);
      const ring = (ahead,much) => {
        const t = Math.max(0,Math.min(1,(ahead+.06)/.20));
        return range(19,k => {
          const a = 2*Math.PI*k*19/20, c = Math.cos(a), s = Math.sin(a), wide = .106*(1-.16*t*t)*much, round = v => Math.sign(v)*Math.abs(v)**.54;
          return place(wide*round(c),(s>0 ? .060 : .052)*(1-.10*round(c))*(1-.42*t*t)*much*round(s),ahead);
        });
      };
      sweep("gloss",[[-.062,.93],[-.056,1],[-.02,1],[.02,1],[.055,.965],[.085,.865],[.107,.70],[.120,.50],[.127,.26]].map(([ahead,much]) => ring(ahead,much)),{ soft: true });
      sweep("gloss",range(4,t => [3.545-.080*t,.918+.092*t,.845+.110*t]).map(([x,y,z]) => range(9,k => {
        const a = 2*Math.PI*k*9/10;
        return at([x+.026*Math.cos(a),y+.036*Math.sin(a)*.6,z+.024*Math.sin(a)*.6],side);
      })),{ soft: true });
      continue;
    }
    const oval = (x,y,z,w,h) => range(15,k => { const a = 2*Math.PI*k*15/16; return at([mx+x+w*curve(Math.cos(a)),my+y+h*curve(Math.sin(a)),mz+z],side); });
    if (car.mirrorHousing) {
      // A deep gloss-black shell, on a swept pedestal rising from below the front quarterlight.
      sweep("gloss",[oval(.042,-.142,-.041,.049,.040),oval(.031,-.109,.047,.041,.038),oval(.018,-.060,.085,.052,.044)],{ soft: true });
      sweep("gloss",range(16,t => {
        const r = Math.sqrt(Math.max(.0001,1-Math.abs(2*t-1)**3.35));
        return oval(-.103*t*t,.012*t,.261*t,(.126-.019*t)*r,(.098+.007*t)*r);
      }),{ soft: true });
      continue;
    }
    sweep("pearl",range(12,t => {
      const r = Math.sqrt(Math.max(.0004,1-Math.abs(2*t-1)**3.4));
      return oval(-.075*t*t,.016*t,.180*t,(.070-.018*t)*r,(.047+.010*t)*r);
    }),{ soft: true, ends: false });
    sweep("gloss",[oval(-.01,-.068,-.075,.045,.012),oval(-.02,-.040,.040,.035,.016)],{ soft: true });
  }
}

// Six swept spokes. The centre sits inboard of the rim, with a turned ridge along each
// spoke and a second, narrower face splitting away as it reaches the barrel.
function turbineSpokes(point, wheelVertex, indices, flat) {
  // Radius, sweep, half-width (radians), face depth, half the opening (radians).
  const profile = [
    [.058,-.050,.326,.912,0],
    [.086,-.034,.316,.896,0],
    [.134, .028,.272,.911,.008],
    [.181, .101,.307,.940,.062],
    [.227, .173,.364,.951,.087],
    [.264, .218,.393,.946,.090],
  ];
  const rows = flat ? [profile[0],profile[2],profile[4],profile[5]] : profile;
  for (let i=0; i<6; i++) {
    const root = i*Math.PI/3+.31;
    // Each section runs up one wall of the spoke, across the machined faces and down the other.
    const sections = rows.map(([r,sweep,w,d,gap]) => {
      const at = (offset,depth) => point(root+sweep+offset,r,d-depth);
      const split = .29*w, cut = split-gap, lip = split+gap;
      if (flat) return [
        [at(-w,.014),at(-w*.80,.003),at(cut,.010)],
        [at(lip,.010),at(w,.016)]
      ];
      return [
        [at(-w+.02,.052),at(-w,.013),at(-w+.048,.003),at(-w*.36,0),
          at(cut-.028,.010),at(cut,.014),at(cut,.052)],
        [at(lip,.052),at(lip,.013),at(lip+.034,.007),at(w-.037,.001),at(w,.008),at(w-.01,.052)]
      ];
    });
    // Reuse each pair of vertices along a facet, smoothing the sweep but keeping the bevels sharp.
    for (let arm=0; arm<2; arm++) {
      const path = sections.map(s => s[arm]), last = path.length-1, end = path[0].length-1;
      for (let j=0; j<end; j++) {
        const wall = flat ? arm===0 && j===0 : j===0 || j===end-1;
        const finish = wall ? "graphite" : "alloy";
        let p, q;
        for (let k=0; k<=last; k++) {
          const here = path[k], before = path[Math.max(0,k-1)], after = path[Math.min(last,k+1)];
          const across = sub(here[j+1],here[j]);
          const at = u => wheelVertex(here[u],unit(cross(sub(after[u],before[u]),across)),finish);
          const a = at(j), b = at(j+1);
          if (k) indices.push(p,a,q,q,a,b);
          p = a;
          q = b;
        }
      }
    }
  }
}

// Five arms, a slimmer one beside each: bright cut faces, wedges that broaden to the rim, on dark flanks that fall away
// beside them; a dark plate fills what is left. at(across,along,depth) places a point of the arm that stands upright.
function bladeSpokes(place, plate, flat) {
  // the arm: how far along, its bright face from and to, and how far its dark side reaches
  const arm = [[.066,-.0014,.0032,-.033],[.146,-.0036,.0058,-.0405],[.180,-.0065,.0088,-.041],[.205,-.0177,.0110,-.0412],[.257,-.0400,.0135,-.0418]];
  const slim = [[.0715,.2490],[.1270,.2250],[.1085,.1985],[.0265,.1385],[.0290,.1740]];  // the slimmer arm's bright face
  const side = [[.1085,.1985],[.1210,.1960],[.0560,.0620],[.0420,.0660],[.0225,.1330],[.0265,.1385]];  // and its dark side
  const filler = [[.1240,.2260],[.1720,.1920],[.2110,.1480],[.2420,.0930],[.2150,.0800],[.1120,.0770],[.1080,.1760]];
  const gap = [[.0125,.2570],[.0740,.2490],[.0310,.1740],[.0240,.1360],[.0060,.1380]];
  const top = (x,y) => .8865+.0265*ease(.05,.235,Math.hypot(x,y));
  for (let i=0; i<5; i++) {
    const at = place(i*2*Math.PI/5), on = (x,y,drop = 0) => at(x,y,top(x,y)-drop);
    for (let k=1; k<arm.length; k++) {
      const [y,l,r,d] = arm[k-1], [v,m,s,e] = arm[k];
      plate("alloy",[on(l,y),on(r,y),on(s,v),on(m,v)]);
      if (flat) continue;
      plate("graphite",[on(d,y,.50*(l-d)),on(l,y),on(m,v),on(e,v,.50*(m-e))]);
      plate("graphite",[on(r,y),on(r+.003,y,.044),on(s+.003,v,.044),on(s,v)]);
      plate("graphite",[on(d,y,.50*(l-d)),on(d-.003,y,.052),on(e-.003,v,.052),on(e,v,.50*(m-e))]);
    }
    plate("alloy",slim.map(([x,y]) => on(x,y)));
    if (flat) continue;
    const low = ([x,y],k) => on(x,y,k===0 || k===5 ? 0 : Math.min(.022,.62*(k===2 || k===3 ? .055 : .011)));
    const shown = side.map(low);
    plate("graphite",[shown[0],shown[1],shown[2],shown[5]]);
    plate("graphite",[shown[5],shown[2],shown[3],shown[4]]);
    for (const [[x,y],[u,v],drop,fall] of [[side[1],side[2],.007,.022],[side[4],side[3],.007,.022],[slim[1],side[1],0,.007],[slim[0],slim[1],0,0],[slim[4],slim[0],0,0],[side[5],slim[4],0,0]])
      plate("graphite",[on(x,y,drop),on(u,v,fall),on(u,v,.050),on(x,y,.050)]);
    plate("graphite",filler.map(([x,y]) => on(x,y,.0125)));
    plate("graphite",gap.map(([x,y]) => on(x,y,.0155)));
  }
}

// flat: the few flat faces that do for the shadow, the floor's reflection and Low.
// Drawn for a tyre of wheelSize and scaled to the car's.
export const wheelSize = .39;
export function carWheels({ rearAxle, frontAxle, wheelRadius, track, aero, turbine, blades }, { vertex, face, indices, z: centre }, flat) {
  const segments = flat ? 32 : 64, rim = blades ? .297 : .272, out = track, size = wheelRadius/wheelSize;
  for (const axle of [rearAxle,frontAxle]) for (const side of [-1,1]) {
    const outward = mul(Z,side);
    // The full wheel profile is drawn for the wide cars. Set it inboard for the narrower hatch,
    // keeping its original depth coordinates for the material shader.
    const inset = flat ? 0 : Math.max(0,.955-track);
    const point = (a,r,d) => [axle+size*r*Math.cos(a),wheelRadius+side*size*r*Math.sin(a),centre+side*(d-inset)];
    // A profile of [radius, depth] turned about the axle, its edges crisp.
    function lathe(finish, ...profile) {
      for (let k=1; k<profile.length; k++) {
        const [r,d] = profile[k-1], [s,e] = profile[k];
        const ring = Array.from({ length: segments }, (_, i) => {
          const a = 2*Math.PI*i/segments, n = unit([(e-d)*Math.cos(a),side*(e-d)*Math.sin(a),side*(r-s)]);
          return [vertex(point(a,r,d),n,finish,r,d),vertex(point(a,s,e),n,finish,s,e)];
        });
        ring.forEach(([u,v],i) => {
          const [p,q] = ring[(i+1)%segments];
          indices.push(u,p,v,v,p,q);
        });
      }
    }
    const disc = (finish,r,d) => face(finish,Array.from({ length: segments }, (_, i) => point(2*Math.PI*i/segments,r,d)),outward);
    // A flat piece, its UVs (radius, depth) as the lathe's are.
    const wheelVertex = (p,n,finish) => vertex(p,n,finish,Math.hypot(p[0]-axle,p[1]-wheelRadius)/size,side*(p[2]-centre)+inset);
    function plate(finish, points, normal) {
      const n = unit(normal), at = points.map(p => wheelVertex(p,n,finish));
      const m = cross(sub(points[1],points[0]),sub(points[2],points[0]));
      for (let i=2; i<at.length; i++) indices.push(...dot(m,n)<0 ? [at[0],at[i],at[i-1]] : [at[0],at[i-1],at[i]]);
    }
    if (flat && turbine) {
      lathe("rubber",[wheelSize,.68],[wheelSize,.91],[.35,.953],[.277,.946]);
      lathe("alloy",[.278,.946],[.262,.956],[.254,.93]);
      lathe("graphite",[.257,.92],[.24,.79],[.065,.79],[.065,.904],[.035,.935]);
      lathe("gloss",[.036,.935],[0,.938]);
    } else if (blades && !flat) {
      const tread = [];
      for (let i=0; i<3; i++) tread.push([wheelSize,.705+i*.07],[wheelSize,.758+i*.07],[wheelSize-.009,.759+i*.07],[wheelSize-.009,.771+i*.07]);
      // a lower sidewall, its shoulder rounded, round a broader rim with one bright edge
      lathe("rubber",[0,.71],[.255,.71],[.292,.664],[.362,.66],[wheelSize-.006,.67],...tread,[wheelSize,.912]);
      lathe("rubber",[wheelSize,.912],[wheelSize-.004,.929],[wheelSize-.013,.943],[.362,.953],[.344,.959],[.326,.959],[.308,.955],[.297,.944]);
      lathe("alloy",[.297,.944],[.2962,.950],[.2925,.9535],[.2885,.951],[.287,.946]);
      lathe("graphite",[.287,.946],[.277,.915],[.268,.76]);
      lathe("graphite",[.268,.775],[.044,.775]);
      lathe("skid",[.185,.795],[.185,.815],[.180,.818],[.103,.818]);
      lathe("graphite",[.080,.830],[.0745,.8935],[.070,.8955],[.036,.8955]);
      lathe("gloss",[.036,.893],[.034,.8975],[.0,.9005]);
    } else if (flat) {
      lathe("rubber",[wheelSize,.67],[wheelSize,out-.02]);
      disc("rubber",wheelSize,out-.02);
      lathe("alloy",[rim-.004,out-.016],[rim-.016,out-.016]);
    } else {
      // the tread with its grooves, the shoulder and a sidewall that bulges past the rim
      const tread = [];
      for (let i=0; i<3; i++) tread.push([wheelSize,.705+i*.07],[wheelSize,.758+i*.07],[wheelSize-.009,.759+i*.07],[wheelSize-.009,.771+i*.07]);
      lathe("rubber",[0,.71],[.235,.71],[.265,.664],[.360,.66],[wheelSize-.006,.67],...tread,[wheelSize,.918]);  // (closed at the back)
      lathe("rubber",[wheelSize,.918],[wheelSize-.004,.931],[wheelSize-.013,.943],[.355,.953],[.330,.959],[.306,.959],[.287,.954],[.276,.944]);
      // the rim: a turned edge, then the painted barrel
      lathe("alloy",[.276,.946],[.275,.953],[.269,.956],[.261,.953],[.259,.948]);
      lathe("graphite",[.259,.948],[.251,.90],[.241,.76]);
      lathe("graphite",[.241,.775],[.044,.775]);
      lathe("skid",[.185,.795],[.185,.815],[.180,.818],[.103,.818]);  // the brake disc
      lathe("graphite",[.103,.818],[.098,.85],[.070,.87],[.070,.905]);
      lathe("alloy",[.045,.930],[.043,.936],[.037,.938]);  // the hub's cap, in a turned ring
      lathe("gloss",[.037,.938],[.031,.940],[.0,.942]);
      lathe("graphite",[.070,.903],[.065,.914],[.045,.930]);
    }
    // Five pairs of blades, each splitting on its way out and broadening to the rim: a face turned bright on the lathe,
    // its edges cut back at a slant and painted, over deep painted sides.
    // The city car wears five broad, swept aero blades in the same rim.
    const steps = flat ? 2 : 9;
    if (blades) {
      // (its own drawing is of a wheel of .3513 m)
      const scale = wheelSize/.3513, facing = (finish, points) => {
        const n = cross(sub(points[1],points[0]),sub(points[2],points[0]));
        plate(finish,points,Math.abs(dot(unit(n),outward))>.05 && dot(n,outward)<0 ? mul(n,-1) : n);
      };
      bladeSpokes(turn => (x,y,d) => point(Math.PI/2-turn-Math.atan2(x,y),scale*Math.hypot(x,y),d+.025),facing,flat);
    } else if (turbine) turbineSpokes(point,wheelVertex,indices,flat);
    else for (let i=0; i<5; i++) for (const way of aero ? [1] : [-1,1]) {
      const mid = i*2*Math.PI/5+.31;
      const rows = range(steps,t => {
        const r = .042+(rim-.009-.042)*t, apart = way*(.0105+.028*t+.047*t*t+.0175*t*t*t);  // metres from the pair's middle
        const w = .0185-.0045*Math.sin(Math.PI*Math.min(1,t*1.15))+.0070*t*t;
        const angle = aero ? mid+.32*t*t : mid+Math.atan2(apart,r)+way*.035*t;
        return { r, a: angle, w: aero ? .42-.18*Math.sin(Math.PI*t) : w/r, d: flat ? out-.014 : .905+.046*Math.sin(Math.min(1,.12+t*.95)*1.5708) };
      });
      for (let k=1; k<rows.length; k++) {
        const [p,q] = [rows[k-1],rows[k]], on = (o,s,drop) => point(o.a+s*o.w,o.r,o.d-drop);
        if (flat) { face("alloy",[on(p,-1,0),on(p,1,0),on(q,1,0),on(q,-1,0)],outward); continue; }
        // which way the blade's face looks: it dishes towards the hub
        const along = sub(on(q,0,0),on(p,0,0)), spin = unit(cross(outward,along)), up = unit(cross(along,spin));
        const faced = dot(up,outward)<0 ? mul(up,-1) : up;
        plate("alloy",[on(p,-.76,0),on(p,.76,0),on(q,.76,0),on(q,-.76,0)],faced);
        for (const s of [-1,1]) {
          const away = dot(sub(on(p,s,0),on(p,0,0)),spin)<0 ? mul(spin,-1) : spin;
          plate("graphite",[on(p,.76*s,0),on(p,s,.009),on(q,s,.009),on(q,.76*s,0)],add(away,mul(faced,.7)));
          plate("graphite",[on(p,s,.009),on(p,.86*s,.055),on(q,.86*s,.055),on(q,s,.009)],away);
        }
      }
    }
    // The bolts, set in the hub; the brake caliper, behind the blades.
    if (!flat) {
      const bolts = turbine ? 6 : 5, boltsAt = blades ? .899 : .921;
      for (let i=0; i<bolts; i++) {
        const a = i*2*Math.PI/bolts+.31+Math.PI/bolts, c = point(a,.056,boltsAt);
        plate("skid",Array.from({ length: 6 }, (_, k) => add(c,[.0066*Math.cos(k*Math.PI/3),.0066*Math.sin(k*Math.PI/3),0])),outward);
      }
      const arc = range(10,t => {
        const a = 2.1+1.24*t;
        return [[.206,.785],[.206,.842],[.197,.852],[.141,.855],[.133,.845],[.131,.785]].map(([r,d]) => point(a,r,d));
      });
      for (let k=1; k<arc.length; k++) for (let j=0; j<5; j++) {
        const quad = [arc[k-1][j],arc[k-1][j+1],arc[k][j+1],arc[k][j]];
        const m = mul(add(quad[0],quad[2]),.5), hub = point(2.1+1.24*(k-.5)/10,.169,.80);
        const u = cross(sub(quad[1],quad[0]),sub(quad[2],quad[0]));
        plate("gloss",quad,dot(u,sub(m,hub))<0 ? mul(u,-1) : u);
      }
      for (const [k,s] of [[0,-1],[10,1]]) plate("gloss",arc[k],mul(sub(arc[1][0],arc[0][0]),s));
    }
  }
}
