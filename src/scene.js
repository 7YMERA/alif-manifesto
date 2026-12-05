import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createGoldenHourPMREM } from './mirage/env.js';
import { buildGroundRoads, buildHighwayRamps, applyHorizonFade, deckRibbonGeometry } from './city/roadMesh.js';
import { RES_CROSS, riverOutline, BASIN, MODEL_SCALE, CROSS, X, STOPS, DECK_X, VIADUCT_X, SHOP_X, MOTO_OFF, BIKE_OFF, FRONT_SHIFT, RES, TUNNEL_Z, TUNNEL_Z0, TUNNEL_Z1, stopAt, inStopZone, stopZones, motoCentre, motoY, bikeCentre } from './city/layout.js';
import { buildStreet } from './city/street.js';
import { buildTunnel } from './city/tunnel.js';
import { buildBackdropMesh } from './city/backdrop.js';
import { buildHomes } from './city/homes.js';
import { clusterSimplify } from './city/simplify.js';
import { promenadeTrees } from './city/promenade.js';
import { residentialTrees } from './city/residential.js';
import { cameraPose } from './camera/path.js';
import { orientAndSmooth } from './city/landmarkNormals.js';
import { createPost } from './post.js';
import { createBusMotoLane } from './city/busMotoLane.js';
import { createResCrossing } from './city/resCrossing.js';
import { createDreamTransit, createTransitToday, DT } from './city/dreamTransit.js';
import { createStationDistrict, HIDDEN_SHOP_ROWS } from './city/stationDistrict.js';
import { createUnderLine, UL } from './city/underLine.js';
import { createUnderDeck } from './city/underDeck.js';
import { createSharedSpaces } from './city/sharedSpaces.js';
import { createConnections, FEEDERS, JOURNEY, feederAt, pointOn, bridgeY, BRIDGE_Z0, MODE_COL } from './city/connections.js';
import { TOUR_SITES, TOUR_PERIOD } from './city/tourSites.js';
import { createSurfaces } from './city/surfaces.js';
import { mergeScene, bakeVertexColors } from './city/mergeModel.js';
import { InstancedSet } from './city/instancedSet.js';
import { BufferGeometryUtils } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mergeStaticGroup } from './city/mergeStatic.js';
import { addBusPassengers } from './city/busPassengers.js';

