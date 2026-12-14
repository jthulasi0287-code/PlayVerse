
// ==========================================
// PLAYVERSE - MAIN JAVASCRIPT
// ==========================================

const STORE = "playverse_data_v4";

const games = [
  { id: "tictactoe", name: "Tic Tac Toe", emoji: "⭕", desc: "Challenge a friend in this classic game.", category: "Strategy" },
  { id: "rps", name: "Rock Paper Scissors", emoji: "✊", desc: "Can you beat the computer?", category: "Quick Play" },
  { id: "number", name: "Number Guessing", emoji: "🔢", desc: "Find the secret number.", category: "Brain Game" },
  { id: "memory", name: "Memory Match", emoji: "🧠", desc: "Match all the hidden pairs.", category: "Puzzle" },
  { id: "snake", name: "Snake", emoji: "🐍", desc: "Eat, grow and avoid crashing.", category: "Arcade" },
  { id: "quiz", name: "Quiz Arena", emoji: "❓", desc: "Test your general knowledge.", category: "Knowledge" },
  { id: "mole", name: "Whack-a-Mole", emoji: "🔨", desc: "Hit as many moles as possible.", category: "Arcade" },
  { id: "flappy", name: "Flappy Bird", emoji: "🐦", desc: "Fly through the obstacles.", category: "Arcade" }
];

const $ = id => document.getElementById(id);

let data = loadData();
let activePlayerId = data.players[0].id;
let currentGame = null;
let soundOn = true;
let gameCleanup = null;
let toastTimer = null;

function loadData() {
  try {
    const saved = localStorage.getItem(STORE);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.players && parsed.players.length) return parsed;
    }

    // Import profiles from the previous PlayVerse version.
    const old = localStorage.getItem("playverse_data_v3");
    if (old) {
      const parsed = JSON.parse(old);
      if (parsed.players && parsed.players.length) {
        parsed.players.forEach(p => {
          p.id ||= makeId();
          p.points ||= 0;
          p.games ||= 0;
        });
        localStorage.setItem(STORE, JSON.stringify(parsed));
        return parsed;
      }
    }
  } catch (error) {
    console.warn("Could not load saved players:", error);
  }

  return {
    players: [{
      id: makeId(),
      name: "Player 1",
      points: 0,
      games: 0
    }]
  };
}

function makeId() {
  return "p_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
}

function saveData() {
  localStorage.setItem(STORE, JSON.stringify(data));
  renderEverything();
}

function player() {
  return data.players.find(p => p.id === activePlayerId) || data.players[0];
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[ch]);
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

function playSound(frequency = 500, duration = 0.09) {
  if (!soundOn) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.07, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
    oscillator.onended = () => ctx.close();
  } catch (_) {}
}

function award(points, countGame = false) {
  const p = player();
  if (!p) return;
  p.points += points;
  if (countGame) p.games += 1;
  saveData();
  if (currentGame) $("gamePoints").textContent = p.points;
  if (points > 0) playSound(700, 0.12);
}

function finishGame(points, message) {
  award(points, true);
  const stage = $("gameStage");
  const result = document.createElement("p");
  result.className = "game-message";
  result.textContent = message + " +" + points + " points!";
  stage.appendChild(result);
}

function renderEverything() {
  const p = player();
  if (!p) return;

  $("sideName").textContent = p.name;
  $("sideAvatar").textContent = p.name.slice(0, 2).toUpperCase();
  $("totalGames").textContent = p.games;
  $("totalPoints").textContent = p.points;
  $("totalPlayers").textContent = data.players.length;

  $("playingAs").textContent = p.name;
  $("gamePoints").textContent = p.points;

  renderGameCards();
  renderProfiles();
  renderLeaderboard();
  renderGameNavigation();
}

function renderGameCards() {
  const cardHTML = game => `
    <article class="game-card" data-game="${game.id}" tabindex="0">
      <div class="game-emoji">${game.emoji}</div>
      <h3>${game.name}</h3>
      <p>${game.desc}</p>
      <div class="card-play">Play now →</div>
    </article>
  `;

  $("featuredGrid").innerHTML = games.slice(0, 4).map(cardHTML).join("");
  $("allGamesGrid").innerHTML = games.map(cardHTML).join("");
}

