import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService, MySettings } from './api';

/** The user's own choices: AI assessment on or off, introduction seen. Loaded once per session. */
@Injectable({ providedIn: 'root' })
export class ConsentService {
  private api = inject(ApiService);
  readonly settings = signal<MySettings | null>(null);

  load(): Observable<MySettings> {
    return this.api.mySettings().pipe(tap((s) => this.settings.set(s)));
  }
  save(patch: { ai_consent?: boolean; onboarded?: boolean }): Observable<MySettings> {
    return this.api.saveSettings(patch).pipe(tap((s) => this.settings.set(s)));
  }
  /** True only when the user has said yes; unknown counts as no. */
  ai(): boolean { return !!this.settings()?.ai_consent; }
  reset(): void { this.settings.set(null); }
}
