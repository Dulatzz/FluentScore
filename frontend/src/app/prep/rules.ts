import { Rule } from './types';

export const RULES: Rule[] = [
  {
    id: 'question-type', skill: 'writing', minutes: 4,
    title: ['What the question asks for', 'Что от тебя хотят в задании', 'Тапсырма не сұрап тұр'],
    lead: ['A good essay still loses points if it answers a different question.', 'Даже хорошее эссе теряет баллы, если отвечает не на тот вопрос.', 'Эссе жақсы болса да, басқа сұраққа жауап берсе, балл жоғалтады.'],
    points: [
      ['“To what extent do you agree?” Take a position and keep it from the first paragraph to the last.', '«To what extent do you agree?» Займи позицию и держись её от первого абзаца до последнего.', '«To what extent do you agree?» Ұстанымыңды таңда да, басынан аяғына дейін сақта.'],
      ['“Discuss both views and give your opinion.” Three things are needed: view one, view two and yours.', '«Discuss both views and give your opinion.» Нужны три вещи: первый взгляд, второй и твой.', '«Discuss both views and give your opinion.» Үш нәрсе керек: бірінші көзқарас, екіншісі және өз пікірің.'],
      ['“What are the causes? What can be done?” One paragraph for causes, one for solutions, and they must match.', '«What are the causes? What can be done?» Абзац о причинах, абзац о решениях, и они должны соответствовать друг другу.', '«What are the causes? What can be done?» Бір абзац себептерге, бірі шешімдерге, олар бір-біріне сай болсын.']
    ],
    pairs: [],
    exercises: [
      { kind: 'choose', text: 'Some people think homework should be banned. Others say it builds discipline. Discuss both views and give your opinion.', options: ['Write only about the view you share', 'Cover both views and state your own', 'List the causes and solutions'], answer: 1, why: ['Both views and your opinion are named in the task.', 'В задании названы оба взгляда и твоё мнение.', 'Тапсырмада екі көзқарас та, өз пікірің де аталған.'] },
      { kind: 'choose', text: 'More and more people work from home. Why is this happening? Is it a positive or negative development?', options: ['Two questions, answer both', 'Agree or disagree', 'Discuss two opposite views'], answer: 0, why: ['There are two separate questions here. Missing one lowers the score.', 'Здесь два отдельных вопроса. Пропустишь один, и балл упадёт.', 'Мұнда екі бөлек сұрақ бар. Біреуін қалдырсаң, балл төмендейді.'] }
    ]
  },
  {
    id: 'structure', skill: 'writing', minutes: 5,
    title: ['Four paragraphs that work', 'Четыре абзаца, которые работают', 'Жұмыс істейтін төрт абзац'],
    lead: ['Task 2 is at least 250 words in about 40 minutes. A simple frame saves time for ideas.', 'В Task 2 минимум 250 слов и около 40 минут. Простой каркас оставляет время на мысли.', 'Task 2 кемінде 250 сөз, шамамен 40 минут. Қарапайым құрылым ойлануға уақыт қалдырады.'],
    points: [
      ['Introduction: the topic in your own words and your position. Two or three sentences.', 'Вступление: тема своими словами и твоя позиция. Два-три предложения.', 'Кіріспе: тақырып өз сөзіңмен және ұстанымың. Екі-үш сөйлем.'],
      ['Two body paragraphs: one main idea in each, with a reason and an example.', 'Два основных абзаца: в каждом одна главная мысль, причина и пример.', 'Екі негізгі абзац: әрқайсысында бір басты ой, себеп және мысал.'],
      ['Conclusion: your answer again, shorter. No new ideas here.', 'Заключение: твой ответ ещё раз, короче. Новых мыслей здесь быть не должно.', 'Қорытынды: жауабыңды қысқаша қайтала. Жаңа ой қоспа.'],
      ['Leave three minutes to check articles, plurals and verb endings.', 'Оставь три минуты на проверку артиклей, множественного числа и окончаний глаголов.', 'Артикльдерді, көпше түрді және етістік жалғауларын тексеруге үш минут қалдыр.']
    ],
    pairs: [],
    exercises: [
      { kind: 'order', items: ['Cities are growing fast, and many argue that cars should be kept out of them. I agree with this view.', 'The main reason is clean air. When central streets close to traffic, pollution there drops.', 'Besides health, car-free streets help small shops, because people walk and stop more often.', 'For these reasons, I believe city centres should belong to pedestrians.'], why: ['Position, first reason, second reason, conclusion.', 'Позиция, первая причина, вторая причина, вывод.', 'Ұстаным, бірінші себеп, екінші себеп, қорытынды.'] },
      { kind: 'choose', text: 'Which sentence does not belong in a conclusion?', options: ['In conclusion, the benefits outweigh the costs.', 'Another advantage is that trains are quieter.', 'For these reasons, I support the proposal.'], answer: 1, why: ['“Another advantage” opens a new idea.', '«Another advantage» начинает новую мысль.', '«Another advantage» жаңа ой бастайды.'] }
    ]
  },
  {
    id: 'introduction', skill: 'writing', minutes: 4,
    title: ['An introduction without copying', 'Вступление без списывания', 'Көшірмесіз кіріспе'],
    lead: ['Words copied from the task do not show your English. Say the same thing in another way.', 'Слова, списанные из задания, не показывают твой английский. Скажи то же самое иначе.', 'Тапсырмадан көшірілген сөздер ағылшыныңды көрсетпейді. Соны басқаша айт.'],
    points: [
      ['Change the structure, not only single words: active to passive, noun to verb.', 'Меняй конструкцию, а не только отдельные слова: актив на пассив, существительное на глагол.', 'Жеке сөздерді ғана емес, құрылымды өзгерт: белсенді етісті ырықсызға, зат есімді етістікке.'],
      ['Keep the key terms. There is no need to invent a synonym for “university”.', 'Ключевые термины оставляй. Придумывать синоним к «university» не нужно.', 'Негізгі терминдерді қалдыр. «University» сөзіне синоним іздеудің қажеті жоқ.'],
      ['Finish with your position so the examiner knows where the essay is going.', 'Заканчивай своей позицией, чтобы экзаменатор понимал, куда идёт эссе.', 'Өз ұстаныммен аяқта, сонда емтихан алушы эссенің бағытын түсінеді.']
    ],
    pairs: [
      { weak: 'Some people think that children should start learning a foreign language at primary school. I will discuss this topic.', strong: 'It is often argued that foreign languages should be taught from the first years of school. I agree, because young children pick up pronunciation with little effort.', why: ['Passive instead of “some people think”, and a clear position with a reason.', 'Пассив вместо «some people think» и ясная позиция с причиной.', '«Some people think» орнына ырықсыз етіс және себебі бар айқын ұстаным.'] }
    ],
    exercises: [
      { kind: 'choose', text: 'Task: “Governments should spend more money on public transport.” Choose the best paraphrase.', options: ['Governments should spend more money on public transport and I agree.', 'It is argued that buses and trains deserve greater public funding.', 'Public transport is a very important thing in the modern world.'], answer: 1, why: ['Same meaning, new structure and vocabulary. The third one loses the idea of funding.', 'Тот же смысл, новая конструкция и слова. В третьем потерялась мысль о финансировании.', 'Мағынасы сол, құрылымы мен сөздері жаңа. Үшіншісінде қаржыландыру туралы ой жоғалған.'] },
      { kind: 'choose', text: 'Which sentence states a position?', options: ['This essay will look at the topic.', 'There are many opinions about this.', 'I believe the drawbacks are greater than the benefits.'], answer: 2, why: ['Only the third one answers the question.', 'Только третье отвечает на вопрос.', 'Сұраққа тек үшіншісі жауап береді.'] }
    ]
  },
  {
    id: 'paragraph', skill: 'writing', minutes: 5,
    title: ['One paragraph, one idea', 'Один абзац, одна мысль', 'Бір абзац, бір ой'],
    lead: ['A strong paragraph goes deeper into one idea. A weak one lists five.', 'Сильный абзац углубляет одну мысль. Слабый перечисляет пять.', 'Мықты абзац бір ойды тереңдетеді. Әлсізі бес ойды тізеді.'],
    points: [
      ['Start with the idea itself, in one sentence.', 'Начни с самой мысли, одним предложением.', 'Ойдың өзінен баста, бір сөйлеммен.'],
      ['Then answer “why?” and “so what?”.', 'Потом ответь на «почему?» и «и что из этого?».', 'Содан кейін «неге?» және «одан не шығады?» деген сұрақтарға жауап бер.'],
      ['Add one concrete example: a place, a group of people, a situation.', 'Добавь один конкретный пример: место, группа людей, ситуация.', 'Бір нақты мысал қос: орын, адамдар тобы, жағдай.'],
      ['Do not invent statistics. A believable situation is enough.', 'Не выдумывай статистику. Достаточно правдоподобной ситуации.', 'Статистика ойдан шығарма. Сенімді жағдай жеткілікті.']
    ],
    pairs: [
      { weak: 'Sport is good. It is healthy, it helps to make friends, it is interesting, and it teaches discipline.', strong: 'Team sport teaches young people to rely on others. A player who misses training lets the whole team down, so the habit of keeping promises forms early.', why: ['One idea, a reason and a consequence instead of a list.', 'Одна мысль, причина и следствие вместо перечисления.', 'Тізімнің орнына бір ой, себеп және салдар.'] }
    ],
    exercises: [
      { kind: 'order', items: ['Public libraries still matter in the age of the internet.', 'They give a quiet place to people who have none at home.', 'For instance, students from large families often prepare for exams there.', 'Without libraries, these students would have fewer chances to succeed.'], why: ['Idea, reason, example, consequence.', 'Мысль, причина, пример, следствие.', 'Ой, себеп, мысал, салдар.'] },
      { kind: 'spot', parts: ['Cycling keeps cities quiet.', 'A bicycle makes almost no noise, so streets become pleasant.', 'Healthy food is also important.', 'In my town, people began to sit outside once the road was closed to cars.'], answer: 2, why: ['The sentence about food belongs to another topic.', 'Предложение о еде из другой темы.', 'Тамақ туралы сөйлем басқа тақырыптан.'] }
    ]
  },
  {
    id: 'linking', skill: 'writing', minutes: 4,
    title: ['Linking words: fewer is better', 'Слова-связки: меньше, но точнее', 'Байланыстырушы сөздер: аз, бірақ дәл'],
    lead: ['Linking words show logic. When every sentence starts with one, they get in the way.', 'Связки показывают логику. Если с них начинается каждое предложение, они мешают.', 'Байланыстырушы сөздер логиканы көрсетеді. Әр сөйлем содан басталса, кедергі болады.'],
    points: [
      ['Check the meaning: “however” is contrast, “moreover” adds, “therefore” is a result.', 'Проверяй смысл: however для контраста, moreover добавляет, therefore показывает результат.', 'Мағынасын тексер: however қарсы қою, moreover қосу, therefore нәтиже.'],
      ['“However” does not join two sentences with a comma. Use a full stop or “but”.', 'However не соединяет два предложения через запятую. Нужна точка или but.', 'However екі сөйлемді үтірмен қоспайды. Нүкте не but керек.'],
      ['“This”, “such” and “these problems” link sentences more smoothly than “Furthermore”.', 'This, such и these problems связывают предложения мягче, чем Furthermore.', 'This, such, these problems сөйлемдерді Furthermore-ден жұмсақ байланыстырады.']
    ],
    pairs: [
      { weak: 'Firstly, trains are fast. Moreover, they are safe. Furthermore, they are clean. In addition, they are cheap.', strong: 'Trains are fast and safe. They also use less energy per passenger, which makes this kind of travel cheaper in the long run.', why: ['The logic is carried by “also”, “which” and “this kind of”.', 'Логику держат also, which и this kind of.', 'Логиканы also, which және this kind of ұстап тұр.'] }
    ],
    exercises: [
      { kind: 'choose', text: 'Online courses are cheap. ___, many students never finish them.', options: ['Moreover', 'However', 'Therefore'], answer: 1, why: ['The second sentence contrasts with the first.', 'Второе предложение противопоставлено первому.', 'Екінші сөйлем біріншісіне қарсы қойылған.'] },
      { kind: 'spot', parts: ['The museum is free,', 'however few tourists visit it,', 'because it is far from the centre.'], answer: 1, why: ['A comma cannot join two sentences with “however”. Use “but” or a full stop.', 'Запятая с however не соединяет два предложения. Нужно but или точка.', 'However мен үтір екі сөйлемді қоспайды. But немесе нүкте керек.'] }
    ]
  },
  {
    id: 'articles', skill: 'writing', minutes: 5,
    title: ['Articles and countable nouns', 'Артикли и исчисляемые', 'Артикльдер және саналатын зат есімдер'],
    lead: ['Neither Russian nor Kazakh has articles, so mistakes here are easy to make.', 'Ни в русском, ни в казахском артиклей нет, поэтому ошибиться здесь легко.', 'Орыс тілінде де, қазақ тілінде де артикль жоқ, сондықтан мұнда қателесу оңай.'],
    points: [
      ['A singular countable noun almost never stands alone: a book, the book, my book.', 'Исчисляемое в единственном числе почти никогда не стоит одно: a book, the book, my book.', 'Жекеше саналатын зат есім жалғыз тұрмайды дерлік: a book, the book, my book.'],
      ['Speaking about things in general: plural without “the”. Cars pollute cities.', 'О вещах вообще: множественное число без the. Cars pollute cities.', 'Жалпы айтқанда: the-сіз көпше түр. Cars pollute cities.'],
      ['Advice, information, research, knowledge, equipment have no plural.', 'У advice, information, research, knowledge, equipment нет множественного числа.', 'Advice, information, research, knowledge, equipment сөздерінде көпше түр жоқ.'],
      ['“The” when it is clear which one: the government, the internet, the number of students.', 'The, когда ясно, о чём речь: the government, the internet, the number of students.', 'Қайсысы екені анық болса the: the government, the internet, the number of students.']
    ],
    pairs: [
      { weak: 'Government should give young people an advice about career.', strong: 'The government should give young people advice about their careers.', why: ['The government, uncountable advice, plural careers.', 'The government, неисчисляемое advice, множественное careers.', 'The government, саналмайтын advice, көпше careers.'] }
    ],
    exercises: [
      { kind: 'spot', parts: ['Scientists need', 'more equipments', 'to carry out', 'this research.'], answer: 1, why: ['Equipment is uncountable: more equipment.', 'Equipment неисчисляемое: more equipment.', 'Equipment саналмайды: more equipment.'] },
      { kind: 'spot', parts: ['In my opinion,', 'teacher is more important', 'than the textbook', 'or the classroom.'], answer: 1, why: ['A singular countable noun needs an article: a teacher / the teacher.', 'Исчисляемому в единственном числе нужен артикль: a teacher / the teacher.', 'Жекеше саналатын зат есімге артикль керек: a teacher / the teacher.'] },
      { kind: 'choose', text: '___ number of people who work remotely is growing.', options: ['A', 'The', 'No article'], answer: 1, why: ['The number of + plural, singular verb.', 'The number of + множественное число, глагол в единственном.', 'The number of + көпше түр, етістік жекеше.'] }
    ]
  },
  {
    id: 'tone', skill: 'writing', minutes: 4,
    title: ['An academic tone', 'Академический тон', 'Академиялық стиль'],
    lead: ['Formal does not mean complicated. It means precise and careful.', 'Формально не значит сложно. Это значит точно и осторожно.', 'Ресми деген күрделі деген емес. Бұл дәл әрі сақ деген сөз.'],
    points: [
      ['No short forms: do not, cannot, it is.', 'Без сокращений: do not, cannot, it is.', 'Қысқартусыз: do not, cannot, it is.'],
      ['Avoid absolute claims. “Tend to”, “often”, “can” are safer than “always” and “everyone”.', 'Избегай категоричности. Tend to, often, can надёжнее, чем always и everyone.', 'Кесіп айтпа. Tend to, often, can сөздері always пен everyone-нан сенімді.'],
      ['Replace “things”, “a lot of”, “good” with exact words.', 'Меняй things, a lot of, good на точные слова.', 'Things, a lot of, good сөздерін дәл сөздермен алмастыр.']
    ],
    pairs: [
      { weak: "Everyone knows that kids can't live without phones and it's really bad.", strong: 'Many children find it difficult to spend a day without a phone, which can affect their sleep.', why: ['No absolute claim, no short forms, and a concrete effect instead of “bad”.', 'Нет категоричности и сокращений, вместо «bad» конкретное следствие.', 'Кесіп айту да, қысқарту да жоқ, «bad» орнына нақты салдар.'] }
    ],
    exercises: [
      { kind: 'spot', parts: ['Remote work offers flexibility,', 'and it also reduces traffic,', "but it doesn't suit every profession,", 'especially in medicine.'], answer: 2, why: ['Short form: use “does not”.', 'Сокращение: нужно does not.', 'Қысқарту: does not керек.'] },
      { kind: 'choose', text: 'Which sentence is careful enough?', options: ['Social media always makes teenagers unhappy.', 'Social media may lower the mood of some teenagers.', 'All teenagers are unhappy because of social media.'], answer: 1, why: ['“May” and “some” leave room for exceptions.', 'May и some оставляют место для исключений.', 'May мен some ерекше жағдайларға орын қалдырады.'] }
    ]
  },
  {
    id: 'reading-order', skill: 'reading', minutes: 4,
    title: ['How to spend the hour', 'Как распределить час', 'Бір сағатты қалай бөлу керек'],
    lead: ['Three passages, 40 questions, 60 minutes. There is no extra time to transfer answers.', 'Три текста, 40 вопросов, 60 минут. Дополнительного времени на перенос ответов нет.', 'Үш мәтін, 40 сұрақ, 60 минут. Жауаптарды көшіруге қосымша уақыт берілмейді.'],
    points: [
      ['About 20 minutes per passage. The third is usually the hardest, so finish the first faster.', 'Около 20 минут на текст. Третий обычно самый трудный, поэтому первый заканчивай быстрее.', 'Әр мәтінге шамамен 20 минут. Үшіншісі көбіне ең қиыны, сондықтан біріншісін тезірек бітір.'],
      ['First skim: the title and the first sentence of each paragraph. Two minutes, no details.', 'Сначала пробеги глазами: заголовок и первое предложение каждого абзаца. Две минуты, без деталей.', 'Алдымен шолып шық: тақырып және әр абзацтың бірінші сөйлемі. Екі минут, егжей-тегжейсіз.'],
      ['Then read a question, underline names, dates and rare words, and scan for them.', 'Потом читай вопрос, отмечай имена, даты и редкие слова и ищи их в тексте.', 'Содан кейін сұрақты оқып, есімдерді, күндерді, сирек сөздерді белгілеп, мәтіннен ізде.'],
      ['Stuck for more than a minute and a half? Flag it and move on. A blank earns nothing, so guess at the end.', 'Застрял дольше полутора минут? Ставь флажок и иди дальше. Пустой ответ ничего не даёт, в конце угадывай.', 'Бір жарым минуттан артық тұрып қалдың ба? Белгі қойып, әрі қарай өт. Бос жауап ұпай бермейді, соңында болжап жаз.']
    ],
    pairs: [],
    exercises: [
      { kind: 'order', items: ['Read the title and the first sentences', 'Read the question and mark key words', 'Scan the text for names and dates', 'Read that place closely and answer'], why: ['From the whole text to one place in it.', 'От всего текста к одному месту в нём.', 'Бүкіл мәтіннен ондағы бір жерге қарай.'] },
      { kind: 'choose', text: 'Question: “In which year did the first station open?” What do you do?', options: ['Read the passage from the beginning', 'Scan for numbers and the word “station”', 'Read the last paragraph'], answer: 1, why: ['A date is easy to see without reading.', 'Дату видно без чтения.', 'Күнді оқымай-ақ көруге болады.'] }
    ]
  },
  {
    id: 'tfng', skill: 'reading', minutes: 5,
    title: ['True, False or Not Given', 'True, False или Not Given', 'True, False немесе Not Given'],
    lead: ['The question is about the text, not about the world. What you know yourself does not count.', 'Вопрос о тексте, а не о мире. То, что ты знаешь сам, не считается.', 'Сұрақ әлем туралы емес, мәтін туралы. Өзің білетін нәрсе есептелмейді.'],
    points: [
      ['TRUE: the text says the same, often in other words.', 'TRUE: в тексте сказано то же самое, часто другими словами.', 'TRUE: мәтінде дәл сол айтылған, көбіне басқа сөзбен.'],
      ['FALSE: the text says the opposite. You can point to the line.', 'FALSE: в тексте сказано обратное. Можно показать строку.', 'FALSE: мәтінде керісінше айтылған. Жолын көрсетуге болады.'],
      ['NOT GIVEN: the topic is there, but this fact is not. You cannot prove or deny it.', 'NOT GIVEN: тема есть, а этого факта нет. Ни доказать, ни опровергнуть.', 'NOT GIVEN: тақырып бар, бірақ бұл дерек жоқ. Дәлелдеуге де, жоққа шығаруға да болмайды.'],
      ['Watch all, only, most, first: one word changes the answer.', 'Следи за all, only, most, first: одно слово меняет ответ.', 'All, only, most, first сөздеріне қара: бір сөз жауапты өзгертеді.']
    ],
    pairs: [],
    exercises: [
      { kind: 'choose', text: 'Text: “The bridge opened in 1932 and was repaired twice.” Statement: The bridge was repaired more than once.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], answer: 0, why: ['Twice is more than once.', 'Дважды больше, чем один раз.', 'Екі рет бір реттен көп.'] },
      { kind: 'choose', text: 'Text: “The bridge opened in 1932 and was repaired twice.” Statement: The repairs were expensive.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], answer: 2, why: ['The text says nothing about cost.', 'О стоимости в тексте ничего нет.', 'Мәтінде құны туралы ештеңе жоқ.'] },
      { kind: 'choose', text: 'Text: “Most of the visitors came from nearby villages.” Statement: All visitors were local.', options: ['TRUE', 'FALSE', 'NOT GIVEN'], answer: 1, why: ['Most is not all.', 'Most не значит all.', 'Most деген all емес.'] }
    ]
  },
  {
    id: 'headings', skill: 'reading', minutes: 4,
    title: ['Matching headings', 'Заголовки к абзацам', 'Абзацтарға тақырып таңдау'],
    lead: ['A heading covers the whole paragraph. A detail from one sentence is a trap.', 'Заголовок накрывает весь абзац. Деталь из одного предложения окажется ловушкой.', 'Тақырып бүкіл абзацты қамтиды. Бір сөйлемдегі деталь тұзақ болады.'],
    points: [
      ['Read the first two sentences and the last one. Say the idea in your own words.', 'Прочитай первые два предложения и последнее. Сформулируй мысль своими словами.', 'Алғашқы екі сөйлемді және соңғысын оқы. Ойды өз сөзіңмен айт.'],
      ['Do not choose by matching words. The right heading usually paraphrases.', 'Не выбирай по совпавшим словам. Верный заголовок обычно перефразирует.', 'Сәйкес келген сөзге қарап таңдама. Дұрыс тақырып көбіне басқаша айтады.'],
      ['Start with the paragraphs you are sure about. The list gets shorter.', 'Начинай с абзацев, в которых уверен. Список станет короче.', 'Сенімді абзацтардан баста. Тізім қысқарады.']
    ],
    pairs: [],
    exercises: [
      { kind: 'choose', text: '“Bees are known for honey, yet their main service is invisible. By moving pollen they support a large share of the crops we eat. A farm without bees still has flowers, but little fruit.”', options: ['How honey is made', 'A service more valuable than honey', 'Flowers on modern farms'], answer: 1, why: ['The paragraph is about pollination. Honey and flowers are details.', 'Абзац об опылении. Мёд и цветы только детали.', 'Абзац тозаңдану туралы. Бал мен гүлдер тек деталь.'] }
    ]
  },
  {
    id: 'gaps', skill: 'reading', minutes: 3,
    title: ['Filling the gaps', 'Вставить пропущенное', 'Бос орынды толтыру'],
    lead: ['The word comes from the text unchanged, and the limit is strict.', 'Слово берётся из текста без изменений, и лимит строгий.', 'Сөз мәтіннен өзгеріссіз алынады, шектеу қатаң.'],
    points: [
      ['“No more than two words” means that three words are wrong, even if the idea is right.', '«No more than two words» значит, что ответ из трёх слов неверный, даже если мысль правильная.', '«No more than two words» деген үш сөз жазсаң, ойың дұрыс болса да қате деген сөз.'],
      ['Decide what fits before searching: noun, verb, number, plural?', 'До поиска реши, что подходит: существительное, глагол, число, множественное?', 'Іздемес бұрын не сай келетінін шеш: зат есім, етістік, сан, көпше түр?'],
      ['Copy the spelling letter by letter.', 'Переписывай буква в букву.', 'Әріпін әріпіне дейін көшір.']
    ],
    pairs: [],
    exercises: [
      { kind: 'choose', text: 'Text: “The roof was covered with dry grass to keep the rooms cool.” Gap (NO MORE THAN TWO WORDS): The roof was made cooler with ___ .', options: ['grass which was dry', 'dry grass', 'cool rooms'], answer: 1, why: ['Two words, taken from the text.', 'Два слова, взятые из текста.', 'Мәтіннен алынған екі сөз.'] },
      { kind: 'choose', text: 'Which part of speech fits? “Researchers measured the ___ of the river every morning.”', options: ['a verb', 'a noun', 'an adjective'], answer: 1, why: ['“The … of” needs a noun: depth, speed, width.', 'После the и перед of нужно существительное: depth, speed, width.', 'The мен of арасында зат есім керек: depth, speed, width.'] }
    ]
  }
];
