import { Component, ElementRef, HostListener, NgZone, OnDestroy, computed, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiService, SpeakingReport } from './core/api';
import { ConsentService } from './core/consent';
import { DraftService } from './core/draft';
import { Key } from './core/dict';
import { ExamService } from './core/exam';
import { clock } from './core/format';
import { I18n } from './core/i18n';
import { Store } from './core/store';
import { AiConsentComponent } from './shared/ai-consent.component';
import { AiFlagComponent } from './shared/ai-flag.component';
import { IconComponent } from './shared/icon.component';
import { STORIES } from './prep/stories';
import { SpeakingTopic, TOPICS } from './shared/speaking-topics';
import { SpeakingReportComponent } from './shared/speaking-report.component';
import { WaveformComponent } from './shared/waveform.component';

type Part = 1 | 2 | 3;
type State = 'ready' | 'prep' | 'rec' | 'review' | 'sending' | 'done';
const LIMIT: Record<Part, number> = { 1: 240, 2: 120, 3: 300 };
const PREP = 60;
const PROBLEMS: Record<string, Key> = {
  not_configured: 'sp_not_configured', bad_key: 'sp_bad_key', bad_model: 'sp_bad_key', quota: 'sp_quota', blocked: 'sp_blocked',
  no_speech: 'silence', not_english: 'sp_not_english', too_long: 'sp_too_long', bad_audio: 'sp_bad_audio', no_ffmpeg: 'sp_no_ffmpeg'
};
/** Level samples per second and the level below which a sample counts as silence. */
const RATE = 20;
const SILENCE = 0.06;

@Component({
  standalone: true,
  selector: 'app-evaluator',
  imports: [FormsModule, IconComponent, WaveformComponent, SpeakingReportComponent, AiConsentComponent, AiFlagComponent],
  templateUrl: './evaluator.component.html',
  styleUrl: './evaluator.component.css'
})
export class EvaluatorComponent implements OnDestroy {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private zone = inject(NgZone);
  private drafts = inject(DraftService);
  private store = inject(Store);
  private consent = inject(ConsentService);
  readonly exam = inject(ExamService);
  private i18n = inject(I18n);
  readonly t = this.i18n.t;
  readonly clock = clock;
  readonly examMode = this.exam.enter('speaking', this.route.snapshot.queryParamMap.get('mode'));
  readonly topics: SpeakingTopic[] = this.withStory();
  readonly parts: Part[] = [1, 2, 3];

  readonly part = signal<Part>(this.partFromUrl());
  readonly topicId = signal(this.topics.length > TOPICS.length ? this.topics[0].id : TOPICS[Math.floor(Math.random() * TOPICS.length)].id);
  readonly topic = computed(() => this.topics.find((x) => x.id === this.topicId())!);
  readonly questions = computed(() => this.part() === 1 ? this.topic().part1 : this.part() === 3 ? this.topic().part3 : []);
  readonly qIndex = signal(0);
  readonly limit = computed(() => LIMIT[this.part()]);
  notes = this.drafts.load<string>('speaking.notes') ?? '';

  readonly state = signal<State>('ready');
  readonly busy = computed(() => ['prep', 'rec', 'sending'].includes(this.state()));
  readonly error = signal<Key | null>(null);
  readonly prepLeft = signal(PREP);
  readonly elapsed = signal(0);
  readonly marks = signal<{ at: number; n: number }[]>([]);
  /** Parts 1 and 3: questions are answered one after another in a single recording. */
  readonly moreQuestions = computed(() => this.qIndex() < this.questions().length - 1);
  readonly skipped = computed(() => this.questions().length > 0 && this.marks().length < this.questions().length);
  readonly playing = signal(false);
  readonly playedAt = signal(0);
  readonly speech = signal<{ share: number; pauses: number } | null>(null);
  readonly report = signal<SpeakingReport | null>(null);
  /** False when the server has no Gemini key yet; checked before the first recording. */
  readonly scoring = signal(true);
  /** The consent card is shown when a recording is about to leave the device without a yes on file. */
  readonly askAi = signal(false);
  readonly aiDeclined = signal(false);
  readonly talking = signal(false);
  readonly canTalk = 'speechSynthesis' in window;

  readonly overall = computed(() => this.report()?.overall ?? null);
  readonly words = computed(() => { const s = this.report()?.transcript.trim(); return s ? s.split(/\s+/).length : 0; });
  readonly wpm = computed(() => this.elapsed() >= 5 ? Math.round(this.words() / (this.elapsed() / 60)) : null);

  private wave = viewChild(WaveformComponent);
  private audio = viewChild<ElementRef<HTMLAudioElement>>('audio');
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private ctx: AudioContext | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private levels: number[] = [];
  private blob: Blob | null = null;
  private gone = false;
  readonly src = signal('');

