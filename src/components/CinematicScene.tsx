import { useEffect, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import type { Phrase, RubyMode } from '../types.ts';
import { DAY_MYTH_META, DayMythSvg } from './DayMythSvg.tsx';
import { RubyText } from './RubyText.tsx';

interface CinematicSceneProps {
  day: number;
  phraseId?: string | null;
  nextPhraseId?: string | null;
  cutIndex?: number;
  totalCuts?: number;
  compact?: boolean;
  letterbox?: boolean;
  isPlaying?: boolean;
  activePhrase?: { sectionTitle: string; phrase: Phrase } | null;
  rubyMode?: RubyMode;
  onOpenFullscreen?: () => void;
}

type VfxKind =
  | 'miasma'
  | 'soundwaves'
  | 'mist'
  | 'wind'
  | 'water'
  | 'dissolve'
  | 'sparks'
  | 'celestial';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  kind: 'gold' | 'mist' | 'water' | 'miasma' | 'wind' | 'ember';
}

export function getVfxKindForPhrase(phraseId: string | null | undefined, day: number): VfxKind {
  if (phraseId) {
    if (phraseId === 's4-2' || phraseId === 's4-3') return 'miasma';
    if (phraseId.startsWith('s5-')) return 'soundwaves';
    if (phraseId === 's6-2' || phraseId === 's7-3') return 'mist';
    if (phraseId === 's7-2' || phraseId === 's9-1') return 'wind';
    if (phraseId === 's7-4' || phraseId === 's8-1' || phraseId === 's8-2') return 'water';
    if (phraseId === 's9-2' || phraseId === 's10-m1') return 'dissolve';
    if (phraseId === 's2-1' || phraseId === 's2-2' || phraseId === 's7-5' || phraseId === 's7-6') {
      return 'sparks';
    }
    return 'celestial';
  }
  if (day === 2) return 'miasma';
  if (day === 3) return 'soundwaves';
  if (day === 4) return 'water';
  if (day === 5) return 'wind';
  return 'celestial';
}

function getCameraIndex(phraseId: string | null | undefined, cutIndex: number | undefined, day: number): number {
  if (typeof cutIndex === 'number' && cutIndex > 0) {
    return ((cutIndex - 1) % 7) + 1;
  }
  if (phraseId) {
    let hash = 0;
    for (let i = 0; i < phraseId.length; i++) hash += phraseId.charCodeAt(i);
    return (hash % 7) + 1;
  }
  return day >= 1 && day <= 7 ? day : 1;
}

function createParticles(vfx: VfxKind, w: number, h: number): Particle[] {
  const count = vfx === 'celestial' || vfx === 'sparks' ? 60 : 52;
  const list: Particle[] = [];
  for (let i = 0; i < count; i++) {
    let kind: Particle['kind'] = 'gold';
    let vx = (Math.random() - 0.5) * 0.25;
    let vy = -(0.28 + Math.random() * 0.55);
    let size = 1.4 + Math.random() * 2.8;
    let x = Math.random() * w;
    let y = Math.random() * h;

    if (vfx === 'miasma') {
      kind = i % 4 === 0 ? 'ember' : 'miasma';
      x = w * (0.2 + Math.random() * 0.75);
      y = h * (0.3 + Math.random() * 0.68);
      vx = (Math.random() - 0.5) * 0.28;
      vy = -(0.3 + Math.random() * 0.45);
      size = kind === 'miasma' ? 10 + Math.random() * 18 : 1.8 + Math.random() * 2.2;
    } else if (vfx === 'mist') {
      kind = i % 3 === 0 ? 'gold' : 'mist';
      vx = 0.28 + Math.random() * 0.4;
      vy = (Math.random() - 0.5) * 0.14;
      size = kind === 'mist' ? 14 + Math.random() * 24 : 1.5 + Math.random() * 2;
    } else if (vfx === 'water') {
      kind = i % 4 === 0 ? 'gold' : 'water';
      vx = 0.35 + Math.random() * 0.65;
      vy = 0.65 + Math.random() * 1.1;
      size = 1.4 + Math.random() * 2.6;
    } else if (vfx === 'wind') {
      kind = i < count * 0.7 ? 'wind' : 'gold';
      if (kind === 'wind') {
        vx = 2.4 + Math.random() * 2.5;
        vy = 0.2 + (Math.random() - 0.5) * 0.5;
        size = 18 + Math.random() * 32;
      }
    } else if (vfx === 'dissolve') {
      kind = i % 3 === 0 ? 'ember' : 'gold';
      vx = (Math.random() - 0.5) * 0.35;
      vy = -(0.4 + Math.random() * 0.7);
    }

    list.push({
      x,
      y,
      vx,
      vy,
      size,
      alpha: 0.28 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      kind,
    });
  }
  return list;
}

