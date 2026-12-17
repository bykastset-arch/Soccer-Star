import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import type {
  Club,
  EpisodeOutcome,
  MatchEpisode,
  PlayerAppearance,
  PlayerAttributes,
  ShotTelemetry,
  ShotType,
  SkillMoveId,
} from '../types/game';
import {
  createBallModel,
  createGoalModel,
  createPlayerModel,
  createStadium,
  type BallRig,
  type GoalRig,
  type PlayerRig,
  type StadiumRig,
} from './models';
import { createContactShadowTexture } from './textures';

export type EngineMode = 'title' | 'dribble' | 'shot' | 'training_shot' | 'training_dribble';

export interface EngineCallbacks {
  onDribbleSuccess?: (pos: THREE.Vector3) => void;
  onFeintTriggered?: (skill: SkillMoveId, dodgedDefender: boolean) => void;
  onShotLaunched?: (telemetry: ShotTelemetry) => void;
  onEpisodeResolved?: (outcome: EpisodeOutcome, isTopCorner: boolean) => void;
  onSwipePreview?: (points: { x: number; y: number }[], telemetry: ShotTelemetry | null) => void;
  onShotCharge?: (power: number, shotType: ShotType, aimX: number, aimY: number) => void;
  onSkillCooldowns?: (cooldowns: Record<SkillMoveId, number>) => void;
}

interface DefenderActor {
  rig: PlayerRig;
  x: number;
  z: number;
  baseZ: number;
  speed: number;
  state: 'chase' | 'windup' | 'tackle' | 'stunned' | 'beaten';
  timer: number;
  tackleDirX: number;
  tackleDirZ: number;
  jumpReaction: boolean;
  ringMesh: THREE.Mesh;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

type GkActionType =
  | 'ready'
  | 'center_save'
  | 'jump_high'
  | 'dive_low_left'
  | 'dive_low_right'
  | 'dive_high_left'
  | 'dive_high_right'
  | 'save_celebrate';

const BALL_RADIUS = 0.14;
const GOAL_Z = -52.5;
const GOAL_HALF_W = 3.66;
const GOAL_HEIGHT = 2.44;
const GOAL_DEPTH = 2.2;
const POST_RADIUS = 0.065;
const AIR_DRAG = 0.011;
const GRAVITY = 9.81;

// Pre-allocated math helpers outside render loop (zero per-frame GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _spinAxis = new THREE.Vector3();
const _qStep = new THREE.Quaternion();
const _prevBall = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _gkLeftHand = new THREE.Vector3();
const _gkRightHand = new THREE.Vector3();
const _gkLeftForearm = new THREE.Vector3();
const _gkRightForearm = new THREE.Vector3();
const _gkTorso = new THREE.Vector3();
const _gkPelvis = new THREE.Vector3();
const _gkHead = new THREE.Vector3();
const _goalPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -GOAL_Z); // z = -52.5 => z + 52.5 = 0
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

const POST_LEFT_BOT = new THREE.Vector3(-GOAL_HALF_W, 0, GOAL_Z);
const POST_LEFT_TOP = new THREE.Vector3(-GOAL_HALF_W, GOAL_HEIGHT, GOAL_Z);
const POST_RIGHT_BOT = new THREE.Vector3(GOAL_HALF_W, 0, GOAL_Z);
const POST_RIGHT_TOP = new THREE.Vector3(GOAL_HALF_W, GOAL_HEIGHT, GOAL_Z);
const GOAL_FRAME_SEGMENTS: [THREE.Vector3, THREE.Vector3][] = [
  [POST_LEFT_BOT, POST_LEFT_TOP],
  [POST_RIGHT_BOT, POST_RIGHT_TOP],
  [POST_LEFT_TOP, POST_RIGHT_TOP],
];

function closestPointOnSegment(
  p: THREE.Vector3,
  a: THREE.Vector3,
  b: THREE.Vector3,
  out: THREE.Vector3
): THREE.Vector3 {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abz = b.z - a.z;
  const lenSq = abx * abx + aby * aby + abz * abz;
  if (lenSq < 1e-8) return out.copy(a);
  const t = THREE.MathUtils.clamp(
    ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / lenSq,
    0,
    1
  );
  return out.set(a.x + abx * t, a.y + aby * t, a.z + abz * t);
}

