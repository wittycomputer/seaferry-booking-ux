(() => {
  "use strict";
  // The origin is amidships. +X is the bow, +Y up, the waterline is Y=-0.90.
  // Photo references (geometry is an interpretation, not a shipyard drawing):
  // Q1 https://www.donga.com/news/Society/article/all/20250419/131446725/2
  // Q2 https://www.donga.com/news/Society/article/all/20240227/123726077/1
  // QM https://v.daum.net/v/20260427170002030
  // SM https://www.chosun.com/special/special_section/2022/03/31/M7C457IQNNHPNE3OKVYJNO7BKY/
  // SM https://www.shipfinder.com/ship/detail/mmsi/352978244
  globalThis.buildExterior=function buildExterior(kit,ship){
    const T=THREE,{box:b,cyl:c,ball:o}=kit, pi=Math.PI;
    // The viewer has already selected its rendering context before creating the ship.
    const software=typeof document==="undefined"||!!document.getElementById("voy-canvas")?.getContext("2d");
    const sm=ship==="sm",qm=ship==="qm",second=ship==="q2";
    const white=0xf4f7f7,pearl=0xe1e9ef,grey=0xbac8d4,blue=0x163f80,navy=0x0b285b,red=0xc01a43;
    const dark=0x1c3446,sea=0x447c9f,glass=0x173449,roof=0x94b8d2,metal=0xb4c6d0,orange=0xea6728;
    const sides=[1,-1],lerp=(a,b,t)=>a+(b-a)*t;
    function geom(p,idx,color,uv,tex) {
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setIndex(idx);
      if(uv)g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
      g.computeVertexNormals();
      const windowPane=color===glass,painted=[white,pearl,blue,navy,red,roof].includes(color);
      const mat=tex?new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,alphaTest:.05}):new T.MeshStandardMaterial({
        color,roughness:windowPane?.16:painted?.422:.55,metalness:windowPane?.31:painted?.084:.09,side:T.DoubleSide,
        emissive:windowPane?0x112e42:0,emissiveIntensity:.44
      });
      if(!tex&&painted) {
        // Cooler paint near the water, a subdued reflectance transition up the hull.
        const rgb=[];
        for(let i=1;i<p.length;i+=3) {
          const k=Math.max(0,Math.min(1,(.822-p[i])/1.68));
          rgb.push(1-.344*k,1-.161*k,1-.049*k);
        }
        g.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
        mat.vertexColors=true;
      }
      const mesh=new T.Mesh(g,mat);kit.group(mesh);return mesh;
    }
    // A closed loft through a series of waterplanes, each [height, transom, stem, half-beam].
    // The beam profile is defined along the ship's length, so each section has its own rake.
    const hull=[[0,.86],[.013,.955],[.04,.997],[.09,1],[.724,1],[.79,.98],[.843,.904],[.887,.802],[.923,.652],[.956,.46],[.983,.236],[1,.014]];
    const upper=[[0,.913],[.014,.987],[.036,1],[.875,1],[.931,.978],[.977,.888],[1,.746]];
    const block=[[0,.91],[.019,1],[.96,1],[1,.88]];
    function loft(levels,col,profile=upper,shift=0) {
      const p=[],idx=[],last=profile.length-1,span=2*profile.length;
      for(const [y,start,end,beam] of levels){
        for(const side of sides)for(const [t,k] of profile)p.push(lerp(start,end,t),y,shift+side*beam*k);
      }
      const q=(a,d,e,f)=>idx.push(a,d,e,a,e,f);
      for(let j=0;j<levels.length-1;j++){
        const i=j*span,k=i+span,m=i+last+1;
        for(let t=0;t<last;t++){
          q(i+t,i+t+1,k+t+1,k+t);
          q(m+t,m+t+span,m+t+span+1,m+t+1);
        }
        q(i,k,m+span,m);
        q(i+last,m+last,m+last+span,k+last);
      }
      for(let t=0;t<last;t++){
        const i=(levels.length-1)*span+t,k=i+last+1;
        q(i,i+1,k+1,k);q(t,t+last+1,t+last+2,t+1);
      }
      return geom(p,idx,col);
    }
    const interp=(arr,t)=>{
      const j=arr.findIndex(a=>a[0]>=t);
      if(j===0)return arr[0][1];if(j<0)return arr[arr.length-1][1];
      return lerp(arr[j-1][1],arr[j][1],(t-arr[j-1][0])/(arr[j][0]-arr[j-1][0]));
    };
    // Stroke both sides of a curved hull using the same waterplane used to build it.
    function paint(side,from,to,limits,beam,col,pad=.013,steps=60) {
      const p=[],idx=[];
      for(let i=0;i<=steps;i++){
        const t=i/steps,x=lerp(from,to,t);
        for(const y of limits(t))p.push(x,y,side*(beam(x,y)+pad));
        const j=2*i;
        if(i>0)idx.push(...(side===1?[j-2,j,j+1,j-2,j+1,j-1]:[j-2,j+1,j,j-2,j-1,j+1]));
      }
      geom(p,idx,col);
    }
    function rod(a,z,r,col){
      const u=new T.Vector3(...a),v=new T.Vector3(...z),mid=u.clone().lerp(v,.5);
      const m=c(mid.x,mid.y,mid.z,r,r,u.distanceTo(v),col);
      m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());
    }
    function guard(x1,x2,y,z,step=.38,h=.143) {
      const n=Math.ceil((x2-x1)/step);
      for(let i=0;i<=n;i++)b(lerp(x1,x2,i/n),y+h/2,z,.018,h,.018,white,0);
      for(const k of [.48,1])b((x1+x2)/2,y+k*h,z,x2-x1,.018,.021,white,0);
    }
    const windowPaint=[glass,0x244c64,0x34526a,0x31536c,0x15364c,0x23415a,0x4f6776];
    function ports(x1,x2,n,y,z,w,h,col=glass){
      for(let i=0;i<n;i++){
        const idx=(Math.abs(Math.round(x1*9+y*4))+i*3)%windowPaint.length;
        const m=b(lerp(x1,x2,i/(n-1)),y,z,w,h,.025,col===glass?windowPaint[idx]:col,.011);
        m.material.roughness=.21;m.material.metalness=.26;
      }
    }
    // Painted lettering is generated locally. No photos or remote fonts are used on the model.
    function decal(side,x,y,z,w,h,label,script=false,color="#133662",slant=0){
      if(software)return;
      const img=document.createElement("canvas");
      img.width=1024;img.height=208;
      const ctx=img.getContext("2d");
      ctx.font=script?'italic bold 153px Georgia,"Times New Roman",serif':'italic bold 156px "Arial","Malgun Gothic",sans-serif';
      ctx.textBaseline="middle";
      const width=ctx.measureText(label).width;
      ctx.translate(21,105);ctx.scale(955/width,1);
      ctx.fillStyle=color;ctx.fillText(label,0,0);
      if(script&&label.startsWith("Q")){
        ctx.fillStyle="#c51c47";ctx.fillText("Q",0,0);
      }
      const tex=new T.CanvasTexture(img);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
      const mesh=geom([-w/2,-h/2,0,w/2,-h/2,0,w/2,h/2,0,-w/2,h/2,0],[0,1,2,0,2,3],white,[0,0,1,0,1,1,0,1],tex);
      mesh.position.set(x,y,z*side);mesh.rotation.y=side<0?pi:0;mesh.rotateZ(slant*side);mesh.renderOrder=2;
    }
    function radar(x,y,s=1,z=0) {
      c(x,y+.334*s,z,.034,.085,.717*s,white);
      for(const i of sides)rod([x-.118*s,y,z+i*.184*s],[x,y+.545*s,z],.015,grey);
      b(x,y+.535*s,z,.106,.046,.771*s,white);
      b(x,y+.696*s,z,.524*s,.069,.079,metal);
      b(x+.024,y+.794*s,z,.083,.048,.374*s,white);
      c(x,y+.821*s,z,.011,.019,.419*s,metal);
      o(x,y+1.036*s,z,.032,.037,.032,red);
    }
    function antenna(x,y,z,h=.38){
      c(x,y+h*.5,z,.009,.022,h,metal);o(x,y+h,z,.017,.02,.017,white);
    }
    function pennant(x,y,z) {
      // A small swallowtail at the jackstaff, with two folds running downwind.
      const strip=(start,end,color)=>{
        const points=[],faces=[];
        for(let j=0;j<=9;j++){
          const a=j/9;
          for(const edge of [start,end]){
            const taper=1-.25*a;
            const cut=.127*Math.pow(a,4)*(1-Math.abs(edge));
            points.push(x-a*.524+cut,y+.132*edge*taper-.038*a+.014*Math.sin(a*5),z+.053*Math.sin(a*8.2));
          }
          const k=j*2;
          if(j)faces.push(k-2,k-1,k,k-1,k+1,k);
        }
        geom(points,faces,color);
      };
      strip(0,1,white);strip(-1,0,red);
    }
    function lifeRing(x,y,z) {
      const loop=new T.Mesh(new T.TorusGeometry(.08,.023,6,22),new T.MeshStandardMaterial({color:orange,roughness:.61}));
      loop.position.set(x,y,z);kit.group(loop);
      for(const s of sides){
        b(x+.079*s,y,z,.05,.034,.047,ivory,.009);
        b(x,y+.079*s,z,.036,.05,.047,ivory,.009);
      }
    }
    function roofHatch(x,y,z){
      b(x,y+.038,z,.384,.079,.26,grey,.013);
      b(x,y+.087,z,.402,.024,.284,pearl,.009);
      for(let j=-2;j<=2;j++)b(x+.061*j,y+.104,z,.024,.012,.196,0x6d8797,.003);
    }
    function dome(x,y,z,r=.113) {
      c(x,y+.075,z,r*.75,r*.91,.17,grey);
      o(x,y+.175,z,r,r*.976,r,white);
    }
    function lifeboat(x,y,z,s=1) {
      for(const d of sides) {
        b(x+.268*s*d,y-.022,z-.086*Math.sign(z),.039,.289*s,.056,white);
        b(x+.268*s*d,y+.111*s,z,.036,.037,.188,grey);
      }
      o(x,y,z,.387*s,.123*s,.096*s,orange);
      o(x,y+.076*s,z,.264*s,.073*s,.077*s,ivory);
      for(let i=-1;i<=1;i++)b(x+.097*s*i,y+.107*s,z+.064*s*Math.sign(z),.067*s,.036*s,.018,glass,.004);
    }
    const ivory=0xffecd2;
    function ramp(x,y,w,h) {
      b(x,y,0,.045,h+.083,w+.124,grey);
      b(x-.031,y,0,.035,h,w,pearl);
      for(let i=-3;i<=3;i++)b(x-.062,y,i*w/7,.03,h,.027,white);
      for(const i of sides)b(x-.068,y+i*h*.35,0,.036,.04,w,grey);
      for(const i of sides)b(x-.08,y+h*.47,i*(w*.5+.042),.052,.05,.049,orange);
    }
    function funnel(x,y,l,h) {
      const y1=y+h*.746,y2=y+h;
      const profile=[[0,.67],[.09,1],[.807,1],[1,.75]];
      const half=sm?.244:.414;
      loft([[y,x-l*.56,x+l*.569,half],[y1,x-l*.44,x+l*.224,half]],white,profile);
      loft([[y1,x-l*.44,x+l*.224,half],[y2,x-l*.421,x+l*.137,half*.91]],second?red:blue,profile);
      for(const i of sides) {
        for(let j=-1;j<=1;j++)b(x-l*.12+j*.028,y+h*(.397+.082*j),i*(half+.009),l*.248,.046*h,.027,blue,.008,-.02);
        b(x-l*.142,y+h*.53,half*i*.99,.105,.125,.051,white,.017).rotateZ(-.56);
        for(const j of [-1,0,1])c(x-l*.105+j*l*.126,y+h+.033,i*half*.43,.059*l,.064*l,.17+(j===1?.044:0),dark);
      }
      b(x-l*.206,y2,0,l*.68,.053,half*2.07,dark);
      b(x-l*.206,y2+.031,0,l*.69,.024,half*2.1,second?red:blue);
    }


    function bridge(x,y,w,len) {
      const left=x-len/2,right=x+len/2;
      loft([[y,left,right,w*.88],[y+.133,left-.015,right+.052,w*.958]],white,block);
      loft([[y+.133,left-.015,right+.052,w*.958],[y+.321,left-.053,right+.127,w]],glass,block);
      loft([[y+.321,left-.067,right+.152,w+.018],[y+.378,left-.073,right+.152,w+.018]],white,block);
      for(let j=-6;j<=6;j++)rod([right+.054,y+.131,j*w*.135],[right+.131,y+.322,j*w*.141],.012,pearl);
      for(const side of sides)for(let j=0;j<5;j++)rod([lerp(left,right,j/4),y+.129,side*w*.964],[lerp(left,right,j/4),y+.32,side*w],.012,pearl);
      for(const side of sides) {
        antenna(x+.19,y+.374,w*.82*side,.298);
        b(x+.177,y+.406,w*.942*side,.118,.074,.073,side===1?0x069076:red);
      }
    }
    function carFerry(){
      const span=1.263;
      const levels=[[-.923,-4.821,4.391,1.121],[-.855,-4.86,4.42,1.189],[-.727,-4.907,4.53,span],[.423,-4.907,4.986,span]];
      loft(levels.slice(0,3),0xa43736,hull);loft(levels.slice(2),white,hull);
      const profile=(x,y)=>span*interp(hull,(x+4.907)/(lerp(4.53,4.986,(y+.727)/1.15)+4.907));
      const sideBeam=qm?1.198:1.239;
      const baseA=qm?-4.414:-4.861,baseB=qm?3.569:3.482;
      const five=[[.42,baseA,baseB,sideBeam],[.861,baseA+.071,baseB-.24,sideBeam]];
      const six=[[.86,qm?-3.984:-4.746,baseB-.25,sideBeam-.055],[1.296,qm?-3.731:-4.432,baseB-.483,sideBeam-.055]];
      const seven=[[1.293,qm?-3.48:second?-1.682:-1.081,baseB-.476,1.075],[1.697,qm?-3.148:second?-1.58:-.964,baseB-.667,1.075]];
      loft(five,white);loft(six,white);loft(seven,pearl);
      loft([six[1],[1.319,six[1][1],six[1][2],six[1][3]]],roof);
      loft([seven[1],[1.741,seven[1][1],seven[1][2],1.079]],roof);
      ramp(-4.893,-.068,1.154,1.171);
      for(const s of sides) {
        // Two sweeping side bands taper into the script at midship.
        const aft=qm?-2.394:-2.029,front=qm?2.301:1.827;
        const sweep=t=>-.377+.24*Math.cos((t-1)*pi);
        paint(s,-4.794,aft,t=>[sweep(t)-.091,sweep(t)+.046+.151*(1-t)],profile,qm?red:blue);
        paint(s,-4.768,aft,t=>[sweep(t)-.108-.216*t,sweep(t)-.099],profile,qm?blue:red);
        const wave=t=>-.249-.174*Math.sin(t*pi*1.47);
        paint(s,front,4.522,t=>[wave(t)-.125-.157*t,wave(t)+.21*t],profile,navy);
        paint(s,front,4.236,t=>[wave(t*.893)+.013+.181*t,wave(t*.893)+.165+.039*t],profile,red);
        decal(s,qm?-.065:-.084,-.191,span+.016,qm?4.57:3.844,.854,qm?"Queen mary":"Queen Jenuvia",true);
        if(!qm)decal(s,-3.234,.186,span+.015,2.33,.272,"Seaworld ferries");
        else ports(-3.809,-2.847,5,.191,span*s,.117,.151);
        for(let j=0;j<3;j++)b(1.88+j*.134,.283,span*s,.063,.116,.028,glass);
        const tag=qm?"퀸메리":second?"퀸제누비아Ⅱ":"퀸제누비아";
        // The name follows the flatter forward section of the hull.
        decal(s,2.339,.111,span+.013,.661,.167,tag,false);
        if(!qm){
          b(-3.571,.669,s*sideBeam,1.852,.204,.034,glass,.016);
          for(let j=-5;j<=5;j++)b(-3.571+j*.159,.665,s*(sideBeam+.017),.023,.217,.025,grey);
          if(second){
            b(-3.442,.815,s*(sideBeam+.018),2.172,.057,.026,red);
            b(-3.411,.528,s*(sideBeam+.018),1.997,.041,.026,blue);
          }
        }
        const z=s*sideBeam;
        if(qm)ports(-3.738,-2.502,5,.642,z,.155,.19);
        for(const [start,end,n] of [[-2.328,-1.57,4],[-1.31,-.412,5],[-.168,.484,4],[.781,1.413,4],[1.71,2.128,3]])
          ports(start,end,n,.639,z,qm?.138:.124,qm?.17:.143);
        ports(qm?-3.32:-4.06,2.063,qm?20:26,1.068,s*(sideBeam-.055),qm?.089:.083,.111);
        ports(seven[1][1]+.23,1.934,qm?24:second?19:16,1.526,s*1.075,.116,.11);
        b(.527,1.331,s*1.088,3.712,.051,.028,blue,.008);
        guard(seven[1][1]+.101,2.116,1.74,s*1.009,.361,.133);
        if(!qm)guard(-4.227,-1.61,1.316,s*1.124,.32,.149);
        for(const x of qm?[-2.817,-1.927]:[-2.513,-1.62])lifeboat(x,1.36,s*1.214,.869);
        // Stern service hatches and hull rubbing strake.
        b(-4.533,.024,1.26*s,.212,.259,.026,glass);
        for(let i=0;i<3;i++)b(-4.609+i*.085,.018,1.278*s,.012,.242,.012,metal);
        b(-.579,-.711,s*1.267,7.791,.039,.034,0x95303b,.008);
        // Foredeck safety rails follow the curved stem rather than a rectangular outline.
        const rail=t=>[lerp(3.194,4.944,t),.562,s*(profile(lerp(3.194,4.944,t),.42)-.051)];
        for(let i=0;i<8;i++){
          const A=rail(i/8),B=rail((i+1)/8);
          rod(A,B,.014,white);rod([A[0],.415,A[2]],A,.012,white);
        }
        for(const x of [3.558,4.032]){
          c(x,.483,.338*s,.094,.11,.123,dark);
          c(x,.566,.338*s,.108,.108,.05,grey);
        }
        const bowX=4.187;
        o(bowX,.018,s*(profile(bowX,.018)+.023),.118,.081,.029,glass).rotation.y=s*.565;
        rod([3.259,.861,.779*s],[3.474,.471,.736*s],.019,grey);
        lifeRing(-.43,1.86,s*1.035);
        roofHatch(qm?-1.239:1.806,1.741,.608*s);
        if(!qm){
          b(-3.926,1.362,.504*s,.339,.082,.393,metal,.032);
          c(-3.926,1.438,.504*s,.104,.109,.104,0x456778);
          c(-3.926,1.498,.504*s,.143,.143,.027,pearl);
        }
      }
      if(!qm){
        b(-4.833,.616,0,.04,.167,1.786,glass);
        for(let j=-5;j<=5;j++)b(-4.851,.612,j*.166,.034,.186,.019,white);
      }
      // Raked bridge, tall aft funnel and the antenna farm.
      bridge(qm?2.655:2.565,1.721,qm?1.271:1.221,qm?1.204:1.052);
      radar(qm?2.06:2.378,2.099,.911);
      antenna(4.541,.427,0,.66);
      pennant(4.543,.917,0);
      const stackX=qm?-2.401:second?-2.918:-2.602;
      funnel(stackX,qm?1.739:1.315,qm?1.22:1.512,qm?.777:1.127);
      for(const side of sides){
        dome(1.315,1.744,.579*side,.157);
        b(.909,1.823,.753*side,.242,.163,.229,white);
        for(let j=0;j<3;j++)b(.892,1.782+j*.036,.873*side,.2,.014,.013,grey);
        b(-.598,1.806,.618*side,.287,.117,.242,pearl);
      }
      if(second){
        c(.078,1.748,0,.409,.409,.016,0xf2cb57);
        c(.078,1.761,0,.352,.352,.017,0x71a3bf);
        for(const i of sides)b(.078,1.775,i*.114,.374,.016,.062,white);
        b(.078,1.775,0,.056,.016,.232,white);
      }else{
        b(.153,1.807,0,.812,.154,.814,white);
        b(.153,1.899,0,.841,.043,.853,grey);
        for(let i=-2;i<=2;i++)b(.153+i*.143,1.929,0,.039,.026,.653,pearl);
      }
      for(const side of sides)antenna(qm?-1.49:-4.147,qm?1.745:1.324,side*.683,.492);
      if(qm){
        b(-4.477,.465,0,.837,.089,2.383,roof);
        for(const s of sides)guard(-4.793,-4.237,.51,s*1.127,.159);
      }
    }


    function catamaran(){
      // Separate wave-piercing hulls and an open tunnel between them.
      const lower=[[0,.76],[.048,.974],[.116,1],[.786,1],[.92,.69],[1,.035]];
      const flat=[[0,.919],[.047,1],[.789,1],[.874,.997],[.906,.938],[.953,.637],[1,.075]];
      const sweep=[[0,.816],[.037,.978],[.123,1],[.738,1],[.854,.923],[.948,.672],[1,.172]];
      const beam=(x,y)=>1.272*interp(flat,(x+4.748)/(lerp(4.262,5,(y+.45)/.969)+4.748));
      for(const s of sides){
        const z=s*.987;
        loft([[-.934,-4.578,3.988,.207],[-.844,-4.78,4.145,.255],[-.692,-4.846,4.232,.266]],blue,lower,z);
        loft([[-.692,-4.846,4.232,.265],[-.439,-4.777,4.141,.275],[-.204,-4.636,3.677,.236]],white,lower,z);
      }
      loft([[-.45,-4.748,4.262,1.272],[.519,-4.748,5,1.272]],white,flat);
      loft([[.516,-4.426,4.609,1.219],[.713,-4.339,4.312,1.218]],pearl,sweep);
      loft([[.706,-4.316,4.313,1.219],[1.071,-4.103,3.614,1.195]],glass,sweep);
      loft([[1.068,-4.114,3.642,1.204],[1.163,-4.016,3.367,1.196]],white,sweep);
      loft([[1.162,-3.975,3.355,1.172],[1.204,-3.94,3.228,1.148]],pearl,sweep);
      const strip=(x,y)=>1.215*interp(sweep,(x+4.312)/(lerp(4.313,3.614,(y-.706)/.365)+4.312));
      for(const s of sides) {
        const curve=t=>-.347+.762*t+.114*Math.sin(t*pi);
        paint(s,-4.529,4.917,t=>[curve(t)-.102*Math.sin(t*pi),curve(t)+.142*Math.sin(t*pi)],beam,0x196db1,.014);
        paint(s,-4.496,4.739,t=>[curve(t)-.236*Math.sin(t*pi)-.033,curve(t)-.118*Math.sin(t*pi)-.018],beam,0xda3764,.016);
        for(const x of [-3.21,-1.803,-.403,.983,2.294])b(x,.893,s*(strip(x,.893)+.007),.066,.373,.043,metal);
        for(let i=0;i<3;i++)b(-3.954+i*.164,.15,s*1.28,.114,.268,.029,dark);
        b(-3.524,.167,s*1.281,.291,.506,.029,grey);
        for(let k=0;k<6;k++)b(-3.523,.032+k*.063,s*1.303,.273,.026,.016,dark);
        b(2.711,.076,s*1.262,.223,.245,.032,glass);
        decal(s,-2.857,.288,1.292,1.177,.214,"Seaworld ferries");
        decal(s,-.687,.054,1.341,1.997,.272,"Santa Monica",true,"#ffffff",.104);
        b(1.759,.864,s*1.216,1.39,.295,.038,white,.026);
        decal(s,1.758,.864,1.243,1.352,.269,"산타모니카 1");
        for(let i=0;i<3;i++)b(3.484-i*.086,.153+i*.075,s*(beam(3.484-i*.086,.153+i*.075)+.02),.318,.041,.044,blue,.009,s*.508);
        lifeboat(-3.153,.766,s*1.224,.827);
        guard(-3.807,.557,1.205,s*1.114,.365,.127);
        b(-4.643,.389,.856*s,.692,.1,.501,metal);
        for(let i=0;i<3;i++)c(-4.829+.211*i,.618,.874*s,.023,.023,.408,white);
        o(-1.99,.193,1.296*s,.353,.32,.015,0xffbc34);
        for(let i=0;i<3;i++)b(-1.99,.08+i*.077,1.315*s,.627,.038,.01,0xed6232);
        b(-2.103,.193,s*1.331,.041,.387,.014,navy).rotateZ(.179);
        for(const sign of sides)for(let j=0;j<2;j++)
          o(-2.139+sign*.084,.347+j*.055,s*1.336,.128,.033,.012,navy).rotateZ(sign*(.36+j*.48));
      }
      ramp(-4.784,-.006,1.073,.749);
      b(-4.481,.845,0,.965,.093,2.318,white);
      for(const s of sides)guard(-4.822,-4.17,.891,s*1.118,.193,.176);
      bridge(1.472,1.201,.873,1.711);
      radar(1.446,1.582,.821);
      antenna(3.095,1.198,0,.572);
      antenna(-1.743,1.208,0,.881);
      pennant(-1.743,1.945,0);
      b(-1.737,1.792,0,.056,.053,.861,white);
      funnel(-2.716,1.196,.839,.486);
      for(const s of sides){
        dome(-.326,1.206,.532*s,.125);
        b(.073,1.281,.632*s,.397,.138,.243,white);
        lifeRing(-.966,1.302,s*1.131);
        roofHatch(-1.378,1.203,.668*s);
      }
    }
    // Orthographic full-screen water pass. Reconstruct the intersection with Y=-0.90
    // in vessel space so the wakes stay attached when orbiting or zooming.
    function ocean(){
      if(software)return;
      const water=new T.ShaderMaterial({
        uniforms:{cat:{value:sm?1:0}},
        depthTest:false,depthWrite:false,toneMapped:false,
        vertexShader:`
          varying vec2 waterP;
          varying vec2 screenP;
          varying vec3 eye;
          varying float horizon;
          void main() {
            vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
            vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
            eye=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
            vec3 p=cameraPosition+right*position.x/projectionMatrix[0][0]+up*position.y/projectionMatrix[1][1];
            waterP=p.xz-(p.y+.90)*eye.xz/max(.055,eye.y);
            screenP=position.xy;
            horizon=.19+1.79*eye.y+max(0.,projectionMatrix[1][1]-.28)*2.1;
            gl_Position=vec4(position.xy,.9999,1.);
          }
        `,
        fragmentShader:`
          varying vec2 waterP;
          varying vec2 screenP;
          varying vec3 eye;
          varying float horizon;
          uniform float cat;
          float rand2(vec2 p){
            vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
            q+=dot(q,q.yzx+33.33);
            return fract((q.x+q.y)*q.z);
          }
          float noise(vec2 p) {
            vec2 d=floor(p),f=fract(p);
            f=f*f*(3.-2.*f);
            return mix(mix(rand2(d),rand2(d+vec2(1.,0.)),f.x),mix(rand2(d+vec2(0.,1.)),rand2(d+1.),f.x),f.y);
          }
          float sq(float x){return x*x;}
          float beam(float x) {
            return 1.18*(1.-pow(smoothstep(2.0,4.64,x),1.9));
          }
          float hull(vec2 p) {
            return max(max(p.x-4.46,-p.x-4.86),abs(p.y)-beam(p.x));
          }
          void main() {
            vec2 uv=screenP*.5+.5;
            float skyline=horizon-screenP.y;
            float shine=exp(-sq((uv.x-.77)*3.9));
            vec3 mist=mix(vec3(.756,.865,.917),vec3(1.,.946,.836),.52*shine);
            if(skyline<0.) {
              float cloud=noise(uv*vec2(4.,16.))*.54+noise(uv*vec2(12.,48.))*.29+noise(uv*vec2(21.,92.))*.17;
              vec3 sky=mix(mist,vec3(.373,.677,.864),smoothstep(.0,.5,-skyline));
              sky=mix(sky,vec3(1.,.983,.93),smoothstep(.51,.84,cloud)*.57);
              float coast=(.009+.036*noise(vec2(15.*uv.x,12.))+.009*noise(vec2(51.*uv.x,3.)))*smoothstep(.06,.5,abs(uv.x-.63));
              sky=mix(sky,vec3(.391,.612,.711),.27*(1.-smoothstep(coast,coast+.007,-skyline)));
              gl_FragColor=vec4(sky,1.);
              return;
            }
            vec2 p=waterP;
            vec2 q=vec2(p.x+.22*p.y,p.y-.19*p.x);
            float swell=noise(q*vec2(.42,.82));
            float a=noise(q*vec2(1.4,4.2)+2.7*swell);
            float b=noise(q*vec2(3.3,10.5)+1.8*a);
            float c=noise(q*vec2(11.,27.)+1.1*b);
            float d=noise(q*vec2(26.,55.)+.8*c);
            float w=a*.3+b*.38+c*.212+d*.108;
            float ridge=sin(q.y*38.+q.x*1.8+11.*a+6.*b+1.3*c)*.5+.5;
            float sun=exp(-sq((uv.x-.77)*6.));
            float fade=smoothstep(.005,.26,skyline);
            float refl=smoothstep(.1,.83,uv.y)*(.28+.72*sun);
            // Calm blue water, broad low-frequency swells and fine, broken highlights.
            vec3 color=mix(vec3(.024,.209,.352),vec3(.083,.477,.617),.36+.43*uv.y+.18*swell);
            color+=vec3(.037,.11,.14)*(swell-.47);
            color+=vec3(.75,.86,.89)*((w-.486)*.32+(ridge-.5)*.043)*(.29+.71*fade);
            color=mix(color,vec3(.6,.82,.87),.26*refl);
            float glitter=smoothstep(.745,.947,b*.31+c*.32+d*.24+ridge*.2);
            color+=vec3(1.,.947,.799)*(glitter*(.37+refl)+sun*.053);
            // Distorted waterline shadow and a soft reflection of the hull.
            vec2 chop=p+vec2(c-.5,b-.5)*.24;
            float dist=hull(chop);
            float shade=1.-smoothstep(-.12,.47,dist);
            color*=1.-shade*.46;
            float shore=clamp(1.-eye.y,0.,1.);
            vec2 offset=eye.xz/max(.28,eye.y);
            vec2 reflected=chop-(.48+1.08*(w-.44))*offset;
            float metal=(1.-smoothstep(-.48,.23,hull(reflected)))*shore;
            color=mix(color,vec3(.51,.709,.722),metal*(.22+.68*w));
            color=mix(color,vec3(.39,.342,.36),(1.-smoothstep(-.21,.22,hull(chop-offset*(.17+.18*b))))*shore*.4);
            // Bow waves, Kelvin arms and the two turbulent propeller streams.
            float x=p.x,z=abs(p.y),aft=max(0.,-x-4.41);
            float ch=noise(p*vec2(6.7,13.4)+a*1.7);
            float fr=noise(p*vec2(23.,37.)+1.96*ch);
            float breakup=.41*ch+.34*fr+.25*d;
            float splash=(breakup-.5)*.53;
            float edge=beam(x)+splash;
            float chin=mix(edge,1.19+splash,cat);
            float bow=exp(-sq((z-chin-.065)/.209))*smoothstep(1.37,3.67,x)*(1.-smoothstep(4.15-.29*cat,4.67-.29*cat,x));
            float skim=exp(-sq((z-edge-.067)/.146))*smoothstep(-5.,-4.56,x)*(1.-smoothstep(2.,4.38,x));
            float arm=1.12+(3.24-x)*.226+splash;
            float wave=exp(-sq((z-arm)/(.057+.025*max(0.,3.4-x))))*(1.-smoothstep(2.3,3.77,x))*exp(-.148*max(0.,2.46-x));
            float wake=exp(-sq((z-(.69+.225*cat+aft*.13)-splash)/(.467+aft*.16)))*exp(-.204*aft)*smoothstep(4.31,4.96,-x);
            float tail=exp(-sq((z-1.174-aft*.258-splash)/(.132+.092*aft)))*exp(-.17*aft)*smoothstep(4.13,4.93,-x);
            float wash=clamp(.854*wake+tail*.42+bow+.55*skim+.45*wave,0.,1.);
            float flecks=smoothstep(.31,.74,breakup);
            color=mix(color,vec3(.308,.756,.807),wash*.79);
            color=mix(color,vec3(.943,.996,1.),clamp(wash*(.193+1.36*flecks),0.,1.));
            color=mix(color,mist,.72*exp(-skyline*8.2)+.034);
            gl_FragColor=vec4(color,1.);
          }
        `
      });
      const plane=new T.Mesh(new T.PlaneGeometry(2,2),water);
      plane.frustumCulled=false;plane.renderOrder=-50;
      plane.userData.noShadows=true;plane.userData.water=true;
      kit.group(plane);
      spray();
    }
    // Fixed-seed spray makes the still model deterministic on each visit.
    function spray(){
      let seed=1027;
      const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const vertices=[],colors=[];
      for(const s of sides){
        for(let i=0;i<498;i++){
          const bow=i<262;
          const t=random(),f=random(),h=random();
          const x=bow?(sm?4.06:4.489)-t*1.836:-4.572-t*2.817;
          const v=Math.max(0,Math.min(1,(x-2)/2.64));
          const beam=sm?1.172:1.18*(1-Math.pow(v*v*(3-2*v),1.9));
          const z=bow?beam+.13+.235*(f-.5):.72+t*.456+(f-.5)*.78;
          const y=-.896+(.025+Math.pow(h,4)*(bow?.318:.182))*(1-t);
          vertices.push(x,y,z*s);colors.push(.72+f*.26,.916+f*.082,1);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
      g.setAttribute("color",new T.Float32BufferAttribute(colors,3));
      const foam=new T.Points(g,new T.PointsMaterial({size:1.58,vertexColors:true,opacity:.73,transparent:true,depthWrite:false,sizeAttenuation:false}));
      foam.userData.water=true;foam.userData.noShadows=true;kit.group(foam);
    }
    if(sm)catamaran();else carFerry();
    ocean();
  };
})();
