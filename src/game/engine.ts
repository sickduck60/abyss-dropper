import * as THREE from 'three';
import { soundEngine } from '../audio/soundEngine';
import { CameraMode, CharacterId, saveManager, SPIRIT_SKINS } from '../state/saveData';
import {
  HANDCRAFTED_LEVELS,
  LevelDefinition,
  ObstacleBlueprint,
  PearTier,
  SHAFT_RADIUS,
  WaterPoolSpec,
} from './levels';
import {
  getParticleGlowTexture,
  getStarSparkleTexture,
  getWallTexture,
  getWaterCausticTexture,
} from './textures';
import { BIOME_ORDER, BIOME_THEMES, BiomeId, BiomeTheme, PALETTE } from './themes';

export type GameMode = 'menu' | 'level' | 'endless';
export type RunPhase = 'idle' | 'playing' | 'splashing' | 'crashed' | 'cleared';

export interface HazardWarning {
  active: boolean;
  xNorm: number; // -1 (left) to +1 (right)
  urgency: number; // 0..1
}

export interface HudSnapshot {
  mode: GameMode;
  phase: RunPhase;
  levelId: number;
  title: string;
  biomeName: string;
  accentHex: string;
  depthMeters: number;
  totalDepth: number;
  remainingMeters: number;
  speedMps: number;
  score: number;
  pearls: number;
  shields: number;
  maxShields: number;
  brakeEnergy: number; // 0..1
  isBraking: boolean;
  combo: number;
  cameraMode: CameraMode;
  warning: HazardWarning;
}

export interface LevelClearResult {
  levelId: number;
  title: string;
  depthReached: number;
  score: number;
  pearls: number;
  stars: number;
  timeSeconds: number;
  noHit: boolean;
  nearMisses: number;
}

export interface GameOverResult {
  mode: GameMode;
  levelId: number;
  title: string;
  depthReached: number;
  totalDepth: number;
  score: number;
  pearls: number;
  nearMisses: number;
  canRevive: boolean;
  reason: string;
}

interface ActiveObstacle {
  id: number;
  blueprint: ObstacleBlueprint;
  group: THREE.Group;
  passed: boolean;
  nearMissChecked: boolean;
  isCheckpoint?: boolean;
  // Precomputed current transform state
  currAngle: number;
  currX: number;
  currZ: number;
  currOffset: number;
}

interface ActivePearl {
  mesh: THREE.Group;
  body: THREE.Mesh;
  leaf: THREE.Mesh;
  ring?: THREE.Mesh;
  tier: PearTier;
  value: number;
  baseScale: number;
  phase: number;
  baseX: number;
  baseZ: number;
  y: number;
  collected: boolean;
}

interface ParticleItem {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  startScale: number;
}

const PLAYER_RADIUS_XZ = 0.72;
const PLAYER_RADIUS_Y = 0.75;
const MAX_PLAYER_R = SHAFT_RADIUS - 1.25;
const SHAFT_SEGMENT_HEIGHT = 90;
const SHAFT_SEGMENT_COUNT = 5; // 450 units tall rolling tunnel

