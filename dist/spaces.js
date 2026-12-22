(()=>{
"use strict";
globalThis.buildSpace=function(kit,vessel,item){
 const {box:b,cyl:c,ball:o}=kit,{kind:k,id}=item;
 const navy=0x143a55,white=0xfffaf0,blue=0x2976a0,cream=0xf0dfc4,oak=0xd8a571,wood=0x845036,coral=0xec784d,leaf=0x24806b,brass=0xdba45b,ice=0x9edbd9,steel=0x65798b,black=0x172335;
 const accent=({q1:0x0e817e,q2:0x156e91,qm:0xbb6254,sm:0x2e5980})[vessel],colors=[coral,brass,leaf,blue,white],pi=Math.PI;
 function plant(x,z,y=0,size=1){
  c(x,y+.23*size,z,.3*size,.22*size,.46*size,white);
  for(let i=0;i<7;i++){const a=i*pi*2/7;const l=o(x+Math.sin(a)*.16*size,y+(.7+i%3*.12)*size,z+Math.cos(a)*.16*size,.115*size,.38*size,.09*size,i%2?leaf:0x5da670);l.rotation.order="YXZ";l.rotation.y=a;l.rotation.x=.5;}
 }
 function screen(x,y,z,w,h,face=0x19578c){
   b(x,y,z,w,h,.1,black);b(x,y,z+.063,w-.12,h-.12,.04,face);
   for(let j=0;j<4;j++)b(x-w*.28,y+h*(.22-.13*j),z+.09,w*(.17+.07*j),.035,.01,j?white:brass,.005);
   o(x+w*.22,y,z+.093,w*.11,h*.22,.01,ice);
 }
 function seat(x,z,a=0,col=accent,w=.85){
  b(x,.27,z,w-.12,.4,.65,wood,.05,a);b(x,.53,z,w,.2,.81,col,.09,a);
  b(x-.345*Math.sin(a),.91,z-.345*Math.cos(a),w,.83,.18,col,.08,a);
 }
 function table(x,z,r=.64,y=.82){
  c(x,.085,z,.33,.38,.1,navy);c(x,y/2,z,.078,.09,y,brass);c(x,y,z,r,r,.095,oak);
  c(x,y+.12,z,.09,.07,.16,white);c(x,y+.205,z,.076,.076,.01,wood);
 }
 function shelf(x,z,w=2.2,book=false){
  b(x,1.02,z,w,2.04,.4,wood);
  for(let j=0;j<4;j++){
   const y=.27+j*.45;b(x,y,z+.28,w,.07,.45,oak);
   for(let i=0;i<8;i++){
    const h=.22+((j+i)%3)*.05,xx=x+w*(i-3.5)/8.55;
    if(book)b(xx,y+h/2+.05,z+.26,w/10,h,.3,colors[(j*3+i)%5],.005);
    else{c(xx,y+h*.5+.04,z+.32,.09,.09,h,colors[(j+i)%5]);c(xx,y+h+.06,z+.32,.07,.07,.05,white);}
   }
  }
 }
 function sofa(x,z,width=2.4,col=accent){
  b(x,.32,z,width,.44,1,col,.13);b(x,.94,z-.39,width,.92,.23,col,.1);
  for(let j of [-1,1]){
   b(x+j*width*.215,.61,z+.08,width*.4,.21,.81,cream,.08);
   b(x+j*(width/2-.125),.65,z,.25,.53,1,col,.09);
   b(x+j*width*.23,1,z-.12,.57,.5,.19,j<0?coral:ice,.08).rotation.x=-.14;
  }
 }
 function pendant(x,z){
  c(x,2.85,z,.019,.019,.61,navy);c(x,2.49,z,.11,.33,.24,brass);o(x,2.37,z,.14,.1,.14,0xffe5a0);
 }
 function cafeCounter(col){
  b(-1.85,.55,-.4,3.55,1.08,.93,col);b(-1.85,1.13,-.4,3.75,.13,1.05,cream);
  for(let i=0;i<15;i++)b(-3.44+i*.225,.58,.09,.045,.91,.035,oak,.007);
  b(-2.91,1.56,-.44,1.12,.71,.68,steel);
  b(-2.91,1.5,-.065,.91,.44,.09,black);
  for(let i of [-1,1])c(-2.91+i*.19,1.32,.01,.113,.083,.2,white);
 }
 function bakery(){
   cafeCounter(accent);
   for(let i=0;i<2;i++){b(-1.18,1.24+.35*i,-.4,1.71,.06,.75,wood);
    for(let j=0;j<5;j++)o(-1.8+j*.31,1.35+.35*i,-.4,.134,.106,.265,i?oak:0xc57e3b);}
   for(let i of [-1,1])b(-1.18+i*.82,1.59,-.4,.035,.74,.7,brass);
   b(-1.18,1.96,-.4,1.75,.05,.78,cream);
 }
 function rail(x,z,w,h){b(x,h,z,w,.095,.095,steel);}
 function aisle(x,z,col){b(x,.02,z,2.5,.04,1.2,col,.02);}
 function arc(x,z,h,col){
  b(x,h/2,z,.92,h,.73,col);screen(x,h*.73,z+.4,.8,.7,navy);
  b(x,h*.46,z+.45,1,.19,.45,black);
  for(let i of [-1,1])c(x+.23*i,h*.53,z+.52,.07,.07,.09,i<0?coral:ice);
 }
 if(k==="cafe"){
  shelf(-2.4,-2.52,2.55,id==="books");shelf(2.42,-2.52,2.4,id==="books");
  if(id==="bakery")bakery();else cafeCounter(wood);
  for(let x of [-2.7,-1.4,-.1]){pendant(x,-.4);c(x,.46,.86,.07,.08,.92,steel);c(x,.87,.86,.32,.32,.15,accent);}
  for(let z of [-.5,1.48]){table(2.01,z);seat(.95,z,pi*.5);seat(3.14,z,-pi*.5);}
  plant(-3.4,2.34);
 }else if(k==="shop"){
  for(let x of [-2.52,0,2.52])shelf(x,-2.53,2.41,id==="goods");
  for(let x of [-2.5,1.42]){
   b(x,.55,.13,2.16,1.07,.9,cream);b(x,1.13,.13,2.31,.08,1.02,oak);
   for(let j=0;j<6;j++)for(let z of [-.085,.35])b(x- .86+.35*j,1.35,z,.25,.4,.3,colors[j%5]);
  }
  b(2.13,.58,2.21,2.81,1.12,.93,accent);b(2.13,1.19,2.21,2.95,.12,1,white);screen(2.3,1.55,2.15,.85,.55);
 }else if(k==="food"){
  if(id==="ramen"||id==="pub"){shelf(-2.24,-2.53,2.9);cafeCounter(id==="pub"?navy:coral);for(let x of [-3,-1.8,-.6])seat(x,.93,pi,wood);}
  else{sofa(-1.9,-1.99,3,accent);table(-1.93,-.72,.91);seat(-1.93,.56,pi);plant(-3.43,-1.9);}
  for(let x of [1.69])for(let z of [-1.63,1.33]){
   b(x,.85,z,2.31,.1,1.07,oak);b(x,.43,z,1,.86,.7,wood);
   for(let dx of [-.56,.56]){seat(x+dx,z-.88,0,navy);seat(x+dx,z+.88,pi,accent);c(x+dx,.93,z,.28,.28,.045,white);o(x+dx,.98,z,.18,.065,.12,coral);}
  }pendant(1.69,-1.63);pendant(1.69,1.33);plant(-3.43,2.35);
 }else if(k==="deck"||k==="pet"){
  if(k==="pet"){
   b(0,.025,0,6.92,.05,4.93,0x6fae72);
   for(let i=0;i<5;i++){c(-2.75+i*1.25,.46,-1.54,.06,.06,.92,i%2?white:coral);}
   for(let i=0;i<4;i++)rail(-2.12+i*1.25,-1.54,1.3,.61);
   for(let i of [-1,1])b(-1.7+i*.52,.51,.34,1.47,.1,1.28,oak).rotation.z=-i*.7;
   let tube=c(1.35,.56,.37,.56,.56,2.46,accent);tube.rotation.x=pi/2;
   c(1.35,.56,1.61,.45,.45,.03,navy).rotation.x=pi/2;
   for(let i of [-1,1])c(-.26+i*.32,.13,1.95,.23,.17,.19,coral);plant(3.29,-2.19);
  }else{
   for(let x of [-2,1.64]){table(x,.15,.78);seat(x-1.12,.15,pi/2);seat(x+1.12,.15,-pi/2);
   c(x,1.45,.15,.04,.04,2.9,wood);c(x,2.69,.15,.09,1.33,.55,x<0?coral:cream);}
   for(const x of [-3.45,3.45])plant(x,-2.36);
  }
 }else if(k==="lounge"||k==="meeting"){
  if(id==="agora"){
    c(0,.22,0,1.58,1.76,.42,cream);c(0,.45,0,1.41,1.41,.08,0x36bacb);c(0,1,0,.19,.34,1.6,brass);
    for(let i=0;i<13;i++)o(.73*Math.cos(i),1.25,.73*Math.sin(i),.055,.85,.055,ice);
    c(0,1.94,0,.8,.22,.25,cream);o(0,2.26,0,.26,.26,.26,brass);
  }else if(k==="meeting"){
    b(0,.91,0,5.68,.14,1.85,wood,.065);b(0,.43,0,4,.86,1,navy);
    for(let x of [-2,-.65,.65,2])for(let i of [-1,1]){seat(x,1.41*i,i===1?pi:0);b(x,1,.58*i,.67,.036,.38,white);}
    screen(0,2.08,-2.61,3.38,1.77);
  }else{
    if(id==="library")shelf(-2.53,-2.58,2.6,true);
    const col=id==="vipLounge"?wood:accent;
    sofa(1.58,-1.96,3.27,col);sofa(-2,.32,2.84,col);aisle(1.7,.1,ice);table(1.7,-.47,.72,.62);seat(1.74,1.03,pi,coral,1.29);table(-2,1.61,.64,.62);
    if(id==="atrium"||id==="pubLounge")for(let x of [-2,1.58])pendant(x,-1);
  }
  plant(3.35,2.34);plant(-3.37,-2.24);
 }else if(["cinema","karaoke"].includes(k)||["media","popcorn"].includes(id)){
  b(0,.02,.05,7.78,.04,5.7,navy);
  b(0,1.53,-2.74,7.7,3.02,.18,black);screen(0,1.75,-2.54,4.85,2.25,0x523c80);
  for(let i of [-1,1]){
   b(i*3,1.11,-2.38,.62,2.24,.57,black);
   for(let h of [.7,1.54])c(i*3,h,-2.07,.22,.22,.08,steel).rotation.x=pi/2;
  }
  if(k==="cinema"||id==="media")for(let i=0;i<3;i++)for(let j=0;j<6;j++)seat(-2.8+1.09*j,-.55+1.23*i,pi,k==="cinema"?0xaf394e:accent);
  else{sofa(-1.59,1.64,3.31,0x8550a9);sofa(1.75,1.64,3.1,0x8550a9);table(0,.04,1,.57);for(let x of [-1,1]){c(.43*x,.81,.12,.067,.067,.4,black);o(.43*x,1.06,.12,.09,.1,.09,steel);}}
 }else if(k==="play"){
  if(id==="kids"){
   for(let j=0;j<5;j++)for(let i=0;i<6;i++)b(-2.85+i*1.13,.09,-2.17+1.06*j,1.12,.16,1.04,colors[(i+j)%5]);
   b(-1.92,.8,-1.18,1.85,1.41,1.65,brass);b(-1.92,.9,.5,1.2,.14,2.59,coral).rotation.x=.55;
   for(let i=0;i<15;i++)o(.3+i%5*.65,.38,-1+Math.floor(i/5)*.75,.27,.27,.27,colors[i%5]);
  }else if(id.startsWith("photo")){
   b(-1,1.42,-1.51,3.54,2.86,.31,accent);b(-1,1.41,-1.27,3.21,2.51,.15,cream);
   sofa(-1,-.5,2.54,coral);c(-1,.77,1.78,.04,.04,1.54,black);b(-1,1.68,1.78,.59,.42,.38,navy);screen(2.71,1.5,-2.6,1.6,2);
  }else{
   for(let i=0;i<5;i++){arc(-2.93+i*1.42,-2,2.02,colors[i]);c(-2.93+i*1.42,-.05+.39,-.64,.32,.29,.57,navy);}
   b(.45,.73,1.38,3.74,1.26,1.53,coral);b(.45,1.38,1.38,3.56,.07,1.37,ice);
   for(let x of [-.8,1.62])c(x,1.49,1.38,.18,.2,.17,white);
  }

 }else if(k==="office"||k==="atm"){
  if(k==="office"){
    b(0,.57,0,5.58,1.14,1.13,navy);b(0,1.19,0,5.76,.12,1.31,oak);
    for(let x of [-1.6,1.6]){screen(x,1.58,0,.91,.65);seat(x,-1.15,0);pendant(x,0);}
    b(0,.68,.61,1.13,.5,.07,brass);plant(3.23,-1.56);
  }else{arc(-.68,-1.15,2.1,accent);arc(.68,-1.15,2.1,navy);aisle(0,.17,ice);plant(-2.55,-1.05);}
  for(let x of [-2.56,-.62,1.31]){c(x,.58,1.72,.052,.05,1.08,brass);c(x,.073,1.72,.15,.23,.13,steel);if(x<1)rail(x+.97,1.72,1.94,.91);}
 }else if(k==="access"){
  if(id==="lift"){
   for(let x of [-1.82,1.82]){
    b(x,1.47,-2.44,2.83,2.94,.76,navy);
    for(let sign of [-1,1])b(x+sign*.54,1.28,-2,1.06,2.55,.14,0xa5b8c2);
    b(x,2.74,-2,.69,.18,.11,coral);
   }
  }else{
   for(let j=0;j<12;j++)b(-2.8+j*.46,.115*(j+1),-.24,.47,.23*(j+1),2.8,id==="stairs"?oak:steel,.008);
   for(let side of [-1,1]){
    for(let i=0;i<6;i++)c(-2.78+i*.92,.68+i*.46,-.24+1.39*side,.042,.042,.97,steel);
    b(-.45,2.32,-.24+1.39*side,5.9,.1,.11,navy).rotation.z=.46;
   }
  }plant(-3.26,2.17);
 }else if(k==="care"){
  if(id==="massage"){for(let x of [-2.52,0,2.52]){
   sofa(x,-.91,1.89,navy);b(x,.42,.19,1.52,.52,.95,wood,.15);b(x,1.42,-1.36,1.2,1.2,.29,navy,.13);
  }}else{
   b(-1.78,.51,.06,1.7,.89,3.83,oak);b(-1.78,1,.06,1.78,.23,3.9,white);
   b(-1.78,1.21,-1.23,1.24,.25,.61,ice,.12);
   if(id==="nursing")for(let i of [-1,1])for(let n=0;n<10;n++)c(-1.78+.85*i,1.39,-1.74+n*.38,.029,.029,.62,wood);
   sofa(1.94,-1.75,2.42,accent);table(1.94,-.44,.7,.61);
   if(id==="medical"){b(2.54,1.9,-2.78,1.05,.3,.19,coral);b(2.54,1.9,-2.78,.3,1.05,.18,coral);}
  }plant(3.42,2.34);
 }else if(k==="toilet"||k==="shower"){
  const tone=id==="women"||id==="womenShower"?0xcb8d8a:id==="men"||id==="menShower"?blue:accent;
  for(let x of [-3.4,-1.68,.04,1.76,3.48])b(x,1.24,-1.41,.11,2.44,2.63,white);
  for(let i=0;i<4;i++){
   const x=-2.54+i*1.72;
   if(k==="shower"){
    c(x,1.48,-2.59,.038,.038,1.65,steel);c(x,2.26,-2.42,.22,.27,.13,steel);
    b(x,.04,-1.66,1.55,.08,2,white);
   }else{o(x,.39,-1.77,.39,.42,.61,white);b(x,.79,-2.37,.88,.98,.41,white);}
   b(x+.33,1.18,-.13,.85,2.22,.09,tone);
  }
  b(-1.31,.57,1.99,4.03,1.03,.98,oak);b(-1.31,1.1,1.99,4.17,.12,1.11,white);
  for(let x of [-2.31,-.31]){o(x,1.18,1.99,.57,.11,.35,ice);c(x,1.32,1.61,.05,.05,.39,steel);}
  if(id==="accessibleToilet")rail(2.34,.95,1.62,1);
 }
};
})();
