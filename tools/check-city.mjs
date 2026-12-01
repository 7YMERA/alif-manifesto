// Oracle for the 3D city. Run: node tools/check-city.mjs  (or npm run check)
// Fails (exit 1) if any road stops in the middle of the city, a ramp misses its landing, a building
// overlaps a road / landmark / the corridor, or the camera turns too fast, reverses or clips a building.
import { validateNetwork } from '../src/city/network.js';
import { backdropBlocks } from '../src/city/backdrop.js';
import { freeSpace } from '../src/city/clearance.js';
import { validate as validateCamera } from '../src/camera/path.js';

let failed = 0;
const report = (name, problems) => {
  if (problems.length) { failed++; console.log(`FAIL ${name}`); problems.slice(0, 12).forEach((p) => console.log('   - ' + p)); }
  else console.log(`ok   ${name}`);
};

report('road network connectivity', validateNetwork());

// the background city (src/city/backdrop.js): no block may overlap a road, ramp, the station, Goal 3, the corridor or KLCC
const blocks = backdropBlocks();
const cityProblems = [];
if (blocks.length < 120) cityProblems.push(`only ${blocks.length} background blocks; the skyline would look empty`);
blocks.forEach((b, i) => {
  const reach = Math.hypot(b.w, b.d) / 2;
  const free = freeSpace(b.x, b.z);
  if (free < reach) cityProblems.push(`block ${i} at (${b.x.toFixed(0)}, ${b.z.toFixed(0)}) overlaps something by ${(reach - free).toFixed(1)} units`);
  if (b.h > 45.01) cityProblems.push(`block ${i} is ${b.h.toFixed(0)} tall (max 45)`);
});
report(`background city (${blocks.length} instanced blocks)`, cityProblems);

report('camera path', validateCamera(blocks));
process.exit(failed ? 1 : 0);