  /** `?story=id` from the Study section puts a retelling card on top of the usual topics. */
  private withStory(): SpeakingTopic[] {
    const story = this.examMode ? undefined : STORIES.find((s) => s.id === this.route.snapshot.queryParamMap.get('story'));
    if (!story) return TOPICS;
    return [{
      id: 'story', title: story.title, part1: story.talk, part3: story.talk,
      cue: { task: `Retell the story “${story.title}”.`, points: ['who the main characters are', 'what happens to them', 'how the story ends'], last: 'and explain what you think about the ending.' }
    }, ...TOPICS];
  }
  private partFromUrl(): Part {
    const p = Number(this.route.snapshot.queryParamMap.get('part'));
    return p === 1 || p === 3 ? p : p === 2 ? 2 : 1;
  }

  constructor() {
    this.api.speakingReady().subscribe({ next: (r) => this.scoring.set(r.ready), error: () => {} });
    if (!this.consent.settings()) this.consent.load().subscribe({ error: () => {} });
    effect(() => this.exam.unsaved.set(this.examMode && ['rec', 'review', 'sending'].includes(this.state())));
  }
  ngOnDestroy(): void {
    this.gone = true;
    this.exam.unsaved.set(false);
    this.release();
    this.clearTake();
    if (this.canTalk) speechSynthesis.cancel();
  }

  @HostListener('document:keydown', ['$event'])
  onSpace(e: KeyboardEvent): void {
    if (e.code !== 'Space' || e.repeat) return;
    if ((e.target as HTMLElement).closest('input, textarea, select, button, a, dialog, summary')) return;
    e.preventDefault();
    if (this.state() === 'ready') this.begin();
    else if (this.state() === 'prep') this.record();
    else if (this.state() === 'rec') { if (this.moreQuestions()) this.nextQuestion(); else this.stop(); }
    else if (this.state() === 'review') this.togglePlay();
  }

  setPart(p: Part): void {
    if (this.busy()) return;
    this.part.set(p);
    this.again();
  }
  setTopic(id: string): void { this.topicId.set(id); this.again(); }
  shuffle(): void {
    const rest = this.topics.filter((x) => x.id !== this.topicId());
    this.setTopic(rest[Math.floor(Math.random() * rest.length)].id);
  }
  saveNotes(): void { this.drafts.save('speaking.notes', this.notes); }
  again(): void {
    this.clearTake();
    this.askAi.set(false);
    this.aiDeclined.set(false);
    this.state.set('ready');
    this.error.set(null);
    this.qIndex.set(0);
    this.elapsed.set(0);
    this.report.set(null);
    this.speech.set(null);
    this.wave()?.draw([], 0, true);
  }

