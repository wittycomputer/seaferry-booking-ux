(() => {
  "use strict";
  const images = new Map(), live = new Set();
  const clamp = x => Math.min(1,Math.max(0,x));
  function rng(seed) {
    return () => ((seed = (Math.imul(1664525,seed)+1013904223) >>> 0)/4294967296);
  }
  function canvas(w,h) {
    const c=document.createElement("canvas");
    c.width=w;c.height=h;
    return c.getContext("2d");
  }
  // Smooth seeded noise for the texture atlases, generated once and reused on subsequent visits.
  function field(seed) {
    const rand=rng(seed),grid=Float32Array.from({length:65536},rand);
    return (u,v) => {
      const x=Math.floor(u),y=Math.floor(v);
      u-=x;v-=y;u=u*u*(3-2*u);v=v*v*(3-2*v);
      const k=(y*256+x)&65535;
      return (grid[k]*(1-u)+grid[(k+1)&65535]*u)*(1-v)
           + (grid[(k+256)&65535]*(1-u)+grid[(k+257)&65535]*u)*v;
    };
  }
  function vista(side) {
    const w=side?576:896,h=320,ctx=canvas(w,h),pixels=ctx.createImageData(w,h),rgb=pixels.data;
    const n=field(side?17:27),rand=rng(side?77:52),horizon=171,sun=side?.32:.74;
    const bell=x=>Math.exp(-x*x);
    for(let x=0;x<w;x++) {
      const u=x/w,edge=Math.min(x,w-x);
      // Hazy volcanic ridge and two lower coastal foothills.
      const summit=side?.84:.32;
      const shape=bell((u-summit)/.148)*.72+bell((u-summit)/.37)*.28;
      const rugged=n(x*.03,1)*5+n(x*.09,1)*2+n(x*.4,5)*1.3;
      const peak=horizon-(side?36:53)*shape-rugged+4;
      const foothill=horizon-26*bell((u-(side?.68:.17))/.25)-rugged*.82+3;
      const coast=horizon-12*bell((u-(side?.88:.24))/.32)-rugged*.6+2;
      const haze=bell((u-sun)/.21);
      for(let y=0,i=x*4;y<h;y++,i+=w*4) {
        let r,g,b;
        if(y<horizon) {
          const v=y/horizon,blur=v**1.6,glow=haze*(.25+v*.75);
          r=42+147*blur+26*glow;g=140+86*blur+13*glow;b=213+31*blur+8*glow;
          const cloud=n(x/128,y/43)*.55+n(x/49,y/21)*.29+n(x/19,y/12)*.12+n(x/6,y/6)*.04;
          const amount=clamp((cloud-.49)*5)*clamp((v-.03)*3)*clamp((1-v)*3);
          const white=220+32*cloud;
          r+=(white-r)*amount;g+=(white+4-g)*amount;b+=(255-b)*amount;
          const mist=n(x*.005,y*.035)*12+haze*33;
          if(y>=peak) {r=97+mist;g=147+mist;b=180+mist;}
          if(y>=foothill) {r=71+mist;g=130+mist;b=149+mist;}
          if(y>=coast) {r=44+mist;g=104+mist;b=115+mist;}
          if(y>horizon-5&&y>coast&&n(x*.54,11)>.72&&rand()>.28){r=204;g=218;b=210;}
        } else {
          const v=(y-horizon)/(h-horizon),dir=x/(5+v*16);
          const wave=n(dir+y/7,y*.49)*.67+n(dir*.27,y*.19)*.33;
          const gleam=Math.max(0,wave-.57)*(90+550*bell((u-sun)/(.05+v*.14)));
          const light=wave*48+gleam+rand()*6;
          r=4+light*.77;g=82+light+v*45;b=143+light*.91+v*16;
          if(y===horizon) {r=139;g=194;b=213;}
        }
        const frame=.77+.23*clamp(Math.min(edge,y,h-y)/10);
        rgb[i]=r*frame;rgb[i+1]=g*frame;rgb[i+2]=b*frame;rgb[i+3]=255;
      }
    }
    ctx.putImageData(pixels,0,0);
    // Faint reflections in the glass stay inside the dark window reveal.
    const g=ctx.createLinearGradient(0,0,w,h*.43);
    [[0,.05],[.18,.012],[.19,.085],[.3,.025],[.7,.035],[.74,.12],[.75,.04],[1,.055]].forEach(([p,a])=>g.addColorStop(p,"rgba(255,255,255,"+a+")"));
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    return ctx.canvas;
  }
  function surface(kind) {
    const floor=kind==="floor", wood=kind==="wood"||floor;
    const w=floor?1024:wood||kind==="wall"?512:256,h=floor?608:256;
    const ctx=canvas(w,h),im=ctx.createImageData(w,h),rgb=im.data,n=field(93),rand=rng(453);
    for(let y=0,i=0;y<h;y++){
      const v=y/h, strip=Math.floor(y/32);
      for(let x=0;x<w;x++,i+=4){
        const u=x/w,edge=Math.min(u,1-u,v,1-v);
        let c;
        if(wood) {
          const knot=Math.exp(-(((x-100-740*n(strip,6))/47)**2+((y%32-16)/7)**2));
          const t=y+6*n(x/110,y/58)+2*n(x/77,y/17)+knot*5;
          const growth=Math.abs(Math.sin(t*.83+n(x/54,t/11)*3));
          c=174+33*n(x/100,t/13)+27*n(x/45,t/2)+growth*14+rand()*9;
          c-=23*knot+8*(growth<.22);
          if(floor) {
            const joint=(x+strip*151)%339;
            if(joint<2)c-=63;
            if(joint===2)c+=24;
            if(y%32===0)c-=26;
          }
        } else if(kind==="wall"){
          c=232+rand()*13+7*n(x/51,y/56);
          c-=33*Math.exp(-edge*19)+26*Math.exp(-(1-v)*12);
          if(x%82===0)c-=15;
        } else if(kind==="metal") {
          c=201+28*n(0,y*.88)+16*Math.sin(v*12)+rand()*8;
        } else {
          const weave=((x&2)===(y&2)?14:-14)+Math.sin(y*1.57)*10;
          const fold=n(u*13+1.8*n(u*7,v*3),v*3);
          c=191+weave+rand()*30+32*fold+10*n(x/10,y/11);
          c-=(kind==="linen"?52:30)*Math.exp(-edge*31);
          if(kind==="linen") c-=17*Math.abs(Math.sin(u*26+fold*5));
          if(kind==="rug") c-=((x+y)%37<3?12:0);
        }
        rgb[i]=c;rgb[i+1]=c;rgb[i+2]=wood?c-4:c;rgb[i+3]=255;
      }
    }
    ctx.putImageData(im,0,0);return ctx.canvas;
  }
  function texture(image,color=false) {
    const t=new THREE.CanvasTexture(image);
    if(color)t.colorSpace=THREE.SRGBColorSpace;
    t.anisotropy=2;
    live.add(t);
    t.addEventListener("dispose",()=>live.delete(t));
    return t;
  }
  const wood=new Set([0x805139,0xc99464,0x71503b,0xe0ad7c,0x704836,0xc7895c,0x804d34,0xd69a66,0x845036,0xd8a571,0xa77a58]);
  const metal=new Set([0xb7c9d2,0xd4a05a,0xdba45b,0x65798b,0xa5b8c2,0x305064]);
  const cloth=new Set([0x275071,0xe88745,0x147976,0xdba04d,0x35466d,0xd35f4d,0x136489,0xf38847,0x158785,0x214566,0x80cdc7,0xbc6381,0x395681,0x0e817e,0x156e91,0xbb6254,0x2e5980,0xaf394e,0x8550a9,0xec784d,0x143a55]);
  const linen=new Set([0xfff9e8,0xf2e9d6,0xfffdf6,0xf0dfc4,0xfffaf0,0xe7bd8a]);
  const wall=new Set([0xf7ecda,0xdfece9,0xf7e6d5,0xe9f0f4]);
  // Box faces in the rounded kit use a compressed UV range. Reproject their local positions.
  function uvBox(mesh,kind,cache) {
    const g=mesh.geometry,p=g.parameters;
    if(!g.isBoxGeometry && g.type!=="BoxGeometry")return;
    if(kind!=="floor"&&cache.has(g)){mesh.geometry=cache.get(g);return;}
    const geom=g.clone(),pos=geom.attributes.position,uv=geom.attributes.uv;
    const strip=Math.round(mesh.position.z/.316)+9;
    for(let i=0;i<pos.count;i++) {
      const face=Math.floor(i*6/pos.count),x=pos.getX(i)/p.width+.5,y=pos.getY(i)/p.height+.5,z=pos.getZ(i)/p.depth+.5;
      let u=face===0?1-z:face===1?z:face===5?1-x:x;
      let v=face===2?1-z:face===3?z:y;
      if(kind==="floor"){v=(18-strip+v)/19;}
      else if(kind==="wood" && (face<2?p.depth:p.width)<(face===2||face===3?p.depth:p.height)){[u,v]=[v,u];}
      uv.setXY(i,u,v);
    }
    mesh.geometry=geom;
    if(kind!=="floor")cache.set(g,geom);
  }
  // Soft contact under legs and cabinets, independent of the directional shadow map.
  function contacts(group,objects,open) {
    const ctx=canvas(512,384);
    ctx.translate(256,192);ctx.scale(64,64);
    if(!open){
      const edge=(w,h)=>{const g=ctx.createLinearGradient(0,0,0,.56);
        g.addColorStop(0,"rgba(0,0,0,.29)");g.addColorStop(.3,"rgba(0,0,0,.11)");g.addColorStop(1,"rgba(0,0,0,0)");
        ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      };
      ctx.save();ctx.translate(-4,-3);edge(8,.56);ctx.translate(0,6);ctx.rotate(-Math.PI/2);edge(6,.56);ctx.restore();
    }
    for(const o of objects) {
      const g=o.geometry.parameters,p=o.position;
      if(p.y<.07||!g||p.y-g.height/2>.12||p.y>1.3)continue;
      const w=g.width || g.radiusBottom*2,d=g.depth || g.radiusBottom*2;
      if(!w||!d||w>7||d>5.7)continue;
      ctx.save();ctx.translate(p.x,p.z);ctx.rotate(-o.rotation.y);
      ctx.scale(w*.74+.12,d*.74+.12);
      const g2=ctx.createRadialGradient(0,0,.18,0,0,1);
      g2.addColorStop(0,"rgba(0,0,0,.35)");g2.addColorStop(.56,"rgba(0,0,0,.19)");g2.addColorStop(1,"rgba(0,0,0,0)");
      ctx.fillStyle=g2;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    const mat=new THREE.MeshBasicMaterial({map:texture(ctx.canvas),transparent:true,depthWrite:false,toneMapped:false});
    const patch=new THREE.Mesh(new THREE.PlaneGeometry(7.92,5.93),mat);
    patch.rotation.x=-Math.PI/2;patch.position.y=.065;
    group.add(patch);
  }
  function apply(group,ship,item,kit) {
    if(group.userData.ferryFinished)return;
    const T=THREE,maps=new Map(),mats=new Map(),uv=new WeakMap(),objects=[];
    const get=type=>{
      if(!images.has(type))images.set(type,type.startsWith("sea")?vista(type==="seaSide"):surface(type));
      if(!maps.has(type))maps.set(type,texture(images.get(type),type.startsWith("sea")));
      return maps.get(type);
    };
    group.traverse(o=>{if(o.isMesh&&o.material?.isMeshStandardMaterial&&!o.material.map)objects.push(o);});
    for(const o of objects) {
      const m=o.material,c=m.color.getHex(),p=o.geometry.parameters||{},pos=o.position;
      const w=p.width||0,d=p.depth||0,h=p.height||0;
      if(c===0x9ddffe&&Math.abs(pos.y-2.05)<.01) {
        const side=d>w;
        o.geometry=new T.PlaneGeometry(Math.max(w,d)-.008,h-.008);
        if(side){o.rotation.y=Math.PI/2;o.position.x+=w*.5+.002;}
        else o.position.z+=d*.5+.002;
        o.material=new T.MeshBasicMaterial({map:get(side?"seaSide":"seaMain"),toneMapped:false});
        o.receiveShadow=o.castShadow=false;
        continue;
      }
      if((c===0x40b1c6||c===0x1386a7||c===0xc3f4f5)&&(pos.z<-2.7||pos.x<-3.7)){o.visible=false;continue;}
      if(c===0xffdf95||c===0xffe5a0||c===0xfff4c8){m.emissive.setHex(0xffc874);m.emissiveIntensity=.34;}
      let kind="";
      if(w>8&&h===.06&&d<.32&&c!==0xb7d3d9)kind="floor";
      else if(wall.has(c))kind="wall";
      else if(metal.has(c))kind="metal";
      else if(wood.has(c))kind="wood";
      else if(pos.y<.06&&pos.y>0&&Math.max(w,d)>1)kind="rug";
      else if(linen.has(c)&&w>.3&&h<.4&&d>.10)kind="linen";
      else if(cloth.has(c)&&Math.max(w,d)>.33&&h>.04&&Math.min(w,d)>.075)kind="cloth";
      if(!kind)continue;
      const key=kind+":"+c;
      if(!mats.has(key)){
        const mat=m.clone();
        mat.map=get(kind);
        mat.roughness=({metal:.28,wood:.47,floor:.55,wall:.89,cloth:.94,rug:.99,linen:.93})[kind];
        if(kind==="metal")mat.metalness=.46;
        mats.set(key,mat);
      }
      o.material=mats.get(key);
      o.castShadow=o.receiveShadow=true;
      uvBox(o,kind,uv);
    }
    contacts(group,objects,item.kind==="deck"||item.id==="petGarden");
    group.userData.ferryFinished=true;
  }
  function dispose() {
    for(const t of live)t.dispose();
    images.clear();
  }
  globalThis.FerryFinish={apply,dispose};
})();
