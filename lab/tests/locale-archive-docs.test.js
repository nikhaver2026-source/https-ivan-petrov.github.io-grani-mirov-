"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const L={settings:{language:"ru"}},ctx=vm.createContext({window:{LAB:L}});
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
function load(f){vm.runInContext(read(f),ctx,{filename:f});}
load("js/texts.js");
load("js/library_texts.js");
for(const [,f] of read("index.html").matchAll(/src="(js\/locale(?:s|-library-legacy|-labbooks-ark|-diary-wellspring|-labbooks-wellspring|-ark-museum|-clues|-films-ark|-archive-docs)\.js)"/g))load(f);
load("js/library.js");

function checkArchiveFields(q, lang) {
  if (lang === "ru" || !/^(?:(?:ri|i)_d|kd_)/.test(q.id)) return;
  for (const key of ["t", "a", "x", "hid"]) {
    if (!q[key]) continue;
    const label = q.id + " " + lang + " " + key;
    const value = L.i18n.text(q[key]);
    assert.ok(value.trim(), label);
    assert.notEqual(value, q[key], label);
    assert.doesNotMatch(value, /[\uFFFD\u200B\uFEFF]/u, label);
    if (lang === "uk") assert.doesNotMatch(value, /[ыэёъ]/iu, label);
    else assert.doesNotMatch(value, /\p{Script=Cyrillic}/u, label);
    if (lang === "zh") assert.match(value, /\p{Script=Han}/u, label);
  }
}
const staticDocClues={
  kd_014:{
    ru:/одиннадцатая.*пятеро.*ни у кого.*независимо.*Зоркий, Тихоня, Хвост, Пушинка и Гидра.*меньше чем за минуту.*две головы.*два языка.*замолкают.*снова щёлкают.*урчание.*настороженность.*полное безразличие.*спала.*ботинке/s,
    en:/Batch Eleven.*Five young.*None developed eyes.*independently.*Sharp-Eye, Quiet One, Tail, Fluff and Hydra.*less than a minute.*two heads.*both tongues.*fall silent.*start clicking.*purr.*on their guard.*complete indifference.*slept on my boot/s,
    uk:/одинадцята.*п’ятеро.*в жодного.*незалежно.*Зіркий, Тихоня, Хвіст, Пушинка й Гідра.*менш ніж за хвилину.*дві голови.*двома язиками.*замовкають.*знову клацають.*муркочуть.*насторожуються.*цілком байдужі.*спала на моєму черевику/s,
    zh:/第十一批.*五只.*都没有长出眼睛.*各自.*锐眼、小安静、尾巴、毛团和九头蛇.*不到一分钟.*两颗头.*两条舌头.*一声不响.*又开始弹舌.*呼噜声.*警觉.*毫不在意.*睡在我的靴子上/s
  },
  kd_015:{
    ru:/четверг.*десять ноль-ноль.*три длинных.*половина.*пять минут до сирены.*четыре минуты, вторая — семь.*не собралась.*сорок два.*дождя.*сорок три.*котом.*две минуты раньше.*Трое сотрудников.*быстрее.*все/s,
    en:/Thursday at ten.*three long.*half.*five minutes before.*four minutes.*Second shift, seven.*failed to assemble.*forty-two.*rain.*forty-three.*a cat.*two minutes ahead.*Three staff.*faster.*everyone/s,
    uk:/четвер о десятій.*три довгі.*половина.*п’ять хвилин до сирени.*чотири хвилини, друга — сім.*не зібралася.*сорок два.*дощу.*сорок три.*котом.*дві хвилини раніше.*Троє працівників.*швидше.*всі/s,
    zh:/星期四上午十点整.*长鸣三声.*一半.*前五分钟.*第一班四分钟，第二班七分钟.*夜班没能集合.*四十二号.*雨声.*四十三号.*一只猫.*提前两分钟.*三名员工.*更快.*一个都不能少/s
  },
  kd_016:{
    ru:/Ветров приглашён, не явился.*за неделю трижды.*без согласования.*ста двадцати процентов.*ста сорока.*вчера — до ста шестидесяти.*ОКО.*не ушами, а зубами.*верхних уровнях снижен вдвое.*скоро будет не нужен.*Письменно.*некому/s,
    en:/Vetrov was invited.*did not attend.*three times in a week without her approval.*120 percent.*140 percent.*yesterday to 160 percent.*EYE.*ears.*teeth.*upper levels has been cut by half.*soon be unnecessary.*In writing.*no one left/s,
    uk:/Вєтрова запросили.*не прийшов.*за тиждень тричі.*без погодження.*ста двадцяти відсотків.*ста сорока.*учора — до ста шістдесяти.*ОКО.*не вухами, а зубами.*верхніх рівнях зменшили вдвічі.*скоро буде не потрібне.*Письмово.*нікому/s,
    zh:/韦特罗夫教授受邀，未出席.*过去一周.*未经她同意.*三次.*百分之一百二十.*百分之一百四十.*昨天.*百分之一百六十.*监控之眼.*不是耳朵，而是牙齿.*上方各级.*减半.*很快就不需要了.*书面.*没人能来查明/s
  },
  kd_011:{
    ru:/номер шесть.*девять ноль-ноль.*холостом ходу.*девять двадцать.*примерно раз в секунду.*девять сорок.*без согласия.*десять ноль пять.*ниже рабочего.*одиннадцать минут.*вниз.*до ремонта.*не было.*Орловой/s,
    en:/unit six.*nine in the morning.*no load.*nine twenty.*roughly once a second.*nine forty.*without the agreement.*ten oh five.*lower than the operating note.*eleven minutes.*downwards.*no such peculiarity before the repairs.*Orlova/s,
    uk:/номер шість.*дев’ятій рівно.*холостому ходу.*дев’ятій двадцять.*Приблизно раз на секунду.*дев’ятій сорок.*без згоди.*десятій нуль п’ять.*нижчий за робочий.*одинадцять хвилин.*вниз.*до ремонту.*не мало.*Орлової/s,
    zh:/六号.*九点整.*空载.*九点二十分.*大约每秒一次.*九点四十分.*未经.*同意.*十点零五分.*比工作音低.*十一分钟.*下方.*检修前.*没有这种特性.*奥尔洛娃/s
  },
  kd_012:{
    ru:/номер сорок.*лабиринт номер два.*два курьера.*не задев стен.*четыре секунды.*щелчок, пауза, ответ стены, движение.*половину.*сорок минут.*выключил микрофоны.*последний человек.*исправлять не нужно.*Он слушал/s,
    en:/number forty.*maze number two.*two couriers.*without touching.*four seconds.*Click, pause, the wall answers, movement.*halfway.*forty minutes.*switched off its microphones.*last person had left.*left as they are.*He was listening/s,
    uk:/номер сорок.*лабіринт номер два.*два кур’єри.*не зачепивши стін.*чотири секунди.*клацання, пауза, відповідь стіни, рух.*половину.*сорок хвилин.*вимкнув мікрофони.*остання людина.*Виправляти не треба.*Він слухав/s,
    zh:/第四十号.*二号迷宫.*两台信使.*没有碰到墙.*四秒钟.*咔哒，停顿，墙壁回应，然后移动.*一半.*四十分钟.*关掉了麦克风.*最后一个人走出.*不必改动.*他在听/s
  },
  kd_013:{
    ru:/восемнадцатый.*номер семь.*на ребро.*вправо.*три человека.*Двое.*один.*левое колено.*левое колено.*Занесено.*Четыре минуты тишины.*далеко внизу.*не фиксируют.*выбыло шесть.*оставаться собой/s,
    en:/Session eighteen.*number seven.*on its edge.*right.*Three people.*Two in boots, one.*left knee.*left knee.*Duly recorded.*Four minutes of silence.*a long way down.*detect no sound of water.*Six previous.*remain himself/s,
    uk:/вісімнадцятий.*номер сім.*на ребро.*праворуч.*троє людей.*Двоє.*один.*ліве коліно.*ліве коліно.*Внесено.*Чотири хвилини тиші.*далеко внизу.*не фіксують.*вибуло шестеро.*залишатися собою/s,
    zh:/第十八次.*七号.*边缘先着地.*往右.*三个人.*两个人穿靴子，一个人穿软鞋.*左膝疼.*左膝疼.*已记入.*静默四分钟.*很远的下方.*没有检测到水声.*六人.*做他自己/s
  },
  kd_007:{
    ru:/девяносто.*замечание.*ночного дежурства.*выиграл.*не является.*теплицы номер два.*выговор.*изъять.*всю ночь.*строгий выговор.*дочери в субботу.*сорок минут.*лишение премии отменить.*не кормить.*кормят все/s,
    en:/ninety.*warning.*night duty.*won the game.*not a mitigating.*Reprimand.*Greenhouse Two.*Confiscate.*all night.*severe reprimand.*daughter’s birthday was on Saturday.*forty minutes.*keep his bonus.*not to feed.*everyone does it/s,
    uk:/дев’яносто.*зауваження.*нічного чергування.*виграв.*не є обставиною.*теплиці номер два.*догану.*вилучити.*усю ніч.*сувору догану.*доньки в суботу.*сорок хвилин.*позбавлення премії скасувати.*не годувати.*годують усі/s,
    zh:/第九十号.*值夜班.*告诫.*赢了.*不足以从轻.*二号温室.*申诫.*没收.*整夜.*严厉申诫.*星期六是女儿的生日.*四十分钟.*撤销扣发奖金.*不要拿香肠喂猫.*人人都喂/s
  },
  kd_008:{
    ru:/девяносто четыре.*Стерильность.*не ходить.*только на знакомый голос.*между уровнями закрыты.*Закрыты не мной.*всё равно.*при себе.*Помощь будет.*ноль часов сорок минут.*Связи с Ядром нет.*Связи с поверхностью нет.*ровнее обычного.*четвёртый.*не уверен/s,
    en:/ninety-four.*Sterility.*Stay out.*only to a voice you recognise.*between levels are closed.*I didn’t close them.*anyway.*keep them on you.*Help will come.*forty minutes past midnight.*No contact with the Core.*No contact with the surface.*more even than usual.*item four.*not so sure/s,
    uk:/дев’яносто чотири.*Стерильність.*не ходити.*лише на знайомий голос.*між рівнями зачинено.*Зачинив їх не я.*все одно.*при собі.*Допомога буде.*нуль годин сорок хвилин.*Ядром немає.*поверхнею немає.*рівніші.*Четвертий пункт.*не певен/s,
    zh:/第九十四号.*无菌.*不要在走廊.*只有听到熟悉的声音.*各级之间.*不是我关的.*也要列好名单.*随身保管.*救我们的.*零点四十分.*核心区联系不上.*地表联系不上.*比平时还整齐.*第四条.*没有把握/s
  },
  kd_009:{
    ru:/девяносто пять.*между помещениями прекращается.*двадцати двух до шести.*остальное время — тоже.*с имплантами связи.*без имплантов.*стук по трубам, пение и плач.*бережно.*Колыбель.*включая сохранение персонала.*момента прочтения.*Электронная подпись.*является временной/s,
    en:/ninety-five.*between rooms shall cease.*ten at night until six in the morning.*all other times as well.*with communication implants.*without implants.*knocking on pipes, singing and crying.*gently.*Project Cradle.*including keeping staff alive.*upon reading.*electronic signature.*unavailability is temporary/s,
    uk:/дев’яносто п’ять.*між приміщеннями припиняється.*двадцять другої до шостої.*решту часу — теж.*з імплантами зв’язку.*без імплантів.*стукіт по трубах, спів і плач.*дбайливо.*Колиска.*включно зі збереженням персоналу.*моменту прочитання.*Електронний підпис.*є тимчасовою/s,
    zh:/第九十五号.*各房间之间移动.*二十二点至次日六点.*其余时间也锁闭.*装有通信植入体.*未装植入体.*敲击管道、唱歌和哭泣.*轻柔.*摇篮项目.*包括维持员工的生命.*读到之时起生效.*电子签名.*状态是暂时的/s
  },
  kd_004:{
    ru:/семьдесят.*нижних уровнях.*недействительными.*до шестнадцати.*ближайшим подъёмом.*Зиминой.*не разрешается.*Письма будут доходить.*незапечатанной.*гул, сон о реке.*Колыбель.*только с разрешения.*семь утра.*опечатан.*Глобус я унесла.*Ланская/s,
    en:/seventy.*lower levels.*void.*under sixteen.*next lift up.*Zimina.*may not accompany.*letters will get through.*unsealed.*hum, a dream about the river.*Cradle.*only with permission.*seven this morning.*sealed.*I took the globe.*Lanskaya/s,
    uk:/сімдесят.*нижніх рівнях.*недійсними.*до шістнадцяти.*найближчим рейсом.*Зіміною.*не дозволено.*Листи доходитимуть.*незапечатаною.*гул, сон про річку.*Колиска.*лише з дозволу.*сьомій ранку.*опечатано.*Глобус я забрала.*Ланська/s,
    zh:/第七十号.*下方各级.*一律作废.*未满十六岁.*济米娜.*下一班上行电梯.*家长不得随行.*信会寄到的.*不得封口.*嗡鸣声、梦见河流.*摇篮.*须经安保主管许可.*早上七点.*封条.*地球仪.*兰斯卡娅/s
  },
  kd_005:{
    ru:/семьдесят четыре.*шестом зале.*наушниках.*вдвоём.*перемене тона.*ровный и низкий.*двоится.*работу прекратить.*не трогать.*отойти к двери.*три дня после.*озона.*норма.*мокрой земли — не норма.*записывать время.*Савельеву.*Орлова/s,
    en:/seventy-four.*Hall Six.*only in pairs.*hearing protectors.*pitch changes.*steady low.*splits in two.*stop work.*Do not touch.*back to the door.*three days after.*ozone.*normal.*wet earth is not.*record the time.*Savelyev.*Orlova/s,
    uk:/сімдесят чотири.*шостій залі.*навушниках.*вдвох.*змінюється тон.*рівний і низький.*двоїться.*роботу припинити.*не торкатися.*відійти до дверей.*три дні після.*озону.*норма.*мокрої землі — не норма.*записувати час.*Савельєва.*Орлова/s,
    zh:/第七十四号.*六号大厅.*防护耳罩.*两人同行.*音调变化.*低沉平稳.*分成了两个.*停工.*不要碰设备.*退到门边.*关停后又响了三天.*臭氧味是正常.*湿土味就不正常.*记下时间.*萨韦利耶夫.*奥尔洛娃/s
  },
  kd_006:{
    ru:/восемьдесят восемь.*в размере оклада.*Гриценко.*вторую смену.*на ощупь.*Кравец.*не гудят.*пощёлкивают.*Кречетовой.*слов у песни нет.*весь зал подпевал.*РУ-4.*первого уровня.*не начислять.*Шахматную доску.*вместо премии.*Ворожейкина/s,
    en:/eighty-eight.*Gritsenko.*basic salary.*second shift.*by touch.*Kravets.*no longer hum.*click softly.*Krechetova.*no words.*entire hall sang along.*RU-4.*Level One.*No bonus.*chessboard.*in lieu of a bonus.*Vorozheykina/s,
    uk:/вісімдесят вісім.*в розмірі окладу.*Гриценко.*другу зміну.*навпомацки.*Кравець.*не гудуть.*клацають.*Кречетової.*не має слів.*вся зала підспівувала.*РУ-4.*першого рівня.*не нараховувати.*Шахівницю.*замість премії.*Ворожейкіна/s,
    zh:/第八十八号.*格里岑科.*基本工资.*第二班.*肉饼.*克拉韦茨.*不再嗡嗡响.*咔哒.*克列切托娃.*没有歌词.*全场却都跟着唱.*RU-4.*第一级.*不发奖金.*国际象棋棋盘代替奖金.*沃罗热伊金娜/s
  },
  kd_001:{
    ru:/сорок один.*шесть тридцать.*три коротких.*не подаётся.*восьми до шестнадцати.*полуночи до восьми.*полчаса.*течение часа.*один длинный.*два длинных.*двадцати трёх до шести.*двадцати двух.*девяти до часу.*Хомякова/s,
    en:/forty-one.*half past six.*Three short.*not be repeated.*eight in the morning until four.*midnight until eight.*half an hour.*one hour.*One long ring.*two long rings.*eleven at night until six.*ten at night.*nine in the morning until one.*Khomyakov/s,
    uk:/сорок один.*шостій тридцять.*три короткі.*не повторюють.*восьмої до шістнадцятої.*півночі до восьмої.*пів години.*протягом години.*один довгий.*два довгі.*двадцять третьої до шостої.*двадцять другої.*дев’ятої до тринадцятої.*Хом’якова/s,
    zh:/第四十一号.*六点半.*三声短促的鸣响.*只发一次.*八点到十六点.*午夜到早上八点.*半小时.*一小时内.*一声长铃.*两声长铃.*二十三点到次日六点.*二十二点.*九点开放到十三点.*霍米亚科夫/s
  },
  kd_002:{
    ru:/пятьдесят семь.*Зелёный.*Приёмный шлюз.*Жилой сектор.*Синий.*Гидропонику.*Генетические.*Жёлтый.*Робототехнику.*Энергоблок.*Красный.*Криохранилище.*Оружейные.*Чёрный.*Омега.*один раз — проход разрешён.*дважды — пропуск не того цвета.*Молчит.*дежурному.*вдвойне/s,
    en:/fifty-seven.*Green.*Reception Airlock.*Residential Sector.*Blue.*Hydroponics.*Genetics.*Yellow.*Robotics.*Power Sector.*Red.*Cryostorage.*Weapons.*black Omega.*One beep.*may pass.*Two beeps.*wrong colour.*silent.*duty officer.*double the penalty/s,
    uk:/п’ятдесят сім.*Зелена.*Приймальний шлюз.*Житловий сектор.*Синя.*Гідропоніку.*Генетичні.*Жовта.*Робототехніку.*Енергоблок.*Червона.*Кріосховище.*Збройові.*Чорну.*Омега.*один раз — прохід дозволено.*двічі — перепустка не того кольору.*Мовчить.*чергового.*подвійне стягнення/s,
    zh:/第五十七号.*绿证.*接待气闸.*生活区.*蓝证.*水培区.*遗传实验室.*黄证.*机器人技术区.*动力区.*红证.*冷冻库.*武器实验室.*黑色的欧米伽.*响一声，准予通行.*响两声，通行证颜色不对.*没有响声.*值班员.*处分加倍/s
  },
  kd_003:{
    ru:/шестьдесят два.*только в пределах своего уровня.*пропуску лифта этого уровня.*гермошлюзы.*ключ-картам.*семь утра и в девятнадцать.*между этажами.*до одной минуты.*не дышать громко.*заново.*Лозовому/s,
    en:/sixty-two.*floors within its own level.*lift pass for that level.*keycards.*sealed airlocks.*seven in the morning and seven in the evening.*between floors.*up to one minute.*do not speak, move or breathe loudly.*starts again.*Lozovoy/s,
    uk:/шістдесят два.*лише в межах свого рівня.*перепусткою до ліфта цього рівня.*гермошлюзи.*ключ-картками.*сьомій ранку та о дев’ятнадцятій.*між поверхами.*до однієї хвилини.*не дихати голосно.*спочатку.*Лозового/s,
    zh:/第六十二号.*只在本级.*本级电梯通行证.*门卡.*密封气闸.*早上七点和晚上七点.*两层楼之间.*不超过一分钟.*勿说话、移动或大声呼吸.*从头清点.*洛佐沃伊/s
  },
  i_d07:{
    ru:/Коля со мной.*керном.*вниз.*накричал, потом обнял.*не растёт.*Три раза.*Ему отвечают.*ты меня не услышишь, а я тебя — да.*держать его за руку.*Не жди нас к ужину.*ждать не переставай/s,
    en:/Kolya’s with me.*core samples.*down.*shouted.*hugged.*he isn’t.*Three times.*Someone answers.*you won’t hear me, but I’ll hear you.*hold his hand.*supper.*don’t ever quite give up waiting/s,
    uk:/Коля зі мною.*керном.*униз.*накричав, потім обійняв.*не росте.*Тричі.*Йому відповідають.*ти мене не почуєш, а я тебе — так.*триматиму його за руку.*Не чекай нас на вечерю.*чекати не переставай/s,
    zh:/科利亚跟我在一起.*岩芯.*下来了.*吼.*抱住.*没长.*扯三下.*有人回应.*你听不见我，我却听得见你.*牵着他的手.*晚饭别等我们了.*别就这么不等了/s
  },
  i_d08:{
    ru:/Митя жив.*двадцать ноль-ноль.*Три коротких, три длинных, три коротких.*сверху вниз.*сорок лет.*три дня.*кружкой о камень.*сорок одну секунду.*Я его не звал.*Пока вы стучите, он отвечает/s,
    en:/Mitya is alive.*20:00.*Three short, three long, three short.*down through the rock from above.*forty years or three days.*mug against the stone.*forty-one seconds.*I didn’t call him.*As long as you knock, he answers/s,
    uk:/Митя живий.*двадцятій нуль-нуль.*Три короткі удари, три довгі, три короткі.*згори вниз.*сорок років.*три дні.*кухлем об камінь.*сорок одну секунду.*Я його не кликав.*Поки ви стукаєте, він відповідає/s,
    zh:/米佳还活着.*二十点整.*三短，三长，三短.*从上往下.*四十年.*三天.*拿杯子敲石头.*四十一秒.*我没叫他去.*只要您还在敲，他就会回答/s
  },
  i_d09:{
    ru:/носками к реке.*сорок.*ещё одна.*на подростка.*сорок лет.*вчера.*не поднимаются.*Обходить.*Это подпись.*шнурки заправлены внутрь.*не касаясь.*каждую смену/s,
    en:/toes towards the river.*Forty pairs.*one more.*teenager.*forty years ago.*yesterday.*cannot be lifted.*Go around them.*a signature.*laces tucked inside.*without touching them.*every shift/s,
    uk:/носками до річки.*сорок.*ще одна.*на підлітка.*сорок років.*учора.*не піднімаються.*Обходити.*Це підпис.*шнурки заправлені всередину.*не торкаючись.*кожної зміни/s,
    zh:/靴尖朝河.*四十双.*还有一双.*少年.*四十年.*昨天.*提不起来.*绕着走.*这是签名.*鞋带塞在里面.*没有碰到鞋.*每班/s
  },
  i_d10:{
    ru:/поливать с ложки.*не включать.*не заводить.*без нужды не звонить.*подожди.*не ронять.*не есть.*для посадки.*левые, — четырнадцать, правых нет.*шесть, одна поёт.*не запирается.*Не раньше/s,
    en:/Water it with a spoon.*Don’t switch it on.*Don’t wind it.*Don’t ring it unless.*‘wait’.*Don’t drop it.*Don’t eat it.*for planting.*fourteen left gardening gloves.*No right ones.*Six watering cans, one of them sings.*never locked.*Not before/s,
    uk:/поливати з ложки.*Не вмикати.*Не заводити.*Без потреби не дзвонити.*зачекай.*не впустити з рук.*Не їсти.*для посадки.*ліві, — чотирнадцять, правих немає.*шість, одна співає.*не замикають.*Не раніше/s,
    zh:/用勺子浇水.*不要打开.*别上发条.*没事别摇铃.*等等.*别摔.*不要吃.*留着种.*左手的十四只.*右手的一只也没有.*六把，其中一把会唱歌.*不上锁.*别提前拿/s
  },
  i_d01:{
    ru:/двадцать три сорок.*без сахара.*папку слева.*никого не пускать.*Пункт третий отменить.*от Ветрова.*Отмена не принята.*без рубильника.*Даже чайник/s,
    en:/23:40.*no sugar.*folder on the left.*Admit no one.*Revoke item three.*sent by Vetrov.*Revocation denied.*without an off switch.*Even the kettle/s,
    uk:/двадцять третій сорок.*без цукру.*теку ліворуч.*Нікого не впускати.*Пункт третій скасувати.*від Вєтрова.*Скасування не прийнято.*без рубильника.*Навіть чайник/s,
    zh:/二十三点四十分.*不加糖.*左边的文件夹.*谁也不许进来.*撤销第三条.*韦特罗夫.*不予受理.*没装断电开关.*连水壶也是/s
  },
  i_d02:{
    ru:/перекличку не прекращать.*двадцать ноль-ноль.*Сухову А. И.*своим голосом.*Это вы.*Берг Ф. М.*одно на всех.*Зотову Н. П.*пятнадцати лет.*держаться отца.*трижды.*Ответа нет.*Ответ есть.*Они поют.*Двадцать три сорок/s,
    en:/Keep calling the roll.*20:00.*A. I. Sukhov.*his own voice.*It’s you.*F. M. Berg.*share one.*N. P. Zotov.*fifteen.*close to his father.*three times.*No reply.*There is a reply.*They’re singing.*23:40/s,
    uk:/Переклички не припиняти.*двадцятій нуль-нуль.*Сухову А. І.*власним голосом.*Це ви.*Берг Ф. М.*одне на всіх.*Зотову М. П.*п’ятнадцяти років.*триматися батька.*Тричі.*Відповіді немає.*Відповідь є.*Вони співають.*Двадцять третя сорок/s,
    zh:/不得停止点名.*二十点整.*A. I. 苏霍夫.*自己的声音.*少的就是您.*F. M. 贝格.*共用一颗心.*十五岁.*N. P. 佐托夫.*跟紧父亲.*三遍.*没有回应.*有回应.*他们在唱歌.*二十三点四十分/s
  },
  i_d03:{
    ru:/сорок по списку, один сверх списка, пёс.*Сорок первый голос.*раньше, чем построили мост.*Возвращён.*сорок лет.*три дня.*Оба правы.*сгущёнка не кончается.*Смену сдал.*мох, сапоги у воды, тени.*как получится/s,
    en:/forty on the roster, one off the roster, a dog.*Forty-first voice.*before the bridge was built.*Brought back.*forty years.*three days.*Both are right.*condensed milk never runs out.*Handing over.*moss, boots by the water, shadows.*we’ll see/s,
    uk:/сорок за списком, один поза списком, пес.*Сорок перший голос.*раніше, ніж збудували міст.*повернули.*сорок років.*три дні.*Обоє мають рацію.*згущене молоко не закінчується.*Зміну здав.*мох, чоботи біля води, тіні.*як вийде/s,
    zh:/名单上四十人，名单外一人，狗一条.*第四十一个声音.*桥还没建好.*已带回.*四十年.*三天.*两人都对.*炼乳怎么也吃不完.*交班人.*苔藓，水边的靴子，影子.*到时候再说/s
  },
  i_d04:{
    ru:/Агния Лыкова.*сорок одна.*сорок семь.*ежечасно.*первое дерево не передаётся.*подрезать людей запрещается без крайней необходимости.*только вдали.*Кот не передаётся.*и так не уходят/s,
    en:/Agniya Lykova.*forty-one.*forty-seven.*hourly.*first tree is excluded.*must not prune humans unless absolutely necessary.*only well away.*cat is not being handed over.*aren’t leaving anyway/s,
    uk:/Агнія Ликова.*сорок одна.*сорок сім.*щогодини.*дерево не передається.*підрізати людей заборонено без крайньої потреби.*лише подалі.*Кіт не передається.*й так не йдуть/s,
    zh:/阿格妮娅·雷科娃.*四十一棵.*四十七个.*每小时.*第一棵树不移交.*除非万不得已，禁止园丁修剪人类.*只能离第一棵树远远的.*猫不移交.*没打算走/s
  },
  ri_d15:{
    ru:/следующих… не бояться.*За сутки.*вдвое.*Скелета нет.*Сердце одно.*ре миноре.*три вросшие алюминиевые.*Злобы в нём не найдено.*страх.*с кулак.*Голос Истока/s,
    en:/won’t be afraid.*twenty-four hours.*half its height.*No skeleton.*One large heart.*D minor.*Three small aluminium.*No malice found.*Fear found.*fist-sized.*Voice of the Wellspring/s,
    uk:/наступних… не боятися.*За добу.*вдвічі.*Скелета немає.*Серце одне.*ре мінорі.*три алюмінієві.*Злості в ньому не виявлено.*страх.*з кулак.*Голос Витоку/s,
    zh:/就不用怕了.*一昼夜.*一半高.*没有骨骼.*心脏一颗.*D 小调.*三块.*铝片.*没找到恶意.*恐惧.*拳头大.*源泉之声/s
  },
  ri_d16:{
    ru:/открытым затвором.*снимок пустой.*поющей стены.*не свет, а звук.*Тишина выходит чёрной.*дольше и громче.*дату проявки, а не съёмки.*не рвать и не прятать.*порванные сбываются порванными.*руки, кружки, колокольчики.*разговаривайте в углах/s,
    en:/shutter open.*Blank picture.*singing wall.*sound that exposes the film, not light.*Silence comes out black.*longest and loudest.*date the film was developed.*not the date the picture was taken.*Don’t tear up or hide.*torn ones come true torn.*hands, mugs, little bells.*talk in corners/s,
    uk:/відкритим затвором.*знімок порожній.*стіни, що співає.*не світло, а звук.*Тиша виходить чорною.*найдовше й найгучніше.*дату проявлення, а не зйомки.*не рвати й не ховати.*порвані справджуються порваними.*руки, кухлі, дзвіночки.*розмовляйте в кутках/s,
    zh:/打开快门.*一片空白.*会唱歌的墙.*是声音，不是光.*寂静拍出来是黑的.*最久、最响.*冲洗日期，别写拍摄日期.*不要撕，也不要藏.*撕破的.*应验时也是支离破碎的.*手、杯子、小铃铛.*角落里说说话/s
  },
  ri_d13:{
    ru:/Ломов Савелий.*полная пчела или пустая.*Погоды здесь нет.*на «ля».*не открывая рта.*гудят, а не звенят.*по одному в день.*за сон.*левой ногой.*не лечить/s,
    en:/Savely Lomov.*full or empty.*no weather here.*on A.*without opening his mouth.*hum instead of ringing.*one a day.*one sleep.*left foot.*no treatment/s,
    uk:/Савелій Ломов.*повна бджола чи порожня.*Погоди тут немає.*ноті «ля».*не розтуляючи рота.*гудуть, а не дзвенять.*по одному на день.*за один сон.*лівою ногою.*не лікувати/s,
    zh:/萨韦利·洛莫夫.*满的还是空的.*没有天气.*嘴都不用张.*音高是 A.*嗡嗡地叫，不响铃.*每天.*蜇一次.*睡一觉.*左脚.*不要治疗/s
  },
  ri_d14:{
    ru:/в двух местах.*шесть, исправны две.*КР-12.*четырёх лап.*на двух.*изнутри, вручную.*четыреста шагов.*Груз. Вниз. Груз. Вниз.*сорок одна секунда.*не принимать.*ближе к пульту.*Донесли/s,
    en:/two places.*Six legs, two in working order.*KR-12.*four legs.*on two legs.*manually from within.*four hundred steps.*Load. Down. Load. Down.*forty-one seconds.*Do not accept.*nearer the console.*Delivered/s,
    uk:/двох місцях.*шість, справні дві.*КР-12.*чотирьох лап.*на двох.*зсередини, вручну.*чотириста кроків.*Вантаж. Вниз. Вантаж. Вниз.*сорок одна секунда.*не приймати.*ближче до пульта.*Донесли/s,
    zh:/两个洞.*六条腿，两条完好.*KR-12.*四条腿.*靠两条腿.*内部手动.*四百步.*货物。向下。货物。向下.*四十一秒.*不予接修.*离控制台近些.*送到了/s
  },
  ri_d10:{
    ru:/Суббота, ночь.*сорок, ровный.*сердце одно.*вчетверо.*На меня не направлена.*Воскресенье.*за секунду до.*Понедельник, утро.*Трижды.*трижды.*не приказ.*пойдём туда.*пойдём вдвоём/s,
    en:/Saturday night.*forty, steady.*One heart.*four times.*Not at me.*Sunday.*a second before.*Monday morning.*Three times.*Three times.*no order.*let’s go there.*going together/s,
    uk:/Субота, ніч.*сорок, рівний.*Серце одне.*вчетверо.*На мене не спрямована.*Неділя.*за секунду до.*Понеділок, ранок.*Тричі.*тричі.*не наказ.*ходімо туди.*підемо вдвох/s,
    zh:/星期六，夜里.*四十，平稳.*心脏一颗.*四倍.*没冲着我.*星期日.*前一秒.*星期一，早晨.*三次.*三次.*并非.*咱们去那儿吧.*我们俩一起去/s
  },
  ri_d11:{
    ru:/не проводился ни разу.*до порога и нельзя после.*бастион не открывать.*не рубить.*Ирине Ветровой.*наклоном вправо.*без всякого наклона.*прорвавшим бумагу.*свежее/s,
    en:/never been attempted.*before crossing the threshold, but not after.*left sealed.*left standing.*Irina Vetrova.*slanting to the right.*perfectly upright.*tore the paper.*fresher/s,
    uk:/не проводили жодного разу.*до порога, а після — ні.*бастіон не відчиняти.*не рубати.*Ірині Вєтровій.*нахилом праворуч.*без жодного нахилу.*папір прорвано.*свіжіше/s,
    zh:/从未进行过.*跨过门槛之前.*跨过之后则不行.*不要打开堡垒.*请勿砍伐.*伊琳娜·韦特罗娃.*向右倾斜.*丝毫不斜.*划破了纸.*比第一个新/s
  },
  ri_d12:{
    ru:/Стерильность.*ведомый.*ведущий.*выйти из бастиона.*зал «Истока».*войти в Разлом.*не останавливаться.*Руку не отпускать.*номер один.*нагрудном кармане.*Фонарь не брать.*Оружие не брать.*вошли оба.*одна не войдёт.*Невозвращение.*Руку не отпускать/s,
    en:/Sterility.*follows.*leads.*Leave the bastion.*Wellspring hall.*enter the Rift.*Do not stop.*Do not let go.*number one.*breast pocket.*No torch.*No weapons.*both go in.*won’t go in alone.*failure to return.*Do not let go/s,
    uk:/Стерильність.*ведений.*ведучий.*Вийти з бастіону.*залу Витоку.*увійти в Розлом.*не зупинятися.*Руку не відпускати.*номер один.*нагрудній кишені.*Ліхтаря не брати.*Зброї не брати.*увійшли обоє.*сама не ввійде.*Неповернення.*Руку не відпускати/s,
    zh:/无菌协议.*跟随.*领路.*走出堡垒.*源泉大厅.*进入裂隙.*不要在门槛前停下.*别松手.*一号.*胸袋.*不带手电筒.*不带武器.*两人都进去了.*独自一人不会进去.*没回来本身就是结果.*别松手/s
  },
  ri_d07:{
    ru:/Двенадцатое октября.*кто не ответил.*«здесь».*не отправлять.*сорок лет подряд.*Тринадцатого не бывает.*Колени болят.*Пункт шестой исполнен/s,
    en:/12 October.*failed to answer.*‘Here’.*Don’t send it.*forty years running.*no such day as the thirteenth.*knees ache.*Item six carried out/s,
    uk:/Дванадцяте жовтня.*хто не відповів.*«Тут».*не надсилати.*сорок років поспіль.*Тринадцятого не буває.*Коліна болять.*Шостий пункт виконано/s,
    zh:/十月十二日.*谁没应声.*「到」.*不寄.*四十年.*哪有什么十三日.*膝盖疼.*第六项已执行/s
  },
  ri_d08:{
    ru:/Вереск.*стальной пол.*сутки.*шесть часов — ноль.*двадцать четыре, двадцать пять, двадцать шесть.*втором куплете.*не только вниз.*не стирать.*Отклонено/s,
    en:/Heather.*steel floor.*twenty-four hours.*six hours, zero.*twenty-four, twenty-five, twenty-six.*second verse.*don’t just grow downwards.*Do not erase.*Denied/s,
    uk:/Верес.*сталеву підлогу.*добу.*шість годин — нуль.*двадцять чотири, двадцять п’ять, двадцять шість.*другому куплеті.*не лише вниз.*не стирати.*Відхилено/s,
    zh:/石南.*钢地板.*一昼夜.*六个小时，零.*二十四，二十五，二十六.*第二段.*不光往下长.*不得抹去.*驳回/s
  },
  ri_d09:{
    ru:/вверх на шаг в неделю.*вниз на полметра в сутки.*шестую неделю.*ни на шаг.*на шесть шагов.*ноте «ре».*не слышен.*ежедневно.*сорок лет.*Полив разрешаю/s,
    en:/up one step a week.*downwards half a metre a day.*sixth week.*a single step.*six steps.*note D.*can’t hear it.*daily.*forty years.*Watering authorised/s,
    uk:/вгору на крок за тиждень.*вниз на пів метра за добу.*шостий тиждень.*ні на крок.*на шість кроків.*ноті «ре».*не чуєш.*щодня.*сорок років.*Полив дозволяю/s,
    zh:/每周向上挪一步.*每天向下长半米.*第六周.*一步也没挪.*六步.*音高是 D.*却听不见.*每天.*四十年.*准许浇水/s
  },
  ri_d04:{
    ru:/Масса: ноль.*на расстоянии ладони.*на высокой ноте.*Сердцебиение: шестьдесят.*сорок одну секунду.*Каша горячая/s,
    en:/Mass: zero.*a palm’s breadth.*on the high note.*Heartbeat: sixty.*forty-one seconds.*Porridge is hot/s,
    uk:/Маса: нуль.*на відстані долоні.*на високій ноті.*Серцебиття: шістдесят.*сорок одну секунду.*Каша гаряча/is,
    zh:/质量：零.*一掌宽.*在高音时.*心跳：六十.*四十一秒.*粥还热/s
  },
  ri_d05:{
    ru:/Двенадцатое октября, двадцать три сорок.*горошину.*Через четыре минуты.*Через сорок вечеров.*вишню.*сорок раз по сорок.*грецкий орех.*на один голос меньше/s,
    en:/12 October, 23:40.*size of a pea.*Four minutes later.*forty evenings.*a cherry.*forty times forty.*a walnut.*one answer fewer/s,
    uk:/Дванадцяте жовтня, 23:40.*горошину.*За чотири хвилини.*За сорок вечорів.*вишню.*сорок разів по сорок.*волоський горіх.*на один менше/s,
    zh:/十月十二日，23点40分.*豌豆大小.*四分钟后.*四十个傍晚.*樱桃大.*四十个四十.*核桃大.*总少一声/s
  },
  ri_d06:{
    ru:/Шёпот не оседает.*через сутки другим голосом.*Раздавленный — звучит в последний раз.*становится тяжелее.*На другие слова не отзывается/s,
    en:/whisper doesn’t settle.*a day later in another voice.*one last time.*grows heavier.*doesn’t respond to other words/is,
    uk:/Шепіт не осідає.*за добу повертається іншим голосом.*звучить востаннє.*стає важчою.*На інші слова не відгукується/s,
    zh:/低语不会落下来.*一天后用另一个嗓音回来.*响最后一遍.*变重.*其他词不应/s
  },
  ri_d01:{
    ru:/сорок человек.*пятница.*Пульс: шестьдесят.*через минуту.*У шестерых.*октавой ниже.*пятнадцати лет/s,
    en:/forty people.*Friday.*Pulse: sixty.*within a minute.*six members.*an octave lower.*fifteen/s,
    uk:/сорок людей.*п’ятниця.*Пульс: шістдесят.*за хвилину.*У шістьох.*на октаву нижче.*п’ятнадцять років/s,
    zh:/四十人.*星期五.*脉搏：全员六十.*一分钟后.*六人.*低一个八度.*十五岁/s
  },
  ri_d02:{
    ru:/двадцать ноль-ноль.*после последнего «здесь».*середины площадки.*Сорок лет спустя.*сорок голосов и лай/s,
    en:/20:00.*after the last ‘Here.’.*middle of the platform.*Forty years later.*Forty voices and a bark/s,
    uk:/20:00.*після останнього «тут».*середини помосту.*Сорок років потому.*сорок голосів і гавкіт/s,
    zh:/20点整.*最后一声「到」之后.*平台中央.*四十年后.*四十个声音，还有一声狗叫/s
  },
  ri_d03:{
    ru:/среда.*пятница.*двадцать ноль-ноль.*левом фланге.*сорок первый.*Тень кивнула.*В четверг.*не досчиталась одного/s,
    en:/Wednesday.*Friday.*20:00.*left flank.*forty-first.*shadow nodded.*Thursday.*one short/s,
    uk:/середа.*п’ятниця.*20:00.*лівому фланзі.*сорок перша.*Тінь кивнула.*У четвер.*недорахувалася одного/s,
    zh:/星期三.*星期五.*20点整.*左翼.*第四十一声.*影子点了点头.*星期四.*又少了一个/s
  },
  c_d10:{
    ru:/раз в сон.*если на ней висит ярлык.*каждые шесть минут.*водой.*Колыбельную петь не рекомендую.*замрите/s,
    en:/once per sleep.*has a tag.*every six minutes.*cold water.*don’t recommend lullabies.*hold still/s,
    uk:/раз на сон.*якщо на ній є бирка.*кожні шість хвилин.*холодну воду.*Колискової співати не раджу.*завмріть/s,
    zh:/每一觉.*挂了牌.*每六分钟.*凉水.*不建议唱摇篮曲.*请别动/s
  },
  c_d11:{
    ru:/завис опылитель.*щёлкает сеятель.*к стене.*через шесть минут.*назовите своё имя вслух.*Прочтите пальцами/s,
    en:/pollinator hovers.*stand still.*seeder clicking.*move to the wall.*in six minutes.*say your name aloud.*Read it with your fingers/s,
    uk:/завис запилювач.*стійте спокійно.*клацає сівальник.*відійдіть до стіни.*через шість хвилин.*назвіть своє ім’я вголос.*Прочитайте пальцями/s,
    zh:/授粉机.*别动.*播种机.*往墙边.*六分钟后.*大声报自己的名字.*用手指读读/s
  },
  c_d12:{
    ru:/прочтёшь его пальчиками.*чтобы там не было темно.*сто раз.*рыжий кот.*на минутку.*вне зоны доставки/s,
    en:/read it with your little fingers.*it won’t be dark there.*a hundred times.*ginger cat.*for a minute.*outside delivery area/s,
    uk:/прочитаєш його пальчиками.*щоб там не було темно.*сто разів.*рудий кіт.*на хвилинку.*за межами зони доставки/s,
    zh:/用小手摸着读.*那儿就不黑了.*一百遍.*橘猫.*淋一分钟.*不在投递范围/s
  },
  c_d13:{
    ru:/пятого класса без защиты слуха.*номер семь.*через складку.*дважды просило.*Дважды отказал.*Сон двадцать шестой/s,
    en:/Class Five armour without hearing protection.*Subject Seven.*through the Fold.*asked for it twice.*refused twice.*Twenty-sixth sleep/s,
    uk:/п’ятого класу без захисту слуху.*номер сім.*через складку.*двічі просило.*Двічі відмовив.*Двадцять шостий сон/s,
    zh:/五级护甲，没有听力防护.*七号受试者.*穿过褶层.*两次要求.*两次都拒绝.*第二十六觉/s
  },
  c_d07:{
    ru:/Ключи поселенца — сорок.*Очки — три пары.*«потому что».*ключ на четырнадцать.*каждые шесть минут/s,
    en:/Settlers’ keys: forty.*Spectacles: three pairs.*‘because’.*Fourteen-millimetre spanner.*every six minutes/s,
    uk:/Ключі поселенців — сорок.*Окуляри — три пари.*«тому що».*ключ на чотирнадцять.*кожні шість хвилин/s,
    zh:/钥匙四十把.*眼镜三副.*“因为”.*十四毫米扳手.*每六分钟/s
  },
  c_d08:{
    ru:/около трёх десятков.*на полтона ниже.*позже на полпесни.*языком не щёлкать.*в такт нашим шагам/s,
    en:/some thirty.*a semitone lower.*half a song later.*Do not click your tongue.*in time with our footsteps/s,
    uk:/близько трьох десятків.*на пів тону нижче.*на пів пісні пізніше.*Язиком не клацати.*в такт нашим крокам/s,
    zh:/约三十只.*降了半音.*晚醒半首歌.*不要咂舌.*脚步的拍子/s
  },
  c_d09:{
    ru:/Сон двадцать третий.*старший слева.*урчит ниже всех.*двадцать первый.*ровно полпесни.*двадцать второй.*по кусочку каждому.*четвёртого.*трижды/s,
    en:/Twenty-third sleep.*eldest on the left.*lowest purr.*twenty-first.*exactly half a song.*twenty-second.*one piece each.*a fourth.*three times/s,
    uk:/Двадцять третій сон.*Найстарший ліворуч.*муркоче найнижче.*Двадцять першого.*рівно пів пісні.*Двадцять другого.*по шматочку кожному.*четвертого.*тричі/s,
    zh:/第二十三觉.*最年长的坐在左边.*咕噜声最低.*第二十一觉.*整整半首歌.*第二十二觉.*每只一小块.*第四只.*三次/s
  },
  c_d04:{
    ru:/Сон двадцать второй.*Присутствовали: сорок.*щеколды оставить.*тридцатью девятью.*Не обсуждался.*сколько сейчас наверху/s,
    en:/Twenty-second sleep.*Present: forty.*keep the latches.*thirty-nine votes.*Not discussed.*what time it is up above/s,
    uk:/Двадцять другий сон.*Присутні: сорок.*клямки залишити.*тридцятьма дев’ятьма.*Не обговорювали.*котра зараз година нагорі/s,
    zh:/第二十二觉.*到会四十人.*保留门闩.*三十九票.*未讨论.*上面现在几点/s
  },
  c_d05:{
    ru:/Сон без номера.*отвечать всегда.*Ступина — хлебом, Ершов — стуком, Шевчук — перекличкой.*сорок первая улица.*«Седьмая».*Не называть.*втрое/s,
    en:/Unnumbered sleep.*always answer a knock.*Stupina with bread, Yershov by knocking, Shevchuk by calling the roll.*forty-first street.*Seventh Street.*Do not name it.*three times/s,
    uk:/Сон без номера.*відповідати на стук завжди.*Ступіна — хлібом, Єршов — стуком, Шевчук — перекличкою.*сорок перша вулиця.*«Сьома».*Не називати.*втричі/s,
    zh:/没编号.*听见敲墙一定要应.*斯图皮娜用面包，叶尔绍夫用敲门声，舍夫丘克用点名.*第四十一条街.*第七街.*不要起名.*三倍/s
  },
  c_d06:{
    ru:/Соль звонкая — шесть мешков.*Соль глухая — мешок.*девять мешков.*две кадки.*раз в десять снов.*двенадцать.*три запасных.*сорок одно.*сорок пятого размера.*Фонари — ноль.*Часы — ноль/s,
    en:/Ringing salt: six sacks.*Dull salt: one sack.*nine sacks.*two tubs.*every ten sleeps.*twelve rolls.*three spares.*forty-one.*size forty-five.*Lanterns: none.*Clocks: none/s,
    uk:/Дзвінка сіль — шість мішків.*Глуха сіль — мішок.*дев’ять мішків.*дві діжки.*раз на десять снів.*дванадцять.*три запасних.*сорок одна.*сорок п’ятого розміру.*Ліхтарі — нуль.*Годинники — нуль/s,
    zh:/响盐六袋.*闷盐一袋.*面粉九袋.*蜂蜜两桶.*每十觉.*十二卷.*另备三把.*毯子四十一条.*四十五码.*灯零盏.*钟零座/s
  },
  c_d01:{
    ru:/Сон первый.*сорок человек.*Сон первый.*частоте.*«приём».*Сон второй.*на палец.*Сон третий.*называть себя вслух.*Сон пятый.*номер шесть/s,
    en:/First sleep.*forty people.*First sleep.*frequency.*‘Over’.*Second sleep.*a finger’s width.*Third sleep.*say your name aloud.*Fifth sleep.*number six/s,
    uk:/Перший сон.*сорок людей.*Перший сон.*частоті.*«прийом».*Другий сон.*на палець.*Третій сон.*вголос називати своє ім’я.*П’ятий сон.*номер шість/s,
    zh:/第一觉.*四十人.*第一觉.*频率.*请回答.*第二觉.*一指.*第三觉.*大声说出自己的名字.*第五觉.*六号/s
  },
  c_d02:{
    ru:/раз в сон.*все сорок.*ведро на дом.*«Кварк».*песню не подхватывать.*из сорока.*Ворон и Шмель.*у Поводка.*громче остальных/s,
    en:/once per sleep.*all forty.*one bucket per house.*Quark.*Do not join in the song.*any of the forty.*Raven and Bumblebee.*the Leash.*louder than the rest/s,
    uk:/раз на сон.*усі сорок.*відро на хату.*«Кварк».*пісні не підхоплювати.*із сорока.*Ворон і Джміль.*біля Повідка.*голосніше за решту/s,
    zh:/每觉.*四十块.*每家一桶.*夸克.*不要跟着唱.*四十个人里.*渡鸦和熊蜂.*牵绳.*比别的名字念得响/s
  },
  c_d03:{
    ru:/верхушке крана у шлюза.*Ключ-карта.*маячок слышно с земли.*третий сон.*Шесть щелчков — пауза, шесть — пауза/s,
    en:/atop the crane by the airlock.*keycard.*beacon from the ground.*three sleeps.*Six clicks, a pause; six clicks, a pause/s,
    uk:/верхівці крана біля шлюзу.*Ключ-картка.*маячок чути із землі.*третій сон.*Шість клацань — пауза, шість — пауза/s,
    zh:/气闸旁那架起重机顶上.*门卡.*地面就能听见信标.*三觉.*六声，停一下；再六声，再停一下/s
  }
};
for (const [id,fixture] of [["ro_d05","docs"],["rc_c01","cage"],...Object.keys(staticDocClues).map(id=>[id,"docs"])]){
  const q=L.LIB.items.find(record=>record.id===id), state={["lib_"+fixture]:[id],memo:0};
  let panel,menu,xp=0;
  L.agen={eraOf:()=>q.era};
  L.ui={menu(t,items){menu=items;},note(t,x){panel={t,x};}};
  L.game={G:{L:49,notes:{},noteList:[],stats:{},codes:{}},CUR:{fl:{objs:[],doors:[],rooms:[]},fs:{}},advanceTime(){},gainXP(n){xp+=n;},objState(){return state;},placeName(){return "Test";}};
  const open=()=>{L.library.act({id:"archive-test"},{}, "lib",{lib:fixture});menu[1].fn();};
  L.settings.language="ru";
  open();
  assert.ok(panel.x.startsWith(q.a+". "));
  assert.equal(L.game.G.noteList.length,1);
  const src=JSON.parse(JSON.stringify(L.game.G.noteList[0].src));
  const originalXP=xp;
  L.game.G=JSON.parse(JSON.stringify(L.game.G));
  const archive=()=>{const raw=L.library.noteText(src);return L.library.readingDisplay(src,raw)??raw;};
  for(const lang of ["en","uk","zh","ru"]){
    L.settings.language=lang;
    open();
    const entry=archive(), body=L.i18n.text(q.x);
    assert.ok(entry.x.startsWith(lang==="ru"?body.replaceAll("\n\n"," "):body));
    assert.ok(panel.t.includes(L.i18n.text(q.t)));
    assert.ok(entry.a===L.i18n.text(q.a) && panel.x.includes(entry.a));
    if(staticDocClues[id]) {
      checkArchiveFields(q, lang);
      assert.match(entry.x,staticDocClues[id][lang]);
      if(lang!=="ru") assert.equal(entry.x.split("\n\n").length,q.x.split("\n\n").length);
      if(lang==="en"||lang==="zh") assert.doesNotMatch(entry.t+entry.a+entry.x,/\p{Script=Cyrillic}/u);
    }
    if(q.hid){
      const secret=L.i18n.text(q.hid);
      assert.ok(!entry.x.includes(secret) && !panel.x.includes(secret));
      assert.equal(L.library.hiddenDocs().length,1);
    }
  }
  if(q.hid){
    const revealed=L.library.reveal(id);
    assert.equal(revealed.x,q.hid);
    L.game.G=JSON.parse(JSON.stringify(L.game.G));
    for(const lang of ["en","uk","zh","ru"]){
      L.settings.language=lang;
      open();
      assert.ok(archive().x.endsWith(L.i18n.text(q.hid)));
      if(id==="ri_d01") assert.match(archive().x,{
        ru:/трое в первую неделю.*четвёртая.*одно сердце на всех/s,
        en:/Three refused in the first week.*I was fourth.*one heart for all of us/s,
        uk:/троє першого тижня.*я четверта.*одне серце на всіх/s,
        zh:/第一周有三人拒绝.*我是第四个.*全班共用的一颗心/s
      }[lang]);

      assert.ok(panel.x.endsWith(L.i18n.text(q.hid)));
      if(id==="ri_d15") assert.match(archive().x,{
        ru:/Не для протокола.*Лаптевой.*Свирелька.*Сверчок.*Сопелка.*три года.*в опись не внёс.*наверху, у лифта.*не был злым.*боялся громкого/s,
        en:/Off the record.*Lapteva.*Little Flute.*Cricket.*Little Pipe.*three years.*left them out of the inventory.*up by the lift.*wasn’t vicious.*loud noises frightened him/s,
        uk:/Не для протоколу.*Лаптєвої.*Свирілька.*Цвіркун.*Сопілка.*три роки.*до опису не вніс.*нагорі, біля ліфта.*не був злим.*боявся гучних звуків/s,
        zh:/不进记录.*拉普捷娃.*小笛子.*蟋蟀.*小箫.*三年.*没列进清单.*在上面.*电梯旁.*他不坏.*怕响声太大/s
      }[lang]);

      if(id==="ri_d11") assert.match(archive().x,{
        ru:/Ира, если ты это проявишь.*Вторую подпись я не ставил.*её рукой.*она моей.*никто не спрашивал.*«испытуемый».*«кто-то».*первое согласие.*хуже любого отказа/s,
        en:/Ira, if you.*didn’t sign a second time.*her hand.*with mine.*Nobody ever asked.*‘subject’.*‘someone’.*first time in her life.*worse than any refusal/s,
        uk:/Іро, якщо ти це проявиш.*Другого підпису я не ставив.*її рукою.*вона моєю.*ніхто не питав.*«піддослідний».*«хтось».*перша згода.*гірше за будь-яку відмову/s,
        zh:/伊拉，要是你.*第二个签名不是我写的.*她的手.*我的手.*没人问过.*「受试者」.*「某个人」.*头一次表示同意.*比任何拒绝都糟/s
      }[lang]);

      if(id==="ri_d06") assert.match(archive().x,{
        ru:/Это не вещество, а память.*Заглушка.*сорок голосов/s,
        en:/It isn’t a substance.*It’s memory.*Stopper.*forty voices/s,
        uk:/Це не речовина, а пам’ять.*Заглушка.*сорок голосів/s,
        zh:/这不是物质，是记忆.*封堵器.*四十个嗓音/s
      }[lang]);

      assert.equal(L.library.hiddenDocs().length,0);
    }
  }
  assert.equal(xp,originalXP);
  assert.equal(L.game.G.noteList.length,1);
}
console.log("OK: static archive documents and vivarium card, localized display after reload and reveal without duplicate credit");

