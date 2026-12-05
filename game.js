"use strict";

// ============================================================
// 1. CONFIGURAÇÕES E VARIÁVEIS DO JOGO
// ============================================================
const COLS = 13;
const ROWS = 11;
const BOMB_FUSE_MS = 1800;
const FLAME_DURATION_MS = 550;
const PLAYER_INVULNERABILITY_MS = 1200;
const ENEMY_MOVE_INTERVAL_MS = 850;
const STORAGE_KEY = "bomberman_partidas_v1";

const gameBoard = document.getElementById("game-board");
const startButton = document.getElementById("start-button");
const gameMessage = document.getElementById("game-message");
const statusDot = document.getElementById("status-dot");
const scoreValue = document.getElementById("score-value");
const livesValue = document.getElementById("lives-value");
const enemiesValue = document.getElementById("enemies-value");
const timeValue = document.getElementById("time-value");

const gameModal = document.getElementById("game-modal");
const startPanel = document.getElementById("start-panel");
const modalEyebrow = document.getElementById("modal-eyebrow");
const endResults = document.getElementById("end-results");
const endTitle = document.getElementById("end-title");
const endDescription = document.getElementById("end-description");
const endIllustration = document.getElementById("end-illustration");
const finalScoreValue = document.getElementById("final-score-value");
const playerNameInput = document.getElementById("player-name");
const saveScoreButton = document.getElementById("save-score-button");
const saveFeedback = document.getElementById("save-feedback");
const playAgainButton = document.getElementById("play-again-button");

const rankingBody = document.getElementById("ranking-body");

const editModal = document.getElementById("edit-modal");
const editPlayerNameInput = document.getElementById("edit-player-name");
const confirmEditButton = document.getElementById("confirm-edit-button");
const cancelEditButton = document.getElementById("cancel-edit-button");

let map = [];
let player = null;
let enemies = [];
let bombs = [];
let flames = [];

let currentResult = "Derrota";
let gameRunning = false;
let gamePaused = false;

let gameLoopId = null;
let gameStartedAt = 0;
let nextEnemyMoveAt = 0;

let editingRecordId = null;
let finalScoreAlreadySaved = false;

// ============================================================
// 2. CRIAÇÃO DO MAPA E INÍCIO DA PARTIDA
// ============================================================

function criarMapa() {
  map = Array.from({ length: ROWS }, (_, y) =>
    Array.from({ length: COLS }, (_, x) => {
      const isBorder = x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1;

      const isFixedWall = x % 2 === 0 && y % 2 === 0;

      if (isBorder || isFixedWall) {
        return "wall";
      }

      return "floor";
    }),
  );

  // Mantém uma área livre ao redor do jogador.
  for (let y = 1; y < ROWS - 1; y++) {
    for (let x = 1; x < COLS - 1; x++) {
      if (map[y][x] !== "floor") {
        continue;
      }

      const isPlayerSafeZone = x <= 3 && y <= 3;

      const isEnemySafeZone =
        (x >= COLS - 4 && y >= ROWS - 4) || (x >= COLS - 4 && y <= 2);

      if (isPlayerSafeZone || isEnemySafeZone) {
        continue;
      }

      if (Math.random() < 0.34) {
        map[y][x] = Math.random() < 0.16 ? "specialBlock" : "block";
      }
    }
  }

  // Garante espaço livre nos pontos dos inimigos.
  [
    [COLS - 2, ROWS - 2],
    [COLS - 2, 1],
  ].forEach(([x, y]) => {
    map[y][x] = "floor";
  });
}

function iniciarPartida() {
  if (gameLoopId) {
    clearInterval(gameLoopId);
  }

  player = {
    x: 1,
    y: 1,

    lives: 3,
    score: 0,

    bombCapacity: 1,
    bombRange: 2,

    invulnerableUntil: 0,
  };

  enemies = [
    {
      x: COLS - 2,
      y: ROWS - 2,
      id: 1,
    },

    {
      x: COLS - 2,
      y: 1,
      id: 2,
    },
  ];

  bombs = [];
  flames = [];

  gamePaused = false;
  gameRunning = true;

  currentResult = "Derrota";

  finalScoreAlreadySaved = false;

  gameStartedAt = Date.now();

  nextEnemyMoveAt = Date.now() + ENEMY_MOVE_INTERVAL_MS;

  criarMapa();

  // Área inicial livre.
  map[1][1] = "floor";
  map[1][2] = "floor";
  map[2][1] = "floor";
  map[1][3] = "floor";
  map[3][1] = "floor";

  drawBoard();

  atualizarPainel();

  setStatus("Partida iniciada. Destrua blocos e procure os baús dourados.");

  startPanel.hidden = true;
  endResults.hidden = true;
  gameModal.hidden = true;

  gameLoopId = setInterval(gameTick, 100);
}

