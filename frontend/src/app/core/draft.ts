import { Injectable, inject } from '@angular/core';
import { AuthService } from './auth';

/** Unsent work kept in the browser, per account. */
@Injectable({ providedIn: 'root' })
export class DraftService {
  private auth = inject(AuthService);
  private key(name: string) { return `fs.draft.${this.auth.email}.${name}`; }
  load<T>(name: string): T | null {
    try { return JSON.parse(localStorage.getItem(this.key(name)) || 'null'); } catch { return null; }
  }
  save(name: string, value: unknown): void {
    try { localStorage.setItem(this.key(name), JSON.stringify(value)); } catch { /* storage full or blocked */ }
  }
  clear(name: string): void { localStorage.removeItem(this.key(name)); }
  /** Exam drafts are separate from practice drafts and are dropped when a new exam starts. */
  clearExam(): void {
    for (const k of Object.keys(localStorage)) if (k.startsWith(this.key('exam.'))) localStorage.removeItem(k);
  }
}
