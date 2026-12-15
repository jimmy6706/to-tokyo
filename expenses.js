import {ids, validRate, problem, duplicate, won, allocate, settle} from './ledger.js';

const sync = window.tripSync;
const body = $('expenses-body'), dialog = $('expenses-dialog'), entry = $('expenses-entry');
const profiles = Object.fromEntries(people.map(person=>[person.id,person]));
const name = id=>profiles[id].name;
const avatar = id=>portrait(profiles[id],outfit(profiles[id]),true);
const num = n=>n.toLocaleString('ko-KR');
const krw = n=>num(n)+'원';
const symbol = currency=>currency==='JPY' ? '¥' : '₩';
const price = row=>symbol(row.currency)+num(row.amount);
const rateText = value=>'100엔 = '+num(value/100)+'원';
const netText = n=>n===0 ? '잔액 0원' : (n>0 ? '받을 돈 ' : '보낼 돈 ')+krw(Math.abs(n));
const jst = (date=new Date())=>new Date(+date+9*3600000).toISOString().slice(0,16);
const stamp = at=>at.slice(5).replace('-','/').replace('T',' ');
const bookNames = {capsule:stayName,airbnb:'에어비앤비'};
const me = ()=>sync?.ledgerMember() || '';
const ledger = ()=>sync?.ledger();
const rows = ()=>ledger()?.entries || [];
const rate = ()=>ledger()?.rate?.value;
const entryName = row=>row.kind==='transfer' ? name(row.payer)+' → '+name(row.to) : row.title;
const switcher = (control,on)=>control.setAttribute('aria-pressed',String(on));
function group(cls,...children) {
  const box=el('div',cls);
  box.append(...children);
  return box;
}
function quiet(text) { return el('span','exp-quiet',text); }
function person(id) {
  const label=el('span','exp-person');
  label.append(avatar(id),name(id));
  return label;
}
let panel='history', namespace='', noticeTimer, sending=false;
const bookingButtons = {};
const drafts = new Map();
const pending = ()=>[...drafts.values()].filter(d=>!rows().some(r=>r.source===d.requestId));
function notify(text,action,label='실행 취소') {
  const bar=$('expenses-notice');
  clearTimeout(noticeTimer);
  bar.replaceChildren(el('span','',text));
  if (action) bar.append(button(label,'',async event=>{
    event.currentTarget.disabled=true;
    try { await action(); notify('반영했어요.'); }
    catch (e) { notify(e.message); }
  }));
  bar.hidden=false;
  noticeTimer=setTimeout(()=>bar.hidden=true,action?12000:2500);
}

const toggle=$('expenses-toggle'), editor=$('expenses-editor'), inline=$('expenses-inline');
const tabs=group('exp-tabs'), content=group('exp-content');
let composer, breakdownOpen=false;
function expand(open) {
  toggle.setAttribute('aria-expanded',String(open));
  toggle.querySelector('.exp-toggle-label').textContent=open?'접기':'펼치기';
  editor.inert=!open;
}
toggle.onclick=()=>expand(editor.inert);
window.addEventListener('expenses-enter',()=>{
  expand(true);
  composer?.update();
});
for (const [key,title] of [['history','경비 내역'],['result','정산 결과']]) {
  const control=button(title,'',()=>changePanel(key));
  control.dataset.panel=key;
  tabs.append(control);
}

