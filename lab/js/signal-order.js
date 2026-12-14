/* Five-slot workshop boards. Uses the game’s existing puzzle audio and speech. */
(function (L) {
"use strict";
var data={
 ru:{abc:"АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ",names:"а бэ вэ гэ дэ е ё жэ зэ и и-краткое ка эль эм эн о пэ эр эс тэ у эф ха цэ че ша ща твёрдый-знак ы мягкий-знак э ю я",words:["РАДИО","ВАГОН","ШКАЛА","ЛАМПА","ПУЛЬТ","СМОЛА","СТЕНА","ВОЛНА","МЕТКА","ЗАМОК"]},
 en:{abc:"ABCDEFGHIJKLMNOPQRSTUVWXYZ",names:"ay bee see dee ee eff gee aitch eye jay kay ell em en oh pee cue ar ess tee you vee double-you ex why zee",words:["RADIO","VALVE","CABLE","RELAY","GAUGE","ALARM","LIGHT","STEAM","CLOCK","PANEL"]},
 uk:{abc:"АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ",names:"а бе ве ге ґе де е є же зе и і ї йот ка ел ем ен о пе ер ес те у еф ха це че ша ща м’який-знак ю я",words:["РАДІО","ВАГОН","ШКАЛА","ЛАМПА","ПУЛЬТ","ВИХІД","СТІНА","ХВИЛЯ","МІТКА","ЗАМОК"]},
 zh:{abc:"ABCDEFGHIJKLMNOPQRSTUVWXYZ",names:"诶 比 西 迪 伊 艾弗 吉 艾尺 艾 杰 开 艾勒 艾姆 恩 欧 皮 丘 阿尔 艾丝 提 优 维 达布留 艾克斯 歪 贼德",words:["SHENG|声|shēng","GUANG|光|guāng","CHENG|城|chéng","SHUAI|甩|shuǎi","QIANG|墙|qiáng","CHUAN|船|chuán","ZHUAN|砖|zhuān"]}
};
var modes=["tone","alphabet","word"], practiceModes=modes.concat(["hybrid","cipher"]), practiceNo=0;
var pitches=[220,262,311,370,440];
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
 extended:"В тренировке есть ещё тон и буква, а также частотный шифр. Буква перемещается вместе со своим тоном.|Practice also includes tone-letter pairs and a frequency cipher. Each letter moves with its tone.|У тренуванні також є пари «тон і літера» та частотний шифр. Літера рухається разом зі своїм тоном.|练习还包括音调字母对和频率密码。每个字母都跟随对应的音调移动。",
 hybrid:"Тоны с буквами|Tone-letter pairs|Тони з літерами|音调与字母",
 cipher:"Частотный шифр|Frequency cipher|Частотний шифр|频率密码",
 pitchLabels:"Озвучивать частоты в головоломках с тонами и буквами|Read out frequencies in tone-letter puzzles|Озвучувати частоти в головоломках із тонами й літерами|朗读音调与字母谜题的频率",
 pitchLabelsHelp:"Частоты указаны в герцах. Чем меньше число, тем ниже тон.|Frequencies are in hertz. The smaller the number, the lower the pitch.|Частоти подано в герцах. Що менше число, то нижчий тон.|频率以赫兹为单位，数值越小，音调越低。",
 pairPitch:"Расставьте пять сигналов от низкого к высокому. Буква перемещается вместе со своим тоном. В правильном порядке буквы образуют слово.|Sort the five signals from lowest to highest. Each letter moves with its tone. In the correct order the letters spell a word.|Розташуйте п’ять сигналів від найнижчого до найвищого. Літера рухається разом зі своїм тоном. У правильному порядку літери утворять слово.|将五个信号从低到高排列。每个字母随对应的音调移动。顺序正确后，字母组成一个词。",
 pairCipher:"Расставьте пять сигналов от низкого к высокому. Буква перемещается вместе со своим тоном. В правильном порядке буквы дадут шифровку.|Sort the five signals from lowest to highest. Each letter moves with its tone. In the correct order the letters form a coded word.|Розташуйте п’ять сигналів від найнижчого до найвищого. Літера рухається разом зі своїм тоном. У правильному порядку літери утворять шифрограму.|将五个信号从低到高排列。每个字母随对应的音调移动。顺序正确后，字母组成一组密文。",
 pairKeys:"Стрелки влево и вправо выбирают пару. Стрелка вверх меняет её с соседней справа. Пробел повторяет ряд парами, Enter проверяет, Escape закрывает.|Left and right select a pair. Up swaps it with the pair to its right. Space replays the row pair by pair, Enter checks, Escape closes.|Стрілки ліворуч і праворуч обирають пару. Стрілка вгору міняє її із сусідньою праворуч. Пробіл відтворює ряд парами, Enter перевіряє, Escape закриває.|左右方向键选择一对，上箭头与右邻交换。空格逐对重播，回车检查，Esc 退出。",
 pairTouch:"Свайпы влево и вправо выбирают пару, вверх меняет её с соседней справа. Касание повторяет ряд парами, двойное касание проверяет. Два пальца вниз закрывают задание.|Swipe left or right to select a pair, and up to swap with the pair to its right. Tap to replay the row pair by pair, double-tap to check, or swipe down with two fingers to close.|Гортайте ліворуч або праворуч, щоб обрати пару, вгору — щоб поміняти із сусідньою праворуч. Дотик відтворює ряд парами, подвійний дотик перевіряє. Рух двома пальцями вниз закриває завдання.|左右轻扫选择一对，上扫与右邻交换。轻点逐对重播，轻点两下检查，双指下扫退出。",
 decoded:"Раскрытое слово|Recovered word|Відновлене слово|还原的词",
 encrypted:"Ряд шифровки|Coded letters|Ряд шифрограми|密文字母",
 shiftRule:"Для расшифровки сдвиньте каждую букву назад по алфавиту на указанное число мест|To decode, move each letter backwards through the alphabet by this number of places|Щоб розшифрувати, посуньте кожну літеру назад за абеткою на вказану кількість позицій|解码时，将每个字母朝字母表开头回退指定的位数",
 wrap:"Перед первой буквой идёт последняя.|Before the first letter, wrap to the last.|Перед першою літерою йде остання.|越过第一个字母时，从字母表末尾继续。",
 cipherKeys:"Стрелки влево и вправо выбирают ответ. Пробел повторяет шифровку. Enter проверяет.|Left and right select an answer. Space repeats the code. Enter checks.|Стрілки ліворуч і праворуч обирають відповідь. Пробіл повторює шифрограму. Enter перевіряє.|左右方向键选择答案，空格重听密文，回车检查。",
 cipherTouch:"Свайпы влево и вправо выбирают ответ. Касание повторяет шифровку, двойное касание проверяет.|Swipe left or right to select an answer. Tap to repeat the code, or double-tap to check.|Гортайте ліворуч або праворуч, щоб обрати відповідь. Дотик повторює шифрограму, подвійний дотик перевіряє.|左右轻扫选择答案，轻点重听密文，轻点两下检查。",
 cipherWrong:"Этот ответ не подходит. Сверьте сдвиг и попробуйте снова.|That answer does not fit. Check the shift and try again.|Ця відповідь не підходить. Звірте зсув і спробуйте знову.|此答案不符。检查移位数，再试一次。",
 choice:"Вариант|Option|Варіант|选项",
 reviewKeys:"Пробел повторяет слово. Enter завершает испытание.|Space repeats the word. Press Enter to finish the challenge.|Пробіл повторює слово. Enter завершує випробування.|空格重听所得词语，回车完成挑战。",
 reviewTouch:"Касание повторяет слово. Двойное касание завершает испытание.|Tap to repeat the word. Double-tap to finish the challenge.|Дотик повторює слово. Подвійний дотик завершує випробування.|轻点重听所得词语，轻点两下完成挑战。",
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
 var prompt=pair?tr(shift?"pairCipher":"pairPitch"):mode==="tone"?tr("pitch"):word?tr("form")+" "+(locale==="zh"?word[1]+"（"+word[2]+"），使用五个字母，不标声调。":word[0]+"."):tr("sort");
 return {arr:arr,goal:goal,word:word,shift:shift,choices:choices,pair:pair,pairs:pairedLetters,limit:Math.max(bound,opts.limit||15),mode:mode,name:modeName(mode),prompt:prompt,letter:mode==="tone"||pair?null:letter, pronounce:letter};
}
function muted(){
 var s=L.settings;
 return !!s && s.puzzleVol!=null && Number(s.puzzleVol)<=0;
}
function hasPitchLabels(){
 return muted() || !!(L.settings && L.settings.puzzlePitchLabels);
}
function hertz(hz){
 var locale=lang();
 if(locale==="zh")return hz+"赫兹";
 if(locale==="en")return hz+" hertz";
 if(locale==="uk"){
   var last=hz%10;
   return hz+" "+(hz%100>=11 && hz%100<=14?"герців":last===1?"герц":last>=2 && last<=4?"герци":"герців");
 }
 return hz+" герц";
}
function position(c,i){
 var b=c.board,ch=b.pair?b.pairs[b.goal.indexOf(c.arr[i])]:c.arr[i];
 return tr("slot")+" "+(i+1)+" — "+(b.pair && hasPitchLabels()?hertz(c.arr[i])+" — ":"")+b.pronounce(ch);
}
function spell(b,letters){return letters.map(b.pronounce).join(", ")+ ".";}
function prettyWord(word){return lang()==="zh" && word[1] ? word[1]+"（"+(word[2]||word[0])+"）" : word[0];}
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
L.signalOrder={create:create,position:position,lang:lang,pitchLabels:hasPitchLabels,muted:muted,read:read,tr:tr,modeFor:modeFor,modeName:modeName,practice:practice,choice:choice,clue:clue,result:result,resultText:resultText};
})(window.LAB);
