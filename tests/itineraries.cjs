"use strict";
// Previous sample, then the expanded vehicle catalog. No network calls or bookings.
const assert=require("node:assert/strict");
require("../dist/fleet.js");
require("../dist/vehicles.js");
const M=require("../dist/model.js"), V=globalThis.Vehicles;
const old={compact:5,standard:11,suv:10,ev:9,truck:4,freight:9,bike:6};
const catalogs=[...Object.keys(old),"camper"];
function variants(legacy){
 const list=[];
 for(const vehicle of catalogs){
  const freight=["truck","freight"].includes(vehicle);
  const ids=legacy?Array.from({length:old[vehicle]||0},(_,i)=>i):V.modelsFor(vehicle).map(([id])=>id);
  for(const vehicleModel of ids)for(const vehicleLoad of freight?["loaded","empty"]:["empty"]){
   list.push({vehicle,vehicleModel,vehicleLoad,service:freight?"cargo":vehicle==="bike"?"motor":"car",
    purpose:freight||vehicle==="bike"?"cargo":"normal"});
  }
 }
 return list;
}
function test(legacy){
 const models=variants(legacy);
 if(legacy)assert.equal(models.length,67);
 let count=0,ok=0,consult=0,one=0;
 for(const route of Object.keys(M.ROUTES))for(const reverse of ["out","in"]){
  const n=M.schedule[route].length;
  for(let oi=0;oi<n;oi++)for(let ri=-1;ri<n;ri++){
   const run=patch=>{
    const s={...M.initial(),route,reverse,trip:ri<0?"one":"round",...patch};
    const arr=[M.sailing(s,"O",oi)];if(ri>=0)arr.push(M.sailing(s,"R",ri));else one++;
    assert.equal(M.validate(s),"");assert.ok(M.tripOrder(arr));count++;
    let blocked=false;
    for(const t of arr){
      M.initLeg(s,t);
      const why=M.availability(s,t),issue=M.checkLeg(s,t);
      if(why){
       assert.ok(issue,"An unavailable combination must also fail final validation");
       blocked=true;
      }else assert.equal(issue,"",JSON.stringify([patch,t.vessel,issue]));
      if(t.vessel==="sm"&&["truck","freight"].includes(s.vehicle))assert.ok(why&&issue);
    }
    if(blocked){consult++;return;}
    ok++;
    const b=M.booking("EXAMPLE",s,arr),total=M.sum(b.lines);
    assert.ok(Number.isSafeInteger(total)&&total>0);
    assert.equal(new Set(b.lines.map(x=>x.id)).size,b.lines.length);
    if(ri>=0){
     const ids=b.lines.filter(x=>x.leg==="R").map(x=>x.id);
     const pair=M.cancel(b,ids);assert.ok(!pair.error);
     assert.deepEqual(pair.booking.lines.filter(x=>x.active),b.lines.filter(x=>x.leg==="O"));
     assert.equal(pair.receipt.net+pair.receipt.fee+M.sum(pair.booking.lines.filter(x=>x.active)),total);
    }
   };
   for(const pets of [0,1])for(const bikes of [0,1]){
    for(const v of models)run({...v,pets,bikes});
    run({pets,bikes,service:bikes?"bicycle":pets?"pet":"normal",purpose:bikes?"cargo":pets?"pet":"normal"});
   }
   for(const vehicle of ["compact","standard","suv","ev","bike"])for(const handoff of ["terminal","door"])
    run({vehicle,handoff,purpose:"cargo",service:"delivery"});
   run({service:"bicycle",purpose:"cargo",bikes:1,racks:1,scooter:1});
  }
 }
 assert.equal(count,ok+consult);
 if(legacy){assert.equal(count,10188);assert.equal(one,3396)}
 console.log(legacy?"Original sample":"Current catalog",{count,one,round:count-one,ok,consult});
}
test(true);test(false);
let cycles=0;
for(let bikes=0;bikes<=10;bikes++)for(let eBikes=0;eBikes<=10;eBikes++)for(const racks of new Set([0,bikes+eBikes]))for(const trailers of [0,1])for(const scooter of [0,1]){
 const s={...M.initial(),bikes,eBikes,racks,trailers,scooter},t=M.sailing(s,"O",0);
 M.initLeg(s,t);const l=V.lines(s,t);
 assert.equal(l.length,bikes+eBikes+trailers+scooter);assert.equal(V.validate(s,t),"");
 assert.equal(M.sum(l),3000*(bikes+eBikes+scooter)+2000*racks+5000*trailers);cycles++;
}
console.log("Cycle fares and actual item counts",cycles);