// ============================================================
// 3. DESENHO DO TABULEIRO
// ============================================================

function drawBoard() {
  if (!map.length) {
    return;
  }

  const fragment = document.createDocumentFragment();

  const now = Date.now();

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = document.createElement("div");

      const tile = map[y][x];

      cell.className = `cell cell-${tile}`;

      cell.setAttribute("aria-label", nomeDoTile(tile));

      if (tile === "block") {
        cell.textContent = "▦";
      }

      if (tile === "specialBlock") {
        cell.textContent = "✦";
      }

      if (tile === "chest") {
        cell.textContent = "🎁";
      }

      if (tile === "wall") {
        cell.textContent = "";
      }

      const isFlaming = flames.some(
        (flame) =>
          flame.expiresAt > now &&
          flame.cells.some((point) => point.x === x && point.y === y),
      );

      const bomb = bombs.find((item) => item.x === x && item.y === y);

      const enemy = enemies.find((item) => item.x === x && item.y === y);

      const isPlayer = player && player.x === x && player.y === y;

      if (isFlaming) {
        cell.className = "cell cell-flame";
        cell.textContent = "🔥";
      } else if (bomb) {
        cell.className = "cell cell-bomb";
        cell.textContent = "💣";
      } else if (enemy) {
        cell.className = "cell cell-enemy";
        cell.textContent = "👾";
      } else if (isPlayer) {
        cell.className = "cell cell-player";
        cell.textContent = "🧑‍🚀";

        cell.setAttribute("aria-label", "Jogador");
      }

      fragment.appendChild(cell);
    }
  }

  gameBoard.replaceChildren(fragment);
}

function nomeDoTile(tile) {
  const names = {
    wall: "Parede indestrutível",

    block: "Bloco destrutível",

    specialBlock: "Bloco com baú surpresa",

    chest: "Baú surpresa",

    floor: "Caminho livre",
  };

  return names[tile] || tile;
}

// ============================================================
// 4. MOVIMENTAÇÃO DO JOGADOR E COLOCAÇÃO DE BOMBAS
// ============================================================

function moverJogador(dx, dy) {
  if (!gameRunning || gamePaused || !player) {
    return;
  }

  const nextX = player.x + dx;
  const nextY = player.y + dy;

  if (!dentroDoMapa(nextX, nextY)) {
    return;
  }

  if (!["floor", "chest"].includes(map[nextY][nextX])) {
    return;
  }

  if (bombs.some((bomb) => bomb.x === nextX && bomb.y === nextY)) {
    return;
  }

  const enemyAtTarget = enemies.find(
    (enemy) => enemy.x === nextX && enemy.y === nextY,
  );

  if (enemyAtTarget) {
    receberDano();

    return;
  }

  player.x = nextX;
  player.y = nextY;

  if (map[nextY][nextX] === "chest") {
    map[nextY][nextX] = "floor";

    coletarRecompensa();
  }

  drawBoard();
}

function colocarBomba() {
  if (!gameRunning || gamePaused || !player) {
    return;
  }

  const activeBombs = bombs.length;

  if (activeBombs >= player.bombCapacity) {
    setStatus("Você já tem uma bomba ativa. Aguarde a explosão.");

    return;
  }

  if (bombs.some((bomb) => bomb.x === player.x && bomb.y === player.y)) {
    return;
  }

  bombs.push({
    x: player.x,
    y: player.y,

    range: player.bombRange,

    explodeAt: Date.now() + BOMB_FUSE_MS,
  });

  setStatus("Bomba posicionada! Afaste-se rapidamente.");

  drawBoard();
}

function dentroDoMapa(x, y) {
  return x >= 0 && x < COLS && y >= 0 && y < ROWS;
}

// ============================================================
// 5. EXPLOSÕES, BLOCOS DESTRUÍDOS E INIMIGOS
// ============================================================

