import { computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService, ObjectiveResult, Question, Task, TaskStatus } from '../core/api';
import { DraftService } from '../core/draft';
import { ExamService } from '../core/exam';
import { I18n } from '../core/i18n';
import { Store } from '../core/store';

interface Draft { answers: Record<number, string>; flags: number[]; extra?: unknown; }
export interface NumberedQuestion extends Question { part: number; }

/** Shared by Reading and Listening: one task in practice, several parts with continuous numbering in the exam. */
export abstract class ObjectiveTest {
  protected api = inject(ApiService);
  protected route = inject(ActivatedRoute);
  protected router = inject(Router);
  protected drafts = inject(DraftService);
  protected store = inject(Store);
  readonly exam = inject(ExamService);
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;

  readonly tests = signal<TaskStatus[]>([]);
  readonly taskId = signal<number | null>(null);
  readonly parts = signal<Task[]>([]);
  readonly index = signal(0);
  readonly task = computed<Task | null>(() => this.parts()[this.index()] ?? null);
  readonly all = computed<NumberedQuestion[]>(() => {
    let n = 0;
    return this.parts().flatMap((p, part) =>
      [...p.questions].sort((a, b) => a.question_order - b.question_order).map((q) => ({ ...q, part, question_order: ++n })));
  });
  readonly questions = computed(() => this.all().filter((q) => q.part === this.index()));
  readonly range = computed(() => { const q = this.questions(); return q.length ? `${q[0].question_order}–${q[q.length - 1].question_order}` : ''; });
  readonly partNames = computed(() => this.parts().map((_, i) => this.t(this.skill === 'reading' ? 'passage_n' : 'part_n', { n: i + 1 })));
  readonly answers = signal<Record<number, string>>({});
  readonly flags = signal<Set<number>>(new Set());
  readonly result = signal<ObjectiveResult | null>(null);
  readonly failed = signal(false);
  readonly submitState = signal<'idle' | 'confirm' | 'sending' | 'failed'>('idle');
  readonly missing = computed(() => this.all().filter((q) => !this.answers()[q.id]?.trim()).length);
  examMode = false;

  constructor(readonly skill: 'reading' | 'listening') {}

  protected init(): void {
    const q = this.route.snapshot.queryParamMap;
    this.examMode = this.exam.enter(this.skill, q.get('mode'));
    this.load(Number(q.get('task_id')) || null);
  }
  load(wanted: number | null = this.taskId()): void {
    this.failed.set(false);
    if (this.examMode) {
      forkJoin((this.exam.state()?.ids[this.skill] ?? []).map((id) => this.api.task(id))).subscribe({
        next: (list) => this.begin(list),
        error: () => this.failed.set(true)
      });
      return;
    }
    this.api.statuses(this.skill).subscribe({
      next: (list) => {
        this.tests.set(list);
        const id = list.some((x) => x.id === wanted) ? wanted : (list.find((x) => !x.attempted) ?? list[0])?.id ?? null;
        if (id) this.open(id);
      },
      error: () => this.failed.set(true)
    });
  }
  open(id: number): void {
    this.taskId.set(id);
    this.parts.set([]);
    this.result.set(null);
    this.submitState.set('idle');
    this.api.task(id).subscribe({
      next: (task) => { if (this.taskId() === id) this.begin([task]); },
      error: () => this.failed.set(true)
    });
  }
  private begin(list: Task[]): void {
    const d = this.drafts.load<Draft>(this.draftName());
    this.answers.set(d?.answers ?? {});
    this.flags.set(new Set(d?.flags ?? []));
    this.restoreExtra(d?.extra);
    this.index.set(0);
    this.parts.set(list);
    this.onReady();
  }
  answer(e: { id: number; value: string }): void {
    this.answers.update((a) => ({ ...a, [e.id]: e.value }));
    if (this.submitState() !== 'sending') this.submitState.set('idle');
    this.keep();
  }
  flag(id: number): void {
    this.flags.update((f) => {
      const next = new Set(f);
      if (!next.delete(id)) next.add(id);
      return next;
    });
    this.keep();
  }
  /** Shows the part with the question and moves to it. */
  goTo(id: number): void {
    const q = this.all().find((x) => x.id === id);
    if (!q) return;
    this.index.set(q.part);
    setTimeout(() => {
      const el = document.getElementById('q' + id);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
    });
  }
  submit(force = false): void {
    if (!this.parts().length || this.result() || this.submitState() === 'sending') return;
    if (!force && this.missing() && this.submitState() !== 'confirm') { this.submitState.set('confirm'); return; }
    this.submitState.set('sending');
    const sent = this.parts().map((p) => ({ task_id: p.id, answers: p.questions.map((q) => ({ question_id: q.id, answer: this.answers()[q.id] ?? '' })) }));
    const call = this.examMode ? this.api.submitExam(this.skill, sent) : this.api.submitAnswers(sent[0].task_id, sent[0].answers);
    call.subscribe({
      next: (res) => {
        this.result.set(res);
        if (this.examMode) this.exam.record(this.skill, res.band_score);
        this.submitState.set('idle');
        this.drafts.clear(this.draftName());
        const ids = sent.map((x) => x.task_id);
        this.tests.update((l) => l.map((x) => ids.includes(x.id) ? { ...x, attempted: true } : x));
        this.store.refresh();
        this.afterSubmit();
      },
      error: () => this.submitState.set('failed')
    });
  }
  again(): void {
    this.drafts.clear(this.draftName());
    if (this.taskId()) this.open(this.taskId()!);
  }
  nextTest(): void {
    const list = this.tests(), i = list.findIndex((x) => x.id === this.taskId());
    const next = list.slice(i + 1).concat(list.slice(0, i)).find((x) => !x.attempted) ?? list[(i + 1) % list.length];
    if (next) this.open(next.id);
  }
  protected keep(): void {
    if (!this.result()) this.drafts.save(this.draftName(), { answers: this.answers(), flags: [...this.flags()], extra: this.extra() });
  }
  protected draftName(): string { return this.examMode ? `exam.${this.skill}` : `${this.skill}.${this.taskId()}`; }
  protected extra(): unknown { return undefined; }
  protected restoreExtra(_: unknown): void {}
  protected onReady(): void {}
  protected afterSubmit(): void {}
}
