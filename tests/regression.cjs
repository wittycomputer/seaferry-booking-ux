const {chromium}=require("playwright");
const { pathToFileURL }=require("node:url");
const assert=require("node:assert/strict");
const { join }=require("node:path");
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined});
 const page=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 page.setDefaultTimeout(3200);
 await page.clock.setFixedTime(new Date('2026-12-22T03:00:00Z'));
 const unexpected=[];
 page.on("pageerror",e=>{unexpected.push(e.message);console.error(e.stack)});
 const entry=process.env.FERRY_DEMO_INDEX||join(__dirname,"..","dist","index.html");
 await page.goto(/^(https?:|file:)/i.test(entry)?entry:pathToFileURL(entry).href);
 const click=(act,value)=>page.locator(value===undefined?'button[data-act="'+act+'"]':'button[data-act="'+act+'"][data-value="'+value+'"]').first().click();
 const see=async(text)=>{await page.getByText(text,{exact:false}).filter({visible:true}).first().waitFor({state:"visible"});};
 async function use(key){await page.locator('nav a[data-value="cases"]').click();await click("case",key);}
 async function payFromSearch(trip){
    await click("search"); await click("sailing","O:0");if(trip)await click("sailing","R:0");
    await click("review");await pay();await see("예약 확정");
 }
 const passed=[], failed=[];
 const form=(key,value)=>page.locator('[data-form="'+key+'"]').selectOption(String(value));
 const check=(key)=>page.locator('.checkout input[data-check="'+key+'"]');
 async function pay(){if(!await check("agreeAll").isChecked())await check("agreeAll").click(); await click("pay");}
 const selectRoom=(leg,id)=>click("room",leg+":"+id);
 const choice=(key,id)=>page.locator('button[data-check="'+key+'"][value="'+id+'"]').click();
 const vehicle=(key,index=0)=>page.locator('[data-vehicle-act="'+key+'"]').nth(index);
 const after=(key)=>page.locator('dialog [data-after="'+key+'"], .af-menu [data-after="'+key+'"]').last().click();
 async function start(idx=0){await click("search");await click("sailing","O:"+idx);}
 async function confirm(){await click("review");await pay();await see("예약 확정");}
 async function total(n){assert.equal(await page.locator(".price").first().innerText(),n.toLocaleString('ko-KR')+'원');}
 async function verify(label,check){try{await check();assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"horizontal overflow");passed.push(label);console.log("PASS",label);}catch(e){console.error("FAIL",label,e.message,(await page.locator("body").innerText()).slice(-540));failed.push(label);await page.keyboard.press("Escape");await page.reload()}}
 try{
 
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await verify("편도 1인",async()=>{await use("walk");await payFromSearch(false);await see("35,400원");});
 await verify("왕복 가족 차량",async()=>{await use("round");await click("search");await click("sailing","O:0");await click("sailing","R:0");await click("review");await see("오는 편 · 차량 1대");await click("back");await see("선택됨");await click("review");await pay();await see("예약 확정");});
 await verify("동일 날짜 역순 출항 차단",async()=>{await use("round");await page.locator('[data-form="vehicle"]').selectOption("none");const out=await page.locator('[data-form="out"]').inputValue();await page.locator('[data-form="back"]').fill(out);await click("search");await click("sailing","O:2");await see("가는 편 도착 전 출항");assert.equal(await page.locator('[data-act=sailing][data-value^="R:"]').count(),0);await click("next-day","R");await click("sailing","R:0");await click("review");await see("결제 전 확인");});
 await verify("여객석 매진",async()=>{await use("sold");await see("여객석 매진");assert.equal(await page.locator('[data-act="sailing"][data-value="O:0"]').count(),0);});
 await verify("차량 만석",async()=>{await use("car-full");await see("차량 선적 만석");assert.equal(await page.locator('[data-value="O:0"]').count(),0);await click("remove-car");await click("sailing","O:0");});
 await verify("인원 오류",async()=>{await use("invalid");await click("search");await see("성인 1명 이상");});
 await verify("특수 예약",async()=>{await use("special");await start();await see("펫 스위트룸");await selectRoom("O","petSuite");await confirm();});
 await verify("잔여석 변경",async()=>{await use("stock");await pay();await see("잔여석이 바뀌었습니다");await click("sailing","O:2");await click("review");await pay();await see("예약 확정");});
 await verify("요금 변경",async()=>{await use("fare");await pay();await see("3,000원");await pay();await see("예약 확정");});
 await verify("결제 실패 재시도",async()=>{await use("fail");await pay();await see("거절됐습니다");await pay();await see("예약 확정");});
 await verify("결제 응답 지연",async()=>{await use("pending");await pay();await see("응답이 늦어지고");await click("pay-status");await see("결제된 내역이 없습니다");await pay();await see("예약 확정");});
 await verify("조회 경로 확인",async()=>{await use("lookup");await click("lookup");await see("발권처 또는 회원 유형");await click("correct-lookup");await click("lookup");await see("예약 확정");});
 await verify("전체 취소 + 환불 완료",async()=>{await use("full");await click("select-all");await click("preview-cancel");await see("예상 환불액");await click("confirm-cancel");await see("취소 완료");await see("환불 처리 중");await click("refund-status");await see("환불 완료");});
 await verify("부분 취소 및 환불 합계",async()=>{await use("partial");await page.locator('[data-cancel="O-adult1"]').check();await click("preview-cancel");await see("31,860원");await click("confirm-cancel");await see("일부 취소");assert.equal(await page.locator('[data-cancel="O-adult1"]').count(),0);assert.equal(await page.locator('[data-cancel="R-adult1"]').count(),1);});
 await verify("차량 유지 조건",async()=>{await use("driver");await page.locator('[data-cancel="O-adult0"]').check();await click("preview-cancel");await see("차량을 유지할");});
 await verify("발권 취소 제한",async()=>{await use("issued");await click("select-all");await click("preview-cancel");await see("발권된 예약");});
 await verify("채널의 부분 취소 제한",async()=>{await use("no-online-partial");await page.locator('[data-cancel="O-adult1"]').check();await click("preview-cancel");await see("부분 취소는 상담");});
 await verify("대리점 예약",async()=>{await use("agency");await click("select-all");await click("preview-cancel");await see("발권처에서 취소");});
 await verify("선사 결항",async()=>{await use("operator");await click("preview-cancel");const fee=page.locator(".kv").filter({hasText:"예시 공제"});assert.match(await fee.innerText(),/0원/);await click("confirm-cancel");await see("취소 완료");});
 await verify("임박 공제",async()=>{await use("near");await page.locator('[data-cancel="O-adult1"]').check();await click("preview-cancel");await see("28,320원");});
 await verify("중복 취소 방지",async()=>{await use("done");await see("취소 완료");assert.equal(await page.locator('[data-act="confirm-cancel"]').count(),0);});
 
 await verify("예약 유형 네 버튼",async()=>{
  await use("walk");assert.equal(await page.locator('button[data-act="purpose"]').count(),4);
  for(const k of ["pet","cargo","discount","normal"]){await click("purpose",k);assert.equal(await page.locator('[data-act="purpose"][aria-pressed=true]').getAttribute("data-value"),k);}
 });
 await verify("퀸제누비아 스위트룸 + 이코노미 · 빈 객실 방지",async()=>{
  await use("suite");await total(310000);await confirm();
  await page.locator('[data-cancel="O-room-suite"]').check();await click("preview-cancel");await see("객실 이용자도");
  await page.locator('[data-cancel="O-adult0"]').check();await page.locator('[data-cancel="O-adult1"]').check();await click("preview-cancel");await see("247,140원");await click("confirm-cancel");await see("일부 취소");await see("35,400원");
 });
 await verify("퀸제누비아Ⅱ 더블 + 트윈 직접 배정",async()=>{
  await use("walk");await form("adult",4);await start(1);await selectRoom("O","suite");
  await form("assign:O:suite",2);await click("review");await see("객실별 인원의 합계");await selectRoom("O","suiteTwin");
  await see("배정 4 / 4명");await total(549200);await confirm();
 });
 await verify("퀸메리 SEA 객실과 왕복 다른 선박",async()=>{
  await use("walk");await click("trip","round");await start(2);await selectRoom("O","suite");await click("sailing","R:0");await selectRoom("R","bed");
  await total(342600);await confirm();await click("select-leg","R");await click("preview-cancel");await see("61,200원");await click("confirm-cancel");await see("일부 취소");
 });
 await verify("산타모니카 진도 ↔ 제주 패밀리 4인석",async()=>{
  await use("walk");await form("route","jindo");await form("adult",4);await start();await see("산타모니카");await selectRoom("O","familyFour");await total(205600);await confirm();
 });
 await verify("진도 ↔ 추자와 추자 ↔ 제주 역방향",async()=>{
  for(const [route,label] of [["island","추자 → 진도"],["chuja","제주 → 추자"]]){
   await use("walk");await form("route",route);await form("reverse","in");await start();await see(label);await confirm();
  }
 });
 await verify("선박별 잔여 객실·차량 정보",async()=>{
  await use("walk");await click("search");
  for(let i=0;i<3;i++){
   const stock=page.locator("#stock-O"+i);await stock.locator("summary").click();
   assert.match(await stock.innerText(),/스위트룸/);assert.match(await stock.innerText(),/차량 선적 합계/);await stock.locator("summary").click();
  }
 });
 await verify("화물차 톤수·영차",async()=>{
  await use("freight");await start();await vehicle("model").selectOption("2");await vehicle("load").selectOption("loaded");await total(284400);await confirm();await see("4.5톤 단축 · 영차");
 });
 await verify("자전거 캐리어 및 전동킥보드",async()=>{
  await use("bicycle");await start();await vehicle("carrier").selectOption("1");await vehicle("scooter").selectOption("1");await total(43400);
  await confirm();await see("캐리어 포함");await see("전동킥보드 1");
 });
 await verify("차량 탁송 · 승선자 없음",async()=>{
  await use("walk");await click("purpose","cargo");await click("service","delivery");await start();await vehicle("handoff").selectOption("door");await total(164000);
  await click("review");await see("승선자 명단이 필요 없습니다");await pay();await see("예약 확정");await see("자택 탁송");await click("select-all");await click("preview-cancel");await see("147,600원");
 });
 await verify("바이크 배기량",async()=>{
  await use("walk");await click("purpose","cargo");await click("service","motor");await start();await vehicle("model").selectOption("2");await total(72400);await confirm();await see("바이크 401~600cc");
 });
 await verify("차량 추가·검색·삭제 및 운전자 부족",async()=>{
  await use("walk");await click("service","car");await start();await vehicle("add").click();await click("review");await see("운전할 성인");
  await vehicle("remove",1).click();await vehicle("search").click();await page.locator("[data-car-search]").fill("아이오닉 5");await vehicle("pick").click();await total(150400);await confirm();await see("아이오닉 5");
 });
 await verify("반려동물 체중 제한",async()=>{
  await use("special");await form("kg",10);await start(1);await see("체중 조건 확인");
  assert(await page.locator('[data-act="room"][data-value="O:petBed"]').isDisabled());await see("펫 스위트룸");await confirm();
 });
 await verify("헌혈 할인 증빙 및 요금",async()=>{
  await use("walk");await click("purpose","discount");await click("search");await see("증빙 조건을");
  const day=await page.locator('[data-form="out"]').inputValue();await page.locator('[data-form=proof]').click();await start();
  await total([0,6].includes(new Date(day+"T12:00").getDay())?28320:24780);await confirm();
 });
 await verify("수험생 할인 기간·운임",async()=>{
  await use("walk");await click("purpose","discount");await click("service","student");await page.locator('[data-form=proof]').click();
  await page.locator('[data-form="out"]').fill("2027-01-15");await click("search");await see("수험생 행사는");
  await page.locator('[data-form="out"]').fill("2026-12-31");await start();await total(17700);await confirm();
 });
 await verify("제휴 그룹·특이사항 옵션",async()=>{
  await use("walk");await click("purpose","discount");await click("service","partner");await form("partner","E");
  await page.locator('[data-form=proof]').click();await start();await total(35400);await click("review");
  await page.locator("select[data-check=memo]").selectOption({index:1});await pay();await see("예약 확정");
 });
 await verify("승객별 장애인·일반소아 표종과 유아 별도 명단",async()=>{
  await use("walk");await form('child',1);await form('infant',1);await page.locator("#fare-options summary").click();await form("fare:adult0","severe");
  await start();await total(35400);await click("review");await see("승선자 명단 · 3명");await see("유아도 승선자 명단");
  await pay();await after("list");assert.equal(await page.locator("dialog .af-person").count(),3);await after("close");
 });
 await verify("가상계좌 미입금 취소",async()=>{
  await use("bank");await pay();await see("입금 대기");await click("preview-cancel");await see("예상 환불액");
  const q=page.locator(".kv").filter({hasText:"예상 환불액"});assert.match(await q.innerText(),/0원/);await click("confirm-cancel");await see("미입금 취소");
 });
 await verify("가상계좌 입금 후 모의 세금계산서",async()=>{
  await use("bank");await pay();await see("입금 대기");await click("deposit");await see("예약 확정");await after("receipt");await see("카드 영수증은 제공되지 않습니다");
  await after("tax");await after("eligible");await after("company");await after("request");await see("모의 요청 완료");await after("close");
 });
 await verify("동의 누락 방지 · 법인 할부 · 명단 사후 입력",async()=>{
  await use("walk");await start();await click("review");await click("pay");await see("취소 및 환불 규정에 동의해 주세요.");assert.equal(await check("agreePet").count(),0);
  await choice("roster","later");await choice("cardType","법인");await page.locator("select[data-check=months]").selectOption("3");await pay();await see("예약 확정");
  await after("list");await after("fill");await after("save");await after("close");await after("receipt");await see("법인 카드 · 3개월 할부");await after("close");
 });
 await verify("결항확인서 조회",async()=>{
  await use("operator");await after("delay");await see("운항 상태");await see("예시 인쇄");await after("close");
 });
 await verify("여러 차량 취소 시 운전자 부족",async()=>{
  await use("walk");await click("service","car");await form("adult",2);await start();await vehicle("add").click();await confirm();
  await page.locator('[data-cancel="O-adult1"]').check();await click("preview-cancel");
  assert.equal(await page.locator('[data-act="confirm-cancel"]').count(),0,"한 명이 두 차량을 유지할 수 없어야 함");
  await page.locator('[data-cancel="O-car1"]').check();await click("preview-cancel");await click("confirm-cancel");await see("일부 취소");
 });
 await verify("미입금 취소 미리보기 중 입금",async()=>{
  await use("bank");await pay();await click("preview-cancel");await page.locator('[data-act="confirm-cancel"]').waitFor();
  await click("deposit");await see("예약 확정");assert.equal(await page.locator('[data-act="confirm-cancel"]').count(),0);await click("select-all");await click("preview-cancel");await see("31,860원");
 });
 await verify("가상계좌 입금기한 경과",async()=>{
  await use("bank");await pay();await see("입금 대기");
  try{
   await page.clock.setFixedTime(new Date('2026-12-22T04:15:00Z'));await click("hide");await click("open");
   await see("입금 기한이 지났습니다");assert.equal(await page.locator('[data-act="deposit"]').count(),0);
   await click("preview-cancel");await click("confirm-cancel");await see("미입금 취소");
  }finally{await page.clock.setFixedTime(new Date('2026-12-22T03:00:00Z'))}
 });
 await verify("객실 필터·4kg 경계",async()=>{
  await use("special");await form("kg",4);await start(1);assert(await page.locator('[data-act=room][data-value="O:petEco"]').isDisabled());
  await click("filter-O","plain");assert.equal(await page.locator('[data-act=room][data-value="O:petEco"]').count(),0);
  await click("filter-O","all");await see("펫코노미");
 });
 await verify("명단·영수증 재조회 및 모의 결제 중복 방지",async()=>{
  await use("walk");await payFromSearch(false);const id=(await page.locator('h2').filter({hasText:"예약 DEMO-"}).first().innerText()).split(' ')[1];
  await after("card");await after("unpaid");await after("pay");await see("모의 결제 완료");await after("close");
  await page.reload();await click("open",id);await after("card");await after("unpaid");await see("다시 결제할 수 없습니다");await after("close");
  await after("receipt");await see("최초 승인액");await after("close");
 });
 await verify("단체 20명 하한 및 50명 설정",async()=>{
  await use("walk");await form("adult",19);await page.locator("#fare-options summary").click();await form("fare:adult0","group");
  await click("search");await see("20명 이상일 때");await form("adult",50);await start(1);await see("배정 50 / 50명");await click("review");await see("승선자 명단 · 50명");
 });
 await verify("주소·조회·결제 모바일 가로넘침 검사",async()=>{
  for(const width of [320,375,390,768,1280]){
   await page.setViewportSize({width,height:844});
   const ok=async stage=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),stage+" "+width);
   await use("round");await ok("조건");await start(1);await selectRoom("O","suiteTwin");await click("sailing","R:2");await ok("객실");
   await click("review");await ok("결제");await pay();await see("예약 확정");await ok("조회");await click("select-all");await click("preview-cancel");await ok("취소");
  }
  await page.setViewportSize({width:390,height:844});
 });
 assert.deepEqual(unexpected,[]);
 console.log("browser scenarios",passed.length,"failed",failed);assert.deepEqual(failed,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
