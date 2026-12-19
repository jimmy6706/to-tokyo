import {parseAmount, calculateTaxFree} from './tax-free.js';

const card = $('fx-card');
const jpy = $('fx-jpy'), krw = $('fx-krw');
const format = amount => amount.toLocaleString('ko-KR');
const yen = amount => '¥' + format(amount);
const toWon = amount => Math.round(amount * exchange.rate);
const cart = [];
let source = jpy;

function read(input, kind) {
  const value = parseAmount(input.value,kind);
  input.setAttribute('aria-invalid',String(Number.isNaN(value)));
  return value;
}

function convert() {
  const fromYen = source === jpy;
  const target = fromYen ? krw : jpy;
  const value = read(source,fromYen ? 'yen' : 'won');
  const invalid = Number.isNaN(value);
  $('fx-error').textContent = invalid ? '금액은 0 이상의 정수로 입력해 주세요.' : '';
  target.removeAttribute('aria-invalid');
  target.value = value == null || invalid || !exchange ? ''
    : format(fromYen ? toWon(value) : Math.round(value / exchange.rate));
}

// The first line shares the original yen input across both modes. Never
// replace input nodes or reformat the field being edited on a keystroke.
function selectMode(tax) {
  $('fx-normal').setAttribute('aria-pressed',String(!tax));
  $('fx-tax').setAttribute('aria-pressed',String(tax));
  $('fx-won').hidden = $('fx-convert').hidden = tax;
  $('tf-panel').hidden = $('tf-guide').hidden = !tax;
  cart[0].rate.hidden = cart[0].price.hidden = !tax;
  if (tax) updateTax();
  else convert();
}

function choices(label, options) {
  const group = el('div','fx-switch');
  group.setAttribute('role','group');
  group.setAttribute('aria-label',label);
  for (const [value,text] of options) {
    const control = button(text,'',() => {
      if (control.getAttribute('aria-pressed') === 'true') return;
      for (const option of group.children) option.setAttribute('aria-pressed',String(option === control));
      cartChanged();
    });
    control.value = value;
    control.setAttribute('aria-pressed',String(!group.childElementCount));
    group.append(control);
  }
  return group;
}

function addItem() {
  const first = !cart.length;
  const row = el('div','tf-item');
  const head = el('div','tf-head');
  const name = el('strong');
  const label = el('label');
  const check = el('input');
  check.type = 'checkbox';
  check.checked = true;
  label.append(check,'면세 대상');
  head.append(name,label);
  row.append(head);

  const entry = first ? $('fx-entry') : el('div','fx-entry');
  const input = first ? jpy : el('input');
  const rate = choices('소비세율', [['10','10%'],['8','8%']]);
  const price = choices('가격표 표시', [['in','税込 세금 포함'],['out','税抜 세금 별도']]);
  const item = {input, check, rate, price, name};
  if (!first) {
    const money = el('label','fx-money','¥ ');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.placeholder = '금액 입력';
    money.append(input);
    entry.append(money);
    row.append(entry);
    head.append(button('삭제','trip-text',() => {
      row.remove();
      cart.splice(cart.indexOf(item),1);
      cartChanged();
    }));
  }
  entry.append(rate,price);
  $('tf-items').append(row);
  cart.push(item);
  if (!first) {
    cartChanged();
    input.focus();
  }
}

function cartChanged() {
  $('tf-base').value = $('tf-tax').value = '';
  updateTax();
}

const selected = group => group.querySelector('[aria-pressed=true]').value;

