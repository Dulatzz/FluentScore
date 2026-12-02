import { Component, NgZone, OnDestroy, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { I18n } from '../core/i18n';
import { IconComponent } from '../shared/icon.component';
import { GlossedComponent } from './glossed.component';
import { PrepStore } from './prep.store';
import { STORIES } from './stories';

/** A story that can be listened to sentence by sentence and then retold in Speaking. */
@Component({
  selector: 'app-story',
  standalone: true,
  imports: [RouterLink, IconComponent, GlossedComponent],
  template: `
    @if (story(); as x) {
      <div class="page">
        <a class="back" routerLink="/prep" [queryParams]="{ tab: 'stories' }"><app-icon name="left" [size]="18" />{{ t('to_study') }}</a>
        @if (canTalk) {
          <div class="bar">
            <button class="btn" (click)="playing() ? stop() : play(at() ?? 0)"><app-icon [name]="playing() ? 'stop' : 'volume'" [size]="18" />{{ t(playing() ? 'stop_voice' : 'listen') }}</button>
            <button class="btn" [attr.aria-pressed]="slow()" [class.btn-main]="slow()" (click)="toggleSlow()">{{ t('slower') }}</button>
          </div>
        }
        <div class="read side">
          <article class="paper">
            <h1>{{ x.title }}</h1>
            <p class="about"><b>{{ x.level }}</b>{{ i18n.pick(x.about) }}</p>
            @for (p of paragraphs(); track $index) {
              <p class="par">@for (s of p; track s.n) {<span class="sentence" [class.on]="playing() && at() === s.n"><app-glossed [text]="s.text" [glossary]="x.glossary" /></span>{{ ' ' }}}</p>
            }
            <p class="hint">{{ t('tap_words') }}</p>
          </article>
          <section class="sheet talk">
            <h2>{{ t('discuss') }}</h2>
            <ul>@for (q of x.talk; track q) { <li>{{ q }}</li> }</ul>
            <div class="row">
              <a class="btn btn-gold" routerLink="/evaluator" [queryParams]="{ part: 2, story: x.id }" (click)="store.finish('stories', x.id)"><app-icon name="mic" [size]="18" />{{ t('retell') }}</a>
              @if (!store.isDone('stories', x.id)) { <button class="btn" (click)="store.finish('stories', x.id)"><app-icon name="check" [size]="18" />{{ t('mark_read') }}</button> }
              @if (next(); as n) { <a class="btn" [routerLink]="['/prep/stories', n.id]">{{ t('next_story') }}<app-icon name="arrow" [size]="18" /></a> }
            </div>
          </section>
        </div>
      </div>
    }
  `,
  styleUrl: './reader.css'
})
export class StoryComponent implements OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private zone = inject(NgZone);
  readonly store = inject(PrepStore);
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;
  private params = toSignal(this.route.paramMap, { initialValue: this.route.snapshot.paramMap });
  readonly story = computed(() => STORIES.find((x) => x.id === this.params().get('id')) ?? null);
  readonly next = computed(() => STORIES[STORIES.findIndex((x) => x.id === this.story()?.id) + 1] ?? null);
  readonly paragraphs = computed(() => {
    let n = 0;
    return (this.story()?.paragraphs ?? []).map((p) => p.split(/(?<=[.!?]”?)\s+(?=[“A-Z])/).map((text) => ({ n: n++, text })));
  });
  private sentences = computed(() => this.paragraphs().flat());
  readonly canTalk = 'speechSynthesis' in window;
  readonly playing = signal(false);
  readonly at = signal<number | null>(null);
  readonly slow = signal(false);
  /** Grows with every start and stop, so callbacks of an older utterance are ignored. */
  private run = 0;

  constructor() {
    this.store.load();
    effect(() => {
      const x = this.story();
      untracked(() => {
        this.stop();
        this.at.set(null);
        if (!x) { this.router.navigate(['/prep'], { queryParams: { tab: 'stories' } }); return; }
        this.store.visit('stories', x.id);
      });
    });
  }
  ngOnDestroy(): void { this.stop(); }

  /** Reads from sentence `n` to the end; stopping keeps the place. */
  play(n: number): void {
    this.stop();
    const s = this.sentences()[n];
    if (!s) return;
    const run = ++this.run;
    this.playing.set(true);
    this.at.set(n);
    const u = new SpeechSynthesisUtterance(s.text);
    u.lang = 'en-GB';
    u.rate = this.slow() ? 0.7 : 0.95;
    const voices = speechSynthesis.getVoices();
    const voice = voices.find((v) => v.lang === 'en-GB') ?? voices.find((v) => v.lang.startsWith('en'));
    if (voice) u.voice = voice;
    u.onend = () => this.zone.run(() => {
      if (run !== this.run) return;
      if (n + 1 < this.sentences().length) this.play(n + 1);
      else { this.stop(); this.at.set(null); }
    });
    u.onerror = () => this.zone.run(() => { if (run === this.run) this.stop(); });
    speechSynthesis.speak(u);
  }
  stop(): void {
    this.run++;
    if (this.canTalk) speechSynthesis.cancel();
    this.playing.set(false);
  }
  toggleSlow(): void {
    this.slow.update((v) => !v);
    if (this.playing()) this.play(this.at() ?? 0);
  }
}
