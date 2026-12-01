/**
 * Shared layout constants for the 3D Klang Valley corridor. Pure data, no DOM and no
 * three.js import, so tools/check-city.mjs can run it in Node.
 *
 * Axes: the story runs along -z (Shah Alam at +z, KL at -z). The boulevard is x = 0.
 */

export const MAIN = { width: 17.6, zStart: 330, zEnd: -760 };   // the boulevard now runs dead straight to the horizon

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
