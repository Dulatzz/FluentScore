import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export const API_URL = 'http://localhost:8000';
/** Where the source code of this copy lives (AGPL-3.0, section 13). Change it if you run a modified copy. */
export const SOURCE_URL = 'https://github.com/Dulatzz/FluentScore';

export type Skill = 'speaking' | 'listening' | 'reading' | 'writing';
export const SKILLS: Skill[] = ['speaking', 'listening', 'reading', 'writing'];
export const SKILL_ROUTE: Record<Skill, string> = {
  speaking: '/evaluator', listening: '/listening', reading: '/reading', writing: '/writing'
};

export interface Profile {
  email: string; full_name: string | null; role: string; date_joined: string;
  subscription_status: string | null; subscription_start: string | null; subscription_end: string | null;
}
export interface ProgressItem {
  progress_id: number; exercise_type: string; score: number | null;
  duration_minutes: number | null; date_completed: string; feedback: string | null;
}
export interface ChartData {
  type: 'line' | 'bar' | 'stack' | 'table'; unit: string; caption: string; x: string[];
  series?: { name: string; values: number[] }[]; rows?: { name: string; values: string[] }[];
}
export interface TaskMeta { time_limit_minutes?: number; passage?: number; section?: number; instructions?: string; task?: 1 | 2; chart?: ChartData; }
export interface TaskStatus { id: number; title: string; type: string; attempted: boolean; metadata?: TaskMeta; }
export interface Question { id: number; question_text: string; question_type: string; question_order: number; }
export interface Task {
  id: number; type: string; title: string; content: string; audio_url: string | null;
  metadata?: TaskMeta; questions: Question[];
}
export interface AnswerDetail {
  question_id: number; question_text: string; your_answer: string; correct_answer: string; is_correct: boolean;
}
export interface ObjectiveResult {
  attempt_id: number; raw_correct: number; total_questions: number;
  scaled_correct_out_of_40: number; band_score: number; details: AnswerDetail[];
}
export interface WritingResult {
  attempt_id: number; progress_id?: number; band_score: number; detailed_feedback: Record<string, string>;
  sample_answer: string; formatted_feedback: string;
}
export interface ExamWritingResult { progress_id?: number; band_score: number; parts: (WritingResult & { task: 1 | 2; task_id: number })[]; }
export const SPEAKING_CRITERIA = ['fluency', 'lexical', 'grammar', 'pronunciation'] as const;
export type SpeakingCriterion = typeof SPEAKING_CRITERIA[number];
export interface SpeakingReport {
  progress_id?: number; overall: number; seconds: number; transcript: string; strength: string; improved: string;
  criteria: Record<SpeakingCriterion, { band: number; comment: string; tip: string }>;
  corrections: { said: string; better: string; why: string; kind: 'grammar' | 'vocabulary' | 'pronunciation' | 'fluency' }[];
}
export interface Notice { notification_id: number; title: string; content: string; is_read: boolean; created_at: string; }
export interface Message {
  message_id: number; sender_email: string; receiver_email: string; content: string; created_at: string; is_read: boolean;
}
export interface SearchResult {
  users: { user_id: number; email: string; full_name: string | null }[];
  messages: { message_id: number; content: string; created_at: string }[];
  progress: { progress_id: number; exercise_type: string; score: number | null; date_completed: string }[];
}
export interface AdminUser {
  user_id: number; email: string; full_name: string | null; subscription_status: string; role: string; date_joined: string;
}

export interface MySettings {
  ai_consent: boolean; ai_consent_at: string | null; terms_accepted: boolean; terms_version: string; onboarded: boolean;
}
export interface AiFeedbackItem {
  id: number; email: string; type: string | null; score: number | null; reason: string; status: 'new' | 'done'; created_at: string;
}

