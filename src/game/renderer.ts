import type {
  AcidPool,
  AnatomySign,
  BacteriaNPC,
  BioGift,
  BiomassPearl,
  Checkpoint,
  Crusher,
  DnaShard,
  ElectricHazard,
  Enemy,
  LevelDef,
  LevelTheme,
  MalusItem,
  MazeDef,
  MovingTooth,
  PickupItem,
  PlasmaCurrent,
  Platform,
  Projectile,
  SalivaZone,
} from './types';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  ring?: boolean;
}

export interface SoftVertex {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface PlayerRenderState {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  vx: number;
  vy: number;
  facing: number;
  puddle: boolean;
  puffing: boolean;
  air: number;
  squeezing: 'none' | 'horizontal' | 'vertical';
  clingDir: 'none' | 'left' | 'right' | 'top';
  hasPlasmaShield: boolean;
  acidShieldRatio: number;
  poisoned: boolean;
  paralyzed: boolean;
  slowed: boolean;
  reversed: boolean;
  onSaliva: boolean;
  invuln: number;
  hurtTimer: number;
  happyTimer: number;
  swellBonus: number;
  vertices: SoftVertex[];
}

export interface RenderState {
  level: LevelDef;
  player: PlayerRenderState;
  cameraX: number;
  cameraY: number;
  time: number;
  particles: Particle[];
  projectiles: Projectile[];
  activeCheckpointId: string | null;
  shakeX: number;
  shakeY: number;
  finishReached: boolean;
  dnaCaptureProgress: number; // 0..1 animation d'absorption dans le noyau
  bolusTrapProgress: number; // 0..1 piège du bol alimentaire à la fin de 2-3
  nearbyPrompt: {x: number; y: number; text: string; color: string} | null;
  floatingTexts: Array<{x: number; y: number; text: string; color: string; life: number; maxLife: number}>;
  hidePlayer?: boolean;
}

const INK = '#2A1123';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function hash01(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Réseau de vaisseaux sanguins en parallaxe : paroi, lumière et globules rouges
function drawVesselNetwork(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  state: RenderState
) {
  const vessels = [
    {y: vh * 0.24, amp: 26, len: 420, thick: 26, speed: 46, offset: 0},
    {y: vh * 0.52, amp: 34, len: 520, thick: 34, speed: 70, offset: 130},
    {y: vh * 0.8, amp: 22, len: 380, thick: 22, speed: 56, offset: 260},
  ];
  const px = state.cameraX * 0.28;
  for (const v of vessels) {
    const shift = px + v.offset;
    const waveY = (x: number) => v.y + Math.sin(((x + shift) / v.len) * Math.PI * 2) * v.amp;
    ctx.beginPath();
    for (let x = -80; x <= vw + 80; x += 24) {
      const y = waveY(x);
      if (x === -80) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineCap = 'round';
    ctx.lineWidth = v.thick + 10;
    ctx.strokeStyle = 'rgba(150, 48, 88, 0.16)';
    ctx.stroke();
    ctx.lineWidth = v.thick;
    ctx.strokeStyle = 'rgba(255, 214, 205, 0.30)';
    ctx.stroke();
    const count = Math.ceil(vw / 150) + 2;
    for (let k = 0; k < count; k++) {
      const span = vw + 300;
      const x = ((((k * 150 + state.time * v.speed - px * 1.4 + v.offset) % span) + span) % span) - 150;
      const y = waveY(x);
      const slope = (Math.cos(((x + shift) / v.len) * Math.PI * 2) * v.amp * Math.PI * 2) / v.len;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan(slope));
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(224, 92, 110, 0.35)';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 3.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(150, 48, 88, 0.25)';
      ctx.fill();
      ctx.restore();
    }
  }
}

export function renderCellularLevel(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  state: RenderState
) {
  const {level, player, time, particles, floatingTexts} = state;
  const theme = level.theme;

  // 1. Fond thématique (Monde 1 : La Bouche · Monde 2 : L'Œsophage & Bol alimentaire)
  const bg = ctx.createLinearGradient(0, 0, 0, vh);
  if (theme === 'teeth') {
    bg.addColorStop(0, '#FFF6EC');
    bg.addColorStop(0.55, '#FFE0CF');
    bg.addColorStop(1, '#F2A9A8');
  } else if (theme === 'tongue') {
    bg.addColorStop(0, '#FFADC3');
    bg.addColorStop(0.55, '#DF6487');
    bg.addColorStop(1, '#98315A');
  } else if (theme === 'esophagus_tube') {
    bg.addColorStop(0, '#FFC4A3');
    bg.addColorStop(0.5, '#E47B73');
    bg.addColorStop(1, '#9C3E57');
  } else if (theme === 'esophagus_rapids') {
    bg.addColorStop(0, '#FF9E80');
    bg.addColorStop(0.5, '#D45769');
    bg.addColorStop(1, '#7A244A');
  } else if (theme === 'esophagus_torrent') {
    bg.addColorStop(0, '#EC6E82');
    bg.addColorStop(0.5, '#AD305B');
    bg.addColorStop(1, '#51173C');
  } else if (theme === 'food_bolus') {
    bg.addColorStop(0, '#F5CB7A');
    bg.addColorStop(0.55, '#C98A3A');
    bg.addColorStop(1, '#7A471B');
  } else if (theme === 'stomach_acid') {
    bg.addColorStop(0, '#6B2F52');
    bg.addColorStop(0.55, '#422242');
    bg.addColorStop(1, '#263A24');
  } else if (theme === 'stomach_lakes') {
    bg.addColorStop(0, '#5B3A4E');
    bg.addColorStop(0.55, '#354534');
    bg.addColorStop(1, '#285225');
  } else if (theme === 'stomach_foundry') {
    bg.addColorStop(0, '#5C3828');
    bg.addColorStop(0.55, '#3E2522');
    bg.addColorStop(1, '#271A1A');
  } else if (theme === 'stomach_toxic') {
    bg.addColorStop(0, '#4A245E');
    bg.addColorStop(0.55, '#2E2A4A');
    bg.addColorStop(1, '#1E3A2F');
  } else if (theme === 'stomach_well') {
    bg.addColorStop(0, '#3D4F38');
    bg.addColorStop(0.5, '#3A2C4A');
    bg.addColorStop(1, '#223320');
  } else if (theme === 'stomach_rapids') {
    bg.addColorStop(0, '#78423A');
    bg.addColorStop(0.5, '#453A36');
    bg.addColorStop(1, '#294A22');
  } else if (theme === 'stomach_boss') {
    bg.addColorStop(0, '#4A1F38');
    bg.addColorStop(0.5, '#2F2E28');
    bg.addColorStop(1, '#1E3D1C');
  } else {
    bg.addColorStop(0, '#E86A7F');
    bg.addColorStop(0.55, '#B23859');
    bg.addColorStop(1, '#5F1A3B');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, vw, vh);

  // 2. Parallaxe
  ctx.save();
  if (theme === 'teeth') {
    // Rayons de lumière diffus venant du haut (plan céleste)
    for (let i = 0; i < 5; i++) {
      const rx = (((i * 330 - state.cameraX * 0.05) % (vw + 400)) + (vw + 400)) % (vw + 400) - 200;
      const sway = Math.sin(time * 0.25 + i * 1.7) * 30;
      ctx.beginPath();
      ctx.moveTo(rx + sway, -40);
      ctx.lineTo(rx + 90 + sway, -40);
      ctx.lineTo(rx + 260 + sway * 2, vh * 0.85);
      ctx.lineTo(rx + 60 + sway * 2, vh * 0.85);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 251, 235, 0.14)';
      ctx.fill();
    }
    // Plan lointain : mur de tissu cellulaire (membranes, noyaux, organites)
    const farPx = -state.cameraX * 0.12;
    const cw = 196;
    const ch = 152;
    const cols = Math.ceil(vw / cw) + 3;
    const rows = Math.ceil(vh / ch) + 2;
    for (let row = -1; row < rows; row++) {
      for (let col = -1; col < cols; col++) {
        const seed = col * 31 + row * 17;
        const jx = (hash01(seed) - 0.5) * 26;
        const jy = (hash01(seed + 7) - 0.5) * 22;
        const cx = farPx + col * cw + cw / 2 + jx + (row % 2) * cw * 0.5;
        const cy = row * ch + ch / 2 + jy;
        const rx = cw * (0.36 + hash01(seed + 3) * 0.08);
        const ry = ch * (0.34 + hash01(seed + 5) * 0.08);
        ctx.save();
        ctx.translate(cx, cy);
        blobPath(ctx, rx, ry, hash01(seed + 9) * 6.28, 8);
        ctx.fillStyle = 'rgba(255, 241, 230, 0.32)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(194, 85, 112, 0.12)';
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(rx * 0.18, ry * 0.1, rx * 0.34, ry * 0.3, 0.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(194, 85, 112, 0.10)';
        ctx.fill();
        for (let k = 0; k < 2; k++) {
          const a = hash01(seed + 11 + k) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(
            Math.cos(a) * rx * 0.55,
            Math.sin(a) * ry * 0.55,
            4 + hash01(seed + 13 + k) * 3,
            0,
            Math.PI * 2
          );
          ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.fill();
        }
        ctx.restore();
      }
    }
    // Réseau de vaisseaux sanguins avec globules rouges en circulation
    drawVesselNetwork(ctx, vw, vh, state);
    // Organites flottants : mitochondries et vésicules
    for (let i = 0; i < 8; i++) {
      const ox =
        ((((i * 263 - state.cameraX * 0.34 + time * 8) % (vw + 200)) + (vw + 200)) %
          (vw + 200)) -
        100;
      const oy = 90 + ((i * 149) % Math.max(160, vh - 200)) + Math.sin(time * 0.6 + i * 2) * 12;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(Math.sin(time * 0.4 + i) * 0.5 + i);
      if (i % 3 === 0) {
        // Vésicule
        ctx.beginPath();
        ctx.arc(0, 0, 9 + (i % 2) * 3, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(194, 85, 112, 0.16)';
        ctx.stroke();
      } else {
        // Mitochondrie : corps en haricot avec crêtes
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 214, 165, 0.35)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(194, 120, 85, 0.25)';
        ctx.stroke();
        ctx.beginPath();
        for (let k = -2; k <= 2; k++) {
          ctx.moveTo(k * 6 - 2, -6);
          ctx.quadraticCurveTo(k * 6 + 3, 0, k * 6 - 2, 6);
        }
        ctx.strokeStyle = 'rgba(194, 120, 85, 0.3)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
    }
  } else if (theme === 'tongue') {
    const px = -state.cameraX * 0.18;
    for (let i = -1; i < 11; i++) {
      const cx = px + i * 230;
      const cy = 260 + (i % 2) * 110 + Math.sin(time * 0.9 + i) * 10;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 128, 76, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 202, 218, 0.2)';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, cy - 22, 46, 22, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fill();
    }
    for (let i = 0; i < 12; i++) {
      const rx =
        ((i * 210 + px * 1.3 + time * (18 + (i % 3) * 8)) % (vw + 180) + (vw + 180)) % (vw + 180) -
        90;
      const ry = (i * 79) % (vh - 100) + 50 + Math.sin(time * 1.8 + i) * 12;
      ctx.beginPath();
      ctx.arc(rx, ry, 10 + (i % 3) * 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(110, 231, 224, 0.28)';
      ctx.fill();
    }
  } else if (
    theme === 'esophagus_tube' ||
    theme === 'esophagus_rapids' ||
    theme === 'esophagus_torrent'
  ) {
    // Anneaux musculaires de péristaltisme + filets de courant rapides !
    const speedMult = theme === 'esophagus_torrent' ? 2.1 : theme === 'esophagus_rapids' ? 1.5 : 1;
    const px = -((state.cameraX * 0.35 + time * 110 * speedMult) % 210);
    for (let i = -1; i < Math.ceil(vw / 210) + 3; i++) {
      const rx = px + i * 210;
      ctx.beginPath();
      ctx.ellipse(rx, vh * 0.5, 58, vh * 0.65, 0, 0, Math.PI * 2);
      ctx.strokeStyle =
        theme === 'esophagus_torrent'
          ? 'rgba(255, 210, 190, 0.18)'
          : 'rgba(255, 240, 224, 0.18)';
      ctx.lineWidth = 22;
      ctx.stroke();
    }
    // Lignes de vitesse turquoise-blanche horizontales
    ctx.strokeStyle = 'rgba(190, 252, 255, 0.42)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const sy = ((i * 63 + 38) % Math.max(120, vh - 120)) + 60;
      const slen = 65 + (i % 4) * 38;
      const sx =
        vw -
        (((time * (260 + (i % 4) * 65) * speedMult + i * 173) % (vw + slen + 80)) - slen);
      ctx.lineWidth = 2 + (i % 3) * 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + slen, sy);
      ctx.stroke();
    }
  } else if (theme === 'food_bolus') {
    // Miettes de pain, rondelles de carotte et brins verts flottant dans le bol alimentaire
    const px = -state.cameraX * 0.16;
    for (let i = -1; i < 14; i++) {
      const cx = px + i * 205;
      const cy = 190 + ((i * 97) % 440) + Math.sin(time * 0.9 + i) * 7;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 228, 175, 0.22)' : 'rgba(105, 58, 22, 0.2)';
      roundRectPath(ctx, cx - 54, cy - 36, 108, 72, 26);
      ctx.fill();
      if (i % 4 === 1) {
        ctx.fillStyle = 'rgba(249, 115, 22, 0.18)';
        ctx.beginPath();
        ctx.arc(cx + 68, cy - 28, 26, 0, Math.PI * 2);
        ctx.fill();
      } else if (i % 4 === 2) {
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.22)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 24, cy + 54);
        ctx.quadraticCurveTo(cx + 12, cy + 12, cx + 48, cy + 44);
        ctx.stroke();
      }
    }
  } else if (theme.startsWith('stomach_')) {
    // Parois gastriques plissées (rugae) + vapeurs d'acide & rouages lointains
    const isFoundry = theme === 'stomach_foundry' || theme === 'stomach_boss';
    const isToxic = theme === 'stomach_toxic';
    const isRapids = theme === 'stomach_rapids';
    const px = -state.cameraX * 0.16;
    for (let i = -1; i < 12; i++) {
      const rx = px + i * 220;
      ctx.beginPath();
      ctx.ellipse(rx, vh * 0.5, 86, vh * 0.72, 0.08, 0, Math.PI * 2);
      ctx.fillStyle = isToxic
        ? 'rgba(139, 92, 246, 0.14)'
        : isFoundry
        ? 'rgba(180, 100, 50, 0.14)'
        : 'rgba(163, 230, 53, 0.10)';
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = isToxic
        ? 'rgba(192, 132, 252, 0.12)'
        : isFoundry
        ? 'rgba(217, 119, 6, 0.14)'
        : 'rgba(163, 230, 53, 0.12)';
      ctx.stroke();
    }
    if (isFoundry) {
      for (let i = 0; i < 6; i++) {
        const gx = ((i * 290 - state.cameraX * 0.25) % (vw + 300) + (vw + 300)) % (vw + 300) - 120;
        const gy = 140 + (i % 2) * 210;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(time * (i % 2 === 0 ? 0.5 : -0.4));
        ctx.strokeStyle = 'rgba(217, 139, 76, 0.18)';
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(0, 0, 58, 0, Math.PI * 2);
        ctx.stroke();
        for (let t = 0; t < 8; t++) {
          const a = (t / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 58, Math.sin(a) * 58);
          ctx.lineTo(Math.cos(a) * 76, Math.sin(a) * 76);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    if (isRapids) {
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.34)';
      ctx.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const sy = ((i * 68 + 40) % Math.max(120, vh - 120)) + 60;
        const slen = 70 + (i % 3) * 40;
        const sx = vw - (((time * (320 + (i % 4) * 60) + i * 191) % (vw + slen + 90)) - slen);
        ctx.lineWidth = 2.5 + (i % 2) * 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + slen, sy);
        ctx.stroke();
      }
    }
  } else {
    const px = -state.cameraX * 0.18;
    for (let i = -1; i < 10; i++) {
      const cx = px + i * 250;
      ctx.beginPath();
      ctx.ellipse(cx, vh * 0.48, 120, 260, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(95, 26, 59, 0.26)';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255, 164, 178, 0.16)';
      ctx.stroke();
    }
  }

  for (let i = 0; i < 18; i++) {
    const bx = ((i * 151 - state.cameraX * 0.35) % (vw + 100) + (vw + 100)) % (vw + 100) - 50;
    const by = ((i * 97 - time * (12 + (i % 3) * 7)) % (vh + 80) + (vh + 80)) % (vh + 80) - 40;
    const r = 4 + (i % 4) * 3.5;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = theme.startsWith('stomach_')
      ? theme === 'stomach_toxic'
        ? 'rgba(192, 132, 252, 0.24)'
        : 'rgba(163, 230, 53, 0.22)'
      : theme === 'food_bolus'
      ? 'rgba(255, 232, 178, 0.22)'
      : 'rgba(255, 250, 240, 0.18)';
    ctx.fill();
  }
  ctx.restore();

  if (theme === 'teeth') {
    drawTeethArchitecture(ctx, state);
  }

  ctx.save();
  ctx.translate(
    Math.round(-state.cameraX + state.shakeX),
    Math.round(-state.cameraY + state.shakeY)
  );

  if (level.mode === 'maze' && level.maze) {
    drawMazeBoard(ctx, level.maze, theme, time);
    drawMazeExit(
      ctx,
      level.finishX,
      level.finishY,
      state.finishReached,
      state.dnaCaptureProgress,
      player.cx,
      player.cy,
      time
    );
  } else {
    for (const cur of level.currents) drawPlasmaCurrent(ctx, cur, time);
    if (level.acidPools) {
      for (const pool of level.acidPools) {
        if (!isVisible(pool.x, pool.y, pool.w, pool.h, state.cameraX, state.cameraY, vw, vh)) continue;
        drawAcidPool(ctx, pool, time);
      }
    }
    for (const p of level.platforms) {
      if (!isVisible(p.x, p.y, p.w, p.h, state.cameraX, state.cameraY, vw, vh)) continue;
      drawPlatform(ctx, p, theme, time);
    }
    if (level.salivaZones) {
      for (const z of level.salivaZones) {
        if (!isVisible(z.x, z.y - 16, z.w, z.h + 24, state.cameraX, state.cameraY, vw, vh)) continue;
        drawSalivaZone(ctx, z, time);
      }
    }
    if (level.movingTeeth) {
      for (const tooth of level.movingTeeth) {
        if (!isVisible(tooth.x - 20, Math.min(tooth.openY, tooth.closedY) - 180, tooth.w + 40, tooth.h + 360, state.cameraX, state.cameraY, vw, vh)) continue;
        drawMovingTooth(ctx, tooth, time);
      }
    }
    if (level.crushers) {
      for (const c of level.crushers) {
        if (!isVisible(c.x - 20, c.y - 20, c.w + 40, c.h + 40, state.cameraX, state.cameraY, vw, vh)) continue;
        drawCrusher(ctx, c, time);
      }
    }
    const finishKind = level.finishKind ?? 'dna';
    if (finishKind === 'dna') {
      drawCellNucleus(
        ctx,
        level.finishX,
        level.finishY,
        state.finishReached,
        state.dnaCaptureProgress,
        player.cx,
        player.cy,
        time
      );
    } else if (finishKind === 'bolus_trap') {
      drawBolusWall(ctx, level.finishX, level.height, time);
    } else if (finishKind === 'stomach_exit') {
      drawPylorusExit(ctx, level.finishX, level.finishY - 66, time);
    } else {
      drawExitPortal(
        ctx,
        level.finishX,
        finishKind === 'bolus_exit' ? level.finishY - 70 : level.finishY,
        finishKind === 'bolus_exit',
        time
      );
    }
  }
  if (level.electricHazards) {
    for (const h of level.electricHazards) {
      const minX = Math.min(h.x1, h.x2) - 32;
      const minY = Math.min(h.y1, h.y2) - 32;
      const hw = Math.abs(h.x2 - h.x1) + 64;
      const hh = Math.abs(h.y2 - h.y1) + 64;
      if (!isVisible(minX, minY, hw, hh, state.cameraX, state.cameraY, vw, vh)) continue;
      drawElectricHazard(ctx, h, time);
    }
  }
  for (const cp of level.checkpoints) drawCheckpoint(ctx, cp, cp.id === state.activeCheckpointId, time);
  for (const sign of level.signs) drawSign(ctx, sign, time);
  for (const npc of level.npcs) drawNPC(ctx, npc, time);
  for (const pearl of level.pearls) {
    if (pearl.collected) continue;
    if (!isVisible(pearl.x - 20, pearl.y - 20, 40, 40, state.cameraX, state.cameraY, vw, vh)) continue;
    drawPearl(ctx, pearl, time);
  }
  if (level.pickups) {
    for (const item of level.pickups) {
      if (item.collected) continue;
      if (!isVisible(item.x - 26, item.y - 26, 52, 52, state.cameraX, state.cameraY, vw, vh)) continue;
      drawPickup(ctx, item, time);
    }
  }
  if (level.malusItems) {
    for (const item of level.malusItems) {
      if (item.collected) continue;
      if (!isVisible(item.x - 32, item.y - 32, 64, 64, state.cameraX, state.cameraY, vw, vh)) continue;
      drawMalusItem(ctx, item, time);
    }
  }
  if (level.dnaShards) {
    for (const shard of level.dnaShards) {
      if (shard.collected) continue;
      if (!isVisible(shard.x - 36, shard.y - 36, 72, 72, state.cameraX, state.cameraY, vw, vh)) continue;
      drawDnaShard(ctx, shard, time);
    }
  }
  for (const gift of level.gifts) {
    if (gift.collected) continue;
    drawBioGift(ctx, gift, time);
  }
  for (const enemy of level.enemies) {
    if (!enemy.alive && enemy.defeatTimer <= 0) continue;
    if (!isVisible(enemy.x - 40, enemy.y - 40, enemy.w + 80, enemy.h + 80, state.cameraX, state.cameraY, vw, vh)) {
      continue;
    }
    drawEnemy(ctx, enemy, time);
  }
  for (const proj of state.projectiles) {
    drawProjectile(ctx, proj, time);
  }
  if (!state.hidePlayer) {
    drawSoftBodyPlayer(ctx, player, time);
  }

  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    if (p.ring) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1.9 - a * 0.9), 0, Math.PI * 2);
      ctx.lineWidth = 4 * a;
      ctx.strokeStyle = p.color;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.5, p.r * a), 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const ft of floatingTexts) {
    const a = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = '700 18px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  if (state.nearbyPrompt) {
    drawWorldPrompt(
      ctx,
      state.nearbyPrompt.x,
      state.nearbyPrompt.y,
      state.nearbyPrompt.text,
      state.nearbyPrompt.color,
      time
    );
  }

  ctx.restore();

  // Animation plein écran du piège du bol alimentaire à la fin de 2-3 !
  if (state.bolusTrapProgress > 0) {
    drawBolusTrapOverlay(ctx, vw, vh, state.bolusTrapProgress, time);
  }

  if (theme === 'teeth') {
    drawTeethForeground(ctx, vw, vh, state);
    drawVignette(ctx, vw, vh);
  }
}

