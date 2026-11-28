import { useEffect, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import type { Phrase, RubyMode } from '../types.ts';
import { DAY_MYTH_META, DayMythSvg } from './DayMythSvg.tsx';
import { RubyText } from './RubyText.tsx';

interface CinematicSceneProps {
  day: number;
  compact?: boolean;
  letterbox?: boolean;
  isPlaying?: boolean;
  activePhrase?: { sectionTitle: string; phrase: Phrase } | null;
  rubyMode?: RubyMode;
  onOpenFullscreen?: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  kind: 'gold' | 'mist' | 'water' | 'miasma' | 'wind';
}

function createParticles(day: number, w: number, h: number): Particle[] {
  const count = day === 7 ? 70 : day === 4 || day === 5 ? 55 : 45;
  const list: Particle[] = [];
  for (let i = 0; i < count; i++) {
    let kind: Particle['kind'] = 'gold';
    let vx = (Math.random() - 0.5) * 0.25;
    let vy = -(0.25 + Math.random() * 0.55);
    let size = 1.4 + Math.random() * 2.8;
    let x = Math.random() * w;
    let y = Math.random() * h;

    if (day === 2 && i % 3 === 0) {
      kind = 'miasma';
      x = w * (0.62 + Math.random() * 0.36);
      y = h * (0.35 + Math.random() * 0.62);
      vx = -0.15 + (Math.random() - 0.5) * 0.2;
      vy = -(0.3 + Math.random() * 0.4);
      size = 6 + Math.random() * 14;
    } else if (day === 3 && i % 2 === 0) {
      kind = 'mist';
      x = w * (0.55 + Math.random() * 0.45);
      y = h * (0.35 + Math.random() * 0.5);
      vx = 0.2 + Math.random() * 0.35;
      vy = (Math.random() - 0.5) * 0.12;
      size = 10 + Math.random() * 18;
    } else if (day === 4) {
      kind = i % 3 === 0 ? 'gold' : 'water';
      if (i % 2 === 0) {
        // Waterfall droplets left side
        x = w * (0.08 + Math.random() * 0.35);
        y = Math.random() * h;
        vx = 0.45 + Math.random() * 0.6;
        vy = 0.75 + Math.random() * 1.1;
      } else {
        // Whirlpool orbiting right side
        x = w * (0.52 + Math.random() * 0.42);
        y = h * (0.35 + Math.random() * 0.55);
        vx = (Math.random() - 0.5) * 0.7;
        vy = (Math.random() - 0.5) * 0.35;
      }
    } else if (day === 5) {
      kind = i < count * 0.65 ? 'wind' : 'gold';
      if (kind === 'wind') {
        vx = 2.2 + Math.random() * 2.4;
        vy = 0.25 + (Math.random() - 0.5) * 0.45;
        size = 16 + Math.random() * 28;
      }
    }

    list.push({
      x,
      y,
      vx,
      vy,
      size,
      alpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      kind,
    });
  }
  return list;
}

export function CinematicScene({
  day,
  compact = false,
  letterbox = false,
  isPlaying = false,
  activePhrase = null,
  rubyMode = 'historical',
  onOpenFullscreen,
}: CinematicSceneProps) {
  const safeDay = day >= 1 && day <= 7 ? day : 1;
  const meta = DAY_MYTH_META[safeDay] ?? DAY_MYTH_META[1];
  const [imgError, setImgError] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setImgError(false);
  }, [safeDay]);

  useEffect(() => {
    if (compact || imgError) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const particles = createParticles(safeDay, w, h);
    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 0.016;
      ctx.clearRect(0, 0, w, h);

      // Subtle volumetric god-rays for celestial scenes (Day 1, 3, 7)
      if (safeDay === 1 || safeDay === 3 || safeDay === 7) {
        const rayAlpha = 0.045 + 0.025 * Math.sin(tick * 1.1);
        const grad = ctx.createLinearGradient(w * 0.5, 0, w * 0.5, h);
        grad.addColorStop(0, `rgba(255, 240, 185, ${rayAlpha * 1.8})`);
        grad.addColorStop(1, 'rgba(255, 220, 140, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(w * 0.36 + Math.sin(tick * 0.4) * 14, 0);
        ctx.lineTo(w * 0.64 + Math.sin(tick * 0.4) * 14, 0);
        ctx.lineTo(w * 0.82, h);
        ctx.lineTo(w * 0.18, h);
        ctx.closePath();
        ctx.fill();
      }

      // Day 3 expanding soundwave halos from lower-left altar
      if (safeDay === 3) {
        for (let rIdx = 0; rIdx < 3; rIdx++) {
          const prog = ((tick * 0.28 + rIdx / 3) % 1);
          const rad = 25 + prog * 185;
          ctx.strokeStyle = `rgba(255, 232, 145, ${(1 - prog) * 0.28})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(w * 0.22, h * 0.72, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Day 6 flowing golden orb path highlight
      if (safeDay === 6) {
        const t = (tick * 0.18) % 1;
        const ox = w * (0.2 + 0.6 * t);
        const oy = h * (0.14 + 0.72 * t + Math.sin(t * Math.PI * 2) * 0.06);
        const orbGrad = ctx.createRadialGradient(ox, oy, 1, ox, oy, 26);
        orbGrad.addColorStop(0, 'rgba(255, 250, 210, 0.92)');
        orbGrad.addColorStop(1, 'rgba(255, 210, 100, 0)');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(ox, oy, 26, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.y < -20) p.y = h + 15;
        if (p.y > h + 20) p.y = -15;
        if (p.x < -30) p.x = w + 25;
        if (p.x > w + 30) p.x = -25;

        const twinkle = 0.55 + 0.45 * Math.sin(tick * 2.4 + p.phase);
        const a = Math.max(0.05, Math.min(0.95, p.alpha * twinkle));

        if (p.kind === 'wind') {
          ctx.strokeStyle = `rgba(170, 238, 255, ${a * 0.45})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.size, p.y + p.vy * 4);
          ctx.stroke();
        } else if (p.kind === 'miasma') {
          const mg = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.size);
          mg.addColorStop(0, `rgba(165, 58, 128, ${a * 0.28})`);
          mg.addColorStop(1, 'rgba(70, 20, 90, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'mist') {
          const mistGrad = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.size);
          mistGrad.addColorStop(0, `rgba(220, 242, 255, ${a * 0.22})`);
          mistGrad.addColorStop(1, 'rgba(220, 242, 255, 0)');
          ctx.fillStyle = mistGrad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const color =
            p.kind === 'water'
              ? `rgba(175, 245, 255, ${a})`
              : `rgba(255, 236, 158, ${a})`;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [compact, imgError, safeDay]);

  if (imgError) {
    return <DayMythSvg day={safeDay} compact={compact} />;
  }

  return (
    <div className={`cine-stage ${compact ? 'compact' : ''} ${letterbox ? 'letterbox' : ''}`}>
      <img
        key={safeDay}
        src={`./scenes/day${safeDay}.jpg`}
        alt={meta.sceneTitle}
        className={`cine-img cine-cam-${safeDay}`}
        onError={() => setImgError(true)}
      />

      {!compact && (
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          className="cine-canvas"
          aria-hidden="true"
        />
      )}

      <div className="cine-vignette" aria-hidden="true" />

      {letterbox && (
        <>
          <div className="cine-letterbox-bar top" aria-hidden="true" />
          <div className="cine-letterbox-bar bottom" aria-hidden="true" />
        </>
      )}

      {/* Top HUD */}
      <div className="cine-hud-top">
        <span className="cine-chapter-pill">
          Day {safeDay} ・ {meta.motif}
        </span>
        {!compact && onOpenFullscreen && (
          <button
            type="button"
            className="cine-expand-btn"
            onClick={(e) => {
              e.stopPropagation();
              onOpenFullscreen();
            }}
            title="シネマ全画面で見る"
          >
            <Maximize2 size={14} />
            <span>シネマ全画面</span>
          </button>
        )}
      </div>

      {/* Live Synchronized Cutscene Subtitles */}
      {!compact && activePhrase && (
        <div className="cine-subtitle-bar">
          <div className="cine-subtitle-section">
            {activePhrase.sectionTitle}
            {isPlaying ? ' ・ 奉唱中' : ''}
          </div>
          <div className="cine-subtitle-main">
            <RubyText tokens={activePhrase.phrase.tokens} rubyMode={rubyMode} fontSize="sm" />
          </div>
          <div className="cine-subtitle-trans">{activePhrase.phrase.translation}</div>
        </div>
      )}
    </div>
  );
}
