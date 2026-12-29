var size = 8;
var names = ["Red", "Orange", "Yellow", "Green", "Blue", "Purple"];

var colors = [];
var special = [];

var score = 0;
var moves = 25;
var level = 1;
var goal = 2000;
var best = Number(localStorage.getItem("best"));

var busy = true;
var chain = 1;
var picked = null;
var moved = [];
var timer;

var musicOn = true;
var soundOn = true;
var music = new Audio("sounds/background.wav");
music.loop = true;

function playSound(name) {
  if (soundOn) {
    var sound = new Audio("sounds/" + name + ".wav");
    sound.play();
  }
}

function startMusic() {
  if (musicOn) {
    music.play().catch(function () {
      showMessage("Music could not play. Check the sounds folder.");
    });
  }
}

function setText(id, text) {
  document.getElementById(id).textContent = text;
}

function showMessage(text) {
  setText("message", text);
}

function updateScoreboard() {
  if (score > best) {
    best = score;
    localStorage.setItem("best", best);
  }
  setText("level", level);
  setText("score", score);
  setText("goal", goal);
  setText("moves", moves);
  setText("best", best);
}

function drawBoard(extra, className) {
  var board = document.getElementById("board");
  board.innerHTML = "";

  for (var r = 0; r < size; r++) {
    for (var c = 0; c < size; c++) {
      var cell = document.createElement("div");
      cell.className = "cell " + special[r][c];
      cell.dataset.row = r;
      cell.dataset.col = c;

      if (special[r][c] == "bomb") {
        cell.innerHTML = "<div></div>";
      } else {
        cell.innerHTML = '<img src="images/' + names[colors[r][c]] + '.png" draggable="false">';
      }

      if (extra && extra[r][c]) {
        cell.classList.add(className);
      }
      board.appendChild(cell);
    }
  }
}

function randomColor() {
  return Math.floor(Math.random() * 6);
}

function emptyTable() {
  var table = [];
  for (var r = 0; r < size; r++) {
    table.push([false, false, false, false, false, false, false, false]);
  }
  return table;
}

function newBoard() {
  do {
    colors = [];
    special = [];
    for (var r = 0; r < size; r++) {
      colors.push([]);
      special.push([]);
      for (var c = 0; c < size; c++) {
        colors[r][c] = randomColor();
        special[r][c] = "";
        while ((c > 1 && colors[r][c] == colors[r][c - 1] && colors[r][c] == colors[r][c - 2]) ||
               (r > 1 && colors[r][c] == colors[r - 1][c] && colors[r][c] == colors[r - 2][c])) {
          colors[r][c] = randomColor();
        }
      }
    }
  } while (!hasMove());
  drawBoard();
}

function findMatches() {
  var groups = [];
  for (var direction = 0; direction < 2; direction++) {
    for (var line = 0; line < size; line++) {
      var group = [];
      var lastColor = -1;
      for (var i = 0; i <= size; i++) {
        var r = direction == 0 ? line : i;
        var c = direction == 0 ? i : line;
        var color = i < size ? colors[r][c] : -1;

        if (color != -1 && color == lastColor) {
          group.push([r, c]);
        } else {
          if (group.length >= 3) {
            groups.push({ cells: group, direction: direction });
          }
          group = [[r, c]];
          lastColor = color;
        }
      }
    }
  }
  return groups;
}

function swap(a, b) {
  var color = colors[a[0]][a[1]];
  colors[a[0]][a[1]] = colors[b[0]][b[1]];
  colors[b[0]][b[1]] = color;

  var type = special[a[0]][a[1]];
  special[a[0]][a[1]] = special[b[0]][b[1]];
  special[b[0]][b[1]] = type;
}

function trySwap(a, b) {
  var distance = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  if (busy || distance != 1) {
    return;
  }
  busy = true;
  chain = 1;
  moved = [a, b];
  showMessage("");
  swap(a, b);
  drawBoard();
  playSound("swap");

  timer = setTimeout(function () {
    if (special[a[0]][a[1]] == "bomb") {
      useBomb(a, b);
    } else if (special[b[0]][b[1]] == "bomb") {
      useBomb(b, a);
    } else if (findMatches().length > 0) {
      moves--;
      checkBoard();
    } else {
      swap(a, b);
      drawBoard();
      playSound("invalid");
      busy = false;
    }
  }, 250);
}

function useBomb(bomb, other) {
  moves--;
  var color = colors[other[0]][other[1]];
  var remove = emptyTable();
  for (var r = 0; r < size; r++) {
    for (var c = 0; c < size; c++) {
      if (color == -1 || colors[r][c] == color) {
        remove[r][c] = true;
      }
    }
  }
  remove[bomb[0]][bomb[1]] = true;
  special[bomb[0]][bomb[1]] = "";
  playSound("special");
  popCandies(remove, emptyTable());
}

function checkBoard() {
  var groups = findMatches();
  if (groups.length == 0) {
    finishMove();
    return;
  }

  var remove = emptyTable();
  var keep = emptyTable();

  groups.forEach(function (group) {
    group.cells.forEach(function (cell) {
      remove[cell[0]][cell[1]] = true;
    });

    if (group.cells.length >= 4) {
      var spot = group.cells[1];
      group.cells.forEach(function (cell) {
        moved.forEach(function (m) {
          if (cell[0] == m[0] && cell[1] == m[1]) {
            spot = cell;
          }
        });
      });
      var r = spot[0];
      var c = spot[1];
      if (special[r][c] == "") {
        keep[r][c] = true;
        if (group.cells.length >= 5) {
          special[r][c] = "bomb";
        } else {
          special[r][c] = group.direction == 0 ? "row" : "col";
        }
      }
    }
  });

  for (var r = 0; r < size; r++) {
    for (var c = 0; c < size; c++) {
      if (keep[r][c]) {
        remove[r][c] = false;
        if (special[r][c] == "bomb") {
          colors[r][c] = -1;
        }
      }
    }
  }
  moved = [];
  popCandies(remove, keep);
}