function calcularAreaDaExplosao(bomb) {
  const cells = [
    {
      x: bomb.x,
      y: bomb.y,
    },
  ];

  const directions = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  for (const [dx, dy] of directions) {
    for (let step = 1; step <= bomb.range; step++) {
      const x = bomb.x + dx * step;
      const y = bomb.y + dy * step;

      if (!dentroDoMapa(x, y)) {
        break;
      }

      const tile = map[y][x];

      if (tile === "wall") {
        break;
      }

      cells.push({
        x,
        y,
      });

      if (tile === "block" || tile === "specialBlock") {
        destruirBloco(x, y);

        break;
      }
    }
  }

  return cells;
}

function destruirBloco(x, y) {
  const wasSpecial = map[y][x] === "specialBlock";

  map[y][x] = wasSpecial && Math.random() < 0.85 ? "chest" : "floor";

  player.score += 20;
}

function explodirBomba(bomb) {
  const cells = calcularAreaDaExplosao(bomb);

  flames.push({
    cells,

    expiresAt: Date.now() + FLAME_DURATION_MS,
  });

  // Elimina inimigos atingidos.
  const enemiesBefore = enemies.length;

  enemies = enemies.filter(
    (enemy) =>
      !cells.some((point) => point.x === enemy.x && point.y === enemy.y),
  );

  const defeated = enemiesBefore - enemies.length;

  if (defeated > 0) {
    player.score += defeated * 150;

    setStatus(
      `${defeated} inimigo(s) derrotado(s)! +${defeated * 150} pontos.`,
    );
  }

  // Verifica se o jogador foi atingido.
  if (cells.some((point) => point.x === player.x && point.y === player.y)) {
    receberDano();
  }

  verificarVitoria();

  drawBoard();
}

function receberDano() {
  const now = Date.now();

  if (!gameRunning || now < player.invulnerableUntil) {
    return;
  }

  player.lives -= 1;

  player.invulnerableUntil = now + PLAYER_INVULNERABILITY_MS;

  if (player.lives <= 0) {
    atualizarPainel();

    encerrarPartida(false);

    return;
  }

  player.x = 1;
  player.y = 1;

  setStatus("Você foi atingido! Perdeu uma vida e voltou ao início.");

  atualizarPainel();

  drawBoard();
}

function verificarVitoria() {
  if (gameRunning && enemies.length === 0) {
    encerrarPartida(true);
  }
}

// ============================================================
// 6. MOVIMENTAÇÃO DOS INIMIGOS E LOOP DO JOGO
// ============================================================

function moverInimigos() {
  const directions = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  enemies.forEach((enemy, index) => {
    const options = directions

      .map(([dx, dy]) => ({
        x: enemy.x + dx,
        y: enemy.y + dy,
      }))

      .filter((point) => dentroDoMapa(point.x, point.y))

      .filter((point) => ["floor", "chest"].includes(map[point.y][point.x]))

      .filter(
        (point) =>
          !bombs.some((bomb) => bomb.x === point.x && bomb.y === point.y),
      )

      .filter(
        (point) =>
          !enemies.some(
            (other, otherIndex) =>
              otherIndex !== index &&
              other.x === point.x &&
              other.y === point.y,
          ),
      );

    if (options.length === 0) {
      return;
    }

    const target = options[Math.floor(Math.random() * options.length)];

    if (target.x === player.x && target.y === player.y) {
      receberDano();

      return;
    }

    enemy.x = target.x;
    enemy.y = target.y;
  });
}

function gameTick() {
  if (!gameRunning || gamePaused) {
    return;
  }

  const now = Date.now();

  const bombsToExplode = bombs.filter((bomb) => bomb.explodeAt <= now);

  bombs = bombs.filter((bomb) => bomb.explodeAt > now);

  bombsToExplode.forEach(explodirBomba);

  flames = flames.filter((flame) => flame.expiresAt > now);

  // Verifica se o jogador entrou em uma chama.
  const standingInFlame = flames.some((flame) =>
    flame.cells.some((point) => point.x === player.x && point.y === player.y),
  );

  if (standingInFlame) {
    receberDano();
  }

  if (now >= nextEnemyMoveAt && gameRunning) {
    moverInimigos();

    nextEnemyMoveAt = now + ENEMY_MOVE_INTERVAL_MS;

    drawBoard();
  }

  if (now % 250 < 110) {
    drawBoard();
  }

  atualizarPainel();
}

