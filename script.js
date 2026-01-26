let board = [], selected = null, current = 'red';
let timer = 60, interval;
let redCap = 0, blackCap = 0;
let history = [];
let undoStack = [], redoStack = [];
let mustContinue = false;
let gameOver = false;

$(function () {
  $('<div id="winnerDisplay"></div>').insertBefore('#board').css({ 'font-size': '24px', 'font-weight': 'bold' });
  init();
  $('#undoBtn').click(undo);
  $('#redoBtn').click(redo);
  $('#resetBtn').click(init);
  $('.accordion-header').click(function () { $(this).next().slideToggle(); });
});

function init() {
  board = []; history = []; undoStack = []; redoStack = [];
  redCap = blackCap = 0; current = 'red'; selected = null; mustContinue = false; gameOver = false;

  $('#winner').text('–').removeClass('winner-red winner-black');
  $('#winnerDisplay').text('');
  $('#movesTable tbody').empty();

  for (let r = 0; r < 8; r++) {
    board[r] = [];
    for (let c = 0; c < 8; c++) {
      let p = null;
      if ((r + c) % 2 && r < 3) p = { c: 'black', k: false };
      if ((r + c) % 2 && r > 4) p = { c: 'red', k: false };
      board[r][c] = p;
    }
  }
  highlightMandatory();
  resetTimer();
  $('#time').show();
  $('#turn').show();
  render();
}

function render() {
  $('#board').empty();
  const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  for (let c = 0; c < 8; c++) $('#board').append($('<div>').addClass('col-label').css('left', 70 * c + 'px').text(letters[c]));
  for (let r = 0; r < 8; r++) $('#board').append($('<div>').addClass('row-label').css('top', 70 * r + 'px').text(8 - r));

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = $('<div>').addClass('cell').addClass((r + c) % 2 ? 'dark' : 'light').click(() => move(r, c));
      const p = board[r][c];
      if (p) {
        const el = $('<div>').addClass('piece').addClass(p.c).toggleClass('king', p.k)
          .toggleClass('selected', selected && selected.r === r && selected.c === c)
          .click(e => { e.stopPropagation(); select(r, c); });
        cell.append(el);
      }
      $('#board').append(cell);
    }
  }

  if (!gameOver) {
    $('#turn').text(current === 'red' ? 'Rot' : 'Schwarz').show();
    $('#time').show();
  } else {
    $('#turn').hide();
    $('#time').hide();
  }

  $('#redCap').text(redCap);
  $('#blackCap').text(blackCap);

  // Zughistorie mit Spielerfarben, Gewinner korrekt
  const rows = history.map((h, i) => {
    let rowStyle = h.winner ? 'background:#c8e6c9;font-weight:bold;' : '';
    let actionColor = h.player === 'red' ? 'color:#e53935;' : h.player === 'black' ? 'color:#111;' : '';
    let actionText = '';
    if (h.winner) {
      actionText = `🏆 Gewinner: ${h.winner}`;
    } else {
      const from = coordsToNotation(h.fromR, h.fromC);
      const to = coordsToNotation(h.toR, h.toC);
      actionText = h.type;
    }
    return `<tr style="${rowStyle}">
      <td>${i + 1}</td>
      <td>${h.player}</td>
      <td>${h.winner ? '–' : coordsToNotation(h.fromR, h.fromC) + ' → ' + coordsToNotation(h.toR, h.toC)}</td>
      <td style="${actionColor}">${actionText}</td>
    </tr>`;
  }).join('');
  $('#movesTable tbody').html(rows);

  highlightMandatory();
}

function select(r, c) { if (gameOver) return; if (board[r][c] && board[r][c].c === current) { selected = { r, c }; render(); } }

function move(r, c) {
  if (gameOver || !selected || board[r][c]) return;
  const p = board[selected.r][selected.c];
  const dr = r - selected.r, dc = c - selected.c;

  if (!mustContinue && Math.abs(dr) === 1 && Math.abs(dc) === 1 && dirOK(p, dr)) {
    saveState(); simpleMove(r, c, false); endTurn();
  }

  if (Math.abs(dr) === 2 && Math.abs(dc) === 2 && dirOK(p, dr)) {
    const mr = selected.r + dr / 2, mc = selected.c + dc / 2, mid = board[mr][mc];
    if (mid && mid.c !== p.c) {
      saveState(); board[mr][mc] = null; mid.c === 'red' ? redCap++ : blackCap++;
      simpleMove(r, c, true);
      if (canCapture(r, c)) { mustContinue = true; selected = { r, c }; render(); return; }
      endTurn();
    }
  }
}

