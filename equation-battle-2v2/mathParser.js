/**
 * Symbolic Rational & Linear Math Parser + Validator
 * Works in both Node.js (CommonJS) and Browser (window.MathEngine).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MathEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function absBig(a) {
    return a < 0n ? -a : a;
  }

  function gcdBig(a, b) {
    a = absBig(a);
    b = absBig(b);
    while (b !== 0n) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a === 0n ? 1n : a;
  }

  class Rat {
    constructor(n, d = 1n) {
      if (typeof n === 'number') n = BigInt(n);
      if (typeof d === 'number') d = BigInt(d);
      if (d === 0n) throw new Error('Division by zero');
      if (d < 0n) {
        n = -n;
        d = -d;
      }
      if (n === 0n) {
        this.n = 0n;
        this.d = 1n;
      } else {
        const g = gcdBig(n, d);
        this.n = n / g;
        this.d = d / g;
      }
    }

    static fromDecimalString(str) {
      const s = str.trim();
      if (!/^[+-]?\d+(\.\d+)?$/.test(s)) return null;
      const neg = s.startsWith('-');
      const unsigned = s.replace(/^[+-]/, '');
      const parts = unsigned.split('.');
      if (parts.length === 1) {
        const val = BigInt(parts[0]);
        return new Rat(neg ? -val : val, 1n);
      }
      const intPart = parts[0];
      const fracPart = parts[1];
      const scale = 10n ** BigInt(fracPart.length);
      const num = BigInt(intPart) * scale + BigInt(fracPart);
      return new Rat(neg ? -num : num, scale);
    }

    add(other) {
      return new Rat(this.n * other.d + other.n * this.d, this.d * other.d);
    }
    sub(other) {
      return new Rat(this.n * other.d - other.n * this.d, this.d * other.d);
    }
    mul(other) {
      return new Rat(this.n * other.n, this.d * other.d);
    }
    div(other) {
      if (other.n === 0n) throw new Error('Division by zero');
      return new Rat(this.n * other.d, this.d * other.n);
    }
    neg() {
      return new Rat(-this.n, this.d);
    }
    isZero() {
      return this.n === 0n;
    }
    equals(other) {
      return this.n === other.n && this.d === other.d;
    }
    toString() {
      if (this.d === 1n) return this.n.toString();
      return `${this.n}/${this.d}`;
    }
  }

  class Lin {
    constructor(coeff, constant, variable = null) {
      this.coeff = coeff; // Rat
      this.constant = constant; // Rat
      this.variable = coeff.isZero() ? null : variable;
    }

    equals(other) {
      if (!this.constant.equals(other.constant)) return false;
      if (this.coeff.isZero() && other.coeff.isZero()) return true;
      return this.variable === other.variable && this.coeff.equals(other.coeff);
    }
  }

  /**
   * Normalize full-width characters, unicode minus/plus, whitespace, etc.
   */
  function normalizeInput(raw) {
    if (typeof raw !== 'string') return '';
    let s = raw.trim();
    // Convert full-width ASCII variants (FF01..FF5E) to ASCII
    s = s.replace(/[\uFF01-\uFF5E]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0xFEE0)
    );
    // Replace common unicode math symbols
    s = s
      .replace(/\u3000/g, ' ')
      .replace(/[−–—﹣]/g, '-')
      .replace(/[﹢]/g, '+')
      .replace(/[×‧·•]/g, '*')
      .replace(/[÷∕⁄]/g, '/')
      .replace(/[。、，,]+$/g, '')
      // Do not turn a mixed-number entry like "1 1/2" into the unrelated 11/2.
      .replace(/\s+/g, (space, i, source) =>
        /\d/.test(source[i - 1]) && /\d/.test(source[i + space.length]) ? ' ' : '')
      .replace(/(^|[+\-=(/])\.(?=\d)/g, (_, prefix) => prefix + '0.')
      .replace(/\/\(([+-]?\d+(?:\.\d+)?)\)(?![\d.])/g, '/$1');
    return s.toLowerCase();
  }

  /**
   * Parse a simplified number: integer, decimal, or fraction a/b (with optional sign).
   * Rejects unsimplified arithmetic like 2+3 or 4*5.
   */
  function parseSimplifiedNumber(raw, expectedVar = 'x') {
    let s = normalizeInput(raw);
    if (!s) return { ok: false, reason: 'empty', message: '請輸入答案' };

    // Optional leading "x=" (or "<var>=")
    const eqPrefix = new RegExp(`^${expectedVar}=`);
    if (eqPrefix.test(s)) {
      s = s.slice(expectedVar.length + 1);
    } else if (/^[a-z]=/.test(s)) {
      return {
        ok: false,
        reason: 'wrong_var',
        message: `未知數應為 ${expectedVar}，可直接輸入數值或 ${expectedVar}=...`,
      };
    }

    if (!s) return { ok: false, reason: 'empty', message: '請輸入數值答案' };

    // Allow optional outer parentheses around a signed fraction/number like (-3/4)
    if (s.startsWith('(') && s.endsWith(')')) {
      const inner = s.slice(1, -1);
      if (!inner.includes('(') && !inner.includes(')')) {
        s = inner;
      }
    }

    s = s.replace(/^\(([+-]?\d+(?:\.\d+)?)\)\//, '$1/');

    // Disallow unsimplified operators
    if (/[*[\]]/.test(s)) {
      return {
        ok: false,
        reason: 'not_simplified',
        message: '請輸入化簡後的數字或分數（例如：-24、10/3、-7/10）',
      };
    }

    // Case 1: Integer or decimal: [+-]?\d+(\.\d+)?
    if (/^[+-]?\d+(\.\d+)?$/.test(s)) {
      const r = Rat.fromDecimalString(s);
      if (!r) return { ok: false, reason: 'invalid', message: '格式不正確' };
      return { ok: true, value: r };
    }

    // Case 2: Fraction: [+-]?\d+/[+-]?\d+ (also allow decimal/int if someone wrote it, though rare)
    const fracMatch = s.match(/^([+-]?\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/);
    if (fracMatch) {
      const num = Rat.fromDecimalString(fracMatch[1]);
      const den = Rat.fromDecimalString(fracMatch[2]);
      if (!num || !den) return { ok: false, reason: 'invalid', message: '分數格式不正確' };
      if (den.isZero()) return { ok: false, reason: 'div_zero', message: '分母不能為 0' };
      return { ok: true, value: num.div(den) };
    }

    // Check if they typed an unsimplified expression like 3+4 or 10-3
    if (/^[+-]?\d/.test(s) && /[+-]/.test(s.slice(1))) {
      return {
        ok: false,
        reason: 'not_simplified',
        message: '請先算出最終數值或分數（例如：10/3 或 -5）',
      };
    }

    return {
      ok: false,
      reason: 'invalid',
      message: '請輸入正確的數值或分數（例如：-24、10/3、0.5）',
    };
  }

  /**
   * Parse a single simplified term of a linear expression:
   * Examples:
   *   "56x", "-24x", "+x", "-x", "5/4x", "-7/24y", "5x/4", "-x/12", "(5/4)x", "(-7/24)y", "1.25x"
   *   "36", "-36", "+10", "7.2", "36/5", "-7/2"
   */
  function parseSingleLinearTerm(termStr) {
    let s = termStr;
    if (!s) return null;

    // Extract leading sign
    let sign = 1n;
    if (s.startsWith('+')) {
      s = s.slice(1);
    } else if (s.startsWith('-')) {
      sign = -1n;
      s = s.slice(1);
    }
    if (!s) return null;

    // Case A: Pure constant (int, decimal, or fraction)
    if (!/[a-z]/.test(s)) {
      if (/^\d+(\.\d+)?$/.test(s)) {
        const r = Rat.fromDecimalString(s);
        return r ? { type: 'const', value: sign < 0n ? r.neg() : r } : null;
      }
      const fm = s.match(/^(\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/);
      if (fm) {
        const num = Rat.fromDecimalString(fm[1]);
        const den = Rat.fromDecimalString(fm[2]);
        if (!num || !den || den.isZero()) return null;
        const r = num.div(den);
        return { type: 'const', value: sign < 0n ? r.neg() : r };
      }
      return null;
    }

    // Case B: Variable term
    // B1: ( [+-]? num/den ) var  or  ( [+-]? num ) var
    let m = s.match(/^\(([+-]?\d+(?:\.\d+)?(?:\/[+-]?\d+(?:\.\d+)?)?)\)([a-z])$/);
    if (m) {
      const p = parseSimplifiedNumber(m[1], m[2]);
      if (!p.ok) return null;
      return {
        type: 'var',
        variable: m[2],
        value: sign < 0n ? p.value.neg() : p.value,
      };
    }

    // B2: [num/den] var  (e.g. 5/4x, 7/24y)
    m = s.match(/^(\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)([a-z])$/);
    if (m) {
      const num = Rat.fromDecimalString(m[1]);
      const den = Rat.fromDecimalString(m[2]);
      if (!num || !den || den.isZero()) return null;
      const r = num.div(den);
      return { type: 'var', variable: m[3], value: sign < 0n ? r.neg() : r };
    }

    // B3: [num]? var / den  (e.g. 5x/4, x/12, 33x/6)
    m = s.match(/^(\d+(?:\.\d+)?)?([a-z])\/([+-]?\d+(?:\.\d+)?)$/);
    if (m) {
      const num = m[1] ? Rat.fromDecimalString(m[1]) : new Rat(1n, 1n);
      const den = Rat.fromDecimalString(m[3]);
      if (!num || !den || den.isZero()) return null;
      const r = num.div(den);
      return { type: 'var', variable: m[2], value: sign < 0n ? r.neg() : r };
    }

    // B4: [num]? var  (e.g. x, 56x, 1.25x)
    m = s.match(/^(\d+(?:\.\d+)?)?([a-z])$/);
    if (m) {
      const num = m[1] ? Rat.fromDecimalString(m[1]) : new Rat(1n, 1n);
      if (!num) return null;
      return { type: 'var', variable: m[2], value: sign < 0n ? num.neg() : num };
    }

    return null;
  }

  /**
   * Split a simplified linear sum into top-level +/- terms (ignoring +/- inside parens).
   */
  function splitTopLevelTerms(s) {
    const terms = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch === '(') depth++;
      else if (ch === ')') {
        depth--;
        if (depth < 0) return null;
      } else if ((ch === '+' || ch === '-') && depth === 0 && i > start && s[i - 1] !== '/') {
        terms.push(s.slice(start, i));
        start = i;
      }
    }
    if (depth !== 0) return null;
    terms.push(s.slice(start));
    return terms;
  }

  /**
   * Parse a simplified linear sum (no outer division): at most 1 var term and 1 const term.
   */
  function parseSimplifiedLinearSum(s) {
    const terms = splitTopLevelTerms(s);
    if (!terms || terms.length === 0) {
      return { ok: false, reason: 'invalid', message: '算式格式不正確' };
    }
    if (terms.length > 2) {
      return {
        ok: false,
        reason: 'not_simplified',
        message: '請將同類項合併化簡至最簡形式（例如：17x+19）',
      };
    }

    let varCount = 0;
    let constCount = 0;
    let coeff = new Rat(0n, 1n);
    let constant = new Rat(0n, 1n);
    let variable = null;

    for (const t of terms) {
      const parsed = parseSingleLinearTerm(t);
      if (!parsed) {
        return {
          ok: false,
          reason: 'invalid',
          message: '請輸入化簡後的一元一次式（例如：-24x-36、5/4x、(33x+46)/6）',
        };
      }
      if (parsed.type === 'var') {
        varCount++;
        if (varCount > 1) {
          return {
            ok: false,
            reason: 'not_simplified',
            message: '尚有未合併的未知數同類項，請化簡後再提交！',
          };
        }
        variable = parsed.variable;
        coeff = parsed.value;
      } else {
        constCount++;
        if (constCount > 1) {
          return {
            ok: false,
            reason: 'not_simplified',
            message: '尚有未合併的常數項，請化簡後再提交！',
          };
        }
        constant = parsed.value;
      }
    }

    return { ok: true, value: new Lin(coeff, constant, variable) };
  }

  /**
   * Parse a simplified linear expression:
   * Either a simplified linear sum (ax + b), OR a single rational form [+-]?(ax + b)/c.
   */
  function parseSimplifiedExpression(raw) {
    const s = normalizeInput(raw).replace(/^\(([^()]+)\)$/, '$1');
    if (!s) return { ok: false, reason: 'empty', message: '請輸入答案' };

    if (/[*[\]=]/.test(s)) {
      return {
        ok: false,
        reason: 'not_simplified',
        message: '請輸入化簡後的結果，不要包含乘號、中括號或等號',
      };
    }

    // Check for single combined fraction form: [+-]?( inner ) / den
    const combinedMatch = s.match(/^([+-]?)\(([^()]+)\)\/([+-]?\d+(?:\.\d+)?)$/);
    if (combinedMatch) {
      const sign = combinedMatch[1] === '-' ? new Rat(-1n, 1n) : new Rat(1n, 1n);
      const innerRes = parseSimplifiedLinearSum(combinedMatch[2]);
      if (!innerRes.ok) return innerRes;
      const den = Rat.fromDecimalString(combinedMatch[3]);
      if (!den || den.isZero()) {
        return { ok: false, reason: 'div_zero', message: '分母不能為 0' };
      }
      const scale = sign.div(den);
      const lin = innerRes.value;
      return {
        ok: true,
        value: new Lin(lin.coeff.mul(scale), lin.constant.mul(scale), lin.variable),
      };
    }

    // Detect unexpanded parentheses like -4(6x+9) or (5x+8)+(4x-1)
    // Only allow parentheses if they strictly wrap a single fractional coefficient like (-7/24)y
    const strippedCoeffParens = s.replace(/\([+-]?\d+(?:\.\d+)?(?:\/[+-]?\d+(?:\.\d+)?)?\)(?=[a-z])/g, '');
    if (strippedCoeffParens.includes('(') || strippedCoeffParens.includes(')')) {
      return {
        ok: false,
        reason: 'not_simplified',
        message: '請先去括號並化簡同類項（若為整體分數請寫成 (ax+b)/c）',
      };
    }

    return parseSimplifiedLinearSum(s);
  }

  /**
   * Validate a player's answer against a problem object.
   * problem = { mode: 'equation' | 'expression', answer: '...', variable?: 'x' }
   * Returns:
   *   { validFormat: false, message: '...' }  -> UI should prompt player to fix format (NOT a dud!)
   *   { validFormat: true, correct: true/false } -> Battle engine processes Hit/Miss or Dud!
   */
  function checkAnswer(userRaw, problem) {
    if (problem.mode === 'equation') {
      const v = problem.variable || 'x';
      const userParsed = parseSimplifiedNumber(userRaw, v);
      if (!userParsed.ok) {
        return { validFormat: false, reason: userParsed.reason, message: userParsed.message };
      }
      const expectedParsed = parseSimplifiedNumber(problem.answer, v);
      if (!expectedParsed.ok) {
        throw new Error(`Invalid canonical equation answer: ${problem.answer}`);
      }
      return {
        validFormat: true,
        correct: userParsed.value.equals(expectedParsed.value),
      };
    }

    // mode === 'expression'
    const userParsed = parseSimplifiedExpression(userRaw);
    if (!userParsed.ok) {
      return { validFormat: false, reason: userParsed.reason, message: userParsed.message };
    }
    const expectedParsed = parseSimplifiedExpression(problem.answer);
    if (!expectedParsed.ok) {
      throw new Error(`Invalid canonical expression answer: ${problem.answer}`);
    }
    return {
      validFormat: true,
      correct: userParsed.value.equals(expectedParsed.value),
    };
  }

  /**
   * Format a structured math string with [[num|den]] markers into crisp HTML fractions.
   * Also converts - to proper minus sign, * to middle dot, and italicizes single math vars.
   */
  function renderMathHtml(markup) {
    if (!markup) return '';
    // Escape HTML
    let safe = String(markup)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Replace [[num|den]] with vertical fraction HTML (tokens styled in the pass below)
    safe = safe.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, (_, num, den) => {
      return `<span class="math-frac"><span class="math-num">${num}</span><span class="math-den">${den}</span></span>`;
    });

    // Style all text nodes outside HTML tags exactly once
    return safe.replace(/(<[^>]+>)|([^<]+)/g, (match, tag, text) => {
      if (tag) return tag;
      return styleTokens(text);
    });
  }

  function styleTokens(text) {
    return text
      .replace(/\*/g, ' · ')
      .replace(/-/g, '−')
      .replace(/(^|[^a-zA-Z])([xyab])(?![a-zA-Z])/g, '$1<var>$2</var>');
  }

  /**
   * Live preview HTML for what the student typed in the answer box.
   */
  function previewInputHtml(raw, mode) {
    const s = normalizeInput(raw);
    if (!s) return '<span class="preview-placeholder">輸入預覽會顯示在這裡</span>';

    // Convert simple fractions to [[num|den]] for preview
    let markup = s;
    // (ax+b)/c -> [[ax+b|c]]
    markup = markup.replace(/^([+-]?)\(([^()/]+)\)\/([+-]?\d+(?:\.\d+)?)$/, '$1[[$2|$3]]');
    // a/b x -> [[a|b]]x
    markup = markup.replace(/(\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)([a-z]?)/g, '[[$1|$2]]$3');
    // ax/b -> [[ax|b]]
    markup = markup.replace(/((?:\d+(?:\.\d+)?)?[a-z])\/([+-]?\d+(?:\.\d+)?)/g, '[[$1|$2]]');

    if (mode === 'equation' && !markup.includes('=')) {
      markup = 'x = ' + markup;
    } else {
      markup = markup.replace(/=/g, ' = ');
    }
    return renderMathHtml(markup);
  }

  return {
    Rat,
    Lin,
    normalizeInput,
    parseSimplifiedNumber,
    parseSimplifiedExpression,
    checkAnswer,
    renderMathHtml,
    previewInputHtml,
  };
});