// 7. RECOMPENSA DOS BAÚS
// ============================================================
function coletarRecompensa() {
  player.score += 100;

  setStatus("Baú encontrado! +100 pontos.");

  atualizarPainel();
  drawBoard();
}

// ============================================================
// 8. ENCERRAMENTO DA PARTIDA
// ============================================================

function encerrarPartida(vitoria) {
  if (!gameRunning) {
    return;
  }

  gameRunning = false;

  gamePaused = true;

  currentResult = vitoria ? "Vitória" : "Derrota";

  if (gameLoopId) {
    clearInterval(gameLoopId);
  }

  gameLoopId = null;

  modalEyebrow.textContent = "FIM DE PARTIDA";
  endTitle.textContent = vitoria ? "Você venceu!" : "Fim de jogo";

  endIllustration.textContent = vitoria ? "🏆" : "💥";

  endDescription.textContent = vitoria
    ? "Todos os inimigos foram derrotados. Registre seu resultado no ranking."
    : "Suas vidas acabaram. Registre sua pontuação no ranking.";

  finalScoreValue.textContent = player.score;

  playerNameInput.value = "";

  saveFeedback.textContent = "";

  saveScoreButton.disabled = false;

  saveScoreButton.textContent = "Salvar no ranking";

  finalScoreAlreadySaved = false;

  startPanel.hidden = true;
  endResults.hidden = false;
  gameModal.hidden = false;
  gameModal.setAttribute("aria-labelledby", "end-title");

  setStatus(
    vitoria ? "Vitória! Partida concluída." : "Derrota. Partida concluída.",
  );

  atualizarPainel();
}

// ============================================================
// 9. CRUD DO LOCALSTORAGE
// CREATE, READ, UPDATE E DELETE
// ============================================================

function lerPartidas() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    const parsed = raw ? JSON.parse(raw) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Não foi possível ler o ranking do localStorage:", error);

    return [];
  }
}

function gravarPartidas(partidas) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(partidas));

    return true;
  } catch (error) {
    console.error("Não foi possível salvar no localStorage:", error);

    alert(
      "Não foi possível salvar. Verifique o espaço disponível no navegador.",
    );

    return false;
  }
}

// CREATE: cria um registro após a partida.
function criarPartida() {
  if (!player || finalScoreAlreadySaved) {
    return;
  }

  const nome = playerNameInput.value.trim();

  if (!nome) {
    saveFeedback.textContent = "Digite um nome antes de salvar.";

    playerNameInput.focus();

    return;
  }

  const partidas = lerPartidas();

  const novaPartida = {
    id:
      window.crypto && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,

    nome,

    pontuacao: player.score,

    resultado: currentResult,

    data: new Date().toISOString(),
  };

  partidas.push(novaPartida);

  if (gravarPartidas(partidas)) {
    finalScoreAlreadySaved = true;

    saveScoreButton.disabled = true;

    saveScoreButton.textContent = "Partida salva";

    saveFeedback.textContent = "Registro criado com sucesso no localStorage.";

    listarPartidas();
  }
}

// READ: lê e exibe todos os registros.
function listarPartidas() {
  const partidas = lerPartidas().sort((a, b) => b.pontuacao - a.pontuacao);

  rankingBody.replaceChildren();

  if (partidas.length === 0) {
    const row = document.createElement("tr");

    row.className = "empty-row";

    const cell = document.createElement("td");

    cell.colSpan = 5;

    cell.textContent = "Ainda não há partidas salvas. Seja o primeiro!";

    row.appendChild(cell);

    rankingBody.appendChild(row);

    return;
  }

  partidas.forEach((partida) => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");

    nameCell.textContent = partida.nome;

    const scoreCell = document.createElement("td");

    scoreCell.className = "score-cell";

    scoreCell.textContent = Number(partida.pontuacao).toLocaleString("pt-BR");

    const resultCell = document.createElement("td");

    resultCell.textContent = partida.resultado;

    resultCell.className =
      partida.resultado === "Vitória" ? "result-win" : "result-loss";

    const dateCell = document.createElement("td");

    const date = new Date(partida.data);

    dateCell.textContent = Number.isNaN(date.getTime())
      ? "Data indisponível"
      : date.toLocaleDateString("pt-BR");

    const actionsCell = document.createElement("td");

    const actions = document.createElement("div");

    actions.className = "table-actions";

    const editButton = document.createElement("button");

    editButton.type = "button";

    editButton.className = "action-button";

    editButton.textContent = "Editar";

    editButton.addEventListener("click", () => abrirEdicao(partida.id));

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";

    deleteButton.className = "action-button delete";

    deleteButton.textContent = "Excluir";

    deleteButton.addEventListener("click", () => excluirPartida(partida.id));

    actions.append(editButton, deleteButton);

    actionsCell.appendChild(actions);

    row.append(nameCell, scoreCell, resultCell, dateCell, actionsCell);

    rankingBody.appendChild(row);
  });
}

