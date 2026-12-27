import * as THREE from 'three';
import type {
  GearItem,
  MatchLaunchConfig,
  MatchResultSummary,
  PlayerCardData,
  StadiumData,
  TeamData,
} from '../types/game';
import {
  createAdBoardTexture,
  createJerseyBackTexture,
  createNetTexture,
  createPitchTexture,
  createSoccerBallTexture,
} from './textures';
import { soundEngine } from './sound';

export interface HudSnapshot {
  homeGoals: number;
  awayGoals: number;
  timeRemaining: number;
  phase: 'kickoff' | 'playing' | 'goal' | 'replay' | 'paused' | 'ended';
  commentary: string;
  shotPower: number;
  stamina: number;
  activePlayerName: string;
  penaltyRound?: number;
  penaltyTotal?: number;
  penaltyScore?: number;
  penaltyResults?: ('goal' | 'miss')[];
  lastScorer?: string;
  lastScorerTeam?: 'home' | 'away';
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMatchEnd: (summary: MatchResultSummary) => void;
}

interface PlayerEntity {
  id: string;
  name: string;
  number: number;
  team: 'home' | 'away';
  isGK: boolean;
  isCaptain: boolean;
  role: 'ST' | 'RW' | 'LW' | 'CM' | 'CB' | 'GK';
  speedStat: number;
  shootStat: number;
  defendStat: number;
  dribbleStat: number;
  homePos: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  facing: number; // radians, 0 = facing +Z
  stamina: number;
  stridePhase: number;
  kickAnim: number;
  tackleAnim: number;
  stunTimer: number;
  diveAnim: number;
  diveDir: number;
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  indicator: THREE.Mesh;
  aiCooldown: number;
}

interface ReplayFrame {
  ballPos: [number, number, number];
  players: Array<[number, number, number, number]>; // x, y, z, rotY
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

const PITCH_W = 34;
const PITCH_L = 52;
const HALF_W = PITCH_W / 2;
const HALF_L = PITCH_L / 2;
const GOAL_W = 7.8;
const GOAL_H = 2.9;
const GOAL_DEPTH = 2.3;
const BALL_R = 0.28;

export class FootballEngine {
  private container: HTMLElement;
  private config: MatchLaunchConfig;
  private homeTeam: TeamData;
  private awayTeam: TeamData;
  private stadium: StadiumData;
  private squadPlayers: PlayerCardData[];
  private equippedJersey: GearItem;
  private equippedBoots: GearItem;
  private callbacks: EngineCallbacks;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private animId = 0;
  private lastTime = 0;
  private hudTimer = 0;
  private disposed = false;

  // World
  private ballMesh!: THREE.Mesh;
  private ballPos = new THREE.Vector3(0, BALL_R, 0);
  private ballVel = new THREE.Vector3();
  private ballShadow!: THREE.Mesh;
  private homeNet!: THREE.Mesh;
  private awayNet!: THREE.Mesh;
  private netShakeHome = 0;
  private netShakeAway = 0;
  private crowdMesh!: THREE.InstancedMesh;
  private crowdBaseY: number[] = [];
  private crowdData: Array<{ x: number; z: number; phase: number }> = [];
  private particles: Particle[] = [];
  private targetRings: THREE.Mesh[] = [];

  // Penalty Reticle
  private reticleGroup?: THREE.Group;
  private penaltyAim = new THREE.Vector2(0, 1.35);
  private penaltyRound = 1;
  private penaltyTotal = 5;
  private penaltyScore = 0;
  private penaltyResults: ('goal' | 'miss')[] = [];
  private penaltyShotActive = false;
  private penaltyWaitTimer = 0;

  // Players
  private players: PlayerEntity[] = [];
  private controlledHomeIdx = 0;
  private controlledAwayIdx = -1; // >0 if p2Human
  private ballOwner: PlayerEntity | null = null;
  private kickPickupLock = 0;
  private lastTouchPlayer: PlayerEntity | null = null;

  // Match State
  private homeGoals = 0;
  private awayGoals = 0;
  private goalsByScorer: Record<string, number> = {};
  private timeRemaining: number;
  private phase: HudSnapshot['phase'] = 'kickoff';
  private phaseTimer = 1.0;
  private commentary = 'Selamat datang ke perlawanan! Wisel akan ditiup sebentar lagi.';
  private lastScorer = '';
  private lastScorerTeam: 'home' | 'away' = 'home';

  // Shot Charging
  private chargingShoot = false;
  private shotCharge = 0;

  // Replay Buffer
  private replayBuffer: ReplayFrame[] = [];
  private replayIdx = 0;
  private replayAccum = 0;

  // Input State
  private keys = new Set<string>();
  private joyVec = { x: 0, y: 0 };
  private touchSprint = false;

  constructor(
    container: HTMLElement,
    params: {
      config: MatchLaunchConfig;
      homeTeam: TeamData;
      awayTeam: TeamData;
      stadium: StadiumData;
      squadPlayers: PlayerCardData[];
      equippedJersey: GearItem;
      equippedBoots: GearItem;
      callbacks: EngineCallbacks;
    }
  ) {
    this.container = container;
    this.config = params.config;
    this.homeTeam = params.homeTeam;
    this.awayTeam = params.awayTeam;
    this.stadium = params.stadium;
    this.squadPlayers = params.squadPlayers;
    this.equippedJersey = params.equippedJersey;
    this.equippedBoots = params.equippedBoots;
    this.callbacks = params.callbacks;
    this.timeRemaining = params.config.durationSeconds;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.stadium.skyBottom);
    this.scene.fog = new THREE.FogExp2(this.stadium.fogColor, 0.0085);

    // Camera
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(48, aspect, 0.1, 240);
    this.camera.position.set(0, 14, 24);

    this.buildLighting();
    this.buildStadium();
    this.buildBall();
    this.spawnPlayers();

    if (this.config.mode === 'penalty') {
      this.setupPenaltyMode();
    } else if (this.config.mode === 'training') {
      this.setupTrainingTargets();
    }

    this.bindEvents();
    soundEngine.startCrowd();
    soundEngine.playWhistle('short');
    this.setCommentary(
      this.config.mode === 'penalty'
        ? 'Cabaran Penalti bermula! Arahkan sasaran & tahan SHOOT!'
        : this.config.mode === 'training'
        ? 'Latihan bebas! Gelecek, hantaran & sasar ke gol!'
        : `Sepak mula! ${this.homeTeam.name} vs ${this.awayTeam.name}`
    );

    this.lastTime = performance.now();
    this.emitHud();
    this.loop(this.lastTime);
  }

  private buildLighting() {
    const isDay = this.stadium.timeOfDay === 'day';
    const isSunset = this.stadium.timeOfDay === 'sunset';

    const hemi = new THREE.HemisphereLight(
      isDay ? 0xffffff : isSunset ? 0xffd1a9 : 0xcce0ff,
      0x183d24,
      isDay ? 1.15 : 0.72
    );
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(
      isSunset ? 0xffb36b : 0xffffff,
      isDay ? 1.4 : isSunset ? 1.25 : 1.05
    );
    key.position.set(18, 34, 22);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.near = 5;
    key.shadow.camera.far = 95;
    const d = 32;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    this.scene.add(key);

    if (!isDay) {
      // Warm stadium floodlight towers
      const corners = [
        [-HALF_W - 8, 22, -HALF_L - 8],
        [HALF_W + 8, 22, -HALF_L - 8],
        [-HALF_W - 8, 22, HALF_L + 8],
        [HALF_W + 8, 22, HALF_L + 8],
      ];
      corners.forEach(([x, y, z]) => {
        const pl = new THREE.PointLight(0xfff4d6, 1.35, 85, 1.2);
        pl.position.set(x, y, z);
        this.scene.add(pl);
      });
    }
  }

