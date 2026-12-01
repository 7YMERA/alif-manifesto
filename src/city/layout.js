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
 * Malaysia drives on the LEFT, so traffic heading away from the camera (-z) uses the -x side and the bus + motorbike lane is the
 * leftmost lane of each direction, i.e. the outermost one. At stops a bay indents into the verge and the bike track and kaki lima
 * shift out behind it (the same 2.2 m and 4 m, just 3.2 m further out).
 */
export const CROSS = {
  median: 1.0,        // shared kerb, centred on x = 0
  carLane: 3.3, carLanes: 2,
  kerb: 0.4,          // separator between the car lanes and the bus + motorbike lane
  busLane: 4.5,       // wide enough for a bus, with room for a motorbike to pass a stopped one
  bay: 3.2,           // lay-by at stops
  bikeTrack: 2.2,     // raised protected track
  walk: 4.0,          // kaki lima
  bayLength: 24,      // straight part of a bay (a 3 m taper at each end is added)
  bayTaper: 3,
};
const _c = CROSS;
export const X = {
  carInner: _c.median / 2,                                   // 0.5
  carOuter: _c.median / 2 + _c.carLane * _c.carLanes,         // 7.1
  kerbOuter: _c.median / 2 + _c.carLane * _c.carLanes + _c.kerb,   // 7.5
  busOuter: _c.median / 2 + _c.carLane * _c.carLanes + _c.kerb + _c.busLane,   // 12.0 (edge of the carriageway)
};
X.carLaneC = [X.carInner + _c.carLane / 2, X.carInner + _c.carLane * 1.5];   // 2.15, 5.45
X.kerbC = (X.carOuter + X.kerbOuter) / 2;                    // 7.3
X.busC = (X.kerbOuter + X.busOuter) / 2;                     // 9.75
X.busRide = X.busC + 0.35;     // buses ride on the bay side of the lane centre (the Bus is 2.8 m wide)
X.bikeRide = X.kerbOuter + 0.5;  // motorbikes ride hard on the inner side, 0.3 m clear of a bus
X.bikeIn = X.busOuter;                                       // 12.0
X.bikeC = X.bikeIn + _c.bikeTrack / 2;                       // 13.1
X.walkIn = X.bikeIn + _c.bikeTrack;                          // 14.2
X.walkOut = X.walkIn + _c.walk;                              // 18.2 (frontage line)
X.bayIn = X.busOuter;                                        // 12.0
X.bayOut = X.busOuter + _c.bay;                              // 15.2
X.bayC = (X.bayIn + X.bayOut) / 2;                           // 13.6
X.bikeCStop = X.bayOut + _c.bikeTrack / 2;                   // 16.3 (track behind a bay)
X.walkOutStop = X.bayOut + _c.bikeTrack + _c.walk;           // 21.4
// The elevated highway and the LRT viaduct stand just beyond the widest verge (the one behind a bay), so no pier is ever in the
// bike track, the kaki lima or a bay. Their piers are 1.2 m clear of the verge edge.
export const DECK_X = -(X.walkOutStop + 2.4);     // -23.8
export const VIADUCT_X = X.walkOutStop + 2.4;     //  23.8
export const SHOP_X = X.walkOutStop + 15;          // shophouse rows stand behind them (36.4)
export const HOME_X = X.walkOutStop + 11.4;        // homes behind the stops (32.8)
/** Bus stops (same z on both sides, clear of the cross streets, the jejantas at -46 / -142 and the raised zebra at -70). */
export const STOPS = [-30, -122, -163, -208];
/** Is z inside a bay (including its tapers)? Returns 0..1, 1 on the straight part. */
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
/** Bike-track centre x for a given z (it jogs out behind each bay), signed by side (-1 left, +1 right). */
export function bikeTrackX(side, z) {
  const k = bayAt(z);
  return side * (X.bikeC + (X.bikeCStop - X.bikeC) * k * k * (3 - 2 * k));
}
