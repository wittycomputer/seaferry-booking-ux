(()=>{
"use strict";
const $=id=>document.getElementById(id);
const modal=document.createElement("dialog");
modal.id="voyage";modal.setAttribute("aria-labelledby","voy-title");
modal.innerHTML=`<div class="voy-body">
 <div class="voy-top"><div><div class="voy-brand"><span class="voy-dot"></span>선박 3D 투어</div><h2 id="voy-title"></h2></div><button class="voy-x" aria-label="투어 닫기" data-v="close">×</button></div>
 <form id="voy-search" role="search" autocomplete="off">
 <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg>
 <input id="place-input" type="search" placeholder="객실 번호·시설명 검색" maxlength="55" aria-label="선박, 객실 번호, 시설명 검색" aria-controls="search-results" aria-expanded="false" enterkeyhint="search">
 <button type="submit">검색</button><div id="search-results" hidden></div></form>
 <div class="voy-ships" id="voy-ships"></div>
 <div class="voy-content">
  <section class="voy-left"><div id="voy-views"></div>
   <div id="voy-window"><canvas id="voy-canvas" tabindex="0" aria-label="3D 공간 모형. 드래그 또는 방향키로 회전하고 두 손가락으로 확대할 수 있습니다."></canvas>
    <svg aria-hidden="true" id="near-wires"></svg><div id="near-labels" hidden></div><div id="voy-photos" hidden></div><button id="voy-pin" data-v="inside" hidden></button><span class="voy-label" id="voy-label"></span><div class="voy-tools">
     <button aria-label="이전 공간" data-v="prev">‹</button><button data-v="minus" aria-label="축소">−</button><button data-v="home">원래 시점</button><button data-v="plus" aria-label="확대">＋</button><button aria-label="다음 공간" data-v="next">›</button>
    </div><div id="voy-error" hidden></div>
   </div>
   <div id="voy-guide" hidden><button type="button" aria-pressed="true" id="near-toggle">주변 표시</button><div id="near-list"></div></div>
   <div class="voy-caption" aria-live="polite"><span id="voy-name"></span><span class="voy-price" id="voy-price"></span></div>
   <p id="voy-note"></p>
   <div id="voy-locations" hidden></div>
   <div class="voy-foot"><span id="voy-help">드래그 회전 · 체험용 모형</span><div class="voy-references"><a target="_blank" rel="noopener noreferrer" id="official-vr" hidden>공식 VR</a><a target="_blank" rel="noopener" id="voy-real">선사 사진</a></div></div>
  </section>
  <aside class="voy-options"><div id="voy-tabs"></div><div id="voy-list"></div></aside>
 </div></div>`;
document.body.append(modal);
let view="inside",which=0,loc,anchor,meshes=[],startPoint,ship="q1",mode="rooms",index=0,scene,camera,renderer,kit,base,group,loading,frame,sw,dirty=true;
const canvas=$("voy-canvas"),stage=$("voy-window"),pts=new Map();
let az=.51,el=.57,scale=1,angle=0,azStart=0,begin=0;
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const data=()=>mode==="rooms"?Fleet[ship].rooms:Amenities[ship];
const btn=(act,label,value,selected)=>'<button type="button" data-v="'+act+'" data-val="'+value+'" aria-pressed="'+selected+'">'+label+'</button>';
const loadScript=file=>new Promise((resolve,reject)=>{const el=document.createElement("script");el.src=file;el.onload=resolve;el.onerror=reject;document.head.append(el);});
const finder=PlaceFinder.init(modal,place=>{
 ship=place.ship;mode=place.mode;index=place.index;which=place.which;view="map";setList();if(scene)build();
});
let slide=0;
function photographs(){
 const item=data()[index],collection=globalThis.VoyPhotos?.[ship]?.[mode]?.[item.id]||[];
 const urls=Array.isArray(collection)?collection:[collection];
 const vr=globalThis.VoyVR?.[ship]?.[mode]?.[item.id];
 const box=$("voy-photos");box.hidden=view!=="photo";box.replaceChildren();
 const link=$("official-vr"),tour=vr||({q1:"https://seaferry.co.kr/vr2/vr1/index.html",q2:"https://seaferry.co.kr/vr/vr1/index.html",sm:"https://seaferry.co.kr/vr3/vr1/index.html"})[ship];
 link.hidden=!tour;if(tour){link.href=tour;link.textContent=vr?"장소 VR":"선박 VR";}
 if(view!=="photo")return;
 slide=slide%Math.max(urls.length,1);
 const url=urls[slide];
 function unavailable(failed){
   box.innerHTML='<div class="photo-missing"><strong>'+esc(item.name)+'</strong><p>'+(failed?"사진을 불러오지 못했습니다. 선사 페이지에서 확인해 주세요.":"이 장소와 일치하는 공개 사진을 확인하지 못했습니다.")+'</p><div class="photo-links">'+(tour?external(tour,vr?"이 장소의 공식 VR":"선사 VR"):"")+external(Fleet[ship].url,"선사 안내")+'<button type="button" data-v="inside">3D로 보기</button></div></div>';
 }
 if(!url){unavailable(false);return;}
 const image=new Image();
 image.alt=Fleet[ship].name+" "+item.name+" 선사 사진";image.referrerPolicy="no-referrer";image.decoding="async";
 box.innerHTML='<div class="photo-loading">사진을 불러오고 있습니다</div><a rel="noopener noreferrer" target="_blank" class="photograph" aria-label="원본 사진 새 창에서 열기"></a><div class="photo-caption"><span>ⓒ 씨월드고속훼리 · '+(mode==="rooms"?"객실 유형 사진":"시설 사진")+'</span><span>'+(urls.length>1?(slide+1)+' / '+urls.length:'원본 보기')+'</span></div>';
 const photo=box.querySelector(".photograph");photo.href=url;photo.append(image);
 if(urls.length>1)box.insertAdjacentHTML("beforeend",'<button class="photo-prev" data-v="previous-photo" aria-label="이전 사진">‹</button><button class="photo-next" data-v="next-photo" aria-label="다음 사진">›</button>');
 image.onload=()=>{if(image.isConnected)box.querySelector(".photo-loading")?.remove();};
 image.onerror=()=>{if(image.isConnected)unavailable(true);};
 image.src=url;
}
async function open(vessel,id,initialView,initialMode="rooms",point=0){
 view=initialView||"inside";which=point;
 ship=vessel;mode=initialMode;index=Math.max(0,data().findIndex(x=>x.id===id));
 if(!modal.open)modal.showModal();
 document.body.classList.add("in-tour");modal.scrollTop=0;
 setList();
 if(!scene){
  $("voy-error").hidden=false;$("voy-error").textContent="3D 공간을 준비하고 있습니다";
  try{
   if(!loading)loading=loadScript("three.min.js").then(()=>Promise.all([loadScript("cabin-model.js"),loadScript("spaces.js"),loadScript("exterior.js")]));
   await loading;
   if(!scene)setup();
   $("voy-error").hidden=true;
  }catch(e){loading=null;console.error(e);$("voy-error").textContent="모형을 불러오지 못했습니다. 창을 닫고 다시 열거나 아래 선사 사진을 확인하세요.";return;}
 }
 if(modal.open)build();
}
function setList(){
 const item=data()[index];
 // Keep a single entry for the whole tour, including searches and deck changes.
 if(history.state?.ferryTour){
   history.replaceState({...history.state,ferryTour:[ship,item.id,view,mode,which]},"");
 }
 $("voy-title").textContent=Fleet[ship].name;
 $("voy-ships").innerHTML=Object.entries(Fleet).map(([id,x])=>btn("ship",x.name,id,id===ship)).join("");
 $("voy-tabs").innerHTML=btn("mode","객실·좌석 "+Fleet[ship].rooms.length,"rooms",mode==="rooms")+btn("mode","편의시설 "+Amenities[ship].length,"amenities",mode==="amenities");
 $("voy-list").innerHTML=data().map((x,i)=>btn("item",'<span>'+esc(x.name)+'</span>'+(x.cap?'<small>'+(x.unit==="인"?"1인":x.cap+"인")+'</small>':x.floor?'<small>'+x.floor+'층</small>':''),i,i===index)).join("");
 const active=$("voy-list").querySelector('[aria-pressed=true]');
 $("voy-label").textContent=(mode==="rooms"?"객실·좌석":"편의시설")+"  "+(index+1)+" / "+data().length;
 $("voy-name").textContent=item.name;
 $("voy-price").textContent=item.cap?(item.exclusive?"단체 문의":"예시 "+item.fee.toLocaleString("ko-KR")+"원 / "+(item.unit==="인"?"1인":item.cap+"인 "+item.unit)):"";
 $("voy-note").textContent=item.note;
 loc=DeckView.info(ship,mode,index,which);
 $("voy-views").innerHTML=[["outside","선박 전체"],["map","3D 지도"],["inside","실내 3D"],["photo","실제 사진"]].map(([key,label])=>btn("view",label,key,view===key)).join("");
 stage.dataset.view=view;finder.update(ship,view,loc,mode,index);slide=0;photographs();
 $("voy-help").textContent=view==="photo"?"선사 공개 자료 · 촬영 시점 기준":"드래그 회전 · 체험용 모형";
 $("voy-pin").hidden=true;$("voy-label").style.visibility="visible";
 $("voy-real").textContent=view==="photo"?"선사 안내":view==="inside"?"선사 사진":["nearby","plan"].includes(loc.p.truth)?"선사 안내도":["zone","vr"].includes(loc.p.truth)?"공식 VR":"선사 자료";
 $("voy-real").href=(view==="inside"||view==="photo")?Fleet[ship].url:loc.origin;
 $("voy-locations").hidden=view==="inside"||view==="photo";
 $("voy-locations").innerHTML="";
 if(view!=="inside"&&view!=="photo"){
   $("voy-label").textContent=loc.place;
   $("voy-price").textContent=(loc.p.floor?loc.p.floor+"층 · ":"")+(loc.p.number||loc.p.marker?"도면상 위치":"설명용 위치");
   if(loc.p.truth==="vr")$("voy-price").textContent=(loc.p.floor?loc.p.floor+"층 · ":"")+"구역 예시";
   if(loc.p.truth==="nearby")$("voy-price").textContent=loc.p.floor+"층 · "+loc.p.landmark;
   $("voy-note").textContent=view==="outside"&&loc.p.truth==="plan"?"핀으로 위치를 확인하고 3D 지도에서 주변을 살펴보세요.":loc.hint;
   $("voy-pin").textContent=loc.title;
   $("voy-pin").title="내부 보기";$("voy-pin").setAttribute("aria-label",loc.title+" 내부 보기");
   if(loc.all.length>1)$("voy-locations").innerHTML='<label>위치 확인 <select id="voy-number" aria-label="객실 번호 또는 지점">'+loc.labels.map((x,j)=>'<option value="'+j+'" '+(j===which?"selected":"")+'>'+esc(x)+'</option>').join("")+'</select></label>';
   if(ship==="q1")$("voy-locations").innerHTML+='<div class="voy-floors">'+[5,6,7].map(f=>btn("floor",f+"층",f,f===loc.p.floor)).join("")+'</div>';
 }
 if(active){
   const list=$("voy-list");
   if(active.offsetTop<list.scrollTop||active.offsetTop+active.offsetHeight>list.scrollTop+list.clientHeight){
     list.scrollTop=Math.max(0,active.offsetTop-Math.max(0,(list.clientHeight-active.offsetHeight)*.4));
   }
 }
 
}
modal.addEventListener("click",e=>{
 const hit=e.target.closest("[data-v]");
 if(!hit)return;
 const {v,val}=hit.dataset;
 if(v==="previous-photo"||v==="next-photo"){const n=globalThis.VoyPhotos?.[ship]?.[mode]?.[data()[index].id]?.length||1;slide=(slide+n+(v==="next-photo"?1:-1))%n;photographs();return;}
 if(v==="close")return dismiss();
 if(v==="plus"||v==="minus"){scale=clamp(scale*(v==="plus"?1.2:1/1.2),.72,2.6);return paint();}
 if(v==="home"){reset();return paint();}
 if(v==="view")view=val;
 if(v==="inside")view="inside";
 if(v==="floor"){mode=val==="5"?"amenities":"rooms";index=val==="7"?Fleet[ship].rooms.findIndex(r=>r.id==="suite"):0;view="map";}
 if(!["inside","view"].includes(v))which=0;
 if(v==="ship"){ship=val;index=0;}
 if(v==="mode"){mode=val;index=0;}
 if(v==="item")index=Number(val);
 if(v==="next"||v==="prev")index=(index+data().length+(v==="next"?1:-1))%data().length;
 setList();
 if(scene)build();
 if(["ship","mode","item"].includes(v))modal.querySelector('[data-v="'+v+'"][aria-pressed=true]')?.focus({preventScroll:true});
});
const tourLinks={"#tour":["suite","outside"],"#map":["suite","map"],"#pet":["petBed","map"],"#suite":["suite","inside"],"#pet-room":["petBed","inside"]};
let returning=false;
document.addEventListener("click",e=>{
 const hit=e.target.closest("[data-tour]");
 if(!hit||modal.open||returning)return;
 const target=[hit.dataset.tour,hit.dataset.room,hit.dataset.view];
 // Use the current URL, so the booking form and its scroll position stay intact.
 history.pushState({...history.state,ferryTour:target},"");
 open(...target);
});
function dismiss(){
 if(returning)return;
 if(history.state?.ferryTour&&history.length>1){
   returning=true;
   history.back();
 }else modal.close();
}
modal.addEventListener("cancel",e=>{
 if(e.cancelable){e.preventDefault();dismiss();}
});
modal.addEventListener("close",()=>{
 if(modal.open)return;
 document.body.classList.remove("in-tour");pts.clear();$("voy-photos").replaceChildren();cancelAnimationFrame(frame);
 // Some mobile browsers dismiss a native dialog without a cancelable event.
 if(history.state?.ferryTour&&!returning){
   if(history.length>1)dismiss();
   else history.replaceState(null,"",tourLinks[location.hash]?"#book":location.href);
 }
});
function syncTour(initial=false){
 returning=false;
 const current=history.state?.ferryTour;
 if(current){
   if(!modal.open||initial)open(...current);
   return;
 }
 const dest=tourLinks[location.hash];
 if(!dest){if(modal.open)modal.close();return;}
 const target=["q1",...dest],entry={...history.state,ferryTour:target};
 if(initial){
   // A shared link has no booking entry underneath it yet. Keep the shared URL.
   const url=location.href;
   history.replaceState(history.state,"","#book");
   history.pushState(entry,"",url);
 }else{
   // A same-page hash navigation already added an entry.
   history.replaceState(entry,"");
 }
 open(...target);
}
window.addEventListener("popstate",()=>syncTour());
window.addEventListener("hashchange",()=>syncTour());
queueMicrotask(()=>syncTour(true));
function reset(){scale=1;az=view==="inside"?.51:view==="map"?-.22:-.49;el=view==="inside"?.57:view==="map"?.92:.315;begin=0;}
function setup(){
 const T=THREE;
 scene=new T.Scene();
 camera=new T.OrthographicCamera(-5,5,4,-4,.01,100);
 const context=canvas.getContext("webgl2",{alpha:true,antialias:true})||canvas.getContext("webgl",{alpha:true,antialias:true});
 if(context){
  renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
 }else sw=canvas.getContext("2d");
 scene.add(new T.HemisphereLight(0xfff9f0,0xb9ced8,1.83));
 const sunlight=new T.DirectionalLight(0xfff2d7,2.25);sunlight.position.set(5,9,5);
 sunlight.castShadow=true;sunlight.shadow.mapSize.set(1024,1024);
 Object.assign(sunlight.shadow.camera,{left:-6.3,right:6.3,top:6.3,bottom:-6.3,near:.2,far:28});
 sunlight.shadow.bias=-.0003;sunlight.shadow.normalBias=.014;scene.add(sunlight);
 const fill=new T.DirectionalLight(0xb4eaff,1.07);fill.position.set(-5,4,-4);scene.add(fill);
 new ResizeObserver(()=>{dirty=true;paint();}).observe(stage);
}
function clear(){
 if(!group)return;
 const mats=new Set(),geos=new Set();
 group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)[].concat(o.material).forEach(m=>mats.add(m));});
 for(const m of mats){m.map?.dispose();m.dispose();}
 for(const g of geos)g.dispose();
 scene.remove(group);
}
function build(){
 cancelAnimationFrame(frame);
 if(view==="photo"){anchor=null;return;}
 clear();
 group=new THREE.Group();scene.add(group);kit=makeKit();
 const item=data()[index];
 anchor=null;meshes=[];
 if(view==="inside"){
  roomFrame(item);
  if(mode==="rooms")buildCabin(kit,ship,item);else buildSpace(kit,ship,item);
  if(renderer)globalThis.FerryFinish?.apply(group,ship,item,kit);
 }else{
  if(view==="map")meshes=DeckView.makeDeck(kit,loc);
  else buildExterior(kit,ship);
  anchor=DeckView.highlight(kit,loc,view==="outside");
 }
 group.traverse(o=>{if(o.isMesh&&!o.userData.noShadows&&!o.material?.map){o.receiveShadow=true;o.castShadow=true;}});
 reset();dirty=true;
 if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&!sw)begin=performance.now();
 paint();
}
function makeKit(){
 const T=THREE,geos=new Map(),mats=new Map();
 function material(c){
  if(c?.isMaterial)return c;
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.77}));
  return mats.get(c);
 }
 function put(g,c,x,y,z,a=0){
  const o=new T.Mesh(g,material(c));o.position.set(x,y,z);o.rotation.y=a;group.add(o);return o;
 }
 function cached(k,make){if(!geos.has(k))geos.set(k,make());return geos.get(k);}
 function box(x,y,z,w,h,d,c,r=.04,a=0){
  r=sw?0:Math.min(r,w*.47,h*.47,d*.47);
  const g=cached([w,h,d,r].join(":"),()=>{
   const n=r>.005?4:1,G=new T.BoxGeometry(w,h,d,n,n,n);
   if(n===1)return G;
   const b=G.attributes.position,N=G.attributes.normal;
   for(let i=0;i<b.count;i++){
    const p=new T.Vector3().fromBufferAttribute(b,i);
    const v=new T.Vector3(...[p.x,p.y,p.z].map((v,j)=>{const half=[w,h,d][j]/2;return clamp(v===0?0:Math.sign(v)*(Math.abs(v)===half?half:half-r),-half+r,half-r);}));
    const normal=new T.Vector3(p.x,p.y,p.z);
    ["x","y","z"].forEach((k,j)=>{if(Math.abs(normal[k])<[w,h,d][j]*.49)normal[k]=v[k];});
    normal.sub(v).normalize();v.addScaledVector(normal,r);b.setXYZ(i,v.x,v.y,v.z);N.setXYZ(i,normal.x,normal.y,normal.z);
   } return G;
  });
  return put(g,c,x,y,z,a);
 }
 function cyl(x,y,z,r,b,h,c){return put(cached("c"+[r,b,h],()=>new T.CylinderGeometry(r,b,h,sw?10:24)),c,x,y,z);}
 function ball(x,y,z,w,h,d,c){const o=put(cached("ball",()=>new T.SphereGeometry(1,sw?8:20,sw?5:12)),c,x,y,z);o.scale.set(w,h,d);return o;}
 return {software:!!sw,box,cyl,ball,group:o=>group.add(o)};
}
function roomFrame(item){
 const {box:b,cyl:c}=kit;
 const deck=item.kind==="deck"||item.id==="petGarden";
 const tile=["toilet","shower"].includes(item.kind);
 b(0,-.25,0,8.24,.48,6.23,0x12455c,.13);
 b(0,-.07,0,8.21,.09,6.21,0xffce82,.035);
 for(let i=0;i<19;i++)b(0,-.03,(i-9)*.316,8.02,.06,.311,tile?0xb7d3d9:[0xe9cba4,0xf3d8b4,0xeacba7,0xf1cfab][i%4],.006);
 if(deck){
   for(let j=0;j<17;j++)c(-4+j*.5,.52,-2.9,.034,.034,1.04,0xf7fffb);
   for(let j=0;j<12;j++)c(-3.95,.52,-2.9+j*.5,.034,.034,1.04,0xf7fffb);
   for(let h of [.4,.7,1.04]){
     b(0,h,-2.9,8.1,.07,.09,0xfdf7e8);b(-3.95,h,0,.09,.07,5.86,0xfdf7e8);
   }return;
 }
 const wall=({q1:0xf7ecda,q2:0xdfece9,qm:0xf7e6d5,sm:0xe9f0f4})[ship];
 for(const side of [false,true]){
  const W=side?6.15:8.15;
  const panel=(x,y,z,w,h,d,col,r=.02)=>side?b(-4+z,y,x,d,h,w,col,r):b(x,y,-3+z,w,h,d,col,r);
  panel(0,1.56,0,W,3.14,.15,wall);panel(0,.13,.1,W,.22,.083,0xa77a58);
  panel(0,3.11,0,W+.04,.115,.225,0x1e5469);
  panel(0,2.95,.09,W,.04,.055,0xffce88);
  if(tile||item.kind==="cinema"||item.kind==="karaoke"||item.id==="suiteInside")continue;
  const width=side?2.3:3.6;
  panel(0,2.05,.1,width+.21,1.42,.12,0x305064,.06);
  panel(0,2.05,.17,width,1.24,.06,0x9ddffe);
  panel(0,1.82,.21,width,.75,.022,0x40b1c6);
  panel(0,1.65,.23,width,.4,.01,0x1386a7);
  for(const sign of [-1,1])for(let i=0;i<3;i++)panel(sign*width*(.12+.09*i),1.58+i*.17,.25,.25,.025,.012,0xc3f4f5);
  panel(0,2.05,.26,.08,1.24,.072,0xfff4e6);
  panel(0,1.38,.18,width+.25,.09,.31,0xfff6e8);
 }
}
function software(w,h){
 const T=THREE,faces=[];
 camera.updateMatrixWorld();scene.updateMatrixWorld();
 const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 group.traverse(o=>{
   if(!o.isMesh||o.userData.water||!o.visible)return;
   const g=o.geometry,p=g.attributes.position,idx=g.index?.array;
   const mat=new T.Matrix4().multiplyMatrices(vp,o.matrixWorld);
   const a=Array.from({length:p.count},(_,i)=>new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(mat));
   for(let i=0;i<(idx?idx.length:p.count);i+=3){
    const [A,B,C]=[0,1,2].map(k=>a[idx?idx[i+k]:i+k]);
    if((B.x-A.x)*(C.y-A.y)<=(C.x-A.x)*(B.y-A.y))continue;
    const n=new T.Vector3().fromBufferAttribute(g.attributes.normal,idx?idx[i]:i).transformDirection(o.matrixWorld);
    const col=(o.material.color||new T.Color()).clone().multiplyScalar(.72+.28*n.y+.1*n.x);
    faces.push({z:A.z+B.z+C.z,poly:[A,B,C],color:col.getStyle()});
   }
 });
 sw.clearRect(0,0,w,h);
 for(const f of faces.sort((a,b)=>b.z-a.z)){
   sw.beginPath();f.poly.forEach((p,i)=>sw[i?"lineTo":"moveTo"]((1+p.x)*w*.5,(1-p.y)*h*.5));sw.closePath();
   sw.fillStyle=sw.strokeStyle=f.color;sw.lineWidth=.6;sw.fill();sw.stroke();
 }
}
function paint(){
 if(!scene||!modal.open||view==="photo")return;
 cancelAnimationFrame(frame);
 frame=requestAnimationFrame(()=>{
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  if(dirty){if(renderer)renderer.setSize(w,h,false);else{canvas.width=w;canvas.height=h;}dirty=false;}
  const intro=begin?Math.max(0,1-(performance.now()-begin)/550)**3:0;
  const a=az+intro*.32;
  const half=(view==="inside"?Math.max(5.23,6.1*h/w):Math.max(3.7,5.65*h/w))/scale*(1+.035*intro);
  Object.assign(camera,{top:half,bottom:-half,left:-half*w/h,right:half*w/h});
  camera.updateProjectionMatrix();
  const follow=anchor?clamp(1-1/scale,0,.75):0,cx=anchor?anchor.x*follow:0,cz=anchor?anchor.z*follow:0,cy=view==="inside"?1.15:view==="map"?.29:.63;
  camera.position.set(cx+Math.sin(a)*Math.cos(el)*18,cy+Math.sin(el)*18,cz+Math.cos(a)*Math.cos(el)*18);
  camera.lookAt(cx,cy,cz);
  if(anchor){
    camera.updateMatrixWorld();
    const screen=anchor.clone().project(camera),pin=$("voy-pin");
    pin.hidden=false;pin.style.left=clamp((screen.x+1)*.5*w,pin.offsetWidth/2+4,w-pin.offsetWidth/2-4)+"px";
    const ty=clamp((1-screen.y)*.5*h-5,pin.offsetHeight+10,h-60);
    pin.style.top=ty+"px";
    const label=$("voy-label");
    label.style.visibility=ty-pin.offsetHeight<label.offsetHeight+13&&pin.offsetLeft-pin.offsetWidth*.5<label.offsetWidth+15?"hidden":"visible";
  }
  if(view==="map")finder.project(camera,w,h);
  if(renderer)renderer.render(scene,camera);else software(w,h);
  if(intro>0)paint();
 });
}
function zoom(f){scale=clamp(scale*f,.72,2.6);paint();}
function turn(x,y){begin=0;az+=x;el=clamp(el+y,.1,1.52);paint();}
canvas.addEventListener("wheel",e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015));},{passive:false});
$("voy-locations").addEventListener("change",e=>{if(e.target.id==="voy-number"){which=Number(e.target.value);setList();build();}});
canvas.addEventListener("pointerup",e=>{
 if(!startPoint||pts.size!==1||Math.hypot(e.clientX-startPoint.x,e.clientY-startPoint.y)>6||view!=="map"||!meshes.length)return;
 const ray=new THREE.Raycaster(),r=canvas.getBoundingClientRect();
 ray.setFromCamera(new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,1-((e.clientY-r.top)/r.height)*2),camera);
 const picked=ray.intersectObjects(meshes,false)[0]?.object.userData.location;
 if(!picked)return;
 if(picked.selected)view="inside";
 else{mode=picked.mode;index=picked.index;which=picked.which;}
 setList();build();
});
canvas.addEventListener("pointerdown",e=>{startPoint=pts.size===0?{x:e.clientX,y:e.clientY}:null;canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,e);});
const dist=()=>{const [a,b]=[...pts.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);};
canvas.addEventListener("pointermove",e=>{
 const prev=pts.get(e.pointerId);if(!prev)return;
 const old=pts.size===2?dist():0;
 pts.set(e.pointerId,e);
 if(old>1)zoom(dist()/old);else if(pts.size===1)turn((prev.clientX-e.clientX)*.009,(e.clientY-prev.clientY)*.008);
});
for(const name of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(name,e=>pts.delete(e.pointerId));
canvas.addEventListener("keydown",e=>{
 const keys={ArrowLeft:[.15,0],ArrowRight:[-.15,0],ArrowUp:[0,.14],ArrowDown:[0,-.14]};
 if(keys[e.key]){e.preventDefault();turn(...keys[e.key]);}
 if(e.key==="+"||e.key==="=")zoom(1.2);if(e.key==="-")zoom(.83);
});
})();
