export type MatchItemKind = 'text' | 'emoji' | 'multi-emoji' | 'color' | 'shape' | 'shadow';

export interface MatchItemVisual {
  kind: MatchItemKind;
  /** Primary display text/emoji (or hex color for `color`, shape name for `shape`) */
  value: string;
  /** Optional small caption under the visual */
  label?: string;
  /** Spoken label when child taps or starts round */
  spoken: string;
  /** Repeat count for `multi-emoji` */
  repeatCount?: number;
}

export interface MatchPair {
  id: string;
  left: MatchItemVisual;
  right: MatchItemVisual;
}

export interface MatchTheme {
  id: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  prompt: string;
  spokenPrompt: string;
  hint: string;
  icon: string;
  accent: string;
  badge?: string;
  pairs: readonly MatchPair[];
}

const UPPER_LOWER_PAIRS: MatchPair[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => ({
  id: `case-${ch}`,
  left: { kind: 'text', value: ch, spoken: `Big ${ch}` },
  right: { kind: 'text', value: ch.toLowerCase(), spoken: `Small ${ch.toLowerCase()}` },
}));

const LETTER_PICTURE_LIST: Array<[string, string, string]> = [
  ['A', '🍎', 'Apple'],
  ['B', '⚽', 'Ball'],
  ['C', '🐱', 'Cat'],
  ['D', '🐶', 'Dog'],
  ['E', '🐘', 'Elephant'],
  ['F', '🐠', 'Fish'],
  ['G', '🍇', 'Grapes'],
  ['H', '🏠', 'House'],
  ['I', '🍦', 'Ice Cream'],
  ['J', '🧃', 'Juice'],
  ['K', '🪁', 'Kite'],
  ['L', '🦁', 'Lion'],
  ['M', '🐵', 'Monkey'],
  ['N', '🪺', 'Nest'],
  ['O', '🍊', 'Orange'],
  ['P', '🐧', 'Penguin'],
  ['Q', '👑', 'Queen'],
  ['R', '🌈', 'Rainbow'],
  ['S', '☀️', 'Sun'],
  ['T', '🐯', 'Tiger'],
  ['U', '☂️', 'Umbrella'],
  ['V', '🎻', 'Violin'],
  ['W', '🍉', 'Watermelon'],
  ['X', '🎄', 'Xmas Tree'],
  ['Y', '🧶', 'Yarn'],
  ['Z', '🦓', 'Zebra'],
];

const LETTER_PICTURE_PAIRS: MatchPair[] = LETTER_PICTURE_LIST.map(([letter, emoji, name]) => ({
  id: `lp-${letter}`,
  left: { kind: 'text', value: letter, spoken: letter },
  right: { kind: 'emoji', value: emoji, label: name, spoken: `${letter} for ${name}` },
}));

const NUMBER_OBJECT_EMOJIS = ['🍎', '⭐', '🍓', '🐥', '🌼', '🎈', '🐠', '🍪', '🚗', '🦋'];

const NUMBER_OBJECT_PAIRS: MatchPair[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num, idx) => ({
  id: `num-${num}`,
  left: { kind: 'text', value: String(num), spoken: String(num) },
  right: {
    kind: 'multi-emoji',
    value: NUMBER_OBJECT_EMOJIS[idx % NUMBER_OBJECT_EMOJIS.length],
    repeatCount: num,
    spoken: `${num} items`,
  },
}));

const SHAPE_PAIRS: MatchPair[] = [
  {
    id: 'shape-circle',
    left: { kind: 'shape', value: 'circle', label: 'Circle', spoken: 'Circle' },
    right: { kind: 'emoji', value: '⚽', label: 'Ball', spoken: 'Ball' },
  },
  {
    id: 'shape-triangle',
    left: { kind: 'shape', value: 'triangle', label: 'Triangle', spoken: 'Triangle' },
    right: { kind: 'emoji', value: '🍕', label: 'Pizza', spoken: 'Pizza slice' },
  },
  {
    id: 'shape-square',
    left: { kind: 'shape', value: 'square', label: 'Square', spoken: 'Square' },
    right: { kind: 'emoji', value: '🎁', label: 'Gift', spoken: 'Gift box' },
  },
  {
    id: 'shape-rectangle',
    left: { kind: 'shape', value: 'rectangle', label: 'Rectangle', spoken: 'Rectangle' },
    right: { kind: 'emoji', value: '🚪', label: 'Door', spoken: 'Door' },
  },
  {
    id: 'shape-star',
    left: { kind: 'shape', value: 'star', label: 'Star', spoken: 'Star' },
    right: { kind: 'emoji', value: '🌟', label: 'Sky Star', spoken: 'Twinkling star' },
  },
  {
    id: 'shape-heart',
    left: { kind: 'shape', value: 'heart', label: 'Heart', spoken: 'Heart' },
    right: { kind: 'emoji', value: '💝', label: 'Love Box', spoken: 'Heart box' },
  },
  {
    id: 'shape-oval',
    left: { kind: 'shape', value: 'oval', label: 'Oval', spoken: 'Oval' },
    right: { kind: 'emoji', value: '🥚', label: 'Egg', spoken: 'Egg' },
  },
  {
    id: 'shape-diamond',
    left: { kind: 'shape', value: 'diamond', label: 'Diamond', spoken: 'Diamond' },
    right: { kind: 'emoji', value: '🪁', label: 'Kite', spoken: 'Kite' },
  },
];

