/* Imprints are learned from measured exposure. Equipment and field records travel with the save. */
(function(L){
"use strict";
var cues=["kinetic","pulse","mind","guard","build","fit","fold","learn","record","drone","plate","click","pause"];
cues.forEach(function(k){L.SND["fog_"+k]={f:["fog/"+k+".ogg"],o:{bus:k==="build"||k==="fit"?"ui":"fx",vary:0}};});
var schools=["kinetic","pulse","mind","guard"];
var equipment=schools.concat(["drone","turret"]);
var design={
 kinetic:{level:6,dose:2,energy:4,range:4,desc:"kd",paths:["knock","heavy"]},
 pulse:{level:14,dose:4,energy:6,range:5,desc:"pd",paths:["chain","lock"]},
 mind:{level:26,dose:6,energy:5,range:6,desc:"md",paths:["chorus","lull"]},
 guard:{level:40,dose:8,energy:7,range:0,desc:"gd",paths:["shell","sustain"]},
 drone:{level:12,paths:["scan","medic","relay"]},turret:{level:16,paths:["brake","arc","pivot"]}
};
var modules=["lens","damper","boost"];
var tiers=[{scrap:3,wire:2,chip:1},{cap:2,ceramic:2,chip:2},{supercond:2,chip:3,cap:3}];
var fitting={lens:{lens:1,wire:1},damper:{ceramic:1,wire:1},boost:{cap:1,chip:1}};
var dirs={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
function hero(){return L.game.G;}
function state(){
 var g=hero();
 if(!g.fogTrace)g.fogTrace={dose:{},gear:{},cool:{},notes:[0],depth:0,relay:0,tuned:false};
 return g.fogTrace;
}
function gear(id){var s=state();return s.gear[id]||(s.gear[id]={rank:0,path:"",mods:[],owned:[]});}
function has(id,m){return gear(id).mods.indexOf(m)>=0?1:0;}
function tr(key){
 var row=L.fogText[key];
 if(L.i18n && L.i18n.line)return L.i18n.line(row);
 return row.split("|")[Math.max(0,["ru","en","uk","zh"].indexOf(L.settings.language))];
}
function label(key,n){return tr(key)+" "+n;}
function sfx(key){L.Sound.play("fog_"+key);}
function save(){L.game.autosaveSoon();}
function fail(key){L.say(tr(key));return false;}
function note(i){
 if(state().notes.indexOf(i)<0){state().notes.push(i);sfx("record");return true;}
 return false;
}
function activeGame(){return L.game.entered && !hero().dead && !hero().done;}
function tick(amount){
 if(!activeGame())return;
 var g=hero();
 if(!g.fogTrace && !(amount>0 && g.L>=6))return;
 var s=state(),unlocked=[];
 s.depth=Math.max(s.depth,g.L);
 Object.keys(s.cool).forEach(function(id){if(s.cool[id]>0)s.cool[id]--;});
 if(!(amount>0))return;
 schools.forEach(function(id){
  var d=design[id],v=s.dose[id]||0;
  if(g.L<d.level || v>=d.dose)return;
  s.dose[id]=Math.min(d.dose,v+amount);
  if(s.dose[id]>=d.dose)unlocked.push(tr(id));
 });
 if(unlocked.length){
  if(s.dose.kinetic>=design.kinetic.dose)note(1);
  if(s.dose.mind>=design.mind.dose)note(2);
  sfx("learn");L.say(tr("ready")+". "+unlocked.join(". "),{keep:true,interrupt:false});save();
 }
}
function learned(id){return (state().dose[id]||0)>=design[id].dose;}
function radius(id){var u=gear(id);return design[id].range+u.rank+2*has(id,"lens")+(L.drone.active()?state().relay:0);}
function energy(id){return Math.max(1,design[id].energy-has(id,"damper"));}
function dist(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y);}
function line(a,b){var cur=L.game.CUR;return L.los(cur.fl,cur.fs,a.x,a.y,b.x,b.y);}
function targets(id){
 var g=hero();
 return L.combat.foes().filter(function(f){return !f.dead&&!f.ally&&!f.calm&&!f.neutral&&!f.burrowed&&!f.phased&&!f.disguised &&
  (id!=="pulse"||f.kind==="mech") && (id!=="mind"||f.kind==="bio") && dist(f,g)<=radius(id) && line(g,f);
 }).sort(function(a,b){return dist(g,a)-dist(g,b);});
}
function push(f,n){
 if(f.boss || f.beh.indexOf("stationary")>=0)return;
 var g=hero(),dx=f.x-g.x,dy=f.y-g.y;
 var vx=Math.abs(dx)>=Math.abs(dy)?Math.sign(dx):0,vy=vx?0:Math.sign(dy);
 for(var i=0;i<n;i++){
  var x=f.x+vx,y=f.y+vy;
  if(!L.combat.canStand(f,x,y))break;
  f.x=x;f.y=y;f.room=L.game.CUR.fl.room[y*L.W+x];
 }
}
function cast(id,f){
 if(!activeGame() || !design[id] || schools.indexOf(id)<0 || !learned(id))return false;
 var g=hero(),s=state(),u=gear(id),d=design[id];
 if(s.cool[id]>0){L.say(label("wait",s.cool[id]));return false;}
 if(g.en<energy(id))return fail("noEnergy");
 var eligible=id==="guard"?[]:targets(id);
 if(id!=="guard"&&eligible.indexOf(f)<0)return fail("stale");
 var strength=7+Math.round(g.L*.6)+u.rank*5+has(id,"boost")*6;
 g.en-=energy(id);s.cool[id]=Math.max(2,7-u.rank-(s.tuned?1:0));
 if(id!=="guard")s.relay=0;
 sfx(id);
 if(id==="guard"){
  var value=strength+(u.path==="shell"?14:0);
  g.st.shield=Math.max(g.st.shield||0,value);
  g.st.shieldT=Math.max(g.st.shieldT||0,6+u.rank+3*has(id,"lens")+(u.path==="sustain"?8:0));
 }else{
  var dt=id==="kinetic"?"kinetic":id==="pulse"?"emp":"sonic";
  L.combat.unhide();
  L.combat.damageFoe(f,strength+(u.path==="heavy"?10:0),dt,{quiet:true,stunMech:id==="pulse"?(u.path==="lock"?5:2):0});
  if(!f.dead && id==="kinetic")push(f,u.path==="knock"?2:1);
  if(!f.dead && !f.boss && id==="mind")f.slowT=Math.max(f.slowT||0,u.path==="lull"?10:5);
  if(u.path==="chain" || u.path==="chorus"){
   var second=eligible.filter(function(other){return other!==f && !other.dead && dist(f,other)<=3 && line(f,other);})[0];
   if(second){
    L.combat.damageFoe(second,Math.max(1,Math.round(strength*.55)),dt,{quiet:true});
    if(u.path==="chorus" && !second.boss && !second.dead)second.slowT=Math.max(second.slowT||0,3);
   }
  }
 }
 L.say(tr(id)+". "+(id==="guard"?label("guardValue",g.st.shield):tr("hit")),{interrupt:false});
 L.ui.closeAll();L.combat.spendTurns(1);save();return true;
}
function atBench(){return activeGame() && L.workshop.nearBench();}
function enough(recipe){return Object.keys(recipe).every(function(k){return (hero().inv[k]||0)>=recipe[k];});}
function pay(recipe){Object.keys(recipe).forEach(function(k){hero().inv[k]-=recipe[k];});}
function price(recipe){return Object.keys(recipe).map(function(k){return tr(k==="lens"?"lensPart":k)+" × "+recipe[k];}).join(", ");}
function tierLevel(id,next){return design[id].level+[0,0,12,30][next];}
function build(id){
 if(!atBench())return fail("noBench");
 var u=gear(id),next=u.rank+1;
 if(next>3)return false;
 if(schools.indexOf(id)>=0&&!learned(id))return fail("unlearned");
 if(id==="drone"&&!L.drone.has())return fail("noChassis");
 var level=tierLevel(id,next);
 if(Math.max(hero().L,state().depth)<level){L.say(label("level",level));return false;}
 var recipe=tiers[next-1];
 if(!enough(recipe))return fail("low");
 pay(recipe);u.rank=next;
 if(next===1 && (id==="drone" || id==="turret"))u.path=design[id].paths[0];
 sfx("build");L.say(label("rank",next));save();return true;
}
function choose(id,value){
 if(!atBench())return fail("noBench");
 var u=gear(id);
 if(u.rank<2 || design[id].paths.indexOf(value)<0 || u.path===value)return false;
 var recipe={chip:1};if(!enough(recipe))return fail("low");
 pay(recipe);u.path=value;sfx("fit");L.say(tr(value));save();return true;
}
function toggle(id,m){
 if(!atBench())return fail("noBench");
 var u=gear(id),at=u.mods.indexOf(m);
 if(!u.rank || modules.indexOf(m)<0)return false;
 if(at>=0)u.mods.splice(at,1);
 else{
  if(u.mods.length>=(u.rank===3?2:1))return fail("full");
  if(u.owned.indexOf(m)<0){
   if(!enough(fitting[m]))return fail("low");
   pay(fitting[m]);u.owned.push(m);
  }
  u.mods.push(m);
 }
 sfx("fit");L.say(tr("done"));save();return true;
}
function survey(limit){
 var g=hero(),fl=L.game.CUR.fl, queue=[{x:g.x,y:g.y,n:0,dir:""}],seen={};
 seen[g.y*L.W+g.x]=1;
 for(var i=0;i<queue.length;i++){
  var p=queue[i];
  if(p.n && !L.chem.activeFogAt(p.x,p.y))return p;
  if(p.n>=limit)continue;
  Object.keys(dirs).forEach(function(k){
   var x=p.x+dirs[k][0],y=p.y+dirs[k][1],idx=y*L.W+x;
   if(!L.inb(x,y)||seen[idx]||fl.t[idx]===L.T.WALL||L.solidAt(fl,x,y))return;
   if(fl.t[idx]===L.T.DOOR && !L.game.doorOpen(fl.doorAt[idx]))return;
   seen[idx]=1;queue.push({x:x,y:y,n:p.n+1,dir:p.dir||k});
  });
 }
 return null;
}
function droneCommand(){
 if(!activeGame()||!L.drone.active())return fail("needDrone");
 var u=gear("drone"),s=state();
 if(!u.rank)return fail("noCircuit");
 if(s.cool.drone>0){L.say(label("wait",s.cool.drone));return false;}
 var fog=L.chem.fogHere(),m=u.path;
 if(m==="medic" && (fog||!L.chem.mut()))return fail("dry");
 if(m==="relay" && s.relay>0)return fail("linked");
 if(!L.drone.spend(5-has("drone","damper"),true))return fail("noEnergy");
 var power=u.rank+has("drone","boost"),reach=2*has("drone","lens"),report;
 if(m==="medic"){L.chem.cutMut(1+power);report=label("mutation",Math.ceil(L.chem.mut()));}
 else if(m==="relay"){s.relay=1+power+reach;report=tr("link");}
 else if(!fog)report=tr("clean");
 else{var exit=survey(3+power*2+reach);report=label("air",fog)+". "+(exit?tr("endpoint")+". "+tr(exit.dir)+". "+label("steps",exit.n):tr("none"));}
 s.cool.drone=Math.max(3,9-u.rank-(m==="medic"?reach:0));sfx("drone");L.say(report);
 L.ui.closeAll();L.combat.spendTurns(1);save();return true;
}
function owned(f){return !!(f&&!f.dead&&f.type==="miniturret"&&f.ally&&f.shots>0);}
function turretStats(){
 var u=hero().fogTrace && hero().fogTrace.gear.turret;
 if(!u||!u.rank)return null;
 return {path:u.path,range:u.rank+(has("turret","lens")?2:0),power:u.rank*1.5+has("turret","boost")*4,cycle:has("turret","damper")};
}
function retire(f){
 if(!activeGame() || !owned(f) || dist(hero(),f)>1 || L.combat.foes().indexOf(f)<0)return false;
 L.combat.despawn(f);sfx("fold");L.ui.closeAll();L.say(tr("retired"));save();return true;
}
function win(title,items,opts){return L.ui.menu(title,items,opts||{});}
function back(){return {label:tr("close"),close:true,fn:function(){}};}
function item(key,fn){return {label:tr(key),fn:fn};}
function showGuide(){L.ui.note(tr("guide"),["guide1","guide2","guide3"].map(tr).join(" "));}
function archive(){
 var items=state().notes.map(function(i){return item("n"+i,function(){sfx("record");L.ui.note(tr("n"+i),tr("a"+i));});});
 win(tr("archive"),items.concat(back()));
}
function calibration(step){
 if(!atBench() || state().tuned || state().notes.indexOf(2)<0)return;
 var order=["plate","click","pause"];
 function finish(){
  if(!atBench() || state().tuned)return;
  state().tuned=true;note(3);sfx("learn");L.ui.closeAll();L.say(tr("reward"));save();
 }
 var expected=order[step],items=["pause","plate","click"].map(function(k){
  return item(k,function(){
   if(!atBench() || state().tuned)return;
   sfx(k);L.ui.closeTop(true);
   if(k!==expected){calibration(0);L.say(tr("wrong"));return;}
   if(step===2)finish();else calibration(step+1);
  });
 });
 var recipe={cap:2,wire:1};
 items.push({label:tr("bypass")+". "+price(recipe),keep:true,fn:function(){
  if(!atBench()||state().tuned)return;
  if(!enough(recipe))return fail("low");pay(recipe);finish();
 }});
 win(tr("calibrate")+" "+(step+1)+"/3",items.concat(back()));
}
function benchDevice(id){
 var u=gear(id);
 function list(){
  var items=[],next=u.rank+1;
  if(next<=3)items.push({label:tr(u.rank?"upgrade":"build")+". "+label("rank",next)+". "+label("level",tierLevel(id,next))+". "+price(tiers[next-1]),keep:true,fn:function(){build(id);}});
  if(u.rank>=2)design[id].paths.forEach(function(k){items.push({label:tr("spec")+" · "+tr(k)+(u.path===k?" · "+tr("fitted"):" · "+price({chip:1})),keep:true,fn:function(){choose(id,k);}});});
  if(u.rank)modules.forEach(function(m){items.push({label:tr("mod")+" · "+tr(m)+(has(id,m)?" · "+tr("fitted"):u.owned.indexOf(m)>=0?"":" · "+price(fitting[m])),keep:true,fn:function(){toggle(id,m);}});});
  return items.concat(back());
 }
 win(tr(id),list(),{rebuild:list,intro:label("rank",u.rank)});
}
function shop(){
 if(!atBench())return fail("noBench");
 var items=equipment.map(function(id){return item(id,function(){benchDevice(id);});});
 if(!state().tuned && state().notes.indexOf(2)>=0)items.push(item("calibrate",function(){calibration(0);}));
 win(tr("shop"),items.concat(back()));
}
function targetName(f){
 var x=f.x-hero().x,y=f.y-hero().y,parts=[tr(f.kind==="mech"?"mech":"bio")];
 if(y)parts.push(tr(y>0?"S":"N")+" "+Math.abs(y));
 if(x)parts.push(tr(x>0?"E":"W")+" "+Math.abs(x));
 return parts.join(" · ");
}
function ability(id){
 var d=design[id],items=[];
 if(learned(id)){
  if(id==="guard")items.push(item("use",function(){cast(id);}));
  else targets(id).forEach(function(f){items.push({label:tr("use")+" · "+targetName(f),fn:function(){cast(id,f);}});});
  if(!items.length)items.push({label:tr("noTarget"),info:true,fn:function(){L.say(tr("noTarget"));}});
 }
 var intro=tr(d.desc)+". "+label("level",d.level)+". "+label("trace",Math.floor(state().dose[id]||0)+"/"+d.dose)+". "+label("charge",energy(id))+". "+label("wait",state().cool[id]||0);
 win(tr(id),items.concat(back()),{intro:intro});
}
function open(){
 var items=schools.map(function(id){return item(id,function(){ability(id);});});
 if(gear("drone").rank)items.push(item("drone",droneCommand));
 items.push(item("archive",archive),item("guide",showGuide),back());
 win(tr("title"),items);
}
function turretMenu(f){
 if(!owned(f))return;
 win(tr("own"),[item("retire",function(){win(tr("confirm"),[item("yes",function(){retire(f);}),back()]);}),back()],{intro:label("shots",f.shots)});
}
function languages(){
 var names=["Русский","English","Українська","简体中文"],codes=["ru","en","uk","zh"];
 win(tr("language"),names.map(function(n,i){return {label:n,fn:function(){
  L.Speech.hush();L.settings.language=codes[i];L.saveSettings();
  document.documentElement.lang=["ru-RU","en-GB","uk-UA","zh-CN"][i];
  L.ui.closeTop(true);L.ui.settings();
 }};}),{focus:Math.max(0,codes.indexOf(L.settings.language))});
}
L.fogTrace={tr:tr,tick:tick,owned:owned,turretStats:turretStats,turretMenu:turretMenu,open:open,shop:shop,guide:showGuide,languages:languages,
 droneCommand:droneCommand,cast:cast,targets:targets,build:build,choose:choose,toggle:toggle,sfx:sfx,retire:retire};
})(window.LAB);