function renderGameNavigation() {
  $("gameNav").innerHTML = games.map(game => `
    <button class="game-nav" data-game="${game.id}">
      ${game.emoji} <span>${game.name}</span>
    </button>
  `).join("");
}

function renderProfiles() {
  $("profileList").innerHTML = data.players.map(p => `
    <div class="profile-row">
      <div class="profile-info">
        <div class="avatar">${escapeHTML(p.name.slice(0, 2).toUpperCase())}</div>
        <div>
          <strong>${escapeHTML(p.name)} ${p.id === activePlayerId ? "✓" : ""}</strong>
          <small>${p.points} points • ${p.games} games</small>
        </div>
      </div>
      <div class="profile-actions">
        <button class="small-btn" data-switch="${p.id}">
          ${p.id === activePlayerId ? "Active" : "Switch"}
        </button>
        ${data.players.length > 1 ? `<button class="small-btn delete" data-delete="${p.id}">Remove</button>` : ""}
      </div>
    </div>
  `).join("");
}

function renderLeaderboard() {
  const sorted = [...data.players].sort((a, b) => b.points - a.points);
  $("leaderboardRows").innerHTML = sorted.map((p, i) => `
    <div class="leader-row">
      <span class="rank">${i === 0 ? "🏆" : "#" + (i + 1)}</span>
      <strong>${escapeHTML(p.name)} ${p.id === activePlayerId ? "• You" : ""}</strong>
      <span>${p.games}</span>
      <strong>${p.points}</strong>
    </div>
  `).join("");
}

// ==========================================
// NAVIGATION
// ==========================================

function showView(view) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  const target = $(view + "View");
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.view === view);
  });

  const titles = {
    home: "Welcome to PlayVerse",
    games: "Explore All Games",
    leaderboard: "Leaderboard",
    profile: "Players & Profiles",
    game: currentGame ? games.find(g => g.id === currentGame)?.name : "Play Game"
  };

  $("pageTitle").textContent = titles[view] || "PlayVerse";
  $("sidebar").classList.remove("open");
}

function cleanupGame() {
  if (typeof gameCleanup === "function") {
    gameCleanup();
  }
  gameCleanup = null;
}

function openGame(id) {
  const game = games.find(g => g.id === id);
  if (!game) return;

  cleanupGame();
  currentGame = id;

  $("gameTitle").textContent = game.name;
  $("gameCategory").textContent = game.category.toUpperCase();
  $("gameDescription").textContent = game.desc;
  $("playingAs").textContent = player().name;
  $("gamePoints").textContent = player().points;

  $("difficulty").value = "medium";
  showView("game");
  startGame(id);
}

function startGame(id) {
  cleanupGame();
  $("gameStage").innerHTML = "";

  const stage = $("gameStage");
  const difficulty = $("difficulty").value;

  const starters = {
    tictactoe: gameTicTacToe,
    rps: gameRPS,
    number: gameNumber,
    memory: gameMemory,
    snake: gameSnake,
    quiz: gameQuiz,
    mole: gameMole,
    flappy: gameFlappy
  };

  if (starters[id]) starters[id](stage, difficulty);
}

function makeButton(text, callback, className = "") {
  const button = document.createElement("button");
  button.textContent = text;
  if (className) button.className = className;
  button.addEventListener("click", callback);
  return button;
}

function makeMessage(stage, text) {
  const p = document.createElement("p");
  p.className = "game-message";
  p.textContent = text;
  stage.appendChild(p);
  return p;
}

function restartButton(stage) {
  stage.appendChild(makeButton("↻ Play Again", () => startGame(currentGame), "secondary"));
}

// ==========================================
// GAME 1: TIC TAC TOE
// Local two-player pass-and-play
// ==========================================

