/* Run with Node. Exercises the real puzzle runtime without Web Audio hardware. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const source=(name)=>fs.readFileSync(path.join(__dirname,"..","js",name),"utf8");
function setup(language){
  const calls={voices:[],tones:[],time:0},timeouts=new Map();let id=0;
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
    say:s=>calls.voices.push({message:s,time:calls.time}),
    Speech:{busy:()=>false},
    UI:{ok(){},error(){},click(){}},
    Sound:{tone(f,d,o){const t={f,d,o,time:calls.time,stopped:false};calls.tones.push(t);return {stop(){t.stopped=true;}};}},
    K:(touch,keys)=>keys,
    safe:f=>f(),
    Rng(seed,tag){let x=9;for(const v of seed+tag)x=(Math.imul(x,31)+v.charCodeAt(0))>>>0;return {int(a,b){x=(Math.imul(x,1664525)+1013904223)>>>0;return a+(x%(b-a+1));}};}
  };
  const ctx=vm.createContext({
    window:{LAB:Lab},
    setTimeout(fn,ms){timeouts.set(++id,{fn,time:calls.time+ms});return id;},
    clearTimeout(h){timeouts.delete(h);},
    Date:{now:()=>calls.time}
  });
  for(const name of ["signal-order.js","minigames.js"])vm.runInContext(source(name),ctx);
  const act=(kind,dir,n=1)=>Lab.mini.gesture({kind,dir,n});
  return {Lab,calls,tick,act};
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
for(const [lang,abc] of Object.entries({ru:abcs.ru})){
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
console.log("OK paired-tone and two-stage cipher puzzles in Russian, including playback and cancellation");
