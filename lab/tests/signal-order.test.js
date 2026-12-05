#!/usr/bin/env node
/* Chromium: menu, keyboards and gestures, all 12 mode/locale pairs,
   and a real generated stand. node lab/tests/signal-order.test.js */
"use strict";
const assert=require("node:assert/strict"), fs=require("node:fs"), http=require("node:http"), path=require("node:path");
const { chromium }=require("playwright");
const root=path.resolve(__dirname,"..");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".ogg":"audio/ogg",".wav":"audio/wav"};
const server=http.createServer((req,res)=>{
  const file=path.resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"});
  fs.createReadStream(file).pipe(res);
});
(async()=>{
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  let browser;
  try {
    const bin=process.env.CHROMIUM_PATH || (fs.existsSync("/opt/pw-browsers/chromium")?"/opt/pw-browsers/chromium":fs.existsSync("/usr/bin/chromium")?"/usr/bin/chromium":undefined);
    browser=await chromium.launch({executablePath:bin,args:["--autoplay-policy=no-user-gesture-required"]});
    const page=await browser.newPage({viewport:{width:412,height:860},hasTouch:true});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));
    await page.goto("http://127.0.0.1:"+server.address().port+"/index.html");
    await page.waitForFunction(()=>window.LAB_READY===true);
    await page.evaluate(()=>{
      window.spoken=[];
      LAB.say=function(t){spoken.push(t);LAB.Speech.sayN++;};
      LAB.Speech.busy=()=>false;
    });
    await page.keyboard.press("Space");
    await page.waitForFunction(()=>LAB.ui.screen()==="menu");
    const clickMenu=(desc)=>page.evaluate(desc=>{
      const w=LAB.ui.top();
      const i=w.items.findIndex(x=>x.label===desc);
      if(i<0)throw new Error("Missing "+desc+" in "+w.title);
      w.i=i;
    },desc).then(()=>page.keyboard.press("Enter"));
    const gest=(kind,dir,n=1)=>page.evaluate(g=>LAB.input.dispatch(g),{kind,dir,n});
    const getBoard=()=>page.evaluate(()=>{const c=LAB.mini._cur();return c?{mode:c.board.mode,goal:c.board.goal,arr:c.arr,pos:c.pos,swaps:c.swaps,prompt:c.board.prompt}:null;});
    const abcs={ru:"АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ",en:"ABCDEFGHIJKLMNOPQRSTUVWXYZ",uk:"АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ",zh:"ABCDEFGHIJKLMNOPQRSTUVWXYZ"};
    const startNames={
      ru:["Пять тонов","Алфавитный замок","Словесный замок"],
      en:["Five tones","Alphabet lock","Word lock"],
      uk:["П’ять тонів","Абетковий замок","Словесний замок"],
      zh:["五个音调","字母排序锁","拼音词锁"]
    };
    const selectLang=async(lang)=>{
      await clickMenu("Настройки");
      const languageItem=await page.evaluate(()=>LAB.fogTrace.tr("language"));
      await clickMenu(languageItem);
      await clickMenu({ru:"Русский",en:"English",uk:"Українська",zh:"简体中文"}[lang]);
      await page.waitForFunction(l=>LAB.settings.language===l,lang);
      await page.keyboard.press("Escape");
    };
    const solve=async(send)=>{
      const c=await getBoard();let pos=c.pos;
      const arr=c.arr.slice();
      for(let i=0;i<5;i++){
        let j=arr.indexOf(c.goal[i],i);
        while(j>i){
          while(pos<j-1){await send("R");pos++;}
          while(pos>j-1){await send("L");pos--;}
          await send("U");
          [arr[j-1],arr[j]]=[arr[j],arr[j-1]];j--;
        }
      }
      assert.deepEqual((await getBoard()).arr,c.goal);
      await send("check");
      await page.waitForFunction(()=>!LAB.mini.active(),null,{timeout:6000});
    };
    const keyboard=d=>page.keyboard.press({R:"ArrowRight",L:"ArrowLeft",U:"ArrowUp",check:"Enter"}[d]);
    const swipe=d=>d==="check"?gest("dtap"):gest("swipe",d);
    for(const lang of Object.keys(abcs)){
      await selectLang(lang);
      await clickMenu("Руководство");
      const practice=await page.evaluate(()=>LAB.signalOrder.tr("practice"));
      await clickMenu(practice);
      const before=await page.evaluate(()=>JSON.stringify(LAB.game.G));
      for(let i=0;i<3;i++){
        await clickMenu(startNames[lang][i]);
        const c=await getBoard();
        assert.equal(c.mode,["tone","alphabet","word"][i]);
        assert.equal(c.goal.length,5);
        assert.notDeepEqual(c.arr,c.goal);
        if(i===1)assert.deepEqual(c.goal.slice().sort((a,b)=>abcs[lang].indexOf(a)-abcs[lang].indexOf(b)),c.goal);
        if(i>0)assert.ok(c.goal.every(ch=>abcs[lang].includes(ch)));
        if(i===2 && lang==="zh")assert.match(c.prompt,/拼音.*五个字母/);
        await page.keyboard.press("Enter"); // wrong order is not a completed puzzle
        assert.equal((await getBoard()).swaps,0);
        if(i===1)await gest("tap");
        await solve(i===0?keyboard:swipe);
        await page.waitForFunction(t=>LAB.ui.top()&&LAB.ui.top().title===t,practice,{timeout:4500});
        assert.equal(await page.evaluate(()=>LAB.ui.top().title),practice);
      }
      await clickMenu(startNames[lang][1]);
      await gest("swipe","D",2);
      await page.waitForFunction(t=>LAB.ui.top()&&LAB.ui.top().title===t,practice,{timeout:4500});
      assert.equal(await getBoard(),null);
      assert.equal(await page.evaluate(()=>JSON.stringify(LAB.game.G)),before);
      await page.keyboard.press("Escape");await page.keyboard.press("Escape");
      console.log("OK three modes, wrong answer, exit, unchanged progress:", lang);
    }
    await selectLang("ru");
    const ids=await page.evaluate(()=>{
      const g=LAB.game;
      LAB.settings.turnBased=1;
      g.newGame();LAB.ui.showGame();
      let found;
      for(let level=20;!found&&level<40;level++)for(let floor=1;!found&&floor<=20;floor++){
        const fl=LAB.getFloor(g.G.seed,level,floor);
        for(const o of fl.objs){
          if(o.kind!=="sort"||o.type!=="puzzle")continue;
          const pos=Object.values(LAB.DIRS).map(d=>({x:o.x+d[0],y:o.y+d[1]})).find(p=>[LAB.T.ROOM,LAB.T.CORR].includes(fl.t[p.y*LAB.W+p.x])&&!fl.objAt[p.y*LAB.W+p.x]);
          if(pos){found={level,floor,id:o.id,pos};break;}
        }
      }
      if(!found)throw new Error("No generated frequency stand");
      g.enterFloor(found.level,found.floor,"down",true);
      g.G.x=found.pos.x;g.G.y=found.pos.y;
      g.CUR.focus={ref:g.CUR.fl.objs.find(o=>o.id===found.id)};
      g.CUR.lastBump=Date.now();g.interact();
      return found.id;
    });
    await clickMenu("Пройти испытание");
    const board=await getBoard();
    assert.ok(board && board.arr.length===5);
    await page.keyboard.press("Escape");await page.waitForTimeout(70);
    assert.equal(await page.evaluate(id=>LAB.game.CUR.fs.objs[id].pzN||0,ids),0);
    await page.evaluate(()=>LAB.game.interact());
    await clickMenu("Пройти испытание");
    assert.deepEqual((await getBoard()).arr,board.arr);
    const xp=await page.evaluate(()=>LAB.game.G.xp);
    await solve(swipe);
    await page.waitForFunction(id=>LAB.game.CUR.fs.objs[id].solved,ids);
    assert.ok(await page.evaluate(x=>LAB.game.G.xp!==x,xp));
    const final=await page.evaluate(()=>{const g=LAB.game;const p=[g.G.xp,g.G.credits];g.interact();return [p,[g.G.xp,g.G.credits]];});
    assert.deepEqual(final[0],final[1],"a solved stand must not pay twice");
    assert.deepEqual(errors,[]);
    console.log("OK world stand, same row after cancellation and one-time reward");
  } finally { if(browser)await browser.close();server.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
