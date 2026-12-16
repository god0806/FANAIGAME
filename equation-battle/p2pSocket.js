/**
 * 兩軍交戰 — 100% Static GitHub Pages P2P (PeerJS WebRTC) & Local AI Engine
 * Drop-in Socket.IO-compatible transport so the game runs purely on static hosting!
 */
(function (root) {
  'use strict';

  const PEER_PREFIX = 'twoarmies2026-';
  const PEER_OPTIONS = {
    debug: 0,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:global.stun.twilio.com:3478' },
      ],
    },
  };

  function createP2PSocket() {
    const MathEngine = root.MathEngine;
    const QB = root.QuestionBank;
    const ALL_COORDS = [];
    for (const r of QB.ROWS) {
      for (const c of QB.COLS) ALL_COORDS.push(`${c}${r}`);
    }

    const listeners = new Map();
    let role = null; // 'host' | 'guest' | 'local_ai'
    let myArmy = null;
    let room = null;
    let peer = null;
    let guestConn = null; // on host: connection to guest
    let hostConn = null; // on guest: connection to host
    const pendingGuestAcks = new Map(); // reqId -> {callback,expires}
    let nextReqId = 1;
    const snapshotKey = 'twoArmies_v2:' + (root.location?.pathname || '/');
    const closedHostKey = snapshotKey + ':closedHost';
    const HOST_RETURN_MS = 15 * 60 * 1000;
    const RECONNECT_MS = 60000;
    const SKIP_MS = 15000;
    const HEARTBEAT_MS = 3000;
    const SILENT_MS = 15000;
    let session = null;
    let heartbeat = null;
    let lastContact = 0;
    let lastPing = 0;
    let nextDial = 0;
    let dialDeadline = 0;
    let retryUntil = 0;
    let retries = 0;
    let startup = null;
    let guestTurn = null;

    function uniqueId() {
      const bytes = new Uint8Array(16);
      root.crypto.getRandomValues(bytes);
      return Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
    }

    function playerName(value) {
      return typeof value === 'string' ? value.trim().normalize('NFC') : '';
    }

    // The host owns the match. Guests only need the room code and nickname.
    function snapshot() {
      const info = { ...session, role, army: myArmy, saved: Date.now() };
      if (room) info.room = { ...room, timerHandle: null, aiTimerHandle: null };
      return JSON.stringify(info);
    }

    function saveSession() {
      if (!session || !myArmy) return;
      try {
        root.sessionStorage.setItem(snapshotKey, snapshot());
      } catch (_) { /* Some private browsing modes disable sessionStorage. */ }
    }

    function readSession() {
      try {
        const info = JSON.parse(root.sessionStorage.getItem(snapshotKey));
        if (!info || Date.now() - info.saved > 86400000 || !/^\d{4}$/.test(info.code)) return null;
        if (!['guest','host','local_ai'].includes(info.role) ||
            !['red','green'].includes(info.army) || !playerName(info.name)) return null;
        if (info.role !== 'guest' && (!info.room?.armies || info.room.code !== info.code)) return null;
        return info;
      } catch (_) { return null; }
    }

    // Closing the host tab would otherwise remove the only copy of the game.
    // Keep just the last interrupted room in this browser, never an explicit exit.
    root.addEventListener?.('pagehide', () => {
      if (role !== 'host' || !room || !session || startup || room.phase === 'finished') return;
      try { root.localStorage.setItem(closedHostKey, snapshot()); } catch (_) {}
    });
    function closedHost() {
      try {
        const info = JSON.parse(root.localStorage.getItem(closedHostKey));
        if (!info) return null;
        if (info.role === 'host' && info.room?.code === info.code &&
            info.room?.armies?.[info.army]?.name === info.name &&
            Date.now() - info.saved <= HOST_RETURN_MS) return info;
        root.localStorage.removeItem(closedHostKey);
      } catch (_) {}
      return null;
    }
    function clearClosedHost() {
      if (role !== 'host' || !session) return;
      try {
        if (closedHost()?.code === session.code) root.localStorage.removeItem(closedHostKey);
      } catch (_) {}
    }
    closedHost(); // Discard an expired backup when the lobby opens.
    root.addEventListener?.('pageshow', clearClosedHost);

    function triggerLocal(event, data) {
      const fns = listeners.get(event) || [];
      fns.forEach((fn) => {
        try {
          fn(data);
        } catch (err) {
          console.error(err);
        }
      });
    }

    function on(event, fn) {
      if (!listeners.has(event)) listeners.set(event, []);
      listeners.get(event).push(fn);
    }

    function getOtherArmy(a) {
      return a === 'red' ? 'green' : 'red';
    }

    function generateRoomCode() {
      return String(Math.floor(1000 + Math.random() * 9000));
    }

    function createArmyState(useDice) {
      return {
        name: null,
        isAI: false,
        connected: false,
        troops: QB.createTroopTemplate(useDice),
        diceRolled: !useDice,
        diceValue: null,
        placements: {},
        deploymentLocked: false,
        receivedStrikes: {},
        attackDuds: {},
        stats: {
          shots: 0,
          correctAnswers: 0,
          duds: 0,
          hits: 0,
          misses: 0,
          damageDealt: 0,
          biggestHit: 0,
        },
        rematchReady: false,
      };
    }

    function calcArmyStrength(armyState) {
      let total = 0;
      let remaining = 0;
      let remainingCount = 0;
      for (const t of armyState.troops) {
        const val = t.value || 0;
        total += val;
        if (!t.destroyed) {
          remaining += val;
          remainingCount++;
        }
      }
      return { total, remaining, remainingCount, totalCount: armyState.troops.length };
    }

    function buildPublicTroops(armyState) {
      return armyState.troops.map((t) => ({
        id: t.id,
        label: t.isDice ? (t.value ? `D(${t.value})` : 'D') : t.label,
        isDice: t.isDice,
        value: t.value,
        destroyed: Boolean(t.destroyed),
      }));
    }

    function buildClientState(r, viewerArmy) {
      const enemyArmy = getOtherArmy(viewerArmy);
      const myState = r.armies[viewerArmy];
      const enemyState = r.armies[enemyArmy];
      const isFinished = r.phase === 'finished';

      const myBoard = {};
      for (const coord of ALL_COORDS) {
        const q = r.boards[viewerArmy][coord];
        const troopId = myState.placements[coord] || null;
        const troop = troopId ? myState.troops.find((t) => t.id === troopId) : null;
        const strike = myState.receivedStrikes[coord] || null;
        myBoard[coord] = {
          coord,
          prompt: q.prompt,
          answerDisplay: q.answerDisplay,
          mode: q.mode,
          variable: q.variable,
          troop: troop
            ? {
                id: troop.id,
                label: troop.isDice ? `D(${troop.value})` : troop.label,
                isDice: troop.isDice,
                value: troop.value,
                destroyed: Boolean(troop.destroyed),
              }
            : null,
          strike,
        };
      }

      const enemyBoard = {};
      for (const coord of ALL_COORDS) {
        const q = r.boards[enemyArmy][coord];
        const strike = enemyState.receivedStrikes[coord] || null;
        const dudCount = myState.attackDuds[coord] || 0;
        let revealedTroop = null;
        if (isFinished && enemyState.placements[coord]) {
          const t = enemyState.troops.find((x) => x.id === enemyState.placements[coord]);
          if (t) {
            revealedTroop = {
              id: t.id,
              label: t.isDice ? `D(${t.value})` : t.label,
              isDice: t.isDice,
              value: t.value,
              destroyed: Boolean(t.destroyed),
            };
          }
        }
        enemyBoard[coord] = {
          coord,
          prompt: q.prompt,
          mode: q.mode,
          variable: q.variable,
          answerDisplay: strike || isFinished ? q.answerDisplay : null,
          strike,
          dudCount,
          revealedTroop,
        };
      }

      return {
        roomCode: r.code,
        matchId: r.matchId,
        phase: r.phase,
        deckMeta: r.deckMeta,
        timeLimitSec: r.timeLimitSec,
        useDice: r.useDice,
        isVsAI: r.isVsAI,
        aiDifficulty: r.aiDifficulty,
        viewerArmy,
        enemyArmy,
        turn: r.turn,
        turnNumber: r.turnNumber,
        endsAt: r.endsAt,
        serverNow: Date.now(),
        winner: r.winner,
        winReason: r.winReason,
        players: {
          red: {
            name: r.armies.red.name,
            isAI: r.armies.red.isAI,
            connected: r.armies.red.connected,
            diceRolled: r.armies.red.diceRolled,
            diceValue: r.armies.red.diceValue,
            deploymentLocked: r.armies.red.deploymentLocked,
            troops: buildPublicTroops(r.armies.red),
            strength: calcArmyStrength(r.armies.red),
            stats: r.armies.red.stats,
            rematchReady: r.armies.red.rematchReady,
          },
          green: {
            name: r.armies.green.name,
            isAI: r.armies.green.isAI,
            connected: r.armies.green.connected,
            diceRolled: r.armies.green.diceRolled,
            diceValue: r.armies.green.diceValue,
            deploymentLocked: r.armies.green.deploymentLocked,
            troops: buildPublicTroops(r.armies.green),
            strength: calcArmyStrength(r.armies.green),
            stats: r.armies.green.stats,
            rematchReady: r.armies.green.rematchReady,
          },
        },
        myPlacements: { ...myState.placements },
        myBoard,
        enemyBoard,
        logs: r.logs.slice(-40),
      };
    }

    function broadcastState() {
      if (!room) return;
      saveSession();
      // To local host/solo player
      triggerLocal('game_state', buildClientState(room, myArmy));
      // To remote guest over WebRTC
      if (guestConn && guestConn.open) {
        const guestArmy = getOtherArmy(myArmy);
        sendPacket(guestConn, {
          kind: 'event',
          event: 'game_state',
          data: buildClientState(room, guestArmy),
        });
      }
    }

    function broadcastEvent(event, data) {
      triggerLocal(event, data);
      if (guestConn && guestConn.open) {
        sendPacket(guestConn, { kind: 'event', event, data });
      }
    }

    function addLog(text, type = 'info') {
      if (!room) return;
      room.logs.push({
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        turn: room.turnNumber,
        time: new Date().toLocaleTimeString('zh-TW', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        type,
        text,
      });
      if (room.logs.length > 100) room.logs.shift();
    }

    function clearTimers() {
      if (!room) return;
      if (room.timerHandle) {
        clearInterval(room.timerHandle);
        room.timerHandle = null;
      }
      if (room.aiTimerHandle) {
        clearTimeout(room.aiTimerHandle);
        room.aiTimerHandle = null;
      }
    }

    function setupAIDeployment(aiArmy) {
      const state = room.armies[aiArmy];
      if (room.useDice && !state.diceRolled) {
        const val = Math.floor(Math.random() * 6) + 1;
        state.diceValue = val;
        state.diceRolled = true;
        const dTroop = state.troops.find((t) => t.isDice);
        if (dTroop) dTroop.value = val;
      }
      const shuffled = [...ALL_COORDS];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      state.placements = {};
      state.troops.forEach((t, idx) => {
        state.placements[shuffled[idx]] = t.id;
      });
      state.deploymentLocked = true;
    }

    function startBattlePhase() {
      room.phase = 'battle';
      room.turn = 'red';
      room.turnNumber = 1;
      room.battleStartedAt = Date.now();
      if (room.timeLimitSec > 0) room.endsAt = room.battleStartedAt + room.timeLimitSec * 1000;
      if (role === 'host' && !room.armies[getOtherArmy(myArmy)].connected) room.skipAt = Date.now() + SKIP_MS;
      addLog('雙方部署完成，兩軍交戰正式開打！由紅軍率先發動空襲！', 'system');
      broadcastState();
      maybeScheduleAITurn();
    }

    function finishGame(winner, reason, message) {
      if (!room || room.phase === 'finished') return;
      clearTimers();
      room.phase = 'finished';
      room.winner = winner;
      room.winReason = reason;
      addLog(message, 'victory');
      broadcastEvent('game_over', { winner, reason, message });
      broadcastState();
    }

    function finishByTimeout() {
      const redStr = calcArmyStrength(room.armies.red).remaining;
      const greenStr = calcArmyStrength(room.armies.green).remaining;
      let winner = 'draw';
      let msg = `時間到！紅軍剩餘 ${redStr} 萬、綠軍剩餘 ${greenStr} 萬，雙方平手！`;
      if (redStr > greenStr) {
        winner = 'red';
        msg = `時間到！紅軍以剩餘 ${redStr} 萬兵力擊敗綠軍（${greenStr} 萬）獲得勝利！`;
      } else if (greenStr > redStr) {
        winner = 'green';
        msg = `時間到！綠軍以剩餘 ${greenStr} 萬兵力擊敗紅軍（${redStr} 萬）獲得勝利！`;
      }
      finishGame(winner, 'timeout', msg);
    }

    function maybeScheduleAITurn() {
      if (!room || room.phase !== 'battle' || !room.isVsAI || room.aiTimerHandle != null) return;
      const current = room.armies[room.turn];
      if (!current.isAI) return;

      const delay =
        room.aiDifficulty === 'hard'
          ? 1300 + Math.random() * 900
          : 1600 + Math.random() * 1100;

      const match = room.matchId;
      room.aiTimerHandle = setTimeout(() => {
        if (!room || room.matchId !== match || room.phase !== 'battle') return;
        room.aiTimerHandle = null;
        if (!room.armies[room.turn].isAI) return;
        executeAITurn(room.turn);
      }, delay);
    }

    function executeAITurn(aiArmy) {
      const enemyArmy = getOtherArmy(aiArmy);
      const enemyState = room.armies[enemyArmy];
      const available = ALL_COORDS.filter((c) => !enemyState.receivedStrikes[c]);
      if (available.length === 0) return;

      const aiState = room.armies[aiArmy];
      const fresh = available.filter((c) => !aiState.attackDuds[c]);
      const pool = fresh.length > 0 && Math.random() < 0.8 ? fresh : available;
      const targetCoord = pool[Math.floor(Math.random() * pool.length)];

      const accMap = { easy: 0.65, normal: 0.82, hard: 0.94 };
      const accuracy = accMap[room.aiDifficulty] || 0.82;
      const isCorrect = Math.random() < accuracy;
      handleActionAsHost(aiArmy, 'launch_airstrike', { coord: targetCoord }, isCorrect);
    }

    function resetForRematch() {
      clearTimers();
      const match = QB.createMatchBoards(room.deckId);
      room.boards = { red: match.red, green: match.green };
      room.matchId = uniqueId();
      room.skipAt = 0;
      room.phase = 'deployment';
      room.turn = 'red';
      room.turnNumber = 1;
      room.battleStartedAt = null;
      room.endsAt = null;
      room.winner = null;
      room.winReason = null;
      room.logs = [];

      for (const a of ['red', 'green']) {
        const old = room.armies[a];
        const fresh = createArmyState(room.useDice);
        fresh.name = old.name;
        fresh.isAI = old.isAI;
        fresh.connected = old.connected;
        room.armies[a] = fresh;
      }

      if (room.isVsAI) {
        setupAIDeployment(getOtherArmy(myArmy));
      }
      addLog('新的一局開始！請雙方重新部署 13 支部隊。', 'system');
      broadcastState();
    }

    // Core action dispatcher executed on Host (or Local AI)
    function handleActionAsHost(actorArmy, event, payload = {}, aiCorrect) {
      if (!room) return { ok: false, error: '房間不存在' };
      if (room.phase === 'battle' && room.endsAt && Date.now() >= room.endsAt) {
        finishByTimeout();
        return { ok: false, error: '對戰時間已到' };
      }
      if (!payload || typeof payload !== 'object') return { ok: false, error: '資料格式錯誤' };

      if (event === 'roll_dice') {
        if (room.phase !== 'deployment') return { ok: false, error: '目前無法擲骰' };
        if (!room.useDice) return { ok: false, error: '本局未啟用 Ⓓ 骰子部隊規則' };
        const st = room.armies[actorArmy];
        if (st.diceRolled) return { ok: true, value: st.diceValue };
        const value = Math.floor(Math.random() * 6) + 1;
        st.diceValue = value;
        st.diceRolled = true;
        const dTroop = st.troops.find((t) => t.isDice);
        if (dTroop) dTroop.value = value;
        addLog(`${actorArmy === 'red' ? '紅軍' : '綠軍'}擲出了 Ⓓ 部隊點數：${value} 萬兵力！`, 'system');
        broadcastState();
        return { ok: true, value };
      }

      if (event === 'lock_deployment') {
        if (room.phase !== 'deployment') return { ok: false, error: '目前非部署階段' };
        const st = room.armies[actorArmy];
        if (st.deploymentLocked) return { ok: false, error: '你已經鎖定部署了' };
        if (room.useDice && !st.diceRolled) {
          return { ok: false, error: '請先擲骰決定 Ⓓ 部隊兵力！' };
        }
        const placements = payload.placements || {};
        const validIds = new Set(st.troops.map((t) => t.id));
        const usedIds = new Set();
        const cleaned = {};
        for (const [coord, troopId] of Object.entries(placements)) {
          if (!ALL_COORDS.includes(coord)) return { ok: false, error: `無效坐標 ${coord}` };
          if (!validIds.has(troopId) || usedIds.has(troopId)) {
            return { ok: false, error: '部隊配置無效' };
          }
          usedIds.add(troopId);
          cleaned[coord] = troopId;
        }
        if (usedIds.size !== st.troops.length) {
          return { ok: false, error: `請部署全部 ${st.troops.length} 支部隊` };
        }
        st.placements = cleaned;
        st.deploymentLocked = true;
        addLog(`${actorArmy === 'red' ? '紅軍' : '綠軍'}已完成部隊部署，整裝待發！`, 'system');
        if (room.armies.red.deploymentLocked && room.armies.green.deploymentLocked) {
          startBattlePhase();
        } else {
          broadcastState();
        }
        return { ok: true };
      }

      if (event === 'launch_airstrike') {
        if (room.phase !== 'battle') return { ok: false, error: '目前尚未進入對戰階段' };
        if (room.turn !== actorArmy) return { ok: false, error: '現在還不是你的回合' };
        const coord = String(payload.coord || '').trim().toUpperCase();
        const rawAnswer = String(payload.answer ?? '');
        if (rawAnswer.length > 150) return { ok:false, formatError:true, error:'答案太長，請簡化後再試' };
        if (!ALL_COORDS.includes(coord)) return { ok: false, error: '無效的攻擊坐標' };

        const defenderArmy = getOtherArmy(actorArmy);
        const attackerState = room.armies[actorArmy];
        const defenderState = room.armies[defenderArmy];

        if (defenderState.receivedStrikes[coord]) {
          return { ok: false, error: '這個坐標已經被成功空襲過了！' };
        }

        const problem = room.boards[defenderArmy][coord];
        const evalRes = attackerState.isAI
          ? { validFormat: true, correct: aiCorrect === true }
          : MathEngine.checkAnswer(rawAnswer, problem);
        if (!evalRes.validFormat) {
          return { ok: false, formatError: true, error: evalRes.message };
        }

        const attackerLabel = actorArmy === 'red' ? '紅軍' : '綠軍';
        const defenderLabel = defenderArmy === 'red' ? '紅軍' : '綠軍';
        attackerState.stats.shots++;

        let outcome;
        if (!evalRes.correct) {
          attackerState.stats.duds++;
          attackerState.attackDuds[coord] = (attackerState.attackDuds[coord] || 0) + 1;
          outcome = { type: 'dud', attackerArmy: actorArmy, defenderArmy, coord, turn: room.turnNumber };
          addLog(`${attackerLabel} 空襲 ${coord} → 答案錯誤，發射了不會爆炸的「啞彈」！`, 'dud');
        } else {
          attackerState.stats.correctAnswers++;
          const troopId = defenderState.placements[coord];
          if (troopId) {
            const troop = defenderState.troops.find((t) => t.id === troopId);
            troop.destroyed = true;
            const troopLabel = troop.isDice ? `D(${troop.value})` : troop.label;
            defenderState.receivedStrikes[coord] = {
              status: 'hit',
              troopId: troop.id,
              troopValue: troop.value,
              troopLabel,
              turn: room.turnNumber,
            };
            attackerState.stats.hits++;
            attackerState.stats.damageDealt += troop.value;
            if (troop.value > attackerState.stats.biggestHit) {
              attackerState.stats.biggestHit = troop.value;
            }
            outcome = {
              type: 'hit',
              attackerArmy: actorArmy,
              defenderArmy,
              coord,
              troopValue: troop.value,
              troopLabel,
              answerDisplay: problem.answerDisplay,
              turn: room.turnNumber,
            };
            addLog(`${attackerLabel} 空襲 ${coord} → 答對！命中${defenderLabel} ${troop.value} 萬兵力部隊！`, 'hit');
          } else {
            defenderState.receivedStrikes[coord] = { status: 'miss', turn: room.turnNumber };
            attackerState.stats.misses++;
            outcome = {
              type: 'miss',
              attackerArmy: actorArmy,
              defenderArmy,
              coord,
              answerDisplay: problem.answerDisplay,
              turn: room.turnNumber,
            };
            addLog(`${attackerLabel} 空襲 ${coord} → 答對！但該處沒有${defenderLabel}部隊（落空）。`, 'miss');
          }
        }

        broadcastEvent('strike_result', outcome);

        if (calcArmyStrength(defenderState).remainingCount === 0) {
          finishGame(
            actorArmy,
            'annihilation',
            `${attackerLabel}全數殲滅${defenderLabel} 13 支部隊，獲得最終勝利！`
          );
          return { ok: true, outcome };
        }

        room.turn = defenderArmy;
        room.turnNumber++;
        if (!defenderState.connected) room.skipAt = Date.now() + SKIP_MS;
        broadcastState();
        maybeScheduleAITurn();
        return { ok: true, outcome };
      }

      if (event === 'send_emote') {
        const text = String(payload.text || '').trim().slice(0, 24);
        if (!text) return { ok: false };
        broadcastEvent('emote_received', {
          army: actorArmy,
          name: room.armies[actorArmy].name,
          text,
        });
        return { ok: true };
      }

      if (event === 'surrender') {
        if (room.phase !== 'battle') return { ok: false };
        const winner = getOtherArmy(actorArmy);
        finishGame(
          winner,
          'surrender',
          `${actorArmy === 'red' ? '紅軍' : '綠軍'}宣布投降，${winner === 'red' ? '紅軍' : '綠軍'}獲勝！`
        );
        return { ok: true };
      }

      if (event === 'request_rematch') {
        if (room.phase !== 'finished') return { ok: false };
        if (role === 'host' && !room.guestReserved) {
          waitForReplacement();
          return {ok:true};
        }
        room.armies[actorArmy].rematchReady = true;
        if (room.isVsAI || (room.armies.red.rematchReady && room.armies.green.rematchReady)) {
          resetForRematch();
        } else {
          addLog(`${actorArmy === 'red' ? '紅軍' : '綠軍'}提出再戰一場，等待對手同意...`, 'system');
          broadcastState();
        }
        return { ok: true };
      }

      return { ok: false, error: '未知指令' };
    }

    function notify(status, message) {
      triggerLocal('p2p_status', { status, message });
    }

    function sendPacket(conn, packet) {
      if (!conn?.open) return false;
      try { conn.send(packet); return true; }
      catch (_) { return false; }
    }

    function releaseRequests(error) {
      const pending = Array.from(pendingGuestAcks.values());
      pendingGuestAcks.clear();
      for (const {callback} of pending) callback({ok:false,error});
    }

    function dropPeer() {
      const p = peer, conns = [hostConn, guestConn];
      peer = hostConn = guestConn = null;
      dialDeadline = 0;
      for (const conn of conns) {
        try { conn?.close({flush:true}); } catch (_) {}
      }
      try { p?.destroy(); } catch (_) {}
    }

    function cleanupNetworking(forget = true, announce = false) {
      if (announce) {
        clearClosedHost();
        if (role === 'guest') sendPacket(hostConn, { kind:'leave' });
        if (role === 'host') sendPacket(guestConn, { kind:'host_closed' });
      }
      clearTimers();
      clearInterval(heartbeat);
      heartbeat = null;
      dropPeer();
      const before = startup;
      startup = session = room = myArmy = role = guestTurn = null;
      lastPing = lastContact = retries = retryUntil = nextDial = 0;
      if (forget) {
        try { root.sessionStorage.removeItem(snapshotKey); } catch (_) {}
      }
      releaseRequests('已離開對戰');
      if (before) before({ ok:false,cancelled:true,error:'連線已取消' });
    }

    function completeStartup(rejoined = false) {
      const resumed = retryUntil > 0;
      dialDeadline = retryUntil = nextDial = retries = 0;
      lastContact = lastPing = Date.now();
      clearClosedHost();
      saveSession();
      const cb = startup;
      startup = null;
      if (cb) cb({ ok:true,roomCode:session.code,army:myArmy,token:session.token,rejoined:rejoined || resumed });
      if (resumed) notify('connected', '已重新連線，對戰進度已同步。');
    }

    function failConnection(message) {
      const cb = startup;
      const retry = retryUntil > 0;
      startup = null;
      cleanupNetworking(!retry);
      if (retry) notify('failed', message);
      if (cb) cb({ok:false,error:message});
    }

    function scheduleRetry() {
      if (!retryUntil) {
        retryUntil = Date.now() + RECONNECT_MS;
        notify('reconnecting', role === 'guest' ? '與房主的連線中斷，正在自動重連…' : '正在重新連接配對服務…');
      }
      nextDial = Date.now() + Math.min(5000, 750 * (1 + retries++));
    }

    function waitForReplacement() {
      // A new guest must never inherit a previous player's placement or board.
      clearTimers();
      const match = QB.createMatchBoards(room.deckId);
      const name = room.armies[myArmy].name;
      room.armies = {red:createArmyState(room.useDice),green:createArmyState(room.useDice)};
      Object.assign(room.armies[myArmy], {name,connected:true});
      Object.assign(room,{
        matchId:uniqueId(), boards:{red:match.red,green:match.green},
        phase:'waiting',winner:null,winReason:null,battleStartedAt:null,endsAt:null,
        turn:'red',turnNumber:1,logs:[],skipAt:0,guestReserved:false,
      });
      addLog('等待新玩家加入。','system');
      broadcastState();
    }

    function guestGone(explicit = false) {
      if (!room || role !== 'host') return;
      const conn = guestConn;
      guestConn = null;
      try { conn?.close(); } catch (_) {}
      const army = getOtherArmy(myArmy);
      const state = room.armies[army];
      if (!state.connected) return;
      state.connected = false;
      if (explicit) {
        room.guestReserved = false;
        if (room.phase === 'battle') {
          finishGame(myArmy, 'left', '對手已離開，對戰結束。');
          return;
        }
        if (room.phase === 'deployment') return waitForReplacement();
        state.rematchReady = false;
        addLog('對手已離開，按再戰可邀請新玩家。', 'system');
      } else {
        room.skipAt = Date.now() + SKIP_MS;
        addLog('對手斷線，保留座位等待重連。', 'system');
      }
      broadcastState();
    }

    // Reclaim only a disconnected seat. Never replace a live player by name.
    function acceptGuest(p, conn) {
      const active = () => peer === p && role === 'host' && room && conn === guestConn;
      const close = () => { if (active()) guestGone(); };
      conn.on('error', close);
      conn.on('close', close);
      conn.on('data', msg => {
        if (!msg || p !== peer || role !== 'host' || !room) return;
        // A reliable channel may already be closing when its last frame arrives.
        if (msg.kind === 'leave' && active()) return guestGone(true);
        if (!conn.open) return;
        const army = getOtherArmy(myArmy);
        if (msg.kind === 'join') {
          const reject = (error,busy=false) => sendPacket(conn,{ kind:'join_ack',ok:false,error,busy });
          const st = room.armies[army];
          const name = playerName(msg.name);
          if (!name || name.length > 14) return reject('請輸入 1～14 字的暱稱。');
          const rejoined = room.guestReserved;
          if (rejoined) {
            if (st.connected && guestConn?.open && Date.now() - lastContact < SILENT_MS) {
              return reject('房間已滿。若剛斷線，請等原連線中斷後再試。', true);
            }
            if (name !== playerName(st.name)) return reject('座位已保留，請使用原本的暱稱重新加入。');
          } else if (msg.resume || room.phase !== 'waiting') return reject('原房間已結束。');
          const old = guestConn;
          guestConn = conn;
          if (old && old !== conn) { try { old.close(); } catch (_) {} }
          if (!rejoined) {
            room.guestReserved = true;
            st.name = name;
            room.phase = 'deployment';
            addLog(st.name + ' 加入了' + (army === 'red' ? '紅軍' : '綠軍') + '陣營！請雙方開始部署部隊。','system');
          } else {
            addLog('對手已重新連線。','system');
          }
          room.skipAt = 0;
          st.connected = true;
          lastContact = lastPing = Date.now();
          sendPacket(conn,{ kind:'join_ack',ok:true,roomCode:room.code,army,rejoined });
          broadcastState();
          return;
        }
        if (!active()) return;
        lastContact = Date.now();
        if (msg.kind === 'ping') return sendPacket(conn,{kind:'pong'});
        if (msg.kind !== 'action' || !Number.isSafeInteger(msg.reqId)) return;
        let resp = {ok:false,error:'回合已變更，請依目前畫面操作。'};
        if (msg.matchId === room.matchId &&
            (msg.event !== 'launch_airstrike' || msg.turnNumber === room.turnNumber)) {
          try { resp = handleActionAsHost(army,msg.event,msg.payload); }
          catch (_) { resp = {ok:false,error:'請確認輸入內容。'}; }
        }
        sendPacket(conn,{kind:'ack',reqId:msg.reqId,resp});
      });
    }

    function dialFailed(p, detail) {
      if (peer !== p || !session) return;
      // PeerJS signalling loss doesn't interrupt an already-open data channel.
      if (!dialDeadline && (guestConn?.open || hostConn?.open)) return;
      if (role === 'host' && guestConn) guestGone();
      dropPeer();
      if (role === 'host' && startup && !retryUntil && detail === 'unavailable-id' && retries++ < 3) {
        session.code = room.code = generateRoomCode();
        nextDial = Date.now();
        return;
      }
      if (startup && !retryUntil) {
        return failConnection(detail === 'peer-unavailable' ? '找不到房間，請確認房號與房主的連線。' :
          '無法建立連線，請檢查網路後再試。電腦對戰可離線遊玩。');
      }
      scheduleRetry();
      releaseRequests('連線中斷，重連後請確認目前回合。');
    }

    function connectToHost(p) {
      let conn;
      try { conn = p.connect(PEER_PREFIX + session.code, {reliable:true}); } catch (_) {}
      if (!conn) return dialFailed(p,'network');
      hostConn = conn;
      const active = () => p === peer && hostConn === conn;
      const close = () => {
        if (!active()) return;
        hostConn = null;
        dialFailed(p,'network');
      };
      conn.on('open', () => {
        if (active() && !sendPacket(conn, { kind:'join',name:session.name,token:session.token,resume:!!myArmy })) close();
      });
      conn.on('error', close);
      conn.on('close', close);
      conn.on('data', msg => {
        if (!active() || !msg) return;
        lastContact = Date.now();
        if (msg.kind === 'join_ack' && dialDeadline) {
          if (!msg.ok && msg.busy && retryUntil) return dialFailed(p,'busy');
          if (!msg.ok || session.code !== msg.roomCode || !['red','green'].includes(msg.army)) {
            return failConnection(msg.error || '房間驗證失敗。');
          }
          myArmy = msg.army;
          completeStartup(!!msg.rejoined);
          return;
        }
        if (dialDeadline || !myArmy) return;
        if (msg.kind === 'ping') return sendPacket(conn,{kind:'pong'});
        if (msg.kind === 'host_closed') {
          cleanupNetworking();
          triggerLocal('p2p_host_closed',{});
        } else if (msg.kind === 'ack') {
          const req = pendingGuestAcks.get(msg.reqId);
          if (req) {
            pendingGuestAcks.delete(msg.reqId);
            req.callback(msg.resp);
          }
        } else if (msg.kind === 'event' && ['game_state','game_over','emote_received','strike_result'].includes(msg.event)) {
          if (msg.event === 'game_state') {
            if (!msg.data || msg.data.roomCode !== session.code || msg.data.viewerArmy !== myArmy) return;
            guestTurn = {matchId:msg.data.matchId,turnNumber:msg.data.turnNumber};
          }
          triggerLocal(msg.event,msg.data);
        }
      });
    }

    function dial() {
      if (!session || peer || role === 'local_ai') return;
      nextDial = 0;
      if (typeof root.Peer !== 'function') return failConnection('無法載入配對模組，請檢查網路或使用電腦對戰。');
      let p;
      try {
        p = role === 'host' ? new root.Peer(PEER_PREFIX + session.code, PEER_OPTIONS) : new root.Peer(PEER_OPTIONS);
      } catch (_) { return failConnection('無法啟動連線，請確認瀏覽器支援 WebRTC。'); }
      peer = p;
      dialDeadline = Date.now() + 12000;
      p.on('open', () => {
        if (p !== peer || !dialDeadline) return;
        if (role === 'host') {
          completeStartup();
          broadcastState();
        } else if (!hostConn) {
          connectToHost(p);
        }
      });
      p.on('connection', conn => {
        if (peer !== p || role !== 'host') { try {conn.close();} catch (_) {} return; }
        acceptGuest(p,conn);
      });
      p.on('error', err => {
        if (peer !== p || (role === 'host' && !dialDeadline && p.open)) return;
        dialFailed(p, err?.type);
      });
      p.on('disconnected', () => dialFailed(p, 'network'));
      p.on('close', () => dialFailed(p, 'network'));
    }

    function checkProgress() {
      const now = Date.now();
      if (!startup && room?.phase === 'battle') {
        if (room.endsAt && now >= room.endsAt) finishByTimeout();
        else if (role === 'host' && room.turn !== myArmy && !room.armies[room.turn].connected &&
                 room.skipAt && now >= room.skipAt && root.navigator?.onLine !== false) {
          addLog('對手離線未作答，本回合由下一位玩家接手。','system');
          room.skipAt = 0;
          room.turn = myArmy;
          room.turnNumber++;
          broadcastState();
        }
      }
      if (!session || role === 'local_ai') return;
      if (retryUntil && now >= retryUntil) {
        return failConnection(role === 'guest'
          ? '無法重新連上房主。若房主已關閉分頁，請回大廳另開新房。'
          : '配對服務仍無法連線，請檢查網路後重試。');
      }
      if (nextDial && now >= nextDial) return dial();
      if (dialDeadline && now >= dialDeadline) return dialFailed(peer, 'timeout');
      if (dialDeadline || !peer) return;
      const conn = role === 'host' ? guestConn : hostConn;
      if (conn) {
        if (!conn.open || now - lastContact >= SILENT_MS ||
            (now - lastPing >= HEARTBEAT_MS && !sendPacket(conn,{kind:'ping'}))) {
          if (role === 'host') guestGone();
          else { hostConn = null; dialFailed(peer, 'network'); }
          return;
        }
        if (now - lastPing >= HEARTBEAT_MS) lastPing = now;
      } else if (peer.disconnected || peer.destroyed) {
        return dialFailed(peer, 'network');
      }
      for (const [id, req] of pendingGuestAcks) {
        if (now >= req.expires) {
          pendingGuestAcks.delete(id);
          req.callback({ok:false,error:'尚未收到回應，請確認目前回合後再試。'});
        }
      }
    }

    function restore(cb, manualHost = null) {
      const info = manualHost || readSession();
      const urlRoom = new URLSearchParams(root.location?.search || '').get('room');
      if (!info || (!manualHost && urlRoom && urlRoom.trim() !== info.code)) return cb({ok:false,skipped:true});
      cleanupNetworking(false);
      role = info.role;
      myArmy = info.army;
      session = {code:info.code,token:info.token || uniqueId(),name:info.name};
      room = info.room || null;
      startup = cb;
      heartbeat = setInterval(checkProgress,500);
      if (role === 'local_ai') {
        completeStartup();
        if (room?.phase === 'battle' && room.endsAt && Date.now() >= room.endsAt) finishByTimeout();
        else {broadcastState();maybeScheduleAITurn();}
        return;
      }
      if (role === 'host') {
        // Upgrade rooms saved before nickname-based reconnects.
        room.guestReserved ??= !!room.guestToken;
        delete room.guestToken;
        room.armies[getOtherArmy(myArmy)].connected = false;
        room.skipAt = Date.now() + SKIP_MS;
      }
      retryUntil = Date.now() + RECONNECT_MS;
      notify('reconnecting', '正在重新連接房間 ' + info.code + '…');
      dial();
    }

    function emit(event, payload = {}, cb = () => {}) {
      if (event === 'leave_room') {
        cleanupNetworking(true,true);
        return cb({ok:true});
      }

      if (event === 'rejoin_room') return restore(cb);

      if (event === 'create_room') {
        cleanupNetworking(true,true);
        const name = String(payload.name || '').trim().slice(0, 14) || '指揮官';
        const deckId = payload.deckId || 'eq_lv1_addsub';
        const match = QB.createMatchBoards(deckId);
        const timeLimitSec = Math.max(0,Math.floor(Number(payload.timeLimitSec) || 0));
        const effectiveUseDice =
          typeof payload.useDice === 'boolean' ? payload.useDice : match.meta.defaultUseDice;
        const isVsAI = Boolean(payload.isVsAI);
        const aiDifficulty = ['easy','normal','hard'].includes(payload.aiDifficulty) ? payload.aiDifficulty : 'normal';
        let chosenArmy = payload.army || 'red';
        if (chosenArmy === 'random') chosenArmy = Math.random() < 0.5 ? 'red' : 'green';
        if (chosenArmy !== 'red' && chosenArmy !== 'green') chosenArmy = 'red';

        const initRoom = (code) => {
          myArmy = chosenArmy;
          room = {
            code,
            matchId: uniqueId(),
            guestReserved: false,
            skipAt: 0,
            deckId: match.meta.id,
            deckMeta: match.meta,
            timeLimitSec,
            useDice: effectiveUseDice,
            isVsAI,
            aiDifficulty,
            phase: isVsAI ? 'deployment' : 'waiting',
            boards: { red: match.red, green: match.green },
            armies: {
              red: createArmyState(effectiveUseDice),
              green: createArmyState(effectiveUseDice),
            },
            turn: 'red',
            turnNumber: 1,
            battleStartedAt: null,
            endsAt: null,
            timerHandle: null,
            aiTimerHandle: null,
            winner: null,
            winReason: null,
            logs: [],
          };
          room.armies[chosenArmy].name = name;
          room.armies[chosenArmy].connected = true;

          if (isVsAI) {
            role = 'local_ai';
            const aiArmy = getOtherArmy(chosenArmy);
            const aiNames = {
              easy: '電腦新兵 AI',
              normal: '電腦上尉 AI',
              hard: '電腦將軍 AI',
            };
            room.armies[aiArmy].isAI = true;
            room.armies[aiArmy].name = aiNames[aiDifficulty] || '電腦上尉 AI';
            room.armies[aiArmy].connected = true;
            setupAIDeployment(aiArmy);
            addLog(`對戰建立！${name} 對戰 ${room.armies[aiArmy].name}，請部署你的部隊。`, 'system');
          } else {
            role = 'host';
            addLog(`${name} 建立了對戰房間，等待對手加入...`, 'system');
          }
          session = {code,token:uniqueId(),name};
          startup = cb;
          heartbeat = setInterval(checkProgress,500);
          if (isVsAI) {
            completeStartup();
            broadcastState();
          } else dial();
        };
        initRoom(generateRoomCode());
        return;
      }

      if (event === 'join_room') {
        const code = String(payload.roomCode || '').trim();
        if (!/^\d{4}$/.test(code)) return cb({ok:false,error:'請輸入四位數房號。'});
        const name = playerName(payload.name ?? '挑戰者');
        if (!name || name.length > 14) return cb({ok:false,error:'請輸入 1～14 字的暱稱。'});
        // Manual joins always use the typed name, even with a previous guest session.
        const host = [readSession(),closedHost()].find(info =>
          info?.role === 'host' && info.code === code && playerName(info.name) === name);
        if (host) return restore(cb,host);
        cleanupNetworking(true,true);
        role = 'guest';
        session = {code,name,token:uniqueId()};
        startup = cb;
        heartbeat = setInterval(checkProgress,500);
        dial();
        return;
      }

      if ((role === 'host' || role === 'local_ai') && !startup) {
        cb(handleActionAsHost(myArmy,event,payload));
      } else if (role === 'guest' && hostConn?.open && guestTurn && !dialDeadline) {
        const reqId = nextReqId++;
        pendingGuestAcks.set(reqId,{callback:cb,expires:Date.now() + 9500});
        if (!sendPacket(hostConn,{kind:'action',reqId,event,payload,...guestTurn})) {
          hostConn = null;
          dialFailed(peer,'network');
        }
      } else cb({ok:false,error:'尚未連線至房間，請稍候。'});
    }

    return { on, emit };
  }

  root.createP2PSocket = createP2PSocket;
})(window);
