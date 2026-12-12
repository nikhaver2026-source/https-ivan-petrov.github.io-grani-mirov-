/* Five-slot workshop boards. Uses the game’s existing puzzle audio and speech. */
(function (L) {
"use strict";
var data={
 ru:{abc:"АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ",names:"а бэ вэ гэ дэ е ё жэ зэ и и-краткое ка эль эм эн о пэ эр эс тэ у эф ха цэ че ша ща твёрдый-знак ы мягкий-знак э ю я",words:["РАДИО","ВАГОН","ШКАЛА","ЛАМПА","ПУЛЬТ","СМОЛА","СТЕНА","ВОЛНА","МЕТКА","ЗАМОК"]},



};
var modes=["tone","alphabet","word"], practiceModes=modes.concat(["hybrid","cipher"]), practiceNo=0;
var pitches=[220,262,311,370,440];
var msg={
 title:"Пять сигналов и букв",
 practice:"Тренировка: пять сигналов и букв",
 tone:"Пять тонов",
 pitch:"Расставьте пять тонов от низкого слева к высокому справа.",
 toneKeys:"Стрелки влево и вправо выбирают тон. Стрелка вверх меняет его с соседом справа. Пробел проигрывает ряд, Enter проверяет, Escape закрывает.",
 toneTouch:"Свайпы влево и вправо выбирают тон, вверх меняет его с соседом справа. Касание проигрывает ряд, двойное касание проверяет. Свайп двумя пальцами вниз закрывает.",
 toneEdge:"Справа нет тона. Перейдите на место левее.",
 toneWrong:"Порядок пока неверный. Послушайте ряд ещё раз.",
 toneYes:"Частоты выстроены.",
 leave:"Вы отошли от задания.",
 start:"Пройти испытание",
 inspect:"Осмотреть стенд",
 stand:"Стенд испытаний",
 solved:"Стенд погашен: испытание пройдено.",
 won:"Испытание пройдено. Лоток стенда открылся.",
 retry:"Стенд подготовил новую задачу. Можно попробовать ещё раз.",
 found:"Найдено",
 empty:"Внутри пусто.",
 prize:"Премия, кредиты",
 back:"Назад",
 help:"На пятипозиционных стендах встречаются три задания: настройка частот, алфавитный ряд с пропусками и сборка слова. В китайском режиме используются латинские буквы: для слова соберите пиньинь без знаков тона. Учебные задачи не дают наград и не меняют прохождение.",
 extended:"В тренировке есть ещё тон и буква, а также частотный шифр. Буква перемещается вместе со своим тоном.",
 hybrid:"Тоны с буквами",
 cipher:"Частотный шифр",
 pairPitch:"Расставьте пять сигналов от низкого к высокому. Буква перемещается вместе со своим тоном. В правильном порядке буквы образуют слово.",
 pairCipher:"Расставьте пять сигналов от низкого к высокому. Буква перемещается вместе со своим тоном. В правильном порядке буквы дадут шифровку.",
 pairKeys:"Стрелки влево и вправо выбирают пару. Стрелка вверх меняет её с соседней справа. Пробел повторяет ряд парами, Enter проверяет, Escape закрывает.",
 pairTouch:"Свайпы влево и вправо выбирают пару, вверх меняет её с соседней справа. Касание повторяет ряд парами, двойное касание проверяет. Два пальца вниз закрывают задание.",
 decoded:"Раскрытое слово",
 encrypted:"Ряд шифровки",
 shiftRule:"Для расшифровки сдвиньте каждую букву назад по алфавиту на указанное число мест",
 wrap:"Перед первой буквой идёт последняя.",
 cipherKeys:"Стрелки влево и вправо выбирают ответ. Пробел повторяет шифровку. Enter проверяет.",
 cipherTouch:"Свайпы влево и вправо выбирают ответ. Касание повторяет шифровку, двойное касание проверяет.",
 cipherWrong:"Этот ответ не подходит. Сверьте сдвиг и попробуйте снова.",
 choice:"Вариант",
 reviewKeys:"Пробел повторяет слово. Enter завершает испытание.",
 reviewTouch:"Касание повторяет слово. Двойное касание завершает испытание.",
 alpha:"Алфавитный замок",
 word:"Словесный замок",
 sort:"Расставьте пять букв слева направо по алфавиту. Между ними могут быть пропуски.",
 form:"Соберите слово",
 keys:"Стрелки влево и вправо — место. Стрелка вверх меняет две соседние буквы. Пробел — повтор задания и ряда. Enter — проверить. Escape — отойти.",
 touch:"Свайпы влево и вправо — место. Свайп вверх меняет с соседом справа. Касание — повтор задания и ряда. Двойное касание — проверить.",
 slot:"Место",remaining:"Осталось перестановок",
 edge:"Справа нет буквы. Перейдите на место левее.",
 wrong:"Порядок пока неверный.",
 yes:"Замок открыт.", exhausted:"Перестановки закончились."
};
function lang(){return "ru";}
function tr(key){return msg[key];}
function modeName(mode){return tr(mode==="alphabet"?"alpha":mode);}
function modeFor(id){return modes[L.Rng("ordering-stand",String(id)).int(0,modes.length-1)];}
function shuffle(list,rng){for(var i=list.length-1;i>0;i--){var j=rng.int(0,i),v=list[i];list[i]=list[j];list[j]=v;}return list;}
function create(n,opts){
 var mode=opts.orderMode;
 if(n!==5 || practiceModes.indexOf(mode)<0)return null;
 var locale=lang(),pack=data[locale], word, goal, pair=mode==="hybrid"||mode==="cipher", pairedLetters, shift, choices;
 var rng=L.Rng("ordering-row",String(opts.boardId||"practice")+"|"+locale+"|"+mode+"|"+(opts.attempt||0));
 if(pair){
   var override=opts.word && opts.word[locale], custom=typeof override==="string"?override.split("|"):null;
   var isWord=custom && custom[0].length===5 && custom[0].split("").every(function(ch){return pack.abc.indexOf(ch)>=0;});
   word=isWord?custom:pack.words[rng.int(0,pack.words.length-1)].split("|");
   goal=pitches.slice();
   shift=mode==="cipher"?rng.int(1,3):0;
   pairedLetters=word[0].split("").map(function(ch){return pack.abc[(pack.abc.indexOf(ch)+shift)%pack.abc.length];});
   if(shift){
     var decoys=pack.words.map(function(w){return w.split("|");}).filter(function(w){return w[0]!==word[0];});
     choices=shuffle([word].concat(shuffle(decoys,rng).slice(0,2)),rng);
   }
 } else if(mode==="tone")goal=pitches.slice();
 else if(mode==="alphabet"){
   goal=shuffle(pack.abc.split(""),rng).slice(0,5).sort(function(a,b){return pack.abc.indexOf(a)-pack.abc.indexOf(b);});
 } else {
   word=pack.words[rng.int(0,pack.words.length-1)].split("|");goal=word[0].split("");
 }
 var arr=shuffle(goal.slice(),rng);
 if(arr.join("")===goal.join("")){var j=arr.findIndex(function(x){return x!==arr[0];}),a=arr[0];arr[0]=arr[j];arr[j]=a;}
 var bound=0,copy=arr.slice();goal.forEach(function(v){var at=copy.indexOf(v);bound+=at;copy.splice(at,1);});
 var spoken=pack.names.split(" ");
 function letter(ch){return ch+" ("+spoken[pack.abc.indexOf(ch)].replace(/-/g," ")+")";}
 var prompt=pair?tr(shift?"pairCipher":"pairPitch"):mode==="tone"?tr("pitch"):word?tr("form")+" "+word[0]+".":tr("sort");
 return {arr:arr,goal:goal,word:word,shift:shift,choices:choices,pair:pair,pairs:pairedLetters,limit:Math.max(bound,opts.limit||15),mode:mode,name:modeName(mode),prompt:prompt,letter:mode==="tone"||pair?null:letter, pronounce:letter};
}
function position(c,i){
 var b=c.board,ch=b.pair?b.pairs[b.goal.indexOf(c.arr[i])]:c.arr[i];
 return tr("slot")+" "+(i+1)+" — "+b.pronounce(ch);
}
function spell(b,letters){return letters.map(b.pronounce).join(", ")+ ".";}
function prettyWord(word){return word[0];}
function resultText(b){return tr("decoded")+": "+prettyWord(b.word)+". "+spell(b,b.word[0].split(""));}
function result(b){return {mode:b.mode,word:b.word[0],letters:b.pairs.join(""),shift:b.shift};}
function choice(b,i){return tr("choice")+" "+(i+1)+": "+prettyWord(b.choices[i])+". "+spell(b,b.choices[i][0].split(""));}
function clue(b,i){
 return tr("encrypted")+": "+spell(b,b.pairs)+" "+tr("shiftRule")+": "+b.shift+". "+tr("wrap")+" "+choice(b,i);
}
function read(c){return c.board.prompt+" "+c.arr.map(function(v,i){return position(c,i);}).join(". ")+". "+tr("remaining")+" "+(c.limit-c.swaps)+".";}
function practice(back){
 function menu(result){
  L.ui.menu(tr("practice"),practiceModes.map(function(mode){
   return {label:modeName(mode), fn:function(){
    L.mini.sortTones(5,function(ok,away){menu(ok?(mode==="tone"?"toneYes":"yes"):away?"leave":"exhausted");},{orderMode:mode,boardId:"practice",attempt:practiceNo++,practice:true});
   }};
  }).concat([{label:tr("back"),fn:back}]),{intro:result?tr(result):tr("help")+" "+tr("extended")});
 }
 menu();
}
L.signalOrder={create:create,position:position,read:read,tr:tr,modeFor:modeFor,modeName:modeName,practice:practice,choice:choice,clue:clue,result:result,resultText:resultText};
})(window.LAB);
