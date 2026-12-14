import type { IQ } from '@/content/interview';
export type Mark = 'knew' | 'shaky' | 'no';
export const KIND: Record<IQ['kind'], string> = { concept: 'Theory', practical: 'Practical', troubleshoot: 'Troubleshooting' };
export function shuffle<T>(a: T[]): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
/** Split a short answer into checkable key points. */
export function keyPoints(q: IQ): string[] {
  const parts = q.short.split(/(?<=[.;!?])\s+(?=[A-Z0-9"'(])/).map((s) => s.trim()).filter((s) => s.length > 3);
  return parts.length ? parts : [q.short];
}
