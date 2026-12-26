"use strict";
const M=Ferry;
const root=document.querySelector("#app"), nav=document.querySelector("#nav");
const won=n=>Number(n).toLocaleString("ko-KR")+"원";
const esc=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const legName=l=>l==="O"?"가는 편":"오는 편";
const describe=t=>esc(t.from)+" → "+esc(t.to)+" · "+esc(t.day)+" "+esc(t.time);
const ROUTE_NAMES={mokpo:"목포 ↔ 제주",jindo:"진도 ↔ 제주",chuja:"추자 ↔ 제주",island:"진도 ↔ 추자"};
const PURPOSES={normal:"일반·차량",pet:"반려동물",cargo:"화물·자전거·탁송",discount:"할인·제휴"};
const storageKey="ferry-demo-bookings-v1";
let records={};
try{records=JSON.parse(localStorage.getItem(storageKey)||"{}");}catch{}
const persist=()=>{try{localStorage.setItem(storageKey,JSON.stringify(records));}catch{}};
const S={filters:{},tab:"book",step:0,form:M.initial(),chosen:{},preset:"",notice:"",extra:0,resolved:false,payPending:false,id:null,lookup:{provider:"auto",method:"guest",code:""},selected:[],preview:false};
const goodNotice=s=>s?'<div class="notice" role="status">'+esc(s)+'</div>':"";
const badNotice=s=>s?'<div class="notice error" role="alert">'+esc(s)+'</div>':"";
const button=(label, action, value="",variant="")=>'<button type="button" class="btn '+variant+'" data-act="'+action+'" data-value="'+esc(value)+'">'+esc(label)+'</button>';
const option=(id,label,selected)=>'<option value="'+esc(id)+'" '+(String(id)===String(selected)?"selected":"")+'>'+esc(label)+'</option>';
const select=(key,label,items,value,lookup=false)=>
 !lookup&&["pets","bikes","eBikes","racks","trailers","scooter","vehicleCount"].includes(key)?amountPicker(key,label,items,value):'<label class="field">'+label+'<select data-'+(lookup?"lookup":"form")+'="'+key+'">'+items.map(([id,text])=>option(id,text,value)).join("")+'</select></label>';
