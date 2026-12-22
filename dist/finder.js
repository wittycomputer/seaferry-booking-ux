(() => {
"use strict";
const $=id=>document.getElementById(id);
const makeKey=s=>String(s).normalize("NFKC").toLowerCase().replace(/ii/g,"2").replace(/[\s·&()\/\-_.]/g,"");
const synonyms={
 eco:"일반실 일반석 다인실 경제석 이코노미",suite:"스위트 스윗 스위트룸 스위트실",bed:"다인실 침대칸 스탠다드",familyBed:"패밀리B 침대 가족실",familyFloor:"패밀리A 온돌 가족실",vip:"브이아이피",petBed:"펫스탠다드 펫침대",accessible:"장애인 교통약자 배리어프리",kids:"어린이 키즈존",bakery:"카페 빵집 파리바게트 파리바게뜨 파바",store:"편의점 세븐일레븐 매점",pub:"맥주 술집",info:"인포메이션 안내소 안내데스크 로비",restaurant:"식당 레스토랑 음식점",atm:"ATM 현금인출기",lift:"엘리베이터 승강기",nursing:"아기 수유실",karaoke:"노래방 코인노래방",terrace:"갑판 전망 데크",play:"오락",games:"오락실 게임장",escalator:"에스컬레이터",foodCourt:"푸드코트 식당",agora:"분수 아고라",women:"여성화장실 여자화장실",men:"남성화장실 남자화장실",accessibleToilet:"장애인 화장실 교통약자",petPlay:"반려동물 강아지",books:"도서관",cinema:"극장 영화관",photoBooth:"사진 네컷",medical:"의료 응급실",massage:"안마기 마사지"};
const short={familyFloor:"패밀리 A",familyBed:"패밀리 B",bed:"다인침대",petBed:"펫 침대",bakery:"베이커리",store:"편의점",accessibleToilet:"장애인 화장실",goods:"굿즈샵",atm:"ATM",restaurant:"레스토랑",petPlay:"펫 플레이룸",vipLounge:"VIP 라운지",ramenLounge:"라면 라운지",ramen:"라면 매장",panorama:"파노라마석",womenShower:"여자 샤워실",menShower:"남자 샤워실",accessible:"배리어프리",suiteInside:"스위트 IN",suiteTwin:"트윈",toilets:"화장실"};
const list=(s,m)=>m==="rooms"?Fleet[s].rooms:Amenities[s];
const num=p=>p.number&&p.number!=="VIP"?p.number+"호":"";
const label=(s,p)=>{const item=list(s,p.mode)[p.index];return short[item.id]||item.name;};
let catalog;
function all(){
 if(catalog)return catalog;
 catalog=[];
 for(const ship of Object.keys(Fleet))for(const mode of ["rooms","amenities"])list(ship,mode).forEach((item,index)=>{
   const detail=DeckView.info(ship,mode,index,0);
   detail.all.forEach((p,which)=>{
     const name=item.name,number=num(p),floor=p.floor?p.floor+"층":"",type=mode==="rooms"?"객실":"편의시설";
     const words=makeKey([Fleet[ship].name,number,name,short[item.id]||"",synonyms[item.id]||"",floor,type,item.pet?"펫 반려동물":"",item.cap&&item.unit!=="인"?item.cap+"인실":""].join(" "));
     catalog.push({ship,mode,index,which,name,number,floor,words,type,site:detail.place});
   });
 });
 return catalog;
}
function init(modal,go){
 const input=$("place-input"),panel=$("search-results"),search=$("voy-search"),links=$("near-labels"),wire=$("near-wires"),strip=$("near-list"),route=$("voy-guide");
 let ship="q1",hits=[],cursor=-1,shown=[],info=null,buttons=[],enabled=true,selection;
 function closeResults(){panel.hidden=true;input.setAttribute("aria-expanded","false");cursor=-1;}
 function select(m){
  if(!m)return;
  closeResults();input.value="";input.blur();go(m);modal.scrollTop=0;
 }
 function results(){
  const query=input.value.trim().slice(0,55),parts=query.split(/\s+/).map(makeKey).filter(Boolean);
  cursor=-1;
  if(!parts.length){
    panel.innerHTML='<div class="find-help">객실 번호 또는 장소 이름을 입력하세요</div><div class="find-examples">'+['701호','펫 스탠다드','VIP 라운지','편의점','엘리베이터','푸드코트','화장실'].map(x=>'<button type="button" data-query="'+x+'">'+x+'</button>').join("")+'</div>';hits=[];
  }else{
    const full=makeKey(query),seen=new Set(),hasNumber=/\d{2}/.test(query);
    hits=all().filter(x=>parts.every(q=>x.words.includes(q)||q.replace(/호실$/,"호")===x.number)).map(x=>{
      const score=(x.ship===ship?28:0)+(x.number&&(full===x.number||full+"호"===x.number)?160:0)+(makeKey(x.name)===full?60:makeKey(x.name).startsWith(full)?26:0)+(x.site.includes("안내도")?4:0);
      return {...x,score};
    }).sort((a,b)=>b.score-a.score).filter(x=>{
      const key=[x.ship,x.mode,x.index,x.floor,hasNumber?x.which:""].join("-");
      if(seen.has(key))return false;seen.add(key);return true;
    });
    panel.innerHTML=hits.length?hits.slice(0,32).map((x,i)=>'<button type="button" data-result="'+i+'"><strong>'+esc(x.name)+' '+esc(x.number)+'</strong><small>'+esc([Fleet[x.ship].name,x.floor,x.site.includes("미확인")?"배치 예시":x.type].filter(Boolean).join(" · "))+'</small></button>').join(""):'<div class="find-help">일치하는 장소가 없습니다. 다른 이름이나 호수를 입력해 주세요.</div>';
  }
  input.setAttribute("aria-expanded","true");panel.hidden=false;
 }
 input.addEventListener("focus",results);input.addEventListener("input",results);
 input.addEventListener("keydown",e=>{
  if(e.isComposing)return;
  if(e.key==="Escape"&&!panel.hidden){e.preventDefault();e.stopPropagation();closeResults();input.blur();return;}
  if(e.key==="Enter"){e.preventDefault();if(panel.hidden)results();select(hits[cursor<0?0:cursor]);return;}
  const limit=Math.min(hits.length,32);
  if(limit&&(e.key==="ArrowDown"||e.key==="ArrowUp")){
    e.preventDefault();cursor=(cursor+(e.key==="ArrowDown"?1:-1)+limit)%limit;
    [...panel.querySelectorAll("[data-result]")].forEach((b,i)=>{b.classList.toggle("focused",cursor===i);if(cursor===i)b.scrollIntoView({block:"nearest"});});
  }
 });
 search.addEventListener("submit",e=>{e.preventDefault();if(panel.hidden)results();if(hits.length)select(hits[Math.max(0,cursor)]);else input.focus();});
 panel.addEventListener("click",e=>{
   const example=e.target.closest("[data-query]"),hit=e.target.closest("[data-result]");
   if(example){input.value=example.dataset.query;results();select(hits[0]);}
   if(hit)select(hits[+hit.dataset.result]);
 });
 modal.addEventListener("pointerdown",e=>{if(!search.contains(e.target))closeResults();});
 modal.addEventListener("focusin",e=>{if(!search.contains(e.target))closeResults();});
 modal.addEventListener("close",()=>{closeResults();input.value="";});
 function choose(e){
  const button=e.target.closest("[data-near]");
  if(button)select({...shown[+button.dataset.near],ship});
 }
 links.addEventListener("click",choose);strip.addEventListener("click",choose);
 function update(current,view,details,mode,index){
  ship=current;info=details;selection={mode,index};
  closeResults();input.value="";enabled=true;
  route.hidden=view!=="map";
  links.hidden=route.hidden;wire.style.display=route.hidden?"none":"block";
  links.replaceChildren();strip.replaceChildren();wire.replaceChildren();
  if(route.hidden)return;
  const p=info.p;
  const sorted=info.marks.filter(m=>!m.selected).map(m=>({...m,dist:Math.hypot((m.x-p.x)*10,(m.z-p.z)*3.32)})).sort((a,b)=>a.dist-b.dist);
  const types=new Set(),unique=[],extras=[];
  for(const m of sorted){
    const key=m.mode+"-"+m.index;
    if(types.has(key)){if(m.active&&m.number)extras.push(m);continue;}
    types.add(key);unique.push(m);
  }
  shown=unique.concat(extras).slice(0,8);
  const around=["plan","nearby"].includes(p.truth)?"주변":p.truth==="demo"?"예시 배치":"주변 예시";
  route.hidden=!shown.length;
  if(!shown.length)return;
  const describe=m=>[label(ship,m),num(m)].filter(Boolean).join(" ");
  $("near-toggle").textContent=around+" 표시";
  $("near-toggle").setAttribute("aria-pressed","true");
  strip.innerHTML=shown.map((m,i)=>'<button type="button" data-near="'+i+'">'+esc(describe(m))+'</button>').join("");
  strip.scrollLeft=0;
  links.innerHTML=shown.map((m,i)=>'<button type="button" data-near="'+i+'" class="'+(m.mode==="rooms"?"cabin-tag":"facility-tag")+'" aria-label="'+esc(describe(m))+' 위치 보기">'+esc(m.number&&m.active?num(m):label(ship,m))+'</button>').join("");
  buttons=[...links.children];
 }
 $("near-toggle").addEventListener("click",()=>{
  enabled=!enabled;links.hidden=!enabled;wire.style.display=enabled?"block":"none";$("near-toggle").setAttribute("aria-pressed",String(enabled));
  if(enabled&&lastProjection)project(...lastProjection);
 });
 let lastProjection;
 function project(camera,w,h){
   lastProjection=[camera,w,h];
   if(!enabled||route.hidden||!shown.length)return;
   const small=w<470,slot=small?3:5;
   const occupied=[];
   const pad=5;
   for(const n of [$("voy-pin"),$("voy-label"),$("voy-window").querySelector(".voy-tools")]){
     if(n.hidden||n.style.visibility==="hidden")continue;
     const cx=n.offsetLeft-(n.id==="voy-pin"||n.classList.contains("voy-tools")?n.offsetWidth/2:0),cy=n.offsetTop-(n.id==="voy-pin"?n.offsetHeight:0);
     occupied.push([cx-3,cy-4,cx+n.offsetWidth+3,cy+n.offsetHeight+4]);
   }
   const overlaps=(x,y,bw,bh)=>occupied.some(([l,t,r,b])=>x<r&&x+bw>l&&y<b&&y+bh>t);
   let paths="",used=0;
   const sizes=buttons.map(b=>[b.offsetWidth,b.offsetHeight]);
   for(let i=0;i<shown.length;i++){
     const m=shown[i],node=buttons[i],v=new THREE.Vector3((m.x-.5)*10,1.01,(m.z-.5)*3.32).project(camera);
     const x=(v.x+1)*w/2,y=(1-v.y)*h/2;
     const [bw,bh]=sizes[i];
     node.style.visibility="hidden";
     if(x<0||x>w||y<0||y>h||used>=slot)continue;
     const order=x<w/2?[-1,1]:[1,-1],side=y>h*.47?1:-1;
     const candidates=[];
     for(let dir of [side,-side])for(let dy of [small?39:54,small?69:95,small?103:131]){
       for(const dx of [0,order[0]*(bw*.5+17),order[1]*(bw*.5+17),order[0]*(bw+39),order[1]*(bw+39),order[0]*(bw+84)]){
         const left=Math.max(pad,Math.min(w-bw-pad,x+dx-bw/2));
         const top=y+dir*dy-bh*.5;
         if(top<pad||top+bh>h-pad||overlaps(left,top,bw,bh))continue;
         const rx=left+bw/2,ry=top+bh/2;
         // Prefer a clear leader line, especially when a landmark sits beside the cabin pin.
         const blocked=occupied.some(([l,t,r,b])=>{
           const ax=(l-x)/(rx-x||.00001),bx=(r-x)/(rx-x||.00001);
           const ay=(t-y)/(ry-y||.00001),by=(b-y)/(ry-y||.00001);
           return Math.max(.06,Math.min(ax,bx),Math.min(ay,by))<Math.min(1,Math.max(ax,bx),Math.max(ay,by));
         });
         const cost=Math.abs(rx-x)*.85+Math.abs(ry-y)+((dir===side)?0:18)+((ry>h*.37&&ry<h*.61)?25:0)+(blocked?100:0);
         candidates.push({left,top,rx,ry,cost});
       }
     }
     const best=candidates.sort((a,b)=>a.cost-b.cost)[0];if(!best)continue;
     const {left,top,rx,ry}=best;
     occupied.push([left-6,top-5,left+bw+6,top+bh+5]);
     occupied.push([x-7,y-7,x+7,y+7]);
     node.style.transform="translate("+Math.round(left)+"px,"+Math.round(top)+"px)";
     node.style.visibility="visible";
     const color=m.mode==="rooms"?"#194e69":"#006957";
     paths+='<path d="M'+x+' '+y+' L'+rx+' '+ry+'" stroke="#ffffffde" stroke-width="3.6"/><path d="M'+x+' '+y+' L'+rx+' '+ry+'" stroke="'+color+'" stroke-width="1.4"/><circle cx="'+x+'" cy="'+y+'" r="3.5" stroke="white" stroke-width="1.4" fill="'+color+'"/>';
     used++;
   }
   wire.innerHTML=paths;
 }
 return {project,update};
}
globalThis.PlaceFinder={init};
})();