function render() {
  const active=!!me() && !!namespace;
  const connected=active && !!ledger() && sync.connected() && navigator.onLine;
  const waiting=pending();
  const status=$('expenses-status');
  const ok=connected && !waiting.length;
  status.textContent=!active?'':!navigator.onLine?'오프라인':!connected?'연결 대기':
    waiting.some(r=>r.error)?'저장 확인 필요':waiting.length?'저장 중':'동기화됨';
  status.classList.toggle('exp-online',ok);
  entry.hidden=!active;
  if (active && composer?.member!==me()) mountComposer();
  composer?.update();
  body.replaceChildren();
  for (const [id,control] of Object.entries(bookingButtons)) {
    control.hidden=!active || !ledger();
    control.textContent=rows().some(r=>r.booking===id) ? '등록한 공동경비 보기' :
      waiting.some(r=>r.booking===id) ? '공동경비 동기화 대기' : '＋ 공동경비로 등록';
  }
  if (!active) {
    body.append(group('exp-empty',svgIcon('wallet',32),el('h2','',sync?'공동 저장소 연결 중':'일행과 함께 쓰는 장부'),
      quiet(sync?'연결되면 공동경비를 확인할 수 있어요.':'일행에게 받은 공동 편집 링크를 열고 내 이름을 선택해 주세요.')));
    return;
  }
  if (!connected) body.append(el('p','exp-alert',ledger()?'최근 내역을 보고 있어요. 연결되면 새 경비를 자동으로 공유해요.':'연결되면 장부를 불러와요. 새 경비는 이 기기에 임시 저장할 수 있어요.'));
  if (waiting.length && (!connected || waiting.some(r=>r.error))) {
    const queue=group('exp-queue',el('h3','', '동기화 대기 '+waiting.length+'건 · 합계에서 제외'));
    for (const row of waiting) {
      const details=group('',el('b','',entryName(row)+' · '+price(row)),quiet(row.error || '연결 대기 중'));
      const check=button(row.error?'확인':'재시도','exp-text',()=>row.error ? review(row) : flush());
      check.disabled=!connected || sending;
      queue.append(group('exp-line',details,check));
    }
    body.append(queue);
  }
  if (!ledger()) return;
  const {count,total,original,missing}=settle(rows(),rate());
  const rateButton=button(rate()?rateText(rate()):'환율 설정','exp-rate',editRate);
  rateButton.append(el('span','chevron'));
  const summary=group('exp-summary',
    group('exp-line',quiet('전체 공동경비 · '+count+'건'),rateButton),
    el('strong',missing?'exp-incomplete':'exp-total',missing?'원화 환산 대기':'₩'+num(total)),
    el('p','exp-original','₩'+num(original.KRW)+'  ·  ¥'+num(original.JPY)));
  if (missing) summary.append(quiet('엔화 '+missing+'건을 계산하려면 환율을 설정하세요.'));
  body.append(summary,tabs,content);
  changePanel(panel);
}
function changePanel(key) {
  // Preserve the segment's position even if the next list is shorter.
  const top=content.getBoundingClientRect().top;
  content.style.minHeight=(scrollY>0 && top>0 ? Math.max(0,innerHeight-top-$('dock').offsetHeight) : 0)+'px';
  panel=key;
  for (const control of tabs.children) switcher(control,control.dataset.panel===key);
  content.replaceChildren();
  if (!ledger()) return;
  if (key==='history') historyList();
  else results(settle(rows(),rate()),sync.connected() && navigator.onLine && !pending().length);
}
function historyList() {
  const expenses=rows().filter(row=>row.kind==='expense');
  if (!expenses.length) {
    content.append(group('exp-empty',quiet('금액과 항목을 입력하면 세 명이 나눠요.'),
      button('숙소 예약에서 가져오기  ›','exp-text',()=>openInfo('bookings'))));
    return;
  }
  let lastDay,list;
  for (const row of expenses.sort((a,b)=>b.at.localeCompare(a.at)||b.created.localeCompare(a.created))) {
    const early=row.at.slice(0,10)<isoDate(days[0]);
    const day=early?'여행 전':row.at.slice(0,10);
    if (day!==lastDay) {
      const heading=early?day:new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',weekday:'short',timeZone:'Asia/Tokyo'}).format(new Date(day+'T00:00:00+09:00'));
      list=group('exp-list');
      content.append(el('h3','exp-date',heading),list);
      lastDay=day;
    }
    const value=won(row,rate());
    const item=button('','exp-row',()=>edit(row));
    const when=early?stamp(row.at):row.at.slice(11);
    const who=name(row.payer)+' 결제'+(row.split.length===3?'':' · '+row.split.length+'명');
    const other=row.currency==='JPY'?(value===null?'환산 대기':(row.actual?'청구 ':'≈ ')+krw(value)):'';
    item.append(avatar(row.payer),
      group('exp-desc',el('strong','',row.title),quiet(when+' · '+who)),
      group('exp-value',el('strong','',price(row)),quiet(other)));
    list.append(item);
  }
}

