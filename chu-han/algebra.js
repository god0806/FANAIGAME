/* Exact rational arithmetic and a linear-expression grammar. Player text is data. */
window.chuYueAlgebra = (() => {
  class MathInput extends Error {}
  const fail = message => { throw new MathInput(message); };
  const abs = value => value < 0n ? -value : value;
  function gcd(a, b) {
    a = abs(a); b = abs(b);
    while (b) [a, b] = [b, a % b];
    return a || 1n;
  }
  function fraction(n, d = 1n) {
    if (!d) fail('分母不能是 0。');
    if (d < 0n) { n = -n; d = -d; }
    const by = gcd(n, d);
    n /= by; d /= by;
    if (abs(n) > 10n ** 30n || d > 10n ** 30n) fail('數字過大，請先整理算式。');
    return {n, d};
  }
  const zero = fraction(0n), one = fraction(1n);
  const add = (a,b) => fraction(a.n*b.d+b.n*a.d,a.d*b.d);
  const neg = a => fraction(-a.n,a.d);
  const mul = (a,b) => fraction(a.n*b.n,a.d*b.d);
  const div = (a,b) => fraction(a.n*b.d,a.d*b.n);
  const eq = (a,b) => a.n===b.n && a.d===b.d;
  const normalized = text => String(text).normalize('NFKC').replace(/[−–]/g,'-').replace(/[×⋅·]/g,'*').replace(/[÷⁄]/g,'/').replace(/X/g,'x').trim();
  const constant = value => ({a:zero,b:value,kind:'number'});
  const variable = {a:one,b:zero,kind:'variable'};
  const exact = number => {
    const [whole, decimal=''] = number.split('.');
    return fraction(BigInt((whole||'0')+decimal),10n**BigInt(decimal.length));
  };
  function parse(source) {
    const input = normalized(source);
    if (input.length>100) fail('請將算式縮短至 100 字內。');
    const tokens = input.match(/(?:\d+(?:\.\d+)?|\.\d+)|[^\s]/gu) || [];
    let cursor = 0, depth = 0;
    const take = () => tokens[cursor++];
    const next = () => tokens[cursor];
    const number = token => /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(token || '');
    function atom() {
      if (++depth>25) fail('括號或正負號層數過多。');
      const token = take();
      let result;
      if (number(token)) result = constant(exact(token));
      else if (token==='x') result = variable;
      else if (token==='(') {
        result=expression();
        if(take()!==')')fail('請檢查括號是否成對。');
        result={...result,kind:'group',inside:result};
      } else if (token==='+' || token==='-') {
        const node=atom();
        result=token==='-'?{a:neg(node.a),b:neg(node.b),kind:'neg',left:node}:node;
      } else fail('請使用數字、x、加減乘除與小括號。');
      depth--;
      return result;
    }
    function term() {
      let value=atom();
      while (next()==='*' || next()==='/' || next()==='x' || next()==='(') {
        const op=next()==='*'||next()==='/'?take():'*';
        const right=atom(), left=value;
        if (op==='/') {
          if (right.a.n || hasVariable(right)) fail('分母不能含未知數。');
          value={a:div(left.a,right.b),b:div(left.b,right.b),kind:op,left,right};
        } else {
          if (hasVariable(left) && hasVariable(right)) fail('這是一次式，不能把含 x 的兩項相乘。');
          value={a:add(mul(left.a,right.b),mul(left.b,right.a)),b:mul(left.b,right.b),kind:op,left,right};
        }
      }
      return value;
    }
    function expression() {
      let value=term();
      while(next()==='+'||next()==='-'){
        const kind=take(),left=value,right=term(), sign=kind==='-'?neg:a=>a;
        value={a:add(left.a,sign(right.a)),b:add(left.b,sign(right.b)),kind,left,right};
      }
      return value;
    }
    const left=expression();
    const right=next()==='='?(take(),expression()):null;
    if (cursor!==tokens.length) fail('請檢查運算符號與等號。');
    return {left,right};
  }
  function hasVariable(node){
    return Boolean(node && (node.kind==='variable'||hasVariable(node.inside)||hasVariable(node.left)||hasVariable(node.right)));
  }
  function ungroup(node){return node.kind==='group'?ungroup(node.inside):node;}
  function signedNumber(node){node=ungroup(node);return node.kind==='number'||node.kind==='neg'&&ungroup(node.left).kind==='number';}
  function literal(node){
    node=ungroup(node);
    return node.kind==='number'||node.kind==='neg'&&literal(node.left)||
      node.kind==='/'&&signedNumber(node.left)&&signedNumber(node.right);
  }
  function signedVariable(node){node=ungroup(node);return node.kind==='variable'||node.kind==='neg'&&ungroup(node.left).kind==='variable';}
  function oneTerm(node){
    node=ungroup(node);
    if (literal(node) || node.kind==='variable') return true;
    if (node.kind==='neg') return oneTerm(node.left)&&hasVariable(node.left);
    if (node.kind==='*') return literal(node.left)&&signedVariable(node.right)||literal(node.right)&&signedVariable(node.left);
    return node.kind==='/'&&signedVariable(node.left)&&literal(node.right);
  }
  function simplified(node) {
    node=ungroup(node);
    if(oneTerm(node))return !hasVariable(node)||node.a.n!==0n;
    if(!['+','-'].includes(node.kind))return false;
    const {left,right}=node;
    return oneTerm(left)&&oneTerm(right)&&hasVariable(left)!==hasVariable(right)&&node.a.n!==0n&&node.b.n!==0n;
  }
  const same = (a,b) => eq(a.a,b.a)&&eq(a.b,b.b);
  const swapped = (input,expected,compare) => (compare(input.left,expected.left)&&compare(input.right,expected.right))||
    (compare(input.left,expected.right)&&compare(input.right,expected.left));
  const root = ({left,right}) => {
    if (!right) fail('這一步需要等式，請加上等號與另一邊。');
    const coefficient=add(left.a,neg(right.a));
    if (!coefficient.n) fail('整理後 x 被消掉了。請檢查兩邊的係數。');
    return div(add(right.b,neg(left.b)),coefficient);
  };
  const show = a => a.d===1n?String(a.n):a.n+'/'+a.d;
  const substitute = (node,x) => add(mul(node.a,x),node.b);
  const outcome = (ok,message='')=>({ok,message});
  function value(text){
    const input=parse(text);
    if (!input.right && !hasVariable(input.left)) return input.left.b;
    if (input.right){
      if (ungroup(input.left).kind==='variable'&&!hasVariable(input.right)) return input.right.b;
      if (ungroup(input.right).kind==='variable'&&!hasVariable(input.left)) return input.left.b;
    }
    fail('請直接輸入數值或 x＝數值。');
  }
  function grade(task,fields) {
    try{
      const raw=String(fields[0]??'').trim();
      if(!raw)return outcome(false,'請先作答。');
      if(task.type==='multi')return outcome(Number(fields[0])===task.answer,task.mistakes?.[Number(fields[0])]||task.hint);
      if(task.kind==='solve'||task.kind==='verify'){
        const actual=fields.slice(0,task.values.length).map(value), expected=task.values.map(value);
        if(task.kind==='solve' && task.unit){
          const x=actual[0];
          if(task.count && (x.d!==1n || x.n<0n))return outcome(false,'人數或物品數量應是非負整數。');
          if(normalized(fields[1]).replace(/\s/g,'')!==task.unit)return outcome(false,'請填上題目所問的量的單位。'+task.hint);
        }
        return outcome(actual.length===expected.length&&actual.every((x,i)=>eq(x,expected[i])),
          task.kind==='verify'?'請把 x 的值分別代入原式的左、右兩邊，保留括號後各自計算。':task.wrong||'若要消去常數或係數，等式兩邊必須同加、同減、同乘或同除。'+task.hint);
      }
      const input=parse(raw), expected=parse(task.expected);
      if(task.kind==='simplify'){
        if(input.right)return outcome(false,'只要填化簡後的式子，這一題沒有等號。');
        if(!same(input.left,expected.left)){
          if(eq(input.left.a,expected.left.a))return outcome(false,'x 的係數正確，常數項請再檢查。'+task.hint);
          return outcome(false,task.wrong||'請把括號外係數（含負號）乘進每一項，再合併同類項。'+task.hint);
        }
        return outcome(simplified(input.left),'這個式子等價。請去括號、算完係數並將同類項合成一項。');
      }
      const inputRoot=root(input), expectedRoot=root(expected);
      if(!eq(inputRoot,expectedRoot))return outcome(false,task.wrong||(task.kind==='model'?'列出的等式和軍報數量不符。':'等號兩邊沒有保持等量。')+task.hint);
      const isolated=(a,b)=>ungroup(a).kind==='variable'&&literal(b);
      if(task.kind==='model'&&(isolated(input.left,input.right)||isolated(input.right,input.left)))return outcome(false,'這是解。請先列出反映軍報數量關係的等式。'+task.hint);
      if(task.kind==='transform' && (!swapped(input,expected,same) || !simplified(input.left) || !simplified(input.right))){
        return outcome(false,'這個等式等價。這一步請完成指定操作，並把各邊化簡。'+task.hint);
      }
      return outcome(true);
    }catch(error){
      if(error instanceof MathInput || error instanceof SyntaxError)return outcome(false,error instanceof SyntaxError?'請檢查數字的格式。':error.message);
      throw error;
    }
  }
  function verification(equation) {
    const parsed=parse(equation), x=root(parsed);
    return {x:show(x),left:show(substitute(parsed.left,x)),right:show(substitute(parsed.right,x))};
  }
  return {parse,grade,verification};
})();


