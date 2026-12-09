"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const L={settings:{language:"ru"}},ctx=vm.createContext({window:{LAB:L}});
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
function load(f){vm.runInContext(read(f),ctx,{filename:f});}
load("js/library_texts.js");
for(const [,f] of read("index.html").matchAll(/src="(js\/locale(?:s|-library-legacy|-labbooks-ark|-ark-museum|-archive-docs)\.js)"/g))load(f);
load("js/library.js");
for (const [id,fixture] of [["ro_d05","docs"],["rc_c01","cage"]]){
  const q=L.LIB.items.find(record=>record.id===id), state={["lib_"+fixture]:[id],memo:0};
  let panel,menu,xp=0;
  L.agen={eraOf:()=>q.era};
  L.ui={menu(t,items){menu=items;},note(t,x){panel={t,x};}};
  L.game={G:{L:49,notes:{},noteList:[],stats:{},codes:{}},CUR:{fl:{objs:[],doors:[],rooms:[]},fs:{}},advanceTime(){},gainXP(n){xp+=n;},objState(){return state;},placeName(){return "Test";}};
  const open=()=>{L.library.act({id:"archive-test"},{}, "lib",{lib:fixture});menu[1].fn();};
  L.settings.language="ru";
  open();
  assert.ok(panel.x.startsWith(q.a+". "));
  assert.equal(L.game.G.noteList.length,1);
  const src=JSON.parse(JSON.stringify(L.game.G.noteList[0].src));
  const originalXP=xp;
  L.game.G=JSON.parse(JSON.stringify(L.game.G));
  const archive=()=>{const raw=L.library.noteText(src);return L.library.readingDisplay(src,raw)??raw;};
  for(const lang of ["en","uk","zh","ru"]){
    L.settings.language=lang;
    open();
    const entry=archive(), body=L.i18n.text(q.x);
    assert.ok(entry.x.startsWith(lang==="ru"?body.replaceAll("\n\n"," "):body));
    assert.ok(panel.t.includes(L.i18n.text(q.t)));
    assert.ok(entry.a===L.i18n.text(q.a) && panel.x.includes(entry.a));
    if(q.hid){
      const secret=L.i18n.text(q.hid);
      assert.ok(!entry.x.includes(secret) && !panel.x.includes(secret));
      assert.equal(L.library.hiddenDocs().length,1);
    }
  }
  if(q.hid){
    const revealed=L.library.reveal(id);
    assert.equal(revealed.x,q.hid);
    L.game.G=JSON.parse(JSON.stringify(L.game.G));
    for(const lang of ["en","uk","zh","ru"]){
      L.settings.language=lang;
      open();
      assert.ok(archive().x.endsWith(L.i18n.text(q.hid)));
      assert.ok(panel.x.endsWith(L.i18n.text(q.hid)));
      assert.equal(L.library.hiddenDocs().length,0);
    }
  }
  assert.equal(xp,originalXP);
  assert.equal(L.game.G.noteList.length,1);
}
console.log("OK: static archive document and vivarium card, localized display after reload and reveal without duplicate credit");
