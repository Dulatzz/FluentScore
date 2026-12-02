import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { I18n } from '../core/i18n';
import { IconComponent } from '../shared/icon.component';
import { ExercisesComponent } from './exercises.component';
import { PrepStore } from './prep.store';
import { RULES } from './rules';

@Component({
  selector: 'app-rule',
  standalone: true,
  imports: [RouterLink, IconComponent, ExercisesComponent],
  template: `
    @if (rule(); as r) {
      <div class="page">
        <a class="back" routerLink="/prep" [queryParams]="{ tab: 'rules' }"><app-icon name="left" [size]="18" />{{ t('to_study') }}</a>
        <div class="cols">
          <article class="stack main">
            <header><h1>{{ i18n.pick(r.title) }}</h1><p>{{ i18n.pick(r.lead) }}</p></header>
            <ul class="points">@for (p of r.points; track $index) { <li>{{ i18n.pick(p) }}</li> }</ul>

            @for (p of r.pairs; track $index) {
              <section class="sheet pair" [class.strong]="strong()">
                <div class="row"><h2 class="grow">{{ t(strong() ? 'strong' : 'weak') }}</h2>
                  <button class="btn btn-sm" [attr.aria-pressed]="strong()" (click)="strong.set(!strong())">{{ t(strong() ? 'show_weak' : 'show_strong') }}</button></div>
                <p class="quote">{{ strong() ? p.strong : p.weak }}</p>
                @if (strong()) { <p class="why appear">{{ i18n.pick(p.why) }}</p> }
              </section>
            }

            <section class="sheet">
              <h2 class="ex-title">{{ t('practice') }}</h2>
              <app-exercises [exercises]="r.exercises" (finished)="store.finish('rules', r.id)" />
            </section>
            @if (store.isDone('rules', r.id)) {
              @if (next(); as n) { <a class="btn btn-main next" [routerLink]="['/prep/rules', n.id]">{{ t('next_rule') }}: {{ i18n.pick(n.title) }}<app-icon name="arrow" [size]="18" /></a> }
            }
          </article>

          <nav class="toc" [attr.aria-label]="t('rules')">
            @for (x of siblings(); track x.id) {
              <a [routerLink]="['/prep/rules', x.id]" [class.on]="x.id === r.id" [attr.aria-current]="x.id === r.id ? 'page' : null">{{ i18n.pick(x.title) }}@if (store.isDone('rules', x.id)) { <app-icon name="check" [size]="16" /> }</a>
            }
          </nav>
        </div>
      </div>
    }
  `,
  styleUrl: './reader.css'
})
export class RuleComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly store = inject(PrepStore);
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;
  readonly strong = signal(false);
  private params = toSignal(this.route.paramMap, { initialValue: this.route.snapshot.paramMap });
  readonly rule = computed(() => RULES.find((r) => r.id === this.params().get('id')) ?? null);
  readonly siblings = computed(() => RULES.filter((r) => r.skill === this.rule()?.skill));
  readonly next = computed(() => RULES[RULES.findIndex((r) => r.id === this.rule()?.id) + 1] ?? null);

  constructor() {
    this.store.load();
    effect(() => {
      const r = this.rule();
      untracked(() => {
        if (!r) { this.router.navigate(['/prep']); return; }
        this.strong.set(false);
        this.store.visit('rules', r.id);
      });
    });
  }
}