function gameTicTacToe(stage) {
  stage.innerHTML = `
    <h3>Tic Tac Toe</h3>
    <p>Two players can play on this device. Take turns!</p>
    <div class="game-message" id="tttMessage">Player X's turn</div>
    <div class="ttt-board" id="tttBoard"></div>
  `;

  const boardEl = $("tttBoard");
  const message = $("tttMessage");
  let board = Array(9).fill("");
  let turn = "X";
  let ended = false;

  function checkWinner() {
    const lines = [
      [0,1,2],[3,4,5],[6,7,8],
      [0,3,6],[1,4,7],[2,5,8],
      [0,4,8],[2,4,6]
    ];

    for (const [a,b,c] of lines) {
      if (board[a] && board[a] === board[b] && board[b] === board[c]) {
        return board[a];
      }
    }
    return board.every(Boolean) ? "draw" : null;
  }

  function draw() {
    boardEl.innerHTML = "";
    board.forEach((value, index) => {
      const cell = makeButton(value || " ", () => {
        if (ended || board[index]) return;

        board[index] = turn;
        playSound(450);
        const result = checkWinner();

        if (result) {
          ended = true;
          if (result === "draw") {
            message.textContent = "It's a draw!";
            award(5, true);
          } else {
            message.textContent = "Player " + result + " wins!";
            award(20, true);
          }
          restartButton(stage);
        } else {
          turn = turn === "X" ? "O" : "X";
          message.textContent = "Player " + turn + "'s turn";
        }
        draw();
      }, "ttt-cell");
      cell.disabled = !!value || ended;
      boardEl.appendChild(cell);
    });
  }

  draw();
}

// ==========================================
// GAME 2: ROCK PAPER SCISSORS
// ==========================================

function gameRPS(stage, difficulty) {
  stage.innerHTML = `
    <h3>Rock Paper Scissors</h3>
    <p>Choose your move. Beat the computer!</p>
    <div class="choice-row" id="rpsChoices"></div>
    <p class="game-message" id="rpsResult">Make your choice!</p>
  `;

  const choices = [
    { name: "Rock", icon: "✊" },
    { name: "Paper", icon: "✋" },
    { name: "Scissors", icon: "✌️" }
  ];

  let finished = false;

  choices.forEach(choice => {
    const button = makeButton(choice.icon, () => {
      if (finished) return;
      finished = true;

      let computer = Math.floor(Math.random() * 3);
      const selected = choices.findIndex(c => c.name === choice.name);

      if (difficulty === "hard" && Math.random() < 0.35) {
        computer = (selected + 1) % 3;
      }

      if (difficulty === "easy" && Math.random() < 0.35) {
        computer = (selected + 2) % 3;
      }

      let result;
      let points = 0;

      if (selected === computer) {
        result = "It's a draw!";
        points = 5;
      } else if ((selected - computer + 3) % 3 === 1) {
        result = "You win!";
        points = 15;
      } else {
        result = "Computer wins!";
      }

      $("rpsResult").textContent =
        choice.name + " vs " + choices[computer].name + " — " + result;

      award(points, true);
      restartButton(stage);
    }, "choice-btn");

    button.innerHTML = choice.icon + `<span>${choice.name}</span>`;
    $("rpsChoices").appendChild(button);
  });
}

// ==========================================
// GAME 3: NUMBER GUESSING
// ==========================================

function gameNumber(stage, difficulty) {
  const max = difficulty === "easy" ? 20 : difficulty === "hard" ? 100 : 50;
  const secret = Math.floor(Math.random() * max) + 1;
  let attempts = 0;
  const maxAttempts = difficulty === "easy" ? 8 : difficulty === "hard" ? 6 : 7;

  stage.innerHTML = `
    <h3>Guess the Number</h3>
    <p>Find the hidden number between 1 and ${max}.</p>
    <p>Attempts left: <strong id="attemptsLeft">${maxAttempts}</strong></p>
    <input class="game-input" id="numberInput" type="number" min="1" max="${max}" placeholder="Enter your guess">
    <div><button id="guessBtn">Submit Guess</button></div>
    <p class="game-message" id="numberMessage">Good luck!</p>
  `;

  let ended = false;

  function guess() {
    if (ended) return;

    const input = $("numberInput");
    const value = Number(input.value);

    if (!Number.isInteger(value) || value < 1 || value > max) {
      $("numberMessage").textContent = `Enter a number from 1 to ${max}.`;
      return;
    }

    attempts++;
    $("attemptsLeft").textContent = maxAttempts - attempts;

    if (value === secret) {
      ended = true;
      $("numberMessage").textContent = "Correct! You found the number!";
      award(Math.max(5, 30 - (attempts - 1) * 4), true);
      restartButton(stage);
    } else if (attempts >= maxAttempts) {
      ended = true;
      $("numberMessage").textContent = "Game over! The number was " + secret + ".";
      award(0, true);
      restartButton(stage);
    } else {
      $("numberMessage").textContent = value < secret ? "Too low! Try higher." : "Too high! Try lower.";
      playSound(300);
      input.value = "";
      input.focus();
    }
  }

  $("guessBtn").addEventListener("click", guess);
  $("numberInput").addEventListener("keydown", e => {
    if (e.key === "Enter") guess();
  });
}

