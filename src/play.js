import '../styles.css';
import { createManifestoScene } from './scene.js';
import { initSimulator } from './simulator.js';

// The congestion game: the 3D city with the simulator HUD, no scroll story, no gate, no goal stages.
document.body.classList.add('play-page');
const ManifestoScene = createManifestoScene({ mode: 'play' });
initSimulator(ManifestoScene);
