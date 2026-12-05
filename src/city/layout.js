/**
 * Shared layout constants for the 3D Klang Valley corridor. Pure data, no DOM and no
 * three.js import, so tools/check-city.mjs can run it in Node.
 *
 * Axes: the story runs along -z (Shah Alam at +z, KL at -z). The boulevard is x = 0.
 */

export const MAIN = { width: 24.0, zStart: 330, zEnd: -760 };   // the boulevard now runs dead straight to the horizon

/** KLCC ring road (centre of the Petronas Twin Towers site). */
export const RING = { cx: 18, cz: -295, r: 31, width: 14 };

/** Landmarks and other things a building must never overlap. [id, x, z, clearance radius] */
export const LANDMARKS = [
  ['klcc', 80, -430, 48],   // the main landmark: seen on the right of the straight road from the finale
  // background skyline (Fix E: in sight, never the highlight): far out, seen through the haze round KLCC
  ['merdeka118', -95, -640, 40],
  ['exchange106', 170, -560, 34],
  ['menarakl', -190, -430, 46],      // Menara KL stands on a low hill (a mound in scene.js)
];

/**
 * "Dream transit" demo (Elizabeth-line style cutaway diorama), east of the station district on free land. The line runs along -z at x = `x`;
 * the earth block is cut away on its west face (the camera side). `yFlat` (the station boxes) are the rail levels. `clear` is the exclusion
 * rectangle for the background blocks: the plot plus the yard in front of the cut where the camera glides.
 */
export const TRANSIT_DEMO = { x: 236, zN: 104, zS: -246, halfW: 34, depth: 24, clear: { x0: 150, x1: 300, z0: 128, z1: -272 } };

/** Residential crossing (Fix D): the "Cross the road and feel safe, not lucky" subject, on the residential street (30 km/h), not on the boulevard. */
export const RES_CROSS = { z: 74, table: 3.4 };

/** The built-up corridor where shop rows, the highway and the viaduct live. */
export const CORRIDOR = { halfWidth: 42, zNear: 340, zFar: -250 };

/** Station district (Signature Goal 2): station, plaza, bus interchange and mixed-use blocks. Real-KL buildings are cleared here. */
export const STATION_DISTRICT = { x0: 24, x1: 132, z0: -24, z1: -180 };

/** Shared-spaces site (Signature Goal 3): hypermarket, parking building and park, west of the highway. Real-KL buildings are cleared here. */
export const SHARED_DISTRICT = { x0: -176, x1: -56, z0: 84, z1: -8 };

/** Basin centre and the radius inside which the ground is flat enough for roads. */
export const BASIN = { cx: 0, cz: -160, flatRadius: 520, maxRoadRadius: 640 };

/** Landmark models are authored in metres (KLCC is 444 units tall); this puts KLCC at 86 scene units.
 *  The real-KL building mesh uses the same factor so every tower keeps its true proportion. */
export const MODEL_SCALE = 86 / 444.138;

/**
 * The street cross-section: ONE source of truth (metres, per direction, measured outward from the boulevard axis).
 * Malaysia drives on the LEFT, so traffic heading away from the camera (-z) uses the -x side. From the median outward:
 *   median kerb | 2 car lanes | 1.2 m planted noise-wall strip | BUS lane (buses only) | low mountable kerb with bollards | MOTORBIKE lane (outermost,
 *   Federal Highway style, motorbikes only) | kerb + 1.0 m planted buffer | a 7.5 m shared PROMENADE in one surface:
 *   3.0 m two-way bike track, 0.3 m tactile paver strip, 4.2 m walking zone with trees and benches.
 * Bicycles never share space with motorbikes on the highway. In residential streets (RES, below) there is no motorbike lane at all.
 * At a stop the bus lane widens into a bay, a 3.2 m island (waiting area set back 1.5 m behind a railing) carries the shelter, the motorbike lane and the whole promenade chicane
 * round the island (bike track gives way at a zebra), and a raised zebra crosses both. Near the z -96 cross street the motorbike lane dips under it.
 */
