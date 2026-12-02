import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { API_URL } from './api';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  get token(): string | null { return localStorage.getItem('auth'); }
  get role(): string | null { return localStorage.getItem('userRole'); }
  get email(): string {
    try { return atob(this.token || '').split(':')[0]; } catch { return ''; }
  }

  login(email: string, password: string): Observable<{ role: string }> {
    let token: string;
    try { token = btoa(`${email}:${password}`); } catch { return throwError(() => new HttpErrorResponse({ status: 401 })); }
    return this.http
      .get<{ role: string }>(`${API_URL}/check-auth`, { headers: { Authorization: `Basic ${token}` } })
      .pipe(tap((res) => {
        localStorage.setItem('auth', token);
        localStorage.setItem('userRole', res.role);
      }));
  }

  clear(): void {
    localStorage.removeItem('auth');
    localStorage.removeItem('userRole');
    sessionStorage.removeItem('fs.exam');
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const own = req.url.startsWith(API_URL);
  const manual = req.headers.has('Authorization');
  if (own && !manual && auth.token) req = req.clone({ setHeaders: { Authorization: `Basic ${auth.token}` } });
  return next(req).pipe(catchError((err: HttpErrorResponse) => {
    if (own && !manual && err.status === 401) {
      auth.clear();
      router.navigate(['/']);
    }
    return throwError(() => err);
  }));
};

export const signedIn: CanActivateFn = () => inject(AuthService).token ? true : inject(Router).createUrlTree(['/']);
export const isAdmin: CanActivateFn = () =>
  inject(AuthService).role === 'admin' ? true : inject(Router).createUrlTree(['/dashboard']);
