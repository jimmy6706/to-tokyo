(() => {
  'use strict';

  const locations = {
    tokyo: {name:'도쿄', lat:35.69, lon:139.75, area:'tokyo/13106'},
    yokohama: {name:'요코하마', lat:35.45, lon:139.64, area:'kanagawa/14104'},
    narita: {name:'나리타', lat:35.78, lon:140.31, area:'chiba/12211'}
  };
  const cityFor = day => locations[day.id === '17' ? 'yokohama' : day.id === '20' ? 'narita' : 'tokyo'];
  const cache = new Map();
  const weatherKey = day => 'tokyo-dec26-forecast-' + day.id;
  const fetching = new Set();
  const attempted = new Map();
  const weatherStatus = new Map();
  const stamp = new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Tokyo',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const hours = {16:[19,21,23],17:[10,15,17],18:[8,16,19],19:[10,17,21],20:[8,9,11]};
  const forecastAge = 6 * 3600000;
  function weatherLabel(code) {
    if (code === 0) return '☀️ 맑음';
    if ([1,2].includes(code)) return '🌤️ 구름 조금';
    if (code === 3) return '☁️ 흐림';
    if ([45,48].includes(code)) return '🌫️ 안개';
    if ([95,96,99].includes(code)) return '⛈️ 뇌우';
    if ([71,73,75,77,85,86].includes(code)) return '🌨️ 눈';
    if ([51,53,55,56,57].includes(code)) return '🌦️ 이슬비';
    if ([61,63,65,66,67,80,81,82].includes(code)) return '🌧️ 비';
    return '';
  }
  function out(label,href,cls = '') {
    const link = el('a',cls,label);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  function rangeStatus(day) {
    const delta = (Date.parse(isoDate(day))-Date.parse(japanTime().date))/86400000;
    return delta < 0 ? '지난 일정' : delta >= 16 ? '예보 범위 밖' : '';
  }
  const percent = n => Number.isFinite(n) && n>=0 && n<=100 ? Math.round(n)+'%' : '';
  function validForecast(row,day) {
    return row?.date === isoDate(day) && row.city === cityFor(day).name && weatherLabel(row.code)
      && Number.isFinite(row.min) && Number.isFinite(row.max) && row.min <= row.max
      && Number.isFinite(row.at) && row.at <= Date.now() && Date.now()-row.at<forecastAge && Array.isArray(row.hours);
  }
  function forecast(day) {
    const row = cache.get(day.id) || readLocal(weatherKey(day),null);
    if (!rangeStatus(day) && validForecast(row,day)) return row;
  }
  async function refreshWeather(day) {
    if (fetching.has(day.id) || rangeStatus(day) || !navigator.onLine) return paintWeather(day);
    const city = cityFor(day);
    fetching.add(day.id);
    attempted.set(day.id,Date.now());
    weatherStatus.delete(day.id);
    paintWeather(day);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(),9000);
    try {
      const date = isoDate(day);
      const query = new URLSearchParams({latitude:city.lat,longitude:city.lon,timezone:'Asia/Tokyo',start_date:date,end_date:date,
        daily:'weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max,sunrise,sunset',
        hourly:'temperature_2m,apparent_temperature,precipitation_probability'});
      const result = await fetch('https://api.open-meteo.com/v1/forecast?' + query,{cache:'no-store',signal:controller.signal});
      if (!result.ok) throw new Error();
      const {daily,hourly,timezone} = await result.json();
      if (timezone !== 'Asia/Tokyo' || daily.time[0] !== date) throw new Error();
      const time = value => value?.startsWith(date+'T') ? value.slice(11,16) : '';
      const row = {date,city:city.name,code:daily.weather_code[0],min:daily.temperature_2m_min[0],max:daily.temperature_2m_max[0],
        rain:daily.precipitation_probability_max?.[0],rise:time(daily.sunrise?.[0]),set:time(daily.sunset?.[0]),at:Date.now(),hours:[]};
      for (const hour of hours[day.id]) {
        const label = String(hour).padStart(2,'0') + ':00';
        const i = hourly?.time?.indexOf(date+'T'+label);
        if (i >= 0 && Number.isFinite(hourly.temperature_2m?.[i])) row.hours.push({label,temp:hourly.temperature_2m[i],
          feels:hourly.apparent_temperature?.[i],rain:hourly.precipitation_probability?.[i]});
      }
      if (!validForecast(row,day)) throw new Error();
      cache.set(day.id,row);
      saveLocal(weatherKey(day),row);
    } catch {
      weatherStatus.set(day.id,'갱신 실패');
    } finally {
      fetching.delete(day.id);
      clearTimeout(timeout);
      paintWeather(day);
    }
  }
  function paintWeather(day) {
    if (day !== currentDay) return;
    const city = cityFor(day);
    const row = forecast(day);
    const blocked = rangeStatus(day);
    const status = blocked || (!navigator.onLine ? '오프라인' : fetching.has(day.id) ? '조회 중' : weatherStatus.get(day.id));
    const toggle = $('weather-toggle');
    const temps = row ? Math.round(row.min) + '° / ' + Math.round(row.max) + '°' : '';
    const rain = row && percent(row.rain);
    toggle.replaceChildren(el('span','',row ? (status ? '저장본' : weatherLabel(row.code).split(' ')[0]) : city.name),
      el('span','temps',row ? temps : status || '날씨'));
    if (row && rain) toggle.append(el('span','rain-chance','강수 '+rain));
    toggle.setAttribute('aria-label',[city.name,'날씨 예보',temps,rain && '강수 '+rain,status].filter(Boolean).join(' '));
    const box = $('day-weather');
    const link = out('', 'https://weathernews.jp/onebox/tenki/' + city.area + '/', 'weather-card');
    const heading = el('span','weather-meta',city.name + ' · ' + day.date + (row ? ' 예보' : ''));
    heading.append(el('span','','상세 날씨 ↗'));
    link.append(heading);
    if (row) {
      const range = el('span','weather-range');
      range.append(el('strong','',weatherLabel(row.code)),el('span','','최저 '+Math.round(row.min)+'° · 최고 '+Math.round(row.max)+'°'));
      const extras = [row.rise && '일출 ' + row.rise,row.set && '일몰 ' + row.set,rain && '강수 최대 ' + rain];
      link.append(range,el('span','sun-times',extras.filter(Boolean).join('  ·  ')));
      const slots = el('span','hourly');
      for (const h of row.hours) {
        const slot = el('span');
        slot.append(el('strong','',h.label + ' · ' + Math.round(h.temp)+'°'));
        if (Number.isFinite(h.feels)) slot.append(el('span','','체감 '+Math.round(h.feels)+'°'));
        if (percent(h.rain)) slot.append(el('span','','강수 '+percent(h.rain)));
        slots.append(slot);
      }
      if (slots.childElementCount) link.append(slots);
    }
    const footer = el('div','weather-footer');
    const refresh = button('새로고침','trip-text',() => refreshWeather(day));
    refresh.disabled = fetching.has(day.id) || !navigator.onLine;
    footer.append(out('Open-Meteo','https://open-meteo.com/'),el('span','',[status,row && '조회 '+stamp.format(row.at)].filter(Boolean).join(' · ')));
    if (!blocked) footer.append(refresh);
    box.replaceChildren(link,footer);
  }
  function weather(day) {
    if (!day) return;
    const row = forecast(day);
    const last = Math.max(row?.at || 0,attempted.get(day.id)||0);
    if (!document.hidden && Date.now()-last>(row ? 1800000 : 120000)) refreshWeather(day);
    else paintWeather(day);
  }
  window.addEventListener('offline',()=>paintWeather(currentDay));
  window.addEventListener('online',()=>{attempted.clear();weather(currentDay);});

  const localGuideKey = (day,visit) => 'tokyo-dec26-guide-' + day.id + '/' + visit.id;
  function attachLocalNote(day,visit,block,preview) {
    if (document.body.dataset.tripServer) return;
    const key = localGuideKey(day,visit);
    const text = readLocal(key,visit.description);
    const display = block.querySelector('p');
    display.textContent = preview.textContent = text;
    const edit = button('메모 수정','trip-text',() => {
      const form = el('form','trip-form');
      const input = el('textarea');
      input.maxLength = 800;
      input.setAttribute('aria-label',visit.label + ' 메모');
      input.value = display.textContent;
      const original = input.value;
      const bar = el('div','trip-controls');
      const save = el('button','action','저장');
      bar.append(save,button('취소','action secondary',close));
      const status = el('span','trip-quiet','이 브라우저에 저장돼요.');
      form.append(input,bar,status);
      edit.hidden = true;
      block.append(form);
      input.focus();
      function close() { form.remove(); edit.hidden = false; edit.focus(); }
      form.onsubmit = event => {
        event.preventDefault();
        if (readLocal(key,visit.description) !== original) {
          status.textContent = '다른 탭에서 수정했어요. 최신 메모를 다시 열어 주세요.';
          return;
        }
        try { localStorage.setItem(key,JSON.stringify(input.value.trim())); }
        catch { status.textContent = '저장 공간을 확인해 주세요.'; return; }
        display.textContent = preview.textContent = input.value.trim();
        close();
      };
    });
    block.append(edit);
  }

  $('open-meals').onclick = () => {
    const list = $('meal-list');
    list.replaceChildren();
    for (const [idx, day] of days.entries()) {
      const meals = day.visits.filter(visit => ['lunch','dinner','cafe','snack'].includes(visit.activity));
      list.append(el('h3','meal-date','Day ' + (idx + 1) + ' · ' + day.date + ' (' + day.weekday + ')'));
      if (!meals.length) list.append(el('p','trip-quiet','예정된 식사 없음'));
      for (const visit of meals) {
        const jump = button('','meal-row',() => {
          $('meal-dialog').close();
          selectDay(day);
          showView('schedule',false);
          history.replaceState(null,'',shareUrl(visit));
          openVisit(visit.id);
        });
        jump.append(
          el('span','',visit.displayTime + ' · ' + activityTypes[visit.activity][1] + (visit.status === '식당 미정' ? ' (미정)' : '')),
          el('strong','',visit.label),
          chevron()
        );
        list.append(jump);
      }
    }
    $('meal-dialog').showModal();
  };

  /* Redesigned Shopping List */
  const shopKey = 'tokyo-dec26-shopping-v1';
  const itineraryStores = [...new Set(days.flatMap(day => day.visits.flatMap(visit => visit.stores || [])))];
  const todayStores = days.find(day => isoDate(day) === japanTime().date)?.visits.flatMap(v => v.stores || []) || [];
  const presetStores = [...new Set(['돈키호테 신주쿠 동남구점', ...todayStores,
    '유니클로 긴자점','무인양품 긴자점','GU','로손','세이조 이시이','아키하바라 라디오회관'])];
  const dialog = $('shop-dialog');
  const dialogBody = $('shop-dialog-body');
  const openedStores = new Set();
  const folded = new Set();
  let initializedFor = '';
  let quickPerson, quickStore;
  let selectedStoreChip = '';

  const serverMode = () => Boolean(document.body.dataset.tripServer);
  const serverHasShopping = () => Array.isArray(window.tripSync?.shopping());
  const useServerShop = () => serverMode() && serverHasShopping();

  function shoppingData() {
    if (useServerShop()) {
      return {products:window.tripSync.shopping() || [],stores:window.tripSync.stores() || []};
    }
    if (serverMode()) return {products:[],stores:[]};
    const local = readLocal(shopKey,{products:[],stores:[]});
    return {
      products: Array.isArray(local?.products) ? local.products : [],
      stores: Array.isArray(local?.stores) ? local.stores : []
    };
  }
  function shopNotice(text) {
    const notice = dialog.open ? $('shop-notice') : $('shop-storage');
    if (notice) notice.textContent = text;
  }
  function saveShop(payload,after) {
    if (useServerShop()) {
      return window.tripSync.saveShopping(payload,after);
    }
    if (serverMode()) return shopNotice('공동 목록이 연결된 뒤에 저장할 수 있어요.');
    const data = shoppingData();
    const rows = payload.op === 'store' ? data.stores : data.products;
    const key = payload.op === 'store' ? payload.store : payload.id;
    const index = rows.findIndex(row => row.id === key);
    if ((payload.id && index<0) || (payload.rev || 0) !== (rows[index]?.rev || 0)) {
      renderShopping();
      shopNotice('다른 탭에서 수정했어요. 최신 내용을 열어 다시 시도해 주세요.');
      return;
    }
    const removed = rows[index];
    if (payload.op === 'remove') {
      if (index >= 0) rows.splice(index,1);
    } else {
      const row = {...payload,id:key || (crypto.randomUUID ? crypto.randomUUID() : 'p-' + Date.now()),rev:(payload.rev || 0) + 1};
      if (index < 0) rows.push(row); else rows[index] = row;
    }
    try { localStorage.setItem(shopKey,JSON.stringify(data)); }
    catch { shopNotice('저장 공간이 부족하거나 브라우저 저장이 차단되어 있어요.'); return; }
    after?.();
    renderShopping();
    if (payload.op === 'remove' && removed) localNotice('품목을 삭제했어요.',()=>{
      const data = shoppingData();
      if (data.products.some(item=>item.id===removed.id)) return;
      data.products.splice(index,0,removed);
      if (saveLocal(shopKey,data)) {folded.delete(removed.store);renderShopping();}
      else localNotice('저장 공간이 부족해요.');
    });
  }

  /* Quick Inline Add Bar */
  function buildQuickBar() {
    const bar = $('shop-quick-bar');
    if (!bar || bar.childElementCount) return;
    const form = el('form');
    form.className = 'shop-fast';
    const title = el('input');
    title.placeholder = '살 물건 입력';
    title.setAttribute('aria-label','빠른 상품명');
    title.enterKeyHint = 'done';
    title.maxLength = 120;
    title.required = true;
    const storeSel = quickStore = el('select');
    storeSel.setAttribute('aria-label','구매 매장');
    const allChoices = [...new Set([...presetStores, ...itineraryStores, '기타 매장'])];
    for (const s of allChoices) storeSel.add(new Option(s, s));
    const personSel = quickPerson = el('select');
    personSel.setAttribute('aria-label','구매자');
    for (const p of people) personSel.add(new Option(p.name, p.id));
    personSel.value = window.tripSync?.member() || people[0].id;
    const addBtn = el('button','action','추가');
    addBtn.type = 'submit';
    form.append(title, storeSel, personSel, addBtn);
    form.onsubmit = async event => {
      event.preventDefault();
      const val = title.value.trim();
      if (!val || addBtn.disabled) return;
      addBtn.disabled = true;
      const storeName = storeSel.value;
      try {
        await saveShop({
          op:'product', rev:0, person:personSel.value, store:storeName,
          title:val, japanese:'', url:'', barcode:'', photo:'', memo:'', done:false
        }, () => {
          openedStores.add(storeName);
          folded.delete(storeName);
          resetFilters();
          if (title.value.trim() === val) title.value = '';
        });
      } finally { addBtn.disabled=false; }
    };
    bar.append(form);
  }
  buildQuickBar();

  function resetFilters() {
    selectedStoreChip = '';
    $('shop-status-filter').value = 'all';
    $('shop-search').value = '';
    $('shop-person').value = '';
  }
  function editor(title) {
    $('shop-dialog-title').textContent = title;
    dialogBody.replaceChildren();
    const form = el('form','trip-form');
    const notice = el('p','trip-quiet');
    notice.id = 'shop-notice';
    notice.setAttribute('role','status');
    dialogBody.append(form,notice);
    if (!dialog.open) dialog.showModal();
    return form;
  }
  function inputField(form,label,name,value,max,tag = 'input') {
    const wrapper = el('label','',label);
    const input = el(tag);
    input.name = name;
    input.value = value || '';
    if (max) input.maxLength = max;
    wrapper.append(input);
    form.append(wrapper);
    return input;
  }
  function urlValue(input) {
    if (!input.value.trim()) return '';
    try {
      const url = new URL(input.value.trim());
      if (['http:','https:'].includes(url.protocol) && !url.username && !url.password) return url.href;
    } catch {}
    input.setCustomValidity('http 또는 https 상품·쿠폰 주소를 입력해 주세요.');
    input.reportValidity();
    input.oninput = () => input.setCustomValidity('');
    return null;
  }
  function addSave(form) {
    const save = el('button','action','저장');
    save.type = 'submit';
    form.append(save);
  }
  function editStore(name) {
    const old = shoppingData().stores.find(row => row.store === name);
    const form = editor(name + ' · 면세 메모');
    const memo = inputField(form,'면세·쿠폰 메모','memo',old?.memo,800,'textarea');
    memo.placeholder = '면세 창구 위치, 필요 서류, 금액 조건, 쿠폰 사용 시점 등';
    const url = inputField(form,'쿠폰 또는 매장 안내 링크','url',old?.url,2048);
    url.type = 'url';
    addSave(form);
    form.onsubmit = event => {
      event.preventDefault();
      const href = urlValue(url);
      if (href !== null) saveShop({op:'store',store:name,memo:memo.value.trim(),url:href,rev:old?.rev || 0},() => {
        openedStores.add(name);
        $('shop-person').value = '';
        $('shop-search').value = '';
        dialog.close();
      });
    };
  }
  async function smallPhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const scale = Math.min(1,420/Math.max(img.width,img.height));
      const thumb = canvas(Math.max(1,Math.round(img.width*scale)),Math.max(1,Math.round(img.height*scale)));
      const ctx = thumb.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0,0,thumb.width,thumb.height);
      ctx.drawImage(img,0,0,thumb.width,thumb.height);
      for (const quality of [.8,.55,.3]) {
        const encoded = thumb.toDataURL('image/jpeg',quality);
        if (encoded.length <= 64000) return encoded;
      }
      throw new Error();
    } finally { URL.revokeObjectURL(url); }
  }
  function productForm(old,store = '') {
    const form = editor(old ? '품목 수정' : '상세 품목 추가');
    const person = inputField(form,'누구의 품목인가요?','person','','','select');
    for (const p of people) person.add(new Option(p.name,p.id));
    person.value = old?.person || $('shop-person').value || window.tripSync?.member() || people[0].id;
    const title = inputField(form,'상품명','title',old?.title,120);
    title.required = true;
    const shop = inputField(form,'매장','store',old?.store || store,80);
    shop.required = true;
    shop.placeholder = '아래 버튼 선택 또는 직접 입력';

    const presets = el('div','store-preset-row');
    for (const s of [...new Set([...presetStores, ...itineraryStores])]) {
      presets.append(button(s, 'store-preset-btn', () => { shop.value = s; }));
    }
    form.append(presets);

    const memo = inputField(form,'메모 (옵션 · 수량)','memo',old?.memo,800,'textarea');
    memo.placeholder = '색상, 수량, 사이즈 등';

    const extra = el('details','item-extra');
    extra.open = Boolean(old?.japanese || old?.url || old?.barcode || old?.photo);
    extra.append(el('summary','','일본어명 · 사진 · 바코드 · 링크 (직원 보여주기용)'));
    const japanese = inputField(extra,'일본어 상품명','japanese',old?.japanese,120);
    const url = inputField(extra,'Payke 또는 상품 링크','url',old?.url,2048);
    url.placeholder = '복사한 링크 붙여넣기';
    url.addEventListener('paste',event => {
      const value = event.clipboardData?.getData('text/plain') || '';
      const match = value.match(/https?:\/\/[^\s<>"]+/i);
      if (match && value.trim() !== match[0]) {
        event.preventDefault();
        url.value = match[0];
        url.setCustomValidity('');
      }
    });
    url.type = 'url';
    const barcode = inputField(extra,'JAN 바코드','barcode',old?.barcode,13);
    barcode.pattern = '([0-9]{8}|[0-9]{13})';
    barcode.inputMode = 'numeric';
    barcode.placeholder = '8자리 또는 13자리';
    const photo = inputField(extra,'상품 사진','photo');
    photo.type = 'file';
    photo.accept = 'image/*';
    form.append(extra);

    addSave(form);
    form.onsubmit = async event => {
      event.preventDefault();
      const href = urlValue(url);
      if (href === null) return;
      if (!title.value.trim() || !shop.value.trim()) { shopNotice('상품명과 매장을 입력해 주세요.'); return; }
      const save = form.querySelector('[type=submit]');
      save.disabled = true;
      try {
        const image = photo.files[0] ? await smallPhoto(photo.files[0]) : old?.photo || '';
        if (!dialog.open || !form.isConnected) return;
        await saveShop({op:'product',id:old?.id,rev:old?.rev || 0,person:person.value,store:shop.value.trim(),
          title:title.value.trim(),japanese:japanese.value.trim(),url:href,barcode:barcode.value,photo:image,memo:memo.value.trim(),done:old?.done || false},() => {
          openedStores.add(shop.value.trim());
          folded.delete(shop.value.trim());
          resetFilters();
          dialog.close();
        });
      } catch { shopNotice('사진을 읽을 수 없어요. JPG 또는 PNG로 다시 선택해 주세요.'); }
      finally { save.disabled = false; }
    };
  }
  function showProduct(row) {
    $('shop-dialog-title').textContent = '직원에게 보여주기';
    const name = el('p','jp-large',row.japanese || row.title);
    if (row.japanese) name.lang = 'ja';
    dialogBody.replaceChildren(name);
    if (row.photo) {
      const image = el('img','product-large');
      image.src = row.photo; image.alt = row.title;
      dialogBody.append(image);
    }
    if (row.japanese) dialogBody.append(el('p','',row.title));
    if (row.barcode) dialogBody.append(el('p','', 'JAN ' + row.barcode));
    if (row.memo) dialogBody.append(el('p','note-text',row.memo));
    if (row.url) dialogBody.append(out('상품 링크 열기 ↗',row.url,'link'));
    dialog.showModal();
  }
  function productMenu(row) {
    const menu = el('details','row-menu');
    const toggle = el('summary');
    toggle.setAttribute('aria-label', row.title + ' 메뉴');
    const options = el('div','row-options');
    options.append(
      button('직원 화면','',() => { menu.open = false; showProduct(row); }),
      button('수정','',() => { menu.open = false; productForm(row); }),
      button('삭제','',() => {
        menu.open = false;
        if (!confirm(row.title + ' 품목을 삭제할까요?')) return;
        if (useServerShop()) window.tripSync.removeProduct(row);
        else saveShop({op:'remove',id:row.id,rev:row.rev});
      })
    );
    menu.append(toggle, options);
    return menu;
  }
  function productRow(row) {
    const li = el('li','shop-item');
    const check = el('input');
    check.type = 'checkbox';
    check.setAttribute('aria-label',row.title + ' 구매 완료');
    check.checked = row.done;
    check.onchange = () => {
      check.checked = row.done;
      saveShop({...row,op:'product',done:!row.done});
    };
    const show = button('','product-show',() => showProduct(row));
    const copy = el('span');
    copy.append(el('strong','',row.title));
    if (row.japanese) copy.append(el('span','jp-name',row.japanese));
    const author = row.author && row.author !== row.person && people.find(p=>p.id===row.author);
    const meta = [people.find(p => p.id === row.person)?.name, author && author.name + ' 작성', row.memo].filter(Boolean).join(' · ');
    if (meta) copy.append(el('small','',meta));
    if (row.photo) {
      const image = el('img');
      image.src = row.photo; image.alt = ''; image.loading = 'lazy';
      show.append(image);
    }
    show.append(copy);
    li.dataset.bought = String(row.done);
    li.append(check,show,productMenu(row));
    return li;
  }
  function allStores(data) {
    return [...new Set([...data.products.map(x => x.store),...data.stores.map(x => x.store),...itineraryStores])];
  }
  function renderShopping() {
    const blocked = serverMode() && !useServerShop();
    $('add-product').disabled = $('add-store-note').disabled = blocked;
    $('shop-quick-bar').hidden = blocked;
    const data = shoppingData();
    if (blocked) {
      $('shop-storage').textContent = '공동 목록 연결 대기 · 연결 후 추가할 수 있어요.';
      $('store-list').replaceChildren();
      $('shop-store-chips').replaceChildren();
      $('shop-count').textContent = '';
      return;
    }
    const member = window.tripSync?.member();
    if (member && initializedFor !== member) {
      quickPerson.value = initializedFor = member;
    }
    for (const store of allStores(data)) {
      if (![...quickStore.options].some(o=>o.value===store)) quickStore.add(new Option(store,store));
    }
    const person = $('shop-person').value;
    const statusFilter = $('shop-status-filter').value;
    const term = $('shop-search').value.trim().toLocaleLowerCase();

    const filteredAll = data.products.filter(row =>
      (!person || person === row.person) &&
      (statusFilter === 'all' || (statusFilter === 'done' ? row.done : !row.done)) &&
      [row.title,row.store,row.japanese,row.barcode,row.memo].some(text => text?.toLocaleLowerCase().includes(term))
    );

    const activeStoreNames = [...new Set([
      ...data.products.map(x => x.store),
      ...data.stores.filter(s => s.memo || s.url).map(s => s.store)
    ])];

    if (!activeStoreNames.includes(selectedStoreChip)) selectedStoreChip = '';
    // Store chips bar
    const chipBar = $('shop-store-chips');
    chipBar.replaceChildren();
    if (activeStoreNames.length) {
      const allChip = button('전체 (' + data.products.length + ')', 'shop-chip' + (!selectedStoreChip ? ' is-active' : ''), () => {
        selectedStoreChip = ''; renderShopping();
      });
      chipBar.append(allChip);
      for (const name of activeStoreNames) {
        const count = data.products.filter(p => p.store === name).length;
        const chip = button(name + (count ? ' ' + count : ''), 'shop-chip' + (selectedStoreChip === name ? ' is-active' : ''), () => {
          selectedStoreChip = selectedStoreChip === name ? '' : name;
          if (selectedStoreChip) { quickStore.value = name; folded.delete(name); }
          renderShopping();
        });
        chipBar.append(chip);
      }
    }

    const visibleNames = allStores(data).filter(name => {
      if (selectedStoreChip) return name === selectedStoreChip;
      if (term) return filteredAll.some(r => r.store === name) || name.toLocaleLowerCase().includes(term);
      const hasContent = filteredAll.some(r => r.store === name) || (!person && statusFilter === 'all' && data.stores.some(s => s.store === name && (s.memo || s.url)));
      return hasContent || (!person && statusFilter==='all' && openedStores.has(name));
    });

    const visible = filteredAll.filter(row=>!selectedStoreChip || row.store===selectedStoreChip);
    const totalDone = visible.filter(r=>r.done).length;
    $('shop-count').textContent = statusFilter==='all' ? totalDone + ' / ' + visible.length + '개 구매 완료' :
      (statusFilter==='todo' ? '미구매 ' : '구매 완료 ') + visible.length + '개';
    $('shop-storage').textContent = useServerShop()
      ? (window.tripSync.connected() ? '일행과 공유 중' : '연결 끊김 · 이전 내용')
      : '이 브라우저에만 저장돼요.';
    const list = $('store-list');
    list.replaceChildren();
    for (const name of visibleNames) {
      const rows = filteredAll.filter(row => row.store === name).sort((a,b)=>Number(a.done)-Number(b.done));
      const note = data.stores.find(row => row.store === name);
      const group = el('details','shop-group');
      group.dataset.store = name;
      group.open = !folded.has(name);
      group.ontoggle = () => {
        if (!group.isConnected) return;
        if (group.open) folded.delete(name);
        else folded.add(name);
      };
      const head = el('summary','');
      head.append(el('strong','',name),el('span','store-count',rows.filter(row => row.done).length + '/' + rows.length),chevron());
      const detail = el('div','store-body');
      if (note?.memo) detail.append(el('p','store-memo',note.memo));
      const bar = el('div','store-actions-bar');
      if (note?.url) bar.append(out('쿠폰·매장 안내 ↗',note.url,'link'));
      bar.append(
        button('＋ 품목 추가','trip-text',() => productForm(null,name)),
        button('면세 메모 ' + (note ? '수정' : '쓰기'),'trip-text',() => editStore(name))
      );
      detail.append(bar);
      const items = el('ul');
      if (rows.length) items.append(...rows.map(productRow));
      else items.append(el('li','pack-empty',person || term || statusFilter!=='all' ? '조건에 맞는 품목이 없어요.' : '아직 담은 품목이 없어요.'));
      detail.append(items);
      group.append(head,detail);
      list.append(group);
    }
    if (!visibleNames.length) {
      const emptyBox = el('div','empty-filter');
      emptyBox.append(el('p','trip-quiet', term || person || statusFilter!=='all' ? '조건에 맞는 품목이 없어요.' : '상품명을 입력하거나 매장을 골라 첫 품목을 담아 보세요.'));
      const quickStores = el('div','store-preset-row');
      quickStores.style.marginTop = '8px';
      for (const s of presetStores) {
        quickStores.append(button('＋ ' + s, 'store-preset-btn', () => productForm(null, s)));
      }
      if (!term && !person && statusFilter==='all') emptyBox.append(quickStores);
      else emptyBox.append(button('필터 초기화','trip-text',()=>{resetFilters();renderShopping();}));
      list.append(emptyBox);
    }
  }
  function openStore(name) {
    openedStores.add(name);
    selectedStoreChip = '';
    $('shop-person').value = '';
    $('shop-status-filter').value = 'all';
    $('shop-search').value = '';
    folded.delete(name);
    showView('shopping');
    quickStore.value = name;
    const group = [...$('store-list').children].find(node => node.dataset.store === name);
    if (group) { group.open = true; focusStop(group.firstElementChild); }
  }
  for (const p of people) $('shop-person').add(new Option(p.name,p.id));
  $('shop-person').onchange = () => {quickPerson.value = $('shop-person').value || window.tripSync?.member() || people[0].id; renderShopping();};
  $('shop-status-filter').onchange = renderShopping;
  $('shop-search').oninput = renderShopping;
  $('add-product').onclick = () => productForm(null, selectedStoreChip);
  $('add-store-note').onclick = () => {
    const form = editor('매장 면세·쿠폰 메모');
    const name = inputField(form,'매장명','store',selectedStoreChip,80);
    name.required = true;
    const presets = el('div','store-preset-row');
    for (const s of [...new Set([...presetStores, ...itineraryStores])]) {
      presets.append(button(s, 'store-preset-btn', () => { name.value = s; }));
    }
    form.append(presets);
    const next = el('button','action','메모 열기');
    next.type = 'submit';
    form.append(next);
    form.onsubmit = event => {
      event.preventDefault();
      if (name.value.trim()) editStore(name.value.trim());
    };
    name.focus();
  };
  window.tripPlanner = {weather,attachLocalNote,renderShopping,openStore,shopNotice};
  window.addEventListener('storage',event => {
    if (!useServerShop() && event.key === shopKey) renderShopping();
  });
  document.addEventListener('DOMContentLoaded',() => {
    renderShopping();
  });
  setInterval(() => { if (!document.hidden && currentView === 'schedule') weather(currentDay); },1800000);
  document.addEventListener('visibilitychange',() => {
    if (!document.hidden && currentView === 'schedule') weather(currentDay);
  });
})();

// The authenticated server page and personal notes must not go into the public shell cache.
window.addEventListener('load',async()=>{
  const info = $('offline-info');
  if (document.body.hasAttribute('data-session-page')) {
    info.textContent = '로그인 페이지는 오프라인으로 저장되지 않아요. 바우처는 미리 열어 두세요.';
    return;
  }
  if (location.protocol === 'file:') {
    info.textContent = '기본 일정은 이 폴더에서 오프라인으로 볼 수 있어요.';
    return;
  }
  try {
    if (!('serviceWorker' in navigator)) throw new Error();
    const registration = await navigator.serviceWorker.register('./sw.js');
    const update = () => {
      if (registration.active) info.textContent = '이 기기에서 기본 일정과 예약 안내를 오프라인으로 볼 수 있어요. 바우처는 따로 열어 두세요.';
      else if (registration.installing?.state === 'redundant') info.textContent = '오프라인 준비 실패 · 연결 후 다시 열어 주세요.';
    };
    registration.installing?.addEventListener('statechange',update);
    navigator.serviceWorker.ready.then(update);
    update();
  } catch { info.textContent = '오프라인 준비를 확인할 수 없어요.'; }
});
