import * as THREE from "three";
import * as CANNON from "cannon-es";

const canvas = document.querySelector("#game");
const cashEl = document.querySelector("#cash");
const wantedEl = document.querySelector("#wanted");
const vehicleEl = document.querySelector("#vehicle");
const speedEl = document.querySelector("#speed");
const ammoEl = document.querySelector("#ammo");
const clockEl = document.querySelector("#clock");
const weatherEl = document.querySelector("#weather");
const missionEl = document.querySelector("#mission");
const systemEl = document.querySelector("#system");
const storyBriefingEl = document.querySelector("#story-briefing");
const briefingSpeakerEl = document.querySelector("#briefing-speaker");
const briefingPhaseEl = document.querySelector("#briefing-phase");
const briefingTitleEl = document.querySelector("#briefing-title");
const briefingBodyEl = document.querySelector("#briefing-body");
const wantedStarsEl = document.querySelector("#wanted-stars");
const healthValueEl = document.querySelector("#health-value");
const nitroValueEl = document.querySelector("#nitro-value");
const fuelValueEl = document.querySelector("#fuel-value");
const healthFillEl = document.querySelector("#health-fill");
const nitroFillEl = document.querySelector("#nitro-fill");
const fuelFillEl = document.querySelector("#fuel-fill");
const wantedVignetteEl = document.querySelector("#wanted-vignette");
const radarCanvas = document.querySelector("#radar");
const radarContext = radarCanvas.getContext("2d");
const hydrantEffectCanvas = document.querySelector("#hydrant-effect") ?? document.createElement("canvas");
hydrantEffectCanvas.id = "hydrant-effect";
hydrantEffectCanvas.setAttribute("aria-hidden", "true");
Object.assign(hydrantEffectCanvas.style, {
  position: "fixed",
  inset: "0",
  width: "100vw",
  height: "100vh",
  pointerEvents: "none",
  zIndex: "1",
});
if (!hydrantEffectCanvas.parentElement) {
  document.body.insertBefore(hydrantEffectCanvas, canvas.nextSibling);
}
const hydrantEffectContext = hydrantEffectCanvas.getContext("2d");
const hydrantEffectPlumeEl = document.querySelector("#hydrant-effect-plume") ?? document.createElement("div");
hydrantEffectPlumeEl.id = "hydrant-effect-plume";
hydrantEffectPlumeEl.setAttribute("aria-hidden", "true");
Object.assign(hydrantEffectPlumeEl.style, {
  position: "fixed",
  left: "0",
  top: "0",
  width: "120px",
  height: "420px",
  display: "none",
  pointerEvents: "none",
  transform: "translate(-50%, 0)",
  transformOrigin: "50% 100%",
  borderRadius: "48% 48% 34% 34%",
  backgroundColor: "rgba(195, 250, 255, 0.48)",
  filter: "drop-shadow(0 0 18px rgba(172, 248, 255, 0.72))",
  mixBlendMode: "normal",
  zIndex: "6",
});
if (!hydrantEffectPlumeEl.parentElement) {
  document.body.insertBefore(hydrantEffectPlumeEl, canvas.nextSibling);
}

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: "high-performance",
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8db7c9);
scene.fog = new THREE.Fog(0x8db7c9, 100, 390);

const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
camera.position.set(0, 9, -14);

const hydrantScreenOverlayScene = new THREE.Scene();
const hydrantScreenOverlayCamera = new THREE.OrthographicCamera(0, 1, 0, 1, -10, 10);
const hydrantScreenOverlayGroup = new THREE.Group();
hydrantScreenOverlayGroup.visible = false;
const hydrantScreenOverlayPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({
    map: createHydrantOverlayTexture(),
    transparent: true,
    opacity: 0.9,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  }),
);
hydrantScreenOverlayPlane.frustumCulled = false;
hydrantScreenOverlayGroup.add(hydrantScreenOverlayPlane);
hydrantScreenOverlayScene.add(hydrantScreenOverlayGroup);

const hemi = new THREE.HemisphereLight(0xbde3ff, 0x53664a, 1.9);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffffff, 3.0);
sun.position.set(-80, 130, 55);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 300;
sun.shadow.camera.left = -160;
sun.shadow.camera.right = 160;
sun.shadow.camera.top = 160;
sun.shadow.camera.bottom = -160;
scene.add(sun);

const world = new CANNON.World({
  gravity: new CANNON.Vec3(0, -9.82, 0),
});
world.broadphase = new CANNON.SAPBroadphase(world);
world.allowSleep = true;

const groundMaterial = new CANNON.Material("ground");
const vehicleMaterial = new CANNON.Material("vehicle");
const streetMaterial = new CANNON.Material("street");
world.addContactMaterial(
  new CANNON.ContactMaterial(vehicleMaterial, groundMaterial, {
    friction: 0.42,
    restitution: 0.02,
  }),
);
world.addContactMaterial(
  new CANNON.ContactMaterial(vehicleMaterial, streetMaterial, {
    friction: 0.55,
    restitution: 0.01,
  }),
);

const uiState = {
  cash: 250,
  wanted: 0,
  vehicle: "Car",
  mission: "No active mission",
  speedMph: 0,
  health: 100,
  nitro: 100,
  fuel: 86,
};

const weaponState = {
  ammo: 18,
  maxAmmo: 36,
};

const keys = new Set();
const pedestrians = [];
const policeUnits = [];
const roadblocks = [];
const roadblockCruisers = [];
const roadblockOfficers = [];
const roadblockFloodlights = [];
const urbanPropClusters = [];
const trafficVehicles = [];
const trafficSignals = [];
const parkedVehicles = [];
const crosswalkPedestrians = [];
const railCrossingGates = [];
const constructionCrew = [];
const hydrants = [];
let hydrantShowcaseSpray = null;
const buildingFacades = [];
const storefrontScenes = [];
const billboards = [];
const nightlifeVenues = [];
const pickups = [];
const tracers = [];
const shellCasings = [];
const dynamicVisuals = [];
const blockers = [];
const animatedProps = [];
const impactBursts = [];
const collisionDebris = [];
const spikeStripSparks = [];
const bulletImpactMarks = [];
const hydrantBurstVisuals = [];
const lightningBolts = [];
const rangeTargets = [];
const exhaustPuffs = [];
const heliDownwashPuffs = [];
const planeWakePuffs = [];
const tireSmokePuffs = [];
const tireSprayPuffs = [];
const vehicleSmoke = [];
const skidMarks = [];
const puddles = [];
const wetRoadReflections = [];
const stats = {
  buildings: 0,
  streetProps: 0,
  traffic: 0,
  trafficVariantDetails: 0,
  trafficTaxiDetails: 0,
  trafficBusDetails: 0,
  trafficMotorcycleDetails: 0,
  trafficAmbulanceDetails: 0,
  trafficFireTruckDetails: 0,
  landmarks: 0,
  pickups: 0,
  trafficSignals: 0,
  parkedVehicles: 0,
  storefronts: 0,
  signageDetails: 0,
  billboardDetails: 0,
  nightlifeDetails: 0,
  storeInteriorDetails: 0,
  storeCheckoutDetails: 0,
  sidewalkCafeDetails: 0,
  roadDetails: 0,
  laneMarkingDetails: 0,
  roadReflectorDetails: 0,
  intersectionDetails: 0,
  crossingSignalDetails: 0,
  crossingCountdownDetails: 0,
  skidMarks: 0,
  rainSplashDetails: 0,
  wetRoadDetails: 0,
  roofDetails: 0,
  urbanProps: 0,
  hydrantDetails: 0,
  hydrantSprayDetails: 0,
  hydrantSprayActivations: 0,
  streetClutterDetails: 0,
  streetVendorDetails: 0,
  windLitterDetails: 0,
  busRouteMapDetails: 0,
  busStopDetails: 0,
  busBoardingDetails: 0,
  bikeRackDetails: 0,
  hospitalDetails: 0,
  fireStationDetails: 0,
  policePrecinctDetails: 0,
  civicPlazaDetails: 0,
  suburbDetails: 0,
  industrialDetails: 0,
  constructionDetails: 0,
  constructionWorkerDetails: 0,
  weaponModels: 0,
  weaponEffectDetails: 0,
  missionMarkerDetails: 0,
  raceCourseDetails: 0,
  bulletImpactDetails: 0,
  vehicleDetails: 0,
  vehicleDamageExtraDetails: 0,
  vehicleAirbagDetails: 0,
  vehicleFluidLeakDetails: 0,
  vehicleCrashDebrisDetails: 0,
  vehicleCrashWarningDetails: 0,
  vehicleEngineFireDetails: 0,
  vehicleDoorDetails: 0,
  vehicleSignalDetails: 0,
  vehicleInteriorDetails: 0,
  vehicleDashboardDetails: 0,
  wheelTrimDetails: 0,
  licensePlateDetails: 0,
  windshieldWiperDetails: 0,
  collisionDebrisDetails: 0,
  spikeStripDetails: 0,
  spikeStripHits: 0,
  exhaustDetails: 0,
  heliDownwashDetails: 0,
  heliSearchlightDetails: 0,
  heliNavLightDetails: 0,
  policeHeliLightDetails: 0,
  planeWakeDetails: 0,
  planeNavLightDetails: 0,
  tireSmokeDetails: 0,
  aircraftDetails: 0,
  airportDetails: 0,
  airportLightingDetails: 0,
  runwayMarkingDetails: 0,
  pedestrianDetails: 0,
  pedestrianAccessoryDetails: 0,
  pedestrianPanicDetails: 0,
  crosswalkBehaviorDetails: 0,
  transitQueueDetails: 0,
  umbrellaDetails: 0,
  waterfrontDetails: 0,
  marinaMooringDetails: 0,
  facadeDetails: 0,
  facadeFixtureDetails: 0,
  lightPools: 0,
  puddles: 0,
  nightSkyDetails: 0,
  lightningDetails: 0,
  shorelineFoamDetails: 0,
  serviceStationDetails: 0,
  serviceCarCareDetails: 0,
  servicePriceDetails: 0,
  serviceStoreDetails: 0,
  boatNavLightDetails: 0,
  streetSignDetails: 0,
  regulatorySignDetails: 0,
  roadDamageDetails: 0,
  parkingMeterDetails: 0,
  parkingMeterStatusDetails: 0,
  parkingTicketDetails: 0,
  roadblockDetails: 0,
  terrainDetails: 0,
  mountainDetails: 0,
  trailMarkerDetails: 0,
  headlightDetails: 0,
  policeDetails: 0,
  policeLiveryDetails: 0,
  policeReflectionDetails: 0,
  policeContactDetails: 0,
  policeSpotlightDetails: 0,
  waterRippleDetails: 0,
  boatWakeDetails: 0,
  roadblockSignDetails: 0,
  roadblockCruiserDetails: 0,
  roadblockOfficerDetails: 0,
  roadblockFloodlightDetails: 0,
  beachDetails: 0,
  railDetails: 0,
  railGateDetails: 0,
  bankDetails: 0,
  motelDetails: 0,
  parkDetails: 0,
  drainDetails: 0,
  impoundDetails: 0,
  rangeDetails: 0,
};

let carSpeed = 0;
let carHeading = 0;
let footHeading = 0;
let footSpeed = 0;
let wantedDecay = 0;
let lastCrimeAt = -10;
let playerMode = "car";
let activeAircraft = null;
let timeSeconds = 0;
let worldClockMinutes = 18 * 60;
let weatherState = "Clear";
let cameraTrauma = 0;
let cameraOverride = null;
let lightningFlash = 0;
let trafficSignalCycleOverride = null;
let trafficSignalCycleOverrideUntil = 0;
let wheelShowcaseTimer = 0;
let wheelShowcaseSteer = 0;
let skidTimer = 0;
let tireDamageTimer = 0;
let roadblockSpikeCooldown = 0;
let shotsFired = 0;
let rangeTargetHits = 0;
let weaponRecoil = 0;
const RANGE_AMMO_PRICE = 90;
const RANGE_AMMO_PACK = 18;
const RANGE_AMMO_RADIUS = 18.5;
const RANGE_AMMO_COUNTER_POSITION = new THREE.Vector3(40.4, 0.4, -126.95);
const SERVICE_FUEL_PRICE = 65;
const SERVICE_FUEL_RADIUS = 14;
const SERVICE_FUEL_POSITION = new THREE.Vector3(105.0, 0.4, 65.5);
let carThrottleInput = 0;
let carTurnInput = 0;
let carBrakeInput = false;
let carVisualRoll = 0;
let carVisualPitch = 0;
let lastRadarRoadLines = 0;
let licensePlateCounter = 0;

const rng = mulberry32(822196);
const tmpVec3 = new THREE.Vector3();
const tmpTarget = new THREE.Vector3();
const tmpForward = new THREE.Vector3();
const tmpCameraRight = new THREE.Vector3();
const tmpCameraUp = new THREE.Vector3();
const tmpCannonQuat = new CANNON.Quaternion();

const hydrantOverlayState = {
  visible: false,
  startedAt: 0,
  activeUntil: -1,
  position: new THREE.Vector3(),
  lastScreen: null,
  visiblePixels: 0,
  droplets: Array.from({ length: 28 }, (_, index) => ({
    angle: (Math.PI * 2 * index) / 28,
    radius: 0.42 + (index % 5) * 0.13,
    phase: index * 0.73,
    size: 2.2 + (index % 4) * 0.55,
  })),
};

const palette = {
  grass: 0x6f9654,
  dryGrass: 0xa8a15b,
  asphalt: 0x1d2527,
  roadLine: 0xe7d37a,
  roadWear: 0x30383b,
  sidewalk: 0x9da49c,
  water: 0x1f78a5,
  hill: 0x687a4a,
  mountain: 0x8d8170,
  rock: 0x676b62,
  brick: 0xa95845,
  clay: 0xc48658,
  glass: 0x6ca6b8,
  concrete: 0xb4b1a4,
  teal: 0x4f9b92,
  gold: 0xd6a13d,
  car: 0xd84035,
  police: 0x1e355f,
  pedestrian: 0x2b3133,
  downed: 0x771d24,
  palm: 0x3d6c3f,
  neonCyan: 0x5ee6e6,
  neonPink: 0xf05e9b,
  windowLit: 0xffd88a,
  windowDark: 0x253642,
  bridge: 0x8e9a9d,
  health: 0x67cc7a,
  nitro: 0x4fc3e6,
  redSignal: 0xff3434,
  yellowSignal: 0xffcf4f,
  greenSignal: 0x57df72,
};

const materials = {
  grass: new THREE.MeshStandardMaterial({ color: palette.grass, roughness: 0.95 }),
  asphalt: new THREE.MeshStandardMaterial({ color: palette.asphalt, roughness: 0.9 }),
  sidewalk: new THREE.MeshStandardMaterial({ color: palette.sidewalk, roughness: 0.86 }),
  roadLine: new THREE.MeshStandardMaterial({ color: palette.roadLine, roughness: 0.6 }),
  water: new THREE.MeshStandardMaterial({
    color: palette.water,
    emissive: 0x052033,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.12,
  }),
  checkpoint: new THREE.MeshStandardMaterial({
    color: palette.gold,
    emissive: 0x6d4500,
    roughness: 0.35,
  }),
  checkpointBeam: new THREE.MeshBasicMaterial({
    color: palette.gold,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  }),
  cashPickup: new THREE.MeshStandardMaterial({
    color: palette.gold,
    emissive: 0x8a5a05,
    emissiveIntensity: 0.8,
    roughness: 0.3,
  }),
  repairPickup: new THREE.MeshStandardMaterial({
    color: palette.health,
    emissive: 0x114d24,
    emissiveIntensity: 0.85,
    roughness: 0.35,
  }),
  nitroPickup: new THREE.MeshStandardMaterial({
    color: palette.nitro,
    emissive: 0x0b4b5a,
    emissiveIntensity: 1.0,
    roughness: 0.22,
  }),
  routeLine: new THREE.LineBasicMaterial({
    color: 0x7ff0ff,
    transparent: true,
    opacity: 0.82,
  }),
  windowLit: new THREE.MeshStandardMaterial({
    color: palette.windowLit,
    emissive: 0x6a3d12,
    roughness: 0.32,
  }),
  windowDark: new THREE.MeshStandardMaterial({
    color: palette.windowDark,
    roughness: 0.5,
    metalness: 0.05,
  }),
  neonCyan: new THREE.MeshStandardMaterial({
    color: palette.neonCyan,
    emissive: palette.neonCyan,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  }),
  neonPink: new THREE.MeshStandardMaterial({
    color: palette.neonPink,
    emissive: palette.neonPink,
    emissiveIntensity: 1.2,
    roughness: 0.22,
  }),
  tracer: new THREE.LineBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 1 }),
};

const aircraft = {
  heli: {
    group: createHelicopterVisual(),
    parkPosition: new THREE.Vector3(112, 2.6, -96),
    parkHeading: Math.PI * 0.25,
    heading: 0,
    pitch: 0,
    roll: 0,
    speed: 0,
    climb: 0,
  },
  plane: {
    group: createPlaneVisual(),
    parkPosition: new THREE.Vector3(150, 2.2, -115),
    parkHeading: Math.PI / 2,
    heading: 0,
    pitch: 0,
    roll: 0,
    speed: 18,
    climb: 0,
  },
};

parkAircraft(aircraft.heli);
parkAircraft(aircraft.plane);
scene.add(aircraft.heli.group);
scene.add(aircraft.plane.group);

const policeHeli = createPoliceHelicopterVisual();
scene.add(policeHeli.group);
scene.add(policeHeli.groundSpot);

const car = createCar();
scene.add(car.group);

const playerPed = createPlayerPed();
scene.add(playerPed.group);
playerPed.group.visible = false;

const viewWeapon = createPistolVisual();
viewWeapon.scale.setScalar(1.55);
viewWeapon.visible = false;
scene.add(viewWeapon);
stats.weaponModels += 1;

const race = {
  active: false,
  index: 0,
  checkpoints: [
    new THREE.Vector3(38, 0.25, 34),
    new THREE.Vector3(78, 0.25, -16),
    new THREE.Vector3(12, 0.25, -78),
    new THREE.Vector3(-62, 0.25, -20),
    new THREE.Vector3(-28, 0.25, 58),
  ],
  ring: null,
  arrow: null,
  beam: null,
  prop: null,
  startedAt: 0,
  elapsed: 0,
  bestTime: null,
  lastCompletionTime: null,
};

const delivery = {
  active: false,
  phase: "idle",
  pickup: new THREE.Vector3(92, 0.25, -84),
  dropoff: new THREE.Vector3(-92, 0.25, 78),
  ring: null,
  arrow: null,
  beam: null,
  prop: null,
  reward: 425,
};

const storyMission = {
  active: false,
  phase: "idle",
  contact: new THREE.Vector3(-26, 0.25, 29.5),
  stash: new THREE.Vector3(54, 0.25, -70),
  escape: new THREE.Vector3(-26, 0.25, 29.5),
  ring: null,
  arrow: null,
  beam: null,
  prop: null,
  reward: 900,
};

const storyBriefings = {
  contact: {
    speaker: "Maya",
    phase: "First Heat",
    title: "Meet the contact",
    body: "A courier has a location on the east side. Pull in clean and get the stash route.",
  },
  stash: {
    speaker: "Maya",
    phase: "First Heat",
    title: "Recover the stash",
    body: "The package is exposed. Grab it before patrol units lock down the block.",
  },
  escape: {
    speaker: "Dispatch",
    phase: "First Heat",
    title: "Lose the heat",
    body: "Wanted units are responding. Reach the safehouse and keep the payout intact.",
  },
};

const routeGuide = {
  line: null,
  geometry: null,
  chevrons: [],
  pulse: 0,
};

const rainSystem = {
  group: new THREE.Group(),
  drops: [],
  splashes: [],
  active: false,
};

const atmosphereState = {
  skyMaterial: null,
  sunDisk: null,
  moonDisk: null,
  stars: null,
};

buildWorld();
placePedestrians();
placeTrafficVehicles();
placePickups();
buildRaceMarker();
buildDeliveryMarker();
buildStoryMarker();
buildRouteGuide();
buildRainSystem();
updateHud();
resize();
systemEl.textContent = "City simulation running";
exposeTestHooks();
queueBrowserSmokeIfRequested();

window.addEventListener("resize", resize);
window.addEventListener("keydown", onKeyDown);
window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});
window.addEventListener("pointerdown", () => fireWeapon());
car.body.addEventListener("collide", onCarCollision);

requestAnimationFrame(loop);

function buildWorld() {
  createAtmosphere();

  const groundMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520, 16, 16),
    materials.grass,
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  const groundBody = new CANNON.Body({ mass: 0, material: groundMaterial });
  groundBody.addShape(new CANNON.Plane());
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(groundBody);

  createRoads();
  createRoadSurfaceDetails();
  createCityBlocks();
  createAirport();
  createWaterfront();
  createHillsAndMountains();
  createDriveableRamps();
  createStreetFurniture();
  createStorefronts();
  createServiceStation();
  createConstructionZone();
  placeParkedVehicles();
  createLandmarks();
}

function createAtmosphere() {
  const skyGeometry = new THREE.SphereGeometry(470, 32, 16);
  const skyMaterial = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x3f80a9) },
      midColor: { value: new THREE.Color(0x8ab7c8) },
      bottomColor: { value: new THREE.Color(0xf0c987) },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPosition;
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      void main() {
        float h = normalize(vWorldPosition).y;
        vec3 lower = mix(bottomColor, midColor, smoothstep(-0.08, 0.28, h));
        vec3 sky = mix(lower, topColor, smoothstep(0.22, 0.95, h));
        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeometry, skyMaterial);
  atmosphereState.skyMaterial = skyMaterial;
  scene.add(sky);

  const sunDisk = new THREE.Mesh(
    new THREE.CircleGeometry(12, 48),
    new THREE.MeshBasicMaterial({
      color: 0xfff1b8,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  );
  sunDisk.position.set(-160, 185, 115);
  sunDisk.lookAt(camera.position);
  atmosphereState.sunDisk = sunDisk;
  scene.add(sunDisk);

  const moonDisk = new THREE.Mesh(
    new THREE.CircleGeometry(8.5, 40),
    new THREE.MeshBasicMaterial({
      color: 0xe7e2c8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  moonDisk.position.set(130, 150, 155);
  moonDisk.lookAt(camera.position);
  moonDisk.visible = false;
  atmosphereState.moonDisk = moonDisk;
  scene.add(moonDisk);
  stats.nightSkyDetails += 1;

  const starPositions = [];
  for (let i = 0; i < 96; i += 1) {
    const angle = range(-Math.PI * 0.95, Math.PI * 0.95);
    const radius = range(260, 430);
    starPositions.push(Math.sin(angle) * radius, range(82, 215), Math.cos(angle) * radius);
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({
      color: 0xf6f1d8,
      size: 2.2,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  stars.visible = false;
  atmosphereState.stars = stars;
  scene.add(stars);
  stats.nightSkyDetails += 96;

  for (let i = 0; i < 24; i += 1) {
    const cloud = createCloudCluster();
    cloud.position.set(range(-245, 245), range(72, 112), range(-220, 135));
    cloud.rotation.y = range(0, Math.PI * 2);
    cloud.scale.setScalar(range(0.75, 1.9));
    animatedProps.push({
      group: cloud,
      kind: "cloud",
      drift: range(0.4, 1.1),
      baseX: cloud.position.x,
    });
    scene.add(cloud);
  }
}

function createRoads() {
  const roadPositions = [-80, -40, 0, 40, 80];
  for (const x of roadPositions) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(10, 0.04, 210), materials.asphalt);
    road.position.set(x, 0.03, 0);
    road.receiveShadow = true;
    scene.add(road);

    const line = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 210), materials.roadLine);
    line.position.set(x, 0.06, 0);
    scene.add(line);
  }

  for (const z of roadPositions) {
    const road = new THREE.Mesh(new THREE.BoxGeometry(210, 0.04, 10), materials.asphalt);
    road.position.set(0, 0.035, z);
    road.receiveShadow = true;
    scene.add(road);

    const line = new THREE.Mesh(new THREE.BoxGeometry(210, 0.05, 0.22), materials.roadLine);
    line.position.set(0, 0.065, z);
    scene.add(line);
  }

  createRoadMarkings(roadPositions);

  for (let x = -100; x <= 100; x += 40) {
    for (let z = -100; z <= 100; z += 40) {
      const walk = new THREE.Mesh(
        new THREE.BoxGeometry(26, 0.05, 26),
        materials.sidewalk,
      );
      walk.position.set(x, 0.04, z);
      walk.receiveShadow = true;
      scene.add(walk);
    }
  }
}

function createRoadMarkings(roadPositions) {
  const crosswalkMaterial = new THREE.MeshStandardMaterial({
    color: 0xe6e0cf,
    roughness: 0.68,
  });
  const arrowMaterial = new THREE.MeshStandardMaterial({
    color: 0xd9e4de,
    roughness: 0.62,
  });
  const laneArrowMaterial = new THREE.MeshStandardMaterial({
    color: 0xf1ead5,
    roughness: 0.64,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  for (const x of roadPositions) {
    for (let z = -94; z <= 94; z += 16) {
      if (roadPositions.some((road) => Math.abs(road - z) < 8)) continue;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 5.8), materials.roadLine);
      dash.position.set(x - 2.7, 0.078, z);
      scene.add(dash);
      const dash2 = dash.clone();
      dash2.position.x = x + 2.7;
      scene.add(dash2);
    }
  }

  for (const z of roadPositions) {
    for (let x = -94; x <= 94; x += 16) {
      if (roadPositions.some((road) => Math.abs(road - x) < 8)) continue;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.055, 0.32), materials.roadLine);
      dash.position.set(x, 0.08, z - 2.7);
      scene.add(dash);
      const dash2 = dash.clone();
      dash2.position.z = z + 2.7;
      scene.add(dash2);
    }
  }

  for (const x of roadPositions) {
    for (const z of roadPositions) {
      for (let i = -2; i <= 2; i += 1) {
        const stripeA = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 6.2), crosswalkMaterial);
        stripeA.position.set(x + i * 1.8, 0.09, z + 8.2);
        scene.add(stripeA);

        const stripeB = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.06, 1.1), crosswalkMaterial);
        stripeB.position.set(x + 8.2, 0.09, z + i * 1.8);
        scene.add(stripeB);
      }

      const arrow = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.2, 3), arrowMaterial);
      arrow.position.set(x - 3.1, 0.13, z - 15);
      arrow.rotation.set(Math.PI / 2, 0, Math.PI);
      scene.add(arrow);

      createLaneArrowMarking(x - 2.55, z - 16.2, Math.PI, laneArrowMaterial);
      createLaneArrowMarking(x + 2.55, z + 16.2, 0, laneArrowMaterial);
      createLaneArrowMarking(x - 16.2, z + 2.55, -Math.PI / 2, laneArrowMaterial);
      createLaneArrowMarking(x + 16.2, z - 2.55, Math.PI / 2, laneArrowMaterial);
    }
  }
  createIntersectionDetails(roadPositions);
}

function createLaneArrowMarking(x, z, heading, material) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 2.45);
  shape.lineTo(0.92, 0.72);
  shape.lineTo(0.36, 0.72);
  shape.lineTo(0.36, -2.25);
  shape.lineTo(-0.36, -2.25);
  shape.lineTo(-0.36, 0.72);
  shape.lineTo(-0.92, 0.72);
  shape.closePath();

  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = 1;

  const group = new THREE.Group();
  group.position.set(x, 0.126, z);
  group.rotation.y = heading;
  group.add(mesh);
  scene.add(group);
  stats.laneMarkingDetails += 1;
}

function createIntersectionDetails(roadPositions) {
  const stopLineMaterial = new THREE.MeshStandardMaterial({ color: 0xf2ead9, roughness: 0.58 });
  const curbMaterial = new THREE.MeshStandardMaterial({ color: 0xbec4bd, roughness: 0.82 });
  const tactileMaterial = new THREE.MeshStandardMaterial({ color: 0xd2aa48, roughness: 0.72 });

  for (const x of roadPositions) {
    for (const z of roadPositions) {
      for (const offset of [-11.8, 11.8]) {
        const stopA = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.055, 0.36), stopLineMaterial);
        stopA.position.set(x, 0.118, z + offset);
        scene.add(stopA);

        const stopB = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 8.2), stopLineMaterial);
        stopB.position.set(x + offset, 0.118, z);
        scene.add(stopB);
        stats.intersectionDetails += 2;
      }

      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.065, 1.25), curbMaterial);
          ramp.position.set(x + sx * 8.4, 0.118, z + sz * 8.4);
          ramp.rotation.y = sx === sz ? Math.PI / 2 : 0;
          scene.add(ramp);

          const pad = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.07, 0.72), tactileMaterial);
          pad.position.set(x + sx * 9.55, 0.126, z + sz * 9.55);
          pad.rotation.y = ramp.rotation.y;
          scene.add(pad);
          stats.intersectionDetails += 2;
        }
      }
    }
  }
}

function createRoadSurfaceDetails() {
  const wearMaterial = new THREE.MeshBasicMaterial({
    color: palette.roadWear,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const drainMaterial = new THREE.MeshStandardMaterial({
    color: 0x2c3335,
    roughness: 0.78,
    metalness: 0.18,
  });
  const seamMaterial = new THREE.MeshBasicMaterial({
    color: 0x737d78,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });

  for (let i = 0; i < 62; i += 1) {
    const road = Math.floor(range(-2, 3)) * 40;
    const vertical = rng() > 0.5;
    const x = vertical ? road + range(-3.5, 3.5) : range(-102, 102);
    const z = vertical ? range(-102, 102) : road + range(-3.5, 3.5);
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(range(3, 9), range(0.18, 0.55)), wearMaterial);
    patch.position.set(x, 0.122, z);
    patch.rotation.x = -Math.PI / 2;
    patch.rotation.z = vertical ? range(-0.12, 0.12) : Math.PI / 2 + range(-0.12, 0.12);
    scene.add(patch);
  }

  for (let x = -80; x <= 80; x += 40) {
    for (let z = -80; z <= 80; z += 40) {
      const manhole = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.035, 28), drainMaterial);
      manhole.position.set(x + 3.4, 0.13, z - 3.4);
      scene.add(manhole);

      for (const [dx, dz] of [[8.8, 8.8], [-8.8, 8.8], [8.8, -8.8]]) {
        const drain = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.035, 0.36), drainMaterial);
        drain.position.set(x + dx, 0.13, z + dz);
        scene.add(drain);
      }
    }
  }

  for (let x = -100; x <= 100; x += 20) {
    for (let z = -100; z <= 100; z += 40) {
      const seam = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 24), seamMaterial);
      seam.position.set(x, 0.135, z + 13.2);
      seam.rotation.x = -Math.PI / 2;
      scene.add(seam);
    }
  }
  createRoadReflectors();
  stats.roadDetails = 62 + 25 + 75 + 55;
  createRoadDamageDetails();
  createRainPuddles();
}

function createRoadDamageDetails() {
  const crackMaterial = new THREE.MeshBasicMaterial({
    color: 0x111617,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const patchMaterial = new THREE.MeshBasicMaterial({
    color: 0x2b3131,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const rimMaterial = new THREE.MeshBasicMaterial({
    color: 0x3d4341,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });

  for (const [x, z, angle, length] of [
    [-2.2, -16.8, 0.28, 4.2],
    [5.8, -24.2, -0.4, 3.5],
    [-14.4, -18.5, 0.68, 3.1],
    [2.8, -4.8, -0.18, 3.7],
  ]) {
    addRoadCrack(x, z, angle, length, crackMaterial, true);
  }

  for (let i = 0; i < 16; i += 1) {
    const road = Math.floor(range(-2, 3)) * 40;
    const vertical = rng() > 0.5;
    const x = vertical ? road + range(-3.4, 3.4) : range(-96, 96);
    const z = vertical ? range(-96, 96) : road + range(-3.4, 3.4);
    addRoadCrack(x, z, vertical ? range(-0.4, 0.4) : Math.PI / 2 + range(-0.4, 0.4), range(1.4, 3.6), crackMaterial, rng() > 0.45);
  }

  for (const [x, z, sx, sy] of [
    [-4.8, -21.2, 1.0, 0.55],
    [8.6, -12.6, 0.72, 0.46],
    [-38.2, 3.6, 0.82, 0.5],
    [42.8, -2.8, 0.92, 0.58],
  ]) {
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.72, 24), crackMaterial.clone());
    hole.position.set(x, 0.158, z);
    hole.rotation.x = -Math.PI / 2;
    hole.rotation.z = range(-0.4, 0.4);
    hole.scale.set(sx, sy, 1);
    scene.add(hole);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 6, 26), rimMaterial.clone());
    rim.position.set(x, 0.162, z);
    rim.rotation.x = Math.PI / 2;
    rim.rotation.z = hole.rotation.z;
    rim.scale.set(sx, sy, 1);
    scene.add(rim);
    stats.roadDamageDetails += 2;
    stats.roadDetails += 2;
  }

  for (const [x, z, angle, width, height] of [
    [-1.8, -10.8, 0.08, 4.8, 1.4],
    [13.4, -28.8, -0.12, 3.8, 1.1],
    [-42.5, -2.6, Math.PI / 2 + 0.08, 4.1, 1.2],
  ]) {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(width, height), patchMaterial.clone());
    patch.position.set(x, 0.154, z);
    patch.rotation.x = -Math.PI / 2;
    patch.rotation.z = angle;
    scene.add(patch);
    for (const offset of [-height / 2, height / 2]) {
      const seam = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.055), crackMaterial.clone());
      seam.position.set(x + Math.sin(angle) * offset, 0.158, z + Math.cos(angle) * offset);
      seam.rotation.x = -Math.PI / 2;
      seam.rotation.z = angle;
      scene.add(seam);
      stats.roadDamageDetails += 1;
      stats.roadDetails += 1;
    }
    stats.roadDamageDetails += 1;
    stats.roadDetails += 1;
  }
}

function addRoadCrack(x, z, angle, length, material, branching = false) {
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(length, 0.075), material.clone());
  crack.position.set(x, 0.156, z);
  crack.rotation.x = -Math.PI / 2;
  crack.rotation.z = angle;
  scene.add(crack);
  stats.roadDamageDetails += 1;
  stats.roadDetails += 1;

  if (!branching) return;
  for (const side of [-1, 1]) {
    const branch = new THREE.Mesh(new THREE.PlaneGeometry(length * 0.34, 0.052), material.clone());
    const offset = length * 0.18 * side;
    branch.position.set(x + Math.cos(angle) * offset, 0.157, z - Math.sin(angle) * offset);
    branch.rotation.x = -Math.PI / 2;
    branch.rotation.z = angle + side * range(0.55, 0.85);
    scene.add(branch);
    stats.roadDamageDetails += 1;
    stats.roadDetails += 1;
  }
}

function createRoadReflectors() {
  const roadPositions = [-80, -40, 0, 40, 80];
  const amberMaterial = new THREE.MeshStandardMaterial({
    color: 0xffc84f,
    emissive: 0xff9d2e,
    emissiveIntensity: 0.45,
    roughness: 0.22,
  });
  const whiteMaterial = new THREE.MeshStandardMaterial({
    color: 0xe9f3e6,
    emissive: 0x8fd6ff,
    emissiveIntensity: 0.22,
    roughness: 0.2,
  });

  for (const road of roadPositions) {
    for (let t = -92; t <= 92; t += 8) {
      if (roadPositions.some((cross) => Math.abs(cross - t) < 8)) continue;

      const verticalCenter = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.045, 0.14), amberMaterial);
      verticalCenter.position.set(road, 0.155, t);
      verticalCenter.castShadow = true;
      scene.add(verticalCenter);

      for (const xOffset of [-3.95, 3.95]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.12), whiteMaterial);
        edge.position.set(road + xOffset, 0.152, t + 2.4);
        edge.castShadow = true;
        scene.add(edge);
        stats.roadReflectorDetails += 1;
      }
      stats.roadReflectorDetails += 1;

      const horizontalCenter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.34), amberMaterial);
      horizontalCenter.position.set(t, 0.155, road);
      horizontalCenter.castShadow = true;
      scene.add(horizontalCenter);

      for (const zOffset of [-3.95, 3.95]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.22), whiteMaterial);
        edge.position.set(t + 2.4, 0.152, road + zOffset);
        edge.castShadow = true;
        scene.add(edge);
        stats.roadReflectorDetails += 1;
      }
      stats.roadReflectorDetails += 1;
    }
  }
}

function createRainPuddles() {
  const material = new THREE.MeshBasicMaterial({
    color: 0x7ea4ad,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  for (let i = 0; i < 46; i += 1) {
    const road = Math.floor(range(-2, 3)) * 40;
    const vertical = rng() > 0.5;
    const x = vertical ? road + range(-3.6, 3.6) : range(-102, 102);
    const z = vertical ? range(-102, 102) : road + range(-3.6, 3.6);
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(range(0.7, 2.2), 24), material.clone());
    puddle.position.set(x, 0.145, z);
    puddle.rotation.x = -Math.PI / 2;
    puddle.scale.x = range(1.4, 3.4);
    puddle.scale.y = range(0.55, 1.1);
    puddle.visible = false;
    scene.add(puddle);
    puddles.push(puddle);
  }
  stats.puddles = puddles.length;
  createWetRoadReflections();
}

function createWetRoadReflections() {
  const material = new THREE.MeshBasicMaterial({
    color: 0x91d8e5,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const roadPositions = [-80, -40, 0, 40, 80];
  for (const road of roadPositions) {
    for (let along = -88; along <= 88; along += 22) {
      for (const lane of [-2.4, 2.4]) {
        const vertical = new THREE.Mesh(new THREE.PlaneGeometry(range(1.2, 2.2), range(7.5, 13.5)), material.clone());
        vertical.position.set(road + lane, 0.151, along + range(-3, 3));
        vertical.rotation.x = -Math.PI / 2;
        vertical.rotation.z = range(-0.07, 0.07);
        vertical.visible = false;
        vertical.userData.phase = range(0, Math.PI * 2);
        scene.add(vertical);
        wetRoadReflections.push(vertical);

        const horizontal = new THREE.Mesh(new THREE.PlaneGeometry(range(7.5, 13.5), range(1.2, 2.2)), material.clone());
        horizontal.position.set(along + range(-3, 3), 0.153, road + lane);
        horizontal.rotation.x = -Math.PI / 2;
        horizontal.rotation.z = range(-0.07, 0.07);
        horizontal.visible = false;
        horizontal.userData.phase = range(0, Math.PI * 2);
        scene.add(horizontal);
        wetRoadReflections.push(horizontal);
      }
    }
  }
  stats.wetRoadDetails = wetRoadReflections.length;
}

function createCityBlocks() {
  const colors = [
    palette.brick,
    palette.clay,
    palette.glass,
    palette.concrete,
    palette.teal,
    palette.rock,
  ];

  for (let x = -92; x <= 92; x += 20) {
    for (let z = -92; z <= 92; z += 20) {
      if (Math.abs(x % 40) < 10 || Math.abs(z % 40) < 10) continue;
      if (Math.abs(x) < 15 && Math.abs(z) < 15) continue;

      const width = range(8, 14);
      const depth = range(8, 14);
      const height = range(8, 44);
      const color = colors[Math.floor(range(0, colors.length))];
      createBuilding({
        size: [width, height, depth],
        position: [x + range(-3, 3), height / 2, z + range(-3, 3)],
        color,
        roughness: 0.72,
        castShadow: true,
        receiveShadow: true,
        tag: "building",
      });
    }
  }

  createBuilding({
    size: [22, 7, 22],
    position: [-26, 3.5, 14],
    color: palette.gold,
    roughness: 0.5,
    castShadow: true,
    receiveShadow: true,
    tag: "safehouse",
  });
}

function createAirport() {
  const runway = new THREE.Mesh(new THREE.BoxGeometry(88, 0.05, 18), materials.asphalt);
  runway.position.set(145, 0.07, -115);
  runway.receiveShadow = true;
  scene.add(runway);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(82, 0.06, 0.45), materials.roadLine);
  stripe.position.set(145, 0.12, -115);
  scene.add(stripe);

  createStaticBox({
    size: [18, 9, 14],
    position: [103, 4.5, -132],
    color: palette.concrete,
    roughness: 0.75,
    castShadow: true,
    receiveShadow: true,
    tag: "hangar",
  });

  const helipad = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.08, 48), materials.asphalt);
  helipad.position.set(112, 0.09, -96);
  helipad.receiveShadow = true;
  scene.add(helipad);
  createAirportDetails();
}

function createAirportDetails() {
  const paintMaterial = new THREE.MeshStandardMaterial({ color: 0xe7e3cf, roughness: 0.62 });
  const lightMaterial = new THREE.MeshStandardMaterial({
    color: 0x85d9ff,
    emissive: 0x3aaee8,
    emissiveIntensity: 1.25,
    roughness: 0.24,
  });
  const coneMaterial = new THREE.MeshStandardMaterial({ color: 0xf07a28, roughness: 0.52 });
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x5a6364, roughness: 0.58, metalness: 0.16 });

  for (const x of [112, 118, 172, 178]) {
    for (const z of [-120.4, -109.6]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.065, 0.42), paintMaterial);
      bar.position.set(x, 0.14, z);
      scene.add(bar);
      stats.airportDetails += 1;
    }
  }

  for (const [label, x, rotation] of [
    ["09", 112, -Math.PI / 2],
    ["27", 178, Math.PI / 2],
  ]) {
    const number = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.8), createRunwayTextMaterial(label));
    number.position.set(x, 0.165, -115);
    number.rotation.x = -Math.PI / 2;
    number.rotation.z = rotation;
    number.renderOrder = 2;
    scene.add(number);
    stats.airportDetails += 1;
    stats.runwayMarkingDetails += 1;
  }

  for (const [label, x, z, yaw] of [
    ["A1", 122, -128.2, 0],
    ["RWY", 168, -101.8, Math.PI],
  ]) {
    const sign = new THREE.Group();
    sign.position.set(x, 0, z);
    sign.rotation.y = yaw;
    const face = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.92, 0.12), createRunwayTextMaterial(label, "#ffe066", "#101314"));
    face.position.y = 0.74;
    sign.add(face);
    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x384143, roughness: 0.5, metalness: 0.2 });
    for (const px of [-0.82, 0.82]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.78, 8), postMaterial);
      post.position.set(px, 0.32, 0);
      post.castShadow = true;
      sign.add(post);
    }
    scene.add(sign);
    stats.airportDetails += 3;
    stats.runwayMarkingDetails += 3;
  }

  for (let x = 105; x <= 185; x += 8) {
    for (const z of [-125.2, -104.8]) {
      const light = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), lightMaterial);
      light.position.set(x, 0.18, z);
      light.castShadow = true;
      scene.add(light);
      animatedProps.push({
        kind: "airportLight",
        material: light.material,
        baseIntensity: 0.9,
        phase: range(0, Math.PI * 2),
      });
      stats.airportDetails += 1;
    }
  }

  const hLeft = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.07, 7.0), paintMaterial);
  hLeft.position.set(109.7, 0.18, -96);
  scene.add(hLeft);
  const hRight = hLeft.clone();
  hRight.position.x = 114.3;
  scene.add(hRight);
  const hCross = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.07, 1.0), paintMaterial);
  hCross.position.set(112, 0.19, -96);
  scene.add(hCross);
  stats.airportDetails += 3;

  const windsockPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 10), metalMaterial);
  windsockPole.position.set(119, 2.1, -134);
  windsockPole.castShadow = true;
  scene.add(windsockPole);
  const windsock = new THREE.Mesh(new THREE.ConeGeometry(0.34, 2.2, 16, 1, true), coneMaterial);
  windsock.position.set(120.1, 3.8, -134);
  windsock.rotation.z = -Math.PI / 2;
  windsock.castShadow = true;
  scene.add(windsock);
  animatedProps.push({ kind: "windsock", group: windsock, baseZ: windsock.rotation.z, phase: range(0, Math.PI * 2) });
  stats.airportDetails += 2;

  for (const [x, z] of [
    [111, -126],
    [114, -126],
    [117, -126],
  ]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.8, 16), metalMaterial);
    tank.position.set(x, 0.9, z);
    tank.rotation.z = Math.PI / 2;
    tank.castShadow = true;
    scene.add(tank);
    stats.airportDetails += 1;
  }

  for (const [x, z] of [
    [129, -130],
    [133, -130],
    [137, -130],
  ]) {
    const cart = new THREE.Group();
    cart.position.set(x, 0, z);
    const tray = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.28, 0.78), metalMaterial);
    tray.position.y = 0.42;
    tray.castShadow = true;
    cart.add(tray);
    for (const wx of [-0.55, 0.55]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12), materials.asphalt);
      wheel.position.set(wx, 0.18, 0.44);
      wheel.rotation.z = Math.PI / 2;
      cart.add(wheel);
    }
    scene.add(cart);
    stats.airportDetails += 1;
  }

  addAirportLightingDetails(metalMaterial, paintMaterial, lightMaterial);
}

function addAirportLightingDetails(metalMaterial, paintMaterial, lightMaterial) {
  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(128, 0, -136);

  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 2.4), metalMaterial);
  towerBase.position.y = 0.14;
  towerBase.castShadow = true;
  beaconGroup.add(towerBase);

  const towerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.4, 12), metalMaterial);
  towerPole.position.y = 2.82;
  towerPole.castShadow = true;
  beaconGroup.add(towerPole);

  for (const [x, z] of [
    [-0.72, -0.72],
    [0.72, -0.72],
    [-0.72, 0.72],
    [0.72, 0.72],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 5.0, 8), metalMaterial);
    leg.position.set(x, 2.5, z);
    leg.rotation.x = z > 0 ? 0.08 : -0.08;
    leg.rotation.z = x > 0 ? -0.08 : 0.08;
    leg.castShadow = true;
    beaconGroup.add(leg);
  }

  const platform = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.12, 2.05), paintMaterial);
  platform.position.y = 5.22;
  platform.castShadow = true;
  beaconGroup.add(platform);

  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0xd7f7ff,
    emissive: 0x3ad9ff,
    emissiveIntensity: 0.8,
    roughness: 0.12,
    transparent: true,
    opacity: 0.82,
  });
  const beaconGlass = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 10), glassMaterial);
  beaconGlass.position.y = 5.62;
  beaconGlass.scale.y = 0.72;
  beaconGroup.add(beaconGlass);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.12, 18), metalMaterial);
  cap.position.y = 5.96;
  cap.castShadow = true;
  beaconGroup.add(cap);

  const whiteBeamMaterial = new THREE.MeshBasicMaterial({
    color: 0xdff7ff,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const greenBeamMaterial = new THREE.MeshBasicMaterial({
    color: 0x72ff9a,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beaconHead = new THREE.Group();
  beaconHead.position.y = 5.64;
  const whiteBeam = new THREE.Mesh(new THREE.ConeGeometry(0.78, 8.4, 18, 1, true), whiteBeamMaterial);
  whiteBeam.rotation.z = -Math.PI / 2;
  whiteBeam.position.x = 4.0;
  beaconHead.add(whiteBeam);
  const greenBeam = new THREE.Mesh(new THREE.ConeGeometry(0.68, 6.8, 18, 1, true), greenBeamMaterial);
  greenBeam.rotation.z = Math.PI / 2;
  greenBeam.position.x = -3.2;
  beaconHead.add(greenBeam);
  beaconGroup.add(beaconHead);

  scene.add(beaconGroup);
  animatedProps.push({
    kind: "airportBeacon",
    group: beaconHead,
    whiteMaterial: whiteBeamMaterial,
    greenMaterial: greenBeamMaterial,
    glassMaterial,
    phase: range(0, Math.PI * 2),
  });
  stats.airportLightingDetails += 12;
  stats.airportDetails += 12;

  const approachPoleMaterial = new THREE.MeshStandardMaterial({ color: 0x394245, roughness: 0.5, metalness: 0.22 });
  const approachBulbMaterial = lightMaterial.clone();
  approachBulbMaterial.emissiveIntensity = 1.65;
  for (let i = 0; i < 5; i += 1) {
    const x = 73 + i * 6;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.1, 8), approachPoleMaterial);
    mast.position.set(x, 0.62, -115);
    mast.castShadow = true;
    scene.add(mast);
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 5.4), approachPoleMaterial);
    crossbar.position.set(x, 1.18, -115);
    crossbar.castShadow = true;
    scene.add(crossbar);
    for (const z of [-117.1, -115, -112.9]) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), approachBulbMaterial);
      bulb.position.set(x, 1.24, z);
      scene.add(bulb);
    }
    stats.airportLightingDetails += 5;
    stats.airportDetails += 5;
  }

  const redThresholdMaterial = new THREE.MeshStandardMaterial({
    color: 0xff4c3f,
    emissive: 0xd7271f,
    emissiveIntensity: 1.25,
    roughness: 0.25,
  });
  const greenThresholdMaterial = new THREE.MeshStandardMaterial({
    color: 0x65ff9b,
    emissive: 0x24d46d,
    emissiveIntensity: 1.25,
    roughness: 0.25,
  });
  for (const z of [-123.6, -106.4]) {
    const red = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.26), redThresholdMaterial);
    red.position.set(101.4, 0.27, z);
    scene.add(red);
    const green = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.26), greenThresholdMaterial);
    green.position.set(188.6, 0.27, z);
    scene.add(green);
    stats.airportLightingDetails += 2;
    stats.airportDetails += 2;
  }
}

function createWaterfront() {
  const water = new THREE.Mesh(new THREE.PlaneGeometry(520, 135, 1, 1), materials.water);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.018, 205);
  scene.add(water);

  const seawall = new THREE.Mesh(
    new THREE.BoxGeometry(520, 1.2, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x8e978f, roughness: 0.8 }),
  );
  seawall.position.set(0, 0.55, 137);
  seawall.castShadow = true;
  seawall.receiveShadow = true;
  scene.add(seawall);

  const wallBody = new CANNON.Body({ mass: 0, material: groundMaterial });
  wallBody.addShape(new CANNON.Box(new CANNON.Vec3(260, 0.6, 1.1)));
  wallBody.position.set(0, 0.55, 137);
  wallBody.userData = { type: "seawall" };
  world.addBody(wallBody);
  createMarinaDetails();
  createBeachfront(150, 158, 0);
}

function createMarinaDetails() {
  const dockMaterial = new THREE.MeshStandardMaterial({ color: 0x6a5240, roughness: 0.82 });
  const postMaterial = new THREE.MeshStandardMaterial({ color: 0x42362d, roughness: 0.88 });
  const buoyMaterial = new THREE.MeshStandardMaterial({
    color: 0xf2f0da,
    emissive: 0x221600,
    roughness: 0.48,
  });

  for (const x of [-88, -44, 0, 44, 88]) {
    const dock = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 44), dockMaterial);
    dock.position.set(x, 0.24, 162);
    dock.castShadow = true;
    dock.receiveShadow = true;
    scene.add(dock);
    addStaticCollisionBox(new THREE.Vector3(x, 0.35, 162), new CANNON.Vec3(2.1, 0.18, 22), 0, "dock");
    stats.waterfrontDetails += 1;

    for (const z of [144, 158, 174, 188]) {
      for (const side of [-1.7, 1.7]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.6, 10), postMaterial);
        post.position.set(x + side, 0.58, z);
        post.castShadow = true;
        scene.add(post);
        stats.waterfrontDetails += 1;
      }
    }

    const boatZ = 168 + range(-6, 8);
    const boatHeading = rng() > 0.5 ? 0 : Math.PI;
    createBoat(x + 7.8, 0.18, boatZ, boatHeading);
    addDockMooringDetails(x, boatZ);
  }

  for (let i = 0; i < 14; i += 1) {
    const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), buoyMaterial);
    buoy.position.set(range(-112, 112), 0.45, range(178, 242));
    buoy.scale.y = 0.72;
    scene.add(buoy);
    animatedProps.push({
      kind: "buoy",
      group: buoy,
      baseY: buoy.position.y,
      phase: range(0, Math.PI * 2),
    });
    stats.waterfrontDetails += 1;
  }
  createShorelineFoam();
  createWaterRipples();
}

function createBeachfront(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const sandMaterial = new THREE.MeshStandardMaterial({ color: 0xd9c17d, roughness: 0.96 });
  const boardwalkMaterial = new THREE.MeshStandardMaterial({ color: 0x8d6545, roughness: 0.84 });
  const postMaterial = new THREE.MeshStandardMaterial({ color: 0x5f4735, roughness: 0.82 });
  const whiteMaterial = new THREE.MeshStandardMaterial({ color: 0xf1ead9, roughness: 0.58 });
  const redMaterial = new THREE.MeshStandardMaterial({ color: 0xc94138, roughness: 0.5 });
  const blueMaterial = new THREE.MeshStandardMaterial({ color: 0x2f6f8e, roughness: 0.54 });
  const yellowMaterial = new THREE.MeshStandardMaterial({ color: 0xdab84a, roughness: 0.54 });
  const towelMaterial = new THREE.MeshStandardMaterial({ color: 0xe35f56, roughness: 0.86 });
  const ropeMaterial = new THREE.MeshStandardMaterial({ color: 0xd8c291, roughness: 0.88 });
  const netMaterial = new THREE.MeshBasicMaterial({ color: 0xece7d2, transparent: true, opacity: 0.48, side: THREE.DoubleSide });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x8fc9d0,
    emissive: 0x061116,
    roughness: 0.24,
    transparent: true,
    opacity: 0.62,
  });

  const localToWorld = (lx, ly, lz) =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(new THREE.Vector3(x, 0, z));

  const sand = new THREE.Mesh(new THREE.BoxGeometry(34, 0.06, 21.5), sandMaterial);
  sand.position.set(0, 0.08, 0);
  sand.receiveShadow = true;
  group.add(sand);

  const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(36, 0.16, 3.1), boardwalkMaterial);
  boardwalk.position.set(0, 0.22, -8.8);
  boardwalk.receiveShadow = true;
  boardwalk.castShadow = true;
  group.add(boardwalk);
  for (let plankX = -17.2; plankX <= 17.3; plankX += 1.15) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.03, 3.0), postMaterial);
    seam.position.set(plankX, 0.32, -8.8);
    group.add(seam);
    stats.beachDetails += 1;
  }
  for (const railZ of [-10.25, -7.35]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(35.5, 0.1, 0.12), postMaterial);
    rail.position.set(0, 0.76, railZ);
    group.add(rail);
    stats.beachDetails += 1;
  }
  for (let postX = -16.8; postX <= 16.9; postX += 2.8) {
    for (const postZ of [-10.25, -7.35]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.92, 0.11), postMaterial);
      post.position.set(postX, 0.56, postZ);
      post.castShadow = true;
      group.add(post);
      stats.beachDetails += 1;
    }
  }

  const tower = new THREE.Group();
  tower.position.set(-10.8, 0, -1.5);
  const platform = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 2.35), postMaterial);
  platform.position.y = 1.68;
  platform.castShadow = true;
  tower.add(platform);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.75, 1.72), whiteMaterial);
  cabin.position.y = 2.66;
  cabin.castShadow = true;
  tower.add(cabin);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.72, 4), redMaterial);
  roof.position.y = 3.92;
  roof.rotation.y = Math.PI / 4;
  roof.scale.z = 0.72;
  roof.castShadow = true;
  tower.add(roof);
  for (const legX of [-1.22, 1.22]) {
    for (const legZ of [-0.94, 0.94]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.7, 0.12), postMaterial);
      leg.position.set(legX, 0.85, legZ);
      leg.castShadow = true;
      tower.add(leg);
      stats.beachDetails += 1;
    }
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.42), createLifeguardSignMaterial());
  sign.position.set(0, 2.95, -0.9);
  sign.rotation.y = Math.PI;
  sign.scale.x = -1;
  tower.add(sign);
  const window = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.58, 0.06), glassMaterial);
  window.position.set(0, 2.55, -0.92);
  tower.add(window);
  for (let i = 0; i < 5; i += 1) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.08, 0.42), postMaterial);
    step.position.set(1.95, 0.42 + i * 0.26, -0.78 + i * 0.27);
    step.rotation.x = -0.32;
    tower.add(step);
    stats.beachDetails += 1;
  }
  group.add(tower);
  addStaticCollisionBox(localToWorld(-10.8, 1.55, -1.5), new CANNON.Vec3(1.55, 1.55, 1.2), rotationY, "lifeguardTower");
  stats.beachDetails += 18;

  const kiosk = new THREE.Group();
  kiosk.position.set(11.2, 0, -4.6);
  const kioskBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 2.4), new THREE.MeshStandardMaterial({ color: 0xd6a95e, roughness: 0.72 }));
  kioskBody.position.y = 1.12;
  kioskBody.castShadow = true;
  kiosk.add(kioskBody);
  const kioskRoof = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.36, 2.8), redMaterial);
  kioskRoof.position.y = 2.45;
  kiosk.add(kioskRoof);
  const kioskSign = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 0.52), createBeachKioskSignMaterial());
  kioskSign.position.set(0, 1.92, -1.24);
  kioskSign.rotation.y = Math.PI;
  kioskSign.scale.x = -1;
  kiosk.add(kioskSign);
  const servingWindow = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.68, 0.06), glassMaterial);
  servingWindow.position.set(0, 1.18, -1.25);
  kiosk.add(servingWindow);
  group.add(kiosk);
  addStaticCollisionBox(localToWorld(11.2, 1.12, -4.6), new CANNON.Vec3(1.75, 1.12, 1.25), rotationY, "beachKiosk");
  stats.beachDetails += 7;

  const rulesBoard = new THREE.Group();
  rulesBoard.position.set(-15.2, 0, -7.0);
  for (const postX of [-0.52, 0.52]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.55, 0.08), postMaterial);
    post.position.set(postX, 0.8, 0);
    rulesBoard.add(post);
  }
  const rules = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 1.0), createBeachRulesMaterial());
  rules.position.set(0, 1.28, -0.06);
  rules.rotation.y = Math.PI;
  rules.scale.x = -1;
  rulesBoard.add(rules);
  group.add(rulesBoard);
  stats.beachDetails += 4;

  for (const [ux, uz, color] of [
    [-5.8, 1.6, 0xe75c58],
    [-1.2, 3.0, 0x2d79b8],
    [4.0, 1.4, 0xf0d05a],
    [8.2, 4.4, 0x3f9b70],
  ]) {
    createBeachUmbrella(group, ux, uz, color, postMaterial);
  }

  for (const [tx, tz, color] of [
    [-7.0, 4.2, 0x2f77b6],
    [-3.2, 5.2, 0xe65c57],
    [1.2, 5.0, 0xf1e07a],
    [5.8, 6.2, 0x5a9c63],
    [10.2, 2.4, 0xf1e4ce],
  ]) {
    const towel = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.035, 2.05), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
    towel.position.set(tx, 0.14, tz);
    towel.rotation.y = range(-0.18, 0.18);
    group.add(towel);
    for (const stripeX of [-0.42, 0.42]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 1.92), towelMaterial);
      stripe.position.set(tx + stripeX, 0.165, tz);
      stripe.rotation.y = towel.rotation.y;
      group.add(stripe);
      stats.beachDetails += 1;
    }
    stats.beachDetails += 1;
  }

  for (const [chairX, chairZ] of [
    [-7.1, 1.0],
    [-3.0, 2.0],
    [1.9, 1.2],
    [5.5, 3.5],
    [9.2, 5.4],
  ]) {
    createBeachChair(group, chairX, chairZ, whiteMaterial, blueMaterial);
  }

  const surfRack = new THREE.Group();
  surfRack.position.set(14.3, 0, 2.8);
  for (const postX of [-0.78, 0.78]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.28, 0.09), postMaterial);
    post.position.set(postX, 0.66, 0);
    surfRack.add(post);
  }
  for (const [sx, color] of [
    [-0.55, 0xf2f0db],
    [0, 0x2d85b5],
    [0.55, 0xd95b48],
  ]) {
    const board = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.55, 6, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.52 }));
    board.position.set(sx, 0.88, -0.14);
    board.rotation.z = 0.12;
    board.rotation.x = Math.PI / 2;
    surfRack.add(board);
    stats.beachDetails += 1;
  }
  group.add(surfRack);
  stats.beachDetails += 3;

  const volleyball = new THREE.Group();
  volleyball.position.set(-0.5, 0, 8.0);
  for (const poleX of [-4.1, 4.1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.3, 8), postMaterial);
    pole.position.set(poleX, 1.15, 0);
    volleyball.add(pole);
    stats.beachDetails += 1;
  }
  const net = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 1.05, 8, 3), netMaterial);
  net.position.set(0, 1.35, 0);
  volleyball.add(net);
  for (let xLine = -3.6; xLine <= 3.7; xLine += 0.9) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.02, 0.025), whiteMaterial);
    line.position.set(xLine, 1.35, -0.02);
    volleyball.add(line);
    stats.beachDetails += 1;
  }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 8), whiteMaterial);
  ball.position.set(2.6, 0.35, 1.6);
  volleyball.add(ball);
  group.add(volleyball);
  stats.beachDetails += 4;

  const shower = new THREE.Group();
  shower.position.set(-14.2, 0, 3.8);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.45, 8), new THREE.MeshStandardMaterial({ color: 0xb7bdba, roughness: 0.36, metalness: 0.38 }));
  pipe.position.y = 1.22;
  shower.add(pipe);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.28), whiteMaterial);
  head.position.set(0.25, 2.34, 0);
  shower.add(head);
  group.add(shower);
  stats.beachDetails += 2;

  for (const [flagX, color] of [
    [-12.8, 0xe0443d],
    [-11.9, 0xf2d75b],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.8, 8), postMaterial);
    pole.position.set(flagX, 1.4, -5.9);
    group.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.46, 3, 1), new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.64 }));
    flag.position.set(flagX + 0.42, 2.46, -5.9);
    flag.rotation.y = Math.PI / 2;
    group.add(flag);
    animatedProps.push({ kind: "beachFlag", group: flag, baseY: flag.rotation.y, phase: range(0, Math.PI * 2) });
    stats.beachDetails += 2;
  }

  for (const buoyX of [-8, -4, 0, 4, 8, 12]) {
    const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), yellowMaterial);
    buoy.position.set(buoyX, 0.28, 10.2);
    buoy.scale.y = 0.65;
    group.add(buoy);
    stats.beachDetails += 1;
  }
  const rope = new THREE.Mesh(new THREE.BoxGeometry(20.8, 0.045, 0.045), ropeMaterial);
  rope.position.set(2.0, 0.34, 10.2);
  group.add(rope);
  stats.beachDetails += 1;

  scene.add(group);
  stats.beachDetails += 38;
  stats.waterfrontDetails += 1;
  stats.landmarks += 1;
}

function createBeachUmbrella(parent, x, z, color, postMaterial) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.55, 8), postMaterial);
  pole.position.y = 0.82;
  group.add(pole);
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.0, 0.42, 18),
    new THREE.MeshStandardMaterial({ color, roughness: 0.64, side: THREE.DoubleSide }),
  );
  canopy.position.y = 1.62;
  canopy.scale.y = 0.42;
  group.add(canopy);
  for (const ribRot of [0, Math.PI / 3, (Math.PI * 2) / 3]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.035, 0.035), postMaterial);
    rib.position.y = 1.53;
    rib.rotation.y = ribRot;
    group.add(rib);
    stats.beachDetails += 1;
  }
  parent.add(group);
  stats.beachDetails += 2;
}

function createBeachChair(parent, x, z, frameMaterial, fabricMaterial) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = range(-0.18, 0.18);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.82), fabricMaterial);
  seat.position.y = 0.28;
  group.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.92), fabricMaterial);
  back.position.set(0, 0.72, -0.42);
  back.rotation.x = -0.62;
  group.add(back);
  for (const legX of [-0.42, 0.42]) {
    for (const legZ of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.06), frameMaterial);
      leg.position.set(legX, 0.12, legZ);
      group.add(leg);
      stats.beachDetails += 1;
    }
  }
  parent.add(group);
  stats.beachDetails += 2;
}

function addDockMooringDetails(dockX, boatZ) {
  const ropeMaterial = new THREE.MeshStandardMaterial({ color: 0xd4c0a2, roughness: 0.92 });
  const cleatMaterial = new THREE.MeshStandardMaterial({ color: 0xb9b8ad, roughness: 0.5, metalness: 0.24 });
  const bollardMaterial = new THREE.MeshStandardMaterial({ color: 0x2b3031, roughness: 0.5, metalness: 0.18 });

  for (const z of [boatZ - 3.2, boatZ + 3.2]) {
    const cleat = new THREE.Group();
    cleat.position.set(dockX + 1.96, 0.47, z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.16), cleatMaterial);
    base.castShadow = true;
    cleat.add(base);
    const horn = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.07, 0.07), cleatMaterial);
    horn.position.y = 0.08;
    horn.rotation.y = 0.22;
    horn.castShadow = true;
    cleat.add(horn);
    scene.add(cleat);

    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.42, 10), bollardMaterial);
    bollard.position.set(dockX - 1.68, 0.54, z + 0.72);
    bollard.castShadow = true;
    scene.add(bollard);

    addMooringRope(new THREE.Vector3(dockX + 2.18, 0.56, z), new THREE.Vector3(dockX + 6.55, 0.56, z + (z < boatZ ? 1.05 : -1.05)), ropeMaterial);
    stats.marinaMooringDetails += 4;
    stats.waterfrontDetails += 4;
  }
}

function addMooringRope(start, end, material) {
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const length = Math.hypot(dx, dz);
  const rope = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.07, length), material);
  rope.position.set((start.x + end.x) / 2, (start.y + end.y) / 2, (start.z + end.z) / 2);
  rope.rotation.y = Math.atan2(dx, dz);
  rope.castShadow = true;
  scene.add(rope);
  stats.marinaMooringDetails += 1;
  stats.waterfrontDetails += 1;
}

function createShorelineFoam() {
  const foamMaterial = new THREE.MeshBasicMaterial({
    color: 0xdaf8f4,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  for (let x = -236; x <= 236; x += 18) {
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(range(9, 15), range(0.34, 0.72)), foamMaterial.clone());
    foam.position.set(x + range(-2.4, 2.4), 0.04, 140.8 + range(-0.35, 0.75));
    foam.rotation.x = -Math.PI / 2;
    foam.rotation.z = range(-0.1, 0.1);
    scene.add(foam);
    animatedProps.push({
      kind: "shoreFoam",
      group: foam,
      baseOpacity: foam.material.opacity,
      phase: range(0, Math.PI * 2),
    });
    stats.shorelineFoamDetails += 1;
    stats.waterfrontDetails += 1;
  }

  for (const x of [-88, -44, 0, 44, 88]) {
    for (const z of [150, 168, 186]) {
      const wake = new THREE.Mesh(new THREE.PlaneGeometry(range(2.2, 3.8), range(0.18, 0.36)), foamMaterial.clone());
      wake.position.set(x + range(-2.1, 2.1), 0.045, z + range(-0.7, 0.7));
      wake.rotation.x = -Math.PI / 2;
      wake.rotation.z = range(-0.28, 0.28);
      scene.add(wake);
      animatedProps.push({
        kind: "shoreFoam",
        group: wake,
        baseOpacity: wake.material.opacity,
        phase: range(0, Math.PI * 2),
      });
      stats.shorelineFoamDetails += 1;
      stats.waterfrontDetails += 1;
    }
  }
}

function createBoat(x, y, z, heading) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = heading;
  const hullMaterial = new THREE.MeshStandardMaterial({ color: 0xd9e5e6, roughness: 0.42, metalness: 0.05 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x315f79, roughness: 0.5 });
  const cabinMaterial = new THREE.MeshStandardMaterial({
    color: 0x9fc6d0,
    roughness: 0.22,
    transparent: true,
    opacity: 0.76,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 7.2), hullMaterial);
  hull.position.y = 0.35;
  hull.castShadow = true;
  hull.receiveShadow = true;
  group.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.4, 4), hullMaterial);
  bow.position.set(0, 0.35, 4.4);
  bow.rotation.y = Math.PI / 4;
  bow.scale.z = 0.62;
  bow.castShadow = true;
  group.add(bow);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.68, 1.6), cabinMaterial);
  cabin.position.set(0, 0.92, -0.75);
  cabin.castShadow = true;
  group.add(cabin);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.12, 6.6), trimMaterial);
  stripe.position.set(0, 0.56, 0);
  group.add(stripe);

  for (const [x, z, color] of [
    [-1.22, 3.15, 0xff3b2f],
    [1.22, 3.15, 0x4ef072],
    [0, -3.35, 0xf4f0d8],
  ]) {
    const light = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 6),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.8, roughness: 0.18 }),
    );
    light.position.set(x, 0.82, z);
    group.add(light);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 10, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false }),
    );
    glow.position.copy(light.position);
    group.add(glow);
    stats.boatNavLightDetails += 2;
    stats.waterfrontDetails += 1;
  }

  addBoatWakeDetails(group);
  scene.add(group);
  animatedProps.push({
    kind: "boat",
    group,
    baseY: y,
    phase: range(0, Math.PI * 2),
  });
  stats.waterfrontDetails += 1;
}

function addBoatWakeDetails(group) {
  const wakeMaterial = new THREE.MeshBasicMaterial({
    color: 0xdaf8f4,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const [x, z, sx, sz] of [
    [-0.88, -3.9, 1.2, 0.34],
    [0.88, -3.9, 1.2, 0.34],
    [-1.16, -2.3, 0.8, 0.24],
    [1.16, -2.3, 0.8, 0.24],
  ]) {
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.28), wakeMaterial.clone());
    wake.position.set(x, -0.13, z);
    wake.rotation.x = -Math.PI / 2;
    wake.rotation.z = x < 0 ? -0.28 : 0.28;
    wake.scale.set(sx, sz, 1);
    group.add(wake);
    animatedProps.push({
      kind: "boatWake",
      group: wake,
      baseScaleX: wake.scale.x,
      baseScaleY: wake.scale.y,
      baseOpacity: wake.material.opacity,
      phase: range(0, Math.PI * 2),
    });
    stats.boatWakeDetails += 1;
    stats.waterfrontDetails += 1;
  }

  const sternRipple = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.026, 7, 30), wakeMaterial.clone());
  sternRipple.position.set(0, -0.12, -4.25);
  sternRipple.rotation.x = Math.PI / 2;
  sternRipple.scale.set(2.2, 0.55, 1);
  group.add(sternRipple);
  animatedProps.push({
    kind: "boatWake",
    group: sternRipple,
    baseScaleX: sternRipple.scale.x,
    baseScaleY: sternRipple.scale.y,
    baseOpacity: sternRipple.material.opacity,
    phase: range(0, Math.PI * 2),
  });
  stats.boatWakeDetails += 1;
  stats.waterfrontDetails += 1;
}

function createWaterRipples() {
  const rippleMaterial = new THREE.MeshBasicMaterial({
    color: 0xa9d7de,
    transparent: true,
    opacity: 0.12,
    depthWrite: false,
  });
  for (let i = 0; i < 30; i += 1) {
    const ripple = new THREE.Mesh(new THREE.TorusGeometry(range(0.55, 1.4), 0.025, 6, 28), rippleMaterial.clone());
    ripple.position.set(range(-118, 118), 0.025, range(156, 246));
    ripple.rotation.x = Math.PI / 2;
    ripple.scale.set(range(1.2, 3.4), range(0.55, 1.25), 1);
    scene.add(ripple);
    animatedProps.push({
      kind: "waterRipple",
      group: ripple,
      baseScaleX: ripple.scale.x,
      baseScaleY: ripple.scale.y,
      phase: range(0, Math.PI * 2),
    });
    stats.waterRippleDetails += 1;
    stats.waterfrontDetails += 1;
  }
}

function createHillsAndMountains() {
  const terrain = new THREE.PlaneGeometry(520, 180, 90, 28);
  terrain.rotateX(-Math.PI / 2);
  const pos = terrain.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const ridge = Math.max(0, (Math.abs(x) - 90) / 150);
    const wave = Math.sin(x * 0.035) * 4 + Math.cos(z * 0.055) * 5;
    const height = ridge * ridge * 55 + wave * ridge;
    pos.setY(i, Math.max(0, height));
  }
  terrain.computeVertexNormals();

  const hills = new THREE.Mesh(
    terrain,
    new THREE.MeshStandardMaterial({
      color: palette.hill,
      roughness: 0.95,
      flatShading: false,
    }),
  );
  hills.position.set(0, 0, -250);
  hills.receiveShadow = true;
  scene.add(hills);

  const snowMaterial = new THREE.MeshStandardMaterial({ color: 0xe4e1d3, roughness: 0.72, flatShading: true });
  const darkBandMaterial = new THREE.MeshStandardMaterial({
    color: 0x565a52,
    roughness: 0.96,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const warmBandMaterial = new THREE.MeshStandardMaterial({
    color: 0x9b8f73,
    roughness: 0.94,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 11; i += 1) {
    const radius = range(16, 32);
    const height = range(30, 76);
    const group = new THREE.Group();
    group.position.set(range(-240, 240), 0, range(-245, -175));
    group.rotation.y = range(0, Math.PI);

    const mountain = new THREE.Mesh(
      new THREE.ConeGeometry(radius, height, 7),
      new THREE.MeshStandardMaterial({
        color: i % 2 ? palette.mountain : palette.rock,
        roughness: 0.9,
        flatShading: true,
      }),
    );
    mountain.position.y = height / 2;
    mountain.castShadow = true;
    mountain.receiveShadow = true;
    group.add(mountain);

    const capHeight = height * range(0.16, 0.24);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.31, capHeight, 7), snowMaterial);
    cap.position.y = height - capHeight / 2 + 0.04;
    cap.rotation.y = range(-0.08, 0.08);
    cap.castShadow = true;
    group.add(cap);
    stats.mountainDetails += 1;
    stats.terrainDetails += 1;

    for (const [level, width, material] of [
      [0.34, 0.7, darkBandMaterial],
      [0.52, 0.53, warmBandMaterial],
      [0.68, 0.37, darkBandMaterial],
    ]) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * (width - 0.04), radius * (width + 0.05), 0.42, 7, 1, true),
        material,
      );
      band.position.y = height * level;
      band.rotation.y = range(-0.08, 0.08);
      band.castShadow = true;
      group.add(band);
      stats.mountainDetails += 1;
      stats.terrainDetails += 1;
    }

    scene.add(group);
  }

  createMountainTrail();
  for (let i = 0; i < 46; i += 1) {
    const side = rng() > 0.48 ? -1 : 1;
    const x = side * range(74, 238);
    const z = range(-328, -170);
    createMountainPine(x, z, range(0.72, 1.35));
  }
  for (let i = 0; i < 18; i += 1) {
    const x = range(-230, 230);
    const z = range(-332, -174);
    createRockOutcrop(x, z, range(0.72, 1.55));
  }
}

function hillHeightAtWorld(x, z) {
  const localZ = z + 250;
  const ridge = Math.max(0, (Math.abs(x) - 90) / 150);
  const wave = Math.sin(x * 0.035) * 4 + Math.cos(localZ * 0.055) * 5;
  return Math.max(0, ridge * ridge * 55 + wave * ridge);
}

function createMountainTrail() {
  const material = new THREE.MeshStandardMaterial({ color: 0x9a8154, roughness: 0.96 });
  const points = [
    new THREE.Vector3(-142, 0, -165),
    new THREE.Vector3(-102, 0, -195),
    new THREE.Vector3(-126, 0, -228),
    new THREE.Vector3(-72, 0, -258),
    new THREE.Vector3(-34, 0, -292),
    new THREE.Vector3(42, 0, -318),
  ];
  for (let i = 0; i < points.length - 1; i += 1) {
    createTrailSegment(points[i], points[i + 1], material);
  }

  const railMaterial = new THREE.MeshStandardMaterial({ color: 0x6f5a43, roughness: 0.84 });
  for (const [x, z] of [
    [-134, -184],
    [-113, -214],
    [-84, -250],
    [-50, -282],
    [4, -306],
  ]) {
    createTrailGuardrail(x, z, railMaterial);
  }

  createTrailheadSign(-147, -164);
  for (const [x, z] of [
    [-132, -178],
    [-114, -202],
    [-120, -225],
    [-92, -247],
    [-62, -270],
    [-30, -292],
    [10, -306],
    [38, -316],
  ]) {
    createTrailMarker(x, z);
  }
}

function createTrailSegment(a, b, material) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const length = Math.hypot(dx, dz);
  const x = (a.x + b.x) / 2;
  const z = (a.z + b.z) / 2;
  const trail = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.08, length + 1.5), material);
  trail.position.set(x, Math.max(hillHeightAtWorld(x, z) + 0.08, 0.12), z);
  trail.rotation.y = Math.atan2(dx, dz);
  trail.receiveShadow = true;
  scene.add(trail);
  stats.terrainDetails += 1;
}

function createTrailGuardrail(x, z, material) {
  const group = new THREE.Group();
  group.position.set(x, hillHeightAtWorld(x, z), z);
  group.rotation.y = range(-0.65, 0.65);
  for (const offset of [-1.8, 1.8]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 8), material);
    post.position.set(offset, 0.55, 0);
    post.castShadow = true;
    group.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.16), material);
  rail.position.set(0, 0.94, 0);
  rail.castShadow = true;
  group.add(rail);
  scene.add(group);
  stats.terrainDetails += 3;
}

function createTrailMarker(x, z) {
  const group = new THREE.Group();
  group.position.set(x, hillHeightAtWorld(x, z), z);
  group.rotation.y = Math.atan2(-x, -z) + range(-0.28, 0.28);
  const postMaterial = new THREE.MeshStandardMaterial({ color: 0x4f3c2d, roughness: 0.82 });
  const markerMaterial = new THREE.MeshStandardMaterial({
    color: 0xf1e7bc,
    emissive: 0x4f3210,
    emissiveIntensity: 0.18,
    roughness: 0.48,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.35, 8), postMaterial);
  post.position.y = 0.68;
  post.castShadow = true;
  group.add(post);

  const marker = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.32, 0.06), markerMaterial);
  marker.position.set(0, 1.18, -0.04);
  marker.castShadow = true;
  group.add(marker);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.055, 0.07), new THREE.MeshStandardMaterial({ color: 0xc95038, roughness: 0.44 }));
  stripe.position.set(0, 1.19, -0.08);
  group.add(stripe);

  scene.add(group);
  stats.trailMarkerDetails += 3;
  stats.terrainDetails += 3;
}

function createTrailheadSign(x, z) {
  const group = new THREE.Group();
  group.position.set(x, hillHeightAtWorld(x, z), z);
  group.rotation.y = -0.62;
  const postMaterial = new THREE.MeshStandardMaterial({ color: 0x4b3829, roughness: 0.86 });
  for (const px of [-0.92, 0.92]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 1.85, 8), postMaterial);
    post.position.set(px, 0.9, 0);
    post.castShadow = true;
    group.add(post);
  }
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.72, 0.12), createRunwayTextMaterial("TRAIL", "#f4e5b9", "#392819"));
  sign.position.y = 1.48;
  sign.castShadow = true;
  group.add(sign);
  scene.add(group);
  stats.trailMarkerDetails += 3;
  stats.terrainDetails += 3;
}

function createMountainPine(x, z, scale) {
  const group = new THREE.Group();
  group.position.set(x, hillHeightAtWorld(x, z), z);
  group.rotation.y = range(0, Math.PI * 2);
  group.scale.setScalar(scale);

  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x5f4632, roughness: 0.92 });
  const needleMaterial = new THREE.MeshStandardMaterial({ color: rng() > 0.5 ? 0x2f5639 : 0x385f3c, roughness: 0.9 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.0, 8), trunkMaterial);
  trunk.position.y = 1.0;
  trunk.castShadow = true;
  group.add(trunk);

  for (let i = 0; i < 3; i += 1) {
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.95 - i * 0.18, 2.2 - i * 0.25, 8), needleMaterial);
    crown.position.y = 2.0 + i * 0.72;
    crown.castShadow = true;
    group.add(crown);
  }
  scene.add(group);
  stats.terrainDetails += 4;
}

function createRockOutcrop(x, z, scale) {
  const group = new THREE.Group();
  group.position.set(x, hillHeightAtWorld(x, z) + 0.08, z);
  const rockMaterial = new THREE.MeshStandardMaterial({ color: 0x6d6d62, roughness: 0.94, flatShading: true });
  const rockCount = Math.floor(range(3, 6));
  for (let i = 0; i < rockCount; i += 1) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(range(0.55, 1.25) * scale, 0), rockMaterial);
    rock.position.set(range(-1.8, 1.8) * scale, range(0.18, 0.58) * scale, range(-1.4, 1.4) * scale);
    rock.scale.set(range(1.0, 1.8), range(0.48, 0.95), range(0.8, 1.45));
    rock.rotation.set(range(-0.3, 0.3), range(0, Math.PI), range(-0.2, 0.2));
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
    stats.terrainDetails += 1;
  }
  scene.add(group);
}

function createDriveableRamps() {
  createRamp(-18, -112, 0.22, 32, 12, 3.8);
  createRamp(124, 12, -0.18, 28, 14, 3.2);
  createRamp(-116, 76, 0.16, 36, 16, 3.4);
}

function createRamp(x, z, angle, length, width, height) {
  const geometry = new THREE.BoxGeometry(width, height, length);
  const material = new THREE.MeshStandardMaterial({ color: palette.dryGrass, roughness: 0.9 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, height / 2, z);
  mesh.rotation.x = angle;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);

  const body = new CANNON.Body({ mass: 0, material: groundMaterial });
  body.addShape(new CANNON.Box(new CANNON.Vec3(width / 2, height / 2, length / 2)));
  body.position.set(x, height / 2, z);
  body.quaternion.setFromEuler(angle, 0, 0);
  body.userData = { type: "ramp" };
  world.addBody(body);
}

function createStreetFurniture() {
  const roadPositions = [-80, -40, 0, 40, 80];
  for (const road of roadPositions) {
    for (let along = -104; along <= 104; along += 24) {
      createStreetLight(road + 7.8, along, 0);
      createStreetLight(along, road - 7.8, Math.PI / 2);
      if (rng() > 0.44) createPalm(road - 12, along + range(-3, 3));
      if (rng() > 0.52) createSign(along + range(-3, 3), road + 12, Math.PI / 2);
    }
  }

  createBillboard(-72, 0.4, -18, "cyan");
  createBillboard(68, 0.4, 22, "pink");
  createBillboard(6, 0.4, -94, "gold");
  createTrafficSignals(roadPositions);
  createRegulatorySigns(roadPositions);
  createUrbanProps();
  createBridge();
}

function createUrbanProps() {
  const roadPositions = [-80, -40, 0, 40, 80];
  const shelterSpots = [
    [0, -94, 0],
    [47, 87, Math.PI],
    [-87, 31, Math.PI / 2],
    [87, -47, -Math.PI / 2],
  ];

  for (const [x, z, rotation] of shelterSpots) {
    createBusShelter(x, z, rotation);
  }

  createBikeRack(2.8, -96.2, 0);
  createBikeRack(-2.2, -97.8, Math.PI / 2);
  createBikeRack(44.2, 89.2, Math.PI);
  createBikeRack(-89.2, 28.0, Math.PI / 2);
  createBikeRack(89.2, -44.0, -Math.PI / 2);
  createBench(-4.2, -94.6, 0);
  createHydrant(4.4, -93.8);
  createTrashCan(5.6, -95.2);
  createMailbox(-6.2, -94.4, 0);
  createTrafficCone(2.8, -88.8);
  createStreetClutterCluster(-8.4, -96.8);
  createWindLitterPatch(-1.8, -91.8);
  createStreetVendorCart(-3.8, -99.2, 0.08);
  createTransitStopQueue(-1.25, -98.4, -0.08);
  createHospitalEntrance(23.4, -56.6, Math.PI / 2);
  createFireStation(124.5, -56.6, Math.PI / 2);
  createMotelStrip(124.5, -24.5, Math.PI / 2);
  createPolicePrecinct(124.5, 48.5, Math.PI / 2);
  createImpoundYard(124.5, 93.0, Math.PI / 2);
  createCivicPlaza(-124.5, 48.5, -Math.PI / 2);
  createBankBranch(-124.5, 8.5, -Math.PI / 2);
  createSuburbanBlock(-124.5, -40.5, -Math.PI / 2);
  createIndustrialYard(-124.5, -88.5, -Math.PI / 2);
  createRailSpur(-124.5, -121.5, -Math.PI / 2);
  createCityPark(42, 116, 0);
  createStormDrainChannel(-42, 118, 0);
  createWeaponRange(42, -124, 0);

  for (const road of roadPositions) {
    for (let along = -96; along <= 96; along += 32) {
      createHydrant(road + 10.2, along + range(-3, 3));
      createTrashCan(road - 10.2, along + range(-2, 2));
      if (Math.abs(along) % 64 === 0) createBench(road - 11.4, along + 6, Math.PI / 2);
      if (rng() > 0.45) createMailbox(along + range(-2, 2), road + 10.4, Math.PI / 2);
      if (rng() > 0.62) createTrafficCone(road + 4.8, along + range(-2.5, 2.5));
    }
  }

  for (const road of roadPositions) {
    for (let along = -88; along <= 88; along += 24) {
      createParkingMeter(road + 8.9, along, 0);
      createParkingMeter(along, road - 8.9, Math.PI / 2);
    }
  }
}

function createTransitStopQueue(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  const skinMaterials = [
    new THREE.MeshStandardMaterial({ color: 0xb98764, roughness: 0.72 }),
    new THREE.MeshStandardMaterial({ color: 0x8d5f44, roughness: 0.74 }),
    new THREE.MeshStandardMaterial({ color: 0xd1a17a, roughness: 0.7 }),
    new THREE.MeshStandardMaterial({ color: 0x6f4a36, roughness: 0.76 }),
  ];
  const clothing = [
    new THREE.MeshStandardMaterial({ color: 0x315f79, roughness: 0.76 }),
    new THREE.MeshStandardMaterial({ color: 0x8c4f62, roughness: 0.78 }),
    new THREE.MeshStandardMaterial({ color: 0x3e6b42, roughness: 0.74 }),
    new THREE.MeshStandardMaterial({ color: 0xc08f3f, roughness: 0.72 }),
  ];
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x171c1e, roughness: 0.76 });
  const bagMaterial = new THREE.MeshStandardMaterial({ color: 0x6f533f, roughness: 0.8 });
  const suitcaseMaterial = new THREE.MeshStandardMaterial({ color: 0x253542, roughness: 0.62, metalness: 0.08 });
  const phoneMaterial = new THREE.MeshStandardMaterial({ color: 0x101416, roughness: 0.38, metalness: 0.18 });

  const positions = [
    [-0.88, 0.06],
    [-0.26, 0.34],
    [0.42, 0.02],
    [1.02, 0.28],
  ];
  positions.forEach(([px, pz], index) => {
    const rider = new THREE.Group();
    rider.position.set(px, 0, pz);
    rider.rotation.y = index % 2 === 0 ? 0.1 : -0.16;

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.22), darkMaterial);
    legs.position.y = 0.26;
    legs.castShadow = true;
    rider.add(legs);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.72, 10), clothing[index % clothing.length]);
    torso.position.y = 0.84;
    torso.castShadow = true;
    rider.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), skinMaterials[index % skinMaterials.length]);
    head.position.y = 1.32;
    head.castShadow = true;
    rider.add(head);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.1), clothing[index % clothing.length]);
    arm.position.set(0.25, 0.86, 0.08);
    arm.rotation.x = -0.35;
    arm.rotation.z = index % 2 === 0 ? -0.18 : 0.1;
    arm.castShadow = true;
    rider.add(arm);

    if (index === 0 || index === 2) {
      const phone = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.025), phoneMaterial);
      phone.position.set(0.31, 0.98, 0.21);
      phone.rotation.x = -0.2;
      rider.add(phone);
      stats.transitQueueDetails += 1;
    }

    if (index === 1) {
      const tote = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.34, 0.12), bagMaterial);
      tote.position.set(-0.3, 0.62, 0.02);
      tote.castShadow = true;
      rider.add(tote);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 6, 14), darkMaterial);
      handle.position.set(-0.3, 0.84, 0.02);
      handle.rotation.x = Math.PI / 2;
      rider.add(handle);
      stats.transitQueueDetails += 2;
    }

    group.add(rider);
    stats.transitQueueDetails += 5;
    stats.pedestrianDetails += 5;
  });

  const suitcase = new THREE.Group();
  suitcase.position.set(0.74, 0, -0.42);
  const caseBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.55, 0.22), suitcaseMaterial);
  caseBody.position.y = 0.38;
  caseBody.castShadow = true;
  suitcase.add(caseBody);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.055), darkMaterial);
  handle.position.y = 0.72;
  suitcase.add(handle);
  for (const wx of [-0.12, 0.12]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.035, 8), darkMaterial);
    wheel.position.set(wx, 0.09, 0.12);
    wheel.rotation.z = Math.PI / 2;
    suitcase.add(wheel);
  }
  group.add(suitcase);

  const queuePostMaterial = new THREE.MeshStandardMaterial({ color: 0x343c3e, roughness: 0.48, metalness: 0.24 });
  for (const px of [-1.18, 1.25]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.92, 8), queuePostMaterial);
    post.position.set(px, 0.46, -0.7);
    post.castShadow = true;
    group.add(post);
  }
  const rope = new THREE.Mesh(new THREE.BoxGeometry(2.43, 0.045, 0.045), new THREE.MeshStandardMaterial({ color: 0xe0c25e, roughness: 0.54 }));
  rope.position.set(0.04, 0.78, -0.7);
  group.add(rope);

  scene.add(group);
  stats.transitQueueDetails += 7;
  stats.pedestrianAccessoryDetails += 5;
  stats.urbanProps += 1;
}

function createHospitalEntrance(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const facadeMaterial = new THREE.MeshStandardMaterial({ color: 0xd7ddd8, roughness: 0.68, metalness: 0.03 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x242b2d, roughness: 0.48, metalness: 0.12 });
  const redMaterial = new THREE.MeshStandardMaterial({
    color: 0xc9342f,
    emissive: 0x5f0908,
    emissiveIntensity: 0.38,
    roughness: 0.34,
  });
  const yellowMaterial = new THREE.MeshStandardMaterial({ color: 0xd8b33e, roughness: 0.54 });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x8fc7d1,
    emissive: 0x09191d,
    roughness: 0.16,
    metalness: 0.04,
    transparent: true,
    opacity: 0.62,
  });
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x6f797a, roughness: 0.44, metalness: 0.26 });
  const rubberMaterial = new THREE.MeshStandardMaterial({ color: 0x171b1c, roughness: 0.76 });
  const sheetMaterial = new THREE.MeshStandardMaterial({ color: 0xf4efe2, roughness: 0.62 });

  const facade = new THREE.Mesh(new THREE.BoxGeometry(9.8, 5.25, 0.42), facadeMaterial);
  facade.position.set(0, 2.62, 0.18);
  facade.castShadow = true;
  facade.receiveShadow = true;
  group.add(facade);

  const base = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.34, 0.58), trimMaterial);
  base.position.set(0, 0.28, -0.05);
  base.castShadow = true;
  group.add(base);

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.92, 0.18), trimMaterial);
  signBack.position.set(0.32, 4.42, -0.12);
  signBack.castShadow = true;
  group.add(signBack);

  const emergencySign = new THREE.Mesh(new THREE.PlaneGeometry(7.18, 0.72), createHospitalSignMaterial());
  emergencySign.position.set(0.32, 4.42, -0.22);
  emergencySign.rotation.y = Math.PI;
  emergencySign.scale.x = -1;
  group.add(emergencySign);

  const crossPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.35), createHospitalCrossMaterial("ER"));
  crossPanel.position.set(-4.18, 4.36, -0.23);
  crossPanel.rotation.y = Math.PI;
  crossPanel.scale.x = -1;
  group.add(crossPanel);

  for (const side of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.08, 2.18, 0.08), glassMaterial);
    door.position.set(side * 0.58, 1.45, -0.18);
    door.castShadow = true;
    group.add(door);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.62, 0.055), metalMaterial);
    handle.position.set(side * 0.14, 1.48, -0.26);
    group.add(handle);

    const redFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.34, 0.12), redMaterial);
    redFrame.position.set(side * 1.18, 1.45, -0.18);
    group.add(redFrame);
    stats.hospitalDetails += 3;
  }

  const doorwayHeader = new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.22, 0.16), redMaterial);
  doorwayHeader.position.set(0, 2.62, -0.18);
  group.add(doorwayHeader);

  const directory = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.12), createHospitalDirectoryMaterial());
  directory.position.set(3.82, 2.42, -0.23);
  directory.rotation.y = Math.PI;
  directory.scale.x = -1;
  group.add(directory);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.26, 3.1), trimMaterial);
  canopy.position.set(0, 3.33, -1.48);
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  group.add(canopy);

  const canopyFace = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.42, 0.16), redMaterial);
  canopyFace.position.set(0, 3.12, -3.02);
  group.add(canopyFace);

  const canopyLabel = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.54), createHospitalCanopyMaterial());
  canopyLabel.position.set(0, 3.13, -3.105);
  canopyLabel.rotation.y = Math.PI;
  canopyLabel.scale.x = -1;
  group.add(canopyLabel);

  const lightMaterial = new THREE.MeshStandardMaterial({
    color: 0xffe7b4,
    emissive: 0xffc46b,
    emissiveIntensity: 1.45,
    roughness: 0.2,
  });
  for (const lightX of [-3.1, -1.05, 1.05, 3.1]) {
    const underLight = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), lightMaterial);
    underLight.position.set(lightX, 3.12, -1.45);
    group.add(underLight);
    stats.hospitalDetails += 1;
  }

  for (const supportX of [-4.35, 4.35]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.08, 12), metalMaterial);
    post.position.set(supportX, 1.64, -2.76);
    post.castShadow = true;
    group.add(post);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 8),
      new THREE.MeshStandardMaterial({
        color: 0xff463b,
        emissive: 0xff241c,
        emissiveIntensity: 1.4,
        roughness: 0.18,
      }),
    );
    beacon.position.set(supportX * 0.92, 3.42, -3.03);
    group.add(beacon);
    animatedProps.push({
      kind: "hospitalBeacon",
      material: beacon.material,
      baseIntensity: 1.2,
      phase: supportX > 0 ? 0 : Math.PI,
    });
    stats.hospitalDetails += 2;
  }

  const bayPad = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.035, 7.2), new THREE.MeshStandardMaterial({ color: 0x505959, roughness: 0.82 }));
  bayPad.position.set(0, 0.07, -5.65);
  bayPad.receiveShadow = true;
  group.add(bayPad);

  const bayMarking = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 1.5), createHospitalBayMarkingMaterial());
  bayMarking.position.set(0, 0.096, -5.62);
  bayMarking.rotation.x = -Math.PI / 2;
  group.add(bayMarking);

  for (const sideX of [-4.05, 4.05]) {
    const laneLine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 6.1), yellowMaterial);
    laneLine.position.set(sideX, 0.125, -5.66);
    group.add(laneLine);
    stats.hospitalDetails += 1;
  }
  for (const lineZ of [-3.5, -7.35]) {
    const stopLine = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.045, 0.18), yellowMaterial);
    stopLine.position.set(0, 0.13, lineZ);
    group.add(stopLine);
    stats.hospitalDetails += 1;
  }
  for (const arrowX of [-2.15, 2.15]) {
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.15, 3), redMaterial);
    arrow.position.set(arrowX, 0.15, -4.05);
    arrow.rotation.set(Math.PI / 2, 0, Math.PI);
    group.add(arrow);
    stats.hospitalDetails += 1;
  }

  for (const bollardX of [-4.1, -2.85, 2.85, 4.1]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.88, 12), yellowMaterial);
    bollard.position.set(bollardX, 0.52, -2.92);
    bollard.castShadow = true;
    group.add(bollard);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.34), trimMaterial);
    cap.position.set(bollardX, 0.98, -2.92);
    group.add(cap);
    stats.hospitalDetails += 2;
  }

  const gurney = new THREE.Group();
  gurney.position.set(2.35, 0, -1.55);
  gurney.rotation.y = -0.18;
  const cot = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 0.58), metalMaterial);
  cot.position.y = 0.72;
  cot.castShadow = true;
  gurney.add(cot);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 0.52), sheetMaterial);
  mattress.position.y = 0.9;
  mattress.castShadow = true;
  gurney.add(mattress);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.055, 0.06), redMaterial);
    rail.position.set(0, 1.05, side * 0.34);
    gurney.add(rail);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.66, 8), metalMaterial);
    leg.position.set(side * 0.54, 0.42, side * 0.21);
    leg.rotation.z = side * 0.18;
    gurney.add(leg);
    stats.hospitalDetails += 2;
  }
  for (const gx of [-0.62, 0.62]) {
    for (const gz of [-0.28, 0.28]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 10), rubberMaterial);
      wheel.position.set(gx, 0.12, gz);
      wheel.rotation.x = Math.PI / 2;
      gurney.add(wheel);
      stats.hospitalDetails += 1;
    }
  }
  group.add(gurney);

  const supplyGroup = new THREE.Group();
  supplyGroup.position.set(-3.12, 0, -1.42);
  for (const [offsetX, height, color] of [
    [-0.28, 0.92, 0x79b1b8],
    [0.1, 0.74, 0xbfd0ce],
  ]) {
    const cylinder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, height, 12),
      new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.18 }),
    );
    cylinder.position.set(offsetX, height / 2, 0);
    cylinder.castShadow = true;
    supplyGroup.add(cylinder);
    stats.hospitalDetails += 1;
  }
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.38, 0.44), redMaterial);
  crate.position.set(0.38, 0.24, 0.02);
  crate.castShadow = true;
  supplyGroup.add(crate);
  group.add(supplyGroup);

  scene.add(group);
  const collisionCenter = new THREE.Vector3(0, 1.45, -0.24)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
    .add(new THREE.Vector3(x, 0, z));
  addStaticCollisionBox(collisionCenter, new CANNON.Vec3(5.05, 1.45, 0.38), rotationY, "hospitalEntrance");

  stats.hospitalDetails += 45;
  stats.urbanProps += 1;
  stats.landmarks += 1;
}

function createFireStation(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const brickMaterial = new THREE.MeshStandardMaterial({ color: 0x9a3d32, roughness: 0.78 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x232a2c, roughness: 0.48, metalness: 0.12 });
  const doorMaterial = new THREE.MeshStandardMaterial({ color: 0xd7d4c5, roughness: 0.55, metalness: 0.08 });
  const redMaterial = new THREE.MeshStandardMaterial({
    color: 0xc9362f,
    emissive: 0x4e0705,
    emissiveIntensity: 0.24,
    roughness: 0.36,
  });
  const brassMaterial = new THREE.MeshStandardMaterial({ color: 0xc49b45, roughness: 0.32, metalness: 0.34 });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x91bdc8,
    emissive: 0x081417,
    roughness: 0.18,
    metalness: 0.04,
    transparent: true,
    opacity: 0.58,
  });
  const hoseMaterial = new THREE.MeshStandardMaterial({ color: 0xc1a263, roughness: 0.82 });
  const yellowMaterial = new THREE.MeshStandardMaterial({ color: 0xdabb3e, roughness: 0.52 });

  const facade = new THREE.Mesh(new THREE.BoxGeometry(10.8, 5.35, 0.5), brickMaterial);
  facade.position.set(0, 2.68, 0.18);
  facade.castShadow = true;
  facade.receiveShadow = true;
  group.add(facade);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.48, 0.84), trimMaterial);
  roofCap.position.set(0, 5.45, 0.04);
  roofCap.castShadow = true;
  group.add(roofCap);

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.82, 0.18), trimMaterial);
  signBack.position.set(0, 4.55, -0.18);
  group.add(signBack);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.24, 0.62), createFireStationSignMaterial());
  sign.position.set(0, 4.55, -0.285);
  sign.rotation.y = Math.PI;
  sign.scale.x = -1;
  group.add(sign);

  for (const bayX of [-2.52, 2.52]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(3.48, 2.82, 0.14), doorMaterial);
    door.position.set(bayX, 1.62, -0.18);
    door.castShadow = true;
    group.add(door);
    for (let y = 0.64; y <= 2.58; y += 0.48) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.045, 0.04), trimMaterial);
      seam.position.set(bayX, y, -0.27);
      group.add(seam);
      stats.fireStationDetails += 1;
    }
    for (const windowX of [-0.8, 0, 0.8]) {
      const window = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.05), glassMaterial);
      window.position.set(bayX + windowX, 2.42, -0.3);
      group.add(window);
      stats.fireStationDetails += 1;
    }
    const bayNumber = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.42), createFireBayNumberMaterial(bayX < 0 ? "1" : "2"));
    bayNumber.position.set(bayX, 3.18, -0.3);
    bayNumber.rotation.y = Math.PI;
    bayNumber.scale.x = -1;
    group.add(bayNumber);
    stats.fireStationDetails += 6;
  }

  for (const lampX of [-5.05, 5.05]) {
    const sconce = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.7, 0.16), brassMaterial);
    sconce.position.set(lampX, 3.05, -0.24);
    group.add(sconce);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0xffe1a0, emissive: 0xffb355, emissiveIntensity: 1.3, roughness: 0.18 }),
    );
    bulb.position.set(lampX, 2.62, -0.35);
    group.add(bulb);
    stats.fireStationDetails += 2;
  }

  const apron = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.04, 7.4), new THREE.MeshStandardMaterial({ color: 0x505957, roughness: 0.84 }));
  apron.position.set(0, 0.08, -5.05);
  apron.receiveShadow = true;
  group.add(apron);
  const keepClear = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.34), createFireStationApronMaterial());
  keepClear.position.set(0, 0.112, -5.42);
  keepClear.rotation.x = -Math.PI / 2;
  group.add(keepClear);

  for (const bayX of [-2.52, 2.52]) {
    for (const lineX of [-1.72, 1.72]) {
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 6.3), yellowMaterial);
      line.position.set(bayX + lineX, 0.14, -5.0);
      group.add(line);
      stats.fireStationDetails += 1;
    }
  }

  const lockerGroup = new THREE.Group();
  lockerGroup.position.set(-4.8, 0, -1.18);
  for (let i = 0; i < 3; i += 1) {
    const locker = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 0.36), trimMaterial);
    locker.position.set(0, 0.82, i * 0.46);
    locker.castShadow = true;
    lockerGroup.add(locker);
    const coat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.7, 0.08), redMaterial);
    coat.position.set(0, 0.82, i * 0.46 - 0.22);
    lockerGroup.add(coat);
    stats.fireStationDetails += 2;
  }
  group.add(lockerGroup);

  const hoseRack = new THREE.Group();
  hoseRack.position.set(4.72, 0, -1.25);
  const rackPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.3, 0.16), trimMaterial);
  rackPost.position.y = 0.78;
  rackPost.castShadow = true;
  hoseRack.add(rackPost);
  for (const y of [0.56, 0.86, 1.16]) {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 24), hoseMaterial);
    coil.position.set(0, y, 0);
    coil.rotation.y = Math.PI / 2;
    hoseRack.add(coil);
    stats.fireStationDetails += 1;
  }
  group.add(hoseRack);

  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 4.3, 8), brassMaterial);
  flagPole.position.set(-5.35, 2.18, -2.9);
  group.add(flagPole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 1.15), redMaterial);
  flag.position.set(-5.34, 3.58, -2.32);
  group.add(flag);

  scene.add(group);
  const collisionCenter = new THREE.Vector3(0, 1.5, -0.24)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
    .add(new THREE.Vector3(x, 0, z));
  addStaticCollisionBox(collisionCenter, new CANNON.Vec3(5.55, 1.5, 0.42), rotationY, "fireStation");

  stats.fireStationDetails += 32;
  stats.urbanProps += 1;
  stats.landmarks += 1;
}

function createPolicePrecinct(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const stoneMaterial = new THREE.MeshStandardMaterial({ color: 0x59646a, roughness: 0.72, metalness: 0.04 });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x151b1f, roughness: 0.5, metalness: 0.16 });
  const blueMaterial = new THREE.MeshStandardMaterial({
    color: 0x1f3f68,
    emissive: 0x061222,
    emissiveIntensity: 0.22,
    roughness: 0.42,
  });
  const brassMaterial = new THREE.MeshStandardMaterial({ color: 0xc6a04c, roughness: 0.34, metalness: 0.35 });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x85b7c6,
    emissive: 0x081419,
    roughness: 0.18,
    metalness: 0.04,
    transparent: true,
    opacity: 0.58,
  });
  const yellowMaterial = new THREE.MeshStandardMaterial({ color: 0xd9bc43, roughness: 0.52 });
  const whiteMaterial = new THREE.MeshStandardMaterial({ color: 0xf1eee0, roughness: 0.46, metalness: 0.04 });

  const facade = new THREE.Mesh(new THREE.BoxGeometry(11.6, 5.6, 0.55), stoneMaterial);
  facade.position.set(0, 2.8, 0.2);
  facade.castShadow = true;
  facade.receiveShadow = true;
  group.add(facade);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(12.1, 0.44, 0.9), darkMaterial);
  cap.position.set(0, 5.64, 0.04);
  cap.castShadow = true;
  group.add(cap);

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.9, 0.18), darkMaterial);
  signBack.position.set(0, 4.72, -0.2);
  group.add(signBack);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.42, 0.68), createPolicePrecinctSignMaterial());
  sign.position.set(0, 4.72, -0.31);
  sign.rotation.y = Math.PI;
  sign.scale.x = -1;
  group.add(sign);

  const badge = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.12), createPoliceBadgeMaterial());
  badge.position.set(-4.96, 4.68, -0.32);
  badge.rotation.y = Math.PI;
  badge.scale.x = -1;
  group.add(badge);

  const entranceFrame = new THREE.Mesh(new THREE.BoxGeometry(2.32, 3.0, 0.18), darkMaterial);
  entranceFrame.position.set(-3.45, 1.7, -0.2);
  group.add(entranceFrame);
  for (const side of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.28, 0.08), glassMaterial);
    door.position.set(-3.45 + side * 0.42, 1.4, -0.32);
    door.castShadow = true;
    group.add(door);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.52, 0.055), brassMaterial);
    handle.position.set(-3.45 + side * 0.14, 1.42, -0.39);
    group.add(handle);
    stats.policePrecinctDetails += 2;
  }

  const deskWindow = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.8, 0.08), glassMaterial);
  deskWindow.position.set(-0.8, 2.48, -0.32);
  group.add(deskWindow);
  const serviceLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.38), createPoliceSmallLabelMaterial("REPORTS"));
  serviceLabel.position.set(-0.8, 1.88, -0.33);
  serviceLabel.rotation.y = Math.PI;
  serviceLabel.scale.x = -1;
  group.add(serviceLabel);

  for (const bayX of [2.2, 4.55]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.82, 2.6, 0.12), blueMaterial);
    door.position.set(bayX, 1.52, -0.22);
    door.castShadow = true;
    group.add(door);
    for (let y = 0.54; y <= 2.5; y += 0.48) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.04, 0.04), whiteMaterial);
      seam.position.set(bayX, y, -0.3);
      group.add(seam);
      stats.policePrecinctDetails += 1;
    }
    const sallyLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.34), createPoliceSmallLabelMaterial(bayX < 3 ? "SALLY 1" : "SALLY 2"));
    sallyLabel.position.set(bayX, 3.1, -0.32);
    sallyLabel.rotation.y = Math.PI;
    sallyLabel.scale.x = -1;
    group.add(sallyLabel);
    stats.policePrecinctDetails += 5;
  }

  const apron = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.04, 7.3), new THREE.MeshStandardMaterial({ color: 0x4e5658, roughness: 0.84 }));
  apron.position.set(0, 0.08, -5.0);
  apron.receiveShadow = true;
  group.add(apron);
  const apronText = new THREE.Mesh(new THREE.PlaneGeometry(7.0, 1.26), createPoliceApronMaterial());
  apronText.position.set(1.55, 0.112, -5.42);
  apronText.rotation.x = -Math.PI / 2;
  group.add(apronText);

  for (const xLine of [-4.8, -2.5, -0.2, 2.1, 4.4]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 6.2), yellowMaterial);
    line.position.set(xLine, 0.14, -5.0);
    group.add(line);
    stats.policePrecinctDetails += 1;
  }

  const cruiser = createPrecinctCruiserVisual();
  cruiser.position.set(-2.72, 0.68, -5.2);
  cruiser.rotation.y = Math.PI / 2 + 0.02;
  cruiser.scale.setScalar(0.92);
  group.add(cruiser);
  stats.policePrecinctDetails += 12;

  const evidenceTable = new THREE.Group();
  evidenceTable.position.set(4.9, 0, -1.25);
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.12, 0.54), darkMaterial);
  tableTop.position.y = 0.74;
  evidenceTable.add(tableTop);
  for (const [ex, ez] of [
    [-0.46, -0.18],
    [0.46, -0.18],
    [-0.46, 0.18],
    [0.46, 0.18],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.08), darkMaterial);
    leg.position.set(ex, 0.36, ez);
    evidenceTable.add(leg);
  }
  for (const [ex, label] of [
    [-0.32, "A17"],
    [0.18, "B09"],
  ]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.25, 0.3), new THREE.MeshStandardMaterial({ color: 0xc3aa73, roughness: 0.74 }));
    box.position.set(ex, 0.94, -0.04);
    evidenceTable.add(box);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.14), createPoliceSmallLabelMaterial(label));
    tag.position.set(ex, 0.96, -0.2);
    tag.rotation.y = Math.PI;
    tag.scale.x = -1;
    evidenceTable.add(tag);
    stats.policePrecinctDetails += 2;
  }
  group.add(evidenceTable);

  for (const bx of [-5.0, -4.2, 5.15]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.82, 12), yellowMaterial);
    bollard.position.set(bx, 0.5, -2.25);
    bollard.castShadow = true;
    group.add(bollard);
    stats.policePrecinctDetails += 1;
  }

  const cameraPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.2, 8), darkMaterial);
  cameraPole.position.set(5.48, 1.22, -2.9);
  group.add(cameraPole);
  const cameraBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.24), whiteMaterial);
  cameraBox.position.set(5.34, 2.36, -2.65);
  cameraBox.rotation.y = -0.36;
  group.add(cameraBox);

  scene.add(group);
  const collisionCenter = new THREE.Vector3(0, 1.5, -0.24)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
    .add(new THREE.Vector3(x, 0, z));
  addStaticCollisionBox(collisionCenter, new CANNON.Vec3(5.9, 1.5, 0.42), rotationY, "policePrecinct");

  stats.policePrecinctDetails += 42;
  stats.urbanProps += 1;
  stats.landmarks += 1;
}

function createCivicPlaza(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const limestoneMaterial = new THREE.MeshStandardMaterial({ color: 0xc9c1ae, roughness: 0.74, metalness: 0.04 });
  const shadowStoneMaterial = new THREE.MeshStandardMaterial({ color: 0x6d7069, roughness: 0.72, metalness: 0.06 });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x22282a, roughness: 0.52, metalness: 0.18 });
  const brassMaterial = new THREE.MeshStandardMaterial({ color: 0xb99a4d, roughness: 0.34, metalness: 0.38 });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x8fb7c2,
    emissive: 0x071319,
    roughness: 0.22,
    metalness: 0.06,
    transparent: true,
    opacity: 0.62,
  });
  const plazaMaterial = new THREE.MeshStandardMaterial({ color: 0x7f8580, roughness: 0.86 });
  const planterMaterial = new THREE.MeshStandardMaterial({ color: 0x566157, roughness: 0.78 });
  const hedgeMaterial = new THREE.MeshStandardMaterial({ color: 0x315d39, roughness: 0.88 });
  const waterMaterial = new THREE.MeshBasicMaterial({
    color: 0x8ad7e8,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });

  const plaza = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.06, 10.4), plazaMaterial);
  plaza.position.set(0, 0.07, -4.45);
  plaza.receiveShadow = true;
  group.add(plaza);

  const facade = new THREE.Mesh(new THREE.BoxGeometry(14.2, 6.25, 0.72), limestoneMaterial);
  facade.position.set(0, 3.12, 0.22);
  facade.castShadow = true;
  facade.receiveShadow = true;
  group.add(facade);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(15.0, 0.5, 1.02), darkMaterial);
  roofCap.position.set(0, 6.38, 0.02);
  roofCap.castShadow = true;
  group.add(roofCap);

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(6.7, 0.82, 0.18), darkMaterial);
  signBack.position.set(0, 5.32, -0.22);
  group.add(signBack);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.36, 0.62), createCivicHallSignMaterial());
  sign.position.set(0, 5.32, -0.34);
  sign.rotation.y = Math.PI;
  sign.scale.x = -1;
  group.add(sign);

  const seal = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.35), createCivicPlazaSealMaterial());
  seal.position.set(0, 0.112, -6.18);
  seal.rotation.x = -Math.PI / 2;
  group.add(seal);

  for (const columnX of [-5.4, -2.7, 0, 2.7, 5.4]) {
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 4.2, 16), limestoneMaterial);
    column.position.set(columnX, 2.55, -0.36);
    column.castShadow = true;
    group.add(column);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.38, 0.72), shadowStoneMaterial);
    plinth.position.set(columnX, 0.38, -0.36);
    group.add(plinth);
    const capital = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.32, 0.72), shadowStoneMaterial);
    capital.position.set(columnX, 4.74, -0.36);
    group.add(capital);
    stats.civicPlazaDetails += 3;
  }

  for (const floor of [2.35, 3.78]) {
    for (const windowX of [-5.9, -4.3, -1.45, 1.45, 4.3, 5.9]) {
      const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.82, 0.1), darkMaterial);
      windowFrame.position.set(windowX, floor, -0.28);
      group.add(windowFrame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.6, 0.06), glassMaterial);
      pane.position.set(windowX, floor, -0.36);
      group.add(pane);
      stats.civicPlazaDetails += 2;
    }
  }

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.62, 0.18), darkMaterial);
  doorFrame.position.set(0, 1.55, -0.28);
  group.add(doorFrame);
  for (const side of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.08, 0.08), glassMaterial);
    door.position.set(side * 0.42, 1.38, -0.38);
    group.add(door);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.52, 0.055), brassMaterial);
    handle.position.set(side * 0.16, 1.36, -0.45);
    group.add(handle);
    stats.civicPlazaDetails += 2;
  }

  const directory = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 1.18), createCivicDirectoryMaterial());
  directory.position.set(-4.62, 1.85, -0.38);
  directory.rotation.y = Math.PI;
  directory.scale.x = -1;
  group.add(directory);

  const noticeBoard = new THREE.Group();
  noticeBoard.position.set(5.95, 0, -2.15);
  const noticePostMaterial = new THREE.MeshStandardMaterial({ color: 0x30383a, roughness: 0.58, metalness: 0.12 });
  for (const postX of [-0.64, 0.64]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.82, 0.08), noticePostMaterial);
    post.position.set(postX, 0.94, 0);
    noticeBoard.add(post);
  }
  const noticeFrame = new THREE.Mesh(new THREE.BoxGeometry(1.68, 1.12, 0.1), darkMaterial);
  noticeFrame.position.set(0, 1.48, -0.05);
  noticeBoard.add(noticeFrame);
  const notice = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.95), createCivicNoticeMaterial());
  notice.position.set(0, 1.48, -0.12);
  notice.rotation.y = Math.PI;
  notice.scale.x = -1;
  noticeBoard.add(notice);
  group.add(noticeBoard);
  stats.civicPlazaDetails += 6;

  for (let i = 0; i < 4; i += 1) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.8 + i * 0.6, 0.22, 0.56), shadowStoneMaterial);
    step.position.set(0, 0.13 + i * 0.06, -1.05 - i * 0.46);
    step.castShadow = true;
    step.receiveShadow = true;
    group.add(step);
    stats.civicPlazaDetails += 1;
  }

  const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 4.9), shadowStoneMaterial);
  ramp.position.set(-6.55, 0.18, -3.15);
  ramp.rotation.x = -0.055;
  ramp.receiveShadow = true;
  group.add(ramp);
  for (const railX of [-7.18, -5.92]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 4.55), brassMaterial);
    rail.position.set(railX, 0.8, -3.15);
    group.add(rail);
    for (const postZ of [-5.2, -3.2, -1.1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), brassMaterial);
      post.position.set(railX, 0.48, postZ);
      group.add(post);
      stats.civicPlazaDetails += 1;
    }
    stats.civicPlazaDetails += 1;
  }

  const fountain = new THREE.Group();
  fountain.position.set(4.2, 0, -5.62);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.38, 32), shadowStoneMaterial);
  basin.position.y = 0.28;
  basin.castShadow = true;
  fountain.add(basin);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.08, 0.05, 32), waterMaterial.clone());
  water.position.y = 0.52;
  fountain.add(water);
  animatedProps.push({ kind: "civicFountain", group: water, material: water.material, baseScaleY: 1, phase: range(0, Math.PI * 2) });
  for (const [jetX, jetZ, jetH] of [
    [0, 0, 0.9],
    [-0.42, -0.24, 0.56],
    [0.42, -0.24, 0.56],
    [-0.34, 0.32, 0.46],
    [0.34, 0.32, 0.46],
  ]) {
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, jetH, 8), waterMaterial.clone());
    jet.position.set(jetX, 0.54 + jetH / 2, jetZ);
    fountain.add(jet);
    animatedProps.push({ kind: "civicFountain", group: jet, material: jet.material, baseScaleY: 1, phase: range(0, Math.PI * 2) });
    stats.civicPlazaDetails += 1;
  }
  group.add(fountain);
  stats.civicPlazaDetails += 4;

  const flagSpecs = [
    [-6.75, 0x2d4f8f],
    [-5.7, 0xf1efe4],
    [-4.65, 0xb83232],
  ];
  for (const [flagX, color] of flagSpecs) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 4.4, 8), brassMaterial);
    pole.position.set(flagX, 2.2, -5.85);
    group.add(pole);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 0.62, 3, 1),
      new THREE.MeshStandardMaterial({ color, roughness: 0.62, metalness: 0.02, side: THREE.DoubleSide }),
    );
    flag.position.set(flagX + 0.52, 3.78, -5.86);
    flag.rotation.y = Math.PI / 2;
    group.add(flag);
    animatedProps.push({ kind: "civicFlag", group: flag, baseY: flag.rotation.y, baseScaleX: flag.scale.x, phase: range(0, Math.PI * 2) });
    stats.civicPlazaDetails += 2;
  }

  for (const planterX of [-7.2, 7.2]) {
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.48, 0.5, 16), planterMaterial);
    planter.position.set(planterX, 0.33, -6.6);
    planter.castShadow = true;
    group.add(planter);
    for (const [leafX, leafZ] of [
      [-0.16, -0.06],
      [0.18, 0.06],
      [0.02, 0.2],
    ]) {
      const hedge = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), hedgeMaterial);
      hedge.position.set(planterX + leafX, 0.72, -6.6 + leafZ);
      hedge.scale.y = 0.72;
      group.add(hedge);
      stats.civicPlazaDetails += 1;
    }
    stats.civicPlazaDetails += 1;
  }

  for (const benchX of [-2.75, 0, 2.75]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.16, 0.42), darkMaterial);
    seat.position.set(benchX, 0.56, -7.72);
    group.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.56, 0.12), darkMaterial);
    back.position.set(benchX, 0.84, -7.94);
    group.add(back);
    stats.civicPlazaDetails += 2;
  }

  for (const bx of [-7.8, -6.65, -5.5, 5.5, 6.65, 7.8]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.78, 12), darkMaterial);
    bollard.position.set(bx, 0.46, -2.02);
    bollard.castShadow = true;
    group.add(bollard);
    stats.civicPlazaDetails += 1;
  }

  for (const [boxX, color] of [
    [6.75, 0xd24538],
    [7.32, 0x315f9c],
  ]) {
    const newsBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.82, 0.38), new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
    newsBox.position.set(boxX, 0.53, -3.4);
    group.add(newsBox);
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.03), new THREE.MeshStandardMaterial({ color: 0xf2f1e8, roughness: 0.6 }));
    paper.position.set(boxX, 0.76, -3.61);
    group.add(paper);
    stats.civicPlazaDetails += 2;
  }

  scene.add(group);
  const collisionCenter = new THREE.Vector3(0, 1.85, -0.06)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
    .add(new THREE.Vector3(x, 0, z));
  addStaticCollisionBox(collisionCenter, new CANNON.Vec3(7.25, 1.85, 0.52), rotationY, "civicHall");

  stats.civicPlazaDetails += 38;
  stats.urbanProps += 1;
  stats.landmarks += 1;
}

function createSuburbanBlock(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const stoneMaterial = new THREE.MeshStandardMaterial({ color: 0x8b9388, roughness: 0.84 });
  const lawnMaterial = new THREE.MeshStandardMaterial({ color: 0x4f7a42, roughness: 0.92 });
  const drivewayMaterial = new THREE.MeshStandardMaterial({ color: 0x7f8786, roughness: 0.88 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0xeee8d7, roughness: 0.58 });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x252a2b, roughness: 0.62, metalness: 0.1 });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x9cc5ce,
    emissive: 0x061115,
    roughness: 0.22,
    transparent: true,
    opacity: 0.64,
  });
  const hedgeMaterial = new THREE.MeshStandardMaterial({ color: 0x315f38, roughness: 0.88 });
  const mailboxMaterial = new THREE.MeshStandardMaterial({ color: 0xd9ded6, roughness: 0.48, metalness: 0.12 });
  const binMaterial = new THREE.MeshStandardMaterial({ color: 0x263632, roughness: 0.72 });
  const porchLightMaterial = new THREE.MeshStandardMaterial({
    color: 0xffdfa0,
    emissive: 0xffb34d,
    emissiveIntensity: 1.05,
    roughness: 0.22,
  });

  const localToWorld = (lx, ly, lz) =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(new THREE.Vector3(x, 0, z));

  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.06, 1.15), drivewayMaterial);
  sidewalk.position.set(0, 0.09, -7.62);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const yard = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.05, 8.8), lawnMaterial);
  yard.position.set(0, 0.065, -3.2);
  yard.receiveShadow = true;
  group.add(yard);

  const houseColors = [0xa45d4f, 0x6d8791, 0xc6aa6b];
  const roofColors = [0x343b3d, 0x654538, 0x334b58];
  const carColors = [0x3e6f8d, 0x9e3d35, 0xd1d6c8];

  for (let i = 0; i < 3; i += 1) {
    const houseX = -7.2 + i * 7.2;
    const houseMaterial = new THREE.MeshStandardMaterial({ color: houseColors[i], roughness: 0.78 });
    const roofMaterial = new THREE.MeshStandardMaterial({ color: roofColors[i], roughness: 0.7 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(4.75, 2.75, 3.35), houseMaterial);
    body.position.set(houseX, 1.42, 0.2);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.48, 1.45, 4), roofMaterial);
    roof.position.set(houseX, 3.26, 0.2);
    roof.rotation.y = Math.PI / 4;
    roof.scale.z = 0.78;
    roof.castShadow = true;
    group.add(roof);

    const porch = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.18, 1.1), stoneMaterial);
    porch.position.set(houseX - 0.82, 0.22, -1.92);
    porch.receiveShadow = true;
    group.add(porch);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.72, 0.08), darkMaterial);
    door.position.set(houseX - 0.9, 1.05, -1.52);
    group.add(door);

    const address = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.28), createSuburbAddressMaterial(`${420 + i * 8}`));
    address.position.set(houseX - 0.05, 1.86, -1.56);
    address.rotation.y = Math.PI;
    address.scale.x = -1;
    group.add(address);

    const garage = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.36, 0.1), createSuburbGarageMaterial());
    garage.position.set(houseX + 1.25, 0.92, -1.54);
    group.add(garage);

    for (const windowX of [houseX - 1.72, houseX + 1.92]) {
      for (const windowY of [1.28, 2.22]) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.58, 0.09), trimMaterial);
        frame.position.set(windowX, windowY, -1.56);
        group.add(frame);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.38, 0.05), glassMaterial);
        pane.position.set(windowX, windowY, -1.62);
        group.add(pane);
        stats.suburbDetails += 2;
      }
    }

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), porchLightMaterial);
    lamp.position.set(houseX - 1.48, 1.82, -1.66);
    group.add(lamp);

    const driveway = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.055, 5.4), drivewayMaterial);
    driveway.position.set(houseX + 1.25, 0.12, -4.75);
    driveway.receiveShadow = true;
    group.add(driveway);

    for (const zLine of [-3.2, -4.55, -5.9]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.025, 0.045), stoneMaterial);
      seam.position.set(houseX + 1.25, 0.155, zLine);
      group.add(seam);
      stats.suburbDetails += 1;
    }

    const mailbox = new THREE.Group();
    mailbox.position.set(houseX - 2.05, 0, -7.18);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), darkMaterial);
    post.position.y = 0.38;
    mailbox.add(post);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.25, 0.28), mailboxMaterial);
    box.position.y = 0.82;
    mailbox.add(box);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.08), new THREE.MeshStandardMaterial({ color: 0xd64b3f, roughness: 0.5 }));
    flag.position.set(0.26, 0.9, -0.04);
    mailbox.add(flag);
    group.add(mailbox);

    for (const binX of [houseX + 2.92, houseX + 3.42]) {
      const bin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.66, 0.42), binMaterial);
      bin.position.set(binX, 0.42, -2.18);
      bin.castShadow = true;
      group.add(bin);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.07, 0.48), darkMaterial);
      lid.position.set(binX, 0.79, -2.18);
      group.add(lid);
      stats.suburbDetails += 2;
    }

    const drivewayCar = createCarVisual(carColors[i]);
    const carPosition = localToWorld(houseX + 1.25, 0.68, -5.45);
    drivewayCar.position.copy(carPosition);
    drivewayCar.rotation.y = rotationY;
    drivewayCar.scale.setScalar(0.82);
    scene.add(drivewayCar);
    const carBody = new CANNON.Body({ mass: 0, material: groundMaterial });
    carBody.addShape(new CANNON.Box(new CANNON.Vec3(1.0, 0.38, 1.72)));
    carBody.position.copy(carPosition);
    carBody.quaternion.setFromEuler(0, drivewayCar.rotation.y, 0);
    carBody.userData = { type: "parkedVehicle" };
    world.addBody(carBody);
    blockers.push(carBody);
    parkedVehicles.push({ group: drivewayCar, body: carBody });

    addStaticCollisionBox(localToWorld(houseX, 1.42, 0.2), new CANNON.Vec3(2.45, 1.42, 1.76), rotationY, "suburbanHouse");
    stats.suburbDetails += 22;
  }

  const fenceMaterial = new THREE.MeshStandardMaterial({ color: 0xd6ceb9, roughness: 0.68 });
  for (let fx = -10.6; fx <= 10.7; fx += 1.05) {
    const picket = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.08), fenceMaterial);
    picket.position.set(fx, 0.48, -7.0);
    picket.castShadow = true;
    group.add(picket);
    stats.suburbDetails += 1;
  }
  for (const railY of [0.42, 0.72]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(21.7, 0.08, 0.08), fenceMaterial);
    rail.position.set(0, railY, -7.02);
    group.add(rail);
    stats.suburbDetails += 1;
  }

  for (const hedgeX of [-10.2, -5.1, 5.1, 10.2]) {
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.58, 0.52), hedgeMaterial);
    hedge.position.set(hedgeX, 0.42, -6.1);
    hedge.castShadow = true;
    group.add(hedge);
    stats.suburbDetails += 1;
  }

  const yardSign = new THREE.Group();
  yardSign.position.set(-9.25, 0, -4.1);
  const signPost = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 0.06), darkMaterial);
  signPost.position.y = 0.58;
  yardSign.add(signPost);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.52), createSuburbYardSignMaterial());
  signFace.position.set(0, 1.04, -0.04);
  signFace.rotation.y = Math.PI;
  signFace.scale.x = -1;
  yardSign.add(signFace);
  group.add(yardSign);
  stats.suburbDetails += 4;

  scene.add(group);
  stats.parkedVehicles = parkedVehicles.length;
  stats.suburbDetails += 30;
  stats.urbanProps += 1;
  stats.landmarks += 1;
}

function createIndustrialYard(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const concreteMaterial = new THREE.MeshStandardMaterial({ color: 0x737a78, roughness: 0.88 });
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x596264, roughness: 0.78, metalness: 0.08 });
  const roofMaterial = new THREE.MeshStandardMaterial({ color: 0x252b2d, roughness: 0.54, metalness: 0.18 });
  const doorMaterial = new THREE.MeshStandardMaterial({ color: 0x2b383b, roughness: 0.58, metalness: 0.18 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0xd6d0b8, roughness: 0.54 });
  const yellowMaterial = new THREE.MeshStandardMaterial({ color: 0xd8b942, roughness: 0.5 });
  const rubberMaterial = new THREE.MeshStandardMaterial({ color: 0x111616, roughness: 0.82 });
  const palletMaterial = new THREE.MeshStandardMaterial({ color: 0x9c7452, roughness: 0.86 });
  const cardboardMaterial = new THREE.MeshStandardMaterial({ color: 0xbe9867, roughness: 0.82 });
  const barrelMaterial = new THREE.MeshStandardMaterial({ color: 0x2d5f80, roughness: 0.48, metalness: 0.18 });
  const fenceMaterial = new THREE.MeshStandardMaterial({ color: 0x9ca4a4, roughness: 0.42, metalness: 0.28 });
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0xffe2a0,
    emissive: 0xffbc56,
    emissiveIntensity: 1.05,
    roughness: 0.22,
  });

  const localToWorld = (lx, ly, lz) =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(new THREE.Vector3(x, 0, z));

  const yard = new THREE.Mesh(new THREE.BoxGeometry(24.8, 0.06, 15.6), concreteMaterial);
  yard.position.set(0, 0.08, -5.45);
  yard.receiveShadow = true;
  group.add(yard);

  const warehouse = new THREE.Mesh(new THREE.BoxGeometry(17.8, 6.0, 4.8), wallMaterial);
  warehouse.position.set(0, 3.0, 0.58);
  warehouse.castShadow = true;
  warehouse.receiveShadow = true;
  group.add(warehouse);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.48, 5.4), roofMaterial);
  roof.position.set(0, 6.18, 0.44);
  roof.castShadow = true;
  group.add(roof);

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.86, 0.18), roofMaterial);
  signBack.position.set(0, 5.18, -1.94);
  group.add(signBack);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.22, 0.64), createWarehouseSignMaterial());
  sign.position.set(0, 5.18, -2.05);
  sign.rotation.y = Math.PI;
  sign.scale.x = -1;
  group.add(sign);

  for (let sx = -8.2; sx <= 8.3; sx += 1.05) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 5.5, 0.08), roofMaterial);
    rib.position.set(sx, 3.0, -1.9);
    group.add(rib);
    stats.industrialDetails += 1;
  }

  const dockDeck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.7, 2.15), new THREE.MeshStandardMaterial({ color: 0x5f6867, roughness: 0.82 }));
  dockDeck.position.set(-1.55, 0.46, -2.95);
  dockDeck.castShadow = true;
  dockDeck.receiveShadow = true;
  group.add(dockDeck);

  for (const [bayX, label] of [
    [-4.8, "BAY 1"],
    [-1.25, "BAY 2"],
    [2.3, "BAY 3"],
  ]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.75, 2.72, 0.14), doorMaterial);
    door.position.set(bayX, 1.86, -1.96);
    door.castShadow = true;
    group.add(door);
    for (let yLine = 0.78; yLine <= 2.86; yLine += 0.42) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.04, 0.045), trimMaterial);
      seam.position.set(bayX, yLine, -2.05);
      group.add(seam);
      stats.industrialDetails += 1;
    }
    const bayLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.34), createWarehouseBayLabelMaterial(label));
    bayLabel.position.set(bayX, 3.36, -2.06);
    bayLabel.rotation.y = Math.PI;
    bayLabel.scale.x = -1;
    group.add(bayLabel);
    for (const bumperX of [-1.22, 1.22]) {
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.18), rubberMaterial);
      bumper.position.set(bayX + bumperX, 0.72, -2.15);
      group.add(bumper);
      stats.industrialDetails += 1;
    }
    stats.industrialDetails += 8;
  }

  const apronMarking = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.35), createWarehouseApronMaterial());
  apronMarking.position.set(-1.55, 0.13, -6.05);
  apronMarking.rotation.x = -Math.PI / 2;
  group.add(apronMarking);

  for (const lineX of [-6.8, -4.35, -1.9, 0.55, 3.0]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 6.6), yellowMaterial);
    stripe.position.set(lineX, 0.15, -5.8);
    group.add(stripe);
    stats.industrialDetails += 1;
  }

  const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.2, 4.4), new THREE.MeshStandardMaterial({ color: 0x697270, roughness: 0.82 }));
  ramp.position.set(5.6, 0.24, -4.0);
  ramp.rotation.x = -0.075;
  group.add(ramp);
  for (const railX of [4.55, 6.65]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 4.25), yellowMaterial);
    rail.position.set(railX, 0.88, -4.0);
    group.add(rail);
    stats.industrialDetails += 1;
  }

  createIndustrialContainer(group, -8.6, 0.75, -6.75, 0.08, 0xb34f3f, "OCX 214");
  createIndustrialContainer(group, 6.95, 0.75, -8.02, -0.04, 0x345f86, "FREIGHT");
  createIndustrialContainer(group, 7.25, 2.25, -8.0, -0.04, 0xd0aa3e, "CARGO");

  const trailer = new THREE.Group();
  trailer.position.set(-4.8, 0, -8.6);
  trailer.rotation.y = 0.04;
  const trailerBox = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.65, 2.15), new THREE.MeshStandardMaterial({ color: 0xe6e4da, roughness: 0.56, metalness: 0.05 }));
  trailerBox.position.y = 1.2;
  trailerBox.castShadow = true;
  trailer.add(trailerBox);
  const trailerDoor = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.35), createWarehouseBayLabelMaterial("TRAILER"));
  trailerDoor.position.set(-2.92, 1.2, 0);
  trailerDoor.rotation.y = -Math.PI / 2;
  trailer.add(trailerDoor);
  for (const wheelX of [-1.8, 1.8]) {
    for (const wheelZ of [-1.16, 1.16]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 16), rubberMaterial);
      wheel.position.set(wheelX, 0.35, wheelZ);
      wheel.rotation.z = Math.PI / 2;
      trailer.add(wheel);
      stats.industrialDetails += 1;
    }
  }
  group.add(trailer);
  addStaticCollisionBox(localToWorld(-4.8, 1.02, -8.6), new CANNON.Vec3(2.95, 0.9, 1.15), rotationY + 0.04, "loadingTrailer");
  stats.industrialDetails += 8;

  const forklift = new THREE.Group();
  forklift.position.set(3.2, 0, -7.05);
  forklift.rotation.y = -0.42;
  const liftBody = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.82, 1.55), new THREE.MeshStandardMaterial({ color: 0xd8a82e, roughness: 0.48 }));
  liftBody.position.y = 0.68;
  liftBody.castShadow = true;
  forklift.add(liftBody);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.15, 0.82), roofMaterial);
  cab.position.set(-0.12, 1.38, 0.22);
  forklift.add(cab);
  for (const mastX of [-0.24, 0.24]) {
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.15, 0.08), roofMaterial);
    mast.position.set(mastX, 1.32, -0.9);
    forklift.add(mast);
    stats.industrialDetails += 1;
  }
  for (const forkX of [-0.28, 0.28]) {
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 1.42), roofMaterial);
    fork.position.set(forkX, 0.3, -1.42);
    forklift.add(fork);
    stats.industrialDetails += 1;
  }
  for (const wheelX of [-0.56, 0.56]) {
    for (const wheelZ of [-0.52, 0.62]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 14), rubberMaterial);
      wheel.position.set(wheelX, 0.26, wheelZ);
      wheel.rotation.z = Math.PI / 2;
      forklift.add(wheel);
      stats.industrialDetails += 1;
    }
  }
  group.add(forklift);
  addStaticCollisionBox(localToWorld(3.2, 0.72, -7.05), new CANNON.Vec3(0.9, 0.72, 1.15), rotationY - 0.42, "forklift");
  stats.industrialDetails += 8;

  for (const [px, pz, stacks] of [
    [-8.4, -3.05, 3],
    [7.2, -4.4, 4],
    [0.9, -8.35, 5],
  ]) {
    createPalletStack(group, px, pz, stacks, palletMaterial, cardboardMaterial);
  }

  for (const [barrelX, barrelZ] of [
    [-10.2, -5.1],
    [-9.55, -5.0],
    [-10.2, -4.42],
    [9.4, -5.85],
    [10.05, -5.72],
  ]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.78, 16), barrelMaterial);
    barrel.position.set(barrelX, 0.47, barrelZ);
    barrel.castShadow = true;
    group.add(barrel);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.257, 0.257, 0.045, 16), trimMaterial);
    band.position.set(barrelX, 0.72, barrelZ);
    group.add(band);
    stats.industrialDetails += 2;
  }

  for (const bollardX of [-7.0, -5.8, -3.58, -2.35, -0.02, 1.15, 3.46]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.76, 12), yellowMaterial);
    bollard.position.set(bollardX, 0.48, -2.6);
    bollard.castShadow = true;
    group.add(bollard);
    stats.industrialDetails += 1;
  }

  for (let fx = -11.5; fx <= 11.6; fx += 1.5) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.55, 8), fenceMaterial);
    post.position.set(fx, 0.82, -12.75);
    group.add(post);
    stats.industrialDetails += 1;
  }
  for (const railY of [0.62, 1.24]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(23.8, 0.055, 0.055), fenceMaterial);
    rail.position.set(0, railY, -12.75);
    group.add(rail);
    stats.industrialDetails += 1;
  }

  for (const lightX of [-10.4, 10.4]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 5.2, 8), fenceMaterial);
    pole.position.set(lightX, 2.6, -10.8);
    group.add(pole);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.34), lampMaterial.clone());
    lamp.position.set(lightX, 5.15, -10.45);
    lamp.rotation.x = -0.42;
    group.add(lamp);
    animatedProps.push({ kind: "industrialLight", material: lamp.material, baseIntensity: 1.05, phase: range(0, Math.PI * 2) });
    stats.industrialDetails += 2;
  }

  scene.add(group);
  addStaticCollisionBox(localToWorld(0, 3.0, 0.58), new CANNON.Vec3(8.95, 3.0, 2.45), rotationY, "warehouse");
  addStaticCollisionBox(localToWorld(-8.6, 0.86, -6.75), new CANNON.Vec3(1.95, 0.82, 0.78), rotationY + 0.08, "freightContainer");
  addStaticCollisionBox(localToWorld(7.0, 1.42, -8.02), new CANNON.Vec3(1.95, 1.42, 0.82), rotationY - 0.04, "stackedContainers");

  stats.industrialDetails += 34;
  stats.urbanProps += 1;
  stats.landmarks += 1;
}

function createIndustrialContainer(parent, x, y, z, rotationY, color, label) {
  const container = new THREE.Group();
  container.position.set(x, y, z);
  container.rotation.y = rotationY;
  const bodyMaterial = new THREE.MeshStandardMaterial({ color, roughness: 0.66, metalness: 0.16 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x22292b, roughness: 0.52, metalness: 0.2 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.45, 1.42), bodyMaterial);
  body.castShadow = true;
  body.receiveShadow = true;
  container.add(body);
  for (const xRib of [-1.55, -0.95, -0.35, 0.35, 0.95, 1.55]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.38, 0.08), trimMaterial);
    rib.position.set(xRib, 0, -0.74);
    container.add(rib);
    stats.industrialDetails += 1;
  }
  const labelFace = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.42), createFreightContainerLabelMaterial(label));
  labelFace.position.set(0, 0.18, -0.82);
  labelFace.rotation.y = Math.PI;
  labelFace.scale.x = -1;
  container.add(labelFace);
  parent.add(container);
  stats.industrialDetails += 5;
}

function createPalletStack(parent, x, z, stacks, palletMaterial, cardboardMaterial) {
  const stack = new THREE.Group();
  stack.position.set(x, 0, z);
  for (let i = 0; i < stacks; i += 1) {
    const pallet = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 0.86), palletMaterial);
    pallet.position.y = 0.12 + i * 0.34;
    pallet.castShadow = true;
    stack.add(pallet);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.26, 0.66), cardboardMaterial);
    box.position.y = 0.32 + i * 0.34;
    box.castShadow = true;
    stack.add(box);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.7), new THREE.MeshStandardMaterial({ color: 0x282d2e, roughness: 0.68 }));
    strap.position.y = 0.33 + i * 0.34;
    stack.add(strap);
    stats.industrialDetails += 3;
  }
  parent.add(stack);
}

function createRailSpur(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const ballastMaterial = new THREE.MeshStandardMaterial({ color: 0x5c625f, roughness: 0.96 });
  const tieMaterial = new THREE.MeshStandardMaterial({ color: 0x4d3829, roughness: 0.9 });
  const steelMaterial = new THREE.MeshStandardMaterial({ color: 0x8f9999, roughness: 0.42, metalness: 0.36 });
  const asphaltMaterial = new THREE.MeshStandardMaterial({ color: 0x2b3132, roughness: 0.88 });
  const yellowMaterial = new THREE.MeshStandardMaterial({ color: 0xdabd42, roughness: 0.52 });
  const redLightMaterial = new THREE.MeshStandardMaterial({
    color: 0xff3030,
    emissive: 0xb00000,
    emissiveIntensity: 1.0,
    roughness: 0.24,
  });
  const whiteMaterial = new THREE.MeshStandardMaterial({ color: 0xf1ede0, roughness: 0.48 });
  const boxcarMaterial = new THREE.MeshStandardMaterial({ color: 0x9c4a38, roughness: 0.66, metalness: 0.08 });
  const tankerMaterial = new THREE.MeshStandardMaterial({ color: 0x737e80, roughness: 0.42, metalness: 0.28 });
  const blackMaterial = new THREE.MeshStandardMaterial({ color: 0x111617, roughness: 0.78 });

  const localToWorld = (lx, ly, lz) =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(new THREE.Vector3(x, 0, z));

  const ballast = new THREE.Mesh(new THREE.BoxGeometry(32, 0.08, 6.4), ballastMaterial);
  ballast.position.set(0, 0.08, 0);
  ballast.receiveShadow = true;
  group.add(ballast);

  for (const railZ of [-0.78, 0.78]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(31.5, 0.12, 0.12), steelMaterial);
    rail.position.set(0, 0.28, railZ);
    rail.castShadow = true;
    group.add(rail);
    stats.railDetails += 1;
  }

  for (let tieX = -15.0; tieX <= 15.1; tieX += 1.15) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 2.35), tieMaterial);
    tie.position.set(tieX, 0.18, 0);
    tie.castShadow = true;
    group.add(tie);
    for (const spikeZ of [-0.92, -0.64, 0.64, 0.92]) {
      const spike = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, 0.055), steelMaterial);
      spike.position.set(tieX, 0.31, spikeZ);
      group.add(spike);
      stats.railDetails += 1;
    }
    stats.railDetails += 1;
  }

  const crossingPad = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 7.4), asphaltMaterial);
  crossingPad.position.set(-6.2, 0.17, 0);
  crossingPad.receiveShadow = true;
  group.add(crossingPad);
  for (const stripeX of [-8.2, -6.2, -4.2]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 6.4), yellowMaterial);
    stripe.position.set(stripeX, 0.24, 0);
    group.add(stripe);
    stats.railDetails += 1;
  }

  for (const signalX of [-9.8, -2.55]) {
    const signal = new THREE.Group();
    signal.position.set(signalX, 0, signalX < -5 ? -3.15 : 3.15);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 3.6, 8), steelMaterial);
    pole.position.y = 1.8;
    signal.add(pole);
    const crossbuck = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.72), createRailCrossingSignMaterial());
    crossbuck.position.set(0, 3.12, signalX < -5 ? -0.08 : 0.08);
    crossbuck.rotation.y = signalX < -5 ? Math.PI : 0;
    if (signalX < -5) crossbuck.scale.x = -1;
    signal.add(crossbuck);
    for (const lightX of [-0.24, 0.24]) {
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), redLightMaterial.clone());
      light.position.set(lightX, 2.36, signalX < -5 ? -0.14 : 0.14);
      signal.add(light);
      animatedProps.push({ kind: "railSignal", material: light.material, baseIntensity: 1.0, phase: lightX < 0 ? 0 : Math.PI });
      stats.railDetails += 1;
    }
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 8), blackMaterial);
    bell.position.set(0, 2.72, signalX < -5 ? -0.13 : 0.13);
    bell.scale.set(1.0, 0.72, 1.0);
    signal.add(bell);
    const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 16), steelMaterial);
    bellRim.position.copy(bell.position);
    bellRim.rotation.x = Math.PI / 2;
    signal.add(bellRim);
    const warningPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.45), createRailWarningPanelMaterial());
    warningPanel.position.set(0, 1.86, signalX < -5 ? -0.15 : 0.15);
    warningPanel.rotation.y = signalX < -5 ? Math.PI : 0;
    if (signalX < -5) warningPanel.scale.x = -1;
    signal.add(warningPanel);

    const gateSide = signalX < -5 ? 1 : -1;
    const loweredZ = 0;
    const raisedZ = gateSide > 0 ? 1.12 : -1.12;
    const gatePivot = new THREE.Group();
    gatePivot.position.set(0, 1.32, 0);
    gatePivot.rotation.z = loweredZ;
    signal.add(gatePivot);
    const pivotBox = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, 0.34), steelMaterial);
    pivotBox.position.set(gateSide * 0.04, 1.32, 0);
    signal.add(pivotBox);
    const counterweight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.2), blackMaterial);
    counterweight.position.set(-gateSide * 0.36, -0.05, 0);
    gatePivot.add(counterweight);
    const gateArm = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 0.12), whiteMaterial);
    gateArm.position.set(gateSide * 2.2, 0, 0);
    gatePivot.add(gateArm);
    for (const markX of [-1.2, 0, 1.2]) {
      const redBand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.13), redLightMaterial);
      redBand.position.set(gateSide * 2.2 + markX, 0, 0);
      gatePivot.add(redBand);
      stats.railDetails += 1;
    }
    const tipLight = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), redLightMaterial.clone());
    tipLight.position.set(gateSide * 4.52, 0.02, 0);
    gatePivot.add(tipLight);
    animatedProps.push({ kind: "railGateLamp", material: tipLight.material, baseIntensity: 0.85, phase: signalX < -5 ? 0.2 : Math.PI + 0.2 });
    animatedProps.push({
      kind: "railGateArm",
      group: gatePivot,
      loweredZ,
      raisedZ,
      phase: signalX < -5 ? 0 : 0.18,
      forceLoweredUntil: -1,
    });
    railCrossingGates.push(gatePivot);
    group.add(signal);
    stats.railGateDetails += 9;
    stats.railDetails += 9;
    stats.railDetails += 5;
  }

  const boxcar = new THREE.Group();
  boxcar.position.set(5.2, 0, 0);
  const boxBody = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.35, 2.15), boxcarMaterial);
  boxBody.position.y = 1.45;
  boxBody.castShadow = true;
  boxcar.add(boxBody);
  const boxLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.62), createRailCarLabelMaterial("OC RAIL"));
  boxLabel.position.set(0, 1.66, -1.1);
  boxLabel.rotation.y = Math.PI;
  boxLabel.scale.x = -1;
  boxcar.add(boxLabel);
  for (const ribX of [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.18, 0.08), blackMaterial);
    rib.position.set(ribX, 1.45, -1.12);
    boxcar.add(rib);
    stats.railDetails += 1;
  }
  for (const wheelX of [-2.1, -1.35, 1.35, 2.1]) {
    for (const wheelZ of [-0.86, 0.86]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 14), blackMaterial);
      wheel.position.set(wheelX, 0.42, wheelZ);
      wheel.rotation.z = Math.PI / 2;
      boxcar.add(wheel);
      stats.railDetails += 1;
    }
  }
  group.add(boxcar);
  addStaticCollisionBox(localToWorld(5.2, 1.3, 0), new CANNON.Vec3(3.0, 1.3, 1.12), rotationY, "railBoxcar");
  stats.railDetails += 8;

  const tanker = new THREE.Group();
  tanker.position.set(12.8, 0, 0);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 4.8, 24), tankerMaterial);
  tank.position.y = 1.42;
  tank.rotation.z = Math.PI / 2;
  tank.castShadow = true;
  tanker.add(tank);
  const tankLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.5), createRailCarLabelMaterial("FUEL"));
  tankLabel.position.set(0, 1.58, -0.94);
  tankLabel.rotation.y = Math.PI;
  tankLabel.scale.x = -1;
  tanker.add(tankLabel);
  for (const bandX of [-1.55, 0, 1.55]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.94, 0.94, 0.08, 24), blackMaterial);
    band.position.set(bandX, 1.42, 0);
    band.rotation.z = Math.PI / 2;
    tanker.add(band);
    stats.railDetails += 1;
  }
  for (const wheelX of [-1.72, -1.0, 1.0, 1.72]) {
    for (const wheelZ of [-0.78, 0.78]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14), blackMaterial);
      wheel.position.set(wheelX, 0.42, wheelZ);
      wheel.rotation.z = Math.PI / 2;
      tanker.add(wheel);
      stats.railDetails += 1;
    }
  }
  group.add(tanker);
  addStaticCollisionBox(localToWorld(12.8, 1.28, 0), new CANNON.Vec3(2.5, 1.0, 1.0), rotationY, "railTanker");
  stats.railDetails += 8;

  const switchStand = new THREE.Group();
  switchStand.position.set(-13.4, 0, 2.4);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.0, 8), steelMaterial);
  stand.position.y = 0.5;
  switchStand.add(stand);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.08), redLightMaterial);
  lever.position.set(0.28, 0.92, 0);
  lever.rotation.z = -0.62;
  switchStand.add(lever);
  group.add(switchStand);
  stats.railDetails += 2;

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.05, 0.46), steelMaterial);
  cabinet.position.set(-12.4, 0.62, -2.8);
  cabinet.castShadow = true;
  group.add(cabinet);
  const speedSign = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.48), createRailSpeedSignMaterial());
  speedSign.position.set(-13.65, 1.55, -2.85);
  speedSign.rotation.y = Math.PI;
  speedSign.scale.x = -1;
  group.add(speedSign);
  stats.railDetails += 3;

  scene.add(group);
  stats.railDetails += 26;
  stats.landmarks += 1;
}

function createBankBranch(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const stoneMaterial = new THREE.MeshStandardMaterial({ color: 0xb7b1a2, roughness: 0.72, metalness: 0.04 });
  const darkStoneMaterial = new THREE.MeshStandardMaterial({ color: 0x333b3d, roughness: 0.58, metalness: 0.18 });
  const concreteMaterial = new THREE.MeshStandardMaterial({ color: 0x747b79, roughness: 0.9 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0xd8c47c, roughness: 0.34, metalness: 0.36 });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x90bdc6,
    emissive: 0x08151a,
    roughness: 0.2,
    metalness: 0.06,
    transparent: true,
    opacity: 0.58,
  });
  const vaultMaterial = new THREE.MeshStandardMaterial({ color: 0x6d7677, roughness: 0.38, metalness: 0.36 });
  const rubberMaterial = new THREE.MeshStandardMaterial({ color: 0x111618, roughness: 0.84 });
  const cashMaterial = new THREE.MeshStandardMaterial({ color: 0x3f8d57, roughness: 0.64 });
  const paperMaterial = new THREE.MeshStandardMaterial({ color: 0xe7dfbd, roughness: 0.66 });
  const ropeMaterial = new THREE.MeshStandardMaterial({ color: 0xb23a35, roughness: 0.58 });
  const screenLightMaterial = new THREE.MeshStandardMaterial({
    color: 0x5af0aa,
    emissive: 0x1fbf72,
    emissiveIntensity: 1.0,
    roughness: 0.18,
  });
  const securityLightMaterial = new THREE.MeshStandardMaterial({
    color: 0xffe6a5,
    emissive: 0xffbd58,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  const localToWorld = (lx, ly, lz) =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(new THREE.Vector3(x, 0, z));

  const plaza = new THREE.Mesh(new THREE.BoxGeometry(20.8, 0.06, 12.8), concreteMaterial);
  plaza.position.set(0, 0.08, -5.12);
  plaza.receiveShadow = true;
  group.add(plaza);

  const facade = new THREE.Mesh(new THREE.BoxGeometry(15.4, 5.85, 3.75), stoneMaterial);
  facade.position.set(0, 2.92, 0.48);
  facade.castShadow = true;
  facade.receiveShadow = true;
  group.add(facade);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.46, 4.35), darkStoneMaterial);
  roofCap.position.set(0, 6.08, 0.28);
  roofCap.castShadow = true;
  group.add(roofCap);

  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(15.95, 0.42, 4.02), darkStoneMaterial);
  baseTrim.position.set(0, 0.35, 0.3);
  group.add(baseTrim);

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(7.48, 0.88, 0.18), darkStoneMaterial);
  signBack.position.set(0, 5.16, -1.54);
  group.add(signBack);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.08, 0.66), createBankSignMaterial());
  sign.position.set(0, 5.16, -1.66);
  sign.rotation.y = Math.PI;
  sign.scale.x = -1;
  group.add(sign);

  const vaultSeal = new THREE.Mesh(new THREE.PlaneGeometry(4.55, 1.08), createBankVaultSealMaterial());
  vaultSeal.position.set(0, 0.115, -5.7);
  vaultSeal.rotation.x = -Math.PI / 2;
  group.add(vaultSeal);

  for (const columnX of [-6.55, -3.25, 3.25, 6.55]) {
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 4.62, 16), stoneMaterial);
    column.position.set(columnX, 2.56, -1.5);
    column.castShadow = true;
    group.add(column);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.34, 0.82), darkStoneMaterial);
    plinth.position.set(columnX, 0.5, -1.5);
    group.add(plinth);
    const capital = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.28, 0.82), trimMaterial);
    capital.position.set(columnX, 4.83, -1.5);
    group.add(capital);
    stats.bankDetails += 3;
  }

  for (const floor of [2.55, 3.82]) {
    for (const windowX of [-5.2, -3.9, -1.3, 1.3, 3.9, 5.2]) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.84, 0.11), darkStoneMaterial);
      frame.position.set(windowX, floor, -1.46);
      group.add(frame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 0.06), glassMaterial);
      pane.position.set(windowX, floor, -1.54);
      group.add(pane);
      const blind = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.045, 0.035), paperMaterial);
      blind.position.set(windowX, floor + 0.18, -1.59);
      group.add(blind);
      stats.bankDetails += 3;
    }
  }

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.36, 2.58, 0.18), darkStoneMaterial);
  doorFrame.position.set(0, 1.58, -1.57);
  group.add(doorFrame);
  for (const side of [-1, 1]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.08, 0.08), glassMaterial);
    door.position.set(side * 0.44, 1.38, -1.68);
    group.add(door);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.58, 0.06), trimMaterial);
    handle.position.set(side * 0.17, 1.36, -1.75);
    group.add(handle);
    stats.bankDetails += 2;
  }

  const hours = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.82), createBankHoursMaterial());
  hours.position.set(1.88, 1.75, -1.72);
  hours.rotation.y = Math.PI;
  hours.scale.x = -1;
  group.add(hours);

  const nightDrop = new THREE.Group();
  nightDrop.position.set(-1.92, 0, -1.78);
  const dropBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.04, 0.32), vaultMaterial);
  dropBox.position.y = 0.86;
  nightDrop.add(dropBox);
  const dropLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.28), createBankSmallLabelMaterial("NIGHT DROP"));
  dropLabel.position.set(0, 1.12, -0.18);
  dropLabel.rotation.y = Math.PI;
  dropLabel.scale.x = -1;
  nightDrop.add(dropLabel);
  const dropSlot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.035), darkStoneMaterial);
  dropSlot.position.set(0, 0.78, -0.19);
  nightDrop.add(dropSlot);
  group.add(nightDrop);
  stats.bankDetails += 5;

  const atmAwning = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.26, 0.86), darkStoneMaterial);
  atmAwning.position.set(-4.95, 2.16, -2.18);
  group.add(atmAwning);
  const atmHeader = new THREE.Mesh(new THREE.PlaneGeometry(3.75, 0.42), createBankSmallLabelMaterial("24H ATM"));
  atmHeader.position.set(-4.95, 2.16, -2.64);
  atmHeader.rotation.y = Math.PI;
  atmHeader.scale.x = -1;
  group.add(atmHeader);

  for (const [atmX, label] of [
    [-6.0, "ATM 1"],
    [-4.92, "ATM 2"],
    [-3.84, "ATM 3"],
  ]) {
    createBankAtmKiosk(group, atmX, -2.34, label, vaultMaterial, darkStoneMaterial, screenLightMaterial, cashMaterial, paperMaterial);
    addStaticCollisionBox(localToWorld(atmX, 0.86, -2.34), new CANNON.Vec3(0.45, 0.86, 0.32), rotationY, "bankAtm");
  }

  const tellerWindow = new THREE.Group();
  tellerWindow.position.set(5.65, 0, -1.74);
  const tellerGlass = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.12, 0.08), glassMaterial);
  tellerGlass.position.y = 1.66;
  tellerWindow.add(tellerGlass);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.18, 0.44), darkStoneMaterial);
  counter.position.set(0, 1.0, -0.08);
  tellerWindow.add(counter);
  const cashTray = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.26), trimMaterial);
  cashTray.position.set(-0.42, 1.12, -0.34);
  tellerWindow.add(cashTray);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.28), createBankSmallLabelMaterial("CASH DESK"));
  label.position.set(0, 2.32, -0.11);
  label.rotation.y = Math.PI;
  label.scale.x = -1;
  tellerWindow.add(label);
  group.add(tellerWindow);
  stats.bankDetails += 8;

  createArmoredBankTruck(group, 5.7, -6.72, 0.04, vaultMaterial, darkStoneMaterial, glassMaterial, rubberMaterial, trimMaterial, securityLightMaterial);
  addStaticCollisionBox(localToWorld(5.7, 1.1, -6.72), new CANNON.Vec3(2.55, 1.08, 1.06), rotationY + 0.04, "bankArmoredTruck");

  const cashCart = new THREE.Group();
  cashCart.position.set(2.45, 0, -7.8);
  cashCart.rotation.y = -0.2;
  const cartDeck = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 0.84), darkStoneMaterial);
  cartDeck.position.y = 0.45;
  cashCart.add(cartDeck);
  for (const cartX of [-0.62, 0.62]) {
    for (const cartZ of [-0.32, 0.32]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12), rubberMaterial);
      wheel.position.set(cartX, 0.22, cartZ);
      wheel.rotation.z = Math.PI / 2;
      cashCart.add(wheel);
      stats.bankDetails += 1;
    }
  }
  for (const bagX of [-0.44, 0.08, 0.52]) {
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8), cashMaterial);
    bag.position.set(bagX, 0.72, -0.06 + Math.abs(bagX) * 0.18);
    bag.scale.set(1.0, 0.72, 0.82);
    cashCart.add(bag);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.34), darkStoneMaterial);
    strap.position.copy(bag.position);
    strap.position.y += 0.02;
    cashCart.add(strap);
    stats.bankDetails += 2;
  }
  group.add(cashCart);
  addStaticCollisionBox(localToWorld(2.45, 0.56, -7.8), new CANNON.Vec3(0.82, 0.56, 0.46), rotationY - 0.2, "cashCart");

  for (const lineX of [-8.7, -6.6, -4.5, -2.4, 0.2, 2.3, 4.4, 6.5]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 5.4), trimMaterial);
    stripe.position.set(lineX, 0.145, -6.65);
    group.add(stripe);
    stats.bankDetails += 1;
  }
  const apronText = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 1.34), createBankApronMaterial());
  apronText.position.set(1.8, 0.12, -4.48);
  apronText.rotation.x = -Math.PI / 2;
  group.add(apronText);

  for (const postX of [-7.8, -6.35, -4.9, -3.45, -2.0]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.86, 10), trimMaterial);
    post.position.set(postX, 0.52, -4.0);
    group.add(post);
    stats.bankDetails += 1;
  }
  for (const ropeX of [-7.1, -5.65, -4.2, -2.72]) {
    const rope = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.07, 0.07), ropeMaterial);
    rope.position.set(ropeX, 0.86, -4.0);
    group.add(rope);
    stats.bankDetails += 1;
  }

  for (const bollardX of [-7.6, -6.25, -2.65, -1.3, 1.25, 2.6, 6.2, 7.6]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.82, 12), darkStoneMaterial);
    bollard.position.set(bollardX, 0.5, -2.82);
    bollard.castShadow = true;
    group.add(bollard);
    stats.bankDetails += 1;
  }

  for (const [cameraX, cameraYaw] of [
    [-7.25, -0.42],
    [7.25, 0.42],
  ]) {
    const cameraMount = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.08), darkStoneMaterial);
    cameraMount.position.set(cameraX, 3.95, -1.86);
    group.add(cameraMount);
    const cameraBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.24), paperMaterial);
    cameraBox.position.set(cameraX, 3.7, -2.02);
    cameraBox.rotation.y = cameraYaw;
    group.add(cameraBox);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.18), securityLightMaterial.clone());
    lamp.position.set(cameraX * 0.95, 3.36, -2.08);
    lamp.rotation.x = -0.38;
    group.add(lamp);
    animatedProps.push({ kind: "bankSecurityLight", material: lamp.material, baseIntensity: 0.9, phase: range(0, Math.PI * 2) });
    stats.bankDetails += 3;
  }

  const cctvNotice = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.32), createBankSmallLabelMaterial("CCTV"));
  cctvNotice.position.set(6.78, 2.72, -1.72);
  cctvNotice.rotation.y = Math.PI;
  cctvNotice.scale.x = -1;
  group.add(cctvNotice);

  scene.add(group);
  addStaticCollisionBox(localToWorld(0, 2.95, 0.48), new CANNON.Vec3(7.8, 2.95, 1.95), rotationY, "bankBranch");

  stats.bankDetails += 58;
  stats.urbanProps += 1;
  stats.landmarks += 1;
}

function createBankAtmKiosk(parent, x, z, label, casingMaterial, trimMaterial, screenLightMaterial, cashMaterial, paperMaterial) {
  const atm = new THREE.Group();
  atm.position.set(x, 0, z);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.68, 0.56), casingMaterial);
  body.position.y = 0.9;
  body.castShadow = true;
  atm.add(body);
  const bevel = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.12, 0.06), trimMaterial);
  bevel.position.set(0, 1.66, -0.32);
  atm.add(bevel);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42), createBankAtmScreenMaterial(label));
  screen.position.set(0, 1.24, -0.315);
  screen.rotation.y = Math.PI;
  screen.scale.x = -1;
  atm.add(screen);
  const statusLight = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.055, 0.035), screenLightMaterial.clone());
  statusLight.position.set(0, 1.52, -0.33);
  atm.add(statusLight);
  animatedProps.push({ kind: "bankAtmScreen", material: statusLight.material, baseIntensity: 1.0, phase: range(0, Math.PI * 2) });
  const cashSlot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.04), trimMaterial);
  cashSlot.position.set(0, 0.88, -0.33);
  atm.add(cashSlot);
  const receipt = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.16), paperMaterial);
  receipt.position.set(0.28, 0.98, -0.36);
  receipt.rotation.x = -0.3;
  atm.add(receipt);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const key = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 0.035), trimMaterial);
      key.position.set(-0.16 + col * 0.16, 0.7 - row * 0.1, -0.34);
      atm.add(key);
      stats.bankDetails += 1;
    }
  }
  const cardSlot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.04), screenLightMaterial.clone());
  cardSlot.position.set(-0.29, 0.95, -0.34);
  atm.add(cardSlot);
  const cashDecal = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.12), cashMaterial);
  cashDecal.position.set(0.02, 0.88, -0.37);
  atm.add(cashDecal);

  parent.add(atm);
  stats.bankDetails += 12;
}

function createArmoredBankTruck(parent, x, z, rotationY, bodyMaterial, trimMaterial, glassMaterial, rubberMaterial, brassMaterial, beaconMaterial) {
  const truck = new THREE.Group();
  truck.position.set(x, 0, z);
  truck.rotation.y = rotationY;

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.86, 1.92), bodyMaterial);
  body.position.y = 1.18;
  body.castShadow = true;
  truck.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.52, 1.82), bodyMaterial);
  cab.position.set(1.58, 1.42, 0);
  cab.castShadow = true;
  truck.add(cab);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 1.18), glassMaterial);
  windshield.position.set(2.32, 1.68, 0);
  truck.add(windshield);
  const sideLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.5), createArmoredTruckLabelMaterial());
  sideLabel.position.set(-0.5, 1.42, -0.99);
  sideLabel.rotation.y = Math.PI;
  sideLabel.scale.x = -1;
  truck.add(sideLabel);
  const farLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.5), createArmoredTruckLabelMaterial());
  farLabel.position.set(-0.5, 1.42, 0.99);
  truck.add(farLabel);

  const rearDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.36, 1.26), trimMaterial);
  rearDoor.position.set(-2.36, 1.18, 0);
  truck.add(rearDoor);
  const wheelXs = [-1.65, 1.45];
  for (const wheelX of wheelXs) {
    for (const wheelZ of [-1.02, 1.02]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.18, 16), rubberMaterial);
      wheel.position.set(wheelX, 0.42, wheelZ);
      wheel.rotation.z = Math.PI / 2;
      truck.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 12), trimMaterial);
      hub.position.copy(wheel.position);
      hub.rotation.z = Math.PI / 2;
      truck.add(hub);
      stats.bankDetails += 2;
    }
  }
  for (const lightX of [1.2, 1.95]) {
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.28), beaconMaterial.clone());
    headlight.position.set(2.35, 0.92, lightX > 1.5 ? 0.54 : -0.54);
    truck.add(headlight);
    animatedProps.push({ kind: "bankSecurityLight", material: headlight.material, baseIntensity: 0.65, phase: range(0, Math.PI * 2) });
    stats.bankDetails += 1;
  }
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14), beaconMaterial.clone());
  beacon.position.set(0.9, 2.42, 0);
  truck.add(beacon);
  animatedProps.push({ kind: "bankSecurityLight", material: beacon.material, baseIntensity: 0.9, phase: 0.6 });
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 1.76), brassMaterial);
  bumper.position.set(2.42, 0.66, 0);
  truck.add(bumper);

  parent.add(truck);
  stats.bankDetails += 18;
}

function createMotelStrip(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const stuccoMaterial = new THREE.MeshStandardMaterial({ color: 0xb9a884, roughness: 0.78 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x243033, roughness: 0.48, metalness: 0.12 });
  const asphaltMaterial = new THREE.MeshStandardMaterial({ color: 0x4d5657, roughness: 0.9 });
  const doorMaterial = new THREE.MeshStandardMaterial({ color: 0x244e64, roughness: 0.56, metalness: 0.06 });
  const railMaterial = new THREE.MeshStandardMaterial({ color: 0xe3d1a4, roughness: 0.42, metalness: 0.16 });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x85b7c4,
    emissive: 0x07151a,
    roughness: 0.22,
    transparent: true,
    opacity: 0.62,
  });
  const neonMaterial = new THREE.MeshStandardMaterial({
    color: 0xff4fa3,
    emissive: 0xd82278,
    emissiveIntensity: 0.95,
    roughness: 0.22,
  });
  const waterMaterial = new THREE.MeshBasicMaterial({
    color: 0x47b7d5,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const concreteMaterial = new THREE.MeshStandardMaterial({ color: 0x8b9290, roughness: 0.88 });
  const towelMaterial = new THREE.MeshStandardMaterial({ color: 0xf1efe3, roughness: 0.62 });
  const rubberMaterial = new THREE.MeshStandardMaterial({ color: 0x111719, roughness: 0.84 });

  const localToWorld = (lx, ly, lz) =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(new THREE.Vector3(x, 0, z));

  const lot = new THREE.Mesh(new THREE.BoxGeometry(24.5, 0.06, 16.6), asphaltMaterial);
  lot.position.set(0, 0.08, -5.9);
  lot.receiveShadow = true;
  group.add(lot);

  const building = new THREE.Mesh(new THREE.BoxGeometry(18.6, 5.0, 3.55), stuccoMaterial);
  building.position.set(0, 2.5, 0.42);
  building.castShadow = true;
  building.receiveShadow = true;
  group.add(building);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(19.4, 0.42, 4.1), trimMaterial);
  roof.position.set(0, 5.2, 0.22);
  roof.castShadow = true;
  group.add(roof);

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.82, 0.16), trimMaterial);
  signBack.position.set(0, 4.46, -1.46);
  group.add(signBack);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.24, 0.62), createMotelSignMaterial());
  sign.position.set(0, 4.46, -1.57);
  sign.rotation.y = Math.PI;
  sign.scale.x = -1;
  group.add(sign);

  for (const floor of [0, 1]) {
    const yBase = floor === 0 ? 1.15 : 3.35;
    const walkway = new THREE.Mesh(new THREE.BoxGeometry(18.8, 0.16, 1.05), concreteMaterial);
    walkway.position.set(0, floor === 0 ? 0.18 : 2.34, -1.72);
    walkway.castShadow = true;
    walkway.receiveShadow = true;
    group.add(walkway);
    stats.motelDetails += 1;

    for (const roomIndex of [0, 1, 2, 3, 4, 5]) {
      const roomX = -7.35 + roomIndex * 2.94;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.42, 0.08), doorMaterial);
      door.position.set(roomX - 0.44, yBase, -1.44);
      group.add(door);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.04), railMaterial);
      handle.position.set(roomX - 0.16, yBase, -1.5);
      group.add(handle);
      const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.62, 0.08), trimMaterial);
      windowFrame.position.set(roomX + 0.5, yBase + 0.18, -1.46);
      group.add(windowFrame);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.04), glassMaterial);
      pane.position.set(roomX + 0.5, yBase + 0.18, -1.52);
      group.add(pane);
      const roomNumber = new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.22),
        createMotelRoomNumberMaterial(`${floor === 0 ? 101 + roomIndex : 201 + roomIndex}`),
      );
      roomNumber.position.set(roomX - 0.44, yBase + 0.86, -1.52);
      roomNumber.rotation.y = Math.PI;
      roomNumber.scale.x = -1;
      group.add(roomNumber);
      stats.motelDetails += 5;
    }
  }

  for (let railX = -9.2; railX <= 9.25; railX += 0.92) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), railMaterial);
    post.position.set(railX, 2.88, -2.18);
    group.add(post);
    stats.motelDetails += 1;
  }
  for (const railY of [2.72, 3.06]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(18.7, 0.06, 0.06), railMaterial);
    rail.position.set(0, railY, -2.18);
    group.add(rail);
    stats.motelDetails += 1;
  }

  const office = new THREE.Group();
  office.position.set(-8.4, 0, -1.98);
  const officeSign = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.32), createMotelSmallLabelMaterial("OFFICE"));
  officeSign.position.set(0, 2.05, -0.08);
  officeSign.rotation.y = Math.PI;
  officeSign.scale.x = -1;
  office.add(officeSign);
  const officeGlass = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.82, 0.06), glassMaterial);
  officeGlass.position.set(0, 1.18, -0.07);
  office.add(officeGlass);
  group.add(office);
  stats.motelDetails += 3;

  const stairs = new THREE.Group();
  stairs.position.set(8.42, 0, -2.8);
  for (let i = 0; i < 7; i += 1) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.16, 0.5), concreteMaterial);
    step.position.set(0, 0.18 + i * 0.22, i * -0.34);
    step.castShadow = true;
    stairs.add(step);
    stats.motelDetails += 1;
  }
  const stairRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.75, 2.55), railMaterial);
  stairRail.position.set(-0.76, 1.12, -1.03);
  stairs.add(stairRail);
  group.add(stairs);
  stats.motelDetails += 1;

  const poolDeck = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.08, 5.6), concreteMaterial);
  poolDeck.position.set(-4.6, 0.13, -8.9);
  poolDeck.receiveShadow = true;
  group.add(poolDeck);
  const poolWater = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.06, 3.1), waterMaterial);
  poolWater.position.set(-4.6, 0.2, -8.9);
  group.add(poolWater);
  animatedProps.push({ kind: "motelPool", group: poolWater, material: poolWater.material, baseOpacity: 0.62, phase: range(0, Math.PI * 2) });
  for (const [rimX, rimZ, sx, sz] of [
    [-4.6, -7.24, 6.0, 0.18],
    [-4.6, -10.56, 6.0, 0.18],
    [-7.55, -8.9, 0.18, 3.45],
    [-1.65, -8.9, 0.18, 3.45],
  ]) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.16, sz), trimMaterial);
    rim.position.set(rimX, 0.31, rimZ);
    group.add(rim);
    stats.motelDetails += 1;
  }
  const rules = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.82), createMotelPoolRulesMaterial());
  rules.position.set(-8.55, 1.18, -7.35);
  rules.rotation.y = Math.PI / 2;
  group.add(rules);

  for (const chairX of [-7.2, -5.9, -3.3, -2.0]) {
    const chair = new THREE.Group();
    chair.position.set(chairX, 0, -11.35);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.36), towelMaterial);
    seat.position.y = 0.34;
    chair.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 0.1), towelMaterial);
    back.position.set(0, 0.58, 0.2);
    back.rotation.x = -0.42;
    chair.add(back);
    group.add(chair);
    stats.motelDetails += 2;
  }

  for (const [machineX, label, color] of [
    [5.1, "ICE", 0xdbe7ec],
    [6.12, "VEND", 0x3a6c82],
    [7.16, "LAUNDRY", 0x73807d],
  ]) {
    const machine = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.42, 0.58), new THREE.MeshStandardMaterial({ color, roughness: 0.56, metalness: 0.08 }));
    machine.position.set(machineX, 0.78, -3.1);
    machine.castShadow = true;
    group.add(machine);
    const machineLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.24), createMotelSmallLabelMaterial(label));
    machineLabel.position.set(machineX, 1.18, -3.42);
    machineLabel.rotation.y = Math.PI;
    machineLabel.scale.x = -1;
    group.add(machineLabel);
    addStaticCollisionBox(localToWorld(machineX, 0.78, -3.1), new CANNON.Vec3(0.44, 0.72, 0.32), rotationY, "motelMachine");
    stats.motelDetails += 4;
  }

  const pylon = new THREE.Group();
  pylon.position.set(8.25, 0, -9.85);
  const pylonPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.25, 10), trimMaterial);
  pylonPost.position.y = 2.05;
  pylon.add(pylonPost);
  const pylonFace = new THREE.Mesh(new THREE.PlaneGeometry(2.38, 1.08), createMotelVacancyMaterial());
  pylonFace.position.set(0, 3.65, -0.08);
  pylonFace.rotation.y = Math.PI;
  pylonFace.scale.x = -1;
  pylon.add(pylonFace);
  for (const yLine of [3.12, 4.16]) {
    const neonLine = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.06, 0.06), neonMaterial.clone());
    neonLine.position.set(0, yLine, -0.1);
    pylon.add(neonLine);
    animatedProps.push({ kind: "motelNeon", material: neonLine.material, baseIntensity: 0.95, phase: range(0, Math.PI * 2) });
    stats.motelDetails += 1;
  }
  group.add(pylon);
  addStaticCollisionBox(localToWorld(8.25, 2.05, -9.85), new CANNON.Vec3(0.28, 2.12, 0.28), rotationY, "motelPylon");
  stats.motelDetails += 4;

  const parkingText = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 1.28), createMotelParkingMaterial());
  parkingText.position.set(2.0, 0.13, -6.0);
  parkingText.rotation.x = -Math.PI / 2;
  group.add(parkingText);
  for (const stripeX of [-9.2, -7.0, -4.8, -2.6, -0.4, 1.8, 4.0, 6.2, 8.4]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 4.85), railMaterial);
    stripe.position.set(stripeX, 0.15, -6.15);
    group.add(stripe);
    stats.motelDetails += 1;
  }

  createMotelParkedCar(group, 2.8, -6.6, 0.03, 0xb84438, rubberMaterial);
  createMotelParkedCar(group, 6.6, -6.25, -0.04, 0x315f83, rubberMaterial);
  addStaticCollisionBox(localToWorld(2.8, 0.62, -6.6), new CANNON.Vec3(1.05, 0.58, 0.56), rotationY + 0.03, "motelParkedCar");
  addStaticCollisionBox(localToWorld(6.6, 0.62, -6.25), new CANNON.Vec3(1.05, 0.58, 0.56), rotationY - 0.04, "motelParkedCar");

  scene.add(group);
  addStaticCollisionBox(localToWorld(0, 2.5, 0.42), new CANNON.Vec3(9.35, 2.5, 1.85), rotationY, "motelBuilding");

  stats.motelDetails += 42;
  stats.urbanProps += 1;
  stats.landmarks += 1;
}

function createMotelParkedCar(parent, x, z, rotationY, color, rubberMaterial) {
  const carGroup = new THREE.Group();
  carGroup.position.set(x, 0, z);
  carGroup.rotation.y = rotationY;
  const bodyMaterial = new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.08 });
  const glassMaterial = new THREE.MeshStandardMaterial({ color: 0x1f3f4a, roughness: 0.22, transparent: true, opacity: 0.72 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.55, 1.02), bodyMaterial);
  body.position.y = 0.54;
  body.castShadow = true;
  carGroup.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.46, 0.82), glassMaterial);
  cabin.position.set(-0.12, 0.94, 0);
  carGroup.add(cabin);
  for (const wheelX of [-0.72, 0.72]) {
    for (const wheelZ of [-0.55, 0.55]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), rubberMaterial);
      wheel.position.set(wheelX, 0.28, wheelZ);
      wheel.rotation.z = Math.PI / 2;
      carGroup.add(wheel);
      stats.motelDetails += 1;
    }
  }
  for (const lightX of [-0.82, 0.82]) {
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.2), new THREE.MeshStandardMaterial({ color: 0xf0e6b8, emissive: 0x5a4a20, emissiveIntensity: 0.25 }));
    light.position.set(1.0, 0.58, lightX * 0.58);
    carGroup.add(light);
    stats.motelDetails += 1;
  }
  parent.add(carGroup);
  stats.motelDetails += 6;
}

function createCityPark(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const grassMaterial = new THREE.MeshStandardMaterial({ color: 0x4f7a42, roughness: 0.94 });
  const pathMaterial = new THREE.MeshStandardMaterial({ color: 0x858c88, roughness: 0.88 });
  const courtMaterial = new THREE.MeshStandardMaterial({ color: 0x2e5966, roughness: 0.84 });
  const lineMaterial = new THREE.MeshStandardMaterial({ color: 0xf0e6c2, roughness: 0.56 });
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x30393b, roughness: 0.46, metalness: 0.22 });
  const benchMaterial = new THREE.MeshStandardMaterial({ color: 0x8b6041, roughness: 0.78 });
  const rampMaterial = new THREE.MeshStandardMaterial({ color: 0x5b6365, roughness: 0.78, metalness: 0.08 });
  const waterMaterial = new THREE.MeshBasicMaterial({
    color: 0x68b8cc,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const lampMaterial = new THREE.MeshStandardMaterial({
    color: 0xffe2a0,
    emissive: 0xffbc56,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });

  const localToWorld = (lx, ly, lz) =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(new THREE.Vector3(x, 0, z));

  const lawn = new THREE.Mesh(new THREE.BoxGeometry(31.0, 0.06, 22.5), grassMaterial);
  lawn.position.set(0, 0.08, 0);
  lawn.receiveShadow = true;
  group.add(lawn);

  const pathA = new THREE.Mesh(new THREE.BoxGeometry(30.0, 0.07, 1.45), pathMaterial);
  pathA.position.set(0, 0.13, 0.4);
  pathA.receiveShadow = true;
  group.add(pathA);
  const pathB = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.075, 21.0), pathMaterial);
  pathB.position.set(-10.0, 0.14, 0);
  pathB.receiveShadow = true;
  group.add(pathB);
  stats.parkDetails += 2;

  const signPanel = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 1.0), createParkSignMaterial());
  signPanel.position.set(-14.8, 1.45, -8.6);
  signPanel.rotation.y = Math.PI;
  signPanel.scale.x = -1;
  group.add(signPanel);
  for (const postX of [-15.6, -14.0]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.72, 8), metalMaterial);
    post.position.set(postX, 0.86, -8.62);
    group.add(post);
    stats.parkDetails += 1;
  }

  const court = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.06, 7.0), courtMaterial);
  court.position.set(6.2, 0.16, -4.1);
  court.receiveShadow = true;
  group.add(court);
  for (const lineZ of [-7.25, -0.95]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.045, 0.08), lineMaterial);
    line.position.set(6.2, 0.21, lineZ);
    group.add(line);
    stats.parkDetails += 1;
  }
  for (const lineX of [0.9, 11.5, 6.2]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 6.35), lineMaterial);
    line.position.set(lineX, 0.215, -4.1);
    group.add(line);
    stats.parkDetails += 1;
  }
  const centerCircle = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.035, 8, 36), lineMaterial);
  centerCircle.position.set(6.2, 0.24, -4.1);
  centerCircle.rotation.x = Math.PI / 2;
  group.add(centerCircle);
  stats.parkDetails += 1;

  for (const hoopX of [1.3, 11.1]) {
    const hoop = new THREE.Group();
    hoop.position.set(hoopX, 0, -4.1);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 2.75, 8), metalMaterial);
    pole.position.y = 1.38;
    hoop.add(pole);
    const backboard = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.62, 0.08), lineMaterial);
    backboard.position.set(hoopX < 6 ? 0.35 : -0.35, 2.45, 0);
    hoop.add(backboard);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 8, 20), new THREE.MeshStandardMaterial({ color: 0xd06035, roughness: 0.42 }));
    rim.position.set(hoopX < 6 ? 0.72 : -0.72, 2.22, 0);
    rim.rotation.y = Math.PI / 2;
    hoop.add(rim);
    const net = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.13, 0.36, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xf0ebd8, transparent: true, opacity: 0.46, wireframe: true }));
    net.position.set(hoopX < 6 ? 0.72 : -0.72, 2.0, 0);
    hoop.add(net);
    group.add(hoop);
    addStaticCollisionBox(localToWorld(hoopX, 1.38, -4.1), new CANNON.Vec3(0.16, 1.38, 0.16), rotationY, "parkHoop");
    stats.parkDetails += 4;
  }

  const skatePad = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.06, 5.3), pathMaterial);
  skatePad.position.set(-5.2, 0.16, -6.0);
  skatePad.receiveShadow = true;
  group.add(skatePad);
  for (const [rampX, rampZ, angle] of [
    [-7.9, -6.2, 0.38],
    [-2.7, -5.55, -0.36],
  ]) {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.62, 1.8), rampMaterial);
    ramp.position.set(rampX, 0.48, rampZ);
    ramp.rotation.x = angle;
    ramp.castShadow = true;
    group.add(ramp);
    addStaticCollisionBox(localToWorld(rampX, 0.48, rampZ), new CANNON.Vec3(1.15, 0.31, 0.9), rotationY, "parkSkateRamp");
    stats.parkDetails += 1;
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.08), metalMaterial);
  rail.position.set(-5.1, 0.66, -3.72);
  rail.rotation.y = -0.08;
  group.add(rail);
  for (const railX of [-6.5, -3.7]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.68, 8), metalMaterial);
    post.position.set(railX, 0.36, -3.72);
    group.add(post);
    stats.parkDetails += 1;
  }
  stats.parkDetails += 2;

  const fountain = new THREE.Group();
  fountain.position.set(-10.0, 0, 5.3);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.32, 32), pathMaterial);
  basin.position.y = 0.28;
  basin.castShadow = true;
  fountain.add(basin);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, 0.055, 32), waterMaterial.clone());
  water.position.y = 0.5;
  fountain.add(water);
  animatedProps.push({ kind: "parkWater", group: water, material: water.material, baseOpacity: 0.5, phase: range(0, Math.PI * 2) });
  for (const [jetX, jetZ, jetH] of [
    [0, 0, 0.8],
    [-0.38, 0.22, 0.48],
    [0.38, 0.22, 0.48],
    [0, -0.42, 0.55],
  ]) {
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, jetH, 8), waterMaterial.clone());
    jet.position.set(jetX, 0.53 + jetH / 2, jetZ);
    fountain.add(jet);
    animatedProps.push({ kind: "parkWater", group: jet, material: jet.material, baseOpacity: 0.42, phase: range(0, Math.PI * 2) });
    stats.parkDetails += 1;
  }
  group.add(fountain);
  stats.parkDetails += 3;

  const rules = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.86), createParkRulesMaterial());
  rules.position.set(-8.1, 1.25, 7.45);
  rules.rotation.y = Math.PI;
  rules.scale.x = -1;
  group.add(rules);
  const map = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.96), createParkTrailMapMaterial());
  map.position.set(-11.75, 1.28, -0.8);
  map.rotation.y = -Math.PI / 2;
  group.add(map);
  stats.parkDetails += 2;

  for (const [benchX, benchZ, benchRot] of [
    [-13.1, 4.2, Math.PI / 2],
    [-6.5, 3.2, 0],
    [2.2, 4.2, 0],
    [12.3, 1.2, -Math.PI / 2],
  ]) {
    createParkBench(group, benchX, benchZ, benchRot, benchMaterial, metalMaterial);
  }

  for (const [tableX, tableZ] of [
    [5.8, 5.8],
    [9.6, 5.2],
  ]) {
    createParkPicnicTable(group, tableX, tableZ, benchMaterial, metalMaterial);
  }

  for (const [treeX, treeZ, scale] of [
    [-14.0, -3.8, 1.05],
    [-13.3, 8.4, 0.9],
    [-2.2, 8.8, 1.0],
    [13.0, 7.0, 0.95],
    [14.2, -8.6, 0.9],
    [-0.8, -10.0, 0.82],
  ]) {
    createParkTree(group, treeX, treeZ, scale);
  }

  for (const [lampX, lampZ] of [
    [-13.6, 0.2],
    [-0.2, 0.72],
    [13.8, -0.4],
    [9.8, 8.4],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 3.2, 8), metalMaterial);
    pole.position.set(lampX, 1.6, lampZ);
    group.add(pole);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), lampMaterial.clone());
    lamp.position.set(lampX, 3.18, lampZ);
    group.add(lamp);
    animatedProps.push({ kind: "parkLight", material: lamp.material, baseIntensity: 0.75, phase: range(0, Math.PI * 2) });
    stats.parkDetails += 2;
  }

  for (const [binX, binZ] of [
    [-9.0, 1.55],
    [3.8, 0.98],
    [11.4, 4.1],
  ]) {
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.62, 12), metalMaterial);
    bin.position.set(binX, 0.42, binZ);
    group.add(bin);
    stats.parkDetails += 1;
  }

  scene.add(group);
  addStaticCollisionBox(localToWorld(-14.8, 0.86, -8.62), new CANNON.Vec3(0.95, 0.86, 0.18), rotationY, "parkSign");

  stats.parkDetails += 46;
  stats.urbanProps += 1;
  stats.landmarks += 1;
}

function createParkBench(parent, x, z, rotationY, benchMaterial, metalMaterial) {
  const bench = new THREE.Group();
  bench.position.set(x, 0, z);
  bench.rotation.y = rotationY;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.42), benchMaterial);
  seat.position.y = 0.5;
  bench.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.5, 0.12), benchMaterial);
  back.position.set(0, 0.8, 0.24);
  bench.add(back);
  for (const legX of [-0.58, 0.58]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 0.08), metalMaterial);
    leg.position.set(legX, 0.25, -0.1);
    bench.add(leg);
    stats.parkDetails += 1;
  }
  parent.add(bench);
  stats.parkDetails += 2;
}

function createParkPicnicTable(parent, x, z, woodMaterial, metalMaterial) {
  const table = new THREE.Group();
  table.position.set(x, 0, z);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 0.62), woodMaterial);
  top.position.y = 0.68;
  table.add(top);
  for (const seatZ of [-0.62, 0.62]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.28), woodMaterial);
    seat.position.set(0, 0.48, seatZ);
    table.add(seat);
    stats.parkDetails += 1;
  }
  for (const legX of [-0.52, 0.52]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.68, 0.08), metalMaterial);
    leg.position.set(legX, 0.34, 0);
    leg.rotation.z = legX < 0 ? -0.18 : 0.18;
    table.add(leg);
    stats.parkDetails += 1;
  }
  parent.add(table);
  stats.parkDetails += 1;
}

function createParkTree(parent, x, z, scale) {
  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x765139, roughness: 0.82 });
  const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x2f6f3c, roughness: 0.88 });
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.23, 1.85, 10), trunkMaterial);
  trunk.position.y = 0.92;
  tree.add(trunk);
  for (const [leafX, leafY, leafZ, leafScale] of [
    [0, 2.0, 0, 1.0],
    [-0.38, 1.76, 0.12, 0.76],
    [0.38, 1.76, -0.08, 0.76],
  ]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.82 * leafScale, 14, 9), leafMaterial);
    leaf.position.set(leafX, leafY, leafZ);
    leaf.scale.y = 0.82;
    tree.add(leaf);
    stats.parkDetails += 1;
  }
  parent.add(tree);
  stats.parkDetails += 1;
}

function createStormDrainChannel(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const concreteMaterial = new THREE.MeshStandardMaterial({ color: 0x7d8583, roughness: 0.92 });
  const darkConcreteMaterial = new THREE.MeshStandardMaterial({ color: 0x535d5d, roughness: 0.88 });
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x2c3638, roughness: 0.48, metalness: 0.22 });
  const grateMaterial = new THREE.MeshStandardMaterial({ color: 0x182022, roughness: 0.52, metalness: 0.3 });
  const warningMaterial = new THREE.MeshStandardMaterial({ color: 0xd6b342, roughness: 0.48 });
  const waterMaterial = new THREE.MeshBasicMaterial({
    color: 0x3f91a3,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const truckMaterial = new THREE.MeshStandardMaterial({ color: 0xd4bd64, roughness: 0.56, metalness: 0.08 });
  const glassMaterial = new THREE.MeshStandardMaterial({ color: 0x1f3f4a, roughness: 0.22, transparent: true, opacity: 0.72 });
  const rubberMaterial = new THREE.MeshStandardMaterial({ color: 0x111719, roughness: 0.84 });

  const localToWorld = (lx, ly, lz) =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(new THREE.Vector3(x, 0, z));

  const apron = new THREE.Mesh(new THREE.BoxGeometry(35.5, 0.06, 15.0), darkConcreteMaterial);
  apron.position.set(0, 0.07, 0);
  apron.receiveShadow = true;
  group.add(apron);

  const channelFloor = new THREE.Mesh(new THREE.BoxGeometry(31.5, 0.08, 4.8), concreteMaterial);
  channelFloor.position.set(0, 0.1, 0);
  channelFloor.receiveShadow = true;
  group.add(channelFloor);

  const water = new THREE.Mesh(new THREE.BoxGeometry(28.0, 0.045, 1.46), waterMaterial.clone());
  water.position.set(0, 0.18, 0);
  group.add(water);
  animatedProps.push({ kind: "drainWater", group: water, material: water.material, baseOpacity: 0.42, phase: range(0, Math.PI * 2) });
  stats.drainDetails += 3;

  for (const wallZ of [-2.95, 2.95]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(32.0, 1.45, 0.42), concreteMaterial);
    wall.position.set(0, 0.78, wallZ);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
    addStaticCollisionBox(localToWorld(0, 0.78, wallZ), new CANNON.Vec3(16.0, 0.72, 0.22), rotationY, "stormDrainWall");
    for (let seamX = -14.5; seamX <= 14.6; seamX += 3.0) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.18, 0.035), darkConcreteMaterial);
      seam.position.set(seamX, 0.86, wallZ + (wallZ < 0 ? -0.23 : 0.23));
      group.add(seam);
      stats.drainDetails += 1;
    }
    stats.drainDetails += 2;
  }

  for (const pipeX of [-12.6, 12.6]) {
    const pipeGroup = new THREE.Group();
    pipeGroup.position.set(pipeX, 0, -3.28);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.55, 24, 1, true), darkConcreteMaterial);
    pipe.position.y = 0.82;
    pipe.rotation.x = Math.PI / 2;
    pipeGroup.add(pipe);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.055, 8, 24), metalMaterial);
    rim.position.y = 0.82;
    rim.rotation.x = Math.PI / 2;
    pipeGroup.add(rim);
    for (let bar = -0.48; bar <= 0.49; bar += 0.24) {
      const grate = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.35, 0.045), grateMaterial);
      grate.position.set(bar, 0.82, -0.28);
      pipeGroup.add(grate);
      stats.drainDetails += 1;
    }
    group.add(pipeGroup);
    stats.drainDetails += 4;
  }

  for (const [grateX, grateZ] of [
    [-6.8, -3.35],
    [0, 3.35],
    [7.2, -3.35],
  ]) {
    const grateFrame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 0.76), grateMaterial);
    grateFrame.position.set(grateX, 0.28, grateZ);
    group.add(grateFrame);
    for (let slatX = -0.45; slatX <= 0.46; slatX += 0.22) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.66), metalMaterial);
      slat.position.set(grateX + slatX, 0.35, grateZ);
      group.add(slat);
      stats.drainDetails += 1;
    }
    stats.drainDetails += 1;
  }

  for (const ladderX of [-4.2, 9.4]) {
    for (let rungY = 0.55; rungY <= 1.45; rungY += 0.24) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.045, 0.055), metalMaterial);
      rung.position.set(ladderX, rungY, -3.25);
      group.add(rung);
      stats.drainDetails += 1;
    }
    for (const sideX of [-0.42, 0.42]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.18, 0.055), metalMaterial);
      rail.position.set(ladderX + sideX, 1.0, -3.25);
      group.add(rail);
      stats.drainDetails += 1;
    }
  }

  for (let postX = -16.6; postX <= 16.7; postX += 1.9) {
    for (const fenceZ of [-6.6, 6.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.052, 1.55, 8), metalMaterial);
      post.position.set(postX, 0.82, fenceZ);
      group.add(post);
      stats.drainDetails += 1;
    }
  }
  for (const fenceZ of [-6.6, 6.6]) {
    for (const railY of [0.65, 1.28]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(33.5, 0.045, 0.045), metalMaterial);
      rail.position.set(0, railY, fenceZ);
      group.add(rail);
      stats.drainDetails += 1;
    }
    for (let meshX = -15.8; meshX <= 15.9; meshX += 1.6) {
      const meshBar = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.1, 0.035), grateMaterial);
      meshBar.position.set(meshX, 0.96, fenceZ);
      meshBar.rotation.z = 0.28;
      group.add(meshBar);
      stats.drainDetails += 1;
    }
  }

  const gate = new THREE.Group();
  gate.position.set(-16.2, 0, 0);
  const gatePanel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.32, 3.2), metalMaterial);
  gatePanel.position.y = 0.78;
  gate.add(gatePanel);
  const gateSign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.78), createDrainWarningMaterial());
  gateSign.position.set(-0.08, 1.12, 0);
  gateSign.rotation.y = -Math.PI / 2;
  gate.add(gateSign);
  group.add(gate);
  addStaticCollisionBox(localToWorld(-16.2, 0.78, 0), new CANNON.Vec3(0.12, 0.68, 1.62), rotationY, "stormDrainGate");
  stats.drainDetails += 4;

  const outfall = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.86), createDrainOutfallMaterial());
  outfall.position.set(14.6, 1.32, 3.22);
  outfall.rotation.y = Math.PI;
  outfall.scale.x = -1;
  group.add(outfall);

  for (const signX of [-9.8, 2.8, 13.6]) {
    const sign = new THREE.Group();
    sign.position.set(signX, 0, 6.05);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.75, 8), metalMaterial);
    pole.position.y = 0.86;
    sign.add(pole);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.58), createDrainSmallSignMaterial(signX < -8 ? "NO ENTRY" : signX < 5 ? "FLASH FLOOD" : "DEPTH 3 FT"));
    face.position.set(0, 1.62, 0);
    face.rotation.y = Math.PI;
    face.scale.x = -1;
    sign.add(face);
    group.add(sign);
    stats.drainDetails += 3;
  }

  const truck = new THREE.Group();
  truck.position.set(8.6, 0, -8.25);
  truck.rotation.y = -0.08;
  const truckBody = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.72, 1.35), truckMaterial);
  truckBody.position.y = 0.68;
  truckBody.castShadow = true;
  truck.add(truckBody);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.92, 1.24), truckMaterial);
  cab.position.set(1.2, 0.96, 0);
  truck.add(cab);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.82), glassMaterial);
  windshield.position.set(1.78, 1.08, 0);
  truck.add(windshield);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.42), createDrainTruckLabelMaterial());
  label.position.set(-0.4, 0.78, -0.7);
  label.rotation.y = Math.PI;
  label.scale.x = -1;
  truck.add(label);
  for (const wheelX of [-0.95, 1.0]) {
    for (const wheelZ of [-0.72, 0.72]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 14), rubberMaterial);
      wheel.position.set(wheelX, 0.32, wheelZ);
      wheel.rotation.z = Math.PI / 2;
      truck.add(wheel);
      stats.drainDetails += 1;
    }
  }
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), warningMaterial.clone());
  beacon.position.set(0.62, 1.54, 0);
  truck.add(beacon);
  animatedProps.push({ kind: "drainBeacon", material: beacon.material, baseIntensity: 0.6, phase: 0 });
  group.add(truck);
  addStaticCollisionBox(localToWorld(8.6, 0.72, -8.25), new CANNON.Vec3(1.72, 0.72, 0.74), rotationY - 0.08, "stormDrainTruck");
  stats.drainDetails += 10;

  for (const [coneX, coneZ] of [
    [5.2, -6.8],
    [6.1, -7.6],
    [11.2, -6.9],
    [12.1, -7.7],
  ]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 14), new THREE.MeshStandardMaterial({ color: 0xf07828, roughness: 0.5 }));
    cone.position.set(coneX, 0.4, coneZ);
    group.add(cone);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.035, 14), new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.34 }));
    stripe.position.set(coneX, 0.43, coneZ);
    group.add(stripe);
    stats.drainDetails += 2;
  }

  for (const bagX of [-15.1, -14.55, -14.0, 13.4, 13.95, 14.5]) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.34), new THREE.MeshStandardMaterial({ color: 0xb59a68, roughness: 0.86 }));
    bag.position.set(bagX, 0.24, -2.6);
    bag.rotation.y = range(-0.18, 0.18);
    group.add(bag);
    stats.drainDetails += 1;
  }

  scene.add(group);

  stats.drainDetails += 44;
  stats.urbanProps += 1;
  stats.landmarks += 1;
}

function createImpoundYard(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const asphaltMaterial = new THREE.MeshStandardMaterial({ color: 0x3f484a, roughness: 0.92 });
  const officeMaterial = new THREE.MeshStandardMaterial({ color: 0xc7b987, roughness: 0.72 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x242d2f, roughness: 0.52, metalness: 0.14 });
  const fenceMaterial = new THREE.MeshStandardMaterial({ color: 0x9ca4a4, roughness: 0.42, metalness: 0.28 });
  const glassMaterial = new THREE.MeshStandardMaterial({ color: 0x8db7c5, roughness: 0.22, transparent: true, opacity: 0.62 });
  const rubberMaterial = new THREE.MeshStandardMaterial({ color: 0x111719, roughness: 0.84 });
  const rustMaterial = new THREE.MeshStandardMaterial({ color: 0x8c5541, roughness: 0.86, metalness: 0.08 });
  const yellowMaterial = new THREE.MeshStandardMaterial({ color: 0xd8b942, roughness: 0.5 });
  const redMaterial = new THREE.MeshStandardMaterial({ color: 0xb84238, roughness: 0.62 });
  const blueMaterial = new THREE.MeshStandardMaterial({ color: 0x315f83, roughness: 0.58 });

  const localToWorld = (lx, ly, lz) =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(new THREE.Vector3(x, 0, z));

  const lot = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.07, 16.4), asphaltMaterial);
  lot.position.set(0, 0.08, -2.2);
  lot.receiveShadow = true;
  group.add(lot);

  const office = new THREE.Group();
  office.position.set(-7.4, 0, -5.0);
  const officeBody = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.35, 3.0), officeMaterial);
  officeBody.position.y = 1.28;
  officeBody.castShadow = true;
  office.add(officeBody);
  const officeRoof = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.28, 3.25), trimMaterial);
  officeRoof.position.y = 2.62;
  office.add(officeRoof);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.62), createImpoundSignMaterial());
  sign.position.set(0, 2.08, -1.58);
  sign.rotation.y = Math.PI;
  sign.scale.x = -1;
  office.add(sign);
  const window = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.74, 0.06), glassMaterial);
  window.position.set(-1.2, 1.28, -1.54);
  office.add(window);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.6, 0.08), trimMaterial);
  door.position.set(1.48, 0.92, -1.56);
  office.add(door);
  const feeBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.68), createImpoundFeeMaterial());
  feeBoard.position.set(2.15, 1.32, -1.62);
  feeBoard.rotation.y = Math.PI;
  feeBoard.scale.x = -1;
  office.add(feeBoard);
  group.add(office);
  addStaticCollisionBox(localToWorld(-7.4, 1.25, -5.0), new CANNON.Vec3(2.85, 1.25, 1.55), rotationY, "impoundOffice");
  stats.impoundDetails += 10;

  for (let postX = -11.8; postX <= 11.9; postX += 1.55) {
    for (const fenceZ of [-9.85, 5.45]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1.62, 8), fenceMaterial);
      post.position.set(postX, 0.86, fenceZ);
      group.add(post);
      stats.impoundDetails += 1;
    }
  }
  for (let postZ = -8.45; postZ <= 4.2; postZ += 1.55) {
    for (const fenceX of [-12.3, 12.3]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1.62, 8), fenceMaterial);
      post.position.set(fenceX, 0.86, postZ);
      group.add(post);
      stats.impoundDetails += 1;
    }
  }
  for (const fenceZ of [-9.85, 5.45]) {
    for (const railY of [0.66, 1.3]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.045, 0.045), fenceMaterial);
      rail.position.set(0, railY, fenceZ);
      group.add(rail);
      stats.impoundDetails += 1;
    }
    for (let meshX = -11.2; meshX <= 11.3; meshX += 1.4) {
      const meshBar = new THREE.Mesh(new THREE.BoxGeometry(0.034, 1.12, 0.034), fenceMaterial);
      meshBar.position.set(meshX, 0.98, fenceZ);
      meshBar.rotation.z = 0.28;
      group.add(meshBar);
      stats.impoundDetails += 1;
    }
  }
  for (const fenceX of [-12.3, 12.3]) {
    for (const railY of [0.66, 1.3]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 13.6), fenceMaterial);
      rail.position.set(fenceX, railY, -2.2);
      group.add(rail);
      stats.impoundDetails += 1;
    }
  }

  const gate = new THREE.Group();
  gate.position.set(11.8, 0, -2.2);
  const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.42, 5.0), fenceMaterial);
  gateFrame.position.y = 0.84;
  gate.add(gateFrame);
  const gateSign = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.82), createImpoundGateMaterial());
  gateSign.position.set(-0.08, 1.16, 0);
  gateSign.rotation.y = -Math.PI / 2;
  gate.add(gateSign);
  group.add(gate);
  addStaticCollisionBox(localToWorld(11.8, 0.84, -2.2), new CANNON.Vec3(0.12, 0.72, 2.52), rotationY, "impoundGate");
  stats.impoundDetails += 4;

  createTowTruck(group, 4.2, -6.8, -0.05, yellowMaterial, trimMaterial, glassMaterial, rubberMaterial);
  addStaticCollisionBox(localToWorld(4.2, 0.9, -6.8), new CANNON.Vec3(2.25, 0.92, 0.82), rotationY - 0.05, "towTruck");

  createImpoundWreck(group, -2.1, -5.9, 0.18, redMaterial, rustMaterial, glassMaterial, rubberMaterial, "HOLD 17");
  createImpoundWreck(group, 3.3, 1.2, -0.22, blueMaterial, rustMaterial, glassMaterial, rubberMaterial, "LIEN");
  createImpoundWreck(group, -6.0, 1.0, 0.1, rustMaterial, rustMaterial, glassMaterial, rubberMaterial, "EVID");
  addStaticCollisionBox(localToWorld(-2.1, 0.58, -5.9), new CANNON.Vec3(1.1, 0.58, 0.62), rotationY + 0.18, "impoundWreck");
  addStaticCollisionBox(localToWorld(3.3, 0.58, 1.2), new CANNON.Vec3(1.1, 0.58, 0.62), rotationY - 0.22, "impoundWreck");
  addStaticCollisionBox(localToWorld(-6.0, 0.58, 1.0), new CANNON.Vec3(1.1, 0.58, 0.62), rotationY + 0.1, "impoundWreck");

  for (const [stackX, stackZ, count] of [
    [-10.0, 2.2, 4],
    [-9.15, 2.9, 3],
    [8.8, 2.55, 5],
  ]) {
    for (let i = 0; i < count; i += 1) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 8, 18), rubberMaterial);
      tire.position.set(stackX, 0.3 + i * 0.18, stackZ);
      tire.rotation.x = Math.PI / 2;
      group.add(tire);
      stats.impoundDetails += 1;
    }
  }

  const plateRack = new THREE.Group();
  plateRack.position.set(-9.6, 0, -1.15);
  const rackBack = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.15, 0.08), trimMaterial);
  rackBack.position.y = 0.96;
  plateRack.add(rackBack);
  for (let i = 0; i < 6; i += 1) {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.14), createImpoundPlateMaterial(`OC${17 + i}`));
    plate.position.set(-0.36 + (i % 2) * 0.72, 0.64 + Math.floor(i / 2) * 0.26, -0.06);
    plate.rotation.y = Math.PI;
    plate.scale.x = -1;
    plateRack.add(plate);
    stats.impoundDetails += 1;
  }
  group.add(plateRack);
  stats.impoundDetails += 2;

  for (const [coneX, coneZ] of [
    [8.4, -4.9],
    [8.8, -0.3],
    [9.2, 3.8],
    [-3.8, -7.8],
  ]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 14), new THREE.MeshStandardMaterial({ color: 0xf07828, roughness: 0.5 }));
    cone.position.set(coneX, 0.4, coneZ);
    group.add(cone);
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.035, 14), new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.34 }));
    stripe.position.set(coneX, 0.43, coneZ);
    group.add(stripe);
    stats.impoundDetails += 2;
  }

  const lotText = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.24), createImpoundLotMarkingMaterial());
  lotText.position.set(1.4, 0.13, 4.0);
  lotText.rotation.x = -Math.PI / 2;
  group.add(lotText);
  for (const lineX of [-8.8, -6.5, -4.2, -1.9, 0.4, 2.7, 5.0, 7.3]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 4.0), yellowMaterial);
    stripe.position.set(lineX, 0.15, 2.75);
    group.add(stripe);
    stats.impoundDetails += 1;
  }

  scene.add(group);
  stats.impoundDetails += 36;
  stats.urbanProps += 1;
  stats.landmarks += 1;
}

function createTowTruck(parent, x, z, rotationY, bodyMaterial, trimMaterial, glassMaterial, rubberMaterial) {
  const truck = new THREE.Group();
  truck.position.set(x, 0, z);
  truck.rotation.y = rotationY;
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 1.35), bodyMaterial);
  body.position.y = 0.68;
  body.castShadow = true;
  truck.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 1.25), bodyMaterial);
  cab.position.set(1.15, 0.95, 0);
  truck.add(cab);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.82), glassMaterial);
  windshield.position.set(1.73, 1.08, 0);
  truck.add(windshield);
  const boom = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.12, 0.12), trimMaterial);
  boom.position.set(-0.78, 1.45, 0);
  boom.rotation.z = 0.44;
  truck.add(boom);
  const hookLine = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 6), trimMaterial);
  hookLine.position.set(-1.6, 1.02, 0);
  truck.add(hookLine);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 12), trimMaterial);
  hook.position.set(-1.6, 0.64, 0);
  hook.rotation.x = Math.PI / 2;
  truck.add(hook);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.38), createTowTruckLabelMaterial());
  label.position.set(0.18, 0.76, -0.7);
  label.rotation.y = Math.PI;
  label.scale.x = -1;
  truck.add(label);
  for (const wheelX of [-0.95, 1.05]) {
    for (const wheelZ of [-0.72, 0.72]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 14), rubberMaterial);
      wheel.position.set(wheelX, 0.32, wheelZ);
      wheel.rotation.z = Math.PI / 2;
      truck.add(wheel);
      stats.impoundDetails += 1;
    }
  }
  parent.add(truck);
  stats.impoundDetails += 10;
}

function createImpoundWreck(parent, x, z, rotationY, bodyMaterial, rustMaterial, glassMaterial, rubberMaterial, tagLabel) {
  const car = new THREE.Group();
  car.position.set(x, 0, z);
  car.rotation.y = rotationY;
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.55, 1.08), bodyMaterial);
  body.position.y = 0.5;
  body.castShadow = true;
  car.add(body);
  const hoodDent = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.74), rustMaterial);
  hoodDent.position.set(0.65, 0.82, 0);
  hoodDent.rotation.z = -0.16;
  car.add(hoodDent);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 0.82), glassMaterial);
  cabin.position.set(-0.22, 0.85, 0);
  cabin.rotation.z = 0.05;
  car.add(cabin);
  for (const wheelX of [-0.72, 0.72]) {
    for (const wheelZ of [-0.58, 0.58]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), rubberMaterial);
      wheel.position.set(wheelX, 0.24, wheelZ);
      wheel.rotation.z = Math.PI / 2;
      car.add(wheel);
      stats.impoundDetails += 1;
    }
  }
  const ticket = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.3), createImpoundTicketMaterial(tagLabel));
  ticket.position.set(-0.1, 1.1, -0.58);
  ticket.rotation.y = Math.PI;
  ticket.scale.x = -1;
  car.add(ticket);
  parent.add(car);
  stats.impoundDetails += 8;
}

function createWeaponRange(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const concreteMaterial = new THREE.MeshStandardMaterial({ color: 0x6c7474, roughness: 0.9 });
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x4a5557, roughness: 0.78, metalness: 0.06 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x20282a, roughness: 0.52, metalness: 0.18 });
  const glassMaterial = new THREE.MeshStandardMaterial({ color: 0x82b0bd, roughness: 0.24, transparent: true, opacity: 0.62 });
  const brassMaterial = new THREE.MeshStandardMaterial({ color: 0xc9a04a, roughness: 0.34, metalness: 0.34 });
  const redMaterial = new THREE.MeshStandardMaterial({ color: 0xb93b35, roughness: 0.58 });
  const blueMaterial = new THREE.MeshStandardMaterial({ color: 0x315f83, roughness: 0.58 });
  const rubberMaterial = new THREE.MeshStandardMaterial({ color: 0x111719, roughness: 0.84 });
  const paperMaterial = new THREE.MeshStandardMaterial({ color: 0xe8e0c4, roughness: 0.66 });
  const crateMaterial = new THREE.MeshStandardMaterial({ color: 0x55624d, roughness: 0.74 });
  const neonMaterial = new THREE.MeshStandardMaterial({
    color: 0xffd45a,
    emissive: 0xd69a20,
    emissiveIntensity: 0.9,
    roughness: 0.22,
  });

  const localToWorld = (lx, ly, lz) =>
    new THREE.Vector3(lx, ly, lz)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
      .add(new THREE.Vector3(x, 0, z));

  const pad = new THREE.Mesh(new THREE.BoxGeometry(25.5, 0.06, 16.2), concreteMaterial);
  pad.position.set(0, 0.08, -4.9);
  pad.receiveShadow = true;
  group.add(pad);

  const building = new THREE.Mesh(new THREE.BoxGeometry(17.8, 5.0, 5.2), wallMaterial);
  building.position.set(0, 2.5, 0.35);
  building.castShadow = true;
  building.receiveShadow = true;
  group.add(building);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.42, 5.8), trimMaterial);
  roof.position.set(0, 5.18, 0.18);
  roof.castShadow = true;
  group.add(roof);

  const signBack = new THREE.Mesh(new THREE.BoxGeometry(8.25, 0.86, 0.18), trimMaterial);
  signBack.position.set(0, 4.36, -2.38);
  group.add(signBack);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.85, 0.64), createRangeSignMaterial());
  sign.position.set(0, 4.36, -2.5);
  sign.rotation.y = Math.PI;
  sign.scale.x = -1;
  group.add(sign);
  const neonLine = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.06, 0.08), neonMaterial.clone());
  neonLine.position.set(0, 4.78, -2.56);
  group.add(neonLine);
  animatedProps.push({ kind: "rangeNeon", material: neonLine.material, baseIntensity: 0.9, phase: range(0, Math.PI * 2) });

  const entranceFrame = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.25, 0.14), trimMaterial);
  entranceFrame.position.set(-6.0, 1.35, -2.32);
  group.add(entranceFrame);
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.8, 0.08), trimMaterial);
  door.position.set(-6.34, 1.12, -2.42);
  group.add(door);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.82, 0.04), glassMaterial);
  doorGlass.position.set(-6.34, 1.44, -2.47);
  group.add(doorGlass);
  const hours = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.62), createRangeSmallLabelMaterial("OPEN 10-9"));
  hours.position.set(-5.32, 1.55, -2.48);
  hours.rotation.y = Math.PI;
  hours.scale.x = -1;
  group.add(hours);

  for (const windowX of [-3.4, -1.8, 2.25, 4.1, 6.0]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.92, 0.1), trimMaterial);
    frame.position.set(windowX, 2.15, -2.32);
    group.add(frame);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.68, 0.055), glassMaterial);
    pane.position.set(windowX, 2.15, -2.42);
    group.add(pane);
    for (const barX of [-0.26, 0.26]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.78, 0.035), brassMaterial);
      bar.position.set(windowX + barX, 2.15, -2.49);
      group.add(bar);
      stats.rangeDetails += 1;
    }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.14), brassMaterial);
    sill.position.set(windowX, 1.62, -2.42);
    group.add(sill);
    stats.rangeDetails += 4;
  }

  const counter = new THREE.Group();
  counter.position.set(-1.6, 0, -2.95);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 0.82), trimMaterial);
  counterTop.position.y = 1.02;
  counter.add(counterTop);
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.86, 0.68), wallMaterial);
  counterBase.position.y = 0.55;
  counter.add(counterBase);
  for (const caseX of [-2.4, -0.8, 0.8, 2.4]) {
    const displayGlass = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.42, 0.42), glassMaterial);
    displayGlass.position.set(caseX, 1.32, -0.05);
    counter.add(displayGlass);
    createSimpleWeaponProp(counter, caseX - 0.2, 1.34, -0.31, 0.72, trimMaterial, brassMaterial, "case");
    stats.rangeDetails += 2;
  }
  const register = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.28), trimMaterial);
  register.position.set(-3.05, 1.24, 0.08);
  counter.add(register);
  group.add(counter);
  addStaticCollisionBox(localToWorld(-1.6, 0.72, -2.95), new CANNON.Vec3(3.5, 0.72, 0.46), rotationY, "rangeCounter");
  stats.rangeDetails += 10;

  const wallRack = new THREE.Group();
  wallRack.position.set(5.2, 0, -2.68);
  const rackBack = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.9, 0.1), trimMaterial);
  rackBack.position.y = 2.22;
  wallRack.add(rackBack);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      createSimpleWeaponProp(wallRack, -1.05 + col * 1.05, 1.62 + row * 0.42, -0.08, 0.62, brassMaterial, trimMaterial, "rack");
    }
  }
  const rackLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.32), createRangeSmallLabelMaterial("RENTALS"));
  rackLabel.position.set(0, 3.28, -0.1);
  rackLabel.rotation.y = Math.PI;
  rackLabel.scale.x = -1;
  wallRack.add(rackLabel);
  group.add(wallRack);
  stats.rangeDetails += 8;

  const rules = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.06), createRangeRulesMaterial());
  rules.position.set(-7.55, 2.28, -2.48);
  rules.rotation.y = Math.PI;
  rules.scale.x = -1;
  group.add(rules);

  const rangeFloor = new THREE.Mesh(new THREE.BoxGeometry(15.8, 0.07, 6.3), new THREE.MeshStandardMaterial({ color: 0x30383a, roughness: 0.88 }));
  rangeFloor.position.set(0.6, 0.16, -8.65);
  rangeFloor.receiveShadow = true;
  group.add(rangeFloor);
  const laneHeader = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.72), createRangeLaneHeaderMaterial());
  laneHeader.position.set(0.6, 2.82, -5.52);
  laneHeader.rotation.y = Math.PI;
  laneHeader.scale.x = -1;
  group.add(laneHeader);

  for (let lane = 0; lane < 5; lane += 1) {
    const laneX = -5.9 + lane * 3.25;
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 5.7), trimMaterial);
    divider.position.set(laneX + 1.52, 0.76, -8.55);
    group.add(divider);
    const laneLine = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 5.7), brassMaterial);
    laneLine.position.set(laneX + 1.52, 0.23, -8.55);
    group.add(laneLine);
    const stall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.92, 0.28), wallMaterial);
    stall.position.set(laneX, 0.66, -6.0);
    group.add(stall);
    const laneNumber = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.26), createRangeSmallLabelMaterial(`LANE ${lane + 1}`));
    laneNumber.position.set(laneX, 1.22, -5.84);
    laneNumber.rotation.y = Math.PI;
    laneNumber.scale.x = -1;
    group.add(laneNumber);
    const targetCable = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 4.4), brassMaterial);
    targetCable.position.set(laneX, 2.28, -8.72);
    group.add(targetCable);
    const target = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.12), createRangeTargetMaterial(lane + 1));
    target.position.set(laneX, 1.62, -10.9);
    target.rotation.y = Math.PI;
    target.scale.x = -1;
    group.add(target);
    const hitDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.09, 18),
      new THREE.MeshBasicMaterial({ color: 0xff4e3f, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
    );
    hitDot.position.set(laneX + 0.08, 1.64, -10.96);
    hitDot.rotation.y = Math.PI;
    hitDot.visible = false;
    group.add(hitDot);
    rangeTargets.push({
      lane: lane + 1,
      position: localToWorld(laneX, 1.62, -10.9),
      hitDot,
      baseLocalPosition: hitDot.position.clone(),
      hits: 0,
      radius: 0.72,
    });
    const targetLight = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.14), neonMaterial.clone());
    targetLight.position.set(laneX, 2.42, -10.9);
    group.add(targetLight);
    animatedProps.push({ kind: "rangeTargetLight", material: targetLight.material, baseIntensity: 0.7, phase: lane * 0.65 });
    stats.rangeDetails += 9;
  }

  const backstop = new THREE.Mesh(new THREE.BoxGeometry(16.4, 2.85, 0.42), trimMaterial);
  backstop.position.set(0.6, 1.48, -11.7);
  backstop.castShadow = true;
  group.add(backstop);
  addStaticCollisionBox(localToWorld(0.6, 1.48, -11.7), new CANNON.Vec3(8.3, 1.48, 0.24), rotationY, "rangeBackstop");
  stats.rangeDetails += 1;

  for (const [crateX, crateZ, label] of [
    [-9.2, -6.4, "AMMO"],
    [-8.55, -6.35, "SAFE"],
    [8.8, -4.8, "EYE PRO"],
    [9.45, -4.8, "EAR PRO"],
  ]) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 0.46), crateMaterial);
    crate.position.set(crateX, 0.36, crateZ);
    crate.castShadow = true;
    group.add(crate);
    const crateLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.18), createRangeSmallLabelMaterial(label));
    crateLabel.position.set(crateX, 0.43, crateZ - 0.24);
    crateLabel.rotation.y = Math.PI;
    crateLabel.scale.x = -1;
    group.add(crateLabel);
    stats.rangeDetails += 3;
  }

  const pylon = new THREE.Group();
  pylon.position.set(9.4, 0, -9.8);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.8, 10), trimMaterial);
  pole.position.y = 1.9;
  pylon.add(pole);
  const pylonFace = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.95), createRangePylonMaterial());
  pylonFace.position.set(0, 3.38, -0.08);
  pylonFace.rotation.y = Math.PI;
  pylonFace.scale.x = -1;
  pylon.add(pylonFace);
  group.add(pylon);
  addStaticCollisionBox(localToWorld(9.4, 1.9, -9.8), new CANNON.Vec3(0.22, 1.9, 0.22), rotationY, "rangePylon");
  stats.rangeDetails += 4;

  const parkingText = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.2), createRangeParkingMaterial());
  parkingText.position.set(-1.2, 0.13, -5.2);
  parkingText.rotation.x = -Math.PI / 2;
  group.add(parkingText);
  for (const stripeX of [-8.8, -6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6, 8.8]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 4.0), brassMaterial);
    stripe.position.set(stripeX, 0.15, -4.9);
    group.add(stripe);
    stats.rangeDetails += 1;
  }

  createRangeParkedVehicle(group, -6.5, -7.6, 0.06, redMaterial, glassMaterial, rubberMaterial);
  createRangeParkedVehicle(group, -3.0, -7.4, -0.03, blueMaterial, glassMaterial, rubberMaterial);
  addStaticCollisionBox(localToWorld(-6.5, 0.58, -7.6), new CANNON.Vec3(1.05, 0.58, 0.56), rotationY + 0.06, "rangeParkedCar");
  addStaticCollisionBox(localToWorld(-3.0, 0.58, -7.4), new CANNON.Vec3(1.05, 0.58, 0.56), rotationY - 0.03, "rangeParkedCar");

  for (const bx of [-8.2, -7.0, -5.8, -4.6, 4.5, 5.7, 6.9, 8.1]) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.78, 12), brassMaterial);
    bollard.position.set(bx, 0.48, -2.95);
    group.add(bollard);
    stats.rangeDetails += 1;
  }

  scene.add(group);
  addStaticCollisionBox(localToWorld(0, 2.5, 0.35), new CANNON.Vec3(9.0, 2.5, 2.65), rotationY, "weaponRangeBuilding");
  stats.rangeDetails += 48;
  stats.urbanProps += 1;
  stats.landmarks += 1;
}

function createSimpleWeaponProp(parent, x, y, z, length, bodyMaterial, gripMaterial, variant) {
  const prop = new THREE.Group();
  prop.position.set(x, y, z);
  prop.rotation.y = variant === "rack" ? 0.06 : -0.12;
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(length, 0.055, 0.055), bodyMaterial);
  barrel.position.x = 0.05;
  prop.add(barrel);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.06), gripMaterial);
  grip.position.set(-length * 0.25, -0.11, 0);
  grip.rotation.z = -0.28;
  prop.add(grip);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.06), gripMaterial);
  stock.position.set(-length * 0.48, 0, 0);
  prop.add(stock);
  parent.add(prop);
  stats.rangeDetails += 3;
}

function createRangeParkedVehicle(parent, x, z, rotationY, bodyMaterial, glassMaterial, rubberMaterial) {
  const car = new THREE.Group();
  car.position.set(x, 0, z);
  car.rotation.y = rotationY;
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.55, 1.02), bodyMaterial);
  body.position.y = 0.54;
  body.castShadow = true;
  car.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.46, 0.82), glassMaterial);
  cabin.position.set(-0.12, 0.94, 0);
  car.add(cabin);
  for (const wheelX of [-0.72, 0.72]) {
    for (const wheelZ of [-0.55, 0.55]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), rubberMaterial);
      wheel.position.set(wheelX, 0.28, wheelZ);
      wheel.rotation.z = Math.PI / 2;
      car.add(wheel);
      stats.rangeDetails += 1;
    }
  }
  parent.add(car);
  stats.rangeDetails += 4;
}

function createPrecinctCruiserVisual() {
  const group = createCarVisual(palette.police);
  addPoliceVehicleLivery(group);
  const redMaterial = new THREE.MeshStandardMaterial({ color: 0xd9322e, emissive: 0x8a0806, emissiveIntensity: 0.75, roughness: 0.22 });
  const blueMaterial = new THREE.MeshStandardMaterial({ color: 0x2877ff, emissive: 0x0b3fa5, emissiveIntensity: 0.75, roughness: 0.22 });
  const baseMaterial = new THREE.MeshStandardMaterial({ color: 0x111820, roughness: 0.45, metalness: 0.22 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 0.28), baseMaterial);
  base.position.set(0, 1.27, -0.18);
  group.add(base);
  const red = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), redMaterial);
  red.position.set(-0.26, 1.36, -0.18);
  group.add(red);
  const blue = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), blueMaterial);
  blue.position.set(0.26, 1.36, -0.18);
  group.add(blue);
  stats.policeDetails += 3;
  return group;
}

function createStreetVendorCart(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const cartMaterial = new THREE.MeshStandardMaterial({ color: 0xd8d2bd, roughness: 0.58, metalness: 0.04 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x222a2c, roughness: 0.52, metalness: 0.18 });
  const awningMaterial = new THREE.MeshStandardMaterial({ color: 0xe04f45, roughness: 0.54 });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x9ed2d8,
    roughness: 0.16,
    transparent: true,
    opacity: 0.46,
  });
  const foodMaterial = new THREE.MeshStandardMaterial({ color: 0xc47a3b, roughness: 0.62 });
  const bottleMaterial = new THREE.MeshStandardMaterial({ color: 0x3bc07b, roughness: 0.32, transparent: true, opacity: 0.72 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.84, 1.18), cartMaterial);
  body.position.y = 0.62;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.16, 1.3), trimMaterial);
  counter.position.y = 1.1;
  counter.castShadow = true;
  group.add(counter);

  const caseGlass = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.44, 0.72), glassMaterial);
  caseGlass.position.set(-0.44, 1.36, -0.08);
  group.add(caseGlass);

  const grill = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.54), trimMaterial);
  grill.position.set(0.72, 1.23, -0.12);
  group.add(grill);
  for (let i = 0; i < 4; i += 1) {
    const food = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.44, 8), foodMaterial);
    food.position.set(0.5 + i * 0.14, 1.32, -0.12);
    food.rotation.z = Math.PI / 2;
    group.add(food);
    stats.streetVendorDetails += 1;
  }

  for (const wheelX of [-0.86, 0.86]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 8, 18), trimMaterial);
    wheel.position.set(wheelX, 0.28, 0.68);
    wheel.rotation.y = Math.PI / 2;
    wheel.castShadow = true;
    group.add(wheel);
    stats.streetVendorDetails += 1;
  }

  for (const xOffset of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.72, 8), trimMaterial);
    post.position.set(xOffset, 1.82, 0.48);
    post.castShadow = true;
    group.add(post);
    stats.streetVendorDetails += 1;
  }

  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.14, 1.45), awningMaterial);
  awning.position.set(0, 2.65, 0.05);
  awning.rotation.x = -0.08;
  awning.castShadow = true;
  group.add(awning);
  for (let i = 0; i < 4; i += 1) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.145, 1.48), i % 2 === 0 ? cartMaterial : awningMaterial);
    stripe.position.set(-0.78 + i * 0.52, 2.66, 0.04);
    stripe.rotation.x = awning.rotation.x;
    group.add(stripe);
    stats.streetVendorDetails += 1;
  }

  const menu = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.52), createVendorMenuMaterial());
  menu.position.set(1.22, 1.58, -0.66);
  group.add(menu);

  for (const xOffset of [-0.22, 0.02, 0.26]) {
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.28, 10), bottleMaterial);
    bottle.position.set(xOffset, 1.28, -0.54);
    group.add(bottle);
    stats.streetVendorDetails += 1;
  }

  const napkinBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.22), cartMaterial);
  napkinBox.position.set(-0.88, 1.28, -0.52);
  group.add(napkinBox);

  const cashBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.26), trimMaterial);
  cashBox.position.set(0.98, 1.24, -0.48);
  group.add(cashBox);

  scene.add(group);
  addStaticCollisionBox(new THREE.Vector3(x, 0.62, z), new CANNON.Vec3(1.25, 0.62, 0.68), rotationY, "vendorCart");
  stats.streetVendorDetails += 10;
  stats.urbanProps += 1;
}

function createStreetClutterCluster(x, z) {
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x7f8986, roughness: 0.88 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x252d2e, roughness: 0.68, metalness: 0.2 });
  const dumpsterMaterial = new THREE.MeshStandardMaterial({ color: 0x285c55, roughness: 0.6, metalness: 0.12 });
  const lidMaterial = new THREE.MeshStandardMaterial({ color: 0x1d3433, roughness: 0.58, metalness: 0.16 });
  const bagMaterial = new THREE.MeshStandardMaterial({ color: 0x171a1b, roughness: 0.84 });
  const boxMaterial = new THREE.MeshStandardMaterial({ color: 0xa67643, roughness: 0.92 });

  const wall = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.4, 0.18), wallMaterial);
  wall.position.set(x, 1.2, z + 0.9);
  wall.castShadow = true;
  wall.receiveShadow = true;
  scene.add(wall);
  addStaticCollisionBox(new THREE.Vector3(x, 1.2, z + 0.9), new CANNON.Vec3(3.3, 1.2, 0.09), 0, "alleyWall");

  const graffiti = new THREE.Mesh(new THREE.PlaneGeometry(5.35, 1.18), createGraffitiMaterial());
  graffiti.position.set(x, 1.34, z + 0.785);
  graffiti.rotation.y = Math.PI;
  scene.add(graffiti);
  stats.streetClutterDetails += 2;

  const dumpster = new THREE.Group();
  dumpster.position.set(x - 1.25, 0, z - 0.12);
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 1.18), dumpsterMaterial);
  body.position.y = 0.62;
  body.castShadow = true;
  body.receiveShadow = true;
  dumpster.add(body);

  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.14, 0.12), darkMetal);
  frontLip.position.set(0, 1.17, -0.66);
  frontLip.castShadow = true;
  dumpster.add(frontLip);
  for (const lidX of [-0.66, 0.66]) {
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 1.3), lidMaterial);
    lid.position.set(lidX, 1.25, 0);
    lid.rotation.z = lidX < 0 ? 0.08 : -0.08;
    lid.castShadow = true;
    dumpster.add(lid);
  }
  for (const wheelX of [-0.94, 0.94]) {
    for (const wheelZ of [-0.5, 0.5]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 12), darkMetal);
      wheel.position.set(wheelX, 0.13, wheelZ);
      wheel.rotation.z = Math.PI / 2;
      wheel.castShadow = true;
      dumpster.add(wheel);
    }
  }
  for (const handleX of [-1.42, 1.42]) {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.12), darkMetal);
    handle.position.set(handleX, 0.72, -0.1);
    handle.castShadow = true;
    dumpster.add(handle);
  }
  const stencil = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.32), createDumpsterLabelMaterial());
  stencil.position.set(0, 0.72, -0.705);
  dumpster.add(stencil);
  scene.add(dumpster);
  addStaticCollisionBox(new THREE.Vector3(x - 1.25, 0.62, z - 0.12), new CANNON.Vec3(1.36, 0.62, 0.64), 0, "dumpster");
  stats.streetClutterDetails += 13;
  stats.urbanProps += 1;

  for (const [bagX, bagZ, scale] of [
    [x + 1.85, z - 0.42, 0.9],
    [x + 2.35, z - 0.06, 0.76],
    [x + 1.48, z + 0.06, 0.62],
  ]) {
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.36 * scale, 12, 8), bagMaterial);
    bag.position.set(bagX, 0.32 * scale, bagZ);
    bag.scale.set(1.08, 0.72, 0.86);
    bag.rotation.y = range(-0.4, 0.4);
    bag.castShadow = true;
    scene.add(bag);
    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.09 * scale, 0.22 * scale, 8), bagMaterial);
    tie.position.set(bagX + 0.02, 0.62 * scale, bagZ - 0.02);
    tie.castShadow = true;
    scene.add(tie);
    stats.streetClutterDetails += 2;
  }

  for (const [boxX, boxZ, boxY, sx, sz] of [
    [x + 2.72, z - 0.68, 0.25, 0.7, 0.55],
    [x + 3.26, z - 0.18, 0.18, 0.52, 0.42],
    [x + 2.82, z + 0.28, 0.35, 0.58, 0.46],
  ]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(sx, boxY * 2, sz), boxMaterial);
    box.position.set(boxX, boxY, boxZ);
    box.rotation.y = range(-0.32, 0.32);
    box.castShadow = true;
    box.receiveShadow = true;
    scene.add(box);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.12, boxY * 2 + 0.01, sz + 0.012), new THREE.MeshStandardMaterial({ color: 0xcfae77, roughness: 0.8 }));
    tape.position.copy(box.position);
    tape.rotation.copy(box.rotation);
    scene.add(tape);
    stats.streetClutterDetails += 2;
  }

  const grateMaterial = new THREE.MeshStandardMaterial({ color: 0x262c2e, roughness: 0.5, metalness: 0.28 });
  const grate = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.035, 22), grateMaterial);
  grate.position.set(x + 3.75, 0.12, z - 1.3);
  grate.castShadow = true;
  scene.add(grate);
  for (let i = 0; i < 5; i += 1) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.92), wallMaterial);
    slot.position.set(x + 3.75 - 0.28 + i * 0.14, 0.15, z - 1.3);
    slot.rotation.y = Math.PI / 2;
    scene.add(slot);
    stats.streetClutterDetails += 1;
  }
  createStreetSteam(x + 3.75, z - 1.3);
  stats.streetClutterDetails += 4;
  stats.urbanProps += 1;
}

function createStreetSteam(x, z) {
  const steamMaterial = new THREE.MeshBasicMaterial({
    color: 0xdde7e2,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 4; i += 1) {
    const puff = new THREE.Mesh(new THREE.PlaneGeometry(0.62 + i * 0.12, 1.1 + i * 0.18), steamMaterial.clone());
    puff.position.set(x + range(-0.12, 0.12), 0.74 + i * 0.32, z + range(-0.1, 0.1));
    puff.rotation.y = range(-0.65, 0.65);
    scene.add(puff);
    animatedProps.push({
      kind: "streetSteam",
      group: puff,
      baseY: puff.position.y,
      baseScaleX: puff.scale.x,
      baseScaleY: puff.scale.y,
      baseOpacity: puff.material.opacity,
      phase: range(0, Math.PI * 2),
    });
    stats.streetClutterDetails += 2;
  }
}

function createWindLitterMaterial(index) {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = index % 3 === 0 ? "#e7dfc9" : index % 3 === 1 ? "#d8d1bd" : "#c9b891";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "rgba(32,37,36,0.58)";
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
  ctx.fillStyle = "#252b2b";
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "center";
  ctx.fillText(index % 2 === 0 ? "OPEN CITY DAILY" : "SALE FLYER", canvas.width / 2, 30);
  ctx.lineWidth = 2;
  for (let y = 48; y < 96; y += 13) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(canvas.width - 22, y + (index % 2 === 0 ? 1 : -1));
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function createWindLitterPatch(x, z) {
  for (let i = 0; i < 18; i += 1) {
    const paper = new THREE.Mesh(
      new THREE.PlaneGeometry(0.54 + (i % 3) * 0.08, 0.34 + (i % 2) * 0.08),
      createWindLitterMaterial(i),
    );
    paper.position.set(x + range(-3.6, 4.4), 0.19 + i * 0.001, z + range(-2.2, 4.6));
    paper.rotation.x = -Math.PI / 2;
    paper.rotation.z = range(-Math.PI, Math.PI);
    scene.add(paper);
    animatedProps.push({
      kind: "windLitter",
      group: paper,
      baseX: paper.position.x,
      baseZ: paper.position.z,
      baseRotZ: paper.rotation.z,
      phase: range(0, Math.PI * 2),
      drift: range(0.16, 0.42),
    });
    stats.windLitterDetails += 1;
  }

  for (let i = 0; i < 10; i += 1) {
    const leaf = new THREE.Mesh(
      new THREE.CircleGeometry(0.12 + (i % 2) * 0.04, 12),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xb7823a : 0x8f6e35,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    leaf.scale.set(1.7, 0.55, 1);
    leaf.position.set(x + range(-3.8, 4.6), 0.2 + i * 0.001, z + range(-2.6, 4.8));
    leaf.rotation.x = -Math.PI / 2;
    leaf.rotation.z = range(-Math.PI, Math.PI);
    scene.add(leaf);
    animatedProps.push({
      kind: "windLitter",
      group: leaf,
      baseX: leaf.position.x,
      baseZ: leaf.position.z,
      baseRotZ: leaf.rotation.z,
      phase: range(0, Math.PI * 2),
      drift: range(0.08, 0.28),
    });
    stats.windLitterDetails += 1;
  }
}

function createBusShelter(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0x2f3a3c,
    roughness: 0.48,
    metalness: 0.32,
  });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x87b7c5,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.38,
  });
  const roofMaterial = new THREE.MeshStandardMaterial({ color: 0xd7d0b1, roughness: 0.7 });

  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 0.08), glassMaterial);
  backGlass.position.set(0, 1.55, 0.62);
  backGlass.castShadow = true;
  group.add(backGlass);

  for (const side of [-2.45, 2.45]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 1.15), glassMaterial);
    panel.position.set(side, 1.45, 0.02);
    panel.castShadow = true;
    group.add(panel);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.5, 8), frameMaterial);
    post.position.set(side, 1.25, -0.56);
    post.castShadow = true;
    group.add(post);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 1.8), roofMaterial);
  roof.position.set(0, 2.72, 0.02);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.24, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x6a5142, roughness: 0.82 }),
  );
  bench.position.set(0, 0.62, 0.35);
  bench.castShadow = true;
  group.add(bench);

  const routeBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 1.32, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x151d1f, roughness: 0.46, metalness: 0.08 }),
  );
  routeBack.position.set(-1.85, 1.55, -0.62);
  group.add(routeBack);

  const routePanel = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.14), createBusRouteMapMaterial());
  routePanel.position.set(-1.85, 1.55, -0.655);
  group.add(routePanel);

  const stopSign = new THREE.Mesh(
    new THREE.BoxGeometry(1.08, 0.22, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x1bc6d4, emissive: 0x147f8a, emissiveIntensity: 0.55, roughness: 0.28 }),
  );
  stopSign.position.set(0, 2.38, -0.66);
  group.add(stopSign);
  const stopLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.38), createBusStopSignMaterial());
  stopLabel.position.set(0, 2.38, -0.695);
  group.add(stopLabel);

  scene.add(group);
  addStaticCollisionBox(new THREE.Vector3(x, 0.7, z), new CANNON.Vec3(2.55, 0.7, 0.45), rotationY, "busShelter");
  urbanPropClusters.push(new THREE.Vector3(x, 0, z));
  stats.urbanProps += 1;
  stats.busRouteMapDetails += 4;
  stats.busStopDetails += 5;
}

function createBench(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  const woodMaterial = new THREE.MeshStandardMaterial({ color: 0x74513c, roughness: 0.84 });
  const legMaterial = new THREE.MeshStandardMaterial({ color: 0x303738, roughness: 0.62, metalness: 0.2 });

  for (const y of [0.62, 0.88]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.18), woodMaterial);
    slat.position.set(0, y, y > 0.7 ? 0.18 : -0.08);
    slat.castShadow = true;
    group.add(slat);
  }
  for (const xOffset of [-0.92, 0.92]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.12), legMaterial);
    leg.position.set(xOffset, 0.32, -0.06);
    leg.castShadow = true;
    group.add(leg);
  }

  scene.add(group);
  addStaticCollisionBox(new THREE.Vector3(x, 0.34, z), new CANNON.Vec3(1.35, 0.34, 0.24), rotationY, "bench");
  stats.urbanProps += 1;
}

function createBikeRack(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  const rackMaterial = new THREE.MeshStandardMaterial({ color: 0x555f61, roughness: 0.42, metalness: 0.34 });
  const tireMaterial = new THREE.MeshStandardMaterial({ color: 0x101516, roughness: 0.82 });
  const frameMaterial = new THREE.MeshStandardMaterial({ color: 0x2f7b92, roughness: 0.38, metalness: 0.12 });
  const seatMaterial = new THREE.MeshStandardMaterial({ color: 0x1a1f20, roughness: 0.64 });

  for (const rackX of [-1.15, 0, 1.15]) {
    for (const postX of [-0.26, 0.26]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), rackMaterial);
      post.position.set(rackX + postX, 0.36, 0.18);
      post.castShadow = true;
      group.add(post);
      stats.bikeRackDetails += 1;
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.08), rackMaterial);
    rail.position.set(rackX, 0.74, 0.18);
    rail.castShadow = true;
    group.add(rail);
    stats.bikeRackDetails += 1;
  }

  const bike = new THREE.Group();
  bike.position.set(0.02, 0, -0.34);
  bike.rotation.y = 0.04;
  const wheelPositions = [-0.58, 0.58];
  for (const wheelX of wheelPositions) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 24), tireMaterial);
    wheel.position.set(wheelX, 0.42, 0);
    wheel.castShadow = true;
    bike.add(wheel);
    stats.bikeRackDetails += 1;
  }

  const addBikeBar = (ax, ay, bx, by) => {
    const length = Math.hypot(bx - ax, by - ay);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(length, 0.045, 0.055), frameMaterial);
    bar.position.set((ax + bx) / 2, (ay + by) / 2, 0);
    bar.rotation.z = Math.atan2(by - ay, bx - ax);
    bar.castShadow = true;
    bike.add(bar);
    stats.bikeRackDetails += 1;
  };
  addBikeBar(-0.52, 0.42, -0.06, 0.82);
  addBikeBar(0.58, 0.42, -0.06, 0.82);
  addBikeBar(-0.52, 0.42, 0.26, 0.42);
  addBikeBar(0.26, 0.42, -0.06, 0.82);
  addBikeBar(0.18, 0.82, 0.54, 0.98);

  const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.05), rackMaterial);
  handlebar.position.set(0.68, 1.02, 0);
  handlebar.rotation.z = 0.16;
  bike.add(handlebar);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.16), seatMaterial);
  seat.position.set(-0.14, 0.94, 0);
  bike.add(seat);
  stats.bikeRackDetails += 2;

  group.add(bike);
  scene.add(group);
  addStaticCollisionBox(new THREE.Vector3(x, 0.46, z), new CANNON.Vec3(1.75, 0.46, 0.5), rotationY, "bikeRack");
  stats.urbanProps += 1;
}

function createHydrant(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const material = new THREE.MeshStandardMaterial({
    color: 0xd9362f,
    roughness: 0.38,
    metalness: 0.18,
  });
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0xd8c65d, roughness: 0.34, metalness: 0.32 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.52, 12), material);
  base.position.y = 0.28;
  base.castShadow = true;
  group.add(base);

  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.06, 14), material);
  flange.position.y = 0.06;
  flange.castShadow = true;
  group.add(flange);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), material);
  cap.position.y = 0.6;
  cap.scale.y = 0.58;
  cap.castShadow = true;
  group.add(cap);

  for (const sideX of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.58, 10), material);
    side.rotation.z = Math.PI / 2;
    side.position.set(sideX * 0.18, 0.42, 0);
    side.castShadow = true;
    group.add(side);
    const sideCap = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.055, 12), metalMaterial);
    sideCap.rotation.z = Math.PI / 2;
    sideCap.position.set(sideX * 0.48, 0.42, 0);
    sideCap.castShadow = true;
    group.add(sideCap);
  }

  for (const [boltX, boltZ] of [
    [-0.16, -0.16],
    [0.16, -0.16],
    [-0.16, 0.16],
    [0.16, 0.16],
  ]) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.025, 8), metalMaterial);
    bolt.position.set(boltX, 0.105, boltZ);
    group.add(bolt);
  }

  const spray = createHydrantSprayVisual(x, z);
  scene.add(group);
  addStaticCollisionBox(new THREE.Vector3(x, 0.34, z), new CANNON.Vec3(0.3, 0.46, 0.3), 0, "hydrant");
  hydrants.push({
    group,
    sprayGroup: spray.group,
    jet: spray.jet,
    droplets: spray.droplets,
    puddle: spray.puddle,
    activeUntil: -1,
    cooldownUntil: -1,
  });
  stats.urbanProps += 1;
  stats.hydrantDetails += 13;
  stats.hydrantSprayDetails += 10;
}

function createHydrantSprayVisual(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.visible = false;
  group.renderOrder = 200;

  const solidCore = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 4.8, 0.72),
    new THREE.MeshBasicMaterial({
      color: 0xbffcff,
      transparent: true,
      opacity: 0.96,
      depthTest: false,
      depthWrite: false,
    }),
  );
  solidCore.position.y = 2.62;
  solidCore.renderOrder = 120;
  solidCore.frustumCulled = false;
  group.add(solidCore);

  const topCloud = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 14, 9),
    new THREE.MeshBasicMaterial({
      color: 0xe9feff,
      transparent: true,
      opacity: 0.98,
      depthTest: false,
      depthWrite: false,
    }),
  );
  topCloud.position.y = 5.05;
  topCloud.scale.set(1.35, 0.7, 1.35);
  topCloud.renderOrder = 122;
  topCloud.frustumCulled = false;
  group.add(topCloud);

  const waterMaterial = new THREE.MeshStandardMaterial({
    color: 0x8ff7ff,
    emissive: 0x5eefff,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.02,
  });
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 4.15, 14), waterMaterial.clone());
  jet.position.y = 2.38;
  jet.castShadow = false;
  jet.frustumCulled = false;
  jet.renderOrder = 52;
  group.add(jet);

  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.48, 4.45, 18),
    new THREE.MeshStandardMaterial({
      color: 0xc8fbff,
      emissive: 0x88f5ff,
      emissiveIntensity: 0.62,
      roughness: 0.16,
      metalness: 0.02,
    }),
  );
  column.position.y = 2.52;
  column.frustumCulled = false;
  column.renderOrder = 54;
  group.add(column);

  const sheets = [];
  for (const rotationY of [0, Math.PI / 2]) {
    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 3.85),
      new THREE.MeshBasicMaterial({
        color: 0xd8fbff,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        depthTest: false,
        side: THREE.DoubleSide,
      }),
    );
    sheet.position.y = 2.35;
    sheet.rotation.y = rotationY;
    sheet.frustumCulled = false;
    sheet.renderOrder = 50;
    group.add(sheet);
    sheets.push(sheet);
  }

  const crown = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.055, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xdcfbff, transparent: true, opacity: 0.58, depthWrite: false, depthTest: false }),
  );
  crown.position.y = 4.55;
  crown.rotation.x = Math.PI / 2;
  crown.frustumCulled = false;
  crown.renderOrder = 55;
  group.add(crown);

  const mistPuffs = [];
  const mistMaterial = new THREE.MeshBasicMaterial({
    color: 0xe9fdff,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    depthTest: false,
  });
  for (let i = 0; i < 6; i += 1) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18 + (i % 3) * 0.05, 10, 7), mistMaterial.clone());
    puff.position.set(Math.cos(i * 1.7) * 0.24, 1.2 + i * 0.55, Math.sin(i * 1.7) * 0.2);
    puff.scale.set(1.55 + (i % 2) * 0.45, 2.15, 1.25);
    puff.frustumCulled = false;
    puff.renderOrder = 56;
    puff.userData.phase = range(0, Math.PI * 2);
    puff.userData.baseY = puff.position.y;
    group.add(puff);
    mistPuffs.push(puff);
  }

  const droplets = [];
  const dropletMaterial = new THREE.MeshBasicMaterial({ color: 0xcaf4ff, transparent: true, opacity: 0.72, depthWrite: false });
  for (let i = 0; i < 8; i += 1) {
    const droplet = new THREE.Mesh(new THREE.SphereGeometry(0.06 + (i % 3) * 0.015, 8, 6), dropletMaterial.clone());
    droplet.userData.angle = (Math.PI * 2 * i) / 8;
    droplet.userData.radius = 0.32 + (i % 4) * 0.09;
    droplet.userData.phase = range(0, Math.PI * 2);
    droplet.frustumCulled = false;
    group.add(droplet);
    droplets.push(droplet);
  }

  const puddle = new THREE.Mesh(
    new THREE.CircleGeometry(0.82, 30),
    new THREE.MeshBasicMaterial({ color: 0x79cfe4, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
  );
  puddle.position.y = 0.155;
  puddle.rotation.x = -Math.PI / 2;
  puddle.frustumCulled = false;
  group.add(puddle);

  scene.add(group);
  animatedProps.push({
    kind: "hydrantSpray",
    group,
    solidCore,
    topCloud,
    jet,
    column,
    sheets,
    crown,
    mistPuffs,
    droplets,
    puddle,
    baseJetScaleY: 1,
    phase: range(0, Math.PI * 2),
  });
  return { group, jet, droplets, puddle };
}

function getHydrantShowcaseSpray() {
  if (hydrantShowcaseSpray) return hydrantShowcaseSpray;
  const group = new THREE.Group();
  group.visible = false;

  const core = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 5.4, 1.1),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      depthTest: false,
      depthWrite: false,
    }),
  );
  core.position.y = 2.95;
  core.renderOrder = 320;
  core.frustumCulled = false;
  group.add(core);

  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.44, 4.9, 18),
    new THREE.MeshBasicMaterial({
      color: 0x75f4ff,
      depthTest: false,
      depthWrite: false,
    }),
  );
  inner.position.y = 2.95;
  inner.renderOrder = 321;
  inner.frustumCulled = false;
  group.add(inner);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 14, 9),
    new THREE.MeshBasicMaterial({
      color: 0xe9feff,
      depthTest: false,
      depthWrite: false,
    }),
  );
  cap.position.y = 5.62;
  cap.scale.set(1.35, 0.7, 1.35);
  cap.renderOrder = 322;
  cap.frustumCulled = false;
  group.add(cap);

  for (let i = 0; i < 10; i += 1) {
    const droplet = new THREE.Mesh(
      new THREE.SphereGeometry(0.075 + (i % 3) * 0.018, 8, 6),
      new THREE.MeshBasicMaterial({
        color: 0xd9fbff,
        depthTest: false,
        depthWrite: false,
      }),
    );
    const angle = (Math.PI * 2 * i) / 10;
    const radius = 0.42 + (i % 4) * 0.11;
    droplet.position.set(Math.cos(angle) * radius, 1.25 + i * 0.34, Math.sin(angle) * radius);
    droplet.renderOrder = 323;
    droplet.frustumCulled = false;
    group.add(droplet);
  }

  scene.add(group);
  hydrantShowcaseSpray = group;
  return group;
}

function createTrashCan(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.23, 0.78, 14),
    new THREE.MeshStandardMaterial({ color: 0x3f4849, roughness: 0.72, metalness: 0.12 }),
  );
  body.position.y = 0.42;
  body.castShadow = true;
  group.add(body);

  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.3, 0.1, 14),
    new THREE.MeshStandardMaterial({ color: 0x202829, roughness: 0.64 }),
  );
  lid.position.y = 0.86;
  lid.castShadow = true;
  group.add(lid);
  scene.add(group);
  stats.urbanProps += 1;
}

function createMailbox(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  const material = new THREE.MeshStandardMaterial({ color: 0x2b5d9c, roughness: 0.5, metalness: 0.08 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.48), material);
  box.position.y = 0.72;
  box.castShadow = true;
  group.add(box);

  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.06, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xe6e2c7, roughness: 0.42 }),
  );
  slot.position.set(0, 0.85, -0.255);
  group.add(slot);
  scene.add(group);
  stats.urbanProps += 1;
}

function createParkingMeter(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x485153, roughness: 0.5, metalness: 0.32 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x121719, roughness: 0.42, metalness: 0.2 });
  const meterSeed = Math.abs(Math.round(x * 10 + z * 7));
  const isExpired = meterSeed % 3 !== 0;
  const minutesLeft = 8 + (meterSeed % 82);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.05, 8), metalMaterial);
  pole.position.y = 0.54;
  pole.castShadow = true;
  group.add(pole);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.26), metalMaterial);
  head.position.y = 1.2;
  head.castShadow = true;
  group.add(head);

  const faceBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.035), trimMaterial);
  faceBack.position.set(0, 1.26, -0.152);
  group.add(faceBack);

  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.31, 0.19),
    createParkingMeterDisplayMaterial(isExpired, minutesLeft),
  );
  face.position.set(0, 1.26, -0.173);
  group.add(face);

  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.035), trimMaterial);
  slot.position.set(0, 1.07, -0.142);
  group.add(slot);

  const statusLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.065, 0.065, 0.035),
    new THREE.MeshStandardMaterial({
      color: isExpired ? 0xd63b35 : 0x41c978,
      emissive: isExpired ? 0x7b1310 : 0x126329,
      emissiveIntensity: 0.9,
      roughness: 0.18,
    }),
  );
  statusLight.position.set(0.17, 1.4, -0.158);
  group.add(statusLight);

  for (let i = 0; i < 3; i += 1) {
    const key = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.028, 0.025), trimMaterial);
    key.position.set(-0.062 + i * 0.062, 1.12, -0.154);
    group.add(key);
  }

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.045, 12), metalMaterial);
  cap.position.y = 1.46;
  cap.castShadow = true;
  group.add(cap);

  if (isExpired) {
    const ticket = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.33), createParkingTicketMaterial());
    ticket.position.set(0.19, 1.02, -0.17);
    ticket.rotation.z = -0.12;
    group.add(ticket);

    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.028, 0.022), trimMaterial);
    clip.position.set(0.18, 1.18, -0.158);
    clip.rotation.z = -0.12;
    group.add(clip);

    const warningTag = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.05, 0.028),
      new THREE.MeshStandardMaterial({ color: 0xd63b35, emissive: 0x711a16, emissiveIntensity: 0.7, roughness: 0.24 }),
    );
    warningTag.position.set(-0.12, 1.38, -0.15);
    group.add(warningTag);
    stats.parkingTicketDetails += 3;
    stats.parkingMeterStatusDetails += 1;
  }

  scene.add(group);
  stats.urbanProps += 1;
  stats.parkingMeterDetails += 10;
  stats.parkingMeterStatusDetails += 5;
}

function createTrafficCone(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.72, 16),
    new THREE.MeshStandardMaterial({ color: 0xf07828, roughness: 0.5 }),
  );
  cone.position.y = 0.42;
  cone.castShadow = true;
  group.add(cone);

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.18, 0.035, 16),
    new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.34 }),
  );
  stripe.position.y = 0.47;
  group.add(stripe);
  scene.add(group);
  stats.urbanProps += 1;
}

function createTrafficSignals(roadPositions) {
  for (const x of roadPositions) {
    for (const z of roadPositions) {
      createTrafficSignal(x + 8.6, z + 8.6, "vertical");
      createTrafficSignal(x - 8.6, z - 8.6, "horizontal");
    }
  }
  stats.trafficSignals = trafficSignals.length;
}

function createRegulatorySigns(roadPositions) {
  const kinds = ["speed35", "oneWay", "noParking"];
  for (const x of roadPositions) {
    for (const z of roadPositions) {
      const seed = Math.abs(Math.round(x * 13 + z * 17));
      createRegulatorySign(x + 6.4, z - 11.4, 0, kinds[seed % kinds.length]);
      if (seed % 2 === 0) {
        createRegulatorySign(x - 11.4, z + 6.4, Math.PI / 2, kinds[(seed + 1) % kinds.length]);
      }
    }
  }

  createRegulatorySign(6.2, -6.6, -0.18, "speed35");
  createRegulatorySign(10.8, 3.8, Math.PI / 2, "oneWay");
  createRegulatorySign(-6.8, 5.4, -Math.PI / 2, "noParking");
}

function createRegulatorySign(x, z, rotationY, kind) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x555d5e, roughness: 0.58, metalness: 0.2 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.35, 8), metalMaterial);
  pole.position.y = 1.15;
  pole.castShadow = true;
  group.add(pole);

  const width = kind === "oneWay" ? 1.1 : 0.78;
  const height = kind === "oneWay" ? 0.58 : 0.86;
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.06, height + 0.06, 0.045),
    new THREE.MeshStandardMaterial({ color: 0xd7d9d4, roughness: 0.38, metalness: 0.12 }),
  );
  backing.position.set(0, 2.32, 0);
  backing.castShadow = true;
  group.add(backing);

  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), createRegulatorySignMaterial(kind));
  face.position.set(0, 2.32, -0.028);
  group.add(face);

  const boltMaterial = new THREE.MeshStandardMaterial({ color: 0x1c2021, roughness: 0.44, metalness: 0.36 });
  for (const y of [2.18, 2.46]) {
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.025), boltMaterial);
    bolt.position.set(0, y, -0.05);
    group.add(bolt);
  }

  scene.add(group);
  stats.streetProps += 1;
  stats.streetSignDetails += 6;
  stats.regulatorySignDetails += 6;
}

function createTrafficSignal(x, z, orientation) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = orientation === "vertical" ? 0 : Math.PI / 2;

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.1, 3.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x2f3839, roughness: 0.58, metalness: 0.2 }),
  );
  pole.position.y = 1.8;
  pole.castShadow = true;
  group.add(pole);

  addStreetNameSignToSignal(group);

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 1.2, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x1a2022, roughness: 0.6, metalness: 0.12 }),
  );
  box.position.set(0, 3.35, -0.22);
  box.castShadow = true;
  group.add(box);

  const red = createSignalLens(palette.redSignal, 3.72);
  const yellow = createSignalLens(palette.yellowSignal, 3.35);
  const green = createSignalLens(palette.greenSignal, 2.98);
  group.add(red, yellow, green);

  const pedBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.72, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x151b1d, roughness: 0.58, metalness: 0.1 }),
  );
  pedBox.position.set(0.48, 2.42, -0.18);
  pedBox.castShadow = true;
  group.add(pedBox);

  const pedStop = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.12, 0.04),
    new THREE.MeshStandardMaterial({
      color: palette.redSignal,
      emissive: palette.redSignal,
      emissiveIntensity: 0.25,
      roughness: 0.28,
    }),
  );
  pedStop.position.set(0.48, 2.56, -0.275);
  group.add(pedStop);

  const pedWalk = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.32, 0.04),
    new THREE.MeshStandardMaterial({
      color: palette.greenSignal,
      emissive: palette.greenSignal,
      emissiveIntensity: 0.18,
      roughness: 0.28,
    }),
  );
  pedWalk.position.set(0.48, 2.26, -0.275);
  group.add(pedWalk);
  const countdown = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.3), createCountdownMaterial(9 + (Math.abs(Math.round(x + z)) % 12)));
  countdown.position.set(0.48, 2.42, -0.285);
  countdown.renderOrder = 3;
  group.add(countdown);
  stats.crossingSignalDetails += 4;
  stats.crossingCountdownDetails += 1;
  scene.add(group);

  trafficSignals.push({
    group,
    orientation,
    position: new THREE.Vector3(x, 0, z),
    red,
    yellow,
    green,
    pedStop,
    pedWalk,
    countdown,
    state: "unset",
  });
}

function addStreetNameSignToSignal(group) {
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x2f3839, roughness: 0.58, metalness: 0.2 });
  const signMaterial = new THREE.MeshStandardMaterial({ color: 0x2e7b60, roughness: 0.46, metalness: 0.04 });
  const letteringMaterial = new THREE.MeshStandardMaterial({ color: 0xeaf3e6, roughness: 0.38 });

  const arm = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.08, 0.08), metalMaterial);
  arm.position.set(-1.55, 3.96, -0.08);
  arm.castShadow = true;
  group.add(arm);

  for (const x of [-2.65, -0.55]) {
    const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.045), metalMaterial);
    hanger.position.set(x, 3.71, -0.08);
    hanger.castShadow = true;
    group.add(hanger);
  }

  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.44, 0.06), signMaterial);
  sign.position.set(-1.6, 3.48, -0.12);
  sign.castShadow = true;
  group.add(sign);

  const topRule = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.045, 0.07), letteringMaterial);
  topRule.position.set(-1.6, 3.56, -0.17);
  group.add(topRule);

  for (const [offset, width] of [[-0.55, 0.36], [-0.1, 0.22], [0.28, 0.44]]) {
    const glyph = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, 0.07), letteringMaterial);
    glyph.position.set(-1.6 + offset, 3.39, -0.17);
    group.add(glyph);
  }

  stats.streetSignDetails += 7;
}

function createSignalLens(color, y) {
  const lens = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 8),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.18,
      roughness: 0.28,
    }),
  );
  lens.position.set(0, y, -0.38);
  return lens;
}

function createStreetLight(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, 5.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x3f4748, roughness: 0.62, metalness: 0.25 }),
  );
  pole.position.y = 2.6;
  pole.castShadow = true;
  group.add(pole);

  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.08, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x3f4748, roughness: 0.62, metalness: 0.25 }),
  );
  arm.position.set(-0.75, 5.08, 0);
  arm.castShadow = true;
  group.add(arm);

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffe4a5,
      emissive: 0xffc96b,
      emissiveIntensity: 1.7,
      roughness: 0.18,
    }),
  );
  glow.position.set(-1.55, 4.98, 0);
  group.add(glow);

  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(3.6, 24),
    new THREE.MeshBasicMaterial({
      color: 0xffd58a,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  );
  pool.position.set(-1.55, 0.085, 0);
  pool.rotation.x = -Math.PI / 2;
  group.add(pool);
  stats.lightPools += 1;
  scene.add(group);
  stats.streetProps += 1;
}

function createPalm(x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.28, 4.6, 7),
    new THREE.MeshStandardMaterial({ color: 0x7b5b3e, roughness: 0.92 }),
  );
  trunk.position.y = 2.3;
  trunk.rotation.z = range(-0.08, 0.08);
  trunk.castShadow = true;
  group.add(trunk);

  const leafMaterial = new THREE.MeshStandardMaterial({
    color: palette.palm,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 7; i += 1) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.44, 2.7, 4), leafMaterial);
    leaf.position.y = 4.7;
    leaf.rotation.set(Math.PI / 2.25, (Math.PI * 2 * i) / 7, 0);
    leaf.scale.set(0.7, 1, 0.16);
    leaf.castShadow = true;
    group.add(leaf);
  }
  scene.add(group);
  stats.streetProps += 1;
}

function createSign(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8),
    new THREE.MeshStandardMaterial({ color: 0x555d5e, roughness: 0.58, metalness: 0.2 }),
  );
  pole.position.y = 1.05;
  group.add(pole);

  const face = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.72, 0.06),
    rng() > 0.5 ? materials.neonCyan : materials.neonPink,
  );
  face.position.y = 2.25;
  face.castShadow = true;
  group.add(face);
  scene.add(group);
  stats.streetProps += 1;
}

function createBillboardAdMaterial(title, line, background, accent) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 288;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, canvas.width, 34);
  ctx.fillRect(0, canvas.height - 34, canvas.width, 34);
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 8;
  ctx.strokeRect(22, 48, canvas.width - 44, canvas.height - 96);
  ctx.fillStyle = "#fff7de";
  ctx.textAlign = "center";
  ctx.font = "bold 72px sans-serif";
  ctx.fillText(title, canvas.width / 2, 132);
  ctx.font = "bold 34px monospace";
  ctx.fillStyle = "#dff9ff";
  ctx.fillText(line, canvas.width / 2, 198);
  ctx.font = "bold 24px monospace";
  ctx.fillStyle = accent;
  ctx.fillText("OPEN CITY", canvas.width / 2, 244);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, depthTest: false, depthWrite: false });
}

function createBillboard(x, y, z, scheme) {
  const material =
    scheme === "pink" ? materials.neonPink : scheme === "cyan" ? materials.neonCyan : materials.checkpoint;
  const ads = {
    pink: ["NIGHT MARKET", "FOOD MUSIC LIGHTS", "#4b1238", "#ff84c8"],
    cyan: ["SKYWAY TOURS", "HELI AND AIRPORT RIDES", "#103d47", "#55f0ff"],
    gold: ["SUNSET MOTEL", "VACANCY POOL PARKING", "#4a3210", "#ffd66a"],
  };
  const [title, line, background, accent] = ads[scheme] ?? ads.cyan;
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = range(-0.25, 0.25);

  const panel = new THREE.Mesh(new THREE.BoxGeometry(12, 4.8, 0.32), material);
  panel.position.y = 8.6;
  panel.castShadow = true;
  group.add(panel);

  const face = new THREE.Mesh(new THREE.PlaneGeometry(11.35, 4.15), createBillboardAdMaterial(title, line, background, accent));
  face.position.set(0, 8.6, 0.26);
  face.renderOrder = 3;
  group.add(face);
  stats.billboardDetails += 1;

  for (const px of [-4.2, 4.2]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 8.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x565f61, roughness: 0.62, metalness: 0.18 }),
    );
    post.position.set(px, 4.1, 0);
    post.castShadow = true;
    group.add(post);
    stats.billboardDetails += 1;
  }

  const bulbMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff2b8,
    emissive: 0xffc75a,
    emissiveIntensity: 1.45,
    roughness: 0.24,
  });
  for (let i = 0; i < 12; i += 1) {
    const xOffset = -5.45 + i * 0.99;
    for (const yOffset of [6.24, 10.96]) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 6), bulbMaterial.clone());
      bulb.position.set(xOffset, yOffset, 0.28);
      group.add(bulb);
      stats.billboardDetails += 1;
    }
  }
  for (let i = 0; i < 5; i += 1) {
    const yOffset = 6.92 + i * 0.82;
    for (const xOffset of [-5.78, 5.78]) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 6), bulbMaterial.clone());
      bulb.position.set(xOffset, yOffset, 0.28);
      group.add(bulb);
      stats.billboardDetails += 1;
    }
  }

  animatedProps.push({
    group,
    kind: "billboard",
    material,
    baseIntensity: material.emissiveIntensity ?? 1,
    phase: range(0, Math.PI * 2),
  });
  scene.add(group);
  billboards.push(group);
  stats.landmarks += 1;
}

function createBridge() {
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(150, 2.4, 12),
    new THREE.MeshStandardMaterial({ color: palette.bridge, roughness: 0.76, metalness: 0.04 }),
  );
  deck.position.set(0, 2.4, 142);
  deck.castShadow = true;
  deck.receiveShadow = true;
  scene.add(deck);

  for (const x of [-62, -24, 24, 62]) {
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 19, 2.4),
      new THREE.MeshStandardMaterial({ color: 0xc0c5bd, roughness: 0.68 }),
    );
    tower.position.set(x, 10, 142);
    tower.castShadow = true;
    scene.add(tower);

    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 56, 8),
      new THREE.MeshStandardMaterial({ color: 0xdde0da, roughness: 0.4, metalness: 0.25 }),
    );
    cable.position.set(x / 2, 13, 142);
    cable.rotation.z = Math.atan2(x, 30);
    cable.castShadow = true;
    scene.add(cable);
  }
  stats.landmarks += 1;
}

function createLandmarks() {
  const tower = new THREE.Group();
  tower.position.set(112, 0, -92);
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 3.6, 58, 16),
    new THREE.MeshStandardMaterial({ color: 0xb8bbb2, roughness: 0.52, metalness: 0.12 }),
  );
  shaft.position.y = 29;
  shaft.castShadow = true;
  tower.add(shaft);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 2.2, 28), materials.neonCyan);
  deck.position.y = 53;
  deck.castShadow = true;
  tower.add(deck);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 18, 10), materials.neonPink);
  mast.position.y = 63;
  tower.add(mast);
  scene.add(tower);
  animatedProps.push({
    group: tower,
    kind: "tower",
    material: deck.material,
    phase: range(0, Math.PI * 2),
  });
  stats.landmarks += 1;

  const quarry = new THREE.Mesh(
    new THREE.TorusGeometry(16, 1.2, 10, 48),
    new THREE.MeshStandardMaterial({ color: 0x9a8064, roughness: 0.95 }),
  );
  quarry.position.set(-140, 1.1, -132);
  quarry.rotation.x = Math.PI / 2;
  quarry.castShadow = true;
  quarry.receiveShadow = true;
  scene.add(quarry);
  stats.landmarks += 1;

  createNightlifeVenue(-24, 88, Math.PI);
}

function createNightlifeVenue(x, z, rotationY) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;
  const localToWorld = (lx, ly, lz) => new THREE.Vector3(lx, ly, lz).applyEuler(new THREE.Euler(0, rotationY, 0)).add(new THREE.Vector3(x, 0, z));
  const wallMaterial = new THREE.MeshStandardMaterial({ color: 0x1b1724, roughness: 0.62, metalness: 0.08 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0xff4bc8, emissive: 0xff2bbd, emissiveIntensity: 0.95, roughness: 0.3 });
  const cyanMaterial = new THREE.MeshStandardMaterial({ color: 0x4de8ff, emissive: 0x31cde8, emissiveIntensity: 0.82, roughness: 0.28 });
  const glassMaterial = new THREE.MeshStandardMaterial({ color: 0x131b2f, emissive: 0x142a42, emissiveIntensity: 0.55, roughness: 0.2, transparent: true, opacity: 0.72 });
  const ropeMaterial = new THREE.MeshStandardMaterial({ color: 0xbe255c, roughness: 0.5, metalness: 0.1 });
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x2d3437, roughness: 0.46, metalness: 0.25 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(13.2, 4.8, 7.2), wallMaterial);
  body.position.y = 2.4;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  stats.nightlifeDetails += 1;

  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 2.35), createBillboardAdMaterial("VIBE ROOM", "LIVE DJ TONIGHT", "#1b0828", "#ff5ee4"));
  sign.position.set(0, 4.05, -3.88);
  sign.rotation.y = Math.PI;
  group.add(sign);
  stats.nightlifeDetails += 1;

  const marquee = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.58, 1.12), cyanMaterial);
  marquee.position.set(0, 3.0, -4.05);
  marquee.castShadow = true;
  group.add(marquee);
  stats.nightlifeDetails += 1;

  for (let i = 0; i < 11; i += 1) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 6), trimMaterial.clone());
    bulb.position.set(-4.7 + i * 0.94, 2.66, -4.66);
    group.add(bulb);
    stats.nightlifeDetails += 1;
  }

  for (const doorX of [-0.62, 0.62]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.08, 2.05, 0.08), glassMaterial);
    door.position.set(doorX, 1.08, -3.9);
    group.add(door);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.06), cyanMaterial);
    handle.position.set(doorX + (doorX < 0 ? 0.34 : -0.34), 1.08, -3.96);
    group.add(handle);
    stats.nightlifeDetails += 2;
  }

  const lineLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.42), createServiceSmallSignMaterial("ID", "CHECK"));
  lineLabel.position.set(2.15, 1.68, -3.96);
  lineLabel.rotation.y = Math.PI;
  group.add(lineLabel);
  stats.nightlifeDetails += 1;

  for (const posterX of [-4.8, 4.8]) {
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.55), createServiceSmallSignMaterial(posterX < 0 ? "TONIGHT" : "NO COVER", posterX < 0 ? "DJ NOVA" : "BEFORE 10"));
    poster.position.set(posterX, 1.7, -3.96);
    poster.rotation.y = Math.PI;
    group.add(poster);
    stats.nightlifeDetails += 1;
  }

  for (const speakerX of [-5.6, 5.6]) {
    const speaker = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.35, 0.46), metalMaterial);
    speaker.position.set(speakerX, 1.18, -4.18);
    speaker.castShadow = true;
    group.add(speaker);
    for (const yOffset of [0.85, 1.36]) {
      const cone = new THREE.Mesh(new THREE.CircleGeometry(0.22, 18), new THREE.MeshBasicMaterial({ color: 0x050708, side: THREE.DoubleSide }));
      cone.position.set(speakerX, yOffset, -4.42);
      cone.rotation.y = Math.PI;
      group.add(cone);
      stats.nightlifeDetails += 1;
    }
    stats.nightlifeDetails += 1;
  }

  for (let i = 0; i < 6; i += 1) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.88, 10), metalMaterial);
    post.position.set(2.4 + i * 0.78, 0.48, -5.58);
    post.castShadow = true;
    group.add(post);
    stats.nightlifeDetails += 1;
    if (i > 0) {
      const rope = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.055, 0.055), ropeMaterial);
      rope.position.set(2.02 + i * 0.78, 0.78, -5.58);
      group.add(rope);
      stats.nightlifeDetails += 1;
    }
  }

  const queueMaterials = [
    new THREE.MeshStandardMaterial({ color: 0x2f79a8, roughness: 0.66 }),
    new THREE.MeshStandardMaterial({ color: 0xb64f9e, roughness: 0.66 }),
    new THREE.MeshStandardMaterial({ color: 0xd0a944, roughness: 0.66 }),
    new THREE.MeshStandardMaterial({ color: 0x617268, roughness: 0.66 }),
  ];
  for (let i = 0; i < 7; i += 1) {
    const patron = new THREE.Group();
    patron.position.set(2.6 + (i % 4) * 0.72, 0, -6.28 - Math.floor(i / 4) * 0.62);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.7, 10), queueMaterials[i % queueMaterials.length]);
    torso.position.y = 0.76;
    patron.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshStandardMaterial({ color: 0xba8561, roughness: 0.7 }));
    head.position.y = 1.22;
    patron.add(head);
    group.add(patron);
    stats.nightlifeDetails += 2;
  }

  const bouncer = new THREE.Group();
  bouncer.position.set(1.72, 0, -4.82);
  const bouncerBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.92, 12), new THREE.MeshStandardMaterial({ color: 0x111518, roughness: 0.78 }));
  bouncerBody.position.y = 0.82;
  bouncer.add(bouncerBody);
  const bouncerHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8a6248, roughness: 0.72 }));
  bouncerHead.position.y = 1.38;
  bouncer.add(bouncerHead);
  group.add(bouncer);
  stats.nightlifeDetails += 2;

  for (const lightX of [-3.2, 3.2]) {
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(0.72, 4.8, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: lightX < 0 ? 0xff4bc8 : 0x4de8ff, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }),
    );
    beam.position.set(lightX, 2.05, -5.3);
    beam.rotation.x = Math.PI / 2;
    group.add(beam);
    stats.nightlifeDetails += 1;
  }

  scene.add(group);
  addStaticCollisionBox(localToWorld(0, 2.4, 0), new CANNON.Vec3(6.6, 2.4, 3.6), rotationY, "nightlifeVenue");
  nightlifeVenues.push(group);
  stats.landmarks += 1;
}

function createStorefronts() {
  const colors = [materials.neonCyan, materials.neonPink, materials.checkpoint, materials.windowLit];
  const placements = [
    [-60, -7.2, 0],
    [-20, -7.2, 0],
    [20, -7.2, 0],
    [60, -7.2, 0],
    [-60, 47.2, Math.PI],
    [-20, 47.2, Math.PI],
    [20, 47.2, Math.PI],
    [60, 47.2, Math.PI],
    [-87.2, -60, Math.PI / 2],
    [-87.2, -20, Math.PI / 2],
    [-87.2, 20, Math.PI / 2],
    [87.2, -60, -Math.PI / 2],
    [87.2, -20, -Math.PI / 2],
    [87.2, 20, -Math.PI / 2],
  ];

  for (const [x, z, rotationY] of placements) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotationY;

    const facade = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 2.8, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x30383a, roughness: 0.72 }),
    );
    facade.position.y = 1.45;
    facade.castShadow = true;
    group.add(facade);

    const sign = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.85, 0.18), colors[Math.floor(range(0, colors.length))]);
    sign.position.set(0, 2.65, -0.24);
    group.add(sign);

    const signTrimMaterial = rng() > 0.5 ? materials.neonCyan : materials.neonPink;
    for (const y of [2.42, 2.65, 2.88]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.055, 0.08), signTrimMaterial);
      bar.position.set(0, y, -0.36);
      group.add(bar);
      stats.signageDetails += 1;
    }

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.75, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x151c1f, roughness: 0.42, metalness: 0.08 }),
    );
    door.position.set(-2.6, 0.95, -0.41);
    group.add(door);

    const displayMaterial = new THREE.MeshStandardMaterial({
      color: 0x82bac5,
      emissive: 0x16424a,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      transparent: true,
      opacity: 0.68,
    });
    for (const xOffset of [-0.45, 1.75]) {
      const display = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.08, 0.08), displayMaterial);
      display.position.set(xOffset, 1.0, -0.42);
      group.add(display);
      const displayLine = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.06, 0.05), signTrimMaterial);
      displayLine.position.set(xOffset, 1.28, -0.49);
      group.add(displayLine);
      addStoreInteriorDisplay(group, xOffset, signTrimMaterial);
      stats.signageDetails += 2;
    }

    addStoreCheckoutCounter(group, signTrimMaterial, stats.storefronts);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.12), signTrimMaterial);
    blade.position.set(3.8, 2.1, -0.88);
    blade.rotation.y = Math.PI / 2;
    group.add(blade);
    stats.signageDetails += 2;

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(7.4, 0.18, 1.5),
      new THREE.MeshStandardMaterial({ color: rng() > 0.5 ? 0xc24848 : 0x2f7d76, roughness: 0.6 }),
    );
    awning.position.set(0, 1.85, -0.85);
    awning.rotation.x = -0.16;
    awning.castShadow = true;
    group.add(awning);

    for (const chairX of [-2.4, 2.4]) {
      const table = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.42, 0.16, 12),
        new THREE.MeshStandardMaterial({ color: 0xd7d0bd, roughness: 0.72 }),
      );
      table.position.set(chairX, 0.45, -2.0);
      table.castShadow = true;
      group.add(table);
      addCafeTableSetting(group, chairX, signTrimMaterial);
    }
    addSidewalkCafeBoard(group, signTrimMaterial, stats.storefronts);
    addCafePlanters(group);

    scene.add(group);
    storefrontScenes.push({ group, position: new THREE.Vector3(x, 0, z), rotationY });
    stats.storefronts += 1;
    stats.signageDetails += 1;
  }
}

function addCafeTableSetting(group, xOffset, accentMaterial) {
  const chairMaterial = new THREE.MeshStandardMaterial({ color: 0x2b3a3c, roughness: 0.66, metalness: 0.12 });
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x3c4648, roughness: 0.45, metalness: 0.25 });
  const cupMaterial = new THREE.MeshStandardMaterial({ color: 0xf5eee0, roughness: 0.48 });
  const plateMaterial = new THREE.MeshStandardMaterial({ color: 0xe4dbc4, roughness: 0.42 });

  for (const zOffset of [-2.62, -1.38]) {
    const chair = new THREE.Group();
    chair.position.set(xOffset, 0, zOffset);
    chair.rotation.y = zOffset < -2 ? Math.PI : 0;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.44), chairMaterial);
    seat.position.y = 0.34;
    seat.castShadow = true;
    chair.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.08), chairMaterial);
    back.position.set(0, 0.64, -0.22);
    back.castShadow = true;
    chair.add(back);
    for (const [legX, legZ] of [
      [-0.18, -0.16],
      [0.18, -0.16],
      [-0.18, 0.16],
      [0.18, 0.16],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.045), poleMaterial);
      leg.position.set(legX, 0.17, legZ);
      leg.castShadow = true;
      chair.add(leg);
    }
    group.add(chair);
    stats.sidewalkCafeDetails += 6;
  }

  const umbrellaPole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.15, 8), poleMaterial);
  umbrellaPole.position.set(xOffset, 1.42, -2.0);
  umbrellaPole.castShadow = true;
  group.add(umbrellaPole);
  const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.96, 0.48, 18), accentMaterial);
  umbrella.position.set(xOffset, 2.58, -2.0);
  umbrella.rotation.y = Math.PI / 18;
  umbrella.castShadow = true;
  group.add(umbrella);

  for (const itemX of [-0.12, 0.14]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.16, 10), cupMaterial);
    cup.position.set(xOffset + itemX, 0.62, -2.02 + itemX * 0.6);
    cup.castShadow = true;
    group.add(cup);
  }
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.025, 14), plateMaterial);
  plate.position.set(xOffset + 0.06, 0.605, -1.9);
  plate.castShadow = true;
  group.add(plate);

  stats.sidewalkCafeDetails += 6;
}

function addSidewalkCafeBoard(group, accentMaterial, storeIndex) {
  const frameMaterial = new THREE.MeshStandardMaterial({ color: 0x252b2c, roughness: 0.56, metalness: 0.18 });
  const board = new THREE.Group();
  board.position.set(0.15, 0, -2.82);
  board.rotation.y = -0.08;

  for (const side of [-1, 1]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.95), createCafeMenuMaterial(storeIndex));
    face.position.set(0, 0.82, side * 0.035);
    face.rotation.y = side < 0 ? Math.PI : 0;
    board.add(face);
  }
  for (const x of [-0.42, 0.42]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.15, 0.06), frameMaterial);
    leg.position.set(x, 0.58, 0);
    leg.rotation.z = x < 0 ? -0.12 : 0.12;
    leg.castShadow = true;
    board.add(leg);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), accentMaterial);
  top.position.set(0, 1.26, 0);
  board.add(top);
  group.add(board);
  stats.sidewalkCafeDetails += 5;
}

function addCafePlanters(group) {
  const boxMaterial = new THREE.MeshStandardMaterial({ color: 0x6c4d35, roughness: 0.82 });
  const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x2f7a4e, roughness: 0.76 });
  for (const x of [-4.22, 4.22]) {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 1.05), boxMaterial);
    planter.position.set(x, 0.24, -2.12);
    planter.castShadow = true;
    planter.receiveShadow = true;
    group.add(planter);
    for (const z of [-0.28, 0, 0.28]) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 8), leafMaterial);
      leaf.position.set(x + range(-0.08, 0.08), 0.62, -2.12 + z);
      leaf.rotation.z = range(-0.16, 0.16);
      leaf.castShadow = true;
      group.add(leaf);
      stats.sidewalkCafeDetails += 1;
    }
    stats.sidewalkCafeDetails += 1;
  }
}

function addStoreInteriorDisplay(group, xOffset, accentMaterial) {
  const shelfMaterial = new THREE.MeshStandardMaterial({ color: 0x6e5542, roughness: 0.74 });
  const mannequinMaterial = new THREE.MeshStandardMaterial({ color: 0xd8c2a2, roughness: 0.62 });
  const productMaterials = [
    new THREE.MeshStandardMaterial({ color: 0xf2c14e, emissive: 0x4a2c00, emissiveIntensity: 0.18, roughness: 0.45 }),
    new THREE.MeshStandardMaterial({ color: 0x62b6cb, emissive: 0x062b36, emissiveIntensity: 0.22, roughness: 0.38 }),
    new THREE.MeshStandardMaterial({ color: 0xf05e9b, emissive: 0x3b041c, emissiveIntensity: 0.2, roughness: 0.42 }),
  ];

  const backdrop = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 1.0, 0.035),
    new THREE.MeshStandardMaterial({ color: 0x171d1f, roughness: 0.82 }),
  );
  backdrop.position.set(xOffset, 0.98, -0.56);
  group.add(backdrop);
  stats.storeInteriorDetails += 1;

  for (const y of [0.74, 1.12]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.055, 0.16), shelfMaterial);
    shelf.position.set(xOffset, y, -0.63);
    shelf.castShadow = true;
    group.add(shelf);
    stats.storeInteriorDetails += 1;
  }

  for (let i = 0; i < 5; i += 1) {
    const product = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.22 + (i % 2) * 0.08, 0.14),
      productMaterials[i % productMaterials.length],
    );
    product.position.set(xOffset - 0.48 + i * 0.24, i % 2 === 0 ? 0.91 : 1.28, -0.74);
    product.castShadow = true;
    group.add(product);
    stats.storeInteriorDetails += 1;
  }

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.42, 10), mannequinMaterial);
  torso.position.set(xOffset + 0.42, 0.66, -0.7);
  torso.castShadow = true;
  group.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 7), mannequinMaterial);
  head.position.set(xOffset + 0.42, 0.95, -0.7);
  group.add(head);
  const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 6), accentMaterial);
  pendant.position.set(xOffset - 0.5, 1.48, -0.68);
  group.add(pendant);
  stats.storeInteriorDetails += 3;
}

function addStoreCheckoutCounter(group, accentMaterial, storeIndex) {
  const counterMaterial = new THREE.MeshStandardMaterial({ color: 0x4d3a2d, roughness: 0.76 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x15191a, roughness: 0.48, metalness: 0.16 });
  const receiptMaterial = new THREE.MeshBasicMaterial({ color: 0xf1ecd8, side: THREE.DoubleSide });

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.46, 0.42), counterMaterial);
  counter.position.set(0.52, 0.48, -0.92);
  counter.castShadow = true;
  group.add(counter);

  const registerBase = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.28), trimMaterial);
  registerBase.position.set(-0.18, 0.78, -1.05);
  registerBase.castShadow = true;
  group.add(registerBase);

  const display = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.19),
    createRegisterDisplayMaterial(storeIndex % 2 === 0 ? "$18" : "$24"),
  );
  display.position.set(-0.18, 0.93, -1.2);
  group.add(display);

  const cardReader = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.18), trimMaterial);
  cardReader.position.set(0.28, 0.75, -1.08);
  cardReader.rotation.z = -0.08;
  group.add(cardReader);

  const tapLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.018, 0.05),
    new THREE.MeshStandardMaterial({
      color: 0x8df7b0,
      emissive: 0x1f8d45,
      emissiveIntensity: 0.75,
      roughness: 0.22,
    }),
  );
  tapLight.position.set(0.28, 0.8, -1.18);
  group.add(tapLight);

  const receipt = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.34), receiptMaterial);
  receipt.position.set(-0.47, 0.77, -1.18);
  receipt.rotation.z = 0.1;
  group.add(receipt);

  for (let i = 0; i < 3; i += 1) {
    const tag = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.12),
      createPriceTagMaterial(`$${9 + ((storeIndex + i) % 5) * 4}`),
    );
    tag.position.set(0.52 + i * 0.36, 0.78, -1.18);
    group.add(tag);
  }

  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.18), accentMaterial);
  bag.position.set(1.32, 0.78, -1.0);
  bag.castShadow = true;
  group.add(bag);

  stats.storeInteriorDetails += 10;
  stats.storeCheckoutDetails += 10;
}

function placeParkedVehicles() {
  const colors = [0xdee2d2, 0x2f6f8f, 0xbe4d43, 0x383d40, 0xd7b64a, 0x5c8f62];
  const spots = [
    [-72, 7.4, 0],
    [-52, 7.4, 0],
    [-18, 7.4, Math.PI],
    [24, 7.4, 0],
    [66, 7.4, Math.PI],
    [-72, -47.4, Math.PI],
    [-30, -47.4, 0],
    [12, -47.4, Math.PI],
    [54, -47.4, 0],
    [-47.4, 72, Math.PI / 2],
    [-47.4, 32, -Math.PI / 2],
    [-47.4, -12, Math.PI / 2],
    [47.4, 72, -Math.PI / 2],
    [47.4, 32, Math.PI / 2],
    [47.4, -12, -Math.PI / 2],
  ];

  for (const [x, z, heading] of spots) {
    const group = createCarVisual(colors[Math.floor(range(0, colors.length))]);
    group.position.set(x, 0.68, z);
    group.rotation.y = heading;
    group.scale.setScalar(0.9);
    scene.add(group);

    const body = new CANNON.Body({ mass: 0, material: groundMaterial });
    body.addShape(new CANNON.Box(new CANNON.Vec3(1.1, 0.42, 1.9)));
    body.position.set(x, 0.68, z);
    body.quaternion.setFromEuler(0, heading, 0);
    body.userData = { type: "parkedVehicle" };
    world.addBody(body);
    blockers.push(body);
    parkedVehicles.push({ group, body });
  }
  stats.parkedVehicles = parkedVehicles.length;
}

function placePickups() {
  const pickupPlan = [
    ["cash", -8, 0],
    ["cash", 74, 38],
    ["cash", -68, -54],
    ["cash", 20, 88],
    ["nitro", 46, -20],
    ["nitro", -104, 36],
    ["nitro", 104, 84],
    ["repair", -26, 14],
    ["repair", 36, -72],
  ];

  for (const [type, x, z] of pickupPlan) {
    createPickup(type, x, z);
  }
  createGarageZone(-26, 14);
  stats.pickups = pickups.length;
}

function createPickup(type, x, z) {
  const group = new THREE.Group();
  group.position.set(x, 1.35, z);

  let mesh;
  if (type === "cash") {
    mesh = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.16, 10, 22), materials.cashPickup);
  } else if (type === "nitro") {
    mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.9, 5, 10), materials.nitroPickup);
    mesh.rotation.z = Math.PI / 2;
  } else {
    mesh = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 0.9), materials.repairPickup);
    const crossA = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 1.24), materials.windowLit);
    const crossB = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.34, 0.22), materials.windowLit);
    group.add(crossA, crossB);
  }

  mesh.castShadow = true;
  group.add(mesh);

  const halo = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.05, 0.05, 28),
    new THREE.MeshBasicMaterial({
      color: type === "cash" ? palette.gold : type === "nitro" ? palette.nitro : palette.health,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
  );
  halo.position.y = -1.12;
  group.add(halo);
  scene.add(group);

  pickups.push({
    type,
    group,
    collected: false,
    phase: range(0, Math.PI * 2),
  });
}

function createGarageZone(x, z) {
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(8, 8, 0.08, 36),
    new THREE.MeshBasicMaterial({
      color: palette.health,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
  );
  pad.position.set(x, 0.14, z);
  scene.add(pad);
  animatedProps.push({
    group: pad,
    kind: "garage",
    phase: range(0, Math.PI * 2),
  });
  stats.landmarks += 1;
}

function createServiceStation() {
  const baseX = 112;
  const baseZ = 68;
  const concreteMaterial = new THREE.MeshStandardMaterial({ color: 0x9ea6a2, roughness: 0.82 });
  const canopyMaterial = new THREE.MeshStandardMaterial({ color: 0xe9e3bf, roughness: 0.56 });
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: palette.neonCyan,
    emissive: palette.neonCyan,
    emissiveIntensity: 0.7,
    roughness: 0.32,
  });
  const pumpMaterial = new THREE.MeshStandardMaterial({ color: 0xd8dcd5, roughness: 0.46, metalness: 0.06 });
  const hoseMaterial = new THREE.MeshStandardMaterial({ color: 0x15191a, roughness: 0.68 });

  const pad = new THREE.Mesh(new THREE.BoxGeometry(28, 0.08, 24), concreteMaterial);
  pad.position.set(baseX, 0.11, baseZ);
  pad.receiveShadow = true;
  scene.add(pad);

  const store = new THREE.Group();
  store.position.set(baseX + 7.5, 0, baseZ + 6.5);
  const storeBody = new THREE.Mesh(
    new THREE.BoxGeometry(12, 4.2, 7.5),
    new THREE.MeshStandardMaterial({ color: 0xd6b45e, roughness: 0.66 }),
  );
  storeBody.position.y = 2.1;
  storeBody.castShadow = true;
  storeBody.receiveShadow = true;
  store.add(storeBody);
  const storeGlass = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.6, 0.08), materials.windowLit);
  storeGlass.position.set(-2.0, 1.7, -3.8);
  store.add(storeGlass);
  const serviceDoor = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.2, 0.1), hoseMaterial);
  serviceDoor.position.set(3.5, 1.1, -3.84);
  store.add(serviceDoor);
  scene.add(store);
  addStaticCollisionBox(new THREE.Vector3(baseX + 7.5, 2.1, baseZ + 6.5), new CANNON.Vec3(6, 2.1, 3.75), 0, "serviceStore");
  createServiceStorefrontDetails(baseX, baseZ);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(20, 0.55, 11), canopyMaterial);
  canopy.position.set(baseX - 5.5, 4.25, baseZ - 2.5);
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  scene.add(canopy);
  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.22, 11.4), trimMaterial);
  canopyTrim.position.set(baseX - 5.5, 3.92, baseZ - 2.5);
  scene.add(canopyTrim);

  for (const xOffset of [-13, 2]) {
    for (const zOffset of [-7.4, 2.4]) {
      const column = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 4.1, 12),
        new THREE.MeshStandardMaterial({ color: 0x6b7372, roughness: 0.6, metalness: 0.14 }),
      );
      column.position.set(baseX + xOffset, 2.05, baseZ + zOffset);
      column.castShadow = true;
      scene.add(column);
      addStaticCollisionBox(column.position.clone(), new CANNON.Vec3(0.28, 2.05, 0.28), 0, "serviceColumn");
      stats.serviceStationDetails += 1;
    }
  }

  for (const xOffset of [-10, -4]) {
    const pump = new THREE.Group();
    pump.position.set(baseX + xOffset, 0, baseZ - 2.5);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.55, 0.72), pumpMaterial);
    body.position.y = 0.88;
    body.castShadow = true;
    pump.add(body);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.34, 0.055), createPumpDisplayMaterial(xOffset < -5 ? "$3.79" : "$4.25"));
    screen.position.set(0, 1.12, -0.39);
    pump.add(screen);
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 20), hoseMaterial);
    hose.position.set(0.52, 0.82, 0);
    hose.rotation.y = Math.PI / 2;
    pump.add(hose);
    const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.5, 0.1), hoseMaterial);
    nozzle.position.set(0.82, 0.72, -0.34);
    nozzle.rotation.z = -0.28;
    nozzle.castShadow = true;
    pump.add(nozzle);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.08), hoseMaterial);
    handle.position.set(0.69, 0.92, -0.34);
    pump.add(handle);
    scene.add(pump);
    addStaticCollisionBox(new THREE.Vector3(baseX + xOffset, 0.82, baseZ - 2.5), new CANNON.Vec3(0.52, 0.82, 0.42), 0, "fuelPump");
    stats.serviceStationDetails += 5;
    stats.servicePriceDetails += 3;
  }

  createServiceGarageDetails(baseX, baseZ);
  createServiceCarCareDetails(baseX, baseZ);

  const priceSign = new THREE.Group();
  priceSign.position.set(baseX - 16.5, 0, baseZ + 8.5);
  const signPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 6.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x4d5656, roughness: 0.56, metalness: 0.18 }),
  );
  signPole.position.y = 3.1;
  signPole.castShadow = true;
  priceSign.add(signPole);
  const signPanel = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.8, 0.28), trimMaterial);
  signPanel.position.y = 5.4;
  signPanel.castShadow = true;
  priceSign.add(signPanel);
  const priceFace = new THREE.Mesh(new THREE.PlaneGeometry(4.22, 2.44), createFuelPriceMaterial());
  priceFace.position.set(0, 5.4, -0.16);
  priceSign.add(priceFace);
  scene.add(priceSign);

  for (const [x, z] of [
    [baseX - 16, baseZ - 10],
    [baseX + 15, baseZ - 8],
    [baseX - 16, baseZ + 10],
  ]) {
    createTrafficCone(x, z);
  }

  stats.serviceStationDetails += 10;
  stats.servicePriceDetails += 1;
  stats.landmarks += 1;
}

function createServiceStorefrontDetails(baseX, baseZ) {
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x1d2729, roughness: 0.54, metalness: 0.14 });
  const freezerMaterial = new THREE.MeshStandardMaterial({ color: 0xdfe8e6, roughness: 0.5, metalness: 0.06 });
  const crateMaterial = new THREE.MeshStandardMaterial({ color: 0xb74632, roughness: 0.58 });
  const rackMaterial = new THREE.MeshStandardMaterial({ color: 0x24474e, roughness: 0.55, metalness: 0.12 });
  const propaneMaterial = new THREE.MeshStandardMaterial({ color: 0x5c6965, roughness: 0.62, metalness: 0.18 });
  const bottleMaterials = [
    new THREE.MeshStandardMaterial({ color: 0xe2c65f, roughness: 0.5 }),
    new THREE.MeshStandardMaterial({ color: 0x67a6d7, roughness: 0.5 }),
    new THREE.MeshStandardMaterial({ color: 0x81bf67, roughness: 0.5 }),
    new THREE.MeshStandardMaterial({ color: 0xc74f4a, roughness: 0.5 }),
  ];
  const frontZ = baseZ + 2.48;

  const iceBox = new THREE.Group();
  iceBox.position.set(baseX + 1.2, 0, frontZ);
  const iceBody = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.18, 0.74), freezerMaterial);
  iceBody.position.y = 0.72;
  iceBody.castShadow = true;
  iceBox.add(iceBody);
  const iceLid = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.14, 0.82), trimMaterial);
  iceLid.position.y = 1.38;
  iceBox.add(iceLid);
  const iceSign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.5), createServiceSmallSignMaterial("ICE", "BAGS"));
  iceSign.position.set(0, 0.78, -0.39);
  iceSign.rotation.y = Math.PI;
  iceBox.add(iceSign);
  scene.add(iceBox);
  addStaticCollisionBox(new THREE.Vector3(baseX + 1.2, 0.72, frontZ), new CANNON.Vec3(0.9, 0.62, 0.42), 0, "serviceIceBox");
  stats.serviceStoreDetails += 5;
  stats.serviceStationDetails += 5;

  const paySign = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.58), createServiceSmallSignMaterial("PAY", "INSIDE"));
  paySign.position.set(baseX + 11.0, 1.72, frontZ - 0.28);
  paySign.rotation.y = Math.PI;
  scene.add(paySign);
  stats.serviceStoreDetails += 2;
  stats.serviceStationDetails += 2;

  const productRack = new THREE.Group();
  productRack.position.set(baseX + 4.0, 0, frontZ - 0.08);
  const rackBack = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.54, 0.12), rackMaterial);
  rackBack.position.y = 0.94;
  productRack.add(rackBack);
  for (let row = 0; row < 3; row += 1) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.32), trimMaterial);
    shelf.position.set(0, 0.46 + row * 0.42, -0.18);
    productRack.add(shelf);
    for (let col = 0; col < 4; col += 1) {
      const bottle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.12), bottleMaterials[(row + col) % bottleMaterials.length]);
      bottle.position.set(-0.54 + col * 0.36, 0.6 + row * 0.42, -0.34);
      productRack.add(bottle);
      stats.serviceStoreDetails += 1;
    }
    stats.serviceStoreDetails += 1;
  }
  const rackHeader = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.28), createServiceSmallSignMaterial("SNACKS", "DRINKS"));
  rackHeader.position.set(0, 1.76, -0.38);
  rackHeader.rotation.y = Math.PI;
  productRack.add(rackHeader);
  scene.add(productRack);
  addStaticCollisionBox(new THREE.Vector3(baseX + 4.0, 0.86, frontZ - 0.08), new CANNON.Vec3(0.86, 0.8, 0.26), 0, "serviceProductRack");
  stats.serviceStoreDetails += 6;
  stats.serviceStationDetails += 18;

  for (let stack = 0; stack < 2; stack += 1) {
    for (let i = 0; i < 3; i += 1) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.52), crateMaterial);
      crate.position.set(baseX + 5.7 + stack * 0.82, 0.34 + i * 0.25, frontZ - 0.12);
      crate.castShadow = true;
      scene.add(crate);
      stats.serviceStoreDetails += 1;
      stats.serviceStationDetails += 1;
    }
  }

  const propaneCage = new THREE.Group();
  propaneCage.position.set(baseX + 13.15, 0, frontZ - 0.04);
  const cageBase = new THREE.Mesh(new THREE.BoxGeometry(1.58, 1.28, 0.72), new THREE.MeshBasicMaterial({ color: 0x20282a, wireframe: true }));
  cageBase.position.y = 0.82;
  propaneCage.add(cageBase);
  for (const x of [-0.45, 0, 0.45]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.72, 12), propaneMaterial);
    tank.position.set(x, 0.54, -0.03);
    tank.castShadow = true;
    propaneCage.add(tank);
    stats.serviceStoreDetails += 1;
  }
  const propaneSign = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.28), createServiceSmallSignMaterial("PROPANE", "EXCHANGE"));
  propaneSign.position.set(0, 1.54, -0.38);
  propaneSign.rotation.y = Math.PI;
  propaneCage.add(propaneSign);
  scene.add(propaneCage);
  addStaticCollisionBox(new THREE.Vector3(baseX + 13.15, 0.78, frontZ - 0.04), new CANNON.Vec3(0.84, 0.72, 0.42), 0, "servicePropaneCage");
  stats.serviceStoreDetails += 5;
  stats.serviceStationDetails += 8;
}

function createServiceCarCareDetails(baseX, baseZ) {
  const machineMaterial = new THREE.MeshStandardMaterial({ color: 0x2f7d76, roughness: 0.48, metalness: 0.12 });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x15191a, roughness: 0.66 });
  const hoseMaterial = new THREE.MeshStandardMaterial({ color: 0x101415, roughness: 0.72 });
  const chromeMaterial = new THREE.MeshStandardMaterial({ color: 0xb8c5c3, roughness: 0.28, metalness: 0.4 });
  const bucketMaterial = new THREE.MeshStandardMaterial({ color: 0xf0b33f, roughness: 0.56 });
  const towelMaterial = new THREE.MeshStandardMaterial({ color: 0xdce7df, roughness: 0.68 });

  const islandX = baseX - 17.2;
  const islandZ = baseZ - 0.4;
  const pad = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.08, 3.6), new THREE.MeshStandardMaterial({ color: 0x8b9491, roughness: 0.85 }));
  pad.position.set(islandX, 0.18, islandZ);
  pad.receiveShadow = true;
  scene.add(pad);
  const laneMaterial = new THREE.MeshStandardMaterial({ color: 0xe9e4d0, roughness: 0.62 });
  for (const zOffset of [-1.48, 1.48]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.035, 0.08), laneMaterial);
    stripe.position.set(islandX, 0.245, islandZ + zOffset);
    scene.add(stripe);
    stats.serviceCarCareDetails += 1;
    stats.serviceStationDetails += 1;
  }
  stats.serviceCarCareDetails += 1;
  stats.serviceStationDetails += 1;

  const air = new THREE.Group();
  air.position.set(islandX - 1.55, 0, islandZ);
  const airBody = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.72, 0.72), machineMaterial);
  airBody.position.y = 0.94;
  airBody.castShadow = true;
  air.add(airBody);
  const display = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.42), createAirPumpDisplayMaterial());
  display.position.set(0, 1.25, -0.38);
  air.add(display);
  const coinSlot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.04), chromeMaterial);
  coinSlot.position.set(0, 0.82, -0.39);
  air.add(coinSlot);
  const airHose = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 8, 22), hoseMaterial);
  airHose.position.set(0.62, 0.86, 0);
  airHose.rotation.y = Math.PI / 2;
  air.add(airHose);
  const airNozzle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.1), chromeMaterial);
  airNozzle.position.set(0.92, 0.58, -0.35);
  airNozzle.rotation.z = -0.32;
  air.add(airNozzle);
  scene.add(air);
  addStaticCollisionBox(new THREE.Vector3(islandX - 1.55, 0.9, islandZ), new CANNON.Vec3(0.6, 0.9, 0.45), 0, "airPump");
  stats.serviceCarCareDetails += 6;
  stats.serviceStationDetails += 6;

  const vac = new THREE.Group();
  vac.position.set(islandX + 0.6, 0, islandZ);
  const vacBody = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 1.78, 16), darkMaterial);
  vacBody.position.y = 0.96;
  vacBody.castShadow = true;
  vac.add(vacBody);
  const vacCap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.46, 0.22, 16), machineMaterial);
  vacCap.position.y = 1.9;
  vacCap.castShadow = true;
  vac.add(vacCap);
  const vacSign = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.34), createVacuumSignMaterial());
  vacSign.position.set(0, 1.42, -0.56);
  vac.add(vacSign);
  const vacHose = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.045, 8, 24), hoseMaterial);
  vacHose.position.set(0.74, 0.92, 0.08);
  vacHose.rotation.y = Math.PI / 2;
  vac.add(vacHose);
  const wand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.88, 0.12), chromeMaterial);
  wand.position.set(1.17, 0.58, -0.34);
  wand.rotation.z = -0.24;
  vac.add(wand);
  scene.add(vac);
  addStaticCollisionBox(new THREE.Vector3(islandX + 0.6, 0.9, islandZ), new CANNON.Vec3(0.64, 0.9, 0.64), 0, "vacuumMachine");
  stats.serviceCarCareDetails += 6;
  stats.serviceStationDetails += 6;

  const squeegeeStand = new THREE.Group();
  squeegeeStand.position.set(islandX + 2.1, 0, islandZ - 0.45);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.46, 12), bucketMaterial);
  bucket.position.y = 0.32;
  bucket.castShadow = true;
  squeegeeStand.add(bucket);
  for (const x of [-0.18, 0.18]) {
    const squeegee = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.18, 0.055), chromeMaterial);
    squeegee.position.set(x, 0.88, 0);
    squeegee.rotation.z = x < 0 ? -0.18 : 0.18;
    squeegee.castShadow = true;
    squeegeeStand.add(squeegee);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.065), darkMaterial);
    blade.position.set(x, 1.5, 0);
    blade.rotation.z = squeegee.rotation.z;
    squeegeeStand.add(blade);
    stats.serviceCarCareDetails += 2;
    stats.serviceStationDetails += 2;
  }
  scene.add(squeegeeStand);
  stats.serviceCarCareDetails += 1;
  stats.serviceStationDetails += 1;

  const towelRack = new THREE.Group();
  towelRack.position.set(islandX - 0.2, 0, islandZ + 1.25);
  const rack = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.08, 0.12), chromeMaterial);
  rack.position.y = 1.18;
  towelRack.add(rack);
  for (const x of [-0.74, 0, 0.74]) {
    const towel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.06), towelMaterial);
    towel.position.set(x, 0.88, -0.03);
    towel.castShadow = true;
    towelRack.add(towel);
    stats.serviceCarCareDetails += 1;
    stats.serviceStationDetails += 1;
  }
  scene.add(towelRack);
  stats.serviceCarCareDetails += 2;
  stats.serviceStationDetails += 2;
}

function createServiceGarageDetails(baseX, baseZ) {
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x596163, roughness: 0.48, metalness: 0.24 });
  const liftMaterial = new THREE.MeshStandardMaterial({ color: 0xd9d2bc, roughness: 0.5, metalness: 0.08 });
  const redToolMaterial = new THREE.MeshStandardMaterial({ color: 0xa73028, roughness: 0.46, metalness: 0.16 });
  const tireMaterial = new THREE.MeshStandardMaterial({ color: 0x101414, roughness: 0.8 });
  const oilMaterial = new THREE.MeshBasicMaterial({ color: 0x0d1011, transparent: true, opacity: 0.42, depthWrite: false });
  const workLightMaterial = new THREE.MeshStandardMaterial({
    color: 0xffe1a0,
    emissive: 0xffbd5a,
    emissiveIntensity: 1.2,
    roughness: 0.22,
  });

  const bay = new THREE.Group();
  bay.position.set(baseX + 4.2, 0, baseZ - 1.0);
  const platform = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.16, 3.2), liftMaterial);
  platform.position.y = 0.2;
  platform.receiveShadow = true;
  bay.add(platform);
  stats.serviceStationDetails += 1;

  for (const x of [-2.8, 2.8]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.7, 0.28), metalMaterial);
    post.position.set(x, 1.45, -1.25);
    post.castShadow = true;
    bay.add(post);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.18), metalMaterial);
    arm.position.set(x * 0.62, 0.68, -0.22);
    arm.rotation.y = x < 0 ? -0.34 : 0.34;
    bay.add(arm);

    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.22), workLightMaterial);
    lamp.position.set(x, 2.78, -0.8);
    bay.add(lamp);
    stats.serviceStationDetails += 3;
  }

  const oil = new THREE.Mesh(new THREE.CircleGeometry(1.25, 28), oilMaterial);
  oil.position.set(0.6, 0.29, 0.85);
  oil.rotation.x = -Math.PI / 2;
  oil.scale.set(1.9, 0.65, 1);
  bay.add(oil);
  stats.serviceStationDetails += 1;

  scene.add(bay);
  addStaticCollisionBox(new THREE.Vector3(baseX + 4.2, 0.34, baseZ - 1.0), new CANNON.Vec3(3.1, 0.12, 1.6), 0, "serviceLift");

  const toolChest = new THREE.Group();
  toolChest.position.set(baseX + 11.4, 0, baseZ - 2.6);
  const chestBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 0.66), redToolMaterial);
  chestBody.position.y = 0.65;
  chestBody.castShadow = true;
  toolChest.add(chestBody);
  for (let i = 0; i < 4; i += 1) {
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.055, 0.05), metalMaterial);
    drawer.position.set(0, 0.32 + i * 0.18, -0.36);
    toolChest.add(drawer);
    stats.serviceStationDetails += 1;
  }
  scene.add(toolChest);
  stats.serviceStationDetails += 1;

  for (const [x, z] of [
    [baseX + 13.4, baseZ - 0.6],
    [baseX + 13.4, baseZ + 1.0],
  ]) {
    for (let i = 0; i < 4; i += 1) {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.13, 10, 20), tireMaterial);
      tire.position.set(x, 0.28 + i * 0.24, z);
      tire.rotation.x = Math.PI / 2;
      tire.castShadow = true;
      scene.add(tire);
      stats.serviceStationDetails += 1;
    }
  }

  const drumMaterial = new THREE.MeshStandardMaterial({ color: 0x3f6f7c, roughness: 0.5, metalness: 0.2 });
  for (const [x, z] of [
    [baseX + 10.9, baseZ + 1.1],
    [baseX + 11.8, baseZ + 1.4],
    [baseX + 12.6, baseZ + 1.0],
  ]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.92, 16), drumMaterial);
    drum.position.set(x, 0.55, z);
    drum.castShadow = true;
    scene.add(drum);
    stats.serviceStationDetails += 1;
  }

  const serviceSign = new THREE.Group();
  serviceSign.position.set(baseX + 10.7, 3.45, baseZ + 2.55);
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.74, 0.12), materials.neonCyan);
  serviceSign.add(signBack);
  const darkStrip = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.12, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x172023, roughness: 0.45 }),
  );
  darkStrip.position.y = -0.18;
  serviceSign.add(darkStrip);
  for (let i = 0; i < 6; i += 1) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.16), workLightMaterial);
    tick.position.set(-1.45 + i * 0.58, 0.08, -0.02);
    serviceSign.add(tick);
    stats.serviceStationDetails += 1;
  }
  scene.add(serviceSign);
  stats.serviceStationDetails += 2;
}

function createConstructionZone() {
  const baseX = 0;
  const baseZ = -40;
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x586063, roughness: 0.58, metalness: 0.18 });
  const barricadeMaterial = new THREE.MeshStandardMaterial({ color: 0xf08a2f, roughness: 0.48 });
  const stripeMaterial = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.34 });
  const amberMaterial = new THREE.MeshStandardMaterial({
    color: 0xffb13b,
    emissive: 0xff8a1f,
    emissiveIntensity: 0.7,
    roughness: 0.22,
  });

  for (const [x, z, rotation] of [
    [baseX - 7.4, baseZ - 1.8, 0.12],
    [baseX + 6.8, baseZ + 2.2, -0.14],
  ]) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.055, 3.8), metalMaterial);
    plate.position.set(x, 0.145, z);
    plate.rotation.y = rotation;
    plate.receiveShadow = true;
    scene.add(plate);
    addStaticCollisionBox(new THREE.Vector3(x, 0.16, z), new CANNON.Vec3(4.1, 0.04, 1.9), rotation, "roadPlate");
    stats.constructionDetails += 1;
  }

  for (const [x, z, rotation] of [
    [baseX - 8.8, baseZ - 6.0, 0.16],
    [baseX + 8.2, baseZ + 6.0, 0.16],
    [baseX - 0.4, baseZ + 5.6, -0.08],
  ]) {
    const barricade = new THREE.Group();
    barricade.position.set(x, 0, z);
    barricade.rotation.y = rotation;
    const slatTop = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 0.16), barricadeMaterial);
    slatTop.position.y = 1.32;
    slatTop.castShadow = true;
    barricade.add(slatTop);
    const slatBottom = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 0.16), stripeMaterial);
    slatBottom.position.y = 0.86;
    barricade.add(slatBottom);
    for (const side of [-1.7, 1.7]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.18), metalMaterial);
      leg.position.set(side, 0.62, 0);
      leg.castShadow = true;
      barricade.add(leg);
    }
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), amberMaterial.clone());
    light.position.set(0, 1.68, 0);
    barricade.add(light);
    animatedProps.push({ kind: "constructionLight", material: light.material, baseIntensity: 0.7, phase: range(0, Math.PI * 2) });
    scene.add(barricade);
    addStaticCollisionBox(new THREE.Vector3(x, 0.78, z), new CANNON.Vec3(2.2, 0.8, 0.35), rotation, "constructionBarricade");
    stats.constructionDetails += 6;
  }

  for (const [x, z] of [
    [baseX - 12, baseZ - 4],
    [baseX - 4.5, baseZ - 7.2],
    [baseX + 4.5, baseZ + 7.2],
    [baseX + 12, baseZ + 4],
  ]) {
    createTrafficCone(x, z);
    stats.constructionDetails += 1;
  }

  createConstructionWorker(baseX - 2.8, baseZ - 1.4, 0.48, "jackhammer");
  createConstructionWorker(baseX + 3.6, baseZ + 2.0, -2.35, "shovel");

  const notice = new THREE.Group();
  notice.position.set(baseX - 7.1, 0, baseZ + 2.8);
  notice.rotation.y = 0.25;
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.72), createRoadworkNoticeMaterial());
  signFace.position.y = 1.18;
  notice.add(signFace);
  for (const legX of [-0.56, 0.56]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.12, 0.08), metalMaterial);
    leg.position.set(legX, 0.56, 0);
    leg.rotation.z = legX < 0 ? -0.12 : 0.12;
    leg.castShadow = true;
    notice.add(leg);
  }
  scene.add(notice);
  stats.constructionDetails += 3;

  stats.landmarks += 1;
}

function createConstructionWorker(x, z, rotationY, role) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotationY;

  const vestMaterial = new THREE.MeshStandardMaterial({ color: 0xf08a2f, roughness: 0.62 });
  const stripeMaterial = new THREE.MeshStandardMaterial({ color: 0xf4f0d4, roughness: 0.36 });
  const shirtMaterial = new THREE.MeshStandardMaterial({ color: 0x27414b, roughness: 0.78 });
  const pantsMaterial = new THREE.MeshStandardMaterial({ color: 0x20272b, roughness: 0.82 });
  const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xb57954, roughness: 0.68 });
  const hardhatMaterial = new THREE.MeshStandardMaterial({ color: 0xf2c33f, roughness: 0.44 });
  const toolMaterial = new THREE.MeshStandardMaterial({ color: 0x353d40, roughness: 0.52, metalness: 0.18 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.92, 10), shirtMaterial);
  torso.position.y = 0.74;
  torso.castShadow = true;
  group.add(torso);

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.64, 0.055), vestMaterial);
  vest.position.set(0, 0.78, -0.27);
  group.add(vest);
  for (const stripeX of [-0.16, 0.16]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.68, 0.065), stripeMaterial);
    stripe.position.set(stripeX, 0.8, -0.305);
    group.add(stripe);
  }

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 8), skinMaterial);
  head.position.y = 1.34;
  head.castShadow = true;
  group.add(head);
  const hardhat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.12, 14), hardhatMaterial);
  hardhat.position.y = 1.52;
  hardhat.castShadow = true;
  group.add(hardhat);
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.12), hardhatMaterial);
  brim.position.set(0, 1.49, -0.16);
  group.add(brim);

  const limbs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.14), pantsMaterial);
    leg.position.set(side * 0.09, 0.25, 0.02);
    leg.castShadow = true;
    group.add(leg);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.12), shirtMaterial);
    arm.position.set(side * 0.35, 0.78, -0.12);
    arm.rotation.z = side * 0.26;
    arm.rotation.x = role === "jackhammer" ? -0.32 : -0.58;
    arm.castShadow = true;
    group.add(arm);
    limbs.push(arm);
  }

  const tool = new THREE.Group();
  tool.position.set(0, 0.48, -0.42);
  if (role === "jackhammer") {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.18), toolMaterial);
    body.position.y = 0.08;
    body.castShadow = true;
    tool.add(body);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.08), toolMaterial);
    handle.position.y = 0.34;
    tool.add(handle);
    const bit = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.56, 8), toolMaterial);
    bit.position.y = -0.55;
    bit.castShadow = true;
    tool.add(bit);
  } else {
    tool.rotation.z = -0.55;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.34, 0.055), toolMaterial);
    handle.castShadow = true;
    tool.add(handle);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.045), toolMaterial);
    blade.position.y = -0.76;
    blade.castShadow = true;
    tool.add(blade);
  }
  group.add(tool);

  const dustCount = role === "jackhammer" ? 5 : 3;
  const workerDust = [];
  for (let i = 0; i < dustCount; i += 1) {
    const dust = new THREE.Mesh(
      new THREE.CircleGeometry(0.36 + i * 0.05, 20),
      new THREE.MeshBasicMaterial({
        color: 0xb9ad92,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    dust.position.set(x + range(-0.35, 0.35), 0.17 + i * 0.002, z + range(-0.35, 0.35));
    dust.rotation.x = -Math.PI / 2;
    dust.visible = true;
    scene.add(dust);
    workerDust.push(dust);
    animatedProps.push({
      kind: "constructionDust",
      group: dust,
      material: dust.material,
      baseScale: dust.scale.x,
      baseOpacity: dust.material.opacity,
      phase: range(0, Math.PI * 2),
    });
  }

  scene.add(group);
  group.userData.role = role;
  group.userData.dustPuffs = workerDust;
  constructionCrew.push(group);
  animatedProps.push({
    kind: "constructionWorker",
    group,
    tool,
    limbs,
    role,
    baseToolY: tool.position.y,
    baseToolRotZ: tool.rotation.z,
    phase: range(0, Math.PI * 2),
  });
  stats.constructionWorkerDetails += role === "jackhammer" ? 20 : 17;
  stats.constructionDetails += role === "jackhammer" ? 20 : 17;
}

function createCloudCluster() {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: 0xf6f4e6,
    roughness: 0.94,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  });
  for (let i = 0; i < 5; i += 1) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(range(2.5, 5.5), 12, 8), material);
    puff.position.set(range(-6, 6), range(-1, 1.6), range(-2.4, 2.4));
    puff.scale.y = range(0.32, 0.58);
    group.add(puff);
  }
  return group;
}

function createCrosswalkStencilMaterial(label, subLabel = "") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(238, 235, 218, 0.92)";
  ctx.font = "bold 68px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, canvas.width / 2, 86);
  if (subLabel) {
    ctx.font = "bold 42px monospace";
    ctx.fillStyle = "rgba(255, 220, 108, 0.9)";
    ctx.fillText(subLabel, canvas.width / 2, 140);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function createCrosswalkBehaviorScene() {
  const paintMaterial = new THREE.MeshBasicMaterial({
    color: 0xf2ecd8,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const yellowMaterial = new THREE.MeshStandardMaterial({
    color: 0xe9c85d,
    emissive: 0x5a4210,
    emissiveIntensity: 0.18,
    roughness: 0.48,
  });
  const metalMaterial = new THREE.MeshStandardMaterial({ color: 0x343d3f, roughness: 0.52, metalness: 0.18 });
  const buttonMaterial = new THREE.MeshStandardMaterial({
    color: 0x161d1f,
    emissive: 0x23383b,
    emissiveIntensity: 0.24,
    roughness: 0.36,
  });

  for (const side of [-1, 1]) {
    const waitStencil = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.05), createCrosswalkStencilMaterial("WAIT", "HERE"));
    waitStencil.position.set(3.15, 0.17, side * 9.1);
    waitStencil.rotation.x = -Math.PI / 2;
    waitStencil.rotation.z = side > 0 ? Math.PI : 0;
    scene.add(waitStencil);
    stats.crosswalkBehaviorDetails += 2;

    for (let i = 0; i < 4; i += 1) {
      const footprint = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18), paintMaterial.clone());
      footprint.position.set(-2.75 + i * 1.82, 0.171, side * 8.75);
      footprint.rotation.x = -Math.PI / 2;
      scene.add(footprint);
      stats.crosswalkBehaviorDetails += 1;
    }

    const pushPole = new THREE.Group();
    pushPole.position.set(7.5, 0, side * 7.45);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.85, 8), metalMaterial);
    pole.position.y = 0.92;
    pole.castShadow = true;
    pushPole.add(pole);

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.16), buttonMaterial);
    box.position.set(0, 1.28, 0);
    pushPole.add(box);

    const button = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.035, 14), yellowMaterial);
    button.position.set(0, 1.27, -0.095);
    button.rotation.x = Math.PI / 2;
    pushPole.add(button);

    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.26), createCrosswalkStencilMaterial("PUSH"));
    label.position.set(0, 1.58, -0.095);
    pushPole.add(label);

    scene.add(pushPole);
    stats.crosswalkBehaviorDetails += 5;
  }

  for (let i = 0; i < 8; i += 1) {
    const side = i < 4 ? -1 : 1;
    const laneX = -2.8 + (i % 4) * 1.86;
    const start = new THREE.Vector3(laneX, 0.46, side * 8.65);
    const end = new THREE.Vector3(laneX + range(-0.12, 0.12), 0.46, -side * 8.65);
    const ped = createPedestrian(start.x + range(-0.08, 0.08), start.z + side * range(0.1, 0.45));
    ped.walkMode = "crosswalk";
    ped.baseWalkMode = "crosswalk";
    ped.direction.set(0, 0, -side);
    ped.nextTurn = 10;
    ped.crosswalk = {
      start,
      end,
      laneX,
      side,
      status: "waiting",
      walkSignalOpen: false,
    };
    crosswalkPedestrians.push(ped);
    pedestrians.push(ped);
    stats.crosswalkBehaviorDetails += 2;
  }
}

function placePedestrians() {
  for (let i = 0; i < 44; i += 1) {
    const road = Math.floor(range(-2, 3)) * 40;
    const along = range(-94, 94);
    const side = rng() > 0.5 ? 7 : -7;
    const vertical = rng() > 0.5;
    const x = vertical ? road + side : along;
    const z = vertical ? along : road + side;
    pedestrians.push(createPedestrian(x, z));
  }
  createCrosswalkBehaviorScene();
}

function placeTrafficVehicles() {
  const roadPositions = [-80, -40, 0, 40, 80];
  const colors = [0xf0c84b, 0x3aa2c8, 0xd5d2c8, 0x4f9d62, 0xc24848, 0x2f3438];
  for (let i = 0; i < 22; i += 1) {
    const road = roadPositions[Math.floor(range(0, roadPositions.length))];
    const vertical = rng() > 0.5;
    const lane = rng() > 0.5 ? 2.45 : -2.45;
    const x = vertical ? road + lane : range(-104, 104);
    const z = vertical ? range(-104, 104) : road + lane;
    const heading = vertical ? (lane > 0 ? 0 : Math.PI) : lane > 0 ? Math.PI / 2 : -Math.PI / 2;
    createTrafficVehicle({
      x,
      z,
      heading,
      speed: range(5, 11),
      color: colors[Math.floor(range(0, colors.length))],
      kind:
        i === 11
          ? "bus"
          : i === 4 || i === 13
            ? "motorcycle"
            : i === 16
              ? "ambulance"
              : i === 18
                ? "firetruck"
                : i % 7 === 0
                  ? "taxi"
                  : i % 5 === 0
                    ? "van"
                    : "car",
    });
  }
  stats.traffic = trafficVehicles.length;
}

function createTrafficVehicle({ x, z, heading, speed, color, kind = "car" }) {
  const isBus = kind === "bus";
  const isMotorcycle = kind === "motorcycle";
  const isAmbulance = kind === "ambulance";
  const isFireTruck = kind === "firetruck";
  const body = new CANNON.Body({
    mass: isBus ? 2400 : isFireTruck ? 2200 : isAmbulance ? 1350 : isMotorcycle ? 420 : 900,
    material: vehicleMaterial,
    linearDamping: isBus || isFireTruck ? 0.28 : isMotorcycle ? 0.18 : 0.2,
    angularDamping: 0.86,
  });
  body.addShape(
    isBus
      ? new CANNON.Box(new CANNON.Vec3(1.48, 0.62, 3.45))
      : isFireTruck
        ? new CANNON.Box(new CANNON.Vec3(1.42, 0.58, 3.05))
        : isAmbulance
          ? new CANNON.Box(new CANNON.Vec3(1.28, 0.52, 2.42))
          : isMotorcycle
            ? new CANNON.Box(new CANNON.Vec3(0.42, 0.42, 1.32))
            : new CANNON.Box(new CANNON.Vec3(1.18, 0.42, 2.0)),
  );
  body.position.set(x, isBus ? 0.82 : isFireTruck ? 0.8 : isAmbulance ? 0.74 : isMotorcycle ? 0.66 : 0.68, z);
  body.quaternion.setFromEuler(0, heading, 0);
  body.userData = { type: "trafficVehicle" };
  world.addBody(body);

  const group =
    kind === "bus"
      ? createBusVisual()
      : kind === "firetruck"
        ? createFireTruckVisual()
        : kind === "ambulance"
          ? createAmbulanceVisual()
          : kind === "motorcycle"
            ? createMotorcycleVisual(color)
          : kind === "taxi"
            ? createTaxiVisual()
            : kind === "van"
              ? createVanVisual(color)
              : createCarVisual(color);
  group.scale.setScalar(isBus || isAmbulance || isFireTruck || isMotorcycle ? 1 : range(0.86, 1.08));
  scene.add(group);

  const unit = {
    body,
    group,
    kind,
    heading,
    speed,
    pause: range(0, 2),
    signalSide: null,
    signalTimer: 0,
  };
  trafficVehicles.push(unit);
  dynamicVisuals.push(unit);
  return unit;
}

function buildRaceMarker() {
  race.ring = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.22, 10, 42), materials.checkpoint);
  race.ring.rotation.x = Math.PI / 2;
  race.ring.visible = false;
  scene.add(race.ring);

  race.arrow = new THREE.Mesh(new THREE.ConeGeometry(2.1, 5.2, 4), materials.checkpoint);
  race.arrow.rotation.x = Math.PI;
  race.arrow.visible = false;
  scene.add(race.arrow);

  race.beam = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.2, 28, 32, 1, true),
    materials.checkpointBeam,
  );
  race.beam.visible = false;
  scene.add(race.beam);
  race.prop = createRaceObjectiveProp();
}

function buildDeliveryMarker() {
  raceMarkerFactory(delivery, materials.nitroPickup, materials.checkpointBeam);
  delivery.prop = createDeliveryObjectiveProp();
}

function buildStoryMarker() {
  raceMarkerFactory(storyMission, materials.checkpoint, materials.checkpointBeam);
  storyMission.beam.material.color.setHex(0xff6f42);
  storyMission.beam.material.opacity = 0.18;
  storyMission.prop = createStoryObjectiveProp();
}

function createRaceObjectiveProp() {
  const group = new THREE.Group();
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x20272a, roughness: 0.55, metalness: 0.18 });
  const flagMaterial = new THREE.MeshStandardMaterial({ color: 0xf1efe0, roughness: 0.48, side: THREE.DoubleSide });
  const darkFlagMaterial = new THREE.MeshStandardMaterial({ color: 0x111518, roughness: 0.52, side: THREE.DoubleSide });
  const bannerMaterial = new THREE.MeshStandardMaterial({ color: 0xf3efe0, roughness: 0.46, side: THREE.DoubleSide });
  for (const x of [-2.3, 2.3]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.2, 8), poleMaterial);
    pole.position.set(x, 1.1, 0);
    pole.castShadow = true;
    group.add(pole);
    for (let i = 0; i < 3; i += 1) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.035), i % 2 ? darkFlagMaterial : flagMaterial);
      panel.position.set(x + 0.24, 1.85 - i * 0.28, 0);
      group.add(panel);
      stats.missionMarkerDetails += 1;
    }
    stats.missionMarkerDetails += 1;
  }
  const tire = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.12, 8, 18), poleMaterial);
  tire.position.set(0, 0.24, -1.25);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  group.add(tire);
  stats.missionMarkerDetails += 1;

  for (const x of [-3.25, 3.25]) {
    const gantryPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.25, 0.12), poleMaterial);
    gantryPost.position.set(x, 1.62, 0.12);
    gantryPost.castShadow = true;
    group.add(gantryPost);
    stats.raceCourseDetails += 1;
  }

  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.16, 0.16), poleMaterial);
  crossbar.position.set(0, 3.18, 0.12);
  crossbar.castShadow = true;
  group.add(crossbar);

  const banner = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.58, 0.055), bannerMaterial);
  banner.position.set(0, 2.86, -0.02);
  group.add(banner);

  for (let i = 0; i < 10; i += 1) {
    const square = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.065),
      i % 2 === 0 ? darkFlagMaterial : flagMaterial,
    );
    square.position.set(-1.62 + i * 0.36, 2.86, -0.075);
    group.add(square);
    stats.raceCourseDetails += 1;
  }

  const timingBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.9), createRaceTimingBoardMaterial());
  timingBoard.position.set(0, 2.08, -0.12);
  group.add(timingBoard);

  for (const x of [-3.85, 3.85]) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 0.72, 12),
      new THREE.MeshStandardMaterial({ color: 0xf07828, roughness: 0.5 }),
    );
    cone.position.set(x, 0.42, -0.85);
    cone.castShadow = true;
    group.add(cone);
    stats.raceCourseDetails += 1;
  }

  stats.missionMarkerDetails += 6;
  stats.raceCourseDetails += 4;
  group.visible = false;
  scene.add(group);
  return group;
}

function createDeliveryObjectiveProp() {
  const group = new THREE.Group();
  const crateMaterial = new THREE.MeshStandardMaterial({ color: 0xb88138, roughness: 0.74 });
  const strapMaterial = new THREE.MeshStandardMaterial({ color: 0x2f2720, roughness: 0.6 });
  const scannerMaterial = new THREE.MeshStandardMaterial({
    color: palette.nitro,
    emissive: palette.nitro,
    emissiveIntensity: 0.9,
    roughness: 0.24,
  });
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.78, 1.15), crateMaterial);
  crate.position.y = 0.48;
  crate.castShadow = true;
  group.add(crate);
  for (const x of [-0.42, 0.42]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.82, 1.22), strapMaterial);
    strap.position.set(x, 0.5, 0);
    group.add(strap);
    stats.missionMarkerDetails += 1;
  }
  const scanner = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 28), scannerMaterial);
  scanner.position.y = 0.08;
  group.add(scanner);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.35, 8), scannerMaterial);
  mast.position.set(0.92, 0.78, -0.2);
  group.add(mast);
  stats.missionMarkerDetails += 3;
  group.visible = false;
  scene.add(group);
  return group;
}

function createStoryObjectiveProp() {
  const group = new THREE.Group();
  const contactMaterial = new THREE.MeshStandardMaterial({ color: 0x2d3e48, roughness: 0.68 });
  const caseMaterial = new THREE.MeshStandardMaterial({ color: 0x252016, roughness: 0.54, metalness: 0.12 });
  const glowMaterial = new THREE.MeshStandardMaterial({
    color: 0xff7a36,
    emissive: 0xff5a18,
    emissiveIntensity: 0.9,
    roughness: 0.28,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.05, 10), contactMaterial);
  body.position.set(-0.5, 0.65, 0);
  body.castShadow = true;
  group.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshStandardMaterial({ color: 0xbd8b66, roughness: 0.7 }));
  head.position.set(-0.5, 1.3, 0);
  group.add(head);
  const briefcase = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.42, 0.24), caseMaterial);
  briefcase.position.set(0.5, 0.32, 0);
  briefcase.castShadow = true;
  group.add(briefcase);
  const glow = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.045, 8, 32), glowMaterial);
  glow.position.y = 0.13;
  glow.rotation.x = Math.PI / 2;
  group.add(glow);
  stats.missionMarkerDetails += 4;
  group.visible = false;
  scene.add(group);
  return group;
}

function buildRouteGuide() {
  routeGuide.geometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0.22, 0),
    new THREE.Vector3(0, 0.22, 1),
  ]);
  routeGuide.line = new THREE.Line(routeGuide.geometry, materials.routeLine);
  routeGuide.line.visible = false;
  scene.add(routeGuide.line);

  const chevronMaterial = new THREE.MeshBasicMaterial({
    color: 0x7ff0ff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  for (let i = 0; i < 12; i += 1) {
    const chevron = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.3, 3), chevronMaterial.clone());
    chevron.rotation.x = Math.PI / 2;
    chevron.visible = false;
    routeGuide.chevrons.push(chevron);
    scene.add(chevron);
  }
}

function buildRainSystem() {
  const rainMaterial = new THREE.LineBasicMaterial({
    color: 0xbfd7df,
    transparent: true,
    opacity: 0.52,
  });
  for (let i = 0; i < 120; i += 1) {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.18, -2.4, 0.08),
    ]);
    const drop = new THREE.Line(geometry, rainMaterial.clone());
    drop.position.set(range(-55, 55), range(8, 34), range(-55, 55));
    drop.visible = false;
    rainSystem.drops.push({
      line: drop,
      speed: range(18, 32),
    });
    rainSystem.group.add(drop);
  }
  const splashMaterial = new THREE.MeshBasicMaterial({
    color: 0xc9e4ec,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  for (let i = 0; i < 54; i += 1) {
    const splash = new THREE.Mesh(new THREE.TorusGeometry(range(0.18, 0.46), 0.012, 5, 18), splashMaterial.clone());
    splash.position.set(range(-48, 48), 0.17, range(-48, 48));
    splash.rotation.x = Math.PI / 2;
    splash.visible = false;
    splash.userData.phase = range(0, Math.PI * 2);
    splash.userData.baseScale = range(0.7, 1.5);
    rainSystem.splashes.push(splash);
    rainSystem.group.add(splash);
  }
  stats.rainSplashDetails = rainSystem.splashes.length;
  scene.add(rainSystem.group);
}

function raceMarkerFactory(target, ringMaterial, beamMaterial) {
  target.ring = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.2, 10, 42), ringMaterial);
  target.ring.rotation.x = Math.PI / 2;
  target.ring.visible = false;
  scene.add(target.ring);

  target.arrow = new THREE.Mesh(new THREE.OctahedronGeometry(1.8), ringMaterial);
  target.arrow.visible = false;
  scene.add(target.arrow);

  target.beam = new THREE.Mesh(
    new THREE.CylinderGeometry(4.4, 4.4, 22, 28, 1, true),
    beamMaterial.clone(),
  );
  target.beam.material.color.setHex(palette.nitro);
  target.beam.material.opacity = 0.13;
  target.beam.visible = false;
  scene.add(target.beam);
}

function createCar() {
  const body = new CANNON.Body({
    mass: 1100,
    material: vehicleMaterial,
    linearDamping: 0.22,
    angularDamping: 0.86,
  });
  body.addShape(new CANNON.Box(new CANNON.Vec3(1.25, 0.45, 2.15)));
  body.position.set(0, 0.72, 0);
  body.userData = { type: "playerVehicle" };
  world.addBody(body);

  const group = createCarVisual(palette.car);
  dynamicVisuals.push({ body, group });
  return { body, group };
}

function createPlayerPed() {
  const body = new CANNON.Body({
    mass: 70,
    material: groundMaterial,
    linearDamping: 0.58,
    angularDamping: 0.9,
  });
  body.addShape(new CANNON.Sphere(0.38));
  body.position.set(0, 0.58, -2.8);
  body.userData = { type: "playerPed" };
  world.addBody(body);

  const group = new THREE.Group();
  const jacket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.3, 0.36, 1.02, 12),
    new THREE.MeshStandardMaterial({ color: 0x245c68, roughness: 0.7 }),
  );
  jacket.position.y = 0.68;
  jacket.castShadow = true;
  jacket.receiveShadow = true;
  group.add(jacket);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0xc9956b, roughness: 0.68 }),
  );
  head.position.y = 1.3;
  head.castShadow = true;
  group.add(head);

  const legs = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.55, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x202527, roughness: 0.78 }),
  );
  legs.position.y = 0.2;
  legs.castShadow = true;
  group.add(legs);

  const armMaterial = new THREE.MeshStandardMaterial({ color: 0x245c68, roughness: 0.74 });
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.62, 0.16), armMaterial);
  rightArm.position.set(0.38, 0.82, 0.24);
  rightArm.rotation.x = -0.42;
  rightArm.castShadow = true;
  group.add(rightArm);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.14), armMaterial);
  leftArm.position.set(-0.32, 0.82, 0.08);
  leftArm.rotation.x = -0.18;
  leftArm.castShadow = true;
  group.add(leftArm);

  const pistol = createPistolVisual();
  pistol.position.set(0.43, 0.82, 0.52);
  pistol.rotation.x = -0.05;
  pistol.scale.setScalar(1.25);
  group.add(pistol);
  group.userData.weapon = pistol;
  stats.weaponModels += 1;

  dynamicVisuals.push({ body, group });
  return { body, group };
}

function createPistolVisual() {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({
    color: 0x4d565a,
    emissive: 0x090b0c,
    roughness: 0.38,
    metalness: 0.45,
  });
  const gripMaterial = new THREE.MeshStandardMaterial({
    color: 0x232829,
    roughness: 0.72,
    metalness: 0.12,
  });

  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.48), metal);
  slide.position.set(0, 0.08, 0.12);
  slide.castShadow = true;
  group.add(slide);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 10), metal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.1, 0.42);
  barrel.castShadow = true;
  group.add(barrel);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.14), gripMaterial);
  grip.position.set(0, -0.1, -0.04);
  grip.rotation.x = -0.25;
  grip.castShadow = true;
  group.add(grip);

  return group;
}

function nextLicensePlateText() {
  const id = licensePlateCounter;
  licensePlateCounter += 1;
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const a = letters[id % letters.length];
  const b = letters[Math.floor(id / letters.length) % letters.length];
  return `OC-${a}${b}${String(100 + (id * 37) % 900).padStart(3, "0")}`;
}

function createLicensePlateMaterial(text) {
  const plateCanvas = document.createElement("canvas");
  plateCanvas.width = 256;
  plateCanvas.height = 72;
  const ctx = plateCanvas.getContext("2d");
  ctx.fillStyle = "#e9e1c7";
  ctx.fillRect(0, 0, plateCanvas.width, plateCanvas.height);
  ctx.strokeStyle = "#2b3234";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, plateCanvas.width - 10, plateCanvas.height - 10);
  ctx.fillStyle = "#273034";
  ctx.font = "bold 34px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, plateCanvas.width / 2, plateCanvas.height / 2 + 1);
  ctx.fillStyle = "#5b6f76";
  ctx.font = "bold 12px monospace";
  ctx.fillText("OPEN CITY", plateCanvas.width / 2, 14);
  const texture = new THREE.CanvasTexture(plateCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture });
}

function createPoliceLiveryMaterial(label, subLabel = "") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f2f1e8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#11181b";
  ctx.lineWidth = 8;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#11181b";
  ctx.font = "bold 40px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, 43);
  if (subLabel) {
    ctx.font = "bold 15px monospace";
    ctx.fillText(subLabel, canvas.width / 2, 72);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createFuelPriceMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#11191b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#1bc6d4";
  ctx.fillRect(0, 0, canvas.width, 56);
  ctx.fillStyle = "#f2efd8";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OPEN FUEL", canvas.width / 2, 29);

  const rows = [
    ["REG", "3.79"],
    ["PLUS", "4.09"],
    ["DIESEL", "4.25"],
  ];
  ctx.font = "bold 34px monospace";
  ctx.textAlign = "left";
  for (let i = 0; i < rows.length; i += 1) {
    const y = 100 + i * 70;
    ctx.fillStyle = i === 1 ? "#ffcf54" : "#e8f3e9";
    ctx.fillText(rows[i][0], 42, y);
    ctx.textAlign = "right";
    ctx.fillText(`$${rows[i][1]}`, 468, y);
    ctx.textAlign = "left";
    ctx.strokeStyle = "#384245";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(34, y + 34);
    ctx.lineTo(478, y + 34);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createPumpDisplayMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#071113";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#9df6ea";
  ctx.font = "bold 28px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, 42);
  ctx.fillStyle = "#d7dfd6";
  ctx.font = "bold 13px monospace";
  ctx.fillText("PAY AT PUMP", canvas.width / 2, 74);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture });
}

function createServiceSmallSignMaterial(label, subLabel = "") {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#132023";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#9df6ea";
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
  ctx.fillStyle = "#f4f2dc";
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, subLabel ? 38 : 49);
  if (subLabel) {
    ctx.fillStyle = "#ffcf54";
    ctx.font = "bold 16px monospace";
    ctx.fillText(subLabel, canvas.width / 2, 68);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createAirPumpDisplayMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#061013";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#83f4dc";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#dff6ee";
  ctx.font = "bold 18px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("AIR", 80, 26);
  ctx.fillStyle = "#9df6ea";
  ctx.font = "bold 26px monospace";
  ctx.fillText("32 PSI", 80, 56);
  ctx.fillStyle = "#d6e1d7";
  ctx.font = "bold 10px monospace";
  ctx.fillText("FREE CHECK", 80, 78);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createVacuumSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#111819";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#1bc6d4";
  ctx.fillRect(0, 0, canvas.width, 18);
  ctx.fillStyle = "#f1ead7";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("VAC", 80, 40);
  ctx.font = "bold 11px monospace";
  ctx.fillText("$1 / 4 MIN", 80, 60);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createParkingMeterDisplayMaterial(isExpired, minutesLeft) {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#081012";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = isExpired ? "#ff5648" : "#56e68b";
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
  ctx.fillStyle = isExpired ? "#ff6658" : "#9effb5";
  ctx.font = "bold 23px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(isExpired ? "EXPIRED" : "PAID", canvas.width / 2, 34);
  ctx.fillStyle = "#dfe8dc";
  ctx.font = "bold 18px monospace";
  ctx.fillText(isExpired ? "00:00" : `${String(minutesLeft).padStart(2, "0")}:00`, canvas.width / 2, 66);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createParkingTicketMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 192;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f5e7bd";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#c1392f";
  ctx.fillRect(0, 0, canvas.width, 34);
  ctx.fillStyle = "#fff4d2";
  ctx.font = "bold 15px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CITATION", canvas.width / 2, 18);
  ctx.fillStyle = "#28241d";
  ctx.font = "bold 12px monospace";
  for (let i = 0; i < 5; i += 1) {
    ctx.fillRect(20, 58 + i * 22, 88, 4);
  }
  ctx.fillText("$75", canvas.width / 2, 170);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRegulatorySignMaterial(kind) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (kind === "oneWay") {
    ctx.fillStyle = "#101416";
    ctx.fillRect(12, 62, 232, 132);
    ctx.strokeStyle = "#f5f2e7";
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 68, 220, 120);
    ctx.fillStyle = "#f5f2e7";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText("ONE WAY", 112, 104);
    ctx.beginPath();
    ctx.moveTo(172, 148);
    ctx.lineTo(212, 128);
    ctx.lineTo(172, 108);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(66, 118, 112, 20);
  } else if (kind === "noParking") {
    ctx.fillStyle = "#f8f6ef";
    ctx.fillRect(34, 22, 188, 212);
    ctx.strokeStyle = "#252a2c";
    ctx.lineWidth = 7;
    ctx.strokeRect(40, 28, 176, 200);
    ctx.fillStyle = "#252a2c";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("NO", 128, 58);
    ctx.fillText("PARKING", 128, 204);
    ctx.strokeStyle = "#d9312b";
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(128, 126, 54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(92, 164);
    ctx.lineTo(164, 88);
    ctx.stroke();
    ctx.fillStyle = "#252a2c";
    ctx.font = "bold 70px sans-serif";
    ctx.fillText("P", 128, 132);
  } else {
    ctx.fillStyle = "#f8f6ef";
    ctx.fillRect(32, 18, 192, 220);
    ctx.strokeStyle = "#22282a";
    ctx.lineWidth = 8;
    ctx.strokeRect(38, 24, 180, 208);
    ctx.fillStyle = "#22282a";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("SPEED", 128, 63);
    ctx.fillText("LIMIT", 128, 94);
    ctx.font = "bold 80px sans-serif";
    ctx.fillText("35", 128, 157);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createGraffitiMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "rgba(22,28,30,0.45)";
  ctx.lineWidth = 5;
  for (let y = 22; y < 118; y += 24) {
    ctx.beginPath();
    ctx.moveTo(10, y + Math.sin(y) * 2);
    ctx.lineTo(246, y + Math.cos(y) * 2);
    ctx.stroke();
  }
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.font = "900 48px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.strokeStyle = "#101719";
  ctx.lineWidth = 12;
  ctx.strokeText("VIBE", 128, 63);
  ctx.fillStyle = "#38e1cf";
  ctx.fillText("VIBE", 128, 63);
  ctx.strokeStyle = "#ffcc3d";
  ctx.lineWidth = 4;
  ctx.strokeText("VIBE", 128, 63);
  ctx.fillStyle = "#ef4d6d";
  ctx.beginPath();
  ctx.arc(211, 37, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ece6cc";
  ctx.font = "bold 14px monospace";
  ctx.fillText("NO PARKING", 61, 103);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createDumpsterLabelMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#d8e5d5";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#1b2422";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.fillStyle = "#1b2422";
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CITY", 64, 24);
  ctx.font = "bold 14px monospace";
  ctx.fillText("WASTE", 64, 44);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createCafeMenuMaterial(storeIndex) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#171d1e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d8c98d";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#f1ead2";
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(storeIndex % 2 === 0 ? "CAFE" : "GRILL", 64, 28);
  ctx.font = "bold 13px monospace";
  for (const [index, label] of ["COFFEE", "TACOS", "SODA", "PIE"].entries()) {
    ctx.fillText(label, 48, 59 + index * 24);
    ctx.fillText(`$${4 + ((storeIndex + index) % 6)}`, 94, 59 + index * 24);
  }
  ctx.fillStyle = "#35d9c5";
  ctx.fillRect(20, 136, 88, 6);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createBusRouteSignMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#081012";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#1bc6d4";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.fillStyle = "#f1ead7";
  ctx.font = "bold 21px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, 32);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createBusStopSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 144;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#082126";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#1bc6d4";
  ctx.fillRect(0, 0, canvas.width, 28);
  ctx.fillRect(0, canvas.height - 28, canvas.width, 28);
  ctx.strokeStyle = "#f1ead7";
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 38, canvas.width - 36, canvas.height - 76);
  ctx.fillStyle = "#f1ead7";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 48px sans-serif";
  ctx.fillText("BUS STOP", canvas.width / 2, 70);
  ctx.font = "bold 26px monospace";
  ctx.fillStyle = "#a9f5ff";
  ctx.fillText("ROUTE 7  DOWNTOWN", canvas.width / 2, 108);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createAmbulanceLiveryMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f6f1e6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d53934";
  ctx.lineWidth = 7;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#d53934";
  ctx.fillRect(82, 20, 28, 56);
  ctx.fillRect(68, 34, 56, 28);
  ctx.fillStyle = "#182023";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 42, 49);
  ctx.font = "bold 13px monospace";
  ctx.fillText("OPEN CITY", 145, 28);
  ctx.fillText("MEDIC", 145, 66);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createFireTruckLiveryMaterial(label, subLabel = "FIRE RESCUE") {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f8f0dc";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#ba2b27";
  ctx.lineWidth = 7;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#ba2b27";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, 38);
  ctx.fillStyle = "#202729";
  ctx.font = "bold 13px monospace";
  ctx.fillText(subLabel, canvas.width / 2, 67);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createFireStationSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f7ecd6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#c9362f";
  ctx.lineWidth = 8;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#c9362f";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("FIRE STATION 6", canvas.width / 2, 38);
  ctx.fillStyle = "#202729";
  ctx.font = "bold 14px monospace";
  ctx.fillText("OPEN CITY FIRE RESCUE", canvas.width / 2, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createFireBayNumberMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#202729";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#f7ecd6";
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.fillStyle = "#f7ecd6";
  ctx.font = "bold 34px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createFireStationApronMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#f6d94a";
  ctx.lineWidth = 8;
  ctx.strokeRect(9, 9, canvas.width - 18, canvas.height - 18);
  ctx.fillStyle = "#f6d94a";
  ctx.font = "bold 35px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KEEP", canvas.width / 2, 45);
  ctx.fillText("CLEAR", canvas.width / 2, 88);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createPolicePrecinctSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 104;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f3efe1";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#1e3f68";
  ctx.lineWidth = 8;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#1e3f68";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OPEN CITY POLICE", canvas.width / 2, 40);
  ctx.fillStyle = "#202729";
  ctx.font = "bold 15px monospace";
  ctx.fillText("PRECINCT 12", canvas.width / 2, 73);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createPoliceBadgeMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#112032";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#caa34f";
  ctx.beginPath();
  ctx.moveTo(80, 18);
  ctx.lineTo(128, 48);
  ctx.lineTo(116, 122);
  ctx.lineTo(80, 146);
  ctx.lineTo(44, 122);
  ctx.lineTo(32, 48);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#112032";
  ctx.font = "bold 21px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OCPD", 80, 72);
  ctx.font = "bold 16px monospace";
  ctx.fillText("12", 80, 102);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createPoliceSmallLabelMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#111820";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#f3efe1";
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.fillStyle = "#f3efe1";
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createPoliceApronMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#f0d24a";
  ctx.lineWidth = 8;
  ctx.strokeRect(9, 9, canvas.width - 18, canvas.height - 18);
  ctx.fillStyle = "#f0d24a";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("POLICE", canvas.width / 2, 45);
  ctx.fillText("ONLY", canvas.width / 2, 88);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createCivicHallSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 104;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f4eddc";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#262b2d";
  ctx.lineWidth = 8;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#1e2628";
  ctx.font = "bold 37px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OPEN CITY HALL", canvas.width / 2, 41);
  ctx.fillStyle = "#815f2b";
  ctx.font = "bold 15px monospace";
  ctx.fillText("PERMITS  COURT  RECORDS", canvas.width / 2, 75);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createCivicDirectoryMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 180;
  canvas.height = 136;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#1d2426";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#c8ad62";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#f2ead7";
  ctx.font = "bold 21px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CITY SERVICES", 90, 28);
  ctx.font = "bold 15px monospace";
  ctx.fillText("CLERK", 90, 58);
  ctx.fillText("PERMITS", 90, 82);
  ctx.fillText("COURT 2F", 90, 106);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createCivicNoticeMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 150;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#efe6cf";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#24292b";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#24292b";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PUBLIC NOTICE", 110, 28);
  ctx.font = "bold 15px monospace";
  ctx.fillText("COUNCIL 7 PM", 110, 62);
  ctx.fillText("PARKING FINES", 110, 88);
  ctx.fillText("ROAD HEARING", 110, 114);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createCivicPlazaSealMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d6c487";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.fillStyle = "#d6c487";
  ctx.font = "bold 32px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CITY HALL", canvas.width / 2, 48);
  ctx.font = "bold 17px monospace";
  ctx.fillText("OPEN CITY", canvas.width / 2, 86);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createSuburbAddressMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 48;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#efe8d6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#222729";
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.fillStyle = "#222729";
  ctx.font = "bold 24px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createSuburbGarageMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 140;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#e5decf";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#24292b";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.strokeStyle = "#8c897e";
  ctx.lineWidth = 4;
  for (let y = 30; y <= 108; y += 24) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(144, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#24292b";
  ctx.font = "bold 14px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("GARAGE", 80, 122);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createSuburbYardSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 180;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f4f0e4";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#2b6842";
  ctx.lineWidth = 7;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
  ctx.fillStyle = "#2b6842";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OPEN HOUSE", 90, 35);
  ctx.fillStyle = "#2a2e2f";
  ctx.font = "bold 13px monospace";
  ctx.fillText("SUN 2-4", 90, 66);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createWarehouseSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 104;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f1ead4";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#242b2d";
  ctx.lineWidth = 8;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#263034";
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OPEN CITY LOGISTICS", canvas.width / 2, 40);
  ctx.fillStyle = "#9b5f2d";
  ctx.font = "bold 15px monospace";
  ctx.fillText("RECEIVING  SHIPPING  FREIGHT", canvas.width / 2, 74);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createWarehouseBayLabelMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 180;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#1a2224";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#f0d052";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#f0d052";
  ctx.font = "bold 22px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createWarehouseApronMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 440;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#f0d052";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.fillStyle = "#f0d052";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("LOADING", canvas.width / 2, 45);
  ctx.fillText("ONLY", canvas.width / 2, 88);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createFreightContainerLabelMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 180;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f1efe4";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#242a2c";
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.fillStyle = "#242a2c";
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createLifeguardSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f7f1df";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#c94138";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#c94138";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("LIFEGUARD", canvas.width / 2, 29);
  ctx.fillStyle = "#263034";
  ctx.font = "bold 13px monospace";
  ctx.fillText("TOWER 4", canvas.width / 2, 54);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createBeachKioskSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 260;
  canvas.height = 86;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#fff0c4";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#2f6f8e";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#2f6f8e";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BEACH STOP", canvas.width / 2, 32);
  ctx.fillStyle = "#3a2e20";
  ctx.font = "bold 13px monospace";
  ctx.fillText("DRINKS  TOWELS  ICE", canvas.width / 2, 62);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createBeachRulesMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 190;
  canvas.height = 130;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f5edda";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#263034";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#c94138";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("BEACH RULES", 95, 26);
  ctx.fillStyle = "#263034";
  ctx.font = "bold 14px monospace";
  ctx.fillText("SWIM AREA", 95, 58);
  ctx.fillText("NO GLASS", 95, 82);
  ctx.fillText("FLAGS MATTER", 95, 106);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRailCrossingSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 110;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#f3efe2";
  ctx.strokeStyle = "#1f2526";
  ctx.lineWidth = 5;
  ctx.save();
  ctx.translate(110, 55);
  ctx.rotate(-0.55);
  ctx.fillRect(-92, -13, 184, 26);
  ctx.strokeRect(-92, -13, 184, 26);
  ctx.rotate(1.1);
  ctx.fillRect(-92, -13, 184, 26);
  ctx.strokeRect(-92, -13, 184, 26);
  ctx.restore();
  ctx.fillStyle = "#1f2526";
  ctx.font = "bold 17px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RAIL", 80, 43);
  ctx.fillText("XING", 139, 67);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createRoadworkNoticeMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f08a2f";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#1e2527";
  ctx.lineWidth = 8;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#1e2527";
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ROAD CREW", canvas.width / 2, 38);
  ctx.font = "bold 18px monospace";
  ctx.fillText("LANE CLOSED", canvas.width / 2, 72);
  ctx.fillText("USE CAUTION", canvas.width / 2, 95);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRailCarLabelMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 92;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f0ead7";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#23292b";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#23292b";
  ctx.font = "bold 26px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, 38);
  ctx.font = "bold 13px monospace";
  ctx.fillText("OPEN CITY FREIGHT", canvas.width / 2, 66);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRailSpeedSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 88;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f4f0e4";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#22282a";
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.fillStyle = "#22282a";
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RAIL", 64, 23);
  ctx.font = "bold 27px monospace";
  ctx.fillText("10", 64, 52);
  ctx.font = "bold 12px monospace";
  ctx.fillText("MPH", 64, 73);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRailWarningPanelMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 88;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#252b2d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d9c45b";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#f4edd2";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TRAIN", canvas.width / 2, 28);
  ctx.fillText("COMING", canvas.width / 2, 57);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createBankSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 104;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#192529";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#244336";
  ctx.fillRect(0, 0, canvas.width, 28);
  ctx.strokeStyle = "#d5bd69";
  ctx.lineWidth = 7;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#f1e8c7";
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OPEN CITY BANK", canvas.width / 2, 45);
  ctx.fillStyle = "#d5bd69";
  ctx.font = "bold 16px monospace";
  ctx.fillText("ATM  CASH  SAFE DEPOSIT", canvas.width / 2, 76);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createBankVaultSealMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 360;
  canvas.height = 104;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d2bd6f";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.fillStyle = "#d2bd6f";
  ctx.font = "bold 31px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SECURE CASH", canvas.width / 2, 42);
  ctx.font = "bold 16px monospace";
  ctx.fillText("ATM LANE", canvas.width / 2, 74);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createBankSmallLabelMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 180;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#172123";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d2bd6f";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#f0e8ca";
  ctx.font = "bold 21px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createBankHoursMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#e9e0c6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#243033";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#243033";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("LOBBY HOURS", 80, 24);
  ctx.font = "bold 14px monospace";
  ctx.fillText("MON-FRI 9-5", 80, 53);
  ctx.fillText("SAT 10-2", 80, 76);
  ctx.fillText("ATM 24H", 80, 96);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createBankAtmScreenMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 120;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#06100d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#46d58f";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#67f0a9";
  ctx.font = "bold 23px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, 31);
  ctx.font = "bold 17px monospace";
  ctx.fillText("READY", canvas.width / 2, 64);
  ctx.fillText("$  CASH", canvas.width / 2, 91);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createBankApronMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d8c76f";
  ctx.lineWidth = 9;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
  ctx.fillStyle = "#d8c76f";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CUSTOMER", canvas.width / 2, 46);
  ctx.fillText("PARKING", canvas.width / 2, 88);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createArmoredTruckLabelMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 92;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#20282a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d7c273";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#f0e6c5";
  ctx.font = "bold 27px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CASH", canvas.width / 2, 34);
  ctx.font = "bold 18px monospace";
  ctx.fillText("TRANSIT", canvas.width / 2, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createMotelSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 104;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#1b2528";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#8e2e55";
  ctx.fillRect(0, 0, canvas.width, 26);
  ctx.strokeStyle = "#f3d073";
  ctx.lineWidth = 7;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#f5ecd0";
  ctx.font = "bold 32px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SUNSET MOTOR INN", canvas.width / 2, 43);
  ctx.fillStyle = "#f3d073";
  ctx.font = "bold 15px monospace";
  ctx.fillText("POOL  CABLE  WEEKLY", canvas.width / 2, 75);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createMotelRoomNumberMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 48;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#e8d6a8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#263033";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.fillStyle = "#263033";
  ctx.font = "bold 22px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createMotelSmallLabelMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#202a2c";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#e8cf78";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#f5ecd0";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createMotelVacancyMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#171f22";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#ff58a4";
  ctx.lineWidth = 6;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#ffe3a0";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SUNSET", canvas.width / 2, 31);
  ctx.fillStyle = "#ff76b8";
  ctx.font = "bold 28px monospace";
  ctx.fillText("VACANCY", canvas.width / 2, 70);
  ctx.fillStyle = "#f5ecd0";
  ctx.font = "bold 13px monospace";
  ctx.fillText("NO DEPOSIT", canvas.width / 2, 94);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createMotelPoolRulesMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#e8e2d0";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#253033";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#253033";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("POOL RULES", 80, 26);
  ctx.font = "bold 13px monospace";
  ctx.fillText("10 AM - 10 PM", 80, 56);
  ctx.fillText("NO GLASS", 80, 81);
  ctx.fillText("TOWELS OFFICE", 80, 106);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createMotelParkingMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#e5d27a";
  ctx.lineWidth = 9;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
  ctx.fillStyle = "#e5d27a";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("GUEST", canvas.width / 2, 46);
  ctx.fillText("PARKING", canvas.width / 2, 88);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createParkSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 120;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#213226";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d8c56f";
  ctx.lineWidth = 7;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#f3ecd0";
  ctx.font = "bold 25px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("HARBOR VIEW", canvas.width / 2, 36);
  ctx.fillText("PARK", canvas.width / 2, 64);
  ctx.fillStyle = "#d8c56f";
  ctx.font = "bold 14px monospace";
  ctx.fillText("COURTS  TRAIL  PICNIC", canvas.width / 2, 94);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createParkRulesMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#efe8d2";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#263033";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#263033";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PARK RULES", 80, 27);
  ctx.font = "bold 13px monospace";
  ctx.fillText("6 AM - 10 PM", 80, 56);
  ctx.fillText("NO VEHICLES", 80, 82);
  ctx.fillText("KEEP PATH CLEAR", 80, 106);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createParkTrailMapMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 180;
  canvas.height = 136;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#ebe3ca";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#273234";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#273234";
  ctx.font = "bold 19px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TRAIL MAP", 90, 24);
  ctx.strokeStyle = "#2f7a4e";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(30, 96);
  ctx.bezierCurveTo(58, 52, 118, 96, 150, 42);
  ctx.stroke();
  ctx.fillStyle = "#c94a3e";
  for (const [dotX, dotY] of [
    [38, 89],
    [88, 75],
    [142, 48],
  ]) {
    ctx.beginPath();
    ctx.arc(dotX, dotY, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createDrainWarningMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 180;
  canvas.height = 120;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#d9bb45";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#202628";
  ctx.lineWidth = 7;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#202628";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("WARNING", 90, 30);
  ctx.font = "bold 17px monospace";
  ctx.fillText("STORM DRAIN", 90, 64);
  ctx.fillText("KEEP OUT", 90, 92);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createDrainSmallSignMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#efe7cf";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#273234";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#273234";
  ctx.font = "bold 19px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createDrainOutfallMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 104;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#1f292b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d6bb55";
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
  ctx.fillStyle = "#f0e7c8";
  ctx.font = "bold 25px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OC STORMWATER", canvas.width / 2, 38);
  ctx.fillStyle = "#d6bb55";
  ctx.font = "bold 15px monospace";
  ctx.fillText("OUTFALL 12B", canvas.width / 2, 72);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createDrainTruckLabelMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#242b2d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d8c05d";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#f2ebd0";
  ctx.font = "bold 21px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("DRAIN CREW", canvas.width / 2, 30);
  ctx.font = "bold 13px monospace";
  ctx.fillText("PUBLIC WORKS", canvas.width / 2, 56);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createImpoundSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#20282a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d8bf58";
  ctx.lineWidth = 7;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#f2ebd0";
  ctx.font = "bold 32px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CITY IMPOUND", canvas.width / 2, 38);
  ctx.fillStyle = "#d8bf58";
  ctx.font = "bold 15px monospace";
  ctx.fillText("TOWS  RELEASES  AUCTIONS", canvas.width / 2, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createImpoundFeeMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#efe7cf";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#273234";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#273234";
  ctx.font = "bold 19px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RELEASE", 80, 24);
  ctx.font = "bold 14px monospace";
  ctx.fillText("ID REQUIRED", 80, 52);
  ctx.fillText("$175 TOW", 80, 76);
  ctx.fillText("$45 DAY", 80, 96);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createImpoundGateMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 180;
  canvas.height = 120;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#d9bb45";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#202628";
  ctx.lineWidth = 7;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#202628";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("AUTHORIZED", 90, 32);
  ctx.fillText("ONLY", 90, 62);
  ctx.font = "bold 14px monospace";
  ctx.fillText("24H TOW YARD", 90, 94);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createTowTruckLabelMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#242b2d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#f0db7d";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#f2ebd0";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OPEN TOW", canvas.width / 2, 30);
  ctx.font = "bold 13px monospace";
  ctx.fillText("UNIT 14", canvas.width / 2, 56);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createImpoundTicketMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f2e7ba";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#273234";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.fillStyle = "#273234";
  ctx.font = "bold 19px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createImpoundPlateMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 48;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#e8e4d2";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#263033";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  ctx.fillStyle = "#263033";
  ctx.font = "bold 18px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createImpoundLotMarkingMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d8c05d";
  ctx.lineWidth = 9;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
  ctx.fillStyle = "#d8c05d";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("HOLD", canvas.width / 2, 46);
  ctx.fillText("LANE", canvas.width / 2, 88);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createRangeSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 440;
  canvas.height = 104;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#1b2426";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#5a3424";
  ctx.fillRect(0, 0, canvas.width, 26);
  ctx.strokeStyle = "#e2c05d";
  ctx.lineWidth = 7;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#f3ecd0";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("OPEN CITY SPORTING RANGE", canvas.width / 2, 43);
  ctx.fillStyle = "#e2c05d";
  ctx.font = "bold 15px monospace";
  ctx.fillText("RENTALS  LANES  SAFETY GEAR", canvas.width / 2, 76);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRangeSmallLabelMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 180;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#20282a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#e2c05d";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#f3ecd0";
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRangeRulesMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 190;
  canvas.height = 136;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#efe7cf";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#273234";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#273234";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RANGE RULES", 95, 26);
  ctx.font = "bold 13px monospace";
  ctx.fillText("EYE + EAR PRO", 95, 55);
  ctx.fillText("LANE MUZZLE DOWN", 95, 80);
  ctx.fillText("STAFF CHECK-IN", 95, 105);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRangeLaneHeaderMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#20282a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#e2c05d";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#f3ecd0";
  ctx.font = "bold 24px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("INDOOR RANGE LANES", canvas.width / 2, 31);
  ctx.font = "bold 13px monospace";
  ctx.fillText("CONTROLLED TEST TARGETS", canvas.width / 2, 58);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRangeTargetMaterial(laneNumber) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 180;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e9e0c5";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#22282a";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#273234";
  ctx.font = "bold 16px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`LANE ${laneNumber}`, 64, 20);
  ctx.strokeStyle = "#273234";
  ctx.lineWidth = 4;
  for (const radius of [42, 30, 18, 7]) {
    ctx.beginPath();
    ctx.arc(64, 96, radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#b93b35";
  ctx.beginPath();
  ctx.arc(64, 96, 8, 0, Math.PI * 2);
  ctx.fill();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRangePylonMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 220;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#1b2426";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#ffd45a";
  ctx.lineWidth = 6;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#f3ecd0";
  ctx.font = "bold 26px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RANGE", canvas.width / 2, 34);
  ctx.fillStyle = "#ffd45a";
  ctx.font = "bold 17px monospace";
  ctx.fillText("LANES OPEN", canvas.width / 2, 66);
  ctx.fillText("SAFETY FIRST", canvas.width / 2, 91);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRangeParkingMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d8c05d";
  ctx.lineWidth = 9;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);
  ctx.fillStyle = "#d8c05d";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("RANGE", canvas.width / 2, 46);
  ctx.fillText("PARKING", canvas.width / 2, 88);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createHospitalSignMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#b92624";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#f8efe2";
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
  ctx.fillStyle = "#fff2dd";
  ctx.font = "bold 44px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EMERGENCY", canvas.width / 2, 46);
  ctx.font = "bold 15px monospace";
  ctx.fillText("AMBULANCE ENTRANCE", canvas.width / 2, 76);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createHospitalCrossMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f7f2e7";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#202729";
  ctx.lineWidth = 8;
  ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);
  ctx.fillStyle = "#c9342f";
  ctx.fillRect(66, 30, 28, 100);
  ctx.fillRect(30, 66, 100, 28);
  ctx.fillStyle = "#202729";
  ctx.font = "bold 27px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 80, 134);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createHospitalCanopyMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#f7f2e7";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#c9342f";
  ctx.font = "bold 33px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ER 24H", canvas.width / 2, 31);
  ctx.fillStyle = "#222a2c";
  ctx.font = "bold 13px monospace";
  ctx.fillText("OPEN CITY MEDICAL", canvas.width / 2, 62);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createHospitalDirectoryMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = "#11191b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#d8e1dc";
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
  ctx.fillStyle = "#ff5a4f";
  ctx.font = "bold 25px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ER", 80, 30);
  ctx.fillStyle = "#f1ead8";
  ctx.font = "bold 14px monospace";
  ctx.fillText("TRAUMA", 80, 62);
  ctx.fillText("RADIOLOGY", 80, 86);
  ctx.fillText("AMB BAY", 80, 110);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createHospitalBayMarkingMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#fff0c8";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
  ctx.fillStyle = "#f5ecd7";
  ctx.font = "bold 35px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("AMBULANCE", canvas.width / 2, 58);
  ctx.fillStyle = "#ff4a3e";
  ctx.font = "bold 32px sans-serif";
  ctx.fillText("ONLY", canvas.width / 2, 106);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
}

function createVendorMenuMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#171d1e";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#e04f45";
  ctx.fillRect(0, 0, canvas.width, 22);
  ctx.fillStyle = "#fff2d3";
  ctx.font = "bold 14px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("STREET EATS", 64, 12);
  ctx.font = "bold 11px monospace";
  for (const [i, row] of ["TACO $5", "SODA $3", "CHIPS $2"].entries()) {
    ctx.fillText(row, 64, 40 + i * 19);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRegisterDisplayMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#071112";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#8df7b0";
  ctx.font = "bold 24px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, 30);
  ctx.fillStyle = "#d6e2d1";
  ctx.font = "bold 10px monospace";
  ctx.fillText("TAP CARD", canvas.width / 2, 55);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createPriceTagMaterial(label) {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 48;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#f4edd2";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#3b3328";
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
  ctx.fillStyle = "#2b2721";
  ctx.font = "bold 22px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 1);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createBusRouteMapMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#edf1e8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#1b2426";
  ctx.fillRect(0, 0, canvas.width, 42);
  ctx.fillStyle = "#f2efd8";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("ROUTE 6", canvas.width / 2, 21);
  ctx.strokeStyle = "#2aa5a8";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(38, 62);
  ctx.lineTo(38, 138);
  ctx.lineTo(100, 138);
  ctx.lineTo(100, 216);
  ctx.stroke();
  ctx.strokeStyle = "#d2923d";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(142, 58);
  ctx.lineTo(78, 96);
  ctx.lineTo(78, 178);
  ctx.lineTo(140, 214);
  ctx.stroke();
  for (const [x, y, color] of [
    [38, 82, "#1b2426"],
    [38, 138, "#1b2426"],
    [100, 138, "#1b2426"],
    [100, 216, "#1b2426"],
    [78, 96, "#1b2426"],
    [78, 178, "#1b2426"],
  ]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#253033";
  ctx.font = "bold 12px monospace";
  ctx.fillText("DOWNTOWN", 100, 78);
  ctx.fillText("AIRPORT", 104, 238);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function paintCountdownCanvas(canvas, value, walkOpen) {
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#070b0c";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = walkOpen ? "#255c42" : "#3b2d20";
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
  ctx.fillStyle = walkOpen ? "#75ff9d" : "#ffb63d";
  ctx.font = "bold 36px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(value).padStart(2, "0"), canvas.width / 2, canvas.height / 2 + 1);
}

function updateCountdownMaterial(material, value, walkOpen) {
  if (!material?.userData?.canvas) return;
  if (material.userData.value === value && material.userData.walkOpen === walkOpen) return;
  paintCountdownCanvas(material.userData.canvas, value, walkOpen);
  material.userData.value = value;
  material.userData.walkOpen = walkOpen;
  material.map.needsUpdate = true;
}

function createCountdownMaterial(value) {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 64;
  paintCountdownCanvas(canvas, value, false);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
  material.userData.canvas = canvas;
  material.userData.value = value;
  material.userData.walkOpen = false;
  return material;
}

function createRunwayTextMaterial(label, foreground = "#f3efe0", background = "rgba(0,0,0,0)") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (background !== "rgba(0,0,0,0)") {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.fillStyle = foreground;
  ctx.font = "bold 86px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, transparent: background === "rgba(0,0,0,0)", side: THREE.DoubleSide });
}

function createRaceTimingBoardMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#081012";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffcf54";
  ctx.font = "bold 24px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("CHECKPOINT", canvas.width / 2, 28);
  ctx.fillStyle = "#8df7ff";
  ctx.font = "bold 38px monospace";
  ctx.fillText("00:16.0", canvas.width / 2, 72);
  ctx.fillStyle = "#dfe8dc";
  ctx.font = "bold 14px monospace";
  ctx.fillText("BEST --:--", canvas.width / 2, 106);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createRoadblockSignMaterial(kind) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#101416";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#f2efe2";
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (kind === "detour") {
    ctx.fillStyle = "#ffcf54";
    ctx.fillRect(22, 24, 212, 112);
    ctx.fillStyle = "#111416";
    ctx.font = "bold 32px sans-serif";
    ctx.fillText("DETOUR", canvas.width / 2, 55);
    ctx.beginPath();
    ctx.moveTo(90, 102);
    ctx.lineTo(158, 102);
    ctx.lineTo(158, 82);
    ctx.lineTo(206, 112);
    ctx.lineTo(158, 142);
    ctx.lineTo(158, 122);
    ctx.lineTo(90, 122);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = "#d64235";
    ctx.fillRect(18, 18, 220, 124);
    ctx.fillStyle = "#fff7e8";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText("POLICE", canvas.width / 2, 50);
    ctx.font = "bold 32px sans-serif";
    ctx.fillText("STOP", canvas.width / 2, 96);
    ctx.font = "bold 13px monospace";
    ctx.fillText("ROAD CLOSED", canvas.width / 2, 128);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
}

function createCarVisual(color) {
  const group = new THREE.Group();
  group.userData.wheels = [];
  group.userData.brakeLights = [];
  group.userData.reverseLights = [];
  group.userData.turnSignals = [];
  group.userData.turnSignalGlows = [];
  group.userData.headlights = [];
  group.userData.headlightBeams = [];
  group.userData.interiorDetails = [];
  group.userData.dashboardGauges = [];
  group.userData.wheelTrim = [];
  group.userData.wheelMotionBlurs = [];
  group.userData.exhaustPoints = [];
  group.userData.damageMarks = [];
  group.userData.damageExtras = [];
  group.userData.airbags = [];
  group.userData.fluidLeaks = [];
  group.userData.crashDebris = [];
  group.userData.crashWarnings = [];
  group.userData.engineFires = [];
  group.userData.doors = [];
  group.userData.licensePlates = [];
  group.userData.windshieldWipers = [];
  group.userData.doorOpenAmount = 0;
  group.userData.doorOpenTarget = 0;
  group.userData.hazardLightsForced = false;
  group.userData.hazardLightsOnUntil = -1;
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.45,
    metalness: 0.15,
  });
  const darkMaterial = new THREE.MeshStandardMaterial({
    color: 0x161d21,
    roughness: 0.35,
    metalness: 0.1,
    transparent: true,
    opacity: 0.74,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.7, 4.3), bodyMaterial);
  chassis.position.y = 0.2;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.72, 1.75), darkMaterial);
  cabin.position.set(0, 0.92, -0.35);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  group.add(cabin);

  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x6fa4b3,
    emissive: 0x071013,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.58,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x101415, roughness: 0.55, metalness: 0.15 });
  const plateMaterial = new THREE.MeshStandardMaterial({ color: 0xe6e1c8, roughness: 0.38 });
  const driverMaterial = new THREE.MeshStandardMaterial({ color: 0x171c1f, roughness: 0.78 });
  const plateText = nextLicensePlateText();

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.48, 0.045), glassMaterial);
  windshield.position.set(0, 1.04, 0.56);
  windshield.rotation.x = -0.22;
  group.add(windshield);

  const wiperMaterial = new THREE.MeshStandardMaterial({ color: 0x101417, roughness: 0.42, metalness: 0.18 });
  for (const x of [-0.34, 0.34]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.81, 0.96);
    pivot.rotation.x = -0.24;
    pivot.userData.baseYaw = x < 0 ? 0.28 : -0.28;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.86), wiperMaterial);
    arm.position.z = 0.38;
    arm.castShadow = true;
    pivot.add(arm);
    group.add(pivot);
    group.userData.windshieldWipers.push(pivot);
    stats.windshieldWiperDetails += 1;
  }

  const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.42, 0.045), glassMaterial);
  rearWindow.position.set(0, 1.03, -1.26);
  rearWindow.rotation.x = 0.2;
  group.add(rearWindow);

  for (const x of [-0.9, 0.9]) {
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.86), glassMaterial);
    sideGlass.position.set(x, 1.02, -0.28);
    group.add(sideGlass);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.26), trimMaterial);
    mirror.position.set(x * 1.28, 0.86, 0.58);
    mirror.castShadow = true;
    group.add(mirror);

    const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.62, 0.035), trimMaterial);
    doorSeam.position.set(x * 1.255, 0.38, -0.3);
    group.add(doorSeam);

    const doorPivot = new THREE.Group();
    doorPivot.position.set(x * 1.285, 0.39, 0.24);
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.58, 1.18), bodyMaterial.clone());
    doorPanel.position.set(x < 0 ? -0.018 : 0.018, 0, -0.58);
    doorPanel.castShadow = true;
    doorPanel.receiveShadow = true;
    doorPivot.add(doorPanel);
    const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.28, 0.42), glassMaterial.clone());
    doorGlass.position.set(x < 0 ? -0.022 : 0.022, 0.27, -0.55);
    doorPivot.add(doorGlass);
    group.add(doorPivot);
    group.userData.doors.push({ pivot: doorPivot, side: x < 0 ? -1 : 1 });
    stats.vehicleDoorDetails += 2;
  }

  for (const z of [2.35, -2.35]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.18), trimMaterial);
    bumper.position.set(0, -0.06, z);
    bumper.castShadow = true;
    group.add(bumper);

    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.045), plateMaterial);
    plate.position.set(0, 0.22, z + Math.sign(z) * 0.105);
    group.add(plate);

    const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.16), createLicensePlateMaterial(plateText));
    plateFace.position.set(0, 0.225, z + Math.sign(z) * 0.13);
    if (z < 0) plateFace.rotation.y = Math.PI;
    group.add(plateFace);
    group.userData.licensePlates.push(plateFace);
    stats.licensePlateDetails += 1;
  }

  const driverTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.46, 10), driverMaterial);
  driverTorso.position.set(-0.34, 0.88, -0.28);
  driverTorso.castShadow = true;
  group.add(driverTorso);
  group.userData.interiorDetails.push(driverTorso);

  const driverHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xb98764, roughness: 0.7 }),
  );
  driverHead.position.set(-0.34, 1.22, -0.23);
  driverHead.castShadow = true;
  group.add(driverHead);
  group.userData.interiorDetails.push(driverHead);

  const dashboardMaterial = new THREE.MeshStandardMaterial({ color: 0x11181a, roughness: 0.62, metalness: 0.08 });
  const seatMaterial = new THREE.MeshStandardMaterial({ color: 0x22282a, roughness: 0.78 });
  const dashboard = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.18, 0.34), dashboardMaterial);
  dashboard.position.set(0, 0.76, 0.54);
  dashboard.castShadow = true;
  group.add(dashboard);
  group.userData.interiorDetails.push(dashboard);
  const steeringColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.38, 8), dashboardMaterial);
  steeringColumn.position.set(-0.34, 0.82, 0.28);
  steeringColumn.rotation.x = Math.PI / 2 - 0.28;
  steeringColumn.castShadow = true;
  group.add(steeringColumn);
  group.userData.interiorDetails.push(steeringColumn);
  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 8, 20), dashboardMaterial);
  steeringWheel.position.set(-0.34, 0.92, 0.18);
  steeringWheel.rotation.x = -0.28;
  steeringWheel.castShadow = true;
  group.add(steeringWheel);
  group.userData.interiorDetails.push(steeringWheel);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.045, 12), dashboardMaterial);
  wheelHub.position.set(-0.34, 0.92, 0.18);
  wheelHub.rotation.x = Math.PI / 2;
  group.add(wheelHub);
  group.userData.interiorDetails.push(wheelHub);
  createDashboardGauge(group, -0.56, 0.88, 0.72, "speed");
  createDashboardGauge(group, -0.15, 0.86, 0.72, "fuel");
  for (const x of [-0.34, 0.34]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.34), seatMaterial);
    seat.position.set(x, 0.58, -0.58);
    seat.castShadow = true;
    group.add(seat);
    group.userData.interiorDetails.push(seat);
  }
  stats.vehicleInteriorDetails += 8;
  stats.vehicleDetails += 14;

  const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
  const rimMaterial = new THREE.MeshStandardMaterial({ color: 0xb9c0ba, roughness: 0.34, metalness: 0.42 });
  const spokeMaterial = new THREE.MeshStandardMaterial({ color: 0xd7ddd8, roughness: 0.28, metalness: 0.48 });
  const wheelBlurMaterial = new THREE.MeshBasicMaterial({
    color: 0xe6eee9,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const wheelGeometry = new THREE.CylinderGeometry(0.36, 0.36, 0.34, 18);
  for (const x of [-1.35, 1.35]) {
    for (const z of [-1.45, 1.45]) {
      const side = Math.sign(x);
      const assembly = new THREE.Group();
      assembly.position.set(x, -0.27, z);
      assembly.userData.isFrontWheel = z > 0.5;
      group.add(assembly);
      group.userData.wheels.push(assembly);

      const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
      wheel.rotation.z = Math.PI / 2;
      wheel.castShadow = true;
      assembly.add(wheel);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.045, 16), rimMaterial);
      hub.position.set(side * 0.2, 0, 0);
      hub.rotation.z = Math.PI / 2;
      hub.castShadow = true;
      assembly.add(hub);
      group.userData.wheelTrim.push(hub);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.026, 8, 22), rimMaterial);
      rim.position.set(side * 0.205, 0, 0);
      rim.rotation.y = Math.PI / 2;
      rim.castShadow = true;
      assembly.add(rim);
      group.userData.wheelTrim.push(rim);

      for (let spokeIndex = 0; spokeIndex < 5; spokeIndex += 1) {
        const spokePivot = new THREE.Group();
        spokePivot.position.set(side * 0.225, 0, 0);
        spokePivot.rotation.x = (spokeIndex / 5) * Math.PI * 2;
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.036, 0.34), spokeMaterial);
        spoke.position.z = 0.13;
        spoke.castShadow = true;
        spokePivot.add(spoke);
        assembly.add(spokePivot);
        group.userData.wheelTrim.push(spoke);
      }

      const blur = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.012, 6, 32), wheelBlurMaterial.clone());
      blur.position.set(side * 0.214, 0, 0);
      blur.rotation.y = Math.PI / 2;
      blur.visible = false;
      assembly.add(blur);
      group.userData.wheelMotionBlurs.push(blur);
      stats.wheelTrimDetails += 7;
    }
  }

  const lightMaterial = new THREE.MeshStandardMaterial({
    color: 0xffe3a1,
    emissive: 0x624010,
    roughness: 0.25,
  });
  for (const x of [-0.62, 0.62]) {
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.08), lightMaterial);
    light.position.set(x, 0.22, 2.19);
    group.add(light);
    group.userData.headlights.push(light);
    stats.headlightDetails += 1;
  }

  const tailMaterial = new THREE.MeshStandardMaterial({
    color: 0xff2b21,
    emissive: 0x7a0906,
    roughness: 0.22,
  });
  for (const x of [-0.7, 0.7]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.08), tailMaterial);
    tail.position.set(x, 0.22, -2.19);
    group.add(tail);
    group.userData.brakeLights.push(tail);
  }

  const reverseMaterial = new THREE.MeshStandardMaterial({
    color: 0xdce7e8,
    emissive: 0x111c1d,
    roughness: 0.24,
  });
  for (const x of [-0.24, 0.24]) {
    const reverse = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.08), reverseMaterial);
    reverse.position.set(x, 0.22, -2.2);
    group.add(reverse);
    group.userData.reverseLights.push(reverse);
  }

  const exhaustMaterial = new THREE.MeshStandardMaterial({ color: 0x2e3638, roughness: 0.46, metalness: 0.32 });
  for (const x of [-0.52, 0.52]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.36, 10), exhaustMaterial);
    pipe.position.set(x, -0.08, -2.43);
    pipe.rotation.x = Math.PI / 2;
    pipe.castShadow = true;
    group.add(pipe);
    group.userData.exhaustPoints.push(new THREE.Vector3(x, -0.08, -2.62));
    stats.exhaustDetails += 1;
  }

  const signalMaterial = new THREE.MeshStandardMaterial({
    color: 0xffae32,
    emissive: 0x2a1200,
    roughness: 0.24,
  });
  const signalGlowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffb13a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const x of [-1.02, 1.02]) {
    const signal = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.08), signalMaterial.clone());
    signal.position.set(x, 0.24, -2.21);
    signal.userData.side = x < 0 ? "left" : "right";
    group.add(signal);
    group.userData.turnSignals.push(signal);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.24, 18), signalGlowMaterial.clone());
    glow.position.set(x, 0.24, -2.27);
    glow.userData.side = signal.userData.side;
    glow.visible = false;
    group.add(glow);
    group.userData.turnSignalGlows.push(glow);
    stats.vehicleSignalDetails += 1;
    stats.vehicleSignalDetails += 1;
  }
  for (const x of [-0.96, 0.96]) {
    const signal = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.08), signalMaterial.clone());
    signal.position.set(x, 0.24, 2.21);
    signal.userData.side = x < 0 ? "left" : "right";
    group.add(signal);
    group.userData.turnSignals.push(signal);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.22, 18), signalGlowMaterial.clone());
    glow.position.set(x, 0.24, 2.27);
    glow.userData.side = signal.userData.side;
    glow.visible = false;
    group.add(glow);
    group.userData.turnSignalGlows.push(glow);
    stats.vehicleSignalDetails += 1;
    stats.vehicleSignalDetails += 1;
  }
  for (const x of [-1.29, 1.29]) {
    const signal = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.3), signalMaterial.clone());
    signal.position.set(x, 0.42, 0.62);
    signal.userData.side = x < 0 ? "left" : "right";
    group.add(signal);
    group.userData.turnSignals.push(signal);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.2, 18), signalGlowMaterial.clone());
    glow.position.set(x * 1.01, 0.42, 0.62);
    glow.rotation.y = Math.PI / 2;
    glow.userData.side = signal.userData.side;
    glow.visible = false;
    group.add(glow);
    group.userData.turnSignalGlows.push(glow);
    stats.vehicleSignalDetails += 1;
    stats.vehicleSignalDetails += 1;
  }

  const beamMaterial = new THREE.MeshBasicMaterial({
    color: 0xfff0c8,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  for (const x of [-0.58, 0.58]) {
    const beam = new THREE.Mesh(new THREE.CircleGeometry(0.72, 28), beamMaterial.clone());
    beam.position.set(x, -0.34, 4.95);
    beam.rotation.x = -Math.PI / 2;
    beam.scale.set(0.48, 2.55, 1);
    beam.visible = false;
    group.add(beam);
    group.userData.headlightBeams.push(beam);
    stats.headlightDetails += 1;
  }

  addVehicleDamageMarks(group);

  return group;
}

function createDashboardGauge(group, x, y, z, type) {
  const gauge = new THREE.Group();
  gauge.position.set(x, y, z);
  const faceMaterial = new THREE.MeshStandardMaterial({
    color: 0x05090a,
    emissive: 0x081015,
    emissiveIntensity: 0.32,
    roughness: 0.42,
  });
  const tickMaterial = new THREE.MeshStandardMaterial({
    color: 0xdcebd9,
    emissive: 0x2c413b,
    emissiveIntensity: 0.55,
    roughness: 0.28,
  });
  const needleMaterial = new THREE.MeshStandardMaterial({
    color: type === "fuel" ? 0x78e0a1 : 0xff654f,
    emissive: type === "fuel" ? 0x1f6a3d : 0x8f1d16,
    emissiveIntensity: 0.8,
    roughness: 0.22,
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.18, 28), faceMaterial);
  gauge.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.183, 0.01, 8, 28), tickMaterial.clone());
  gauge.add(rim);

  for (let i = 0; i <= 6; i += 1) {
    const angle = -2.15 + (i / 6) * 4.3;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(i % 3 === 0 ? 0.018 : 0.011, 0.052, 0.008), tickMaterial.clone());
    tick.position.set(Math.sin(angle) * 0.132, Math.cos(angle) * 0.132, 0.008);
    tick.rotation.z = -angle;
    gauge.add(tick);
    stats.vehicleDashboardDetails += 1;
  }

  const needlePivot = new THREE.Group();
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.15, 0.01), needleMaterial);
  needle.position.y = 0.068;
  needle.position.z = 0.012;
  needlePivot.add(needle);
  gauge.add(needlePivot);

  const centerDot = new THREE.Mesh(new THREE.CircleGeometry(0.026, 12), needleMaterial.clone());
  centerDot.position.z = 0.018;
  gauge.add(centerDot);

  group.add(gauge);
  group.userData.dashboardGauges.push({ type, needle: needlePivot });
  group.userData.interiorDetails.push(gauge);
  stats.vehicleInteriorDetails += 1;
  stats.vehicleDashboardDetails += 4;
}

function createVanVisual(color) {
  const group = createCarVisual(color);
  const cargoMaterial = new THREE.MeshStandardMaterial({
    color: 0xd7d7ce,
    roughness: 0.58,
    metalness: 0.06,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x1b2224, roughness: 0.52, metalness: 0.12 });
  const sideMaterial = new THREE.MeshStandardMaterial({
    color: palette.neonCyan,
    emissive: palette.neonCyan,
    emissiveIntensity: 0.45,
    roughness: 0.32,
  });

  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.32, 2.55), cargoMaterial);
  cargo.position.set(0, 0.82, -0.42);
  cargo.castShadow = true;
  cargo.receiveShadow = true;
  group.add(cargo);

  const windshield = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 0.42, 0.06),
    new THREE.MeshStandardMaterial({ color: 0x5d8995, roughness: 0.18, transparent: true, opacity: 0.68 }),
  );
  windshield.position.set(0, 1.28, 1.05);
  windshield.rotation.x = -0.16;
  group.add(windshield);

  for (const x of [-1.16, 1.16]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 2.05), sideMaterial);
    stripe.position.set(x, 0.82, -0.42);
    group.add(stripe);

    const rearDoor = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.86, 0.055), trimMaterial);
    rearDoor.position.set(x * 0.42, 0.76, -1.78);
    group.add(rearDoor);
    stats.trafficVariantDetails += 2;
  }

  const roofSign = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.18, 0.48), sideMaterial);
  roofSign.position.set(0, 1.58, 0.38);
  group.add(roofSign);
  stats.trafficVariantDetails += 3;
  return group;
}

function createAmbulanceVisual() {
  const group = createCarVisual(0xf2f0e8);
  const boxMaterial = new THREE.MeshStandardMaterial({ color: 0xf4f1e6, roughness: 0.5, metalness: 0.04 });
  const redMaterial = new THREE.MeshStandardMaterial({
    color: 0xd53934,
    emissive: 0x5f0908,
    emissiveIntensity: 0.28,
    roughness: 0.34,
  });
  const blueMaterial = new THREE.MeshStandardMaterial({
    color: 0x3a8ee8,
    emissive: 0x0d3e82,
    emissiveIntensity: 0.38,
    roughness: 0.28,
  });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x6fa4b3,
    emissive: 0x071013,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.58,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x101416, roughness: 0.55, metalness: 0.16 });

  const cabinBox = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.24, 2.85), boxMaterial);
  cabinBox.position.set(0, 0.8, -0.56);
  cabinBox.castShadow = true;
  cabinBox.receiveShadow = true;
  group.add(cabinBox);

  const rearDoor = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.88, 0.06), trimMaterial);
  rearDoor.position.set(0, 0.78, -2.06);
  group.add(rearDoor);

  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 3.45), redMaterial);
    stripe.position.set(side * 1.24, 0.62, -0.36);
    group.add(stripe);

    const sideWindow = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.82), glassMaterial);
    sideWindow.position.set(side * 1.25, 1.03, -0.72);
    group.add(sideWindow);

    const sidePanel = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 0.52), createAmbulanceLiveryMaterial("EMS"));
    sidePanel.position.set(side * 1.275, 0.88, -0.08);
    sidePanel.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(sidePanel);
    stats.trafficAmbulanceDetails += 3;
    stats.trafficVariantDetails += 3;
  }

  const rearPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.5), createAmbulanceLiveryMaterial("911"));
  rearPanel.position.set(0, 0.86, -2.095);
  rearPanel.rotation.y = Math.PI;
  group.add(rearPanel);

  const roofBase = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.1, 0.36), trimMaterial);
  roofBase.position.set(0, 1.62, 0.3);
  roofBase.castShadow = true;
  group.add(roofBase);
  const redLight = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.32), redMaterial);
  redLight.position.set(-0.29, 1.76, 0.3);
  group.add(redLight);
  const blueLight = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.32), blueMaterial);
  blueLight.position.set(0.29, 1.76, 0.3);
  group.add(blueLight);

  for (const [x, z, material] of [
    [-0.92, 2.2, redMaterial],
    [0.92, 2.2, blueMaterial],
    [-0.92, -2.2, redMaterial],
    [0.92, -2.2, blueMaterial],
  ]) {
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.055), material);
    marker.position.set(x, 0.52, z);
    group.add(marker);
    stats.trafficAmbulanceDetails += 1;
    stats.trafficVariantDetails += 1;
  }

  const bumperStep = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.1, 0.2), trimMaterial);
  bumperStep.position.set(0, 0.03, -2.46);
  group.add(bumperStep);

  const roofVent = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 0.58), trimMaterial);
  roofVent.position.set(0, 1.63, -0.82);
  group.add(roofVent);

  stats.trafficAmbulanceDetails += 10;
  stats.trafficVariantDetails += 10;
  stats.vehicleDetails += 6;
  return group;
}

function createFireTruckVisual() {
  const group = createCarVisual(0xb92d28);
  const redMaterial = new THREE.MeshStandardMaterial({
    color: 0xb92d28,
    emissive: 0x270504,
    emissiveIntensity: 0.12,
    roughness: 0.42,
    metalness: 0.05,
  });
  const whiteMaterial = new THREE.MeshStandardMaterial({ color: 0xf4ead6, roughness: 0.46, metalness: 0.04 });
  const chromeMaterial = new THREE.MeshStandardMaterial({ color: 0xbcc7c8, roughness: 0.25, metalness: 0.48 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x171d1f, roughness: 0.56, metalness: 0.16 });
  const hoseMaterial = new THREE.MeshStandardMaterial({ color: 0x32312a, roughness: 0.78 });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x7fb3c2,
    roughness: 0.16,
    metalness: 0.05,
    transparent: true,
    opacity: 0.62,
  });
  const warningMaterial = new THREE.MeshStandardMaterial({
    color: 0xff4438,
    emissive: 0xff1e16,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });

  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(2.52, 1.24, 3.55), redMaterial);
  rearBody.position.set(0, 0.82, -0.42);
  rearBody.castShadow = true;
  rearBody.receiveShadow = true;
  group.add(rearBody);

  const cabCrown = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.86, 1.25), redMaterial);
  cabCrown.position.set(0, 1.04, 1.18);
  cabCrown.castShadow = true;
  group.add(cabCrown);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.42, 0.08), glassMaterial);
  windshield.position.set(0, 1.2, 1.82);
  windshield.rotation.x = -0.13;
  group.add(windshield);

  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.18, 4.05), whiteMaterial);
    stripe.position.set(side * 1.31, 0.67, -0.38);
    group.add(stripe);

    const livery = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.48), createFireTruckLiveryMaterial("ENGINE 6"));
    livery.position.set(side * 1.34, 1.03, 0.22);
    livery.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(livery);

    for (const z of [-1.45, -0.62, 0.22]) {
      const compartment = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.5, 0.56), chromeMaterial);
      compartment.position.set(side * 1.34, 0.76, z);
      compartment.castShadow = true;
      group.add(compartment);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.34), trimMaterial);
      handle.position.set(side * 1.38, 0.76, z);
      group.add(handle);
      stats.trafficFireTruckDetails += 2;
      stats.trafficVariantDetails += 2;
    }

    const hoseReel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.13, 20), hoseMaterial);
    hoseReel.position.set(side * 1.39, 1.03, -1.78);
    hoseReel.rotation.z = Math.PI / 2;
    group.add(hoseReel);

    const pumpPanel = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.46), createFireTruckLiveryMaterial("PUMP", "120 PSI"));
    pumpPanel.position.set(side * 1.395, 0.58, -1.78);
    pumpPanel.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(pumpPanel);
    stats.trafficFireTruckDetails += 4;
    stats.trafficVariantDetails += 4;
  }

  const ladderRailGeometry = new THREE.BoxGeometry(0.08, 0.08, 4.25);
  for (const x of [-0.36, 0.36]) {
    const rail = new THREE.Mesh(ladderRailGeometry, chromeMaterial);
    rail.position.set(x, 1.68, -0.38);
    rail.castShadow = true;
    group.add(rail);
    stats.trafficFireTruckDetails += 1;
    stats.trafficVariantDetails += 1;
  }
  for (let z = -2.18; z <= 1.38; z += 0.5) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.055, 0.06), chromeMaterial);
    rung.position.set(0, 1.72, z);
    rung.castShadow = true;
    group.add(rung);
    stats.trafficFireTruckDetails += 1;
    stats.trafficVariantDetails += 1;
  }

  const lightBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.32), trimMaterial);
  lightBase.position.set(0, 1.62, 1.18);
  group.add(lightBase);
  for (const x of [-0.42, 0, 0.42]) {
    const light = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.28), warningMaterial);
    light.position.set(x, 1.76, 1.18);
    group.add(light);
    stats.trafficFireTruckDetails += 1;
    stats.trafficVariantDetails += 1;
  }

  for (const x of [-0.72, 0.72]) {
    const rearChevron = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.13, 0.06), whiteMaterial);
    rearChevron.position.set(x, 0.7, -2.42);
    rearChevron.rotation.z = x < 0 ? 0.58 : -0.58;
    group.add(rearChevron);
    stats.trafficFireTruckDetails += 1;
    stats.trafficVariantDetails += 1;
  }

  for (const side of [-1, 1]) {
    for (const z of [-2.25, -1.85]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 18), trimMaterial);
      tire.position.set(side * 1.37, -0.22, z);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      group.add(tire);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.045, 14), chromeMaterial);
      hub.position.set(side * 1.51, -0.22, z);
      hub.rotation.z = Math.PI / 2;
      group.add(hub);
      group.userData.wheels.push(tire);
      stats.trafficFireTruckDetails += 2;
      stats.trafficVariantDetails += 2;
      stats.wheelTrimDetails += 1;
    }
  }

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.18, 0.24), chromeMaterial);
  frontBumper.position.set(0, 0.18, 2.42);
  group.add(frontBumper);

  stats.trafficFireTruckDetails += 14;
  stats.trafficVariantDetails += 14;
  stats.vehicleDetails += 8;
  return group;
}

function createTaxiVisual() {
  const group = createCarVisual(0xd9b43b);
  const black = new THREE.MeshStandardMaterial({ color: 0x101416, roughness: 0.44, metalness: 0.08 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf2ead2, roughness: 0.42 });
  const roofLightMaterial = new THREE.MeshStandardMaterial({
    color: 0xfff0a6,
    emissive: 0xffd65a,
    emissiveIntensity: 0.55,
    roughness: 0.22,
  });

  const roofLight = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.18, 0.36), roofLightMaterial);
  roofLight.position.set(0, 1.42, -0.12);
  roofLight.castShadow = true;
  group.add(roofLight);

  const roofBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.46), black);
  roofBase.position.set(0, 1.29, -0.12);
  group.add(roofBase);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i += 1) {
      const square = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.18), i % 2 === 0 ? black : white);
      square.position.set(side * 1.18, 0.63, -0.65 + i * 0.22);
      group.add(square);
      stats.trafficTaxiDetails += 1;
      stats.trafficVariantDetails += 1;
    }
  }

  const farePlate = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 0.045), black);
  farePlate.position.set(0, 0.76, 1.66);
  group.add(farePlate);

  stats.trafficTaxiDetails += 3;
  stats.trafficVariantDetails += 3;
  return group;
}

function createMotorcycleVisual(color) {
  const group = new THREE.Group();
  group.userData.wheels = [];
  group.userData.brakeLights = [];
  group.userData.reverseLights = [];
  group.userData.turnSignals = [];
  group.userData.turnSignalGlows = [];
  group.userData.headlights = [];
  group.userData.headlightBeams = [];
  group.userData.interiorDetails = [];
  group.userData.dashboardGauges = [];
  group.userData.wheelTrim = [];
  group.userData.wheelMotionBlurs = [];
  group.userData.exhaustPoints = [];
  group.userData.damageMarks = [];
  group.userData.damageExtras = [];
  group.userData.airbags = [];
  group.userData.fluidLeaks = [];
  group.userData.crashDebris = [];
  group.userData.crashWarnings = [];
  group.userData.engineFires = [];
  group.userData.doors = [];
  group.userData.licensePlates = [];
  group.userData.windshieldWipers = [];

  const detail = (amount = 1) => {
    stats.trafficMotorcycleDetails += amount;
    stats.trafficVariantDetails += amount;
  };

  const paintMaterial = new THREE.MeshStandardMaterial({ color, roughness: 0.36, metalness: 0.18 });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x111719, roughness: 0.52, metalness: 0.18 });
  const tireMaterial = new THREE.MeshStandardMaterial({ color: 0x090b0c, roughness: 0.84 });
  const chromeMaterial = new THREE.MeshStandardMaterial({ color: 0xc7cfce, roughness: 0.24, metalness: 0.58 });
  const riderMaterial = new THREE.MeshStandardMaterial({ color: 0x283134, roughness: 0.72 });
  const helmetMaterial = new THREE.MeshStandardMaterial({ color: 0x202b55, roughness: 0.34, metalness: 0.18 });
  const visorMaterial = new THREE.MeshStandardMaterial({ color: 0x6da8b3, roughness: 0.16, transparent: true, opacity: 0.68 });

  for (const z of [-1.08, 1.08]) {
    const assembly = new THREE.Group();
    assembly.position.set(0, -0.33, z);
    assembly.userData.isFrontWheel = z > 0;
    group.add(assembly);
    group.userData.wheels.push(assembly);

    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.075, 10, 28), tireMaterial);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    assembly.add(tire);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 14), chromeMaterial);
    hub.rotation.z = Math.PI / 2;
    hub.castShadow = true;
    assembly.add(hub);
    group.userData.wheelTrim.push(hub);

    for (let i = 0; i < 6; i += 1) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.44), chromeMaterial);
      spoke.rotation.y = Math.PI / 2;
      spoke.rotation.z = (i / 6) * Math.PI;
      assembly.add(spoke);
      group.userData.wheelTrim.push(spoke);
    }

    const blur = new THREE.Mesh(
      new THREE.TorusGeometry(0.31, 0.014, 6, 30),
      new THREE.MeshBasicMaterial({ color: 0xdfe8e4, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    );
    blur.rotation.y = Math.PI / 2;
    blur.visible = false;
    assembly.add(blur);
    group.userData.wheelMotionBlurs.push(blur);
    stats.wheelTrimDetails += 7;
    detail(5);
  }

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 1.72), trimMaterial);
  frame.position.set(0, 0.08, 0);
  frame.castShadow = true;
  group.add(frame);

  const tank = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.58, 8, 12), paintMaterial);
  tank.position.set(0, 0.34, 0.38);
  tank.rotation.x = Math.PI / 2;
  tank.castShadow = true;
  group.add(tank);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.82), trimMaterial);
  seat.position.set(0, 0.42, -0.42);
  seat.castShadow = true;
  group.add(seat);

  for (const side of [-1, 1]) {
    const fork = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.82, 0.055), chromeMaterial);
    fork.position.set(side * 0.13, 0.08, 0.93);
    fork.rotation.x = -0.22;
    fork.castShadow = true;
    group.add(fork);

    const rearStay = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.62, 0.055), chromeMaterial);
    rearStay.position.set(side * 0.16, 0.02, -0.78);
    rearStay.rotation.x = 0.42;
    rearStay.castShadow = true;
    group.add(rearStay);
    detail(2);
  }

  const handlebar = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.065, 0.065), chromeMaterial);
  handlebar.position.set(0, 0.76, 0.92);
  handlebar.castShadow = true;
  group.add(handlebar);
  const dashboard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.16), trimMaterial);
  dashboard.position.set(0, 0.68, 0.72);
  group.add(dashboard);

  for (const side of [-1, 1]) {
    const mirrorStem = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.34, 0.035), chromeMaterial);
    mirrorStem.position.set(side * 0.42, 0.92, 0.8);
    mirrorStem.rotation.z = side * 0.35;
    group.add(mirrorStem);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.035), visorMaterial);
    mirror.position.set(side * 0.56, 1.04, 0.78);
    group.add(mirror);
    detail(2);
  }

  const riderTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.68, 10), riderMaterial);
  riderTorso.position.set(0, 0.83, -0.08);
  riderTorso.rotation.x = -0.36;
  riderTorso.castShadow = true;
  group.add(riderTorso);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), helmetMaterial);
  helmet.position.set(0, 1.23, 0.18);
  helmet.castShadow = true;
  group.add(helmet);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.095, 0.035), visorMaterial);
  visor.position.set(0, 1.22, 0.37);
  group.add(visor);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.7), riderMaterial);
    arm.position.set(side * 0.26, 0.88, 0.38);
    arm.rotation.x = -0.62;
    arm.rotation.z = side * 0.18;
    arm.castShadow = true;
    group.add(arm);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.72), riderMaterial);
    leg.position.set(side * 0.23, 0.34, -0.34);
    leg.rotation.x = 0.78;
    leg.rotation.z = side * 0.18;
    leg.castShadow = true;
    group.add(leg);
    detail(2);
  }
  detail(5);

  const headlightMaterial = new THREE.MeshStandardMaterial({ color: 0xffe3a1, emissive: 0x6d4a16, roughness: 0.2 });
  const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), headlightMaterial);
  headlight.position.set(0, 0.48, 1.24);
  group.add(headlight);
  group.userData.headlights.push(headlight);
  const beam = new THREE.Mesh(
    new THREE.CircleGeometry(0.58, 28),
    new THREE.MeshBasicMaterial({ color: 0xffefc8, transparent: true, opacity: 0.16, depthWrite: false }),
  );
  beam.position.set(0, -0.41, 3.25);
  beam.rotation.x = -Math.PI / 2;
  beam.scale.set(0.42, 2.55, 1);
  beam.visible = false;
  group.add(beam);
  group.userData.headlightBeams.push(beam);
  stats.headlightDetails += 2;
  detail(2);

  const tailMaterial = new THREE.MeshStandardMaterial({ color: 0xff2b21, emissive: 0x7a0906, roughness: 0.22 });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.07), tailMaterial);
  tail.position.set(0, 0.28, -1.38);
  group.add(tail);
  group.userData.brakeLights.push(tail);

  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.16), createLicensePlateMaterial(nextLicensePlateText()));
  plate.position.set(0, 0.18, -1.45);
  plate.rotation.y = Math.PI;
  group.add(plate);
  group.userData.licensePlates.push(plate);
  stats.licensePlateDetails += 1;
  detail(2);

  const signalMaterial = new THREE.MeshStandardMaterial({ color: 0xffae32, emissive: 0x2a1200, roughness: 0.24 });
  const signalGlowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffb13a,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const z of [-1.25, 1.2]) {
    for (const side of [-1, 1]) {
      const signal = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 7), signalMaterial.clone());
      signal.position.set(side * 0.36, 0.34, z);
      signal.userData.side = side < 0 ? "left" : "right";
      group.add(signal);
      group.userData.turnSignals.push(signal);
      const glow = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), signalGlowMaterial.clone());
      glow.position.set(side * 0.39, 0.34, z + Math.sign(z) * 0.04);
      glow.userData.side = signal.userData.side;
      glow.visible = false;
      group.add(glow);
      group.userData.turnSignalGlows.push(glow);
      stats.vehicleSignalDetails += 2;
      detail(2);
    }
  }

  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.86, 10), chromeMaterial);
  exhaust.position.set(0.32, 0.0, -0.72);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.castShadow = true;
  group.add(exhaust);
  group.userData.exhaustPoints.push(new THREE.Vector3(0.34, -0.02, -1.24));
  stats.exhaustDetails += 1;
  detail(4);

  stats.vehicleDetails += 12;
  return group;
}

function createBusVisual() {
  const group = new THREE.Group();
  group.userData.wheels = [];
  group.userData.brakeLights = [];
  group.userData.reverseLights = [];
  group.userData.turnSignals = [];
  group.userData.turnSignalGlows = [];
  group.userData.headlights = [];
  group.userData.headlightBeams = [];
  group.userData.interiorDetails = [];
  group.userData.wheelTrim = [];
  group.userData.exhaustPoints = [];
  group.userData.damageMarks = [];
  group.userData.damageExtras = [];
  group.userData.crashDebris = [];
  group.userData.crashWarnings = [];
  group.userData.engineFires = [];
  group.userData.doors = [];
  group.userData.busDoors = [];
  group.userData.busDoorOpenAmount = 0;
  group.userData.busDoorOpenTarget = 0;
  group.userData.licensePlates = [];
  group.userData.windshieldWipers = [];

  const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xe1c74e, roughness: 0.48, metalness: 0.08 });
  const lowerMaterial = new THREE.MeshStandardMaterial({ color: 0x233033, roughness: 0.62, metalness: 0.1 });
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: 0x78aeb8,
    emissive: 0x061113,
    roughness: 0.16,
    transparent: true,
    opacity: 0.62,
  });
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x101516, roughness: 0.52, metalness: 0.18 });
  const routeMaterial = new THREE.MeshStandardMaterial({
    color: 0x1bc6d4,
    emissive: 0x117984,
    emissiveIntensity: 0.48,
    roughness: 0.32,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.28, 6.95), bodyMaterial);
  body.position.y = 0.34;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.38, 6.98), lowerMaterial);
  lowerSkirt.position.y = -0.28;
  lowerSkirt.castShadow = true;
  group.add(lowerSkirt);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.66, 0.06), glassMaterial);
  windshield.position.set(0, 0.84, 3.52);
  windshield.rotation.x = -0.08;
  group.add(windshield);

  const frontRoute = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.32), createBusRouteSignMaterial("7 DOWNTOWN"));
  frontRoute.position.set(0, 1.32, 3.555);
  group.add(frontRoute);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i += 1) {
      const window = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.52, 0.72), glassMaterial);
      window.position.set(side * 1.43, 0.86, -2.2 + i * 0.94);
      group.add(window);
      stats.trafficBusDetails += 1;
      stats.trafficVariantDetails += 1;
    }
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 6.1), routeMaterial);
    stripe.position.set(side * 1.46, 0.16, 0.02);
    group.add(stripe);
    stats.trafficBusDetails += 1;
    stats.trafficVariantDetails += 1;
  }

  const doorGlassMaterial = glassMaterial.clone();
  doorGlassMaterial.opacity = 0.54;
  for (const z of [1.92, 2.6]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.95, 0.52), doorGlassMaterial);
    door.position.set(-1.48, 0.38, z);
    door.userData.closedX = -1.48;
    door.userData.closedZ = z;
    door.userData.openDirection = z > 2.2 ? 1 : -1;
    group.add(door);
    group.userData.busDoors.push(door);
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.04, 0.035), trimMaterial);
    seam.position.set(-1.52, 0.36, z + 0.28);
    group.add(seam);
    stats.trafficBusDetails += 2;
    stats.trafficVariantDetails += 2;
  }

  const stepMaterial = new THREE.MeshStandardMaterial({ color: 0xc9c7b5, roughness: 0.64, metalness: 0.04 });
  const railMaterial = new THREE.MeshStandardMaterial({ color: 0xe6d06b, roughness: 0.32, metalness: 0.22 });
  const fareboxMaterial = new THREE.MeshStandardMaterial({ color: 0x182326, roughness: 0.42, metalness: 0.12 });
  for (let i = 0; i < 3; i += 1) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 1.08 - i * 0.16), stepMaterial);
    step.position.set(-1.55 + i * 0.13, -0.58 + i * 0.16, 2.26);
    step.castShadow = true;
    group.add(step);
    stats.busBoardingDetails += 1;
    stats.trafficBusDetails += 1;
  }
  for (const z of [1.56, 2.96]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.12, 10), railMaterial);
    rail.position.set(-1.18, 0.12, z);
    rail.castShadow = true;
    group.add(rail);
    stats.busBoardingDetails += 1;
    stats.trafficBusDetails += 1;
  }
  const overheadRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.58), railMaterial);
  overheadRail.position.set(-1.18, 0.78, 2.26);
  group.add(overheadRail);
  const farebox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.3), fareboxMaterial);
  farebox.position.set(-1.05, -0.22, 3.02);
  farebox.castShadow = true;
  group.add(farebox);
  const tapReader = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.18), createBusRouteSignMaterial("TAP"));
  tapReader.position.set(-1.235, 0.04, 3.02);
  tapReader.rotation.y = -Math.PI / 2;
  group.add(tapReader);
  stats.busBoardingDetails += 4;
  stats.trafficBusDetails += 4;

  const sideRoute = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.32), createBusRouteSignMaterial("OCT 7"));
  sideRoute.position.set(-1.515, 0.48, -0.28);
  sideRoute.rotation.y = -Math.PI / 2;
  group.add(sideRoute);
  stats.trafficBusDetails += 1;
  stats.trafficVariantDetails += 1;

  const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x0e1112, roughness: 0.82 });
  const rimMaterial = new THREE.MeshStandardMaterial({ color: 0xb6bbb5, roughness: 0.36, metalness: 0.42 });
  for (const x of [-1.48, 1.48]) {
    for (const z of [-2.62, -0.18, 2.55]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 18), wheelMaterial);
      wheel.position.set(x, -0.58, z);
      wheel.rotation.z = Math.PI / 2;
      wheel.castShadow = true;
      group.add(wheel);
      group.userData.wheels.push(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.045, 16), rimMaterial);
      hub.position.set(x + Math.sign(x) * 0.18, -0.58, z);
      hub.rotation.z = Math.PI / 2;
      group.add(hub);
      group.userData.wheelTrim.push(hub);
      stats.trafficBusDetails += 2;
      stats.trafficVariantDetails += 2;
      stats.wheelTrimDetails += 1;
    }
  }

  const headlightMaterial = new THREE.MeshStandardMaterial({ color: 0xffe3a1, emissive: 0x6d4a16, roughness: 0.22 });
  for (const x of [-0.74, 0.74]) {
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.08), headlightMaterial);
    headlight.position.set(x, -0.02, 3.54);
    group.add(headlight);
    group.userData.headlights.push(headlight);
    stats.headlightDetails += 1;
  }

  const tailMaterial = new THREE.MeshStandardMaterial({ color: 0xff2b21, emissive: 0x7a0906, roughness: 0.22 });
  for (const x of [-0.92, 0.92]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), tailMaterial);
    tail.position.set(x, -0.02, -3.54);
    group.add(tail);
    group.userData.brakeLights.push(tail);
  }

  const reverseMaterial = new THREE.MeshStandardMaterial({ color: 0xdce7e8, emissive: 0x111c1d, roughness: 0.24 });
  for (const x of [-0.32, 0.32]) {
    const reverse = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), reverseMaterial);
    reverse.position.set(x, -0.04, -3.55);
    group.add(reverse);
    group.userData.reverseLights.push(reverse);
  }

  const signalMaterial = new THREE.MeshStandardMaterial({ color: 0xffae32, emissive: 0x2a1200, roughness: 0.24 });
  const signalGlowMaterial = new THREE.MeshBasicMaterial({ color: 0xffb13a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, z] of [
    [-1.18, 3.55],
    [1.18, 3.55],
    [-1.18, -3.55],
    [1.18, -3.55],
  ]) {
    const signal = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.08), signalMaterial.clone());
    signal.position.set(x, 0.1, z);
    signal.userData.side = x < 0 ? "left" : "right";
    group.add(signal);
    group.userData.turnSignals.push(signal);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.22, 18), signalGlowMaterial.clone());
    glow.position.set(x, 0.1, z + Math.sign(z) * 0.05);
    glow.userData.side = signal.userData.side;
    glow.visible = false;
    group.add(glow);
    group.userData.turnSignalGlows.push(glow);
    stats.vehicleSignalDetails += 2;
    stats.trafficBusDetails += 1;
    stats.trafficVariantDetails += 1;
  }

  const beamMaterial = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.16, depthWrite: false });
  for (const x of [-0.72, 0.72]) {
    const beam = new THREE.Mesh(new THREE.CircleGeometry(0.78, 28), beamMaterial.clone());
    beam.position.set(x, -0.6, 6.25);
    beam.rotation.x = -Math.PI / 2;
    beam.scale.set(0.52, 2.8, 1);
    beam.visible = false;
    group.add(beam);
    group.userData.headlightBeams.push(beam);
    stats.headlightDetails += 1;
  }

  const exhaustMaterial = new THREE.MeshStandardMaterial({ color: 0x2e3638, roughness: 0.46, metalness: 0.32 });
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 10), exhaustMaterial);
  pipe.position.set(1.05, -0.48, -3.76);
  pipe.rotation.x = Math.PI / 2;
  group.add(pipe);
  group.userData.exhaustPoints.push(new THREE.Vector3(1.05, -0.48, -3.95));
  stats.exhaustDetails += 1;

  addVehicleDamageMarks(group);
  stats.trafficBusDetails += 8;
  stats.trafficVariantDetails += 8;
  stats.vehicleDetails += 8;
  return group;
}

function addVehicleDamageMarks(group) {
  group.userData.airbags ??= [];
  group.userData.fluidLeaks ??= [];
  group.userData.crashDebris ??= [];
  group.userData.crashWarnings ??= [];
  group.userData.engineFires ??= [];
  const scrapeMaterial = new THREE.MeshBasicMaterial({
    color: 0x1b1d1e,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const crackMaterial = new THREE.MeshBasicMaterial({
    color: 0xe8f6ff,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
  const bentMetalMaterial = new THREE.MeshStandardMaterial({
    color: 0x2b3032,
    roughness: 0.62,
    metalness: 0.24,
  });
  const brokenLightMaterial = new THREE.MeshBasicMaterial({
    color: 0x050708,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  });
  const shardMaterial = new THREE.MeshBasicMaterial({
    color: 0xb9efff,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const airbagMaterial = new THREE.MeshStandardMaterial({
    color: 0xf5f1e8,
    roughness: 0.92,
    metalness: 0,
    transparent: true,
    opacity: 0.94,
  });
  const coolantLeakMaterial = new THREE.MeshBasicMaterial({
    color: 0x6fdc87,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const oilLeakMaterial = new THREE.MeshBasicMaterial({
    color: 0x17110b,
    transparent: true,
    opacity: 0.64,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const safetyGlassMaterial = new THREE.MeshBasicMaterial({
    color: 0xc3f4ff,
    transparent: true,
    opacity: 0.72,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const amberLensMaterial = new THREE.MeshBasicMaterial({
    color: 0xffb336,
    transparent: true,
    opacity: 0.78,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const plasticDebrisMaterial = new THREE.MeshBasicMaterial({
    color: 0x2d373c,
    transparent: true,
    opacity: 0.9,
    depthTest: false,
    depthWrite: false,
  });
  const paintedMetalDebrisMaterial = new THREE.MeshBasicMaterial({
    color: 0xa42620,
    transparent: true,
    opacity: 0.88,
    depthTest: false,
    depthWrite: false,
  });
  const warningTriangleMaterial = new THREE.MeshBasicMaterial({
    color: 0xff5338,
    transparent: true,
    opacity: 0.96,
    depthTest: false,
    depthWrite: false,
  });
  const warningTriangleReflectorMaterial = new THREE.MeshBasicMaterial({
    color: 0xffe88a,
    transparent: true,
    opacity: 0.9,
    depthTest: false,
    depthWrite: false,
  });
  const flareCoreMaterial = new THREE.MeshBasicMaterial({
    color: 0xff5b25,
    transparent: true,
    opacity: 0.98,
    depthTest: false,
    depthWrite: false,
  });
  const flareGlowMaterial = new THREE.MeshBasicMaterial({
    color: 0xff7836,
    transparent: true,
    opacity: 0.42,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const engineFireOuterMaterial = new THREE.MeshBasicMaterial({
    color: 0xff4a1f,
    transparent: true,
    opacity: 0.78,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const engineFireInnerMaterial = new THREE.MeshBasicMaterial({
    color: 0xffe07a,
    transparent: true,
    opacity: 0.92,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const makeWarningTriangle = () => {
    const tri = new THREE.Group();
    const barGeometry = new THREE.BoxGeometry(0.5, 0.055, 0.04);
    const base = new THREE.Mesh(barGeometry, warningTriangleMaterial.clone());
    base.position.set(0, 0.03, 0);
    tri.add(base);
    const left = new THREE.Mesh(barGeometry, warningTriangleMaterial.clone());
    left.position.set(-0.17, 0.24, 0);
    left.rotation.z = 1.02;
    tri.add(left);
    const right = new THREE.Mesh(barGeometry, warningTriangleMaterial.clone());
    right.position.set(0.17, 0.24, 0);
    right.rotation.z = -1.02;
    tri.add(right);
    const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.045), warningTriangleReflectorMaterial.clone());
    reflector.position.set(0, 0.18, 0.01);
    tri.add(reflector);
    return tri;
  };
  const makeRoadFlare = () => {
    const flare = new THREE.Group();
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 24), flareGlowMaterial.clone());
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.005;
    flare.add(glow);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 10), flareCoreMaterial.clone());
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.045;
    flare.add(body);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), flareCoreMaterial.clone());
    spark.position.set(0.23, 0.07, 0);
    flare.add(spark);
    return flare;
  };
  const makeEngineFire = () => {
    const fire = new THREE.Group();
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 10), engineFireOuterMaterial.clone());
    glow.scale.set(1.25, 0.28, 0.75);
    glow.position.set(0, 0.06, 0);
    fire.add(glow);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 9), engineFireOuterMaterial.clone());
    outer.position.set(-0.07, 0.28, 0.02);
    outer.rotation.z = -0.18;
    fire.add(outer);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.46, 9), engineFireInnerMaterial.clone());
    inner.position.set(0.06, 0.24, -0.05);
    inner.rotation.z = 0.12;
    fire.add(inner);
    const tongue = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 8), engineFireInnerMaterial.clone());
    tongue.position.set(0.16, 0.2, 0.08);
    tongue.rotation.z = 0.28;
    fire.add(tongue);
    return fire;
  };
  const marks = [
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 1.35), scrapeMaterial.clone()),
      position: [0.42, 0.58, 1.18],
      rotation: [0, 0, 0.5],
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 1.0), scrapeMaterial.clone()),
      position: [-0.44, 0.59, 1.02],
      rotation: [0, 0, -0.32],
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.38, 0.95), scrapeMaterial.clone()),
      position: [1.31, 0.38, 0.12],
      rotation: [0, 0, 0],
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.8), scrapeMaterial.clone()),
      position: [-1.31, 0.36, -0.65],
      rotation: [0, 0, 0],
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.02, 0.74), crackMaterial.clone()),
      position: [0.08, 1.28, 0.72],
      rotation: [-0.22, 0.05, 0.62],
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.02, 0.52), crackMaterial.clone()),
      position: [-0.24, 1.23, 0.72],
      rotation: [-0.22, -0.05, -0.7],
    },
  ];
  for (const mark of marks) {
    mark.mesh.position.set(...mark.position);
    mark.mesh.rotation.set(...mark.rotation);
    mark.mesh.visible = false;
    group.add(mark.mesh);
    group.userData.damageMarks.push(mark.mesh);
  }

  const extras = [
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.035, 0.62), bentMetalMaterial.clone()),
      position: [0, 0.58, 1.32],
      rotation: [0.02, 0, 0.12],
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.16, 0.12), bentMetalMaterial.clone()),
      position: [0, -0.11, 2.27],
      rotation: [0.32, 0, 0],
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.04), brokenLightMaterial.clone()),
      position: [-0.62, 0.23, 2.235],
      rotation: [0, 0, -0.12],
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.04), brokenLightMaterial.clone()),
      position: [0.62, 0.23, 2.235],
      rotation: [0, 0, 0.12],
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.018, 0.46), shardMaterial.clone()),
      position: [-0.28, 0.67, 1.42],
      rotation: [0.1, 0.32, 0.8],
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.38), shardMaterial.clone()),
      position: [0.18, 0.69, 1.56],
      rotation: [0.08, -0.26, -0.62],
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.018, 0.3), shardMaterial.clone()),
      position: [0.42, 0.64, 1.22],
      rotation: [0.02, 0.18, 1.05],
    },
    {
      mesh: new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10), airbagMaterial.clone()),
      position: [-0.34, 0.95, 0.88],
      rotation: [-0.24, 0.08, -0.06],
      scale: [1.28, 0.78, 0.52],
      airbag: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 10), airbagMaterial.clone()),
      position: [0.34, 0.95, 0.84],
      rotation: [-0.2, -0.08, 0.04],
      scale: [1.18, 0.74, 0.5],
      airbag: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 9), airbagMaterial.clone()),
      position: [-0.86, 0.96, -0.18],
      rotation: [0.08, 0.18, 0.12],
      scale: [0.42, 0.86, 1.35],
      airbag: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 9), airbagMaterial.clone()),
      position: [0.86, 0.96, -0.18],
      rotation: [0.08, -0.18, -0.12],
      scale: [0.42, 0.86, 1.35],
      airbag: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.CircleGeometry(0.56, 28), oilLeakMaterial.clone()),
      position: [-0.38, -0.69, 1.62],
      rotation: [-Math.PI / 2, 0, 0.18],
      scale: [1.55, 0.72, 1],
      fluidLeak: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.CircleGeometry(0.44, 24), coolantLeakMaterial.clone()),
      position: [0.44, -0.685, 1.38],
      rotation: [-Math.PI / 2, 0, -0.2],
      scale: [1.15, 0.55, 1],
      fluidLeak: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.CircleGeometry(0.24, 18), coolantLeakMaterial.clone()),
      position: [0.08, -0.682, 0.88],
      rotation: [-Math.PI / 2, 0, 0.35],
      scale: [1.4, 0.48, 1],
      fluidLeak: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.CircleGeometry(0.18, 3), safetyGlassMaterial.clone()),
      position: [0.12, -0.58, 1.26],
      rotation: [-Math.PI / 2, 0, 0.48],
      scale: [1.85, 0.68, 1],
      crashDebris: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.CircleGeometry(0.16, 3), safetyGlassMaterial.clone()),
      position: [-0.32, -0.58, 1.68],
      rotation: [-Math.PI / 2, 0, -0.16],
      scale: [1.75, 0.72, 1],
      crashDebris: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.CircleGeometry(0.15, 3), safetyGlassMaterial.clone()),
      position: [-0.62, -0.58, 1.18],
      rotation: [-Math.PI / 2, 0, 0.9],
      scale: [1.7, 0.62, 1],
      crashDebris: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.CircleGeometry(0.14, 3), safetyGlassMaterial.clone()),
      position: [0.46, -0.58, 0.98],
      rotation: [-Math.PI / 2, 0, -0.72],
      scale: [1.8, 0.64, 1],
      crashDebris: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.CircleGeometry(0.2, 4), amberLensMaterial.clone()),
      position: [-0.72, -0.575, 1.82],
      rotation: [-Math.PI / 2, 0, 0.2],
      scale: [1.85, 0.6, 1],
      crashDebris: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.CircleGeometry(0.17, 4), amberLensMaterial.clone()),
      position: [0.3, -0.575, 1.72],
      rotation: [-Math.PI / 2, 0, -0.48],
      scale: [1.65, 0.64, 1],
      crashDebris: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.045, 0.18), plasticDebrisMaterial.clone()),
      position: [-0.12, -0.555, 0.74],
      rotation: [0.02, 0.42, -0.05],
      crashDebris: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.045, 0.22), plasticDebrisMaterial.clone()),
      position: [-0.58, -0.555, 1.52],
      rotation: [-0.02, -0.28, 0.06],
      crashDebris: true,
    },
    {
      mesh: new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.22), paintedMetalDebrisMaterial.clone()),
      position: [0.28, -0.55, 1.28],
      rotation: [0.03, 0.08, -0.12],
      crashDebris: true,
    },
    {
      mesh: makeWarningTriangle(),
      position: [-0.95, -0.66, 2.24],
      rotation: [0, -0.24, 0],
      crashWarning: true,
    },
    {
      mesh: makeWarningTriangle(),
      position: [0.68, -0.66, 1.66],
      rotation: [0, 0.32, 0],
      crashWarning: true,
    },
    {
      mesh: makeRoadFlare(),
      position: [-0.42, -0.66, 2.46],
      rotation: [0, 0.42, 0],
      crashWarning: true,
    },
    {
      mesh: makeRoadFlare(),
      position: [0.78, -0.66, 0.94],
      rotation: [0, -0.26, 0],
      crashWarning: true,
    },
    {
      mesh: makeRoadFlare(),
      position: [-0.2, -0.66, 1.34],
      rotation: [0, 1.12, 0],
      crashWarning: true,
    },
    {
      mesh: makeEngineFire(),
      position: [0.02, 0.6, 1.58],
      rotation: [0, 0.08, 0],
      engineFire: true,
      criticalOnly: true,
    },
  ];
  for (const extra of extras) {
    extra.mesh.position.set(...extra.position);
    extra.mesh.rotation.set(...extra.rotation);
    if (extra.scale) extra.mesh.scale.set(...extra.scale);
    extra.mesh.visible = false;
    extra.mesh.userData.criticalOnly = Boolean(extra.criticalOnly);
    extra.mesh.castShadow = true;
    group.add(extra.mesh);
    group.userData.damageExtras.push(extra.mesh);
    if (extra.airbag) {
      group.userData.airbags.push(extra.mesh);
      stats.vehicleAirbagDetails += 1;
    }
    if (extra.fluidLeak) {
      extra.mesh.renderOrder = 8;
      group.userData.fluidLeaks.push(extra.mesh);
      stats.vehicleFluidLeakDetails += 1;
    }
    if (extra.crashDebris) {
      extra.mesh.renderOrder = 20;
      extra.mesh.material.depthTest = false;
      extra.mesh.material.depthWrite = false;
      group.userData.crashDebris.push(extra.mesh);
      stats.vehicleCrashDebrisDetails += 1;
    }
    if (extra.crashWarning) {
      extra.mesh.renderOrder = 21;
      group.userData.crashWarnings.push(extra.mesh);
      stats.vehicleCrashWarningDetails += 1;
    }
    if (extra.engineFire) {
      extra.mesh.renderOrder = 22;
      group.userData.engineFires.push(extra.mesh);
      stats.vehicleEngineFireDetails += 1;
    }
    stats.vehicleDamageExtraDetails += 1;
  }
}

function createPoliceUnit(spawnPosition) {
  const body = new CANNON.Body({
    mass: 1100,
    material: vehicleMaterial,
    linearDamping: 0.18,
    angularDamping: 0.85,
  });
  body.addShape(new CANNON.Box(new CANNON.Vec3(1.25, 0.45, 2.15)));
  body.position.set(spawnPosition.x, 0.72, spawnPosition.z);
  body.userData = { type: "policeVehicle" };
  world.addBody(body);

  const group = createCarVisual(palette.police);
  addPoliceVehicleLivery(group);
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.14, 0.24),
    new THREE.MeshStandardMaterial({
      color: 0xcf2e2e,
      emissive: 0x460000,
      roughness: 0.2,
    }),
  );
  roof.position.set(-0.26, 1.34, -0.18);
  group.add(roof);

  const blueRoof = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.14, 0.24),
    new THREE.MeshStandardMaterial({
      color: 0x2d72ff,
      emissive: 0x092d7c,
      roughness: 0.2,
    }),
  );
  blueRoof.position.set(0.26, 1.34, -0.18);
  group.add(blueRoof);

  const lightbarBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.08, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x111820, roughness: 0.45, metalness: 0.2 }),
  );
  lightbarBase.position.set(0, 1.27, -0.18);
  group.add(lightbarBase);

  const redGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 16, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: 0.08, depthWrite: false }),
  );
  redGlow.position.set(-0.26, 1.39, -0.18);
  redGlow.scale.set(1.55, 0.35, 1.1);
  group.add(redGlow);

  const blueGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 16, 8),
    new THREE.MeshBasicMaterial({ color: 0x3d82ff, transparent: true, opacity: 0.08, depthWrite: false }),
  );
  blueGlow.position.set(0.26, 1.39, -0.18);
  blueGlow.scale.set(1.55, 0.35, 1.1);
  group.add(blueGlow);

  const reflectionMaterial = (color) =>
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  const redReflection = new THREE.Mesh(new THREE.CircleGeometry(1.25, 30), reflectionMaterial(0xff2727));
  redReflection.position.set(-0.58, -0.57, -0.62);
  redReflection.rotation.x = -Math.PI / 2;
  redReflection.scale.set(1.85, 0.72, 1);
  redReflection.visible = false;
  group.add(redReflection);
  const blueReflection = new THREE.Mesh(new THREE.CircleGeometry(1.25, 30), reflectionMaterial(0x347dff));
  blueReflection.position.set(0.58, -0.565, -0.62);
  blueReflection.rotation.x = -Math.PI / 2;
  blueReflection.scale.set(1.85, 0.72, 1);
  blueReflection.visible = false;
  group.add(blueReflection);
  const policeSpotlights = addPoliceSpotlightEffects(group);
  stats.policeDetails += 7;
  stats.policeReflectionDetails += 2;
  scene.add(group);

  const unit = {
    body,
    group,
    heading: 0,
    lastFineAt: -5,
    disabled: false,
    sirenLights: [roof, blueRoof],
    sirenGlows: [redGlow, blueGlow],
    sirenReflections: [redReflection, blueReflection],
    policeSpotlights,
    sirenPhase: range(0, Math.PI * 2),
  };
  policeUnits.push(unit);
  dynamicVisuals.push(unit);
  return unit;
}

function addPoliceSpotlightEffects(group) {
  const effects = [];
  const beamMaterial = new THREE.MeshBasicMaterial({
    color: 0xf7f3cf,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const poolMaterial = new THREE.MeshBasicMaterial({
    color: 0xf6efbd,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 5.8), beamMaterial.clone());
    beam.position.set(side * 1.03, 0.46, 3.25);
    beam.rotation.x = -0.82;
    beam.rotation.z = side * 0.08;
    beam.visible = false;
    group.add(beam);

    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.05, 32), poolMaterial.clone());
    pool.position.set(side * 0.94, -0.555, 5.45);
    pool.rotation.x = -Math.PI / 2;
    pool.scale.set(0.58, 2.75, 1);
    pool.visible = false;
    group.add(pool);

    effects.push({ beam, pool, phase: range(0, Math.PI * 2) });
    stats.policeSpotlightDetails += 2;
  }
  return effects;
}

function createPedestrian(x, z) {
  const body = new CANNON.Body({
    mass: 3,
    material: groundMaterial,
    linearDamping: 0.65,
    angularDamping: 0.9,
  });
  body.addShape(new CANNON.Sphere(0.42));
  body.position.set(x, 0.46, z);
  body.userData = { type: "pedestrian", ped: null };
  world.addBody(body);

  const group = new THREE.Group();
  const clothingColors = [0x2b3133, 0x245c68, 0x6b3f48, 0x3f5f35, 0x8a6a35, 0x2f4672];
  const skinColors = [0xc9956b, 0x8f5b3d, 0xe0b184, 0x6b432f];
  const clothing = clothingColors[Math.floor(range(0, clothingColors.length))];
  const skin = skinColors[Math.floor(range(0, skinColors.length))];
  const shirtMaterial = new THREE.MeshStandardMaterial({ color: clothing, roughness: 0.76 });
  const skinMaterial = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.7 });
  const pantsMaterial = new THREE.MeshStandardMaterial({
    color: rng() > 0.5 ? 0x202527 : 0x273341,
    roughness: 0.82,
  });
  const bodyMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 1.05, 10),
    shirtMaterial,
  );
  bodyMesh.position.y = 0.62;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 8),
    skinMaterial,
  );
  head.position.y = 1.28;
  head.castShadow = true;
  group.add(head);

  const limbs = {
    arms: [],
    legs: [],
  };
  let accessoryDetails = 0;
  for (const xOffset of [-0.28, 0.28]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.12), shirtMaterial);
    arm.position.set(xOffset, 0.68, 0.02);
    arm.castShadow = true;
    group.add(arm);
    limbs.arms.push(arm);

    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), pantsMaterial);
    leg.position.set(xOffset * 0.48, 0.1, 0.02);
    leg.castShadow = true;
    group.add(leg);
    limbs.legs.push(leg);
  }

  if (rng() > 0.58) {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.44, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x3a2b22, roughness: 0.86 }),
    );
    bag.position.set(-0.32, 0.68, -0.18);
    bag.castShadow = true;
    group.add(bag);
    for (const strapX of [-0.16, 0.16]) {
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(0.045, 0.54, 0.035),
        new THREE.MeshStandardMaterial({ color: 0x171311, roughness: 0.8 }),
      );
      strap.position.set(strapX, 0.72, 0.31);
      group.add(strap);
    }
    accessoryDetails += 3;
  }

  if (rng() > 0.7) {
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.23, 0.2, 0.1, 12),
      new THREE.MeshStandardMaterial({ color: 0x171b1c, roughness: 0.72 }),
    );
    hat.position.y = 1.48;
    hat.castShadow = true;
    group.add(hat);
    accessoryDetails += 1;
  }

  if (rng() > 0.5) {
    const phone = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.16, 0.025),
      new THREE.MeshStandardMaterial({ color: 0x111719, roughness: 0.36, metalness: 0.12 }),
    );
    phone.position.set(0.38, 0.62, 0.13);
    phone.rotation.set(0.2, 0.15, -0.32);
    group.add(phone);

    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.1, 0.012),
      new THREE.MeshStandardMaterial({
        color: 0x8cecff,
        emissive: 0x287d8c,
        emissiveIntensity: 0.5,
        roughness: 0.18,
      }),
    );
    screen.position.set(0.38, 0.62, 0.148);
    screen.rotation.copy(phone.rotation);
    group.add(screen);
    accessoryDetails += 2;
  } else {
    const headphoneMaterial = new THREE.MeshStandardMaterial({ color: 0x14191b, roughness: 0.48, metalness: 0.08 });
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.045), headphoneMaterial);
    band.position.set(0, 1.47, 0);
    group.add(band);
    for (const side of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.08), headphoneMaterial);
      pad.position.set(side * 0.24, 1.3, 0);
      group.add(pad);
    }
    accessoryDetails += 3;
  }

  const umbrellaColors = [0xf05e9b, 0x4fc3e6, 0xd6a13d, 0x355f86, 0x2f6b52];
  const umbrella = createUmbrellaVisual(umbrellaColors[Math.floor(range(0, umbrellaColors.length))]);
  umbrella.visible = false;
  group.add(umbrella);
  accessoryDetails += 8;
  stats.umbrellaDetails += 8;

  stats.pedestrianAccessoryDetails += accessoryDetails;
  stats.pedestrianDetails += 6 + accessoryDetails;

  scene.add(group);
  const walkMode = rng() > 0.32 ? "sidewalk" : "wander";
  const ped = {
    body,
    group,
    limbs,
    walkPhase: range(0, Math.PI * 2),
    direction: new THREE.Vector3(range(-1, 1), 0, range(-1, 1)).normalize(),
    nextTurn: range(0.5, 4),
    downed: false,
    hitCooldown: 0,
    umbrella,
    walkMode,
    baseWalkMode: walkMode,
    panicTimer: 0,
    waitTimer: 0,
    routeAxis: rng() > 0.5 ? "x" : "z",
  };
  body.userData.ped = ped;
  return ped;
}

function createUmbrellaVisual(color) {
  const group = new THREE.Group();
  const canopyMaterial = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.42,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const ribMaterial = new THREE.MeshStandardMaterial({ color: 0x273034, roughness: 0.5, metalness: 0.16 });
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.34, 24, 1, true), canopyMaterial);
  canopy.position.set(0.2, 1.74, 0.02);
  canopy.castShadow = true;
  group.add(canopy);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 6), canopyMaterial);
  cap.position.set(0.2, 1.94, 0.02);
  group.add(cap);

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.04, 8), ribMaterial);
  handle.position.set(0.2, 1.22, 0.02);
  handle.castShadow = true;
  group.add(handle);

  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.025, 0.025), ribMaterial);
    rib.position.set(0.2 + Math.cos(angle) * 0.26, 1.69, 0.02 + Math.sin(angle) * 0.26);
    rib.rotation.y = -angle;
    group.add(rib);
  }

  return group;
}

function createHelicopterVisual() {
  const group = new THREE.Group();
  group.userData.navLights = [];
  const mat = new THREE.MeshStandardMaterial({ color: 0x3a6b72, roughness: 0.55, metalness: 0.08 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111a1f, roughness: 0.42 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.8, 2.1, 6, 12), mat);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  group.add(body);

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.65, 18, 10), dark);
  cockpit.position.z = 1.05;
  cockpit.scale.set(1.05, 0.72, 0.82);
  cockpit.castShadow = true;
  group.add(cockpit);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 2.7), mat);
  tail.position.z = -2.3;
  tail.castShadow = true;
  group.add(tail);

  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x20282c, roughness: 0.55 });
  const rotor = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.06, 0.16), rotorMat);
  rotor.position.y = 1.0;
  rotor.name = "mainRotor";
  group.add(rotor);

  const rotorBlur = new THREE.Mesh(
    new THREE.CircleGeometry(2.65, 42),
    new THREE.MeshBasicMaterial({
      color: 0xd8e3df,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  rotorBlur.position.y = 1.02;
  rotorBlur.rotation.x = -Math.PI / 2;
  rotorBlur.name = "mainRotorBlur";
  group.add(rotorBlur);

  const tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.1, 0.08), rotorMat);
  tailRotor.position.set(0, 0.22, -3.75);
  tailRotor.name = "tailRotor";
  group.add(tailRotor);

  const skidMat = new THREE.MeshStandardMaterial({ color: 0x20282a, roughness: 0.55, metalness: 0.18 });
  for (const x of [-0.62, 0.62]) {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 2.55), skidMat);
    skid.position.set(x, -0.72, -0.2);
    skid.castShadow = true;
    group.add(skid);

    for (const z of [-0.95, 0.65]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.08), skidMat);
      strut.position.set(x, -0.28, z);
      strut.castShadow = true;
      group.add(strut);
      stats.aircraftDetails += 1;
    }
    stats.aircraftDetails += 1;
  }

  const addHeliNavLight = ({ color, position, scale = 1 }) => {
    const nav = new THREE.Mesh(
      new THREE.SphereGeometry(0.095 * scale, 8, 6),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.5, roughness: 0.2 }),
    );
    nav.position.set(...position);
    group.add(nav);
    group.userData.navLights.push(nav);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.28 * scale, 10, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false }),
    );
    glow.position.set(...position);
    group.add(glow);
    group.userData.navLights.push(glow);
    stats.heliNavLightDetails += 2;
    stats.aircraftDetails += 2;
  };

  addHeliNavLight({ color: 0xff3b2f, position: [-0.82, 0.08, 0.6], scale: 1.05 });
  addHeliNavLight({ color: 0x52f06a, position: [0.82, 0.08, 0.6], scale: 1.05 });
  addHeliNavLight({ color: 0xffffff, position: [0, 0.26, -3.78], scale: 0.9 });
  addHeliNavLight({ color: 0xfff0b8, position: [0, -0.42, 1.05], scale: 0.95 });
  stats.aircraftDetails += 1;

  return group;
}

function createPoliceHelicopterVisual() {
  const group = createHelicopterVisual();
  group.visible = false;
  group.scale.setScalar(0.92);
  group.userData.policeHeliLights = [];
  group.traverse((child) => {
    if (child.material?.color) {
      child.material = child.material.clone();
      child.material.color.setHex(0x1e355f);
      if (child.material.emissive) child.material.emissive.setHex(0x071021);
    }
  });

  const addPoliceHeliLight = ({ color, position, scale = 1, flash = false, phase = 0 }) => {
    const coreMaterial = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: flash ? 2.4 : 1.45,
      roughness: 0.16,
    });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.105 * scale, 10, 8), coreMaterial);
    core.position.set(...position);
    core.renderOrder = 8;
    group.add(core);

    const glowMaterial = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: flash ? 0.42 : 0.3,
      depthWrite: false,
    });
    glowMaterial.userData.baseOpacity = flash ? 0.42 : 0.3;
    const glow = new THREE.Mesh(new THREE.SphereGeometry((flash ? 0.52 : 0.38) * scale, 12, 8), glowMaterial);
    glow.position.set(...position);
    glow.renderOrder = 8;
    group.add(glow);

    group.userData.policeHeliLights.push({ core, glow, flash, phase });
    stats.policeHeliLightDetails += 2;
  };

  addPoliceHeliLight({ color: 0xff3b2f, position: [-0.82, 0.13, 0.58], scale: 1.1 });
  addPoliceHeliLight({ color: 0x52f06a, position: [0.82, 0.13, 0.58], scale: 1.1 });
  addPoliceHeliLight({ color: 0xffffff, position: [0, 0.3, -3.8], scale: 0.95 });
  addPoliceHeliLight({ color: 0xfff0b8, position: [0, -0.48, 1.05], scale: 1.05 });
  addPoliceHeliLight({ color: 0x3f7cff, position: [-0.26, 1.08, 0.08], scale: 1.25, flash: true, phase: 0 });
  addPoliceHeliLight({ color: 0xff2f35, position: [0.26, 1.08, 0.08], scale: 1.25, flash: true, phase: Math.PI });

  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(5.2, 22, 28, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfff1b6,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beam.position.y = -11;
  group.add(beam);

  const groundSpot = new THREE.Group();
  groundSpot.visible = false;
  groundSpot.renderOrder = 7;
  const searchlightMaterials = [];

  const spotMaterial = new THREE.MeshBasicMaterial({
    color: 0xfff0b2,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  spotMaterial.userData.baseOpacity = 0.32;
  searchlightMaterials.push(spotMaterial);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(6.3, 48), spotMaterial);
  spot.rotation.x = -Math.PI / 2;
  spot.position.y = 0.055;
  spot.name = "policeSearchlightDisc";
  groundSpot.add(spot);

  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0xfff6d4,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  ringMaterial.userData.baseOpacity = 0.6;
  searchlightMaterials.push(ringMaterial);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(6.35, 0.07, 8, 72), ringMaterial);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.07;
  ring.name = "policeSearchlightRim";
  groundSpot.add(ring);

  for (let i = 0; i < 3; i += 1) {
    const streakMaterial = new THREE.MeshBasicMaterial({
      color: 0xfff7dc,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    streakMaterial.userData.baseOpacity = 0.18;
    searchlightMaterials.push(streakMaterial);
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(8.5 - i * 1.2, 0.36), streakMaterial);
    streak.rotation.x = -Math.PI / 2;
    streak.rotation.z = i * 0.72;
    streak.position.set(Math.cos(i * 2.1) * 1.1, 0.075 + i * 0.004, Math.sin(i * 2.1) * 1.1);
    groundSpot.add(streak);
  }

  stats.heliSearchlightDetails += 5;
  return {
    group,
    beam,
    groundSpot,
    searchlightMaterials,
    orbit: range(0, Math.PI * 2),
  };
}

function createPlaneVisual() {
  const group = new THREE.Group();
  group.userData.navLights = [];
  const mat = new THREE.MeshStandardMaterial({ color: 0xd3d7cc, roughness: 0.42, metalness: 0.1 });
  const stripe = new THREE.MeshStandardMaterial({ color: 0xbf4238, roughness: 0.5 });

  const fuselage = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 4.5, 8, 14), mat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.castShadow = true;
  group.add(fuselage);

  const wing = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.12, 0.92), mat);
  wing.position.z = -0.2;
  wing.castShadow = true;
  group.add(wing);

  const tail = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.55), stripe);
  tail.position.z = -2.65;
  tail.castShadow = true;
  group.add(tail);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.55), stripe);
  fin.position.set(0, 0.55, -2.9);
  fin.castShadow = true;
  group.add(fin);

  const glass = new THREE.MeshStandardMaterial({
    color: 0x6ea8b8,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.7,
  });
  for (const z of [0.85, 0.25, -0.35]) {
    const window = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.34), glass);
    window.position.set(-0.56, 0.26, z);
    group.add(window);
    const opposite = window.clone();
    opposite.position.x = 0.56;
    group.add(opposite);
    stats.aircraftDetails += 2;
  }

  const propeller = new THREE.Group();
  propeller.name = "propeller";
  propeller.position.set(0, 0, 2.75);
  const propMat = new THREE.MeshStandardMaterial({ color: 0x202529, roughness: 0.48, metalness: 0.22 });
  const propA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.55, 0.08), propMat);
  const propB = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 0.08), propMat);
  propA.castShadow = true;
  propB.castShadow = true;
  propeller.add(propA, propB);
  group.add(propeller);

  const gearMat = new THREE.MeshStandardMaterial({ color: 0x171d1f, roughness: 0.62, metalness: 0.18 });
  for (const [x, z] of [
    [-0.82, -0.35],
    [0.82, -0.35],
    [0, 1.55],
  ]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12), gearMat);
    wheel.position.set(x, -0.58, z);
    wheel.rotation.z = Math.PI / 2;
    wheel.castShadow = true;
    group.add(wheel);
    stats.aircraftDetails += 1;
  }

  const landingLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 6),
    new THREE.MeshStandardMaterial({ color: 0xfff4c8, emissive: 0xffd88a, emissiveIntensity: 1.4, roughness: 0.18 }),
  );
  landingLight.position.set(0, -0.08, 2.48);
  group.add(landingLight);
  stats.aircraftDetails += 4;

  const addPlaneNavLight = ({ color, position, scale = 1 }) => {
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.13 * scale, 10, 8),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.8, roughness: 0.16 }),
    );
    core.position.set(...position);
    group.add(core);
    group.userData.navLights.push(core);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.42 * scale, 12, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.38, depthTest: false, depthWrite: false }),
    );
    glow.position.set(...position);
    group.add(glow);
    group.userData.navLights.push(glow);
    stats.planeNavLightDetails += 2;
    stats.aircraftDetails += 2;
  };

  addPlaneNavLight({ color: 0xff2e2e, position: [-3.32, 0.06, -0.22], scale: 1.1 });
  addPlaneNavLight({ color: 0x4dff68, position: [3.32, 0.06, -0.22], scale: 1.1 });
  addPlaneNavLight({ color: 0xffffff, position: [0, 0.7, -3.08], scale: 0.9 });
  addPlaneNavLight({ color: 0xfff0b8, position: [0, -0.12, 2.58], scale: 0.85 });

  return group;
}

function createBuilding({
  size,
  position,
  color,
  roughness = 0.8,
  castShadow = false,
  receiveShadow = false,
  tag = "building",
}) {
  const result = createStaticBox({
    size,
    position,
    color,
    roughness,
    castShadow,
    receiveShadow,
    tag,
  });
  stats.buildings += 1;

  const [width, height, depth] = size;
  const litChance = height > 20 ? 0.38 : 0.24;
  const floors = clamp(Math.floor(height / 3.4), 1, 11);
  const columnsFront = clamp(Math.floor(width / 2.7), 2, 5);
  const columnsSide = clamp(Math.floor(depth / 2.7), 2, 5);
  const baseY = position[1] - height / 2;

  addWindowGrid({
    parent: result.mesh,
    face: "front",
    columns: columnsFront,
    floors,
    width,
    height,
    depth,
    baseY,
    litChance,
  });
  addWindowGrid({
    parent: result.mesh,
    face: "back",
    columns: columnsFront,
    floors,
    width,
    height,
    depth,
    baseY,
    litChance,
  });
  addWindowGrid({
    parent: result.mesh,
    face: "left",
    columns: columnsSide,
    floors,
    width,
    height,
    depth,
    baseY,
    litChance,
  });
  addWindowGrid({
    parent: result.mesh,
    face: "right",
    columns: columnsSide,
    floors,
    width,
    height,
    depth,
    baseY,
    litChance,
  });

  addFacadeDetails(result.mesh, width, height, depth);

  if (height > 30 && rng() > 0.45) {
    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, range(3, 8), 8),
      materials.neonCyan,
    );
    antenna.position.set(0, height / 2 + antenna.geometry.parameters.height / 2, 0);
    result.mesh.add(antenna);
    stats.roofDetails += 1;
  }
  addRoofDetails(result.mesh, width, height, depth);
  buildingFacades.push({
    mesh: result.mesh,
    width,
    height,
    depth,
    position: new THREE.Vector3(position[0], position[1], position[2]),
  });

  return result;
}

function addFacadeDetails(parent, width, height, depth) {
  const trim = new THREE.MeshStandardMaterial({ color: 0xd4c79b, roughness: 0.72 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x161b1d, roughness: 0.58, metalness: 0.08 });
  const rail = new THREE.MeshStandardMaterial({ color: 0x20292b, roughness: 0.54, metalness: 0.22 });
  const acMaterial = new THREE.MeshStandardMaterial({ color: 0xaeb7b8, roughness: 0.58, metalness: 0.1 });
  const grillMaterial = new THREE.MeshStandardMaterial({ color: 0x374044, roughness: 0.5, metalness: 0.12 });
  const baseY = -height / 2;
  const frontZ = depth / 2 + 0.045;

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.15, 0.08), dark);
  door.position.set(-width * 0.24, baseY + 1.1, frontZ);
  parent.add(door);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.72), trim);
  awning.position.set(-width * 0.24, baseY + 2.35, frontZ + 0.28);
  awning.castShadow = true;
  parent.add(awning);

  for (const y of [baseY + 0.28, height / 2 - 0.3]) {
    const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(width + 0.18, 0.18, 0.12), trim);
    frontTrim.position.set(0, y, frontZ);
    parent.add(frontTrim);
    const backTrim = frontTrim.clone();
    backTrim.position.z = -frontZ;
    parent.add(backTrim);
    stats.facadeDetails += 2;
  }

  if (height > 17) {
    const sideX = width / 2 + 0.08;
    const levels = clamp(Math.floor(height / 7), 2, 5);
    for (let i = 0; i < levels; i += 1) {
      const y = baseY + 4.4 + i * 4.7;
      if (y > height / 2 - 1.8) continue;
      const platform = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.09, 2.2), rail);
      platform.position.set(sideX, y, 0);
      platform.castShadow = true;
      parent.add(platform);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 2.25), rail);
      guard.position.set(sideX + 0.44, y + 0.34, 0);
      parent.add(guard);
      stats.facadeDetails += 2;
    }
  }

  if (height > 14) {
    const balconyLevels = clamp(Math.floor(height / 11), 1, 3);
    for (let i = 0; i < balconyLevels; i += 1) {
      const y = baseY + 4.6 + i * 5.8;
      if (y > height / 2 - 2.2) continue;
      const x = (i % 2 === 0 ? 1 : -1) * width * 0.22;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.08, 0.68), rail);
      deck.position.set(x, y, frontZ + 0.32);
      deck.castShadow = true;
      parent.add(deck);

      const frontRail = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.38, 0.055), rail);
      frontRail.position.set(x, y + 0.25, frontZ + 0.68);
      parent.add(frontRail);

      for (const side of [-1, 1]) {
        const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.56), rail);
        sideRail.position.set(x + side * 0.68, y + 0.24, frontZ + 0.42);
        parent.add(sideRail);
      }

      stats.facadeFixtureDetails += 4;
      stats.facadeDetails += 4;
    }
  }

  if (height > 9) {
    const acLevels = clamp(Math.floor(height / 8), 1, 3);
    for (let i = 0; i < acLevels; i += 1) {
      const y = baseY + 3.2 + i * 4.2;
      if (y > height / 2 - 1.6) continue;
      const x = (i % 2 === 0 ? -1 : 1) * width * 0.32;
      const unit = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.32, 0.24), acMaterial);
      unit.position.set(x, y, frontZ + 0.12);
      unit.castShadow = true;
      parent.add(unit);

      const grill = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.17, 0.035), grillMaterial);
      grill.position.set(x, y, frontZ + 0.255);
      parent.add(grill);

      stats.facadeFixtureDetails += 2;
      stats.facadeDetails += 2;
    }
  }

  stats.facadeDetails += 2;
}

function addRoofDetails(parent, width, height, depth) {
  const roofY = height / 2 + 0.16;
  const metal = new THREE.MeshStandardMaterial({ color: 0x798486, roughness: 0.62, metalness: 0.18 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x343d40, roughness: 0.68, metalness: 0.12 });
  const detailCount = clamp(Math.floor((width * depth) / 95), 1, 4);
  for (let i = 0; i < detailCount; i += 1) {
    const unit = new THREE.Mesh(new THREE.BoxGeometry(range(1.2, 2.8), 0.32, range(1.0, 2.2)), metal);
    unit.position.set(range(-width * 0.3, width * 0.3), roofY, range(-depth * 0.3, depth * 0.3));
    unit.castShadow = true;
    parent.add(unit);
    stats.roofDetails += 1;

    if (rng() > 0.45) {
      const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, range(0.55, 1.2), 10), darkMetal);
      vent.position.set(range(-width * 0.36, width * 0.36), height / 2 + vent.geometry.parameters.height / 2, range(-depth * 0.36, depth * 0.36));
      vent.castShadow = true;
      parent.add(vent);
      stats.roofDetails += 1;
    }
  }

  if (height > 18 && rng() > 0.62) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.95, 14), darkMetal);
    tank.position.set(width * 0.28, height / 2 + 0.78, -depth * 0.24);
    tank.castShadow = true;
    parent.add(tank);
    stats.roofDetails += 1;
  }
}

function addWindowGrid({
  parent,
  face,
  columns,
  floors,
  width,
  height,
  depth,
  baseY,
  litChance,
}) {
  const isFront = face === "front" || face === "back";
  const sign = face === "front" || face === "right" ? 1 : -1;
  const span = isFront ? width : depth;
  const zOffset = sign * (depth / 2 + 0.016);
  const xOffset = sign * (width / 2 + 0.016);

  for (let floor = 0; floor < floors; floor += 1) {
    const y = -height / 2 + 2 + floor * 3.05;
    if (y > height / 2 - 1.4) continue;
    for (let column = 0; column < columns; column += 1) {
      const axis = -span / 2 + ((column + 1) * span) / (columns + 1);
      const lit = rng() < litChance;
      const windowMesh = new THREE.Mesh(
        new THREE.BoxGeometry(isFront ? 0.9 : 0.035, 1.15, isFront ? 0.035 : 0.9),
        lit ? materials.windowLit : materials.windowDark,
      );
      if (isFront) {
        windowMesh.position.set(axis, y, zOffset);
      } else {
        windowMesh.position.set(xOffset, y, axis);
      }
      parent.add(windowMesh);
    }
  }
}

function createStaticBox({
  size,
  position,
  color,
  roughness = 0.8,
  castShadow = false,
  receiveShadow = false,
  tag = "static",
}) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(size[0], size[1], size[2]),
    new THREE.MeshStandardMaterial({ color, roughness }),
  );
  mesh.position.set(position[0], position[1], position[2]);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  scene.add(mesh);

  const body = new CANNON.Body({ mass: 0, material: groundMaterial });
  body.addShape(new CANNON.Box(new CANNON.Vec3(size[0] / 2, size[1] / 2, size[2] / 2)));
  body.position.set(position[0], position[1], position[2]);
  body.userData = { type: tag };
  world.addBody(body);
  blockers.push(body);
  return { mesh, body };
}

function addStaticCollisionBox(position, halfExtents, rotationY = 0, tag = "staticProp") {
  const body = new CANNON.Body({ mass: 0, material: groundMaterial });
  body.addShape(new CANNON.Box(halfExtents));
  body.position.copy(position);
  body.quaternion.setFromEuler(0, rotationY, 0);
  body.userData = { type: tag };
  world.addBody(body);
  blockers.push(body);
  return body;
}

function onKeyDown(event) {
  keys.add(event.code);
  if (
    event.code.startsWith("Arrow") ||
    event.code === "Space" ||
    event.code === "ShiftLeft" ||
    event.code === "ShiftRight"
  ) {
    event.preventDefault();
  }

  if (event.repeat) return;

  if (event.code === "Digit1") setMode("car");
  if (event.code === "Digit2") setMode("heli");
  if (event.code === "Digit3") setMode("plane");
  if (event.code === "Digit4") setMode("foot");
  if (event.code === "KeyR") startRace();
  if (event.code === "KeyT") startDelivery();
  if (event.code === "KeyY") startStoryMission();
  if (event.code === "KeyJ") fireWeapon();
  if (event.code === "KeyB") buyRangeAmmo();
  if (event.code === "KeyG") buyServiceFuel();
  if (event.code === "KeyF") registerCrime("reckless incident", 1);
}

function setMode(mode) {
  cameraOverride = null;
  const currentPosition = getPlayerPosition();
  const currentHeading = getPlayerHeading();
  const previousAircraft = playerMode === "car" ? null : activeAircraft;

  if (mode === "car") {
    if (playerMode !== "car") {
      car.body.position.set(currentPosition.x, 0.72, currentPosition.z);
      car.body.velocity.set(0, 0, 0);
      carHeading = currentHeading;
      carSpeed = 0;
      if (previousAircraft) parkAircraft(previousAircraft);
    }
    playerPed.group.visible = false;
    car.group.userData.doorOpenTarget = 0;
    playerMode = "car";
    activeAircraft = null;
    uiState.vehicle = "Car";
  } else if (mode === "foot") {
    if (previousAircraft) parkAircraft(previousAircraft);
    const wasCar = playerMode === "car";
    playerMode = "foot";
    activeAircraft = null;
    footHeading = currentHeading;
    footSpeed = 0;
    const exitOffset =
      wasCar
        ? new THREE.Vector3(Math.cos(currentHeading) * 2.4, 0, -Math.sin(currentHeading) * 2.4)
        : new THREE.Vector3(0, 0, 0);
    playerPed.body.position.set(currentPosition.x + exitOffset.x, 0.58, currentPosition.z + exitOffset.z);
    playerPed.body.velocity.set(0, 0, 0);
    playerPed.group.visible = true;
    if (wasCar) car.group.userData.doorOpenTarget = 1;
    uiState.vehicle = "On Foot";
  } else {
    const target = mode === "heli" ? aircraft.heli : aircraft.plane;
    if (previousAircraft && previousAircraft !== target) {
      parkAircraft(previousAircraft);
    }
    playerPed.group.visible = false;
    car.group.userData.doorOpenTarget = 0;
    playerMode = mode;
    target.group.position.set(
      currentPosition.x,
      mode === "heli" ? Math.max(4, currentPosition.y + 2) : Math.max(8, currentPosition.y + 5),
      currentPosition.z,
    );
    target.heading = currentHeading;
    target.speed = mode === "heli" ? 0 : 22;
    target.pitch = 0;
    target.roll = 0;
    activeAircraft = target;
    uiState.vehicle = mode === "heli" ? "Helicopter" : "Plane";
  }
  updateHud();
}

function parkAircraft(craft) {
  craft.group.position.copy(craft.parkPosition);
  craft.heading = craft.parkHeading;
  craft.pitch = 0;
  craft.roll = 0;
  craft.climb = 0;
  craft.speed = craft === aircraft.plane ? 18 : 0;
  craft.group.rotation.set(0, craft.parkHeading, 0, "YXZ");
}

function loop(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.033, now - timeSeconds || 0.016);
  timeSeconds = now;
  wheelShowcaseTimer = Math.max(0, wheelShowcaseTimer - dt);

  updatePlayer(dt);
  updatePedestrians(dt);
  updateTrafficSignals();
  updateTraffic(dt);
  updatePickups(dt);
  updatePolice(dt);
  updateRoadblockSpikes(dt);
  updatePoliceHelicopter(dt);
  updateMission(dt);
  updateDelivery(dt);
  updateStoryMission();
  updateTracers(dt);
  updateShellCasings(dt);
  updateWeaponRecoil(dt);
  updateImpactBursts(dt);
  updateCollisionDebris(dt);
  updateSpikeStripSparks(dt);
  updateVehicleSmoke(dt);
  updateExhaustPuffs(dt);
  updateHeliDownwash(dt);
  updatePlaneWake(dt);
  updateTireSmoke(dt);
  updateTireSpray(dt);
  updateHydrantImpacts(dt);
  updateHydrantBurstVisuals(dt);
  updateAnimatedProps(dt);
  updateRouteGuide();
  updateTimeOfDay(dt);
  updateWeather(dt);
  updateLightning(dt);

  world.step(1 / 60, dt, 3);
  keepPlayerStable();
  syncVisuals();
  spawnAmbientExhaust(dt);
  updateCamera(dt);
  updateHud();
  drawRadar();
  renderer.render(scene, camera);
  drawHydrantOverlay();
  renderHydrantScreenOverlay();
  if (uiState.health < 55 && playerMode === "car" && timeSeconds % 0.16 < dt) {
    spawnVehicleSmoke();
  }
  requestAnimationFrame(loop);
}

function updatePlayer(dt) {
  if (playerMode === "car") {
    updateCar(dt);
  } else if (playerMode === "foot") {
    updateFoot(dt);
  } else {
    updateAircraft(dt);
  }
}

function updateFoot(dt) {
  const xInput =
    Number(keys.has("KeyD") || keys.has("ArrowRight")) -
    Number(keys.has("KeyA") || keys.has("ArrowLeft"));
  const zInput =
    Number(keys.has("KeyW") || keys.has("ArrowUp")) -
    Number(keys.has("KeyS") || keys.has("ArrowDown"));
  const sprinting = keys.has("ShiftLeft") || keys.has("ShiftRight");
  const length = Math.hypot(xInput, zInput);
  const speed = length > 0 ? (sprinting ? 7.4 : 4.6) : 0;

  if (length > 0) {
    const nx = xInput / length;
    const nz = zInput / length;
    playerPed.body.velocity.x = nx * speed;
    playerPed.body.velocity.z = nz * speed;
    footHeading = Math.atan2(nx, nz);
    footSpeed = speed;
  } else {
    playerPed.body.velocity.x *= 0.74;
    playerPed.body.velocity.z *= 0.74;
    footSpeed *= 0.82;
  }
  playerPed.body.velocity.y = 0;
  playerPed.body.position.y = 0.58;
  playerPed.body.quaternion.setFromEuler(0, footHeading, 0);

}

function updateCar(dt) {
  const rawThrottle =
    Number(keys.has("KeyW") || keys.has("ArrowUp")) -
    Number(keys.has("KeyS") || keys.has("ArrowDown"));
  const throttle = uiState.fuel > 0.5 ? rawThrottle : 0;
  const turn =
    Number(keys.has("KeyA") || keys.has("ArrowLeft")) -
    Number(keys.has("KeyD") || keys.has("ArrowRight"));
  const boosting = (keys.has("ShiftLeft") || keys.has("ShiftRight")) && uiState.nitro > 1;
  const handbrake = keys.has("Space");
  carThrottleInput = throttle;
  carTurnInput = turn;
  carBrakeInput = handbrake || (throttle < 0 && carSpeed > 1.5) || (throttle > 0 && carSpeed < -1.5);

  if (tireDamageTimer > 0) tireDamageTimer = Math.max(0, tireDamageTimer - dt);
  const tireDamageRatio = clamp(tireDamageTimer / 8, 0, 1);
  carSpeed += throttle * (boosting && throttle > 0 ? 40 : 24) * dt;
  carSpeed *=
    1 - Math.min(0.92, dt * ((handbrake ? 3.2 : throttle === 0 ? 1.8 : 0.55) + tireDamageRatio * 0.72));
  const healthyMaxForward = boosting && throttle > 0 ? 48 : 34;
  const damagedMaxForward = Math.min(healthyMaxForward, 21 + (1 - tireDamageRatio) * 5);
  carSpeed = clamp(carSpeed, tireDamageRatio > 0 ? -7 : -11, tireDamageRatio > 0 ? damagedMaxForward : healthyMaxForward);
  if (tireDamageRatio > 0 && Math.abs(carSpeed) > 3) {
    carHeading += Math.sin(timeSeconds * 17.5) * 0.02 * tireDamageRatio * dt * Math.sign(carSpeed || 1);
    if (skidTimer <= 0) {
      skidTimer = 0.1;
      spawnTireDust();
      spawnSkidMarks();
    }
  }

  const turnScale = clamp(Math.abs(carSpeed) / 9, 0.18, handbrake ? 1.35 : 1);
  carHeading += turn * turnScale * (handbrake ? 4.1 : 2.6) * dt * Math.sign(carSpeed || 1);
  skidTimer -= dt;
  if ((handbrake || Math.abs(turn) > 0.6) && Math.abs(carSpeed) > 5 && skidTimer <= 0) {
    skidTimer = 0.045;
    spawnTireDust();
    spawnSkidMarks();
  }
  if (boosting && throttle > 0) {
    uiState.nitro = Math.max(0, uiState.nitro - 24 * dt);
    if (skidTimer <= 0.03) spawnNitroTrail();
  } else {
    uiState.nitro = Math.min(100, uiState.nitro + 6 * dt);
  }
  if (Math.abs(throttle) > 0 && Math.abs(carSpeed) > 0.5) {
    uiState.fuel = Math.max(0, uiState.fuel - (boosting ? 1.65 : 0.72) * dt);
  } else if (rawThrottle !== 0 && uiState.fuel <= 0.5) {
    systemEl.textContent = "Out of fuel: reach a service station";
  }
  carVisualRoll = THREE.MathUtils.lerp(carVisualRoll, -turn * clamp(Math.abs(carSpeed) / 35, 0, 1) * 0.18, 0.08);
  carVisualPitch = THREE.MathUtils.lerp(
    carVisualPitch,
    (carBrakeInput ? -0.08 : throttle > 0 ? 0.055 : 0) * clamp(Math.abs(carSpeed) / 25, 0.2, 1),
    0.08,
  );

  tmpCannonQuat.setFromEuler(0, carHeading, 0);
  car.body.quaternion.copy(tmpCannonQuat);
  car.body.velocity.x = Math.sin(carHeading) * carSpeed;
  car.body.velocity.z = Math.cos(carHeading) * carSpeed;
  car.body.velocity.y = 0;
  car.body.angularVelocity.set(0, 0, 0);
}

function updateAircraft(dt) {
  const craft = activeAircraft;
  if (!craft) return;

  const rawThrottle =
    Number(keys.has("KeyW") || keys.has("ArrowUp")) -
    Number(keys.has("KeyS") || keys.has("ArrowDown"));
  const throttle = uiState.fuel > 0.5 ? rawThrottle : 0;
  const turn =
    Number(keys.has("KeyA") || keys.has("ArrowLeft")) -
    Number(keys.has("KeyD") || keys.has("ArrowRight"));
  const rawClimb = Number(keys.has("Space")) - Number(keys.has("ShiftLeft") || keys.has("ShiftRight"));
  const climb = uiState.fuel > 0.5 ? rawClimb : 0;
  const isPlane = playerMode === "plane";

  craft.speed += throttle * (isPlane ? 16 : 12) * dt;
  craft.speed = clamp(craft.speed, isPlane ? 11 : -8, isPlane ? 44 : 22);
  craft.speed *= 1 - Math.min(0.7, dt * (throttle === 0 ? 0.16 : 0.02));
  craft.heading += turn * (isPlane ? 1.05 : 1.6) * dt;
  craft.pitch = THREE.MathUtils.lerp(craft.pitch, isPlane ? -climb * 0.24 : 0, 0.06);
  craft.roll = THREE.MathUtils.lerp(craft.roll, -turn * 0.42, 0.08);
  craft.climb = THREE.MathUtils.lerp(craft.climb, climb * (isPlane ? 7 : 11), 0.05);
  if (Math.abs(throttle) > 0 || Math.abs(climb) > 0) {
    uiState.fuel = Math.max(0, uiState.fuel - (isPlane ? 0.96 : 1.12) * dt);
  } else if ((rawThrottle !== 0 || rawClimb !== 0) && uiState.fuel <= 0.5) {
    systemEl.textContent = "Aircraft fuel empty";
  }

  tmpForward.set(Math.sin(craft.heading), 0, Math.cos(craft.heading));
  craft.group.position.addScaledVector(tmpForward, craft.speed * dt);
  craft.group.position.y += craft.climb * dt;
  craft.group.position.y = clamp(craft.group.position.y, isPlane ? 7 : 2.8, 86);
  craft.group.rotation.set(craft.pitch, craft.heading, craft.roll, "YXZ");

  const mainRotor = craft.group.getObjectByName("mainRotor");
  const rotorBlur = craft.group.getObjectByName("mainRotorBlur");
  const tailRotor = craft.group.getObjectByName("tailRotor");
  const propeller = craft.group.getObjectByName("propeller");
  if (mainRotor) mainRotor.rotation.y += 34 * dt;
  if (rotorBlur) rotorBlur.rotation.z += 20 * dt;
  if (tailRotor) tailRotor.rotation.z += 46 * dt;
  if (propeller) propeller.rotation.z += 58 * dt;
}

function updatePedestrians(dt) {
  for (const ped of pedestrians) {
    if (ped.hitCooldown > 0) ped.hitCooldown -= dt;
    if (ped.downed) continue;

    ped.nextTurn -= dt;
    const panicking = ped.panicTimer > 0;
    if (panicking) {
      ped.panicTimer = Math.max(0, ped.panicTimer - dt);
      const source = getPlayerPosition();
      ped.direction.set(ped.body.position.x - source.x, 0, ped.body.position.z - source.z);
      if (ped.direction.lengthSq() < 0.001) ped.direction.set(range(-1, 1), 0, range(-1, 1));
      ped.direction.normalize();
      ped.waitTimer = 0;
    } else if (ped.walkMode === "crosswalk") {
      updateCrosswalkPedestrian(ped);
    } else if (ped.walkMode === "sidewalk") {
      updateSidewalkPedestrian(ped, dt);
    } else if (ped.nextTurn <= 0) {
      ped.direction.set(range(-1, 1), 0, range(-1, 1)).normalize();
      ped.nextTurn = range(1.2, 4.6);
    }

    const speed = panicking ? 2.7 : ped.walkMode === "crosswalk" ? 1.05 : 0.85;
    ped.body.velocity.x = ped.direction.x * speed;
    ped.body.velocity.z = ped.direction.z * speed;
    ped.body.velocity.y = 0;
    ped.body.position.y = 0.46;

    if (Math.abs(ped.body.position.x) > 116 || Math.abs(ped.body.position.z) > 116) {
      ped.direction.multiplyScalar(-1);
    }
  }
}

function updateSidewalkPedestrian(ped, dt) {
  if (ped.waitTimer > 0) {
    ped.waitTimer -= dt;
    ped.body.velocity.x = 0;
    ped.body.velocity.z = 0;
    return;
  }

  const pos = ped.body.position;
  const nearXRoad = Math.abs(pos.x - Math.round(pos.x / 40) * 40) < 1.7;
  const nearZRoad = Math.abs(pos.z - Math.round(pos.z / 40) * 40) < 1.7;
  const atIntersection = nearXRoad && nearZRoad;

  if (atIntersection && ped.nextTurn <= 0) {
    ped.routeAxis = rng() > 0.5 ? "x" : "z";
    const sign = rng() > 0.5 ? 1 : -1;
    ped.direction.set(ped.routeAxis === "x" ? sign : 0, 0, ped.routeAxis === "z" ? sign : 0);
    ped.waitTimer = range(0.2, 1.4);
    ped.nextTurn = range(3, 7);
    return;
  }

  if (ped.nextTurn <= 0 || ped.direction.lengthSq() < 0.01) {
    const sign = rng() > 0.5 ? 1 : -1;
    ped.direction.set(ped.routeAxis === "x" ? sign : 0, 0, ped.routeAxis === "z" ? sign : 0);
    ped.nextTurn = range(2.8, 5.8);
  }
}

function updateCrosswalkPedestrian(ped) {
  const crosswalk = ped.crosswalk;
  if (!crosswalk) return;

  const cycle = getTrafficSignalCycle();
  const walkOpen = cycle >= 7;
  crosswalk.walkSignalOpen = walkOpen;
  const pos = ped.body.position;
  const inMarkedCrossing = Math.abs(pos.z) < 7.6;

  if (!walkOpen && !inMarkedCrossing && crosswalk.status !== "crossing") {
    ped.direction.set(0, 0, 0);
    crosswalk.status = "waiting";
    return;
  }

  crosswalk.status = "crossing";
  const dx = crosswalk.end.x - pos.x;
  const dz = crosswalk.end.z - pos.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 0.46) {
    const previousStart = crosswalk.start;
    crosswalk.start = crosswalk.end.clone();
    crosswalk.end = previousStart.clone();
    crosswalk.side *= -1;
    crosswalk.status = "waiting";
    ped.body.position.set(crosswalk.start.x, 0.46, crosswalk.start.z);
    ped.body.velocity.set(0, 0, 0);
    ped.direction.set(0, 0, 0);
    return;
  }

  ped.direction.set(dx, 0, dz).normalize();
}

function updateTraffic(dt) {
  for (const unit of trafficVehicles) {
    unit.pause = Math.max(0, unit.pause - dt);
    unit.signalTimer = Math.max(0, (unit.signalTimer ?? 0) - dt);
    if (unit.signalTimer <= 0) unit.signalSide = null;
    const pos = unit.body.position;
    const nearIntersection =
      Math.abs(((pos.x + 20) % 40) - 20) < 2.4 &&
      Math.abs(((pos.z + 20) % 40) - 20) < 2.4;

    if (nearIntersection && unit.pause <= 0 && rng() > 0.985) {
      const turnDirection = rng() > 0.5 ? 1 : -1;
      unit.heading += turnDirection * Math.PI / 2;
      unit.signalSide = turnDirection > 0 ? "right" : "left";
      unit.signalTimer = 2.4;
      unit.pause = 0.8;
    }

    const signalStop = shouldStopAtSignal(unit);
    const cruise = unit.pause > 0 || signalStop ? 0 : unit.speed;
    unit.braking = unit.pause > 0 || signalStop;
    unit.body.quaternion.setFromEuler(0, unit.heading, 0);
    unit.body.velocity.x = Math.sin(unit.heading) * cruise;
    unit.body.velocity.z = Math.cos(unit.heading) * cruise;
    unit.body.velocity.y = 0;
    unit.body.position.y = 0.68;

    if (pos.x > 118) pos.x = -118;
    if (pos.x < -118) pos.x = 118;
    if (pos.z > 118) pos.z = -118;
    if (pos.z < -118) pos.z = 118;
  }
}

function getTrafficSignalCycle() {
  if (trafficSignalCycleOverride !== null) {
    if (timeSeconds <= trafficSignalCycleOverrideUntil) return trafficSignalCycleOverride;
    trafficSignalCycleOverride = null;
  }
  return timeSeconds % 10;
}

function setTrafficSignalCycleOverride(cycle, duration = 2.5) {
  trafficSignalCycleOverride = cycle;
  trafficSignalCycleOverrideUntil = timeSeconds + duration;
}

function getPedCountdownState(orientation, cycle) {
  const walkOpen = orientation === "vertical" ? cycle >= 7 : cycle < 7;
  const remaining = walkOpen
    ? orientation === "vertical"
      ? 10 - cycle
      : 7 - cycle
    : orientation === "vertical"
      ? 7 - cycle
      : 10 - cycle;
  return {
    walkOpen,
    value: clamp(Math.ceil(remaining), 1, 9),
  };
}

function updateTrafficSignals() {
  const cycle = getTrafficSignalCycle();
  const verticalState = cycle < 5.8 ? "green" : cycle < 7 ? "yellow" : "red";
  const horizontalState = cycle < 5.8 ? "red" : cycle < 7 ? "red" : "green";
  for (const signal of trafficSignals) {
    const state = signal.orientation === "vertical" ? verticalState : horizontalState;
    const countdown = getPedCountdownState(signal.orientation, cycle);
    updateCountdownMaterial(signal.countdown.material, countdown.value, countdown.walkOpen);
    if (signal.state !== state) {
      signal.state = state;
      signal.red.material.emissiveIntensity = state === "red" ? 2.2 : 0.14;
      signal.yellow.material.emissiveIntensity = state === "yellow" ? 2.1 : 0.12;
      signal.green.material.emissiveIntensity = state === "green" ? 2.0 : 0.12;
      signal.pedStop.material.emissiveIntensity = state === "red" ? 0.25 : 1.65;
      signal.pedWalk.material.emissiveIntensity = state === "red" ? 1.85 : 0.14;
    }
  }
}

function shouldStopAtSignal(unit) {
  const pos = unit.body.position;
  const nearestX = Math.round(pos.x / 40) * 40;
  const nearestZ = Math.round(pos.z / 40) * 40;
  if (Math.abs(nearestX) > 80 || Math.abs(nearestZ) > 80) return false;

  const dx = nearestX - pos.x;
  const dz = nearestZ - pos.z;
  const verticalTravel = Math.abs(Math.cos(unit.heading)) > Math.abs(Math.sin(unit.heading));
  const approaching =
    verticalTravel
      ? Math.abs(dx) < 4.2 && Math.abs(dz) > 5 && Math.abs(dz) < 13 && Math.sign(dz) === Math.sign(Math.cos(unit.heading))
      : Math.abs(dz) < 4.2 && Math.abs(dx) > 5 && Math.abs(dx) < 13 && Math.sign(dx) === Math.sign(Math.sin(unit.heading));
  if (!approaching) return false;

  const cycle = getTrafficSignalCycle();
  return verticalTravel ? cycle >= 5.8 : cycle < 7;
}

function updatePickups(dt) {
  const player = getPlayerPosition();
  for (const pickup of pickups) {
    if (pickup.collected) continue;
    pickup.group.rotation.y += dt * 2.4;
    pickup.group.position.y = 1.35 + Math.sin(timeSeconds * 3 + pickup.phase) * 0.16;

    const distance = Math.hypot(player.x - pickup.group.position.x, player.z - pickup.group.position.z);
    if (distance > 3.1) continue;

    pickup.collected = true;
    pickup.group.visible = false;
    if (pickup.type === "cash") {
      uiState.cash += 125;
      systemEl.textContent = "Cash stash collected: $125";
      spawnImpactBurst(pickup.group.position, palette.gold, 7);
    } else if (pickup.type === "nitro") {
      uiState.nitro = 100;
      systemEl.textContent = "Nitro tank refilled";
      spawnImpactBurst(pickup.group.position, palette.nitro, 8);
    } else {
      uiState.health = 100;
      systemEl.textContent = "Vehicle repaired";
      spawnImpactBurst(pickup.group.position, palette.health, 8);
    }
  }

  const garageDistance = Math.hypot(player.x + 26, player.z - 14);
  if (playerMode === "car" && garageDistance < 7.5 && uiState.health < 100) {
    uiState.health = Math.min(100, uiState.health + 20 * dt);
    uiState.nitro = Math.min(100, uiState.nitro + 16 * dt);
    systemEl.textContent = "Garage service active";
  }
}

function addPoliceVehicleLivery(group) {
  const trimMaterial = new THREE.MeshStandardMaterial({ color: 0x101417, roughness: 0.48, metalness: 0.18 });
  const whiteMaterial = new THREE.MeshStandardMaterial({ color: 0xf0f1e8, roughness: 0.42, metalness: 0.04 });

  for (const side of [-1, 1]) {
    const doorLabel = new THREE.Mesh(
      new THREE.PlaneGeometry(1.04, 0.34),
      createPoliceLiveryMaterial("POLICE", "OPEN CITY"),
    );
    doorLabel.position.set(side * 1.312, 0.48, -0.34);
    doorLabel.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(doorLabel);

    const unitNumber = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.18), createPoliceLiveryMaterial("911"));
    unitNumber.position.set(side * 1.316, 0.44, 0.72);
    unitNumber.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(unitNumber);

    const spotlight = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 6), whiteMaterial);
    spotlight.position.set(side * 1.06, 1.06, 0.55);
    spotlight.castShadow = true;
    group.add(spotlight);
  }

  const hoodLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.32), createPoliceLiveryMaterial("POLICE"));
  hoodLabel.position.set(0, 0.575, 1.1);
  hoodLabel.rotation.x = -Math.PI / 2;
  group.add(hoodLabel);

  const roofNumber = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.24), createPoliceLiveryMaterial("42"));
  roofNumber.position.set(0, 1.295, -0.73);
  roofNumber.rotation.x = -Math.PI / 2;
  group.add(roofNumber);

  const pushBar = new THREE.Group();
  pushBar.position.set(0, 0.22, 2.58);
  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 0.08), trimMaterial);
  crossBar.position.y = 0.08;
  pushBar.add(crossBar);
  for (const x of [-0.44, 0.44]) {
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.08), trimMaterial);
    upright.position.set(x, 0.18, 0);
    upright.castShadow = true;
    pushBar.add(upright);
  }
  group.add(pushBar);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 0.045), trimMaterial);
  grille.position.set(0, 0.36, 2.54);
  group.add(grille);

  stats.policeDetails += 11;
  stats.policeLiveryDetails += 11;
}

function updatePolice(dt) {
  if (uiState.wanted > 0) {
    wantedDecay += dt;
    const desired = clamp(uiState.wanted + 1, 1, 5);
    while (policeUnits.filter((unit) => !unit.disabled).length < desired) {
      spawnPoliceNearPlayer();
    }
    if (wantedDecay > 28) {
      uiState.wanted = Math.max(0, uiState.wanted - 1);
      wantedDecay = 0;
    }
  }
  if (uiState.wanted >= 3 && roadblocks.length < 2 && roadblockSpikeCooldown <= 0) {
    spawnRoadblock();
  }

  const target = getPlayerPosition();
  for (const unit of policeUnits) {
    if (unit.disabled) continue;
    const pos = unit.body.position;
    const dx = target.x - pos.x;
    const dz = target.z - pos.z;
    const dist = Math.max(0.001, Math.hypot(dx, dz));
    const desiredHeading = Math.atan2(dx, dz);
    unit.heading = lerpAngle(unit.heading, desiredHeading, 0.06 + 0.02 * uiState.wanted);
    const speed = clamp(10 + uiState.wanted * 4 + dist * 0.05, 12, 31);
    const sirenPulse = Math.sin(timeSeconds * 12 + unit.sirenPhase) > 0 ? 2.8 : 0.45;
    const inversePulse = sirenPulse > 1 ? 0.45 : 2.8;
    unit.sirenLights[0].material.emissiveIntensity = sirenPulse;
    unit.sirenLights[1].material.emissiveIntensity = inversePulse;
    unit.sirenGlows[0].material.opacity = sirenPulse > 1 ? 0.34 : 0.05;
    unit.sirenGlows[1].material.opacity = inversePulse > 1 ? 0.34 : 0.05;
    updateSirenReflections(unit, sirenPulse, inversePulse);
    updatePoliceSpotlights(unit);

    unit.body.quaternion.setFromEuler(0, unit.heading, 0);
    unit.body.velocity.x = Math.sin(unit.heading) * speed;
    unit.body.velocity.z = Math.cos(unit.heading) * speed;
    unit.body.velocity.y = 0;
    unit.body.position.y = 0.72;

    if (dist < 4.2 && timeSeconds - unit.lastFineAt > 3 && playerMode === "car") {
      unit.lastFineAt = timeSeconds;
      triggerPoliceContact(unit, clamp(speed, 12, 24));
    }
  }
}

function triggerPoliceContact(unit, impactSpeed = 18) {
  const contactPoint = new THREE.Vector3(
    (car.body.position.x + unit.body.position.x) * 0.5,
    0.78,
    (car.body.position.z + unit.body.position.z) * 0.5,
  );
  const dx = car.body.position.x - unit.body.position.x;
  const dz = car.body.position.z - unit.body.position.z;
  const shoveHeading = Math.atan2(dx, dz);
  const shove = new THREE.Vector3(Math.sin(shoveHeading), 0, Math.cos(shoveHeading));

  uiState.cash = Math.max(0, uiState.cash - 75);
  uiState.health = Math.max(10, uiState.health - clamp(impactSpeed * 0.55, 7, 18));
  carSpeed = -clamp(impactSpeed * 0.18, 2.2, 6.2);
  car.body.velocity.x = shove.x * clamp(impactSpeed * 0.28, 2.8, 8.5);
  car.body.velocity.z = shove.z * clamp(impactSpeed * 0.28, 2.8, 8.5);
  cameraTrauma = Math.min(1, cameraTrauma + 0.32);

  spawnImpactBurst(contactPoint, 0xffc36b, 8);
  spawnCollisionDebris(contactPoint, shoveHeading, clamp(Math.floor(impactSpeed * 0.85), 10, 24));
  for (let i = 0; i < 2; i += 1) spawnSkidMarks();

  stats.policeContactDetails += 1;
  uiState.mission = "Police contact: cruiser forced stop";
  systemEl.textContent = "Police contact: fine, vehicle damage, and bumper debris";
  updateHud();
}

function updatePoliceSpotlights(unit) {
  const active = uiState.wanted > 0 && !unit.disabled;
  for (const effect of unit.policeSpotlights ?? []) {
    const pulse = active ? 0.72 + Math.sin(timeSeconds * 3.6 + effect.phase) * 0.22 : 0;
    effect.beam.visible = active;
    effect.pool.visible = active;
    effect.beam.material.opacity = active ? 0.13 * pulse : 0;
    effect.pool.material.opacity = active ? 0.18 * pulse : 0;
    effect.pool.scale.set(0.58 + pulse * 0.08, 2.75 + pulse * 0.16, 1);
  }
}

function updateSirenReflections(unit, redPulse, bluePulse) {
  const wet = rainSystem.active;
  const reflections = unit.sirenReflections ?? [];
  const pulses = [redPulse, bluePulse];
  for (let i = 0; i < reflections.length; i += 1) {
    const reflection = reflections[i];
    reflection.visible = wet;
    reflection.material.opacity = wet ? (pulses[i] > 1 ? 0.46 : 0.12) : 0;
    const spread = pulses[i] > 1 ? 1.08 : 0.92;
    reflection.scale.set(2.25 * spread, 0.92 * spread, 1);
  }
}

function updateRoadblockSpikes(dt) {
  if (roadblockSpikeCooldown > 0) roadblockSpikeCooldown = Math.max(0, roadblockSpikeCooldown - dt);
  if (playerMode !== "car" || roadblockSpikeCooldown > 0 || roadblocks.length === 0) return;

  for (const block of roadblocks) {
    const local = getRoadblockLocalOffset(block, car.body.position);
    const onSpikeStrip = Math.abs(local.x) < 4.15 && local.z > -1.95 && local.z < 0.35;
    if (!onSpikeStrip || Math.abs(carSpeed) < 5.5) continue;
    triggerSpikeStrip(block, Math.abs(carSpeed));
    break;
  }
}

function getRoadblockLocalOffset(block, position) {
  const heading = block.group.rotation.y;
  const dx = position.x - block.group.position.x;
  const dz = position.z - block.group.position.z;
  return {
    x: Math.cos(heading) * dx - Math.sin(heading) * dz,
    z: Math.sin(heading) * dx + Math.cos(heading) * dz,
  };
}

function triggerSpikeStrip(block, speed = Math.abs(carSpeed)) {
  const direction = Math.sign(carSpeed || 1);
  roadblockSpikeCooldown = 1.35;
  tireDamageTimer = Math.max(tireDamageTimer, 8.5);
  carSpeed = direction * clamp(speed * 0.28, 2.2, 7.2);
  car.body.velocity.x = Math.sin(carHeading) * carSpeed;
  car.body.velocity.z = Math.cos(carHeading) * carSpeed;
  uiState.health = Math.max(12, uiState.health - clamp(speed * 1.12, 12, 34));
  uiState.nitro = Math.max(0, uiState.nitro - 18);
  cameraTrauma = Math.min(1, cameraTrauma + 0.35);
  stats.spikeStripHits += 1;
  uiState.mission = "Spike strip hit: tire damage active";
  systemEl.textContent = "Spike strip hit: tires shredded";

  for (let i = 0; i < 4; i += 1) {
    spawnSkidMarks();
    spawnTireDust();
  }
  spawnImpactBurst(car.body.position, 0xffaa45, 10);
  spawnSpikeStripSparks(block, clamp(Math.floor(speed * 1.6), 18, 34));
}

function spawnSpikeStripSparks(block, count = 24) {
  const forward = new THREE.Vector3(Math.sin(carHeading), 0, Math.cos(carHeading));
  const right = new THREE.Vector3(Math.cos(carHeading), 0, -Math.sin(carHeading));
  const back = forward.clone().multiplyScalar(-1);
  const stripLocal = new THREE.Vector3(0, 0.24, -0.75);
  const stripWorld = stripLocal.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), block.group.rotation.y).add(block.group.position);
  const sparkMaterial = new THREE.MeshBasicMaterial({
    color: 0xffd084,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const rubberMaterial = new THREE.MeshStandardMaterial({
    color: 0x101111,
    roughness: 0.86,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });

  for (let i = 0; i < count; i += 1) {
    const isRubber = i % 5 === 0;
    const mesh = new THREE.Mesh(
      isRubber
        ? new THREE.BoxGeometry(range(0.12, 0.28), range(0.05, 0.12), range(0.18, 0.38))
        : new THREE.BoxGeometry(range(0.035, 0.07), range(0.025, 0.05), range(0.42, 0.9)),
      isRubber ? rubberMaterial.clone() : sparkMaterial.clone(),
    );
    const side = i % 2 === 0 ? -0.92 : 0.92;
    mesh.position
      .copy(stripWorld)
      .addScaledVector(right, side + range(-0.18, 0.18))
      .addScaledVector(forward, range(-1.35, 1.15));
    mesh.position.y = range(0.18, 0.48);
    mesh.rotation.set(range(0, Math.PI), range(0, Math.PI), range(0, Math.PI));
    scene.add(mesh);

    spikeStripSparks.push({
      mesh,
      velocity: back
        .clone()
        .multiplyScalar(range(1.7, 5.2))
        .addScaledVector(right, range(-2.5, 2.5))
        .add(new THREE.Vector3(range(-0.25, 0.25), range(1.6, 4.8), range(-0.25, 0.25))),
      spin: new THREE.Vector3(range(-13, 13), range(-13, 13), range(-13, 13)),
      life: range(0.42, 0.85),
      maxLife: 0.85,
      opacity: isRubber ? 0.78 : 0.92,
    });
    stats.spikeStripDetails += 1;
  }
}

function spawnPoliceNearPlayer() {
  const p = getPlayerPosition();
  const angle = range(0, Math.PI * 2);
  const distance = range(58, 88);
  createPoliceUnit({
    x: p.x + Math.sin(angle) * distance,
    z: p.z + Math.cos(angle) * distance,
  });
}

function createRoadblockCruiserProp(side) {
  const cruiser = createCarVisual(palette.police);
  cruiser.userData.roadblockCruiser = true;
  addPoliceVehicleLivery(cruiser);

  const baseMaterial = new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.42, metalness: 0.18 });
  const redMaterial = new THREE.MeshBasicMaterial({ color: 0xff2d2d, transparent: true, opacity: 0.92, depthWrite: false });
  const blueMaterial = new THREE.MeshBasicMaterial({ color: 0x2d72ff, transparent: true, opacity: 0.92, depthWrite: false });
  const glowGeometry = new THREE.CircleGeometry(0.42, 18);

  const lightbarBase = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.08, 0.28), baseMaterial);
  lightbarBase.position.set(0, 1.34, -0.18);
  cruiser.add(lightbarBase);

  const redLamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.24), redMaterial.clone());
  redLamp.position.set(-0.26, 1.42, -0.18);
  cruiser.add(redLamp);

  const blueLamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.24), blueMaterial.clone());
  blueLamp.position.set(0.26, 1.42, -0.18);
  cruiser.add(blueLamp);

  const redGlow = new THREE.Mesh(glowGeometry, redMaterial.clone());
  redGlow.position.set(-0.42, 1.46, -0.18);
  redGlow.rotation.x = -Math.PI / 2;
  cruiser.add(redGlow);

  const blueGlow = new THREE.Mesh(glowGeometry, blueMaterial.clone());
  blueGlow.position.set(0.42, 1.46, -0.18);
  blueGlow.rotation.x = -Math.PI / 2;
  cruiser.add(blueGlow);

  const pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 0.08), baseMaterial);
  pushBar.position.set(0, 0.1, 2.28);
  cruiser.add(pushBar);

  const angleBoard = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.12), redMaterial.clone());
  angleBoard.position.set(0, 0.48, 2.54);
  angleBoard.rotation.z = side * 0.08;
  cruiser.add(angleBoard);

  stats.roadblockCruiserDetails += 7;
  stats.roadblockDetails += 7;
  return cruiser;
}

function createRoadblockOfficerProp(side) {
  const officer = new THREE.Group();
  officer.userData.roadblockOfficer = true;

  const uniformMaterial = new THREE.MeshStandardMaterial({ color: 0x13293a, roughness: 0.58 });
  const vestMaterial = new THREE.MeshBasicMaterial({ color: 0xffdf4d, transparent: true, opacity: 0.96 });
  const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xb88963, roughness: 0.62 });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x111417, roughness: 0.5 });
  const stopMaterial = new THREE.MeshBasicMaterial({ color: 0xd92824, side: THREE.DoubleSide });
  const whiteMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.62, 0.22), uniformMaterial);
  torso.position.set(0, 0.93, 0);
  officer.add(torso);

  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.035), vestMaterial);
  vest.position.set(0, 0.94, -0.125);
  officer.add(vest);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), skinMaterial);
  head.position.set(0, 1.36, 0);
  officer.add(head);

  const hat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.26), darkMaterial);
  hat.position.set(0, 1.52, 0);
  officer.add(hat);

  for (const x of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.58, 0.13), darkMaterial);
    leg.position.set(x, 0.34, 0);
    officer.add(leg);
  }

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.1), uniformMaterial);
  arm.position.set(side * 0.28, 0.95, -0.02);
  arm.rotation.z = side * -0.68;
  officer.add(arm);

  const paddleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8), darkMaterial);
  paddleStem.position.set(side * 0.52, 1.1, -0.04);
  paddleStem.rotation.z = side * -0.45;
  officer.add(paddleStem);

  const paddle = new THREE.Mesh(new THREE.CircleGeometry(0.16, 18), stopMaterial);
  paddle.position.set(side * 0.64, 1.34, -0.05);
  paddle.rotation.y = Math.PI;
  officer.add(paddle);

  const stopStripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.012), whiteMaterial);
  stopStripe.position.set(side * 0.64, 1.34, -0.062);
  officer.add(stopStripe);

  stats.roadblockOfficerDetails += 10;
  stats.roadblockDetails += 10;
  return officer;
}

function createRoadblockFloodlightProp(side) {
  const floodlight = new THREE.Group();
  floodlight.userData.roadblockFloodlight = true;

  const standMaterial = new THREE.MeshStandardMaterial({ color: 0x1b2226, roughness: 0.48, metalness: 0.28 });
  const lampMaterial = new THREE.MeshBasicMaterial({ color: 0xfff0b5, transparent: true, opacity: 0.96, depthWrite: false });
  const glowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffe2a0,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.18, 0.07), standMaterial);
  mast.position.set(0, 0.62, 0);
  floodlight.add(mast);

  for (const angle of [-0.72, 0, 0.72]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.72, 0.045), standMaterial);
    leg.position.set(Math.sin(angle) * 0.28, 0.28, Math.cos(angle) * 0.28);
    leg.rotation.z = Math.sin(angle) * 0.34;
    leg.rotation.x = Math.cos(angle) * 0.34;
    floodlight.add(leg);
  }

  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.16), standMaterial);
  lamp.position.set(0, 1.28, -0.1);
  lamp.rotation.x = -0.12;
  floodlight.add(lamp);

  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.24), lampMaterial);
  face.position.set(0, 1.28, -0.19);
  face.rotation.x = -0.12;
  floodlight.add(face);

  const beam = new THREE.Mesh(new THREE.ConeGeometry(0.82, 2.8, 18, 1, true), glowMaterial.clone());
  beam.position.set(0, 0.82, -1.34);
  beam.rotation.x = Math.PI / 2;
  floodlight.add(beam);

  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.45, 28), glowMaterial.clone());
  pool.position.set(0, 0.015, -2.42);
  pool.rotation.x = -Math.PI / 2;
  pool.scale.set(1.45, 0.58, 1);
  floodlight.add(pool);

  const point = new THREE.PointLight(0xffe2a0, 1.2, 10);
  point.position.set(0, 1.25, -0.2);
  floodlight.add(point);

  stats.roadblockFloodlightDetails += 8;
  stats.roadblockDetails += 8;
  return floodlight;
}

function spawnRoadblock() {
  const p = getPlayerPosition();
  const heading = getPlayerHeading();
  const forward = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
  const right = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading));
  const center = new THREE.Vector3(p.x, 0.28, p.z).addScaledVector(forward, 54);
  const group = new THREE.Group();
  group.position.copy(center);
  group.rotation.y = heading;

  const barrierMaterial = new THREE.MeshStandardMaterial({ color: 0xd9d2c4, roughness: 0.58 });
  const stripeMaterial = new THREE.MeshStandardMaterial({ color: 0xd64235, roughness: 0.45 });
  const spikeMaterial = new THREE.MeshStandardMaterial({ color: 0xbfc7c9, roughness: 0.34, metalness: 0.3 });
  const flareMaterial = new THREE.MeshStandardMaterial({
    color: 0xff3838,
    emissive: 0xff1010,
    emissiveIntensity: 1.6,
    roughness: 0.28,
  });

  for (const side of [-1, 1]) {
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.7, 0.32), barrierMaterial);
    barrier.position.set(side * 2.9, 0.35, 0);
    barrier.castShadow = true;
    group.add(barrier);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.18, 0.34), stripeMaterial);
    stripe.position.set(side * 2.9, 0.46, -0.02);
    group.add(stripe);
    stats.roadblockDetails += 2;
  }

  const cruisers = [];
  for (const side of [-1, 1]) {
    const cruiser = createRoadblockCruiserProp(side);
    cruiser.position.set(side * 5.85, 0.42, 1.36);
    cruiser.rotation.y = side * -0.46;
    cruiser.scale.setScalar(0.92);
    group.add(cruiser);
    cruisers.push(cruiser);
    roadblockCruisers.push(cruiser);
  }

  const officers = [];
  for (const side of [-1, 1]) {
    const officer = createRoadblockOfficerProp(side);
    officer.position.set(side * 1.75, 0.02, -1.78);
    officer.rotation.y = side * 0.18;
    group.add(officer);
    officers.push(officer);
    roadblockOfficers.push(officer);
  }

  const floodlights = [];
  for (const side of [-1, 1]) {
    const floodlight = createRoadblockFloodlightProp(side);
    floodlight.position.set(side * 3.4, 0.02, -2.55);
    floodlight.rotation.y = side * 0.36;
    group.add(floodlight);
    floodlights.push(floodlight);
    roadblockFloodlights.push(floodlight);
  }

  const stopBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.25), createRoadblockSignMaterial("stop"));
  stopBoard.position.set(0, 1.36, -0.23);
  group.add(stopBoard);

  const detourBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.92), createRoadblockSignMaterial("detour"));
  detourBoard.position.set(3.85, 1.26, -0.28);
  detourBoard.rotation.z = -0.06;
  group.add(detourBoard);

  const tapeMaterial = new THREE.MeshStandardMaterial({ color: 0xffcf54, roughness: 0.44, metalness: 0.02 });
  for (const y of [0.92, 1.1]) {
    const tape = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.055, 0.055), tapeMaterial);
    tape.position.set(0, y, -0.32);
    tape.rotation.z = y > 1 ? -0.035 : 0.035;
    group.add(tape);
    stats.roadblockSignDetails += 1;
  }
  stats.roadblockSignDetails += 2;
  stats.roadblockDetails += 4;

  const strip = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.08, 0.5), spikeMaterial);
  strip.position.set(0, 0.08, -0.75);
  strip.castShadow = true;
  group.add(strip);
  stats.roadblockDetails += 1;

  for (let i = -5; i <= 5; i += 1) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 4), spikeMaterial);
    spike.position.set(i * 0.62, 0.24, -0.75);
    spike.rotation.x = Math.PI / 2;
    spike.castShadow = true;
    group.add(spike);
    stats.roadblockDetails += 1;
  }
  for (const x of [-4.4, 4.4]) {
    const flare = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), flareMaterial.clone());
    flare.position.set(x, 0.35, -1.28);
    group.add(flare);
    animatedProps.push({
      kind: "roadblockFlare",
      material: flare.material,
      baseIntensity: 1.2,
      phase: range(0, Math.PI * 2),
    });
    stats.roadblockDetails += 1;
  }
  scene.add(group);

  const body = new CANNON.Body({ mass: 0, material: groundMaterial });
  body.addShape(new CANNON.Box(new CANNON.Vec3(4.8, 0.4, 0.7)));
  body.position.set(center.x, 0.45, center.z);
  body.quaternion.setFromEuler(0, heading, 0);
  body.userData = { type: "roadblock" };
  world.addBody(body);
  blockers.push(body);
  roadblocks.push({ group, body, cruisers, officers, floodlights });
  systemEl.textContent = "Police roadblock reported ahead";
}

function updatePoliceHelicopter(dt) {
  if (uiState.wanted < 3) {
    policeHeli.group.visible = false;
    policeHeli.groundSpot.visible = false;
    return;
  }

  const target = getPlayerPosition();
  policeHeli.group.visible = true;
  policeHeli.groundSpot.visible = true;
  policeHeli.orbit += dt * 0.42;
  const desired = new THREE.Vector3(
    target.x + Math.cos(policeHeli.orbit) * 34,
    34 + Math.sin(timeSeconds * 0.9) * 2.4,
    target.z + Math.sin(policeHeli.orbit) * 34,
  );
  policeHeli.group.position.lerp(desired, 1 - Math.pow(0.01, dt));
  const dx = target.x - policeHeli.group.position.x;
  const dz = target.z - policeHeli.group.position.z;
  policeHeli.group.rotation.set(0, Math.atan2(dx, dz), 0, "YXZ");
  policeHeli.beam.material.opacity = 0.13 + Math.sin(timeSeconds * 5.2) * 0.035;
  const searchOffsetX = Math.sin(timeSeconds * 1.35 + policeHeli.orbit) * 2.7;
  const searchOffsetZ = Math.cos(timeSeconds * 1.1 + policeHeli.orbit * 0.8) * 2.25;
  policeHeli.groundSpot.position.set(target.x + searchOffsetX, 0.065, target.z + searchOffsetZ);
  policeHeli.groundSpot.rotation.y = Math.atan2(dx, dz) + Math.sin(timeSeconds * 0.7) * 0.25;
  policeHeli.groundSpot.scale.setScalar(1 + Math.sin(timeSeconds * 2.2) * 0.055);
  policeHeli.searchlightMaterials.forEach((material, index) => {
    material.opacity = material.userData.baseOpacity + Math.sin(timeSeconds * 3.1 + index) * 0.035;
  });
  for (const light of policeHeli.group.userData.policeHeliLights ?? []) {
    if (light.flash) {
      const active = Math.sin(timeSeconds * 9.5 + light.phase) > -0.08;
      light.core.material.emissiveIntensity = active ? 3.1 : 0.38;
      light.glow.material.opacity = active ? light.glow.material.userData.baseOpacity : 0.045;
    } else {
      const pulse = 0.92 + Math.sin(timeSeconds * 2.4 + light.phase) * 0.08;
      light.core.material.emissiveIntensity = 1.45 * pulse;
      light.glow.material.opacity = light.glow.material.userData.baseOpacity * pulse;
    }
  }

  const mainRotor = policeHeli.group.getObjectByName("mainRotor");
  const rotorBlur = policeHeli.group.getObjectByName("mainRotorBlur");
  const tailRotor = policeHeli.group.getObjectByName("tailRotor");
  if (mainRotor) mainRotor.rotation.y += 34 * dt;
  if (rotorBlur) rotorBlur.rotation.z += 20 * dt;
  if (tailRotor) tailRotor.rotation.z += 46 * dt;
}

function updateMission() {
  if (!race.active) return;
  const checkpoint = race.checkpoints[race.index];
  race.ring.position.copy(checkpoint);
  race.ring.visible = true;
  race.arrow.position.set(checkpoint.x, 11 + Math.sin(timeSeconds * 3) * 0.8, checkpoint.z);
  race.arrow.rotation.y += 0.04;
  race.arrow.visible = true;
  race.beam.position.set(checkpoint.x, 14, checkpoint.z);
  race.beam.visible = true;
  race.prop.position.set(checkpoint.x, 0, checkpoint.z);
  race.prop.rotation.y += 0.018;
  race.prop.visible = true;

  const p = getPlayerPosition();
  const dist = Math.hypot(p.x - checkpoint.x, p.z - checkpoint.z);
  race.elapsed = Math.max(0, timeSeconds - race.startedAt);
  uiState.mission = `Race ${race.index + 1}/${race.checkpoints.length}: ${Math.ceil(dist)}m ${formatRaceTime(race.elapsed)}`;
  race.ring.rotation.z += 0.03;

  if (dist < 7) {
    race.index += 1;
    if (race.index >= race.checkpoints.length) {
      race.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      race.lastCompletionTime = race.elapsed;
      race.bestTime = race.bestTime === null ? race.elapsed : Math.min(race.bestTime, race.elapsed);
      uiState.cash += 650;
      uiState.mission = `Race complete ${formatRaceTime(race.elapsed)}: $650 earned`;
      systemEl.textContent = "Race route completed";
    }
  }
}

function formatRaceTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function updateDelivery() {
  if (!delivery.active) return;
  const target = delivery.phase === "pickup" ? delivery.pickup : delivery.dropoff;
  delivery.ring.position.copy(target);
  delivery.ring.visible = true;
  delivery.arrow.position.set(target.x, 8.6 + Math.sin(timeSeconds * 3.4) * 0.65, target.z);
  delivery.arrow.rotation.y += 0.045;
  delivery.arrow.visible = true;
  delivery.beam.position.set(target.x, 11, target.z);
  delivery.beam.visible = true;
  delivery.prop.position.set(target.x, 0, target.z);
  delivery.prop.rotation.y += 0.025;
  delivery.prop.visible = true;

  const player = getPlayerPosition();
  const distance = Math.hypot(player.x - target.x, player.z - target.z);
  if (delivery.phase === "pickup") {
    uiState.mission = `Courier pickup: ${Math.ceil(distance)}m`;
    if (distance < 6.5) {
      delivery.phase = "dropoff";
      uiState.cash += 75;
      systemEl.textContent = "Package secured: reach the dropoff";
      spawnImpactBurst(target, palette.nitro, 8);
    }
    return;
  }

  uiState.mission = `Courier dropoff: ${Math.ceil(distance)}m`;
  if (distance < 7) {
    delivery.active = false;
    delivery.phase = "idle";
    delivery.ring.visible = false;
    delivery.arrow.visible = false;
    delivery.beam.visible = false;
    delivery.prop.visible = false;
    uiState.cash += delivery.reward;
    uiState.nitro = Math.min(100, uiState.nitro + 30);
    uiState.mission = `Courier complete: $${delivery.reward} earned`;
    systemEl.textContent = "Courier job delivered";
    spawnImpactBurst(target, palette.gold, 12);
  }
}

function updateStoryMission() {
  if (!storyMission.active) return;
  const target = getStoryTarget();
  storyMission.ring.position.copy(target);
  storyMission.ring.visible = true;
  storyMission.arrow.position.set(target.x, 9.4 + Math.sin(timeSeconds * 3.2) * 0.7, target.z);
  storyMission.arrow.rotation.y += 0.05;
  storyMission.arrow.visible = true;
  storyMission.beam.position.set(target.x, 11.8, target.z);
  storyMission.beam.visible = true;
  storyMission.prop.position.set(target.x, 0, target.z);
  storyMission.prop.rotation.y = Math.sin(timeSeconds * 1.3) * 0.12;
  storyMission.prop.visible = true;

  const player = getPlayerPosition();
  const distance = Math.hypot(player.x - target.x, player.z - target.z);
  if (storyMission.phase === "contact") {
    uiState.mission = `Story: meet the contact ${Math.ceil(distance)}m`;
  } else if (storyMission.phase === "stash") {
    uiState.mission = `Story: recover the stash ${Math.ceil(distance)}m`;
  } else {
    uiState.mission = `Story: escape to the safehouse ${Math.ceil(distance)}m`;
  }

  if (distance >= 7) return;
  if (storyMission.phase === "contact") {
    storyMission.phase = "stash";
    uiState.cash += 50;
    systemEl.textContent = "Contact briefed you: recover the stash";
    spawnImpactBurst(target, palette.gold, 8);
    return;
  }
  if (storyMission.phase === "stash") {
    storyMission.phase = "escape";
    uiState.cash += 150;
    uiState.wanted = Math.max(uiState.wanted, 2);
    wantedDecay = 0;
    systemEl.textContent = "Stash recovered: heat is rising";
    spawnImpactBurst(target, palette.neonPink, 10);
    return;
  }

  storyMission.active = false;
  storyMission.phase = "complete";
  storyMission.ring.visible = false;
  storyMission.arrow.visible = false;
  storyMission.beam.visible = false;
  storyMission.prop.visible = false;
  uiState.cash += storyMission.reward;
  uiState.nitro = 100;
  uiState.mission = `Story complete: $${storyMission.reward} earned`;
  systemEl.textContent = "Story mission complete";
  spawnImpactBurst(target, palette.gold, 14);
}

function getStoryTarget() {
  if (storyMission.phase === "contact") return storyMission.contact;
  if (storyMission.phase === "stash") return storyMission.stash;
  return storyMission.escape;
}

function startRace() {
  race.active = true;
  race.index = 0;
  race.startedAt = timeSeconds;
  race.elapsed = 0;
  race.lastCompletionTime = null;
  uiState.mission = "Race started";
  systemEl.textContent = "Race route active";
  updateRouteGuide();
  updateHud();
}

function startDelivery() {
  delivery.active = true;
  delivery.phase = "pickup";
  uiState.mission = "Courier job started";
  systemEl.textContent = "Courier pickup active";
  updateRouteGuide();
  updateHud();
}

function startStoryMission() {
  storyMission.active = true;
  storyMission.phase = "contact";
  uiState.mission = "Story started: meet the contact";
  systemEl.textContent = "Story mission: First Heat";
  updateRouteGuide();
  updateHud();
}

function updateTracers(dt) {
  for (let i = tracers.length - 1; i >= 0; i -= 1) {
    const tracer = tracers[i];
    tracer.life -= dt;
    tracer.material.opacity = clamp(tracer.life / 0.16, 0, 1);
    if (tracer.life <= 0) {
      scene.remove(tracer.line);
      tracer.line.geometry.dispose();
      tracers.splice(i, 1);
    }
  }
}

function updateShellCasings(dt) {
  for (let i = shellCasings.length - 1; i >= 0; i -= 1) {
    const casing = shellCasings[i];
    casing.life -= dt;
    casing.mesh.position.addScaledVector(casing.velocity, dt);
    casing.velocity.y -= 8.2 * dt;
    casing.mesh.rotation.x += casing.spin.x * dt;
    casing.mesh.rotation.y += casing.spin.y * dt;
    casing.mesh.rotation.z += casing.spin.z * dt;
    casing.mesh.material.opacity = clamp(casing.life / casing.maxLife, 0, 1) * 0.95;
    if (casing.life <= 0) {
      scene.remove(casing.mesh);
      casing.mesh.geometry.dispose();
      casing.mesh.material.dispose();
      shellCasings.splice(i, 1);
    }
  }
}

function updateWeaponRecoil(dt) {
  weaponRecoil = Math.max(0, weaponRecoil - dt * 5.5);
}

function updateImpactBursts(dt) {
  for (let i = impactBursts.length - 1; i >= 0; i -= 1) {
    const burst = impactBursts[i];
    burst.life -= dt;
    burst.mesh.position.addScaledVector(burst.velocity, dt);
    burst.velocity.y -= 10 * dt;
    burst.mesh.material.opacity = clamp(burst.life / burst.maxLife, 0, 1);
    burst.mesh.scale.multiplyScalar(1 + dt * 0.7);
    if (burst.life <= 0) {
      scene.remove(burst.mesh);
      burst.mesh.geometry.dispose();
      burst.mesh.material.dispose();
      impactBursts.splice(i, 1);
    }
  }
}

function updateCollisionDebris(dt) {
  for (let i = collisionDebris.length - 1; i >= 0; i -= 1) {
    const debris = collisionDebris[i];
    debris.life -= dt;
    debris.mesh.position.addScaledVector(debris.velocity, dt);
    debris.velocity.y -= 8.5 * dt;
    debris.mesh.rotation.x += debris.spin.x * dt;
    debris.mesh.rotation.y += debris.spin.y * dt;
    debris.mesh.rotation.z += debris.spin.z * dt;
    debris.mesh.material.opacity = clamp(debris.life / debris.maxLife, 0, 1) * debris.opacity;
    if (debris.life <= 0) {
      scene.remove(debris.mesh);
      debris.mesh.geometry.dispose();
      debris.mesh.material.dispose();
      collisionDebris.splice(i, 1);
    }
  }
}

function updateSpikeStripSparks(dt) {
  for (let i = spikeStripSparks.length - 1; i >= 0; i -= 1) {
    const spark = spikeStripSparks[i];
    spark.life -= dt;
    spark.mesh.position.addScaledVector(spark.velocity, dt);
    spark.velocity.y -= 10.5 * dt;
    spark.mesh.rotation.x += spark.spin.x * dt;
    spark.mesh.rotation.y += spark.spin.y * dt;
    spark.mesh.rotation.z += spark.spin.z * dt;
    spark.mesh.material.opacity = clamp(spark.life / spark.maxLife, 0, 1) * spark.opacity;
    if (spark.life <= 0) {
      scene.remove(spark.mesh);
      spark.mesh.geometry.dispose();
      spark.mesh.material.dispose();
      spikeStripSparks.splice(i, 1);
    }
  }
}

function updateVehicleSmoke(dt) {
  for (let i = vehicleSmoke.length - 1; i >= 0; i -= 1) {
    const smoke = vehicleSmoke[i];
    smoke.life -= dt;
    smoke.mesh.position.addScaledVector(smoke.velocity, dt);
    smoke.mesh.material.opacity = clamp(smoke.life / smoke.maxLife, 0, 1) * smoke.opacity;
    smoke.mesh.scale.multiplyScalar(1 + dt * smoke.expand);
    if (smoke.life <= 0) {
      scene.remove(smoke.mesh);
      smoke.mesh.geometry.dispose();
      smoke.mesh.material.dispose();
      vehicleSmoke.splice(i, 1);
    }
  }
}

function updateExhaustPuffs(dt) {
  for (let i = exhaustPuffs.length - 1; i >= 0; i -= 1) {
    const puff = exhaustPuffs[i];
    puff.life -= dt;
    puff.mesh.position.addScaledVector(puff.velocity, dt);
    puff.mesh.material.opacity = clamp(puff.life / puff.maxLife, 0, 1) * puff.opacity;
    puff.mesh.scale.multiplyScalar(1 + dt * puff.expand);
    if (puff.life <= 0) {
      scene.remove(puff.mesh);
      puff.mesh.geometry.dispose();
      puff.mesh.material.dispose();
      exhaustPuffs.splice(i, 1);
    }
  }
}

function updateHeliDownwash(dt) {
  for (let i = heliDownwashPuffs.length - 1; i >= 0; i -= 1) {
    const puff = heliDownwashPuffs[i];
    puff.life -= dt;
    puff.mesh.position.addScaledVector(puff.velocity, dt);
    puff.mesh.scale.multiplyScalar(1 + dt * puff.expand);
    puff.mesh.material.opacity = clamp(puff.life / puff.maxLife, 0, 1) * puff.opacity;
    if (puff.life <= 0) {
      scene.remove(puff.mesh);
      puff.mesh.geometry.dispose();
      puff.mesh.material.dispose();
      heliDownwashPuffs.splice(i, 1);
    }
  }

  const activeHeli = playerMode === "heli" ? activeAircraft : null;
  if (activeHeli && activeHeli.group.position.y < 13 && timeSeconds % 0.12 < dt) {
    spawnHeliDownwash(activeHeli.group.position, 1.0);
  }
  if (policeHeli.group.visible && policeHeli.group.position.y < 18 && timeSeconds % 0.16 < dt) {
    spawnHeliDownwash(policeHeli.group.position, 0.72);
  }
}

function spawnHeliDownwash(position, intensity = 1) {
  const base = new THREE.Vector3(position.x, 0.18, position.z);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(range(1.2, 2.2) * intensity, 0.035, 8, 36),
    new THREE.MeshBasicMaterial({
      color: 0xd2c6a9,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    }),
  );
  ring.position.copy(base);
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);
  heliDownwashPuffs.push({
    mesh: ring,
    velocity: new THREE.Vector3(range(-0.12, 0.12), 0, range(-0.12, 0.12)),
    life: range(0.55, 0.9),
    maxLife: 0.9,
    opacity: 0.28,
    expand: range(1.4, 2.4),
  });
  stats.heliDownwashDetails += 1;

  for (let i = 0; i < 4; i += 1) {
    const angle = range(0, Math.PI * 2);
    const radius = range(0.8, 2.8) * intensity;
    const dust = new THREE.Mesh(
      new THREE.SphereGeometry(range(0.12, 0.28), 8, 6),
      new THREE.MeshBasicMaterial({
        color: 0xc8b996,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    );
    dust.position.set(base.x + Math.cos(angle) * radius, 0.24, base.z + Math.sin(angle) * radius);
    scene.add(dust);
    heliDownwashPuffs.push({
      mesh: dust,
      velocity: new THREE.Vector3(Math.cos(angle) * range(1.2, 3.0), range(0.05, 0.28), Math.sin(angle) * range(1.2, 3.0)),
      life: range(0.45, 0.78),
      maxLife: 0.78,
      opacity: 0.34,
      expand: range(1.5, 2.1),
    });
    stats.heliDownwashDetails += 1;
  }
}

function updatePlaneWake(dt) {
  for (let i = planeWakePuffs.length - 1; i >= 0; i -= 1) {
    const puff = planeWakePuffs[i];
    puff.life -= dt;
    puff.mesh.position.addScaledVector(puff.velocity, dt);
    puff.mesh.scale.multiplyScalar(1 + dt * puff.expand);
    puff.mesh.material.opacity = clamp(puff.life / puff.maxLife, 0, 1) * puff.opacity;
    if (puff.life <= 0) {
      scene.remove(puff.mesh);
      puff.mesh.geometry.dispose();
      puff.mesh.material.dispose();
      planeWakePuffs.splice(i, 1);
    }
  }

  if (playerMode !== "plane" || !activeAircraft || activeAircraft.speed < 24) return;
  activeAircraft.wakeTimer = (activeAircraft.wakeTimer ?? 0) - dt;
  if (activeAircraft.wakeTimer > 0) return;
  activeAircraft.wakeTimer = 0.08;
  spawnPlaneWake(activeAircraft, clamp(activeAircraft.speed / 38, 0.7, 1.25));
}

function spawnPlaneWake(craft, intensity = 1) {
  const forward = new THREE.Vector3(Math.sin(craft.heading), 0, Math.cos(craft.heading));
  const right = new THREE.Vector3(Math.cos(craft.heading), 0, -Math.sin(craft.heading));
  const material = new THREE.MeshBasicMaterial({
    color: 0xdbe8e4,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });

  for (const side of [-1, 1]) {
    const origin = new THREE.Vector3(side * 3.15, 0.02, -0.32);
    craft.group.localToWorld(origin);
    const streak = new THREE.Mesh(new THREE.SphereGeometry(range(0.18, 0.34) * intensity, 10, 7), material.clone());
    streak.position.copy(origin).addScaledVector(forward, range(-0.9, -1.8));
    streak.scale.set(3.8 * intensity, 0.46, 0.7);
    streak.rotation.set(craft.pitch * 0.45, craft.heading, craft.roll * 0.35, "YXZ");
    scene.add(streak);
    planeWakePuffs.push({
      mesh: streak,
      velocity: forward
        .clone()
        .multiplyScalar(range(-2.8, -1.2))
        .addScaledVector(right, side * range(0.08, 0.35))
        .add(new THREE.Vector3(0, range(-0.05, 0.08), 0)),
      life: range(0.72, 1.25),
      maxLife: 1.25,
      opacity: 0.3,
      expand: range(0.55, 0.95),
    });
    stats.planeWakeDetails += 1;
  }

  const tail = new THREE.Vector3(0, 0.02, -2.55);
  craft.group.localToWorld(tail);
  const propWash = new THREE.Mesh(
    new THREE.TorusGeometry(0.62 * intensity, 0.025, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0xe8f4ef,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  );
  propWash.position.copy(tail).addScaledVector(forward, -0.9);
  propWash.rotation.set(Math.PI / 2, 0, -craft.heading);
  scene.add(propWash);
  planeWakePuffs.push({
    mesh: propWash,
    velocity: forward.clone().multiplyScalar(range(-2.4, -1.0)),
    life: range(0.62, 1.0),
    maxLife: 1.0,
    opacity: 0.16,
    expand: range(0.75, 1.25),
  });
  stats.planeWakeDetails += 1;
}

function updateTireSmoke(dt) {
  for (let i = tireSmokePuffs.length - 1; i >= 0; i -= 1) {
    const puff = tireSmokePuffs[i];
    puff.life -= dt;
    puff.mesh.position.addScaledVector(puff.velocity, dt);
    puff.mesh.material.opacity = clamp(puff.life / puff.maxLife, 0, 1) * puff.opacity;
    puff.mesh.scale.multiplyScalar(1 + dt * puff.expand);
    if (puff.life <= 0) {
      scene.remove(puff.mesh);
      puff.mesh.geometry.dispose();
      puff.mesh.material.dispose();
      tireSmokePuffs.splice(i, 1);
    }
  }
}

function updateTireSpray(dt) {
  for (let i = tireSprayPuffs.length - 1; i >= 0; i -= 1) {
    const spray = tireSprayPuffs[i];
    spray.life -= dt;
    spray.mesh.position.addScaledVector(spray.velocity, dt);
    spray.mesh.material.opacity = clamp(spray.life / spray.maxLife, 0, 1) * spray.opacity;
    spray.mesh.scale.multiplyScalar(1 + dt * spray.expand);
    if (spray.life <= 0) {
      scene.remove(spray.mesh);
      spray.mesh.geometry.dispose();
      spray.mesh.material.dispose();
      tireSprayPuffs.splice(i, 1);
    }
  }
  if (!rainSystem.active) return;
  for (const item of dynamicVisuals) {
    if (!item.group?.userData?.wheels?.length || !item.body) continue;
    const speed = Math.hypot(item.body.velocity.x, item.body.velocity.z);
    if (speed < 4.2) continue;
    item.tireSprayTimer = (item.tireSprayTimer ?? range(0.02, 0.16)) - dt;
    if (item.tireSprayTimer > 0) continue;
    item.tireSprayTimer = range(0.08, 0.18);
    spawnTireSpray(item, speed);
  }
}

function spawnTireSpray(item, speed = 8) {
  const rearWheels = item.group.userData.wheels.filter((wheel) => wheel.position.z < 0);
  const wheelPool = rearWheels.length ? rearWheels : item.group.userData.wheels;
  const source = wheelPool[Math.floor(range(0, wheelPool.length))];
  const origin = source.position.clone();
  item.group.localToWorld(origin);
  origin.y = Math.max(0.22, origin.y + 0.08);
  const back = new THREE.Vector3(0, 0, -1).applyQuaternion(item.group.quaternion).normalize();
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(range(0.11, 0.22), 9, 6),
    new THREE.MeshBasicMaterial({
      color: 0xbfd2d4,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  mesh.position.copy(origin).addScaledVector(back, range(0.15, 0.42));
  mesh.scale.set(1.7, 0.45, 0.85);
  scene.add(mesh);
  tireSprayPuffs.push({
    mesh,
    velocity: back
      .multiplyScalar(range(1.2, 2.8) + speed * 0.08)
      .add(new THREE.Vector3(range(-0.18, 0.18), range(0.1, 0.38), range(-0.18, 0.18))),
    life: range(0.45, 0.82),
    maxLife: 0.82,
    opacity: 0.36,
    expand: range(1.2, 1.9),
  });
}

function activateHydrantSpray(hydrant, duration = 4.5) {
  hydrant.activeUntil = Math.max(hydrant.activeUntil, timeSeconds + duration);
  hydrant.cooldownUntil = timeSeconds + 1.2;
  hydrant.sprayGroup.userData.activeUntil = hydrant.activeUntil;
  if (hydrant.sprayGroup.parent === scene) {
    scene.remove(hydrant.sprayGroup);
    scene.add(hydrant.sprayGroup);
  }
  hydrant.sprayGroup.visible = true;
  spawnHydrantBurstVisual(hydrant.group.position, duration);
  const showcaseSpray = getHydrantShowcaseSpray();
  showcaseSpray.position.set(hydrant.group.position.x, 0, hydrant.group.position.z);
  showcaseSpray.visible = true;
  showcaseSpray.userData.activeUntil = hydrant.activeUntil;
  scene.remove(showcaseSpray);
  scene.add(showcaseSpray);
  showHydrantOverlay(hydrant.group.position, duration);
  stats.hydrantSprayActivations += 1;
}

function updateHydrantImpacts() {
  if (!hydrants.length || playerMode !== "car") return;
  const speed = Math.hypot(car.body.velocity.x, car.body.velocity.z);
  if (speed < 5.5 && Math.abs(carSpeed) < 5.5) return;
  for (const hydrant of hydrants) {
    if (timeSeconds < hydrant.cooldownUntil) continue;
    const dx = car.body.position.x - hydrant.group.position.x;
    const dz = car.body.position.z - hydrant.group.position.z;
    if (Math.hypot(dx, dz) < 1.15) {
      activateHydrantSpray(hydrant);
    }
  }
}

function spawnHydrantBurstVisual(position, duration = 4.5) {
  const group = new THREE.Group();
  group.position.set(position.x, 0, position.z);
  group.renderOrder = 240;

  const coreMaterial = new THREE.MeshBasicMaterial({
    color: 0xbffcff,
    depthTest: false,
    depthWrite: false,
  });
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.72, 4.8, 0.72), coreMaterial);
  core.position.y = 2.62;
  core.renderOrder = 240;
  core.frustumCulled = false;
  group.add(core);

  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.44, 4.9, 18),
    new THREE.MeshBasicMaterial({
      color: 0x75f4ff,
      depthTest: false,
      depthWrite: false,
    }),
  );
  inner.position.y = 2.68;
  inner.renderOrder = 241;
  inner.frustumCulled = false;
  group.add(inner);

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 14, 9),
    new THREE.MeshBasicMaterial({
      color: 0xe9feff,
      depthTest: false,
      depthWrite: false,
    }),
  );
  cap.position.y = 5.05;
  cap.scale.set(1.35, 0.7, 1.35);
  cap.renderOrder = 242;
  cap.frustumCulled = false;
  group.add(cap);

  const droplets = [];
  for (let i = 0; i < 10; i += 1) {
    const droplet = new THREE.Mesh(
      new THREE.SphereGeometry(0.075 + (i % 3) * 0.018, 8, 6),
      new THREE.MeshBasicMaterial({
        color: 0xd9fbff,
        depthTest: false,
        depthWrite: false,
      }),
    );
    const angle = (Math.PI * 2 * i) / 10;
    const radius = 0.42 + (i % 4) * 0.11;
    droplet.position.set(Math.cos(angle) * radius, 1.25 + i * 0.34, Math.sin(angle) * radius);
    droplet.userData.angle = angle;
    droplet.userData.radius = radius;
    droplet.userData.baseY = droplet.position.y;
    droplet.renderOrder = 243;
    droplet.frustumCulled = false;
    droplets.push(droplet);
    group.add(droplet);
  }

  const puddle = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 30),
    new THREE.MeshBasicMaterial({
      color: 0x82ddeb,
      transparent: true,
      opacity: 0.28,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  puddle.position.y = 0.17;
  puddle.rotation.x = -Math.PI / 2;
  puddle.renderOrder = 239;
  puddle.frustumCulled = false;
  group.add(puddle);

  scene.add(group);
  hydrantBurstVisuals.push({
    group,
    core,
    inner,
    cap,
    droplets,
    puddle,
    startedAt: timeSeconds,
    duration,
  });
}

function showHydrantOverlay(position, duration = 4.5) {
  hydrantOverlayState.visible = true;
  hydrantOverlayState.startedAt = timeSeconds;
  hydrantOverlayState.activeUntil = Math.max(hydrantOverlayState.activeUntil, timeSeconds + duration);
  hydrantOverlayState.position.set(position.x, 0, position.z);
}

function createHydrantOverlayTexture() {
  const textureCanvas = document.createElement("canvas");
  textureCanvas.width = 256;
  textureCanvas.height = 512;
  const ctx = textureCanvas.getContext("2d");
  ctx.clearRect(0, 0, textureCanvas.width, textureCanvas.height);

  const core = ctx.createLinearGradient(0, 0, textureCanvas.width, 0);
  core.addColorStop(0, "rgba(80, 214, 232, 0)");
  core.addColorStop(0.2, "rgba(92, 229, 246, 0.34)");
  core.addColorStop(0.46, "rgba(238, 254, 255, 0.94)");
  core.addColorStop(0.54, "rgba(255, 255, 255, 0.98)");
  core.addColorStop(0.82, "rgba(98, 227, 244, 0.4)");
  core.addColorStop(1, "rgba(80, 214, 232, 0)");
  ctx.fillStyle = core;
  ctx.fillRect(28, 56, 200, 430);

  const outer = ctx.createRadialGradient(128, 74, 4, 128, 96, 104);
  outer.addColorStop(0, "rgba(255, 255, 255, 0.96)");
  outer.addColorStop(0.36, "rgba(213, 252, 255, 0.66)");
  outer.addColorStop(0.76, "rgba(102, 226, 244, 0.18)");
  outer.addColorStop(1, "rgba(102, 226, 244, 0)");
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.ellipse(128, 84, 112, 54, 0, 0, Math.PI * 2);
  ctx.fill();

  const baseMist = ctx.createRadialGradient(128, 470, 6, 128, 470, 108);
  baseMist.addColorStop(0, "rgba(168, 244, 255, 0.48)");
  baseMist.addColorStop(0.42, "rgba(92, 220, 238, 0.22)");
  baseMist.addColorStop(1, "rgba(92, 220, 238, 0)");
  ctx.fillStyle = baseMist;
  ctx.beginPath();
  ctx.ellipse(128, 472, 106, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = "round";
  for (let i = 0; i < 12; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = 128 + side * (24 + i * 4);
    ctx.strokeStyle = i % 3 === 0 ? "rgba(255,255,255,0.66)" : "rgba(138,238,250,0.42)";
    ctx.lineWidth = 2.1 + (i % 4) * 0.55;
    ctx.beginPath();
    ctx.moveTo(128 + side * 12, 488);
    ctx.bezierCurveTo(x + side * 18, 342, x + side * 28, 186, 128 + side * (18 + (i % 4) * 12), 70 + (i % 3) * 18);
    ctx.stroke();
  }

  for (let i = 0; i < 34; i += 1) {
    const angle = i * 1.34;
    const radius = 28 + (i % 6) * 11;
    const x = 128 + Math.cos(angle) * radius;
    const y = 98 + (i % 17) * 21;
    ctx.fillStyle = `rgba(224, 253, 255, ${(0.28 + (i % 5) * 0.08).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.4 + (i % 4) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function drawHydrantOverlay() {
  const width = hydrantEffectCanvas.width;
  const height = hydrantEffectCanvas.height;
  if (!width || !height) return;

  const ctx = hydrantEffectContext;
  ctx.clearRect(0, 0, width, height);
  hydrantOverlayState.visiblePixels = 0;
  if (!hydrantOverlayState.visible || timeSeconds > hydrantOverlayState.activeUntil) {
    hydrantOverlayState.visible = false;
    hydrantOverlayState.lastScreen = null;
    hydrantEffectPlumeEl.style.display = "none";
    hydrantScreenOverlayGroup.visible = false;
    return;
  }

  const dpr = width / Math.max(1, window.innerWidth);
  const baseWorld = new THREE.Vector3(hydrantOverlayState.position.x, 0.34, hydrantOverlayState.position.z);
  const topWorld = new THREE.Vector3(hydrantOverlayState.position.x, 5.75, hydrantOverlayState.position.z);
  const base = baseWorld.project(camera);
  const top = topWorld.project(camera);
  if (![base.x, base.y, base.z, top.x, top.y, top.z].every(Number.isFinite) || base.z < -1 || base.z > 1) {
    hydrantOverlayState.lastScreen = null;
    hydrantEffectPlumeEl.style.display = "none";
    hydrantScreenOverlayGroup.visible = false;
    return;
  }

  const baseX = (base.x * 0.5 + 0.5) * width;
  const baseY = (-base.y * 0.5 + 0.5) * height;
  const topY = (-top.y * 0.5 + 0.5) * height;
  const age = Math.max(0, timeSeconds - hydrantOverlayState.startedAt);
  const pulse = 0.5 + Math.sin(timeSeconds * 13.0) * 0.5;
  const plumeHeight = clamp(Math.abs(baseY - topY) * 1.08, 120 * dpr, 470 * dpr);
  const plumeWidth = clamp(plumeHeight * (0.24 + pulse * 0.035), 46 * dpr, 145 * dpr);
  const centerX = baseX + Math.sin(timeSeconds * 7.6) * 4.5 * dpr;
  const crownY = baseY - plumeHeight;
  const cssWidth = (plumeWidth * 1.75) / dpr;
  const cssHeight = plumeHeight / dpr;
  const cssPulse = 0.72 + pulse * 0.2;
  hydrantEffectPlumeEl.style.display = "block";
  hydrantEffectPlumeEl.style.left = `${centerX / dpr}px`;
  hydrantEffectPlumeEl.style.top = `${crownY / dpr}px`;
  hydrantEffectPlumeEl.style.width = `${cssWidth}px`;
  hydrantEffectPlumeEl.style.height = `${cssHeight}px`;
  hydrantEffectPlumeEl.style.opacity = cssPulse.toFixed(3);
  hydrantEffectPlumeEl.style.backgroundColor = "rgba(195, 250, 255, 0.48)";
  hydrantEffectPlumeEl.style.background = `
    radial-gradient(ellipse at 50% 7%, rgba(255,255,255,0.98) 0%, rgba(219,253,255,0.78) 24%, rgba(117,232,247,0.28) 58%, rgba(117,232,247,0) 74%),
    linear-gradient(90deg, rgba(86,217,235,0.08) 0%, rgba(86,217,235,0.42) 16%, rgba(240,254,255,0.96) 47%, rgba(255,255,255,0.98) 52%, rgba(104,232,248,0.46) 78%, rgba(104,232,248,0.08) 100%),
    radial-gradient(ellipse at 50% 100%, rgba(88,209,229,0.38) 0%, rgba(88,209,229,0.18) 36%, rgba(88,209,229,0) 72%)
  `;
  hydrantScreenOverlayGroup.visible = true;
  hydrantScreenOverlayGroup.position.set(centerX / dpr, crownY / dpr + cssHeight * 0.5, 0);
  hydrantScreenOverlayPlane.scale.set(cssWidth, cssHeight, 1);
  hydrantScreenOverlayPlane.material.opacity = clamp(cssPulse + 0.1, 0.78, 0.98);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  const puddle = ctx.createRadialGradient(baseX, baseY + 7 * dpr, 2 * dpr, baseX, baseY + 7 * dpr, plumeWidth * 0.88);
  puddle.addColorStop(0, "rgba(210, 252, 255, 0.42)");
  puddle.addColorStop(0.42, "rgba(86, 210, 232, 0.22)");
  puddle.addColorStop(1, "rgba(86, 210, 232, 0)");
  ctx.fillStyle = puddle;
  ctx.beginPath();
  ctx.ellipse(baseX, baseY + 8 * dpr, plumeWidth * 0.82, 13 * dpr, 0, 0, Math.PI * 2);
  ctx.fill();

  const outerGradient = ctx.createLinearGradient(centerX, baseY, centerX, crownY);
  outerGradient.addColorStop(0, "rgba(90, 232, 247, 0.2)");
  outerGradient.addColorStop(0.38, "rgba(199, 252, 255, 0.54)");
  outerGradient.addColorStop(0.76, "rgba(248, 255, 255, 0.86)");
  outerGradient.addColorStop(1, "rgba(255, 255, 255, 0.48)");
  ctx.fillStyle = outerGradient;
  ctx.beginPath();
  ctx.moveTo(baseX - plumeWidth * 0.34, baseY);
  ctx.bezierCurveTo(
    centerX - plumeWidth * (0.56 + pulse * 0.07),
    baseY - plumeHeight * 0.36,
    centerX - plumeWidth * 0.48,
    crownY + plumeHeight * 0.18,
    centerX - plumeWidth * 0.14,
    crownY + plumeHeight * 0.03,
  );
  ctx.bezierCurveTo(
    centerX,
    crownY - plumeHeight * 0.08,
    centerX + plumeWidth * 0.44,
    crownY + plumeHeight * 0.08,
    centerX + plumeWidth * 0.32,
    baseY,
  );
  ctx.closePath();
  ctx.fill();

  const coreWidth = plumeWidth * (0.28 + pulse * 0.04);
  const coreGradient = ctx.createLinearGradient(baseX - coreWidth, 0, baseX + coreWidth, 0);
  coreGradient.addColorStop(0, "rgba(102, 235, 248, 0)");
  coreGradient.addColorStop(0.3, "rgba(209, 252, 255, 0.74)");
  coreGradient.addColorStop(0.52, "rgba(255, 255, 255, 0.96)");
  coreGradient.addColorStop(1, "rgba(90, 229, 246, 0)");
  ctx.fillStyle = coreGradient;
  ctx.fillRect(baseX - coreWidth * 0.5, crownY + plumeHeight * 0.08, coreWidth, plumeHeight * 0.9);

  ctx.lineCap = "round";
  for (let i = 0; i < 7; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const offset = side * (plumeWidth * (0.16 + i * 0.035));
    ctx.strokeStyle = i % 3 === 0 ? "rgba(255,255,255,0.62)" : "rgba(128,236,250,0.42)";
    ctx.lineWidth = (1.4 + (i % 3) * 0.55) * dpr;
    ctx.beginPath();
    ctx.moveTo(baseX + offset * 0.32, baseY - plumeHeight * 0.06);
    ctx.bezierCurveTo(
      centerX + offset * 0.8,
      baseY - plumeHeight * 0.38,
      centerX + offset * 1.1,
      crownY + plumeHeight * 0.28,
      centerX + offset * 0.55,
      crownY + plumeHeight * 0.08,
    );
    ctx.stroke();
  }

  const crown = ctx.createRadialGradient(centerX, crownY + plumeHeight * 0.08, 2 * dpr, centerX, crownY + plumeHeight * 0.08, plumeWidth * 0.68);
  crown.addColorStop(0, "rgba(255, 255, 255, 0.92)");
  crown.addColorStop(0.46, "rgba(212, 252, 255, 0.6)");
  crown.addColorStop(1, "rgba(130, 233, 248, 0)");
  ctx.fillStyle = crown;
  ctx.beginPath();
  ctx.ellipse(centerX, crownY + plumeHeight * 0.08, plumeWidth * 0.62, plumeWidth * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const droplet of hydrantOverlayState.droplets) {
    const rise = (age * 0.34 + droplet.phase * 0.13) % 1;
    const spread = plumeWidth * droplet.radius * (0.32 + rise * 0.72);
    const angle = droplet.angle + age * 1.85;
    const x = centerX + Math.cos(angle) * spread;
    const y = baseY - plumeHeight * (0.2 + rise * 0.82) + Math.sin(angle * 1.7) * 10 * dpr;
    const alpha = 0.78 * (1 - rise * 0.58);
    ctx.fillStyle = `rgba(224, 252, 255, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, droplet.size * dpr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  hydrantOverlayState.lastScreen = {
    x: Number((baseX / dpr).toFixed(1)),
    y: Number((baseY / dpr).toFixed(1)),
    topY: Number((crownY / dpr).toFixed(1)),
    plumeHeight: Number((plumeHeight / dpr).toFixed(1)),
    plumeWidth: Number((plumeWidth / dpr).toFixed(1)),
  };
  hydrantOverlayState.visiblePixels = Math.round((plumeHeight * plumeWidth * 0.42) / (dpr * dpr));
}

function renderHydrantScreenOverlay() {
  if (!hydrantScreenOverlayGroup.visible) return;
  const wasAutoClear = renderer.autoClear;
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.render(hydrantScreenOverlayScene, hydrantScreenOverlayCamera);
  renderer.getContext().flush();
  renderer.autoClear = wasAutoClear;
}

function updateHydrantBurstVisuals(dt) {
  if (hydrantShowcaseSpray?.visible && timeSeconds > (hydrantShowcaseSpray.userData.activeUntil ?? -1)) {
    hydrantShowcaseSpray.visible = false;
  }
  for (let i = hydrantBurstVisuals.length - 1; i >= 0; i -= 1) {
    const burst = hydrantBurstVisuals[i];
    const age = timeSeconds - burst.startedAt;
    const life = clamp(1 - age / Math.max(0.1, burst.duration), 0, 1);
    const pulse = 0.92 + Math.max(0, Math.sin(timeSeconds * 12.5)) * 0.16;
    burst.core.scale.set(0.92 + pulse * 0.08, pulse, 0.92 + pulse * 0.08);
    burst.inner.scale.set(0.86 + pulse * 0.08, pulse, 0.86 + pulse * 0.08);
    burst.cap.scale.set(1.18 + pulse * 0.2, 0.58 + pulse * 0.12, 1.18 + pulse * 0.2);
    burst.core.material.opacity = 0.76 + life * 0.2;
    burst.inner.material.opacity = 0.58 + life * 0.28;
    burst.cap.material.opacity = 0.48 + life * 0.42;
    for (const [index, droplet] of burst.droplets.entries()) {
      const rise = (age * 0.8 + index * 0.11) % 1;
      const radius = droplet.userData.radius * (0.8 + rise * 0.7);
      const angle = droplet.userData.angle + age * 1.2;
      droplet.position.set(Math.cos(angle) * radius, droplet.userData.baseY + rise * 1.3, Math.sin(angle) * radius);
      droplet.material.opacity = (0.25 + life * 0.55) * (1 - rise * 0.55);
    }
    burst.puddle.scale.setScalar(1 + Math.min(1, age * 0.45) * 0.45);
    burst.puddle.material.opacity = 0.14 + life * 0.14;
    if (age > burst.duration) {
      scene.remove(burst.group);
      burst.group.traverse((child) => {
        child.geometry?.dispose?.();
        child.material?.dispose?.();
      });
      hydrantBurstVisuals.splice(i, 1);
    }
  }
}

function spawnAmbientExhaust(dt) {
  for (const item of dynamicVisuals) {
    if (!item.group?.userData?.exhaustPoints?.length || !item.body) continue;
    const speed = Math.hypot(item.body.velocity.x, item.body.velocity.z);
    const idling = speed < 1.4 || item.braking;
    if (!idling) continue;
    item.exhaustTimer = (item.exhaustTimer ?? range(0.05, 0.3)) - dt;
    if (item.exhaustTimer > 0) continue;
    item.exhaustTimer = range(0.18, 0.42);
    spawnExhaustPuff(item);
  }
}

function spawnExhaustPuff(item) {
  const source = item.group.userData.exhaustPoints[Math.floor(range(0, item.group.userData.exhaustPoints.length))];
  const origin = source.clone();
  item.group.localToWorld(origin);
  const back = new THREE.Vector3(0, 0, -1).applyQuaternion(item.group.quaternion).normalize();
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(range(0.08, 0.16), 9, 7),
    new THREE.MeshBasicMaterial({
      color: 0xb8bbb4,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );
  mesh.position.copy(origin);
  scene.add(mesh);
  exhaustPuffs.push({
    mesh,
    velocity: back.multiplyScalar(range(0.3, 0.75)).add(new THREE.Vector3(range(-0.08, 0.08), range(0.2, 0.48), range(-0.08, 0.08))),
    life: range(0.75, 1.25),
    maxLife: 1.25,
    opacity: 0.36,
    expand: range(0.75, 1.1),
  });
}

function updateAnimatedProps(dt) {
  for (const item of animatedProps) {
    if (item.kind === "cloud") {
      item.group.position.x += item.drift * dt;
      if (item.group.position.x > 270) item.group.position.x = -270;
      item.group.rotation.y += 0.01 * dt;
      continue;
    }
    if (item.kind === "billboard" && item.material.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.sin(timeSeconds * 2.1 + item.phase) * 0.25;
      continue;
    }
    if (item.kind === "tower" && item.material.emissive) {
      item.material.emissiveIntensity = 1.2 + Math.sin(timeSeconds * 1.8 + item.phase) * 0.35;
      continue;
    }
    if (item.kind === "airportLight" && item.material.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.sin(timeSeconds * 5.5 + item.phase) * 0.28;
      continue;
    }
    if (item.kind === "airportBeacon") {
      item.group.rotation.y = timeSeconds * 1.45 + item.phase;
      item.whiteMaterial.opacity = 0.19 + Math.max(0, Math.sin(timeSeconds * 4.2 + item.phase)) * 0.08;
      item.greenMaterial.opacity = 0.16 + Math.max(0, Math.cos(timeSeconds * 4.2 + item.phase)) * 0.06;
      item.glassMaterial.emissiveIntensity = 0.72 + Math.sin(timeSeconds * 3.8 + item.phase) * 0.2;
      continue;
    }
    if (item.kind === "roadblockFlare" && item.material.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.max(0, Math.sin(timeSeconds * 10 + item.phase)) * 1.2;
      continue;
    }
    if (item.kind === "hospitalBeacon" && item.material.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.max(0, Math.sin(timeSeconds * 8.4 + item.phase)) * 1.25;
      continue;
    }
    if (item.kind === "constructionLight" && item.material.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.max(0, Math.sin(timeSeconds * 7.5 + item.phase)) * 1.0;
      continue;
    }
    if (item.kind === "constructionWorker") {
      const strike = Math.sin(timeSeconds * (item.role === "jackhammer" ? 18 : 5.4) + item.phase);
      const motion = item.role === "jackhammer" ? Math.abs(strike) : (strike + 1) * 0.5;
      item.tool.position.y = item.baseToolY + (item.role === "jackhammer" ? -motion * 0.065 : Math.sin(timeSeconds * 5.4 + item.phase) * 0.055);
      item.tool.rotation.z = item.baseToolRotZ + (item.role === "jackhammer" ? Math.sin(timeSeconds * 18 + item.phase) * 0.025 : strike * 0.18);
      for (const [index, limb] of item.limbs.entries()) {
        limb.rotation.x = (item.role === "jackhammer" ? -0.32 : -0.58) + strike * (index === 0 ? 0.08 : -0.08);
      }
      item.group.userData.motionAmount = Number(motion.toFixed(3));
      continue;
    }
    if (item.kind === "constructionDust") {
      const pulse = (Math.sin(timeSeconds * 7.8 + item.phase) + 1) * 0.5;
      const scale = item.baseScale * (0.82 + pulse * 0.9);
      item.group.scale.set(scale, scale, 1);
      item.material.opacity = item.baseOpacity * (0.42 + pulse * 0.9);
      item.group.rotation.z += dt * 0.12;
      item.group.userData.active = pulse > 0.2;
      continue;
    }
    if (item.kind === "windsock") {
      item.group.rotation.z = item.baseZ + Math.sin(timeSeconds * 1.9 + item.phase) * 0.16;
      item.group.rotation.y = Math.sin(timeSeconds * 1.3 + item.phase) * 0.12;
      continue;
    }
    if (item.kind === "boat") {
      item.group.position.y = item.baseY + Math.sin(timeSeconds * 1.2 + item.phase) * 0.12;
      item.group.rotation.z = Math.sin(timeSeconds * 1.4 + item.phase) * 0.025;
      continue;
    }
    if (item.kind === "buoy") {
      item.group.position.y = item.baseY + Math.sin(timeSeconds * 1.9 + item.phase) * 0.16;
      continue;
    }
    if (item.kind === "waterRipple") {
      const pulse = 0.75 + Math.sin(timeSeconds * 1.15 + item.phase) * 0.18;
      item.group.scale.set(item.baseScaleX * pulse, item.baseScaleY * (1.05 - pulse * 0.18), 1);
      item.group.material.opacity = 0.07 + Math.max(0, Math.sin(timeSeconds * 1.15 + item.phase)) * 0.08;
      continue;
    }
    if (item.kind === "boatWake") {
      const pulse = 0.82 + Math.sin(timeSeconds * 1.65 + item.phase) * 0.22;
      item.group.scale.set(item.baseScaleX * pulse, item.baseScaleY * (1.1 - pulse * 0.12), 1);
      item.group.material.opacity = item.baseOpacity + Math.max(0, Math.sin(timeSeconds * 1.65 + item.phase)) * 0.16;
      continue;
    }
    if (item.kind === "shoreFoam") {
      item.group.material.opacity = item.baseOpacity + Math.max(0, Math.sin(timeSeconds * 1.45 + item.phase)) * 0.2;
      continue;
    }
    if (item.kind === "hydrantSpray") {
      const active = timeSeconds <= (item.group.userData.activeUntil ?? -1);
      item.group.visible = active;
      if (!active) continue;
      const pulse = 0.86 + Math.max(0, Math.sin(timeSeconds * 13.5 + item.phase)) * 0.22;
      item.jet.scale.set(1.04 + pulse * 0.16, pulse, 1.04 + pulse * 0.16);
      item.jet.material.opacity = 0.72 + pulse * 0.18;
      if (item.column) {
        item.column.scale.set(1.08 + pulse * 0.18, pulse, 1.08 + pulse * 0.18);
        item.column.material.opacity = 0.78 + pulse * 0.16;
      }
      for (const sheet of item.sheets ?? []) {
        sheet.scale.x = 0.82 + Math.sin(timeSeconds * 8.5 + item.phase) * 0.08;
        sheet.material.opacity = 0.1 + pulse * 0.07;
      }
      for (const [index, puff] of (item.mistPuffs ?? []).entries()) {
        const wobble = Math.sin(timeSeconds * 4.8 + puff.userData.phase);
        puff.position.x = Math.cos(timeSeconds * 1.2 + index) * (0.12 + index * 0.025);
        puff.position.z = Math.sin(timeSeconds * 1.1 + index) * (0.1 + index * 0.022);
        puff.position.y = puff.userData.baseY + wobble * 0.05;
        puff.scale.set(1.15 + pulse * 0.3, 1.65 + pulse * 0.42, 1.05 + pulse * 0.25);
        puff.material.opacity = 0.18 + Math.max(0, wobble) * 0.16;
      }
      item.crown.scale.setScalar(0.82 + Math.sin(timeSeconds * 5.4 + item.phase) * 0.12);
      item.crown.material.opacity = 0.24 + Math.max(0, Math.sin(timeSeconds * 5.4 + item.phase)) * 0.18;
      for (const droplet of item.droplets) {
        const rise = (timeSeconds * 1.8 + droplet.userData.phase) % 1;
        const radius = droplet.userData.radius * (0.8 + rise * 0.75);
        const angle = droplet.userData.angle + timeSeconds * 0.8;
        droplet.position.set(Math.cos(angle) * radius, 1.0 + rise * 2.55, Math.sin(angle) * radius);
        droplet.material.opacity = 0.78 * (1 - rise * 0.62);
      }
      item.puddle.scale.setScalar(1.0 + Math.sin(timeSeconds * 3.0 + item.phase) * 0.05);
      item.puddle.material.opacity = 0.18 + Math.max(0, Math.sin(timeSeconds * 2.4 + item.phase)) * 0.08;
      continue;
    }
    if (item.kind === "streetSteam") {
      const lift = (timeSeconds * 0.28 + item.phase) % 1;
      item.group.position.y = item.baseY + lift * 0.48;
      item.group.scale.set(item.baseScaleX * (0.9 + lift * 0.34), item.baseScaleY * (0.88 + lift * 0.28), 1);
      item.group.material.opacity = item.baseOpacity * (1.05 - lift * 0.62);
      item.group.rotation.y += dt * 0.12;
      continue;
    }
    if (item.kind === "windLitter") {
      const gust = Math.sin(timeSeconds * 1.8 + item.phase);
      const flutter = Math.sin(timeSeconds * 7.5 + item.phase);
      item.group.position.x = item.baseX + gust * item.drift;
      item.group.position.z = item.baseZ + Math.cos(timeSeconds * 1.35 + item.phase) * item.drift * 0.46;
      item.group.position.y = 0.19 + Math.max(0, flutter) * 0.05;
      item.group.rotation.z = item.baseRotZ + gust * 0.18 + flutter * 0.08;
      item.group.rotation.y = flutter * 0.1;
      continue;
    }
    if (item.kind === "civicFlag") {
      const wave = Math.sin(timeSeconds * 2.4 + item.phase);
      item.group.scale.x = item.baseScaleX * (0.94 + wave * 0.06);
      item.group.rotation.y = item.baseY + wave * 0.08;
      continue;
    }
    if (item.kind === "beachFlag") {
      item.group.rotation.y = item.baseY + Math.sin(timeSeconds * 2.7 + item.phase) * 0.1;
      item.group.scale.x = 1 + Math.sin(timeSeconds * 3.1 + item.phase) * 0.05;
      continue;
    }
    if (item.kind === "civicFountain" && item.material) {
      const pulse = 0.86 + Math.max(0, Math.sin(timeSeconds * 3.2 + item.phase)) * 0.24;
      item.group.scale.y = item.baseScaleY * pulse;
      item.material.opacity = 0.34 + pulse * 0.18;
      continue;
    }
    if (item.kind === "industrialLight" && item.material?.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.sin(timeSeconds * 2.7 + item.phase) * 0.18;
      continue;
    }
    if (item.kind === "railSignal" && item.material?.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.max(0, Math.sin(timeSeconds * 6.5 + item.phase)) * 1.1;
      continue;
    }
    if (item.kind === "railGateArm") {
      let loweredAmount = 0;
      if (item.forceLoweredUntil > 0 && timeSeconds <= item.forceLoweredUntil) {
        loweredAmount = 1;
      } else {
        const cycle = (timeSeconds * 0.72 + item.phase) % 9;
        if (cycle < 1.4) {
          loweredAmount = THREE.MathUtils.smoothstep(cycle / 1.4, 0, 1);
        } else if (cycle < 5.8) {
          loweredAmount = 1;
        } else if (cycle < 7.2) {
          loweredAmount = 1 - THREE.MathUtils.smoothstep((cycle - 5.8) / 1.4, 0, 1);
        }
      }
      item.group.rotation.z = THREE.MathUtils.lerp(item.raisedZ, item.loweredZ, loweredAmount);
      item.group.userData.loweredAmount = Number(loweredAmount.toFixed(3));
      continue;
    }
    if (item.kind === "railGateLamp" && item.material?.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.max(0, Math.sin(timeSeconds * 7.5 + item.phase)) * 1.25;
      continue;
    }
    if (item.kind === "bankAtmScreen" && item.material?.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.max(0, Math.sin(timeSeconds * 3.6 + item.phase)) * 0.35;
      continue;
    }
    if (item.kind === "bankSecurityLight" && item.material?.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.max(0, Math.sin(timeSeconds * 4.4 + item.phase)) * 0.45;
      continue;
    }
    if (item.kind === "motelNeon" && item.material?.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.max(0, Math.sin(timeSeconds * 5.2 + item.phase)) * 0.55;
      continue;
    }
    if (item.kind === "motelPool" && item.material) {
      item.material.opacity = item.baseOpacity + Math.sin(timeSeconds * 2.1 + item.phase) * 0.08;
      item.group.scale.x = 1 + Math.sin(timeSeconds * 1.8 + item.phase) * 0.012;
      continue;
    }
    if (item.kind === "parkLight" && item.material?.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.max(0, Math.sin(timeSeconds * 2.8 + item.phase)) * 0.24;
      continue;
    }
    if (item.kind === "parkWater" && item.material) {
      item.material.opacity = item.baseOpacity + Math.max(0, Math.sin(timeSeconds * 2.6 + item.phase)) * 0.16;
      item.group.scale.y = 0.88 + Math.max(0, Math.sin(timeSeconds * 2.2 + item.phase)) * 0.18;
      continue;
    }
    if (item.kind === "drainWater" && item.material) {
      item.material.opacity = item.baseOpacity + Math.max(0, Math.sin(timeSeconds * 1.8 + item.phase)) * 0.12;
      item.group.scale.x = 1 + Math.sin(timeSeconds * 1.4 + item.phase) * 0.018;
      continue;
    }
    if (item.kind === "drainBeacon" && item.material?.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.max(0, Math.sin(timeSeconds * 5.8 + item.phase)) * 0.7;
      continue;
    }
    if (item.kind === "rangeNeon" && item.material?.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.max(0, Math.sin(timeSeconds * 4.8 + item.phase)) * 0.42;
      continue;
    }
    if (item.kind === "rangeTargetLight" && item.material?.emissive) {
      item.material.emissiveIntensity = item.baseIntensity + Math.max(0, Math.sin(timeSeconds * 3.6 + item.phase)) * 0.36;
      continue;
    }
    if (item.kind === "garage") {
      item.group.material.opacity = 0.16 + Math.sin(timeSeconds * 2.5 + item.phase) * 0.05;
      item.group.rotation.z += dt * 0.35;
    }
  }
}

function updateRouteGuide() {
  const target = getActiveObjectiveTarget();
  if (!target) {
    routeGuide.line.visible = false;
    for (const chevron of routeGuide.chevrons) chevron.visible = false;
    return;
  }

  const player = getPlayerPosition();
  const dx = target.x - player.x;
  const dz = target.z - player.z;
  const distance = Math.hypot(dx, dz);
  const heading = Math.atan2(dx, dz);
  const points = [
    new THREE.Vector3(player.x, 0.24, player.z),
    new THREE.Vector3((player.x + target.x) / 2, 0.28 + Math.sin(timeSeconds * 4) * 0.04, (player.z + target.z) / 2),
    new THREE.Vector3(target.x, 0.24, target.z),
  ];
  routeGuide.geometry.setFromPoints(points);
  routeGuide.geometry.attributes.position.needsUpdate = true;
  routeGuide.line.visible = true;
  routeGuide.line.material.opacity = 0.48 + Math.sin(timeSeconds * 5) * 0.22;

  for (let i = 0; i < routeGuide.chevrons.length; i += 1) {
    const chevron = routeGuide.chevrons[i];
    const spacing = 7 + i * 6.5;
    if (spacing > distance - 5) {
      chevron.visible = false;
      continue;
    }
    const t = spacing / Math.max(distance, 1);
    chevron.position.set(player.x + dx * t, 0.34, player.z + dz * t);
    chevron.rotation.set(Math.PI / 2, heading, Math.PI);
    chevron.material.opacity = 0.38 + Math.sin(timeSeconds * 6 - i * 0.55) * 0.22;
    chevron.scale.setScalar(0.85 + Math.sin(timeSeconds * 4 - i * 0.5) * 0.08);
    chevron.visible = true;
  }
}

function updateTimeOfDay(dt) {
  worldClockMinutes = (worldClockMinutes + dt * 4) % 1440;
  const dayT = worldClockMinutes / 1440;
  const sunAngle = dayT * Math.PI * 2 - Math.PI / 2;
  const sunHeight = Math.sin(sunAngle);
  const daylight = clamp(sunHeight * 0.8 + 0.35, 0.12, 1);
  const warm = 1 - Math.abs(dayT - 0.75) * 3.4;

  sun.position.set(Math.cos(sunAngle) * 145, 35 + daylight * 120, Math.sin(sunAngle) * 105);
  sun.intensity = 0.9 + daylight * 2.5;
  hemi.intensity = 0.65 + daylight * 1.25;
  scene.fog.color.setHex(daylight < 0.25 ? 0x263344 : warm > 0.1 ? 0xa98563 : 0x8db7c9);
  scene.background.setHex(daylight < 0.25 ? 0x1c2735 : warm > 0.1 ? 0x9e9f8b : 0x8db7c9);
  if (atmosphereState.skyMaterial) {
    const uniforms = atmosphereState.skyMaterial.uniforms;
    if (daylight < 0.25) {
      uniforms.topColor.value.setHex(0x111a2b);
      uniforms.midColor.value.setHex(0x223241);
      uniforms.bottomColor.value.setHex(0x302d36);
    } else if (warm > 0.1) {
      uniforms.topColor.value.setHex(0x315f88);
      uniforms.midColor.value.setHex(0x7e8d9a);
      uniforms.bottomColor.value.setHex(0xe0a04f);
    } else {
      uniforms.topColor.value.setHex(0x3f80a9);
      uniforms.midColor.value.setHex(0x8ab7c8);
      uniforms.bottomColor.value.setHex(0xf0c987);
    }
  }
  if (atmosphereState.sunDisk) {
    atmosphereState.sunDisk.visible = daylight > 0.18;
    atmosphereState.sunDisk.material.opacity = clamp(daylight * 0.92, 0, 0.92);
  }
  const nightVisibility = clamp((0.34 - daylight) / 0.22, 0, 1);
  if (atmosphereState.moonDisk) {
    atmosphereState.moonDisk.visible = nightVisibility > 0.04;
    atmosphereState.moonDisk.material.opacity = nightVisibility * 0.88;
    atmosphereState.moonDisk.lookAt(camera.position);
  }
  if (atmosphereState.stars) {
    atmosphereState.stars.visible = nightVisibility > 0.04;
    atmosphereState.stars.material.opacity = nightVisibility * 0.72;
  }
}

function updateWeather(dt) {
  rainSystem.active = weatherState === "Rain";
  rainSystem.group.visible = rainSystem.active;
  materials.asphalt.color.setHex(rainSystem.active ? 0x11181a : palette.asphalt);
  materials.asphalt.roughness = rainSystem.active ? 0.42 : 0.9;
  materials.asphalt.metalness = rainSystem.active ? 0.08 : 0;
  materials.roadLine.roughness = rainSystem.active ? 0.36 : 0.6;
  materials.sidewalk.color.setHex(rainSystem.active ? 0x7d8885 : palette.sidewalk);
  for (const ped of pedestrians) {
    if (ped.umbrella) ped.umbrella.visible = rainSystem.active && !ped.downed;
  }
  for (const puddle of puddles) {
    puddle.visible = rainSystem.active;
    puddle.material.opacity = rainSystem.active ? 0.22 + Math.sin(timeSeconds * 1.8 + puddle.position.x) * 0.025 : 0;
  }
  for (const sheen of wetRoadReflections) {
    sheen.visible = rainSystem.active;
    sheen.material.opacity = rainSystem.active ? 0.11 + Math.sin(timeSeconds * 1.4 + sheen.userData.phase) * 0.025 : 0;
  }
  for (const splash of rainSystem.splashes) {
    splash.visible = rainSystem.active;
    if (!rainSystem.active) {
      splash.material.opacity = 0;
      continue;
    }
    const pulse = (Math.sin(timeSeconds * 5.8 + splash.userData.phase) + 1) * 0.5;
    splash.scale.setScalar(splash.userData.baseScale * (0.72 + pulse * 1.15));
    splash.material.opacity = 0.05 + (1 - pulse) * 0.18;
  }
  if (!rainSystem.active) return;

  const player = getPlayerPosition();
  rainSystem.group.position.set(player.x, 0, player.z);
  for (const drop of rainSystem.drops) {
    drop.line.visible = true;
    drop.line.position.y -= drop.speed * dt;
    drop.line.position.x -= 4.5 * dt;
    if (drop.line.position.y < 0.8) {
      drop.line.position.set(range(-55, 55), range(18, 38), range(-55, 55));
    }
  }
}

function spawnLightningBolt(x, z) {
  const group = new THREE.Group();
  const origin = new THREE.Vector3(x, 58, z);
  const points = [origin.clone()];
  let cursor = origin.clone();
  for (let i = 1; i <= 8; i += 1) {
    cursor = new THREE.Vector3(
      x + range(-3.6, 3.6) * (i / 8),
      58 - i * range(5.4, 7.1),
      z + range(-3.4, 3.4) * (i / 8),
    );
    points.push(cursor);
  }
  points[points.length - 1].y = 1.2;

  const materialsForBolt = [];
  const addTube = (tubePoints, radius, color, opacity) => {
    const curve = new THREE.CatmullRomCurve3(tubePoints);
    const material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, radius, 7, false), material);
    group.add(mesh);
    materialsForBolt.push(material);
    stats.lightningDetails += 1;
  };

  addTube(points, 0.11, 0xf4fbff, 0.96);
  addTube(points, 0.34, 0x86bdff, 0.26);
  for (let i = 2; i < points.length - 2; i += 2) {
    const branchStart = points[i];
    const branchEnd = branchStart
      .clone()
      .add(new THREE.Vector3(range(-5.6, 5.6), range(-4.5, -1.8), range(-4.8, 4.8)));
    addTube([branchStart, branchStart.clone().lerp(branchEnd, 0.55).add(new THREE.Vector3(range(-1.1, 1.1), 0, range(-1.1, 1.1))), branchEnd], 0.055, 0xe8f7ff, 0.78);
  }

  scene.add(group);
  lightningBolts.push({ group, materials: materialsForBolt, life: 0.72, maxLife: 0.72 });
  lightningFlash = 0.95;
  while (lightningBolts.length > 5) {
    const old = lightningBolts.shift();
    disposeLightningBolt(old);
  }
  return group;
}

function updateLightning(dt) {
  if (lightningFlash > 0) {
    const flash = lightningFlash;
    sun.intensity += flash * 2.2;
    hemi.intensity += flash * 0.7;
    lightningFlash = Math.max(0, lightningFlash - dt * 2.8);
  }
  for (let i = lightningBolts.length - 1; i >= 0; i -= 1) {
    const bolt = lightningBolts[i];
    bolt.life -= dt;
    const opacity = clamp(bolt.life / bolt.maxLife, 0, 1);
    for (const material of bolt.materials) {
      material.opacity = (material.opacity > 0.4 ? 0.96 : 0.26) * opacity;
    }
    if (bolt.life <= 0) {
      disposeLightningBolt(bolt);
      lightningBolts.splice(i, 1);
    }
  }
}

function disposeLightningBolt(bolt) {
  scene.remove(bolt.group);
  bolt.group.traverse((child) => {
    child.geometry?.dispose?.();
    child.material?.dispose?.();
  });
}

function keepPlayerStable() {
  if (playerMode !== "car") return;
  car.body.position.y = Math.max(0.62, car.body.position.y);
  car.body.velocity.y = 0;
  const forward = new CANNON.Vec3(Math.sin(carHeading), 0, Math.cos(carHeading));
  carSpeed = clamp(
    car.body.velocity.x * forward.x + car.body.velocity.z * forward.z,
    -12,
    34,
  );
}

function syncVisuals() {
  for (const item of dynamicVisuals) {
    item.group.position.copy(item.body.position);
    item.group.quaternion.copy(item.body.quaternion);
    if (item.body.userData?.type === "playerVehicle") {
      item.group.rotateZ(carVisualRoll);
      item.group.rotateX(carVisualPitch);
    }
    if (item.group.userData.wheels) {
      const isPlayerVehicle = item.body.userData?.type === "playerVehicle";
      const groundSpeed = Math.hypot(item.body.velocity.x, item.body.velocity.z);
      const showcaseActive = isPlayerVehicle && wheelShowcaseTimer > 0;
      const spin =
        groundSpeed *
        (isPlayerVehicle && carSpeed < 0 ? -1 : 1);
      const steer =
        isPlayerVehicle
          ? showcaseActive
            ? wheelShowcaseSteer
            : carTurnInput * 0.22
          : 0;
      const tireFlatten = isPlayerVehicle ? clamp(tireDamageTimer / 8, 0, 1) : 0;
      for (const wheel of item.group.userData.wheels) {
        wheel.rotation.x += spin * 0.035;
        const isFrontWheel = Boolean(wheel.userData?.isFrontWheel) || (Math.abs(wheel.position.z) > 1.2 && wheel.position.z > 0.5);
        if (isFrontWheel) {
          wheel.rotation.y = steer;
        }
        if (isPlayerVehicle) {
          wheel.scale.set(1 + tireFlatten * 0.08, 1 - tireFlatten * 0.42, 1 + tireFlatten * 0.12);
        }
      }
      for (const blur of item.group.userData.wheelMotionBlurs ?? []) {
        const visible = showcaseActive || groundSpeed > 12;
        blur.visible = visible;
        blur.material.opacity = visible ? clamp(groundSpeed / 52, 0.16, 0.36) : 0;
      }
      updateVehicleLights(item);
      updateVehicleDoors(item);
      updateBusDoors(item);
      updateVehicleWipers(item);
      updateDashboardGauges(item);
    }
  }

  for (const ped of pedestrians) {
    ped.group.position.copy(ped.body.position);
    if (!ped.downed) {
      ped.group.rotation.y = Math.atan2(ped.direction.x, ped.direction.z);
      ped.group.rotation.z = 0;
      const pace = Math.hypot(ped.body.velocity.x, ped.body.velocity.z);
      const swing = Math.sin(timeSeconds * 7.4 + ped.walkPhase) * clamp(pace, 0, 1.2);
      if (ped.limbs) {
        if (ped.panicTimer > 0) {
          const alarm = Math.sin(timeSeconds * 13 + ped.walkPhase) * 0.16;
          ped.limbs.arms[0].position.set(-0.42, 1.02, 0.02);
          ped.limbs.arms[1].position.set(0.42, 1.02, 0.02);
          ped.limbs.arms[0].rotation.x = alarm;
          ped.limbs.arms[1].rotation.x = -alarm;
          ped.limbs.arms[0].rotation.z = -0.72;
          ped.limbs.arms[1].rotation.z = 0.72;
          ped.limbs.legs[0].rotation.x = -swing * 0.76;
          ped.limbs.legs[1].rotation.x = swing * 0.76;
        } else {
          ped.limbs.arms[0].position.set(-0.28, 0.68, 0.02);
          ped.limbs.arms[1].position.set(0.28, 0.68, 0.02);
          ped.limbs.arms[0].rotation.x = swing * 0.45;
          ped.limbs.arms[1].rotation.x = -swing * 0.45;
          ped.limbs.arms[0].rotation.z = 0;
          ped.limbs.arms[1].rotation.z = 0;
          ped.limbs.legs[0].rotation.x = -swing * 0.55;
          ped.limbs.legs[1].rotation.x = swing * 0.55;
        }
      }
    }
  }
}

function updateVehicleDoors(item) {
  const doors = item.group.userData.doors ?? [];
  if (!doors.length) return;
  const isPlayer = item.body.userData?.type === "playerVehicle";
  const target = isPlayer ? item.group.userData.doorOpenTarget ?? 0 : 0;
  const current = item.group.userData.doorOpenAmount ?? 0;
  const amount = THREE.MathUtils.lerp(current, target, 0.22);
  item.group.userData.doorOpenAmount = amount;
  for (const door of doors) {
    door.pivot.rotation.y = -door.side * amount * 1.08;
  }
}

function updateBusDoors(item) {
  const doors = item.group.userData.busDoors ?? [];
  if (!doors.length) return;
  const target = item.group.userData.busDoorOpenTarget ?? 0;
  const current = item.group.userData.busDoorOpenAmount ?? 0;
  const amount = THREE.MathUtils.lerp(current, target, 0.24);
  item.group.userData.busDoorOpenAmount = amount;
  for (const door of doors) {
    door.position.x = door.userData.closedX - amount * 0.34;
    door.position.z = door.userData.closedZ + (door.userData.openDirection ?? 1) * amount * 0.16;
    door.rotation.y = -amount * 0.24;
  }
}

function updateDashboardGauges(item) {
  const gauges = item.group.userData.dashboardGauges ?? [];
  if (!gauges.length) return;
  const speedRatio = clamp(Math.abs(carSpeed) / 42, 0, 1);
  const fuelRatio = clamp(uiState.fuel / 100, 0, 1);
  for (const gauge of gauges) {
    const ratio = gauge.type === "fuel" ? fuelRatio : speedRatio;
    gauge.needle.rotation.z = 2.12 - ratio * 4.24;
  }
}

function updateVehicleWipers(item) {
  const wipers = item.group.userData.windshieldWipers ?? [];
  if (!wipers.length) return;
  const active = weatherState === "Rain";
  const sweep = active ? Math.sin(timeSeconds * 9.5) * 0.52 : -0.32;
  for (const wiper of wipers) {
    wiper.rotation.y = wiper.userData.baseYaw + sweep;
  }
}

function updateVehicleLights(item) {
  const isPlayer = item.body.userData?.type === "playerVehicle";
  const speed = Math.hypot(item.body.velocity.x, item.body.velocity.z);
  const braking = isPlayer ? carBrakeInput : Boolean(item.braking);
  const reversing = isPlayer ? carSpeed < -1.5 : false;
  const signalSide =
    isPlayer
      ? Math.abs(carTurnInput) > 0.3
        ? carTurnInput > 0 ? "left" : "right"
        : null
      : item.signalSide ?? null;
  const hazardActive = isPlayer && (item.group.userData.hazardLightsForced || item.group.userData.damageLevel === "critical");
  const blinkOn = Math.sin(timeSeconds * 8) > 0 || (hazardActive && timeSeconds < (item.group.userData.hazardLightsOnUntil ?? -1));
  const minutes = worldClockMinutes % (24 * 60);
  const headlightsOn = weatherState === "Rain" || minutes >= 19 * 60 || minutes <= 6 * 60;

  for (const light of item.group.userData.headlights ?? []) {
    light.material.emissiveIntensity = headlightsOn ? 2.4 : 0.5;
  }
  for (const beam of item.group.userData.headlightBeams ?? []) {
    beam.visible = headlightsOn;
    beam.material.opacity = headlightsOn ? (isPlayer ? 0.15 : 0.08) : 0;
  }
  for (const light of item.group.userData.brakeLights ?? []) {
    light.material.emissiveIntensity = braking ? 2.7 : speed > 0.5 ? 0.55 : 0.18;
  }
  for (const light of item.group.userData.reverseLights ?? []) {
    light.material.emissiveIntensity = reversing ? 1.9 : 0.08;
  }
  for (const light of item.group.userData.turnSignals ?? []) {
    const active = hazardActive ? blinkOn : signalSide === light.userData.side && blinkOn;
    light.material.emissiveIntensity = active ? 4.2 : 0.08;
    light.scale.setScalar(active ? 1.18 : 1);
  }
  for (const glow of item.group.userData.turnSignalGlows ?? []) {
    const active = hazardActive ? blinkOn : signalSide === glow.userData.side && blinkOn;
    glow.visible = active;
    glow.material.opacity = active ? 0.62 : 0;
    const pulse = 1 + Math.sin(timeSeconds * 18) * 0.08;
    glow.scale.setScalar(active ? pulse : 1);
  }
}

function updateCamera(dt) {
  if (cameraOverride) {
    camera.position.copy(cameraOverride.position);
    camera.lookAt(cameraOverride.lookAt);
    updateViewWeapon();
    return;
  }

  const target = getPlayerPosition();
  const heading = getPlayerHeading();
  const backDistance = playerMode === "plane" ? 24 : playerMode === "heli" ? 18 : playerMode === "foot" ? 6.6 : 14;
  const height = playerMode === "foot" ? 3.9 : playerMode === "car" ? 7.5 : 10;

  tmpForward.set(Math.sin(heading), 0, Math.cos(heading));
  tmpTarget.copy(target).addScaledVector(tmpForward, -backDistance);
  tmpTarget.y += height;
  if (cameraTrauma > 0.001) {
    const shake = cameraTrauma * cameraTrauma;
    tmpTarget.x += Math.sin(timeSeconds * 41.7) * shake * 0.8;
    tmpTarget.y += Math.cos(timeSeconds * 37.2) * shake * 0.45;
    tmpTarget.z += Math.sin(timeSeconds * 29.6) * shake * 0.8;
    cameraTrauma = Math.max(0, cameraTrauma - dt * 1.8);
  }

  camera.position.lerp(tmpTarget, 1 - Math.pow(0.001, dt));
  tmpVec3.copy(target);
  tmpVec3.y += playerMode === "foot" ? 1.2 : playerMode === "car" ? 2.4 : 1.4;
  camera.lookAt(tmpVec3);
  updateViewWeapon();
}

function updateViewWeapon() {
  if (playerMode !== "foot" || !playerPed.group.visible) {
    viewWeapon.visible = false;
    return;
  }

  camera.getWorldDirection(tmpForward);
  tmpCameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
  tmpCameraUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
  viewWeapon.visible = true;
  viewWeapon.position
    .copy(camera.position)
    .addScaledVector(tmpForward, 1.9 - weaponRecoil * 0.34)
    .addScaledVector(tmpCameraRight, 0.56)
    .addScaledVector(tmpCameraUp, -0.46 + weaponRecoil * 0.12);
  viewWeapon.quaternion.copy(camera.quaternion);
  viewWeapon.rotateY(Math.PI);
  viewWeapon.rotateX(-weaponRecoil * 0.32);
}

function updateHud() {
  uiState.speedMph = Math.round(Math.abs(getPlayerSpeed()) * 2.237);
  cashEl.textContent = `$${uiState.cash}`;
  wantedEl.textContent = String(uiState.wanted);
  wantedStarsEl.textContent = "★".repeat(uiState.wanted) + "☆".repeat(5 - uiState.wanted);
  vehicleEl.textContent = uiState.vehicle;
  speedEl.textContent = `${uiState.speedMph} mph`;
  ammoEl.textContent = `${weaponState.ammo} / ${weaponState.maxAmmo}`;
  const hours = Math.floor(worldClockMinutes / 60);
  const minutes = Math.floor(worldClockMinutes % 60);
  clockEl.textContent = `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
  weatherEl.textContent = weatherState;
  healthValueEl.textContent = `${Math.round(uiState.health)}%`;
  nitroValueEl.textContent = `${Math.round(uiState.nitro)}%`;
  fuelValueEl.textContent = `${Math.round(uiState.fuel)}%`;
  healthFillEl.style.width = `${clamp(uiState.health, 0, 100)}%`;
  nitroFillEl.style.width = `${clamp(uiState.nitro, 0, 100)}%`;
  fuelFillEl.style.width = `${clamp(uiState.fuel, 0, 100)}%`;
  car.group.userData.damageLevel = uiState.health < 35 ? "critical" : uiState.health < 70 ? "damaged" : "clean";
  car.group.traverse((child) => {
    if (!child.material?.color || child.userData.damageTinted) return;
    if (car.group.userData.damageLevel === "critical" && child.material.metalness !== undefined) {
      child.material.color.multiplyScalar(0.92);
      child.userData.damageTinted = true;
    }
  });
  for (const mark of car.group.userData.damageMarks ?? []) {
    mark.visible = car.group.userData.damageLevel !== "clean";
    mark.material.opacity = car.group.userData.damageLevel === "critical" ? 0.72 : 0.46;
  }
  for (const extra of car.group.userData.damageExtras ?? []) {
    const criticalOnly = Boolean(extra.userData?.criticalOnly);
    extra.visible = car.group.userData.damageLevel !== "clean" && (!criticalOnly || car.group.userData.damageLevel === "critical");
    if (extra.material?.opacity !== undefined) {
      extra.material.opacity = car.group.userData.damageLevel === "critical" ? 0.78 : 0.52;
    }
  }
  wantedVignetteEl.style.opacity = String(
    uiState.wanted > 0
      ? clamp(uiState.wanted * 0.09 + Math.max(0, Math.sin(timeSeconds * 8)) * 0.035, 0, 0.58)
      : 0,
  );
  missionEl.textContent = uiState.mission;
  updateStoryBriefing();
}

function updateStoryBriefing() {
  if (!storyBriefingEl) return;
  const briefing = storyMission.active ? storyBriefings[storyMission.phase] : null;
  storyBriefingEl.hidden = !briefing;
  if (!briefing) return;
  briefingSpeakerEl.textContent = briefing.speaker;
  briefingPhaseEl.textContent = briefing.phase;
  briefingTitleEl.textContent = briefing.title;
  briefingBodyEl.textContent = briefing.body;
}

function drawRadar() {
  const ctx = radarContext;
  const w = radarCanvas.width;
  const h = radarCanvas.height;
  const center = w / 2;
  const scale = 0.48;
  const player = getPlayerPosition();

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "rgba(7, 14, 16, 0.72)";
  ctx.fillRect(0, 0, w, h);

  drawRadarRoadGrid(ctx, center, scale, player, w, h);

  drawRadarDot(ctx, center, scale, player, player, "#f3f7f2", 4);

  for (const unit of policeUnits) {
    if (unit.disabled) continue;
    drawRadarDot(ctx, center, scale, player, unit.body.position, "#4287ff", 3);
  }

  for (let i = 0; i < trafficVehicles.length; i += 3) {
    drawRadarDot(ctx, center, scale, player, trafficVehicles[i].body.position, "#d4c25d", 2);
  }

  for (const pickup of pickups) {
    if (pickup.collected) continue;
    const color = pickup.type === "cash" ? "#f5c143" : pickup.type === "nitro" ? "#5ee6e6" : "#67cc7a";
    drawRadarDot(ctx, center, scale, player, pickup.group.position, color, 2.5);
  }

  if (race.active) {
    drawRadarDot(ctx, center, scale, player, race.checkpoints[race.index], "#f5c143", 5);
  }
  if (delivery.active) {
    const target = delivery.phase === "pickup" ? delivery.pickup : delivery.dropoff;
    drawRadarDot(ctx, center, scale, player, target, "#5ee6e6", 5);
  }

  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.beginPath();
  ctx.arc(center, center, center - 2, 0, Math.PI * 2);
  ctx.stroke();
}

function drawRadarRoadGrid(ctx, center, scale, player, w, h) {
  lastRadarRoadLines = 0;
  const roads = [-80, -40, 0, 40, 80];
  ctx.lineCap = "butt";
  for (const road of roads) {
    const x = center + (road - player.x) * scale;
    if (x > -8 && x < w + 8) {
      ctx.strokeStyle = "rgba(190, 203, 196, 0.18)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
      ctx.strokeStyle = "rgba(245, 225, 148, 0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
      lastRadarRoadLines += 1;
    }

    const z = center + (road - player.z) * scale;
    if (z > -8 && z < h + 8) {
      ctx.strokeStyle = "rgba(190, 203, 196, 0.18)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, z);
      ctx.lineTo(w, z);
      ctx.stroke();
      ctx.strokeStyle = "rgba(245, 225, 148, 0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, z);
      ctx.lineTo(w, z);
      ctx.stroke();
      lastRadarRoadLines += 1;
    }
  }
  ctx.lineWidth = 1;
}

function drawRadarDot(ctx, center, scale, player, point, color, radius) {
  const x = center + (point.x - player.x) * scale;
  const y = center + (point.z - player.z) * scale;
  if (x < 4 || x > radarCanvas.width - 4 || y < 4 || y > radarCanvas.height - 4) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function onCarCollision(event) {
  const data = event.body.userData;
  if (!data) return;
  const impact = Math.abs(carSpeed);
  if (impact > 7) {
    spawnImpactBurst(car.body.position, data.type === "pedestrian" ? 0xccd4ce : 0xffc36b, clamp(impact / 4, 2, 9));
    if (data.type !== "pedestrian") {
      spawnCollisionDebris(car.body.position, carHeading, clamp(Math.floor(impact * 0.9), 8, 24));
    }
    cameraTrauma = Math.min(1, cameraTrauma + impact / 44);
    if (data.type !== "pedestrian") {
      uiState.health = Math.max(0, uiState.health - impact * 0.42);
      if (uiState.health <= 0) {
        uiState.cash = Math.max(0, uiState.cash - 180);
        uiState.health = 35;
        carSpeed *= -0.35;
        systemEl.textContent = "Vehicle wrecked: emergency tow fee applied";
      }
    }
  }
  if (data.type === "pedestrian" && data.ped) {
    if (impact > 9.5) hitPedestrian(data.ped, "vehicle impact");
  }
}

function spawnCollisionDebris(position, heading, count) {
  const forward = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
  const right = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading));
  const sparkMaterial = new THREE.MeshBasicMaterial({
    color: 0xffc66a,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const shardMaterial = new THREE.MeshStandardMaterial({
    color: 0x8d9493,
    roughness: 0.48,
    metalness: 0.34,
    transparent: true,
    opacity: 0.88,
  });

  for (let i = 0; i < count; i += 1) {
    const isSpark = i % 3 !== 0;
    const mesh = new THREE.Mesh(
      isSpark
        ? new THREE.BoxGeometry(range(0.05, 0.09), range(0.035, 0.06), range(0.42, 0.88))
        : new THREE.BoxGeometry(range(0.14, 0.32), range(0.035, 0.08), range(0.14, 0.42)),
      isSpark ? sparkMaterial.clone() : shardMaterial.clone(),
    );
    const origin = new THREE.Vector3(position.x, position.y + range(0.16, 0.75), position.z)
      .addScaledVector(forward, range(1.0, 2.0))
      .addScaledVector(right, range(-0.85, 0.85));
    mesh.position.copy(origin);
    mesh.rotation.set(range(0, Math.PI), range(0, Math.PI), range(0, Math.PI));
    scene.add(mesh);
    collisionDebris.push({
      mesh,
      velocity: forward
        .clone()
        .multiplyScalar(range(1.8, 5.4))
        .addScaledVector(right, range(-4.2, 4.2))
        .add(new THREE.Vector3(0, range(1.4, 5.6), 0)),
      spin: new THREE.Vector3(range(-10, 10), range(-10, 10), range(-10, 10)),
      life: range(0.65, 1.15),
      maxLife: 1.15,
      opacity: isSpark ? 0.92 : 0.72,
    });
    stats.collisionDebrisDetails += 1;
  }
}

function hitPedestrian(ped, reason) {
  if (ped.downed || ped.hitCooldown > 0) return;
  ped.downed = true;
  ped.hitCooldown = 3;
  ped.body.velocity.set(0, 0, 0);
  ped.body.type = CANNON.Body.STATIC;
  ped.group.rotation.z = Math.PI / 2;
  for (const child of ped.group.children) {
    if (child.material) child.material.color.setHex(palette.downed);
  }
  registerCrime(reason, 2);
}

function spawnImpactBurst(position, color, count) {
  for (let i = 0; i < count; i += 1) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(range(0.05, 0.14), 8, 6),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.95,
      }),
    );
    mesh.position.set(position.x + range(-0.5, 0.5), position.y + range(0.1, 0.8), position.z + range(-0.5, 0.5));
    scene.add(mesh);
    impactBursts.push({
      mesh,
      velocity: new THREE.Vector3(range(-3, 3), range(2, 7), range(-3, 3)),
      life: range(0.28, 0.55),
      maxLife: 0.55,
    });
  }
}

function spawnTireDust() {
  const back = new THREE.Vector3(-Math.sin(carHeading), 0, -Math.cos(carHeading));
  const right = new THREE.Vector3(Math.cos(carHeading), 0, -Math.sin(carHeading));
  const base = new THREE.Vector3(car.body.position.x, 0.22, car.body.position.z).addScaledVector(back, 1.9);

  for (const side of [-0.85, 0.85]) {
    const pos = base.clone().addScaledVector(right, side);
    for (let i = 0; i < 2; i += 1) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(range(0.14, 0.32), 9, 7),
        new THREE.MeshBasicMaterial({
          color: 0xc7b99b,
          transparent: true,
          opacity: 0.44,
          depthWrite: false,
        }),
      );
      mesh.position.copy(pos).add(new THREE.Vector3(range(-0.18, 0.18), range(0, 0.12), range(-0.18, 0.18)));
      scene.add(mesh);
      tireSmokePuffs.push({
        mesh,
        velocity: back
          .clone()
          .multiplyScalar(range(1.1, 3.0))
          .add(new THREE.Vector3(range(-0.85, 0.85), range(0.28, 1.05), range(-0.85, 0.85))),
        life: range(0.48, 0.92),
        maxLife: 0.92,
        opacity: 0.48,
        expand: range(1.1, 1.85),
      });
      stats.tireSmokeDetails += 1;
    }
  }
}

function spawnSkidMarks() {
  const back = new THREE.Vector3(-Math.sin(carHeading), 0, -Math.cos(carHeading));
  const right = new THREE.Vector3(Math.cos(carHeading), 0, -Math.sin(carHeading));
  const base = new THREE.Vector3(car.body.position.x, 0.142, car.body.position.z).addScaledVector(back, 1.85);
  for (const side of [-0.82, 0.82]) {
    const mark = new THREE.Mesh(
      new THREE.PlaneGeometry(0.22, 2.2),
      new THREE.MeshBasicMaterial({
        color: 0x060707,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    );
    mark.position.copy(base).addScaledVector(right, side);
    mark.rotation.x = -Math.PI / 2;
    mark.rotation.z = -carHeading;
    scene.add(mark);
    skidMarks.push(mark);
  }
  while (skidMarks.length > 180) {
    const old = skidMarks.shift();
    scene.remove(old);
    old.geometry.dispose();
    old.material.dispose();
  }
  stats.skidMarks = skidMarks.length;
}

function spawnNitroTrail() {
  const back = new THREE.Vector3(-Math.sin(carHeading), 0, -Math.cos(carHeading));
  const right = new THREE.Vector3(Math.cos(carHeading), 0, -Math.sin(carHeading));
  const base = new THREE.Vector3(car.body.position.x, 0.38, car.body.position.z).addScaledVector(back, 2.35);

  for (const side of [-0.55, 0.55]) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(range(0.08, 0.2), 8, 6),
      new THREE.MeshBasicMaterial({
        color: palette.nitro,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    mesh.position.copy(base).addScaledVector(right, side);
    scene.add(mesh);
    impactBursts.push({
      mesh,
      velocity: back.clone().multiplyScalar(range(3, 5)).add(new THREE.Vector3(range(-0.5, 0.5), range(0.2, 0.7), range(-0.5, 0.5))),
      life: range(0.14, 0.28),
      maxLife: 0.28,
    });
  }
}

function spawnVehicleSmoke() {
  const forward = new THREE.Vector3(Math.sin(carHeading), 0, Math.cos(carHeading));
  const origin = new THREE.Vector3(car.body.position.x, 1.15, car.body.position.z).addScaledVector(forward, 1.8);
  const critical = uiState.health < 35;
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(range(critical ? 0.32 : 0.22, critical ? 0.7 : 0.42), 10, 8),
    new THREE.MeshBasicMaterial({
      color: critical ? 0x1c1d1d : 0x7a7d78,
      transparent: true,
      opacity: critical ? 0.68 : 0.42,
      depthWrite: false,
    }),
  );
  mesh.position.copy(origin);
  scene.add(mesh);
  vehicleSmoke.push({
    mesh,
    velocity: new THREE.Vector3(range(-0.45, 0.45), range(1.0, critical ? 2.2 : 1.6), range(-0.45, 0.45)),
    life: range(critical ? 1.1 : 0.75, critical ? 1.8 : 1.2),
    maxLife: critical ? 1.8 : 1.2,
    opacity: critical ? 0.72 : 0.42,
    expand: critical ? 1.3 : 0.92,
  });
  if (critical && rng() > 0.58) {
    spawnImpactBurst(origin, 0xffc36b, 2);
  }
}

function recordRangeTargetHit(rangeTarget) {
  rangeTargetHits += 1;
  rangeTarget.hits += 1;
  const xOffset = (((rangeTarget.hits * 37) % 9) - 4) * 0.035;
  const yOffset = (((rangeTarget.hits * 19) % 7) - 3) * 0.042;
  rangeTarget.hitDot.position.copy(rangeTarget.baseLocalPosition);
  rangeTarget.hitDot.position.x += xOffset;
  rangeTarget.hitDot.position.y += yOffset;
  const size = 1 + Math.min(rangeTarget.hits, 5) * 0.16;
  rangeTarget.hitDot.scale.set(size, size, size);
  rangeTarget.hitDot.visible = true;
  systemEl.textContent = `Range target lane ${rangeTarget.lane}: clean hit`;
}

function resetRangeTargets() {
  rangeTargetHits = 0;
  for (const target of rangeTargets) {
    target.hits = 0;
    target.hitDot.visible = false;
    target.hitDot.scale.setScalar(1);
    target.hitDot.position.copy(target.baseLocalPosition);
  }
}

function buyRangeAmmo() {
  const player = getPlayerPosition();
  const distance = Math.hypot(player.x - RANGE_AMMO_COUNTER_POSITION.x, player.z - RANGE_AMMO_COUNTER_POSITION.z);
  if (distance > RANGE_AMMO_RADIUS) {
    systemEl.textContent = "Move to the range counter to buy ammunition";
    return false;
  }
  if (weaponState.ammo >= weaponState.maxAmmo) {
    systemEl.textContent = "Ammunition already full";
    return false;
  }
  if (uiState.cash < RANGE_AMMO_PRICE) {
    systemEl.textContent = `Need $${RANGE_AMMO_PRICE} for ammunition`;
    return false;
  }

  uiState.cash -= RANGE_AMMO_PRICE;
  weaponState.ammo = Math.min(weaponState.maxAmmo, weaponState.ammo + RANGE_AMMO_PACK);
  systemEl.textContent = `Ammo restocked: -$${RANGE_AMMO_PRICE}`;
  spawnImpactBurst(RANGE_AMMO_COUNTER_POSITION, palette.gold, 8);
  updateHud();
  return true;
}

function buyServiceFuel() {
  const player = getPlayerPosition();
  const distance = Math.hypot(player.x - SERVICE_FUEL_POSITION.x, player.z - SERVICE_FUEL_POSITION.z);
  if (distance > SERVICE_FUEL_RADIUS) {
    systemEl.textContent = "Move to a fuel pump to refuel";
    return false;
  }
  if (uiState.fuel >= 99) {
    systemEl.textContent = "Fuel tank already full";
    return false;
  }
  if (uiState.cash < SERVICE_FUEL_PRICE) {
    systemEl.textContent = `Need $${SERVICE_FUEL_PRICE} for fuel`;
    return false;
  }

  uiState.cash -= SERVICE_FUEL_PRICE;
  uiState.fuel = 100;
  systemEl.textContent = `Fuel filled: -$${SERVICE_FUEL_PRICE}`;
  spawnImpactBurst(SERVICE_FUEL_POSITION, palette.nitro, 8);
  updateHud();
  return true;
}

function fireWeapon() {
  if (weaponState.ammo <= 0) {
    systemEl.textContent = "No ammunition: visit the range counter";
    updateHud();
    return false;
  }

  const origin = getPlayerPosition();
  const heading = getPlayerHeading();
  const dir = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading)).normalize();
  const right = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading));
  if (playerMode === "foot") {
    origin.y += 0.94;
    origin.addScaledVector(dir, 0.58).addScaledVector(right, 0.36);
  } else {
    origin.y += playerMode === "car" ? 1.3 : 0.2;
  }
  const end = origin.clone().addScaledVector(dir, 60);
  weaponState.ammo = Math.max(0, weaponState.ammo - 1);
  shotsFired += 1;
  weaponRecoil = Math.min(1, weaponRecoil + 0.72);
  spawnShellCasing(origin, dir, right);

  let closest = null;
  let closestDist = Infinity;

  for (const ped of pedestrians) {
    if (ped.downed) continue;
    const center = ped.group.position.clone();
    center.y += 0.8;
    const dist = distancePointToSegment(center, origin, end);
    const along = center.clone().sub(origin).dot(dir);
    if (dist < 1.1 && along > 0 && along < closestDist) {
      closest = { type: "ped", ped };
      closestDist = along;
    }
  }

  for (const unit of policeUnits) {
    if (unit.disabled) continue;
    const center = unit.group.position.clone();
    center.y += 0.8;
    const dist = distancePointToSegment(center, origin, end);
    const along = center.clone().sub(origin).dot(dir);
    if (dist < 1.8 && along > 0 && along < closestDist) {
      closest = { type: "police", unit };
      closestDist = along;
    }
  }

  for (const target of rangeTargets) {
    const center = target.position.clone();
    const dist = distancePointToSegment(center, origin, end);
    const along = center.clone().sub(origin).dot(dir);
    if (dist < target.radius && along > 0 && along < closestDist) {
      closest = { type: "rangeTarget", target };
      closestDist = along;
    }
  }

  if (closest?.type === "ped") {
    hitPedestrian(closest.ped, "weapon discharge");
    end.copy(closest.ped.group.position);
    end.y += 1.0;
  } else if (closest?.type === "police") {
    disablePoliceUnit(closest.unit);
    end.copy(closest.unit.group.position);
    end.y += 1.0;
  } else if (closest?.type === "rangeTarget") {
    recordRangeTargetHit(closest.target);
    end.copy(closest.target.position);
  } else {
    registerCrime("weapon discharge", 1);
  }

  spawnMuzzleFlash(origin);
  spawnBulletImpactMark(end, dir, closest?.type ?? "world");
  if (closest) spawnImpactBurst(end, 0xffefb8, 5);
  addTracer(origin, end);
  updateHud();
  return true;
}

function spawnMuzzleFlash(origin) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 8),
    new THREE.MeshBasicMaterial({
      color: 0xfff1a8,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    }),
  );
  mesh.position.copy(origin);
  scene.add(mesh);
  impactBursts.push({
    mesh,
    velocity: new THREE.Vector3(0, 0.4, 0),
    life: 0.09,
    maxLife: 0.09,
  });
}

function spawnShellCasing(origin, dir, right) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.22, 10),
    new THREE.MeshStandardMaterial({
      color: 0xcaa24f,
      roughness: 0.34,
      metalness: 0.65,
      transparent: true,
      opacity: 0.95,
    }),
  );
  mesh.position.copy(origin).addScaledVector(right, 0.28).add(new THREE.Vector3(0, -0.03, 0));
  mesh.rotation.set(range(0, Math.PI), range(0, Math.PI), Math.PI / 2);
  scene.add(mesh);
  shellCasings.push({
    mesh,
    velocity: right
      .clone()
      .multiplyScalar(range(1.6, 2.5))
      .addScaledVector(dir, range(-0.45, -0.12))
      .add(new THREE.Vector3(0, range(0.9, 1.35), 0)),
    spin: new THREE.Vector3(range(-18, 18), range(-18, 18), range(-18, 18)),
    life: 1.75,
    maxLife: 1.75,
  });
  stats.weaponEffectDetails += 1;
  while (shellCasings.length > 48) {
    const old = shellCasings.shift();
    scene.remove(old.mesh);
    old.mesh.geometry.dispose();
    old.mesh.material.dispose();
  }
}

function disablePoliceUnit(unit) {
  unit.disabled = true;
  unit.body.velocity.set(0, 0, 0);
  unit.body.type = CANNON.Body.STATIC;
  unit.group.traverse((child) => {
    if (child.material?.color) child.material.color.multiplyScalar(0.38);
  });
  registerCrime("police vehicle disabled", 2);
}

function addTracer(from, to) {
  const geometry = new THREE.BufferGeometry().setFromPoints([from.clone(), to.clone()]);
  const material = materials.tracer.clone();
  const line = new THREE.Line(geometry, material);
  scene.add(line);
  tracers.push({ line, material, life: 0.16 });
}

function spawnBulletImpactMark(position, direction, kind = "world") {
  const group = new THREE.Group();
  const markMaterial = new THREE.MeshBasicMaterial({
    color: kind === "police" ? 0x20282a : 0x282c29,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const scratchMaterial = new THREE.MeshBasicMaterial({
    color: 0xf0dd9e,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mark = new THREE.Mesh(new THREE.CircleGeometry(range(0.26, 0.42), 18), markMaterial);
  mark.scale.set(1.35, 0.72, 1);
  group.add(mark);
  for (let i = 0; i < 2; i += 1) {
    const scratch = new THREE.Mesh(new THREE.PlaneGeometry(range(0.04, 0.07), range(0.38, 0.62)), scratchMaterial.clone());
    scratch.position.set(range(-0.16, 0.16), range(-0.12, 0.12), 0.004 + i * 0.002);
    scratch.rotation.z = range(-0.9, 0.9);
    group.add(scratch);
  }
  group.position.copy(position);
  group.position.y = 0.162;
  group.rotation.x = -Math.PI / 2;
  group.rotation.z = Math.atan2(direction.x, direction.z) + range(-0.28, 0.28);
  scene.add(group);
  bulletImpactMarks.push(group);
  stats.bulletImpactDetails += 3;
  while (bulletImpactMarks.length > 80) {
    const old = bulletImpactMarks.shift();
    scene.remove(old);
    old.traverse((child) => {
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    });
  }
}

function registerCrime(reason, heat) {
  if (timeSeconds - lastCrimeAt < 0.35) return;
  lastCrimeAt = timeSeconds;
  uiState.wanted = clamp(uiState.wanted + heat, 0, 5);
  wantedDecay = 0;
  systemEl.textContent = `Incident reported: ${reason}`;
  triggerPedestrianPanic(getPlayerPosition(), 32, 7.5);
}

function triggerPedestrianPanic(source, radius = 32, duration = 7.5) {
  let affected = 0;
  for (const ped of pedestrians) {
    if (ped.downed) continue;
    const dx = ped.body.position.x - source.x;
    const dz = ped.body.position.z - source.z;
    const distance = Math.hypot(dx, dz);
    if (distance > radius) continue;
    ped.panicTimer = Math.max(ped.panicTimer ?? 0, duration + range(0, 1.8));
    ped.direction.set(dx, 0, dz);
    if (ped.direction.lengthSq() < 0.001) ped.direction.set(range(-1, 1), 0, range(-1, 1));
    ped.direction.normalize();
    ped.waitTimer = 0;
    affected += 1;
  }
  stats.pedestrianPanicDetails += affected;
  return affected;
}

function getPlayerPosition() {
  if (playerMode === "car") {
    return new THREE.Vector3(car.body.position.x, car.body.position.y, car.body.position.z);
  }
  if (playerMode === "foot") {
    return new THREE.Vector3(playerPed.body.position.x, playerPed.body.position.y, playerPed.body.position.z);
  }
  return activeAircraft.group.position.clone();
}

function getPlayerHeading() {
  if (playerMode === "car") return carHeading;
  if (playerMode === "foot") return footHeading;
  return activeAircraft?.heading ?? carHeading;
}

function getPlayerSpeed() {
  if (playerMode === "car") return carSpeed;
  if (playerMode === "foot") return footSpeed;
  return activeAircraft?.speed ?? 0;
}

function getActiveObjectiveTarget() {
  if (storyMission.active) {
    return getStoryTarget();
  }
  if (delivery.active) {
    return delivery.phase === "pickup" ? delivery.pickup : delivery.dropoff;
  }
  if (race.active) {
    return race.checkpoints[race.index];
  }
  return null;
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  hydrantScreenOverlayCamera.left = 0;
  hydrantScreenOverlayCamera.right = width;
  hydrantScreenOverlayCamera.top = 0;
  hydrantScreenOverlayCamera.bottom = height;
  hydrantScreenOverlayCamera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  hydrantEffectCanvas.width = Math.floor(width * pixelRatio);
  hydrantEffectCanvas.height = Math.floor(height * pixelRatio);
  hydrantEffectCanvas.style.width = `${width}px`;
  hydrantEffectCanvas.style.height = `${height}px`;
  hydrantOverlayState.lastScreen = null;
}

function getPlayerWheelSpin() {
  const wheels = car.group.userData.wheels ?? [];
  if (!wheels.length) return 0;
  return Number(Math.max(...wheels.map((wheel) => Math.abs(wheel.rotation.x))).toFixed(3));
}

function getPlayerFrontWheelSteer() {
  const frontWheels = (car.group.userData.wheels ?? []).filter(
    (wheel) => wheel.userData?.isFrontWheel || wheel.position.z > 0.5,
  );
  if (!frontWheels.length) return 0;
  return Number(Math.max(...frontWheels.map((wheel) => Math.abs(wheel.rotation.y))).toFixed(3));
}

function getPlayerWheelMotionBlurs() {
  return (car.group.userData.wheelMotionBlurs ?? []).filter((blur) => blur.visible).length;
}

function getActivePoliceHeliLightCount() {
  if (!policeHeli.group.visible) return 0;
  return (policeHeli.group.userData.policeHeliLights ?? []).reduce(
    (total, light) =>
      total +
      (light.core.visible ? 1 : 0) +
      (light.glow.visible && light.glow.material.opacity > 0.04 ? 1 : 0),
    0,
  );
}

function exposeTestHooks() {
  window.__OPEN_CITY_TEST__ = {
    getState() {
      return {
        sceneObjects: scene.children.length,
        blockers: blockers.length,
        pedestrians: pedestrians.length,
        downedPedestrians: pedestrians.filter((ped) => ped.downed).length,
        panickingPedestrians: pedestrians.filter((ped) => !ped.downed && ped.panicTimer > 0).length,
        sidewalkPedestrians: pedestrians.filter((ped) => ped.walkMode === "sidewalk").length,
        crosswalkPedestrians: crosswalkPedestrians.length,
        crosswalkActivePedestrians: crosswalkPedestrians.filter((ped) => !ped.downed && Math.abs(ped.body.position.z) < 7.6).length,
        crosswalkWaitingPedestrians: crosswalkPedestrians.filter((ped) => !ped.downed && ped.crosswalk?.status === "waiting").length,
        crosswalkSignalWalkOpen: getTrafficSignalCycle() >= 7,
        police: policeUnits.filter((unit) => !unit.disabled).length,
        policeHeliVisible: policeHeli.group.visible,
        roadblocks: roadblocks.length,
        traffic: trafficVehicles.length,
        trafficBraking: trafficVehicles.filter((unit) => unit.braking).length,
        wanted: uiState.wanted,
        cash: uiState.cash,
        health: uiState.health,
        nitro: uiState.nitro,
        fuel: uiState.fuel,
        weaponAmmo: weaponState.ammo,
        weaponMaxAmmo: weaponState.maxAmmo,
        weaponRecoil: Number(weaponRecoil.toFixed(3)),
        spentCasingsVisible: shellCasings.length,
        rangeAmmoPrice: RANGE_AMMO_PRICE,
        serviceFuelPrice: SERVICE_FUEL_PRICE,
        vehicle: uiState.vehicle,
        footModeAvailable: Boolean(playerPed.group),
        footVisible: playerPed.group.visible,
        raceActive: race.active,
        raceElapsed: race.elapsed,
        raceBestTime: race.bestTime,
        raceLastCompletionTime: race.lastCompletionTime,
        deliveryActive: delivery.active,
        storyActive: storyMission.active,
        storyPhase: storyMission.phase,
        storyBriefingVisible: Boolean(storyBriefingEl && !storyBriefingEl.hidden),
        storyBriefingTitle: briefingTitleEl?.textContent ?? "",
        pickupCount: pickups.length,
        pickupsRemaining: pickups.filter((pickup) => !pickup.collected).length,
        trafficSignals: trafficSignals.length,
        parkedVehicles: parkedVehicles.length,
        storefronts: stats.storefronts,
        trafficVariantDetails: stats.trafficVariantDetails,
        trafficTaxiDetails: stats.trafficTaxiDetails,
        trafficBusDetails: stats.trafficBusDetails,
        trafficMotorcycleDetails: stats.trafficMotorcycleDetails,
        trafficMotorcycles: trafficVehicles.filter((unit) => unit.kind === "motorcycle").length,
        trafficAmbulanceDetails: stats.trafficAmbulanceDetails,
        trafficFireTruckDetails: stats.trafficFireTruckDetails,
        trafficTurnSignalsActive: trafficVehicles.filter((unit) => unit.signalSide && unit.signalTimer > 0).length,
        signageDetails: stats.signageDetails,
        billboardDetails: stats.billboardDetails,
        readableBillboards: billboards.length,
        nightlifeDetails: stats.nightlifeDetails,
        storeInteriorDetails: stats.storeInteriorDetails,
        storeCheckoutDetails: stats.storeCheckoutDetails,
        sidewalkCafeDetails: stats.sidewalkCafeDetails,
        roadDetails: stats.roadDetails,
        roadDamageDetails: stats.roadDamageDetails,
        laneMarkingDetails: stats.laneMarkingDetails,
        roadReflectorDetails: stats.roadReflectorDetails,
        intersectionDetails: stats.intersectionDetails,
        crossingSignalDetails: stats.crossingSignalDetails,
        crossingCountdownDetails: stats.crossingCountdownDetails,
        liveCountdownDisplays: trafficSignals.filter((signal) => Number.isFinite(signal.countdown?.material?.userData?.value)).length,
        walkCountdownDisplays: trafficSignals.filter((signal) => signal.countdown?.material?.userData?.walkOpen).length,
        crosswalkCountdownSample: trafficSignals[0]?.countdown?.material?.userData?.value ?? null,
        rainSplashDetails: stats.rainSplashDetails,
        wetRoadDetails: stats.wetRoadDetails,
        roofDetails: stats.roofDetails,
        urbanProps: stats.urbanProps,
        hydrants: hydrants.length,
        hydrantDetails: stats.hydrantDetails,
        hydrantSprayDetails: stats.hydrantSprayDetails,
        hydrantSprayActivations: stats.hydrantSprayActivations,
        activeHydrantSprays: hydrants.filter((hydrant) => hydrant.sprayGroup.visible).length,
        activeHydrantDroplets: hydrants.reduce(
          (total, hydrant) => total + (hydrant.sprayGroup.visible ? hydrant.droplets.filter((droplet) => droplet.visible).length : 0),
          0,
        ),
        activeHydrantBurstVisuals: hydrantBurstVisuals.length,
        hydrantShowcaseVisible: Boolean(hydrantShowcaseSpray?.visible),
        hydrantOverlayVisible: hydrantOverlayState.visible,
        hydrantOverlayDomVisible: hydrantEffectPlumeEl.style.display !== "none",
        hydrantOverlayWebglVisible: hydrantScreenOverlayGroup.visible,
        hydrantOverlayPixels: hydrantOverlayState.visiblePixels,
        hydrantOverlayScreen: hydrantOverlayState.lastScreen,
        streetClutterDetails: stats.streetClutterDetails,
        streetVendorDetails: stats.streetVendorDetails,
        windLitterDetails: stats.windLitterDetails,
        busRouteMapDetails: stats.busRouteMapDetails,
        busStopDetails: stats.busStopDetails,
        busBoardingDetails: stats.busBoardingDetails,
        busOpenDoors: trafficVehicles.reduce(
          (total, unit) => total + (unit.group.userData.busDoors ?? []).filter((door) => door.position.x < (door.userData.closedX ?? 0) - 0.18).length,
          0,
        ),
        maxBusDoorOpenAmount: trafficVehicles.reduce(
          (amount, unit) => Math.max(amount, unit.group.userData.busDoorOpenAmount ?? 0),
          0,
        ),
        bikeRackDetails: stats.bikeRackDetails,
        hospitalDetails: stats.hospitalDetails,
        fireStationDetails: stats.fireStationDetails,
        policePrecinctDetails: stats.policePrecinctDetails,
        civicPlazaDetails: stats.civicPlazaDetails,
        suburbDetails: stats.suburbDetails,
        industrialDetails: stats.industrialDetails,
        constructionDetails: stats.constructionDetails,
        constructionWorkerDetails: stats.constructionWorkerDetails,
        constructionCrew: constructionCrew.length,
        constructionAnimatedWorkers: animatedProps.filter((item) => item.kind === "constructionWorker").length,
        constructionDustPuffs: animatedProps.filter((item) => item.kind === "constructionDust").length,
        constructionWorkerMotion: constructionCrew.length
          ? Number(Math.max(...constructionCrew.map((worker) => worker.userData.motionAmount ?? 0)).toFixed(3))
          : 0,
        weaponModels: stats.weaponModels,
        weaponEffectDetails: stats.weaponEffectDetails,
        missionMarkerDetails: stats.missionMarkerDetails,
        raceCourseDetails: stats.raceCourseDetails,
        bulletImpactDetails: stats.bulletImpactDetails,
        bulletImpactMarksVisible: bulletImpactMarks.length,
        missionMarkerPropsVisible: [race.prop, delivery.prop, storyMission.prop].filter((prop) => prop?.visible).length,
        vehicleDetails: stats.vehicleDetails,
        vehicleDamageExtraDetails: stats.vehicleDamageExtraDetails,
        vehicleAirbagDetails: stats.vehicleAirbagDetails,
        vehicleFluidLeakDetails: stats.vehicleFluidLeakDetails,
        vehicleCrashDebrisDetails: stats.vehicleCrashDebrisDetails,
        vehicleCrashWarningDetails: stats.vehicleCrashWarningDetails,
        vehicleEngineFireDetails: stats.vehicleEngineFireDetails,
        vehicleDoorDetails: stats.vehicleDoorDetails,
        playerDoorOpenAmount: car.group.userData.doorOpenAmount ?? 0,
        playerOpenDoors: (car.group.userData.doors ?? []).filter((door) => Math.abs(door.pivot.rotation.y) > 0.42).length,
        vehicleSignalDetails: stats.vehicleSignalDetails,
        vehicleInteriorDetails: stats.vehicleInteriorDetails,
        playerInteriorDetails: car.group.userData.interiorDetails?.length ?? 0,
        vehicleDashboardDetails: stats.vehicleDashboardDetails,
        playerDashboardGauges: car.group.userData.dashboardGauges?.length ?? 0,
        dashboardNeedleSpread: car.group.userData.dashboardGauges?.length
          ? Number(
              Math.abs(
                car.group.userData.dashboardGauges[0].needle.rotation.z -
                  car.group.userData.dashboardGauges[1].needle.rotation.z,
              ).toFixed(3),
            )
          : 0,
        wheelTrimDetails: stats.wheelTrimDetails,
        playerWheelTrim: car.group.userData.wheelTrim?.length ?? 0,
        playerWheelSpin: getPlayerWheelSpin(),
        playerFrontWheelSteer: getPlayerFrontWheelSteer(),
        playerWheelMotionBlurs: getPlayerWheelMotionBlurs(),
        licensePlateDetails: stats.licensePlateDetails,
        playerLicensePlates: car.group.userData.licensePlates?.length ?? 0,
        windshieldWiperDetails: stats.windshieldWiperDetails,
        activeWindshieldWipers: dynamicVisuals.reduce(
          (total, item) => total + (weatherState === "Rain" ? (item.group.userData.windshieldWipers?.length ?? 0) : 0),
          0,
        ),
        collisionDebrisDetails: stats.collisionDebrisDetails,
        collisionDebrisVisible: collisionDebris.length,
        spikeStripDetails: stats.spikeStripDetails,
        spikeStripHits: stats.spikeStripHits,
        spikeStripSparks: spikeStripSparks.length,
        tireDamageTimer,
        exhaustDetails: stats.exhaustDetails,
        exhaustPuffs: exhaustPuffs.length,
        heliDownwashDetails: stats.heliDownwashDetails,
        heliDownwashPuffs: heliDownwashPuffs.length,
        heliSearchlightDetails: stats.heliSearchlightDetails,
        heliSearchlightVisible: policeHeli.groundSpot.visible,
        heliNavLightDetails: stats.heliNavLightDetails,
        activeHeliNavLights: aircraft.heli.group.userData.navLights?.filter((light) => light.visible).length ?? 0,
        policeHeliLightDetails: stats.policeHeliLightDetails,
        activePoliceHeliLights: getActivePoliceHeliLightCount(),
        planeWakeDetails: stats.planeWakeDetails,
        planeWakePuffs: planeWakePuffs.length,
        planeNavLightDetails: stats.planeNavLightDetails,
        activePlaneNavLights: aircraft.plane.group.userData.navLights?.filter((light) => light.visible).length ?? 0,
        tireSmokeDetails: stats.tireSmokeDetails,
        tireSmokePuffs: tireSmokePuffs.length,
        tireSprayPuffs: tireSprayPuffs.length,
        aircraftDetails: stats.aircraftDetails,
        airportDetails: stats.airportDetails,
        airportLightingDetails: stats.airportLightingDetails,
        runwayMarkingDetails: stats.runwayMarkingDetails,
        pedestrianDetails: stats.pedestrianDetails,
        pedestrianAccessoryDetails: stats.pedestrianAccessoryDetails,
        pedestrianPanicDetails: stats.pedestrianPanicDetails,
        crosswalkBehaviorDetails: stats.crosswalkBehaviorDetails,
        transitQueueDetails: stats.transitQueueDetails,
        umbrellaDetails: stats.umbrellaDetails,
        umbrellasVisible: pedestrians.filter((ped) => ped.umbrella?.visible).length,
        waterfrontDetails: stats.waterfrontDetails,
        marinaMooringDetails: stats.marinaMooringDetails,
        facadeDetails: stats.facadeDetails,
        facadeFixtureDetails: stats.facadeFixtureDetails,
        lightPools: stats.lightPools,
        puddles: stats.puddles,
        nightSkyDetails: stats.nightSkyDetails,
        lightningDetails: stats.lightningDetails,
        lightningBoltsVisible: lightningBolts.length,
        moonVisible: atmosphereState.moonDisk?.visible ?? false,
        starsVisible: atmosphereState.stars?.visible ?? false,
        shorelineFoamDetails: stats.shorelineFoamDetails,
        serviceStationDetails: stats.serviceStationDetails,
        serviceCarCareDetails: stats.serviceCarCareDetails,
        servicePriceDetails: stats.servicePriceDetails,
        serviceStoreDetails: stats.serviceStoreDetails,
        streetSignDetails: stats.streetSignDetails,
        regulatorySignDetails: stats.regulatorySignDetails,
        parkingMeterDetails: stats.parkingMeterDetails,
        parkingMeterStatusDetails: stats.parkingMeterStatusDetails,
        parkingTicketDetails: stats.parkingTicketDetails,
        roadblockDetails: stats.roadblockDetails,
        roadblockSignDetails: stats.roadblockSignDetails,
        roadblockCruiserDetails: stats.roadblockCruiserDetails,
        roadblockCruisersVisible: roadblocks.reduce(
          (total, block) => total + (block.cruisers ?? []).filter((cruiser) => cruiser.visible).length,
          0,
        ),
        roadblockOfficerDetails: stats.roadblockOfficerDetails,
        roadblockOfficersVisible: roadblocks.reduce(
          (total, block) => total + (block.officers ?? []).filter((officer) => officer.visible).length,
          0,
        ),
        roadblockFloodlightDetails: stats.roadblockFloodlightDetails,
        roadblockFloodlightsVisible: roadblocks.reduce(
          (total, block) => total + (block.floodlights ?? []).filter((floodlight) => floodlight.visible).length,
          0,
        ),
        terrainDetails: stats.terrainDetails,
        mountainDetails: stats.mountainDetails,
        trailMarkerDetails: stats.trailMarkerDetails,
        headlightDetails: stats.headlightDetails,
        policeDetails: stats.policeDetails,
        policeLiveryDetails: stats.policeLiveryDetails,
        policeReflectionDetails: stats.policeReflectionDetails,
        policeContactDetails: stats.policeContactDetails,
        policeSpotlightDetails: stats.policeSpotlightDetails,
        waterRippleDetails: stats.waterRippleDetails,
        boatWakeDetails: stats.boatWakeDetails,
        boatNavLightDetails: stats.boatNavLightDetails,
        beachDetails: stats.beachDetails,
        railDetails: stats.railDetails,
        railGateDetails: stats.railGateDetails,
        railGateArms: railCrossingGates.length,
        railGateLoweredArms: railCrossingGates.filter((gate) => (gate.userData.loweredAmount ?? 0) > 0.72).length,
        railGateTipLights: animatedProps.filter((item) => item.kind === "railGateLamp").length,
        bankDetails: stats.bankDetails,
        motelDetails: stats.motelDetails,
        parkDetails: stats.parkDetails,
        drainDetails: stats.drainDetails,
        impoundDetails: stats.impoundDetails,
        rangeDetails: stats.rangeDetails,
        rangeTargetCount: rangeTargets.length,
        rangeTargetHits,
        activeSirenGlows: policeUnits.reduce(
          (total, unit) => total + (unit.sirenGlows ?? []).filter((glow) => glow.material.opacity > 0.1).length,
          0,
        ),
        activePoliceSpotlights: policeUnits.reduce(
          (total, unit) =>
            total +
            (unit.policeSpotlights ?? []).filter(
              (effect) => effect.beam.visible && effect.pool.visible && effect.beam.material.opacity > 0.02,
            ).length,
          0,
        ),
        activeSirenReflections: policeUnits.reduce(
          (total, unit) =>
            total + (unit.sirenReflections ?? []).filter((reflection) => reflection.visible && reflection.material.opacity > 0.05).length,
          0,
        ),
        headlightBeamsVisible: dynamicVisuals.reduce(
          (total, item) => total + (item.group.userData.headlightBeams ?? []).filter((beam) => beam.visible).length,
          0,
        ),
        puddlesVisible: puddles.filter((puddle) => puddle.visible).length,
        weaponViewVisible: viewWeapon.visible,
        shotsFired,
        activeTracers: tracers.length,
        routeVisible: routeGuide.line?.visible ?? false,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
        radarRoadGridLines: lastRadarRoadLines,
        wantedOverlayOpacity: Number(wantedVignetteEl.style.opacity || 0),
        playerBrakeLights: car.group.userData.brakeLights.length,
        playerTurnSignals: car.group.userData.turnSignals.length,
        playerHazardLightsArmed: Boolean(car.group.userData.hazardLightsForced || car.group.userData.damageLevel === "critical"),
        playerHazardSignalsVisible: car.group.userData.turnSignalGlows?.filter((glow) => glow.visible).length ?? 0,
        vehicleDamageLevel: car.group.userData.damageLevel ?? "clean",
        vehicleDamageMarks: car.group.userData.damageMarks?.length ?? 0,
        vehicleDamageMarksVisible: car.group.userData.damageMarks?.filter((mark) => mark.visible).length ?? 0,
        vehicleDamageExtrasVisible: car.group.userData.damageExtras?.filter((extra) => extra.visible).length ?? 0,
        playerAirbagsVisible: car.group.userData.airbags?.filter((airbag) => airbag.visible).length ?? 0,
        playerFluidLeaksVisible: car.group.userData.fluidLeaks?.filter((leak) => leak.visible).length ?? 0,
        playerCrashDebrisVisible: car.group.userData.crashDebris?.filter((debris) => debris.visible).length ?? 0,
        playerCrashWarningsVisible: car.group.userData.crashWarnings?.filter((warning) => warning.visible).length ?? 0,
        playerEngineFiresVisible: car.group.userData.engineFires?.filter((fire) => fire.visible).length ?? 0,
        vehicleSmoke: vehicleSmoke.length,
        carVisualRoll,
        carVisualPitch,
        skidMarks: skidMarks.length,
        clock: clockEl.textContent,
        weather: weatherState,
        rainDrops: rainSystem.drops.length,
        rainActive: rainSystem.active,
        lightningFlash: Number(lightningFlash.toFixed(3)),
        rainSplashesVisible: rainSystem.splashes.filter((splash) => splash.visible).length,
        wetRoadReflectionsVisible: wetRoadReflections.filter((sheen) => sheen.visible).length,
        sunIntensity: sun.intensity,
        stats: { ...stats },
        player: getPlayerPosition(),
      };
    },
    triggerIncident() {
      registerCrime("test incident", 1);
      updatePolice(0.016);
      return uiState.wanted;
    },
    runDeepGameplayTest() {
      const result = {
        cashBefore: uiState.cash,
        pickupCollected: false,
        deliveryCompleted: false,
      };

      const cashPickup = pickups.find((pickup) => pickup.type === "cash" && !pickup.collected);
      if (!cashPickup) throw new Error("no cash pickup available for deep test");
      setMode("car");
      car.body.position.set(cashPickup.group.position.x, 0.72, cashPickup.group.position.z);
      updatePickups(0.016);
      if (!cashPickup.collected || uiState.cash <= result.cashBefore) {
        throw new Error("cash pickup collection failed");
      }
      result.pickupCollected = true;
      result.cashAfterPickup = uiState.cash;

      startDelivery();
      car.body.position.set(delivery.pickup.x, 0.72, delivery.pickup.z);
      updateDelivery();
      if (delivery.phase !== "dropoff") throw new Error("delivery pickup phase failed");
      car.body.position.set(delivery.dropoff.x, 0.72, delivery.dropoff.z);
      updateDelivery();
      if (delivery.active) throw new Error("delivery completion failed");
      result.deliveryCompleted = true;
      result.cashAfterDelivery = uiState.cash;
      result.cashDelta = uiState.cash - result.cashBefore;
      return result;
    },
    runRangePurchaseTest() {
      const focusState = this.focusWeaponRange();
      uiState.cash = 250;
      weaponState.ammo = 0;
      updateHud();

      const result = {
        ...focusState,
        cashBefore: uiState.cash,
        ammoBefore: weaponState.ammo,
        purchaseSucceeded: false,
      };

      result.purchaseSucceeded = buyRangeAmmo();
      result.cashAfter = uiState.cash;
      result.cashDelta = uiState.cash - result.cashBefore;
      result.ammoAfter = weaponState.ammo;
      result.weaponAmmo = weaponState.ammo;
      result.weaponMaxAmmo = weaponState.maxAmmo;
      result.rangeDetails = stats.rangeDetails;
      result.routeChevronsVisible = routeGuide.chevrons.filter((chevron) => chevron.visible).length;
      return result;
    },
    runFuelPurchaseTest() {
      const focusState = this.focusServiceStation();
      uiState.cash = 250;
      uiState.fuel = 22;
      uiState.wanted = 0;
      updateHud();

      const result = {
        ...focusState,
        cashBefore: uiState.cash,
        fuelBefore: uiState.fuel,
        purchaseSucceeded: false,
      };

      result.purchaseSucceeded = buyServiceFuel();
      result.cashAfter = uiState.cash;
      result.cashDelta = uiState.cash - result.cashBefore;
      result.fuelAfter = uiState.fuel;
      result.fuel = uiState.fuel;
      result.serviceStationDetails = stats.serviceStationDetails;
      result.servicePriceDetails = stats.servicePriceDetails;
      result.serviceStoreDetails = stats.serviceStoreDetails;
      result.routeChevronsVisible = routeGuide.chevrons.filter((chevron) => chevron.visible).length;
      return result;
    },
    runStoryMissionTest() {
      const result = {
        cashBefore: uiState.cash,
        phases: [],
      };
      setMode("car");
      startStoryMission();
      for (const target of [storyMission.contact, storyMission.stash, storyMission.escape]) {
        car.body.position.set(target.x, 0.72, target.z);
        updateStoryMission();
        result.phases.push(storyMission.phase);
      }
      result.cashAfter = uiState.cash;
      result.cashDelta = uiState.cash - result.cashBefore;
      result.completed = !storyMission.active && storyMission.phase === "complete";
      if (!result.completed) throw new Error("story mission did not complete");
      if (result.cashDelta < storyMission.reward) throw new Error("story mission reward missing");
      return result;
    },
    runRaceMissionTest() {
      const result = {
        cashBefore: uiState.cash,
      };
      setMode("car");
      startRace();
      race.startedAt = timeSeconds - 37;
      for (const checkpoint of race.checkpoints) {
        car.body.position.set(checkpoint.x, 0.72, checkpoint.z);
        updateMission();
      }
      result.cashAfter = uiState.cash;
      result.cashDelta = uiState.cash - result.cashBefore;
      result.completed = !race.active;
      result.lastCompletionTime = race.lastCompletionTime;
      result.bestTime = race.bestTime;
      if (!result.completed) throw new Error("race mission did not complete");
      if (result.cashDelta < 650) throw new Error("race reward missing");
      if (result.lastCompletionTime === null || result.bestTime === null) throw new Error("race timing missing");
      return result;
    },
    forceDamage() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(0, 0.72, -6);
      car.body.velocity.set(0, 0, 0);
      carHeading = Math.PI;
      carSpeed = 0;
      car.body.quaternion.setFromEuler(0, carHeading, 0);
      for (const ped of pedestrians) {
        const dx = ped.body.position.x - car.body.position.x;
        const dz = ped.body.position.z - car.body.position.z;
        if (Math.hypot(dx, dz) < 7.0) ped.group.visible = false;
      }
      uiState.health = 28;
      car.group.userData.hazardLightsForced = true;
      car.group.userData.hazardLightsOnUntil = timeSeconds + 1.4;
      for (let i = 0; i < 9; i += 1) spawnVehicleSmoke();
      uiState.mission = "Vehicle damage: crumpled front";
      systemEl.textContent = "Bent bumper, cracked glass, debris, flares, engine fire, deployed airbags, hazard lights, fluid leaks, and smoke visible";
      updateHud();
      syncVisuals();
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-3.2, 2.05, -10.1),
        lookAt: new THREE.Vector3(0.16, 0.88, -6.86),
      };
      updateCamera(0.5);
      updateHud();
      return {
        health: uiState.health,
        damageLevel: car.group.userData.damageLevel,
        damageMarksVisible: car.group.userData.damageMarks.filter((mark) => mark.visible).length,
        damageExtrasVisible: car.group.userData.damageExtras.filter((extra) => extra.visible).length,
        playerAirbagsVisible: car.group.userData.airbags.filter((airbag) => airbag.visible).length,
        vehicleDamageExtraDetails: stats.vehicleDamageExtraDetails,
        vehicleAirbagDetails: stats.vehicleAirbagDetails,
        vehicleFluidLeakDetails: stats.vehicleFluidLeakDetails,
        vehicleCrashDebrisDetails: stats.vehicleCrashDebrisDetails,
        vehicleCrashWarningDetails: stats.vehicleCrashWarningDetails,
        vehicleEngineFireDetails: stats.vehicleEngineFireDetails,
        playerFluidLeaksVisible: car.group.userData.fluidLeaks.filter((leak) => leak.visible).length,
        playerCrashDebrisVisible: car.group.userData.crashDebris.filter((debris) => debris.visible).length,
        playerCrashWarningsVisible: car.group.userData.crashWarnings.filter((warning) => warning.visible).length,
        playerEngineFiresVisible: car.group.userData.engineFires.filter((fire) => fire.visible).length,
        playerHazardSignalsVisible: car.group.userData.turnSignalGlows.filter((glow) => glow.visible).length,
        playerHazardLightsArmed: Boolean(car.group.userData.hazardLightsForced),
        smokeParticles: vehicleSmoke.length,
      };
    },
    forceHighWanted() {
      uiState.wanted = 4;
      updatePolice(0.016);
      updateHud();
      return {
        wanted: uiState.wanted,
        roadblocks: roadblocks.length,
      };
    },
    forceRain() {
      weatherState = "Rain";
      updateWeather(0.016);
      updateHud();
      return {
        weather: weatherState,
        rainDrops: rainSystem.drops.length,
        rainActive: rainSystem.active,
        rainSplashesVisible: rainSystem.splashes.filter((splash) => splash.visible).length,
        wetRoadDetails: stats.wetRoadDetails,
        wetRoadReflectionsVisible: wetRoadReflections.filter((sheen) => sheen.visible).length,
        puddlesVisible: puddles.filter((puddle) => puddle.visible).length,
      };
    },
    focusStorm() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      weatherState = "Rain";
      worldClockMinutes = 21 * 60 + 35;
      updateTimeOfDay(0);
      car.body.position.set(2.4, 0.72, -62);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0;
      carSpeed = 0;
      car.body.quaternion.setFromEuler(0, carHeading, 0);
      syncVisuals();
      updateWeather(0.016);
      spawnLightningBolt(-5.5, -28);
      updateLightning(0.035);
      uiState.mission = "Thunderstorm: lightning and wet streets";
      systemEl.textContent = "Branching lightning, rain, wet roads, and storm flash visible";
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(11.5, 5.4, -72),
        lookAt: new THREE.Vector3(-4.8, 17.5, -29),
      };
      updateCamera(0.5);
      return {
        weather: weatherState,
        rainActive: rainSystem.active,
        rainSplashesVisible: rainSystem.splashes.filter((splash) => splash.visible).length,
        wetRoadReflectionsVisible: wetRoadReflections.filter((sheen) => sheen.visible).length,
        puddlesVisible: puddles.filter((puddle) => puddle.visible).length,
        lightningDetails: stats.lightningDetails,
        lightningBoltsVisible: lightningBolts.length,
        lightningFlash,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusSkid() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      carSpeed = 0;
      const beforeSkids = skidMarks.length;
      const beforeSmoke = tireSmokePuffs.length;
      for (let i = 0; i < 11; i += 1) {
        car.body.position.set(113 + i * 4.1, 0.72, -115 + Math.sin(i * 0.55) * 2.8);
        carHeading = Math.PI / 2 + 0.08 + i * 0.032;
        spawnSkidMarks();
        spawnTireDust();
      }
      car.body.position.set(158, 0.72, -113.2);
      car.body.velocity.set(0, 0, 0);
      carHeading = Math.PI / 2 + 0.42;
      carSpeed = 0;
      updateTireSmoke(0.06);
      syncVisuals();
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(116, 13.5, -139),
        lookAt: new THREE.Vector3(143, 0.58, -114),
      };
      updateCamera(0.5);
      return {
        skidMarks: skidMarks.length,
        skidMarksCreated: skidMarks.length - beforeSkids,
        tireSmokeDetails: stats.tireSmokeDetails,
        tireSmokePuffs: tireSmokePuffs.length,
        tireSmokePuffsCreated: tireSmokePuffs.length - beforeSmoke,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusWetRoad() {
      setMode("car");
      weatherState = "Rain";
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      trafficVehicles.forEach((unit, index) => {
        if (index < 4) {
          unit.body.position.set(index % 2 === 0 ? -2.45 : 2.45, 0.68, -32 + index * 7.2);
          unit.heading = 0;
          unit.pause = 2.8;
          unit.braking = true;
        } else if (Math.abs(unit.body.position.x) < 11 && unit.body.position.z > -92 && unit.body.position.z < -18) {
          unit.body.position.set(index % 2 === 0 ? 42.45 : -42.45, 0.68, -92 + (index % 5) * 9.5);
          unit.heading = 0;
          unit.pause = 1.4;
          unit.braking = false;
        }
        unit.signalSide = null;
        unit.signalTimer = 0;
        unit.body.velocity.set(0, 0, 0);
        unit.body.quaternion.setFromEuler(0, unit.heading, 0);
      });
      car.body.position.set(-2.45, 0.72, -64);
      car.body.velocity.set(0, 0, 11);
      carHeading = 0;
      carSpeed = 11;
      uiState.health = 100;
      syncVisuals();
      updateWeather(0.016);
      for (let i = 0; i < 22; i += 1) spawnTireSpray({ body: car.body, group: car.group }, 14);
      updateTireSpray(0.016);
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(0.2, 3.35, -78.5),
        lookAt: new THREE.Vector3(-1.8, 0.78, -60.5),
      };
      updateCamera(0.5);
      return {
        weather: weatherState,
        rainActive: rainSystem.active,
        puddlesVisible: puddles.filter((puddle) => puddle.visible).length,
        rainSplashesVisible: rainSystem.splashes.filter((splash) => splash.visible).length,
        wetRoadDetails: stats.wetRoadDetails,
        wetRoadReflectionsVisible: wetRoadReflections.filter((sheen) => sheen.visible).length,
        tireSprayPuffs: tireSprayPuffs.length,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusNight() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      worldClockMinutes = 23 * 60;
      car.body.position.set(0, 0.72, -5);
      carHeading = 0;
      carSpeed = 0;
      updateTimeOfDay(0);
      for (const visual of dynamicVisuals) {
        updateVehicleLights(visual);
      }
      cameraOverride = {
        position: new THREE.Vector3(-20, 10.5, -30),
        lookAt: new THREE.Vector3(4, 8.5, 16),
      };
      updateCamera(0.5);
      updateRouteGuide();
      updateHud();
      return {
        clock: clockEl.textContent,
        lightPools: stats.lightPools,
        headlightDetails: stats.headlightDetails,
        headlightBeamsVisible: dynamicVisuals.reduce(
          (total, item) => total + (item.group.userData.headlightBeams ?? []).filter((beam) => beam.visible).length,
          0,
        ),
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
        sunIntensity: sun.intensity,
        nightSkyDetails: stats.nightSkyDetails,
        moonVisible: atmosphereState.moonDisk?.visible ?? false,
        starsVisible: atmosphereState.stars?.visible ?? false,
      };
    },
    focusRoadblock() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      roadblockSpikeCooldown = 0;
      if (roadblocks.length === 0) {
        uiState.wanted = 4;
        updatePolice(0.016);
      }
      const block = roadblocks[0];
      if (!block) throw new Error("no roadblock to focus");
      const heading = block.group.rotation.y;
      const back = new THREE.Vector3(-Math.sin(heading), 0, -Math.cos(heading));
      const right = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading));
      car.body.position.set(
        block.group.position.x + back.x * 12,
        0.72,
        block.group.position.z + back.z * 12,
      );
      car.body.velocity.set(0, 0, 0);
      carHeading = heading;
      carSpeed = 0;
      uiState.mission = "Police roadblock: stop and detour";
      systemEl.textContent = "Police cruisers, officers, stop board, detour sign, flares, and spike strip visible";
      updateRouteGuide();
      cameraOverride = {
        position: block.group.position.clone().addScaledVector(back, 16).addScaledVector(right, 7).add(new THREE.Vector3(0, 5.2, 0)),
        lookAt: block.group.position.clone().add(new THREE.Vector3(0, 1.25, -0.25)),
      };
      updateCamera(0.5);
      updateHud();
      return {
        roadblocks: roadblocks.length,
        roadblockDetails: stats.roadblockDetails,
        roadblockSignDetails: stats.roadblockSignDetails,
        roadblockCruiserDetails: stats.roadblockCruiserDetails,
        roadblockCruisersVisible: roadblocks.reduce(
          (total, block) => total + (block.cruisers ?? []).filter((cruiser) => cruiser.visible).length,
          0,
        ),
        roadblockOfficerDetails: stats.roadblockOfficerDetails,
        roadblockOfficersVisible: roadblocks.reduce(
          (total, block) => total + (block.officers ?? []).filter((officer) => officer.visible).length,
          0,
        ),
        roadblockFloodlightDetails: stats.roadblockFloodlightDetails,
        roadblockFloodlightsVisible: roadblocks.reduce(
          (total, block) => total + (block.floodlights ?? []).filter((floodlight) => floodlight.visible).length,
          0,
        ),
        car: { x: car.body.position.x, z: car.body.position.z },
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusSpikeStrip() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      uiState.wanted = 4;
      wantedDecay = 0;
      uiState.health = 100;
      uiState.nitro = 100;
      roadblockSpikeCooldown = 0;
      tireDamageTimer = 0;
      if (roadblocks.length === 0) {
        car.body.position.set(90, 0.72, -112);
        carHeading = Math.PI / 2;
        carSpeed = 0;
        spawnRoadblock();
      }
      const block = roadblocks[0];
      if (!block) throw new Error("no roadblock to focus");
      const heading = block.group.rotation.y;
      const forward = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
      const stripCenter = block.group.position.clone().addScaledVector(forward, -0.75);
      carHeading = heading;
      carSpeed = 22;
      car.body.position.set(stripCenter.x - forward.x * 0.2, 0.72, stripCenter.z - forward.z * 0.2);
      car.body.velocity.set(Math.sin(carHeading) * carSpeed, 0, Math.cos(carHeading) * carSpeed);
      car.body.quaternion.setFromEuler(0, carHeading, 0);
      const beforeDetails = stats.spikeStripDetails;
      const beforeHits = stats.spikeStripHits;
      const beforeSparks = spikeStripSparks.length;
      updateRoadblockSpikes(0.016);
      updateSpikeStripSparks(0.045);
      updateTireSmoke(0.045);
      updateAnimatedProps(0.045);
      syncVisuals();
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(block.group.position.x - 20, 5.3, block.group.position.z - 15),
        lookAt: new THREE.Vector3(block.group.position.x, 0.8, block.group.position.z - 0.8),
      };
      updateCamera(0.5);
      return {
        roadblocks: roadblocks.length,
        roadblockDetails: stats.roadblockDetails,
        spikeStripHits: stats.spikeStripHits,
        spikeStripHitsCreated: stats.spikeStripHits - beforeHits,
        spikeStripDetails: stats.spikeStripDetails,
        spikeStripDetailsCreated: stats.spikeStripDetails - beforeDetails,
        spikeStripSparks: spikeStripSparks.length,
        spikeStripSparksCreated: spikeStripSparks.length - beforeSparks,
        tireDamageTimer,
        health: uiState.health,
        nitro: uiState.nitro,
        speedAfterSpike: Math.abs(carSpeed),
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusPoliceHeli() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      worldClockMinutes = 22 * 60 + 45;
      updateTimeOfDay(0);
      car.body.position.set(112, 0.72, -96);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0;
      carSpeed = 0;
      car.body.quaternion.setFromEuler(0, carHeading, 0);
      syncVisuals();
      uiState.wanted = 4;
      updatePolice(0.016);
      for (let i = 0; i < 20; i += 1) updatePoliceHelicopter(0.05);
      uiState.mission = "High heat: helicopter searchlight";
      systemEl.textContent = "Police searchlight sweeping the street";
      updateRouteGuide();
      const heliPosition = policeHeli.group.position.clone();
      const searchSpot = policeHeli.groundSpot.position.clone();
      const lookAt = heliPosition.clone().lerp(new THREE.Vector3(searchSpot.x, 0, searchSpot.z), 0.2);
      lookAt.y = heliPosition.y - 5.4;
      cameraOverride = {
        position: new THREE.Vector3(heliPosition.x + 14.5, heliPosition.y + 5.2, heliPosition.z + 16),
        lookAt,
      };
      updateCamera(0.5);
      updateHud();
      return {
        wanted: uiState.wanted,
        policeHeliVisible: policeHeli.group.visible,
        policeHeli: {
          x: policeHeli.group.position.x,
          y: policeHeli.group.position.y,
          z: policeHeli.group.position.z,
        },
        heliSearchlightDetails: stats.heliSearchlightDetails,
        heliSearchlightVisible: policeHeli.groundSpot.visible,
        policeHeliLightDetails: stats.policeHeliLightDetails,
        activePoliceHeliLights: getActivePoliceHeliLightCount(),
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusPoliceLights() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      worldClockMinutes = 22 * 60 + 35;
      updateTimeOfDay(0);
      roadblockSpikeCooldown = 2;
      uiState.wanted = 3;
      updatePolice(0.016);
      roadblockSpikeCooldown = 2;
      uiState.mission = "Police pursuit: marked unit and lightbar";
      systemEl.textContent = "Marked police unit, push bar, and flashing lightbar visible";
      const unit = policeUnits.find((candidate) => !candidate.disabled);
      if (!unit) throw new Error("no police unit to focus");
      unit.body.position.set(138, 0.72, -112);
      unit.body.velocity.set(0, 0, 0);
      unit.heading = Math.PI * 0.5;
      unit.body.quaternion.setFromEuler(0, unit.heading, 0);
      unit.group.position.copy(unit.body.position);
      unit.group.quaternion.copy(unit.body.quaternion);
      car.body.position.set(121, 0.72, -108);
      car.body.velocity.set(0, 0, 0);
      carHeading = Math.PI * 0.48;
      carSpeed = 0;
      for (const candidate of policeUnits) {
        if (candidate.disabled) continue;
        candidate.sirenLights[0].material.emissiveIntensity = 3.0;
        candidate.sirenLights[1].material.emissiveIntensity = 0.4;
        candidate.sirenGlows[0].material.opacity = 0.38;
        candidate.sirenGlows[1].material.opacity = 0.06;
        updateVehicleLights(candidate);
        updatePoliceSpotlights(candidate);
      }
      updateVehicleLights({ body: car.body, group: car.group });
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(126, 3.1, -122),
        lookAt: new THREE.Vector3(137.5, 0.92, -112.2),
      };
      updateCamera(0.5);
      updateHud();
      return {
        policeDetails: stats.policeDetails,
        policeLiveryDetails: stats.policeLiveryDetails,
        policeSpotlightDetails: stats.policeSpotlightDetails,
        activePoliceSpotlights: policeUnits.reduce(
          (total, candidate) =>
            total +
            (candidate.policeSpotlights ?? []).filter(
              (effect) => effect.beam.visible && effect.pool.visible && effect.beam.material.opacity > 0.02,
            ).length,
          0,
        ),
        activeSirenGlows: policeUnits.reduce(
          (total, candidate) =>
            total + (candidate.sirenGlows ?? []).filter((glow) => glow.material.opacity > 0.1).length,
          0,
        ),
      };
    },
    focusPoliceSpotlights() {
      const lightState = this.focusPoliceLights();
      uiState.mission = "Police pursuit: cruiser searchlights";
      systemEl.textContent = "Cruiser searchlight beams and ground pools visible";
      for (const candidate of policeUnits) {
        if (!candidate.disabled) updatePoliceSpotlights(candidate);
      }
      cameraOverride = {
        position: new THREE.Vector3(126.6, 3.55, -124.5),
        lookAt: new THREE.Vector3(139.6, 0.42, -109.2),
      };
      updateCamera(0.5);
      updateHud();
      return {
        ...lightState,
        policeSpotlightDetails: stats.policeSpotlightDetails,
        activePoliceSpotlights: policeUnits.reduce(
          (total, candidate) =>
            total +
            (candidate.policeSpotlights ?? []).filter(
              (effect) => effect.beam.visible && effect.pool.visible && effect.beam.material.opacity > 0.02,
            ).length,
          0,
        ),
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusPoliceContact() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      worldClockMinutes = 22 * 60 + 38;
      updateTimeOfDay(0);
      roadblockSpikeCooldown = 2;
      uiState.wanted = 3;
      uiState.cash = 250;
      uiState.health = 100;
      car.body.position.set(126, 0.72, -110.5);
      car.body.velocity.set(0, 0, 0);
      carHeading = Math.PI * 0.5;
      carSpeed = 13;
      car.body.quaternion.setFromEuler(0, carHeading, 0);
      updatePolice(0.016);
      roadblockSpikeCooldown = 2;
      const unit = policeUnits.find((candidate) => !candidate.disabled);
      if (!unit) throw new Error("no police unit for contact focus");
      unit.body.position.set(131.1, 0.72, -110.5);
      unit.body.velocity.set(0, 0, 0);
      unit.heading = -Math.PI * 0.5;
      unit.lastFineAt = -10;
      unit.body.quaternion.setFromEuler(0, unit.heading, 0);
      unit.group.position.copy(unit.body.position);
      unit.group.quaternion.copy(unit.body.quaternion);
      for (const candidate of policeUnits) {
        if (candidate.disabled) continue;
        candidate.sirenLights[0].material.emissiveIntensity = 3.0;
        candidate.sirenLights[1].material.emissiveIntensity = 0.42;
        candidate.sirenGlows[0].material.opacity = 0.36;
        candidate.sirenGlows[1].material.opacity = 0.08;
        updateVehicleLights(candidate);
        updatePoliceSpotlights(candidate);
      }

      const beforeCash = uiState.cash;
      const beforeHealth = uiState.health;
      const beforeDebris = stats.collisionDebrisDetails;
      const beforeContacts = stats.policeContactDetails;
      triggerPoliceContact(unit, 19);
      updateCollisionDebris(0.035);
      updateImpactBursts(0.035);
      syncVisuals();
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(122.2, 3.35, -121.8),
        lookAt: new THREE.Vector3(129.4, 0.85, -110.5),
      };
      updateCamera(0.5);
      updateHud();
      return {
        wanted: uiState.wanted,
        cash: uiState.cash,
        cashDelta: uiState.cash - beforeCash,
        health: uiState.health,
        healthDelta: uiState.health - beforeHealth,
        policeContactDetails: stats.policeContactDetails,
        policeContactsCreated: stats.policeContactDetails - beforeContacts,
        collisionDebrisDetails: stats.collisionDebrisDetails,
        collisionDebrisSpawned: stats.collisionDebrisDetails - beforeDebris,
        collisionDebrisVisible: collisionDebris.length,
        activeSirenGlows: policeUnits.reduce(
          (total, candidate) =>
            total + (candidate.sirenGlows ?? []).filter((glow) => glow.material.opacity > 0.1).length,
          0,
        ),
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusWetPoliceLights() {
      roadblockSpikeCooldown = 2;
      const lightState = this.focusPoliceLights();
      roadblockSpikeCooldown = 2;
      weatherState = "Rain";
      uiState.mission = "Rain pursuit: wet siren reflections";
      systemEl.textContent = "Siren lights reflect across the wet road";
      updateWeather(0.016);
      for (const candidate of policeUnits) {
        if (candidate.disabled) continue;
        updateSirenReflections(
          candidate,
          candidate.sirenLights[0].material.emissiveIntensity,
          candidate.sirenLights[1].material.emissiveIntensity,
        );
      }
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(120, 3.25, -126),
        lookAt: new THREE.Vector3(137.5, 0.35, -112),
      };
      updateCamera(0.5);
      return {
        ...lightState,
        weather: weatherState,
        rainActive: rainSystem.active,
        wetRoadReflectionsVisible: wetRoadReflections.filter((sheen) => sheen.visible).length,
        policeReflectionDetails: stats.policeReflectionDetails,
        activeSirenReflections: policeUnits.reduce(
          (total, candidate) =>
            total + (candidate.sirenReflections ?? []).filter((reflection) => reflection.visible && reflection.material.opacity > 0.05).length,
          0,
        ),
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusUrbanProps() {
      const target = urbanPropClusters[0];
      if (!target) throw new Error("no urban prop cluster to focus");
      setMode("foot");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      playerPed.body.position.set(target.x, 0.58, target.z - 7.8);
      playerPed.body.velocity.set(0, 0, 0);
      footHeading = 0;
      uiState.mission = "Street detail: vendor, transit queue, bikes, and alley clutter";
      systemEl.textContent = "Waiting riders, luggage, food cart, menu, graffiti, dumpster, bus map, and bikes visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(target.x - 6.4, 3.05, target.z - 8.6),
        lookAt: new THREE.Vector3(target.x - 2.9, 1.35, target.z - 3.7),
      };
      updateCamera(0.5);
      updateHud();
      return {
        urbanProps: stats.urbanProps,
        streetClutterDetails: stats.streetClutterDetails,
        streetVendorDetails: stats.streetVendorDetails,
        transitQueueDetails: stats.transitQueueDetails,
        busRouteMapDetails: stats.busRouteMapDetails,
        bikeRackDetails: stats.bikeRackDetails,
        blockers: blockers.length,
        player: { x: playerPed.body.position.x, z: playerPed.body.position.z },
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusHydrantSpray() {
      const hydrant = hydrants[0];
      if (!hydrant) throw new Error("no hydrant to focus");
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      weatherState = "Clear";
      uiState.wanted = 0;
      uiState.mission = "Street fixture: hydrant burst";
      systemEl.textContent = "Vehicle impact stages a hydrant geyser with water jet, droplets, puddle, and hydrant collision";
      const hx = 9.5;
      const hz = -20.5;
      hydrant.group.position.set(hx, 0, hz);
      hydrant.sprayGroup.position.set(hx, 0, hz);
      car.body.position.set(hx + 3.4, 0.72, hz + 2.6);
      car.body.velocity.set(0, 0, 0);
      carHeading = -0.42;
      carSpeed = 0;
      car.body.quaternion.setFromEuler(0, carHeading, 0);
      syncVisuals();
      const beforeActivations = stats.hydrantSprayActivations;
      activateHydrantSpray(hydrant, 5.0);
      updateAnimatedProps(0.2);
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(hx, 2.15, hz - 7.6),
        lookAt: new THREE.Vector3(hx, 2.2, hz),
      };
      updateCamera(0.5);
      updateHud();
      const showcaseSpray = getHydrantShowcaseSpray();
      showcaseSpray.position.set(hx, 0, hz);
      showcaseSpray.visible = true;
      showcaseSpray.userData.activeUntil = timeSeconds + 5.0;
      scene.remove(showcaseSpray);
      scene.add(showcaseSpray);
      showHydrantOverlay(hydrant.group.position, 5.0);
      camera.updateMatrixWorld(true);
      drawHydrantOverlay();
      hydrant.sprayGroup.updateWorldMatrix(true, true);
      const sprayBox = new THREE.Box3().setFromObject(hydrant.sprayGroup);
      const sprayCenter = sprayBox.getCenter(new THREE.Vector3());
      const sprayScreen = sprayCenter.clone().project(camera);
      const burst = hydrantBurstVisuals[hydrantBurstVisuals.length - 1] ?? null;
      const burstBox = new THREE.Box3();
      const burstScreen = new THREE.Vector3();
      if (burst) {
        burst.group.updateWorldMatrix(true, true);
        burstBox.setFromObject(burst.group);
        burstBox.getCenter(burstScreen).project(camera);
      }
      return {
        hydrants: hydrants.length,
        hydrantDetails: stats.hydrantDetails,
        hydrantSprayDetails: stats.hydrantSprayDetails,
        hydrantSprayActivations: stats.hydrantSprayActivations,
        hydrantSprayActivationsCreated: stats.hydrantSprayActivations - beforeActivations,
        activeHydrantSprays: hydrants.filter((candidate) => candidate.sprayGroup.visible).length,
        activeHydrantDroplets: hydrants.reduce(
          (total, candidate) =>
            total + (candidate.sprayGroup.visible ? candidate.droplets.filter((droplet) => droplet.visible).length : 0),
          0,
        ),
        activeHydrantBurstVisuals: hydrantBurstVisuals.length,
        hydrantShowcaseVisible: Boolean(hydrantShowcaseSpray?.visible),
        hydrantOverlayVisible: hydrantOverlayState.visible,
        hydrantOverlayDomVisible: hydrantEffectPlumeEl.style.display !== "none",
        hydrantOverlayWebglVisible: hydrantScreenOverlayGroup.visible,
        hydrantOverlayPixels: hydrantOverlayState.visiblePixels,
        hydrantOverlayScreen: hydrantOverlayState.lastScreen,
        hydrantSprayChildren: hydrant.sprayGroup.children.length,
        hydrantSprayVisibleChildren: hydrant.sprayGroup.children.filter((child) => child.visible !== false).length,
        hydrantSprayBounds: {
          min: { x: Number(sprayBox.min.x.toFixed(2)), y: Number(sprayBox.min.y.toFixed(2)), z: Number(sprayBox.min.z.toFixed(2)) },
          max: { x: Number(sprayBox.max.x.toFixed(2)), y: Number(sprayBox.max.y.toFixed(2)), z: Number(sprayBox.max.z.toFixed(2)) },
        },
        hydrantSprayScreen: {
          x: Number(sprayScreen.x.toFixed(3)),
          y: Number(sprayScreen.y.toFixed(3)),
          z: Number(sprayScreen.z.toFixed(3)),
        },
        hydrantBurstBounds: burst
          ? {
              min: { x: Number(burstBox.min.x.toFixed(2)), y: Number(burstBox.min.y.toFixed(2)), z: Number(burstBox.min.z.toFixed(2)) },
              max: { x: Number(burstBox.max.x.toFixed(2)), y: Number(burstBox.max.y.toFixed(2)), z: Number(burstBox.max.z.toFixed(2)) },
            }
          : null,
        hydrantBurstScreen: burst
          ? {
              x: Number(burstScreen.x.toFixed(3)),
              y: Number(burstScreen.y.toFixed(3)),
              z: Number(burstScreen.z.toFixed(3)),
            }
          : null,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusWindLitter() {
      setMode("foot");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      weatherState = "Clear";
      uiState.wanted = 0;
      playerPed.body.position.set(-6.6, 0.58, -86.8);
      playerPed.body.velocity.set(0, 0, 0);
      footHeading = -0.36;
      const litterItems = animatedProps.filter((item) => item.kind === "windLitter");
      updateAnimatedProps(0.12);
      const moving = litterItems.filter((item) => Math.hypot(item.group.position.x - item.baseX, item.group.position.z - item.baseZ) > 0.04).length;
      uiState.mission = "Street ambience: wind-blown litter";
      systemEl.textContent = "Newspapers, flyers, and leaves drift across the street";
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(-6.2, 2.0, -86.6),
        lookAt: new THREE.Vector3(-1.3, 0.28, -91.6),
      };
      updateCamera(0.5);
      return {
        windLitterDetails: stats.windLitterDetails,
        windLitterAnimated: moving,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusBillboards() {
      const target = billboards[0];
      if (!target) throw new Error("no billboard to focus");
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      worldClockMinutes = 20 * 60 + 45;
      updateTimeOfDay(0);
      weatherState = "Clear";
      uiState.wanted = 0;
      uiState.mission = "City signage: readable lit billboards";
      systemEl.textContent = "Readable billboard ads with border bulbs visible";
      car.body.position.set(target.position.x + 2, 0.72, target.position.z + 9.5);
      car.body.velocity.set(0, 0, 0);
      carHeading = target.rotation.y + Math.PI;
      carSpeed = 0;
      syncVisuals();
      updateRouteGuide();
      const billboardCamera = target.localToWorld(new THREE.Vector3(0, 8.65, 12.5));
      const billboardLookAt = target.localToWorld(new THREE.Vector3(0, 8.6, 0.22));
      cameraOverride = {
        position: billboardCamera,
        lookAt: billboardLookAt,
      };
      updateCamera(0.5);
      updateHud();
      return {
        billboardDetails: stats.billboardDetails,
        readableBillboards: billboards.length,
        signageDetails: stats.signageDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusNightlifeVenue() {
      const target = nightlifeVenues[0];
      if (!target) throw new Error("no nightlife venue to focus");
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      worldClockMinutes = 22 * 60 + 15;
      updateTimeOfDay(0);
      weatherState = "Clear";
      uiState.wanted = 0;
      uiState.mission = "Nightlife: venue queue and neon entrance";
      systemEl.textContent = "Readable club sign, marquee bulbs, queue ropes, patrons, and bouncer visible";
      const carSpot = target.localToWorld(new THREE.Vector3(-5.4, 0.72, -9.2));
      car.body.position.set(carSpot.x, carSpot.y, carSpot.z);
      car.body.velocity.set(0, 0, 0);
      carHeading = target.rotation.y;
      carSpeed = 0;
      syncVisuals();
      updateRouteGuide();
      const venueCamera = target.localToWorld(new THREE.Vector3(0, 2.75, -13.2));
      const venueLookAt = target.localToWorld(new THREE.Vector3(0.4, 2.0, -3.86));
      cameraOverride = {
        position: venueCamera,
        lookAt: venueLookAt,
      };
      updateCamera(0.5);
      updateHud();
      return {
        nightlifeDetails: stats.nightlifeDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusStorefronts() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      uiState.mission = "Storefront: cafe seating and display detail";
      systemEl.textContent = "Outdoor cafe chairs, umbrellas, menu boards, registers, and price tags visible";
      car.body.position.set(-64, 0.72, -20);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.2;
      carSpeed = 0;
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-66.5, 3.15, -17.2),
        lookAt: new THREE.Vector3(-60, 1.32, -9.25),
      };
      updateCamera(0.5);
      updateHud();
      return {
        storefronts: stats.storefronts,
        signageDetails: stats.signageDetails,
        storeInteriorDetails: stats.storeInteriorDetails,
        storeCheckoutDetails: stats.storeCheckoutDetails,
        sidewalkCafeDetails: stats.sidewalkCafeDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusRoadPaint() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      worldClockMinutes = 21 * 60 + 20;
      updateTimeOfDay(0);
      car.body.position.set(-8.5, 0.72, -21);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.28;
      carSpeed = 0;
      syncVisuals();
      for (const visual of dynamicVisuals) {
        updateVehicleLights(visual);
      }
      uiState.mission = "Road detail: damaged asphalt";
      systemEl.textContent = "Raised reflectors, lane arrows, potholes, cracks, and repair patches visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(13, 10.5, -35),
        lookAt: new THREE.Vector3(-2, 0.34, -16),
      };
      updateCamera(0.5);
      updateHud();
      return {
        laneMarkingDetails: stats.laneMarkingDetails,
        roadReflectorDetails: stats.roadReflectorDetails,
        roadDamageDetails: stats.roadDamageDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusStreetSigns() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(-4.2, 0.72, -13);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.55;
      carSpeed = 0;
      uiState.mission = "Street signs: names and traffic rules";
      systemEl.textContent = "Regulatory signs and street names visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-2.2, 2.65, -11.2),
        lookAt: new THREE.Vector3(6.1, 2.18, -6.7),
      };
      updateCamera(0.5);
      updateHud();
      return {
        streetSignDetails: stats.streetSignDetails,
        regulatorySignDetails: stats.regulatorySignDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusParkingMeters() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      viewWeapon.visible = false;
      car.body.position.set(42, 0.72, -78);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.16;
      carSpeed = 0;
      uiState.mission = "Parking meters: paid, expired, citations";
      systemEl.textContent = "Meter displays and citation tickets visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(43.5, 2.0, -70),
        lookAt: new THREE.Vector3(48.9, 1.05, -64),
      };
      updateCamera(0.5);
      updateHud();
      return {
        parkingMeterDetails: stats.parkingMeterDetails,
        parkingMeterStatusDetails: stats.parkingMeterStatusDetails,
        parkingTicketDetails: stats.parkingTicketDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusIntersection() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(-7.5, 0.72, -23);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.12;
      carSpeed = 0;
      uiState.mission = "Intersection: countdown crossings";
      systemEl.textContent = "Pedestrian countdown displays active";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(2.6, 5.2, -12.4),
        lookAt: new THREE.Vector3(8.45, 2.38, 8.25),
      };
      updateCamera(0.5);
      updateHud();
      return {
        intersectionDetails: stats.intersectionDetails,
        roadDetails: stats.roadDetails,
        crossingSignalDetails: stats.crossingSignalDetails,
        crossingCountdownDetails: stats.crossingCountdownDetails,
        liveCountdownDisplays: trafficSignals.filter((signal) => Number.isFinite(signal.countdown?.material?.userData?.value)).length,
        walkCountdownDisplays: trafficSignals.filter((signal) => signal.countdown?.material?.userData?.walkOpen).length,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusCrosswalkBehavior() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      if (crosswalkPedestrians.length < 8) throw new Error("not enough crosswalk pedestrians to stage");

      uiState.wanted = 0;
      weatherState = "Clear";
      worldClockMinutes = 16 * 60 + 15;
      updateTimeOfDay(0);
      setTrafficSignalCycleOverride(8.2, 3.0);
      updateTrafficSignals();

      for (let i = 0; i < crosswalkPedestrians.length; i += 1) {
        const ped = crosswalkPedestrians[i];
        const side = i < 4 ? -1 : 1;
        const laneX = -2.8 + (i % 4) * 1.86;
        const start = new THREE.Vector3(laneX, 0.46, side * 8.65);
        const end = new THREE.Vector3(laneX + (i % 2 === 0 ? 0.16 : -0.16), 0.46, -side * 8.65);
        const progress = 0.24 + (i % 4) * 0.12 + (i >= 4 ? 0.08 : 0);
        const stagedPosition = start.clone().lerp(end, progress);
        ped.downed = false;
        ped.hitCooldown = 0;
        ped.panicTimer = 0;
        ped.body.type = CANNON.Body.DYNAMIC;
        ped.body.position.set(stagedPosition.x, 0.46, stagedPosition.z);
        ped.body.velocity.set(0, 0, 0);
        ped.walkMode = "crosswalk";
        ped.nextTurn = 10;
        ped.direction.set(end.x - stagedPosition.x, 0, end.z - stagedPosition.z).normalize();
        ped.crosswalk = {
          start,
          end,
          laneX,
          side,
          status: "crossing",
          walkSignalOpen: true,
        };
        ped.group.position.copy(ped.body.position);
      }

      const stagedTraffic = trafficVehicles.filter((unit) => unit.kind !== "bus" && unit.kind !== "firetruck").slice(0, 2);
      for (let i = 0; i < stagedTraffic.length; i += 1) {
        const unit = stagedTraffic[i];
        const northbound = i === 0;
        unit.body.position.set(northbound ? -2.45 : 2.45, 0.68, northbound ? -12.4 : 12.4);
        unit.body.velocity.set(0, 0, 0);
        unit.heading = northbound ? 0 : Math.PI;
        unit.pause = 2.5;
        unit.braking = true;
        unit.signalSide = null;
        unit.signalTimer = 0;
        unit.body.quaternion.setFromEuler(0, unit.heading, 0);
        updateVehicleLights(unit);
      }

      car.body.position.set(-13.8, 0.72, -18.6);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.32;
      carSpeed = 0;
      uiState.mission = "Crosswalk: pedestrians obey signals";
      systemEl.textContent = "Walk signal, countdown, waiting pads, stopped traffic, and crossing pedestrians visible";
      updatePedestrians(0.18);
      updateTraffic(0.016);
      syncVisuals();
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(3.8, 4.25, -18.2),
        lookAt: new THREE.Vector3(0.4, 1.05, 0.4),
      };
      updateCamera(0.5);
      const countdownSignal =
        trafficSignals.find((signal) => signal.orientation === "vertical" && signal.position.x > 0 && signal.position.z > 0) ??
        trafficSignals[0];
      return {
        crosswalkBehaviorDetails: stats.crosswalkBehaviorDetails,
        crosswalkPedestrians: crosswalkPedestrians.length,
        crosswalkActivePedestrians: crosswalkPedestrians.filter((ped) => !ped.downed && Math.abs(ped.body.position.z) < 7.6).length,
        crosswalkWaitingPedestrians: crosswalkPedestrians.filter((ped) => !ped.downed && ped.crosswalk?.status === "waiting").length,
        crosswalkSignalWalkOpen: getTrafficSignalCycle() >= 7,
        liveCountdownDisplays: trafficSignals.filter((signal) => Number.isFinite(signal.countdown?.material?.userData?.value)).length,
        walkCountdownDisplays: trafficSignals.filter((signal) => signal.countdown?.material?.userData?.walkOpen).length,
        focusedCountdownValue: countdownSignal?.countdown?.material?.userData?.value ?? null,
        focusedCountdownWalkOpen: countdownSignal?.countdown?.material?.userData?.walkOpen ?? false,
        trafficBraking: trafficVehicles.filter((unit) => unit.braking).length,
        crossingSignalDetails: stats.crossingSignalDetails,
        crossingCountdownDetails: stats.crossingCountdownDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusCombat() {
      const targetPed = pedestrians.find((ped) => !ped.downed);
      if (!targetPed) throw new Error("no combat target available");
      setMode("foot");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      playerPed.body.position.set(40, 0.58, -101.5);
      playerPed.body.velocity.set(0, 0, 0);
      footHeading = 0;
      playerPed.body.quaternion.setFromEuler(0, footHeading, 0);
      playerPed.group.position.copy(playerPed.body.position);
      playerPed.group.quaternion.copy(playerPed.body.quaternion);

      targetPed.body.type = CANNON.Body.DYNAMIC;
      targetPed.downed = false;
      targetPed.hitCooldown = 0;
      targetPed.body.position.set(40.25, 0.46, -87.5);
      targetPed.body.velocity.set(0, 0, 0);
      targetPed.group.position.copy(targetPed.body.position);
      targetPed.group.rotation.set(0, 0, 0);

      cameraOverride = {
        position: new THREE.Vector3(34.8, 2.8, -104.5),
        lookAt: new THREE.Vector3(40.3, 1.1, -91.5),
      };
      weaponState.ammo = Math.max(weaponState.ammo, 1);
      const beforeShots = shotsFired;
      const beforeImpacts = bulletImpactMarks.length;
      fireWeapon();
      for (let i = 0; i < 4; i += 1) {
        spawnBulletImpactMark(
          new THREE.Vector3(38.9 + i * 0.55, 0.18, -96.8 + i * 0.35),
          new THREE.Vector3(0, 0, 1),
          "world",
        );
      }
      updateTracers(0.016);
      updateRouteGuide();
      return {
        shotsFired,
        shotCreated: shotsFired > beforeShots,
        activeTracers: tracers.length,
        bulletImpactDetails: stats.bulletImpactDetails,
        bulletImpactMarksVisible: bulletImpactMarks.length,
        bulletImpactMarksCreated: bulletImpactMarks.length - beforeImpacts,
        downedPedestrians: pedestrians.filter((ped) => ped.downed).length,
        wanted: uiState.wanted,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusAirport() {
      if (activeAircraft) {
        parkAircraft(activeAircraft);
        activeAircraft = null;
        playerMode = "car";
        uiState.vehicle = "Car";
      }
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      aircraft.plane.group.position.set(150, 2.2, -115);
      aircraft.plane.group.rotation.set(0, Math.PI / 2, 0, "YXZ");
      aircraft.heli.group.position.set(132, 2.8, -105);
      aircraft.heli.group.rotation.set(0, -Math.PI * 0.2, 0, "YXZ");
      updateAircraft(aircraft.plane, 0.16);
      updateAircraft(aircraft.heli, 0.16);
      uiState.mission = "Airport: approach lighting";
      systemEl.textContent = "Rotating beacon, approach lights, runway numbers, taxiway signs, and aircraft nav lights visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(135, 6.4, -132),
        lookAt: new THREE.Vector3(150, 1.7, -115),
      };
      updateCamera(0.5);
      updateHud();
      return {
        airportDetails: stats.airportDetails,
        aircraftDetails: stats.aircraftDetails,
        airportLightingDetails: stats.airportLightingDetails,
        planeNavLightDetails: stats.planeNavLightDetails,
        activePlaneNavLights: aircraft.plane.group.userData.navLights?.filter((light) => light.visible).length ?? 0,
        runwayMarkingDetails: stats.runwayMarkingDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
        plane: { x: aircraft.plane.group.position.x, z: aircraft.plane.group.position.z },
        heli: { x: aircraft.heli.group.position.x, z: aircraft.heli.group.position.z },
      };
    },
    focusHeliDownwash() {
      if (activeAircraft) {
        parkAircraft(activeAircraft);
        activeAircraft = null;
      }
      playerMode = "car";
      uiState.vehicle = "Car";
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      aircraft.heli.group.position.set(145, 3.6, -114);
      aircraft.heli.group.rotation.set(0, Math.PI * 0.2, 0, "YXZ");
      aircraft.heli.heading = Math.PI * 0.2;
      const beforeDownwash = heliDownwashPuffs.length;
      const beforeDetails = stats.heliDownwashDetails;
      for (let i = 0; i < 10; i += 1) {
        spawnHeliDownwash(aircraft.heli.group.position, 1.15);
      }
      updateHeliDownwash(0.016);
      const rotorBlur = aircraft.heli.group.getObjectByName("mainRotorBlur");
      const tailRotor = aircraft.heli.group.getObjectByName("tailRotor");
      if (rotorBlur) rotorBlur.rotation.z += 2.8;
      if (tailRotor) tailRotor.rotation.z += 4.2;
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(128, 5.0, -134),
        lookAt: new THREE.Vector3(145, 1.05, -114),
      };
      updateCamera(0.5);
      return {
        aircraftDetails: stats.aircraftDetails,
        heliNavLightDetails: stats.heliNavLightDetails,
        activeHeliNavLights: aircraft.heli.group.userData.navLights?.filter((light) => light.visible).length ?? 0,
        heliDownwashDetails: stats.heliDownwashDetails,
        heliDownwashDetailsCreated: stats.heliDownwashDetails - beforeDetails,
        heliDownwashPuffs: heliDownwashPuffs.length,
        heliDownwashPuffsCreated: heliDownwashPuffs.length - beforeDownwash,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusPlaneWake() {
      if (activeAircraft && activeAircraft !== aircraft.plane) {
        parkAircraft(activeAircraft);
      }
      playerMode = "plane";
      activeAircraft = aircraft.plane;
      uiState.vehicle = "Plane";
      uiState.wanted = 0;
      uiState.mission = "Plane wake: wingtip vapor active";
      systemEl.textContent = "Plane wake visible behind the wings";
      playerPed.group.visible = false;
      car.group.userData.doorOpenTarget = 0;
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      aircraft.plane.heading = Math.PI / 2;
      aircraft.plane.speed = 38;
      aircraft.plane.pitch = -0.04;
      aircraft.plane.roll = 0.08;
      const beforeWake = planeWakePuffs.length;
      const beforeDetails = stats.planeWakeDetails;
      const shotPlanePosition = new THREE.Vector3(-92, 38, -132);
      for (let i = 13; i >= 0; i -= 1) {
        aircraft.plane.group.position.set(
          shotPlanePosition.x - i * 3.6,
          shotPlanePosition.y + Math.sin(i * 0.45) * 0.24,
          shotPlanePosition.z - i * 0.1,
        );
        aircraft.plane.group.rotation.set(aircraft.plane.pitch, aircraft.plane.heading, aircraft.plane.roll, "YXZ");
        spawnPlaneWake(aircraft.plane, 1.18);
      }
      aircraft.plane.group.position.copy(shotPlanePosition);
      aircraft.plane.group.rotation.set(aircraft.plane.pitch, aircraft.plane.heading, aircraft.plane.roll, "YXZ");
      aircraft.plane.wakeTimer = 0.2;
      const propeller = aircraft.plane.group.getObjectByName("propeller");
      if (propeller) propeller.rotation.z += 5.5;
      updatePlaneWake(0.016);
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(-132, 43, -164),
        lookAt: new THREE.Vector3(-92, 37.4, -132),
      };
      updateCamera(0.5);
      return {
        vehicle: uiState.vehicle,
        aircraftDetails: stats.aircraftDetails,
        planeNavLightDetails: stats.planeNavLightDetails,
        activePlaneNavLights: aircraft.plane.group.userData.navLights?.filter((light) => light.visible).length ?? 0,
        planeWakeDetails: stats.planeWakeDetails,
        planeWakeDetailsCreated: stats.planeWakeDetails - beforeDetails,
        planeWakePuffs: planeWakePuffs.length,
        planeWakePuffsCreated: planeWakePuffs.length - beforeWake,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusStoryMission() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      startStoryMission();
      car.body.position.set(storyMission.contact.x - 9, 0.72, storyMission.contact.z + 8);
      carHeading = Math.PI * 0.72;
      carSpeed = 0;
      cameraOverride = {
        position: new THREE.Vector3(storyMission.contact.x - 20, 6.2, storyMission.contact.z + 17),
        lookAt: new THREE.Vector3(storyMission.contact.x, 1.45, storyMission.contact.z),
      };
      updateStoryMission();
      updateRouteGuide();
      updateHud();
      updateCamera(0.5);
      return {
        storyActive: storyMission.active,
        storyPhase: storyMission.phase,
        storyBriefingVisible: Boolean(storyBriefingEl && !storyBriefingEl.hidden),
        storyBriefingTitle: briefingTitleEl?.textContent ?? "",
        missionMarkerDetails: stats.missionMarkerDetails,
        missionMarkerPropsVisible: [race.prop, delivery.prop, storyMission.prop].filter((prop) => prop?.visible).length,
        target: getStoryTarget(),
      };
    },
    focusPedestrians() {
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      const staged = pedestrians.slice(0, 4);
      if (staged.length < 4) throw new Error("not enough pedestrians to stage");
      const positions = [
        [10.0, -17.8],
        [12.2, -16.7],
        [14.4, -17.8],
        [16.6, -16.7],
      ];
      for (let i = 0; i < staged.length; i += 1) {
        const ped = staged[i];
        ped.downed = false;
        ped.hitCooldown = 0;
        ped.body.type = CANNON.Body.DYNAMIC;
        ped.body.position.set(positions[i][0], 0.46, positions[i][1]);
        ped.body.velocity.set(0, 0, 0.55);
        ped.direction.set(0, 0, 1);
        ped.walkMode = "sidewalk";
        ped.nextTurn = 10;
        ped.group.position.copy(ped.body.position);
      }
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(13.2, 2.15, -8.8),
        lookAt: new THREE.Vector3(13.2, 1.0, -17.2),
      };
      updateCamera(0.5);
      return {
        pedestrianDetails: stats.pedestrianDetails,
        pedestrianAccessoryDetails: stats.pedestrianAccessoryDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
        staged: staged.length,
      };
    },
    focusPedestrianPanic() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      uiState.wanted = 2;
      wantedDecay = 0;
      car.body.position.set(13.2, 0.72, -22.2);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0;
      carSpeed = 0;
      const staged = pedestrians.slice(0, 6);
      if (staged.length < 6) throw new Error("not enough pedestrians to stage panic");
      const positions = [
        [8.8, -17.7],
        [10.7, -16.85],
        [12.6, -17.9],
        [14.5, -16.9],
        [16.4, -17.75],
        [18.1, -16.85],
      ];
      for (let i = 0; i < staged.length; i += 1) {
        const ped = staged[i];
        ped.downed = false;
        ped.hitCooldown = 0;
        ped.body.type = CANNON.Body.DYNAMIC;
        ped.body.position.set(positions[i][0], 0.46, positions[i][1]);
        ped.body.velocity.set(0, 0, 0);
        ped.direction.set(0, 0, 1);
        ped.walkMode = "sidewalk";
        ped.nextTurn = 10;
        ped.panicTimer = 0;
        ped.group.position.copy(ped.body.position);
        ped.group.rotation.y = 0;
      }
      const affected = triggerPedestrianPanic(new THREE.Vector3(13.2, 0, -22.2), 15, 8.5);
      updatePedestrians(0.22);
      syncVisuals();
      uiState.mission = "Civilian panic: fleeing crowd";
      systemEl.textContent = "Pedestrians sprint away with raised arms";
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(13.2, 2.35, -8.1),
        lookAt: new THREE.Vector3(13.25, 1.05, -16.9),
      };
      updateCamera(0.5);
      return {
        wanted: uiState.wanted,
        panicAffected: affected,
        panickingPedestrians: pedestrians.filter((ped) => !ped.downed && ped.panicTimer > 0).length,
        pedestrianPanicDetails: stats.pedestrianPanicDetails,
        staged: staged.length,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusRainPedestrians() {
      setMode("car");
      weatherState = "Rain";
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      uiState.mission = "Rain: pedestrians have umbrellas";
      systemEl.textContent = "Pedestrians opened umbrellas in the rain";
      car.body.position.set(13.2, 0.72, -24.5);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0;
      carSpeed = 0;
      const staged = pedestrians.slice(0, 6);
      if (staged.length < 6) throw new Error("not enough pedestrians to stage umbrellas");
      const positions = [
        [8.7, -17.7],
        [10.6, -16.8],
        [12.5, -17.9],
        [14.4, -16.9],
        [16.3, -17.8],
        [18.2, -16.8],
      ];
      for (let i = 0; i < staged.length; i += 1) {
        const ped = staged[i];
        ped.downed = false;
        ped.hitCooldown = 0;
        ped.body.type = CANNON.Body.DYNAMIC;
        ped.body.position.set(positions[i][0], 0.46, positions[i][1]);
        ped.body.velocity.set(0, 0, 0.35);
        ped.direction.set(0, 0, 1);
        ped.walkMode = "sidewalk";
        ped.nextTurn = 10;
        ped.group.position.copy(ped.body.position);
        ped.group.rotation.y = 0;
        if (ped.umbrella) ped.umbrella.visible = true;
      }
      updateWeather(0.016);
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(13.5, 2.45, -8.6),
        lookAt: new THREE.Vector3(13.5, 1.25, -17.2),
      };
      updateCamera(0.5);
      return {
        weather: weatherState,
        rainActive: rainSystem.active,
        rainSplashesVisible: rainSystem.splashes.filter((splash) => splash.visible).length,
        pedestrianAccessoryDetails: stats.pedestrianAccessoryDetails,
        umbrellaDetails: stats.umbrellaDetails,
        umbrellasVisible: pedestrians.filter((ped) => ped.umbrella?.visible).length,
        staged: staged.length,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusImpact() {
      const targetPed = pedestrians.find((ped) => !ped.downed);
      if (!targetPed) throw new Error("no pedestrian available for impact test");
      setMode("car");
      car.body.position.set(128, 0.72, -115);
      car.body.velocity.set(0, 0, 0);
      carHeading = Math.PI / 2;
      carSpeed = 18;
      targetPed.downed = false;
      targetPed.hitCooldown = 0;
      targetPed.body.type = CANNON.Body.DYNAMIC;
      targetPed.body.position.set(137, 0.46, -115);
      targetPed.body.velocity.set(0, 0, 0);
      targetPed.direction.set(1, 0, 0);
      targetPed.group.position.copy(targetPed.body.position);
      lastCrimeAt = -10;
      onCarCollision({ body: targetPed.body });
      cameraOverride = {
        position: new THREE.Vector3(120, 5.8, -132),
        lookAt: new THREE.Vector3(136, 0.9, -115),
      };
      updateCamera(0.5);
      return {
        downedPedestrians: pedestrians.filter((ped) => ped.downed).length,
        wanted: uiState.wanted,
        carSpeed,
      };
    },
    focusWaterfront() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      worldClockMinutes = 21 * 60 + 50;
      updateTimeOfDay(0);
      uiState.mission = "Waterfront: moored boats and harbor detail";
      systemEl.textContent = "Mooring ropes, cleats, nav lights, and wake ripples visible";
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(-100, 2.7, 177),
        lookAt: new THREE.Vector3(-82, 0.72, 166),
      };
      updateCamera(0.5);
      return {
        waterfrontDetails: stats.waterfrontDetails,
        marinaMooringDetails: stats.marinaMooringDetails,
        waterRippleDetails: stats.waterRippleDetails,
        shorelineFoamDetails: stats.shorelineFoamDetails,
        boatWakeDetails: stats.boatWakeDetails,
        boatNavLightDetails: stats.boatNavLightDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusBeachfront() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(118.0, 0.72, 130.0);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.42;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      worldClockMinutes = 16 * 60 + 20;
      updateTimeOfDay(0);
      uiState.mission = "Beachfront: lifeguard and boardwalk";
      systemEl.textContent = "Lifeguard tower, boardwalk, kiosk, umbrellas, chairs, towels, surfboards, volleyball net, shower, flags, and swim buoys visible";
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(118.0, 5.4, 131.0),
        lookAt: new THREE.Vector3(150.0, 1.7, 157.5),
      };
      updateCamera(0.5);
      return {
        beachDetails: stats.beachDetails,
        waterfrontDetails: stats.waterfrontDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusTerrain() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(-126, 0.72, -132);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.18;
      carSpeed = 0;
      uiState.mission = "Terrain: marked mountain trail";
      systemEl.textContent = "Trail markers and ridge sign visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-158, 9.4, -148),
        lookAt: new THREE.Vector3(-111, 2.2, -204),
      };
      updateCamera(0.5);
      updateHud();
      return {
        terrainDetails: stats.terrainDetails,
        mountainDetails: stats.mountainDetails,
        trailMarkerDetails: stats.trailMarkerDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusFacade() {
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      updateRouteGuide();
      const target =
        buildingFacades.find((building) => building.height > 18 && building.position.z < -45 && Math.abs(building.position.x) < 82) ??
        buildingFacades.find((building) => building.height > 18) ??
        buildingFacades[0];
      if (!target) throw new Error("no building facade available");
      const frontZ = target.position.z + target.depth / 2;
      const cameraY = clamp(target.height * 0.34, 6.2, 14);
      cameraOverride = {
        position: new THREE.Vector3(target.position.x, cameraY, frontZ + 16),
        lookAt: new THREE.Vector3(target.position.x, clamp(target.height * 0.24, 2.2, 9), frontZ + 0.2),
      };
      updateCamera(0.5);
      return {
        facadeDetails: stats.facadeDetails,
        facadeFixtureDetails: stats.facadeFixtureDetails,
        target: { x: target.position.x, z: target.position.z, height: target.height },
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusTrafficStop() {
      const unit = trafficVehicles.find((candidate) => candidate.kind === "van") ?? trafficVehicles[0];
      if (!unit) throw new Error("no traffic vehicle available");
      unit.body.position.set(-2.45, 0.68, -52);
      unit.heading = 0;
      unit.pause = 2.5;
      unit.braking = true;
      updateTraffic(0.016);
      cameraOverride = {
        position: new THREE.Vector3(-14, 6.2, -67),
        lookAt: new THREE.Vector3(-2.4, 0.9, -50),
      };
      updateCamera(0.5);
      return {
        trafficBraking: trafficVehicles.filter((traffic) => traffic.braking).length,
        trafficVariantDetails: stats.trafficVariantDetails,
        stagedTrafficKind: unit.kind,
      };
    },
    focusTaxiTraffic() {
      const unit = trafficVehicles.find((candidate) => candidate.kind === "taxi");
      if (!unit) throw new Error("no taxi traffic vehicle available");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      unit.body.position.set(12, 0.68, -52);
      unit.heading = 0.05;
      unit.pause = 2.2;
      unit.braking = true;
      updateTraffic(0.016);
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(4.6, 3.25, -61.5),
        lookAt: new THREE.Vector3(12, 0.95, -51.5),
      };
      updateCamera(0.5);
      return {
        trafficTaxiDetails: stats.trafficTaxiDetails,
        trafficVariantDetails: stats.trafficVariantDetails,
        stagedTrafficKind: unit.kind,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusMotorcycleTraffic() {
      const unit = trafficVehicles.find((candidate) => candidate.kind === "motorcycle");
      if (!unit) throw new Error("no motorcycle traffic vehicle available");
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      worldClockMinutes = 21 * 60 + 40;
      updateTimeOfDay(0);
      unit.body.position.set(-2.45, 0.68, -55);
      unit.heading = 0.05;
      unit.speed = Math.max(unit.speed, 14);
      unit.pause = 0;
      unit.braking = false;
      unit.signalSide = "right";
      unit.signalTimer = 2.4;
      unit.body.quaternion.setFromEuler(0, unit.heading, 0);
      updateTraffic(0.016);
      syncVisuals();
      updateVehicleLights(unit);
      car.body.position.set(-8.8, 0.72, -61.5);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.34;
      carSpeed = 0;
      uiState.mission = "Traffic: motorcycle rider";
      systemEl.textContent = "Motorcycle traffic with rider, headlight beam, mirrors, exhaust, and spinning wheels visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-8.2, 2.35, -62.5),
        lookAt: new THREE.Vector3(-2.35, 0.68, -52.8),
      };
      updateCamera(0.5);
      updateHud();
      return {
        trafficMotorcycles: trafficVehicles.filter((candidate) => candidate.kind === "motorcycle").length,
        trafficMotorcycleDetails: stats.trafficMotorcycleDetails,
        trafficVariantDetails: stats.trafficVariantDetails,
        motorcycleHeadlightBeamsVisible: unit.group.userData.headlightBeams.filter((beam) => beam.visible).length,
        motorcycleWheelMotionBlurs: unit.group.userData.wheelMotionBlurs.filter((blur) => blur.visible).length,
        motorcycleTurnSignals: unit.group.userData.turnSignals.length,
        stagedTrafficKind: unit.kind,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusBusTraffic() {
      const unit = trafficVehicles.find((candidate) => candidate.kind === "bus");
      if (!unit) throw new Error("no bus traffic vehicle available");
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      unit.body.position.set(-2.4, 0.82, -52);
      unit.body.velocity.set(0, 0, 0);
      unit.heading = Math.PI + 0.03;
      unit.pause = 2.5;
      unit.braking = true;
      updateTraffic(0.016);
      updateVehicleLights(unit);
      uiState.mission = "Traffic: city bus route";
      systemEl.textContent = "Large bus with route signs, side windows, doors, and six wheels visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-2.4, 3.25, -64.8),
        lookAt: new THREE.Vector3(-2.4, 1.08, -52.0),
      };
      updateCamera(0.5);
      updateHud();
      return {
        trafficBusDetails: stats.trafficBusDetails,
        trafficVariantDetails: stats.trafficVariantDetails,
        stagedTrafficKind: unit.kind,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusTransitStop() {
      const unit = trafficVehicles.find((candidate) => candidate.kind === "bus");
      if (!unit) throw new Error("no bus traffic vehicle available");
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      weatherState = "Clear";
      uiState.wanted = 0;
      worldClockMinutes = 16 * 60 + 30;
      updateTimeOfDay(0);

      unit.body.position.set(2.45, 0.82, -94.4);
      unit.body.velocity.set(0, 0, 0);
      unit.heading = 0;
      unit.pause = 3.2;
      unit.braking = true;
      unit.signalSide = "right";
      unit.signalTimer = 3.2;
      unit.body.quaternion.setFromEuler(0, unit.heading, 0);
      unit.group.userData.busDoorOpenTarget = 1;
      unit.group.userData.busDoorOpenAmount = 1;
      updateBusDoors(unit);
      updateVehicleLights(unit);

      const boarding = pedestrians.filter((ped) => !crosswalkPedestrians.includes(ped)).slice(0, 5);
      const boardingPositions = [
        [-0.95, -97.55],
        [-0.42, -96.58],
        [0.1, -95.62],
        [0.52, -94.74],
        [0.9, -93.86],
      ];
      for (let i = 0; i < boarding.length; i += 1) {
        const ped = boarding[i];
        ped.downed = false;
        ped.hitCooldown = 0;
        ped.panicTimer = 0;
        ped.body.type = CANNON.Body.DYNAMIC;
        ped.body.position.set(boardingPositions[i][0], 0.46, boardingPositions[i][1]);
        ped.body.velocity.set(0, 0, 0);
        ped.direction.set(0.35, 0, 1).normalize();
        ped.walkMode = "sidewalk";
        ped.nextTurn = 10;
        if (ped.umbrella) ped.umbrella.visible = false;
        ped.group.position.copy(ped.body.position);
      }

      car.body.position.set(8.8, 0.72, -107.5);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.16;
      carSpeed = 0;
      uiState.mission = "Transit stop: boarding bus";
      systemEl.textContent = "Open bus doors, route sign, shelter map, waiting riders, and boarding queue visible";
      syncVisuals();
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(-5.8, 2.85, -101.8),
        lookAt: new THREE.Vector3(0.72, 0.98, -92.9),
      };
      updateCamera(0.5);
      return {
        trafficBusDetails: stats.trafficBusDetails,
        trafficVariantDetails: stats.trafficVariantDetails,
        busRouteMapDetails: stats.busRouteMapDetails,
        transitQueueDetails: stats.transitQueueDetails,
        busStopDetails: stats.busStopDetails,
        busBoardingDetails: stats.busBoardingDetails,
        busOpenDoors: (unit.group.userData.busDoors ?? []).filter((door) => door.position.x < (door.userData.closedX ?? 0) - 0.18).length,
        maxBusDoorOpenAmount: unit.group.userData.busDoorOpenAmount ?? 0,
        stagedTransitRiders: boarding.length,
        stagedTrafficKind: unit.kind,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusAmbulanceTraffic() {
      const unit = trafficVehicles.find((candidate) => candidate.kind === "ambulance");
      if (!unit) throw new Error("no ambulance traffic vehicle available");
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      unit.body.position.set(12, 0.74, -52);
      unit.body.velocity.set(0, 0, 0);
      unit.heading = 0.04;
      unit.pause = 2.5;
      unit.braking = true;
      updateTraffic(0.016);
      updateVehicleLights(unit);
      uiState.mission = "Traffic: ambulance response";
      systemEl.textContent = "Ambulance livery, medical panels, roof lightbar, and emergency markers visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(3.8, 3.45, -62.0),
        lookAt: new THREE.Vector3(12, 1.05, -51.5),
      };
      updateCamera(0.5);
      updateHud();
      return {
        trafficAmbulanceDetails: stats.trafficAmbulanceDetails,
        trafficVariantDetails: stats.trafficVariantDetails,
        stagedTrafficKind: unit.kind,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusFireTruckTraffic() {
      const unit = trafficVehicles.find((candidate) => candidate.kind === "firetruck");
      if (!unit) throw new Error("no fire truck traffic vehicle available");
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      unit.body.position.set(15.2, 0.8, -56.6);
      unit.body.velocity.set(0, 0, 0);
      unit.heading = Math.PI / 2 + 0.02;
      unit.pause = 2.8;
      unit.braking = true;
      updateTraffic(0.016);
      updateVehicleLights(unit);
      uiState.wanted = 0;
      uiState.mission = "Traffic: fire engine response";
      systemEl.textContent = "Fire engine ladder, hose reels, pump panels, side compartments, and roof beacons visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(8.1, 4.15, -68.2),
        lookAt: new THREE.Vector3(15.9, 1.25, -56.7),
      };
      updateCamera(0.5);
      updateHud();
      return {
        trafficFireTruckDetails: stats.trafficFireTruckDetails,
        trafficVariantDetails: stats.trafficVariantDetails,
        stagedTrafficKind: unit.kind,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusFireStation() {
      const unit = trafficVehicles.find((candidate) => candidate.kind === "firetruck");
      if (!unit) throw new Error("no fire truck traffic vehicle available");
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      unit.body.position.set(117.4, 0.8, -60.0);
      unit.body.velocity.set(0, 0, 0);
      unit.heading = Math.PI / 2 + 0.02;
      unit.pause = 2.8;
      unit.braking = true;
      updateTraffic(0.016);
      updateVehicleLights(unit);
      uiState.wanted = 0;
      uiState.mission = "Fire station: engine bay";
      systemEl.textContent = "Fire station doors, keep-clear apron, hose rack, lockers, bay numbers, and engine visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(110.4, 4.35, -72.4),
        lookAt: new THREE.Vector3(122.2, 2.04, -57.6),
      };
      updateCamera(0.5);
      updateHud();
      return {
        fireStationDetails: stats.fireStationDetails,
        trafficFireTruckDetails: stats.trafficFireTruckDetails,
        stagedTrafficKind: unit.kind,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusPolicePrecinct() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(105.8, 0.72, 35.2);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.22;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      uiState.mission = "Police precinct: sally port";
      systemEl.textContent = "Precinct sign, sally-port doors, police-only apron, booking entrance, evidence table, and cruiser visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(101.8, 4.85, 38.8),
        lookAt: new THREE.Vector3(123.2, 2.08, 48.2),
      };
      updateCamera(0.5);
      updateHud();
      return {
        policePrecinctDetails: stats.policePrecinctDetails,
        policeLiveryDetails: stats.policeLiveryDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusCivicPlaza() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(-101.0, 0.72, 28.0);
      car.body.velocity.set(0, 0, 0);
      carHeading = -0.22;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      uiState.mission = "City hall: civic plaza";
      systemEl.textContent = "City hall sign, public notice board, accessible ramp, flags, fountain, benches, planters, and bollards visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-101.8, 4.95, 38.8),
        lookAt: new THREE.Vector3(-123.2, 2.28, 48.2),
      };
      updateCamera(0.5);
      updateHud();
      return {
        civicPlazaDetails: stats.civicPlazaDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusSuburbanBlock() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(-101.0, 0.72, -63.0);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.12;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      uiState.mission = "Neighborhood: residential block";
      systemEl.textContent = "Residential houses, driveways, garages, address plaques, mailboxes, bins, fence, hedges, parked cars, and porch lights visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-98.4, 5.55, -24.8),
        lookAt: new THREE.Vector3(-123.4, 2.16, -40.2),
      };
      updateCamera(0.5);
      updateHud();
      return {
        suburbDetails: stats.suburbDetails,
        parkedVehicles: parkedVehicles.length,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusIndustrialYard() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(-101.0, 0.72, -108.0);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.26;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      uiState.mission = "Industrial yard: loading docks";
      systemEl.textContent = "Warehouse sign, loading bay doors, trailer, stacked containers, forklift, pallets, barrels, fence, yard lights, and hazard markings visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-99.0, 5.45, -107.5),
        lookAt: new THREE.Vector3(-123.6, 2.18, -88.6),
      };
      updateCamera(0.5);
      updateHud();
      return {
        industrialDetails: stats.industrialDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusRailSpur() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(-158.0, 0.72, -142.0);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.18;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      uiState.mission = "Rail spur: freight crossing";
      const railGateItems = animatedProps.filter((item) => item.kind === "railGateArm");
      for (const item of railGateItems) {
        item.forceLoweredUntil = -1;
        item.group.rotation.z = item.raisedZ;
        item.group.userData.loweredAmount = 0;
      }
      const raisedGateRotations = railGateItems.map((item) => item.group.rotation.z);
      for (const item of animatedProps) {
        if (item.kind === "railGateArm") item.forceLoweredUntil = timeSeconds + 2.0;
      }
      updateAnimatedProps(0.1);
      const railGateMotionDelta = Number(
        railGateItems
          .reduce((total, item, index) => total + Math.abs(item.group.rotation.z - raisedGateRotations[index]), 0)
          .toFixed(3),
      );
      systemEl.textContent = "Rails, ties, flashing crossing signals, lowered gate arms, bells, warning panels, boxcar, tanker, switch stand, speed sign, and road crossing visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-111.2, 4.15, -133.8),
        lookAt: new THREE.Vector3(-124.0, 1.55, -121.4),
      };
      updateCamera(0.5);
      updateHud();
      return {
        railDetails: stats.railDetails,
        railGateDetails: stats.railGateDetails,
        railGateArms: railCrossingGates.length,
        railGateLoweredArms: railCrossingGates.filter((gate) => (gate.userData.loweredAmount ?? 0) > 0.72).length,
        railGateTipLights: animatedProps.filter((item) => item.kind === "railGateLamp").length,
        railGateMotionDelta,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusBankBranch() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(-98.5, 0.72, -22.0);
      car.body.velocity.set(0, 0, 0);
      carHeading = -Math.PI / 2 - 0.08;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      uiState.mission = "Bank district: cash economy";
      systemEl.textContent = "Bank facade, readable ATM signage, cash truck, teller window, night drop, security cameras, bollards, and cash cart visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-107.5, 4.55, -5.8),
        lookAt: new THREE.Vector3(-124.0, 2.32, 8.15),
      };
      updateCamera(0.5);
      updateHud();
      return {
        bankDetails: stats.bankDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusMotelStrip() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(99.0, 0.72, -52.0);
      car.body.velocity.set(0, 0, 0);
      carHeading = Math.PI / 2 + 0.12;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      uiState.mission = "Motel strip: roadside district";
      systemEl.textContent = "Two-story motel, room numbers, balcony rail, office, vacancy sign, pool, vending, laundry, parked cars, and guest parking visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(101.5, 5.2, -39.5),
        lookAt: new THREE.Vector3(123.6, 2.42, -24.5),
      };
      updateCamera(0.5);
      updateHud();
      return {
        motelDetails: stats.motelDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusCityPark() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(8.0, 0.72, 84.0);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.22;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      uiState.mission = "City park: recreation area";
      systemEl.textContent = "Park sign, trail map, basketball court, hoops, skate ramps, fountain, benches, picnic tables, lamps, trees, and bins visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(19.5, 6.2, 96.0),
        lookAt: new THREE.Vector3(42.0, 1.78, 116.0),
      };
      updateCamera(0.5);
      updateHud();
      return {
        parkDetails: stats.parkDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusStormDrain() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(-70.0, 0.72, 94.0);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.34;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      uiState.mission = "Storm drain: flood channel";
      systemEl.textContent = "Concrete channel, shallow water, culvert grates, warning signs, chain-link fence, ladders, maintenance truck, cones, and sandbags visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-63.5, 4.35, 104.5),
        lookAt: new THREE.Vector3(-42.0, 1.12, 118.0),
      };
      updateCamera(0.5);
      updateHud();
      return {
        drainDetails: stats.drainDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusImpoundYard() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(100.0, 0.72, 108.5);
      car.body.velocity.set(0, 0, 0);
      carHeading = Math.PI / 2 + 0.1;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      uiState.mission = "Impound yard: tow and release";
      systemEl.textContent = "Fenced impound lot, office, tow truck, wrecked cars, tire stacks, plate rack, release signs, cones, and hold lane visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(101.5, 5.45, 107.0),
        lookAt: new THREE.Vector3(124.2, 1.65, 93.0),
      };
      updateCamera(0.5);
      updateHud();
      return {
        impoundDetails: stats.impoundDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusWeaponRange() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(29.0, 0.72, -139.0);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.72;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      uiState.mission = "Weapon range: sporting lanes";
      systemEl.textContent =
        "Range storefront, display cases, safety rules, weapon rack, target lanes, pylon sign, crates, parked cars, and bollards visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(31.0, 5.25, -140.0),
        lookAt: new THREE.Vector3(42.0, 2.0, -126.2),
      };
      updateCamera(0.5);
      updateHud();
      return {
        rangeDetails: stats.rangeDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusRangePractice() {
      const target = rangeTargets[2] ?? rangeTargets[0];
      if (!target) throw new Error("no range target available");
      setMode("foot");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      resetRangeTargets();
      playerPed.body.position.set(target.position.x, 0.58, target.position.z + 6.8);
      playerPed.body.velocity.set(0, 0, 0);
      footHeading = Math.PI;
      playerPed.body.quaternion.setFromEuler(0, footHeading, 0);
      playerPed.group.position.copy(playerPed.body.position);
      playerPed.group.quaternion.copy(playerPed.body.quaternion);
      uiState.wanted = 0;
      uiState.mission = "Range practice: target lane";
      systemEl.textContent = "Paper target lane staged for sanctioned practice";
      weaponState.ammo = Math.max(weaponState.ammo, 3);
      const ammoBefore = weaponState.ammo;
      const hitsBefore = rangeTargetHits;
      const casingsBefore = shellCasings.length;
      cameraOverride = {
        position: new THREE.Vector3(target.position.x - 4.25, 2.58, target.position.z + 7.6),
        lookAt: new THREE.Vector3(target.position.x, 1.72, target.position.z - 0.4),
      };
      updateCamera(0.5);
      const targetPracticeFired = fireWeapon();
      updateTracers(0.016);
      updateRouteGuide();
      updateHud();
      return {
        targetPracticeFired,
        rangeTargetCount: rangeTargets.length,
        rangeTargetHits,
        rangeTargetHitsCreated: rangeTargetHits - hitsBefore,
        ammoBefore,
        ammoAfter: weaponState.ammo,
        weaponAmmo: weaponState.ammo,
        weaponRecoil: Number(weaponRecoil.toFixed(3)),
        spentCasingsVisible: shellCasings.length,
        spentCasingsCreated: shellCasings.length - casingsBefore,
        wanted: uiState.wanted,
        weaponViewVisible: viewWeapon.visible,
        activeTracers: tracers.length,
        bulletImpactMarksVisible: bulletImpactMarks.length,
        rangeDetails: stats.rangeDetails,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusHospitalEmergency() {
      const unit = trafficVehicles.find((candidate) => candidate.kind === "ambulance");
      if (!unit) throw new Error("no ambulance traffic vehicle available");
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(5.2, 0.72, -73.4);
      car.body.velocity.set(0, 0, 0);
      carHeading = -0.18;
      carSpeed = 0;
      syncVisuals();
      unit.body.position.set(15.35, 0.74, -57.35);
      unit.body.velocity.set(0, 0, 0);
      unit.heading = Math.PI / 2 + 0.03;
      unit.pause = 2.8;
      unit.braking = true;
      updateTraffic(0.016);
      updateVehicleLights(unit);
      uiState.wanted = 0;
      uiState.mission = "Hospital: emergency loading bay";
      systemEl.textContent = "ER entrance, ambulance-only bay, gurney, oxygen bottles, bollards, and beacon lights visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(8.6, 4.4, -68.6),
        lookAt: new THREE.Vector3(22.4, 2.18, -56.7),
      };
      updateCamera(0.5);
      updateHud();
      return {
        hospitalDetails: stats.hospitalDetails,
        trafficAmbulanceDetails: stats.trafficAmbulanceDetails,
        trafficVariantDetails: stats.trafficVariantDetails,
        stagedTrafficKind: unit.kind,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusTrafficIndicators() {
      const staged = trafficVehicles.slice(0, 3);
      if (staged.length < 3) throw new Error("not enough traffic vehicles for turn signal staging");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      setMode("car");
      car.body.position.set(17, 0.72, -58);
      car.body.velocity.set(0, 0, 0);
      carSpeed = 0;
      carHeading = Math.PI / 2;
      timeSeconds = Math.floor(timeSeconds / (Math.PI / 4)) * (Math.PI / 4) + 0.22;
      const stagedSetups = [
        { x: -2.45, z: -50.5, side: "left" },
        { x: 2.45, z: -54.8, side: "right" },
        { x: -2.45, z: -59.1, side: "right" },
      ];
      staged.forEach((unit, index) => {
        const setup = stagedSetups[index];
        unit.body.position.set(setup.x, 0.68, setup.z);
        unit.body.velocity.set(0, 0, 0);
        unit.heading = 0;
        unit.pause = 3.4;
        unit.braking = true;
        unit.signalSide = setup.side;
        unit.signalTimer = 4.0;
        unit.body.quaternion.setFromEuler(0, unit.heading, 0);
      });
      syncVisuals();
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(0.4, 3.5, -68.2),
        lookAt: new THREE.Vector3(0.1, 0.82, -53.1),
      };
      updateCamera(0.5);
      return {
        stagedSignalVehicles: staged.length,
        vehicleSignalDetails: stats.vehicleSignalDetails,
        trafficTurnSignalsActive: trafficVehicles.filter((unit) => unit.signalSide && unit.signalTimer > 0).length,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusExhaust() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(18, 0.72, -22);
      car.body.velocity.set(0, 0, 0);
      carHeading = Math.PI * 0.12;
      carSpeed = 0;
      syncVisuals();
      for (let i = 0; i < 16; i += 1) spawnExhaustPuff({ body: car.body, group: car.group });
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(12, 3.1, -31),
        lookAt: new THREE.Vector3(18, 0.85, -23),
      };
      updateCamera(0.5);
      return {
        exhaustDetails: stats.exhaustDetails,
        exhaustPuffs: exhaustPuffs.length,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusCollisionDebris() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(7.5, 0.72, -34);
      car.body.velocity.set(0, 0, 0);
      carHeading = Math.PI / 2;
      carSpeed = 19;
      const beforeDebris = stats.collisionDebrisDetails;
      onCarCollision({ body: { userData: { type: "staticImpactTest" } } });
      syncVisuals();
      updateCollisionDebris(0.016);
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(-7.2, 4.8, -45),
        lookAt: new THREE.Vector3(9.6, 0.85, -33.6),
      };
      updateCamera(0.5);
      return {
        collisionDebrisDetails: stats.collisionDebrisDetails,
        collisionDebrisSpawned: stats.collisionDebrisDetails - beforeDebris,
        collisionDebrisVisible: collisionDebris.length,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusConstruction() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(-18, 0.72, -56);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.48;
      carSpeed = 0;
      uiState.wanted = 0;
      uiState.mission = "Roadwork: active crew";
      systemEl.textContent = "Hardhat crew, animated jackhammer, shovel motion, dust puffs, steel plates, barricades, cones, and lane-closed sign visible";
      const stagedCrew = [
        { x: -1.6, z: -43.2, rotation: -1.1 },
        { x: 1.25, z: -41.0, rotation: -0.65 },
      ];
      constructionCrew.forEach((worker, index) => {
        const setup = stagedCrew[index] ?? stagedCrew[stagedCrew.length - 1];
        worker.position.set(setup.x, 0, setup.z);
        worker.rotation.y = setup.rotation;
        for (const [dustIndex, dust] of (worker.userData.dustPuffs ?? []).entries()) {
          const dustAngle = dustIndex * 1.45 + index * 0.3;
          dust.position.set(
            setup.x + Math.cos(dustAngle) * (0.14 + dustIndex * 0.045),
            0.17 + dustIndex * 0.002,
            setup.z - 0.32 + Math.sin(dustAngle) * (0.16 + dustIndex * 0.035),
          );
          dust.visible = true;
        }
      });
      updateAnimatedProps(0.16);
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(5.8, 2.25, -47.0),
        lookAt: new THREE.Vector3(-0.5, 0.72, -42.1),
      };
      updateCamera(0.5);
      updateHud();
      return {
        constructionDetails: stats.constructionDetails,
        constructionWorkerDetails: stats.constructionWorkerDetails,
        constructionCrew: constructionCrew.length,
        constructionAnimatedWorkers: animatedProps.filter((item) => item.kind === "constructionWorker").length,
        constructionDustPuffs: animatedProps.filter((item) => item.kind === "constructionDust").length,
        constructionWorkerMotion: constructionCrew.length
          ? Number(Math.max(...constructionCrew.map((worker) => worker.userData.motionAmount ?? 0)).toFixed(3))
          : 0,
        blockers: blockers.length,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusServiceStation() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(100.2, 0.72, 55.2);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.64;
      carSpeed = 0;
      syncVisuals();
      uiState.wanted = 0;
      uiState.mission = "Service station: fuel and car care";
      systemEl.textContent = "Fuel prices, pump displays, air, vacuum, hoses, and squeegee station visible";
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(89.2, 4.25, 58.0),
        lookAt: new THREE.Vector3(105.4, 2.35, 72.8),
      };
      updateCamera(0.5);
      return {
        serviceStationDetails: stats.serviceStationDetails,
        serviceCarCareDetails: stats.serviceCarCareDetails,
        servicePriceDetails: stats.servicePriceDetails,
        serviceStoreDetails: stats.serviceStoreDetails,
        fuel: uiState.fuel,
        blockers: blockers.length,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusRadar() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(2.4, 0.72, 0);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0;
      carSpeed = 0;
      syncVisuals();
      updateRouteGuide();
      drawRadar();
      cameraOverride = {
        position: new THREE.Vector3(-10.4, 6.4, -14.5),
        lookAt: new THREE.Vector3(2.4, 0.82, 1.6),
      };
      updateCamera(0.5);
      return {
        radarRoadGridLines: lastRadarRoadLines,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusVehicleExit() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      car.body.position.set(18, 0.72, -24);
      car.body.velocity.set(0, 0, 0);
      carHeading = Math.PI * 0.18;
      carSpeed = 0;
      car.group.userData.doorOpenAmount = 0;
      car.group.userData.doorOpenTarget = 0;
      syncVisuals();
      setMode("foot");
      car.group.userData.doorOpenAmount = 1;
      syncVisuals();
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(9.4, 3.1, -32.8),
        lookAt: new THREE.Vector3(20.1, 0.92, -23.2),
      };
      updateCamera(0.5);
      return {
        vehicleDoorDetails: stats.vehicleDoorDetails,
        footVisible: playerPed.group.visible,
        vehicle: uiState.vehicle,
        playerOpenDoors: (car.group.userData.doors ?? []).filter((door) => Math.abs(door.pivot.rotation.y) > 0.42).length,
        playerDoorOpenAmount: car.group.userData.doorOpenAmount ?? 0,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusLicensePlates() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      weatherState = "Clear";
      uiState.wanted = 0;
      uiState.mission = "Vehicle detail: readable license plates";
      systemEl.textContent = "Readable plate texture on player car";
      car.body.position.set(45, 0.72, -70);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0;
      carSpeed = 0;
      updateWeather(0.016);
      syncVisuals();
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(45, 1.26, -75.2),
        lookAt: new THREE.Vector3(45, 0.29, -72.43),
      };
      updateCamera(0.5);
      return {
        vehicle: uiState.vehicle,
        licensePlateDetails: stats.licensePlateDetails,
        playerLicensePlates: car.group.userData.licensePlates?.length ?? 0,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusWindshieldWipers() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      weatherState = "Rain";
      uiState.wanted = 0;
      uiState.mission = "Rain: windshield wipers active";
      systemEl.textContent = "Windshield wipers sweep in the rain";
      car.body.position.set(45, 0.72, -70);
      car.body.velocity.set(0, 0, 0);
      carHeading = Math.PI;
      carSpeed = 0;
      car.body.quaternion.setFromEuler(0, carHeading, 0);
      updateWeather(0.016);
      syncVisuals();
      updateRouteGuide();
      updateHud();
      cameraOverride = {
        position: new THREE.Vector3(45, 1.75, -75.4),
        lookAt: new THREE.Vector3(45, 0.95, -72.0),
      };
      updateCamera(0.5);
      return {
        weather: weatherState,
        rainActive: rainSystem.active,
        windshieldWiperDetails: stats.windshieldWiperDetails,
        activeWindshieldWipers: car.group.userData.windshieldWipers?.length ?? 0,
        rainSplashesVisible: rainSystem.splashes.filter((splash) => splash.visible).length,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusVehicleInterior() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      weatherState = "Clear";
      uiState.wanted = 0;
      uiState.mission = "Vehicle detail: cockpit controls visible";
      uiState.fuel = 82;
      systemEl.textContent = "Working speed and fuel gauges visible through windshield";
      car.body.position.set(45, 0.72, -70);
      car.body.velocity.set(0, 0, 0);
      carHeading = Math.PI;
      carSpeed = 0;
      car.body.quaternion.setFromEuler(0, carHeading, 0);
      updateWeather(0.016);
      syncVisuals();
      updateDashboardGauges({ body: car.body, group: car.group });
      updateRouteGuide();
      updateHud();
      const cabinCamera = car.group.localToWorld(new THREE.Vector3(-0.36, 0.96, 1.42));
      const gaugeLookAt = car.group.localToWorld(new THREE.Vector3(-0.35, 0.88, 0.72));
      cameraOverride = {
        position: cabinCamera,
        lookAt: gaugeLookAt,
      };
      updateCamera(0.5);
      return {
        vehicle: uiState.vehicle,
        vehicleInteriorDetails: stats.vehicleInteriorDetails,
        playerInteriorDetails: car.group.userData.interiorDetails?.length ?? 0,
        vehicleDashboardDetails: stats.vehicleDashboardDetails,
        playerDashboardGauges: car.group.userData.dashboardGauges?.length ?? 0,
        dashboardNeedleSpread: car.group.userData.dashboardGauges?.length
          ? Number(
              Math.abs(
                car.group.userData.dashboardGauges[0].needle.rotation.z -
                  car.group.userData.dashboardGauges[1].needle.rotation.z,
              ).toFixed(3),
            )
          : 0,
        fuel: uiState.fuel,
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusWheelDetails() {
      setMode("car");
      race.active = false;
      delivery.active = false;
      storyMission.active = false;
      race.ring.visible = false;
      race.arrow.visible = false;
      race.beam.visible = false;
      race.prop.visible = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      weatherState = "Clear";
      worldClockMinutes = 16 * 60 + 25;
      updateTimeOfDay(0);
      uiState.wanted = 0;
      uiState.mission = "Vehicle motion: steering rims and rolling tires";
      systemEl.textContent = "Spoked rims steer, roll, and blur with speed";
      car.body.position.set(45, 0.72, -70);
      carHeading = 0.08;
      carSpeed = 21;
      carTurnInput = 1;
      wheelShowcaseTimer = 1.2;
      wheelShowcaseSteer = 0.26;
      car.body.velocity.set(Math.sin(carHeading) * carSpeed, 0, Math.cos(carHeading) * carSpeed);
      car.body.quaternion.setFromEuler(0, carHeading, 0);
      updateWeather(0.016);
      for (let i = 0; i < 5; i += 1) {
        syncVisuals();
      }
      updateRouteGuide();
      updateHud();
      const wheelCamera = car.group.localToWorld(new THREE.Vector3(8.2, 1.15, 0.35));
      const wheelLookAt = car.group.localToWorld(new THREE.Vector3(-2.3, 0.08, 0.55));
      cameraOverride = {
        position: wheelCamera,
        lookAt: wheelLookAt,
      };
      updateCamera(0.5);
      return {
        wheelTrimDetails: stats.wheelTrimDetails,
        playerWheelTrim: car.group.userData.wheelTrim?.length ?? 0,
        playerWheelSpin: getPlayerWheelSpin(),
        playerFrontWheelSteer: getPlayerFrontWheelSteer(),
        playerWheelMotionBlurs: getPlayerWheelMotionBlurs(),
        routeChevronsVisible: routeGuide.chevrons.filter((chevron) => chevron.visible).length,
      };
    },
    focusRace() {
      setMode("car");
      delivery.active = false;
      storyMission.active = false;
      delivery.ring.visible = false;
      delivery.arrow.visible = false;
      delivery.beam.visible = false;
      delivery.prop.visible = false;
      storyMission.ring.visible = false;
      storyMission.arrow.visible = false;
      storyMission.beam.visible = false;
      storyMission.prop.visible = false;
      startRace();
      race.startedAt = timeSeconds - 16;
      race.elapsed = 16;
      const checkpoint = race.checkpoints[0];
      car.body.position.set(checkpoint.x - 12, 0.72, checkpoint.z - 9);
      car.body.velocity.set(0, 0, 0);
      carHeading = 0.72;
      carSpeed = 0;
      updateMission();
      updateRouteGuide();
      cameraOverride = {
        position: new THREE.Vector3(checkpoint.x - 20, 6.2, checkpoint.z + 16),
        lookAt: new THREE.Vector3(checkpoint.x, 2.05, checkpoint.z - 0.1),
      };
      updateCamera(0.5);
      return {
        raceActive: race.active,
        raceElapsed: race.elapsed,
        missionMarkerDetails: stats.missionMarkerDetails,
        raceCourseDetails: stats.raceCourseDetails,
        missionMarkerPropsVisible: [race.prop, delivery.prop, storyMission.prop].filter((prop) => prop?.visible).length,
        target: checkpoint,
      };
    },
    startRace,
    startDelivery,
    startStoryMission,
    setMode,
  };
}

function queueBrowserSmokeIfRequested() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("smoke") !== "1") return;

  setTimeout(() => {
    try {
      const before = window.__OPEN_CITY_TEST__.getState();
      if (before.sceneObjects < 100) throw new Error("scene object count too low");
      if (before.blockers < 30) throw new Error("static collision blocker count too low");
      if (before.pedestrians < 30) throw new Error("pedestrian count too low");
      if (before.sidewalkPedestrians < 20) throw new Error("sidewalk pedestrian count too low");
      if (before.traffic < 12) throw new Error("traffic count too low");
      if (before.trafficVariantDetails < 25) throw new Error("traffic variant detail count too low");
      if (before.trafficTaxiDetails < 40) throw new Error("taxi traffic detail count too low");
      if (before.pickupCount < 8) throw new Error("pickup count too low");
      if (before.trafficSignals < 40) throw new Error("traffic signal count too low");
      if (before.parkedVehicles < 12) throw new Error("parked vehicle count too low");
      if (before.storefronts < 10) throw new Error("storefront count too low");
      if (before.signageDetails < 120) throw new Error("storefront signage detail count too low");
      if (before.storeCheckoutDetails < 100) throw new Error("store checkout detail count too low");
      if (before.roadDetails < 100) throw new Error("road detail count too low");
      if (before.laneMarkingDetails < 80) throw new Error("lane arrow marking count too low");
      if (before.intersectionDetails < 250) throw new Error("intersection detail count too low");
      if (before.crossingSignalDetails < 120) throw new Error("crossing signal detail count too low");
      if (before.roofDetails < 40) throw new Error("roof detail count too low");
      if (before.urbanProps < 50) throw new Error("urban prop count too low");
      if (before.constructionDetails < 20) throw new Error("construction detail count too low");
      if (before.weaponModels < 1) throw new Error("weapon model missing");
      if (before.weaponAmmo < 1 || before.weaponMaxAmmo < before.weaponAmmo) throw new Error("weapon ammunition state invalid");
      if (before.missionMarkerDetails < 15) throw new Error("mission marker detail count too low");
      if (before.raceCourseDetails < 15) throw new Error("race course detail count too low");
      if (before.vehicleDetails < 400) throw new Error("vehicle detail count too low");
      if (before.exhaustDetails < 60) throw new Error("vehicle exhaust detail count too low");
      if (before.aircraftDetails < 25) throw new Error("aircraft detail count too low");
      if (before.airportDetails < 35) throw new Error("airport detail count too low");
      if (before.pedestrianDetails < 250) throw new Error("pedestrian detail count too low");
      if (before.pedestrianAccessoryDetails < 90) throw new Error("pedestrian accessory detail count too low");
      if (before.crosswalkBehaviorDetails < 30) throw new Error("crosswalk behavior detail count too low");
      if (before.waterfrontDetails < 50) throw new Error("waterfront detail count too low");
      if (before.shorelineFoamDetails < 35) throw new Error("shoreline foam detail count too low");
      if (before.facadeDetails < 250) throw new Error("facade detail count too low");
      if (before.facadeFixtureDetails < 150) throw new Error("facade fixture detail count too low");
      if (before.lightPools < 80) throw new Error("streetlight pool count too low");
      if (before.nightSkyDetails < 80) throw new Error("night sky detail count too low");
      if (before.puddles < 40) throw new Error("puddle count too low");
      if (before.rainSplashDetails < 45) throw new Error("rain splash detail count too low");
      if (before.serviceStationDetails < 18) throw new Error("service station detail count too low");
      if (before.streetSignDetails < 250) throw new Error("street sign detail count too low");
      if (before.regulatorySignDetails < 160) throw new Error("regulatory sign detail count too low");
      if (before.parkingMeterDetails < 200) throw new Error("parking meter detail count too low");
      if (before.parkingMeterStatusDetails < 250) throw new Error("parking meter status detail count too low");
      if (before.parkingTicketDetails < 100) throw new Error("parking ticket detail count too low");
      if (before.terrainDetails < 220) throw new Error("terrain detail count too low");
      if (before.mountainDetails < 40) throw new Error("mountain detail count too low");
      if (before.headlightDetails < 80) throw new Error("headlight detail count too low");
      window.__OPEN_CITY_TEST__.triggerIncident();
      startRace();
      startDelivery();
      setMode("foot");
      const footState = window.__OPEN_CITY_TEST__.getState();
      if (!footState.footVisible || footState.vehicle !== "On Foot") throw new Error("foot mode did not activate");
      setMode("heli");
      setMode("plane");
      setMode("car");
      const after = window.__OPEN_CITY_TEST__.getState();
      if (after.wanted < 1) throw new Error("wanted level did not increase");
      if (!after.raceActive) throw new Error("race did not activate");
      if (!after.deliveryActive) throw new Error("delivery did not activate");
      if (!after.routeVisible) throw new Error("route guide did not activate");
      if (after.routeChevronsVisible < 4) throw new Error("route chevrons did not activate");
      if (after.wantedOverlayOpacity <= 0) throw new Error("wanted overlay did not activate");
      if (after.playerBrakeLights < 2 || after.playerTurnSignals < 2) throw new Error("vehicle light feedback missing");
      if (after.vehicleDamageMarks < 6) throw new Error("vehicle damage marks missing");
      if (after.policeLiveryDetails < 20) throw new Error("police livery detail count too low");
      if (!after.clock || after.sunIntensity <= 0) throw new Error("time of day state invalid");
      if (after.health <= 0 || after.nitro < 0 || after.fuel < 0) throw new Error("vehicle meters invalid");
      document.documentElement.dataset.smoke = "pass";
      systemEl.textContent = "Browser smoke test passed";
    } catch (error) {
      document.documentElement.dataset.smoke = "fail";
      systemEl.textContent = `Browser smoke test failed: ${error.message}`;
      console.error(error);
    }
  }, 650);
}

function distancePointToSegment(point, a, b) {
  const ab = b.clone().sub(a);
  const t = clamp(point.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1);
  const closest = a.clone().addScaledVector(ab, t);
  return point.distanceTo(closest);
}

function range(min, max) {
  return min + (max - min) * rng();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function lerpAngle(a, b, t) {
  const delta = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + delta * t;
}

function mulberry32(seed) {
  return function next() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
