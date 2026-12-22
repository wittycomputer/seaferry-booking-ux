(()=>{
"use strict";
const q2={eco:[[5,.49,.22,"512"],[5,.49,.78,"513"],[6,.18,.25,"650"]],bed:[[6,.34,.25,"644"],[5,.16,.26,"501"],[5,.27,.26,"510"]],familyBed:[[6,.50,.25,"634"]],familyFloor:[[6,.62,.77,"617"]],petSuite:[[6,.49,.77,"607"]],suite:[[6,.716,.23,"625"]],suiteTwin:[[6,.72,.77,"628"]],vip:[[6,.82,.51,"VIP"]],petBed:[[5,.16,.74,"514"],[5,.28,.74,"515"]],accessible:[[5,.66,.25,"500"]],petEco:[[5,.66,.76]]};
const qm={eco:[.29,.56],chair:[.44,.55],premiumChair:[.6,.52],suite:[.39,.19],suiteInside:[.75,.5],familyFloor:[.13,.26],familyBed:[.13,.74],vip:[.79,.8],panorama:[.79,.19],petChair:[.49,.82],petSuite:[.34,.82],petMbti:[.63,.82],petVip:[.62,.19]};
const sm={eco:[.48,.5],standard:[.14,.5],ocean:[.45,.18],business:[.74,.2],familyFour:[.65,.5],familySix:[.79,.5],petBusiness:[.26,.78],petPremiumSmall:[.51,.79],petPremiumLarge:[.76,.79]};
const items=(ship,mode)=>mode==="rooms"?Fleet[ship].rooms:Amenities[ship];
function spots(ship,mode,i){
 const item=items(ship,mode)[i],id=item.id,space=mode==="amenities";
 if(ship==="q1"&&DeckQ1[mode][id])return DeckQ1[mode][id].map(p=>({truth:"plan",...p}));
 if(!space&&ship==="q2")return q2[id].map(([floor,x,z,number])=>({floor:id==="petEco"?null:floor,x,z,w:.096,d:.34,number,truth:id==="petEco"?"demo":"vr"}));
 const list=ship==="q1"?items(ship,mode).filter(x=>!DeckQ1[mode][x.id]):items(ship,mode);
 const index=list.findIndex(x=>x.id===id),cols=Math.ceil(list.length/(list.length>7?3:2));
 if(ship==="sm"&&(!space||id==="bakery")){const [x,z]=space?[.37,.38]:sm[id];return [{floor:null,x,z,w:.115,d:.21,truth:"zone"}];}
 const pos= !space ? ({qm,sm})[ship]?.[id] : null;
 const x=pos?.[0]??(.1+(index%cols+.5)*.77/cols),z=pos?.[1]??(.22+.28*Math.floor(index/cols));
 return [{floor:item.floor||null,x,z,w:space?.61/cols:.115,d:.22,truth:"demo"}];
}
function info(ship,mode,index,which){
 const item=items(ship,mode)[index],all=spots(ship,mode,index),p=all[which]||all[0],f=p.floor;
 const marks=[];
 for(const type of ["rooms","amenities"])items(ship,type).forEach((it,i)=>spots(ship,type,i).forEach((point,j)=>{
  if(point.floor!==f||(!f&&mode!==type))return;
  marks.push({...point,mode:type,index:i,which:j,id:it.id,active:type===mode&&i===index,selected:type===mode&&i===index&&j===which});
 }));
 const number=x=>x.number?(x.number==="VIP"?"VIP":x.number+"호"):"";
 if(p.truth==="nearby")return {p,marks,all,labels:[f+"층 · "+p.landmark],
   place:"객실 안내와 층별도 대조",title:f+"층 펫 스탠다드",origin:DeckQ1.url,
   hint:"배 앞쪽 펫 플레이룸 바로 옆입니다. 핀은 대략적인 위치이며 호수는 승선권에서 확인하세요."};
 const place=p.truth==="zone"?"여객 갑판 · 구역 예시":p.truth==="plan"?"선사 안내도 기준":p.truth==="vr"?"선사 VR 참고 · 좌표 예시":"배치 예시 · 위치 미확인";
 const origin=p.truth==="zone"?"https://seaferry.co.kr/vr3/vr1/index.html":p.truth==="plan"?DeckQ1.url:p.truth==="vr"?"https://seaferry.co.kr/vr/vr1/index.html":Fleet[ship].url;
 const title=(f?f+"층 ":"")+(number(p)||item.name);
 const hint=p.truth==="zone"?(({standard:"선미 쪽 스탠다드석",eco:"중앙 베이커리 근처 이코노미석",ocean:"바다를 향한 창가 오션뷰",business:"선수 방향 창가 비즈니스석",bakery:"중앙 이코노미 구역 베이커리",familyFour:"선수 방향 중앙 테이블석",familySix:"선수 방향 중앙 테이블석"})[item.id]||"반려동물 동반 좌석")+" · 실제 좌석은 승선권 확인":p.truth==="plan"?(p.marker?"시설 표식 기준이며 면적은 예시입니다.":"주황색은 같은 등급이며 핀은 선택한 위치입니다."):(p.truth==="vr"?("표시된 층과 호수는 촬영 당시 기준입니다."):"위치를 설명하기 위한 모형입니다. 승선 후 안내도를 확인하세요.");
 return {p,marks,place,title,origin,hint,all,labels:all.map((pt,i)=>(pt.floor?pt.floor+"층 · ":"")+(number(pt)||item.name+" "+(i+1)))};
}
function makeDeck(kit,details){
 const {box:b,cyl:c,software}=kit,T=THREE,meshes=[];
 const navy=0x18394c,steel=0x37607d,teal=0x256b79,glass=0x77c5db,wood=0xa36e47,
       oak=0xd7a470,ivory=0xfff8e3,white=0xf7fcfc,coral=0xe44725,orange=0xff9147,leaf=0x48916c;
 // Batch static parts by colour. Keeping one material per mesh also supports the canvas fallback.
 const unit=new T.BoxGeometry(),pos=unit.attributes.position.array,norm=unit.attributes.normal.array;
 const batches=new Map();
 function part(x,y,z,w,h,d,color,a=0){
   if(Math.min(w,h,d)<=0)return;
   if(!batches.has(color))batches.set(color,{p:[],n:[],i:[]});
   const {p,n,i}=batches.get(color),offset=p.length/3,co=Math.cos(a),si=Math.sin(a);
   for(let j=0;j<pos.length;j+=3){
     const u=pos[j]*w,v=pos[j+2]*d;
     p.push(x+u*co-v*si,y+pos[j+1]*h,z+v*co+u*si);
     n.push(norm[j]*co-norm[j+2]*si,norm[j+1],norm[j+2]*co+norm[j]*si);
   }
   for(const k of unit.index.array)i.push(k+offset);
 }
 function stripe(x1,z1,x2,z2,y,w,h,color){
   const dx=x2-x1,dz=z2-z1;
   const length=Math.hypot(dx,dz),n=software?Math.max(1,Math.ceil(length/.22)):1;
   for(let i=0;i<n;i++)part(x1+dx*(i+.5)/n,y,z1+dz*(i+.5)/n,length/n+.004,h,w,color,Math.atan2(dz,dx));
 }
 const shape=new T.Shape();
 shape.moveTo(-4.14,-1.66);shape.lineTo(3.26,-1.66);shape.bezierCurveTo(3.9,-1.66,4.76,-.75,5,0);shape.bezierCurveTo(4.76,.75,3.9,1.66,3.26,1.66);shape.lineTo(-4.14,1.66);shape.quadraticCurveTo(-5,1.66,-5,.6);shape.lineTo(-5,-.6);shape.quadraticCurveTo(-5,-1.66,-4.14,-1.66);
 const profile=shape.getPoints(9);
 function layer(y,h,color,s){
  // The canvas path paints triangles by depth. A single cap spanning the ship would
  // occlude distant cabins, so only the shell is needed below the individual planks.
  if(software){
    const points=[];
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1],b=profile[j],steps=Math.ceil(a.distanceTo(b)/.35);
      for(let k=0;k<steps;k++){
        const start=a.clone().lerp(b,k/steps).multiplyScalar(s),end=a.clone().lerp(b,(k+1)/steps).multiplyScalar(s);
        const rows=Math.ceil(h/.09);
        for(let row=0;row<rows;row++){
          const lo=y+h*row/rows,hi=lo+h/rows;
          points.push(start.x,lo,start.y,start.x,hi,start.y,end.x,hi,end.y,
                      start.x,lo,start.y,end.x,hi,end.y,end.x,lo,end.y);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(points,3));g.computeVertexNormals();
    kit.group(new T.Mesh(g,new T.MeshStandardMaterial({color})));return;
  }
  const geom=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:20});
  geom.rotateX(-Math.PI*.5);geom.scale(s,1,s);
  const obj=new T.Mesh(geom,new T.MeshStandardMaterial({color}));obj.position.y=y;kit.group(obj);
 }
 layer(-.86,.37,0x103653,.96);layer(-.49,.09,0xfa6746,.978);layer(-.4,.57,0xeffaff,.987);
 layer(.17,.12,0x14628a,1);layer(.29,.36,0xfdfefe,1);layer(.65,.045,wood,.978);
 for(let sign of [-1,1]){
   for(let i=0;i<38;i++)part(-4.05+i*.193,-.093,sign*(software?1.71:1.64),.123,.155,.05,navy);
   for(let i=0;i<32;i++)part(-4.05+i*.223,.46,sign*(software?1.72:1.66),.164,.1,.04,steel);
   for(let i of [-2.77,-1.52,1.32,2.57]){
     b(i,.55,sign*1.72,.93,.2,.21,0xff7e39,.09);
     b(i,.65,sign*1.72,.59,.11,.19,0xfbeddd,.04);
     for(let end of [-1,1])part(i+end*.342,.59,sign*1.723,.034,.19,.22,white);
   }
 }
 // Follow the same profile for guardrails and the ends of each teak plank.
 const rim=profile.map(p=>p.clone().multiplyScalar(.978)),sides=[-1,1];
 for(let i=1;i<rim.length;i++){
   const a=rim[i-1],b=rim[i],posts=Math.ceil(a.distanceTo(b)/.24);
   for(let j=0;j<posts;j++)part(a.x+(b.x-a.x)*j/posts,.778,a.y+(b.y-a.y)*j/posts,.018,.18,.018,steel);
   stripe(a.x,a.y,b.x,b.y,.742,.018,.018,white);
   stripe(a.x,a.y,b.x,b.y,.868,.027,.025,white);
 }
 for(let j=-16;j<=16;j++){
   const z=.096*j,edge=Math.abs(z)+.048,cut=[];
   for(let i=1;i<rim.length;i++){
     const a=rim[i-1],b=rim[i];
     if((a.y>=edge)!==(b.y>=edge))cut.push(a.x+(b.x-a.x)*(edge-a.y)/(b.y-a.y));
   }
   const start=Math.min(...cut),end=Math.max(...cut);
   if(software){
     const n=Math.ceil((end-start)/.4),dx=(end-start)/n,points=[];
     for(let k=0;k<n;k++){
       const a=start+dx*k,b=a+dx;
       points.push(a,.66,z-.048,a,.66,z+.048,b,.66,z+.048,a,.66,z-.048,b,.66,z+.048,b,.66,z-.048);
     }
     const g=new T.BufferGeometry();
     g.setAttribute("position",new T.Float32BufferAttribute(points,3));g.computeVertexNormals();
     kit.group(new T.Mesh(g,new T.MeshStandardMaterial({color:j%3?0xd8b18c:0xe5c29c})));
   }else part((start+end)*.5,.697,z,end-start,.006,.09,j%3?0xd8b18c:0xe5c29c);
 }
 const layout=details.marks.map(m=>({
   m,x:(m.x-.5)*10,z:(m.z-.5)*3.32,
   w:m.marker?.64:Math.max(.075,10*m.w-.015),d:m.marker?.50:Math.max(.095,3.32*m.d-.018)
 }));
 const cabinDeck=layout.some(q=>q.m.truth==="plan"&&q.m.floor===6);
 const topDeck=layout.some(q=>q.m.truth==="plan"&&q.m.floor===7);
 const seating=layout.some(q=>q.m.truth==="zone"&&q.m.mode==="rooms");
 // Official room rectangles stay fixed. Icons only describe a point, so fit a vignette
 // around each one, leaving space for its neighbour and a separate click target.
 if(!cabinDeck)layout.forEach((a,i)=>{
   for(const b of layout.slice(i+1)){
     const dx=Math.abs(a.x-b.x)-.016,dz=Math.abs(a.z-b.z)-.016;
     if(dx*2>=a.w+b.w||dz*2>=a.d+b.d)continue;
     const horiz=dx/(a.w+b.w)>dz/(a.d+b.d),key=horiz?"w":"d",gap=horiz?dx:dz;
     const fit=(p,q)=>["plan","nearby"].includes(p.m.truth)&&!p.m.marker?p[key]:Math.max(.085,Math.min(p[key],2*gap-Math.min(gap,q[key])));
     const w=fit(a,b);b[key]=fit(b,a);a[key]=w;
   }
 });
 // Carpet runners with brass inlays mark circulation space between the cabin banks.
 function runner(x1,z1,x2,z2,w){
   const vert=x1===x2;
   stripe(x1,z1,x2,z2,.703,w,.006,teal);
   if(software)return;
   for(const side of sides){
     const dx=vert?w*.39*side:0,dz=vert?0:w*.39*side;
     stripe(x1+dx,z1+dz,x2+dx,z2+dz,.707,.012,.002,0xefcf8c);
   }
 }
 if(cabinDeck){
   for(const s of sides)runner(-3.84,s*.72,3.23,s*.72,.228);
   for(const x of [-3.84,-1.84,.66,3.23])runner(x,-.82,x,.82,.226);
 }else if(topDeck||layout.some(q=>q.m.truth==="vr")){
   runner(-3.96,0,3.63,0,.3);
 }else for(const s of sides)runner(-3.85,s*.46,3.56,s*.46,.164);
 // Mooring fittings at both ends, and louvred deck housings on the open upper deck.
 for(const s of sides){
   for(const x of [-4.54,4.06]){
     const z=s*(x<0?.79:.48);
     part(x,.727,z,.37,.054,.215,navy);
     for(const end of sides){
       part(x+end*.096,.794,z,.069,.095,.077,steel);
       part(x+end*.096,.852,z,.122,.026,.1,white);
     }
   }
   stripe(4.16,s*.31,4.55,s*.159,.724,.043,.037,steel);
   const x=s>0?4.076:-4.59;
   part(x,.746,0,.36,.086,.35,white);
   for(let i=-2;i<=2;i++)part(x+i*.06,.794,0,.03,.02,.275,steel);
   if(topDeck){
     const xx=s*2.6;
     part(xx,.777,0,1.05,.146,.9,steel);
     part(xx,.876,0,.97,.07,.84,white);
     for(let j of sides)for(let k=-3;k<=3;k++)part(xx+k*.11,.929,j*.191,.074,.04,.306,teal);
     for(const zz of sides)for(let k=-2;k<=2;k++){
       part(xx+k*.295,.73,zz*1.04,.197,.056,.53,wood);
       part(xx+k*.295,.77,zz*1.04,.164,.032,.496,ivory);
       part(xx+k*.295,.817,zz*1.211,.17,.062,.148,glass);
     }
   }
 }
 const pickMaterial=new T.MeshBasicMaterial();
 for(const {x,z,w,d,m} of layout){
   const amenity=m.mode==="amenities",id=m.id,chair=!amenity&&(seating||/chair/i.test(id));
   const garden=id==="petGarden"||id==="terrace",outer=Math.abs(z)>.57;
   const side=(z>=0?1:-1)*(outer?1:-1);
   const accent=m.selected?coral:m.active?orange:amenity?0x218578:[teal,steel,0x496aa3,0x448c9b][m.index%4];
   const deck=m.selected?.791:m.active?.748:.729;
   const wall=(m.marker?.188:Math.min(.30,.117+w*.35))+(m.selected?.069:0);
   const edge=Math.min(.029,w*.088,d*.083);
   // Keep the raycast independent of beds, tabletops and openings. No GPU draw for hit boxes.
   const hit=new T.Mesh(unit,pickMaterial);
   hit.position.set(x,(deck+.71+wall)*.5,z);hit.scale.set(w,deck-.71+wall,d);
   hit.updateMatrixWorld();hit.userData.location=m;meshes.push(hit);
   function piece(u,v,y,W,D,H,mat){
     part(x+u*w,deck+y+H*.5,z+side*v*d,W*w,H,D*d,mat);
   }
   part(x,.71+(deck-.71)*.5,z,w,deck-.71,d,accent);
   if(m.selected){
     c(x,.984,z,.031,.031,.394,coral);
     c(x,1.146,z,.073,.078,.034,white);
     c(x,1.19,z,.079,.079,.055,coral);
   }
   const cap=m.active?accent:amenity?teal:navy;
   const panel=m.active?accent:amenity?0xaad3cb:0xc5d6db;
   const front=garden?.04:chair?.063:wall*.46;
   const high=garden?.095:chair&&!outer?.09:wall;
   // Three cut edges and a low entrance sill. The open side faces the nearest aisle.
   for(const s of sides){
     const xx=x+s*(w-edge)*.5;
     part(xx,deck+high*.42,z,edge,high*.84,d,panel);
     part(xx,deck+high*.84,z,edge+.003,.014,d,cap);
     piece(s*.344,-.475,0,.312,.05,front,panel);
   }
   part(x,deck+high*.5,z+side*(d-edge)*.5,w,high,edge,panel);
   part(x,deck+high,z+side*(d-edge)*.5,w,.018,edge+.004,cap);
   if(outer&&!garden&&id!=="suiteInside"){
     part(x,deck+high*.59,z+side*(d-edge)*.5,w*.74,high*.53,edge+.008,steel);
     part(x,deck+high*.62,z+side*(d-edge)*.5,w*.65,high*.35,edge+.012,glass);
   }
   if(!garden&&!chair)piece(-.055,-.481,0,.265,.042,front*.9,wood);
   const matFloor=["eco","familyFloor","petEco","panorama"].includes(id)&&!chair;
   const tile=amenity?(garden?0x7db385:0x92c7bd):matFloor?oak:0x88b1bf;
   piece(0,0,0,.88,.874,.009,m.active?accent:tile);
   const seat=(u,v,tone,dir=1)=>{
     piece(u,v,.018,.146,.203,.06,tone);
     piece(u-dir*.062,v,.066,.041,.2,.078,tone);
     piece(u-dir*.062,v,.144,.047,.15,.013,ivory);
   };
   if(chair){
     const table=/family|petPremium/.test(id),cols=table?2:4;
     const rows=/Six|Large/.test(id)?3:2;
     for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
       seat((i-(cols-1)/2)*(table?.516:.207),(j-(rows-1)/2)*.271,table?teal:id==="standard"?0xcd703d:id==="business"?wood:steel,table&&i===1?-1:1);
     }
     if(table)piece(0,0,.08,.306,.691,.034,ivory);
   }else if(amenity){
     if(id==="stairs"||id==="escalator"){
       for(let k=0;k<6;k++)piece(0,.331-k*.133,.012,.67,.13,.027*(k+1),k%2?ivory:steel);
     }else if(id==="lift"||id==="atm"){
       piece(0,.12,0,.72,.49,.206,steel);
       for(const s of sides)piece(s*.151,-.13,0,.272,.042,.161,glass);
     }else if(/shower|toilet|women|men/i.test(id)){
       piece(0,.095,.012,.128,.57,.144,white);
       for(const s of sides)piece(s*.22,.18,.012,.24,.293,.086,white);
     }else if(id==="agora"){
       const r=Math.min(w,d)*.36;
       c(x,deck+.037,z,r,r,.052,white);c(x,deck+.067,z,r*.8,r*.8,.012,glass);
       c(x,deck+.104,z,r*.13,r*.26,.08,glass);
     }else if(/cinema|games|media|arcade|karaoke|photo|popcorn/.test(id)){
       piece(0,.31,.012,.78,.074,.188,navy);piece(0,.257,.061,.673,.04,.114,glass);
       for(let i of sides)for(let j=0;j<2;j++)piece(.175*i,.012-.263*j,.015,.26,.16,.076,steel);
     }else if(/bakery|info|store|goods|books|^ramen$/.test(id)){
       piece(0,.322,.01,.756,.122,.142,wood);
       for(const j of [-1,0,1])piece(j*.239,.288,.127,.169,.085,.055,j?ivory:glass);
       piece(0,-.134,.016,.68,.21,.083,wood);piece(0,-.134,.098,.72,.236,.024,ivory);
       piece(.215,-.13,.121,.187,.131,.054,navy);
     }else if(garden||/pet|kids/.test(id)){
       for(const s of sides){
         piece(s*.301,0,.017,.126,.645,.055,wood);
         piece(s*.292,.277,.069,.188,.14,.081,leaf);
       }
       piece(0,0,.01,.18,.43,.025,ivory);
     }else{
       const count=w>.57?2:1;
       for(let k=0;k<count;k++){
         const u=(k-(count-1)/2)*.417;
         piece(u,0,.011,.134,.13,.07,wood);piece(u,0,.081,.29,.256,.031,ivory);
         for(const s of sides)piece(u,s*.25,.01,.313,.14,.088,steel);
       }
     }
   }else if(matFloor){
     for(const s of sides)piece(s*.141,0,.009,.021,.813,.004,m.active?ivory:wood);
     piece(0,.275,.011,.677,.143,.031,ivory);
     piece(0,.277,.041,.543,.146,.018,glass);
   }else{
     const paired=["bed","petBed","kids","junior","familyBed","suiteTwin","deluxe"].includes(id);
     const bunk=["bed","petBed","kids","familyBed"].includes(id);
     for(const s of paired?sides:[0]){
       const bw=paired?(id==="deluxe"&&s===1?.387:.29):.565;
       const u=s*.208;
       piece(u,.106,.01,bw,.534,.036,wood);
       if(bunk){
         piece(u,.107,.045,bw,.486,.025,ivory);
         for(const end of sides)piece(u,.108+end*.211,.07,bw,.035,.054,wood);
       }
       const y=bunk?.124:.046;
       piece(u,.102,y,bw,.50,.029,white);
       piece(u,.281,y+.029,bw*.74,.099,.023,white);
       piece(u,-.05,y+.029,bw,.13,.008,m.active?teal:steel);
     }
     if(!paired&&d>.49){
       piece(.205,-.277,.012,.301,.107,.062,wood);
       piece(.205,-.277,.074,.305,.114,.012,ivory);
     }
   }
 }
 for(const [color,{p,n,i}] of batches){
   const g=new T.BufferGeometry();
   g.setAttribute("position",new T.Float32BufferAttribute(p,3));
   g.setAttribute("normal",new T.Float32BufferAttribute(n,3));g.setIndex(i);
   kit.group(new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.79})));
 }
 return meshes;
}
function highlight(kit,details,wide){
 const {p}=details,{ball:o,cyl:c}=kit,x=(p.x-.5)*10,z=(p.z-.5)*(wide?2.55:3.32);
 const y=wide?(p.floor===7?1.53:p.floor===6?1.09:.65):1.17;
 const top=wide?2.87:1.88;
 if(wide){
   const pole=c(x,y+(top-y)*.5,z,.021,.021,top-y,0xf85b34);
   const light=new THREE.MeshBasicMaterial({color:0xff501b,depthTest:false,depthWrite:false,transparent:true,opacity:.96});
   const loc=o(x,y,z,.125,.125,.125,light);loc.renderOrder=9;
   pole.material=light;pole.renderOrder=9;
 }else c(x,y+(top-y)*.5,z,.033,.027,top-y,0xff6227);
 o(x,top,z,.124,.124,.124,0xf95e21);
 return new THREE.Vector3(x,top,z);
}
globalThis.DeckView={spots,info,makeDeck,highlight};
})();
