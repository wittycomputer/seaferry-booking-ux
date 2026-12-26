"use strict";
// node tests/cargo-checks.cjs  — tests only the local simulator, with no requests.
const assert=require("node:assert/strict");
require("../dist/fleet.js");
require("../dist/vehicles.js");
const M=require("../dist/model.js"),V=globalThis.Vehicles;
function setup(options={}){
  const s={...M.initial(),service:"car",vehicle:"standard",...options};
  const out=M.sailing(s,"O",0),back=M.sailing(s,"R",0);
  const change=(act,value,leg="O",index=0)=>V.handle(s,{dataset:{leg,index,vehicleAct:act},value:String(value)});
  return {s,out,back,change};
}
// Reproduce the complete 4.5 t subset from the first audit, including both legs.
let cases=0,blocked=0;
for(const route of ["jindo","island","chuja"])for(const reverse of ["out","in"])
for(const trip of ["one","round"])for(const vehicleModel of [2,3,4,5])
for(const vehicleLoad of ["empty","loaded"])for(const pets of [0,1])for(const bikes of [0,1]){
  const {s,out,back}=setup({route,reverse,trip,vehicleModel,vehicleLoad,pets,bikes,vehicle:"freight",service:"cargo",purpose:"cargo"});
  cases++;
  for(const t of trip==="round"?[out,back]:[out]){
    const before=JSON.stringify(s);
    assert.match(M.availability(s,t),/산타모니카.*자동화물/);
    assert.equal(JSON.stringify(s),before,"availability must not create or overwrite plans");
    M.initLeg(s,t);
    assert.match(V.validate(s,t),/산타모니카.*자동화물/);
    assert.ok(M.checkLeg(s,t));
    assert.ok(!V.lines(s,t).some(x=>x.type==="car"),"unavailable vehicles must not be priced");
    assert.match(V.inventory(t),/자동화물 미취급/);
    blocked++;
  }
}
assert.equal(cases,384);assert.equal(blocked,576);
console.log("PASS Santa Monica 4.5 t restrictions on",cases,"itineraries and",blocked,"legs");

for(const vehicle of ["truck","freight","camper","bike"])for(const [vehicleModel] of V.modelsFor(vehicle)){
  const {s,out}=setup({vehicle,vehicleModel});
  const blocked=vehicle==="freight"&&(vehicleModel===8||vehicleModel>=15)||vehicle==="camper"&&vehicleModel>=6;
  for(const index of [0,1,2]){
    const t=M.sailing(s,"O",index);
    assert.equal(!!V.validate(s,t),blocked);
    assert.equal(!!V.availability(s,t),blocked);
    if(!blocked)assert.ok(V.lines(s,t)[0].amount>0);
  }
  const sm={...out,vessel:"sm"};
  const check=vehicle==="truck"||vehicle==="freight"||vehicle==="bike"&&vehicleModel===6||vehicle==="camper"&&![0,3].includes(vehicleModel);
  assert.equal(!!V.availability(s,sm),check);
  assert.equal(!!V.validate(s,sm),check);
}
console.log("PASS all truck, freight, motorcycle and camper categories across four ships");
{
  const {s,out,back,change}=setup({trip:"round",adult:2});
  const p=V.init(s,out);V.init(s,back);
  change("remove");
  assert.match(V.validate(s,out),/차량을 추가/);
  change("walk");assert.equal(V.validate(s,out),"");
  assert.equal(V.validate(s,back),"");
  change("remove",null,"R");change("walk",null,"R");
  assert.ok(V.validate(s,out)&&V.validate(s,back));
  change("add");
  assert.equal(p.cars.length,1);assert.equal(V.validate(s,out),"");assert.equal(V.validate(s,back),"");
  change("electric",2);
  assert.match(V.lines(s,out)[0].label,/하이브리드/);
  assert.equal(V.validate(s,{...out,carsByType:{ev:0}}),"");
  change("electric",1);
  assert.match(V.validate(s,{...out,carsByType:{ev:0}}),/전기차/);
  change("height","tall");
  assert.match(V.validate(s,out),/2.2m/);
  assert.equal(V.validate(s,{...out,carsByType:{tall:1}}),"");
  change("kind","truck");change("electric",1);
  assert.match(V.validate(s,{...out,carsByType:{truck:0}}),/1톤/);
  assert.match(V.validate(s,{...out,carsByType:{ev:0}}),/전기차/);
  assert.match(V.validate(s,{...out,vessel:"sm"}),/1톤/);
  change("kind","freight");change("model",3);change("load","loaded");
  assert.match(V.render(s,out),/7m 이상 8m 미만/);
  assert.match(V.lines(s,out)[0].label,/4.5톤 장축 · 영차/);
  assert.match(V.validate(s,{...out,vessel:"sm"}),/산타모니카/);
  change("remove");change("walk");s.trip="one";
  assert.match(V.validate(s,out),/여객만/);
}
console.log("PASS explicit one-leg opt-out, powertrain, height and per-leg edits");
{
  const {s,out,back,change}=setup({service:"delivery",handoff:"door",trip:"round",adult:0});
  V.init(s,out);V.init(s,back);
  change("handoff","terminal","R");
  assert.equal(V.lines(s,out)[0].amount-V.lines(s,back)[0].amount,65000);
  assert.equal(V.validate(s,out),"");assert.equal(V.validate(s,back),"");
  change("kind","freight");
  assert.match(V.validate(s,out),/탁송/);
  assert.match(V.validate(s,{...out,vessel:"sm"}),/산타모니카/);
  assert.equal(V.validate(s,back),"");
  change("remove");
  assert.match(V.validate(s,out),/탁송 차량/);
}
console.log("PASS delivery handoff, eligibility and independent return fare");