load("js/annex_gen.js");
for(const f of [false,true]){
  const id="c_d16", q=L.LIB.items.find(record=>record.id===id), tm=f?1442:307;
  const savedContext={a:[10,f?"лаборант":"инженер",f?1:0], t:[20,"врач",0],s:[30,"оператор",0],tm,e:"C"};
  const state={lib_docs:[id],memo:0,libc:{[id]:savedContext}};
  const au=f?{first:"Анна",fio:"Анна Петровна Белова",sign:"А. Белова",f}:{first:"Борис",fio:"Борис Иванович Аксёнов",sign:"Б. Аксёнов",f};
  L.agen.personByG=(seed,g,post,era)=>{
    assert.equal(seed,99);assert.equal(era,"C");
    return g===10?{...au,post}:g===20?{io:"Роман Юрьевич",post}:{post};
  };
  let panel,menu,xp=0;
  L.ui={menu(t,items){menu=items;},note(t,x){panel={t,x};}};
  L.game={G:{seed:99,L:29,notes:{},noteList:[],stats:{},codes:{}},CUR:{key:"bathing",fl:{objs:[],doors:[],rooms:[]},fs:{}},advanceTime(){},gainXP(n){xp+=n;},objState(){return state;},placeName(){return "Test";}};
  const open=()=>{L.library.act({id:"bath-doc"},{}, "lib",{lib:"docs"});menu[1].fn();};
  L.settings.language="ru";
  open();
  assert.match(panel.x,f?/ноль ровно.*зашла.*третьей.*Пострадавшая расписалась сама/s:/пять ноль пять.*зашёл.*третьим.*Пострадавший расписался сам/s);
  assert.equal(xp,3);
  L.game.G=JSON.parse(JSON.stringify(L.game.G));
  const src=L.game.G.noteList[0].src;
  assert.deepEqual(src.c,savedContext);
  const doc=L.library.noteText(src);
  state.libc={};
  // The archive must not depend on the original room, including its cached context.
  for(const lang of ["en","uk","zh"]){
    L.settings.language=lang;
    const entry=L.library.readingDisplay(src,doc);
    assert.equal(entry.x.split("\n\n").length,5);
    assert.ok(entry.x.includes(f?"00:00":"05:05"));
    assert.doesNotMatch(entry.x,/\{|\[|\bau\b/);
    if(lang!=="uk") assert.doesNotMatch(entry.x,/\p{Script=Cyrillic}/u);
    if(lang==="en") {
      assert.match(entry.x,f?/Anna Petrovna Belova, lab assistant.*herself.*A\. Belova/s:/Boris Ivanovich Aksyonov, engineer.*himself.*B\. Aksyonov/s);
      assert.match(entry.x,/third person.*longer than one song.*other two.*Roman Yuryevich.*first half of a song.*A minute later.*no more than three.*no longer than one song/s);
    } else if(lang==="uk"){
      assert.match(entry.x,f?/лаборантка.*зайшла.*третьою.*розписалася сама/s:/інженер.*зайшов.*третім.*розписався сам/s);
      assert.match(entry.x,/довше за одну пісню.*Двоє інших.*перші пів пісні.*за хвилину.*не більше трьох.*не довше за одну пісню/s);
    } else {
      assert.match(entry.x,f?/实验员.*她没有应声/s:/工程师.*他没有应声/s);
      assert.match(entry.x,/第三个.*超过了一首歌.*另两个人.*半首歌.*过了一分钟.*最多三人.*不超过一首歌/s);
    }
    state.libc={[id]:src.c};
    open();
    assert.ok(panel.x.endsWith(entry.x));
    assert.ok(menu[1].label.includes(entry.t));
    assert.deepEqual(src.c,savedContext);
    state.libc={};
  }
  assert.equal(xp,3);
  assert.equal(L.game.G.noteList.length,1);
  L.settings.language="ru";
  assert.equal(L.library.readingDisplay(src,doc),null);
}
console.log("OK: generated bathing report in four languages; saved identity, gender, timing, clues and one-time XP");

const residentAndPatient = {
  c_d14:{
    ru:/одной строкой.*дважды.*«я дома».*сорок раз.*триаду только из миски/s,
    en:/single line.*twice on the wall to say ‘I’m home’.*forty times.*Triad only from a bowl/s,
    uk:/в одному рядку.*двічі.*«я вдома».*сорок разів.*тріаду лише з миски/s,
    zh:/记在同一行.*敲墙两下，意思是“我在家”.*四十下.*只用碗喂三联体/s
  },
  c_d15:{
    ru:/левой ладони.*без маски.*мокрым хлебом и вишней.*у своей стены.*через три сна/s,
    en:/left palm.*without a mask.*wet bread and cherries.*own wall.*after three sleeps/s,
    uk:/лівої долоні.*без маски.*мокрим хлібом і вишнею.*своєї стіни.*через три сни/s,
    zh:/左手掌.*没戴面罩.*湿面包和樱桃.*自家墙边.*三觉后复诊/s
  }
};
for (const [id,cues] of Object.entries(residentAndPatient)) for(const f of [false,true]){
  const savedContext={a:[110,"кладовщик",f?1:0], t:[120,"врач",0],s:[130,"оператор",0],rn:"Кладовая",n1:22,e:"C"};
  const state={lib_docs:[id],memo:0,libc:{[id]:savedContext}};
  const au=f?{first:"Вера",fio:"Вера Ивановна Макарова",sign:"В. Макарова",spouse:"Антон",kid:"Глеб",kidF:false,f}:{first:"Павел",fio:"Павел Иванович Макаров",sign:"П. Макаров",spouse:"Анна",kid:"Маша",kidF:true,f};
  L.agen.personByG=(seed,g,post,era)=>{
    assert.equal(seed,77);assert.equal(era,"C");
    return g===110?{...au,post}:g===130?{fio:"Матвей Кедров",post}:{post};
  };
  let panel,menu,xp=0;
  L.ui={menu(t,items){menu=items;},note(t,x){panel={t,x};}};
  L.game={G:{seed:77,L:29,notes:{},noteList:[],stats:{},codes:{}},CUR:{key:id,fl:{objs:[],doors:[],rooms:[]},fs:{}},advanceTime(){},gainXP(n){xp+=n;},objState(){return state;},placeName(){return "Test";}};
  const open=lang=>{L.settings.language=lang;L.library.act({id},{}, "lib",{lib:"docs"});menu[1].fn();};
  open("ru");assert.match(panel.x,cues.ru);
  L.game.G=JSON.parse(JSON.stringify(L.game.G));
  const src=L.game.G.noteList[0].src, raw=L.library.noteText(src);
  for (const lang of ["en","uk","zh","ru"]){
    state.libc={};
    L.settings.language=lang;
    const entry=L.library.readingDisplay(src,raw)??raw;
    assert.match(entry.x,cues[lang]);
    if(lang!=="ru") assert.equal(entry.x.split("\n\n").length,7);
    if(lang==="en"||lang==="zh") assert.doesNotMatch(entry.x,/\p{Script=Cyrillic}/u);
    assert.doesNotMatch(entry.x,/\{|\[/);
    if(id==="c_d14"&&lang==="en") assert.match(entry.x,f?/Supply closet.*husband Anton, son Gleb/s:/Supply closet.*wife Anna, daughter Masha/s);
    if(id==="c_d14"&&lang==="uk") assert.match(entry.x,f?/комірниця.*Комора.*чоловік Антон, син Гліб.*проспала/s:/комірник.*Комора.*дружина Анна, донька Маша.*проспав/s);
    if(id==="c_d15"&&lang==="uk") assert.match(entry.x,f?/Пацієнтка.*бадьора.*намагалася.*Ходила/s:/Пацієнт.*бадьорий.*намагався.*Ходив/s);
    if(id==="c_d14"&&lang==="zh") assert.match(entry.x,f?/储藏室.*丈夫Anton，儿子Gleb/s:/储藏室.*妻子Anna，女儿Masha/s);
    state.libc={[id]:src.c};
    open(lang);
    assert.ok(panel.x.endsWith(entry.x));
    assert.ok(menu[1].label.includes(entry.t));
    assert.deepEqual(src.c,savedContext);
  }
  assert.equal(xp,3);
  assert.equal(L.game.G.noteList.length,1);
}
console.log("OK: generated Cradle resident and infirmary records preserve family, private knocks and follow-up after reload");

// Use the game's seed and person generator for both sides of the handover.
// Reconstruct from saved references even after discarding the room's local cache.
load("js/data.js");
load("js/world.js");
load("js/annex_gen.js");
const gardenCues = {
  i_d05: {
    ru:/четверо.*кот — частично.*снизу.*раз в девяносто секунд.*не пугать.*номер 37.*третьи сутки.*подожди.*обходить.*площадь не называть.*со старшими и вдвоём.*Кот ушёл/s,
    en:/four.*cat: in part.*below.*once every ninety seconds.*Don’t frighten.*Room 37.*third day.*‘wait’.*walk around.*leave the square unnamed.*older ones and in pairs.*cat left/s,
    uk:/четверо.*Кіт — частково.*знизу.*раз на дев’яносто секунд.*не лякати.*номер 37.*третю добу.*зачекай.*обходити.*площу не називати.*зі старшими й удвох.*Кіт пішов/s,
    zh:/四位.*猫，部分出席.*下方.*每九十秒一下.*别拿敲击声.*37号房间.*等等.*第三天.*绕着走.*广场暂不命名.*年长.*两人一组.*猫提前离场/s
  },
  i_d06: {
    ru:/прививку.*света не видел ни разу.*по шагам.*номер 37.*не запирают.*трижды.*шишкой — однажды.*поливает дважды.*у черты — вдвоём/s,
    en:/grafting.*never seen light.*footsteps.*room 37.*never lock.*three times.*once by a pine cone.*Waters twice.*at the line, in pairs/s,
    uk:/щеплення.*жодного разу не бачив світла.*за кроками.*номер 37.*не замикають.*три попередження.*одне — від шишки.*поливає двічі.*біля межі — удвох/s,
    zh:/嫁接.*从没见过光.*脚步.*37号房间.*从不上锁.*三次.*松果警告过一次.*浇两次水.*界线旁.*两人一组/s
  }
};
for (const [id,cues] of Object.entries(gardenCues)) for (const offset of [0,1,3,4]) {
  const g = L.floorNo(84,3)*512;
  const a = L.agen.personByG(77,g+offset,"оператор","I");
  const c = {a:[a.g,a.post,+a.f],t:[g+(a.f?1:0),"врач",+!a.f],s:[g+2,"техник",1],n1:37,e:"I"};
  const state = {lib_docs:[id],memo:0,libc:{[id]:c}};
  let panel, menu, xp=0;
  L.ui={menu(t,items){menu=items;},note(t,x){panel={t,x};}};
  L.game={G:{seed:77,L:84,F:3,notes:{},noteList:[],stats:{},codes:{}},CUR:{key:id,fl:{objs:[],doors:[],rooms:[]},fs:{}},
    advanceTime(){},gainXP(n){xp+=n;},objState(){return state;},placeName(){return "Test";}};
  const open=()=>{L.library.act({id},{}, "lib",{lib:"docs"});menu[1].fn();};
  L.settings.language="ru";
  open();
  assert.match(panel.x,cues.ru);
  const initial=panel.x;
  L.game.G=JSON.parse(JSON.stringify(L.game.G));
  const src=L.game.G.noteList[0].src;
  for(const lang of ["uk","zh","en","ru"]){
    L.settings.language=lang;
    state.libc={};
    const raw=L.library.noteText(src), entry=L.library.readingDisplay(src,raw)??raw;
    assert.match(entry.x,cues[lang]);
    assert.doesNotMatch(entry.x,/\{|\[|undefined|null/);
    if(lang!=="ru") {
      assert.equal(entry.x.split("\n\n").length,id==="i_d05"?5:4);
      const record=L.LIB.items.find(q=>q.id===id);
      assert.notEqual(entry.t,record.t);
      assert.notEqual(entry.a,record.a);
    }
    if(lang==="uk"){
      assert.doesNotMatch(entry.x,/[ыэёъ]/iu);
      assert.match(entry.x,a.f?/операторка/:/оператор(?!ка)/);
      assert.ok(entry.x.includes(a.kidF?"донька":"син"));
      if(offset===0) assert.match(entry.x,/Дар’я Миколаївна Ткаченко/);
      if(offset===1) assert.match(entry.x,/Олександр Костянтинович Кругликов/);
      if(id==="i_d05"){
        assert.match(entry.x,a.f?/доповіла.*Секретар записав/s:/доповів.*Секретарка записала/s);
        assert.match(entry.x,/Олеся Георгіївна Левашова/);
      } else {
        assert.match(entry.x,a.f?/Прийшла.*сама.*чоловік.*надійна.*склав О. Кругликов, лікар.*ознайомлена/s:/Прийшов.*сам.*дружина.*надійний.*склала Д. Ткаченко, лікарка.*ознайомлений/s);
        if(offset===1) assert.ok(entry.x.endsWith("О. Кругликов."));
        if(offset===3) assert.ok(entry.x.endsWith("О. Кречетова."));
      }
    }
    if(lang==="en"||lang==="zh"){
      assert.doesNotMatch(entry.t+entry.a+entry.x,/\p{Script=Cyrillic}/u);
      assert.ok(entry.x.includes(lang==="en"?(a.kidF?"daughter":"son"):(a.kidF?"女儿":"儿子")));
      if(id==="i_d06") assert.ok(entry.x.includes(lang==="en"?(a.f?"husband":"wife"):(a.f?"丈夫":"妻子")));
    }
    state.libc={[id]:src.c};
    open();
    assert.ok(panel.x.endsWith(entry.x));
    if(lang==="ru") assert.equal(panel.x,initial);
    assert.deepEqual(src.c,c);
  }
  assert.equal(xp,3);
  assert.equal(L.game.G.noteList.length,1);
}
console.log("OK: garden minutes and references, seeded names, signatures, family roles, room and duty rules after reload");
