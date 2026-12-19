(() => {
  'use strict';

  // Keys are stable visit IDs, including repeat visits. Times are examples, not appointments.
  const train = (a,b,label='길찾기') => route(a,b,'transit',label);
  const walk = (a,b,label='도보 길찾기') => route(a,b,'walking',label);
  const step = (id,kind,title,time,note,...links) => ({id,kind,title,time,note,links});
  const guide = {
    16:[
      step('rs267','항공','인천 T2 → 나리타 T1','RS267 · 16:40 → 19:00',
        '입국 심사와 짐 수령을 마친 뒤 탈 수 있는 스카이라이너를 골라요.',map('nrt','나리타 T1')),
      step('capsule','철도','나리타공항역 → 게이세이우에노','20:00 → 20:45 · 45분',
        '70호를 놓치면 172호 20:18 → 21:12 또는 74호 20:40 → 21:25가 있어요. 평일표 마지막 188호는 23:00 → 23:48이에요.',
        train('nrtStation','keiseiUeno'),['공식 시간표',urls.skylinerTimes]),
      step('capsule','도보','게이세이우에노 → 시즈쿠','110m · 약 2분',
        '개찰구를 나와 호텔까지 걸어요. 다른 공항에서 오는 일행과 호텔에서 만나요.',walk('keiseiUeno','capsule')),
      step('ke2105','항공','김포 국제선 → 하네다 T3','KE2105 · 19:30 → 21:35',
        '입국과 수하물 수령을 끝낸 뒤 열차를 확인하세요. 밤늦게 도착하면 호텔에도 알려 주세요.',map('hnd','하네다 T3')),
      step('capsule-2','게이큐','하네다 T3 → 시나가와 → 시즈쿠','22:38 → 23:32 · 약 54분',
        '게이큐로 22:58 시나가와에 내려 JR 게이힌도호쿠선 23:05 → 23:26 우에노로 갈아타요. 호텔까지 4~6분 걸어요.',train('hnd','capsule'),['게이큐 안내','https://www.keikyu.co.jp/visit/haneda-airport/access/train.html']),
      step('capsule-2','모노레일','하네다 T3 → 하마마쓰초 → 시즈쿠','22:37 → 23:19 · 약 42분',
        '하마마쓰초에서 JR 야마노테선으로 환승해요. 늦으면 모노레일 23:35 → 23:53, JR 23:57 → 다음 날 00:12 우에노 도착 예시도 있어요. 환승 4분은 촉박하니 막차를 다시 확인하세요.',train('hnd','capsule')),
      step('capsule-2','숙소','시즈쿠 체크인과 짐 보관','16:00~다음 날 05:00',
        '10시까지 체크아웃하고 당일 짐을 맡길 수 있어요. 예약별 늦은 도착 조건과 저녁 짐 수령 마감은 프런트에서 확인하세요.', ['숙소 안내',urls.shizuku])
    ],
    17:[
      step('ueno','도보','시즈쿠 → JR 우에노역','08:30 체크아웃 · 300m, 약 4분',
        '보관증을 챙기고 08:50까지 역으로 가요. 승강장까지 걸을 시간도 남겨 두세요.',walk('capsule','ueno')),
      step('kirin','견학','우에노 → 신코야스 → 기린 공장','08:56 → 09:55 · 약 59분',
        'JR 게이힌도호쿠선으로 신코야스에서 내려요. 지도는 도보 1km, 15분이지만 공장 안내대로 20분을 잡으면 10시쯤 도착해요. 10:20 견학 전 웰컴 게이트로 가세요.',train('ueno','kirin'),walk('shinkoyasu','kirin','공장까지 걷기'),['입구 안내','https://www.kirin.co.jp/experience/factory/yokohama/access/']),
      step('araiya','점심','기린 공장 → 신코야스 → 간나이','11:50 출발 → 식당 12:42 전후',
        '역까지 도보 20분이라 12:13 열차는 빠듯해요. JR 12:19 → 12:30 간나이, 식당까지 850m, 약 12분이에요. 12:28 열차라면 12:52쯤 도착해요. 정식만 주문하면 좌석 예약이 안 돼요.',train('kirin','araiya'),walk('kannai','araiya','간나이 → 식당')),
      step('redbrick','산책','아라이야 → 만국교 → 아카렌가','만국교 3분 + 창고 5분',
        '다리까지 210m, 창고까지 350m예요. 16시 점등을 보고 바닷가에 잠깐 들러요. 비가 오면 기다리지 않아도 돼요.',walk('bankoku','redbrick'),['마켓 안내',urls.market]),
      step('tokyoStation','야경 후','아카렌가 → 미나토미라이 → 도쿄','17:15 → 18:15 · 약 60분',
        '17:32 열차를 타려면 17:05~17:10에 걸음을 시작하세요. 미나토미라이역까지 1.1km, 도보 17분이에요. 17:34 요코하마에서 내려 17:45 JR 요코스카선으로 갈아타요.',walk('redbrick','minato','역까지 걷기'),train('minato','tokyoStation','역 → 도쿄'),train('redbrick','tokyoStation','전체 길찾기')),
      step('tokyoStation','비 올 때','아카렌가 → 사쿠라기초 → 도쿄','14:48 → 15:54 · 약 66분',
        '비가 오면 14:40쯤 출발하세요. 역까지 1.4km, 21분 걸어 15:09 JR 네기시선에 타면 게이힌도호쿠선으로 직결돼요. 15:15편은 16시 도착 예시예요.',walk('redbrick','sakura','역까지 걷기'),train('sakura','tokyoStation','역 → 도쿄')),
      step('tokyoStation','늦을 때','요코하마에서 더 머문다면','17:45 → 18:43 · 약 58분',
        '니혼오도리역까지 550m, 10분 걸어 17:55 미나토미라이선 → 18:02 요코하마 → 18:11 요코스카선으로 갈아타요. 쇼핑은 생략하고 테라스만 보는 편이 좋아요.',walk('redbrick','nihonodori','역까지 걷기'),train('nihonodori','tokyoStation','역 → 도쿄')),
      {...step('tokyoStation','바로 복귀','도쿄역을 건너뛰고 우에노 시즈쿠로','18:00 → 19:21 · 약 81분',
        '아카렌가에서 21분 걸어 사쿠라기초 18:21 직통 → JR 우에노 19:15 → 시즈쿠까지 도보 6분이에요. 도쿄역과 아키하바라는 건너뛰고 짐부터 찾으세요.',walk('redbrick','sakura','역까지 걷기'),train('redbrick','capsule','시즈쿠로 바로 가기')), target:'capsule-2'},
      step('shinMaru','야경','도쿄역 → 신마루빌딩 7층','직접 110m, 2분 · 조명 경유 9분',
        '마루노우치 쪽에서 나카도리를 거치면 290m, 4분 + 350m, 5분이에요. 테라스는 강풍에 닫힐 수 있어요. 쇼핑을 빼면 건물에서 19:00 출발 → 시즈쿠 19:18 도착 예시예요.',walk('tokyoStation','shinMaru'),train('shinMaru','capsule','바로 우에노로')),
      step('radio','선택','신마루빌딩 → 아키하바라','18:50 → 19:00 · 약 10분',
        '도쿄역까지 4분 걸어 JR 18:54 → 18:58 아키하바라, 라디오회관까지 2분이에요. 쇼핑은 19:30에 마쳐요.',train('shinMaru','radio')),
      step('capsule-2','짐 찾기','아키하바라 또는 도쿄역 → 시즈쿠','19:32 → 19:45 · 약 13분',
        '라디오회관에서 19:32 출발해 19:35 JR을 타요. 20시에 출발하면 짐 찾는 곳에 20:13에야 도착해요. 도쿄역에서 바로 출발하면 19:01 → 19:17 예시예요.',train('radio','capsule','아키하바라 출발'),train('tokyoStation','capsule','도쿄역 출발')),
      step('tabataSouth','체크인','시즈쿠 → 다바타 북쪽 출구 → 숙소','19:55 → 20:22 전후 + 역내 이동',
        '짐 수령에 10분을 잡았어요. 20:02 우에노 → 20:10 다바타, 북쪽 출구 엘리베이터를 이용해요. 아트레비 앞에서 숙소까지 850m, 약 12분이에요. 21시 전에 체크인하세요. 출입구는 호스트 안내와 대조하세요.',train('capsule','tabataNorth','다바타역까지'),walk('atre','airbnb','북쪽 출구 → 숙소')),
      step('tabataNorth','장보기','체크인 뒤 장보기','세이조 이시이 12분 · 마루에츠 17분',
        '숙소에서 역 북쪽의 세이조 이시이까지 850m, 마루에츠 다바타점까지 1.2km예요. 늦으면 가까운 편의점을 이용해요.',walk('airbnb','seijo','세이조 이시이'),walk('airbnb','maruetsu','마루에츠'))
    ],
    18:[
      step('asakusa','추천','숙소 → 우에노 경유 → 센소지','07:45 → 08:16 · 약 31분',
        '다바타역에서 07:55 JR 야마노테선 또는 게이힌도호쿠선으로 우에노에 내려 긴자선으로 갈아타요. 08:00~08:15에 나서면 도착 예상이 08:31~08:48로 늦어져요.',train('airbnb','asakusa'),train('tabataSouth','asakusa','역에서 출발')),
      step('asakusa-2','장터','센소지 본당과 하고이타 이치','본당 08:30 · 장터 09:00',
        '장터는 같은 경내에 있어요. 본당을 먼저 보고 09시에 장터를 둘러봐요. 버스 草63도 숙소 07:45 출발 → 08:19 도착 예시가 있어요.',['장터 안내',urls.hagoita]),
      step('nakamise','도보','센소지 → 나카미세 → 가미나리몬','120m, 2분 + 78m, 1분',
        '상점가 대표 지점 간 검색값이에요. 본당 내부, 장터, 구경과 간식 줄을 합한 시간은 훨씬 길어져요.',walk('asakusa','nakamise')),
      step('imakatsu','점심','나카미세 → 이마카츠 긴자점','10:38 → 11:00 · 22분',
        '도에이 아사쿠사선 10:45 승차, 히가시긴자 하차 경로예요. 10:43에 걸음을 시작하는 편은 11:05에 도착해요. 11:15 대기 목표, 11:30 개점 기준으로 여유가 있어요.',train('nakamise','imakatsu')),
      step('marronnier','쇼핑','이마카츠 → 마로니에게이트 2','700m · 도보 약 10분',
        '유니클로 도쿄, GU, 다이소는 여기서 둘러봐요. 유니클로 긴자점은 무인양품을 들른 뒤 가요. 매장 층간 이동과 면세 줄은 별도예요.',walk('imakatsu','marronnier')),
      step('muji','쇼핑','마로니에 → 무인양품 → 유니클로 → 긴자식스','세 구간 약 11분 · 14분 단축',
        '무인양품까지 64m, 1분 → 유니클로 긴자점 450m, 7분 → 긴자식스 240m, 3분이에요. 츠타야서점은 6층에 있어요. 웨스트를 거쳐 15:30까지 긴자역으로 가요.',walk('marronnier','muji','무인양품까지'),walk('muji','uniqlo','유니클로까지'),walk('uniqlo','ginzaTsutaya','긴자식스까지')),
      step('muji','사진','무인양품 → 와코 시계탑 → 유니클로 긴자','260m, 4분 + 270m, 4분',
        '추천 순서에서 바로 걸을 때보다 이동만 약 1분 늘어요. 촬영은 인도에서 하고, 긴자역 보관함에 짐을 맡기면 구역·번호·가까운 출구를 사진으로 남기세요.'),
      step('tower','직행','긴자 → 가미야초 → 도쿄타워','15:38 → 15:53 · 15분',
        '히비야선으로 15:44 가미야초에 내린 뒤 600m, 약 9분 걸어요. 15:48 탑승 시에도 16:03 도착 예시예요. 보관함을 찾느라 지연되면 이 경로가 단순해요.',train('ginzaStation','tower'),['출구 안내','https://www.tokyotower.co.jp/access/index.html?id=access']),
      step('tower','마켓 먼저','긴자 → 히비야 → 오나리몬 → 타워','15:38 → 15:46 오나리몬역',
        '긴자역에서 히비야역까지 450m, 약 5분 걸어 15:43 미타선에 타요. 마켓은 오나리몬역 A6 근처예요. 역에서 타워로 550m, 약 8분이에요. 외관만 보고 16:05쯤 떠나면 16:20 타워 목표를 지키기 쉬워요.',train('ginzaStation','onarimon','오나리몬역까지'),walk('onarimon','tower','마켓 → 타워'),['마켓 안내','https://tokyochristmas.net/shiba/']),
      step('keyaki','주의','도쿄타워 → 케야키자카','약 1.8km, 26분 · 16:50 출발 시 17:16',
        '17:20까지 4분밖에 없어요. 타워에서 오나리몬을 나중에 들르면 7분 + 36분으로 구경 없이도 17:33이에요. 16:50 점등은 미확정이니 당일 공식 달력을 확인하세요.',walk('tower','keyaki'),['점등 달력','https://www.tokyotower.co.jp/lightup/']),
      step('tower','사진','도쿄타워 주변 선택 핀','타워에서 편도 6~10분',
        '직행하면 가미야초역에서 타워로 걷는 길에 먼저 찍어요. 롯폰기 방향은 히가시아자부 1-3까지 6분, 거기서 케야키자카까지 24분이에요. 아카바네바시 역 앞과 남쪽 핀은 서로 3분 거리지만 모두 타워 남쪽 우회예요. 16:50에 출발할 때는 바로 케야키자카로 가세요.'),
      step('tsujihan','저녁','케야키자카 → 오야네 플라자 → 츠지한','110m, 2분 + 1.5km, 20분',
        '18:45 마켓 출발 시 19:05 도착 예시예요. Aruga19 앞에서 찍으면 도보만 11분 + 11분이라 19:15 식사까지 촬영과 건물 이동에 8분 남아요. 식당은 아크모리빌딩 3층, 금요일 주문 마감은 21:30이에요. 입장 대기는 별도예요.',walk('keyaki','roppongi','오야네 플라자'),walk('roppongi','tsujihan','저녁 식당으로')),
      step('tameike','바로 귀가','츠지한 → 다바타 숙소','20:30 → 21:11 · 약 41분',
        '도보 후 20:41 국회의사당앞역에서 지요다선을 타는 경로예요. 숙소까지 도보 합계 약 22분이 포함돼요. 긴자역에 짐을 맡겼다면 ‘짐 회수’를 보세요.',train('tsujihan','airbnb')),
      step('tameike','짐 회수','다메이케산노 → 긴자 → 숙소','20:30 출발 예시 → 21:40 숙소',
        '식당 → 역 650m, 9분. 20:41 긴자선 → 20:46 긴자, 짐 회수 뒤 21:10 출발 → 21:14 유라쿠초 JR 야마노테선 → 21:40 숙소예요. 역내 이동이 길면 20:44 또는 20:48 열차도 있어요.',walk('tsujihan','tameike','역까지 도보'),train('tameike','ginzaStation','긴자까지'),train('ginzaStation','airbnb','긴자 → 숙소')),
      step('azabudai','선택','아자부다이힐스 트리 경유','900m, 13분 + 1.5km, 20분',
        '식당에서 트리를 거쳐 다메이케산노로 가면 직접 걷는 9분에 비해 약 24분이 더 들어요. 긴자에 짐이 있으면 회수부터 고려하세요.',walk('tsujihan','azabudai','트리까지'),walk('azabudai','tameike','역까지'))
    ],
    20:[
      step('tabataNorth','출발','체크아웃 → 다바타 북쪽 출구','07:05~07:10 권장 · 도보 약 12분',
        '캐리어를 끌고 북쪽 출구 앞 아트레비까지 약 850m 걸어요. 북쪽 출구 엘리베이터로 승강장에 내려가세요.',walk('airbnb','atre','북쪽 출구까지'),['JR 역 안내',urls.tabata]),
      step('nippori','환승','다바타 → JR 닛포리 → 게이세이 환승','07:32 → 07:36 또는 07:37 → 07:41 전후',
        '게이힌도호쿠선 우에노·도쿄 방면으로 두 정거장이에요. 닛포리에서 게이세이 환승 표지를 따라가세요. 07:41에 내리면 출발까지 24분 남아요. 현장 교환이 필요하면 이른 편을 타세요.',walk('airbnb','atre','숙소 → 북쪽 출구'),train('tabataNorth','nippori','다바타 → 닛포리'),['JR 휴일 시간표',urls.jrTabata]),
      step('nrtSouth','열차','스카이라이너 17호','닛포리 08:05 → 나리타 T1 08:44',
        '게이세이 휴일 시간표 기준 39분이에요. 08:41 공항 제2빌딩역을 지나 종점 나리타공항역에서 내려요.',train('nippori','nrtStation'),['공식 시간표',urls.skylinerTimes]),
      step('nrtSouth','공항','나리타 T1 남쪽 윙 4층 · 면세 확인 후 짐 부치기','08:44 도착 · 항공편 출발까지 2시간 41분',
        '수하물을 맡기기 전에 여권과 면세품을 준비해 출국장 키오스크 또는 Visit Japan Web으로 세관 확인을 받아요. 검사 안내가 뜨면 물품을 보여 주세요. 이후 에어서울 카운터로 가요.',map('nrtSouth','남쪽 윙'),['면세 절차',urls.naritaRefund],['공항 안내',urls.naritaAirSeoul]),
      step('rs248','항공','나리타 T1 → 인천 T2','RS248 · 11:25 → 14:05',
        '에어서울 나리타 수속 마감은 10:35예요. 출발 50분 전까지 수속을 마치고 탑승권에서 탑승구와 탑승 마감 시각을 확인하세요.',['수속 안내',urls.airSeoulCheckin])
    ]
  };
  function saturdayGuide(shoppingFirst) {
    const cafe = step('loccitane','카페','모헤지 → 스크램블 교차로 → 록시땅 카페','도보 약 5~10분 · 층간 이동 별도',
      '하치코 방향으로 나와 교차로를 건너면 시부야역 앞 빌딩 2~3층이에요. 창가 자리 대기가 길면 머무는 시간을 줄여요.',walk('moheji','crossing','교차로까지'),walk('crossing','loccitane','카페까지'),['카페 안내',urls.loccitane]);
    const shops = step('uniqloShibuya','쇼핑','유니클로 → 로프트 → 무인양품 → 파르코',shoppingFirst ? '11:45~13:45 · 14:00 모헤지 복귀' : '13:25~15:45 · 16:05 단톤 도착 목표',
      '유니클로 도겐자카점부터 시작해요. GU는 선택이에요. 로프트와 무인양품을 연달아 보고 파르코에서 꼼데가르송을 찾아요. 각 매장에서 여권을 제시하고 면세 등록과 환급 방법을 확인하세요.',
      walk(shoppingFirst ? 'moheji' : 'loccitane','uniqloShibuya','유니클로까지'),walk('uniqloShibuya','loft','로프트까지'),walk('loft','mujiShibuya','무인양품까지'),walk('mujiShibuya','parco','파르코까지'),['면세 안내',urls.taxFree]);
    const returnLunch = step('moheji','점심','파르코 → 모헤지 재방문','13:45 출발 → 14:00 전후 도착',
      '교차로를 지나 시부야역으로 돌아와 스크램블 스퀘어 12층에서 새로 줄을 서요. 식사 후 록시땅 카페에 들르고 시간이 빠듯하면 단톤으로 바로 가세요.',walk('parco','moheji'),['매장 안내',urls.moheji]);
    const last = shoppingFirst ? 'loccitane' : 'parco';
    return [
      step('tocho','전망대','JR 신주쿠역 → 도쿄도청 남전망대','10:30 도착 목표 · 10:50 도청 출발',
        '야마노테선에서 내려 서쪽 출구에서 도청까지 약 15분 걸어요. 10:30이 역 도착 시각이거나 전망대 줄이 길면 11:30 모헤지 도착도 늦어질 수 있어요.',walk('shinjuku','tocho'),['전망대 안내',urls.tocho]),
      step(shoppingFirst ? 'mohejiQueue' : 'moheji','이동','도청 → JR 신주쿠 → 시부야 스크램블 스퀘어 12층','10:50 출발 → 11:30 모헤지 도착 목표',
        '신주쿠역까지 약 15분 걸어 11:07 또는 11:11 야마노테선 시부야·시나가와 방면을 타요. 승차 약 7분, 시부야역에서 12층까지 10분 이상 남겨 두세요. 11:00 개점, 예약은 받지 않아요.',
        walk('tocho','shinjuku','신주쿠역까지'),train('shinjuku','moheji','시부야까지'),['JR 토요일 시간표',urls.jrShinjuku],['매장 안내',urls.moheji]),
      ...(shoppingFirst ? [shops,returnLunch,cafe] : [cafe,shops]),
      step('danton','쇼핑',(shoppingFirst ? '록시땅' : '파르코') + ' → 단톤 도쿄','직행 도보 약 15~20분 · 16:05 목표',
        '미야시타파크와 캣스트리트 산책은 15:30 전에 출발할 수 있을 때만 추가해요. 늦으면 단톤부터 들른 뒤 오모테산도 점등을 봐요.',
        walk(last,'danton','단톤 직행'),walk(last,'miyashita','미야시타파크 경유'),walk('miyashita','catStreet','캣스트리트'),walk('catStreet','danton','단톤까지')),
      step('omote','야경','단톤 → 오모테산도 → 하라주쿠역','16:45 하라카도 → 17:05 하라주쿠역',
        '진구마에 교차로의 하라카도 쪽으로 올라가 가로수 조명을 보며 JR 하라주쿠역으로 걸어요.',walk('danton','omote','하라카도까지'),walk('omote','harajuku','하라주쿠역까지')),
      step('shinjuku','철도','하라주쿠 → 요요기 → 신주쿠','17:05 역 도착 · 승차 약 5분',
        'JR 야마노테선 바깥순환 신주쿠·이케부쿠로 방면으로 두 정거장이에요. 신주쿠에서 서쪽 출구로 나가요.',train('harajuku','shinjuku')),
      step('tochoPlaza','야경','신주쿠역 서쪽 출구 → 도청 도민광장','18:00 공연 · 늦으면 18:30',
        '서쪽 출구에서 도보 약 10~15분이에요. 역 안 이동을 포함해 여유 있게 출발하세요. 도청 제1본청사 동쪽 외벽을 보는 도민광장으로 가요.',walk('shinjuku','tochoPlaza'),['공연 안내',urls.nightLight]),
      step('donki','쇼핑','도민광장 → 돈키호테 신주쿠 동남구점','18:35~19:25 · 도보 약 17분',
        '신주쿠역 동남쪽으로 건너가요. 면세 대기와 계산을 마치면 JR 신주쿠역으로 돌아가세요.',walk('tochoPlaza','donki','돈키호테까지'),walk('donki','shinjuku','JR 신주쿠역까지')),
      step('maruetsu','장보기','돈키호테 → JR 신주쿠 → 다바타 북쪽 출구 → 마루에츠','19:25 출발 → 20:00 전후 장보기',
        '야마노테선 이케부쿠로·우에노 방면으로 다바타에서 내려요. 북쪽 출구에서 마루에츠 다바타점까지 도보 5분이에요. 공연이나 쇼핑이 늦어져도 마트는 자정까지 열어요.',train('donki','maruetsu'),walk('tabataNorth','maruetsu','북쪽 출구 → 마트'),['마트 안내',urls.maruetsu]),
      step('airbnb','저녁','마루에츠 → 다바타 숙소','20:25쯤 장보기 마무리 · 도보 약 15~20분',
        '장바구니를 챙겨 숙소로 돌아가 저녁을 준비해요. 고기와 채소는 저녁 한 끼 분량만 사세요.',walk('maruetsu','airbnb')),
      step('tabataSouth-2','귀국','식사 후 짐 정리와 승차권 확인','내일 07:05~07:10 숙소 출발',
        '면세품과 영수증을 챙겨요. 변경한 스카이라이너 17호의 좌석과 교환 여부를 확인하고 아침에 바로 출발할 수 있게 짐을 정리해요.',['공식 시간표',urls.skylinerTimes])
    ];
  }
  guide[19] = saturdayGuide(false);
  const shoppingFirstGuide = saturdayGuide(true);
  const stepsFor = day => day.shoppingFirst ? shoppingFirstGuide : guide[day.id];
  // Each pair describes only the walk between the two named points. Other
  // connectors keep their straight-line label. Walking estimates exclude stops.
  const walks = {
    17:{'capsule/ueno':'300m · 4분', 'araiya/bankoku':'210m · 3분', 'bankoku/redbrick':'350m · 5분', 'tokyoStation/shinMaru':'110m · 2분',
        'tokyoStation/marunouchi':'290m · 4분', 'marunouchi/shinMaru':'350m · 5분'},
    18:{'asakusa/nakamise':'120m · 2분', 'imakatsu/marronnier':'700m · 10분',
        'marronnier/muji':'64m · 1분', 'muji/uniqlo':'450m · 7분', 'uniqlo/ginzaTsutaya':'240m · 3분',
        'ginzaTsutaya/west':'400m · 6분', 'west/ginzaStation':'280m · 4분',
        'keyaki/roppongi':'110m · 2분', 'tsujihan/tameike':'650m · 9분', 'tsujihan/azabudai':'900m · 13분'},
    19:{'moheji/crossing':'5분', 'crossing/loccitane':'1~2분', 'loccitane/uniqloShibuya':'3~5분',
        'moheji/uniqloShibuya':'8~12분', 'uniqloShibuya/guShibuya':'4~5분', 'guShibuya/loft':'4~5분',
        'uniqloShibuya/loft':'5~7분', 'loft/mujiShibuya':'1~2분', 'mujiShibuya/parco':'2~3분',
        'parco/moheji':'10~15분', 'parco/miyashita':'5~8분', 'loccitane/miyashita':'6~9분',
        'miyashita/catStreet':'600m · 9분', 'catStreet/danton':'3~5분',
        'parco/danton':'15~20분', 'loccitane/danton':'15~20분', 'danton/omote':'5~7분',
        'omote/harajuku':'350m · 6분', 'maruetsu/airbnb':'15~20분'}
  };
  const dialog = $('journey-dialog');
  const content = $('journey-content');
  const linked = {
    16:{rs267:'capsule',ke2105:'capsule-2'},
    17:{capsule:'ueno',bankoku:'redbrick',redbrick:'tokyoStation',marunouchi:'shinMaru'},
    18:{tabataSouth:'asakusa',uniqlo:'muji',ginzaTsutaya:'muji',west:'tower',ginzaStation:'tower',roppongi:'tsujihan'},
    19:{crossing:'loccitane',guShibuya:'uniqloShibuya',loft:'uniqloShibuya',mujiShibuya:'uniqloShibuya',
        parco:'uniqloShibuya',miyashita:'danton',catStreet:'danton',harajuku:'shinjuku'}
  };
  const walkEstimate = (day,from,to) => walks[day.id]?.[from.place + '/' + to.place];
  function walkLink(day,from,to) {
    const label = walkEstimate(day,from,to);
    if (!label) return;
    const link = externalLink('도보 약 ' + label,directions(to.place,from.place,'walking'),'guide-walk');
    link.setAttribute('aria-label',from.label + '에서 ' + to.label + '까지 도보 약 ' + label + ' · Google Maps 길찾기');
    link.prepend(svgIcon('walk',13));
    return link;
  }
  function description(item) {
    const block = el('div','guide-description');
    const copy = el('p');
    copy.append(highlight(item.note));
    block.append(copy);
    addLinks(block,item.links);
    return block;
  }
  function visitLink(day,item) {
    const id = item.target || item.id;
    const visit = day.visits.find(v=>v.id===id);
    const photos = item.kind === '사진';
    const jump = button(visit.label + (photos ? ' 포토스팟 보기' : ' 일정 보기'),'guide-return',()=>{
      if (dialog.open) dialog.close();
      if (currentDay !== day) navigateDay(day);
      openVisit(id);
      const card = $('visit-'+id);
      if (photos) card.querySelector('.photo-toggle[aria-expanded=false]')?.click();
      requestAnimationFrame(()=>revealStop(card.firstElementChild,true));
    });
    jump.append(svgIcon('next',14));
    return jump;
  }
  function show(day,focus) {
    const palette = getComputedStyle(scheduleView);
    for (const key of ['--day-ink','--day-soft']) dialog.style.setProperty(key,palette.getPropertyValue(key));
    $('journey-heading').textContent = day.date+' ('+day.weekday+') 이동 가이드';
    content.replaceChildren();
    const pinned = el('p','guide-intro',day.note);
    content.append(pinned);
    let target;
    for (const item of stepsFor(day)) {
      const row = el('details','guide-step');
      row.dataset.visitId = item.id;
      const heading = el('summary','guide-step-summary');
      const name = el('span','guide-step-name');
      name.append(el('strong','',item.title),el('span','guide-time',item.time));
      heading.append(el('span','guide-kind',item.kind),name,chevron());
      const copy = description(item);
      copy.append(visitLink(day,item));
      row.append(heading,copy);
      content.append(row);
      if (item===focus) {row.open=true;target=row;}
    }
    content.append(el('p','guide-foot','일본 현지 시각 기준이에요. 당일 출발편과 승강장은 길찾기에서 다시 확인하세요. 도보는 대기·촬영·건물 안 이동을 제외한 예상 시간이에요.'));
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    if (target) {
      const head = dialog.querySelector('.dialog-head');
      target.firstElementChild.focus({preventScroll:true});
      dialog.scrollTop += target.getBoundingClientRect().top - head.getBoundingClientRect().bottom;
    }
  }
  function attachVisit(body,day,visit) {
    const key = linked[day.id]?.[visit.id] || visit.id;
    const item = stepsFor(day).find(r=>r.id===key);
    if (!item) return;
    const jump = button('','guide-context',()=>show(day,item));
    jump.setAttribute('aria-haspopup','dialog');
    jump.append(svgIcon('journey',16),el('span','', '이동 가이드'),el('span','guide-context-label',item.title),svgIcon('next',14));
    body.append(jump);
  }
  // Show the connecting journey directly in an expanded rail row. Alternative
  // examples never change route order or the times in the shared itinerary.
  function attachMove(body,day,visit) {
    const entries = stepsFor(day).filter(x=>x.id===visit?.id);
    if (!entries.length) return false;
    const choices = el('div','guide-switch');
    const panel = el('div','guide-leg');
    panel.setAttribute('aria-live','polite');
    const select = item => {
      Array.from(choices.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(entries[i]===item)));
      panel.replaceChildren();
      if (item !== entries[0]) panel.append(el('strong','guide-alternative',item.title));
      panel.append(el('strong','guide-time',item.time),description(item));
      if (item.kind === '사진') panel.append(visitLink(day,item));
    };
    if (entries.length>1) {
      choices.setAttribute('role','group');
      choices.setAttribute('aria-label','구간별 이동 예시');
      for (const item of entries) choices.append(button(item.kind,'',()=>select(item)));
      body.append(choices);
    }
    select(entries[0]);
    body.append(panel,el('p','guide-source',day.id >= '19' ? '12/19 기준 · 이동 예시' : '12/15 조회 · 이동 예시'));
    return true;
  }
  for (const control of document.querySelectorAll('.guide-launch')) {
    control.hidden = false;
    control.addEventListener('click',()=>show(currentDay));
  }
  function showForVisit(day,id) {
    show(day,stepsFor(day).find(item=>item.id===id));
  }
  window.journeyGuide = {attachVisit,attachMove,walkLink,walkEstimate,showForVisit};
})();