export const CROSS = {
  median: 1.0,                      // shared kerb, centred on x = 0
  carLane: 3.3, carLanes: 2,
  kerb: 1.2,                        // between the car lanes and the bus lane: carries the 1.2 m planted green noise wall (2036)
  busLane: 3.3,                     // buses only
  kerb2: 0.4,                       // low, mountable, with short bollards
  motoLane: 3.3,                    // motorbikes only
  kerb3: 0.5,                       // low kerb, then the planted buffer
  buffer: 1.0,
  bikeTrack: 3.0, strip: 0.3, walk: 4.2,   // the shared promenade (7.5 m): two-way bike track, tactile paver strip, walking zone
  bay: 3.2, island: 3.2, islandGap: 0.6,   // island: 1.5 m setback behind a barrier + the shelter
  bayLength: 30, bayTaper: 5,       // straight part of the bay and its tapered ends
  islandLength: 24, chicane: 15,    // island platform length; length of each S-curve of the motorbike lane
  tunnelDepth: 3.5, tunnelRamp: 14, // underpass floor depth below the road and the ramp ratio (1:14)
  tunnelStreet: 5.75,               // half width of the cross street the lane runs under
};
const _c = CROSS;
export const X = {
  carInner: _c.median / 2,                                     // 0.5
  carOuter: _c.median / 2 + _c.carLane * _c.carLanes,           // 7.1
};
X.kerbOuter = X.carOuter + _c.kerb;                            // 7.5   (bus lane starts)
X.busOuter = X.kerbOuter + _c.busLane;                         // 11.1
X.motoIn = X.busOuter + _c.kerb2;                              // 11.7
X.motoOuter = X.motoIn + _c.motoLane;                          // 15.9
X.walkIn = X.motoOuter;                                        // 15.3  (carriageway edge; the raised kerb + buffer start here)
X.bikeIn = X.motoOuter + _c.kerb3 + _c.buffer;                 // 16.8  (promenade starts: bike track on the motorbike side)
X.bikeOut = X.bikeIn + _c.bikeTrack;                           // 19.8
X.stripOut = X.bikeOut + _c.strip;                             // 20.1
X.walkOut = X.stripOut + _c.walk;                              // 24.3  (frontage line)
X.carLaneC = [X.carInner + _c.carLane / 2, X.carInner + _c.carLane * 1.5];   // 2.15, 5.45
X.kerbC = (X.carOuter + X.kerbOuter) / 2;                      // 7.3
X.busC = (X.kerbOuter + X.busOuter) / 2;                       // 9.3
X.kerb2C = (X.busOuter + X.motoIn) / 2;                        // 11.4
X.motoC = (X.motoIn + X.motoOuter) / 2;                        // 13.8
X.bufC = (X.motoOuter + X.bikeIn) / 2 + 0.25;                  // 16.3: the hedge row (centre of the 1.0 m buffer behind the 0.5 m kerb)
X.bikeC = (X.bikeIn + X.bikeOut) / 2;                          // 18.3
X.walkC = (X.stripOut + X.walkOut) / 2;                        // 22.2
// stop geometry, on the far side of the bus lane
X.bayIn = X.busOuter;                                          // 11.1
X.bayOut = X.busOuter + _c.bay;                                // 14.3
X.bayC = (X.bayIn + X.bayOut) / 2;                             // 12.7
X.islandIn = X.bayOut;                                         // 14.3
X.islandOut = X.islandIn + _c.island;                          // 16.9
X.islandC = (X.islandIn + X.islandOut) / 2;                    // 15.6
X.stopShift = X.islandOut + _c.islandGap - X.motoIn;           // 5.8: how far the motorbike lane (and the verge) move out at a stop
X.walkInStop = X.walkIn + X.stopShift;                         // 21.1
X.walkOutStop = X.walkOut + X.stopShift;                       // 30.1
X.busRide = X.busC;                                            // buses ride the lane centre
// lateral offsets from the motorbike lane centre: two motorbike files, away from the bay side
export const MOTO_OFF = [-1.0, 0.2];
// the bike track: riders keep left, so those heading -z use the lower-x half of the two-way track (offset in world x, either side of the road)
export const BIKE_OFF = 0.75;
/** Centre x of the promenade bike track at z (positive side): it swings out with the motorbike lane round each island. */
export function bikeCentre(z) { return X.bikeC + X.stopShift * stopAt(z); }
/** Width added by the promenade, relative to the old cross-section (4.0 m kaki lima, 4.2 m motorbike lane): the station district moved out by this much. */
export const FRONT_SHIFT = 3.9;
// The elevated highway and the LRT viaduct stand just beyond the widest verge, so no pier is ever in the kaki lima, a stop or the lanes.
export const DECK_X = -(X.walkOutStop + 2.4);                  // -28.6
export const VIADUCT_X = X.walkOutStop + 2.4;                  //  28.6
export const SHOP_X = X.walkOutStop + 15;                      // shophouse rows stand behind them (41.2)
export const HOME_X = X.walkOutStop + 11.4;                    // homes behind the stops (37.6)
/** Bus stops (same z both sides): clear of the tunnel ramps. The old -30 / -122 / -163 / -208 collided with the underpass. */
export const STOPS = [40, 2, -178, -220];
export const CROSS_STREET_Z = [-12, -96, -182];
export const TUNNEL_Z = -96;                                   // the motorbike lane dips under this cross street
const smooth01 = (t) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
/** Bay profile 0..1 (1 on the straight 30 m, tapering to 0 over 5 m). */
export function bayAt(z) {
  const half = _c.bayLength / 2;
  let best = 0;
  for (let i = 0; i < STOPS.length; i++) {
    const d = Math.abs(z - STOPS[i]);
    const k = d <= half ? 1 : Math.max(0, 1 - (d - half) / _c.bayTaper);
    if (k > best) best = k;
  }
  return best;
}
/** How far the motorbike lane has moved out round the island at z (0..1): 1 along the island, an S over 15 m at each end. */
export function stopAt(z) {
  const half = _c.islandLength / 2;
  let best = 0;
  for (let i = 0; i < STOPS.length; i++) {
    const d = Math.abs(z - STOPS[i]);
    const k = d <= half ? 1 : 1 - smooth01((d - half) / _c.chicane);
    if (k > best) best = k;
  }
  return best;
}
/** Is z inside the zone where the verge is set back (any part of a chicane)? */
export function inStopZone(z) {
  const reach = _c.islandLength / 2 + _c.chicane;
  for (let i = 0; i < STOPS.length; i++) if (Math.abs(z - STOPS[i]) <= reach) return true;
  return false;
}
/** Merged [zHi, zLo] intervals of the stop zones, high z first. */
export function stopZones() {
  const reach = _c.islandLength / 2 + _c.chicane;
  const iv = STOPS.map((s) => [s + reach, s - reach]).sort((a, b) => b[0] - a[0]);
  const out = [];
  iv.forEach((v) => {
    const last = out[out.length - 1];
    if (last && v[0] >= last[1]) last[1] = Math.min(last[1], v[1]); else out.push(v.slice());
  });
  return out;
}
/** Centre x of the motorbike lane at z (positive side; multiply by the side). */
export function motoCentre(z) {
  return X.motoC + X.stopShift * stopAt(z);
}
/** The underpass: floor depth below the road at z (0 outside, 3.5 m on the flat under the cross street, ramps at 1:14). */
export function tunnelDepth(z) {
  const d = Math.abs(z - TUNNEL_Z);
  const flat = _c.tunnelStreet;
  const ramp = _c.tunnelDepth * _c.tunnelRamp;
  if (d <= flat) return _c.tunnelDepth;
  return Math.max(0, _c.tunnelDepth - (d - flat) / _c.tunnelRamp);
}
export const TUNNEL_Z0 = TUNNEL_Z + _c.tunnelStreet + _c.tunnelDepth * _c.tunnelRamp;   // ramp starts (high z)  -41.25
export const TUNNEL_Z1 = TUNNEL_Z - _c.tunnelStreet - _c.tunnelDepth * _c.tunnelRamp;   // ramp ends (low z)    -150.75
/** Height of the motorbike lane surface at z (it follows the dip). */
export function motoY(z) { return -tunnelDepth(z); }

