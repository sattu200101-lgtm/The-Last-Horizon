import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AdaptiveAudioEngine } from './audio';
import {
  ArticulatedActor,
  createArinModel,
  createEnemyModel,
  createHorseModel,
  createNpcModel,
} from './models';
import { CHARACTERS, ITEMS, QUESTS } from './storyData';
import { createProceduralTextures, ProceduralTextureSet } from './textures';
import {
  CharacterDef,
  EnemySpawn,
  GameProgressState,
  GameSettings,
  HudSnapshot,
  RegionId,
} from './types';
import { buildOpenWorld, BuiltWorld } from './worldBuilder';
import { ENEMY_SPAWNS, getRegionAt, getTerrainHeight, REGIONS, WATER_LEVEL, WORLD_POIS } from './worldData';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _skyTmp = new THREE.Color();
const _fogTmp = new THREE.Color();
const _sunTmp = new THREE.Color();

interface LiveEnemy {
  spawn: EnemySpawn;
  actor: ArticulatedActor;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  state: 'patrol' | 'chase' | 'windup' | 'attack' | 'stagger';
  stateTimer: number;
  flashTimer: number;
  homePos: THREE.Vector3;
  phase: number;
  bossIntroShown: boolean;
}

interface LiveNpc {
  def: CharacterDef;
  actor: ArticulatedActor;
  pos: THREE.Vector3;
}