export class SoccerEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private isMobile: boolean;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private paused = false;

  private stadium!: StadiumRig;
  private goal!: GoalRig;
  private ball!: BallRig;
  private playerRig: PlayerRig | null = null;
  private gkRig: PlayerRig | null = null;
  private wallRigs: PlayerRig[] = [];
  private defenders: DefenderActor[] = [];
  private aimDots: THREE.Mesh[] = [];
  private aimReticle!: THREE.Group;
  private particles: Particle[] = [];
  private shadowTex: THREE.Texture;

  private mode: EngineMode = 'title';
  private callbacks: EngineCallbacks = {};

  // Player & Club config
  private playerAttrs: PlayerAttributes = {
    shooting: 60,
    curve: 60,
    dribbling: 60,
    pace: 60,
    skills: 60,
    stamina: 60,
  };
  private playerClub: Club | null = null;
  private opponentClub: Club | null = null;
  private playerAppearance: PlayerAppearance = {
    skinTone: '#e5b892',
    hairColor: '#18181b',
    hairStyle: 'fade',
    bootColor: '#10b981',
  };
  private playerNumber = 10;

  // Match / Episode state
  private currentEpisode: MatchEpisode | null = null;
  private episodePhase: 'idle' | 'active' | 'kick_anim' | 'flight' | 'celebrating' = 'idle';
  private phaseTimer = 0;
  private hitstopTimer = 0;
  private timeScale = 1.0;
  private simTime = 0;
  private shakeIntensity = 0;
  private crowdExcitement = 0.15;

  // Dribble state
  private playerPos = new THREE.Vector3(0, 0, -22);
  private playerVelX = 0;
  private activeSkill: SkillMoveId | null = null;
  private skillTimer = 0;
  private skillDuration = 0.45;
  private skillDir = 1;
  private skillCooldowns: Record<SkillMoveId, number> = {
    elastico: 0,
    roulette: 0,
    stepover: 0,
    rainbow: 0,
    nutmeg: 0,
  };
  private heldKeys = new Set<string>();
  private touchSteerX = 0;
  private touchSprint = false;
  private isDribbleSwiping = false;
  private dribbleSwipeStartTime = 0;
  private dribbleSwipePoints: { x: number; y: number }[] = [];

  // Shot configuration & striker kick animation
  private shotType: ShotType = 'normal';
  private kickStartPos = new THREE.Vector3();
  private kickPlantPos = new THREE.Vector3();
  private kickBallLaunched = false;
  private pendingLaunchParams: {
    vel: THREE.Vector3;
    spinY: number;
    spinX: number;
    power: number;
    curve: number;
    loft: number;
    shotType: ShotType;
    targetX: number;
    targetY: number;
  } | null = null;

  // Ball physics state
  private ballPos = new THREE.Vector3(0, BALL_RADIUS, -33);
  private ballVel = new THREE.Vector3();
  private ballSpinY = 0; // lateral curve spin
  private ballSpinX = 0; // topspin / backspin
  private ballKnucklePhase = 0;
  private ballKnuckleAmp = 0;
  private shotResolved = false;
  private goalAwarded = false;
  private hitPostBeforeGoal = false;

  // Goalkeeper AI state (strictly reactive AFTER kick impact)
  private gkPos = new THREE.Vector3(0, 0, -51.8);
  private gkAction: GkActionType = 'ready';
  private gkReactionDelay = 0.16;
  private gkDiveTimer = 0;
  private gkDiveDuration = 0.68;
  private gkStartX = 0;
  private gkTargetX = 0;
  private gkPeakY = 0.4;
  private gkTargetRotZ = 0;
  private gkSavedBall = false;
  private gkTouchCooldown = 0;

  // Swipe & Hold-Shot Input State
  private isSwiping = false;
  private swipeStartTime = 0;
  private swipePoints: { x: number; y: number }[] = [];
  private aimWorldX = 0; // -4.5 .. 4.5 on goal plane
  private aimWorldY = 1.15; // 0.22 .. 2.75 on goal plane
  private holdPower = 0;
  private chargingShot = false;

  // Camera smoothing
  private camPosCurrent = new THREE.Vector3(0, 12, 18);
  private camLookCurrent = new THREE.Vector3(0, 1, -20);

  constructor(container: HTMLElement, callbacks: EngineCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isMobile =
      typeof navigator !== 'undefined' &&
      /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent);

    // Create single WebGL context with graceful Android WebView fallback
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !this.isMobile,
        powerPreference: 'high-performance',
      });
    } catch {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'default',
      });
    }
    this.renderer = renderer;

    this.isSoftwareGl = (() => {
      try {
        const gl = this.renderer.getContext();
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    const maxDpr = this.isMobile ? 1.5 : 2;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = this.isMobile ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.style.userSelect = 'none';
    (this.renderer.domElement.style as unknown as { webkitUserSelect?: string }).webkitUserSelect = 'none';
    (this.renderer.domElement.style as unknown as { webkitTouchCallout?: string }).webkitTouchCallout = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#091322');
    this.scene.fog = new THREE.FogExp2('#091322', 0.0068);

    const initW = container.clientWidth || window.innerWidth;
    const initH = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, initW / Math.max(1, initH), 0.1, 260);
    this.updateCameraFov(initW, initH);
    this.camera.position.copy(this.camPosCurrent);

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      // Fallback safely on mobile WebGL drivers without half-float PMREM support
    }

    this.shadowTex = createContactShadowTexture();
    this.setupLights();
    this.buildWorld();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Non-fatal on restricted mobile WebGL contexts
      }
    }

    this.startLoop();
  }

  private updateCameraFov(w: number, h: number) {
    const aspect = w / Math.max(1, h);
    this.camera.aspect = aspect;
    // Preserve comfortable horizontal pitch/goal visibility on narrow portrait smartphones
    if (aspect < 1.15) {
      const baseHalfRad = THREE.MathUtils.degToRad(48 * 0.5);
      const effAspect = Math.max(aspect, 0.42);
      const factor = Math.min(1.65, 1.15 / effAspect);
      const portraitFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(baseHalfRad) * factor));
      this.camera.fov = THREE.MathUtils.clamp(portraitFov, 48, 69);
    } else {
      this.camera.fov = 48;
    }
    this.camera.updateProjectionMatrix();
  }

  private setupLights() {
    const hemi = new THREE.HemisphereLight('#7dd3fc', '#14532d', 0.72);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 1.85);
    keyLight.position.set(22, 34, 18);
    keyLight.castShadow = true;
    const shadowSize = this.isMobile ? 1024 : 2048;
    keyLight.shadow.mapSize.width = shadowSize;
    keyLight.shadow.mapSize.height = shadowSize;
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 110;
    const d = 32;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.camera.updateProjectionMatrix();
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    keyLight.target.position.set(0, 0, -35);
    this.scene.add(keyLight.target);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#bae6fd', 0.82);
    rimLight.position.set(-28, 26, -65);
    this.scene.add(rimLight);
  }

  private buildWorld() {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.stadium = createStadium(maxAniso);
    this.scene.add(this.stadium.group);

    this.goal = createGoalModel();
    this.goal.group.position.set(0, 0, GOAL_Z);
    this.scene.add(this.goal.group);

    this.ball = createBallModel(maxAniso, this.shadowTex);
    this.scene.add(this.ball.group);
    this.scene.add(this.ball.shadow);

    // Pre-allocate 22 aim trajectory dots
    const dotGeo = new THREE.SphereGeometry(0.085, 10, 10);
    for (let i = 0; i < 22; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#10b981',
        transparent: true,
        opacity: 0.88,
      });
      const dot = new THREE.Mesh(dotGeo, mat);
      dot.visible = false;
      this.scene.add(dot);
      this.aimDots.push(dot);
    }

    // 3D Target Reticle on the goal plane (visible while aiming shot)
    this.aimReticle = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(0.24, 0.31, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#34d399',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    const centerDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.06, 16),
      new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    this.aimReticle.add(ring);
    this.aimReticle.add(centerDot);
    this.aimReticle.position.set(0, 1.15, GOAL_Z + 0.05);
    this.aimReticle.visible = false;
    this.scene.add(this.aimReticle);

    // Pre-allocate 28 particle meshes
    const pGeo = new THREE.BoxGeometry(0.09, 0.09, 0.09);
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#4ade80' });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.6 });
    }
  }

  public setCallbacks(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
  }

  public setPaused(paused: boolean) {
    this.paused = paused;
  }

  public setShotType(shotType: ShotType) {
    this.shotType = shotType;
    if (shotType === 'low') {
      this.aimWorldY = Math.min(this.aimWorldY, 0.55);
    }
    this.updateReticleAndPreview();
  }

  public setAimCorner(normX: number, normY: number) {
    // normX: -1..1 (left..right), normY: 0..1 (low..top)
    this.aimWorldX = THREE.MathUtils.clamp(normX * 3.25, -4.4, 4.4);
    this.aimWorldY = THREE.MathUtils.clamp(0.24 + normY * 1.98, 0.22, 2.75);
    if (this.shotType === 'low') {
      this.aimWorldY = Math.min(this.aimWorldY, 0.58);
    }
    this.updateReticleAndPreview();
  }

  public beginChargeShot() {
    if (this.paused) return;
    if ((this.mode !== 'shot' && this.mode !== 'training_shot') || this.episodePhase !== 'active') return;
    this.chargingShot = true;
    this.holdPower = 0.2;
  }

  public releaseChargeShot() {
    if (!this.chargingShot) return;
    this.chargingShot = false;
    if ((this.mode !== 'shot' && this.mode !== 'training_shot') || this.episodePhase !== 'active') {
      this.holdPower = 0;
      return;
    }
    const power = THREE.MathUtils.clamp(this.holdPower, 0.28, 1.0);
    this.holdPower = 0;
    this.callbacks.onShotCharge?.(0, this.shotType, this.aimWorldX, this.aimWorldY);

    const curveDir =
      this.shotType === 'curve'
        ? Math.abs(this.aimWorldX) > 0.4
          ? -Math.sign(this.aimWorldX) * 0.85
          : 0.75
        : this.shotType === 'normal'
        ? -Math.sign(this.aimWorldX) * 0.2
        : 0;

    this.launchShotToTarget(this.aimWorldX, this.aimWorldY, power, curveDir, this.shotType);
  }

  public configureActors(
    playerClub: Club,
    opponentClub: Club,
    appearance: PlayerAppearance,
    jerseyNumber: number,
    attrs: PlayerAttributes
  ) {
    this.playerClub = playerClub;
    this.opponentClub = opponentClub;
    this.playerAppearance = appearance;
    this.playerNumber = jerseyNumber;
    this.playerAttrs = attrs;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    if (this.playerRig) {
      this.scene.remove(this.playerRig.group);
      this.playerRig.dispose();
    }
    this.playerRig = createPlayerModel({
      primaryColor: playerClub.primaryColor,
      secondaryColor: playerClub.secondaryColor,
      accentColor: playerClub.accentColor,
      jerseyNumber,
      skinTone: appearance.skinTone,
      hairColor: appearance.hairColor,
      hairStyle: appearance.hairStyle,
      bootColor: appearance.bootColor,
      maxAnisotropy: maxAniso,
      shadowTexture: this.shadowTex,
    });
    this.scene.add(this.playerRig.group);

    if (this.gkRig) {
      this.scene.remove(this.gkRig.group);
      this.gkRig.dispose();
    }
    this.gkRig = createPlayerModel({
      primaryColor: '#eab308',
      secondaryColor: '#0f172a',
      accentColor: '#ffffff',
      jerseyNumber: 1,
      skinTone: '#e5b892',
      hairColor: '#18181b',
      hairStyle: 'short',
      bootColor: '#0f172a',
      isGoalkeeper: true,
      maxAnisotropy: maxAniso,
      shadowTexture: this.shadowTex,
    });
    this.scene.add(this.gkRig.group);
  }

  public startTitleScene() {
    this.mode = 'title';
    this.episodePhase = 'idle';
    this.clearDefenders();
    this.clearWall();
    this.hideAimDots();
    this.aimReticle.visible = false;

    if (this.playerRig) {
      this.playerRig.group.position.set(0, 0, -39);
      this.playerRig.group.rotation.set(0, Math.PI, 0);
      this.resetRigPose(this.playerRig);
    }
    if (this.gkRig) {
      this.gkRig.group.position.set(0, 0, -51.8);
      this.gkRig.group.rotation.set(0, 0, 0);
      this.resetRigPose(this.gkRig);
    }
    this.ballPos.set(0, BALL_RADIUS, -39.9);
    this.ball.group.position.copy(this.ballPos);
    this.ball.shadow.position.set(0, 0.02, -39.9);
    this.crowdExcitement = 0.25;
  }

  public startEpisode(episode: MatchEpisode, forcePhase?: 'dribble' | 'shot') {
    this.currentEpisode = episode;
    this.shotResolved = false;
    this.goalAwarded = false;
    this.hitPostBeforeGoal = false;
    this.isSwiping = false;
    this.swipePoints = [];
    this.isDribbleSwiping = false;
    this.dribbleSwipePoints = [];
    this.timeScale = 1.0;
    this.chargingShot = false;
    this.holdPower = 0;
    this.pendingLaunchParams = null;
    this.hideAimDots();
    this.aimReticle.visible = false;
    this.clearDefenders();
    this.clearWall();
    this.crowdExcitement = 0.2;

    this.skillCooldowns = { elastico: 0, roulette: 0, stepover: 0, rainbow: 0, nutmeg: 0 };
    this.activeSkill = null;
    this.callbacks.onSkillCooldowns?.({ ...this.skillCooldowns });

    const useDribble =
      forcePhase === 'dribble' ||
      (!forcePhase && (episode.type === 'dribble_to_shot' || episode.type === 'one_on_one'));

    if (useDribble) {
      this.startDribblePhase(episode);
    } else {
      this.startShotPhase(episode);
    }
  }

  public startTrainingShot(distance = 22, angleDeg = 0, hasWall = true, gkRating = 0.65) {
    const ep: MatchEpisode = {
      index: 0,
      minute: 45,
      type: 'free_kick',
      distanceMeters: distance,
      angleDeg,
      defendersCount: 0,
      hasWall,
      gkRating,
    };
    this.mode = 'training_shot';
    this.startEpisode(ep, 'shot');
  }

  public startTrainingDribble(defendersCount = 3) {
    const ep: MatchEpisode = {
      index: 0,
      minute: 30,
      type: 'dribble_to_shot',
      distanceMeters: 20,
      angleDeg: 0,
      defendersCount,
      hasWall: false,
      gkRating: 0.65,
    };
    this.mode = 'training_dribble';
    this.startEpisode(ep, 'dribble');
  }

  private startDribblePhase(episode: MatchEpisode) {
    this.mode = this.mode === 'training_dribble' ? 'training_dribble' : 'dribble';
    this.episodePhase = 'active';
    this.phaseTimer = 0;
    this.timeScale = 1.0;
    this.isDribbleSwiping = false;
    this.dribbleSwipePoints = [];

    this.playerPos.set((Math.random() - 0.5) * 4, 0, -14);
    this.playerVelX = 0;
    this.ballPos.set(this.playerPos.x, BALL_RADIUS, this.playerPos.z - 0.85);
    this.ballVel.set(0, 0, 0);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const opp = this.opponentClub;
    const count = Math.max(1, episode.defendersCount);
    for (let i = 0; i < count; i++) {
      const rig = createPlayerModel({
        primaryColor: opp?.primaryColor || '#ef4444',
        secondaryColor: opp?.secondaryColor || '#1e293b',
        accentColor: opp?.accentColor || '#ffffff',
        jerseyNumber: 3 + i * 2,
        skinTone: '#e5b892',
        hairColor: '#18181b',
        hairStyle: i % 2 === 0 ? 'short' : 'fade',
        bootColor: '#0f172a',
        maxAnisotropy: maxAniso,
        shadowTexture: this.shadowTex,
      });
      const dz = -21.5 - i * (11 / Math.max(1, count));
      const dx = (i % 2 === 0 ? -1 : 1) * (1.8 + Math.random() * 2.5);
      rig.group.position.set(dx, 0, dz);
      this.scene.add(rig.group);

      const ringGeo = new THREE.RingGeometry(0.45, 0.62, 24);
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#ef4444',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(dx, 0.03, dz);
      this.scene.add(ringMesh);

      this.defenders.push({
        rig,
        x: dx,
        z: dz,
        baseZ: dz,
        speed: 4.5 + episode.gkRating * 2.8,
        state: 'chase',
        timer: 0,
        tackleDirX: 0,
        tackleDirZ: 1,
        jumpReaction: false,
        ringMesh,
      });
    }

    this.resetGoalkeeper();
  }

  public startShotPhase(episode: MatchEpisode, customBallPos?: THREE.Vector3) {
    this.mode = this.mode === 'training_shot' ? 'training_shot' : 'shot';
    this.episodePhase = 'active';
    this.phaseTimer = 0;
    this.activeSkill = null;
    this.touchSteerX = 0;
    this.touchSprint = false;
    this.isDribbleSwiping = false;
    this.dribbleSwipePoints = [];
    this.timeScale = 1.0;
    this.callbacks.onSwipePreview?.([], null);
    this.shotResolved = false;
    this.goalAwarded = false;
    this.hitPostBeforeGoal = false;
    this.kickBallLaunched = false;
    this.pendingLaunchParams = null;
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.clearDefenders();
    this.clearWall();

    if (customBallPos) {
      this.ballPos.copy(customBallPos);
      this.ballPos.y = BALL_RADIUS;
    } else {
      const dist = episode.distanceMeters;
      const rad = THREE.MathUtils.degToRad(episode.angleDeg);
      const bx = Math.sin(rad) * dist;
      const bz = GOAL_Z + Math.cos(rad) * dist;
      this.ballPos.set(bx, BALL_RADIUS, bz);
    }

    this.ballVel.set(0, 0, 0);
    this.ballSpinY = 0;
    this.ballSpinX = 0;
    this.ball.group.position.copy(this.ballPos);
    this.ball.shadow.position.set(this.ballPos.x, 0.02, this.ballPos.z);

    // Position striker behind & slightly left of ball for natural right-foot run-up
    const toGoal = _v1.set(0 - this.ballPos.x, 0, GOAL_Z - this.ballPos.z).normalize();
    const right = _v2.set(-toGoal.z, 0, toGoal.x);
    this.kickStartPos.copy(this.ballPos).addScaledVector(toGoal, -2.15).addScaledVector(right, -0.75);
    this.kickStartPos.y = 0;
    // Plant foot stops beside ball (never on top of ball!)
    this.kickPlantPos.copy(this.ballPos).addScaledVector(toGoal, -0.58).addScaledVector(right, -0.26);
    this.kickPlantPos.y = 0;

    this.playerPos.copy(this.kickStartPos);
    if (this.playerRig) {
      this.playerRig.group.position.copy(this.playerPos);
      this.playerRig.group.lookAt(0, 0, GOAL_Z);
      this.resetRigPose(this.playerRig);
    }

    // Optional defensive wall on free kicks
    if (episode.hasWall) {
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      const opp = this.opponentClub;
      const wallDist = 9.15;
      const wallCenter = this.ballPos.clone().addScaledVector(toGoal, wallDist);
      const wallCount = 3 + (episode.gkRating > 0.7 ? 1 : 0);
      for (let i = 0; i < wallCount; i++) {
        const offset = (i - (wallCount - 1) / 2) * 0.68;
        const rig = createPlayerModel({
          primaryColor: opp?.primaryColor || '#ef4444',
          secondaryColor: opp?.secondaryColor || '#1e293b',
          accentColor: opp?.accentColor || '#ffffff',
          jerseyNumber: 4 + i,
          skinTone: '#d4a373',
          hairColor: '#18181b',
          hairStyle: 'short',
          bootColor: '#0f172a',
          maxAnisotropy: maxAniso,
          shadowTexture: this.shadowTex,
        });
        rig.group.position.set(wallCenter.x + right.x * offset, 0, wallCenter.z + right.z * offset);
        rig.group.lookAt(this.ballPos.x, 0, this.ballPos.z);
        this.scene.add(rig.group);
        this.wallRigs.push(rig);
      }
    }

    this.resetGoalkeeper();
    this.aimWorldX = 0;
    this.aimWorldY = this.shotType === 'low' ? 0.42 : 1.15;
    this.holdPower = 0;
    this.chargingShot = false;
    this.aimReticle.visible = true;
    this.updateReticleAndPreview();
  }

  private resetGoalkeeper() {
    this.gkPos.set(0, 0, -51.75);
    this.gkStartX = 0;
    this.gkTargetX = 0;
    this.gkAction = 'ready';
    this.gkDiveTimer = 0;
    this.gkSavedBall = false;
    this.gkTouchCooldown = 0;
    if (this.gkRig) {
      this.gkRig.group.position.copy(this.gkPos);
      this.gkRig.group.rotation.set(0, 0, 0);
      this.resetRigPose(this.gkRig);
      // Natural goalkeeper ready stance (knees bent slightly, gloves up)
      this.gkRig.torso.rotation.x = 0.16;
      this.gkRig.leftArm.rotation.set(-0.65, 0, 0.42);
      this.gkRig.rightArm.rotation.set(-0.65, 0, -0.42);
    }
  }

  public triggerSkillMove(skill: SkillMoveId, forcedDir?: -1 | 1) {
    if (this.paused) return;
    if (this.mode !== 'dribble' && this.mode !== 'training_dribble') return;
    if (this.episodePhase !== 'active') return;
    if (this.activeSkill !== null || this.skillCooldowns[skill] > 0) return;

    const skillBonus = (this.playerAttrs.skills - 50) / 50;
    const baseCd = skill === 'rainbow' ? 1.85 : skill === 'nutmeg' ? 2.0 : 1.15;
    this.skillCooldowns[skill] = Math.max(0.65, baseCd - skillBonus * 0.45);
    this.activeSkill = skill;
    this.skillTimer = 0;
    this.skillDuration =
      skill === 'roulette' ? 0.54 : skill === 'rainbow' ? 0.64 : skill === 'stepover' ? 0.46 : 0.42;

    if (forcedDir !== undefined) {
      this.skillDir = forcedDir;
    } else if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) {
      this.skillDir = -1;
    } else if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) {
      this.skillDir = 1;
    } else {
      const nearest = this.findNearestDefender();
      this.skillDir = nearest && nearest.x >= this.playerPos.x ? -1 : 1;
    }

    soundEngine.playFeint();
    this.spawnParticles(this.playerPos.x, 0.1, this.playerPos.z, '#a3e635', 8);

    let dodged = false;
    for (const def of this.defenders) {
      if (def.state === 'beaten' || def.state === 'stunned') continue;
      const relX = def.x - this.playerPos.x;
      const dist = Math.hypot(relX, def.z - this.playerPos.z);

      // Too far: defender adjusts line without biting
      if (dist > 4.6) continue;
      // Defender already behind player
      if (def.z > this.playerPos.z + 0.7) {
        def.state = 'beaten';
        def.timer = 0.9;
        continue;
      }

      if (skill === 'rainbow') {
        // Rainbow flick works best when defender is closing in ahead (0.8m - 4.0m)
        if (dist >= 0.8 && Math.abs(relX) < 1.7) {
          dodged = true;
          def.state = 'stunned';
          def.jumpReaction = true;
          def.timer = 1.2;
        }
      } else if (skill === 'nutmeg') {
        // Nutmeg requires upright squared defender, fails if defender is already sliding low
        if (Math.abs(relX) < 1.4 && def.state !== 'tackle') {
          dodged = true;
          def.state = 'stunned';
          def.jumpReaction = false;
          def.timer = 1.25;
        }
      } else if (skill === 'roulette') {
        if (dist >= 0.75 && dist <= 4.1) {
          dodged = true;
          def.state = 'beaten';
          def.jumpReaction = false;
          def.tackleDirX = -this.skillDir;
          def.timer = 1.1;
        }
      } else {
        // Directional feints (elastico / stepover):
        // Swiping straight into an upright defender standing directly in the exit lane triggers an intercept!
        const swipedIntoDefender =
          Math.abs(relX) < 0.95 &&
          Math.sign(relX || 1) === this.skillDir &&
          def.state === 'chase' &&
          dist < 3.2;

        if (swipedIntoDefender) {
          def.state = 'windup';
          def.timer = 0.16;
          def.tackleDirX = Math.sign(this.playerPos.x + this.skillDir * 1.1 - def.x || this.skillDir);
          def.tackleDirZ = 0.75;
        } else if (dist >= 0.65) {
          // Defender bites on the feint and shifts the wrong way!
          dodged = true;
          def.state = 'beaten';
          def.jumpReaction = false;
          def.tackleDirX = -this.skillDir;
          def.timer = 1.05;
        }
      }
    }

    if (dodged) {
      this.crowdExcitement = Math.min(1, this.crowdExcitement + 0.25);
      soundEngine.playCrowdRoar('cheer');
    }
    this.callbacks.onFeintTriggered?.(skill, dodged);
    this.callbacks.onSkillCooldowns?.({ ...this.skillCooldowns });
  }

  public setTouchSteer(steerX: number) {
    this.touchSteerX = THREE.MathUtils.clamp(steerX, -1, 1);
  }

  public setTouchSprint(active: boolean) {
    this.touchSprint = active;
  }

  private findNearestDefender(): DefenderActor | null {
    let best: DefenderActor | null = null;
    let bestD = Infinity;
    for (const d of this.defenders) {
      const dist = Math.hypot(d.x - this.playerPos.x, d.z - this.playerPos.z);
      if (dist < bestD) {
        bestD = dist;
        best = d;
      }
    }
    return best;
  }

  private clearDefenders() {
    for (const d of this.defenders) {
      this.scene.remove(d.rig.group);
      this.scene.remove(d.ringMesh);
      d.rig.dispose();
      d.ringMesh.geometry.dispose();
      (d.ringMesh.material as THREE.Material).dispose();
    }
    this.defenders = [];
  }

  private clearWall() {
    for (const w of this.wallRigs) {
      this.scene.remove(w.group);
      w.dispose();
    }
    this.wallRigs = [];
  }

  private hideAimDots() {
    for (const d of this.aimDots) d.visible = false;
  }

  private resetRigPose(rig: PlayerRig) {
    rig.bodyPivot.position.set(0, 0, 0);
    rig.bodyPivot.rotation.set(0, 0, 0);
    rig.torso.rotation.set(0, 0, 0);
    rig.head.rotation.set(0, 0, 0);
    rig.leftLeg.rotation.set(0, 0, 0);
    rig.rightLeg.rotation.set(0, 0, 0);
    rig.leftArm.rotation.set(0, 0, 0);
    rig.rightArm.rotation.set(0, 0, 0);
  }

  private spawnParticles(x: number, y: number, z: number, colorHex: string, count: number) {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.life <= 0) {
        p.life = 0.45 + Math.random() * 0.35;
        p.maxLife = p.life;
        p.mesh.position.set(x, y, z);
        (p.mesh.material as THREE.MeshBasicMaterial).color.set(colorHex);
        p.mesh.visible = true;
        p.vx = (Math.random() - 0.5) * 4.5;
        p.vy = 2.0 + Math.random() * 3.8;
        p.vz = (Math.random() - 0.5) * 4.5;
        spawned++;
        if (spawned >= count) break;
      }
    }
  }

  private projectScreenToGoalPlane(nx: number, ny: number): { x: number; y: number } | null {
    _ndc.set(nx * 2 - 1, -(ny * 2 - 1));
    _raycaster.setFromCamera(_ndc, this.camera);
    const hit = new THREE.Vector3();
    if (_raycaster.ray.intersectPlane(_goalPlane, hit)) {
      return {
        x: THREE.MathUtils.clamp(hit.x, -5.2, 5.2),
        y: THREE.MathUtils.clamp(hit.y, 0.22, 3.6),
      };
    }
    return null;
  }

  private bindEvents() {
    const dom = this.renderer.domElement;

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.updateCameraFov(w, h);
      this.renderer.setSize(w, h);
    };
    const onOrientation = () => {
      window.setTimeout(onResize, 120);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onOrientation);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(this.container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.paused = true;
    };
    const onContextRestored = () => {
      this.paused = false;
    };
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    const onKeyDown = (e: KeyboardEvent) => {
      this.heldKeys.add(e.code);
      if (this.paused) return;

      if (this.mode === 'dribble' || this.mode === 'training_dribble') {
        if (e.code === 'Digit1' || e.code === 'Space') {
          e.preventDefault();
          this.triggerSkillMove('elastico');
        } else if (e.code === 'Digit2' || e.code === 'KeyQ') {
          this.triggerSkillMove('roulette');
        } else if (e.code === 'Digit3' || e.code === 'KeyE') {
          this.triggerSkillMove('stepover');
        } else if (e.code === 'Digit4' || e.code === 'KeyR') {
          this.triggerSkillMove('rainbow');
        } else if (e.code === 'Digit5' || e.code === 'KeyF') {
          this.triggerSkillMove('nutmeg');
        }
      } else if ((this.mode === 'shot' || this.mode === 'training_shot') && this.episodePhase === 'active') {
        if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
          e.preventDefault();
          if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
          this.beginChargeShot();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.heldKeys.delete(e.code);
      if ((e.code === 'Space' || e.code === 'Enter') && this.chargingShot) {
        this.releaseChargeShot();
      }
    };

    const onBlur = () => {
      this.heldKeys.clear();
      this.touchSteerX = 0;
      this.touchSprint = false;
      this.isSwiping = false;
      this.isDribbleSwiping = false;
      this.dribbleSwipePoints = [];
      this.timeScale = 1.0;
      this.chargingShot = false;
      this.holdPower = 0;
      this.callbacks.onSwipePreview?.([], null);
    };

    const onPointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      if (this.paused) return;
      const rect = dom.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;

      if ((this.mode === 'dribble' || this.mode === 'training_dribble') && this.episodePhase === 'active') {
        this.isDribbleSwiping = true;
        this.dribbleSwipeStartTime = performance.now();
        this.dribbleSwipePoints = [{ x: nx, y: ny }];
        dom.setPointerCapture(e.pointerId);
        this.callbacks.onSwipePreview?.(this.dribbleSwipePoints, null);
      } else if ((this.mode === 'shot' || this.mode === 'training_shot') && this.episodePhase === 'active') {
        this.isSwiping = true;
        this.swipeStartTime = performance.now();
        this.swipePoints = [{ x: nx, y: ny }];
        dom.setPointerCapture(e.pointerId);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.paused) return;
      const rect = dom.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;

      if (this.isDribbleSwiping) {
        const last = this.dribbleSwipePoints[this.dribbleSwipePoints.length - 1];
        if (!last || Math.hypot(nx - last.x, ny - last.y) > 0.008) {
          this.dribbleSwipePoints.push({ x: nx, y: ny });
          this.callbacks.onSwipePreview?.(this.dribbleSwipePoints, null);
        }
        return;
      }

      if (!this.isSwiping) return;
      const last = this.swipePoints[this.swipePoints.length - 1];
      if (!last || Math.hypot(nx - last.x, ny - last.y) > 0.008) {
        this.swipePoints.push({ x: nx, y: ny });
        const computed = this.computeSwipeShot(this.swipePoints);
        if (computed.valid) {
          this.aimWorldX = computed.targetX;
          this.aimWorldY = computed.targetY;
          this.aimReticle.position.set(this.aimWorldX, this.aimWorldY, GOAL_Z + 0.05);
          this.updateAimPreview(computed.targetX, computed.targetY, computed.telemetry.power, computed.telemetry.curve, this.shotType);
        }
        this.callbacks.onSwipePreview?.(this.swipePoints, computed.valid ? computed.telemetry : null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (this.isDribbleSwiping) {
        this.isDribbleSwiping = false;
        try {
          dom.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        this.callbacks.onSwipePreview?.([], null);

        if ((this.mode === 'dribble' || this.mode === 'training_dribble') && this.episodePhase === 'active') {
          this.processDribbleSwipe(this.dribbleSwipePoints);
        }
        this.dribbleSwipePoints = [];
        return;
      }

      if (!this.isSwiping) return;
      this.isSwiping = false;
      try {
        dom.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      this.callbacks.onSwipePreview?.([], null);

      if ((this.mode === 'shot' || this.mode === 'training_shot') && this.episodePhase === 'active') {
        const computed = this.computeSwipeShot(this.swipePoints);
        if (computed.valid) {
          this.launchShotToTarget(
            computed.targetX,
            computed.targetY,
            computed.telemetry.power,
            computed.telemetry.curve,
            this.shotType
          );
        } else if (this.swipePoints.length >= 1) {
          // Short tap/click on goal moves the target reticle to that exact goal spot!
          const pt = this.swipePoints[this.swipePoints.length - 1];
          const projected = this.projectScreenToGoalPlane(pt.x, pt.y);
          if (projected) {
            this.aimWorldX = THREE.MathUtils.clamp(projected.x, -4.4, 4.4);
            this.aimWorldY =
              this.shotType === 'low'
                ? THREE.MathUtils.clamp(projected.y, 0.22, 0.65)
                : THREE.MathUtils.clamp(projected.y, 0.22, 2.75);
            this.updateReticleAndPreview();
          }
        }
      }
      this.swipePoints = [];
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);

    this.cleanupListeners = () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientation);
      ro?.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
    };
  }

  private cleanupListeners: () => void = () => {};

  private processDribbleSwipe(pts: { x: number; y: number }[]) {
    if (pts.length < 2) return;
    let totalLen = 0;
    let maxY = pts[0].y;
    let maxYIdx = 0;
    for (let i = 1; i < pts.length; i++) {
      totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      if (pts[i].y > maxY) {
        maxY = pts[i].y;
        maxYIdx = i;
      }
    }
    if (totalLen < 0.045) return;

    const start = pts[0];
    const end = pts[pts.length - 1];
    const dx = end.x - start.x;
    const dyUp = start.y - end.y;
    const backDrop = maxY - start.y;
    const forwardAfterBack = maxY - end.y;

    // 1. Back then Forward (down then up on screen) => Rainbow Flick!
    if (backDrop >= 0.038 && forwardAfterBack >= 0.055 && maxYIdx > 0 && maxYIdx < pts.length - 1) {
      this.triggerSkillMove('rainbow');
      return;
    }

    // 2. Horizontal Left / Right swipe => Directional Feint (elastico -> stepover -> roulette fallback)
    if (Math.abs(dx) >= 0.052 && Math.abs(dx) >= Math.abs(dyUp) * 0.65) {
      const dir: -1 | 1 = dx < 0 ? -1 : 1;
      if (this.skillCooldowns.elastico <= 0) {
        this.triggerSkillMove('elastico', dir);
      } else if (this.skillCooldowns.stepover <= 0) {
        this.triggerSkillMove('stepover', dir);
      } else if (this.skillCooldowns.roulette <= 0) {
        this.triggerSkillMove('roulette', dir);
      }
      return;
    }

    // 3. Forward swipe => Nutmeg or Roulette
    if (dyUp >= 0.065) {
      if (this.skillCooldowns.nutmeg <= 0) {
        this.triggerSkillMove('nutmeg');
      } else if (this.skillCooldowns.roulette <= 0) {
        this.triggerSkillMove('roulette');
      }
    }
  }

  private computeSwipeShot(pts: { x: number; y: number }[]): {
    valid: boolean;
    telemetry: ShotTelemetry;
    targetX: number;
    targetY: number;
  } {
    if (pts.length < 2) {
      return { valid: false, telemetry: { power: 0, curve: 0, loft: 0 }, targetX: 0, targetY: 1 };
    }
    const start = pts[0];
    const end = pts[pts.length - 1];
    const dy = start.y - end.y;
    const dx = end.x - start.x;
    const chordLen = Math.hypot(dx, dy);

    let pathLen = 0;
    for (let i = 1; i < pts.length; i++) {
      pathLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    }

    const isUpwardSwipe = dy >= 0.03 && pathLen >= 0.05;
    const isGoalCornerDrag = pathLen >= 0.075 && end.y <= 0.68 && dy >= -0.05;
    if (!isUpwardSwipe && !isGoalCornerDrag) {
      return { valid: false, telemetry: { power: 0, curve: 0, loft: 0 }, targetX: 0, targetY: 1 };
    }

    // Project swipe endpoint onto the actual 3D goal plane so the ball goes to the chosen corner!
    const projected = this.projectScreenToGoalPlane(end.x, end.y);
    const targetX = projected ? projected.x : THREE.MathUtils.clamp(dx * 10, -4.6, 4.6);
    let targetY = projected ? projected.y : THREE.MathUtils.clamp(0.25 + dy * 4.5, 0.22, 2.75);

    if (this.shotType === 'low') {
      targetY = THREE.MathUtils.clamp(targetY * 0.45, 0.22, 0.62);
    }

    // Sine-weighted perpendicular deviation across ALL swipe samples gives smooth, noise-free banana curve
    const safeChord = Math.max(0.01, chordLen);
    let weightedCrossSum = 0;
    let weightSum = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const u = i / (pts.length - 1);
      const w = Math.sin(u * Math.PI);
      const c = (end.x - start.x) * (pts[i].y - start.y) - (end.y - start.y) * (pts[i].x - start.x);
      weightedCrossSum += (c / safeChord) * w;
      weightSum += w;
    }
    const signedBend = weightSum > 0.001 ? weightedCrossSum / weightSum : 0;

    // Power and curve intensity also scale naturally with swipe speed
    const elapsedSec = Math.max(0.08, (performance.now() - this.swipeStartTime) / 1000);
    const swipeSpeed = pathLen / elapsedSec;
    const swipeSpeedBoost = THREE.MathUtils.clamp(swipeSpeed * 0.22, 0, 0.28);
    let power = THREE.MathUtils.clamp((pathLen - 0.05) / 0.36 + swipeSpeedBoost, 0.36, 1.0);
    if (this.shotType === 'power') power = Math.max(0.68, Math.min(1.0, power * 1.15));

    const speedCurveMult = THREE.MathUtils.clamp(0.8 + swipeSpeed * 0.35, 0.75, 1.45);
    let curve = THREE.MathUtils.clamp(signedBend * 8.2 * speedCurveMult, -1.0, 1.0);
    if (this.shotType === 'curve') {
      if (Math.abs(curve) >= 0.14) {
        curve = Math.sign(curve) * THREE.MathUtils.clamp(Math.max(0.68, Math.abs(curve) * 1.2), 0.68, 1.0);
      } else {
        curve = -Math.sign(targetX || 1) * 0.76;
      }
    }

    const loft = THREE.MathUtils.clamp((targetY - 0.2) / 2.4, 0.05, 0.98);

    return {
      valid: true,
      telemetry: { power, curve, loft, shotType: this.shotType, targetX, targetY },
      targetX,
      targetY,
    };
  }

  /**
   * Computes exact initial velocity + spin vectors using iterative forward integration
   * so that the simulated ball passes cleanly through (targetX, targetY, GOAL_Z) under
   * true quadratic drag, gravity, and 3D Magnus spin!
   */
  private solveBallLaunch(
    targetX: number,
    targetY: number,
    power: number,
    curve: number,
    shotType: ShotType
  ): { vel: THREE.Vector3; spinY: number; spinX: number } {
    const shootScale = 0.88 + (this.playerAttrs.shooting / 100) * 0.24;
    const curveScale = 0.78 + (this.playerAttrs.curve / 100) * 0.45;

    let speedMult = 1.0;
    let curveMult = 1.0;
    let topspin = 0;

    if (shotType === 'power') {
      speedMult = 1.24;
      curveMult = 0.45;
      topspin = 1.5;
    } else if (shotType === 'curve') {
      speedMult = 0.96;
      curveMult = 1.38;
      topspin = 3.2; // dipping curler
    } else if (shotType === 'low') {
      speedMult = 1.12;
      curveMult = 0.55;
      topspin = 2.2;
    } else {
      topspin = 1.8;
    }

    const baseSpeed = (16.5 + power * 18.5) * shootScale * speedMult;
    const spinY = THREE.MathUtils.clamp(curve * 11.2 * curveScale * curveMult, -17.5, 17.5);
    const spinX = topspin * (0.5 + power * 0.6);

    // Iterative shooting solver (8 iterations) with ballistic + Magnus initial guess
    const distZ = Math.max(2, Math.abs(GOAL_Z - this.ballPos.z));
    const estTime = distZ / Math.max(10, baseSpeed * 0.9);
    let aimX = targetX + spinY * 0.042 * baseSpeed * estTime * estTime * 0.45;
    let aimY = targetY + 0.5 * GRAVITY * estTime * estTime * 0.82 + spinX * 0.025 * baseSpeed * estTime * estTime * 0.35;
    if (shotType === 'low' && targetY < 0.45) {
      aimY = Math.min(aimY, targetY + 0.5 * GRAVITY * estTime * estTime * 0.65);
    }

    const simPos = new THREE.Vector3();
    const simVel = new THREE.Vector3();

    for (let iter = 0; iter < 10; iter++) {
      const dir = new THREE.Vector3(aimX - this.ballPos.x, aimY - this.ballPos.y, GOAL_Z - this.ballPos.z).normalize();
      simPos.copy(this.ballPos);
      simVel.copy(dir).multiplyScalar(baseSpeed);

      const dtStep = 0.01;
      let arrivedX = aimX;
      let arrivedY = aimY;
      let crossed = false;

      for (let t = 0; t < 3.2; t += dtStep) {
        const sp = simVel.length();
        simVel.multiplyScalar(Math.max(0, 1 - AIR_DRAG * sp * dtStep));
        simVel.y -= GRAVITY * dtStep;

        // 3D Magnus force: sidespin (spinY) curves perpendicular to XZ velocity, topspin (spinX) dips Y
        const ax = -spinY * Math.abs(simVel.z) * 0.042;
        const az = spinY * simVel.x * 0.042;
        const ay = -spinX * sp * 0.025;
        simVel.x += ax * dtStep;
        simVel.y += ay * dtStep;
        simVel.z += az * dtStep;

        const prevX = simPos.x;
        const prevY = simPos.y;
        const prevZ = simPos.z;
        simPos.addScaledVector(simVel, dtStep);

        if (simPos.y <= BALL_RADIUS) {
          simPos.y = BALL_RADIUS;
          if (simVel.y < -0.65) {
            simVel.y = -simVel.y * 0.62;
            simVel.x *= 0.89;
            simVel.z *= 0.89;
          } else {
            simVel.y = 0;
            const fric = Math.max(0, 1 - 1.35 * dtStep);
            simVel.x *= fric;
            simVel.z *= fric;
          }
        }

        if (prevZ > GOAL_Z && simPos.z <= GOAL_Z) {
          const frac = (GOAL_Z - prevZ) / Math.min(-0.001, simPos.z - prevZ);
          arrivedX = THREE.MathUtils.lerp(prevX, simPos.x, frac);
          arrivedY = THREE.MathUtils.lerp(prevY, simPos.y, frac);
          crossed = true;
          break;
        }
      }

      if (!crossed) {
        arrivedX = simPos.x;
        arrivedY = simPos.y;
      }

      // Compensate error smoothly so curved shots always converge into (targetX, targetY)
      aimX += (targetX - arrivedX) * 0.84;
      aimY += (targetY - arrivedY) * 0.86;
    }

    const finalDir = new THREE.Vector3(
      aimX - this.ballPos.x,
      aimY - this.ballPos.y,
      GOAL_Z - this.ballPos.z
    ).normalize();

    return {
      vel: finalDir.multiplyScalar(baseSpeed),
      spinY,
      spinX,
    };
  }

  private updateReticleAndPreview() {
    this.aimReticle.position.set(this.aimWorldX, this.aimWorldY, GOAL_Z + 0.05);
    const previewPower = this.chargingShot ? Math.max(0.3, this.holdPower) : 0.72;
    const previewCurve =
      this.shotType === 'curve'
        ? Math.abs(this.aimWorldX) > 0.4
          ? -Math.sign(this.aimWorldX) * 0.85
          : 0.75
        : 0;
    this.updateAimPreview(this.aimWorldX, this.aimWorldY, previewPower, previewCurve, this.shotType);
  }

  private updateAimPreview(
    targetX: number,
    targetY: number,
    power: number,
    curve: number,
    shotType: ShotType
  ) {
    if (power <= 0.08) {
      this.hideAimDots();
      return;
    }
    const { vel, spinY, spinX } = this.solveBallLaunch(targetX, targetY, power, curve, shotType);
    const simPos = this.ballPos.clone();
    const simVel = vel.clone();
    const subDt = 0.015;
    const stepsPerDot = 2;

    for (let i = 0; i < this.aimDots.length; i++) {
      for (let s = 0; s < stepsPerDot; s++) {
        const sp = simVel.length();
        simVel.multiplyScalar(Math.max(0, 1 - AIR_DRAG * sp * subDt));
        simVel.y -= GRAVITY * subDt;
        simVel.x += -spinY * Math.abs(simVel.z) * 0.042 * subDt;
        simVel.y += -spinX * sp * 0.025 * subDt;
        simVel.z += spinY * simVel.x * 0.042 * subDt;
        simPos.addScaledVector(simVel, subDt);

        if (simPos.y <= BALL_RADIUS) {
          simPos.y = BALL_RADIUS;
          if (simVel.y < -0.6) simVel.y = -simVel.y * 0.62;
          else simVel.y = 0;
        }
      }

      const dot = this.aimDots[i];
      if (simPos.z < GOAL_Z - 0.2) {
        dot.visible = false;
      } else {
        dot.visible = true;
        dot.position.copy(simPos);
        const mat = dot.material as THREE.MeshBasicMaterial;
        if (shotType === 'power' || power > 0.85) mat.color.set('#f59e0b');
        else if (shotType === 'curve') mat.color.set('#38bdf8');
        else if (shotType === 'low') mat.color.set('#a3e635');
        else mat.color.set('#10b981');
        mat.opacity = 0.9 - (i / this.aimDots.length) * 0.6;
        dot.scale.setScalar(1.05 - (i / this.aimDots.length) * 0.48);
      }
    }
  }

  private launchShotToTarget(
    targetX: number,
    targetY: number,
    power: number,
    curve: number,
    shotType: ShotType
  ) {
    this.hideAimDots();
    this.aimReticle.visible = false;

    const { vel, spinY, spinX } = this.solveBallLaunch(targetX, targetY, power, curve, shotType);
    const loft = THREE.MathUtils.clamp((targetY - 0.2) / 2.4, 0.05, 0.98);

    this.pendingLaunchParams = {
      vel,
      spinY,
      spinX,
      power,
      curve,
      loft,
      shotType,
      targetX,
      targetY,
    };

    // Start striker run-up & backswing BEFORE ball moves (GK does NOT know shot direction yet!)
    this.episodePhase = 'kick_anim';
    this.phaseTimer = 0;
    this.kickBallLaunched = false;
  }

  private startLoop() {
    this.clock.start();
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);
      const elapsed = this.clock.getElapsedTime();

      if (!this.paused) {
        this.update(dt, elapsed);
      }

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number, elapsed: number) {
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    // Smooth Soccer-Star style slow-motion during dribble swipes & active feint animations
    let targetTimeScale = 1.0;
    if ((this.mode === 'dribble' || this.mode === 'training_dribble') && this.episodePhase === 'active') {
      if (this.isDribbleSwiping) {
        const swipeHeldSec = (performance.now() - this.dribbleSwipeStartTime) / 1000;
        targetTimeScale = swipeHeldSec < 1.9 ? 0.26 : 0.58;
      } else if (this.activeSkill !== null) {
        const u = Math.min(1, this.skillTimer / Math.max(0.05, this.skillDuration));
        targetTimeScale = u < 0.5 ? 0.56 : THREE.MathUtils.lerp(0.56, 1.0, (u - 0.5) / 0.5);
      }
    }
    const scaleRate = targetTimeScale < this.timeScale ? 12.5 : 7.5;
    this.timeScale = THREE.MathUtils.clamp(
      THREE.MathUtils.damp(this.timeScale, targetTimeScale, scaleRate, dt),
      0.22,
      1.0
    );
    const simDt = dt * this.timeScale;
    this.simTime += simDt;

    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.8);
    this.crowdExcitement = THREE.MathUtils.damp(this.crowdExcitement, 0.14, 1.5, dt);
    this.stadium.updateCrowd(elapsed, this.crowdExcitement);

    this.updateNetRipple(dt);
    this.updateParticles(simDt);

    if (this.mode === 'title') {
      this.updateTitleMode(dt, elapsed);
    } else if (this.mode === 'dribble' || this.mode === 'training_dribble') {
      this.updateDribbleMode(simDt, dt, this.simTime);
    } else if (this.mode === 'shot' || this.mode === 'training_shot') {
      this.updateShotMode(dt, elapsed);
    }

    // Grounded ball contact shadow
    this.ball.shadow.position.set(this.ballPos.x, 0.02, this.ballPos.z);
    const heightScale = Math.max(0.35, 1.0 - (this.ballPos.y - BALL_RADIUS) * 0.16);
    this.ball.shadow.scale.setScalar(heightScale);
    (this.ball.shadow.material as THREE.MeshBasicMaterial).opacity = Math.max(
      0.1,
      0.55 - (this.ballPos.y - BALL_RADIUS) * 0.12
    );
  }

  private updateTitleMode(dt: number, elapsed: number) {
    const angle = elapsed * 0.18;
    _camTarget.set(Math.sin(angle) * 14, 5.5 + Math.sin(elapsed * 0.4) * 1.2, -39 + Math.cos(angle) * 12);
    _lookTarget.set(0, 1.2, -46);

    this.camPosCurrent.lerp(_camTarget, 1 - Math.exp(-3 * dt));
    this.camLookCurrent.lerp(_lookTarget, 1 - Math.exp(-3 * dt));
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camLookCurrent);

    if (this.playerRig) {
      this.playerRig.torso.rotation.x = Math.sin(elapsed * 2.2) * 0.03;
      this.playerRig.leftArm.rotation.z = 0.15 + Math.sin(elapsed * 2.2) * 0.04;
      this.playerRig.rightArm.rotation.z = -0.15 - Math.sin(elapsed * 2.2) * 0.04;
    }
    this.ball.mesh.rotation.y += dt * 0.8;
  }

  private updateDribbleMode(dt: number, rawDt: number, simElapsed: number) {
    let cdChanged = false;
    (Object.keys(this.skillCooldowns) as SkillMoveId[]).forEach((k) => {
      if (this.skillCooldowns[k] > 0) {
        this.skillCooldowns[k] = Math.max(0, this.skillCooldowns[k] - dt);
        cdChanged = true;
      }
    });
    if (cdChanged) {
      this.callbacks.onSkillCooldowns?.({ ...this.skillCooldowns });
    }

    if (this.episodePhase !== 'active') {
      this.phaseTimer += dt;
      return;
    }

    let steer = this.touchSteerX;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) steer -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) steer += 1;
    steer = THREE.MathUtils.clamp(steer, -1, 1);

    const sprinting =
      this.touchSprint ||
      this.heldKeys.has('KeyW') ||
      this.heldKeys.has('ArrowUp') ||
      this.heldKeys.has('ShiftLeft');
    const paceNorm = (this.playerAttrs.pace - 40) / 60;
    const dribNorm = (this.playerAttrs.dribbling - 40) / 60;

    let forwardSpeed = (6.6 + paceNorm * 2.8) * (sprinting ? 1.25 : 1.0);
    const maxLatSpeed = 5.6 + dribNorm * 2.8;

    let ballOffsetY = BALL_RADIUS;
    let ballOffsetX = Math.sin(simElapsed * 10) * 0.1;
    let ballOffsetZ = -0.82;
    let ballExtraSpinX = 0;
    let ballExtraSpinY = 0;

    if (this.activeSkill) {
      this.skillTimer += dt;
      const t = Math.min(1, this.skillTimer / this.skillDuration);

      if (this.activeSkill === 'elastico') {
        // Sharp outside-inside cut in skillDir direction
        const wave = Math.sin(t * Math.PI);
        const doubleTouch = Math.sin(t * Math.PI * 1.65);
        this.playerPos.x += wave * this.skillDir * dt * 8.4;
        ballOffsetX = doubleTouch * this.skillDir * 0.65 + wave * this.skillDir * 0.25;
        ballOffsetZ = -0.84 - t * 0.28;
        ballExtraSpinY = this.skillDir * 14;
        if (this.playerRig) {
          this.playerRig.torso.rotation.z = -this.skillDir * wave * 0.45;
          this.playerRig.rightLeg.rotation.z = this.skillDir * doubleTouch * 0.48;
          this.playerRig.leftLeg.rotation.x = Math.sin(t * Math.PI) * 0.35;
        }
      } else if (this.activeSkill === 'roulette') {
        this.playerPos.x += this.skillDir * 2.8 * dt;
        if (this.playerRig) {
          this.playerRig.bodyPivot.rotation.y = this.skillDir * t * Math.PI * 2;
        }
        ballOffsetX = Math.sin(t * Math.PI * 2) * 0.48 * this.skillDir;
        ballOffsetZ = -0.52 - Math.cos(t * Math.PI * 2) * 0.38;
        ballExtraSpinY = -this.skillDir * 12;
      } else if (this.activeSkill === 'stepover') {
        forwardSpeed *= 1.44;
        this.playerPos.x += this.skillDir * 4.2 * dt;
        ballOffsetX = Math.sin(t * Math.PI) * this.skillDir * 0.45;
        if (this.playerRig) {
          this.playerRig.leftLeg.rotation.z = Math.sin(t * Math.PI * 4) * 0.52;
          this.playerRig.rightLeg.rotation.z = -Math.sin(t * Math.PI * 4) * 0.52;
          this.playerRig.torso.rotation.z = -this.skillDir * Math.sin(t * Math.PI) * 0.34;
        }
      } else if (this.activeSkill === 'rainbow') {
        // Two-stage heel flick: pinch (t < 0.2) -> high parabolic arc over defender (t >= 0.2)
        if (t < 0.2) {
          const u = t / 0.2;
          ballOffsetY = BALL_RADIUS + u * 0.14;
          ballOffsetZ = -0.75 + u * 0.25;
          forwardSpeed *= 0.85;
          if (this.playerRig) {
            this.playerRig.torso.rotation.x = 0.2 * u;
            this.playerRig.rightLeg.rotation.x = 0.65 * u;
            this.playerRig.leftLeg.rotation.x = -0.28 * u;
          }
        } else {
          const u = (t - 0.2) / 0.8;
          ballOffsetY = BALL_RADIUS + Math.sin(u * Math.PI) * 1.9;
          ballOffsetZ = -0.5 - u * 1.25;
          forwardSpeed *= 1.18;
          ballExtraSpinX = 16; // backspin visual
          if (this.playerRig) {
            this.playerRig.torso.rotation.x = -Math.sin(u * Math.PI) * 0.38;
            this.playerRig.rightLeg.rotation.x = THREE.MathUtils.lerp(0.9, -0.2, Math.min(1, u * 2.2));
            this.playerRig.leftLeg.rotation.x = -0.3;
          }
        }
      } else if (this.activeSkill === 'nutmeg') {
        forwardSpeed *= 1.58;
        ballOffsetZ = -0.82 - Math.sin(t * Math.PI) * 1.25;
        if (this.playerRig) {
          this.playerRig.rightLeg.rotation.x = -Math.sin(t * Math.PI) * 0.6;
        }
      }

      if (t >= 1) {
        this.activeSkill = null;
        if (this.playerRig) this.resetRigPose(this.playerRig);
      }
    }

    this.playerVelX = THREE.MathUtils.damp(this.playerVelX, steer * maxLatSpeed, 11, dt);
    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x + this.playerVelX * dt, -13, 13);
    this.playerPos.z -= forwardSpeed * dt;

    if (this.playerRig) {
      this.playerRig.group.position.copy(this.playerPos);
      this.playerRig.group.rotation.y = Math.PI - this.playerVelX * 0.045;
      const stride = simElapsed * (sprinting ? 16 : 12);
      if (!this.activeSkill) {
        this.playerRig.leftLeg.rotation.x = Math.sin(stride) * 0.72;
        this.playerRig.rightLeg.rotation.x = -Math.sin(stride) * 0.72;
        this.playerRig.leftArm.rotation.x = -Math.sin(stride) * 0.55;
        this.playerRig.rightArm.rotation.x = Math.sin(stride) * 0.55;
        this.playerRig.torso.rotation.x = sprinting ? 0.18 : 0.1;
        this.playerRig.torso.rotation.z = -this.playerVelX * 0.03;
      }
    }

    this.ballPos.set(this.playerPos.x + ballOffsetX, ballOffsetY, this.playerPos.z + ballOffsetZ);
    this.ball.group.position.copy(this.ballPos);
    this.ball.mesh.rotation.x -= (forwardSpeed * 6.5 - ballExtraSpinX) * dt;
    this.ball.mesh.rotation.y += ballExtraSpinY * dt;

    for (const def of this.defenders) {
      const dx = this.playerPos.x - def.x;
      const dz = this.playerPos.z - def.z;
      const dist = Math.hypot(dx, dz);

      if (def.state === 'stunned' || def.state === 'beaten') {
        def.timer -= dt;
        if (def.state === 'beaten') {
          // Wrong-footed defender slides/stumbles off to the faked side
          def.x = THREE.MathUtils.clamp(def.x + def.tackleDirX * 2.2 * dt, -14, 14);
          def.rig.torso.rotation.z = -def.tackleDirX * 0.35;
        } else if (def.jumpReaction) {
          // Tried to jump & block the Rainbow flick!
          const jumpU = THREE.MathUtils.clamp(1 - def.timer / 1.2, 0, 1);
          def.rig.bodyPivot.position.y = Math.sin(Math.min(1, jumpU * 1.6) * Math.PI) * 0.52;
          def.rig.torso.rotation.x = -0.22;
        } else {
          def.rig.torso.rotation.x = 0.25;
        }
        def.rig.group.position.set(def.x, 0, def.z);
        (def.ringMesh.material as THREE.MeshBasicMaterial).opacity = 0;
        continue;
      }

      if (def.state === 'chase') {
        if (def.z > this.playerPos.z + 1.5) {
          def.state = 'beaten';
          def.tackleDirX = 0;
          continue;
        }
        const trackSpeed = def.speed * 0.82;
        def.x += Math.sign(dx) * Math.min(Math.abs(dx), trackSpeed * dt);
        def.z += Math.sign(dz) * Math.min(Math.abs(dz), def.speed * 0.45 * dt);

        if (dist < 4.1 && def.z < this.playerPos.z) {
          def.state = 'windup';
          def.timer = 0.36;
          def.tackleDirX = dx / Math.max(0.1, dist);
          def.tackleDirZ = dz / Math.max(0.1, dist);
        }
      } else if (def.state === 'windup') {
        def.timer -= dt;
        def.rig.torso.rotation.x = 0.35;
        (def.ringMesh.material as THREE.MeshBasicMaterial).color.set('#f59e0b');
        (def.ringMesh.material as THREE.MeshBasicMaterial).opacity = 0.75;
        if (def.timer <= 0) {
          def.state = 'tackle';
          def.timer = 0.32;
          soundEngine.playFeint();
        }
      } else if (def.state === 'tackle') {
        def.timer -= dt;
        def.x += def.tackleDirX * 10.5 * dt;
        def.z += def.tackleDirZ * 10.5 * dt;
        def.rig.bodyPivot.position.y = -0.35;
        def.rig.torso.rotation.x = -0.75;
        (def.ringMesh.material as THREE.MeshBasicMaterial).color.set('#ef4444');
        (def.ringMesh.material as THREE.MeshBasicMaterial).opacity = 0.85;

        if (def.timer <= 0) {
          def.state = 'beaten';
          def.tackleDirX = 0;
          def.rig.bodyPivot.position.y = 0;
          def.rig.torso.rotation.x = 0;
          (def.ringMesh.material as THREE.MeshBasicMaterial).opacity = 0;
        }
      }

      def.rig.group.position.set(def.x, 0, def.z);
      def.rig.group.lookAt(this.playerPos.x, 0, this.playerPos.z);
      def.ringMesh.position.set(def.x, 0.03, def.z);

      const tackleRadius = this.activeSkill ? 0.52 : 0.88;
      const isRainbowOver = this.activeSkill === 'rainbow' && ballOffsetY > 0.75;
      if (!isRainbowOver && Math.hypot(def.x - this.playerPos.x, def.z - this.playerPos.z) < tackleRadius) {
        this.episodePhase = 'celebrating';
        this.phaseTimer = 0;
        this.timeScale = 1.0;
        this.isDribbleSwiping = false;
        this.shakeIntensity = 0.5;
        soundEngine.playWhistle(false);
        soundEngine.playCrowdRoar('miss');
        this.spawnParticles(this.ballPos.x, 0.2, this.ballPos.z, '#ef4444', 12);
        this.callbacks.onEpisodeResolved?.('tackled', false);
        return;
      }
    }

    if (this.playerPos.z <= -34.5) {
      this.timeScale = 1.0;
      this.callbacks.onDribbleSuccess?.(this.ballPos.clone());
      if (this.mode === 'training_dribble') {
        this.startShotPhase(
          this.currentEpisode || {
            index: 0,
            minute: 45,
            type: 'dribble_to_shot',
            distanceMeters: 18,
            angleDeg: 0,
            defendersCount: 0,
            hasWall: false,
            gkRating: 0.65,
          },
          this.ballPos.clone()
        );
      } else if (this.currentEpisode) {
        this.startShotPhase(this.currentEpisode, this.ballPos.clone());
      }
    }

    // Subtle zoom-in during Slow Motion for tight ball control feel, damped with rawDt so camera never stutters
    const slowPullZ = this.timeScale < 0.8 ? 7.3 : 8.5;
    const slowPullY = this.timeScale < 0.8 ? 3.9 : 4.4;
    _camTarget.set(this.playerPos.x * 0.65, slowPullY, this.playerPos.z + slowPullZ);
    _lookTarget.set(this.playerPos.x * 0.4, 1.1, this.playerPos.z - 12);
    this.camPosCurrent.lerp(_camTarget, 1 - Math.exp(-7 * rawDt));
    this.camLookCurrent.lerp(_lookTarget, 1 - Math.exp(-9 * rawDt));
    this.applyCameraWithShake();
  }

  private updateShotMode(dt: number, elapsed: number) {
    // 1. Active Aiming Phase
    if (this.episodePhase === 'active') {
      let aimChanged = false;
      if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) {
        this.aimWorldX = Math.max(-4.4, this.aimWorldX - dt * 4.4);
        aimChanged = true;
      }
      if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) {
        this.aimWorldX = Math.min(4.4, this.aimWorldX + dt * 4.4);
        aimChanged = true;
      }
      if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) {
        const maxY = this.shotType === 'low' ? 0.62 : 2.75;
        this.aimWorldY = Math.min(maxY, this.aimWorldY + dt * 2.5);
        aimChanged = true;
      }
      if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) {
        this.aimWorldY = Math.max(0.22, this.aimWorldY - dt * 2.5);
        aimChanged = true;
      }

      if (this.chargingShot) {
        this.holdPower = Math.min(1.0, this.holdPower + dt * 0.92);
        this.callbacks.onShotCharge?.(this.holdPower, this.shotType, this.aimWorldX, this.aimWorldY);
        aimChanged = true;
      }

      if (aimChanged && !this.isSwiping) {
        this.updateReticleAndPreview();
      }

      // Camera behind the ball looking at goal
      const toGoal = _v1.set(0 - this.ballPos.x, 0, GOAL_Z - this.ballPos.z).normalize();
      _camTarget.copy(this.ballPos).addScaledVector(toGoal, -6.2);
      _camTarget.y = 2.45;
      _lookTarget.set(this.ballPos.x * 0.35, 1.35, GOAL_Z);
      this.camPosCurrent.lerp(_camTarget, 1 - Math.exp(-5.5 * dt));
      this.camLookCurrent.lerp(_lookTarget, 1 - Math.exp(-6.5 * dt));
      this.applyCameraWithShake();

      // GK pre-shot angle positioning ONLY (bisecting angle from ball to goal; ZERO knowledge of aim!)
      if (this.gkRig) {
        const angleX = THREE.MathUtils.clamp(this.ballPos.x * 0.24, -1.35, 1.35);
        const sway = Math.sin(elapsed * 2.6) * 0.14;
        this.gkPos.x = THREE.MathUtils.damp(this.gkPos.x, angleX + sway, 5.0, dt);
        this.gkPos.y = Math.abs(Math.sin(elapsed * 4.5)) * 0.03;
        this.gkRig.group.position.copy(this.gkPos);
        this.gkRig.group.lookAt(this.ballPos.x, 0, this.ballPos.z);
      }
      return;
    }

    // 2. Synchronized Striker Run-up & Backswing Kick Phase
    if (this.episodePhase === 'kick_anim') {
      this.phaseTimer += dt;
      const runDur = 0.22;
      const contactTime = 0.34;
      const endTime = 0.44;

      if (this.playerRig) {
        if (this.phaseTimer <= runDur) {
          const u = this.phaseTimer / runDur;
          this.playerPos.lerpVectors(this.kickStartPos, this.kickPlantPos, u);
          this.playerRig.group.position.copy(this.playerPos);
          this.playerRig.group.lookAt(this.ballPos.x, 0, this.ballPos.z);
          this.playerRig.leftLeg.rotation.x = Math.sin(u * Math.PI * 2) * 0.52;
          // Positive rotation.x cocks right leg BACKWARD behind the striker
          this.playerRig.rightLeg.rotation.x = THREE.MathUtils.lerp(0.25, 1.05, u);
          this.playerRig.torso.rotation.x = 0.14;
        } else if (this.phaseTimer <= contactTime) {
          const u = (this.phaseTimer - runDur) / (contactTime - runDur);
          this.playerRig.group.position.copy(this.kickPlantPos);
          // Backswing (+1.05) -> forward strike (-0.38) right onto the ball!
          const swing = THREE.MathUtils.lerp(1.05, -0.38, u * u);
          this.playerRig.rightLeg.rotation.x = swing;
          this.playerRig.leftLeg.rotation.x = 0.18;
          this.playerRig.torso.rotation.x = THREE.MathUtils.lerp(0.18, -0.1, u);
          this.playerRig.leftArm.rotation.z = -0.65;
          this.playerRig.rightArm.rotation.z = 0.35;
        } else {
          const u = Math.min(1, (this.phaseTimer - contactTime) / (endTime - contactTime));
          this.playerRig.rightLeg.rotation.x = THREE.MathUtils.lerp(-0.38, -1.05, u);
          this.playerRig.torso.rotation.x = THREE.MathUtils.lerp(-0.1, -0.22, u);
        }
      }

      // Launch the ball at the EXACT moment the boot contacts the ball (t = 0.34s)!
      if (this.phaseTimer >= contactTime && !this.kickBallLaunched && this.pendingLaunchParams) {
        this.kickBallLaunched = true;
        const p = this.pendingLaunchParams;
        this.ballVel.copy(p.vel);
        this.ballSpinY = p.spinY;
        this.ballSpinX = p.spinX;
        this.ballKnucklePhase = 0;
        this.ballKnuckleAmp = p.shotType === 'power' && p.power > 0.85 && Math.abs(p.curve) < 0.25 ? 2.4 : 0;

        // GK reaction delay starts ONLY AFTER ball is struck!
        const gkSkill = this.currentEpisode?.gkRating ?? 0.65;
        this.gkReactionDelay = 0.26 - gkSkill * 0.11; // 150ms - 260ms human reaction
        this.gkAction = 'ready';
        this.gkDiveTimer = 0;

        const speedNorm = THREE.MathUtils.clamp(this.ballVel.length() / 36, 0.4, 1.15);
        soundEngine.playKick(speedNorm);
        this.shakeIntensity = (p.shotType === 'power' ? 0.32 : 0.2) * speedNorm;
        this.spawnParticles(this.ballPos.x, 0.1, this.ballPos.z, '#a3e635', 9);

        this.callbacks.onShotLaunched?.({
          power: p.power,
          curve: p.curve,
          loft: p.loft,
          shotType: p.shotType,
          targetX: p.targetX,
          targetY: p.targetY,
        });

        this.episodePhase = 'flight';
        this.phaseTimer = 0;
      }
      return;
    }

    // 3. Ball Flight, GK Reactive AI, & Swept Collisions
    if (this.episodePhase === 'flight') {
      this.phaseTimer += dt;
      this.gkTouchCooldown = Math.max(0, this.gkTouchCooldown - dt);

      // Follow-through finish on striker leg
      if (this.playerRig && this.phaseTimer < 0.25) {
        const u = this.phaseTimer / 0.25;
        this.playerRig.rightLeg.rotation.x = THREE.MathUtils.lerp(-0.38, -1.05, u);
      }

      // Wall jump
      for (const w of this.wallRigs) {
        const jump = this.phaseTimer < 0.5 ? Math.sin((this.phaseTimer / 0.5) * Math.PI) * 0.58 : 0;
        w.bodyPivot.position.y = jump;
      }

      // Reactive Goalkeeper AI
      this.updateGoalkeeperFlight(dt);

      // 8 sub-steps per frame for anti-tunneling post/crossbar/net/GK physics
      const subSteps = 8;
      const subDt = dt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        this.stepBallPhysics(subDt);
      }

      // Spin ball visually with smooth 3D quaternion rolling + Magnus sidespin/topspin
      this.ball.group.position.copy(this.ballPos);
      const speed = this.ballVel.length();
      if (speed > 0.2) {
        _spinAxis.crossVectors(_up, this.ballVel).normalize();
        _qStep.setFromAxisAngle(_spinAxis, (speed * dt) / BALL_RADIUS);
        this.ball.mesh.quaternion.premultiply(_qStep);
      }
      if (Math.abs(this.ballSpinY) > 0.05) {
        _qStep.setFromAxisAngle(_up, this.ballSpinY * dt * 1.8);
        this.ball.mesh.quaternion.premultiply(_qStep);
      }
      this.ball.mesh.quaternion.normalize();

      // Smooth follow camera
      _camTarget.set(this.ballPos.x * 0.45, Math.max(2.1, this.ballPos.y + 1.75), this.ballPos.z + 7.4);
      _lookTarget.set(this.ballPos.x * 0.5, Math.max(0.95, this.ballPos.y * 0.6), GOAL_Z);
      this.camPosCurrent.lerp(_camTarget, 1 - Math.exp(-4.8 * dt));
      this.camLookCurrent.lerp(_lookTarget, 1 - Math.exp(-6.2 * dt));
      this.applyCameraWithShake();

      // Out of bounds / end-of-flight check
      if (!this.shotResolved) {
        const stoppedShort = this.phaseTimer > 0.6 && this.ballVel.length() < 1.2;
        if (
          this.ballPos.z < GOAL_Z - GOAL_DEPTH - 2.0 ||
          Math.abs(this.ballPos.x) > 16 ||
          this.ballPos.z > 5 ||
          this.phaseTimer > 3.4 ||
          stoppedShort
        ) {
          if (this.gkSavedBall) {
            this.resolveShot('saved', false);
          } else {
            soundEngine.playCrowdRoar('miss');
            this.resolveShot(this.hitPostBeforeGoal ? 'post' : 'missed', false);
          }
        }
      }
      return;
    }

    // 4. Celebration / Post-Outcome Settling
    if (this.episodePhase === 'celebrating') {
      this.phaseTimer += dt;
      this.updateGoalkeeperFlight(dt);

      const subSteps = 4;
      const subDt = dt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        this.stepBallPhysics(subDt);
      }
      this.ball.group.position.copy(this.ballPos);
      const celSpeed = this.ballVel.length();
      if (celSpeed > 0.15) {
        _spinAxis.crossVectors(_up, this.ballVel).normalize();
        _qStep.setFromAxisAngle(_spinAxis, (celSpeed * dt) / BALL_RADIUS);
        this.ball.mesh.quaternion.premultiply(_qStep).normalize();
      }

      const ang = this.phaseTimer * 0.55;
      _camTarget.set(Math.sin(ang) * 7.8, 2.75, -46.2);
      _lookTarget.set(this.ballPos.x * 0.4, 1.05, GOAL_Z);
      this.camPosCurrent.lerp(_camTarget, 1 - Math.exp(-3 * dt));
      this.camLookCurrent.lerp(_lookTarget, 1 - Math.exp(-4 * dt));
      this.applyCameraWithShake();
    }
  }

  private stepBallPhysics(subDt: number) {
    _prevBall.copy(this.ballPos);

    // Aerodynamics: Drag + Gravity + 3D Magnus + Power Knuckleball
    const sp = this.ballVel.length();
    this.ballVel.multiplyScalar(Math.max(0, 1 - AIR_DRAG * sp * subDt));
    this.ballVel.y -= GRAVITY * subDt;

    this.ballVel.x += -this.ballSpinY * Math.abs(this.ballVel.z) * 0.042 * subDt;
    this.ballVel.y += -this.ballSpinX * sp * 0.025 * subDt;
    this.ballVel.z += this.ballSpinY * this.ballVel.x * 0.042 * subDt;

    if (this.ballKnuckleAmp > 0 && sp > 14) {
      this.ballKnucklePhase += subDt * 14;
      this.ballVel.x += Math.sin(this.ballKnucklePhase) * this.ballKnuckleAmp * subDt;
      this.ballVel.y += Math.cos(this.ballKnucklePhase * 1.3) * this.ballKnuckleAmp * 0.5 * subDt;
    }

    this.ballPos.addScaledVector(this.ballVel, subDt);

    // Ground Bounce & Turf Friction
    if (this.ballPos.y <= BALL_RADIUS) {
      this.ballPos.y = BALL_RADIUS;
      if (this.ballVel.y < -0.65) {
        this.ballVel.y = -this.ballVel.y * 0.62;
        this.ballVel.x *= 0.89;
        this.ballVel.z *= 0.89;
      } else {
        this.ballVel.y = 0;
        const fric = Math.max(0, 1 - 1.35 * subDt);
        this.ballVel.x *= fric;
        this.ballVel.z *= fric;
      }
    }

    // Defensive Wall Collision
    if (!this.goalAwarded) {
      for (const w of this.wallRigs) {
        const wx = w.group.position.x;
        const wz = w.group.position.z;
        const wy = 1.0 + w.bodyPivot.position.y;
        const dx = this.ballPos.x - wx;
        const dz = this.ballPos.z - wz;
        const distXZ = Math.hypot(dx, dz);
        if (distXZ < 0.36 && Math.abs(this.ballPos.y - wy) < 0.92) {
          _v1.set(dx, 0.25, Math.max(0.4, dz)).normalize();
          const vDotN = this.ballVel.dot(_v1);
          if (vDotN < 0) {
            this.ballVel.addScaledVector(_v1, -1.55 * vDotN);
            this.ballPos.x = wx + _v1.x * 0.38;
            this.ballPos.z = wz + _v1.z * 0.38;
            soundEngine.playKick(0.5);
            this.spawnParticles(this.ballPos.x, this.ballPos.y, this.ballPos.z, '#e2e8f0', 6);
          }
        }
      }
    }

    // Exact 3D Goalkeeper Hand, Forearm & Body Collision
    if (!this.goalAwarded && this.gkRig && this.gkTouchCooldown <= 0) {
      this.gkRig.group.updateMatrixWorld(true);
      this.gkRig.leftHand.getWorldPosition(_gkLeftHand);
      this.gkRig.rightHand.getWorldPosition(_gkRightHand);
      this.gkRig.leftArm.localToWorld(_gkLeftForearm.set(0, -0.22, 0));
      this.gkRig.rightArm.localToWorld(_gkRightForearm.set(0, -0.22, 0));
      this.gkRig.torso.localToWorld(_gkTorso.set(0, 0.24, 0));
      this.gkRig.pelvisMesh.getWorldPosition(_gkPelvis);
      this.gkRig.craniumMesh.getWorldPosition(_gkHead);

      const colliders: { pos: THREE.Vector3; radius: number; isHand: boolean }[] = [
        { pos: _gkLeftHand, radius: 0.19, isHand: true },
        { pos: _gkRightHand, radius: 0.19, isHand: true },
        { pos: _gkLeftForearm, radius: 0.14, isHand: true },
        { pos: _gkRightForearm, radius: 0.14, isHand: true },
        { pos: _gkTorso, radius: 0.25, isHand: false },
        { pos: _gkPelvis, radius: 0.22, isHand: false },
        { pos: _gkHead, radius: 0.17, isHand: false },
      ];

      for (const col of colliders) {
        const dist = this.ballPos.distanceTo(col.pos);
        const minDist = col.radius + BALL_RADIUS;
        if (dist < minDist) {
          this.gkTouchCooldown = 0.14;
          const normal = _v1.subVectors(this.ballPos, col.pos);
          if (normal.lengthSq() < 1e-6) normal.set(0, 0.2, 1);
          else normal.normalize();

          // Gloves parry outward toward pitch / away from goal mouth
          if (col.isHand && normal.z < 0.25) {
            normal.z = 0.55;
            normal.normalize();
          }

          // Push ball outside collider
          this.ballPos.copy(col.pos).addScaledVector(normal, minDist + 0.02);

          const vn = this.ballVel.dot(normal);
          if (vn < 0) {
            const restitution = col.isHand ? 0.68 : 0.48;
            this.ballVel.addScaledVector(normal, -(1 + restitution) * vn);
            // Add active glove punch outward
            if (col.isHand) {
              this.ballVel.x += Math.sign(this.ballPos.x - this.gkPos.x || 1) * 2.4;
              this.ballVel.y = Math.max(this.ballVel.y, 2.0);
              this.ballVel.z = Math.max(this.ballVel.z, 3.2);
            }
          }

          this.gkSavedBall = true;
          this.hitstopTimer = 0.035;
          this.shakeIntensity = 0.34;
          soundEngine.playKick(0.68);
          this.spawnParticles(this.ballPos.x, this.ballPos.y, this.ballPos.z, '#fde047', 10);

          // If deflected clearly back out toward field, resolve immediately as SAVE!
          if (this.ballVel.z > 1.2 && !this.shotResolved) {
            soundEngine.playCrowdRoar('miss');
            this.gkAction = 'save_celebrate';
            this.gkDiveTimer = 0;
            this.resolveShot('saved', false);
          }
          break;
        }
      }
    }

    // Swept Goalposts & Crossbar Collision
    const hitRadius = BALL_RADIUS + POST_RADIUS;
    for (const [segA, segB] of GOAL_FRAME_SEGMENTS) {
      closestPointOnSegment(this.ballPos, segA, segB, _v2);
      const dist = this.ballPos.distanceTo(_v2);
      if (dist < hitRadius) {
        const normal = _v1.subVectors(this.ballPos, _v2);
        if (normal.lengthSq() < 1e-6) normal.set(0, 0, 1);
        else normal.normalize();

        this.ballPos.copy(_v2).addScaledVector(normal, hitRadius + 0.005);
        const vn = this.ballVel.dot(normal);
        if (vn < 0) {
          this.ballVel.addScaledVector(normal, -1.76 * vn);
        }

        this.hitPostBeforeGoal = true;
        this.hitstopTimer = 0.045;
        this.shakeIntensity = 0.55;
        soundEngine.playPostClang();
        this.spawnParticles(this.ballPos.x, this.ballPos.y, this.ballPos.z, '#facc15', 14);
      }
    }

    // Exterior Side/Top Net Collisions (prevent clipping from outside into goal!)
    if (!this.goalAwarded && this.ballPos.z < GOAL_Z && this.ballPos.z >= GOAL_Z - GOAL_DEPTH - 0.3) {
      const outsideX = Math.abs(this.ballPos.x) > GOAL_HALF_W;
      const aboveTop = this.ballPos.y > GOAL_HEIGHT;

      if (outsideX && Math.abs(this.ballPos.x) < GOAL_HALF_W + BALL_RADIUS + 0.08 && this.ballPos.y < GOAL_HEIGHT + BALL_RADIUS) {
        const signX = Math.sign(this.ballPos.x);
        this.ballPos.x = signX * (GOAL_HALF_W + BALL_RADIUS + 0.02);
        this.ballVel.x = signX * Math.abs(this.ballVel.x) * 0.35;
        this.ballVel.z *= 0.65;
        soundEngine.playNetSwish();
      } else if (aboveTop && this.ballPos.y < GOAL_HEIGHT + BALL_RADIUS + 0.08 && Math.abs(this.ballPos.x) <= GOAL_HALF_W) {
        this.ballPos.y = GOAL_HEIGHT + BALL_RADIUS + 0.02;
        this.ballVel.y = Math.abs(this.ballVel.y) * 0.35;
        this.ballVel.z *= 0.7;
        soundEngine.playNetSwish();
      }
    }

    // Strict FIFA Goal-Line Crossing Check (WHOLE ball crosses z = -52.5 - BALL_RADIUS inside posts & under bar)
    const goalLineZ = GOAL_Z - BALL_RADIUS;
    if (!this.goalAwarded && _prevBall.z > goalLineZ && this.ballPos.z <= goalLineZ) {
      const frac = (goalLineZ - _prevBall.z) / Math.min(-1e-5, this.ballPos.z - _prevBall.z);
      const crossX = THREE.MathUtils.lerp(_prevBall.x, this.ballPos.x, frac);
      const crossY = THREE.MathUtils.lerp(_prevBall.y, this.ballPos.y, frac);

      if (Math.abs(crossX) <= GOAL_HALF_W - BALL_RADIUS && crossY <= GOAL_HEIGHT - BALL_RADIUS) {
        this.goalAwarded = true;
        const isTopCorner = Math.abs(crossX) > 2.25 && crossY > 1.48;
        this.crowdExcitement = 1.0;
        this.shakeIntensity = isTopCorner ? 0.52 : 0.35;
        soundEngine.playNetSwish();
        soundEngine.playCrowdRoar('goal');
        soundEngine.playWhistle(false);
        this.spawnParticles(crossX, crossY, GOAL_Z - 0.3, isTopCorner ? '#facc15' : '#10b981', 22);
        this.resolveShot('goal', isTopCorner);
      }
    }

    // Interior Goal Net Box Collisions (after ball enters goal, keeps ball inside net with realistic ripple!)
    if (this.goalAwarded) {
      const backNetZ = GOAL_Z - GOAL_DEPTH + BALL_RADIUS;
      if (this.ballPos.z <= backNetZ) {
        this.ballPos.z = backNetZ;
        if (this.ballVel.z < 0) {
          this.goal.rippleTimer = 1.0;
          this.goal.ripplePoint.set(this.ballPos.x, this.ballPos.y, GOAL_Z - GOAL_DEPTH);
          soundEngine.playNetSwish();
          this.ballVel.z = Math.abs(this.ballVel.z) * 0.16;
          this.ballVel.x *= 0.35;
          this.ballVel.y *= 0.35;
        }
      }
      if (Math.abs(this.ballPos.x) >= GOAL_HALF_W - BALL_RADIUS) {
        const s = Math.sign(this.ballPos.x);
        this.ballPos.x = s * (GOAL_HALF_W - BALL_RADIUS);
        this.ballVel.x = -s * Math.abs(this.ballVel.x) * 0.22;
      }
      if (this.ballPos.y >= GOAL_HEIGHT - BALL_RADIUS) {
        this.ballPos.y = GOAL_HEIGHT - BALL_RADIUS;
        this.ballVel.y = -Math.abs(this.ballVel.y) * 0.22;
      }
    }
  }

  private updateGoalkeeperFlight(dt: number) {
    if (!this.gkRig) return;
    const gkSkill = this.currentEpisode?.gkRating ?? 0.65;

    // 1. Wait for reaction delay AFTER kick impact before reading ball trajectory
    if (this.gkAction === 'ready' && this.phaseTimer >= this.gkReactionDelay) {
      const vz = this.ballVel.z;
      if (vz < -1.5) {
        const tRem = THREE.MathUtils.clamp((this.gkPos.z - this.ballPos.z) / vz, 0.08, 1.5);
        // GK estimates arrival from observed linear velocity + partial spin read (no psychic knowledge!)
        const spinRead = 0.28 + gkSkill * 0.52;
        const estCurveAccel = -this.ballSpinY * Math.abs(vz) * 0.042 * spinRead;
        const estX = this.ballPos.x + this.ballVel.x * tRem + 0.5 * estCurveAccel * tRem * tRem;
        const estY = THREE.MathUtils.clamp(
          this.ballPos.y + this.ballVel.y * tRem - 0.5 * GRAVITY * tRem * tRem,
          0.18,
          2.6
        );

        this.gkStartX = this.gkPos.x;
        const rawTargetX = THREE.MathUtils.clamp(estX, -3.45, 3.45);
        this.gkDiveTimer = 0;

        const dx = rawTargetX - this.gkStartX;
        const absDx = Math.abs(dx);

        if (absDx < 0.65) {
          this.gkTargetX = rawTargetX;
          if (estY >= 1.52) {
            this.gkAction = 'jump_high';
            this.gkDiveDuration = 0.62;
            this.gkPeakY = THREE.MathUtils.clamp(estY - 1.15, 0.45, 1.18);
            this.gkTargetRotZ = 0;
          } else {
            this.gkAction = 'center_save';
            this.gkDiveDuration = 0.45;
            this.gkPeakY = 0.08;
            this.gkTargetRotZ = -Math.sign(dx) * 0.22;
          }
        } else if (estY < 1.05) {
          this.gkAction = dx < 0 ? 'dive_low_left' : 'dive_low_right';
          this.gkDiveDuration = 0.74;
          this.gkPeakY = 0.3;
          this.gkTargetRotZ = dx < 0 ? 1.38 : -1.38;
          // During full horizontal dive, outstretched gloves reach ~1.45m past the keeper's feet!
          const desiredFeetX = rawTargetX - Math.sign(dx) * 1.45;
          this.gkTargetX =
            dx < 0 ? Math.min(this.gkStartX, desiredFeetX) : Math.max(this.gkStartX, desiredFeetX);
          this.gkTargetX = THREE.MathUtils.clamp(this.gkTargetX, -2.05, 2.05);
        } else {
          this.gkAction = dx < 0 ? 'dive_high_left' : 'dive_high_right';
          this.gkDiveDuration = 0.8;
          this.gkPeakY = THREE.MathUtils.clamp(estY - 0.65, 0.52, 1.14);
          this.gkTargetRotZ = dx < 0 ? 1.16 : -1.16;
          const desiredFeetX = rawTargetX - Math.sign(dx) * 1.35;
          this.gkTargetX =
            dx < 0 ? Math.min(this.gkStartX, desiredFeetX) : Math.max(this.gkStartX, desiredFeetX);
          this.gkTargetX = THREE.MathUtils.clamp(this.gkTargetX, -2.1, 2.1);
        }
      }
    }

    // 2. Execute smooth dive / jump / landing animation
    if (this.gkAction !== 'ready' && this.gkAction !== 'save_celebrate') {
      this.gkDiveTimer += dt;
      const t = Math.min(1, this.gkDiveTimer / this.gkDiveDuration);
      // Fast takeoff, smooth deceleration into landing
      const easeOut = 1 - Math.pow(1 - t, 2.1);
      const maxReachRate = (2.6 + gkSkill * 1.9) * this.gkDiveDuration;
      const clampedTargetX =
        this.gkStartX +
        Math.sign(this.gkTargetX - this.gkStartX) *
          Math.min(Math.abs(this.gkTargetX - this.gkStartX), maxReachRate);

      this.gkPos.x = THREE.MathUtils.lerp(this.gkStartX, clampedTargetX, easeOut);

      if (this.gkAction === 'dive_low_left' || this.gkAction === 'dive_low_right' || this.gkAction === 'dive_high_left' || this.gkAction === 'dive_high_right') {
        // Takeoff arc -> horizontal extension -> turf landing rest at y=0.24 (never clipping underground!)
        const arc = t < 0.7 ? Math.sin((t / 0.7) * Math.PI * 0.85) * this.gkPeakY : THREE.MathUtils.lerp(this.gkPeakY * 0.45, 0.24, (t - 0.7) / 0.3);
        this.gkPos.y = arc;
        const tiltEase = Math.sin(Math.min(1, t * 1.45) * Math.PI * 0.5);
        this.gkRig.bodyPivot.rotation.z = THREE.MathUtils.lerp(0, this.gkTargetRotZ, tiltEase);

        // Extend both arms smoothly outward past head toward the ball corner
        const divingLeft = this.gkTargetRotZ > 0;
        const reach = Math.min(1, t * 1.85);
        if (divingLeft) {
          this.gkRig.leftArm.rotation.set(-0.32 * reach, 0, 3.0 * reach);
          this.gkRig.rightArm.rotation.set(-0.32 * reach, 0, 2.7 * reach);
          this.gkRig.leftLeg.rotation.z = -0.22 * reach;
          this.gkRig.rightLeg.rotation.z = 0.14 * reach;
        } else {
          this.gkRig.leftArm.rotation.set(-0.32 * reach, 0, -2.7 * reach);
          this.gkRig.rightArm.rotation.set(-0.32 * reach, 0, -3.0 * reach);
          this.gkRig.leftLeg.rotation.z = -0.14 * reach;
          this.gkRig.rightLeg.rotation.z = 0.22 * reach;
        }
      } else if (this.gkAction === 'jump_high') {
        this.gkPos.y = Math.sin(t * Math.PI) * this.gkPeakY;
        const reach = Math.sin(t * Math.PI);
        this.gkRig.leftArm.rotation.set(-0.2, 0, -2.85 * reach);
        this.gkRig.rightArm.rotation.set(-0.2, 0, 2.85 * reach);
      } else if (this.gkAction === 'center_save') {
        this.gkPos.y = Math.sin(t * Math.PI) * this.gkPeakY;
        this.gkRig.bodyPivot.rotation.z = this.gkTargetRotZ * Math.sin(t * Math.PI);
        this.gkRig.leftArm.rotation.set(-1.35, 0, -0.45);
        this.gkRig.rightArm.rotation.set(-1.35, 0, 0.45);
      }

      this.gkRig.group.position.copy(this.gkPos);
      this.gkRig.group.rotation.y = THREE.MathUtils.damp(this.gkRig.group.rotation.y, 0, 12, dt);
    } else if (this.gkAction === 'save_celebrate') {
      // Smooth recovery stand & fist pump celebration after saving!
      this.gkDiveTimer += dt;
      this.gkPos.y = THREE.MathUtils.damp(this.gkPos.y, 0, 7, dt);
      this.gkRig.bodyPivot.rotation.z = THREE.MathUtils.damp(this.gkRig.bodyPivot.rotation.z, 0, 6, dt);
      this.gkRig.leftArm.rotation.z = THREE.MathUtils.damp(this.gkRig.leftArm.rotation.z, -2.35, 7, dt);
      this.gkRig.rightArm.rotation.z = THREE.MathUtils.damp(this.gkRig.rightArm.rotation.z, 2.35, 7, dt);
      this.gkRig.group.position.copy(this.gkPos);
      this.gkRig.group.rotation.y = THREE.MathUtils.damp(this.gkRig.group.rotation.y, 0, 8, dt);
    }
  }

  private resolveShot(outcome: EpisodeOutcome, isTopCorner: boolean) {
    if (this.shotResolved) return;
    this.shotResolved = true;
    this.episodePhase = 'celebrating';
    this.phaseTimer = 0;

    if (outcome === 'goal' && this.playerRig) {
      this.playerRig.leftArm.rotation.z = 2.4;
      this.playerRig.rightArm.rotation.z = -2.4;
    }

    this.callbacks.onEpisodeResolved?.(outcome, isTopCorner);
  }

  private updateNetRipple(dt: number) {
    if (this.goal.rippleTimer <= 0) return;
    this.goal.rippleTimer = Math.max(0, this.goal.rippleTimer - dt * 1.15);
    const pos = this.goal.netBack.geometry.attributes.position;
    const base = this.goal.netBackBasePos;
    const amp = this.goal.rippleTimer * 0.42;

    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      const wave = Math.sin(bx * 2.5 + this.goal.rippleTimer * 18) * Math.cos(by * 2.5) * amp;
      pos.setZ(i, bz - Math.abs(wave));
    }
    pos.needsUpdate = true;
  }

  private updateParticles(dt: number) {
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vy -= 9.8 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * dt);
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(p.life / p.maxLife);
    }
  }

  private applyCameraWithShake() {
    this.camera.position.copy(this.camPosCurrent);
    if (this.shakeIntensity > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity * 0.45;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.35;
    }
    this.camera.lookAt(this.camLookCurrent);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.clearDefenders();
    this.clearWall();
    this.playerRig?.dispose();
    this.gkRig?.dispose();
    this.shadowTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
