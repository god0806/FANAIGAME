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
    let pendingGuestAcks = new Map(); // reqId -> cb
    let nextReqId = 1;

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
        myPlacements: myState.placements,
        myBoard,
        enemyBoard,
        logs: r.logs.slice(-40),
      };
    }

    function broadcastState() {
      if (!room) return;
      // To local host/solo player
      triggerLocal('game_state', buildClientState(room, myArmy));
      // To remote guest over WebRTC
      if (guestConn && guestConn.open) {
        const guestArmy = getOtherArmy(myArmy);
        guestConn.send({
          kind: 'event',
          event: 'game_state',
          data: buildClientState(room, guestArmy),
        });
      }
    }

    function broadcastEvent(event, data) {
      triggerLocal(event, data);
      if (guestConn && guestConn.open) {
        guestConn.send({ kind: 'event', event, data });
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
      const shuffled = [...ALL_COORDS].sort(() => Math.random() - 0.5);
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
      if (room.timeLimitSec > 0) {
        room.endsAt = room.battleStartedAt + room.timeLimitSec * 1000;
        room.timerHandle = setInterval(() => {
          if (!room || room.phase !== 'battle') {
            clearTimers();
            return;
          }
          if (Date.now() >= room.endsAt) {
            finishByTimeout();
          }
        }, 500);
      }
      addLog('雙方部署完成，兩軍交戰正式開打！由紅軍率先發動空襲！', 'system');
      broadcastState();
      maybeScheduleAITurn();
    }

    function finishGame(winner, reason, message) {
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
      if (!room || room.phase !== 'battle' || !room.isVsAI) return;
      const current = room.armies[room.turn];
      if (!current.isAI) return;

      const delay =
        room.aiDifficulty === 'hard'
          ? 1300 + Math.random() * 900
          : 1600 + Math.random() * 1100;

      room.aiTimerHandle = setTimeout(() => {
        if (!room || room.phase !== 'battle') return;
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
      const q = room.boards[enemyArmy][targetCoord];
      handleActionAsHost(aiArmy, 'launch_airstrike', {
        coord: targetCoord,
        answer: isCorrect ? q.answer : '999999',
      });
    }

    function resetForRematch() {
      clearTimers();
      const match = QB.createMatchBoards(room.deckId);
      room.boards = { red: match.red, green: match.green };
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
    function handleActionAsHost(actorArmy, event, payload = {}) {
      if (!room) return { ok: false, error: '房間不存在' };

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
        const rawAnswer = String(payload.answer || '');
        if (!ALL_COORDS.includes(coord)) return { ok: false, error: '無效的攻擊坐標' };

        const defenderArmy = getOtherArmy(actorArmy);
        const attackerState = room.armies[actorArmy];
        const defenderState = room.armies[defenderArmy];

        if (defenderState.receivedStrikes[coord]) {
          return { ok: false, error: '這個坐標已經被成功空襲過了！' };
        }

        const problem = room.boards[defenderArmy][coord];
        const evalRes = MathEngine.checkAnswer(rawAnswer, problem);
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

    function cleanupNetworking() {
      clearTimers();
      if (guestConn) {
        try { guestConn.close(); } catch (_) {}
        guestConn = null;
      }
      if (hostConn) {
        try { hostConn.close(); } catch (_) {}
        hostConn = null;
      }
      if (peer) {
        try { peer.destroy(); } catch (_) {}
        peer = null;
      }
      pendingGuestAcks.clear();
      room = null;
      role = null;
      myArmy = null;
    }

    function openHostPeer(code, onReady, onFail, retriesLeft = 3) {
      if (typeof root.Peer !== 'function') {
        onFail('無法載入 PeerJS 雲端配對模組，請確認網路連線（單人 AI 模式可離線遊玩）。');
        return;
      }
      const p = new root.Peer(`${PEER_PREFIX}${code}`, PEER_OPTIONS);
      let settled = false;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          try { p.destroy(); } catch (_) {}
          onFail('連線配對伺服器逾時，請稍後再試！');
        }
      }, 10000);

      p.on('open', () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        peer = p;
        onReady(code);
      });

      p.on('error', (err) => {
        if (!settled) {
          clearTimeout(timer);
          if (err && err.type === 'unavailable-id' && retriesLeft > 0) {
            settled = true;
            try { p.destroy(); } catch (_) {}
            openHostPeer(generateRoomCode(), onReady, onFail, retriesLeft - 1);
            return;
          }
          settled = true;
          try { p.destroy(); } catch (_) {}
          onFail(`建立雲端房間失敗（${err?.type || 'network'}），請檢查網路後重試！`);
        }
      });

      p.on('connection', (conn) => {
        conn.on('data', (msg) => {
          if (!msg || !room) return;
          if (msg.kind === 'join') {
            const guestArmy = getOtherArmy(myArmy);
            if (guestConn && guestConn.open && guestConn !== conn) {
              conn.send({ kind: 'join_ack', ok: false, error: '房間人數已滿！' });
              return;
            }
            guestConn = conn;
            const gState = room.armies[guestArmy];
            gState.name = String(msg.name || '').trim().slice(0, 14) || '挑戰者';
            gState.connected = true;
            if (room.phase === 'waiting') {
              room.phase = 'deployment';
              addLog(
                `${gState.name} 加入了${guestArmy === 'red' ? '紅軍' : '綠軍'}陣營！請雙方開始部署部隊。`,
                'system'
              );
            }
            conn.send({ kind: 'join_ack', ok: true, roomCode: room.code, army: guestArmy });
            broadcastState();
          } else if (msg.kind === 'action') {
            const guestArmy = getOtherArmy(myArmy);
            const res = handleActionAsHost(guestArmy, msg.event, msg.payload);
            if (msg.reqId) {
              conn.send({ kind: 'ack', reqId: msg.reqId, resp: res });
            }
          }
        });

        conn.on('close', () => {
          if (guestConn === conn && room) {
            const guestArmy = getOtherArmy(myArmy);
            room.armies[guestArmy].connected = false;
            broadcastState();
          }
        });
      });
    }

    function emit(event, payload = {}, cb = () => {}) {
      if (event === 'leave_room') {
        cleanupNetworking();
        return;
      }

      if (event === 'rejoin_room') {
        // Static P2P rooms live in host's tab memory
        return cb({ ok: false, error: '靜態連線房無法重連舊工作階段' });
      }

      if (event === 'create_room') {
        cleanupNetworking();
        const name = String(payload.name || '').trim().slice(0, 14) || '指揮官';
        const deckId = payload.deckId || 'worksheet_equations';
        const match = QB.createMatchBoards(deckId);
        const timeLimitSec = Number(payload.timeLimitSec) || 0;
        const effectiveUseDice =
          typeof payload.useDice === 'boolean' ? payload.useDice : match.meta.defaultUseDice;
        const isVsAI = Boolean(payload.isVsAI);
        const aiDifficulty = payload.aiDifficulty || 'normal';
        let chosenArmy = payload.army || 'red';
        if (chosenArmy === 'random') chosenArmy = Math.random() < 0.5 ? 'red' : 'green';
        if (chosenArmy !== 'red' && chosenArmy !== 'green') chosenArmy = 'red';

        const initRoom = (code) => {
          myArmy = chosenArmy;
          room = {
            code,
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
            addLog(`${name} 建立了雲端 P2P 房間（房號 ${code}），等待對手加入...`, 'system');
          }
          cb({ ok: true, roomCode: code, army: chosenArmy, token: 'p2p' });
          broadcastState();
        };

        if (isVsAI) {
          initRoom(generateRoomCode());
        } else {
          openHostPeer(
            generateRoomCode(),
            (confirmedCode) => initRoom(confirmedCode),
            (errMsg) => cb({ ok: false, error: errMsg })
          );
        }
        return;
      }

      if (event === 'join_room') {
        cleanupNetworking();
        if (typeof root.Peer !== 'function') {
          return cb({ ok: false, error: '無法載入 PeerJS 雲端配對模組，請檢查網路連線。' });
        }
        const code = String(payload.roomCode || '').trim();
        const name = String(payload.name || '').trim().slice(0, 14) || '挑戰者';

        const p = new root.Peer(PEER_OPTIONS);
        peer = p;
        let settled = false;

        const fail = (msg) => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          cleanupNetworking();
          cb({ ok: false, error: msg });
        };

        const timeout = setTimeout(() => {
          fail(`連線逾時！找不到房間 ${code}，請確認房主已建立房間且房號正確。`);
        }, 12000);

        p.on('error', (err) => {
          if (err?.type === 'peer-unavailable') {
            fail(`找不到房間 ${code}！請確認房號正確且房主未關閉網頁。`);
          } else {
            fail(`連線失敗（${err?.type || 'network'}），請稍後再試。`);
          }
        });

        p.on('open', () => {
          const conn = p.connect(`${PEER_PREFIX}${code}`, { reliable: true });
          hostConn = conn;

          conn.on('open', () => {
            conn.send({ kind: 'join', name });
          });

          conn.on('data', (msg) => {
            if (!msg) return;
            if (msg.kind === 'join_ack') {
              if (settled) return;
              settled = true;
              clearTimeout(timeout);
              if (!msg.ok) {
                cleanupNetworking();
                cb({ ok: false, error: msg.error || '加入失敗' });
                return;
              }
              role = 'guest';
              myArmy = msg.army;
              cb({ ok: true, roomCode: msg.roomCode, army: msg.army, token: 'p2p' });
            } else if (msg.kind === 'ack') {
              const fn = pendingGuestAcks.get(msg.reqId);
              if (fn) {
                pendingGuestAcks.delete(msg.reqId);
                fn(msg.resp);
              }
            } else if (msg.kind === 'event') {
              triggerLocal(msg.event, msg.data);
            }
          });

          conn.on('close', () => {
            if (role === 'guest') {
              triggerLocal('p2p_host_closed', {});
            }
          });
        });
        return;
      }

      // Gameplay actions
      if (role === 'host' || role === 'local_ai') {
        const res = handleActionAsHost(myArmy, event, payload);
        cb(res);
      } else if (role === 'guest' && hostConn && hostConn.open) {
        const reqId = nextReqId++;
        pendingGuestAcks.set(reqId, cb);
        hostConn.send({ kind: 'action', reqId, event, payload });
      } else {
        cb({ ok: false, error: '尚未連線至房間' });
      }
    }

    return { on, emit };
  }

  root.createP2PSocket = createP2PSocket;
})(window);
