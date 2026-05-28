import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  selector: 'app-timer',
  imports: [CommonModule],
  template: `
    <div class="timer-chip">
      <span>{{ label }}</span>
    </div>
  `
})
export class TimerComponent implements OnChanges, OnDestroy {
  @Input() minutes = 40;
  @Output() expired = new EventEmitter<void>();
  @Output() valueChanged = new EventEmitter<number>();

  private secondsLeft = 0;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  label = '40:00';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['minutes']) {
      this.start(this.minutes);
    }
  }

  ngOnDestroy(): void {
    if (this.intervalId) clearInterval(this.intervalId);
  }

  start(minutes: number): void {
    if (this.intervalId) clearInterval(this.intervalId);
    this.secondsLeft = minutes * 60;
    this.updateLabel();
    this.intervalId = setInterval(() => {
      if (this.secondsLeft <= 0) {
        this.expired.emit();
        if (this.intervalId) clearInterval(this.intervalId);
        return;
      }
      this.secondsLeft -= 1;
      this.updateLabel();
      this.valueChanged.emit(this.secondsLeft);
    }, 1000);
  }

  private updateLabel(): void {
    const mins = Math.floor(this.secondsLeft / 60);
    const secs = this.secondsLeft % 60;
    this.label = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
}
