(() => {
  "use strict";
  const labels = {list:"명단 입력", card:"카드 결제", receipt:"카드 영수증", tax:"세금계산서 요청", delay:"결항확인서"};
  const official = {
    list:"https://seaferry.seaferry.co.kr:8282/reservation/reservation06.asp",
    card:"https://seaferry.seaferry.co.kr:8282/reservation/reservation05.asp",
    receipt:"https://seaferry.seaferry.co.kr:8080/reservation/reservation07.asp",
    tax:"https://www.seaferry.co.kr/bbs/content.php?co_id=p205",
    delay:"https://www.seaferry.co.kr/can_m/"
  };
  const names = ["가상 바다","가상 하늘","가상 파도","가상 여울","가상 산호","가상 햇살","가상 단비","가상 윤슬","가상 노을","가상 은하","가상 모래","가상 별빛"];
  const companies = ["가상기업 바다","가상기업 여울"];
  const cache = new Map();
  const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const money = n => Number(n).toLocaleString("ko-KR")+"원";
  const sum = (items,field) => items.reduce((n,x)=>n+Number(x[field]||0),0);
  const row = (label,value) => '<div class="af-row"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';
  const note = msg => '<p class="af-message" role="status">'+esc(msg)+'</p>';
  const button = (action,label,main=false) => '<button type="button" class="btn'+(main?' primary':'')+'" data-after="'+action+'">'+esc(label)+'</button>';
  const bar = (...buttons) => '<div class="af-actions">'+buttons.join("")+'</div>';
  const sample = '<p class="af-caption">체험용 예시입니다. 증빙으로 사용할 수 없습니다.</p>';
  const print = () => bar(button("print","예시 인쇄"));
  const read = key => {
    if(cache.has(key))return cache.get(key);
    try { return JSON.parse(localStorage.getItem(key)) ?? {}; }
    catch { return cache.get(key) ?? {}; }
  };
  const store = (key,value) => {
    try { localStorage.setItem(key,JSON.stringify(value)); cache.delete(key); return true; }
    catch { cache.set(key,value); return false; }
  };
  // Round trips share passenger slots. Keep a slot if either leg is still active.
  function passengers(b) {
    const unique = new Map();
    for(const line of b.lines) {
      if(!line.active || !["adult","child","infant"].includes(line.type)) continue;
      const id = line.id.replace(/^[OR]-/,"");
      if(!unique.has(id))unique.set(id,{id,label:line.label.split(" · ")[0],legs:[]});
      unique.get(id).legs.push(line.leg==="O"?"가는 편":"오는 편");
    }
    return Array.from(unique.values());
  }
  const rosterKey = b => "ferry-after-roster-v1-"+b.id;
  const paidKey = b => "ferry-after-pay-v1-"+b.id;
  const taxKey = b => "ferry-after-tax-v1-"+b.id;
  const bank = b => b.payment==="bank";
  function cardDescription(b) {
    const details=b.checkout||b;
    const type=["개인","법인"].includes(details.cardType)?details.cardType:"체험용";
    return type+" 카드 · "+(Number(details.months)>0?Number(details.months)+"개월 할부":"일시불");
  }
  function readRoster(b) {
    const details=b.checkout||b;
    const entered=Array.isArray(details.passengers)&&!details.deferred?details.passengers:[];
    return {...Object.fromEntries(entered.map(p=>[p.id,p.name])),...read(rosterKey(b))};
  }
  const editable = b => b.status!=="cancelled" && b.policy!=="operator" && passengers(b).length>0;
  const canIssue = b => b.policy==="operator";
  const savedName = (roster,id) => names.includes(roster[id])||/^가상 승객 \d+$/.test(roster[id])?roster[id]:"";
  const complete = b => {
    const roster=readRoster(b);
    return passengers(b).every(p=>savedName(roster,p.id));
  };
  let current;
  function render(b) {
    current=b;
    if(!b||b.paid===false)return "";
    const hints = {
      list:!editable(b)?"입력 대상 없음":complete(b)?"저장됨 · 수정":"승객 "+passengers(b).length+"명",
      card:bank(b)?"계좌이체 완료":b.receipts.length?"취소 내역 포함":"결제 완료",
      receipt:bank(b)?"카드 내역 없음":"조회 · 인쇄",tax:"대상 확인",delay:canIssue(b)?"조회 · 인쇄":"결항 내역 없음"
    };
    return '<section class="card af-menu" aria-label="예약 후 서비스"><h2>예약 후 서비스</h2>'+
      '<p class="mini">모의 체험으로 실제 결제나 서류 발급은 이루어지지 않습니다.</p>'+
      '<div class="af-buttons">'+Object.keys(labels).map(key=>
        '<button type="button" data-after="'+key+'" aria-haspopup="dialog"><strong>'+labels[key]+'</strong><span>'+hints[key]+'</span></button>'
      ).join("")+'</div></section>';
  }
  function receipt(b) {
    if(bank(b))return note("계좌이체로 결제한 예약입니다. 카드 영수증은 제공되지 않습니다.")+
      row("입금액",money(sum(b.lines,"amount")))+bar(button("tax","세금계산서 신청 조건 보기"));
    const original=sum(b.lines,"amount"), fees=sum(b.receipts,"fee");
    const processed=sum(b.receipts.filter(x=>x.status==="환불 완료"),"net");
    const pending=sum(b.receipts,"net")-processed;
    return row("예약번호",b.id)+row("결제 수단",cardDescription(b))+row("최초 승인액",money(original))+
      (b.receipts.length?row("환불 완료",money(processed))+row("환불 처리 중",money(pending))+row("취소 공제금",money(fees)):"")+
      '<div class="af-total">'+row(pending?"환불 후 예상 부담액":"최종 부담액",money(original-processed-pending))+'</div>'+
      (fees?'<p class="mini">취소 공제금이 부담액에 포함되어 있습니다.</p>':"")+sample+print();
  }
  function confirmation(b) {
    if(!canIssue(b))return note("선사 결항 내역이 없습니다. 결항확인서는 ‘선사 결항’ 시나리오에서 확인할 수 있습니다.");
    return row("예약번호",b.id)+row("운항 상태","선사 결항")+
      b.selection.map(t=>'<div class="af-trip"><strong>'+esc(t.from)+' → '+esc(t.to)+'</strong><p>'+esc(t.ship)+' · '+esc(t.day)+' '+esc(t.time)+'</p></div>').join("")+sample+print();
  }
  function openService(b,view,trigger) {
    const dlg=document.createElement("dialog");
    dlg.className="af-dialog";
    dlg.setAttribute("aria-labelledby","af-title");
    dlg.setAttribute("aria-describedby","af-context");
    document.body.append(dlg);
    const people=passengers(b);
    const roster=readRoster(b);
    const choices=names.concat(Array.from({length:Math.max(0,people.length+1-names.length)},(_,i)=>"가상 승객 "+(names.length+i+1)));
    const draft=people.map(p=>savedName(roster,p.id));
    let company=0;
    function rosterView() {
      if(!editable(b))return note("이 예약에는 명단을 입력할 승객이 없습니다.");
      return '<p>가상 승객을 선택하세요. 명단은 이 브라우저에만 저장됩니다.</p>'+
        bar(button("fill","가상 승객 자동 채우기"))+
        people.map((p,i)=>'<div class="af-person"><div><strong>'+esc(p.label)+'</strong><span class="mini">'+(p.legs.length>1?"왕복":p.legs[0])+'</span></div>'+
          '<span>'+esc(draft[i]||"미입력")+'</span><button class="btn" type="button" data-after="swap" data-index="'+i+'" aria-label="'+esc(p.label)+' 가상 승객 '+(draft[i]?"변경":"선택")+'">'+(draft[i]?"변경":"선택")+'</button></div>').join("")+
        '<p class="mini">변경을 누를 때마다 다른 가상 승객이 표시됩니다.</p>'+
        bar(button("save","명단 저장",true));
    }
    function payExample() {
      const paid=read(paidKey(b)).paid===true;
      return note(paid?"별도 예시의 카드 결제가 끝났습니다. 이 예시는 다시 결제할 수 없습니다.":"현재 예약과 별개인 미결제 예시입니다.")+row("예시 번호","PAY-"+b.id)+
        row("여정","목포 → 제주 · 성인 1명")+row("결제 수단","체험용 카드 · 일시불")+row("예시 운임",money(36500))+
        (paid?row("처리 결과","모의 결제 완료")+sample+print():
          bar(button("card","돌아가기"),button("pay","36,500원 모의 결제",true)));
    }
    function taxExample() {
      const previous=read(taxKey(b)).company;
      const done=companies.includes(previous);
      return note("현재 예약과 별개인 신청 가능 예시입니다.")+row("예시 번호","TAX-"+b.id)+
        row("예약 조건","직접 예약 · 이용 완료")+row("결제 수단","계좌이체")+row("사업자",done?previous:companies[company])+
        (done?row("상태","모의 요청 완료")+'<p class="mini">신청 내역은 이 브라우저에만 남습니다. 선사에 전송되지 않습니다.</p>':
          bar(button("company","가상 사업자 변경"),button("request","모의 요청하기",true)));
    }
    function content() {
      switch(view) {
        case "list":return rosterView();
        case "card":return note(bank(b)?"계좌이체가 완료되어 카드로 다시 결제할 수 없습니다.":"이미 결제된 예약입니다. 추가 결제 없이 카드 영수증에서 내역을 확인하세요.")+
          row(bank(b)?"입금액":"최초 승인액",money(sum(b.lines,"amount")))+
          bar(bank(b)?"":button("receipt","카드 영수증 보기",true),button("unpaid",read(paidKey(b)).paid?"별도 예시 영수증 보기":"미결제 예시 체험"));
        case "unpaid":return payExample();
        case "receipt":return receipt(b);
        case "tax":return note(!bank(b)?"이 예약은 카드 결제 건입니다. 카드 영수증을 이용해 주세요.":
          b.status==="cancelled"||canIssue(b)?"취소 또는 결항된 항차는 신청 대상에서 제외됩니다.":
          b.provider==="agency"?"여행사를 통한 예약은 해당 여행사에 문의하세요.":"계좌이체가 확인되었습니다. 승선 후 이용이 완료되면 세금계산서를 요청할 수 있습니다.")+
          '<p>선사에 직접 예약하고 계좌이체로 결제한 뒤 이용을 마친 경우, 공식 사이트에서 신청 조건을 확인하세요.</p>'+
          bar(bank(b)?"":button("receipt","카드 영수증 보기"),button("eligible",read(taxKey(b)).company?"별도 예시 요청 내역":"신청 가능 예시 체험",true));
        case "eligible":return taxExample();
        case "delay":return confirmation(b);
      }
    }
    function update(message="") {
      const group=view==="unpaid"?(read(paidKey(b)).paid?"receipt":"card"):view==="eligible"?"tax":view;
      const title=labels[group];
      dlg.innerHTML='<div class="af-head"><h2 id="af-title" tabindex="-1">'+title+'</h2>'+button("close","닫기")+'</div>'+
        '<p id="af-context">모의 체험 · '+(view==="unpaid"||view==="eligible"?"별도 예시":esc(b.id))+'</p>'+
        (message?note(message):"")+content()+
        '<div class="af-official">실제 이용은 <a href="'+official[group]+'" target="_blank" rel="noopener noreferrer">씨월드고속훼리 공식 '+labels[group]+' 페이지</a>에서 진행하세요.</div>';
    }
    dlg.addEventListener("click",event=>{
      const hit=event.target.closest("button[data-after]");
      if(!hit)return;
      const action=hit.dataset.after;
      const oldView=view;
      let msg="";
      switch(action) {
        case "close":dlg.close();return;
        case "print":window.print();return;
        case "fill":
          draft.forEach((name,i)=>{if(!name)draft[i]=choices.find(n=>!draft.includes(n));});
          break;
        case "swap": {
          const i=Number(hit.dataset.index);
          const first=choices.indexOf(draft[i])+1;
          draft[i]=choices.slice(first).concat(choices.slice(0,first)).find(n=>!draft.includes(n));
          break;
        }
        case "save": {
          if(!editable(b))return;
          if(!draft.every(Boolean))msg="비어 있는 승객을 모두 선택해 주세요.";
          else {
            const values=Object.fromEntries(people.map((p,i)=>[p.id,draft[i]]));
            const saved=store(rosterKey(b),values);
            msg=saved?"승객 "+people.length+"명의 명단을 이 브라우저에 저장했습니다.":"저장 공간이 부족해 이번 화면에서만 유지됩니다.";
            trigger.querySelector("span").textContent="저장됨 · 수정";
          }
          break;
        }
        case "pay":
          if(view!=="unpaid")return;
          if(read(paidKey(b)).paid)break;
          store(paidKey(b),{paid:true});break;
        case "company":company=(company+1)%companies.length;break;
        case "request":
          if(view!=="eligible")return;
          if(read(taxKey(b)).company)break;
          store(taxKey(b),{company:companies[company]});break;
        case "receipt":case "card":case "unpaid":case "eligible":case "tax":view=action;break;
        default:return;
      }
      update(msg);
      const next=action==="swap"?dlg.querySelector('[data-index="'+hit.dataset.index+'"]'):
        (oldView===view&&!msg?dlg.querySelector('[data-after="'+action+'"]'):null);
      (next||dlg.querySelector("h2")).focus({preventScroll:true});
      if(!next)dlg.scrollTop=0;
    });
    dlg.addEventListener("close",()=>{dlg.remove();trigger.focus({preventScroll:true});},{once:true});
    update();
    dlg.showModal();
    dlg.querySelector("h2").focus({preventScroll:true});
  }
  document.addEventListener("click",event=>{
    const button=event.target.closest(".af-menu button[data-after]");
    if(button&&current&&!document.querySelector(".af-dialog[open]"))openService(current,button.dataset.after,button);
  });
  window.AfterBooking={render};
})();
