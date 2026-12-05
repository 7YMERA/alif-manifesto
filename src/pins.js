import { DECK_X, SHOP_X, X, STOPS, RES, RES_CROSS, FRONT_SHIFT, HOME_X, motoCentre, bikeCentre } from './city/layout.js';
import { JOURNEY } from './city/connections.js';
import { DT } from './city/dreamTransit.js';

/** Pins for the goal stages (and the Showcase tour): `at` is a world point [x, y, z]; `tone` is ok / rail / bad. Shared by src/app.js and src/tour.js. */
export const GOAL_PINS = {
  skyline: [
    { label: 'Sky & sunlight back', at: [DECK_X, 9, -80], tone: 'ok' },
    { label: 'Shops facing a living street', at: [-(SHOP_X - 5), 3.5, -62], tone: 'ok' },
    { label: 'Room for trees, stalls & people', at: [DECK_X, 1.2, -50], tone: 'ok' }
  ],
  highways: [
    { label: 'Still busy: cars & trucks on top', at: [DECK_X, 9.2, -100], tone: 'rail' },
    { label: 'Vines & flowers on every pier', at: [DECK_X, 3.4, -108], tone: 'ok' },
    { label: 'No new mega-highways', at: [-30, 1.5, -92], tone: 'bad' }
  ],
  stops: [
    { label: 'Set back, behind a barrier', at: [X.islandIn + 0.14, 1.1, 46], tone: 'ok' },
    { label: 'Shade & seats', at: [X.islandC, 3.0, 40], tone: 'ok' },
    { label: 'Live arrival times', at: [X.islandC + 0.8, 2.6, 45], tone: 'rail' },
    { label: 'Raised zebra to the island', at: [21.4, 0.3, 41], tone: 'ok' },
    { label: 'Was: one step from the traffic', at: [X.islandIn + 0.2, 1.9, 40.9], tone: 'bad' },
    { label: 'Was: a pole and a puddle', at: [X.islandIn + 1.1, 0.4, 41.6], tone: 'bad' },
    { label: 'Home streets: bike lanes, no motorbike lane', at: [RES.x, 1.2, 40], tone: 'ok' }
  ],
  deck: [
    { label: 'Courts in the shade of the highway', at: [-31, 2.4, -61], tone: 'ok' },
    { label: 'Riverside walk & bike track', at: [-72, 0.6, -120], tone: 'ok' },
    { label: 'Terraced banks + wetland hold the flood', at: [-85.5, -1.4, -80], tone: 'rail' },
    { label: 'Was: gravel & parked cars', at: [-37.5, 1.3, -110], tone: 'bad' },
    { label: 'Rain gardens, permeable paving', at: [-38.6, 0.5, -36], tone: 'ok' }
  ],
  under: [
    { label: 'Shaded walkway under the line', at: [29.8, 2.2, -72], tone: 'ok' },
    { label: 'Bike track, joined to the network', at: [26.5, 0.5, -52], tone: 'ok' },
    { label: 'Lift down, bus stop steps away', at: [33.4, 3.6, -108], tone: 'rail' },
    { label: 'Was: fences and parked cars', at: [24.7, 1.3, -128], tone: 'bad' }
  ],
  bridges: [
    { label: 'Low, with a lift', at: [16, 6, -60], tone: 'ok' },
    { label: 'Joined to the kaki lima', at: [17.5, 0.6, -64], tone: 'ok' },
    { label: 'Clean & maintained', at: [0, 6.6, -60], tone: 'rail' }
  ],
  jalan: [
    { label: 'Buses every evening & weekend', at: [13.6, 3.2, -178], tone: 'rail' },
    { label: 'Bike tracks in the neighbourhood, the bus for far', at: [22.8 + FRONT_SHIFT, 1.4, -128], tone: 'ok' },
    { label: 'No lift from a parent needed', at: [15.6, 2.2, -180], tone: 'ok' }
  ],
  lane: [
    { label: 'Bus lane: buses only', at: [X.busC, 0.5, -4], tone: 'rail' },
    { label: 'Motorbike lane: motorbikes only, 50 km/h', at: [motoCentre(-27), 0.3, -27], tone: 'rail' },
    { label: 'Bike track + wide sidewalk, behind the trees', at: [bikeCentre(-18), 0.5, -18], tone: 'ok' },
    { label: 'Green noise wall', at: [X.kerbC, 1.5, -10], tone: 'ok' },
    { label: 'Island stop + raised zebra', at: [X.islandC, 2.6, 2], tone: 'ok' },
    { label: 'Motorbike tunnel: wide, lit, dry', at: [X.motoC, 0.4, -40], tone: 'ok' },
    { label: 'Homes right behind the stop', at: [HOME_X, 6, 2], tone: 'ok' }
  ],
  station: [
    { label: 'Grand station', at: [40 + FRONT_SHIFT, 10, -128], tone: 'rail' },
    { label: 'Plaza, was a car park', at: [31 + FRONT_SHIFT, 1, -128], tone: 'ok' },
    { label: 'Bus interchange, step-free', at: [38 + FRONT_SHIFT, 4, -62], tone: 'rail' },
    { label: 'Homes & shops, 10-minute walk', at: [72 + FRONT_SHIFT, 32, -62], tone: 'ok' },
    { label: 'Komuter every few minutes', at: [74.2 + FRONT_SHIFT, 5, -128], tone: 'rail' }
  ],
  shared: [
    { label: 'Was an empty car park', at: [-105, 0.4, 10], tone: 'bad' },
    { label: 'Parking stacked into one building', at: [-88, 19.5, 62], tone: 'rail' },
    { label: 'Shops, food & a bus stop underneath', at: [-68, 1.5, 62], tone: 'ok' },
    { label: 'Futsal, playground, wakaf', at: [-83, 1, 8], tone: 'ok' },
    { label: 'Pasar malam plaza', at: [-158, 3.5, 62], tone: 'ok' }
  ],
  crossing: [
    { label: 'Raised zebra at street level, 30 km/h', at: [RES.x, 0.5, RES_CROSS.z], tone: 'ok' },
    { label: 'Cars wait. Every time.', at: [RES.x - 1.5, 1.6, RES_CROSS.z + 8.5], tone: 'ok' },
    { label: 'Taught in driving school: pedestrians first', at: [RES.x - 1.5, 1.4, RES_CROSS.z + 8], anchor: 'lplate', tone: 'ok' },
    { label: 'Kerb build-outs: a short, visible crossing', at: [RES.x + 6.4, 0.6, RES_CROSS.z - 4.4], tone: 'ok' },
    { label: 'Near the school: slow street', at: [RES.x + RES.half - 0.9, 3.0, RES_CROSS.z - 12], tone: 'rail' },
    { label: 'Today: fast cars, nowhere to cross', at: [RES.x + 1.5, 1.0, RES_CROSS.z - 14], when: 'old', tone: 'bad' },
    { label: 'Today: a parent and child wait and hope', at: [RES.x - 7.0, 1.6, RES_CROSS.z], when: 'old', tone: 'bad' }
  ],
  // dream transit: the model's own frame (x from the cut face DT.cutX, y above DT.lift, z world); the 2026 pin points at the plot as it is today
  transit: [
    { label: 'Elevated only where it must', at: [DT.cutX + DT.trackX, DT.lift + 9.4, 62], tone: 'ok' },
    { label: 'Portal: down into the ground', at: [DT.cutX + DT.trackX, DT.lift - 1.5, -24], tone: 'rail' },
    { label: 'Open roof: daylight to the platforms', at: [DT.cutX + 9, DT.lift + 6.8, -84], tone: 'ok' },
    { label: 'Ticket hall opens onto a square, with buses and bikes', at: [DT.cutX + DT.depth + 9, DT.lift + 4.2, -78], tone: 'ok' },
    { label: 'Bored tunnels under the dense core', at: [DT.cutX + DT.trackX, DT.lift - 14, -150], tone: 'rail' },
    { label: 'Platform screen doors', at: [DT.cutX + 4.35, DT.lift - 16.4, -208], tone: 'ok' },
    { label: 'Step-free: lifts at every station', at: [DT.cutX - 4.4, DT.lift - 9, -213], tone: 'ok' },
    { label: 'Today: stairs, no shade, no daylight', at: [DT.x - 40 + 47.4, 5.5, -122], when: 'old', tone: 'bad' },
    { label: 'Today: a footbridge over a highway', at: [DT.x - 40 + 29, 6.4, 4.7], when: 'old', tone: 'bad' }
  ],
  // door to door: the traveller's legs (`anchor: 'journey'` follows the traveller; `win` is the stage-t window), and the breaks shown in 2026 (`when: 'old'`)
  connect: [
    ...JOURNEY.pins.map((p) => ({ label: p.label, at: [0, 0, 0], anchor: 'journey', win: p.t, tone: p.leg === 3 ? 'rail' : 'ok' })),
    { label: 'Today: you\u2019d drive', at: [0, 0, 0], anchor: 'journey', when: 'old', tone: 'bad' },
    { label: 'The bike lane ends at the highway', at: [X.bikeC + 1, 1.4, 100], when: 'old', tone: 'bad' },
    { label: 'A pole by fast traffic', at: [-X.islandC - 1.5, 1.6, STOPS[0] + 3], when: 'old', tone: 'bad' },
    { label: 'The walk is cut by a car park', at: [31.55, 1.6, -66], when: 'old', tone: 'bad' }
  ]
};
