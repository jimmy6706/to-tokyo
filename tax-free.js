// Price tags use whole yen. Keep fractions exact through the eligibility
// check, including mixed 10/11 and 25/27 reversals and 10% and 8% additions.
const unit = 11 * 27 * 50;
const minimum = 5000 * unit;
const yen = units => Math.round(units / unit);

export function parseAmount(raw, kind = 'yen') {
  const text = raw.trim().replace(/[０-９，．￥￦％]/g, ch => ch.normalize('NFKC'));
  if (!text) return null;
  if (kind === 'percent') {
    if (!/^\d+(?:[.,]\d{1,2})?\s*%?$/.test(text)) return NaN;
    const value = Number(text.replace('%','').replace(',','.'));
    return value <= 100 ? value : NaN;
  }
  const digits = text.replace(kind === 'won' ? /^₩\s*/ : /^¥\s*/, '');
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(digits)) return NaN;
  const amount = Number(digits.replaceAll(',',''));
  return Number.isSafeInteger(amount) ? amount : NaN;
}

// One buyer, one participating store and one day. Receipt figures cover
// eligible goods only. Cash amounts round once after adding the lines.
export function calculateTaxFree(items, receipt = {}, fee = {}) {
  let base = 0, gross = 0, excluded = 0;
  let inclusive = false;
  const rates = new Set();
  for (const {amount, rate, included, eligible} of items) {
    const factor = 100 + rate;
    const net = amount * (included ? unit * 100 / factor : unit);
    const paid = amount * (included ? unit : unit * factor / 100);
    if (!Number.isSafeInteger(paid + gross + excluded)) throw new Error('금액이 너무 커요. 입력값을 확인해 주세요.');
    if (!eligible) {
      excluded += paid;
      continue;
    }
    base += net;
    gross += paid;
    inclusive ||= included;
    rates.add(rate);
  }

  const hasBase = receipt.base != null;
  const hasTax = receipt.tax != null;
  const singleRate = rates.size === 1 ? [...rates][0] : null;
  if (hasBase || hasTax) {
    if (!rates.size && items.length) throw new Error('면세 대상 상품을 선택한 뒤 대상 금액만 입력해 주세요.');
    if (!rates.size && !(hasBase && hasTax)) throw new Error('상품 금액 또는 영수증의 세전 합계와 세액을 모두 입력해 주세요.');
    // A tax-inclusive tag fixes the amount paid. A tax-exclusive tag
    // fixes the base, so an actual tax amount changes the payment.
    const estimatedTax = yen(gross - base);
    if (hasBase) base = receipt.base * unit;
    else if (inclusive) base = (yen(gross) - receipt.tax) * unit;
    if (hasTax) gross = base + receipt.tax * unit;
    else if (!inclusive) gross = base + (singleRate ? receipt.base * (unit * singleRate / 100) : estimatedTax * unit);
    else gross = yen(gross) * unit;
    if (base < 0 || gross < base || !Number.isSafeInteger(gross + excluded)) {
      throw new Error('영수증의 면세 대상 세전 합계와 세액을 확인해 주세요.');
    }
  }

  const qualified = base >= minimum;
  const tax = yen(gross - base);
  const payment = yen(gross) + yen(excluded);
  const charge = fee.value == null ? 0 : fee.kind === 'fixed' ? fee.value
    : Math.round((fee.kind === 'base' ? base / unit : tax) * Math.round(fee.value * 100) / 10000);
  const refund = qualified ? Math.max(0, tax - charge) : 0;
  const gap = Math.max(0, minimum - base);
  return {
    payment, refund, cost: payment - refund, tax, charge, qualified,
    base: yen(base), singleRate, missing: Math.ceil(gap / unit),
    missingGross: singleRate ? Math.ceil(gap * (100 + singleRate) / (unit * 100)) : null,
    nearLimit: !hasBase && !hasTax && inclusive && Math.abs(base - minimum) <= unit
  };
}
