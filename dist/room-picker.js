// One row per fare category. Quantity counts rooms/sets (or individual places).
// The passenger total and the room count are separate on purpose.
const RoomPicker=(()=>{
 const used=rows=>rows.reduce((n,x)=>n+x.n,0);
 const remaining=(s,t)=>M.heads(s)-used(M.rooms(s,t));
 const limit=(s,t,r)=>r.id==="petEco"?Math.min(M.stock(t,r),M.petCount(s,t)):M.stock(t,r)*r.cap;
 const shortName=r=>({bed:"다인침대",eco:"이코노미",suite:"스위트룸",familyFloor:"패밀리 A",familyBed:"패밀리 B",petBed:"펫 침대"})[r.id]||r.name;
 const summary=(t,a)=>a.map(x=>{
   const r=M.room(t,x.id);
   return shortName(r)+" "+(r.unit==="인"?x.n+"명":x.qty+r.unit);
 }).join(" + ");
 function adjust(s,t,id,kind,value){
   const a=s.rooms[t.leg],x=a.find(y=>y.id===id),r=M.room(t,id);
   if(!x||!Number.isInteger(value))return;
   const min=r.minPeople||1,max=Math.min(x.n+remaining(s,t),limit(s,t,r));
   if(kind==="qty"){
     const q=Math.max(1,Math.min(value,M.stock(t,r),Math.floor(max/min)));
     if(q!==x.qty)x.n=q<x.qty?Math.min(x.n,q*r.cap):Math.min(max,q*r.cap);
     x.qty=q;
   }else{
     x.n=Math.max(min,Math.min(value,max));
     x.qty=M.allocate(s,t,id,x.n).qty;
   }
 }
 function add(s,t,id,single){
   const a=s.rooms[t.leg],r=M.room(t,id),rem=remaining(s,t);
   if(!r||M.restriction(s,t,r)||a.some(x=>x.id===id)||single&&!rem)return;
   const n=Math.min(rem||M.heads(s),limit(s,t,r),single?r.cap:Infinity);
   if(n<(r.minPeople||1))return;
   const row=M.allocate(s,t,id,n);
   if(rem)a.push(row);else s.rooms[t.leg]=[row];
 }
 function reconcile(s,t){
   // Keep usable allocations when only the group size or fare conditions change.
   const wasPet=(s.rooms[t.leg]||[]).some(x=>M.room(t,x.id)?.pet);
   let left=M.heads(s);
   const next=[];
   for(const x of s.rooms[t.leg]||[]){
     const r=M.room(t,x.id);
     if(!r||!left||M.restriction(s,t,r))continue;
     const n=Math.min(x.n,left,limit(s,t,r));
     const min=r.minPeople||1;
     if(n>=min){
       next.push({id:x.id,n,qty:n!==x.n?M.allocate(s,t,r.id,n).qty:Math.max(Math.ceil(n/r.cap),Math.min(x.qty,Math.floor(n/min),M.stock(t,r)))});
       left-=n;
     }
   }
   s.rooms[t.leg]=next;
   if((wasPet||M.petCount(s,t))&&M.checkRooms(s,t))s.rooms[t.leg]=M.defaultRooms(s,t);
 }
 function suggestions(s,t){
   const size=M.heads(s),list=Fleet[t.vessel].rooms;
   if(M.petCount(s,t)){
     const rows=M.defaultRooms(s,t);
     if(!rows.length)return [];
     const sample={...s,rooms:{...s.rooms,[t.leg]:rows},carsByLeg:{...s.carsByLeg}};
     const price=M.sum(M.lines(sample,[t],S.extra).filter(x=>["adult","child","room"].includes(x.type)));
     return [{key:"pet:auto",rows,label:summary(t,rows),price}];
   }
   if(size<3)return [];
   const valid=r=>r&&!r.pet&&!M.restriction(s,t,r);
   const pair=list.find(r=>valid(r)&&r.cap===2&&r.unit==="실"&&r.id==="suite");
   const family=list.find(r=>valid(r)&&r.cap===4&&r.unit!=="인");
   const shared=list.find(r=>valid(r)&&r.id==="bed");
   const economy=list.find(r=>valid(r)&&r.id==="eco");
   const choices=[];
   function offer(first,last){
     if(!first||!last)return;
     const count=Math.min(M.stock(t,first),Math.floor((size-1)/first.cap));
     const extra=size-count*first.cap;
     if(!count||limit(s,t,last)<extra)return;
     const rows=[M.allocate(s,t,first.id,size-extra),M.allocate(s,t,last.id,extra)];
     const sample={...s,rooms:{...s.rooms,[t.leg]:rows},carsByLeg:{...s.carsByLeg}};
     const price=M.sum(M.lines(sample,[t],S.extra).filter(x=>["adult","child","room"].includes(x.type)));
     const label=first.cap+"인"+(first.unit==="실"?"실":"석")+" "+count+"개 + "+(last.id==="bed"?"다인침대":last.id==="eco"&&t.vessel!=="sm"?"일반실":"이코노미")+" "+extra+"명";
     choices.push({key:first.id+":"+last.id,rows,label,price});
   }
   offer(pair,shared);offer(pair,economy);offer(family,economy);
   return choices;
 }
 function proposals(s,t,a){
   const all=suggestions(s,t);
   if(!all.length)return "";
   const pet=M.petCount(s,t);
   return '<div class="combi"><div class="row"><strong>'+M.heads(s)+'명'+(pet?' · '+pet+'마리 추천':' 객실 조합')+'</strong><span class="mini">여객·객실 합계</span></div>'+
   all.map(o=>{
     const active=o.rows.length===a.length&&o.rows.every((x,i)=>x.id===a[i].id&&x.qty===a[i].qty&&x.n===a[i].n);
     return '<button type="button" data-act="combo" data-value="'+t.leg+':'+o.key+'" aria-pressed="'+active+'"><span>'+o.label+'</span><b>'+won(o.price)+'</b></button>';
   }).join("")+'</div>';
 }
 function controls(t,r,x,kind,label,max){
   const val=kind==="assign"?x.n:x.qty,unit=kind==="assign"?"명":r.unit,min=kind==="assign"?r.minPeople||1:1;
   const key=kind+":"+t.leg+":"+r.id,caption=legName(t.leg)+" "+r.name+" "+label;
   const step=(dir,txt)=>'<button type="button" data-adjust="'+key+'" data-delta="'+dir+'" aria-label="'+caption+(dir>0?" 늘리기":" 줄이기")+'" '+((dir>0?val>=max:val<=min)?"disabled":"")+'>'+txt+'</button>';
   return '<div class="count-field"><span>'+label+'</span><div class="counter">'+step(-1,"−")+'<select aria-label="'+caption+'" data-form="'+key+'">'+counts(max,unit,min).map(([n,text])=>option(n,text,val)).join("")+'</select>'+step(1,"+")+'</div></div>';
 }
 function panel(s,t,a){
   const size=M.heads(s),n=used(a),rem=size-n,pet=M.petCount(s,t),error=rem?"":M.checkRooms(s,t);
   const rows=a.map((x,i)=>{
     const r=M.room(t,x.id),key=t.leg+":"+x.id;
     const max=Math.min(x.n+rem,limit(s,t,r));
     const rooms=Math.min(Math.floor((x.n+rem)/(r.minPeople||1)),M.stock(t,r));
     const group=r.unit!=="인";
     return '<div class="allocation-row"><div class="alloc-header"><strong><i class="slot-color shade-'+i%4+'"></i>'+r.name+'</strong><button type="button" data-act="drop-room" data-value="'+key+'" aria-label="'+legName(t.leg)+' '+r.name+' 삭제">삭제</button></div>'+
       '<div class="alloc-counts">'+(group?controls(t,r,x,"qty",r.cap+"인 "+(r.unit==="실"?"객실 수":"세트 수"),rooms):'<div class="count-field"><span>운임 단위</span><strong>1인 '+won(M.price(s,t,r))+'</strong></div>')+
       controls(t,r,x,"assign","배정 인원",max)+'</div>'+
       (r.id==="petBed"?'<p class="mini">침대 '+(x.qty*2)+'자리 구매 · 실제 승객 '+x.n+'명 · 1세트당 침대 2자리</p>':"")+
       locationButton(t.vessel,r)+'</div>';
   }).join("");
   const bars=a.map((x,i)=>'<span style="flex:'+x.n+'" class="shade-'+i%4+'"></span>').join("");
   return '<section class="allocation split-panel" id="allocation-'+t.leg+'"><div class="row" aria-live="polite"><strong>배정 '+n+' / '+size+'명</strong><b class="'+(rem||error?"due":"state")+'">'+(rem?"남은 "+rem+"명":error?"조건 확인":"배정 완료")+'</b></div>'+
    '<div class="alloc-meter" aria-hidden="true">'+bars+(rem?'<span style="flex:'+rem+'"></span>':"")+'</div>'+
    (pet?'<p class="mini">'+legName(t.leg)+' · '+pet+'마리 동반 · 모의 배정은 성인 1명과 펫 객실·세트·좌석 1개당 1마리입니다.</p>':"")+
    (error?'<p class="alloc-hint" role="status">'+esc(error)+'</p>':"")+
    (s.infant?'<p class="mini">유아 '+s.infant+'명은 좌석 배정에서 제외하고 명단에 등록합니다.</p>':"")+
    (size>1?'<div class="alloc-overview"><span>'+esc(summary(t,a)||"아래에서 객실을 골라 주세요.")+'</span>'+(a.length?button("선택 비우기","empty-rooms",t.leg,"small"):"")+'</div>':"")+
    rows+(rem?'<p class="alloc-hint">아래 객실을 추가하거나 배정 인원을 늘려 주세요.'+(pet?' 일행이 일반 객실을 이용하면 전체보기에서 고르세요.':'')+'</p>':"")+'</section>';
 }
 function dock(s,trips){
   if(S.step!==1||M.heads(s)<2||!trips.length)return "";
   return '<div class="dock-rooms wrap">'+trips.map(t=>{
     const a=M.rooms(s,t),left=remaining(s,t),desc=summary(t,a)||"객실 선택",invalid=M.checkRooms(s,t);
     const status=left?"남은 "+left+"명":invalid?"조건 확인":used(a)+"명 완료";
     return '<button type="button" data-go="cabins-'+t.leg+'" aria-label="'+legName(t.leg)+' 객실 조정 '+esc(desc)+' '+status+'"><b>'+legName(t.leg)+'</b><span>'+esc(desc)+'</span><strong class="'+(invalid?"due":"state")+'">'+status+'  ›</strong></button>';
   }).join("")+'</div>';
 }
 return {remaining,add,adjust,reconcile,panel,dock,proposals,suggestions,limit};
})();
