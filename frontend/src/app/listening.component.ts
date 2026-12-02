import { Component, ElementRef, HostListener, OnDestroy, computed, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { clock } from './core/format';
import { BandResultComponent } from './shared/band-result.component';
import { IconComponent } from './shared/icon.component';
import { ObjectiveTest } from './shared/objective-test';
import { QuestionNavComponent, QuestionsComponent } from './shared/questions.component';

const READ_SECONDS = 30;
const CHECK_SECONDS = 120;

/**
 * Practice: one recording, pause, five seconds back, seeking within what was heard, slower speed, transcript afterwards.
 * Exam: four recordings, each heard once, half a minute to read the questions before each and two minutes to check at the end.
 */
@Component({
  standalone: true,
  selector: 'app-listening',
  imports: [FormsModule, IconComponent, QuestionsComponent, QuestionNavComponent, BandResultComponent],
  templateUrl: './listening.component.html',
  styleUrl: './listening.component.css'
})
export class ListeningComponent extends ObjectiveTest implements OnDestroy {
  readonly clock = clock;
  readonly playing = signal(false);
  readonly started = signal(false);
  readonly at = signal(0);
  readonly heard = signal(0);
  readonly duration = signal(0);
  readonly speed = signal(1);
  readonly volume = signal(0.8);
  readonly broken = signal(false);
  readonly speeds = [0.75, 1];

  readonly phase = signal<'idle' | 'read' | 'play' | 'check'>('idle');
  readonly playPart = signal(0);
  readonly left = signal(0);
  /** The exam waits for the candidate: after coming back to the section or a reload. */
  readonly waiting = signal(false);
  readonly src = computed(() => this.parts()[this.examMode ? this.playPart() : this.index()]?.audio_url ?? '');
  readonly playRange = computed(() => {
    const q = this.all().filter((x) => x.part === this.playPart());
    return q.length ? `${q[0].question_order}–${q[q.length - 1].question_order}` : '';
  });
  readonly transcript = computed(() => (this.task()?.content ?? '').split('\n\n').map((line) => {
    const i = line.indexOf(': ');
    return i > 0 && i < 30 ? { who: line.slice(0, i), text: line.slice(i + 2) } : { who: '', text: line };
  }));
  private audio = viewChild<ElementRef<HTMLAudioElement>>('audio');
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    super('listening');
    this.init();
  }
  ngOnDestroy(): void { this.stopClock(); }
  private get el(): HTMLAudioElement | undefined { return this.audio()?.nativeElement; }

  override open(id: number): void {
    this.el?.pause();
    for (const s of [this.playing, this.started, this.broken]) s.set(false);
    for (const s of [this.at, this.heard, this.duration]) s.set(0);
    super.open(id);
  }
  protected override onReady(): void {
    const place = this.exam.state()?.listening;
    if (!this.examMode || !place || place.phase === 'idle') return;
    this.phase.set(place.phase);
    this.playPart.set(place.part);
    this.index.set(place.part);
    this.left.set(place.left);
    this.at.set(place.at);
    this.waiting.set(true);
  }

  @HostListener('document:keydown', ['$event'])
  onSpace(e: KeyboardEvent): void {
    if (e.code !== 'Space' || (e.target as HTMLElement).closest('input, textarea, select, button, a, dialog, summary')) return;
    e.preventDefault();
    if (!this.examMode) this.toggle();
    else if (this.phase() === 'idle') this.startExam();
    else if (this.waiting()) this.resume();
  }

  // Practice
  onMeta(): void {
    if (!this.el) return;
    this.duration.set(this.el.duration || 0);
    this.el.volume = this.volume();
    if (this.examMode && this.waiting() && this.phase() === 'play') this.el.currentTime = this.at();
  }
  onTime(): void {
    if (!this.el || (this.examMode && this.el.paused)) return;
    this.at.set(this.el.currentTime);
    if (this.el.currentTime > this.heard()) this.heard.set(this.el.currentTime);
    if (this.examMode) this.save();
  }
  toggle(): void {
    const a = this.el;
    if (!a || this.broken()) return;
    if (!a.paused) { a.pause(); return; }
    a.playbackRate = this.speed();
    a.play().then(() => this.started.set(true)).catch(() => this.broken.set(true));
  }
  back(): void { if (this.el) this.el.currentTime = Math.max(0, this.el.currentTime - 5); }
  seek(e: MouseEvent): void {
    if (!this.el || this.examMode || !this.duration()) return;
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.el.currentTime = Math.min(this.heard(), ((e.clientX - box.left) / box.width) * this.duration());
  }
  setSpeed(v: number): void { this.speed.set(v); if (this.el) this.el.playbackRate = v; }
  setVolume(v: number): void { this.volume.set(Number(v)); if (this.el) this.el.volume = Number(v); }
  onEnded(): void {
    this.playing.set(false);
    if (!this.examMode || this.result()) return;
    if (this.playPart() < this.parts().length - 1) {
      this.playPart.update((i) => i + 1);
      this.index.set(this.playPart());
      this.at.set(0);
      this.countdown('read', READ_SECONDS);
    } else this.countdown('check', CHECK_SECONDS);
  }

  // Exam
  startExam(): void {
    this.index.set(0);
    this.countdown('read', READ_SECONDS);
  }
  /** Skips the rest of the reading time. */
  listenNow(): void { if (this.phase() === 'read') this.startAudio(); }
  resume(): void {
    this.waiting.set(false);
    if (this.phase() === 'play') this.playAudio();
    else this.tick();
  }
  partState(i: number): 'heard' | 'now' | 'ahead' {
    if (this.result() || this.phase() === 'check' || i < this.playPart()) return 'heard';
    return i === this.playPart() && this.phase() === 'play' ? 'now' : 'ahead';
  }
  private countdown(phase: 'read' | 'check', seconds: number): void {
    this.phase.set(phase);
    this.left.set(seconds);
    this.save();
    this.tick();
  }
  private tick(): void {
    this.stopClock();
    this.timer = setInterval(() => {
      this.left.update((n) => Math.max(0, n - 1));
      this.save();
      if (this.left() > 0) return;
      this.stopClock();
      if (this.phase() === 'read') this.startAudio();
      else this.submit(true);
    }, 1000);
  }
  private startAudio(): void {
    this.stopClock();
    this.phase.set('play');
    this.at.set(0);
    this.save();
    // The source of the player may have just changed, so wait for the view.
    setTimeout(() => this.playAudio());
  }
  private playAudio(): void {
    const a = this.el;
    if (!a) return;
    a.play().then(() => this.started.set(true)).catch((e: DOMException) => {
      if (e.name === 'NotAllowedError') this.waiting.set(true);
      else if (e.name !== 'AbortError') this.broken.set(true);
    });
  }
  private save(): void { if (!this.result()) this.exam.saveListening({ part: this.playPart(), phase: this.phase(), at: this.at(), left: this.left() }); }
  private stopClock(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }
  protected override afterSubmit(): void {
    this.stopClock();
    this.el?.pause();
    scrollTo({ top: 0, behavior: 'smooth' });
  }
}
