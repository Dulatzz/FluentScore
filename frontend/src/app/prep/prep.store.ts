import { Injectable, computed, inject, signal } from '@angular/core';
import { DraftService } from '../core/draft';

export type Shelf = 'rules' | 'texts' | 'stories';
interface Saved { done: Record<string, true>; words: string[]; last: string | null; }

/** Progress in the Study section. Kept in the browser, per account. */
@Injectable({ providedIn: 'root' })
export class PrepStore {
  private drafts = inject(DraftService);
  readonly done = signal<Record<string, true>>({});
  readonly words = signal<string[]>([]);
  /** Path of the last opened item, for example "rules/structure". */
  readonly last = signal<string | null>(null);
  /** Word whose meaning is shown right now. */
  readonly openWord = signal<string | null>(null);
  readonly doneCount = computed(() => Object.keys(this.done()).length);

  constructor() {
    document.addEventListener('click', (e) => {
      if (this.openWord() && !(e.target as HTMLElement).closest('app-glossed .w')) this.openWord.set(null);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.openWord.set(null); });
  }
  load(): void {
    const s = this.drafts.load<Saved>('prep');
    this.done.set(s?.done ?? {});
    this.words.set(s?.words ?? []);
    this.last.set(s?.last ?? null);
  }
  visit(shelf: Shelf, id: string): void {
    this.openWord.set(null);
    this.last.set(`${shelf}/${id}`);
    this.save();
  }
  finish(shelf: Shelf, id: string): void {
    this.done.update((d) => ({ ...d, [`${shelf}/${id}`]: true }));
    this.save();
  }
  isDone(shelf: Shelf, id: string): boolean { return !!this.done()[`${shelf}/${id}`]; }
  toggleWord(word: string): void {
    this.words.update((l) => l.includes(word) ? l.filter((w) => w !== word) : [word, ...l]);
    this.save();
  }
  private save(): void { this.drafts.save('prep', { done: this.done(), words: this.words(), last: this.last() } satisfies Saved); }
}
