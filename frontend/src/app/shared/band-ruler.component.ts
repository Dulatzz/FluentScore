import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, model, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SKILL_ROUTE, SKILLS, Skill } from '../core/api';
import { I18n } from '../core/i18n';
import { Attempt } from '../core/store';

/** Four skills on one 0–9 band scale. Every attempt is a tick, the latest is the large dot, the target line can be dragged. */
@Component({
  selector: 'app-band-ruler',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="plot">
      @for (row of rows(); track row.skill) {
        <a class="name" [routerLink]="row.route">{{ t(row.skill) }}</a>
        <div class="track">
          @for (d of row.dots; track $index) {
            <span class="hit" [class.last]="d.last" [style.left.%]="d.score / 9 * 100" tabindex="0" role="img"
              [attr.aria-label]="t(row.skill) + ': ' + d.score + ', ' + d.date"
              (mouseenter)="tip.set(d)" (mouseleave)="tip.set(null)" (focus)="tip.set(d)" (blur)="tip.set(null)"><i></i></span>
          }
          @if (tip(); as d) {
            @if (d.skill === row.skill) {
              <span class="tip" [style.left.%]="d.score / 9 * 100"><b>{{ d.score.toFixed(1) }}</b> {{ d.date }}</span>
            }
          }
          @if (!row.dots.length) { <span class="none">{{ t('no_attempts') }}</span> }
        </div>
        <span class="val band">{{ row.latest === null ? '–' : row.latest.toFixed(1) }}</span>
      }
      <div class="scale" #scale>
        @for (n of ticks; track n) { <span [style.left.%]="n / 9 * 100">{{ n }}</span> }
      </div>
      <div class="overlay">
        <div class="target" role="slider" tabindex="0" [style.left.%]="target() / 9 * 100"
          [attr.aria-label]="t('target_band')" aria-valuemin="4" aria-valuemax="9" [attr.aria-valuenow]="target()"
          [class.drag]="dragging()" (pointerdown)="grab($event)" (pointermove)="move($event)" (pointerup)="drop($event)"
          (pointercancel)="drop($event)" (keydown)="key($event)">
          <span class="flag">{{ t('target') }} {{ target().toFixed(1) }}</span>
        </div>
      </div>
    </div>
  `,
  styles: `
    .plot { position: relative; display: grid; grid-template-columns: max-content 1fr 44px; align-items: center; padding-top: 34px; column-gap: 16px; }
    .name { color: var(--ink); text-decoration: none; font-weight: 500; padding: 4px 0; }
    .name:hover { color: var(--blue); text-decoration: underline; text-underline-offset: 3px; }
    .track { position: relative; height: 46px; border-bottom: 1px solid var(--line);
      background: repeating-linear-gradient(90deg, var(--line) 0 1px, transparent 1px calc(100% / 9)); border-right: 1px solid var(--line); }
    .hit { position: absolute; top: 50%; width: 24px; height: 24px; margin: -12px 0 0 -12px; display: grid; place-items: center; border-radius: 50%; }
    .hit i { width: 3px; height: 16px; border-radius: 2px; background: var(--blue); opacity: .45; }
    .hit.last { z-index: 1; }
    .hit.last i { width: 14px; height: 14px; border-radius: 50%; opacity: 1; box-shadow: 0 0 0 2px var(--sheet); }
    .hit:hover i { opacity: 1; }
    .none { position: absolute; inset: 8px auto 8px 8px; background: var(--sheet); display: flex; align-items: center; padding: 0 6px; font-size: 14px; color: var(--ink-3); }
    .tip { position: absolute; z-index: 4; bottom: calc(50% + 14px); transform: translateX(-50%); white-space: nowrap; pointer-events: none;
      background: var(--ink); color: var(--sheet); font-size: 13px; padding: 3px 8px; border-radius: 4px; }
    .val { text-align: right; font-size: 18px; }
    .scale { grid-column: 2; position: relative; height: 24px; font-size: 13px; color: var(--ink-3); font-variant-numeric: tabular-nums; }
    .scale span { position: absolute; top: 4px; transform: translateX(-50%); }
    .overlay { position: absolute; grid-area: 1 / 2 / 5 / 3; inset: 0; pointer-events: none; }
    .target { position: absolute; top: -8px; bottom: 0; width: 24px; margin-left: -12px; cursor: ew-resize; pointer-events: auto; touch-action: none; }
    .target::before { content: ''; position: absolute; inset: 0 11px; background: var(--gold); }
    .flag { position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); white-space: nowrap; background: var(--gold); color: var(--on-gold);
      font-size: 13px; font-weight: 600; padding: 2px 8px; border-radius: 4px; user-select: none; }
    .target:hover .flag, .target.drag .flag { box-shadow: 0 0 0 3px var(--gold-wash); }
    @media (max-width: 560px) { .plot { column-gap: 10px; grid-template-columns: max-content 1fr 34px; } .name { font-size: 15px; } }
  `
})
export class BandRulerComponent {
  readonly t = inject(I18n).t;
  private i18n = inject(I18n);
  readonly attempts = input.required<Record<Skill, Attempt[]>>();
  readonly target = model(7);
  readonly dragging = signal(false);
  readonly tip = signal<{ skill: Skill; score: number; date: string } | null>(null);
  readonly ticks = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  private scale = viewChild.required<ElementRef<HTMLElement>>('scale');

  readonly rows = computed(() => SKILLS.map((skill) => {
    const list = this.attempts()[skill];
    return {
      skill, route: SKILL_ROUTE[skill], latest: list.at(-1)?.score ?? null,
      dots: list.map((a, i) => ({ skill, score: a.score, last: i === list.length - 1, date: this.i18n.date(a.date) }))
    };
  }));

  grab(e: PointerEvent): void {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.dragging.set(true);
  }
  move(e: PointerEvent): void {
    if (!this.dragging()) return;
    const box = this.scale().nativeElement.getBoundingClientRect();
    this.put(((e.clientX - box.left) / box.width) * 9);
  }
  drop(e: PointerEvent): void {
    (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    this.dragging.set(false);
  }
  key(e: KeyboardEvent): void {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 0.5 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -0.5 : 0;
    if (!step) return;
    e.preventDefault();
    this.put(this.target() + step);
  }
  private put(v: number): void { this.target.set(Math.min(9, Math.max(4, Math.round(v * 2) / 2))); }
}
