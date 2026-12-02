import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api';
import { DICT, Key } from './dict';

export type Lang = 'en' | 'ru' | 'kk';
export const LANGS: Lang[] = ['en', 'ru', 'kk'];
const INDEX: Record<Lang, 0 | 1 | 2> = { en: 0, ru: 1, kk: 2 };
const LOCALE: Record<Lang, string> = { en: 'en-GB', ru: 'ru-RU', kk: 'kk-KZ' };

const initial = (): Lang => {
  const saved = localStorage.getItem('language') as Lang | null;
  if (saved && LANGS.includes(saved)) return saved;
  const nav = navigator.language.slice(0, 2) as Lang;
  return LANGS.includes(nav) ? nav : 'en';
};

@Injectable({ providedIn: 'root' })
export class I18n {
  private api = inject(ApiService);
  readonly lang = signal<Lang>(initial());
  readonly locale = computed(() => LOCALE[this.lang()]);
  /** Strings from the database win over the built-in ones. */
  private remote = signal<Record<string, string | null>>({});

  constructor() { this.apply(); }

  set(lang: Lang): void {
    this.lang.set(lang);
    localStorage.setItem('language', lang);
    this.apply();
  }
  /** Looks up a string; `{name}` placeholders come from params, `a|b|c` picks a plural form by params.n. */
  t = (key: Key, params?: Record<string, string | number>): string => {
    let s: string = this.remote()[key] || DICT[key][INDEX[this.lang()]];
    if (s.includes('|')) {
      const forms = s.split('|');
      s = forms[this.plural(Number(params?.['n'] ?? 0))] ?? forms[0];
    }
    for (const [k, v] of Object.entries(params ?? {})) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
  /** Picks the current language from an [en, ru, kk] triple. */
  pick = (l: readonly [string, string, string]): string => l[INDEX[this.lang()]];
  date(value: string | Date | null, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }): string {
    if (!value) return '';
    const d = new Date(value);
    return isNaN(d.getTime()) ? '' : new Intl.DateTimeFormat(this.locale(), opts).format(d);
  }
  private plural(n: number): number {
    if (this.lang() === 'kk') return 0;
    if (this.lang() === 'en') return n === 1 ? 0 : 1;
    const m10 = n % 10, m100 = n % 100;
    return m10 === 1 && m100 !== 11 ? 0 : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 1 : 2;
  }
  private apply(): void {
    const lang = this.lang();
    document.documentElement.lang = lang;
    this.api.translations(lang).subscribe({
      next: (d) => { if (lang === this.lang()) this.remote.set(d ?? {}); },
      error: () => this.remote.set({})
    });
  }
}
