/* Fourth Horn dispatch network: chapters live in the save, not in the generated
   floor layout. Existing saves do not have to regenerate explored floors. */
(function(L){
"use strict";
var rows={
 title:["Четвёртый гудок"],
 radio:["Перекличка ночной смены: открыть канал"],
 intro:["На старой частоте отвечают шесть постов. Записи можно переслушать и прочитать. Эхо не считает переданный по радио голос достоверной подсказкой: проверяйте его по уликам."],
 open:["Открыть связь"],
 unavailable:["Доступ с уровня {n}."],
 previous:["Сначала завершите предыдущий пост."],
 finished:["Завершено"],
 step:["Эпизод {n}"],
 back:["Назад"],
 closeNote:["Закрыть запись"],
 recovered:["Код, полученный в этой версии языка"],
 read:["Прочитать запись"],
 clue:["Перечитать улики"],
 sound:["Послушать звук без речи"],
 soundOff:["Звук недоступен. Текст улики остаётся в записи."],
 tryPuzzle:["Решить задачу"],
 retry:["Не сошлось. Улики можно сверить заново. Штрафа нет."],
 puzzleOk:["Сверка прошла."],
 select:["Принять решение"],
 confirm:["Подтвердить выбор"],
 irreversible:["Это решение останется в истории этой смены. Передумать можно до подтверждения."],
 proceed:["Продолжить"],
 documents:["Архив документов ночной смены"],
 docIntro:["Здесь собраны рабочие бумаги, личные записи и книги постов. Читайте по порядку: поздняя запись иногда меняет смысл ранней."],
 seen:["Прочитано"],
 note:["Записка"],book:["Книга"],log:["Журнал"],
 folder:["Папка"],report:["Отчёт"],brief:["Доклад"],
 routes:["Проверить обстановку: выбрать путь"],
 routeIntro:["Каждый путь даёт свою улику. После первой подтверждённой находки выбранный путь остаётся в журнале."],
 routeStep:["Проверка {n}"],
 nextRoute:["Перейти к следующей проверке"],
 routeDone:["Улика выбранного пути"],
 archive:["Журнал смены"],
 noRecords:["Записей пока нет."],
 resume:["Вернуться к текущей записи"],
 close:["Закрыть дело и получить награду"],
 bonus:["Пост принят. Кредиты: {n}."],
 followMercy:["По вашей старой отметке дежурные прежде всего искали живых. Когда линия шумит, звучит человеческое дыхание, а не контрольный тон."],
 followTruth:["Катушку сохранили без склеек. Теперь чужой голос можно поймать на том же обрывке, на котором его слышали впервые."],
 followDuty:["Ответвление осталось изолировано. Приборы работают по очереди, и сладкий голос за стеной больше не может перекричать сигналы."],
 endMercy:["Финал: живая перекличка. Имена читают только после ответа. В конце оставляют пустую строку; если кто-нибудь выйдет из темноты, его будет куда вписать."],
 endTruth:["Финал: свидетельская катушка. В архив уйдут и шум, и доказательства. Никто больше не сможет вырезать ту минуту и сказать, что в ней ничего не было."],
 endDuty:["Финал: отрезанная линия. Шина обрывается до последнего слога. Первый раз за много смен на посту слышны только свои шаги."],
 rhythmTouch:["Слушайте короткие низкие удары и касайтесь экрана в такт. Нужно три удачных касания подряд. После трёх промахов можно попробовать снова."],
 rhythmKeys:["Слушайте короткие низкие удары и нажимайте пробел в такт. Нужно три удачных нажатия подряд. После трёх промахов можно попробовать снова."],
 rhythmAlt:["Сверить ритм по тексту"],
 rhythmText:["На ленте четыре метки: длинная, короткая, короткая, длинная. Контакт срабатывает на первой и последней метках. Какие позиции замкнуть?"],
 firstLast:["Первую и четвёртую"],
 middle:["Вторую и третью"],
 odd:["Первую и третью"]
};
var semantic={radio:"radio",kitchen:"kettle_stir",station:"elev_ding",water:"aqua_tap",machine:"mag_hum_short",knock:"door_knock",paper:"paper",rail:"bump_rail",bell:"term_beep",breath:"heartbeat"};
var tags=["mercy","truth","duty"], channel=null, audioSeq=0;
function local(row){return row && row[0]||"";}
function t(key,n){return local(rows[key]).replace("{n}",String(n==null?"":n));}
function game(){return L.game;}
function content(){return L.fourthHornContent||[];}
function state(){
 var g=game().G;
 if(!g.fourthHorn || g.fourthHorn.v!==1)g.fourthHorn={v:1,posts:{}};
 return g.fourthHorn;
}
function post(ep){
 var st=state();
 return st.posts[ep.id]||(st.posts[ep.id]={step:0,solved:{},choices:{},done:false});
}
function currentStep(ep,p){return ep.scenes[Math.min(p.step,ep.scenes.length-1)];}
function known(ep){
 if(game().G.L < ep.minDepth)return t("unavailable",ep.minDepth);
 var i=content().indexOf(ep), prev=i>0 && state().posts[content()[i-1].id];
 if(i>0 && (!prev||!prev.done))return t("previous");
 return "";
}
function save(){if(game().autosaveSoon)game().autosaveSoon();}
function stop(){audioSeq++;if(channel && channel.stop)channel.stop();channel=null;}
function listen(key){
 stop();L.Speech.hush();
 var sprite=L.nightShiftSound && L.nightShiftSound[key];
 var id=sprite?sprite.id:(semantic[key]||key);
 if(!id||!L.settings.effects||!L.Sound.has(id)){L.say(t("soundOff"));return;}
 var token=audioSeq;
 var start=function(){
  if(token!==audioSeq)return;
  if(!L.Sound.ready(id)){L.say(t("soundOff"));return;}
  channel=L.Sound.play(id,{bus:"puzzle",gain:0.85,wait:0,offset:sprite?sprite.offset:0,duration:sprite?sprite.duration:0});
  if(!channel)L.say(t("soundOff"));
 };
 if(L.Sound.ready(id))start();
 else L.Sound.preload([id],start);
}
function click(label,fn){return {label:label,fn:fn};}
function win(title,items,intro){stop();L.ui.menu(title,items,{intro:intro||"",onClose:stop});}
function note(title,body,back,cue){
 stop();
 L.ui.note(title+" · "+t("read"),body,back,{closeLabel:t("closeNote"),extra:cue?[{label:t("sound"),keep:true,fn:function(){listen(cue);}}]:null,onClose:stop});
}
function reached(){
 var g=game().G, max=g.L;
 Object.keys(g.maxF||{}).forEach(function(k){if(g.maxF[k])max=Math.max(max,Number(k)||0);});
 return max;
}
function docs(back,types){
 if(!game().entered)return;
 var doc=L.nightArchiveContent||[], st=state();
 if(!st.documents)st.documents={};
 function groups(){
  var max=reached();
  var groupItems=doc.filter(function(d){
   return (!types||d.entries.some(function(x){return types.indexOf(x.type)>=0;}));
  }).map(function(d){
   var es=d.entries.filter(function(x){return !types||types.indexOf(x.type)>=0;});
   return {id:d.id,label:local(d.title),disabled:max<d.minDepth,why:t("unavailable",d.minDepth),fn:function(){list(d,es);}};
  });
  if(!groupItems.length)groupItems.push({label:t("noRecords"),keep:true,fn:function(){L.say(t("noRecords"));}});
  groupItems.push(click(t("back"),back||function(){L.ui.closeTop();}));
  win(t("documents"),groupItems,t("docIntro"));
 }
 function list(d,es){
  win(local(d.title),es.map(function(x){
   return {id:x.id,label:t(x.type)+": "+local(x.title)+(st.documents[x.id]?" — "+t("seen"):""),fn:function(){
    if(!st.documents[x.id]){st.documents[x.id]=true;save();}
    note(local(x.title),local(x.text),function(){list(d,es);},x.cue||"paper");
   }};
  }).concat([click(t("back"),groups)]),local(d.intro));
 }
 groups();
}
function routes(ep){return L.nightRoutes && L.nightRoutes[ep.id]||[];}
function chosenRoute(ep,p){return p.route&&routes(ep).find(function(x){return x.id===p.route.id;});}
function routeComplete(ep,p){var route=chosenRoute(ep,p);return !!(route&&p.route.check>=route.steps.length);}
function routeMenu(ep,p){
 if(!checkHistory(ep,p,ep.scenes[0]))return;
 var xs=routes(ep), old=chosenRoute(ep,p);
 if(routeComplete(ep,p)){note(t("routeDone"),local(old.result),function(){scene(ep);});return;}
 if(old&&p.route.check>0){routeCheck(ep,p,old);return;}
 win(t("routes"),xs.map(function(v){
  return {id:v.id,label:local(v.label),fn:function(){
   p.route={id:v.id,check:0};save();routeCheck(ep,p,v);
  }};
 }).concat([click(t("back"),function(){scene(ep);})]),t("routeIntro"));
}
function routeCheck(ep,p,route){
 var i=p.route.check, step=route.steps[i], to=function(){routeCheck(ep,p,route);};
 if(!checkHistory(ep,p,ep.scenes[0])||p.route.id!==route.id)return;
 if(!step){note(t("routeDone"),local(route.result),function(){scene(ep);});return;}
 var items=[click(t("clue"),function(){note(t("routeStep",i+1),step.clues.map(local).join("\n\n"),to,step.cue);}),
   {label:t("sound"),keep:true,fn:function(){listen(step.cue);}}];
 step.choices.forEach(function(ch,k){
  items.push(click(local(ch),function(){
   if(!checkHistory(ep,p,ep.scenes[0])||p.route.id!==route.id||p.route.check!==i)return;
   if(k!==step.answer){L.UI.error();note(t("routeStep",i+1),t("retry"),to);return;}
   p.route.check++;save();
   note(t("routeStep",i+1),local(step.outcome),to);
  }));
 });
 items.push(click(t("back"),function(){if(p.route.check===0)routeMenu(ep,p);else scene(ep);}));
 win(t("routeStep",i+1),items,local(step.prompt));
}
function recap(ep,p){
 var lines=[local(ep.intro)];
 ep.scenes.slice(0,p.done?ep.scenes.length:Math.min(p.step+1,ep.scenes.length)).forEach(function(s){
  if(!p.solved[s.id]&&!p.choices[s.id])return;
  lines.push(local(s.title)+". "+(p.solved[s.id]&&s.puzzle?local(s.puzzle.explanation):""));
  if(p.codes&&p.codes[s.id])lines.push(t("recovered")+": "+p.codes[s.id].split("").join(" ") + ".");
  var d=decisionAt(s,p.choices[s.id]);
  if(d)lines.push(local(d.result));
 });
 var route=chosenRoute(ep,p);
 if(route&&p.route.check>0){
  lines.push(local(route.label));
  route.steps.slice(0,p.route.check).forEach(function(k){lines.push(local(k.outcome));});
  if(routeComplete(ep,p))lines.push(local(route.result));
 }
 if(p.done)lines.push(local(ep.close));
 if(p.done && content()[content().length-1]===ep)lines.push(ending());
 return lines.join("\n\n");
}
function decisionAt(s,id){
 return s.decision && s.decision.choices.find(function(v){return v.id===id;});
}
function previousTag(ep){
 var i=content().indexOf(ep);
 for(var j=i-1;j>=0;j--){
  var prev=content()[j],p=state().posts[prev.id];
  if(!p||!p.done)continue;
  for(var k=prev.scenes.length-1;k>=0;k--){
   var s=prev.scenes[k],d=decisionAt(s,p.choices[s.id]);
   if(d && tags.indexOf(d.tag)>=0)return d.tag;
  }
 }
 return "";
}
function follow(ep){
 var tag=previousTag(ep);
 return tag?t("follow"+tag.charAt(0).toUpperCase()+tag.slice(1)):"";
}
function ending(){
 var count={mercy:0,truth:0,duty:0}, last="duty";
 content().forEach(function(ep){
  var p=state().posts[ep.id];if(!p||!p.done)return;
  ep.scenes.forEach(function(s){
   var d=decisionAt(s,p.choices[s.id]);
   if(d&&tags.indexOf(d.tag)>=0){count[d.tag]++;last=d.tag;}
  });
 });
 var best=tags.reduce(function(a,b){return count[b]>count[a]?b:a;},last);
 return t("end"+best.charAt(0).toUpperCase()+best.slice(1));
}
function archive(back){
 var xs=content().filter(function(ep){return !!state().posts[ep.id];});
 if(!xs.length){note(t("archive"),t("noRecords"),back||open);return;}
 win(t("archive"),xs.map(function(ep){
  var p=state().posts[ep.id];
  return click(local(ep.title),function(){note(local(ep.title),recap(ep,p),function(){archive(back);});});
 }).concat([click(t("back"),back||open)]));
}
function complete(ep,p){
 if(p.done || p.step!==ep.scenes.length-1 || state().posts[ep.id]!==p)return;
 var s=currentStep(ep,p);
 if(!ready(s,p))return;
 p.done=true;
 var cr=12+ep.minDepth*2;
 game().G.credits+=cr;
 game().gainXP(20+ep.minDepth);
 save();
 note(local(ep.title),local(ep.close)+" "+t("bonus",cr)+(content()[content().length-1]===ep?" "+ending():""),open);
}
function ready(s,p){return (!s.puzzle||!!p.solved[s.id])&&(!s.decision||!!p.choices[s.id]);}
function pass(ep,p,s,result){
 if(p.done||currentStep(ep,p)!==s)return;
 p.solved[s.id]=true;
 if(result&&result.word){if(!p.codes)p.codes={};p.codes[s.id]=result.word;}
 save();
 note(local(s.title),local(s.puzzle.explanation)||t("puzzleOk"),function(){scene(ep);});
}
function checkHistory(ep,p,s){
 return game().entered&&!game().G.dead&&state().posts[ep.id]===p&&currentStep(ep,p)===s&&!p.done;
}
function runMini(ep,p,s,k){
 stop();L.ui.closeAll();
 var sess=game().session, ident=ep.id+"/"+s.id;
 var done=function(ok,away,result){
  if(game().session!==sess||!checkHistory(ep,p,s))return;
  if(ok)pass(ep,p,s,result);else scene(ep);
 };
 if(k==="rhythm")L.mini.rhythm(3,done,{title:local(s.title),intro:local(s.title)+". "+L.K(t("rhythmTouch"),t("rhythmKeys"))});
 else L.mini.sortTones(5,done,{orderMode:k,boardId:ident,word:s.puzzle.word||undefined});
}
function evidence(ep,p,s){
 var q=s.puzzle, items=[], review=function(){evidence(ep,p,s);};
 if(!checkHistory(ep,p,s))return;
 if(q.clues&&q.clues.length)items.push(click(t("clue"),function(){note(local(s.title),q.clues.map(local).join("\n\n"),review);}));
 if(q.kind==="hybrid"||q.kind==="cipher"||q.kind==="rhythm")items.push(click(t("tryPuzzle"),function(){runMini(ep,p,s,q.kind);}));
 if(q.kind==="rhythm")items.push(click(t("rhythmAlt"),function(){
  win(t("rhythmAlt"),[click(t("firstLast"),function(){pass(ep,p,s);}),click(t("middle"),wrong),click(t("odd"),wrong),click(t("back"),review)],t("rhythmText"));
 }));
 function wrong(){L.UI.error();note(local(s.title),t("retry"),review);}
 (q.choices||[]).forEach(function(choice,i){items.push(click(local(choice),function(){if(i===q.answer)pass(ep,p,s);else wrong();}));});
 items.push(click(t("back"),function(){scene(ep);}));
 win(local(s.title)+" · "+t("tryPuzzle"),items,local(q.prompt));
}
function decision(ep,p,s){
 function back(){scene(ep);}
 win(t("select"),s.decision.choices.map(function(d){
  return click(local(d.label),function(){
   win(t("confirm"),[click(t("confirm"),function(){
    if(!checkHistory(ep,p,s)||p.choices[s.id])return;
    p.choices[s.id]=d.id;save();note(local(s.title),local(d.result),back);
   }),click(t("back"),function(){decision(ep,p,s);})],local(d.label)+". "+t("irreversible"));
  });
 }).concat([click(t("back"),back)]),local(s.decision.prompt));
}
function scene(ep){
 if(!game().entered||game().G.dead||known(ep))return;
 var p=post(ep);
 if(p.done){note(local(ep.title),recap(ep,p),open);return;}
 var s=currentStep(ep,p), ret=function(){scene(ep);};
 var route=chosenRoute(ep,p);
 var hasBranches=p.step===0 && routes(ep).length>0, routeDone=routeComplete(ep,p);
 var copy=(p.step===0?local(ep.intro)+" "+follow(ep)+" ":routeDone?local(route.result)+" ":"")+local(s.text);
 var menu=[click(t("read"),function(){note(local(s.title),copy,ret);})];
 menu.push({label:t("sound"),keep:true,fn:function(){listen((L.nightShiftSound&&L.nightShiftSound[s.id])?s.id:(s.cue||ep.motif));}});
 if(hasBranches)menu.push(click(routeDone?t("routeDone"):t("routes"),function(){routeMenu(ep,p);}));
 if(s.puzzle&&!p.solved[s.id])menu.push(click(t("tryPuzzle"),function(){evidence(ep,p,s);}));
 if(s.puzzle&&p.solved[s.id])menu.push(click(t("clue"),function(){note(local(s.title),local(s.puzzle.explanation)||t("puzzleOk"),ret);}));
 if(s.decision&&(!s.puzzle||p.solved[s.id])&&!p.choices[s.id])menu.push(click(t("select"),function(){decision(ep,p,s);}));
 if(s.decision&&p.choices[s.id])menu.push(click(t("archive"),function(){note(local(s.title),local(decisionAt(s,p.choices[s.id]).result),ret);}));
 if(ready(s,p)&&(!hasBranches||routeDone))menu.push(click(p.step+1===ep.scenes.length?t("close"):t("proceed"),function(){
  if(!checkHistory(ep,p,s)||(p.step===0&&routes(ep).length&&!routeComplete(ep,p)))return;
  if(p.step+1===ep.scenes.length)complete(ep,p);
  else {p.step++;save();scene(ep);}
 }));
 menu.push(click(t("back"),open));
 win(local(s.title),menu,t("step",p.step+1)+". "+copy);
}
function open(back){
 if(!game().entered||game().G.dead)return;
 var st=state(), items=content().map(function(ep){
  var p=st.posts[ep.id], blocked=p&&p.done?"":known(ep);
  return {id:ep.id,label:local(ep.title)+(p&&p.done?" — "+t("finished"):""),
    disabled:!!blocked,why:blocked,fn:function(){if(p&&p.done)note(local(ep.title),recap(ep,p),open);else scene(ep);}};
 });
 items.push(click(t("archive"),function(){archive(open);}));
 if(L.nightArchiveContent)items.push(click(t("documents"),function(){docs(open);}));
 items.push(click(t("back"),typeof back==="function"?back:function(){L.ui.closeTop();}));
 win(t("title"),items,t("intro"));
}
L.fourthHorn={open:open,docs:docs,docsLabel:function(){return t("documents");},label:function(){return t("title");},radio:function(){return t("radio");}};
})(window.LAB);
