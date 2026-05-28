import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { LayoutComponent } from './shared/layout.component';
import { ProgressBarComponent } from './shared/progress-bar.component';
import { ResultCardComponent } from './shared/result-card.component';

interface TaskQuestion {
  id: number;
  question_text: string;
  question_order: number;
}

interface ListeningTask {
  id: number;
  title: string;
  audio_url: string;
  questions: TaskQuestion[];
}

@Component({
  standalone: true,
  selector: 'app-listening',
  imports: [CommonModule, FormsModule, LayoutComponent, ProgressBarComponent, ResultCardComponent],
  templateUrl: './listening.component.html',
  styleUrls: ['./listening.component.css']
})
export class ListeningComponent implements OnInit {
  @ViewChild('audioPlayer') audioPlayer?: ElementRef<HTMLAudioElement>;

  task: ListeningTask | null = null;
  tests: Array<{ id: number; title: string; attempted: boolean }> = [];
  selectedTaskId: number | null = null;
  answers: Record<number, string> = {};
  result: any = null;
  reviewAnswers: Array<{ question_text: string; correct_answer: string }> = [];
  showReview = false;
  mode = 'practice';
  private maxAllowedTime = 0;
  currentTime = 0;
  duration = 0;

  constructor(private http: HttpClient, private router: Router, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.mode = this.route.snapshot.queryParamMap.get('mode') || 'practice';
    const taskId = this.route.snapshot.queryParamMap.get('task_id');
    this.selectedTaskId = taskId ? Number(taskId) : null;
    this.loadStatuses();
  }

  private authHeaders(): HttpHeaders {
    return new HttpHeaders({ Authorization: 'Basic ' + localStorage.getItem('auth') });
  }

  loadStatuses(): void {
    this.http.get<Array<{ id: number; title: string; attempted: boolean }>>(
      'http://localhost:8000/ielts/tasks/status?module_type=LISTENING',
      { headers: this.authHeaders() }
    ).subscribe({
      next: (tests) => {
        this.tests = tests;
        if (!this.selectedTaskId && tests.length) this.selectedTaskId = tests[0].id;
        this.loadTask();
      }
    });
  }

  loadTask(): void {
    if (!this.selectedTaskId) return;
    this.result = null;
    this.reviewAnswers = [];
    this.showReview = false;
    this.answers = {};
    this.maxAllowedTime = 0;
    this.http.get<ListeningTask>(`http://localhost:8000/ielts/tasks/${this.selectedTaskId}`, { headers: this.authHeaders() }).subscribe({
      next: (task) => this.task = task
    });
  }

  onTimeUpdate(): void {
    const player = this.audioPlayer?.nativeElement;
    if (!player) return;
    if (player.currentTime > this.maxAllowedTime) this.maxAllowedTime = player.currentTime;
    this.currentTime = player.currentTime;
    this.duration = player.duration || 0;
  }

  onSeeking(): void {
    const player = this.audioPlayer?.nativeElement;
    if (!player) return;
    if (player.currentTime < this.maxAllowedTime - 0.5) player.currentTime = this.maxAllowedTime;
  }

  playPause(): void {
    const player = this.audioPlayer?.nativeElement;
    if (!player) return;
    if (player.paused) player.play();
    else player.pause();
  }

  submitAnswers(): void {
    if (!this.task) return;
    const payload = {
      answers: this.task.questions.map((q) => ({ question_id: q.id, answer: this.answers[q.id] || '' }))
    };
    this.http.post(`http://localhost:8000/ielts/tasks/${this.task.id}/submit`, payload, { headers: this.authHeaders() }).subscribe({
      next: (res) => this.result = res
    });
  }

  viewCorrectAnswers(): void {
    if (!this.task || !this.result) return;
    this.http.get<any>(`http://localhost:8000/ielts/tasks/${this.task.id}/review`, { headers: this.authHeaders() }).subscribe({
      next: (res) => {
        this.reviewAnswers = res.answers;
        this.showReview = true;
      }
    });
  }

  backToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }
}
