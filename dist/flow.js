"use strict";

function amountPicker(key,label,items,value){
 const step=(delta,sign)=>{
   const disabled=delta>0?value>=items[items.length-1][0]:value<=items[0][0];
   return '<button type="button" data-adjust="'+key+'" data-delta="'+delta+'" aria-label="'+label+(delta>0?" 늘리기":" 줄이기")+'" '+(disabled?"disabled":"")+'>'+sign+'</button>';
 };
 return '<div class="field pax-count"><label for="pax-'+key+'">'+label+'</label><div class="counter">'+step(-1,"−")+'<select data-form="'+key+'" id="pax-'+key+'">'+items.map(([n,v])=>option(n,v,value)).join("")+'</select>'+step(1,"+")+'</div></div>';
}
function stayControls(s){
 if(s.trip!=="round"||!s.out)return "";
 return '<div class="stay-days" role="group" aria-label="오는 날 빠른 선택">'+["당일","1박","2박","3박"].map((name,i)=>
  '<button type="button" data-act="stay" data-value="'+i+'" aria-pressed="'+(M.shiftDate(s.out,i)===s.back)+'">'+name+'</button>').join("")+'</div>';
}
// Keep the next action in reach even when a detailed fare list is long.
function sampleLinks(){
 return '<section class="sample-links"><h3>예시로 바로 체험하기</h3><div>'+
  button("5명 객실 배정","case","five","small")+button("반려동물 왕복","case","pet-round","small")+button("부분 취소","trial","","small")+
  '</div></section>';
}
function demoResources(){
 return '<nav class="guide demo-resources" aria-label="프로젝트 자료">'+
  external("https://raw.githubusercontent.com/wittycomputer/seaferry-booking-ux/main/docs/report.pdf","UI 개선 보고서 PDF")+
  external("https://github.com/wittycomputer/seaferry-booking-ux","GitHub 소스 코드")+'</nav>';
}
function payControl(){
 if(S.payPending)return button("결제 상태 확인","pay-status","","primary");
 return button(S.form.checkout?.payment==="bank"?"모의 가상계좌 예약":S.preset==="fail"&&S.resolved?"테스트 결제 재시도":"테스트 결제","pay","","primary");
}
function checkoutLinks(s){
 return '<nav class="flow-nav" aria-label="결제 정보 바로가기">'+jump("contact","예약자","small")+
   (s.service==="delivery"?"":jump("roster","승선 명단","small"))+jump("payment","결제 수단","small")+jump("consent","필수 동의","small")+'</nav>';
}
function nextSailingIssue(s,t){
 const out=t.leg==="R"?chosen().find(x=>x.leg==="O"):null;
 if(M.departed(t))return "출항 마감";
 if(out&&!M.tripOrder([out,t]))return "가는 편 도착 전 출항";
 if(S.preset==="stock"&&S.resolved&&t.leg==="O"&&t.index===0)return "좌석 변동으로 매진";
 return M.availability(s,t);
}
function changeDayPrompt(s,leg){
 const list=optionsFor(leg),out=chosen().find(x=>x.leg==="O");
 const late=list.every(t=>M.departed(t)||(leg==="R"&&out&&!M.tripOrder([out,t])));
 if(!late)return "";
 return '<div class="shift-day"><p>'+(leg==="R"?"가는 편 도착 후 탈 수 있는 배가 없습니다.":"오늘 출항하는 배가 모두 마감됐습니다.")+'</p>'+
   button("다음 날 조회","next-day",leg,"small")+'</div>';
}
function changeDay(leg){
 const s=S.form;
 if(leg==="R")s.back=M.shiftDate(s.back,1);
 else{
   s.out=M.shiftDate(s.out,1);
   if(s.back<s.out){s.back=s.out;delete S.chosen.R;}
 }
 delete S.chosen[leg];S.notice=M.validate(s);
 if(S.notice)S.step=0;
}
function returnDate(s){
 if(s.trip!=="round"||!s.out||!s.back||s.back>=s.out)return;
 s.back=M.shiftDate(s.out,1);delete S.chosen.R;
 S.dateHint="출발일에 맞춰 오는 날을 "+s.back+"로 조정했습니다.";
}
function stockPreview(s,t){
 const pets=M.petCount(s,t),items=Fleet[t.vessel].rooms;
 if(s.service==="delivery")return "";
 const rows=items.filter(r=>!r.exclusive&&
   (pets?r.pet&&!M.restriction(s,t,r):["suite","bed","familyFloor","business","premium"].includes(r.id)));
 if(!rows.length)return "";
 const names={suite:"스위트",familyFloor:"패밀리 A",bed:"다인침대",petBed:"펫 침대",petSuite:"펫 스위트"};
 return '<div class="stock-preview">'+rows.slice(0,3).map(r=>'<span>'+esc(names[r.id]||r.name)+' <b>'+M.stock(t,r)+(r.unit==="인"?"석":r.unit)+'</b></span>').join("")+'</div>';
}
function quickRooms(s,t,a){
 if(M.heads(s)>2||M.petCount(s,t)||!M.heads(s))return "";
 const items=Fleet[t.vessel].rooms.filter(r=>!r.pet&&!M.restriction(s,t,r)&&RoomPicker.limit(s,t,r)>=M.heads(s)).slice(0,3);
 if(items.length<2)return "";
 const names={eco:t.vessel==="sm"?"이코노미":"일반실",bed:"다인침대",suite:"스위트",junior:"주니어",suiteTwin:"트윈"};
 return '<div class="quick-rooms" aria-label="객실 빠른 선택">'+items.map(r=>{
   const active=a.length===1&&a[0].id===r.id&&a[0].n===M.heads(s);
   const sample={...s,rooms:{...s.rooms,[t.leg]:[M.allocate(s,t,r.id)]},carsByLeg:{...s.carsByLeg}};
   const total=M.sum(M.lines(sample,[t],S.extra).filter(x=>["adult","child","room"].includes(x.type)));
   return '<button type="button" data-act="quick-room" data-value="'+t.leg+':'+r.id+'" aria-pressed="'+active+'"><span>'+esc(names[r.id]||r.name)+'</span><strong>'+won(total)+'</strong></button>';
 }).join("")+'</div>';
}
function positionFormError(){
 if(!S.notice)return;
 const plan=S.form,err=root.querySelector(".notice.error");
 if(!err)return;
 let target;
 if(!S.step){
  const q=S.notice;
  const field=q.includes("수험생")||q.includes("가는 날")||q.includes("오는 날")?"#travel-dates"
   :q.includes("펫 객실")&&plan.purpose==="discount"?"#modes"
   :q.includes("반려")||q.includes("동물")?"#companions"
   :q.includes("캐리어")||q.includes("전동킥보드")?".bikes-entry"
   :q.includes("증빙")?".line-select"
   :q.includes("단체")?"#fare-options"
   :q.includes("성인")||q.includes("유아")?"#pax":"#modes";
  target=root.querySelector(field);
 }else if(S.step===1){
   const t=chosen().find(trip=>M.checkLeg(plan,trip));
   if(t)target=document.getElementById((M.departed(t)?"leg-":M.checkRooms(plan,t)?"allocation-":"vehicle-")+t.leg);
 }
 if(target&&!target.contains(err)){target.before(err);err.classList.add("near-input");}
}
function goToBlock(id){
 const node=document.getElementById(id);
 if(!node)return;
 const fold=node.closest("details");if(fold)fold.open=true;
 focusSection(node);
}
function ensureNextVisible(node){
 if(!node)return;
 const dock=root.querySelector(".journey-dock")?.getBoundingClientRect().top||innerHeight;
 const box=node.getBoundingClientRect();
 if(box.top<0||box.bottom>dock-8){
   window.scrollBy({top:box.top-Math.max(16,Math.min(dock*.30,dock-box.height-24)),behavior:"instant"});
 }
}
function followSelection(act,value){
 if(S.tab!=="book"||S.notice)return;
 if(act==="case"&&S.step===1&&chosen().length){goToBlock("cabins-O");return;}
 if(act==="case"&&S.step===2){goToBlock("payment");return;}
 if(act==="search"&&S.step===1){goToBlock("leg-"+(bookLegs().find(k=>!chosen().some(t=>t.leg===k))||"O"));return;}
 if(act==="stay"){ensureNextVisible(document.getElementById("modes"));return;}
 if(act==="next-day"){goToBlock("leg-"+value);return;}
 if(act==="quick-room"){goToBlock("allocation-"+value.split(":")[0]);return;}
 if(act==="room"||act==="combo"){
   const key=value.split(":")[0],node=document.getElementById("allocation-"+key);
   if(node&&node.getBoundingClientRect().top>innerHeight*.6)goToBlock("allocation-"+key);
 }
 if(!S.step&&["purpose","service"].includes(act)){
   const target=root.querySelector(".transport-fields,.pet-entry,#pax");
   ensureNextVisible(S.form.purpose==="pet"?root.querySelector(".pet-entry"):target);
 }
}
