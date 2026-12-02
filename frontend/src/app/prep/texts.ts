import { ReadingText } from './types';

/** Reading passages written for FluentScore. */
export const TEXTS: ReadingText[] = [
  {
    id: 'apples', level: 'B1', title: 'Where the apple comes from',
    about: ['Wild forests above Almaty and the fruit in every shop', 'Дикие леса над Алматы и фрукт из любого магазина', 'Алматы маңындағы жабайы орман және кез келген дүкендегі жеміс'],
    paragraphs: [
      'The apple feels like a European fruit. It appears in German fairy tales, English gardens and French paintings. Yet the trees that produced it grew thousands of kilometres to the east, on the slopes of the Tian Shan mountains in Central Asia. There, in what is now southern Kazakhstan, forests of wild apple trees still survive.',
      'In 1929 the Russian scientist Nikolai Vavilov visited the area around Almaty. He was looking for the places where cultivated plants had first appeared, and he believed that a crop was born where its wild relatives were most varied. On the hills near the city he saw wild apples of every size and colour, some small and bitter, others almost as large and sweet as those in a shop. He suggested that the garden apple had come from here.',
      'For decades this was only a theory. In 2010 an international team published the genome of the Golden Delicious apple and compared it with several wild species. The closest relative was Malus sieversii, the wild apple of the Tian Shan. Travellers and animals on the trade routes had probably carried its seeds to the west, where local wild apples added their own genes.',
      'Today the original forests are much smaller than they were a century ago. Houses, farms and roads have taken their place. Scientists collect seeds and protect the trees that remain, and their reason is practical. Most apples in shops come from a few varieties, so one disease could harm them all. The wild trees are more diverse, and some of them resist diseases that farmers fear. The past of the apple may also protect its future.'
    ],
    glossary: {
      slopes: ['sides of a mountain', 'склоны', 'беткейлер'], survive: ['continue to exist', 'сохраняться, выживать', 'сақталып қалу'],
      cultivated: ['grown by people', 'культурный, выращиваемый', 'мәдени, өсірілетін'], crop: ['a plant grown for food', 'сельскохозяйственная культура', 'дақыл'],
      varied: ['of many different kinds', 'разнообразный', 'алуан түрлі'], bitter: ['with a sharp, unpleasant taste', 'горький', 'ащы'],
      genome: ['all the genes of a living thing', 'геном', 'геном'], species: ['a kind of plant or animal', 'вид, виды', 'түр, түрлер'],
      diverse: ['very different from each other', 'разнообразный', 'әртүрлі'], resist: ['not be harmed by', 'сопротивляться', 'төтеп беру']
    },
    questions: [
      { kind: 'tfng', q: 'Wild apple forests can still be found in southern Kazakhstan.', answer: 'TRUE' },
      { kind: 'tfng', q: 'Every wild apple that Vavilov saw was small and bitter.', answer: 'FALSE' },
      { kind: 'tfng', q: 'Vavilov brought wild apple seeds to Europe.', answer: 'NOT GIVEN' },
      { kind: 'mcq', q: 'What did the 2010 study show?', options: ['The Golden Delicious apple was created in Asia', 'Wild apples are disappearing', 'European wild apples have no link to the garden apple', 'Malus sieversii is the closest wild relative of the garden apple'], answer: 3 },
      { kind: 'mcq', q: 'Why are wild trees useful to farmers?', options: ['Some of them resist dangerous diseases', 'Their fruit is sweeter', 'They grow faster', 'They need less water'], answer: 0 },
      { kind: 'gap', q: 'Vavilov thought that a crop appeared where its wild ___ were most varied. (ONE WORD)', answer: 'relatives' }
    ]
  },
  {
    id: 'time', level: 'B2', title: 'When every town had its own time',
    about: ['How railways forced people to agree on the clock', 'Как железные дороги заставили людей договориться о времени', 'Теміржол адамдарды уақыт туралы келісуге қалай мәжбүр етті'],
    paragraphs: [
      'Until the nineteenth century noon was a local event. Each town set its clocks by the sun, and because the sun reaches different places at different moments, the clocks disagreed. In Britain, Bristol was about ten minutes behind London. Nobody minded. A traveller on horseback moved so slowly that the difference was lost among the other uncertainties of the road.',
      'The railway changed this. A train that left London on London time arrived in towns that lived by another clock, and a printed timetable became a puzzle. The problem was not only inconvenience. When two trains shared a single track, a few minutes of disagreement could be fatal. In 1840 the Great Western Railway began to use London time at all its stations, and by 1847 most British railway companies had been advised to adopt Greenwich time.',
      'Towns did not always follow. Some public clocks received two minute hands, one for local time and one for the railway. Certain citizens regarded the new time as an insult: the capital, they felt, had no right to decide when it was midday in their streets. For more than thirty years, the two systems lived side by side, until in 1880 an act of Parliament made Greenwich time the legal time of Great Britain.',
      'In North America, where distances were far greater, the confusion was worse, with dozens of railway times in use. On 18 November 1883 the companies introduced four standard zones in the United States. Newspapers called it the day of two noons, since in many cities the clock struck twelve twice. The government took no part in the decision, and it did not confirm the zones in law until 1918.'
    ],
    glossary: {
      noon: ['12 o’clock in the day', 'полдень', 'тал түс'], uncertainties: ['things that are not sure', 'неопределённости', 'белгісіздіктер'],
      timetable: ['a list of train times', 'расписание', 'кесте'], inconvenience: ['trouble or difficulty', 'неудобство', 'қолайсыздық'],
      fatal: ['causing death', 'смертельный', 'өлімге әкелетін'], adopt: ['start to use', 'принять, ввести', 'қабылдау, енгізу'],
      insult: ['something rude and offensive', 'оскорбление', 'қорлау'], legal: ['set by law', 'установленный законом', 'заңды'],
      struck: ['(of a clock) rang', 'пробили (о часах)', 'соқты (сағат туралы)'], confirm: ['make official', 'подтвердить', 'растау']
    },
    questions: [
      { kind: 'tfng', q: 'Before railways, the clocks in Bristol and London showed different times.', answer: 'TRUE' },
      { kind: 'tfng', q: 'Railway companies in Britain started using London time in 1880.', answer: 'FALSE' },
      { kind: 'tfng', q: 'Clocks with two minute hands were more expensive than ordinary ones.', answer: 'NOT GIVEN' },
      { kind: 'mcq', q: 'Why was a shared time important for safety?', options: ['Passengers missed their trains', 'Trains used the same track in turn', 'Timetables were hard to print', 'Stations had no clocks'], answer: 1 },
      { kind: 'mcq', q: 'What is said about the American time zones of 1883?', options: ['The government created them', 'They were made law the same year', 'Railway companies introduced them', 'Newspapers opposed them'], answer: 2 },
      { kind: 'gap', q: 'Some citizens saw railway time as an ___ . (ONE WORD)', answer: 'insult' }
    ]
  },
  {
    id: 'forests', level: 'B2', title: 'Forests the size of a tennis court',
    about: ['Why cities plant tiny, very dense woods', 'Зачем города сажают крошечные и очень густые леса', 'Қалалар неге шағын әрі өте қалың орман егеді'],
    paragraphs: [
      'A forest usually suggests distance: something far from the city that takes a day to cross. In the last few decades, however, cities in Asia and Europe have begun to plant woods that a child can cross in half a minute. Many of them follow a method developed in the 1970s by the Japanese botanist Akira Miyawaki.',
      'Miyawaki studied the trees around old temples in Japan. These groves had been left alone for centuries, and he noticed that their species were not the ones growing in ordinary parks. He concluded that they were remains of the original forest, and that such a forest could be rebuilt. His method has three steps. The soil is loosened and enriched. Dozens of native species are selected, from bushes to the tallest trees. Finally, the seedlings are planted at random and extremely close together, around three per square metre.',
      'The density is the point. Young trees that stand so close must compete for light, and instead of spreading outwards they grow upwards. For two or three years people water and weed the plot; after that it is left to itself. Supporters say that such woods become mature several times faster than conventional plantations, and that they attract a wide range of insects and birds.',
      'The method has its critics. Preparing the soil and buying so many seedlings is costly, and it suits a schoolyard better than a hillside. In dry regions, where open woodland is natural, a dense forest may be the wrong goal. Some ecologists also point out that many claims come from the projects themselves and that long-term independent studies are few. Nevertheless, a tiny forest does something that a distant one cannot. It stands where people live, and they can watch it grow.'
    ],
    glossary: {
      groves: ['small groups of trees', 'рощи', 'тоғайлар'], remains: ['parts that are left', 'остатки', 'қалдықтар'],
      enriched: ['made richer', 'обогащена', 'құнарландырылған'], native: ['growing naturally in a place', 'местный (о видах)', 'жергілікті'],
      seedlings: ['very young plants', 'саженцы', 'көшеттер'], density: ['how close things are together', 'густота, плотность', 'тығыздық'],
      weed: ['remove unwanted plants', 'полоть', 'отау'], mature: ['fully grown', 'зрелый', 'жетілген'],
      conventional: ['usual, traditional', 'обычный, традиционный', 'дәстүрлі'], costly: ['expensive', 'дорогостоящий', 'қымбат'],
      claims: ['statements that may not be proven', 'утверждения', 'мәлімдемелер']
    },
    questions: [
      { kind: 'tfng', q: 'Miyawaki got his idea from trees near temples.', answer: 'TRUE' },
      { kind: 'tfng', q: 'The seedlings are planted in straight rows.', answer: 'FALSE' },
      { kind: 'tfng', q: 'Miyawaki planted his first forest in a schoolyard.', answer: 'NOT GIVEN' },
      { kind: 'mcq', q: 'Why are the trees planted so close together?', options: ['To make them grow upwards', 'To save water', 'To keep people out', 'To protect them from insects'], answer: 0 },
      { kind: 'mcq', q: 'Which criticism is mentioned?', options: ['The trees die after three years', 'Foreign species are used', 'Birds avoid these woods', 'There are few independent long-term studies'], answer: 3 },
      { kind: 'gap', q: 'For the first two or three years people water and ___ the plot. (ONE WORD)', answer: 'weed' }
    ]
  },
  {
    id: 'memory', level: 'C1', title: 'Why forgetting helps you remember',
    about: ['What research says about spreading study over time', 'Что исследования говорят об учёбе с перерывами', 'Зерттеулер үзіліспен оқу туралы не дейді'],
    paragraphs: [
      'In 1885 the German psychologist Hermann Ebbinghaus published the results of an unusually patient experiment, in which he was the only participant. He had memorised long lists of meaningless syllables and tested himself after intervals ranging from minutes to a month. Forgetting, he found, was steep at first and then gradually levelled off. He also noticed something less discouraging: repetitions spread over several days were worth considerably more than the same number crowded into one.',
      'The second observation is now known as the spacing effect, and it is among the most reliable findings in the psychology of learning. A review published in 2006 examined more than three hundred experiments and confirmed that separated study sessions generally lead to better long-term retention than a single block. Later work suggested that the best gap depends on how long the material must be kept: for a test in a few weeks, several days between sessions may be enough, whereas knowledge needed in a year benefits from gaps of weeks.',
      'Why should a pause help? One explanation is that retrieval strengthens memory only when it demands some effort. A word repeated ten seconds later is still present in the mind, so nothing has to be recovered. A word repeated after three days has begun to fade, and the labour of bringing it back makes it more durable. Forgetting, in this view, is not the enemy of learning but one of its conditions.',
      'If the benefit is so well established, its absence from ordinary practice is puzzling. Part of the answer lies in how learning feels. Massed study produces a pleasant sense of fluency; the page looks familiar, and familiarity is easily mistaken for knowledge. Spaced study, by contrast, is full of small failures. Students asked to judge the two methods frequently prefer the one from which they have learned less.'
    ],
    glossary: {
      syllables: ['parts of a word with one vowel sound', 'слоги', 'буындар'], steep: ['happening very fast', 'резкий, крутой', 'күрт'],
      'levelled off': ['stopped changing', 'выровнялось', 'бірқалыпты болды'], discouraging: ['making you less hopeful', 'обескураживающий', 'көңіл қалдыратын'],
      reliable: ['that can be trusted', 'надёжный', 'сенімді'], retention: ['keeping in memory', 'удержание в памяти', 'есте сақтау'],
      retrieval: ['bringing back from memory', 'извлечение из памяти', 'жадтан шығару'], fade: ['slowly disappear', 'угасать', 'өшу'],
      durable: ['lasting a long time', 'прочный', 'берік'], puzzling: ['difficult to explain', 'загадочный, странный', 'түсініксіз'],
      fluency: ['ease, smoothness', 'лёгкость, беглость', 'еркіндік'], mistaken: ['wrongly taken for', 'ошибочно принятый', 'шатастырылған']
    },
    questions: [
      { kind: 'tfng', q: 'Ebbinghaus tested a large group of people.', answer: 'FALSE' },
      { kind: 'tfng', q: 'The 2006 review supported the benefit of separate study sessions.', answer: 'TRUE' },
      { kind: 'tfng', q: 'Ebbinghaus’s work was ignored by other psychologists at the time.', answer: 'NOT GIVEN' },
      { kind: 'mcq', q: 'According to the third paragraph, why does a pause help?', options: ['The brain needs sleep', 'Short lists are easier', 'Recovering a fading memory takes effort', 'Repetition is pleasant'], answer: 2 },
      { kind: 'mcq', q: 'Why do students often prefer massed study?', options: ['It takes less time', 'It feels easy and familiar', 'Teachers recommend it', 'It leads to fewer tests'], answer: 1 },
      { kind: 'gap', q: 'Familiarity is easily mistaken for ___ . (ONE WORD)', answer: 'knowledge' }
    ]
  }
];
