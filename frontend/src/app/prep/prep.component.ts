import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { I18n } from '../core/i18n';
import { IconComponent } from '../shared/icon.component';
import { PrepStore, Shelf } from './prep.store';
import { RULES } from './rules';
import { STORIES } from './stories';
import { TEXTS } from './texts';
import { Glossary, countWords } from './types';

type Tab = Shelf | 'words';
const ALL_WORDS: Glossary = Object.fromEntries([...TEXTS, ...STORIES].flatMap((x) => Object.entries(x.glossary)).map(([k, v]) => [k.toLowerCase(), v]));

@Component({
  selector: 'app-prep',
  standalone: true,
  imports: [RouterLink, IconComponent],
  templateUrl: './prep.component.html',
  styleUrl: './prep.component.css'
})
export class PrepComponent {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly store = inject(PrepStore);
  readonly i18n = inject(I18n);
  readonly t = this.i18n.t;
  readonly tabs: Tab[] = ['rules', 'texts', 'stories', 'words'];
  private query = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  readonly tab = computed<Tab>(() => this.tabs.find((x) => x === this.query().get('tab')) ?? 'rules');
  readonly groups = (['writing', 'reading'] as const).map((skill) => ({ skill, rules: RULES.filter((r) => r.skill === skill) }));
  readonly texts = TEXTS.map((x) => ({ ...x, shelf: 'texts' as const, words: countWords(x.paragraphs) }));
  readonly stories = STORIES.map((x) => ({ ...x, shelf: 'stories' as const, words: countWords(x.paragraphs) }));
  readonly items = computed(() => this.tab() === 'texts' ? this.texts : this.stories);

  readonly hidden = signal(false);
  readonly revealed = signal<Set<string>>(new Set());
  readonly words = computed(() => this.store.words().filter((w) => ALL_WORDS[w]).map((word) => ({ word, meaning: this.i18n.pick(ALL_WORDS[word]) })));

  /** The item opened last, unless it is finished already. */
  readonly resume = computed(() => {
    const [shelf, id] = (this.store.last() ?? '').split('/');
    if (!id || this.store.done()[`${shelf}/${id}`]) return null;
    const rule = shelf === 'rules' ? RULES.find((r) => r.id === id) : undefined;
    const title = rule ? this.i18n.pick(rule.title) : (shelf === 'texts' ? TEXTS : STORIES).find((x) => x.id === id)?.title;
    return title ? { link: ['/prep', shelf, id], title } : null;
  });

  constructor() { this.store.load(); }

  show(tab: Tab): void { this.router.navigate([], { queryParams: { tab }, replaceUrl: true }); }
  doneOf(shelf: Shelf, ids: { id: string }[]): number { return ids.filter((x) => this.store.isDone(shelf, x.id)).length; }
  hide(): void {
    this.hidden.update((v) => !v);
    this.revealed.set(new Set());
  }
  reveal(word: string): void { this.revealed.update((s) => new Set(s).add(word)); }
}
