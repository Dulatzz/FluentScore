import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService, SKILLS, SKILL_ROUTE, Skill, TaskStatus } from './core/api';
import { ExamService } from './core/exam';
import { I18n } from './core/i18n';
import { Store, skillOf } from './core/store';
import { PrepStore } from './prep/prep.store';
import { BandRulerComponent } from './shared/band-ruler.component';
import { IconComponent } from './shared/icon.component';

type Objective = 'reading' | 'listening';

@Component({
  standalone: true,
  selector: 'app-dashboard',
  imports: [BandRulerComponent, IconComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent {
  private api = inject(ApiService);
  private router = inject(Router);
  readonly store = inject(Store);
  readonly exam = inject(ExamService);
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;
  readonly skills = SKILLS;
  readonly prep = inject(PrepStore);
  readonly shelves = ['rules', 'texts', 'stories'] as const;

  readonly tests = signal<Record<Objective, TaskStatus[]>>({ reading: [], listening: [] });
  readonly picked = signal<Record<Objective, number | null>>({ reading: null, listening: null });
  readonly topics = signal<TaskStatus[]>([]);
  readonly topicGroups = computed(() => ([1, 2] as const).map((no) => ({ no, list: this.topics().filter((x) => (x.metadata?.task ?? 2) === no) })));

  readonly firstName = computed(() => (this.store.profile()?.full_name || '').trim().split(/\s+/)[0] || '');
  /** First skill without a band, otherwise the one furthest below the target. */
  readonly next = computed(() => {
    const latest = this.store.latest();
    const fresh = SKILLS.find((s) => latest[s] === null);
    if (fresh) return { skill: fresh, gap: null };
    const skill = [...SKILLS].sort((a, b) => latest[a]! - latest[b]!)[0];
    return { skill, gap: Math.max(0, this.store.target() - latest[skill]!) };
  });
  readonly week = computed(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(today);
      day.setDate(today.getDate() - 6 + i);
      const done = this.store.progress().filter((p) => skillOf(p.exercise_type) && new Date(p.date_completed).toDateString() === day.toDateString()).length;
      return { label: this.i18n.date(day, { weekday: 'short' }), full: this.i18n.date(day), done, today: i === 6 };
    });
  });
  readonly weekTotal = computed(() => this.week().reduce((n, d) => n + d.done, 0));

  constructor() {
    this.store.refresh();
    this.prep.load();
    for (const skill of ['reading', 'listening'] as Objective[]) {
      this.api.statuses(skill).subscribe({
        next: (list) => {
          this.tests.update((t) => ({ ...t, [skill]: list }));
          this.picked.update((p) => ({ ...p, [skill]: (list.find((x) => !x.attempted) ?? list[0])?.id ?? null }));
        },
        error: () => {}
      });
    }
    this.api.statuses('writing').subscribe({ next: (list) => this.topics.set(list), error: () => {} });
  }

  pick(skill: Objective, id: number): void { this.picked.update((p) => ({ ...p, [skill]: id })); }
  doneCount(skill: Objective): number { return this.tests()[skill].filter((t) => t.attempted).length; }
  open(skill: Skill, params: Record<string, string | number> = {}): void {
    const id = skill === 'reading' || skill === 'listening' ? this.picked()[skill] : null;
    this.router.navigate([SKILL_ROUTE[skill]], { queryParams: { mode: 'practice', ...(id ? { task_id: id } : {}), ...params } });
  }
  openPrep(tab?: string): void { this.router.navigate(['/prep'], { queryParams: tab ? { tab } : {} }); }
  examBand(skill: Skill): string { return this.exam.state()?.bands[skill]?.toFixed(1) ?? '–'; }
}
