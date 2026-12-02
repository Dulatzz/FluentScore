import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService, SKILLS, SKILL_ROUTE, Skill, TaskStatus } from './api';
import { DraftService } from './draft';

/** Where the candidate is in the Listening test: which recording, reading the questions, listening or checking. */
export interface ListeningPlace { part: number; phase: 'idle' | 'read' | 'play' | 'check'; at: number; left: number; }

interface ExamState {
  current: Skill;
  /** Reading: three passages, Listening: four recordings, Writing: Task 1 and Task 2. */
  ids: Partial<Record<Skill, number[]>>;
  /** A key is present once the section is finished; null means it has no score. */
  bands: Partial<Record<Skill, number | null>>;
  over: boolean;
  left: Partial<Record<Skill, number>>;
  listening: ListeningPlace;
}

const KEY = 'fs.exam';
const START: ListeningPlace = { part: 0, phase: 'idle', at: 0, left: 0 };
const read = (): ExamState | null => {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    return s && SKILLS.includes(s.current) && Array.isArray(s.ids?.reading) ? s : null;
  } catch { return null; }
};
/** Picks n random tasks, the ones not attempted yet first. */
const pick = (list: TaskStatus[], n: number): number[] =>
  list.map((x) => ({ id: x.id, k: (x.attempted ? 1 : 0) + Math.random() })).sort((a, b) => a.k - b.k).slice(0, n).map((x) => x.id);

/** Full exam. Sections can be opened in any order; answers, remaining time and the place in the recording are kept. */
@Injectable({ providedIn: 'root' })
export class ExamService {
  private api = inject(ApiService);
  private router = inject(Router);
  private drafts = inject(DraftService);
  readonly state = signal<ExamState | null>(read());
  readonly failed = signal(false);
  /** True while leaving the section would lose a recording that has not been sent. */
  readonly unsaved = signal(false);
  readonly current = computed<Skill | null>(() => { const s = this.state(); return s && !s.over ? s.current : null; });
  readonly finished = computed(() => !!this.state()?.over);

  start(): void {
    this.failed.set(false);
    forkJoin({ r: this.api.statuses('reading'), l: this.api.statuses('listening'), w: this.api.statuses('writing') }).subscribe({
      next: ({ r, l, w }) => {
        const ids = {
          reading: [...pick(r.filter((x) => x.metadata?.passage !== 3), 2), ...pick(r.filter((x) => x.metadata?.passage === 3), 1)],
          listening: [1, 2, 3, 4].flatMap((s) => pick(l.filter((x) => x.metadata?.section === s), 1)),
          writing: [1, 2].flatMap((t) => pick(w.filter((x) => x.metadata?.task === t), 1))
        };
        if (ids.reading.length < 3 || ids.listening.length < 4 || ids.writing.length < 2) { this.failed.set(true); return; }
        this.drafts.clearExam();
        this.set({ current: 'speaking', bands: {}, over: false, left: {}, listening: START, ids });
        this.open();
      },
      error: () => this.failed.set(true)
    });
  }
  isDone(skill: Skill): boolean { return skill in (this.state()?.bands ?? {}); }
  /** Opens the current section, or the first unfinished one when the current is already finished. */
  open(): void {
    const s = this.state();
    if (!s || s.over) { this.router.navigate(['/dashboard']); return; }
    if (this.isDone(s.current)) { this.advance(); return; }
    this.show(s.current);
  }
  goto(skill: Skill): void { if (!this.isDone(skill)) this.show(skill); }
  /** Called by a section when it opens. Tells whether it works in exam mode and keeps Back and reload consistent. */
  enter(skill: Skill, mode: string | null): boolean {
    const s = this.state();
    if (mode !== 'exam' || !s || s.over) return false;
    if (this.isDone(skill)) { setTimeout(() => this.open()); return false; }
    if (s.current !== skill) this.set({ ...s, current: skill });
    return true;
  }
  record(skill: Skill, band: number | null): void {
    const s = this.state();
    if (s) this.set({ ...s, bands: { ...s.bands, [skill]: band } });
  }
  next(skill: Skill, band: number | null): void {
    this.record(skill, band);
    this.advance();
  }
  finish(): void {
    const s = this.state();
    if (s) this.set({ ...s, over: true });
    this.router.navigate(['/dashboard']);
  }
  quit(): void {
    this.set(null);
    this.router.navigate(['/dashboard']);
  }
  reset(): void { this.set(null); }

  timeLeft(skill: Skill): number | null { return this.state()?.left[skill] ?? null; }
  saveTime(skill: Skill, seconds: number): void {
    const s = this.state();
    if (s && s.left[skill] !== seconds) this.set({ ...s, left: { ...s.left, [skill]: seconds } });
  }
  saveListening(place: ListeningPlace): void {
    const s = this.state();
    if (s) this.set({ ...s, listening: place });
  }

  private advance(): void {
    const s = this.state();
    if (!s) { this.router.navigate(['/dashboard']); return; }
    const from = SKILLS.indexOf(s.current);
    const next = [...SKILLS.slice(from + 1), ...SKILLS.slice(0, from)].find((x) => !this.isDone(x));
    if (next) this.show(next);
    else this.finish();
  }
  private show(skill: Skill): void {
    this.set({ ...this.state()!, current: skill });
    this.router.navigate([SKILL_ROUTE[skill]], { queryParams: { mode: 'exam' } });
  }
  private set(v: ExamState | null): void {
    this.state.set(v);
    if (v) sessionStorage.setItem(KEY, JSON.stringify(v));
    else sessionStorage.removeItem(KEY);
  }
}
