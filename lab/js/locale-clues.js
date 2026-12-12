/* Localize display copies, never the generated puzzle or the saved clue. */
(function(L){
"use strict";
var languages=["ru","en","uk","zh"];
function lang(){return L.i18n.code();}
function tr(row){return row[languages.indexOf(lang())] || row[0];}
function clean(value){return String(value == null ? "" : value);}
function number(code){return clean(code).replace(/\s+/g,"").split("").join(" ");}
function render(row,parts){
 return tr(row).replace(/\{([a-z]+)\}/g,function(match,k){
  return Object.prototype.hasOwnProperty.call(parts,k)?clean(parts[k]):match;
 });
}

/* Entries follow the source catalogue order. Local wordplay retains the answer
   index; the engine still selects and shuffles using the Russian source. */
var riddleRows=[
 [
  ["What disappears as soon as you call for it aloud?","Що зникає, щойно його покличеш уголос?","一喊它，它就消失。是什么？"],
  [["silence","тиша","寂静"],["echo","відлуння","回声"],["wind","вітер","风"],["sleep","сон","睡眠"]],
  ["Any sound breaks it.","Її порушує будь-який звук.","任何声音都能打破它。"]
 ],[
  ["What answers in every language yet knows none?","Що відповідає будь-якою мовою, хоча не знає жодної?","它能用任何语言回答，却不懂任何一种语言。是什么？"],
  [["echo","відлуння","回声"],["interpreter","перекладач","译员"],["EYE","ОКО","监控之眼"],["parrot","папуга","鹦鹉"]],
  ["It lives in empty corridors and repeats your voice.","Воно живе в порожніх коридорах і повторює ваш голос.","它藏在空旷的走廊，复述你的声音。"]
 ],[
  ["You can’t see them, but you can follow their sound along a wall in the dark. What are they?","Їх не видно, але в темряві можна йти за їхнім звуком уздовж стіни. Що це?","它们看不见，却能凭声音带你在黑暗中沿墙前进。是什么？"],
  [["footsteps","звук кроків","脚步声"],["torch","ліхтар","手电筒"],["map","карта","地图"],["shadow","тінь","影子"]],
  ["Listen to the way the floor answers.","Прислухайтеся, як відгукується підлога.","听地板是怎么回应的。"]
 ],[
  ["It has more than a hundred keys, and its longest key makes an empty space. What is it?","У неї понад сотню клавіш, а найдовша залишає порожнє місце. Що це?","它有一百多个键，最长的那个能打出空格。是什么？"],
  [["keyboard","клавіатура","键盘"],["safe","сейф","保险柜"],["door","двері","门"],["lift","ліфт","电梯"]],
  ["People tap it with their fingers.","По ній стукають пальцями.","人们用手指敲它。"]
 ],[
  ["What is always coming, yet never arrives under its own name?","Що завжди наближається, але ніколи не приходить під власним ім’ям?","它总会到来，却从来不以自己的名字到来。是什么？"],
  [["tomorrow","завтра","明天"],["lift","ліфт","电梯"],["shift","зміна","班次"],["train","поїзд","火车"]],
  ["When it arrives, it becomes today.","Щойно настає, стає сьогодні.","它一到来，就成了今天。"]
 ],[
  ["The more you take out of it, the bigger it gets. What is it?","Що більше з неї береш, то більшою вона стає. Що це?","从里面拿走的越多，它就变得越大。是什么？"],
  [["hole","яма","坑"],["debt","борг","债务"],["silence","тиша","寂静"],["queue","черга","队伍"]],
  ["You dig it with a shovel.","Її копають лопатою.","用铲子挖出来的。"]
 ],[
  ["What can you break without ever touching it?","Що можна порушити, навіть не торкнувшись?","什么东西不用碰就能打破？"],
  [["a promise","обіцянка","承诺"],["glass","скло","玻璃"],["a lock","замок","锁"],["a wire","дріт","电线"]],
  ["You give it in words.","Її дають словами.","它是用言语作出的。"]
 ],[
  ["No hands, no feet, yet it blows a door open. What is it?","Без рук, без ніг, а двері відчиняє подихом. Що це?","没有手也没有脚，却能把门吹开。是什么？"],
  [["wind","вітер","风"],["robot","робот","机器人"],["key","ключ","钥匙"],["cat","кіт","猫"]],
  ["A draught is its little brother.","Протяг — його молодший брат.","穿堂风是它的小弟。"]
 ],[
  ["What machine listens without hearing and records without remembering?","Яка машина слухає, не чуючи, і записує, не пам’ятаючи?","什么机器收得到声音却听不懂，录得下来却记不住？"],
  [["tape recorder","магнітофон","录音机"],["EYE","ОКО","监控之眼"],["camera","камера","摄像头"],["terminal","термінал","终端"]],
  ["A tape turns inside it.","У ньому крутиться плівка.","里面有转动的磁带。"]
 ],[
  ["What belongs to you, but other people use it more than you do?","Що належить вам, але інші користуються цим частіше, ніж ви?","什么东西属于你，别人却比你用得更多？"],
  [["your name","ім’я","你的名字"],["pass","перепустка","通行证"],["voice","голос","声音"],["bed","ліжко","床"]],
  ["It’s what people call you by.","Ним вас називають.","别人用它称呼你。"]
 ],[
  ["I run without legs and have a bed but never sleep. What am I?","Я біжу без ніг, маю ложе, але не сплю. Що я?","我没有腿，却一直奔流；我有床，却从不睡觉。我是什么？"],
  [["river","річка","河流"],["current","струм","电流"],["time","час","时间"],["blood","кров","血液"]],
  ["A lullaby sings about its banks, even though they aren’t there.","Про її береги, яких немає, співають у колисковій.","有首摇篮曲唱到了它那并不存在的两岸。"]
 ],[
  ["The farther down you go, the closer I get. What am I?","Що глибше ви спускаєтеся, то ближче я стаю. Що я?","你往下走得越深，我就离你越近。我是什么？"],
  [["the Core","Ядро","核心区"],["the surface","поверхня","地面"],["the sky","небо","天空"],["the stairs","сходи","楼梯"]],
  ["Wellspring, the reactor, is there.","Там стоїть реактор «Витік».","源泉反应堆就在那里。"]
 ],[
  ["The fewer sounds it holds, the heavier it presses on you, especially down in the dark. What is it?","Що менше в ній звуків, то дужче вона тисне, особливо під землею в темряві. Що це?","声音越少，它越让人压抑，尤其是在漆黑的地下。是什么？"],
  [["silence","тиша","寂静"],["bucket","відро","水桶"],["backpack","рюкзак","背包"],["shop","магазин","商店"]],
  ["In it you can hear your own heartbeat.","У ній чути власне серце.","在里面，你能听见自己的心跳。"]
 ],[
  ["Whose voice does the seventh bearer hear through the Echo implant?","Чий голос чує сьомий носій в імпланті «Відлуння»?","七号宿主的回声植入装置使用的是谁的声音？"],
  [["Mark Lanskoy’s","Марка Ланського","马克·兰斯科伊"],["Professor Vetrov’s","професора Ветрова","韦特罗夫教授"],["EYE’s","ОКА","监控之眼"],["Zoya Kravets’s","Зої Кравець","卓娅·克拉韦茨"]],
  ["His wife’s name is Anya.","Його дружину звати Анна.","他的妻子叫安娜。"]
 ],[
  ["What goes up and down but never moves?","Що йде вгору й униз, але ніколи не рухається?","什么东西能让你上下走，自己却从不移动？"],
  [["stairs","сходи","楼梯"],["lift","ліфт","电梯"],["airlock","шлюз","气闸"],["current","струм","电流"]],
  ["You climb it on foot when the lift is silent.","Коли ліфт мовчить, ними йдуть пішки.","电梯没动静时，人们靠双脚走它。"]
 ],[
  ["It comes at night unbidden and leaves at the first ring of the alarm, stealing nothing. What is it?","Він приходить уночі без зову й іде, щойно задзвенить будильник, нічого не вкравши. Що це?","它在夜里不请自来，闹钟刚响就走，什么也没偷。是什么？"],
  [["sleep","сон","睡眠"],["shadow","тінь","影子"],["shift","зміна","班次"],["cold","холод","寒冷"]],
  ["They studied it in a lab with beds and sensors.","Його досліджували в лабораторії з ліжками й датчиками.","人们曾在配有床和传感器的实验室研究它。"]
 ]
];
var authored=new Map();
if(L.RIDDLES_BASE.length!==riddleRows.length)throw new Error("Base riddle catalogue mismatch");
L.RIDDLES_BASE.forEach(function(r,index){authored.set(r,riddleRows[index]);});
function riddle(source){
 var i=languages.indexOf(lang())-1, row=i>=0&&authored.get(source);
 if(!row)return source;
 return {q:row[0][i],a:row[1].map(function(answer){return answer[i];}),hint:row[2][i]};
}

var templates={
 code:[
  [["Код двери: {room}","Door code: {room}","Код дверей: {room}","门锁密码：{room}"],
   ["Напоминание самому себе: код от двери в помещение «{room}» — {code}. Записку сжечь после прочтения. Не сжёг.","Reminder to self: the door code for “{room}” is {code}. Burn this after reading. I didn’t.","Нагадування собі: код дверей до приміщення «{room}» — {code}. Записку спалити після прочитання. Не спалив.","给自己留个提醒：“{room}”的门锁密码是 {code}。阅后烧毁。没烧。"]],
  [["Стикер на мониторе: код двери «{room}»","Sticky note: door code for “{room}”","Наліпка на моніторі: код дверей до «{room}»","屏幕便签：“{room}”的门锁密码"],
   ["{room}: {code}. Сменить код после проверки. Не сменил.","{room}: {code}. Change the code after the inspection. I didn’t.","{room}: {code}. Змінити код після перевірки. Не змінив.","{room}：{code}。检查过后换密码。没换。"]],
  [["Сообщение коменданта: код двери «{room}»","Warden’s message: door code for “{room}”","Повідомлення коменданта: код дверей до «{room}»","管理主任来信：“{room}”的门锁密码"],
   ["Временный код двери «{room}» — {code}. Сообщите охране, если код утёк. Охране сообщать некому.","The temporary door code for “{room}” is {code}. Tell security if it gets out. There’s nobody left to tell.","Тимчасовий код дверей до «{room}» — {code}. Якщо код розкрито, повідомте охорону. А повідомляти вже нікому.","“{room}”的临时门锁密码是 {code}。密码泄露请通知安保。已经没安保人员可以通知了。"]],
  [["Записка на ладони: код двери «{room}»","A code copied from a palm: “{room}”","Запис на долоні: код дверей до «{room}»","抄在手心的门锁密码：“{room}”"],
   ["На обрывке бумаги, видимо, переписано с руки: «{room} — {code}».","Someone appears to have copied this from their palm onto a scrap of paper: “{room} — {code}”.","На клаптику паперу, схоже, переписано з долоні: «{room} — {code}».","纸片上的内容似乎是从手心抄下来的：“{room}：{code}”。"]]
 ],
 safe:[
  [["Код сейфа в помещении «{room}»","Safe combination in “{room}”","Код сейфа в приміщенні «{room}»","“{room}”的保险柜密码"],
   ["Сейф в помещении «{room}»: {code}. Если меня нет — забирайте всё.","Safe in “{room}”: {code}. If I’m not there, take everything.","Сейф у приміщенні «{room}»: {code}. Якщо мене немає, забирайте все.","“{room}”的保险柜：{code}。我不在就全拿走。"]],
  [["Бухгалтерия: код сейфа в «{room}»","Accounts: safe combination in “{room}”","Бухгалтерія: код сейфа в «{room}»","财务部：“{room}”的保险柜密码"],
   ["Наличные кредиты — в сейфе, помещение «{room}». Комбинация: {code}.","Cash credits are in the safe in “{room}”. Combination: {code}.","Готівкові кредити в сейфі у приміщенні «{room}». Комбінація: {code}.","现金信用点在“{room}”的保险柜里。密码：{code}。"]]
 ],
 pcpin:[
  [["Пароль компьютера в «{room}»","Computer PIN in “{room}”","Пароль комп’ютера в «{room}»","“{room}”的电脑密码"],
   ["Компьютер в помещении «{room}»: пароль {code}. Не забыть, не потерять, никому не показывать.","Computer in “{room}”: PIN {code}. Don’t forget it, don’t lose it, don’t show it to anyone.","Комп’ютер у приміщенні «{room}»: пароль {code}. Не забути, не загубити, нікому не показувати.","“{room}”的电脑密码是 {code}。别忘，别丢，也别给任何人看。"]],
  [["Стикер: пароль от компьютера","Sticky note: computer PIN","Наліпка: пароль комп’ютера","便签：电脑密码"],
   ["Напоминание: вход в компьютер, помещение «{room}», — {code}. Отдел безопасности требует менять пароль раз в месяц. Не менял.","Reminder: log in to the computer in “{room}” with {code}. Security wants the PIN changed once a month. I never changed it.","Нагадування: вхід до комп’ютера в приміщенні «{room}» — {code}. Відділ безпеки вимагає змінювати пароль щомісяця. Не змінював.","提醒：“{room}”的电脑登录密码是 {code}。安保部门要求每月更换一次。我一次都没换过。"]],
  [["Пароль в «{room}»","PIN in “{room}”","Пароль у «{room}»","“{room}”的密码"],
   ["Если меня нет на месте — мой компьютер в «{room}», пароль {code}. Почту проверьте сами.","If I’m away, my computer is in “{room}”. PIN {code}. Check the mail yourselves.","Якщо мене немає на місці, мій комп’ютер у «{room}», пароль {code}. Пошту перевірте самі.","我不在时，可以用“{room}”里的电脑，密码 {code}。邮件请自行查看。"]]
 ],
 secret:[
  [["Сквозняк","Draught","Протяг","穿堂风"],
   ["В помещении «{room}» тянет холодом от {wall} стены. За панелью что-то есть. Подойдите вплотную и прислушайтесь.","In “{room}”, cold air comes from the {wall} wall. There’s something behind the panel. Get close and listen.","У приміщенні «{room}» від {wall} стіни тягне холодом. За панеллю щось є. Підійдіть впритул і прислухайтеся.","在“{room}”，{wall}墙边有冷风。面板后面藏着什么。靠近听一听。"]],
  [["Схема с пометкой","Marked floor plan","Схема з позначкою","带标记的平面图"],
   ["На схеме этажа рядом с помещением «{room}» от руки дорисована комната, которой нет на плане. Стрелка у {wall} стены. Приписка: «Из неё есть второй выход — в соседний коридор».","Someone sketched a room beside “{room}” that wasn’t on the floor plan. An arrow points at the {wall} wall. The note says: “There’s a second exit into the next corridor.”","На схемі поверху поруч із приміщенням «{room}» від руки домальовано кімнату, якої немає на плані. Стрілка біля {wall} стіни. Допис: «Із кімнати є другий вихід у сусідній коридор».","有人在楼层图上的“{room}”旁手绘了一个原图上没有的房间。箭头指向{wall}的墙。旁注：“那里有第二个出口，通向隔壁走廊。”"]]
 ],
 riddle:[
  [["Отгадка на замок «{room}»","Answer for the lock at “{room}”","Відгадка до замка в «{room}»","“{room}”门锁谜题的答案"],
   ["Голосовой замок помещения «{room}» опять спрашивает загадку. Чтобы не мучиться: «{question}» — ответ «{answer}». Не благодарите.","The voice lock at “{room}” is asking its riddle again. To spare you the trouble: “{question}” Answer: “{answer}”. Don’t thank me.","Голосовий замок приміщення «{room}» знову загадує загадку. Щоб не мучитися: «{question}» Відповідь: «{answer}». Не дякуйте.","“{room}”的语音锁又在问谜题。省得费脑子：“{question}”答案是“{answer}”。不用谢。"]],
  [["Шпаргалка охранника: замок «{room}»","Guard’s crib sheet: lock at “{room}”","Підказка охоронця: замок у «{room}»","警卫的提示单：“{room}”的语音锁"],
   ["Замок «{room}». Подсказка у вопроса: «{hint}». Ответ — «{answer}». Записку съесть.","Lock at “{room}”. The riddle’s hint: “{hint}”. Answer: “{answer}”. Eat this note.","Замок у «{room}». Підказка до загадки: «{hint}». Відповідь — «{answer}». Записку з’їсти.","“{room}”的门锁。谜题提示：“{hint}”。答案是“{answer}”。把纸条吃掉。"]]
 ]
};
var walls={
 N:["передней","front","передньої","前方"],S:["задней","rear","задньої","后方"],
 E:["правой","right-hand","правої","右侧"],W:["левой","left-hand","лівої","左侧"],
 other:["дальней","far","дальньої","远侧"]
};

function display(source,variant,raw,getRiddle){
 var forms=source&&templates[source.note];
 if(!Array.isArray(forms)||lang()==="ru")return raw;
 var parts={room:L.i18n.text(clean(source.room)),code:number(source.code),wall:tr(Object.prototype.hasOwnProperty.call(walls,source.side)?walls[source.side]:walls.other)};
 if(source.note==="riddle"){
  var rd=getRiddle&&getRiddle();
  if(!rd||!authored.has(rd))return raw;
  var local=riddle(rd);
  parts.question=local.q;parts.answer=local.a[0];
  parts.hint=local.hint.replace(/[.!?。！？]$/,"").replace(/«/g,"„").replace(/»/g,"“");
 }
 var row=forms[(variant||0)%forms.length];
 return {t:render(row[0],parts),x:render(row[1],parts),a:raw.a||""};
}
function terminalCode(room,code){
 return render(["Служебная запись: код двери «{room}» — {code}.","Official entry: door code for “{room}” — {code}.","Службовий запис: код дверей до «{room}» — {code}.","工作记录：“{room}”的门锁密码是 {code}。"],{room:L.i18n.text(clean(room)),code:number(code)});
}
function terminalRepair(room){
 return render(["Заявка на ремонт: «В помещении {room} сквозит из стены. Проверить». Заявка не выполнена.","Repair request: “A draught is coming through the wall in {room}. Investigate.” Request still open.","Заявка на ремонт: «У приміщенні {room} тягне зі стіни. Перевірити». Заявку не виконано.","维修申请：“{room}”的墙壁漏风。请检查。申请尚未处理。"],{room:L.i18n.text(clean(room))});
}
L.clueLocale={display:display,riddle:riddle,terminalCode:terminalCode,terminalRepair:terminalRepair};
L.addLocaleRows([
 ["Голосовой замок","Voice lock","Голосовий замок","语音锁"],
 ["Загадка стенда","Stand riddle","Загадка стенда","设备台谜题"],
 ["Отойти, не отвечая","Step away without answering","Відійти, не відповідаючи","不作答，离开"],
 ["Вы отходите. Замок ждёт.","You step away. The lock waits.","Ви відходите. Замок чекає.","你退开了。门锁仍在等待。"],
 ["Неверно. Замок завыл сиреной.","Wrong answer. The lock’s siren went off.","Хибна відповідь. Замок завив сиреною.","回答错误。语音锁响起警报。"],
 ["ОКО: «Нет».","EYE: “No.”","ОКО: «Ні».","监控之眼：“不对。”"],
 ["Подсказка, которую оно всё же даёт","It offers a hint anyway","Та воно все ж дає підказку","不过它还是给出了提示"],
 ["Подсказка","Hint","Підказка","提示"],
 ["Ответ принят. Замок открыт.","Answer accepted. The lock is open.","Відповідь прийнято. Замок відімкнено.","答案已接受。门锁已打开。"],
 ["Голосовой замок уже открыт.","The voice lock is already open.","Голосовий замок уже відімкнено.","语音锁已经打开。"]
]);
})(window.LAB);