const COLOR_PAIRS: MatchPair[] = [
  {
    id: 'col-red',
    left: { kind: 'color', value: '#ef476f', label: 'Red', spoken: 'Red' },
    right: { kind: 'emoji', value: '🍓', label: 'Strawberry', spoken: 'Red strawberry' },
  },
  {
    id: 'col-yellow',
    left: { kind: 'color', value: '#ffd166', label: 'Yellow', spoken: 'Yellow' },
    right: { kind: 'emoji', value: '🍌', label: 'Banana', spoken: 'Yellow banana' },
  },
  {
    id: 'col-green',
    left: { kind: 'color', value: '#43c98d', label: 'Green', spoken: 'Green' },
    right: { kind: 'emoji', value: '🐸', label: 'Frog', spoken: 'Green frog' },
  },
  {
    id: 'col-blue',
    left: { kind: 'color', value: '#3da9fc', label: 'Blue', spoken: 'Blue' },
    right: { kind: 'emoji', value: '🐳', label: 'Whale', spoken: 'Blue whale' },
  },
  {
    id: 'col-orange',
    left: { kind: 'color', value: '#ff9248', label: 'Orange', spoken: 'Orange' },
    right: { kind: 'emoji', value: '🥕', label: 'Carrot', spoken: 'Orange carrot' },
  },
  {
    id: 'col-purple',
    left: { kind: 'color', value: '#9b6bf2', label: 'Purple', spoken: 'Purple' },
    right: { kind: 'emoji', value: '🍇', label: 'Grapes', spoken: 'Purple grapes' },
  },
  {
    id: 'col-pink',
    left: { kind: 'color', value: '#ff79b0', label: 'Pink', spoken: 'Pink' },
    right: { kind: 'emoji', value: '🦩', label: 'Flamingo', spoken: 'Pink flamingo' },
  },
  {
    id: 'col-brown',
    left: { kind: 'color', value: '#9c6644', label: 'Brown', spoken: 'Brown' },
    right: { kind: 'emoji', value: '🧸', label: 'Teddy', spoken: 'Brown teddy bear' },
  },
];

const ANIMAL_FOOD_PAIRS: MatchPair[] = [
  {
    id: 'af-monkey',
    left: { kind: 'emoji', value: '🐒', label: 'Monkey', spoken: 'Monkey' },
    right: { kind: 'emoji', value: '🍌', label: 'Banana', spoken: 'Banana' },
  },
  {
    id: 'af-rabbit',
    left: { kind: 'emoji', value: '🐰', label: 'Rabbit', spoken: 'Rabbit' },
    right: { kind: 'emoji', value: '🥕', label: 'Carrot', spoken: 'Carrot' },
  },
  {
    id: 'af-cat',
    left: { kind: 'emoji', value: '🐱', label: 'Cat', spoken: 'Cat' },
    right: { kind: 'emoji', value: '🥛', label: 'Milk', spoken: 'Milk' },
  },
  {
    id: 'af-bear',
    left: { kind: 'emoji', value: '🐻', label: 'Bear', spoken: 'Bear' },
    right: { kind: 'emoji', value: '🍯', label: 'Honey', spoken: 'Honey' },
  },
  {
    id: 'af-dog',
    left: { kind: 'emoji', value: '🐶', label: 'Dog', spoken: 'Dog' },
    right: { kind: 'emoji', value: '🦴', label: 'Bone', spoken: 'Bone' },
  },
  {
    id: 'af-mouse',
    left: { kind: 'emoji', value: '🐭', label: 'Mouse', spoken: 'Mouse' },
    right: { kind: 'emoji', value: '🧀', label: 'Cheese', spoken: 'Cheese' },
  },
  {
    id: 'af-panda',
    left: { kind: 'emoji', value: '🐼', label: 'Panda', spoken: 'Panda' },
    right: { kind: 'emoji', value: '🎋', label: 'Bamboo', spoken: 'Bamboo' },
  },
  {
    id: 'af-cow',
    left: { kind: 'emoji', value: '🐄', label: 'Cow', spoken: 'Cow' },
    right: { kind: 'emoji', value: '🌿', label: 'Grass', spoken: 'Grass' },
  },
];

