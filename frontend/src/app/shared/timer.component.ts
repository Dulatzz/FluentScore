import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, output, signal, untracked } from '@angular/core';
import { Skill } from '../core/api';
import { ExamService } from '../core/exam';
import { I18n } from '../core/i18n';
import { IconComponent } from './icon.component';

/** Countdown. Waits while `running` is false, can be hidden, turns red for the last five minutes. */
@Component({
  selector: 'app-timer',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="timer num" [class.low]="left() <= 300 && left() > 0" [class.over]="left() === 0"
      [attr.aria-label]="t('toggle_timer')" [title]="t('toggle_timer')" (click)="hidden.set(!hidden())">
      <app-icon name="clock" [size]="18" />
      @if (!hidden()) { <span>{{ label() }}</span> }
    </button>
  `,
  styles: `
    .timer { display: inline-flex; align-items: center; gap: 8px; min-height: 36px; padding: 4px 12px; border: 1px solid var(--line-2); border-radius: var(--r);
      background: var(--sheet); font-weight: 600; }
    .timer:hover { border-color: var(--ink-3); }
    .timer.low { color: var(--bad); border-color: var(--bad); }
    .timer.over { background: var(--bad-wash); color: var(--bad); border-color: var(--bad); }
  `
})
export class TimerComponent {
  readonly t = inject(I18n).t;
  readonly minutes = input(40);
  readonly running = input(true);
  /** Section whose remaining time is kept between visits during an exam. */
  readonly keep = input<Skill | null>(null);
  readonly expired = output<void>();
  private exam = inject(ExamService);
  readonly left = signal(0);
  readonly hidden = signal(false);
  private deadline = 0;
  private id: ReturnType<typeof setInterval> | null = null;

  constructor() {
    effect(() => {
      const total = this.minutes() * 60;
      const skill = this.keep();
      untracked(() => { this.left.set((skill && this.exam.timeLeft(skill)) ?? total); this.restart(); });
    });
    effect(() => {
      this.running();
      untracked(() => this.restart());
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }
  label(): string {
    const s = this.left();
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }
  private restart(): void {
    this.stop();
    if (!this.running() || this.left() <= 0) return;
    this.deadline = Date.now() + this.left() * 1000;
    this.id = setInterval(() => {
      const left = Math.max(0, Math.round((this.deadline - Date.now()) / 1000));
      this.left.set(left);
      const skill = this.keep();
      if (skill) this.exam.saveTime(skill, left);
      if (left === 0) { this.stop(); this.expired.emit(); }
    }, 500);
  }
  private stop(): void {
    if (this.id) clearInterval(this.id);
    this.id = null;
  }
}
