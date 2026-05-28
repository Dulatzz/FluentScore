import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { LayoutComponent } from './shared/layout.component';
import { TimerComponent } from './shared/timer.component';
import { ResultCardComponent } from './shared/result-card.component';

interface IeltsTask {
  id: number;
  type: 'WRITING';
  title: string;
  content: string;
  metadata?: { time_limit_minutes?: number };
}

const CUSTOM_TOPIC = 'custom' as const;

@Component({
  standalone: true,
  selector: 'app-writing',
  imports: [CommonModule, FormsModule, LayoutComponent, TimerComponent, ResultCardComponent],
  templateUrl: './writing.component.html',
  styleUrls: ['./writing.component.css']
})
export class WritingComponent implements OnInit, OnDestroy {
  task: IeltsTask | null = null;
  tasks: IeltsTask[] = [];
  /** Preset task id from API, or `custom` for user-defined prompt */
  selectedTaskId: number | typeof CUSTOM_TOPIC | null = null;
  customQuestion = '';
  readonly customTopic = CUSTOM_TOPIC;
  /** Minimum length so grading has a real brief */
  readonly minCustomQuestionLength = 15;
  essayText = '';
  durationMinutes = 40;
  mode = 'practice';
  loading = false;
  result: {
    bandScore: number;
    detailedFeedback: Record<string, string>;
    sampleAnswer: string;
    formattedFeedback: string;
  } | null = null;

  constructor(private http: HttpClient, private router: Router, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.mode = this.route.snapshot.queryParamMap.get('mode') || 'practice';
    const taskId = this.route.snapshot.queryParamMap.get('task_id');
    if (taskId === 'custom') {
      this.selectedTaskId = CUSTOM_TOPIC;
    } else if (taskId) {
      this.selectedTaskId = Number(taskId);
    } else {
      this.selectedTaskId = null;
    }
    this.loadTask();
  }

  ngOnDestroy(): void {
  }

  loadTask(): void {
    const headers = new HttpHeaders({ Authorization: 'Basic ' + localStorage.getItem('auth') });
    this.http.get<IeltsTask[]>('http://localhost:8000/ielts/tasks?module_type=WRITING', { headers }).subscribe({
      next: (tasks) => {
        this.tasks = tasks;
        if (this.selectedTaskId === CUSTOM_TOPIC) {
          this.task = null;
        } else if (!this.selectedTaskId && tasks.length) {
          this.selectedTaskId = tasks[0].id;
          this.task = tasks[0];
        } else {
          const sid = this.selectedTaskId as number | null;
          this.task = sid ? tasks.find((t) => t.id === sid) || tasks[0] || null : tasks[0] || null;
          if (this.task && sid && this.task.id !== sid) this.selectedTaskId = this.task.id;
        }
        this.durationMinutes = (this.task?.metadata?.time_limit_minutes || 40) >= 60 ? 60 : 40;
      }
    });
  }

  onDurationChange(minutes: 40 | 60): void {
    this.durationMinutes = minutes;
  }

  submitEssay(): void {
    if (!this.essayText.trim()) return;
    if (this.selectedTaskId === CUSTOM_TOPIC) {
      if (this.customQuestion.trim().length < this.minCustomQuestionLength) return;
    } else if (!this.task) {
      return;
    }
    this.loading = true;
    const headers = new HttpHeaders({ Authorization: 'Basic ' + localStorage.getItem('auth') });
    const body =
      this.selectedTaskId === CUSTOM_TOPIC
        ? {
            custom_question: this.customQuestion.trim(),
            essay_text: this.essayText,
            duration_minutes: this.durationMinutes
          }
        : {
            task_id: this.task!.id,
            essay_text: this.essayText,
            duration_minutes: this.durationMinutes
          };
    this.http.post<any>('http://localhost:8000/ielts/writing/submit', body, { headers }).subscribe({
      next: (res) => {
        this.result = {
          bandScore: res.band_score || 0,
          detailedFeedback: res.detailed_feedback || {},
          sampleAnswer: res.sample_answer || '',
          formattedFeedback: res.formatted_feedback || ''
        };
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  backToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }

  selectTask(taskId: number | typeof CUSTOM_TOPIC): void {
    this.selectedTaskId = taskId;
    if (taskId === CUSTOM_TOPIC) {
      this.task = null;
    } else {
      this.task = this.tasks.find((t) => t.id === taskId) || null;
    }
    this.result = null;
    this.essayText = '';
    if (taskId !== CUSTOM_TOPIC) {
      this.customQuestion = '';
    }
  }

  canSubmitEssay(): boolean {
    if (!this.essayText.trim() || this.loading) return false;
    if (this.selectedTaskId === CUSTOM_TOPIC) {
      return this.customQuestion.trim().length >= this.minCustomQuestionLength;
    }
    return !!this.task;
  }
}
