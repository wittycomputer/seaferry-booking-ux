"use strict";
// Run with FERRY_DEMO_INDEX set to a local index.html or the public demo URL.
// Uses an isolated, ephemeral Chrome profile. All selections are local demo data.
// Set FERRY_QA_METRICS=1 for layout positions. FERRY_QA_SIZES accepts 390x844,1366x768 etc.
const {chromium}=require("playwright");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
const assert=require("node:assert/strict");
const entry=process.env.FERRY_DEMO_INDEX||path.join(__dirname,"..","dist","index.html");
const url=(/^(https?:|file:)/i.test(entry)?entry:pathToFileURL(entry).href).split('#')[0];
const metrics=process.env.FERRY_QA_METRICS==="1";
const sizes=(process.env.FERRY_QA_SIZES||(metrics?"390x844":"320x640,390x844,768x1024,1366x768")).split(",").map(x=>x.split("x").map(Number));

const launch={headless:true,executablePath:process.env.CHROME_PATH||undefined};
const failures=[];
let pages=0,interactions=0;
async function validate(browser,width,height){
 const screen=width+"x"+height;
 const page=await browser.newPage({viewport:{width,height},isMobile:width<800,hasTouch:width<800,locale:"ko-KR",reducedMotion:"reduce",timezoneId:"Asia/Seoul"});
 const jsErrors=[];
 page.on("pageerror",e=>jsErrors.push(e.message));
 page.setDefaultTimeout(7000);
 await page.clock.setFixedTime(new Date("2026-12-22T03:00:00Z"));
 const visible=selector=>page.locator(selector).filter({visible:true}).first();
 const selectors=(act,val)=>'[data-act="'+act+'"]'+(val?'[data-value="'+val+'"]':'');
 const button=(act,val)=>page.locator(".journey-dock "+selectors(act,val)).filter({visible:true}).first();
 const target=(key,value)=>visible(selectors(key,value));
 const audit=async (stage,measure)=>{
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const stats=await page.evaluate(sel=>{
     const dialog=document.querySelector("dialog[open]");
     const scope=dialog||document;
     const shown=el=>!!(el.getClientRects().length&&getComputedStyle(el).visibility==="visible"&&(!el.closest("details:not([open])")||el.closest("summary"))&&el.checkVisibility({contentVisibilityAuto:true,visibilityProperty:true}));
     const nodes=Array.from(scope.querySelectorAll('button, [href], input:not([type="hidden"]), select, textarea, summary')).filter(shown);
     const unnamed=nodes.filter(el=>!el.getAttribute('aria-label')&&!el.getAttribute('aria-labelledby')&&!el.title&&!el.labels?.length&&!(el.matches("a,button,summary")&&(el.textContent.trim()||el.querySelector('img[alt]')))).map(el=>el.outerHTML.slice(0,100));
     const fixed=[];const occluded=[];
     for(const el of nodes){
       let parent=el;
       while(parent&&parent!==dialog&&parent!==document.body&&!["fixed","sticky"].includes(getComputedStyle(parent).position))parent=parent.parentElement;
       if(parent&&parent!==dialog&&parent!==document.body)fixed.push(el);
     }
     for(const el of fixed){
       const r=el.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.5;
       if(y<=0||y>=innerHeight)continue;
       let clipped=false;
       for(let elp=el.parentElement;elp&&elp!==document.body;elp=elp.parentElement){
         const box=elp.getBoundingClientRect(),style=getComputedStyle(elp);
         if((style.overflowY!=="visible"&&(y<box.top||y>=box.bottom))||(style.overflowX!=="visible"&&(x<box.left||x>=box.right)))clipped=true;
       }
       if(clipped)continue;
       if(!el.contains(document.elementFromPoint(x,y)))occluded.push(el.textContent.trim().slice(0,26));
     }
     const action=sel&&[...scope.querySelectorAll(sel)].filter(shown).find(el=>!el.closest(".journey-dock,.mobile-total"));
     const dock=Array.from(document.querySelectorAll(".mobile-total,.journey-dock")).filter(shown);
     const primary=dock.flatMap(el=>Array.from(el.querySelectorAll("button,a"))).filter(shown);
     const bounds=el=>{
       if(!el)return null;
       const r=el.getBoundingClientRect();
       const x=r.left+r.width/2,y=r.top+r.height/2;
       const t=document.elementFromPoint(x,y);const hit=!!t&&el.contains(t);
       return {top:Math.round(r.top),bottom:Math.round(r.bottom),within:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,hit};
     };
     const docks=dock.map(el=>({text:el.innerText.trim().replace(/\s+/g," "),...bounds(el)}));
     const target=action&&{text:action.textContent.trim(),...bounds(action)};
     const operations=primary.map(el=>({kind:el.dataset.act||el.dataset.go||el.getAttribute("href"),text:el.textContent.trim(),...bounds(el)}));
     const amount=dock.some(el=>/[\d,]+원/.test(el.innerText));
     const selected=Array.from(scope.querySelectorAll(".sailing.selected h3,.room.selected h3")).filter(shown).map(el=>el.innerText.trim());
     const measure={scroll:Math.round(scrollY),height:document.documentElement.scrollHeight,action:target,amount,docks,operations,selected};
     const active=document.activeElement;
     return {measure,horizontal:document.documentElement.scrollWidth-innerWidth,dialogOverflow:dialog?dialog.scrollWidth-dialog.clientWidth:0,unnamed,occluded,docHeight:document.documentElement.scrollHeight,y:action?Math.round(action.getBoundingClientRect().top):null,focus:active.id||active.dataset.act||active.tagName};
   },measure||"");
   assert(stats.horizontal<=1,stage+" document overflow "+stats.horizontal);
   assert(stats.dialogOverflow<=1,stage+" dialog overflow "+stats.dialogOverflow);
   assert.deepEqual(stats.unnamed,[],stage+" missing accessible names "+JSON.stringify(stats.unnamed));
   assert.deepEqual(stats.occluded,[],stage+" fixed control blocked "+JSON.stringify(stats.occluded));
   assert.deepEqual(jsErrors,[],JSON.stringify(jsErrors));
   pages++;
   if(metrics)console.log(JSON.stringify({screen,stage,...stats.measure,focus:stats.focus}));
   else console.log(screen,stage,"height",stats.docHeight,"first action viewport y",stats.y,"focus",stats.focus);
 };
 // Test the center hit point after scrolling to the target. This catches fixed bars covering actionable controls.
 const activate=async (loc,description)=>{
   await loc.waitFor({state:"visible"});
   await loc.evaluate(el=>el.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"}));
   const probe=await loc.evaluate(el=>{
     const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;
     const target=document.elementFromPoint(x,y);
     return {inside:x>=0&&x<=innerWidth&&y>=0&&y<=innerHeight,hit:!!target&&el.contains(target),blocking:target?.outerHTML.slice(0,120)};
   });
   assert(probe.inside&&probe.hit,description+" obscured "+JSON.stringify(probe));
   await loc.click();interactions++;
 };
 const act=async(key,value)=>activate(await button(key,value).count()?button(key,value):target(key,value),key+" "+(value||""));
 try{
   await page.goto(url,{waitUntil:"domcontentloaded"});
   await target("trip","round").waitFor({state:"visible"});
   await audit("plan",selectors("search"));
   await act("trip","round");await audit("round-plan",selectors("search"));await act("search");
   await audit("sailings",selectors("sailing","O:0"));
   await act("sailing","O:0");await audit("outbound",selectors("sailing","R:0"));
   const jump=visible('.journey-dock [data-go="leg-R"]');
   if(await jump.count()){
     await activate(jump,"return jump");
     await audit("arrival-list",selectors("sailing","R:0"));
   }
   await act("sailing","R:0");await audit("return",selectors("review"));
   await act("review");await audit("checkout",selectors("pay"));
   if(metrics)return;
   await act("pay");
   assert(await page.locator(".notice.warn,[role=alert]").filter({visible:true}).count()>0,"optional simulated payment must require consent");
   await audit("missing-consent",selectors("pay"));
   const agree=visible('[data-check="agreeAll"]');
   if(!await agree.isChecked())await activate(agree,"checkout consent");
   await act("pay");await page.getByText("예약 확정",{exact:false}).filter({visible:true}).first().waitFor({state:"visible"});
   await audit("result",selectors("to-cancel"));
   await page.goto(url+"#cancel");
   await target("select-leg","R").waitFor({state:"visible"});
   await audit("cancel",selectors("preview-cancel"));
   await act("select-leg","R");await act("preview-cancel");await audit("refund-quote",selectors("confirm-cancel"));
   await act("confirm-cancel");await audit("receipt",selectors("refund-status"));
   await act("refund-status");await audit("refunded");
   if(width<=390||width>=1200){
     await page.goto(url+"#pet");
     await visible("#voy-pin").waitFor({state:"visible",timeout:18000});
     assert.match(await visible("#voy-pin").innerText(),/5층/);
     await audit("deck-map");
     await activate(visible('#near-list [data-near="0"]'),"nearest landmark");
     await page.locator("#place-input").fill("701호");
     await page.locator("#place-input").press("Enter");
     await page.waitForFunction(()=>document.querySelector("#voy-pin")?.textContent?.includes("701"));
     await audit("room-search");
     await page.keyboard.press("Escape");
     await page.locator("#voyage").waitFor({state:"hidden"});
   }
   assert.deepEqual(jsErrors,[]);
   console.log("PASS",screen);
 }catch(e){
   failures.push([screen,e.message]);console.error("FAIL",screen,e.message);
 }finally{await page.close();}
}
(async()=>{
 const b=await chromium.launch(launch);
 try{for(const [w,h] of sizes)await validate(b,w,h);}
 finally{await b.close();}
 console.log(JSON.stringify({sizes,checkedStates:pages,checkedControls:interactions,failures}));
 if(failures.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
