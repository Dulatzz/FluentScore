import { ChangeDetectionStrategy, Component, ElementRef, NgZone, OnDestroy, computed, inject, input, signal } from '@angular/core';
import { SPEAKING_CRITERIA, SpeakingReport } from '../core/api';
import { I18n } from '../core/i18n';
import { BandResultComponent } from './band-result.component';
import { IconComponent } from './icon.component';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Bands, transcript with marked mistakes, corrections and a stronger version of a spoken answer. */
@Component({
  selector: 'app-speaking-report',
  standalone: true,
  imports: [BandResultComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let r = report();
    <app-band-result [band]="r.overall">@if (r.strength) { <p class="small muted">{{ r.strength }}</p> }</app-band-result>

    <ul class="crit">
      @for (c of criteria; track c) {
        <li>
          <div class="head"><b>{{ t(c) }}</b><i><b [style.width.%]="r.criteria[c].band / 9 * 100"></b></i><span class="band">{{ r.criteria[c].band.toFixed(1) }}</span></div>
          @if (r.criteria[c].comment) { <p>{{ r.criteria[c].comment }}</p> }
          @if (r.criteria[c].tip) { <p class="tip"><app-icon name="arrow" [size]="16" />{{ r.criteria[c].tip }}</p> }
        </li>
      }
    </ul>

    <div class="two" [class.one]="!r.corrections.length">
      <section>
        <h2>{{ t('transcript') }}</h2>
        <p class="text">@for (s of segments(); track $index) {@if (s.n !== null) {<button type="button" class="m" [class.on]="sel() === s.n" [title]="r.corrections[s.n].better" (click)="pick(s.n)">{{ s.text }}</button>} @else {<span>{{ s.text }}</span>}}</p>
      </section>
      @if (r.corrections.length) {
        <section>
          <h2>{{ t('corrections') }}</h2>
          <ol class="fix">
            @for (c of r.corrections; track $index) {
              <li [class.on]="sel() === $index" [attr.data-fix]="$index" (click)="sel.set($index)">
                <small>{{ t(kinds[c.kind]) }}</small>
                <p><s>{{ c.said }}</s> <app-icon name="arrow" [size]="16" /> <b>{{ c.better }}</b></p>
                @if (c.why) { <p class="why">{{ c.why }}</p> }
              </li>
            }
          </ol>
        </section>
      }
    </div>

    @if (r.improved) {
      <details><summary>{{ t('improved_answer') }}</summary>
        <p class="text">{{ r.improved }}</p>
        @if (canTalk) { <button type="button" class="btn btn-sm" (click)="say(r.improved)"><app-icon [name]="talking() ? 'stop' : 'volume'" [size]="18" />{{ t(talking() ? 'stop_voice' : 'listen') }}</button> }
      </details>
    }
  `,
  styles: `
    :host { display: grid; gap: 28px; }
    .crit { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr)); gap: 24px 40px; }
    .crit li { display: grid; gap: 6px; align-content: start; }
    .head { display: grid; grid-template-columns: minmax(0, 190px) 1fr 34px; gap: 14px; align-items: center; }
    .head > b { font-weight: 600; line-height: 1.3; }
    .head i { height: 8px; border-radius: 4px; background: var(--line); }
    .head i b { display: block; height: 100%; border-radius: 4px; background: var(--blue); }
    .head .band { text-align: right; }
    .crit p { color: var(--ink-2); }
    .crit .tip { display: flex; gap: 8px; color: var(--ink); } .tip app-icon { margin-top: 4px; color: var(--blue); }
    .two { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 40px; border-top: 1px solid var(--line); padding-top: 24px; }
    .two.one { grid-template-columns: minmax(0, 1fr); }
    .text { margin-top: 10px; font: 400 18px/1.75 var(--serif); max-width: 68ch; white-space: pre-line; overflow-wrap: anywhere; }
    .m { border: 0; padding: 0; background: none; font: inherit; color: inherit; text-align: left; text-decoration: underline wavy var(--bad) 1px; text-underline-offset: 4px; }
    .m:hover, .m.on { background: var(--mark); }
    .fix { display: grid; gap: 4px; margin-top: 10px; }
    .fix li { padding: 10px 12px; border-radius: var(--r); cursor: pointer; scroll-margin: 90px; }
    .fix li:hover { background: var(--well); } .fix li.on { background: var(--gold-wash); }
    .fix small { color: var(--ink-3); }
    .fix s { color: var(--bad); text-decoration: none; } .fix app-icon { vertical-align: -2px; color: var(--ink-3); } .fix b { font-weight: 600; color: var(--ok); }
    .why { font-size: 15px; color: var(--ink-2); }
    details { border-top: 1px solid var(--line); padding-top: 16px; }
    summary { font-weight: 600; cursor: pointer; } summary:hover { color: var(--blue); }
    details .btn { margin-top: 14px; }
    @media (max-width: 860px) { .two { grid-template-columns: minmax(0, 1fr); gap: 28px; } .head { grid-template-columns: minmax(0, 1fr) 34px; gap: 4px 12px; } .head i { grid-column: 1 / -1; grid-row: 2; } }
  `
})
export class SpeakingReportComponent implements OnDestroy {
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private zone = inject(NgZone);
  readonly t = inject(I18n).t;
  readonly report = input.required<SpeakingReport>();
  readonly criteria = SPEAKING_CRITERIA;
  readonly kinds = { grammar: 'kind_grammar', vocabulary: 'kind_vocabulary', pronunciation: 'kind_pronunciation', fluency: 'kind_fluency' } as const;
  readonly sel = signal<number | null>(null);
  readonly canTalk = 'speechSynthesis' in window;
  readonly talking = signal(false);

  /** The transcript cut at the places that have a correction; every place is used once. */
  readonly segments = computed(() => {
    const text = this.report().transcript;
    const found: { from: number; to: number; n: number }[] = [];
    this.report().corrections.forEach((c, n) => {
      const words = c.said.split(/[\s.,;:!?]+/).filter(Boolean).map(escape);
      if (!words.length) return;
      const re = new RegExp(`(?<![\\p{L}\\p{N}])${words.join('[\\s.,;:!?…–-]+')}(?![\\p{L}\\p{N}])`, 'giu');
      for (const m of text.matchAll(re)) {
        const from = m.index, to = from + m[0].length;
        if (found.some((f) => from < f.to && to > f.from)) continue;
        found.push({ from, to, n });
        break;
      }
    });
    found.sort((a, b) => a.from - b.from);
    const out: { text: string; n: number | null }[] = [];
    let at = 0;
    for (const f of found) {
      if (f.from > at) out.push({ text: text.slice(at, f.from), n: null });
      out.push({ text: text.slice(f.from, f.to), n: f.n });
      at = f.to;
    }
    if (at < text.length) out.push({ text: text.slice(at), n: null });
    return out;
  });

  ngOnDestroy(): void { if (this.canTalk && this.talking()) speechSynthesis.cancel(); }
  pick(n: number): void {
    this.sel.set(n);
    this.host.nativeElement.querySelector(`[data-fix="${n}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  say(text: string): void {
    if (this.talking()) { speechSynthesis.cancel(); this.talking.set(false); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = 0.95;
    const voices = speechSynthesis.getVoices(), voice = voices.find((v) => v.lang === 'en-GB') ?? voices.find((v) => v.lang.startsWith('en'));
    if (voice) u.voice = voice;
    u.onend = u.onerror = () => this.zone.run(() => this.talking.set(false));
    this.talking.set(true);
    speechSynthesis.speak(u);
  }
}
