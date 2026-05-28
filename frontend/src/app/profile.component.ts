import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';

@Component({
  standalone: true,
  selector: 'app-profile',
  imports: [CommonModule],
  template: `
    <div class="profile-container">
      <header class="header">
        <h1>My Profile</h1>
        <div class="header-actions">
          <button class="back-btn" (click)="goBack()">← Back</button>
          <button class="logout-btn" (click)="logout()">Logout</button>
        </div>
      </header>

      <div class="content" *ngIf="!loading && profile; else loadingState">
        <div class="profile-wrapper">
          <div class="avatar-card">
            <div class="avatar">
              <svg width="100" height="100" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="#4F46E5" stroke-width="2"/>
                <circle cx="12" cy="9" r="3" fill="#4F46E5"/>
                <path d="M5 19C5.8 15.5 8.5 14 12 14C15.5 14 18.2 15.5 19 19" stroke="#4F46E5" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
            <h2>{{ profile.full_name || 'Unnamed User' }}</h2>
            <p class="email">{{ profile.email }}</p>
          </div>

          <div class="info-sections">

            <div class="info-card">
              <h3>Account Details</h3>
              <div class="info-item">
                <span class="label">Email</span>
                <span class="value">{{ profile.email }}</span>
              </div>
              <div class="info-item">
                <span class="label">Full Name</span>
                <span class="value">{{ profile.full_name || 'Not specified' }}</span>
              </div>
              <div class="info-item">
                <span class="label">Joined</span>
                <span class="value">{{ profile.date_joined | date:'medium' }}</span>
              </div>
            </div>

            <div class="info-card">
              <h3>Subscription</h3>
              <div class="info-item">
                <span class="label">Status</span>
                <span class="value">{{ profile.subscription_status || 'Free' }}</span>
              </div>
              <div class="info-item" *ngIf="profile.subscription_start">
                <span class="label">Started</span>
                <span class="value">{{ profile.subscription_start | date:'medium' }}</span>
              </div>
              <div class="info-item" *ngIf="profile.subscription_end">
                <span class="label">Expires</span>
                <span class="value">{{ profile.subscription_end | date:'medium' }}</span>
              </div>
            </div>

          </div>
        </div>
      </div>

      <ng-template #loadingState>
        <div class="loading">
          <div class="spinner"></div>
          <p>Loading your profile...</p>
        </div>
      </ng-template>
    </div>
  `,
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {
  profile: any;
  loading = true;

  constructor(private http: HttpClient, private router: Router) {}

  ngOnInit() {
    this.loadProfile();
  }

  loadProfile() {
    const auth = localStorage.getItem('auth');
    if (!auth) {
      this.router.navigate(['/']);
      return;
    }

    const headers = new HttpHeaders({ 'Authorization': 'Basic ' + auth });

    this.http.get('http://localhost:8000/user/profile', { headers })
      .subscribe({
        next: (data) => {
          this.profile = data;
          this.loading = false;
        },
        error: (err) => {
          this.loading = false;
          if (err.status === 401) this.router.navigate(['/']);
        }
      });
  }

  goBack() {
    this.router.navigate(['/dashboard']);
  }

  logout() {
    localStorage.removeItem('auth');
    this.router.navigate(['/']);
  }
}
