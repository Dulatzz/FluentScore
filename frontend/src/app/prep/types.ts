/** A string in English, Russian and Kazakh. */
export type L = readonly [en: string, ru: string, kk: string];
export type Level = 'B1' | 'B2' | 'C1';

/** `choose`: pick an option. `order`: items are listed in the right order and shown shuffled. `spot`: tap the part with the mistake. */
export type Exercise =
  | { kind: 'choose'; text: string; options: string[]; answer: number; why: L }
  | { kind: 'order'; items: string[]; why: L }
  | { kind: 'spot'; parts: string[]; answer: number; why: L };

export interface Rule {
  id: string;
  skill: 'writing' | 'reading';
  minutes: number;
  title: L;
  lead: L;
  points: L[];
  pairs: { weak: string; strong: string; why: L }[];
  exercises: Exercise[];
}

/** Keys are the words exactly as they appear in the text. */
export type Glossary = Record<string, L>;

export type TextQuestion =
  | { kind: 'tfng'; q: string; answer: 'TRUE' | 'FALSE' | 'NOT GIVEN' }
  | { kind: 'mcq'; q: string; options: string[]; answer: number }
  | { kind: 'gap'; q: string; answer: string };

export interface ReadingText {
  id: string;
  level: Level;
  title: string;
  about: L;
  paragraphs: string[];
  glossary: Glossary;
  questions: TextQuestion[];
}

export interface Story {
  id: string;
  level: Level;
  title: string;
  about: L;
  paragraphs: string[];
  glossary: Glossary;
  /** Questions for talking about the story in Speaking. */
  talk: string[];
}

export const countWords = (paragraphs: string[]): number => paragraphs.join(' ').split(/\s+/).length;
