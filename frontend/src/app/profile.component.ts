import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, SKILLS, SOURCE_URL, SPEAKING_CRITERIA, Skill, SpeakingReport } from './core/api';
import { AuthService } from './core/auth';
import { ConsentService } from './core/consent';
import { Key } from './core/dict';
import { ExamService } from './core/exam';
import { I18n, LANGS } from './core/i18n';
import { Store, skillOf } from './core/store';
import { Theme, ThemeService } from './core/theme';
import { IconComponent } from './shared/icon.component';
import { SpeakingReportComponent } from './shared/speaking-report.component';

/** Saved speaking analysis, or null for other entries and older formats. */
function reportOf(feedback: string | null): SpeakingReport | null {
  try {
    const r = JSON.parse(feedback ?? 'null');
    return r && typeof r.transcript === 'string' && Array.isArray(r.corrections) && SPEAKING_CRITERIA.every((c) => typeof r.criteria?.[c]?.band === 'number') ? r : null;
  } catch { return null; }
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent, SpeakingReportComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private exam = inject(ExamService);
  private api = inject(ApiService);
  readonly consent = inject(ConsentService);
  readonly source = SOURCE_URL;
  readonly store = inject(Store);
  readonly theme = inject(ThemeService);
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;
  readonly langs = LANGS;
  readonly langNames = { en: 'English', ru: 'Русский', kk: 'Қазақша' };
  readonly themes: Theme[] = ['light', 'dark'];
  readonly skills = SKILLS;
  readonly bands = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];
  readonly opened = signal<number | null>(null);
  readonly filter = signal<Skill | null>(null);
  readonly history = computed(() => this.store.progress()
    .map((p) => ({ ...p, skill: skillOf(p.exercise_type), report: reportOf(p.feedback) }))
    .filter((p) => !this.filter() || p.skill === this.filter())
    .sort((a, b) => new Date(b.date_completed).getTime() - new Date(a.date_completed).getTime()));

  readonly aiBusy = signal(false);
  readonly aiFailed = signal(false);
  readonly exporting = signal<'idle' | 'busy' | 'failed'>('idle');
  readonly deleting = signal(false);
  readonly erasing = signal(false);
  readonly deleteError = signal<Key | null>(null);
  pw = '';

  constructor() {
    if (!this.consent.settings()) this.consent.load().subscribe({ error: () => this.aiFailed.set(true) });
  }

  toggleAi(on: boolean): void {
    this.aiBusy.set(true);
    this.aiFailed.set(false);
    this.consent.save({ ai_consent: on }).subscribe({
      next: () => this.aiBusy.set(false),
      error: () => { this.aiBusy.set(false); this.aiFailed.set(true); }
    });
  }
  /** Everything the server keeps about this account, as one JSON file. */
  download(): void {
    this.exporting.set('busy');
    this.api.exportMe().subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const name = 'fluentscore-my-data-' + new Date().toISOString().slice(0, 10) + '.json';
        const a = Object.assign(document.createElement('a'), { href: url, download: name });
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.exporting.set('idle');
      },
      error: () => this.exporting.set('failed')
    });
  }
  cancelDelete(): void {
    this.deleting.set(false);
    this.deleteError.set(null);
    this.pw = '';
  }
  erase(): void {
    if (!this.pw || this.erasing()) return;
    this.erasing.set(true);
    this.deleteError.set(null);
    this.api.deleteMe(this.pw).subscribe({
      next: () => this.logout(),
      error: (e: HttpErrorResponse) => {
        this.erasing.set(false);
        this.deleteError.set(e.status === 403 ? 'wrong_password' : 'not_sent');
      }
    });
  }
  logout(): void {
    this.auth.clear();
    this.exam.reset();
    this.store.reset();
    this.consent.reset();
    this.router.navigate(['/']);
  }
}
