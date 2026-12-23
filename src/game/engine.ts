import {gameAudio} from './audio';
import {buildLevel, ESOPHAGUS_LEVEL_ORDER, MOUTH_LEVEL_ORDER, STOMACH_LEVEL_ORDER} from './levels';
import {renderCellularLevel} from './renderer';
import type {Particle, SoftVertex} from './renderer';
import {loadSave, writeSave} from './storage';
import type {
  ActiveDialogue,
  ActiveToast,
  BioGiftKind,
  BubbleAnchor,
  GamePhase,
  HudSnapshot,
  InputState,
  LevelDef,
  LevelId,
  Projectile,
  SaveData,
} from './types';

function splitIntoComicChunks(rawLines: string[], maxLen = 84): string[] {
  const out: string[] = [];
  for (const raw of rawLines) {
    const clean = raw.trim().replace(/\s+/g, ' ');
    if (clean.length <= maxLen) {
      if (clean) out.push(clean);
      continue;
    }
    const words = clean.split(' ');
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length > maxLen && current) {
        out.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) out.push(current);
  }
  return out.length > 0 ? out : rawLines;
}

function overlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

const VERT_COUNT = 14;

export class GloopCellularEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHud: (snap: HudSnapshot) => void;

  private save: SaveData;
  private level: LevelDef = buildLevel('mouth_teeth');
  private phase: GamePhase = 'title';

  // Joueur & Physique naturelle (Gelée + Kirby + Mur + Super Rebond)
  private px = 110;
  private py = 495;
  private pw = 38;
  private ph = 34;
  private vx = 0;
  private vy = 0;
  private facing = 1;
  private puddle = false;
  private puffing = false;
  private air = 1;
  private airRefillFlash = 0;
  private airTime = 0;
  private groundIdleTime = 0;
  private bounceTier = 0;
  private squeezing: 'none' | 'horizontal' | 'vertical' = 'none';
  private onGround = false;
  private clingDir: 'none' | 'left' | 'right' | 'top' = 'none';
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private hp = 3;
  private readonly maxHp = 3;
  private lives = 3;
  private readonly maxLives = 5;
  private onSaliva = false;
  private salivaSpeedMult = 1;
  private salivaSfxCooldown = 0;
  private paralyzedTimer = 0;
  private slowMalusTimer = 0;
  private reverseMalusTimer = 0;
  private mazeCol = 1;
  private mazeRow = 1;
  private mazeLastSafeCol = 1;
  private mazeLastSafeRow = 1;
  private mazeSliding = false;
  private mazeDirX = 0;
  private mazeDirY = 0;
  private mazeStepX = 0;
  private mazeStepY = 0;
  private invuln = 0;
  private hurtTimer = 0;
  private happyTimer = 0;
  private swellBonus = 0;
  private vertices: SoftVertex[] = [];

  // Progression niveau courant
  private checkpointId: string | null = null;
  private spawnX = 110;
  private spawnY = 495;
  private pearlsCount = 0;
  private giftsCollectedIds: string[] = [];
  private giftsCollectedKinds: BioGiftKind[] = [];
  private microbesCount = 0;
  private microbeHealCounter = 0;
  private stompedCount = 0;
  private comboCount = 0;
  private elapsedSeconds = 0;
  private finishReached = false;
  private dnaCaptureTimer = 0;
  private readonly dnaCaptureDuration = 1.55;
  private bolusTrapTimer = 0;
  private readonly bolusTrapDuration = 2.1;
  private boostTimer = 0;
  private checkpointCamX = 0;
  private wallPinCooldown = 0;
  private acidShieldTime = 0;
  private readonly acidShieldMax = 7.5;
  private poisoned = false;
  private poisonTimer = 0;
  private readonly poisonInterval = 4.5;
  private acidTickCooldown = 0;
  private projectiles: Projectile[] = [];
  private projSeq = 0;

  // Caméra & FX
  private camX = 0;
  private camY = 0;
  private shakeMag = 0;
  private time = 0;
  private particles: Particle[] = [];
  private floatingTexts: Array<{
    x: number;
    y: number;
    text: string;
    color: string;
    life: number;
    maxLife: number;
  }> = [];

  // Narratif & UI
  private triggeredThoughts = new Set<string>();
  private dialogue: ActiveDialogue | null = null;
  private thoughtBubble: {text: string; ttl: number} | null = null;
  private toast: ActiveToast | null = null;
  private toastTimer = 0;
  private toastSeq = 0;
  private nearbyTarget:
    | {kind: 'npc'; id: string; x: number; y: number; label: string}
    | {kind: 'sign'; id: string; x: number; y: number; label: string}
    | null = null;
  private showTouchControls = true;
  private hudDirty = true;
  private lastHudPush = 0;

  // Boucle & entrées
  private rafId: number | null = null;
  private lastTs = 0;
  private accumulator = 0;
  private readonly fixedDt = 1 / 60;
  private keys = new Set<string>();
  private keyJumpQueued = false;
  private keyInteractQueued = false;
  private touch: InputState = {
    moveX: 0,
    moveY: 0,
    jumpPressed: false,
    jumpHeld: false,
    interactPressed: false,
    puddleHeld: false,
  };

  constructor(canvas: HTMLCanvasElement, onHud: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponible');
    this.ctx = ctx;
    this.onHud = onHud;

    this.save = loadSave();
    gameAudio.setMuted(this.save.muted);
    this.showTouchControls =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900);

    this.resetLevelState('mouth_teeth');
    this.resize();
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown, {passive: false});
    window.addEventListener('keyup', this.handleKeyUp);

    this.pushHud(true);
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  private handleResize = () => this.resize();

  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private initVertices() {
    const cx = this.px + this.pw / 2;
    const cy = this.py + this.ph / 2;
    this.vertices = Array.from({length: VERT_COUNT}, (_, i) => {
      const a = (i / VERT_COUNT) * Math.PI * 2;
      return {
        x: cx + Math.cos(a) * 20,
        y: cy + Math.sin(a) * 17,
        vx: 0,
        vy: 0,
      };
    });
  }

  private resetLevelState(levelId: LevelId, resetLives = false) {
    this.level = buildLevel(levelId);
    if (resetLives) {
      this.lives = 3;
    }
    this.px = this.level.spawn.x;
    this.py = this.level.spawn.y;
    this.pw = 38;
    this.ph = 34;
    this.spawnX = this.level.spawn.x;
    this.spawnY = this.level.spawn.y;
    this.checkpointId = null;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = false;
    this.onSaliva = false;
    this.salivaSpeedMult = 1;
    this.salivaSfxCooldown = 0;
    this.paralyzedTimer = 0;
    this.slowMalusTimer = 0;
    this.reverseMalusTimer = 0;
    this.mazeSliding = false;
    this.mazeDirX = 0;
    this.mazeDirY = 0;
    if (this.level.maze) {
      const m = this.level.maze;
      let sc = 1;
      let sr = 1;
      for (let r = 0; r < m.rows; r++) {
        const line = m.grid[r] ?? '';
        const idx = line.indexOf('S');
        if (idx >= 0) {
          sc = idx;
          sr = r;
          break;
        }
      }
      this.mazeCol = sc;
      this.mazeRow = sr;
      this.mazeLastSafeCol = sc;
      this.mazeLastSafeRow = sr;
      this.px = m.offsetX + sc * m.tileSize + (m.tileSize - this.pw) / 2;
      this.py = m.offsetY + sr * m.tileSize + (m.tileSize - this.ph) / 2;
      this.spawnX = this.px;
      this.spawnY = this.py;
    }
    this.clingDir = 'none';
    this.puddle = false;
    this.puffing = false;
    this.air = 1;
    this.airRefillFlash = 0;
    this.airTime = 0;
    this.groundIdleTime = 0;
    this.bounceTier = 0;
    this.squeezing = 'none';
    this.hp = this.maxHp;
    this.invuln = 0;
    this.hurtTimer = 0;
    this.happyTimer = 0;
    this.swellBonus = 0;
    this.pearlsCount = 0;
    this.giftsCollectedIds = [];
    this.giftsCollectedKinds = [];
    this.microbesCount = 0;
    this.microbeHealCounter = 0;
    this.stompedCount = 0;
    this.comboCount = 0;
    this.elapsedSeconds = 0;
    this.finishReached = false;
    this.dnaCaptureTimer = 0;
    this.bolusTrapTimer = 0;
    this.boostTimer = 0;
    this.checkpointCamX = 0;
    this.wallPinCooldown = 0;
    this.acidShieldTime = 0;
    this.poisoned = false;
    this.poisonTimer = 0;
    this.acidTickCooldown = 0;
    this.projectiles = [];
    this.triggeredThoughts.clear();
    this.dialogue = null;
    this.thoughtBubble = null;
    this.particles = [];
    this.floatingTexts = [];
    this.initVertices();

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (this.level.mode === 'autoscroll') {
      this.camX = 0;
      this.camY = this.clamp((this.level.height - vh) * 0.5, 0, Math.max(0, this.level.height - vh));
    } else if (this.level.mode === 'maze') {
      this.camX = (this.level.width - vw) * 0.5;
      this.camY = (this.level.height - vh) * 0.5;
    } else {
      this.camX = this.clamp(this.px - vw * 0.28, 0, Math.max(0, this.level.width - vw));
      this.camY = this.clamp(this.py - vh * 0.58, 0, Math.max(0, this.level.height - vh));
    }
  }

  // --- API REACT ---

  public startLevel(levelId: LevelId, resetLives = false) {
    gameAudio.unlock();
    this.resetLevelState(levelId, resetLives);
    this.phase = 'playing';
    const openingThought: Record<LevelId, string> = {
      mouth_teeth: '1-1 Les Dents ! Glisse sur la salive, méfie-toi des mâchoires et trouve les mini-ADN !',
      mouth_tongue: '1-2 La Langue ! Enchaîne le Super Rebond et la salive glissante vers le noyau d’ADN.',
      mouth_slide: '1-3 Glissade salivaire ! Le flux t’emporte sur la langue : esquive les dents jusqu’à l’ADN !',
      mouth_tonsils: '1-4 Les Amygdales ! Gare aux globules tireurs et aux dents mobiles… ADN final en vue !',
      mouth_fissures: "1-5 Fissures d'émail ! Méfie-toi des impasses, du tartre gluant et des arcs électriques !",
      mouth_maze_gums: '1-6 Labyrinthe ! Pousse une direction pour glisser tout droit jusqu’au mur et sortir !',
      mouth_nerves: '1-7 Nerfs sensibles ! Attends que l’arc électrique s’éteigne avant de passer.',
      mouth_papillae_run: '1-8 Sprint des papilles ! Courant rapide, dents mobiles et décharges sur la route !',
      mouth_tartar: '1-9 Caverne de tartre ! Plusieurs impasses trompeuses… cherche la bonne fissure !',
      mouth_maze_palate: '1-10 Labyrinthe du palais ! Observe les cases électriques avant de te lancer !',
      mouth_cheek_shaft: '1-11 Puits de la joue ! Grimpe tout en haut en évitant les fausses alcôves !',
      mouth_currents: '1-12 Remous salivaires ! Gare aux orbes qui vident ta jauge d’air !',
      mouth_split_jaws: '1-13 Double mâchoire ! Choisis entre les nerfs en haut ou les dents en bas.',
      mouth_electric_rush: '1-14 Arc électrique ! Haute tension à pleine vitesse dans la gorge !',
      mouth_maze_molar: '1-15 Labyrinthe molaire ! Les plaques collantes t’arrêtent net : calcule bien tes glissades !',
      mouth_bitter_hall: '1-16 Galerie amère ! Attention aux orbes violets qui inversent tes commandes !',
      mouth_uvula: '1-17 Gouffre de la luette ! Précision, sauts flottants et éclairs synchronisés.',
      mouth_maze_abyss: '1-18 Grand labyrinthe ! Un vrai casse-tête gluant et électrique… bon courage !',
      mouth_citadel: '1-19 Citadelle des amygdales ! L’épreuve ultime du Monde 1 avec tous les pièges !',
      eso_glide: "2-1 Glissade ! Le courant t'emporte : bouge partout, rétrécis avec Flaque et esquive !",
      eso_waves: "2-2 Vagues rapides ! Attention aux globules tireurs et aux resserrements !",
      eso_torrent: "2-3 Torrent final ! Tiens bon… quelque chose nous attend au bout !",
      eso_bolus: "2-4 Le Bol alimentaire ! Piégé dans le repas du garçon… trouve la sortie !",
      st_cardia: "3-1 Le Cardia ! Prends un bouclier anti-acide avant de plonger dans les flaques.",
      st_lakes: "3-2 Lacs d'acide ! Enchaîne les îlots et surveille la jauge du bouclier !",
      st_crushers: "3-3 Les Broyeurs ! Observe le rythme des pistons avant de filer.",
      st_spores: "3-4 Caverne des Spores ! Gare au poison : attrape vite un antidote !",
      st_vertical: "3-5 Puits gastrique ! Grimpe tout en haut en collant aux parois.",
      st_rapids: "3-6 Rapides acides ! Le courant s'accélère, reste bien en hauteur !",
      st_ruins: "3-7 Ruines toxiques ! Plusieurs chemins… cherche le passage le plus sûr.",
      st_mill: "3-8 Moulin à broyer ! Cours sous bouclier entre les meules géantes !",
      st_gauntlet: "3-9 Couloir infernal ! Acide, spores et pistons à pleine vitesse !",
      st_pylorus: "3-10 Le Pylore ! Dernière épreuve… échappe-toi de l'estomac !",
      proto_slime: "Niveau prototype ! Terrain vide pour régler les mouvements : cours, saute, gonfle, Flaque et Jet d'air !",
    };
    this.showThought(openingThought[levelId]);
    this.pushHud(true);
  }

  public restartWorld() {
    const firstLevel: LevelId =
      this.level.organId === 'stomach'
        ? 'st_cardia'
        : this.level.organId === 'esophagus'
        ? 'eso_glide'
        : 'mouth_teeth';
    this.startLevel(firstLevel, true);
  }

  public startNextLevel() {
    const order =
      this.level.organId === 'stomach'
        ? STOMACH_LEVEL_ORDER
        : this.level.organId === 'esophagus'
        ? ESOPHAGUS_LEVEL_ORDER
        : MOUTH_LEVEL_ORDER;
    const idx = order.indexOf(this.level.id);
    if (idx >= 0 && idx + 1 < order.length) {
      this.startLevel(order[idx + 1]);
    } else {
      this.setPhase(
        this.level.organId === 'stomach'
          ? 'stomach_map'
          : this.level.organId === 'esophagus'
          ? 'esophagus_map'
          : 'organ_map'
      );
    }
  }

  public setPhase(phase: GamePhase) {
    gameAudio.unlock();
    this.phase = phase;
    this.pushHud(true);
  }

  public toggleMute() {
    gameAudio.unlock();
    this.save.muted = !this.save.muted;
    gameAudio.setMuted(this.save.muted);
    writeSave(this.save);
    this.pushHud(true);
  }

  public toggleTouchControls() {
    this.showTouchControls = !this.showTouchControls;
    this.pushHud(true);
  }

  public setJoystick(x: number, y: number) {
    this.touch.moveX = this.clamp(x, -1, 1);
    this.touch.moveY = this.clamp(y, -1, 1);
  }

  public setJump(held: boolean, justPressed: boolean) {
    if (justPressed) {
      gameAudio.unlock();
      this.touch.jumpPressed = true;
    }
    this.touch.jumpHeld = held;
  }

  public setPuddleHeld(held: boolean) {
    this.touch.puddleHeld = held;
  }

  public triggerInteract() {
    gameAudio.unlock();
    if (this.dialogue) {
      this.advanceDialogue();
      return;
    }
    this.touch.interactPressed = true;
  }

  public advanceDialogue() {
    gameAudio.unlock();
    if (!this.dialogue) return;
    if (this.dialogue.index + 1 < this.dialogue.lines.length) {
      this.dialogue = {
        ...this.dialogue,
        index: this.dialogue.index + 1,
        anchor: this.getDialogueAnchor(this.dialogue),
      };
      gameAudio.playTalkBlip(this.dialogue.speakerKind === 'npc' ? 1.1 : 0.9);
      this.pushHud(true);
      return;
    }
    const done = this.dialogue;
    this.dialogue = null;

    if (done.npcId && !this.save.talkedNpcs.includes(done.npcId)) {
      this.save.talkedNpcs.push(done.npcId);
    }
    if (done.signId && !this.save.readSigns.includes(done.signId)) {
      this.save.readSigns.push(done.signId);
      this.showToast('Fiche débloquée', done.speaker, done.accent);
    }
    if (done.grantsPlasmaShield && !this.save.hasPlasmaShield) {
      this.save.hasPlasmaShield = true;
      this.happyTimer = 1.5;
      gameAudio.playUnlock();
      this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#4DD0C4', 20, true);
      this.showToast(
        'Enduit anti-plasma obtenu !',
        'Tu résistes bien mieux au flux sanguin.',
        '#4DD0C4'
      );
    }
    writeSave(this.save);
    this.pushHud(true);
  }

  public respawnCheckpoint() {
    if (this.level.mode === 'maze' && this.level.maze) {
      const m = this.level.maze;
      this.mazeCol = this.mazeLastSafeCol;
      this.mazeRow = this.mazeLastSafeRow;
      this.mazeSliding = false;
      this.mazeDirX = 0;
      this.mazeDirY = 0;
      this.px = m.offsetX + this.mazeCol * m.tileSize + (m.tileSize - this.pw) / 2;
      this.py = m.offsetY + this.mazeRow * m.tileSize + (m.tileSize - this.ph) / 2;
    } else if (this.level.mode === 'autoscroll') {
      const vw = window.innerWidth;
      this.camX = this.checkpointCamX;
      this.px = this.camX + Math.min(180, vw * 0.22);
      this.py = this.clamp(this.spawnY, 120, this.level.height - 150);
    } else {
      this.px = this.spawnX;
      this.py = this.spawnY;
    }
    this.vx = 0;
    this.vy = 0;
    this.hp = this.maxHp;
    this.refillAir(false);
    this.puffing = false;
    this.boostTimer = 0;
    this.bounceTier = 0;
    this.paralyzedTimer = 0;
    this.slowMalusTimer = 0;
    this.reverseMalusTimer = 0;
    this.invuln = 1.6;
    this.comboCount = 0;
    this.poisoned = false;
    this.poisonTimer = 0;
    this.acidShieldTime = 0;
    this.acidTickCooldown = 0;
    this.projectiles = [];
    this.initVertices();
    this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#5CE67A', 12, true);
    this.pushHud(true);
  }

  // --- CLAVIER ---

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    gameAudio.unlock();
    if (e.repeat) return;

    if (code === 'Escape' || code === 'KeyP') {
      if (this.dialogue) {
        this.dialogue = null;
        this.pushHud(true);
      } else if (this.phase === 'playing') this.setPhase('paused');
      else if (this.phase === 'paused') this.setPhase('playing');
      return;
    }

    if (this.phase !== 'playing') return;

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'KeyZ') {
      if (this.dialogue) this.advanceDialogue();
      else this.keyJumpQueued = true;
    }
    if (code === 'Enter' || code === 'KeyF') {
      if (this.dialogue) this.advanceDialogue();
      else this.keyInteractQueued = true;
    }
    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  // --- BOUCLE 60 FPS ---

  private loop = (ts: number) => {
    const rawDt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.accumulator += rawDt;
    while (this.accumulator >= this.fixedDt) {
      this.step(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }
    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private step(dt: number) {
    this.time += dt;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 38 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 28);
    if (this.airRefillFlash > 0) this.airRefillFlash = Math.max(0, this.airRefillFlash - dt * 3.8);
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.hudDirty = true;
      }
    }
    if (this.thoughtBubble) {
      this.thoughtBubble.ttl -= dt;
      if (this.thoughtBubble.ttl <= 0) {
        this.thoughtBubble = null;
        this.hudDirty = true;
      }
    }

    if (
      this.phase === 'title' ||
      this.phase === 'body_map' ||
      this.phase === 'organ_map' ||
      this.phase === 'esophagus_map' ||
      this.phase === 'stomach_map' ||
      this.phase === 'game_over'
    ) {
      this.camX = this.phase === 'game_over' ? this.camX : 120 + Math.sin(this.time * 0.25) * 90;
      this.camY = this.phase === 'game_over' ? this.camY : 40;
      return;
    }

    if (this.phase === 'capturing_dna') {
      this.updateDnaCapture(dt);
      this.updateSoftBody(dt);
      this.updateCamera(dt);
      this.pushHud(false);
      return;
    }

    if (this.phase === 'bolus_trap') {
      this.updateBolusTrap(dt);
      this.updateSoftBody(dt);
      this.pushHud(false);
      return;
    }

    if (this.phase !== 'playing') return;

    if (!this.dialogue) {
      this.elapsedSeconds += dt;
      this.updateStomachHazards(dt);
      this.updateMouthMechanics(dt);
      this.updateElectricAndMalus(dt);
      if (this.level.mode === 'maze') {
        this.updateMazePlayer(dt);
      } else {
        this.updateEnemies(dt);
        this.updateProjectiles(dt);
        if (this.level.mode === 'autoscroll') {
          this.updateAutoscrollPlayer(dt);
        } else {
          this.updatePlayer(dt);
        }
        this.resolveMovingTeeth();
      }
    }
    this.updateSoftBody(dt);
    this.updateCamera(dt);
    this.updateInteractions();
    if (this.thoughtBubble || this.dialogue) {
      this.hudDirty = true;
    }
    this.pushHud(false);
  }

  private updateAutoscrollPlayer(dt: number) {
    const vw = window.innerWidth;
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    if (this.happyTimer > 0) this.happyTimer = Math.max(0, this.happyTimer - dt);
    if (this.swellBonus > 0) this.swellBonus = Math.max(0, this.swellBonus - dt * 2.2);
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    if (this.wallPinCooldown > 0) this.wallPinCooldown = Math.max(0, this.wallPinCooldown - dt);

    // Recharge progressive de la jauge d'air dans le courant de l'œsophage
    this.air = Math.min(1, this.air + dt * 0.22);

    // Défilement automatique du courant de l'œsophage
    const baseSpeed = this.level.scrollSpeed ?? 190;
    const wavePulse = 1 + Math.sin(this.time * 1.35) * 0.06;
    const scrollDx = baseSpeed * wavePulse * dt;
    this.camX = Math.min(Math.max(0, this.level.width - vw), this.camX + scrollDx);
    this.px += scrollDx;

    if (this.paralyzedTimer > 0) {
      this.vx = 0;
      this.vy = 0;
      this.touch.jumpPressed = false;
      this.keyJumpQueued = false;
      return;
    }

    let mx = this.touch.moveX;
    let my = this.touch.moveY;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.keys.has('KeyQ')) mx = -1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) mx = 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.keys.has('KeyZ')) my = -1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) my = 1;
    if (this.reverseMalusTimer > 0) {
      mx = -mx;
      my = -my;
    }

    const squishHeld = this.touch.puddleHeld || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const boostJust = this.touch.jumpPressed || this.keyJumpQueued;
    this.touch.jumpPressed = false;
    this.keyJumpQueued = false;

    this.puddle = squishHeld;
    this.squeezing = squishHeld ? 'horizontal' : 'none';
    this.clingDir = 'none';
    this.onGround = false;

    // Jet d'air rapide avec la jauge d'air !
    if (boostJust && this.air >= 0.24 && this.boostTimer <= 0) {
      this.air = Math.max(0, this.air - 0.26);
      this.boostTimer = 0.2;
      this.puffing = true;
      const bdx = Math.abs(mx) > 0.1 || Math.abs(my) > 0.1 ? mx : 1;
      const bdy = Math.abs(mx) > 0.1 || Math.abs(my) > 0.1 ? my : 0;
      const norm = Math.hypot(bdx, bdy) || 1;
      this.vx = (bdx / norm) * 490;
      this.vy = (bdy / norm) * 430;
      this.impulseSoftBody(1.3, -120);
      gameAudio.playBoost();
      this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#E8FFF7', 7, true);
      this.hudDirty = true;
    }
    if (this.boostTimer <= 0) this.puffing = false;

    // Ajuster la hitbox autour du centre (rétrécie en mode Glisser / Flaque)
    const oldCx = this.px + this.pw / 2;
    const oldCy = this.py + this.ph / 2;
    this.pw = squishHeld ? 30 : 36;
    this.ph = squishHeld ? 20 : 32;
    this.px = oldCx - this.pw / 2;
    this.py = oldCy - this.ph / 2;

    if (Math.abs(mx) > 0.12) this.facing = mx > 0 ? 1 : -1;

    const salivaMult = this.onSaliva ? Math.max(1.12, Math.min(1.38, this.salivaSpeedMult * 0.85)) : 1;
    const malusMult = this.slowMalusTimer > 0 ? 0.58 : 1;
    const swimSpeedX = (squishHeld ? 310 : 365) * salivaMult * malusMult;
    const swimSpeedY = (squishHeld ? 315 : 375) * malusMult;

    if (this.boostTimer <= 0) {
      const targetVx = mx * swimSpeedX;
      const targetVy = my * swimSpeedY;
      this.vx += (targetVx - this.vx) * Math.min(1, dt * 11);
      this.vy += (targetVy - this.vy) * Math.min(1, dt * 11);
    }

    this.px += this.vx * dt;
    this.py += this.vy * dt;

    // Garde Gloop visible dans l'écran du courant
    const minVisibleX = this.camX + 26;
    const maxVisibleX = this.camX + vw - this.pw - 30;
    this.px = this.clamp(this.px, minVisibleX, Math.max(minVisibleX, maxVisibleX));
    this.py = this.clamp(this.py, 22, this.level.height - this.ph - 22);

    // Résolution douce contre les parois musculaires & anti-blocage
    let pushedLeft = false;
    for (const p of this.level.platforms) {
      if (!overlap(this.px, this.py, this.pw, this.ph, p.x, p.y, p.w, p.h)) continue;
      const overlapLeft = this.px + this.pw - p.x;
      const overlapRight = p.x + p.w - this.px;
      const overlapTop = this.py + this.ph - p.y;
      const overlapBottom = p.y + p.h - this.py;
      const minOv = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
      if (minOv === overlapTop) {
        this.py = p.y - this.ph;
        this.vy = Math.min(0, this.vy);
      } else if (minOv === overlapBottom) {
        this.py = p.y + p.h;
        this.vy = Math.max(0, this.vy);
      } else if (minOv === overlapLeft) {
        this.px = p.x - this.pw;
        this.vx = Math.min(0, this.vx);
        pushedLeft = true;
      } else {
        this.px = p.x + p.w;
        this.vx = Math.max(0, this.vx);
      }
    }

    // Coincé entre une valve et le bord gauche → petit rebond de sécurité vers l'avant
    if (pushedLeft && this.px <= this.camX + 34 && this.wallPinCooldown <= 0) {
      this.wallPinCooldown = 0.9;
      this.px = this.camX + 110;
      this.py = this.clamp(this.level.height * 0.5 - this.ph / 2, 110, this.level.height - 140);
      this.damageOrRespawn("Aïe ! Coincé par une valve musculaire !");
      return;
    }

    // Collecte perles, cadeaux, checkpoints & pensées
    const pcx = this.px + this.pw / 2;
    const pcy = this.py + this.ph / 2;
    for (const pearl of this.level.pearls) {
      if (pearl.collected) continue;
      if (Math.hypot(pcx - pearl.x, pcy - pearl.y) < 34) {
        pearl.collected = true;
        this.pearlsCount += 1;
        this.air = Math.min(1, this.air + 0.08);
        gameAudio.playPearl();
        this.spawnBurst(pearl.x, pearl.y, '#FFE066', 4);
        this.hudDirty = true;
      }
    }
    for (const gift of this.level.gifts) {
      if (gift.collected) continue;
      if (Math.hypot(pcx - gift.x, pcy - gift.y) < 42) {
        gift.collected = true;
        this.giftsCollectedIds.push(gift.id);
        this.giftsCollectedKinds.push(gift.kind);
        if (!this.save.collectedGifts.includes(gift.kind)) {
          this.save.collectedGifts.push(gift.kind);
        }
        this.happyTimer = 1.2;
        this.air = 1;
        gameAudio.playGift();
        this.spawnBurst(gift.x, gift.y, gift.color, 18, true);
        this.addFloatingText(gift.x, gift.y - 22, gift.label, gift.color);
        this.showToast(gift.label, gift.fact, gift.color);
        writeSave(this.save);
        this.hudDirty = true;
      }
    }
    for (const cp of this.level.checkpoints) {
      if (this.checkpointId !== cp.id && pcx >= cp.x) {
        this.checkpointId = cp.id;
        this.checkpointCamX = Math.max(0, cp.x - Math.min(220, vw * 0.25));
        this.spawnX = cp.x;
        this.spawnY = cp.y;
        this.hp = this.maxHp;
        this.refillAir(true);
        gameAudio.playCheckpoint();
        this.spawnBurst(cp.x, cp.y, '#5CE67A', 14, true);
        this.showToast('Checkpoint', 'Progression sauvegardée', '#5CE67A');
      }
    }
    for (const tr of this.level.triggers) {
      if (this.triggeredThoughts.has(tr.id)) continue;
      if (overlap(this.px, this.py, this.pw, this.ph, tr.x, tr.y, tr.w, tr.h)) {
        this.triggeredThoughts.add(tr.id);
        this.showThought(tr.text);
      }
    }

    if (!this.finishReached && pcx >= this.level.finishX - 24) {
      this.triggerLevelFinish();
    }
  }

  private updatePlayer(dt: number) {
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    if (this.happyTimer > 0) this.happyTimer = Math.max(0, this.happyTimer - dt);
    if (this.swellBonus > 0) this.swellBonus = Math.max(0, this.swellBonus - dt * 2.2);

    if (this.paralyzedTimer > 0) {
      this.vx = 0;
      this.vy = Math.min(this.vy + 1200 * dt, 420);
      this.touch.jumpPressed = false;
      this.keyJumpQueued = false;
      this.onGround = false;
      this.py += this.vy * dt;
      this.resolveAxis('y', 0, 0);
      return;
    }

    let mx = this.touch.moveX;
    let my = this.touch.moveY;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.keys.has('KeyQ')) mx = -1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) mx = 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.keys.has('KeyZ')) my = -1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) my = 1;
    if (this.reverseMalusTimer > 0) {
      mx = -mx;
    }

    const downHeld = my > 0.55 || this.touch.puddleHeld;
    const jumpJust = this.touch.jumpPressed || this.keyJumpQueued;
    const jumpHeld =
      this.touch.jumpHeld ||
      this.keys.has('Space') ||
      this.keys.has('ArrowUp') ||
      this.keys.has('KeyW') ||
      this.keys.has('KeyZ');
    this.touch.jumpPressed = false;
    this.keyJumpQueued = false;

    if (Math.abs(mx) > 0.12) this.facing = mx > 0 ? 1 : -1;

    // Détection automatique d'étroitesse (tunnels bas & conduits verticaux)
    const {ceilingTight, wallsTight} = this.measureTightness();
    this.squeezing = ceilingTight ? 'horizontal' : wallsTight ? 'vertical' : 'none';
    this.puddle = this.onGround && downHeld && !this.puffing;

    // Ajuster la hitbox proprement depuis les pieds
    const oldBottom = this.py + this.ph;
    const oldCenterX = this.px + this.pw / 2;
    let targetW = 38;
    let targetH = 34;
    if (this.puddle || ceilingTight) {
      targetW = 48;
      targetH = 20;
    } else if (wallsTight) {
      targetW = 22;
      targetH = 44;
    } else if (this.puffing) {
      targetW = 44;
      targetH = 40;
    }
    this.pw = targetW;
    this.ph = targetH;
    this.px = oldCenterX - this.pw / 2;
    this.py = oldBottom - this.ph;

    // Courants de plasma
    let plasmaForce = 0;
    for (const c of this.level.currents) {
      if (overlap(this.px, this.py, this.pw, this.ph, c.x, c.y, c.w, c.h)) {
        if (this.save.hasPlasmaShield || this.clingDir !== 'none') plasmaForce = c.forceX * 0.25;
        else if (this.puddle || ceilingTight) plasmaForce = c.forceX * 0.28;
        else plasmaForce = c.forceX;
      }
    }

    const baseMaxSpeed = this.puddle ? 245 : this.puffing ? 255 : ceilingTight ? 280 : 328;
    const puddleSalivaBonus = this.onSaliva && this.puddle ? 1.48 : 1;
    const salivaMult = this.onSaliva ? this.salivaSpeedMult * puddleSalivaBonus : 1;
    const malusMult = this.slowMalusTimer > 0 ? 0.58 : 1;
    const maxSpeed = baseMaxSpeed * salivaMult * malusMult;
    const accel = this.onGround ? (this.onSaliva ? 3100 : 2350) : 1450;
    const friction = this.onGround ? (this.onSaliva ? 460 : 1850) : 420;

    if (jumpJust) this.jumpBuffer = 0.18;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.onGround || this.clingDir !== 'none') {
      this.coyoteTimer = 0.13;
      this.refillAir(this.air < 0.96);
      this.puffing = false;
      this.airTime = 0;
      if (this.onGround) {
        this.groundIdleTime += dt;
        if (this.groundIdleTime > 0.22) {
          this.bounceTier = 0;
        }
      }
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      this.airTime += dt;
      this.groundIdleTime = 0;
    }

    // Mouvement horizontal
    if (Math.abs(mx) > 0.08) {
      this.vx += mx * accel * dt;
      this.vx = this.clamp(this.vx, -maxSpeed, maxSpeed);
    } else {
      const decel = friction * dt;
      if (Math.abs(this.vx) <= decel) this.vx = 0;
      else this.vx -= Math.sign(this.vx) * decel;
    }

    if (plasmaForce !== 0 && this.clingDir === 'none') {
      this.vx += plasmaForce * dt;
      this.vx = this.clamp(this.vx, -360, maxSpeed);
    }

    // --- ADHÉRENCE NATURELLE AUX MURS ET PLAFONDS (sans pouvoir ajouté !) ---
    if (this.clingDir !== 'none') {
      if (this.clingDir === 'left' || this.clingDir === 'right') {
        // Monte ou descend naturellement le long du mur !
        this.vy = my !== 0 ? my * 220 : Math.abs(mx) > 0.25 ? -95 : 18;
        if (jumpJust) {
          this.jumpBuffer = 0;
          this.vy = -610;
          this.vx = this.clingDir === 'left' ? 325 : -325;
          this.facing = this.clingDir === 'left' ? 1 : -1;
          this.clingDir = 'none';
          this.refillAir(true);
          this.impulseSoftBody(1.15, -150);
          gameAudio.playWallJump();
          this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#4FE0A2', 6);
        }
      } else if (this.clingDir === 'top') {
        this.vy = 0;
        if (my > 0.45 || jumpJust) {
          this.clingDir = 'none';
          this.vy = 90;
        }
      }
    } else {
      // --- FLOTTAISON KIRBY : Absorber de l'air en appuyant sur Saut en plein vol ---
      const nearGroundForTiming = this.isNearGround(34);
      if (
        jumpJust &&
        this.coyoteTimer <= 0 &&
        this.airTime > 0.08 &&
        !ceilingTight &&
        !nearGroundForTiming &&
        this.air > 0.08
      ) {
        this.puffing = true;
        this.vy = -265;
        this.air = Math.max(0, this.air - 0.16);
        this.jumpBuffer = 0;
        this.impulseSoftBody(1.3, -110);
        gameAudio.playPuff();
        this.spawnBurst(this.px + this.pw / 2, this.py + this.ph * 0.85, '#E8FFF7', 5);
        this.hudDirty = true;
      }

      if (this.puffing) {
        // Gravité plume tant que Gloop est gonflé d'air (la jauge se vide en flottant)
        this.vy += 420 * dt;
        this.air = Math.max(0, this.air - dt * 0.22);
        this.hudDirty = true;
        if (jumpHeld && this.air > 0.05) {
          this.vy = Math.min(this.vy, 130);
        } else if (this.air <= 0.02 || downHeld) {
          this.puffing = false;
        }
        this.vy = Math.min(this.vy, 155);
      } else {
        this.vy += 1480 * dt;
        if (!jumpHeld && this.vy < -240) {
          this.vy += 920 * dt;
        }
        this.vy = Math.min(this.vy, wallsTight ? 440 : 880);
      }

      // Saut au sol (normal OU super rebond rythmique !)
      if (this.jumpBuffer > 0 && this.coyoteTimer > 0 && !ceilingTight) {
        const isTimedBounce = this.groundIdleTime < 0.19 && this.airTime === 0 && this.bounceTier > 0;
        this.executeJump(isTimedBounce);
      }
    }

    if (ceilingTight && Math.abs(this.vx) > 60 && Math.random() < 0.08) {
      gameAudio.playSqueeze();
    }

    const prevGround = this.onGround;
    const prevVy = this.vy;
    this.clingDir = 'none';

    this.px += this.vx * dt;
    this.px = Math.max(0, Math.min(this.level.width - this.pw, this.px));
    this.resolveAxis('x', mx, my);

    this.onGround = false;
    this.py += this.vy * dt;
    this.resolveAxis('y', mx, my);

    // Atterrissage & déclenchement automatique du SUPER REBOND si Saut est pressé au bon timing !
    if (!prevGround && this.onGround && prevVy > 160) {
      this.comboCount = 0;
      this.puffing = false;
      this.refillAir(this.air < 0.96);
      if (this.jumpBuffer > 0 && !ceilingTight) {
        this.bounceTier = Math.min(2, this.bounceTier + 1);
        this.executeJump(true);
      } else {
        this.impulseSoftBody(0.7, 200);
        this.spawnBurst(this.px + this.pw / 2, this.py + this.ph, '#5CE67A', 6);
        this.groundIdleTime = 0;
      }
    }

    if (this.py > this.level.pitY) {
      this.damageOrRespawn('Oups ! Glissade entre deux cellules...');
      return;
    }

    // Perles de nutriments
    const pcx = this.px + this.pw / 2;
    const pcy = this.py + this.ph / 2;
    for (const pearl of this.level.pearls) {
      if (pearl.collected) continue;
      if (Math.hypot(pcx - pearl.x, pcy - pearl.y) < 28) {
        pearl.collected = true;
        this.pearlsCount += 1;
        gameAudio.playPearl();
        this.spawnBurst(pearl.x, pearl.y, '#FFE066', 4);
        this.hudDirty = true;
      }
    }

    // Cadeaux biologiques (ATP, Glucose, O₂, Vitamine C, Fer, Anticorps)
    for (const gift of this.level.gifts) {
      if (gift.collected) continue;
      if (Math.hypot(pcx - gift.x, pcy - gift.y) < 36) {
        gift.collected = true;
        this.giftsCollectedIds.push(gift.id);
        this.giftsCollectedKinds.push(gift.kind);
        if (!this.save.collectedGifts.includes(gift.kind)) {
          this.save.collectedGifts.push(gift.kind);
        }
        this.happyTimer = 1.2;
        gameAudio.playGift();
        this.spawnBurst(gift.x, gift.y, gift.color, 18, true);
        this.addFloatingText(gift.x, gift.y - 22, gift.label, gift.color);
        this.showToast(gift.label, gift.fact, gift.color);
        writeSave(this.save);
        this.hudDirty = true;
      }
    }

    // Checkpoints
    for (const cp of this.level.checkpoints) {
      if (this.checkpointId !== cp.id && Math.hypot(pcx - cp.x, this.py + this.ph - cp.y) < 54) {
        this.checkpointId = cp.id;
        this.spawnX = cp.x - this.pw / 2;
        this.spawnY = cp.y - this.ph - 8;
        this.hp = this.maxHp;
        gameAudio.playCheckpoint();
        this.spawnBurst(cp.x, cp.y - 50, '#5CE67A', 14, true);
        this.showToast('Checkpoint', 'Position sauvegardée', '#5CE67A');
      }
    }

    // Réflexions de Gloop
    for (const tr of this.level.triggers) {
      if (this.triggeredThoughts.has(tr.id)) continue;
      if (overlap(this.px, this.py, this.pw, this.ph, tr.x, tr.y, tr.w, tr.h)) {
        this.triggeredThoughts.add(tr.id);
        this.showThought(tr.text);
      }
    }

    // Entrée dans le noyau cellulaire ou portail de sortie !
    const finishKind = this.level.finishKind ?? 'dna';
    const finishCenterY =
      finishKind === 'dna'
        ? this.level.finishY - 82
        : this.level.finishY - 68;
    if (
      !this.finishReached &&
      Math.hypot(pcx - this.level.finishX, pcy - finishCenterY) < 76
    ) {
      this.triggerLevelFinish();
    } else if (
      !this.finishReached &&
      !this.level.isVertical &&
      pcx >= this.level.finishX - 18
    ) {
      this.triggerLevelFinish();
    }
  }

  private updateStomachHazards(dt: number) {
    if (this.acidShieldTime > 0) {
      this.acidShieldTime = Math.max(0, this.acidShieldTime - dt);
      this.hudDirty = true;
    }
    if (this.acidTickCooldown > 0) {
      this.acidTickCooldown = Math.max(0, this.acidTickCooldown - dt);
    }

    // Dégât progressif du poison tant que Gloop n'a pas pris d'antidote !
    if (this.poisoned && this.phase === 'playing') {
      this.poisonTimer -= dt;
      if (Math.random() < 0.08) {
        this.particles.push({
          x: this.px + this.pw * Math.random(),
          y: this.py + Math.random() * this.ph * 0.6,
          vx: (Math.random() - 0.5) * 24,
          vy: -42 - Math.random() * 28,
          r: 3 + Math.random() * 3,
          color: Math.random() < 0.5 ? '#A855F7' : '#A3E635',
          life: 0.48,
          maxLife: 0.48,
          gravity: -20,
        });
      }
      if (this.poisonTimer <= 0) {
        this.poisonTimer = this.poisonInterval;
        gameAudio.playPoison();
        this.hp -= 1;
        this.hurtTimer = 0.55;
        this.shakeMag = 7;
        this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#A855F7', 12, true);
        this.addFloatingText(this.px + this.pw / 2, this.py - 16, 'POISON !', '#C084FC');
        this.showThought('Le poison agit ! Vite, un antidote !');
        if (this.hp <= 0) {
          this.handleLifeLoss();
          return;
        }
        this.hudDirty = true;
      } else {
        this.hudDirty = true;
      }
    }

    const pcx = this.px + this.pw / 2;
    const pcy = this.py + this.ph / 2;

    // Bonus ramassables de L'Estomac : Bouclier anti-acide, Antidote, Cœur de soin
    if (this.level.pickups) {
      for (const item of this.level.pickups) {
        if (item.collected) {
          if (item.respawnTimer && item.respawnTimer > 0) {
            item.respawnTimer -= dt;
            if (item.respawnTimer <= 0) {
              item.collected = false;
              item.respawnTimer = 0;
              this.spawnBurst(item.x, item.y, item.kind === 'acid_shield' ? '#2DD4BF' : '#5CE67A', 6);
            }
          }
          continue;
        }
        if (Math.hypot(pcx - item.x, pcy - item.y) < 38) {
          item.collected = true;
          if (item.kind === 'acid_shield') {
            item.respawnTimer = 9;
            this.acidShieldTime = this.acidShieldMax;
            this.happyTimer = 0.9;
            gameAudio.playShield();
            this.spawnBurst(item.x, item.y, '#2DD4BF', 16, true);
            this.addFloatingText(item.x, item.y - 18, 'BOUCLIER !', '#5EEAD4');
            this.showToast('Bouclier anti-acide', "Traverse l'acide sans dégâts pendant 7s !", '#2DD4BF');
          } else if (item.kind === 'antidote') {
            item.respawnTimer = 8;
            const wasPoisoned = this.poisoned;
            this.poisoned = false;
            this.poisonTimer = 0;
            this.happyTimer = 0.9;
            gameAudio.playAntidote();
            this.spawnBurst(item.x, item.y, '#4ADE80', 14, true);
            this.addFloatingText(item.x, item.y - 18, wasPoisoned ? 'GUÉRI !' : 'ANTIDOTE', '#4ADE80');
            if (wasPoisoned) {
              this.showToast('Poison éliminé !', 'Te voilà guéri et en pleine forme.', '#4ADE80');
            }
          } else if (item.kind === 'heal_heart') {
            if (this.hp < this.maxHp) {
              this.hp += 1;
            }
            this.happyTimer = 0.9;
            gameAudio.playHeal();
            this.spawnBurst(item.x, item.y, '#FB7185', 14, true);
            this.addFloatingText(item.x, item.y - 18, '+1 CŒUR', '#FB7185');
          }
          this.hudDirty = true;
        }
      }
    }

    // Machines à broyage (pistons et meules rotatives oscillantes)
    if (this.level.crushers) {
      for (const c of this.level.crushers) {
        const offset = Math.sin(this.time * c.speed + c.phase) * c.range;
        if (c.axis === 'x') c.x = c.baseX + offset;
        else c.y = c.baseY + offset;

        if (
          this.phase === 'playing' &&
          this.invuln <= 0 &&
          overlap(this.px + 3, this.py + 3, this.pw - 6, this.ph - 6, c.x + 3, c.y + 3, c.w - 6, c.h - 6)
        ) {
          gameAudio.playCrusher();
          this.shakeMag = 11;
          const ccx = c.x + c.w / 2;
          const ccy = c.y + c.h / 2;
          this.vx = pcx < ccx ? -300 : 300;
          this.vy = pcy < ccy ? -340 : 120;
          this.damageOrRespawn('Aïe ! Une machine à broyer !');
          return;
        }
      }
    }

    // Flaques et lacs d'acide chlorhydrique (sans danger avec bouclier anti-acide !)
    if (this.level.acidPools) {
      for (const pool of this.level.acidPools) {
        if (!overlap(this.px, this.py, this.pw, this.ph, pool.x, pool.y + 4, pool.w, pool.h - 4)) {
          continue;
        }
        if (this.acidShieldTime > 0) {
          if (Math.random() < 0.25) {
            this.particles.push({
              x: pcx + (Math.random() - 0.5) * 28,
              y: pool.y + 4,
              vx: (Math.random() - 0.5) * 80,
              vy: -70 - Math.random() * 60,
              r: 3 + Math.random() * 3,
              color: '#5EEAD4',
              life: 0.32,
              maxLife: 0.32,
              gravity: 220,
            });
          }
        } else if (this.invuln <= 0 && this.acidTickCooldown <= 0) {
          this.acidTickCooldown = 0.7;
          gameAudio.playAcidSizzle();
          this.spawnBurst(pcx, Math.max(pool.y + 6, pcy), pool.toxic ? '#C084FC' : '#A3E635', 14, true);
          if (pool.toxic && !this.poisoned) {
            this.poisoned = true;
            this.poisonTimer = this.poisonInterval;
            this.addFloatingText(pcx, this.py - 20, 'EMPOISONNÉ !', '#C084FC');
          }
          this.vy = Math.min(this.vy, -460);
          this.damageOrRespawn(
            pool.toxic
              ? "Acide toxique ! Trouve un bouclier et un antidote !"
              : "Ça pique ! Prends un bouclier anti-acide pour traverser !"
          );
          return;
        }
      }
    }
  }

  private updateMouthMechanics(dt: number) {
    if (this.salivaSfxCooldown > 0) {
      this.salivaSfxCooldown = Math.max(0, this.salivaSfxCooldown - dt);
    }

    const pcx = this.px + this.pw / 2;
    const pcy = this.py + this.ph / 2;

    // 1. Zones de salive glissante (accélération + glissade fluide)
    let hitSaliva = false;
    let bestMult = 1;
    if (this.level.salivaZones) {
      const checkY = this.level.mode === 'autoscroll' ? this.py : this.py + this.ph - 16;
      const checkH = this.level.mode === 'autoscroll' ? this.ph : 20;
      for (const z of this.level.salivaZones) {
        if (overlap(this.px, checkY, this.pw, checkH, z.x, z.y - 10, z.w, z.h + 16)) {
          hitSaliva = true;
          if (z.speedMult > bestMult) bestMult = z.speedMult;
        }
      }
    }
    this.onSaliva = hitSaliva;
    this.salivaSpeedMult = hitSaliva ? bestMult : 1;

    if (hitSaliva && Math.abs(this.vx) > 65) {
      if (this.salivaSfxCooldown <= 0) {
        this.salivaSfxCooldown = 0.58;
        gameAudio.playSlideBoost();
      }
      if (Math.random() < 0.45) {
        this.particles.push({
          x: pcx - this.facing * 12 + (Math.random() - 0.5) * 14,
          y: this.py + this.ph - 2,
          vx: -this.vx * 0.25 + (Math.random() - 0.5) * 60,
          vy: -45 - Math.random() * 55,
          r: 2.5 + Math.random() * 3,
          color: Math.random() < 0.5 ? '#7CF2D4' : '#E0F2FE',
          life: 0.34,
          maxLife: 0.34,
          gravity: 340,
        });
      }
    }

    // 2. Dents mobiles qui se ferment à rythme régulier
    if (this.level.movingTeeth) {
      const vw = window.innerWidth;
      for (const tooth of this.level.movingTeeth) {
        const prevState = tooth.state;
        const cycle = Math.max(0.8, tooth.cycleDuration);
        const raw = ((this.time + tooth.phaseOffset) % cycle + cycle) % cycle;
        const t = raw / cycle;
        if (t < 0.42) {
          tooth.state = 'open';
          tooth.y = tooth.openY;
        } else if (t < 0.58) {
          tooth.state = 'warn';
          tooth.y = tooth.openY;
        } else if (t < 0.68) {
          tooth.state = 'closing';
          const k = (t - 0.58) / 0.1;
          const ease = k * k;
          tooth.y = tooth.openY + (tooth.closedY - tooth.openY) * ease;
        } else if (t < 0.84) {
          tooth.state = 'closed';
          tooth.y = tooth.closedY;
          if (prevState !== 'closed') {
            if (tooth.x + tooth.w > this.camX - 40 && tooth.x < this.camX + vw + 40) {
              gameAudio.playToothClack();
              this.shakeMag = Math.max(this.shakeMag, 4.5);
            }
          }
        } else {
          tooth.state = 'opening';
          const k = (t - 0.84) / 0.16;
          const ease = 1 - (1 - k) * (1 - k);
          tooth.y = tooth.closedY + (tooth.openY - tooth.closedY) * ease;
        }
      }
    }

    // 3. Mini-brins d'ADN cachés (+1 vie, max 5, cœurs restaurés)
    if (this.level.dnaShards) {
      for (const shard of this.level.dnaShards) {
        if (shard.collected) continue;
        if (Math.hypot(pcx - shard.x, pcy - shard.y) < 40) {
          shard.collected = true;
          this.lives = Math.min(this.maxLives, this.lives + 1);
          this.hp = this.maxHp;
          this.happyTimer = 1.2;
          gameAudio.playExtraLife();
          this.spawnBurst(shard.x, shard.y, '#C084FC', 18, true);
          this.spawnBurst(shard.x, shard.y, '#FFD147', 12);
          this.addFloatingText(shard.x, shard.y - 22, '+1 VIE !', '#5CE67A');
          this.showToast('ADN bonus !', `Une vie en plus (${this.lives}/${this.maxLives}) et cœurs pleins.`, '#C084FC');
          this.hudDirty = true;
        }
      }
    }
  }

  private resolveMovingTeeth() {
    if (!this.level.movingTeeth || this.phase !== 'playing') return;
    for (const tooth of this.level.movingTeeth) {
      if (!overlap(this.px, this.py, this.pw, this.ph, tooth.x, tooth.y, tooth.w, tooth.h)) {
        continue;
      }
      const ovL = this.px + this.pw - tooth.x;
      const ovR = tooth.x + tooth.w - this.px;
      const ovT = this.py + this.ph - tooth.y;
      const ovB = tooth.y + tooth.h - this.py;
      const minOv = Math.min(ovL, ovR, ovT, ovB);

      const isCrushing = tooth.state === 'closing' || (tooth.state === 'closed' && (minOv === ovT || minOv === ovB));

      if (minOv === ovT) {
        this.py = tooth.y - this.ph;
        this.vy = Math.min(0, this.vy);
        if (tooth.direction === 'down' && this.vy >= 0) this.onGround = true;
      } else if (minOv === ovB) {
        this.py = tooth.y + tooth.h;
        this.vy = Math.max(0, this.vy);
      } else if (minOv === ovL) {
        this.px = tooth.x - this.pw;
        this.vx = Math.min(0, this.vx);
      } else {
        this.px = tooth.x + tooth.w;
        this.vx = Math.max(0, this.vx);
      }

      if (isCrushing && this.invuln <= 0) {
        const pushDir = this.px + this.pw / 2 < tooth.x + tooth.w / 2 ? -1 : 1;
        this.vx = pushDir * 290;
        this.vy = this.level.mode === 'autoscroll' ? (this.py < tooth.y ? -220 : 220) : -290;
        this.damageOrRespawn('Aïe ! Coincé par une dent qui se ferme !');
        return;
      }
    }
  }

  private distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1) return Math.hypot(px - x1, py - y1);
    const t = this.clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  private updateElectricAndMalus(dt: number) {
    if (this.paralyzedTimer > 0) {
      this.paralyzedTimer = Math.max(0, this.paralyzedTimer - dt);
      if (Math.random() < 0.55) {
        this.particles.push({
          x: this.px + Math.random() * this.pw,
          y: this.py + Math.random() * this.ph,
          vx: (Math.random() - 0.5) * 160,
          vy: (Math.random() - 0.5) * 160,
          r: 2.5 + Math.random() * 2.5,
          color: Math.random() < 0.5 ? '#FDE047' : '#38BDF8',
          life: 0.22,
          maxLife: 0.22,
          gravity: 0,
        });
      }
      this.hudDirty = true;
    }
    if (this.slowMalusTimer > 0) {
      this.slowMalusTimer = Math.max(0, this.slowMalusTimer - dt);
      this.hudDirty = true;
    }
    if (this.reverseMalusTimer > 0) {
      this.reverseMalusTimer = Math.max(0, this.reverseMalusTimer - dt);
      this.hudDirty = true;
    }

    const pcx = this.px + this.pw / 2;
    const pcy = this.py + this.ph / 2;

    // 1. Arcs électriques (courant nerveux qui paralyse + 1 cœur)
    if (this.level.electricHazards) {
      for (const h of this.level.electricHazards) {
        const cycle = Math.max(0.8, h.cycleDuration);
        const t = (((this.time + h.phaseOffset) % cycle) + cycle) % cycle / cycle;
        const onStart = 1 - Math.min(0.75, Math.max(0.15, h.onRatio));
        const warnStart = Math.max(0, onStart - 0.16);
        if (t < warnStart) h.state = 'off';
        else if (t < onStart) h.state = 'warn';
        else h.state = 'on';

        if (
          h.state === 'on' &&
          this.phase === 'playing' &&
          this.invuln <= 0 &&
          this.distToSegment(pcx, pcy, h.x1, h.y1, h.x2, h.y2) < h.thickness * 0.5 + 16
        ) {
          this.paralyzedTimer = 1.2;
          this.vx = 0;
          this.vy = 0;
          gameAudio.playElectricZap();
          this.shakeMag = 10;
          this.spawnBurst(pcx, pcy, '#FDE047', 16, true);
          this.spawnBurst(pcx, pcy, '#38BDF8', 10);
          this.addFloatingText(pcx, this.py - 20, 'PARALYSÉ !', '#FDE047');
          this.damageOrRespawn('Zzzap ! Le courant électrique te paralyse un instant !');
          return;
        }
      }
    }

    // 2. Orbes malus (ralentissement, commandes inversées, perte d'air)
    if (this.level.malusItems) {
      for (const m of this.level.malusItems) {
        if (m.collected) {
          if (m.respawnTimer && m.respawnTimer > 0) {
            m.respawnTimer -= dt;
            if (m.respawnTimer <= 0) {
              m.collected = false;
              m.respawnTimer = 0;
            }
          }
          continue;
        }
        if (Math.hypot(pcx - m.x, pcy - m.y) < 32) {
          m.collected = true;
          m.respawnTimer = 6.5;
          gameAudio.playMalus();
          this.hurtTimer = 0.45;
          if (m.kind === 'slow') {
            this.slowMalusTimer = 4.2;
            this.spawnBurst(m.x, m.y, '#94A3B8', 12, true);
            this.addFloatingText(m.x, m.y - 18, 'LOURD !', '#CBD5E1');
            this.showToast('Malus de tartre', 'Tu es ralenti pendant 4 secondes !', '#64748B');
          } else if (m.kind === 'reverse') {
            this.reverseMalusTimer = 4.0;
            this.spawnBurst(m.x, m.y, '#E879F9', 14, true);
            this.addFloatingText(m.x, m.y - 18, 'INVERSÉ !', '#F0ABFC');
            this.showToast('Nerf amer !', 'Tes commandes sont inversées pendant 4 secondes !', '#D946EF');
          } else {
            this.air = 0;
            this.puffing = false;
            this.spawnBurst(m.x, m.y, '#38BDF8', 12, true);
            this.addFloatingText(m.x, m.y - 18, 'PLUS D’AIR !', '#7DD3FC');
            this.showToast('Bulle crevée', 'Ta jauge d’air est tombée à zéro !', '#0EA5E9');
          }
          this.hudDirty = true;
        }
      }
    }
  }

  private isMazeElectricOn(): boolean {
    const cycle = Math.max(1.2, this.level.maze?.electricCycle ?? 2.6);
    const t = ((this.time % cycle) + cycle) % cycle / cycle;
    return t >= 0.62;
  }

  private updateMazePlayer(dt: number) {
    const m = this.level.maze;
    if (!m) return;
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);
    if (this.hurtTimer > 0) this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    if (this.happyTimer > 0) this.happyTimer = Math.max(0, this.happyTimer - dt);
    if (this.swellBonus > 0) this.swellBonus = Math.max(0, this.swellBonus - dt * 2.2);

    this.onGround = true;
    this.clingDir = 'none';
    this.puddle = false;
    this.puffing = false;
    this.squeezing = 'none';
    this.pw = 36;
    this.ph = 32;

    const tileAt = (c: number, r: number) => {
      if (r < 0 || r >= m.rows || c < 0 || c >= m.cols) return '#';
      return m.grid[r]?.[c] ?? '#';
    };

    const centerPx = (c: number, r: number) => ({
      x: m.offsetX + c * m.tileSize + (m.tileSize - this.pw) / 2,
      y: m.offsetY + r * m.tileSize + (m.tileSize - this.ph) / 2,
    });

    if (this.paralyzedTimer > 0) {
      this.vx = 0;
      this.vy = 0;
      this.onSaliva = false;
      return;
    }

    if (!this.mazeSliding) {
      this.onSaliva = false;
      let dx = 0;
      let dy = 0;
      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.keys.has('KeyQ')) dx = -1;
      else if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dx = 1;
      else if (this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.keys.has('KeyZ')) dy = -1;
      else if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) dy = 1;
      else if (Math.abs(this.touch.moveX) > 0.36 || Math.abs(this.touch.moveY) > 0.36) {
        if (Math.abs(this.touch.moveX) >= Math.abs(this.touch.moveY)) {
          dx = this.touch.moveX > 0 ? 1 : -1;
        } else {
          dy = this.touch.moveY > 0 ? 1 : -1;
        }
      }

      if (this.reverseMalusTimer > 0) {
        dx = -dx;
        dy = -dy;
      }

      if (dx !== 0 || dy !== 0) {
        const nc = this.mazeCol + dx;
        const nr = this.mazeRow + dy;
        if (tileAt(nc, nr) !== '#') {
          this.mazeSliding = true;
          this.mazeDirX = dx;
          this.mazeDirY = dy;
          this.mazeStepX = nc;
          this.mazeStepY = nr;
          if (dx !== 0) this.facing = dx;
          gameAudio.playMazeSlide();
          this.impulseSoftBody(dx !== 0 ? 1.25 : 0.75, dy !== 0 ? -120 : 100);
        }
      }
      this.vx = 0;
      this.vy = 0;
      const cur = centerPx(this.mazeCol, this.mazeRow);
      this.px += (cur.x - this.px) * Math.min(1, dt * 18);
      this.py += (cur.y - this.py) * Math.min(1, dt * 18);
    } else {
      this.onSaliva = true;
      const slideSpeed = this.slowMalusTimer > 0 ? 330 : 540;
      const target = centerPx(this.mazeStepX, this.mazeStepY);
      const remX = target.x - this.px;
      const remY = target.y - this.py;
      const dist = Math.hypot(remX, remY);
      const stepDist = slideSpeed * dt;
      this.vx = this.mazeDirX * slideSpeed;
      this.vy = this.mazeDirY * slideSpeed;

      if (dist <= stepDist) {
        this.px = target.x;
        this.py = target.y;
        this.mazeCol = this.mazeStepX;
        this.mazeRow = this.mazeStepY;

        const ch = tileAt(this.mazeCol, this.mazeRow);
        if (ch === 'E' && !this.finishReached) {
          this.mazeSliding = false;
          this.vx = 0;
          this.vy = 0;
          this.triggerLevelFinish();
          return;
        }
        if (ch === 'Z' && this.isMazeElectricOn() && this.invuln <= 0) {
          this.mazeSliding = false;
          this.mazeCol = this.mazeLastSafeCol;
          this.mazeRow = this.mazeLastSafeRow;
          const safe = centerPx(this.mazeCol, this.mazeRow);
          this.px = safe.x;
          this.py = safe.y;
          this.vx = 0;
          this.vy = 0;
          this.paralyzedTimer = 1.1;
          gameAudio.playElectricZap();
          this.shakeMag = 9;
          this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#FDE047', 16, true);
          this.addFloatingText(this.px + this.pw / 2, this.py - 18, 'PARALYSÉ !', '#FDE047');
          this.damageOrRespawn('Zzzap ! Case électrifiée ! Attends qu’elle s’éteigne.');
          return;
        }
        if (ch === 'T') {
          this.mazeSliding = false;
          this.mazeLastSafeCol = this.mazeCol;
          this.mazeLastSafeRow = this.mazeRow;
          this.slowMalusTimer = Math.max(this.slowMalusTimer, 1.5);
          this.vx = 0;
          this.vy = 0;
          gameAudio.playMazeBump();
          this.impulseSoftBody(0.6, 130);
          this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#D97706', 8);
          this.addFloatingText(this.px + this.pw / 2, this.py - 14, 'STOP !', '#FBBF24');
          return;
        }

        const nextC = this.mazeCol + this.mazeDirX;
        const nextR = this.mazeRow + this.mazeDirY;
        if (tileAt(nextC, nextR) === '#') {
          this.mazeSliding = false;
          this.mazeLastSafeCol = this.mazeCol;
          this.mazeLastSafeRow = this.mazeRow;
          this.vx = 0;
          this.vy = 0;
          gameAudio.playMazeBump();
          this.impulseSoftBody(this.mazeDirX !== 0 ? 0.65 : 1.15, this.mazeDirY !== 0 ? 150 : 60);
          this.spawnBurst(
            this.px + this.pw / 2 + this.mazeDirX * 14,
            this.py + this.ph / 2 + this.mazeDirY * 14,
            '#7CF2D4',
            5
          );
        } else {
          this.mazeStepX = nextC;
          this.mazeStepY = nextR;
        }
      } else {
        this.px += (remX / dist) * stepDist;
        this.py += (remY / dist) * stepDist;
      }
    }

    // Collecte perles & cadeaux dans le labyrinthe
    const pcx = this.px + this.pw / 2;
    const pcy = this.py + this.ph / 2;
    for (const pearl of this.level.pearls) {
      if (pearl.collected) continue;
      if (Math.hypot(pcx - pearl.x, pcy - pearl.y) < 30) {
        pearl.collected = true;
        this.pearlsCount += 1;
        gameAudio.playPearl();
        this.spawnBurst(pearl.x, pearl.y, '#FFE066', 4);
        this.hudDirty = true;
      }
    }
    for (const gift of this.level.gifts) {
      if (gift.collected) continue;
      if (Math.hypot(pcx - gift.x, pcy - gift.y) < 36) {
        gift.collected = true;
        this.giftsCollectedIds.push(gift.id);
        this.giftsCollectedKinds.push(gift.kind);
        if (!this.save.collectedGifts.includes(gift.kind)) {
          this.save.collectedGifts.push(gift.kind);
        }
        this.happyTimer = 1.2;
        gameAudio.playGift();
        this.spawnBurst(gift.x, gift.y, gift.color, 18, true);
        this.addFloatingText(gift.x, gift.y - 22, gift.label, gift.color);
        this.showToast(gift.label, gift.fact, gift.color);
        writeSave(this.save);
        this.hudDirty = true;
      }
    }
  }

  private refillAir(flash: boolean) {
    this.air = 1;
    if (flash) {
      this.airRefillFlash = 1;
      this.hudDirty = true;
    }
  }

  private executeJump(isSuperBounce: boolean) {
    const tier = isSuperBounce ? Math.max(1, this.bounceTier) : 0;
    const vyTable = [-645, -755, -855];
    this.vy = vyTable[Math.min(2, tier)];
    this.onGround = false;
    this.puffing = false;
    this.refillAir(true);
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.groundIdleTime = 0;
    this.impulseSoftBody(1.25, tier > 0 ? -240 : -145);
    gameAudio.playJump(tier);

    if (tier === 1) {
      this.spawnBurst(this.px + this.pw / 2, this.py + this.ph, '#5CE67A', 12, true);
      this.addFloatingText(this.px + this.pw / 2, this.py - 12, 'SUPER !', '#5CE67A');
    } else if (tier >= 2) {
      this.spawnBurst(this.px + this.pw / 2, this.py + this.ph, '#FFC93C', 16, true);
      this.addFloatingText(this.px + this.pw / 2, this.py - 16, 'MÉGA BOING !', '#FFC93C');
    } else {
      this.spawnBurst(this.px + this.pw / 2, this.py + this.ph, '#5CE67A', 5);
    }
    this.hudDirty = true;
  }

  private isNearGround(dist: number): boolean {
    if (this.vy <= 0) return false;
    const footY = this.py + this.ph;
    const cx = this.px + this.pw / 2;
    for (const p of this.level.platforms) {
      if (cx > p.x - 10 && cx < p.x + p.w + 10) {
        if (p.y >= footY - 4 && p.y - footY <= dist) return true;
      }
    }
    return false;
  }

  private measureTightness(): {ceilingTight: boolean; wallsTight: boolean} {
    const cx = this.px + this.pw / 2;
    const bottom = this.py + this.ph;
    let ceilingTight = false;
    let hasLeft = false;
    let hasRight = false;

    for (const p of this.level.platforms) {
      if (cx > p.x - 28 && cx < p.x + p.w + 28) {
        const platBottom = p.y + p.h;
        const gap = bottom - platBottom;
        if (gap >= 12 && gap <= 42) ceilingTight = true;
      }
      const midY = this.py + this.ph * 0.5;
      if (midY > p.y - 24 && midY < p.y + p.h + 10) {
        if (cx - (p.x + p.w) >= -4 && cx - (p.x + p.w) <= 28) hasLeft = true;
        if (p.x - cx >= -4 && p.x - cx <= 28) hasRight = true;
      }
    }
    return {ceilingTight, wallsTight: hasLeft && hasRight};
  }

  private resolveAxis(axis: 'x' | 'y', mx: number, my: number) {
    for (const p of this.level.platforms) {
      if (!overlap(this.px, this.py, this.pw, this.ph, p.x, p.y, p.w, p.h)) continue;
      if (axis === 'x') {
        const canClingVertically = p.h >= 75 && p.kind !== 'bounce';
        if (this.vx > 0) {
          this.px = p.x - this.pw;
          if (canClingVertically && (mx > 0.1 || my < -0.25 || my > 0.25) && !this.onGround) {
            this.clingDir = 'right';
          }
        } else if (this.vx < 0) {
          this.px = p.x + p.w;
          if (canClingVertically && (mx < -0.1 || my < -0.25 || my > 0.25) && !this.onGround) {
            this.clingDir = 'left';
          }
        }
        this.vx = 0;
      } else {
        if (this.vy > 0) {
          this.py = p.y - this.ph;
          if (p.kind === 'bounce') {
            this.vy = -830;
            this.onGround = false;
            this.puffing = false;
            this.refillAir(true);
            this.bounceTier = 1;
            this.impulseSoftBody(0.68, -220);
            gameAudio.playBounce();
            this.spawnBurst(this.px + this.pw / 2, p.y, '#FFC93C', 10, true);
          } else {
            this.vy = 0;
            this.onGround = true;
          }
        } else if (this.vy < 0) {
          this.py = p.y + p.h;
          if ((p.kind === 'mucus' || p.kind === 'cell') && my < -0.2 && this.squeezing === 'none') {
            this.clingDir = 'top';
          }
          this.vy = 0;
        }
      }
    }
  }

  private updateEnemies(dt: number) {
    const pcx = this.px + this.pw / 2;
    const pBottom = this.py + this.ph;

    for (const e of this.level.enemies) {
      if (!e.alive) {
        if (e.defeatTimer > 0) e.defeatTimer = Math.max(0, e.defeatTimer - dt);
        continue;
      }

      if (e.kind === 'white_cell' || e.kind === 'microbe') {
        e.x += e.dir * e.speed * dt;
        if (e.x < e.minX) {
          e.x = e.minX;
          e.dir = 1;
        } else if (e.x > e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
        }
        if (this.level.mode === 'autoscroll') {
          e.y = e.baseY + Math.sin(this.time * 2.9 + e.x * 0.015) * (e.kind === 'microbe' ? 14 : 24);
        }

        // Globules blancs agressifs : tir horizontal régulier de bulles d'anticorps !
        if (e.kind === 'white_cell' && e.shoots && this.phase === 'playing') {
          const ecx = e.x + e.w / 2;
          const ecy = e.y + e.h / 2;
          const pcy = this.py + this.ph / 2;
          const inRange = Math.abs(pcx - ecx) < 560 && Math.abs(pcy - ecy) < 175;
          if (inRange) {
            e.shootCooldown = (e.shootCooldown ?? 1.5) - dt;
            if (e.shootCooldown <= 0.42 && e.shootCooldown > 0) {
              e.shootTelegraph = Math.min(1, (0.42 - e.shootCooldown) / 0.42);
              // Oriente légèrement son bec vers Gloop pendant le chargement
              if (Math.abs(pcx - ecx) > 16) e.dir = pcx < ecx ? -1 : 1;
            } else {
              e.shootTelegraph = 0;
            }
            if (e.shootCooldown <= 0) {
              const dir = pcx < ecx ? -1 : 1;
              e.dir = dir;
              this.spawnProjectile(ecx + dir * 24, ecy, dir * 230, 0);
              e.shootCooldown = e.shootInterval ?? 2.2;
              e.shootTelegraph = 0;
            }
          } else {
            e.shootTelegraph = 0;
            e.shootCooldown = Math.max(0.65, e.shootCooldown ?? 1.0);
          }
        }
      } else if (e.kind === 'lymphocyte') {
        e.x += e.dir * e.speed * dt;
        if (e.x < e.minX) {
          e.x = e.minX;
          e.dir = 1;
        } else if (e.x > e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
        }
        e.timer -= dt;
        if (e.y >= e.baseY && e.timer <= 0) {
          e.vy = -340;
          e.timer = 1.15;
        }
        e.vy += 1100 * dt;
        e.y += e.vy * dt;
        if (e.y > e.baseY) {
          e.y = e.baseY;
          e.vy = 0;
        }
      } else if (e.kind === 'lysosome') {
        if (e.state === 'idle') {
          e.timer -= dt;
          if (e.timer <= 0) {
            e.state = 'warn';
            e.timer = 0.45;
          }
        } else if (e.state === 'warn') {
          e.timer -= dt;
          if (e.timer <= 0) e.state = 'fall';
        } else if (e.state === 'fall') {
          e.y += e.speed * dt;
          if (e.y >= e.maxX) {
            e.y = e.maxX;
            e.state = 'rise';
            e.timer = 0.4;
          }
        } else if (e.state === 'rise') {
          if (e.timer > 0) e.timer -= dt;
          else {
            e.y -= 130 * dt;
            if (e.y <= e.baseY) {
              e.y = e.baseY;
              e.state = 'idle';
              e.timer = 0.85;
            }
          }
        }
      } else if (e.kind === 'helicobacter') {
        e.x += e.dir * e.speed * dt;
        if (e.x < e.minX) {
          e.x = e.minX;
          e.dir = 1;
        } else if (e.x > e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
        }
      } else if (e.kind === 'spore') {
        e.timer += dt;
        e.x += e.dir * e.speed * dt;
        if (e.x < e.minX) {
          e.x = e.minX;
          e.dir = 1;
        } else if (e.x > e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
        }
        e.y = e.baseY + Math.sin(e.timer * 3.1) * 26;
      } else if (e.kind === 'pepsin_blob') {
        e.x += e.dir * e.speed * dt;
        if (e.x < e.minX) {
          e.x = e.minX;
          e.dir = 1;
        } else if (e.x > e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
        }
        e.y = e.baseY + Math.sin(this.time * 2.5 + e.x * 0.02) * 18;
        if (e.shoots && this.phase === 'playing') {
          const ecx = e.x + e.w / 2;
          const ecy = e.y + e.h / 2;
          const pcy = this.py + this.ph / 2;
          const inRange = Math.abs(pcx - ecx) < 580 && Math.abs(pcy - ecy) < 200;
          if (inRange) {
            e.shootCooldown = (e.shootCooldown ?? 1.5) - dt;
            if (e.shootCooldown <= 0.42 && e.shootCooldown > 0) {
              e.shootTelegraph = Math.min(1, (0.42 - e.shootCooldown) / 0.42);
              if (Math.abs(pcx - ecx) > 16) e.dir = pcx < ecx ? -1 : 1;
            } else {
              e.shootTelegraph = 0;
            }
            if (e.shootCooldown <= 0) {
              const dir = pcx < ecx ? -1 : 1;
              e.dir = dir;
              this.spawnProjectile(ecx + dir * 24, ecy, dir * 245, 0, true);
              e.shootCooldown = e.shootInterval ?? 2.3;
              e.shootTelegraph = 0;
            }
          } else {
            e.shootTelegraph = 0;
            e.shootCooldown = Math.max(0.7, e.shootCooldown ?? 1.1);
          }
        }
      }

      if (
        this.phase === 'playing' &&
        !this.dialogue &&
        overlap(this.px, this.py, this.pw, this.ph, e.x, e.y, e.w, e.h)
      ) {
        if (e.kind === 'microbe') {
          e.alive = false;
          e.absorbed = true;
          e.defeatTimer = 0.25;
          this.microbesCount += 1;
          this.save.totalMicrobes += 1;
          this.microbeHealCounter += 1;
          this.swellBonus = 0.5;
          this.happyTimer = 0.6;
          gameAudio.playAbsorb();
          this.spawnBurst(e.x + e.w / 2, e.y + e.h / 2, '#FF9F43', 9);
          this.addFloatingText(e.x + e.w / 2, e.y - 6, 'MIAM !', '#FFD147');

          if (this.microbeHealCounter >= 5) {
            this.microbeHealCounter = 0;
            if (this.hp < this.maxHp) {
              this.hp += 1;
              gameAudio.playHeal();
              this.addFloatingText(pcx, this.py - 18, '+1 CŒUR !', '#5CE67A');
            }
          }
          this.hudDirty = true;
        } else if (
          (e.kind === 'white_cell' || e.kind === 'lymphocyte' || e.kind === 'helicobacter') &&
          this.vy > 0 &&
          pBottom - this.vy * dt <= e.y + 18
        ) {
          e.alive = false;
          e.absorbed = false;
          e.defeatTimer = 0.35;
          this.stompedCount += 1;
          this.comboCount += 1;
          this.refillAir(true);
          this.puffing = false;
          const holdJump =
            this.touch.jumpHeld ||
            this.keys.has('Space') ||
            this.keys.has('ArrowUp') ||
            this.keys.has('KeyW') ||
            this.keys.has('KeyZ');
          this.vy = holdJump ? -680 : -500;
          this.onGround = false;
          this.happyTimer = 0.5;
          this.shakeMag = 5;
          this.impulseSoftBody(0.75, -180);
          gameAudio.playStomp(this.comboCount);
          this.spawnBurst(e.x + e.w / 2, e.y + 10, '#FFFFFF', 10, true);
          this.addFloatingText(
            e.x + e.w / 2,
            e.y - 8,
            this.comboCount > 1 ? `BOING x${this.comboCount} !` : 'BOING !',
            '#5CE67A'
          );
          this.hudDirty = true;
        } else if (this.invuln <= 0) {
          this.vx = pcx < e.x + e.w / 2 ? -270 : 270;
          this.vy = -380;
          if (e.kind === 'spore' && !this.poisoned) {
            this.poisoned = true;
            this.poisonTimer = this.poisonInterval;
            gameAudio.playPoison();
            this.spawnBurst(pcx, this.py + this.ph / 2, '#A855F7', 14, true);
            this.addFloatingText(pcx, this.py - 20, 'EMPOISONNÉ !', '#C084FC');
          }
          this.damageOrRespawn(
            e.kind === 'spore'
              ? 'Spore toxique ! Trouve vite un antidote pour guérir !'
              : e.kind === 'pepsin_blob'
              ? 'Un blob de pepsine acide !'
              : e.kind === 'helicobacter'
              ? 'Aïe ! Une bactérie spirale très rapide !'
              : e.kind === 'lysosome'
              ? 'Aïe ! Une enzyme tombante m’a frôlé !'
              : 'Ouille ! Ce globule blanc est coriace !'
          );
        }
      }
    }
  }

  private spawnProjectile(x: number, y: number, vx: number, vy: number, toxic = false) {
    this.projSeq += 1;
    this.projectiles.push({
      id: `proj-${this.projSeq}`,
      x,
      y,
      vx,
      vy,
      r: toxic ? 10 : 9,
      life: 3.1,
      maxLife: 3.1,
      color: toxic ? '#A3E635' : '#FF5D73',
      toxic,
    });
    gameAudio.playShoot();
    this.spawnBurst(x, y, toxic ? '#C084FC' : '#FF8DA1', 4);
  }

  private updateProjectiles(dt: number) {
    const pcx = this.px + this.pw / 2;
    const projectiles = this.projectiles;
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      if (!pr) continue;
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.life <= 0 || pr.x < -40 || pr.x > this.level.width + 40) {
        projectiles.splice(i, 1);
        continue;
      }

      let hitWall = false;
      for (const plat of this.level.platforms) {
        if (plat.kind === 'bounce') continue;
        if (
          pr.x + pr.r > plat.x &&
          pr.x - pr.r < plat.x + plat.w &&
          pr.y + pr.r > plat.y &&
          pr.y - pr.r < plat.y + plat.h
        ) {
          hitWall = true;
          break;
        }
      }
      if (hitWall) {
        this.spawnBurst(pr.x, pr.y, pr.toxic ? '#A3E635' : '#FF8DA1', 5);
        projectiles.splice(i, 1);
        continue;
      }

      if (
        this.phase === 'playing' &&
        !this.dialogue &&
        this.invuln <= 0 &&
        overlap(this.px, this.py, this.pw, this.ph, pr.x - pr.r * 0.75, pr.y - pr.r * 0.75, pr.r * 1.5, pr.r * 1.5)
      ) {
        this.spawnBurst(pr.x, pr.y, pr.toxic ? '#C084FC' : '#FF5D73', 8);
        const wasToxic = Boolean(pr.toxic);
        projectiles.splice(i, 1);
        if (wasToxic && !this.poisoned && this.acidShieldTime <= 0) {
          this.poisoned = true;
          this.poisonTimer = this.poisonInterval;
          gameAudio.playPoison();
          this.addFloatingText(pcx, this.py - 20, 'EMPOISONNÉ !', '#C084FC');
        }
        this.vx = pcx < pr.x ? -240 : 240;
        this.vy = -310;
        this.damageOrRespawn(
          wasToxic ? 'Bulle acide toxique ! Trouve un antidote !' : "Aïe ! Une bulle d'anticorps !"
        );
        if (this.projectiles !== projectiles) return;
      }
    }
  }

  private handleLifeLoss() {
    if (this.lives > 1) {
      this.lives -= 1;
      gameAudio.playLoseLife();
      this.showToast(
        '-1 vie',
        `Il te reste ${this.lives} ${this.lives > 1 ? 'vies' : 'vie'}.`,
        '#E8486B'
      );
      this.respawnCheckpoint();
    } else {
      this.lives = 0;
      this.hp = 0;
      this.phase = 'game_over';
      this.puffing = false;
      this.poisoned = false;
      this.poisonTimer = 0;
      this.acidShieldTime = 0;
      this.projectiles = [];
      this.dialogue = null;
      this.thoughtBubble = null;
      gameAudio.playGameOver();
      this.pushHud(true);
    }
  }

  private damageOrRespawn(thought: string) {
    if (this.invuln > 0) return;
    this.hp -= 1;
    this.invuln = 1.25;
    this.hurtTimer = 0.5;
    this.puffing = false;
    this.shakeMag = 9;
    gameAudio.playHurt();
    this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#FF8DA1', 12);
    this.showThought(thought);

    if (this.hp <= 0) {
      this.handleLifeLoss();
      return;
    }
    if (this.py > this.level.pitY) {
      this.px = this.spawnX;
      this.py = this.spawnY;
      this.vx = 0;
      this.vy = 0;
      this.air = 1;
      this.initVertices();
    }
    this.hudDirty = true;
  }

  private impulseSoftBody(xBias: number, vyImpulse: number) {
    for (let i = 0; i < this.vertices.length; i++) {
      const a = (i / this.vertices.length) * Math.PI * 2;
      this.vertices[i].vx += Math.cos(a) * 140 * xBias;
      this.vertices[i].vy += Math.sin(a) * vyImpulse;
    }
  }

  private updateSoftBody(dt: number) {
    const cx = this.px + this.pw / 2;
    const cy = this.py + this.ph / 2;
    const swell = 1 + this.swellBonus * 0.28;

    let rx = 21 * swell;
    let ry = 18 * swell;
    if (this.puddle || this.squeezing === 'horizontal') {
      rx = 31 * swell;
      ry = 11.5;
    } else if (this.squeezing === 'vertical') {
      rx = 12;
      ry = 27 * swell;
    } else if (this.puffing) {
      // Gonflé comme un ballon façon Kirby !
      const breathe = 1 + Math.sin(this.time * 9) * 0.05;
      rx = 26 * breathe * swell;
      ry = 23.5 * breathe * swell;
    } else if (this.clingDir === 'left' || this.clingDir === 'right') {
      // Légèrement aplati contre la paroi
      rx = 17;
      ry = 22.5;
    } else if (!this.onGround && Math.abs(this.vy) > 120) {
      const stretch = Math.min(0.28, Math.abs(this.vy) / 1800);
      rx *= 1 - stretch * 0.55;
      ry *= 1 + stretch;
    }

    const stiffness = 240;
    const damping = 14.5;

    for (let i = 0; i < this.vertices.length; i++) {
      const v = this.vertices[i];
      const a = (i / this.vertices.length) * Math.PI * 2;
      const wobble = Math.sin(this.time * 6 + i * 1.4) * (this.puffing ? 2.1 : this.onGround ? 1.1 : 1.5);
      const tx = cx + Math.cos(a) * (rx + wobble) - this.vx * 0.012 * Math.sin(a);
      const ty = cy + Math.sin(a) * (ry + wobble * 0.7);

      const fx = (tx - v.x) * stiffness;
      const fy = (ty - v.y) * stiffness;
      v.vx += (fx - v.vx * damping) * dt;
      v.vy += (fy - v.vy * damping) * dt;
      v.x += v.vx * dt;
      v.y += v.vy * dt;

      if (v.y > this.py + this.ph + 1) {
        v.y = this.py + this.ph + 1;
        v.vy = 0;
      }
      if (this.squeezing === 'horizontal' && v.y < this.py - 1) {
        v.y = this.py - 1;
        v.vy = 0;
      }
      if (this.squeezing === 'vertical') {
        if (v.x < this.px - 1) {
          v.x = this.px - 1;
          v.vx = 0;
        }
        if (v.x > this.px + this.pw + 1) {
          v.x = this.px + this.pw + 1;
          v.vx = 0;
        }
      }
    }
  }

  private updateInteractions() {
    const cx = this.px + this.pw / 2;
    const cy = this.py + this.ph / 2;
    let best: typeof this.nearbyTarget = null;
    let bestDist = 78;

    for (const npc of this.level.npcs) {
      const d = Math.hypot(cx - npc.x, cy - (npc.y - 26));
      if (d < bestDist) {
        bestDist = d;
        best = {kind: 'npc', id: npc.id, x: npc.x, y: npc.y - 78, label: `Parler à ${npc.name}`};
      }
    }
    for (const sign of this.level.signs) {
      const d = Math.hypot(cx - sign.x, cy - (sign.y - 40));
      if (d < bestDist) {
        bestDist = d;
        best = {kind: 'sign', id: sign.id, x: sign.x, y: sign.y - 88, label: `Lire : ${sign.title}`};
      }
    }

    if (best?.id !== this.nearbyTarget?.id || best?.kind !== this.nearbyTarget?.kind) {
      this.nearbyTarget = best;
      this.hudDirty = true;
    }

    const interactNow = this.touch.interactPressed || this.keyInteractQueued;
    this.touch.interactPressed = false;
    this.keyInteractQueued = false;

    if (interactNow && best && !this.dialogue) {
      if (best.kind === 'npc') {
        const npc = this.level.npcs.find((n) => n.id === best.id);
        if (npc) {
          const already =
            this.save.talkedNpcs.includes(npc.id) ||
            Boolean(npc.grantsPlasmaShield && this.save.hasPlasmaShield);
          gameAudio.playTalkBlip(1.08);
          this.dialogue = {
            speaker: npc.name,
            speakerKind: 'npc',
            accent: npc.color,
            lines: splitIntoComicChunks(already ? npc.linesAfter : npc.linesBefore),
            index: 0,
            npcId: npc.id,
            grantsPlasmaShield: already ? undefined : npc.grantsPlasmaShield,
            anchor: this.worldToScreen(npc.x, npc.y - 68),
          };
          this.pushHud(true);
        }
      } else {
        const sign = this.level.signs.find((s) => s.id === best.id);
        if (sign) {
          gameAudio.playTalkBlip(0.86);
          this.dialogue = {
            speaker: sign.title,
            speakerKind: 'sign',
            accent: sign.color,
            lines: splitIntoComicChunks([sign.summary, `Le saviez-vous ? ${sign.funFact}`]),
            index: 0,
            signId: sign.id,
            anchor: this.worldToScreen(sign.x, sign.y - 82),
          };
          this.pushHud(true);
        }
      }
    }
  }

  private worldToScreen(wx: number, wy: number): BubbleAnchor {
    return {
      x: Math.round(wx - this.camX),
      y: Math.round(wy - this.camY),
    };
  }

  private getDialogueAnchor(d: ActiveDialogue): BubbleAnchor {
    if (d.speakerKind === 'npc' && d.npcId) {
      const npc = this.level.npcs.find((n) => n.id === d.npcId);
      if (npc) return this.worldToScreen(npc.x, npc.y - 68);
    }
    if (d.speakerKind === 'sign' && d.signId) {
      const sign = this.level.signs.find((s) => s.id === d.signId);
      if (sign) return this.worldToScreen(sign.x, sign.y - 82);
    }
    return this.worldToScreen(this.px + this.pw / 2, this.py - 14);
  }

  private triggerLevelFinish() {
    const kind = this.level.finishKind ?? 'dna';
    if (kind === 'dna') {
      this.startDnaCapture();
    } else if (kind === 'bolus_trap') {
      this.startBolusTrap();
    } else {
      this.finishReached = true;
      gameAudio.playPortal();
      this.completeLevel();
    }
  }

  private startBolusTrap() {
    this.finishReached = true;
    this.phase = 'bolus_trap';
    this.bolusTrapTimer = 0;
    this.puffing = false;
    this.dialogue = null;
    this.thoughtBubble = null;
    this.invuln = 3;
    this.vx = 0;
    this.vy = 0;
    this.hurtTimer = 1.6;
    this.projectiles = [];
    this.shakeMag = 10;
    gameAudio.playTrap();
    this.spawnBurst(this.px + this.pw / 2, this.py + this.ph / 2, '#FCD34D', 24, true);
    this.addFloatingText(this.px + this.pw / 2, this.py - 40, 'PIÈGE !', '#FFD147');
    this.pushHud(true);
  }

  private updateBolusTrap(dt: number) {
    this.bolusTrapTimer += dt;
    this.shakeMag = Math.max(this.shakeMag, 4 + Math.sin(this.time * 28) * 3);
    if (Math.random() < 0.35) {
      this.particles.push({
        x: this.px + (Math.random() - 0.5) * 180,
        y: this.py + (Math.random() - 0.5) * 180,
        vx: (this.px - (this.px + (Math.random() - 0.5) * 120)) * 0.4,
        vy: -30 + Math.random() * 60,
        r: 7 + Math.random() * 7,
        color: Math.random() < 0.5 ? '#D97706' : '#FCD34D',
        life: 0.55,
        maxLife: 0.55,
        gravity: 90,
      });
    }
    if (this.bolusTrapTimer >= this.bolusTrapDuration) {
      this.completeLevel();
    }
  }

  private startDnaCapture() {
    this.finishReached = true;
    this.phase = 'capturing_dna';
    this.dnaCaptureTimer = 0;
    this.puffing = false;
    this.dialogue = null;
    this.thoughtBubble = null;
    this.invuln = 3;
    this.vx = 0;
    this.vy = 0;
    this.happyTimer = 2.0;
    this.projectiles = [];
    this.shakeMag = 6;
    gameAudio.playDnaAbsorb();
    this.spawnBurst(this.level.finishX, this.level.finishY - 82, '#C084FC', 22, true);
    this.spawnBurst(this.level.finishX, this.level.finishY - 82, '#FFD147', 16);
    this.addFloatingText(this.level.finishX, this.level.finishY - 170, 'ADN DÉTECTÉ !', '#FFD147');
    this.pushHud(true);
  }

  private updateDnaCapture(dt: number) {
    this.dnaCaptureTimer += dt;
    const t = Math.min(1, this.dnaCaptureTimer / this.dnaCaptureDuration);
    const offsetY = this.level.mode === 'maze' ? 0 : 82;
    const targetX = this.level.finishX - this.pw / 2;
    const targetY = this.level.finishY - offsetY - this.ph / 2;
    this.px += (targetX - this.px) * Math.min(1, dt * 6.5);
    this.py += (targetY - this.py) * Math.min(1, dt * 6.5);
    this.swellBonus = Math.sin(t * Math.PI) * 0.65;

    if (Math.random() < 0.48) {
      this.particles.push({
        x: this.level.finishX + (Math.random() - 0.5) * 90,
        y: this.level.finishY - 82 + (Math.random() - 0.5) * 90,
        vx: (Math.random() - 0.5) * 60,
        vy: -50 - Math.random() * 60,
        r: 4 + Math.random() * 4,
        color: Math.random() < 0.5 ? '#FFD147' : '#4DD0C4',
        life: 0.45,
        maxLife: 0.45,
        gravity: -40,
      });
    }

    if (this.dnaCaptureTimer >= this.dnaCaptureDuration) {
      this.completeLevel();
    }
  }

  private completeLevel() {
    this.phase = 'level_complete';
    const kind = this.level.finishKind ?? 'dna';
    if (kind === 'dna' || kind === 'bolus_exit') {
      gameAudio.playFinish();
    }
    this.spawnBurst(this.level.finishX, this.level.finishY - 68, '#5CE67A', 24, true);
    this.spawnBurst(this.level.finishX, this.level.finishY - 68, '#FFD147', 24);

    const rec = this.save.levels[this.level.id];
    rec.completed = true;
    if (kind === 'dna') {
      rec.dnaCaptured = true;
      this.lives = Math.min(this.maxLives, this.lives + 1);
      this.hp = this.maxHp;
      this.addFloatingText(this.level.finishX, this.level.finishY - 140, '+1 VIE !', '#5CE67A');
    }
    const t = Math.round(this.elapsedSeconds);
    if (rec.bestTime === null || t < rec.bestTime) rec.bestTime = t;
    for (const id of this.giftsCollectedIds) {
      if (!rec.gifts.includes(id)) rec.gifts.push(id);
    }
    writeSave(this.save);
    this.pushHud(true);
  }

  private updateCamera(dt: number) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (this.level.mode === 'maze') {
      const tx =
        this.level.width <= vw
          ? (this.level.width - vw) * 0.5
          : this.clamp(this.px + this.pw / 2 - vw * 0.5, 0, this.level.width - vw);
      const ty =
        this.level.height <= vh
          ? (this.level.height - vh) * 0.5
          : this.clamp(this.py + this.ph / 2 - vh * 0.5, 0, this.level.height - vh);
      this.camX += (tx - this.camX) * Math.min(1, dt * 7);
      this.camY += (ty - this.camY) * Math.min(1, dt * 7);
      return;
    }
    if (this.level.mode === 'autoscroll') {
      const ty = this.clamp((this.level.height - vh) * 0.5, 0, Math.max(0, this.level.height - vh));
      this.camY += (ty - this.camY) * Math.min(1, dt * 4.5);
      return;
    }
    if (this.level.isVertical) {
      const tx = this.clamp(
        this.px + this.pw / 2 - vw * 0.5,
        0,
        Math.max(0, this.level.width - vw)
      );
      const ty = this.clamp(
        this.py + this.ph / 2 - vh * 0.62,
        0,
        Math.max(0, this.level.height - vh)
      );
      this.camX += (tx - this.camX) * Math.min(1, dt * 5.2);
      this.camY += (ty - this.camY) * Math.min(1, dt * 6.5);
      return;
    }
    const lookAhead = this.phase === 'capturing_dna' ? 0 : this.facing > 0 ? Math.min(180, vw * 0.16) : -Math.min(70, vw * 0.06);
    const tx = this.clamp(
      this.px + this.pw / 2 + lookAhead - vw * 0.42,
      0,
      Math.max(0, this.level.width - vw)
    );
    const ty = this.clamp(
      this.py + this.ph / 2 - vh * 0.56,
      0,
      Math.max(0, this.level.height - vh)
    );
    this.camX += (tx - this.camX) * Math.min(1, dt * 6.5);
    this.camY += (ty - this.camY) * Math.min(1, dt * 5.2);
  }

  private showThought(text: string) {
    this.thoughtBubble = {text, ttl: 4.5};
    this.hudDirty = true;
  }

  private showToast(title: string, subtitle: string, accent: string) {
    this.toastSeq += 1;
    this.toast = {id: this.toastSeq, title, subtitle, accent};
    this.toastTimer = 3.5;
    this.hudDirty = true;
  }

  private addFloatingText(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({x, y, text, color, life: 0.95, maxLife: 0.95});
  }

  private spawnBurst(x: number, y: number, color: string, count: number, ring = false) {
    if (ring) {
      this.particles.push({
        x,
        y,
        vx: 0,
        vy: 0,
        r: 24,
        color,
        life: 0.42,
        maxLife: 0.42,
        gravity: 0,
        ring: true,
      });
    }
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        r: 4 + Math.random() * 5.5,
        color,
        life: 0.35 + Math.random() * 0.32,
        maxLife: 0.67,
        gravity: 420,
      });
    }
  }

  private render() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const shakeX = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag : 0;
    const shakeY = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag : 0;

    renderCellularLevel(this.ctx, vw, vh, {
      level: this.level,
      player: {
        cx: this.px + this.pw / 2,
        cy: this.py + this.ph / 2,
        rx: this.pw / 2,
        ry: this.ph / 2,
        vx: this.vx,
        vy: this.vy,
        facing: this.facing,
        puddle: this.puddle,
        puffing: this.puffing,
        air: this.air,
        squeezing: this.squeezing,
        clingDir: this.clingDir,
        hasPlasmaShield: this.save.hasPlasmaShield,
        acidShieldRatio: this.acidShieldTime / this.acidShieldMax,
        poisoned: this.poisoned,
        onSaliva: this.onSaliva,
        paralyzed: this.paralyzedTimer > 0,
        slowed: this.slowMalusTimer > 0,
        reversed: this.reverseMalusTimer > 0,
        invuln: this.invuln,
        hurtTimer: this.hurtTimer,
        happyTimer: this.happyTimer,
        swellBonus: this.swellBonus,
        vertices: this.vertices,
      },
      cameraX: this.camX,
      cameraY: this.camY,
      time: this.time,
      particles: this.particles,
      projectiles: this.projectiles,
      activeCheckpointId: this.checkpointId,
      shakeX,
      shakeY,
      finishReached: this.finishReached,
      dnaCaptureProgress:
        this.phase === 'capturing_dna'
          ? Math.min(1, this.dnaCaptureTimer / this.dnaCaptureDuration)
          : this.phase === 'level_complete'
          ? 1
          : 0,
      bolusTrapProgress:
        this.phase === 'bolus_trap'
          ? Math.min(1, this.bolusTrapTimer / this.bolusTrapDuration)
          : 0,
      nearbyPrompt:
        this.phase === 'playing' && !this.dialogue && this.nearbyTarget
          ? {
              x: this.nearbyTarget.x,
              y: this.nearbyTarget.y,
              text: this.nearbyTarget.label,
              color: this.nearbyTarget.kind === 'npc' ? '#5CE67A' : '#4DD0C4',
            }
          : null,
      floatingTexts: this.floatingTexts,
      hidePlayer: this.phase === 'title',
    });
  }

  private pushHud(force: boolean) {
    const now = performance.now();
    if (!force && !this.hudDirty && now - this.lastHudPush < 120) return;
    this.lastHudPush = now;
    this.hudDirty = false;

    const progress = this.level.isVertical
      ? this.clamp(
          (this.level.spawn.y - this.py) / Math.max(1, this.level.spawn.y - this.level.finishY),
          0,
          1
        )
      : this.clamp(
          (this.px - this.level.spawn.x) / Math.max(1, this.level.finishX - this.level.spawn.x),
          0,
          1
        );
    const hasNextLevel =
      this.level.organId === 'stomach'
        ? STOMACH_LEVEL_ORDER.indexOf(this.level.id) < STOMACH_LEVEL_ORDER.length - 1
        : this.level.organId === 'esophagus'
        ? ESOPHAGUS_LEVEL_ORDER.indexOf(this.level.id) < ESOPHAGUS_LEVEL_ORDER.length - 1
        : MOUTH_LEVEL_ORDER.indexOf(this.level.id) < MOUTH_LEVEL_ORDER.length - 1;
    const dnaCount = MOUTH_LEVEL_ORDER.filter((id) => this.save.levels[id]?.dnaCaptured).length;
    const totalDna = MOUTH_LEVEL_ORDER.length;
    const esophagusDoneCount = ESOPHAGUS_LEVEL_ORDER.filter((id) => this.save.levels[id]?.completed).length;
    const esophagusTotalCount = ESOPHAGUS_LEVEL_ORDER.length;
    const stomachDoneCount = STOMACH_LEVEL_ORDER.filter((id) => this.save.levels[id]?.completed).length;
    const stomachTotalCount = STOMACH_LEVEL_ORDER.length;
    const dnaCaptureProgress =
      this.phase === 'capturing_dna'
        ? Math.min(1, this.dnaCaptureTimer / this.dnaCaptureDuration)
        : this.phase === 'level_complete'
        ? 1
        : 0;
    const bolusTrapProgress =
      this.phase === 'bolus_trap'
        ? Math.min(1, this.bolusTrapTimer / this.bolusTrapDuration)
        : 0;

    this.onHud({
      phase: this.phase,
      organId: this.level.organId,
      levelId: this.level.id,
      levelMode: this.level.mode ?? 'platformer',
      finishKind: this.level.finishKind ?? 'dna',
      scrollSpeed: this.level.scrollSpeed ?? 0,
      worldLabel: this.level.worldLabel,
      levelIndex: this.level.index,
      levelTitle: this.level.title,
      levelSubtitle: this.level.subtitle,
      progress,
      lives: this.lives,
      maxLives: this.maxLives,
      hp: this.hp,
      maxHp: this.maxHp,
      onSaliva: this.onSaliva,
      puddleActive: this.puddle || this.squeezing === 'horizontal',
      puffing: this.puffing,
      air: this.air,
      airRefillFlash: this.airRefillFlash,
      acidShieldTime: this.acidShieldTime,
      acidShieldMax: this.acidShieldMax,
      poisoned: this.poisoned,
      poisonTimer: this.poisonTimer,
      paralyzedTimer: this.paralyzedTimer,
      slowMalusTimer: this.slowMalusTimer,
      reverseMalusTimer: this.reverseMalusTimer,
      clinging: this.clingDir !== 'none',
      bounceTier: this.bounceTier,
      hasPlasmaShield: this.save.hasPlasmaShield,
      pearlsCount: this.pearlsCount,
      totalPearls: this.level.pearls.length,
      giftsCollected: [...this.giftsCollectedKinds],
      levelGifts: this.level.gifts.map((g) => ({
        id: g.id,
        kind: g.kind,
        label: g.label,
        color: g.color,
        collected: g.collected,
      })),
      microbesCount: this.microbesCount,
      stompedCount: this.stompedCount,
      comboCount: this.comboCount,
      elapsedSeconds: Math.round(this.elapsedSeconds),
      dnaCount,
      totalDna,
      esophagusDoneCount,
      esophagusTotalCount,
      stomachDoneCount,
      stomachTotalCount,
      dnaCaptureProgress,
      bolusTrapProgress,
      interactHint: this.nearbyTarget
        ? {kind: this.nearbyTarget.kind, label: this.nearbyTarget.label}
        : null,
      dialogue: this.dialogue
        ? {...this.dialogue, anchor: this.getDialogueAnchor(this.dialogue)}
        : null,
      thoughtBubble: this.thoughtBubble
        ? {
            ...this.thoughtBubble,
            anchor: this.worldToScreen(this.px + this.pw / 2, this.py - 12),
          }
        : null,
      toast: this.toast ? {...this.toast} : null,
      readSigns: [...this.save.readSigns],
      allCollectedGifts: [...this.save.collectedGifts],
      levelsMeta: this.save.levels,
      muted: this.save.muted,
      showTouchControls: this.showTouchControls,
      hasNextLevel,
    });
  }

  private clamp(v: number, min: number, max: number) {
    return Math.max(min, Math.min(max, v));
  }
}
