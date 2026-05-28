import { Component, OnInit } from '@angular/core';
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
  question_type: string;
  question_order: number;
}

interface ReadingTask {
  id: number;
  title: string;
  content: string;
  questions: TaskQuestion[];
}

@Component({
  standalone: true,
  selector: 'app-reading',
  imports: [CommonModule, FormsModule, LayoutComponent, ProgressBarComponent, ResultCardComponent],
  templateUrl: './reading.component.html',
  styleUrls: ['./reading.component.css']
})
export class ReadingComponent implements OnInit {
  task: ReadingTask | null = null;
  tests: Array<{ id: number; title: string; attempted: boolean }> = [];
  selectedTaskId: number | null = null;
  answers: Record<number, string> = {};
  result: any = null;
  reviewAnswers: Array<{ question_text: string; correct_answer: string }> = [];
  showReview = false;
  mode = 'practice';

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
      'http://localhost:8000/ielts/tasks/status?module_type=READING',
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
    this.showReview = false;
    this.reviewAnswers = [];
    this.answers = {};
    this.http.get<ReadingTask>(`http://localhost:8000/ielts/tasks/${this.selectedTaskId}`, { headers: this.authHeaders() }).subscribe({
      next: (task) => this.task = task
    });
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