function isVisible(
  x: number,
  y: number,
  w: number,
  h: number,
  camX: number,
  camY: number,
  vw: number,
  vh: number
) {
  return x + w > camX - 80 && x < camX + vw + 80 && y + h > camY - 80 && y < camY + vh + 80;
}

function drawPlasmaCurrent(ctx: CanvasRenderingContext2D, cur: PlasmaCurrent, time: number) {
  ctx.save();
  const grad = ctx.createLinearGradient(cur.x + cur.w, 0, cur.x, 0);
  grad.addColorStop(0, 'rgba(82, 209, 255, 0.36)');
  grad.addColorStop(0.5, 'rgba(130, 232, 255, 0.2)');
  grad.addColorStop(1, 'rgba(82, 209, 255, 0.04)');
  ctx.fillStyle = grad;
  roundRectPath(ctx, cur.x, cur.y, cur.w, cur.h, 18);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let r = 0; r < 3; r++) {
    const prog = (time * 0.9 + r * 0.37) % 1;
    const ax = cur.x + cur.w - prog * cur.w;
    const ay = cur.y + ((r + 0.5) / 3) * cur.h;
    ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.85;
    ctx.beginPath();
    ctx.moveTo(ax + 24, ay);
    ctx.lineTo(ax - 16, ay);
    ctx.moveTo(ax - 8, ay - 7);
    ctx.lineTo(ax - 16, ay);
    ctx.lineTo(ax - 8, ay + 7);
    ctx.stroke();
  }
  ctx.restore();
}