  /** Part 2 starts with a minute of preparation, the others go straight to recording. */
  begin(): void {
    if (this.part() !== 2) { this.record(); return; }
    this.error.set(null);
    this.state.set('prep');
    const end = Date.now() + PREP * 1000;
    this.prepLeft.set(PREP);
    this.every(250, () => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      this.prepLeft.set(left);
      if (left === 0) this.record();
    });
  }

  async record(): Promise<void> {
    this.halt();
    this.error.set(null);
    if (this.canTalk) { speechSynthesis.cancel(); this.talking.set(false); }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { this.fail('mic_unsupported'); return; }
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { this.fail((e as DOMException).name === 'NotFoundError' ? 'mic_missing' : 'mic_denied'); return; }
    if (this.gone) { stream.getTracks().forEach((x) => x.stop()); return; }

    this.clearTake();
    this.stream = stream;
    this.levels = [];
    this.elapsed.set(0);
    this.qIndex.set(0);
    this.marks.set(this.questions().length ? [{ at: 0, n: 1 }] : []);
    this.ctx = new AudioContext();
    const analyser = this.ctx.createAnalyser();
    analyser.fftSize = 1024;
    this.ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    const chunks: Blob[] = [];
    this.recorder = new MediaRecorder(stream);
    this.recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    this.recorder.onstop = () => this.zone.run(() => this.finish(new Blob(chunks, { type: 'audio/webm' })));
    this.recorder.start();
    this.state.set('rec');
    const start = performance.now();
    this.every(1000 / RATE, () => {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      this.levels.push(Math.min(1, Math.sqrt(sum / buf.length) * 5));
      const s = (performance.now() - start) / 1000;
      this.elapsed.set(Math.min(s, this.limit()));
      this.wave()?.draw(this.levels, 0, true);
      if (s >= this.limit()) this.stop();
    });
  }
  nextQuestion(): void {
    if (this.qIndex() >= this.questions().length - 1) return;
    this.qIndex.update((i) => i + 1);
    this.marks.update((m) => [...m, { at: this.elapsed(), n: this.qIndex() + 1 }]);
  }
  stop(): void {
    this.halt();
    if (this.recorder?.state === 'recording') this.recorder.stop();
    this.release();
  }
  private finish(blob: Blob): void {
    if (this.gone) return;
    this.blob = blob;
    this.src.set(URL.createObjectURL(blob));
    this.speech.set(this.measure());
    this.state.set('review');
    this.playedAt.set(0);
    this.wave()?.draw(this.levels, 0, false);
  }
  /** Share of the take with sound and the number of silences longer than a second between words. */
  private measure(): { share: number; pauses: number } | null {
    const first = this.levels.findIndex((v) => v > SILENCE);
    if (first < 0) return null;
    const last = this.levels.length - 1 - [...this.levels].reverse().findIndex((v) => v > SILENCE);
    let voiced = 0, run = 0, pauses = 0;
    for (let i = first; i <= last; i++) {
      if (this.levels[i] > SILENCE) { voiced++; if (run >= RATE) pauses++; run = 0; } else run++;
    }
    return { share: Math.round((voiced / this.levels.length) * 100), pauses };
  }

  onMeta(): void {
    const a = this.audio()?.nativeElement;
    if (!a || Number.isFinite(a.duration)) return;
    // Recorded WebM has no duration until the player is pushed past the end once.
    a.addEventListener('timeupdate', () => { a.currentTime = 0; }, { once: true });
    a.currentTime = 1e7;
  }
  togglePlay(): void {
    const a = this.audio()?.nativeElement;
    if (!a) return;
    if (a.paused) a.play().catch(() => this.error.set('play_failed'));
    else a.pause();
  }
  onPlay(): void {
    this.playing.set(true);
    this.every(60, () => this.paint());
  }
  onPause(): void {
    this.playing.set(false);
    this.halt();
    this.paint();
  }
  seek(k: number): void {
    const a = this.audio()?.nativeElement;
    if (!a || !this.elapsed()) return;
    a.currentTime = Math.min(this.elapsed() - 0.05, k * this.elapsed());
    this.paint();
  }
  private paint(): void {
    const a = this.audio()?.nativeElement;
    if (!a) return;
    const at = a.ended ? this.elapsed() : Math.min(a.currentTime, this.elapsed());
    this.playedAt.set(at);
    this.wave()?.draw(this.levels, this.elapsed() ? at / this.elapsed() : 0, false);
  }

  send(): void {
    if (!this.blob) return;
    if (!this.consent.ai()) { this.askAi.set(true); return; }
    this.askAi.set(false);
    this.aiDeclined.set(false);
    this.audio()?.nativeElement.pause();
    this.error.set(null);
    this.state.set('sending');
    const cue = this.part() === 2;
    this.api.submitSpeech(this.blob, {
      part: this.part(), topic: this.topic().title, lang: this.i18n.lang(),
      questions: cue ? [this.cueText()] : this.questions().slice(0, Math.max(1, this.marks().length))
    }).subscribe({
      next: (res) => {
        if (this.state() !== 'sending') return;
        this.report.set(res);
        this.state.set('done');
        if (this.examMode) this.exam.record('speaking', res.overall);
        this.store.refresh();
      },
      error: (e: HttpErrorResponse) => {
        if (this.state() !== 'sending') return;
        this.state.set('review');
        if (e.error?.detail === 'consent_required') { this.consent.load().subscribe({ error: () => {} }); this.askAi.set(true); return; }
        this.error.set(PROBLEMS[e.error?.detail] ?? 'speech_failed');
      }
    });
  }

  declineAi(): void {
    this.askAi.set(false);
    this.aiDeclined.set(true);
  }

  say(text: string): void {
    if (!this.canTalk) return;
    if (this.talking()) { speechSynthesis.cancel(); this.talking.set(false); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = 0.95;
    const voices = speechSynthesis.getVoices();
    const voice = voices.find((v) => v.lang === 'en-GB') ?? voices.find((v) => v.lang.startsWith('en'));
    if (voice) u.voice = voice;
    u.onend = u.onerror = () => this.zone.run(() => this.talking.set(false));
    this.talking.set(true);
    speechSynthesis.speak(u);
  }
  cueText(): string {
    const c = this.topic().cue;
    return `${c.task} You should say: ${c.points.join(', ')}, ${c.last}`;
  }

  private fail(key: Key): void { this.state.set('ready'); this.error.set(key); }
  private every(ms: number, fn: () => void): void { this.halt(); this.timer = setInterval(fn, ms); }
  private halt(): void { if (this.timer) clearInterval(this.timer); this.timer = null; }
  private release(): void {
    this.halt();
    this.stream?.getTracks().forEach((x) => x.stop());
    this.stream = null;
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
  private clearTake(): void {
    if (this.src()) URL.revokeObjectURL(this.src());
    this.src.set('');
    this.blob = null;
    this.playing.set(false);
    this.playedAt.set(0);
    this.levels = [];
    this.marks.set([]);
  }
}
