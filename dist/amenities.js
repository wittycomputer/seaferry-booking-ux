(() => {
  "use strict";
  // 선박정보 p301~p304, 예약 안내 p201&tab=pet, 퀸메리 공지 b501/196.
  // 층수는 선사 도면과 객실 소개에서 확인한 곳에만 지정한다.
  // https://seaferry.co.kr/theme/seaferry/page/deck-guide.html?embed=1
  const place = (id,name,kind,note,floor) => ({
    id,name,kind,note:floor ? floor+"층 · "+note : note, ...(floor ? {floor} : {})
  });
  const five = (id,name,kind,note) => place(id,name,kind,note,5);
  globalThis.Amenities = {
    q1:[
      five("bakery","파리바게뜨 & 카페","cafe","빵과 음료를 판매하는 베이커리"),
      five("store","세븐일레븐","shop","간식과 여행용품을 판매하는 편의점"),
      five("foodCourt","푸드코트","food","여러 사람이 함께 이용하는 식사 공간"),
      place("restaurant","오션뷰 선내레스토랑","food","바다를 보며 식사하는 선내 식당"),
      five("terrace","선셋 테라스","deck","바다와 노을을 조망하는 야외 공간"),
      five("pub","오션뷰 펍","food","창가에서 음료를 즐길 수 있는 펍"),
      place("pubLounge","오션뷰 펍 라운지","lounge","펍 이용객을 위한 휴식 공간"),
      five("oceanLounge","오션뷰 라운지","lounge","창 쪽에 마련된 휴게 공간"),
      place("agoraCafe","아고라카페","cafe","음료를 마시며 쉬는 공간"),
      five("agora","분수광장","lounge","선내 중앙 광장"),
      five("media","미디어 아트리움","play","영상 콘텐츠를 볼 수 있는 공간"),
      five("atrium","아트리움 라운지","lounge","아트리움 주변의 휴게 공간"),
      five("group","단체라운지","meeting","안내도의 그룹 라운지 · 단체 이용 공간"),
      five("meeting","미팅 라운지","meeting","일행과 모여 이야기하는 공간"),
      five("cinema","영화관","cinema","안내도의 시네마 · 영화 상영 공간"),
      five("photo","포토스팟","play","기념사진 촬영 장소"),
      five("photoBooth","퀸즈 네컷","play","셀프 사진 촬영 부스"),
      five("popcorn","팝콘룸","play","일행과 함께 이용하는 멀티플레이 공간"),
      five("games","게임월드","play","선내 게임룸과 오락 시설"),
      place("arcade","오락실","play","오락기 이용 공간"),
      five("kids","키즈룸","play","안내도의 키즈존 · 어린이 놀이 공간"),
      five("goods","브레드이발소 굿즈샵","shop","기념품과 캐릭터 상품을 판매하는 매장"),
      five("ramen","라면 팝업 스토어","food","라면을 고르고 조리하는 매장"),
      five("ramenLounge","라면 팝업 스토어 라운지","lounge","라면을 먹는 좌석 구역"),
      five("nursing","수유실","care","영유아와 보호자를 위한 공간"),
      place("massage","안마실","care","안마기 이용 공간"),
      place("petRoom","펫룸","pet","반려동물을 위한 실내 공간"),
      five("petPlay","펫 플레이룸","pet","소형 반려동물 한 마리당 보호자 한 명이 이용하는 공용 공간"),
      five("info","안내데스크","office","승선과 선내 시설 이용 안내"),
      five("atm","현금 자동 입출금기","atm","현금 입출금 기기"),
      five("toilets","화장실 (남·여)","toilet","남녀 화장실 구역"),
      five("women","여자화장실","toilet","여성용 공용 화장실"),
      five("men","남자화장실","toilet","남성용 공용 화장실"),
      five("accessibleToilet","장애인화장실","toilet","휠체어 이용자를 위한 화장실"),
      five("womenShower","샤워실 (여)","shower","여성용 공용 샤워실"),
      five("menShower","샤워실 (남)","shower","남성용 공용 샤워실"),
      five("stairs","계단","access","선내 층간 이동"),
      five("escalator","에스컬레이터","access","승객용 이동 시설"),
      five("lift","엘리베이터","access","층간 이동용 승강기"),
      place("vipLounge","VIP 라운지","lounge","바다를 조망하는 VIP 휴게 공간",7),
      place("petGarden","펫가든","pet","반려견과 함께 이용하는 야외 갑판",7)
    ],
    q2:[
      place("bakery","파리바게트 카페","cafe","빵과 음료를 판매하는 베이커리"),
      place("store","세븐일레븐","shop","간식과 여행용품을 판매하는 편의점"),
      place("massage","오션뷰 안마룸","care","바다를 보며 안마기를 이용하는 휴게 공간"),
      place("books","북카페","cafe","독서와 휴식을 위한 공간"),
      place("restaurant","레스토랑","food","선내 식당 · 메뉴와 운영 시간은 현장 안내 확인"),
      place("conference","콘퍼런스룸","meeting","회의와 단체 행사를 위한 대관 공간"),
      place("kids","키즈룸","play","어린이와 보호자를 위한 놀이 공간"),
      place("panorama","파노라마 라운지","lounge","넓은 창으로 바다를 조망하는 휴게 공간"),
      place("games","게임룸","play","선내 오락 시설"),
      place("karaoke","노래방","karaoke","일행과 함께 노래를 부르는 공간"),
      place("ramen","셀프 라면룸","food","라면을 직접 조리하는 공간"),
      place("medical","의무실","care","몸이 불편할 때 승무원에게 이용 문의"),
      place("nursing","수유실","care","영유아와 보호자를 위한 공간"),
      place("petPlay","펫 플레이룸","pet","반려견 동반 이용 조건은 해당 항차 안내 확인"),
      place("petGarden","펫가든","pet","반려견과 함께 이용하는 야외 갑판")
    ],
    qm:[
      place("bakery","파리바게트","cafe","빵과 음료를 판매하는 베이커리"),
      place("store","세븐일레븐","shop","간식과 여행용품을 판매하는 편의점"),
      place("ramen","라면존","food","라면을 조리하고 먹는 공간"),
      place("shower","공용 샤워실","shower","승객용 샤워 시설 · 이용 시간은 선내 안내 확인"),
      place("karaoke","코인노래방","karaoke","곡 단위로 이용하는 노래방"),
      place("petGarden","펫 가든","pet","보호자와 반려견이 함께 이용하는 야외 휴식 공간"),
      place("restaurant","본디소","food","오션뷰 테라스 레스토랑")
    ],
    sm:[
      place("bakery","파리바게트","cafe","이코노미석 근처의 베이커리"),
      place("library","산타의 서재","lounge","비즈니스석 승객이 이용할 수 있는 독서 공간"),
      place("stairs","승하선 계단","access","승선과 하선 모두 계단을 이용하는 선박")
    ]
  };
})();
