import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService, Profile, ProgressItem, SKILLS, Skill } from './api';

export interface Attempt { score: number; date: Date; }

export const skillOf = (type: string): Skill | null => SKILLS.find((s) => type.toLowerCase().startsWith(s)) ?? null;
const readTarget = () => {
  const v = Number(localStorage.getItem('fs.target'));
  return v >= 4 && v <= 9 ? v : 7;
};

/** Profile and progress shared by the shell, the home screen and the profile screen. */
@Injectable({ providedIn: 'root' })
export class Store {
  private api = inject(ApiService);
  readonly profile = signal<Profile | null>(null);
  readonly progress = signal<ProgressItem[]>([]);
  readonly state = signal<'loading' | 'ready' | 'failed'>('loading');
  readonly target = signal(readTarget());

  readonly attempts = computed(() => {
    const out: Record<Skill, Attempt[]> = { speaking: [], listening: [], reading: [], writing: [] };
    for (const p of this.progress()) {
      const skill = skillOf(p.exercise_type);
      if (skill && p.score !== null) out[skill].push({ score: p.score, date: new Date(p.date_completed) });
    }
    for (const s of SKILLS) out[s].sort((a, b) => a.date.getTime() - b.date.getTime());
    return out;
  });
  readonly latest = computed(() => {
    const a = this.attempts();
    return Object.fromEntries(SKILLS.map((s) => [s, a[s].at(-1)?.score ?? null])) as Record<Skill, number | null>;
  });
  /** IELTS overall: mean of the four latest bands rounded to the nearest half; null until all four exist. */
  readonly overall = computed(() => {
    const v = SKILLS.map((s) => this.latest()[s]);
    return v.every((x) => x !== null) ? Math.floor((v.reduce<number>((a, b) => a + (b ?? 0), 0) / 4) * 2 + 0.5) / 2 : null;
  });

  load(): void {
    this.api.profile().subscribe({ next: (p) => this.profile.set(p), error: () => {} });
    this.refresh();
  }
  refresh(): void {
    this.api.progress().subscribe({
      next: (p) => { this.progress.set(p); this.state.set('ready'); },
      error: () => this.state.set('failed')
    });
  }
  setTarget(v: number): void {
    const t = Math.min(9, Math.max(4, Math.round(v * 2) / 2));
    this.target.set(t);
    localStorage.setItem('fs.target', String(t));
  }
  reset(): void {
    this.profile.set(null);
    this.progress.set([]);
    this.state.set('loading');
  }
}
