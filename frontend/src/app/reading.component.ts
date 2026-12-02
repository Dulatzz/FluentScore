import { Component, ElementRef, HostListener, computed, signal, viewChild } from '@angular/core';
import { BandResultComponent } from './shared/band-result.component';
import { IconComponent } from './shared/icon.component';
import { ObjectiveTest } from './shared/objective-test';
import { QuestionNavComponent, QuestionsComponent } from './shared/questions.component';
import { TimerComponent } from './shared/timer.component';

interface Mark { t: number; p: number; s: number; e: number; }

@Component({
  standalone: true,
  selector: 'app-reading',
  imports: [IconComponent, TimerComponent, QuestionsComponent, QuestionNavComponent, BandResultComponent],
  templateUrl: './reading.component.html',
  styleUrl: './reading.component.css'
})
export class ReadingComponent extends ObjectiveTest {
  readonly marks = signal<Mark[]>([]);
  readonly selection = signal<{ x: number; y: number; mark: Mark } | null>(null);
  readonly size = signal(Number(localStorage.getItem('fs.readSize')) || 18);
  readonly split = signal(Number(localStorage.getItem('fs.split')) || 52);
  readonly pane = signal<'text' | 'questions'>('text');
  private dragging = false;
  readonly totalMinutes = computed(() => this.examMode ? 60 : this.task()?.metadata?.time_limit_minutes || 20);
  private text = viewChild<ElementRef<HTMLElement>>('text');
  private work = viewChild<ElementRef<HTMLElement>>('work');
  private side = viewChild<ElementRef<HTMLElement>>('side');

  readonly paragraphs = computed(() => (this.task()?.content ?? '').split(/\n+/).filter((x) => x.trim()).map((text, p) => {
    const own = this.marks().filter((m) => m.t === this.task()?.id && m.p === p).sort((a, b) => a.s - b.s);
    const parts: { text: string; mark: Mark | null }[] = [];
    let at = 0;
    for (const m of own) {
      if (m.s > at) parts.push({ text: text.slice(at, m.s), mark: null });
      parts.push({ text: text.slice(m.s, m.e), mark: m });
      at = m.e;
    }
    if (at < text.length) parts.push({ text: text.slice(at), mark: null });
    return { p, letter: 'ABCDEFGH'[p] ?? '', parts };
  }));

  constructor() {
    super('reading');
    this.init();
  }

  showPart(i: number): void {
    this.index.set(i);
    this.selection.set(null);
    setTimeout(() => { this.text()?.nativeElement.scrollTo({ top: 0 }); this.side()?.nativeElement.scrollTo({ top: 0 }); });
  }
  zoom(step: number): void {
    this.size.update((s) => Math.min(24, Math.max(15, s + step)));
    localStorage.setItem('fs.readSize', String(this.size()));
  }

  /** Offers the Highlight button for a selection that stays inside one paragraph. */
  onSelect(): void {
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) { this.selection.set(null); return; }
    const range = sel.getRangeAt(0);
    const el = (range.startContainer.parentElement)?.closest<HTMLElement>('[data-p]');
    const end = (range.endContainer.parentElement)?.closest<HTMLElement>('[data-p]');
    if (!el || el !== end) { this.selection.set(null); return; }
    const before = range.cloneRange();
    before.selectNodeContents(el);
    before.setEnd(range.startContainer, range.startOffset);
    const s = before.toString().length, e = s + range.toString().length;
    const box = range.getBoundingClientRect();
    if (e > s) this.selection.set({ x: box.left + box.width / 2, y: box.top, mark: { t: this.task()?.id ?? 0, p: Number(el.dataset['p']), s, e } });
  }
  highlight(): void {
    const add = this.selection()?.mark;
    if (!add) return;
    const touching = this.marks().filter((m) => m.t === add.t && m.p === add.p && m.s <= add.e && m.e >= add.s);
    const merged = { t: add.t, p: add.p, s: Math.min(add.s, ...touching.map((m) => m.s)), e: Math.max(add.e, ...touching.map((m) => m.e)) };
    this.marks.set([...this.marks().filter((m) => !touching.includes(m)), merged]);
    this.selection.set(null);
    getSelection()?.removeAllRanges();
    this.keep();
  }
  unmark(m: Mark): void {
    if (getSelection()?.toString()) return;
    this.marks.update((l) => l.filter((x) => x !== m));
    this.keep();
  }
  protected override extra(): unknown { return this.marks(); }
  protected override restoreExtra(v: unknown): void { this.marks.set(Array.isArray(v) ? v as Mark[] : []); this.selection.set(null); }
  protected override afterSubmit(): void {
    this.pane.set('questions');
    setTimeout(() => this.side()?.nativeElement.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  grab(e: PointerEvent): void {
    this.dragging = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  drag(e: PointerEvent): void {
    const box = this.work()?.nativeElement.getBoundingClientRect();
    if (this.dragging && box) this.setSplit(((e.clientX - box.left) / box.width) * 100);
  }
  drop(): void { this.dragging = false; }
  @HostListener('window:scroll') onScroll(): void { this.selection.set(null); }
  splitKey(e: KeyboardEvent): void {
    if (e.key === 'ArrowLeft') this.setSplit(this.split() - 4);
    if (e.key === 'ArrowRight') this.setSplit(this.split() + 4);
  }
  private setSplit(v: number): void {
    this.split.set(Math.round(Math.min(70, Math.max(30, v))));
    localStorage.setItem('fs.split', String(this.split()));
  }
}
