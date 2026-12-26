(() => {
  "use strict";
  // 편도 모의 운임. cap은 1인, 1실 또는 한 세트에 포함된 승객 수다.
  // 공식 요금표 p101과 반려동물 안내 p201&tab=pet, 각 선박의 객실안내 참고.
  const page = code => "https://www.seaferry.co.kr/bbs/content.php?co_id=" + code;
  const room = (id, name, fee, cap, unit, note, options = {}) =>
    ({id, name, fee, cap, unit, pet:false, note, ...options});
  const economy = () => room("eco", "이코노미", 35400, 1, "인", "일반실 · 다른 승객과 함께 쓰는 마루형 객실");
  const bed = () => room("bed", "스탠다드 다인침대실", 68000, 1, "인", "공용 객실 · 한 사람당 침대 한 칸");
  const vip = () => room("vip", "VIP", 549600, 2, "실", "2인 전용 침대 객실");
  const accessible = () => room("accessible", "배리어프리룸", 274600, 2, "실", "이동이 불편한 승객과 동행인용 · 승하선 지원은 사전 문의");
  const family = () => [
    room("familyFloor", "패밀리 A · 객실", 294000, 4, "실", "4인 가족용 바닥형 객실"),
    room("familyBed", "패밀리 B · 침대", 294000, 4, "실", "4인 가족용 침대 객실")
  ];
  const petBeds = count => room("petBed", "펫 스탠다드 다인침대실", 136000, 2, "세트",
    "10kg 미만 · " + count + "인 공용실 · 1인도 침대 2자리 1세트 구매", {pet:true, maxKg:10, strictKg:true});
  const petSuite = (fee, note) => room("petSuite", "펫 스위트룸", fee, 4, "실", note, {pet:true});

  globalThis.Fleet = {
    q1: {
      name:"퀸제누비아", url:page("p301"),
      rooms:[
        economy(), bed(),
        room("junior", "주니어 스위트룸", 164600, 2, "실", "싱글 침대 두 개가 있는 2인실"),
        room("suite", "스위트룸", 274600, 2, "실", "침대와 테이블이 있는 2인실"),
        room("deluxe", "디럭스룸", 246900, 3, "실", "더블 침대 하나와 싱글 침대 하나"),
        ...family(),
        room("kids", "패밀리 키즈룸", 294000, 4, "실", "브레드이발소 테마 · 2층 침대 · 판매 여부는 항차별 확인"),
        accessible(), vip(),
        petBeds(16),
        petSuite(294200, "4인 독립 객실 · 침대 2인과 온돌 2인")
      ]
    },
    q2: {
      name:"퀸제누비아Ⅱ", url:page("p302"),
      rooms:[
        economy(), bed(),
        room("suite", "스위트룸 · 더블", 274600, 2, "실", "더블 침대 한 개가 있는 2인실"),
        room("suiteTwin", "스위트룸 · 트윈", 274600, 2, "실", "싱글 침대 두 개가 있는 2인실"),
        ...family(), accessible(), vip(),
        room("petEco", "펫코노미", 35400, 1, "인", "공용 펫룸 · 4kg 미만 소형견 1마리당 보호자 1명",
          {pet:true, maxKg:4, strictKg:true, dogOnly:true}),
        petBeds(8),
        petSuite(294000, "4인 독립 객실 · 침대 2인과 온돌 2인 · 전용 화장실")
      ]
    },
    qm: {
      name:"퀸메리", url:page("p304"),
      rooms:[
        economy(),
        room("chair", "의자석 · 일반", 38800, 1, "인", "일반 의자 좌석"),
        room("premiumChair", "의자석 · 우등", 68000, 1, "인", "좌석 간격이 넓은 의자석"),
        room("suite", "스위트룸 · SEA", 274600, 2, "실", "바다 방향 2인실"),
        room("suiteInside", "스위트룸 · IN", 263600, 2, "실", "통로 방향 2인실"),
        ...family(), vip(),
        room("panorama", "파노라마 이코노미", 35400, 1, "인", "단체 전용 · 단체 예약 문의", {exclusive:true}),
        room("petChair", "펫 의자석 · 우등", 136000, 2, "세트", "10kg 이하 중소형견 · 2인 1세트",
          {pet:true, maxKg:10, strictKg:false, dogOnly:true}),
        room("petSuite", "펫 스위트룸", 274600, 2, "실", "반려견과 머무는 2인 독립 객실", {pet:true}),
        room("petMbti", "펫 스위트 MBTI", 285600, 2, "실", "2인 테마 객실 · ISTJ, ENFP, INTJ, ESFJ", {pet:true}),
        room("petVip", "펫 스위트 VIP", 549600, 2, "실", "2인실 · 펫 유모차와 드라이룸 이용", {pet:true})
      ]
    },
    sm: {
      name:"산타모니카", url:page("p303"),
      rooms:[
        room("eco", "이코노미석", 44100, 1, "인", "선박 중앙의 일반 의자석"),
        room("standard", "스탠다드석", 51400, 1, "인", "선박 뒤쪽 · 한 줄에 최대 4명"),
        room("ocean", "오션뷰", 60500, 1, "인", "바다가 보이는 창가 쪽 좌석"),
        room("business", "비즈니스석", 70500, 1, "인", "넓은 좌석 · 우선 하선"),
        room("familyFour", "패밀리석 · 4인", 205600, 4, "세트", "테이블을 사이에 둔 4인석"),
        room("familySix", "패밀리석 · 6인", 305400, 6, "세트", "테이블을 사이에 둔 6인석"),
        room("petBusiness", "펫 비즈니스석", 70500, 1, "인", "인원에 따라 자동 배정 · 케이지 안에서 이동", {pet:true}),
        room("petPremiumSmall", "펫 프리미엄 · 2~3인", 181500, 3, "세트", "창가 테이블석 · 케이지 안에서 이동", {pet:true,minPeople:2}),
        room("petPremiumLarge", "펫 프리미엄 · 4~6인", 363000, 6, "세트", "창가 테이블석 · 케이지 안에서 이동", {pet:true,minPeople:4})
      ]
    }
  };
})();
