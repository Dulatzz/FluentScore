export interface SpeakingTopic {
  id: string;
  title: string;
  part1: string[];
  cue: { task: string; points: string[]; last: string };
  part3: string[];
}

/** Practice prompts written for FluentScore in the IELTS Speaking format. */
export const TOPICS: SpeakingTopic[] = [
  {
    id: 'street', title: 'The street you grew up on',
    part1: ['What can you see from your window at home?', 'Do you know your neighbours well?', 'What is the noisiest part of your town?', 'Would you like to move to another district? Why?'],
    cue: { task: 'Describe a street you know very well.', points: ['where it is', 'what it looks like at different times of day', 'who you usually meet there'], last: 'and explain why this street means something to you.' },
    part3: ['Why do some streets feel safer than others?', 'Should city centres be closed to cars?', 'How will the streets of your city look in thirty years?']
  },
  {
    id: 'repair', title: 'Fixing things',
    part1: ['Are you good at repairing things?', 'What was the last thing you broke?', 'Do you keep old devices or throw them away?', 'Who do you ask when something stops working?'],
    cue: { task: 'Describe a time you fixed something yourself.', points: ['what was broken', 'how you found out what to do', 'how long it took'], last: 'and explain how you felt when it worked again.' },
    part3: ['Why do people repair less than their grandparents did?', 'Should producers be obliged to sell spare parts?', 'Is it useful to teach practical skills at school?']
  },
  {
    id: 'meal', title: 'A shared meal',
    part1: ['What do you usually have for breakfast?', 'Who cooks in your family?', 'Is there any food you disliked as a child but like now?', 'Do you prefer eating at home or outside?'],
    cue: { task: 'Describe a meal you will remember for a long time.', points: ['where and when it happened', 'who was at the table', 'what you ate'], last: 'and explain why you still remember it.' },
    part3: ['How has fast delivery changed family dinners?', 'Can food tell you a lot about a culture?', 'Should schools decide what children eat?']
  },
  {
    id: 'weather', title: 'Weather and plans',
    part1: ['What is the weather like where you live?', 'Which season makes you most productive?', 'Does rain change your mood?', 'Do you check the forecast every day?'],
    cue: { task: 'Describe a day when the weather changed your plans.', points: ['what you were going to do', 'what happened with the weather', 'what you did instead'], last: 'and explain whether the day turned out better or worse.' },
    part3: ['How do people in your country prepare for winter?', 'Which jobs depend on weather the most?', 'Will a changing climate make people move to other regions?']
  },
  {
    id: 'mentor', title: 'Someone who taught you',
    part1: ['Do you prefer learning alone or with others?', 'What subject was the hardest for you?', 'How do you remember new words?', 'Have you ever taught somebody something?'],
    cue: { task: 'Describe a person outside school who taught you something useful.', points: ['who this person is', 'what you learned', 'how they explained it'], last: 'and explain how you use this skill today.' },
    part3: ['What makes a good teacher?', 'Can a computer programme replace a mentor?', 'Why do adults go back to studying?']
  },
  {
    id: 'sound', title: 'Sounds around you',
    part1: ['What kind of music do you listen to while working?', 'Can you concentrate in a noisy place?', 'Is there a sound you really dislike?', 'Do you often use headphones?'],
    cue: { task: 'Describe a sound that brings back a memory.', points: ['what the sound is', 'where you first heard it', 'how often you hear it now'], last: 'and explain what memory it brings back.' },
    part3: ['Why are cities becoming louder?', 'Should loud events be limited in residential areas?', 'Do people listen to each other less than before?']
  }
];