function results(result,ready) {
  const {people:balances,missing,transfers,total}=result;
  if (missing) {
    content.append(group('exp-empty',quiet('환율을 설정하면 세 사람의 잔액과 송금 안내가 표시돼요.')));
    return;
  }
  const legacy=rows().filter(row=>row.kind==='transfer');
  const box=group('exp-results',group('exp-line',el('h2','','개인별 정산 잔액'),quiet('원화 기준')));
  const max=Math.max(1,...ids.map(id=>Math.abs(balances[id].net)));
  const legend=group('exp-axis',quiet('보낼 돈'),quiet('0원'),quiet('받을 돈'));
  box.append(legend);
  const details=el('details','exp-breakdown');
  details.open=breakdownOpen;
  details.ontoggle=()=>{ if (details.isConnected) breakdownOpen=details.open; };
  const head=el('summary','exp-line','결제액과 부담액 보기');
  head.append(el('span','chevron'));
  details.append(head);
  for (const id of ids) {
    const {paid,share,net}=balances[id];
    const bar=group('exp-track',el('span'));
    bar.setAttribute('aria-hidden','true');
    bar.firstChild.style.width=50*Math.abs(net)/max+'%';
    const sign=net>0?'+':net<0?'−':'';
    const label=net>0?'받을 돈':net<0?'보낼 돈':'잔액';
    const value=el('strong','',sign+krw(Math.abs(net)));
    value.prepend(quiet(label));
    box.append(group('exp-result '+(net>0?'exp-positive':net<0?'exp-negative':''),
      group('exp-line',person(id),value),bar));
    details.append(group('exp-detail-line',el('b','',name(id)),quiet('결제 '+krw(paid)),quiet('부담 '+krw(share))));
  }
  details.append(quiet('건별로 원 단위 반올림 후 나눠요. 나머지는 소수점 몫이 큰 순서로, 같으면 필규·유선·인혜 순으로 배분해요.'));
  box.append(details);
  if (legacy.length) box.append(el('p','exp-hint','기존 송금 '+legacy.length+'건을 반영한 잔액이에요.\n'+legacy.map(t=>entryName(t)+' '+krw(t.amount)).join('\n')));
  const guide=group('exp-line exp-guide',el('h2','','최종 송금 안내'));
  box.append(guide);
  if (!ready) box.append(el('p','exp-alert','동기화가 끝나면 송금 안내를 확인할 수 있어요.'));
  else {
    if (!transfers.length) box.append(quiet('보낼 돈이 없어요.'));
    for (const t of transfers) {
      box.append(group('exp-line exp-transfer',group('exp-path',name(t.payer),svgIcon('next',16),name(t.to)),el('b','',krw(t.amount))));
    }
    const lines=['도쿄·요코하마 여행 정산','공동경비 '+krw(total),
      '원화 ₩'+num(result.original.KRW)+' · 엔화 ¥'+num(result.original.JPY)];
    if (rate()) lines.push('정산 환율 '+rateText(rate()));
    if (legacy.length) lines.push('기존 송금 '+legacy.length+'건 반영');
    lines.push('','최종 송금 안내',...transfers.map(t=>name(t.payer)+' → '+name(t.to)+'  '+krw(t.amount)));
    if (!transfers.length) lines.push('보낼 돈 없음');
    const copy=button('정산 내역 복사','exp-copy',()=>copyResult(lines.join('\n')));
    copy.prepend(svgIcon('copy',15));
    guide.append(copy);
  }
  content.append(box);
}
async function copyResult(text) {
  try { await navigator.clipboard.writeText(text); notify('정산 내역을 복사했어요.'); }
  catch {
    const {content,show}=sheet('정산 내역 복사');
    const field=el('textarea');
    field.readOnly=true;
    field.value=text;
    content.append(quiet('선택한 내용을 길게 눌러 복사하세요.'),field);
    show();
    field.select();
  }
}