function updateTax() {
  const lines = [];
  let error = '';
  cart.forEach(({input,check,rate,price,name},i) => {
    const title = '상품 ' + (i+1);
    name.textContent = i ? title : '상품 1 · 위 금액';
    if (i) input.setAttribute('aria-label',title + ' 엔화 금액');
    const amount = read(input);
    if (Number.isNaN(amount)) error ||= title + ' 금액은 0 이상의 정수로 입력해 주세요.';
    else if (amount != null) lines.push({amount,rate:Number(selected(rate)),included:selected(price)==='in',eligible:check.checked});
  });
  const receipt = {base:read($('tf-base')),tax:read($('tf-tax'))};
  const actual = receipt.base != null || receipt.tax != null;
  if (Number.isNaN(receipt.base) || Number.isNaN(receipt.tax)) error ||= '영수증 금액은 0 이상의 정수로 입력해 주세요.';

  const percent = $('tf-fee-kind').value === 'percent';
  $('tf-fixed').hidden = percent;
  $('tf-percent').hidden = $('tf-basis').hidden = !percent;
  const fee = percent
    ? {kind:$('tf-basis').value,value:read($('tf-percent'),'percent')}
    : {kind:'fixed',value:read($('tf-fixed'))};
  if (Number.isNaN(fee.value)) error ||= percent
    ? '수수료율은 0~100%로 소수 둘째 자리까지 입력해 주세요.'
    : '고정 수수료는 0 이상의 정수로 입력해 주세요.';

  const excluded = lines.filter(item => !item.eligible).length;
  const summary = [cart.length > 1 && '상품 ' + cart.length + '개', excluded && excluded + '개 제외',
    actual && '영수증', fee.value != null && '수수료'].filter(Boolean);
  $('tf-summary').textContent = summary.join(' · ') || '장바구니 · 영수증 · 수수료';

  let result;
  if (!error && (lines.length || actual)) {
    try { result = calculateTaxFree(lines,receipt,fee); }
    catch (e) { error = e.message; }
  }
  $('tf-message').classList.toggle('fx-error',!!error);
  $('tf-message').textContent = result ? '' : error || '가격표의 엔화 금액을 입력해 주세요.';
  $('tf-results').hidden = !result;
  if (!result) return;

  for (const key of ['payment','refund','cost']) {
    const row = $('tf-' + key);
    row.querySelector('strong').textContent = yen(result[key]);
    row.querySelector('span').textContent = exchange ? '약 ₩' + format(toWon(result[key])) : '환율 확인 불가';
  }
  $('tf-status').classList.toggle('met',result.qualified);
  $('tf-status').textContent = result.qualified
    ? '금액 기준 충족 · 매장 면세 등록 및 출국 세관 확인 필요'
    : '세전 ' + yen(result.missing) + ' 더 필요';
  $('tf-more').textContent = result.missingGross
    ? result.singleRate + '% 상품으로 세금 포함 약 ' + yen(result.missingGross) + ' 더 담으세요.' : '';
  const base = !result.qualified && result.base === 5000 ? '¥5,000 미만' : yen(result.base);
  $('tf-breakdown').textContent = [
    (actual ? '영수증 반영 · ' : '') + '대상 세전 ' + base,
    '소비세 ' + yen(result.tax),
    fee.value == null ? '수수료 미반영' : '수수료 ' + yen(result.charge),
    '원화는 환산가'
  ].join(' · ');
  $('tf-rounding').textContent = result.nearLimit
    ? '기준에 가까워요. 매장 반올림에 따라 달라지니 영수증의 세전 합계를 확인하세요.'
    : receipt.base == null || receipt.tax == null || excluded ? '예상 금액은 매장 반올림 방식에 따라 달라질 수 있어요.' : '';
}

$('fx-normal').addEventListener('click',() => selectMode(false));
$('fx-tax').addEventListener('click',() => selectMode(true));
$('tf-add').addEventListener('click',addItem);
for (const chip of card.querySelectorAll('.fx-chip')) {
  chip.addEventListener('click',() => {
    jpy.value = chip.dataset.jpy;
    jpy.dispatchEvent(new Event('input',{bubbles:true}));
  });
}
card.addEventListener('input',({target}) => {
  if (target === jpy || target === krw) {
    source = target;
    if ($('tf-panel').hidden) convert();
    cartChanged();
  } else if (target.closest('#tf-items')) cartChanged();
  else updateTax();
});
// Normalize a pasted price in one edit, without touching the caret on
// ordinary input or silently discarding an invalid sign or separator.
card.addEventListener('paste',event => {
  const field = event.target;
  if (!field.matches('input[type=text]') || !event.clipboardData) return;
  const text = event.clipboardData.getData('text/plain');
  const kind = field === krw ? 'won' : field === $('tf-percent') ? 'percent' : 'yen';
  const value = parseAmount(text,kind);
  if (!Number.isFinite(value) || String(value) === text) return;
  event.preventDefault();
  field.setRangeText(String(value),field.selectionStart,field.selectionEnd,'end');
  field.dispatchEvent(new Event('input',{bubbles:true}));
});
card.addEventListener('fx-change',() => {
  if ($('tf-panel').hidden || !jpy.value) convert();
  if (!$('tf-panel').hidden) updateTax();
});

// Like the expenses form, only reframe on focus or keyboard resize.
// Leave native scrolling alone while editing or reading the guide.
function fitKeyboard() {
  requestAnimationFrame(() => {
    const field = document.activeElement;
    const view = window.visualViewport;
    const height = view?.height || innerHeight;
    const typing = card.contains(field) && field.matches('input[type=text]') &&
      (innerHeight - height > 100 || (matchMedia('(any-pointer:coarse)').matches && height < 510));
    card.classList.toggle('fx-typing',typing);
    if (!typing || view?.scale > 1.05) return;
    const entry = field.getBoundingClientRect();
    const offset = view?.offsetTop || 0;
    const top = Math.max(offset,document.querySelector('.topbar').getBoundingClientRect().bottom) + 6;
    const bottom = offset + height - 6;
    const basic = field === jpy && !$('tf-panel').hidden && !$('tf-options').open;
    const shift = entry.top - top;
    const dy = basic || shift < 0 ? shift : Math.max(0,entry.bottom - bottom);
    if (Math.abs(dy) > 1) window.scrollBy({top:dy,behavior:'instant'});
  });
}
card.addEventListener('focusin',fitKeyboard);
card.addEventListener('focusout',fitKeyboard);
window.addEventListener('resize',fitKeyboard);
window.visualViewport?.addEventListener('resize',fitKeyboard);

addItem();
selectMode(false);