function drawAcidPool(ctx: CanvasRenderingContext2D, pool: AcidPool, time: number) {
  const isToxic = Boolean(pool.toxic);
  ctx.save();
  // Halo brillant au-dessus de la surface
  const glow = ctx.createLinearGradient(0, pool.y - 24, 0, pool.y + 12);
  glow.addColorStop(0, isToxic ? 'rgba(192, 132, 252, 0)' : 'rgba(163, 230, 53, 0)');
  glow.addColorStop(1, isToxic ? 'rgba(168, 85, 247, 0.34)' : 'rgba(163, 230, 53, 0.34)');
  ctx.fillStyle = glow;
  ctx.fillRect(pool.x, pool.y - 24, pool.w, 36);

  // Corps liquide ondulant
  ctx.beginPath();
  ctx.moveTo(pool.x, pool.y + pool.h);
  const steps = Math.max(8, Math.floor(pool.w / 24));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = pool.x + t * pool.w;
    const wave = Math.sin(time * 4.5 + x * 0.045) * 4.5 + Math.cos(time * 2.8 + x * 0.09) * 2;
    ctx.lineTo(x, pool.y + wave);
  }
  ctx.lineTo(pool.x + pool.w, pool.y + pool.h);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, pool.y, 0, pool.y + pool.h);
  if (isToxic) {
    grad.addColorStop(0, '#D8B4FE');
    grad.addColorStop(0.2, '#A855F7');
    grad.addColorStop(0.7, '#6B21A8');
    grad.addColorStop(1, '#3B0764');
  } else {
    grad.addColorStop(0, '#E9F97C');
    grad.addColorStop(0.18, '#A3E635');
    grad.addColorStop(0.65, '#4D9F20');
    grad.addColorStop(1, '#1A3E12');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Crête brillante + bulles animées
  const bubbleCount = Math.min(18, Math.max(3, Math.floor(pool.w / 62)));
  for (let i = 0; i < bubbleCount; i++) {
    const bx = pool.x + ((i + 0.5) / bubbleCount) * pool.w;
    const cyc = (time * (0.8 + (i % 3) * 0.28) + i * 0.73) % 1;
    const by = pool.y + 4 - cyc * 22;
    const r = 3.5 + (i % 3) * 2.2 * (1 - cyc * 0.5);
    ctx.beginPath();
    ctx.arc(bx + Math.sin(time * 3 + i) * 5, by, r, 0, Math.PI * 2);
    ctx.fillStyle = isToxic ? '#F3E8FF' : '#ECFCCB';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSalivaZone(ctx: CanvasRenderingContext2D, z: SalivaZone, time: number) {
  ctx.save();
  const topY = z.y;
  const depth = z.h + 34; // volume visible qui s'enfonce dans le tissu
  const botY = topY + depth;
  const steps = Math.max(10, Math.floor(z.w / 22));
  const surfaceY = (x: number) =>
    topY + Math.sin(time * 5.5 + x * 0.05) * 2.8 + Math.sin(time * 3.1 + x * 0.11) * 1.6;

  // Corps du liquide translucide : le tissu se devine en dessous
  ctx.beginPath();
  ctx.moveTo(z.x, botY);
  for (let i = 0; i <= steps; i++) {
    const x = z.x + (i / steps) * z.w;
    ctx.lineTo(x, surfaceY(x));
  }
  ctx.lineTo(z.x + z.w, botY);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, topY - 4, 0, botY);
  g.addColorStop(0, 'rgba(224, 252, 255, 0.60)');
  g.addColorStop(0.3, 'rgba(94, 234, 212, 0.55)');
  g.addColorStop(1, 'rgba(13, 148, 136, 0.68)');
  ctx.fillStyle = g;
  ctx.fill();

  // Vague arrière plus claire pour la profondeur
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const x = z.x + (i / steps) * z.w;
    const y = surfaceY(x) - 4 + Math.sin(time * 4 + x * 0.07) * 1.5;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Ligne de surface : mousse blanc cassé
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const x = z.x + (i / steps) * z.w;
    if (i === 0) ctx.moveTo(x, surfaceY(x));
    else ctx.lineTo(x, surfaceY(x));
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Contour bas et latéraux discrets
  ctx.beginPath();
  ctx.moveTo(z.x, topY);
  ctx.lineTo(z.x, botY);
  ctx.lineTo(z.x + z.w, botY);
  ctx.lineTo(z.x + z.w, topY);
  ctx.strokeStyle = 'rgba(15, 118, 110, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Bulles qui montent dans le volume et éclatent en surface
  const bubbles = Math.min(14, Math.max(3, Math.floor(z.w / 70)));
  for (let i = 0; i < bubbles; i++) {
    const bx = z.x + ((i + 0.5) / bubbles) * z.w + Math.sin(time * 1.8 + i * 2) * 8;
    const cyc = (time * 0.55 + i * 0.37) % 1;
    const by = botY - 6 - cyc * (depth - 14);
    const r = 2 + (i % 3);
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.5)';
    ctx.stroke();
    if (cyc > 0.92) {
      const t = (cyc - 0.92) / 0.08;
      ctx.beginPath();
      ctx.arc(bx, topY - 2, 2 + t * 5, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 * (1 - t)})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  // Reflets de surface qui défilent avec le courant
  const spacing = 92;
  const offset = (time * 90) % spacing;
  for (let x = z.x + offset; x < z.x + z.w - 20; x += spacing) {
    const y = surfaceY(x) + 6;
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.quadraticCurveTo(x, y - 3, x + 10, y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Chevrons de glissade discrets au centre du volume
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  const chevSpacing = 64;
  const chevOffset = (time * 120) % chevSpacing;
  for (let x = z.x + chevOffset; x < z.x + z.w - 14; x += chevSpacing) {
    const cy = topY + z.h * 0.55;
    ctx.beginPath();
    ctx.moveTo(x - 6, cy - 4);
    ctx.lineTo(x + 2, cy);
    ctx.lineTo(x - 6, cy + 4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMovingTooth(ctx: CanvasRenderingContext2D, tooth: MovingTooth, time: number) {
  ctx.save();
  const isDown = tooth.direction === 'down';
  const warnShake = tooth.state === 'warn' ? Math.sin(time * 58) * 3.2 : 0;

  // Aperçu en pointillés pendant la phase d'avertissement
  if (tooth.state === 'warn') {
    ctx.save();
    roundRectPath(ctx, tooth.x + 2, tooth.closedY + 2, tooth.w - 4, tooth.h - 4, 14);
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = 'rgba(255, 93, 115, 0.72)';
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 93, 115, 0.14)';
    ctx.fill();
    ctx.restore();
  }

  ctx.translate(warnShake, 0);

  // Tige de gencive rose attachée à la mâchoire
  const stemW = Math.max(18, tooth.w * 0.66);
  const stemX = tooth.x + (tooth.w - stemW) / 2;
  if (isDown) {
    const stemTop = Math.min(tooth.openY - 120, tooth.y - 120);
    roundRectPath(ctx, stemX, stemTop, stemW, Math.max(20, tooth.y - stemTop + 14), 10);
  } else {
    const stemBot = Math.max(tooth.openY + tooth.h + 120, tooth.y + tooth.h + 120);
    roundRectPath(ctx, stemX, tooth.y + tooth.h - 14, stemW, Math.max(20, stemBot - (tooth.y + tooth.h - 14)), 10);
  }
  ctx.fillStyle = '#E87A90';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Couronne de la dent (émail ivoire brillant)
  const {x, y, w, h} = tooth;
  ctx.beginPath();
  if (isDown) {
    ctx.moveTo(x + 12, y);
    ctx.lineTo(x + w - 12, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + 14);
    ctx.lineTo(x + w, y + h - 18);
    ctx.quadraticCurveTo(x + w, y + h, x + w * 0.72, y + h);
    ctx.quadraticCurveTo(x + w * 0.5, y + h - 9, x + w * 0.28, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - 18);
    ctx.lineTo(x, y + 14);
    ctx.quadraticCurveTo(x, y, x + 12, y);
  } else {
    ctx.moveTo(x + 12, y + h);
    ctx.lineTo(x + w - 12, y + h);
    ctx.quadraticCurveTo(x + w, y + h, x + w, y + h - 14);
    ctx.lineTo(x + w, y + 18);
    ctx.quadraticCurveTo(x + w, y, x + w * 0.72, y);
    ctx.quadraticCurveTo(x + w * 0.5, y + 9, x + w * 0.28, y);
    ctx.quadraticCurveTo(x, y, x, y + 18);
    ctx.lineTo(x, y + h - 14);
    ctx.quadraticCurveTo(x, y + h, x + 12, y + h);
  }
  ctx.closePath();

  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  if (tooth.state === 'warn') {
    grad.addColorStop(0, '#FFF5F5');
    grad.addColorStop(0.65, '#FFD4DC');
    grad.addColorStop(1, '#F5A5B4');
  } else {
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.6, '#FAF0E1');
    grad.addColorStop(1, '#E2D0B7');
  }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Reflet d'émail BD
  roundRectPath(ctx, x + 8, y + 10, Math.max(8, w * 0.2), Math.max(18, h * 0.55), 5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.fill();

  if (tooth.state === 'warn' || tooth.state === 'closing') {
    const fy = isDown ? y + h - 24 : y + 24;
    ctx.fillStyle = '#E8486B';
    ctx.beginPath();
    ctx.arc(x + w / 2, fy, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDnaShard(ctx: CanvasRenderingContext2D, shard: DnaShard, time: number) {
  const bob = Math.sin(time * 4.2 + shard.x * 0.025) * 6;
  const cx = shard.x;
  const cy = shard.y + bob;
  ctx.save();

  const pulse = 1 + Math.sin(time * 5.2) * 0.08;
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34 * pulse);
  halo.addColorStop(0, 'rgba(255, 209, 71, 0.78)');
  halo.addColorStop(0.55, 'rgba(192, 132, 252, 0.42)');
  halo.addColorStop(1, 'rgba(192, 132, 252, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 34 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(time * 2.4 + shard.x) * 0.18);
  drawDnaHelix(ctx, 0, 0, 34, 9.5, time, 1);
  ctx.restore();

  ctx.font = '700 11px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.strokeText('+1 VIE', cx, cy - 28);
  ctx.fillStyle = '#5CE67A';
  ctx.fillText('+1 VIE', cx, cy - 28);

  ctx.restore();
}

function drawCrusher(ctx: CanvasRenderingContext2D, c: Crusher, time: number) {
  ctx.save();
  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2;

  if (c.kind === 'mill') {
    const r = Math.min(c.w, c.h) * 0.52;
    ctx.translate(cx, cy);
    ctx.rotate(time * (c.speed > 2.4 ? 3.8 : 2.5));
    // Dents du broyeur
    const teeth = 10;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? r + 9 : r - 4;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(-6, -6, 6, 0, 0, r + 6);
    g.addColorStop(0, '#FDBA74');
    g.addColorStop(0.6, '#B45309');
    g.addColorStop(1, '#58210B');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3.8;
    ctx.strokeStyle = INK;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = '#475569';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = '#FCD34D';
    ctx.fill();
    ctx.stroke();
  } else {
    // Tige de piston reliant à la base
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    if (c.axis === 'y') {
      ctx.fillRect(cx - 10, c.baseY - c.range - 120, 20, c.y - (c.baseY - c.range - 120) + 6);
      ctx.strokeRect(cx - 10, c.baseY - c.range - 120, 20, c.y - (c.baseY - c.range - 120) + 6);
    } else {
      ctx.fillRect(c.baseX - c.range - 40, cy - 8, c.w + c.range * 2 + 80, 16);
      ctx.strokeRect(c.baseX - c.range - 40, cy - 8, c.w + c.range * 2 + 80, 16);
    }

    // Bloc broyeur en cuivre-bronze avec bandes danger
    roundRectPath(ctx, c.x, c.y, c.w, c.h, 12);
    const g = ctx.createLinearGradient(c.x, c.y, c.x, c.y + c.h);
    g.addColorStop(0, '#E89B63');
    g.addColorStop(0.5, '#B45309');
    g.addColorStop(1, '#58210B');
    ctx.fillStyle = g;
    ctx.fill();

    // Bandes de sécurité en bas
    ctx.save();
    roundRectPath(ctx, c.x + 2, c.y + 2, c.w - 4, c.h - 4, 10);
    ctx.clip();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(c.x, c.y + c.h - 14, c.w, 14);
    ctx.fillStyle = INK;
    for (let sx = c.x - 16; sx < c.x + c.w + 16; sx += 24) {
      ctx.beginPath();
      ctx.moveTo(sx, c.y + c.h);
      ctx.lineTo(sx + 10, c.y + c.h - 14);
      ctx.lineTo(sx + 20, c.y + c.h - 14);
      ctx.lineTo(sx + 10, c.y + c.h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    roundRectPath(ctx, c.x, c.y, c.w, c.h, 12);
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.stroke();

    // Boulons aux coins
    ctx.fillStyle = '#FDE68A';
    for (const [bx, by] of [
      [c.x + 12, c.y + 12],
      [c.x + c.w - 12, c.y + 12],
    ] as const) {
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPickup(ctx: CanvasRenderingContext2D, item: PickupItem, time: number) {
  const bob = Math.sin(time * 4.2 + item.x * 0.03) * 5;
  const cx = item.x;
  const cy = item.y + bob;
  ctx.save();
  const col =
    item.kind === 'acid_shield'
      ? '#2DD4BF'
      : item.kind === 'antidote'
      ? '#4ADE80'
      : '#FB7185';
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 32);
  glow.addColorStop(0, `${col}DD`);
  glow.addColorStop(1, `${col}00`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, cy);
  if (item.kind === 'acid_shield') {
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(15, -10);
    ctx.lineTo(15, 2);
    ctx.quadraticCurveTo(15, 14, 0, 20);
    ctx.quadraticCurveTo(-15, 14, -15, 2);
    ctx.lineTo(-15, -10);
    ctx.closePath();
    ctx.fillStyle = '#2DD4BF';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#CCFBF1';
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.kind === 'antidote') {
    roundRectPath(ctx, -11, -9, 22, 24, 7);
    ctx.fillStyle = '#4ADE80';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    roundRectPath(ctx, -6, -17, 12, 8, 3);
    ctx.fillStyle = '#FEF3C7';
    ctx.fill();
    ctx.stroke();
    // Croix blanche
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-2.2, -3, 4.4, 12);
    ctx.fillRect(-6, 0.8, 12, 4.4);
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.bezierCurveTo(-18, 2, -18, -14, -7, -14);
    ctx.bezierCurveTo(-2, -14, 0, -9, 0, -7);
    ctx.bezierCurveTo(0, -9, 2, -14, 7, -14);
    ctx.bezierCurveTo(18, -14, 18, 2, 0, 14);
    ctx.closePath();
    ctx.fillStyle = '#FB7185';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-5.5, -5.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPylorusExit(ctx: CanvasRenderingContext2D, x: number, cy: number, time: number) {
  ctx.save();
  ctx.translate(x, cy);
  const pulse = 1 + Math.sin(time * 3.8) * 0.05;
  const halo = ctx.createRadialGradient(0, 0, 16, 0, 0, 118 * pulse);
  halo.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  halo.addColorStop(0.5, 'rgba(132, 204, 22, 0.45)');
  halo.addColorStop(1, 'rgba(132, 204, 22, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 118 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Grande arche dorée-émeraude du Pylore
  roundRectPath(ctx, -48, -68, 96, 136, 48);
  ctx.fillStyle = '#D97706';
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  roundRectPath(ctx, -34, -54, 68, 108, 34);
  const inner = ctx.createLinearGradient(0, -54, 0, 54);
  inner.addColorStop(0, '#FEF08A');
  inner.addColorStop(0.55, '#86EFAC');
  inner.addColorStop(1, '#10B981');
  ctx.fillStyle = inner;
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Étiquette SORTIE
  const bob = Math.sin(time * 3.5) * 4;
  ctx.font = '700 13px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  roundRectPath(ctx, -56, -104 + bob, 112, 24, 12);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = '#15803D';
  ctx.fillText('SORTIE · PYLORE', 0, -91.5 + bob);
  ctx.restore();
}

// Chemin fermé lisse : blob organique à lobes, utilisé pour les cellules et ennemis
function blobPath(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  phase: number,
  points = 9
) {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const r = 1 + Math.sin(a * 3 + phase) * 0.09 + Math.sin(a * 2 - phase * 0.7) * 0.06;
    pts.push([Math.cos(a) * rx * r, Math.sin(a) * ry * r]);
  }
  const mid = (a: [number, number], b: [number, number]): [number, number] => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
  ];
  const start = mid(pts[points - 1], pts[0]);
  ctx.beginPath();
  ctx.moveTo(start[0], start[1]);
  for (let i = 0; i < points; i++) {
    const curr = pts[i];
    const m = mid(curr, pts[(i + 1) % points]);
    ctx.quadraticCurveTo(curr[0], curr[1], m[0], m[1]);
  }
  ctx.closePath();
}

// Couche d'architecture à parallaxe intermédiaire (0.55) : ancre les plateformes
// et les dents mobiles dans une anatomie lisible, entre le fond et le plan de jeu
function drawTeethArchitecture(ctx: CanvasRenderingContext2D, state: RenderState) {
  const {level, cameraX, cameraY} = state;
  ctx.save();
  ctx.translate(-cameraX * 0.55, -cameraY * 0.55);

  // Arcades de gencive derrière les longs segments de sol
  for (const p of level.platforms) {
    if (p.kind !== 'cell' || p.w < 600) continue;
    const ax = p.x + p.w / 2;
    ctx.beginPath();
    ctx.ellipse(ax, p.y + 34, p.w * 0.36, 165, 0, Math.PI, Math.PI * 2);
    ctx.fillStyle = 'rgba(194, 85, 112, 0.10)';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(194, 85, 112, 0.14)';
    ctx.stroke();
  }

  // Grandes molaires en arrière-plan derrière chaque dent mobile
  for (const t of level.movingTeeth ?? []) {
    const mx = t.x + t.w / 2;
    const topY = t.openY - 190;
    ctx.fillStyle = 'rgba(255, 248, 238, 0.55)';
    ctx.strokeStyle = 'rgba(194, 85, 112, 0.22)';
    ctx.lineWidth = 4;
    roundRectPath(ctx, mx - 115, topY, 230, 160, 62);
    ctx.fill();
    ctx.stroke();
    for (const rootX of [mx - 52, mx + 52]) {
      ctx.beginPath();
      ctx.moveTo(rootX - 30, topY + 140);
      ctx.quadraticCurveTo(rootX - 20, topY + 240, rootX, topY + 285);
      ctx.quadraticCurveTo(rootX + 20, topY + 240, rootX + 30, topY + 140);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Premier plan : frange de gencive translucide qui passe devant le joueur
function drawTeethForeground(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  state: RenderState
) {
  const px = -state.cameraX * 0.18;
  // Frange haute ondulée
  ctx.beginPath();
  ctx.moveTo(-60, -60);
  for (let x = -60; x <= vw + 60; x += 24) {
    const wx = x - px;
    const y = 22 + Math.sin(wx * 0.012) * 12 + Math.sin(wx * 0.005 + 2) * 8;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(vw + 60, -60);
  ctx.closePath();
  ctx.fillStyle = 'rgba(150, 48, 88, 0.18)';
  ctx.fill();
  // Filaments pendants discrets
  ctx.strokeStyle = 'rgba(150, 48, 88, 0.16)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const fx = (((i * 290 - state.cameraX * 0.22) % (vw + 200)) + (vw + 200)) % (vw + 200) - 100;
    const len = 30 + (i % 3) * 22;
    const sway = Math.sin(state.time * 1.2 + i) * 6;
    ctx.beginPath();
    ctx.moveTo(fx, 18);
    ctx.quadraticCurveTo(fx + sway, 18 + len * 0.6, fx + sway * 1.6, 18 + len);
    ctx.stroke();
  }
  // Ombre de gencive en bas, très discrète
  const bottom = ctx.createLinearGradient(0, vh - 46, 0, vh);
  bottom.addColorStop(0, 'rgba(150, 48, 88, 0)');
  bottom.addColorStop(1, 'rgba(150, 48, 88, 0.16)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, vh - 46, vw, 46);
}

function drawVignette(ctx: CanvasRenderingContext2D, vw: number, vh: number) {
  const g = ctx.createRadialGradient(
    vw / 2,
    vh / 2,
    Math.min(vw, vh) * 0.45,
    vw / 2,
    vh / 2,
    Math.max(vw, vh) * 0.75
  );
  g.addColorStop(0, 'rgba(42, 17, 35, 0)');
  g.addColorStop(1, 'rgba(42, 17, 35, 0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, vw, vh);
}

interface PlatformPalette {
  top: string;
  mid: string;
  bottom: string;
  band: string;
  accent: string;
  accentDark: string;
  motif: string;
}

function platformPalette(theme: LevelTheme): PlatformPalette {
  if (theme === 'teeth') {
    return {
      top: '#FFFDF6',
      mid: '#F6A0A6',
      bottom: '#C25570',
      band: '#FFFDF6',
      accent: '#5EEAD4',
      accentDark: '#0F766E',
      motif: 'rgba(194, 85, 112, 0.18)',
    };
  }
  if (theme === 'tongue') {
    return {
      top: '#FFD3DF',
      mid: '#F17EA2',
      bottom: '#B3436E',
      band: '#FFE9F0',
      accent: '#5EEAD4',
      accentDark: '#0F766E',
      motif: 'rgba(179, 67, 110, 0.16)',
    };
  }
  if (theme === 'food_bolus') {
    return {
      top: '#F3C583',
      mid: '#C47733',
      bottom: '#6E3B16',
      band: '#FBE3B4',
      accent: '#4ADE80',
      accentDark: '#15803D',
      motif: 'rgba(92, 46, 15, 0.20)',
    };
  }
  if (theme === 'esophagus_tube' || theme === 'esophagus_rapids' || theme === 'esophagus_torrent') {
    return {
      top: '#FFC9AC',
      mid: '#E0746F',
      bottom: '#8D2D4E',
      band: '#FFE2D0',
      accent: '#5EEAD4',
      accentDark: '#0F766E',
      motif: 'rgba(141, 45, 78, 0.16)',
    };
  }
  if (theme === 'stomach_foundry') {
    return {
      top: '#E6A06E',
      mid: '#9A5434',
      bottom: '#4D231A',
      band: '#F0C39A',
      accent: '#FBBF24',
      accentDark: '#B45309',
      motif: 'rgba(77, 35, 26, 0.22)',
    };
  }
  if (theme === 'stomach_toxic') {
    return {
      top: '#C4B5FD',
      mid: '#7C3AED',
      bottom: '#3B0764',
      band: '#DDD3FE',
      accent: '#A3E635',
      accentDark: '#4D7C0F',
      motif: 'rgba(59, 7, 100, 0.22)',
    };
  }
  if (theme.startsWith('stomach')) {
    return {
      top: '#E9B3C2',
      mid: '#9E4C6C',
      bottom: '#4A1F38',
      band: '#F3CDD8',
      accent: '#A3E635',
      accentDark: '#4D7C0F',
      motif: 'rgba(74, 31, 56, 0.20)',
    };
  }
  return {
    top: '#F9C4C8',
    mid: '#DF6A7F',
    bottom: '#8F2D51',
    band: '#FBDDE0',
    accent: '#5EEAD4',
    accentDark: '#0F766E',
    motif: 'rgba(143, 45, 81, 0.16)',
  };
}

function drawPlatform(
  ctx: CanvasRenderingContext2D,
  p: Platform,
  theme: LevelTheme,
  time: number
) {
  const pal = platformPalette(theme);
  ctx.save();

  if (p.kind === 'bounce') {
    // Papille : calotte bombée sur un petit pédoncule, silhouette de champignon
    const stemW = Math.min(26, p.w * 0.42);
    roundRectPath(ctx, p.x + (p.w - stemW) / 2, p.y + p.h * 0.4, stemW, p.h * 0.6, 6);
    ctx.fillStyle = pal.mid;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
    const puff = Math.sin(time * 5) * 1.5;
    const capH = p.h + 14;
    const cg = ctx.createLinearGradient(0, p.y - puff, 0, p.y + capH);
    cg.addColorStop(0, '#FFE082');
    cg.addColorStop(1, '#F59E0B');
    ctx.beginPath();
    ctx.ellipse(p.x + p.w / 2, p.y + capH * 0.45 - puff, p.w / 2, capH * 0.62, 0, 0, Math.PI * 2);
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(p.x + p.w / 2 - p.w * 0.18, p.y + capH * 0.2 - puff, p.w * 0.16, capH * 0.16, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fill();
    ctx.strokeStyle = '#8F3E00';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const m = p.x + p.w / 2;
    ctx.beginPath();
    ctx.moveTo(m - 9, p.y + capH * 0.5 - puff);
    ctx.lineTo(m, p.y + capH * 0.32 - puff);
    ctx.lineTo(m + 9, p.y + capH * 0.5 - puff);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const radius = p.kind === 'membrane' ? 12 : 16;

  // Ombre portée douce au sol pour détacher la plateforme du décor
  ctx.beginPath();
  ctx.ellipse(p.x + p.w / 2, p.y + p.h + 7, p.w * 0.46, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(42, 17, 35, 0.12)';
  ctx.fill();

  roundRectPath(ctx, p.x, p.y, p.w, p.h, radius);
  const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
  g.addColorStop(0, pal.top);
  g.addColorStop(0.32, pal.mid);
  g.addColorStop(1, pal.bottom);
  ctx.fillStyle = g;
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, p.x + 2.5, p.y + 2.5, p.w - 5, p.h - 5, Math.max(4, radius - 2.5));
  ctx.clip();

  if (p.kind === 'tunnel') {
    // Tube / vaisseau : lumière interne creuse avec anneaux de paroi
    const wall = 9;
    const lx = p.x + wall;
    const ly = p.y + wall;
    const lw = p.w - wall * 2;
    const lh = p.h - wall * 2;
    if (lw > 8 && lh > 8) {
      roundRectPath(ctx, lx, ly, lw, lh, Math.max(4, radius - wall));
      const lg = ctx.createLinearGradient(0, ly, 0, ly + lh);
      lg.addColorStop(0, 'rgba(42, 17, 35, 0.5)');
      lg.addColorStop(0.5, 'rgba(42, 17, 35, 0.22)');
      lg.addColorStop(1, 'rgba(42, 17, 35, 0.38)');
      ctx.fillStyle = lg;
      ctx.fill();
      const lsh = ctx.createLinearGradient(lx, 0, lx + 22, 0);
      lsh.addColorStop(0, 'rgba(42, 17, 35, 0.35)');
      lsh.addColorStop(1, 'rgba(42, 17, 35, 0)');
      ctx.fillStyle = lsh;
      ctx.fillRect(lx, ly, 22, lh);
      const rsh = ctx.createLinearGradient(lx + lw, 0, lx + lw - 22, 0);
      rsh.addColorStop(0, 'rgba(42, 17, 35, 0.35)');
      rsh.addColorStop(1, 'rgba(42, 17, 35, 0)');
      ctx.fillStyle = rsh;
      ctx.fillRect(lx + lw - 22, ly, 22, lh);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 3;
      for (let xx = lx + 30; xx < lx + lw - 10; xx += 46) {
        ctx.beginPath();
        ctx.moveTo(xx, ly + 4);
        ctx.quadraticCurveTo(xx + 8, ly + lh / 2, xx, ly + lh - 4);
        ctx.stroke();
      }
      const flowCount = Math.max(1, Math.floor(lw / 120));
      for (let k = 0; k < flowCount; k++) {
        const span = lw + 40;
        const fx = lx - 20 + ((((k * 120 + time * 46) % span) + span) % span);
        const fy = ly + lh * (0.35 + 0.3 * hash01(k + p.x));
        ctx.save();
        ctx.translate(fx, fy);
        ctx.beginPath();
        ctx.ellipse(0, 0, 9, 6, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 214, 205, 0.5)';
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, 0, 4, 2.4, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(150, 48, 88, 0.35)';
        ctx.fill();
        ctx.restore();
      }
    }
  } else {
    // Bande supérieure nette (émail, mie, lumière) avec frontière ondulée
    const bandH = Math.min(30, p.h * 0.34);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.w, p.y);
    ctx.lineTo(p.x + p.w, p.y + bandH);
    for (let x = p.x + p.w; x >= p.x; x -= 14) {
      ctx.lineTo(x, p.y + bandH + Math.sin(x * 0.05) * 3.5);
    }
    ctx.closePath();
    ctx.fillStyle = pal.band;
    ctx.globalAlpha = p.kind === 'membrane' ? 0.9 : 1;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Noyaux de cellules discrets, alignés en grille régulière
  if (p.h >= 56 && p.kind === 'cell') {
    for (let xx = p.x + 48; xx < p.x + p.w - 30; xx += 86) {
      for (let yy = p.y + 66; yy < p.y + Math.min(p.h - 24, 140); yy += 60) {
        ctx.beginPath();
        ctx.ellipse(xx, yy, 13, 9, 0.2, 0, Math.PI * 2);
        ctx.fillStyle = pal.motif;
        ctx.fill();
      }
    }
  }
  ctx.restore();

  if (p.kind === 'cell' && p.h >= 56) {
    // Membrane plasmique : double couche de phospholipides en surface
    const bandH = Math.min(30, p.h * 0.34);
    const y1 = p.y + bandH * 0.45;
    ctx.strokeStyle = pal.motif;
    ctx.lineWidth = 1.6;
    for (const yy of [y1, y1 + 8]) {
      ctx.beginPath();
      ctx.moveTo(p.x + 6, yy);
      ctx.lineTo(p.x + p.w - 6, yy);
      ctx.stroke();
    }
    ctx.fillStyle = pal.motif;
    for (let xx = p.x + 12; xx < p.x + p.w - 8; xx += 16) {
      ctx.beginPath();
      ctx.arc(xx, y1 + 4, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Liseré supérieur lumineux
  ctx.beginPath();
  ctx.moveTo(p.x + radius, p.y + 2.5);
  ctx.lineTo(p.x + p.w - radius, p.y + 2.5);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();

  if (p.kind === 'tunnel') {
    ctx.fillStyle = pal.accent;
    roundRectPath(ctx, p.x + 8, p.y + p.h - 9, p.w - 16, 10, 5);
    ctx.fill();
  }

  if (p.kind === 'mucus') {
    // Gel gluant : bourrelets sur les bords collants
    const edges = p.stickyEdges ?? ['top'];
    ctx.fillStyle = pal.accent;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    if (edges.includes('top')) {
      roundRectPath(ctx, p.x + 4, p.y - 3, p.w - 8, 14, 7);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p.x + 12, p.y + 1);
      ctx.lineTo(p.x + p.w - 12, p.y + 1);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
    }
    if (edges.includes('bottom')) {
      roundRectPath(ctx, p.x + 4, p.y + p.h - 11, p.w - 8, 14, 7);
      ctx.fill();
      ctx.stroke();
    }
    if (edges.includes('left')) {
      roundRectPath(ctx, p.x - 4, p.y + 6, 15, p.h - 12, 7);
      ctx.fill();
      ctx.stroke();
    }
    if (edges.includes('right')) {
      roundRectPath(ctx, p.x + p.w - 11, p.y + 6, 15, p.h - 12, 7);
      ctx.fill();
      ctx.stroke();
    }
  }

  roundRectPath(ctx, p.x, p.y, p.w, p.h, radius);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  if (p.kind === 'cell' && p.h >= 100) {
    // Sous-face de tissu organique : bourrelets arrondis sous la plateforme
    for (let xx = p.x + 46; xx < p.x + p.w - 30; xx += 96) {
      ctx.beginPath();
      ctx.ellipse(xx, p.y + p.h - 4, 30, 12, 0, 0, Math.PI);
      ctx.fillStyle = pal.bottom;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(xx, p.y + p.h - 4, 30, 12, 0, 0, Math.PI);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawDnaHelix(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
  radius: number,
  time: number,
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  const steps = 11;
  const halfH = height / 2;

  // Barreaux colorés de la double hélice
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const py = -halfH + t * height;
    const phase = t * Math.PI * 2.4 + time * 3.8;
    const x1 = Math.sin(phase) * radius;
    const x2 = -x1;
    ctx.strokeStyle = i % 2 === 0 ? '#FFD147' : '#4DD0C4';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, py);
    ctx.lineTo(x2, py);
    ctx.stroke();

    // Petits nucléotides brillants
    for (const [nx, col] of [
      [x1, '#FFF4B8'],
      [x2, '#BFFAF5'],
    ] as const) {
      ctx.beginPath();
      ctx.arc(nx, py, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  }

  // Les 2 brins principaux sinusoïdaux
  for (const offset of [0, Math.PI]) {
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const py = -halfH + t * height;
      const phase = t * Math.PI * 2.4 + time * 3.8 + offset;
      const px = Math.sin(phase) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.lineWidth = 2.6;
    ctx.strokeStyle = offset === 0 ? '#FFD147' : '#4DD0C4';
    ctx.stroke();
  }
  ctx.restore();
}

function drawCellNucleus(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  reached: boolean,
  dnaProgress: number,
  playerX: number,
  playerY: number,
  time: number
) {
  const cy = floorY - 82;
  const baseR = 74;
  const pulse = reached
    ? 1 + Math.sin(time * 16) * 0.05 + Math.sin(Math.min(1, dnaProgress) * Math.PI) * 0.14
    : 1 + Math.sin(time * 2.8) * 0.035;

  ctx.save();

  // Socle membraneux sous le noyau
  roundRectPath(ctx, x - 62, floorY - 12, 124, 18, 9);
  ctx.fillStyle = '#581C87';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Halo externe doux
  const halo = ctx.createRadialGradient(x, cy, baseR * 0.45, x, cy, baseR * 1.48 * pulse);
  halo.addColorStop(0, reached ? 'rgba(255, 209, 71, 0.52)' : 'rgba(192, 132, 252, 0.45)');
  halo.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, cy, baseR * 1.48 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Membrane nucléaire organique (ondulation douce + pores)
  ctx.save();
  ctx.translate(x, cy);
  ctx.scale(pulse, pulse);
  ctx.beginPath();
  const lobes = 24;
  for (let i = 0; i <= lobes; i++) {
    const a = (i / lobes) * Math.PI * 2;
    const wave = Math.sin(a * 6 + time * 2.2) * 3.2;
    const r = baseR + wave;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  const nucGrad = ctx.createRadialGradient(-18, -22, 12, 0, 0, baseR);
  if (reached) {
    nucGrad.addColorStop(0, '#FFF8D6');
    nucGrad.addColorStop(0.45, '#D8B4FE');
    nucGrad.addColorStop(1, '#6B21A8');
  } else {
    nucGrad.addColorStop(0, '#F5D0FE');
    nucGrad.addColorStop(0.48, '#A855F7');
    nucGrad.addColorStop(1, '#581C87');
  }
  ctx.fillStyle = nucGrad;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Pores nucléaires sur le pourtour
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * 0.25;
    const px = Math.cos(a) * (baseR - 10);
    const py = Math.sin(a) * (baseR - 10);
    ctx.beginPath();
    ctx.arc(px, py, 6.2, 0, Math.PI * 2);
    ctx.fillStyle = '#3B0764';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#E9D5FF';
    ctx.stroke();
  }

  // Coeur lumineux interne
  ctx.beginPath();
  ctx.arc(0, 0, baseR * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fill();
  ctx.restore();

  // Double hélice d'ADN : tourne dans le noyau, puis est aspirée vers Gloop !
  if (dnaProgress < 0.99) {
    const t = Math.max(0, Math.min(1, dnaProgress));
    const ease = t * t * (3 - 2 * t);
    const hx = x + (playerX - x) * ease;
    const hy = cy + Math.sin(time * 2.5) * 4 * (1 - ease) + (playerY - cy) * ease - Math.sin(ease * Math.PI) * 28;
    const hScale = 1 - ease * 0.82;
    const alpha = 1 - Math.max(0, (t - 0.72) / 0.28);
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(ease * Math.PI * 2.2 + Math.sin(time * 2) * 0.14);
    ctx.scale(hScale, hScale);
    drawDnaHelix(ctx, 0, 0, 74, 18, time, alpha);
    ctx.restore();
  }

  // Petite étiquette « NOYAU · ADN » flottante au-dessus tant que non capturé
  if (!reached) {
    const bob = Math.sin(time * 3.8) * 4;
    ctx.font = '700 13px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    const label = 'NOYAU · ADN';
    const tw = ctx.measureText(label).width;
    roundRectPath(ctx, x - tw / 2 - 12, cy - baseR - 36 + bob, tw + 24, 24, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#581C87';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, cy - baseR - 23.5 + bob);
  }

  ctx.restore();
}

function drawExitPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  cy: number,
  isBolusExit: boolean,
  time: number
) {
  ctx.save();
  ctx.translate(x, cy);
  const pulse = 1 + Math.sin(time * 4.2) * 0.06;
  const halo = ctx.createRadialGradient(0, 0, 12, 0, 0, 96 * pulse);
  if (isBolusExit) {
    halo.addColorStop(0, 'rgba(255, 244, 180, 0.92)');
    halo.addColorStop(0.5, 'rgba(92, 230, 122, 0.45)');
    halo.addColorStop(1, 'rgba(92, 230, 122, 0)');
  } else {
    halo.addColorStop(0, 'rgba(190, 255, 255, 0.92)');
    halo.addColorStop(0.5, 'rgba(77, 208, 196, 0.45)');
    halo.addColorStop(1, 'rgba(77, 208, 196, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 96 * pulse, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 3; i >= 0; i--) {
    const r = (24 + i * 16) * pulse;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = isBolusExit
      ? ['#FEF08A', '#86EFAC', '#4ADE80', '#16A34A'][i]
      : ['#FFFFFF', '#A5F3FC', '#38BDF8', '#0284C7'][i];
    ctx.fill();
    ctx.lineWidth = i === 3 ? 4.5 : 2.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  ctx.rotate(time * 3.2);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(0, 0, 34, a, a + 0.85);
    ctx.stroke();
  }
  ctx.restore();

  const bob = Math.sin(time * 3.8) * 4;
  ctx.save();
  ctx.font = '700 13px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  const label = isBolusExit ? 'SORTIE !' : 'VALVE SUIVANTE';
  const tw = ctx.measureText(label).width;
  roundRectPath(ctx, x - tw / 2 - 12, cy - 102 + bob, tw + 24, 24, 12);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = isBolusExit ? '#15803D' : '#0369A1';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, cy - 89.5 + bob);
  ctx.restore();
}

function drawBolusWall(
  ctx: CanvasRenderingContext2D,
  x: number,
  height: number,
  time: number
) {
  ctx.save();
  for (let y = 110; y < height - 100; y += 92) {
    const wob = Math.sin(time * 4.5 + y * 0.04) * 10;
    const isCarrot = (Math.floor(y / 92) % 3) === 1;
    const isLeaf = (Math.floor(y / 92) % 3) === 2;
    ctx.beginPath();
    if (isCarrot) {
      ctx.arc(x + 26 + wob, y, 42, 0, Math.PI * 2);
      ctx.fillStyle = '#FB923C';
    } else if (isLeaf) {
      ctx.ellipse(x + 22 + wob, y, 52, 34, 0.25, 0, Math.PI * 2);
      ctx.fillStyle = '#4ADE80';
    } else {
      ctx.ellipse(x + 28 + wob, y, 58, 52, -0.1, 0, Math.PI * 2);
      ctx.fillStyle = '#D99345';
    }
    ctx.fill();
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBolusTrapOverlay(
  ctx: CanvasRenderingContext2D,
  vw: number,
  vh: number,
  progress: number,
  time: number
) {
  const ease = Math.min(1, progress);
  const t = ease * ease * (3 - 2 * ease);
  ctx.save();
  ctx.fillStyle = `rgba(122, 66, 22, ${t * 0.85})`;
  ctx.fillRect(0, 0, vw, vh);

  const count = 10;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + time * 0.4;
    const dist = (1 - t * 0.88) * Math.max(vw, vh) * 0.65;
    const cx = vw / 2 + Math.cos(angle) * dist;
    const cy = vh / 2 + Math.sin(angle) * dist;
    const r = Math.min(vw, vh) * (0.16 + (i % 3) * 0.04);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? '#D99345' : i % 3 === 1 ? '#FB923C' : '#4ADE80';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  ctx.font = '700 30px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  ctx.strokeText('PIÉGÉ DANS LE BOL !', vw / 2, vh / 2);
  ctx.fillStyle = '#FCD34D';
  ctx.fillText('PIÉGÉ DANS LE BOL !', vw / 2, vh / 2);
  ctx.restore();
}

function drawPearl(ctx: CanvasRenderingContext2D, p: BiomassPearl, time: number) {
  const bob = Math.sin(time * 4 + p.x * 0.03) * 3;
  const cy = p.y + bob;
  ctx.save();
  const glow = ctx.createRadialGradient(p.x, cy, 2, p.x, cy, 18);
  glow.addColorStop(0, 'rgba(255, 224, 102, 0.45)');
  glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, cy, 18, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(p.x - 2.5, cy - 3, 1, p.x, cy, 9);
  g.addColorStop(0, '#FFF7D6');
  g.addColorStop(1, '#FFC93C');
  ctx.beginPath();
  ctx.arc(p.x, cy, 8.2, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x + 1.5, cy + 1.5, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = '#F59E0B';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x - 2.6, cy - 2.8, 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fill();
  ctx.restore();
}

function drawBioGift(ctx: CanvasRenderingContext2D, gift: BioGift, time: number) {
  const bob = Math.sin(time * 3.4 + gift.x * 0.02) * 6;
  const cx = gift.x;
  const cy = gift.y + bob;

  ctx.save();
  // Halo biologique doux
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 38);
  glow.addColorStop(0, `${gift.color}CC`);
  glow.addColorStop(1, `${gift.color}00`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(time * 2.2 + gift.x) * 0.12);

  if (gift.kind === 'atp') {
    // Pile énergétique d'ATP avec éclair
    roundRectPath(ctx, -16, -20, 32, 40, 10);
    ctx.fillStyle = '#FFD147';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    roundRectPath(ctx, -7, -25, 14, 7, 3);
    ctx.fillStyle = '#FFF4EC';
    ctx.fill();
    ctx.stroke();
    // Éclair
    ctx.beginPath();
    ctx.moveTo(2, -12);
    ctx.lineTo(-7, 2);
    ctx.lineTo(0, 2);
    ctx.lineTo(-3, 13);
    ctx.lineTo(8, -2);
    ctx.lineTo(1, -2);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (gift.kind === 'glucose') {
    // Cristal hexagonal de glucose
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const sx = Math.cos(a) * 20;
      const sy = Math.sin(a) * 20;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fillStyle = '#52D1FF';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const sx = Math.cos(a) * 9;
      const sy = Math.sin(a) * 9;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fillStyle = '#DCF7FF';
    ctx.fill();
  } else if (gift.kind === 'oxygen') {
    // Double molécule O₂
    ctx.strokeStyle = INK;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();
    for (const ox of [-11, 11]) {
      ctx.beginPath();
      ctx.arc(ox, 0, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#FF758F';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#FFE3EA';
      ctx.beginPath();
      ctx.arc(ox - 4, -4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (gift.kind === 'vitamin_c') {
    // Quartier d'agrume Vitamine C
    ctx.beginPath();
    ctx.arc(0, 4, 21, Math.PI, 0, false);
    ctx.closePath();
    ctx.fillStyle = '#FF9F43';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 4, 15, Math.PI + 0.14, -0.14, false);
    ctx.closePath();
    ctx.fillStyle = '#FFE394';
    ctx.fill();
    ctx.strokeStyle = '#FF9F43';
    ctx.lineWidth = 2;
    for (const a of [Math.PI * 1.25, Math.PI * 1.5, Math.PI * 1.75]) {
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(Math.cos(a) * 15, 4 + Math.sin(a) * 15);
      ctx.stroke();
    }
  } else if (gift.kind === 'calcium') {
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.quadraticCurveTo(0, -11, 12, -16);
    ctx.quadraticCurveTo(18, -8, 15, 6);
    ctx.quadraticCurveTo(12, 19, 7, 17);
    ctx.quadraticCurveTo(0, 6, -7, 17);
    ctx.quadraticCurveTo(-12, 19, -15, 6);
    ctx.quadraticCurveTo(-18, -8, -12, -16);
    ctx.closePath();
    ctx.fillStyle = '#FFF9F0';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6, -6, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (gift.kind === 'fluoride') {
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(16, -12);
    ctx.lineTo(16, 2);
    ctx.quadraticCurveTo(16, 15, 0, 21);
    ctx.quadraticCurveTo(-16, 15, -16, 2);
    ctx.lineTo(-16, -12);
    ctx.closePath();
    ctx.fillStyle = '#7CF2D4';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 1);
    ctx.lineTo(-1, 6);
    ctx.lineTo(7, -5);
    ctx.stroke();
  } else if (gift.kind === 'amylase') {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 19, 0.35, Math.PI * 2 - 0.35);
    ctx.closePath();
    ctx.fillStyle = '#FF9F43';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-3, -9, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (gift.kind === 'water') {
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.bezierCurveTo(16, -2, 18, 18, 0, 19);
    ctx.bezierCurveTo(-18, 18, -16, -2, 0, -21);
    ctx.closePath();
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.ellipse(-5, 3, 3.5, 6.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (gift.kind === 'antibody') {
    // Anticorps IgG en forme de Y souriant !
    ctx.strokeStyle = INK;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(0, 0);
    ctx.lineTo(-14, -14);
    ctx.moveTo(0, 0);
    ctx.lineTo(14, -14);
    ctx.stroke();

    ctx.strokeStyle = '#4DD0C4';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(0, 0);
    ctx.lineTo(-14, -14);
    ctx.moveTo(0, 0);
    ctx.lineTo(14, -14);
    ctx.stroke();
  } else {
    // Trésors de L'Œsophage (12) et de L'Estomac (10)
    ctx.fillStyle = gift.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    if (gift.kind === 'lysozyme') {
      // Bouclier-goutte antibactérien de la salive
      ctx.beginPath();
      ctx.moveTo(0, -19);
      ctx.quadraticCurveTo(17, -4, 15, 8);
      ctx.quadraticCurveTo(12, 19, 0, 20);
      ctx.quadraticCurveTo(-12, 19, -15, 8);
      ctx.quadraticCurveTo(-17, -4, 0, -19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-3, -6, 6, 15);
      ctx.fillRect(-7.5, -1.5, 15, 6);
    } else if (gift.kind === 'lingual_lipase') {
      // Croissant d'enzyme dorée
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0.25, Math.PI * 1.85);
      ctx.quadraticCurveTo(-3, 0, Math.cos(0.25) * 18, Math.sin(0.25) * 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFF7D6';
      ctx.beginPath();
      ctx.arc(-5, -7, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (gift.kind === 'proline') {
      // Cristal violet lissant
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(14, -4);
      ctx.lineTo(0, 20);
      ctx.lineTo(-14, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F3E8FF';
      ctx.beginPath();
      ctx.arc(-3, -5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (gift.kind === 'mucin' || gift.kind === 'saliva_drop') {
      ctx.beginPath();
      ctx.moveTo(0, -19);
      ctx.bezierCurveTo(15, -2, 16, 17, 0, 18);
      ctx.bezierCurveTo(-16, 17, -15, -2, 0, -19);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-5, 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (gift.kind === 'hydrochloric' || gift.kind === 'pepsin') {
      // Fiole brillante d'acide / enzyme gastrique
      roundRectPath(ctx, -12, -8, 24, 24, 9);
      ctx.fill();
      ctx.stroke();
      roundRectPath(ctx, -6, -18, 12, 10, 3);
      ctx.fillStyle = '#FEF9C3';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-4, 2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (gift.kind === 'mucus_coat' || gift.kind === 'probiotic') {
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-5, -5, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(-4, 2, 2.2, 0, Math.PI * 2);
      ctx.arc(4, 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (gift.kind === 'fiber' || gift.kind === 'collagen' || gift.kind === 'myosin') {
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.moveTo(-14, 14);
      ctx.quadraticCurveTo(0, -6, 14, -14);
      ctx.stroke();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = gift.color;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const sx = Math.cos(a) * 18;
        const sy = Math.sin(a) * 18;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-5, -5, 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, time: number) {
  ctx.save();
  const cx = e.x + e.w / 2;
  const cy = e.y + e.h / 2;
  ctx.translate(cx, cy + e.h * 0.5);

  if (!e.alive) {
    if (e.absorbed) {
      const s = Math.max(0.01, e.defeatTimer / 0.25);
      ctx.scale(s, s);
    } else {
      ctx.scale(1.38, 0.34);
    }
  }
  ctx.translate(0, -e.h * 0.5);

  if (e.kind === 'white_cell') {
    const isShooter = Boolean(e.shoots);
    const tele = isShooter ? Math.max(0, Math.min(1, e.shootTelegraph ?? 0)) : 0;

    if (tele > 0) {
      ctx.scale(1 + tele * 0.12, 1 - tele * 0.06);
    }

    // Pointes d'anticorps rouges autour des tireurs
    if (isShooter) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + time * 0.9;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 27, Math.sin(a) * 23, 4.4, 0, Math.PI * 2);
        ctx.fillStyle = '#FF5D73';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
      // Bec canonical dans la direction de tir
      const nozzleX = e.dir * 24;
      roundRectPath(ctx, nozzleX - 8, -5, 16, 11, 5);
      ctx.fillStyle = tele > 0.25 ? '#FF5D73' : '#FFA4B2';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }

    // Corps : globule blanc à pseudopodes ondulants
    blobPath(ctx, 23, 19, time * 1.6 + e.x * 0.02);
    const bodyG = ctx.createRadialGradient(-6, -8, 4, 0, 0, 30);
    bodyG.addColorStop(0, '#FFFFFF');
    bodyG.addColorStop(1, isShooter && tele > 0.3 ? '#FFE4E8' : '#E3F2FF');
    ctx.fillStyle = bodyG;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = isShooter ? '#9B1D3B' : INK;
    ctx.stroke();

    // Noyau bleu décentré
    ctx.beginPath();
    ctx.ellipse(-5, 3, 10, 8, 0.25, 0, Math.PI * 2);
    ctx.fillStyle = isShooter ? '#FFC2CC' : '#BFDBFE';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(42, 17, 35, 0.25)';
    ctx.stroke();

    // Yeux expressifs
    for (const ex of [-7, 7]) {
      ctx.beginPath();
      ctx.arc(ex, -7, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex + e.dir * 1.6, -6.4, 2.1, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13, isShooter ? -15 : -13);
    ctx.lineTo(-4, isShooter ? -11 : -10);
    ctx.moveTo(13, isShooter ? -15 : -13);
    ctx.lineTo(4, isShooter ? -11 : -10);
    ctx.stroke();

    // Bulle qui se charge devant le bec avant le tir
    if (isShooter && tele > 0.1) {
      ctx.beginPath();
      ctx.arc(e.dir * 32, 0, 2.5 + tele * 6, 0, Math.PI * 2);
      ctx.fillStyle = '#FF758F';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  } else if (e.kind === 'lymphocyte') {
    // Lymphocyte : amibe à pseudopodes avec gros noyau
    blobPath(ctx, 21, 21, time * 2 + e.x * 0.03, 7);
    const lg = ctx.createRadialGradient(-6, -6, 3, 0, 0, 26);
    lg.addColorStop(0, '#DFF6FF');
    lg.addColorStop(1, '#48B5E8');
    ctx.fillStyle = lg;
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 4, 10, 8, 0.2, 0, Math.PI * 2);
    ctx.fillStyle = '#0E7490';
    ctx.fill();
    for (const ex of [-6, 6]) {
      ctx.beginPath();
      ctx.arc(ex, -8, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ex + e.dir, -8, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    }
  } else if (e.kind === 'lysosome') {
    // Lysosome : vésicule digestive avec granules enzymatiques
    const shake = e.state === 'warn' ? Math.sin(time * 48) * 3 : 0;
    ctx.translate(shake, 0);
    blobPath(ctx, 22, 22, 1.3, 8);
    const lg = ctx.createRadialGradient(-6, -8, 3, 0, 0, 28);
    lg.addColorStop(0, '#F3D9FF');
    lg.addColorStop(1, '#A855F7');
    ctx.fillStyle = lg;
    ctx.fill();
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + time * 0.8;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 11, Math.sin(a) * 10 + 5, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = '#7E22CE';
      ctx.fill();
    }
    for (const ex of [-7, 7]) {
      ctx.beginPath();
      ctx.arc(ex, -6, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex, -5, 2, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -13);
    ctx.lineTo(-4, -10);
    ctx.moveTo(12, -13);
    ctx.lineTo(4, -10);
    ctx.stroke();
  } else if (e.kind === 'spore') {
    // Spore : vésicule épineuse pulsatile
    const pulse = 1 + Math.sin(time * 5 + e.timer) * 0.07;
    ctx.scale(pulse, pulse);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + time * 0.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.16) * 15, Math.sin(a - 0.16) * 15);
      ctx.lineTo(Math.cos(a) * 25, Math.sin(a) * 25);
      ctx.lineTo(Math.cos(a + 0.16) * 15, Math.sin(a + 0.16) * 15);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#C084FC' : '#A3E635';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    const sg = ctx.createRadialGradient(-5, -5, 2, 0, 0, 18);
    sg.addColorStop(0, '#E9D5FF');
    sg.addColorStop(1, '#A855F7');
    ctx.fillStyle = sg;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    for (const ex of [-5, 5]) {
      ctx.beginPath();
      ctx.arc(ex, -2, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ECFCCB';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex, -2, 1.6, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    }
  } else if (e.kind === 'helicobacter') {
    // Helicobacter : corps spiralé en spires avec flagelles
    const dir = e.dir || 1;
    ctx.scale(dir, 1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (const fy of [-6, 0, 6]) {
      const wave = Math.sin(time * 14 + fy) * 4;
      ctx.beginPath();
      ctx.moveTo(-20, fy);
      ctx.quadraticCurveTo(-30, fy + wave, -38, fy - wave * 0.6);
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const sx = -12 + i * 12;
      ctx.beginPath();
      ctx.ellipse(sx, 0, 8, 15, 0, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#FB923C' : '#FDBA74';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(14, -4, 4.6, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(15.5, -4, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  } else if (e.kind === 'pepsin_blob') {
    // Pepsine : goutte d'acide pointed avec bec cracheur
    const tele = Math.max(0, Math.min(1, e.shootTelegraph ?? 0));
    ctx.scale(1 + tele * 0.12, 1 - tele * 0.06);
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.bezierCurveTo(14, -12, 22, -2, 22, 6);
    ctx.bezierCurveTo(22, 18, 12, 24, 0, 24);
    ctx.bezierCurveTo(-12, 24, -22, 18, -22, 6);
    ctx.bezierCurveTo(-22, -2, -14, -12, 0, -26);
    ctx.closePath();
    const pg = ctx.createLinearGradient(0, -26, 0, 24);
    pg.addColorStop(0, tele > 0.2 ? '#ECFCCB' : '#D9F99D');
    pg.addColorStop(1, '#65A30D');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    roundRectPath(ctx, e.dir * 18 - 7, 0, 14, 10, 4);
    ctx.fillStyle = '#A855F7';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    for (const ex of [-7, 7]) {
      ctx.beginPath();
      ctx.arc(ex, 2, 4.4, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + e.dir * 1.4, 2, 2, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    }
    if (tele > 0.1) {
      ctx.beginPath();
      ctx.arc(e.dir * 28, 5, 3 + tele * 6, 0, Math.PI * 2);
      ctx.fillStyle = '#C084FC';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
    }
  } else {
    // Microbe : corps en haricot orange + flagelle ondulant
    const bounce = Math.abs(Math.sin(time * 7 + e.x * 0.08)) * 3;
    ctx.translate(0, -bounce);
    ctx.scale(e.dir, 1);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const wave = Math.sin(time * 10 + e.x * 0.1) * 4;
    ctx.beginPath();
    ctx.moveTo(-10, 3);
    ctx.quadraticCurveTo(-20, 3 + wave, -28, -3 + wave);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-12, 6);
    ctx.bezierCurveTo(-16, -8, -4, -14, 4, -10);
    ctx.bezierCurveTo(14, -6, 16, 8, 6, 11);
    ctx.bezierCurveTo(-2, 14, -8, 12, -12, 6);
    ctx.closePath();
    const mg = ctx.createLinearGradient(0, -12, 0, 12);
    mg.addColorStop(0, '#FFC06B');
    mg.addColorStop(1, '#F97316');
    ctx.fillStyle = mg;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-2, -6, 5, 3, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fill();

    for (const ex of [2, 9]) {
      ctx.beginPath();
      ctx.arc(ex, -1, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 0.9, -1, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile, time: number) {
  ctx.save();
  const dir = p.vx >= 0 ? 1 : -1;

  // Petite traînée de micro-bulles derrière le tir
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(p.x - dir * i * 11, p.y + Math.sin(time * 18 + i) * 1.5, Math.max(2, p.r * (0.45 - i * 0.14)), 0, Math.PI * 2);
    ctx.fillStyle = p.toxic ? 'rgba(192, 132, 252, 0.52)' : 'rgba(255, 117, 143, 0.45)';
    ctx.fill();
  }

  ctx.translate(p.x, p.y);
  ctx.beginPath();
  ctx.arc(0, 0, p.r, 0, Math.PI * 2);
  ctx.fillStyle = p.color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = p.toxic ? '#4C1D95' : INK;
  ctx.stroke();

  // Reflet blanc BD
  ctx.beginPath();
  ctx.arc(-p.r * 0.3, -p.r * 0.3, p.r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  if (p.toxic) {
    // Bulle toxique violette à l'intérieur
    ctx.beginPath();
    ctx.arc(p.r * 0.25, p.r * 0.22, p.r * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = '#A855F7';
    ctx.fill();
  } else {
    // Mini Y d'anticorps à l'intérieur
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, 0);
    ctx.lineTo(-3, -3);
    ctx.moveTo(0, 0);
    ctx.lineTo(3, -3);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCheckpoint(ctx: CanvasRenderingContext2D, cp: Checkpoint, active: boolean, time: number) {
  ctx.save();
  roundRectPath(ctx, cp.x - 4, cp.y - 54, 8, 56, 4);
  const pg = ctx.createLinearGradient(cp.x - 4, 0, cp.x + 4, 0);
  pg.addColorStop(0, '#FFF4EC');
  pg.addColorStop(1, '#E8CFC8');
  ctx.fillStyle = pg;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  const pulse = active ? 1 + Math.sin(time * 4.5) * 0.08 : 1;
  ctx.translate(cp.x, cp.y - 60);
  ctx.scale(pulse, pulse);
  if (active) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
    glow.addColorStop(0, 'rgba(92, 230, 122, 0.5)');
    glow.addColorStop(1, 'rgba(92, 230, 122, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  blobPath(ctx, 13, 13, time * 1.5, 7);
  const bg = ctx.createRadialGradient(-4, -4, 2, 0, 0, 15);
  if (active) {
    bg.addColorStop(0, '#D9FBE7');
    bg.addColorStop(1, '#5CE67A');
  } else {
    bg.addColorStop(0, '#FFFFFF');
    bg.addColorStop(1, '#FFD6D6');
  }
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(2, 2, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = active ? '#15803D' : '#E8486B';
  ctx.fill();
  ctx.restore();
}

function drawSign(ctx: CanvasRenderingContext2D, sign: AnatomySign, time: number) {
  ctx.save();
  roundRectPath(ctx, sign.x - 5, sign.y - 52, 10, 54, 4);
  const pg = ctx.createLinearGradient(sign.x - 5, 0, sign.x + 5, 0);
  pg.addColorStop(0, '#E8A87C');
  pg.addColorStop(1, '#B96A45');
  ctx.fillStyle = pg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.translate(sign.x, sign.y - 58);
  ctx.rotate(Math.sin(time * 1.5 + sign.x) * 0.02);
  roundRectPath(ctx, -26, -16, 54, 38, 10);
  ctx.fillStyle = 'rgba(42, 17, 35, 0.18)';
  ctx.fill();
  roundRectPath(ctx, -28, -22, 56, 38, 10);
  const bg = ctx.createLinearGradient(0, -22, 0, 16);
  bg.addColorStop(0, '#FFFDF8');
  bg.addColorStop(1, '#FFE9D9');
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  roundRectPath(ctx, -23, -17, 46, 11, 5);
  ctx.fillStyle = sign.color;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-15, -11.5, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.fillStyle = INK;
  roundRectPath(ctx, -18, 0, 36, 4, 2);
  ctx.fill();
  ctx.fillStyle = '#7C4B5E';
  roundRectPath(ctx, -18, 7, 26, 4, 2);
  ctx.fill();
  ctx.restore();
}

function drawNPC(ctx: CanvasRenderingContext2D, npc: BacteriaNPC, time: number) {
  const bob = Math.sin(time * 3 + npc.x * 0.01) * 3.5;
  ctx.save();
  ctx.translate(npc.x, npc.y - 26 + bob);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const wave = Math.sin(time * 6 + side) * 4;
    ctx.beginPath();
    ctx.moveTo(side * 18, 8);
    ctx.quadraticCurveTo(side * 28, 8 + wave, side * 32, 14 + wave * 0.5);
    ctx.stroke();
  }
  blobPath(ctx, 23, 27, time * 1.2 + npc.x * 0.01, 8);
  ctx.fillStyle = npc.color;
  ctx.fill();
  const ng = ctx.createRadialGradient(-8, -12, 3, 0, 0, 36);
  ng.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  ng.addColorStop(0.5, 'rgba(255, 255, 255, 0.08)');
  ng.addColorStop(1, 'rgba(42, 17, 35, 0.18)');
  ctx.fillStyle = ng;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8, 14);
  ctx.bezierCurveTo(-2, 8, 4, 20, 10, 12);
  ctx.strokeStyle = npc.accentColor;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();
  if (npc.hat === 'beret') {
    ctx.fillStyle = npc.accentColor;
    ctx.beginPath();
    ctx.ellipse(2, -28, 22, 9, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-8, -5, 6.5, 0, Math.PI * 2);
    ctx.arc(8, -5, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-9, -6, 9, 0, Math.PI * 2);
    ctx.arc(9, -6, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = npc.accentColor;
    ctx.beginPath();
    ctx.arc(-9, -6, 5, 0, Math.PI * 2);
    ctx.arc(9, -6, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-7, -4, 3, 0, Math.PI * 2);
  ctx.arc(7, -4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 5, 8, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function traceSmoothContour(
  ctx: CanvasRenderingContext2D,
  verts: Array<{x: number; y: number}>
) {
  const n = verts.length;
  const last = verts[n - 1];
  const first = verts[0];
  ctx.beginPath();
  ctx.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
  for (let i = 0; i < n; i++) {
    const curr = verts[i];
    const next = verts[(i + 1) % n];
    ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) / 2, (curr.y + next.y) / 2);
  }
  ctx.closePath();
}

function drawSoftBodyPlayer(ctx: CanvasRenderingContext2D, p: PlayerRenderState, time: number) {
  if (p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0) return;
  const verts = p.vertices;
  if (verts.length < 6) return;

  const SLIME_INK = '#0C3B4D';
  const isFlat = p.puddle || p.squeezing === 'horizontal';
  const isNarrow = p.squeezing === 'vertical';
  const isResting = Math.abs(p.vx) < 20 && Math.abs(p.vy) < 30 && !isFlat && p.clingDir === 'none';

  // Calcul d'une silhouette gélatineuse arrondie et légèrement asymétrique sans modifier la physique
  const speedRatio = Math.max(-1, Math.min(1, p.vx / 320));
  const vyRatio = Math.max(-1, Math.min(1, p.vy / 580));
  const breath = isResting ? Math.sin(time * 2.5) * 0.045 : 0;
  const renderVerts = verts.map((v, idx) => {
    const dx = v.x - p.cx;
    const dy = v.y - p.cy;
    const ang = Math.atan2(dy, dx);
    const sinA = Math.sin(ang);
    const cosA = Math.cos(ang);

    // Base plus large et souple vers le bas (gelée posée) + dôme asymétrique
    let sx = 1 + breath;
    let sy = 1 - breath * 0.8;

    if (!isNarrow) {
      if (sinA > 0.05) {
        sx += sinA * (isFlat ? 0.06 : 0.14);
      } else {
        sx -= Math.abs(sinA) * 0.06;
      }
    }

    // Étirement / traînée souple pendant le déplacement et les sauts
    const topFactor = Math.max(0, -sinA);
    const botFactor = Math.max(0, sinA);
    let lagX = -speedRatio * (topFactor * 5.2 - botFactor * 1.8);
    if (isNarrow) lagX *= 0.25;

    // Micro-asymétrie organique + ondulations visqueuses de surface
    const asym =
      Math.sin(ang * 2 + p.facing * 0.55) * (isNarrow ? 0.4 : 1.35) +
      Math.cos(ang * 3 - time * 2.1 + idx * 0.15) * (isNarrow ? 0.35 : 0.95);
    const ripple = Math.sin(ang * 4 + time * (Math.abs(p.vx) > 40 ? 6.4 : 3.1)) * (isFlat ? 0.45 : 0.85);

    // Adhérence contre les parois : le côté collé s'élargit contre le mur
    let clingShiftX = 0;
    let clingShiftY = 0;
    if (p.clingDir === 'left' && cosA < 0) clingShiftX = -2.2;
    else if (p.clingDir === 'right' && cosA > 0) clingShiftX = 2.2;
    else if (p.clingDir === 'top' && sinA < 0) clingShiftY = -2.2;

    // Saut (étirement vertical) & chute
    const jumpStretch = vyRatio < -0.15 ? -vyRatio * 0.11 : 0;
    sy += jumpStretch;
    sx -= jumpStretch * 0.45;

    let nx = p.cx + dx * sx + lagX + cosA * (asym + ripple) + clingShiftX;
    let ny = p.cy + dy * sy + sinA * (asym * 0.7 + ripple * 0.65) + clingShiftY;

    if (isFlat && ny < p.cy - p.ry - 2) ny = p.cy - p.ry - 2;
    if (isNarrow) {
      nx = Math.max(p.cx - p.rx - 2, Math.min(p.cx + p.rx + 2, nx));
    }
    return {x: nx, y: ny};
  });

  ctx.save();

  // Aura douce quand Gloop a reçu l'enduit anti-plasma de Muco
  if (p.hasPlasmaShield && !p.puddle && p.acidShieldRatio <= 0) {
    ctx.beginPath();
    ctx.arc(p.cx, p.cy, Math.max(p.rx, p.ry) + 7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.56)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Bouclier anti-acide temporaire turquoise/doré bien visible !
  if (p.acidShieldRatio > 0) {
    const r = Math.max(p.rx, p.ry) + 12;
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.cx, p.cy, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(45, 212, 191, 0.20)';
    ctx.fill();
    ctx.strokeStyle = p.acidShieldRatio < 0.25 && Math.floor(time * 12) % 2 === 0 ? '#FACC15' : '#2DD4BF';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.cx, p.cy, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.acidShieldRatio);
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
  }

  // Sillage de vitesse cyan quand Gloop glisse sur la salive
  if (p.onSaliva && Math.abs(p.vx) > 65) {
    const dir = p.vx >= 0 ? -1 : 1;
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 255, 255, 0.92)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const sy = p.cy + p.ry * 0.55 - i * 8;
      const sx = p.cx + dir * (p.rx + 6 + (i % 2) * 8);
      const len = 14 + Math.sin(time * 24 + i * 2) * 6;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + dir * len, sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Halo bioluminescent cyan très doux derrière la gelée translucide
  const glowR = Math.max(p.rx, p.ry) * 1.45;
  const outerGlow = ctx.createRadialGradient(p.cx, p.cy, glowR * 0.25, p.cx, p.cy, glowR);
  outerGlow.addColorStop(0, p.poisoned ? 'rgba(192, 132, 252, 0.28)' : 'rgba(56, 242, 232, 0.26)');
  outerGlow.addColorStop(1, 'rgba(56, 242, 232, 0)');
  ctx.fillStyle = outerGlow;
  ctx.beginPath();
  ctx.arc(p.cx, p.cy, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Corps en gélatine turquoise translucide (aucun membre permanent)
  traceSmoothContour(ctx, renderVerts);
  const bodyGrad = ctx.createRadialGradient(
    p.cx - p.rx * 0.28,
    p.cy - p.ry * 0.35,
    Math.max(3, Math.min(p.rx, p.ry) * 0.16),
    p.cx + p.rx * 0.08,
    p.cy + p.ry * 0.12,
    Math.max(p.rx, p.ry) * 1.38
  );
  if (p.poisoned) {
    bodyGrad.addColorStop(0, 'rgba(233, 213, 255, 0.72)');
    bodyGrad.addColorStop(0.45, 'rgba(168, 85, 247, 0.68)');
    bodyGrad.addColorStop(1, 'rgba(88, 28, 135, 0.84)');
  } else if (p.puffing) {
    bodyGrad.addColorStop(0, 'rgba(218, 255, 253, 0.66)');
    bodyGrad.addColorStop(0.5, 'rgba(72, 236, 228, 0.62)');
    bodyGrad.addColorStop(1, 'rgba(14, 165, 178, 0.78)');
  } else if (p.clingDir !== 'none') {
    bodyGrad.addColorStop(0, 'rgba(182, 255, 250, 0.76)');
    bodyGrad.addColorStop(0.48, 'rgba(38, 224, 212, 0.72)');
    bodyGrad.addColorStop(1, 'rgba(11, 138, 146, 0.85)');
  } else {
    bodyGrad.addColorStop(0, 'rgba(176, 255, 250, 0.70)');
    bodyGrad.addColorStop(0.45, 'rgba(42, 228, 218, 0.68)');
    bodyGrad.addColorStop(1, 'rgba(10, 147, 166, 0.82)');
  }
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  // Profondeur interne, bulles visibles et reflets cyan (clippés dans la gelée)
  ctx.save();
  traceSmoothContour(ctx, renderVerts);
  ctx.clip();

  // Noyau interne doux de cellule expérimentale (profondeur visqueuse)
  const coreX = p.cx - speedRatio * 3.5 + p.facing * 1.2;
  const coreY = p.cy + p.ry * 0.14 - vyRatio * 2.5;
  const coreR = Math.max(8, Math.min(p.rx, p.ry) * (p.puffing ? 0.62 : 0.72));
  const coreGrad = ctx.createRadialGradient(coreX, coreY, 1, coreX, coreY, coreR);
  coreGrad.addColorStop(0, p.poisoned ? 'rgba(107, 33, 168, 0.42)' : 'rgba(6, 95, 118, 0.38)');
  coreGrad.addColorStop(1, 'rgba(6, 95, 118, 0)');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(coreX, coreY, coreR, 0, Math.PI * 2);
  ctx.fill();

  // Poche d'air lumineuse visible quand Gloop se gonfle
  if (p.puffing) {
    ctx.beginPath();
    ctx.ellipse(p.cx, p.cy + 2, p.rx * 0.56, p.ry * 0.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(224, 255, 255, 0.28)';
    ctx.fill();
  }

  // Lumière transmise par le bas de la gelée translucide
  const bounceGrad = ctx.createLinearGradient(0, p.cy, 0, p.cy + p.ry + 4);
  bounceGrad.addColorStop(0, 'rgba(103, 247, 255, 0)');
  bounceGrad.addColorStop(1, 'rgba(148, 255, 252, 0.38)');
  ctx.fillStyle = bounceGrad;
  ctx.fillRect(p.cx - p.rx - 14, p.cy, p.rx * 2 + 28, p.ry + 12);

  // Petites bulles flottantes à l'intérieur de sa matière
  const bubbleSeeds = [
    {ox: -0.52, oy: 0.24, r: 3.1, sp: 1.9, ph: 0.2},
    {ox: 0.54, oy: 0.16, r: 2.5, sp: 2.4, ph: 1.4},
    {ox: -0.34, oy: -0.42, r: 2.1, sp: 2.8, ph: 2.6},
    {ox: 0.36, oy: -0.38, r: 3.4, sp: 1.7, ph: 3.7},
    {ox: 0.08, oy: 0.48, r: 2.4, sp: 2.2, ph: 4.5},
    {ox: -0.64, oy: -0.08, r: 1.8, sp: 3.1, ph: 5.1},
    {ox: 0.62, oy: 0.42, r: 1.9, sp: 2.5, ph: 0.9},
  ];
  const bScale = Math.min(1.15, Math.max(0.55, Math.min(p.rx, p.ry) / 16));
  for (const b of bubbleSeeds) {
    const floatY = Math.sin(time * b.sp + b.ph) * 2.4;
    const floatX = Math.cos(time * (b.sp * 0.75) + b.ph) * 1.6;
    const bx = p.cx + b.ox * p.rx * 0.85 + floatX - speedRatio * 2.2;
    const by = p.cy + b.oy * p.ry * 0.78 + floatY - vyRatio * 1.8;
    const br = b.r * bScale;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(215, 255, 255, 0.34)';
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = 'rgba(165, 255, 255, 0.72)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx - br * 0.32, by - br * 0.32, Math.max(0.7, br * 0.32), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();
  }

  // Liseré lumineux cyan interne le long de la membrane
  ctx.save();
  ctx.translate(0, 1.5);
  traceSmoothContour(ctx, renderVerts);
  ctx.strokeStyle = p.poisoned ? 'rgba(233, 213, 255, 0.55)' : 'rgba(168, 255, 255, 0.68)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  // Grand reflet cyan-blanc courbé sur la partie supérieure
  ctx.save();
  ctx.translate(p.cx - p.rx * 0.30, p.cy - p.ry * 0.44);
  ctx.rotate(-0.34);
  ctx.fillStyle = 'rgba(225, 255, 255, 0.76)';
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(4.5, p.rx * 0.30), Math.max(2.0, p.ry * 0.16), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Petit éclat cyan secondaire à droite
  ctx.beginPath();
  ctx.ellipse(
    p.cx + p.rx * 0.38,
    p.cy - p.ry * 0.36,
    Math.max(2.0, p.rx * 0.11),
    Math.max(1.3, p.ry * 0.08),
    0.42,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = 'rgba(125, 249, 255, 0.84)';
  ctx.fill();

  ctx.restore();

  // Contour net organique extérieur
  traceSmoothContour(ctx, renderVerts);
  ctx.lineWidth = 3.1;
  ctx.strokeStyle = p.poisoned ? '#4C1D95' : SLIME_INK;
  ctx.stroke();

  // --- VISAGE EXPRESSIF (Grands yeux ovales, pupilles bleu foncé, reflets blancs & petite bouche) ---
  const flatScaleY = isFlat ? 0.58 : 1;
  const narrowScaleX = isNarrow ? 0.78 : 1;
  const eyeSpread = isNarrow ? 4.8 : isFlat ? 9.4 : p.puffing ? 9.6 : 8.4;
  const faceOffsetX = speedRatio * 2.4 + p.facing * (isNarrow ? 0.4 : 1.1);
  const faceY = p.cy - (isFlat ? 0.5 : p.ry * 0.08) + vyRatio * 1.4;

  // États émotionnels liés aux animations existantes
  const isHurt = p.hurtTimer > 0 || p.paralyzed;
  const isWorried = !isHurt && (p.poisoned || p.slowed || p.reversed || (p.puffing && p.air < 0.28));
  const isSurprise = !isHurt && !isWorried && (Math.abs(p.vy) > 350 || (p.vy < -220 && !p.puffing));
  const isHappy = !isHurt && !isWorried && (p.happyTimer > 0 || p.swellBonus > 0.28);
  const isDetermined = !isHurt && !isWorried && !isSurprise && !isHappy && (Math.abs(p.vx) > 195 || p.onSaliva || p.clingDir !== 'none');

  // Clignement naturel au repos / en déplacement doux
  const blinkPhase = time % 3.9;
  const isBlinking =
    !isHurt &&
    !isSurprise &&
    ((blinkPhase > 3.68 && blinkPhase < 3.80) || (time % 11.4 > 11.24 && time % 11.4 < 11.34));

  // Regard curieux autour de lui quand Gloop est immobile
  let lookX = Math.max(-2.6, Math.min(2.6, p.vx * 0.008 + p.facing * 1.1));
  let lookY = Math.max(-2.0, Math.min(2.0, p.vy * 0.0045));
  if (isResting && !isHurt && !isHappy) {
    const glance = Math.sin(time * 1.35);
    const glanceY = Math.sin(time * 0.85 + 1.1);
    lookX = Math.abs(glance) > 0.55 ? Math.sign(glance) * 1.9 : p.facing * 0.8;
    lookY = glanceY > 0.65 ? -1.1 : 0.1;
  }

  // Petites joues douces sous les yeux (sauf si trop aplati)
  if (!isFlat && !isNarrow) {
    ctx.fillStyle = isHappy
      ? 'rgba(255, 130, 165, 0.56)'
      : isWorried
      ? 'rgba(147, 197, 253, 0.32)'
      : 'rgba(255, 145, 175, 0.42)';
    const cheekRx = p.puffing || isHappy ? 4.4 : 3.2;
    const cheekRy = p.puffing || isHappy ? 2.6 : 1.9;
    ctx.beginPath();
    ctx.ellipse(p.cx + faceOffsetX - eyeSpread - 5.2, faceY + 6.8, cheekRx, cheekRy, 0, 0, Math.PI * 2);
    ctx.ellipse(p.cx + faceOffsetX + eyeSpread + 5.2, faceY + 6.8, cheekRx, cheekRy, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grands yeux ovales expressifs
  const baseEyeRx = (isSurprise ? 6.0 : 5.7) * narrowScaleX;
  const baseEyeRy = (isSurprise ? 8.2 : 7.5) * flatScaleY;

  for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
    const ex = sideIdx === 0 ? -eyeSpread : eyeSpread;
    const eyeCx = p.cx + faceOffsetX + ex;
    const eyeCy = faceY;
    // Légère asymétrie expressive pour l'attitude curieuse/déterminée
    const eyeRy = baseEyeRy * (sideIdx === 1 && !isSurprise ? 0.96 : 1);

    if (isHurt) {
      // Yeux fermés en > < expressif quand blessé ou électrocuté
      const dir = sideIdx === 0 ? 1 : -1;
      ctx.strokeStyle = SLIME_INK;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(eyeCx - 3.6 * dir, eyeCy - 3.2 * flatScaleY);
      ctx.lineTo(eyeCx + 2.8 * dir, eyeCy);
      ctx.lineTo(eyeCx - 3.6 * dir, eyeCy + 3.2 * flatScaleY);
      ctx.stroke();
      continue;
    }

    if (isBlinking) {
      ctx.strokeStyle = SLIME_INK;
      ctx.lineWidth = 2.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(eyeCx, eyeCy + 1.2, baseEyeRx * 0.88, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      continue;
    }

    // Sclère ovale blanche lumineuse
    ctx.fillStyle = '#F7FFFF';
    ctx.beginPath();
    ctx.ellipse(eyeCx, eyeCy, baseEyeRx, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = SLIME_INK;
    ctx.stroke();

    // Clip dans l'œil ovale pour la pupille bleu foncé & paupière expressive
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(eyeCx, eyeCy, baseEyeRx - 0.6, Math.max(2, eyeRy - 0.6), 0, 0, Math.PI * 2);
    ctx.clip();

    const pupilScale = isSurprise ? 0.78 : isHappy ? 1.08 : 1;
    const pupilRx = 3.55 * narrowScaleX * pupilScale;
    const pupilRy = 4.65 * flatScaleY * pupilScale;
    const pxPos = eyeCx + lookX * narrowScaleX;
    const pyPos = eyeCy + lookY * flatScaleY;

    // Pupille bleu foncé profonde avec halo d'iris bleu nuit
    const pupilGrad = ctx.createRadialGradient(pxPos, pyPos - 1, 0.6, pxPos, pyPos, pupilRy * 1.15);
    pupilGrad.addColorStop(0, '#041230');
    pupilGrad.addColorStop(0.65, '#0B2B66');
    pupilGrad.addColorStop(1, '#12468A');
    ctx.fillStyle = pupilGrad;
    ctx.beginPath();
    ctx.ellipse(pxPos, pyPos, pupilRx, pupilRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Petits reflets blancs dans les yeux (éclat principal + micro-étincelle)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(
      pxPos - pupilRx * 0.34,
      pyPos - pupilRy * 0.38,
      Math.max(1.0, 1.45 * narrowScaleX),
      Math.max(0.8, 1.65 * flatScaleY),
      -0.3,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.beginPath();
    ctx.arc(pxPos + pupilRx * 0.32, pyPos + pupilRy * 0.36, Math.max(0.6, 0.75 * flatScaleY), 0, Math.PI * 2);
    ctx.fill();

    // Paupière supérieure expressive selon l'émotion (inquiétude ou détermination)
    if (isWorried || isDetermined) {
      const slope = isWorried ? (sideIdx === 0 ? -2.2 : 2.2) : sideIdx === 0 ? 1.8 : -1.8;
      ctx.fillStyle = 'rgba(42, 228, 218, 0.85)';
      ctx.beginPath();
      ctx.moveTo(eyeCx - baseEyeRx - 2, eyeCy - eyeRy - 2);
      ctx.lineTo(eyeCx + baseEyeRx + 2, eyeCy - eyeRy - 2);
      ctx.lineTo(eyeCx + baseEyeRx + 2, eyeCy - eyeRy * 0.42 + slope);
      ctx.lineTo(eyeCx - baseEyeRx - 2, eyeCy - eyeRy * 0.42 - slope);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = SLIME_INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(eyeCx - baseEyeRx, eyeCy - eyeRy * 0.42 - slope);
      ctx.lineTo(eyeCx + baseEyeRx, eyeCy - eyeRy * 0.42 + slope);
      ctx.stroke();
    }

    ctx.restore();
  }

  // Petite bouche expressive adaptée aux animations
  if (!isFlat || isHurt || isHappy) {
    const mx = p.cx + faceOffsetX;
    const my = faceY + (isFlat ? 4.2 : 7.6);
    ctx.save();
    ctx.strokeStyle = SLIME_INK;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (p.puffing) {
      // Petite bouche pincée en 'w' / bulle d'air retenue
      ctx.beginPath();
      ctx.moveTo(mx - 3.6, my + 0.5);
      ctx.quadraticCurveTo(mx, my - 2.4, mx + 3.6, my + 0.5);
      ctx.stroke();
    } else if (isHurt) {
      // Petite bouche ondulée de frayeur
      ctx.beginPath();
      ctx.moveTo(mx - 4.2, my + 1);
      ctx.quadraticCurveTo(mx - 2, my - 2, mx, my + 1);
      ctx.quadraticCurveTo(mx + 2, my + 3.2, mx + 4.2, my + 0.8);
      ctx.stroke();
    } else if (isWorried) {
      // Petite moue inquiète
      ctx.beginPath();
      ctx.moveTo(mx - 3.8, my + 1.4);
      ctx.quadraticCurveTo(mx, my - 1.4, mx + 3.8, my + 1.4);
      ctx.stroke();
    } else if (isSurprise) {
      // Petit 'o' curieux et surpris
      ctx.fillStyle = '#0E3B52';
      ctx.beginPath();
      ctx.ellipse(mx, my + 1, 2.4, 3.1 * flatScaleY, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (isHappy) {
      // Grand sourire joyeux avec petite langue rose
      ctx.beginPath();
      ctx.moveTo(mx - 4.8, my - 0.5);
      ctx.lineTo(mx + 4.8, my - 0.5);
      ctx.quadraticCurveTo(mx + 4.4, my + 5.6, mx, my + 5.6);
      ctx.quadraticCurveTo(mx - 4.4, my + 5.6, mx - 4.8, my - 0.5);
      ctx.closePath();
      ctx.fillStyle = '#133C55';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FF7FA0';
      ctx.beginPath();
      ctx.ellipse(mx, my + 3.6, 2.5, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isDetermined) {
      // Petit sourire malicieux / déterminé
      ctx.beginPath();
      ctx.moveTo(mx - 3.8, my + 0.2);
      ctx.quadraticCurveTo(mx + 0.5, my + 3.2, mx + 4.2, my - 0.8);
      ctx.stroke();
    } else {
      // Petit sourire doux curieux en forme de 'w' / arc souple
      ctx.beginPath();
      ctx.arc(mx, my - 0.8, 3.8, 0.16 * Math.PI, 0.84 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Malus visuels sur Gloop : ralenti, inversé, paralysé
  if (p.slowed) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.cx, p.cy, Math.max(p.rx, p.ry) + 8, 0, Math.PI * 2);
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.9)';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.restore();
  }
  if (p.reversed) {
    ctx.save();
    const hy = p.cy - p.ry - 22 + Math.sin(time * 7) * 3;
    ctx.strokeStyle = '#E879F9';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(p.cx, hy, 14, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    const ax = p.cx + Math.cos(time * 6) * 14;
    const ay = hy + Math.sin(time * 6) * 5;
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(ax, ay, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (p.paralyzed) {
    ctx.save();
    ctx.strokeStyle = Math.floor(time * 24) % 2 === 0 ? '#FDE047' : '#38BDF8';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < 4; i++) {
      const a = time * 10 + (i * Math.PI) / 2;
      const r1 = Math.max(p.rx, p.ry) * 0.65;
      const r2 = r1 + 14;
      const midA = a + Math.sin(time * 40 + i) * 0.25;
      ctx.beginPath();
      ctx.moveTo(p.cx + Math.cos(a) * r1, p.cy + Math.sin(a) * r1);
      ctx.lineTo(p.cx + Math.cos(midA) * ((r1 + r2) * 0.5), p.cy + Math.sin(midA) * ((r1 + r2) * 0.5));
      ctx.lineTo(p.cx + Math.cos(a) * r2, p.cy + Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

function drawMazeBoard(
  ctx: CanvasRenderingContext2D,
  maze: MazeDef,
  theme: LevelTheme,
  time: number
) {
  const {cols, rows, tileSize, offsetX, offsetY, grid} = maze;
  const boardW = cols * tileSize;
  const boardH = rows * tileSize;
  const cycle = Math.max(1.2, maze.electricCycle ?? 2.6);
  const t = (((time % cycle) + cycle) % cycle) / cycle;
  const elecOn = t >= 0.62;
  const elecWarn = t >= 0.44 && t < 0.62;

  ctx.save();
  // Cadre extérieur du labyrinthe
  roundRectPath(ctx, offsetX - 10, offsetY - 10, boardW + 20, boardH + 20, 22);
  ctx.fillStyle = INK;
  ctx.fill();

  const floorBase = theme === 'tongue' ? '#134E4A' : theme === 'tonsils' ? '#1E3A5F' : '#0F766E';
  const wallTop = theme === 'tongue' ? '#FFBFD1' : theme === 'tonsils' ? '#E87A96' : '#FFF8EE';
  const wallSide = theme === 'tongue' ? '#B3436E' : theme === 'tonsils' ? '#8F2D51' : '#D8C3AA';

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = grid[r]?.[c] ?? '#';
      const x = offsetX + c * tileSize;
      const y = offsetY + r * tileSize;
      if (ch === '#') {
        roundRectPath(ctx, x + 1, y + 1, tileSize - 2, tileSize - 2, 10);
        ctx.fillStyle = wallSide;
        ctx.fill();
        roundRectPath(ctx, x + 2, y + 2, tileSize - 4, tileSize - 8, 8);
        ctx.fillStyle = wallTop;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = INK;
        ctx.stroke();
      } else {
        // Sol de salive glissante
        ctx.fillStyle = (r + c) % 2 === 0 ? '#5EEAD4' : '#2DD4BF';
        ctx.fillRect(x, y, tileSize, tileSize);
        ctx.fillStyle = `${floorBase}18`;
        roundRectPath(ctx, x + 4, y + 4, tileSize - 8, tileSize - 8, 6);
        ctx.fill();

        if (ch === 'S') {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.5;
          roundRectPath(ctx, x + 6, y + 6, tileSize - 12, tileSize - 12, 8);
          ctx.stroke();
        } else if (ch === 'T') {
          // Plaque ambre collante (STOP)
          roundRectPath(ctx, x + 5, y + 5, tileSize - 10, tileSize - 10, 10);
          ctx.fillStyle = '#F59E0B';
          ctx.fill();
          ctx.lineWidth = 2.8;
          ctx.strokeStyle = INK;
          ctx.stroke();
          ctx.fillStyle = '#FEF3C7';
          ctx.font = `700 ${Math.max(9, Math.round(tileSize * 0.22))}px "Fredoka", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('STOP', x + tileSize / 2, y + tileSize / 2 + 0.5);
        } else if (ch === 'Z') {
          // Case nerf électrique temporisé
          roundRectPath(ctx, x + 4, y + 4, tileSize - 8, tileSize - 8, 9);
          ctx.fillStyle = elecOn
            ? '#FDE047'
            : elecWarn
            ? '#FEF08A'
            : '#1E293B';
          ctx.fill();
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = elecOn ? '#0284C7' : INK;
          ctx.stroke();

          // Petite icône éclair
          const cx = x + tileSize / 2;
          const cy = y + tileSize / 2;
          const sc = tileSize / 48;
          ctx.beginPath();
          ctx.moveTo(cx + 3 * sc, cy - 11 * sc);
          ctx.lineTo(cx - 6 * sc, cy + 1 * sc);
          ctx.lineTo(cx, cy + 1 * sc);
          ctx.lineTo(cx - 3 * sc, cy + 11 * sc);
          ctx.lineTo(cx + 6 * sc, cy - 1 * sc);
          ctx.lineTo(cx, cy - 1 * sc);
          ctx.closePath();
          ctx.fillStyle = elecOn ? '#0284C7' : elecWarn ? '#D97706' : '#475569';
          ctx.fill();
        }
      }
    }
  }
  ctx.restore();
}

function drawMazeExit(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  reached: boolean,
  dnaProgress: number,
  playerX: number,
  playerY: number,
  time: number
) {
  ctx.save();
  const pulse = 1 + Math.sin(time * 4.2) * 0.08;
  const halo = ctx.createRadialGradient(x, y, 4, x, y, 30 * pulse);
  halo.addColorStop(0, 'rgba(255, 209, 71, 0.9)');
  halo.addColorStop(0.55, 'rgba(192, 132, 252, 0.55)');
  halo.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 30 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x, y, 20 * pulse, 0, Math.PI * 2);
  ctx.fillStyle = reached ? '#FEF08A' : '#A855F7';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();

  if (dnaProgress < 0.99) {
    const t = Math.max(0, Math.min(1, dnaProgress));
    const ease = t * t * (3 - 2 * t);
    const hx = x + (playerX - x) * ease;
    const hy = y + (playerY - y) * ease;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.scale(1 - ease * 0.75, 1 - ease * 0.75);
    drawDnaHelix(ctx, 0, 0, 28, 8, time, 1 - Math.max(0, (t - 0.7) / 0.3));
    ctx.restore();
  }
  ctx.restore();
}

function drawElectricHazard(ctx: CanvasRenderingContext2D, h: ElectricHazard, time: number) {
  ctx.save();
  const dx = h.x2 - h.x1;
  const dy = h.y2 - h.y1;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;

  if (h.state === 'warn') {
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(h.x1, h.y1);
    ctx.lineTo(h.x2, h.y2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (h.state === 'on') {
    const segs = Math.max(6, Math.round(len / 24));
    const drawBolt = (color: string, width: number, jitterAmp: number, seed: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const j =
          i === 0 || i === segs
            ? 0
            : Math.sin(time * 52 + i * 7.3 + seed) * jitterAmp;
        const px = h.x1 + dx * u + nx * j;
        const py = h.y1 + dy * u + ny * j;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };
    drawBolt('rgba(56, 189, 248, 0.55)', h.thickness + 8, 9, 0);
    drawBolt('#38BDF8', 7.5, 8, 1.4);
    drawBolt('#FDE047', 4.5, 7, 3.1);
    drawBolt('#FFFFFF', 2, 5, 4.7);
  } else {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(h.x1, h.y1);
    ctx.lineTo(h.x2, h.y2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Bornes nerveuses aux extrémités
  for (const [ex, ey] of [
    [h.x1, h.y1],
    [h.x2, h.y2],
  ] as const) {
    ctx.beginPath();
    ctx.arc(ex, ey, 11, 0, Math.PI * 2);
    ctx.fillStyle = h.state === 'on' ? '#FDE047' : h.state === 'warn' ? '#FBBF24' : '#64748B';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = h.state === 'on' ? '#38BDF8' : '#E2E8F0';
    ctx.fill();
  }
  ctx.restore();
}

function drawMalusItem(ctx: CanvasRenderingContext2D, m: MalusItem, time: number) {
  const bob = Math.sin(time * 4.8 + m.x * 0.04) * 4.5;
  const cx = m.x;
  const cy = m.y + bob;
  ctx.save();
  const col =
    m.kind === 'slow' ? '#64748B' : m.kind === 'reverse' ? '#D946EF' : '#0EA5E9';
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 26);
  glow.addColorStop(0, `${col}BB`);
  glow.addColorStop(1, `${col}00`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = INK;
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (m.kind === 'slow') {
    // Flèche lourde vers le bas
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.moveTo(-5, 1.5);
    ctx.lineTo(0, 6.5);
    ctx.lineTo(5, 1.5);
    ctx.stroke();
  } else if (m.kind === 'reverse') {
    // Double flèche gauche/droite inversée
    ctx.beginPath();
    ctx.moveTo(-7, -3);
    ctx.lineTo(7, -3);
    ctx.moveTo(3, -6.5);
    ctx.lineTo(7, -3);
    ctx.lineTo(3, 0.5);
    ctx.moveTo(7, 4);
    ctx.lineTo(-7, 4);
    ctx.moveTo(-3, 0.5);
    ctx.lineTo(-7, 4);
    ctx.lineTo(-3, 7.5);
    ctx.stroke();
  } else {
    // Bulle crevée (croix)
    ctx.beginPath();
    ctx.moveTo(-5, -5);
    ctx.lineTo(5, 5);
    ctx.moveTo(5, -5);
    ctx.lineTo(-5, 5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWorldPrompt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  color: string,
  time: number
) {
  const bob = Math.sin(time * 5) * 3.5;
  ctx.save();
  ctx.font = '700 13px "Fredoka", sans-serif';
  const tw = ctx.measureText(text).width;
  const pw = tw + 22;
  const ph = 28;
  const bx = x - pw / 2;
  const by = y - ph + bob;

  roundRectPath(ctx, bx, by, pw, ph, 14);
  ctx.fillStyle = '#FFF4EC';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 6, by + ph - 1);
  ctx.lineTo(x, by + ph + 7);
  ctx.lineTo(x + 6, by + ph - 1);
  ctx.closePath();
  ctx.fillStyle = '#FFF4EC';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(bx + 11, by + ph / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + 19, by + ph / 2 + 0.5);
  ctx.restore();
}