// ==========================================
// GAME 4: MEMORY MATCH
// ==========================================

function gameMemory(stage, difficulty) {
  const symbols = ["🍎", "🍋", "🍇", "🍒", "🍉", "🥝", "🍓", "🍍"];
  const pairCount = difficulty === "easy" ? 4 : difficulty === "hard" ? 8 : 6;
  let cards = [...symbols.slice(0, pairCount), ...symbols.slice(0, pairCount)]
    .sort(() => Math.random() - 0.5);

  let first = null;
  let lock = false;
  let matches = 0;
  let moves = 0;
  const buttons = [];

  stage.innerHTML = `
    <h3>Memory Match</h3>
    <p>Find all matching pairs.</p>
    <p class="game-message" id="memoryStatus">Moves: 0</p>
    <div class="memory-grid" id="memoryGrid"></div>
  `;

  const grid = $("memoryGrid");

  cards.forEach((symbol, index) => {
    const button = makeButton("?", () => {
      if (lock || button.classList.contains("matched") || button === first) return;

      button.textContent = symbol;
      playSound(500);

      if (!first) {
        first = button;
        return;
      }

      moves++;
      $("memoryStatus").textContent = "Moves: " + moves;

      if (first.dataset.symbol === symbol) {
        first.classList.add("matched");
        button.classList.add("matched");
        first.disabled = true;
        button.disabled = true;
        first = null;
        matches++;

        if (matches === pairCount) {
          finishGame(Math.max(10, 40 - moves), "All pairs matched!");
          restartButton(stage);
        }
      } else {
        const previous = first;
        lock = true;
        first = null;

        const timer = setTimeout(() => {
          previous.textContent = "?";
          button.textContent = "?";
          lock = false;
        }, difficulty === "hard" ? 650 : 850);

        gameCleanup = () => clearTimeout(timer);
      }
    }, "memory-card");

    button.dataset.symbol = symbol;
    buttons.push(button);
    grid.appendChild(button);
  });
}

// ==========================================
// GAME 5: SNAKE
// ==========================================

function gameSnake(stage, difficulty) {
  stage.innerHTML = `
    <h3>Snake Game</h3>
    <p>Use arrow keys to move. Eat the food and avoid the walls!</p>
    <p class="game-message" id="snakeScore">Score: 0</p>
    <canvas id="snakeCanvas" class="snake-canvas" width="400" height="400"></canvas>
    <p>Keyboard: Arrow keys or WASD</p>
    <button id="snakeStart">Start Game</button>
  `;

  const canvas = $("snakeCanvas");
  const ctx = canvas.getContext("2d");
  const size = 20;
  let snake, food, dx, dy, score, running, timer;

  function reset() {
    snake = [{ x: 10, y: 10 }];
    food = { x: 5, y: 5 };
    dx = 1;
    dy = 0;
    score = 0;
    running = true;
    draw();
    timer = setInterval(update, difficulty === "easy" ? 180 : difficulty === "hard" ? 90 : 130);
  }

  function draw() {
    ctx.fillStyle = "#edf4ee";
    ctx.fillRect(0, 0, 400, 400);

    ctx.fillStyle = "#e15b5b";
    ctx.fillRect(food.x * size, food.y * size, size - 2, size - 2);

    snake.forEach((part, i) => {
      ctx.fillStyle = i === 0 ? "#267a55" : "#70a98a";
      ctx.fillRect(part.x * size, part.y * size, size - 2, size - 2);
    });
  }

  function update() {
    if (!running) return;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    if (
      head.x < 0 || head.x >= 20 ||
      head.y < 0 || head.y >= 20 ||
      snake.some(part => part.x === head.x && part.y === head.y)
    ) {
      end();
      return;
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
      score += 1;
      $("snakeScore").textContent = "Score: " + score;
      food = {
        x: Math.floor(Math.random() * 20),
        y: Math.floor(Math.random() * 20)
      };
      playSound(650);
    } else {
      snake.pop();
    }

    draw();
  }

  function end() {
    running = false;
    clearInterval(timer);
    finishGame(score * 5, "Snake game over! Your score: " + score);
    restartButton(stage);
  }

  function keyHandler(e) {
    const key = e.key.toLowerCase();
    const moves = {
      arrowup: [0, -1], w: [0, -1],
      arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0],
      arrowright: [1, 0], d: [1, 0]
    };

    if (!moves[key] || !running) return;
    e.preventDefault();

    const [nx, ny] = moves[key];
    if (nx === -dx && ny === -dy) return;
    dx = nx;
    dy = ny;
  }

  $("snakeStart").addEventListener("click", () => {
    clearInterval(timer);
    reset();
  });

  document.addEventListener("keydown", keyHandler);
  gameCleanup = () => {
    clearInterval(timer);
    document.removeEventListener("keydown", keyHandler);
  };

  draw();
}

