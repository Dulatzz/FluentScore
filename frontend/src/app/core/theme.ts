import { Injectable, signal } from '@angular/core';

export type Theme = 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly theme = signal<Theme>(document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light');
  toggle(): void { this.set(this.theme() === 'dark' ? 'light' : 'dark'); }
  set(t: Theme): void {
    this.theme.set(t);
    document.documentElement.dataset['theme'] = t;
    localStorage.setItem('theme', t);
  }
}