export class AbyssEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private ambientLight: THREE.AmbientLight;
  private dirLight: THREE.DirectionalLight;
  private diverLight: THREE.PointLight;

  // World groups
  private shaftSegments: THREE.Mesh[] = [];
  private shaftRingDecor: THREE.Mesh[] = [];
  private obstacleGroup = new THREE.Group();
  private pearlGroup = new THREE.Group();
  private poolGroup = new THREE.Group();
  private particleGroup = new THREE.Group();
  private speedLinesGroup = new THREE.Group();

  // Character models & shared skin materials
  private diverGroup = new THREE.Group();
  private charGroups!: Record<CharacterId, THREE.Group>;
  private cloakMat!: THREE.MeshStandardMaterial;
  private wispTranslucentMat!: THREE.MeshStandardMaterial;
  private cloakTrimMat!: THREE.MeshBasicMaterial;
  private eyeMat!: THREE.MeshBasicMaterial;
  private activeSkinBaseCore: number = PALETTE.emberAmber;
  private cloakMesh!: THREE.Mesh;
  private cloakHem!: THREE.Mesh;
  private cloakTailLeft!: THREE.Mesh;
  private cloakTailRight!: THREE.Mesh;
  private leftEyeGroup = new THREE.Group();
  private rightEyeGroup = new THREE.Group();
  private footLeft!: THREE.Mesh;
  private footRight!: THREE.Mesh;
  private lumiLantern!: THREE.Mesh;
  private lumiTail!: THREE.Mesh;
  private cosmiHalo!: THREE.Mesh;
  private cosmiTail!: THREE.Mesh;
  private sparkWingL!: THREE.Mesh;
  private sparkWingR!: THREE.Mesh;
  private sparkHalo!: THREE.Mesh;
  private jellyTentacles: THREE.Mesh[] = [];
  private sporeCap!: THREE.Group;
  private blinkTimer = 2.6;
  private coreGroup = new THREE.Group();
  private coreCrystal!: THREE.Mesh;
  private coreMat!: THREE.MeshStandardMaterial;
  private coreHalo!: THREE.Mesh;
  private coreGlowSprite!: THREE.Sprite;
  private emberSparkTimer = 0;
  private ambientDepthTimer = 0;
  private menuPointerX = 0;
  private menuPointerY = 0;
  private menuShowcaseTarget = 0;
  private menuShowcaseElevated = 0;
  private shieldBubble!: THREE.Mesh;
  private reticleMesh!: THREE.Mesh;
  private reticleMat!: THREE.MeshBasicMaterial;

  // Water pool meshes for animation
  private waterMeshes: { mesh: THREE.Mesh; spec: { x: number; z: number; r: number } }[] = [];

  // Runtime state
  private mode: GameMode = 'menu';
  private phase: RunPhase = 'idle';
  private activeLevel: LevelDefinition | null = null;
  private currentBiome: BiomeId = 'cenote';
  private cameraMode: CameraMode = 'pod';

  private playerX = 0;
  private playerY = 120;
  private playerZ = 0;
  private velX = 0;
  private velZ = 0;
  private fallSpeed = 30;
  private runTime = 0;
  private elapsedTotal = 0;

  private score = 0;
  private pearls = 0;
  private pearChainCount = 0;
  private pearChainTimer = 0;
  private shields = 0;
  private maxShields = 0;
  private invulnTimer = 0;
  private brakeEnergy = 1;
  private combo = 1;
  private comboTimer = 0;
  private nearMisses = 0;
  private hitsTaken = 0;
  private reviveUsed = false;

  // Splash, hitstop & directional screen shake
  private splashTimer = 0;
  private hitstopTimer = 0;
  private crashDelayTimer = 0;
  private pendingGameOver: GameOverResult | null = null;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private shakeDirX = 0;
  private shakeDirZ = 1;

  // Endless mode state
  private nextEndlessY = -55;
  private nextCheckpointDepth = 350;
  private nextObstacleId = 1;
  private activeObstacles: ActiveObstacle[] = [];
  private activePearls: ActivePearl[] = [];
  private particles: ParticleItem[] = [];
  private speedLines: THREE.Mesh[] = [];

  // Input state
  private keys = new Set<string>();
  private joyInputX = 0;
  private joyInputZ = 0;
  private touchBraking = false;
  private paused = false;
  private animFrameId = 0;
  private lastTime = 0;
  private firstFrameDone = false;

  // Shared materials / geometries
  private wallMat!: THREE.MeshStandardMaterial;
  private ringDecorMat!: THREE.MeshBasicMaterial;
  private obstacleMat!: THREE.MeshStandardMaterial;
  private hazardMat!: THREE.MeshStandardMaterial;
  private safeRingMat!: THREE.MeshBasicMaterial;
  private pearBodyGeo!: THREE.LatheGeometry;
  private pearStemGeo = new THREE.CylinderGeometry(0.04, 0.06, 0.24, 6);
  private pearLeafGeo = new THREE.OctahedronGeometry(0.18, 0);
  private pearStemMat = new THREE.MeshBasicMaterial({ color: PALETTE.cloakCharcoal });
  private pearMatStandard = new THREE.MeshStandardMaterial({
    color: PALETTE.warmGold,
    emissive: PALETTE.emberAmber,
    emissiveIntensity: 0.78,
    roughness: 0.18,
    metalness: 0.3,
    transparent: true,
    opacity: 0.92,
  });
  private pearMatEmber = new THREE.MeshStandardMaterial({
    color: PALETTE.emberAmber,
    emissive: PALETTE.emberAmber,
    emissiveIntensity: 1.15,
    roughness: 0.15,
    metalness: 0.35,
    transparent: true,
    opacity: 0.95,
  });
  private pearMatCrystal = new THREE.MeshStandardMaterial({
    color: PALETTE.spectralCyan,
    emissive: PALETTE.spectralCyan,
    emissiveIntensity: 1.25,
    roughness: 0.1,
    metalness: 0.5,
    transparent: true,
    opacity: 0.95,
  });
  private pearLeafFlameMat = new THREE.MeshBasicMaterial({ color: PALETTE.flameWhiteGold });
  private pearRingEmberMat = new THREE.MeshBasicMaterial({
    color: PALETTE.warmGold,
    transparent: true,
    opacity: 0.8,
  });
  private pearRingCrystalMat = new THREE.MeshBasicMaterial({
    color: PALETTE.flameWhiteGold,
    transparent: true,
    opacity: 0.9,
  });

  // Callbacks
  public onHudUpdate?: (hud: HudSnapshot) => void;
  public onScorePop?: () => void;
  public onPearPop?: () => void;
  public onNearMissCallout?: (label: string, color: string) => void;
  public onLevelClear?: (res: LevelClearResult) => void;
  public onGameOver?: (res: GameOverResult) => void;
  public onToast?: (text: string, color?: string, momentum?: boolean) => void;
  public onFirstFrame?: () => void;

  constructor(container: HTMLElement) {
    this.container = container;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      72,
      Math.max(0.4, container.clientWidth / Math.max(1, container.clientHeight)),
      0.2,
      360
    );

    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    this.scene.add(this.ambientLight);

    this.dirLight = new THREE.DirectionalLight(0xffffff, 1.3);
    this.dirLight.position.set(12, 40, 14);
    this.scene.add(this.dirLight);

    this.diverLight = new THREE.PointLight(0x38bdf8, 2.2, 42);
    this.scene.add(this.diverLight);

    this.scene.add(this.obstacleGroup);
    this.scene.add(this.pearlGroup);
    this.scene.add(this.poolGroup);
    this.scene.add(this.particleGroup);
    this.scene.add(this.speedLinesGroup);

    this.initMaterials();
    this.buildShaftSegments();
    this.buildDiverPod();
    this.buildSpeedLines();
    this.applyBiomeTheme('cenote');

    this.bindEvents();
    this.handleResize();

    this.lastTime = performance.now();
    this.animFrameId = requestAnimationFrame((t) => {
      this.lastTime = t;
      this.loop(t);
    });
  }

  private initMaterials(): void {
    this.wallMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.08,
      side: THREE.BackSide,
    });
    this.ringDecorMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.68,
    });
    this.obstacleMat = new THREE.MeshStandardMaterial({
      color: PALETTE.obstacleBody,
      emissive: 0x0d1117,
      emissiveIntensity: 0.55,
      roughness: 0.45,
      metalness: 0.25,
    });
    this.hazardMat = new THREE.MeshStandardMaterial({
      color: PALETTE.emberCrimson,
      emissive: PALETTE.emberCrimson,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.35,
    });
    this.safeRingMat = new THREE.MeshBasicMaterial({
      color: PALETTE.warmGold,
    });

    // Plump Spirit-Wisp Pear silhouette (Lathe profile)
    const pearProfile = [
      new THREE.Vector2(0.0, -0.42),
      new THREE.Vector2(0.28, -0.38),
      new THREE.Vector2(0.42, -0.18),
      new THREE.Vector2(0.38, 0.04),
      new THREE.Vector2(0.24, 0.24),
      new THREE.Vector2(0.15, 0.4),
      new THREE.Vector2(0.0, 0.46),
    ];
    this.pearBodyGeo = new THREE.LatheGeometry(pearProfile, 14);
  }

  private buildShaftSegments(): void {
    const cylGeo = new THREE.CylinderGeometry(
      SHAFT_RADIUS,
      SHAFT_RADIUS,
      SHAFT_SEGMENT_HEIGHT,
      24,
      1,
      true
    );
    const ringGeo = new THREE.TorusGeometry(SHAFT_RADIUS - 0.15, 0.18, 6, 32);

    for (let i = 0; i < SHAFT_SEGMENT_COUNT; i++) {
      const seg = new THREE.Mesh(cylGeo, this.wallMat);
      seg.position.y = -i * SHAFT_SEGMENT_HEIGHT;
      this.scene.add(seg);
      this.shaftSegments.push(seg);

      const ring = new THREE.Mesh(ringGeo, this.ringDecorMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -i * SHAFT_SEGMENT_HEIGHT;
      this.scene.add(ring);
      this.shaftRingDecor.push(ring);
    }
  }

  private buildDiverPod(): void {
    this.cloakMat = new THREE.MeshStandardMaterial({
      color: PALETTE.cloakCharcoal,
      emissive: 0x281c11,
      emissiveIntensity: 0.45,
      roughness: 0.78,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });
    this.wispTranslucentMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0e7490,
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.15,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    });
    this.cloakTrimMat = new THREE.MeshBasicMaterial({
      color: PALETTE.emberAmber,
      transparent: true,
      opacity: 0.9,
    });
    this.eyeMat = new THREE.MeshBasicMaterial({ color: PALETTE.spectralCyan });

    const catchGeo = new THREE.SphereGeometry(0.032, 6, 6);
    const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const cheekGeo = new THREE.SphereGeometry(0.065, 8, 8);
    const cheekMat = new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0.72,
    });
    const eyeGeo = new THREE.SphereGeometry(0.095, 10, 10);

    const makeWispFace = (parent: THREE.Group, yOff: number, zOff: number): void => {
      const eL = new THREE.Mesh(eyeGeo, this.eyeMat);
      eL.scale.set(0.95, 1.32, 0.68);
      eL.position.set(-0.18, yOff, zOff);
      const cL = new THREE.Mesh(catchGeo, catchMat);
      cL.position.set(-0.155, yOff + 0.04, zOff - 0.055);

      const eR = new THREE.Mesh(eyeGeo, this.eyeMat);
      eR.scale.set(0.95, 1.32, 0.68);
      eR.position.set(0.18, yOff, zOff);
      const cR = new THREE.Mesh(catchGeo, catchMat);
      cR.position.set(0.205, yOff + 0.04, zOff - 0.055);

      const chL = new THREE.Mesh(cheekGeo, cheekMat);
      chL.scale.set(1.2, 0.72, 0.5);
      chL.position.set(-0.27, yOff - 0.13, zOff + 0.04);
      const chR = new THREE.Mesh(cheekGeo, cheekMat);
      chR.scale.set(1.2, 0.72, 0.5);
      chR.position.set(0.27, yOff - 0.13, zOff + 0.04);

      parent.add(eL, cL, eR, cR, chL, chR);
    };

    const hoodChar = new THREE.Group();
    const lumiChar = new THREE.Group();
    const cosmiChar = new THREE.Group();
    const sparkChar = new THREE.Group();
    const jellyChar = new THREE.Group();
    const sporeChar = new THREE.Group();

    this.charGroups = {
      hood: hoodChar,
      lumi: lumiChar,
      cosmi: cosmiChar,
      spark: sparkChar,
      jelly: jellyChar,
      spore: sporeChar,
    };

    // === 1. EMBER HOOD (Chibi Hooded Spirit) ===
    const cloakGeo = new THREE.CylinderGeometry(0.34, 0.72, 1.04, 18, 4, true);
    this.cloakMesh = new THREE.Mesh(cloakGeo, this.cloakMat);
    this.cloakMesh.position.set(0, -0.22, 0.1);
    hoodChar.add(this.cloakMesh);

    const hemGeo = new THREE.TorusGeometry(0.71, 0.045, 8, 30);
    this.cloakHem = new THREE.Mesh(hemGeo, this.cloakTrimMat);
    this.cloakHem.rotation.x = Math.PI / 2;
    this.cloakHem.position.set(0, -0.73, 0.1);
    hoodChar.add(this.cloakHem);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.085, 10, 22),
      this.cloakMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.24, 0.0);
    hoodChar.add(collar);

    const hoodGroup = new THREE.Group();
    hoodGroup.position.set(0, 0.58, 0.0);

    const hoodDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.49, 18, 14),
      this.cloakMat
    );
    hoodDome.scale.set(1.08, 0.96, 1.04);
    hoodGroup.add(hoodDome);

    const earGeo = new THREE.SphereGeometry(0.145, 10, 10);
    const earL = new THREE.Mesh(earGeo, this.cloakMat);
    earL.scale.set(0.9, 1.25, 0.8);
    earL.position.set(-0.34, 0.36, 0.06);
    earL.rotation.z = 0.42;
    const earR = new THREE.Mesh(earGeo, this.cloakMat);
    earR.scale.set(0.9, 1.25, 0.8);
    earR.position.set(0.34, 0.36, 0.06);
    earR.rotation.z = -0.42;
    hoodGroup.add(earL, earR);

    const hoodTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.54, 12),
      this.cloakMat
    );
    hoodTip.position.set(0, 0.3, 0.3);
    hoodTip.rotation.x = 0.82;
    hoodGroup.add(hoodTip);

    const pomTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 10),
      this.cloakTrimMat
    );
    pomTip.position.set(0, 0.47, 0.5);
    hoodGroup.add(pomTip);

    const faceShadow = new THREE.Mesh(
      new THREE.SphereGeometry(0.37, 14, 12),
      new THREE.MeshBasicMaterial({ color: 0x05070b })
    );
    faceShadow.position.set(0, -0.06, -0.16);
    hoodGroup.add(faceShadow);

    this.leftEyeGroup.position.set(-0.16, -0.06, -0.48);
    const leftEyeMesh = new THREE.Mesh(eyeGeo, this.eyeMat);
    leftEyeMesh.scale.set(0.95, 1.32, 0.68);
    const leftCatch = new THREE.Mesh(catchGeo, catchMat);
    leftCatch.position.set(0.028, 0.045, -0.055);
    this.leftEyeGroup.add(leftEyeMesh, leftCatch);

    this.rightEyeGroup.position.set(0.16, -0.06, -0.48);
    const rightEyeMesh = new THREE.Mesh(eyeGeo, this.eyeMat);
    rightEyeMesh.scale.set(0.95, 1.32, 0.68);
    const rightCatch = new THREE.Mesh(catchGeo, catchMat);
    rightCatch.position.set(0.028, 0.045, -0.055);
    this.rightEyeGroup.add(rightEyeMesh, rightCatch);

    hoodGroup.add(this.leftEyeGroup, this.rightEyeGroup);

    const cheekL = new THREE.Mesh(cheekGeo, cheekMat);
    cheekL.scale.set(1.2, 0.72, 0.5);
    cheekL.position.set(-0.24, -0.18, -0.43);
    const cheekR = new THREE.Mesh(cheekGeo, cheekMat);
    cheekR.scale.set(1.2, 0.72, 0.5);
    cheekR.position.set(0.24, -0.18, -0.43);
    hoodGroup.add(cheekL, cheekR);

    hoodChar.add(hoodGroup);

    const armGeo = new THREE.CapsuleGeometry(0.095, 0.24, 6, 10);
    const armL = new THREE.Mesh(armGeo, this.cloakMat);
    armL.position.set(-0.36, -0.34, -0.58);
    armL.rotation.set(1.22, 0, -0.38);
    const armR = new THREE.Mesh(armGeo, this.cloakMat);
    armR.position.set(0.36, -0.34, -0.58);
    armR.rotation.set(1.22, 0, 0.38);
    hoodChar.add(armL, armR);

    const footGeo = new THREE.SphereGeometry(0.115, 10, 8);
    const footMat = new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      roughness: 0.85,
    });
    this.footLeft = new THREE.Mesh(footGeo, footMat);
    this.footLeft.scale.set(0.95, 0.8, 1.3);
    this.footLeft.position.set(-0.2, -0.78, 0.04);
    this.footRight = new THREE.Mesh(footGeo, footMat);
    this.footRight.scale.set(0.95, 0.8, 1.3);
    this.footRight.position.set(0.2, -0.78, 0.04);
    hoodChar.add(this.footLeft, this.footRight);

    const tailGeo = new THREE.CapsuleGeometry(0.085, 0.72, 4, 8);
    tailGeo.translate(0, 0.4, 0);
    this.cloakTailLeft = new THREE.Mesh(tailGeo, this.cloakMat);
    this.cloakTailLeft.position.set(-0.22, 0.35, 0.34);
    this.cloakTailRight = new THREE.Mesh(tailGeo, this.cloakMat);
    this.cloakTailRight.position.set(0.22, 0.35, 0.34);
    hoodChar.add(this.cloakTailLeft, this.cloakTailRight);

    // === 2. LUMI (01. Bioluminescent Angler Wisp) ===
    const lumiBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 18, 14),
      this.wispTranslucentMat
    );
    lumiBody.scale.set(1.02, 1.08, 1.02);
    lumiChar.add(lumiBody);
    makeWispFace(lumiChar, 0.02, -0.53);

    const stalk = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.04, 6, 16, Math.PI * 0.92),
      this.wispTranslucentMat
    );
    stalk.rotation.y = Math.PI / 2;
    stalk.position.set(0, 0.56, -0.22);
    lumiChar.add(stalk);

    this.lumiLantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 10),
      this.cloakTrimMat
    );
    this.lumiLantern.position.set(0, 0.56, -0.62);
    lumiChar.add(this.lumiLantern);

    this.lumiTail = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 0.95, 10),
      this.wispTranslucentMat
    );
    this.lumiTail.position.set(0, 0.42, 0.48);
    this.lumiTail.rotation.x = 0.72;
    lumiChar.add(this.lumiTail);

    // === 3. COSMI (02. Celestial Star Wisp) ===
    const cosmiBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 18, 14),
      this.cloakMat
    );
    cosmiChar.add(cosmiBody);
    makeWispFace(cosmiChar, 0.02, -0.53);

    this.cosmiHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.055, 8, 28),
      this.cloakTrimMat
    );
    this.cosmiHalo.rotation.x = Math.PI / 2;
    this.cosmiHalo.position.set(0, 0.74, 0);
    cosmiChar.add(this.cosmiHalo);

    this.cosmiTail = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 1.0, 10),
      this.cloakMat
    );
    this.cosmiTail.position.set(0, 0.36, 0.52);
    this.cosmiTail.rotation.x = 0.78;
    cosmiChar.add(this.cosmiTail);

    // === 4. SPARK (05. Winged Amber Core Wisp) ===
    const sparkOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 18, 14),
      this.wispTranslucentMat
    );
    sparkChar.add(sparkOrb);
    makeWispFace(sparkChar, 0.02, -0.44);

    const sparkRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.048, 8, 26),
      this.cloakTrimMat
    );
    sparkChar.add(sparkRing);

    const wingGeo = new THREE.ConeGeometry(0.26, 0.72, 6);
    wingGeo.translate(0, 0.36, 0);
    this.sparkWingL = new THREE.Mesh(wingGeo, this.cloakTrimMat);
    this.sparkWingL.position.set(-0.46, 0.06, 0.08);
    this.sparkWingL.rotation.set(0.2, 0, 0.92);
    this.sparkWingR = new THREE.Mesh(wingGeo, this.cloakTrimMat);
    this.sparkWingR.position.set(0.46, 0.06, 0.08);
    this.sparkWingR.rotation.set(0.2, 0, -0.92);
    sparkChar.add(this.sparkWingL, this.sparkWingR);

    this.sparkHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.04, 8, 24),
      this.cloakTrimMat
    );
    this.sparkHalo.rotation.x = Math.PI / 2;
    this.sparkHalo.position.set(0, 0.72, 0);
    sparkChar.add(this.sparkHalo);

    // === 5. JELLY (06. Abyssal Jelly Wisp) ===
    const jellyDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      this.wispTranslucentMat
    );
    jellyDome.position.y = -0.05;
    jellyChar.add(jellyDome);

    const jellyRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.63, 0.05, 8, 28),
      this.cloakTrimMat
    );
    jellyRim.rotation.x = Math.PI / 2;
    jellyRim.position.y = -0.15;
    jellyChar.add(jellyRim);

    makeWispFace(jellyChar, 0.16, -0.58);

    this.jellyTentacles = [];
    const tentGeo = new THREE.CapsuleGeometry(0.055, 0.65, 4, 8);
    tentGeo.translate(0, -0.35, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const t = new THREE.Mesh(tentGeo, this.wispTranslucentMat);
      t.position.set(Math.cos(a) * 0.34, -0.18, Math.sin(a) * 0.34);
      jellyChar.add(t);
      this.jellyTentacles.push(t);
    }

    // === 6. SPORE (09. Deep Shroom Wisp) ===
    this.sporeCap = new THREE.Group();
    this.sporeCap.position.y = 0.2;
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.78, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      this.wispTranslucentMat
    );
    this.sporeCap.add(capDome);

    const spotGeo = new THREE.SphereGeometry(0.11, 8, 8);
    const spotPositions: [number, number, number][] = [
      [0, 0.74, 0],
      [-0.42, 0.52, -0.24],
      [0.44, 0.48, -0.2],
      [-0.3, 0.5, 0.36],
      [0.32, 0.52, 0.34],
    ];
    for (const [sx, sy, sz] of spotPositions) {
      const sp = new THREE.Mesh(spotGeo, this.cloakTrimMat);
      sp.scale.set(1.2, 0.55, 1.2);
      sp.position.set(sx, sy, sz);
      this.sporeCap.add(sp);
    }
    sporeChar.add(this.sporeCap);

    const sporeStemBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.4, 0.68, 14),
      this.cloakMat
    );
    sporeStemBody.position.y = -0.12;
    sporeChar.add(sporeStemBody);
    makeWispFace(sporeChar, -0.04, -0.35);

    this.diverGroup.add(hoodChar, lumiChar, cosmiChar, sparkChar, jellyChar, sporeChar);

    // Fragile glowing ember-orb core held cleanly in front of Ember Hood's cloak
    this.coreGroup.position.set(0, -0.44, -0.96);

    this.coreMat = new THREE.MeshStandardMaterial({
      color: PALETTE.emberAmber,
      emissive: PALETTE.emberAmber,
      emissiveIntensity: 1.5,
      roughness: 0.12,
      metalness: 0.3,
    });
    this.coreCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.25, 1),
      this.coreMat
    );
    this.coreGroup.add(this.coreCrystal);

    const innerCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 10),
      new THREE.MeshBasicMaterial({ color: PALETTE.flameWhiteGold })
    );
    this.coreGroup.add(innerCore);

    this.coreHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.024, 6, 24),
      new THREE.MeshBasicMaterial({
        color: PALETTE.warmGold,
        transparent: true,
        opacity: 0.9,
      })
    );
    this.coreGroup.add(this.coreHalo);

    this.coreGlowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getParticleGlowTexture(),
        color: PALETTE.emberAmber,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    );
    this.coreGlowSprite.scale.setScalar(1.65);
    this.coreGroup.add(this.coreGlowSprite);

    this.diverGroup.add(this.coreGroup);

    // Fragile-core ward bubble (Spectral Cyan when Shield upgrade is active)
    const shieldGeo = new THREE.SphereGeometry(1.36, 18, 14);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: PALETTE.spectralCyan,
      transparent: true,
      opacity: 0.24,
      wireframe: true,
    });
    this.shieldBubble = new THREE.Mesh(shieldGeo, shieldMat);
    this.diverGroup.add(this.shieldBubble);

    this.scene.add(this.diverGroup);

    // Downward projected alignment reticle ring (expands & snaps in focus near targets/pool)
    const retGeo = new THREE.RingGeometry(0.62, 0.84, 28);
    this.reticleMat = new THREE.MeshBasicMaterial({
      color: PALETTE.spectralCyan,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.reticleMesh = new THREE.Mesh(retGeo, this.reticleMat);
    this.reticleMesh.rotation.x = -Math.PI / 2;
    this.scene.add(this.reticleMesh);
  }

  public applyEquippedSkin(): void {
    const save = saveManager.get();
    const charId = save.equippedCharacter;
    const skinId = save.equippedSkinByChar?.[charId] ?? save.equippedSkin;
    const skin =
      SPIRIT_SKINS.find((s) => s.id === skinId && s.characterId === charId) ??
      SPIRIT_SKINS.find((s) => s.characterId === charId) ??
      SPIRIT_SKINS[0];

    for (const [id, grp] of Object.entries(this.charGroups)) {
      grp.visible = id === charId;
    }

    this.cloakMat.color.setHex(skin.cloakHex);
    this.wispTranslucentMat.color.setHex(skin.cloakHex);
    this.wispTranslucentMat.emissive.setHex(skin.cloakHex);
    this.cloakTrimMat.color.setHex(skin.trimHex);
    this.eyeMat.color.setHex(skin.eyeHex);
    this.activeSkinBaseCore = skin.coreHex;
    this.coreGroup.visible = charId === 'hood';
  }

  public setMenuPointer(nx: number, ny: number): void {
    this.menuPointerX = THREE.MathUtils.clamp(nx, -1, 1);
    this.menuPointerY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  public setMenuShowcaseFocus(elevated: boolean): void {
    this.menuShowcaseTarget = elevated ? 1 : 0;
  }

  private buildSpeedLines(): void {
    const lineGeo = new THREE.CylinderGeometry(0.035, 0.035, 7.5, 4);
    const lineMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
    });

    for (let i = 0; i < 28; i++) {
      const m = new THREE.Mesh(lineGeo, lineMat);
      const angle = (i / 28) * Math.PI * 2;
      const rad = 6.5 + (i % 4) * 1.45;
      m.position.set(
        Math.cos(angle) * rad,
        (Math.random() - 0.5) * 70,
        Math.sin(angle) * rad
      );
      this.speedLinesGroup.add(m);
      this.speedLines.push(m);
    }
  }

  public applyBiomeTheme(biomeId: BiomeId): void {
    this.currentBiome = biomeId;
    const theme: BiomeTheme = BIOME_THEMES[biomeId];

    this.scene.background = new THREE.Color(theme.skyColor);
    this.scene.fog = new THREE.FogExp2(theme.fogColor, 0.0068);

    this.wallMat.map = getWallTexture(biomeId);
    this.wallMat.emissive.setHex(theme.wallEmissive);
    this.wallMat.needsUpdate = true;

    this.ringDecorMat.color.setHex(theme.wallAccentColor);
    this.obstacleMat.color.setHex(theme.obstacleColor);
    this.obstacleMat.emissive.setHex(theme.obstacleEmissive);
    this.hazardMat.color.setHex(theme.hazardColor);
    this.hazardMat.emissive.setHex(theme.hazardColor);
    this.safeRingMat.color.setHex(theme.safeRingColor);

    this.dirLight.color.setHex(theme.lightColor);
    this.diverLight.color.setHex(PALETTE.emberAmber);
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.diverGroup.visible = this.mode !== 'menu' && mode === 'pod';
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public setJoystickInput(x: number, z: number): void {
    this.joyInputX = Math.max(-1, Math.min(1, x));
    this.joyInputZ = Math.max(-1, Math.min(1, z));
  }

  public setTouchBraking(braking: boolean): void {
    this.touchBraking = braking;
  }

  public returnToMenuShowcase(): void {
    this.clearWorldObjects();
    this.pendingGameOver = null;
    this.hitstopTimer = 0;
    this.mode = 'menu';
    this.phase = 'idle';
    this.activeLevel = null;
    this.playerX = 0;
    this.playerY = 0;
    this.playerZ = 0;
    this.diverGroup.visible = true;
    this.diverGroup.rotation.set(0, Math.PI, 0);
    this.reticleMesh.visible = false;
    this.applyBiomeTheme('biolume');
    this.applyEquippedSkin();

    // Populate passive falling Spirit-Wisp Pears inside the abyss corridor
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + i * 0.4;
      const rad = 2.6 + (i % 4) * 1.8;
      this.spawnPearlLine({
        y: -i * 6 - 4,
        x: Math.cos(a) * rad,
        z: Math.sin(a) * rad - 4,
        count: 1,
        tier: i % 7 === 0 ? 'crystal' : i % 3 === 0 ? 'ember' : 'standard',
      });
    }
  }

  public startLevel(levelId: number): void {
    const level = HANDCRAFTED_LEVELS.find((l) => l.id === levelId) ?? HANDCRAFTED_LEVELS[0];
    this.clearWorldObjects();
    this.pendingGameOver = null;
    this.hitstopTimer = 0;

    this.mode = 'level';
    this.phase = 'playing';
    this.activeLevel = level;
    this.applyBiomeTheme(level.biome);
    this.applyEquippedSkin();

    const save = saveManager.get();
    this.cameraMode = save.cameraMode;
    this.maxShields = save.upgrades.shield;
    this.shields = this.maxShields;
    this.brakeEnergy = 1;
    this.invulnTimer = 1.2;
    this.reviveUsed = false;

    this.playerX = 0;
    this.playerZ = 0;
    this.playerY = level.depth;
    this.velX = 0;
    this.velZ = 0;
    this.fallSpeed = level.baseSpeed;
    this.runTime = 0;
    this.score = 0;
    this.pearls = 0;
    this.pearChainCount = 0;
    this.pearChainTimer = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.nearMisses = 0;
    this.hitsTaken = 0;

    for (const bp of level.obstacles) {
      this.spawnObstacle(bp);
    }
    for (const pl of level.pearls) {
      this.spawnPearlLine(pl);
    }
    this.buildWaterLandingPool(level.pool, BIOME_THEMES[level.biome]);

    this.diverGroup.rotation.set(0, 0, 0);
    this.diverGroup.visible = this.cameraMode === 'pod';
    this.reticleMesh.visible = true;
    this.emitHud();
  }

  public startEndless(): void {
    this.clearWorldObjects();
    this.pendingGameOver = null;
    this.hitstopTimer = 0;

    this.mode = 'endless';
    this.phase = 'playing';
    this.activeLevel = null;
    this.applyBiomeTheme('cenote');
    this.applyEquippedSkin();

    const save = saveManager.get();
    this.cameraMode = save.cameraMode;
    this.maxShields = save.upgrades.shield;
    this.shields = this.maxShields;
    this.brakeEnergy = 1;
    this.invulnTimer = 1.2;
    this.reviveUsed = false;

    this.playerX = 0;
    this.playerZ = 0;
    this.playerY = 0;
    this.velX = 0;
    this.velZ = 0;
    this.fallSpeed = 30;
    this.runTime = 0;
    this.score = 0;
    this.pearls = 0;
    this.pearChainCount = 0;
    this.pearChainTimer = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.nearMisses = 0;
    this.hitsTaken = 0;

    this.nextEndlessY = -52;
    this.nextCheckpointDepth = 350;
    this.fillEndlessAhead();

    this.diverGroup.rotation.set(0, 0, 0);
    this.diverGroup.visible = this.cameraMode === 'pod';
    this.reticleMesh.visible = true;
    this.emitHud();
  }

  public reviveRun(): void {
    if (this.phase !== 'crashed' || this.reviveUsed) return;
    this.reviveUsed = true;
    this.phase = 'playing';
    this.invulnTimer = 0.65;
    this.shields = Math.max(1, this.shields);
    this.brakeEnergy = 1;
    this.velX = 0;
    this.velZ = 0;

    // Lift player slightly above the crash point for safe recovery
    if (this.mode === 'level' && this.activeLevel) {
      this.playerY = Math.min(this.activeLevel.depth - 10, this.playerY + 26);
      this.fallSpeed = Math.max(this.activeLevel.baseSpeed, this.fallSpeed * 0.72);
    } else {
      this.playerY += 26;
      this.fallSpeed = Math.max(30, this.fallSpeed * 0.75);
    }
    this.playerX = 0;
    this.playerZ = 0;

    // Mark any obstacles above or right at player as passed so they don't immediately re-hit
    for (const obs of this.activeObstacles) {
      if (obs.blueprint.y >= this.playerY - 12) {
        obs.passed = true;
      }
    }

    this.diverGroup.rotation.set(0, 0, 0);
    this.diverGroup.visible = this.cameraMode === 'pod';
    this.reticleMesh.visible = true;
    this.onToast?.('RESCUE SHIELD ACTIVE!', '#22d3ee');
    this.emitHud();
  }

  private clearWorldObjects(): void {
    for (const obs of this.activeObstacles) {
      this.obstacleGroup.remove(obs.group);
    }
    this.activeObstacles = [];

    for (const p of this.activePearls) {
      this.pearlGroup.remove(p.mesh);
    }
    this.activePearls = [];

    while (this.poolGroup.children.length > 0) {
      this.poolGroup.remove(this.poolGroup.children[0]);
    }
    this.waterMeshes = [];

    for (const pt of this.particles) {
      this.particleGroup.remove(pt.sprite);
    }
    this.particles = [];
  }

  private spawnObstacle(bp: ObstacleBlueprint, isCheckpoint = false): void {
    const group = new THREE.Group();
    group.position.y = bp.y;

    if (bp.kind === 'ring') {
      const thickness = bp.thickness ?? 2.4;
      const shape = new THREE.Shape();
      shape.absarc(0, 0, SHAFT_RADIUS + 0.4, 0, Math.PI * 2, false);

      const hole = new THREE.Path();
      hole.absarc(bp.holeX, bp.holeZ, bp.holeRadius, 0, Math.PI * 2, true);
      shape.holes.push(hole);

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: thickness,
        bevelEnabled: true,
        bevelThickness: 0.18,
        bevelSize: 0.15,
        bevelSegments: 2,
        curveSegments: 28,
      });
      const mesh = new THREE.Mesh(geo, isCheckpoint ? this.hazardMat : this.obstacleMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = thickness / 2;
      group.add(mesh);

      // Luminous inner hole guide ring (Warm Gold #FFD166 for safe passage)
      const ringGeo = new THREE.TorusGeometry(bp.holeRadius, 0.2, 8, 36);
      const ringMat = isCheckpoint
        ? new THREE.MeshBasicMaterial({ color: PALETTE.spectralCyan })
        : this.safeRingMat;
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(bp.holeX, thickness / 2 + 0.12, bp.holeZ);
      group.add(ring);

      if (isCheckpoint) {
        mesh.material = new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x0284c7,
          emissiveIntensity: 0.55,
          transparent: true,
          opacity: 0.5,
        });
      }
    } else if (bp.kind === 'twinHole') {
      const thickness = bp.thickness ?? 2.4;
      const shape = new THREE.Shape();
      shape.absarc(0, 0, SHAFT_RADIUS + 0.4, 0, Math.PI * 2, false);

      const h1 = new THREE.Path();
      h1.absarc(bp.hole1.x, bp.hole1.z, bp.hole1.r, 0, Math.PI * 2, true);
      shape.holes.push(h1);

      const h2 = new THREE.Path();
      h2.absarc(bp.hole2.x, bp.hole2.z, bp.hole2.r, 0, Math.PI * 2, true);
      shape.holes.push(h2);

      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: thickness,
        bevelEnabled: true,
        bevelThickness: 0.16,
        bevelSize: 0.14,
        bevelSegments: 2,
        curveSegments: 24,
      });
      const mesh = new THREE.Mesh(geo, this.obstacleMat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = thickness / 2;
      group.add(mesh);

      // Risk/Reward Markers: Gold (#FFD166) for risky narrower hole, Silver/Cyan (#CBD5E1) for wide safe hole
      const h1Risk = bp.hole1.r < bp.hole2.r;
      const h2Risk = bp.hole2.r < bp.hole1.r;
      const silverSafeMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });

      for (const item of [
        { h: bp.hole1, risk: h1Risk },
        { h: bp.hole2, risk: h2Risk },
      ]) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(item.h.r, 0.2, 8, 28),
          item.risk ? this.safeRingMat : silverSafeMat
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(item.h.x, thickness / 2 + 0.12, item.h.z);
        group.add(ring);
      }
    } else if (bp.kind === 'beam') {
      const thickness = bp.thickness ?? 2.0;
      const len = SHAFT_RADIUS * 2.05;
      const barGeo = new THREE.BoxGeometry(len, thickness, bp.width);
      const bar1 = new THREE.Mesh(barGeo, this.obstacleMat);
      group.add(bar1);

      const trimGeo = new THREE.BoxGeometry(len, 0.24, bp.width + 0.18);
      const trim1 = new THREE.Mesh(trimGeo, this.hazardMat);
      trim1.position.y = thickness / 2 + 0.05;
      group.add(trim1);

      if (bp.cross) {
        const bar2 = new THREE.Mesh(barGeo, this.obstacleMat);
        bar2.rotation.y = Math.PI / 2;
        group.add(bar2);

        const trim2 = new THREE.Mesh(trimGeo, this.hazardMat);
        trim2.rotation.y = Math.PI / 2;
        trim2.position.y = thickness / 2 + 0.05;
        group.add(trim2);
      }
      group.rotation.y = bp.angle;
    } else if (bp.kind === 'block') {
      const height = bp.height ?? 3.6;
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(bp.radius * 0.88, bp.radius, height, 10),
        this.obstacleMat
      );
      group.add(cyl);

      const cap = new THREE.Mesh(
        new THREE.TorusGeometry(bp.radius * 0.92, 0.18, 6, 20),
        this.hazardMat
      );
      cap.rotation.x = Math.PI / 2;
      cap.position.y = height / 2;
      group.add(cap);

      group.position.set(bp.x, bp.y, bp.z);
    } else if (bp.kind === 'gate') {
      const thickness = bp.thickness ?? 2.2;
      const plateW = SHAFT_RADIUS * 2;
      const plateDepth = SHAFT_RADIUS * 2.1;
      const plateGeo = new THREE.BoxGeometry(plateW, thickness, plateDepth);
      const edgeGeo = new THREE.BoxGeometry(0.32, thickness + 0.25, plateDepth);

      const leftGroup = new THREE.Group();
      const leftPlate = new THREE.Mesh(plateGeo, this.obstacleMat);
      leftPlate.position.x = -plateW / 2 - bp.gapWidth / 2;
      const leftEdge = new THREE.Mesh(edgeGeo, this.hazardMat);
      leftEdge.position.x = -bp.gapWidth / 2;
      leftGroup.add(leftPlate, leftEdge);

      const rightGroup = new THREE.Group();
      const rightPlate = new THREE.Mesh(plateGeo, this.obstacleMat);
      rightPlate.position.x = plateW / 2 + bp.gapWidth / 2;
      const rightEdge = new THREE.Mesh(edgeGeo, this.hazardMat);
      rightEdge.position.x = bp.gapWidth / 2;
      rightGroup.add(rightPlate, rightEdge);

      const innerMover = new THREE.Group();
      innerMover.add(leftGroup, rightGroup);
      group.add(innerMover);
      group.rotation.y = bp.angle;
    }

    this.obstacleGroup.add(group);
    this.activeObstacles.push({
      id: this.nextObstacleId++,
      blueprint: bp,
      group,
      passed: false,
      nearMissChecked: false,
      isCheckpoint,
      currAngle: bp.kind === 'beam' || bp.kind === 'gate' ? bp.angle : 0,
      currX: bp.kind === 'block' ? bp.x : 0,
      currZ: bp.kind === 'block' ? bp.z : 0,
      currOffset: 0,
    });
  }

  private spawnPearlLine(line: {
    y: number;
    x: number;
    z: number;
    count?: number;
    stepY?: number;
    tier?: PearTier;
  }): void {
    const count = line.count ?? 4;
    const stepY = line.stepY ?? 5;
    const tier: PearTier = line.tier ?? 'standard';
    const value = tier === 'crystal' ? 25 : tier === 'ember' ? 5 : 1;
    const baseScale = tier === 'crystal' ? 1.44 : tier === 'ember' ? 1.24 : 1.0;
    const bodyMat =
      tier === 'crystal'
        ? this.pearMatCrystal
        : tier === 'ember'
          ? this.pearMatEmber
          : this.pearMatStandard;

    for (let i = 0; i < count; i++) {
      const group = new THREE.Group();
      const py = line.y - i * stepY;

      const body = new THREE.Mesh(this.pearBodyGeo, bodyMat);
      group.add(body);

      const stem = new THREE.Mesh(this.pearStemGeo, this.pearStemMat);
      stem.position.y = 0.52;
      group.add(stem);

      const leaf = new THREE.Mesh(this.pearLeafGeo, this.pearLeafFlameMat);
      leaf.scale.set(0.75, 1.35, 0.35);
      leaf.position.set(0.14, 0.62, 0);
      leaf.rotation.z = -0.55;
      group.add(leaf);

      let ring: THREE.Mesh | undefined;
      if (tier === 'ember' || tier === 'crystal') {
        ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.58, 0.032, 6, 22),
          tier === 'crystal' ? this.pearRingCrystalMat : this.pearRingEmberMat
        );
        ring.rotation.x = 1.05;
        group.add(ring);
      }

      if (tier === 'crystal') {
        const star = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: getStarSparkleTexture(),
            color: PALETTE.flameWhiteGold,
            transparent: true,
            opacity: 0.92,
            depthWrite: false,
          })
        );
        star.scale.setScalar(1.65);
        group.add(star);
      }

      group.position.set(line.x, py, line.z);
      group.scale.setScalar(baseScale);
      this.pearlGroup.add(group);
      this.activePearls.push({
        mesh: group,
        body,
        leaf,
        ring,
        tier,
        value,
        baseScale,
        phase: i * 0.8 + line.y * 0.1,
        baseX: line.x,
        baseZ: line.z,
        y: py,
        collected: false,
      });
    }
  }

  private buildWaterLandingPool(pool: WaterPoolSpec, theme: BiomeTheme): void {
    const pools = pool.secondary
      ? [
          { x: pool.x, z: pool.z, r: pool.radius },
          { x: pool.secondary.x, z: pool.secondary.z, r: pool.secondary.radius },
        ]
      : [{ x: pool.x, z: pool.z, r: pool.radius }];

    // Dry cavern rim floor with hole(s) cut out for the water pool(s)
    const floorShape = new THREE.Shape();
    floorShape.absarc(0, 0, SHAFT_RADIUS + 2.5, 0, Math.PI * 2, false);
    for (const p of pools) {
      const h = new THREE.Path();
      h.absarc(p.x, p.z, p.r, 0, Math.PI * 2, true);
      floorShape.holes.push(h);
    }

    const floorGeo = new THREE.ExtrudeGeometry(floorShape, {
      depth: 4,
      bevelEnabled: true,
      bevelThickness: 0.25,
      bevelSize: 0.2,
      bevelSegments: 2,
      curveSegments: 32,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: theme.rimFloorColor,
      roughness: 0.85,
      metalness: 0.1,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = Math.PI / 2;
    floorMesh.position.y = 0;
    this.poolGroup.add(floorMesh);

    const causticTex = getWaterCausticTexture();

    for (const p of pools) {
      // Animated surface water disc
      const waterGeo = new THREE.CircleGeometry(p.r + 0.15, 36);
      const waterMat = new THREE.MeshStandardMaterial({
        color: theme.waterSurfaceColor,
        emissive: theme.waterGlowColor,
        emissiveIntensity: 0.45,
        map: causticTex,
        transparent: true,
        opacity: 0.88,
        roughness: 0.12,
        metalness: 0.25,
      });
      const waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.set(p.x, 0.06, p.z);
      this.poolGroup.add(waterMesh);
      this.waterMeshes.push({ mesh: waterMesh, spec: p });

      // Deep illuminated water basin underneath
      const basinGeo = new THREE.CylinderGeometry(p.r, p.r * 0.9, 14, 28);
      const basinMat = new THREE.MeshBasicMaterial({
        color: theme.waterDeepColor,
        transparent: true,
        opacity: 0.92,
        side: THREE.BackSide,
      });
      const basinMesh = new THREE.Mesh(basinGeo, basinMat);
      basinMesh.position.set(p.x, -7, p.z);
      this.poolGroup.add(basinMesh);

      // Glowing pool rim beacon
      const rimTorus = new THREE.Mesh(
        new THREE.TorusGeometry(p.r, 0.26, 10, 40),
        new THREE.MeshBasicMaterial({ color: theme.waterGlowColor })
      );
      rimTorus.rotation.x = Math.PI / 2;
      rimTorus.position.set(p.x, 0.18, p.z);
      this.poolGroup.add(rimTorus);

      // Floating beacon rings above pool so player sees target from high above
      for (const h of [10, 22]) {
        const guide = new THREE.Mesh(
          new THREE.TorusGeometry(p.r * 0.92, 0.12, 6, 36),
          new THREE.MeshBasicMaterial({
            color: theme.waterGlowColor,
            transparent: true,
            opacity: h === 10 ? 0.55 : 0.3,
          })
        );
        guide.rotation.x = Math.PI / 2;
        guide.position.set(p.x, h, p.z);
        this.poolGroup.add(guide);
      }
    }
  }

  private fillEndlessAhead(): void {
    while (this.nextEndlessY > this.playerY - 260) {
      const depth = Math.max(0, -this.nextEndlessY);
      const difficulty = Math.min(1, depth / 2400);

      // Checkpoint Aqua-Ring every 350m!
      if (depth >= this.nextCheckpointDepth) {
        this.spawnObstacle(
          {
            kind: 'ring',
            y: this.nextEndlessY,
            holeX: 0,
            holeZ: 0,
            holeRadius: 6.2,
            thickness: 2.0,
          },
          true
        );
        // Circle of Ember Pears + central 25x Crystal Pear at Checkpoint!
        this.spawnPearlLine({
          y: this.nextEndlessY + 6,
          x: 0,
          z: 0,
          count: 1,
          tier: 'crystal',
        });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          this.spawnPearlLine({
            y: this.nextEndlessY + 6,
            x: Math.cos(a) * 3.4,
            z: Math.sin(a) * 3.4,
            count: 1,
            tier: i % 2 === 0 ? 'ember' : 'standard',
          });
        }
        this.nextCheckpointDepth += 350;
        this.nextEndlessY -= 56;
        continue;
      }

      const roll = Math.random();
      let guideX = 0;
      let guideZ = 0;

      if (roll < 0.34) {
        const ang = Math.random() * Math.PI * 2;
        const maxDist = depth < 120 ? 2.2 : 4.5;
        const dist = 1.0 + Math.random() * maxDist;
        guideX = Math.cos(ang) * dist;
        guideZ = Math.sin(ang) * dist;
        const holeRadius = 4.6 - difficulty * 1.45;
        this.spawnObstacle({
          kind: 'ring',
          y: this.nextEndlessY,
          holeX: guideX,
          holeZ: guideZ,
          holeRadius,
          thickness: 2.4,
        });
      } else if (roll < 0.56) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 4.5;
        guideX = Math.cos(ang) * dist;
        guideZ = Math.sin(ang) * dist;
        this.spawnObstacle({
          kind: 'twinHole',
          y: this.nextEndlessY,
          hole1: { x: guideX, z: guideZ, r: 3.8 - difficulty * 0.8 },
          hole2: { x: -guideX, z: -guideZ, r: 3.3 - difficulty * 0.6 },
          thickness: 2.4,
          rotSpeed: difficulty > 0.35 ? (Math.random() < 0.5 ? 0.38 : -0.38) : 0,
        });
      } else if (roll < 0.74) {
        const speed = (0.7 + difficulty * 1.25) * (Math.random() < 0.5 ? 1 : -1);
        this.spawnObstacle({
          kind: 'beam',
          y: this.nextEndlessY,
          width: 2.0 + difficulty * 0.5,
          angle: Math.random() * Math.PI,
          rotSpeed: speed,
          cross: difficulty > 0.25 && Math.random() < 0.65,
        });
      } else if (roll < 0.88) {
        const gapWidth = 6.6 - difficulty * 1.9;
        this.spawnObstacle({
          kind: 'gate',
          y: this.nextEndlessY,
          gapWidth,
          angle: Math.random() * Math.PI,
          oscAmp: 2.4 + difficulty * 1.3,
          oscSpeed: 1.4 + difficulty * 1.0,
          rotSpeed: difficulty > 0.5 ? 0.45 : 0,
        });
      } else {
        const count = difficulty > 0.45 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
          const r = 3.2 + Math.random() * 3.2;
          this.spawnObstacle({
            kind: 'block',
            y: this.nextEndlessY,
            x: Math.cos(a) * r,
            z: Math.sin(a) * r,
            radius: 2.4 + Math.random() * 0.8,
            oscX: Math.cos(a + 1.5) * (2.5 + difficulty * 2.2),
            oscZ: Math.sin(a + 1.5) * (2.5 + difficulty * 2.2),
            oscSpeed: 1.4 + difficulty * 0.9,
          });
        }
      }

      if (Math.random() < 0.68) {
        const isRiskyEmber = Math.random() < 0.24;
        this.spawnPearlLine({
          y: this.nextEndlessY + 14,
          x: isRiskyEmber ? -guideX * 0.65 : guideX,
          z: isRiskyEmber ? -guideZ * 0.65 : guideZ,
          count: isRiskyEmber ? 2 : 3,
          stepY: 4.5,
          tier: isRiskyEmber ? 'ember' : 'standard',
        });
      }

      const spacing = 52 - difficulty * 13;
      this.nextEndlessY -= spacing;
    }

    // Prune passed obstacles/pearls far above the player
    const pruneY = this.playerY + 45;
    this.activeObstacles = this.activeObstacles.filter((obs) => {
      if (obs.blueprint.y > pruneY) {
        this.obstacleGroup.remove(obs.group);
        return false;
      }
      return true;
    });
    this.activePearls = this.activePearls.filter((p) => {
      if (p.collected || p.y > pruneY) {
        this.pearlGroup.remove(p.mesh);
        return false;
      }
      return true;
    });
  }

  private loop = (now: number): void => {
    this.animFrameId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (!this.paused) {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        this.updateCamera(dt, false);
      } else {
        this.elapsedTotal += dt;
        this.update(dt);
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (!this.firstFrameDone && this.onFirstFrame) {
      this.firstFrameDone = true;
      this.onFirstFrame();
    }
  };

  private update(dt: number): void {
    if (this.mode === 'menu') {
      this.updateMenuShowcase(dt);
      return;
    }

    this.updateParticles(dt);
    this.updateWaterVisuals();

    if (this.phase === 'splashing') {
      this.updateSplashSequence(dt);
      return;
    }

    if (this.phase !== 'playing') {
      if (this.pendingGameOver) {
        this.crashDelayTimer -= dt;
        if (this.crashDelayTimer <= 0) {
          const res = this.pendingGameOver;
          this.pendingGameOver = null;
          this.onGameOver?.(res);
        }
      }
      // Gentle post-crash camera settle
      this.updateCamera(dt, false);
      return;
    }

    this.runTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    const save = saveManager.get();
    const aeroBonus = save.upgrades.aeroGlide * 3.4;
    const brakeTankMult = 1 + save.upgrades.airBrake * 0.25;
    const magnetRadius = 2.4 + save.upgrades.magnet * 1.15;

    // Lateral steering input (WASD / Arrows + Touch Virtual Joystick)
    let inX = this.joyInputX;
    let inZ = this.joyInputZ;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ += 1;

    const mag = Math.hypot(inX, inZ);
    if (mag > 1) {
      inX /= mag;
      inZ /= mag;
    }

    const moveAccel = (54 + aeroBonus * 2.2);
    const maxLatSpeed = 16.5 + aeroBonus * 0.85;
    const damping = 7.2;

    this.velX += inX * moveAccel * dt;
    this.velZ += inZ * moveAccel * dt;
    if (Math.abs(inX) < 0.05) this.velX -= this.velX * damping * dt;
    if (Math.abs(inZ) < 0.05) this.velZ -= this.velZ * damping * dt;

    const latSpd = Math.hypot(this.velX, this.velZ);
    if (latSpd > maxLatSpeed) {
      this.velX = (this.velX / latSpd) * maxLatSpeed;
      this.velZ = (this.velZ / latSpd) * maxLatSpeed;
    }

    this.playerX += this.velX * dt;
    this.playerZ += this.velZ * dt;

    // Clamp inside shaft cylinder
    const radialDist = Math.hypot(this.playerX, this.playerZ);
    if (radialDist > MAX_PLAYER_R) {
      this.playerX = (this.playerX / radialDist) * MAX_PLAYER_R;
      this.playerZ = (this.playerZ / radialDist) * MAX_PLAYER_R;
      this.velX *= 0.4;
      this.velZ *= 0.4;
    }

    // Aero-Brake handling
    const wantsBrake =
      this.touchBraking || this.keys.has('Space') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const isBraking = wantsBrake && this.brakeEnergy > 0.02;
    if (isBraking) {
      this.brakeEnergy = Math.max(0, this.brakeEnergy - (0.38 / brakeTankMult) * dt);
    } else {
      this.brakeEnergy = Math.min(1, this.brakeEnergy + (0.2 * brakeTankMult) * dt);
    }

    // Compute target vertical fall speed
    let targetFall = 30;
    if (this.mode === 'level' && this.activeLevel) {
      const progress = Math.max(0, Math.min(1, 1 - this.playerY / this.activeLevel.depth));
      targetFall =
        this.activeLevel.baseSpeed +
        (this.activeLevel.maxSpeed - this.activeLevel.baseSpeed) * progress;
    } else {
      const depth = Math.max(0, -this.playerY);
      targetFall = Math.min(68, 30 + depth * 0.017);
    }

    const effectiveFall = isBraking ? targetFall * 0.54 : targetFall;
    this.fallSpeed += (effectiveFall - this.fallSpeed) * Math.min(1, dt * 6);

    const prevY = this.playerY;
    this.playerY -= this.fallSpeed * dt;
    this.score += this.fallSpeed * dt * 1.4 * this.combo;

    // Dynamic obstacle updates & collision
    this.updateObstaclesAndCollisions(prevY);
    this.updatePearls(dt, magnetRadius);

    if (this.mode === 'endless') {
      // Smooth biome cycling every 350m
      const depth = Math.max(0, -this.playerY);
      const biomeIdx = Math.floor(depth / 350) % BIOME_ORDER.length;
      const targetBiome = BIOME_ORDER[biomeIdx];
      if (targetBiome !== this.currentBiome) {
        this.applyBiomeTheme(targetBiome);
      }
      this.fillEndlessAhead();
    } else if (this.activeLevel && this.playerY <= 0.35) {
      this.checkWaterLanding(this.activeLevel);
    }

    this.updateShaftWrapping();
    this.updateDepthEnvironment(dt);
    this.updateDiverVisuals(dt, isBraking);
    this.updateSpeedLines(dt);
    this.updateCamera(dt, isBraking);
    this.emitHud(isBraking);
  }

  private updateDepthEnvironment(dt: number): void {
    const depth = this.activeLevel
      ? Math.max(0, this.activeLevel.depth - this.playerY)
      : Math.max(0, -this.playerY);

    let targetFogHex: number = PALETTE.fogUpperChasm;
    if (depth >= 1000) {
      targetFogHex = PALETTE.fogMoltenCore;
    } else if (depth >= 500) {
      targetFogHex = PALETTE.fogBiolumeZone;
    }

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.lerp(new THREE.Color(targetFogHex), Math.min(1, dt * 1.6));
    }

    // Ambient depth spores (500-1000m) and rising warm ash (1000m+)
    this.ambientDepthTimer += dt;
    if (depth >= 500 && this.ambientDepthTimer >= 0.08) {
      this.ambientDepthTimer = 0;
      const isMolten = depth >= 1000;
      const color = isMolten
        ? Math.random() < 0.7
          ? PALETTE.emberAmber
          : PALETTE.emberCrimson
        : PALETTE.spectralCyan;
      const angle = Math.random() * Math.PI * 2;
      const rad = 3.5 + Math.random() * 8.5;
      this.spawnBurst(
        Math.cos(angle) * rad,
        this.playerY - 14 - Math.random() * 14,
        Math.sin(angle) * rad,
        color,
        1,
        isMolten ? 0.55 : 0.2
      );
    }
  }

  private updateMenuShowcase(dt: number): void {
    this.playerY -= 12 * dt;
    this.updateShaftWrapping();
    this.updateSpeedLines(dt);

    // Cute chibi spirit centers between the side tabs; lifts cleanly above #home-tab-panel when open
    this.menuShowcaseElevated +=
      (this.menuShowcaseTarget - this.menuShowcaseElevated) * Math.min(1, dt * 8);
    const liftY = this.menuShowcaseElevated * 0.85;
    const bobY = Math.sin(this.elapsedTotal * 3.2) * 0.22;
    this.diverGroup.visible = true;
    this.diverGroup.position.set(
      this.menuPointerX * 0.45,
      this.playerY - 0.55 + liftY + bobY,
      1.6
    );
    this.diverGroup.rotation.set(
      -0.18 + this.menuPointerY * 0.12,
      Math.PI + this.menuPointerX * 0.28,
      Math.sin(this.elapsedTotal * 1.8) * 0.06
    );
    this.shieldBubble.visible = false;
    this.animateCharacterFeatures(dt, false);
    this.diverLight.position.set(0, this.playerY, 2.2);

    // Recycle passive falling Spirit-Wisp Pears in background corridor
    for (const p of this.activePearls) {
      p.mesh.rotation.y += 1.9 * dt;
      p.leaf.rotation.z = -0.55 + Math.sin(this.elapsedTotal * 10 + p.phase) * 0.28;
      p.mesh.position.x =
        p.baseX + Math.sin(this.elapsedTotal * 1.4 + p.phase) * 0.6 + this.menuPointerX * 1.2;
      if (p.mesh.position.y > this.playerY + 18) {
        p.mesh.position.y = this.playerY - 68 - Math.random() * 14;
      }
    }

    this.camera.fov = 66;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(
      this.menuPointerX * 0.7,
      this.playerY + 2.2,
      5.8 + this.menuShowcaseElevated * 0.4
    );
    this.camera.lookAt(
      this.menuPointerX * 0.35,
      this.playerY - 2.6,
      -4
    );
  }

  private updateObstaclesAndCollisions(prevY: number): void {
    for (const obs of this.activeObstacles) {
      const bp = obs.blueprint;

      // Animate moving obstacles
      if (bp.kind === 'ring' || bp.kind === 'twinHole') {
        if (bp.rotSpeed) {
          obs.currAngle = bp.rotSpeed * this.runTime;
          obs.group.rotation.y = obs.currAngle;
        }
      } else if (bp.kind === 'beam') {
        obs.currAngle = bp.angle + (bp.rotSpeed ?? 0) * this.runTime;
        obs.group.rotation.y = obs.currAngle;
      } else if (bp.kind === 'block') {
        const phase = bp.phase ?? 0;
        const speed = bp.oscSpeed ?? 1.4;
        obs.currX = bp.x + (bp.oscX ?? 0) * Math.sin(this.runTime * speed + phase);
        obs.currZ = bp.z + (bp.oscZ ?? 0) * Math.cos(this.runTime * speed + phase);
        obs.group.position.x = obs.currX;
        obs.group.position.z = obs.currZ;
      } else if (bp.kind === 'gate') {
        obs.currAngle = bp.angle + (bp.rotSpeed ?? 0) * this.runTime;
        obs.group.rotation.y = obs.currAngle;
        const amp = bp.oscAmp ?? 0;
        const speed = bp.oscSpeed ?? 1.5;
        obs.currOffset = amp * Math.sin(this.runTime * speed);
        const mover = obs.group.children[0];
        if (mover) mover.position.x = obs.currOffset;
      }

      if (obs.passed) continue;

      const halfThick =
        bp.kind === 'block'
          ? (bp.height ?? 3.6) / 2
          : (bp.thickness ?? 2.2) / 2;

      const topY = bp.y + halfThick + PLAYER_RADIUS_Y;
      const botY = bp.y - halfThick - PLAYER_RADIUS_Y;

      // Swept vertical check so fast fall never tunnels through thin plates
      const overlapsY =
        (this.playerY <= topY && this.playerY >= botY) ||
        (prevY >= topY && this.playerY <= botY);

      if (overlapsY) {
        const hitInfo = this.testObstacleXZ(obs);
        if (obs.isCheckpoint) {
          if (!hitInfo.hit) {
            obs.passed = true;
            this.handleCheckpoint();
          }
          continue;
        }

        if (hitInfo.hit) {
          obs.passed = true;
          const dirX = obs.currX !== 0 || obs.currZ !== 0 ? this.playerX - obs.currX : this.playerX;
          const dirZ = obs.currX !== 0 || obs.currZ !== 0 ? this.playerZ - obs.currZ : this.playerZ;
          this.handleObstacleHit(`Hit ${bp.kind.toUpperCase()} obstacle`, dirX, dirZ, obs);
          if (this.phase !== 'playing') return;
        } else if (!obs.nearMissChecked && hitInfo.clearance < 0.78) {
          obs.nearMissChecked = true;
          this.triggerNearMiss(hitInfo.clearance);
        }
      } else if (this.playerY < botY) {
        obs.passed = true;
        if (obs.isCheckpoint) {
          this.handleCheckpoint();
        } else {
          let perfectBonus = false;
          if (bp.kind === 'ring' && bp.holeRadius <= 4.3) {
            const cos = Math.cos(obs.currAngle);
            const sin = Math.sin(obs.currAngle);
            const lx = this.playerX * cos - this.playerZ * sin;
            const lz = this.playerX * sin + this.playerZ * cos;
            if (Math.hypot(lx - bp.holeX, lz - bp.holeZ) < 1.05) {
              perfectBonus = true;
            }
          }
          if (perfectBonus) {
            this.score += 100 * this.combo;
            this.onNearMissCallout?.(`PERFECT! +${100 * this.combo}`, '#7CE8FF');
          } else {
            this.score += 25 * this.combo;
          }
          this.onScorePop?.();
        }
      }
    }
  }

  private testObstacleXZ(obs: ActiveObstacle): { hit: boolean; clearance: number } {
    const bp = obs.blueprint;
    const px = this.playerX;
    const pz = this.playerZ;

    if (bp.kind === 'ring') {
      const cos = Math.cos(obs.currAngle);
      const sin = Math.sin(obs.currAngle);
      const lx = px * cos - pz * sin;
      const lz = px * sin + pz * cos;
      const dist = Math.hypot(lx - bp.holeX, lz - bp.holeZ);
      const maxSafe = bp.holeRadius - PLAYER_RADIUS_XZ;
      return { hit: dist > maxSafe, clearance: maxSafe - dist };
    }

    if (bp.kind === 'twinHole') {
      const cos = Math.cos(obs.currAngle);
      const sin = Math.sin(obs.currAngle);
      const lx = px * cos - pz * sin;
      const lz = px * sin + pz * cos;
      const d1 = Math.hypot(lx - bp.hole1.x, lz - bp.hole1.z);
      const d2 = Math.hypot(lx - bp.hole2.x, lz - bp.hole2.z);
      const c1 = bp.hole1.r - PLAYER_RADIUS_XZ - d1;
      const c2 = bp.hole2.r - PLAYER_RADIUS_XZ - d2;
      const bestClear = Math.max(c1, c2);
      return { hit: bestClear < 0, clearance: bestClear };
    }

    if (bp.kind === 'beam') {
      const cos = Math.cos(obs.currAngle);
      const sin = Math.sin(obs.currAngle);
      const lx = px * cos - pz * sin;
      const lz = px * sin + pz * cos;
      const halfW = bp.width / 2 + PLAYER_RADIUS_XZ;
      const hitBar1 = Math.abs(lz) < halfW;
      const hitBar2 = Boolean(bp.cross) && Math.abs(lx) < halfW;
      const c1 = Math.abs(lz) - halfW;
      const c2 = bp.cross ? Math.abs(lx) - halfW : 99;
      return {
        hit: hitBar1 || hitBar2,
        clearance: Math.min(c1, c2),
      };
    }

    if (bp.kind === 'block') {
      const dist = Math.hypot(px - obs.currX, pz - obs.currZ);
      const minSafe = bp.radius + PLAYER_RADIUS_XZ;
      return { hit: dist < minSafe, clearance: dist - minSafe };
    }

    if (bp.kind === 'gate') {
      const cos = Math.cos(obs.currAngle);
      const sin = Math.sin(obs.currAngle);
      const lx = px * cos - pz * sin - obs.currOffset;
      const maxSafe = bp.gapWidth / 2 - PLAYER_RADIUS_XZ;
      const dist = Math.abs(lx);
      return { hit: dist > maxSafe, clearance: maxSafe - dist };
    }

    return { hit: false, clearance: 10 };
  }

  private handleCheckpoint(): void {
    soundEngine.playCheckpoint();
    this.score += 250;
    this.pearls += 6;
    if (this.shields < this.maxShields) {
      this.shields += 1;
    }
    this.brakeEnergy = 1;
    this.hitstopTimer = 0.045;
    this.shakeTimer = 0.22;
    this.shakeIntensity = 0.65;
    this.shakeDirX = 0;
    this.shakeDirZ = 1;
    this.spawnBurst(this.playerX, this.playerY, this.playerZ, PALETTE.spectralCyan, 22);
    this.onScorePop?.();
    this.onToast?.('DEPTH CHECKPOINT! +250 & +6 PEARS', '#7CE8FF');
  }

  private triggerNearMiss(clearance: number): void {
    this.nearMisses += 1;
    this.combo = Math.min(10, this.combo + 1);
    this.comboTimer = 3.5;
    const bonus = 50 * this.combo;
    this.score += bonus;
    soundEngine.playNearMiss();
    this.onScorePop?.();
    const word = clearance < 0.36 ? 'CLOSE!' : 'WHOOSH!';
    const color = this.combo >= 8 ? '#FF3B5C' : this.combo >= 5 ? '#FF9F1C' : '#FFD166';
    this.onNearMissCallout?.(`${word} +${bonus}`, color);
  }

  private handleObstacleHit(
    reason: string,
    dirX = 0,
    dirZ = 1,
    struckObs?: ActiveObstacle
  ): void {
    if (this.invulnTimer > 0) return;
    this.hitsTaken += 1;

    const dirLen = Math.hypot(dirX, dirZ) || 1;
    this.shakeDirX = dirX / dirLen;
    this.shakeDirZ = dirZ / dirLen;
    this.hitstopTimer = 0.05;

    if (this.shields > 0) {
      this.shields -= 1;
      // Tight recovery window clears co-planar obstacles without ghost-clipping through the next layer
      this.invulnTimer = 0.25;
      this.fallSpeed = Math.max(20, this.fallSpeed * 0.72);
      if (struckObs) {
        struckObs.group.visible = false;
      }
      this.shakeTimer = 0.28;
      this.shakeIntensity = 0.72;
      soundEngine.playShieldBreak();
      this.spawnBurst(this.playerX, this.playerY, this.playerZ, 0x22d3ee, 32);
      this.onToast?.('WARD PROTECTED CORE!', '#22d3ee');
      return;
    }

    // Crash!
    this.phase = 'crashed';
    this.shakeTimer = 0.42;
    this.shakeIntensity = 1.05;
    this.diverGroup.visible = false;
    this.reticleMesh.visible = false;
    soundEngine.playCrash();
    this.spawnBurst(this.playerX, this.playerY, this.playerZ, 0xfb923c, 42);

    const totalDepth = this.activeLevel ? this.activeLevel.depth : 0;
    const depthReached = this.activeLevel
      ? Math.max(0, Math.round(this.activeLevel.depth - this.playerY))
      : Math.max(0, Math.round(-this.playerY));

    this.emitHud(false);
    this.crashDelayTimer = 0.24;
    this.pendingGameOver = {
      mode: this.mode,
      levelId: this.activeLevel?.id ?? 0,
      title: this.activeLevel?.title ?? 'Endless Abyss',
      depthReached,
      totalDepth,
      score: Math.floor(this.score),
      pearls: this.pearls,
      nearMisses: this.nearMisses,
      canRevive: !this.reviveUsed,
      reason,
    };
  }

  private checkWaterLanding(level: LevelDefinition): void {
    const pools = level.pool.secondary
      ? [
          { x: level.pool.x, z: level.pool.z, r: level.pool.radius },
          { x: level.pool.secondary.x, z: level.pool.secondary.z, r: level.pool.secondary.radius },
        ]
      : [{ x: level.pool.x, z: level.pool.z, r: level.pool.radius }];

    const landedInWater = pools.some(
      (p) => Math.hypot(this.playerX - p.x, this.playerZ - p.z) <= p.r - 0.15
    );

    if (landedInWater) {
      this.phase = 'splashing';
      this.splashTimer = 0;
      this.playerY = 0;
      this.reticleMesh.visible = false;
      soundEngine.playSplash();
      const theme = BIOME_THEMES[level.biome];
      this.spawnBurst(this.playerX, 0.3, this.playerZ, theme.waterGlowColor, 48, 1.35);
      const bullseye = pools.some(
        (p) => Math.hypot(this.playerX - p.x, this.playerZ - p.z) < 1.35
      );
      if (bullseye) {
        this.score += 250;
        this.onScorePop?.();
        this.onToast?.('PERFECT POOL LANDING! +250', '#FFD166', true);
      } else {
        this.onToast?.('SPLASH LANDING!', theme.accentHex);
      }
    } else {
      this.handleObstacleHit('Missed the Water Landing Pool!');
    }
  }

  private updateSplashSequence(dt: number): void {
    this.splashTimer += dt;
    // Buoyant underwater deceleration and gentle bobbing
    this.fallSpeed = Math.max(0, this.fallSpeed * Math.exp(-4.2 * dt));
    this.playerY -= this.fallSpeed * dt;
    this.playerY = Math.max(-4.5, this.playerY);
    this.velX *= Math.exp(-5 * dt);
    this.velZ *= Math.exp(-5 * dt);

    this.diverGroup.position.set(this.playerX, this.playerY + Math.sin(this.splashTimer * 6) * 0.18, this.playerZ);
    this.camera.position.lerp(
      new THREE.Vector3(this.playerX, this.playerY + 4.2, this.playerZ + 6.5),
      Math.min(1, dt * 4)
    );
    this.camera.lookAt(this.playerX, this.playerY - 1.5, this.playerZ);

    if (this.splashTimer >= 1.15 && this.activeLevel) {
      this.phase = 'cleared';
      const level = this.activeLevel;
      const clearBonus = 500 + level.id * 150;
      const finalScore = Math.floor(this.score + clearBonus);
      const totalPearls = this.pearls + 12 + level.id * 4;

      let stars = 1;
      if (this.hitsTaken === 0) stars += 1;
      if (this.pearls >= 10 || this.nearMisses >= 2) stars += 1;

      soundEngine.playLevelClear();
      this.emitHud(false);
      this.onLevelClear?.({
        levelId: level.id,
        title: level.title,
        depthReached: level.depth,
        score: finalScore,
        pearls: totalPearls,
        stars: Math.min(3, stars),
        timeSeconds: Math.round(this.runTime * 10) / 10,
        noHit: this.hitsTaken === 0,
        nearMisses: this.nearMisses,
      });
    }
  }

  private updatePearls(dt: number, magnetRadius: number): void {
    if (this.pearChainTimer > 0) {
      this.pearChainTimer -= dt;
      if (this.pearChainTimer <= 0) {
        this.pearChainCount = 0;
      }
    }

    // Target absorption point: spirit's chest ember core
    const coreX = this.playerX;
    const coreY = this.playerY - 0.45;
    const coreZ = this.playerZ - 0.48;

    for (const p of this.activePearls) {
      if (p.collected) continue;
      p.mesh.rotation.y += 2.6 * dt;
      p.leaf.rotation.z = -0.55 + Math.sin(this.elapsedTotal * 12 + p.phase) * 0.28;
      if (p.ring) {
        p.ring.rotation.z += dt * 3.4;
      }

      const dx = coreX - p.mesh.position.x;
      const dy = coreY - p.mesh.position.y;
      const dz = coreZ - p.mesh.position.z;
      const dist = Math.hypot(dx, dy, dz);

      const pullRange = magnetRadius + 2.5;
      if (dist < pullRange) {
        const pull = Math.min(1, dt * 13);
        p.mesh.position.x += dx * pull;
        p.mesh.position.y += dy * pull;
        p.mesh.position.z += dz * pull;

        // Stretch pear slightly as it gets pulled into the spirit's chest core
        const stretchAmt = 1 + (1 - Math.min(1, dist / pullRange)) * 0.48;
        p.mesh.scale.set(
          p.baseScale * (1 / Math.sqrt(stretchAmt)),
          p.baseScale * stretchAmt,
          p.baseScale * (1 / Math.sqrt(stretchAmt))
        );
      } else {
        // Gentle idle bobbing
        p.mesh.position.y = p.y + Math.sin(this.elapsedTotal * 4.2 + p.phase) * 0.24;
        p.mesh.scale.setScalar(p.baseScale);
      }

      if (dist < 1.65) {
        p.collected = true;
        p.mesh.visible = false;
        this.pearChainCount += 1;
        this.pearChainTimer = 1.65;
        this.pearls += p.value;
        this.score += 35 * p.value * this.combo;
        soundEngine.playPearl(this.pearChainCount, p.tier);
        this.onScorePop?.();
        this.onPearPop?.();

        const seedColor =
          p.tier === 'crystal'
            ? PALETTE.spectralCyan
            : p.tier === 'ember'
              ? PALETTE.emberAmber
              : PALETTE.warmGold;
        this.spawnSeedRingBurst(
          coreX,
          coreY,
          coreZ,
          seedColor,
          p.tier === 'crystal' ? 18 : p.tier === 'ember' ? 14 : 10
        );

        if (p.tier === 'crystal') {
          this.onNearMissCallout?.('+25 CRYSTAL PEAR!', '#7CE8FF');
        } else if (p.tier === 'ember') {
          this.onNearMissCallout?.('+5 EMBER PEAR!', '#FF9F1C');
        }
      }
    }
  }

  private spawnSeedRingBurst(
    x: number,
    y: number,
    z: number,
    color: number,
    count: number
  ): void {
    const tex = getParticleGlowTexture();
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        color,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x, y, z);
      const startScale = 0.42 + Math.random() * 0.3;
      sprite.scale.setScalar(startScale);
      this.particleGroup.add(sprite);

      const theta = (i / count) * Math.PI * 2;
      const spd = 6.5 + Math.random() * 2.5;
      this.particles.push({
        sprite,
        vx: Math.cos(theta) * spd,
        vy: 1.8 + Math.random() * 2.5,
        vz: Math.sin(theta) * spd,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.18,
        startScale,
      });
    }
  }

  private updateShaftWrapping(): void {
    // Keep 5 tunnel segments wrapped tightly around playerY
    const baseSegmentY = Math.round(this.playerY / SHAFT_SEGMENT_HEIGHT) * SHAFT_SEGMENT_HEIGHT;
    const offset = Math.floor(SHAFT_SEGMENT_COUNT / 2);
    for (let i = 0; i < SHAFT_SEGMENT_COUNT; i++) {
      const y = baseSegmentY + (offset - i) * SHAFT_SEGMENT_HEIGHT;
      this.shaftSegments[i].position.y = y;
      this.shaftRingDecor[i].position.y = y;
    }
  }

  private updateDiverVisuals(dt: number, isBraking: boolean): void {
    this.diverGroup.position.set(this.playerX, this.playerY, this.playerZ);
    this.diverGroup.rotation.z = THREE.MathUtils.lerp(
      this.diverGroup.rotation.z,
      -this.velX * 0.036,
      Math.min(1, dt * 12)
    );
    this.diverGroup.rotation.x = THREE.MathUtils.lerp(
      this.diverGroup.rotation.x,
      this.velZ * 0.036,
      Math.min(1, dt * 12)
    );

    this.animateCharacterFeatures(dt, isBraking);

    // Fragile ember core: skin base -> #FFF3B0 White-Gold Flame as speed/combo rises
    const heat = THREE.MathUtils.clamp(
      (this.combo - 1) / 5 + (this.fallSpeed - 34) / 36,
      0,
      1
    );
    const coreColor = new THREE.Color(this.activeSkinBaseCore).lerp(
      new THREE.Color(PALETTE.flameWhiteGold),
      heat
    );
    if (this.invulnTimer > 0 && this.shields === 0) {
      // Cracked-core warning pulse in Ember Crimson (#FF3B5C)
      const pulseWarn = 0.5 + 0.5 * Math.sin(this.elapsedTotal * 26);
      coreColor.lerp(new THREE.Color(PALETTE.emberCrimson), pulseWarn * 0.85);
    }
    this.coreMat.color.copy(coreColor);
    this.coreMat.emissive.copy(coreColor);
    (this.coreGlowSprite.material as THREE.SpriteMaterial).color.copy(coreColor);
    this.diverLight.color.copy(coreColor);

    const pulseCore = 1 + Math.sin(this.elapsedTotal * 7) * 0.1 + heat * 0.16;
    this.coreCrystal.rotation.y += dt * (2.8 + heat * 2.2);
    this.coreCrystal.rotation.x += dt * 1.4;
    this.coreCrystal.scale.setScalar(pulseCore);
    this.coreHalo.rotation.x += dt * 3.2;
    this.coreHalo.rotation.y -= dt * 2.1;
    this.coreGlowSprite.scale.setScalar(1.65 + heat * 0.5 + Math.sin(this.elapsedTotal * 8) * 0.22);

    // Subtle rising ember sparks from the spirit's core & cloak
    this.emberSparkTimer += dt;
    if (this.emberSparkTimer >= 0.075 && this.cameraMode === 'pod') {
      this.emberSparkTimer = 0;
      this.spawnBurst(
        this.playerX + (Math.random() - 0.5) * 0.65,
        this.playerY + 0.3,
        this.playerZ + (Math.random() - 0.5) * 0.65,
        heat > 0.5 ? PALETTE.flameWhiteGold : PALETTE.emberAmber,
        1,
        0.28
      );
    }

    if (this.invulnTimer > 0) {
      this.diverGroup.visible =
        this.cameraMode === 'pod' && Math.floor(this.invulnTimer * 14) % 2 === 0;
    } else {
      this.diverGroup.rotation.set(0, 0, 0);
    this.diverGroup.visible = this.cameraMode === 'pod';
    }

    this.shieldBubble.visible = this.shields > 0;
    if (this.shields > 0) {
      this.shieldBubble.rotation.y += dt * 1.4;
    }

    this.diverLight.position.set(this.playerX, this.playerY + 1.5, this.playerZ);

    // Project downward landing zone highlight onto nearest upcoming obstacle or water surface
    let targetY = this.mode === 'level' ? 0.25 : this.playerY - 40;
    let isPoolTarget = this.mode === 'level';
    for (const obs of this.activeObstacles) {
      if (obs.passed) continue;
      const top =
        obs.blueprint.y +
        (obs.blueprint.kind === 'block'
          ? (obs.blueprint.height ?? 3.6) / 2
          : (obs.blueprint.thickness ?? 2.2) / 2);
      if (top < this.playerY && top > targetY) {
        targetY = top + 0.12;
        isPoolTarget = false;
      }
    }
    this.reticleMesh.position.set(this.playerX, targetY, this.playerZ);
    const distToTarget = Math.max(0, this.playerY - targetY);
    const focusBoost = distToTarget < 18 ? 1 + (1 - distToTarget / 18) * 0.45 : 1;
    const pulse = (1 + Math.sin(this.elapsedTotal * 10) * 0.08) * focusBoost;
    this.reticleMesh.scale.setScalar(isBraking ? pulse * 1.18 : pulse);
    this.reticleMat.color.setHex(
      isPoolTarget && distToTarget < 55 ? PALETTE.warmGold : PALETTE.spectralCyan
    );
    this.reticleMat.opacity = distToTarget < 24 ? 0.96 : 0.72;
  }

  private animateCharacterFeatures(dt: number, isBraking: boolean): void {
    const t = this.elapsedTotal;
    const flutterSpeed = 10 + (this.mode === 'menu' ? 0 : this.fallSpeed * 0.14);

    // Hooded Spirit animations
    const targetCloakSpread = isBraking ? 1.18 : 1.0 + Math.sin(t * 9) * 0.035;
    const targetCloakHeight = isBraking ? 0.86 : 1.0;
    this.cloakMesh.scale.set(targetCloakSpread, targetCloakHeight, targetCloakSpread);
    this.cloakHem.scale.set(targetCloakSpread, targetCloakSpread, 1);
    this.cloakTailLeft.rotation.x = 0.25 + Math.sin(t * flutterSpeed) * 0.22;
    this.cloakTailLeft.rotation.z = 0.18 + Math.cos(t * flutterSpeed * 0.85) * 0.15;
    this.cloakTailRight.rotation.x = 0.25 + Math.cos(t * flutterSpeed) * 0.22;
    this.cloakTailRight.rotation.z = -0.18 - Math.sin(t * flutterSpeed * 0.85) * 0.15;
    this.footLeft.position.y = -0.76 + Math.sin(t * 12) * 0.05;
    this.footRight.position.y = -0.76 - Math.sin(t * 12) * 0.05;

    // Blink
    this.blinkTimer -= dt;
    if (this.blinkTimer <= -0.12) {
      this.blinkTimer = 2.4 + Math.random() * 1.6;
    }
    const eyeScaleY = this.blinkTimer < 0 ? 0.14 : 1.0;
    this.leftEyeGroup.scale.y = eyeScaleY;
    this.rightEyeGroup.scale.y = eyeScaleY;

    // Lumi lantern & tail
    this.lumiLantern.position.y = 0.56 + Math.sin(t * 5.2) * 0.06;
    this.lumiTail.rotation.x = 0.72 + Math.sin(t * 7.5) * 0.18;

    // Cosmi floating halo & comet tail
    this.cosmiHalo.position.y = 0.74 + Math.sin(t * 4.5) * 0.06;
    this.cosmiHalo.rotation.z = Math.sin(t * 2.2) * 0.16;
    this.cosmiTail.rotation.x = 0.78 + Math.cos(t * 7.5) * 0.16;

    // Spark flapping wings & halo
    const flap = Math.sin(t * (isBraking ? 20 : 12)) * 0.35;
    this.sparkWingL.rotation.z = 0.92 + flap;
    this.sparkWingR.rotation.z = -0.92 - flap;
    this.sparkHalo.position.y = 0.72 + Math.sin(t * 4.5) * 0.05;

    // Jelly tentacles wave
    for (let i = 0; i < this.jellyTentacles.length; i++) {
      this.jellyTentacles[i].rotation.x = 0.25 + Math.sin(t * 7 + i * 1.1) * 0.28;
      this.jellyTentacles[i].rotation.z = Math.cos(t * 6 + i * 0.9) * 0.22;
    }

    // Spore mushroom cap parachute flare on brake
    const capSpread = isBraking ? 1.24 : 1.0 + Math.sin(t * 6) * 0.03;
    this.sporeCap.scale.set(capSpread, 1, capSpread);
  }

  private updateSpeedLines(dt: number): void {
    const spd = this.mode === 'menu' ? 18 : this.fallSpeed;
    for (const m of this.speedLines) {
      m.position.y += spd * 1.35 * dt;
      if (m.position.y > this.playerY + 32) {
        m.position.y = this.playerY - 46 - Math.random() * 20;
      }
    }
  }

  private updateWaterVisuals(): void {
    for (const w of this.waterMeshes) {
      const s = 1 + Math.sin(this.elapsedTotal * 3.2) * 0.02;
      w.mesh.scale.set(s, s, 1);
      w.mesh.rotation.z = this.elapsedTotal * 0.18;
    }
  }

  private updateCamera(dt: number, isBraking: boolean): void {
    const aspect = this.camera.aspect;
    const portraitBoost = aspect < 1 ? Math.min(18, (1 - aspect) * 26) : 0;
    const speedFov = (this.fallSpeed - 28) * 0.28 - (isBraking ? 6 : 0);
    const targetFov = THREE.MathUtils.clamp(68 + portraitBoost + speedFov, 60, 96);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
    this.camera.updateProjectionMatrix();

    let shakeX = 0;
    let shakeZ = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const wave = Math.sin(this.shakeTimer * 85) * this.shakeIntensity;
      shakeX = this.shakeDirX * wave + (Math.random() - 0.5) * this.shakeIntensity * 0.35;
      shakeZ = this.shakeDirZ * wave + (Math.random() - 0.5) * this.shakeIntensity * 0.35;
    }

    if (this.cameraMode === 'firstPerson') {
      this.camera.position.set(this.playerX + shakeX, this.playerY, this.playerZ + shakeZ);
      this.camera.lookAt(
        this.playerX + this.velX * 0.12,
        this.playerY - 32,
        this.playerZ + this.velZ * 0.12
      );
      this.camera.rotation.z += -this.velX * 0.012;
    } else {
      const camX = this.playerX * 0.85 + shakeX;
      const camY = this.playerY + 10.5;
      const camZ = this.playerZ * 0.85 + 2.8 + shakeZ;
      this.camera.position.set(camX, camY, camZ);
      this.camera.lookAt(this.playerX * 0.92, this.playerY - 14, this.playerZ * 0.92);
    }
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    color: number,
    count: number,
    speedMult = 1
  ): void {
    const tex = getParticleGlowTexture();
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: tex,
        color,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x, y, z);
      const startScale = 0.5 + Math.random() * 0.7;
      sprite.scale.setScalar(startScale);
      this.particleGroup.add(sprite);

      const theta = Math.random() * Math.PI * 2;
      const spd = (4 + Math.random() * 9) * speedMult;
      this.particles.push({
        sprite,
        vx: Math.cos(theta) * spd,
        vy: (2 + Math.random() * 8) * speedMult,
        vz: Math.sin(theta) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        startScale,
      });
    }
  }

  private updateParticles(dt: number): void {
    this.particles = this.particles.filter((p) => {
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particleGroup.remove(p.sprite);
        p.sprite.material.dispose();
        return false;
      }
      const t = p.life / p.maxLife;
      p.sprite.position.x += p.vx * dt;
      p.sprite.position.y += p.vy * dt;
      p.sprite.position.z += p.vz * dt;
      p.vy -= 14 * dt;
      p.sprite.material.opacity = 1 - t;
      p.sprite.scale.setScalar(p.startScale * (1 - t * 0.6));
      return true;
    });
  }

  private emitHud(isBraking = false): void {
    if (!this.onHudUpdate) return;
    const totalDepth = this.activeLevel ? this.activeLevel.depth : 0;
    const depthMeters = this.activeLevel
      ? Math.max(0, Math.min(totalDepth, Math.round(totalDepth - this.playerY)))
      : Math.max(0, Math.round(-this.playerY));
    const remainingMeters = this.activeLevel ? Math.max(0, Math.round(this.playerY)) : 0;

    // Detect fast-approaching hazard intersecting current XZ within 5..56m below spirit
    let warning: HazardWarning = { active: false, xNorm: 0, urgency: 0 };
    let nearestThreatDist = 999;
    for (const obs of this.activeObstacles) {
      if (obs.passed || obs.isCheckpoint) continue;
      const dy = this.playerY - obs.blueprint.y;
      if (dy > 4 && dy < 56 && dy < nearestThreatDist) {
        if (this.testObstacleXZ(obs).hit) {
          nearestThreatDist = dy;
          const xNorm = THREE.MathUtils.clamp((this.playerX - obs.currX) / 10, -0.85, 0.85);
          warning = {
            active: true,
            xNorm,
            urgency: 1 - dy / 56,
          };
        }
      }
    }

    this.onHudUpdate({
      mode: this.mode,
      phase: this.phase,
      levelId: this.activeLevel?.id ?? 0,
      title: this.activeLevel?.title ?? 'Endless Abyss',
      biomeName: BIOME_THEMES[this.currentBiome].name,
      accentHex: BIOME_THEMES[this.currentBiome].accentHex,
      depthMeters,
      totalDepth,
      remainingMeters,
      speedMps: Math.round(this.fallSpeed),
      score: Math.floor(this.score),
      pearls: this.pearls,
      shields: this.shields,
      maxShields: this.maxShields,
      brakeEnergy: this.brakeEnergy,
      isBraking,
      combo: this.combo,
      cameraMode: this.cameraMode,
      warning,
    });
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleResize = (): void => {
    const w = this.container.clientWidth;
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public dispose(): void {
    cancelAnimationFrame(this.animFrameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.dispose();
  }
}
