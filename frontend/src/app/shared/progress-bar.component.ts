import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-progress-bar',
  imports: [CommonModule],
  template: `
    <div class="progress-track">
      <div class="progress-fill" [style.width.%]="percent"></div>
    </div>
    <small class="progress-caption">{{ current }} / {{ total }}</small>
  `
})
export class ProgressBarComponent {
  @Input() current = 0;
  @Input() total = 40;

  get percent(): number {
    if (!this.total) return 0;
    return Math.max(0, Math.min(100, (this.current / this.total) * 100));
  }
}
