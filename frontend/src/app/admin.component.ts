import { Component, OnInit, ViewChild, ElementRef, AfterViewInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import Chart from 'chart.js/auto';

@Component({
  standalone: true,
  selector: 'app-admin',
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent implements OnInit, AfterViewInit {
  @ViewChild('usersChart') usersChartRef!: ElementRef;
  @ViewChild('activityChart') activityChartRef!: ElementRef;
  
  activeTab: string = 'users';
  users: any[] = [];
  filteredUsers: any[] = [];
  userSearchQuery: string = '';
  stats: any = {
    totalUsers: 0,
    activeUsers: 0,
    premiumUsers: 0,
    totalExercises: 0
  };
  translationsList: any[] = [];
  newTranslationKey: string = '';
  settings: any = {
    maxFileSize: 10,
    defaultLanguage: 'en',
    enableRegistration: true
  };
  currentLang: string = 'en';
  translations: any = {};
  private usersChart: any;
  private activityChart: any;

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit() {
    this.checkAdminAccess();
    this.loadTranslations();
    this.loadUsers();
    this.loadStats();
    this.loadTranslationsList();
  }

  ngAfterViewInit() {
    setTimeout(() => {
      this.initCharts();
    }, 1000);
  }

  checkAdminAccess() {
    const auth = localStorage.getItem('auth');
    const userRole = localStorage.getItem('userRole');
    
    if (!auth || userRole !== 'admin') {
      this.router.navigate(['/evaluator']);
    }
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

  loadUsers() {
    const auth = localStorage.getItem('auth');
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + auth
    });
    
    this.http.get<any[]>('http://localhost:8000/admin/users', { headers })
      .subscribe({
        next: (data) => {
          this.users = data;
          this.filteredUsers = [...data];
          this.updateStats();
        },
        error: (err) => {
          console.error('Error loading users:', err);
          if (err.status === 403) {
            this.router.navigate(['/evaluator']);
          }
        }
      });
  }

  filterUsers() {
    if (!this.userSearchQuery.trim()) {
      this.filteredUsers = [...this.users];
      return;
    }
    
    const query = this.userSearchQuery.toLowerCase();
    this.filteredUsers = this.users.filter(user =>
      user.email.toLowerCase().includes(query) ||
      (user.full_name && user.full_name.toLowerCase().includes(query)) ||
      user.role.toLowerCase().includes(query)
    );
  }

  updateUser(user: any) {
    const auth = localStorage.getItem('auth');
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + auth,
      'Content-Type': 'application/x-www-form-urlencoded'
    });
    
    const body = new URLSearchParams();
    if (user.full_name) body.set('full_name', user.full_name);
    if (user.subscription_status) body.set('subscription_status', user.subscription_status);
    if (user.role) body.set('role', user.role);
    
    this.http.post(`http://localhost:8000/admin/users/${user.user_id}`, body.toString(), { headers })
      .subscribe({
        next: () => {
          console.log('User updated successfully');
        },
        error: (err) => {
          console.error('Error updating user:', err);
        }
      });
  }

  deleteUser(userId: number) {
    if (!confirm(this.translations['confirm_delete'] || 'Are you sure you want to delete this user?')) {
      return;
    }
    
    const auth = localStorage.getItem('auth');
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + auth
    });
    
    this.http.delete(`http://localhost:8000/admin/users/${userId}`, { headers })
      .subscribe({
        next: () => {
          this.loadUsers();
        },
        error: (err) => {
          console.error('Error deleting user:', err);
        }
      });
  }

  loadStats() {
    // В реальном приложении здесь будет API для статистики
    // Пока используем примерные данные
    this.stats = {
      totalUsers: this.users.length,
      activeUsers: Math.floor(this.users.length * 0.7),
      premiumUsers: this.users.filter(u => u.subscription_status === 'premium').length,
      totalExercises: 150
    };
  }

  updateStats() {
    this.stats.totalUsers = this.users.length;
    this.stats.premiumUsers = this.users.filter(u => u.subscription_status === 'premium').length;
  }

  loadTranslationsList() {
    // В реальном приложении здесь будет API для загрузки переводов
    // Пока используем статические данные
    this.translationsList = [
      { key: 'welcome', en: 'Welcome', ru: 'Добро пожаловать', kk: 'Қош келдіңіз' },
      { key: 'login', en: 'Login', ru: 'Вход', kk: 'Кіру' },
      { key: 'logout', en: 'Logout', ru: 'Выход', kk: 'Шығу' },
      { key: 'profile', en: 'Profile', ru: 'Профиль', kk: 'Профиль' },
      { key: 'search', en: 'Search', ru: 'Поиск', kk: 'Іздеу' }
    ];
  }

  saveTranslation(translation: any) {
    // В реальном приложении здесь будет API для сохранения переводов
    console.log('Saving translation:', translation);
    alert(this.translations['translation_saved'] || 'Translation saved!');
  }

  addTranslation() {
    if (!this.newTranslationKey.trim()) {
      return;
    }
    
    this.translationsList.push({
      key: this.newTranslationKey,
      en: '',
      ru: '',
      kk: ''
    });
    
    this.newTranslationKey = '';
  }

  saveSettings() {
    // В реальном приложении здесь будет API для сохранения настроек
    console.log('Saving settings:', this.settings);
    alert(this.translations['settings_saved'] || 'Settings saved!');
  }

  initCharts() {
    if (this.usersChartRef) {
      this.usersChart = new Chart(this.usersChartRef.nativeElement, {
        type: 'doughnut',
        data: {
          labels: ['Free', 'Premium', 'Admins'],
          datasets: [{
            data: [
              this.users.filter(u => u.subscription_status !== 'premium').length,
              this.users.filter(u => u.subscription_status === 'premium').length,
              this.users.filter(u => u.role === 'admin').length
            ],
            backgroundColor: [
              '#e2e8f0',
              '#4f46e5',
              '#10b981'
            ]
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: {
              position: 'bottom'
            }
          }
        }
      });
    }
    
    if (this.activityChartRef) {
      this.activityChart = new Chart(this.activityChartRef.nativeElement, {
        type: 'bar',
        data: {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
          datasets: [{
            label: 'Active Users',
            data: [65, 59, 80, 81, 56, 55],
            backgroundColor: '#4f46e5'
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: {
              display: false
            }
          },
          scales: {
            y: {
              beginAtZero: true
            }
          }
        }
      });
    }
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }

  logout() {
    localStorage.removeItem('auth');
    localStorage.removeItem('userRole');
    this.router.navigate(['/']);
  }
}