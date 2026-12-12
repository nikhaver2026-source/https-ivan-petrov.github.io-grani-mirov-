#!/usr/bin/env node
/* State/authoring tests for all chapters/routes/locales, then an optional
   Chromium smoke on the game entry point: CHROMIUM_PATH=... node this-file.js. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const languages=["ru"], modes=new Set();
const read=(name)=>fs.readFileSync(path.join(root,"js",name),"utf8");
function rig(language,extras){
  let view, mini, pending=[], played=[], spoken=[];
  const g={G:{L:1,credits:0,xp:0,dead:false},entered:true,session:1,
    gainXP(x){this.G.xp+=x;},autosaveSoon(){this.saved=JSON.stringify(this.G);}};
  const L={game:g,i18n:{code:()=>language},settings:{effects:1},UI:{error(){}},Speech:{hush(){}},
    ui:{menu(title,items,opts){view={title,items,opts};},note(title,body,after){view={title,body,after};},closeAll(){view=null;},closeTop(){view=null;}},
    Sound:{has(){return true;},ready(){return true;},play(id){played.push(id);return {stop(){played.push("stop");}};},preload(ids,done){pending.push(done);}},
    say(s){spoken.push(s);},
    mini:{sortTones(n,cb,opts){mini={n,cb,opts};},rhythm(n,cb){mini={n,cb,opts:{orderMode:"rhythm"}};}}};
  const realm=vm.createContext({window:{LAB:L}});
  for(const f of ["fourth-horn-content.js","fourth-horn.js"].concat(extras||[]))vm.runInContext(read(f),realm,{filename:f});
  function click(f){const item=view.items.find(typeof f==="function"?f:i=>i.label===f);assert.ok(item,"missing item in "+view.title+" for "+f);item.fn();}
  function close(){assert.ok(typeof view.after==="function");view.after();}
  return {L,g,click,close,played,spoken,get view(){return view;},get mini(){return mini;},pending};
}
for(const [i,language] of languages.entries())for(const target of ["mercy","truth","duty"]){
  const r=rig(language), {L,g}=r, episodes=L.fourthHornContent, l=row=>row[i];
  assert.equal(episodes.length,6);
  L.fourthHorn.open();
  assert.equal(r.view.items.filter(x=>x.id&&x.disabled).length,5);
  g.G.L=99; L.fourthHorn.open();
  assert.equal(r.view.items.filter(x=>x.id&&x.disabled).length,5,"depth must not skip the chain");
  const ids=new Set();
  for(const ep of episodes){
    L.fourthHorn.open();
    assert.ok(!r.view.items.find(x=>x.id===ep.id).disabled);
    const next=episodes[episodes.indexOf(ep)+1];
    if(next)assert.ok(r.view.items.find(x=>x.id===next.id).disabled);
    r.click(x=>x.id===ep.id);
    assert.ok(r.view.opts.intro.includes(l(ep.intro)));
    const p=g.G.fourthHorn.posts[ep.id];
    for(const [si,s] of ep.scenes.entries()){
      assert.ok(!ids.has(s.id)); ids.add(s.id);
      assert.equal(p.step,si);
      assert.equal(r.view.title,l(s.title));
      r.view.items[0].fn();
      assert.ok(r.view.body.includes(l(s.text)));
      r.close();
      r.view.items[1].fn(); // audio has a registered cue
      assert.ok(r.played.length>0);
      if(s.puzzle){
        const q=s.puzzle;modes.add(q.kind);
        assert.ok(r.view.items.length===4);
        r.view.items[2].fn();
        assert.equal(r.view.opts.intro,l(q.prompt));
        if(q.clues.length){
          r.view.items[0].fn();
          assert.ok(r.view.body.includes(l(q.clues[0])));
          r.close();
        }
        if(q.choices.length){
          r.click(l(q.choices.find((_,j)=>j!==q.answer)));
          assert.equal(p.solved[s.id],undefined);
          r.close();
          r.click(l(q.choices[q.answer]));
        }else if(q.kind==="rhythm"){
          // The second action after the optional clue is a non-timed path.
          r.view.items[2].fn();
          r.view.items[0].fn();
        }else{
          r.view.items[1].fn();
          assert.equal(r.mini.n,5);assert.equal(r.mini.opts.orderMode,q.kind);
          assert.ok(r.mini.opts.word[language]);
          r.mini.cb(false,true);assert.equal(p.solved[s.id],undefined);
          r.view.items[2].fn();r.view.items[1].fn();
          r.mini.cb(true,undefined,{word:r.mini.opts.word[language].split("|")[0]});
          assert.ok(p.codes[s.id]);
        }
        assert.equal(p.solved[s.id],true);r.close();
      }
      if(s.decision){
        const preferred=s.decision.choices.find(d=>d.tag===target);
        const d=preferred||s.decision.choices[(target==="truth" && ep.id==="station"?1:0)];
        r.view.items[3].fn();
        r.click(l(d.label));assert.equal(p.choices[s.id],undefined);
        r.view.items[1].fn(); // back: no irreversible change
        r.click(l(d.label));r.view.items[0].fn();
        assert.equal(p.choices[s.id],d.id);assert.ok(r.view.body.includes(l(d.result)));
        r.close();
      }
      r.view.items[r.view.items.length-2].fn();
    }
    assert.equal(p.done,true);
    if(ep===episodes.at(-1)){
      const prefix={
        ru:{mercy:"живая перекличка",truth:"свидетельская катушка",duty:"отрезанная линия"},
        en:{mercy:"living roll call",truth:"witness reel",duty:"severed line"},
        uk:{mercy:"жива перекличка",truth:"котушка свідчень",duty:"відсічена лінія"},
        zh:{mercy:"活人的点名",truth:"证词录音带",duty:"切断的线路"}
      };
      assert.ok(r.view.body.includes(prefix[language][target]),r.view.body);
    }
    const copy=JSON.parse(g.saved);
    assert.equal(copy.fourthHorn.posts[ep.id].done,true);
    // Simulated reload: use recorded save as a different state object.
    g.G=copy;g.session++;
    L.fourthHorn.open();
    const credits=g.G.credits, xp=g.G.xp;
    r.click(x=>x.id===ep.id);
    assert.equal(g.G.credits,credits);assert.equal(g.G.xp,xp);
    assert.ok(r.view.body.includes(l(ep.close)));
  }
}
assert.deepEqual([...modes].sort(),["balance","cipher","deduction","evidence","hybrid","rhythm","route","voices"]);
console.log("OK six episodes, twelve scenes, eight puzzle types, three attainable endings in Russian, plus non-duplicating save rewards");

if(fs.existsSync(path.join(root,"js","night-routes-content.js"))){
 for(const [i,lang] of languages.entries()){
  const routes=["night-routes-content.js","night-archive-content.js"], l=row=>row[i];
  const dataset=rig(lang,routes).L;
  assert.equal(dataset.nightArchiveContent.length,6);
  const allDocs=dataset.nightArchiveContent.flatMap(g=>g.entries);
  assert.equal(allDocs.length,24);assert.equal(new Set(allDocs.map(x=>x.id)).size,24);
  assert.equal(new Set(allDocs.map(x=>x.type)).size,6);
  for(const doc of allDocs){assert.equal(doc.text.length,1);assert.ok(l(doc.text).length>25);}
  for(const [epIndex,id] of dataset.fourthHornContent.map(e=>e.id).entries())for(const ix of [0,1]){
   const r=rig(lang,routes), L=r.L, ep=L.fourthHornContent[epIndex], route=L.nightRoutes[id][ix];
   assert.equal(L.nightRoutes[id].length,2);assert.equal(route.steps.length,2);
   r.g.G.L=99;
   r.g.G.fourthHorn={v:1,posts:{}};
   for(const prev of L.fourthHornContent.slice(0,epIndex))r.g.G.fourthHorn.posts[prev.id]={step:1,done:true,solved:{},choices:{}};
   L.fourthHorn.open();
   r.click(x=>x.id===id);
   const p=r.g.G.fourthHorn.posts[id];
   r.view.items[2].fn(); // choose experience route
   r.click(x=>x.id===route.id);
   for(const [n,k] of route.steps.entries()){
    assert.equal(r.view.opts.intro,l(k.prompt));
    // Verify wrong choice doesn't change route and all clues can be reviewed.
    r.click(l(k.choices.find((_,j)=>j!==k.answer)));
    assert.equal(p.route.check,n);
    r.close();r.view.items[0].fn();assert.ok(r.view.body.includes(l(k.clues[0])));r.close();
    r.click(l(k.choices[k.answer]));
    assert.equal(p.route.check,n+1);r.close();
   }
   assert.ok(r.view.body.includes(l(route.result)));
   r.close();
   assert.equal(JSON.parse(r.g.saved).fourthHorn.posts[id].route.id,route.id);
  }
  const r=rig(lang,routes);
  r.L.fourthHorn.docs(null,["book"]);
  assert.equal(r.view.items.filter(x=>x.id&&x.disabled).length,r.L.nightArchiveContent.filter(x=>x.minDepth>1&&x.entries.some(d=>d.type==="book")).length);
  r.g.G.maxF={25:1};r.L.fourthHorn.docs();
  const collection=r.L.nightArchiveContent.at(-1), entry=collection.entries[0];
  r.click(x=>x.id===collection.id);
  r.click(x=>x.id===entry.id);assert.ok(r.view.body.includes(l(entry.text)));
  assert.equal(JSON.parse(r.g.saved).fourthHorn.documents[entry.id],true);
 }
 console.log("OK 12 two-step investigation routes, fixed branching, 24 documents and six types in Russian");
}

if(process.env.CHROMIUM_PATH)(async function browserSmoke(){
 const {chromium}=require("playwright"),http=require("node:http");
 const server=http.createServer((req,res)=>{
  const f=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}
  const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".ogg":"audio/ogg"};
  res.writeHead(200,{"Content-Type":mime[path.extname(f)]||"application/octet-stream"});fs.createReadStream(f).pipe(res);
 });
 let b;
 try{
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--autoplay-policy=no-user-gesture-required"]});
  const p=await b.newPage({hasTouch:true});
  const errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.addInitScript(()=>localStorage.setItem("lab_settings",JSON.stringify({language:"ru",languageChosen:1,turnBased:1})));
  await p.goto("http://127.0.0.1:"+server.address().port+"/index.html");
  await p.waitForFunction(()=>window.LAB_READY===true);
  await p.keyboard.press("Space");
  await p.waitForFunction(()=>LAB.ui.screen()==="menu");
  await p.evaluate(()=>{
   LAB.game.newGame();
   const g=LAB.game;
   for(let floor=1;floor<=20;floor++){
    const fl=LAB.getFloor(g.G.seed,1,floor);
    const o=fl.objs.find(x=>x.type==="radio");
    if(!o)continue;
    const point=Object.values(LAB.DIRS).map(v=>[o.x+v[0],o.y+v[1]]).find(v=>[LAB.T.ROOM,LAB.T.CORR].includes(fl.t[v[1]*LAB.W+v[0]])&&!fl.objAt[v[1]*LAB.W+v[0]]);
    if(!point)continue;
    if(floor!==g.G.F)g.enterFloor(1,floor,"down",true);
    g.G.x=point[0];g.G.y=point[1];
    g.CUR.focus={ref:g.CUR.fl.objs.find(x=>x.id===o.id)};g.CUR.lastBump=Date.now();g.interact();
    if(LAB.ui.top().items.some(x=>x.id==="fourth-horn-radio"))return;
   }
   throw Error("Could not find a radio with the story channel");
  });
  async function select(s){
   const present=await p.evaluate(({label,id})=>{
    const w=LAB.ui.top(); const i=w.items.findIndex(o=>id?o.id===id:o.label===label);
    if(i<0)return {title:w.title,labels:w.items.map(i=>i.label)};
    w.i=i;return null;
   },typeof s==="string"?{label:s}:s);
   assert.equal(present,null,JSON.stringify(present));
   await p.keyboard.press("Enter");
  }
  await select({id:"fourth-horn-radio"});
  const locked=await p.evaluate(()=>LAB.ui.top().items.filter(x=>x.disabled).length);
  assert.equal(locked,5);
  await select({id:"canteen"});
  assert.equal(await p.evaluate(()=>LAB.ui.top().title),"Две линии");
  await p.evaluate(()=>{
   window.cues=[];
   const play=LAB.Bank.play;
   LAB.Bank.play=function(id,o){const h=play.call(this,id,o);if(id==="nightshift"&&h){
    const cue={offset:o.offset,duration:o.duration,actual:h.dur,start:h.src.context.currentTime,handle:h};
    h.src.addEventListener("ended",()=>{cue.elapsed=h.src.context.currentTime-cue.start;});
    cues.push(cue);
   }return h;};
  });
  await select("Послушать звук без речи");
  await p.waitForFunction(()=>cues.length>0);
  assert.ok(await p.evaluate(()=>cues[0].duration>1&&cues[0].actual<=cues[0].duration+0.01));
  await p.waitForFunction(()=>cues[0].elapsed>0,null,{timeout:12000});
  const heard=await p.evaluate(()=>({seconds:cues[0].elapsed,want:cues[0].duration}));
  assert.ok(Math.abs(heard.seconds-heard.want)<0.35,JSON.stringify(heard));
  console.log("Web Audio ended:",heard);
  await select("Послушать звук без речи");
  await p.waitForFunction(()=>cues.length===2);
  await select("Проверить обстановку: выбрать путь");
  assert.ok(await p.evaluate(()=>cues[1].handle.stopped),"Changing scenes must stop the replay");
  const choice=await p.evaluate(()=>LAB.nightRoutes.canteen[1]);
  await select({id:choice.id});
  for(const step of choice.steps){
   await select(step.choices[step.answer][0]);
   await select("Закрыть запись");
  }
  await select("Закрыть запись"); // branch summary
  assert.equal(await p.evaluate(()=>LAB.game.G.fourthHorn.posts.canteen.route.check),2);
  await select("Решить задачу");
  const answers=await p.evaluate(()=>LAB.fourthHornContent[0].scenes.map(s=>s.puzzle.choices[s.puzzle.answer][0]));
  await select(answers[0]);await select("Закрыть запись");await select("Продолжить");
  await select("Решить задачу");await select(answers[1]);await select("Закрыть запись");
  await select("Принять решение");
  const pick=await p.evaluate(()=>LAB.fourthHornContent[0].scenes[1].decision.choices[1]);
  await select(pick.label[0]);await select("Подтвердить выбор");await select("Закрыть запись");
  await select("Закрыть дело и получить награду");
  await select("Закрыть запись");
  await select("Архив документов ночной смены");
  const doc=await p.evaluate(()=>LAB.nightArchiveContent.find(d=>d.minDepth<=LAB.game.G.L));
  assert.ok(doc);
  await select({id:doc.id});await select({id:doc.entries[0].id});
  const snapshots=await p.evaluate(id=>{
   const g=LAB.game,before={p:g.G.fourthHorn.posts.canteen,doc:g.G.fourthHorn.documents[id],credits:g.G.credits};
   if(!g.saveSlot(1)||!g.loadSlot(1))throw Error("Could not save/reload completed story");
   return [before,{p:g.G.fourthHorn.posts.canteen,doc:g.G.fourthHorn.documents[id],credits:g.G.credits}];
  },doc.entries[0].id);
  assert.deepEqual(snapshots[0],snapshots[1]);assert.ok(snapshots[1].p.done);assert.equal(snapshots[1].doc,true);
  assert.deepEqual(errors,[]);
  console.log("OK in-world radio, real scene audio slice, two checks, final decision and documents survive a real save/reload");
 }finally{if(b)await b.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
