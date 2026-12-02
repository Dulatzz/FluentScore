import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, OnDestroy, computed, inject, input, signal } from '@angular/core';
import { ChartData } from '../core/api';
import { I18n } from '../core/i18n';

const H = 280, LEFT = 44, RIGHT = 12, TOP = 10, BOTTOM = 30;
const LIGHT_TEXT = [true, false, true];

/** Data for Writing Task 1: line, grouped bars, shares or a table. Every chart can be switched to a table. */
@Component({
  selector: 'app-task-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let c = chart();
    <figure>
      <figcaption><b>{{ c.caption }}</b>@if (c.unit) { <span>{{ c.unit }}</span> }</figcaption>

      @if (c.type === 'table' || asTable()) {
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th></th>@for (x of c.x; track $index) { <th>{{ x }}</th> }</tr></thead>
          <tbody>@for (r of rows(); track r.name) { <tr><th scope="row">{{ r.name }}</th>@for (v of r.values; track $index) { <td class="num">{{ v }}</td> }</tr> }</tbody>
        </table></div>
      } @else {
        <ul class="legend">@for (s of series(); track s.name; let i = $index) { <li><i [class]="'s' + i" [class.line]="c.type === 'line'"></i>{{ s.name }}</li> }</ul>
        <div class="box" (mouseleave)="hover.set(null)">
          <svg [attr.viewBox]="'0 0 ' + w() + ' ' + (c.type === 'stack' ? stackHeight() : h)" role="img" [attr.aria-label]="c.caption + '. ' + t('chart_hint')">
            @if (c.type === 'stack') {
              @for (row of stack(); track row.x; let k = $index) {
                <text class="ax" x="0" [attr.y]="row.y + 16">{{ row.x }}</text>
                @for (seg of row.segs; track $index; let i = $index) {
                  <rect [class]="'s' + i" [attr.x]="seg.x" [attr.y]="row.y" [attr.width]="seg.w" height="24" rx="2" />
                  @if (seg.w > 34) { <text class="in" [class.dark]="!lightText[i]" [attr.x]="seg.x + seg.w / 2" [attr.y]="row.y + 16.500">{{ seg.v }}</text> }
                }
                <rect class="hit" x="0" [attr.y]="row.y - 9" [attr.width]="w()" height="42" tabindex="0" [attr.aria-label]="label(k)" (mouseenter)="hover.set(k)" (focus)="hover.set(k)" (blur)="hover.set(null)" />
              }
            } @else {
              @for (y of ticks(); track y) {
                <line class="grid" [attr.x1]="left" [attr.x2]="w() - right" [attr.y1]="yOf(y)" [attr.y2]="yOf(y)" />
                <text class="ax end" [attr.x]="left - 8" [attr.y]="yOf(y) + 4">{{ y }}</text>
              }
              @if (c.type === 'line') {
                @if (hover() !== null) { <line class="cross" [attr.x1]="xOf(hover()!)" [attr.x2]="xOf(hover()!)" [attr.y1]="top" [attr.y2]="h - bottom" /> }
                @for (s of series(); track s.name; let i = $index) {
                  <path class="ln" [class]="'ln l' + i" [attr.d]="path(s.values)" />
                  @for (v of s.values; track $index) { <circle class="pt" [class]="'pt s' + i" [attr.cx]="xOf($index)" [attr.cy]="yOf(v)" [attr.r]="hover() === $index ? 5 : 4" /> }
                }
              } @else {
                @for (b of bars(); track $index) { <path [class]="'s' + b.s" [attr.d]="b.d" [style.opacity]="hover() === null || hover() === b.k ? 1 : .55" /> }
              }
              @for (x of c.x; track $index) {
                <text class="ax mid" [attr.x]="xOf($index)" [attr.y]="h - 8">{{ x }}</text>
                <rect class="hit" [attr.x]="xOf($index) - slot() / 2" y="0" [attr.width]="slot()" [attr.height]="h" tabindex="0" [attr.aria-label]="label($index)"
                  (mouseenter)="hover.set($index)" (focus)="hover.set($index)" (blur)="hover.set(null)" />
              }
            }
          </svg>
        </div>
        <p class="read num" aria-live="polite">
          @if (hover() !== null) { <b>{{ c.x[hover()!] }}</b>@for (s of series(); track s.name; let i = $index) { <span><i [class]="'s' + i"></i>{{ s.values[hover()!] }}</span> } }
          @else { <span class="muted">{{ t('chart_hint') }}</span> }
        </p>
      }
      <div class="under">
        @if (c.type !== 'table') { <button type="button" class="textlink" (click)="asTable.set(!asTable())">{{ t(asTable() ? 'show_chart' : 'show_table') }}</button> }
        <span class="muted">{{ t('invented_data') }}</span>
      </div>
    </figure>
  `,
  styles: `
    :host { --c0: #14639a; --c1: #c27f00; --c2: #8a4f9e; display: block; font-family: var(--sans); }
    :host-context([data-theme='dark']) { --c0: #5a9fd0; --c1: #c98f1c; --c2: #b07cc6; }
    figure { display: grid; gap: 10px; }
    figcaption { display: flex; flex-wrap: wrap; gap: 2px 10px; font-size: 15px; line-height: 1.35; }
    figcaption span { color: var(--ink-3); }
    .legend { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 14px; color: var(--ink-2); }
    .legend li { display: flex; align-items: center; gap: 6px; }
    .legend i, .read i { width: 11px; height: 11px; border-radius: 2px; }
    .legend i.line { height: 3px; width: 16px; }
    svg { width: 100%; height: auto; overflow: visible; }
    .grid { stroke: var(--line); stroke-width: 1; }
    .cross { stroke: var(--ink-3); stroke-width: 1; }
    .ax { font-size: 12.5px; fill: var(--ink-3); font-variant-numeric: tabular-nums; }
    .ax.end { text-anchor: end; } .ax.mid { text-anchor: middle; }
    .ln { fill: none; stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
    .l0 { stroke: var(--c0); } .l1 { stroke: var(--c1); } .l2 { stroke: var(--c2); }
    .s0 { fill: var(--c0); background: var(--c0); } .s1 { fill: var(--c1); background: var(--c1); } .s2 { fill: var(--c2); background: var(--c2); }
    .pt { stroke: var(--sheet); stroke-width: 2; }
    .in { font-size: 12.5px; font-weight: 600; fill: #fff; text-anchor: middle; }
    .in.dark { fill: #17263a; }
    :host-context([data-theme='dark']) .in { fill: #0b131b; }
    .hit { fill: transparent; outline: 0; }
    .hit:focus-visible { stroke: var(--blue); stroke-width: 2; }
    .read { display: flex; flex-wrap: wrap; gap: 4px 14px; min-height: 22px; font-size: 14px; }
    .read span { display: inline-flex; align-items: center; gap: 6px; }
    .under { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 16px; font-size: 14px; }
    .tbl { font-size: 14px; } .tbl th[scope='row'] { color: var(--ink); } .tbl thead th { white-space: normal; vertical-align: bottom; }
  `
})
export class TaskChartComponent implements AfterViewInit, OnDestroy {
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private watcher?: ResizeObserver;
  /** Drawn at the real width, so that labels keep their size on a phone. */
  readonly w = signal(480);
  readonly t = inject(I18n).t;
  readonly chart = input.required<ChartData>();
  readonly hover = signal<number | null>(null);
  readonly asTable = signal(false);
  readonly h = H; readonly left = LEFT; readonly right = RIGHT; readonly top = TOP; readonly bottom = BOTTOM;
  readonly lightText = LIGHT_TEXT;

  readonly series = computed(() => this.chart().series ?? []);
  readonly rows = computed<{ name: string; values: (string | number)[] }[]>(() => this.chart().rows ?? this.series());
  private step = computed(() => {
    const raw = Math.max(1, ...this.series().flatMap((s) => s.values)) / 5, pow = Math.pow(10, Math.floor(Math.log10(raw)));
    return ([1, 2, 5, 10].find((k) => k * pow >= raw) ?? 10) * pow;
  });
  private max = computed(() => Math.ceil(Math.max(1, ...this.series().flatMap((s) => s.values)) / this.step()) * this.step());
  readonly ticks = computed(() => Array.from({ length: Math.round(this.max() / this.step()) + 1 }, (_, i) => i * this.step()));
  readonly slot = computed(() => (this.w() - LEFT - RIGHT) / this.chart().x.length);
  readonly bars = computed(() => {
    const n = this.series().length, width = Math.min(24, (this.slot() * 0.72) / n - 2);
    return this.chart().x.flatMap((_, k) => this.series().map((s, i) => {
      const x = this.xOf(k) - (n * (width + 2) - 2) / 2 + i * (width + 2), y = this.yOf(s.values[k]), base = H - BOTTOM, r = Math.min(4, base - y);
      return { s: i, k, d: `M${x} ${base}V${y + r}Q${x} ${y} ${x + r} ${y}H${x + width - r}Q${x + width} ${y} ${x + width} ${y + r}V${base}Z` };
    }));
  });
  readonly stack = computed(() => {
    const from = 84, room = this.w() - from;
    return this.chart().x.map((x, k) => {
      let at = from;
      const segs = this.series().map((s) => { const full = (s.values[k] / 100) * room, seg = { x: at, w: Math.max(1, full - 2), v: s.values[k] }; at += full; return seg; });
      return { x, y: 9 + k * 42, segs };
    });
  });
  readonly stackHeight = computed(() => this.chart().x.length * 42);

  ngAfterViewInit(): void {
    this.watcher = new ResizeObserver(() => this.w.set(Math.round(Math.min(640, Math.max(240, this.host.nativeElement.clientWidth || 480)))));
    this.watcher.observe(this.host.nativeElement);
  }
  ngOnDestroy(): void { this.watcher?.disconnect(); }

  xOf(i: number): number { return LEFT + this.slot() * (i + 0.5); }
  yOf(v: number): number { return H - BOTTOM - (v / this.max()) * (H - BOTTOM - TOP); }
  path(values: number[]): string { return values.map((v, i) => `${i ? 'L' : 'M'}${this.xOf(i)} ${this.yOf(v)}`).join(''); }
  label(k: number): string { return `${this.chart().x[k]}: ${this.series().map((s) => `${s.name} ${s.values[k]}`).join(', ')}`; }
}
