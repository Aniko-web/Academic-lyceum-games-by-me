import { KosmikGhostObject, KosmikLevel, KosmikSimObject, KosmikSimState } from '../data/kosmikLevels';
import { CollisionSoundType } from './kosmikAudio';

const COLORS = {
  bgMatte: '#050811',
  gridMinor: 'rgba(148, 163, 184, 0.06)',
  gridMajor: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(248, 250, 252, 0.34)',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  gold: '#F59E0B',
  goldBright: '#FBBF24',
  sky: '#38BDF8',
  emerald: '#10B981',
  rose: '#F43F5E',
  navyCard: 'rgba(11, 17, 32, 0.88)',
};

interface Star {
  rx: number;
  ry: number;
  r: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface Shockwave {
  x: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

interface Callout {
  x: number;
  offsetY: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface TrailPoint {
  x: number;
  alpha: number;
}

export class KosmikSimulationRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 900;
  private height = 500;
  private dpr: number;
  private showVectors = true;
  private ambientTime = 0;

  private stars: Star[];
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private callouts: Callout[] = [];
  private trails: { obj1: TrailPoint[]; obj2: TrailPoint[] } = { obj1: [], obj2: [] };
  private trailSampleTimer = 0;

  private shakeAmp = 0;
  private shakeTime = 0;
  private canvasGlow: { color: string; alpha: number } | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context mavjud emas');
    }
    this.ctx = ctx;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.stars = this.generateStars(95);
    this.resize();
  }

