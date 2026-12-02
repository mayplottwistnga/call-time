
/* ==========================================
   PUFFER - INITIAL FRONTEND
   Frontend demonstration only.
   Multiplayer backend comes next.
========================================== */

const $ = (id) => document.getElementById(id);

// Screens
const homeScreen = $("homeScreen");
const joinScreen = $("joinScreen");
const lobbyScreen = $("lobbyScreen");
const gameScreen = $("gameScreen");

// Game configuration
const MAX_PLAYERS = 8;

const AVATARS = [
  "🐡", "🐙", "🦀", "🐬",
  "🦈", "🐢", "🪼", "🐳"
];

// Local player
let currentPlayer = null;
let currentRoom = null;

// Demo room data
let rooms = {};

/* ==========================================
   SCREEN NAVIGATION
========================================== */

function showScreen(screen) {
  [homeScreen, joinScreen, lobbyScreen, gameScreen]
    .forEach(item => item.classList.add("hidden"));

  screen.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ==========================================
   ROOM CODE GENERATOR
========================================== */

function generateRoomCode() {
  const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

  let code = "";

  for (let i = 0; i < 6; i++) {
    code += characters.charAt(
      Math.floor(Math.random() * characters.length)
    );
  }

  return code;
}

/* ==========================================
   CREATE ROOM
========================================== */

$("createRoomBtn").addEventListener("click", () => {
  const name = prompt("Enter your nickname:");

  if (!name || !name.trim()) return;

  const roomCode = generateRoomCode();

  currentPlayer = {
    id: crypto.randomUUID(),
    name: name.trim().slice(0, 16),
    avatar: AVATARS[0],
    isHost: true,
    isReady: true
  };

  currentRoom = {
    code: roomCode,
    status: "waiting",
    hostId: currentPlayer.id,
    players: [currentPlayer]
  };

  // Local demo only
  rooms[roomCode] = currentRoom;

  renderLobby();
  showScreen(lobbyScreen);
});

/* ==========================================
   JOIN ROOM SCREEN
========================================== */

$("joinRoomBtn").addEventListener("click", () => {
  $("joinError").textContent = "";
  $("roomCodeInput").value = "";
  $("joinNameInput").value = "";

  showScreen(joinScreen);
});

$("backFromJoin").addEventListener("click", () => {
  showScreen(homeScreen);
});

$("roomCodeInput").addEventListener("input", (event) => {
  event.target.value = event.target.value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
});

/* ==========================================
   JOIN ROOM
========================================== */

$("confirmJoinBtn").addEventListener("click", () => {
  const code = $("roomCodeInput").value.trim().toUpperCase();
  const name = $("joinNameInput").value.trim();

  const error = $("joinError");

  error.textContent = "";

  if (code.length !== 6) {
    error.textContent = "Please enter a valid 6-character room code.";
    return;
  }

  if (!name) {
    error.textContent = "Please enter your nickname.";
    return;
  }

  /*
    This frontend-only demo cannot discover
    rooms created by other devices.

    Real room joining will be connected to
    Cloudflare Durable Objects.
  */

  const room = rooms[code];

  if (!room) {
    error.textContent =
      "Room not found. Multiplayer server is not connected yet.";
    return;
  }

  if (room.players.length >= MAX_PLAYERS) {
    error.textContent = "This room is already full.";
    return;
  }

  currentRoom = room;

  currentPlayer = {
    id: crypto.randomUUID(),
    name: name.slice(0, 16),
    avatar: AVATARS[room.players.length % AVATARS.length],
    isHost: false,
    isReady: false
  };

  room.players.push(currentPlayer);

  renderLobby();
  showScreen(lobbyScreen);
});

/* ==========================================
   RENDER LOBBY
========================================== */

function renderLobby() {
  if (!currentRoom) return;

  $("displayRoomCode").textContent = currentRoom.code;

  $("playerCount").textContent =
    `${currentRoom.players.length} / ${MAX_PLAYERS} PLAYERS`;

  const grid = $("playersGrid");

  grid.innerHTML = "";

  currentRoom.players.forEach(player => {
    const isHost = player.id === currentRoom.hostId;

    const card = document.createElement("div");
    card.className = "player-card";

    const avatar = document.createElement("div");
    avatar.className = "player-avatar";
    avatar.textContent = player.avatar;

    const details = document.createElement("div");
    details.className = "player-details";

    const playerName = document.createElement("div");
    playerName.className = "player-name";
    playerName.textContent = player.name;

    const role = document.createElement("span");
    role.className = "player-role";
    role.textContent = isHost ? "♛ HOST" : "PLAYER";

    details.append(playerName, role);

    const status = document.createElement("span");
    status.className = player.isReady
      ? "player-status status-ready"
      : "player-status status-not-ready";

    status.textContent = player.isReady
      ? "READY"
      : "NOT READY";

    card.append(avatar, details, status);

    grid.appendChild(card);
  });

  // Empty player slots
  const emptySlots = MAX_PLAYERS - currentRoom.players.length;

  for (let i = 0; i < emptySlots; i++) {
    const slot = document.createElement("div");
    slot.className = "empty-slot";

    const avatar = document.createElement("div");
    avatar.className = "empty-avatar";
    avatar.textContent = "+";

    const text = document.createElement("span");
    text.textContent = "WAITING FOR PLAYER";

    slot.append(avatar, text);
    grid.appendChild(slot);
  }

  updateLobbyControls();
}

/* ==========================================
   LOBBY CONTROLS
========================================== */

function updateLobbyControls() {
  const isHost = currentPlayer.id === currentRoom.hostId;

  const startButton = $("startGameBtn");
  const hostMessage = $("hostMessage");
  const startHint = $("startHint");

  if (isHost) {
    const allReady = currentRoom.players.length >= 2 &&
      currentRoom.players.every(player => player.isReady);

    startButton.disabled = !allReady;
    startButton.textContent = allReady
      ? "START GAME ↗"
      : "WAITING FOR PLAYERS";

    hostMessage.textContent = allReady
      ? "Everyone is ready. You can start the game!"
      : "Waiting for at least 2 players, all ready.";

    startHint.textContent = allReady
      ? "All players are ready!"
      : "At least 2 players are required. All players must be ready.";
  } else {
    startButton.textContent = currentPlayer.isReady
      ? "YOU ARE READY ✓"
      : "I'M READY ✓";

    startButton.disabled = false;

    hostMessage.textContent =
      "Waiting for the host to start the game.";

    startHint.textContent =
      "Click the button to change your ready status.";
  }
}

/* ==========================================
   READY SYSTEM
========================================== */

$("startGameBtn").addEventListener("click", () => {
  if (!currentPlayer || !currentRoom) return;

  const isHost = currentPlayer.id === currentRoom.hostId;

  if (isHost) {
    const allReady = currentRoom.players.length >= 2 &&
      currentRoom.players.every(player => player.isReady);

    if (!allReady) return;

    startGame();
    return;
  }

  currentPlayer.isReady = !currentPlayer.isReady;

  renderLobby();
});

/* ==========================================
   START GAME
========================================== */

function startGame() {
  if (!currentRoom) return;

  currentRoom.status = "playing";

  showScreen(gameScreen);
}

/* ==========================================
   COPY ROOM CODE
========================================== */

$("copyCodeBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(currentRoom.code);

    $("copyCodeBtn").innerHTML = "✓ COPIED";

    setTimeout(() => {
      $("copyCodeBtn").innerHTML = "▣ COPY";
    }, 1500);

  } catch (error) {
    alert("Unable to copy room code.");
  }
});

/* ==========================================
   LEAVE ROOM
========================================== */

$("leaveRoomBtn").addEventListener("click", () => {
  if (!currentRoom || !currentPlayer) return;

  const room = currentRoom;

  room.players = room.players.filter(
    player => player.id !== currentPlayer.id
  );

  if (room.players.length === 0) {
    delete rooms[room.code];
  } else if (currentPlayer.id === room.hostId) {
    // Temporary local demo host transfer
    room.hostId = room.players[0].id;
    room.players[0].isReady = true;
  }

  currentPlayer = null;
  currentRoom = null;

  showScreen(homeScreen);
});

/* ==========================================
   RETURN TO LOBBY
========================================== */

$("returnLobbyBtn").addEventListener("click", () => {
  if (!currentRoom) {
    showScreen(homeScreen);
    return;
  }

  currentRoom.status = "waiting";
  renderLobby();
  showScreen(lobbyScreen);
});

/* ==========================================
   INITIALIZATION
========================================== */

showScreen(homeScreen);

console.log("PUFFER frontend initialized.");
