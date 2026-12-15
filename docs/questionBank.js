/**
 * Question Bank for 兩軍交戰 (Two Armies Battle)
 * Includes:
 *   1. worksheet_equations   — 學習單「一元一次方程式」原題（紅軍25題 + 綠軍25題）
 *   2. worksheet_expressions — 學習單「一元一次式」原題（紅軍25題 + 綠軍25題，採用修訂版-2）
 *   3. random_equations      — 隨機生成一元一次方程式（無限對戰）
 *   4. random_expressions    — 隨機生成一元一次式（無限對戰）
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
// 1. 學習單原題：一元一次方程式（彰化縣二林國中 蔡慶鴻 設計）
// ============================================================
const WORKSHEET_EQ_RED = [
  // Row 1: A1 - E1
  { prompt: '解 [[x|8]] = -3', answer: '-24', answerDisplay: 'x = -24' },
  { prompt: '解 -7x - 16 = -10x - 6', answer: '10/3', answerDisplay: 'x = [[10|3]]' },
  { prompt: '解 14 = -3x + 4', answer: '-10/3', answerDisplay: 'x = -[[10|3]]' },
  { prompt: '解 8x + 3 = 5x + 9', answer: '2', answerDisplay: 'x = 2' },
  { prompt: '解 -9x + 9 = -3', answer: '4/3', answerDisplay: 'x = [[4|3]]' },
  // Row 2: A2 - E2
  { prompt: '解 2x - 7 = -5x + 14', answer: '3', answerDisplay: 'x = 3' },
  { prompt: '解 8 = 3x + 1', answer: '7/3', answerDisplay: 'x = [[7|3]]' },
  { prompt: '解 -9x - 9 = -1', answer: '-8/9', answerDisplay: 'x = -[[8|9]]' },
  { prompt: '解 3x = 7x - 40', answer: '10', answerDisplay: 'x = 10' },
  { prompt: '解 6 + 3x = 7', answer: '1/3', answerDisplay: 'x = [[1|3]]' },
  // Row 3: A3 - E3
  { prompt: '解 [[x|3]] = -18', answer: '-54', answerDisplay: 'x = -54' },
  { prompt: '解 x + 13 = -9', answer: '-22', answerDisplay: 'x = -22' },
  { prompt: '解 8 + 3x = 11', answer: '1', answerDisplay: 'x = 1' },
  { prompt: '解 5x - 3 = x + 4', answer: '7/4', answerDisplay: 'x = [[7|4]]' },
  { prompt: '解 -3x = 7x + 7', answer: '-7/10', answerDisplay: 'x = -[[7|10]]' },
  // Row 4: A4 - E4
  { prompt: '解 5x - 6 = 12', answer: '18/5', answerDisplay: 'x = [[18|5]]' },
  { prompt: '解 5 = 5x - 1', answer: '6/5', answerDisplay: 'x = [[6|5]]' },
  { prompt: '解 9x - 5 = -2', answer: '1/3', answerDisplay: 'x = [[1|3]]' },
  { prompt: '解 4x = [[1|5]]', answer: '1/20', answerDisplay: 'x = [[1|20]]' },
  { prompt: '解 3x + 1 + 2x = 10', answer: '9/5', answerDisplay: 'x = [[9|5]]' },
  // Row 5: A5 - E5
  { prompt: '解 [[3|5]]x = 10', answer: '50/3', answerDisplay: 'x = [[50|3]]' },
  { prompt: '解 [[3|4]]x = 15', answer: '20', answerDisplay: 'x = 20' },
  { prompt: '解 7 - x = 12', answer: '-5', answerDisplay: 'x = -5' },
  { prompt: '解 11x - 9 = 12x - 15', answer: '6', answerDisplay: 'x = 6' },
  { prompt: '解 15 - 5x = 2x + 18', answer: '-3/7', answerDisplay: 'x = -[[3|7]]' },
];

const WORKSHEET_EQ_GREEN = [
  // Row 1: A1 - E1
  { prompt: '解 [[x|4]] = -5', answer: '-20', answerDisplay: 'x = -20' },
  { prompt: '解 -4x - 9 = 2x + 15', answer: '-4', answerDisplay: 'x = -4' },
  { prompt: '解 -2x - 5 = -4x + 15', answer: '10', answerDisplay: 'x = 10' },
  { prompt: '解 7x + 11 = 25', answer: '2', answerDisplay: 'x = 2' },
  { prompt: '解 6x = 7', answer: '7/6', answerDisplay: 'x = [[7|6]]' },
  // Row 2: A2 - E2
  { prompt: '解 [[4|5]]x = 20', answer: '25', answerDisplay: 'x = 25' },
  { prompt: '解 6x + 2 = 2x + 14', answer: '3', answerDisplay: 'x = 3' },
  { prompt: '解 3x - 4 = -2x + 11', answer: '3', answerDisplay: 'x = 3' },
  { prompt: '解 8 - x = 10', answer: '-2', answerDisplay: 'x = -2' },
  { prompt: '解 [[3|4]]x = 5', answer: '20/3', answerDisplay: 'x = [[20|3]]' },
  // Row 3: A3 - E3
  { prompt: '解 3 - 10x = 2x - 8', answer: '11/12', answerDisplay: 'x = [[11|12]]' },
  { prompt: '解 -[[x|20]] = -3', answer: '60', answerDisplay: 'x = 60' },
  { prompt: '解 -10 + x = 12', answer: '22', answerDisplay: 'x = 22' },
  { prompt: '解 4x + 3 = 8', answer: '5/4', answerDisplay: 'x = [[5|4]]' },
  { prompt: '解 5 + 2x = 6', answer: '1/2', answerDisplay: 'x = [[1|2]]' },
  // Row 4: A4 - E4
  { prompt: '解 8x = 4', answer: '1/2', answerDisplay: 'x = [[1|2]]' },
  { prompt: '解 -2x = 5x - 4', answer: '4/7', answerDisplay: 'x = [[4|7]]' },
  { prompt: '解 -2x + 2 = x - 5', answer: '7/3', answerDisplay: 'x = [[7|3]]' },
  { prompt: '解 6 = 5x + 2', answer: '4/5', answerDisplay: 'x = [[4|5]]' },
  { prompt: '解 7 = 3x', answer: '7/3', answerDisplay: 'x = [[7|3]]' },
  // Row 5: A5 - E5
  { prompt: '解 7x = 3x - 40', answer: '-10', answerDisplay: 'x = -10' },
  { prompt: '解 7 + 2x = 9', answer: '1', answerDisplay: 'x = 1' },
  { prompt: '解 3x = [[1|4]]', answer: '1/12', answerDisplay: 'x = [[1|12]]' },
  { prompt: '解 -7x + 5 = -1', answer: '6/7', answerDisplay: 'x = [[6|7]]' },
  { prompt: '解 12 = -5x + 3', answer: '-9/5', answerDisplay: 'x = -[[9|5]]' },
];

// ============================================================
// 2. 學習單原題：一元一次式（修訂版 -2.pdf）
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
// 3. 動態隨機題庫產生器（無限對戰模式）
// ============================================================
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function pick(arr) {
  return arr[randInt(0, arr.length - 1)];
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
function formatFracAns(num, den) {
  if (den < 0) {
    num = -num;
    den = -den;
  }
  const g = gcd(num, den);
  num /= g;
  den /= g;
  if (den === 1) return { answer: `${num}`, display: `${num}` };
  if (num < 0) return { answer: `${num}/${den}`, display: `-[[${-num}|${den}]]` };
  return { answer: `${num}/${den}`, display: `[[${num}|${den}]]` };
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

function generateRandomEquation() {
  const type = randInt(1, 5);
  if (type === 1) {
    // ax + b = c
    const a = pick([-9, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8, 9]);
    const b = randInt(-12, 12) || 3;
    const c = randInt(-15, 15);
    const f = formatFracAns(c - b, a);
    return {
      prompt: `解 ${formatSignedTerm(a, true, 'x')}${formatSignedTerm(b, false)} = ${c}`,
      answer: f.answer,
      answerDisplay: `x = ${f.display}`,
    };
  }
  if (type === 2) {
    // ax + b = cx + d
    const a = pick([-8, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8]);
    let c = pick([-7, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
    if (c === a) c = -a;
    const b = randInt(-12, 12) || 4;
    const d = randInt(-15, 15) || -5;
    const f = formatFracAns(d - b, a - c);
    return {
      prompt: `解 ${formatSignedTerm(a, true, 'x')}${formatSignedTerm(b, false)} = ${formatSignedTerm(c, true, 'x')}${formatSignedTerm(d, false)}`,
      answer: f.answer,
      answerDisplay: `x = ${f.display}`,
    };
  }
  if (type === 3) {
    // x / d = k  or  -x / d = k
    const d = pick([3, 4, 5, 6, 8, 10, 12]);
    const neg = Math.random() < 0.35;
    const k = pick([-9, -8, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7]);
    const sol = neg ? -d * k : d * k;
    return {
      prompt: `解 ${neg ? '-' : ''}[[x|${d}]] = ${k}`,
      answer: `${sol}`,
      answerDisplay: `x = ${sol}`,
    };
  }
  if (type === 4) {
    // (p/q)x = k
    const q = pick([2, 3, 4, 5, 6]);
    let p = pick([2, 3, 4, 5, 7]);
    while (gcd(p, q) !== 1) p++;
    const k = pick([4, 5, 6, 8, 10, 12, 15, 18, 20]);
    const f = formatFracAns(k * q, p);
    return {
      prompt: `解 [[${p}|${q}]]x = ${k}`,
      answer: f.answer,
      answerDisplay: `x = ${f.display}`,
    };
  }
  // c = ax + b (reversed sides)
  const a = pick([-7, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
  const b = randInt(-10, 10) || 2;
  const c = randInt(-12, 14);
  const f = formatFracAns(c - b, a);
  return {
    prompt: `解 ${c} = ${formatSignedTerm(a, true, 'x')}${formatSignedTerm(b, false)}`,
    answer: f.answer,
    answerDisplay: `x = ${f.display}`,
  };
}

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
    const aStr = a < 0 ? `(${a}${v})` : `${a}${v}`;
    const bStr = b < 0 ? `(${b})` : `${b}`;
    return {
      prompt: `${aStr} ÷ ${bStr} =`,
      answer: `${f.answer}${v}`,
      answerDisplay: `${f.display}${v}`,
      variable: v,
    };
  }
}

function generateUniqueList(generatorFn, count) {
  const seen = new Set();
  const list = [];
  let guard = 0;
  while (list.length < count && guard < 1000) {
    guard++;
    const item = generatorFn();
    if (!seen.has(item.prompt)) {
      seen.add(item.prompt);
      list.push(item);
    }
  }
  return list;
}

const DECK_CATALOG = {
  worksheet_equations: {
    id: 'worksheet_equations',
    name: '一元一次方程式（學習單原題）',
    shortName: '一元一次方程式',
    mode: 'equation',
    defaultUseDice: true,
    description: '收錄學習單紅綠雙方各 25 題解一元一次方程式，含 Ⓓ 骰子部隊規則。',
  },
  worksheet_expressions: {
    id: 'worksheet_expressions',
    name: '一元一次式（學習單原題）',
    shortName: '一元一次式',
    mode: 'expression',
    defaultUseDice: false,
    description: '收錄學習單紅綠雙方各 25 題一元一次式化簡與求值（採用修訂版題庫）。',
  },
  random_equations: {
    id: 'random_equations',
    name: '一元一次方程式（隨機出題）',
    shortName: '隨機方程式',
    mode: 'equation',
    defaultUseDice: true,
    description: '每局自動生成 50 道全新一元一次方程式題目，適合反覆練習！',
  },
  random_expressions: {
    id: 'random_expressions',
    name: '一元一次式（隨機出題）',
    shortName: '隨機一次式',
    mode: 'expression',
    defaultUseDice: false,
    description: '每局自動生成 50 道全新一元一次式化簡與代值題目，無限對戰！',
  },
};

function createMatchBoards(deckId) {
  const meta = DECK_CATALOG[deckId] || DECK_CATALOG.worksheet_equations;
  if (meta.id === 'worksheet_equations') {
    return {
      meta,
      red: makeGrid(WORKSHEET_EQ_RED, 'equation'),
      green: makeGrid(WORKSHEET_EQ_GREEN, 'equation'),
    };
  }
  if (meta.id === 'worksheet_expressions') {
    return {
      meta,
      red: makeGrid(WORKSHEET_EXPR_RED, 'expression'),
      green: makeGrid(WORKSHEET_EXPR_GREEN, 'expression'),
    };
  }
  if (meta.id === 'random_equations') {
    const all = generateUniqueList(generateRandomEquation, 50);
    return {
      meta,
      red: makeGrid(all.slice(0, 25), 'equation'),
      green: makeGrid(all.slice(25, 50), 'equation'),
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
 * - With dice D (Equations worksheet): [D, 4, 3, 3, 2, 2, 2, 1, 1, 1, 1, 1, 1]
 * - Without dice D (Expressions worksheet): [4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 1, 1, 1]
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