// ==========================================
// GAME 6: QUIZ ARENA
// ==========================================

function gameQuiz(stage, difficulty) {
  const questions = [
    { q: "Which planet is known as the Red Planet?", a: ["Earth", "Mars", "Venus", "Jupiter"], correct: 1 },
    { q: "How many sides does a hexagon have?", a: ["Five", "Six", "Seven", "Eight"], correct: 1 },
    { q: "What is the capital of Japan?", a: ["Seoul", "Beijing", "Tokyo", "Bangkok"], correct: 2 },
    { q: "Which language is used to style web pages?", a: ["HTML", "CSS", "Python", "SQL"], correct: 1 },
    { q: "What is 12 × 8?", a: ["86", "92", "96", "108"], correct: 2 },
    { q: "Which is the largest ocean?", a: ["Atlantic", "Indian", "Arctic", "Pacific"], correct: 3 },
    { q: "Which device stores computer data permanently?", a: ["RAM", "SSD", "CPU", "Monitor"], correct: 1 },
    { q: "What does AI stand for?", a: ["Automatic Input", "Artificial Intelligence", "Advanced Internet", "Applied Information"], correct: 1 },
    { q: "How many colors are in a rainbow?", a: ["Five", "Six", "Seven", "Eight"], correct: 2 },
    { q: "Which gas do plants absorb?", a: ["Oxygen", "Carbon dioxide", "Nitrogen", "Hydrogen"], correct: 1 }
  ];

  const count = difficulty === "easy" ? 5 : difficulty === "hard" ? 10 : 7;
  const selected = questions.sort(() => Math.random() - 0.5).slice(0, count);
  let index = 0;
  let score = 0;
  let answered = false;

  function showQuestion() {
    answered = false;
    const q = selected[index];

    stage.innerHTML = `
      <h3>Quiz Arena</h3>
      <p>Question ${index + 1} of ${count}</p>
      <h3>${q.q}</h3>
      <div class="quiz-options" id="quizOptions"></div>
      <p class="game-message" id="quizMessage">Choose your answer.</p>
    `;

    q.a.forEach((answer, i) => {
      $("quizOptions").appendChild(makeButton(answer, () => {
        if (answered) return;
        answered = true;

        const correct = i === q.correct;
        if (correct) score++;

        $("quizMessage").textContent = correct ? "Correct! 🎉" : "Not quite. Correct answer: " + q.a[q.correct];
        $("quizOptions").querySelectorAll("button").forEach(b => b.disabled = true);

        setTimeout(() => {
          index++;
          if (index < count) {
            showQuestion();
          } else {
            stage.innerHTML = `
              <h3>Quiz Completed!</h3>
              <p>You got ${score} out of ${count} correct.</p>
            `;
            finishGame(score * 10, "Quiz finished!");
            restartButton(stage);
          }
        }, 900);
      }, "secondary"));
    });
  }

  showQuestion();
}

