import type { PatternPosition } from '../core/types';

export interface PresetDefinition {
  label: string;
  text: string;
  position: PatternPosition;
  caseSensitive: boolean;
}

export const VANITY_PRESETS: PresetDefinition[] = [
  { label: 'SOL...', text: 'SOL', position: 'prefix', caseSensitive: false },
  { label: '...PUMP', text: 'PUMP', position: 'suffix', caseSensitive: false },
  { label: 'DEGEN...', text: 'DEGEN', position: 'prefix', caseSensitive: false },
  { label: '...MOON', text: 'MOON', position: 'suffix', caseSensitive: false },
  { label: '1111...', text: '1111', position: 'prefix', caseSensitive: true },
  { label: '...777', text: '777', position: 'suffix', caseSensitive: true },
];
