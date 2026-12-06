(() => {
  'use strict';

  const locations = {
    tokyo: {name:'도쿄', lat:35.69, lon:139.75, area:'tokyo/13106'},
    yokohama: {name:'요코하마', lat:35.45, lon:139.64, area:'kanagawa/14104'},
    narita: {name:'나리타', lat:35.78, lon:140.31, area:'chiba/12211'}
  };
  const cityFor = day => locations[day.id === '17' ? 'yokohama' : day.id === '20' ? 'narita' : 'tokyo'];
  // Snapshot from the same Open-Meteo daily endpoint used by the refresh button.
  const initialForecast = {
    "16": {
        "code": 3,
        "min": -0.2,
        "max": 7.4,
        "rain": 31,
        "rise": "06:43",
        "set": "16:29",
        "at": 1796562573946
    },
    "17": {
        "code": 80,
        "min": 4.1,
        "max": 8.3,
        "rain": 36,
        "rise": "06:44",
        "set": "16:30",
        "at": 1796562573946
    },
    "18": {
        "code": 3,
        "min": 5.2,
        "max": 14.7,
        "rain": 27,
        "rise": "06:44",
        "set": "16:29",
        "at": 1796562573946
    },
    "19": {
        "code": 80,
        "min": 5.6,
        "max": 12.8,
        "rain": 27,
        "rise": "06:45",
        "set": "16:30",
        "at": 1796562573946
    },
    "20": {
        "code": 81,
        "min": 8.8,
        "max": 12.0,
        "rain": 24,
        "rise": "06:44",
        "set": "16:28",
        "at": 1796562573946
    }
};
  const weatherKey = day => 'tokyo-dec26-forecast-' + day.id;
  const fetching = new Set();
  const attempted = new Map();
  const weatherStatus = new Map();
  const stamp = new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Tokyo',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});

  function weatherLabel(code) {
    if (code === 0) return '☀️ 맑음';
    if (code === 1 || code === 2) return '🌤️ 구름 조금';
    if (code === 3) return '☁️ 흐림';
    if (code === 45 || code === 48) return '🌫️ 안개';
    if (code >= 95) return '⛈️ 뇌우';
    if ([71,73,75,77,85,86].includes(code)) return '🌨️ 눈';
    if ([51,53,55,56,57].includes(code)) return '🌦️ 이슬비';
    if ([61,63,65,66,67,80,81,82].includes(code)) return '🌧️ 비';
    return '예보 대기';
  }
  function out(label,href,cls = '') {
    const link = el('a',cls,label);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }
  async function refreshWeather(day) {
    if (fetching.has(day.id)) return;
    const city = cityFor(day);
    fetching.add(day.id);
    attempted.set(day.id,Date.now());
    weatherStatus.set(day.id,'조회 중…');
    paintWeather(day);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(),10000);
    try {
      const date = isoDate(day);
      const query = new URLSearchParams({latitude:city.lat,longitude:city.lon,timezone:'Asia/Tokyo',
        start_date:date,end_date:date,daily:'weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max,sunrise,sunset'});
      const result = await fetch('https://api.open-meteo.com/v1/forecast?' + query,{cache:'no-store',signal:controller.signal});
      if (!result.ok) throw new Error();
      const {daily} = await result.json();
      const i = daily.time.indexOf(date);
      const values = [daily.weather_code[i],daily.temperature_2m_min[i],daily.temperature_2m_max[i]];
      if (i < 0 || !values.every(Number.isFinite) || !daily.sunrise[i] || !daily.sunset[i]) throw new Error();
      const row = {code:values[0],min:values[1],max:values[2],rain:daily.precipitation_probability_max[i],
        rise:daily.sunrise[i].slice(11,16),set:daily.sunset[i].slice(11,16),at:Date.now()};
      initialForecast[day.id] = row;
      saveLocal(weatherKey(day),row);
      weatherStatus.set(day.id,'');
    } catch {
      weatherStatus.set(day.id,'갱신 실패 · 저장된 예보');
    } finally {
      fetching.delete(day.id);
      clearTimeout(timeout);
      paintWeather(day);
    }
  }
  function forecast(day) {
    const saved = readLocal(weatherKey(day),null);
    return saved?.at > initialForecast[day.id].at ? saved : initialForecast[day.id];
  }
  function paintWeather(day) {
    if (day !== currentDay) return;
    const city = cityFor(day);
    const row = forecast(day);
    const box = $('day-weather');
    const link = out('', 'https://weathernews.jp/onebox/tenki/' + city.area + '/', 'weather-card');
    const heading = el('span','weather-meta',city.name + ' · ' + day.date);
    heading.append(el('span','','상세 날씨 · 레이더 ↗'));
    const range = el('span','weather-range');
    range.append(el('strong','',weatherLabel(row.code)),el('span','',Math.round(row.min) + '° / ' + Math.round(row.max) + '°'));
    const extras = ['일출 ' + row.rise,'일몰 ' + row.set];
    if (Number.isFinite(row.rain)) extras.push('강수 ' + row.rain + '%');
    link.append(heading,range,el('span','sun-times',extras.join('  ·  ')));
    const footer = el('div','weather-footer');
    const refresh = button('새로고침','trip-text',() => refreshWeather(day));
    refresh.disabled = fetching.has(day.id);
    footer.append(out('Open-Meteo','https://open-meteo.com/'),el('span','',(weatherStatus.get(day.id) || '조회') + ' · ' + stamp.format(row.at)),refresh);
    box.replaceChildren(link,footer);
  }
  function weather(day) {
    paintWeather(day);
    if (Date.now() - (attempted.get(day.id) || 0) > 1800000 && !document.hidden) refreshWeather(day);
  }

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
    for (const day of days) {
      const meals = day.visits.filter(visit => ['lunch','dinner'].includes(visit.activity));
      list.append(el('h3','meal-date',day.date + ' (' + day.weekday + ')'));
      if (!meals.length) list.append(el('p','trip-quiet','예정된 식사 없음'));
      for (const visit of meals) {
        const jump = button('','meal-row',() => {
          $('meal-dialog').close();
          selectDay(day);
          history.replaceState(null,'',shareUrl(visit));
          openVisit(visit.id);
        });
        jump.append(el('span','',visit.displayTime + ' · ' + activityTypes[visit.activity][1]),el('strong','',visit.label + (visit.status === '식당 미정' ? ' (미정)' : '')),chevron());
        list.append(jump);
      }
    }
    $('meal-dialog').showModal();
  };

  const shopKey = 'tokyo-dec26-shopping-v1';
  const storeNames = [...new Set(days.flatMap(day => day.visits.flatMap(visit => visit.stores || [])))];
  const dialog = $('shop-dialog');
  const dialogBody = $('shop-dialog-body');
  let openedStores = new Set();
  const shared = () => Boolean(document.body.dataset.tripServer);
  function shoppingData() {
    if (!shared()) return readLocal(shopKey,{products:[],stores:[]});
    return {products:window.tripSync?.shopping() || [],stores:window.tripSync?.stores() || []};
  }
  const ready = () => !shared() || Array.isArray(window.tripSync?.shopping());
  function shopNotice(text) {
    const notice = dialog.open ? $('shop-notice') : $('shop-storage');
    if (notice) notice.textContent = text;
  }
  function saveShop(payload,after) {
    if (!ready()) return;
    if (shared()) {
      return window.tripSync.saveShopping(payload,after);
    }
    const data = shoppingData();
    const rows = payload.op === 'store' ? data.stores : data.products;
    const key = payload.op === 'store' ? payload.store : payload.id;
    const index = rows.findIndex(row => row.id === key);
    if ((payload.rev || 0) !== (rows[index]?.rev || 0)) {
      shopNotice('다른 탭에서 수정했어요. 최신 내용을 열어 다시 시도해 주세요.');
      renderShopping();
      return;
    }
    if (payload.op === 'remove') rows.splice(index,1);
    else {
      const row = {...payload,id:key || crypto.randomUUID(),rev:(payload.rev || 0) + 1};
      if (index < 0) rows.push(row); else rows[index] = row;
    }
    try { localStorage.setItem(shopKey,JSON.stringify(data)); }
    catch { shopNotice('저장 공간이 부족하거나 브라우저 저장이 차단되어 있어요.'); return; }
    after?.();
    renderShopping();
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
    const form = editor(old ? '품목 수정' : '품목 추가');
    const person = inputField(form,'누구의 품목인가요?','person','','','select');
    for (const p of people) person.add(new Option(p.name,p.id));
    person.value = old?.person || $('shop-person').value || window.tripSync?.member() || people[0].id;
    const title = inputField(form,'상품명','title',old?.title,120);
    title.required = true;
    const shop = inputField(form,'매장','store',old?.store || store,80);
    shop.required = true;
    shop.placeholder = '목록에서 선택하거나 직접 입력';
    const choices = el('datalist');
    choices.id = 'store-suggestions';
    for (const name of allStores(shoppingData())) choices.append(new Option(name));
    shop.setAttribute('list',choices.id);
    form.append(choices);
    const japanese = inputField(form,'일본어 상품명','japanese',old?.japanese,120);
    const url = inputField(form,'Payke 또는 상품 링크','url',old?.url,2048);
    url.placeholder = '복사한 링크 또는 공유 문구 붙여넣기';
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
    const barcode = inputField(form,'JAN 바코드','barcode',old?.barcode,13);
    barcode.pattern = '([0-9]{8}|[0-9]{13})';
    barcode.inputMode = 'numeric';
    barcode.placeholder = '8자리 또는 13자리';
    const photo = inputField(form,'상품 사진','photo');
    photo.type = 'file';
    photo.accept = 'image/*';
    const memo = inputField(form,'품목 메모','memo',old?.memo,800,'textarea');
    memo.placeholder = '색상, 수량, 옵션 등';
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
          if ($('shop-person').value) $('shop-person').value = person.value;
          $('shop-search').value = '';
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
    copy.append(el('small','',people.find(p => p.id === row.person)?.name));
    if (row.photo) {
      const image = el('img');
      image.src = row.photo; image.alt = ''; image.loading = 'lazy';
      show.append(image);
    }
    show.append(copy);
    const actions = el('div','shop-actions');
    actions.append(button('수정','trip-text',() => productForm(row)),button('삭제','trip-text',() => {
      if (!confirm(row.title + ' 품목을 삭제할까요?')) return;
      if (shared()) window.tripSync.removeProduct(row);
      else saveShop({op:'remove',id:row.id,rev:row.rev});
    }));
    li.dataset.bought = String(row.done);
    li.append(check,show,actions);
    return li;
  }
  function allStores(data) {
    return [...new Set([...storeNames,...data.products.map(x => x.store),...data.stores.map(x => x.store)])];
  }
  function renderShopping() {
    const data = shoppingData();
    const person = $('shop-person').value;
    const term = $('shop-search').value.trim().toLocaleLowerCase();
    const selected = data.products.filter(row => (!person || person === row.person) &&
      [row.title,row.store,row.japanese,row.barcode,row.memo].some(text => text?.toLocaleLowerCase().includes(term)));
    const names = allStores(data).filter(name => (!term && !person) || selected.some(row => row.store === name) || (!person && name.toLocaleLowerCase().includes(term)));
    $('shop-count').textContent = selected.filter(row => row.done).length + ' / ' + selected.length + '개 구매 · 매장 ' + names.length + '곳';
    $('add-product').disabled = $('add-store-note').disabled = !ready();
    $('shop-storage').textContent = shared() ? ready() ? '일행과 함께 쓰는 목록' : '공동 쇼핑 저장소 연결 대기 중' : '이 브라우저에 저장되는 목록';
    const list = $('store-list');
    list.replaceChildren();
    for (const name of names) {
      const rows = selected.filter(row => row.store === name);
      const group = el('details','shop-group');
      group.dataset.store = name;
      group.open = openedStores.has(name) || Boolean(term);
      group.ontoggle = () => {
        if (!group.isConnected || term) return;
        if (group.open) openedStores.add(name); else openedStores.delete(name);
      };
      const head = el('summary','');
      head.append(el('strong','',name),el('span','store-count',rows.filter(row => row.done).length + '/' + rows.length),chevron());
      const detail = el('div','store-body');
      const note = data.stores.find(row => row.store === name);
      if (note?.memo) detail.append(el('p','store-memo',note.memo));
      if (note?.url) detail.append(out('쿠폰·매장 안내 ↗',note.url,'link'));
      if (ready()) detail.append(button('면세 메모 ' + (note ? '수정' : '쓰기'),'trip-text',() => editStore(name)),button('＋ 품목','trip-text',() => productForm(null,name)));
      const items = el('ul');
      items.append(...rows.map(productRow));
      detail.append(items);
      group.append(head,detail);
      list.append(group);
    }
    if (!names.length) list.append(el('p','empty-filter',term ? '검색 결과가 없어요.' : '이 사람의 쇼핑 품목이 아직 없어요.'));
  }
  function openStore(name) {
    openedStores.add(name);
    $('shop-person').value = '';
    $('shop-search').value = '';
    showView('shopping');
    const group = [...$('store-list').children].find(node => node.dataset.store === name);
    if (group) { group.open = true; focusStop(group.firstElementChild); }
  }
  for (const p of people) $('shop-person').add(new Option(p.name,p.id));
  $('shop-person').onchange = renderShopping;
  $('shop-search').oninput = renderShopping;
  $('add-product').onclick = () => productForm(null);
  $('add-store-note').onclick = () => {
    const form = editor('매장 메모');
    const name = inputField(form,'매장명','store','',80);
    name.required = true;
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
    if (!shared() && event.key === shopKey) renderShopping();
  });
  // The inline page has already selected the initial date before deferred scripts run.
  document.addEventListener('DOMContentLoaded',() => {
    if (!shared()) {
      const linkedVisit = activeVisit;
      renderSchedule(currentDay);
      if (linkedVisit) openVisit(linkedVisit);
    }
    weather(currentDay);
    renderShopping();
  });
  setInterval(() => { if (!document.hidden && currentView === 'schedule') weather(currentDay); },1800000);
  document.addEventListener('visibilitychange',() => {
    if (!document.hidden && currentView === 'schedule') weather(currentDay);
  });
})();
