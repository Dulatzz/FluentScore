import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-layout',
  imports: [CommonModule],
  template: `
    <div class="module-shell">
      <header class="speaking-header">
        <h1>{{ title }}</h1>
        <div class="speaking-header-actions">
          <ng-content select="[header-actions]"></ng-content>
          <button class="profile-btn" (click)="back.emit()">Back to Dashboard</button>
        </div>
      </header>
      <ng-content></ng-content>
    </div>
  `
})
export class LayoutComponent {
  @Input() title = '';
  @Output() back = new EventEmitter<void>();
}
