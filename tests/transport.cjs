"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {join}=require("node:path");
const site=process.env.FERRY_DEMO_INDEX||pathToFileURL(join(__dirname,"..","dist","index.html")).href;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:"ko-KR",reducedMotion:"reduce"});
  p.setDefaultTimeout(6000);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  const act=(key,value)=>p.locator('[data-act="'+key+'"]'+(value?'[data-value="'+value+'"]':'')).first().tap();
  const field=k=>p.locator('[data-form="'+k+'"]:visible');
  const form=(k,v)=>field(k).selectOption(String(v));
  const val=async(k,v)=>assert.equal(await field(k).inputValue(),String(v),k);
  const hidden=async(...keys)=>{
   for(const k of keys)assert.equal(await field(k).count(),0,"Unexpected visible field "+k);
  };
  const leg=key=>p.locator('#vehicle-O [data-vehicle-act="'+key+'"]');
  const checkCars=async(...kinds)=>assert.deepEqual(await leg("kind").evaluateAll(nodes=>nodes.map(n=>n.value)),kinds);
  const total=async amount=>assert.equal(await p.locator(".dock-total strong").innerText(),amount.toLocaleString("ko-KR")+"원");
  const sail=async()=>{
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"overflow on journey form");
   await act("search");await act("sailing","O:0");
  };
  const back=async()=>{
   await p.goBack();
   await p.locator(".steps li:first-child[aria-current=step]").waitFor();
   assert.equal(p.url(),site);
  };
  await p.goto(site);
  await hidden("vehicleCount");await val("bikes",0);
  await act("service","car");await val("bikes",0);
  await form("adult",2);await form("vehicle","suv");await form("vehicleCount",2);
  await sail();await checkCars("suv","suv");await total(308800);
  await back();await val("vehicle","suv");await val("vehicleCount",2);await val("bikes",0);
  await act("search");await checkCars("suv","suv");await total(308800);
  await back();await form("adult",1);
  console.log("PASS two SUVs, fare and mobile Back with re-entry");

  await act("purpose","cargo");await val("bikes",0);
  await val("vehicle","freight");await val("vehicleCount",1);
  assert.deepEqual((await field("vehicle").locator("option").evaluateAll(nodes=>nodes.map(n=>n.value))).sort(),["freight","truck"]);
  await form("vehicleModel",2);await form("vehicleLoad","loaded");
  await sail();await checkCars("freight");await total(284400);
  assert.equal(await leg("model").inputValue(),"2");
  assert.equal(await leg("load").inputValue(),"loaded");
  await back();await val("vehicleModel",2);await val("vehicleLoad","loaded");
  console.log("PASS freight tonnage and load");

  await act("service","motor");await val("bikes",0);await hidden("vehicleLoad");
  await val("vehicleCount",1);await form("vehicleModel",2);
  await sail();await checkCars("bike");await total(72400);
  assert.equal(await leg("model").inputValue(),"2");
  await back();
  console.log("PASS motorcycle engine size");

  await act("service","delivery");await hidden("adult","child","infant","pets","bikes");
  await val("vehicleCount",1);await form("vehicle","compact");await form("handoff","door");
  await sail();await checkCars("compact");await total(144000);
  assert.equal(await leg("handoff").inputValue(),"door");
  assert.equal(await leg("bikes").count(),0);
  await back();await val("handoff","door");
  console.log("PASS car-only delivery and door handoff");

  await act("service","bicycle");await hidden("vehicleCount","vehicleModel","vehicleLoad","handoff");
  await form("bikes",2);await sail();await checkCars();await total(41400);
  assert.equal(await leg("bikes").inputValue(),"2");
  await back();await val("bikes",2);
  await act("purpose","normal");await val("vehicle","suv");await val("vehicleCount",2);await act("service","normal");await hidden("vehicleCount");await val("bikes",0);
  await sail();await checkCars();await total(35400);await back();
  console.log("PASS bicycle-only fare and clean switch to passenger-only");

  await p.setViewportSize({width:320,height:640});
  await act("purpose","cargo");
  for(const service of ["cargo","bicycle","motor","delivery"]){
   await act("service",service);
   assert.equal(await field("bikes").count(),service==="delivery"?0:1,service);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"overflow at 320px for "+service);
  }
  assert.deepEqual(errors,[]);
  console.log("PASS narrow-screen transport controls");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