  private buildStadium() {
    // Sky dome gradient
    const skyGeo = new THREE.SphereGeometry(140, 24, 16);
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 32;
    skyCanvas.height = 256;
    const sCtx = skyCanvas.getContext('2d')!;
    const grad = sCtx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, this.stadium.skyTop);
    grad.addColorStop(0.55, this.stadium.skyBottom);
    grad.addColorStop(1, this.stadium.fogColor);
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 32, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Outer stadium apron turf
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(PITCH_W + 24, PITCH_L + 24),
      new THREE.MeshStandardMaterial({ color: '#174f29', roughness: 0.95 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.02;
    apron.receiveShadow = true;
    this.scene.add(apron);

    // Main pitch with FIFA lines & mowed stripes
    const pitchTex = createPitchTexture(this.stadium);
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(PITCH_W + 3.2, PITCH_L + 3.2),
      new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.88 })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.receiveShadow = true;
    this.scene.add(pitch);

    // Goals
    this.awayNet = this.buildGoal(-HALF_L, 1); // Away goal at -Z (Home attacks -Z)
    this.homeNet = this.buildGoal(HALF_L, -1); // Home goal at +Z

    // Corner flags
    const flagMat = new THREE.MeshStandardMaterial({ color: '#f5b82e', side: THREE.DoubleSide });
    const poleMat = new THREE.MeshStandardMaterial({ color: '#f8fafc' });
    [
      [-HALF_W, -HALF_L],
      [HALF_W, -HALF_L],
      [-HALF_W, HALF_L],
      [HALF_W, HALF_L],
    ].forEach(([cx, cz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.45, 6), poleMat);
      pole.position.set(cx, 0.72, cz);
      this.scene.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.3), flagMat);
      flag.position.set(cx + 0.22, 1.28, cz);
      this.scene.add(flag);
    });

    // LED Ad Boards
    const adTex = createAdBoardTexture();
    const adMat = new THREE.MeshStandardMaterial({
      map: adTex,
      emissive: '#ffffff',
      emissiveMap: adTex,
      emissiveIntensity: 0.35,
      roughness: 0.5,
    });
    const sideBoardL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.0, PITCH_L + 8), adMat);
    sideBoardL.position.set(-HALF_W - 2.9, 0.5, 0);
    this.scene.add(sideBoardL);
    const sideBoardR = sideBoardL.clone();
    sideBoardR.position.x = HALF_W + 2.9;
    this.scene.add(sideBoardR);
    const endBoardN = new THREE.Mesh(new THREE.BoxGeometry(PITCH_W + 5.8, 1.0, 0.4), adMat);
    endBoardN.position.set(0, 0.5, -HALF_L - 3.6);
    this.scene.add(endBoardN);
    const endBoardS = endBoardN.clone();
    endBoardS.position.z = HALF_L + 3.6;
    this.scene.add(endBoardS);

    // Tiered Stadium Stands
    const standMat = new THREE.MeshStandardMaterial({ color: this.stadium.standColor, roughness: 0.9 });
    for (let tier = 0; tier < 3; tier++) {
      const dist = 5.6 + tier * 3.1;
      const height = 2.6 + tier * 2.2;
      const y = height / 2;

      const sW = new THREE.Mesh(new THREE.BoxGeometry(3.2, height, PITCH_L + dist * 2), standMat);
      sW.position.set(-HALF_W - dist, y, 0);
      this.scene.add(sW);
      const sE = sW.clone();
      sE.position.x = HALF_W + dist;
      this.scene.add(sE);

      const sN = new THREE.Mesh(new THREE.BoxGeometry(PITCH_W + dist * 2, height, 3.2), standMat);
      sN.position.set(0, y, -HALF_L - dist - 1.2);
      this.scene.add(sN);
      const sS = sN.clone();
      sS.position.z = HALF_L + dist + 1.2;
      this.scene.add(sS);
    }

    // Floodlight Towers
    const towerMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5, roughness: 0.5 });
    const lampMat = new THREE.MeshBasicMaterial({ color: '#fff7d6' });
    [
      [-HALF_W - 12, -HALF_L - 12],
      [HALF_W + 12, -HALF_L - 12],
      [-HALF_W - 12, HALF_L + 12],
      [HALF_W + 12, HALF_L + 12],
    ].forEach(([tx, tz]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 24, 8), towerMat);
      pole.position.set(tx, 12, tz);
      this.scene.add(pole);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.2, 0.8), lampMat);
      bank.position.set(tx, 24, tz);
      bank.lookAt(0, 0, 0);
      this.scene.add(bank);
    });

    // Instanced Cheering Crowd Spectators (high perf)
    const count = 420;
    const specGeo = new THREE.BoxGeometry(0.55, 0.95, 0.55);
    const specMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    this.crowdMesh = new THREE.InstancedMesh(specGeo, specMat, count);
    const palette = [
      new THREE.Color('#f5b82e'),
      new THREE.Color('#f8fafc'),
      new THREE.Color('#16a34a'),
      new THREE.Color('#ef4444'),
      new THREE.Color('#38bdf8'),
      new THREE.Color('#111827'),
    ];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const side = i % 4;
      const tier = Math.floor(Math.random() * 3);
      const y = 3.1 + tier * 2.2;
      let x = 0;
      let z = 0;
      if (side === 0) {
        x = -HALF_W - 5.4 - tier * 3.1 + (Math.random() - 0.5);
        z = (Math.random() - 0.5) * (PITCH_L + 10);
      } else if (side === 1) {
        x = HALF_W + 5.4 + tier * 3.1 + (Math.random() - 0.5);
        z = (Math.random() - 0.5) * (PITCH_L + 10);
      } else if (side === 2) {
        x = (Math.random() - 0.5) * (PITCH_W + 10);
        z = -HALF_L - 6.6 - tier * 3.1 + (Math.random() - 0.5);
      } else {
        x = (Math.random() - 0.5) * (PITCH_W + 10);
        z = HALF_L + 6.6 + tier * 3.1 + (Math.random() - 0.5);
      }
      dummy.position.set(x, y, z);
      dummy.scale.set(1, 0.9 + Math.random() * 0.25, 1);
      dummy.updateMatrix();
      this.crowdMesh.setMatrixAt(i, dummy.matrix);
      this.crowdMesh.setColorAt(i, palette[Math.floor(Math.random() * palette.length)]);
      this.crowdBaseY.push(y);
      this.crowdData.push({ x, z, phase: Math.random() * Math.PI * 2 });
    }
    this.crowdMesh.instanceMatrix.needsUpdate = true;
    if (this.crowdMesh.instanceColor) this.crowdMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.crowdMesh);
  }

  private buildGoal(zLine: number, inwardDir: number): THREE.Mesh {
    const group = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.35, roughness: 0.3 });
    const postR = 0.11;

    const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, GOAL_H, 10), postMat);
    leftPost.position.set(-GOAL_W / 2, GOAL_H / 2, zLine);
    leftPost.castShadow = true;
    group.add(leftPost);

    const rightPost = leftPost.clone();
    rightPost.position.x = GOAL_W / 2;
    group.add(rightPost);

    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, GOAL_W + postR * 2, 10), postMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, GOAL_H, zLine);
    crossbar.castShadow = true;
    group.add(crossbar);

    // Back net
    const netTex = createNetTexture();
    const netMat = new THREE.MeshBasicMaterial({
      map: netTex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const backNet = new THREE.Mesh(new THREE.BoxGeometry(GOAL_W, GOAL_H, GOAL_DEPTH), netMat);
    backNet.position.set(0, GOAL_H / 2, zLine - inwardDir * (GOAL_DEPTH / 2));
    group.add(backNet);

    this.scene.add(group);
    return backNet;
  }

  private buildBall() {
    const tex = createSoccerBallTexture();
    this.ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(BALL_R, 20, 16),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.08 })
    );
    this.ballMesh.castShadow = true;
    this.ballMesh.position.copy(this.ballPos);
    this.scene.add(this.ballMesh);

    this.ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.36, 16),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.38, depthWrite: false })
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.y = 0.02;
    this.scene.add(this.ballShadow);
  }

  private createPlayerMesh(opts: {
    name: string;
    number: number;
    primary: string;
    secondary: string;
    shorts: string;
    boots: string;
    skin: string;
    hair: string;
    hairStyle: PlayerCardData['hairStyle'];
    hasGlasses?: boolean;
    isGK: boolean;
    team: 'home' | 'away';
  }) {
    const root = new THREE.Group();

    // Active indicator ring on grass
    const indMat = new THREE.MeshBasicMaterial({
      color: opts.team === 'home' ? '#fde047' : '#38bdf8',
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const indicator = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.84, 24), indMat);
    indicator.rotation.x = -Math.PI / 2;
    indicator.position.y = 0.04;
    root.add(indicator);

    // Contact shadow
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.5, 16),
      new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.32, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    root.add(shadow);

    const skinMat = new THREE.MeshStandardMaterial({ color: opts.skin, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: opts.hair, roughness: 0.8 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: opts.shorts, roughness: 0.7 });
    const bootMat = new THREE.MeshStandardMaterial({ color: opts.boots, roughness: 0.45, metalness: 0.15 });
    const sockMat = new THREE.MeshStandardMaterial({ color: opts.secondary, roughness: 0.7 });

    // Torso with jersey back number texture
    const jerseyTex = createJerseyBackTexture(opts.primary, opts.secondary, opts.number, opts.name);
    const frontMat = new THREE.MeshStandardMaterial({ color: opts.primary, roughness: 0.65 });
    const backMat = new THREE.MeshStandardMaterial({ map: jerseyTex, roughness: 0.65 });
    const torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.76, 0.34),
      [frontMat, frontMat, frontMat, frontMat, frontMat, backMat]
    );
    torso.position.y = 1.24;
    torso.castShadow = true;
    root.add(torso);

    // Shorts waist
    const hip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.33), shortsMat);
    hip.position.y = 0.76;
    hip.castShadow = true;
    root.add(hip);

    // Legs helper
    const makeLeg = (xOff: number) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(xOff, 0.7, 0);
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.24), skinMat);
      thigh.position.y = -0.15;
      legGroup.add(thigh);
      const sock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.21), sockMat);
      sock.position.y = -0.45;
      legGroup.add(sock);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.36), bootMat);
      boot.position.set(0, -0.63, 0.06);
      boot.castShadow = true;
      legGroup.add(boot);
      root.add(legGroup);
      return legGroup;
    };
    const leftLeg = makeLeg(-0.18);
    const rightLeg = makeLeg(0.18);

    // Arms helper
    const makeArm = (xOff: number) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(xOff, 1.54, 0);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.22), frontMat);
      sleeve.position.y = -0.11;
      armGroup.add(sleeve);
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.17), skinMat);
      forearm.position.y = -0.39;
      armGroup.add(forearm);
      if (opts.isGK) {
        const glove = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.16, 0.2),
          new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.4 })
        );
        glove.position.y = -0.6;
        armGroup.add(glove);
      }
      root.add(armGroup);
      return armGroup;
    };
    const leftArm = makeArm(-0.44);
    const rightArm = makeArm(0.44);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), skinMat);
    head.position.y = 1.92;
    head.castShadow = true;
    root.add(head);

    // Eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#14110f' });
    const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    lEye.position.set(-0.09, 1.93, 0.25);
    const rEye = lEye.clone();
    rEye.position.x = 0.09;
    root.add(lEye, rEye);

    // Ears
    const lEar = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
    lEar.position.set(-0.28, 1.91, 0.0);
    const rEar = lEar.clone();
    rEar.position.x = 0.28;
    root.add(lEar, rEar);

    // Hairstyles matching Thariq Ziyad, Hiraki, and Anas!
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.295, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    cap.position.y = 1.94;
    root.add(cap);

    if (opts.hairStyle === 'spiky') {
      // Thariq Ziyad swept messy front spikes
      for (let i = -2; i <= 2; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 6), hairMat);
        spike.position.set(i * 0.08, 2.2, 0.1);
        spike.rotation.x = 0.45;
        root.add(spike);
      }
    } else if (opts.hairStyle === 'bangs') {
      // Hiraki soft forehead bangs
      const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.12), hairMat);
      fringe.position.set(0, 2.04, 0.24);
      root.add(fringe);
    } else if (opts.hairStyle === 'fringe_glasses') {
      // Anas neat straight bowl fringe
      const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.13, 0.14), hairMat);
      fringe.position.set(0, 2.04, 0.23);
      root.add(fringe);
    } else if (opts.hairStyle === 'afro') {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), hairMat);
      puff.position.set(0, 2.08, -0.02);
      root.add(puff);
    }

    // Distinctive round black-framed glasses for Anas!
    if (opts.hasGlasses) {
      const frameMat = new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.25, metalness: 0.4 });
      const lRim = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 8, 20), frameMat);
      lRim.position.set(-0.095, 1.93, 0.265);
      const rRim = lRim.clone();
      rRim.position.x = 0.095;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.016, 0.016), frameMat);
      bridge.position.set(0, 1.94, 0.27);
      root.add(lRim, rRim, bridge);
    }

    this.scene.add(root);
    return { group: root, leftLeg, rightLeg, leftArm, rightArm, indicator };
  }

  private spawnPlayers() {
    const mode = this.config.mode;
    const isDuel = mode === 'duel_1v1';
    const isPenalty = mode === 'penalty';
    const isTraining = mode === 'training';

    const homeKitPrimary = this.equippedJersey?.color || this.homeTeam.primaryColor;
    const homeKitSecondary = this.equippedJersey?.secondaryColor || this.homeTeam.secondaryColor;
    const homeBoots = this.equippedBoots?.color || '#111827';

    const makeHomeEntity = (
      card: PlayerCardData,
      role: PlayerEntity['role'],
      hx: number,
      hz: number,
      isGK: boolean
    ): PlayerEntity => {
      const mesh = this.createPlayerMesh({
        name: card.shortName,
        number: card.number,
        primary: isGK ? this.homeTeam.gkColor : homeKitPrimary,
        secondary: isGK ? '#0f172a' : homeKitSecondary,
        shorts: this.homeTeam.shortsColor,
        boots: homeBoots,
        skin: card.skinColor,
        hair: card.hairColor,
        hairStyle: card.hairStyle,
        hasGlasses: card.hasGlasses,
        isGK,
        team: 'home',
      });
      mesh.group.position.set(hx, 0, hz);
      return {
        id: card.id,
        name: card.shortName,
        number: card.number,
        team: 'home',
        isGK,
        isCaptain: role === 'ST',
        role,
        speedStat: card.stats.speed,
        shootStat: card.stats.shooting,
        defendStat: card.stats.defending,
        dribbleStat: card.stats.dribbling,
        homePos: new THREE.Vector3(hx, 0, hz),
        pos: new THREE.Vector3(hx, 0, hz),
        vel: new THREE.Vector3(),
        facing: Math.PI, // Facing -Z (attacking away goal)
        stamina: 100,
        stridePhase: Math.random() * 6,
        kickAnim: 0,
        tackleAnim: 0,
        stunTimer: 0,
        diveAnim: 0,
        diveDir: 0,
        ...mesh,
        aiCooldown: 0,
      };
    };

    const makeAwayEntity = (
      id: string,
      name: string,
      number: number,
      role: PlayerEntity['role'],
      hx: number,
      hz: number,
      isGK: boolean,
      hairStyle: PlayerCardData['hairStyle']
    ): PlayerEntity => {
      const diff = this.config.difficulty;
      const base = Math.round(62 + diff * 30);
      const mesh = this.createPlayerMesh({
        name,
        number,
        primary: isGK ? this.awayTeam.gkColor : this.awayTeam.primaryColor,
        secondary: this.awayTeam.secondaryColor,
        shorts: this.awayTeam.shortsColor,
        boots: '#111827',
        skin: ['#d9a47c', '#c68a63', '#e5be9e', '#8e5a3b'][number % 4],
        hair: '#1a1614',
        hairStyle,
        isGK,
        team: 'away',
      });
      mesh.group.position.set(hx, 0, hz);
      return {
        id,
        name,
        number,
        team: 'away',
        isGK,
        isCaptain: role === 'ST',
        role,
        speedStat: base + (role === 'ST' ? 4 : 0),
        shootStat: base + (role === 'ST' ? 5 : 0),
        defendStat: base + (role === 'CB' || isGK ? 6 : 0),
        dribbleStat: base,
        homePos: new THREE.Vector3(hx, 0, hz),
        pos: new THREE.Vector3(hx, 0, hz),
        vel: new THREE.Vector3(),
        facing: 0, // Facing +Z
        stamina: 100,
        stridePhase: Math.random() * 6,
        kickAnim: 0,
        tackleAnim: 0,
        stunTimer: 0,
        diveAnim: 0,
        diveDir: 0,
        ...mesh,
        aiCooldown: 0,
      };
    };

    const pick = (idx: number) => this.squadPlayers[idx] || this.squadPlayers[0];

    if (isPenalty) {
      // Only Thariq (shooter) & Away GK
      this.players.push(makeHomeEntity(pick(0), 'ST', 0, -HALF_L + 10.6, false));
      this.players.push(makeAwayEntity('away-gk', 'KIPER', 1, 'GK', 0, -HALF_L + 0.8, true, 'slick'));
      this.controlledHomeIdx = 0;
      return;
    }

    if (isDuel) {
      this.players.push(makeHomeEntity(pick(0), 'ST', 0, 5.5, false));
      this.players.push(makeHomeEntity(pick(4), 'GK', 0, HALF_L - 1.2, true));
      this.players.push(makeAwayEntity('away-st', this.awayTeam.shortName + ' 9', 9, 'ST', 0, -5.5, false, 'spiky'));
      this.players.push(makeAwayEntity('away-gk', 'GK', 1, 'GK', 0, -HALF_L + 1.2, true, 'buzz'));
      this.controlledHomeIdx = 0;
      if (this.config.p2Human) this.controlledAwayIdx = 2;
      return;
    }

    // 5v5 Team Match (or Training with 3 heroes + GK)
    this.players.push(makeHomeEntity(pick(0), 'ST', 0, 4.5, false)); // Thariq Ziyad
    this.players.push(makeHomeEntity(pick(1), 'RW', 8.5, 9, false)); // Hiraki
    this.players.push(makeHomeEntity(pick(2), 'CM', -6.5, 11.5, false)); // Anas (with glasses!)
    if (!isTraining) {
      this.players.push(makeHomeEntity(pick(3), 'CB', 0, 17.5, false)); // Defender
      this.players.push(makeHomeEntity(pick(4), 'GK', 0, HALF_L - 1.2, true)); // Home GK
    }

    if (isTraining) {
      this.players.push(makeAwayEntity('away-gk', 'KIPER', 1, 'GK', 0, -HALF_L + 1.2, true, 'buzz'));
      this.controlledHomeIdx = 0;
      return;
    }

    const oppNames = ['SILVA', 'MARCO', 'REN', 'VANCE', 'KIPER'];
    this.players.push(makeAwayEntity('away-st', oppNames[0], 9, 'ST', 0, -4.5, false, 'spiky'));
    this.players.push(makeAwayEntity('away-rw', oppNames[1], 11, 'RW', -8, -9.5, false, 'bangs'));
    this.players.push(makeAwayEntity('away-cm', oppNames[2], 8, 'CM', 6.5, -12, false, 'afro'));
    this.players.push(makeAwayEntity('away-cb', oppNames[3], 4, 'CB', 0, -17.5, false, 'buzz'));
    this.players.push(makeAwayEntity('away-gk', oppNames[4], 1, 'GK', 0, -HALF_L + 1.2, true, 'slick'));

    this.controlledHomeIdx = 0;
    if (this.config.p2Human) {
      this.controlledAwayIdx = 5;
    }
  }

  private setupPenaltyMode() {
    this.ballPos.set(0, BALL_R, -HALF_L + 9.2);
    this.ballVel.set(0, 0, 0);
    this.phase = 'playing';

    // 3D Target Reticle inside goal
    const rg = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 28),
      new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide })
    );
    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 16),
      new THREE.MeshBasicMaterial({ color: '#ef4444', side: THREE.DoubleSide })
    );
    rg.add(ring, dot);
    rg.position.set(this.penaltyAim.x, this.penaltyAim.y, -HALF_L + 0.15);
    this.scene.add(rg);
    this.reticleGroup = rg;
  }

  private setupTrainingTargets() {
    const mat = new THREE.MeshStandardMaterial({ color: '#f5b82e', emissive: '#b45309', emissiveIntensity: 0.4 });
    [
      [-6, 0.4, -10],
      [0, 0.4, -14],
      [6, 0.4, -10],
      [-5, 0.4, -2],
      [5, 0.4, -2],
    ].forEach(([x, y, z]) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 8), mat);
      cone.position.set(x, y, z);
      this.scene.add(cone);
      this.targetRings.push(cone);
    });
  }

  // ---------------- Public Control API (React Touch HUD) ----------------
  public setJoystick(x: number, y: number) {
    this.joyVec.x = Math.max(-1, Math.min(1, x));
    this.joyVec.y = Math.max(-1, Math.min(1, y));
  }

  public setSprint(active: boolean) {
    this.touchSprint = active;
  }

  public startShootCharge() {
    if (this.phase !== 'playing') return;
    if (this.config.mode === 'penalty') {
      if (!this.penaltyShotActive) {
        this.chargingShoot = true;
        this.shotCharge = 0.25;
      }
      return;
    }
    this.chargingShoot = true;
    this.shotCharge = 0.2;
  }

  public releaseShoot() {
    if (!this.chargingShoot) return;
    this.chargingShoot = false;
    const power = Math.max(0.28, Math.min(1, this.shotCharge));
    this.shotCharge = 0;

    if (this.config.mode === 'penalty') {
      this.executePenaltyShot(power);
      return;
    }
    const p = this.players[this.controlledHomeIdx];
    if (p) this.performShoot(p, power);
  }

  public triggerPass() {
    if (this.phase !== 'playing' || this.config.mode === 'penalty') return;
    const p = this.players[this.controlledHomeIdx];
    if (p) this.performPass(p);
  }

  public triggerTackle() {
    if (this.phase !== 'playing' || this.config.mode === 'penalty') return;
    const p = this.players[this.controlledHomeIdx];
    if (p) this.performTackle(p);
  }

  public triggerSwitchPlayer() {
    if (this.config.mode === 'penalty') return;
    let bestIdx = this.controlledHomeIdx;
    let bestDist = Infinity;
    this.players.forEach((p, idx) => {
      if (p.team !== 'home' || p.isGK || idx === this.controlledHomeIdx) return;
      const d = p.pos.distanceTo(this.ballPos);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    this.controlledHomeIdx = bestIdx;
    soundEngine.playClick();
    this.setCommentary(`Kawalan bertukar ke ${this.players[bestIdx].name}!`);
  }

  public togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTime = performance.now();
      this.emitHud();
    }
  }

  public skipReplay() {
    if (this.phase === 'replay' || this.phase === 'goal') {
      this.resetAfterGoal();
    }
  }

  public finishTrainingNow() {
    this.endMatch();
  }

  // ---------------- Input Events ----------------
  private onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    if (this.keys.has(k)) return;
    this.keys.add(k);

    if (k === ' ' || k === 'f') {
      this.startShootCharge();
    } else if (k === 'e' || k === 'g' || k === 'x') {
      this.triggerPass();
    } else if (k === 'v' || k === 'c') {
      this.triggerTackle();
    } else if (k === 'q' || k === 'tab') {
      e.preventDefault();
      this.triggerSwitchPlayer();
    } else if (k === 'escape') {
      this.togglePause();
    }

    // P2 local actions
    if (this.config.p2Human && this.controlledAwayIdx >= 0) {
      const p2 = this.players[this.controlledAwayIdx];
      if (p2) {
        if (k === 'k') this.performShoot(p2, 0.78);
        if (k === 'l') this.performPass(p2);
        if (k === '.') this.performTackle(p2);
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    this.keys.delete(k);
    if (k === ' ' || k === 'f') {
      this.releaseShoot();
    }
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.animId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    soundEngine.stopCrowd();
    this.renderer.dispose();
  }

  // ---------------- Match Actions ----------------
  private executePenaltyShot(power: number) {
    if (this.penaltyShotActive) return;
    this.penaltyShotActive = true;
    this.penaltyWaitTimer = 2.0;

    const shooter = this.players[0];
    shooter.kickAnim = 0.45;
    soundEngine.playKick(power);

    const target = new THREE.Vector3(this.penaltyAim.x, this.penaltyAim.y, -HALF_L);
    const dir = target.clone().sub(this.ballPos);
    const flight = Math.max(0.45, 0.8 - power * 0.25);
    this.ballVel.set(
      dir.x / flight + (Math.random() - 0.5) * 0.55 * power,
      Math.max(1.2, dir.y / flight + 2.8 * flight),
      dir.z / flight
    );

    // Away GK dives intelligently
    const gk = this.players[1];
    const diff = this.config.difficulty;
    const guessedRight = Math.random() < 0.35 + diff * 0.38;
    const diveTargetX = guessedRight ? this.penaltyAim.x : (this.penaltyAim.x > 0 ? -2.2 : 2.2);
    gk.diveAnim = 0.9;
    gk.diveDir = Math.sign(diveTargetX - gk.pos.x) || 1;
    gk.vel.x = (diveTargetX - gk.pos.x) * 2.1;
    this.setCommentary(`Rembatan penalti padu oleh ${shooter.name}!`);
  }

  private performShoot(p: PlayerEntity, power: number) {
    const dist = p.pos.distanceTo(this.ballPos);
    if (this.ballOwner !== p && dist > 2.4) {
      this.performTackle(p);
      return;
    }

    const targetGoalZ = p.team === 'home' ? -HALF_L : HALF_L;
    const move = p.team === 'home' ? this.getP1Input() : { x: 0, y: 0 };
    const aimX = move.x * 3.1 + (Math.random() - 0.5) * 1.1;
    const aimPos = new THREE.Vector3(THREE.MathUtils.clamp(aimX, -GOAL_W * 0.48, GOAL_W * 0.48), 0, targetGoalZ);
    const dir = aimPos.sub(this.ballPos).normalize();
    const strength = 15 + power * 14 + (p.shootStat - 70) * 0.14;

    this.ballOwner = null;
    this.lastTouchPlayer = p;
    this.kickPickupLock = 0.28;
    this.ballVel.set(dir.x * strength, 2.2 + power * 4.4, dir.z * strength);
    p.kickAnim = 0.4;
    soundEngine.playKick(power);
    soundEngine.pulseCrowd();
    this.setCommentary(`Rembatan oleh ${p.name}!`);
  }

  private performPass(p: PlayerEntity) {
    const dist = p.pos.distanceTo(this.ballPos);
    if (this.ballOwner !== p && dist > 2.4) return;

    // Pick best teammate
    const fwd = new THREE.Vector3(Math.sin(p.facing), 0, Math.cos(p.facing));
    let best: PlayerEntity | null = null;
    let bestScore = -999;
    this.players.forEach((t) => {
      if (t === p || t.team !== p.team) return;
      const to = t.pos.clone().sub(p.pos);
      const d = to.length();
      if (d < 1.5) return;
      const align = to.normalize().dot(fwd);
      const score = align * 2.5 - d * 0.05;
      if (score > bestScore) {
        bestScore = score;
        best = t;
      }
    });

    this.ballOwner = null;
    this.lastTouchPlayer = p;
    this.kickPickupLock = 0.24;
    p.kickAnim = 0.3;

    if (best) {
      const target = (best as PlayerEntity).pos.clone().add((best as PlayerEntity).vel.clone().multiplyScalar(0.28));
      const dir = target.sub(this.ballPos).normalize();
      const speed = 15.5;
      this.ballVel.set(dir.x * speed, 0.7, dir.z * speed);
      if (p.team === 'home') {
        const idx = this.players.indexOf(best);
        if (idx >= 0 && !(best as PlayerEntity).isGK) {
          this.controlledHomeIdx = idx;
        }
      }
      this.setCommentary(`Hantaran kemas ${p.name} ke ${(best as PlayerEntity).name}!`);
    } else {
      this.ballVel.set(fwd.x * 14, 0.6, fwd.z * 14);
    }
    soundEngine.playKick(0.45);
  }

  private performTackle(p: PlayerEntity) {
    if (p.tackleAnim > 0) return;
    p.tackleAnim = 0.45;
    const fwd = new THREE.Vector3(Math.sin(p.facing), 0, Math.cos(p.facing));
    p.vel.addScaledVector(fwd, 9.5);
    soundEngine.playKick(0.3);

    // Check steal
    if (this.ballOwner && this.ballOwner.team !== p.team) {
      if (p.pos.distanceTo(this.ballOwner.pos) < 2.2) {
        this.ballOwner.stunTimer = 0.85;
        this.ballOwner = p;
        this.lastTouchPlayer = p;
        this.setCommentary(`Rampasan mantap oleh ${p.name}!`);
      }
    }
  }

  private getP1Input(): { x: number; y: number } {
    let x = this.joyVec.x;
    let y = this.joyVec.y;
    if (this.keys.has('a') || (!this.config.p2Human && this.keys.has('arrowleft'))) x -= 1;
    if (this.keys.has('d') || (!this.config.p2Human && this.keys.has('arrowright'))) x += 1;
    if (this.keys.has('w') || (!this.config.p2Human && this.keys.has('arrowup'))) y -= 1;
    if (this.keys.has('s') || (!this.config.p2Human && this.keys.has('arrowdown'))) y += 1;
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      x /= mag;
      y /= mag;
    }
    return { x, y };
  }

  private getP2Input(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    if (this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('arrowright')) x += 1;
    if (this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('arrowdown')) y += 1;
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      x /= mag;
      y /= mag;
    }
    return { x, y };
  }

  private setCommentary(text: string) {
    this.commentary = text;
  }

  private spawnConfetti(pos: THREE.Vector3) {
    const colors = ['#f5b82e', '#fde047', '#22c55e', '#f8fafc', '#ef4444'];
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.08);
    for (let i = 0; i < 42; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colors[i % colors.length] });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos).add(new THREE.Vector3((Math.random() - 0.5) * 4, 1.2, (Math.random() - 0.5) * 2));
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * 9, 4 + Math.random() * 8, (Math.random() - 0.5) * 9),
        life: 1.8 + Math.random() * 1.1,
      });
    }
  }

  // ---------------- Main Game Loop ----------------
  private loop = (now: number) => {
    if (this.disposed) return;
    this.animId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.phase === 'paused' || this.phase === 'ended') {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Charge bar update
    if (this.chargingShoot) {
      this.shotCharge = Math.min(1, this.shotCharge + dt * 1.25);
    }

    this.updateCrowd(now / 1000);
    this.updateParticles(dt);

    if (this.phase === 'replay') {
      this.updateReplay(dt);
    } else if (this.phase === 'goal') {
      this.phaseTimer -= dt;
      this.updateBallPhysics(dt);
      if (this.phaseTimer <= 0) {
        if (this.replayBuffer.length > 25 && this.config.mode !== 'penalty') {
          this.phase = 'replay';
          this.replayIdx = 0;
          this.replayAccum = 0;
          this.setCommentary('ULANG TAYANG JARINGAN GOL! 🎬');
        } else {
          this.resetAfterGoal();
        }
      }
    } else if (this.phase === 'kickoff') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'playing';
      }
    } else if (this.phase === 'playing') {
      if (this.config.mode === 'penalty') {
        this.updatePenalty(dt);
      } else {
        if (this.config.mode !== 'training') {
          this.timeRemaining = Math.max(0, this.timeRemaining - dt);
          if (this.timeRemaining <= 0) {
            this.endMatch();
            return;
          }
        }
        this.updatePlayers(dt);
        this.updateBallPhysics(dt);
        this.recordReplayFrame();
      }
    }

    this.updateMeshes();
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);

    this.hudTimer += dt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud();
    }
  };

  private updatePenalty(dt: number) {
    const inp = this.getP1Input();
    if (!this.penaltyShotActive) {
      this.penaltyAim.x = THREE.MathUtils.clamp(this.penaltyAim.x + inp.x * 5.2 * dt, -GOAL_W * 0.45, GOAL_W * 0.45);
      this.penaltyAim.y = THREE.MathUtils.clamp(this.penaltyAim.y - inp.y * 3.8 * dt, 0.45, GOAL_H - 0.35);
      if (this.reticleGroup) {
        this.reticleGroup.visible = true;
        this.reticleGroup.position.set(this.penaltyAim.x, this.penaltyAim.y, -HALF_L + 0.15);
      }
    } else {
      if (this.reticleGroup) this.reticleGroup.visible = false;
      this.penaltyWaitTimer -= dt;

      // Move GK dive
      const gk = this.players[1];
      gk.pos.x = THREE.MathUtils.clamp(gk.pos.x + gk.vel.x * dt, -GOAL_W * 0.45, GOAL_W * 0.45);
      gk.vel.x *= 0.94;
      if (gk.diveAnim > 0) gk.diveAnim = Math.max(0, gk.diveAnim - dt);

      // Update ball
      this.ballVel.y -= 9.5 * dt;
      this.ballPos.addScaledVector(this.ballVel, dt);
      if (this.ballPos.y < BALL_R) {
        this.ballPos.y = BALL_R;
        this.ballVel.y *= -0.45;
      }

      // Check GK save
      if (this.ballPos.z < -HALF_L + 1.5 && this.ballPos.z > -HALF_L - 0.5) {
        if (Math.abs(this.ballPos.x - gk.pos.x) < 1.05 && this.ballPos.y < 2.2) {
          this.ballVel.z = Math.abs(this.ballVel.z) * 0.4;
          this.ballVel.x += (Math.random() - 0.5) * 4;
          soundEngine.playPostHit();
          this.finishPenaltyRound('miss', 'DISELAMATKAN PENJAGA GOL! 🧤');
          return;
        }
      }

      // Check goal
      if (this.ballPos.z < -HALF_L) {
        if (Math.abs(this.ballPos.x) < GOAL_W / 2 && this.ballPos.y < GOAL_H) {
          this.netShakeAway = 1.0;
          this.spawnConfetti(this.ballPos);
          soundEngine.playGoalCheer();
          this.finishPenaltyRound('goal', 'GOOOL PENALTI SEMPURNA! ⚽🔥');
          return;
        } else {
          this.finishPenaltyRound('miss', 'TERSASAR KELUAR! Cuba lagi.');
          return;
        }
      }

      if (this.penaltyWaitTimer <= 0) {
        this.finishPenaltyRound('miss', 'TERSASAR!');
      }
    }

    // Shooter kick anim decay
    const shooter = this.players[0];
    if (shooter.kickAnim > 0) shooter.kickAnim = Math.max(0, shooter.kickAnim - dt);
  }

  private finishPenaltyRound(result: 'goal' | 'miss', msg: string) {
    this.penaltyResults.push(result);
    if (result === 'goal') {
      this.penaltyScore += 1;
      this.homeGoals = this.penaltyScore;
    }
    this.setCommentary(msg);
    this.penaltyShotActive = false;

    if (this.penaltyRound >= this.penaltyTotal) {
      setTimeout(() => {
        if (!this.disposed) this.endMatch();
      }, 950);
      this.phase = 'paused';
      this.emitHud();
      return;
    }

    this.penaltyRound += 1;
    this.ballPos.set(0, BALL_R, -HALF_L + 9.2);
    this.ballVel.set(0, 0, 0);
    const gk = this.players[1];
    gk.pos.set(0, 0, -HALF_L + 0.8);
    gk.vel.set(0, 0, 0);
    gk.diveAnim = 0;
    this.emitHud();
  }

  private updatePlayers(dt: number) {
    if (this.kickPickupLock > 0) this.kickPickupLock -= dt;

    this.players.forEach((p, idx) => {
      if (p.kickAnim > 0) p.kickAnim = Math.max(0, p.kickAnim - dt);
      if (p.tackleAnim > 0) p.tackleAnim = Math.max(0, p.tackleAnim - dt);
      if (p.stunTimer > 0) p.stunTimer = Math.max(0, p.stunTimer - dt);
      if (p.diveAnim > 0) p.diveAnim = Math.max(0, p.diveAnim - dt);
      if (p.aiCooldown > 0) p.aiCooldown -= dt;

      const isP1 = idx === this.controlledHomeIdx;
      const isP2 = idx === this.controlledAwayIdx && this.config.p2Human;

      let moveX = 0;
      let moveZ = 0;
      let sprinting = false;

      if (p.stunTimer > 0) {
        p.vel.multiplyScalar(0.85);
      } else if (isP1) {
        const inp = this.getP1Input();
        moveX = inp.x;
        moveZ = inp.y;
        sprinting = this.keys.has('shift') || this.touchSprint;
      } else if (isP2) {
        const inp = this.getP2Input();
        moveX = inp.x;
        moveZ = inp.y;
      } else if (p.isGK) {
        // Smart Goalkeeper AI
        const targetX = THREE.MathUtils.clamp(this.ballPos.x, -GOAL_W * 0.44, GOAL_W * 0.44);
        const dx = targetX - p.pos.x;
        moveX = THREE.MathUtils.clamp(dx * 1.4, -1, 1);
        const targetZ = p.team === 'home' ? HALF_L - 1.2 : -HALF_L + 1.2;
        moveZ = THREE.MathUtils.clamp((targetZ - p.pos.z) * 1.5, -0.5, 0.5);
        // GK clears/saves close ball
        if (p.pos.distanceTo(this.ballPos) < 1.3 && this.ballPos.y < 2.1 && this.kickPickupLock <= 0) {
          this.ballOwner = null;
          this.kickPickupLock = 0.4;
          const outDir = p.team === 'home' ? -1 : 1;
          this.ballVel.set((Math.random() - 0.5) * 9, 2.5, outDir * 14);
          p.diveAnim = 0.5;
          p.diveDir = Math.sign(this.ballPos.x - p.pos.x) || 1;
          soundEngine.playKick(0.6);
          this.setCommentary(`Tangkapan hebat oleh ${p.name}! 🧤`);
        }
      } else {
        // Outfield AI
        const ai = this.computeOutfieldAI(p, dt);
        moveX = ai.x;
        moveZ = ai.z;
        sprinting = ai.sprint;
      }

      if (p.tackleAnim <= 0 && p.stunTimer <= 0) {
        const baseSpeed = 6.2 + (p.speedStat - 60) * 0.085;
        const canSprint = sprinting && p.stamina > 8;
        const maxSpeed = baseSpeed * (canSprint ? 1.36 : 1.0) * (this.ballOwner === p ? 0.93 : 1.0);
        if (canSprint && (Math.abs(moveX) > 0.1 || Math.abs(moveZ) > 0.1)) {
          p.stamina = Math.max(0, p.stamina - dt * 26);
        } else {
          p.stamina = Math.min(100, p.stamina + dt * 16);
        }
        p.vel.x = THREE.MathUtils.lerp(p.vel.x, moveX * maxSpeed, dt * 10);
        p.vel.z = THREE.MathUtils.lerp(p.vel.z, moveZ * maxSpeed, dt * 10);
      } else {
        p.vel.multiplyScalar(0.92);
      }

      p.pos.addScaledVector(p.vel, dt);
      p.pos.x = THREE.MathUtils.clamp(p.pos.x, -HALF_W + 0.6, HALF_W - 0.6);
      p.pos.z = THREE.MathUtils.clamp(p.pos.z, -HALF_L + 0.6, HALF_L - 0.6);

      const speed = Math.hypot(p.vel.x, p.vel.z);
      if (speed > 0.4) {
        const desiredFacing = Math.atan2(p.vel.x, p.vel.z);
        let diff = desiredFacing - p.facing;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        p.facing += diff * Math.min(1, dt * 14);
        p.stridePhase += dt * speed * 1.9;
      } else {
        p.stridePhase = 0;
      }

      // Ball pickup / magnetic dribble
      if (this.kickPickupLock <= 0 && p.stunTimer <= 0 && !p.isGK) {
        const d = Math.hypot(p.pos.x - this.ballPos.x, p.pos.z - this.ballPos.z);
        if (d < 1.1 && this.ballPos.y < 1.35) {
          if (!this.ballOwner || (this.ballOwner !== p && this.ballOwner.team !== p.team && p.tackleAnim > 0)) {
            this.ballOwner = p;
            this.lastTouchPlayer = p;
            if (p.team === 'home') {
              this.controlledHomeIdx = idx;
            }
          }
        }
      }
    });

    // Separate overlapping players gently
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        const a = this.players[i];
        const b = this.players[j];
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.001 && d < 1.05) {
          const push = (1.05 - d) * 0.5;
          const nx = dx / d;
          const nz = dz / d;
          a.pos.x -= nx * push;
          a.pos.z -= nz * push;
          b.pos.x += nx * push;
          b.pos.z += nz * push;
        }
      }
    }
  }

  private computeOutfieldAI(p: PlayerEntity, _dt: number): { x: number; z: number; sprint: boolean } {
    const isHome = p.team === 'home';
    const goalZ = isHome ? -HALF_L : HALF_L;

    if (this.ballOwner === p) {
      // Dribble toward enemy goal
      const toGoalX = 0 - p.pos.x;
      const toGoalZ = goalZ - p.pos.z;
      const distGoal = Math.hypot(toGoalX, toGoalZ);
      if (distGoal < 14 && p.aiCooldown <= 0) {
        this.performShoot(p, 0.55 + Math.random() * 0.35);
        p.aiCooldown = 1.5;
        return { x: 0, z: 0, sprint: false };
      }
      if (!isHome && p.aiCooldown <= 0 && Math.random() < 0.012) {
        this.performPass(p);
        p.aiCooldown = 1.4;
      }
      return { x: toGoalX / distGoal, z: toGoalZ / distGoal, sprint: distGoal < 20 };
    }

    // Closest non-controlled teammate chases ball
    let closestSameTeam = true;
    const myDist = p.pos.distanceTo(this.ballPos);
    for (let i = 0; i < this.players.length; i++) {
      const other = this.players[i];
      if (other !== p && other.team === p.team && !other.isGK) {
        if (other.pos.distanceTo(this.ballPos) < myDist - 0.5) {
          closestSameTeam = false;
          break;
        }
      }
    }

    if (!isHome && closestSameTeam && (!this.ballOwner || this.ballOwner.team !== p.team)) {
      const dx = this.ballPos.x - p.pos.x;
      const dz = this.ballPos.z - p.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      if (d < 1.5 && this.ballOwner?.team === 'home' && p.aiCooldown <= 0 && Math.random() < 0.04) {
        this.performTackle(p);
        p.aiCooldown = 2.2;
      }
      return { x: dx / d, z: dz / d, sprint: d > 5 };
    }

    // Otherwise hold tactical position shifted slightly toward ball
    const shiftZ = (this.ballPos.z - p.homePos.z) * 0.32;
    const shiftX = (this.ballPos.x - p.homePos.x) * 0.25;
    const tx = THREE.MathUtils.clamp(p.homePos.x + shiftX, -HALF_W + 2, HALF_W - 2);
    const tz = THREE.MathUtils.clamp(p.homePos.z + shiftZ, -HALF_L + 3, HALF_L - 3);
    const dx = tx - p.pos.x;
    const dz = tz - p.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 1.0) return { x: 0, z: 0, sprint: false };
    return { x: dx / d, z: dz / d, sprint: d > 8 };
  }

  private updateBallPhysics(dt: number) {
    if (this.ballOwner && this.phase === 'playing') {
      const p = this.ballOwner;
      const ahead = 0.72;
      const targetX = p.pos.x + Math.sin(p.facing) * ahead;
      const targetZ = p.pos.z + Math.cos(p.facing) * ahead;
      this.ballPos.x = THREE.MathUtils.lerp(this.ballPos.x, targetX, Math.min(1, dt * 18));
      this.ballPos.z = THREE.MathUtils.lerp(this.ballPos.z, targetZ, Math.min(1, dt * 18));
      this.ballPos.y = BALL_R;
      this.ballVel.copy(p.vel);
      this.ballMesh.rotation.x += p.vel.z * dt * 2.2;
      this.ballMesh.rotation.z -= p.vel.x * dt * 2.2;
    } else {
      this.ballVel.y -= 12.5 * dt;
      this.ballPos.addScaledVector(this.ballVel, dt);

      if (this.ballPos.y < BALL_R) {
        this.ballPos.y = BALL_R;
        if (Math.abs(this.ballVel.y) > 0.8) {
          this.ballVel.y *= -0.52;
        } else {
          this.ballVel.y = 0;
        }
        this.ballVel.x *= Math.pow(0.28, dt);
        this.ballVel.z *= Math.pow(0.28, dt);
      } else {
        this.ballVel.x *= Math.pow(0.75, dt);
        this.ballVel.z *= Math.pow(0.75, dt);
      }

      this.ballMesh.rotation.x += this.ballVel.z * dt * 2.8;
      this.ballMesh.rotation.z -= this.ballVel.x * dt * 2.8;
    }

    // Touchlines
    if (this.ballPos.x < -HALF_W + BALL_R) {
      this.ballPos.x = -HALF_W + BALL_R;
      this.ballVel.x = Math.abs(this.ballVel.x) * 0.65;
    } else if (this.ballPos.x > HALF_W - BALL_R) {
      this.ballPos.x = HALF_W - BALL_R;
      this.ballVel.x = -Math.abs(this.ballVel.x) * 0.65;
    }

    // Check Goals
    if (this.phase === 'playing') {
      if (this.ballPos.z < -HALF_L) {
        if (Math.abs(this.ballPos.x) < GOAL_W / 2 && this.ballPos.y < GOAL_H) {
          this.registerGoal('home');
          return;
        }
        this.ballPos.z = -HALF_L + BALL_R;
        this.ballVel.z = Math.abs(this.ballVel.z) * 0.65;
        soundEngine.playPostHit();
      } else if (this.ballPos.z > HALF_L) {
        if (Math.abs(this.ballPos.x) < GOAL_W / 2 && this.ballPos.y < GOAL_H) {
          this.registerGoal('away');
          return;
        }
        this.ballPos.z = HALF_L - BALL_R;
        this.ballVel.z = -Math.abs(this.ballVel.z) * 0.65;
        soundEngine.playPostHit();
      }
    }
  }

  private registerGoal(team: 'home' | 'away') {
    this.ballOwner = null;
    this.phase = 'goal';
    this.phaseTimer = 1.6;
    if (team === 'home') {
      this.homeGoals += 1;
      this.netShakeAway = 1.0;
      const scorer = this.lastTouchPlayer?.team === 'home' ? this.lastTouchPlayer : this.players[0];
      this.lastScorer = scorer.name;
      this.goalsByScorer[scorer.id] = (this.goalsByScorer[scorer.id] || 0) + 1;
      this.setCommentary(`GOOOL!! Rembatan padu oleh ${scorer.name}! Stadium bergema! 🔥`);
    } else {
      this.awayGoals += 1;
      this.netShakeHome = 1.0;
      this.lastScorer = this.awayTeam.shortName;
      this.setCommentary(`Gol untuk ${this.awayTeam.name}! Teruskan serangan balas!`);
    }
    this.lastScorerTeam = team;
    soundEngine.playGoalCheer();
    soundEngine.playWhistle('short');
    this.spawnConfetti(this.ballPos);
    this.emitHud();
  }

  private resetAfterGoal() {
    this.ballPos.set(0, BALL_R, 0);
    this.ballVel.set(0, 0, 0);
    this.ballOwner = null;
    this.replayBuffer = [];
    this.players.forEach((p) => {
      p.pos.copy(p.homePos);
      p.vel.set(0, 0, 0);
      p.facing = p.team === 'home' ? Math.PI : 0;
      p.stunTimer = 0;
    });
    this.phase = 'kickoff';
    this.phaseTimer = 1.0;
    soundEngine.playWhistle('short');
    this.setCommentary('Sepak mula semula!');
    this.emitHud();
  }

  private recordReplayFrame() {
    this.replayBuffer.push({
      ballPos: [this.ballPos.x, this.ballPos.y, this.ballPos.z],
      players: this.players.map((p) => [p.pos.x, p.pos.y, p.pos.z, p.facing]),
    });
    if (this.replayBuffer.length > 130) {
      this.replayBuffer.shift();
    }
  }

  private updateReplay(dt: number) {
    this.replayAccum += dt;
    if (this.replayAccum >= 0.025) {
      this.replayAccum = 0;
      this.replayIdx += 1;
      if (this.replayIdx >= this.replayBuffer.length) {
        this.resetAfterGoal();
        return;
      }
      const frame = this.replayBuffer[this.replayIdx];
      this.ballPos.set(frame.ballPos[0], frame.ballPos[1], frame.ballPos[2]);
      frame.players.forEach((arr, i) => {
        if (this.players[i]) {
          this.players[i].pos.set(arr[0], arr[1], arr[2]);
          this.players[i].facing = arr[3];
        }
      });
    }
  }

  private updateCrowd(timeSec: number) {
    const cheerAmp = this.phase === 'goal' || this.phase === 'replay' ? 0.55 : 0.08;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < this.crowdData.length; i++) {
      const c = this.crowdData[i];
      dummy.position.set(c.x, this.crowdBaseY[i] + Math.abs(Math.sin(timeSec * 6 + c.phase)) * cheerAmp, c.z);
      dummy.updateMatrix();
      this.crowdMesh.setMatrixAt(i, dummy.matrix);
    }
    this.crowdMesh.instanceMatrix.needsUpdate = true;

    if (this.netShakeAway > 0) {
      this.netShakeAway = Math.max(0, this.netShakeAway - 0.025);
      this.awayNet.scale.z = 1 + Math.sin(timeSec * 30) * 0.14 * this.netShakeAway;
    }
    if (this.netShakeHome > 0) {
      this.netShakeHome = Math.max(0, this.netShakeHome - 0.025);
      this.homeNet.scale.z = 1 + Math.sin(timeSec * 30) * 0.14 * this.netShakeHome;
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vel.y -= 9.5 * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      pt.mesh.rotation.x += dt * 5;
      pt.mesh.rotation.y += dt * 4;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }
    this.targetRings.forEach((cone, idx) => {
      cone.rotation.y += dt * 2.2;
      if (cone.position.distanceTo(this.ballPos) < 1.1) {
        cone.scale.setScalar(1.3);
        setTimeout(() => {
          if (cone) cone.scale.setScalar(1.0);
        }, 250);
        if (idx >= 0) soundEngine.playCoin();
      }
    });
  }

  private updateMeshes() {
    this.ballMesh.position.copy(this.ballPos);
    this.ballShadow.position.set(this.ballPos.x, 0.025, this.ballPos.z);
    const s = Math.max(0.45, 1 - this.ballPos.y * 0.12);
    this.ballShadow.scale.setScalar(s);

    this.players.forEach((p, idx) => {
      p.group.position.set(p.pos.x, p.pos.y, p.pos.z);
      p.group.rotation.y = p.facing;

      // Active highlight ring
      const indMat = p.indicator.material as THREE.MeshBasicMaterial;
      if (idx === this.controlledHomeIdx) {
        indMat.opacity = 0.9;
        indMat.color.set('#fde047');
      } else if (idx === this.controlledAwayIdx && this.config.p2Human) {
        indMat.opacity = 0.85;
        indMat.color.set('#38bdf8');
      } else {
        indMat.opacity = 0;
      }

      // Limb animations
      const swing = Math.sin(p.stridePhase) * 0.65;
      p.leftLeg.rotation.x = swing;
      p.rightLeg.rotation.x = p.kickAnim > 0 ? -1.1 : -swing;
      p.leftArm.rotation.x = -swing * 0.7;
      p.rightArm.rotation.x = swing * 0.7;

      // Celebration arms up
      if (this.phase === 'goal' && p.team === this.lastScorerTeam) {
        p.leftArm.rotation.x = -2.6;
        p.rightArm.rotation.x = -2.6;
        p.group.position.y = Math.abs(Math.sin(performance.now() * 0.012 + idx)) * 0.45;
      } else if (p.diveAnim > 0) {
        p.group.rotation.z = p.diveDir * -0.95;
      } else {
        p.group.rotation.z = 0;
      }
    });
  }

  private updateCamera(dt: number) {
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (this.config.mode === 'penalty') {
      desiredPos.set(0, 3.8, -HALF_L + 16.5);
      desiredLook.set(this.penaltyAim.x * 0.4, 1.35, -HALF_L);
    } else if (this.phase === 'replay') {
      desiredPos.set(this.ballPos.x + 7.5, 4.2, this.ballPos.z + 8.5);
      desiredLook.copy(this.ballPos);
    } else if (this.phase === 'goal') {
      desiredPos.set(this.ballPos.x + 6, 5.2, this.ballPos.z + 10);
      desiredLook.copy(this.ballPos);
    } else {
      // Dynamic broadcast + behind-action follow camera
      desiredPos.set(
        THREE.MathUtils.clamp(this.ballPos.x * 0.55, -10, 10),
        14.2,
        THREE.MathUtils.clamp(this.ballPos.z + 17.5, -12, HALF_L + 12)
      );
      desiredLook.set(this.ballPos.x * 0.65, 0.5, this.ballPos.z - 2.5);
    }

    this.camera.position.lerp(desiredPos, Math.min(1, dt * 4.5));
    this.camera.lookAt(desiredLook);
  }

  private endMatch() {
    this.phase = 'ended';
    soundEngine.playWhistle('long');
    soundEngine.stopCrowd();

    const isPen = this.config.mode === 'penalty';
    const won = isPen ? this.penaltyScore >= 3 : this.homeGoals > this.awayGoals;
    const drawn = !isPen && this.homeGoals === this.awayGoals;
    const cleanSheet = !isPen && this.awayGoals === 0;
    const coinsEarned = isPen
      ? 250 + this.penaltyScore * 160
      : this.config.mode === 'training'
      ? 200 + this.homeGoals * 80
      : (won ? 850 : drawn ? 400 : 220) + this.homeGoals * 120 + (cleanSheet ? 300 : 0);
    const expEarned = isPen
      ? 180 + this.penaltyScore * 60
      : this.config.mode === 'training'
      ? 260
      : (won ? 420 : 200) + this.homeGoals * 75;

    const summary: MatchResultSummary = {
      mode: this.config.mode,
      homeGoals: this.homeGoals,
      awayGoals: this.awayGoals,
      homeTeamName: this.homeTeam.name,
      awayTeamName: this.awayTeam.name,
      penaltyScore: isPen ? this.penaltyScore : undefined,
      cleanSheet,
      won,
      drawn,
      coinsEarned,
      expEarned,
      goalsByScorer: this.goalsByScorer,
      config: this.config,
    };

    this.emitHud();
    this.callbacks.onMatchEnd(summary);
  }

  private emitHud() {
    const active = this.players[this.controlledHomeIdx] || this.players[0];
    this.callbacks.onHudUpdate({
      homeGoals: this.homeGoals,
      awayGoals: this.awayGoals,
      timeRemaining: Math.ceil(this.timeRemaining),
      phase: this.phase,
      commentary: this.commentary,
      shotPower: this.chargingShoot ? Math.round(this.shotCharge * 100) : 0,
      stamina: Math.round(active?.stamina ?? 100),
      activePlayerName: active?.name || 'THARIQ',
      penaltyRound: this.config.mode === 'penalty' ? this.penaltyRound : undefined,
      penaltyTotal: this.config.mode === 'penalty' ? this.penaltyTotal : undefined,
      penaltyScore: this.config.mode === 'penalty' ? this.penaltyScore : undefined,
      penaltyResults: this.config.mode === 'penalty' ? [...this.penaltyResults] : undefined,
      lastScorer: this.lastScorer,
      lastScorerTeam: this.lastScorerTeam,
    });
  }
}
