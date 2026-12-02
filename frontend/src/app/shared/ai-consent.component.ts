import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConsentService } from '../core/consent';
import { I18n } from '../core/i18n';
import { IconComponent } from './icon.component';

/** Asked at the moment of use: what goes to Google, and a clear way to say no. Saying no changes nothing else. */
@Component({
  selector: 'app-ai-consent',
  standalone: true,
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="ask" [class.dark]="dark()" role="region" [attr.aria-label]="t('ai_consent_h')">
      <h3>{{ t('ai_consent_h') }}</h3>
      <p>{{ t(what() === 'speech' ? 'ai_consent_speech' : 'ai_consent_text') }}</p>
      <ul>
        <li>{{ t('ai_consent_p1') }}</li>
        <li>{{ t('ai_consent_p2') }}</li>
        <li>{{ t('ai_consent_p3') }}</li>
      </ul>
      @if (failed()) { <p class="err" role="alert">{{ t('load_failed') }}</p> }
      <div class="row">
        <button type="button" class="btn" [class.btn-gold]="dark()" [class.btn-main]="!dark()" [disabled]="busy()" (click)="allow()">{{ t('ai_consent_yes') }}</button>
        <button type="button" class="btn" [class.ghost]="dark()" (click)="declined.emit()">{{ t('ai_consent_no') }}</button>
        <a class="more" routerLink="/privacy" target="_blank">{{ t('privacy') }}<app-icon name="arrow" [size]="16" /></a>
      </div>
    </section>
  `,
  styles: `
    .ask { display: grid; gap: 10px; padding: 18px 20px; border-radius: var(--r-lg); border: 1px solid var(--line-2); background: var(--sheet); }
    .ask.dark { background: var(--night-2); border-color: #39506a; color: var(--on-night); }
    h3 { font-size: 17px; }
    p, li { font-size: 15px; } .dark p, .dark li { color: var(--on-night-2); }
    ul { display: grid; gap: 4px; padding-left: 18px; list-style: disc; }
    .more { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; font-size: 15px; color: var(--blue); }
    .dark .more { color: var(--on-night); }
    .ghost { background: transparent; color: var(--on-night); border-color: #4a6482; }
    .err { color: var(--bad); }
  `
})
export class AiConsentComponent {
  readonly t = inject(I18n).t;
  private consent = inject(ConsentService);
  readonly what = input<'speech' | 'text'>('speech');
  readonly dark = input(false);
  readonly allowed = output<void>();
  readonly declined = output<void>();
  readonly busy = signal(false);
  readonly failed = signal(false);

  allow(): void {
    this.busy.set(true);
    this.failed.set(false);
    this.consent.save({ ai_consent: true }).subscribe({
      next: () => { this.busy.set(false); this.allowed.emit(); },
      error: () => { this.busy.set(false); this.failed.set(true); }
    });
  }
}
