"use strict";
// Run with node tests/pet-checks.cjs. The test uses only the local demonstration data.
const assert=require("node:assert/strict");
const {readFileSync}=require("node:fs");
const vm=require("node:vm");
require("../dist/fleet.js");
require("../dist/vehicles.js");
const M=require("../dist/model.js");
const picker=vm.runInNewContext(readFileSync(require.resolve("../dist/room-picker.js"),"utf8")+"\nRoomPicker",{Fleet,M,S:{extra:0}});
function scenario(vessel,override={},leg="O"){
  const form={...M.initial(),service:"pet",purpose:"pet",pets:1,route:vessel==="sm"?"jindo":"mokpo",...override};
  const trip=M.sailing(form,leg,M.schedule[form.route].findIndex(row=>row[0]===vessel));
  M.initLeg(form,trip);
  return {form,trip,rows:M.rooms(form,trip)};
}
function room(vessel,override,id,qty=1){
  const {form,trip,rows}=scenario(vessel,override);
  assert.equal(M.checkLeg(form,trip),"");
  assert.equal(rows[0].id,id);
  assert.equal(rows[0].qty,qty);
  return M.lines(form,[trip]);
}
room("q2",{adult:2},"petBed");
room("q2",{adult:2,pets:2},"petEco",2);
room("q2",{adult:1,child:1},"petBed");
room("q2",{kg:3.9},"petEco");
room("q2",{kg:4},"petBed");
room("q2",{petType:"cat"},"petBed");
room("qm",{petType:"cat"},"petSuite");
room("qm",{kg:10},"petChair");
room("qm",{kg:10.1},"petSuite");
room("sm",{kg:14},"petBusiness");
{
  // Decreasing a party from four to two must free the second suite.
  const {form,trip}=scenario("q2",{service:"normal",purpose:"normal",pets:0,adult:4});
  picker.add(form,trip,"suite",false);
  assert.equal(form.rooms.O[0].qty,2);
  picker.adjust(form,trip,"suite","assign",2);
  assert.equal(form.rooms.O[0].qty,1);
  picker.add(form,trip,"suiteTwin",false);
  assert.equal(M.checkLeg(form,trip),"");
  assert.equal(M.sum(M.lines(form,[trip])),549200);
}
for(const vessel of ["q1","q2"]){
  const invoice=room(vessel,{kg:9.9},"petBed");
  assert.equal(invoice.filter(x=>x.type==="adult").length,1);
  assert.equal(invoice.filter(x=>x.type==="room").length,1);
  assert.equal(M.sum(invoice),136000);
  room(vessel,{kg:10},"petSuite");
  room(vessel,{kg:9,adult:2,pets:2},"petBed",2);
  const {form,trip}=scenario(vessel,{kg:9,pets:6});
  assert.match(M.validate(form),/선사에 문의/);
  assert.match(M.checkLeg(form,trip),/선사에 문의/);
  assert.deepEqual(M.rooms(form,trip),[]);
}
{
  const {form,trip}=scenario("q2",{trip:"round",adult:2,returnPets:0});
  const back=M.sailing(form,"R",2);
  M.initLeg(form,back);
  assert.equal(form.rooms.R[0].id,"eco");
  assert.equal(M.petCount(form,back),0);
  assert.equal(M.lines(form,[trip,back]).filter(x=>x.pet).length,1);
  form.returnPets=2;
  picker.reconcile(form,back);
  assert.equal(M.checkLeg(form,back),"");
  assert.equal(form.rooms.R[0].qty,2);
  form.pets=0;
  picker.reconcile(form,trip);
  assert.equal(form.rooms.O[0].id,"eco");
  assert.equal(M.validate(form),"");
  form.trip="one";
  assert.equal(M.petCount(form,"R"),0);
  assert.match(M.validate(form),/반려동물/);
}
{
  const {form,trip}=scenario("q2",{adult:1,child:2});
  form.rooms.O=[M.allocate(form,trip,"eco",2),M.allocate(form,trip,"petEco",1)];
  assert.equal(M.checkLeg(form,trip),"");
  const items=M.lines(form,[trip]),guardian=items.find(x=>x.pet);
  assert.equal(guardian.type,"adult");
  assert.equal(guardian.room,"petEco");
  form.rooms.O=[M.allocate(form,trip,"petEco",3)];
  assert.match(M.checkLeg(form,trip),/한 마리당/);
  form.rooms.O=[M.allocate(form,trip,"eco",3)];
  assert.match(M.checkLeg(form,trip),/동반 가능/);
  picker.reconcile(form,trip);
  assert.equal(M.checkLeg(form,trip),"");
}
{
  const {form,trip}=scenario("q1",{adult:4,pets:2,kg:9});
  form.rooms.O=[{id:"petSuite",qty:1,n:4}];
  assert.match(M.checkRooms(form,trip),/2마리/);
  picker.adjust(form,trip,"petSuite","qty",2);
  assert.equal(M.checkRooms(form,trip),"");
  form.rooms.O=[{id:"petSuite",qty:4,n:4}];
  assert.match(M.checkRooms(form,trip),/잔여 수량/);
  form.pets=4;form.kg=12;
  assert.match(M.availability(form,trip),/펫 객실 부족/);
}
{
  const {form,trip}=scenario("sm",{adult:2});
  assert.match(M.restriction(form,trip,M.room(trip,"petPremiumLarge")),/4명/);
  form.rooms.O=[{id:"petPremiumSmall",qty:2,n:2}];
  assert.match(M.checkRooms(form,trip),/정원/);
}
let allowed=0,blocked=0;
for(const vessel of Object.keys(Fleet))for(const petType of ["dog","cat"])for(const kg of [3.9,4,9.9,10,10.1])
for(const adult of [1,2,3,4,6,10])for(const child of [0,1,5])for(const pets of [1,2,3,4,6]){
  const {form,trip,rows}=scenario(vessel,{petType,kg,adult,child,pets});
  const why=M.validate(form)||M.availability(form,trip);
  if(why){
    blocked++;
    assert.equal(rows.length,0);
    continue;
  }
  assert.equal(M.checkLeg(form,trip),"",JSON.stringify({vessel,petType,kg,adult,child,pets,rows}));
  const lines=M.lines(form,[trip]),guardians=lines.filter(x=>x.pet);
  assert.equal(guardians.length,pets);
  assert.ok(guardians.every(x=>x.type==="adult"&&x.room.startsWith("pet")));
  assert.equal(new Set(lines.map(x=>x.id)).size,lines.length);
  assert.equal(lines.filter(x=>x.type==="child"||x.type==="adult").length,adult+child);
  allowed++;
}
console.log("Pet matrix passed.",{allowed,blocked,total:allowed+blocked});
