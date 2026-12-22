(()=>{
 const prefix="https://www.seaferry.co.kr/theme/seaferry/img/p/";
 const jpg=(file)=>[prefix+file];
 const room=(n,ext="png")=>jpg("p101_17_room_"+String(n).padStart(2,"0")+"."+ext);
 const facility=n=>jpg("p304_1_room_"+n+".png");
 const media=name=>["https://www.seaferry.co.kr/data/ship/"+encodeURIComponent(name)];
 globalThis.VoyPhotos ||= {};
 VoyPhotos.qm={
  rooms:{eco:media("1773802440_이코노미.png"),chair:media("1773910981_의좌석(일반).png"),premiumChair:media("1773899964_의좌석(우등).png"),vip:room(1),suite:room(2),suiteInside:room(3,"jpg"),familyFloor:room(4,"jpg"),familyBed:room(5,"jpg"),petVip:room(9),petMbti:room(10),petSuite:room(11,"jpg"),petChair:room(12),panorama:room(20,"jpg")},
  amenities:{bakery:facility(4),store:facility(2),ramen:facility(1),shower:media("1773908484_샤워실.jpg"),karaoke:facility(3),petGarden:room(13),restaurant:room(14)}
 };
})();
