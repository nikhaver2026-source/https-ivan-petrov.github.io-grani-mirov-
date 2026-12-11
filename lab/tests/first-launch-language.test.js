"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=f=>fs.readFileSync(path.join(__dirname,"../js",f),"utf8");

function boot(platform, settings={}){
  const nodes=Object.fromEntries(["pageTitle","pageText","pageHint","pad"].map(id=>[id,{
    addEventListener(type,fn){this[type]=fn;},setAttribute(){}
  }]));
  const timers=[],say=[],menus=[],events={};
  let ensure=0,swallowed=0, main=0,saved;
  const lab={TITLE:"Подземная лаборатория", SUBTITLE:"Игра", settings:{language:"ru",...settings},
    desktop:platform==="desktop", safe:fn=>fn(), K:(touch,keys)=>platform==="desktop"?keys:touch,
    Speech:{init(){},hush(){}}, say:x=>say.push(x), Sound:{preload(){}},
    AE:{ensure(){ensure++;}},input:{init(){},swallow(){swallowed++;}},
    saveSettings(){saved={...lab.settings};},
    ui:{setScreen(){},menu(title,items,opts){menus.push({title,items,opts,lang:lab.i18n.speechCode(title)});},
      mainMenu(){main++;}, closeTop(){},settings(){}}
  };
  const document={
    readyState:"complete", documentElement:{}, getElementById:id=>nodes[id],
    addEventListener(type,fn){events[type]=fn;},removeEventListener(type){delete events[type];}
  };
  const window={LAB:lab,addEventListener(){}};
  if(platform==="android")window.LabTTS={speak(){}};
  const ctx=vm.createContext({window,document,setTimeout:(fn,ms)=>{timers.push({fn,ms});},clearTimeout(){}});
  for(const file of ["locales.js","main.js"])vm.runInContext(read(file),ctx,{filename:file});
  const run=ms=>{for(const t of timers.splice(0).sort((a,b)=>a.ms-b.ms)){
    if(t.ms<=ms)t.fn();else timers.push(t);
  }};
  return {lab,document,nodes,run,say,menus,
    tap:()=>nodes.pad.pointerdown({type:"pointerdown"}),
    get ensure(){return ensure;},get swallowed(){return swallowed;},get main(){return main;},get saved(){return saved;}};
}

const app=boot("android");
assert.equal(app.document.documentElement.lang,"en-GB");
assert.equal(app.menus.length,0);
app.run(900);
assert.equal(app.menus.length,1);
assert.equal(app.ensure,1);
const picker=app.menus[0];
assert.equal(picker.title,app.lab.i18n.prompt);
assert.equal(picker.lang,"en");
assert.match(picker.opts.intro,/Swipe left or right, then double-tap/);
assert.deepEqual(Array.from(picker.items,it=>it.id),["ru","en","uk","zh"]);
assert.equal(picker.opts.focus,1);
// Once the picker is open, touching the pad must not be swallowed by boot.
app.tap();assert.equal(app.swallowed,0);assert.equal(app.menus.length,1);
picker.items[2].fn();
assert.equal(app.main,1);
assert.deepEqual(app.saved,{language:"uk",languageChosen:1});
app.lab.i18n.picker(false);
app.menus[1].items[0].fn();
assert.deepEqual(app.saved,{language:"ru",languageChosen:1});

const race=boot("android");
race.tap();race.run(900);
assert.equal(race.menus.length,1);assert.equal(race.swallowed,1);

const returning=boot("android",app.saved);
returning.run(900);
assert.equal(returning.menus.length,0);assert.equal(returning.say.length,1);
returning.tap();assert.equal(returning.main,1);

const browser=boot("browser");
browser.run(900);
assert.equal(browser.menus.length,0);assert.equal(browser.ensure,0);
browser.tap();assert.equal(browser.menus[0].lang,"en");assert.equal(browser.swallowed,1);

const desktop=boot("desktop");desktop.run(900);
assert.equal(desktop.menus.length,1);
assert.match(desktop.menus[0].opts.intro,/up and down arrows/);
console.log("OK: first-launch English picker starts before touch on Android, with browser gesture fallback");