/**
 * The residential street (no motorbike lane): runs along z behind the stop homes, joined to the boulevard by a connector street at
 * its north end (z 112, between two viaduct piers) and by the existing cross street at z -12 at its south end.
 * Cross-section from the centre: 2 x 3.0 m car lanes (30 km/h), 0.3 m kerb, 2.2 m protected bike lane each side, 0.4 m kerb, 2.5 m sidewalk.
 */
export const RES = { x: 62.5, zN: 112, zS: -12, car: 3.0, kerb: 0.3, bike: 2.2, kerb2: 0.4, walk: 2.5, connector: 11.5 };
RES.half = RES.car + RES.kerb + RES.bike + RES.kerb2 + RES.walk;     // 8.4
RES.bikeC = RES.car + RES.kerb + RES.bike / 2;                       // 4.4: centre of each bike lane
RES.walkC = RES.car + RES.kerb + RES.bike + RES.kerb2 + RES.walk / 2;
RES.homeW = RES.x - RES.half - 0.9 - 3.8;                            // x of the homes' row on the boulevard side
RES.homeE = RES.x + RES.half + 0.9 + 3.8;                            // and on the far side

/**
 * The river beside the elevated highway ("Under the highway", spec 2 part B). It comes in from the west horizon, turns south
 * (clear of the Goal 3 site) and runs parallel to the deck, out into the fog. The channel is cut through the ground (scene.js
 * holes the terrain with `riverOutline`), crossed by the cross streets on short bridges. `half` is the channel's half width at ground level.
 */
