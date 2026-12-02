import { HttpErrorResponse } from '@angular/common/http';
import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService, Task, TaskStatus, WritingResult } from './core/api';
import { Key } from './core/dict';
import { DraftService } from './core/draft';
import { ExamService } from './core/exam';
import { I18n } from './core/i18n';
import { Store } from './core/store';
import { BandResultComponent } from './shared/band-result.component';
import { ConsentService } from './core/consent';
import { AiConsentComponent } from './shared/ai-consent.component';
import { AiFlagComponent } from './shared/ai-flag.component';
import { IconComponent } from './shared/icon.component';
import { TaskChartComponent } from './shared/task-chart.component';
import { TimerComponent } from './shared/timer.component';

interface Draft { essay: string; plan: string; question: string; }
interface Part { no: 1 | 2; title: string; essay: string; res: WritingResult; }
const CUSTOM = 'custom';
type Topic = number | typeof CUSTOM;
const EMPTY: Draft = { essay: '', plan: '', question: '' };
const count = (s: string): number => s.trim() ? s.trim().split(/\s+/).length : 0;
export const taskNo = (t: { metadata?: { task?: number } } | null | undefined): 1 | 2 => t?.metadata?.task === 1 ? 1 : 2;

@Component({
  standalone: true,
  selector: 'app-writing',
  imports: [FormsModule, RouterLink, IconComponent, TimerComponent, BandResultComponent, TaskChartComponent, AiConsentComponent, AiFlagComponent],
  templateUrl: './writing.component.html',
  styleUrl: './writing.component.css'
})
export class WritingComponent {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private drafts = inject(DraftService);
  private store = inject(Store);
  private consent = inject(ConsentService);
  readonly exam = inject(ExamService);
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;
  readonly CUSTOM = CUSTOM;
  readonly minQuestion = 15;
  readonly count = count;
  readonly examMode = this.exam.enter('writing', this.route.snapshot.queryParamMap.get('mode'));

  readonly tasks = signal<Task[]>([]);
  readonly statuses = signal<TaskStatus[]>([]);
  readonly groups = computed(() => ([1, 2] as const).map((no) => ({ no, tasks: this.tasks().filter((x) => taskNo(x) === no) })));
  readonly topic = signal<Topic | null>(null);
  readonly task = computed(() => this.tasks().find((x) => x.id === this.topic()) ?? null);
  readonly no = computed(() => this.topic() === CUSTOM ? 2 : taskNo(this.task()));
  readonly texts = signal<Record<string, Draft>>({});
  readonly draft = computed(() => this.texts()[String(this.topic())] ?? EMPTY);
  readonly minutes = signal(40);
  readonly focus = signal(false);
  readonly saved = signal(false);
  readonly failed = signal(false);
  readonly state = signal<'idle' | 'confirm' | 'sending' | 'failed'>('idle');
  readonly problem = signal<Key>('grading_failed');
  readonly result = signal<{ band: number; parts: Part[]; progressId?: number } | null>(null);
  /** The consent card is shown when an essay is about to be sent to Google without a yes on file. */
  readonly askAi = signal(false);
  readonly aiDeclined = signal(false);
  readonly shown = signal(0);

  readonly minWords = computed(() => this.no() === 1 ? 150 : 250);
  readonly words = computed(() => count(this.draft().essay));
  readonly paragraphs = computed(() => this.draft().essay.split(/\n+/).filter((p) => p.trim()).length);
  readonly canSubmit = computed(() => {
    if (this.state() === 'sending') return false;
    if (this.examMode) return this.tasks().some((x) => count(this.texts()[x.id]?.essay ?? ''));
    return this.words() > 0 && (this.topic() === CUSTOM ? this.draft().question.trim().length >= this.minQuestion : !!this.task());
  });
  readonly criteria: { label: Key; key: string }[] = [
    { label: 'task_achievement', key: 'task_achievement' }, { label: 'coherence_cohesion', key: 'coherence' },
    { label: 'lexical_resource', key: 'lexical_resource' }, { label: 'grammatical_range', key: 'grammatical_range' }
  ];
  readonly part = computed(() => this.result()?.parts[this.shown()] ?? null);
  readonly hasDetails = computed(() => this.criteria.some((c) => this.part()?.res.detailed_feedback?.[c.key]));

  constructor() {
    this.load();
    if (!this.consent.settings()) this.consent.load().subscribe({ error: () => {} });
  }