function fitSheet() {
  const v=window.visualViewport;
  if (!v || !dialog.open) return;
  dialog.style.setProperty('--exp-height',v.height+'px');
  dialog.style.setProperty('--exp-bottom',(innerHeight-v.height-v.offsetTop)+'px');
  const field=document.activeElement;
  if (dialog.contains(field) && field.matches('input,textarea')) {
    const rect=field.getBoundingClientRect(), area=dialog.querySelector('.exp-fields').getBoundingClientRect();
    if (rect.bottom>area.bottom || rect.top<area.top) field.scrollIntoView({block:'nearest',behavior:'instant'});
  }
}
// Keep native document scrolling. Reframe only on focus or viewport resizing,
// never on a reading gesture or a currency/segment change.
let viewportFrame;
function fitInput() {
  cancelAnimationFrame(viewportFrame);
  viewportFrame=requestAnimationFrame(()=>{
    fitSheet();
    const field=document.activeElement;
    const v=window.visualViewport;
    const focused=inline.contains(field) && field.matches('input') && !entry.closest('[hidden]');
    const height=v?.height || innerHeight;
    const covered=Math.max(0,innerHeight-height);
    const typing=focused && (covered>100 || (matchMedia('(any-pointer:coarse)').matches && height<510));
    document.body.classList.toggle('exp-typing',typing);
    $('expenses-view').style.setProperty('--keyboard-gap',typing?covered+'px':'0px');
    if (!typing || (v && v.scale>1.05)) return;
    const offset=v?.offsetTop || 0;
    const bar=document.querySelector('.topbar');
    const header=getComputedStyle(bar).position==='static'?0:bar.getBoundingClientRect().bottom;
    const top=Math.max(offset,header)+8, bottom=offset+height-8;
    const form=field.form.getBoundingClientRect(), rect=field.getBoundingClientRect();
    const panel=entry.getBoundingClientRect();
    const controls={top:form.top,bottom:field.form.querySelector('.exp-save').getBoundingClientRect().bottom};
    const target=panel.height<=bottom-top ? panel : controls.bottom-controls.top<=bottom-top ? controls : rect;
    const dy=target.top<top ? target.top-top : Math.max(0,target.bottom-bottom);
    if (Math.abs(dy)>1) window.scrollBy({top:dy,behavior:'instant'});
  });
}
window.visualViewport?.addEventListener('resize',fitInput);
window.visualViewport?.addEventListener('scroll',fitSheet);
window.addEventListener('resize',fitInput);
inline.addEventListener('focusin',fitInput);
inline.addEventListener('focusout',fitInput);
dialog.addEventListener('close',()=>{ if (!dialog.open) dialog.replaceChildren(); });

