import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ConsentService } from './core/consent';
import { I18n, LANGS } from './core/i18n';
import { Store } from './core/store';
import { IconComponent } from './shared/icon.component';

/** First visit: target, the choice about AI, and what happens to the data. Both AI answers are equal buttons; nothing is pre-selected. */
@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [RouterLink, IconComponent],
  template: `
    <main class="wrap">
      <div class="top"><span class="brand"><img src="mark.svg" width="28" height="28" alt="" />FluentScore</span>
        <div class="seg" role="group" [attr.aria-label]="t('language')">@for (l of langs; track l) { <button type="button" [attr.aria-pressed]="i18n.lang() === l" (click)="i18n.set(l)">{{ l.toUpperCase() }}</button> }</div></div>
      <ol class="steps" [attr.aria-label]="t('wl_steps')">@for (n of [0, 1, 2]; track n) { <li [class.on]="step() === n" [class.past]="step() > n" [attr.aria-current]="step() === n ? 'step' : null">{{ n + 1 }}</li> }</ol>

      <section class="sheet card appear" aria-live="polite">
        @switch (step()) {
          @case (0) {
            <h1>{{ t('wl_target_h') }}</h1>
            <p class="lead">{{ t('wl_target_p') }}</p>
            <div class="bands" role="radiogroup" [attr.aria-label]="t('target_band')">
              @for (b of bands; track b) { <button type="button" role="radio" [attr.aria-checked]="store.target() === b" class="cell num" [class.on]="store.target() === b" (click)="store.setTarget(b)">{{ b.toFixed(1) }}</button> }
            </div>
            <p class="small muted">{{ t('wl_target_note') }}</p>
          }
          @case (1) {
            <h1>{{ t('wl_ai_h') }}</h1>
            <p class="lead">{{ t('wl_ai_p') }}</p>
            <div class="choices" role="radiogroup" [attr.aria-label]="t('wl_ai_h')">
              <button type="button" role="radio" class="choice" [attr.aria-checked]="ai() === true" (click)="ai.set(true)">
                <b>{{ t('wl_ai_yes') }}</b><span>{{ t('wl_ai_yes_p') }}</span></button>
              <button type="button" role="radio" class="choice" [attr.aria-checked]="ai() === false" (click)="ai.set(false)">
                <b>{{ t('wl_ai_no') }}</b><span>{{ t('wl_ai_no_p') }}</span></button>
            </div>
            <p class="small muted">{{ t('wl_ai_note') }}</p>
          }
          @case (2) {
            <h1>{{ t('wl_data_h') }}</h1>
            <ul class="facts">
              <li><app-icon name="check" />{{ t('wl_data_1') }}</li>
              <li><app-icon name="check" />{{ t('wl_data_2') }}</li>
              <li><app-icon name="check" />{{ t('wl_data_3') }}</li>
              <li><app-icon name="check" />{{ t('wl_data_4') }}</li>
            </ul>
            <p class="small muted">{{ t('wl_accept_note') }} <a routerLink="/privacy" target="_blank">{{ t('privacy_link') }}</a></p>
          }
        }
        @if (failed()) { <p class="note bad" role="alert"><app-icon name="info" />{{ t('load_failed') }}</p> }
        <div class="row nav">
          @if (step() > 0) { <button type="button" class="btn" (click)="step.set(step() - 1)">{{ t('prev') }}</button> }
          <span class="grow"></span>
          @if (step() < 2) { <button type="button" class="btn btn-main" [disabled]="step() === 1 && ai() === null" (click)="step.set(step() + 1)">{{ t('next') }}</button> }
          @else { <button type="button" class="btn btn-main" [disabled]="busy()" (click)="finish()">{{ t('wl_start') }}</button> }
        </div>
      </section>
    </main>
  `,
  styles: `
    :host { display: block; min-height: 100vh; }
    .wrap { max-width: 680px; margin: 0 auto; padding: 24px 20px 64px; display: grid; gap: 20px; }
    .top { display: flex; justify-content: space-between; align-items: center; }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 18px; }
    .steps { display: flex; gap: 8px; }
    .steps li { width: 34px; height: 34px; display: grid; place-items: center; border: 1px solid var(--line-2); border-radius: 50%; font-weight: 600; color: var(--ink-3); background: var(--sheet); }
    .steps .on { background: var(--ink); border-color: var(--ink); color: var(--sheet); } .steps .past { border-color: var(--ok); color: var(--ok); }
    .card { display: grid; gap: 18px; padding: 32px; }
    .lead { color: var(--ink-2); font-size: 18px; }
    .bands { display: flex; flex-wrap: wrap; gap: 6px; } .bands .cell { min-width: 52px; height: 44px; font-size: 16px; }
    .choices { display: grid; gap: 10px; }
    .choice { display: grid; gap: 4px; text-align: left; padding: 16px 18px; border: 1px solid var(--line-2); border-radius: var(--r-lg); background: var(--sheet); }
    .choice:hover { border-color: var(--ink-3); }
    .choice[aria-checked='true'] { border: 2px solid var(--blue); padding: 15px 17px; background: var(--blue-wash); }
    .choice span { color: var(--ink-2); font-size: 15px; }
    .facts { display: grid; gap: 10px; } .facts li { display: flex; gap: 10px; } .facts app-icon { color: var(--ok); margin-top: 2px; }
    .nav { margin-top: 6px; }
    @media (max-width: 560px) { .card { padding: 22px 18px; } }
  `
})
export class WelcomeComponent {
  private router = inject(Router);
  private consent = inject(ConsentService);
  readonly store = inject(Store);
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;
  readonly langs = LANGS;
  readonly bands = [5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];
  readonly step = signal(0);
  readonly ai = signal<boolean | null>(null);
  readonly busy = signal(false);
  readonly failed = signal(false);

  finish(): void {
    this.busy.set(true);
    this.failed.set(false);
    this.consent.save({ ai_consent: !!this.ai(), onboarded: true }).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: () => { this.busy.set(false); this.failed.set(true); }
    });
  }
}
