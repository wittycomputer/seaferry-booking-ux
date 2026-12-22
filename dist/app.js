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
const S={filters:{},tab:"book",step:0,form:M.initial(),chosen:{},preset:"",notice:"",extra:0,resolved:false,payPending:false,id:null,lookup:{provider:"ksea",method:"guest",code:""},selected:[],preview:false};
const goodNotice=s=>s?'<div class="notice" role="status">'+esc(s)+'</div>':"";
const badNotice=s=>s?'<div class="notice error" role="alert">'+esc(s)+'</div>':"";
const button=(label, action, value="",variant="")=>'<button type="button" class="btn '+variant+'" data-act="'+action+'" data-value="'+esc(value)+'">'+esc(label)+'</button>';
const option=(id,label,selected)=>'<option value="'+esc(id)+'" '+(String(id)===String(selected)?"selected":"")+'>'+esc(label)+'</option>';
const select=(key,label,items,value,lookup=false)=>'<label class="field">'+label+'<select data-'+(lookup?"lookup":"form")+'="'+key+'">'+items.map(([id,text])=>option(id,text,value)).join("")+'</select></label>';
const field=(key,label,type,value)=>'<label class="field">'+label+'<input type="'+type+'" data-form="'+key+'" value="'+esc(value)+'" '+(type==="date"?'min="'+M.dateOffset(0)+'"':"")+'></label>';
const num=(key,label)=>select(key,label,Array.from({length:51},(_,i)=>[i,String(i)+"명"]),S.form[key]);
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
 const modes=[["book","예약"],["manage","조회·취소"],["cases","시나리오"]];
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
const vehicles={none:"없음",compact:"경차",standard:"승용차",suv:"SUV · 승합",ev:"전기차",truck:"1톤 화물차",bike:"바이크",freight:"화물차"};
const newService=(s,v)=>{
 s.service=v;s.proof=false;
 s.vehicle=({car:"standard",motor:"bike",cargo:"freight",delivery:"standard"})[v]||"none";
 Object.assign(s,{vehicleCount:1,vehicleModel:0,vehicleLoad:"empty",handoff:"terminal",carsByLeg:{}});
 s.pets=Number(v==="pet");s.bikes=Number(v==="bicycle");s.fare={};
};
function transportFields(s,optional=false){
 const kind=s.service;
 const fields=body=>'<div class="fields transport-fields">'+body+'</div>';
 if(!optional&&kind==="bicycle")return fields(select("bikes","자전거 대수",counts(10,"대",1),s.bikes));
 if(!optional&&!["car","cargo","motor","delivery"].includes(kind))return "";
 const quantity=label=>select("vehicleCount",label,counts(50,"대",1),s.vehicleCount);
 const models=label=>select("vehicleModel",label,Vehicles.modelsFor(s.vehicle).map(([id,name])=>[id,name.replace(/^바이크 /,"")]),s.vehicleModel);
 if(kind==="motor")return fields(models("바이크 배기량")+quantity("바이크 대수"));
 if(kind==="cargo")return fields(
   select("vehicle","화물차 구분",[["truck","1톤"],["freight","2.5톤 이상·특장"]],s.vehicle)+quantity("화물차 대수")+
   models("톤수·차량명")+select("vehicleLoad","적재 상태",Vehicles.loads,s.vehicleLoad));
 const delivery=kind==="delivery";
 const options=Object.entries(vehicles).filter(([key])=>!delivery||!["none","truck","freight"].includes(key));
 return fields(select("vehicle",delivery?"탁송 차종":optional?"동반 차량":"차량 종류",options,s.vehicle)+
   (s.vehicle!=="none"?quantity(delivery?"탁송 대수":"차량 대수"):"")+
   (delivery?select("handoff","탁송 방법",Vehicles.handoffs,s.handoff):""));
}
function servicePanel(s){
 let html=s.purpose==="pet"?"":choices("service","세부 유형",services[s.purpose],s.service);
 html+=transportFields(s);
 const info={
  blood:"승선일 기준 최근 3개월 내 헌혈 증빙이 필요합니다. 이코노미·다인침대 최대 4인, 평일 30%·주말 20% 예시입니다. 연휴·특송 기간 등은 공식 제외일을 확인하세요.",
  student:"2026.11.20~12.31 목포 ↔ 제주 이코노미에 한해 수험생과 동반 1인까지 50%를 적용합니다. 수험표가 필요합니다.",
  partner:"제휴 기관과 행사 운영 여부를 공식 안내에서 확인하세요. 예시에서는 할인 전 운임을 표시합니다.",
  cargo:"항차를 고른 뒤 차량별로 톤수와 적재 상태를 변경할 수 있습니다.",
  delivery:"승객 없이 차만 보내는 탁송 견적 예시입니다. 실제 인수·인계는 탁송업체와 진행합니다.",
  motor:"항차별로 바이크 선적 공간을 확인합니다. 일반 승용차와 요금이 다릅니다.",
  bicycle:"캐리어와 전동킥보드는 항차를 고른 뒤 추가할 수 있습니다."
 };
 if(info[s.service])html+='<div class="notice">'+info[s.service]+' '+(s.service==="delivery"?external("https://www.seaferry.co.kr/counter.php","탁송 접수처"):official("p201","공식 예약 안내"))+'</div>';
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
 const petFields='<div class="fields">'+select("pets","반려동물",counts(6,"마리",s.purpose==="pet"?1:0),s.pets)+
  (s.pets?select("petType","동반 동물",[["dog","반려견"],["cat","반려묘"],["other","기타 · 선사 문의"]],s.petType)+select("kg","가장 무거운 동물",counts(60,"kg",1),s.kg):"")+'</div>'+
  (s.pets?'<div class="notice">케이지를 준비하고 펫 전용 객실을 선택해 주세요. '+official("p201&tab=pet","펫 여권·전용 케이지 안내")+'</div>':"");
 const hasExtra=(extraCar&&s.vehicle!=="none")||(extraBikes&&s.bikes)||(s.purpose!=="pet"&&s.pets);
 const extrasTitle=s.purpose==="pet"?"동반 차량 · 추가 선적":extraCar?"반려동물 · 동반 차량 · 추가 선적":"반려동물 · 추가 선적";
 return '<div class="fields three">'+num("adult","성인")+num("child","소아")+num("infant","유아")+'</div>'+
 '<details class="fold" id="fare-options"><summary>승객별 표종·할인'+(custom?" · "+custom+"명 적용":"")+'</summary><p class="mini">유아는 12개월 미만입니다. 소아무임은 소아에서 고르세요. 할인율은 체험용이며 이코노미 기준으로 계산합니다. 객실 단위 요금에 개인 할인은 적용되지 않습니다.</p><div class="fields">'+fares.map(p=>select("fare:"+p.key,p.label,Object.entries(M.tickets).filter(([id])=>id!=="infant"&&(["child","twelve","free"].includes(id)===(p.type==="child"))).map(([id,[name]])=>[id,name]),p.fare)).join("")+'</div></details>'+
 (s.purpose==="pet"?petFields:"")+
 '<details class="fold" id="extras-'+s.service+'"'+(hasExtra?' open':'')+'><summary>'+extrasTitle+(hasExtra?" · 선택됨":"")+'</summary>'+
 (s.purpose==="pet"?"":petFields)+(extraCar?transportFields(s,true):"")+
 (extraBikes?select("bikes","추가 자전거 대수",counts(10,"대"),s.bikes):"")+'</details>';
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
 '<div class="fields date-row">'+field("out","가는 날","date",s.out)+(s.trip==="round"?field("back","오는 날","date",s.back):"")+'</div><div class="fields category-row">'+
 '<div class="field purpose" role="group" aria-labelledby="purpose-label"><span id="purpose-label">예약 유형</span><div class="purpose-options">'+
 Object.entries(PURPOSES).map(([key,label])=>'<button type="button" class="choice" data-act="purpose" data-value="'+key+'" aria-pressed="'+(s.purpose===key)+'">'+label+'</button>').join("")+'</div></div></div>'+
 servicePanel(s)+

 extras(s)+
 '<section class="preview-list"><div class="row"><h3>객실·편의시설 둘러보기</h3><span class="chip">3D</span></div><p class="mini">배를 누르면 선박 전체가 열립니다. 객실은 항차를 고른 뒤 선택하세요.</p><div class="vessel-grid">'+shipIds.map(vesselPreview).join("")+'</div></section>'+
 badNotice(S.notice)+'<div class="official-row">'+official("p701","월간 운항표 ↗")+'</div>';
}
function bookAside(){
 const s=S.form,trips=chosen();
 return '<aside class="aside card"><h2>나의 여정</h2>'+kv("항로",direction(s))+kv("가는 날",esc(s.out))+(s.trip==="round"?kv("오는 날",esc(s.back)):"")+kv("여정",s.trip==="round"?"왕복":"편도")+kv("예약",services[s.purpose][s.service]||"여객")+
 (s.service==="delivery"?"":kv("승객","성인 "+s.adult+" · 소아 "+s.child+" · 유아 "+s.infant))+
 (s.pets?kv("반려동물",s.pets+"마리"):"")+
 (!trips.length&&s.vehicle!=="none"?kv("차량·선적",vehicles[s.vehicle]+" "+s.vehicleCount+"대"):"")+
 (!trips.length&&s.bikes?kv("자전거",s.bikes+"대"):"")+
 trips.map(t=>kv(legName(t.leg),t.ship+"<br>"+esc(t.day)+" "+t.time)+(M.heads(s)?kv("객실",M.roomLabel(s,t)||"선택 필요"):"")+kv("차량·선적",esc(Vehicles.summary(s,t)||"없음"))).join("")+
 (trips.length?total(M.sum(M.lines(s,trips,S.extra))):'<p class="mini qs">항차와 객실을 선택하면 예상 금액을 볼 수 있습니다.</p>')+
 '<details class="fold"><summary>공식 안내 바로가기</summary><div class="guide">'+[["p201","예약 유형"],["p101","운임표"],["p702","오늘의 운항"],["p703","주간 일정"],["p401","승선 절차"],["p402","차량 선적"],["p403","탁송"],["p404","교통약자"],["p405","반려동물"],["p406","바이크"],["p407","자전거"],["p902","예약 조회·취소"]].map(([c,n])=>official(c,n)).join("")+'</div></details></aside>';
}
function cabinPanel(s,t){
 const a=M.rooms(s,t),list=Fleet[t.vessel].rooms;
 const rem=RoomPicker.remaining(s,t),filter=S.filters[t.leg]||"all";
 const available=!!S.filters["available"+t.leg],low=!!S.filters["price"+t.leg];
 const cards=list.filter(r=>(filter==="all"||r.pet===(filter==="pet"))&&(!available||!M.restriction(s,t,r)));
 if(low)cards.sort((x,y)=>M.price(s,t,x)-M.price(s,t,y));
 const toggle=(key,text,on)=>'<button class="quick-filter" type="button" data-act="'+key+'" data-value="'+t.leg+'" aria-pressed="'+on+'">'+text+'</button>';
 return '<div class="cabin-panel" id="cabins-'+t.leg+'"><div class="row"><h3>'+legName(t.leg)+' 객실·좌석</h3>'+tourButton(t.vessel,"","선내 3D")+'</div>'+
 '<p class="mini selected-ship">'+esc(t.ship)+' · '+t.time+' 출항'+(t.time==="01:00"?' · 새벽 출항 유의':'')+'</p>'+
 (s.vehicle!=="none"||s.bikes?'<button type="button" class="to-vehicle" data-go="vehicle-'+t.leg+'">'+esc(Vehicles.summary(s,t))+' · 선적 정보 확인</button>':"")+
 RoomPicker.proposals(s,t,a)+RoomPicker.panel(s,t,a)+
  choices("filter-"+t.leg,"객실 필터",{all:"전체보기",pet:"펫 동반",plain:"펫 미동반"},filter)+
 '<div class="room-order">'+toggle("available","선택 가능만",available)+toggle("price","낮은 표시가순",low)+'<span class="mini" aria-live="polite">'+cards.length+'종</span></div>'+
 (cards.length?"":'<div class="notice">조건에 맞는 객실이 없습니다. 전체보기로 바꾸거나 필터를 해제하세요.</div>')+
 '<div class="rooms">'+cards.map(r=>{
   const key=t.leg+":"+r.id,restr=M.restriction(s,t,r),selected=a.some(x=>x.id===r.id),stock=M.stock(t,r);
   const invalid=!!restr||selected;
   const addOne=!invalid&&rem>r.cap?button("+ 1"+(r.unit==="인"?"명":r.unit),"add-unit",key,"small add-unit"):"";
   const term=rem>0?"추가":a.length>1?"전체 교체":"선택";
   return '<article class="room '+(selected?"selected":"")+'"><div class="row"><span class="mini">'+(r.unit==="인"?"1인 요금":r.cap+"인 · 1"+r.unit)+'</span><span class="tag '+(stock?"":"bad")+'">'+(r.exclusive?"전용":stock?"잔여 "+stock+(r.unit==="인"?"석":r.unit):"매진")+'</span></div><h3>'+r.name+'</h3><p class="mini">'+r.note+'</p><strong>'+won(M.price(s,t,r))+'</strong>'+locationButton(t.vessel,r)+'<div class="room-actions">'+tourButton(t.vessel,r.id,"내부 3D")+'<button type="button" class="tour-link" data-tour="'+t.vessel+'" data-room="'+r.id+'" data-view="photo" aria-label="'+esc(r.name)+' 실제 사진">실제 사진</button><button class="btn small '+(selected?"primary":"")+'" data-act="room" data-value="'+key+'" '+(invalid?"disabled":"")+'>'+(selected?"선택됨":restr||term)+'</button></div>'+addOne+'</article>';
 }).join("")+'</div></div>';
}
function legPanel(s,leg){
 const sel=chosen().find(t=>t.leg===leg);
 return '<section class="leg" id="leg-'+leg+'"><h3>'+legName(leg)+' · '+esc(leg==="O"?s.out:s.back)+'</h3>'+
 optionsFor(leg).map(t=>{
  const unavailable=M.availability(s,t)||(S.preset==="stock"&&S.resolved&&leg==="O"&&t.index===0?"좌석 변동으로 매진":"");
  const on=sel?.index===t.index;
  return '<div class="sailing '+(on?"selected":"")+'"><div><h3>'+t.time+' – '+t.arrival+' · '+t.ship+'</h3><div class="mini">'+t.from+' → '+t.to+(s.service==="delivery"?"":" · 일반 "+won(t.base)+"부터")+'</div><div class="numbers"><span class="tag '+(t.seats?"":"bad")+'">'+(t.seats?"여객 "+t.seats+"석":"여객석 매진")+'</span><span class="tag '+(t.cars?"":"bad")+'">'+(t.cars?"선적 "+t.cars+"대":"차량 만석")+'</span></div></div>'+
  (unavailable?'<span class="mini">'+esc(unavailable)+'</span>':button(on?"선택됨":"선택","sailing",leg+":"+t.index,on?"primary":""))+
  '<details class="inventory" id="stock-'+leg+t.index+'"><summary>객실·차량 잔여 보기</summary>'+Fleet[t.vessel].rooms.map(r=>kv(r.name,r.exclusive?"단체 문의":M.stock(t,r)+(r.unit==="인"?"석":r.unit))).join("")+kv("차량 선적 합계",t.cars+"대")+tourButton(t.vessel)+'</details></div>';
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
 let meta=(s.trip==="round"?"왕복":"편도")+" · "+(s.service==="delivery"?"차량 탁송":"승객 "+(s.adult+s.child+s.infant)+"명");
 let headline=direction(s),control,previous="";
 if(!S.step){
   control=button("항차 조회","search","","primary");
 }else{
   if(trips.length){
      meta=(S.step===1?"항차 "+trips.length+"/"+legs.length+" · ":"")+"예상 결제액";
      headline=won(M.sum(M.lines(s,trips,S.extra)));
   }
   if(S.step===1){
     control=missing?jump("leg-"+missing,legName(missing)+" 선택","primary"):button("요금 확인","review","","primary");
     if(legs.length===2&&trips.length){
       previous='<div class="dock-legs">'+trips.map(t=>jump("leg-"+t.leg,legName(t.leg),"small")).join("")+'</div>';
     }else previous=jump("condition","여정 수정","small");
   }else{
     control=jump("payment","결제 수단 보기","primary");
   }
 }
 return '<div class="journey-dock">'+RoomPicker.dock(s,trips)+'<div class="wrap dock-inner"><div class="dock-total" aria-live="polite"><span>'+meta+'</span><strong>'+headline+'</strong></div>'+previous+control+'</div></div>';
}
function bookPage(){
 const s=S.form;
 const stepTitles=["여정 조건","항차·객실","명단·결제"];
 const stepBar='<ol class="steps">'+stepTitles.map((x,i)=>'<li class="'+(i===S.step?"active":i<S.step?"past":"")+'" '+(i===S.step?'aria-current="step"':"")+'>'+'<span>'+(i<S.step?"✓":i+1)+'</span>'+x+'</li>').join("")+'</ol>';
 let panel="";
 if(S.step===0)panel=plan(s);
 else if(S.step===1){
  panel='<h2>항차와 객실을 선택하세요</h2><p class="mini">시간·잔여 수량·요금은 체험용 예시입니다.</p>'+bookLegs().map(leg=>legPanel(s,leg)).join("")+
    badNotice(S.notice)+'<div class="actions">'+button("여정으로","back")+(s.vehicle!=="none"&&!["cargo","delivery","motor"].includes(s.service)?button("여객만 선택","remove-car"):"")+(chosen().length<bookLegs().length?button("요금 확인","review","","primary"):"")+'</div>';
 }else{
  const selected=chosen(),bill=M.lines(s,selected,S.extra);
  panel='<h2>결제 전 확인</h2>'+selected.map(t=>kv(legName(t.leg),describe(t)+" ~ "+t.arrival+"<br>"+t.ship)+(M.heads(s)?kv("객실",M.roomLabel(s,t)):"")+kv("차량·선적",esc(Vehicles.summary(s,t)||"없음"))).join("")+
   '<details class="fold" open id="bill"><summary>승객·객실·차량별 금액</summary>'+renderLines(bill)+'</details>'+
   ["여객·객실","차량","자전거·전동킥보드"].map((label,i)=>{
     const lines=bill.filter(x=>(x.type==="car"?1:x.type==="bicycle"?2:0)===i);
     return lines.length?kv(label,won(M.sum(lines))):"";
   }).join("")+total(M.sum(bill))+
   '<p class="mini">예시 운임입니다. 실제 예약과 결제는 이루어지지 않습니다.</p>'+Checkout.render(s)+
   (S.notice?'<div class="notice warn" role="status">'+esc(S.notice)+'</div>':"")+
   '<div class="actions">'+(S.payPending?"":button("항차로","back"))+(S.payPending?button("결제 상태 확인","pay-status","","primary"):button(s.checkout?.payment==="bank"?"모의 가상계좌 예약":S.preset==="fail"&&S.resolved?"테스트 결제 재시도":"테스트 결제","pay","","primary"))+'</div>';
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
 if(!b.lines.some(x=>x.leg===t.leg&&!x.active))return (t.cabin?esc(t.cabin):"")+(t.vehicles&&t.vehicles!=="없음"?"<br>"+esc(t.vehicles):"");
 return '유지 중 · '+current.map(x=>esc(x.label)).join(", ");
}
function mockIntro(){
 return '<div class="try-cancel"><div><h3>모의 취소 체험</h3><p class="mini">왕복 3인 · 스위트룸과 일반실 · 차량 1대</p></div>'+button("예시 예약으로 시작","trial","","primary")+'</div>';
}
function lookupForm(){
 const v=S.lookup;
 const list=Object.values(records).slice(0).reverse().map(b=>'<div class="kv"><span>'+esc(b.id)+' · '+statusName(b)+'</span>'+button("열기","open",b.id)+'</div>').join("");
 return mockIntro()+'<section class="card"><h2>예약을 찾으세요</h2><p class="mini">예약 완료 문자에 적힌 발권처와 회원 여부를 기준으로 선택하세요.</p>'+
 '<div class="fields">'+select("provider","발권처",[["ksea","한국해운조합"],["seaferry","씨월드 기존 예약"],["agency","대리점"]],v.provider,true)+select("method","예약 방식",[["guest","비회원"],["member","회원"]],v.method,true)+'</div>'+lookupHelp(v)+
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
 return '<div class="layout"><div><section class="card"><span class="chip">'+statusName(b)+'</span><h2>'+ticketTitle(b)+'</h2>'+b.selection.map(t=>kv(legName(t.leg),describe(t)+"<br>"+esc(t.ship)+"<br>"+remainingTrip(b,t))).join("")+paymentInfo(b)+'<div class="actions">'+button("예약 목록","hide")+(active.length?button("모의 취소하기","to-cancel","","primary"):button("취소 다시 체험","trial","","primary"))+'</div></section>'+action+receipts+(b.paid===false?"":AfterBooking.render(b))+'</div>'+manageAside(b)+'</div>';
}
function casesPage(){
 return '<div class="layout"><div><section class="card"><h2>재현 시나리오</h2><div class="cases">'+M.presets.map(([id,name,description])=>'<button type="button" data-act="case" data-value="'+id+'" class="case"><strong>'+esc(name)+'</strong><span>'+esc(description)+'</span></button>').join("")+'</div></section></div>'+
 '<aside class="card info"><h2>관찰과 개선</h2><ul><li>휴대폰의 유형과 편도·왕복을 고른 뒤에 출발지·날짜를 입력합니다. 반복 이동을 줄이도록 여정, 차량, 인원을 한 화면에 모았습니다. 객실과 편의시설은 선박별 3D 모형으로 비교합니다.</li><li>발권처와 회원 여부에 따라 조회 경로가 나뉩니다. 조회 조건과 올바른 다음 경로를 표시했습니다.</li><li>결제 지연과 취소 후 환불 진행을 각각 구분해 재요청 여부를 판단하도록 했습니다.</li></ul>'+
 '<details><summary>확인한 공개 자료</summary><p><a target="_blank" rel="noopener" href="https://www.seaferry.co.kr/bbs/content.php?co_id=p201">공식 예약하기</a></p><p>'+official('p101','선박별 운임표')+' · '+official('p301','퀸제누비아')+' · '+official('p302','퀸제누비아Ⅱ')+' · '+official('p304','퀸메리')+' · '+official('p303','산타모니카')+'</p><p>'+external(DeckQ1.url,'퀸제누비아 층별 안내도')+' · '+external('https://seaferry.co.kr/vr/vr1/index.html','퀸제누비아Ⅱ VR')+' · '+external('https://seaferry.co.kr/vr3/vr1/index.html','산타모니카 VR')+'</p><p>외관 사진 참고 '+external('https://www.donga.com/news/Society/article/all/20250419/131446725/2','퀸제누비아')+' · '+external('https://www.donga.com/news/Society/article/all/20240227/123726077/1','퀸제누비아Ⅱ')+' · '+external('https://v.daum.net/v/20260427170002030','퀸메리')+' · '+external('https://www.chosun.com/special/special_section/2022/03/31/M7C457IQNNHPNE3OKVYJNO7BKY/','산타모니카')+'</p><p><a target="_blank" rel="noopener" href="https://www.seaferry.co.kr/bbs/content.php?co_id=p902">공식 예약확인·취소</a></p><p><a target="_blank" rel="noopener" href="https://www.seaferry.co.kr/noticepage.php?noticegubn=1">여객운송약관</a></p></details></aside></div>';
}

function lookupHelp(v){
 const ksa=v.provider==="ksea";
 return '<div class="notice">'+(v.provider==="agency"?"구매한 대리점에서 확인할 수 있습니다.":ksa?(v.method==="guest"?"비회원은 이름과 예매번호 또는 이름·연락처·예약 비밀번호로 조회합니다.":"한국해운조합 회원 예약 내역을 확인하세요."):"씨월드 기존 예약은 예약번호와 연락처로 조회합니다.")+' 여기서는 모의 예약번호만 사용합니다. '+official("p902","실제 예약 조회·취소")+'</div>';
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
 renderHeader();
 root.innerHTML=S.tab==="book"?bookPage():S.tab==="manage"?managePage():casesPage();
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
 const state={...history.state,ferryStep:{flowId,step}};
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
function switchTab(tab){S.tab=tab;S.notice="";if(location.hash.slice(1)!==tab)history.replaceState(history.state?.ferryStep?.flowId===flowId?history.state:null,"","#"+tab);window.scrollTo(0,0);}
function openRecord(id){if(!records[id])return;switchTab("manage");S.id=id;S.selected=[];S.preview=false;}
function selectLeg(leg,i){
 if(S.chosen[leg]===i)return;
 S.chosen[leg]=i;
 delete S.filters["price"+leg];delete S.filters["available"+leg];
 S.filters[leg]=S.form.pets?"pet":"all";
 M.initLeg(S.form,M.sailing(S.form,leg,i,S.preset));
}
function reset(){flowId++;S.form=M.initial();S.chosen={};S.filters={};S.preset="";S.step=0;S.extra=0;S.resolved=false;S.payPending=false;S.notice="";}
function preload(id){
 const cancelCases=["lookup","full","partial","driver","issued","no-online-partial","agency","operator","near","done"];
 if(cancelCases.includes(id)){
   const form={...M.initial(),trip:"round",adult:id==="driver"?1:2,child:id==="driver"?0:1,vehicle:"standard"};
   const b=M.booking("DEMO-"+(1100+M.presets.findIndex(x=>x[0]===id)),form,[M.sailing(form,"O",0),M.sailing(form,"R",0)],0,{policy:["issued","no-online-partial","agency","operator","near"].includes(id)?id:"standard"});
   if(id==="agency")b.provider="agency";
   if(id==="done")records[b.id]=M.cancel(b,b.lines.map(x=>x.id)).booking;else records[b.id]=b;
   persist();
   if(id==="lookup"){switchTab("manage");S.id=null;S.lookup={provider:"seaferry",method:"member",code:b.id};}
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
   else s[form]=el.type==="checkbox"?el.checked:["adult","child","infant","pets","kg","bikes","vehicleModel","vehicleCount"].includes(form)?Number(v):v;
   if(form==="vehicle"){
     s.vehicleModel=0;
     if(s.vehicle==="none")s.vehicleCount=1;
     if(s.purpose==="normal")s.service=s.vehicle==="none"?"normal":"car";
   }
   if(form==="route"){S.chosen={};s.rooms={};S.filters={};}
   if(form==="out"||form==="back")delete S.chosen[form==="out"?"O":"R"];
 }
 S.notice="";render();
 root.querySelector('[data-form="'+el.dataset.form+'"]')?.focus({preventScroll:true});
}
function moduleAction(el){
 const open=[...root.querySelectorAll("details")].map(x=>x.open);
 const scope=el.dataset.check!==undefined?Checkout:Vehicles;
 if(!S.payPending)scope.handle(S.form,el);
 S.notice="";render();
 root.querySelectorAll("details").forEach((x,i)=>{if(open[i])x.open=true;});
}
document.addEventListener("change",e=>{
 if(e.target.matches('select[data-vehicle-act],select[data-check],input[data-check]'))return moduleAction(e.target);
 const form=e.target.dataset.form,lookup=e.target.dataset.lookup,id=e.target.dataset.cancel;
 if(form)return updateForm(e.target);
 if(lookup){S.lookup[lookup]=e.target.value;if(lookup!=="code"){S.notice="";render();}}
 if(id){const hadMessage=S.preview||S.notice;S.selected=e.target.checked?[...new Set([...S.selected,id])]:S.selected.filter(x=>x!==id);S.preview=false;S.notice="";const count=root.querySelector(".pick-count");if(count)count.textContent=S.selected.length+"건 선택";if(hadMessage){render();root.querySelector('[data-cancel="'+id+'"]')?.focus();}}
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
 trip:v=>{S.form.trip=v;S.notice="";},
 purpose:v=>{if(v===S.form.purpose)return;S.form.purpose=v;newService(S.form,Object.keys(services[v])[0]);S.chosen={};S.notice="";},
 service:v=>{if(S.form.service===v)return;newService(S.form,v);S.chosen={};S.notice="";},
 search:()=>{
  S.notice=M.validate(S.form);if(S.notice)return;
  for(const t of chosen()){
    if(M.availability(S.form,t))delete S.chosen[t.leg];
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
  if(chosen().length!==bookLegs().length)S.notice="가는 편과 오는 편 중 필요한 항차를 선택해 주세요.";
  else if(!M.tripOrder(chosen()))S.notice="오는 편은 가는 편 도착보다 나중에 출항해야 합니다. 날짜나 항차를 바꿔 주세요.";
  else {
   for(const t of chosen()){const error=M.checkLeg(S.form,t);if(error){S.notice=legName(t.leg)+" · "+error;return;}}
   S.step=2;

  }
 },
 "select-leg":leg=>{S.selected=activeRecord().lines.filter(x=>x.active&&x.leg===leg).map(x=>x.id);S.notice="";S.preview=false;},
 deposit:id=>{const b=records[id];if(b&&b.paid===false&&b.status==="active"&&Date.now()<=b.due){b.paid=true;S.preview=false;S.selected=[];S.notice="";persist();}},
 back:()=>{if(!S.payPending){S.step=Math.max(0,S.step-1);S.notice="";}},
 "remove-car":()=>{S.form.vehicle="none";if(S.form.service==="car")S.form.service="normal";S.notice="차량을 제외한 잔여석과 요금을 표시했습니다.";},
 pay:()=>{
  if(S.step!==2||S.payPending)return;
  S.notice=Checkout.validate(S.form);if(S.notice)return;
  if(S.preset==="stock"&&!S.resolved){S.resolved=true;delete S.chosen.O;S.step=1;S.notice="선택하신 가는 편의 잔여석이 바뀌었습니다. 다른 항차를 선택해 주세요.";return;}
  if(S.preset==="fare"&&!S.resolved){S.resolved=true;S.extra=3000;S.notice="성인 운임이 구간당 3,000원 올랐습니다. 변경된 합계를 확인해 주세요.";return;}
  if(S.preset==="fail"&&!S.resolved){S.resolved=true;S.notice="테스트 결제가 거절됐습니다. 예약은 확정되기 전 상태이며 여정은 유지됩니다.";return;}
  if(S.preset==="pending"&&!S.resolved){S.payPending=true;S.notice="응답이 늦어지고 있습니다. 중복 결제를 막기 위해 결과부터 확인해 주세요.";return;}
  finishPayment();
 },
 "pay-status":()=>{S.resolved=true;S.payPending=false;S.notice="결제된 내역이 없습니다. 입력한 여정으로 다시 시도할 수 있습니다.";},
 lookup:()=>{const b=records[S.lookup.code.trim().toUpperCase()];if(!b)S.notice="예약을 찾지 못했습니다. 예시 예약번호를 확인해 주세요.";else if(b.provider!==S.lookup.provider||b.method!==S.lookup.method)S.notice="발권처 또는 회원 유형이 예약과 다릅니다. 예약 문자에서 확인한 경로로 다시 조회해 주세요.";else openRecord(b.id);},
 "correct-lookup":()=>{const b=records[S.lookup.code.trim().toUpperCase()];if(b){S.lookup.provider=b.provider;S.lookup.method=b.method;S.notice="";}},
 open:openRecord,hide:()=>{S.id=null;S.notice="";},
 "select-all":()=>{S.selected=activeRecord().lines.filter(x=>x.active).map(x=>x.id);S.notice="";S.preview=false;},
 "edit-cancel":()=>{S.preview=false;S.notice="";},
 "preview-cancel":()=>{const result=M.refund(activeRecord(),S.selected);S.notice=result.error||"";S.preview=!result.error;},
 "confirm-cancel":()=>{if(!S.preview)return;const b=activeRecord(),result=M.cancel(b,S.selected);if(result.error)S.notice=result.error;else{records[b.id]=result.booking;persist();S.selected=[];S.notice="";}S.preview=false;},
 "refund-status":id=>{const b=activeRecord(),r=b.receipts.find(x=>x.id===id);if(r){r.status="환불 완료";persist();}}
};
document.addEventListener("click",event=>{
 const counter=event.target.closest("button[data-adjust]");
 if(counter){
   const key=counter.dataset.adjust,delta=Number(counter.dataset.delta);
   const select=counter.parentElement.querySelector("select");
   select.value=String(Number(select.value)+delta);
   updateForm(select);
   const next=root.querySelector('[data-adjust="'+key+'"][data-delta="'+delta+'"]');
   if(next&&!next.disabled)next.focus({preventScroll:true});
   return;
 }
 const custom=event.target.closest('button[data-vehicle-act],button[data-check]');
 if(custom)return moduleAction(custom);
 const hit=event.target.closest("[data-act]");
 const go=event.target.closest("[data-go]")?.dataset.go;
 if(go==="condition"){root.querySelector('[data-act="back"]')?.click();return;}
 if(go){focusSection(go==="payment"?root.querySelector(".checkout section:nth-last-of-type(2)"):document.getElementById(go));return;}
 if(hit?.dataset.act==="to-cancel"){focusSection(document.getElementById("cancel-form"));return;}
 if(!hit||!actions[hit.dataset.act])return;
 event.preventDefault();
 if(hit.dataset.act==="back"&&hasStep()){goToPreviousStep();return;}
 const previousStep=S.step;
 const canPop=hasStep();
 actions[hit.dataset.act](hit.dataset.value||"");
 if(S.tab==="book"){
   if(hit.dataset.act==="case"&&S.step>0)enterSteps(0,S.step);
   else if(["search","review"].includes(hit.dataset.act)&&S.step>previousStep)enterSteps(previousStep,S.step);
   else if(hit.dataset.act==="pay"&&S.step<previousStep&&canPop)goToPreviousStep();
 }
 render();
 if(hit.dataset.act==="preview-cancel"&&S.preview)focusSection(document.getElementById("cancel-review"),"center");
 else if(hit.dataset.act==="confirm-cancel")focusSection(root.querySelector(".cancel-receipt"),"center");
 else if(hit.dataset.act==="trial"||hit.dataset.act==="edit-cancel")focusSection(document.getElementById("cancel-form"));
 else if(S.notice&&root.querySelector(".notice.error,[role=status]"))focusSection(root.querySelector(".notice.error,[role=status]"),"center");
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
});
window.addEventListener("hashchange",()=>{
 const tab=location.hash.slice(1);
 if(["book","manage","cases","cancel",""].includes(tab))document.querySelector("#voyage[open]")?.close();
 if(tab==="cancel"){startMockCancel();render();focusSection(document.getElementById("cancel-form"));return;}
 if(["book","manage","cases",""].includes(tab)){S.tab=tab||"book";render();window.scrollTo(0,0);}
});
if(["book","manage","cases"].includes(location.hash.slice(1)))S.tab=location.hash.slice(1);
const directCancel=location.hash==="#cancel";
if(directCancel)startMockCancel();
render();
if(directCancel)focusSection(document.getElementById("cancel-form"));