function simpleMove(r, c, capture) {
  board[r][c] = board[selected.r][selected.c]; board[selected.r][selected.c] = null;
  if (board[r][c].c === 'red' && r === 0) board[r][c].k = true;
  if (board[r][c].c === 'black' && r === 7) board[r][c].k = true;
  history.push({ player: current, fromR: selected.r, fromC: selected.c, toR: c ? r : c, toC: c, type: capture ? 'Schlag' : 'Zug' });
}

function endTurn() {
  mustContinue = false; selected = null; checkWinner();
  if (gameOver) return;
  current = current === 'red' ? 'black' : 'red';
  resetTimer();
  render();
}

function checkWinner() {
  let red = 0, black = 0, movesAvailable = false;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r][c]; if (!p) continue;
    p.c === 'red' ? red++ : black++;
    if (canMove(r, c)) movesAvailable = true;
  }
  if (red === 0 || black === 0 || !movesAvailable) {
    gameOver = true;
    clearInterval(interval);
    const win = red === 0 ? 'Schwarz' : (!movesAvailable ? current === 'red' ? 'Schwarz' : 'Rot' : 'Rot');
    $('#winner').text('🏆 Gewinner: ' + win).removeClass('winner-red winner-black').addClass(win === 'Rot' ? 'winner-red' : 'winner-black');
    $('#winnerDisplay').text('🏆 Gewinner: ' + win).css('color', win === 'Rot' ? '#e53935' : '#111');
    history.push({ player: '-', fromR: '-', fromC: '-', toR: '-', toC: '-', type: 'Gewinner', winner: win });
    render();
  }
}

// Rest: canMove, canCapture, highlightMandatory, dirOK, saveState, undo, redo, resetTimer, coordsToNotation
function canMove(r, c) { const p = board[r][c]; if (!p) return false; const dirs = [[1, 1], [1, -1], [-1, 1], [-1, -1]]; for (const [dr, dc] of dirs) { const nr = r + dr, nc = c + dc; if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && !board[nr][nc] && dirOK(p, dr)) return true; const nr2 = r + 2 * dr, nc2 = c + 2 * dc; if (nr2 >= 0 && nr2 < 8 && nc2 >= 0 && nc2 < 8) { const mid = board[r + dr][c + dc]; if (mid && mid.c !== p.c && !board[nr2][nc2] && dirOK(p, dr)) return true; } } return false; }
function canCapture(r, c) { const p = board[r][c]; const d = [[1, 1], [1, -1], [-1, 1], [-1, -1]]; for (const [dr, dc] of d) { const nr = r + 2 * dr, nc = c + 2 * dc; if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue; const mid = board[r + dr][c + dc]; if (mid && mid.c !== p.c && !board[nr][nc] && dirOK(p, dr)) return true; } return false; }
function highlightMandatory() { $('.cell').removeClass('must-capture'); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { if (board[r][c] && board[r][c].c === current && canCapture(r, c)) $('.cell').eq(r * 8 + c).addClass('must-capture'); } }
function dirOK(p, dr) { return p.k || (p.c === 'red' && dr < 0) || (p.c === 'black' && dr > 0); }
function saveState() { undoStack.push(JSON.stringify({ board, redCap, blackCap, history, current, gameOver })); redoStack = []; }
function undo() { if (!undoStack.length) return; redoStack.push(JSON.stringify({ board, redCap, blackCap, history, current, gameOver })); const s = JSON.parse(undoStack.pop()); board = s.board; redCap = s.redCap; blackCap = s.blackCap; history = s.history; current = s.current; gameOver = s.gameOver; render(); }
function redo() { if (!redoStack.length) return; undoStack.push(JSON.stringify({ board, redCap, blackCap, history, current, gameOver })); const s = JSON.parse(redoStack.pop()); board = s.board; redCap = s.redCap; blackCap = s.blackCap; history = s.history; current = s.current; gameOver = s.gameOver; render(); }
function resetTimer() { clearInterval(interval); timer = 60; $('#time').text(timer); if (!gameOver) { $('#time').show(); $('#turn').show(); interval = setInterval(() => { timer--; $('#time').text(timer); if (timer <= 0 && !gameOver) endTurn(); }, 1000); } else { $('#time').hide(); $('#turn').hide(); } }
function coordsToNotation(r, c) { const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']; return (r === '-' || c === '-' ? '-' : letters[c] + (8 - r)); }
