#!/usr/bin/env node
/* Solve six seeded base families from the text actually shown to the player.
 * Chess uses an independent target-square geometry solver on the announced board.
 * The menu fixture follows ui.js: a same-title replacement does not call onClose;
 * a player's Back and closeAll do. Run with: node lab/tests/puzzles-base-audit.test.js */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"..","js"), timers=[], stack=[];
const ctx=vm.createContext({console,setTimeout(fn){timers.push(fn);},clearTimeout(){}});
for(const name of ["data","world","puzzles"])vm.runInContext(fs.readFileSync(path.join(root,name+".js"),"utf8"),ctx);
const L=ctx.LAB;
L.game={G:{seed:"tests",L:1,F:1}};
L.say=()=>{};L.UI={ok(){},error(){}};
L.atmos={play(){}};
const top=()=>stack.at(-1);
function close(){const w=stack.pop();if(w?.onClose)w.onClose();}
const flush=()=>{while(timers.length)timers.shift()();};
L.ui={
  menu(title,items,opts={}){
    const i=stack.findIndex(w=>w.title===title);
    if(i>=0)stack.splice(i);
    const w={title,items,...opts};stack.push(w);return w;
  },
  note(title,text,after,opts={}){
    this.menu(title,[{label:opts.closeLabel,fn:after}],opts).text=text;
  },
  closeAll(){while(top())close();},
  closeTop:close,refresh(){}
};
const itemLabel=it=>typeof it.label==="function"?it.label():it.label;
function click(re){
  const w=top();assert.ok(w,"menu must be open");
  const all=w.items.filter(it=>typeof re==="string"?itemLabel(it)===re:re.test(itemLabel(it)));
  assert.equal(all.length,1,w.title+": "+String(re)+" matches "+all.length);
  const it=all[0];it.fn();
  if(top()===w){
    if(!(it.keep||it.info||w.keep))stack.pop();
    else if(w.rebuild)w.items=w.rebuild();
  }
  flush();
}
function begin(kind,seed,opts={}){
  assert.equal(stack.length,0);
  const events=[];
  assert.equal(L.puzzles.open(kind,seed,(...e)=>events.push(e),opts),true);
  const text=top().text;
  assert.ok(text&&!/undefined|null|NaN/.test(text));
  return {text,events,start(){click(kind==="chess"?"К доске":"К решению");assert.deepEqual(events,[]);}};
}
function done(o){assert.deepEqual(o.events,[[true]]);assert.equal(stack.length,0);}
const allPerm=a=>a.length===0?[[]]:a.flatMap((v,i)=>allPerm(a.filter((_,k)=>k!==i)).map(r=>[v,...r]));
const between=(s,re)=>{const m=s.match(re);assert.ok(m,re+" missing from "+s);return m[1];};

