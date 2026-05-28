import { Routes } from '@angular/router';
import { AuthComponent } from './auth.component';
import { EvaluatorComponent } from './evaluator.component';
import { ProfileComponent } from './profile.component';
import { AdminComponent } from './admin.component';
import { DashboardComponent } from './dashboard.component';
import { WritingComponent } from './writing.component';
import { ReadingComponent } from './reading.component';
import { ListeningComponent } from './listening.component';

export const routes: Routes = [
  { path: '', component: AuthComponent },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'evaluator', component: EvaluatorComponent },
  { path: 'speaking', redirectTo: 'evaluator' },
  { path: 'writing', component: WritingComponent },
  { path: 'reading', component: ReadingComponent },
  { path: 'listening', component: ListeningComponent },
  { path: 'profile', component: ProfileComponent },
  { path: 'admin', component: AdminComponent },
  { path: '**', redirectTo: '' }
];