// ==========================================
// GAME 7: WHACK-A-MOLE
// ==========================================

function gameMole(stage, difficulty) {
  const duration = difficulty === "easy" ? 30 : difficulty === "hard" ? 20 : 25;
  const speed = difficulty === "hard" ? 550 : difficulty === "easy" ? 1000 : 750;

  let score = 0;
  let time = duration;
  let active = -1;
  let running = true;
  let timer;
  let moleTimer;

  stage.innerHTML = `
    <h3>Whack-a-Mole</h3>
    <p>Hit the mole whenever it appears!</p>
    <p class="game-message" id="moleStatus">Time: ${time}s | Score: 0</p>
    <div class="mole-grid" id="moleGrid"></div>
  `;

  const grid = $("moleGrid");

  function render() {
    grid.innerHTML = "";
    for (let i = 0; i < 9; i++) {
      const button = makeButton(i === active ? "🐹" : "·", () => {
        if (!running || i !== active) return;
        score++;
        active = -1;
        playSound(700);
        $("moleStatus").textContent = `Time: ${time}s | Score: ${score}`;
        render();
      }, "mole");
      grid.appendChild(button);
    }
  }

  function moveMole() {
    active = Math.floor(Math.random() * 9);
    render();
  }

  render();
  moleTimer = setInterval(moveMole, speed);

  timer = setInterval(() => {
    time--;
    $("moleStatus").textContent = `Time: ${time}s | Score: ${score}`;

    if (time <= 0) {
      running = false;
      clearInterval(timer);
      clearInterval(moleTimer);
      finishGame(score * 3, "Time's up! You hit " + score + " moles.");
      restartButton(stage);
    }
  }, 1000);

  gameCleanup = () => {
    clearInterval(timer);
    clearInterval(moleTimer);
  };
}

// ==========================================
// GAME 8: FLAPPY BIRD
// ==========================================

function gameFlappy(stage, difficulty) {
  stage.innerHTML = `
    <h3>Flappy Bird</h3>
    <p>Press SPACE or click the game to fly.</p>
    <canvas id="flappyCanvas" class="snake-canvas" width="400" height="400"></canvas>
    <p class="game-message" id="flappyStatus">Press Start to play!</p>
    <button id="flappyStart">Start Game</button>
  `;

  const canvas = $("flappyCanvas");
  const ctx = canvas.getContext("2d");
  const gravity = difficulty === "hard" ? 0.55 : difficulty === "easy" ? 0.35 : 0.45;
  const gap = difficulty === "hard" ? 115 : difficulty === "easy" ? 160 : 135;

  let bird, pipes, score, running, frame, animation;
  let lastTime = 0;

  function draw() {
    ctx.fillStyle = "#dff0e5";
    ctx.fillRect(0, 0, 400, 400);

    ctx.fillStyle = "#267a55";
    pipes.forEach(pipe => {
      ctx.fillRect(pipe.x, 0, 48, pipe.top);
      ctx.fillRect(pipe.x, pipe.top + gap, 48, 400);
    });

    ctx.fillStyle = "#f1b844";
    ctx.beginPath();
    ctx.arc(bird.x, bird.y, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#17231d";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText("Score: " + score, 15, 25);
  }

  function reset() {
    bird = { x: 75, y: 190, velocity: 0 };
    pipes = [];
    score = 0;
    frame = 0;
    running = true;
    lastTime = 0;
    animation = requestAnimationFrame(loop);
  }

  function flap() {
    if (running) bird.velocity = -6.5;
  }

  function loop(timestamp) {
    if (!running) return;

    const delta = lastTime ? Math.min((timestamp - lastTime) / 16.67, 2) : 1;
    lastTime = timestamp;
    frame += delta;

    bird.velocity += gravity * delta;
    bird.y += bird.velocity * delta;

    if (frame > 85) {
      pipes.push({
        x: 410,
        top: 45 + Math.random() * (400 - gap - 100)
      });
      frame = 0;
    }

    pipes.forEach(pipe => {
      pipe.x -= (difficulty === "hard" ? 3.4 : difficulty === "easy" ? 2.1 : 2.7) * delta;

      if (!pipe.passed && pipe.x + 48 < bird.x) {
        pipe.passed = true;
        score++;
        playSound(650);
      }
    });

    pipes = pipes.filter(pipe => pipe.x > -55);

    const hitPipe = pipes.some(pipe =>
      bird.x + 10 > pipe.x &&
      bird.x - 10 < pipe.x + 48 &&
      (bird.y - 10 < pipe.top || bird.y + 10 > pipe.top + gap)
    );

    if (bird.y > 390 || bird.y < 0 || hitPipe) {
      end();
      return;
    }

    draw();
    animation = requestAnimationFrame(loop);
  }

  function end() {
    running = false;
    cancelAnimationFrame(animation);
    $("flappyStatus").textContent = "Game over! Your score: " + score;
    finishGame(score * 5, "Flappy Bird finished!");
    restartButton(stage);
  }

  function keyHandler(e) {
    if (e.code === "Space" && currentGame === "flappy") {
      e.preventDefault();
      flap();
    }
  }

  canvas.addEventListener("click", flap);
  document.addEventListener("keydown", keyHandler);

  $("flappyStart").addEventListener("click", () => {
    cancelAnimationFrame(animation);
    reset();
  });

  draw();

  gameCleanup = () => {
    running = false;
    cancelAnimationFrame(animation);
    canvas.removeEventListener("click", flap);
    document.removeEventListener("keydown", keyHandler);
  };
}

// ==========================================
// PLAYER PROFILES
// ==========================================

$("profileForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("playerName").value.trim();
  if (!name) return;

  if (data.players.some(p => p.name.toLowerCase() === name.toLowerCase())) {
    showToast("That player name already exists.");
    return;
  }

  const newPlayer = {
    id: makeId(),
    name,
    points: 0,
    games: 0
  };

  data.players.push(newPlayer);
  activePlayerId = newPlayer.id;
  $("playerName").value = "";

  saveData();
  showToast(name + " added successfully!");
});