interface Projectile {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  fromPlayer: boolean;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onToast: (msg: string, tone?: 'info' | 'success' | 'warning' | 'lore') => void;
  onInteractNpc: (charId: string) => void;
  onTriggerVoidChoice: () => void;
  onOpenChest: (poiId: string, itemId?: string) => void;
  onReadLore: (poiId: string, title: string, text: string) => void;
  onShrineTouch: (poiId: string, name: string) => void;
  onFishCaught: (poiId: string) => void;
  onPhotoSpot: (poiId: string, name: string) => void;
  onEnemyDefeated: (spawn: EnemySpawn) => void;
  onRegionDiscovered: (regionId: RegionId) => void;
  onPlayerDefeated: () => void;
  onKeyCommand: (cmd: 'inventory' | 'map' | 'journal' | 'pause' | 'photo') => void;
}

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public audio: AdaptiveAudioEngine;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private tex!: ProceduralTextureSet;
  private world!: BuiltWorld;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private playerLight!: THREE.PointLight;

  private arin!: ArticulatedActor;
  private horse!: ArticulatedActor;
  private companionActor: ArticulatedActor | null = null;
  private companionIdLoaded: string | null = null;
  private targetRing!: THREE.Mesh;

  private npcs: LiveNpc[] = [];
  private enemies: LiveEnemy[] = [];
  private projectiles: Projectile[] = [];
  private particles: BurstParticle[] = [];

  private isSoftwareGl = false;
  private frameId = 0;
  private clock = new THREE.Clock();
  private disposed = false;

  public mode: 'title' | 'playing' | 'paused' | 'dialogue' = 'title';
  private settings: GameSettings;
  private progress: GameProgressState;

  // Input state
  private keys: Record<string, boolean> = {};
  private justPressed: Record<string, boolean> = {};
  private pointerLocked = false;
  private draggingCam = false;
  private lastMouseX = 0;
  private lastMouseY = 0;

  // Camera state
  private camYaw = Math.PI; // facing north toward village/horizon
  private camPitch = 0.28;
  private camDist = 8.5;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private dialogueTargetPos: THREE.Vector3 | null = null;

  // Player physics & combat state
  private playerPos = new THREE.Vector3(0, 2.2, 6);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI;
  private grounded = true;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private comboStep = 0;
  private comboResetTimer = 0;
  private attackAnimTimer = 0;
  private attackCooldown = 0;
  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private invulnTimer = 0;
  private parryWindow = 0;
  private hitstopTimer = 0;
  private stepTimer = 0;
  private skillCooldowns: [number, number, number] = [0, 0, 0];
  private lockedEnemy: LiveEnemy | null = null;
  private equippedOutfitLoaded = '';

  private hudSyncTimer = 0;
  private titleOrbitAngle = 0;

  constructor(
    container: HTMLElement,
    initialProgress: GameProgressState,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.progress = initialProgress;
    this.settings = initialSettings;
    this.callbacks = callbacks;
    this.audio = new AdaptiveAudioEngine();
    this.audio.setSettings(initialSettings.muted, initialSettings.musicVolume, initialSettings.sfxVolume);

    this.initRendererAndScene();
    this.spawnActors();
    this.syncProgressToWorld();
    this.bindEvents();
    this.startLoop();
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.settings.graphics !== 'low',
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // allows instant Photo Mode snapshots
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.applyGraphicsSettings();

    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(REGIONS.greenhaven.skyColor);
    this.scene.fog = new THREE.FogExp2(REGIONS.greenhaven.fogColor, REGIONS.greenhaven.fogDensity);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.25, 420);

    // 3-Point Warm/Cool Outdoor Rig
    this.hemiLight = new THREE.HemisphereLight(REGIONS.greenhaven.hemiSky, REGIONS.greenhaven.hemiGround, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(REGIONS.greenhaven.sunColor, REGIONS.greenhaven.sunIntensity);
    this.sunLight.position.set(45, 70, 35);
    this.sunLight.castShadow = !this.isSoftwareGl && this.settings.graphics !== 'low';
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 160;
    const d = 42;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.playerLight = new THREE.PointLight(0x93c5fd, 0.9, 14, 2);
    this.scene.add(this.playerLight);

    this.tex = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.world = buildOpenWorld(this.scene, this.tex);

    // Target lock-on ring
    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.15, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private applyGraphicsSettings(): void {
    if (!this.renderer) return;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else {
      const cap = this.settings.graphics === 'high' ? 2 : this.settings.graphics === 'medium' ? 1.5 : 1;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
      this.renderer.shadowMap.enabled = this.settings.graphics !== 'low';
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (this.sunLight) {
        this.sunLight.castShadow = this.settings.graphics !== 'low';
      }
    }
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
  }

  private spawnActors(): void {
    // Arin
    const outfit = ITEMS[this.progress.equippedOutfitId] || ITEMS.traveler_tunic;
    this.arin = createArinModel(this.tex, outfit.outfitColor, outfit.accentColor);
    this.equippedOutfitLoaded = this.progress.equippedOutfitId;
    this.playerPos.set(...this.progress.playerPosition);
    this.playerPos.y = getTerrainHeight(this.playerPos.x, this.playerPos.z);
    this.arin.group.position.copy(this.playerPos);
    this.scene.add(this.arin.group);

    // Horse (Breeze)
    this.horse = createHorseModel(this.tex);
    this.horse.group.position.set(this.playerPos.x - 3, getTerrainHeight(this.playerPos.x - 3, this.playerPos.z), this.playerPos.z);
    this.scene.add(this.horse.group);

    // All 32 NPCs placed across the 9 regions
    for (const char of CHARACTERS) {
      if (char.id === 'vaelgor_echo') continue; // Vaelgor spawns as boss entity
      const actor = createNpcModel(this.tex, char.appearanceColor, char.cloakColor, char.id === 'pip');
      const [nx, nz] = char.position;
      const ny = getTerrainHeight(nx, nz);
      actor.group.position.set(nx, ny, nz);
      actor.group.lookAt(0, ny, 0);
      this.scene.add(actor.group);
      this.npcs.push({ def: char, actor, pos: new THREE.Vector3(nx, ny, nz) });
    }

    // All Enemies & Bosses
    for (const spawn of ENEMY_SPAWNS) {
      const actor = createEnemyModel(this.tex, spawn);
      const [ex, ez] = spawn.position;
      const ey = getTerrainHeight(ex, ez);
      actor.group.position.set(ex, ey, ez);
      this.scene.add(actor.group);

      const alreadyDefeated = spawn.isBoss && this.progress.defeatedBosses.includes(spawn.id);
      if (alreadyDefeated) {
        actor.group.visible = false;
      }

      this.enemies.push({
        spawn,
        actor,
        hp: spawn.maxHp,
        maxHp: spawn.maxHp,
        alive: !alreadyDefeated,
        respawnTimer: 0,
        state: 'patrol',
        stateTimer: Math.random() * 2,
        flashTimer: 0,
        homePos: new THREE.Vector3(ex, ey, ez),
        phase: 1,
        bossIntroShown: false,
      });
    }
  }

  public updateState(progress: GameProgressState, settings: GameSettings): void {
    this.progress = progress;
    const gfxChanged = this.settings.graphics !== settings.graphics;
    this.settings = settings;
    this.audio.setSettings(settings.muted, settings.musicVolume, settings.sfxVolume);
    if (gfxChanged) this.applyGraphicsSettings();
    this.syncProgressToWorld();
  }

  private syncProgressToWorld(): void {
    // Update Arin's outfit colors if changed
    if (this.progress.equippedOutfitId !== this.equippedOutfitLoaded) {
      this.equippedOutfitLoaded = this.progress.equippedOutfitId;
      const outfit = ITEMS[this.progress.equippedOutfitId] || ITEMS.traveler_tunic;
      this.scene.remove(this.arin.group);
      this.arin = createArinModel(this.tex, outfit.outfitColor, outfit.accentColor);
      this.arin.group.position.copy(this.playerPos);
      this.scene.add(this.arin.group);
    }

    // Update active companion
    if (this.progress.activeCompanionId !== this.companionIdLoaded) {
      this.companionIdLoaded = this.progress.activeCompanionId;
      if (this.companionActor) {
        this.scene.remove(this.companionActor.group);
        this.companionActor = null;
      }
      if (this.companionIdLoaded) {
        const def = CHARACTERS.find((c) => c.id === this.companionIdLoaded);
        if (def) {
          this.companionActor = createNpcModel(this.tex, def.appearanceColor, def.cloakColor, def.id === 'pip');
          this.companionActor.group.position.copy(this.playerPos).add(new THREE.Vector3(2.2, 0, 1.5));
          this.scene.add(this.companionActor.group);
        }
      }
    }

    // Open chest lids visually
    this.world.chestLids.forEach((lid, id) => {
      if (this.progress.openedChests.includes(id)) {
        lid.rotation.x = -Math.PI * 0.55;
      }
    });
  }

  public setMode(mode: 'title' | 'playing' | 'paused' | 'dialogue', dialogueCharId?: string): void {
    this.mode = mode;
    if (mode !== 'playing' && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    if (mode === 'title') {
      this.audio.setMood('title');
    } else if (mode === 'playing') {
      this.audio.unlock();
      this.dialogueTargetPos = null;
    } else if (mode === 'dialogue' && dialogueCharId) {
      const npc = this.npcs.find((n) => n.def.id === dialogueCharId);
      this.dialogueTargetPos = npc ? npc.pos.clone() : null;
    }
  }

  public teleportTo(x: number, z: number): void {
    const y = getTerrainHeight(x, z);
    this.playerPos.set(x, y + 0.2, z);
    this.playerVel.set(0, 0, 0);
    this.arin.group.position.copy(this.playerPos);
    if (!this.progress.isMounted) {
      this.horse.group.position.set(x - 3, getTerrainHeight(x - 3, z), z);
    }
    this.spawnBurst(this.playerPos, 0x60a5fa, 22);
    this.audio.playMagicCast();
  }

  public capturePhotoDataUrl(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/jpeg', 0.86);
  }

  public triggerSkill(index: 0 | 1 | 2): void {
    if (this.mode !== 'playing') return;
    if (this.skillCooldowns[index] > 0) return;

    const costs = [20, 25, 40];
    if (this.progress.echoEnergy < costs[index]) {
      this.callbacks.onToast('Not enough Echo Energy!', 'warning');
      return;
    }
    this.progress.echoEnergy = Math.max(0, this.progress.echoEnergy - costs[index]);
    this.audio.playMagicCast();

    const arcanaBonus = 1 + this.progress.upgrades.arcana * 0.14;
    if (index === 0) {
      // 1: Solar Cleave (AoE fire wave)
      this.skillCooldowns[0] = 4.5;
      this.attackAnimTimer = 0.35;
      this.spawnBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xf59e0b, 30);
      this.damageNearbyEnemies(7.5, Math.round(48 * arcanaBonus), true);
      this.triggerShake(0.22, 0.25);
    } else if (index === 1) {
      // 2: Gale Surge (Wind dash + Heal)
      this.skillCooldowns[1] = 6.5;
      const heal = Math.round(this.progress.maxHp * 0.35);
      this.progress.hp = Math.min(this.progress.maxHp, this.progress.hp + heal);
      const fwd = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
      this.playerVel.addScaledVector(fwd, 16);
      this.invulnTimer = 0.6;
      this.spawnBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.0, 0)), 0x34d399, 26);
      this.callbacks.onToast(`Gale Surge restored +${heal} HP`, 'success');
    } else {
      // 3: Starfall Nova (High damage crystal burst)
      this.skillCooldowns[2] = 9.0;
      this.spawnBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.8, 0)), 0x60a5fa, 42);
      this.damageNearbyEnemies(11.5, Math.round(85 * arcanaBonus), true);
      this.triggerShake(0.35, 0.4);
      this.hitstopTimer = 0.055;
    }
  }

  public toggleMount(): void {
    if (this.mode !== 'playing') return;
    if (this.playerPos.y < WATER_LEVEL - 0.35) {
      this.callbacks.onToast('Cannot summon Breeze while swimming!', 'warning');
      return;
    }
    this.progress.isMounted = !this.progress.isMounted;
    if (this.progress.isMounted) {
      this.horse.group.position.copy(this.playerPos);
      this.horse.group.rotation.y = this.playerYaw;
      this.audio.playChime(false);
      this.spawnBurst(this.playerPos, 0xfef08a, 14);
    } else {
      this.horse.group.position.set(
        this.playerPos.x - 2.2,
        getTerrainHeight(this.playerPos.x - 2.2, this.playerPos.z),
        this.playerPos.z
      );
    }
  }

  public triggerInteract(): void {
    if (this.mode !== 'playing') return;
    const prompt = this.findNearbyPrompt();
    if (!prompt) return;

    if (prompt.actionType === 'npc') {
      this.callbacks.onInteractNpc(prompt.targetId);
    } else if (prompt.actionType === 'shrine') {
      this.progress.hp = this.progress.maxHp;
      this.progress.stamina = this.progress.maxStamina;
      this.progress.echoEnergy = this.progress.maxEchoEnergy;
      this.audio.playChime(true);
      this.spawnBurst(this.playerPos, 0x60a5fa, 28);
      this.callbacks.onShrineTouch(prompt.targetId, prompt.label);
    } else if (prompt.actionType === 'chest') {
      const poi = WORLD_POIS.find((p) => p.id === prompt.targetId);
      this.audio.playChime(true);
      this.spawnBurst(this.playerPos, 0xfacc15, 28);
      this.callbacks.onOpenChest(prompt.targetId, poi?.rewardItemId);
    } else if (prompt.actionType === 'lore') {
      const poi = WORLD_POIS.find((p) => p.id === prompt.targetId);
      this.audio.playChime(false);
      this.callbacks.onReadLore(prompt.targetId, poi?.name || 'Ancient Lore', poi?.loreText || '');
    } else if (prompt.actionType === 'fishing') {
      this.audio.playFootstep(true);
      this.audio.playChime(false);
      this.spawnBurst(this.playerPos, 0x38bdf8, 20);
      this.callbacks.onFishCaught(prompt.targetId);
    } else if (prompt.actionType === 'photo') {
      this.callbacks.onPhotoSpot(prompt.targetId, prompt.label);
    } else if (prompt.actionType === 'void_throne') {
      this.callbacks.onTriggerVoidChoice();
    }
  }

  private bindEvents(): void {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!this.keys[e.code]) this.justPressed[e.code] = true;
      this.keys[e.code] = true;

      if (e.code === 'Escape') {
        this.callbacks.onKeyCommand('pause');
      } else if (e.code === 'Tab' && this.mode === 'playing') {
        e.preventDefault();
        this.callbacks.onKeyCommand('inventory');
      } else if (e.code === 'KeyM' && this.mode === 'playing') {
        this.callbacks.onKeyCommand('map');
      } else if (e.code === 'KeyL' && this.mode === 'playing') {
        this.callbacks.onKeyCommand('journal');
      } else if (e.code === 'KeyP' && this.mode === 'playing') {
        this.callbacks.onKeyCommand('photo');
      } else if (e.code === 'KeyE' && this.mode === 'playing') {
        this.triggerInteract();
      } else if (e.code === 'KeyH' && this.mode === 'playing') {
        this.toggleMount();
      } else if (e.code === 'KeyF' && this.mode === 'playing') {
        this.toggleLockOn();
      } else if (e.code === 'Digit1') {
        this.triggerSkill(0);
      } else if (e.code === 'Digit2') {
        this.triggerSkill(1);
      } else if (e.code === 'Digit3') {
        this.triggerSkill(2);
      } else if ((e.code === 'KeyJ' || e.code === 'Enter') && this.mode === 'playing') {
        this.performPrimaryAttack();
      } else if (e.code === 'KeyK' && this.mode === 'playing') {
        this.performRangedAbility();
      } else if ((e.code === 'KeyC' || e.code === 'KeyQ') && this.mode === 'playing') {
        this.performDodge();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      this.keys[e.code] = false;
    };

    const onBlur = () => {
      this.keys = {};
      this.draggingCam = false;
    };

    const canvas = this.renderer.domElement;
    const onMouseDown = (e: MouseEvent) => {
      if (this.mode !== 'playing') return;
      this.audio.unlock();
      if (e.button === 0) {
        if (!this.pointerLocked && canvas.requestPointerLock) {
          try {
            canvas.requestPointerLock();
          } catch {
            // iframe fallback uses drag-to-look
          }
        }
        this.draggingCam = true;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.performPrimaryAttack();
      } else if (e.button === 2) {
        this.performRangedAbility();
      }
    };

    const onMouseUp = () => {
      this.draggingCam = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (this.mode !== 'playing') return;
      const sens = 0.0028 * this.settings.mouseSensitivity;
      if (document.pointerLockElement === canvas) {
        this.camYaw -= e.movementX * sens;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * sens, -0.25, 1.15);
      } else if (this.draggingCam) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.camYaw -= dx * sens * 1.4;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * sens * 1.4, -0.25, 1.15);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (this.mode !== 'playing') return;
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.006, 4.5, 16);
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onPointerLockChange = () => {
      this.pointerLocked = document.pointerLockElement === canvas;
    };

    const onResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('wheel', onWheel, { passive: true });
    canvas.addEventListener('contextmenu', onContextMenu);

    this.cleanupListeners = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContextMenu);
    };
  }

  private cleanupListeners: () => void = () => {};

  private toggleLockOn(): void {
    if (this.lockedEnemy && this.lockedEnemy.alive) {
      this.lockedEnemy = null;
      return;
    }
    let best: LiveEnemy | null = null;
    let bestDist = 26;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = e.actor.group.position.distanceTo(this.playerPos);
      if (d < bestDist) {
        bestDist = d;
        best = e;
      }
    }
    this.lockedEnemy = best;
  }

  private getAttackPower(): number {
    const weapon = ITEMS[this.progress.equippedWeaponId] || ITEMS.oak_blade;
    const base = 18 + this.progress.level * 4 + (weapon.attackBonus || 0) + this.progress.upgrades.bladeMastery * 6;
    return this.settings.difficulty === 'story' ? Math.round(base * 1.4) : base;
  }

  public performPrimaryAttack(): void {
    if (this.attackCooldown > 0 || this.dodgeTimer > 0) return;

    const weapon = ITEMS[this.progress.equippedWeaponId] || ITEMS.oak_blade;
    if (weapon.weaponStyle === 'bow' || weapon.weaponStyle === 'staff') {
      this.performRangedAbility();
      return;
    }

    this.attackCooldown = 0.28;
    this.attackAnimTimer = 0.26;
    this.comboResetTimer = 1.1;
    this.audio.playSwordSwing(this.comboStep);

    // Optional soft auto-target toward nearest enemy within 5.5m
    let target = this.lockedEnemy && this.lockedEnemy.alive ? this.lockedEnemy : null;
    if (!target && this.settings.autoTarget) {
      let bestD = 6.2;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const d = e.actor.group.position.distanceTo(this.playerPos);
        if (d < bestD) {
          bestD = d;
          target = e;
        }
      }
    }
    if (target) {
      const dx = target.actor.group.position.x - this.playerPos.x;
      const dz = target.actor.group.position.z - this.playerPos.z;
      this.playerYaw = Math.atan2(dx, dz);
    }

    const isFinisher = this.comboStep === 2;
    const dmg = Math.round(this.getAttackPower() * (isFinisher ? 1.55 : 1 + this.comboStep * 0.15));
    const fwd = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    this.playerPos.addScaledVector(fwd, 0.35);

    const hitCount = this.damageNearbyEnemies(isFinisher ? 4.4 : 3.7, dmg, isFinisher);
    if (hitCount > 0) {
      this.progress.echoEnergy = Math.min(this.progress.maxEchoEnergy, this.progress.echoEnergy + 7);
      if (isFinisher) {
        this.hitstopTimer = 0.045;
        this.triggerShake(0.18, 0.22);
      }
    }
    this.comboStep = (this.comboStep + 1) % 3;
  }

  public performRangedAbility(): void {
    if (this.attackCooldown > 0) return;
    this.attackCooldown = 0.36;
    this.attackAnimTimer = 0.22;
    this.audio.playBowShot();

    let dir = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    let target = this.lockedEnemy && this.lockedEnemy.alive ? this.lockedEnemy : null;
    if (!target && this.settings.autoTarget) {
      let bestD = 26;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        const d = e.actor.group.position.distanceTo(this.playerPos);
        if (d < bestD) {
          bestD = d;
          target = e;
        }
      }
    }
    const origin = this.playerPos.clone().add(new THREE.Vector3(0, 1.4, 0));
    if (target) {
      dir.copy(target.actor.group.position).add(new THREE.Vector3(0, 1.2, 0)).sub(origin).normalize();
      this.playerYaw = Math.atan2(dir.x, dir.z);
    }

    const weapon = ITEMS[this.progress.equippedWeaponId] || ITEMS.oak_blade;
    const color = weapon.weaponStyle === 'staff' ? 0x38bdf8 : 0xfacc15;
    const bolt = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshBasicMaterial({ color })
    );
    bolt.position.copy(origin);
    this.scene.add(bolt);

    const dmg = Math.round(this.getAttackPower() * 0.9 + this.progress.upgrades.arcana * 5);
    this.projectiles.push({ mesh: bolt, vel: dir.multiplyScalar(32), life: 1.5, damage: dmg, fromPlayer: true });
  }

  private performDodge(): void {
    if (this.dodgeCooldown > 0 || this.progress.stamina < 16) return;
    this.progress.stamina -= 16;
    this.dodgeTimer = 0.28;
    this.dodgeCooldown = 0.65;
    this.invulnTimer = 0.38;
    const fwd = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw));
    this.playerVel.copy(fwd.multiplyScalar(17));
    this.spawnBurst(this.playerPos, 0xcbd5e1, 10);
    this.audio.playSwordSwing(1);
  }

  private damageNearbyEnemies(radius: number, damage: number, knockback: boolean): number {
    let hits = 0;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = e.actor.group.position.distanceTo(this.playerPos);
      if (d <= radius) {
        this.applyDamageToEnemy(e, damage, knockback);
        hits++;
      }
    }
    return hits;
  }

  private applyDamageToEnemy(e: LiveEnemy, damage: number, knockback: boolean): void {
    const isCrit = Math.random() < (this.progress.activeCompanionId === 'vespera' ? 0.35 : 0.15);
    const finalDmg = isCrit ? Math.round(damage * 1.45) : damage;
    e.hp = Math.max(0, e.hp - finalDmg);
    e.flashTimer = 0.14;
    this.audio.playHitImpact(isCrit || knockback);
    this.spawnBurst(e.actor.group.position.clone().add(new THREE.Vector3(0, 1.3, 0)), isCrit ? 0xfacc15 : 0xf43f5e, 14);

    if (knockback && !e.spawn.isBoss) {
      _v1.copy(e.actor.group.position).sub(this.playerPos).setY(0).normalize();
      e.actor.group.position.addScaledVector(_v1, 1.1);
    }

    if (e.hp <= 0) {
      e.alive = false;
      e.actor.group.visible = false;
      e.respawnTimer = e.spawn.isBoss ? 99999 : 35;
      if (this.lockedEnemy === e) this.lockedEnemy = null;
      this.spawnBurst(e.actor.group.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 0x60a5fa, 34);
      this.audio.playChime(e.spawn.isBoss);
      this.callbacks.onEnemyDefeated(e.spawn);
    }
  }

  private triggerShake(intensity: number, duration: number): void {
    if (this.settings.reducedShake) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  private spawnBurst(pos: THREE.Vector3, colorHex: number, count: number): void {
    const geo = new THREE.SphereGeometry(0.14, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      this.scene.add(m);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 9,
        2 + Math.random() * 6,
        (Math.random() - 0.5) * 9
      );
      this.particles.push({ mesh: m, vel, life: 0.55 + Math.random() * 0.35, maxLife: 0.9 });
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.05);

      this.updateSimulation(dt);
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

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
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

  private updateSimulation(dt: number): void {
    const elapsed = this.clock.elapsedTime;

    // Animate environmental accents (Sky Omen, Shrines, Clouds, Water, Particles)
    this.world.skyOmen.rotation.z = elapsed * 0.14;
    this.world.floatingClouds.rotation.y = elapsed * 0.008;
    this.tex.waterRipple.offset.x = (elapsed * 0.02) % 1;
    this.tex.waterRipple.offset.y = (elapsed * 0.015) % 1;
    for (const sc of this.world.shrineCrystals) {
      sc.mesh.rotation.y = elapsed * 1.3;
      sc.mesh.position.y = sc.baseY + Math.sin(elapsed * 2.2) * 0.2;
    }

    // Update burst particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= 12 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.scale.setScalar(Math.max(0.01, p.life / p.maxLife));
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    if (this.mode === 'title') {
      this.titleOrbitAngle += dt * 0.12;
      const cx = Math.sin(this.titleOrbitAngle) * 34;
      const cz = Math.cos(this.titleOrbitAngle) * 34 - 10;
      this.camera.position.set(cx, 16 + Math.sin(elapsed * 0.4) * 2, cz);
      this.camera.lookAt(0, 6, -45);
      this.updateAtmosphere(REGIONS.greenhaven, dt);
      this.justPressed = {};
      return;
    }

    if (this.mode === 'paused') {
      this.justPressed = {};
      return;
    }

    if (this.mode === 'dialogue') {
      if (this.dialogueTargetPos) {
        _v1.copy(this.dialogueTargetPos).add(this.playerPos).multiplyScalar(0.5);
        _v1.y += 1.5;
        _camDesired.copy(_v1).add(new THREE.Vector3(Math.sin(this.camYaw) * 4.8, 1.2, Math.cos(this.camYaw) * 4.8));
        this.camera.position.lerp(_camDesired, 1 - Math.exp(-5 * dt));
        this.camera.lookAt(_v1);
      }
      this.justPressed = {};
      return;
    }

    // Hitstop freeze frame for juicy heavy impacts
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.justPressed = {};
      return;
    }

    this.progress.playTimeSeconds += dt;

    // Cooldowns & Regens
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    this.dodgeTimer = Math.max(0, this.dodgeTimer - dt);
    this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.parryWindow = Math.max(0, this.parryWindow - dt);
    this.comboResetTimer = Math.max(0, this.comboResetTimer - dt);
    if (this.comboResetTimer <= 0) this.comboStep = 0;

    for (let i = 0; i < 3; i++) {
      this.skillCooldowns[i] = Math.max(0, this.skillCooldowns[i] - dt);
    }

    // Echo & Stamina regen
    const echoRegen = this.progress.activeCompanionId === 'pip' ? 6.5 : 3.5;
    this.progress.echoEnergy = Math.min(this.progress.maxEchoEnergy, this.progress.echoEnergy + echoRegen * dt);

    // Block / Parry input (V or Left Ctrl)
    const isBlocking = Boolean(this.keys['KeyV'] || this.keys['ControlLeft']);
    if (this.justPressed['KeyV']) {
      this.parryWindow = 0.32;
    }

    this.updatePlayerMovement(dt, elapsed);
    this.updateCompanion(dt, elapsed);
    this.updateEnemies(dt, elapsed, isBlocking);
    this.updateProjectiles(dt, isBlocking);
    this.updateCamera(dt);

    // Region & Atmosphere transition
    const region = getRegionAt(this.playerPos.x, this.playerPos.z);
    if (region.id !== this.progress.currentRegion) {
      this.progress.currentRegion = region.id;
      if (!this.progress.discoveredRegions.includes(region.id)) {
        this.callbacks.onRegionDiscovered(region.id);
      }
    }
    this.updateAtmosphere(region, dt);

    // Sun shadow follows player locally for razor-sharp shadows everywhere in the 520x520 world
    this.sunLight.position.set(this.playerPos.x + 32, this.playerPos.y + 48, this.playerPos.z + 28);
    this.sunLight.target.position.copy(this.playerPos);
    this.playerLight.position.set(this.playerPos.x, this.playerPos.y + 2.2, this.playerPos.z);

    // Target ring
    if (this.lockedEnemy && this.lockedEnemy.alive) {
      this.targetRing.visible = true;
      this.targetRing.position.copy(this.lockedEnemy.actor.group.position);
      this.targetRing.position.y += 0.12;
      this.targetRing.rotation.z = elapsed * 2;
    } else {
      this.targetRing.visible = false;
    }

    // HUD sync (~15Hz)
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.065) {
      this.hudSyncTimer = 0;
      this.emitHudSnapshot(region, isBlocking);
    }

    this.justPressed = {};
  }

  private updatePlayerMovement(dt: number, elapsed: number): void {
    // Poll Gamepad if connected
    let gpMoveX = 0;
    let gpMoveY = 0;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads[0];
    if (gp) {
      if (Math.abs(gp.axes[0]) > 0.18) gpMoveX = gp.axes[0];
      if (Math.abs(gp.axes[1]) > 0.18) gpMoveY = gp.axes[1];
      if (Math.abs(gp.axes[2]) > 0.18) this.camYaw -= gp.axes[2] * 2.4 * dt;
      if (Math.abs(gp.axes[3]) > 0.18) {
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + gp.axes[3] * 1.8 * dt, -0.25, 1.15);
      }
      if (gp.buttons[0]?.pressed) this.jumpBuffer = 0.14;
      if (gp.buttons[2]?.pressed) this.performPrimaryAttack();
      if (gp.buttons[3]?.pressed) this.performRangedAbility();
      if (gp.buttons[1]?.pressed) this.performDodge();
      if (gp.buttons[4]?.pressed) this.triggerInteract();
    }

    let inX = gpMoveX;
    let inZ = gpMoveY;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) inZ -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) inZ += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) inX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) inX += 1;

    const inputLen = Math.hypot(inX, inZ);
    if (inputLen > 1) {
      inX /= inputLen;
      inZ /= inputLen;
    }

    const isSprinting = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']) && inputLen > 0.1 && this.progress.stamina > 2;
    if (isSprinting) {
      this.progress.stamina = Math.max(0, this.progress.stamina - 14 * dt);
    } else {
      this.progress.stamina = Math.min(this.progress.maxStamina, this.progress.stamina + 18 * dt);
    }

    const groundY = getTerrainHeight(this.playerPos.x, this.playerPos.z);
    const inWater = groundY < WATER_LEVEL - 0.55;
    if (inWater && this.progress.isMounted) {
      this.progress.isMounted = false;
    }

    const agilityMult = 1 + this.progress.upgrades.agility * 0.06;
    const baseSpeed = this.progress.isMounted ? 14.5 : inWater ? 6.2 : isSprinting ? 11.4 : 7.8;
    const moveSpeed = baseSpeed * agilityMult;

    if (this.dodgeTimer <= 0) {
      if (inputLen > 0.05) {
        // Camera-relative movement direction
        const sinY = Math.sin(this.camYaw);
        const cosY = Math.cos(this.camYaw);
        const worldX = inX * cosY + inZ * sinY;
        const worldZ = -inX * sinY + inZ * cosY;

        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, worldX * moveSpeed, 12, dt);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, worldZ * moveSpeed, 12, dt);

        const targetYaw = Math.atan2(worldX, worldZ);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * Math.min(1, dt * 12);
      } else {
        this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, 0, 14, dt);
        this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, 0, 14, dt);
      }
    }

    // Coyote time & jump buffer
    if (this.justPressed['Space']) this.jumpBuffer = 0.14;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.grounded) this.coyoteTimer = 0.14;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.jumpBuffer > 0 && (this.coyoteTimer > 0 || inWater)) {
      this.playerVel.y = this.progress.isMounted ? 10.2 : 9.2;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
    }

    // Gravity
    this.playerVel.y -= (inWater ? 8.5 : 23) * dt;
    this.playerPos.addScaledVector(this.playerVel, dt);

    // Clamp to outer natural mountain rim
    const rFromCenter = Math.hypot(this.playerPos.x, this.playerPos.z + 30);
    if (rFromCenter > 210) {
      const s = 210 / rFromCenter;
      this.playerPos.x *= s;
      this.playerPos.z = (this.playerPos.z + 30) * s - 30;
    }

    const newGround = getTerrainHeight(this.playerPos.x, this.playerPos.z);
    const floorLevel = inWater ? Math.max(newGround, WATER_LEVEL - 0.8) : newGround;

    if (this.playerPos.y <= floorLevel) {
      this.playerPos.y = floorLevel;
      this.playerVel.y = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    this.progress.playerPosition = [this.playerPos.x, this.playerPos.y, this.playerPos.z];

    // Animate Arin & Horse
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.progress.isMounted) {
      this.horse.group.visible = true;
      this.horse.group.position.copy(this.playerPos);
      this.horse.group.rotation.y = this.playerYaw;
      this.arin.group.position.set(this.playerPos.x, this.playerPos.y + 0.72, this.playerPos.z);
      this.arin.group.rotation.y = this.playerYaw;

      const gallop = horizSpeed > 1 ? Math.sin(elapsed * 14) * 0.65 : 0;
      if (this.horse.leftLeg) this.horse.leftLeg.rotation.x = gallop;
      if (this.horse.rightLeg) this.horse.rightLeg.rotation.x = -gallop;
      if (this.horse.leftArm) this.horse.leftArm.rotation.x = -gallop;
      if (this.horse.rightArm) this.horse.rightArm.rotation.x = gallop;
    } else {
      this.arin.group.position.copy(this.playerPos);
      this.arin.group.rotation.y = this.playerYaw;
      const stride = horizSpeed > 0.6 && this.grounded ? Math.sin(elapsed * (isSprinting ? 14 : 10)) * 0.6 : 0;
      if (this.arin.leftLeg) this.arin.leftLeg.rotation.x = stride;
      if (this.arin.rightLeg) this.arin.rightLeg.rotation.x = -stride;
      if (this.arin.leftArm) this.arin.leftArm.rotation.x = -stride * 0.7;
    }

    // Sword swing animation & cape flutter
    if (this.arin.rightArm) {
      if (this.attackAnimTimer > 0) {
        const t = 1 - this.attackAnimTimer / 0.26;
        this.arin.rightArm.rotation.x = -1.6 + t * 2.5;
        this.arin.rightArm.rotation.y = this.comboStep === 1 ? -0.9 + t * 1.8 : 0.4;
      } else {
        const stride = horizSpeed > 0.6 && this.grounded ? Math.sin(elapsed * 10) * 0.45 : 0;
        this.arin.rightArm.rotation.x = stride;
        this.arin.rightArm.rotation.y = 0;
      }
    }
    if (this.arin.cape) {
      this.arin.cape.rotation.x = 0.1 + Math.min(0.75, horizSpeed * 0.05) + Math.sin(elapsed * 5) * 0.06;
    }

    if (horizSpeed > 1.2 && this.grounded) {
      this.stepTimer += dt;
      const interval = this.progress.isMounted ? 0.24 : isSprinting ? 0.28 : 0.38;
      if (this.stepTimer >= interval) {
        this.stepTimer = 0;
        this.audio.playFootstep(inWater);
      }
    }
  }

  private updateCompanion(dt: number, elapsed: number): void {
    if (!this.companionActor) return;
    const compPos = this.companionActor.group.position;

    // Look for nearby aggroed enemy to assist
    let targetEnemy: LiveEnemy | null = null;
    let minD = 12;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = e.actor.group.position.distanceTo(this.playerPos);
      if (d < minD) {
        minD = d;
        targetEnemy = e;
      }
    }

    if (targetEnemy) {
      _v1.copy(targetEnemy.actor.group.position).sub(compPos);
      const dist = _v1.length();
      if (dist > 2.4) {
        _v1.normalize();
        compPos.addScaledVector(_v1, 7.5 * dt);
      } else if (Math.sin(elapsed * 3.5) > 0.96 && this.attackCooldown <= 0) {
        this.applyDamageToEnemy(targetEnemy, 6 + this.progress.level * 2, false);
      }
      this.companionActor.group.lookAt(targetEnemy.actor.group.position.x, compPos.y, targetEnemy.actor.group.position.z);
    } else {
      // Follow beside Arin
      _v2.set(Math.cos(this.playerYaw) * 2.1, 0, -Math.sin(this.playerYaw) * 2.1).add(this.playerPos);
      _v1.copy(_v2).sub(compPos);
      _v1.y = 0;
      if (_v1.length() > 1.2) {
        _v1.normalize();
        compPos.addScaledVector(_v1, 8.2 * dt);
        this.companionActor.group.lookAt(_v2.x, compPos.y, _v2.z);
      }
    }
    compPos.y = getTerrainHeight(compPos.x, compPos.z) + (this.companionIdLoaded === 'pip' ? Math.sin(elapsed * 3) * 0.22 : 0);

    // Passive Seraphina healing aura
    if (this.companionIdLoaded === 'seraphina' && this.progress.hp < this.progress.maxHp) {
      this.progress.hp = Math.min(this.progress.maxHp, this.progress.hp + 2.2 * dt);
    }
  }

  private updateEnemies(dt: number, elapsed: number, isBlocking: boolean): void {
    const diffMult = this.settings.difficulty === 'story' ? 0.45 : this.settings.difficulty === 'heroic' ? 1.35 : 1.0;

    for (const e of this.enemies) {
      if (!e.alive) {
        if (!e.spawn.isBoss) {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0) {
            e.alive = true;
            e.hp = e.maxHp;
            e.actor.group.position.copy(e.homePos);
            e.actor.group.visible = true;
          }
        }
        continue;
      }

      // Hit flash recovery
      if (e.flashTimer > 0) {
        e.flashTimer -= dt;
        for (const m of e.actor.hitFlashMeshes) {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat.emissive) mat.emissiveIntensity = e.flashTimer > 0 ? 2.2 : 0.25;
        }
      }

      const pos = e.actor.group.position;
      const distToPlayer = pos.distanceTo(this.playerPos);
      const aggroRange = e.spawn.isBoss ? 24 : 16;

      // Animate wings / hovering cores
      if (e.actor.wings) {
        const flap = Math.sin(elapsed * 7) * 0.45;
        e.actor.wings[0].rotation.z = flap;
        e.actor.wings[1].rotation.z = -flap;
      }
      if (e.actor.core) {
        e.actor.core.rotation.y += dt * 1.2;
      }

      // Boss phase 2 transition
      if (e.spawn.isBoss && e.phase === 1 && e.hp < e.maxHp * 0.5) {
        e.phase = 2;
        this.audio.playBossRoar();
        this.spawnBurst(pos.clone().add(new THREE.Vector3(0, 2, 0)), 0xf43f5e, 30);
        this.callbacks.onToast(`${e.spawn.name} enters Phase II!`, 'warning');
      }

      if (e.spawn.isBoss && distToPlayer < 25 && !e.bossIntroShown) {
        e.bossIntroShown = true;
        this.audio.playBossRoar();
        if (e.spawn.loreIntro) this.callbacks.onToast(e.spawn.loreIntro, 'lore');
      }

      if (e.state === 'stagger') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.state = 'chase';
        continue;
      }

      if (e.state === 'windup') {
        e.stateTimer -= dt;
        // Visible windup telegraph: arm raised!
        if (e.actor.rightArm) e.actor.rightArm.rotation.x = -2.1;
        e.actor.group.lookAt(this.playerPos.x, pos.y, this.playerPos.z);

        if (e.stateTimer <= 0) {
          e.state = 'attack';
          e.stateTimer = 0.45;
          if (e.actor.rightArm) e.actor.rightArm.rotation.x = 0.6;

          const strikeReach = e.spawn.isBoss ? 4.8 : 3.2;
          if (distToPlayer <= strikeReach && this.invulnTimer <= 0) {
            if (this.parryWindow > 0) {
              // Timed Parry!
              this.audio.playParryClang();
              this.hitstopTimer = 0.06;
              this.spawnBurst(this.playerPos.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xfacc15, 24);
              e.state = 'stagger';
              e.stateTimer = 2.0;
              this.applyDamageToEnemy(e, Math.round(this.getAttackPower() * 1.8), true);
              this.callbacks.onToast('Perfect Parry Counter!', 'success');
            } else {
              const outfit = ITEMS[this.progress.equippedOutfitId] || ITEMS.traveler_tunic;
              const defBonus = (outfit.defenseBonus || 0) + (this.progress.activeCompanionId === 'kaelen' ? 10 : 0);
              const rawDmg = e.spawn.attack * diffMult * (e.phase === 2 ? 1.25 : 1);
              const mitigated = Math.max(2, Math.round((rawDmg - defBonus * 0.35) * (isBlocking ? 0.3 : 1)));
              this.progress.hp = Math.max(0, this.progress.hp - mitigated);
              this.triggerShake(0.24, 0.22);
              this.audio.playHitImpact(false);
              if (this.progress.hp <= 0) {
                this.callbacks.onPlayerDefeated();
              }
            }
          }
          // Boss Phase 2 ranged shockwave bolt
          if (e.spawn.isBoss && e.phase === 2) {
            this.fireEnemyBolt(e);
          }
        }
        continue;
      }

      if (e.state === 'attack') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          if (e.actor.rightArm) e.actor.rightArm.rotation.x = 0;
          e.state = 'chase';
        }
        continue;
      }

      if (distToPlayer < aggroRange) {
        e.state = 'chase';
        e.actor.group.lookAt(this.playerPos.x, pos.y, this.playerPos.z);
        const attackDist = e.spawn.isBoss ? 3.8 : 2.5;
        if (distToPlayer <= attackDist) {
          e.state = 'windup';
          e.stateTimer = e.spawn.isBoss ? 0.65 : 0.55;
        } else {
          _v1.copy(this.playerPos).sub(pos).setY(0).normalize();
          const spd = e.spawn.speed * (e.phase === 2 ? 1.2 : 1);
          pos.addScaledVector(_v1, spd * dt);
          if (e.actor.leftLeg && e.actor.rightLeg) {
            const w = Math.sin(elapsed * 9) * 0.5;
            e.actor.leftLeg.rotation.x = w;
            e.actor.rightLeg.rotation.x = -w;
          }
        }
      } else {
        // Gentle idle patrol around homePos
        e.state = 'patrol';
        const px = e.homePos.x + Math.sin(elapsed * 0.4 + e.homePos.z) * 3.5;
        const pz = e.homePos.z + Math.cos(elapsed * 0.4 + e.homePos.x) * 3.5;
        pos.x = THREE.MathUtils.damp(pos.x, px, 2, dt);
        pos.z = THREE.MathUtils.damp(pos.z, pz, 2, dt);
      }

      pos.y = getTerrainHeight(pos.x, pos.z);
    }
  }

  private fireEnemyBolt(e: LiveEnemy): void {
    const origin = e.actor.group.position.clone().add(new THREE.Vector3(0, 2.0, 0));
    const dir = this.playerPos.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(origin).normalize();
    const bolt = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    bolt.position.copy(origin);
    this.scene.add(bolt);
    this.projectiles.push({
      mesh: bolt,
      vel: dir.multiplyScalar(17),
      life: 2.2,
      damage: Math.round(e.spawn.attack * 0.75),
      fromPlayer: false,
    });
  }

  private updateProjectiles(dt: number, isBlocking: boolean): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);

      let hit = false;
      if (p.fromPlayer) {
        for (const e of this.enemies) {
          if (!e.alive) continue;
          const hitRad = e.spawn.isBoss ? 2.4 : 1.5;
          if (p.mesh.position.distanceTo(e.actor.group.position.clone().add(new THREE.Vector3(0, 1.2, 0))) < hitRad) {
            this.applyDamageToEnemy(e, p.damage, false);
            hit = true;
            break;
          }
        }
      } else {
        if (p.mesh.position.distanceTo(this.playerPos.clone().add(new THREE.Vector3(0, 1.1, 0))) < 1.2 && this.invulnTimer <= 0) {
          const dmg = isBlocking ? Math.round(p.damage * 0.25) : p.damage;
          this.progress.hp = Math.max(0, this.progress.hp - dmg);
          this.triggerShake(0.2, 0.2);
          if (this.progress.hp <= 0) this.callbacks.onPlayerDefeated();
          hit = true;
        }
      }

      if (hit || p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateCamera(dt: number): void {
    _lookTarget.set(this.playerPos.x, this.playerPos.y + (this.progress.isMounted ? 2.2 : 1.65), this.playerPos.z);

    if (this.lockedEnemy && this.lockedEnemy.alive) {
      const dx = this.lockedEnemy.actor.group.position.x - this.playerPos.x;
      const dz = this.lockedEnemy.actor.group.position.z - this.playerPos.z;
      const targetCamYaw = Math.atan2(dx, dz) + Math.PI;
      let diff = targetCamYaw - this.camYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.camYaw += diff * Math.min(1, dt * 6);
    }

    const horizDist = Math.cos(this.camPitch) * this.camDist;
    const vertDist = Math.sin(this.camPitch) * this.camDist;
    _camDesired.set(
      _lookTarget.x + Math.sin(this.camYaw) * horizDist,
      _lookTarget.y + vertDist,
      _lookTarget.z + Math.cos(this.camYaw) * horizDist
    );

    // Prevent camera clipping under terrain
    const camGround = getTerrainHeight(_camDesired.x, _camDesired.z) + 0.65;
    if (_camDesired.y < camGround) _camDesired.y = camGround;

    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      _camDesired.x += (Math.random() - 0.5) * this.shakeIntensity;
      _camDesired.y += (Math.random() - 0.5) * this.shakeIntensity;
    }

    this.camera.position.lerp(_camDesired, 1 - Math.exp(-14 * dt));
    this.camera.lookAt(_lookTarget);
  }

  private updateAtmosphere(region: (typeof REGIONS)['greenhaven'], dt: number): void {
    const rate = 1 - Math.exp(-2.2 * dt);
    _skyTmp.setHex(region.skyColor);
    _fogTmp.setHex(region.fogColor);
    _sunTmp.setHex(region.sunColor);

    (this.scene.background as THREE.Color).lerp(_skyTmp, rate);
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.lerp(_fogTmp, rate);
    fog.density = THREE.MathUtils.lerp(fog.density, region.fogDensity, rate);
    this.sunLight.color.lerp(_sunTmp, rate);
    this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, region.sunIntensity, rate);
    this.hemiLight.color.lerp(new THREE.Color(region.hemiSky), rate);
    this.hemiLight.groundColor.lerp(new THREE.Color(region.hemiGround), rate);

    const anyBossNear = this.enemies.some(
      (e) => e.alive && e.spawn.isBoss && e.actor.group.position.distanceTo(this.playerPos) < 28
    );
    this.audio.setMood(anyBossNear ? 'boss' : region.ambientMood);
  }

  private findNearbyPrompt(): HudSnapshot['nearbyPrompt'] {
    // 1. Check NPCs
    for (const npc of this.npcs) {
      if (npc.pos.distanceTo(this.playerPos) < 3.6) {
        return {
          label: `Speak with ${npc.def.name}`,
          sublabel: npc.def.title,
          actionType: 'npc',
          targetId: npc.def.id,
        };
      }
    }
    // 2. Check POIs
    for (const poi of WORLD_POIS) {
      const [px, pz] = poi.position;
      const py = getTerrainHeight(px, pz);
      if (Math.hypot(px - this.playerPos.x, pz - this.playerPos.z) < 4.0 && Math.abs(py - this.playerPos.y) < 4.5) {
        if (poi.type === 'chest' && this.progress.openedChests.includes(poi.id)) continue;
        return {
          label:
            poi.type === 'shrine'
              ? `Touch ${poi.name}`
              : poi.type === 'chest'
                ? `Open ${poi.name}`
                : poi.type === 'fishing'
                  ? `Fish at ${poi.name}`
                  : poi.type === 'photo'
                    ? `Take Photo at ${poi.name}`
                    : `Read ${poi.name}`,
          sublabel: poi.description,
          actionType: poi.type,
          targetId: poi.id,
        };
      }
    }
    // 3. Void Altar after Vaelgor defeated
    const vaelgor = this.enemies.find((e) => e.spawn.id === 'boss_void_king');
    if (vaelgor && !vaelgor.alive && Math.hypot(this.playerPos.x, this.playerPos.z + 180) < 10) {
      return {
        label: 'Approach the Shattered Echo Altar',
        sublabel: 'Make the Final Choice of Destiny',
        actionType: 'void_throne',
        targetId: 'vaelgor_echo',
      };
    }
    return null;
  }

  private emitHudSnapshot(region: (typeof REGIONS)['greenhaven'], isBlocking: boolean): void {
    const weapon = ITEMS[this.progress.equippedWeaponId] || ITEMS.oak_blade;
    const activeQuest = QUESTS.find((q) => q.id === this.progress.activeQuestId);
    const qState = activeQuest ? this.progress.questProgress[activeQuest.id] : undefined;
    const obj = activeQuest && qState ? activeQuest.objectives[Math.min(qState.stepIndex, activeQuest.objectives.length - 1)] : undefined;

    let questDirectionDeg: number | null = null;
    let questDistance: number | null = null;
    if (obj?.targetPos) {
      const dx = obj.targetPos[0] - this.playerPos.x;
      const dz = obj.targetPos[1] - this.playerPos.z;
      questDistance = Math.round(Math.hypot(dx, dz));
      questDirectionDeg = (Math.atan2(dx, -dz) * 180) / Math.PI;
    }

    const activeBossEnemy = this.enemies.find(
      (e) => e.alive && e.spawn.isBoss && e.actor.group.position.distanceTo(this.playerPos) < 30
    );

    const compDef = this.progress.activeCompanionId
      ? CHARACTERS.find((c) => c.id === this.progress.activeCompanionId)
      : null;

    this.callbacks.onHudUpdate({
      hp: Math.round(this.progress.hp),
      maxHp: this.progress.maxHp,
      stamina: Math.round(this.progress.stamina),
      maxStamina: this.progress.maxStamina,
      echoEnergy: Math.round(this.progress.echoEnergy),
      maxEchoEnergy: this.progress.maxEchoEnergy,
      level: this.progress.level,
      xp: this.progress.xp,
      xpToNext: this.progress.xpToNext,
      gold: this.progress.gold,
      regionId: region.id,
      regionName: region.name,
      regionSubtitle: region.subtitle,
      headingDeg: ((this.camYaw * 180) / Math.PI + 360) % 360,
      isMounted: this.progress.isMounted,
      isSwimming: getTerrainHeight(this.playerPos.x, this.playerPos.z) < WATER_LEVEL - 0.55,
      isBlocking,
      isLockedOn: Boolean(this.lockedEnemy && this.lockedEnemy.alive),
      lockedTargetName: this.lockedEnemy && this.lockedEnemy.alive ? this.lockedEnemy.spawn.name : null,
      weaponStyle: weapon.weaponStyle || 'sword',
      cooldowns: [
        Number(this.skillCooldowns[0].toFixed(1)),
        Number(this.skillCooldowns[1].toFixed(1)),
        Number(this.skillCooldowns[2].toFixed(1)),
      ],
      nearbyPrompt: this.findNearbyPrompt(),
      activeBoss: activeBossEnemy
        ? {
            name: activeBossEnemy.spawn.name,
            title: REGIONS[activeBossEnemy.spawn.region].name,
            hp: Math.round(activeBossEnemy.hp),
            maxHp: activeBossEnemy.maxHp,
            phase: activeBossEnemy.phase,
          }
        : null,
      activeQuestTitle: activeQuest ? activeQuest.title : 'Free Exploration',
      activeObjectiveText: obj ? obj.description : 'Explore the nine realms and uncover hidden mysteries.',
      activeCompanionName: compDef ? compDef.name : null,
      crystalsCount: this.progress.crystalsRecovered.length,
      pointerLocked: this.pointerLocked,
      questDirectionDeg,
      questDistance,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.cleanupListeners();
    this.audio.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
