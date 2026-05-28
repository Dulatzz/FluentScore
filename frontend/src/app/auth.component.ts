import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './auth.component.html',
  styleUrls: ['./auth.component.css']
})
export class AuthComponent implements OnInit {
  username: string = '';
  password: string = '';
  loading: boolean = false;
  errorMessage: string = '';
  currentLang: string = 'en';
  translations: any = {};

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit() {
    this.loadTranslations();
    // Проверяем сохраненный язык
    const savedLang = localStorage.getItem('language');
    if (savedLang) {
      this.currentLang = savedLang;
      this.loadTranslations();
    }
  }

  loadTranslations() {
    this.http.get<any>(`http://localhost:8000/translations/${this.currentLang}`)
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

  onSubmit() {
    this.loading = true;
    this.errorMessage = '';
    
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + btoa(this.username + ':' + this.password)
    });

    this.http.get<any>('http://localhost:8000/check-auth', { headers })
      .subscribe({
        next: (response) => {
          this.loading = false;
          localStorage.setItem('auth', btoa(this.username + ':' + this.password));
          localStorage.setItem('userRole', response.role);
          this.router.navigate(['/dashboard']);
        },
        error: (error) => {
          this.loading = false;
          this.errorMessage = this.translations['invalid_credentials'] || 'Invalid username or password';
          console.error('Authentication error:', error);
        }
      });
  }
}