interface LayerState {
  src: string;
  camIdx: number;
}

export function CinematicScene({
  day,
  phraseId = null,
  nextPhraseId = null,
  cutIndex,
  totalCuts,
  compact = false,
  letterbox = false,
  isPlaying = false,
  activePhrase = null,
  rubyMode = 'historical',
  onOpenFullscreen,
}: CinematicSceneProps) {
  const safeDay = day >= 1 && day <= 7 ? day : 1;
  const meta = DAY_MYTH_META[safeDay] ?? DAY_MYTH_META[1];
  const desiredSrc = phraseId
    ? `./scenes/phrases/${phraseId}.jpg`
    : `./scenes/day${safeDay}.jpg`;
  const desiredCam = getCameraIndex(phraseId, cutIndex, safeDay);

  const [activeLayer, setActiveLayer] = useState<LayerState>({
    src: desiredSrc,
    camIdx: desiredCam,
  });
  const [prevLayer, setPrevLayer] = useState<LayerState | null>(null);
  const [fallbackSvg, setFallbackSvg] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Double-buffered zero-flicker crossfade when scene changes
  useEffect(() => {
    setFallbackSvg(false);
    setActiveLayer((current) => {
      if (current.src === desiredSrc) return current;
      setPrevLayer(current);
      return { src: desiredSrc, camIdx: desiredCam };
    });

    const timer = window.setTimeout(() => {
      setPrevLayer(null);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [desiredSrc, desiredCam]);

  // Preload next phrase cut smoothly
  useEffect(() => {
    if (!nextPhraseId) return;
    const pre = new Image();
    pre.src = `./scenes/phrases/${nextPhraseId}.jpg`;
  }, [nextPhraseId]);

  const vfxKind = getVfxKindForPhrase(phraseId, safeDay);

  useEffect(() => {
    if (compact || fallbackSvg) return;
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
    const particles = createParticles(vfxKind, w, h);
    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 0.016;
      ctx.clearRect(0, 0, w, h);

      if (vfxKind === 'celestial' || vfxKind === 'sparks') {
        const rayAlpha = 0.04 + 0.025 * Math.sin(tick * 1.1);
        const grad = ctx.createLinearGradient(w * 0.5, 0, w * 0.5, h);
        grad.addColorStop(0, `rgba(255, 240, 185, ${rayAlpha * 1.8})`);
        grad.addColorStop(1, 'rgba(255, 220, 140, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(w * 0.35 + Math.sin(tick * 0.4) * 16, 0);
        ctx.lineTo(w * 0.65 + Math.sin(tick * 0.4) * 16, 0);
        ctx.lineTo(w * 0.84, h);
        ctx.lineTo(w * 0.16, h);
        ctx.closePath();
        ctx.fill();
      }

      if (vfxKind === 'soundwaves') {
        for (let rIdx = 0; rIdx < 3; rIdx++) {
          const prog = (tick * 0.3 + rIdx / 3) % 1;
          const rad = 28 + prog * 210;
          ctx.strokeStyle = `rgba(255, 232, 145, ${(1 - prog) * 0.3})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(w * 0.25, h * 0.68, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (!phraseId && safeDay === 6) {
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
          ctx.strokeStyle = `rgba(175, 240, 255, ${a * 0.45})`;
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
              : p.kind === 'ember'
              ? `rgba(255, 130, 110, ${a * 0.85})`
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
  }, [compact, fallbackSvg, vfxKind, phraseId, safeDay]);

  if (fallbackSvg) {
    return <DayMythSvg day={safeDay} compact={compact} />;
  }

  const hudLabel =
    phraseId && cutIndex && totalCuts && activePhrase
      ? `カット ${cutIndex}/${totalCuts} ・ ${activePhrase.sectionTitle}`
      : `Day ${safeDay} ・ ${meta.motif}`;

  return (
    <div className={`cine-stage ${compact ? 'compact' : ''} ${letterbox ? 'letterbox' : ''}`}>
      {prevLayer && (
        <img
          src={prevLayer.src}
          alt=""
          aria-hidden="true"
          className={`cine-img cine-cam-${prevLayer.camIdx}`}
        />
      )}
      <img
        key={activeLayer.src}
        src={activeLayer.src}
        alt={activePhrase ? activePhrase.phrase.translation : meta.sceneTitle}
        className={`cine-img cine-cam-${activeLayer.camIdx} ${prevLayer ? 'cine-crossfade-in' : ''}`}
        onError={() => setFallbackSvg(true)}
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

      <div className="cine-hud-top">
        <span className="cine-chapter-pill">{hudLabel}</span>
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
