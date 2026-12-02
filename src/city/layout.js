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
  ['klcc', 80, -430, 48],   // the only landmark left (owner decision): seen on the right of the straight road from the finale
];

/** The built-up corridor where shop rows, the highway and the viaduct live. */
export const CORRIDOR = { halfWidth: 38, zNear: 340, zFar: -250 };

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
 *   median kerb | 2 car lanes | kerb | BUS lane (buses only) | low mountable kerb with bollards | MOTORBIKE lane (outermost,
 *   Federal Highway style, with a 1.3 m "slow side" on its outer edge that cyclists may use) | kerb | kaki lima.
 * Cyclists have no boulevard-length track: dedicated, wider bike tracks live in the station district and the neighbourhoods.
 * At a stop the bus lane widens into a bay, a 2.6 m island carries the shelter, the motorbike lane chicanes around the island and
 * crosses a raised zebra, and the kaki lima sits behind it. Near the z -96 cross street the motorbike lane dips under it.
 */
export const CROSS = {
  median: 1.0,                      // shared kerb, centred on x = 0
  carLane: 3.3, carLanes: 2,
  kerb: 0.4,                        // between the car lanes and the bus lane
  busLane: 3.6,                     // buses only
  kerb2: 0.6,                       // low, mountable, with short bollards
  motoLane: 4.2, slowSide: 1.3,     // the slow side is on the outer edge; motorbikes pass on the inner 2.9 m
  kerb3: 0.5,
  walk: 4.0,                        // kaki lima
  bay: 3.2, island: 2.6, islandGap: 0.6,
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
X.walkIn = X.motoOuter + _c.kerb3;                             // 16.4
X.walkOut = X.walkIn + _c.walk;                                // 20.4  (frontage line)
X.carLaneC = [X.carInner + _c.carLane / 2, X.carInner + _c.carLane * 1.5];   // 2.15, 5.45
X.kerbC = (X.carOuter + X.kerbOuter) / 2;                      // 7.3
X.busC = (X.kerbOuter + X.busOuter) / 2;                       // 9.3
X.kerb2C = (X.busOuter + X.motoIn) / 2;                        // 11.4
X.motoC = (X.motoIn + X.motoOuter) / 2;                        // 13.8
X.slowIn = X.motoOuter - _c.slowSide;                          // 14.6
X.slowC = (X.slowIn + X.motoOuter) / 2;                        // 15.25  (offset from the lane centre: +1.45)
// stop geometry, on the far side of the bus lane
X.bayIn = X.busOuter;                                          // 11.1
X.bayOut = X.busOuter + _c.bay;                                // 14.3
X.bayC = (X.bayIn + X.bayOut) / 2;                             // 12.7
X.islandIn = X.bayOut;                                         // 14.3
X.islandOut = X.islandIn + _c.island;                          // 16.9
X.islandC = (X.islandIn + X.islandOut) / 2;                    // 15.6
X.stopShift = X.islandOut + _c.islandGap - X.motoIn;           // 5.8: how far the motorbike lane (and the verge) move out at a stop
X.walkInStop = X.walkIn + X.stopShift;                         // 22.2
X.walkOutStop = X.walkOut + X.stopShift;                       // 26.2
X.busRide = X.busC;                                            // buses ride the lane centre
// lateral offsets from the motorbike lane centre: two motorbike files on the inner 2.9 m, cyclists on the slow side
export const MOTO_OFF = [-1.6, -0.6];
export const CYCLE_OFF = _c.motoLane / 2 - _c.slowSide / 2;    // +1.45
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
