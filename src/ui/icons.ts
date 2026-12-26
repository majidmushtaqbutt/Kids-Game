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
  { label: string; emoji: string; description: string }
> = {
  all: { label: 'All Worlds', emoji: '✨', description: 'Every puzzle & game' },
  math: { label: 'Numbers & Math', emoji: '🔢', description: 'Count, match & add' },
  logic: { label: 'Logic & Patterns', emoji: '🧩', description: 'Think & spot clues' },
  matching: { label: 'Match Puzzle', emoji: '🔗', description: 'Match the following' },
  memory: { label: 'Memory', emoji: '🧠', description: 'Coming soon!' },
  shapes: { label: 'Shapes', emoji: '🔷', description: 'Coming soon!' },
  words: { label: 'Letters & ABC', emoji: '🔤', description: 'Alphabet puzzles' },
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