const form = (values: Record<string, string>) => new URLSearchParams(values).toString();
const FORM_HEADERS = { 'Content-Type': 'application/x-www-form-urlencoded' };

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private get<T>(path: string): Observable<T> { return this.http.get<T>(API_URL + path); }

  register(body: { email: string; password: string; full_name: string; accept_terms: boolean }) {
    return this.http.post<{ email: string }>(`${API_URL}/auth/register`, body);
  }
  profile() { return this.get<Profile>('/user/profile'); }
  mySettings() { return this.get<MySettings>('/me/settings'); }
  saveSettings(patch: { ai_consent?: boolean; onboarded?: boolean }) { return this.http.put<MySettings>(`${API_URL}/me/settings`, patch); }
  exportMe() { return this.http.get(`${API_URL}/me/export`, { responseType: 'blob' }); }
  deleteMe(password: string) { return this.http.post<{ deleted: boolean }>(`${API_URL}/me/delete`, { password }); }
  aiFeedback(progress_id: number | null, reason: string) { return this.http.post(`${API_URL}/me/ai-feedback`, { progress_id, reason }); }
  progress() { return this.get<ProgressItem[]>('/progress'); }
  translations(lang: string) { return this.get<Record<string, string | null>>(`/translations/${lang}`); }

  statuses(skill: Skill) { return this.get<TaskStatus[]>(`/ielts/tasks/status?module_type=${skill.toUpperCase()}`); }
  tasks(skill: Skill) { return this.get<Task[]>(`/ielts/tasks?module_type=${skill.toUpperCase()}`); }
  task(id: number) { return this.get<Task>(`/ielts/tasks/${id}`); }
  submitAnswers(id: number, answers: { question_id: number; answer: string }[]) {
    return this.http.post<ObjectiveResult>(`${API_URL}/ielts/tasks/${id}/submit`, { answers });
  }
  submitExam(skill: 'reading' | 'listening', parts: { task_id: number; answers: { question_id: number; answer: string }[] }[]) {
    return this.http.post<ObjectiveResult>(`${API_URL}/ielts/exam/${skill}`, { parts });
  }
  submitExamWriting(body: { task1: { task_id: number; essay_text: string }; task2: { task_id: number; essay_text: string } }) {
    return this.http.post<ExamWritingResult>(`${API_URL}/ielts/exam/writing`, body);
  }
  submitEssay(body: { task_id?: number; custom_question?: string; essay_text: string; duration_minutes: number }) {
    return this.http.post<WritingResult>(`${API_URL}/ielts/writing/submit`, body);
  }
  speakingReady() { return this.get<{ ready: boolean; consent: boolean }>('/ielts/speaking/status'); }
  submitSpeech(audio: Blob, info: { part: number; topic: string; questions: string[]; lang: string }) {
    const data = new FormData();
    data.append('file', audio, 'answer');
    data.append('part', String(info.part));
    data.append('topic', info.topic);
    data.append('questions', JSON.stringify(info.questions));
    data.append('lang', info.lang);
    return this.http.post<SpeakingReport>(`${API_URL}/ielts/speaking/evaluate`, data);
  }

  notices() { return this.get<Notice[]>('/notifications'); }
  readNotice(id: number) { return this.http.post(`${API_URL}/notifications/${id}/read`, {}); }
  messages() { return this.get<Message[]>('/messages'); }
  sendMessage(to: string, content: string) {
    return this.http.post(`${API_URL}/messages`, form({ receiver_email: to, content }), { headers: FORM_HEADERS });
  }
  search(q: string) { return this.get<SearchResult>(`/search?query=${encodeURIComponent(q)}`); }

  users() { return this.get<AdminUser[]>('/admin/users'); }
  updateUser(u: AdminUser) {
    const values: Record<string, string> = {};
    if (u.full_name) values['full_name'] = u.full_name;
    if (u.subscription_status) values['subscription_status'] = u.subscription_status;
    if (u.role) values['role'] = u.role;
    return this.http.post(`${API_URL}/admin/users/${u.user_id}`, form(values), { headers: FORM_HEADERS });
  }
  deleteUser(id: number) { return this.http.delete(`${API_URL}/admin/users/${id}`); }
  adminAiFeedback() { return this.get<AiFeedbackItem[]>('/admin/ai-feedback'); }
  aiFeedbackDone(id: number) { return this.http.post(`${API_URL}/admin/ai-feedback/${id}/done`, {}); }
}