const field=(key,label,type,value)=>'<label class="field">'+label+'<input type="'+type+'" data-form="'+key+'" value="'+esc(value)+'" '+(type==="date"?'min="'+(key==="back"&&S.form.out>M.dateOffset(0)?S.form.out:M.dateOffset(0))+'"':"")+'></label>';
const num=(key,label)=>amountPicker(key,label,counts(50,"명"),S.form[key]);
const kv=(key,value)=>'<div class="kv"><span>'+key+'</span><strong>'+value+'</strong></div>';
const total=amount=>'<div class="sum"><strong>예상 결제액</strong><span class="price">'+won(amount)+'</span></div>';
const renderLines=items=>items.map(x=>kv(legName(x.leg)+" · "+x.label,won(x.amount))).join("");
function bookLegs(){return S.form.trip==="round"?["O","R"]:["O"];}
function optionsFor(leg){return M.schedule[S.form.route].map((_,i)=>M.sailing(S.form,leg,i,S.preset));}
function chosen(){return bookLegs().flatMap(k=>Number.isInteger(S.chosen[k])?[M.sailing(S.form,k,S.chosen[k],S.preset)]:[]);}
function ticketTitle(b){return "예약 "+esc(b.id);}
function statusName(b){return b.paid===false&&b.status!=="cancelled"?"입금 대기":b.status==="cancelled"?"취소 완료":b.status==="partial"?"일부 취소":"예약 확정";}
function activeRecord(){return S.id?records[S.id]:null;}
function renderHeader(){
 const modes=[["book","예약"],["manage","조회·취소"],["cases","바로 체험"]];
 nav.innerHTML=modes.map(([t,label])=>'<a href="#'+t+'" data-act="tab" data-value="'+t+'" class="'+(S.tab===t?"active":"")+'" '+(S.tab===t?'aria-current="page"':"")+'>'+label+'</a>').join("");
 const title={book:"제주 뱃길 예약",manage:"예약 조회·취소",cases:"예약·취소 시나리오"}[S.tab];
 document.querySelector("#page-title").textContent=title;
 document.querySelector("#subtitle").textContent={
  book:"배편과 객실, 차량 선적 공간을 확인하세요.",
  manage:"모의 예약을 찾고 예상 환불액을 확인하세요.",
  cases:"상황을 선택하면 재현에 필요한 조건을 불러옵니다."
 }[S.tab];
}
const external=(src,name)=>'<a target="_blank" rel="noopener" href="'+esc(src)+'">'+esc(name)+'</a>';
const official=(code,label)=>external('https://www.seaferry.co.kr/bbs/content.php?co_id='+code,label);
function locationButton(ship,room){
 const i=Fleet[ship].rooms.findIndex(r=>r.id===room.id);
 const points=DeckView.spots(ship,"rooms",i);
 const floors=[...new Set(points.map(p=>p.floor).filter(Boolean))].sort().join("·");
 const label=points[0].landmark?floors+"층 · "+points[0].landmark:floors?floors+"층"+(points[0].truth==="vr"?" · VR 참고":""):points[0].truth==="zone"?"여객 갑판 · 예시":"배치 예시";
 return '<button type="button" class="tour-link room-map" data-tour="'+ship+'" data-room="'+room.id+'" data-view="map" aria-label="'+esc(room.name)+' 3D 위치 보기, '+label+'"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/></svg><span>'+label+'</span><b>3D 위치 ›</b></button>';
}
const tourButton=(ship,room="",label="3D 둘러보기")=>'<button type="button" class="tour-link" data-view="'+(room?"inside":"outside")+'" data-tour="'+ship+'" data-room="'+room+'"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5"/></svg>'+label+'</button>';
const counts=(max,unit,start=0)=>Array.from({length:max+1-start},(_,i)=>[i+start,(i+start)+unit]);
const choices=(act,name,values,active)=>'<div class="choices" role="group" aria-label="'+name+'">'+Object.entries(values).map(([id,label])=>'<button type="button" class="choice" data-act="'+act+'" data-value="'+id+'" aria-pressed="'+(id===active)+'" data-active="'+(id===active)+'">'+label+'</button>').join("")+'</div>';
const services={normal:{normal:"여객만",car:"여객과 차량"},cargo:{cargo:"화물차",bicycle:"자전거",motor:"바이크",delivery:"내 차만 보내기"},discount:{blood:"헌혈",student:"수험생",partner:"제휴업체"},pet:{pet:"반려동물"}};
const vehicles={none:"없음",compact:"경차",standard:"승용차",suv:"SUV · 승합",ev:"전기차",camper:"캠핑카",truck:"1톤 · 1.2톤",bike:"바이크",freight:"자동화물"};
// Each booking mode keeps its own options, including per-leg vehicle changes.
const modeKeys=["service","vehicle","vehicleCount","vehicleModel","vehicleLoad","handoff","carsByLeg","pets","returnPets","petType","kg","bikes","eBikes","trailers","racks","scooter","partner"];
function chooseMode(s,purpose,service){
 const cache=s.modes??={};
 const last=s.lastMode??={};
 const previous=Object.fromEntries(modeKeys.map(k=>[k,s[k]]));
 cache[s.service]=previous;
 last[s.purpose]=s.service;
 const target=service||last[purpose]||Object.keys(services[purpose])[0];
 newService(s,target);
 s.purpose=purpose;
 if(cache[target])Object.assign(s,cache[target]);
 else if(previous.service!=="delivery"&&target!=="delivery"){
   if(purpose==="pet"||purpose==="discount"||target==="bicycle"){
     for(const k of ["vehicle","vehicleCount","vehicleModel","vehicleLoad"])s[k]=previous[k];
   }
   if(purpose!=="discount"&&(previous.pets||Number(previous.returnPets))){
     s.pets=previous.pets;s.returnPets=previous.returnPets;
   }
   if(previous.bikes||previous.eBikes||previous.trailers||previous.scooter){
     for(const k of ["bikes","eBikes","trailers","scooter","racks"])s[k]=previous[k];
   }
 }
 if(s.service==="student"&&!M.studentOffer(s))newService(s,"blood");
 s.rooms={};S.chosen={};S.filters={};S.notice="";
}
const newService=(s,v)=>{
 s.service=v;s.proof=false;
 s.vehicle=({car:"standard",motor:"bike",cargo:"freight",delivery:"standard"})[v]||"none";
 Object.assign(s,{vehicleCount:1,vehicleModel:0,vehicleLoad:"empty",handoff:"terminal",carsByLeg:{}});
 s.pets=Number(v==="pet");s.returnPets="";s.bikes=Number(v==="bicycle");
 Object.assign(s,{eBikes:0,scooter:0,trailers:0,racks:0});
 if(s.checkout)s.checkout.agreePet=false;
};
const bikeUnits=s=>s.bikes+s.eBikes+s.trailers+s.scooter;
const petTotal=s=>M.petCount(s,"O")+M.petCount(s,"R");
const petText=s=>s.trip==="round"?"가는 편 "+s.pets+"마리 · 오는 편 "+M.petCount(s,"R")+"마리":s.pets+"마리";
function bikeFields(s){
 const extras=select("bikes","일반 자전거",counts(10,"대"),s.bikes)+select("eBikes","전기자전거",counts(10,"대"),s.eBikes)+
  select("racks","캐리어 추가",counts(s.bikes+s.eBikes,"개"),s.racks)+select("trailers","트레일러 장착 자전거",counts(10,"대"),s.trailers)+
  select("scooter","전동킥보드",counts(10,"대"),s.scooter);
 return '<div class="fields transport-fields bikes-entry">'+extras+'</div>'+
  (bikeUnits(s)?Vehicles.cycleBill({...s,carrier:s.racks}):"")+
  '<p class="mini">캐리어는 자전거 한 대당 한 개까지 추가할 수 있습니다. 트레일러 장착 자전거는 별도 항목에만 입력하세요.</p>';
}
function petInputs(s){
 const rt=s.trip==="round";
 const weights=[...Array.from({length:60},(_,i)=>i+1),0.5,3.9,4.1,9.9,10.1].sort((a,b)=>a-b).map(x=>[x,x+"kg"]);
 return '<div class="fields pet-entry">'+select("pets",rt?"가는 편 반려동물":petTotal(s)?"마릿수":"반려동물",counts(6,"마리"),s.pets)+
  (rt?select("returnPets","오는 편 반려동물",[["","가는 편과 동일"],...counts(6,"마리")],s.returnPets):"")+
  (petTotal(s)?select("petType","동반 동물",[["dog","반려견"],["cat","반려묘"],["other","기타 · 선사 문의"]],s.petType)+select("kg","가장 무거운 동물",weights,s.kg):"")+'</div>'+
  (petTotal(s)?'<div class="notice">체험판은 성인 보호자 1명과 펫 객실·세트·좌석 1개당 1마리로 배정합니다. 여러 마리를 동반하면 선사에 실제 조건을 확인하세요. '+official("p201&tab=pet","케이지와 펫 객실 기준")+'</div>':"");
}
function transportFields(s,optional=false){
 const kind=s.service;
 const fields=body=>'<div class="fields transport-fields">'+body+'</div>';
 if(!optional&&kind==="bicycle")return bikeFields(s);
 if(!optional&&!["car","cargo","motor","delivery"].includes(kind))return "";
 const quantity=label=>select("vehicleCount",label,counts(50,"대",1),s.vehicleCount);
 const models=label=>select("vehicleModel",label,Vehicles.modelsFor(s.vehicle).map(([id,name])=>[id,name.replace(/^바이크 /,"")]),s.vehicleModel);
 if(kind==="motor")return fields(models("바이크 배기량")+quantity("바이크 대수"));
 if(kind==="cargo")return fields(
   select("vehicle","화물차 구분",[["truck","1톤 · 1.2톤"],["freight","자동화물 · 2.5톤 이상"]],s.vehicle)+quantity("화물차 대수")+
   models("톤수·차량명")+select("vehicleLoad","적재 상태",Vehicles.loads,s.vehicleLoad));
 const delivery=kind==="delivery";
 const options=Object.entries(vehicles).filter(([key])=>!delivery||!["none","truck","freight","camper"].includes(key));
 return fields(select("vehicle",delivery?"탁송 차종":optional?"동반 차량 · 선택":"차량 종류 · 필수",options,s.vehicle)+
   (s.vehicle!=="none"?quantity(delivery?"탁송 대수":"차량 대수"):"")+
   (s.vehicle==="camper"?models("제작 구분 · 길이"):"")+
   (s.vehicle==="bike"?models("배기량 · 차륜"):"")+
   (["truck","freight"].includes(s.vehicle)?models("톤수·차량명")+select("vehicleLoad","적재 상태",Vehicles.loads,s.vehicleLoad):"")+
   (delivery?select("handoff","탁송 방법",Vehicles.handoffs,s.handoff):""));
}
function servicePanel(s){
 let html=s.purpose==="pet"?"":choices("service","세부 유형",services[s.purpose],s.service);
 if(s.purpose==="discount"&&!M.studentOffer(s)){
   html=html.replace('data-value="student"','data-value="student" disabled aria-describedby="student-dates"');
   html+='<p class="mini eligibility" id="student-dates">수험생 할인은 목포 ↔ 제주에서 2026. 11. 20.부터 12. 31.까지 탑승하는 경우에만 선택할 수 있어요.</p>';
 }
 html+=transportFields(s);
 const info={
  blood:"승선일 기준 최근 3개월 내 헌혈 증빙이 필요합니다. 이코노미·다인침대 최대 4인, 평일 30%·주말 20% 예시입니다. 연휴·특송 기간 등은 공식 제외일을 확인하세요.",
  student:"2026.11.20~12.31 목포 ↔ 제주 이코노미에 한해 수험생과 동반 1인까지 50%를 적용합니다. 수험표가 필요합니다.",
  partner:"본인 소속을 확인할 수 있는 증빙 원본을 지참하세요. 사진·사본은 인정되지 않습니다. 제휴 B는 스탠다드와 이코노미, 그 외는 이코노미 기준입니다. 제휴 요금은 할인 전 예시로 표시합니다.",
  cargo:"화물차는 톤수와 적재 상태를 선택하세요. 짐이 있으면 24시간 이내 공인 계근표가 필요합니다. 1톤 객실 업그레이드는 별도 행사입니다.",
  delivery:s.handoff==="door"?"제휴 운송사가 자택에서 차량을 인수하는 탁송입니다. 실제 접수 가능 지역과 요금은 별도로 확인하세요.":"승객 없이 출발항에서 차를 맡기고 도착항에서 받습니다. 사전에 하역사와 인계 시간을 정하세요.",
  motor:"항차별로 바이크 선적 공간을 확인합니다. 일반 승용차와 요금이 다릅니다.",
  bicycle:s.trip==="round"?"항차를 선택한 뒤 가는 편과 오는 편의 수량을 따로 바꿀 수 있습니다.":"품목별 수량을 입력하세요. 캐리어만 추가할 때 자전거 대수는 그대로 두세요."
 };
 if(info[s.service])html+='<div class="notice">'+info[s.service]+' '+(s.service==="delivery"?(s.handoff==="door"?external("https://www.seaferry.co.kr/counter.php","탁송 접수처"):official("p403","항구 인계 절차")):official("p201","공식 예약 안내"))+'</div>';
 if(s.service==="car")html+='<p class="mini">항차 선택 후 차량별로 모델과 규격을 바꿀 수 있습니다. 차량이 없으면 ‘여객만’을 선택하세요.</p>';
 if(s.service==="partner")html+=select("partner","제휴 구분",["A","B","C","D","E"].map((a,i)=>[a,a+" · "+["관세청 등","한국전력공사 등","코레일 등","4·3 희생자 유가족 등","전남 사랑애 서포터즈"][i]]),s.partner);
 if(s.purpose==="discount")html+='<label class="line-select"><input type="checkbox" data-form="proof" '+(s.proof?"checked":"")+'>대상과 증빙 조건을 확인했습니다.</label>';
 return html;
}
function extras(s){
 if(s.service==="delivery")return "";
 const fares=M.passengers(s).filter(x=>x.type!=="infant");
 const custom=fares.filter(x=>s.fare[x.key]&&s.fare[x.key]!== (x.type==="adult"?"standard":x.type)).length;
 const extraCar=s.purpose==="pet"||s.purpose==="discount"||s.service==="bicycle";
 const extraBikes=s.service!=="bicycle";
 const petFields=petInputs(s);
 const fareInputs=fares.map(p=>select("fare:"+p.key,p.label,Object.entries(M.tickets).filter(([id])=>id!=="infant"&&(["child","twelve","free"].includes(id)===(p.type==="child"))).map(([id,[name]])=>[id,name]),p.fare)).join("");
 const group=(id,title,body)=>'<section class="form-group" id="'+id+'"><h3>'+title+'</h3>'+body+'</section>';
 const people='<div class="fields three pax-row" id="pax">'+num("adult","성인")+num("child","소아")+num("infant","유아")+'</div>';
 const heading='<div class="row"><h3>승객별 표종·할인'+(custom?' · '+custom+'명 적용':'')+'</h3><details class="help"><summary>적용 기준</summary><p class="mini">유아는 12개월 미만입니다. 12~24개월 미만은 소아에서 소아무임을 선택하세요. 이코노미 기준으로 계산하며 객실 단위 요금에 개인 할인은 적용되지 않습니다.</p></details></div>';
 const discount=fares.length?'<section class="form-group" id="fare-options">'+heading+'<div class="fields fares-grid">'+fareInputs+'</div></section>':"";
 const pets=group("companions",s.purpose==="pet"?"동반 반려동물":"반려동물",petFields);
 const cars=extraCar?group("optional-car","동반 차량",transportFields(s,true)):"";
 const bikes=extraBikes?group("small-cargo","자전거·전동킥보드",bikeFields(s)):"";
 return people+(s.purpose==="pet"?pets+cars:"")+discount+
  '<div class="optional-inputs" id="extras-'+s.service+'"><div class="extra-heading"><strong>추가 동반·선적</strong><span>선택 사항</span></div>'+(s.purpose==="pet"?"":pets+cars)+bikes+'</div>';
}
function vesselPreview(ship){
 const ref=ship==="sm"?"eco":"suite";
 return '<article class="vessel-tile"><button class="vessel-image" type="button" data-tour="'+ship+'" data-room="'+ref+'" data-view="outside" aria-label="'+Fleet[ship].name+' 선박 전체 3D 보기">'+
  '<img loading="lazy" src="previews/'+ship+'.jpg" width="723" height="462" alt=""><span>'+Fleet[ship].name+'<b aria-hidden="true">↗</b></span></button>'+
  '<div><button type="button" data-tour="'+ship+'" data-room="'+ref+'" data-view="map" aria-label="'+Fleet[ship].name+' 3D 지도">3D 지도</button>'+
  '<button type="button" data-tour="'+ship+'" data-room="'+ref+'" data-view="inside" aria-label="'+Fleet[ship].name+' 실내 3D">실내 3D</button></div></article>';
}
function plan(s){
 const ports=M.ROUTES[s.route];
 const shipIds=M.schedule[s.route].map(x=>x[0]);
 return '<div class="plan-title"><h2>여정 조건</h2>'+choices("trip","여정 형태",{one:"편도",round:"왕복"},s.trip)+'</div>'+
 '<div class="fields route-fields">'+select("route","항로",Object.entries(ROUTE_NAMES),s.route)+'<button type="button" data-act="swap" aria-label="출발지와 도착지 바꾸기" title="출발지와 도착지 바꾸기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" width="20" height="20"><path d="m15 3 5 5H4m5 13-5-5h16"/></svg></button>'+select("reverse","가는 방향",[["out",ports[0]+" → "+ports[1]],["in",ports[1]+" → "+ports[0]]],s.reverse)+'</div>'+
 '<div class="fields date-row" id="travel-dates">'+field("out","가는 날","date",s.out)+(s.trip==="round"?field("back","오는 날","date",s.back):"")+'</div>'+stayControls(s)+(S.dateHint?'<p class="mini date-hint" role="status">'+esc(S.dateHint)+'</p>':'')+'<div class="fields category-row" id="modes">'+
 '<div class="field purpose" role="group" aria-labelledby="purpose-label"><span id="purpose-label">예약 유형</span><div class="purpose-options">'+
 Object.entries(PURPOSES).map(([key,label])=>'<button type="button" class="choice" data-act="purpose" data-value="'+key+'" aria-pressed="'+(s.purpose===key)+'">'+label+'</button>').join("")+'</div></div></div>'+
 servicePanel(s)+

 extras(s)+badNotice(S.notice)+sampleLinks()+
 '<section class="preview-list"><div class="row"><h3>객실·편의시설 둘러보기</h3><span class="chip">3D</span></div><p class="mini">배를 누르면 선박 전체가 열립니다. 객실은 항차를 고른 뒤 선택하세요.</p><div class="vessel-grid">'+shipIds.map(vesselPreview).join("")+'</div></section>'+
 '<div class="official-row">'+official("p701","월간 운항표")+'</div>';
}
function preBoarding(t,paid=true){
 const lead=t.from+" 출발 · "+t.ship+"　";
 const tip=!paid?"가상계좌 입금 대기 중입니다. 모의 입금을 확인하면 선적 안내가 표시됩니다.":
  (t.from==="목포"&&t.vessel==="q1"?"자전거 승선권을 미리 구매했다면 영수증을 준비해 선적 장소로 이동하세요. 현장 구매는 매표실에서 결제하고 영수증을 받으세요.":
   t.from==="목포"&&t.vessel==="q2"?"모바일 승선권과 신분증을 준비하세요. 승선권을 받지 못한 경우 먼저 매표실에서 발권하세요.":
   "실제 여행 전 선적 장소와 마감 시각, 결제 내역을 선사에 확인하세요.");
 return '<p class="mini">'+esc(lead+tip)+' '+official("p407","출발항별 안내")+'</p>';
}
function proofGuide(s,trips){
 if(s.purpose!=="discount")return "";
 const detail={blood:"최근 3개월 이내 본인 헌혈증서 또는 레드커넥트 증빙과 신분증을 챙기세요. 최대 4인까지 적용하는 예시입니다.",student:"수험표와 신분증을 준비하세요. 수험생을 포함해 최대 2명까지 적용하는 예시입니다.",partner:"제휴 "+s.partner+" 그룹의 사원증 등 소속 증빙 원본과 신분증을 준비하세요. 제휴 할인액은 모의 합계에서 차감하지 않습니다."}[s.service];
 const excluded=trips.some(t=>Vehicles.init(s,t).cars.some(c=>["truck","bike"].includes(c.kind)));
 return '<div class="notice"><strong>승선 전 준비물</strong><br>'+detail+
  (excluded&&["blood","partner"].includes(s.service)?" 1톤 차량과 바이크의 선적료에는 행사가 적용되지 않습니다.":"")+
  ' 연휴와 특별 수송 기간 등 제외일은 '+official("p201","공식 행사 조건")+'을 확인하세요.</div>';
}
function sailingSummary(s,trips){
 if(s.trip!=="round")return "";
 return '<div class="leg-grid">'+bookLegs().map(k=>{
  const t=trips.find(item=>item.leg===k);
  const pet=M.petCount(s,k);
  let label=legName(k)+(t?" · "+t.ship:" · 항차 미선택");
  const parts=t?[t.from+" → "+t.to+"　"+t.time+" 출항"]:["선박을 고르면 잔여량이 표시됩니다."];
  if(petTotal(s))parts.push(pet?"반려동물 "+pet+"마리":"반려동물 미동반");
  if(t&&M.heads(s))parts.push(M.roomLabel(s,t)||"객실 선택 필요");
  if(t)parts.push("선적　"+Vehicles.summary(s,t));
  return '<button type="button" data-go="leg-'+k+'"><strong>'+esc(label)+'</strong><span>'+parts.map(esc).join('</span><span>')+'</span></button>';
 }).join("")+'</div>';
}
function bookAside(){
 const s=S.form,trips=S.step?chosen():[];
 return '<aside class="aside card"><h2>나의 여정</h2>'+kv("항로",direction(s))+kv("가는 날",esc(s.out))+(s.trip==="round"?kv("오는 날",esc(s.back)):"")+kv("여정",s.trip==="round"?"왕복":"편도")+kv("예약",services[s.purpose][s.service]||"여객")+
 (s.service==="delivery"?"":kv("승객","성인 "+s.adult+" · 소아 "+s.child+" · 유아 "+s.infant))+
 (!trips.length&&petTotal(s)?kv("반려동물",petText(s)):"")+
 (!trips.length&&s.vehicle!=="none"?kv("차량·선적",vehicles[s.vehicle]+" "+s.vehicleCount+"대"):"")+
 (!trips.length&&bikeUnits(s)?kv("자전거·킥보드",bikeUnits(s)+"대"+(s.racks?" · 캐리어 "+s.racks+"개":"")):"")+
 trips.map(t=>kv(legName(t.leg),t.ship+"<br>"+esc(t.day)+" "+t.time)+(M.heads(s)?kv("객실",M.roomLabel(s,t)||"선택 필요"):"")+(M.petCount(s,t)?kv("동반 동물",M.petCount(s,t)+"마리"):"")+kv("차량·선적",esc(Vehicles.summary(s,t)||"없음"))).join("")+
 (trips.length?total(M.sum(M.lines(s,trips,S.extra))):'<p class="mini qs">항차와 객실을 선택하면 예상 금액을 볼 수 있습니다.</p>')+
 '<details open class="fold" id="guide"><summary>공식 안내 바로가기</summary><div class="guide">'+[["p201","예약 유형"],["p101","운임표"],["p702","오늘의 운항"],["p703","주간 일정"],["p401","승선 절차"],["p402","차량 선적"],["p403","탁송"],["p404","교통약자"],["p405","반려동물"],["p406","바이크"],["p407","자전거"],["p902","예약 조회·취소"]].map(([c,n])=>official(c,n)).join("")+'</div></details></aside>';
}
function cabinPanel(s,t){
 const a=M.rooms(s,t),list=Fleet[t.vessel].rooms;
 const rem=RoomPicker.remaining(s,t),filter=S.filters[t.leg]||"all";
 const available=!!S.filters["available"+t.leg],low=!!S.filters["price"+t.leg];
 const limitReason=r=>M.restriction(s,t,r)||(rem>0&&rem<r.minPeople?r.minPeople+"명부터 선택":"");
 const cards=list.filter(r=>(filter==="all"||r.pet===(filter==="pet"))&&(!available||!limitReason(r)));
 if(low)cards.sort((x,y)=>M.price(s,t,x)-M.price(s,t,y));
 const toggle=(key,text,on)=>'<button class="quick-filter" type="button" data-act="'+key+'" data-value="'+t.leg+'" aria-pressed="'+on+'">'+text+'</button>';
 return '<div class="cabin-panel" id="cabins-'+t.leg+'"><div class="row"><h3>'+legName(t.leg)+' 객실·좌석</h3>'+tourButton(t.vessel,"","선내 3D")+'</div>'+
 '<p class="mini selected-ship">'+esc(t.ship)+' · '+t.time+' 출항'+(t.time==="01:00"?' · 새벽 출항 유의':'')+'</p>'+
 (s.vehicle!=="none"||bikeUnits(s)?'<button type="button" class="to-vehicle" data-go="vehicle-'+t.leg+'">'+esc(Vehicles.summary(s,t))+' · 선적 정보 확인</button>':"")+
 quickRooms(s,t,a)+RoomPicker.proposals(s,t,a)+RoomPicker.panel(s,t,a)+
 '<div class="other-rooms" id="room-list-'+t.leg+'"><h3>객실별 요금과 위치</h3>'+jump("vehicle-"+t.leg,s.vehicle==="none"?"자전거·킥보드":"차량·선적","small")+'</div>'+
  choices("filter-"+t.leg,"객실 필터",{all:"전체보기",pet:"펫 동반",plain:"펫 미동반"},filter)+
 '<div class="room-order">'+toggle("available","선택 가능만",available)+toggle("price","낮은 표시가순",low)+'<span class="mini" aria-live="polite">'+cards.length+'종</span></div>'+
 (cards.length?"":'<div class="notice">조건에 맞는 객실이 없습니다. 전체보기로 바꾸거나 필터를 해제하세요.</div>')+
 '<div class="rooms">'+cards.map(r=>{
   const key=t.leg+":"+r.id,restr=limitReason(r),selected=a.some(x=>x.id===r.id),stock=M.stock(t,r);
   const invalid=!!restr||selected;
   const addOne=!invalid&&rem>r.cap?button("+ 1"+(r.unit==="인"?"명":r.unit),"add-unit",key,"small add-unit"):"";
   const term=rem>0?"추가":a.length>1?"전체 교체":"선택";
   return '<article class="room '+(selected?"selected":"")+'"><div class="row"><span class="mini">'+(r.unit==="인"?"1인 요금":r.cap+"인 · 1"+r.unit)+'</span><span class="tag '+(stock?"":"bad")+'">'+(r.exclusive?"전용":stock?"잔여 "+stock+(r.unit==="인"?"석":r.unit):"매진")+'</span></div><h3>'+r.name+'</h3><p class="mini">'+r.note+'</p><strong>'+won(M.price(s,t,r))+'</strong>'+locationButton(t.vessel,r)+'<div class="room-actions">'+tourButton(t.vessel,r.id,"내부 3D")+'<button type="button" class="tour-link" data-tour="'+t.vessel+'" data-room="'+r.id+'" data-view="photo" aria-label="'+esc(r.name)+' 실제 사진">실제 사진</button><button class="btn small '+(selected?"primary":"")+'" data-act="room" data-value="'+key+'" '+(invalid?"disabled":"")+'>'+(selected?"선택됨":restr||term)+'</button></div>'+addOne+'</article>';
 }).join("")+'</div></div>';
}
function legPanel(s,leg){
 const sel=chosen().find(t=>t.leg===leg);
 return '<section class="leg" id="leg-'+leg+'"><h3>'+legName(leg)+' · '+esc(leg==="O"?s.out:s.back)+'</h3>'+
 changeDayPrompt(s,leg)+optionsFor(leg).sort((a,b)=>a.time.localeCompare(b.time)).map(t=>{
   const unavailable=nextSailingIssue(s,t);
const on=sel?.index===t.index;
  const pets=M.petCount(s,t);
  const petFit=pets?Fleet[t.vessel].rooms.filter(r=>r.pet&&!M.restriction(s,t,r)).map(r=>r.name.replace("펫 스탠다드 다인침대실","펫 스탠다드")).join(" · "):"";
  return '<div class="sailing '+(on?"selected":"")+'"><div><h3>'+t.time+' – '+t.arrival+' · '+t.ship+'</h3><div class="mini">'+t.from+' → '+t.to+(s.service==="delivery"?"":" · 일반 "+won(t.base)+"부터")+'</div><div class="numbers"><span class="tag '+(t.seats?"":"bad")+'">'+(t.seats?"여객 "+t.seats+"석":"여객석 매진")+'</span><span class="tag '+(t.cars?"":"bad")+'">'+(t.cars?"선적 "+t.cars+"대":"차량 만석")+'</span></div></div>'+
  (unavailable?'<span class="mini closed-sailing">'+esc(unavailable)+'</span>':button(on?"선택됨":"선택","sailing",leg+":"+t.index,on?"primary":""))+
   (unavailable?"":stockPreview(s,t))+
  (pets&&(!petFit||unavailable)?'<div class="sail-extra">반려동물 '+pets+'마리 · '+s.kg+'kg 기준 '+(petFit?'동반 가능 객실　'+esc(petFit):'별도 확인 필요')+'</div>':"")+
  '<details class="inventory" '+(on?'open ':'')+'id="stock-'+leg+t.index+'"><summary>전체 객실·차종별 잔여 보기</summary>'+Fleet[t.vessel].rooms.map(r=>kv(r.name,r.exclusive?"단체 문의":M.stock(t,r)+(r.unit==="인"?"석":r.unit))).join("")+kv("차량 선적 합계",t.cars+"대")+Vehicles.inventory(t)+tourButton(t.vessel)+'</details></div>';
 }).join("")+
 (sel?(sel.time==="01:00"?'<div class="notice warn">새벽 1시 출항입니다. 전날 밤 탑승 준비가 필요한지 확인하세요.</div>':"")+(s.service!=="delivery"?cabinPanel(s,sel):"")+'<div id="vehicle-'+leg+'">'+Vehicles.render(s,sel)+'</div>':"")+'</section>';
}
function direction(s){
 const pair=[...M.ROUTES[s.route]];
 return (s.reverse==="in"?pair.reverse():pair).join(" → ");
}
function jump(id,text,cls=""){
 return '<button type="button" class="btn '+cls+'" data-go="'+id+'">'+text+'</button>';
}
function journeyDock(s,trips){
 const legs=bookLegs(),missing=legs.find(k=>!trips.some(t=>t.leg===k));
 const noMatch=S.step===1&&legs.find(k=>optionsFor(k).every(t=>nextSailingIssue(s,t)));
 const problem=S.step===1&&trips.find(t=>M.checkLeg(s,t));
 let meta=(s.trip==="round"?"왕복":"편도")+" · "+(s.service==="delivery"?"차량 탁송":"승객 "+(s.adult+s.child+s.infant)+"명");
 let headline=direction(s),control,previous="";
 if(!S.step){
   const extras=[s.service!=="delivery"&&s.vehicle!=="none"?"차량 "+s.vehicleCount+"대":"",petTotal(s)?"반려동물":"",bikeUnits(s)?"자전거 등 "+bikeUnits(s)+"대":""].filter(Boolean);
   if(extras.length)meta+=" · "+(extras.length>1?"추가 "+extras.length+"종":extras[0]);
   control=button("항차 조회","search","","primary");
   if(s.service!=="delivery")previous=jump("pax","인원·옵션","small");
 }else{
   if(trips.length){
      meta=(S.step===1?"항차 "+trips.length+"/"+legs.length+" · ":"")+"예상 결제액";
      headline=won(M.sum(M.lines(s,trips,S.extra)));
   }
   if(S.step===1){
     if(noMatch){
        const change=changeDayPrompt(s,noMatch);
        control=change?button("다음 날 조회","next-day",noMatch,"primary"):jump("condition","여정 수정","primary");
        meta=legName(noMatch)+(change?" · 마감":" · 조건 확인");headline=change?"가능한 편 없음":"조건을 바꿔 주세요";
        if(change)previous=jump("condition","여정 수정","small");
      }else if(problem){
        const reason=M.checkRooms(s,problem);
        control=button(reason?"객실 배정":"선적 확인","review","","primary");
        meta=legName(problem)+" · "+(reason?"배정 미완료":"선적 조건 확인");
      }else control=missing?jump("leg-"+missing,legName(missing)+" 선택","primary"):button("요금 확인","review","","primary");
      if(!noMatch&&legs.length===2&&trips.length){
       previous='<div class="dock-legs">'+trips.map(t=>jump("leg-"+t.leg,legName(t.leg),"small")).join("")+'</div>';
     }else if(!noMatch)previous=jump("condition","여정 수정","small");
   }else{
     const ready=!Checkout.validate(s);
      if(!S.payPending)previous=button("항차로","back","","small");
      control=ready||S.payPending?payControl():jump("payment","결제·동의","primary");
   }
 }
 return '<div class="journey-dock">'+RoomPicker.dock(s,trips)+'<div class="wrap dock-inner"><div class="dock-total" aria-live="polite"><span>'+meta+'</span><strong>'+headline+'</strong></div>'+previous+control+'</div></div>';
}
function bookPage(){
 const s=S.form;
 const stepTitles=["여정 조건","항차·객실","명단·결제"];
 const stepBar='<ol class="steps">'+stepTitles.map((x,i)=>{
    const state=i===S.step?"active":i<S.step?"past":"";
    const text=i<S.step?'<button type="button" data-step-index="'+i+'" aria-label="'+x+' 단계로 돌아가기"><span>✓</span>'+x+'</button>':'<span>'+(i+1)+'</span>'+x;
    return '<li class="'+state+'" '+(i===S.step?'aria-current="step"':"")+'>'+text+'</li>';
 }).join("")+'</ol>';
 let panel="";
 if(S.step===0)panel=plan(s);
 else if(S.step===1){
  panel='<h2>항차와 객실을 선택하세요</h2><p class="mini">시간·잔여 수량·요금은 체험용 예시입니다.</p>'+sailingSummary(s,chosen())+bookLegs().map(leg=>legPanel(s,leg)).join("")+
    badNotice(S.notice)+'<div class="actions">'+button("여정으로","back")+(s.vehicle!=="none"&&!["cargo","delivery","motor"].includes(s.service)?button("여객만 선택","remove-car"):"")+'</div>';
 }else{
  const selected=chosen(),bill=M.lines(s,selected,S.extra);
  panel='<h2>결제 전 확인</h2>'+checkoutLinks(s)+selected.map(t=>kv(legName(t.leg),describe(t)+" ~ "+t.arrival+"<br>"+t.ship)+(M.heads(s)?kv("객실",M.roomLabel(s,t)):"")+(M.petCount(s,t)?kv("동반 동물",M.petCount(s,t)+"마리"):"")+kv("차량·선적",esc(Vehicles.summary(s,t)||"없음"))).join("")+
   proofGuide(s,selected)+selected.filter(t=>bill.some(x=>x.leg===t.leg&&x.type==="bicycle")).map(t=>preBoarding(t)).join("")+
   '<section class="fold" id="bill"><h3>승객·객실·차량별 금액</h3>'+renderLines(bill)+'</section>'+
   ["여객·객실","차량","자전거·전동킥보드"].map((label,i)=>{
     const lines=bill.filter(x=>(x.type==="car"?1:x.type==="bicycle"?2:0)===i);
     return lines.length?kv(label,won(M.sum(lines))):"";
   }).join("")+total(M.sum(bill))+
   '<p class="mini">예시 운임입니다. 실제 예약과 결제는 이루어지지 않습니다.</p>'+Checkout.render(s)+
   (S.notice?'<div class="notice warn" role="status">'+esc(S.notice)+'</div>':"")+
   (!S.payPending&&Checkout.validate(s)?'<div class="actions">'+payControl()+'</div>':"");
 }
 const trips=chosen();
 const compactTotal=journeyDock(s,trips);
 return '<div class="layout"><div>'+stepBar+'<section class="card">'+panel+'</section></div>'+bookAside()+'</div>'+compactTotal;
}
function startMockCancel(){
 const form={...M.initial(),trip:"round",service:"car",adult:2,child:1,vehicle:"standard"};
 const legs=[M.sailing(form,"O",0),M.sailing(form,"R",1)];
 form.rooms.O=[M.allocate(form,legs[0],"suite",2),M.allocate(form,legs[0],"eco",1)];
 const id="DEMO-"+String(Math.max(2000,...Object.keys(records).map(k=>Number(k.split("-")[1])||0))+1);
 records[id]=M.booking(id,form,legs,0,{practice:true,paid:true,payment:"card"});
 persist();openRecord(id);
}
function remainingTrip(b,t){
 const current=b.lines.filter(x=>x.active&&x.leg===t.leg);
 if(!current.length)return '<strong class="cancelled">구간 취소 완료</strong>';
 if(!b.lines.some(x=>x.leg===t.leg&&!x.active))return (t.cabin?esc(t.cabin):"")+(t.pets?"<br>반려동물 "+Number(t.pets)+"마리":"")+(t.vehicles&&t.vehicles!=="없음"?"<br>"+esc(t.vehicles):"");
 return '유지 중 · '+current.map(x=>esc(x.label)).join(", ");
}
function mockIntro(){
 return '<div class="try-cancel"><div><h3>모의 취소 체험</h3><p class="mini">왕복 3인 · 스위트룸과 일반실 · 차량 1대</p></div>'+button("예시 예약으로 시작","trial","","primary")+'</div>';
}
function lookupForm(){
 const v=S.lookup;
 const list=Object.values(records).slice(0).reverse().map(b=>'<div class="kv"><span>'+esc(b.id)+' · '+statusName(b)+'</span>'+button("열기","open",b.id)+'</div>').join("");
 return mockIntro()+'<section class="card"><h2>예약을 찾으세요</h2><p class="mini">이 브라우저에서 만든 모의 예약번호만 입력하세요. 실제 전화번호와 개인정보는 필요하지 않습니다.</p>'+
 '<div class="fields">'+select("provider","조회 경로",[["auto","모의 예약번호로 자동 찾기"],["ksea","한국해운조합"],["seaferry","씨월드 기존 예약"],["agency","대리점"]],v.provider,true)+(v.provider==="ksea"?select("method","한국해운조합 예약 방식",[["guest","비회원"],["member","회원"]],v.method,true):"")+'</div>'+lookupHelp(v)+
 '<label class="field">예시 예약번호<input data-lookup="code" value="'+esc(v.code)+'" placeholder="예: DEMO-1001" autocomplete="off"></label>'+
 badNotice(S.notice)+(S.notice.startsWith("발권처 또는")?button("이 예시 예약의 조회 조건 적용","correct-lookup"):"")+'<div class="actions">'+button("예시 예약 만들기","case","partial")+button("예약 조회","lookup","","primary")+'</div></section>'+
 '<section class="card"><h2>이 브라우저의 모의 예약</h2>'+(list||'<p class="blank">아직 모의 예약이 없습니다.</p>')+'</section>';
}
function manageAside(b){
 return '<aside class="aside card"><h2>취소 확인 순서</h2>'+
 '<p class="mini">항목을 고른 뒤 유지되는 항목과 예상 환불액을 확인하고 확정합니다.</p>'+
 (b?kv("현재 상태",statusName(b))+kv("유지 운임",won(M.sum(b.lines.filter(x=>x.active)))):"")+
 '<div class="notice">예시 공제는 일반 10%, 임박 20%, 결항 0%입니다. 실제 조건은 발권처와 약관을 확인하세요.</div></aside>';
}
function managePage(){
 const b=activeRecord();
 if(!b)return '<div class="layout"><div>'+lookupForm()+'</div>'+manageAside(null)+'</div>';
 const active=b.lines.filter(x=>x.active);
 let action="";
 if(active.length){
   const forced=b.policy==="operator"||b.paid===false;
   const items=active.map(x=>'<label class="line-select"><input type="checkbox" aria-label="'+legName(x.leg)+' '+x.label+'" data-cancel="'+x.id+'" '+(forced||S.selected.includes(x.id)?"checked":"")+(forced?" disabled":"")+'><strong>'+legName(x.leg)+' · '+x.label+'</strong><span>'+won(x.amount)+'</span></label>').join("");
   const quote=S.preview?M.refund(b,S.selected):null;
   action='<section class="card" id="cancel-form"><h2>모의 취소 항목</h2><p class="mini">항목을 선택한 뒤 환불액을 확인하세요. 실제 예약과 결제 내역에는 영향이 없습니다.</p>'+
     (forced?'<p class="notice">'+(b.paid===false?'미입금 예약 전체를 취소합니다. 결제된 금액이 없어 환불은 없습니다.':'선사 결항 예시입니다. 남은 항목을 수수료 없이 정산합니다.')+'</p>':"")+
     (!forced?'<div class="actions">'+b.selection.filter(t=>active.some(x=>x.leg===t.leg)).map(t=>button(legName(t.leg)+" 전체","select-leg",t.leg,"small")).join("")+button("선택 해제","clear-cancel","","small")+'</div>':"")+items+badNotice(S.notice)+(S.notice&&["issued","agency","no-online-partial"].includes(b.policy)?'<p class="mini"><a target="_blank" rel="noopener" href="https://www.seaferry.co.kr/bbs/content.php?co_id=p902">공식 발권처 안내</a></p>':"")+
     (quote&&!quote.error?'<div class="qs refund-quote" id="cancel-review"><h3>취소 전 확인</h3><p class="mini">취소할 항목과 남는 여정을 비교한 뒤 확정하세요.</p>'+kv("취소할 항목",quote.affected.map(x=>legName(x.leg)+" "+x.label).join(", "))+kv("유지할 항목",quote.retained.map(x=>legName(x.leg)+" "+x.label).join(", ")||"없음")+kv("선택 운임",won(quote.gross))+kv("예시 공제",won(quote.fee))+'<div class="refund-net">'+kv("예상 환불액",won(quote.net))+'</div>'+kv("취소 후 남는 운임",won(M.sum(quote.retained)))+'<p class="notice">체험판에서만 적용됩니다. 실제 취소나 환불 요청은 전송되지 않습니다.</p>'+'<div class="actions">'+button("선택으로","edit-cancel")+button("모의 취소 확정","confirm-cancel","","danger")+'</div></div>':
      '<div class="actions refund-actions">'+(!forced?button("전체 선택","select-all"):"")+'<span class="pick-count" aria-live="polite">'+(forced?active.length:S.selected.length)+'건 선택</span>'+button("환불액 확인","preview-cancel","","primary")+'</div>')+'</section>';
 }
 const receipts=b.receipts.map(r=>'<section class="card cancel-receipt"><span class="chip">모의 취소</span><h2>취소 내역</h2>'+kv("접수번호",esc(r.id))+kv("취소 대상",r.affected.map(x=>legName(x.leg)+" "+x.label).join(", "))+kv("공제금",won(r.fee))+kv("환불액",won(r.net))+kv("환불 상태",esc(r.status))+'<div class="actions">'+(r.status==="환불 처리 중"?button("테스트 환불 상태 갱신","refund-status",r.id):"")+'</div></section>').join("");
 return '<div class="layout"><div><section class="card"><span class="chip">'+statusName(b)+'</span><h2>'+ticketTitle(b)+'</h2>'+b.selection.map(t=>kv(legName(t.leg),describe(t)+"<br>"+esc(t.ship)+"<br>"+remainingTrip(b,t))).join("")+paymentInfo(b)+b.selection.filter(t=>active.some(x=>x.leg===t.leg&&x.type==="bicycle")).map(t=>preBoarding(t,b.paid!==false)).join("")+'<div class="actions">'+button("예약 목록","hide")+(active.length?button("모의 취소하기","to-cancel","","primary"):button("취소 다시 체험","trial","","primary"))+'</div></section>'+action+receipts+(b.paid===false?"":AfterBooking.render(b))+'</div>'+manageAside(b)+'</div>';
}
function casesPage(){
 const featured=["five","pet-round","sm-cargo"];
 const ordered=[...featured.map(id=>M.presets.find(x=>x[0]===id)),...M.presets.filter(x=>!featured.includes(x[0]))];
 return '<div class="layout"><div><section class="card"><h2>재현 시나리오</h2><div class="cases">'+ordered.map(([id,name,description])=>'<button type="button" data-act="case" data-value="'+id+'" class="case"><strong>'+esc(name)+'</strong><span>'+esc(description)+'</span></button>').join("")+'</div></section></div>'+
 '<aside class="card info"><h2>관찰과 개선</h2>'+demoResources()+'<ul><li>편도·왕복을 고르고 출발지와 날짜를 입력합니다. 반복 이동을 줄이도록 여정, 차량, 인원을 한 화면에 모았습니다. 객실과 편의시설은 선박별 3D 모형으로 비교합니다.</li><li>모의 예약번호로 바로 조회할 수 있습니다. 발권처가 다른 예시에서는 조회 조건을 맞추는 방법도 확인할 수 있습니다.</li><li>결제 지연과 취소 후 환불 진행을 각각 구분해 재요청 여부를 판단하도록 했습니다.</li></ul>'+
 '<details open><summary>확인한 공개 자료</summary><p><a target="_blank" rel="noopener" href="https://www.seaferry.co.kr/bbs/content.php?co_id=p201">공식 예약하기</a></p><p>'+official('p101','선박별 운임표')+' · '+official('p301','퀸제누비아')+' · '+official('p302','퀸제누비아Ⅱ')+' · '+official('p304','퀸메리')+' · '+official('p303','산타모니카')+'</p><p>'+external(DeckQ1.url,'퀸제누비아 층별 안내도')+' · '+external('https://seaferry.co.kr/vr/vr1/index.html','퀸제누비아Ⅱ VR')+' · '+external('https://seaferry.co.kr/vr3/vr1/index.html','산타모니카 VR')+'</p><p>외관 사진 참고 '+external('https://www.donga.com/news/Society/article/all/20250419/131446725/2','퀸제누비아')+' · '+external('https://www.donga.com/news/Society/article/all/20240227/123726077/1','퀸제누비아Ⅱ')+' · '+external('https://v.daum.net/v/20260427170002030','퀸메리')+' · '+external('https://www.chosun.com/special/special_section/2022/03/31/M7C457IQNNHPNE3OKVYJNO7BKY/','산타모니카')+'</p><p><a target="_blank" rel="noopener" href="https://www.seaferry.co.kr/bbs/content.php?co_id=p902">공식 예약확인·취소</a></p><p><a target="_blank" rel="noopener" href="https://www.seaferry.co.kr/noticepage.php?noticegubn=1">여객운송약관</a></p></details></aside></div>';
}

