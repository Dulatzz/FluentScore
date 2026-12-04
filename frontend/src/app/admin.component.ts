import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AdminUser, AiFeedbackItem, ApiService } from './core/api';
import { AuthService } from './core/auth';
import { DICT } from './core/dict';
import { I18n } from './core/i18n';
import { skillOf } from './core/store';
import { IconComponent } from './shared/icon.component';

type Tab = 'users' | 'ai_reports' | 'statistics' | 'translations';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [FormsModule, IconComponent],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css'
})
export class AdminComponent {
  private api = inject(ApiService);
  private router = inject(Router);
  readonly auth = inject(AuthService);
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;
  readonly tabs: Tab[] = ['users', 'ai_reports', 'statistics', 'translations'];
  readonly tab = signal<Tab>('users');
  readonly users = signal<AdminUser[]>([]);
  /** Reports that an AI band looked wrong; a person reads each one. */
  readonly reports = signal<AiFeedbackItem[]>([]);
  readonly openReports = computed(() => this.reports().filter((r) => r.status !== 'done').length);
  readonly failed = signal(false);
  readonly query = signal('');
  readonly role = signal('');
  readonly plan = signal('');
  readonly saved = signal<Record<number, 'ok' | 'bad'>>({});
  readonly confirmId = signal<number | null>(null);

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.users().filter((u) =>
      (!q || u.email.toLowerCase().includes(q) || (u.full_name ?? '').toLowerCase().includes(q))
      && (!this.role() || u.role === this.role()) && (!this.plan() || (u.subscription_status || 'free') === this.plan()));
  });
  readonly stats = computed(() => {
    const all = this.users(), month = Date.now() - 30 * 864e5;
    return [
      { key: 'total_users' as const, n: all.length },
      { key: 'premium_users' as const, n: all.filter((u) => u.subscription_status === 'premium').length },
      { key: 'trial_users' as const, n: all.filter((u) => u.subscription_status === 'trial').length },
      { key: 'admins' as const, n: all.filter((u) => u.role === 'admin').length },
      { key: 'new_users' as const, n: all.filter((u) => new Date(u.date_joined).getTime() > month).length }
    ];
  });
  readonly strings = computed(() => {
    const q = this.query().trim().toLowerCase();
    return Object.entries(DICT).map(([key, v]) => ({ key, v })).filter((r) => !q || (r.key + r.v.join(' ')).toLowerCase().includes(q));
  });

  constructor() { this.load(); }

  load(): void {
    this.failed.set(false);
    this.api.users().subscribe({
      next: (u) => this.users.set(u),
      error: (e: HttpErrorResponse) => { if (e.status === 403) this.router.navigate(['/dashboard']); else this.failed.set(true); }
    });
    this.api.adminAiFeedback().subscribe({ next: (r) => this.reports.set(r), error: () => this.failed.set(true) });
  }
  skillName(type: string | null): string {
    const s = type ? skillOf(type) : null;
    return s ? this.t(s) : type || '–';
  }
  resolve(r: AiFeedbackItem): void {
    this.api.aiFeedbackDone(r.id).subscribe({
      next: () => this.reports.update((l) => l.map((x) => x.id === r.id ? { ...x, status: 'done' } : x)),
      error: () => this.failed.set(true)
    });
  }
  update(u: AdminUser, patch: Partial<AdminUser>): void {
    const next = { ...u, ...patch };
    const note = (v: 'ok' | 'bad') => this.saved.update((s) => ({ ...s, [u.user_id]: v }));
    this.api.updateUser(next).subscribe({
      next: () => { this.users.update((l) => l.map((x) => x.user_id === u.user_id ? next : x)); note('ok'); },
      error: () => { this.users.update((l) => l.map((x) => x.user_id === u.user_id ? { ...u } : x)); note('bad'); }
    });
  }
  remove(u: AdminUser): void {
    if (this.confirmId() !== u.user_id) { this.confirmId.set(u.user_id); return; }
    this.confirmId.set(null);
    this.api.deleteUser(u.user_id).subscribe({
      next: () => this.users.update((l) => l.filter((x) => x.user_id !== u.user_id)),
      error: () => this.saved.update((s) => ({ ...s, [u.user_id]: 'bad' }))
    });
  }
}
