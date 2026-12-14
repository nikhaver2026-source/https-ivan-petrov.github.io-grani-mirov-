/* Run with Node. Exercises the real puzzle runtime without Web Audio hardware. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const source=(name)=>fs.readFileSync(path.join(__dirname,"..","js",name),"utf8");
function setup(language,touch=false){
  const calls={voices:[],tones:[],time:0},timeouts=new Map(),events={};let id=0,view;
  function tick(delta){
    const until=calls.time+delta;
    for(;;){
      const hit=[...timeouts].sort((a,b)=>a[1].time-b[1].time)[0];
      if(!hit || hit[1].time>until)break;
      calls.time=hit[1].time;timeouts.delete(hit[0]);hit[1].fn();
    }
    calls.time=until;
  }
  const Lab={
    settings:{language},
    say(s,opts){calls.voices.push({message:s,time:calls.time});calls.speechLocale=opts&&opts.speechLocale;},
    Speech:{busy:()=>false,userAct(){},hush(){}},
    AE:{ensure(){}},
    i18n:{code:()=>language},
    game:{G:{L:1,dead:false},entered:true,session:1,autosaveSoon(){this.saved=JSON.stringify(this.G);}},
    ui:{menu(title,items,options){view={title,items,options};},note(title,body){view={title,body};},closeAll(){view=null;}},

    UI:{ok(){},error(){},click(){}},
    Sound:{tone(f,d,o){const t={f,d,o,time:calls.time,stopped:false};calls.tones.push(t);return {stop(){t.stopped=true;}};}},
    K:(touchHelp,keys)=>touch&&!Lab.keysMode?touchHelp:keys,
    safe:f=>f(),
    Rng(seed,tag){let x=9;for(const v of seed+tag)x=(Math.imul(x,31)+v.charCodeAt(0))>>>0;return {int(a,b){x=(Math.imul(x,1664525)+1013904223)>>>0;return a+(x%(b-a+1));}};}
  };
  const ctx=vm.createContext({
    window:{LAB:Lab,addEventListener(){}},
    document:{getElementById:id=>id==="pad"?{addEventListener(){}}:null,
      addEventListener:(name,fn)=>{events[name]=fn;}},
    setTimeout(fn,ms){timeouts.set(++id,{fn,time:calls.time+ms});return id;},
    clearTimeout(h){timeouts.delete(h);},
    Date:{now:()=>calls.time}
  });
  for(const name of ["signal-order.js","minigames.js","input.js","fourth-horn-content.js","fourth-horn.js"])vm.runInContext(source(name),ctx);
  Lab.input.init();
  const keys={tap:" ",dtap:"Enter",back:"Escape",L:"ArrowLeft",R:"ArrowRight",U:"ArrowUp"};
  const input=(kind,dir)=>{
    if(touch){Lab.input.dispatch({kind,n:kind==="back"?2:1,dir:kind==="back"?"D":dir,...(kind==="back"?{kind:"swipe"}:{})});return;}
    const key=keys[dir||kind];let prevented=false;
    events.keydown({key,preventDefault(){prevented=true;}});
    assert.ok(prevented,"puzzle receives "+key);
  };
  const act=(kind,dir,n=1)=>Lab.mini.gesture({kind,dir,n});
  return {Lab,calls,tick,act,input,get view(){return view;}};
}
const abcs={ru:"АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ",en:"ABCDEFGHIJKLMNOPQRSTUVWXYZ",uk:"АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ",zh:"ABCDEFGHIJKLMNOPQRSTUVWXYZ"};
const targets={ru:"КЛЮЧИ",en:"ALARM",uk:"ЗАМОК",zh:"GUANG|光|guāng"};
function solve(s){
  const c=s.Lab.mini._cur();
  function select(k){
    while(c.pos!==k)s.act("swipe",c.pos>k?"L":"R");
  }
  for(let i=0;i<c.n;i++){
    let at=c.arr.indexOf(c.board.goal[i]);
    while(at>i){select(at-1);s.act("swipe","U");at--;}
  }
  assert.deepEqual([...c.arr],[...c.board.goal]);
}
for(const [lang,abc] of Object.entries(abcs)){
  for(const mode of ["hybrid","cipher"]){
    const s=setup(lang), {Lab,calls,tick,act}=s;let result=null;
    Lab.mini.sortTones(5,(ok,away,data)=>{result={ok,away,data};},{orderMode:mode,word:targets,boardId:"story"});
    const c=Lab.mini._cur(),b=c.board;
    assert.equal(b.word[0],targets[lang].split("|")[0]);
    assert.equal(b.pairs.length,5);
    assert.equal(b.pair,true);
    assert.notDeepEqual([...b.arr],[...b.goal]);
    assert.equal(b.pairs.map(ch=>abc[(abc.indexOf(ch)-b.shift+abc.length)%abc.length]).join(""),b.word[0]);
    act("dtap");assert.equal(c.phase,undefined,"an unsorted row cannot advance");
    const announced=Lab.signalOrder.position(c,0);
    act("tap");const replayStart=calls.time;
    tick(300);assert.equal(calls.tones.at(-1).f,c.arr[0]);
    assert.deepEqual(calls.voices.at(-1),{message:announced,time:replayStart+300});
    const interrupted=calls.tones.at(-1);
    const moveAt=calls.time;
    act("swipe","R");tick(300);
    assert.equal(interrupted.stopped,true,"a new action stops prior playback");
    assert.equal(calls.voices.at(-1).time,moveAt+300);
    assert.equal(calls.voices.at(-1).message,Lab.signalOrder.position(c,1));
    const wrongOrder=[...c.arr];solve(s);
    assert.notDeepEqual([...c.arr],wrongOrder);
    act("dtap");
    assert.equal(c.phase,mode==="cipher"?"cipher":"reveal");
    assert.equal(result,null);
    if(mode==="cipher"){
      assert.ok(b.shift>=1 && b.shift<=3);
      assert.equal(new Set(b.choices.map(w=>w[0])).size,3);
      const correct=b.choices.indexOf(b.word);
      if(c.answer===correct)act("swipe","R");
      act("dtap"); assert.equal(c.phase,"cipher","a wrong word cannot advance");
      while(c.answer!==correct)act("swipe","R");
      act("tap");assert.equal(calls.voices.at(-1).message,Lab.signalOrder.clue(b,correct));
      act("dtap");assert.equal(c.phase,"reveal");
    }
    act("tap");
    assert.equal(calls.voices.at(-1).message.indexOf(Lab.signalOrder.resultText(b)),0);
    act("dtap");tick(80);
    assert.equal(result.ok,true);
    assert.equal(result.away,undefined);
    assert.equal(result.data.word,b.word[0]);
    assert.equal(result.data.letters,b.pairs.join(""));
  }
}
{
  const s=setup("ru");let result;
  s.Lab.mini.sortTones(5,(ok,away)=>{result=[ok,away];},{orderMode:"hybrid"});
  s.act("tap");s.tick(50);const voices=s.calls.voices.length;
  s.act("back");s.tick(10000);
  assert.deepEqual(result,[false,true]);
  assert.equal(s.calls.voices.length,voices+1,"cancel silences stale replay and leaves one exit message");
  assert.ok(s.calls.tones.every(t=>t.stopped));
}
{
  const s=setup("ru"),{Lab,calls,tick,input}=s;
  Lab.settings.puzzleVol=0;
  let result=null;
  Lab.mini.sortTones(5,(ok,away,data)=>{result={ok,away,data};},{orderMode:"hybrid",word:{ru:"ЛАМПА"},practice:true});
  const c=Lab.mini._cur();
  c.arr.splice(0,5,220,262,311,370,440);
  input("tap");const normal=calls.voices.at(-1).message;
  assert.match(normal,/262 герц — А/);
  assert.match(normal,/440 герц — А/);
  [c.arr[1],c.arr[4]]=[c.arr[4],c.arr[1]];
  input("tap");const reversed=calls.voices.at(-1).message;
  assert.notEqual(normal,reversed);
  assert.match(reversed,/Место 2 — 440 герц — А/);
  input("dtap");assert.equal(c.phase,undefined);
  [c.arr[1],c.arr[4]]=[c.arr[4],c.arr[1]];
  input("dtap");assert.equal(c.phase,"reveal");
  assert.equal(result,null);
  input("dtap");tick(1000);
  assert.equal(result.data.word,"ЛАМПА");
  assert.equal(calls.tones.length,0);
}
{
  const s=setup("en"),{Lab,calls,tick,input}=s;
  Lab.settings.puzzleVol=0.8;
  Lab.settings.puzzlePitchLabels=1;
  Lab.mini.sortTones(5,()=>{},{orderMode:"hybrid"});
  const c=Lab.mini._cur();
  input("tap");
  assert.equal(calls.tones.at(-1).f,c.arr[0],"opt-in retains normal audible playback");
  tick(300);
  assert.match(calls.voices.at(-1).message,new RegExp(c.arr[0]+" hertz"));
  input("back");
  const voices=calls.voices.length;
  tick(10000);
  assert.equal(calls.voices.length,voices);
  assert.ok(calls.tones.every(t=>t.stopped));
}
const hertz={ru:"герц",en:"hertz",uk:"герц(?:ів|и)?",zh:"赫兹"};
for(const [locale,abc] of Object.entries(abcs))for(const touch of [false,true])for(const sceneId of ["sideband","tags"]){
  const s=setup(locale,touch),{Lab,calls,tick,input}=s;
  Lab.settings.puzzleVol=0;
  const g=Lab.game.G;
  const content=Lab.fourthHornContent;
  const ep=content.find(e=>e.scenes.some(x=>x.id===sceneId));
  const step=ep.scenes.findIndex(x=>x.id===sceneId);
  const posts={};
  for(const earlier of content.slice(0,content.indexOf(ep)))posts[earlier.id]={done:true,choices:{}};
  const post=posts[ep.id]={step,solved:{},choices:{},done:false};
  g.L=ep.minDepth;
  g.fourthHorn={v:1,posts};
  Lab.fourthHorn.open();
  s.view.items.find(x=>x.id===ep.id).fn();
  s.view.items.at(-2).fn(); // evidence window, after optional route menu
  s.view.items[1].fn(); // launch the actual live board
  const pitchPattern=new RegExp("(\\d{3})\\s*"+hertz[locale],"g");
  const pitches=()=>{
    input("tap");
    assert.equal(calls.speechLocale,locale);
    return Array.from(calls.voices.at(-1).message.matchAll(pitchPattern),x=>Number(x[1]));
  };
  const initial=pitches();
  assert.equal(initial.length,5);
  assert.equal(new Set(initial).size,5);
  input("dtap");
  assert.equal(post.solved[sceneId],undefined);
  // Solve by reading the spoken/captioned row, not the internal pitches or goal.
  let cursor=0;
  for(let i=0;i<5;i++){
    let row=pitches(), index=row.indexOf(Math.min(...row.slice(i)));
    while(index>i){
      while(cursor!==index-1){const dir=cursor>index-1?"L":"R";input("swipe",dir);cursor+=dir==="L"?-1:1;}
      assert.match(calls.voices.at(-1).message,new RegExp(row[cursor]+"\\s*"+hertz[locale]));
      input("swipe","U");
      const next=pitches();
      assert.equal(next[index-1],row[index]);assert.equal(next[index],row[index-1]);
      row=next;index--;
    }
  }
  assert.deepEqual(pitches(),initial.slice().sort((a,b)=>a-b));
  input("dtap");tick(80);assert.equal(post.solved[sceneId],undefined,"the sorted row alone does not award success");
  const c=Lab.mini._cur();
  const word=ep.scenes[step].puzzle.word[locale].split("|")[0];
  if(sceneId==="sideband"){
    assert.equal(c.phase,"cipher");
    input("tap");
    assert.equal(c.board.pairs.map(ch=>abc[(abc.indexOf(ch)-c.board.shift+abc.length)%abc.length]).join(""),word);
    if(c.board.choices[c.answer][0]===word)input("swipe","R");
    input("dtap");assert.equal(c.phase,"cipher");
    while(c.board.choices[c.answer][0]!==word)input("swipe","R");
    input("dtap");
  }
  assert.equal(c.phase,"reveal");
  assert.equal(post.solved[sceneId],undefined);
  input("dtap");tick(80);
  assert.ok(post.solved[sceneId]);
  assert.equal(post.codes[sceneId],word);
  assert.equal(JSON.parse(Lab.game.saved).fourthHorn.posts[ep.id].codes[sceneId],word);
  assert.equal(calls.tones.length,0);
}
console.log("OK paired-tone and two-stage cipher puzzles in ru/en/uk/zh, including playback, cancellation, repeated letters and both muted story boards through keyboard and touch routing");
