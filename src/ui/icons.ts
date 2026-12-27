import type { GameCategory } from '../core/types';

export interface NamedItem {
  emoji: string;
  singular: string;
  plural: string;
}

export const COUNTABLE_ITEMS: readonly NamedItem[] = [
  { emoji: '🍎', singular: 'apple', plural: 'apples' },
  { emoji: '🍌', singular: 'banana', plural: 'bananas' },
  { emoji: '🍓', singular: 'strawberry', plural: 'strawberries' },
  { emoji: '🍊', singular: 'orange', plural: 'oranges' },
  { emoji: '🍐', singular: 'pear', plural: 'pears' },
  { emoji: '⭐', singular: 'star', plural: 'stars' },
  { emoji: '🐠', singular: 'fish', plural: 'fish' },
  { emoji: '🦋', singular: 'butterfly', plural: 'butterflies' },
  { emoji: '🚗', singular: 'car', plural: 'cars' },
  { emoji: '🧸', singular: 'teddy bear', plural: 'teddy bears' },
  { emoji: '🌼', singular: 'flower', plural: 'flowers' },
  { emoji: '🐥', singular: 'chick', plural: 'chicks' },
];

export const CATEGORY_META: Record<
  GameCategory | 'all',
  { label: string; emoji: string; description: string; color: string }
> = {
  all: { label: 'All Subjects', emoji: '✨', description: 'Explore every world', color: '#7657e8' },
  math: { label: 'Math', emoji: '🔢', description: 'Count, before, after, between & add', color: '#46b6ee' },
  english: { label: 'English', emoji: '🔤', description: 'Alphabet & missing letters', color: '#ff8f5c' },
  urdu: { label: 'Urdu', emoji: 'ذ', description: 'Haruf from Alif to Zal (ا–ذ)', color: '#42b8a5' },
  matching: { label: 'Match Puzzle', emoji: '🔗', description: 'LKG match the following', color: '#ff70a6' },
  logic: { label: 'Logic & Patterns', emoji: '🧩', description: 'Patterns & odd one out', color: '#9c73f5' },
  memory: { label: 'Memory', emoji: '🧠', description: 'Coming soon!', color: '#7c8ce0' },
  shapes: { label: 'Shapes', emoji: '🔷', description: 'Coming soon!', color: '#54c99b' },
};

export const CHEER_MESSAGES: readonly string[] = [
  'Brilliant work! You earned stars!',
  'Superstar thinking! Way to go!',
  'Hooray! You nailed it!',
  'Awesome job, clever explorer!',
  'Fantastic! Keep shining bright!',
];

export const RETRY_MESSAGES: readonly string[] = [
  'Almost there! Try one more time!',
  'Good thinking! Check the hint and pick again.',
  'Ooh, so close! You can do this!',
];