function formParts() {
  const form=el('form','exp-form'), content=group('exp-fields'), footer=group('exp-footer');
  const error=el('p','exp-error');
  error.setAttribute('role','alert');
  form.noValidate=true;
  form.autocomplete='off';
  form.append(content,footer);
  footer.append(error);
  function submit(label,action) {
    const save=el('button','exp-save',label);
    save.type='submit';
    footer.append(save);
    form.onsubmit=async event=>{
      event.preventDefault();
      if (save.disabled) return;
      save.disabled=true;
      form.setAttribute('aria-busy','true');
      error.textContent='';
      try { await action(); }
      catch (e) { error.textContent=e.message; }
      finally { save.disabled=false; form.removeAttribute('aria-busy'); }
    };
    return save;
  }
  return {form,content,error,footer,submit};
}
function sheet(title) {
  const ui=formParts();
  const heading=el('h2','',title);
  heading.id='expenses-heading';
  const close=button('×','exp-close',()=>dialog.close());
  close.setAttribute('aria-label','닫기');
  ui.form.prepend(group('exp-line exp-header',heading,close));
  dialog.replaceChildren(ui.form);
  function show() {
    if (!dialog.open) dialog.showModal();
    fitSheet();
    ui.content.scrollTop=0;
    close.focus({preventScroll:true});
  }
  return {...ui,show};
}
function input(label,value='',mode='text') {
  const field=el('input');
  field.setAttribute('aria-label',label);
  field.placeholder=label;
  field.inputMode=mode;
  field.value=value;
  return field;
}
function amountField(label,value) {
  const field=input(label,value?num(value):'','numeric');
  field.placeholder='0';
  field.addEventListener('input',()=>{
    const clean=field.value.replaceAll(',','');
    if (/^\d{1,10}$/.test(clean)) {
      const end=field.value.length-field.selectionStart;
      field.value=num(Number(clean));
      const caret=Math.max(0,field.value.length-end);
      field.setSelectionRange(caret,caret);
    }
    field.classList.toggle('exp-long',field.value.length>8);
  });
  field.classList.toggle('exp-long',field.value.length>8);
  return field;
}
function amountOf(field) {
  return /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(field.value) ? Number(field.value.replaceAll(',','')) : NaN;
}
function picker(label,selected,multiple,change) {
  const box=group('exp-picker');
  box.setAttribute('role','group');
  box.setAttribute('aria-label',label);
  const buttons=ids.map(id=>{
    const control=button('','',()=>{
      if (multiple) selected.has(id) ? selected.delete(id) : selected.add(id);
      else { selected.clear(); selected.add(id); }
      mark();
      change();
    });
    control.dataset.member=id;
    control.append(person(id));
    box.append(control);
    return control;
  });
  function mark() { buttons.forEach((b,i)=>switcher(b,selected.has(ids[i]))); }
  mark();
  return box;
}
function mountComposer() {
  const ui=formParts();
  composer=expenseForm(ui);
  inline.replaceChildren(ui.form);
}
function edit(row,queued=null) {
  const ui=sheet(row.id?'경비 상세 · 수정':row.booking?'숙소 경비 등록':'대기 내역 확인');
  expenseForm(ui,row,queued);
  ui.show();
}
function expenseForm(ui,row={},queued=null) {
  const {form,content,error}=ui;
  const isInline=!ui.show, current=me();
  const old=!!row.id, booking=row.booking || '', imported=booking && !old && !queued;
  let currency=row.currency || (readLocal(namespace+'-currency')==='KRW'?'KRW':'JPY');
  const amount=amountField('금액',row.amount);
  amount.enterKeyHint='next';
  const sign=el('span','',symbol(currency));
  const currencies=group('exp-currencies');
  currencies.setAttribute('role','group');
  currencies.setAttribute('aria-label','결제 통화');
  const money=group('exp-money',group('exp-number',sign,amount),currencies);
  const title=input('항목명',row.title || bookNames[booking] || '');
  title.maxLength=80;
  title.placeholder='어디에 썼나요?';
  title.enterKeyHint='done';
  amount.addEventListener('keydown',e=>{
    if (e.key==='Enter' && !e.isComposing) { e.preventDefault(); title.focus(); }
  });
  const payer=new Set(imported?[]:[row.payer || current]);
  const split=new Set(row.split || ids);
  const actual=amountField('실제 원화 청구액',row.actual);
  actual.placeholder='공통 환율 적용';
  const extra=group('exp-custom');
  const fields=Object.fromEntries(ids.map(id=>[id,amountField(name(id)+' 분담액',row.shares?.[id])]));
  const remaining=quiet('');
  let custom=!!row.shares;
  const mode=button('금액 직접 지정','exp-text',()=>{
    custom=!custom;
    update();
  });
  const description=el('b');
  const at=input('결제 일시');
  at.type='datetime-local';
  let autoTime=isInline;
  at.value=row.at || (imported?'':jst());
  const timeLabel=el('span');
  const options=el('details','exp-options');
  const head=el('summary','exp-line');
  head.setAttribute('aria-label','분담 대상 · 결제 일시 · 실제 청구액');
  head.append(description,timeLabel,el('span','chevron'));
  const preview=quiet('');
  preview.classList.add('exp-preview');
  for (const id of ids) extra.append(group('exp-line',name(id),fields[id],el('span','exp-unit')));
  extra.append(remaining);
  const dateLine=group('exp-setting',quiet('결제 일시'),at);
  // The same space explains won billing for either currency. Switching back
  // to yen restores the typed charge. It never applies to a KRW expense.
  const billed=group('exp-setting',quiet('원화 청구액'),actual);
  const originalHint=quiet('결제 금액을 그대로 사용해요.');
  billed.append(originalHint);
  options.append(head,group('exp-more',group('exp-line',el('b','','분담 대상'),mode),
    picker('분담 대상',split,true,update),extra,preview,dateLine,billed));
  options.open=!!imported;
  options.addEventListener('toggle',()=>{
    if (options.open && autoTime) at.value=jst();
  });
  for (const code of ['JPY','KRW']) {
    const tab=button(code,'',()=>{currency=code; update();});
    tab.dataset.currency=code;
    // A pointer tap can switch units without dismissing an active keypad.
    tab.addEventListener('pointerdown',event=>{
      if (document.activeElement===amount || document.activeElement===title) event.preventDefault();
    });
    currencies.append(tab);
  }
  const quick=group('exp-quick');
  for (const label of ['식사','카페','교통','숙소','입장료','기타']) quick.append(button(label,'',()=>{
    title.value=label;
    update();
  }));
  content.append(money,title);
  if (!booking) content.append(quick);
  else content.append(el('p','exp-hint','예약 연결 · '+bookNames[booking]+(imported?'의 실제 결제액, 결제자, 일시를 확인하세요.':'')));
  content.append(group('exp-payer',quiet('결제자'),picker('결제한 사람',payer,false,update)),options);
  if (old) {
    content.append(quiet('작성 '+name(row.author)+' · '+stamp(jst(new Date(row.created)))+
      (row.rev>1?' / 수정 '+name(row.by)+' · '+stamp(jst(new Date(row.updated))):'')));
    const remove=button('경비 삭제','exp-remove',async()=>{
      remove.disabled=true;
      try {
        const result=await sync.saveLedger({op:'remove',scope:'expense',id:row.id,rev:row.rev,requestId:crypto.randomUUID()});
        dialog.close();
        notify('경비를 삭제했어요.',()=>sync.saveLedger({op:'restore',scope:'expense',id:row.id,rev:result.rev,requestId:crypto.randomUUID()}));
      } catch (e) { error.textContent=e.message; remove.disabled=false; }
    });
    content.append(remove);
  }
  function read() {
    const members=ids.filter(id=>split.has(id));
    const record={op:'expense',kind:'expense',amount:amountOf(amount),currency,payer:[...payer][0],
      at:autoTime?jst():at.value,title:title.value.trim(),booking,split:members,
      actual:currency==='JPY' && actual.value ? amountOf(actual) : null,
      shares:custom?Object.fromEntries(members.map(id=>[id,amountOf(fields[id])])):null};
    if (old) Object.assign(record,{id:row.id,rev:row.rev});
    return record;
  }
  function update() {
    const data=read();
    timeLabel.textContent=autoTime?'오늘 · 현재 시각':!data.at?'일시 선택':
      data.at.slice(0,10)===jst().slice(0,10)?'오늘 · '+data.at.slice(11):stamp(data.at);
    sign.textContent=symbol(currency);
    for (const tab of currencies.children) switcher(tab,tab.dataset.currency===currency);
    for (const chip of quick.children) switcher(chip,title.value===chip.textContent);
    actual.hidden=currency!=='JPY';
    originalHint.hidden=!actual.hidden;
    description.textContent=split.size===0?'분담 대상 선택':custom?split.size+'명 직접 지정':split.size===1?name(data.split[0])+'만 부담':split.size+'명 균등 분담';
    extra.hidden=!custom;
    mode.textContent=custom?'균등 분담으로 변경':'금액 직접 지정';
    for (const id of ids) {
      fields[id].parentElement.hidden=!split.has(id);
      fields[id].nextSibling.textContent=currency==='JPY'?'엔':'원';
    }
    const left=data.amount-data.split.reduce((n,id)=>n+(amountOf(fields[id])||0),0);
    remaining.textContent=Number.isFinite(left)?(left===0?'분담액이 맞아요.':(left<0?'초과 ':'남은 금액 ')+symbol(currency)+num(Math.abs(left))):'';
    const issue=problem(data);
    const value=!issue?won(data,rate()):null;
    const portions=value!==null?allocate(data,value):null;
    preview.textContent=portions ? '원화 부담 · '+data.split.map(id=>name(id)+' '+krw(portions[id])).join(' · ')
      : issue?'금액과 항목을 입력하면 각자 부담할 금액을 확인할 수 있어요.':'정산 환율을 설정하면 원화 부담액을 확인할 수 있어요.';
    save.disabled=!!issue || form.hasAttribute('aria-busy');
    if (form.hasAttribute('aria-busy')) return;
    error.textContent=issue && data.title && amount.value && !(custom && left && options.open && data.split.some(id=>!fields[id].value)) ? issue : '';
  }
  form.addEventListener('input',event=>{
    if (event.target===at) autoTime=false;
    update();
  });
  at.addEventListener('change',()=>{autoTime=false; update();});
  function finish() {
    saveLocal(namespace+'-currency',currency);
    if (queued) forget(queued);
    if (isInline) {
      if (form.contains(document.activeElement)) document.activeElement.blur();
      mountComposer();
      fitInput();
    } else dialog.close();
  }
  const save=ui.submit(old?'수정 저장':'경비 저장',async()=>{
    const data=read();
    const issue=problem(data);
    if (issue) throw new Error(issue);
    if (current!==me()) throw new Error('프로필을 확인해 주세요.');
    const existing=[...rows(),...pending().filter(r=>r!==queued)];
    if (data.booking && existing.some(r=>r.booking===data.booking && (!old || r.id!==data.id)))
      throw new Error('이미 등록한 숙소예요. 내역에서 확인해 주세요.');
    if (duplicate(existing,data)) {
      if (!confirm('5분 이내에 같은 기록이 있어요. 별개의 결제가 맞나요?')) return;
      data.allowDuplicate=true;
    }
    const requestId=crypto.randomUUID();
    if (!old && namespace) {
      const draft={...data,requestId};
      if (saveLocal(namespace+':'+requestId,draft)) {
        drafts.set(requestId,draft);
        finish();
        render();
        if (!navigator.onLine || !sync.connected()) notify('기기에 저장했어요. 연결되면 자동으로 공유해요.');
        flush();
        return;
      }
      if (!sync.connected()) throw new Error('기기 저장 공간이 부족해요. 연결 후 다시 시도해 주세요.');
    }
    const saved=await sync.saveLedger({...data,requestId});
    finish();
    notify(old?'수정했어요.':'저장했어요.',old?()=>sync.saveLedger({...row,op:'expense',rev:saved.rev,requestId:crypto.randomUUID()}):null);
  });
  update();
  return {member:current,update};
}
function editRate() {
  const {show,content,submit}=sheet('공동 정산 환율');
  const current=ledger().rate;
  const field=input('100엔당 원화',current?String(current.value/100):'','decimal');
  field.placeholder='직접 입력';
  const info=quiet(current?name(current.by)+' · '+stamp(jst(new Date(current.updated)))+' 설정':'아직 설정한 환율이 없어요.');
  const reference=group('exp-ref',quiet('Frankfurter 참고 환율 조회 중…'));
  const preview=el('p','exp-hint');
  const read=()=>{
    if (!/^\d{1,4}([.,]\d{1,2})?$/.test(field.value)) return null;
    const [whole,fraction='']=field.value.split(/[.,]/);
    return Number(whole)*100+Number(fraction.padEnd(2,'0'));
  };
  function compare() {
    const before=settle(rows(),current?.value), next=settle(rows(),read());
    preview.textContent='저장하면 엔화 경비를 다시 계산해요. 직접 입력한 원화 청구액은 그대로 유지돼요.';
    if (validRate(read())) preview.textContent+='\n합계 '+(before.missing?'환산 대기':krw(before.total))+' → '+krw(next.total)+'\n'+name(me())+' · '+netText(next.people[me()].net);
  }
  field.oninput=compare;
  compare();
  content.append(info,group('exp-line exp-fx','100엔 =',field,'원'),reference,preview);
  submit('공동 환율 저장',async()=>{
    if (!validRate(read())) throw new Error('100엔당 원화 금액을 소수 둘째 자리까지 입력해 주세요.');
    await sync.saveLedger({op:'settlementRate',value:read(),rev:current?.rev || 0,requestId:crypto.randomUUID()});
    dialog.close();
    notify('일행의 정산 환율을 저장했어요.');
  });
  show();
  refreshFx().then(quote=>{
    const value=Math.round(quote?.rate*10000);
    if (!validRate(value)) {
      reference.replaceChildren(quiet('참고 환율을 불러오지 못했어요. 직접 입력할 수 있어요.'));
      return;
    }
    reference.replaceChildren(quiet('Frankfurter · '+quote.date+' 기준'),button(rateText(value)+' 입력','exp-text',()=>{
      field.value=String(value/100);
      compare();
    }));
  });
}

