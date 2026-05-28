import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-result-card',
  imports: [CommonModule],
  template: `
    <div class="result-card">
      <h3>{{ title }}</h3>
      <div class="result-score">Band Score: {{ score }}</div>
      <p *ngIf="subtitle">{{ subtitle }}</p>
      <div *ngIf="details?.length">
        <p *ngFor="let d of details"><strong>{{ d.label }}:</strong> {{ d.value }}</p>
      </div>
    </div>
  `
})
export class ResultCardComponent {
  @Input() title = 'Result';
  @Input() score = 0;
  @Input() subtitle = '';
  @Input() details: Array<{ label: string; value: string }> = [];
}
