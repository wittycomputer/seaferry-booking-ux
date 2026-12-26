(function(scope){
  "use strict";
  const defaults={route:"mokpo",reverse:"out",trip:"one",out:"",back:"",adult:1,child:0,infant:0,vehicle:"none",purpose:"normal",service:"normal",pets:0,returnPets:"",kg:3,bikes:0,eBikes:0,trailers:0,racks:0,scooter:0,petType:"dog",partner:"A",proof:false};
  const ROUTES={mokpo:["목포","제주"],jindo:["진도","제주"],chuja:["추자","제주"],island:["진도","추자"]};
  const schedule={
    mokpo:[["q1","01:00","05:30","13:40","18:10"],["q2","08:30","12:45","16:45","21:00"],["qm","14:00","18:50","07:20","12:10"]],
    jindo:[["sm","08:00","10:00","16:20","18:20"]],
    chuja:[["sm","09:10","10:00","16:20","17:10"]],
    island:[["sm","08:00","08:45","17:35","18:20"]]
  };
  const names={adult:"성인",child:"소아",infant:"유아"};
  const tickets={standard:["정액",1],jeju:["제주도민",.8],student:["중고생",.9],group:["일반단체 · 20명 이상",.9],senior:["경로",.8],light:["장애인 경증",.8],military:["현역 군인",.9],severe:["장애인 중증",.5],veteran:["유공자 1~5급",0],merit:["유공자 6급 이상",.5],sea:["바다로티켓",.5],child:["일반소아",.5],twelve:["초등생 만 12세",.5],free:["소아무임 · 12~24개월 미만",0],infant:["유아 · 12개월 미만",0]};
  // The displayed timetable and the booking cutoff share the same port time.
  const portClock=()=>new Date(Date.now()+9*60*60*1000).toISOString();
  function shiftDate(day,days){
    const d=new Date(day+"T00:00:00Z");
    d.setUTCDate(d.getUTCDate()+days);
    return d.toISOString().slice(0,10);
  }
  const dateOffset=days=>shiftDate(portClock().slice(0,10),days);
  const departed=t=>t.day+"T"+t.time<=portClock().slice(0,16);
  function studentOffer(s){
    return s.route==="mokpo"&&s.out>="2026-11-20"&&s.out<="2026-12-31"&&
      (s.trip!=="round"||(s.back>=s.out&&s.back<="2026-12-31"));
  }
  function initial(){return {...defaults,out:dateOffset(4),back:dateOffset(6),fare:{},rooms:{},carsByLeg:{},
    vehicleCount:1,vehicleModel:0,vehicleLoad:"empty",handoff:"terminal"};}
  function passengers(s){
    if(s.service==="delivery")return [];
    return Object.keys(names).flatMap(type=>Array.from({length:s[type]},(_,i)=>{
      const key=type+i;
      const fare=s.fare[key]||(type==="adult"?"standard":type);
      return {key,type,fare,label:names[type]+" "+(i+1)};
    }));
  }
  function petCount(s,t){
    const leg=typeof t==="string"?t:t.leg;
    if(s.service==="delivery"||(leg==="R"&&s.trip!=="round"))return 0;
    if(leg==="R"&&s.returnPets!=null&&s.returnPets!=="")return Number(s.returnPets);
    return Number(s.pets??0);
  }
  function petInput(s,t){
    const count=petCount(s,t);
    if(!Number.isInteger(count)||count<0)return "반려동물 마릿수를 확인해 주세요.";
    if(!count)return "";
    if(!Number.isFinite(s.kg)||s.kg<=0)return "반려동물 체중을 확인해 주세요.";
    if(!["dog","cat"].includes(s.petType))return "기타 동물의 승선 조건은 선사에 문의해 주세요. 체험판은 반려견과 반려묘를 지원합니다.";
    if(count>s.adult)return "체험판은 성인 보호자 1명당 1마리로 배정합니다. 혼자 여러 마리를 동반할 때는 선사에 문의해 주세요.";
    if(["blood","student","partner"].includes(s.service))return "이 할인 예시에 펫 객실이 포함되지 않습니다. 반려동물 예약을 선택해 주세요.";
    return "";
  }
  function validate(s){
    if(!s.out||s.out<dateOffset(0))return "오늘 이후의 가는 날을 선택해 주세요.";
    if(s.trip==="round"&&(!s.back||s.back<s.out))return "오는 날을 가는 날과 같거나 이후로 선택해 주세요.";
    if(s.service!=="delivery"){
      if(s.adult<1)return "성인 1명 이상을 선택해 주세요.";
      if(s.infant>s.adult)return "동반 유아 수를 확인해 주세요. 성인 한 명당 유아 한 명으로 설정한 예시입니다.";
      if(passengers(s).some(x=>x.fare==="group")&&s.adult+s.child<20)return "일반단체는 20명 이상일 때 선택할 수 있습니다.";
    }
    if(s.purpose==="pet"&&!petCount(s,"O")&&!petCount(s,"R"))return "동반하는 반려동물 수를 선택해 주세요.";
    for(const leg of s.trip==="round"?["O","R"]:["O"]){
      const issue=petInput(s,leg);
      if(issue)return (leg==="O"?"가는 편":"오는 편")+" · "+issue;
    }
    if(s.service==="bicycle"&&!(s.bikes||s.eBikes||s.trailers||s.scooter))return "자전거 또는 전동킥보드를 한 대 이상 선택해 주세요.";
    if(s.racks>s.bikes+s.eBikes)return "일반·전기자전거 대수에 맞춰 캐리어 수를 선택해 주세요.";
    if(s.service==="student"&&!studentOffer(s))return "수험생 행사는 2026년 11월 20일~12월 31일 목포 ↔ 제주 구간입니다. 다른 날짜라면 일반 예약을 선택해 주세요.";
    if(s.service==="blood"&&s.route==="chuja")return "추자 ↔ 제주 구간은 헌혈 할인 대상에서 제외됩니다.";
    if(s.purpose==="discount"&&!s.proof)return "할인 대상과 증빙 조건을 확인해 주세요.";
    if(["car","delivery","cargo","motor"].includes(s.service)&&s.vehicle==="none")return "선적할 차량 종류를 선택해 주세요.";
    if(s.service!=="delivery"&&s.vehicle!=="none"&&s.vehicleCount>s.adult)return "차량마다 운전할 성인 1명이 필요합니다. 성인 인원이나 차량 대수를 조정해 주세요.";
    return "";
  }
  function sailing(s,leg,index,scenario=""){
    const pair=ROUTES[s.route],rev=(s.reverse==="in")!==(leg==="R");
    const row=schedule[s.route][index],vessel=row[0],ship=Fleet[vessel].name;
    const day=leg==="O"?s.out:s.back;
    let seats=[132,87,68][index],cars=[41,18,7][index];
    if(scenario==="sold"&&index===0)seats=0;
    if(scenario==="car-full"&&index===0)cars=0;
    const t={leg,index,ship,vessel,day,from:pair[rev?1:0],to:pair[rev?0:1],time:row[rev?3:1],arrival:row[rev?4:2],seats,cars};
    t.base=price(s,t,Fleet[vessel].rooms[0]);
    return t;
  }
  function price(s,t,r){
    const scale=s.route==="chuja"?.65:s.route==="island"?.5:1;
    return Math.round(r.fee*scale/100)*100;
  }
  function stock(t,r){
    if(!t.seats||r.exclusive)return 0;
    if(r.unit==="인")return r.id==="eco"?t.seats:Math.min(t.seats,r.pet?10:32);
    return Math.min(Math.ceil(t.seats/r.cap),r.id==="vip"?1:r.id==="suite"?4:r.pet?3:6);
  }
  function restriction(s,t,r){
    if(r.exclusive)return "단체 문의";
    if(r.pet&&!petCount(s,t))return "반려동물 수 선택 필요";
    if(r.minPeople&&heads(s)<r.minPeople)return r.minPeople+"명부터 선택";
    if(r.maxKg&&(r.strictKg?s.kg>=r.maxKg:s.kg>r.maxKg))return "체중 조건 확인";
    if(r.dogOnly&&s.petType!=="dog")return r.id==="petEco"?"소형견 전용":"중·소형견 전용";
    if(s.service==="blood"&&!["eco","bed"].includes(r.id))return "헌혈 할인 제외";
    if(["student","partner"].includes(s.service)&&r.id!=="eco"&&!(s.service==="partner"&&s.partner==="B"&&r.id==="bed"))return "할인 대상 외";
    if(!stock(t,r))return "매진";
    return "";
  }
  function availability(s,t){
    if(departed(t))return "출항 마감 · 다음 항차를 선택하세요.";
    if(s.service!=="delivery"&&t.seats<s.adult+s.child)return "여객석 부족";
    if(petCount(s,t)){
      const issue=petInput(s,t);
      if(issue)return issue;
      if(!defaultRooms(s,t).length)return "조건에 맞는 펫 객실 부족 · 다른 항차 선택 또는 선사 문의";
    }
    return Vehicles.availability(s,t);
  }
  function tripOrder(selection){
    const out=selection.find(t=>t.leg==="O"), back=selection.find(t=>t.leg==="R");
    return !back || !out || (back.day+"T"+back.time)>(out.day+"T"+(out.arrival||out.time));
  }
  const room=(t,id)=>Fleet[t.vessel].rooms.find(x=>x.id===id);
  const heads=s=>s.service==="delivery"?0:s.adult+s.child;
  function allocate(s,t,id,n=heads(s)){
    const r=room(t,id);
    let qty=Math.ceil(n/r.cap);
    if(r.pet&&r.unit!=="인")qty=Math.max(qty,Math.min(petCount(s,t),stock(t,r),Math.floor(n/(r.minPeople||1))));
    return {id,n,qty};
  }
  // 펫코노미 외 객실의 동반 한도는 선사 확인 대상이다. 이 체험판은
  // 성인 보호자 1명과 별도 객실·세트·좌석 1개를 동물 한 마리에 배정한다.
  function defaultRooms(s,t){
    const size=heads(s),count=petCount(s,t),list=Fleet[t.vessel].rooms;
    if(!size||size>t.seats)return [];
    if(!count)return [allocate(s,t,"eco")];
    if(petInput(s,t))return [];
    const eligible=list.filter(r=>r.pet&&!restriction(s,t,r));
    // 일행이 함께 탈 수 있는 객실을 먼저 찾고, 펫코노미의 1:1 조건을 지킨다.
    for(const r of eligible){
      if(r.id==="petEco"&&size!==count)continue;
      const row=allocate(s,t,r.id,size);
      if(row.qty===count&&row.qty<=stock(t,r)&&size>=row.qty*(r.minPeople||1))return [row];
      if(r.id==="petBusiness"&&row.qty<=stock(t,r))return [row];
    }
    // 일행이 정원을 넘으면 보호자와 반려동물 자리를 먼저 확보하고
    // 다른 승객은 해당 항차의 일반실에 배정한다.
    let left=count,free=size-count;
    const rows=[];
    for(const r of eligible.sort((a,b)=>b.cap-a.cap)){
      if(!left)break;
      if(r.minPeople)continue;
      const qty=Math.min(left,stock(t,r)),extra=Math.min(free,qty*(r.cap-1));
      rows.push({id:r.id,n:qty+extra,qty});
      left-=qty;free-=extra;
    }
    if(left)return [];
    if(free)rows.push(allocate(s,t,"eco",free));
    return rows;
  }
  function rooms(s,t){
    if(!heads(s))return [];
    return s.rooms[t.leg]??defaultRooms(s,t);
  }
  function initLeg(s,t){
    s.rooms[t.leg]=defaultRooms(s,t);
    Vehicles.init(s,t);
  }
  function roomLabel(s,t){return rooms(s,t).map(x=>{
    const r=room(t,x.id);
    return r.name+" "+(r.unit==="인"?"":x.qty+r.unit+" · ")+x.n+"명";
  }).join(" / ");}
  function checkRooms(s,t){
    const selections=rooms(s,t);
    if(s.service!=="delivery"){
      const petError=petInput(s,t),count=petCount(s,t);
      if(petError)return petError;
      if(heads(s)>t.seats)return "여객석이 부족합니다. 다른 항차를 확인해 주세요.";
      if(selections.reduce((n,x)=>n+x.n,0)!==heads(s))return "객실별 인원의 합계를 승객 "+heads(s)+"명에 맞춰 주세요. 유아는 별도로 등록합니다.";
      let slots=0;
      const seen=new Set();
      for(const x of selections){
        const r=room(t,x.id);
        if(!r||seen.has(x.id))return "선택한 항차의 객실 종류를 다시 확인해 주세요.";
        seen.add(x.id);
        const msg=restriction(s,t,r);
        if(msg)return r.name+" · "+msg;
        if(x.qty>stock(t,r))return r.name+" 잔여 수량이 부족합니다. 다른 객실에 인원을 나눠 주세요.";
        if(!Number.isInteger(x.n)||!Number.isInteger(x.qty)||x.qty<1||x.n<x.qty*(r.minPeople||1)||x.n>x.qty*r.cap)return r.name+"의 정원과 선택 인원을 확인해 주세요.";
        if(x.id==="petEco"&&x.n>count)return "펫코노미는 반려견 한 마리당 보호자 한 명을 배정해 주세요.";
        if(r.pet)slots+=x.qty;
      }
      if(count&&!slots)return "반려동물 동반 가능 객실을 선택해 주세요.";
      if(count>slots)return "체험판은 펫 객실·세트·좌석 1개당 1마리로 배정합니다. "+count+"마리에 맞게 수량을 늘려 주세요.";
    }
    return "";
  }
  function checkLeg(s,t){
    if(departed(t))return "출항 시각이 지났습니다. 다른 항차를 선택해 주세요.";
    return checkRooms(s,t)||Vehicles.validate(s,t);
  }
  function lines(s,selection,extra=0){
    return selection.flatMap(t=>{
      const result=[],pax=passengers(s),rows=rooms(s,t);
      // 먼저 선택한 일반실이 보호자 자리를 가져가지 않도록 펫코노미와
      // 각 펫 객실의 첫 자리에 성인을 한 명씩 먼저 배정한다.
      const guardians=new Map();
      let companion=0,adult=0,i=0;
      const petRows=rows.filter(a=>room(t,a.id).pet).sort((a,b)=>Number(b.id==="petEco")-Number(a.id==="petEco"));
      for(const row of petRows){
        const n=Math.min(petCount(s,t)-companion,s.adult-companion,row.qty,row.n);
        guardians.set(row,n);companion+=n;
      }
      for(const a of rows){
        const r=room(t,a.id),unit=price(s,t,r);
        if(r.unit!=="인")for(let n=0;n<a.qty;n++){
          const key=a.qty===1?r.id:r.id+"-"+(n+1);
          result.push({id:t.leg+"-room-"+key,type:"room",leg:t.leg,label:r.name+" "+(a.qty===1?"1"+r.unit:(n+1)+"번 "+(r.unit==="실"?"객실":r.unit)),amount:unit,active:true,room:key,qty:1});
        }
        for(let j=0;j<a.n&&i<pax.length-s.infant;j++,i++){
          const pet=j<(guardians.get(a)||0);
          const p=pax[pet?adult++:companion++];
          let rate=r.id==="eco"?tickets[p.fare][1]:(p.type==="child"?tickets[p.fare][1]:1);
          if(s.service==="blood"&&i<4&&["eco","bed"].includes(r.id))rate=Math.min(rate,[0,6].includes(new Date(t.day+"T12:00").getDay())?.8:.7);
          if(s.service==="student"&&r.id==="eco"&&i<2)rate=Math.min(rate,.5);
          const amount=r.unit==="인"?Math.round((unit+extra)*rate):0;
          result.push({id:t.leg+"-"+p.key,leg:t.leg,type:p.type,label:p.label+(p.fare!=="standard"?" · "+tickets[p.fare][0]:"")+" · "+r.name+(r.unit!=="인"&&a.qty>1?" "+(j%a.qty+1)+"번":"")+(pet?" · 반려동물 1마리":""),pet,amount,active:true,room:r.unit!=="인"&&a.qty>1?r.id+"-"+(j%a.qty+1):r.id});
        }
      }
      for(const p of pax.filter(x=>x.type==="infant"))result.push({id:t.leg+"-"+p.key,leg:t.leg,type:p.type,label:p.label,amount:0,active:true});
      return result.concat(Vehicles.lines(s,t));
    });
  }
  const sum=items=>items.reduce((a,b)=>a+b.amount,0);
  function booking(id,s,selection,extra=0,attrs={}){
    const itinerary=selection.map(t=>({...t,cabin:roomLabel(s,t),pets:petCount(s,t),vehicles:Vehicles.summary(s,t)}));
    return {id,route:s.route,service:s.service,method:"guest",provider:"seaferry",status:"active",policy:"standard",selection:itinerary,lines:lines(s,selection,extra),receipts:[],...attrs};
  }
  function refund(b,ids){
    if(!b||!b.lines.some(x=>x.active))return {error:"이미 취소된 예약입니다. 아래 취소 내역을 확인해 주세요."};
    if(b.policy==="issued")return {error:"발권된 예약은 온라인 취소가 제한되는 예시입니다. 접수 안내를 확인해 주세요."};
    const affected=b.lines.filter(x=>x.active&&(b.policy==="operator"||b.paid===false||ids.includes(x.id)));
    const retained=b.lines.filter(x=>x.active&&!affected.includes(x));
    if(!affected.length)return {error:"취소할 항목을 한 개 이상 선택해 주세요."};
    if(b.policy==="agency")return {error:"이 예약은 발권처에서 취소할 수 있습니다. 발권처를 확인해 주세요."};
    if(b.policy==="no-online-partial"&&retained.length)return {error:"이 예약 경로의 부분 취소는 상담이 필요합니다. 선택한 항목을 확인해 주세요."};
    for(const row of retained){
      if(row.type==="room"&&retained.filter(x=>x.leg===row.leg&&x.room===row.room&&["adult","child"].includes(x.type)).length<row.qty)return {error:"빈 객실이 남습니다. 해당 객실의 승객과 객실 요금을 함께 선택해 주세요."};
      if(row.room&&row.type!=="room"&&affected.some(x=>x.leg===row.leg&&x.type==="room"&&x.room===row.room))return {error:"객실을 취소하려면 해당 객실 이용자도 모두 선택해 주세요."};
      if(row.type==="bicycle"&&!retained.some(x=>x.leg===row.leg&&x.type==="adult"))return {error:"자전거를 이용할 승객이 필요합니다."};
      if(b.service!=="delivery"&&row.type==="car"&&retained.filter(x=>x.leg===row.leg&&x.type==="car").length>retained.filter(x=>x.leg===row.leg&&x.type==="adult").length)return {error:"차량을 유지할 구간에는 차량당 성인 1명 이상이 남아야 합니다. 차량도 취소하거나 취소할 인원을 조정해 주세요."};
      if(row.type==="infant"&&retained.filter(x=>x.leg===row.leg&&x.type==="infant").length>retained.filter(x=>x.leg===row.leg&&x.type==="adult").length)return {error:"이 예시에서는 유아 한 명당 보호자 한 명이 필요합니다."};
      if(["child","infant"].includes(row.type)&&!retained.some(x=>x.leg===row.leg&&x.type==="adult"))return {error:"소아·유아가 이용하는 구간에는 동반 성인이 남아야 합니다. 취소할 인원을 조정해 주세요."};
    }
    // A pet travels with its guardian. Do not leave a pet cabin without a guardian.
    for(const x of affected.filter(line=>line.pet)){
      const keptRoom=retained.some(y=>y.leg===x.leg&&y.room===x.room&&y.type==="room");
      if(keptRoom&&!retained.some(y=>y.leg===x.leg&&y.room===x.room&&y.pet))
        return {error:"반려동물과 보호자를 취소하면 이 펫 객실을 유지할 수 없습니다. 같은 객실의 승객과 객실 요금을 함께 선택해 주세요."};
    }
    const gross=sum(affected);
    const fee=b.paid===false?0:b.policy==="operator"?0:b.policy==="near"?Math.floor(gross*.2):Math.floor(gross*.1);
    return {affected,retained,gross,fee,net:b.paid===false?0:gross-fee};
  }
  function cancel(b,ids){
    const result=refund(b,ids);
    if(result.error)return result;
    const changed=new Set(result.affected.map(x=>x.id));
    const receipt={id:b.id+"-C"+(b.receipts.length+1),affected:result.affected,fee:result.fee,net:result.net,status:b.paid===false?"미입금 취소":"환불 처리 중"};
    return {receipt,booking:{...b,status:result.retained.length?"partial":"cancelled",lines:b.lines.map(x=>changed.has(x.id)?{...x,active:false}:x),receipts:[receipt,...b.receipts]}};
  }
  const presets=[
    ["walk","편도 1인","여객만 선택하고 결제"],
    ["round","왕복 + 차량","왕복 구간과 인원·차량 별도 확인"],
    ["sold","여객석 매진","여객석 매진과 선적 만석을 구분"],
    ["car-full","차량 선적 만석","다른 운항편 또는 여객만 선택"],
    ["invalid","입력 오류","성인 누락·날짜 순서 검증"],
    ["special","반려동물 동반","펫 객실과 체중 조건 확인"],
    ["stock","결제 직전 잔여석 변경","입력 보존 후 다른 항차 선택"],
    ["fare","결제 직전 요금 변경","새 금액 확인 후 결제"],
    ["fail","결제 실패","재시도 시 한 번만 예약"],
    ["pending","결제 응답 지연","결제 상태 조회 후 이어서 진행"],
    ["lookup","조회 경로 불일치","발권처와 회원 여부 확인"],
    ["full","전체 취소","환불액과 취소 영수증 확인"],
    ["partial","왕복 일부 취소","남은 승객·구간·차량 확인"],
    ["driver","차량만 남는 취소","동반 성인 조건 검증"],
    ["issued","발권 후 취소 제한","온라인 접수 제한과 상담 안내"],
    ["no-online-partial","부분 취소 상담","부분 취소 미지원 경로 안내"],
    ["agency","대리점 발권","발권처로 안내"],
    ["operator","선사 결항","예시 공제 0원 전액 환불"],
    ["near","출항 임박","예시 공제율 차이 확인"],
    ["done","이미 취소","중복 취소 방지와 환불 상태"],
    ["suite","스위트룸과 일반실","객실별 정원과 승객 배정"],["freight","화물차 선적","톤수와 화물 조건 확인"],["bicycle","자전거 여행","자전거·캐리어 추가"],["bank","가상계좌","입금 전·후의 예약 상태"],
    ["five","5명 객실 나누기","2인실 2개와 다인침대 한 자리"],
    ["pet-round","왕복 반려동물","가는 편 2인과 반려견, 오는 편 2인"],
    ["sm-cargo","화물 선적 제한","산타모니카 4.5톤은 선적 불가"]
  ];
  const api={initial,dateOffset,shiftDate,departed,studentOffer,validate,sailing,availability,tripOrder,lines,sum,booking,refund,cancel,presets,ROUTES,schedule,passengers,tickets,room,rooms,roomLabel,stock,price,restriction,heads,allocate,checkLeg,initLeg,petCount,defaultRooms,checkRooms};
  if(typeof module!=="undefined")module.exports=api;else scope.Ferry=api;
})(globalThis);
