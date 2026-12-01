/**
 * How much free space there is around a point, for placing buildings. Pure data, no DOM.
 * Roads, elevated ramps, landmark plots and the built-up corridor all count as obstacles.
 */
import { clearanceFromRoads, ROADS } from './network.js';
import { LANDMARKS, CORRIDOR, STATION_DISTRICT, SHARED_DISTRICT } from './layout.js';

const RAMP_PATHS = ROADS.filter((r) => r.kind === 'elevated').map((r) => r.h.map((p) => [p[0], p[2]]));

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
  const S = SHARED_DISTRICT;
  const sx = Math.max(S.x0 - x, x - S.x1, 0), sz = Math.max(S.z1 - z, z - S.z0, 0);
  const sIn = x > S.x0 && x < S.x1 && z < S.z0 && z > S.z1;
  free = Math.min(free, sIn ? -1 : Math.hypot(sx, sz));
  return free;
}
