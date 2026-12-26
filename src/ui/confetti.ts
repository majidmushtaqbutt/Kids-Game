const CONFETTI_COLORS = ['#ff70a6', '#ffd166', '#5cd4a6', '#46b6ee', '#9c73f5', '#ff9d5c'];
const WIN_EMOJIS = ['⭐', '🌟', '🎉', '✨', '🏆', '🎊'];
const LOSE_EMOJIS = ['💧', '☁️', '🫧', '💛'];

function reducedMotion(): boolean {
  return (
    typeof document === 'undefined' ||
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

export function burstConfetti(pieceCount = 34): void {
  if (reducedMotion()) return;

  const layer = document.createElement('div');
  layer.className = 'confetti-layer';

  for (let i = 0; i < pieceCount; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    piece.style.animationDelay = `${Math.random() * 0.45}s`;
    piece.style.animationDuration = `${1.4 + Math.random() * 0.9}s`;
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    layer.appendChild(piece);
  }

  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), 2600);
}

/** Dramatic victory burst with floating stars, trophies, and confetti */
export function burstVictoryEffect(): void {
  burstConfetti(58);
  if (reducedMotion()) return;

  const layer = document.createElement('div');
  layer.className = 'confetti-layer';

  for (let i = 0; i < 16; i++) {
    const star = document.createElement('div');
    star.className = 'fx-emoji-pop';
    star.textContent = WIN_EMOJIS[i % WIN_EMOJIS.length];
    star.style.left = `${10 + Math.random() * 80}%`;
    star.style.top = `${25 + Math.random() * 45}%`;
    star.style.animationDelay = `${Math.random() * 0.35}s`;
    layer.appendChild(star);
  }

  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), 2200);
}

/** Gentle, playful "oops / try again" cloud-drop effect on lose */
export function burstOopsEffect(): void {
  if (reducedMotion()) return;

  const layer = document.createElement('div');
  layer.className = 'confetti-layer fx-oops-tint';

  for (let i = 0; i < 18; i++) {
    const drop = document.createElement('div');
    drop.className = 'fx-rain-drop';
    drop.textContent = LOSE_EMOJIS[i % LOSE_EMOJIS.length];
    drop.style.left = `${5 + Math.random() * 90}%`;
    drop.style.animationDelay = `${Math.random() * 0.55}s`;
    drop.style.animationDuration = `${1.3 + Math.random() * 0.7}s`;
    layer.appendChild(drop);
  }

  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), 2200);
}

/** Small sparkle pulse anchored near a placed tile */
export function burstMiniSparkle(x: number, y: number): void {
  if (reducedMotion()) return;

  const layer = document.createElement('div');
  layer.className = 'confetti-layer';

  for (let i = 0; i < 6; i++) {
    const dot = document.createElement('div');
    dot.className = 'fx-spark';
    const angle = (Math.PI * 2 * i) / 6;
    const dist = 28 + Math.random() * 18;
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    dot.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    dot.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    dot.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
    layer.appendChild(dot);
  }

  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), 650);
}