export const RIVER = { x: -94, zBend: -36, r: 16, half: 14, waterHalf: 8.2, level: -2.8, floor: -3.4, xEnd: -1100, zEnd: -1100 };
/** The park under and beside the deck, between the boulevard verge and the river bank (an exclusion zone for background blocks). */
export const DECK_SITE = { x0: -80, x1: -24, z0: -22, z1: -152 };
let _riverFrames = null;
/** Centreline samples with unit normals: [{ x, z, nx, nz, d }] (d = distance along the river). The normal points to +x on the south leg. */
export function riverFrames() {
  if (_riverFrames) return _riverFrames;
  const R = RIVER, pts = [];
  for (let x = R.xEnd; x < R.x - R.r - 1; x += 45) pts.push([x, R.zBend]);
  const cx = R.x - R.r, cz = R.zBend - R.r;
  for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 - (i / 10) * Math.PI / 2; pts.push([cx + R.r * Math.cos(a), cz + R.r * Math.sin(a)]); }
  for (let z = cz - 12; z > -200; z -= 12) pts.push([R.x, z]);
  for (let z = -200; z > R.zEnd - 1; z -= 50) pts.push([R.x, z]);
  const seg = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1], L = Math.hypot(dx, dz) || 1;
    seg.push([-dz / L, dx / L]);
  }
  let d = 0;
  _riverFrames = pts.map((p, i) => {
    const a = seg[Math.max(0, i - 1)], b = seg[Math.min(seg.length - 1, i)];
    let nx = a[0] + b[0], nz = a[1] + b[1]; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L;
    if (i) d += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    return { x: p[0], z: p[1], nx, nz, d };
  });
  return _riverFrames;
}
/** The channel's outline at ground level, [[x, z], ...] (one side forward, the other back): the hole cut in the terrain. */
export function riverOutline(half = RIVER.half) {
  const f = riverFrames();
  return f.map((p) => [p.x + p.nx * half, p.z + p.nz * half]).concat(f.slice().reverse().map((p) => [p.x - p.nx * half, p.z - p.nz * half]));
}
