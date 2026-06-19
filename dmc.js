(function(){
  "use strict";

  const WIN_TARGET = 5;
  const WIN_LINES = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];

  const boardEl = document.getElementById('board');
  const boardWrapEl = document.getElementById('board-wrap');
  const statusEl = document.getElementById('status');
  const scoreXEl = document.getElementById('score-x');
  const scoreOEl = document.getElementById('score-o');
  const cardP1 = document.getElementById('card-p1');
  const cardP2 = document.getElementById('card-p2');
  const newRoundBtn = document.getElementById('new-round-btn');
  const resetScoreBtn = document.getElementById('reset-score-btn');
  const overlay = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlaySub = document.getElementById('overlay-sub');
  const overlayRestartBtn = document.getElementById('overlay-restart-btn');

  const setupPanel = document.getElementById('setup-panel');
  const gameArea = document.getElementById('game-area');
  const modePills = document.getElementById('mode-pills');
  const markRow = document.getElementById('mark-row');
  const markPills = document.getElementById('mark-pills');
  const difficultyRow = document.getElementById('difficulty-row');
  const difficultyPills = document.getElementById('difficulty-pills');
  const beginBtn = document.getElementById('begin-btn');
  const changeModeBtn = document.getElementById('change-mode-btn');
  const nameXEl = document.getElementById('name-x');
  const nameOEl = document.getElementById('name-o');

  const pvpCharacterRow = document.getElementById('pvp-character-row');
  const charGridX = document.getElementById('char-grid-x');
  const charGridO = document.getElementById('char-grid-o');
  const customNameX = document.getElementById('custom-name-x');
  const customNameO = document.getElementById('custom-name-o');

  const cpuCharacterRow = document.getElementById('cpu-character-row');
  const charGridCpuSide = document.getElementById('char-grid-cpu');
  const customNameCpuSide = document.getElementById('custom-name-cpu');

  const ROSTER = [
    { name:'Dante',   accent:'#ff1f3d' },
    { name:'Vergil',  accent:'#6a7fd9' }
  ];

  let charSelX = ROSTER[0].name;
  let charSelO = ROSTER[1].name;
  let charSelCpuSide = ROSTER[0].name;

  function buildCharGrid(gridEl, defaultName, onPick){
    gridEl.innerHTML = '';
    ROSTER.forEach(function(ch){
      const p = document.createElement('div');
      p.className = 'char-pill' + (ch.name === defaultName ? ' selected' : '');
      p.textContent = ch.name;
      p.style.setProperty('--accent', ch.accent);
      p.style.setProperty('--accent-glow', ch.accent + '66');
      p.addEventListener('click', function(){
        [...gridEl.children].forEach(c => c.classList.remove('selected'));
        p.classList.add('selected');
        onPick(ch.name);
      });
      gridEl.appendChild(p);
    });
  }

  buildCharGrid(charGridX, charSelX, function(name){ charSelX = name; customNameX.value = ''; });
  buildCharGrid(charGridO, charSelO, function(name){ charSelO = name; customNameO.value = ''; });
  buildCharGrid(charGridCpuSide, charSelCpuSide, function(name){ charSelCpuSide = name; customNameCpuSide.value = ''; });

  customNameX.addEventListener('input', function(){
    if(customNameX.value.trim()){
      [...charGridX.children].forEach(c => c.classList.remove('selected'));
    }
  });
  customNameO.addEventListener('input', function(){
    if(customNameO.value.trim()){
      [...charGridO.children].forEach(c => c.classList.remove('selected'));
    }
  });
  customNameCpuSide.addEventListener('input', function(){
    if(customNameCpuSide.value.trim()){
      [...charGridCpuSide.children].forEach(c => c.classList.remove('selected'));
    }
  });

  let vsComputer = false;
  let humanMark = 'X';
  let cpuMark = 'O';
  let difficulty = 'medium';

  /* ----  PANEL ---- */
  modePills.addEventListener('click', function(e){
    const pill = e.target.closest('.pill');
    if(!pill) return;
    [...modePills.children].forEach(p => p.classList.remove('selected'));
    pill.classList.add('selected');
    vsComputer = pill.dataset.mode === 'cpu';
    markRow.style.display = vsComputer ? 'flex' : 'none';
    difficultyRow.style.display = vsComputer ? 'flex' : 'none';
    cpuCharacterRow.style.display = vsComputer ? 'flex' : 'none';
    pvpCharacterRow.style.display = vsComputer ? 'none' : 'flex';
  });

  markPills.addEventListener('click', function(e){
    const pill = e.target.closest('.pill');
    if(!pill) return;
    [...markPills.children].forEach(p => p.classList.remove('selected'));
    pill.classList.add('selected');
    humanMark = pill.dataset.mark;
    cpuMark = humanMark === 'X' ? 'O' : 'X';
  });

  difficultyPills.addEventListener('click', function(e){
    const pill = e.target.closest('.pill');
    if(!pill) return;
    [...difficultyPills.children].forEach(p => p.classList.remove('selected'));
    pill.classList.add('selected');
    difficulty = pill.dataset.diff;
  });

  beginBtn.addEventListener('click', function(){
    if(vsComputer){
      const cpuSideCustom = customNameCpuSide.value.trim();
      const humanName = cpuSideCustom || charSelCpuSide;
      NAMES.X = (cpuMark === 'X') ? 'Demon' : humanName;
      NAMES.O = (cpuMark === 'O') ? 'Demon' : humanName;
    } else {
      const xCustom = customNameX.value.trim();
      const oCustom = customNameO.value.trim();
      NAMES.X = xCustom || charSelX;
      NAMES.O = oCustom || charSelO;
    }
    nameXEl.textContent = NAMES.X;
    nameOEl.textContent = NAMES.O;
    setupPanel.classList.add('hidden');
    gameArea.classList.remove('hidden');
    resetScore();
  });

  changeModeBtn.addEventListener('click', function(){
    gameArea.classList.add('hidden');
    setupPanel.classList.remove('hidden');
    overlay.classList.remove('show');
  });


  let cells = Array(9).fill(null);
  let current = 'X';
  let gameActive = true;
  let scores = { X: 0, O: 0 };
  let NAMES = { X: 'Dante', O: 'Vergil' };

  function buildBoard(){
    boardEl.innerHTML = '';
    for(let i=0;i<9;i++){
      const c = document.createElement('div');
      c.className = 'cell';
      c.dataset.idx = i;
      c.addEventListener('click', onCellClick);
      boardEl.appendChild(c);
    }
  }

  function onCellClick(e){
    const idx = Number(e.currentTarget.dataset.idx);
    if(!gameActive || cells[idx]) return;
    if(vsComputer && current === cpuMark) return; // block clicks during CPU's turn
    placeMark(idx, current);
  }

  function placeMark(idx, player){
    cells[idx] = player;
    const cellEl = boardEl.children[idx];
    cellEl.classList.add('filled');
    const span = document.createElement('span');
    span.className = player === 'X' ? 'mark-x' : 'mark-o';
    span.textContent = player === 'X' ? '✕' : '◯';
    cellEl.appendChild(span);

    const winLine = checkWin(player);
    if(winLine){
      handleRoundWin(player, winLine);
      return;
    }
    if(cells.every(c => c)){
      handleDraw();
      return;
    }
    current = current === 'X' ? 'O' : 'X';
    updateStatus();
    updateActiveCard();

    maybeTriggerCpuMove();
  }

  function maybeTriggerCpuMove(){
    if(!vsComputer || !gameActive || current !== cpuMark) return;
    boardEl.classList.add('thinking');
    updateStatus(`${NAMES[cpuMark]} is plotting...`, false);
    setTimeout(function(){
      boardEl.classList.remove('thinking');
      if(!gameActive) return;
      const idx = chooseCpuMove();
      if(idx !== null && idx !== undefined) placeMark(idx, cpuMark);
    }, 500 + Math.random() * 350);
  }

  /* ---- CPU move selection ---- */
  function emptyIndices(arr){
    const out = [];
    for(let i=0;i<9;i++) if(!arr[i]) out.push(i);
    return out;
  }

  function chooseCpuMove(){
    const empties = emptyIndices(cells);
    if(empties.length === 0) return null;

    if(difficulty === 'easy'){
      // mostly random, occasionally blocks an immediate loss
      if(Math.random() < 0.25){
        const block = findImmediateThreat(cells, humanMark);
        if(block !== null) return block;
      }
      return empties[Math.floor(Math.random() * empties.length)];
    }

    if(difficulty === 'medium'){
      // take a win if available, block if needed, otherwise random with light strategy
      const winMove = findImmediateThreat(cells, cpuMark);
      if(winMove !== null) return winMove;
      const blockMove = findImmediateThreat(cells, humanMark);
      if(Math.random() < 0.7 && blockMove !== null) return blockMove;
      if(empties.includes(4) && Math.random() < 0.5) return 4;
      return empties[Math.floor(Math.random() * empties.length)];
    }
    
    return bestMinimaxMove(cells, cpuMark, humanMark);
  }

  function findImmediateThreat(board, player){
    for(const line of WIN_LINES){
      const vals = line.map(i => board[i]);
      const playerCount = vals.filter(v => v === player).length;
      const emptyCount = vals.filter(v => !v).length;
      if(playerCount === 2 && emptyCount === 1){
        return line[vals.findIndex(v => !v)];
      }
    }
    return null;
  }

  function bestMinimaxMove(board, aiPlayer, oppPlayer){
    let bestScore = -Infinity;
    let bestMove = null;
    for(const idx of emptyIndices(board)){
      const next = board.slice();
      next[idx] = aiPlayer;
      const score = minimax(next, 0, false, aiPlayer, oppPlayer);
      if(score > bestScore){
        bestScore = score;
        bestMove = idx;
      }
    }
    return bestMove;
  }

  function boardWinner(board){
    for(const line of WIN_LINES){
      const [a,b,c] = line;
      if(board[a] && board[a] === board[b] && board[b] === board[c]) return board[a];
    }
    return null;
  }

  function minimax(board, depth, isMax, aiPlayer, oppPlayer){
    const winner = boardWinner(board);
    if(winner === aiPlayer) return 10 - depth;
    if(winner === oppPlayer) return depth - 10;
    if(emptyIndices(board).length === 0) return 0;

    if(isMax){
      let best = -Infinity;
      for(const idx of emptyIndices(board)){
        const next = board.slice();
        next[idx] = aiPlayer;
        best = Math.max(best, minimax(next, depth+1, false, aiPlayer, oppPlayer));
      }
      return best;
    } else {
      let best = Infinity;
      for(const idx of emptyIndices(board)){
        const next = board.slice();
        next[idx] = oppPlayer;
        best = Math.min(best, minimax(next, depth+1, true, aiPlayer, oppPlayer));
      }
      return best;
    }
  }

  function checkWin(player){
    for(const line of WIN_LINES){
      if(line.every(i => cells[i] === player)) return line;
    }
    return null;
  }

  function updateStatus(text, isWin){
    if(text !== undefined){
      statusEl.textContent = text;
    } else if(vsComputer && current === cpuMark){
      statusEl.textContent = `${NAMES[current]}'s turn to strike`;
    } else {
      statusEl.textContent = `${NAMES[current]}'s turn to strike`;
    }
    statusEl.classList.toggle('win', !!isWin);
  }

  function updateActiveCard(){
    cardP1.classList.toggle('active', current === 'X' && gameActive);
    cardP2.classList.toggle('active', current === 'O' && gameActive);
  }

  function handleRoundWin(player, line){
    gameActive = false;
    line.forEach(i => boardEl.children[i].classList.add('win-cell'));
    boardWrapEl.classList.add('shake');
    setTimeout(()=> boardWrapEl.classList.remove('shake'), 500);

    scores[player]++;
    if(player === 'X') scoreXEl.textContent = scores.X;
    else scoreOEl.textContent = scores.O;

    cardP1.classList.remove('active');
    cardP2.classList.remove('active');

    updateStatus(`${NAMES[player]} claims the round!`, true);

    if(scores[player] >= WIN_TARGET){
      setTimeout(()=> showFinalVictory(player), 700);
    }
  }

  function handleDraw(){
    gameActive = false;
    cardP1.classList.remove('active');
    cardP2.classList.remove('active');
    updateStatus('A standoff — the seal holds firm', false);
  }

  function newRound(){
    cells = Array(9).fill(null);
    current = 'X';
    gameActive = true;
    buildBoard();
    updateStatus();
    updateActiveCard();
    maybeTriggerCpuMove();
  }

  function resetScore(){
    scores = { X:0, O:0 };
    scoreXEl.textContent = 0;
    scoreOEl.textContent = 0;
    newRound();
  }

  function showFinalVictory(player){
    overlayTitle.textContent = `${NAMES[player].toUpperCase()} WINS`;
    overlaySub.textContent = `${WIN_TARGET} victories claimed. The pact is complete.`;
    overlay.classList.add('show');
    launchConfetti(player === 'X' ? '#ff1f3d' : '#c9a961');
  }

  newRoundBtn.addEventListener('click', newRound);
  resetScoreBtn.addEventListener('click', resetScore);
  overlayRestartBtn.addEventListener('click', function(){
    overlay.classList.remove('show');
    resetScore();
  });

  buildBoard();
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let animId = null;

  function resizeCanvas(){
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  const PALETTE = ['#ff1f3d', '#a30d1a', '#c9a961', '#e8e2d4', '#5c0a0a'];

  function launchConfetti(accent){
    particles = [];
    const count = 160;
    for(let i=0;i<count;i++){
      particles.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height * 0.4,
        vx: (Math.random() - 0.5) * 2.2,
        vy: 2 + Math.random() * 3.5,
        size: 5 + Math.random() * 7,
        color: Math.random() < 0.35 ? accent : PALETTE[Math.floor(Math.random()*PALETTE.length)],
        rotation: Math.random() * 360,
        vr: (Math.random() - 0.5) * 8,
        shape: Math.random() < 0.5 ? 'rect' : 'diamond',
        life: 0,
        maxLife: 260 + Math.random() * 120
      });
    }
    if(!animId) animLoop();
  }

  function animLoop(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    let alive = false;
    for(const p of particles){
      p.life++;
      if(p.life > p.maxLife) continue;
      alive = true;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.02;
      p.rotation += p.vr;

      const fadeStart = p.maxLife * 0.8;
      const alpha = p.life > fadeStart ? Math.max(0, 1 - (p.life - fadeStart)/(p.maxLife - fadeStart)) : 1;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation * Math.PI/180);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 6;
      if(p.shape === 'rect'){
        ctx.fillRect(-p.size/2, -p.size/3, p.size, p.size*0.66);
      } else {
        ctx.beginPath();
        ctx.moveTo(0,-p.size/2);
        ctx.lineTo(p.size/2,0);
        ctx.lineTo(0,p.size/2);
        ctx.lineTo(-p.size/2,0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    if(alive){
      animId = requestAnimationFrame(animLoop);
    } else {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      animId = null;
      particles = [];
    }
  }

})();
