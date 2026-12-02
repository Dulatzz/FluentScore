import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { I18n } from '../core/i18n';
import { Store } from '../core/store';

/** Result header: the band counts up and settles on the 0–9 scale next to the target. */
@Component({
  selector: 'app-band-result',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="res">
      <div class="band-xl" [attr.aria-label]="t('band') + ' ' + band()">{{ shown().toFixed(1) }}</div>
      <div class="side">
        <div class="bar" aria-hidden="true">
          <i [style.width.%]="shown() / 9 * 100"></i>
          <b [style.left.%]="store.target() / 9 * 100"></b>
        </div>
        <p>{{ verdict() }}</p>
        <ng-content />
      </div>
    </div>
  `,
  styles: `
    .res { display: flex; gap: 28px; align-items: center; }
    .side { flex: 1; min-width: 0; display: grid; gap: 8px; }
    .bar { position: relative; height: 10px; border-radius: 5px; background: var(--line); }
    .bar i { position: absolute; inset: 0 auto 0 0; border-radius: 5px; background: var(--blue); }
    .bar b { position: absolute; top: -5px; bottom: -5px; width: 3px; margin-left: -1px; background: var(--gold); border-radius: 2px; box-shadow: 0 0 0 2px var(--sheet); }
    @media (max-width: 560px) { .res { gap: 18px; } .band-xl { font-size: 48px; } }
  `
})
export class BandResultComponent {
  readonly t = inject(I18n).t;
  readonly store = inject(Store);
  readonly band = input.required<number>();
  readonly shown = signal(0);
  readonly verdict = computed(() => {
    const gap = this.store.target() - this.band();
    return gap > 0 ? this.t('gap_to_target', { gap: gap.toFixed(1), target: this.store.target().toFixed(1) })
      : this.t('target_reached', { target: this.store.target().toFixed(1) });
  });

  ngOnInit(): void {
    const end = this.band();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.shown.set(end); return; }
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 700);
      this.shown.set(end * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
      else this.shown.set(end);
    };
    requestAnimationFrame(tick);
  }
}
