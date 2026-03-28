const gameContainer = document.getElementById('gameContainer');
const road = document.getElementById('road');
const laneLines = document.getElementById('laneLines');
const playerCar = document.getElementById('playerCar');
const scoreEl = document.getElementById('score');
const bestScoreEl = document.getElementById('bestScore');
const lapsEl = document.getElementById('laps');
const speedEl = document.getElementById('speed');
const finalScoreEl = document.getElementById('finalScore');
const finalLapsEl = document.getElementById('finalLaps');
const startOverlay = document.getElementById('startOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');
const startBtn = document.getElementById('startBtn');
const overlayStartBtn = document.getElementById('overlayStartBtn');
const restartBtn = document.getElementById('restartBtn');
const muteBtn = document.getElementById('muteBtn');
const leftBtn = document.getElementById('leftBtn');
const rightBtn = document.getElementById('rightBtn');

playerCar.innerHTML = '<div class="glass"></div><div class="hood"></div>';

const enemyClasses = ['enemy', 'enemy alt1', 'enemy alt2', 'enemy alt3'];
const game = {
  running: false,
  score: 0,
  bestScore: Number(localStorage.getItem('carRaceBest') || 0),
  laps: 0,
  speed: 4,
  maxSpeed: 13,
  playerX: 0,
  moveLeft: false,
  moveRight: false,
  animationId: null,
  audioEnabled: true,
  lapProgress: 0,
  spawnCooldown: 0,
};

bestScoreEl.textContent = game.bestScore;

function createLaneLines() {
  laneLines.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const line = document.createElement('div');
    line.className = 'lane-line';
    line.style.top = `${i * 100 - 20}px`;
    laneLines.appendChild(line);
  }
}

function createEnemy(startY = -160) {
  const enemy = document.createElement('div');
  enemy.className = enemyClasses[Math.floor(Math.random() * enemyClasses.length)];
  enemy.innerHTML = '<div class="glass"></div><div class="hood"></div>';
  enemy.dataset.y = startY;

  const roadWidth = road.clientWidth;
  const lanes = [roadWidth * 0.18, roadWidth * 0.5, roadWidth * 0.82];
  const width = 56;
  const center = lanes[Math.floor(Math.random() * lanes.length)];
  enemy.style.right = `${Math.max(0, Math.min(roadWidth - width, center - width / 2))}px`;
  enemy.style.top = `${startY}px`;
  enemy.classList.add('car');
  road.appendChild(enemy);
}

function resetEnemies() {
  road.querySelectorAll('.enemy').forEach(el => el.remove());
  createEnemy(-180);
  createEnemy(-420);
  createEnemy(-700);
}

function resetGame() {
  game.score = 0;
  game.laps = 0;
  game.speed = 4;
  game.playerX = road.clientWidth / 2 - playerCar.clientWidth / 2;
  game.lapProgress = 0;
  game.spawnCooldown = 0;
  scoreEl.textContent = '0';
  lapsEl.textContent = '0';
  speedEl.textContent = '1';
  playerCar.style.right = `${game.playerX}px`;
  finalScoreEl.textContent = '0';
  finalLapsEl.textContent = '0';
  resetEnemies();
  createLaneLines();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function rectsOverlap(a, b) {
  return !(
    a.bottom < b.top ||
    a.top > b.bottom ||
    a.right < b.left ||
    a.left > b.right
  );
}

function updateLaneLines() {
  laneLines.querySelectorAll('.lane-line').forEach((line) => {
    const currentTop = parseFloat(line.style.top);
    let nextTop = currentTop + game.speed + 2;
    if (nextTop > road.clientHeight) nextTop = -90;
    line.style.top = `${nextTop}px`;
  });
}

function beep(frequency, duration, type = 'square', volume = 0.02) {
  if (!game.audioEnabled) return;
  try {
    const ctx = beep.ctx || new (window.AudioContext || window.webkitAudioContext)();
    beep.ctx = ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.value = volume;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration / 1000);
  } catch (e) {
    // Ignore audio errors silently.
  }
}