function popCandies(remove, keep) {
  var used = emptyTable();
  var again = true;
  while (again) {
    again = false;
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        if (remove[r][c] && !used[r][c] && special[r][c] != "") {
          used[r][c] = true;
          again = true;
          playSound("special");
          var randomPick = randomColor();
          for (var i = 0; i < size; i++) {
            if (special[r][c] == "row" && !keep[r][i]) remove[r][i] = true;
            if (special[r][c] == "col" && !keep[i][c]) remove[i][c] = true;
            if (special[r][c] == "bomb") {
              for (var j = 0; j < size; j++) {
                if (colors[i][j] == randomPick && !keep[i][j]) remove[i][j] = true;
              }
            }
          }
        }
      }
    }
  }

  for (var row = 0; row < size; row++) {
    for (var col = 0; col < size; col++) {
      if (remove[row][col]) score += 20 * chain;
    }
  }
  if (chain > 1) showMessage("Sweet! x" + chain);
  playSound("match");
  updateScoreboard();
  drawBoard(remove, "pop");

  timer = setTimeout(function () {
    dropCandies(remove);
  }, 250);
}

function dropCandies(remove) {
  var fallen = emptyTable();
  for (var c = 0; c < size; c++) {
    var space = size - 1;
    for (var r = size - 1; r >= 0; r--) {
      if (!remove[r][c]) {
        colors[space][c] = colors[r][c];
        special[space][c] = special[r][c];
        fallen[space][c] = space != r;
        space--;
      }
    }
    while (space >= 0) {
      colors[space][c] = randomColor();
      special[space][c] = "";
      fallen[space][c] = true;
      space--;
    }
  }
  drawBoard(fallen, "fall");
  chain++;
  timer = setTimeout(checkBoard, 300);
}

function hasMove() {
  for (var r = 0; r < size; r++) {
    for (var c = 0; c < size; c++) {
      if (special[r][c] == "bomb") return true;
      var neighbors = [[r + 1, c], [r, c + 1]];
      for (var i = 0; i < 2; i++) {
        var n = neighbors[i];
        if (n[0] < size && n[1] < size) {
          swap([r, c], n);
          var found = findMatches().length > 0;
          swap([r, c], n);
          if (found) return true;
        }
      }
    }
  }
  return false;
}

function finishMove() {
  updateScoreboard();
  if (score >= goal) {
    playSound("win");
    showPopup("Level complete!", "You scored " + score, "Next level");
    level++;
  } else if (moves <= 0) {
    playSound("gameover");
    showPopup("Game over", "You scored " + score, "Try again");
  } else {
    if (!hasMove()) {
      newBoard();
      showMessage("No moves left, new board!");
    }
    busy = false;
  }
}

function showPopup(title, text, buttonText) {
  setText("popupTitle", title);
  setText("popupText", text);
  setText("startButton", buttonText);
  document.getElementById("popup").hidden = false;
}

function startGame() {
  clearTimeout(timer);
  score = 0;
  moves = 25;
  goal = 2000 + (level - 1) * 800;
  picked = null;
  busy = false;
  document.getElementById("popup").hidden = true;
  showMessage("");
  newBoard();
  updateScoreboard();
  startMusic();
}

var startX, startY, startCell;
var boardBox = document.getElementById("board");

boardBox.onpointerdown = function (event) {
  var cell = event.target.closest(".cell");
  if (cell && !busy) {
    startCell = [Number(cell.dataset.row), Number(cell.dataset.col)];
    startX = event.clientX;
    startY = event.clientY;
  }
};

window.onpointerup = function (event) {
  if (!startCell || busy) return;
  var x = event.clientX - startX;
  var y = event.clientY - startY;
  var cell = startCell;
  startCell = null;

  if (Math.abs(x) < 20 && Math.abs(y) < 20) {
    clickCandy(cell);
  } else if (Math.abs(x) > Math.abs(y)) {
    swipe(cell, [cell[0], cell[1] + (x > 0 ? 1 : -1)]);
  } else {
    swipe(cell, [cell[0] + (y > 0 ? 1 : -1), cell[1]]);
  }
};

function swipe(a, b) {
  picked = null;
  if (b[0] >= 0 && b[0] < size && b[1] >= 0 && b[1] < size) {
    trySwap(a, b);
  }
}

function clickCandy(cell) {
  if (picked && Math.abs(picked[0] - cell[0]) + Math.abs(picked[1] - cell[1]) == 1) {
    var first = picked;
    picked = null;
    trySwap(first, cell);
  } else {
    picked = cell;
    drawBoard();
    boardBox.children[cell[0] * size + cell[1]].classList.add("selected");
  }
}

document.getElementById("startButton").onclick = startGame;
document.getElementById("restartButton").onclick = startGame;

document.getElementById("musicButton").onclick = function () {
  musicOn = !musicOn;
  if (musicOn) startMusic(); else music.pause();
  setText("musicButton", "Music: " + (musicOn ? "on" : "off"));
};

document.getElementById("soundButton").onclick = function () {
  soundOn = !soundOn;
  setText("soundButton", "Sounds: " + (soundOn ? "on" : "off"));
};

newBoard();
updateScoreboard();