import { ChangeDetectionStrategy, Component, ElementRef, OnDestroy, AfterViewInit, inject, input, output, viewChild } from '@angular/core';
import { I18n } from '../core/i18n';

/** Voice trace on the dark recorder panel. Live: newest level at the right edge. Review: the whole take, click to seek. */
@Component({
  selector: 'app-waveform',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #c [class.seekable]="seekable()" [attr.aria-label]="t('voice_trace')" role="img" (click)="onClick($event)"></canvas>`,
  styles: `:host { display: block; } canvas { width: 100%; height: 100%; display: block; } .seekable { cursor: pointer; }`
})
export class WaveformComponent implements AfterViewInit, OnDestroy {
  readonly t = inject(I18n).t;
  readonly seekable = input(false);
  readonly seek = output<number>();
  private canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('c');
  private watcher?: ResizeObserver;
  private last: () => void = () => this.draw([], 0, true);

  ngAfterViewInit(): void {
    this.watcher = new ResizeObserver(() => this.last());
    this.watcher.observe(this.canvas().nativeElement);
  }
  ngOnDestroy(): void { this.watcher?.disconnect(); }

  draw(levels: number[], progress: number, live: boolean): void {
    this.last = () => this.draw(levels, progress, live);
    const el = this.canvas().nativeElement;
    const ratio = devicePixelRatio || 1;
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    if (el.width !== Math.round(w * ratio) || el.height !== Math.round(h * ratio)) {
      el.width = Math.round(w * ratio);
      el.height = Math.round(h * ratio);
    }
    const g = el.getContext('2d')!;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, w, h);
    const step = 5, bars = Math.floor(w / step), mid = h / 2;
    for (let i = 0; i < bars; i++) {
      let v = 0;
      if (live) v = levels[levels.length - bars + i] ?? 0;
      else if (levels.length) {
        const from = Math.floor((i / bars) * levels.length), to = Math.max(from + 1, Math.floor(((i + 1) / bars) * levels.length));
        for (let k = from; k < to; k++) v = Math.max(v, levels[k] ?? 0);
      }
      const half = Math.max(1, v * (mid - 4));
      const played = live ? v > 0 : i / bars <= progress;
      g.fillStyle = played ? '#f0b429' : '#5b7590';
      g.fillRect(i * step, mid - half, 3, half * 2);
    }
  }
  onClick(e: MouseEvent): void {
    if (!this.seekable()) return;
    const box = this.canvas().nativeElement.getBoundingClientRect();
    this.seek.emit(Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)));
  }
}
