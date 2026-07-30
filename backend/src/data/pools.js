// Content pools used to procedurally assemble realistic PTE-style items.
// Organized by topic so generated passages/prompts read coherently rather than
// as random word salad.

export const TOPICS = [
  'renewable energy', 'urban planning', 'marine biology', 'artificial intelligence',
  'ancient civilizations', 'climate change', 'space exploration', 'public health',
  'behavioral economics', 'higher education reform', 'sustainable agriculture',
  'cybersecurity', 'linguistics', 'archaeology', 'neuroscience', 'immigration policy',
  'water conservation', 'workplace automation', 'genetic engineering', 'art history',
  'international trade', 'volcanology', 'child development', 'renewable transport',
  'nutrition science', 'media literacy', 'wildlife conservation', 'quantum computing',
  'urban agriculture', 'sleep science', 'coral reef ecosystems', 'remote work culture',
  'microfinance', 'astrophysics', 'forensic science', 'ancient trade routes',
  'plastic pollution', 'vaccine development', 'renewable materials', 'social media impact',
  'polar research', 'aviation history', 'music cognition', 'urban wildlife',
  'deep sea exploration', 'food security', 'digital privacy', 'anthropology',
  'volcán tourism', 'labour economics'
].filter((t, i, arr) => arr.indexOf(t) === i);

export const ACADEMIC_ADJECTIVES = [
  'significant', 'considerable', 'unprecedented', 'controversial', 'fundamental',
  'gradual', 'complex', 'sustainable', 'innovative', 'measurable', 'widespread',
  'inevitable', 'profound', 'incremental', 'systemic', 'transformative'
];

export const ACADEMIC_VERBS = [
  'demonstrates', 'suggests', 'indicates', 'reveals', 'undermines', 'reinforces',
  'contributes to', 'accounts for', 'correlates with', 'challenges', 'complicates',
  'facilitates', 'mitigates', 'exacerbates', 'stems from', 'gives rise to'
];

export const CONNECTORS = [
  'However', 'Moreover', 'Consequently', 'Nevertheless', 'In contrast', 'As a result',
  'Furthermore', 'On the other hand', 'In particular', 'Notably', 'By comparison',
  'Subsequently'
];

// Word bank used for fill-in-the-blank distractors and drag-word items,
// grouped so distractors are plausible (same part of speech / register).
export const BLANK_WORD_GROUPS = {
  nouns: ['impact', 'outcome', 'framework', 'initiative', 'evidence', 'consensus',
    'trend', 'infrastructure', 'population', 'ecosystem', 'policy', 'mechanism',
    'variable', 'phenomenon', 'strategy', 'resource', 'demographic', 'hypothesis'],
  change_nouns: ['increase', 'decline', 'surge', 'shift', 'reduction', 'expansion',
    'downturn', 'resurgence', 'slowdown', 'rebound', 'contraction', 'boom'],
  verbs: ['increase', 'decline', 'emerge', 'sustain', 'disrupt', 'regulate',
    'accelerate', 'diminish', 'restore', 'implement', 'assess', 'adapt',
    'generate', 'preserve', 'undermine', 'stabilize'],
  adjectives: ['viable', 'rigorous', 'adverse', 'comprehensive', 'marginal',
    'robust', 'volatile', 'coherent', 'sparse', 'resilient', 'ambiguous', 'nascent'],
  adverbs: ['significantly', 'gradually', 'primarily', 'increasingly', 'rarely',
    'consistently', 'notably', 'marginally', 'substantially', 'ultimately']
};

