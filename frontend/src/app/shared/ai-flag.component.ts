import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api';
import { I18n } from '../core/i18n';
import { IconComponent } from './icon.component';

/** Under every AI band: how the band is made, and a way to tell a person that it looks wrong. */
@Component({
  selector: 'app-ai-flag',
  standalone: true,
  imports: [FormsModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flag">
      <details>
        <summary>{{ t('ai_how_h') }}</summary>
        <p>{{ t(kind() === 'speech' ? 'ai_how_speech' : 'ai_how_text') }}</p>
        <p>{{ t('ai_how_limits') }}</p>
      </details>
      @switch (state()) {
        @case ('closed') { <button type="button" class="btn btn-sm" (click)="state.set('open')"><app-icon name="info" [size]="18" />{{ t('ai_wrong') }}</button> }
        @case ('sent') { <p class="small ok" role="status"><app-icon name="check" [size]="18" />{{ t('ai_wrong_sent') }}</p> }
        @default {
          <form class="stack" (ngSubmit)="send()">
            <label class="field"><span>{{ t('ai_wrong_q') }}</span>
              <textarea class="input" name="reason" rows="3" maxlength="2000" [(ngModel)]="reason" [placeholder]="t('ai_wrong_hint')"></textarea></label>
            @if (state() === 'failed') { <p class="small err" role="alert">{{ t('not_sent') }}</p> }
            <div class="row">
              <button class="btn btn-main btn-sm" [disabled]="reason.trim().length < 3 || state() === 'sending'">{{ t('send') }}</button>
              <button type="button" class="btn btn-plain btn-sm" (click)="state.set('closed')">{{ t('cancel') }}</button>
            </div>
          </form>
        }
      }
    </div>
  `,
  styles: `
    .flag { display: grid; gap: 12px; padding-top: 16px; border-top: 1px solid var(--line); }
    details p { margin-top: 8px; max-width: 70ch; color: var(--ink-2); font-size: 15px; }
    summary { cursor: pointer; font-weight: 500; }
    .flag > .btn { justify-self: start; }
    .ok { display: flex; gap: 8px; align-items: center; color: var(--ok); }
    .err { color: var(--bad); }
  `
})
export class AiFlagComponent {
  private api = inject(ApiService);
  readonly t = inject(I18n).t;
  readonly progressId = input<number | null | undefined>(null);
  readonly kind = input<'speech' | 'text'>('speech');
  readonly state = signal<'closed' | 'open' | 'sending' | 'sent' | 'failed'>('closed');
  reason = '';

  send(): void {
    if (this.reason.trim().length < 3) return;
    this.state.set('sending');
    this.api.aiFeedback(this.progressId() ?? null, this.reason.trim()).subscribe({
      next: () => { this.reason = ''; this.state.set('sent'); },
      error: () => this.state.set('failed')
    });
  }
}