function breaker(o){
  const n=+between(o.text,/требует ровно (\d+)/);
  const vals=[...o.text.matchAll(/номер \d+ — (\d+) А/g)].map(m=>+m[1]);
  let selected=null;
  for(let mask=1;mask<(1<<vals.length);mask++){
    const xs=vals.flatMap((v,i)=>mask>>i&1?[i]:[]);
    if(xs.reduce((s,i)=>s+vals[i],0)===n){selected=xs;break;}
  }
  assert.ok(selected,"no permitted subset has the advertised current");
  o.start();
  selected.forEach(i=>click(new RegExp("^Автомат "+(i+1)+",")));
  click("Подать питание на привод");done(o);
}
function decon(o){
  const steps=[...between(o.text,/шаг(?:а|ов)?: (.+?)\. Инструкция/).matchAll(/«([^»]+)»/g)].map(m=>m[1]);
  const rules=between(o.text,/Инструкция на стене: (.+?)\. Соберите/).split("; ");
  const fit=p=>rules.every(r=>{
    const a=[...r.matchAll(/«([^»]+)»/g)].map(m=>p.indexOf(m[1]));
    if(r.startsWith("первым"))return a[0]===0;
    if(r.startsWith("последним"))return a[0]===p.length-1;
    if(r.includes("сразу после"))return a[0]===a[1]+1;
    assert.ok(r.includes("раньше, чем"),r);return a[0]<a[1];
  });
  const hits=allPerm(steps).filter(fit);
  assert.equal(hits.length,1,"decon order must be deducible and unique");
  o.start();hits[0].forEach((s,i)=>click("Шаг "+(i+1)+": "+s));done(o);
}
function labels(o){
  const labels=[...o.text.matchAll(/номер \d+ — «([^»]+)»/g)].map(m=>m[1]);
  const given=[...o.text.matchAll(/содержимое контейнера (\d+) [^;]+? — значит, там ([^;.]+)/g)];
  const hits=allPerm(labels).filter(p=>p.every((v,i)=>v!==labels[i])&&given.every(x=>p[+x[1]-1]===x[2]));
  assert.equal(hits.length,1,"the printed label constraints must have one solution");
  o.start();
  hits[0].forEach((s,i)=>{click(new RegExp("^Контейнер "+(i+1)+" "));click(s);});
  click("Сдать ответ");done(o);
}
function dosim(o){
  const values=re=>[...o.text.matchAll(re)].map(m=>+m[1]);
  const rr=values(/ряд \d+ — (\d+)/g),cc=values(/место \d+ — (\d+)/g);
  const hits=[];
  for(let y=0;y<rr.length;y++)for(let x=0;x<cc.length;x++){
    const reach=(y2,x2)=>{const d=Math.abs(y-y2)+Math.abs(x-x2);return d===0?10:d===1?3:0;};
    if(rr.every((v,i)=>v===cc.reduce((s,_,j)=>s+reach(i,j),0))&&cc.every((v,j)=>v===rr.reduce((s,_,i)=>s+reach(i,j),0)))hits.push([y,x]);
  }
  assert.equal(hits.length,1,"the published totals must point to exactly one container");
  const [y,x]=hits[0];
  o.start();click("Ряд "+(y+1));click("Ряд "+(y+1)+", место "+(x+1));done(o);
}
function shifts(o){
  const people=between(o.text,/Дежурили (.+?) — по одному/).split(", ");
  const posts=between(o.text,/по одному (.+?)\. Уцелело/).split(", ");
  const query=between(o.text,/Замок спрашивает: кто дежурил (.+?)\?/);
  const gen=n=>n.endsWith("а")?n.slice(0,-1)+"ой":n.endsWith("ь")?n.slice(0,-1)+"я":n+"а";
  const rules=between(o.text,/Уцелело: (.+?)\. Замок/).split("; ").map(c=>{
    const n=c.match(/^(.+) не дежурила? (.+)$/);
    if(n)return {who:n[1],post:posts.indexOf(n[2]),time:false};
    const t=c.match(/^смена (.+?) кончилась раньше смены того, кто дежурил (.+)$/);
    assert.ok(t,c);return {who:people.find(p=>gen(p)===t[1]),post:posts.indexOf(t[2]),time:true};
  });
  assert.ok(rules.every(r=>r.who&&r.post>=0));
  const ordered=allPerm(people);
  const hits=ordered.filter(p=>rules.every(r=>p[r.post]!==r.who)&&ordered.some(time=>rules.every(r=>!r.time||time.indexOf(r.who)<time.indexOf(p[r.post]))));
  assert.equal(hits.length,1,"the printed constraints and shift chronology must agree");
  o.start();click(hits[0][posts.indexOf(query)]);done(o);
}
function tally(o){
  const start=+between(o.text,/было (\d+)\./);
  const rows=between(o.text,/Записи по порядку: (.+?)\. Сколько/).split("; ");
  let n=start;
  for(const row of rows){
    const q=+between(row,/(\d+)$/);assert.ok(q>0,"zero stock entry");
    n+=row.startsWith("получено")||row.startsWith("возвращено")?q:-q;
    assert.ok(n>0,"warehouse tally went negative");
  }
  o.start();click(String(n));done(o);
}