export function createManifestoScene({ mode = 'story' } = {}) {
  const playMode = mode === 'play';
  const canvas = document.getElementById('scene-canvas');
  if (!canvas) {
    return {
      setScrollProgress: () => {},
      setCompareRatio: () => {},
      setGoalProgress: () => {},
      setGoalHold: () => {},
      getGoalFactor: () => 0,
      getAnchor: () => null,
      triggerBusDeparture: () => {}
    };
  }

  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedQuery.matches;
  if (reducedQuery.addEventListener) {
    reducedQuery.addEventListener('change', (e) => { reducedMotion = e.matches; });
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
  } catch {
    return null;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth <= 820 ? 1.0 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  const isPhone = window.innerWidth <= 820;
  renderer.shadowMap.enabled = !isPhone;           // no shadows at all on phones
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMappingExposure = 1.12;
  // With post-processing the filmic curve runs after bloom (src/post.js); without it the renderer does it.
  let post = null;

  const scene = new THREE.Scene();
  scene.environment = createGoldenHourPMREM(renderer);

  const GOLDEN_PALETTE = {
    skyTop: new THREE.Color(0x1e5aa8),
    skyMid: new THREE.Color(0x8dbbe6),
    skyHorizon: new THREE.Color(0xd8e8f4),
    fog: new THREE.Color(0xcfe1f0),          // 2036: clear, slightly blue-white air so the far skyline stays crisp
    sun: new THREE.Color(0xffe3b8),
    sunInt: 1.98,
    hemiSky: new THREE.Color(0xd6e6ff),
    hemiGround: new THREE.Color(0x9c7e5c),
    hemiInt: 0.94
  };

  scene.background = GOLDEN_PALETTE.fog.clone();
  scene.fog = new THREE.FogExp2(GOLDEN_PALETTE.fog.getHex(), 0.0020);

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 1.5, 2000);
  camera.position.set(-X.busC, 2.05, 61.2);

  post = createPost(renderer, scene, camera);
  renderer.toneMapping = post ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;

  const hemiLight = new THREE.HemisphereLight(
    GOLDEN_PALETTE.hemiSky,
    GOLDEN_PALETTE.hemiGround,
    GOLDEN_PALETTE.hemiInt
  );
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(GOLDEN_PALETTE.sun, GOLDEN_PALETTE.sunInt);
  sunLight.position.set(85, 78, 55);
  sunLight.castShadow = !isPhone;
  const shadowRes = 1024;
  sunLight.shadow.mapSize.width = shadowRes;
  sunLight.shadow.mapSize.height = shadowRes;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 450;
  const shadowExtent = 140;
  sunLight.shadow.camera.left = -shadowExtent;
  sunLight.shadow.camera.right = shadowExtent;
  sunLight.shadow.camera.top = shadowExtent;
  sunLight.shadow.camera.bottom = -shadowExtent;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);
  scene.add(sunLight.target);
  const SUN_OFFSET = new THREE.Vector3(85, 78, 55);

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function b64(str, TypedArr) {
    const bin = atob(str);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new TypedArr(u.buffer);
  }

  // =========================================================================
  // 1. Golden Hour Sky Dome, Sun Halo & Sculpted Klang Valley Basin Terrain
  // =========================================================================

  const SUN_SKY_DIR = new THREE.Vector3(0.24, 0.21, -0.948).normalize();
  const skyUniforms = {
    uTop: { value: GOLDEN_PALETTE.skyTop.clone() },
    uMid: { value: GOLDEN_PALETTE.skyMid.clone() },
    uHorizon: { value: GOLDEN_PALETTE.skyHorizon.clone() },
    uSunDir: { value: SUN_SKY_DIR },
    uSunGlow: { value: 0.0 },
    uSky: { value: new THREE.DataTexture(new Uint8Array([200, 220, 245, 255]), 1, 1, THREE.RGBAFormat) },
    uPhoto: { value: 0.0 },     // 0 = today's smog gradient, 1 = the 2036 photo sky
    uYaw: { value: 0.0556 },    // turns the photo so its sun sits where the scene's sun is
    uGain: { value: 1.12 },
    uEve: { value: 0.0 }
  };
  skyUniforms.uSky.value.needsUpdate = true;
  // 2036 sky: Poly Haven kloofendal_48d_partly_cloudy_puresky (CC0), see assets/city/SKY_CREDITS.md. Loaded lazily.
  new THREE.TextureLoader().load('./assets/city/sky_2036.jpg', (t) => {
    t.generateMipmaps = false;          // no mip seam where the equirect wraps
    t.minFilter = THREE.LinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.wrapS = THREE.RepeatWrapping;
    skyUniforms.uSky.value = t;
    skyPhotoReady = true;
  }, undefined, () => {});

  let skyPhotoReady = false;
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader:
      'varying vec3 vWorldPos; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vWorldPos = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader:
      'uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHorizon; uniform vec3 uSunDir; uniform float uSunGlow; varying vec3 vWorldPos;' +
      'uniform sampler2D uSky; uniform float uPhoto; uniform float uYaw; uniform float uGain; uniform float uEve;' +
      'void main() {' +
      '  vec3 dir = normalize(vWorldPos);' +
      '  float h = dir.y;' +
      '  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, max(h, 0.0)));' +
      '  col = mix(col, uTop, smoothstep(0.20, 0.76, max(h, 0.0)));' +
      '  vec2 suv = vec2(atan(dir.x, -dir.z) / 6.2831853 + 0.5 + uYaw, 0.5 + asin(clamp(dir.y, -1.0, 1.0)) / 3.14159265);' +
      '  vec3 photo = texture2D(uSky, suv).rgb * uGain;' +
      '  photo = mix(photo, photo * vec3(1.0, 0.70, 0.52) + vec3(0.22, 0.08, 0.0), uEve);' +
      '  photo = mix(uHorizon, photo, smoothstep(-0.03, 0.10, dir.y));' +   // the horizon melts into the fog colour
      '  float sunDot = max(dot(dir, uSunDir), 0.0);' +
      '  float halo = pow(sunDot, 10.0) * 0.42 + pow(sunDot, 96.0) * 0.85;' +
      '  float disc = smoothstep(0.9982, 0.9994, sunDot) * 1.4;' +
      '  col += vec3(1.0, 0.78, 0.46) * (halo + disc) * uSunGlow * (1.0 - uPhoto);' +
      '  col = mix(col, photo, uPhoto);' +
      '  gl_FragColor = vec4(col, 1.0);' +
      '}'
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), skyMat));

  // Warm golden lens-halo sprite behind KL skyline (mirage-study + cloud-pass skill)
  const sunHaloCanvas = document.createElement('canvas');
  sunHaloCanvas.width = 128;
  sunHaloCanvas.height = 128;
  const sctx = sunHaloCanvas.getContext('2d');
  const sgrad = sctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  sgrad.addColorStop(0.0, 'rgba(255, 250, 232, 1.0)');
  sgrad.addColorStop(0.18, 'rgba(255, 214, 140, 0.85)');
  sgrad.addColorStop(0.45, 'rgba(255, 178, 89, 0.28)');
  sgrad.addColorStop(0.75, 'rgba(255, 160, 72, 0.08)');
  sgrad.addColorStop(1.0, 'rgba(255, 160, 72, 0.0)');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 128, 128);
  const sunHaloMat = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(sunHaloCanvas),
    color: 0xffd28a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
  const sunHaloSprite = new THREE.Sprite(sunHaloMat);
  sunHaloSprite.position.set(240, 185, -920);
  sunHaloSprite.scale.set(290, 290, 1);
  scene.add(sunHaloSprite);

  const world = new THREE.Group();
  scene.add(world);

  // Ground: one flat plane with a tiling CC0 grass texture (~7 m per tile, normal map on desktop), a very low-frequency
  // colour variation so it never reads as a repeating carpet, and the scene fog melting it into the sky at distance.
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x7f9460, roughness: 0.95, metalness: 0.0 });
  // (one hole per side over the underpass trench; the street module covers it at grade in 2026)
  const groundShape = new THREE.Shape();
  groundShape.moveTo(-3500, -2300); groundShape.lineTo(3500, -2300); groundShape.lineTo(3500, 4700); groundShape.lineTo(-3500, 4700); groundShape.closePath();
  [-1, 1].forEach((sd) => {
    const h = new THREE.Path();
    const x0 = sd > 0 ? X.busOuter : -X.walkIn, x1 = sd > 0 ? X.walkIn : -X.busOuter;
    h.moveTo(x0, -TUNNEL_Z0); h.lineTo(x0, -TUNNEL_Z1); h.lineTo(x1, -TUNNEL_Z1); h.lineTo(x1, -TUNNEL_Z0); h.closePath();
    groundShape.holes.push(h);
  });
  {   // the river channel (src/city/underDeck.js fills it): outline from layout.js, shape y = -z
    const h = new THREE.Path();
    riverOutline().forEach(([x, z], i) => (i ? h.lineTo(x, -z) : h.moveTo(x, -z)));
    h.closePath();
    groundShape.holes.push(h);
  }
  const groundGeo = new THREE.ShapeGeometry(groundShape);
  groundGeo.rotateX(-Math.PI / 2);                // shape y -> world -z
  const terrain = new THREE.Mesh(groundGeo, groundMat);
  terrain.position.set(0, -0.15, 0);
  terrain.receiveShadow = true;
  world.add(terrain);

  // =========================================================================
  // 2. Shah Alam -> KL Corridor Boulevard & KLCC Perimeter Ring Road
  // =========================================================================

  // Real CC0 surface textures (ambientCG), lazy: flat colours until they arrive (src/city/surfaces.js, assets/textures/CREDITS.md)
  const phoneSurf = window.innerWidth <= 820;
  const surfaces = createSurfaces({ phone: phoneSurf, maxAnisotropy: renderer.capabilities.getMaxAnisotropy() });
  surfaces.use('grass', groundMat, 7.0, (m) => { m.color.setHex(0xd9e2c4); });
  {
    // large-scale blotches (value noise over ~200 m) multiplied into the grass, plus a slow warm/cool drift
    const prevCompile = groundMat.onBeforeCompile;
    groundMat.onBeforeCompile = (shader, r) => {
      if (prevCompile) prevCompile(shader, r);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          float gHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          float gNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(gHash(i), gHash(i + vec2(1.0, 0.0)), f.x), mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), f.x), f.y); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          #ifdef USE_MAP
            vec2 gW = vUv * 7.0;
            float gBig = gNoise(gW / 210.0) * 0.6 + gNoise(gW / 70.0) * 0.4;
            diffuseColor.rgb *= mix(vec3(0.74, 0.80, 0.66), vec3(1.10, 1.06, 0.90), gBig);
          #endif`);
    };
    groundMat.customProgramCacheKey = () => 'groundBlotch';
  }
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x333a44, roughness: 0.88 });
  const farAsphaltMat = applyHorizonFade(asphaltMat.clone(), 560, 625); // boulevard and cross streets melt into the haze
  surfaces.use('asphalt', farAsphaltMat, 3.2, (m) => { m.color.setHex(0xb4bac4); });   // the texture carries the dark; the tint keeps it blue-grey
  // (the KLCC ring road and its arterials were removed: the boulevard runs straight to the horizon, see src/city/network.js)

  const uglySidewalkCol = new THREE.Color(0x77736b);      // 2026: darker, stained
  const prettySidewalkCol = new THREE.Color(0xd6cbb8);    // 2036: clean warm sandstone
  let sidewalkGain = 1;                                    // lifts the tint once the paving texture (darker than flat grey) loads
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: uglySidewalkCol.clone(), roughness: 0.86 });

  surfaces.use('paving', sidewalkMat, 3.0, () => { sidewalkGain = 1.55; });
  const sidewalkMeshes = [];

  // Cross-streets (merged with the carriageway strips into one mesh by buildStreet)
  const roadsG = new THREE.Group();
  world.add(roadsG);
  // Fix D: the cross streets stop at the boulevard's promenade edge (x +-24.3): no street runs across the car lanes. Cars only turn LEFT in and LEFT out
  // (left-hand traffic), the median stays whole, and only buses cross the bus lane / motorbike lane / promenade, through a signalled bus gate (busTurns.js).
  [-12, -96, -182].forEach((cz) => {
    [-1, 1].forEach((sd) => {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(470 - X.walkOut, 0.10, 11.5), farAsphaltMat);
      cross.renderOrder = -10;
      cross.position.set(sd * (X.walkOut + (470 - X.walkOut) / 2), 0.05, cz);
      cross.receiveShadow = true;
      roadsG.add(cross);
    });
  });

  // Enforced RapidKL Cobalt Bus Lanes (x = ±2.4) & Emerald Bike Lanes (x = ±7.1)
  const busLaneMat = new THREE.MeshStandardMaterial({
    color: 0x0047ab,
    roughness: 0.52,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const bikeLaneMat = new THREE.MeshStandardMaterial({
    color: 0x0e7c59,
    roughness: 0.6,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const motoLaneMat = new THREE.MeshStandardMaterial({ color: 0xb4600a, roughness: 0.7, transparent: true, opacity: 0, depthWrite: false });   // warm ochre: clearly not the cobalt bus lane
  const zebraMat = new THREE.MeshBasicMaterial({ color: 0xf7f5ef, transparent: true, opacity: 0, depthWrite: false });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xe3dfd5, transparent: true, opacity: 0.82, depthWrite: false });

  [-X.busC, X.busC].forEach((bx) => {
    const bl = new THREE.Mesh(new THREE.PlaneGeometry(CROSS.busLane, 326), busLaneMat);
    bl.rotation.x = -Math.PI / 2;
    bl.position.set(bx, 0.13, -90);
    world.add(bl);
  });

  // The street itself, from the cross-section constants (src/city/street.js): road strips, 2026 and 2036 verges, floating bus stop
  // islands, the motorbike lane ribbon; plus the underpass beneath the z -96 cross street (src/city/tunnel.js).
  const street = buildStreet({ roads: roadsG, world, roadMat: farAsphaltMat, sidewalkMat, sidewalkMeshes, busLaneMat, motoLaneMat, surfaces, asphaltMat });
  const tunnel = buildTunnel();
  tunnel.name = 'tunnel'; street.g36.name = 'g36'; street.g26.name = 'g26';
  world.add(tunnel);
  const underLine = createUnderLine({ surfaces });
  underLine.g36.name = 'ul36'; underLine.g26.name = 'ul26';
  world.add(underLine.g36, underLine.g26);
  const underDeck = createUnderDeck({ surfaces });   // the river, and the land under the highway deck
  // Dream transit (spec 4, part C): the cutaway diorama east of the station district, and the same plot as it is today (the 2026 hold)
  const transit = createDreamTransit();
  world.add(transit.group);
  const transitToday = createTransitToday();
  world.add(transitToday.group);
  underDeck.group.name = 'underDeck'; underDeck.g36.name = 'ud36'; underDeck.g26.name = 'ud26';
  world.add(underDeck.group);
  // groups the Showcase tour hides while it orbits a site far away from them (cheap distance toggles; the stage code sets `visible` again each frame)
  const tourFar = [{ o: underLine.g36, x: 30, z: -93, r: 70, m: true }, { o: underLine.g26, x: 30, z: -93, r: 70, m: true }, { o: underDeck.g36, x: -52, z: -87, r: 70, m: true }, { o: underDeck.g26, x: -52, z: -87, r: 70, m: true }];
  street.g36.visible = false;
  // End to end (spec 3, part 2): the network overlay (bus, bike, walk, rail ribbons joined at interchange nodes), the few links that were missing,
  // the feeder buses and the traveller of the 'Door to door' stage.
  const conn = createConnections();
  conn.group.name = 'connections'; conn.links.name = 'connectLinks';
  world.add(conn.group, conn.links);
  // Fix 2: separate bus and motorbike lanes (kerbs, posts, road text) and a raised at-grade crossing
  const resCrossing = createResCrossing();
  world.add(resCrossing.group);
  const busMotoLane = createBusMotoLane({ THREE });
  busMotoLane.group.name = 'busMotoLane';
  world.add(busMotoLane.group);
  // Fix D: the raised crossing across the whole boulevard is gone; the 'safe crossing' now lives on the residential street (src/city/resCrossing.js)

  // centre dashes and zebra bars: one instanced draw each (they used to be ~80 separate meshes)
  {
    const dashGeo = new THREE.PlaneGeometry(0.18, 3.6); dashGeo.rotateX(-Math.PI / 2);
    const zs = []; for (let z = 68; z >= -700; z -= 8) zs.push(z);
    const dashXs = [0, -(X.carInner + CROSS.carLane), X.carInner + CROSS.carLane];   // centre line + the line between the two car lanes
    const dashes = new THREE.InstancedMesh(dashGeo, dashMat, zs.length * dashXs.length);
    const m4 = new THREE.Matrix4();
    zs.forEach((z, i) => dashXs.forEach((dx, j) => { m4.makeTranslation(dx, 0.132, z); dashes.setMatrixAt(i * dashXs.length + j, m4); }));
    dashes.frustumCulled = false;
    world.add(dashes);
    // (Fix D: the three zebra crossings that ran across the whole boulevard at the cross streets are gone)
  }

  // =========================================================================
  // 3. Left Elevated Highway Overpass (Active & Greened in Ch 02)
  // =========================================================================

  const highwayGroup = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.86 });
  const hwyDeck = new THREE.Mesh(new THREE.BoxGeometry(8.8, 1.05, 316), concreteMat);
  hwyDeck.position.set(DECK_X, 7.2, -84);
  hwyDeck.castShadow = true;
  hwyDeck.receiveShadow = true;
  highwayGroup.add(hwyDeck);

  const hwyAsphaltMat = asphaltMat.clone();
  const hwyAsphalt = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.12, 316), hwyAsphaltMat);
  hwyAsphalt.position.set(DECK_X, 7.75, -84);
  hwyAsphalt.receiveShadow = true;
  highwayGroup.add(hwyAsphalt);

  [DECK_X - 4.1, DECK_X + 4.1].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 316), concreteMat);
    rail.position.set(rx, 8.05, -84);
    highwayGroup.add(rail);
  });

  {
    const pzs = []; for (let pz = 64; pz >= -232; pz -= 28) pzs.push(pz);
    const piers = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.95, 1.15, 7.2, 12), concreteMat, pzs.length);
    const pm4 = new THREE.Matrix4();
    pzs.forEach((pz, i) => { pm4.makeTranslation(DECK_X, 3.6, pz); piers.setMatrixAt(i, pm4); });
    piers.castShadow = true;
    piers.frustumCulled = false;
    highwayGroup.add(piers);   // one draw call for the deck's 11 piers
  }
  // Both ends of the elevated highway come down and land on roads instead of stopping in mid-air.
  const rampConcrete = concreteMat.clone();
  const concreteDone = (m) => { m.color.setHex(0xd9dde2); };
  surfaces.use('concrete', concreteMat, 4.0, concreteDone);
  surfaces.use('concrete', rampConcrete, 4.0, concreteDone);
  rampConcrete.side = THREE.DoubleSide;
  const rampAsphalt = asphaltMat.clone();
  rampAsphalt.side = THREE.DoubleSide;
  const ghostMats = [concreteMat, rampConcrete, rampAsphalt, hwyAsphaltMat];   // dissolved in the 'what if no flyovers' stage
  highwayGroup.add(buildHighwayRamps(rampConcrete, rampAsphalt));
  world.add(highwayGroup);

  // -------------------------------------------------------------------------
  // 3b. Induced-demand stack: bypass 2 and bypass 3 built on top of bypass 1.
  //     Only shown while the simulator section is active (see setSimScenario).
  // -------------------------------------------------------------------------
  const SEDAN_COLORS = [
    0xdadfe5, 0x3b4856, 0x9aa5b1, 0x1e4c8a, 0xb8352e,
    0xc4a46c, 0x2b333d, 0x4b7466, 0xe8e4dc
  ];
  const HWY_X = DECK_X;
  const JAM_LANES = [-2.4, 0, 2.4];          // lane offsets from the deck centre
  const JAM_Z_FROM = 52, JAM_Z_TO = -128, JAM_STEP = 5.6;
  const JAM_ROWS = Math.floor((JAM_Z_FROM - JAM_Z_TO) / JAM_STEP) + 1;
  const JAM_COUNT = JAM_ROWS * JAM_LANES.length;

  const jamBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.15 });
  const jamCabinMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.2 });
  const jamTailMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const jamBodyGeo = new THREE.BoxGeometry(1.7, 0.7, 4.1);
  const jamCabinGeo = new THREE.BoxGeometry(1.45, 0.55, 2.0);
  const jamTailGeo = new THREE.BoxGeometry(1.45, 0.16, 0.08);
  ghostMats.push(jamBodyMat, jamCabinMat, jamTailMat);
  const jamTmp = new THREE.Object3D();
  const jamCol = new THREE.Color();

  // One bumper-to-bumper block of cars on a deck. Three instanced draws per deck,
  // ordered row by row so a growing `count` reads as a queue filling up.
  function makeJamTraffic(parent, deckTopY, seed) {
    const body = new THREE.InstancedMesh(jamBodyGeo, jamBodyMat, JAM_COUNT);
    const cabin = new THREE.InstancedMesh(jamCabinGeo, jamCabinMat, JAM_COUNT);
    const tail = new THREE.InstancedMesh(jamTailGeo, jamTailMat, JAM_COUNT);
    let i = 0;
    for (let row = 0; row < JAM_ROWS; row++) {
      JAM_LANES.forEach((lx, lane) => {
        const oncoming = lane === 2;
        const z = JAM_Z_FROM - row * JAM_STEP + ((row * 7 + lane * 3 + seed) % 5) * 0.12;
        const flip = oncoming ? -1 : 1;
        jamTmp.rotation.set(0, 0, 0);
        jamTmp.position.set(HWY_X + lx, deckTopY + 0.55, z);
        jamTmp.updateMatrix(); body.setMatrixAt(i, jamTmp.matrix);
        jamTmp.position.set(HWY_X + lx, deckTopY + 1.18, z - 0.1 * flip);
        jamTmp.updateMatrix(); cabin.setMatrixAt(i, jamTmp.matrix);
        jamTmp.position.set(HWY_X + lx, deckTopY + 0.62, z + 2.06 * flip);
        jamTmp.updateMatrix(); tail.setMatrixAt(i, jamTmp.matrix);
        jamCol.setHex(SEDAN_COLORS[(i * 5 + seed) % SEDAN_COLORS.length]);
        body.setColorAt(i, jamCol);
        cabin.setColorAt(i, jamCol.multiplyScalar(0.62)); // darker glass-and-roof tone of the same car
        i++;
      });
    }
    [body, cabin, tail].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      m.frustumCulled = false;
      m.count = 0;
      parent.add(m);
    });
    body.instanceColor.needsUpdate = true;
    cabin.instanceColor.needsUpdate = true;
    return {
      meshes: [body, cabin, tail],
      setFill(f) {
        const n = Math.floor(JAM_COUNT * clamp(f, 0, 1));
        body.count = cabin.count = tail.count = n;
        body.visible = cabin.visible = tail.visible = n > 0;
      }
    };
  }

  const hwyJam = makeJamTraffic(highwayGroup, 7.81, 0);

  // ── Road widening: the other classic induced-demand move. Knock down the shophouses beside the road,
  //    add lanes; the new lanes fill up too. Only shown by the simulator's 'widen' step.
  const WIDEN_LANES = [1.8, 5.0, 8.2, 11.4];   // lane centres, metres out from the boulevard edge (x = 8.8)
  const WIDEN_Z_FROM = 54, WIDEN_Z_TO = -232, WIDEN_STEP = 6.2;
  function makeLaneJam(parent, laneXs, flip, seed) {
    const rows = Math.floor((WIDEN_Z_FROM - WIDEN_Z_TO) / WIDEN_STEP) + 1;
    const n = rows * laneXs.length;
    const body = new THREE.InstancedMesh(jamBodyGeo, jamBodyMat, n);
    const cabin = new THREE.InstancedMesh(jamCabinGeo, jamCabinMat, n);
    const tail = new THREE.InstancedMesh(jamTailGeo, jamTailMat, n);
    let i = 0;
    for (let row = 0; row < rows; row++) {
      laneXs.forEach((lx, lane) => {
        const z = WIDEN_Z_FROM - row * WIDEN_STEP + ((row * 5 + lane * 3 + seed) % 4) * 0.15;
        jamTmp.rotation.set(0, 0, 0);
        jamTmp.position.set(lx, 0.62, z); jamTmp.updateMatrix(); body.setMatrixAt(i, jamTmp.matrix);
        jamTmp.position.set(lx, 1.25, z - 0.1 * flip); jamTmp.updateMatrix(); cabin.setMatrixAt(i, jamTmp.matrix);
        jamTmp.position.set(lx, 0.7, z + 2.06 * flip); jamTmp.updateMatrix(); tail.setMatrixAt(i, jamTmp.matrix);
        jamCol.setHex(SEDAN_COLORS[(i * 3 + seed) % SEDAN_COLORS.length]);
        body.setColorAt(i, jamCol);
        cabin.setColorAt(i, jamCol.multiplyScalar(0.62));
        i++;
      });
    }
    [body, cabin, tail].forEach((m) => { m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.count = 0; parent.add(m); });
    body.instanceColor.needsUpdate = true;
    cabin.instanceColor.needsUpdate = true;
    return { setFill(f) { const c = Math.floor(n * clamp(f, 0, 1)); body.count = cabin.count = tail.count = c; body.visible = cabin.visible = tail.visible = c > 0; } };
  }
  const dashGeo = new THREE.PlaneGeometry(0.16, 3.2);
  dashGeo.rotateX(-Math.PI / 2);
  const widenDashMat = new THREE.MeshBasicMaterial({ color: 0xe3dfd5 });
  const widenSides = [-1, 1].map((sd, k) => {
    const g = new THREE.Group();
    g.position.set(sd * X.walkIn, 0, 0);          // scaled in x about the carriageway edge, so the new lanes grow outward over the verge
    const road = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.12, 300), asphaltMat);
    road.position.set(sd * 6.6, 0.06, -90);
    road.receiveShadow = true;
    g.add(road);
    const marks = [];
    [3.4, 6.6, 9.8].forEach((bx) => { for (let z = 56; z >= -236; z -= 8) marks.push([sd * bx, z]); });
    const dashes = new THREE.InstancedMesh(dashGeo, widenDashMat, marks.length);
    marks.forEach(([mx, mz], i) => { jamTmp.position.set(mx, 0.131, mz); jamTmp.rotation.set(0, 0, 0); jamTmp.updateMatrix(); dashes.setMatrixAt(i, jamTmp.matrix); });
    dashes.instanceMatrix.needsUpdate = true;
    dashes.frustumCulled = false;
    g.add(dashes);
    const jam = makeLaneJam(g, WIDEN_LANES.map((l) => sd * l), sd < 0 ? 1 : -1, k * 7);
    g.visible = false;
    g.scale.x = 0.001;
    world.add(g);
    return { g, jam };
  });

  // Malaysian-style interchange spaghetti: flyovers that loop, cross and stack for no
  // visible reason. Each ribbon is a curved elevated road with piers and its own jam.
  const RIBBON_W = 2.3;          // half width: two lanes
  const RIBBON_T = 0.9;          // deck thickness
  const RIBBON_SEGS = 120;
  const RIBBON_CAR_STEP = 5.4;
  const PIER_STEP = 15;
  const ribbonMat = concreteMat.clone();
  ghostMats.push(ribbonMat);
  surfaces.use('concrete', ribbonMat, 4.0, concreteDone);
  // own material so the bypass decks can be tinted without touching the highway
  const ribbonUp = new THREE.Vector3(0, 1, 0);
  const rbA = new THREE.Vector3(), rbT = new THREE.Vector3(), rbS = new THREE.Vector3(), rbU = new THREE.Vector3();
  const rbQ = new THREE.Matrix4(), rbLocal = new THREE.Matrix4();
  const rbPier = new THREE.CylinderGeometry(0.7, 0.85, 1, 8);
  rbPier.translate(0, 0.5, 0);
  const rbBeam = new THREE.BoxGeometry(1, 1, 1);
  const PIER_MEDIAN_MAX = X.walkOut + 2;      // any deck above the boulevard (road and promenade) hangs off a median pier
  const PIER_EDGE_X = PIER_MEDIAN_MAX;         // (no edge piers: the owner wants them down the middle)

  function helixPoints(cx, cz, R, turns, dir, drift, y0, y1, a0 = 0) {
    const pts = [];
    for (let k = 0; k <= 44; k++) {
      const t = k / 44;
      const a = a0 + dir * Math.PI * 2 * turns * t;
      const y = y0 + (y1 - y0) * t * t * (3 - 2 * t);
      pts.push(new THREE.Vector3(cx + R * Math.cos(a), y, cz + drift * t + R * Math.sin(a)));
    }
    return pts;
  }

  function weavePoints(zFrom, zTo, xAt, y0, y1) {
    const pts = [];
    for (let k = 0; k <= 40; k++) {
      const t = k / 40;
      const z = zFrom + (zTo - zFrom) * t;
      pts.push(new THREE.Vector3(xAt(z), y0 + (y1 - y0) * t, z));
    }
    return pts;
  }

  function makeRibbon(points, seed) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
    const len = curve.getLength();

    const geo = deckRibbonGeometry(curve, RIBBON_SEGS, RIBBON_W, RIBBON_T);
    const deck = new THREE.Mesh(geo, ribbonMat);
    deck.castShadow = true;
    deck.receiveShadow = true;
    deck.frustumCulled = false;

    // Piers, one every PIER_STEP along the road. None stands in a traffic lane or on the promenade: above the boulevard
    // the pier sits in the median and a crossbeam (hammerhead) carries the deck out to it; out over the shop rows it goes straight down.
    const pierCount = Math.max(2, Math.floor(len / PIER_STEP));
    const piers = new THREE.InstancedMesh(rbPier, concreteMat, pierCount);
    const beams = new THREE.InstancedMesh(rbBeam, concreteMat, pierCount);
    for (let k = 0; k < pierCount; k++) {
      curve.getPointAt((k + 0.5) / pierCount, rbA);
      const h = Math.max(0.5, rbA.y - RIBBON_T);
      const ax = Math.abs(rbA.x), sx = rbA.x < 0 ? -1 : 1;
      const px = ax < PIER_MEDIAN_MAX ? 0 : ax < PIER_EDGE_X ? sx * PIER_EDGE_X : rbA.x;
      jamTmp.position.set(px, 0, rbA.z);
      jamTmp.rotation.set(0, 0, 0);
      jamTmp.scale.set(1, h, 1);
      jamTmp.updateMatrix();
      piers.setMatrixAt(k, jamTmp.matrix);
      const reach = Math.abs(rbA.x - px);
      jamTmp.position.set((rbA.x + px) / 2, h - 0.7, rbA.z);
      jamTmp.scale.set(reach > 0.4 ? reach + 2.6 : 0.001, 1.4, 1.8);   // runs past the pier and under the deck's far edge
      jamTmp.updateMatrix();
      beams.setMatrixAt(k, jamTmp.matrix);
    }
    jamTmp.scale.set(1, 1, 1);
    piers.instanceMatrix.needsUpdate = true;
    beams.instanceMatrix.needsUpdate = true;
    beams.castShadow = true;
    beams.frustumCulled = false;
    beams.count = 0;
    piers.castShadow = true;
    piers.frustumCulled = false;
    piers.count = 0;

    // Jam: two lanes of cars nose to tail along the whole road.
    const rows = Math.max(2, Math.floor(len / RIBBON_CAR_STEP));
    const n = rows * 2;
    const body = new THREE.InstancedMesh(jamBodyGeo, jamBodyMat, n);
    const cabin = new THREE.InstancedMesh(jamCabinGeo, jamCabinMat, n);
    const tail = new THREE.InstancedMesh(jamTailGeo, jamTailMat, n);
    let ci = 0;
    for (let r = 0; r < rows; r++) {
      const u = Math.min(0.999, (r + 0.5) / rows);
      curve.getPointAt(u, rbA);
      curve.getTangentAt(u, rbT);
      rbS.crossVectors(ribbonUp, rbT).normalize();
      for (let lane = 0; lane < 2; lane++) {
        const off = lane === 0 ? -1.15 : 1.15;
        jamTmp.position.set(rbA.x + rbS.x * off, rbA.y + rbS.y * off, rbA.z + rbS.z * off);
        jamTmp.up.copy(ribbonUp);
        jamTmp.lookAt(jamTmp.position.x + rbT.x, jamTmp.position.y + rbT.y, jamTmp.position.z + rbT.z);
        jamTmp.updateMatrix();
        rbQ.copy(jamTmp.matrix);
        // front is +z after lookAt, so the brake lights sit at -z
        rbLocal.makeTranslation(0, 0.5, 0); body.setMatrixAt(ci, rbLocal.premultiply(rbQ));
        rbLocal.makeTranslation(0, 1.13, -0.1); cabin.setMatrixAt(ci, rbLocal.premultiply(rbQ));
        rbLocal.makeTranslation(0, 0.57, -2.06); tail.setMatrixAt(ci, rbLocal.premultiply(rbQ));
        jamCol.setHex(SEDAN_COLORS[(ci * 7 + seed) % SEDAN_COLORS.length]);
        body.setColorAt(ci, jamCol);
        cabin.setColorAt(ci, jamCol.multiplyScalar(0.62));
        ci++;
      }
    }
    [body, cabin, tail].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      m.frustumCulled = false;
      m.count = 0;
    });
    body.instanceColor.needsUpdate = true;
    cabin.instanceColor.needsUpdate = true;
    jamTmp.position.set(0, 0, 0);
    jamTmp.quaternion.identity();

    const group = new THREE.Group();
    group.add(deck, piers, beams, body, cabin, tail);
    return {
      group,
      // grown: 0..1 of the road built; filled: 0..1 of its cars present
      set(grown, filled) {
        const segs = Math.floor(RIBBON_SEGS * clamp(grown, 0, 1));
        geo.setDrawRange(0, segs * 24);
        deck.visible = segs > 0;
        piers.count = Math.floor(pierCount * clamp(grown, 0, 1));
        beams.count = piers.count;
        const c = Math.floor(n * clamp(grown, 0, 1) * clamp(filled, 0, 1));
        body.count = cabin.count = tail.count = c;
        body.visible = cabin.visible = tail.visible = c > 0;
      }
    };
  }

  // Bypass 2 and Bypass 3. Deliberately illogical: loops that return to where they started,
  // roads that cross over each other at three heights, ramps that end in the sky.
  const SPAGHETTI = [
    [
      // Bypass 2: sweeps well off the boulevard, over the shop rows on both sides
      weavePoints(60, -122, (z) => 30 * Math.sin(z / 22), 19, 24),
      weavePoints(44, -112, (z) => -26 * Math.sin(z / 17 + 1.0), 22, 18),
      helixPoints(-34, 14, 12, 1.4, 1, -42, 18, 27),
      helixPoints(34, -34, 12, 1.3, -1, -44, 19, 28, 1.6),
      helixPoints(-6, -86, 11, 1.3, 1, -26, 20, 29, 2.6),
    ],
    [
      // Bypass 3: higher, wider, and more of it, out over both rows of shophouses again
      weavePoints(56, -116, (z) => -38 * Math.sin(z / 26 + 0.4), 30, 36),
      weavePoints(40, -104, (z) => 34 * Math.cos(z / 15), 38, 32),
      helixPoints(36, 20, 13, 1.5, 1, -52, 29, 40, 0.8),
      helixPoints(-38, -36, 13, 1.5, -1, -46, 31, 42, 3.1),
      helixPoints(2, -64, 12, 1.6, 1, -34, 30, 41, 1.9),
      helixPoints(40, -92, 10, 1.4, -1, -22, 31, 40, 4.0),
    ],
  ];

  const bypassTiers = SPAGHETTI.map((paths, k) => {
    const grp = new THREE.Group();
    const ribbons = paths.map((pts, j) => {
      const rb = makeRibbon(pts, k * 13 + j * 5);
      grp.add(rb.group);
      return rb;
    });
    grp.visible = false;
    world.add(grp);
    return { grp, ribbons, built: 0, fill: 0 };
  });

  // =========================================================================
  // 4. Right Elevated LRT/MRT Viaduct, Station & Underground Tunnel Portal
  // =========================================================================

  const railGroup = new THREE.Group();
  const railStatic = new THREE.Group();   // the static viaduct, piers, portals and canopy: merged below into one mesh per material
  railGroup.add(railStatic);
  const viaductMat = new THREE.MeshStandardMaterial({ color: 0xcbd2d9, roughness: 0.72 });
  const rapidBlueMat = new THREE.MeshStandardMaterial({ color: 0x0047ab, roughness: 0.45 });
  const rapidRedMat = new THREE.MeshStandardMaterial({ color: 0xd92332, roughness: 0.45 });

  const viaductBeam = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.25, 446), viaductMat);
  viaductBeam.position.set(VIADUCT_X, 8.4, 27); // z 250 to -196
  viaductBeam.castShadow = true;
  railStatic.add(viaductBeam);

  const viaductTrim = new THREE.Mesh(new THREE.BoxGeometry(5.96, 0.26, 446), rapidBlueMat);
  viaductTrim.position.set(VIADUCT_X, 8.95, 27);
  railStatic.add(viaductTrim);

  for (let rz = 244; rz >= -188; rz -= 24) {
    const rPier = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 8.4, 10), viaductMat);
    rPier.position.set(VIADUCT_X, 4.2, rz);
    rPier.castShadow = true;
    railStatic.add(rPier);
  }

  // Underground tunnel portal before KLCC (z = -196 -> -236)
  const tunnelRamp = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.25, 42), viaductMat);
  tunnelRamp.position.set(VIADUCT_X, 4.2, -216);
  tunnelRamp.rotation.x = -0.207;   // Fix F: the ramp falls away from the deck end towards the portal (it was tilted the other way, so it climbed into mid-air)
  railStatic.add(tunnelRamp);

  const portalArch = new THREE.Mesh(new THREE.BoxGeometry(7.4, 5.2, 6.0), viaductMat);
  portalArch.position.set(VIADUCT_X, 2.5, -236);
  railStatic.add(portalArch);

  // Shah Alam end: the viaduct dives underground too (z 250 -> 292), so it never just stops
  const tunnelRampNear = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.25, 42), viaductMat);
  tunnelRampNear.position.set(VIADUCT_X, 4.2, 271);
  tunnelRampNear.rotation.x = 0.207;
  railStatic.add(tunnelRampNear);
  const portalNear = new THREE.Mesh(new THREE.BoxGeometry(7.4, 5.2, 6.0), viaductMat);
  portalNear.position.set(VIADUCT_X, 2.5, 292);
  railStatic.add(portalNear);

  // dark openings in the two portal faces (the line goes somewhere), and a green-capped retaining wall either side of each ramp
  const portalDark = new THREE.MeshBasicMaterial({ color: 0x0b0f14 });
  const dark1 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.9), portalDark);
  dark1.position.set(VIADUCT_X, 2.05, -232.95); dark1.rotation.y = 0;
  const dark2 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.9), portalDark);
  dark2.position.set(VIADUCT_X, 2.05, 288.95); dark2.rotation.y = Math.PI;
  railStatic.add(dark1, dark2);

  // LRT Station Canopy at z = -102
  const stRoof = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.45, 34),
    new THREE.MeshStandardMaterial({ color: 0xeaf0f6, roughness: 0.38, metalness: 0.4 })
  );
  stRoof.position.set(VIADUCT_X, 12.6, -102);
  stRoof.castShadow = true;
  railStatic.add(stRoof);
  const stAccent = new THREE.Mesh(new THREE.BoxGeometry(8.75, 0.16, 34.1), rapidRedMat);
  stAccent.position.set(VIADUCT_X, 12.35, -102);
  railStatic.add(stAccent);
  [-3.6, 3.6].forEach((cx) => {
    for (let cz = -116; cz <= -88; cz += 7) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.8, 8), viaductMat);
      col.position.set(VIADUCT_X + cx, 10.6, cz);
      railStatic.add(col);
    }
  });

  mergeStaticGroup(railStatic);

  // 4-Car Elevated LRT Train (lrt_train.glb)
  const train = new THREE.Group();
  const trainCoaches = [];
  for (let i = 0; i < 4; i++) {
    const coach = new THREE.Group();
    coach.position.z = i * 12.1;
    coach.userData = { zOff: i * 12.1 };
    train.add(coach);
    trainCoaches.push(coach);
  }
  train.position.set(VIADUCT_X, 9.05, -20);
  railGroup.add(train);
  railGroup.visible = false;
  world.add(railGroup);

  // =========================================================================
  // 5. Real Kuala Lumpur Skyline Landmarks & Neighborhood Context
  // =========================================================================

  const klGroup = new THREE.Group();

  // Real-world finishes (sources: Pelli Clarke Pelli / Otis / CIDB / Fender Katsalidis write-ups):
  // Petronas = stainless steel and laminated glass; Merdeka 118 = a crystalline diamond-faceted glass skin;
  // The Exchange 106 = metallic-coated glass with a clear, colourless low-iron glass crown in satin stainless framing
  // (no gold); Menara KL = an all-concrete tower. Nothing here is saturated: the real towers read silver, glass and white.
  const stainless = (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.28, metalness: 0.85 });
  const glassOf = (hex, em = 0x000000) => new THREE.MeshStandardMaterial({ color: hex, emissive: em, emissiveIntensity: 0.05, roughness: 0.14, metalness: 0.65 });
  const LANDMARK_MATERIALS = {
    klcc: { body: stainless(0xd0d4d7), glass: glassOf(0x8aa4b2) },
  };   // Menara KL, Merdeka 118 and Exchange 106 were removed by the owner: KLCC is the only landmark

  // The SketchUp exports have inconsistent face winding, so single-sided materials drop random faces and the towers
  // look deformed and patchy. The portfolio draws them double-sided for the same reason.
  Object.values(LANDMARK_MATERIALS).forEach(({ body, glass }) => {
    body.side = THREE.DoubleSide;
    glass.side = THREE.DoubleSide;
  });
  // Merdeka 118 and TRX have randomly flipped faces: their normals are rebuilt by orientAndSmooth (see loader below)
  // instead of flat shading, which showed every facade triangle as its own shade.
  // glass sits on the same surface as the body in the source meshes: pull it forward so it stops z-fighting
  Object.values(LANDMARK_MATERIALS).forEach(({ glass }) => {
    glass.polygonOffset = true;
    glass.polygonOffsetFactor = -2;
    glass.polygonOffsetUnits = -2;
  });

  const LANDMARK_SCALE = MODEL_SCALE;
  function loadPortfolioModel(url, x, y, z, rotY, matPair, creaseDeg = 0) {
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((d) => {
        const pos = b64(d.positions, Float32Array);
        const grp = new THREE.Group();
        [
          ['body', matPair.body],
          ['glass', matPair.glass]
        ].forEach(([key, mat]) => {
          if (!d[key]) return;
          const geo = new THREE.BufferGeometry();
          if (creaseDeg) {
            // re-wind + crease-angle normals (src/city/landmarkNormals.js)
            const clean = orientAndSmooth(pos, b64(d[key], Uint16Array), creaseDeg);
            geo.setAttribute('position', new THREE.BufferAttribute(clean.positions, 3));
            geo.setAttribute('normal', new THREE.BufferAttribute(clean.normals, 3));
          } else {
            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            geo.setIndex(new THREE.BufferAttribute(b64(d[key], Uint16Array), 1));
            geo.computeVertexNormals();
          }
          // degenerate triangles in the source meshes leave NaN normals: those render as black specks
          const nrm = geo.attributes.normal;
          for (let i = 0; i < nrm.count; i++) {
            if (!Number.isFinite(nrm.getX(i) + nrm.getY(i) + nrm.getZ(i))) nrm.setXYZ(i, 0, 1, 0);
          }
          const mesh = new THREE.Mesh(geo, mat);
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          grp.add(mesh);
        });
        grp.scale.setScalar(LANDMARK_SCALE);
        grp.position.set(x, y, z);
        grp.rotation.y = rotY;
        klGroup.add(grp);
      })
      .catch(() => {});
  }

  loadPortfolioModel('./assets/city/klcc.json', 80, 0, -430, 0.12, LANDMARK_MATERIALS.klcc);
  // Fix E: the rest of the KL skyline, far out and seen through the haze (in sight, never the highlight). One merged, vertex-coloured mesh per tower.
  function loadFarTower(url, x, y, z, rotY, bodyHex, glassHex, creaseDeg = 0, simplifyCell = 0) {
    fetch(url).then((res) => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.json(); }).then((d) => {
      const pos = b64(d.positions, Float32Array);
      const parts = [];
      [['body', bodyHex], ['glass', glassHex]].forEach(([key, hex]) => {
        if (!d[key]) return;
        const geo = new THREE.BufferGeometry();
        if (creaseDeg) {
          const clean = orientAndSmooth(pos, b64(d[key], Uint16Array), creaseDeg);
          geo.setAttribute('position', new THREE.BufferAttribute(clean.positions, 3));
          geo.setAttribute('normal', new THREE.BufferAttribute(clean.normals, 3));
        } else {
          geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          geo.setIndex(new THREE.BufferAttribute(b64(d[key], Uint16Array), 1));
          geo.computeVertexNormals();
        }
        const g2s = simplifyCell ? clusterSimplify(geo, simplifyCell) : geo;   // far away: a clustered copy reads the same and costs a fraction
        const g2 = g2s.index ? g2s.toNonIndexed() : g2s;
        const nrm = g2.attributes.normal;
        for (let i = 0; i < nrm.count; i++) if (!Number.isFinite(nrm.getX(i) + nrm.getY(i) + nrm.getZ(i))) nrm.setXYZ(i, 0, 1, 0);
        const col = new Float32Array(g2.attributes.position.count * 3), c = new THREE.Color(hex);
        for (let i = 0; i < g2.attributes.position.count; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
        g2.setAttribute('color', new THREE.BufferAttribute(col, 3));
        ['uv', 'uv2'].forEach((n) => { if (g2.attributes[n]) g2.deleteAttribute(n); });
        parts.push(g2);
      });
      if (!parts.length) return;
      const merged = parts.length > 1 ? BufferGeometryUtils.mergeBufferGeometries(parts, false) : parts[0];
      const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.55, side: THREE.DoubleSide }));
      mesh.scale.setScalar(LANDMARK_SCALE);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotY;
      mesh.castShadow = false; mesh.receiveShadow = false;
      klGroup.add(mesh);
    }).catch(() => {});
  }
  loadFarTower('./assets/city/merdeka118.json', -95, 0, -640, Math.PI / 2, 0xb4c3cf, 0x7ea3b8, 8, 2.5);
  loadFarTower('./assets/city/exchange106.json', 170, 0, -560, 0.22, 0xc9ced2, 0x6f91a8, 30, 3.2);
  loadFarTower('./assets/city/menara_kl.json', -190, 11, -430, 0.3, 0xece8df, 0xb9a070, 0, 2.5);
  {   // the low hill Menara KL stands on (one mesh)
    const hill = new THREE.Mesh(new THREE.CylinderGeometry(15, 54, 12, 16), new THREE.MeshStandardMaterial({ color: 0x5d8a3c, roughness: 1, flatShading: true }));
    hill.position.set(-190, 5.4, -430);
    hill.scale.set(1, 1, 1);
    klGroup.add(hill);
  }
  world.add(klGroup);

  // Background city: ~165 low mid-rise blocks in ONE instanced mesh (src/city/backdrop.js). 2026 drab grey -> 2036 clean colours.
  const backdrop = buildBackdropMesh();
  world.add(backdrop.mesh);
  const backdropUgly = new THREE.Color(0x8e949b);
  const homes = buildHomes();
  world.add(homes.group);   // terraces right behind the bus stops (two instanced draws)

  // Planned community spaces (pocket park with a basketball court; a KL Sentral-style hub) that grow in
  // with the transformation. They sit in the gaps between shophouse rows, beside the street.
  // (the old pocket park beside the deck is superseded by the under-the-highway park, src/city/underDeck.js)

  // =========================================================================
  // 6. Hero Blender .glb Assets (Vehicles, Viaduct Greenery, Shelters, Trees)
  // =========================================================================

  const heroBus = new THREE.Group();
  heroBus.userData = { dir: -1, st: 0, bayI: -1, dwell: 0, leave: 0 };
  heroBus.position.set(-X.busRide, 0.12, 48.5);
  heroBus.rotation.y = Math.PI;
  world.add(heroBus);

  const jamCars = [];
  const resCars = [];       // the two cars of the residential crossing (Fix D)
  const shopMats = [];
  const shopRowMeshes = [];   // every shophouse row, so the road-widening step can knock them down
  const SHOP_DEAD = new THREE.Color(0x77726a);
  const highwayCars = [];
  const corridorBuses = [];
  const laneBikes = [];
  const bikeHubs = [];
  const feederBuses = [];     // { obj, f, d } buses looping on the feeder routes (instanced with the other buses)
  const feederTmp = [0, 0, 0, 0, 1];
  const journey = { walker: null, bike: null, bus: null, busF: 0, anchor: [0, 0, 0], tmp: [0, 0, 0] };   // the traveller of #stage-connect
  const cyclists = [];
  const CYCLE_PERIOD = 303;   // cyclists wrap over z 58 .. -245
  const LANE_PERIOD = 309;   // lane vehicles wrap over z 64 .. -245
  const busShelters = [];
  const treeClusters = [];
  const viaductModules = [];
  const viaductGhost = [];
  const coveredWalkways = [];
  const jejantasBridges = [];
  const jejantasMats = [];
  const bridgeHangers = [];
  let hangersHidden = false;
  const JEJANTAS_GRIME = new THREE.Color(0x4f4b44);
  const JEJANTAS_CLEAN = new THREE.Color(0xe8e4da);
  let jejantasApplied = -1;
  const flowerPlanters = [];
  let sharedPlaza = null;

  // ── Story scenes: bus stops, footbridge walkers, jalan-jalan, L-plates ─────────────────────────────────
  const SHELTER_X = X.islandIn + 2.2;   // the shelter stands at the back of the island; the waiting area in front of it is 1.5 m behind the railing
  const WAIT_X = X.islandIn + 1.65;
  const STOP_SPOTS = [];   // every stop on both sides (z from STOPS in layout.js)
  [-1, 1].forEach((sd) => STOPS.forEach((sz) => STOP_SPOTS.push([sd * X.islandC, sz])));
  const stopPoles = [];       // { grp } the 2026 "pole and a puddle"
  const arrivalBoards = [];   // live arrival board beside each shelter, grows with it
  const stopBuses = [];       // { obj, x, dir, zStop, ped } buses that pull in and wait
  const underPeds = [];       // { obj, z, dir, x, wait } people under the LRT
  const underCyclists = [];   // { obj, dir, speed } riders on the under-the-line track
  const deckPeds = [];        // { obj, z, dir, x, y, walk } people in the park under the highway
  const deckCyclists = [];    // { obj, dir, speed } riders on the riverside track
  const underBus = { obj: null };   // the feeder bus at the station's foot
  const storyPeds = [];       // { obj, kind, ... } waiting, boarding and footbridge walkers
  const laneTrees = [];       // promenade and residential street trees (grow with laneFactor)
  const resCyclists = [], resMotos = [], resPeds = [];   // the residential street: protected-lane cyclists, slow motorbikes in the car lane, walkers
  const jalanCyclists = [];   // 12 more riders for the jalan-jalan stage
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x8b9096, roughness: 0.7, metalness: 0.4 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xc9cfd4, roughness: 0.85 });
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x0f1318, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.94,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  const poleGeo = new THREE.CylinderGeometry(0.07, 0.08, 2.5, 8);
  poleGeo.translate(0, 1.25, 0);
  const plateGeo = new THREE.BoxGeometry(0.05, 0.6, 0.8);
  const puddleGeo = new THREE.CircleGeometry(1, 28);
  puddleGeo.rotateX(-Math.PI / 2);
  const boardTex = (() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#120a02'; g.fillRect(0, 0, 256, 128);
    g.fillStyle = '#ffb21a'; g.textBaseline = 'middle';
    g.font = '800 46px "JetBrains Mono", monospace'; g.textAlign = 'left';
    g.fillText('BUS', 14, 52);
    g.fillText('2 MIN', 120, 52);
    g.font = '600 24px "JetBrains Mono", monospace';
    g.fillText('KL SENTRAL', 16, 104);
    g.fillStyle = 'rgba(8,4,0,0.55)';
    for (let gx = 0; gx < 256; gx += 4) g.fillRect(gx, 0, 1, 128);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return t;
  })();
  const boardMat = new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false });
  boardMat.color.setScalar(1.6);
  const boardPostMat = new THREE.MeshStandardMaterial({ color: 0x2b2f35, roughness: 0.6, metalness: 0.3 });
  STOP_SPOTS.forEach(([sx, sz]) => {
    const side = sx > 0 ? 1 : -1;
    const grp = new THREE.Group();
    grp.position.set(side * (X.walkIn + 0.18), 0.26, sz);   // 2026: right on the edge of the lane, no barrier
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.castShadow = true;
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(-side * 0.04, 2.25, 0);
    const puddle = new THREE.Mesh(puddleGeo, puddleMat);
    puddle.scale.set(2.3, 1, 1.25);
    puddle.position.set(-side * 0.35, 0.012, 1.3);
    puddle.renderOrder = 2;
    grp.add(pole, plate, puddle);
    grp.visible = false;
    world.add(grp);
    stopPoles.push(grp);
    // arrival board: a post beside the shelter with an amber LED panel facing the road
    const bg = new THREE.Group();
    bg.position.set(side * (X.islandOut - 0.45), 0.26, sz + 5.0);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.5, 0.1), boardPostMat);
    post.position.y = 1.25;
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.55), boardMat);
    panel.position.set(-side * 0.07, 2.35, 0);
    panel.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    const back = panel.clone();
    back.rotation.y += Math.PI;
    back.position.x = side * 0.07;
    bg.add(post, panel, back);
    bg.scale.y = 0.001;
    bg.visible = false;
    world.add(bg);
    arrivalBoards.push(bg);
  });

  function clonePed(src, name) {
    const o = src.getObjectByName(name);
    if (!o) return null;
    const c = o.clone(true);
    c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(0.001); c.visible = false;
    c.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = !isPhone; } });
    world.add(c);
    return c;
  }
  const BUS_CYCLE = 20;
  /** Bus that rolls into a stop, waits, and rolls out again. */
  function makeStopBus(busSrc, x, dir, zStop) {
    const b = makeProxy(dir < 0 ? Math.PI : 0);
    b.position.set(x, 0.12, zStop - dir * 55);
    b.scale.setScalar(0.001);
    b.visible = false;
    world.add(b);
    const rec = { obj: b, x, dir, zStop, cyc: 10 };
    stopBuses.push(rec);
    return rec;
  }
  // the lively street that appears where the elevated deck stood (x -21..-12) in the 'what if' stage
  const promenade = new THREE.Group();
  promenade.visible = false;
  promenade.position.y = 0.17;      // the new verge is raised: lift the promenade onto it
  promenade.scale.y = 0.001;
  world.add(promenade);
  const promPeds = [];
  function buildPromenade({ treeScene, pedScene, cycleScene }) {
    const pave = new THREE.MeshStandardMaterial({ color: 0xd6cbb8, roughness: 0.88 });
    surfaces.use('paving', pave, 3.0, (m) => { m.color.setHex(0xd6cbb8).multiplyScalar(1.5); });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.1, 316), pave);
    strip.position.set(DECK_X, 0.06, -84);
    strip.receiveShadow = true;
    promenade.add(strip);
    if (treeScene) {
      for (let z = 46; z > -230; z -= 36) {
        [DECK_X + 3.6, DECK_X - 3.6].forEach((x, k) => {
          const t = prepGLB(treeScene, 6.2, (z + k) * 0.5);
          t.position.set(x, 0.1, z);
          promenade.add(t);
        });
      }
    }
    const canopyCols = [0x0047ab, 0x0e7c59, 0xffb259, 0xd92332, 0xd6cbb8];
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd28a, toneMapped: false });
    lampMat.color.multiplyScalar(1.7);
    const lampGeo = new THREE.BoxGeometry(0.5, 0.12, 0.5);
    const tableMat = new THREE.MeshStandardMaterial({ color: 0x8a5a33, roughness: 0.75 });
    const postMat = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, roughness: 0.6 });
    const tableGeo = new THREE.BoxGeometry(1.7, 0.95, 0.8); tableGeo.translate(0, 0.475, 0);
    const postGeo = new THREE.BoxGeometry(0.07, 2.3, 0.07); postGeo.translate(0, 1.15, 0);
    const canopyGeo = new THREE.BoxGeometry(2.4, 0.1, 1.9);
    [-24, -38, -52, -66, -80, -94, -110, -126].forEach((z, i) => {
      const g = new THREE.Group();
      g.scale.setScalar(1.45);
      g.position.set(DECK_X + (i % 2 ? -2.7 : 2.7), 0.1, z);
      g.rotation.y = i % 2 ? -Math.PI / 2 : Math.PI / 2;
      const table = new THREE.Mesh(tableGeo, tableMat); table.castShadow = true;
      const canopy = new THREE.Mesh(canopyGeo, new THREE.MeshStandardMaterial({ color: canopyCols[i % 5], roughness: 0.7 }));
      canopy.position.y = 2.35; canopy.castShadow = true;
      const lamp = new THREE.Mesh(lampGeo, lampMat); lamp.position.y = 2.22; g.add(lamp);
      [[-1.05, -0.8], [1.05, -0.8], [-1.05, 0.8], [1.05, 0.8]].forEach(([px, pz]) => { const p = new THREE.Mesh(postGeo, postMat); p.position.set(px, 0, pz); g.add(p); });
      g.add(table, canopy);
      promenade.add(g);
    });
    const benchGeo = new THREE.BoxGeometry(0.6, 0.45, 2.0); benchGeo.translate(0, 0.32, 0);
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Mesh(benchGeo, tableMat);
      b.position.set(DECK_X + (i % 2 ? -1.1 : 1.1), 0.1, 30 - i * 21);
      b.castShadow = true;
      promenade.add(b);
    }
    if (pedScene) {
      const names = ['Ped_Student', 'Ped_Worker', 'Ped_Grandmother', 'Ped_Child', 'Ped_Parent_Stroller', 'Ped_Wheelchair'];
      for (let i = 0; i < 16; i++) {
        const o = clonePed(pedScene, names[i % names.length]);
        if (!o) continue;
        promPeds.push({ obj: o, kind: 'walk', z0: -22 - i * 11, dir: i % 2 ? 1 : -1, x: DECK_X + (((i * 0.43) % 1) - 0.5) * 5.2, ph: (i * 0.137) % 1 });
      }
    }
    if (cycleScene) {
      for (let i = 0; i < 4; i++) {
        const o = makeProxy(0);
        o.userData.base = 1; o.userData.tint = CYCLE_CLOTHES[i % 4];
        o.scale.setScalar(0.001); o.visible = false;
        world.add(o);
        promPeds.push({ obj: o, kind: 'ride', z0: -30 - i * 38, dir: i % 2 ? 1 : -1, x: DECK_X + (i % 2 ? 1.2 : -1.2), ph: i * 0.25, base: o.userData.base });
      }
    }
  }
  function buildStory({ busScene, pedScene, cycleScene, treeScene }) {
    buildPromenade({ treeScene, pedScene, cycleScene });
    if (busScene) {
      makeStopBus(busScene, X.busRide, 1, STOPS[0]);     // stops stage: the first stop on the right (pulls into its bay)
      underBus.obj = makeProxy(Math.PI / 2); underBus.obj.position.set(UL.stopX + 0.6, 0.12, UL.stopZ + 3.6); underBus.obj.scale.setScalar(0.001); underBus.obj.visible = false; world.add(underBus.obj);   // feeder bus at the foot of the station
      FEEDERS.forEach((f, i) => {   // feeder buses: slow loops on the branch routes (instanced with the other buses)
        const b = makeProxy(0);
        b.scale.setScalar(0.001); b.visible = false; world.add(b);
        feederBuses.push({ obj: b, f, d: f.total * (f.open ? 0.35 + 0.1 * i : 0.15), slow: false });
      });
      journey.bus = makeProxy(0); journey.bus.scale.setScalar(0.001); journey.bus.visible = false; world.add(journey.bus);
      makeStopBus(busScene, X.busRide, 1, STOPS[2]);   // jalan stage: students board at the right-hand stop beside the station-district bike track
    }
    if (pedScene) {
      // waiting at the right-hand stop
      [['Ped_Worker', STOPS[0] - 1.6], ['Ped_Student', STOPS[0], ], ['Ped_Grandmother', STOPS[0] + 1.6]].forEach(([n, z]) => {
        const o = clonePed(pedScene, n);
        if (o) { o.rotation.y = -Math.PI / 2; storyPeds.push({ obj: o, kind: 'wait', x: WAIT_X, z, base: 1 }); }
      });
      // 2026: two people at the pole, on the very edge of the kerb with the traffic about half a metre away
      [['Ped_Worker', STOPS[0] + 0.9, 0.05], ['Ped_Grandmother', STOPS[0] - 0.7, 0.2]].forEach(([n, z, dx]) => {
        const o = clonePed(pedScene, n);
        if (o) { o.rotation.y = -Math.PI / 2; storyPeds.push({ obj: o, kind: 'edge', dx, z }); }
      });
      // students boarding at the left-hand stop
      [['Ped_Student', STOPS[2] + 1.2, 0], ['Ped_Child', STOPS[2], 0.12], ['Ped_Student', STOPS[2] - 1.2, 0.24]].forEach(([n, z, lag]) => {
        const o = clonePed(pedScene, n);
        if (o) { o.rotation.y = -Math.PI / 2; storyPeds.push({ obj: o, kind: 'board', x: WAIT_X, z, lag }); }
      });
      // the zebra at the island stops: one pedestrian per side at the first two stops, crossing island <-> kaki lima
      [['Ped_Parent_Stroller', STOPS[0], -1, 0], ['Ped_Worker', STOPS[0], 1, 9], ['Ped_Grandmother', STOPS[1], -1, 4], ['Ped_Student', STOPS[1], 1, 13]].forEach(([n, z, side, off]) => {
        const o = clonePed(pedScene, n);
        if (o) zebraPeds.push({ obj: o, side, z, off, i: z === STOPS[0] ? 0 : 1 });
      });
      // the residential street: a few people on the sidewalks (a student, a parent with a child, a grandmother), walking slowly
      [['Ped_Student', 1, 90, 0], ['Ped_Parent_Stroller', -1, 60, 1], ['Ped_Child', -1, 59, 1]].forEach(([n, dir, z0, k]) => {
        const o = clonePed(pedScene, n);
        if (o) resPeds.push({ obj: o, dir, x: RES.x + (k % 2 ? -1 : 1) * (RES.walkC - 0.3) + (n === 'Ped_Child' ? 0.5 : 0), z: z0 });
      });
      // under the line: walkers on the shaded walkway, two people waiting at the feeder stop at the foot of the station
      ['Ped_Student', 'Ped_Worker', 'Ped_Grandmother', 'Ped_Parent_Stroller', 'Ped_Child', 'Ped_Wheelchair'].forEach((n, i) => {
        const o = clonePed(pedScene, n);
        if (o) underPeds.push({ obj: o, z: -40 - i * 17.5, dir: i % 2 ? 1 : -1, x: 29.7 + (i % 3) * 0.55, wait: false });
      });
      [['Ped_Worker', UL.stopX - 1.0], ['Ped_Student', UL.stopX + 0.2]].forEach(([n, x]) => {
        const o = clonePed(pedScene, n);
        if (o) underPeds.push({ obj: o, z: UL.stopZ - 0.5, dir: 1, x, wait: true });
      });
      // under the highway: walkers on the riverside path, two people at the wakaf, four on the courts
      ['Ped_Student', 'Ped_Worker', 'Ped_Grandmother', 'Ped_Parent_Stroller', 'Ped_Child', 'Ped_Wheelchair'].forEach((n, i) => {
        const o = clonePed(pedScene, n);
        if (o) deckPeds.push({ obj: o, z: -36 - i * 19, dir: i % 2 ? 1 : -1, x: -74.6 - (i % 3) * 1.1, y: 0.22, walk: true });
      });
      [['Ped_Worker', -29.6, -39.5, 0.5], ['Ped_Grandmother', -31.6, -38.4, 0.5], ['Ped_Student', -30, -58, 0.1], ['Ped_Child', -33.5, -64, 0.1], ['Ped_Worker', -29, -114.5, 0.1], ['Ped_Student', -33.5, -112, 0.1]].forEach(([n, x, z, y], i) => {
        const o = clonePed(pedScene, n);
        if (o) deckPeds.push({ obj: o, z, dir: i % 2 ? 1 : -1, x, y, walk: false });
      });
      journey.walker = clonePed(pedScene, 'Ped_Student');   // the traveller on foot
      // footbridge: shopping on the stairs in 2026, a stroll on the lowered deck in 2036
      const climber = clonePed(pedScene, 'Ped_Grandmother');
      if (climber) storyPeds.push({ obj: climber, kind: 'climb' });
      [['Ped_Grandmother', 1, 0], ['Ped_Worker', -1, 0.5], ['Ped_Child', 1, 0.3]].forEach(([n, dir, ph]) => {
        const o = clonePed(pedScene, n);
        if (o) storyPeds.push({ obj: o, kind: 'deck', dir, ph, z: (dir > 0 ? 0.55 : -0.55) });
      });
    }
    if (cycleScene) {
      journey.bike = makeProxy(0); journey.bike.userData.base = 1; journey.bike.userData.tint = 0xffb259;
      journey.bike.scale.setScalar(0.001); journey.bike.visible = false; world.add(journey.bike);
      for (let i = 0; i < 4; i++) {   // the riverside bike track under the highway (keep left: -z riders on the -x half)
        const dir = i % 2 === 0 ? -1 : 1;
        const o = makeProxy(dir < 0 ? Math.PI : 0);
        o.userData.base = 1; o.userData.tint = CYCLE_CLOTHES[(i + 2) % 4];
        o.position.set(dir < 0 ? -72.8 : -71.2, 0.14, -34 - i * 28);
        o.scale.setScalar(0.001); o.visible = false;
        world.add(o);
        deckCyclists.push({ obj: o, dir, speed: 3.4 + (i % 2) * 0.7 });
      }
      for (let i = 0; i < 4; i++) {   // the under-the-line bike track (keep left: -z riders on the -x half)
        const dir = i % 2 === 0 ? -1 : 1;
        const o = makeProxy(dir < 0 ? Math.PI : 0);
        o.userData.base = 1; o.userData.tint = CYCLE_CLOTHES[(i + 1) % 4];
        o.position.set(dir < 0 ? 25.8 : 27.2, 0.14, -40 - i * 26);
        o.scale.setScalar(0.001); o.visible = false;
        world.add(o);
        underCyclists.push({ obj: o, dir, speed: 3.6 + (i % 2) * 0.6 });
      }
      for (let i = 0; i < 8; i++) {
        const dir = i % 2 === 0 ? -1 : 1;
        const o = makeProxy(dir < 0 ? Math.PI : 0);
        o.userData.base = 1; o.userData.tint = CYCLE_CLOTHES[i % 4];
        o.position.set((dir < 0 ? 22.0 : 23.6) + FRONT_SHIFT, 0.1, -102 - i * 6);   // the dedicated, kerbed two-way track beside the station plaza (left-hand: -z riders on the -x half)
        o.scale.setScalar(0.001);
        o.visible = false;
        world.add(o);
        jalanCyclists.push({ obj: o, dir, speed: 4.8 });   // one speed per heading: nobody catches up with the rider ahead
      }
    }
  }

  // Repeated models are drawn by InstancedSet (src/city/instancedSet.js): the scene code keeps moving / scaling / hiding plain
  // proxy Object3Ds, and instSets.sync() mirrors them into a few instanced draw calls once per frame.
  const instSets = [];
  const camFrustum = new THREE.Frustum();
  const camProj = new THREE.Matrix4();
  const makeProxy = (rotY = 0) => { const g = new THREE.Group(); g.rotation.y = rotY; return g; };
  let cycleTpl = null;
  function getCycleTemplate(cycleScene) {
    if (!cycleTpl) {
      cycleTpl = prepGLB(cycleScene, 1.76, 0);
      cycleTpl.traverse((o) => { if (o.isMesh && o.material.name === 'Rider_Clothes') { o.material = o.material.clone(); o.material.color.setHex(0xffffff); } });
    }
    return cycleTpl;
  }
  const CYCLE_CLOTHES = [0xffb259, 0x0e7c59, 0xe8e4da, 0xd92332];
  /** Clone a loaded model (geometry and materials are shared). Only `cast` models (buses, shop rows, the station) cast shadows. */
  function prepGLB(sceneRoot, targetLen, rotY = 0, cast = false) {
    const root = sceneRoot.clone(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.z, 0.001);
    if (targetLen) root.scale.setScalar(targetLen / maxDim);
    root.rotation.y = rotY;
    root.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(root);
    root.position.y -= scaledBox.min.y;
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = cast && !isPhone;
        obj.receiveShadow = !isPhone;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && m.isMeshStandardMaterial) m.envMapIntensity = 1.25;
        });
      }
    });
    return root;
  }

  // Cars: the full 8.6k-triangle sedan only near the camera; beyond CAR_LOD_NEAR metres a two-box stand-in (shared geometry,
  // one material per colour) takes over. 110 jam cars at full detail were ~1M triangles per frame.
  const CAR_LOD_NEAR = 26;
  const carSphere = new THREE.Sphere(new THREE.Vector3(), 3.4);
  const lodBodyGeo = new THREE.BoxGeometry(1.85, 0.7, 4.2); lodBodyGeo.translate(0, 0.62, 0);
  const lodCabinGeo = new THREE.BoxGeometry(1.5, 0.55, 2.1); lodCabinGeo.translate(0, 1.2, -0.25);
  const lodGlassMat = new THREE.MeshStandardMaterial({ color: 0x6a7782, roughness: 0.35 });
  const lodBodyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.2 });   // tinted per instance
  let lodTemplate = null;
  let hiTemplate = null;
  function makeTintedSedan(sedanScene, colHex, rotY = 0) {
    if (!hiTemplate) {
      hiTemplate = prepGLB(sedanScene, 4.3, 0);
      hiTemplate.traverse((o) => {   // the paint takes its colour per instance
        if (o.isMesh && o.material.name && o.material.name.toLowerCase().includes('car_paint')) { o.material = o.material.clone(); o.material.color.setHex(0xffffff); }
      });
    }
    // a car is two empty proxies: the full model (near) and a two-box stand-in (far); both are instanced sets (see jamCars below)
    const car = new THREE.Group();
    const hi = new THREE.Group();
    hi.rotation.y = rotY;
    const lo = new THREE.Group();
    lo.rotation.y = rotY;
    lo.visible = false;
    car.add(hi, lo);
    car.userData.hi = hi;
    car.userData.lo = lo;
    car.userData.hex = colHex;
    if (!lodTemplate) {
      lodTemplate = new THREE.Group();
      lodTemplate.add(new THREE.Mesh(lodBodyGeo, lodBodyMat), new THREE.Mesh(lodCabinGeo, lodGlassMat));
    }
    return car;
  }

  const gltfLoader = new GLTFLoader();

  function loadGLB(url, tagOf, bake = false) {
    return new Promise((resolve) => {
      gltfLoader.load(url, (gltf) => {
        try { if (bake) bakeVertexColors(gltf.scene); else mergeScene(gltf.scene, tagOf); } catch (e) { /* keep the unmerged model */ }
        resolve(gltf.scene);
      }, undefined, () => resolve(null));
    });
  }

  // The base street loads first; everything for the later stories (Goal 1 fleet, Goal 2, Goal 3, people) is fetched after
  // the first frame has rendered, in story order, and each step is optional (a failed load just leaves that scene out).
  const loadBase = Promise.all([
    loadGLB('./assets/models/rapidkl_750_bus.glb'),
    loadGLB('./assets/models/lrt_train.glb'),
    loadGLB('./assets/models/kl_sedan.glb'),
    loadGLB('./assets/models/kl_bus_shelter.glb', null, true),
    loadGLB('./assets/models/green_viaduct_module.glb', null, true),
    loadGLB('./assets/models/tropical_tree_cluster.glb', null, true),
    loadGLB('./assets/models/shared_space_plaza.glb', null, true),
    loadGLB('./assets/models/kl_shoplot_row.glb'),
    loadGLB('./assets/models/kl_covered_walkway.glb', null, true),
    loadGLB('./assets/models/kl_jejantas_bridge.glb', (m) => (/Crown|Vine|Bloom/.test(m.name) ? 'hanger' : ''))
    , loadGLB('./assets/models/roadside_flower_planter.glb', null, true)
  ]).then(([
    busScene, lrtScene, sedanScene, shelterScene, viaductScene,
    treeScene, plazaScene, shoplotScene, walkwayScene, jejantasScene, planterScene
  ]) => {
    if (lrtScene) {
      instSets.push(new InstancedSet({ template: prepGLB(lrtScene, 11.6, Math.PI), proxies: trainCoaches, parent: world, chunkSize: 0, cull: 8 }));
    }

    if (busScene) {
      const busModel = prepGLB(busScene, 11.8, 0, true);
      addBusPassengers(busModel, 11.8);   // Fix A: passengers in the seats and aisle (one draw call)
      heroBus.add(busModel);

      // The rear destination sign: amber LED dot matrix, "RapidKL / KL SENTRAL" (the model's panel is blank)
      heroBus.updateMatrixWorld(true);
      // find the rear panel's real face (the bounding box includes bumpers that stick out past it)
      const probe = new THREE.Raycaster(new THREE.Vector3(-X.busC, 2.3, 80), new THREE.Vector3(0, 0, -1));
      const hit = probe.intersectObject(busModel, true)[0];
      const rearWorldZ = hit ? hit.point.z : new THREE.Box3().setFromObject(busModel).max.z;
      const rearLocal = heroBus.worldToLocal(new THREE.Vector3(0, 0, rearWorldZ));
      const led = document.createElement('canvas');
      led.width = 640; led.height = 256;
      const lg = led.getContext('2d');
      lg.fillStyle = '#120a02'; lg.fillRect(0, 0, 640, 256);
      lg.fillStyle = '#ffb21a'; lg.textBaseline = 'middle';
      lg.font = '800 70px "JetBrains Mono", monospace'; lg.textAlign = 'left';
      lg.fillText('RapidKL', 18, 128);
      lg.font = '700 48px "JetBrains Mono", monospace'; lg.textAlign = 'left';
      lg.fillText('KL', 372, 92); lg.fillText('SENTRAL', 372, 150);
      lg.fillStyle = 'rgba(8,4,0,0.62)';                       // LED grid
      for (let gx = 0; gx < 640; gx += 6) lg.fillRect(gx, 0, 1.6, 256);
      for (let gy = 0; gy < 256; gy += 6) lg.fillRect(0, gy, 640, 1.6);
      const ledTex = new THREE.CanvasTexture(led);
      ledTex.anisotropy = 4;
      const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      ledMat.color.setScalar(1.7);                              // above 1.0 so it glows through the bloom
      const ledPanel = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.8), ledMat);   // the size of the rear window it replaces
      ledPanel.position.set(0, 2.17, rearLocal.z - 0.03);        // local -z is the rear (the group is turned half a turn)
      ledPanel.rotation.y = Math.PI;
      heroBus.add(ledPanel);
      for (let b = 0; b < 6; b++) {
        const dir = b % 2 === 0 ? -1 : 1;
        const eb = makeProxy(dir < 0 ? Math.PI : 0);
        eb.position.set(dir * X.busRide, 0.12, -210 + b * 46);
        eb.scale.setScalar(0.001);
        eb.visible = false;
        eb.userData = { dir, speed: 14 + (b % 2) * 2, z0: eb.position.z, st: 0, bayI: -1, dwell: 0, leave: 0 };
        world.add(eb);
        corridorBuses.push(eb);
      }
    }

    if (sedanScene) {
      // 2026: every lane is a car lane, including the one that becomes the bus + motorbike lane in 2036 (the outermost: x +-9.75)
      const jamLanes = [-X.motoC, -X.busC, -X.carLaneC[1], -X.carLaneC[0], X.carLaneC[0], X.carLaneC[1], X.busC, X.motoC];
      let carIdx = 0;
      let jamRow = 0;
      for (let z = 58; z >= -220; z -= 8.8, jamRow++) {
        jamLanes.forEach((lx) => {
          if (Math.abs(lx) > X.busC + 1 && jamRow % 2) return;              // the outer (motorbike) lane is thinner: fewer cars to draw
          if (Math.abs(lx + X.busC) < 0.5 && z > 39 && z < 57) return;     // the hero bus stands here
          if (Math.abs(z + 12) < 6 || Math.abs(z + 96) < 6 || Math.abs(z + 182) < 6) return;
          const dir = lx < 0 ? -1 : 1;
          const car = makeTintedSedan(
            sedanScene,
            SEDAN_COLORS[carIdx % SEDAN_COLORS.length],
            dir < 0 ? Math.PI : 0
          );
          car.position.set(lx, 0.12, z + (carIdx % 3) * 0.6);
          Object.assign(car.userData, { dir, speed: 8.5 + (carIdx % 3) * 1.4, inLane: Math.abs(lx) > X.carOuter, keepIn2036: carIdx % 5 === 0, rank: (carIdx * 0.6180339) % 1 });
          world.add(car);
          jamCars.push(car);
          carIdx++;
        });
      }

      // Fix D: the two cars of the residential crossing (one wears the L-plate): the car keeps to its own side of the street, left-hand traffic
      [-1, 1].forEach((dir, i) => {
        const car = makeTintedSedan(sedanScene, i ? 0xe8e4da : 0x0e7c59, dir < 0 ? Math.PI : 0);
        car.position.set(RES.x + (dir < 0 ? -1.5 : 1.5), 0.12, RES_CROSS.z + dir * -40);
        car.userData.dir = dir; car.userData.v = 0; car.visible = false; car.userData.lo.visible = false;
        world.add(car);
        resCars.push(car);
      });
      instSets.push(new InstancedSet({ template: hiTemplate, proxies: jamCars.concat(resCars).map((c) => c.userData.hi), parent: world, chunkSize: 0, tint: (p, part) => (part.mat.name && part.mat.name.toLowerCase().includes('car_paint') ? p.parent.userData.hex : null) }));
      instSets.push(new InstancedSet({ template: lodTemplate, proxies: jamCars.concat(resCars).map((c) => c.userData.lo), parent: world, chunkSize: 0, tint: (p, part) => (part.mat === lodBodyMat ? p.parent.userData.hex : null) }));

      // Active vehicles cruising on top of the left elevated highway
      for (let h = 0; h < 22; h++) {
        const dir = h % 2 === 0 ? -1 : 1;
        const hCar = makeTintedSedan(
          sedanScene,
          SEDAN_COLORS[(h + 2) % SEDAN_COLORS.length],
          dir < 0 ? Math.PI : 0
        );
        hCar.position.set(dir < 0 ? -18.4 : -14.6, 7.81, -230 + h * 13.5);
        hCar.userData = { dir, speed: 16 + (h % 3) * 3 };
        highwayGroup.add(hCar);
        highwayCars.push(hCar);
      }
    }

    if (viaductScene) {
      const vTpl = prepGLB(viaductScene, 0, Math.PI / 2);
      for (let vz = 36; vz >= -216; vz -= 28) {   // one greened module per pier (the deck's piers stand every 28 m)
        const mod = makeProxy();
        mod.position.set(DECK_X, 0.7, vz);
        mod.visible = false;
        highwayGroup.add(mod);
        viaductModules.push(mod);
      }
      // clone the vine/flower materials once so the 'what if' ghost never touches anything else
      const swapped = new Map();
      [vTpl].forEach((mod) => mod.traverse((o) => {
        if (!o.isMesh) return;
        const sw = (m) => {
          if (!m || !m.isMeshStandardMaterial) return m;
          if (!swapped.has(m)) { const c = m.clone(); c.userData.wasTransparent = c.transparent; swapped.set(m, c); viaductGhost.push(c); }
          return swapped.get(m);
        };
        o.material = Array.isArray(o.material) ? o.material.map(sw) : sw(o.material);
      }));
      instSets.push(new InstancedSet({ template: vTpl, proxies: viaductModules, parent: highwayGroup, chunkSize: 4, extent: 12, cull: 12 }));
    }

    if (shoplotScene) {
      // remember each shopfront material so the simulator can drain the life out of them
      const seen = new Set();
      shoplotScene.traverse((o) => {
        if (!o.isMesh) return;
        [].concat(o.material).forEach((m) => {
          if (!m || seen.has(m) || !m.color) return;
          seen.add(m);
          shopMats.push({ m, col: m.color.clone(), em: m.emissive ? m.emissiveIntensity : 0 });
          const nm = (m.name || '').toLowerCase();
          if (nm.startsWith('stucco')) surfaces.use('plaster', m, 3.6);            // painted render, tinted per row by the model's colours
          else if (nm === 'paving_terracotta') {   // clay roof tiles: the tile texture carries the terracotta, so the base tint goes soft
            const entry = shopMats[shopMats.length - 1];
            surfaces.use('roof', m, 2.4, () => { entry.col.setHex(0xffe0c4); shopPrettyApplied = -1; });
          }
        });
      });
      const shopTpl = prepGLB(shoplotScene, 24.0, 0);
      // about half of the old rows: the ones that frame the opening, plus a few; the rest make way for homes at the stops
      [44, 16, -56, -140].forEach((sz) => {
        if (sz !== -56 && sz !== -140) {   // the two rows beside the river park make way for it
          const leftShop = makeProxy(0);
          leftShop.position.set(-SHOP_X, 0.0, sz);
          world.add(leftShop);
          shopRowMeshes.push(leftShop);
        }

        if (sz === -56) return;                              // the bus interchange stands here on the right
        const rightShop = makeProxy(Math.PI);
        rightShop.position.set(SHOP_X, 0.0, sz);
        world.add(rightShop);
        rightShop.userData.stationRow = HIDDEN_SHOP_ROWS.includes(sz);   // swapped for the station plaza in 2036
        rightShop.userData.resRow = sz === 44 || sz === 16;               // replaced by the residential street in 2036
        shopRowMeshes.push(rightShop);
      });
      instSets.push(new InstancedSet({ template: shopTpl, proxies: shopRowMeshes, parent: world, chunkSize: 2, extent: 20, cull: 20 }));
    }

    if (walkwayScene) {
      const wkTpl = prepGLB(walkwayScene, 0, 0);
      for (let wz = 48; wz >= -172; wz -= 12) {
        if (Math.abs(wz + 12) < 8 || Math.abs(wz + 96) < 8 || Math.abs(wz + 182) < 8) continue;
        if (inStopZone(wz)) continue;      // the verge steps out behind a bay here
        [-(X.walkOut - 1.4), X.walkOut - 1.4].forEach((wx) => {
          const wk = makeProxy(wx < 0 ? Math.PI : 0);
          wk.position.set(wx, 0.24, wz);
          wk.scale.setScalar(0.001);
          wk.visible = false;
          world.add(wk);
          coveredWalkways.push(wk);
        });
      }
      instSets.push(new InstancedSet({ template: wkTpl, proxies: coveredWalkways, parent: world, chunkSize: 40, extent: 9, cull: 8 }));
    }

    if (jejantasScene) {
      [-60, -132, BRIDGE_Z0].forEach((jz) => {   // clear of the stops and the z -96 cross street; the third (z 100) carries the connector's cyclists and walkers over the boulevard
        const jBridge = prepGLB(jejantasScene, 31.0, 0, false);
        jBridge.position.set(0, 0.0, jz);
        jBridge.scale.x = 1.45;                 // the stairs land in the walking zone of the promenade (about x +-22)
        world.add(jBridge);                     // stands (tall, grimy) in 2026; refurbished as the street transforms
        jejantasBridges.push(jBridge);
      });
      // materials are cloned once so the refurbishment tint never touches anything else
      const seen = new Map();
      const simplified = new Map();
      jejantasBridges.forEach((jb) => jb.traverse((o) => {
        if (!o.isMesh) return;
        if (/foliage/.test(o.name || '')) o.geometry = simplified.get(o.geometry) || (simplified.set(o.geometry, clusterSimplify(o.geometry, 0.55)), simplified.get(o.geometry));   // the greenery is a mass of leaves: a coarser mesh reads the same
        if (o.userData.tag === 'hanger') bridgeHangers.push(o);   // the dangling greenery hides while the what-if street is shown
        const swap = (m) => {
          if (!m || !m.isMeshStandardMaterial) return m;
          if (!seen.has(m)) {
            const c = m.clone();
            const n = (m.name || '').toLowerCase();
            const clean = n === 'concrete' ? JEJANTAS_CLEAN : c.color.clone();
            const tint = ['concrete', 'metal_silver', 'metal_dark', 'paving_terracotta', 'timber_warm'].includes(n);
            seen.set(m, c);
            if (tint) {
              jejantasMats.push({
                mat: c, rough: m.roughness,
                grime: c.color.clone().lerp(JEJANTAS_GRIME, 0.9), clean
              });
            }
          }
          return seen.get(m);
        };
        o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
      }));
    }

    if (planterScene) {
      const plTpl = prepGLB(planterScene, 0, 0);
      for (let pz = 52; pz >= -216; pz -= 24) {
        if (Math.abs(pz + 12) < 7 || Math.abs(pz + 96) < 7 || Math.abs(pz + 182) < 7) continue;
        if (inStopZone(pz)) continue;
        [-(X.walkOut + 0.9), X.walkOut + 0.9].forEach((px) => {
          if (px > 0 && pz < -97 && pz > -153) return;     // the dedicated bike track runs here
          const pl = makeProxy();
          pl.position.set(px, 0.16, pz);
          pl.scale.setScalar(0.001);
          pl.visible = false;
          world.add(pl);
          flowerPlanters.push(pl);
        });
      }
      instSets.push(new InstancedSet({ template: plTpl, proxies: flowerPlanters, parent: world, chunkSize: 40, extent: 9, cull: 8 }));
    }

    if (shelterScene) {
      STOP_SPOTS.map(([sx, sz]) => [sx > 0 ? SHELTER_X : -SHELTER_X, 0.27, sz, sx < 0 ? Math.PI / 2 : -Math.PI / 2]).forEach(([sx, sy, sz, rotY]) => {
        const sh = makeProxy(rotY);
        sh.position.set(sx, sy, sz);
        sh.scale.setScalar(0.001);
        sh.visible = false;
        world.add(sh);
        busShelters.push(sh);
      });
      instSets.push(new InstancedSet({ template: prepGLB(shelterScene, 0, 0), proxies: busShelters, parent: world, chunkSize: 0, cull: 6 }));
    }

    if (treeScene) {
      for (let tz = 38; tz >= -220; tz -= 24) {
        if (Math.abs(tz + 12) < 9 || Math.abs(tz + 96) < 9 || Math.abs(tz + 182) < 9) continue;
        if (inStopZone(tz)) continue;
        [-(X.walkOut + 1.8), X.walkOut + 1.8].forEach((tx, sideIdx) => {
          if (tx > 0 && tz < -97 && tz > -153) return;
          const tr = makeProxy((tz + sideIdx) * 0.4);
          tr.position.set(tx, 0.24, tz);
          tr.scale.setScalar(0.001);
          tr.visible = false;
          world.add(tr);
          treeClusters.push(tr);
        });
      }
      // street trees: the promenade (in grates every 20 m, both sides) and the residential street; they grow in with the 2036 street
      const addLaneTree = (x, z, ry) => { const tr = makeProxy(ry); tr.position.set(x, 0.26, z); tr.scale.setScalar(0.001); tr.visible = false; world.add(tr); laneTrees.push(tr); };
      promenadeTrees().forEach((t, i) => [-1, 1].forEach((sd) => addLaneTree(sd * t.x, t.z, (i + sd) * 0.9)));
      residentialTrees().forEach((t, i) => addLaneTree(t.x, t.z, i * 1.3));
      instSets.push(new InstancedSet({ template: prepGLB(treeScene, 0, 0), proxies: treeClusters, parent: world, chunkSize: 40, extent: 9, cull: 9, lod: { dist: 34, cell: 0.35 } }));
      // the street trees are seen close to the lane: a coarser far copy takes over sooner
      instSets.push(new InstancedSet({ template: prepGLB(treeScene, 0, 0), proxies: laneTrees, parent: world, chunkSize: 0, extent: 9, cull: 8, lod: { dist: 7, cell: 1.2 } }));
    }

    if (plazaScene) {
      const plaza = prepGLB(plazaScene, 28.0, Math.PI / 2);
      plaza.position.set(-28, 0.05, -132);
      plaza.scale.setScalar(0.001);
      plaza.visible = false;
      world.add(plaza);
      sharedPlaza = plaza;
    }

    buildTrafficLists();
    return { busScene, lrtScene, treeScene };
  });

  function afterFirstFrame(fn) {
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { Promise.resolve().then(fn).catch(() => {}); }, 0)));
  }
  loadBase.then((base) => afterFirstFrame(async () => {
    const { busScene, lrtScene, treeScene } = base;
    // 1. Goal 1 fleet and the street people (hub, motorbikes, cyclists, pedestrians)
    const [bikeScene, hubScene, cycleScene, pedScene] = await Promise.all([
      loadGLB('./assets/models/kl_motorbike_rider.glb'),
      loadGLB('./assets/models/kl_bike_ride_hub.glb'),
      loadGLB('./assets/models/kl_bicycle_rider.glb'),
      loadGLB('./assets/models/kl_pedestrians.glb', null, true)
    ]);
    if (hubScene) {
      // Bike & Ride hubs under the LRT viaduct (piers every 24 m: -44, -68, -92, -116), centred between piers.
      // Nudged to x 17.0 so the 9.27 m footprint stays clear of the shophouse row starting at x 22.
      [64, 88].forEach((hz) => {   // between the viaduct piers (every 24 m), clear of the cross streets, the stops and the walkway under the line (z -34..-152)
        const hub = makeProxy();
        hub.position.set(VIADUCT_X, 0.0, hz);   // directly under the viaduct, beyond the verge
        hub.scale.setScalar(0.001);
        hub.visible = false;
        world.add(hub);
        bikeHubs.push(hub);
      });
      {   // the Bike & Ride under the elevated highway on the -x side: the start of the door-to-door trip
        const hub = makeProxy();
        hub.position.set(DECK_X, 0.0, 88);
        hub.scale.setScalar(0.001);
        hub.visible = false;
        world.add(hub);
        bikeHubs.push(hub);
      }
      instSets.push(new InstancedSet({ template: prepGLB(hubScene, 20, 0), proxies: bikeHubs, parent: world, chunkSize: 0, cull: 12, lod: { dist: 36, cell: 0.3 } }));
    }

    if (cycleScene) {
      // the two-way bike track beside the walking zone: 2 riders per side per heading (dir = the side of the road, hd = the way they ride)
      [-1, 1].forEach((dir) => [-1, 1].forEach((hd) => {
        const lane = [];
        for (let i = 0; i < 2; i++) {
          const cy = makeProxy(hd < 0 ? Math.PI : 0);
          cy.userData.tint = (i + (hd > 0 ? 1 : 0) + (dir > 0 ? 2 : 0)) % 3 === 0 ? 0xffb259 : CYCLE_CLOTHES[(i * 2 + (dir > 0 ? 1 : 0) + (hd > 0 ? 3 : 0)) % 4];
          const z0 = 40 - i * (CYCLE_PERIOD / 2) - (hd > 0 ? 55 : 0) - (dir > 0 ? 27 : 0) - ((i * 0.618) % 1) * 6;
          cy.userData.ox = (((i * 0.37 + (hd > 0 ? 0.5 : 0)) % 1) - 0.5) * 0.3;   // the track is 3 m wide with two halves: keep left, a little spread
          cy.position.set(dir * bikeCentre(z0) + hd * BIKE_OFF + cy.userData.ox, 0.14, z0);
          cy.scale.setScalar(0.001);
          cy.visible = false;
          Object.assign(cy.userData, { dir: hd, side: dir, z0, base: 1, lane });
          world.add(cy);
          cyclists.push(cy);
          lane.push(cy);
        }
      }));
      // the residential street: 5 riders (students, parents) on the kerb-protected lanes, each with the traffic on its side (keep left)
      [[-1, 98, 0], [-1, 40, 1], [1, 70, 2], [1, 25, 3], [1, 100, 4]].forEach(([side, z0, k]) => {
        const cy = makeProxy(side < 0 ? Math.PI : 0);
        cy.userData.tint = CYCLE_CLOTHES[(k + 1) % 4]; cy.userData.base = 1;
        cy.position.set(RES.x + side * RES.bikeC + (k % 2 ? 0.2 : -0.2), 0.14, z0);
        cy.scale.setScalar(0.001); cy.visible = false;
        world.add(cy);
        resCyclists.push({ obj: cy, dir: side, speed: 4.0, ox: cy.position.x });
      });
    }

    if (bikeScene) {
      const BIKE_COLS = [0xd92332, 0x0047ab, 0xe8e4da, 0x1d1d1d, 0xffb259];
      let bodySrc = null;
      bikeScene.traverse((o) => {
        if (bodySrc || !o.isMesh) return;
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach((m) => { if (!bodySrc && m && m.name === 'Body') bodySrc = m; });
      });
      const bikeTpl = prepGLB(bikeScene, 0, 0);
      bikeTpl.traverse((o) => { if (o.isMesh && o.material.name === 'Body') { o.material = o.material.clone(); o.material.color.setHex(0xffffff); } });
      [-1, 1].forEach((dir) => {
        const buses = [];
        if (dir < 0) buses.push(48.5);
        corridorBuses.forEach((eb) => { if (eb.userData.dir === dir) buses.push(eb.position.z); });
        const us = buses.map((z) => z + 245).sort((a, b) => a - b);
        const CLEAR = 10;
        const arcs = [];
        if (us.length) {
          for (let i = 0; i < us.length; i++) {
            const a = us[i] + CLEAR;
            const b = (i + 1 < us.length ? us[i + 1] : us[0] + LANE_PERIOD) - CLEAR;
            if (b > a) arcs.push([a, b]);
          }
        } else arcs.push([0, LANE_PERIOD]);
        const free = arcs.reduce((t, [a, b]) => t + (b - a), 0);
        const N = 14;
        for (let i = 0; i < N; i++) {
          let d = (i + 0.5) * free / N;
          let u = 0;
          for (const [a, b] of arcs) {
            if (d <= b - a) { u = a + d; break; }
            d -= (b - a);
          }
          const bike = makeProxy(dir < 0 ? Math.PI : 0);
          const bikeTint = i % 3 === 0 ? BIKE_COLS[((i / 3) + (dir > 0 ? 2 : 0)) % BIKE_COLS.length] : 0xd92332;
          const z0 = ((u % LANE_PERIOD) + LANE_PERIOD) % LANE_PERIOD - 245;
          // motorbikes ride either side of the lane centre, so they can pass a bus (even one stopped in the lane) without touching it
          const bikePref = -1.85 + (i % 2) * 0.04;     // the inner side of the lane (away from the bay): bikes pass a bus in the lane or in its bay
          bike.position.set(dir * (motoCentre(z0) + MOTO_OFF[i % 2]), motoY(z0) + 0.14, z0);
          bike.scale.setScalar(0.001);
          bike.visible = false;
          bike.userData = { dir, z0, tint: bikeTint, pref: bikePref, off: MOTO_OFF[i % 2], file: i % 2 };
          world.add(bike);
          laneBikes.push(bike);
        }
      });
      // the residential street: two motorbikes in the mixed traffic, one each way, at 30 km/h
      [[-1, 80], [1, 20]].forEach(([dir, z0], k) => {
        const mb = makeProxy(dir < 0 ? Math.PI : 0);
        mb.position.set(RES.x + dir * 1.5, 0.14, z0);
        mb.scale.setScalar(0.001); mb.visible = false;
        mb.userData = { tint: k ? 0x0047ab : 0xd92332 };
        world.add(mb);
        resMotos.push({ obj: mb, dir, speed: 7.5 });
      });
      instSets.push(new InstancedSet({ template: bikeTpl, proxies: laneBikes.concat(resMotos.map((r) => r.obj)), parent: world, chunkSize: 0, cull: 2.6, lod: { dist: 20, cell: 0.1 }, tint: (p, part) => (part.mat.name === 'Body' ? p.userData.tint : null) }));
    }

    if (pedScene) placePedestrians(pedScene);
    buildStory({ busScene, pedScene, cycleScene, treeScene });
    if (busScene) {
      // the 6 corridor buses and the 2 stop buses are one instanced set (hero bus stays a real model: it carries the LED panel)
      instSets.push(new InstancedSet({ template: (() => { const t = prepGLB(busScene, 11.4, 0); addBusPassengers(t, 11.4); return t; })(), proxies: corridorBuses.concat(stopBuses.map((r) => r.obj), underBus.obj ? [underBus.obj] : [], feederBuses.map((r) => r.obj), journey.bus ? [journey.bus] : []), parent: world, chunkSize: 0, cull: 8, lod: { dist: 30, cell: 0.22 } }));
    }
    if (cycleScene) {
      // every rider (green lanes, jalan-jalan stage, the what-if promenade) is one instanced set
      const riders = cyclists.concat(resCyclists.map((c) => c.obj), jalanCyclists.map((c) => c.obj), underCyclists.map((c) => c.obj), deckCyclists.map((c) => c.obj), journey.bike ? [journey.bike] : [], promPeds.filter((p) => p.kind === 'ride').map((p) => p.obj));
      instSets.push(new InstancedSet({ template: getCycleTemplate(cycleScene), proxies: riders, parent: world, chunkSize: 0, cull: 2.4, lod: { dist: 18, cell: 0.07 }, tint: (p, part) => (part.mat.name === 'Rider_Clothes' ? p.userData.tint : null) }));
    }
    buildTrafficLists();
    // 2. Goal 2: the station district
    const [stOldScene, stGrandScene, stTodScene, stInterScene] = await Promise.all([
      loadGLB('./assets/models/kl_station_old.glb'),
      loadGLB('./assets/models/kl_station_grand.glb'),
      loadGLB('./assets/models/kl_tod_blocks.glb'),
      loadGLB('./assets/models/kl_bus_interchange.glb')
    ]);
    if (stOldScene || stGrandScene) {
      stationDistrict = createStationDistrict({
        oldScene: stOldScene, grandScene: stGrandScene, todScene: stTodScene, interchangeScene: stInterScene,
        treeScene, lrtScene, prep: prepGLB, phone: window.innerWidth <= 820, surfaces,
        registerSet: (cfg) => instSets.push(new InstancedSet(cfg))
      });
      world.add(stationDistrict.group);
      tourFar.push({ o: stationDistrict.group, x: 66, z: -118, r: 85 });
    }

    // 3. Goal 3: the shared-spaces site
    const [g3BeforeScene, g3AfterScene, g3ParkScene] = await Promise.all([
      loadGLB('./assets/models/kl_g3_before.glb'),
      loadGLB('./assets/models/kl_g3_after.glb'),
      loadGLB('./assets/models/kl_g3_park.glb')
    ]);
    if (g3BeforeScene || g3AfterScene) {
      sharedSpaces = createSharedSpaces({
        beforeScene: g3BeforeScene, afterScene: g3AfterScene, parkScene: g3ParkScene,
        pedScene, cycleScene, prep: prepGLB, phone: window.innerWidth <= 820
      });
      world.add(sharedSpaces.group, sharedSpaces.world);
      tourFar.push({ o: sharedSpaces.group, x: -115, z: 38, r: 80 }, { o: sharedSpaces.world, x: -115, z: 38, r: 80 });
    }
  }));

  // =========================================================================
  // 7. Calm Straight-Axis Camera Choreography & Press-to-Go Opening
  // =========================================================================

  // Camera path, gaze highlights and field of view live in src/camera/path.js (checked by tools/check-city.mjs).

  // ── Goal stages (full-screen 3D moments driven by src/app.js) ─────────────────────────────────────
  const GOAL_KEYS = ['lane', 'station', 'crossing', 'shared', 'widen', 'highways', 'stops', 'bridges', 'jalan', 'skyline', 'under', 'deck', 'connect', 'transit'];
  const goalT = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];            // stage progress 0..1
  const goalHold = [false, false, false, false, false, false, false, false, false, false, false, false, false, false];   // "Hold to see 2026"
  const goalBlend = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  const GOAL_POS = [new THREE.Vector3(4, 9, 30), new THREE.Vector3(98, 58, -164), new THREE.Vector3(RES.x + 1, 14, RES_CROSS.z + 15), new THREE.Vector3(-14 - FRONT_SHIFT, 66, 46),
    new THREE.Vector3(32, 44, 92),                       // widen: the simulator camera takes over (see simBlend)
    new THREE.Vector3(-1.5, 6.6, -78),                    // highways: close 3/4 view of the elevated deck and piers
    new THREE.Vector3(1.5, 5.4, 63),                      // stops: low 3/4 view of the first island stop (z 40)
    new THREE.Vector3(3, 8, -35),                         // bridges: 3/4 view of the z -60 footbridge
    new THREE.Vector3(26.5 + FRONT_SHIFT, 4.2, -92),                       // jalan: a bus at the island stop, the dedicated bike track behind the kaki lima
    new THREE.Vector3(-15, 6.4, -4),                     // skyline: slightly low 3/4 view along the corridor, off the median so its pier row recedes mid-frame
    new THREE.Vector3(25.6, 4.6, -74),                  // under the line: on the bike track, looking along the colonnade
    new THREE.Vector3(-125, 26, -60),                   // under the highway: 3/4 aerial from the river side, looking back at the deck
    new THREE.Vector3(84, 26, 120),                     // door to door: replaced by the journey poses (CONNECT_KEYS)
    new THREE.Vector3(DT.cutX - 62, DT.lift + 22, 92)];   // dream transit: replaced by the poses (TRANSIT_KEYS)
  const GOAL_LOOK = [new THREE.Vector3(23, 0.3, -8), new THREE.Vector3(58 + FRONT_SHIFT, 5, -128), new THREE.Vector3(RES.x, 0, RES_CROSS.z - 2), new THREE.Vector3(-114, 0, 36),
    new THREE.Vector3(-12, 20, -55),
    new THREE.Vector3(DECK_X, 6.2, -112),
    new THREE.Vector3(16, 1.2, 38),
    new THREE.Vector3(7, 3.8, -61),
    new THREE.Vector3(18.5 + FRONT_SHIFT, 1.2, -165),
    new THREE.Vector3(-4, 9, -82),
    new THREE.Vector3(34.0, 3.0, -112),
    new THREE.Vector3(-40, -1, -108),
    new THREE.Vector3(56, 0, 90),
    new THREE.Vector3(DT.cutX + 4, DT.lift + 6, 60)];
  const RES_END_POS = new THREE.Vector3(74, 26, 138);   // high and well back over the connector street: no house stands between the lens and the street
  const RES_END_LOOK = new THREE.Vector3(40, 0, 50);   // between the residential street and the island stop, so both read
  const SKY_END_POS = new THREE.Vector3(-12, 2.8, -16);
  const SKY_END_LOOK = new THREE.Vector3(DECK_X - 4, 4.2, -70);
  const GOAL_PULL = [0.25, 0.25, 0.25, 0.25, 0, 0.2, 0.25, 0.25, 0.25, 0.2, 0.2, 0.2, 0.2, 0.25];   // portrait: share of the view length to pull back (the crossing shot sits just past the footbridge)
  const tmpGoalPos = new THREE.Vector3();
  const tmpGoalLook = new THREE.Vector3();
  const tmpGoalDir = new THREE.Vector3();
  // ── The Showcase tour: an orbiting camera round one highlighted site (src/city/tourSites.js, driven by src/tour.js) ──────────────
  const tour = { on: false, i: 0, blend: 0, overlay: false, ang: 0, angStart: 0, angTarget: 0, settle: 0, cx: 0, cy: 0, cz: 0, r: 60, h: 30, phase: 0 };
  const tmpTourPos = new THREE.Vector3();
  const tmpTourLook = new THREE.Vector3();
  const TAU = Math.PI * 2;
  function tourApply(i) {   // the site's own stage details (people, details) play, every other stage rests
    tour.i = i;
    const k = TOUR_SITES[i].key;
    for (let g = 0; g < goalT.length; g++) goalT[g] = k && GOAL_KEYS[g] === k ? 0.7 : 0;
  }
  let crossFactor = 0;
  let stopsFactor = 0;
  let bridgeFactor = 0;
  let jalanFactor = 0;
  let underFactor = 0;
  let deckFactor = 0;
  let connectFactor = 0;
  let transitFactor = 0;
  let eveningFactor = 0;
  let neverBuiltFactor = 0;
  let ghostWasOn = false;
  const EVE_FOG = new THREE.Color(0xf0b07a);
  const EVE_SUN = new THREE.Color(0xff9a4a);
  const EVE_HEMI = new THREE.Color(0xffc690);
  const SUN_OFFSET_EVE = new THREE.Vector3(104, 30, 40);
  const sunOffsetNow = new THREE.Vector3();
  let shopEveApplied = 0;
  let shopPrettyApplied = -1;
  let sharedFactor = 0;
  let sharedSpaces = null;
  let crossStopWas = false;

  // ── Pedestrians: the raised zebra at z -96 and the Goal 2 plaza ──────────────────────────────────────
  const crossPeds = [];   // walking across the zebra along x
  const platPeds = [];    // strolling on the station plaza along z
  const PED_CROSS_Z = -96;
  const PED_NAMES = ['Ped_Grandmother', 'Ped_Child', 'Ped_Student', 'Ped_Worker', 'Ped_Wheelchair', 'Ped_Parent_Stroller'];
  function placePedestrians(gltfScene) {
    const mk = (name) => {
      const src = gltfScene.getObjectByName(name);
      if (!src) return null;
      const o = src.clone(true);
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(0.001);
      o.visible = false;
      o.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = !isPhone; } });
      world.add(o);
      return o;
    };
    // Fix D, the residential crossing: [name, direction along x, start time (s into the 36 s cycle), offset along the zebra (m)]. The first pair (parent and child) are
    // also the two people waiting at the kerb in the 2026 view, where there is no zebra
    [
      ['Ped_Grandmother', 1, 2.0, -0.6], ['Ped_Child', 1, 2.3, 0.5],
      ['Ped_Wheelchair', -1, 18.0, -0.4], ['Ped_Student', -1, 18.6, 0.5], ['Ped_Worker', 1, 24.0, 0.2]
    ].forEach(([n, dir, t0, zo]) => {
      const o = mk(n);
      if (o) crossPeds.push({ obj: o, dir, t0, zo });
    });
    // plaza strollers (z range of the plaza, x between the tree rows)
    [
      ['Ped_Parent_Stroller', 1, 32.4, -112], ['Ped_Grandmother', -1, 36.2, -120], ['Ped_Student', 1, 36.0, -131],
      ['Ped_Worker', -1, 32.2, -138], ['Ped_Child', 1, 33.6, -146], ['Ped_Wheelchair', -1, 34.8, -108]
    ].forEach(([n, dir, x, z0]) => {
      const o = mk(n);
      if (o) { o.position.set(x + FRONT_SHIFT, 0.1, z0); platPeds.push({ obj: o, dir, z: z0 }); }
    });
  }

  // ── Traffic that stops for pedestrians at the raised zebra (crossFactor) ─────────────────────────────
  const STOP_LINE_SOUTH = -88.5;   // traffic moving -z stops here (4 m before the slab edge at -92.5)
  const STOP_LINE_NORTH = -103.5;   // traffic moving +z stops here (4 m before the slab edge at -99.5)
  const trafficLanes = [];         // arrays of vehicles that share a lane
  let laneL = null, laneR = null, motoL = null, motoR = null;   // vehicle lists of the bus + motorbike lane and the bike track, per direction
  function buildTrafficLists() {
    trafficLanes.length = 0;
    // every car lane (and, in 2026, the outer lane that becomes the bus lane) is its own queue
    [-X.motoC, -X.busC, -X.carLaneC[1], -X.carLaneC[0], X.carLaneC[0], X.carLaneC[1], X.busC, X.motoC].forEach((lx) => {
      const a = jamCars.filter((c) => Math.abs(c.position.x - lx) < 0.5);
      a.forEach((c) => { c.userData.half = 2.15; c.userData.laneRef = a; });
      trafficLanes.push(a);
    });
    cyclists.forEach((c) => { c.userData.half = 0.9; });
    const seenLanes = new Set();
    cyclists.forEach((c) => { if (c.userData.lane && !seenLanes.has(c.userData.lane)) { seenLanes.add(c.userData.lane); trafficLanes.push(c.userData.lane); } });
    [-1, 1].forEach((dir) => {
      const grp = [];
      if (dir < 0) { heroBus.userData.half = 5.9; grp.push(heroBus); }
      corridorBuses.forEach((b) => { if (b.userData.dir === dir) { b.userData.half = 5.8; grp.push(b); } });
      trafficLanes.push(grp);
      const mg = laneBikes.filter((b) => b.userData.dir === dir);
      mg.forEach((b) => { b.userData.half = 1.0; });
      trafficLanes.push(mg);
      if (dir < 0) motoL = mg; else motoR = mg;
      if (dir < 0) laneL = grp; else laneR = grp;
      laneBusList[dir] = grp.filter((v) => v === heroBus || corridorBuses.includes(v));
    });
  }
  // L-plates (driving school): a small red L on a white square, front and rear of the car waiting at each line
  const lAnchor = [61, 1.4, 84];
  const lAnchor3 = new THREE.Vector3();
  const lBest = [1e9, 1e9];
  const lCar = [null, null];
  const lPlate = [0, 1].map(() => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#d92332'; g.fillRect(14, 8, 12, 48); g.fillRect(14, 44, 36, 12);
    const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide });
    const grp = new THREE.Group();
    const geo = new THREE.PlaneGeometry(0.34, 0.34);
    const f = new THREE.Mesh(geo, m); f.position.set(0, 0.62, 2.2);
    const r = new THREE.Mesh(geo, m); r.position.set(0, 0.86, -2.14); r.rotation.y = Math.PI;
    grp.add(f, r);
    grp.visible = false;
    return grp;
  });
  // ── Raised zebra at the island stops: motorbikes and bicycles give way while a pedestrian is crossing ─────────────────
  const ZEBRA_STOPS = [STOPS[0], STOPS[1]];     // the stops that have a live crossing pedestrian (one per side)
  const zebraPeds = [];                         // { obj, side, z, off }
  const ZEBRA_PERIOD = 18;
  const zebraBusyAt = { '-1': [false, false], '1': [false, false] };
  let elapsedGlobal = 2.5;                      // frozen under reduced motion, so the still frame has someone mid-crossing
  const zebraU = (off) => (elapsedGlobal + off) % ZEBRA_PERIOD;
  function zebraBusyU(u) { return u < 6.4 || (u >= 8.4 && u < 15.4); }
  /** Reduces `adv` (metres, >0) so a vehicle heading dir stops 1.5 m before the zebra while someone is crossing. */
  function yieldZebra(dir, z, adv, side = dir) {      // `side` is the side of the road (the zebra's pedestrian), `dir` the way the vehicle heads
    for (let i = 0; i < ZEBRA_STOPS.length; i++) {
      if (!zebraBusyAt[side][i]) continue;
      const line = ZEBRA_STOPS[i] + (dir < 0 ? 3.2 : -3.2);
      const rem = dir < 0 ? (z - 1.0) - line : line - (z + 1.0);
      if (rem >= -0.3 && rem < 16) return Math.min(adv * Math.max(0.15, rem / 12), Math.max(0, rem));
    }
    return adv;
  }
  /** Limits a rider's advance (metres) so it stays 0.6 m behind the rider ahead in its half of the track (queueing at a zebra, nobody overlaps). */
  function keepBikeGap(v, lane, adv) {
    const d = v.userData.dir;
    for (let i = 0; i < lane.length; i++) {
      const o = lane[i];
      if (o === v || !o.visible) continue;
      const ahead = (o.position.z - v.position.z) * d;
      if (ahead <= 0 || ahead > 40) continue;
      const gap = ahead - 1.8 - 0.6;                     // a bicycle with its rider is about 1.8 m long
      if (gap < adv) adv = gap > 0 ? gap : 0;
    }
    return adv;
  }
  // ── Buses in the leftmost lane: slow down, curve into the bay of a stop, dwell, then rejoin (one bus per bay) ─────────────
  const busBays = { '-1': STOPS.map(() => null), '1': STOPS.map(() => null) };
  const laneBusList = { '-1': [], '1': [] };      // every bus that drives the lane (hero + corridor), per direction
  const BAY_APPROACH = 28, BAY_DWELL = 4;
  const smooth01 = (t) => t * t * (3 - 2 * t);
  /** Advances one lane bus by up to `step` metres at lane speed, running its bay state machine. Returns nothing; moves b in place. */
  /** Fix C: the bus's heading follows its actual path (no sliding sideways): yaw towards the direction of the last move. */
  function headFromMove(o, px, pz) {
    const dx = o.position.x - px, dz = o.position.z - pz;
    if (dx * dx + dz * dz < 4e-5 || dx * dx + dz * dz > 100) return;   // not moving, or wrapped round
    let t = Math.atan2(dx, dz), c = o.rotation.y;
    let d = t - c; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    o.rotation.y = c + d * (reducedMotion ? 1 : 0.35);
  }
  function stepLaneBus(b, dir, step, dts, stopMode, instant) {
    const u = b.userData;
    const px0 = b.position.x, pz0 = b.position.z;
    const z = b.position.z;
    const xl = dir * X.busRide, xb = dir * X.bayC;
    let adv = step;
    if (u.st === 0) {
      let bi = -1, bd = 1e9;
      for (let i = 0; i < STOPS.length; i++) {
        const d = dir < 0 ? z - STOPS[i] : STOPS[i] - z;
        if (d >= -0.5 && d < bd) { bd = d; bi = i; }
      }
      if (bi >= 0 && bd < BAY_APPROACH && !busBays[dir][bi]) { u.st = 1; u.bayI = bi; busBays[dir][bi] = b; }
    }
    if (u.st === 1) {
      const d = dir < 0 ? z - STOPS[u.bayI] : STOPS[u.bayI] - z;
      const k = clamp(1 - d / BAY_APPROACH, 0, 1);
      adv = step * clamp(d / BAY_APPROACH, 0.18, 1);
      adv = Math.min(adv, Math.max(0, d));                 // never past the stop point
      b.position.x = lerp(xl, xb, smooth01(k));
      if (d <= 0.25) { u.st = 2; u.dwell = BAY_DWELL; b.position.x = xb; adv = 0; }
    } else if (u.st === 2) {
      adv = 0;
      u.dwell -= dts;
      if (u.dwell <= 0) {
        let clear = true;                                  // rejoin only when no bus is closing in from behind in the lane
        const list = laneBusList[dir];
        for (let i = 0; i < list.length; i++) {
          const o = list[i];
          if (o === b || !o.visible || o.userData.st === 2) continue;
          const behind = -(o.position.z - z) * dir;
          if (behind > -2 && behind < 34 && Math.abs(o.position.x - xl) < 3.6) { clear = false; break; }
        }
        if (clear) { u.st = 3; u.leave = 0; }
      }
    } else if (u.st === 3) {
      adv = step * clamp(0.2 + u.leave / 14, 0.2, 1);
      u.leave += adv;
      const k = clamp(u.leave / 15, 0, 1);
      b.position.x = lerp(xb, xl, smooth01(k));
      if (k >= 1) { u.st = 0; busBays[dir][u.bayI] = null; u.bayI = -1; b.position.x = xl; }
    }
    // never run into another bus that shares this stretch of lane (a bus sitting in its bay is out of the way)
    const list = laneBusList[dir];
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o === b || !o.visible || Math.abs(o.position.x - b.position.x) > 3.1) continue;
      const ahead = (o.position.z - b.position.z) * dir;
      if (ahead <= 0) continue;
      const gap = ahead - 11.6 - 1.4;
      if (gap < adv) adv = gap > 0 ? gap : 0;
    }
    crossAdvance(b, dir, adv, dir < 0 ? laneL : laneR, stopMode, instant);
    headFromMove(b, px0, pz0);
  }
  function sortFrontFirst(a, b) { return b.userData.prog - a.userData.prog; }
  /** Once, when the stop begins: shuffle each lane's vehicles back so nothing overlaps in the queue. */
  function respaceLanes() {
    trafficLanes.forEach((lane) => {
      const d = lane.length && lane[0].userData.dir;
      const vis = lane.filter((v) => v.visible);
      if (reducedMotion) {   // nothing will drive on, so anything sitting on the zebra is placed behind its stop line
        vis.forEach((v) => {
          const front = v.position.z + d * v.userData.half, rear = v.position.z - d * v.userData.half;
          const lo = Math.min(front, rear), hi = Math.max(front, rear);
          if (hi > -100.5 && lo < -91.5) v.position.z = d < 0 ? STOP_LINE_SOUTH + v.userData.half + 0.3 : STOP_LINE_NORTH - v.userData.half - 0.3;
        });
      }
      vis.forEach((v) => { v.userData.prog = d * v.position.z; });
      vis.sort(sortFrontFirst);
      for (let i = 1; i < vis.length; i++) {
        const lead = vis[i - 1], v = vis[i];
        const maxProg = lead.userData.prog - (lead.userData.half + v.userData.half + 1.4);
        if (v.userData.prog > maxProg) { v.userData.prog = maxProg; v.position.z = d * maxProg; }
      }
    });
  }
  /** Moves one vehicle forward by up to `want` metres: brakes for the stop line and keeps clear of the one ahead. */
  function crossAdvance(v, d, want, lane, stopping, instant) {
    const half = v.userData.half;
    let dist = want;
    if (stopping) {
      const front = v.position.z + d * half;
      const rem = d < 0 ? front - STOP_LINE_SOUTH : STOP_LINE_NORTH - front;   // metres to the line (negative: already past it)
      if (rem >= -0.5) {
        if (instant) dist = 300;
        else dist *= Math.max(0.06, Math.min(1, rem / 16));
        dist = Math.min(dist, Math.max(0, rem));
        for (let i = 0; i < lane.length; i++) {
          const o = lane[i];
          if (o === v || !o.visible) continue;
          const ahead = (o.position.z - v.position.z) * d;
          if (ahead <= 0) continue;
          const gap = ahead - half - o.userData.half - 1.2;
          if (gap < dist) dist = gap > 0 ? gap : 0;
        }
      }
    }
    v.position.z += d * dist;
  }

  let scrollProgress = 0;
  let smoothScroll = 0;
  let compareRatio = null;
  let simKey = playMode ? 'base' : null; // 'base' | 'bypass2' | 'bypass3' | 'rail' while the simulator is on screen
  let simBlend = 0;
  let hwyFill = 0;
  let widenT = 0;           // 0..1 the road widened, shophouses demolished (simulator 'widen' step)
  let widenFill = 0;
  let deadGround = 0;       // 0..1 share of ground cars that have moved up to the flyovers
  let shopDead = 0;         // 0..1 how shuttered the shophouses look
  let shopDeadApplied = 0;
  // Simulator camera: high and to the right of the stack, looking down the corridor,
  // so every deck's traffic is visible between the title card and the control panel.
  const simPos = new THREE.Vector3(32, 44, 92);
  const simLook = new THREE.Vector3(-12, 20, -55);
  let introState = playMode ? 'active' : 'waiting';
  let introT = 0;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const introCamPos = new THREE.Vector3(-X.busC, 2.05, 61.2);
  const introZoomPos = new THREE.Vector3(-X.busC, 1.98, 58.8);
  const introCamLook = new THREE.Vector3(-X.busC, 1.72, 48.5);

  function triggerBusDeparture() {
    if (introState !== 'waiting') return;
    introState = 'departing';
    canvas.style.cursor = 'default';
    if (typeof window.onBusIntroStart === 'function') {
      window.onBusIntroStart();
    }
  }

  window.addEventListener('pointermove', (e) => {
    if (introState !== 'waiting') return;
    ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObject(heroBus, true);
    document.body.style.cursor = hits.length > 0 ? 'pointer' : 'default';
  }, { passive: true });

  window.addEventListener('click', (e) => {
    if (introState !== 'waiting') return;
    if (e.target && e.target.closest && e.target.closest('header, nav, button, a')) return;
    ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObject(heroBus, true);
    if (hits.length > 0) {
      document.body.style.cursor = 'default';
      triggerBusDeparture();
    }
  });

  // ?debug exposes a free camera for screenshots and the layout checks (see tools/check-city.mjs)
  let debugCam = null;
  if (new URLSearchParams(window.location.search).has('debug')) {
    window.__stage = { scene, camera, renderer, setCam: (a) => { debugCam = a; }, tour };
    window.__lane = { feederBuses, corridorBuses, laneBikes, cyclists, zebraPeds, resCyclists, resMotos, resPeds, laneTrees, homes, zebraBusyAt, busBays, heroBus, STOPS,
      /** advance the simulation by n frames of 50 ms with rendering off (headless fps is far too low to watch motion live) */
      sim: (n) => { skipRender = true; for (let i = 0; i < n; i++) animate(lastTime + 50); skipRender = false; lastTime = performance.now(); } };   // lastTime is put back on the real clock   // for screenshot scripts: pose a bus in its bay
  }

  // ── End to end: the network overlay, the feeder buses and the traveller of #stage-connect ─────────────────────────────
  const CONNECT_KEYS = [   // [stage t, camera x y z, look x y z]: calm, high 3/4 shots, blended by t (not a chase camera)
    [0.00, 84, 26, 126, 54, 0, 96],
    [0.14, 76, 24, 134, 40, 0, 106],
    [0.30, 22, 30, 150, 0, 0, 104],
    [0.44, 8, 32, 116, -24, 0, 80],
    [0.58, 6, 22, 70, -14, 0, 38],
    [0.70, 22, 38, 12, -9, 0, -36],
    [0.82, 52, 28, -56, 12, 0, -96],
    [1.00, 62, 24, -84, 34, 0, -116],
  ];
  const connAmt = { v: 0 };
  let connectColour = 1;
  function connectPose(t, outPos, outLook) {
    let i = 0;
    while (i < CONNECT_KEYS.length - 2 && t > CONNECT_KEYS[i + 1][0]) i++;
    const a = CONNECT_KEYS[i], b = CONNECT_KEYS[i + 1];
    const u = smoothstep(0, 1, clamp((t - a[0]) / (b[0] - a[0]), 0, 1));
    outPos.set(lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u));
    outLook.set(lerp(a[4], b[4], u), lerp(a[5], b[5], u), lerp(a[6], b[6], u));
  }
  // Dream transit: pre-defined poses blended by t, in the model's own frame (x from the cut face, y above the ground of the model, z world).
  const TRANSIT_KEYS = [
    // t, camera [dx, y, z], look [dx, y, z]
    [0.00, -66, 26, 104, 5, 4, 60],       // the elevated station
    [0.15, -62, 22, 44, 5, 1, 6],         // down the viaduct to the portal
    [0.32, -50, 32, -20, 7, -3, -66],     // the portal and, through the glass canopy, the daylit box
    [0.48, -54, 22, -60, 7, -7, -92],     // the box station in section: platforms, screen doors, the train
    [0.64, -50, 12, -118, 7, -12, -152],  // the twin bored tunnels
    [0.80, -22, -9, -170, 6, -15, -214],  // inside the cutaway, along the screen doors of the deep station
    [0.92, -24, -3, -232, -2, -6, -198],  // up the escalator shaft
    [1.00, -40, 20, -196, 6, 6, -226],    // the plaza and the oversite building
  ];
  const TODAY_POS = new THREE.Vector3(DT.x - 120, 24, -60), TODAY_LOOK = new THREE.Vector3(DT.x - 20, 2, -118);
  function transitPose(t, outPos, outLook) {
    let i = 0;
    while (i < TRANSIT_KEYS.length - 2 && t > TRANSIT_KEYS[i + 1][0]) i++;
    const a = TRANSIT_KEYS[i], b = TRANSIT_KEYS[i + 1];
    const u = smoothstep(0, 1, clamp((t - a[0]) / (b[0] - a[0]), 0, 1));
    outPos.set(DT.cutX + lerp(a[1], b[1], u), DT.lift + lerp(a[2], b[2], u), lerp(a[3], b[3], u));
    outLook.set(DT.cutX + lerp(a[4], b[4], u), DT.lift + lerp(a[5], b[5], u), lerp(a[6], b[6], u));
    const k = smoothstep(0.3, 0.7, transitFactor);       // the 2026 hold looks at the plot on the ground instead
    outPos.lerpVectors(TODAY_POS, outPos, k); outLook.lerpVectors(TODAY_LOOK, outLook, k);
  }
  const LEG_MODE = { walk: 'walk', bike: 'bike', bus: 'bus' };
  function updateConnect(dt, speedMult, lockedIntro, damp) {
    const tourNet = tour.on && (tour.overlay || TOUR_SITES[tour.i].net);
    const stageOn = !lockedIntro && ((goalT[12] > 0.005 && goalT[12] < 0.995) || goalHold[12]);
    const want = stageOn || tourNet ? 1 : 0;
    connAmt.v = lerp(connAmt.v, want, reducedMotion ? 1 : 1 - Math.exp(-3 * Math.max(dt, 0.001)));
    const is36 = connectFactor > 0.5;
    const netKey = stageOn || tour.on ? connectFactor : Math.max(laneFactor, connectFactor);   // in the stage and the tour the 2026 / 2036 switch decides
    conn.links.visible = netKey > 0.5;
    // the traveller (only in the stage, or the tour's Door to door orbit)
    const tt = goalT[12];
    const on = (stageOn || (tour.on && TOUR_SITES[tour.i].net)) && tt > 0.005 && tt < 0.995;
    const walker = journey.walker, bk = journey.bike, bus = journey.bus;
    let focus = null;
    if (!on) {
      if (walker) walker.visible = false;
      if (bk) bk.visible = false;
      if (bus) bus.visible = false;
      conn.you.visible = false;
    } else {
      let legI = 0;
      for (let i = 0; i < JOURNEY.legs.length; i++) if (tt >= JOURNEY.legs[i].t0) legI = i;
      let tEff = tt;
      if (!is36) tEff = Math.min(tt, JOURNEY.legs[1].t0 + (JOURNEY.legs[1].t1 - JOURNEY.legs[1].t0) * (JOURNEY.legs[1].len[2] / JOURNEY.legs[1].total));   // 2026: the trip stops where the bike lane ends
      if (!is36) legI = tEff >= JOURNEY.legs[1].t0 ? 1 : 0;
      const lg = JOURNEY.legs[legI];
      const f = clamp((tEff - lg.t0) / (lg.t1 - lg.t0), 0, 1);
      const p = journey.tmp;
      const busLeg = JOURNEY.legs[3];
      const fArr = busLeg.len[3] / busLeg.total;
      let showWalker = false, showBike = false, showBus = false, kind = lg.kind;
      if (lg.kind === 'bus') {
        showBus = true;
        const ff = tEff < 0.62 ? fArr : fArr + (1 - fArr) * smoothstep(0, 1, clamp((tEff - 0.62) / 0.2, 0, 1));
        pointOn(busLeg, ff, p);
      } else {
        if (lg.kind === 'bike' && is36) { showBike = true; pointOn(lg, f, p); } else { showWalker = true; pointOn(lg, f, p); }
        if (is36 && tEff > 0.4 && tEff < 0.95) {   // the bus waits at the stop while the traveller walks over, and stays at the station foot after
          showBus = true;
          const ff = tEff < 0.57 ? fArr * smoothstep(0, 1, clamp((tEff - 0.4) / 0.15, 0, 1)) : (tEff < 0.82 ? 0 : 1);
          journey.busF = ff;
        }
      }
      if (showBus && lg.kind !== 'bus') { pointOn(busLeg, journey.busF, journey.anchor); }
      const x = p[0], z = p[1], hd = p[2];
      const by = bridgeY(x, z);
      if (walker) { walker.visible = showWalker; if (showWalker) { walker.position.set(x, 0.24 + by, z); walker.rotation.y = hd; walker.scale.setScalar(1); } }
      if (bk) { bk.visible = showBike; if (showBike) { bk.position.set(x, 0.14 + by, z); bk.rotation.y = hd; bk.scale.setScalar(1); } }
      if (bus) {
        bus.visible = showBus;
        if (showBus) {
          if (lg.kind === 'bus') bus.position.set(x, 0.12, z), bus.rotation.y = hd;
          else bus.position.set(journey.anchor[0], 0.12, journey.anchor[1]), bus.rotation.y = journey.anchor[2];
          bus.scale.setScalar(1);
        }
      }
      conn.you.visible = true;
      conn.you.position.set(x, 0.5 + by, z);
      const pulse = reducedMotion ? 1 : 1 + Math.sin(performance.now() * 0.005) * 0.12;
      conn.ring.scale.setScalar((kind === 'bus' ? 3.2 : kind === 'bike' ? 1.5 : 1.1) * pulse);
      const col = !is36 ? 0xe0202e : kind === 'bus' ? MODE_COL.bus : kind === 'bike' ? MODE_COL.bike : MODE_COL.walk;
      conn.ringMat.color.setHex(col); conn.beaconMat.color.setHex(col);
      journey.anchor[0] = x; journey.anchor[1] = 2.4 + by; journey.anchor[2] = z;
      focus = LEG_MODE[kind];
    }
    // feeder buses: slow loops on the branch routes
    const fv = smoothstep(0.5, 0.9, netKey);
    for (let i = 0; i < feederBuses.length; i++) {
      const fb = feederBuses[i], o = fb.obj;
      if (fv <= 0.04) { o.visible = false; continue; }
      fb.d += fb.f.speed * (fb.slow ? 0.65 : 1) * dt * speedMult;   // ~15 km/h through every turn (the slow flag of the sample the bus is on)
      if (fb.f.open && fb.d >= fb.f.total) fb.d = 0;
      feederAt(fb.f, fb.d, feederTmp);
      fb.slow = feederTmp[3] > 0;
      o.position.set(feederTmp[0], 0.12, feederTmp[1]);
      o.rotation.y = feederTmp[2];
      o.scale.setScalar(Math.max(0.001, fv * feederTmp[4]));
      o.visible = fv * feederTmp[4] > 0.04;
    }
    conn.update(connectFactor, connAmt.v, dt * speedMult, focus, reducedMotion);
  }

  // ── The residential crossing (Fix D, #goal-3): a raised zebra on the 30 km/h street ─────────────────────────────────────────────────
  const RC_CYCLE = 36, RC_WALK = 1.5, RC_CROSS = 14.0;
  const rcLineA = RES_CROSS.z + resCrossing.hz + 3.0, rcLineB = RES_CROSS.z - resCrossing.hz - 3.0;   // where the cars stop (front bumper), either side of the table
  let rcClock = 0;
  function updateResCrossing(dt, speedMult) {
    const stageOn = (goalT[2] > 0.03 && goalT[2] < 0.97) || goalHold[2];
    const grow = smoothstep(0.05, 0.45, crossFactor);
    const g = resCrossing.group;
    g.visible = grow > 0.02;
    if (g.visible) g.scale.y = Math.max(0.001, grow);
    const is36 = crossFactor > 0.45;
    rcClock = reducedMotion ? 6 : (rcClock + dt * speedMult) % RC_CYCLE;
    // people
    const pedVis = stageOn ? 1 : 0;
    let claim = false;
    for (let pi = 0; pi < crossPeds.length; pi++) {
      const p = crossPeds[pi], o = p.obj;
      const tt = rcClock - p.t0;
      let show = pedVis > 0, x, k = 1;
      if (!is36) {                                  // 2026: a parent and child stand at the kerb, with nowhere to cross
        show = show && pi < 2;
        x = resCrossing.cx - 7.0 + (pi ? 0.45 : 0);
      } else {
        const walk = clamp(tt, 0, RC_CROSS / RC_WALK);
        x = resCrossing.cx + p.dir * (-7.0 + RC_WALK * walk);
        if (tt < -4 || tt > RC_CROSS / RC_WALK + 1.2) show = false;
        else if (tt < 0) k = clamp((tt + 4) / 1.0, 0, 1);
        else if (tt > RC_CROSS / RC_WALK) k = clamp(1 - (tt - RC_CROSS / RC_WALK) / 1.2, 0, 1);
        if (tt > -1.0 && tt < RC_CROSS / RC_WALK + 0.6) claim = true;
      }
      o.visible = show;
      if (!show) continue;
      o.scale.setScalar(Math.max(0.001, k));
      o.position.set(x, 0.24 + (is36 && tt > 0 && tt < RC_CROSS / RC_WALK ? Math.abs(Math.sin(rcClock * 7 + pi)) * 0.025 : 0), RES_CROSS.z + (is36 ? p.zo : (pi ? 0.7 : -0.6)));
      o.rotation.y = is36 ? (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : Math.PI / 2;
    }
    // cars: left-hand traffic, so the car heading -z keeps to the -x side of the street. 30 km/h in 2036, 54 km/h today
    const vmax = is36 ? 8.3 : 15;
    for (let ci = 0; ci < resCars.length; ci++) {
      const c = resCars[ci], dir = c.userData.dir;
      c.visible = stageOn;
      if (!stageOn) { c.userData.v = 0; continue; }
      const lineZ = dir < 0 ? rcLineA : rcLineB;
      if (reducedMotion) {
        c.position.z = is36 ? lineZ - dir * 2.35 : RES_CROSS.z - dir * (dir < 0 ? -20 : 18);
        c.userData.v = 0;
      } else {
        const ahead = dir < 0 ? (c.position.z - 2.15) - lineZ : lineZ - (c.position.z + 2.15);   // metres still to the line
        let vt = vmax;
        if (is36 && claim && ahead > -0.4) vt = Math.min(vmax, Math.sqrt(2 * 3.0 * Math.max(0, ahead - 0.2)));
        const v = c.userData.v;
        c.userData.v = v + clamp(vt - v, -4.5 * dt * speedMult, 2.5 * dt * speedMult);
        c.position.z += dir * c.userData.v * dt * speedMult;
        if (dir < 0 && c.position.z < 8) c.position.z = 112;
        if (dir > 0 && c.position.z > 104) c.position.z = 0;
      }
    }
    // the L-plates ride the cars (the pin "taught in driving school" follows the front plate)
    if (resCars[0] && !lPlate[1].parent) { resCars[0].userData.hi.add(lPlate[1]); resCars[1].userData.hi.add(lPlate[0]); }
    lPlate[0].visible = lPlate[1].visible = stageOn && is36;
    if (lPlate[1].parent && lPlate[1].visible) { lPlate[1].getWorldPosition(lAnchor3); lAnchor[0] = lAnchor3.x; lAnchor[1] = lAnchor3.y + 0.3; lAnchor[2] = lAnchor3.z; }
  }

  // ── Under the line (underFactor): the 2026 gravel and fence give way to the covered street ───────────────────────
  function updateUnderLine(dt, speedMult) {
    const k36 = smoothstep(0.3, 0.8, underFactor), k26 = 1 - smoothstep(0.15, 0.5, underFactor);
    underLine.g36.visible = k36 > 0.02;
    if (underLine.g36.visible) underLine.g36.scale.y = Math.max(0.001, k36);
    underLine.g26.visible = k26 > 0.02;
    if (underLine.g26.visible) underLine.g26.scale.y = Math.max(0.001, k26);
    const inStage = goalT[10] > 0.03 && goalT[10] < 0.97;
    underLine.setFx(inStage || goalHold[10]);
    const pk = smoothstep(0.55, 0.8, underFactor) * (inStage ? 1 : 0);   // people, riders and the feeder bus are only there while the stage plays (the street itself stays)
    for (let i = 0; i < underPeds.length; i++) {
      const p = underPeds[i], o = p.obj;
      o.visible = pk > 0.02;
      if (!o.visible) continue;
      if (!p.wait) {
        p.z += p.dir * 0.8 * dt * speedMult;
        if (p.z > UL.zTop - 4) p.z = UL.zBot + 4;
        if (p.z < UL.zBot + 4) p.z = UL.zTop - 4;
        o.rotation.y = p.dir > 0 ? 0 : Math.PI;
      }
      o.position.set(p.x, 0.22, p.z);
      o.scale.setScalar(Math.max(0.001, pk));
    }
    for (let i = 0; i < underCyclists.length; i++) {
      const c = underCyclists[i], o = c.obj;
      o.visible = pk > 0.02;
      if (!o.visible) continue;
      o.position.z += c.dir * c.speed * dt * speedMult;
      if (o.position.z < UL.zBot + 2) o.position.z += UL.zTop - UL.zBot - 4;
      if (o.position.z > UL.zTop - 2) o.position.z -= UL.zTop - UL.zBot - 4;
      o.scale.setScalar(Math.max(0.001, pk));
    }
    if (underBus.obj) {
      underBus.obj.visible = pk > 0.02;
      underBus.obj.scale.setScalar(Math.max(0.001, pk));
    }
  }

  // ── Under the highway (deckFactor): gravel and a concrete channel give way to the riverside park ───────────────────
  function updateUnderDeck(dt, speedMult) {
    const hide = 1 - smoothstep(0.02, 0.25, neverBuiltFactor);   // the what-if stage has its own promenade where the deck stood
    const k36 = smoothstep(0.3, 0.8, deckFactor) * hide, k26 = (1 - smoothstep(0.15, 0.5, deckFactor)) * hide;
    underDeck.g36.visible = k36 > 0.02;
    if (underDeck.g36.visible) underDeck.g36.scale.y = Math.max(0.001, k36);
    underDeck.g26.visible = k26 > 0.02;
    if (underDeck.g26.visible) underDeck.g26.scale.y = Math.max(0.001, k26);
    const terraced = deckFactor > 0.5;
    underDeck.ch36.visible = terraced; underDeck.ch26.visible = !terraced;
    underDeck.setWater(smoothstep(0.25, 0.75, deckFactor));
    if (speedMult > 0) underDeck.flow(dt);
    const inStage = goalT[11] > 0.03 && goalT[11] < 0.97;
    underDeck.setFx(inStage || goalHold[11]);
    const pk = smoothstep(0.55, 0.8, deckFactor) * (inStage ? 1 : 0) * hide;
    for (let i = 0; i < deckPeds.length; i++) {
      const p = deckPeds[i], o = p.obj;
      o.visible = pk > 0.02;
      if (!o.visible) continue;
      if (p.walk) {
        p.z += p.dir * 0.8 * dt * speedMult;
        if (p.z > -32) p.z = -146;
        if (p.z < -146) p.z = -32;
        o.rotation.y = p.dir > 0 ? 0 : Math.PI;
      }
      o.position.set(p.x, p.y, p.z);
      o.scale.setScalar(Math.max(0.001, pk));
    }
    for (let i = 0; i < deckCyclists.length; i++) {
      const c = deckCyclists[i], o = c.obj;
      o.visible = pk > 0.02;
      if (!o.visible) continue;
      o.position.z += c.dir * c.speed * dt * speedMult;
      if (o.position.z < -148) o.position.z += 116;
      if (o.position.z > -32) o.position.z -= 116;
      o.scale.setScalar(Math.max(0.001, pk));
    }
  }

  const projTmp = new THREE.Vector3();
  const api = {
    setScrollProgress(p) {
      scrollProgress = clamp(p, 0, 1);
    },
    setCompareRatio(val) {
      compareRatio = val === null ? null : clamp(val, 0, 1);
    },
    /** Progress 0..1 through a goal stage ('lane' | 'station' | 'crossing'), from src/app.js. */
    setGoalProgress(key, t) {
      const i = GOAL_KEYS.indexOf(key);
      if (i >= 0) goalT[i] = clamp(t, 0, 1);
    },
    /** "Hold to see 2026": forces that goal back to its 2026 state while held. */
    setGoalHold(key, on) {
      const i = GOAL_KEYS.indexOf(key);
      if (i >= 0) goalHold[i] = !!on;
    },
    /** A moving world point for a pin ('lplate' = the L-plate car at the zebra). */
    getAnchor(name) { return name === 'lplate' ? lAnchor : name === 'journey' ? journey.anchor : null; },
    /** The Showcase tour. setTour(true, i) starts orbiting site i; tourGo(i) glides to another site; setTour(false) glides back to the scroll pose. */
    setTour(on, i = 0) {
      if (on) {
        const site = TOUR_SITES[i];
        if (!tour.on) {   // starting: the orbit begins at the site (the camera glides from the scroll pose through the blend)
          tour.cx = site.at[0]; tour.cy = site.at[1]; tour.cz = site.at[2]; tour.r = site.r; tour.h = site.h;
          tour.ang = site.a0;
        }
        tour.on = true;
        tourApply(i);
        tour.angTarget = site.a0 + TAU * Math.round((tour.ang - site.a0) / TAU);
        tour.angStart = tour.angTarget; tour.settle = reducedMotion ? 0.001 : 2.4;
        if (reducedMotion) tour.ang = tour.angTarget;
      } else {
        tour.on = false;
        for (let g = 0; g < goalT.length; g++) goalT[g] = 0;   // the page's own scroll handler sets them again
      }
    },
    tourGo(i) { if (tour.on) this.setTour(true, i); },
    setTourOverlay(on) { tour.overlay = !!on; },
    isReady() { return introState === 'active'; },
    /** Orbits completed since the camera settled on the current site (a float; 1 = one full turn). */
    getTourPhase() { return tour.settle > 0 ? 0 : Math.max(0, tour.phase); },
    getGoalFactor(key) {
      return key === 'lane' ? laneFactor : key === 'station' ? stationFactor : key === 'crossing' ? crossFactor : key === 'shared' ? sharedFactor : key === 'skyline' ? neverBuiltFactor : key === 'stops' ? stopsFactor : key === 'bridges' ? bridgeFactor : key === 'jalan' ? jalanFactor : key === 'under' ? underFactor : key === 'deck' ? deckFactor : key === 'connect' ? connectFactor : key === 'transit' ? transitFactor : key === 'highways' ? greenFactor : 0;
    },
    /** Screen position of a world point, for HUD labels pinned to things in the city. */
    project(x, y, z) {
      projTmp.set(x, y, z).project(camera);
      return {
        x: (projTmp.x * 0.5 + 0.5) * window.innerWidth,
        y: (-projTmp.y * 0.5 + 0.5) * window.innerHeight,
        ok: projTmp.z > -1 && projTmp.z < 1,
      };
    },
    setSimScenario(key) {
      simKey = key || (playMode ? 'base' : null);
    },
    triggerBusDeparture
  };
  window.ManifestoScene = api;

  window.addEventListener('resize', () => {
    const nextDpr = Math.min(window.devicePixelRatio || 1, window.innerWidth <= 820 ? 1.0 : 1.5);
    renderer.setPixelRatio(nextDpr);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (post) post.setSize(window.innerWidth, window.innerHeight, nextDpr);
  });

  // (the floating 'breeze motes' were dropped: against the clear 2036 sky they read as dust)

  // =========================================================================
  // 8. Animation Loop (Golden Hour Atmosphere + Corridor Transformation)
  // =========================================================================

  let morphFactor = 0;
  let railFlow = 0;
  let stopsPan = 0;   // eased pan from the bus stop to the residential street (#stage-stops)   // the 'mass rail instead' step: the jam eases without revealing the 2036 plan
  let greenFactor = 0;
  let prettyFactor = 0;
  let laneFactor = 0;
  let hubFactor = 0;
  let stationFactor = 0;
  let stationDistrict = null;
  let stationShopFade = 1;
  let resShopFade = 1;      // the right-hand shop rows at z 44 / 16 make way for the residential street
  let lastTime = performance.now();
  let _lastCamZ = 999;
  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();
  const tmpIntroPos = new THREE.Vector3();
  const tmpIntroLook = new THREE.Vector3();

  const uglySkyTop = new THREE.Color(0x6b737b);
  const uglySkyMid = new THREE.Color(0x9b968e);
  const uglyFogCol = new THREE.Color(0xb6aea4);
  const tmpColor = new THREE.Color();

  // Scheduled by _animateOuter below, which also pauses it while the canvas is off-screen.
  function animate(now) {
    if (!window.__ff) window.__ff = performance.now();   // first-frame marker (used by the load measurements)
    const wallDt = Math.max(0, Math.min((now - lastTime) / 1000, 0.5)); // real elapsed time, for the simulator's timed steps
    const dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.05));   // never negative (a clock that stepped back would blow the damping up)
    const elapsed = now * 0.001;
    lastTime = now;

    const damp = reducedMotion ? 1 : 1 - Math.exp(-5.0 * dt);
    smoothScroll = lerp(smoothScroll, scrollProgress, damp);
    const s = clamp(smoothScroll, 0, 1);
    const speedMult = reducedMotion ? 0 : 1;

    const lockedIntro = introState !== 'active';
    const simOn = simKey !== null && !lockedIntro;
    const simRail = simOn && simKey === 'rail';
    // On the story page the 'mass rail instead' step only clears the jam (traffic flows, shops stay alive, a lighter sky);
    // the 2036 lanes, stations and parks wait for their own chapters. play.html's sandbox still shows the full 2036 city.
    const railTease = simRail && !playMode;
    const ratio = simOn ? (simRail ? (railTease ? null : 1) : 0) : compareRatio;
    // Pacing against the page: the jam and the stuck bus run to ~30%; the street then transforms;
    // the highway only turns green once its own chapter (47-52%) arrives.
    const targetGreen = lockedIntro || goalHold[5] ? 0 : (ratio !== null ? ratio : smoothstep(0.12, 0.60, goalT[5]));   // the #stage-highways stage greens the highway
    const targetMorph = lockedIntro ? 0 : (ratio !== null ? ratio : smoothstep(0.30, 0.80, s));
    // stage-local lift for the 'what if' stage: sky, fog and light lean toward the 2036 look, then return to normal
    const skyPretty = (lockedIntro || ratio !== null || goalHold[9]) ? 0 : 0.85 * smoothstep(0.1, 0.6, goalT[9]) * (1 - smoothstep(0.97, 1.0, goalT[9]));
    const targetPretty = lockedIntro ? 0 : (ratio !== null ? ratio : Math.max(smoothstep(0.30, 0.82, s), skyPretty, railTease ? 0.45 : 0));

    // Induced-demand stack: each bypass rises, opens, then floods with traffic.
    const jamMode = simOn && !simRail;
    // the 'what if there were no flyovers' stage: the spaghetti first, then it ghosts away (never a demolition)
    const skyT = goalT[9], skyHeld = goalHold[9];
    const spagStage = !lockedIntro && !simOn && ratio === null && skyT > 0.003 && skyT < 0.997;
    const spagTier = spagStage && (skyHeld || skyT < 0.8);
    const wantTier = [
      (jamMode && (simKey === 'bypass2' || simKey === 'bypass3')) || spagTier,
      (jamMode && simKey === 'bypass3') || spagTier
    ];
    const fillRate = reducedMotion ? 1 : 1 - Math.exp(-0.7 * wallDt);
    let stackMoving = false;
    bypassTiers.forEach((t, i) => {
      const prev = t.built;
      const goal = wantTier[i] ? 1 : 0;
      // Roads are laid at a steady pace (about 4 s per bypass); removal is quicker.
      const step = reducedMotion ? 1 : wallDt * (goal ? 0.26 : 0.9);
      t.built = t.built < goal ? Math.min(goal, t.built + step) : Math.max(goal, t.built - step);
      t.grp.visible = t.built > 0.001 && neverBuiltFactor < 0.97;
      t.fill = lerp(t.fill, goal && t.built >= 1 ? 1 : 0, goal ? fillRate : 1);
      const n = t.ribbons.length;
      t.ribbons.forEach((rb, j) => {
        // ribbons start one after another with some overlap
        const grown = clamp((t.built * (n + 1.2) - j) / 1.2, 0, 1);
        rb.set(grown, t.fill > 0.01 ? t.fill : 0);
      });
      if (t.built !== prev) stackMoving = true;
    });
    // Widening: lanes grow out over the sidewalks, the shophouses beside the road are demolished, the new lanes fill up.
    const wantWiden = jamMode && simKey === 'widen' ? 1 : 0;
    const widenStep = reducedMotion ? 1 : wallDt * (wantWiden ? 0.45 : 0.9);
    const prevWiden = widenT;
    widenT = widenT < wantWiden ? Math.min(wantWiden, widenT + widenStep) : Math.max(wantWiden, widenT - widenStep);
    widenFill = lerp(widenFill, wantWiden && widenT >= 1 ? 1 : 0, wantWiden ? fillRate : 1);
    widenSides.forEach((w) => {
      w.g.visible = widenT > 0.001;
      w.g.scale.x = Math.max(0.001, smoothstep(0, 1, widenT));
      w.jam.setFill(widenFill > 0.01 ? widenFill : 0);
    });
    sidewalkMeshes.forEach((m) => { m.visible = widenT < 0.35; });
    const demolished = smoothstep(0.15, 0.75, widenT);
    shopRowMeshes.forEach((m) => {
      const keep = Math.min(m.userData.stationRow ? stationShopFade : 1, m.userData.resRow ? resShopFade : 1);
      m.scale.y = Math.max(0.001, (1 - demolished) * keep);
      m.visible = demolished < 0.99 && keep > 0.02;
    });
    if (widenT !== prevWiden) sunLight.shadow.needsUpdate = true;

    // Consequences of the flyovers: regular roads empty out and the shoplots beside them die.
    const wantDeadGround = jamMode ? (simKey === 'bypass3' ? 1 : simKey === 'bypass2' ? 0.6 : 0) : (spagStage ? 1 - 0.12 * neverBuiltFactor : 0);
    const wantShopDead = jamMode ? (simKey === 'bypass3' ? 1 : simKey === 'bypass2' ? 0.5 : 0) : (spagStage ? 1 - neverBuiltFactor : 0);
    const deathRate = reducedMotion ? 1 : 1 - Math.exp(-0.9 * wallDt);
    deadGround = lerp(deadGround, wantDeadGround, deathRate);
    shopDead = lerp(shopDead, wantShopDead, deathRate);
    if (shopMats.length && (Math.abs(shopDead - shopDeadApplied) > 0.003 || Math.abs(eveningFactor - shopEveApplied) > 0.003 || Math.abs(prettyFactor - shopPrettyApplied) > 0.004)) {
      shopDeadApplied = shopDead;
      shopPrettyApplied = prettyFactor;
      shopEveApplied = eveningFactor;
      shopMats.forEach((s) => {
        s.m.color.copy(s.col).lerp(SHOP_DEAD, shopDead * 0.78).multiplyScalar(lerp(0.78, 1, prettyFactor));   // stained in 2026, clean in 2036
        if (s.m.emissive) s.m.emissiveIntensity = s.em * (1 - shopDead) * (1 + eveningFactor * 1.8);
      });
    }
    // Elevated highway: bumper-to-bumper and still while the street is ugly (and in the jam scenarios),
    // free-flowing once the congestion clears.
    const hwyWant = (jamMode || spagStage) ? 1 : (simOn ? 0 : 1 - smoothstep(0.06, 0.30, morphFactor));
    hwyFill = lerp(hwyFill, hwyWant, hwyWant > hwyFill ? fillRate : 1);
    const hwyFlow = (jamMode || spagStage) ? 0 : smoothstep(0.18, 0.45, morphFactor);
    hwyJam.setFill(hwyFill > 0.01 ? hwyFill : 0);
    if (stackMoving) sunLight.shadow.needsUpdate = true;

    greenFactor = lerp(greenFactor, targetGreen, damp);
    morphFactor = lerp(morphFactor, targetMorph, damp);
    prettyFactor = lerp(prettyFactor, targetPretty, damp);
    // Goal stages (src/app.js): each goal builds as its full-screen stage scrolls by; "Hold to see 2026" forces it back.
    const targetLane = lockedIntro || goalHold[0] ? 0 : (ratio !== null ? ratio : smoothstep(0.12, 0.55, goalT[0]));
    laneFactor = lerp(laneFactor, targetLane, damp);
    busMotoLane.setFactor(laneFactor);
    const is36 = laneFactor > 0.4;   // the 2036 street (islands, set-back verge, underpass) replaces the 2026 one
    if (street.g36.visible !== is36) { street.g36.visible = is36; street.g26.visible = !is36; tunnel.visible = is36; homes.setStreet(is36); }   // the residential street (road, lanes, paint, doors) is part of g36; its homes are the last instances of the homes set
    motoLaneMat.opacity = Math.min(1, laneFactor * 1.1);
    hubFactor = smoothstep(0.30, 0.75, laneFactor);   // Bike & Ride follows the lane
    const targetStation = lockedIntro || goalHold[1] ? 0 : (ratio !== null ? ratio : smoothstep(0.12, 0.60, goalT[1]));
    stationFactor = lerp(stationFactor, targetStation, damp);
    const targetCross = lockedIntro || goalHold[2] ? 0 : (ratio !== null ? ratio : smoothstep(0.12, 0.55, goalT[2]));
    crossFactor = lerp(crossFactor, targetCross, damp);
    const targetShared = lockedIntro || goalHold[3] ? 0 : (ratio !== null ? ratio : smoothstep(0.12, 0.60, goalT[3]));
    sharedFactor = lerp(sharedFactor, targetShared, damp);
    const targetStops = lockedIntro || goalHold[6] ? 0 : (ratio !== null ? ratio : smoothstep(0.12, 0.55, goalT[6]));
    stopsFactor = lerp(stopsFactor, targetStops, damp);
    const targetBridge = lockedIntro || goalHold[7] ? 0 : (ratio !== null ? ratio : smoothstep(0.12, 0.55, goalT[7]));
    bridgeFactor = lerp(bridgeFactor, targetBridge, damp);
    const targetJalan = lockedIntro || goalHold[8] ? 0 : (ratio !== null ? ratio : smoothstep(0.12, 0.55, goalT[8]));
    jalanFactor = lerp(jalanFactor, targetJalan, damp);
    const targetUnder = lockedIntro || goalHold[10] ? 0 : (ratio !== null ? ratio : smoothstep(0.12, 0.6, goalT[10]));
    underFactor = lerp(underFactor, targetUnder, damp);
    updateUnderLine(dt, speedMult);
    const targetDeck = lockedIntro || goalHold[11] ? 0 : (ratio !== null ? ratio : smoothstep(0.12, 0.6, goalT[11]));
    deckFactor = lerp(deckFactor, targetDeck, damp);
    updateUnderDeck(dt, speedMult);
    const targetConnect = lockedIntro || goalHold[12] ? 0 : (ratio !== null ? ratio : smoothstep(0.0, 0.1, goalT[12]));
    connectFactor = lerp(connectFactor, targetConnect, damp);
    const targetTransit = lockedIntro || goalHold[13] ? 0 : (ratio !== null ? ratio : smoothstep(0.0, 0.1, goalT[13]));
    transitFactor = lerp(transitFactor, targetTransit, damp);
    {   // the diorama (or, in the 2026 hold, the plot as it is today) shows only while the stage or its tour site plays
      const tOn = !lockedIntro && ((goalT[13] > 0.005 && goalT[13] < 0.995) || goalHold[13]);
      transit.group.visible = tOn && transitFactor > 0.5;
      transitToday.group.visible = tOn && transitFactor <= 0.5;
      if (transit.group.visible) transit.update(dt * speedMult, reducedMotion);
    }
    updateConnect(dt, speedMult, lockedIntro, damp);
    // golden-hour evening: rises while the jalan-jalan stage plays and ramps back to day after it (no sim/slider evenings)
    const targetNever = (lockedIntro || ratio !== null || goalHold[9] || !(goalT[9] > 0.003 && goalT[9] < 0.997)) ? 0
      : smoothstep(0.35, 0.8, goalT[9]) * (1 - smoothstep(0.97, 1.0, goalT[9]));
    neverBuiltFactor = lerp(neverBuiltFactor, targetNever, damp);
    const targetEve = lockedIntro || goalHold[8] || ratio !== null ? 0 : smoothstep(0.05, 0.3, goalT[8]) * (1 - smoothstep(0.9, 1.0, goalT[8]));
    eveningFactor = lerp(eveningFactor, targetEve, damp);
    if (sharedSpaces) sharedSpaces.update(sharedFactor, dt, speedMult, elapsed);
    // the raised zebra: traffic stops for people (crossFactor), with a respace once so the queue never overlaps
    const stopMode = false;   // Fix D: the boulevard's traffic no longer stops at a zebra (the zebra is on the residential street)
    const needRespace = stopMode && !crossStopWas;
    crossStopWas = stopMode;
    const crossKeep = smoothstep(0.1, 0.4, crossFactor);
    const instant = reducedMotion;
    if (stationDistrict) stationDistrict.update(stationFactor);
    stationShopFade = 1 - smoothstep(0.4, 0.8, stationFactor);
    resShopFade = 1 - smoothstep(0.2, 0.38, laneFactor);

    sidewalkMat.color.copy(uglySidewalkCol).lerp(prettySidewalkCol, prettyFactor);
    if (sidewalkGain !== 1) sidewalkMat.color.multiplyScalar(sidewalkGain);
    backdrop.mat.color.copy(backdropUgly).lerp(tmpColor.set(0xffffff), prettyFactor);

    busLaneMat.opacity = Math.max(smoothstep(0.16, 0.56, morphFactor) * 0.92, laneFactor * 0.97);
    busLaneMat.color.setHex(0x0047ab).multiplyScalar(lerp(1, 0.55, laneFactor));   // deeper cobalt once the lane is walled
    busLaneMat.roughness = lerp(0.52, 0.85, laneFactor);
    bikeLaneMat.opacity = smoothstep(0.30, 0.72, morphFactor) * 0.90;
    zebraMat.opacity = smoothstep(0.24, 0.66, morphFactor);
    dashMat.opacity = lerp(0.82, 0.20, morphFactor);

    highwayCars.forEach((hc) => {
      hc.visible = hwyFill < 0.1 && neverBuiltFactor < 0.12;
      hc.position.z += hc.userData.dir * hc.userData.speed * dt * speedMult * hwyFlow;
      if (hc.position.z < -240) hc.position.z = 74;
      if (hc.position.z > 74) hc.position.z = -240;
    });

    // dissolve the highway and the flyovers into a faint ghost (opacity 1 -> 0.08), then hide them
    {
      const gk = neverBuiltFactor;
      const on = gk > 0.002;
      if (on || ghostWasOn) {
        const op = 1 - 0.92 * gk;
        const flip = on !== ghostWasOn;
        for (let gi = 0; gi < ghostMats.length; gi++) {
          const m = ghostMats[gi];
          m.opacity = op;
          if (flip) { m.transparent = on; m.needsUpdate = true; }
          m.depthWrite = gk < 0.5;
          if (m.emissive) { m.emissive.setHex(0x7fb8ff); m.emissiveIntensity = gk * 0.45; }
        }
        for (let gi = 0; gi < viaductGhost.length; gi++) {
          const m = viaductGhost[gi];
          m.opacity = op;
          if (flip) { m.transparent = on || m.userData.wasTransparent; m.needsUpdate = true; }
          m.depthWrite = gk < 0.5;
        }
        ghostWasOn = on;
        sunLight.shadow.needsUpdate = true;
      }
      highwayGroup.visible = gk < 0.97;
    }
    if (hangersHidden !== spagStage) {
      hangersHidden = spagStage;
      for (let hi = 0; hi < bridgeHangers.length; hi++) bridgeHangers[hi].visible = !hangersHidden;
    }
    const vScale = Math.max(0.001, greenFactor);
    viaductModules.forEach((mod) => {
      mod.visible = greenFactor > 0.02 && neverBuiltFactor < 0.97;
      if (mod.visible) mod.scale.setScalar(vScale);
    });

    const flowerGrowth = smoothstep(0.14, 0.56, morphFactor);
    flowerPlanters.forEach((pl) => {
      pl.visible = flowerGrowth > 0.02;
      if (pl.visible) pl.scale.setScalar(Math.max(0.001, flowerGrowth));
    });

    const walkwayGrowth = smoothstep(0.22, 0.62, morphFactor);
    coveredWalkways.forEach((wk) => {
      wk.visible = walkwayGrowth > 0.02;
      if (wk.visible) wk.scale.setScalar(Math.max(0.001, walkwayGrowth));
    });

    // Footbridges: tall, grimy and stained in 2026; lower, cleaner and brighter in 2036
    // (scale.y floor 0.88 keeps the deck's underside >= 4.6 m above the road so buses pass).
    const bridgeFix = bridgeFactor;
    if (Math.abs(bridgeFix - jejantasApplied) > 0.002) {
      jejantasApplied = bridgeFix;
      jejantasBridges.forEach((jb) => { jb.scale.y = lerp(1.12, 0.88, bridgeFix); });
      jejantasMats.forEach((e) => {
        e.mat.color.copy(e.grime).lerp(e.clean, bridgeFix);
        e.mat.roughness = lerp(Math.max(e.rough, 0.95), e.rough, bridgeFix);
      });
    }
    bikeHubs.forEach((h) => {
      h.visible = hubFactor > 0.02;
      if (h.visible) { h.scale.set(1, Math.max(0.001, hubFactor), 1); }
    });
    const skyLife = smoothstep(0.5, 0.9, neverBuiltFactor);   // light flow, buses and cyclists in the 'what if' street
    const cycleVis = Math.max(smoothstep(0.45, 0.62, morphFactor), skyLife, smoothstep(0.5, 0.9, laneFactor));   // the slow side of the motorbike lane has its few cyclists in 2036
    cyclists.forEach((cy) => {
      cy.visible = cycleVis > 0.04;
      if (cy.visible) {
        cy.scale.setScalar(cycleVis);
        const cl = cy.userData.lane;
        const cz = cy.position.z;
        cy.position.x = cy.userData.side * bikeCentre(cz) + cy.userData.dir * BIKE_OFF + cy.userData.ox;   // the two-way bike track, swinging out round each island
        cy.position.y = 0.14;
        const cStep = 5.5 * dt * speedMult * (inStopZone(cz) ? 0.7 : 1);
        if (cl) crossAdvance(cy, cy.userData.dir, keepBikeGap(cy, cl, yieldZebra(cy.userData.dir, cz, cStep, cy.userData.side)), cl, stopMode, instant);
        else cy.position.z += cy.userData.dir * cStep;
        if (cy.position.z > 58) cy.position.z -= CYCLE_PERIOD;
        if (cy.position.z < -245) cy.position.z += CYCLE_PERIOD;
      } else if (cycleVis <= 0.001) {
        cy.position.z = cy.userData.z0;
      }
    });

    const shelterGrowth = smoothstep(0.3, 0.8, stopsFactor);
    busShelters.forEach((sh, si) => {
      const gr = si % STOPS.length === 0 ? shelterGrowth : Math.max(shelterGrowth, smoothstep(0.5, 0.9, laneFactor));
      sh.visible = gr > 0.02;
      if (sh.visible) sh.scale.setScalar(Math.max(0.001, gr));
    });

    const treeGrowth = smoothstep(0.16, 0.65, morphFactor);
    const bridgeStage = goalT[7] > 0.04 && goalT[7] < 0.96;
    treeClusters.forEach((tr) => {
      tr.visible = treeGrowth > 0.02 && !(bridgeStage && tr.position.z < -16 && tr.position.z > -64);
      if (tr.visible) tr.scale.setScalar(Math.max(0.001, treeGrowth));
    });

    if (sharedPlaza) {
      const plazaGrowth = smoothstep(0.32, 0.70, morphFactor);
      sharedPlaza.visible = plazaGrowth > 0.02;
      if (sharedPlaza.visible) sharedPlaza.scale.setScalar(Math.max(0.001, plazaGrowth));
    }

    railFlow = lerp(railFlow, railTease ? 1 : 0, damp);
    const trafficFlow = Math.max(smoothstep(0.20, 0.65, morphFactor), railFlow);
    // outer car lanes crawl while the walled lane flows; they free up once the street has transformed
    const crawl = Math.max(ratio !== null ? lerp(0.12, 1, ratio) : lerp(0.12, 1, smoothstep(0.55, 0.75, s)), lerp(0.12, 1, railFlow));
    const laneVanish = 1 - smoothstep(0.1, 0.5, laneFactor);
    for (let ci = 0; ci < jamCars.length; ci++) {
      const car = jamCars[ci];
      let carVis = car.userData.keepIn2036 ? 1 : clamp(1 - morphFactor * 1.4, 0.001, 1);
      if (car.userData.inLane) carVis = Math.max(0.001, carVis * laneVanish);
      else if (car.userData.rank < 0.55) carVis = Math.max(carVis, crossKeep);   // a queue worth stopping
      car.scale.setScalar(carVis);
      car.visible = carVis > 0.03 && car.userData.rank >= deadGround; // flyovers exist: nobody uses the regular roads
      if (car.visible) {
        // 0 = full model (near and in view), 1 = two-box stand-in, 2 = outside the view (instanced draws are not frustum-culled per car)
        const cdx = car.position.x - camera.position.x, cdy = 0.8 - camera.position.y, cdz = car.position.z - camera.position.z;
        carSphere.center.set(car.position.x, 0.8, car.position.z);
        const inView = camFrustum.intersectsSphere(carSphere);
        const st = !inView ? 2 : (cdx * cdx + cdy * cdy + cdz * cdz > CAR_LOD_NEAR * CAR_LOD_NEAR ? 1 : 0);
        if (st !== car.userData.far) { car.userData.far = st; car.userData.hi.visible = st === 0; car.userData.lo.visible = st === 1; }
      }
      if (car.visible && (trafficFlow > 0.02 || stopMode)) {
        const d = car.userData.dir;
        const want = car.userData.speed * 2.4 * Math.max(trafficFlow, stopMode ? 1 : 0) * crawl * dt * speedMult;
        if (!car.userData.inLane && car.userData.laneRef) crossAdvance(car, d, want, car.userData.laneRef, stopMode, instant);
        else car.position.z += d * want;
        if (car.position.z < -245) car.position.z = 58;
        if (car.position.z > 58) car.position.z = -245;
      }
    }

    // Walled lane: hero bus, corridor buses and motorbikes share one speed per side so they never overlap.
    const laneOn = laneFactor > 0.01;
    const laneStep = 15 * smoothstep(0.05, 0.5, laneFactor) * dt * speedMult;
    if (!laneOn && busBays['-1'].some(Boolean) || !laneOn && busBays['1'].some(Boolean)) {   // lane switched off: forget every bay state
      [-1, 1].forEach((dd) => busBays[dd].fill(null));
      heroBus.userData.st = 0;
      corridorBuses.forEach((eb) => { eb.userData.st = 0; eb.position.x = eb.userData.dir * X.busRide; });
    }
    if (laneOn) {
      heroBus.position.x = heroBus.userData.st ? heroBus.position.x : -X.busRide;
      stepLaneBus(heroBus, -1, laneStep, dt * speedMult, stopMode, instant);
      if (heroBus.position.z < -245) heroBus.position.z += LANE_PERIOD;
    } else if (morphFactor < 0.22) {
      heroBus.position.set(-X.busRide, 0.12, 48.5);
      heroBus.userData.st = 0;
    } else {
      heroBus.position.z -= lerp(3.0, 16.0, morphFactor) * dt * speedMult;
      if (heroBus.position.z < -248) heroBus.position.z = 58;
    }

    const laneVis = smoothstep(0.15, 0.7, laneFactor);
    const extraBusScale = Math.max(smoothstep(0.20, 0.58, morphFactor), laneVis, skyLife);
    corridorBuses.forEach((eb) => {
      eb.visible = extraBusScale > 0.04;
      if (eb.visible) {
        eb.scale.setScalar(extraBusScale);
        if (laneOn) {
          stepLaneBus(eb, eb.userData.dir, laneStep, dt * speedMult, stopMode, instant);
          if (eb.position.z > 64) eb.position.z -= LANE_PERIOD;
          if (eb.position.z < -245) eb.position.z += LANE_PERIOD;
        } else {
          eb.position.z += eb.userData.dir * eb.userData.speed * dt * speedMult;
          if (eb.position.z > 64) eb.position.z = -245;
          if (eb.position.z < -245) eb.position.z = 64;
        }
      } else if (!laneOn) {
        eb.position.z = eb.userData.z0;
      }
    });

    laneBikes.forEach((bk) => {
      bk.visible = laneVis > 0.04;
      if (bk.visible) {
        bk.scale.setScalar(laneVis);
        const ln = bk.userData.dir < 0 ? motoL : motoR;
        const bz = bk.position.z;
        const bkStep = laneStep * 1.12 * (inStopZone(bz) ? 0.6 : 1);      // a little quicker than the buses; 30 km/h through a stop zone
        bk.position.x = bk.userData.dir * (motoCentre(bz) + bk.userData.off);   // the inner 2.9 m of the motorbike lane, round each island
        bk.position.y = motoY(bz) + 0.14;                                  // and down into the underpass
        let bAdv = yieldZebra(bk.userData.dir, bz, bkStep);
        if (ln) {                                    // never run into the bike ahead in the same file (zones slow some riders down)
          for (let oi = 0; oi < ln.length; oi++) {
            const o = ln[oi];
            if (o === bk || !o.visible) continue;
            const ahead = (o.position.z - bz) * bk.userData.dir;
            if (ahead > 0) { const g = ahead - 2.6; if (g < bAdv) bAdv = g > 0 ? g : 0; }
          }
        }
        if (ln) crossAdvance(bk, bk.userData.dir, bAdv, ln, stopMode, instant); else bk.position.z += bk.userData.dir * bAdv;
        if (bk.position.z > 64) bk.position.z -= LANE_PERIOD;
        if (bk.position.z < -245) bk.position.z += LANE_PERIOD;
      } else if (!laneOn) {
        bk.position.z = bk.userData.z0;
      }
    });

    if (needRespace) respaceLanes();   // after this frame's visibility, so every queued vehicle is counted

    // the residential crossing (Fix D): people on the zebra, two cars that stop for them (2036) or speed past (2026)
    updateResCrossing(dt, speedMult);
    {
      elapsedGlobal += dt * speedMult;
      zebraBusyAt['-1'][0] = zebraBusyAt['-1'][1] = zebraBusyAt['1'][0] = zebraBusyAt['1'][1] = false;
      const zVis = smoothstep(0.5, 0.8, laneFactor);
      for (let zi = 0; zi < zebraPeds.length; zi++) {
        const p = zebraPeds[zi];
        const u = zebraU(p.off);
        p.obj.visible = zVis > 0.02;
        if (zebraBusyU(u) && zVis > 0.5) zebraBusyAt[p.side][p.i] = true;
        if (!p.obj.visible) continue;
        let k;                                    // 0 on the island, 1 on the kaki lima
        if (u < 5.5) k = u / 5.5; else if (u < 9) k = 1; else if (u < 14.5) k = 1 - (u - 9) / 5.5; else k = 0;
        const fwd = u < 5.5 || (u >= 9 && u < 14.5) ? (u < 5.5 ? 1 : -1) : 0;
        p.obj.scale.setScalar(Math.max(0.001, zVis));
        p.obj.position.set(p.side * lerp(X.islandOut + 0.3, X.stripOut + X.stopShift + 0.3, k), 0.24, p.z + 0.4 * p.side);
        if (fwd !== 0) p.obj.rotation.y = (fwd * p.side > 0) ? Math.PI / 2 : -Math.PI / 2;
      }
    }
    const platVis = smoothstep(0.7, 0.85, stationFactor);
    for (let pi = 0; pi < platPeds.length; pi++) {
      const p = platPeds[pi];
      p.obj.visible = platVis > 0.02;
      if (!p.obj.visible) continue;
      p.z += p.dir * 0.6 * dt * speedMult;
      if (p.z > -104) p.z = -150;
      if (p.z < -150) p.z = -104;
      p.obj.scale.setScalar(Math.max(0.001, platVis));
      p.obj.position.z = p.z;
      p.obj.rotation.y = p.dir > 0 ? 0 : Math.PI;
    }


    // ── story scenes ──
    // 2026 "pole and a puddle" -> 2036 shelter + live arrival board (stops stage)
    // (the first stop tells the story in the stops stage; every other island stop is simply there once the lane exists)
    const laneG = smoothstep(0.5, 0.9, laneFactor);
    const stopsStageOn = goalT[6] > 0.005 && goalT[6] < 0.995;
    const poleK0 = 1 - smoothstep(0.15, 0.5, stopsFactor);
    for (let pi = 0; pi < stopPoles.length; pi++) {
      const g = stopPoles[pi];
      const poleK = pi % STOPS.length === 0 ? poleK0 : poleK0 * (1 - laneG);
      g.visible = poleK > 0.02;
      if (g.visible) { g.scale.y = Math.max(0.001, poleK); puddleMat.opacity = 0.94 * poleK; g.position.x = (pi < STOPS.length ? -1 : 1) * (is36 ? X.islandIn + 0.32 : X.walkIn + 0.18); }   // on the very edge of the traffic
    }
    street.stopRails0.visible = is36 && stopsFactor > 0.04;
    street.stopRails0.scale.y = Math.max(0.001, smoothstep(0.35, 0.8, stopsFactor));
    const boardK0 = smoothstep(0.35, 0.8, stopsFactor);
    for (let bi = 0; bi < arrivalBoards.length; bi++) {
      const b = arrivalBoards[bi];
      const boardK = bi % STOPS.length === 0 ? boardK0 : Math.max(boardK0, laneG);
      b.visible = boardK > 0.02;
      if (b.visible) b.scale.y = Math.max(0.001, boardK);
    }
    // buses that pull in and wait (right stop: stops stage; left stop: jalan stage)
    for (let bi = 0; bi < stopBuses.length; bi++) {
      const sb = stopBuses[bi];
      const f = bi === 0 ? stopsFactor : jalanFactor;
      const k = bi === 0 && stopsStageOn ? 1 : smoothstep(0.5, 0.8, f);   // the stops stage always has its bus at the kerb: in 2026 it passes a hand's width from the people at the pole
      sb.obj.visible = k > 0.02;
      if (!sb.obj.visible) continue;
      sb.cyc = reducedMotion ? 10 : (sb.cyc + dt) % BUS_CYCLE;
      const c = sb.cyc;
      let travel;                                   // metres past the stop, positive = rolling on in the bus's direction
      if (c < 7) { const u = c / 7; travel = -55 * (1 - (1 - (1 - u) * (1 - u))); }
      else if (c < 13) travel = 0;
      else { const u = (c - 13) / 7; travel = 55 * u * u; }
      const spx = sb.obj.position.x, spz = sb.obj.position.z;
      sb.obj.position.z = sb.zStop + sb.dir * travel;
      sb.obj.position.x = lerp(sb.dir * X.busRide, sb.dir * X.bayC, smooth01(clamp(1 - Math.abs(travel) / BAY_APPROACH, 0, 1)));   // curves into the bay
      if (!reducedMotion) headFromMove(sb.obj, spx, spz);
      sb.obj.scale.setScalar(k);
      sb.dwell = c >= 7 && c < 13 ? (c - 7) / 6 : (c >= 13 ? 1 : 0);
      // keep the lane clear of anything the bus would drive through
      for (let ci = 0; ci < jamCars.length; ci++) {
        const car = jamCars[ci];
        if (car.visible && Math.abs(car.position.x - sb.x) < 2.8 && Math.abs(car.position.z - sb.obj.position.z) < 9.5) car.visible = false;
      }
      for (let ci = 0; ci < cyclists.length; ci++) {
        const cy = cyclists[ci];
        if (cy.visible && Math.abs(cy.position.x - sb.x) < 2.2 && Math.abs(cy.position.z - sb.obj.position.z) < 9.5) cy.visible = false;
      }
    }
    const waitK = smoothstep(0.6, 0.8, stopsFactor);
    const jalanK = smoothstep(0.55, 0.8, jalanFactor);
    const stairK = 1 - smoothstep(0.35, 0.55, bridgeFactor);
    const deckK = smoothstep(0.6, 0.8, bridgeFactor);
    const jb0 = jejantasBridges[0];
    for (let pi = 0; pi < storyPeds.length; pi++) {
      const p = storyPeds[pi];
      const o = p.obj;
      if (p.kind === 'edge') {
        o.visible = poleK0 > 0.02 && (!is36 || stopsStageOn);
        if (o.visible) { o.scale.setScalar(Math.max(0.001, poleK0)); o.position.set(is36 ? X.islandIn + 0.2 + p.dx : X.walkIn + p.dx, 0.26, p.z); }
      } else if (p.kind === 'wait') {
        o.visible = waitK > 0.02;
        if (o.visible) { o.scale.setScalar(Math.max(0.001, waitK)); o.position.set(p.x, 0.26, p.z); }
      } else if (p.kind === 'board') {
        o.visible = jalanK > 0.02;
        if (!o.visible) continue;
        const sb = stopBuses[1];
        const d = sb ? clamp(((sb.dwell || 0) - p.lag) / 0.6, 0, 1) : 0;
        o.position.set(lerp(p.x, X.bayC + 0.5, smoothstep(0.1, 1, d)), 0.27, p.z);
        o.scale.setScalar(Math.max(0.001, jalanK * (1 - smoothstep(0.82, 1, d))));
      } else if (jb0) {
        const sx = jb0.scale.x, sy = jb0.scale.y;
        if (p.kind === 'climb') {
          o.visible = stairK > 0.02 && jb0.visible;
          if (!o.visible) continue;
          const u = reducedMotion ? 0.45 : ((elapsed * 0.05) % 1);      // up the right-hand stair, shopping in hand
          const ym = 0.45 + u * 5.55, zm = -6.2 + u * 4.05;
          o.position.set(jb0.position.x + 15 * sx, ym * sy, jb0.position.z + zm * sx);
          o.rotation.y = 0;
          o.scale.setScalar(Math.max(0.001, stairK));
        } else {
          o.visible = deckK > 0.02 && jb0.visible;
          if (!o.visible) continue;
          const u = reducedMotion ? p.ph : ((p.ph + elapsed * 0.035) % 1);
          const tri = u < 0.5 ? u * 2 : 2 - u * 2;
          const fwd = u < 0.5 ? 1 : -1;
          o.position.set(jb0.position.x + (-11 + tri * 22) * 1, 6.33 * sy, jb0.position.z + p.z);
          o.rotation.y = fwd * p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          o.scale.setScalar(Math.max(0.001, deckK));
        }
      }
    }
    // 'what if no flyovers': the street that grows where the deck was, with people, stalls and cyclists
    const promK = smoothstep(0.35, 0.95, neverBuiltFactor);
    promenade.visible = promK > 0.02;
    if (promenade.visible) promenade.scale.y = Math.max(0.001, promK);
    for (let pi = 0; pi < promPeds.length; pi++) {
      const p = promPeds[pi];
      const o = p.obj;
      o.visible = promK > 0.45;
      if (!o.visible) continue;
      const sp = p.kind === 'ride' ? 3.2 : 0.8;
      const u = reducedMotion ? p.ph : ((p.ph + elapsed * sp / 260) % 1);
      const tri = u < 0.5 ? u * 2 : 2 - u * 2;
      const z = -24 - tri * 130;
      const fwdSouth = u < 0.5;                       // heading towards -z while tri rises
      o.position.set(p.x, 0.1, z);
      o.rotation.y = fwdSouth ? Math.PI : 0;
      o.scale.setScalar(Math.max(0.001, promK) * (p.base || 1));
    }
    for (let ji = 0; ji < jalanCyclists.length; ji++) {
      const c = jalanCyclists[ji];
      const o = c.obj;
      o.visible = jalanK > 0.02;
      if (!o.visible) continue;
      o.position.z += c.dir * c.speed * dt * speedMult;
      if (o.position.z > -100) o.position.z -= 50;
      if (o.position.z < -150) o.position.z += 50;
      o.scale.setScalar(Math.max(0.001, jalanK) * o.userData.base);
    }

    // the residential street (2036): protected-lane cyclists, two slow motorbikes, walkers; the street trees grow with the street
    const resK = smoothstep(0.5, 0.9, laneFactor);
    for (let ri = 0; ri < resCyclists.length; ri++) {
      const c = resCyclists[ri], o = c.obj;
      o.visible = resK > 0.02;
      if (!o.visible) continue;
      o.position.z += c.dir * c.speed * dt * speedMult;
      if (o.position.z < 2) o.position.z += 100;
      if (o.position.z > 102) o.position.z -= 100;
      o.scale.setScalar(Math.max(0.001, resK));
    }
    for (let ri = 0; ri < resMotos.length; ri++) {
      const c = resMotos[ri], o = c.obj;
      o.visible = resK > 0.02;
      if (!o.visible) continue;
      o.position.z += c.dir * c.speed * dt * speedMult;
      if (o.position.z < 2) o.position.z += 100;
      if (o.position.z > 102) o.position.z -= 100;
      o.scale.setScalar(Math.max(0.001, resK));
    }
    for (let ri = 0; ri < resPeds.length; ri++) {
      const p = resPeds[ri], o = p.obj;
      o.visible = resK > 0.02;
      if (!o.visible) continue;
      p.z += p.dir * 1.0 * dt * speedMult;
      if (p.z < 2) p.z += 100;
      if (p.z > 102) p.z -= 100;
      o.scale.setScalar(Math.max(0.001, resK));
      o.position.set(p.x, 0.24, p.z);
      o.rotation.y = p.dir > 0 ? 0 : Math.PI;
    }
    const laneTreeGrowth = smoothstep(0.45, 0.85, laneFactor);
    for (let ti = 0; ti < laneTrees.length; ti++) {
      const tr = laneTrees[ti];
      tr.visible = laneTreeGrowth > 0.02;
      if (tr.visible) tr.scale.setScalar(Math.max(0.001, laneTreeGrowth));
    }

    for (let bi = 0; bi < jejantasBridges.length; bi++) {   // a footbridge farther than 140 m is a speck: skip its ~9 draws
      const jb = jejantasBridges[bi];
      const bdz = jb.position.z - camera.position.z, bdx = jb.position.x - camera.position.x;
      jb.visible = bdx * bdx + bdz * bdz < 140 * 140;
    }
    const railLift = Math.max(smoothstep(0.20, 0.64, morphFactor), underFactor > 0.001 || goalT[10] > 0.003 ? 1 : 0);   // the viaduct is up whenever the under-the-line stage is on
    railGroup.visible = railLift > 0.02;
    if (railGroup.visible) {
      railGroup.position.y = lerp(-16, 0, railLift);
      train.position.z -= 22 * dt * speedMult;
      if (train.position.z + trainCoaches[trainCoaches.length - 1].userData.zOff + 6 < -236) {
        train.position.z = 292;   // re-enter from the Shah Alam portal (hidden inside it), so the train never pops in mid-air
      }
      trainCoaches.forEach((coach) => {
        const wz = train.position.z + coach.userData.zOff;
        const runFar = clamp((-196 - wz) / 40, 0, 1);    // dives into the KL portal
        const runNear = clamp((wz - 250) / 40, 0, 1);    // rises out of the Shah Alam portal
        coach.position.y = -(runFar + runNear) * 8.4;
        coach.rotation.x = runFar > 0 && runFar < 1 ? -0.207 : runNear > 0 && runNear < 1 ? 0.207 : 0;
        coach.visible = wz > -233 && wz < 289;
      });
    }

    if (introState === 'departing') {
      introT = Math.min(1, introT + dt / (reducedMotion ? 0.4 : 2.2));
      if (introT >= 1) introState = 'active';
    }

    // Portrait/mobile FOV pullback override (build-threejs-scroll-worlds skill)
    const portraitBoost = camera.aspect < 0.85 ? clamp((0.85 - camera.aspect) * 26, 0, 10) : 0;
    const pathFov = cameraPose(s, tmpPos, tmpLook) + portraitBoost;
    if (Math.abs(camera.fov - pathFov) > 0.02) { camera.fov = pathFov; camera.updateProjectionMatrix(); }
    simBlend = lerp(simBlend, simOn ? 1 : 0, reducedMotion ? 1 : 1 - Math.exp(-4.0 * wallDt));
    if (simBlend > 0.002) {
      tmpPos.lerp(simPos, simBlend);
      tmpLook.lerp(simLook, simBlend);
    }
    // goal stages: a calm glide from the path into each goal's own shot and back out
    const goalRate = reducedMotion ? 1 : 1 - Math.exp(-2.2 * wallDt);
    for (let gi = 0; gi < GOAL_KEYS.length; gi++) {
      const want = !lockedIntro && !simOn && !tour.on && goalT[gi] > 0.04 && goalT[gi] < 0.96 ? 1 : 0;
      goalBlend[gi] = lerp(goalBlend[gi], want, goalRate);
      if (goalBlend[gi] > 0.002) {
        tmpGoalPos.copy(GOAL_POS[gi]);
        tmpGoalLook.copy(GOAL_LOOK[gi]);
        if (gi === 12) connectPose(goalT[12], tmpGoalPos, tmpGoalLook);   // door to door: pre-defined poses blended by t
        if (gi === 13) transitPose(goalT[13], tmpGoalPos, tmpGoalLook);   // dream transit: the same idea
        if (camera.aspect < 0.85) {   // portrait: pull back a quarter along the view and lift so it frames
          tmpGoalDir.subVectors(tmpGoalLook, tmpGoalPos);
          tmpGoalPos.addScaledVector(tmpGoalDir, -GOAL_PULL[gi]);
          tmpGoalPos.y += 4;
        }
        if (gi === 1) {   // Fix B: the camera stands high to the north-east of the grand station and looks down on it and its plaza; the LRT viaduct and canopy stay at the edge, behind the subject (and the frame holds far fewer props than a low view along the street). A slow descent as t grows
          const dz = smoothstep(0, 1, goalT[1]);
          tmpGoalPos.x -= 8 * dz; tmpGoalPos.y -= 12 * dz; tmpGoalPos.z += 10 * dz;
        }
        if (gi === 6) {   // the stops camera ends on the residential street behind the homes (late in the stage): same subject first, then a calm pan
          // a long scroll window, then a slow drone-like follow, so the pan never snaps to the scroll
          stopsPan = lerp(stopsPan, smoothstep(0.62, 0.94, goalT[6]), reducedMotion ? 1 : 1 - Math.exp(-0.9 * wallDt));
          const pan = smoothstep(0, 1, stopsPan);
          tmpGoalPos.lerp(RES_END_POS, pan);
          tmpGoalLook.lerp(RES_END_LOOK, pan);
        }
        if (gi === 9) {   // the what-if camera drifts from the spaghetti to the promenade where the deck stood
          tmpGoalPos.lerp(SKY_END_POS, neverBuiltFactor);
          tmpGoalLook.lerp(SKY_END_LOOK, neverBuiltFactor);
        }
        const k = smoothstep(0, 1, goalBlend[gi]);
        tmpPos.lerp(tmpGoalPos, k);
        tmpLook.lerp(tmpGoalLook, k);
      }
    }

    // the Showcase tour: glide to the site's orbit (centre, radius and height together), then orbit it; leaving glides back to the scroll pose
    tour.blend = lerp(tour.blend, tour.on && !lockedIntro ? 1 : 0, reducedMotion ? 1 : 1 - Math.exp(-2.2 * wallDt));
    if (tour.blend > 0.002 || tour.on) {
      const site = TOUR_SITES[tour.i], ph = camera.aspect < 0.85;
      const rate = reducedMotion ? 1 : 1 - Math.exp(-1.7 * wallDt);
      tour.cx = lerp(tour.cx, site.at[0], rate); tour.cy = lerp(tour.cy, site.at[1], rate); tour.cz = lerp(tour.cz, site.at[2], rate);
      tour.r = lerp(tour.r, ph ? site.rP : site.r, rate); tour.h = lerp(tour.h, ph ? site.hP : site.h, rate);
      if (tour.settle > 0) {
        tour.settle = Math.max(0, tour.settle - wallDt);
        tour.ang = lerp(tour.ang, tour.angTarget, rate);
        if (tour.settle === 0) tour.ang = tour.angTarget;
      } else if (!reducedMotion && tour.on) {
        tour.ang += (TAU / TOUR_PERIOD) * wallDt;
      }
      tour.phase = reducedMotion ? 0 : (tour.ang - tour.angStart) / TAU;
      if (tour.on && site.net) goalT[12] = reducedMotion ? 0.7 : 0.04 + 0.93 * (tour.phase - Math.floor(tour.phase));
      tmpTourPos.set(tour.cx + Math.sin(tour.ang) * tour.r, tour.h, tour.cz + Math.cos(tour.ang) * tour.r);
      tmpTourLook.set(tour.cx, tour.cy, tour.cz);
      const tk = smoothstep(0, 1, tour.blend);
      tmpPos.lerp(tmpTourPos, tk);
      tmpLook.lerp(tmpTourLook, tk);
    }

    if (introState === 'waiting') {
      camera.position.copy(introCamPos);
      camera.lookAt(introCamLook);
    } else if (introState === 'departing') {
      if (introT < 0.28) {
        const zt = smoothstep(0, 0.28, introT);
        tmpIntroPos.copy(introCamPos).lerp(introZoomPos, zt);
        camera.position.copy(tmpIntroPos);
        camera.lookAt(introCamLook);
      } else {
        const pt = smoothstep(0.28, 1.0, introT);
        tmpIntroPos.copy(introZoomPos).lerp(tmpPos, pt);
        tmpIntroLook.copy(introCamLook).lerp(tmpLook, pt);
        camera.position.copy(tmpIntroPos);
        camera.lookAt(tmpIntroLook);
      }
    } else {
      camera.position.copy(tmpPos);
      camera.lookAt(tmpLook);
    }

    tmpColor.copy(uglySkyTop).lerp(GOLDEN_PALETTE.skyTop, prettyFactor);
    skyUniforms.uTop.value.lerp(tmpColor, 0.08);
    tmpColor.copy(uglySkyMid).lerp(GOLDEN_PALETTE.skyMid, prettyFactor);
    skyUniforms.uMid.value.lerp(tmpColor, 0.08);
    tmpColor.copy(uglyFogCol).lerp(GOLDEN_PALETTE.fog, prettyFactor);
    if (eveningFactor > 0.001) tmpColor.lerp(EVE_FOG, eveningFactor * 0.65);
    skyUniforms.uEve.value = eveningFactor;
    skyUniforms.uHorizon.value.lerp(tmpColor, 0.08);
    scene.background.lerp(tmpColor, 0.08);
    scene.fog.color.lerp(tmpColor, 0.08);
    scene.fog.density = lerp(scene.fog.density, lerp(0.0038, 0.0011, prettyFactor), 0.08);

    // Sun breaks through 2026 exhaust haze into radiant 2036 golden hour
    const sunAppear = smoothstep(0.16, 0.86, prettyFactor);
    skyUniforms.uSunGlow.value = lerp(skyUniforms.uSunGlow.value, sunAppear, 0.08);
    skyUniforms.uPhoto.value = lerp(skyUniforms.uPhoto.value, skyPhotoReady ? smoothstep(0.15, 0.60, prettyFactor) : 0, 0.08);
    sunHaloMat.opacity = lerp(sunHaloMat.opacity, sunAppear * 0.85 * (1 - 0.92 * skyUniforms.uPhoto.value), 0.08);
    sunHaloSprite.visible = sunHaloMat.opacity > 0.01;
    if (sunHaloSprite.visible) {
      const pulse = reducedMotion ? 1 : 1 + Math.sin(elapsed * 0.9) * 0.04;
      sunHaloSprite.scale.set(300 * pulse, 300 * pulse, 1);
    }
    sunLight.intensity = lerp(sunLight.intensity, lerp(0.92, GOLDEN_PALETTE.sunInt, prettyFactor) * (1 - 0.3 * eveningFactor), 0.08);
    hemiLight.intensity = lerp(hemiLight.intensity, lerp(0.68, GOLDEN_PALETTE.hemiInt, prettyFactor) * (1 - 0.12 * eveningFactor) * (1 - 0.3 * (spagStage ? 1 - neverBuiltFactor : 0)), 0.08);
    sunLight.color.copy(GOLDEN_PALETTE.sun).lerp(EVE_SUN, eveningFactor);
    hemiLight.color.copy(GOLDEN_PALETTE.hemiSky).lerp(EVE_HEMI, eveningFactor);
    if (post && post.setMood) post.setMood(prettyFactor);

    const sunZ = Math.round((camera.position.z - 45) / 6) * 6;
    sunLight.target.position.set(0, 0, sunZ);
    sunOffsetNow.copy(SUN_OFFSET).lerp(SUN_OFFSET_EVE, eveningFactor);
    sunLight.position.copy(sunLight.target.position).add(sunOffsetNow);
    if (eveningFactor > 0.001 && eveningFactor < 0.999) sunLight.shadow.needsUpdate = true;

    // Skip shadow-map update when camera is barely moving (saves ~4 ms/frame at idle)
    const camMoved = Math.abs(camera.position.z - _lastCamZ) > 0.4;
    if (camMoved) { sunLight.shadow.needsUpdate = true; _lastCamZ = camera.position.z; }

    if (debugCam) {
      scene.fog.density = 0.0003; // clear air so overhead frames show the whole layout
      camera.position.set(debugCam[0], debugCam[1], debugCam[2]);
      camera.lookAt(debugCam[3], debugCam[4], debugCam[5]);
      if (debugCam[6]) { camera.fov = debugCam[6]; camera.updateProjectionMatrix(); }
    }

    // the Showcase tour hides the stage details that sit far outside this site's orbit, and gives them back when it moves on or ends
    // (groups the stage code manages set `visible` themselves every frame; the others only get back what the tour took)
    {
      const cull = tour.on && TOUR_SITES[tour.i].r < 130;
      const reach = tour.r + 60;
      for (let ti = 0; ti < tourFar.length; ti++) {
        const f = tourFar[ti];
        const far = cull && Math.hypot(tour.cx - f.x, tour.cz - f.z) - f.r > reach;
        if (far && f.o.visible) { f.o.visible = false; f.hid = true; }
        else if (!far && f.hid) { if (!f.m) f.o.visible = true; f.hid = false; }
      }
    }
    const frameMs = wallDt * 1000;
    if (skipRender) return;
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    camProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    camFrustum.setFromProjectionMatrix(camProj);
    for (let si = 0; si < instSets.length; si++) instSets[si].sync(camFrustum, camera.position);
    if (perfBox) { renderer.info.reset(); perfFrame(); }
    if (!(post && post.render(frameMs))) {
      if (post && renderer.toneMapping === THREE.NoToneMapping) {
        // post-processing gave up (slow machine): hand the filmic curve back to the renderer
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); });
      }
      renderer.render(scene, camera);
    }
  }

  // ?perf=1: dev-only readout (fps over 1 s, draw calls per frame incl. shadow + post passes, triangles, geometries, textures)
  let skipRender = false;
  let perfFrame = null;
  let perfBox = null;
  if (new URLSearchParams(window.location.search).get('perf') === '1') {
    renderer.info.autoReset = false;
    perfBox = document.createElement('pre');
    perfBox.id = 'perf-box';
    perfBox.style.cssText = 'position:fixed;right:8px;bottom:8px;z-index:99999;margin:0;padding:6px 8px;font:11px/1.35 monospace;color:#0f0;background:rgba(0,0,0,.72);pointer-events:none;border-radius:4px';
    document.body.appendChild(perfBox);
    let pf = 0, pt = performance.now();
    window.__perf = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures });
    setInterval(() => {
      const now = performance.now();
      const fps = pf * 1000 / (now - pt);
      pf = 0; pt = now;
      const i = renderer.info;
      perfBox.textContent = `fps ${fps.toFixed(0)}\ncalls ${i.render.calls}\ntris ${i.render.triangles}\ngeos ${i.memory.geometries}\ntex ${i.memory.textures}`;
    }, 1000);
    const _origRender = renderer.render.bind(renderer);
    renderer.render = (...a) => { _origRender(...a); };
    window.addEventListener('__frame', () => { pf++; });
    perfFrame = () => { pf++; };
  }

  // ── True RAF pause when off-screen, hidden, or context lost (optimize-web-animations) ──
  let _inView = true;
  let _tabHidden = document.hidden;
  let _contextLost = false;
  let _rafId = 0;

  const _tick = (now) => {
    _rafId = 0;
    if (!_inView || _tabHidden || _contextLost) return;
    animate(now);
    _rafId = requestAnimationFrame(_tick);
  };

  const _syncLoop = () => {
    const shouldRun = _inView && !_tabHidden && !_contextLost;
    canvas.dataset.animationActive = String(shouldRun);
    if (shouldRun && !_rafId) {
      lastTime = performance.now();
      _rafId = requestAnimationFrame(_tick);
    } else if (!shouldRun && _rafId) {
      cancelAnimationFrame(_rafId);
      _rafId = 0;
    }
  };

  if ('IntersectionObserver' in window) {
    const _visIO = new IntersectionObserver((entries) => {
      _inView = entries[0].isIntersecting;
      _syncLoop();
    }, { threshold: 0 });
    _visIO.observe(canvas);
  }

  document.addEventListener('visibilitychange', () => {
    _tabHidden = document.hidden;
    _syncLoop();
  });

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    _contextLost = true;
    _syncLoop();
  });

  canvas.addEventListener('webglcontextrestored', () => {
    _contextLost = false;
    _syncLoop();
  });

  _syncLoop();
  return api;
}
