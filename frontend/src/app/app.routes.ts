import { Routes } from '@angular/router';
import { isAdmin, signedIn } from './core/auth';

export const routes: Routes = [
  { path: '', pathMatch: 'full', loadComponent: () => import('./auth.component').then((m) => m.AuthComponent) },
  { path: 'privacy', title: 'Privacy · FluentScore', loadComponent: () => import('./privacy.component').then((m) => m.PrivacyComponent) },
  { path: 'welcome', canActivate: [signedIn], loadComponent: () => import('./welcome.component').then((m) => m.WelcomeComponent) },
  {
    path: '',
    canActivate: [signedIn],
    loadComponent: () => import('./shell/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: 'dashboard', loadComponent: () => import('./dashboard.component').then((m) => m.DashboardComponent) },
      { path: 'evaluator', loadComponent: () => import('./evaluator.component').then((m) => m.EvaluatorComponent) },
      { path: 'speaking', redirectTo: 'evaluator' },
      { path: 'writing', loadComponent: () => import('./writing.component').then((m) => m.WritingComponent) },
      { path: 'reading', loadComponent: () => import('./reading.component').then((m) => m.ReadingComponent) },
      { path: 'listening', loadComponent: () => import('./listening.component').then((m) => m.ListeningComponent) },
      { path: 'prep', loadComponent: () => import('./prep/prep.component').then((m) => m.PrepComponent) },
      { path: 'prep/rules/:id', loadComponent: () => import('./prep/rule.component').then((m) => m.RuleComponent) },
      { path: 'prep/texts/:id', loadComponent: () => import('./prep/text.component').then((m) => m.TextComponent) },
      { path: 'prep/stories/:id', loadComponent: () => import('./prep/story.component').then((m) => m.StoryComponent) },
      { path: 'profile', loadComponent: () => import('./profile.component').then((m) => m.ProfileComponent) },
      { path: 'admin', canActivate: [isAdmin], loadComponent: () => import('./admin.component').then((m) => m.AdminComponent) }
    ]
  },
  { path: '**', redirectTo: '' }
];
