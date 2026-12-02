import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { AnswerDetail, ObjectiveResult, Question } from '../core/api';
import { I18n } from '../core/i18n';
import { IconComponent } from './icon.component';

export interface Parsed { id: number; order: number; stem: string; options: { letter: string; text: string }[]; }

/** "[MCQ] Stem: A) one B) two" becomes a stem with options; anything else is a text gap. */
export function parseQuestion(q: Question): Parsed {
  const text = q.question_text.replace(/^\[(MCQ|FILL)\]\s*/i, '');
  const options = [...text.matchAll(/(?:^|\s)([A-H])\)\s*(.*?)(?=\s+[A-H]\)|$)/g)].map((m) => ({ letter: m[1], text: m[2].trim() }));
  if (options.length < 2) return { id: q.id, order: q.question_order, stem: text, options: [] };
  return { id: q.id, order: q.question_order, stem: text.slice(0, text.search(/(?:^|\s)A\)/)).replace(/:\s*$/, '').trim(), options };
}

@Component({
  selector: 'app-questions',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ol class="list">
      @for (q of parsed(); track q.id) {
        <li class="q" [id]="'q' + q.id" [class.ok]="mark(q.id)?.is_correct === true" [class.bad]="mark(q.id)?.is_correct === false">
          <span class="no num">{{ q.order }}</span>
          <div class="body">
            <div class="head">
              <p [id]="'s' + q.id">{{ q.stem }}</p>
              @if (!result()) {
                <button type="button" class="flag" [class.on]="flags().has(q.id)" [attr.aria-pressed]="flags().has(q.id)"
                  [attr.aria-label]="t('flag_question')" [title]="t('flag_question')" (click)="flagged.emit(q.id)"><app-icon name="flag" [size]="18" /></button>
              }
            </div>
            @if (q.options.length) {
              <div class="opts" role="radiogroup" [attr.aria-labelledby]="'s' + q.id">
                @for (o of q.options; track o.letter) {
                  <label class="opt" [class.picked]="answers()[q.id] === o.letter"
                    [class.right]="result() && same(mark(q.id)?.correct_answer, o.letter)"
                    [class.wrong]="result() && answers()[q.id] === o.letter && !mark(q.id)?.is_correct">
                    <input class="sr" type="radio" [name]="'q' + q.id" [value]="o.letter" [checked]="answers()[q.id] === o.letter"
                      [disabled]="!!result()" (change)="answered.emit({ id: q.id, value: o.letter })" />
                    <b>{{ o.letter }}</b><span>{{ o.text }}</span>
                  </label>
                }
              </div>
            } @else {
              <input class="gap" type="text" autocomplete="off" spellcheck="false" [attr.aria-labelledby]="'s' + q.id" [value]="answers()[q.id] || ''"
                [disabled]="!!result()" (input)="answered.emit({ id: q.id, value: $any($event.target).value })" />
            }
            @if (mark(q.id); as m) {
              <p class="verdict">
                <app-icon [name]="m.is_correct ? 'check' : 'x'" [size]="18" />
                @if (m.is_correct) { {{ t('correct') }} } @else { {{ t('correct_answer_is') }} <b>{{ m.correct_answer }}</b> }
              </p>
            }
          </div>
        </li>
      }
    </ol>
  `,
  styles: `
    .q { display: grid; grid-template-columns: 40px 1fr; padding: 16px 0; border-bottom: 1px solid var(--line); scroll-margin: 96px; }
    .q:last-child { border-bottom: 0; }
    .no { width: 28px; height: 28px; display: grid; place-items: center; border: 1px solid var(--line-2); border-radius: 4px; font-size: 14px; font-weight: 600; }
    .q.ok .no { background: var(--ok-wash); border-color: var(--ok); color: var(--ok); }
    .q.bad .no { background: var(--bad-wash); border-color: var(--bad); color: var(--bad); }
    .head { display: flex; gap: 8px; align-items: flex-start; min-height: 28px; }
    .head p { flex: 1; padding-top: 2px; }
    .flag { border: 0; background: none; padding: 5px; border-radius: 4px; color: var(--ink-3); }
    .flag:hover { background: var(--well); color: var(--ink); }
    .flag.on { background: var(--gold); color: var(--on-gold); }
    .opts { display: grid; gap: 4px; margin-top: 10px; }
    .opt { display: flex; align-items: baseline; gap: 10px; padding: 7px 10px; border: 1px solid transparent; border-radius: var(--r); cursor: pointer; }
    .opt:hover { background: var(--well); }
    .opt b { flex: none; width: 26px; height: 26px; display: grid; place-items: center; border: 1px solid var(--line-2); border-radius: 50%; font-size: 13px; font-weight: 600; background: var(--sheet); }
    .opt.picked { background: var(--blue-wash); }
    .opt.picked b { background: var(--blue-fill); border-color: var(--blue-fill); color: var(--on-blue); }
    .opt:focus-within { outline: 2px solid var(--blue); }
    .opt:has(:disabled) { cursor: default; }
    .opt.right { background: var(--ok-wash); }
    .opt.right b { background: var(--ok); border-color: var(--ok); color: var(--sheet); }
    .opt.wrong { background: var(--bad-wash); }
    .opt.wrong b { background: var(--bad); border-color: var(--bad); color: var(--sheet); }
    .gap { margin-top: 10px; width: 100%; max-width: 320px; border: 0; border-bottom: 2px solid var(--line-2); border-radius: 0; background: var(--well); padding: 8px 10px; }
    .gap:focus { outline: 0; border-bottom-color: var(--blue); background: var(--blue-wash); }
    .q.ok .gap { border-color: var(--ok); } .q.bad .gap { border-color: var(--bad); }
    .verdict { display: flex; align-items: center; gap: 6px; margin-top: 10px; font-size: 15px; }
    .q.ok .verdict { color: var(--ok); } .q.bad .verdict { color: var(--bad); }
  `
})
export class QuestionsComponent {
  readonly t = inject(I18n).t;
  readonly questions = input.required<Question[]>();
  readonly answers = input.required<Record<number, string>>();
  readonly flags = input<Set<number>>(new Set());
  readonly result = input<ObjectiveResult | null>(null);
  readonly answered = output<{ id: number; value: string }>();
  readonly flagged = output<number>();
  readonly parsed = computed(() => [...this.questions()].sort((a, b) => a.question_order - b.question_order).map(parseQuestion));
  private marks = computed(() => new Map((this.result()?.details ?? []).map((d) => [d.question_id, d])));

  mark(id: number): AnswerDetail | undefined { return this.marks().get(id); }
  same(a: string | undefined, b: string): boolean { return (a ?? '').trim().toLowerCase() === b.trim().toLowerCase(); }
}

/** The numbered strip at the bottom of a test, as in the computer-delivered exam: the current part is open, the others are folded. */
@Component({
  selector: 'app-question-nav',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="cells" [attr.aria-label]="t('questions')">
      @for (g of groups(); track g.part) {
        @if (g.part === current() || groups().length === 1) {
          @for (q of g.list; track q.id) {
            <button type="button" class="cell" [class.filled]="!result() && !!(answers()[q.id] || '').trim()" [class.flag]="!result() && flags().has(q.id)"
              [class.ok]="state(q.id) === true" [class.bad]="state(q.id) === false" (click)="chosen.emit(q.id)">{{ q.question_order }}</button>
          }
        } @else {
          <button type="button" class="cell fold" [class.flag]="!result() && g.flagged" (click)="chosen.emit(g.list[0].id)">{{ names()[g.part] }}<b class="num">{{ g.done }}/{{ g.list.length }}</b></button>
        }
      }
    </nav>
  `,
  styles: `.cell { min-width: 32px; height: 32px; padding: 0 4px; } .fold { display: inline-flex; align-items: center; gap: 8px; padding: 0 12px; background: var(--well); } .fold b { font-weight: 600; color: var(--ink); }`
})
export class QuestionNavComponent {
  readonly t = inject(I18n).t;
  readonly questions = input.required<(Question & { part?: number })[]>();
  readonly answers = input.required<Record<number, string>>();
  readonly flags = input<Set<number>>(new Set());
  readonly result = input<ObjectiveResult | null>(null);
  readonly current = input(0);
  readonly names = input<string[]>([]);
  readonly chosen = output<number>();
  /** Folded parts count answered questions before checking and correct ones after it. */
  readonly groups = computed(() => {
    const out: { part: number; list: Question[]; done: number; flagged: boolean }[] = [];
    for (const q of [...this.questions()].sort((a, b) => a.question_order - b.question_order)) {
      const part = q.part ?? 0;
      if (out.at(-1)?.part !== part) out.push({ part, list: [], done: 0, flagged: false });
      const g = out[out.length - 1];
      g.list.push(q);
      if (this.result() ? this.state(q.id) : (this.answers()[q.id] || '').trim()) g.done++;
      if (this.flags().has(q.id)) g.flagged = true;
    }
    return out;
  });

  state(id: number): boolean | undefined { return this.result()?.details.find((d) => d.question_id === id)?.is_correct; }
}
