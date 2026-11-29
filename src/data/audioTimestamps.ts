import type { CustomPhraseOverride, Section } from '../types.ts';

export const AUDIO_SRC = './audio/oharae.mp3';
export const AUDIO_CREDIT = '北多摩神道青年会むらさき会「大祓詞」';

export const AUDIO_MARKERS = {
  drumStart: 0,
  chantStart: 31.8,
  zenEnd: 174.2,
  kouStart: 175.4,
  chantEnd: 336.5,
  clapStart: 355.0,
  duration: 377.57,
} as const;

export interface PhraseAudioRange {
  start: number;
  end: number;
}

export const PHRASE_AUDIO_TIMESTAMPS: Record<string, PhraseAudioRange> = {
  's1-1': { start: 31.8, end: 43.0 },
  's1-2': { start: 43.2, end: 52.4 },
  's1-3': { start: 52.6, end: 65.6 },
  's2-1': { start: 65.7, end: 78.8 },
  's2-2': { start: 79.0, end: 85.8 },
  's2-3': { start: 86.0, end: 97.2 },
  's3-1': { start: 97.4, end: 107.7 },
  's3-2': { start: 107.8, end: 118.4 },
  's3-3': { start: 118.6, end: 128.7 },
  's4-1': { start: 128.8, end: 137.1 },
  's4-2': { start: 137.4, end: 142.1 },
  's4-3': { start: 142.3, end: 147.5 },
  's5-1': { start: 147.7, end: 150.5 },
  's5-2': { start: 150.7, end: 160.8 },
  's5-3': { start: 161.0, end: 169.0 },
  's5-4': { start: 169.1, end: 174.2 },
  's6-1': { start: 175.4, end: 189.2 },
  's6-2': { start: 189.4, end: 203.4 },
  's7-1': { start: 203.7, end: 209.5 },
  's7-2': { start: 209.9, end: 216.9 },
  's7-3': { start: 217.2, end: 226.3 },
  's7-4': { start: 226.7, end: 238.0 },
  's7-5': { start: 238.3, end: 247.3 },
  's7-6': { start: 247.5, end: 253.8 },
  's8-1': { start: 254.6, end: 270.6 },
  's8-2': { start: 270.5, end: 286.1 },
  's9-1': { start: 286.1, end: 298.0 },
  's9-2': { start: 297.9, end: 309.9 },
  's10-m1': { start: 309.8, end: 317.0 },
  's10-m2': { start: 317.3, end: 336.5 },
};

export function getEffectiveTimestamps(
  overrides?: Record<string, CustomPhraseOverride>
): Record<string, PhraseAudioRange> {
  if (!overrides) return PHRASE_AUDIO_TIMESTAMPS;
  const result: Record<string, PhraseAudioRange> = { ...PHRASE_AUDIO_TIMESTAMPS };
  for (const [id, ov] of Object.entries(overrides)) {
    const base = result[id];
    if (!base) continue;
    const start =
      typeof ov.audioStart === 'number' && Number.isFinite(ov.audioStart)
        ? Math.max(0, ov.audioStart)
        : base.start;
    const end =
      typeof ov.audioEnd === 'number' && Number.isFinite(ov.audioEnd)
        ? Math.max(start + 0.5, ov.audioEnd)
        : base.end;
    result[id] = { start, end };
  }
  return result;
}

export function getSectionAudioRange(
  section: Section,
  timestamps: Record<string, PhraseAudioRange> = PHRASE_AUDIO_TIMESTAMPS
): PhraseAudioRange | null {
  const ranges = section.phrases
    .map((p) => timestamps[p.id])
    .filter((r): r is PhraseAudioRange => Boolean(r));
  if (ranges.length === 0) return null;
  return {
    start: ranges[0].start,
    end: ranges[ranges.length - 1].end,
  };
}

export function findPhraseIdAtTime(
  timeSec: number,
  timestamps: Record<string, PhraseAudioRange> = PHRASE_AUDIO_TIMESTAMPS
): string | null {
  const ordered = Object.entries(timestamps).sort((a, b) => a[1].start - b[1].start);
  for (let i = 0; i < ordered.length; i++) {
    const [id, range] = ordered[i];
    if (i < ordered.length - 1) {
      if (timeSec >= range.start && timeSec < ordered[i + 1][1].start) {
        return id;
      }
    } else if (timeSec >= range.start && timeSec <= range.end) {
      return id;
    }
  }
  return null;
}
