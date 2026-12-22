(() => {
  "use strict";
  // Local X runs along the headboard. Local +Z points toward the foot of a bed.
  globalThis.buildCabin = function buildCabin(kit, vesselKey, room) {
    const pi=Math.PI, id=room.id, queen=vesselKey==="qm", fast=vesselKey==="sm";
    const ivory=0xfff9e8, linen=0xf2e9d6, paper=0xfffdf6, metal=0xb7c9d2, brass=0xd4a05a;
    const ink=0x1a3043, navy=0x214566, teal=0x158785, orange=0xf38547, aqua=0x80cdc7, coal=0x172634;
    const [wood,oak,main,accent]=({
      q1:[0x805139,0xc99464,0x275071,0xe88745],
      q2:[0x71503b,0xe0ad7c,0x147976,0xdba04d],
      qm:[0x704836,0xc7895c,0x35466d,0xd35f4d],
      sm:[0x804d34,0xd69a66,0x136489,0xf38847]
    })[vesselKey]||[0x805139,0xd7a372,navy,orange];
    // Transform a furnished group without moving the kit's frame or camera target.
    let f={x:0,y:0,z:0,a:0,s:1,c:1,t:0};
    function point(x,y,z){return [f.x+f.s*(x*f.c+z*f.t),f.y+y*f.s,f.z+f.s*(z*f.c-x*f.t)];}
    function at(x,z,angle,draw,scale=1,y=0){
      const old=f, [X,Y,Z]=point(x,y,z), a=f.a+angle;
      f={x:X,y:Y,z:Z,a,s:f.s*scale,c:Math.cos(a),t:Math.sin(a)};
      draw(); f=old;
    }
    const box=(x,y,z,w,h,d,col,r=.035,a=0)=>kit.box(...point(x,y,z),w*f.s,h*f.s,d*f.s,col,Math.min(r,w*.47,h*.47,d*.47)*f.s,f.a+a);
    function cyl(x,y,z,rt,rb,h,col){
      const m=kit.cyl(...point(x,y,z),rt*f.s,rb*f.s,h*f.s,col);
      m.rotation.y=f.a;
      return m;
    }
    function oval(x,y,z,rx,ry,rz,col,a=0){
      const m=kit.ball(...point(x,y,z),rx*f.s,ry*f.s,rz*f.s,col);
      m.rotation.y=f.a+a;
      return m;
    }
    function ring(x,y,z,r,t,col,rotation=0){
      const obj=new THREE.Mesh(new THREE.TorusGeometry(r*f.s,t*f.s,8,32),new THREE.MeshStandardMaterial({color:col,roughness:.55}));
      obj.position.set(...point(x,y,z));obj.rotation.y=f.a+rotation;
      obj.castShadow=true;obj.receiveShadow=true;kit.group(obj);return obj;
    }
    const both=[-1,1];
    function rug(x,z,w,d,col,trim=linen){
      box(x,.022,z,w,.032,d,col);
      box(x,.041,z,w-.21,.012,d-.21,trim);
      box(x,.05,z,w-.28,.01,d-.28,col);
      for(const i of both)for(const j of both)
        box(x+i*(w*.5-.23),.059,z+j*(d*.5-.23),.13,.009,.13,trim,0,pi/4);
    }
    function plant(x,z,s=1,y=.02) {
      at(x,z,0,()=>{
        cyl(0,.25,0,.29,.2,.5,linen);cyl(0,.46,0,.298,.298,.07,brass);cyl(0,.5,0,.254,.254,.018,wood);
        for(let i=0;i<8;i++)at(0,0,i*2.4,()=>{
          const h=.33+(i%4)*.06;
          oval(.15,.49+h*.72,0,.107,h,.06,[0x1e755c,0x509667,0x77a766][i%3]).rotateZ(-.32-(i%3)*.23);
        });
      },s,y);
    }
    function art(x,y,z,a=0,col=accent) {
      at(x,z,a,()=>{
        box(0,0,0,1.63,1.03,.07,wood,.018);
        box(0,0,.042,1.52,.93,.024,ivory,.005);
        box(0,0,.061,1.37,.78,.02,x<0?0xf3d39a:0xafd7d7,.004);
        cyl(x<0?-.35:.32,.16,.079,.164,.164,.014,col).rotateX(pi/2);
        box(0,-.208,.081,1.37,.357,.017,teal,.002);
        box(0,-.29,.095,1.37,.194,.016,navy,.002);
        for(const [u,v,w] of [[-.4,-.098,.29],[.3,-.14,.19],[.18,-.207,.41],[-.13,-.287,.28]])
          box(u,v,.112,w,.025,.008,ivory,.002);
        if(x<0) {
          box(.167,.043,.121,.142,.318,.018,paper);
          box(.167,.044,.137,.142,.084,.011,orange);
          box(.167,.237,.137,.197,.069,.015,ink);
          box(.167,-.12,.138,.476,.046,.012,ink);
        }
      },1,y);
    }
    function cup(x,y,z,col=paper) {
      cyl(x,y+.088,z,.092,.073,.176,col);
      cyl(x,y+.179,z,.072,.072,.008,0x6a3d29);
      ring(x+.093,y+.1,z,.049,.015,col);
    }
    function table(x,z,r=.61,h=.68) {
      cyl(x,.084,z,r*.62,r*.67,.05,ink);
      cyl(x,h*.5,z,.068,.079,h-.09,brass);
      cyl(x,h-.06,z,r*.99,r*.97,.06,wood);
      cyl(x,h,z,r,r,.082,oak);
      cup(x+r*.39,h+.041,z+.07);
      box(x-.16,h+.073,z-.09,.28,.057,.38,main,.014,.15);
      box(x-.16,h+.109,z-.09,.255,.022,.355,ivory,.003,.15);
    }
    function lamp(x,z,y=.71) {
      cyl(x,y+.035,z,.148,.18,.056,brass);cyl(x,y+.29,z,.032,.032,.51,brass);
      cyl(x,y+.553,z,.178,.246,.32,0xffdf95);
      cyl(x,y+.714,z,.168,.168,.014,0xfff4c8);
    }
    function side(x,z) {
      box(x,.33,z,.69,.59,.61,wood);
      box(x,.64,z,.74,.08,.65,oak);
      for(const y of [.218,.474]) {
        box(x,y,z+.316,.61,.23,.038,oak,.015);
        box(x,y,z+.349,.22,.04,.04,brass);
      }
      lamp(x,z,.68);
    }
    function shelf(x,z,w=1.85,a=0) {
      at(x,z,a,()=>{
        box(0,.43,0,w,.69,.59,wood);box(0,.806,0,w+.07,.085,.652,oak);
        for(let i=0;i<3;i++){
          const u=w*(i-1)/3;
          box(u,.43,.297,w/3-.035,.6,.039,oak);
          cyl(u,.55,.335,.043,.043,.063,brass).rotateX(pi/2);
        }
        for(let i=0;i<3;i++)box(-w*.254,.887+i*.08,0,.38,.078,.29,[ink,ivory,accent][i],.012,.12*i);
        plant(w*.297,0,.44,.849);
      });
    }
    function sofa(x,z,a,w,col=main){
      at(x,z,a,()=>{
        box(0,.29,0,w,.39,.92,col,.1);
        box(0,.7,-.382,w,.89,.22,col,.1).rotateX(-.08);
        for(const sign of both){
          box(sign*(w/2-.104),.57,0,.236,.56,.95,col,.104);
          if(w>1.4)box(sign*(w*.25-.078),.5,.047,w*.5-.231,.205,.723,col,.08);
          if(w>1.4||sign===1)box(sign*(w*.5-.43),.814,-.086,.416,.422,.17,sign===1?accent:linen,.08,.08*sign).rotateZ(.16*sign);
        }
        if(w<=1.4)box(0,.506,.045,w-.42,.198,.72,col,.078);
      });
    }
    function bed(x,z,w=1.4,col=main,a=0,floor=false) {
      at(x,z,a,()=>{
        const y=floor?.065:.42;
        if(!floor){
          box(0,.17,0,w-.18,.29,2.25,wood,.04);
          box(0,.337,0,w+.105,.155,2.49,oak,.04);
          box(0,.74,-1.237,w+.134,1.352,.14,wood,.047);
          const n=Math.max(3,Math.round(w/.43));
          for(let i=0;i<n;i++)box(w*((i+.5)/n-.5),1.007,-1.144,w/n-.021,.686,.117,col,.052);
        }
        const h=floor?.102:.242,t=y+h;
        box(0,y+h*.5,0,w,h,2.37,ivory,.094);
        box(0,t+.076,.28,w+.095,.17,1.868,paper,.081);
        box(0,t+.156,-.485,w+.105,.106,.326,linen,.048);
        box(0,t+.174,.832,w+.107,.045,.524,col);
        for(const i of both)box(0,t+.199,.832+.176*i,w+.09,.012,.033,ivory,.005);
        const n=w>=1.8?2:1;
        for(let i=0;i<n;i++){
          const u=w*((i+.5)/n-.5);
          box(u,t+.129,-.871,w/n-.135,.236,.544,paper,.11,-u*.054).rotateX(.147);
          if(!floor)box(u,t+.305,-.69,.433,.361,.201,i===1?accent:col,.086,-u*.2).rotateX(-.273);
        }
      });
    }
    function bunk(x,z,a,col=main,kids=false) {
      at(x,z,a,()=>{
        for(const i of both)for(const j of both)box(i*.625,1.13,j*1.13,.093,2.18,.093,oak);
        for(const level of [.285,1.507]){
          box(0,level,0,1.35,.163,2.352,wood,.036);
          box(0,level+.167,0,1.204,.192,2.17,paper,.082);
          box(0,level+.276,.316,1.207,.096,1.527,col,.043);
          box(0,level+.332,-.315,1.199,.052,.22,linen);
          box(0,level+.338,-.795,.851,.18,.444,ivory,.086);
        }
        for(const y of [1.932,2.118]){
          for(const i of both)box(i*.62,y,0,.065,.075,2.185,oak);
          box(-.206,y,1.122,.851,.075,.076,oak);
        }
        for(const x of [.138,.57])box(x,1.064,1.207,.065,2.085,.072,kids?teal:metal);
        for(let i=0;i<6;i++)box(.352,.25+i*.302,1.21,.43,.052,.066,kids?accent:metal);
        if(kids)box(0,2.181,-1.129,1.29,.236,.132,orange);
      });
    }


    function pet(x,z,inside=false) {
      at(x,z,.39,()=>{
        if(!inside){
          oval(0,.18,0,.736,.151,.638,main);
          oval(0,.263,0,.59,.126,.493,linen);
        }
        at(0,.02,0,()=>{
          const coat=0xd7904e;
          oval(0,.29,-.06,.249,.292,.328,coat);
          oval(0,.294,.118,.182,.244,.19,paper);
          for(const i of both){
            oval(i*.164,.106,.223,.096,.114,.157,paper);
            oval(i*.138,.783,.096,.104,.15,.067,coat).rotateZ(-i*.37);
          }
          oval(0,.606,.128,.293,.275,.247,coat);
          for(const i of both)oval(i*.109,.646,.356,.036,.045,.028,coal);
          oval(0,.549,.335,.151,.104,.116,paper);
          oval(0,.585,.45,.061,.043,.031,coal);
          oval(0,.463,.415,.048,.054,.022,0xeb8b88);
          cyl(0,.423,.07,.246,.244,.056,teal);
          oval(.28,.385,-.241,.083,.21,.096,coat).rotateZ(-.72);
        },inside?.72:1,inside?.159:.33);
      });
    }
    function crate(x,z) {
      box(x,.177,z,1.045,.258,.94,main,.117);
      box(x,.551,z,1.045,.605,.94,linen,.12);
      box(x,.873,z,.375,.097,.085,ink);
      box(x,.472,z+.456,.78,.568,.065,ink);
      for(let i=0;i<7;i++)box(x+(i-3)*.105,.466,z+.5,.026,.515,.025,metal);
      for(let i=0;i<4;i++)box(x+.514,.56,z+(i-1.5)*.128,.034,.209,.058,ink);
      box(x+.377,.462,z+.51,.09,.183,.069,orange);
    }
    function wheels(x,z,stroller) {
      at(x,z,-.435,()=>{
        for(const i of both){
          const radius=stroller?.179:.351;
          ring(i*.372,radius+.036,-.18,radius,.033,ink,pi/2);
          if(!stroller){
            for(let j=0;j<5;j++)box(i*.374,radius+.036,-.18,.019,.022,.69,metal).rotateX(j*pi/5);
          }
          cyl(i*.339,.172,.403,.127,.127,.073,ink).rotateZ(pi/2);
          box(i*.324,.64,-.357,.05,.902,.05,metal).rotateX(-.089);
          box(i*.324,.41,.319,.05,.536,.05,metal).rotateX(-.37);
          box(i*.324,.769,-.012,.051,.051,.633,metal);
          box(i*.324,1.078,-.497,.071,.072,.274,ink);
        }
        box(0,.5,.02,.65,.104,.826,main);
        box(0,.794,-.349,.604,.576,.09,main);
        if(stroller){
          oval(0,.795,-.173,.42,.435,.37,teal);
          box(0,.671,.071,.749,.368,.725,main,.137);
          box(0,1.081,-.604,.717,.069,.068,ink);
          box(0,.789,.438,.607,.074,.049,accent);
        }else{
          box(0,.191,.561,.578,.056,.299,ink);
          for(const i of both)box(i*.326,.794,.047,.088,.075,.607,ink);
        }
      });
    }
    function chair(x,z,a,wide=false,col=main,trim=ivory) {
      at(x,z,a,()=>{
        const w=wide?1.19:.938;
        box(0,.218,0,w*.492,.306,.469,ink);
        box(0,.114,0,w*.779,.075,.603,metal);
        box(0,.43,.043,w,.246,.855,col,.107);
        box(0,.92,-.343,w,1.248,.273,col,.128).rotateX(-.135);
        box(0,1.346,-.288,w*.713,.316,.131,trim,.064).rotateX(-.135);
        box(0,.828,-.126,w*.719,.603,.149,col,.072).rotateX(-.135);
        for(const i of both){
          box(i*(w*.5-.061),.622,.056,.104,.31,.642,ink);
          box(i*(w*.5-.061),.78,.074,.131,.103,.739,wide?oak:metal,.049);
        }
        if(wide){
          box(0,.31,.469,w*.841,.27,.14,col,.054).rotateX(-.29);
          box(0,.654,-.034,.582,.206,.187,trim,.084);
          cyl(w*.5-.063,.831,.326,.058,.058,.014,ink);
        }
      });
    }
    function seatRoom() {
      const isFamily=["familyFour","familySix","petPremiumSmall","petPremiumLarge"].includes(id);
      if(isFamily){
        const n=id==="familySix"||id==="petPremiumLarge"?3:2;
        const cx=room.pet?-1.217:0;
        rug(cx,0,n*1.171+.84,5.127,main);
        for(const sign of both){
          for(let i=0;i<n;i++)chair(cx+(i-(n-1)/2)*1.198,sign*1.24,sign===1?pi:0,false,room.pet?teal:main,i%2===0?linen:aqua);
          box(cx+sign*n*.325,.415,0,.102,.693,.595,ink);
        }
        box(cx,.81,0,n*1.22,.147,1.087,wood,.087);
        box(cx,.904,0,n*1.211,.055,1.082,oak);
        for(let i=0;i<n;i++)cup(cx+1.117*(i-(n-1)/2),.93,i%2?.218:-.218);
        plant(cx,n===3?-.21:0,.443,.93);
        if(room.pet){
          crate(1.773,-1.169);crate(1.773,1.169);
          if(n===3)crate(2.947,0);
          shelf(2.52,-2.452);
        }else{
          plant(-3.117,-2.065,1.146);shelf(2.625,-2.471);
          sofa(3.146,.87,-pi/2,1.154,teal);
        }
        return;
      }
      if(id==="ocean") {
        rug(-.553,.036,4.689,5.419,navy);
        box(-3.367,.928,0,.802,.12,5.32,oak);
        for(const z of [-1.994,-.667,.667,1.994]){
          box(-3.524,.466,z,.237,.863,.182,wood);
          chair(-2.14,z,-pi/2,false,teal);cup(-3.34,.991,z);
        }
        for(const z of [-1.634,0,1.634])chair(.617,z,-pi/2,false,main);
        shelf(2.424,-2.456);plant(2.949,1.874);
        return;
      }
      const wide=["premiumChair","business","petBusiness","petChair"].includes(id);
      const rows=wide?[-1.442,.716]:[-1.994,-.184,1.62];
      const groups=room.pet?[-2.632,-1.236,1.073]:wide?[-2.823,-1.396,1.316,2.76]:id==="standard"?[-2.373,-1.235,1.235,2.373]:[-3.117,-2.066,-1.015,1.015,2.066,3.117];
      const cloth=id==="standard"?teal:wide?navy:main;
      rug(0,0,wide?1.182:1.027,5.752,wide?accent:0x709aa7);
      for(const z of rows){
        for(const x of groups)chair(x,z,0,wide,cloth,wide?0xe7bd8a:fast?linen:aqua);
        if(room.pet)crate(2.81,z);
      }
      if(wide){
        if(room.pet)crate(-1.889,2.039);
        else {
          for(const x of [-2.102,2.102]) {
            box(x,.413,2.012,1.617,.563,.724,cloth,.132);
            box(x,.701,2.012,1.629,.132,.735,oak);
            cup(x,.773,2.012);
          }
        }
      }
    }
    // Two-berth units use a central aisle. The 16-person pet room has eight units.
    function bunkRoom(){
      const dense=id==="petBed"&&vesselKey==="q1";
      const count=dense?4:2;
      rug(0,0,1.683,5.555,0x559595);
      for(const side of both){
        for(let i=0;i<count;i++){
          const z=(i-(count-1)/2)*(dense?1.391:2.846);
          bunk(side*2.408,z,-side*pi/2,i%2===0?main:teal,dense);
        }
      }
      if(room.pet){
        if(dense)crate(0,-2.051);
        else for(const x of [-2.763,2.763])crate(x,0);
        pet(0,1.825);
      }else{
        shelf(0,-2.489,1.97);plant(-2.574,.02);
      }
    }


    function floorRoom(){
      if(id==="familyFloor") {
        rug(0,-.991,6.454,3.279,0xc4925d);
        for(let i=0;i<4;i++)bed((i-1.5)*1.556,-1.122,1.26,[main,teal,accent,main][i],0,true);
        table(.084,1.44,.697,.429);
        for(const i of both)box(i*1.252,.156,1.456,.729,.2,.741,i===1?main:teal,.092,.142*i);
        shelf(-3.446,1.478,1.754,pi/2);plant(3.125,1.839);
        return;
      }
      if(id==="panorama"){
        rug(0,.263,5.678,4.293,0x7891ad);
        for(const s of both) {
          sofa(2.159*s,-2.204,0,2.531,main);
          sofa(3.256*s,.75,-s*pi/2,2.744,teal);
          table(1.762*s,.09,.721,.531);
          box(1.528*s,.235,1.532,.821,.391,.79,accent,.14);
        }
        plant(0,-2.054,.832);return;
      }
      const shared=id==="petEco";
      if(shared){
        rug(-.107,-.167,5.127,4.69,0x85b5ac);
        for(const s of both){
          sofa(2.178*s,-2.151,0,2.158,main);
          crate(3.137*s,-.275);
          pet(1.386*s,1.577);
          cyl(1.386*s,.141,.53,.217,.278,.152,orange);
          cyl(1.386*s,.218,.53,.179,.183,.015,aqua);
        }
        table(0,-.624,.676,.519);
        return;
      }
      // Open shared floor, with stacked bedding, individual cushions and clear circulation.
      rug(0,0,6.974,4.965,vesselKey==="q2"?0xc8d5b7:queen?0xc8b28b:0xe1c090,wood);
      for(let i=-2;i<=2;i++)box(i*1.287,.061,0,.043,.012,4.603,0x9d855a);
      for(const z of [-1.536,1.536])for(const x of [-2.511,-1.239,0,1.239,2.511]){
        box(x,.195,z,.873,.263,.666,(x>0)===(z>0)?main:teal,.102);
        box(x,.327,z,.701,.056,.339,ivory);
        box(x,.361,z,.067,.018,.333,accent);
      }
      for(const x of [-2.759,2.759]){
        box(x,.47,-2.68,1.639,.876,.397,wood);
        for(const sign of both){
          for(let k=0;k<3;k++)box(x+.419*sign,.245+.205*k,-2.463,.673,.166,.358,k%2?linen:main,.065);
        }
      }
    }
    function kidRoom() {
      for(const s of both)bunk(s*2.578,-1.204,0,s===1?teal:accent,true);
      rug(0,.919,4.82,3.356,0x70c2c5);
      for(let i=0;i<7;i++){
        const a=i*pi/3.5;
        cyl(1.927*Math.cos(a),.073,1.072+.978*Math.sin(a),.238,.238,.025,[ivory,0xf5bc4c,teal][i%3]);
      }
      shelf(0,-2.531,2.122);
      for(let i=0;i<3;i++)box(-.538+i*.449,.256,1.223,.413,.404,.411,[orange,0xffc857,main][i],.054);
      box(-.329,.661,1.215,.405,.404,.41,teal,.055);
      oval(.269,.736,1.219,.285,.285,.285,0xf57650);
      sofa(-3.145,1.468,pi/2,1.649,0xe6974c);
      for(let i=0;i<3;i++)cyl(2.863,.216+i*.251,1.542,.59-.106*i,.59-.106*i,.21,[orange,teal,0xffc857][i]);
      oval(2.863,.953,1.542,.283,.28,.28,ivory);
    }
    function petRoom(){
      if(room.cap===4){
        bed(-1.717,-1.197,2.258,main);
        bed(1.038,-1.196,1.182,teal,0,true);
        bed(2.532,-1.196,1.182,accent,0,true);
        rug(-.091,1.45,3.245,2.067,0x89bfac);
        pet(-.365,1.519);
        crate(2.921,1.548);
        shelf(-3.327,1.487,1.879,pi/2);
        table(1.301,1.278,.49,.407);return;
      }
      const theme=id==="petMbti",vip=id==="petVip";
      const cloth=theme?0xbc6381:vip?0x395681:teal;
      rug(-1.242,-.487,3.837,4.413,theme?0xeba7a9:0x719ba4);
      bed(-1.261,-1.22,vip?2.495:2.285,cloth);
      side(-2.975,-2.044);
      if(vip){
        wheels(1.968,1.523,true);
        box(3, .669,-2.033,1.25,1.237,1.102,linen,.132);
        box(3,.653,-1.487,.933,.923,.059,0x345361,.028);
        ring(3,.652,-1.441,.37,.042,metal);
        cyl(3,.652,-1.444,.332,.332,.025,0x80c2cb).rotateX(pi/2);
        box(3,1.208,-1.482,.41,.068,.045,teal);
      }else{
        crate(3.001,1.806);
        shelf(2.571,-2.44,2.077);
      }
      sofa(3.226,-.114,-pi/2,1.811,cloth);
      table(1.748,-.14,.628,.533);
      pet(-.818,1.698);
      plant(-3.213,1.868);
      if(theme){
        for(let j=0;j<4;j++)box(-2.211+j*.632,.972,-1.517,.409,.42,.246,[accent,teal,main,0xffc15f][j],.063).rotateZ(j%2?.14:-.14);
        for(let i=0;i<4;i++)cyl(.253+i*.503,.153,2.173,.216,.222,.164,[accent,teal,main,0xffc15f][i]);
      }
    }
    function privateRoom(){
      const vip=id==="vip", twin=id==="suiteTwin"||id==="junior", luxury=vip||id==="suiteTwin";
      if(id==="accessible"){
        bed(-2.335,-1.146,1.415,main);bed(1.548,-1.146,1.454,teal);
        for(const x of [-3.059,2.317]){
          box(x,.993,-1.251,.072,.076,1.56,metal);
          for(const s of both)box(x,.723,-1.251+.698*s,.072,.591,.072,metal);
        }
        for(const z of [-2.244,0,2.244])box(-3.699,.967,z,.41,.074,.074,metal);
        box(-3.504,.967,0,.073,.073,5.147,teal);
        wheels(2.037,1.608,false);
        side(3.073,-2.093);return;
      }
      if(id==="familyBed"){
        rug(0,-.916,7.225,3.37,0x688c99);
        for(let i=0;i<4;i++)bed((i-1.5)*1.724,-1.316,1.324,i%2?main:teal);
        sofa(-2.617,2.023,pi,1.816,main);
        table(.034,1.545,.691,.547);shelf(3.259,1.64,1.794,-pi/2);return;
      }
      if(id==="suiteInside") {
        bed(-2.341,-.146,2.351,main,pi/2);
        side(-3.107,1.724);side(-3.107,-1.956);
        shelf(1.918,-2.347,2.145);
        rug(1.561,.382,3.468,3.082,0xa87258);
        sofa(2.911,.518,-pi/2,2.396,main);table(1.304,.501);plant(.521,2.145);return;
      }
      if(vip) {
        rug(-.608,-.089,4.301,4.917,0x537888,brass);
        bed(-.608,-1.302,2.597,main);side(-2.526,-2.106);side(1.337,-2.106);
        box(-.608,.17,.709,1.916,.249,.573,wood);box(-.608,.418,.709,2.127,.261,.669,main,.124);
        for(let i=-2;i<=2;i++)cyl(-.608+.386*i,.554,.709,.03,.03,.013,brass);
        sofa(3.062,.623,-pi/2,2.974,teal);table(1.679,.89,.59,.553);
        sofa(-3.033,.538,pi/2,1.824,main);plant(2.968,-2.125,1.2);plant(-3.111,2.163,.747);
        return;
      }
      if(twin||id==="deluxe") {
        const triple=id==="deluxe";
        bed(-1.938,-1.172,triple?2.06:1.514,main);
        bed(.683,-1.172,1.428,triple?teal:main);
        side(-.467,-2.146);
        shelf(2.846,-2.337,1.774);
        rug(-.537,1.584,4.627,2.171,0x7fa59c);
        if(luxury||triple)sofa(3.105,.268,-pi/2,2.543,main);
        else sofa(2.946,.546,-1.248,1.286,teal);
        table(1.638,.998,.624,.63);plant(-3.114,1.922,.94);
        if(luxury)box(-.954, .363,1.43,1.851,.609,.748,teal,.161);
        return;
      }
      if(queen){
        bed(1.772,-1.187,2.202,main);
        side(3.393,-2.174);
        sofa(-2.567,-1.592,.519,1.854,teal);
        sofa(-2.62,1.591,2.365,1.184,main);
        table(-1.719,.036,.697,.69);plant(2.819,1.862,1.049);
      }else{
        rug(-1.251,-.916,3.949,3.669,0x70989b);
        bed(-1.332,-1.257,2.354,main);
        side(-3.191,-2.086);side(.485,-2.086);
        shelf(2.643,-2.39,1.963);
        if(vesselKey==="q1"){
          sofa(2.578,-.593,-1.113,1.26,teal);
          sofa(.794,1.94,2.438,1.26,main);
          table(1.934,.767,.726,.718);
        }else{
          sofa(2.987,.711,-pi/2,2.254,teal);
          table(1.418,.683,.621,.613);
          box(-1.356,.273,1.082,1.837,.46,.621,main,.143);
        }
        plant(-3.009,1.906,1.031);
      }
    }
    art(2.89,2.081,-2.875,0,id==="petMbti"?0xe66b94:accent);
    if(!["bed","petBed","kids"].includes(id))art(-2.89,2.056,-2.875,0,orange);
    if(fast||["chair","premiumChair","petChair"].includes(id))seatRoom();
    else if(["eco","panorama","familyFloor","petEco"].includes(id))floorRoom();
    else if(id==="bed"||id==="petBed")bunkRoom();
    else if(id==="kids")kidRoom();
    else if(room.pet)petRoom();
    else privateRoom();
  };
})();