const GO_TOGETHER_PAIRS: MatchPair[] = [
  {
    id: 'gt-brush',
    left: { kind: 'emoji', value: '🪥', label: 'Brush', spoken: 'Toothbrush' },
    right: { kind: 'emoji', value: '🦷', label: 'Teeth', spoken: 'Teeth' },
  },
  {
    id: 'gt-shoe',
    left: { kind: 'emoji', value: '👟', label: 'Shoe', spoken: 'Shoe' },
    right: { kind: 'emoji', value: '🧦', label: 'Sock', spoken: 'Sock' },
  },
  {
    id: 'gt-pencil',
    left: { kind: 'emoji', value: '✏️', label: 'Pencil', spoken: 'Pencil' },
    right: { kind: 'emoji', value: '📓', label: 'Book', spoken: 'Notebook' },
  },
  {
    id: 'gt-key',
    left: { kind: 'emoji', value: '🔑', label: 'Key', spoken: 'Key' },
    right: { kind: 'emoji', value: '🔒', label: 'Lock', spoken: 'Lock' },
  },
  {
    id: 'gt-rain',
    left: { kind: 'emoji', value: '🌧️', label: 'Rain', spoken: 'Rain' },
    right: { kind: 'emoji', value: '☂️', label: 'Umbrella', spoken: 'Umbrella' },
  },
  {
    id: 'gt-spoon',
    left: { kind: 'emoji', value: '🥄', label: 'Spoon', spoken: 'Spoon' },
    right: { kind: 'emoji', value: '🥣', label: 'Bowl', spoken: 'Bowl' },
  },
  {
    id: 'gt-bird',
    left: { kind: 'emoji', value: '🐦', label: 'Bird', spoken: 'Bird' },
    right: { kind: 'emoji', value: '🪺', label: 'Nest', spoken: 'Nest' },
  },
  {
    id: 'gt-bee',
    left: { kind: 'emoji', value: '🐝', label: 'Bee', spoken: 'Bee' },
    right: { kind: 'emoji', value: '🌼', label: 'Flower', spoken: 'Flower' },
  },
];

const SHADOW_ITEMS: Array<[string, string]> = [
  ['🐶', 'Dog'],
  ['🐘', 'Elephant'],
  ['🦁', 'Lion'],
  ['🦋', 'Butterfly'],
  ['🦆', 'Duck'],
  ['🚀', 'Rocket'],
  ['🚗', 'Car'],
  ['🌳', 'Tree'],
  ['👑', 'Crown'],
  ['🐟', 'Fish'],
  ['🐸', 'Frog'],
  ['🐢', 'Turtle'],
];

const SHADOW_PAIRS: MatchPair[] = SHADOW_ITEMS.map(([emoji, name], idx) => ({
  id: `sh-${idx}`,
  left: { kind: 'emoji', value: emoji, label: name, spoken: name },
  right: { kind: 'shadow', value: emoji, spoken: `Shadow of ${name}` },
}));

const OPPOSITE_PAIRS: MatchPair[] = [
  {
    id: 'opp-day',
    left: { kind: 'emoji', value: '☀️', label: 'Day', spoken: 'Day' },
    right: { kind: 'emoji', value: '🌙', label: 'Night', spoken: 'Night' },
  },
  {
    id: 'opp-hot',
    left: { kind: 'emoji', value: '🔥', label: 'Hot', spoken: 'Hot' },
    right: { kind: 'emoji', value: '🧊', label: 'Cold', spoken: 'Cold' },
  },
  {
    id: 'opp-happy',
    left: { kind: 'emoji', value: '😄', label: 'Happy', spoken: 'Happy' },
    right: { kind: 'emoji', value: '😢', label: 'Sad', spoken: 'Sad' },
  },
  {
    id: 'opp-big',
    left: { kind: 'emoji', value: '🐘', label: 'Big', spoken: 'Big' },
    right: { kind: 'emoji', value: '🐜', label: 'Small', spoken: 'Small' },
  },
  {
    id: 'opp-fast',
    left: { kind: 'emoji', value: '🐇', label: 'Fast', spoken: 'Fast' },
    right: { kind: 'emoji', value: '🐢', label: 'Slow', spoken: 'Slow' },
  },
  {
    id: 'opp-up',
    left: { kind: 'emoji', value: '⬆️', label: 'Up', spoken: 'Up' },
    right: { kind: 'emoji', value: '⬇️', label: 'Down', spoken: 'Down' },
  },
];

