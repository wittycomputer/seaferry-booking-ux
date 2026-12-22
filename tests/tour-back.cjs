"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {join}=require("node:path");
const site=process.env.FERRY_DEMO_INDEX||pathToFileURL(join(__dirname,"..","dist","index.html")).href;
const root=site.split("#")[0];
const source="data:text/html,<title>Previous</title><h1>Previous</h1>";
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,locale:"ko-KR",reducedMotion:"reduce"});
  p.setDefaultTimeout(8500);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  const tour=p.locator("#voyage");
  const visible=async on=>{await tour.waitFor({state:on?"visible":"hidden"});await p.waitForFunction(on=>document.body.classList.contains("in-tour")===on,on);};
  const tap=async css=>p.locator(css).first().tap();
  const wait=()=>p.waitForTimeout(100);
  const back=async()=>{await p.goBack();await wait()};
  const action=(key,value)=>tap('[data-act="'+key+'"]'+(value?'[data-value="'+value+'"]':''));
  const openTop=async()=>{await tap(".tour-hero");await visible(true);};
  const closed=async u=>{await visible(false);assert.equal(p.url(),u);assert(!await p.evaluate(()=>history.state?.ferryTour))};
  const start=async link=>{await p.goto(source);await p.goto(root+link);await p.locator('#app').waitFor()};
  await start("");
  const original=p.url();
  await openTop();assert.equal(p.url(),original);
  await tap('#voy-views [data-val="map"]');
  await tap('[data-v="floor"][data-val="5"]');
  await p.locator("#place-input").fill("편의점");await p.locator("#place-input").press("Enter");
  await p.locator("#voy-name").filter({hasText:"세븐일레븐"}).waitFor();
  await tap('#voy-views [data-val="inside"]');
  await back();await closed(original);
  await p.goForward();await visible(true);assert.match(await p.locator("#voy-name").innerText(),/세븐일레븐/);
  await tap(".voy-x");await closed(original);
  await openTop();await p.keyboard.press("Escape");await closed(original);
  await openTop();await tour.evaluate(el=>el.close());await wait();await closed(original);
  await back();assert.equal(await p.title(),"Previous");
  console.log("PASS one Back closes after navigation, Forward restores the scene, close, Escape, native close and normal exit");
  await start("#book");
  await action("trip","round");await action("search");await action("sailing","O:0");
  await action("room","O:suite");await tap('[data-go="leg-R"]');await action("sailing","R:0");
  const target=p.locator('#cabins-R .room.selected [data-view=map]');
  await target.evaluate(el=>el.scrollIntoView({block:"center"}));await wait();
  const state=()=>p.evaluate(()=>({scroll:scrollY,url:location.href,price:document.querySelector(".dock-total").innerText,
    selected:[...document.querySelectorAll(".room.selected h3")].map(n=>n.innerText)}));
  const before=await state();
  await target.tap();await visible(true);await tap('#voy-views [data-val="inside"]');await back();
  await closed(before.url);assert.deepEqual(await state(),before);await action("review");await p.locator(".checkout").waitFor();
  console.log("PASS selected round trip, price, scroll, URL and next step");
  await start("#manage");await openTop();await back();await closed(root+"#manage");
  await start("#cases");await openTop();await back();await closed(root+"#cases");
  console.log("PASS return to previous tabs");
  for(const suffix of ["#tour","#map","#pet","#suite","#pet-room"]){
    await start(suffix);await visible(true);assert.equal(p.url(),root+suffix);
    if(suffix==="#tour"){await p.reload();await visible(true)}
    await back();await closed(root+"#book");await back();assert.equal(await p.title(),"Previous");
    console.log("PASS shared link",suffix);
  }
  await start("#book");await p.goto(root+"#map");await visible(true);
  await back();await closed(root+"#book");
  await p.goto(root+"#pet");await visible(true);await p.goto(root+"#cancel");await visible(false);
  await p.locator("#cancel-form").waitFor();
  assert.deepEqual(errors,[]);console.log("PASS hash navigation and cancel flow");
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
