import { Component, ChangeDetectorRef, OnInit, AfterViewInit, ViewChild, ElementRef } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Chart from 'chart.js/auto';

@Component({
  standalone: true,
  selector: 'app-evaluator',
  imports: [CommonModule, FormsModule],
  templateUrl: './evaluator.component.html',
  styleUrls: ['./evaluator.component.css']
})
export class EvaluatorComponent implements OnInit, AfterViewInit {
  @ViewChild('progressChart') progressChartRef!: ElementRef;
  
  isRecording = false;
  private mediaRecorder!: MediaRecorder;
  private chunks: Blob[] = [];
  transcript: string = '';
  geminiResponse: any = null;
  audioBlob: Blob | null = null;
  statusMessage: string = '';
  errorMessage: string = '';
  showSearch: boolean = false;
  showNotifications: boolean = false;
  searchQuery: string = '';
  searchResults: any;
  notifications: any[] = [];
  unreadNotifications: number = 0;
  messages: any[] = [];
  newMessageReceiver: string = '';
  newMessageContent: string = '';
  userEmail: string = '';
  userRole: string = '';
  progressStats: any = {
    totalExercises: 0,
    averageScore: 0,
    bestScore: 0
  };
  currentLang: string = 'en';
  translations: any = {};
  private progressChart: any;

  constructor(
    private http: HttpClient, 
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {}

  ngOnInit() {
    this.checkAuth();
    this.loadUserData();
    this.loadTranslations();
    this.loadNotifications();
    this.loadMessages();
    this.loadProgress();
  }

  ngAfterViewInit() {
    this.initProgressChart();
  }

  checkAuth() {
    if (!localStorage.getItem('auth')) {
      this.router.navigate(['/']);
    }
  }

  loadUserData() {
    const auth = localStorage.getItem('auth');
    if (!auth) return;
    
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + auth
    });
    