function updateEnemies() {
  const enemies = road.querySelectorAll('.enemy');
  const playerRect = playerCar.getBoundingClientRect();

  enemies.forEach((enemy) => {
    let y = Number(enemy.dataset.y) + game.speed + 1.5;
    enemy.dataset.y = y;
    enemy.style.top = `${y}px`;

    if (rectsOverlap(playerRect, enemy.getBoundingClientRect())) {
      endGame();
      return;
    }

    if (y > road.clientHeight + 130) {
      enemy.remove();
      createEnemy(-Math.random() * 300 - 140);
      game.score += 10;
      scoreEl.textContent = game.score;
      beep(520, 60, 'triangle', 0.015);
    }
  });

  if (game.spawnCooldown <= 0 && road.querySelectorAll('.enemy').length < 4 && Math.random() < 0.01) {
    createEnemy(-200);
    game.spawnCooldown = 100;
  } else {
    game.spawnCooldown -= 1;
  }
}

function updatePlayer() {
  const step = 7;
  // لأننا بنستخدم الخاصية right في CSS، التحريك يمين يقلل القيمة والتحريك شمال يزيدها.
  if (game.moveLeft) game.playerX -= step;
  if (game.moveRight) game.playerX += step;
  game.playerX = clamp(game.playerX, 0, road.clientWidth - playerCar.clientWidth);
  playerCar.style.right = `${game.playerX}px`;
}

function updateProgress() {
  game.lapProgress += game.speed;
  if (game.lapProgress >= 1600) {
    game.lapProgress = 0;
    game.laps += 1;
    lapsEl.textContent = game.laps;
    game.speed = clamp(game.speed + 0.6, 4, game.maxSpeed);
    speedEl.textContent = game.speed.toFixed(1);
    beep(740, 120, 'sawtooth', 0.025);
  }
}

function loop() {
  if (!game.running) return;
  updatePlayer();
  updateLaneLines();
  updateEnemies();
  updateProgress();
  game.animationId = requestAnimationFrame(loop);
}

function startGame() {
  resetGame();
  game.running = true;
  startOverlay.classList.add('hidden');
  startOverlay.classList.remove('visible');
  gameOverOverlay.classList.add('hidden');
  beep(440, 100, 'square', 0.02);
  cancelAnimationFrame(game.animationId);
  loop();
}

function endGame() {
  if (!game.running) return;
  game.running = false;
  cancelAnimationFrame(game.animationId);
  game.bestScore = Math.max(game.bestScore, game.score);
  localStorage.setItem('carRaceBest', String(game.bestScore));
  bestScoreEl.textContent = game.bestScore;
  finalScoreEl.textContent = game.score;
  finalLapsEl.textContent = game.laps;
  gameOverOverlay.classList.remove('hidden');
  gameOverOverlay.classList.add('visible');
  beep(180, 250, 'sawtooth', 0.04);
}

function setMove(direction, state) {
  if (direction === 'left') game.moveLeft = state;
  if (direction === 'right') game.moveRight = state;
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') setMove('left', true);
  if (e.key === 'ArrowRight') setMove('right', true);
  if (e.key === ' ' || e.key === 'Enter') {
    if (!game.running) startGame();
  }
  if (e.key.toLowerCase() === 'r') startGame();
  if (e.key.toLowerCase() === 'm') toggleMute();
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft') setMove('left', false);
  if (e.key === 'ArrowRight') setMove('right', false);
});

function bindTouch(button, direction) {
  const start = (e) => { e.preventDefault(); setMove(direction, true); };
  const end = (e) => { e.preventDefault(); setMove(direction, false); };
  button.addEventListener('touchstart', start, { passive: false });
  button.addEventListener('touchend', end, { passive: false });
  button.addEventListener('mousedown', start);
  button.addEventListener('mouseup', end);
  button.addEventListener('mouseleave', end);
}

function toggleMute() {
  game.audioEnabled = !game.audioEnabled;
  muteBtn.textContent = game.audioEnabled ? 'كتم الصوت' : 'تشغيل الصوت';
}

bindTouch(leftBtn, 'left');
bindTouch(rightBtn, 'right');
startBtn.addEventListener('click', startGame);
overlayStartBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
muteBtn.addEventListener('click', toggleMute);
window.addEventListener('resize', resetGame);

resetGame();
