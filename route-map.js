// Optional pins from Tokyo Photo (2026-12-14). The key is the existing visit, never a new stop.
// The pins identify addresses, not verified camera positions or access to private property.
(() => {
  'use strict';
  const photos = {
    '18/muji': [
      {name:'긴자 4초메 · 세이코 시계탑', coords:[35.6716709,139.7650083], walk:'260m · 4분', tag:'긴자식스 방향',
        tip:'주오도리에서 시계탑 쪽을 바라보세요. 금요일에는 보행자 전용 거리가 아니니 인도에서 촬영하세요.'}
    ],
    '18/tower': [
      {name:'시바공원 4-4 · 타워 사이드', coords:[35.6575563,139.7449252], walk:'400m · 6분', tag:'타워 남쪽',
        tip:'북마크 메모는 자판기 주변이에요. 북동쪽이 타워 방향이에요. 주차장 출입구는 비워 두세요.'},
      {name:'히가시아자부 1-3', coords:[35.6582261,139.7438673], walk:'400m · 6분', tag:'롯폰기 방향',
        tip:'아자부다이 사마리아 맨션 주소 핀이에요. 건물에 들어가지 말고 공공 보도에서 동쪽 타워 방향을 확인하세요.'},
      {name:'미나토 구립 시바공원 쪽', coords:[35.6551856,139.7479592], walk:'650m · 10분', tag:'별도 우회',
        tip:'시바공원 4-8 핀에서 북서쪽이 타워 방향이에요. 롯폰기와 반대편이니 일찍 도착한 경우에만 고려하세요.'}
    ]
  };
  const container = $('day-map-canvas');
  const caption = $('map-caption');
  let map, tiles, paths, markers, day, selected, camera, group;
  let fitted = true;
  let pendingPaint;
  const isVisible = () => !mapShell.hidden && !scheduleView.hidden;
  const position = v => placeCoords[v.mapPoint || v.place];
  const spotsFor = visit => visit ? photos[dayForVisit(visit).id + '/' + visit.id] || [] : [];
  const visibleSpots = () => selected && $('visit-' + selected.id)?.querySelector('.photo-toggle[aria-expanded=true]') ? spotsFor(selected) : [];
  const google = (spot, visit) => {
    const target = spot.coords.join(',');
    return [
      ['위치 보기','https://www.google.com/maps/search/?' + new URLSearchParams({api:1,query:target})],
      ['도보 길찾기','https://www.google.com/maps/dir/?' + new URLSearchParams({api:1,origin:places[visit.place],destination:target,travelmode:'walking'})]
    ];
  };

  function attachPhotos(date,visit,detail,top,body) {
    const spots = photos[date.id + '/' + visit.id];
    if (!spots) return;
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
    toggle.setAttribute('aria-expanded','false');
    toggle.setAttribute('aria-controls',panel.id);
    top.append(toggle);
    const head = el('div','photo-heading');
    head.append(el('strong','','선택 촬영지'),externalLink('저장 목록','https://maps.app.goo.gl/HWLsdau3zUXMHi6P7','tip-source'));
    panel.append(head);
    for (const spot of spots) {
      const row = el('div','photo-row');
      const locate = button('','photo-locate',() => {
        if (mapShell.hidden) mapToggle.click();
        if (map) focus(visit,spot);
      });
      locate.setAttribute('aria-label',spot.name + ' 지도에서 강조');
      locate.append(svgIcon('pin',15),spot.name);
      if (document.body.dataset.tripServer === 'viewer') locate.disabled = true;
      const distance = spot.walk ? '도보 약 ' + spot.walk : '직선 약 ' + formatDistance(straightDistance(position(visit),spot.coords));
      row.append(el('span','photo-tag',distance),locate,
        el('p','',spot.tag+' · '+spot.tip));
      addLinks(row,google(spot,visit));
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
    const used = [[0,0,48,88],[size.x-156,0,156,47],[size.x-166,size.y-20,166,20]];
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
    '닛포리':['nippori'], '기린 공장':['kirin'], '하네다 T3':['hnd'], '다바타':['airbnb','tabataNorth','tabataSouth'], '우에노':['capsule','ueno'], '요코하마':['araiya','bankoku','redbrick'],
    '도쿄역':['tokyoStation','marunouchi','shinMaru'], '아사쿠사':['asakusa','nakamise'],
    '긴자':['imakatsu','marronnier','uniqlo','muji','ginzaTsutaya','west','ginzaStation'],
    '롯폰기':['keyaki','roppongi','tsujihan','azabudai','tameike'], '나리타 T1':['nrtSouth','nrt'],
    '신주쿠':['shinjuku','donki','tocho','tochoPlaza'], '시부야':['moheji','crossing','starbucks','miyashita','blueCave'],
    '하라주쿠':['harajuku','omote','catStreet']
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
      caption.append(svgIcon('camera',16),el('strong','',camera.name),externalLink('도보 길찾기',link,'trip-text'));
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
    if (spot) map.setView(spot.coords,17,{animate:false});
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
    if (day !== date) {
      day = date;
      overview();
    }
  }
  $('map-fit-btn').addEventListener('click',overview);
  window.routeMap = {attachPhotos,show,focus,overview,clearSelection};
})();
