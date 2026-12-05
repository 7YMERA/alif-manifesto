/**
 * How much free space there is around a point, for placing buildings. Pure data, no DOM.
 * Roads, elevated ramps, landmark plots and the built-up corridor all count as obstacles.
 */
import { clearanceFromRoads, ROADS } from './network.js';
import { LANDMARKS, CORRIDOR, STATION_DISTRICT, SHARED_DISTRICT, RES, RIVER, DECK_SITE, TRANSIT_DEMO, riverFrames } from './layout.js';

const RAMP_PATHS = ROADS.filter((r) => r.kind === 'elevated').map((r) => r.h.map((p) => [p[0], p[2]]));

const RIVER_PTS = riverFrames().map((p) => [p.x, p.z]);

function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const dx = bx - ax, dz = bz - az;
    const L2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return best;
}

/** Free space around (x, z): how far a footprint of radius r may reach before it hits something. */
export function freeSpace(x, z) {
  let free = clearanceFromRoads(x, z);
  RAMP_PATHS.forEach((p) => { free = Math.min(free, distToPolyline(x, z, p) - 4.2); });
  LANDMARKS.forEach(([, lx, lz, lr]) => { free = Math.min(free, Math.hypot(x - lx, z - lz) - lr); });
  // the built-up corridor (shop rows, highway, viaduct) and the rail portals
  if (z < CORRIDOR.zNear && z > CORRIDOR.zFar - 12) free = Math.min(free, Math.abs(x) - CORRIDOR.halfWidth);
  // the station district: signed distance to the rectangle (negative inside)
  const D = STATION_DISTRICT;
  const dx = Math.max(D.x0 - x, x - D.x1, 0), dz = Math.max(D.z1 - z, z - D.z0, 0);
  const inside = x > D.x0 && x < D.x1 && z < D.z0 && z > D.z1;
  free = Math.min(free, inside ? -1 : Math.hypot(dx, dz));
  // the residential street and the homes on both sides of it
  {
    const x0 = RES.homeW - 5, x1 = RES.homeE + 5, z0 = RES.zN + 8, z1 = RES.zS - 8;
    const rdx = Math.max(x0 - x, x - x1, 0), rdz = Math.max(z1 - z, z - z0, 0);
    free = Math.min(free, x > x0 && x < x1 && z < z0 && z > z1 ? -1 : Math.hypot(rdx, rdz));
  }
  // the river (a polyline of its centreline) and the park between it and the highway deck
  free = Math.min(free, distToPolyline(x, z, RIVER_PTS) - RIVER.half - 2);
  {
    const D2 = DECK_SITE, ddx = Math.max(D2.x0 - x, x - D2.x1, 0), ddz = Math.max(D2.z1 - z, z - D2.z0, 0);
    free = Math.min(free, x > D2.x0 && x < D2.x1 && z < D2.z0 && z > D2.z1 ? -1 : Math.hypot(ddx, ddz));
  }
  {
    const T = TRANSIT_DEMO.clear, tdx = Math.max(T.x0 - x, x - T.x1, 0), tdz = Math.max(T.z1 - z, z - T.z0, 0);
    free = Math.min(free, x > T.x0 && x < T.x1 && z < T.z0 && z > T.z1 ? -1 : Math.hypot(tdx, tdz));
  }
  const S = SHARED_DISTRICT;
  const sx = Math.max(S.x0 - x, x - S.x1, 0), sz = Math.max(S.z1 - z, z - S.z0, 0);
  const sIn = x > S.x0 && x < S.x1 && z < S.z0 && z > S.z1;
  free = Math.min(free, sIn ? -1 : Math.hypot(sx, sz));
  return free;
}
