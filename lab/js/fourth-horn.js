/* Fourth Horn dispatch network: chapters live in the save, not in the generated
   floor layout. Existing saves do not have to regenerate explored floors. */
(function(L){
"use strict";
var rows={
 title:["Четвёртый гудок","The Fourth Horn","Четвертий гудок","第四声汽笛"],
 radio:["Перекличка ночной смены: открыть канал","Night shift roll call: open channel","Перекличка нічної зміни: відкрити канал","夜班点名：打开频道"],
 intro:["На старой частоте отвечают шесть постов. Записи можно переслушать и прочитать. Эхо не считает переданный по радио голос достоверной подсказкой: проверяйте его по уликам.","Six stations answer on the old frequency. Recordings can be replayed or read. Echo does not treat a voice on the radio as a verified clue: check it against the evidence.","На старій частоті відповідають шість постів. Записи можна переслухати й прочитати. «Відлуння» не вважає голос по радіо достовірною підказкою: звіряйте його з доказами.","旧频率上有六个岗位应答。录音可以重听，也可以阅读文字。回声不会把对讲机里的声音当成可靠线索：请与证据核对。"],
 open:["Открыть связь","Open the link","Відкрити зв’язок","接通联络"],
 unavailable:["Доступ с уровня {n}.","Available from level {n}.","Доступ із рівня {n}.","到达第 {n} 级后开放。"],
 previous:["Сначала завершите предыдущий пост.","Finish the previous station first.","Спершу завершіть справу на попередньому посту.","请先完成前一个岗位的调查。"],
 finished:["Завершено","Completed","Завершено","已完成"],
 step:["Эпизод {n}","Scene {n}","Епізод {n}","场景 {n}"],
 back:["Назад","Back","Назад","返回"],
 closeNote:["Закрыть запись","Close the record","Закрити запис","关闭记录"],
 recovered:["Код, полученный в этой версии языка","Code recovered in this language","Код, отриманий цією мовою","此语言版本中取得的代码"],
 read:["Прочитать запись","Read the record","Прочитати запис","阅读记录"],
 clue:["Перечитать улики","Review the evidence","Перечитати докази","重读线索"],
 sound:["Послушать звук без речи","Play the sound without speech","Послухати звук без мовлення","播放纯音效"],
 soundOff:["Звук недоступен. Текст улики остаётся в записи.","Sound unavailable. The written clue is still in the record.","Звук недоступний. Текст доказу залишається в записі.","音效无法播放。文字线索仍保存在记录中。"],
 tryPuzzle:["Решить задачу","Try the puzzle","Розв’язати завдання","解谜"],
 retry:["Не сошлось. Улики можно сверить заново. Штрафа нет.","That doesn't fit. Check the evidence again. There is no penalty.","Не збігається. Звірте докази ще раз. Штрафу немає.","答案不符。可以再次核对线索，不扣除奖励。"],
 puzzleOk:["Сверка прошла.","That checks out.","Докази збігаються.","核对通过。"],
 select:["Принять решение","Make a decision","Ухвалити рішення","作出决定"],
 confirm:["Подтвердить выбор","Confirm decision","Підтвердити вибір","确认决定"],
 irreversible:["Это решение останется в истории этой смены. Передумать можно до подтверждения.","This decision stays in this shift's history. You can change your mind before confirming.","Це рішення залишиться в історії зміни. Передумати можна до підтвердження.","决定会写入本次夜班的记录。确认前仍可更改。"],
 proceed:["Продолжить","Continue","Продовжити","继续"],
 documents:["Архив документов ночной смены","Night shift document archive","Архів документів нічної зміни","夜班文件档案"],
 docIntro:["Здесь собраны рабочие бумаги, личные записи и книги постов. Читайте по порядку: поздняя запись иногда меняет смысл ранней.","Staff paperwork, personal records and books from the stations. Read in order: a later record can change what an earlier one means.","Тут зібрано робочі папери, особисті записи та книги постів. Читайте по черзі: пізніший запис може змінити зміст попереднього.","这里收有岗位的工作文件、私人记录和书籍。按顺序阅读：后面的记录有时会改变前一份的含义。"],
 seen:["Прочитано","Read","Прочитано","已读"],
 note:["Записка","Note","Записка","便条"],book:["Книга","Book","Книга","书籍"],log:["Журнал","Logbook","Журнал","日志"],
 folder:["Папка","Folder","Тека","卷宗"],report:["Отчёт","Report","Звіт","报告"],brief:["Доклад","Briefing","Доповідь","简报"],
 routes:["Проверить обстановку: выбрать путь","Investigate: choose an approach","Перевірити обстановку: обрати шлях","调查情况：选择做法"],
 routeIntro:["Каждый путь даёт свою улику. После первой подтверждённой находки выбранный путь остаётся в журнале.","Each approach yields different evidence. Once you confirm your first finding, the chosen approach is recorded.","Кожен шлях дає свій доказ. Після першої підтвердженої знахідки обраний шлях лишається в журналі.","不同做法会得到不同线索。确认第一条发现后，所选做法即写入日志。"],
 routeStep:["Проверка {n}","Check {n}","Перевірка {n}","核查 {n}"],
 nextRoute:["Перейти к следующей проверке","Go to the next check","Перейти до наступної перевірки","进行下一项核查"],
 routeDone:["Улика выбранного пути","Evidence from your approach","Доказ з обраного шляху","所选做法获得的线索"],
 archive:["Журнал смены","Shift log","Журнал зміни","夜班日志"],
 noRecords:["Записей пока нет.","No entries yet.","Записів поки немає.","暂无记录。"],
 resume:["Вернуться к текущей записи","Return to the current record","Повернутися до поточного запису","返回当前记录"],
 close:["Закрыть дело и получить награду","Close the case and claim the reward","Закрити справу й отримати винагороду","结案并领取奖励"],
 bonus:["Пост принят. Кредиты: {n}.","Station cleared. Credits: {n}.","Справу на посту завершено. Кредити: {n}.","岗位调查完成。获得 {n} 信用点。"],
 followMercy:["По вашей старой отметке дежурные прежде всего искали живых. Когда линия шумит, звучит человеческое дыхание, а не контрольный тон.","Your earlier note told the crew to look for survivors first. When the line crackles, you hear a human breath instead of the test tone.","За вашою попередньою позначкою чергові насамперед шукали живих. Коли лінія тріщить, чути людський подих замість контрольного тону.","根据你先前的备注，值守人员优先寻找活人。线路响起噪声时，传来的是人的呼吸，而不是测试音。"],
 followTruth:["Катушку сохранили без склеек. Теперь чужой голос можно поймать на том же обрывке, на котором его слышали впервые.","The reel was kept unspliced. The borrowed voice can now be found in the same fragment where it was first heard.","Котушку зберегли без склеювань. Тепер чужий голос можна впіймати на тому самому уривку, де його вперше почули.","录音带原样保留，没有剪接。现在可以在当初听见借来声音的那一小段里再次找出它。"],
 followDuty:["Ответвление осталось изолировано. Приборы работают по очереди, и сладкий голос за стеной больше не может перекричать сигналы.","The branch remains isolated. The instruments take turns and the sweet voice behind the wall can no longer drown out their signals.","Відгалуження лишилося ізольованим. Прилади працюють по черзі, і солодкий голос за стіною вже не може заглушити сигнали.","支线仍处于隔离状态。设备轮流工作，墙后甜腻的声音再也盖不住信号。"],
 endMercy:["Финал: живая перекличка. Имена читают только после ответа. В конце оставляют пустую строку; если кто-нибудь выйдет из темноты, его будет куда вписать.","Ending: the living roll call. Each name is entered only after an answer. There is a blank line at the bottom, in case someone still comes out of the dark.","Фінал: жива перекличка. Імена записують лише після відповіді. Унизу лишають порожній рядок: якщо хтось іще вийде з темряви, буде куди його вписати.","结局：活人的点名。只有听到应答，才会记下名字。表格末尾留了一行空白，等着仍可能从黑暗里走出来的人。"],
 endTruth:["Финал: свидетельская катушка. В архив уйдут и шум, и доказательства. Никто больше не сможет вырезать ту минуту и сказать, что в ней ничего не было.","Ending: the witness reel. Both the noise and the evidence go into the archive. No one can cut out that minute again and claim it never happened.","Фінал: котушка свідчень. До архіву підуть і шум, і докази. Вирізати ту хвилину й сказати, що нічого не сталося, більше не вийде.","结局：证词录音带。噪声与证据一起收入档案。再也没人能剪掉那一分钟，然后声称什么也没发生。"],
 endDuty:["Финал: отрезанная линия. Шина обрывается до последнего слога. Первый раз за много смен на посту слышны только свои шаги.","Ending: the severed line. The circuit cuts out before the last syllable. For the first time in many shifts, the station holds only the sound of your own steps.","Фінал: відсічена лінія. Шина обривається до останнього складу. Уперше за багато змін на посту чути лише власні кроки.","结局：切断的线路。总线在最后一个音节响起前断开。许多个班次以来，岗位第一次只剩下你自己的脚步声。"],
 rhythmTouch:["Слушайте короткие низкие удары и касайтесь экрана в такт. Нужно три удачных касания подряд. После трёх промахов можно попробовать снова.","Listen for the short, low beats and tap in time. Match three beats in a row. You can try again after three misses.","Слухайте короткі низькі удари й торкайтеся екрана в такт. Потрібно три влучні дотики поспіль. Після трьох промахів можна спробувати знову.","听短促的低音节拍，跟着节拍轻触屏幕。连续击中三次即可通过。三次失误后可以重试。"],
 rhythmKeys:["Слушайте короткие низкие удары и нажимайте пробел в такт. Нужно три удачных нажатия подряд. После трёх промахов можно попробовать снова.","Listen for the short, low beats and press Space in time. Match three beats in a row. You can try again after three misses.","Слухайте короткі низькі удари й натискайте пробіл у такт. Потрібно три влучні натискання поспіль. Після трьох промахів можна спробувати знову.","听短促的低音节拍，跟着节拍按空格。连续击中三次即可通过。三次失误后可以重试。"],
 rhythmAlt:["Сверить ритм по тексту","Check the pattern in text","Звірити ритм за текстом","用文字核对节奏"],
 rhythmText:["На ленте четыре метки: длинная, короткая, короткая, длинная. Контакт срабатывает на первой и последней метках. Какие позиции замкнуть?","The tape has four marks: long, short, short, long. The contact closes on the first and last marks. Which positions make contact?","На стрічці чотири позначки: довга, коротка, коротка, довга. Контакт спрацьовує на першій і останній. Які позиції замкнути?","带上有四个标记：长、短、短、长。触点在首尾两个标记闭合。应闭合哪两个位置？"],
 firstLast:["Первую и четвёртую","First and fourth","Першу й четверту","第一和第四"],
 middle:["Вторую и третью","Second and third","Другу й третю","第二和第三"],
 odd:["Первую и третью","First and third","Першу й третю","第一和第三"]
};
var semantic={radio:"radio",kitchen:"kettle_stir",station:"elev_ding",water:"aqua_tap",machine:"mag_hum_short",knock:"door_knock",paper:"paper",rail:"bump_rail",bell:"term_beep",breath:"heartbeat"};
var order=["ru","en","uk","zh"], tags=["mercy","truth","duty"], channel=null, audioSeq=0;
function local(row){return row && (row[order.indexOf(L.i18n.code())]||row[0])||"";}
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
