/**
 * 兩軍交戰 — GitHub Pages Static P2P Client Controller
 */
(function () {
  'use strict';

  const COLS = ['A', 'B', 'C', 'D', 'E'];
  const ROWS = [1, 2, 3, 4, 5];
  const ALL_COORDS = [];
  for (const r of ROWS) {
    for (const c of COLS) ALL_COORDS.push(`${c}${r}`);
  }

  const socket = window.createP2PSocket();
  const decks = Object.values(window.QuestionBank.DECK_CATALOG);
  const $ = (id) => document.getElementById(id);

  const title = document.title;
  const readPref = key=>{try{return localStorage.getItem('twoArmies_'+key)}catch{return null}};
  const savePref = (key,val)=>{try{localStorage.setItem('twoArmies_'+key,val)}catch{}};
  let netBusy=false, rolling=null, gameState=null;
  function setLobbyBusy(busy){
    for (const id of ['btn-create-room','btn-join-room','btn-start-ai']) $(id).disabled=busy||netBusy;
  }
  function selectMode(idx){
    document.querySelectorAll('[data-mode]').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(idx===i)));
    document.querySelectorAll('.lobby-grid > .panel-card').forEach((card,i)=>card.classList.toggle('selected-mode',idx===i));
  }
  function retryConnection(){
    setLobbyBusy(true);
    socket.emit('rejoin_room',{},resp=>{
      if(resp?.ok||resp?.skipped){netBusy=false;$('net-status').hidden=true;}
      setLobbyBusy(false);
    });
  }
  function resetTransient(){
    clearBombingAnimation(false);
    clearTimeout(strikeBannerTimeout); clearInterval(timerInterval);timerInterval=null;
    clearInterval(rolling);rolling=null;
    $('dice-cube').classList.remove('rolling');
    $('strike-banner').hidden=true;
    $('btn-submit-strike').disabled=false;
    $('inspect').close();closeStrikeModal();
    lastNotifiedTurnKey=null;
    $('mistakes').open=false;
    document.title=title;
  }
  let clockOffsetMs = 0;
  let timerInterval = null;

  let localPlacements = {};
  let selectedTroopId = null;

  let activeTargetCoord = null;
  let strikeBannerTimeout = null;
  let lastNotifiedTurnKey = null;
  let resultModalShownForMatch = false;
  let isBombingAnimating = false;
  let deferResultModal = false;
  let pendingGameState = null;
  let pendingGameOver = null;
  let bombingTimers = [];
  let bombingRafId = null;
  let autoSwitchTabTimer = null;
  let bombingImpactHoldUntil = 0;

  function cancelAutoSwitchTab() {
    if (autoSwitchTabTimer) {
      clearTimeout(autoSwitchTabTimer);
      autoSwitchTabTimer = null;
    }
  }

  function setMobileBoardTab(tab) {
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    $('panel-attack-board').classList.toggle('active-tab', tab === 'attack');
    $('panel-defense-board').classList.toggle('active-tab', tab === 'defense');
  }

  function scheduleSwitchToAttackBoard() {
    cancelAutoSwitchTab();
    const waitMs = Math.max(0, bombingImpactHoldUntil - Date.now());
    if (waitMs === 0 && !isBombingAnimating) {
      setMobileBoardTab('attack');
      return;
    }
    autoSwitchTabTimer = setTimeout(() => {
      autoSwitchTabTimer = null;
      if (
        !isBombingAnimating &&
        gameState &&
        gameState.phase === 'battle' &&
        gameState.activeSeat === gameState.viewerSeat
      ) {
        setMobileBoardTab('attack');
      }
    }, waitMs || 1250);
  }

  function showView(viewId) {
    if ($(viewId)?.classList.contains('active')) return;
    window.scrollTo(0,0);
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const el = $(viewId);
    if (el) el.classList.add('active');
  }

  function showToast(text, cls = '') {
    const container = $('toast-container');
    const div = document.createElement('div');
    div.className = `toast ${cls}`.trim();
    div.textContent = text;
    container.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.25s ease';
      setTimeout(() => div.remove(), 260);
    }, 3400);
  }

  function showStrikeBanner(type, icon, title, subHtml) {
    const el = $('strike-banner');
    el.className = `strike-banner type-${type}`;
    $('strike-banner-icon').textContent = icon;
    $('strike-banner-title').textContent = title;
    $('strike-banner-sub').innerHTML = subHtml || '';
    el.hidden = false;

    if (strikeBannerTimeout) clearTimeout(strikeBannerTimeout);
    strikeBannerTimeout = setTimeout(() => {
      el.hidden = true;
    }, 2800);
  }

  function copyToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast(successMsg))
        .catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      if (!document.execCommand('copy')) throw Error();
      showToast(successMsg);
    } catch (_) {
      showToast('請手動複製：' + text);
    }
    ta.remove();
  }

  function getInviteUrl(roomCode) {
    const base = window.location.href.split('?')[0].split('#')[0];
    return `${base}?room=${roomCode}`;
  }

  function getNickname() {
    const val = $('input-nickname').value.trim();
    if (val) {
      savePref('nickname',val);
      return val;
    }
    $('input-nickname').value = '指揮官';
    savePref('nickname','指揮官');
    return '指揮官';
  }

  function formatTimer(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function updateDeckDesc() {
    const deckId = $('create-deck').value;
    const deck = decks.find((d) => d.id === deckId);
    if (deck) {
      $('create-deck-desc').textContent = deck.description;
      $('create-dice').checked = Boolean(deck.defaultUseDice);
    }
  }

  function updateAiDeckDesc() {
    const hint = $('ai-deck-desc');
    if (!hint) return;
    const deckId = $('ai-deck').value;
    const deck = decks.find((d) => d.id === deckId);
    if (deck) {
      hint.textContent = deck.description;
    }
  }

  let teamSize=2;
  function modeName(n){return n+' 對 '+n;}
  function humanAllies(){
    const me=gameState.viewerSeat;
    return gameState.seats.filter((p,i)=>i!==me && i%2===me%2 && !p.ai);
  }
  function setSize(n){
    teamSize=[1,2,3].includes(n)?n:2;
    savePref('size',teamSize);
    document.querySelectorAll('[data-size]').forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.size===teamSize)));
    $('mode-title').textContent=modeName(teamSize);
    $('invite-count').textContent='邀請 '+(2*teamSize-1)+' 名同學，';
    $('ai-count').textContent=teamSize===1?'單獨挑戰一位電腦。':'你和 '+(teamSize-1)+' 位電腦隊友，對戰 '+teamSize+' 位電腦。';
  }
  function initLobby() {
    setSize(Number(readPref('size')));
    document.querySelectorAll('[data-size]').forEach(btn=>btn.onclick=()=>setSize(+btn.dataset.size));
    const savedName = readPref('nickname');
    if (savedName) $('input-nickname').value = savedName;

    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get('room');
    const hasInvite = urlRoom && /^\d{4}$/.test(urlRoom.trim());
    selectMode(hasInvite ? 1 : 0);
    document.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>selectMode(+btn.dataset.mode));
    if (readPref('sound')==='off') $('btn-sound').click();
    for (const id of ['create-deck','ai-deck','ai-difficulty','create-timer','ai-timer','ai-army','create-army']) {
      const el=$(id), saved=readPref(id);
      if (saved && [...el.options].some(o=>o.value===saved)) el.value=saved;
      el.addEventListener('change',()=>savePref(id,el.value));
    }
    if (hasInvite) {
      $('join-code').value = urlRoom.trim();
      showToast(`已帶入房號 ${urlRoom.trim()}，請確認暱稱後點「加入或重連」。`);
    }
    updateDeckDesc();
    updateAiDeckDesc();
  }

  function syncTopbar() {
    if (!gameState) {
      $('topbar-room-pill').hidden = true;
      $('btn-leave').hidden = true;
      return;
    }
    $('topbar-room-pill').hidden = gameState.isVsAI;
    $('topbar-room-code').textContent = gameState.roomCode;
    $('btn-leave').hidden = false;
  }

  function renderState() {
    syncTopbar();
    if (!gameState) {
      showView('view-lobby');
      return;
    }
    if (gameState.phase === 'waiting') {
      resultModalShownForMatch = false;
      $('modal-result').hidden = true;
      $('modal-strike').hidden = true;
      lastNotifiedTurnKey = null;
      showView('view-waiting');
      renderWaitingRoom();
    } else if (gameState.phase === 'deployment') {
      resultModalShownForMatch = false;
      $('modal-result').hidden = true;
      $('modal-strike').hidden = true;
      showView('view-deployment');
      renderDeployment();
    } else if (gameState.phase === 'battle' || gameState.phase === 'finished') {
      showView('view-battle');
      renderBattle();
    }
  }

  const seatLabels=['紅 1','綠 1','紅 2','綠 2','紅 3','綠 3'];
  function renderSeats(id) {
    const target=$(id);
    target.replaceChildren();
    const g=gameState;
    target.dataset.count=g.seats.length;
    g.seats.forEach((p,i)=>{
      const box=document.createElement('div');
      box.className='pair-seat '+(i%2?'jade':'ruby');
      const add=(tag,txt)=>{
        const el=document.createElement(tag);
        el.textContent=txt;
        box.appendChild(el);
        return el;
      };
      const now=g.phase==='battle' && i===g.activeSeat;
      box.classList.toggle('current',now);
      if(!p)box.classList.add('vacant');
      add('b',seatLabels[i]);
      const who=i===g.viewerSeat?'你':p?.ai?'電腦':i%2===g.viewerSeat%2?'隊友':'對手';
      const name=add('strong',p?p.name:'等候加入');
      name.title=name.textContent;
      if (p) {
        const detail=!p.connected?'離線':now?'出手中':g.phase==='finished'?(p.ready||p.ai?'已就緒':'結算中'):p.vote?'提議投降':'';
        const label=i===g.hostSeat&&!g.isVsAI&&!detail?'房主':detail;
        add('small',who+(label?' · '+label:''));
        if(g.phase==='finished')add('em','答對 '+p.correct+'/'+p.shots+' · 命中 '+p.hits);
        if (!p.connected && ['waiting','finished'].includes(g.phase) && g.viewerSeat===g.hostSeat) {
          const btn=add('button',g.phase==='waiting'?'釋出空位':'電腦接替');
          btn.className='btn btn-ghost btn-sm';
          btn.onclick=()=>{if(confirm('釋出 '+p.name+' 的座位後，該玩家無法再接手。確定繼續？'))
            socket.emit('release_seat',{index:i},handleFailure);};
        }
      }
      target.appendChild(box);
    });
  }
  function handleFailure(resp){
    if(!resp?.ok)showToast(resp?.error||'沒有成功，請重試。','error');
  }
  $('fill-bots').onclick=()=>socket.emit('fill_bots',{},handleFailure);

  function renderWaitingRoom() {
    if(location.protocol==='file:') $('btn-copy-invite').hidden=true;
    $('waiting-room-code').textContent = gameState.roomCode;
    renderSeats('lobby-seats');
    const count=gameState.seats.filter(Boolean).length;
    $('room-count').textContent=modeName(gameState.seats.length/2)+'　'+count+' / '+gameState.seats.length;
    $('fill-bots').hidden=gameState.hostSeat!==gameState.viewerSeat;
    $('fill-bots').textContent='補入 '+(gameState.seats.length-count)+' 名電腦玩家並開始';
    const timerText =
      gameState.timeLimitSec > 0 ? `${gameState.timeLimitSec / 60} 分鐘限時` : '不限時間';
    const diceText = gameState.useDice ? '啟用 Ⓓ 骰子部隊' : '標準兵力（雙 ④）';
    $('waiting-settings-summary').textContent = `題庫：${gameState.deckMeta.name} ｜ ${timerText} ｜ ${diceText}`;
  }

  function renderDeployment() {
    const myArmy = gameState.viewerArmy;
    const enemyArmy = gameState.enemyArmy;
    const myPlayer = gameState.players[myArmy];
    const enemyPlayer = gameState.players[enemyArmy];
    const armyTitle = myArmy === 'red' ? '紅軍陣營' : '綠軍陣營';

    renderSeats('deploy-seats');
    $('deploy-heading').textContent = `${armyTitle} — 部署 13 支部隊`;
    $('deploy-board-badge').textContent = `${armyTitle}・部隊部署圖`;

    if (myPlayer.deploymentLocked) {
      localPlacements = { ...gameState.myPlacements };
      selectedTroopId = null;
    }

    const oppPill = $('deploy-opponent-status');
    if (enemyPlayer.deploymentLocked) {
      oppPill.textContent = `✅ ${enemyPlayer.name || '敵軍'}已完成部署！`;
      oppPill.classList.add('ready');
    } else {
      oppPill.textContent = `⏳ ${enemyPlayer.name || '敵軍'}正在部署部隊...`;
      oppPill.classList.remove('ready');
    }

    const dicePanel = $('deploy-dice-panel');
    if (gameState.useDice) {
      dicePanel.hidden = false;
      const diceCube = $('dice-cube');
      const rollBtn = $('btn-roll-dice');
      if (myPlayer.diceRolled) {
        diceCube.textContent = myPlayer.diceValue;
        diceCube.classList.remove('rolling');
        $('dice-status-text').textContent = `你的 Ⓓ 部隊已決定為「${myPlayer.diceValue} 萬兵力」！現在可以把 13 支部隊部署到地圖中。`;
        rollBtn.disabled = true;
        rollBtn.textContent = `已擲出 ${myPlayer.diceValue} 萬`;
      } else {
        diceCube.textContent = '?';
        $('dice-status-text').textContent = '本局啟用「Ⓓ 骰子部隊」規則，請先擲骰決定它的兵力（1～6 萬）！';
        rollBtn.disabled = rolling !== null;
        rollBtn.textContent = '🎲 擲出骰子！';
      }
    } else {
      dicePanel.hidden = true;
    }

    const placedIds = new Set(Object.values(localPlacements));
    if (!myPlayer.deploymentLocked && (!selectedTroopId || placedIds.has(selectedTroopId))) {
      const next = myPlayer.troops.find((t) => !placedIds.has(t.id));
      selectedTroopId = next ? next.id : null;
    }

    const placedCount = placedIds.size;
    $('placement-meter').value=placedCount;
    $('deploy-progress-text').textContent = `已部署 ${placedCount} / ${myPlayer.troops.length} 支`;
    const totalVal = (!gameState.useDice || myPlayer.diceRolled) ? myPlayer.strength.total : '--';
    $('deploy-total-strength').textContent = `總兵力 ${totalVal} 萬`;

    const canEdit = !syncing && !myPlayer.deploymentLocked && (!gameState.useDice || myPlayer.diceRolled);
    $('btn-random-deploy').disabled = !canEdit;
    $('btn-clear-deploy').disabled = !canEdit || placedCount === 0;
    const lockBtn = $('btn-lock-deploy');
    if (myPlayer.deploymentLocked) {
      lockBtn.disabled = true;
      lockBtn.textContent = '🔒 已鎖定部署，等待敵軍...';
    } else {
      lockBtn.disabled = !(canEdit && placedCount === myPlayer.troops.length);
      lockBtn.textContent = placedCount===13?'鎖定部署':'還差 '+(13-placedCount)+' 支';
    }

    const tray = $('deploy-troop-tray');
    tray.innerHTML = '';
    myPlayer.troops.forEach((t) => {
      const isPlaced = placedIds.has(t.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `troop-token army-${myArmy}`;
      if (t.isDice) btn.classList.add('is-dice');
      if (isPlaced) btn.classList.add('placed');
      if (selectedTroopId === t.id && !isPlaced) btn.classList.add('selected');
      btn.textContent = t.label;
      btn.title = t.value ? `${t.value} 萬兵力` : '請先擲骰決定兵力';
      btn.disabled = !canEdit || isPlaced;
      btn.addEventListener('click', () => {
        selectedTroopId = t.id;
        window.SoundFX.place();
        renderDeployment();
      });
      tray.appendChild(btn);
    });

    renderMathGrid($('deploy-grid'), gameState.myBoard, {
      mode: 'deploy',
      army: myArmy,
      canEdit,
      troops: myPlayer.troops,
      placements: localPlacements,
    });
  }

  let syncing=false;
  function syncDeployment(){
    if(syncing || gameState?.phase!=='deployment')return;
    syncing=true;
    renderDeployment();
    const match=gameState.matchId;
    socket.emit('edit_deployment',{placements:{...localPlacements},revision:gameState.revision},resp=>{
      syncing=false;
      if(gameState?.matchId!==match || gameState.phase!=='deployment')return;
      if(!resp?.ok){
        localPlacements={...gameState.myPlacements};
        handleFailure(resp);
      }
      renderDeployment();
    });
  }
  function handleDeployCellClick(coord) {
    if(syncing)return;
    const myPlayer = gameState.players[gameState.viewerArmy];
    if (myPlayer.deploymentLocked) return;
    if (gameState.useDice && !myPlayer.diceRolled) {
      showToast('請先點擊上方「擲出骰子」決定 Ⓓ 部隊兵力！', 'error');
      return;
    }

    if (localPlacements[coord]) {
      const removedId = localPlacements[coord];
      delete localPlacements[coord];
      selectedTroopId = removedId;
      window.SoundFX.remove();
      syncDeployment();
      return;
    }

    if (!selectedTroopId) {
      showToast('13 支部隊已全數放置完成！點擊格子可調整位置。');
      return;
    }

    localPlacements[coord] = selectedTroopId;
    window.SoundFX.place();
    const placedIds = new Set(Object.values(localPlacements));
    const next = myPlayer.troops.find((t) => !placedIds.has(t.id));
    selectedTroopId = next ? next.id : null;
    syncDeployment();
  }

  function renderBattle() {
    const myArmy = gameState.viewerArmy;
    const isMyTurn = gameState.phase === 'battle' && gameState.activeSeat === gameState.viewerSeat;
    const isFinished = gameState.phase === 'finished';

    document.title=isMyTurn?'輪到你了！｜'+modeName(gameState.seats.length/2):title;
    const turnKey = `${gameState.roomCode}_${gameState.turnNumber}_${gameState.turn}`;
    if (isMyTurn && lastNotifiedTurnKey !== turnKey) {
      lastNotifiedTurnKey=turnKey;
      scheduleSwitchToAttackBoard();
      window.SoundFX.turnReady();
    }

    renderSeats('turn-seats');
    renderArmyHud('red', myArmy === 'red');
    renderArmyHud('green', myArmy === 'green');

    $('hud-red').classList.toggle('active-turn', gameState.phase === 'battle' && gameState.turn === 'red');
    $('hud-green').classList.toggle('active-turn', gameState.phase === 'battle' && gameState.turn === 'green');

    $('hud-round').textContent = `第 ${gameState.turnNumber} 回合`;
    $('hud-deck-name').textContent = gameState.deckMeta.shortName;

    const turnEl = $('hud-turn-banner');
    turnEl.classList.remove('my-turn');
    if (isFinished) {
      turnEl.textContent =
        gameState.winner === 'draw'
          ? '🤝 對戰結束：平手'
          : `🏆 ${gameState.winner === 'red' ? '紅軍' : '綠軍'}獲勝！`;
    } else if (isMyTurn) {
      turnEl.textContent = '⚡ 輪到你發動空襲！';
      turnEl.classList.add('my-turn');
    } else {
      const p=gameState.seats[gameState.activeSeat];
      const relation=gameState.turn===myArmy?'隊友':'對手';
      turnEl.textContent=relation+' '+p.name+(p.connected?' 出手中':' 離線，等候重連');
    }

    updateTimerDisplay();

    $('attack-board-hint').textContent = isFinished
      ? '對戰結束！已顯示敵軍完整陣地與全部解答'
      : isMyTurn
      ? '⚡ 輪到你了！點擊任意未揭曉的格子解題發動空襲！'
      : '等候出手時，可以點選格子預覽題目。';

    $('finished-strip').hidden = !isFinished;
    $('btn-surrender').hidden = isFinished;
    const allies=humanAllies();
    $('btn-surrender').textContent=gameState.seats[gameState.viewerSeat].vote?'撤回投降':allies.some(p=>p.vote)?'同意投降':!allies.length?'投降':'提議投降';

    renderMathGrid($('battle-attack-grid'), gameState.enemyBoard, {
      mode: 'attack',
      army: gameState.enemyArmy,
      isMyTurn,
      isFinished,
    });

    renderMathGrid($('battle-defense-grid'), gameState.myBoard, {
      mode: 'defense',
      army: myArmy,
      isFinished,
    });

    renderBattleLog();

    if (isFinished) {
      updateResultModalContent();
      if (!resultModalShownForMatch && !deferResultModal) {
        resultModalShownForMatch = true;
        $('modal-strike').hidden = true;
        $('modal-result').hidden = false;
      }
    }
  }

  function renderArmyHud(army, isMe) {
    const p = gameState.players[army];
    $('hud-'+army).style.setProperty('--strength',100*p.strength.remaining/Math.max(1,p.strength.total)+'%');
    $('hud-'+army).querySelector('.troop-bar-label').textContent='剩餘 '+p.strength.remainingCount+' 支';
    const armyLabel = army === 'red' ? '紅軍' : '綠軍';
    $(`hud-${army}-name`).textContent = p.name || armyLabel;
    $(`hud-${army}-tag`).textContent = isMe
      ? `${armyLabel}（我方）`
      : p.isAI
      ? `${armyLabel}（電腦 AI）`
      : p.connected
      ? `${armyLabel}（在線）`
      : `${armyLabel}（離線）`;
    $(`hud-${army}-strength`).textContent = p.strength.remaining;

    const container = $(`hud-${army}-troops`);
    container.innerHTML = '';
    p.troops.forEach((t) => {
      const span = document.createElement('span');
      span.className = 'mini-troop';
      if (t.isDice) span.classList.add('is-dice');
      if (t.destroyed) span.classList.add('destroyed');
      span.textContent = t.isDice && t.value ? 'D' + t.value : t.label;
      span.title = t.destroyed ? `${t.value} 萬（已被殲滅）` : `${t.value} 萬（存活）`;
      container.appendChild(span);
    });
  }

  function updateTimerDisplay() {
    const timerEl = $('hud-timer');
    if (!gameState || (!gameState.endsAt && !gameState.skipAt) || gameState.phase !== 'battle') {
      timerEl.hidden = true;
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      return;
    }
    timerEl.hidden = !gameState.endsAt;
    const tick = () => {
      if (!gameState || gameState.phase !== 'battle') return;
      const now = Date.now() + clockOffsetMs;
      if (gameState.skipAt && !gameState.seats[gameState.activeSeat].connected) {
        const seconds = Math.max(0, Math.ceil((gameState.skipAt - now) / 1000));
        const msg = seatLabels[gameState.activeSeat] + ' 離線 · ' + seconds + ' 秒後跳過';
        if ($('hud-turn-banner').textContent !== msg) $('hud-turn-banner').textContent = msg;
      }
      if (!gameState.endsAt) return;
      const left = Math.max(0, gameState.endsAt - now);
      timerEl.textContent = formatTimer(left);
      timerEl.classList.toggle('urgent', left <= 60 * 1000);
    };
    tick();
    if (!timerInterval) timerInterval = setInterval(tick, 500);
  }

  function renderBattleLog() {
    const logEl = $('battle-log');
    logEl.innerHTML = '';
    const logs = [...(gameState.logs || [])].reverse();
    logs.forEach((item) => {
      const div = document.createElement('div');
      div.className = `log-item ${item.type || ''}`;
      div.innerHTML = `<span class="log-time">[${escapeHtml(item.time)}]</span><span>${escapeHtml(item.text)}</span>`;
      logEl.appendChild(div);
    });
  }

  function renderMathGrid(container, boardData, opts) {
    container.innerHTML = '';
    const fragment = document.createDocumentFragment();
    const corner = document.createElement('div');
    corner.className = 'grid-axis grid-corner';
    fragment.appendChild(corner);

    COLS.forEach((col) => {
      const h = document.createElement('div');
      h.className = 'grid-axis';
      h.textContent = col;
      fragment.appendChild(h);
    });

    ROWS.forEach((row) => {
      const rh = document.createElement('div');
      rh.className = 'grid-axis';
      rh.textContent = row;
      fragment.appendChild(rh);

      COLS.forEach((col) => {
        const coord = `${col}${row}`;
        const cellData = boardData[coord];
        const cell = document.createElement('div');
        cell.className = 'grid-cell';
        cell.dataset.coord = coord;

        const topRow = document.createElement('div');
        topRow.className = 'cell-top-row';
        const coordTag = document.createElement('span');
        coordTag.className = 'cell-coord';
        coordTag.textContent = coord;
        topRow.appendChild(coordTag);

        if (opts.mode === 'deploy') {
          const troopId = opts.placements[coord];
          if (troopId) {
            const troop = opts.troops.find((t) => t.id === troopId);
            if (troop) {
              cell.classList.add(`has-troop-${opts.army}`);
              const badge = document.createElement('span');
              badge.className = `cell-troop-badge ${troop.isDice ? 'dice' : opts.army}`;
              badge.textContent = troop.label;
              topRow.appendChild(badge);
            }
          }
          if (opts.canEdit) {
            cell.classList.add('clickable');
            cell.addEventListener('click', () => handleDeployCellClick(coord));
          }
        } else if (opts.mode === 'defense') {
          const strike = cellData.strike;
          if (cellData.troop) {
            cell.classList.add(`has-troop-${opts.army}`);
            const badge = document.createElement('span');
            badge.className = `cell-troop-badge ${cellData.troop.isDice ? 'dice' : opts.army}`;
            if (cellData.troop.destroyed) badge.classList.add('destroyed');
            badge.textContent = cellData.troop.destroyed
              ? `💥 ${cellData.troop.label}`
              : cellData.troop.label;
            topRow.appendChild(badge);
          }
          if (strike?.status === 'hit') {
            cell.classList.add('state-hit');
          } else if (strike?.status === 'miss') {
            cell.classList.add('state-miss');
            const pill = document.createElement('span');
            pill.className = 'cell-status-pill pill-miss';
            pill.textContent = '敵落空';
            topRow.appendChild(pill);
            const cross = document.createElement('div');
            cross.className = 'miss-cross';
            cross.textContent = '✕';
            cell.appendChild(cross);
          }
        } else if (opts.mode === 'attack') {
          const strike = cellData.strike;
          if (strike?.status === 'hit') {
            cell.classList.add('state-hit');
            const pill = document.createElement('span');
            pill.className = 'cell-status-pill pill-hit';
            pill.textContent = `💥 擊中 ${strike.troopValue}萬`;
            topRow.appendChild(pill);
          } else if (strike?.status === 'miss') {
            cell.classList.add('state-miss');
            const pill = document.createElement('span');
            pill.className = 'cell-status-pill pill-miss';
            pill.textContent = '✕ 無部隊';
            topRow.appendChild(pill);
            const cross = document.createElement('div');
            cross.className = 'miss-cross';
            cross.textContent = '✕';
            cell.appendChild(cross);
          } else {
            if (cellData.dudCount > 0 && !opts.isFinished) {
              cell.classList.add('state-dud');
              const pill = document.createElement('span');
              pill.className = 'cell-status-pill pill-dud';
              pill.textContent = `💧 啞彈×${cellData.dudCount}`;
              topRow.appendChild(pill);
            }
            if (opts.isFinished && cellData.revealedTroop) {
              const pill = document.createElement('span');
              pill.className = 'cell-status-pill pill-revealed';
              pill.textContent = `存活 ${cellData.revealedTroop.label}萬`;
              topRow.appendChild(pill);
            }
            if (!opts.isFinished) {
              cell.classList.add('clickable');
              if (opts.isMyTurn) cell.classList.add('attackable-turn');
              cell.addEventListener('click', () => handleAttackCellClick(coord));
            }
          }
        }

        cell.appendChild(topRow);
        const mathDiv = document.createElement('div');
        mathDiv.className = 'cell-math';
        mathDiv.innerHTML = window.MathEngine.renderMathHtml(cellData.prompt);
        cell.appendChild(mathDiv);

        if (cellData.answerDisplay) {
          const ansDiv = document.createElement('div');
          ansDiv.className = 'cell-answer';
          ansDiv.innerHTML = '答：' + window.MathEngine.renderMathHtml(cellData.answerDisplay);
          cell.appendChild(ansDiv);
        }
        if (!cell.classList.contains('clickable') && opts.mode !== 'deploy') {
          cell.classList.add('inspectable');
          cell.addEventListener('click',()=>inspectCell(coord,cellData));
        }
        if (cell.matches('.clickable,.inspectable')) {
          cell.tabIndex=0;
          cell.setAttribute('role','button');
          cell.addEventListener('keydown', e=>{
            if (e.key==='Enter'||e.key===' ') {
              e.preventDefault(); cell.click();
              if(opts.mode==='deploy') container.querySelector('[data-coord="'+coord+'"]')?.focus({preventScroll:true});
            }
          });
        }
        fragment.appendChild(cell);
      });
    });
    container.appendChild(fragment);
  }

  function inspectCell(coord,cell) {
    $('inspect-label').textContent=coord+'　題目預覽';
    $('inspect-question').innerHTML=window.MathEngine.renderMathHtml(cell.prompt);
    $('inspect-answer').innerHTML=cell.answerDisplay?'解答　'+window.MathEngine.renderMathHtml(cell.answerDisplay):'等輪到你時，再選擇這一格作答。';
    $('inspect').showModal();
  }
  $('close-inspect').onclick=()=>$('inspect').close();
  $('inspect').onclick=e=>{if(e.target===$('inspect')) $('inspect').close();};
  function handleAttackCellClick(coord) {
    if(isBombingAnimating || netBusy) return;
    if (!gameState || gameState.phase !== 'battle') return;
    if (gameState.activeSeat !== gameState.viewerSeat) {
      inspectCell(coord,gameState.enemyBoard[coord]);
      return;
    }
    const cellData = gameState.enemyBoard[coord];
    if (!cellData || cellData.strike) return;

    $('strike-banner').hidden=true;
    $('math-keypad-vars').hidden=gameState.enemyBoard[coord].mode==='equation';
    activeTargetCoord=coord;
    $('strike-coord-label').textContent = coord;
    $('strike-mode-label').textContent =
      cellData.mode === 'equation'
        ? '請解出下列一元一次方程式：'
        : '請化簡下列一元一次式（或求代數式的值）：';
    $('strike-problem-math').innerHTML = window.MathEngine.renderMathHtml(cellData.prompt);

    const prefix = $('strike-input-prefix');
    const input = $('strike-answer-input');
    if (cellData.mode === 'equation') {
      prefix.hidden = false;
      prefix.textContent = `${cellData.variable || 'x'} =`;
      input.placeholder = '例如：-24 或 10/3';
      $('strike-format-hint').innerHTML =
        '提示：直接輸入數值即可；分數請用斜線 <code>/</code> 表示（例如 <code>-10/3</code>、<code>1/20</code>）。';
    } else {
      prefix.hidden = true;
      input.placeholder = '例如：-24x-36 或 5/4x 或 (33x+46)/6';
      $('strike-format-hint').innerHTML =
        '提示：請輸入化簡後的結果（例如 <code>17x+19</code>、<code>-7/24y</code>、<code>(33x+46)/6</code>），全形符號會自動轉換。';
    }

    $('strike-dud-warning').hidden = !(cellData.dudCount > 0);
    $('strike-error-msg').hidden = true;
    input.value = '';
    updateStrikePreview();

    $('modal-strike').hidden = false;
    input.inputMode=window.matchMedia('(pointer: coarse)').matches?'none':'text';
    $('modal-strike').querySelector('.modal-dialog').scrollTop=0;
    if(input.inputMode!=='none') input.focus({preventScroll:true});
  }

  function updateStrikePreview() {
    if (!activeTargetCoord || !gameState) return;
    const cellData = gameState.enemyBoard[activeTargetCoord];
    const raw = $('strike-answer-input').value;
    $('strike-preview-html').innerHTML = window.MathEngine.previewInputHtml(raw, cellData.mode);
  }

  function closeStrikeModal() {
    $('modal-strike').hidden = true;
    activeTargetCoord = null;
  }

  function updateResultModalContent() {
    if (!gameState) return;
    const myArmy = gameState.viewerArmy;
    const winner = gameState.winner;

    let trophy = '🤝';
    let title = '雙方平手！';
    if (winner === myArmy) {
      trophy = '🏆';
      title = `勝利！${myArmy === 'red' ? '紅軍' : '綠軍'}大獲全勝！`;
    } else if (winner !== 'draw') {
      trophy = '🎖️';
      title = `惜敗！${winner === 'red' ? '紅軍' : '綠軍'}獲得勝利`;
    }

    const reasonMap = {
      annihilation: winner === myArmy ? '敵方 13 支部隊已全數被殲滅！' : '我方 13 支部隊已全數被殲滅。',
      timeout: '時間結束，依雙方剩餘兵力判定勝負！',
      surrender: winner === myArmy ? '對手已投降。' : '我方已同意投降。',
      left: '對手已離開房間。',
    };

    $('result-trophy').textContent = trophy;
    $('result-title').textContent = title;
    $('result-subtitle').textContent = reasonMap[gameState.winReason] || '';

    const grid = $('result-stats-grid');
    grid.innerHTML = '';
    ['red', 'green'].forEach((army) => {
      const p = gameState.players[army];
      const st = p.stats;
      const acc = st.shots > 0 ? Math.round((st.correctAnswers / st.shots) * 100) : 0;
      const hitRate = st.correctAnswers > 0 ? Math.round((st.hits / st.correctAnswers) * 100) : 0;
      const box = document.createElement('div');
      box.className = `stat-box ${army}`;
      box.innerHTML = `
        <h3>${army === 'red' ? '🔴 紅軍' : '🟢 綠軍'}：${escapeHtml(p.name || '')}</h3>
        <div class="stat-row"><span>剩餘兵力</span><strong>${escapeHtml(p.strength.remaining)} 萬（${escapeHtml(p.strength.remainingCount)} 支）</strong></div>
        <div class="stat-row"><span>空襲次數</span><strong>${escapeHtml(st.shots)} 次</strong></div>
        <div class="stat-row"><span>數學答對率</span><strong>${acc}%（${escapeHtml(st.correctAnswers)}/${escapeHtml(st.shots)}）</strong></div>
        <div class="stat-row"><span>啞彈次數</span><strong>${escapeHtml(st.duds)} 次</strong></div>
        <div class="stat-row"><span>擊中敵軍部隊</span><strong>${escapeHtml(st.hits)} 支（命中率 ${hitRate}%）</strong></div>
        <div class="stat-row"><span>累積摧毀兵力</span><strong>${escapeHtml(st.damageDealt)} 萬</strong></div>
      `;
      grid.appendChild(box);
    });

    const errors=Object.entries(gameState.enemyBoard).filter(([,q])=>q.dudCount>0);
    $('mistakes').hidden=!errors.length;
    $('mistake-title').textContent='我方錯題回顧 · '+errors.length+' 題';
    const list=$('mistake-list');
    list.replaceChildren();
    for(const [coord,q] of errors) {
      const div=document.createElement('div');
      const label=document.createElement('strong');
      label.textContent=coord+' · 答錯 '+q.dudCount+' 次'+(q.strike?'，已訂正':'');
      const formula=document.createElement('p');
      formula.innerHTML=window.MathEngine.renderMathHtml(q.prompt);
      const answer=document.createElement('span');
      answer.innerHTML='正解　'+window.MathEngine.renderMathHtml(q.answerDisplay);
      div.append(label,formula,answer);list.appendChild(div);
    }
    const rematchStatus = $('result-rematch-status');
    renderSeats('result-seats');
    const meReady=gameState.seats[gameState.viewerSeat].ready;
    const ready=gameState.seats.filter(p=>p.ai||p.ready).length;
    rematchStatus.hidden=false;
    rematchStatus.textContent='再戰就緒 '+ready+' / '+gameState.seats.length+(meReady?'　等待其他玩家確認':'');
    $('btn-rematch').disabled=meReady;
    $('btn-strip-rematch').disabled=meReady;
  }

  // Event Bindings
  $('create-deck').addEventListener('change', updateDeckDesc);
  $('ai-deck').addEventListener('change', updateAiDeckDesc);

  $('btn-create-room').addEventListener('click', () => {
    if (!$('input-nickname').value.trim()){
      showToast('請先輸入你的暱稱。','error');$('input-nickname').focus();return;
    }
    const btn = $('btn-create-room');
    setLobbyBusy(true);
    btn.textContent = '☁️ 正在建立房間…';
    socket.emit(
      'create_room',
      {
        name: getNickname(), size:teamSize,
        deckId: $('create-deck').value,
        army: $('create-army').value,
        timeLimitSec: Number($('create-timer').value),
        useDice: $('create-dice').checked,
        isVsAI: false,
      },
      (resp) => {
        setLobbyBusy(false);
        btn.textContent = '建立對戰房間';
        if (!resp || !resp.ok) {
          showToast(resp?.error || '建立房間失敗', 'error');
          return;
        }
        localPlacements = {};
        selectedTroopId = null;
        showToast(`房間 ${resp.roomCode} 建立成功！`);
      }
    );
  });

  $('btn-join-room').addEventListener('click', () => {
    if (!$('input-nickname').value.trim()) {
      showToast('請輸入暱稱，斷線重連時請用原本的暱稱。','error');
      $('input-nickname').focus();
      return;
    }
    const roomCode = $('join-code').value.trim();
    if (!/^\d{4}$/.test(roomCode)) {
      showToast('請輸入 4 位數房號。','error');
      $('join-code').focus();
      return;
    }
    const btn = $('btn-join-room');
    setLobbyBusy(true);
    btn.textContent = '📡 連線配對中...';
    socket.emit(
      'join_room',
      { roomCode, name: getNickname(), size:teamSize, team:$('join-team').value },
      (resp) => {
        setLobbyBusy(false);
        btn.textContent = '加入或重連';
        if (!resp || !resp.ok) {
          showToast(resp?.error || '加入房間失敗', 'error');
          return;
        }
        localPlacements = {};
        selectedTroopId = null;
        showToast(resp.rejoined ? `已回到房間 ${resp.roomCode}，進度已同步！` : `成功加入房間 ${resp.roomCode}！`);
      }
    );
  });

  $('join-code').addEventListener('input', e=>{
    e.target.value=e.target.value.normalize('NFKC').replace(/\D/g,'').slice(0,4);
  });
  $('join-code').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') $('btn-join-room').click();
  });

  $('btn-start-ai').addEventListener('click', () => {
    const deckId = $('ai-deck').value;
    const deck = decks.find((d) => d.id === deckId);
    socket.emit(
      'create_room',
      {
        name: getNickname(), size:teamSize,
        deckId,
        army: $('ai-army').value,
        timeLimitSec: Number($('ai-timer').value),
        useDice: deck ? deck.defaultUseDice : true,
        isVsAI: true,
        aiDifficulty: $('ai-difficulty').value,
      },
      (resp) => {
        if (!resp || !resp.ok) {
          showToast(resp?.error || '開局失敗', 'error');
          return;
        }
        localPlacements = {};
        selectedTroopId = null;
      }
    );
  });

  $('btn-copy-invite').addEventListener('click', () => {
    if (!gameState) return;
    if(location.protocol==='file:') return copyToClipboard(gameState.roomCode,'已複製房號，請對方在自己的遊戲頁輸入。');
    copyToClipboard(getInviteUrl(gameState.roomCode), '已複製對戰邀請連結！快傳給同學吧！');
  });
  $('btn-copy-code').addEventListener('click', () => {
    if (!gameState) return;
    copyToClipboard(gameState.roomCode, `已複製房號 ${gameState.roomCode}`);
  });
  $('btn-copy-top').addEventListener('click', () => {
    if (!gameState) return;
    if(location.protocol==='file:') return copyToClipboard(gameState.roomCode,'已複製房號，請對方在自己的遊戲頁輸入。');
    copyToClipboard(getInviteUrl(gameState.roomCode), '已複製對戰邀請連結！');
  });

  $('btn-roll-dice').addEventListener('click', () => {
    if (rolling !== null || gameState?.phase!=='deployment') return;
    $('btn-roll-dice').disabled=true;
    const cube = $('dice-cube');
    cube.classList.add('rolling');
    window.SoundFX.dice();
    let ticks = 0;
    rolling = setInterval(() => {
      cube.textContent = Math.floor(Math.random() * 6) + 1;
      ticks++;
      if (ticks >= 8) {
        clearInterval(rolling); rolling=null;
        socket.emit('roll_dice', {}, (resp) => {
          cube.classList.remove('rolling');
          if (!resp || !resp.ok) {
            $('btn-roll-dice').disabled=false;
            showToast(resp?.error || '擲骰失敗', 'error');
          } else {
            showToast(`🎲 你擲出了 ${resp.value} 萬兵力的 Ⓓ 部隊！`);
          }
        });
      }
    }, 65);
  });

  $('btn-random-deploy').addEventListener('click', () => {
    if (!gameState) return;
    const myPlayer = gameState.players[gameState.viewerArmy];
    if (myPlayer.deploymentLocked) return;
    const shuffled=[...ALL_COORDS];
    for(let i=shuffled.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
    }
    localPlacements = {};
    myPlayer.troops.forEach((t, idx) => {
      localPlacements[shuffled[idx]] = t.id;
    });
    selectedTroopId = null;
    window.SoundFX.place();
    syncDeployment();
  });

  $('btn-clear-deploy').addEventListener('click', () => {
    localPlacements = {};
    selectedTroopId = null;
    window.SoundFX.remove();
    syncDeployment();
  });

  $('btn-lock-deploy').addEventListener('click', () => {
    $('btn-lock-deploy').disabled=true;
    socket.emit('lock_deployment', { placements: localPlacements, revision:gameState.revision }, (resp) => {
      if (!resp || !resp.ok) {
        if(gameState?.phase==='deployment') renderDeployment();
        showToast(resp?.error || '部署鎖定失敗', 'error');
        return;
      }
      if(gameState?.phase==='deployment') showToast('已鎖定部署，等待對手。');
    });
  });

  $('mobile-board-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    cancelAutoSwitchTab();
    setMobileBoardTab(btn.dataset.tab);
  });

  $('strike-answer-input').addEventListener('input', () => {
    $('strike-error-msg').hidden = true;
    updateStrikePreview();
  });

  $('math-keypad').addEventListener('mousedown', (e) => {
    if (e.target.closest('.key-btn')) {
      e.preventDefault();
    }
  });

  $('math-keypad').addEventListener('click', (e) => {
    const btn = e.target.closest('.key-btn');
    if (!btn) return;
    const input = $('strike-answer-input');
    const isFocused = document.activeElement === input;
    const action = btn.dataset.action;

    if (action === 'clear') {
      input.value = '';
    } else if (action === 'backspace') {
      if (isFocused) {
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? input.value.length;
        if (start !== end) {
          input.value = input.value.slice(0, start) + input.value.slice(end);
          input.setSelectionRange(start, start);
        } else if (start > 0) {
          input.value = input.value.slice(0, start - 1) + input.value.slice(start);
          input.setSelectionRange(start - 1, start - 1);
        }
      } else {
        input.value = input.value.slice(0, -1);
      }
    } else if (btn.dataset.insert !== undefined) {
      const ins = btn.dataset.insert;
      const replaced = isFocused ? input.selectionEnd-input.selectionStart : 0;
      if(input.value.length-replaced+ins.length>input.maxLength) return;
      if (isFocused) {
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? input.value.length;
        input.value = input.value.slice(0, start) + ins + input.value.slice(end);
        const pos = start + ins.length;
        input.setSelectionRange(pos, pos);
      } else {
        input.value += ins;
      }
    }

    if (!window.matchMedia('(pointer: coarse)').matches && document.activeElement !== input) {
      input.focus();
      const endPos = input.value.length;
      input.setSelectionRange(endPos, endPos);
    }
    $('strike-error-msg').hidden = true;
    window.SoundFX.keyTap();
    updateStrikePreview();
  });

  $('strike-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activeTargetCoord || isBombingAnimating || $('btn-submit-strike').disabled || netBusy) return;
    const answer = $('strike-answer-input').value.trim();
    if (!answer) {
      $('strike-error-msg').textContent = '請先輸入你的計算結果再發射！';
      $('strike-error-msg').hidden = false;
      return;
    }

    $('btn-submit-strike').disabled = true;
    socket.emit('launch_airstrike', { coord: activeTargetCoord, answer }, (resp) => {
      $('btn-submit-strike').disabled = false;
      if (!resp || !resp.ok) {
        if (resp?.formatError) {
          $('strike-error-msg').textContent = `⚠️ ${resp.error}`;
          $('strike-error-msg').hidden = false;
        } else {
          showToast(resp?.error || '空襲失敗', 'error');
          closeStrikeModal();
        }
        return;
      }
      closeStrikeModal();
    });
  });

  $('btn-close-strike').addEventListener('click', closeStrikeModal);
  $('btn-cancel-strike').addEventListener('click', closeStrikeModal);

  $('emote-buttons').addEventListener('click', (e) => {
    const btn = e.target.closest('.emote-btn');
    if (!btn) return;
    socket.emit('send_emote', { text: btn.dataset.emote });
  });

  $('btn-surrender').addEventListener('click', () => {
    const allies=humanAllies();
    if (!gameState.seats[gameState.viewerSeat].vote &&
        !confirm(allies.every(p=>p.vote)?'確定要投降，結束對戰？':'要向隊友提議投降嗎？全隊真人同意才會結束對戰。'))return;
    socket.emit('surrender', {},handleFailure);
  });

  $('btn-inspect-board').addEventListener('click', () => {
    $('modal-result').hidden = true;
  });
  $('btn-open-result-modal').addEventListener('click', () => {
    $('modal-result').hidden = false;
  });
  $('btn-rematch').addEventListener('click', () => {
    localPlacements = {};
    selectedTroopId = null;
    socket.emit('request_rematch', {});
  });
  $('btn-strip-rematch').addEventListener('click', () => {
    localPlacements = {};
    selectedTroopId = null;
    socket.emit('request_rematch', {});
  });

  function leaveToLobby() {
    resetTransient();
    syncing=false;document.title=title;
    netBusy=false; $('net-status').hidden=true;
    setLobbyBusy(false);
    socket.emit('leave_room');
    gameState = null;
    localPlacements = {};
    selectedTroopId = null;
    $('modal-result').hidden = true;
    $('modal-strike').hidden = true;
    if (window.location.search) {
      const cleanUrl = window.location.href.split('?')[0];
      try { window.history.replaceState({}, '', cleanUrl); } catch {}
    }
    renderState();
  }

  $('btn-back-lobby').addEventListener('click', leaveToLobby);
  $('btn-leave').addEventListener('click', () => {
    if (
      gameState &&
      gameState.phase !== 'finished' &&
      !confirm('確定離開嗎？房主離開會關閉房間，其他玩家離開則由電腦接手。')
    ) {
      return;
    }
    leaveToLobby();
  });

  $('btn-rules').addEventListener('click', () => ($('modal-rules').hidden = false));
  $('btn-close-rules').addEventListener('click', () => ($('modal-rules').hidden = true));
  $('btn-ok-rules').addEventListener('click', () => ($('modal-rules').hidden = true));
  $('btn-sound').addEventListener('click', () => {
    const on = window.SoundFX.toggle();
    if(on) window.SoundFX.place();
    savePref('sound',on?'on':'off');
    $('btn-sound').setAttribute('aria-pressed',String(on));
    $('btn-sound').textContent = on ? '🔊 音效開' : '🔇 音效關';
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!$('modal-strike').hidden) closeStrikeModal();
      if (!$('modal-rules').hidden) $('modal-rules').hidden = true;
    }
  });

  // Tactical Bombing Flight & Impact VFX Engine
  function scheduleBombTimer(fn, ms) {
    const id = setTimeout(() => {
      bombingTimers = bombingTimers.filter((t) => t !== id);
      fn();
    }, ms);
    bombingTimers.push(id);
    return id;
  }

  function applyIncomingGameState(state) {
    const prevPhase = gameState?.phase;
    gameState = state;
    if(state.phase!=='battle'||state.activeSeat!==state.viewerSeat) closeStrikeModal();
    if(state.phase==='finished') $('inspect').close();
    if (prevPhase !== 'deployment' && state.phase === 'deployment') {
      resetTransient();
      localPlacements = { ...state.myPlacements };
      selectedTroopId = null;
    }
    if (state.phase==='deployment') localPlacements={...state.myPlacements};
    if (state.phase==='battle' && state.viewerSeat===state.activeSeat) $('inspect').close();
    renderState();
  }

  function playGameOverAudio(data) {
    if (!gameState || !data) return;
    if (data.winner === gameState.viewerArmy) window.SoundFX.victory();
    else if (data.winner !== 'draw') window.SoundFX.defeat();
  }

  function clearBombingAnimation(flushPending) {
    if (bombingRafId) {
      cancelAnimationFrame(bombingRafId);
      bombingRafId = null;
    }
    bombingTimers.forEach((id) => clearTimeout(id));
    bombingTimers = [];
    cancelAutoSwitchTab();
    bombingImpactHoldUntil=0;
    isBombingAnimating = false;
    deferResultModal = false;

    const layer = $('bombing-vfx-layer');
    if (layer) layer.innerHTML = '';

    if (flushPending) {
      const st = pendingGameState;
      const go = pendingGameOver;
      pendingGameState = null;
      pendingGameOver = null;
      if (st) applyIncomingGameState(st);
      if (go) playGameOverAudio(go);
    } else {
      pendingGameState = null;
      pendingGameOver = null;
    }
  }

  function ensureBoardVisibleForStrike(isMeAttacker) {
    cancelAutoSwitchTab();
    if (window.innerWidth > 1120) return;
    setMobileBoardTab(isMeAttacker ? 'attack' : 'defense');
  }

  function buildBombSvgHtml(attackerArmy, withFlame) {
    const accent = attackerArmy === 'red' ? '#dc2626' : '#16a34a';
    const flame = withFlame
      ? `<g class="vfx-bomb-flame">
           <polygon points="8,24 -6,18 -1,24 -6,30" fill="#f97316" />
           <polygon points="8,24 -1,20 2,24 -1,28" fill="#fef08a" />
         </g>`
      : '';
    return `
      <svg viewBox="-10 0 64 48" width="52" height="42" xmlns="http://www.w3.org/2000/svg">
        ${flame}
        <polygon points="10,24 2,13 14,16" fill="${accent}" stroke="#0f172a" stroke-width="1.6"/>
        <polygon points="10,24 2,35 14,32" fill="${accent}" stroke="#0f172a" stroke-width="1.6"/>
        <path d="M12,17 L32,15 C42,15 48,19 50,24 C48,29 42,33 32,33 L12,31 Z" fill="#334155" stroke="#0f172a" stroke-width="2"/>
        <path d="M29,15.5 L35,15.5 L35,32.5 L29,32.5 Z" fill="${accent}"/>
        <ellipse cx="26" cy="20" rx="8" ry="2.2" fill="rgba(255,255,255,0.32)"/>
        <circle cx="42" cy="24" r="2.6" fill="#fde047"/>
      </svg>`;
  }

  function triggerBoardShake(panelId, intensity) {
    const panel = $(panelId);
    if (!panel) return;
    panel.classList.remove('board-shake-heavy', 'board-shake-light');
    void panel.offsetWidth;
    panel.classList.add(intensity === 'heavy' ? 'board-shake-heavy' : 'board-shake-light');
    scheduleBombTimer(() => {
      panel.classList.remove('board-shake-heavy', 'board-shake-light');
    }, 520);
  }

  function spawnParticles(layer, x, y, palette, count, minDist, maxDist, minSize, maxSize) {
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.className = 'vfx-particle';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const dist = minDist + Math.random() * (maxDist - minDist);
      const size = minSize + Math.random() * (maxSize - minSize);
      const dur = (0.45 + Math.random() * 0.35).toFixed(2) + 's';
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.width = `${size}px`;
      p.style.height = `${size}px`;
      p.style.background = palette[i % palette.length];
      p.style.setProperty('--dx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
      p.style.setProperty('--dy', `${(Math.sin(angle) * dist).toFixed(1)}px`);
      p.style.setProperty('--p-dur', dur);
      layer.appendChild(p);
    }
  }

  function showOutcomeBanner(outcome, isMeAttacker) {
    const attackerName = outcome.attackerName || (outcome.attackerArmy === 'red' ? '紅軍' : '綠軍');
    if (outcome.type === 'hit') {
      showStrikeBanner(
        'hit',
        '💥',
        isMeAttacker
          ? `空襲 ${outcome.coord} 命中！殲滅 ${outcome.troopValue} 萬敵軍！`
          : `警報！敵軍空襲 ${outcome.coord}，我方損失 ${outcome.troopValue} 萬部隊！`,
        `正確答案：${window.MathEngine.renderMathHtml(outcome.answerDisplay)}`
      );
    } else if (outcome.type === 'miss') {
      showStrikeBanner(
        'miss',
        '💨',
        isMeAttacker
          ? `空襲 ${outcome.coord} 答對了，但該處無敵軍！`
          : `好險！${attackerName}空襲 ${outcome.coord} 落空（該處無部隊）`,
        `正確答案：${window.MathEngine.renderMathHtml(outcome.answerDisplay)}`
      );
    } else if (outcome.type === 'dud') {
      showStrikeBanner(
        'dud',
        '💧',
        isMeAttacker
          ? `空襲 ${outcome.coord} 答案錯誤 — 發射了啞彈！`
          : `好險！${attackerName}空襲 ${outcome.coord} 答錯，成為不會爆炸的啞彈！`,
        '啞彈不會揭露該格是否有部隊，之後仍可再次攻打。'
      );
    }
  }

  function playBombingSequence(outcome) {
    if (!gameState) return;
    if (isBombingAnimating) clearBombingAnimation(true);

    const layer = $('bombing-vfx-layer');
    const isMeAttacker = outcome.attackerArmy === gameState.viewerArmy;
    const gridId = isMeAttacker ? 'battle-attack-grid' : 'battle-defense-grid';
    const panelId = isMeAttacker ? 'panel-attack-board' : 'panel-defense-board';

    ensureBoardVisibleForStrike(isMeAttacker);

    const findTargetCell = () =>
      document.querySelector(`#${gridId} .grid-cell[data-coord="${CSS.escape(outcome.coord)}"]`);

    const initialCell = findTargetCell();
    if (!layer || !initialCell || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (outcome.type === 'hit') window.SoundFX.hit();
      else if (outcome.type === 'miss') window.SoundFX.miss();
      else window.SoundFX.dud();
      showOutcomeBanner(outcome, isMeAttacker);
      return;
    }

    const rect = initialCell.getBoundingClientRect();
    const tx = rect.width > 0 ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const ty = rect.height > 0 ? rect.top + rect.height / 2 : window.innerHeight / 2;

    const fromLeft = outcome.attackerArmy === 'red';
    const sx = fromLeft
      ? Math.max(24, tx - Math.min(300, window.innerWidth * 0.28))
      : Math.min(window.innerWidth - 24, tx + Math.min(300, window.innerWidth * 0.28));
    const sy = Math.max(-24, ty - Math.min(300, window.innerHeight * 0.34));
    const cx = (sx + tx) / 2;
    const cy = Math.min(sy, ty) - 95;

    isBombingAnimating = true;
    layer.innerHTML = '';

    const svgNS = 'http://www.w3.org/2000/svg';
    const trajSvg = document.createElementNS(svgNS, 'svg');
    trajSvg.setAttribute('class', 'vfx-trajectory-svg');
    const pathEl = document.createElementNS(svgNS, 'path');
    pathEl.setAttribute('d', `M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}`);
    pathEl.setAttribute('class', `vfx-trajectory-path army-${outcome.attackerArmy}`);
    trajSvg.appendChild(pathEl);
    layer.appendChild(trajSvg);

    const reticle = document.createElement('div');
    reticle.className = `vfx-reticle army-${outcome.attackerArmy}`;
    reticle.style.left = `${tx}px`;
    reticle.style.top = `${ty}px`;
    reticle.innerHTML = `<div class="vfx-reticle-ring"></div><div class="vfx-reticle-label">🎯 鎖定 ${escapeHtml(outcome.coord)}</div>`;
    layer.appendChild(reticle);

    const shadow = document.createElement('div');
    shadow.className = 'vfx-ground-shadow';
    shadow.style.left = `${tx}px`;
    shadow.style.top = `${ty + 12}px`;
    layer.appendChild(shadow);

    const bombEl = document.createElement('div');
    bombEl.className = 'vfx-bomb';
    bombEl.innerHTML = buildBombSvgHtml(outcome.attackerArmy, true);
    layer.appendChild(bombEl);

    window.SoundFX.bombWhistle();

    const FLIGHT_MS = 640;
    const startTime = performance.now();
    let lastTrailAt = 0;

    function step(now) {
      const rawT = Math.min(1, (now - startTime) / FLIGHT_MS);
      const p = 0.25 * rawT + 0.75 * rawT * rawT;
      const inv = 1 - p;

      const bx = inv * inv * sx + 2 * inv * p * cx + p * p * tx;
      const by = inv * inv * sy + 2 * inv * p * cy + p * p * ty;
      const vx = 2 * inv * (cx - sx) + 2 * p * (tx - cx);
      const vy = 2 * inv * (cy - sy) + 2 * p * (ty - cy);
      const angle = (Math.atan2(vy, vx) * 180) / Math.PI;
      const scale = 0.92 + 0.34 * Math.sin(Math.PI * p) - 0.12 * p;

      bombEl.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg) scale(${scale.toFixed(2)})`;

      if (now - lastTrailAt > 42 && rawT < 0.96) {
        lastTrailAt = now;
        const puff = document.createElement('div');
        puff.className = 'vfx-contrail';
        puff.style.left = `${bx}px`;
        puff.style.top = `${by}px`;
        layer.appendChild(puff);
        scheduleBombTimer(() => puff.remove(), 460);
      }

      if (rawT < 1) {
        bombingRafId = requestAnimationFrame(step);
      } else {
        bombingRafId = null;
        onBombImpact();
      }
    }

    function onBombImpact() {
      bombEl.remove();
      reticle.remove();
      shadow.remove();
      trajSvg.remove();

      const bufferedState = pendingGameState;
      const bufferedGameOver = pendingGameOver;
      pendingGameState = null;
      pendingGameOver = null;

      if (!isMeAttacker && !bufferedGameOver) bombingImpactHoldUntil = Date.now()+1250;
      if (bufferedGameOver) deferResultModal = true;
      if (bufferedState) applyIncomingGameState(bufferedState);

      const updatedCell = findTargetCell();
      let ix = tx;
      let iy = ty;
      if (updatedCell) {
        const ur = updatedCell.getBoundingClientRect();
        if (ur.width > 0) {
          ix = ur.left + ur.width / 2;
          iy = ur.top + ur.height / 2;
        }
        updatedCell.classList.add(`cell-impact-${outcome.type}`);
        scheduleBombTimer(() => {
          updatedCell.classList.remove(`cell-impact-${outcome.type}`);
        }, 750);
      }

      if (outcome.type === 'hit') {
        window.SoundFX.hit();
        triggerBoardShake(panelId, 'heavy');

        const flash = document.createElement('div');
        flash.className = 'vfx-explosion-flash';
        flash.style.left = `${ix}px`;
        flash.style.top = `${iy}px`;
        layer.appendChild(flash);

        const ring1 = document.createElement('div');
        ring1.className = 'vfx-shockwave';
        ring1.style.left = `${ix}px`;
        ring1.style.top = `${iy}px`;
        layer.appendChild(ring1);

        scheduleBombTimer(() => {
          const ring2 = document.createElement('div');
          ring2.className = 'vfx-shockwave';
          ring2.style.left = `${ix}px`;
          ring2.style.top = `${iy}px`;
          layer.appendChild(ring2);
        }, 110);

        spawnParticles(
          layer,
          ix,
          iy,
          ['#fef08a', '#f97316', '#ef4444', '#fb923c', '#334155'],
          16,
          44,
          105,
          7,
          15
        );

        const callout = document.createElement('div');
        callout.className = 'vfx-callout type-hit';
        callout.style.left = `${ix}px`;
        callout.style.top = `${iy}px`;
        callout.textContent = `💥 命中 −${outcome.troopValue}萬！`;
        layer.appendChild(callout);
      } else if (outcome.type === 'miss') {
        window.SoundFX.miss();
        triggerBoardShake(panelId, 'light');

        const ring = document.createElement('div');
        ring.className = 'vfx-shockwave type-miss';
        ring.style.left = `${ix}px`;
        ring.style.top = `${iy}px`;
        layer.appendChild(ring);

        spawnParticles(
          layer,
          ix,
          iy,
          ['#94a3b8', '#cbd5e1', '#64748b', '#d6d3d1'],
          11,
          28,
          72,
          7,
          13
        );

        const callout = document.createElement('div');
        callout.className = 'vfx-callout type-miss';
        callout.style.left = `${ix}px`;
        callout.style.top = `${iy}px`;
        callout.textContent = '💨 落空';
        layer.appendChild(callout);
      } else {
        window.SoundFX.dud();
        const dud = document.createElement('div');
        dud.className = 'vfx-dud-bomb';
        dud.style.left = `${ix}px`;
        dud.style.top = `${iy}px`;
        dud.innerHTML = buildBombSvgHtml(outcome.attackerArmy, false);
        layer.appendChild(dud);

        spawnParticles(layer, ix, iy - 6, ['#cbd5e1', '#94a3b8', '#e2e8f0'], 6, 18, 42, 6, 11);

        const callout = document.createElement('div');
        callout.className = 'vfx-callout type-dud';
        callout.style.left = `${ix}px`;
        callout.style.top = `${iy}px`;
        callout.textContent = '💧 啞彈！';
        layer.appendChild(callout);
      }

      scheduleBombTimer(() => {
        showOutcomeBanner(outcome, isMeAttacker);
      }, 140);

      if (bufferedGameOver) {
        scheduleBombTimer(() => {
          deferResultModal = false;
          playGameOverAudio(bufferedGameOver);
          if (gameState && gameState.phase === 'finished' && !resultModalShownForMatch) {
            resultModalShownForMatch = true;
            updateResultModalContent();
            $('modal-strike').hidden = true;
            $('modal-result').hidden = false;
          }
        }, 780);
      }

      isBombingAnimating = false;
      scheduleBombTimer(() => {
        if (!isBombingAnimating) layer.innerHTML = '';
      }, 1150);
    }

    bombingRafId = requestAnimationFrame(step);
  }

  // Incoming Events
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && isBombingAnimating) clearBombingAnimation(true);
  });
  socket.on('game_state', (state) => {
    if (state.serverNow) clockOffsetMs=state.serverNow-Date.now();
    if (state.matchId!==gameState?.matchId) resetTransient();
    if (isBombingAnimating && state.phase !== 'deployment' && state.phase !== 'waiting') {
      pendingGameState = state;
      return;
    }
    applyIncomingGameState(state);
  });

  socket.on('strike_result', (outcome) => {
    if (!gameState || !ALL_COORDS.includes(outcome?.coord) || !['hit','miss','dud'].includes(outcome.type)) return;
    playBombingSequence(outcome);
  });

  socket.on('game_over', (data) => {
    if (!gameState) return;
    if (isBombingAnimating) {
      pendingGameOver = data;
      return;
    }
    playGameOverAudio(data);
  });

  socket.on('emote_received', ({ army, name, text }) => {
    window.SoundFX.emote();
    const prefix = army === 'red' ? '🔴' : '🟢';
    showToast(`${prefix} ${name}：${text}`, `emote-${army}`);
  });

  socket.on('p2p_host_closed', () => {
    leaveToLobby();
    showToast('房主已關閉房間，已回到大廳。', 'error');
  });

  socket.on('p2p_status', ({status,message})=>{
    netBusy=status==='reconnecting'||status==='failed';
    $('net-status').hidden=!netBusy;
    $('net-text').textContent=message||'連線中斷，正在重連…';
    $('net-retry').hidden=status!=='failed';
    if(netBusy){closeStrikeModal();$('inspect').close();}
    else if(status==='connected') showToast(message||'已連線');
    setLobbyBusy(false);
  });
  $('net-retry').onclick=retryConnection;
  $('net-leave').onclick=leaveToLobby;
  const toggleLabels=()=>{
    const on=document.body.classList.contains('show-formulas');
    document.querySelectorAll('.formula-toggle').forEach(btn=>{
      btn.textContent=on?'精簡棋盤':'顯示題目';
      btn.setAttribute('aria-pressed',String(on));
    });
  };
  document.body.classList.toggle('show-formulas',readPref('formulas')==='yes');
  document.querySelectorAll('.board-card-header').forEach(header=>{
    const btn=document.createElement('button');
    btn.className='btn btn-ghost btn-sm formula-toggle';
    btn.onclick=()=>{savePref('formulas',document.body.classList.toggle('show-formulas')?'yes':'no');toggleLabels();};
    header.appendChild(btn);
  });
  toggleLabels();
  initLobby();
  retryConnection();
})();
