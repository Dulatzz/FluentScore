import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { FormsModule } from '@angular/forms';

type Mode = 'practice' | 'exam';
type ModuleType = 'READING' | 'LISTENING';

@Component({
  standalone: true,
  selector: 'app-dashboard',
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent {
  selectedMode: Mode = 'practice';
  selectedTests: Record<ModuleType, number | null> = { READING: null, LISTENING: null };
  testsByModule: Record<ModuleType, Array<{ id: number; title: string; attempted: boolean }>> = {
    READING: [],
    LISTENING: []
  };
  modules = [
    { title: 'Speaking', route: '/evaluator', description: 'Record and receive Gemini IELTS speaking feedback.' },
    { title: 'Listening', route: '/listening', description: 'Listen once, answer questions, and get a band estimate.' },
    { title: 'Reading', route: '/reading', description: 'Read passage, complete questions, and auto-check answers.' },
    { title: 'Writing', route: '/writing', description: 'Write essay under timer and receive band scoring.' }
  ];

  constructor(private router: Router, private http: HttpClient) {
    this.loadTaskStatuses('READING');
    this.loadTaskStatuses('LISTENING');
  }

  private authHeaders(): HttpHeaders {
    return new HttpHeaders({ Authorization: 'Basic ' + localStorage.getItem('auth') });
  }

  loadTaskStatuses(moduleType: ModuleType): void {
    this.http.get<Array<{ id: number; title: string; attempted: boolean }>>(
      `http://localhost:8000/ielts/tasks/status?module_type=${moduleType}`,
      { headers: this.authHeaders() }
    ).subscribe({
      next: (tests) => {
        this.testsByModule[moduleType] = tests;
        if (!this.selectedTests[moduleType] && tests.length > 0) this.selectedTests[moduleType] = tests[0].id;
      }
    });
  }

  setMode(mode: Mode): void {
    this.selectedMode = mode;
  }

  openModule(route: string): void {
    const moduleType = route === '/reading' ? 'READING' : route === '/listening' ? 'LISTENING' : null;
    const taskId = moduleType ? this.selectedTests[moduleType] : null;
    this.router.navigate([route], { queryParams: { mode: this.selectedMode, task_id: taskId || undefined } });
  }

  logout(): void {
    localStorage.removeItem('auth');
    localStorage.removeItem('userRole');
    this.router.navigate(['/']);
  }
}