function lookupHelp(v){
 const tip=v.provider==="agency"?"대리점 발권 건은 구매한 곳에서 확인하세요.":v.provider==="ksea"?"한국해운조합 회원 여부는 선사 홈페이지 회원 여부와 다릅니다.":v.provider==="seaferry"?"선사 기존 예약은 예약번호와 연락처로 조회하는 경로입니다.":"실제 조회 방법은 선박과 출항일, 발권처에 따라 달라집니다.";
 return '<div class="notice">'+tip+' '+official("p902","공식 조회 경로 확인")+'</div>';
}
function paymentInfo(b){
 if(b.paid===false&&b.status!=="cancelled")return '<div class="notice">가상계좌 체험 · 실제 입금할 수 없는 모의 계좌입니다. '+(Date.now()>b.due?"입금 기한이 지났습니다. 예약을 취소한 뒤 다시 예약하세요.":'입금 기한 '+new Date(b.due).toLocaleString('ko-KR')+button("모의 입금 확인","deposit",b.id,"primary"))+'</div>';
 return b.payment?kv("결제수단",b.payment==="bank"?"모의 가상계좌":"모의 카드"):"";
}
function focusSection(node,block="start"){
 if(!node)return;
 if(!node.matches("button,input,select,a"))node.tabIndex=-1;
 node.focus({preventScroll:true});node.scrollIntoView({block});
}
function render(){
 const t=chosen()[0];
 const hero=document.querySelector(".tour-hero");
 const v=t?.vessel||M.schedule[S.form.route][0][0];
 hero.dataset.tour=v;
 hero.dataset.room=t?M.rooms(S.form,t)[0]?.id||"eco":v==="sm"?"eco":"suite";
 const open=[...root.querySelectorAll("details[open][id]")].map(x=>x.id);
 document.body.classList.toggle("in-booking",S.tab==="book"&&S.step>0);
 renderHeader();
 root.innerHTML=S.tab==="book"?bookPage():S.tab==="manage"?managePage():casesPage();
 if(S.tab==="book")positionFormError();
 for(const id of open)if(document.getElementById(id))document.getElementById(id).open=true;
 root.querySelectorAll('[data-act="room"],[data-act="sailing"],[data-act="add-unit"]').forEach(b=>{
   const label=b.closest(".room,.sailing").querySelector("h3").textContent;
   b.setAttribute("aria-label",legName(b.dataset.value.split(":")[0])+" "+label+" "+b.textContent);
 });
 document.querySelector("#announce").textContent=S.notice||"";
}
// Only the current step goes into history. Form, passengers and allocations
// stay in the same draft, so going Back never restores outdated values.
let flowId=Date.now();
let stepPending=false;
function recordStep(step,push=false){
 const state={ferryStep:{flowId,step}};
 history[push?"pushState":"replaceState"](state,"");
}
function enterSteps(from,to){
 recordStep(from);
 for(let step=from+1;step<=to;step++)recordStep(step,true);
}
function hasStep(){
 const entry=history.state?.ferryStep;
 return entry?.flowId===flowId&&entry.step===S.step&&S.step>0&&!history.state?.ferryTour;
}
function goToPreviousStep(){
 if(stepPending)return;
 stepPending=true;
 history.back();
}
window.addEventListener("popstate",e=>{
 stepPending=false;
 if(e.state?.ferryTour)return;
 if(restoreManage(e.state?.ferryManage))return;
 const entry=e.state?.ferryStep;
 if(e.state?.ferryTour||!entry||entry.flowId!==flowId)return;
 if(S.tab==="book"&&S.step===entry.step)return;
 S.tab="book";
 S.notice="";
 if(entry.step<=S.step)S.step=entry.step;
 else{
   // A Forward gesture must go through the same checks as the on-screen buttons.
   if(S.step===0&&entry.step>0)actions.search();
   if(S.step===1&&entry.step===2&&!S.notice)actions.review();
   if(S.step!==entry.step)goToPreviousStep();
 }
 render();
 const heading=root.querySelector("h2");
 if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
});
// History holds selection IDs only. Always read the current booking and refund state.
function manageState(push=false){
 const data={id:S.id,selected:S.selected.slice(),preview:S.preview,count:activeRecord()?.receipts.length||0};
 history[push?"pushState":"replaceState"]({ferryManage:data},"");
}
let resumeCancel="";
function restoreManage(entry){
 if(!entry||location.hash!=="#manage")return false;
 const b=records[entry.id];
 if(S.tab==="manage"&&S.id===entry.id&&S.preview===entry.preview&&!resumeCancel&&document.querySelector("#voyage[open]"))return true;
 S.tab="manage";S.id=b?.id||null;S.notice="";
 const fresh=b&&entry.count===b.receipts.length;
 S.selected=fresh?entry.selected.filter(id=>b.lines.some(row=>row.id===id&&row.active)):[];
 S.preview=!!(fresh&&entry.preview&&!M.refund(b,S.selected).error);
 if((!S.preview&&entry.preview)||!fresh&&entry.id)manageState();
 render();
 const section=resumeCancel==="receipt"?root.querySelector(".cancel-receipt"):document.getElementById(S.preview?"cancel-review":"cancel-form");
 resumeCancel="";
 requestAnimationFrame(()=>{
  if(section?.isConnected)focusSection(section,S.preview?"center":"start");
  else if(S.tab==="manage"&&!S.id)window.scrollTo(0,0);
 });
 return true;
}
function switchTab(tab){
 if(S.tab===tab&&location.hash==="#"+tab){window.scrollTo(0,0);return;}
 S.tab=tab;S.notice="";
 if(location.hash.slice(1)!==tab)history.replaceState(tab==="book"?{ferryStep:{flowId,step:S.step}}:null,"","#"+tab);
 if(tab==="manage"){S.id=null;S.selected=[];S.preview=false;manageState();}
 window.scrollTo(0,0);
}
function openRecord(id){
 if(!records[id])return;
 switchTab("manage");
 if(!S.id)manageState();
 const first=!S.id;
 S.id=id;S.selected=[];S.preview=false;
 manageState(first);window.scrollTo(0,0);
}
function selectLeg(leg,i){
 const sailing=M.sailing(S.form,leg,i,S.preset);
 if(nextSailingIssue(S.form,sailing)||S.chosen[leg]===i)return;
 if(leg==="O"&&S.form.trip==="round"&&Number.isInteger(S.chosen.R)&&!M.tripOrder([sailing,M.sailing(S.form,"R",S.chosen.R)])){
   delete S.chosen.R;
   delete S.form.rooms.R;
 }
 S.chosen[leg]=i;
 delete S.filters["price"+leg];delete S.filters["available"+leg];
 S.filters[leg]=M.petCount(S.form,leg)?"pet":"all";
 M.initLeg(S.form,M.sailing(S.form,leg,i,S.preset));
}
function reset(){flowId++;S.dateHint="";S.form=M.initial();S.chosen={};S.filters={};S.preset="";S.step=0;S.extra=0;S.resolved=false;S.payPending=false;S.notice="";}
function preload(id){
 const cancelCases=["lookup","full","partial","driver","issued","no-online-partial","agency","operator","near","done"];
 if(cancelCases.includes(id)){
   const form={...M.initial(),trip:"round",adult:id==="driver"?1:2,child:id==="driver"?0:1,vehicle:"standard"};
   const b=M.booking("DEMO-"+(1100+M.presets.findIndex(x=>x[0]===id)),form,[M.sailing(form,"O",0),M.sailing(form,"R",0)],0,{policy:["issued","no-online-partial","agency","operator","near"].includes(id)?id:"standard"});
   if(id==="agency")b.provider="agency";
   if(id==="done")records[b.id]=M.cancel(b,b.lines.map(x=>x.id)).booking;else records[b.id]=b;
   persist();
   if(id==="lookup"){switchTab("manage");S.id=null;S.lookup={provider:"ksea",method:"member",code:b.id};}
   else openRecord(b.id);
   return;
 }
 switchTab("book");
 reset();S.preset=id;
 if(id==="round"){Object.assign(S.form,{service:"car",trip:"round",adult:2,child:1,vehicle:"standard"});}
 if(id==="car-full"){newService(S.form,"car");S.step=1;}
 if(id==="sold"){S.step=1;}
 if(id==="invalid"){S.form.adult=0;}
 if(id==="special"){S.form.purpose="pet";newService(S.form,"pet");}
 if(id==="five"){
   S.form.adult=5;S.step=1;selectLeg("O",0);
   S.form.rooms.O=RoomPicker.suggestions(S.form,chosen()[0]).find(c=>c.key==="suite:bed").rows;
 }
 if(id==="pet-round"){
   S.form.purpose="pet";newService(S.form,"pet");Object.assign(S.form,{trip:"round",adult:2,returnPets:"0"});
   S.step=1;selectLeg("O",1);selectLeg("R",2);
 }
 if(id==="sm-cargo"){
   S.form.purpose="cargo";newService(S.form,"cargo");Object.assign(S.form,{route:"jindo",vehicleModel:3,vehicleLoad:"loaded"});S.step=1;
 }
 if(id==="suite"){S.form.adult=3;S.step=1;selectLeg("O",0);S.form.rooms.O=[M.allocate(S.form,chosen()[0],"suite",2),M.allocate(S.form,chosen()[0],"eco",1)];}
 if(id==="freight"||id==="bicycle"){S.form.purpose="cargo";newService(S.form,id==="freight"?"cargo":"bicycle");}
 if(id==="bank"){S.form.checkout={payment:"bank"};S.step=2;selectLeg("O",0);}
 if(["stock","fare","fail","pending"].includes(id)){S.step=2;selectLeg("O",0);}
}
function finishPayment(){
 const id="DEMO-"+String(Math.max(2000,...Object.keys(records).map(x=>Number(x.split("-")[1])||0))+1);
 const data=Checkout.data(S.form);
 records[id]=M.booking(id,S.form,chosen(),S.extra,{...data,paid:data.payment!=="bank",due:Date.now()+3600000,method:"guest"});
 persist();
 reset();
 openRecord(id);
}
function updateForm(el){
 const s=S.form,[form,leg,id]=el.dataset.form.split(":");
 const v=el.value;
 if(form==="assign"||form==="qty"){
   RoomPicker.adjust(s,chosen().find(x=>x.leg===leg),id,form,Number(v));
 }else{
   if(form==="fare")s.fare[leg]=v;
   else s[form]=el.type==="checkbox"?el.checked:["adult","child","infant","pets","kg","bikes","racks","scooter","eBikes","trailers","vehicleModel","vehicleCount"].includes(form)?Number(v):v;
   if(["bikes","eBikes"].includes(form))s.racks=Math.min(s.racks,s.bikes+s.eBikes);
   if(["pets","kg","petType","returnPets"].includes(form)){
     if(s.checkout)s.checkout.agreePet=false;
     for(const leg of ["O","R"])S.filters[leg]=M.petCount(s,leg)?"pet":"all";
   }
   if(form==="partner")s.proof=false;
   if(form==="vehicle"){
     s.vehicleModel=0;
     if(s.vehicle==="none")s.vehicleCount=1;
     if(s.purpose==="normal")s.service=s.vehicle==="none"?"normal":"car";
   }
   if(form==="route"||form==="reverse"){S.chosen={};s.rooms={};S.filters={};}
   if(form==="out"||form==="back"){
     S.dateHint="";delete S.chosen[form==="out"?"O":"R"];
     if(form==="out")returnDate(s);
   }
 }
 S.notice="";render();
 root.querySelector('[data-form="'+el.dataset.form+'"]')?.focus({preventScroll:true});
 if(form==="pets"||form==="returnPets")ensureNextVisible(root.querySelector(".pet-entry"));
 if(form==="vehicle")ensureNextVisible(root.querySelector("[data-form=vehicleCount]"));
 if(form==="vehicleModel")ensureNextVisible(root.querySelector("[data-form=vehicleLoad]"));
}
function moduleAction(el){
 const open=[...root.querySelectorAll("details")].map(x=>x.open);
 const scope=el.dataset.check!==undefined?Checkout:Vehicles;
 if(!S.payPending)scope.handle(S.form,el);
 S.notice="";render();
 root.querySelectorAll("details").forEach((x,i)=>{if(open[i])x.open=true;});
 if(el.dataset.vehicleAct==="search")root.querySelector("[data-car-search]")?.focus();
 if(el.dataset.vehicleAct==="add")ensureNextVisible(Array.from(root.querySelectorAll("#vehicle-"+el.dataset.leg+" .vh-car")).at(-1)?.querySelector(".vh-grid"));
 if(el.dataset.vehicleAct==="pick")ensureNextVisible(root.querySelector('#vehicle-'+el.dataset.leg+' [data-vehicle-act="model"][data-index="'+el.dataset.index+'"]'));
 if(el.dataset.check==="payment")ensureNextVisible(root.querySelector("#consent"));
}
document.addEventListener("change",e=>{
 if(e.target.matches('select[data-vehicle-act],select[data-check],input[data-check]'))return moduleAction(e.target);
 const form=e.target.dataset.form,lookup=e.target.dataset.lookup,id=e.target.dataset.cancel;
 if(form)return updateForm(e.target);
 if(lookup){S.lookup[lookup]=e.target.value;if(lookup!=="code"){S.notice="";render();}}
 if(id){const hadMessage=S.preview||S.notice;S.selected=e.target.checked?[...new Set([...S.selected,id])]:S.selected.filter(x=>x!==id);S.preview=false;S.notice="";manageState();const count=root.querySelector(".pick-count");if(count)count.textContent=S.selected.length+"건 선택";if(hadMessage){render();root.querySelector('[data-cancel="'+id+'"]')?.focus();}}
});
document.addEventListener("keydown",e=>{
 if(e.key!=="Enter"||e.isComposing)return;
 if(e.target.matches("[data-lookup=code]")){e.preventDefault();root.querySelector('[data-act=lookup]')?.click();}
 if(e.target.matches("[data-car-search]")){
   const picks=e.target.closest(".vh-search").querySelectorAll("[data-vehicle-act=pick]");
   if(picks.length===1){e.preventDefault();picks[0].click();}
 }
});
document.addEventListener("input",e=>{if(e.target.dataset.lookup==="code")S.lookup.code=e.target.value;});
function addCabin(value,single){
 const [leg,id]=value.split(":");
 RoomPicker.add(S.form,chosen().find(x=>x.leg===leg),id,single);
 S.notice="";
}
const actions={
 tab:v=>switchTab(v),case:preload,trial:startMockCancel,
 "clear-cancel":()=>{S.selected=[];S.preview=false;S.notice="";},
 swap:()=>{S.form.reverse=S.form.reverse==="in"?"out":"in";S.chosen={};S.notice="";},
 trip:v=>{S.form.trip=v;S.form.proof=false;S.dateHint="";returnDate(S.form);S.notice="";},
 "next-day":changeDay,
 stay:v=>{const s=S.form;if(s.trip==="round"&&s.out){s.back=M.shiftDate(s.out,Number(v));delete S.chosen.R;S.dateHint="";S.notice="";}},
 "quick-room":v=>{const [leg,id]=v.split(":"),t=chosen().find(x=>x.leg===leg);if(t&&!M.restriction(S.form,t,M.room(t,id))){S.form.rooms[leg]=[M.allocate(S.form,t,id)];S.notice="";}},
 purpose:v=>{if(v!==S.form.purpose)chooseMode(S.form,v);},
 service:v=>{if(v!==S.form.service)chooseMode(S.form,S.form.purpose,v);},
 search:()=>{
  S.notice=M.validate(S.form);if(S.notice)return;
  for(const t of chosen()){
    if(!M.petCount(S.form,t)&&S.filters[t.leg]==="pet")S.filters[t.leg]="all";
    if(nextSailingIssue(S.form,t))delete S.chosen[t.leg];
    else RoomPicker.reconcile(S.form,t);
  }
  S.step=1;
 },
 sailing:v=>{const [leg,index]=v.split(":");selectLeg(leg,Number(index));S.notice="";},
 available:leg=>{S.filters["available"+leg]=!S.filters["available"+leg];},
 price:leg=>{S.filters["price"+leg]=!S.filters["price"+leg];},
 "filter-O":v=>S.filters.O=v,"filter-R":v=>S.filters.R=v,
 room:v=>addCabin(v,false),
 "add-unit":v=>addCabin(v,true),
 "empty-rooms":leg=>{S.form.rooms[leg]=[];S.notice="";},
 combo:v=>{
   const [leg,first,last]=v.split(":"),t=chosen().find(x=>x.leg===leg);
   const plan=RoomPicker.suggestions(S.form,t).find(p=>p.key===first+":"+last);
   if(plan){S.form.rooms[leg]=plan.rows;S.notice="";}
 },
 "drop-room":v=>{const [leg,id]=v.split(":");S.form.rooms[leg]=S.form.rooms[leg].filter(x=>x.id!==id);S.notice="";},
 review:()=>{
  S.notice="";
  const incomplete=chosen().find(t=>M.checkLeg(S.form,t));
  if(incomplete){
    const message=M.checkLeg(S.form,incomplete),leg=legName(incomplete.leg);
    S.notice=message.startsWith(leg)?message:leg+" · "+message;
  }
  else if(chosen().length!==bookLegs().length)S.notice="가는 편과 오는 편 중 필요한 항차를 선택해 주세요.";
  else if(!M.tripOrder(chosen()))S.notice="오는 편은 가는 편 도착보다 나중에 출항해야 합니다. 날짜나 항차를 바꿔 주세요.";
  else {
   S.step=2;

  }
 },
 "select-leg":leg=>{S.selected=activeRecord().lines.filter(x=>x.active&&x.leg===leg).map(x=>x.id);S.notice="";S.preview=false;},
 deposit:id=>{const b=records[id];if(b&&b.paid===false&&b.status==="active"&&Date.now()<=b.due){b.paid=true;S.preview=false;S.selected=[];S.notice="";persist();}},
 back:()=>{if(!S.payPending){S.step=Math.max(0,S.step-1);S.notice="";}},
 "remove-car":()=>{S.form.vehicle="none";if(S.form.service==="car")S.form.service="normal";S.notice="차량을 제외한 잔여석과 요금을 표시했습니다.";},
 pay:()=>{
  if(S.step!==2||S.payPending)return;
  const journeys=chosen();
  if(journeys.length!==bookLegs().length||!M.tripOrder(journeys)){S.notice="항차를 다시 확인해 주세요.";return;}
  S.notice=M.validate(S.form)||journeys.map(t=>M.checkLeg(S.form,t)).find(Boolean)||"";
  if(S.notice)return;
  S.notice=Checkout.validate(S.form);if(S.notice)return;
  if(S.preset==="stock"&&!S.resolved){S.resolved=true;delete S.chosen.O;S.step=1;S.notice="선택하신 가는 편의 잔여석이 바뀌었습니다. 다른 항차를 선택해 주세요.";return;}
  if(S.preset==="fare"&&!S.resolved){S.resolved=true;S.extra=3000;S.notice="성인 운임이 구간당 3,000원 올랐습니다. 변경된 합계를 확인해 주세요.";return;}
  if(S.preset==="fail"&&!S.resolved){S.resolved=true;S.notice="테스트 결제가 거절됐습니다. 예약은 확정되기 전 상태이며 여정은 유지됩니다.";return;}
  if(S.preset==="pending"&&!S.resolved){S.payPending=true;S.notice="응답이 늦어지고 있습니다. 중복 결제를 막기 위해 결과부터 확인해 주세요.";return;}
  finishPayment();
 },
 "pay-status":()=>{S.resolved=true;S.payPending=false;S.notice="결제된 내역이 없습니다. 입력한 여정으로 다시 시도할 수 있습니다.";},
 lookup:()=>{const b=records[S.lookup.code.trim().toUpperCase()];if(!b||!Array.isArray(b.lines))S.notice="예약을 찾지 못했습니다. 예시 예약번호를 확인해 주세요.";else if(S.lookup.provider!=="auto"&&(b.provider!==S.lookup.provider||(b.provider==="ksea"&&b.method!==S.lookup.method)))S.notice="발권처 또는 회원 유형이 예약과 다릅니다. 예시 예약의 조회 조건을 적용하거나 자동 찾기를 선택해 주세요.";else openRecord(b.id);},
 "correct-lookup":()=>{const b=records[S.lookup.code.trim().toUpperCase()];if(b){S.lookup.provider=b.provider;S.lookup.method=b.method;S.notice="";}},
 open:openRecord,hide:()=>{S.id=null;S.lookup={provider:"auto",method:"guest",code:""};S.notice="";},
 "select-all":()=>{S.selected=activeRecord().lines.filter(x=>x.active).map(x=>x.id);S.notice="";S.preview=false;},
 "edit-cancel":()=>{S.preview=false;S.notice="";},
 "preview-cancel":()=>{const result=M.refund(activeRecord(),S.selected);S.notice=result.error||"";S.preview=!result.error;},
 "confirm-cancel":()=>{if(!S.preview)return;const b=activeRecord(),result=M.cancel(b,S.selected);if(result.error)S.notice=result.error;else{records[b.id]=result.booking;persist();S.selected=[];S.notice="";}S.preview=false;},
 "refund-status":id=>{const b=activeRecord(),r=b.receipts.find(x=>x.id===id);if(r){r.status="환불 완료";persist();}}
};
document.addEventListener("click",event=>{
 const pastStep=event.target.closest("button[data-step-index]");
 if(pastStep&&!stepPending&&hasStep()){
   const diff=Number(pastStep.dataset.stepIndex)-S.step;
   if(diff<0&&history.length>-diff){stepPending=true;history.go(diff);}
   return;
 }
 const counter=event.target.closest("button[data-adjust]");
 if(counter){
   const key=counter.dataset.adjust,delta=Number(counter.dataset.delta);
   const select=counter.parentElement.querySelector("select");
   select.value=String(Number(select.value)+delta);
   updateForm(select);
   const next=root.querySelector('[data-adjust="'+key+'"][data-delta="'+delta+'"]');
   if(next&&!next.disabled)next.focus({preventScroll:true});
   else root.querySelector('[data-form="'+key+'"]')?.focus({preventScroll:true});
   return;
 }
 const custom=event.target.closest('button[data-vehicle-act],button[data-check]');
 if(custom)return moduleAction(custom);
 const hit=event.target.closest("[data-act]");
 const go=event.target.closest("[data-go]")?.dataset.go;
 if(go==="condition"){root.querySelector('[data-act="back"]')?.click();return;}
 if(go){goToBlock(go);return;}
 if(hit?.dataset.act==="to-cancel"){focusSection(document.getElementById("cancel-form"));return;}
 if(!hit||!actions[hit.dataset.act])return;
 event.preventDefault();
 if(hit.dataset.act==="edit-cancel"&&history.state?.ferryManage?.preview){goToPreviousStep();return;}
 if(hit.dataset.act==="hide"&&history.state?.ferryManage?.id&&history.length>1){
   const depth=history.state.ferryManage.preview?2:1;
   if(history.length>depth){history.go(-depth);return;}
 }
 if(hit.dataset.act==="back"&&hasStep()){goToPreviousStep();return;}
 const previousStep=S.step;
 const canPop=hasStep();
 const intent=hit.dataset.act;
 if(intent==="preview-cancel")manageState();
 actions[intent](hit.dataset.value||"");
 if(S.tab==="manage"){
   if(intent==="preview-cancel"&&S.preview)manageState(true);
   else if(intent==="confirm-cancel"&&!S.notice&&history.state?.ferryManage?.preview){
     resumeCancel="receipt";goToPreviousStep();return;
   }else if(["select-all","clear-cancel","select-leg","deposit","hide","edit-cancel"].includes(intent))manageState();
 }
 if(S.tab==="book"){
   if(hit.dataset.act==="case"&&S.step>0)enterSteps(0,S.step);
   else if(["search","review"].includes(hit.dataset.act)&&S.step>previousStep)enterSteps(previousStep,S.step);
   else if((intent==="pay"||intent==="next-day")&&S.step<previousStep&&canPop)goToPreviousStep();
 }
 render();
 if(hit.dataset.act==="preview-cancel"&&S.preview)focusSection(document.getElementById("cancel-review"),"center");
 else if(hit.dataset.act==="confirm-cancel")focusSection(root.querySelector(".cancel-receipt"),"center");
 else if(hit.dataset.act==="trial"||hit.dataset.act==="edit-cancel")focusSection(document.getElementById("cancel-form"));
 else if(S.notice&&root.querySelector(".notice.error,[role=status]"))focusSection(root.querySelector(".notice.error")||root.querySelector("[role=status]"),"center");
 else if(S.step!==previousStep){
    window.scrollTo(0,0);
    const h=root.querySelector("h2");if(h){h.tabIndex=-1;h.focus({preventScroll:true});}
 }
 else if(["swap","trip","service","filter-O","filter-R","price","available"].includes(hit.dataset.act))root.querySelector('[data-act="'+hit.dataset.act+'"]'+(hit.dataset.value?'[data-value="'+hit.dataset.value+'"]':''))?.focus({preventScroll:true});
 else if(hit.dataset.act==="purpose")root.querySelector('[data-act="purpose"][aria-pressed="true"]')?.focus({preventScroll:true});
 else if(["sailing","room","combo","add-unit","empty-rooms","drop-room"].includes(hit.dataset.act)){
   const leg=hit.dataset.value.split(":")[0];
   focusSection(document.getElementById("cabins-"+leg)||document.getElementById("leg-"+leg));
 }else if(S.notice)root.querySelector(".notice.error,.notice.warn,[role=status]")?.scrollIntoView({block:"center"});
 followSelection(hit.dataset.act,hit.dataset.value||"");
});
window.addEventListener("hashchange",()=>{
 const tab=location.hash.slice(1);
 if(["book","manage","cases","cancel",""].includes(tab))document.querySelector("#voyage[open]")?.close();
 if(tab==="manage"&&history.state?.ferryManage)return;
 if(tab==="cancel"){startMockCancel();render();focusSection(document.getElementById("cancel-form"));return;}
 if(["book","manage","cases",""].includes(tab)){S.tab=tab||"book";render();window.scrollTo(0,0);}
});
if(["book","manage","cases"].includes(location.hash.slice(1)))S.tab=location.hash.slice(1);
const directCancel=location.hash==="#cancel";
if(directCancel)startMockCancel();
if(!directCancel&&S.tab==="manage"&&!history.state?.ferryTour)manageState();
render();
if(directCancel)focusSection(document.getElementById("cancel-form"));
