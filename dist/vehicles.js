(() => {
  "use strict";
  // 예시 운임과 차량명은 시연용이다. 검색창에 쓴 문자는 저장하지 않는다.
  const catalog = {
    standard:["승용",99000,["아반떼","쏘나타","그랜저","K3","K5","K8","G80","SM6","BMW 320i","벤츠 E클래스","기타 승용차"]],
    compact:["경차",79000,["모닝","레이","스파크","캐스퍼","기타 경차"]],
    suv:["SUV · 승합",119000,["투싼","싼타페","스포티지","쏘렌토","셀토스","팰리세이드","카니발","스타리아","GV80","기타 SUV"]],
    ev:["전기차",115000,["아이오닉 5","아이오닉 6","EV3","EV6","EV9","테슬라 모델 3","테슬라 모델 Y","레이 EV","기타 전기차"]],
    truck:["1톤",125000,["포터 1톤","봉고3 1톤","1톤 탑차","기타 1톤"]],
    bike:["바이크",26000,["바이크 125cc","바이크 250cc","바이크 500cc","바이크 750cc","바이크 1000cc","바이크 1000cc 초과"]],
    freight:["자동화물",195000,["2.5톤","3.5톤","4.5톤 단축","4.5톤 장축","4.5톤 초장축","4.5톤 극초장축","9.5톤 장축","9.5톤 초장축","특장화물차"]]
  };
  const fleets = {standard:"승용",truck:"1톤",bike:"바이크",freight:"자동화물",ev:"전기차"};
  const cargo = car => car.kind==="truck" || car.kind==="freight";
  const pool = car => car.electric ? "ev" : (car.kind in fleets ? car.kind : "standard");
  const money = n => n.toLocaleString("ko-KR")+"원";
  const esc = value => String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const count = n => Math.max(0,Math.floor(Number(n)||0));
  const gap = (s,t) => t.leg==="R"?"오는 편":"가는 편";
  const official = (code,title) => '<a href="https://www.seaferry.co.kr/bbs/content.php?co_id='+code+'" target="_blank" rel="noopener">'+title+'</a>';
  const vehicle = (kind,n) => ({kind,model:0,number:n,electric:kind==="ev",load:"empty"});
  const name = car => catalog[car.kind][2][car.model];
  const modelsFor = kind => catalog[kind][2].map((label,i)=>[i,label]);
  const loads = [["empty","공차 · 짐 없음"],["loaded","영차 · 짐 있음"]];
  const handoffs = [["terminal","항구에서 인계 · 인수"],["door","자택 방문 탁송"]];
  const capacity = t => count(t.cars);
  function spaces(t,kind){
    const total=capacity(t);
    // 여러 차종이 한 갑판을 공유하므로 차종별 한도는 서로 더하지 않는다.
    const available = t.carsByType?.[kind] ?? Math.ceil(total*({standard:1,truck:.45,bike:.6,freight:.3,ev:.65}[kind]));
    return Math.min(total,count(available));
  }
  function init(s,t){
    if(!s.carsByLeg)s.carsByLeg={};
    // Apply the journey defaults once. Keep subsequent changes independent on each leg.
    const quantity=Math.max(1,count(s.vehicleCount));
    const seed=JSON.stringify([s.vehicle,s.service,quantity,s.vehicleModel,s.vehicleLoad,s.handoff]);
    let plan=s.carsByLeg[t.leg];
    if(!plan || plan.seed!==seed){
      let kind=Object.hasOwn(catalog,s.vehicle)?s.vehicle:"";
      if(!kind && s.service==="delivery")kind="standard";
      if(s.service==="cargo" && !["truck","freight"].includes(kind))kind="truck";
      if(s.service==="motor")kind="bike";
      const cars=kind?Array.from({length:quantity},(_,i)=>{
        const car=vehicle(kind,i+1);
        if(catalog[kind][2][s.vehicleModel])car.model=s.vehicleModel;
        if(cargo(car)&&s.vehicleLoad==="loaded")car.load="loaded";
        return car;
      }):[];
      plan={seed,cars,serial:cars.length,kind,
        delivery:s.service==="delivery",handoff:s.handoff==="door"?"door":"terminal",checked:false,
        bikes:0,carrier:0,scooter:0,search:-1};
      s.carsByLeg[t.leg]=plan;
    }
    const bikes=plan.delivery?0:count(s.bikes);
    if(plan.initialBikes!==bikes){
      plan.initialBikes=bikes;
      plan.bikes=bikes;
      plan.carrier=Math.min(plan.carrier,bikes);
    }
    return plan;
  }
  function fee(car,plan){
    const base=catalog[car.kind][1];
    const weight=cargo(car) ? (car.load==="loaded"?27000:0)+(car.kind==="freight"?car.model*13500:0) : 0;
    const motor=car.kind==="bike"?car.model*5500:0;
    const delivery=plan.delivery && plan.handoff==="door"?65000:0;
    return base+weight+motor+delivery;
  }
  function lines(s,t){
    const plan=init(s,t);
    const row=(id,type,label,amount)=>({id:t.leg+"-"+id,leg:t.leg,type,label,amount,active:true});
    const items=plan.cars.map((car,i)=>{
      const details=[name(car)];
      if(cargo(car))details.push(car.load==="loaded"?"영차":"공차");
      if(car.electric && car.kind!=="ev")details.push("전기차");
      if(plan.delivery)details.push(plan.handoff==="door"?"자택 탁송":"항구 탁송");
      details.push("가상 "+car.number);
      return row("car"+(i?i:""),"car",(plan.cars.length===1?"차량 1대":"차량 "+(i+1))+" · "+details.join(" · "),fee(car,plan));
    });
    for(let n=0;n<plan.bikes;n++){
      const rack=n<plan.carrier;
      items.push(row("bicycle"+n,"bicycle","자전거 "+(n+1)+(rack?" · 캐리어 포함":""),rack?5000:3000));
    }
    for(let n=0;n<plan.scooter;n++)items.push(row("scooter"+n,"bicycle","전동킥보드 "+(n+1),3000));
    return items;
  }
  function validate(s,t){
    const plan=init(s,t),cars=plan.cars;
    const label=gap(s,t)+" ";
    if(plan.delivery && !cars.length)return label+"탁송 차량을 한 대 이상 추가해 주세요.";
    if(s.service==="cargo" && !cars.some(cargo))return label+"화물차의 톤수를 선택해 주세요.";
    if(s.service==="motor" && !cars.some(c=>c.kind==="bike"))return label+"바이크를 추가해 주세요.";
    if(cars.length>capacity(t))return label+"차량 선적 공간이 부족합니다. 차량을 줄이거나 항차를 바꿔 주세요.";
    for(const [key,title] of Object.entries(fleets)){
      if(cars.filter(car=>pool(car)===key).length>spaces(t,key))return label+title+" 선적 한도는 "+spaces(t,key)+"대입니다. 차량 수나 항차를 변경해 주세요.";
    }
    if(!plan.delivery && cars.length>count(s.adult))return label+"차량 대수만큼 운전할 성인이 필요합니다. 차량 또는 승객 수를 조정해 주세요.";
    if(s.service==="bicycle" && !plan.bikes && !plan.scooter)return label+"자전거나 전동킥보드 수를 선택해 주세요.";
    if(plan.bikes+plan.scooter>count(t.bikeSpaces??50))return label+"자전거와 전동킥보드의 선적 공간이 부족합니다.";
    if(plan.carrier>plan.bikes)return label+"캐리어 수는 자전거 수 이내로 선택해 주세요.";
    return "";
  }
  function summary(s,t){
    const p=init(s,t),parts=[];
    if(p.cars.length){
      const label=p.delivery?"탁송 차량":p.cars.every(cargo)?"화물차":p.cars.every(c=>c.kind==="bike")?"바이크":"차량";
      parts.push(label+" "+p.cars.length+"대");
    }
    if(p.bikes)parts.push("자전거 "+p.bikes+"대");
    if(p.carrier)parts.push("캐리어 "+p.carrier+"개");
    if(p.scooter)parts.push("전동킥보드 "+p.scooter+"대");
    return parts.join(" · ")||"없음";
  }
  function control(leg,index){
    const attr=action=>' data-vehicle-act="'+action+'" data-leg="'+leg+'" data-index="'+index+'"';
    const btn=(act,title,extra="")=>'<button class="btn" type="button"'+attr(act)+extra+'>'+title+'</button>';
    const select=(act,label,rows,value)=>'<label class="field">'+label+'<select'+attr(act)+'>'+
      rows.map(([k,v])=>'<option value="'+k+'"'+(String(k)===String(value)?' selected':'')+'>'+esc(v)+'</option>').join("")+'</select></label>';
    return {btn,select};
  }
  function matching(term){
    const norm=v=>v.replace(/\s+/g,"").toLowerCase();
    const q=norm(term);
    return Object.entries(catalog).flatMap(([key,[label,,models]])=>
      models.flatMap((model,i)=>norm(label+" "+model).includes(q)?[[key,i,model]]:[]));
  }
  function results(term,leg,i){
    const {btn}=control(leg,i);
    return matching(term).map(([key,id,model])=>btn("pick",model,' data-kind="'+key+'" data-model="'+id+'"')).join("") ||
      '<p class="mini">일치하는 예시 차량이 없습니다. 차종을 선택한 뒤 기타 항목을 이용해 주세요.</p>';
  }
  if(typeof document!=="undefined"){
    document.addEventListener("input",event=>{
      const input=event.target;
      if(!input.matches("[data-car-search]"))return;
      input.parentElement.nextElementSibling.innerHTML=results(input.value,input.dataset.leg,Number(input.dataset.index));
    });
  }
  function carEditor(plan,leg,car,i){
    const {btn,select}=control(leg,i);
    const types=Object.entries(catalog).map(([code,[label]])=>[code,label]);
    const models=modelsFor(car.kind);
    const looking=plan.search===i;
    const id="vehicle-list-"+leg+"-"+i;
    return '<div class="vh-car">'+
      '<div class="vh-row"><strong>차량 '+(i+1)+'</strong>'+btn("remove","삭제",' aria-label="차량 '+(i+1)+' 삭제"')+'</div>'+
      '<div class="vh-grid">'+select("kind","차종",types,car.kind)+select("model",car.kind==="bike"?"배기량":"차량명",models,car.model)+'</div>'+
      '<div class="vh-row">'+btn("search",looking?"검색 닫기":"차량명 검색",' aria-expanded="'+looking+'"')+
      '<span class="mini">가상 번호 '+car.number+'</span>'+btn("plate","번호 변경")+'</div>'+
      (looking?'<div class="vh-search"><label class="field">차량명 또는 차종<input data-car-search data-index="'+i+'" data-leg="'+leg+'" type="search" autocomplete="off" maxlength="28" placeholder="예) 쏘나타, 봉고3, 1톤" aria-controls="'+id+'"></label><div id="'+id+'" class="vh-results">'+results("",leg,i)+'</div></div>':"")+
      (car.kind==="bike"?'<p class="mini">배기량을 확인할 수 있는 바이크 등록증을 준비하세요. '+official("p406","바이크 선적 안내")+'</p>':
        '<div class="vh-grid">'+(car.kind==="ev"?'<span class="mini">전기차로 분류됩니다.</span>':
        select("electric","전기차 여부",[[0,"일반 · 하이브리드"],[1,"전기차"]],Number(car.electric)))+
        (cargo(car)?select("load","적재 상태",loads,car.load):"")+'</div>')+
      (cargo(car)?'<p class="mini">짐을 실었다면 24시간 이내에 발급된 공인 계근표를 준비하세요. 특수차량과 장비는 별도 문의가 필요합니다. '+official("p201","화물차 기준")+'</p>':"")+
      '<div class="vh-row"><span class="mini">차량 '+(i+1)+' 예시 요금</span><strong>'+money(fee(car,plan))+'</strong></div></div>';
  }
  function render(s,t){
    const plan=init(s,t),{cars}=plan;
    const {btn,select}=control(t.leg,-1);
    const qty=(key,label,n,limit,unit="대")=>select(key,label,Array.from({length:Math.max(limit,n)+1},(_,i)=>[i,i+unit]),n);
    const atLimit=cars.length>=capacity(t);
    const error=validate(s,t);
    const slots=Object.entries(fleets).map(([key,label])=>{
      const remaining=Math.max(0,Math.min(capacity(t)-cars.length,spaces(t,key)-cars.filter(car=>pool(car)===key).length));
      return '<span class="tag'+(remaining?"":" bad")+'">'+label+' '+remaining+'대</span>';
    }).join("");
    const delivery=plan.delivery?select("handoff","탁송 방법",handoffs,plan.handoff)+
      (plan.handoff==="door"?'<p class="mini">예시 운송비 65,000원 추가. 실제 견적은 차종과 지역에 따라 달라집니다. <a href="https://www.seaferry.co.kr/counter.php" target="_blank" rel="noopener">제주고속 탁송 안내</a></p>':
        '<p class="mini">'+esc(t.from)+'항에서 맡기고 '+esc(t.to)+'항에서 인수합니다. 하역사와 일정 조율 후 차량 검수와 접수가 필요합니다. '+official("p403","탁송 절차")+'</p>'):"";
    const carsUI=plan.kind?'<p class="mini">추가 선적 가능 대수 · 차종별 공간은 서로 겹칩니다.</p><div class="vh-slots">'+slots+'</div>'+
      delivery+cars.map((car,i)=>carEditor(plan,t.leg,car,i)).join("")+
      btn("add",atLimit?"추가 선적 공간 없음":"＋ 차량 추가",atLimit?" disabled":"")+
      '<details class="vh-guide"><summary>차량 선적 전 확인 사항'+(plan.checked?" · 확인함":"")+'</summary>'+
      '<p class="mini">차량 종류와 전기차 여부를 확인하세요. 일요일과 공휴일은 할증이 적용될 수 있습니다. 출항 전 선적 장소와 마감 시각은 '+official("p402","선박별 차량 안내")+'에서 확인하세요.</p>'+
      btn("check",plan.checked?"확인 취소":"확인 및 동의 · 모의",' aria-pressed="'+plan.checked+'"')+'</details>':"";
    const bicycleUI=plan.delivery?"":'<details class="vh-bikes"'+(plan.bikes||plan.scooter||s.service==="bicycle"?" open":"")+'><summary>자전거 · 전동킥보드</summary>'+
      '<div class="vh-grid">'+qty("bikes","자전거",plan.bikes,50)+qty("carrier","캐리어 추가",plan.carrier,plan.bikes,"개")+qty("scooter","전동킥보드",plan.scooter,50)+'</div>'+
      '<p class="mini">자전거와 전동킥보드는 대당 3,000원, 캐리어는 개당 2,000원 추가됩니다. '+official("p407","자전거 선적 안내")+'</p></details>';
    const amount=lines(s,t).reduce((sum,row)=>sum+row.amount,0);
    return '<section class="vh-wrap" aria-label="'+gap(s,t)+' 선적">'+
      (plan.kind?'<h3>'+gap(s,t)+" "+({delivery:"차량 탁송",cargo:"화물차 선적",motor:"바이크 선적"}[s.service]||"차량 예약")+'</h3>':"")+carsUI+bicycleUI+
      (amount?'<div class="vh-row vh-total"><span>'+summary(s,t)+'</span><strong>'+money(amount)+'</strong></div>':"")+
      (error?'<p class="notice error" role="alert">'+error+'</p>':"")+'</section>';
  }
  function handle(s,element){
    const {vehicleAct:act,leg,index,kind,model}=element.dataset;
    const p=s.carsByLeg?.[leg];
    if(!p)return;
    const i=Number(index),car=p.cars[i],v=element.value;
    if(act==="search"){p.search=p.search===i?-1:i;return;}
    p.search=-1;
    if(act==="add" && p.kind)p.cars.push(vehicle(p.kind,++p.serial));
    if(act==="remove" && car)p.cars.splice(i,1);
    if(act==="plate" && car)car.number=++p.serial;
    if(act==="handoff")p.handoff=v;
    if(act==="bikes" || act==="scooter" || act==="carrier"){
      p[act]=count(v);
      p.carrier=Math.min(p.carrier,p.bikes);
      return;
    }
    if(act==="check"){p.checked=!p.checked;return;}
    if(car){
      const selected=act==="pick"?kind:v;
      if((act==="kind"||act==="pick") && Object.hasOwn(catalog,selected)){
        p.cars[i]=vehicle(selected,car.number);
        if(act==="pick")p.cars[i].model=count(model);
      }
      if(act==="model" && catalog[car.kind][2][count(v)])car.model=count(v);
      if(act==="electric")car.electric=v==="1";
      if(act==="load")car.load=v;
    }
    p.checked=false;
  }
  globalThis.Vehicles={init,render,handle,summary,lines,validate,modelsFor,loads,handoffs};
})();
