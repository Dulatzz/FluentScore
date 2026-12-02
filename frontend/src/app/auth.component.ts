import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService, SOURCE_URL } from './core/api';
import { AuthService } from './core/auth';
import { I18n, LANGS } from './core/i18n';
import { IconComponent } from './shared/icon.component';
import { TOPICS } from './shared/speaking-topics';

type Problem = 'invalid_credentials' | 'server_down' | 'email_taken' | 'bad_email' | 'bad_password' | 'terms_required';
const REGISTER_PROBLEMS: Record<string, Problem> = { email_taken: 'email_taken', bad_email: 'bad_email', bad_password: 'bad_password', terms_required: 'terms_required' };

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [FormsModule, RouterLink, IconComponent],
  templateUrl: './auth.component.html',
  styleUrl: './auth.component.css'
})
export class AuthComponent {
  private auth = inject(AuthService);
  private api = inject(ApiService);
  private router = inject(Router);
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;
  readonly langs = LANGS;
  readonly source = SOURCE_URL;
  readonly mode = signal<'in' | 'up'>('in');
  username = '';
  password = '';
  fullName = '';
  terms = false;
  readonly visible = signal(false);
  readonly loading = signal(false);
  readonly error = signal<Problem | null>(null);

  private index = signal(Math.floor(Math.random() * TOPICS.length));
  readonly card = computed(() => TOPICS[this.index()].cue);
  readonly turning = signal(false);

  constructor() {
    if (this.auth.token) this.router.navigate(['/dashboard']);
  }
  switchTo(mode: 'in' | 'up'): void {
    this.mode.set(mode);
    this.error.set(null);
  }
  turn(): void {
    if (this.turning()) return;
    this.turning.set(true);
    setTimeout(() => this.index.update((i) => (i + 1) % TOPICS.length), 140);
    setTimeout(() => this.turning.set(false), 280);
  }
  ready(): boolean {
    if (!this.username.trim() || !this.password || this.loading()) return false;
    return this.mode() === 'in' || (this.password.length >= 8 && this.terms);
  }
  submit(): void {
    if (!this.ready()) return;
    this.loading.set(true);
    this.error.set(null);
    if (this.mode() === 'in') { this.signIn('/dashboard'); return; }
    this.api.register({ email: this.username.trim(), password: this.password, full_name: this.fullName.trim(), accept_terms: this.terms }).subscribe({
      next: () => this.signIn('/welcome'),
      error: (e: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(REGISTER_PROBLEMS[e.error?.detail] ?? 'server_down');
      }
    });
  }
  private signIn(then: string): void {
    this.auth.login(this.username.trim(), this.password).subscribe({
      next: () => this.router.navigate([then]),
      error: (e: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(e.status === 401 ? 'invalid_credentials' : 'server_down');
      }
    });
  }
}
