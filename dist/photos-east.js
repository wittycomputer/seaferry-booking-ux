(() => {
  "use strict";
  // 선박정보 p302, p303 및 반려동물 동반 승선 안내 p405의 공개 사진.
  const base = "https://www.seaferry.co.kr/theme/seaferry/img/p/";
  const photos = (...names) => names.map(name => base + name);
  const vrQ2 = "https://seaferry.co.kr/vr/vr1/";
  const vrSM = "https://seaferry.co.kr/vr3/vr1/";
  globalThis.VoyPhotos ||= {};
  VoyPhotos.q2 = {
    rooms: {
      eco: photos("p302_room4.jpg"),
      bed: photos("p302_room5.jpg"),
      suite: photos("p302_room9.jpg"),
      suiteTwin: photos("p302_room10.jpg"),
      familyFloor: photos("p302_room7.jpg"),
      familyBed: photos("p302_room6.jpg"),
      accessible: photos("p302_room8.jpg"),
      vip: photos("p302_room11.jpg", "p302_room12.jpg"),
      petEco: photos("p302_room1.jpg"),
      petBed: photos("p302_room2.jpg"),
      petSuite: photos("p302_room3.jpg")
    },
    amenities: {
      bakery: photos("p302_fac1.jpg"),
      store: photos("p302_fac2.jpg"),
      massage: photos("p302_fac3.jpg"),
      books: photos("p302_fac13.jpg"),
      restaurant: photos("p302_fac4.jpg"),
      conference: photos("p302_fac5.jpg"),
      kids: photos("p302_fac6.jpg"),
      panorama: photos("p302_fac7.jpg"),
      games: photos("p302_fac8.jpg"),
      karaoke: photos("p302_fac9.jpg"),
      ramen: photos("p302_fac10.jpg"),
      medical: photos("p302_fac11.jpg"),
      nursing: photos("p302_fac12.jpg"),
      // 선사 VR 135번 장면의 PET PLAY ROOM 문 안쪽 136번 장면.
      petPlay: [vrQ2 + "tiles/DSCN0028/cf_0/l_0/c_0/tile_0.jpg",
                vrQ2 + "tiles/DSCN0028/cf_2/l_0/c_0/tile_0.jpg"],
      petGarden: photos("p405_1_petroom4.jpg")
    }
  };
  VoyPhotos.sm = {
    rooms: {
      eco: photos("p303_room1.jpg"),
      standard: photos("p303_room4.jpg"),
      ocean: photos("p303_room3.jpg"),
      business: photos("p303_room5.jpg"),
      // 4인 및 6인용 테이블이 나란히 담긴 선사 공통 사진.
      familyFour: photos("p303_room2.jpg"),
      familySix: photos("p303_room2.jpg"),
      petBusiness: photos("p405_3_petroom2.jpg"),
      petPremiumSmall: photos("p405_3_petroom1.jpg"),
      petPremiumLarge: photos("p405_3_petroom3.png")
    },
    amenities: {
      bakery: photos("p303_fac1.jpg"),
      library: photos("p303_fac2.jpg"),
      // 선사 VR의 우측 계단과 좌측 계단.
      stairs: [vrSM + "tiles/DSCN0199/cf_1/l_0/c_0/tile_0.jpg",
               vrSM + "tiles/DSCN0203/cf_1/l_0/c_0/tile_0.jpg"]
    }
  };
  globalThis.VoyVR ||= {};
  const scene = id => vrSM + "index.html#node" + id;
  // 퀸제누비아Ⅱ VR은 주소의 장면 번호를 적용하지 않고 항상 로비에서 시작한다.
  VoyVR.sm = {
    rooms: {
      eco: scene(14), standard: scene(11), ocean: scene(38), business: scene(20),
      familyFour: scene(21), familySix: scene(21)
    },
    amenities: {bakery: scene(16), stairs: scene(6)}
  };
})();
