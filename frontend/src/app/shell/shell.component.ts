import { Component, ElementRef, HostListener, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Subject, catchError, debounceTime, filter, of, switchMap } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ApiService, Message, Notice, SKILLS, SKILL_ROUTE, SearchResult, Skill } from '../core/api';
import { AuthService } from '../core/auth';
import { ConsentService } from '../core/consent';
import { ExamService } from '../core/exam';
import { I18n, LANGS, Lang } from '../core/i18n';
import { Store, skillOf } from '../core/store';
import { ThemeService } from '../core/theme';
import { IconComponent, IconName } from '../shared/icon.component';

const SKILL_ICON: Record<Skill, IconName> = { speaking: 'mic', listening: 'headphones', reading: 'book', writing: 'pen' };

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [FormsModule, RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.css'
})
export class ShellComponent {
  private api = inject(ApiService);
  private router = inject(Router);
  readonly auth = inject(AuthService);
  private consent = inject(ConsentService);
  readonly admin = this.auth.role === 'admin';
  readonly store = inject(Store);
  readonly exam = inject(ExamService);
  readonly theme = inject(ThemeService);
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;
  readonly langs = LANGS;
  readonly skills = SKILLS;
  readonly links = SKILLS.map((skill) => ({ skill, route: SKILL_ROUTE[skill], icon: SKILL_ICON[skill] }));

  readonly url = signal(this.router.url);
  readonly examMode = computed(() => this.url().includes('mode=exam') && !!this.exam.current());
  readonly ask = signal<{ text: string; ok: string; run: () => void } | null>(null);

  readonly notices = signal<Notice[]>([]);
  readonly unread = computed(() => this.notices().filter((n) => !n.is_read).length);
  readonly bellOpen = signal(false);
  readonly messages = signal<Message[]>([]);
  readonly sendState = signal<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  to = '';
  text = '';
  query = '';
  readonly found = signal<SearchResult | null>(null);
  private queries = new Subject<string>();
  private searchDialog = viewChild<ElementRef<HTMLDialogElement>>('searchDialog');
  private askDialog = viewChild<ElementRef<HTMLDialogElement>>('askDialog');
  private chatDialog = viewChild<ElementRef<HTMLDialogElement>>('chatDialog');

  constructor() {
    this.store.load();
    this.loadNotices();
    // First visit, or a new version of the privacy notice: the introduction with the AI choice comes first.
    this.consent.load().subscribe({ next: (s) => { if (!s.onboarded || !s.terms_accepted) this.router.navigate(['/welcome']); }, error: () => {} });
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      this.url.set(this.router.url);
      this.bellOpen.set(false);
    });
    this.queries.pipe(
      debounceTime(220),
      switchMap((q) => q.trim() ? this.api.search(q.trim()).pipe(catchError(() => of(null))) : of(null)),
      takeUntilDestroyed()
    ).subscribe((r) => this.found.set(r));
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK' && !this.examMode()) { e.preventDefault(); this.openSearch(); }
    if (e.key === 'Escape') this.bellOpen.set(false);
  }
  @HostListener('document:click', ['$event'])
  onClick(e: MouseEvent): void {
    if (this.bellOpen() && !(e.target as HTMLElement).closest('.bell')) this.bellOpen.set(false);
  }

  setLang(lang: Lang): void { this.i18n.set(lang); }
  openSearch(): void {
    this.query = '';
    this.found.set(null);
    this.searchDialog()?.nativeElement.showModal();
  }
  onQuery(): void { this.queries.next(this.query); }
  get nothingFound(): boolean {
    const f = this.found();
    return !!f && !f.users.length && !f.messages.length && !f.progress.length;
  }
  skillName(type: string): string {
    const s = skillOf(type);
    return s ? this.t(s) : type;
  }
  write(email: string): void {
    this.searchDialog()?.nativeElement.close();
    this.to = email;
    this.openChat();
  }
  openChat(): void {
    this.sendState.set('idle');
    this.api.messages().subscribe({ next: (m) => this.messages.set(m), error: () => {} });
    this.chatDialog()?.nativeElement.showModal();
  }
  closeOnBackdrop(e: MouseEvent): void {
    if (e.target === e.currentTarget) (e.currentTarget as HTMLDialogElement).close();
  }
  send(): void {
    if ((this.admin && !this.to.trim()) || !this.text.trim()) return;
    this.sendState.set('sending');
    this.api.sendMessage(this.admin ? this.to.trim() : '', this.text.trim()).subscribe({
      next: () => {
        this.text = '';
        this.sendState.set('sent');
        this.api.messages().subscribe({ next: (m) => this.messages.set(m), error: () => {} });
      },
      error: () => this.sendState.set('failed')
    });
  }
  loadNotices(): void { this.api.notices().subscribe({ next: (n) => this.notices.set(n), error: () => {} }); }
  markRead(n: Notice): void {
    if (n.is_read) return;
    this.api.readNotice(n.notification_id).subscribe({ next: () => this.loadNotices(), error: () => {} });
  }
  private confirm(text: string, ok: string, run: () => void): void {
    this.ask.set({ text, ok, run });
    this.askDialog()?.nativeElement.showModal();
  }
  agree(): void {
    this.askDialog()?.nativeElement.close();
    this.ask()?.run();
  }
  bandOf(skill: Skill): string { return this.exam.state()?.bands[skill]?.toFixed(1) ?? '–'; }
  goSection(skill: Skill): void {
    if (skill === this.exam.current() || this.exam.isDone(skill)) return;
    if (this.exam.unsaved()) this.confirm(this.t('leave_recording_q'), this.t('leave_section'), () => this.exam.goto(skill));
    else this.exam.goto(skill);
  }
  finishExam(): void {
    const open = SKILLS.filter((s) => !this.exam.isDone(s)).map((s) => this.t(s));
    if (open.length) this.confirm(this.t('finish_exam_q', { list: open.join(', ') }), this.t('exam_finish'), () => this.exam.finish());
    else this.exam.finish();
  }
  quitExam(): void { this.confirm(this.t('quit_exam_q'), this.t('quit_exam'), () => this.exam.quit()); }
  logout(): void {
    this.auth.clear();
    this.exam.reset();
    this.store.reset();
    this.consent.reset();
    this.router.navigate(['/']);
  }
}