/* Common location names embedded in notes and terminal messages. Existing
   contextual translations take precedence. */
(function(L){
"use strict";
L.addLocaleRows([
 ["Палата пробуждения","Awakening ward","Палата пробудження","苏醒室"],
 ["Лестничная клетка","Stairwell","Сходова клітка","楼梯间"],
 ["Лифтовой холл","Lift lobby","Ліфтовий хол","电梯厅"],
 ["Гермошлюз уровня","Level airlock","Герметичний шлюз рівня","层级密封气闸"],
 ["Шлюзовая камера","Airlock chamber","Шлюзова камера","气闸室"],
 ["Тайная комната","Secret room","Таємна кімната","密室"],
 ["Позитронный реактор «Исток»","Wellspring positron reactor","Позитронний реактор «Витік»","“源泉”正电子反应堆"],
 ["Дно Шва","Bottom of the Seam","Дно Шва","接缝底部"],
 ["Исток","Wellspring","Витік","源泉"],
 ["Офис","Office","Офіс","办公室"],
 ["Столовая","Canteen","Їдальня","食堂"],
 ["Комната отдыха","Break room","Кімната відпочинку","休息室"],
 ["Архив","Archive","Архів","档案室"],
 ["Серверная","Server room","Серверна","服务器机房"],
 ["Раздевалка","Changing room","Роздягальня","更衣室"],
 ["Переговорная","Meeting room","Переговорна","会议室"],
 ["Жилая каюта","Residential cabin","Житлова каюта","居住舱室"],
 ["Общежитие","Dormitory","Гуртожиток","宿舍"],
 ["Спортзал","Gym","Спортзал","体育馆"],
 ["Кухня","Kitchen","Кухня","厨房"],
 ["Библиотека","Library","Бібліотека","图书馆"],
 ["Комната тишины","Quiet room","Кімната тиші","静室"],
 ["Душевые","Showers","Душові","淋浴间"],
 ["Теплица","Greenhouse","Теплиця","温室"],
 ["Бак-ферма","Cultivation tanks","Ферма в резервуарах","培养罐区"],
 ["Грибница","Mushroom bed","Грибниця","菌床"],
 ["Лаборатория почв","Soil laboratory","Лабораторія ґрунтів","土壤实验室"],
 ["Компостная","Composting room","Компостна","堆肥室"],
 ["Виварий","Vivarium","Віварій","动物房"],
 ["Инкубаторная","Incubator room","Інкубаторна","孵化室"],
 ["Секвенаторная","Sequencing room","Кімната секвенування","测序室"],
 ["Операционная","Operating theatre","Операційна","手术室"],
 ["Хранилище эмбрионов","Embryo storage","Сховище ембріонів","胚胎储存室"],
 ["Изолятор","Isolation ward","Ізолятор","隔离病房"],
 ["Лаборатория генетики","Genetics laboratory","Лабораторія генетики","遗传实验室"],
 ["Сборочный цех","Assembly shop","Складальний цех","装配车间"],
 ["Испытательный полигон","Testing ground","Випробувальний полігон","试验场"],
 ["Лаборатория ИИ","Artificial intelligence laboratory","Лабораторія штучного інтелекту","人工智能实验室"],
 ["Ремонтный бокс","Repair bay","Ремонтний бокс","维修间"],
 ["Генераторный зал","Generator hall","Генераторна зала","发电机大厅"],
 ["Трансформаторная","Transformer room","Трансформаторна","变压器室"],
 ["Магнетронный зал","Magnetron hall","Магнетронна зала","磁控管大厅"],
 ["Щитовая","Switchboard room","Щитова","配电室"],
 ["Кабельный коллектор","Cable tunnel","Кабельний колектор","电缆隧道"],
 ["Криозал","Cryogenics hall","Кріогенна зала","低温大厅"],
 ["Морозильная камера","Freezer room","Морозильна камера","冷冻室"],
 ["Хранилище образцов","Specimen storage","Сховище зразків","样本储存室"],
 ["Лаборатория разморозки","Thawing laboratory","Лабораторія розморожування","解冻实验室"],
 ["Тир","Shooting range","Тир","射击场"],
 ["Баллистическая лаборатория","Ballistics laboratory","Балістична лабораторія","弹道实验室"],
 ["Лаборатория брони","Armour laboratory","Лабораторія броні","装甲实验室"],
 ["Бункер","Bunker","Бункер","掩体"],
 ["Кольцо ускорителя","Accelerator ring","Кільце прискорювача","加速器环"],
 ["Детекторный зал","Detector hall","Детекторна зала","探测器大厅"],
 ["Камера мишени","Target chamber","Камера мішені","靶室"],
 ["Вакуумный насосный зал","Vacuum pump hall","Зала вакуумних насосів","真空泵大厅"],
 ["Зал реакторных контуров","Reactor coolant circuit hall","Зала реакторних контурів","反应堆回路大厅"],
 ["Контур удержания","Containment circuit","Контур утримання","约束回路"],
 ["Бастион ОКО","EYE Bastion","Бастіон ОКА","监控之眼堡垒"],
 ["Аннигиляционная камера","Annihilation chamber","Анігіляційна камера","湮灭室"],
 ["Кафетерий","Cafeteria","Кафетерій","自助餐厅"],
 ["Рабочий зал","Open-plan office","Робоча зала","办公大厅"],
 ["Кабинет начальника","Supervisor’s office","Кабінет керівника","主管办公室"],
 ["Кабинет тестирования персонала","Staff testing room","Кабінет тестування персоналу","员工测试室"],
 ["Кабинет психолога","Psychologist’s office","Кабінет психолога","心理咨询室"],
 ["Санпропускник","Decontamination checkpoint","Санпропускник","卫生处理通道"],
 ["Лаборатория сна","Sleep laboratory","Лабораторія сну","睡眠实验室"],
 ["Камера одиночества","Solitary chamber","Камера самотності","独处室"],
 ["Учебный класс","Classroom","Навчальний клас","教室"],
 ["Камера тёмного роста","Dark growth chamber","Камера вирощування в темряві","暗培养室"],
 ["Камера искусственного климата","Climate simulation chamber","Камера штучного клімату","人工气候室"],
 ["Аэропонная лаборатория","Aeroponics laboratory","Аеропонна лабораторія","气雾栽培实验室"],
 ["Лаборатория генной инженерии","Genetic engineering laboratory","Лабораторія генної інженерії","基因工程实验室"],
 ["Лаборатория клонирования","Cloning laboratory","Лабораторія клонування","克隆实验室"],
 ["Поведенческий лабиринт","Behavioural maze","Поведінковий лабіринт","行为迷宫"],
 ["Лаборатория регенерации","Regeneration laboratory","Лабораторія регенерації","再生实验室"],
 ["Акустическая лаборатория","Acoustics laboratory","Акустична лабораторія","声学实验室"],
 ["Полигон навигации","Navigation test course","Навігаційний полігон","导航试验场"],
 ["Лаборатория нейроинтерфейсов","Neural interface laboratory","Лабораторія нейроінтерфейсів","神经接口实验室"],
 ["Высоковольтная лаборатория","High-voltage laboratory","Високовольтна лабораторія","高压电实验室"],
 ["Экранированная камера","Shielded chamber","Екранована камера","屏蔽室"],
 ["Лаборатория сверхпроводников","Superconductor laboratory","Лабораторія надпровідників","超导体实验室"],
 ["Камера испытаний холодом","Cold test chamber","Камера випробувань холодом","低温试验室"],
 ["Лаборатория криосна","Cryosleep laboratory","Лабораторія кріосну","低温休眠实验室"],
 ["Барокамера","Pressure chamber","Барокамера","气压舱"],
 ["Камера обстрела брони","Armour impact test chamber","Камера випробування броні обстрілом","装甲射击试验室"],
 ["Акустический полигон","Acoustic test range","Акустичний полігон","声学试验场"],
 ["Лаборатория ЭМИ","Electromagnetic pulse laboratory","Лабораторія електромагнітних імпульсів","电磁脉冲实验室"],
 ["Безэховая камера","Anechoic chamber","Безлунна камера","消声室"],
 ["Лаборатория фазовых полей","Phase field laboratory","Лабораторія фазових полів","相场实验室"],
 ["Камера гравитационных аномалий","Gravitational anomaly chamber","Камера гравітаційних аномалій","重力异常室"],
 ["Пост наблюдения за Разломом","Rift observation post","Пост спостереження за Розломом","裂隙观察哨"],
 ["Зал подготовки экспедиции","Expedition preparation hall","Зала підготовки експедиції","考察队准备大厅"],
 ["Лаборатория «Колыбели»","Cradle laboratory","Лабораторія «Колиски»","“摇篮”实验室"],
 ["Проходная","Entry checkpoint","Прохідна","出入口门岗"],
 ["Пост охраны","Security post","Пост охорони","安保岗亭"],
 ["Склад","Storeroom","Склад","仓库"],
 ["Склад деталей","Parts store","Склад деталей","零件库"],
 ["Лестничная клетка спуска","Down stairwell","Сходова клітка спуску","下行楼梯间"],
 ["Лестничная клетка подъёма","Up stairwell","Сходова клітка підйому","上行楼梯间"],
 ["Кладовая","Supply closet","Комора","储藏室"],
 ["Капсульный отсек","Pod bay","Капсульний відсік","休眠舱区"],
 ["Компрессорная","Compressor room","Компресорна","压缩机房"],
 ["Зимний сад","Winter garden","Зимовий сад","冬季花园"],
 ["Прачечная","Laundry","Пральня","洗衣房"],
 ["Семенной банк","Seed bank","Насіннєвий банк","种子库"],
 ["Комната дежурного","Duty officer’s room","Кімната чергового","值班室"],
 ["Насосная","Pump room","Насосна","泵房"],
 ["Кабинет профессора","Professor’s office","Кабінет професора","教授办公室"],
 ["Узел связи","Communications hub","Вузол зв’язку","通信枢纽"]
].filter(function(row){return !L.i18n.hasExact(row[0]);}));
})(window.LAB);