  load(): void {
    this.failed.set(false);
    this.api.tasks('writing').subscribe({
      next: (all) => {
        if (this.examMode) {
          const ids = this.exam.state()?.ids.writing ?? [];
          this.tasks.set(ids.map((id) => all.find((x) => x.id === id)).filter((x): x is Task => !!x));
          for (const x of this.tasks()) this.loadDraft(x.id);
          this.minutes.set(60);
          this.choose(this.tasks()[0]?.id ?? CUSTOM);
          return;
        }
        this.tasks.set(all);
        const id = this.route.snapshot.queryParamMap.get('task_id');
        const first = all.find((x) => taskNo(x) === 2) ?? all[0];
        this.choose(id === CUSTOM ? CUSTOM : all.find((x) => x.id === Number(id))?.id ?? first?.id ?? CUSTOM);
      },
      error: () => this.failed.set(true)
    });
    if (!this.examMode) this.api.statuses('writing').subscribe({ next: (s) => this.statuses.set(s), error: () => {} });
  }
  attempted(id: number): boolean { return !!this.statuses().find((s) => s.id === id)?.attempted; }
  choose(id: Topic): void {
    this.topic.set(id);
    this.result.set(null);
    this.state.set('idle');
    this.saved.set(false);
    if (!this.examMode || !this.texts()[String(id)]) this.loadDraft(id);
    if (!this.examMode) this.minutes.set(this.no() === 1 ? 20 : 40);
  }
  private loadDraft(id: Topic): void {
    const d = this.drafts.load<Draft>(this.draftName(id));
    this.texts.update((all) => ({ ...all, [id]: d ?? EMPTY }));
  }
  edit(patch: Partial<Draft>): void {
    const next = { ...this.draft(), ...patch };
    this.texts.update((all) => ({ ...all, [String(this.topic())]: next }));
    this.drafts.save(this.draftName(), next);
    this.saved.set(true);
    if (this.state() === 'confirm') this.state.set('idle');
  }
  wordsOf(id: number): number { return count(this.texts()[id]?.essay ?? ''); }
  @HostListener('document:keydown.escape') leaveFocus(): void { this.focus.set(false); }

  onExpired(): void { if (this.examMode && this.canSubmit()) this.submit(true); }
  submit(force = false): void {
    if (!this.canSubmit()) return;
    if (!this.consent.ai()) { this.askAi.set(true); return; }
    this.askAi.set(false);
    this.aiDeclined.set(false);
    if (this.examMode) { this.submitExam(force); return; }
    this.state.set('sending');
    const base = { essay_text: this.draft().essay, duration_minutes: this.minutes() };
    const body = this.topic() === CUSTOM ? { ...base, custom_question: this.draft().question.trim() } : { ...base, task_id: this.task()!.id };
    this.api.submitEssay(body).subscribe({
      next: (res) => {
        const empty = !res.band_score && !res.formatted_feedback && !Object.values(res.detailed_feedback ?? {}).some(Boolean);
        this.state.set(empty ? 'failed' : 'idle');
        if (empty) return;
        this.done(res.band_score, [{ no: this.no(), title: this.task()?.title ?? this.t('own_topic'), essay: this.draft().essay, res }], res.progress_id);
        this.drafts.clear(this.draftName());
        this.statuses.update((l) => l.map((s) => s.id === this.topic() ? { ...s, attempted: true } : s));
      },
      error: (e: HttpErrorResponse) => this.fail(e)
    });
  }
  private submitExam(force: boolean): void {
    const [one, two] = this.tasks();
    const text = (x: Task) => this.texts()[x.id]?.essay ?? '';
    if (!force && this.state() !== 'confirm' && (!text(one).trim() || !text(two).trim())) { this.state.set('confirm'); return; }
    this.state.set('sending');
    this.api.submitExamWriting({ task1: { task_id: one.id, essay_text: text(one) }, task2: { task_id: two.id, essay_text: text(two) } }).subscribe({
      next: (r) => {
        this.state.set('idle');
        this.done(r.band_score, r.parts.map((p) => {
          const task = p.task === 1 ? one : two;
          return { no: p.task, title: task.title, essay: text(task), res: p };
        }), r.progress_id);
        this.exam.record('writing', r.band_score);
        for (const x of this.tasks()) this.drafts.clear(this.draftName(x.id));
      },
      error: (e: HttpErrorResponse) => this.fail(e)
    });
  }
  private fail(e: HttpErrorResponse): void {
    const code = e.error?.detail;
    if (code === 'consent_required') {
      this.consent.load().subscribe({ error: () => {} });
      this.state.set('idle');
      this.askAi.set(true);
      return;
    }
    this.problem.set(code === 'not_configured' ? 'gr_not_configured' : code === 'quota' ? 'gr_quota' : 'grading_failed');
    this.state.set('failed');
  }
  declineAi(): void {
    this.askAi.set(false);
    this.aiDeclined.set(true);
  }
  private done(band: number, parts: Part[], progressId?: number): void {
    this.shown.set(0);
    this.result.set({ band, parts, progressId });
    this.focus.set(false);
    this.store.refresh();
    scrollTo({ top: 0, behavior: 'smooth' });
  }
  private draftName(id: Topic | null = this.topic()): string { return `${this.examMode ? 'exam.' : ''}writing.${id}`; }
  improve(): void { this.result.set(null); }
  fresh(): void {
    this.drafts.clear(this.draftName());
    this.choose(this.topic()!);
  }
}
