// 선박 소개 https://www.seaferry.co.kr/bbs/content.php?co_id=p301
// 남녀 샤워실의 공용 사진과 푸드코트, 오션뷰 라운지는 선사 층별 안내도에서 연결한 파일이다.
// https://seaferry.co.kr/theme/seaferry/page/deck-guide.html?embed=1
globalThis.VoyPhotos ||= {};
globalThis.VoyPhotos.q1 = {
  rooms:{
    eco:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_room1.jpg"],
    vip:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_room2.jpg"],
    deluxe:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_room3.jpg"],
    accessible:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_room4.jpg"],
    suite:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_room5.jpg"],
    petSuite:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_room10.jpg"],
    bed:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_room6.jpg"],
    petBed:["https://www.seaferry.co.kr/data/p301_media/24484f83628403e633faea9939bec766.jpg"],
    junior:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_room7.jpg"],
    familyFloor:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_room8.jpg"],
    kids:["https://www.seaferry.co.kr/data/p301_media/6d62b8c939c564dc830ccda78b8584fe.png"],
    familyBed:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_room9.jpg"]
  },
  amenities:{
    restaurant:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac1.jpg"],
    popcorn:["https://www.seaferry.co.kr/theme/seaferry/img/p/pop0.jpg"],
    kids:["https://www.seaferry.co.kr/theme/seaferry/img/p/kids0.jpg"],
    group:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac3.jpg"],
    petRoom:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac17.png"],
    massage:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac4.jpg"],
    womenShower:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac5.jpg"],
    terrace:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac6.jpg"],
    store:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac7.jpg"],
    games:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac8.jpg"],
    agoraCafe:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac9.jpg"],
    cinema:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac10.jpg"],
    arcade:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac11.jpg"],
    pubLounge:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac12.jpg"],
    pub:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac13.jpg"],
    bakery:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac14.jpg"],
    petPlay:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac15.jpg"],
    photo:["https://www.seaferry.co.kr/data/p301_media/d86a20a79bf326ed8ab55e823ad5bfaf.png"],
    goods:["https://www.seaferry.co.kr/data/p301_media/c13821ed6984fe96c933615511cbaee1.png"],
    photoBooth:["https://www.seaferry.co.kr/data/p301_media/7367018462a83aefa85295bc9f0d3914.webp"],
    ramen:["https://www.seaferry.co.kr/data/p301_media/727166c799d44393e2d55e95c02dd21e.jpg"],
    petGarden:["https://www.seaferry.co.kr/data/p301_media/5ce6491c005eb921f90912d003cd1bbe.png"],
    menShower:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac5.jpg"],
    oceanLounge:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac12.jpg"],
    foodCourt:["https://www.seaferry.co.kr/theme/seaferry/img/p/p301_fac1.jpg"]
  }
};
// 선사 VR 파노라마에 공개된 시설별 방향 사진
(() => {
  const fac=VoyPhotos.q1.amenities;
  const views={
    info:["000179",0],stairs:["000179",1],escalator:["00183",2],lift:["0163",0],agora:["0114",0],
    women:["0152",2],men:["0141",0],nursing:["0117",1],toilets:["0150",0],
    womenShower:["0152",0],menShower:["0141",2],cinema:["0133",2],
    massage:["0115",0],photo:["0130",1],arcade:["0113",3]
  };
  for(const [id,[node,face]] of Object.entries(views)){
    (fac[id]??=[]).push("https://seaferry.co.kr/vr2/vr1/tiles/DSCN"+node+"/cf_"+face+"/l_0/c_0/tile_0.jpg");
  }
})();
