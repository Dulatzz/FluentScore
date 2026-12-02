import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SOURCE_URL } from './core/api';
import { I18n, LANGS } from './core/i18n';

type Block = { h: string; p: string[] };
const UPDATED = '2026-12-02';
const CONTACT = 'dulatkopbergen@gmail.com';

/** Plain-language privacy notice. The same text is in PRIVACY.md in the repository. */
const TEXT: Record<'en' | 'ru' | 'kk', { title: string; lead: string; blocks: Block[] }> = {
  en: {
    title: 'Privacy', lead: 'FluentScore Open is free and open-source software. This page explains, in plain words, what this copy of it stores about you and why.',
    blocks: [
      { h: 'What we store', p: ['Your email, your name if you give one, and a protected (hashed) password.', 'Your answers, bands and the text of essays and transcripts, so you can see your progress.', 'Your choices: whether AI assessment is on, the date you agreed to it, the date you accepted these terms.'] },
      { h: 'What we never store', p: ['Voice recordings. A recording is converted, sent for assessment if you allowed it, and deleted straight away.', 'Location, contacts, advertising identifiers or tracking cookies. There is no advertising and no analytics.'] },
      { h: 'AI assessment and Google', p: ['AI assessment is off until you switch it on. Without it every task, the exam and Study still work.', 'When it is on, the recording or essay you send for assessment goes to Google Gemini, which returns the bands and comments. If the copy you use runs on the free Google tier, Google may use this content to improve its products.', 'The band is an estimate for practice, not an official IELTS result. If it looks wrong, report it from the result: a person checks every report.', 'You can switch AI assessment off at any time in Profile. Results already received stay until you delete them.'] },
      { h: 'In your browser', p: ['The browser keeps your sign-in, language, theme and unsent drafts. Signing out removes the sign-in.'] },
      { h: 'Your rights', p: ['Download everything stored about you as a file: Profile, My data.', 'Delete your account and all your data at once: Profile, Delete account. It cannot be undone.', 'Ask a question or make a complaint: write to ' + CONTACT + '.'] },
      { h: 'Who is responsible', p: ['This copy is run by the FluentScore team in Almaty, Kazakhstan, under the Law of the Republic of Kazakhstan "On personal data and their protection". If you are under 16, use FluentScore together with a parent or guardian.', 'Anyone can run their own copy of the open code; then that operator is responsible for the data of its users.'] }
    ]
  },
  ru: {
    title: 'Приватность', lead: 'FluentScore Open — бесплатная программа с открытым кодом. Здесь простыми словами сказано, что эта копия хранит о тебе и зачем.',
    blocks: [
      { h: 'Что мы храним', p: ['Почту, имя, если ты его указал, и пароль в защищённом (захешированном) виде.', 'Твои ответы, баллы, тексты эссе и расшифровки, чтобы был виден прогресс.', 'Твои решения: включён ли AI-разбор, когда ты на него согласился, когда принял эти правила.'] },
      { h: 'Что мы не храним никогда', p: ['Записи голоса. Запись перекодируется, отправляется на разбор, если ты это разрешил, и сразу удаляется.', 'Местоположение, контакты, рекламные идентификаторы и следящие cookie. Рекламы и аналитики нет.'] },
      { h: 'AI-разбор и Google', p: ['AI-разбор выключен, пока ты сам его не включишь. Без него работают все задания, экзамен и «Подготовка».', 'Когда он включён, запись или эссе, которые ты отправляешь на разбор, уходят в Google Gemini, и он возвращает баллы и комментарии. Если копия работает на бесплатном тарифе Google, Google может использовать эти данные для улучшения своих продуктов.', 'Балл — ориентир для тренировки, а не официальный результат IELTS. Если он кажется неверным, сообщи об этом прямо из результата: каждое сообщение проверяет человек.', 'Выключить AI-разбор можно в любой момент в профиле. Уже полученные результаты остаются, пока ты их не удалишь.'] },
      { h: 'В твоём браузере', p: ['Браузер хранит вход, язык, тему и неотправленные черновики. При выходе вход удаляется.'] },
      { h: 'Твои права', p: ['Скачать всё, что о тебе хранится, одним файлом: Профиль, «Мои данные».', 'Удалить аккаунт и все данные сразу: Профиль, «Удалить аккаунт». Отменить это нельзя.', 'Задать вопрос или пожаловаться: ' + CONTACT + '.'] },
      { h: 'Кто отвечает', p: ['Эту копию ведёт команда FluentScore, Алматы, Казахстан, по Закону Республики Казахстан «О персональных данных и их защите». Если тебе меньше 16 лет, пользуйся FluentScore вместе с родителем или опекуном.', 'Любой может запустить свою копию открытого кода; тогда за данные её пользователей отвечает тот, кто её запустил.'] }
    ]
  },
  kk: {
    title: 'Құпиялылық', lead: 'FluentScore Open — ашық кодты тегін бағдарлама. Мұнда бұл көшірме сен туралы не сақтайтыны және неге сақтайтыны қарапайым тілмен айтылған.',
    blocks: [
      { h: 'Не сақтаймыз', p: ['Поштаңды, атыңды (егер көрсетсең) және қорғалған (хэштелген) құпиясөзді.', 'Прогресті көру үшін жауаптарыңды, балдарыңды, эссе мен мәтіндерді.', 'Шешімдеріңді: AI-талдау қосулы ма, оған қашан келістің, бұл ережелерді қашан қабылдадың.'] },
      { h: 'Ешқашан сақтамаймыз', p: ['Дауыс жазбаларын. Жазба түрлендіріледі, рұқсат берсең талдауға жіберіледі де, бірден жойылады.', 'Орналасқан жеріңді, контактілерді, жарнама идентификаторларын және бақылау cookie-лерін. Жарнама да, аналитика да жоқ.'] },
      { h: 'AI-талдау және Google', p: ['AI-талдауды өзің қоспайынша, ол өшірулі тұрады. Онсыз барлық тапсырма, емтихан және «Дайындық» жұмыс істейді.', 'Қосулы болса, талдауға жіберген жазбаң немесе эссең Google Gemini-ге кетеді, ол балл мен түсініктеме қайтарады. Көшірме Google-дың тегін тарифінде жұмыс істесе, Google бұл деректерді өз өнімдерін жақсарту үшін қолдануы мүмкін.', 'Балл — жаттығуға арналған бағдар, IELTS-тің ресми нәтижесі емес. Қате сияқты болса, нәтиженің өзінен хабарла: әр хабарламаны адам тексереді.', 'AI-талдауды профильде кез келген уақытта өшіруге болады. Алынған нәтижелер өзің жоймайынша сақталады.'] },
      { h: 'Браузеріңде', p: ['Браузер кіруді, тілді, тақырыпты және жіберілмеген жобаларды сақтайды. Шыққанда кіру жойылады.'] },
      { h: 'Сенің құқықтарың', p: ['Сен туралы сақталғанның бәрін бір файлмен жүктеп алу: Профиль, «Менің деректерім».', 'Аккаунт пен барлық деректі бірден жою: Профиль, «Аккаунтты жою». Мұны қайтару мүмкін емес.', 'Сұрақ қою немесе шағымдану: ' + CONTACT + '.'] },
      { h: 'Кім жауап береді', p: ['Бұл көшірмені FluentScore командасы жүргізеді, Алматы, Қазақстан, Қазақстан Республикасының «Дербес деректер және оларды қорғау туралы» Заңы бойынша. 16 жасқа толмасаң, FluentScore-ды ата-анаңмен немесе қамқоршыңмен бірге қолдан.', 'Ашық кодтың өз көшірмесін кез келген адам іске қоса алады; онда оның пайдаланушыларының деректеріне сол көшірмені іске қосқан адам жауап береді.'] }
    ]
  }
};