// UPDATE: altera o nome de um registro.
function abrirEdicao(id) {
  const partida = lerPartidas().find((item) => item.id === id);

  if (!partida) {
    return;
  }

  editingRecordId = id;

  editPlayerNameInput.value = partida.nome;

  editModal.hidden = false;

  editPlayerNameInput.focus();
}

function atualizarPartida() {
  const novoNome = editPlayerNameInput.value.trim();

  if (!novoNome) {
    editPlayerNameInput.focus();

    return;
  }

  const partidas = lerPartidas();

  const partida = partidas.find((item) => item.id === editingRecordId);

  if (!partida) {
    return;
  }

  partida.nome = novoNome;

  if (gravarPartidas(partidas)) {
    editModal.hidden = true;

    editingRecordId = null;

    listarPartidas();
  }
}

// DELETE: remove um registro.
function excluirPartida(id) {
  const confirmar = window.confirm(
    "Deseja realmente excluir este registro do ranking?",
  );

  if (!confirmar) {
    return;
  }

  const partidas = lerPartidas();

  const atualizadas = partidas.filter((item) => item.id !== id);

  if (gravarPartidas(atualizadas)) {
    listarPartidas();
  }
}

// ============================================================
// 10. ATUALIZAÇÃO DA INTERFACE E EVENTOS
// ============================================================

function atualizarPainel() {
  if (!player) {
    return;
  }

  scoreValue.textContent = player.score.toLocaleString("pt-BR");

  livesValue.textContent = player.lives;

  enemiesValue.textContent = enemies.length;

  const seconds = Math.floor((Date.now() - gameStartedAt) / 1000);

  const minutesText = String(Math.floor(seconds / 60)).padStart(2, "0");

  const secondsText = String(seconds % 60).padStart(2, "0");

  timeValue.textContent = `${minutesText}:${secondsText}`;
}

function setStatus(message) {
  if (!gameMessage || !statusDot) return;

  gameMessage.textContent = message;

  statusDot.classList.toggle("is-active", gameRunning);

  statusDot.classList.toggle("is-warning", !gameRunning);
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();

  const movement = {
    arrowup: [0, -1],
    w: [0, -1],

    arrowdown: [0, 1],
    s: [0, 1],

    arrowleft: [-1, 0],
    a: [-1, 0],

    arrowright: [1, 0],
    d: [1, 0],
  };

  if (key === " " || key === "spacebar") {
    event.preventDefault();

    colocarBomba();

    return;
  }

  if (movement[key]) {
    event.preventDefault();

    moverJogador(...movement[key]);
  }
}

// ============================================================
// EVENTOS DOS BOTÕES
// ============================================================

startButton.addEventListener("click", iniciarPartida);

saveScoreButton.addEventListener("click", criarPartida);

playAgainButton.addEventListener("click", iniciarPartida);

confirmEditButton.addEventListener("click", atualizarPartida);

cancelEditButton.addEventListener("click", () => {
  editModal.hidden = true;

  editingRecordId = null;
});

document.addEventListener("keydown", handleKeyDown);

// ============================================================
// CONTROLES PARA DISPOSITIVOS MÓVEIS
// ============================================================

document.querySelectorAll("[data-move]").forEach((button) => {
  button.addEventListener("click", () => {
    const directions = {
      up: [0, -1],
      down: [0, 1],
      left: [-1, 0],
      right: [1, 0],
    };

    moverJogador(...directions[button.dataset.move]);
  });
});

document
  .getElementById("mobile-bomb-button")
  .addEventListener("click", colocarBomba);

// ============================================================
// INICIALIZAÇÃO
// ============================================================

// Ao abrir a página, carrega o ranking existente.
listarPartidas();
gameModal.hidden = false;