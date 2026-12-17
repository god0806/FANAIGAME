/**
 * Question Bank for 兩軍交戰 (Two Armies Battle)
 *
 * 3-2 一元一次方程式（依康軒有GO補 3-2 主題 2 分為 6 級，每局隨機生成 50 題）：
 *   1. eq_lv1_addsub        — Lv.1 一步驟等量加減法（概念②）
 *   2. eq_lv2_muldiv        — Lv.2 一步驟等量乘除法（概念③）
 *   3. eq_lv3_two_step      — Lv.3 兩步驟方程式（概念④前半）
 *   4. eq_lv4_three_step    — Lv.4 三步驟方程式（概念④後半）
 *   5. eq_lv5_comprehensive — Lv.5 綜合型：括號與多層次（概念⑤）
 *   6. eq_lv6_fraction      — Lv.6 分數型方程式（概念⑥）
 *
 * 3-1 一元一次式（保留原本題庫）：
 *   7. worksheet_expressions — 學習單「一元一次式」原題（紅軍25題 + 綠軍25題，採用修訂版-2）
 *   8. random_expressions    — 隨機生成一元一次式（無限對戰）
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.QuestionBank = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const COLS = ['A', 'B', 'C', 'D', 'E'];
  const ROWS = [1, 2, 3, 4, 5];

  function makeGrid(list, mode) {
    const map = {};
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const coord = `${COLS[c]}${ROWS[r]}`;
        const item = list[r * 5 + c];
        map[coord] = {
          coord,
          row: ROWS[r],
          col: COLS[c],
          mode,
          prompt: item.prompt,
          answer: item.answer,
          answerDisplay: item.answerDisplay || item.answer,
          variable: item.variable || 'x',
        };
      }
    }
    return map;
  }

  // ============================================================
  // 1. 學習單原題：一元一次式（修訂版 -2.pdf，維持不動）
  // ============================================================
  const WORKSHEET_EXPR_RED = [
    // Row 1: A1 - E1
    { prompt: '8 * 7x =', answer: '56x', answerDisplay: '56x' },
    { prompt: '(-[[3|4]]y) * (-12) =', answer: '9y', answerDisplay: '9y', variable: 'y' },
    { prompt: '-4(6x + 9) =', answer: '-24x-36', answerDisplay: '-24x - 36' },
    { prompt: '(-10x) ÷ (-8) =', answer: '5/4x', answerDisplay: '[[5|4]]x' },
    { prompt: '當 x = -5 時，3x - 11 的值 =', answer: '-26', answerDisplay: '-26' },
    // Row 2: A2 - E2
    { prompt: '2x + 14 + 5(3x + 1) =', answer: '17x+19', answerDisplay: '17x + 19' },
    { prompt: '當 x = 2 時，代數式 -2x 的值 =', answer: '-4', answerDisplay: '-4' },
    { prompt: '3(x - 9) =', answer: '3x-27', answerDisplay: '3x - 27' },
    { prompt: '-(-x - 10) =', answer: 'x+10', answerDisplay: 'x + 10' },
    { prompt: '2(2x - 3) - 5(3x + 9) =', answer: '-11x-51', answerDisplay: '-11x - 51' },
    // Row 3: A3 - E3
    { prompt: '-7(-3x + 4) + 12(-3x - 5) =', answer: '-15x-88', answerDisplay: '-15x - 88' },
    { prompt: '12y ÷ (-[[4|11]]) =', answer: '-33y', answerDisplay: '-33y', variable: 'y' },
    { prompt: '(-4) * 5x =', answer: '-20x', answerDisplay: '-20x' },
    { prompt: '8(-5x - 7) =', answer: '-40x-56', answerDisplay: '-40x - 56' },
    { prompt: '-2(-4x - 7) =', answer: '8x+14', answerDisplay: '8x + 14' },
    // Row 4: A4 - E4
    { prompt: '15x + (-3x) =', answer: '12x', answerDisplay: '12x' },
    { prompt: '[[6x+8|3]] + [[7x+10|2]] =', answer: '(33x+46)/6', answerDisplay: '[[33x+46|6]]' },
    { prompt: '[[7|3]]y + (-[[5|4]]y) =', answer: '13/12y', answerDisplay: '[[13|12]]y', variable: 'y' },
    { prompt: '7x + 6 - 8x + 4 =', answer: '-x+10', answerDisplay: '-x + 10' },
    { prompt: '7x - 10 - 7x + 3 =', answer: '-7', answerDisplay: '-7' },
    // Row 5: A5 - E5
    { prompt: '(-2a) - (-10a) =', answer: '8a', answerDisplay: '8a', variable: 'a' },
    { prompt: '-4x + 3[15x - (11x + 6)] =', answer: '8x-18', answerDisplay: '8x - 18' },
    { prompt: '(5x + 8) + (4x - 1) =', answer: '9x+7', answerDisplay: '9x + 7' },
    { prompt: '-(11x - 1) =', answer: '-11x+1', answerDisplay: '-11x + 1' },
    { prompt: '(-[[7|6]]y) ÷ 4 =', answer: '-7/24y', answerDisplay: '-[[7|24]]y', variable: 'y' },
  ];

  const WORKSHEET_EXPR_GREEN = [
    // Row 1: A1 - E1
    { prompt: '-(-x + 2) =', answer: 'x-2', answerDisplay: 'x - 2' },
    { prompt: '(-x - 3)(-7) =', answer: '7x+21', answerDisplay: '7x + 21' },
    { prompt: '(x - 5) * 5 =', answer: '5x-25', answerDisplay: '5x - 25' },
    { prompt: '5y - (-8y) =', answer: '13y', answerDisplay: '13y', variable: 'y' },
    { prompt: '-4(x - 5) + 4(-7x - 5) =', answer: '-32x', answerDisplay: '-32x' },
    // Row 2: A2 - E2
    { prompt: '[[x-3|3]] - [[x+6|4]] =', answer: '(x-30)/12', answerDisplay: '[[x-30|12]]' },
    { prompt: '[[5|3]]x ÷ 2 =', answer: '5/6x', answerDisplay: '[[5|6]]x' },
    { prompt: '[[3|2]]y ÷ (-[[7|5]]) =', answer: '-15/14y', answerDisplay: '-[[15|14]]y', variable: 'y' },
    { prompt: '[[14|9]]b * 6 =', answer: '28/3b', answerDisplay: '[[28|3]]b', variable: 'b' },
    { prompt: '(-[[11|6]]x) - [[13|4]]x =', answer: '-61/12x', answerDisplay: '-[[61|12]]x' },
    // Row 3: A3 - E3
    { prompt: '8x - 6 - 2x + 6 =', answer: '6x', answerDisplay: '6x' },
    { prompt: '-(5x - 9) =', answer: '-5x+9', answerDisplay: '-5x + 9' },
    { prompt: '-2(-9x + 8) =', answer: '18x-16', answerDisplay: '18x - 16' },
    { prompt: '15x - 10 - 7(6x - 5) =', answer: '-27x+25', answerDisplay: '-27x + 25' },
    { prompt: '當 x = 5.1 時，代數式 2x - 3 的值 =', answer: '7.2', answerDisplay: '7.2' },
    // Row 4: A4 - E4
    { prompt: '4y ÷ (-9) =', answer: '-4/9y', answerDisplay: '-[[4|9]]y', variable: 'y' },
    { prompt: '6x * (-8) =', answer: '-48x', answerDisplay: '-48x' },
    { prompt: '3x - 6x =', answer: '-3x', answerDisplay: '-3x' },
    { prompt: '(-6x) * (-10) =', answer: '60x', answerDisplay: '60x' },
    { prompt: '3(-9x + 8) =', answer: '-27x+24', answerDisplay: '-27x + 24' },
    // Row 5: A5 - E5
    { prompt: '(x - 3) + (7 - 5x) =', answer: '-4x+4', answerDisplay: '-4x + 4' },
    { prompt: '-7(-5x + 4) - 11(2x - 3) =', answer: '13x+5', answerDisplay: '13x + 5' },
    { prompt: '當 x = 3 時，代數式 -6x 的值 =', answer: '-18', answerDisplay: '-18' },
    { prompt: '-10x - 4 - 7x - 3 =', answer: '-17x-7', answerDisplay: '-17x - 7' },
    { prompt: '9x - 2[14x - (20x - 1)] =', answer: '21x-2', answerDisplay: '21x - 2' },
  ];

  // ============================================================
  // 2. 共用數學工具與格式化函式
  // ============================================================
  let backupSeed = null;
  function randInt(min, max) {
    // A stalled random source must not leave either 5×5 board incomplete.
    const sample = backupSeed === null ? Math.random()
      : (backupSeed = (Math.imul(1664525, backupSeed) + 1013904223) >>> 0) / 4294967296;
    return Math.floor(sample * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[randInt(0, arr.length - 1)];
  }

  function pickNonZero(min, max) {
    if (min > 0 || max < 0) return randInt(min, max);
    const v = randInt(min, max - 1);
    return v < 0 ? v : v + 1;
  }

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
  }

  function reduceFrac(num, den) {
    if (den < 0) {
      num = -num;
      den = -den;
    }
    if (num === 0) return { num: 0, den: 1 };
    const g = gcd(num, den);
    return { num: num / g, den: den / g };
  }

  function formatFracAns(num, den) {
    const r = reduceFrac(num, den);
    if (r.den === 1) return { answer: `${r.num}`, display: `${r.num}` };
    if (r.num < 0) return { answer: `${r.num}/${r.den}`, display: `-[[${-r.num}|${r.den}]]` };
    return { answer: `${r.num}/${r.den}`, display: `[[${r.num}|${r.den}]]` };
  }

  function isNiceSolution(num, den, maxAbsNum = 20, maxDen = 6) {
    if (den === 0) return false;
    const r = reduceFrac(num, den);
    if (r.num === 0) return false;
    return r.den <= maxDen && Math.abs(r.num) <= maxAbsNum;
  }

  function formatSignedTerm(val, isFirst, suffix = '') {
    if (val === 0) return '';
    if (isFirst) {
      if (suffix && val === 1) return suffix;
      if (suffix && val === -1) return `-${suffix}`;
      return `${val}${suffix}`;
    }
    const sign = val > 0 ? ' + ' : ' - ';
    const abs = Math.abs(val);
    if (suffix && abs === 1) return `${sign}${suffix}`;
    return `${sign}${abs}${suffix}`;
  }

  function formatLinExpr(a, b, v = 'x') {
    if (a === 0) return `${b}`;
    return `${formatSignedTerm(a, true, v)}${formatSignedTerm(b, false)}`;
  }

  function formatParenTerm(k, inner, isFirst) {
    if (isFirst) {
      if (k === 1) return `(${inner})`;
      if (k === -1) return `-(${inner})`;
      return `${k}(${inner})`;
    }
    if (k === 1) return ` + (${inner})`;
    if (k === -1) return ` - (${inner})`;
    return k > 0 ? ` + ${k}(${inner})` : ` - ${-k}(${inner})`;
  }

  function formatBracketTerm(k, inner, isFirst) {
    if (isFirst) {
      if (k === 1) return `[${inner}]`;
      if (k === -1) return `-[${inner}]`;
      return `${k}[${inner}]`;
    }
    if (k === 1) return ` + [${inner}]`;
    if (k === -1) return ` - [${inner}]`;
    return k > 0 ? ` + ${k}[${inner}]` : ` - ${-k}[${inner}]`;
  }

  function formatFracCoeffX(num, den, isFirst = true) {
    const r = reduceFrac(num, den);
    const absNum = Math.abs(r.num);
    if (r.den === 1) return formatSignedTerm(r.num, isFirst, 'x');
    if (isFirst) {
      return `${r.num < 0 ? '-' : ''}[[${absNum}|${r.den}]]x`;
    }
    return `${r.num > 0 ? ' + ' : ' - '}[[${absNum}|${r.den}]]x`;
  }

  function formatFracConst(num, den, isFirst = true) {
    const r = reduceFrac(num, den);
    const absNum = Math.abs(r.num);
    if (r.den === 1) return formatSignedTerm(r.num, isFirst);
    if (isFirst) {
      return `${r.num < 0 ? '-' : ''}[[${absNum}|${r.den}]]`;
    }
    return `${r.num > 0 ? ' + ' : ' - '}[[${absNum}|${r.den}]]`;
  }

  function formatLinearAnswer(a, b, v = 'x') {
    if (a === 0) return { answer: `${b}`, display: `${b}` };
    let ans = '';
    let disp = '';
    if (a === 1) {
      ans = v;
      disp = v;
    } else if (a === -1) {
      ans = `-${v}`;
      disp = `-${v}`;
    } else {
      ans = `${a}${v}`;
      disp = `${a}${v}`;
    }
    if (b > 0) {
      ans += `+${b}`;
      disp += ` + ${b}`;
    } else if (b < 0) {
      ans += `${b}`;
      disp += ` - ${-b}`;
    }
    return { answer: ans, display: disp };
  }

  // ============================================================
  // 3. 康軒 3-2 一元一次方程式 6 級隨機出題器
  // ============================================================

  /**
   * Lv.1 一步驟等量加減法（康軒 3-2 主題 2 概念②）
   * 題型：x ± b = c、b + x = c、c = x ± b、c = b + x
   */
  function generateLv1AddSub() {
    for (let attempt = 0; attempt < 50; attempt++) {
      const b = pickNonZero(-18, 18);
      const x = randInt(-20, 20);
      const c = x + b;
      if (Math.abs(c) > 25) continue;

      const roll = Math.random();
      let prompt;
      if (roll < 0.4) {
        // x + b = c  or  x - |b| = c
        prompt = `解 x${formatSignedTerm(b, false)} = ${c}`;
      } else if (roll < 0.62) {
        // b + x = c  (e.g. -15 + x = -10)
        prompt = `解 ${b} + x = ${c}`;
      } else if (roll < 0.85) {
        // c = x + b  (e.g. 9 = x + 14)
        prompt = `解 ${c} = x${formatSignedTerm(b, false)}`;
      } else {
        // c = b + x
        prompt = `解 ${c} = ${b} + x`;
      }
      return {
        prompt,
        answer: `${x}`,
        answerDisplay: `x = ${x}`,
      };
    }
    return { prompt: '解 x - 3 = 9', answer: '12', answerDisplay: 'x = 12' };
  }

  /**
   * Lv.2 一步驟等量乘除法（康軒 3-2 主題 2 概念③）
   * 題型：ax = b、b = ax、±x/d = k、ax = ±p/q、±(p/q)x = k
   */
  function generateLv2MulDiv() {
    for (let attempt = 0; attempt < 60; attempt++) {
      const roll = Math.random();

      if (roll < 0.28) {
        // ax = b (整數解，如 3x = 15, -4x = 12)
        const a = pick([-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9]);
        const x = pickNonZero(-12, 12);
        const b = a * x;
        if (Math.abs(b) > 72) continue;
        return {
          prompt: `解 ${a}x = ${b}`,
          answer: `${x}`,
          answerDisplay: `x = ${x}`,
        };
      }

      if (roll < 0.44) {
        // ax = b (簡分數解，如 6x = 7, 8x = 4)
        const a = pick([-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9]);
        const b = pickNonZero(-15, 15);
        if (b % a === 0) continue;
        const f = formatFracAns(b, a);
        return {
          prompt: `解 ${a}x = ${b}`,
          answer: f.answer,
          answerDisplay: `x = ${f.display}`,
        };
      }

      if (roll < 0.68) {
        // ±x/d = k (如 x/2 = 9, x/3 = -18, -x/20 = -3)
        const d = pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20]);
        const neg = Math.random() < 0.4;
        const k = pick([-18, -15, -12, -10, -9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15]);
        if (Math.abs(d * k) > 100) continue;
        const sol = neg ? -d * k : d * k;
        return {
          prompt: `解 ${neg ? '-' : ''}[[x|${d}]] = ${k}`,
          answer: `${sol}`,
          answerDisplay: `x = ${sol}`,
        };
      }

      if (roll < 0.80) {
        // ax = ±p/q (如 -3x = -9/4)
        const a = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
        const q = pick([2, 3, 4, 5, 6]);
        const p = pickNonZero(-11, 11);
        if (gcd(p, q) !== 1) continue;
        const f = formatFracAns(p, a * q);
        return {
          prompt: `解 ${a}x = ${formatFracConst(p, q, true)}`,
          answer: f.answer,
          answerDisplay: `x = ${f.display}`,
        };
      }

      if (roll < 0.92) {
        // ±(p/q)x = k (如 3/4 x = 15, -2/5 x = 6)
        const q = pick([2, 3, 4, 5, 6]);
        const p = pick([2, 3, 4, 5, 7]);
        if (gcd(p, q) !== 1) continue;
        const neg = Math.random() < 0.4;
        let k;
        if (Math.random() < 0.6) {
          k = p * pick([-4, -3, -2, -1, 1, 2, 3, 4]);
          if (Math.abs(k) > 20) continue;
        } else {
          k = pickNonZero(-12, 12);
        }
        const f = formatFracAns(neg ? -k * q : k * q, p);
        return {
          prompt: `解 ${neg ? '-' : ''}[[${p}|${q}]]x = ${k}`,
          answer: f.answer,
          answerDisplay: `x = ${f.display}`,
        };
      }

      // b = ax (反側書寫)
      const a = pick([-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9]);
      const x = pickNonZero(-10, 10);
      const b = a * x;
      if (Math.abs(b) > 60) continue;
      return {
        prompt: `解 ${b} = ${a}x`,
        answer: `${x}`,
        answerDisplay: `x = ${x}`,
      };
    }
    return { prompt: '解 3x = 15', answer: '5', answerDisplay: 'x = 5' };
  }

  /**
   * Lv.3 兩步驟方程式（康軒 3-2 主題 2 概念④ 第 1～10 題）
   * 題型：ax + b = c、b + ax = c、c = ax + b、ax = cx + d、ax + b = cx、b - x = c
   */
  function generateLv3TwoStep() {
    for (let attempt = 0; attempt < 80; attempt++) {
      const roll = Math.random();

      if (roll < 0.60) {
        // ax + b = c / b + ax = c / c = ax + b
        const a = pick([-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9]);
        const b = pickNonZero(-15, 15);
        let c;
        if (Math.random() < 0.7) {
          const x = pickNonZero(-9, 9);
          c = a * x + b;
          if (Math.abs(c) > 40) continue;
        } else {
          c = randInt(-15, 15);
          if (c === b || (c - b) % a === 0) continue;
        }
        const f = formatFracAns(c - b, a);
        let prompt;
        if (roll < 0.30) {
          prompt = `解 ${formatLinExpr(a, b)} = ${c}`;
        } else if (roll < 0.45) {
          prompt = `解 ${b}${formatSignedTerm(a, false, 'x')} = ${c}`;
        } else {
          prompt = `解 ${c} = ${formatLinExpr(a, b)}`;
        }
        return { prompt, answer: f.answer, answerDisplay: `x = ${f.display}` };
      }

      if (roll < 0.85) {
        // ax = cx + d (如 7x = -5x - 36, -10x = -16x - 6, 11x = -8x + 57)
        const a = pick([-17, -15, -13, -11, -10, -9, -7, -5, -3, 3, 5, 7, 9, 11, 13, 15, 17]);
        const c = pick([-16, -14, -12, -10, -8, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8, 10, 12, 14]);
        const diff = a - c;
        if (Math.abs(diff) < 2) continue;
        let d;
        if (Math.random() < 0.75) {
          const x = pickNonZero(-8, 8);
          d = diff * x;
          if (d === 0 || Math.abs(d) > 60) continue;
        } else {
          d = pickNonZero(-20, 20);
          if (d % diff === 0) continue;
        }
        const f = formatFracAns(d, diff);
        return {
          prompt: `解 ${a}x = ${formatLinExpr(c, d)}`,
          answer: f.answer,
          answerDisplay: `x = ${f.display}`,
        };
      }

      if (roll < 0.94) {
        // ax + b = cx
        const a = pick([-12, -10, -8, -7, -5, -4, -3, -2, 2, 3, 4, 5, 7, 8, 10, 12]);
        const c = pick([-11, -9, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 9, 11]);
        const diff = a - c;
        if (Math.abs(diff) < 2) continue;
        const x = pickNonZero(-8, 8);
        const b = -diff * x;
        if (b === 0 || Math.abs(b) > 45) continue;
        return {
          prompt: `解 ${formatLinExpr(a, b)} = ${c}x`,
          answer: `${x}`,
          answerDisplay: `x = ${x}`,
        };
      }

      // b - x = c (兩步驟：移項 + 變號)
      const b = pickNonZero(-15, 15);
      const x = pickNonZero(-15, 15);
      const c = b - x;
      if (Math.abs(c) > 25) continue;
      return {
        prompt: Math.random() < 0.7 ? `解 ${b} - x = ${c}` : `解 ${c} = ${b} - x`,
        answer: `${x}`,
        answerDisplay: `x = ${x}`,
      };
    }
    return { prompt: '解 3x - 14 = 7', answer: '7', answerDisplay: 'x = 7' };
  }

  /**
   * Lv.4 三步驟方程式（康軒 3-2 主題 2 概念④ 第 11～16 題）
   * 題型：ax + b = cx + d、b + ax = cx + d、ax + b = d + cx、ax + b + cx = d
   */
  function generateLv4ThreeStep() {
    for (let attempt = 0; attempt < 80; attempt++) {
      const roll = Math.random();

      if (roll < 0.80) {
        // ax + b = cx + d (雙邊皆含 x 項與常數項)
        const a = pick([-12, -11, -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
        const c = pick([-12, -11, -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
        if (a === c) continue;
        const b = pickNonZero(-16, 16);
        let d;
        if (Math.random() < 0.65) {
          const x = pickNonZero(-10, 10);
          d = (a - c) * x + b;
          if (d === 0 || d === b || Math.abs(d) > 35) continue;
        } else {
          d = pickNonZero(-18, 18);
          if (d === b || (d - b) % (a - c) === 0) continue;
          if (!isNiceSolution(d - b, a - c, 25, 10)) continue;
        }
        const f = formatFracAns(d - b, a - c);
        let prompt;
        if (roll < 0.55) {
          prompt = `解 ${formatLinExpr(a, b)} = ${formatLinExpr(c, d)}`;
        } else if (roll < 0.68) {
          prompt = `解 ${b}${formatSignedTerm(a, false, 'x')} = ${formatLinExpr(c, d)}`;
        } else {
          prompt = `解 ${formatLinExpr(a, b)} = ${d}${formatSignedTerm(c, false, 'x')}`;
        }
        return { prompt, answer: f.answer, answerDisplay: `x = ${f.display}` };
      }

      // ax + b + cx = d (同側合併同類項 + 移項 + 除係數)
      const a = pick([-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8]);
      const c = pick([-8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8]);
      const sumA = a + c;
      if (Math.abs(sumA) < 2) continue;
      const b = pickNonZero(-12, 12);
      let d;
      if (Math.random() < 0.65) {
        const x = pickNonZero(-8, 8);
        d = sumA * x + b;
        if (Math.abs(d) > 35) continue;
      } else {
        d = pickNonZero(-18, 18);
        if (d === b || (d - b) % sumA === 0) continue;
      }
      const f = formatFracAns(d - b, sumA);
      return {
        prompt: `解 ${formatSignedTerm(a, true, 'x')}${formatSignedTerm(b, false)}${formatSignedTerm(c, false, 'x')} = ${d}`,
        answer: f.answer,
        answerDisplay: `x = ${f.display}`,
      };
    }
    return { prompt: '解 12x + 3 = 15x + 9', answer: '-2', answerDisplay: 'x = -2' };
  }

  /**
   * Lv.5 綜合型（康軒 3-2 主題 2 概念⑤：括號與多層次運算）
   * 題型：
   *   A. k(ax + b) = cx + d
   *   B. m + k(ax + b) = cx + d
   *   C. k1(a1x + b1) + k2(a2x + b2) = d
   *   D. k1(a1x + b1) = k2(a2x + b2)
   *   E. 含中括號 k[ax - (bx + c)] = d 或 m/mx + k[ax - (bx + c)] = rx + d
   */
  function generateLv5Comprehensive() {
    for (let attempt = 0; attempt < 120; attempt++) {
      const roll = Math.random();

      if (roll < 0.25) {
        // A. k(ax + b) = cx + d
        const k = pick([-7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
        const a = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
        const b = pickNonZero(-8, 8);
        const c = pick([-9, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 9]);
        const netA = k * a - c;
        if (netA === 0) continue;
        let d;
        if (Math.random() < 0.72) {
          const x = pickNonZero(-10, 10);
          d = netA * x + k * b;
          if (d === 0 || Math.abs(d) > 35) continue;
        } else {
          d = pickNonZero(-25, 25);
          if (!isNiceSolution(d - k * b, netA, 18, 6)) continue;
        }
        const f = formatFracAns(d - k * b, netA);
        return {
          prompt: `解 ${formatParenTerm(k, formatLinExpr(a, b), true)} = ${formatLinExpr(c, d)}`,
          answer: f.answer,
          answerDisplay: `x = ${f.display}`,
        };
      }

      if (roll < 0.45) {
        // B. m + k(ax + b) = cx + d (如 -7 + 4(-2x + 1) = -11x - 6)
        const m = pickNonZero(-12, 12);
        const k = pick([-5, -4, -3, -2, 2, 3, 4, 5]);
        const a = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
        const b = pickNonZero(-6, 6);
        const c = pick([-11, -9, -7, -5, -3, -2, 2, 3, 5, 7, 9, 11]);
        const netA = k * a - c;
        if (netA === 0) continue;
        let d;
        if (Math.random() < 0.72) {
          const x = pickNonZero(-8, 8);
          d = netA * x + m + k * b;
          if (d === 0 || Math.abs(d) > 30) continue;
        } else {
          d = pickNonZero(-20, 20);
          if (!isNiceSolution(d - m - k * b, netA, 18, 6)) continue;
        }
        const f = formatFracAns(d - m - k * b, netA);
        return {
          prompt: `解 ${m}${formatParenTerm(k, formatLinExpr(a, b), false)} = ${formatLinExpr(c, d)}`,
          answer: f.answer,
          answerDisplay: `x = ${f.display}`,
        };
      }

      if (roll < 0.70) {
        // C. k1(a1x + b1) + k2(a2x + b2) = d
        const k1 = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
        const k2 = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
        const a1 = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
        const a2 = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
        const b1 = pickNonZero(-7, 7);
        const b2 = pickNonZero(-7, 7);
        const netA = k1 * a1 + k2 * a2;
        const netB = k1 * b1 + k2 * b2;
        if (netA === 0) continue;
        let d;
        if (Math.random() < 0.72) {
          const x = pickNonZero(-10, 10);
          d = netA * x + netB;
          if (Math.abs(d) > 35) continue;
        } else {
          d = randInt(-25, 25);
          if (!isNiceSolution(d - netB, netA, 18, 6)) continue;
        }
        const f = formatFracAns(d - netB, netA);
        return {
          prompt: `解 ${formatParenTerm(k1, formatLinExpr(a1, b1), true)}${formatParenTerm(k2, formatLinExpr(a2, b2), false)} = ${d}`,
          answer: f.answer,
          answerDisplay: `x = ${f.display}`,
        };
      }

      if (roll < 0.80) {
        // D. k1(a1x + b1) = k2(a2x + b2)
        const k1 = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
        const k2 = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
        const a1 = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
        const a2 = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
        const b1 = pickNonZero(-7, 7);
        const b2 = pickNonZero(-7, 7);
        const netA = k1 * a1 - k2 * a2;
        const netRhs = k2 * b2 - k1 * b1;
        if (netA === 0 || !isNiceSolution(netRhs, netA, 15, 6)) continue;
        const f = formatFracAns(netRhs, netA);
        return {
          prompt: `解 ${formatParenTerm(k1, formatLinExpr(a1, b1), true)} = ${formatParenTerm(k2, formatLinExpr(a2, b2), true)}`,
          answer: f.answer,
          answerDisplay: `x = ${f.display}`,
        };
      }

      // E. Nested brackets [ ... ( ... ) ] (如 8[2x - (-4x - 1)] = 56, -4 + 3[15x - (11x + 5)] = 2x - 5)
      if (Math.random() < 0.5) {
        const k = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
        const a = pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
        const b = pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
        if (a === b) continue;
        const c = pickNonZero(-8, 8);
        const netA = k * (a - b);
        const netB = -k * c;
        let d;
        if (Math.random() < 0.72) {
          const x = pickNonZero(-6, 6);
          d = netA * x + netB;
          if (Math.abs(d) > 60) continue;
        } else {
          d = randInt(-30, 30);
          if (!isNiceSolution(d - netB, netA, 15, 5)) continue;
        }
        const f = formatFracAns(d - netB, netA);
        const inner = `${formatSignedTerm(a, true, 'x')} - (${formatLinExpr(b, c)})`;
        return {
          prompt: `解 ${formatBracketTerm(k, inner, true)} = ${d}`,
          answer: f.answer,
          answerDisplay: `x = ${f.display}`,
        };
      } else {
        const k = pick([-4, -3, -2, 2, 3, 4]);
        const a = pick([-6, -5, -4, -3, 2, 3, 4, 5, 6]);
        const b = pick([-5, -4, -3, -2, 2, 3, 4, 5]);
        if (a === b) continue;
        const c = pickNonZero(-6, 6);
        const r = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
        const inner = `${formatSignedTerm(a, true, 'x')} - (${formatLinExpr(b, c)})`;

        if (Math.random() < 0.5) {
          // m + k[ax - (bx + c)] = rx + d
          const m = pickNonZero(-8, 8);
          const netA = k * (a - b) - r;
          if (netA === 0) continue;
          let d;
          if (Math.random() < 0.65) {
            const x = pickNonZero(-6, 6);
            d = netA * x + m - k * c;
            if (d === 0 || Math.abs(d) > 25) continue;
          } else {
            d = pickNonZero(-20, 20);
            if (!isNiceSolution(d - m + k * c, netA, 15, 5)) continue;
          }
          const f = formatFracAns(d - m + k * c, netA);
          return {
            prompt: `解 ${m}${formatBracketTerm(k, inner, false)} = ${formatLinExpr(r, d)}`,
            answer: f.answer,
            answerDisplay: `x = ${f.display}`,
          };
        } else {
          // mx + k[ax - (bx + c)] = rx + d
          const m = pick([-3, -2, -1, 1, 2, 3]);
          const netA = m + k * (a - b) - r;
          if (netA === 0) continue;
          let d;
          if (Math.random() < 0.65) {
            const x = pickNonZero(-6, 6);
            d = netA * x - k * c;
            if (d === 0 || Math.abs(d) > 25) continue;
          } else {
            d = pickNonZero(-20, 20);
            if (!isNiceSolution(d + k * c, netA, 15, 5)) continue;
          }
          const f = formatFracAns(d + k * c, netA);
          return {
            prompt: `解 ${formatSignedTerm(m, true, 'x')}${formatBracketTerm(k, inner, false)} = ${formatLinExpr(r, d)}`,
            answer: f.answer,
            answerDisplay: `x = ${f.display}`,
          };
        }
      }
    }
    return { prompt: '解 5(3x + 1) = 2x + 18', answer: '1', answerDisplay: 'x = 1' };
  }

  /**
   * Lv.6 分數型方程式（康軒 3-2 主題 2 概念⑥）
   * 題型：
   *   A. ±(p/q)x + b = c
   *   B. (p1/q1)x = (p2/q2)x + d  或  (p1/q1)x + b = cx + (p2/q2)
   *   C. (a1x + b1)/d1 ± (a2x + b2)/d2 = k
   *   D. ±(a1x)/d1 = k ± (a2x + b2)/d2
   *   E. ±(1/d1)(a1x + b1) ± (1/d2)(a2x + b2) = k
   */
  function generateLv6Fraction() {
    const denPairs = [
      [2, 3], [3, 2], [2, 5], [5, 2], [3, 4], [4, 3],
      [3, 5], [5, 3], [3, 6], [6, 3], [3, 9], [9, 3],
      [4, 6], [6, 4], [2, 4], [4, 2], [2, 6], [6, 2],
      [4, 8], [8, 4],
    ];

    for (let attempt = 0; attempt < 150; attempt++) {
      const roll = Math.random();

      if (roll < 0.20) {
        // A. ±(p/q)x + b = c (如 -3/2 x - 6 = -18)
        const q = pick([2, 3, 4, 5, 6]);
        const p = pick([-7, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 7]);
        if (gcd(p, q) !== 1) continue;
        const b = pickNonZero(-12, 12);
        let c;
        if (Math.random() < 0.7) {
          const t = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
          const x = q * t;
          c = p * t + b;
          if (c === b || Math.abs(c) > 25) continue;
          return {
            prompt: `解 ${formatFracCoeffX(p, q, true)}${formatSignedTerm(b, false)} = ${c}`,
            answer: `${x}`,
            answerDisplay: `x = ${x}`,
          };
        } else {
          c = randInt(-18, 18);
          if (c === b || !isNiceSolution((c - b) * q, p, 24, 6)) continue;
          const f = formatFracAns((c - b) * q, p);
          return {
            prompt: `解 ${formatFracCoeffX(p, q, true)}${formatSignedTerm(b, false)} = ${c}`,
            answer: f.answer,
            answerDisplay: `x = ${f.display}`,
          };
        }
      }

      if (roll < 0.40) {
        // B. 兩側分數係數 (如 4/3 x = 3/2 x - 11  或  15/4 x - 18 = 9x - 9/4)
        if (Math.random() < 0.55) {
          const [q1, q2] = pick([[2, 3], [3, 2], [3, 4], [4, 3], [2, 5], [5, 2], [3, 5], [5, 3], [4, 5], [5, 4]]);
          const p1 = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
          const p2 = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
          if (gcd(p1, q1) !== 1 || gcd(p2, q2) !== 1) continue;
          const L = lcm(q1, q2);
          const netA = p1 * (L / q1) - p2 * (L / q2);
          if (netA === 0) continue;
          const d = pickNonZero(-15, 15);
          const r = reduceFrac(d * L, netA);
          if (r.num === 0) continue;
          const ok = (r.den === 1 && Math.abs(r.num) <= 45) || (r.den <= 6 && Math.abs(r.num) <= 25);
          if (!ok) continue;
          const f = formatFracAns(d * L, netA);
          return {
            prompt: `解 ${formatFracCoeffX(p1, q1, true)} = ${formatFracCoeffX(p2, q2, true)}${formatSignedTerm(d, false)}`,
            answer: f.answer,
            answerDisplay: `x = ${f.display}`,
          };
        } else {
          // (p1/q)x + b = cx + (p2/q)
          const q = pick([2, 3, 4, 5, 6]);
          const p1 = pick([-7, -5, -3, -1, 1, 3, 5, 7, 9]);
          if (gcd(p1, q) !== 1) continue;
          const c = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
          const x = pickNonZero(-6, 6);
          const p2Base = ((p1 * x) % q + q) % q;
          if (p2Base === 0 || gcd(p2Base, q) !== 1) continue;
          const p2 = p2Base + q * pick([-2, -1, 0, 1]);
          if (p2 === 0 || Math.abs(p2) > 11 || gcd(p2, q) !== 1) continue;
          const b = (p2 - (p1 - c * q) * x) / q;
          if (!Number.isInteger(b) || b === 0 || Math.abs(b) > 20) continue;
          return {
            prompt: `解 ${formatFracCoeffX(p1, q, true)}${formatSignedTerm(b, false)} = ${formatSignedTerm(c, true, 'x')}${formatFracConst(p2, q, false)}`,
            answer: `${x}`,
            answerDisplay: `x = ${x}`,
          };
        }
      }

      if (roll < 0.70) {
        // C. (a1x + b1)/d1 ± (a2x + b2)/d2 = k (如 (x - 15)/9 + (3x - 10)/3 = 5)
        const [d1, d2] = pick(denPairs);
        const op = pick([1, -1]);
        const a1 = pick([-3, -2, -1, 1, 2, 3]);
        const a2 = pick([-3, -2, -1, 1, 2, 3]);
        const b1 = pickNonZero(-9, 9);
        const b2 = pickNonZero(-9, 9);
        if ((a1 % d1 === 0 && b1 % d1 === 0) || (a2 % d2 === 0 && b2 % d2 === 0)) continue;
        const L = lcm(d1, d2);
        const m1 = L / d1;
        const m2 = L / d2;
        const netA = m1 * a1 + op * m2 * a2;
        const netB = m1 * b1 + op * m2 * b2;
        if (netA === 0) continue;
        const k = randInt(-8, 8);
        const rhs = k * L - netB;
        if (!isNiceSolution(rhs, netA, 20, 6)) continue;
        const f = formatFracAns(rhs, netA);
        return {
          prompt: `解 [[${formatLinExpr(a1, b1)}|${d1}]] ${op > 0 ? '+' : '-'} [[${formatLinExpr(a2, b2)}|${d2}]] = ${k}`,
          answer: f.answer,
          answerDisplay: `x = ${f.display}`,
        };
      }

      if (roll < 0.85) {
        // D. ±(a1x)/d1 = k ± (a2x + b2)/d2 (如 -2x/5 = 2 + (5 + x)/4)
        const [d1, d2] = pick(denPairs);
        const s1 = pick([-1, 1]);
        const a1 = pick([1, 2, 3, 5]);
        if (gcd(a1, d1) !== 1) continue;
        const op = pick([-1, 1]);
        const a2 = pick([-3, -2, -1, 1, 2, 3]);
        const b2 = pickNonZero(-8, 8);
        if (a2 % d2 === 0 && b2 % d2 === 0) continue;
        const L = lcm(d1, d2);
        const m1 = L / d1;
        const m2 = L / d2;
        const netA = s1 * m1 * a1 - op * m2 * a2;
        if (netA === 0) continue;
        const k = pickNonZero(-6, 6);
        const rhs = k * L + op * m2 * b2;
        if (!isNiceSolution(rhs, netA, 25, 6)) continue;
        const f = formatFracAns(rhs, netA);
        const lhsNum = a1 === 1 ? 'x' : `${a1}x`;
        return {
          prompt: `解 ${s1 < 0 ? '-' : ''}[[${lhsNum}|${d1}]] = ${k} ${op > 0 ? '+' : '-'} [[${formatLinExpr(a2, b2)}|${d2}]]`,
          answer: f.answer,
          answerDisplay: `x = ${f.display}`,
        };
      }

      // E. ±(1/d1)(a1x + b1) ± (1/d2)(a2x + b2) = k (如 1/5(x + 3) - 1/2(x - 4) = 8)
      const [d1, d2] = pick([[2, 3], [3, 2], [2, 5], [5, 2], [3, 4], [4, 3], [3, 5], [5, 3], [2, 4], [4, 2]]);
      const s1 = pick([-1, 1]);
      const s2 = pick([-1, 1]);
      const a1 = pick([1, 2, 3]);
      const a2 = pick([1, 2, 3]);
      const b1 = pickNonZero(-7, 7);
      const b2 = pickNonZero(-7, 7);
      const L = lcm(d1, d2);
      const m1 = L / d1;
      const m2 = L / d2;
      const netA = s1 * m1 * a1 + s2 * m2 * a2;
      const netB = s1 * m1 * b1 + s2 * m2 * b2;
      if (netA === 0) continue;
      const k = randInt(-10, 10);
      const rhs = k * L - netB;
      if (!isNiceSolution(rhs, netA, 20, 6)) continue;
      const f = formatFracAns(rhs, netA);
      return {
        prompt: `解 ${s1 < 0 ? '-' : ''}[[1|${d1}]](${formatLinExpr(a1, b1)}) ${s2 > 0 ? '+' : '-'} [[1|${d2}]](${formatLinExpr(a2, b2)}) = ${k}`,
        answer: f.answer,
        answerDisplay: `x = ${f.display}`,
      };
    }
    return { prompt: '解 -[[3|2]]x - 6 = -18', answer: '8', answerDisplay: 'x = 8' };
  }

  // ============================================================
  // 4. 一元一次式隨機出題器（維持原樣）
  // ============================================================
  function generateRandomExpression() {
    const type = randInt(1, 5);
    if (type === 1) {
      // k(ax + b)
      const k = pick([-7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
      const a = pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]);
      const b = randInt(-9, 9) || 3;
      const f = formatLinearAnswer(k * a, k * b, 'x');
      return {
        prompt: `${k}(${formatSignedTerm(a, true, 'x')}${formatSignedTerm(b, false)}) =`,
        answer: f.answer,
        answerDisplay: f.display,
      };
    }
    if (type === 2) {
      // k1(a1x + b1) + k2(a2x + b2)
      const k1 = pick([-5, -4, -3, -2, 2, 3, 4, 5]);
      const k2 = pick([-5, -4, -3, -2, 2, 3, 4, 5]);
      const a1 = pick([-4, -3, -2, 1, 2, 3, 4]);
      const b1 = randInt(-7, 7) || 2;
      const a2 = pick([-4, -3, -2, 1, 2, 3, 4]);
      const b2 = randInt(-7, 7) || -3;
      const f = formatLinearAnswer(k1 * a1 + k2 * a2, k1 * b1 + k2 * b2, 'x');
      const k2Str = k2 > 0 ? `+ ${k2}` : `- ${-k2}`;
      return {
        prompt: `${k1}(${formatSignedTerm(a1, true, 'x')}${formatSignedTerm(b1, false)}) ${k2Str}(${formatSignedTerm(a2, true, 'x')}${formatSignedTerm(b2, false)}) =`,
        answer: f.answer,
        answerDisplay: f.display,
      };
    }
    if (type === 3) {
      // ax + b + cx + d
      const a = pick([-9, -7, -5, -3, 2, 4, 6, 8, 9]);
      const b = randInt(-10, 10) || 4;
      const c = pick([-8, -6, -4, -2, 3, 5, 7]);
      const d = randInt(-10, 10) || -3;
      const f = formatLinearAnswer(a + c, b + d, 'x');
      return {
        prompt: `${formatSignedTerm(a, true, 'x')}${formatSignedTerm(b, false)}${formatSignedTerm(c, false, 'x')}${formatSignedTerm(d, false)} =`,
        answer: f.answer,
        answerDisplay: f.display,
      };
    }
    if (type === 4) {
      // Value substitution: 當 x = v 時，代數式 ax + b 的值
      const v = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
      const a = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
      const b = randInt(-11, 11) || -5;
      const val = a * v + b;
      return {
        prompt: `當 x = ${v} 時，${formatSignedTerm(a, true, 'x')}${formatSignedTerm(b, false)} 的值 =`,
        answer: `${val}`,
        answerDisplay: `${val}`,
      };
    }
    // Monomial multiply / divide: (-a y) ÷ b or a x * (-b)
    const v = pick(['x', 'y']);
    if (Math.random() < 0.5) {
      const a = pick([-9, -8, -7, -6, -4, 3, 5, 6, 7, 8]);
      const b = pick([-9, -8, -6, -5, -4, -3, 4, 5, 6, 7]);
      const prod = a * b;
      const aStr = a < 0 ? `(${a}${v})` : `${a}${v}`;
      const bStr = b < 0 ? `(${b})` : `${b}`;
      return {
        prompt: `${aStr} * ${bStr} =`,
        answer: `${prod}${v}`,
        answerDisplay: `${prod}${v}`,
        variable: v,
      };
    } else {
      const a = pick([-12, -10, -9, -7, -5, 4, 6, 8, 9, 10]);
      const b = pick([-8, -6, -4, -3, 3, 4, 6, 8]);
      const f = formatFracAns(a, b);
      const coefficient = Math.abs(a) === Math.abs(b) ? (a === b ? '' : '-') : null;
      const aStr = a < 0 ? `(${a}${v})` : `${a}${v}`;
      const bStr = b < 0 ? `(${b})` : `${b}`;
      return {
        prompt: `${aStr} ÷ ${bStr} =`,
        answer: `${coefficient ?? f.answer}${v}`,
        answerDisplay: `${coefficient ?? f.display}${v}`,
        variable: v,
      };
    }
  }

  function generateUniqueList(generatorFn, count) {
    const seen = new Set();
    const list = [];
    let duplicates = 0;
    try {
      while (list.length < count) {
        const item = generatorFn();
        if (seen.has(item.prompt)) {
          if (++duplicates === 100) backupSeed = 1;
          if (duplicates > 3000) throw new Error('無法產生足夠的不重複題目');
          continue;
        }
        seen.add(item.prompt);
        list.push(item);
      }
      return list;
    } finally {
      backupSeed = null;
    }
  }

  const EQ_GENERATORS = {
    eq_lv1_addsub: generateLv1AddSub,
    eq_lv2_muldiv: generateLv2MulDiv,
    eq_lv3_two_step: generateLv3TwoStep,
    eq_lv4_three_step: generateLv4ThreeStep,
    eq_lv5_comprehensive: generateLv5Comprehensive,
    eq_lv6_fraction: generateLv6Fraction,
  };

  // ============================================================
  // 5. 題庫目錄（康軒 3-2 方程式 6 級 + 原 3-1 一元一次式）
  // ============================================================
  const DECK_CATALOG = {
    eq_lv1_addsub: {
      id: 'eq_lv1_addsub',
      name: 'Lv.1 一步驟等量加減法',
      shortName: 'Lv.1 等量加減',
      level: 1,
      group: 'equation',
      mode: 'equation',
      defaultUseDice: true,
      description:
        '依康軒 3-2 概念②：運用等量加、減法一步解出 x（如 x − 3 = 9、9 = x + 14、−15 + x = −10），每局隨機生成 50 題。',
    },
    eq_lv2_muldiv: {
      id: 'eq_lv2_muldiv',
      name: 'Lv.2 一步驟等量乘除法',
      shortName: 'Lv.2 等量乘除',
      level: 2,
      group: 'equation',
      mode: 'equation',
      defaultUseDice: true,
      description:
        '依康軒 3-2 概念③：運用等量乘、除法一步解出 x（如 3x = 15、−4x = 12、x/3 = −18、−3x = −9/4），每局隨機生成 50 題。',
    },
    eq_lv3_two_step: {
      id: 'eq_lv3_two_step',
      name: 'Lv.3 兩步驟方程式',
      shortName: 'Lv.3 兩步驟',
      level: 3,
      group: 'equation',
      mode: 'equation',
      defaultUseDice: true,
      description:
        '依康軒 3-2 概念④前半：先移項再化簡係數之兩步驟方程式（如 3x − 14 = 7、7x = −5x − 36），每局隨機生成 50 題。',
    },
    eq_lv4_three_step: {
      id: 'eq_lv4_three_step',
      name: 'Lv.4 三步驟方程式',
      shortName: 'Lv.4 三步驟',
      level: 4,
      group: 'equation',
      mode: 'equation',
      defaultUseDice: true,
      description:
        '依康軒 3-2 概念④後半：等號兩側皆含未知數與常數項（如 12x + 3 = 15x + 9、−4x − 9 = 2x + 15），每局隨機生成 50 題。',
    },
    eq_lv5_comprehensive: {
      id: 'eq_lv5_comprehensive',
      name: 'Lv.5 綜合型（括號與多層次）',
      shortName: 'Lv.5 綜合型',
      level: 5,
      group: 'equation',
      mode: 'equation',
      defaultUseDice: true,
      description:
        '依康軒 3-2 概念⑤：含單括號、雙括號與中括號之綜合運算（如 5(3x + 1) = 2x + 18、8[2x − (−4x − 1)] = 56），每局隨機生成 50 題。',
    },
    eq_lv6_fraction: {
      id: 'eq_lv6_fraction',
      name: 'Lv.6 分數型方程式',
      shortName: 'Lv.6 分數型',
      level: 6,
      group: 'equation',
      mode: 'equation',
      defaultUseDice: true,
      description:
        '依康軒 3-2 概念⑥：含分數係數、分子一次式與分數括號之方程式（如 (x − 15)/9 + (3x − 10)/3 = 5），每局隨機生成 50 題。',
    },
    worksheet_expressions: {
      id: 'worksheet_expressions',
      name: '一元一次式（學習單原題）',
      shortName: '一元一次式',
      group: 'expression',
      mode: 'expression',
      defaultUseDice: false,
      description: '收錄學習單紅綠雙方各 25 題一元一次式化簡與求值（採用修訂版題庫）。',
    },
    random_expressions: {
      id: 'random_expressions',
      name: '一元一次式（隨機出題）',
      shortName: '隨機一次式',
      group: 'expression',
      mode: 'expression',
      defaultUseDice: false,
      description: '每局自動生成 50 道全新一元一次式化簡與代值題目，無限對戰！',
    },
  };

  function createMatchBoards(deckId) {
    const meta = DECK_CATALOG[deckId] || DECK_CATALOG.eq_lv1_addsub;

    if (EQ_GENERATORS[meta.id]) {
      const all = generateUniqueList(EQ_GENERATORS[meta.id], 50);
      return {
        meta,
        red: makeGrid(all.slice(0, 25), 'equation'),
        green: makeGrid(all.slice(25, 50), 'equation'),
      };
    }

    if (meta.id === 'worksheet_expressions') {
      return {
        meta,
        red: makeGrid(WORKSHEET_EXPR_RED, 'expression'),
        green: makeGrid(WORKSHEET_EXPR_GREEN, 'expression'),
      };
    }

    const all = generateUniqueList(generateRandomExpression, 50);
    return {
      meta,
      red: makeGrid(all.slice(0, 25), 'expression'),
      green: makeGrid(all.slice(25, 50), 'expression'),
    };
  }

  /**
   * Troop templates per player (13 troops total).
   * - With dice D (Equations): [D, 4, 3, 3, 2, 2, 2, 1, 1, 1, 1, 1, 1]
   * - Without dice D (Expressions): [4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 1, 1, 1]
   */
  function createTroopTemplate(useDice) {
    const base = useDice
      ? [
          { id: 't0', label: 'D', isDice: true, value: null },
          { id: 't1', label: '4', isDice: false, value: 4 },
        ]
      : [
          { id: 't0', label: '4', isDice: false, value: 4 },
          { id: 't1', label: '4', isDice: false, value: 4 },
        ];

    const rest = [3, 3, 2, 2, 2, 1, 1, 1, 1, 1, 1].map((v, idx) => ({
      id: `t${idx + 2}`,
      label: String(v),
      isDice: false,
      value: v,
    }));

    return [...base, ...rest];
  }

  return {
    COLS,
    ROWS,
    DECK_CATALOG,
    createMatchBoards,
    createTroopTemplate,
  };
});
