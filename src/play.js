import '../styles.css';
import { createManifestoScene } from './scene.js';
import { initSimulator } from './simulator.js';
import { initTour } from './tour.js';

// The congestion game: the 3D city with the simulator HUD, no scroll story, no gate, no goal stages.
document.body.classList.add('play-page');
const ManifestoScene = createManifestoScene({ mode: 'play' });
initSimulator(ManifestoScene);
if (ManifestoScene) initTour(ManifestoScene, { reduced: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches });

// phone bottom sheet: collapsible so the city can take the whole screen
const sheetBtn = document.getElementById('sim-sheet-toggle');
if (sheetBtn) {
  sheetBtn.addEventListener('click', () => {
    const collapsed = document.body.classList.toggle('sheet-collapsed');
    sheetBtn.setAttribute('aria-expanded', String(!collapsed));
    sheetBtn.innerHTML = collapsed ? 'Show the panel &#9652;' : 'Hide the panel &#9662;';
  });
}
