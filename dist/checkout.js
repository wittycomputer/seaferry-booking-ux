(() => {
  "use strict";
  const samples = ["바다","하늘","파도","여울","산호","햇살","단비","윤슬","노을","은하","모래","별빛"];
  const names = count => Array.from({length:Math.max(samples.length,count || 0)}, (_,i) =>
    "가상 " + (samples[i] || "승객 " + (i+1)));
  const kinds = {adult:"성인",child:"소아",infant:"유아"};
  const options = {
    phone:["010-****-0001","010-****-0002","010-****-0003"],
    origin:["전남","서울","부산","대구","인천","광주","대전","울산","세종","경기","강원","충북","충남","전북","경북","경남","제주"],
    memo:["","승하선 시 이동 지원이 필요합니다.","유아차를 가지고 탑승합니다.","자전거 선적 장소를 안내받고 싶습니다.","차량 인수 시간 확인을 부탁드립니다."],
    payment:["card","bank"],cardType:["개인","법인"],
    card:["바다카드 · 0001","파도카드 · 0002","여울카드 · 0003"],
    months:[0,2,3,6,9,12]
  };
  const delivery = s => s.service === "delivery";
  const hasPet = s => Ferry.petCount(s,"O")>0||Ferry.petCount(s,"R")>0;
  const slots = s => delivery(s) ? [] : Object.keys(kinds).flatMap(type =>
    Array.from({length:s[type] || 0}, (_,i)=>({type,id:type+i,label:kinds[type]+" "+(i+1)})));
  // 가상 승객은 연령 구분과 순번을 키로 사용해 왕복, 인원 변경 시에도 같은 슬롯에 유지한다.
  function state(s) {
    const c = s.checkout ||= {};
    for(const [key,list] of Object.entries(options)) if(!list.includes(c[key])) c[key]=list[0];
    const rows=slots(s), pool=names(rows.length+3);
    c.people ||= {};
    const taken = new Set();
    for(const {id} of rows) {
      const n=c.people[id];
      if(!pool.includes(n)||taken.has(n)) delete c.people[id];
      else taken.add(n);
    }
    for(const {id} of rows) if(!c.people[id]) {
      c.people[id]=pool.find(n=>!taken.has(n));
      taken.add(c.people[id]);
    }
    if(!pool.includes(c.representative)) c.representative=c.people.adult0 || pool[0];
    return {c,rows,pool};
  }
  function profile(s,entry,pool) {
    const {id,type}=entry, name=s.checkout.people[id], n=pool.indexOf(name);
    const date=new Date(s.out || Date.now());
    const fare=s.fare?.[id];
    const year=date.getUTCFullYear();
    const age=({senior:69,student:16,military:21,twelve:12})[fare] ||
      (type==="child"?6+n%5:26+n%30);
    const months=type==="infant"?3+n%6:fare==="free"?15+n%6:age*12+3;
    const birth=new Date(Date.UTC(year,date.getUTCMonth()-months,3+n%23)).toISOString().slice(0,10);
    return {id,type,name,birth,gender:n%2?"남":"여",nationality:n%5===4?"일본":"대한민국"};
  }
  // 모든 선택지는 위의 고정 예시만 사용하며 실제 개인정보 입력란은 제공하지 않는다.
  const select = (key,label,list,current,format=v=>v) =>
    `<label class="field">${label}<select data-check="${key}">${list.map(v =>
      `<option value="${v}" ${current===v?"selected":""}>${format(v)}</option>`
    ).join("")}</select></label>`;
  const toggle = (key,list,current) => `<div class="co-toggle">${list.map(([value,label]) =>
    `<button type="button" class="choice" data-check="${key}" value="${value}" aria-pressed="${value===current}">${label}</button>`
  ).join("")}</div>`;
  const check = (key,label,on) => `<label class="co-check"><input type="checkbox" data-check="${key}" ${on?"checked":""}><span>${label}</span></label>`;
  function render(s) {
    const {c,rows,pool}=state(s);
    const used=new Set(rows.map(row=>c.people[row.id]));
    const free=pool.filter(n=>!used.has(n));
    const roster = c.deferred ? [] : rows.map(entry => {
      const p=profile(s,entry,pool);
      return `<div class="co-person">${select("name-"+p.id,entry.label,[p.name,...free],p.name)}
        <p class="mini">${p.birth} · ${p.gender} · ${p.nationality}</p></div>`;
    });
    const passengers=delivery(s)?'<p class="mini">차량만 보내는 탁송은 승선자 명단이 필요 없습니다.</p>':
      `<section id="roster"><h3>승선자 명단 · ${rows.length}명</h3>
        ${toggle("roster",[["now","명단 입력"],["later","명단 미입력"]],c.deferred?"later":"now")}
        ${c.deferred ? '<p class="notice">승선 전 예약 조회에서 유아를 포함한 전원의 명단을 입력해 주세요.</p>' :
          `<p class="mini">가상 승객을 자동으로 채웠습니다. 이름을 눌러 다른 프로필로 바꿀 수 있습니다.</p>
          <div class="co-grid">${roster.join("")}</div>
          ${s.infant?'<p class="mini">유아도 승선자 명단에 따로 등록됩니다.</p>':""}`}
      </section>`;
    const payment = c.payment==="bank" ?
      '<p class="notice">예약 완료 화면에 표시되는 기한까지 모의 입금을 마쳐야 예약이 확정됩니다. 실제 송금은 필요 없습니다.</p>' :
      `${toggle("cardType",[["개인","개인카드"],["법인","법인카드"]],c.cardType)}
       <div class="co-grid">${select("card","가상 카드",options.card,c.card)}
       ${select("months","할부 기간",options.months,c.months,n=>n?n+"개월":"일시불")}</div>`;
    return `<div class="checkout">
      <section id="contact"><h3>예약자 정보</h3>
        <p class="mini">모든 정보는 가상 예시입니다. 실명과 실제 연락처는 받지 않습니다.</p>
        <div class="co-grid">${select("representative","대표자명",pool,c.representative)}
          ${select("phone","휴대폰 번호",options.phone,c.phone)}
          ${select("origin","출발 시도",options.origin,c.origin)}</div>
        ${select("memo","특이사항 · "+c.memo.length+"/40자",options.memo,c.memo,v=>v||"없음")}
        ${c.memo?'<p class="mini">'+c.memo+'</p>':""}
        ${hasPet(s)?'<p class="mini">반려동물 · 가는 편 '+Ferry.petCount(s,"O")+'마리'+(s.trip==="round"?' · 오는 편 '+Ferry.petCount(s,"R")+'마리':'')+'</p>':""}
      </section>
      ${passengers}
      <section id="payment"><h3>결제 수단</h3>
        ${toggle("payment",[["card","카드 결제"],["bank","가상계좌"]],c.payment)}
        ${payment}
      </section>
      <section id="consent"><h3>필수 확인 사항</h3>
        ${check("agreeAll","전체 동의",c.agreeRefund && (!hasPet(s)||c.agreePet))}
        ${!hasPet(s)?"":check("agreePet","반려동물은 일반 객실에 동반할 수 없으며, 승선 시 전용 케이지가 필요함을 확인했습니다.",c.agreePet)}
        ${check("agreeRefund","취소 시점에 따라 수수료가 달라지는 환불 규정에 동의합니다.",c.agreeRefund)}
        <div class="co-links"><a href="https://www.seaferry.co.kr/bbs/board.php?bo_table=b505" target="_blank" rel="noopener">선박별 여객운송약관</a>
        <a href="https://www.seaferry.co.kr/noticepage.php?noticegubn=1" target="_blank" rel="noopener">승선 안내와 환불 규정</a></div>
      </section>
    </div>`;
  }
  function handle(s,el) {
    const {c,rows,pool}=state(s);
    const key=el.dataset.check, value=el.value;
    if(key==="agreeAll"){
      c.agreeRefund=el.checked;
      if(hasPet(s))c.agreePet=el.checked;
    } else if(key==="agreeRefund"||key==="agreePet") c[key]=el.checked;
    else if(key==="roster") c.deferred=value==="later";
    else if(key==="representative" && pool.includes(value)) c.representative=value;
    else if(key.startsWith("name-") && pool.includes(value)){
      const id=key.slice(5);
      if(rows.some(row=>row.id===id)&&!rows.some(row=>row.id!==id&&c.people[row.id]===value)) c.people[id]=value;
    } else if(Object.hasOwn(options,key)){
      const v=key==="months"?Number(value):value;
      if(options[key].includes(v))c[key]=v;
    }
    if(typeof document!=="undefined" && document.activeElement===el){
      queueMicrotask(()=>Array.from(document.querySelectorAll(".checkout [data-check]"))
        .find(x=>x.dataset.check===key&&x.value===value)?.focus({preventScroll:true}));
    }
  }
  function validate(s) {
    const {c,rows}=state(s);
    if(!delivery(s)&&!rows.length) return "여정 조건에서 승선 인원을 확인해 주세요.";
    if(hasPet(s)&&!c.agreePet) return "반려동물의 일반 객실 이용 제한을 확인해 주세요.";
    if(!c.agreeRefund) return "취소 및 환불 규정에 동의해 주세요.";
    return "";
  }
  function data(s) {
    const {c,rows,pool}=state(s), deferred=!delivery(s)&&!!c.deferred;
    return {
      representative:c.representative, phone:c.phone, origin:c.origin, memo:c.memo,
      passengers:deferred?[]:rows.map(p=>profile(s,p,pool)), deferred,
      payment:c.payment, ...(c.payment==="card"?{card:c.card,cardType:c.cardType,months:c.months}:{}),
      agreePet:hasPet(s)&&!!c.agreePet, agreeRefund:!!c.agreeRefund
    };
  }
  globalThis.Checkout={render,validate,data,handle,names};
})();
