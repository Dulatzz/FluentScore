import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AnswerDetail, ObjectiveResult, Question } from '../core/api';
import { I18n } from '../core/i18n';
import { IconComponent } from '../shared/icon.component';
import { QuestionsComponent } from '../shared/questions.component';
import { GlossedComponent } from './glossed.component';
import { PrepStore } from './prep.store';
import { TEXTS } from './texts';
import { TextQuestion, countWords } from './types';

const TFNG = ['TRUE', 'FALSE', 'NOT GIVEN'];
const LETTERS = 'ABCDEFGH';
const optionsOf = (q: TextQuestion): string[] => q.kind === 'tfng' ? TFNG : q.kind === 'mcq' ? q.options : [];
const answerOf = (q: TextQuestion): string => q.kind === 'gap' ? q.answer : LETTERS[q.kind === 'tfng' ? TFNG.indexOf(q.answer) : q.answer];

/** A reading text with a glossary. Questions appear after the text has been read and are checked in the browser. */
@Component({
  selector: 'app-text',
  standalone: true,
  imports: [RouterLink, IconComponent, GlossedComponent, QuestionsComponent],
  template: `
    @if (text(); as x) {
      <div class="page" [class.page-wide]="open()">
        <a class="back" routerLink="/prep" [queryParams]="{ tab: 'texts' }"><app-icon name="left" [size]="18" />{{ t('to_study') }}</a>
        <div class="read" [class.two]="open()" [class.side]="!open()">
          <article class="paper">
            <h1>{{ x.title }}</h1>
            <p class="about"><b>{{ x.level }}</b>{{ i18n.pick(x.about) }}</p>
            @for (p of x.paragraphs; track $index) { <p class="par"><app-glossed [text]="p" [glossary]="x.glossary" /></p> }
            <p class="hint">{{ t('tap_words') }}</p>
          </article>

          @if (!open()) {
            <div class="sheet talk"><h2>{{ t('questions') }}</h2><p class="muted">{{ t('questions_after') }}</p><button class="btn btn-main" (click)="toQuestions()">{{ t('to_questions') }}<app-icon name="arrow" [size]="18" /></button></div>
          } @else {
            <section class="sheet qs appear">
              @if (speed(); as n) { <p class="small muted">{{ t('your_speed', { n }) }}</p> }
              @if (result(); as r) {
                <div class="row"><span class="score grow">{{ t('raw_score', { a: r.raw_correct, b: r.total_questions }) }}</span>
                  <button class="btn" (click)="again()">{{ t('try_again') }}</button>
                  @if (next(); as n) { <a class="btn btn-main" [routerLink]="['/prep/texts', n.id]">{{ t('next_text') }}</a> }</div>
              }
              <app-questions [questions]="questions()" [answers]="answers()" [flags]="flags()" [result]="result()" (answered)="answer($event)" (flagged)="flag($event)" />
              @if (!result()) { <div class="row"><button class="btn btn-main" [disabled]="!answeredAny()" (click)="check()">{{ t('submit') }}</button></div> }
            </section>
          }
        </div>
      </div>
    }
  `,
  styleUrl: './reader.css'
})
export class TextComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly store = inject(PrepStore);
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;
  private params = toSignal(this.route.paramMap, { initialValue: this.route.snapshot.paramMap });
  readonly text = computed(() => TEXTS.find((x) => x.id === this.params().get('id')) ?? null);
  readonly next = computed(() => TEXTS[TEXTS.findIndex((x) => x.id === this.text()?.id) + 1] ?? null);
  readonly open = signal(false);
  readonly speed = signal<number | null>(null);
  readonly answers = signal<Record<number, string>>({});
  readonly flags = signal<Set<number>>(new Set());
  readonly result = signal<ObjectiveResult | null>(null);
  readonly answeredAny = computed(() => Object.values(this.answers()).some((v) => v.trim()));
  readonly questions = computed<Question[]>(() => (this.text()?.questions ?? []).map((q, i) => ({
    id: i + 1, question_order: i + 1, question_type: q.kind,
    question_text: `${q.q}${optionsOf(q).map((o, k) => ` ${LETTERS[k]}) ${o}`).join('')}`
  })));
  private started = 0;

  constructor() {
    this.store.load();
    effect(() => {
      const x = this.text();
      untracked(() => {
        if (!x) { this.router.navigate(['/prep'], { queryParams: { tab: 'texts' } }); return; }
        this.open.set(false);
        this.speed.set(null);
        this.again();
        this.started = Date.now();
        this.store.visit('texts', x.id);
      });
    });
  }
  toQuestions(): void {
    const min = (Date.now() - this.started) / 60000, wpm = Math.round(countWords(this.text()!.paragraphs) / min);
    // Outside these limits the text was skimmed or the page was left open.
    this.speed.set(wpm >= 40 && wpm <= 600 ? wpm : null);
    this.open.set(true);
  }
  answer(e: { id: number; value: string }): void { this.answers.update((a) => ({ ...a, [e.id]: e.value })); }
  flag(id: number): void {
    this.flags.update((f) => {
      const n = new Set(f);
      if (!n.delete(id)) n.add(id);
      return n;
    });
  }
  check(): void {
    const list = this.text()!.questions;
    const details: AnswerDetail[] = list.map((q, i) => {
      const yours = (this.answers()[i + 1] ?? '').trim(), right = answerOf(q);
      return { question_id: i + 1, question_text: q.q, your_answer: yours, correct_answer: right, is_correct: yours.toLowerCase() === right.toLowerCase() };
    });
    const n = details.filter((d) => d.is_correct).length;
    this.result.set({ attempt_id: 0, raw_correct: n, total_questions: list.length, scaled_correct_out_of_40: 0, band_score: 0, details });
    this.store.finish('texts', this.text()!.id);
  }
  again(): void {
    this.answers.set({});
    this.flags.set(new Set());
    this.result.set(null);
  }
}
