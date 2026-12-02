import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18n } from '../core/i18n';
import { PrepStore } from './prep.store';
import { Glossary, L } from './types';

let uid = 0;

/** Running text where glossary words can be tapped to see the meaning and saved to My words. */
@Component({
  selector: 'app-glossed',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@for (s of segments(); track $index) {@if (s.entry; as e) {<span class="w"><button type="button" class="word" [class.saved]="store.words().includes(s.key)" [attr.aria-expanded]="store.openWord() === id + $index" (click)="toggle(id + $index, $event)">{{ s.text }}</button>@if (store.openWord() === id + $index) {<span class="tip" role="status"><b>{{ meaning(e) }}</b><button type="button" class="save" (click)="store.toggleWord(s.key)">{{ t(store.words().includes(s.key) ? 'forget_word' : 'save_word') }}</button></span>}</span>} @else {<span>{{ s.text }}</span>}}`,
  styles: `
    .w { position: relative; }
    .word { border: 0; padding: 0; background: none; font: inherit; color: inherit; text-decoration: underline dotted 1.5px var(--blue); text-underline-offset: 4px; }
    .word:hover, .word[aria-expanded='true'] { background: var(--blue-wash); }
    .word.saved { text-decoration-style: solid; text-decoration-color: var(--gold); }
    .tip { position: absolute; z-index: 8; left: 0; top: calc(100% + 6px); display: flex; align-items: center; gap: 12px; width: max-content; max-width: min(300px, 72vw);
      padding: 8px 8px 8px 12px; border-radius: var(--r); background: var(--night); color: var(--on-night); font: 400 15px/1.35 var(--sans); }
    .tip b { font-weight: 500; }
    .save { flex: none; border: 0; border-radius: 4px; padding: 5px 10px; background: var(--gold); color: var(--on-gold); font-weight: 600; font-size: 14px; }
  `
})
export class GlossedComponent {
  private i18n = inject(I18n);
  readonly t = this.i18n.t;
  readonly store = inject(PrepStore);
  readonly text = input.required<string>();
  readonly glossary = input.required<Glossary>();
  readonly id = `g${++uid}.`;

  readonly segments = computed(() => {
    const entries = new Map(Object.entries(this.glossary()).map(([k, v]) => [k.toLowerCase(), v]));
    const words = [...entries.keys()].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!words.length) return [{ text: this.text(), key: '', entry: null as L | null }];
    return this.text().split(new RegExp(`\\b(${words.join('|')})\\b`, 'gi')).filter(Boolean).map((text) => {
      const key = text.toLowerCase();
      return { text, key, entry: entries.get(key) ?? null };
    });
  });

  meaning(e: L): string { return this.i18n.pick(e); }
  toggle(id: string, e: MouseEvent): void {
    const word = e.currentTarget as HTMLElement;
    const opening = this.store.openWord() !== id;
    this.store.openWord.set(opening ? id : null);
    if (!opening) return;
    setTimeout(() => {
      const tip = word.parentElement?.querySelector<HTMLElement>('.tip');
      if (!tip) return;
      const area = word.closest('.paper')?.getBoundingClientRect();
      const left = Math.max(8, (area?.left ?? 0) + 8), right = Math.min(innerWidth - 8, (area?.right ?? innerWidth) - 8);
      const r = tip.getBoundingClientRect();
      tip.style.transform = `translateX(${Math.round(Math.max(left - r.left, Math.min(0, right - r.right)))}px)`;
      tip.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
  }
}