export const MATCH_THEMES: readonly MatchTheme[] = [
  {
    id: 'match-case',
    title: 'Capital ↔ Small',
    shortTitle: 'Capital ↔ Small',
    subtitle: 'Match A with a',
    prompt: 'Match each BIG letter to its small letter!',
    spokenPrompt: 'Draw a line to match each capital letter to its small letter.',
    hint: 'Drag from a dot on the left to its matching letter on the right, or tap both cards!',
    icon: 'Aa',
    accent: '#ff70a6',
    badge: 'LKG',
    pairs: UPPER_LOWER_PAIRS,
  },
  {
    id: 'match-letter-pic',
    title: 'Letter ↔ Picture',
    shortTitle: 'Letter ↔ Picture',
    subtitle: 'A is for Apple!',
    prompt: 'Match each letter to its picture!',
    spokenPrompt: 'Match each letter to the picture that starts with that sound.',
    hint: 'Tap any picture to hear its name and starting letter!',
    icon: '🍎',
    accent: '#ff8a5c',
    badge: 'LKG',
    pairs: LETTER_PICTURE_PAIRS,
  },
  {
    id: 'match-num-obj',
    title: 'Number ↔ Objects',
    shortTitle: 'Number ↔ Objects',
    subtitle: 'Match counts 1 to 10',
    prompt: 'Match each number to its matching group!',
    spokenPrompt: 'Count the objects on the right and match them to the number on the left.',
    hint: 'Count carefully before connecting the line!',
    icon: '🔢',
    accent: '#46b6ee',
    pairs: NUMBER_OBJECT_PAIRS,
  },
  {
    id: 'match-shapes',
    title: 'Shape Match',
    shortTitle: 'Shape Match',
    subtitle: 'Shapes in real life',
    prompt: 'Match each shape to an object shaped like it!',
    spokenPrompt: 'Match each shape to the real-life object with the same shape.',
    hint: 'Look at the edges and corners of each shape!',
    icon: '🔺',
    accent: '#7c62f0',
    pairs: SHAPE_PAIRS,
  },
  {
    id: 'match-colors',
    title: 'Color Match',
    shortTitle: 'Color Match',
    subtitle: 'Match bright colors',
    prompt: 'Match each color to something of that color!',
    spokenPrompt: 'Match each color splash to the picture with the same color.',
    hint: 'Look closely at the paint splash on the left!',
    icon: '🎨',
    accent: '#54c99b',
    pairs: COLOR_PAIRS,
  },
  {
    id: 'match-animal-food',
    title: 'Animal ↔ Food',
    shortTitle: 'Animal ↔ Food',
    subtitle: 'Who eats what?',
    prompt: 'Match each animal to its favorite food!',
    spokenPrompt: 'Match each hungry animal to its favorite food.',
    hint: 'Think about what monkeys, rabbits, and cats love to eat!',
    icon: '🐒',
    accent: '#ffb347',
    pairs: ANIMAL_FOOD_PAIRS,
  },
  {
    id: 'match-go-together',
    title: 'Go Together',
    shortTitle: 'Go Together',
    subtitle: 'Daily life pairs',
    prompt: 'Match things that go together!',
    spokenPrompt: 'Match each item on the left with what goes together on the right.',
    hint: 'Think about everyday pairs like shoe and sock!',
    icon: '🤝',
    accent: '#57b8ff',
    pairs: GO_TOGETHER_PAIRS,
  },
  {
    id: 'match-shadow',
    title: 'Shadow Match',
    shortTitle: 'Shadow Match',
    subtitle: 'Find the matching shadow',
    prompt: 'Match each picture to its dark shadow!',
    spokenPrompt: 'Look closely at the shapes and match each picture to its shadow.',
    hint: 'Look at the outline, ears, legs, or wings!',
    icon: '👥',
    accent: '#8566e8',
    badge: 'FUN',
    pairs: SHADOW_PAIRS,
  },
  {
    id: 'match-opposites',
    title: 'Opposites',
    shortTitle: 'Opposites',
    subtitle: 'Day ↔ Night, Big ↔ Small',
    prompt: 'Match each picture to its opposite!',
    spokenPrompt: 'Match each picture to its opposite.',
    hint: 'Opposite means completely different — like hot and cold!',
    icon: '☯️',
    accent: '#f06ea9',
    pairs: OPPOSITE_PAIRS,
  },
];
