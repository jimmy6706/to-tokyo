// Both the browser and the SQLite writer use the same units and validation.
export const ids = ['pilgyu','yuseon','inhye'];
const positive = n => Number.isSafeInteger(n) && n > 0 && n <= 9999999999;
export const validRate = n => positive(n) && n <= 999999; // 0.01 won per 100 yen
export const validTime = s => typeof s === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s)
  && Number.isFinite(Date.parse(s+'Z')) && new Date(s+'Z').toISOString().slice(0,16) === s;

export function problem(row) {
  const {kind, payer, amount, at, currency, split, shares, actual, booking} = row;
  if (!positive(amount)) return '금액은 1부터 10자리까지 정수로 입력해 주세요.';
  if (!ids.includes(payer)) return '결제한 사람을 선택해 주세요.';
  if (!validTime(at)) return '일본 현지 날짜와 시각을 확인해 주세요.';
  if (kind === 'transfer') {
    if (currency !== 'KRW' || !ids.includes(row.to) || row.to === payer) return '송금할 두 사람을 다르게 선택해 주세요.';
    return '';
  }
  if (kind !== 'expense' || !['KRW','JPY'].includes(currency)) return '결제 통화를 확인해 주세요.';
  if (typeof row.title !== 'string' || !row.title.trim() || row.title.length > 80) return '항목명을 80자 이내로 입력해 주세요.';
  if (!['','capsule','airbnb'].includes(booking)) return '연결한 숙소를 확인해 주세요.';
  if (actual !== null && (currency !== 'JPY' || !positive(actual))) return '실제 청구액은 1원 이상 10자리 이내로 입력해 주세요.';
  if (!Array.isArray(split) || !split.length || split.some(id=>!ids.includes(id)) || new Set(split).size !== split.length)
    return '분담할 사람을 한 명 이상 선택해 주세요.';
  if (split.length === 1 && split[0] === payer) return '개인 지출은 제외해요. 함께 부담할 사람을 선택해 주세요.';
  if (shares !== null) {
    if (typeof shares !== 'object' || Array.isArray(shares) || Object.keys(shares).length !== split.length
      || split.some(id=>!positive(shares[id]))) return '선택한 사람의 분담액을 각각 입력해 주세요.';
    if (split.reduce((sum,id)=>sum+shares[id],0) !== amount) return '분담액 합계가 결제 금액과 같아야 해요.';
  }
  return '';
}

export function duplicate(rows, row) {
  return rows.find(other => (!row.id || other.id !== row.id) && row.kind === other.kind && other.payer === row.payer
    && other.amount === row.amount && other.currency === row.currency && other.to === row.to
    && other.title === row.title && Math.abs(Date.parse(other.at+'Z')-Date.parse(row.at+'Z')) < 300000);
}

export function won(row, rate) {
  if (row.currency === 'KRW') return row.amount;
  if (row.actual != null) return row.actual;
  if (!validRate(rate)) return null;
  return Number((BigInt(row.amount)*BigInt(rate)+5000n)/10000n);
}

// Split the rounded won total once. Largest fractional parts receive the extra
// won first. Ties follow the fixed profile order, independent of tap order.
export function allocate(row, total) {
  const selected = ids.filter(id=>row.split.includes(id));
  const divisor = BigInt(row.shares ? row.amount : selected.length);
  const parts = selected.map(id=>{
    const product = BigInt(total)*BigInt(row.shares?.[id] ?? 1);
    return {id,part:Number(product/divisor),rest:Number(product%divisor)};
  }).sort((a,b)=>b.rest-a.rest);
  const left = total - parts.reduce((sum,p)=>sum+p.part,0);
  return Object.fromEntries(parts.map(({id,part},i)=>[id,part+Number(i<left)]));
}

export function settle(rows, rate) {
  const people = Object.fromEntries(ids.map(id=>[id,{id,paid:0,share:0,sent:0,received:0}]));
  const original = {JPY:0,KRW:0};
  let total=0, count=0, missing=0;
  for (const row of rows) {
    if (row.kind === 'transfer') {
      people[row.payer].sent += row.amount;
      people[row.to].received += row.amount;
      continue;
    }
    count++;
    original[row.currency] += row.amount;
    const value = won(row,rate);
    if (value === null) { missing++; continue; }
    total += value;
    people[row.payer].paid += value;
    for (const [id,part] of Object.entries(allocate(row,value))) people[id].share += part;
  }
  const debtors=[], creditors=[], transfers=[];
  for (const p of Object.values(people)) {
    const net = p.paid - p.share + p.sent - p.received;
    p.net = missing ? null : net;
    if (!missing && net) (net>0 ? creditors : debtors).push({id:p.id,left:Math.abs(net)});
  }
  // With three people at most one side can have two members.
  for (const from of debtors) for (const to of creditors) {
    const amount = Math.min(from.left,to.left);
    if (!amount) continue;
    transfers.push({payer:from.id,to:to.id,amount});
    from.left -= amount;
    to.left -= amount;
  }
  return {people,original,count,total:missing ? null : total,missing,transfers};
}
