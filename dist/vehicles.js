(() => {
  "use strict";
  // 예시 운임과 차량명은 시연용이다. 검색창에 쓴 문자는 저장하지 않는다.
  const catalog = {
    standard:["승용",99000,["아반떼","쏘나타","그랜저","K3","K5","K8","G80","SM6","BMW 320i","벤츠 E클래스","기타 승용차"]],
    compact:["경차",79000,["모닝","레이","스파크","캐스퍼","기타 경차"]],
    suv:["SUV · 승합",119000,["투싼","싼타페","스포티지","쏘렌토","셀토스","팰리세이드","카니발","스타리아","GV80","기타 SUV"]],
    ev:["전기차",115000,["아이오닉 5","아이오닉 6","EV3","EV6","EV9","테슬라 모델 3","테슬라 모델 Y","레이 EV","기타 전기차"]],
    truck:["1톤 · 1.2톤",125000,["포터 1톤","봉고3 1톤","1톤 탑차","기타 1톤","1.2톤","1톤 롱바디","1.2톤 롱바디"]],
    // 처음 다섯 ID는 기존 체험판의 125, 250, 500, 750, 1000cc 선택과 호환한다.
    bike:["바이크",26000,["바이크 101~200cc","바이크 201~400cc","바이크 401~600cc","바이크 601~800cc","바이크 801cc 이상","바이크 100cc 이하","3륜 바이크"]],
    camper:["캠핑카",215000,["국산 5m 이상 6m 미만","국산 6m 이상 7m 미만","국산 7m 이상","외제 5m 이상 6m 미만","외제 6m 이상 7m 미만","외제 7m 이상","특수 개조 · 카라반","기타 규격"]],
    freight:["자동화물",195000,["2.5톤","3.5톤","4.5톤 단축","4.5톤 장축","4.5톤 초장축","4.5톤 극초장축","9.5톤 장축","9.5톤 초장축","특장화물차","4.5톤 롱극초장축","8톤","11톤","15톤","18톤","25톤","덤프 · 활어차","탱크로리 · 트레일러","건설장비 · 레미콘","버스 · 특수차량"]]
  };
  const fleets = {standard:"승용",truck:"1톤 · 1.2톤",bike:"바이크",freight:"자동화물",ev:"전기차",tall:"높이 2.2m 초과"};
  const cargo = car => car.kind==="truck" || car.kind==="freight";
  const deliveryTypes=["compact","standard","suv","ev","bike"];
  const pools = car => {
    const keys=car.electric?["ev"]:[];
    if(!car.electric || cargo(car))keys.push(car.kind in fleets?car.kind:"standard");
    if(car.tall)keys.push("tall");
    return keys;
  };
  const money = n => n.toLocaleString("ko-KR")+"원";
  const esc = value => String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const count = n => Math.max(0,Math.floor(Number(n)||0));
  const gap = (s,t) => t.leg==="R"?"오는 편":"가는 편";
  const official = (code,title) => '<a href="https://www.seaferry.co.kr/bbs/content.php?co_id='+code+'" target="_blank" rel="noopener">'+title+'</a>';
  const vehicle = (kind,n) => ({kind,model:0,number:n,electric:kind==="ev",hybrid:false,tall:false,load:"empty"});
  const name = car => catalog[car.kind][2][car.model];
  const modelOrder={bike:[5,0,1,2,3,4,6],freight:[0,1,2,3,4,5,9,10,6,7,11,12,13,14,8,15,16,17,18]};
  const modelsFor = kind => (modelOrder[kind]||catalog[kind][2].map((_,i)=>i)).map(i=>[i,catalog[kind][2][i]]);
  const loads = [["empty","공차 · 짐 없음"],["loaded","영차 · 짐 있음"]];
  const handoffs = [["terminal","항구에서 인계 · 인수"],["door","자택 방문 탁송"]];
  const capacity = t => count(t.cars);
  const smallShip = t => t.vessel==="sm" || t.ship==="산타모니카";
  const stockNote=(t,key)=>{
    if(smallShip(t)&&key==="freight")return "미취급";
    if(smallShip(t)&&key==="truck")return "선사 확인";
    if(key==="tall"&&t.carsByType?.tall==null)return "선사 확인";
    return "";
  };
  function spaces(t,kind){
    const total=capacity(t);
    if(stockNote(t,kind))return 0;
    // 여러 차종이 한 갑판을 공유하므로 차종별 한도는 서로 더하지 않는다.
    const available = t.carsByType?.[kind] ?? Math.ceil(total*({standard:1,truck:.45,bike:.6,freight:.3,ev:.65}[kind]));
    return Math.min(total,count(available));
  }
  function inventory(t,cars=[]){
    const slots=Object.entries(fleets).map(([key,label])=>{
      const note=stockNote(t,key);
      const used=cars.filter(car=>pools(car).includes(key)).length;
      const remaining=Math.max(0,Math.min(capacity(t)-cars.length,spaces(t,key)-used));
      return '<span class="tag'+(note?" check":remaining?"":" bad")+'">'+label+' '+(note||remaining+'대')+'</span>';
    }).join("");
    return '<div class="vh-capacity"><p class="mini">차종별 '+(cars.length?"추가 ":"")+'선적 한도 · 공간을 공유하므로 합산할 수 없습니다.</p><div class="vh-slots">'+slots+'</div>'+
      (smallShip(t)?'<p class="mini">산타모니카는 자동화물 선적이 불가합니다. 1톤급은 일반 차량 요금표와 화물차 안내가 달라, 차종과 적재 상태를 선사에 확인해 주세요. '+official("p101","선박별 요금표")+'</p>':"")+'</div>';
  }
  // 요금표에 올라 있어도 담당자 확인이 필요한 조합은 완료 단계로 넘기지 않는다.
  function vehicleIssue(t,car,delivery){
    if(smallShip(t)){
      if(car.kind==="freight")return "산타모니카는 자동화물을 선적할 수 없습니다. 목포 ↔ 제주 항로를 확인해 주세요.";
      if(car.kind==="truck")return "산타모니카 1톤급은 화물차 안내와 일반 차량 요금표가 다릅니다. 적재 여부와 함께 선사에 문의해 주세요.";
      if(car.kind==="bike"&&car.model===6)return "산타모니카의 3륜 바이크는 선사에 선적 가능 여부를 확인해 주세요.";
      if(car.kind==="camper"&&![0,3].includes(car.model))return "산타모니카는 길이 5m 이상 6m 미만 캠핑카만 요금이 안내됩니다. 다른 규격은 선사에 문의해 주세요.";
    }
    if(delivery&&!deliveryTypes.includes(car.kind))return "이 차량의 탁송은 운송사와 별도 상담이 필요합니다.";
    if((car.kind==="camper"&&car.model>=6)||(car.kind==="freight"&&(car.model===8||car.model>=15)))
      return "차량 규격과 적재물에 따라 운임이 달라져 선사 상담이 필요합니다. 모의 예약은 일반 규격으로 진행해 주세요.";
    if(car.tall&&stockNote(t,"tall"))return "높이 2.2m 초과 차량의 잔여 공간은 선사 확인이 필요합니다. 이 체험판에서는 선적을 확정할 수 없습니다.";
    return "";
  }
  function availability(s,t){
    if(!s.vehicle||s.vehicle==="none")return "";
    if(!capacity(t))return "차량 선적 만석";
    // 항차 비교는 입력값을 읽기만 한다. 상세 선택을 초기화하거나 다른 편에 복사하지 않는다.
    return vehicleIssue(t,{kind:s.vehicle,model:count(s.vehicleModel)},s.service==="delivery");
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
        if(catalog[kind][2][s.vehicleModel])car.model=count(s.vehicleModel);
        if(cargo(car)&&s.vehicleLoad==="loaded")car.load="loaded";
        return car;
      }):[];
      const savedCycles=plan&&!plan.delivery&&s.service!=="delivery"?
        Object.fromEntries(["bikeSeed","bikes","eBikes","trailers","scooter","carrier"].map(k=>[k,plan[k]])):{};
      plan={seed,cars,serial:cars.length,kind,
        delivery:s.service==="delivery",handoff:s.handoff==="door"?"door":"terminal",checked:false,
        bikes:0,carrier:0,scooter:0,search:-1,...savedCycles};
      s.carsByLeg[t.leg]=plan;
    }
    // Carry journey defaults across sailings. An edit on one sailing remains local.
    const bikeDefaults=[s.bikes,s.eBikes,s.trailers,s.scooter,s.racks].map(x=>plan.delivery?0:count(x));
    const bikeSeed=bikeDefaults.join("/");
    if(plan.bikeSeed!==bikeSeed){
      [plan.bikes,plan.eBikes,plan.trailers,plan.scooter,plan.carrier]=bikeDefaults;
      plan.bikeSeed=bikeSeed;
    }
    return plan;
  }
  function fee(car,plan){
    const base=catalog[car.kind][1];
    const weight=cargo(car) ? (car.load==="loaded"?27000:0)+(car.kind==="freight"?modelOrder.freight.indexOf(car.model)*13500:0) : 0;
    const motor=car.kind==="bike"?[0,5500,11000,16500,22000,-5500,22000][car.model]:0;
    const camper=car.kind==="camper"?(car.model%3)*22000+(car.model>=3?40000:0):0;
    const delivery=plan.delivery && plan.handoff==="door"?65000:0;
    return base+weight+motor+camper+delivery;
  }
  function lines(s,t){
    const plan=init(s,t);
    const row=(id,type,label,amount)=>({id:t.leg+"-"+id,leg:t.leg,type,label,amount,active:true});
    const items=plan.cars.map((car,i)=>{
      const details=[(car.kind==="camper"?"캠핑카 ":"")+name(car)];
      if(cargo(car))details.push(car.load==="loaded"?"영차":"공차");
      if(car.electric && car.kind!=="ev")details.push("전기차");
      if(car.hybrid)details.push("하이브리드");
      if(car.tall)details.push("높이 2.2m 초과");
      if(plan.delivery)details.push(plan.handoff==="door"?"자택 탁송":"항구 탁송");
      details.push("가상 "+car.number);
      if(vehicleIssue(t,car,plan.delivery))return null;
      return row("car"+(i?i:""),"car",(plan.cars.length===1?"차량 1대":"차량 "+(i+1))+" · "+details.join(" · "),fee(car,plan));
    }).filter(Boolean);
    for(let n=0;n<plan.bikes+plan.eBikes;n++){
      const rack=n<plan.carrier,electric=n>=plan.bikes;
      const label=(electric?"전기자전거 ":"일반 자전거 ")+(electric?n-plan.bikes+1:n+1);
      items.push(row("bicycle"+n,"bicycle",label+(rack?" · 캐리어 포함":""),rack?5000:3000));
    }
    for(let n=0;n<plan.trailers;n++)items.push(row("trailer"+n,"bicycle","트레일러 장착 자전거 "+(n+1),5000));
    for(let n=0;n<plan.scooter;n++)items.push(row("scooter"+n,"bicycle","전동킥보드 "+(n+1),3000));
    return items;
  }
  function validate(s,t){
    const plan=init(s,t),cars=plan.cars;
    const label=gap(s,t)+" ";
    if(plan.delivery && !cars.length)return label+"탁송 차량을 한 대 이상 추가해 주세요.";
    if(s.service==="car"&&!cars.length){
      const other=s.carsByLeg[t.leg==="R"?"O":"R"];
      if(s.trip!=="round"||!plan.walk||other?.walk)return label+"차량을 추가하거나 여객만 선택해 주세요.";
    }
    if(s.service==="cargo" && !cars.some(cargo))return label+"화물차의 톤수를 선택해 주세요.";
    if(s.service==="motor" && !cars.some(c=>c.kind==="bike"))return label+"바이크를 추가해 주세요.";
    for(const [i,car] of cars.entries()){
      const message=vehicleIssue(t,car,plan.delivery);
      if(message)return label+"차량 "+(i+1)+" · "+message;
    }
    if(cars.length>capacity(t))return label+"차량 선적 공간이 부족합니다. 차량을 줄이거나 항차를 바꿔 주세요.";
    for(const [key,title] of Object.entries(fleets)){
      if(cars.filter(car=>pools(car).includes(key)).length>spaces(t,key))return label+title+" 선적 한도는 "+spaces(t,key)+"대입니다. 차량 수나 항차를 변경해 주세요.";
    }
    if(!plan.delivery && cars.length>count(s.adult))return label+"차량 대수만큼 운전할 성인이 필요합니다. 차량 또는 승객 수를 조정해 주세요.";
    const units=p=>p.bikes+p.eBikes+p.trailers+p.scooter;
    if(s.service==="bicycle" && !units(plan)){
      const other=s.carsByLeg[t.leg==="R"?"O":"R"];
      if(s.trip!=="round"||(other && !units(other)))return label+"자전거나 전동킥보드를 한 구간 이상 선택해 주세요.";
    }
    if(units(plan)>count(t.bikeSpaces??50))return label+"자전거와 전동킥보드의 선적 공간이 부족합니다.";
    if(plan.carrier>plan.bikes+plan.eBikes)return label+"캐리어 수는 일반·전기자전거의 합계 이내로 선택해 주세요.";
    return "";
  }
  function summary(s,t){
    const p=init(s,t),parts=[];
    if(p.cars.length){
      const label=p.delivery?"탁송 차량":p.cars.every(cargo)?"화물차":p.cars.every(c=>c.kind==="bike")?"바이크":"차량";
      parts.push(label+" "+p.cars.length+"대");
      if(p.delivery)parts.push(p.handoff==="door"?"자택 방문":"항구 인계");
      if(p.cars.some(car=>vehicleIssue(t,car,p.delivery)))parts.push("선적 조건 확인 필요");
    }
    if(!p.cars.length&&s.service==="car")parts.push(s.trip==="round"&&p.walk?"차량 미동반":"차량 선택 필요");
    if(p.bikes)parts.push("일반 자전거 "+p.bikes+"대");
    if(p.eBikes)parts.push("전기자전거 "+p.eBikes+"대");
    if(p.trailers)parts.push("트레일러 장착 자전거 "+p.trailers+"대");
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
  function matching(term,delivery){
    const norm=v=>v.replace(/\s+/g,"").toLowerCase();
    const q=norm(term);
    const cc=q.match(/^(\d{1,4})cc$/);
    if(cc&&+cc[1]>0){
      const id=[5,0,1,2,3,4][[100,200,400,600,800,Infinity].findIndex(max=>+cc[1]<=max)];
      return [["bike",id,catalog.bike[2][id]]];
    }
    return Object.entries(catalog).flatMap(([key,[label,,models]])=>{
      if(delivery&&!deliveryTypes.includes(key))return [];
      return models.flatMap((model,i)=>{
        const title=key==="camper"?"캠핑카 "+model:model;
        return (norm(label).includes(q)||norm(model).includes(q))?[[key,i,title]]:[];
      });
    });
  }
  function results(term,leg,i,delivery){
    const {btn}=control(leg,i);
    return matching(term,delivery).map(([key,id,model])=>btn("pick",model,' data-kind="'+key+'" data-model="'+id+'"')).join("") ||
      '<p class="mini">일치하는 예시 차량이 없습니다. 차종을 선택한 뒤 기타 항목을 이용해 주세요.</p>';
  }
  if(typeof document!=="undefined"){
    document.addEventListener("input",event=>{
      const input=event.target;
      if(!input.matches("[data-car-search]"))return;
      input.parentElement.nextElementSibling.innerHTML=results(input.value,input.dataset.leg,Number(input.dataset.index),input.dataset.delivery==="true");
    });
  }
  const dimensions={
    2:"적재함 7m 미만 또는 축 미장착 · 전장 9m 미만",
    3:"적재함 7m 이상 8m 미만 · 전장 10.5m 미만",
    4:"적재함 8m 이상 9m 미만 · 전장 11.5m 미만",
    5:"적재함 9m 이상 10m 미만 · 전장 12m 미만",
    9:"적재함 10m 이상 · 전장 12m 이상",
    6:"표준 3축 · 전장 11.6m 미만",
    7:"표준 3축 외 추가 축 · 전장 11.6m 이상"
  };
  function cargoNote(car){
    const spec=car.kind==="freight"&&dimensions[car.model];
    return '<div class="vh-info mini">'+
      (spec?'<strong>'+spec+'</strong><br>길이와 축 조건이 서로 다른 구간에 해당하면 선사에 문의하세요.<br>':"")+
      (car.kind==="freight"&&car.model===8?"고소작업차·사다리차 등 일부 특장차는 영차 운임이 적용됩니다. ":"")+
      (car.load==="loaded"?"짐을 실은 상태에서 공인 계량소가 24시간 이내에 발급한 계근표를 준비하세요. ":"짐이 있으면 영차를 선택하세요. ")+
      official("p201","화물 적재 안내")+" · "+official("p101","규격별 요금표")+'</div>';
  }
  function carEditor(plan,leg,car,i,t){
    const {btn,select}=control(leg,i);
    const types=Object.entries(catalog).filter(([code])=>!plan.delivery||deliveryTypes.includes(code)).map(([code,[label]])=>[code,label]);
    const models=modelsFor(car.kind);
    const looking=plan.search===i;
    const id="vehicle-list-"+leg+"-"+i;
    const typeLabel={camper:"제조 구분 · 전장",bike:"배기량 · 차륜",freight:"톤수 · 규격"}[car.kind]||"차량명";
    const issue=vehicleIssue(t,car,plan.delivery);
    const group=pools(car).map(key=>fleets[key]).join(" · ");
    return '<div class="vh-car">'+
      '<div class="vh-row"><strong>차량 '+(i+1)+'</strong>'+btn("remove","삭제",' aria-label="차량 '+(i+1)+' 삭제"')+'</div>'+
      '<div class="vh-grid">'+select("kind","차종",types,car.kind)+select("model",typeLabel,models,car.model)+'</div>'+
      '<div class="vh-row">'+btn("search",looking?"검색 닫기":"차량명 검색",' aria-expanded="'+looking+'"')+
      '<span class="mini">가상 번호 '+car.number+'</span>'+btn("plate","번호 변경")+'</div>'+
      (looking?'<div class="vh-search"><label class="field">차량명 · 차종 · 배기량<input data-car-search data-delivery="'+plan.delivery+'" data-index="'+i+'" data-leg="'+leg+'" type="search" autocomplete="off" maxlength="28" placeholder="예) 아이오닉 5, 봉고3, 125cc" aria-controls="'+id+'"></label><div id="'+id+'" class="vh-results">'+results("",leg,i,plan.delivery)+'</div></div>':"")+
      (car.kind==="bike"?'<p class="mini">등록증의 배기량을 확인하세요. 차량명 검색에서 125cc처럼 입력하면 해당 구간을 찾을 수 있습니다. '+official("p406","바이크 선적 안내")+'</p>':
        '<div class="vh-grid">'+(car.kind==="ev"?"":
        select("electric","동력원",[[0,"내연기관"],[2,"하이브리드"],[1,"전기차"]],car.hybrid?2:Number(car.electric)))+
        (cargo(car)?select("load","적재 상태",loads,car.load):"")+
        select("height","차량 높이 · 적재물 포함",[["regular","2.2m 이하"],["tall","2.2m 초과"]],car.tall?"tall":"regular")+'</div>')+
      (cargo(car)?cargoNote(car):"")+
      (car.kind==="camper"?'<p class="mini">전장은 차량 전체 길이입니다. 카라반과 특수 개조 차량은 선사에 문의하세요. '+official("p101","캠핑카 요금표")+'</p>':"")+
      '<div class="mini">선적 분류 · '+group+(car.hybrid?" (하이브리드는 미전기차)":"")+'</div>'+
      '<div class="vh-row"><span class="mini">차량 '+(i+1)+' 예시 요금</span><strong>'+(issue?"계산 제외":money(fee(car,plan)))+'</strong></div></div>';
  }
  function cycleBill(p){
    const charges=[
      ["일반 자전거",p.bikes,3000,"대"],["전기자전거",p.eBikes,3000,"대"],
      ["캐리어",p.carrier,2000,"개"],["트레일러 장착 자전거",p.trailers,5000,"대"],["전동킥보드",p.scooter,3000,"대"]
    ].filter(x=>x[1]);
    if(!charges.length)return "";
    const sum=charges.reduce((a,[,n,f])=>a+n*f,0);
    return '<div class="cycle-bill">'+charges.map(([name,n,f,u])=>'<div class="kv"><span>'+name+' '+n+u+' × '+money(f)+'</span><strong>'+money(n*f)+'</strong></div>').join('')+
      '<div class="kv"><span>선적료 예시 · 한 구간</span><strong>'+money(sum)+'</strong></div></div>';
  }
  function render(s,t){
    const plan=init(s,t),{cars}=plan;
    const {btn,select}=control(t.leg,-1);
    const qty=(key,label,n,limit,unit="대")=>select(key,label,Array.from({length:Math.max(limit,n)+1},(_,i)=>[i,i+unit]),n);
    const atLimit=cars.length>=capacity(t);
    const error=validate(s,t);
    const delivery=plan.delivery?select("handoff","탁송 방법",handoffs,plan.handoff)+
      (plan.handoff==="door"?'<p class="mini">예시 운송비 65,000원 추가. 실제 견적은 차종과 지역에 따라 달라집니다. <a href="https://www.seaferry.co.kr/counter.php" target="_blank" rel="noopener">제주고속 탁송 안내</a></p>':
        '<p class="mini">'+esc(t.from)+'항에서 맡기고 '+esc(t.to)+'항에서 인수합니다. 하역사와 일정 조율 후 차량 검수와 접수가 필요합니다. '+official("p403","탁송 절차")+'</p>'):"";
    const walkChoice=!cars.length&&s.service==="car"?'<div class="vh-row">'+
      (s.trip==="round"?btn("walk",plan.walk?"이 편만 차량 없이 탑승 · 선택됨":"이 편만 차량 없이 탑승",' aria-pressed="'+!!plan.walk+'"'):"")+
      '<button type="button" class="btn" data-act="remove-car">'+(s.trip==="round"?"왕복 모두 여객만 선택":"여객만 선택")+'</button></div>':"";
    const carsUI=plan.kind?inventory(t,cars)+
      delivery+cars.map((car,i)=>carEditor(plan,t.leg,car,i,t)).join("")+walkChoice+
      btn("add",atLimit?"추가 선적 공간 없음":"＋ 차량 추가",atLimit?" disabled":"")+
      '<details class="vh-guide"><summary>차량 선적 전 확인 사항'+(plan.checked?" · 확인함":"")+'</summary>'+
      '<p class="mini">차량 종류와 전기차 여부를 확인하세요. 일요일과 공휴일은 할증이 적용될 수 있습니다. 출항 전 선적 장소와 마감 시각은 '+official("p402","선박별 차량 안내")+'에서 확인하세요.</p>'+
      btn("check",plan.checked?"확인 취소":"확인 및 동의 · 모의",' aria-pressed="'+plan.checked+'"')+'</details>':"";
    const biketotal=plan.bikes+plan.eBikes+plan.scooter+plan.trailers;
    const bicycleUI=plan.delivery?"":'<details class="vh-bikes" id="cycles-'+t.leg+'"'+(biketotal||s.service==="bicycle"?" open":"")+'><summary>'+gap(s,t)+' 자전거 · 전동킥보드'+(biketotal?"　"+biketotal+"대":"")+'</summary>'+
      '<div class="vh-grid">'+qty("bikes","일반 자전거",plan.bikes,50)+qty("eBikes","전기자전거",plan.eBikes,50)+
      qty("carrier","캐리어 추가",plan.carrier,plan.bikes+plan.eBikes,"개")+qty("trailers","트레일러 장착 자전거",plan.trailers,50)+qty("scooter","전동킥보드",plan.scooter,50)+'</div>'+
      cycleBill(plan)+'<p class="mini">트레일러 장착 자전거는 한 대로 셉니다. 캐리어는 일반·전기자전거에만 추가하세요. '+official("p407","자전거 선적 안내")+'</p></details>';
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
    if(act==="add" && p.kind){
      const car=vehicle(p.kind,++p.serial);
      if(catalog[p.kind][2][s.vehicleModel])car.model=count(s.vehicleModel);
      if(cargo(car)&&s.vehicleLoad==="loaded")car.load="loaded";
      p.cars.push(car);
      p.walk=false;
    }
    if(act==="walk"&&s.service==="car"&&s.trip==="round"&&!p.cars.length)p.walk=!p.walk;
    if(act==="remove" && car)p.cars.splice(i,1);
    if(act==="plate" && car)car.number=++p.serial;
    if(act==="handoff")p.handoff=v;
    if(["bikes","scooter","carrier","eBikes","trailers"].includes(act)){
      p[act]=count(v);
      p.carrier=Math.min(p.carrier,p.bikes+p.eBikes);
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
      if(act==="electric"&&car.kind!=="ev"&&car.kind!=="bike"){
        car.electric=v==="1";
        car.hybrid=v==="2";
      }
      if(act==="height")car.tall=v==="tall";
      if(act==="load")car.load=v;
    }
    p.checked=false;
  }
  globalThis.Vehicles={cycleBill,init,render,handle,summary,lines,validate,availability,inventory,modelsFor,loads,handoffs};
})();
