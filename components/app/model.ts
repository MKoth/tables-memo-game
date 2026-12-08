export type LessonState = 'learned' | 'progress' | 'ahead';

export type Lesson = {
  id: string;
  title: string;
  icon: string;
  tint: string;
  state: LessonState;
  percent: number;
  parts: string[];
};

export const lessons: Lesson[] = [
  { id: 'ser-estar', title: 'Ser vs Estar', icon: '▣', tint: '#f0e5c7', state: 'progress', percent: 42, parts: ['Ser and estar', 'Places and feelings'] },
  { id: 'numbers', title: 'Numbers', icon: '⚄', tint: '#c9def1', state: 'progress', percent: 40, parts: ['Numbers 0–20', 'Larger numbers'] },
  { id: 'irregular', title: 'Irregular Verbs', icon: '⚿', tint: '#f6df9e', state: 'progress', percent: 18, parts: ['Regular verbs', 'Irregular verbs', 'Common phrases'] },
  { id: 'prepositions', title: 'Prepositions', icon: '☕', tint: '#decbed', state: 'progress', percent: 57, parts: ['Place', 'Direction'] },
  { id: 'reflexive', title: 'Reflexive Verbs', icon: '●', tint: '#d1e6c6', state: 'progress', percent: 25, parts: ['Daily routines', 'Reflexive forms'] },
  { id: 'people', title: 'People', icon: '◉', tint: '#f0d7c8', state: 'progress', percent: 32, parts: ['People and descriptions'] },
  { id: 'animals', title: 'Animals', icon: '♧', tint: '#d9e8c9', state: 'progress', percent: 21, parts: ['Common animals'] },
  { id: 'questions', title: 'Questions', icon: '?', tint: '#d8e2f2', state: 'progress', percent: 15, parts: ['Asking questions'] },
  { id: 'greetings', title: 'Greetings', icon: '✿', tint: '#f2e7cb', state: 'learned', percent: 100, parts: ['First conversations'] },
  { id: 'colors', title: 'Colors', icon: '❀', tint: '#f2d7e0', state: 'learned', percent: 100, parts: ['Basic colors'] },
  { id: 'family', title: 'Family', icon: '☺', tint: '#e5d9f2', state: 'learned', percent: 100, parts: ['Family members'] },
  { id: 'days', title: 'Days & Months', icon: '◍', tint: '#d7e8f5', state: 'learned', percent: 100, parts: ['Days of the week', 'Months'] },
  { id: 'phrases', title: 'Common Phrases', icon: '✎', tint: '#e9e2cf', state: 'learned', percent: 100, parts: ['Everyday phrases'] },
  { id: 'adjectives', title: 'Adjectives', icon: '⬣', tint: '#f5dcc9', state: 'progress', percent: 63, parts: ['Describing things', 'Comparisons'] },
  { id: 'travel', title: 'Travel', icon: '✈', tint: '#d4e5e9', state: 'ahead', percent: 8, parts: ['Getting around', 'At the hotel'] },
  { id: 'food', title: 'Food & Café', icon: '☕', tint: '#f3d9bd', state: 'ahead', percent: 0, parts: ['Ordering', 'Food words'] },
  { id: 'shopping', title: 'Shopping', icon: '◈', tint: '#dfe9d4', state: 'ahead', percent: 0, parts: ['At the store', 'Prices'] },
  { id: 'health', title: 'Health', icon: '✚', tint: '#f3d3d3', state: 'ahead', percent: 0, parts: ['Body parts', 'At the doctor'] },
  { id: 'work', title: 'Work', icon: '⬔', tint: '#d9e2ee', state: 'ahead', percent: 5, parts: ['Jobs', 'Office life'] },
  { id: 'past', title: 'Past Tense', icon: '↩', tint: '#e8dcc8', state: 'ahead', percent: 12, parts: ['Preterite', 'Imperfect'] },
];

export const exercises = [
  { id: 'table', title: 'Hidden word', key: 'table' },
  { id: 'translationChoice', title: 'Translate', key: 'translationChoice' },
  { id: 'wordTransformation', title: 'Bubble letters', key: 'wordTransformation' },
  { id: 'translationMatch', title: 'Match', key: 'translationMatch' },
  { id: 'sentenceTransformation', title: 'Sentence transformation', key: 'sentenceTransformation' },
  { id: 'variantSelection', title: 'Choose the form', key: 'variantSelection' },
  { id: 'translationSpelling', title: 'Spell the translation', key: 'translationSpelling' },
] as const;

export type ExerciseId = (typeof exercises)[number]['key'];
