import '../styles.css';
import { createManifestoScene } from './scene.js';
import { initSimulator } from './simulator.js';

// The congestion game: the 3D city with the simulator HUD, no scroll story, no gate, no goal stages.
document.body.classList.add('play-page');
const ManifestoScene = createManifestoScene({ mode: 'play' });
initSimulator(ManifestoScene);

// phone bottom sheet: collapsible so the city can take the whole screen
const sheetBtn = document.getElementById('sim-sheet-toggle');
if (sheetBtn) {
  sheetBtn.addEventListener('click', () => {
    const collapsed = document.body.classList.toggle('sheet-collapsed');
    sheetBtn.setAttribute('aria-expanded', String(!collapsed));
    sheetBtn.innerHTML = collapsed ? 'Show the panel &#9652;' : 'Hide the panel &#9662;';
  });
}