// Short factual Q/A pairs for "Answer Short Question" speaking task.
export const SHORT_QA = [
  ['What do you call a doctor who treats teeth?', 'a dentist'],
  ['What is the opposite of "hot"?', 'cold'],
  ['How many days are there in a leap year?', '366'],
  ['What planet is known as the Red Planet?', 'Mars'],
  ['What gas do plants absorb from the atmosphere?', 'carbon dioxide'],
  ['What do you call a person who studies the stars?', 'an astronomer'],
  ['What is the freezing point of water in Celsius?', 'zero degrees'],
  ['What is the largest ocean on Earth?', 'the Pacific Ocean'],
  ['What do bees produce?', 'honey'],
  ['What organ pumps blood through the body?', 'the heart'],
  ['What do you call the study of living organisms?', 'biology'],
  ['What is the capital city of Japan?', 'Tokyo'],
  ['What instrument is used to measure temperature?', 'a thermometer'],
  ['What do you call a shape with three sides?', 'a triangle'],
  ['What natural satellite orbits the Earth?', 'the Moon'],
  ['What do you call water that has turned to gas?', 'steam or vapour'],
  ['What is the study of earthquakes called?', 'seismology'],
  ['What do you call a person who flies a plane?', 'a pilot'],
  ['How many players are on a standard football team?', 'eleven'],
  ['What is the chemical symbol for gold?', 'Au'],
  ['What do you call a baby dog?', 'a puppy'],
  ['What season comes after winter?', 'spring'],
  ['What is the tallest mountain in the world?', 'Mount Everest'],
  ['What do you call the process by which plants make food?', 'photosynthesis'],
  ['What is the currency used in the United Kingdom?', 'the pound sterling'],
  ['What do you call a person who studies rocks?', 'a geologist'],
  ['What is the smallest prime number?', 'two'],
  ['What do you call the outer layer of the Earth?', 'the crust'],
  ['What gas makes up most of the Earth\'s atmosphere?', 'nitrogen'],
  ['What do you call a group of wolves?', 'a pack'],
  ['What is the hardest natural substance on Earth?', 'diamond'],
  ['What do you call a person who repairs cars?', 'a mechanic'],
  ['What is the boiling point of water in Celsius?', 'one hundred degrees'],
  ['What do you call a doctor for animals?', 'a veterinarian'],
  ['What is the longest river in the world?', 'the Nile'],
  ['What do you call the study of weather?', 'meteorology'],
  ['How many continents are there?', 'seven'],
  ['What do you call a person who writes books?', 'an author'],
  ['What is the main language spoken in Brazil?', 'Portuguese'],
  ['What do you call a place where books are kept?', 'a library'],
  ['What organ is primarily responsible for filtering blood?', 'the kidneys'],
  ['What do you call the process of water turning to ice?', 'freezing'],
  ['What is the largest planet in our solar system?', 'Jupiter'],
  ['What do you call a person who teaches students?', 'a teacher'],
  ['What is the study of numbers and calculations called?', 'mathematics'],
  ['What do you call a building where money is kept?', 'a bank'],
  ['How many sides does a hexagon have?', 'six'],
  ['What do you call a person who studies the past?', 'a historian'],
  ['What is the primary source of energy for Earth?', 'the sun'],
  ['What do you call a young cat?', 'a kitten'],
];

// Essay prompt stems (Writing: Essay), designed to be answered in ~200-300 words.
export const ESSAY_PROMPT_STEMS = [
  'Some people believe that {topic} brings more benefits than drawbacks, while others disagree. Discuss both views and give your own opinion.',
  'To what extent do you agree that government funding should prioritize {topic} over other areas? Give reasons for your answer.',
  'Many argue that progress in {topic} has changed society more than any other development in the past 50 years. Discuss.',
  'Some people think individuals are responsible for addressing challenges in {topic}, while others think it is the government\'s duty. Discuss both views.',
  'Do the advantages of recent developments in {topic} outweigh the disadvantages? Support your opinion with reasons and examples.',
  'It is often said that {topic} will define the next generation more than any previous era. To what extent do you agree or disagree?',
];

// Summarize Written Text source-passage templates (paragraph builders).
export const SWT_OPENERS = [
  'Over the past two decades, {topic} has undergone {adj} change, prompting researchers to reconsider long-held assumptions.',
  'Few areas of modern life have attracted as much scholarly attention as {topic}, largely because its effects are {adj} and far-reaching.',
  'The rapid evolution of {topic} has forced policymakers to confront questions that seemed unimaginable a generation ago.',
  'Researchers studying {topic} have identified a {adj} shift in patterns that were once considered stable.',
];

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Scenario stems for "Respond to a Situation" (added to PTE Academic Aug 2025).
// Each describes a real-world situation the speaker must respond to appropriately —
// {W} is a placeholder for a person/role, {topic} for a subject-matter hook where useful.
export const SITUATION_STEMS = [
  'You borrowed a {W}\'s laptop charger and accidentally damaged it. Call and explain what happened, apologize, and offer to fix the situation.',
  'You are going to miss an important {topic} class due to a doctor\'s appointment. Leave a voicemail for your {W} explaining the situation and asking what you\'ll need to catch up on.',
  'A {W} asks for your honest opinion on a presentation about {topic} they just gave, which had some weak points. Respond diplomatically but honestly.',
  'You need to ask your {W} for an extension on a {topic} assignment due to unforeseen circumstances. Explain the situation and make your request politely.',
  'Your {W} invited you to an event that conflicts with a prior commitment related to {topic}. Decline politely and suggest an alternative.',
  'You noticed a {W} made a factual error during a discussion about {topic}. Politely point out the mistake without embarrassing them.',
  'A new {W} joining your {topic} project seems overwhelmed. Offer to help and suggest how they might get up to speed.',
  'You want to recommend a change to how your team approaches {topic} to your {W}. Explain your suggestion and its benefits.',
  'You accidentally scheduled two meetings about {topic} at the same time, one with a {W}. Call to reschedule and apologize for the confusion.',
  'A {W} asks you to explain a complex concept in {topic} to someone unfamiliar with the subject. Give a clear, simple explanation.',
];

export const SITUATION_ROLES = ['classmate', 'colleague', 'professor', 'manager', 'neighbor', 'teammate', 'client', 'roommate'];

export function pickN(arr, n) {
  const copy = [...arr];
  const out = [];
  while (out.length < n && copy.length) {
    const idx = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

export function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