$("profileList").addEventListener("click", event => {
  const switchId = event.target.dataset.switch;
  const deleteId = event.target.dataset.delete;

  if (switchId) {
    activePlayerId = switchId;
    cleanupGame();
    currentGame = null;
    showView("profile");
    renderEverything();
    showToast("Player switched!");
  }

  if (deleteId) {
    const selected = data.players.find(p => p.id === deleteId);
    if (!selected) return;

    if (!confirm("Remove " + selected.name + " and their scores?")) return;

    data.players = data.players.filter(p => p.id !== deleteId);

    if (activePlayerId === deleteId) {
      activePlayerId = data.players[0].id;
    }

    cleanupGame();
    currentGame = null;
    saveData();
    showView("profile");
    showToast("Player removed.");
  }
});

// ==========================================
// BUTTON EVENTS
// ==========================================

document.addEventListener("click", event => {
  const nav = event.target.closest("[data-view]");
  if (nav) {
    cleanupGame();
    currentGame = null;
    showView(nav.dataset.view);
    return;
  }

  const gameCard = event.target.closest("[data-game]");
  if (gameCard) {
    openGame(gameCard.dataset.game);
    return;
  }

  const goto = event.target.closest("[data-goto]");
  if (goto) {
    cleanupGame();
    currentGame = null;
    showView(goto.dataset.goto);
  }
});

$("exploreGames").addEventListener("click", () => showView("games"));

$("quickPlay").addEventListener("click", () => {
  const randomGame = games[Math.floor(Math.random() * games.length)];
  openGame(randomGame.id);
});

$("backToGames").addEventListener("click", () => {
  cleanupGame();
  currentGame = null;
  showView("games");
});

$("difficulty").addEventListener("change", () => {
  if (currentGame) startGame(currentGame);
});

$("soundToggle").addEventListener("click", () => {
  soundOn = !soundOn;
  $("soundToggle").textContent = soundOn ? "♫ Sound: On" : "♫ Sound: Off";
  if (soundOn) playSound();
});

$("mobileMenu").addEventListener("click", () => {
  $("sidebar").classList.toggle("open");
});

// ==========================================
// START WEBSITE
// ==========================================

renderEverything();
showView("home");