  private generateStars(count: number): Star[] {
    const stars: Star[] = [];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        rx: Math.random(),
        ry: Math.random(),
        r: 0.6 + Math.random() * 1.35,
        baseAlpha: 0.18 + Math.random() * 0.45,
        twinkleSpeed: 1.2 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return stars;
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(300, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public setShowVectors(show: boolean): void {
    this.showVectors = Boolean(show);
  }

  public clearEffects(): void {
    this.particles = [];
    this.shockwaves = [];
    this.callouts = [];
    this.trails = { obj1: [], obj2: [] };
    this.trailSampleTimer = 0;
    this.shakeAmp = 0;
    this.shakeTime = 0;
    this.canvasGlow = null;
  }

  public emitExhaust(worldX: number, worldY: number, dir = -1): void {
    for (let i = 0; i < 3; i += 1) {
      this.particles.push({
        x: worldX,
        y: worldY + (Math.random() - 0.5) * 0.55,
        vx: dir * (5 + Math.random() * 8),
        vy: (Math.random() - 0.5) * 2.2,
        life: 0.3 + Math.random() * 0.28,
        maxLife: 0.58,
        size: 1.8 + Math.random() * 2.6,
        color: Math.random() > 0.35 ? COLORS.goldBright : '#FB923C',
      });
    }
  }

  public addCallout(worldX: number, text: string, color = COLORS.goldBright): void {
    this.callouts.push({
      x: worldX,
      offsetY: -54,
      vy: -26,
      text,
      color,
      life: 1.45,
      maxLife: 1.45,
    });
  }

  public triggerShake(amp = 5, duration = 0.32): void {
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  public triggerBurst(worldX: number, kind: CollisionSoundType = 'inelastic'): void {
    const ringColor =
      kind === 'elastic' ? COLORS.sky : kind === 'separation' ? COLORS.goldBright : COLORS.emerald;
    this.shockwaves.push({
      x: worldX,
      radius: 5,
      maxRadius: 78,
      alpha: 0.95,
      color: ringColor,
      lineWidth: 2.8,
    });
    this.shockwaves.push({
      x: worldX,
      radius: 2,
      maxRadius: 48,
      alpha: 0.75,
      color: COLORS.textPrimary,
      lineWidth: 1.6,
    });

    this.triggerShake(kind === 'elastic' ? 4.5 : 6, 0.3);

    const labelMap: Record<CollisionSoundType, string> = {
      elastic: 'ELASTIK ZARBA!',
      separation: 'AJRALISH!',
      inelastic: 'TO‘QNASHUV!',
    };
    this.addCallout(worldX, labelMap[kind] || 'IMPULS!', ringColor);

    const count = 26;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
      const speed = 3.5 + Math.random() * 10;
      this.particles.push({
        x: worldX,
        y: 0,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.65,
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85,
        size: 2 + Math.random() * 2.4,
        color: i % 2 === 0 ? ringColor : COLORS.textPrimary,
      });
    }
  }

  public triggerOutcome(worldX: number, success: boolean, customCallout?: string): void {
    const color = success ? COLORS.emerald : COLORS.rose;
    this.canvasGlow = { color, alpha: success ? 0.38 : 0.58 };

    this.shockwaves.push({
      x: worldX,
      radius: 8,
      maxRadius: 115,
      alpha: 0.95,
      color,
      lineWidth: 3.2,
    });

    if (!success) {
      this.triggerShake(7.5, 0.42);
      this.addCallout(worldX, customCallout || 'MOS KELMADI ✕', COLORS.rose);
    } else {
      this.addCallout(worldX, customCallout || 'MUVAFFAQIYAT ✓', COLORS.emerald);
    }

    const count = success ? 34 : 24;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.2;
      const speed = 4 + Math.random() * 12;
      this.particles.push({
        x: worldX,
        y: 0,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.7,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
        size: 2.2 + Math.random() * 2.6,
        color: success
          ? i % 3 === 0
            ? COLORS.goldBright
            : i % 3 === 1
              ? COLORS.emerald
              : COLORS.textPrimary
          : i % 2 === 0
            ? COLORS.rose
            : '#FDA4AF',
      });
    }
  }

  public recordTrails(state: KosmikSimState, dt: number): void {
    this.trailSampleTimer += dt;
    if (this.trailSampleTimer < 0.03) return;
    this.trailSampleTimer = 0;

    if (Math.abs(state.obj1.v) > 0.05) {
      this.trails.obj1.push({ x: state.obj1.x, alpha: 0.7 });
      if (this.trails.obj1.length > 26) this.trails.obj1.shift();
    }
    if (Math.abs(state.obj2.v) > 0.05) {
      this.trails.obj2.push({ x: state.obj2.x, alpha: 0.7 });
      if (this.trails.obj2.length > 26) this.trails.obj2.shift();
    }
  }

  public updateEffects(dt: number): void {
    this.ambientTime += dt;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      this.shakeAmp *= Math.pow(0.08, dt);
    } else {
      this.shakeAmp = 0;
    }

    if (this.canvasGlow) {
      this.canvasGlow.alpha = Math.max(0, this.canvasGlow.alpha - dt * 0.48);
      if (this.canvasGlow.alpha <= 0) this.canvasGlow = null;
    }

    for (const list of [this.trails.obj1, this.trails.obj2]) {
      for (let i = list.length - 1; i >= 0; i -= 1) {
        list[i].alpha -= dt * 0.85;
        if (list[i].alpha <= 0) list.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i -= 1) {
      const s = this.shockwaves[i];
      s.radius += 165 * dt;
      s.alpha -= 1.45 * dt;
      if (s.alpha <= 0 || s.radius >= s.maxRadius) {
        this.shockwaves.splice(i, 1);
      }
    }

    for (let i = this.callouts.length - 1; i >= 0; i -= 1) {
      const c = this.callouts[i];
      c.offsetY += c.vy * dt;
      c.life -= dt;
      if (c.life <= 0) {
        this.callouts.splice(i, 1);
      }
    }
  }

  private worldToPxX(wx: number, state: KosmikSimState): number {
    const padLeft = 48;
    const padRight = 48;
    const usableW = this.width - padLeft - padRight;
    const span = state.worldMax - state.worldMin;
    return padLeft + ((wx - state.worldMin) / span) * usableW;
  }

  private getTrackY(): number {
    return Math.round(this.height * 0.57);
  }

  public render(state: KosmikSimState, level: KosmikLevel): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const trackY = this.getTrackY();

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = COLORS.bgMatte;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    if (this.shakeAmp > 0.25) {
      const sx = (Math.random() - 0.5) * 2 * this.shakeAmp;
      const sy = (Math.random() - 0.5) * 1.4 * this.shakeAmp;
      ctx.translate(sx, sy);
    }

    this.drawStars(ctx, w, h);
    this.drawGridAndAxes(ctx, w, h, trackY, state);
    this.drawTargetsAndMarkers(ctx, trackY, state, level);
    this.drawTrails(ctx, trackY, state);
    this.drawShockwaves(ctx, trackY, state);
    this.drawParticles(ctx, trackY, state);

    if (state.ghostObj && Math.abs(state.ghostObj.x - state.obj2.x) > 0.6) {
      this.drawGhostObject(ctx, state.ghostObj, trackY, state);
    }

    if (level.id === 1 && !state.eventTriggered) {
      this.drawObject(ctx, state.obj2, trackY, state);
      this.drawObject(ctx, state.obj1, trackY, state);
    } else {
      this.drawObject(ctx, state.obj1, trackY, state);
      this.drawObject(ctx, state.obj2, trackY, state);
    }

    if (this.showVectors) {
      this.drawObjectVectors(ctx, trackY, state);
      this.drawMomentumBalanceHud(ctx, w, state);
    }

    this.drawCallouts(ctx, trackY, state);
    ctx.restore();

    if (this.canvasGlow) {
      this.drawCanvasOutcomeGlow(ctx, w, h, this.canvasGlow);
    }

    this.drawTimeHud(ctx, w, state);
  }

