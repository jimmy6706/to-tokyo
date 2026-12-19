// Optional camera markers belong to an existing visit, never to a route leg.
(() => {
  'use strict';
  // Original pins stay separate from suggested compositions. Walks are Google Maps
  // estimates between public points (2026-12-15), excluding stops and indoor access.
  const example = (post,section) => post+'#:~:text='+encodeURIComponent(section);
  const photos = {
    '17/bankoku': [
      {name:'만국교 · 운하와 대관람차', onSite:true, coords:placeCoords.bankoku, extra:true,
        tip:'아카렌가로 건너가며 왼쪽 미나토미라이 방향을 보세요. 랜드마크 타워와 대관람차 아래로 물에 비친 모습까지 담아요. 참고 사진은 야경이지만 점심 후에도 같은 구도로 찍을 수 있어요.',
        source:'요코하마 관광 안내', post:'https://www.welcome.city.yokohama.jp/spot/details.php?bbid=889'}
    ],
    '18/nakamise': [
      {name:'아사쿠사 문화관광센터 8층', coords:[35.7107074,139.7965461], walk:'130m · 2분', tag:'가미나리몬 맞은편', extra:true,
        tip:'09시부터 무료로 열리는 전망 테라스에서 북쪽을 보세요. 가미나리몬부터 센소지까지 이어지는 상점가를 세로로 담아요. 엘리베이터 줄이 길면 점심 이동을 우선하세요.',
        source:'MATCHA · 전망 테라스', post:example('https://matcha-jp.com/jp/979','展望テラス')}
    ],
    '18/muji': [
      {name:'긴자 4초메 · 세이코 시계탑', coords:[35.6716709,139.7650083], walk:'260m · 4분', tag:'유니클로 가는 길',
        tip:'교차로 맞은편 보도에서 와코 건물의 둥근 모서리와 시계탑을 함께 담아요. 금요일에는 차가 다니니 인도에서 촬영하세요.',
        source:'TownPhoto · 긴자 4초메', post:'https://townphoto.net/tokyo/ginza1.html'}
    ],
    '18/tower': [
      {name:'시바공원 4-4 · 타워 사이드', coords:[35.6575563,139.7449252], walk:'400m · 6분', tag:'타워 남쪽',
        tip:'자판기 옆에서 북동쪽을 향해 낮은 각도로 철골과 꼭대기를 담아 보세요. 자판기는 저장 메모에만 있어 현장 확인이 필요해요. 주차장 출입구는 비워 두세요.',
        source:'미나토구 관광협회 · 타워 아래', post:example('https://visit-minato-city.tokyo/ko-kr/articles/487','언덕을 더 올라가면')},
      {name:'히가시아자부 1-3 · 사마리아 맨션', coords:[35.6582261,139.7438673], walk:'400m · 6분', tag:'롯폰기 방향',
        tip:'건물 밖 보도에서 동쪽을 보세요. 건물 사이로 솟은 타워를 세로로 담는 구도예요. 사진은 인근 골목 예시예요. 사유지에 들어가지 마세요.',
        source:'note · 히가시아자부 거리', post:example('https://note.com/hide_murata/n/n554d948967e9','東麻布歩道橋との間')},
      {name:'가미야초역 · 세븐은행 쪽', coords:[35.6621915,139.7439047], walk:'500m · 7분', tag:'직행 시 먼저', inferred:true,
        tip:'역 안 ATM은 길 찾는 기준이에요. 1번 출구에서 타워로 걸어갈 때 하치만초 육교와 건물 사이에 타워를 담아요. 참고 글 중간의 ‘夜の東京タワー’ 사진을 보세요.',
        source:'TownPhoto · 육교와 도쿄타워', post:example('https://townphoto.net/tokyo/kamiyachoeki.html','夜の東京タワー、八幡町歩道橋、オランダヒルズ森タワー。')},
      {name:'히가시아자부 · 동네 골목', coords:[35.656068,139.741572], walk:'650m · 10분', tag:'지역 대표 핀', inferred:true,
        tip:'1-3 맨션보다 남서쪽에 있는 지역 핀이에요. 북동쪽으로 골목과 지붕 너머 타워를 찾아보세요. 건물에 가려 꼭대기만 보일 수 있어요. 주민 출입구는 비워 두세요.',
        source:'히가시아자부 상점가 · 골목에서 본 타워', post:example('https://www.higashiazabu.com/charm/','商店街から見える東京タワー')},
      {name:'아카바네바시역 앞 횡단보도', coords:[35.6549375,139.7455625], walk:'450m · 7분', tag:'남쪽 우회',
        tip:'삭제된 장소 대신 MP3W+X6 중심을 표시했어요. 교차로 보도에서 북쪽을 보고 신호등과 차량 위에 타워를 담아요. 차도와 횡단보도에서는 멈추지 마세요.',
        source:'TownPhoto · 아카바네바시 교차로', post:'https://townphoto.net/tokyo/akabanebashi.html'},
      {name:'아카바네바시 남쪽 · 미타', coords:[35.6540556,139.745], walk:'650m · 10분', tag:'역 앞에서 3분 더',
        tip:'횡단보도 핀에서 남쪽으로 약 130m예요. 미타 병원 쪽 보도에서 북쪽 고가도로 너머 타워와 인물을 함께 담아요. 참고 글의 〈說好不哭〉 뮤직비디오 구도는 이 교차로 일대예요.',
        source:'Japaholic · 아카바네바시 남쪽', post:example('https://www.japaholic.com/tw/article/detail/746811','赤羽橋南的這個路口')},
      {name:'미나토 구립 시바공원 · 잔디광장', coords:[35.6551856,139.7479592], walk:'650m · 10분', tag:'남동쪽 우회',
        tip:'시바공원 4-8 쪽 잔디광장에서 북서쪽을 보세요. 잔디와 나무 사이에 타워를 놓고 일행 사진을 찍기 좋아요. 오나리몬역 옆 마켓과는 다른 곳이에요.',
        source:'미나토구 관광협회 · 잔디광장', post:example('https://visit-minato-city.tokyo/ko-kr/articles/487','미나토구립 시바 공원은')}
    ],
    '18/keyaki': [
      {name:'케야키자카 위쪽 · 아르마니 앞', coords:[35.6590888,139.7286557], walk:'130m · 2분', tag:'17시 점등 후', extra:true,
        tip:'매장 앞 보도에서 동쪽 내리막의 가로수 조명과 타워를 함께 담아요. 참고 글은 위쪽과 연결교에서 본 구도를 비교해요. 혼잡하면 다리까지 가지 않아도 돼요.',
        source:'디지털카메라 Watch · 케야키자카', post:example('https://dc.watch.impress.co.jp/docs/news/event/2154274.html','けやき坂は上から下まで')}
    ],
    '18/roppongi': [
      {name:'Aruga19 · 롯폰기도리', coords:[35.6643675,139.7340882], walk:'750m · 11분', tag:'츠지한 가는 길', inferred:true, screenshot:true,
        tip:'건물 앞 보도에서 롯폰기역 쪽을 향해 고가도로와 간판 불빛을 겹쳐 보세요. 타워 조망은 미확인이에요. 여기서 츠지한까지 약 850m, 11분 더 걸어요.',
        source:'산포삼바 · 미카와다이 공원 앞 고가도로', post:example('https://sanpo-samba.com/tokyo-sanpo/roppongi-sanpo/roppongi3chome-roppongi5chome/','麻布警察署あたりから、首都高が見え始めます。')}
    ]
  };
  const container = $('day-map-canvas');
  const caption = $('map-caption');
  let map, tiles, paths, markers, day, mappedVisits, selected, camera, group;
  let fitted = true;
  let pendingPaint;
  const isVisible = () => !mapShell.hidden && !scheduleView.hidden;
  const position = v => placeCoords[v.mapPoint || v.place];
  const spotsFor = visit => visit ? photos[dayForVisit(visit).id + '/' + visit.id] || [] : [];
  const visibleSpots = () => selected && $('visit-' + selected.id)?.querySelector('.photo-toggle[aria-expanded=true]') ? spotsFor(selected) : [];
  const google = (spot, visit) => {
    const target = spot.coords.join(',');
    const walk = new URLSearchParams({api:1,destination:target,travelmode:'walking'});
    // On the bridge the spot is the visit itself. Leave the start to Maps.
    if (!spot.onSite) walk.set('origin',places[visit.place]);
    return [
      ['구글 지도','https://www.google.com/maps/search/?' + new URLSearchParams({api:1,query:target})],
      ['도보 길찾기','https://www.google.com/maps/dir/?' + walk]
    ];
  };

  // Keep the full list scannable on a phone. Photo links work even when a row
  // is collapsed and never load third-party media on opening the itinerary.
  const spotRows = new WeakMap();
  function photoLink(spot,compact=false) {
    const link = externalLink(compact ? '사진' : '사진 예시',spot.post,'photo-example');
    link.setAttribute('aria-label',spot.name+' 사진 예시 · '+spot.source+' · 새 탭에서 열기');
    link.title = spot.source;
    return link;
  }
  function attachPhotos(date,visit,detail,top,body) {
    const spots = photos[date.id + '/' + visit.id];
    if (!spots) return;
    const many = spots.length>1;
    const panel = el('section','photo-panel');
    panel.id = 'spots-' + visit.id;
    panel.hidden = true;
    const toggle = button('','photo-toggle',event => {
      event.preventDefault();
      const open = panel.hidden;
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded',String(open));
      if (!detail.open) detail.open = true;
      else focus(visit);
      requestAnimationFrame(() => revealStop(detail.firstElementChild));
    });
    toggle.append(svgIcon('camera',15),'주변 포토스팟 ' + spots.length + '곳');
    toggle.setAttribute('aria-label',visit.label+' 주변 포토스팟 '+spots.length+'곳');
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-controls',panel.id);
    top.append(toggle);
    const head = el('div','photo-heading');
    head.append(el('strong','',spots[0].extra ? '동선 추천' : '선택 촬영지'));
    if (!spots[0].extra && !spots[0].screenshot) head.append(externalLink('저장 목록','https://maps.app.goo.gl/HWLsdau3zUXMHi6P7','tip-source'));
    panel.append(head);
    if (many) panel.append(el('p','photo-hint','타워에서 편도 기준이에요. 16:50 출발 전 한 곳만 골라 보세요. 사진은 주변에서 찍은 구도 예시예요.'));
    for (const [i,spot] of spots.entries()) {
      const row = el('div','photo-row');
      const heading = el('div','photo-summary');
      const info = el('div','photo-info');
      info.id = panel.id+'-'+i;
      const name = el('strong','photo-name',spot.name);
      const meta = el('span','photo-meta');
      const distance = spot.onSite ? '현장에서' : '도보 약 ' + spot.walk;
      meta.append(el('span','photo-tag',distance));
      if (!spot.onSite) meta.append(' · '+spot.tag);
      if (spot.inferred) meta.append(el('span','photo-estimate','추정'));
      const label = el('span','photo-copy');
      label.append(name,meta);
      const control = many ? button('','photo-expand',()=>expand(info.hidden)) : null;
      function expand(open) {
        info.hidden = !open;
        control?.setAttribute('aria-expanded',String(open));
      }
      if (control) {
        control.setAttribute('aria-controls',info.id);
        control.append(chevron(),label);
      }
      heading.append(control || label,photoLink(spot));
      const directions = google(spot,visit);
      const links = el('div','links');
      if (document.body.dataset.tripServer !== 'viewer') {
        const locate = button('','photo-locate',()=>{
          if (mapShell.hidden) mapToggle.click();
          if (map) focus(visit,spot);
        });
        locate.setAttribute('aria-label',spot.name+' 지도에서 강조');
        locate.append(svgIcon('pin',14),'앱 지도');
        links.append(locate);
      }
      for (const [text,url] of directions) links.append(externalLink(text,url));
      info.append(el('p','',spot.tip),links);
      expand(i===0);
      row.append(heading,info);
      spotRows.set(spot,{expand,heading});
      panel.append(row);
    }
    body.prepend(panel);
  }

  // Visits in separate arrival parties must never be joined. Optional detours are pins only.
  function drawLines() {
    paths.clearLayers();
    const zoom = map.getZoom();
    for (const lane of day.lanes) {
      let start;
      for (const end of lane.entries) {
        if (end.mode || end.optional || !position(end)) continue;
        if (start && start.place !== end.place) {
          const move = end.inbound.at(-1);
          // Walking pairs also include the leg to Friday’s departure station.
          const mode = window.journeyGuide?.walkEstimate(day,start,end) ? 'walk' :
            end.id === 'tameike' ? null : move?.mode;
          const transit = mode && mode !== 'walk';
          const color = transit ? '#2457a3' : mode === 'walk' ? '#087359' : '#5c687d';
          const a = position(start), b = position(end);
          const wide = selected === end || selected === start;
          const opts = {interactive:false,weight:wide ? 4 : zoom < 13 ? 2.8 : 3.5,opacity:selected && !wide ? .5 : .95};
          L.polyline([a,b],{...opts,color:'#fff',weight:opts.weight+3,opacity:.9}).addTo(paths);
          L.polyline([a,b],{...opts,color,dashArray:transit ? null : mode ? '3 6' : '1 7'}).addTo(paths);
          const p = map.latLngToLayerPoint(a), q = map.latLngToLayerPoint(b);
          if (p.distanceTo(q) > 84) {
            const arrow = el('span','direction-arrow');
            arrow.style.color = color;
            arrow.style.transform = 'rotate(' + Math.atan2(q.y-p.y,q.x-p.x) + 'rad)';
            arrow.append(svgIcon('next',16));
            const center = map.layerPointToLatLng(p.add(q.subtract(p).multiplyBy(.55)));
            L.marker(center,{interactive:false,keyboard:false,zIndexOffset:-500,icon:L.divIcon({
              className:'',html:arrow,iconSize:[18,18]})}).addTo(paths);
          }
        }
        start = end;
      }
    }
  }

  function numbers(visits) {
    const ids = visits.map(v => v.number).sort((a,b)=>a-b);
    const chunks = [];
    for (let i=0;i<ids.length;i++) {
      const first = ids[i];
      while (ids[i+1] === ids[i]+1) i++;
      chunks.push(first === ids[i] ? first : first + '–' + ids[i]);
    }
    const text = chunks.join('·');
    return text.length <= 8 ? text : ids[0] + ' 외 ' + (ids.length-1);
  }
  function pick(visit) {
    const card = $('visit-' + visit.id);
    if (!card) return;
    if (card.open) focus(visit);
    else card.open = true;
    revealStop(card.firstElementChild,true);
  }
  function fit(coords,maxZoom) {
    const h = container.clientHeight;
    map.fitBounds(coords,{paddingTopLeft:[52,h > 170 ? 52 : 22],paddingBottomRight:[44,h > 170 ? 38 : 22],maxZoom,animate:false});
  }
  function cluster(members) {
    group = members;
    camera = null;
    fitted = false;
    fit(members.map(position),17);
    paint();
  }
  function pin(at,node,width,title,onClick,z) {
    const icon = L.divIcon({className:'map-target',html:node,iconSize:[width,38]});
    const marker = L.marker(at,{icon,title,zIndexOffset:z,riseOnHover:true,autoPanOnFocus:false});
    marker.on('click',onClick).addTo(markers);
    marker.getElement()?.setAttribute('aria-label',title);
  }
  // Anchor each group at a real visit. Rebuild on zoom, prioritizing the selected visit.
  // A second, collision-checked pass puts labels in the space left around the pins.
  function drawPins() {
    markers.clearLayers();
    const size = map.getSize();
    const project = coords => map.latLngToContainerPoint(coords);
    const zoom = map.getZoom();
    const buckets = [];
    const visits = day.visits.filter(position);
    if (selected) visits.sort((a,b)=>Number(b===selected)-Number(a===selected));
    for (const visit of visits) {
      const p = project(position(visit));
      const close = buckets.find(b => {
        const same = areaName(visit) === areaName(b.visit);
        const threshold = same ? (zoom < 14 ? 62 : 38) : 0;
        return b.p.distanceTo(p)<threshold;
      });
      if (close) close.members.push(visit);
      else buckets.push({p,visit,members:[visit]});
    }
    // The mobile toolbar also holds the itinerary guide. Reserve its actual
    // width, including when text is enlarged or the map switches to landscape.
    const bar = mapShell.querySelector('.day-map-bar');
    const used = [[0,0,48,88],[size.x-bar.offsetWidth-12,0,bar.offsetWidth+12,bar.offsetHeight+12],
      [0,size.y-20,size.x,20]];
    const free = (x,y,w,h) => x>=2 && x+w<=size.x-2 && y>=2 && y+h<=size.y-2 &&
      !used.some(([a,b,c,d])=>x<a+c && x+w>a && y<b+d && y+h>b);
    function distribute(p,width) {
      if (p.x<0 || p.x>size.x || p.y<0 || p.y>size.y) return;
      const fits = q => free(q.x-width/2,q.y-19,width,38);
      let at = p;
      if (!fits(p)) {
        outer: for (let r=20;r<=135;r+=10) for(let i=0;i<16;i++) {
          const angle = (p.x < size.x/2 ? Math.PI : 0) + i*Math.PI/8;
          const q = p.add([r*Math.cos(angle),r*Math.sin(angle)]).round();
          if (fits(q)) { at=q; break outer; }
        }
        if (at===p) return;
        const origin = map.containerPointToLatLng(p);
        const line = [origin,map.containerPointToLatLng(at)];
        L.polyline(line,{weight:3,color:'white',interactive:false}).addTo(markers);
        L.polyline(line,{weight:1.5,color:'#26344b',interactive:false}).addTo(markers);
        L.circleMarker(origin,{radius:3,weight:1,color:'#fff',fillColor:'#152743',fillOpacity:1,interactive:false}).addTo(markers);
      }
      used.push([at.x-width/2,at.y-19,width,38]);
      return at;
    }
    const labels = [];
    for (const {p,visit,members} of buckets) {
      members.sort((a,b)=>a.number-b.number);
      const text = numbers(members);
      const width = Math.max(40,Math.ceil(22+text.length*8.5));
      const at = distribute(p,width);
      if (!at) continue;
      const node = el('span','route-pin',text);
      node.classList.toggle('selected',visit===selected);
      node.classList.toggle('several',members.length>1);
      node.classList.toggle('optional',members.every(v=>v.optional));
      const title = members.map(v=>v.number + ' ' + v.label).join(', ');
      pin(map.containerPointToLatLng(at),node,width,title,()=>members.length>1 ? cluster(members) : pick(visit),visit===selected ? 500 : 0);
      labels.push({p:at,visit,members,width});
    }
    for (const spot of visibleSpots()) {
      const at = distribute(project(spot.coords),38);
      if (!at) continue;
      const node = el('span','camera-pin' + (camera===spot ? ' selected' : ''));
      node.append(svgIcon('camera',17));
      pin(map.containerPointToLatLng(at),node,38,spot.name,()=>focus(selected,spot),300);
    }
    for (const {p,visit,members,width} of labels) {
      if (visibleSpots().length && visit!==selected) continue;
      const short = (members.length>1 || zoom<14) && visit!==selected;
      const title = short ? areaName(visit) : visit.label;
      if (!title || (short && !members.every(m=>areaName(m)===title))) continue;
      const w = Math.ceil([...title].reduce((sum,c)=>sum+(/[ -~]/.test(c)?7:12),14));
      const pos = [[p.x-w/2,p.y+20],[p.x-w/2,p.y-42],[p.x+width/2+2,p.y-11],[p.x-width/2-w-2,p.y-11]]
        .find(([x,y])=>free(x,y,w,22));
      if (!pos) continue;
      used.push([...pos,w,22]);
      const label = el('span','route-label',title);
      L.marker(map.containerPointToLatLng(p),{interactive:false,keyboard:false,zIndexOffset:-150,icon:L.divIcon({
        className:'label-wrap',html:label,iconSize:[w,22],iconAnchor:[p.x-pos[0],p.y-pos[1]]})}).addTo(markers);
    }
  }
  const areas = {
    '닛포리':['nippori'], '기린 공장':['kirin'], '하네다 T3':['hnd'], '다바타':['airbnb','tabataNorth','tabataSouth','maruetsu'], '우에노':['capsule','ueno'], '요코하마':['araiya','bankoku','redbrick'],
    '도쿄역':['tokyoStation','marunouchi','shinMaru'], '아사쿠사':['asakusa','nakamise'],
    '긴자':['imakatsu','marronnier','uniqlo','muji','ginzaTsutaya','west','ginzaStation'],
    '롯폰기':['keyaki','roppongi','tsujihan','azabudai','tameike'], '나리타 T1':['nrtSouth','nrt'],
    '신주쿠':['shinjuku','donki','tocho','tochoPlaza'], '시부야':['moheji','crossing','loccitane','uniqloShibuya','guShibuya','loft','mujiShibuya','parco','miyashita'],
    '하라주쿠':['harajuku','omote','catStreet','danton']
  };
  const areaName = visit => Object.keys(areas).find(key=>areas[key].includes(visit.place)) || visit.label;
  function describe() {
    caption.replaceChildren();
    if (group) {
      const list = el('div','map-choices');
      for (const visit of group) list.append(button(visit.number + ' ' + visit.label,'',()=>pick(visit)));
      caption.append(list,button('닫기','trip-text',()=>{group=null;describe();}));
    } else if (camera) {
      const [,link] = google(camera,selected)[1];
      caption.append(svgIcon('camera',16),el('strong','camera-title',camera.name),photoLink(camera,true),externalLink('길찾기',link,'trip-text'));
    } else if (selected) {
      const next = day.lanes.find(l=>l.entries.includes(selected)).entries.filter(v=>v.number>selected.number && !v.optional)[0];
      caption.append(el('strong','',selected.number + ' ' + selected.label));
      if (next) caption.append(button('다음 · '+next.label+' →','trip-text',()=>pick(next)));
    } else {
      caption.append(el('span','legend-train','철도 포함'),el('span','legend-walk','도보'),el('span','legend-between','기타'));
    }
    if (!group && !selected) caption.append(el('small','','직선 연결 · 실제 경로 아님'));
  }
  function paint() {
    if (!map || !day || !isVisible()) return;
    cancelAnimationFrame(pendingPaint);
    drawLines();
    drawPins();
    describe();
    if (!navigator.onLine) container.classList.add('is-local');
  }
  function overview() {
    if (!map || !day) return;
    selected = camera = group = null;
    fitted = true;
    fit(day.visits.map(position).filter(Boolean),15);
    paint();
  }
  function focus(visit,spot=null) {
    if (!map || !visit || !isVisible() || !day.visits.includes(visit)) return;
    selected = visit;
    group = null;
    camera = spot;
    fitted = false;
    const spots = visibleSpots();
    if (spot) {
      const row = spotRows.get(spot);
      row?.expand(true);
      if (row) requestAnimationFrame(()=>revealStop(row.heading));
      map.setView(spot.coords,17,{animate:false});
    }
    else if (spots.length) fit([position(visit),...spots.map(row=>row.coords)],17);
    else map.setView(position(visit),Math.max(15,map.getZoom()),{animate:false});
    paint();
  }
  function clearSelection(visit) {
    if (selected !== visit) return;
    selected = camera = group = null;
    paint();
  }
  function updateTiles() {
    if (!map) return;
    if (!navigator.onLine) {
      tiles.remove();
      container.classList.add('is-local');
    } else if (!map.hasLayer(tiles)) tiles.addTo(map);
  }
  function show(date) {
    if (!isVisible()) return;
    if (!window.L) {
      container.textContent = '지도를 불러오지 못했어요. 각 일정에서 위치 보기를 이용하세요.';
      return;
    }
    if (!map) {
      map = L.map(container,{zoomControl:true,scrollWheelZoom:false,maxZoom:19,minZoom:7,zoomSnap:.5});
      tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom:19,referrerPolicy:'strict-origin-when-cross-origin'
      });
      tiles.on('tileerror',()=>container.classList.add('is-local'));
      tiles.on('tileload',()=>container.classList.remove('is-local'));
      updateTiles();
      paths = L.layerGroup().addTo(map);
      markers = L.layerGroup().addTo(map);
      map.on('dragstart',()=>{fitted=false;});
      container.addEventListener('pointerdown',()=>{fitted=false;},{passive:true});
      // Coalesce the moveend/zoomend pair; explicit focus/fit already paints synchronously.
      map.whenReady(()=>map.on('moveend',()=>{
        cancelAnimationFrame(pendingPaint);
        pendingPaint = requestAnimationFrame(()=>{
          if (day && isVisible()) { drawLines(); drawPins(); }
        });
      }));
      new ResizeObserver(()=>{
        if (!isVisible() || !day) return;
        map.invalidateSize({animate:false});
        if (fitted) overview();
        else drawPins();
      }).observe(container);
      window.addEventListener('online',updateTiles);
      window.addEventListener('offline',updateTiles);
    }
    if (mappedVisits !== date.visits) {
      day = date;
      mappedVisits = date.visits;
      overview();
    }
  }
  $('map-fit-btn').addEventListener('click',overview);
  window.routeMap = {attachPhotos,show,focus,overview,clearSelection};
})();