@Component({
  selector: 'app-privacy',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="page doc">
      <div class="row top"><a routerLink="/dashboard" class="brand"><img src="mark.svg" width="28" height="28" alt="" />FluentScore</a><span class="grow"></span>
        <div class="seg" role="group" [attr.aria-label]="i18n.t('language')">@for (l of langs; track l) { <button type="button" [attr.aria-pressed]="i18n.lang() === l" (click)="i18n.set(l)">{{ l.toUpperCase() }}</button> }</div></div>
      <h1>{{ text().title }}</h1>
      <p class="lead">{{ text().lead }}</p>
      @for (b of text().blocks; track b.h) { <section><h2>{{ b.h }}</h2>@for (p of b.p; track $index) { <p>{{ p }}</p> }</section> }
      <p class="small muted">{{ updated }} · <a [href]="source" target="_blank" rel="noopener">{{ i18n.t('source_code') }}</a> · AGPL-3.0</p>
    </main>
  `,
  styles: `
    .doc { max-width: 760px; display: grid; gap: 22px; }
    .top { margin-bottom: 8px; } .brand { display: flex; align-items: center; gap: 10px; color: var(--ink); text-decoration: none; font-weight: 600; font-size: 18px; }
    .lead { font-size: 19px; color: var(--ink-2); }
    section { display: grid; gap: 8px; } section p { max-width: 68ch; color: var(--ink-2); }
  `
})
export class PrivacyComponent {
  readonly i18n = inject(I18n);
  readonly langs = LANGS;
  readonly source = SOURCE_URL;
  readonly updated = UPDATED;
  readonly text = computed(() => TEXT[this.i18n.lang()]);
}
