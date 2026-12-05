import { X, RES, RES_CROSS, STOPS, TUNNEL_Z, DECK_SITE } from './layout.js';
import { SHARED_SITE } from './sharedSpaces.js';
import { STATION_AT } from './stationDistrict.js';
import { DT } from './dreamTransit.js';

/**
 * The Showcase tour: one orbit per highlighted site (spec 3, part 1). Pure data, positions from layout.js.
 * `at` is the point the camera looks at (x, y, z); `r` / `h` are the orbit radius and camera height above the ground, `rP` / `hP` the
 * tighter phone version. `key` is the goal stage the site shows (its people and details); sites with key null show everything at once.
 * `a0` is the start angle (radians; 0 = camera on the +z side), chosen so the first view is open and away from walls.
 */
export const TOUR_SITES = [
  { id: 'lane', name: 'The bus corridor', short: 'Separate lanes', year: 2027, key: 'lane', at: [8, 1, -22], r: 64, h: 40, rP: 84, hP: 52, a0: 0.3,
    caption: 'Buses, motorbikes and bikes each get their own lane, behind a green noise wall.' },
  { id: 'stops', name: 'Island bus stop', short: 'Stops you’d wait at', year: 2028, key: 'stops', at: [X.islandC, 1.2, STOPS[0]], r: 38, h: 24, rP: 52, hP: 34, a0: 5.2,
    caption: 'Set back behind a barrier, with shade, seats, live times and a raised zebra.' },
  { id: 'tunnel', name: 'Motorbike tunnel', short: 'Wide, lit, dry', year: 2027, key: 'lane', at: [X.motoC, 0.5, TUNNEL_Z], r: 44, h: 28, rP: 60, hP: 38, a0: 5.9,
    caption: 'The motorbike lane dips under the cross street: wide, lit and dry.' },
  { id: 'under', name: 'Under the line', short: 'A street, not a car park', year: 2029, key: 'under', at: [31, 1.5, -93], r: 58, h: 66, rP: 76, hP: 84, a0: 0.9,
    caption: 'A shaded walkway, a bike track and the bus stop at the station’s foot.' },
  { id: 'station', name: 'Grand station city', short: 'Homes within 10 minutes', year: 2029, key: 'station', at: [STATION_AT.x - 8, 2, STATION_AT.z + 8], r: 92, h: 72, rP: 120, hP: 92, a0: 0.4,
    caption: 'A plaza instead of a car lot, and homes and shops within a ten-minute walk.' },
  { id: 'transit', name: 'Dream transit', short: 'Open to the sky', year: 2032, key: 'transit', at: [DT.cutX + 6, DT.lift - 6, -112], r: 150, h: DT.lift + 38, rP: 200, hP: DT.lift + 60, a0: 4.55,
    caption: 'Elizabeth-line style: elevated only where it must, daylit box stations, bored tunnels under the dense core, step-free everywhere.' },
  { id: 'bridge', name: 'Low footbridge', short: 'With lifts', year: 2030, key: 'bridges', at: [0, 3, -60], r: 48, h: 28, rP: 64, hP: 38, a0: 0.2,
    caption: 'A low, clean bridge with a lift, joined to the footpath.' },
  { id: 'crossing', name: 'Safe crossing', short: 'Cars wait. Every time.', year: 2031, key: 'crossing', at: [RES.x, 1, RES_CROSS.z], r: 40, h: 26, rP: 54, hP: 34, a0: 3.4,
    caption: 'On a 30 km/h home street, a raised zebra: cars stop, people cross without hurrying.' },
  { id: 'home', name: 'Residential bike street', short: 'Bike lanes, 30 km/h', year: 2027, key: 'lane', at: [RES.x, 1, 52], r: 60, h: 50, rP: 80, hP: 64, a0: 2.4,
    caption: 'Protected bike lanes, 30 km/h and no motorbike lane, right outside the door.' },
  { id: 'deck', name: 'Under the highway', short: 'A riverside park', year: 2027, key: 'deck', at: [(DECK_SITE.x0 + DECK_SITE.x1) / 2 - 12, 0, (DECK_SITE.z0 + DECK_SITE.z1) / 2], r: 92, h: 54, rP: 120, hP: 72, a0: 2.2,
    caption: 'Courts, a riverside walk and terraced banks where there was gravel and parked cars.' },
  { id: 'shared', name: 'Shared spaces', short: 'Car park to park', year: 2033, key: 'shared', at: [SHARED_SITE.x, 2, SHARED_SITE.z], r: 100, h: 60, rP: 130, hP: 80, a0: 1.2,
    caption: 'The store stays. The dead asphalt becomes a park, a plaza and a bus stop.' },
  { id: 'connect', name: 'Door to door', short: 'No car needed', year: 2034, key: 'connect', net: true, at: [10, 0, 0], r: 165, h: 118, rP: 205, hP: 150, a0: 5.6,
    caption: 'Walk, bike and bus joined end to end: every trip connects without a car.' },
  { id: 'finale', name: 'KLCC skyline', short: 'All of it, together', year: 2036, key: null, at: [40, 12, -230], r: 250, h: 84, rP: 300, hP: 110, a0: 0.15,
    caption: 'Ten years on: the same street, with every fix in place.' },
];
export const TOUR_PERIOD = 52;   // seconds per full orbit

