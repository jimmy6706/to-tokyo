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
    19:[
      step('tabataSouth','출발','도청 개장 전에 도착하려면','08:30~08:35 출발 권장',
        '다바타역 08:45 야마노테선을 타면 도청 09:16 도착 예시예요. 08:50에 나서면 09:33쯤 도착해요.',train('airbnb','tocho')),
      step('tocho','전망대','숙소 → 다바타 → 신주쿠 → 도청','08:30 → 09:12 · 42분',
        '숙소에서 10분 걸어 08:40 다바타 → 08:59 신주쿠 → 약 850m, 13분 걸어 도청이에요. 12월 19일 남전망대는 09:30 개장 예정이에요. 입장 및 하행 엘리베이터 대기는 별도예요.',train('airbnb','tocho'),walk('shinjuku','tocho','신주쿠역 → 도청')),
      step('moheji','점심','도청 → JR 신주쿠 → 모헤지','10:08 → 10:29 · 21분',
        '10:05에는 도청 밖으로 나와요. 약 1km, 15분 걸어 사이쿄선 10:23 → 10:27 시부야, 건물까지 약 2분이에요. 12층 매장까지 올라가는 시간과 줄을 고려하세요. 10:45 대기 목표, 11시 개점이에요.',train('tocho','moheji')),
      step('starbucks','도보','모헤지 → 스크램블 교차로 → 스타벅스','300m, 5분 + 190m, 3분',
        '스타벅스 이름이 중복돼 시부야 TSUTAYA 건물로 확인했어요. 교차로 대표 지점과 건물 출입구 사이의 우회가 반영될 수 있어요. QFRONT 2층이고 현금 결제는 안 돼요.',walk('crossing','starbucks'),['매장 안내',urls.starbucks]),
      step('catStreet','도보','시부야 TSUTAYA → 미야시타파크 → 캣스트리트','450m, 6분 + 600m, 9분',
        '캣스트리트는 길이 길어서 지도 핀까지의 시간으로 잡았어요. 옥상 이동이나 상점 구경은 별도예요.',walk('starbucks','miyashita','미야시타파크'),walk('miyashita','catStreet','캣스트리트')),
      step('omote','도보','캣스트리트 → 진구마에 교차로 → 하라주쿠역','550m, 8분 + 350m, 6분',
        '진구마에 교차로에서는 하라카도를 기준으로 길을 찾으세요. 카페는 이 근처에서 골라요.',walk('catStreet','omote','교차로까지'),walk('omote','harajuku','하라주쿠역')),
      step('blueCave','야경','하라주쿠역 → 오모테산도 → 푸른 동굴','350m, 5분 + 850m, 12분',
        '16:30 하라카도 쪽에서 출발하면 16:42 전후에 도착해요. 하라주쿠역에서 바로 가면 800m, 11분이에요. 요요기공원 가로수길 점등은 17~22시예요.',walk('omote','blueCave'),walk('harajuku','blueCave','하라주쿠역 출발')),
      step('shinjuku','저녁','푸른 동굴 → JR 신주쿠역','17:30 → 17:49 · 19분',
        '요요기공원 케야키 가로수길에서 걸어 17:42 시부야역 야마노테선 이용 예시예요. 도에이 신주쿠니시구치역과 JR 신주쿠역은 달라요. 저녁 식당이 정해지면 식당까지의 시간도 더하세요.',train('blueCave','shinjuku')),
      step('tochoPlaza','야경','신주쿠 → 도청 도민광장','JR 역 지점 600m, 8분 / 신주쿠니시구치역 1km, 14분',
        '출발지는 JR 신주쿠역으로 지정하세요. 신주쿠니시구치역은 다른 역이에요. 도청 공연은 17:30부터 30분 간격으로 21:30이 마지막 시작이에요. 관람할 회차 20분 전에는 역 근처에서 출발하는 걸 권해요.',walk('shinjuku','tochoPlaza'),['공연 안내',urls.nightLight]),
      step('donki','쇼핑','도민광장 → 돈키호테 동남구점 → 신주쿠역','1.1km, 17분 + 110m, 2분',
        '매장까지 약 17분, 매장에서 역까지 약 2분이에요. 지하 통로와 개찰구를 찾는 시간은 더 남겨 두세요.',walk('tochoPlaza','donki')),
      step('tabataSouth-2','귀가','돈키호테 → 다바타 숙소','21:30 → 22:00 · 30분',
        '21:34 신주쿠역 야마노테선, 도보 합계 약 12분이에요. 밤 쇼핑이 길어지면 귀가 시각도 늦어져요. 귀국 열차의 좌석과 교환 절차를 미리 확인하세요.',train('donki','airbnb'))
    ],
    20:[
      step('tabataNorth','출발','체크아웃 → 다바타 북쪽 출구','07:25~07:30 권장 · 도보 약 12분',
        '캐리어가 있으면 남쪽 계단 대신 엘리베이터가 있는 북쪽으로 가세요. 숙소에서 북쪽 출구 앞 아트레비까지 약 850m예요. 지도에서 역만 검색하면 계단 쪽을 안내할 수 있어요.',walk('airbnb','atre','북쪽 출구까지'),['JR 역 안내',urls.tabata]),
      step('nippori','환승','다바타 → JR 닛포리 → 게이세이 환승','07:57 → 08:01 또는 08:02 → 08:06',
        '우에노 방면 야마노테선이나 게이힌도호쿠선에 타세요. 07:57 열차는 닛포리에서 환승과 발권에 24분, 08:02 열차는 19분 남아요. 내리면 게이세이 환승 표지를 따라가세요.',walk('airbnb','atre','숙소 → 북쪽 출구'),train('tabataNorth','nippori','다바타 → 닛포리')),
      step('nrtSouth','열차','스카이라이너 119호','닛포리 08:25 → 나리타 T1 09:09',
        '게이세이 휴일표와 지도 모두 44분이에요. 09:05 공항 제2빌딩에서 내리지 말고 종점까지 가세요. 좌석 확정 및 현장 교환 필요 여부는 실제 표 종류에 따라 달라요.',train('nippori','nrtStation'),['공식 시간표',urls.skylinerTimes]),
      step('nrtSouth','공항','나리타공항역 → T1 남쪽 윙 4층','역에서 윙 지점까지 지도 약 500m, 8분',
        '역에 도착하면 남쪽 윙 4층으로 바로 올라가 체크인하고 짐을 맡기세요. 출발 2시간 전인 09:25까지 16분 남아요. 층간 이동과 수속 대기는 별도예요.',map('nrtSouth','남쪽 윙'),['공항 안내',urls.naritaAirSeoul]),
      step('rs248','항공','나리타 T1 → 인천 T2','RS248 · 11:25 → 14:05',
        '에어서울 나리타 수속 마감은 10:35예요. 출발 50분 전까지 수속을 마치고 탑승권에서 탑승구와 탑승 마감 시각을 확인하세요.',['수속 안내',urls.airSeoulCheckin]),
      step('nippori','대안','더 일찍 공항에 도착하고 싶다면','17호 08:05 → 08:44',
        '공항에 25분 일찍 도착해요. 표 변경 가능 여부를 확인한 뒤 이 열차를 택한다면 숙소 출발도 07:05~07:10으로 앞당기세요.',['공식 시간표',urls.skylinerTimes])
    ]
  };
  // Each pair describes only the walk between the two named points. Other
  // connectors keep their straight-line label. Walking estimates exclude stops.
  const walks = {
    17:{'capsule/ueno':'300m · 4분', 'araiya/bankoku':'210m · 3분', 'bankoku/redbrick':'350m · 5분', 'tokyoStation/shinMaru':'110m · 2분',
        'tokyoStation/marunouchi':'290m · 4분', 'marunouchi/shinMaru':'350m · 5분'},
    18:{'asakusa/nakamise':'120m · 2분', 'imakatsu/marronnier':'700m · 10분',
        'marronnier/muji':'64m · 1분', 'muji/uniqlo':'450m · 7분', 'uniqlo/ginzaTsutaya':'240m · 3분',
        'ginzaTsutaya/west':'400m · 6분', 'west/ginzaStation':'280m · 4분',
        'keyaki/roppongi':'110m · 2분', 'tsujihan/tameike':'650m · 9분', 'tsujihan/azabudai':'900m · 13분'},
    19:{'moheji/crossing':'300m · 5분', 'crossing/starbucks':'190m · 3분', 'starbucks/miyashita':'450m · 6분',
        'miyashita/catStreet':'600m · 9분', 'catStreet/omote':'550m · 8분',
        'omote/harajuku':'350m · 6분', 'harajuku/omote':'350m · 5분'}
  };
  const dialog = $('journey-dialog');
  const content = $('journey-content');
  const linked = {
    16:{rs267:'capsule',ke2105:'capsule-2'},
    17:{capsule:'ueno',bankoku:'redbrick',redbrick:'tokyoStation',marunouchi:'shinMaru'},
    18:{tabataSouth:'asakusa',uniqlo:'muji',ginzaTsutaya:'muji',west:'tower',ginzaStation:'tower',roppongi:'tsujihan'},
    19:{crossing:'starbucks',miyashita:'catStreet',harajuku:'blueCave','omote-2':'blueCave'}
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
    for (const item of guide[day.id]) {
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
    content.append(el('p','guide-foot','Google Maps에서 여행 날짜별로 조회한 예시예요. 당일 출발편과 승강장은 길찾기에서 다시 확인하세요. 도보는 대기·촬영·건물 안 이동을 제외한 예상 시간이에요.'));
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
    const item = guide[day.id].find(r=>r.id===key);
    if (!item) return;
    const jump = button('','guide-context',()=>show(day,item));
    jump.setAttribute('aria-haspopup','dialog');
    jump.append(svgIcon('journey',16),el('span','', '이동 가이드'),el('span','guide-context-label',item.title),svgIcon('next',14));
    body.append(jump);
  }
  // Show the connecting journey directly in an expanded rail row. Alternative
  // examples never change route order or the times in the shared itinerary.
  function attachMove(body,day,visit) {
    const entries = guide[day.id].filter(x=>x.id===visit?.id);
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
    body.append(panel,el('p','guide-source','12/15 조회 · 이동 예시'));
    return true;
  }
  for (const control of document.querySelectorAll('.guide-launch')) {
    control.hidden = false;
    control.addEventListener('click',()=>show(currentDay));
  }
  function showForVisit(day,id) {
    show(day,guide[day.id].find(item=>item.id===id));
  }
  window.journeyGuide = {attachVisit,attachMove,walkLink,walkEstimate,showForVisit};
})();
