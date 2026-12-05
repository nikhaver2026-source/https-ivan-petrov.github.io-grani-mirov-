/* Five-slot workshop boards. Uses the game’s existing puzzle audio and speech. */
(function (L) {
"use strict";
var data={
 ru:{abc:"АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ",names:"а бэ вэ гэ дэ е ё жэ зэ и и-краткое ка эль эм эн о пэ эр эс тэ у эф ха цэ че ша ща твёрдый-знак ы мягкий-знак э ю я",words:["РАДИО","ВАГОН","ШКАЛА","ЛАМПА","ПУЛЬТ","СМОЛА","СТЕНА","ВОЛНА","МЕТКА","ЗАМОК"]},
 en:{abc:"ABCDEFGHIJKLMNOPQRSTUVWXYZ",names:"ay bee see dee ee eff gee aitch eye jay kay ell em en oh pee cue ar ess tee you vee double-you ex why zee",words:["RADIO","VALVE","CABLE","RELAY","GAUGE","ALARM","LIGHT","STEAM","CLOCK","PANEL"]},
 uk:{abc:"АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ",names:"а бе ве ге ґе де е є же зе и і ї йот ка ел ем ен о пе ер ес те у еф ха це че ша ща м’який-знак ю я",words:["РАДІО","ВАГОН","ШКАЛА","ЛАМПА","ПУЛЬТ","ВИХІД","СТІНА","ХВИЛЯ","МІТКА","ЗАМОК"]},
 zh:{abc:"ABCDEFGHIJKLMNOPQRSTUVWXYZ",names:"诶 比 西 迪 伊 艾弗 吉 艾尺 艾 杰 开 艾勒 艾姆 恩 欧 皮 丘 阿尔 艾丝 提 优 维 达布留 艾克斯 歪 贼德",words:["SHENG|声|shēng","GUANG|光|guāng","CHENG|城|chéng","SHUAI|甩|shuǎi","QIANG|墙|qiáng","CHUAN|船|chuán","ZHUAN|砖|zhuān"]}
};
var modes=["tone","alphabet","word"], practiceNo=0;
var msg={
 title:"Пять сигналов и букв|Five tones and letters|П’ять сигналів і літер|五格音调与字母锁",
 practice:"Тренировка: пять сигналов и букв|Practice: five tones and letters|Тренування: п’ять сигналів і літер|练习：五格音调与字母锁",
 tone:"Пять тонов|Five tones|П’ять тонів|五个音调",
 pitch:"Расставьте пять тонов от низкого слева к высокому справа.|Arrange the five tones from lowest on the left to highest on the right.|Розташуйте п’ять тонів від найнижчого ліворуч до найвищого праворуч.|从左到右将五个音调由低到高排列。",
 toneKeys:"Стрелки влево и вправо выбирают тон. Стрелка вверх меняет его с соседом справа. Пробел проигрывает ряд, Enter проверяет, Escape закрывает.|Left and right select a tone. Up swaps it with the tone on its right. Space plays the row, Enter checks, Escape leaves.|Стрілки ліворуч і праворуч обирають тон. Стрілка вгору міняє його із сусіднім праворуч. Пробіл відтворює ряд, Enter перевіряє, Escape закриває.|左右方向键选择音调，上箭头与右邻交换。空格播放，回车检查，Esc 退出。",
 toneTouch:"Свайпы влево и вправо выбирают тон, вверх меняет его с соседом справа. Касание проигрывает ряд, двойное касание проверяет. Свайп двумя пальцами вниз закрывает.|Swipe left or right to select a tone, up to swap with its right neighbour. Tap to play the row, double-tap to check. Swipe down with two fingers to leave.|Гортайте ліворуч або праворуч, щоб обрати тон, угору — щоб поміняти із сусіднім праворуч. Дотик відтворює ряд, подвійний дотик перевіряє. Рух двома пальцями вниз закриває.|左右轻扫选择音调，上扫与右邻交换。轻点播放，轻点两下检查，双指下扫退出。",
 toneEdge:"Справа нет тона. Перейдите на место левее.|There is no tone to the right. Move one slot left.|Праворуч немає тону. Перейдіть на одне місце ліворуч.|右边没有音调了。请向左移一格。",
 toneWrong:"Порядок пока неверный. Послушайте ряд ещё раз.|The order is not right yet. Play the row again.|Порядок поки хибний. Прослухайте ряд ще раз.|顺序还不对，请再听一遍。",
 toneYes:"Частоты выстроены.|Tones in order.|Тони впорядковано.|音调顺序正确。",
 leave:"Вы отошли от задания.|You left the puzzle.|Ви відійшли від завдання.|你已退出谜题。",
 start:"Пройти испытание|Start the challenge|Почати випробування|开始挑战",
 inspect:"Осмотреть стенд|Inspect the board|Оглянути стенд|查看测试台",
 stand:"Стенд испытаний|Challenge station|Стенд випробувань|测试台",
 solved:"Стенд погашен: испытание пройдено.|The station is off: challenge completed.|Стенд вимкнено: випробування пройдено.|测试台已关闭：挑战已完成。",
 won:"Испытание пройдено. Лоток стенда открылся.|Challenge completed. The station tray opened.|Випробування пройдено. Лоток стенда відкрився.|挑战完成。测试台托盘已打开。",
 retry:"Стенд подготовил новую задачу. Можно попробовать ещё раз.|The station prepared a new puzzle. You can try again.|Стенд підготував нове завдання. Можна спробувати ще раз.|测试台已准备新谜题，可以再试一次。",
 found:"Найдено|Found|Знайдено|找到",
 empty:"Внутри пусто.|The tray is empty.|У лотку порожньо.|托盘是空的。",
 prize:"Премия, кредиты|Bonus credits|Премія, кредити|奖励信用点",
 back:"Назад|Back|Назад|返回",
 help:"На пятипозиционных стендах встречаются три задания: настройка частот, алфавитный ряд с пропусками и сборка слова. В китайском режиме используются латинские буквы: для слова соберите пиньинь без знаков тона. Учебные задачи не дают наград и не меняют прохождение.|Five-slot stations use three tasks: order pitches, sort non-consecutive letters, or spell a word. Chinese uses Latin letters; spell the given character in Pinyin without tone marks. Practice does not award loot or affect your run.|На стендах із п’ятьма позиціями є три завдання: впорядкувати тони, розставити літери за абеткою з пропусками або скласти слово. У китайському режимі використовуються латинські літери: складіть піньїнь без позначок тону. Тренування не дає винагород і не змінює проходження.|五格测试台有三种任务：排列音调、按字母表排序不连续的字母、拼出词语。简体中文模式使用拉丁字母，拼音不标声调。练习不会发放奖励或改变游戏进度。",
 alpha:"Алфавитный замок|Alphabet lock|Абетковий замок|字母排序锁",
 word:"Словесный замок|Word lock|Словесний замок|拼音词锁",
 sort:"Расставьте пять букв слева направо по алфавиту. Между ними могут быть пропуски.|Put the five letters in alphabetical order from left to right. They may come from different parts of the alphabet.|Розставте п’ять літер за абеткою зліва направо. Вони можуть стояти в абетці далеко одна від одної.|将五个拉丁字母按 A 到 Z 的顺序从左往右排列。字母可以不相邻。",
 form:"Соберите слово|Spell the word|Складіть слово|拼出这个字的汉语拼音",
 keys:"Стрелки влево и вправо — место. Стрелка вверх меняет две соседние буквы. Пробел — повтор задания и ряда. Enter — проверить. Escape — отойти.|Left and right select a slot. Up swaps it with the letter on its right. Space repeats the task and row. Enter checks. Escape leaves.|Стрілки ліворуч і праворуч обирають місце. Стрілка вгору міняє літеру із сусідньою праворуч. Пробіл повторює завдання і ряд. Enter перевіряє, Escape закриває.|左右方向键选择位置，上箭头与右邻字母交换。空格重听题目和当前顺序，回车检查，Esc 离开。",
 touch:"Свайпы влево и вправо — место. Свайп вверх меняет с соседом справа. Касание — повтор задания и ряда. Двойное касание — проверить.|Swipe left or right to select a slot. Swipe up to swap with its right neighbour. Tap to hear the task and row again. Double-tap to check.|Гортайте ліворуч і праворуч, щоб обрати місце. Рух угору міняє літеру із сусідньою праворуч. Дотик повторює завдання й ряд. Подвійний дотик перевіряє.|左右轻扫选择位置。上扫与右邻字母交换。轻点重听题目和当前顺序，轻点两下检查。",
 slot:"Место|Slot|Місце|位置",remaining:"Осталось перестановок|Swaps left|Залишилося перестановок|剩余交换次数",
 edge:"Справа нет буквы. Перейдите на место левее.|There is no letter to the right. Move one slot left.|Праворуч немає літери. Перейдіть на одне місце ліворуч.|右边没有字母了。请向左移一格。",
 wrong:"Порядок пока неверный.|The order is not right yet.|Порядок поки що хибний.|顺序还不对。",
 yes:"Замок открыт.|Lock open.|Замок відчинено.|锁已打开。", exhausted:"Перестановки закончились.|No swaps left.|Перестановки закінчилися.|交换次数已用完。"
};
function lang(){var code=L.settings && L.settings.language;return Object.prototype.hasOwnProperty.call(data,code)?code:"ru";}
function tr(key){return msg[key].split("|")[["ru","en","uk","zh"].indexOf(lang())];}
function modeName(mode){return tr(mode==="alphabet"?"alpha":mode);}
function modeFor(id){return modes[L.Rng("ordering-stand",String(id)).int(0,modes.length-1)];}
function shuffle(list,rng){for(var i=list.length-1;i>0;i--){var j=rng.int(0,i),v=list[i];list[i]=list[j];list[j]=v;}return list;}
function create(n,opts){
 var mode=opts.orderMode;
 if(n!==5 || modes.indexOf(mode)<0)return null;
 var locale=lang(),pack=data[locale], word, goal;
 var rng=L.Rng("ordering-row",String(opts.boardId||"practice")+"|"+locale+"|"+mode+"|"+(opts.attempt||0));
 if(mode==="tone")goal=[220,262,311,370,440];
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
 var prompt=mode==="tone"?tr("pitch"):word?tr("form")+" "+(locale==="zh"?word[1]+"（"+word[2]+"），使用五个字母，不标声调。":word[0]+"."):tr("sort");
 return {arr:arr,goal:goal,limit:Math.max(bound,opts.limit||15),mode:mode,name:modeName(mode),prompt:prompt,letter:mode==="tone"?null:letter};
}
function position(c,i){return tr("slot")+" "+(i+1)+" — "+c.board.letter(c.arr[i]);}
function read(c){return c.board.prompt+" "+c.arr.map(function(v,i){return position(c,i);}).join(". ")+". "+tr("remaining")+" "+(c.limit-c.swaps)+".";}
function practice(back){
 function menu(result){
  L.ui.menu(tr("practice"),modes.map(function(mode){
   return {label:modeName(mode), fn:function(){
    L.mini.sortTones(5,function(ok,away){menu(ok?(mode==="tone"?"toneYes":"yes"):away?"leave":"exhausted");},{orderMode:mode,boardId:"practice",attempt:practiceNo++,practice:true});
   }};
  }).concat([{label:tr("back"),fn:back}]),{intro:tr(result||"help")});
 }
 menu();
}
L.signalOrder={create:create,position:position,read:read,tr:tr,modeFor:modeFor,modeName:modeName,practice:practice};
})(window.LAB);