  private drawStars(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    for (const s of this.stars) {
      const pulse = 0.72 + 0.28 * Math.sin(this.ambientTime * s.twinkleSpeed + s.phase);
      ctx.fillStyle = `rgba(248, 250, 252, ${s.baseAlpha * pulse})`;
      ctx.beginPath();
      ctx.arc(s.rx * w, s.ry * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawGridAndAxes(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    trackY: number,
    state: KosmikSimState
  ): void {
    const padLeft = 48;
    const padRight = 48;
    const usableW = w - padLeft - padRight;

    ctx.strokeStyle = COLORS.gridMinor;
    ctx.lineWidth = 1;
    for (let y = trackY % 40; y < h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';

    for (let x = state.worldMin; x <= state.worldMax; x += 5) {
      const px = this.worldToPxX(x, state);
      const isMajor = x % 10 === 0;
      ctx.strokeStyle = isMajor ? COLORS.gridMajor : COLORS.gridMinor;
      ctx.beginPath();
      ctx.moveTo(px, 78);
      ctx.lineTo(px, h - 32);
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = COLORS.textSecondary;
        ctx.fillText(`${x} m`, px, trackY + 64);
      }
    }

    ctx.strokeStyle = COLORS.axis;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(padLeft - 12, trackY);
    ctx.lineTo(padLeft + usableW + 18, trackY);
    ctx.stroke();
    ctx.setLineDash([]);

    const endX = padLeft + usableW + 20;
    ctx.fillStyle = COLORS.axis;
    ctx.beginPath();
    ctx.moveTo(endX, trackY);
    ctx.lineTo(endX - 8, trackY - 4);
    ctx.lineTo(endX - 8, trackY + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('x (m)', w - 12, trackY + 12);
  }

  private drawTargetsAndMarkers(
    ctx: CanvasRenderingContext2D,
    trackY: number,
    state: KosmikSimState,
    level: KosmikLevel
  ): void {
    const pulse = 0.55 + 0.45 * Math.sin(this.ambientTime * 3.8);

    if (state.stationX !== null && state.stationX !== undefined) {
      const sx = this.worldToPxX(state.stationX, state);
      const isDangerStation = level.id === 3;
      const accent = isDangerStation ? COLORS.rose : COLORS.emerald;
      const title = isDangerStation
        ? 'Himoya stansiyasi'
        : level.id === 5
          ? 'Nishon darvozasi'
          : 'Tutashuv stansiyasi';

      ctx.save();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, trackY - 70);
      ctx.lineTo(sx, trackY + 50);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = isDangerStation
        ? `rgba(244, 63, 94, ${0.08 + 0.12 * pulse})`
        : `rgba(16, 185, 129, ${0.08 + 0.12 * pulse})`;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(sx - 13, trackY - 35, 26, 70, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.5 + 0.5 * pulse;
      ctx.beginPath();
      ctx.arc(sx, trackY - 35, 3.5, 0, Math.PI * 2);
      ctx.arc(sx, trackY + 35, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = accent;
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, sx, trackY - 86);
      ctx.restore();
    }

    if (state.targetZone) {
      const x1 = this.worldToPxX(state.targetZone.min, state);
      const x2 = this.worldToPxX(state.targetZone.max, state);
      ctx.save();
      ctx.fillStyle = `rgba(16, 185, 129, ${0.08 + 0.06 * pulse})`;
      ctx.strokeStyle = `rgba(16, 185, 129, ${0.42 + 0.3 * pulse})`;
      ctx.lineWidth = 1.6;
      ctx.fillRect(x1, trackY - 56, x2 - x1, 112);
      ctx.strokeRect(x1, trackY - 56, x2 - x1, 112);

      ctx.fillStyle = COLORS.emerald;
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.targetZone.label, (x1 + x2) / 2, trackY - 72);
      ctx.restore();
    }

    if (level.id === 5 && state.separationX) {
      const sepPx = this.worldToPxX(state.separationX, state);
      ctx.save();
      ctx.strokeStyle = `rgba(245, 158, 11, ${0.35 + 0.35 * pulse})`;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sepPx, trackY - 55);
      ctx.lineTo(sepPx, trackY + 48);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = COLORS.goldBright;
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Ajralish nuqtasi', sepPx, trackY - 70);
      ctx.restore();
    }
  }

  private drawTrails(ctx: CanvasRenderingContext2D, trackY: number, state: KosmikSimState): void {
    const renderRibbon = (pts: TrailPoint[], color: string) => {
      if (pts.length < 2) return;
      for (let i = 1; i < pts.length; i += 1) {
        const p0 = this.worldToPxX(pts[i - 1].x, state);
        const p1 = this.worldToPxX(pts[i].x, state);
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = Math.max(0, pts[i].alpha * 0.42);
        ctx.lineWidth = 3 * (i / pts.length) + 1;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0, trackY);
        ctx.lineTo(p1, trackY);
        ctx.stroke();
        ctx.restore();
      }
    };

    renderRibbon(this.trails.obj1, COLORS.gold);
    renderRibbon(this.trails.obj2, COLORS.sky);
  }

  private drawShockwaves(
    ctx: CanvasRenderingContext2D,
    trackY: number,
    state: KosmikSimState
  ): void {
    for (const s of this.shockwaves) {
      const px = this.worldToPxX(s.x, state);
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.alpha);
      ctx.lineWidth = s.lineWidth || 2.5;
      ctx.beginPath();
      ctx.arc(px, trackY, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    trackY: number,
    state: KosmikSimState
  ): void {
    const pxPerMeter = (this.width - 96) / (state.worldMax - state.worldMin);
    for (const p of this.particles) {
      const px = this.worldToPxX(p.x, state);
      const py = trackY + p.y * pxPerMeter * 0.45;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCallouts(
    ctx: CanvasRenderingContext2D,
    trackY: number,
    state: KosmikSimState
  ): void {
    for (const c of this.callouts) {
      const px = this.worldToPxX(c.x, state);
      const py = trackY + c.offsetY;
      const alpha = Math.min(1, c.life / (c.maxLife * 0.4));

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = '700 12px system-ui, sans-serif';
      const textW = ctx.measureText(c.text).width;
      const boxW = textW + 18;
      const clampedX = Math.max(12, Math.min(this.width - boxW - 12, px - boxW / 2));

      ctx.fillStyle = 'rgba(5, 8, 17, 0.92)';
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(clampedX, py - 12, boxW, 24, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.text, clampedX + boxW / 2, py);
      ctx.restore();
    }
  }

  private drawCanvasOutcomeGlow(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    glow: { color: string; alpha: number }
  ): void {
    ctx.save();
    const grad = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.25,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.68
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, glow.color);
    ctx.globalAlpha = glow.alpha;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  private drawThrusterFlame(ctx: CanvasRenderingContext2D, x: number, dir = -1): void {
    const flicker = 8 + Math.sin(this.ambientTime * 42) * 3.5 + Math.random() * 4;
    ctx.save();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.88)';
    ctx.beginPath();
    ctx.moveTo(x, -5);
    ctx.lineTo(x + dir * flicker, 0);
    ctx.lineTo(x, 5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.moveTo(x, -2.5);
    ctx.lineTo(x + dir * (flicker * 0.55), 0);
    ctx.lineTo(x, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawGhostObject(
    ctx: CanvasRenderingContext2D,
    ghost: KosmikGhostObject,
    trackY: number,
    state: KosmikSimState
  ): void {
    const px = this.worldToPxX(ghost.x, state);
    ctx.save();
    ctx.translate(px, trackY);
    ctx.globalAlpha = 0.55;
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = COLORS.rose;
    ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.roundRect(-16, -13, 32, 26, 6);
    ctx.fill();
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#FDA4AF';
    ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(ghost.label, 0, -20);
    ctx.restore();
  }

  private drawObject(
    ctx: CanvasRenderingContext2D,
    obj: KosmikSimObject,
    trackY: number,
    state: KosmikSimState
  ): void {
    const px = this.worldToPxX(obj.x, state);
    ctx.save();
    ctx.translate(px, trackY);

    const isMoving = Math.abs(obj.v) > 0.1;

    switch (obj.kind) {
      case 'ship':
        if (isMoving) this.drawThrusterFlame(ctx, -26, -1);
        this.drawSpacecraft(ctx, obj.color);
        break;
      case 'capsule':
        this.drawCapsule(ctx, obj.color);
        break;
      case 'pod':
        this.drawSupplyPod(ctx, obj.color);
        break;
      case 'drone':
        if (isMoving) this.drawThrusterFlame(ctx, -18, -1);
        this.drawDrone(ctx, obj.color);
        break;
      case 'asteroid':
        ctx.save();
        if (Math.abs(obj.v) > 0.1) {
          ctx.rotate(this.ambientTime * 0.6);
        }
        this.drawAsteroid(ctx, obj.color);
        ctx.restore();
        break;
      case 'probe':
        this.drawProbe(ctx, obj.color);
        break;
      case 'satellite':
        this.drawSatellite(ctx, obj.color);
        break;
      case 'booster':
        this.drawBooster(ctx, obj.color);
        break;
      case 'capsuleMain':
        if (state.eventTriggered && isMoving) this.drawThrusterFlame(ctx, -15, -1);
        this.drawMainCapsule(ctx, obj.color);
        break;
      default:
        ctx.fillStyle = obj.color;
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(obj.label, 0, 32);

    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`${obj.mass} kg`, 0, 46);

    ctx.restore();
  }

  private drawSpacecraft(ctx: CanvasRenderingContext2D, accent: string): void {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-26, -7);
    ctx.lineTo(-18, -5);
    ctx.lineTo(-18, 5);
    ctx.lineTo(-26, 7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, -11);
    ctx.lineTo(10, -11);
    ctx.lineTo(26, 0);
    ctx.lineTo(10, 11);
    ctx.lineTo(-18, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-14, -11);
    ctx.lineTo(-20, -21);
    ctx.lineTo(-4, -11);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, 11);
    ctx.lineTo(-20, 21);
    ctx.lineTo(-4, 11);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(8, 0, 6, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawCapsule(ctx: CanvasRenderingContext2D, accent: string): void {
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-11, -8, 22, 16, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.fillRect(-3, -8, 6, 16);
  }

  private drawSupplyPod(ctx: CanvasRenderingContext2D, accent: string): void {
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-16, -14, 32, 28, 5);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(16, 0);
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 14);
    ctx.stroke();
  }

  private drawDrone(ctx: CanvasRenderingContext2D, accent: string): void {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, -9);
    ctx.lineTo(12, -9);
    ctx.lineTo(20, 0);
    ctx.lineTo(12, 9);
    ctx.lineTo(-16, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = COLORS.goldBright;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(14, 0, 12, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
  }

  private drawAsteroid(ctx: CanvasRenderingContext2D, accent: string): void {
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, -6);
    ctx.lineTo(-12, -19);
    ctx.lineTo(6, -21);
    ctx.lineTo(21, -8);
    ctx.lineTo(18, 12);
    ctx.lineTo(2, 20);
    ctx.lineTo(-15, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(-5, -4, 5, 0, Math.PI * 2);
    ctx.arc(8, 6, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawProbe(ctx: CanvasRenderingContext2D, accent: string): void {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(3, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawSatellite(ctx: CanvasRenderingContext2D, accent: string): void {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.fillRect(-7, -26, 14, 14);
    ctx.strokeRect(-7, -26, 14, 14);
    ctx.fillRect(-7, 12, 14, 14);
    ctx.strokeRect(-7, 12, 14, 14);

    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -12, 28, 24, 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = COLORS.goldBright;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(16, 0, 8, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
  }

  private drawBooster(ctx: CanvasRenderingContext2D, accent: string): void {
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-18, -10, 32, 20, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.fillRect(-18, -10, 7, 20);
  }

  private drawMainCapsule(ctx: CanvasRenderingContext2D, accent: string): void {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.lineTo(10, -10);
    ctx.lineTo(24, 0);
    ctx.lineTo(10, 10);
    ctx.lineTo(-14, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(6, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawArrow(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y: number,
    x2: number,
    color: string,
    label: string,
    align: 'center' | 'left' | 'right' = 'center'
  ): void {
    const dx = x2 - x1;
    const absDx = Math.abs(dx);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.6;

    if (absDx < 3) {
      ctx.beginPath();
      ctx.arc(x1, y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const dir = dx > 0 ? 1 : -1;
      const head = 8;
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x2 - dir * head, y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x2, y);
      ctx.lineTo(x2 - dir * head, y - 5);
      ctx.lineTo(x2 - dir * head, y + 5);
      ctx.closePath();
      ctx.fill();
    }

    if (label) {
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      const metrics = ctx.measureText(label);
      const pillW = metrics.width + 12;
      const pillX =
        align === 'center'
          ? (x1 + x2) / 2 - pillW / 2
          : align === 'left'
            ? x1
            : x1 - pillW;
      const clampedX = Math.max(8, Math.min(this.width - pillW - 8, pillX));
      const pillY = y - 24;

      ctx.fillStyle = 'rgba(5, 8, 17, 0.88)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(clampedX, pillY, pillW, 18, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS.textPrimary;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, clampedX + pillW / 2, pillY + 9);
    }

    ctx.restore();
  }

  private drawObjectVectors(
    ctx: CanvasRenderingContext2D,
    trackY: number,
    state: KosmikSimState
  ): void {
    const p1 = state.obj1.mass * state.obj1.v;
    const p2 = state.obj2.mass * state.obj2.v;
    const scale = 0.015;
    const clampLen = (p: number) => {
      if (Math.abs(p) < 1) return 0;
      const raw = p * scale;
      const sign = raw >= 0 ? 1 : -1;
      return sign * Math.max(24, Math.min(125, Math.abs(raw)));
    };

    const x1 = this.worldToPxX(state.obj1.x, state);
    const x2 = this.worldToPxX(state.obj2.x, state);
    const sameX = Math.abs(x1 - x2) < 145;

    const len1 = clampLen(p1);
    const y1 = sameX ? trackY - 62 : trackY - 46;
    this.drawArrow(
      ctx,
      x1,
      y1,
      x1 + len1,
      COLORS.gold,
      `p₁=${Math.round(p1)} (${state.obj1.v.toFixed(1)} m/s)`
    );

    const len2 = clampLen(p2);
    const y2 = sameX ? trackY - 96 : trackY - 46;
    this.drawArrow(
      ctx,
      x2,
      y2,
      x2 + len2,
      COLORS.sky,
      `p₂=${Math.round(p2)} (${state.obj2.v.toFixed(1)} m/s)`
    );
  }

  private drawMomentumBalanceHud(
    ctx: CanvasRenderingContext2D,
    w: number,
    state: KosmikSimState
  ): void {
    const boxW = Math.min(470, w - 28);
    const boxX = 14;
    const boxY = 12;
    const boxH = 58;

    ctx.save();
    ctx.fillStyle = COLORS.navyCard;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();

    const pInit = state.pInitial;
    const pCurr = state.obj1.mass * state.obj1.v + state.obj2.mass * state.obj2.v;
    const maxBar = 90;
    const refMax = Math.max(6000, Math.abs(pInit), Math.abs(pCurr));
    const lenInit = (pInit / refMax) * maxBar;
    const lenCurr = (pCurr / refMax) * maxBar;

    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Impuls saqlanishi:', boxX + 12, boxY + 18);

    const mid1 = boxX + 195;
    ctx.fillStyle = COLORS.textPrimary;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`P_bosh: ${Math.round(pInit)}`, boxX + 12, boxY + 42);
    this.drawVectorMini(ctx, mid1, boxY + 38, lenInit, COLORS.goldBright);

    const label2X = boxX + Math.round(boxW * 0.56);
    const mid2 = boxX + boxW - 55;
    ctx.fillStyle = COLORS.emerald;
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`P_joriy: ${Math.round(pCurr)}`, label2X, boxY + 42);
    this.drawVectorMini(ctx, mid2, boxY + 38, lenCurr, COLORS.emerald);

    ctx.fillStyle = COLORS.emerald;
    ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('P_bosh = P_yak ✓', boxX + boxW - 12, boxY + 18);

    ctx.restore();
  }

  private drawVectorMini(
    ctx: CanvasRenderingContext2D,
    cx: number,
    y: number,
    dx: number,
    color: string
  ): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.2;
    if (Math.abs(dx) < 2) {
      ctx.beginPath();
      ctx.arc(cx, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const dir = dx > 0 ? 1 : -1;
      const clamped = dir * Math.max(14, Math.min(46, Math.abs(dx)));
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.lineTo(cx + clamped - dir * 5, y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + clamped, y);
      ctx.lineTo(cx + clamped - dir * 6, y - 3.5);
      ctx.lineTo(cx + clamped - dir * 6, y + 3.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawTimeHud(ctx: CanvasRenderingContext2D, w: number, state: KosmikSimState): void {
    ctx.save();
    ctx.fillStyle = COLORS.navyCard;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.roundRect(w - 134, 12, 120, 32, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = COLORS.textSecondary;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`t = ${state.simTime.toFixed(2)} s`, w - 74, 28);
    ctx.restore();
  }
}
