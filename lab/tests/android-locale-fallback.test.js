"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"..");
function rig(platform,hasRussian=true){
  const calls=[], scripts=[], events={}, captions=[];
  const live={textContent:""};
  let view, next=0, now=0, loads=0;
  const timers=new Map();
  const timeout=(f,ms=0)=>{timers.set(++next,{f,at:now+ms});return next;};
  const document={documentElement:{},getElementById:id=>id==="liveRegion"?live:null,
    createElement:()=>({}),head:{appendChild(el){loads++;scripts.push(el);}}};
  const key={ru:"ru-RU",en:"en-GB",uk:"uk-UA",zh:"zh-CN"};
  const lab={desktop:platform==="desktop",TITLE:"Подземная лаборатория",K:(a,b)=>platform==="desktop"?b:a};
  const win={LAB:lab,addEventListener:(name,cb)=>{events[name]=cb;}};
  if(platform!=="web")win.LabTTS={speak(...args){calls.push(args);},speakLocale(...args){calls.push(args);},stop(){},
    status:()=>platform==="android"&&hasRussian?"init":"ready",getVoices:()=>"[]",hasRussian:()=>hasRussian,setVoice(){}};
  if(platform==="web"){
    const voices=Object.values(key).map(lang=>({lang,name:lang}));
    win.speechSynthesis={getVoices:()=>voices,speak(utt){calls.push([utt.text,utt.lang,utt.voice.lang]);utt.onstart();},cancel(){}};
  }
  const Utterance=function(text){this.text=text;};
  win.SpeechSynthesisUtterance=Utterance;
  const ctx=vm.createContext({window:win,document,navigator:{userAgent:"Test"},setTimeout:timeout,clearTimeout:id=>timers.delete(id),
    requestAnimationFrame:f=>f(),Date:{now:()=>now},SpeechSynthesisUtterance:Utterance,console});
  for(const file of ["engine.js","locales.js"])vm.runInContext(fs.readFileSync(path.join(root,"js",file),"utf8"),ctx);
  lab.AE.setDuck=()=>{};
  lab.showCaption=t=>captions.push(t);
  lab.ui={setScreen(){},menu(title,items,opts){view=items;lab.say(title+" "+opts.intro);}};
  lab.Speech.init();
  const tick=ms=>{
    const until=now+ms;
    for(;;){const row=Array.from(timers).sort((a,b)=>a[1].at-b[1].at)[0];if(!row||row[1].at>until)break;
      now=row[1].at;timers.delete(row[0]);row[1].f();}
    now=until;
  };
  return {lab,win,calls,scripts,tick,captions,live,get view(){return view;},get loads(){return loads;}};
}
for(const platform of ["android","desktop","web"]){
  const r=rig(platform),{lab,win,calls,scripts,tick}=r;
  lab.i18n.picker(true);
  assert.match(calls.join(" "),/^$/);
  assert.equal(scripts.length,1);
  scripts[0].onerror();
  tick(30);
  function spoken(str,lang){
    const row=calls.at(-1);
    assert.match(row[0],str);
    if(platform==="android")assert.equal(row[4],lang);
    if(platform==="desktop")assert.equal(row.length,4,"old Windows bridge still gets four arguments");
    if(platform==="web")assert.deepEqual(row.slice(1),[lang,lang]);
    if(platform!=="web"){const id=row[3];win.LabTTSDone(id);win.LabTTSDone(id);}
    else lab.Speech._done();
  }
  spoken(/Which language would you like to play in/,"en-GB");
  for(const [index,label,lang] of [[0,/Русский/,"ru-RU"],[1,/English/,"en-GB"],[2,/Українська/,"uk-UA"],[3,/简体中文/,"zh-CN"]]){
    lab.say(r.view[index].label);
    tick(30);spoken(label,lang);
  }
  lab.settings.language="uk";
  lab.say("Тут є літера «ё» і дві крапки.",{speechLocale:"uk"});
  tick(30);spoken(/«ё».*дві крапки/,"uk-UA");
  lab.settings.language="ru";
  lab.say("Проверка русского голоса.",{speechLocale:"ru"});
  tick(30);spoken(/русского голоса/,"ru-RU");
  assert.equal(r.loads,1);
}
{
  const {lab,win,calls,captions,live,scripts}=rig("android");
  lab.say("English clue.",{speechLocale:"en"});
  scripts[0].onerror();
  const id=calls.at(-1)[3];
  const count=captions.length;
  win.LabTTSLocaleMissing("stale");
  assert.equal(captions.length,count);
  win.LabTTSLocaleMissing(id);
  assert.match(captions.at(-1),/voice for this line is unavailable.*English clue/);
  assert.equal(live.textContent,captions.at(-1));
  win.LabTTSDone(id);
  assert.ok(!lab.Speech.cur);
  assert.ok(!lab.Speech.bridgeBad);
}
{
  const {lab,calls,scripts}=rig("android",false);
  lab.i18n.picker(true);
  assert.equal(lab.Speech.backend,"espeak");
  scripts[0].onerror();
  assert.equal(calls.at(-1)[4],"en-GB","no Russian voice is needed to play the English picker");
  assert.equal(lab.Speech.backend,"android");
  const zh="“"+"请".repeat(198)+"说。”";
  const chunks=lab.Speech._chunk(zh,"zh");
  assert.equal(chunks.join(""),zh);
  assert.ok(chunks.every(chunk=>chunk.includes("请") || chunk.includes("说")));
}
console.log("OK forced eSpeak load failure: fresh picker locale, real labels, Ukrainian metadata, missing voice captions and legacy Desktop/Web controls");
