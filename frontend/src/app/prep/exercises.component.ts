import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { I18n } from '../core/i18n';
import { IconComponent } from '../shared/icon.component';
import { Exercise } from './types';

/** A short run of exercises, one on the screen at a time, with an explanation after every answer. */
@Component({
  selector: 'app-exercises',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (over()) {
      <div class="row">
        <p class="grow total">{{ t('ex_result', { a: score(), b: exercises().length }) }}</p>
        <button class="btn" (click)="restart()">{{ t('try_again') }}</button>
      </div>
    } @else {
      @let ex = current();
      <div class="row head"><span class="label grow">{{ t(ex.kind === 'choose' ? 'ex_choose' : ex.kind === 'order' ? 'ex_order' : 'ex_spot') }}</span><span class="num small muted">{{ index() + 1 }} / {{ exercises().length }}</span></div>

      @switch (ex.kind) {
        @case ('choose') {
          <p class="text">{{ ex.text }}</p>
          <div class="opts">
            @for (k of shuffled(); track k) {
              <button class="opt" [disabled]="answered()" [class.right]="answered() && k === ex.answer" [class.wrong]="answered() && picked() === k && k !== ex.answer" (click)="pick(k)">{{ ex.options[k] }}</button>
            }
          </div>
        }
        @case ('spot') {
          <p class="text spot">
            @for (p of ex.parts; track $index) {
              <button class="part" [disabled]="answered()" [class.right]="answered() && $index === ex.answer" [class.wrong]="answered() && picked() === $index && $index !== ex.answer" (click)="pick($index)">{{ p }}</button>
            }
          </p>
        }
        @case ('order') {
          <div class="opts">
            @for (k of answered() ? ordered() : shuffled(); track k) {
              @let place = placed().indexOf(k);
              <button class="opt line" [class.placed]="place >= 0" [disabled]="answered()" [class.right]="answered() && place === k" [class.wrong]="answered() && place !== k" (click)="place_(k)">
                <span class="no num">{{ answered() ? k + 1 : place >= 0 ? place + 1 : '' }}</span><span>{{ ex.items[k] }}</span>
              </button>
            }
          </div>
          @if (!answered()) {
            <div class="row">
              <button class="btn btn-main" [disabled]="placed().length < ex.items.length" (click)="check()">{{ t('ex_check') }}</button>
              <button class="btn btn-plain" [disabled]="!placed().length" (click)="placed.set([])">{{ t('ex_clear') }}</button>
            </div>
          }
        }
      }

      @if (answered()) {
        <div class="after appear" role="status">
          <p class="note" [class.ok]="right()" [class.bad]="!right()"><app-icon [name]="right() ? 'check' : 'info'" /><span><b>{{ t(right() ? 'ex_right' : 'ex_wrong') }}</b> {{ i18n.pick(ex.why) }}</span></p>
          <button class="btn btn-main" (click)="next()">{{ t(index() === exercises().length - 1 ? 'ex_finish' : 'ex_next') }}</button>
        </div>
      }
    }
  `,
  styles: `
    :host { display: grid; gap: 16px; }
    .text { font: 400 19px/1.6 var(--serif); }
    .opts { display: grid; gap: 8px; }
    .opt { text-align: left; padding: 12px 16px; border: 1px solid var(--line-2); border-radius: var(--r); background: var(--sheet); line-height: 1.45; }
    .opt:hover:not(:disabled) { border-color: var(--ink); }
    .line { display: grid; grid-template-columns: 34px 1fr; align-items: center; font-family: var(--serif); }
    .no { width: 24px; height: 24px; display: grid; place-items: center; border: 1px solid var(--line-2); border-radius: 4px; font: 600 14px/1 var(--sans); }
    .placed .no { background: var(--ink); border-color: var(--ink); color: var(--sheet); }
    .spot { line-height: 2.1; }
    .part { border: 0; border-bottom: 2px solid var(--line-2); border-radius: 4px 4px 0 0; background: none; padding: 2px 4px; margin-right: 2px; font: inherit; line-height: 1.5; text-align: left; }
    .part:hover:not(:disabled) { background: var(--blue-wash); border-color: var(--blue); }
    .right.right { background: var(--ok-wash); border-color: var(--ok); color: var(--ok); }
    .wrong.wrong { background: var(--bad-wash); border-color: var(--bad); color: var(--bad); }
    .right .no { background: var(--ok); border-color: var(--ok); color: var(--sheet); }
    .wrong .no { background: var(--bad); border-color: var(--bad); color: var(--sheet); }
    .after { display: grid; gap: 12px; justify-items: start; }
    .after .note { width: 100%; }
    .total { font-weight: 600; font-size: 20px; }
  `
})
export class ExercisesComponent {
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;
  readonly exercises = input.required<Exercise[]>();
  readonly finished = output<number>();
  readonly index = signal(0);
  readonly picked = signal<number | null>(null);
  readonly placed = signal<number[]>([]);
  readonly answered = signal(false);
  readonly score = signal(0);
  readonly over = signal(false);
  readonly shuffled = signal<number[]>([]);
  readonly current = computed(() => this.exercises()[Math.min(this.index(), this.exercises().length - 1)]);
  readonly ordered = computed(() => [...this.shuffled()].sort((a, b) => a - b));
  readonly right = computed(() => {
    const ex = this.current();
    return ex.kind === 'order' ? this.placed().every((k, i) => k === i) : this.picked() === ex.answer;
  });

  constructor() {
    effect(() => {
      this.exercises();
      untracked(() => this.restart());
    });
  }
  restart(): void {
    this.score.set(0);
    this.over.set(false);
    this.show(0);
  }
  pick(i: number): void {
    this.picked.set(i);
    this.settle();
  }
  place_(k: number): void { this.placed.update((l) => l.includes(k) ? l.filter((x) => x !== k) : [...l, k]); }
  check(): void { this.settle(); }
  next(): void {
    if (this.index() < this.exercises().length - 1) { this.show(this.index() + 1); return; }
    this.over.set(true);
    this.finished.emit(this.score());
  }
  private settle(): void {
    this.answered.set(true);
    if (this.right()) this.score.update((n) => n + 1);
  }
  private show(i: number): void {
    this.index.set(i);
    this.picked.set(null);
    this.placed.set([]);
    this.answered.set(false);
    const ex = this.exercises()[i];
    if (ex?.kind === 'order') this.shuffled.set(shuffle(ex.items.length));
    // TRUE / FALSE / NOT GIVEN always stay in the exam order.
    if (ex?.kind === 'choose') this.shuffled.set(ex.options.includes('NOT GIVEN') ? ex.options.map((_, k) => k) : shuffle(ex.options.length));
  }
}

/** Random order that is never the original one. */
function shuffle(n: number): number[] {
  const list = Array.from({ length: n }, (_, i) => i);
  do {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  } while (n > 1 && list.every((k, i) => k === i));
  return list;
}