// Only unacknowledged additions are persisted. One key per request lets
// separate tabs enqueue independently and safely replay a lost response.
function forget(row) {
  drafts.delete(row.requestId);
  try { localStorage.removeItem(namespace+':'+row.requestId); } catch {}
}
function review(row) {
  const {show,content}=sheet('저장 대기 내역');
  content.append(el('h3','',entryName(row)+' · '+price(row)),quiet(name(row.payer)+' · '+stamp(row.at)),
    el('p','exp-alert',row.error),...(row.kind==='expense'?[button('확인 후 수정하기','exp-save',()=>edit(row,row))]:[]),
    button('이 기기의 대기 내역 삭제','exp-remove',()=>{
      if (!confirm('아직 공유되지 않은 이 기록을 삭제할까요?')) return;
      forget(row);
      dialog.close();
      render();
    }));
  show();
}
async function flush() {
  if (sending || !ledger() || !sync.connected() || !navigator.onLine || document.hidden) return;
  sending=true;
  try {
    for (const row of drafts.values()) {
      if (row.error) continue;
      if (rows().some(r=>r.source===row.requestId)) { forget(row); continue; }
      try {
        await sync.saveLedger(row);
        forget(row);
        notify('저장했어요.');
      } catch (e) {
        if (![400,403,404,409,413].includes(e.status)) {
          notify('기기에 보관했어요. 연결되면 다시 저장해요.');
          break;
        }
        row.error=e.message;
        saveLocal(namespace+':'+row.requestId,row);
      }
    }
  } finally {
    sending=false;
    render();
  }
}
function loadDrafts() {
  drafts.clear();
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(namespace+':')) continue;
      const row=readLocal(key,null);
      if (row?.op==='expense' && !row.id && key===namespace+':'+row.requestId && !problem(row))
        drafts.set(row.requestId,row);
    }
  } catch {}
}
let member='';
async function refresh() {
  if (member!==me() || (me() && !namespace)) {
    const next=me();
    const key=await sync.ledgerKey();
    if (next!==me()) return;
    member=next;
    namespace=key;
    if (key) loadDrafts();
  }
  render();
  if (drafts.size) flush();
}
for (const [index,key] of ['capsule','airbnb'].entries()) {
  const item=$('booking-list').children[Object.keys(flights).length+index];
  const control=button('','exp-book',()=>{
    const saved=rows().find(row=>row.booking===key);
    const blocked=pending().find(row=>row.booking===key);
    showView('expenses');
    changePanel('history');
    if (blocked) return;
    edit(saved || {booking:key});
  });
  control.hidden=true;
  bookingButtons[key]=control;
  item.append(control);
}

window.addEventListener('trip-ledger',refresh);
window.addEventListener('online',refresh);
window.addEventListener('offline',render);
window.addEventListener('storage',event=>{
  if (namespace && event.key?.startsWith(namespace+':') && !sending) { loadDrafts(); refresh(); }
});
document.addEventListener('visibilitychange',()=>{ if (!document.hidden) refresh(); });
setInterval(()=>{if (drafts.size) flush();},12000);
refresh();