const files=["а","бэ","цэ","дэ","е","эф","жэ","аш"];
const names=["король","ферзь","ладья","слон","конь","пешка"];
const offsets=Array.from({length:64},(_,i)=>i);
const colour=x=>x[0], piece=x=>x[1];
function boardSquares(text){
  const b=Array(64).fill("");
  for(const [label,c] of [["Белые","w"],["Чёрные","b"]]){
    const s=between(text,new RegExp(label+": ([^.]+)\\."));
    for(const v of s.split(", ")){
      const m=v.match(/^(\S+) (\S+) ([1-8])$/);assert.ok(m,v);
      const i=(+m[3]-1)*8+files.indexOf(m[2]);assert.ok(i>=0&&!b[i]);
      b[i]=c+String(names.indexOf(m[1]));
    }
  }
  return b;
}
function aims(b,f,t,attack){
  if(f===t||!b[f]||(!attack&&b[t]&&colour(b[f])===colour(b[t])))return false;
  const dx=t%8-f%8, dy=(t>>3)-(f>>3), ax=Math.abs(dx), ay=Math.abs(dy);
  switch(+piece(b[f])){
    case 0:return Math.max(ax,ay)===1;
    case 4:return ax*ay===2;
    case 5:{
      const sign=colour(b[f])==="w"?1:-1, home=sign===1?1:6;
      if(ax===1&&dy===sign)return attack||!!b[t];
      if(attack||dx||b[t])return false;
      return dy===sign||(dy===2*sign&&(f>>3)===home&&!b[f+8*sign]);
    }
  }
  const p=+piece(b[f]);
  if(!((p===1||p===2)&&(dx===0||dy===0))&&!((p===1||p===3)&&ax===ay))return false;
  const step=Math.sign(dx)+8*Math.sign(dy);
  for(let j=f+step;j!==t;j+=step)if(b[j])return false;
  return true;
}
function attacked(b,t,side){return offsets.some(f=>colour(b[f])===side&&aims(b,f,t,true));}
function after(b,f,t){const out=b.slice();out[t]=out[f];out[f]="";return out;}
function opponent(c){return c==="w"?"b":"w";}
function legal(b,side){
  const all=[];
  for(const f of offsets)if(colour(b[f])===side)for(const t of offsets)
    if(piece(b[t])!=="0"&&aims(b,f,t,false)){
      const next=after(b,f,t);
      if(!attacked(next,next.indexOf(side+"0"),opponent(side)))all.push([f,t]);
    }
  return all;
}
function spoken(i){return files[i%8]+" "+((i>>3)+1);}
function playChess(o,b,[f,t]){
  const p=names[+piece(b[f])];
  o.start();click(p.charAt(0).toUpperCase()+p.slice(1)+" "+spoken(f));
  click(new RegExp("^На "+spoken(t)+"(?:$| —)"));
}
function chess(pos,catalog){
  const o=begin("chess",1,{pos}),b=boardSquares(o.text),tag=b.join("|");
  assert.ok(!catalog.has(tag),"duplicate position");catalog.add(tag);
  assert.ok(!attacked(b,b.indexOf("b0"),"w"),"black should not already be in check on White’s turn");
  const moves=legal(b,"w");
  const mates=moves.filter(([f,t])=>{const next=after(b,f,t);return attacked(next,next.indexOf("b0"),"w")&&!legal(next,"b").length;});
  assert.ok(mates.length,"no actual mate in one from the announced position");
  mates.forEach((m,i)=>{const p=i?begin("chess",1,{pos}):o;playChess(p,b,m);done(p);});
  const wrong=moves.find(([f,t])=>!mates.some(m=>m[0]===f&&m[1]===t));
  assert.ok(wrong,"position must have a non-mating distractor");
  const p=begin("chess",1,{pos});playChess(p,b,wrong);close();flush();
  assert.deepEqual(p.events,[[false,true,true]],"leaving after a non-mating move requests a fresh position");
  return mates.length;
}
const families={breaker,decon,labels,dosim,shifts,tally};
const seeds=[1,99999,7920,107918,...Array.from({length:146},(_,i)=>1+(31337*(i+5))%99999+7919*(Math.floor(i/17)%6))];
let solves=0;
for(const level of [1,20,40,60]){
  L.game.G.L=level;
  for(const [kind,solve] of Object.entries(families))for(const seed of seeds){
    try{solve(begin(kind,seed));solves++;}
    catch(e){throw new Error(kind+" level="+level+" seed="+seed,{cause:e});}
  }
}
const catalog=new Set();
const chessSolves=L.puzzles._chessCheck().reduce((sum,_,pos)=>sum+chess(pos,catalog),0);
assert.equal(catalog.size,10);
for(const kind of [...Object.keys(families),"chess"]){
  const o=begin(kind,1);close();flush();
  assert.deepEqual(o.events,[[false,true,false]],kind+": leaving condition must fire cleanly once");
  const p=begin(kind,1);p.start();close();flush();
  assert.deepEqual(p.events,[[false,true,false]],kind+": leaving solution untouched must fire once");
}
const started=begin("breaker",1);started.start();click(/^Автомат 1,/);close();close();flush();
assert.deepEqual(started.events,[[false,true,true]],"leaving after an action requests a new board once");
/* Frozen shuffle used to create a note whose labels contradicted its rules. */
{
  const rng=L.Rng;
  try{L.Rng=()=>({shuffle(a){return a;}});labels(begin("labels",1));}
  finally{L.Rng=rng;}
}
console.log("OK "+solves+" seeded menu solutions, "+catalog.size+" chess positions / "+chessSolves+" independently found mating moves, and clean/started Back callbacks");