    this.http.get<any>('http://localhost:8000/user/profile', { headers })
      .subscribe({
        next: (profile) => {
          this.userEmail = profile.email;
          this.userRole = profile.role;
        },
        error: (err) => {
          console.error('Error loading user data:', err);
        }
      });
  }

  loadTranslations() {
    const lang = localStorage.getItem('language') || 'en';
    this.currentLang = lang;
    
    this.http.get<any>(`http://localhost:8000/translations/${lang}`)
      .subscribe({
        next: (data) => {
          this.translations = data;
        },
        error: (err) => {
          console.error('Error loading translations:', err);
        }
      });
  }

  changeLanguage(lang: string) {
    this.currentLang = lang;
    localStorage.setItem('language', lang);
    this.loadTranslations();
  }

  loadNotifications() {
    const auth = localStorage.getItem('auth');
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + auth
    });
    
    this.http.get<any>('http://localhost:8000/notifications', { headers })
      .subscribe({
        next: (data) => {
          this.notifications = data;
          this.unreadNotifications = data.filter((n: any) => !n.is_read).length;
        },
        error: (err) => {
          console.error('Error loading notifications:', err);
        }
      });
  }

  markAsRead(notificationId: number) {
    const auth = localStorage.getItem('auth');
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + auth
    });
    
    this.http.post(`http://localhost:8000/notifications/${notificationId}/read`, {}, { headers })
      .subscribe({
        next: () => {
          this.loadNotifications();
        },
        error: (err) => {
          console.error('Error marking notification as read:', err);
        }
      });
  }

  loadMessages() {
    const auth = localStorage.getItem('auth');
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + auth
    });
    
    this.http.get<any>('http://localhost:8000/messages', { headers })
      .subscribe({
        next: (data) => {
          this.messages = data;
        },
        error: (err) => {
          console.error('Error loading messages:', err);
        }
      });
  }

  loadProgress() {
    const auth = localStorage.getItem('auth');
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + auth
    });
    
    this.http.get<any>('http://localhost:8000/progress', { headers })
      .subscribe({
        next: (data) => {
          this.calculateProgressStats(data);
          this.updateProgressChart(data);
        },
        error: (err) => {
          console.error('Error loading progress:', err);
        }
      });
  }

  calculateProgressStats(progressData: any[]) {
    this.progressStats.totalExercises = progressData.length;
    
    if (progressData.length > 0) {
      const scores = progressData
        .filter(p => p.score)
        .map(p => p.score);
      
      if (scores.length > 0) {
        const sum = scores.reduce((a, b) => a + b, 0);
        this.progressStats.averageScore = sum / scores.length;
        this.progressStats.bestScore = Math.max(...scores);
      }
    }
  }

  initProgressChart() {
    if (this.progressChartRef) {
      this.progressChart = new Chart(this.progressChartRef.nativeElement, {
        type: 'line',
        data: {
          labels: [],
          datasets: [{
            label: 'Scores',
            data: [],
            borderColor: '#4F46E5',
            backgroundColor: 'rgba(79, 70, 229, 0.1)',
            fill: true,
            tension: 0.4
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: {
              display: false
            }
          }
        }
      });
    }
  }

  updateProgressChart(progressData: any[]) {
    if (this.progressChart) {
      const sortedData = progressData
        .filter(p => p.score)
        .sort((a, b) => new Date(a.date_completed).getTime() - new Date(b.date_completed).getTime());
      
      const labels = sortedData.map(p => 
        new Date(p.date_completed).toLocaleDateString()
      );
      const scores = sortedData.map(p => p.score);
      
      this.progressChart.data.labels = labels;
      this.progressChart.data.datasets[0].data = scores;
      this.progressChart.update();
    }
  }

  toggleSearch() {
    this.showSearch = !this.showSearch;
    if (this.showSearch) {
      this.searchQuery = '';
      this.searchResults = null;
    }
  }

  toggleNotifications() {
    this.showNotifications = !this.showNotifications;
  }

  performSearch() {
    if (!this.searchQuery.trim()) {
      this.searchResults = null;
      return;
    }
    
    const auth = localStorage.getItem('auth');
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + auth
    });
    
    this.http.get<any>(`http://localhost:8000/search?query=${encodeURIComponent(this.searchQuery)}`, { headers })
      .subscribe({
        next: (data) => {
          this.searchResults = data;
        },
        error: (err) => {
          console.error('Error searching:', err);
        }
      });
  }

  sendMessageTo(email: string) {
    this.newMessageReceiver = email;
    this.showSearch = false;
  }

  sendMessage() {
    if (!this.newMessageReceiver || !this.newMessageContent.trim()) {
      return;
    }
    
    const auth = localStorage.getItem('auth');
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + auth,
      'Content-Type': 'application/x-www-form-urlencoded'
    });
    
    const body = new URLSearchParams();
    body.set('receiver_email', this.newMessageReceiver);
    body.set('content', this.newMessageContent);
    
    this.http.post('http://localhost:8000/messages', body.toString(), { headers })
      .subscribe({
        next: () => {
          this.newMessageContent = '';
          this.loadMessages();
        },
        error: (err) => {
          console.error('Error sending message:', err);
        }
      });
  }

  startRecording() {
    this.chunks = [];
    this.transcript = '';
    this.geminiResponse = null;
    this.audioBlob = null;
    this.statusMessage = this.translations['preparing_to_record'] || 'Preparing to record...';
    this.errorMessage = '';
    
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => {
          this.mediaRecorder = new MediaRecorder(stream);
          this.mediaRecorder.start();
          this.isRecording = true;
          this.statusMessage = this.translations['recording_in_progress'] || 'Recording in progress...';
          
          this.mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
              this.chunks.push(event.data);
            }
          };
          
          this.mediaRecorder.onstop = async () => {
            this.audioBlob = new Blob(this.chunks, { type: 'audio/webm' });
            this.statusMessage = this.translations['recording_complete'] || 'Recording complete. Ready to submit!';
            this.cdr.detectChanges();
          };
        })
        .catch(err => {
          this.errorMessage = 'Microphone access error: ' + err.message;
          this.statusMessage = '';
          console.error(this.errorMessage);
        });
    } else {
      this.errorMessage = 'MediaDevices API is not supported in this browser.';
      this.statusMessage = '';
      console.error(this.errorMessage);
    }
  }

  stopRecording() {
    if (this.mediaRecorder && this.isRecording) {
      this.mediaRecorder.stop();
      this.isRecording = false;
      this.mediaRecorder.stream.getTracks().forEach(track => track.stop());
    }
  }

  sendAudioToServer() {
    if (!this.audioBlob) {
      this.errorMessage = this.translations['no_audio_error'] || 'Error: no audio file!';
      console.error(this.errorMessage);
      return;
    }
    
    this.statusMessage = this.translations['analyzing_speech'] || 'Analyzing your speech...';
    this.errorMessage = '';
    
    const formData = new FormData();
    formData.append('file', this.audioBlob, 'user_audio.webm');
    
    const auth = localStorage.getItem('auth');
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + auth
    });
    
    this.http.post<any>('http://localhost:8000/upload-audio', formData, { headers })
      .subscribe({
        next: (res) => {
          console.log('Server response:', res);
          this.statusMessage = this.translations['analysis_complete'] || 'Analysis complete!';
          
          if (res.transcript) {
            this.transcript = res.transcript;
          }
          
          if (res.gemini_evaluation) {
            this.geminiResponse = res.gemini_evaluation;
            this.loadProgress(); // Обновляем прогресс после новой оценки
          }
        },
        error: (err) => {
          this.statusMessage = '';
          this.errorMessage = this.translations['analysis_error'] || 'Error analyzing speech: ' + err.message;
          console.error(this.errorMessage);
          
          if (err.status === 401) {
            this.logout();
          }
        }
      });
  }

  goToProfile() {
    this.router.navigate(['/profile']);
  }

  goToDashboard() {
    this.router.navigate(['/dashboard']);
  }

  goToAdmin() {
    this.router.navigate(['/admin']);
  }

  logout() {
    localStorage.removeItem('auth');
    localStorage.removeItem('userRole');
    this.router.navigate(['/']);
  }
}