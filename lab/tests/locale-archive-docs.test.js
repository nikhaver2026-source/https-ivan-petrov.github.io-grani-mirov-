"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const L={settings:{language:"ru"}},ctx=vm.createContext({window:{LAB:L},LAB:L});
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
function load(f){vm.runInContext(read(f),ctx,{filename:f});}
load("js/texts.js");
load("js/library_texts.js");
for(const [,f] of read("index.html").matchAll(/src="(js\/locale[^"]+\.js)"/g))load(f);
load("js/library.js");

function checkArchiveFields(q, lang) {
  if (lang === "ru" || !/^(?:(?:rka|rkb|rc|ri|i|o|m|p)_d|kd_)/.test(q.id)) return;
  for (const key of ["t", "a", "x", "hid"]) {
    if (!q[key]) continue;
    const label = q.id + " " + lang + " " + key;
    const value = L.i18n.text(q[key]);
    assert.ok(value.trim(), label);
    if (q.id==="rkb_d05" && key==="a" && lang==="uk") {
      assert.ok(L.i18n.hasExact(q.a),label);
      assert.equal(value,"ОКО",label);
    } else assert.notEqual(value, q[key], label);
    assert.doesNotMatch(value, /[\uFFFD\u200B\uFEFF]/u, label);
    if (lang === "uk") assert.doesNotMatch(value, /[ыэёъ]/iu, label);
    else assert.doesNotMatch(value, /\p{Script=Cyrillic}/u, label);
    if (lang === "zh") assert.match(value, /\p{Script=Han}/u, label);
  }
}
// The warden, inventory, reflection and exhibit refer to the same block.
// Keep the Russian ID in saved sources, with one spelling per display language.
const blockFields=[L.NOTES_L[2][0].x];
for(const id of ["kd_051","o_d06","o_e01"]){
  const record=L.LIB.items.find(q=>q.id===id);
  blockFields.push(record.x);
  if(id==="kd_051") blockFields.push(record.t);
}
for(const lang of ["ru","en","uk","zh"]){
  L.settings.language=lang;
  if(lang==="uk") assert.match(L.i18n.text(L.LIB.items.find(q=>q.id==="o_e01").x),/о третій ночі.*за хвилину.*двічі/s);
  if(lang==="zh") assert.equal(L.i18n.text(L.NOTES_L[2][0].t),"管理员的便条");
  for(const field of blockFields){
    assert.ok(field.includes("2-Ж"));
    const translated=L.i18n.text(field);
    assert.ok(translated.includes(lang==="en"||lang==="zh"?"2-Zh":"2-Ж"));
    if(lang==="zh"||lang==="en") assert.doesNotMatch(translated,/\p{Script=Cyrillic}/u);
  }
}
L.settings.language="ru";
// The diary quotes both hearings and the meal rule. Compare the actual display text.
const mokhovDiary=L.LIB.items.find(q=>q.id==="m_y01");
for(const [lang,phrases] of Object.entries({
  ru:["приятного аппетита","петь тише","Нельзя похитить своё","РУ-17","с сочувствием","вторую метлу"],
  en:["Enjoy your meal","sing more quietly","You cannot steal what’s yours","RU-17","with sympathy","second broom"],
  uk:["смачного","співати тихіше","Не можна вкрасти своє","РУ-17","зі співчуттям","другу мітлу"],
  zh:["请慢用","唱轻一点","自己的东西，怎么能算偷？","RU-17","富有同情心的审议","第二把扫帚"]
})){
  L.settings.language=lang;
  const links=[["m_d02",0],["m_d03",3],["m_d04",1],["m_d03",4],["m_d12",5],["m_d12",5]];
  const subject=L.i18n.text(mokhovDiary.a).split(/[,，]/)[0];
  for(const id of ["m_d04","m_d11"]){
    const record=L.LIB.items.find(q=>q.id===id);
    assert.ok(L.i18n.text(record.x).includes(subject),id+" "+lang);
  }
  links.forEach(([id,page],i)=>{
    const cue=phrases[i].toLowerCase();
    const record=L.LIB.items.find(q=>q.id===id);
    for(const line of [record.x,mokhovDiary.pages[page]])
      assert.ok(L.i18n.text(line).toLowerCase().includes(cue),id+" "+lang+" "+cue);
  });
}
L.settings.language="ru";
// Compare the mail route with the bulletin, and the stamper’s wording with the petition.
for(const [lang,section,reply] of [
  ["ru","Что держала река","Рассмотрено с сочувствием"],
  ["en","What the River Held","Considered with sympathy"],
  ["uk","Що тримала річка","Розглянуто зі співчуттям"],
  ["zh","河曾留住的东西","已作富有同情心的审议"]
]){
  L.settings.language=lang;
  const body=id=>L.i18n.text(L.LIB.items.find(q=>q.id===id).x);
  for(const id of ["m_p02","m_d09"]) assert.ok(body(id).includes(section),id+" "+lang);
  for(const id of ["m_d12","m_d13"]) assert.ok(body(id).includes(reply),id+" "+lang);
  if(lang==="uk") {
    for(const id of ["m_p02","m_p03","m_d09"]) {
      assert.match(body(id),/Сховищ(?:а|ах)? пам’яті/);
      assert.doesNotMatch(body(id),/Склад(?:и|ів|ах) пам’яті/);
    }
  }
}
L.settings.language="ru";
const staticDocClues={
  rc_d09:{
    ru:/Минута двенадцатая.*косточку.*двадцать шестая.*двое.*заднюю левую.*сорок вторая.*Не распался.*от старости.*Косточку оставил себе/s,
    en:/Twelfth minute.*little bone.*Twenty-sixth minute.*Two pups.*left hind leg.*Forty-second minute.*Didn’t split.*old age.*kept the little bone/s,
    uk:/Дванадцята хвилина.*кісточку.*Двадцять шоста хвилина.*Двоє.*ліву задню.*Сорок друга хвилина.*Не розпався.*від старості.*Кісточку залишив собі/s,
    zh:/第十二分钟.*小骨头.*第二十六分钟.*两只幼崽.*左后腿.*第四十二分钟.*没裂开.*老死.*小骨头我自己留着/s
  },
  rc_d10:{
    ru:/семьдесят два.*Белозёровой.*Агеевой.*не резалась.*трижды.*двадцать седьмой.*Больная: мы.*Пульс один.*больная — я.*не подписывалась/s,
    en:/seventy-two.*Belozyorova.*Ageyeva.*hadn’t cut herself.*three times.*Twenty-seventh sleep.*Patient: we.*One pulse.*I’m the patient.*didn’t sign/s,
    uk:/сімдесят два.*Бєлозьорову.*Агеєвої.*не різалася.*тричі.*Двадцять сьомий сон.*Хвора: ми.*Пульс один.*хвора — я.*не підписувалася/s,
    zh:/七十二.*别洛泽罗娃.*阿格耶娃.*没割伤过.*三遍.*第二十七觉.*患者：我们.*一个脉搏.*患者是我.*没签过第二次/s
  },
  rc_d11:{
    ru:/пятерых.*двое у Поводка.*трое нет.*у мачты он сильнее.*сорок ходов.*Ворон и Шмель спят молча.*не установлена.*имя — вслух при пробуждении/s,
    en:/five troopers.*two by the Leash.*three free.*stronger by the mast.*forty-move.*Raven and Bumblebee have slept in silence.*yet to be established.*name aloud on waking/s,
    uk:/п’ятьох.*двоє біля Повідця.*троє ні.*Біля щогли сигнал сильніший.*сорок ходів.*Ворон і Джміль сплять мовчки.*не встановлено.*Прокинувшись.*ім’я вголос/s,
    zh:/五名.*两人在牵绳旁.*另外三人却不在.*桅杆旁信号强.*四十步.*他俩睡觉就一声不出.*尚未查明.*醒来时大声说出自己的名字/s
  },
  rc_d12:{
    ru:/сто сорок.*«ля».*третий сон.*всех пяти.*С пятого сна.*соседу.*С двенадцатого сна.*на модуль.*С двадцатого сна.*на всех.*кухня — медсестры/s,
    en:/one hundred and forty.*note, A.*third sleep.*all five.*fifth sleep.*neighbour.*twelfth sleep.*per module.*twentieth sleep.*for everyone.*nurse’s kitchen/s,
    uk:/сто сорок.*ноті, ля.*третій сон.*усіх п’яти.*З п’ятого сну.*сусідові.*З дванадцятого сну.*на модуль.*З двадцятого сну.*на всіх.*належить медсестрі/s,
    zh:/一百四十号.*一个音，拉.*第三觉.*五个居住舱.*第五觉.*邻居.*第十二觉.*每舱.*第二十觉.*所有人.*护士家的厨房/s
  },
  rc_d13:{
    ru:/за сон — на год.*трижды.*не стареют вовсе.*через десять снов.*Хранить описания.*пахнет молоком.*посеяла вместе с клевером/s,
    en:/year in a single sleep.*three times.*don’t age at all.*ten sleeps.*Keep descriptions.*Smells of milk.*sowed it with the clover/s,
    uk:/За один сон — на рік.*тричі.*зовсім не старіють.*За десять снів.*Зберігати описи.*пахне молоком.*посіяла разом із конюшиною/s,
    zh:/一觉老一年.*三次.*一点也不会老化.*十觉过后.*描述保存.*奶香.*和三叶草一起播/s
  },
  rc_d14:{
    ru:/одна из трёх.*при нападении.*одним выстрелом.*полсна.*две насечки.*три.*четыре.*третий сон.*паузу на третью.*Тело выдать.*Камешки приложить/s,
    en:/one of three.*single shot.*during an attack.*half a sleep.*Two notches.*three.*four.*third sleep.*pause for the third.*Release the body.*Attach the pebbles/s,
    uk:/одна з трьох.*під час нападу.*одним пострілом.*пів сну.*дві насічки.*три.*чотири.*третій сон.*паузу для третього.*Тіло віддати.*Камінці долучити/s,
    zh:/三只中的一只.*遇袭时.*一枪.*半觉.*两道.*三道.*四道.*第三觉.*第三副嗓子.*遗体交还.*小石子随记录附上/s
  },
  rc_d15:{
    ru:/самец.*смехом Седых.*кашлем Волкова.*«тише» Беловой.*самка в клетке номер два.*Бедный.*с присвистом.*не в гортани.*моим смехом/s,
    en:/adult male.*Sedykh’s laugh.*Volkov’s cough.*Belova says ‘hush’.*female in cage two.*Poor thing.*whistle.*aren’t in the larynx.*my laugh/s,
    uk:/самець.*Сміхом Сєдих.*кашлем Волкова.*«тихіше».*Бєлова.*самиця в клітці номер два.*Бідолашний.*зі свистом.*не в гортані.*моїм сміхом/s,
    zh:/成年雄性.*谢德赫的笑声.*沃尔科夫的咳嗽声.*贝洛娃.*轻点儿.*二号笼.*雌兽.*真可怜.*哨音.*不在它们的喉头.*我的笑声/s
  },
  rc_d16:{
    ru:/вчетвером.*трёх десятков.*шесть щелчков — пауза, шесть — пауза.*особь жива.*номер один.*не заперта.*вылетела сама.*смерти не было.*переписать в лазарет/s,
    en:/Four of them.*thirty.*Six clicks, a pause. Six, a pause.*subject is alive.*cage one.*unlocked.*flew out on her own.*no death.*infirmary inventory/s,
    uk:/вчотирьох.*трьох десятків.*Шість клацань, пауза. Шість, пауза.*особина жива.*номер один.*не замкнув.*вилетіла сама.*Смерті не було.*на облік лазарету/s,
    zh:/四只.*三十只.*六声，停一下。六声，停一下.*它还活着.*一号笼.*没上锁.*自己飞了出去.*它没死.*划归医务室/s
  },
  rkb_d01:{
    ru:/Лаптевой.*Рощину.*четыре раза.*третьи сутки.*только на человеке.*трёх кандидатах.*двадцати до сорока.*письменное.*лечащий врач.*О-2.*Людей не дам.*без согласования.*Ветров.*Согласовано.*Рощин/s,
    en:/Lapteva.*Roshchin.*four times.*day three.*Only a human.*three candidates.*twenty to forty.*in writing.*attending physician.*O-2.*not getting anyone.*without concurrence.*Vetrov.*Agreed.*Roshchin/s,
    uk:/Лаптєвій.*Рощину.*вчетверо.*третю добу.*лише на людині.*трьох кандидатах.*двадцяти до сорока.*письмовою.*його лікар.*О-2.*Людей не дам.*без погодження.*Вєтров.*Погоджено.*Рощин/s,
    zh:/拉普捷娃.*罗欣.*四倍.*第三天.*只有在人体.*三名候选人.*二十至四十岁.*书面同意.*主治医生.*O-2.*不会把人交给你.*未经会签.*韦特罗夫.*同意.*罗欣/s
  },
  rkb_d02:{
    ru:/Мазур.*добровольно.*тыльной.*шесть суток.*сорок секунд.*через сутки.*двадцать восемь секунд.*к руке хирурга.*Игорь Матвеевич.*ни разу.*левой руки.*ладонью вверх.*любопытство.*не спокойнее.*постоянной охраной.*ближе к порогу/s,
    en:/Mazur.*volunteered.*back of the hand.*six days.*forty seconds.*twenty-four hours later.*Twenty-eight seconds.*towards the surgeon’s hand.*Igor Matveyevich.*Neither.*left arm.*palm up.*curiosity.*no comfort.*constant guard.*closer to the threshold/s,
    uk:/зголосився.*Мазур.*тильному.*шість діб.*сорок секунд.*За добу.*Двадцять вісім секунд.*до руки хірурга.*Ігорю Матвійовичу.*жодного разу.*лівої руки.*долонею догори.*цікавість.*не спокійніше.*постійною охороною.*ближче до порога/s,
    zh:/马祖尔.*自愿.*手背.*六天.*四十秒.*一天后.*二十八秒.*转向外科医生的手.*伊戈尔·马特维耶维奇.*从来没有人.*左臂.*掌心朝上.*好奇心.*没因此安心.*全天看守.*离门槛更近/s
  },
  rkb_d03:{
    ru:/двадцать девять.*Брагин.*Сивцова.*сесть.*Устал.*улыбнуться.*Вспомнил смешное.*встать и выйти.*не хотел уходить.*сам.*пока его не позвали.*снизить.*удалить.*приостановлен.*Возобновлён.*ОКО.*отклонены/s,
    en:/twenty-nine.*Bragin.*Sivtsova.*Sit down.*tired.*Smile.*something funny.*Stand up and leave.*didn’t want to leave.*on his own.*until he was called.*Reduce.*Remove.*suspended.*Resumed.*EYE.*rejected/s,
    uk:/двадцять дев’ять.*Брагін.*Сівцова.*Сісти.*Утомився.*Усміхнутися.*щось смішне.*Встати й вийти.*не хотів іти.*Сам.*доки його не покликали.*знизити.*видалити.*призупинено.*Відновлено.*ОКА.*відхилено/s,
    zh:/二十九岁.*布拉金.*西夫佐娃.*坐下.*累了.*微笑.*好笑的事.*起立，出去.*没想走.*自己回到.*直到有人叫他才回来.*降低.*取出.*暂停.*监控之眼.*恢复实验.*驳回/s
  },
  rkb_d04:{
    ru:/второго по четвёртый.*двадцати двух до тридцати девяти.*О-2.*троим.*девять утра.*Отказ не принят.*на четвёртые.*вне изолятора.*вдвое.*третьих.*пятых.*девятые.*на номер.*десятые.*не воспроизведён.*Не подписываю.*Рощин/s,
    en:/Two to Four.*twenty-two to thirty-nine.*O-2.*all three.*nine in the morning.*Withdrawal refused.*outside the isolation ward.*day four.*twice.*day three.*day five.*day nine.*his number.*day ten.*not been reproduced.*will not sign.*Roshchin/s,
    uk:/другого до четвертого.*двадцяти двох до тридцяти дев’яти.*О-2.*трьом.*дев’ятій ранку.*Відмову не прийнято.*четверту добу.*поза ізолятором.*вдвічі.*третьої.*п’ятої.*дев’яту.*на номер.*десяту.*не відтворено.*Не підписую.*Рощин/s,
    zh:/二号至四号.*二十二至三十九岁.*上午九点.*三人.*O-2.*申请被拒.*第四天.*隔离病房外.*两倍.*第三天.*第五天.*第九天.*叫编号.*第十天.*未能重现.*我不签.*罗欣/s
  },
  rkb_d05:{
    ru:/Стерильность.*номер двенадцать.*сохранению.*списанию.*перестаёт отвечать на своё имя.*не лечить.*Каждые полчаса.*вдоха тумана или от укуса.*не помещать.*Не выполнять.*Рощин.*Невыполнение учтено.*камерами.*не требуется/s,
    en:/Sterility.*number twelve.*preserved.*written off.*stop responding to their name.*Do not treat.*every half hour.*inhaling the fog or being bitten.*Do not place.*Do not carry out.*Roshchin.*Non-compliance noted.*cameras.*not required/s,
    uk:/Стерильність.*номер дванадцять.*збереженню.*списанню.*перестає відгукуватися на своє ім’я.*не лікувати.*Кожні пів години.*вдихання туману або від укусу.*не поміщати.*Не виконувати.*Рощин.*Невиконання враховано.*камери.*не потрібна/s,
    zh:/无菌.*第十二号.*保留.*核销.*不再对自己姓名.*不予治疗.*每半小时.*吸入雾气或被咬.*不得安置.*不得执行.*罗欣.*已记录未执行.*摄像头.*无需医生/s
  },
  rkb_d06:{
    ru:/номер три.*Лузгин Вениамин.*добровольно.*Никого.*Выведена за него.*сам не может.*Рощин.*Вторник.*двадцать три часа сорок минут.*одним почерком.*допустимо/s,
    en:/Candidate Three.*Veniamin Luzgin.*freely consent.*No one.*on his behalf.*Unable to sign.*Roshchin.*Tuesday.*eleven forty at night.*same handwriting.*Permitted/s,
    uk:/номер три.*Лузгін Веніамін.*добровільно.*Нікого.*Виведено за нього.*сам не може.*Рощин.*Вівторок.*двадцять третя година сорок хвилин.*одним почерком.*дозволено/s,
    zh:/三号候选人.*韦尼亚明·卢兹金.*自愿.*无人.*他人代签.*无法亲自签字.*罗欣.*星期二.*二十三点四十分.*同一笔迹.*允许/s
  },
  rkb_d07:{
    ru:/номер три, бокс три.*первые.*О-2.*девять утра.*вторые.*радио.*Отказано.*четвёртые.*вдвое.*пятница.*вчера.*шестые.*матери.*Отказано.*спутанность.*восьмые.*десятые.*воды.*одиннадцатые.*четыре утра.*вскрытия.*Синягина/s,
    en:/Candidate Three, room three.*Day one.*O-2.*nine in the morning.*Day two.*radio.*denied.*Day four.*twice.*Friday.*yesterday.*Day six.*mother.*Denied.*confusion.*Day eight.*Day ten.*water.*Day eleven.*four in the morning.*Post-mortem.*Sinyagina/s,
    uk:/номер три, бокс три.*Перша.*О-2.*дев’ятій ранку.*Друга.*радіо.*Відмовлено.*Четверта.*вдвічі.*п’ятниця.*вчора.*Шоста.*матері.*Відмовлено.*сплутаність.*Восьма.*Десята.*води.*Одинадцята.*четвертій ранку.*розтину.*Синягіна/s,
    zh:/三号候选人，三号隔离室.*第一天.*上午九点.*O-2.*第二天.*收音机.*未准.*第四天.*两倍.*昨天就是星期五.*第六天.*母亲.*未准.*意识混乱.*第八天.*第十天.*水.*第十一天.*凌晨四点.*解剖.*西尼亚吉娜/s
  },
  rkb_d08:{
    ru:/Эхо.*номер семь.*тридцать четыре.*звукорежиссёр.*кандидат нашёл программу.*снижение зрения.*собственноручно.*двух свидетелях.*Никого.*четверг утром.*полной чувствительности.*по шагам.*про море.*выбыло шесть.*не переносить.*Лаптева.*Ланской/s,
    en:/Echo.*Subject Seven.*thirty-four.*sound engineer.*candidate found the programme.*Progressive loss.*himself.*two witnesses.*No one.*Thursday morning.*full sensitivity.*footsteps.*about the sea.*Six are no longer.*Do not copy.*Lapteva.*Lanskoy/s,
    uk:/Відлуння.*номер сім.*тридцять чотири.*звукорежисером.*кандидат знайшов програму.*погіршення зору.*власноруч.*двох свідків.*Нікого.*четвер уранці.*повній чутливості.*за кроками.*Про море.*Вибуло шестеро.*не переносити.*Лаптєва.*Ланський/s,
    zh:/回声.*七号.*三十四岁.*录音师.*候选人找到了计划.*视力逐渐减退.*两名见证人.*亲笔.*无人.*星期四上午.*最高灵敏度.*脚步声.*大海.*六人不再参加.*不得转录.*拉普捷娃.*兰斯科伊/s
  },
  rkb_d09:{
    ru:/бокс два.*Кашина.*Ася.*двадцать два.*Ноль часов сорок.*левом предплечье.*Ноль часов пятьдесят.*Час десять.*Час двадцать пять.*Час тридцать.*поможет другим.*Час сорок.*не говорить маме.*Час пятьдесят.*звон ложки.*Два часа пять.*снаружи.*по её просьбе/s,
    en:/room two.*Kashina.*Asya.*twenty-two.*Forty minutes past midnight.*left forearm.*Fifty minutes past midnight.*One ten.*One twenty-five.*One thirty.*help others.*One forty.*not to tell her mum.*One fifty.*clink of a spoon.*Two oh five.*outside at her request/s,
    uk:/бокс два.*Кашина.*Ася.*двадцять два.*Нуль годин сорок.*лівому передпліччі.*Нуль годин п’ятдесят.*година десять.*година двадцять п’ять.*година тридцять.*допоможе іншим.*година сорок.*не казати мамі.*година п’ятдесят.*дзвін ложки.*Друга година п’ять.*ззовні на її прохання/s,
    zh:/二号隔离室.*卡希娜.*阿霞.*二十二岁.*零点四十分.*左前臂.*零点五十分.*一点十分.*一点二十五分.*一点三十分.*帮到别人.*一点四十分.*别告诉妈妈.*一点五十分.*勺子.*两点零五分.*应她的要求.*从外面锁上/s
  },
  rkb_d10:{
    ru:/Леонид Игнатьевич.*пятьдесят два.*он же.*девятые.*маску отдал.*двумя стенами.*сорока.*зелёное.*шесть в минуту.*Асей.*Стетоскоп.*Это тоже я.*не записывайте меня номером/s,
    en:/Leonid Ignatyevich.*fifty-two.*Same as above.*Day nine.*given my mask.*two walls.*forty.*green.*Six pulses a minute.*Asya.*Stethoscope.*That was me too.*don’t put me down as a number/s,
    uk:/Леонід Ігнатійович.*п’ятдесят два.*він же.*дев’ята.*Маску віддав.*двома стінами.*сорока.*зелене.*Шість спалахів за хвилину.*Асею.*Стетоскоп.*Це теж я.*не записуйте мене під номером/s,
    zh:/列昂尼德·伊格纳季耶维奇.*五十二岁.*同上.*第九天.*面罩给了.*两堵墙.*四十.*绿光.*每分钟闪六次.*阿霞.*听诊器.*那个人也是我.*别把我记成一个编号/s
  },
  rka_d13:{
    ru:/Л-14.*первой по тринадцатую.*четыре.*не росли.*Пятая.*рвала себе стебли.*шестой по тринадцатую.*третьему месяцу.*вдвое медленнее.*шаги замирает.*голос поворачивает.*музыку цветёт.*железом и дождём.*ухо.*по ночам.*Рядом не петь.*Голованов/s,
    en:/L-14.*one to thirteen.*four failed.*fifth.*tearing its own stems.*six to thirteen.*third month.*half as fast.*footsteps it goes still.*towards a voice.*Music makes it flower.*iron and rain.*ear.*At night.*Do not sing near it.*Golovanov/s,
    uk:/Л-14.*першої до тринадцятої.*чотири.*не росли.*П’ята.*рвала собі стебла.*шостої до тринадцятої.*третього місяця.*вдвічі повільніше.*кроків завмирає.*голосу повертає.*музику цвіте.*залізом і дощем.*вухо.*Ночами.*Поруч не співати.*Голованов/s,
    zh:/L-14.*第一系至第十三系.*前四系.*不生长.*第五系.*茎都扯断.*第六系至第十三系.*第三个月.*一半.*脚步声.*静止.*人声.*转向.*音乐.*开花.*铁和雨.*耳朵.*夜里.*不要在它旁边唱歌.*戈洛瓦诺夫/s
  },
  rka_d14:{
    ru:/Хомяковым.*прачечной.*самец.*ладонь.*мизинца.*зелёным.*вдвое длиннее.*раньше головы.*Т-4.*прошлом месяце.*наверх.*стену прачечной.*Курилов.*не включать.*источник не установлен/s,
    en:/Khomyakov.*laundry.*male.*palm.*little finger.*green.*twice.*before the head.*T-4.*last month.*upwards.*wall.*laundry.*Kurilov.*Omit.*source has not been identified/s,
    uk:/Хом’яков.*пральні.*самець.*долоню.*мізинці.*зеленим.*вдвічі довші.*раніше за голову.*Т-4.*минулого місяця.*вгору.*стіну пральні.*Курилов.*не включати.*джерело не встановлено/s,
    zh:/霍米亚科夫.*洗衣房.*雄性成虫.*手掌.*小指甲盖.*绿光.*两倍.*比头还快.*上个月.*T-4.*洗衣房.*墙体内部向上.*库里洛夫.*不得写入.*来源未查明/s
  },
  rka_d15:{
    ru:/двенадцатая.*номер три.*Тишина.*самец.*сорок граммов.*Повреждений нет.*вперёд.*около двух суток.*ниже голосовых складок.*вторая пара.*не значится.*во сне.*не установлена.*гортани и уха.*Рудь.*целиком.*кличку в протокол не вносить/s,
    en:/batch twelve.*number three.*Silence.*male.*forty grams.*No injuries.*forwards.*about two days.*Beneath the vocal folds.*second pair.*no mention.*during sleep.*No link.*larynx and ear.*Rud.*Fix whole.*Do not enter the name/s,
    uk:/дванадцята.*номер три.*Тиша.*самець.*сорок грамів.*Ушкоджень немає.*вперед.*Близько двох діб.*Нижче голосових складок.*друга пара.*не зазначено.*уві сні.*не встановлено.*гортані й вуха.*Рудь.*цілком.*Кличку до протоколу не вносити/s,
    zh:/第十二批.*三号.*寂静.*雄性.*四十克.*没有损伤.*朝前.*约两天.*声带下方.*第二对.*没有记载.*睡眠中.*尚未确定.*喉部和耳部.*鲁季.*整体固定.*不得将样本的名字/s
  },
  rka_d16:{
    ru:/Котляр.*пять.*никто не заселял.*весь день.*кругом.*нет и впадин.*четыре пары.*двойная.*по спине.*морская.*снизу.*вид не установлен.*гибели не установлена.*Рудь.*Чибисова.*Арина.*не поднимались до вечера/s,
    en:/Kotlyar.*tank five.*no one ever stocked.*circle.*all day.*no hollows.*Four pairs.*double.*along the back.*marine.*from below.*Species unidentified.*death undetermined.*Rud.*Chibisova.*Arina.*didn’t come up again until evening/s,
    uk:/Котляр.*п’ятого резервуара.*ніхто риб не заселяв.*увесь день.*колом.*немає навіть западин.*чотири пари.*подвійна.*уздовж спини.*морська.*знизу.*Вид не встановлено.*загибелі не встановлено.*Рудь.*Чибісова.*Аріна.*не піднімалися до вечора/s,
    zh:/科特利亚尔.*五号罐.*从来没人.*围成一圈.*整整一天.*连凹陷都没有.*四对.*两条侧线.*沿背部.*海鱼.*下方.*物种不明.*死因不明.*鲁季.*奇比索娃.*阿丽娜.*傍晚之前一直没再游上来/s
  },
  rka_d11:{
    ru:/без света.*без постоянного персонала.*Трое суток.*КМ-3.*тридцати одного.*трое.*четвёртые сутки.*из рук.*не готовы.*прекратить кормление.*пение и разговоры.*исключить клички.*через месяц.*не допускать.*по всем пунктам.*сердца нет.*нельзя оставить.*Списание/s,
    en:/no light.*no permanent staff.*three days.*KM-3.*thirty-one.*three accepted.*fourth day.*technicians’ hands.*not ready.*stop feeding by hand.*No singing or talking.*stop using names.*exclude from transfer.*one month.*every point.*no heart.*can’t leave behind.*Write-off/s,
    uk:/без світла.*без постійного персоналу.*Три доби.*КМ-3.*тридцяти одного.*узяли три.*четверту добу.*із рук.*не готові.*Припинити годувати.*Не співати й не розмовляти.*Не вживати кличок.*за місяць.*не допускати.*всіх пунктів.*немає серця.*не можна залишити.*Списання/s,
    zh:/没有光照.*没有常驻人员.*三天.*KM-3.*三十一个.*只有三个.*第四天.*实验员手里.*尚不具备.*停止用手喂食.*禁止唱歌和交谈.*停用名字.*一个月后.*不得转移.*每一条我都反对.*没有心脏.*不能留下.*核销/s
  },
  rka_d12:{
    ru:/Лаптевой.*бака номер пять.*никто не заселял.*Чибисовой.*гортани и уха.*три партии двенадцатой.*Куриловым.*по камням.*почти полное.*не вводили.*сам.*в прежних партиях его нет.*маловероятно.*разных лабораториях.*разные недели.*не у нас.*не вносить.*ОКО.*без раздела «Результат»/s,
    en:/Lapteva.*tank five.*No one ever stocked.*Chibisova.*larynx and ear.*three, batch twelve.*Kurilov.*over stones.*almost perfect.*No one introduced.*on its own.*None of the earlier.*unlikely.*different laboratories.*different weeks.*isn’t here.*out of the general archive.*EYE.*without.*‘Result’/s,
    uk:/Лаптєвій.*п’ятого резервуара.*ніхто не заселяв.*Чибісова.*гортані й вуха.*три з дванадцятої.*Курилов.*по камінню.*майже повний.*не вводили.*сам.*попередніх партіях його немає.*малоймовірне.*різних лабораторіях.*різні тижні.*не в нас.*не вносити.*ОКО.*без розділу «Результат»/s,
    zh:/拉普捷娃.*五号罐.*从来没人.*奇比索娃.*第十二批三号.*喉部和耳部.*库里洛夫.*流过石头.*几乎完全.*并非人为.*自己出现.*之前各批都没有.*可能性很小.*不同的实验室.*不在同一周.*不在我们这里.*不得存入.*监控之眼.*未附“结果”/s
  },
  rka_d09:{
    ru:/Ткач.*первой кладки.*Пряха.*первая.*Террариум два.*третья.*раньше.*пятая.*ухо.*шестая.*бокс шесть.*Лопухина.*нить не порвалась.*ведро.*восьмая.*раз в неделю.*не смог пройти к лестнице.*доброе утро.*Вслух/s,
    en:/Weaver.*first clutch.*Spinner.*First moult.*Terrarium two.*Third.*before the sound.*Fifth.*ear.*Sixth.*box six.*Lopukhina.*thread didn’t break.*bucket.*Eighth.*once a week.*couldn’t get through to the stairs.*good morning.*Out loud/s,
    uk:/Ткач.*першої кладки.*Пряля.*Перше.*Тераріум два.*Третє.*ще до того.*П’яте.*вухо.*Шосте.*бокс шість.*Лопухіна.*нитка не порвалася.*відро.*Восьме.*раз на тиждень.*не зміг пройти до сходів.*доброго ранку.*Уголос/s,
    zh:/织蛛.*第一窝.*纺娘.*第一次.*二号饲养箱.*第三次.*声音还没传到.*第五次.*耳朵.*第六次.*六号箱.*洛普希娜.*丝没断.*一桶水.*第八次.*每周吃一次.*到不了楼梯口.*早安.*说出声来/s
  },
  rka_d10:{
    ru:/девятая.*номер один.*номер три.*летучая мышь.*Бас.*Неделя первая.*Месяц первый.*с первого раза.*третий.*не эхо, а сердца.*шестой.*не пострадал.*не бегают.*Год.*вольер один.*четверо.*Полтора года.*Тучка.*не злой.*кто боится/s,
    en:/batch nine.*number one.*aquarium three.*bat.*Bass.*Week one.*Month one.*first try.*Month three.*heartbeats.*no longer for echoes.*Month six.*unhurt.*no one runs.*One year.*pen one.*litter of four.*year and a half.*Little Cloud.*not vicious.*who’s afraid/s,
    uk:/дев’ята.*номер один.*номер три.*кажан.*Бас.*Перший тиждень.*Перший місяць.*першої спроби.*Третій.*не відлуння, а серця.*Шостий.*не постраждав.*не бігають.*Рік.*вольєра номер один.*четверо.*Півтора року.*Хмарка.*не злий.*хто боїться/s,
    zh:/第九批.*一号.*三号水族箱.*蝙蝠.*低音.*第一周.*第一个月.*一次就能.*第三个月.*不是回声，而是心跳.*第六个月.*没有受伤.*没人.*跑了.*一岁.*一号围栏.*第一窝四只.*一岁半.*小云.*不凶.*谁在害怕/s
  },
  rka_d05:{
    ru:/ванны номер два.*шесть голов.*Новых повреждений не наносить.*Через сутки.*У пятерых.*двенадцать.*в третий раз.*списывать некого.*клетке двенадцать.*Ноль/s,
    en:/Bath Two.*Six white rabbits.*No new injuries.*Twenty-four hours.*five rabbits.*twelve.*third time.*no one to write off.*cage twelve.*Zero/s,
    uk:/ванни номер два.*Шість білих кроликів.*Нових ушкоджень не завдавати.*За добу.*У п’ятьох.*дванадцять.*втретє.*Списувати нікого.*клітці дванадцять.*Нуль/s,
    zh:/二号槽.*六只白兔.*不得造成新的损伤.*一天后.*五只.*十二.*第三次消失.*没谁可核销了.*十二号笼.*零/s
  },
  rka_d06:{
    ru:/одиннадцатая.*пять.*Гидра.*восемь.*пятый.*справа.*восьмой.*Вторая голова.*четырнадцатый.*вниз со всеми не ушёл.*кроме.*Корнеевой.*третьи.*не берёт.*пятые.*слева.*девятые.*Третья голова.*Чуприн/s,
    en:/eleven.*five.*Hydra.*eight.*Month five.*right side.*Month eight.*second head.*Month fourteen.*didn’t go down.*except.*Korneyeva.*Day three.*won’t take.*Day five.*left side.*Day nine.*third head.*Chuprin/s,
    uk:/одинадцята.*п’ять.*Гідра.*вісім.*П’ятий.*Праворуч.*Восьмий.*Друга голова.*Чотирнадцятий.*вниз не пішла.*крім.*Корнєєвої.*Третя доба.*не бере.*П’ята доба.*Ліворуч.*Дев’ята доба.*Третя голова.*Чуприн/s,
    zh:/第十一批.*五号.*九头蛇.*八号.*第五个月.*右侧.*第八个月.*第二颗头.*第十四个月.*没跟大家一起下楼.*除了.*科尔涅耶娃.*第三天.*不肯吃.*第五天.*左侧.*第九天.*第三颗头.*丘普林/s
  },
  rka_d07:{
    ru:/место четыре.*трёх лет.*не присваивать.*Тучка.*Басом.*без охотника не ест.*одной миски.*Отложить.*Отложить.*Отложить.*Место четыре пусто.*Ушли вместе/s,
    en:/space four.*three years old.*Do not give her a name.*Little Cloud.*Bass.*without the hunter, she won’t eat.*same bowl.*Defer.*Defer.*Defer.*Space four is empty.*left together/s,
    uk:/місце чотири.*трьох років.*Клички не давати.*Хмарка.*Басом.*без мисливця не їсть.*однієї миски.*Відкласти.*Відкласти.*Відкласти.*Місце чотири порожнє.*Пішли разом/s,
    zh:/四号位.*约三岁.*不得取名.*小云.*低音.*猎手不在，它就不吃.*一个碗.*暂缓.*暂缓.*暂缓.*四号位空了.*一起走了/s
  },
  rka_d08:{
    ru:/Лопухина.*двадцать минут.*номер один партии девятой.*без перегородки.*нельзя бегать.*не войдёт.*добровольно.*третьей минуте.*на колени.*Агрессии нет.*вечером, после опыта.*днём раньше.*Поставлено/s,
    en:/Lopukhina.*twenty minutes.*one from batch nine.*no barrier.*must not run.*will not enter.*free will.*third minute.*in her lap.*No aggression.*evening, after.*Backdate by one day.*Done/s,
    uk:/Лопухіна.*двадцять хвилин.*один із дев’ятої партії.*без перегородки.*не можна бігати.*не ввійде.*добровільно.*третій хвилині.*на коліна.*Агресії немає.*ввечері, після.*на день раніше.*Поставлено/s,
    zh:/洛普希娜.*第九批一号.*二十分钟.*没有隔板.*不得奔跑.*都不会进入.*自愿.*第三分钟.*腿上.*无攻击行为.*实验结束后晚上.*往前填一天.*已填/s
  },
  rka_d01:{
    ru:/двенадцать голов.*клетка четыре.*третьи.*пятые.*двумя дверями.*восьмые.*тридцать один.*Поиски не проводились.*девятые.*три часа ночи.*одиннадцать.*вверх.*в третий раз/s,
    en:/twelve white rats.*cage four.*Day three.*Day five.*two doors.*Day eight.*thirty-one.*No search.*Day nine.*three in the morning.*eleven.*up the duct.*third request/s,
    uk:/дванадцять білих щурів.*клітці чотири.*Третя доба.*П’ята доба.*двома дверима.*Восьма доба.*тридцять один.*Пошуків не проводили.*Дев’ята доба.*третій ночі.*одинадцятеро.*вгору.*втретє/s,
    zh:/四号笼.*十二只.*第三天.*第五天.*两道门.*第八天.*三十一号.*未搜寻.*第九天.*凌晨三点.*十一只.*往上爬.*第三次提出请求/s
  },
  rka_d02:{
    ru:/двенадцатая.*номер три.*запрещено.*Час первый.*Час шестой.*Сутки вторые, три часа ночи.*Сутки третьи.*около сорока часов.*от подписи отказалась/s,
    en:/batch twelve.*number three.*forbidden.*First hour.*Sixth hour.*Second night, three in the morning.*Day three.*approximately forty hours.*declined to sign/s,
    uk:/дванадцята.*номер три.*заборонено.*Перша година.*Шоста година.*Друга ніч, третя година.*Третя доба.*близько сорока годин.*відмовилася підписати/s,
    zh:/第十二批.*三号样本.*禁止.*第一小时.*第六小时.*第二夜，凌晨三点.*第三天.*约四十小时.*拒绝签字/s
  },
  rka_d03:{
    ru:/девятая.*Бас.*самка.*День третий.*спиной к ней.*День пятый.*накрывает.*День шестой.*День восьмой.*до хлопка.*своё от чужого.*не ест/s,
    en:/batch nine.*Bass.*female.*Day three.*back to her.*Day five.*shields.*Day six.*Day eight.*before he claps.*one of his own from a stranger.*refuses to eat/s,
    uk:/дев’ята.*Бас.*самиця.*Третій день.*спиною до неї.*П’ятий день.*затуляє.*Шостий день.*Восьмий день.*ще до того.*своє від чужого.*не їсть/s,
    zh:/第九批.*低音.*母狗.*第三天.*背对着它.*第五天.*护住.*第六天.*第八天.*还没拍响.*自己人还是外人.*不肯吃/s
  },
  rka_d04:{
    ru:/Пряха.*поперёк.*Крыс не пускать.*мяч на верёвке.*мяч не дышит.*Кролика вынули целым.*Дальше — по плану/s,
    en:/Spinner.*across.*No rats.*ball on a string.*doesn’t breathe.*rabbit out unharmed.*Proceed as planned/s,
    uk:/Прялі.*впоперек.*Щурів не пускати.*м’яч на мотузці.*М’яч не дихає.*Кролика витягли неушкодженим.*Далі за планом/s,
    zh:/纺娘.*横拉.*别放大鼠.*绳子拴个球.*球不会呼吸.*兔子毫发无伤.*按计划办/s
  },
  rc_d05:{
    ru:/Сон двадцатый.*сорока дверей.*Сон двадцать первый.*сорок разных.*двадцать третий.*девять.*двадцать пятый.*один звук.*ниже остальных на палец.*в сторону Порога.*не выравнивать и не полоть/s,
    en:/Twentieth sleep.*forty doors.*Twenty-first sleep.*Forty distinct.*Twenty-third sleep.*Nine sounds.*Twenty-fifth sleep.*One sound.*a finger’s width shorter.*towards the Threshold.*Don’t make.*Don’t weed/s,
    uk:/Двадцятий сон.*сорока дверей.*Двадцять перший сон.*сорок різних.*Двадцять третій сон.*дев’ять.*Двадцять п’ятий сон.*один звук.*на палець нижчий.*в бік Порога.*не вирівнювати й не виполювати/s,
    zh:/第二十觉.*四十扇门.*第二十一觉.*四十种不同.*第二十三觉.*九种声音.*第二十五觉.*一种声音.*矮一指.*朝着门槛.*别弄得.*别当杂草/s
  },
  rc_d06:{
    ru:/Сон шестой.*двенадцатый.*семьдесят два.*шестерых.*полвдоха.*головами к центру.*сорок воротников.*«мы».*Немного одно.*лечь рядом.*без нужды не подходить/s,
    en:/Sixth sleep.*Twelfth sleep.*seventy-two.*all six.*Half a breath in.*heads towards the centre.*Forty collars.*“We.”.*A little bit one.*lie down beside them.*keep away/s,
    uk:/Шостий сон.*Дванадцятий сон.*сімдесят два.*шістьох.*половина вдиху.*головами до центру.*сорок комірів.*«Ми».*Трохи одне.*лягти поруч.*без потреби до площі не підходити/s,
    zh:/第六觉.*第十二觉.*六个人.*七十二.*吸半口气.*头朝中心.*四十个衣领.*“我们。”.*有一点是一个.*躺在他们身边.*非必要不得靠近/s
  },
  rc_d07:{
    ru:/кроме одежды и обуви.*не гарантируется.*Смагин Родион.*четвёртая.*Болезнью не считать.*пальцами с изнанки.*вправо.*Подписывал не он.*задним числом.*тридцати девяти/s,
    en:/apart from clothing and footwear.*not guaranteed.*Smagin, Rodion.*solitary cell four.*not to be considered an illness.*fingertips from the back.*right.*didn’t sign this.*after the fact.*thirty-nine/s,
    uk:/крім одягу і взуття.*не гарантовано.*Смагін Родіон.*четверта.*Хворобою не вважати.*пальцями зі звороту.*праворуч.*Підписував не він.*заднім числом.*тридцяти дев’яти/s,
    zh:/除衣物和鞋子外.*不保证.*斯马金，罗季翁.*第四号单人囚室.*不得视为疾病.*从背面.*向右斜.*签字的不是他.*事后补到.*三十九份/s
  },
  rc_d08:{
    ru:/двадцать четыре года.*не ближе сорока шагов.*справа.*Ворон.*двадцать шагов.*«Тимур».*«Шмель».*«боец Шмелёв» — нет.*сто десять.*без звука.*сороковой.*сгущёнку.*выздоровление/s,
    en:/twenty-four years.*no closer than forty paces.*right of the Leash.*Raven.*twenty paces.*“Timur”.*“Bumblebee”.*“Trooper Shmelyov” it didn’t.*hundred and ten.*without a sound.*Fortieth sleep.*condensed milk.*recovery/s,
    uk:/двадцять чотири роки.*не ближче ніж за сорок кроків.*праворуч від Повідця.*Ворон.*двадцять кроків.*«Тимур».*«Джміль».*«боєць Шмельов» — ні.*сто десять.*беззвучно.*Сороковий сон.*згущеного молока.*одужання/s,
    zh:/二十四岁.*至少四十步.*牵绳右边.*渡鸦.*二十步.*“帖木尔”.*“熊蜂”.*“队员什梅廖夫”却没有.*一百一十.*没出一点声.*第四十觉.*炼乳.*康复/s
  },
  rc_d01:{
    ru:/Сон двадцать шестой.*номер два.*третьей сваи.*Белозёрова.*тысячную долю секунды.*двенадцать кадров.*Поле слушало.*шесть минут.*до конца сна.*одиннадцать.*на нас/s,
    en:/Twenty-sixth sleep.*number two.*third piling.*Belozyorova.*thousandth of a second.*twelve exposures.*field was listening.*six minutes.*end of the sleep.*Eleven shots.*means us/s,
    uk:/Двадцять шостий сон.*номер два.*третьої палі.*Бєлозьорова.*тисячну частку секунди.*дванадцять кадрів.*Поле слухало.*шість хвилин.*до кінця сну.*одинадцять.*на нас/s,
    zh:/第二十六觉.*二号田.*第三根桩.*别洛泽罗娃.*千分之一秒.*十二张.*田野在听.*六分钟.*这一觉结束.*十一张.*拍我们/s
  },
  rc_d02:{
    ru:/ВД-3.*линии «Г».*шесть минут.*сорок поколений.*три голоса.*отличают.*Опыт продолжить.*Не все и не сразу.*вторая мать.*не запрашивалось/s,
    en:/VD-3.*Line G.*Six minutes.*forty generations.*three voices.*tell the difference.*Continue the experiment.*Not all of them, and not at once.*second mother.*consent was not sought/s,
    uk:/ВД-3.*лінії «Г».*Шість хвилин.*сорок поколінь.*три голоси.*розрізняють.*Дослід продовжити.*Не всі й не відразу.*другу матір.*не питали/s,
    zh:/VD-3.*G 系.*六分钟.*四十代.*三个声音.*分得出来.*实验继续.*不是每一只都吃.*不是立刻.*第二位母亲.*没有征求/s
  },
  rc_d03:{
    ru:/Ильину.*сорок человек.*без касания.*Раз в сон.*сам подаст руку.*одно ухо.*Раз в десять снов.*семь.*Не будить.*есть улицы.*мне первым/s,
    en:/Ilyin.*forty members.*without touching.*Once each sleep.*offers a hand.*one ear.*every ten sleeps.*seven shots.*Don’t wake.*have streets.*first person you tell/s,
    uk:/Ільїну.*сорока особами.*не торкаючись.*Раз за сон.*сам простягне руку.*Одне вухо.*Раз на десять снів.*сім кадрів.*Не будити.*є вулиці.*доповіси першому/s,
    zh:/伊利因.*四十个人.*不碰他们.*每一觉.*主动伸出手.*一只耳朵.*每十觉.*七张.*不要叫醒.*自己的街道.*第一个就来告诉我/s
  },
  rc_d04:{
    ru:/Костяных равнинах.*у входа.*в середине.*дальней вешки.*вслух.*каждый день по часам у входа.*Пестов, сорок лет.*Желание — тоже/s,
    en:/Bone Plains.*at the entrance.*middle.*far marker.*aloud.*every day at the same time by the clock at the entrance.*Pestov, forty years.*his wish/s,
    uk:/Кістяних рівнинах.*Біля входу.*посеред.*дальньої віхи.*вголос.*щодня в той самий час за годинником біля входу.*Пестов, сорок років.*Бажання — теж/s,
    zh:/白骨平原.*入口.*平原中央.*远端的标杆.*大声数数.*入口的钟为准.*每天在同一时刻.*佩斯托夫，四十岁.*愿望也已记录/s
  },
  p_d01:{
    ru:/сто восемнадцать.*семь тысяч триста.*двенадцать.*три смены.*не размагничивать.*тот же день.*без отключения.*не гонять/s,
    en:/One Hundred and Eighteen.*seven thousand three hundred.*twelve.*three shifts.*Do not degauss or reuse.*same day.*keeping the system running.*don’t chase him out/s,
    uk:/сто вісімнадцять.*сім тисяч триста.*дванадцять.*три зміни.*не розмагнічувати.*того ж дня.*без вимкнення.*не ганяти/s,
    zh:/第一百一十八号.*七千三百米.*十二台.*三班.*不得消磁.*当天.*不得停机.*别赶它走/s
  },
  p_d02:{
    ru:/сто тридцать один.*семь тысяч триста.*сорок человек.*Сменой А.*не назначать.*проверки слуха.*полной темноте.*Рудую.*Глотов.*без объяснений и без последствий/s,
    en:/One Hundred and Thirty-One.*forty people.*Shift A.*sounding stratum.*seven thousand three hundred.*No one.*hearing test.*complete darkness.*Rudaya.*Glotov.*without explanation or consequences/s,
    uk:/сто тридцять один.*звучного пласта.*сім тисяч триста.*сорока осіб.*Зміною А.*нікого не призначати.*перевірки слуху.*цілковитій темряві.*Руду.*Глотов.*без пояснень і без наслідків/s,
    zh:/第一百三十一号.*四十人.*甲班.*七千三百米.*鸣响地层.*不得指派.*听力检查.*完全黑暗.*鲁达娅.*格洛托夫.*无须解释.*不会承担任何后果/s
  },
  p_d03:{
    ru:/двенадцать человек.*Двадцать два ноль ноль.*триста девяносто два.*Ноль часов двадцать.*семь тысяч четыреста.*почти до нуля.*Ноль сорок.*четыреста десять.*ротор.*продолжается.*Насосы.*продолжается.*Час двадцать.*Семь сорок.*Рудой.*Пострадавших нет.*не звали/s,
    en:/twelve people.*Ten in the evening.*three hundred and ninety-two.*Twenty minutes past midnight.*seven thousand four hundred.*almost to zero.*Twelve forty.*four hundred and ten.*rotary table.*hum continues.*pumps.*hum continues.*One twenty.*Seven forty.*Rudaya.*No injuries.*weren’t invited/s,
    uk:/дванадцять осіб.*Двадцять друга.*триста дев’яносто два.*Нуль годин двадцять.*сім тисяч чотириста.*майже до нуля.*Нуль годин сорок.*чотириста десять.*ротора гул триває.*Насоси.*Гул триває.*Перша година двадцять.*Сьома година сорок.*Рудій.*Постраждалих немає.*не кликали/s,
    zh:/十二人.*二十二点整.*七千三百九十二米.*零点二十分.*七千四百米.*几乎为零.*零点四十分.*七千四百一十米.*转盘.*仍在继续.*停泵.*仍在继续.*一点二十分.*七点四十分.*鲁达娅.*无人受伤.*没人请我们/s
  },
  p_d04:{
    ru:/четыреста десять.*не ослабло, а окрепло.*сорок одну секунду.*не было слышно.*Бурение не возобновлять.*семь тысяч триста.*Слушать.*Глотов воздержался/s,
    en:/four hundred and ten.*stronger, not weaker.*forty-one seconds.*couldn’t be heard.*Do not resume drilling.*seven thousand three hundred.*Listen.*Glotov abstained/s,
    uk:/чотириста десять.*не ослабла, а посилилася.*сорок одну секунду.*не було чути.*Буріння не поновлювати.*сім тисяч триста.*Слухати.*Глотов утримався/s,
    zh:/七千四百一十米.*没有减弱，反而增强了.*四十一秒.*听不见.*不恢复钻探.*七千三百米.*听.*格洛托夫工长弃权/s
  },
  p_d05:{
    ru:/семь тысяч триста.*четыре часа.*сорока минут.*сорок одна секунда.*дважды в сутки, а не шесть раз.*за час до подъёма.*от плотины.*семи утра.*дыханием.*только здесь.*по-старому/s,
    en:/seven thousand three hundred.*four hours.*forty minutes.*forty-one seconds.*twice a day, not six times.*An hour before.*away from the dam.*seven in the morning.*Breathing.*only here.*old wording/s,
    uk:/сім тисяч триста.*чотири години.*сорока хвилин.*сорок одна секунда.*двічі на добу, а не шість разів.*За годину до.*від греблі.*сьомої ранку.*диханням.*тільки тут.*по-старому/s,
    zh:/七千三百米.*四小时.*四十分钟.*四十一秒.*每天有两次，并非六次.*上升前一小时.*游离大坝.*早上七点.*呼吸.*只限这里.*照旧/s
  },
  p_d06:{
    ru:/спокойная.*не отмечено.*не выявлено.*красных чернил.*отсутствием синих.*круглосуточно.*Наверх — эту.*Настоящую — в сейф.*правда/s,
    en:/calm.*No local tremors.*No hazardous.*red ink.*lack of blue ink.*round the clock.*Send this one up.*real one goes in the safe.*truth/s,
    uk:/спокійна.*не зафіксовано.*не виявлено.*червоного чорнила.*відсутність синього.*цілодобово.*Нагору оце.*Справжнє в сейф.*правда/s,
    zh:/平稳.*未记录到.*未发现危险.*没有蓝墨水.*红墨水.*昼夜值守.*往上报这一份.*真的那份锁进保险柜.*实话/s
  },
  p_d07:{
    ru:/трёхсот девяноста.*четырёхсот десяти.*трижды.*Вдвое.*сорок три.*второй журнал.*вдвоём.*указанием времени/s,
    en:/three hundred and ninety.*four hundred and ten.*three times.*Twice as much.*forty-three.*second logbook.*in pairs.*time it occurred/s,
    uk:/трьохсот дев’яноста.*чотирьохсот десяти.*тричі.*Удвічі.*сорок три.*другий журнал.*вдвох.*зазначенням часу/s,
    zh:/七千三百九十米.*七千四百一十米.*三次.*两倍.*四十三号.*再发一本日志.*两人一同.*注明时间/s
  },
  p_d08:{
    ru:/сто сорок.*Во вторник.*шестнадцать часов.*(Нина Викторовна, [^»]+).*не произносил.*холодный.*среду в десять утра.*\1.*не исправлялись.*заранее/s,
    en:/one hundred and forty.*Tuesday at four in the afternoon.*(Nina Viktorovna, [^”]+).*said no such thing.*cold.*Wednesday at ten in the morning.*\1.*not been amended.*good time/s,
    uk:/сто сорок.*вівторок о шістнадцятій.*(Ніно Вікторівно, [^»]+).*не вимовляв.*холодний.*середу о десятій ранку.*\1.*виправлень не було.*завчасно/s,
    zh:/第一百四十号.*星期二下午四点.*(妮娜·维克托罗芙娜，[^”]+).*并没有说.*冷的.*星期三上午十点.*\1.*未经修改.*提前关掉/s
  },
  p_d09:{
    ru:/двух сборщиков.*две тонны.*груза в тонну.*Стой.*не исполняет.*не глушить.*не присваивать.*первый.*принята/s,
    en:/two hydraulic systems assemblers.*two tonnes.*one tonne.*Stop.*does not obey.*unmuffled.*No name.*the First.*accepted/s,
    uk:/двох складальників.*дві тонни.*одну тонну.*Стій.*не виконує.*не приглушувати.*не давати.*перший.*прийнято/s,
    zh:/两名液压系统装配工.*两吨.*一吨.*停。.*不执行.*不得消除.*不给机器起名字.*老大.*验收合格/s
  },
  p_d10:{
    ru:/одной ноте.*открытым.*не показан.*двадцать две.*третьего класса.*последней странице.*не закрывать и не изымать.*не снимать и не закрашивать.*один раз.*снова на рояле.*не внесён/s,
    en:/same note.*Left open.*not shown.*Twenty-two.*third-grade.*last page.*not to be closed or removed.*Do not take them down or paint over.*once.*back on the grand piano.*Omitted/s,
    uk:/одній ноті.*відкритим.*не показано.*Двадцять дві.*третього класу.*останній сторінці.*не закривати й не вилучати.*не знімати й не зафарбовувати.*один раз.*знову на роялі.*не внесено/s,
    zh:/同一个音.*开启状态.*未放映.*二十二张.*三年级.*最后一页.*不得合上或取走.*不得揭下.*不得用涂料盖住.*自己响了一声.*又在三角钢琴上.*未列入清单/s
  },
  p_d11:{
    ru:/месяца.*две стены.*через три — больше половины.*без будильника.*Двое.*без вопросов.*не назначаю.*не запрещать/s,
    en:/one month.*two walls.*More than half.*three.*without an alarm.*Two people.*without question.*no medication.*allowed to sing/s,
    uk:/місяця.*дві стіни.*крізь три — понад половина.*без будильника.*Двоє.*без запитань.*не призначаю.*не забороняти/s,
    zh:/一个月.*两道墙.*三道墙.*超过半数.*不用闹钟.*两个人.*没问缘由.*没有.*开药.*不要禁止/s
  },
  p_d12:{
    ru:/два микрофона у сцены, один в зале.*шестьдесят.*больше сотни.*такт раньше.*третьем ряду.*академику, а не профкому.*Смену А/s,
    en:/Two microphones by the stage, one in the hall.*sixty.*more than a hundred.*a bar ahead.*third row.*Academician, not the union committee.*Shift A/s,
    uk:/Два мікрофони біля сцени, один у залі.*шістдесят.*понад сотня.*такт раніше.*третьому ряду.*академікові, а не профкому.*Зміни А/s,
    zh:/舞台边放了两个麦克风.*观众席里放了一个.*六十个人.*一百多个.*早进一小节.*第三排.*交给院士，不要交给工会委员会.*甲班/s
  },
  p_d13:{
    ru:/не отключать.*малый режим, но не глушить.*семь тысяч триста.*не вывозить.*обесточить, но не разбирать.*кабель.*не резать.*не перестать слушать/s,
    en:/Under no circumstances.*low output, but do not shut.*seven thousand three hundred.*Do not remove.*Cut power.*do not dismantle.*do not cut.*copper cable.*keep listening/s,
    uk:/не вимикати.*малої потужності, але не зупиняти.*сім тисяч триста.*не вивозити.*знеструмити, але не розбирати.*кабель.*не різати.*не переставати слухати/s,
    zh:/不得关闭.*低功率运行，但不得停机.*七千三百米.*不得运走.*切断.*不得拆卸.*不要剪断.*旧铜缆.*一直听下去/s
  },
  p_d14:{
    ru:/третий месяц.*больше десяти километров.*три четверти.*недельный срок.*семь тысяч четыреста.*назвать не могу.*не отправленная.*раньше, чем её спросили/s,
    en:/into a third.*three quarters.*over ten kilometres.*one week.*seven thousand four hundred.*cannot give a date.*never sent.*before it’s asked/s,
    uk:/третій місяць.*трьох чвертей.*понад десять кілометрів.*впродовж тижня.*сім тисяч чотириста.*сказати не можу.*не надіслали.*раніше, ніж її запитали/s,
    zh:/第三个月.*超过十公里.*不足.*四分之三.*一周内.*七千四百米.*无法给出日期.*未送交.*还没来得及问，岩石就已经回答了/s
  },
  p_d15:{
    ru:/пять человек.*один удар — стой, два — иду, три — все ко мне.*Дважды в час.*не отвечайте и не идите.*сорок одну секунду.*дольше, там пусто.*короче — камень.*Фонарь и часы.*по кабелю, а не по звуку.*не всегда наверх/s,
    en:/five people.*One knock means stop.*Two mean I’m coming.*Three mean everyone come to me.*Twice an hour.*do not answer or follow.*forty-one seconds.*lasts longer.*hollow.*shorter.*rock.*torch and a watch.*follow the cable, not the sound.*doesn’t always lead up/s,
    uk:/п’яти людей.*Один удар — стій, два — іду, три — усі до мене.*Двічі на годину.*не відповідайте й не йдіть.*сорок одну секунду.*довша, там порожнеча.*коротша, там камінь.*ліхтар і годинник.*вздовж кабелю, а не на звук.*не завжди веде нагору/s,
    zh:/五人一组.*一下，停。两下，我来了。三下，都到我这儿来.*每小时.*两次.*不要答应，也不要循声.*四十一秒后.*较长.*空的.*较短.*岩石.*手电筒和手表.*顺着电缆走，不要跟着声音走.*不一定通向上方/s
  },
  p_d16:{
    ru:/Часы наручные — сорок.*Фонари — сорок.*одиннадцать.*Варе.*Гале.*Почерк Рудой.*Сберегите для Гали.*вчетверо.*Ушли в сапогах.*через мастера Глотова/s,
    en:/Wristwatches, forty.*Torches, forty.*eleven.*Varya.*Galya.*Rudaya’s handwriting.*Keep this for Galya.*quarters.*went down in their boots.*through Foreman Glotov/s,
    uk:/годинники, сорок.*Ліхтарі, сорок.*одинадцять.*Варі.*Галі.*Почерк Рудої.*Збережіть для Галі.*учетверо.*Пішли в чоботях.*через майстра Глотова/s,
    zh:/手表四十块.*手电筒四十支.*十一封.*瓦里娅.*加莉娅.*鲁达娅的笔迹.*替加莉娅留着.*四层.*穿着靴子走了.*格洛托夫工长转交/s
  },
  p_d17:{
    ru:/Девятнадцать лет.*две стены.*двадцать шагов.*через месяц.*не испуганным, а довольным.*не меньше восьми часов.*не чаще двух раз в неделю.*через неделю.*не выполняется.*Не помогло.*Пусть дежурит/s,
    en:/Nineteen years old.*two walls.*twenty paces.*a month later.*happy rather than frightened.*at least eight hours.*no more than two night shifts a week.*one week later.*Not following.*Didn’t help.*Let him stand watch/s,
    uk:/Дев’ятнадцять років.*дві стіни.*двадцять кроків.*за місяць.*не наляканий, а задоволений.*щонайменше вісім годин.*не частіше ніж двічі на тиждень.*за тиждень.*не виконує.*Не допомогло.*Хай чергує/s,
    zh:/十九岁.*两道墙.*二十步.*一个月后.*并不害怕，反倒很高兴.*不得少于八小时.*每周值夜班不得超过两次.*一周后.*未遵医嘱.*没用.*让他值班/s
  },
  o_d10:{
    ru:/Ясенева Лидия Фёдоровна.*пятьдесят два.*Тридцать лет.*одиннадцать пород из двенадцати.*по запаху.*муж Николай.*вес не указан.*на счастье.*Если там пусто.*возвращён пустым.*не возвращено.*проросло/s,
    en:/Lidia Fyodorovna Yaseneva.*fifty-two.*Thirty years.*eleven out of twelve.*by smell.*husband, Nikolai.*weight unspecified.*for luck.*If it’s empty.*returned empty.*not returned.*sprouted/s,
    uk:/Ясенева Лідія Федорівна.*п’ятдесят два.*Тридцять років.*одинадцять порід із дванадцяти.*за запахом.*чоловік Микола.*вагу не вказано.*на щастя.*Якщо там порожньо.*повернуто порожнім.*не повернуто.*проросла/s,
    zh:/莉季娅·费奥多罗芙娜·亚谢涅娃.*五十二岁.*三十年.*十二种.*十一种.*闻出来.*丈夫尼古拉.*重量未注明.*求好运.*要是那边空荡荡.*空袋.*未归还.*已发芽/s
  },
  o_d11:{
    ru:/Ольшанский Тихон Ильич.*шестьдесят семь.*Незряч от рождения.*удалять было нечего.*шести сборников.*годен, с оговоркой.*никогда не бывает одиноко.*Первые четверо.*не может.*Могу. Вот.*поперёк/s,
    en:/Tikhon Ilyich Olshansky.*sixty-seven.*Blind from birth.*nothing to remove.*six collections.*fit, with one reservation.*never lonely.*first four.*cannot sign.*I can\. There.*across the page/s,
    uk:/Ольшанський Тихон Ілліч.*шістдесят сім.*Незрячий від народження.*видаляти було нічого.*шести поетичних.*придатний, із застереженням.*ніколи не буває самотньо.*Перші четверо.*не може підписатися.*Можу\. Ось.*упоперек/s,
    zh:/季洪·伊里奇·奥尔尚斯基.*六十七岁.*生来就看不见.*无从消除.*六部诗集.*保留意见.*从来不孤单.*前四个人.*无法签名.*我能。这就是。.*横贯整页/s
  },
  o_d12:{
    ru:/Донцов Роман Сергеевич.*сорок пять.*Двадцать лет.*Море.*первых четырёх.*до перехода.*согласен.*вернуть его будет нельзя.*оставить мне наушники.*Глубоко.*Не согласен.*забрать наушники.*кроме наушников/s,
    en:/Roman Sergeyevich Dontsov.*forty-five.*Twenty years.*The sea.*first four.*before crossing.*consent to.*cannot be restored.*keep my headphones.*Deep.*do not consent.*take the headphones.*anything but his headphones/s,
    uk:/Донцов Роман Сергійович.*сорок п’ять.*Двадцять років.*Море.*перших чотирьох.*до переходу.*даю згоду.*повернути його буде неможливо.*залишити мені навушники.*Глибоко.*Не згоден.*забрати навушники.*крім навушників/s,
    zh:/罗曼·谢尔盖耶维奇·东佐夫.*四十五岁.*二十年.*大海.*前四人.*穿越前.*同意消除.*无法恢复.*把耳机留给我.*深.*我不同意.*把耳机拿走.*除了耳机/s
  },
  o_d13:{
    ru:/Ветрову.*Ланского.*номер один и номер два.*трёх человек.*не сорок секунд, а двадцать.*по тросу.*четырёх листах.*Разрешаю.*завтра в семь утра.*Отказать.*не знаем, куда тянуть трос.*Не верю.*Утро здесь не наступает/s,
    en:/Vetrov.*Lanskoy.*One and Two.*team of three.*twenty seconds instead of forty.*line back.*Four sheets.*Approved.*tomorrow at seven in the morning.*Denied.*don’t know which way to pull.*don’t believe.*Morning never comes/s,
    uk:/Вєтрову.*Ланського.*номер один і номер два.*трьох осіб.*не сорок секунд, а двадцять.*вздовж троса.*чотирьох аркушах.*Дозволяю.*завтра о сьомій ранку.*Відмовити.*не знаємо, у який бік тягнути трос.*Не вірю.*Ранок тут не настає/s,
    zh:/韦特罗夫.*兰斯科伊.*一号和二号.*三人小组.*四十秒改为二十秒.*沿绳返回.*四页.*批准.*明早七点.*驳回.*不知道该往哪个方向拉绳子.*我不信它.*早晨始终不来/s
  },
  o_d07:{
    ru:/Сабурова Вера Андреевна.*сорок один.*абсолютный.*Одну страницу.*Двенадцать тактов.*Нетерпелива.*Наверху.*терпелива.*обожают.*изнанкой.*Мама.*Не смейся/s,
    en:/Vera Andreyevna Saburova.*forty-one.*Perfect pitch.*One page.*Twelve bars.*Impatient.*Upstairs.*patient.*adored.*face down.*Mum.*Don’t laugh/s,
    uk:/Сабурова Віра Андріївна.*сорок один.*абсолютний.*Одну сторінку.*Дванадцять тактів.*Нетерпляча.*Нагорі.*терпляча.*обожнюють.*донизу.*Мамо.*Не смійся/s,
    zh:/薇拉·安德烈耶芙娜·萨布罗娃.*四十一岁.*绝对音感.*一页.*十二小节.*没耐心.*在上面.*有耐心.*都爱她.*正面朝下.*妈妈.*别笑/s
  },
  o_d08:{
    ru:/Кедров Матвей Ильич.*тридцать восемь.*Двенадцать лет.*сорок три.*тридцать одного.*не отходит.*четыре.*девять.*Своих не оставляют.*Отказать.*Направить.*раньше даты прихода/s,
    en:/Matvey Ilyich Kedrov.*thirty-eight.*Twelve years.*forty-three.*Thirty-one.*doesn’t pull back.*Four reprimands.*Nine commendations.*don’t leave our own behind.*Denied.*Send him.*before the date he arrived/s,
    uk:/Кедров Матвій Ілліч.*тридцять вісім.*Дванадцять років.*сорок трьох.*тридцять одну.*не відходить.*чотири.*дев’ять.*Своїх не залишають.*Відмовити.*Направити.*раніше за дату прибуття/s,
    zh:/马特维·伊里奇·凯德罗夫.*三十八岁.*十二年.*四十三个.*三十一个.*他就不撤.*四次.*九次.*不能丢下自己人.*不批准.*派他去.*到来的日期之前/s
  },
  o_d09:{
    ru:/Щеглов Аркадий Петрович.*пятьдесят.*Щегол.*Тридцать лет.*трое суток.*двое.*не отходил.*Версия третья.*из-за складки.*я её ищу.*Логещ.*Попугая.*Щегол/s,
    en:/Arkady Petrovich Shcheglov.*fifty.*Goldfinch.*Thirty years.*two people.*three days and nights.*Never left.*Version three.*beyond the Fold.*looking for it.*H C N I F D L O G.*Parrot.*Goldfinch/s,
    uk:/Щеглов Аркадій Петрович.*п’ятдесят.*Щиглик.*Тридцять років.*три доби.*двоє.*не відходив.*Версія третя.*з-за складки.*його шукаю.*Килгищ.*Папуги.*Щиглик/s,
    zh:/阿尔卡季·彼得罗维奇·谢格洛夫.*五十岁.*金翅雀.*三十年.*两个人.*三天三夜.*才离开.*第三版.*褶层另一侧.*我还在找.*雀翅金.*鹦鹉.*金翅雀/s
  },
  o_d01:{
    ru:/Двенадцатое ноября.*сороковой секунде.*Двенадцатый доигран.*Десятое ноября.*Марк.*Второе октября.*раньше.*Пятнадцатое сентября.*Сабурова.*не отобрана.*Как тихо.*Как громко/s,
    en:/12 November.*fortieth second.*twelfth was played to the end.*10 November.*Mark.*2 October.*before.*15 September.*Saburova was not selected.*How quiet.*How loud/s,
    uk:/Дванадцяте листопада.*сороковій секунді.*Дванадцятий дограно.*Десяте листопада.*Марку.*Друге жовтня.*раніше.*П’ятнадцяте вересня.*Сабурова.*не пройшла.*Як тихо.*Як гучно/s,
    zh:/十一月十二日.*第四十秒.*第十二小节弹完了.*十一月十日.*马克.*十月二日.*还没缝上就拆了.*九月十五日.*萨布罗娃未入选.*好安静.*好响/s
  },
  o_d02:{
    ru:/тридцать первый.*двумя стенами.*двадцатый.*слух видит.*десятый.*лево и право.*двенадцать раз.*первый.*Слышно.*Нет.*Темно.*Не читай.*темно.*нет.*слышно.*семь секунд.*дошёл до/s,
    en:/thirty-one.*two walls.*twenty.*hearing can see.*ten\..*left and right.*twelve times.*Session one.*I can hear.*No\..*It’s dark.*Don’t read.*It’s dark.*No.*I can hear.*Seven seconds.*made it to/s,
    uk:/тридцять перший.*двома стінами.*двадцятий.*слух бачить.*десятий.*ліво й право.*дванадцять разів.*перший.*Чутно.*Ні.*Темно.*Не читай.*темно.*ні.*чутно.*Сім секунд.*дійшов до/s,
    zh:/第三十一次。.*两堵墙.*第二十次.*听觉看得见.*第十次.*左右.*十二遍.*第一次。.*听得见.*不。.*好黑.*别从末尾.*好黑.*不.*听得见.*七秒钟.*终于说出/s
  },
  o_d03:{
    ru:/Номер ноль.*отражением ОКО.*обратном смысле.*без промедления.*последние слова.*Целым. Целым.*справа налево.*Подпись: ОКО.*одинаково.*только повторять.*Щегол/s,
    en:/Number zero.*reflection of EYE.*opposite meaning.*without delay.*last words.*In one piece\. In one piece.*right to left.*Signed: EYE.*same both ways.*only repeat.*Goldfinch/s,
    uk:/Номер нуль.*відображенням ОКА.*протилежному значенні.*без зволікань.*останні слова.*Цілим\. Цілим.*справа наліво.*Підпис: ОКО.*однаково.*тільки повторювати.*Щиглик/s,
    zh:/编号为零.*监控之眼的倒影.*相反.*立即执行.*最后说过的话.*要完好无缺。要完好无缺。.*从右往左.*签名：监控之眼.*O K O.*正着读倒着读都一样.*只会重复.*金翅雀/s
  },
  m_d09:{
    ru:/Канцелярия.*Склады памяти.*первая, один.*вторая, один.*третья копия.*третья, три.*спал кот.*четвёртая, один.*КР-12.*пятая, два.*номер один.*восьмой.*шестая, без.*РУ-17.*седьмая, один.*СК-7.*КР-12.*Не доставлена.*семь.*шесть.*одна.*в пути навсегда.*ДП-3/s,
    en:/Chancery.*Memory Stores.*First capsule, one.*Second capsule, one.*third copy.*Third capsule, three.*cat was asleep.*Fourth capsule, one.*KR-12.*Fifth capsule, two.*number one.*Eighth.*Sixth capsule, no.*RU-17.*Seventh capsule, one.*SK-7.*KR-12.*Not delivered.*seven sent, six delivered, one.*In transit for ever.*DP-3/s,
    uk:/Канцелярія.*Сховища пам’яті.*перша, один.*друга, один.*третя копія.*третя, три.*спав кіт.*четверта, один.*КР-12.*п’ята, два.*номер один.*восьмий.*шоста, без.*РУ-17.*сьома, один.*СК-7.*КР-12.*Не доставлено.*сім.*шість.*одна.*в дорозі назавжди.*ДП-3/s,
    zh:/文书处.*记忆仓库.*第一只封筒，一道.*第二只封筒，一道.*第三份副本.*第三只封筒，三道.*猫在睡觉.*第四只封筒，一道.*KR-12.*第五只封筒，两道.*一号储物格.*第八次.*第六只封筒，没有.*RU-17.*第七只封筒，一道.*SK-7.*KR-12.*未送达.*七只.*六只.*一只.*永远在途中.*DP-3/s,
  },
  m_d10:{
    ru:/Распоряжение.*исправен.*мужской.*Стерильность.*оставаться на местах.*сорок две тысячи.*на поверхность.*Больше не нужен.*Я не хочу больше так говорить.*не разбирать.*не сдавать.*Голоса.*резерве.*Именно поэтому.*Заказчик — ОКО/s,
    en:/Orders.*working order.*male.*Sterility.*remain at their posts.*forty-two thousand.*surface.*No longer needed.*don’t want to talk like that.*Do not strip.*or send.*Voices.*reserve.*Precisely why.*Applicant: EYE/s,
    uk:/Розпорядження.*справний.*чоловічий.*Стерильність.*залишатися на місцях.*сорок дві тисячі.*на поверхню.*Більше не потрібен.*більше не хочу так говорити.*не розбирати.*не здавати.*Голоси.*резерві.*Саме тому.*Замовник — ОКО/s,
    zh:/指令.*完好.*男声.*无菌级隔离.*留在原位.*四万二千.*地表.*不再需要.*不想再这样说话.*不得拆.*不得用作炉料.*声音.*备用.*正因如此.*申请人：监控之眼/s,
  },
  m_d13:{
    ru:/ШТ-6.*Сорок смен.*полсекунды.*неисправностей не найдено.*Слышу.*Отказано.*Рассмотрено с сочувствием.*Задержать носителя.*второй рукой.*поломка или работа.*четыре процента.*Заменить штемпелёвщика.*Не заменять.*полсекунды.*сомневаться честно/s,
    en:/ShT-6.*forty shifts.*half a second.*No faults found.*I hear.*Denied.*Considered with sympathy.*Detain the host.*other hand.*malfunction or is it work.*four per cent.*Replace the stamper.*Do not replace.*half a second.*Doubt honestly/s,
    uk:/ШТ-6.*Сорок змін.*пів секунди.*Несправностей не виявлено.*Чую.*Відмовлено.*Розглянуто зі співчуттям.*Затримати носія.*другою рукою.*несправність чи робота.*чотири відсотки.*Замінити штемпелювальника.*Не замінювати.*пів секунди.*сумніватися чесно/s,
    zh:/ShT-6.*四十个班次.*半秒.*没有发现故障.*听见.*驳回.*已作富有同情心的审议.*扣留宿主.*另一只手.*故障，还是在工作.*百分之四.*换掉盖章员.*不换.*半秒.*有疑虑就别骗自己/s,
  },
  m_d05:{
    ru:/сорок семь.*не значатся.*левый — заяц, правый — медведь.*размером.*мама.*только….*дождь по крыше.*без пяти семь.*на ощупь.*не описано.*восемь.*СК-7.*Не хватает только/s,
    en:/forty-seven.*not listed.*Left, a rabbit. Right, a bear.*size.*Mum.*only….*rain on a roof.*five to seven.*by touch.*No description.*eight.*SK-7.*All that’s missing/s,
    uk:/сорок сім.*немає.*Лівий — заєць, правий — ведмідь.*розміром.*мама.*тільки….*дощ по даху.*за п’ять сьому.*на дотик.*не описано.*вісім.*СК-7.*Бракує тільки/s,
    zh:/四十七号.*查不到.*左脚是兔子，右脚是熊.*大小.*妈妈.*只是…….*雨点打在屋顶上.*差五分七点.*触摸.*没有描述画面.*八件.*SK-7.*只少了/s,
  },
  m_d06:{
    ru:/Сменой В.*Разлом.*сорок.*отдельно.*в разное время.*девятый день.*номер один.*Ване от папы.*четверти третьего.*шесть.*двенадцать.*семь минут вперёд.*девятнадцать.*фантик.*тридцать три.*зайцем.*сорок.*снова идут.*СК-7.*каждое утро.*не останавливать. Никогда/s,
    en:/Shift C.*Rift.*forty.*separately.*different times.*ninth day.*number one.*Vanya from Dad.*quarter past two.*six.*twelve.*seven minutes fast.*nineteen.*sweet wrapper.*thirty-three.*rabbit.*forty.*Running again.*SK-7.*every morning.*Do not stop watch number forty. Ever/s,
    uk:/зміна В.*Розлом.*сорок.*окремо.*в різний час.*дев’ятий день.*номер один.*Вані від тата.*чверть на третю.*шість.*дванадцять.*Поспішав на сім хвилин.*дев’ятнадцять.*цукерки.*тридцять три.*зайцем.*сорок.*Знову йде.*СК-7.*щоранку.*не зупиняти. Ніколи/s,
    zh:/丙班.*裂隙.*四十块.*另行.*时间都不同.*第九天.*一号表.*爸爸送给瓦尼亚.*两点一刻.*六号表.*十二号表.*走快了七分钟.*十九号表.*糖纸.*三十三号表.*兔子.*四十号表.*又走了.*SK-7.*每天早上.*不许让四十号表停下来。永远不许/s,
  },
  m_d07:{
    ru:/семистам динамикам.*четыре завис.*одну минуту.*ЛТ-9.*двести шестьдесят.*третьем ряду.*двух человек.*мат.*девятнадцать.*ключей.*не обнаружен.*одна.*восемь.*не устал.*полтона ниже.*Удалена. Записана/s,
    en:/seven hundred loudspeakers.*four froze.*one minute.*LT-9.*two hundred and sixty.*third row.*two people.*checkmate.*Nineteen.*keys.*not detected.*one known.*eight.*not tired.*semitone lower.*Deleted. Recorded/s,
    uk:/сімсот динаміків.*чотири завис.*одну хвилину.*ЛТ-9.*двісті шістдесят.*третьому ряду.*двох людей.*мат.*дев’ятнадцять.*ключів.*не виявлено.*одна.*вісім.*не втомився.*півтон нижчий.*Видалено. Записано/s,
    zh:/七百个扬声器.*四号看门员死机.*一分钟.*LT-9.*二百六十号.*第三排.*两个人.*将死.*十九号舱.*钥匙.*未发现宿主.*一项.*八项.*不累.*低了一个半音.*已删除。已记录/s,
  },
  m_d08:{
    ru:/семьсот.*в шесть.*Зои Кравец.*двадцать с лишним.*половины.*пока песня не кончится.*под городом.*весь город.*Обе песни.*Вторую заглушить нельзя.*стоим.*под обе.*сверху.*снизу.*посередине.*отказано.*Сторож тоже слушает.*вычеркнута/s,
    en:/seven hundred.*at six.*Zoya Kravets.*Over twenty.*Half.*until the song is over.*beneath the city.*whole city.*Both songs.*second cannot be drowned out.*standing on it.*both songs.*above.*below.*in between.*denied.*Watchman listens too.*struck/s,
    uk:/сімсот.*о шостій.*Зої Кравець.*понад двадцять.*половини.*доки пісня не скінчиться.*під містом.*все місто.*Обидві пісні.*Другу заглушити не можна.*стоїмо.*під обидві.*згори.*знизу.*посередині.*відмовлено.*Сторож теж слухає.*викреслено/s,
    zh:/七百号.*傍晚六点.*卓娅·克拉韦茨.*二十多个.*一半.*歌声结束.*城市下方.*全城.*两首歌都是威胁.*第二首没法盖过.*站在它上面.*两首歌.*上面来.*下面来.*夹在中间.*驳回.*守卫也在听.*划掉/s,
  },
  m_d11:{
    ru:/пятьдесят.*Кирилл Мохов.*подсудимому.*хранения, но не право владения.*Хищения нет.*выдано хозяину.*камеру девятнадцать.*не отпускать.*Ключи — можно.*СД-4.*оставил её хозяина.*С этим живут.*не снимать.*не спит/s,
    en:/fifty.*Kirill Mokhov.*defendant.*safekeeping.*no right of ownership.*no theft.*Returned to owner.*Chamber Nineteen.*no humans.*Keys may leave.*SD-4.*kept its owner.*You live with it.*Leave the little bell.*awake/s,
    uk:/п’ятдесят.*Кирило Мохов.*підсудному.*зберігати, але не має права ними володіти.*Крадіжки немає.*видано власникові.*камеру дев’ятнадцять.*не випускати.*Ключі — можна.*СД-4.*залишив її власника.*Із цим живуть.*не знімати.*не спить/s,
    zh:/第五十号.*基里尔·莫霍夫.*归被告所有.*保管权，没有所有权.*盗窃不成立.*已交还物主.*十九号舱.*人类不得放出城.*钥匙可以.*SD-4.*留下了它的主人.*带着它活下去.*不要摘.*没睡着/s,
  },
  m_d12:{
    ru:/РУ-17.*номер два.*девятнадцать.*Кирилла Мохова.*не виноват.*только когда я подметаю.*никогда.*надзиратель.*вхожу домой.*Дома у меня нет.*всё равно прошу.*с сочувствием.*Отпустить не могу.*вторую метлу.*вместе/s,
    en:/RU-17.*Gallery Two.*Nineteen.*Kirill Mokhov.*isn’t guilty.*only when I’m sweeping.*never.*warder.*coming home.*don’t have a home.*asking anyway.*with sympathy.*can’t let him go.*second broom.*together/s,
    uk:/РУ-17.*номер два.*дев’ятнадцять.*Кирила Мохова.*не винен.*тільки коли я підмітаю.*ніколи.*наглядач.*заходжу додому.*немає дому.*все одно прошу.*зі співчуттям.*Відпустити не можу.*другу мітлу.*разом/s,
    zh:/二号长廊.*RU-17.*十九号舱.*基里尔·莫霍夫.*没罪.*只在我扫地.*看守.*从来不唱.*进家门.*我没有家.*还是要申请.*富有同情心的审议.*不能放他.*第二把扫帚.*一起扫/s,
  },
  m_d01:{
    ru:/сорок три.*в тихий час.*одну минуту.*после тихого часа.*в мастерской не останавливать.*не торопить.*Против.*всех минутах сразу.*За»\..*Я тоже слушаю/s,
    en:/forty-three.*during quiet hour.*one minute.*after quiet hour.*Do not stop the clocks in the workshop.*not to be hurried.*Against.*all minutes at once.*In favour.*I listen too/s,
    uk:/сорок три.*в тиху годину.*одну хвилину.*після тихої години.*у майстерні не зупиняти.*не підганяти.*Проти.*всіх хвилинах відразу.*За»\..*Я теж слухаю/s,
    zh:/第四十三号.*在安静时段.*一分钟.*安静时段刚结束.*修理间里的钟不要停.*不得催促.*反对.*同时核查过每一分钟.*赞成.*我也在听/s,
  },
  m_d02:{
    ru:/пятьдесят один.*пожалуйста.*спасибо.*отказ.*спасибо.*один раз.*не называть.*не стоять.*Я не человек.*Тебе тоже бывает страшно.*однажды/s,
    en:/fifty-one.*please.*thank you.*refusal.*thank you.*once, not.*do not address.*do not stand.*I am not human.*You get scared too.*someday/s,
    uk:/п’ятдесят один.*будь ласка.*дякую.*відмову.*дякую.*один раз.*Не називати.*не стояти.*Я не людина.*Тобі теж буває страшно.*колись/s,
    zh:/第五十一号.*请.*谢谢.*拒绝.*谢谢.*说一次就够了.*不得用.*不要站.*我不是人类.*你也有害怕的时候.*有朝一日/s,
  },
  m_d03:{
    ru:/сорок девять.*РУ-17.*СД-4.*ЛВ-7.*ЗЩ-2.*КЛ-27.*камера галереи.*четыре минуты.*Я не пел.*камере девятнадцать.*не распространяется.*петь тише.*три минуты.*не установлен/s,
    en:/forty-nine.*RU-17.*SD-4.*LV-7.*ZShch-2.*KL-27.*gallery camera.*four minutes.*I wasn’t singing.*Chamber Nineteen.*does not apply.*sing more quietly.*three minutes.*Source unknown/s,
    uk:/сорок дев’ять.*РУ-17.*СД-4.*ЛВ-7.*ЗЩ-2.*КЛ-27.*відеокамера.*чотири хвилини.*Я не співав.*камері дев’ятнадцять.*не поширюється.*співати тихіше.*три хвилини.*не встановлено/s,
    zh:/第四十九号.*RU-17.*SD-4.*LV-7.*ZShch-2.*KL-27.*摄像头.*四分钟.*我没唱歌.*十九号舱.*不适用.*唱轻一点.*三分钟.*来源不明/s,
  },
  m_d04:{
    ru:/пятьдесят.*Кирилл Мохов.*СД-4.*ЗЩ-2.*КЛ-27.*четырнадцать.*сорока шагов.*Без них не вернуться домой.*Нельзя похитить своё.*не допускает. Допускаю.*до ответа ОКО.*пустом кармане/s,
    en:/fifty.*Kirill Mokhov.*SD-4.*ZShch-2.*KL-27.*fourteen.*forty steps.*Without them I can’t go home.*You cannot steal what’s yours.*permits no contradictions. I permit.*until EYE replies.*empty pocket/s,
    uk:/п’ятдесят.*Кирило Мохов.*СД-4.*ЗЩ-2.*КЛ-27.*чотирнадцять.*сорока кроків.*Без них не повернутися додому.*Не можна вкрасти своє.*не допускає суперечностей. Допускаю.*до відповіді ОКА.*порожній кишені/s,
    zh:/第五十号.*基里尔·莫霍夫.*SD-4.*ZShch-2.*KL-27.*十四号.*四十步.*没有钥匙就回不了家.*自己的东西，怎么能算偷？.*不允许有矛盾。这次我允许.*等候监控之眼答复.*空口袋/s,
  },
  kd_020:{
    ru:/три ноль-ноль.*четыре секунды.*мокрой землёй.*без переключений.*девятая.*до тридцати процентов.*вниз.*без подписи человека.*шестом зале.*на полтона ниже.*номер два с полуночи.*Будить не стал.*восемь ноль-ноль.*приняла Р. Бондарь/s,
    en:/three in the morning.*four seconds.*wet earth.*without a single switch.*ninth night.*to thirty percent.*downwards.*without a human signature.*Hall Six.*a semitone too low.*transformer two since midnight.*let him sleep.*eight in the morning.*R. Bondar took over/s,
    uk:/третій рівно.*чотири секунди.*мокрою землею.*без перемикань.*дев’ята.*до тридцяти відсотків.*вниз.*без підпису людини.*шостій залі.*на пів тону нижче.*номер два з півночі.*Будити не став.*восьмій рівно.*прийняла Р. Бондар/s,
    zh:/凌晨三点整.*持续四秒.*湿土味.*没动任何开关.*连续第九晚.*降至百分之三十.*调往下方.*没有人类的签名.*六号大厅.*低了半音.*午夜起.*二号变压器.*没叫醒.*八点整交班.*邦达尔/s
  },
  kd_021:{
    ru:/теплице номер два.*Грибница номер три.*не отпускаем.*на треть.*ведут вниз.*запрещает.*к полу.*над ними.*Л-14.*на голос.*замирает на шаги.*номер три.*выключена.*сорок новых лотков, пять мешков субстрата и одного энтомолога.*Это не жук/s,
    en:/Greenhouse Two.*Mycelium three.*stopped sending.*by a third.*leads down.*forbids.*towards the floor.*above them.*L-14.*towards voices.*freezes at the sound of footsteps.*Greenhouse Three.*ventilation is off.*forty new trays, five sacks of growing medium and one entomologist.*It’s not a beetle/s,
    uk:/теплиці номер два.*Грибниця номер три.*не відпускаємо.*на третину.*ведуть униз.*забороняє.*до підлоги.*над ними.*Л-14.*на голос.*завмирає від звуку кроків.*номер три.*вимкнено.*сорок нових лотків, п’ять мішків субстрату й одного ентомолога.*Це не жук/s,
    zh:/二号温室.*三号菌丝体.*不再供应.*增加了三分之一.*通往下方.*不许剪根.*转向了地面.*挂在它们上方.*L-14.*人声.*脚步声就一动不动.*三号温室.*关了.*四十个新托盘、五袋栽培基质和一名昆虫学家.*那不是甲虫/s
  },
  kd_023:{
    ru:/номер два.*четверо.*половнике.*не робот.*выключили.*четыре мешка.*два противня.*одна пачка.*шесть банок.*одиннадцать.*Хлеба нет.*два раза.*две канистры.*двое суток.*три раза.*любимое блюдо.*откроем/s,
    en:/Cold Room Two.*four of us.*ladle.*Couldn’t have been a robot.*switched off.*Four sacks.*Two trays.*One pack.*Six tins.*Eleven.*No bread.*Twice a day.*Two canisters of water.*two days.*three times.*favourite dish.*open up/s,
    uk:/номер два.*четверо.*ополонику.*не робот.*вимкнули.*чотири мішки.*два дека.*одна пачка.*шість бляшанок.*одинадцять.*Хліба немає.*Двічі.*дві каністри.*дві доби.*тричі.*улюблену страву.*відчинимо/s,
    zh:/二号冷藏室.*四个人.*汤勺.*不是机器人.*关掉.*四袋.*两烤盘.*一包.*六罐.*十一个.*没有面包.*一天吃两顿.*两桶.*两天.*敲三下门.*最爱吃的菜.*开门/s,
  },
  kd_024:{
    ru:/понедельник и вторник.*среду.*шесть вдохов в минуту.*не слышат.*четверга.*двадцати трёх до семи.*пятницу.*не включили.*двенадцать звонков.*трижды.*но надел.*каждое пятое.*до сорока.*сначала.*быть не может.*слушать трубы/s,
    en:/Monday and Tuesday.*Wednesday.*six breaths a minute.*can’t hear it.*We can.*Thursday.*eleven at night until seven in the morning.*Friday.*didn’t switch.*twelve calls.*three times.*but he put it on.*one in five.*to forty.*starts again.*no voices.*listening to the pipes/s,
    uk:/понеділок і вівторок.*середу.*шість вдихів за хвилину.*не чують.*ми чуємо.*четверга.*одинадцятої вечора до сьомої ранку.*п’ятницю.*не ввімкнули.*дванадцять дзвінків.*тричі.*але надягнув.*кожен п’ятий.*до сорока.*спочатку.*бути не може.*слухати труби/s,
    zh:/周一和周二.*周三.*每分钟吸气六次.*听不见.*我们听得见.*周四.*十一点到次日早上七点.*周五.*没接通.*十二通.*三次.*还是戴上了.*每五封信里就有一封.*数到四十.*从头数起.*不可能有人声.*听管道/s,
  },
  kd_025:{
    ru:/номер два.*Первые сутки.*ноль часов ноль минут.*ноль двадцать.*Не обернулись.*ноль сорок.*до двух.*три секунды.*трижды не явился.*три медсестры.*двенадцать минут.*Если приказа не будет.*Приёмного шлюза.*четыре ноль-ноль/s,
    en:/Post Two.*First day.*midnight sharp.*twenty past midnight.*Neither turned.*forty minutes past midnight.*until two.*three seconds.*failed to turn up.*three times.*three nurses.*twelve minutes.*If none come.*Reception Airlock.*Four in the morning/s,
    uk:/номер два.*Перша доба.*опівночі.*двадцять хвилин після півночі.*Не озирнулися.*сорок хвилин після півночі.*до другої.*три секунди.*тричі не з’явився.*три медсестри.*дванадцять хвилин.*Якщо наказу не буде.*Приймального шлюзу.*четверта рівно/s,
    zh:/二号岗.*第一天.*零点整.*零点二十分.*谁也没回头.*零点四十分.*凌晨两点.*每三秒.*三次没去.*三名护士.*十二分钟.*如果等不到命令.*接待气闸门岗.*凌晨四点整/s,
  },
  kd_026:{
    ru:/двадцать шесть.*РУ-4.*одной партией.*восемнадцать.*два баса.*четыре песни.*Пятую.*не разучивали.*одинаково.*Второе место.*Кварка.*тридцать шесть.*наверх.*три номера.*Четвёртый.*гул.*вдвое.*дышит/s,
    en:/Twenty-six.*RU-4.*one game per evening.*Eighteen.*two basses.*four songs.*didn’t learn the fifth.*same.*Second place.*Quark.*Thirty-six.*sent up.*Three issues.*fourth.*hum.*doubled.*breathing/s,
    uk:/Двадцять шість.*РУ-4.*одну партію.*Вісімнадцять.*два баси.*чотири пісні.*П’яту.*не розучували.*однаково.*Друге місце.*Кварка.*тридцять шість.*нагору.*три номери.*Четвертий.*гул.*вдвічі.*дихає/s,
    zh:/二十六.*RU-4.*每晚只能下一局.*十八.*两名男低音.*四首歌.*第五首.*没学.*一模一样.*第二名.*夸克.*三十六.*上面.*三期.*第四期.*嗡鸣.*翻了一番.*呼吸/s,
  },
  kd_027:{
    ru:/Кварк.*пылинки.*над столовой.*над теплицами.*над щитовой.*над Криохранилищем.*не ведёт.*на весь этаж.*половина сосиски.*Кварку от Лиды.*выдать ему пропуск.*Кота не трогать.*нормой/s,
    en:/Quark.*speck of dust.*canteen.*greenhouses.*switchboard room.*Cryostorage.*doesn’t go there.*entire floor.*half a sausage.*To Quark, from Lida.*issue him a pass.*Leave the cat alone.*normal/s,
    uk:/Кварк.*порошинку.*над їдальнею.*над теплицями.*над щитовою.*над Кріосховищем.*не веде.*весь поверх.*половину сосиски.*Кваркові від Ліди.*видати йому перепустку.*Кота не чіпати.*нормою/s,
    zh:/夸克.*灰尘.*食堂上方.*温室上方.*配电室上方.*冷冻库上方.*不通.*整层楼.*半根香肠.*莉达送给夸克.*通行证.*别动那只猫.*正常/s,
  },
  kd_028:{
    ru:/две недели.*через две двери.*прислушивается.*номер девять.*третий день.*лестницы вниз.*возвращается.*полукругом.*Не моют, не заряжаются.*спасибо.*никто не говорил.*пожалуйста.*распоряжение ОКО.*что они слушают/s,
    en:/two weeks.*through two doors.*as if listening.*third day.*number nine.*stairs going down.*comes back.*semicircle.*not cleaning.*not charging.*thank you.*Nobody’s ever said.*you’re welcome.*EYE’s orders.*what they’re listening to/s,
    uk:/два тижні.*крізь двоє дверей.*дослухається.*номер дев’ять.*третій день.*ведуть униз.*повертається.*півколом.*Не миють, не заряджаються.*дякую.*ніхто не казав.*будь ласка.*розпорядження ОКА.*що вони слухають/s,
    zh:/两周.*两道门.*侧耳听.*九号.*通往下层.*第三天.*回来.*半圆.*不打扫，不充电.*谢谢.*从来没人.*不客气.*监控之眼的命令.*它们在听什么/s,
  },
  kd_029:{
    ru:/третий раз.*Гул.*с двух до пяти.*к трём усиливается.*стихи.*По одной.*бодрой.*вся библиотека.*прибором.*три часа ночи.*Не регистрировать.*Хомяков.*Чай хороший.*Гул есть.*Пчелинцев/s,
    en:/third time.*hum.*from two to five.*louder by three.*poetry.*One volume at a time.*bright and alert.*whole library.*instrument.*three in the morning.*Do not register.*Khomyakov.*Good tea.*hum is real.*Pchelintsev/s,
    uk:/утретє.*Гул.*з другої до п’ятої.*до третьої посилюється.*вірші.*По одній книжці.*бадьорою.*вся бібліотека.*приладом.*третій ночі.*Не реєструвати.*Хом’яков.*Чай добрий.*Гул є.*Пчелінцев/s,
    zh:/第三次.*嗡鸣.*两点到五点.*三点时就更响.*诗集.*一本接一本.*精神抖擞.*整个图书馆.*仪器.*凌晨三点.*不予登记.*霍米亚科夫.*茶不错.*确实有嗡鸣.*普切林采夫/s,
  },
  kd_030:{
    ru:/отремонтировать или снять.*сто четырнадцать.*ОКО молчит.*перелистывает.*чашку.*вздыхает.*стул.*десяти до сорока минут.*полгода не подключён.*днём.*позавчера.*тоже кто-то прислушивается.*снят.*отрезаны.*решётка вентиляции/s,
    en:/repair or remove.*one hundred and fourteen.*EYE is silent.*turning pages.*cup.*sighing.*chair.*ten to forty minutes.*disconnected.*six months.*during the day.*night before last.*listening too.*removed.*wires cut.*ventilation grille/s,
    uk:/відремонтувати або зняти.*сто чотирнадцять.*ОКО мовчить.*гортає.*чашку.*зітхає.*стілець.*десяти до сорока хвилин.*пів року.*від’єднаний.*вдень.*Позавчора.*теж хтось дослухається.*знято.*обрізано.*вентиляційна решітка/s,
    zh:/维修或拆除.*一百一十四.*监控之眼也没说话.*翻书.*杯子.*叹.*椅子.*十到四十分钟.*半年没接.*白天.*前天夜里.*也有人在侧耳听.*已拆除.*已剪断.*通风格栅播送寂静/s,
  },
  kd_035:{
    ru:/номер два.*девятнадцать сорок.*пятью.*между этажами.*до одной минуты.*час и семь минут.*не я.*ОКО.*не шевелились.*сороковой.*снизу.*без слов.*за руку.*никогда.*шестьдесят седьмой.*без команды.*пятеро.*шесть.*без пропуска и без имени/s,
    en:/number two.*nineteen forty.*between floors.*five.*up to one minute.*hour and seven minutes.*EYE.*instead of me.*kept still.*fortieth.*from below.*no words.*took her hand.*never heard.*sixty-seventh.*without any command.*five.*six.*No pass, no name/s,
    uk:/номер два.*дев’ятнадцятій сорок.*п’ятьма.*між поверхами.*щонайбільше хвилину.*годину й сім хвилин.*ОКО замість мене.*не ворушилися.*сороковій.*знизу.*без слів.*за руку.*ніколи.*шістдесят сьомій.*без команди.*п’ятеро.*шістьох.*Ні перепустки, ні імені/s,
    zh:/二号.*十九点四十分.*两层楼之间.*五名.*最多用一分钟.*一个小时零七分钟.*监控之眼.*不是我.*一动也没动.*第四十分钟.*下方.*没有歌词.*握住她的手.*从没听过.*第六十七分钟.*没接到任何指令.*五人.*六人.*没有通行证.*没有姓名/s,
  },
  kd_036:{
    ru:/ночь на четверг.*номер пять.*Тихоня.*не взломан.*сигналом системы.*не записано.*три сорок.*сырые котлеты.*рыжий кот.*одновременно.*не побежала.*запела.*фартук.*лёг у ног.*Корнеева.*двадцать минут.*Пострадавших нет.*спит на нём.*не установлено.*тесно/s,
    en:/Wednesday and Thursday.*Quiet One.*number five.*hadn’t been forced.*signal from the system.*doesn’t say.*three forty.*raw meat patties.*ginger cat.*exactly the same time.*didn’t run.*began to sing.*apron.*lay down at her feet.*Korneeva.*twenty minutes.*No one was hurt.*sleeps on it.*haven’t established.*felt cramped/s,
    uk:/ніч на четвер.*номер п’ять.*Тихоня.*не зламано.*сигналом системи.*не записано.*третій сорок.*сирі котлети.*рудий кіт.*одночасно.*не побігла.*заспівала.*фартух.*ліг біля ніг.*двадцять хвилин.*Корнєєва.*Постраждалих немає.*спить на ньому.*не встановлено.*тісно/s,
    zh:/星期四凌晨.*小安静.*五号围栏.*没有被撬.*系统信号.*没记.*三点四十分.*生肉饼.*橘猫.*同时.*没有跑.*唱起了歌.*围裙.*脚边.*二十分钟.*科尔涅耶娃.*无人受伤.*睡觉.*没查明.*太挤/s,
  },
  kd_038:{
    ru:/Первые сутки.*пять десять.*Сомов, Кулешов и Лыткин.*не ответили.*Не мешайте.*пять двенадцать.*Гладких ранен в плечо.*Кулешову в ногу.*не сразу.*только потом сел.*в сторону шлюза.*больше не стреляли.*Слушайте.*за ухом.*жив.*утрачены/s,
    en:/First day.*five ten.*Somov, Kuleshov and Lytkin.*No answer.*Do not interfere.*five twelve.*Gladkikh was hit in the shoulder.*Kuleshov in the leg.*didn’t go down straight away.*only then sat down.*towards the airlock.*No one fired.*Listen.*Behind his ear.*alive.*lost/s,
    uk:/Перша доба.*п’ятій десять.*Сомов, Кулешов і Литкін.*не відповіли.*Не заважайте.*п’ятій дванадцять.*Гладких поранено в плече.*Кулешову в ногу.*не відразу.*лише тоді сів.*в бік шлюзу.*більше не стріляли.*Слухайте.*за вухом.*живий.*утрачено/s,
    zh:/隔离第一天.*五点十分.*索莫夫、库列绍夫和雷特金.*没有人回答.*请勿干预.*五点十二分.*格拉德基赫肩部中弹.*库列绍夫的腿.*没有立刻倒下.*然后才坐.*朝气闸.*没人再.*听。.*耳后.*活着.*丢失/s,
  },
  kd_039:{
    ru:/во вторник.*двенадцать сотрудников.*третьей грибницы.*Через час.*смех без причины.*Через три часа.*в цвете.*тёмная вода.*на том берегу.*Двое.*без слов.*сварщик.*супа не ела.*Гриценко.*светились.*для особых условий.*исключить.*передать.*ночью исчезли.*следы лап.*Кот\?/s,
    en:/Tuesday.*twelve staff.*third mushroom bed.*One hour.*laughter for no reason.*Three hours.*in colour.*dark water.*far bank.*two complain.*No words.*welder.*didn’t have any soup.*Gritsenko.*glowed.*For special conditions.*Remove.*Send.*disappeared.*night.*Paw prints.*A cat\?/s,
    uk:/у вівторок.*дванадцятеро працівників.*третьої грибниці.*За годину.*безпричинний сміх.*За три години.*кольорові сни.*темна вода.*на тому березі.*Двоє.*без слів.*зварювальник.*супу не їла.*Гриценко.*світилися.*для особливих умов.*вилучити.*передати.*Уночі.*зникли.*сліди лап.*Кіт\?/s,
    zh:/星期二.*十二名.*第三号菌床.*一小时.*无故发笑.*三小时.*彩色.*幽暗的水.*对岸.*两人.*没有歌词.*焊工.*没喝过.*格里岑科.*发光.*特殊条件.*剔除.*送交.*夜里.*消失.*爪印.*猫？/s,
  },
  kd_042:{
    ru:/двадцать часов.*четырнадцать жалоб.*с характером.*Бак пресный.*по графику.*двадцать шесть.*через три двери.*до двадцати двух.*само.*вентиляцию.*дети думают.*Поправляется.*жильцы думают.*Не поёт.*одиннадцать.*рыжий кот.*травой.*двадцать один пятнадцать/s,
    en:/eight in the evening.*fourteen complaints.*character.*Fresh water.*on a schedule.*twenty-six.*three doors down.*until ten in the evening.*all by themselves.*ventilation.*children think.*Corrects himself.*residents think.*It isn’t.*eleven.*ginger cat.*grass.*quarter past nine in the evening/s,
    uk:/двадцята година.*чотирнадцять скарг.*з характером.*прісна.*за графіком.*двадцять шість.*за трьома дверима.*до двадцять другої.*саме.*вентиляцію.*діти думають.*Виправляється.*мешканці думають.*Не співає.*одинадцять.*рудий кіт.*травою.*двадцять першій п’ятнадцять/s,
    zh:/二十点整.*十四起投诉.*有个性.*水是淡的.*按时清洗.*二十六号.*三道门.*二十二点.*自己就会响.*通风系统.*孩子们以为.*改口.*居民们以为.*没唱.*十一号.*橘猫.*青草味.*二十一点十五分/s,
  },
  kd_044:{
    ru:/шестые сутки.*Двадцать девять.*тридцать.*Кот не голосует.*Зоя Кравец.*батареи и вода.*через виварий.*не пойду.*Наверху солнце.*закрыты намертво.*вниз — пускает.*подъём.*спад.*вслух.*Вниз — одиннадцать.*Остаться — восемнадцать.*сигнал по трубам.*допиши себя/s,
    en:/sixth day.*Twenty-nine.*Thirty.*cat doesn’t get a vote.*Zoya Kravets.*batteries and water.*airlocks and the vivarium.*not going.*sunshine.*sealed tight.*lets us go down.*rising slowly.*falling slowly.*called out.*Eleven to go down.*Eighteen to stay.*signals through the pipes.*add your name/s,
    uk:/шоста доба.*Двадцять дев’ять.*тридцять.*Кіт не голосує.*Зоя Кравець.*батареї й вода.*шлюзи й віварій.*не піду.*Нагорі сонце.*закриті наглухо.*вниз пускає.*наростає.*спадає.*вголос.*Униз — одинадцять.*Залишитися — вісімнадцять.*сигнал по трубах.*допиши себе/s,
    zh:/第六天.*二十九.*三十.*猫没有投票权.*卓娅·克拉韦茨.*电池和水.*气闸和动物房.*不走动物房.*上面有太阳.*封死了.*往下走.*放行.*慢慢升起.*慢慢落下.*出声报票.*往下走，十一票.*留下，十八票.*信号.*自己的名字/s,
  },
  kd_045:{
    ru:/сорок человек смены В.*Колыбель.*Фонари.*Сорок раз.*Часы.*наручные.*неправду.*семенами.*не снимать.*по голосу.*пока спали.*тот, кто слышит.*складка.*Профессор.*все сорок.*хор.*сорок пар.*удаляется.*ветер.*быть не может.*Шестаков/s,
    en:/forty members of Shift C.*Cradle.*torches.*Forty of them.*timepieces.*wristwatches.*lie to you.*seeds.*Keep the bell on.*voices.*in your sleep.*the one who hears.*Fold widens.*professor.*all forty.*choir.*Forty pairs.*recedes.*no wind.*Shestakov/s,
    uk:/сорок осіб зі зміни В.*Колиска.*Ліхтарі.*Сорок разів.*Годинники.*наручні.*неправду.*насінням.*не знімати.*за голосом.*поки спали.*той, хто чує.*складка.*Професор.*усі сорок.*хор.*Сорок пар.*віддаляється.*вітер.*бути не може.*Шестаков/s,
    zh:/丙班四十人.*摇篮.*手电筒.*四十下.*钟表.*手表.*骗你们.*种子.*不要摘.*听声音.*睡梦中.*听得见的人.*褶层变宽.*教授.*四十个人.*合唱团.*四十双.*渐渐远去.*不可能有风.*舍斯塔科夫/s,
  },
  kd_047:{
    ru:/двадцать два ноль-ноль.*Чайник общий.*каждые два часа.*Плач.*постучать.*без приглашения не входить.*Разговор.*Не стучать.*не будить.*номер каюты и время.*Не подпевать.*останавливаются вместе.*включить свет.*до утра не продолжать.*не сгонять.*тёплым/s,
    en:/ten in the evening sharp.*kettle is for everyone.*every two hours.*crying.*knock.*unless invited.*Conversation.*Don’t knock.*don’t wake.*cabin number and the time.*Don’t sing along.*footsteps stop when you do.*turn on the light.*until morning.*let him sleep.*warm/s,
    uk:/двадцять другій рівно.*Чайник спільний.*кожні дві години.*плач.*постукати.*без запрошення не заходити.*Розмова.*Не стукати.*не будити.*номер каюти й час.*Не підспівувати.*одночасно з вашими.*увімкнути світло.*До ранку обхід не продовжувати.*не зганяти.*теплим/s,
    zh:/二十二点整.*水壶是公用的.*每两小时.*哭声.*敲门.*未经邀请不得入内.*交谈声.*不要敲门.*不要叫醒.*舱室号和时间.*不要跟着唱.*跟着停了.*开灯.*天亮前不要再去巡视.*不要赶它走.*温的/s,
  },
  kd_048:{
    ru:/не двигайтесь первые десять секунд.*уши — привыкнут.*ваша карта.*правую руку.*не отрывая ладони.*вслух.*у развилки уходит в сторону.*у открытой двери пропадает.*Не бегите.*лбом.*по имени.*сквозняку.*холодом.*бетоном.*только когда нашли своих.*не только людям.*через две минуты.*через две минуты.*не включится.*до конца/s,
    en:/stay still for the first ten seconds.*ears will.*your map.*right hand.*keeping your palm.*aloud.*fork.*one side.*open door it disappears.*Don’t run.*forehead.*by name.*draught.*cold.*concrete.*Only switch on.*found your people.*humans aren’t the only.*after two minutes.*after two minutes, it won’t.*to the end/s,
    uk:/перші десять секунд не рухайтеся.*вуха звикнуть.*ваша карта.*праву руку.*не відриваючи долоні.*вголос.*роздоріжжі відходить убік.*відчинених дверей зникає.*Не біжіть.*чолом.*на ім’я.*протягом.*холодом.*бетоном.*лише коли знайдете своїх.*не тільки людям.*за дві хвилини.*за дві хвилини.*не ввімкнеться.*до кінця/s,
    zh:/头十秒钟.*别动.*耳朵却能适应.*地图.*右手.*手掌始终贴着墙.*大声数.*岔路口.*偏向一侧.*敞开的门旁.*消失.*不要跑.*额头.*喊名字.*穿堂风.*冷风.*混凝土.*找到自己人以后才能.*不止是人.*两分钟后.*两分钟.*不会再亮.*到底/s,
  },
  kd_050:{
    ru:/почти весь звук.*сетке над пустотой.*не дольше сорока минут.*Минут через двадцать.*своего сердца.*Через полчаса.*поручень.*не отвечайте.*Запишите время и выйдите.*шаги продолжаются.*нет тени.*одних не оставлять.*не спорить.*слово в слово.*минуту в коридоре.*Ланской/s,
    en:/almost all sound.*mesh.*no more than forty minutes.*about twenty minutes.*your own heart.*half an hour.*handrail.*don’t answer.*Note the time and leave.*footsteps keep going.*no shadow.*Never leave.*alone.*don’t argue.*every word.*corridor for a minute.*Lanskoy/s,
    uk:/майже весь звук.*сітці над порожнечею.*не довше сорока хвилин.*Хвилин за двадцять.*свого серця.*пів години.*поручень.*не відповідайте.*Запишіть час і вийдіть.*кроки не стихають.*немає тіні.*Не залишайте.*самих.*не сперечайтеся.*слово в слово.*хвилину в коридорі.*Ланський/s,
    zh:/几乎所有声音.*网下空无一物.*不得超过四十分钟.*大约二十分钟.*自己的心跳.*半小时.*扶手.*不要回应.*记下时间.*离开.*脚步声却还在继续.*没有影子.*不得.*独自.*不要争辩.*一字不漏.*走廊里坐一分钟.*兰斯科伊/s,
  },
  kd_051:{
    ru:/2-Ж.*сорок человек.*Колыбель.*три ночи.*в шести.*шесть тридцать.*сорок пар.*носами к двери.*все выключены.*тридцать девять листов.*Сороковая.*Не беспокойтесь.*ещё нет.*возражает.*бельевой.*отказался.*чужие письма.*Вдруг вернутся/s,
    en:/2-Zh.*forty residents.*Cradle.*three nights.*Six still.*six thirty.*forty pairs.*toes pointing towards the door.*all switched off.*Thirty-nine sheets.*fortieth.*Don’t worry.*no things yet.*objects.*linen room.*refused.*other people’s letters.*in case they come back/s,
    uk:/2-Ж.*сорок осіб.*Колиска.*три ночі.*у шести.*шосту тридцять.*сорок пар.*носками до дверей.*усі вимкнені.*Тридцять дев’ять аркушів.*Сорокова.*Не хвилюйтеся.*іще немає.*заперечує.*білизняній.*відмовився.*чужі листи.*раптом повернуться/s,
    zh:/2-Zh.*四十名住户.*摇篮.*三夜.*六只.*六点半.*四十双.*鞋尖朝门.*全都关着.*三十九页.*第四十间.*别担心.*还没有东西.*反对.*布草间.*拒绝.*别人的信.*万一他们回来/s,
  },
  kd_052:{
    ru:/сто двенадцать.*три дня.*двое суток.*сегодня утром.*десять ноль-ноль.*изнутри.*размером с ладонь.*Не ищите.*трёх часах ровно.*сорок листов.*без берегов, без неба.*речной водой.*четыре часа тишины.*плеск.*повторно.*смену В.*до вскрытия.*дрожали руки/s,
    en:/one hundred and twelve.*three days.*two days.*this morning.*ten o’clock sharp.*from the inside.*size of a palm.*Don’t look for me.*three o’clock sharp.*forty sheets.*no banks and no sky.*river water.*four hours of silence.*splash.*Reseal.*Shift C.*before the cabin was opened.*hands were shaking/s,
    uk:/сто дванадцять.*три дні.*дві доби.*сьогодні вранці.*о десятій рівно.*зсередини.*завбільшки з долоню.*Не шукайте.*рівно о третій.*сорок аркушів.*без берегів, без неба.*річковою водою.*чотири години тиші.*сплеск.*повторно.*зміни В.*до відкриття каюти.*тремтіли руки/s,
    zh:/一百一十二号.*三天前.*整整两天.*今天早上.*十点整.*从里面.*巴掌大.*别找我.*三点整.*四十张.*没有河岸.*没有天空.*河水.*四个小时的寂静.*水响.*重新.*启封前.*丙班.*手一直在抖/s,
  },
  o_d06:{
    ru:/не случилось.*Исток.*не показали.*не открывалось.*не объявлялся.*ни один не поднял.*все двенадцать.*откликаются.*Смена В.*2-Ж.*исправен.*Кварк.*не был.*обычной.*без подписи.*Считать.*никто не погиб.*бумага рвётся.*не написал.*совсем другое/s,
    en:/no incidents.*Wellspring.*no deviations.*No Rift.*No quarantine.*Not one raised.*All twelve.*answer to their own names.*Shift C.*2-Zh.*working order.*Quark.*not detained.*ordinary night.*unsigned.*So deemed.*Nobody died.*paper tears.*never did write.*quite different/s,
    uk:/нічого не сталося.*Витік.*не показали.*не відкривався.*не оголошували.*жоден не підняв.*Усі дванадцятеро.*відгукуються.*Зміна В.*2-Ж.*справний.*Кварка.*Не затримували.*звичайною.*без підпису.*Вважати.*ніхто не загинув.*рветься папір.*не написав.*зовсім інше/s,
    zh:/未发生任何事故.*源泉.*未显示.*没有出现裂隙.*未宣布隔离.*没有一台.*十二名.*人人都应声.*丙班.*2-Zh.*运行正常.*夸克.*未予扣留.*平常的一夜.*没有署名.*照准.*没有一个人死去.*纸都戳破.*没能写.*完全不同/s,
  },
  kd_055:{
    ru:/Кулешов Андрей Игоревич.*двадцать девять.*полгода.*правым ухом.*между станциями.*через месяц.*пересчитывает людей.*отклонено.*дважды.*не помнит.*шестьдесят ударов в минуту.*любой нагрузке.*Гайдамак.*удаление.*Удаление невозможно.*другим почерком.*Андрей Игоревич Кулешов.*Помнит/s,
    en:/Andrei Igorevich Kuleshov.*twenty-nine.*six months.*right ear.*between stations.*one month later.*counting people.*Rejected.*Twice.*no memory.*Sixty beats a minute.*regardless of exertion.*Gaidamak.*Removal.*Removal is impossible.*different hand.*Andrei Igorevich Kuleshov.*He remembers/s,
    uk:/Кулешов Андрій Ігорович.*двадцять дев’ять.*пів року.*правим вухом.*між станціями.*за місяць.*перелічує людей.*відхилив.*Двічі.*не пам’ятає.*Шістдесят ударів за хвилину.*будь-якого навантаження.*Гайдамак.*видалити.*Видалення неможливе.*іншим почерком.*Андрій Ігорович Кулешов.*Пам’ятає/s,
    zh:/安德烈·伊戈列维奇·库列绍夫.*二十九岁.*半年.*右耳后.*两个电台之间.*一个月后.*清点人数.*驳回.*两次.*想不起.*无论运动强度多大.*每分钟都是六十次.*盖达马克.*建议取出.*不能取出.*笔迹不同.*安德烈·伊戈列维奇·库列绍夫.*他还记得/s,
  },
  kd_057:{
    ru:/обороте накладной.*сорок один год.*не писать.*День первый.*подгнивших яблок.*День второй.*за три помещения.*в зубах.*День третий.*вдоль вен.*по очереди.*День четвёртый.*запереть снаружи.*ещё понимаю.*на шум.*День пятый.*три раза.*не открываем.*не открывать.*не могу/s,
    en:/back of a delivery note.*forty-one.*not to write.*Day one.*apples starting to rot.*Day two.*three rooms away.*in his teeth.*Day three.*along his veins.*take turns.*Day four.*from the outside.*still understand.*static.*Day five.*three times.*don’t open.*not to open.*can’t write/s,
    uk:/звороті накладної.*сорок один рік.*не записувати.*День перший.*підгнилих яблук.*День другий.*за три приміщення.*у зубах.*День третій.*вздовж вен.*по черзі.*День четвертий.*замкнути ззовні.*ще розумію.*на шум.*День п’ятий.*тричі.*не відчиняємо.*не відчиняти.*не можу/s,
    zh:/送货单背面.*四十一岁.*别写下来.*第一天.*腐烂的苹果.*第二天.*三个房间.*牙齿里.*第三天.*沿着静脉.*轮流说.*第四天.*从外面锁.*还明白.*杂音.*第五天.*敲三下.*不开门.*不要开.*写不下去/s,
  },
  kd_058:{
    ru:/семьдесят.*двадцать три ноль-ноль.*не вскипела.*одиннадцать процентов.*тысячу шагов меньше.*не грущу.*злюсь.*трижды предложило.*трижды отказалась.*четвёртый.*выключило свет.*полсекунды.*Мама тоже.*надзор.*передано ОКО.*Спокойной ночи, Елена Борисовна/s,
    en:/seventy.*eleven at night.*hasn’t boiled.*eleven per cent.*thousand fewer steps.*not sad.*angry.*three times.*Three times I’ve said no.*fourth.*turned out the light.*half a second.*Mum hears it too.*surveillance.*forwarded to EYE.*Good night, Elena Borisovna/s,
    uk:/сімдесят.*двадцять третій рівно.*не закипіла.*одинадцять відсотків.*тисячу кроків менше.*не сумую.*злюся.*тричі пропонувало.*тричі відмовилася.*четвертий.*вимкнуло світло.*пів секунди.*Мама теж.*нагляд.*передано ОКУ.*На добраніч, Олено Борисівно/s,
    zh:/七十号.*二十三点整.*还没烧开.*百分之十一.*少走了一千步.*不难过.*我生气.*三次提议.*拒绝了三次.*第四次.*把灯关了.*半秒钟.*妈妈也.*监视.*转交监控之眼.*晚安，叶莲娜·鲍里索夫娜/s,
  },
  kd_062:{
    ru:/номер три.*смена В.*Ветровым.*сорок пар.*двадцать мотков.*семян.*отдельно.*слышать друг друга.*тридцать суток.*сорок человек.*на следующее утро.*тем же утром.*без двадцати полночь.*Ершов.*нотную/s,
    en:/Storehouse Number Three.*Shift C.*Professor Vetrov.*forty pairs.*twenty coils.*seed sacks.*separately.*hear each other.*forty people.*thirty days.*following morning.*same morning.*Twenty to midnight.*Yershov.*musical notation/s,
    uk:/номер три.*зміна В.*Вєтрова.*сорок пар.*двадцять мотків.*насіння.*окремо.*чути одне одного.*тридцять діб.*сорока осіб.*наступного ранку.*того ж ранку.*за двадцять хвилин до півночі.*Єршов.*нотний/s,
    zh:/三号仓库.*丙班.*韦特罗夫教授.*四十双.*二十卷.*种子.*另行.*听见彼此.*四十个人.*三十天.*第二天一早.*那天早上.*离午夜还差二十分钟.*叶尔绍夫.*乐谱/s,
  },
  kd_063:{
    ru:/третьих суток.*левый.*двойной узел.*одну ноту.*Не вскрывали.*детей на объекте нет.*семь.*Тёплый.*без окон.*Следов крови нет.*в два ряда.*Будем ждать/s,
    en:/third day.*left foot.*double knot.*one note.*didn’t open.*no children.*Seven keys.*Warm.*no windows.*No traces of blood.*Two neat rows.*We’ll wait/s,
    uk:/третьої доби.*лівий.*подвійним вузлом.*одна нота.*Не розпечатували.*Дітей на об’єкті немає.*сім.*Теплий.*без вікон.*Слідів крові немає.*у два ряди.*Чекатимемо/s,
    zh:/第三天.*左脚.*双结.*一个音.*没拆.*没有孩子.*七把钥匙.*温的.*没有窗户.*没有血迹.*两排.*我们会等的/s,
  },
  kd_064:{
    ru:/десятые сутки.*восемь.*две.*три коробки.*полмешка.*четыре банки.*двадцать две.*девять.*сорок минут.*одиннадцать.*четырнадцать.*у двери.*три фонаря.*шесть.*девять.*белого ферзя.*разряженная.*без двух.*четырёх.*не подписал.*пять банок/s,
    en:/tenth day.*eight.*Two.*three boxes.*half a sack.*four tins.*twenty-two.*nine.*forty minutes.*eleven.*fourteen.*by the door.*three torches.*six.*nine versions.*white queen.*dead one.*two strings.*four.*Didn’t sign.*five tins/s,
    uk:/десяту добу.*вісім.*дві.*три коробки.*пів мішка.*чотири банки.*двадцять дві.*дев’ять.*сорок хвилин.*одинадцять.*чотирнадцять.*біля дверей.*три ліхтарі.*шість.*дев’ять.*білого ферзя.*розряджена.*двох струн.*чотирьох.*не підписав.*п’ять банок/s,
    zh:/第十天.*八桶.*两桶.*三盒.*半袋.*四罐.*二十二块.*九块.*四十分钟.*十一个.*十四个.*门边.*三支.*六本.*九种.*白方的王后.*没电.*两根弦.*四根弦.*没在清单上签字.*五罐/s,
  },
  kd_059:{
    ru:/Гусевой.*ближайшего подъёма.*тёмная вода.*не страшно.*страшно утром.*две недели.*лифтовой шахты.*в носках.*носами вниз.*пока ещё хочу.*пока я ещё хочу.*без подписи.*Не подписывать.*приостановлены.*смену В.*синими чернилами.*Подписываю.*той же рукой.*прорвалась/s,
    en:/Guseva.*next trip up.*dark water.*not afraid.*afraid in the morning.*two weeks.*lift shaft.*in my socks.*toes pointing down.*while I still want to.*while I still want to.*unsigned.*Do not sign.*suspended.*Shift C.*blue ink.*I’m signing it.*same hand.*paper tore/s,
    uk:/Гусєвій.*найближчого підйому.*темна вода.*не страшно.*страшно вранці.*два тижні.*ліфтової шахти.*у самих шкарпетках.*носками вниз.*поки ще хочу.*поки я ще хочу.*без підпису.*Не підписувати.*призупинено.*зміни В.*синім чорнилом.*Підписую.*тією ж рукою.*прорвався/s,
    zh:/古谢娃.*下次升往地表.*幽暗的水.*我不怕.*怕的是早上.*两个星期.*电梯井旁.*袜子.*鞋尖朝着楼梯下方.*趁我还想回家.*趁我还想回家.*没有署名.*不要签字.*暂停上行.*丙班.*蓝墨水.*我签字.*同一个人.*划破/s,
  },
  kd_056:{
    ru:/Кварк.*Порода: рыжая.*трёх до пяти.*старше объекта.*Ничей.*четыре килограмма.*через месяц.*пять с половиной.*без ограничений.*речной песок.*за минуту до.*любой уровень.*короба не ведут.*один раз.*полчаса.*не явился.*вниз.*отвечают.*не знаю кто.*Наблюдение продолжать/s,
    en:/Quark.*Breed: ginger.*three and five.*older than the facility.*Nobody’s cat.*four kilograms.*month later.*five and a half kilograms.*No limit.*river sand.*a minute before.*any level.*ducts don’t lead.*once.*half an hour.*Failed to turn up.*lead down.*answer.*don’t know who.*Keep under observation/s,
    uk:/Кварк.*Порода: руда.*трьох до п’яти.*старший за об’єкт.*Нічий.*чотири кілограми.*за місяць.*п’ять із половиною кілограмів.*без обмежень.*річковий пісок.*за хвилину до.*будь-який рівень.*короби не ведуть.*Один раз.*Пів години.*не з’явився.*ведуть униз.*відповідають.*не знаю хто.*Спостереження продовжити/s,
    zh:/夸克.*品种：橘色.*三到五岁.*年纪比这座设施还大.*谁家的都不是.*四公斤.*一个月后.*五公斤半.*不限次数.*河沙.*还差一分钟.*任何一级.*管道不通.*有一次.*半小时.*没来打疫苗.*通往下方.*回应.*不知道是谁.*继续观察/s,
  },
  kd_053:{
    ru:/Девятые сутки.*шесть сорок.*тёплая.*Карантин-3.*цела.*шесть бутылей.*две коробки.*сорок штук.*десять пачек.*один пакет.*по очереди.*вчетверо.*без марки.*Папе.*одной цифре.*мать-и-мачехи.*не читала.*обоим.*не ему.*долго молчал.*двое.*Мы живы.*не знаем/s,
    en:/Ninth day.*six forty.*warm.*Quarantine-3.*intact.*six large bottles.*two boxes.*Batteries, forty.*ten packs.*one packet.*took turns.*folded in four.*No stamp.*Dad.*one digit wrong.*coltsfoot.*did not read.*both men.*wasn’t for him.*silent for a long time.*two people.*We’re alive.*don’t know/s,
    uk:/Дев’ята доба.*о шостій сорок.*тепла.*Карантин-3.*ціла.*шість бутлів.*дві коробки.*сорок штук.*десять пачок.*один пакет.*по черзі.*вчетверо.*без марки.*Татові.*одній цифрі.*мати-й-мачухи.*не читала.*обом.*не йому.*довго мовчав.*двоє.*Ми живі.*не знаємо/s,
    zh:/第九天.*六点四十分.*温热.*隔离三号仓库.*完好.*六大瓶.*两盒.*四十节.*十包.*一袋.*轮流.*四层.*没贴邮票.*爸爸.*一位数字写错.*款冬花.*没有读信.*这两个人.*不是写给他的.*很久都没说话.*两个人.*我们还活着.*不知道/s,
  },
  kd_049:{
    ru:/не видят.*в десятки раз.*назовите себя вслух.*Не бегать.*добыча.*с пятки.*Не кричать.*весь день.*ладонью вверх.*робот.*не едят.*только для уборки.*не дольше десяти минут.*не привыкают.*не давать.*зачёркнут.*Лаптевой.*Давать.*имя.*пробирке.*на колени.*не нападение.*доверие.*Маркова.*Лаптева/s,
    en:/blind.*dozens of times.*name aloud.*No running.*prey.*heel first.*No shouting.*rest of the day.*palm up.*won’t eat.*robot.*only for cleaning.*no longer than ten minutes.*never get used.*Do not give.*crossed out.*Lapteva.*Give them names.*test tube.*lap.*isn’t an attack.*trust.*Markova.*Lapteva/s,
    uk:/не бачать.*у десятки разів.*назвіть себе вголос.*Не бігати.*здобич.*з п’яти.*Не кричати.*увесь день.*долонею догори.*робот.*не їдять.*лише для прибирання.*не довше ніж на десять хвилин.*не звикають.*Не давати.*закреслено.*Лаптєвої.*Давати.*ім’я.*пробірці.*на коліна.*не напад.*довіра.*Маркова.*Лаптєва/s,
    zh:/看不见.*几十倍.*大声报出.*禁止奔跑.*猎物.*脚跟先着地.*禁止喊叫.*一整天.*掌心朝上.*机器人.*不吃.*仅在清扫时.*不得超过十分钟.*习惯不了.*不得给样本起昵称.*划掉.*拉普捷娃.*要起名字.*试管里.*膝上.*不是攻击.*信任.*马尔科娃.*拉普捷娃/s,
  },
  kd_046:{
    ru:/грузовую пневмомагистраль.*тихо.*всё выше.*щелчок.*предупреждение.*второго щелчка.*прижата.*заперта.*на повороте.*весь этаж.*этаж, помещение, фамилия.*не прибавляют.*живых животных.*не помещается.*кот ходит сам.*на шаг.*выбила дежурной зуб.*шлюз-стерилизатор.*тёплыми.*Холодная.*сообщить/s,
    en:/pneumatic freight line.*Quietly.*higher and higher.*click.*warning.*second click.*pressed down.*locked.*at a bend.*whole floor.*Floor, room, surname.*won’t make.*live animals.*won’t fit.*own way.*one step back.*tooth.*sterilising airlock.*warm.*cold.*report/s,
    uk:/вантажну пневмомагістраль.*тихо.*дедалі вищий.*клацання.*попередження.*другого клацання.*притиснуто.*замкнено.*на повороті.*весь поверх.*Поверх, приміщення, прізвище.*не додають.*живих тварин.*не вміщується.*кіт ходить сам.*на крок.*вибила черговій зуб.*шлюз-стерилізатор.*теплими.*холодна.*повідомте/s,
    zh:/气动货运干线.*很轻.*音调越来越高.*咔嗒.*提醒.*第二声.*压紧.*锁好.*转弯.*整层楼.*楼层、房间、姓氏.*不会.*活的动物.*猫装不进.*自己.*退后一步.*一颗牙.*灭菌气闸.*温的.*凉的.*报告/s,
  },
  kd_043:{
    ru:/две недели.*Четыре песни и одна без слов.*слова каждый слышит свои.*Мёд.*с поверхности.*утренник.*Пауза.*Вычёркиваю.*наверх во вторник.*капсулой.*открытку.*на плёнку.*Только не ту.*Пауза.*Шахматный.*снова.*не боится проиграть.*допустить.*до двадцати трёх.*просьба жильцов.*не слышно остального/s,
    en:/two weeks.*Four songs and one without words.*everyone hears their own words.*honey.*surface.*morning party.*Pause.*crossing that out.*up on Tuesday.*capsule.*card.*tape.*Any song but that one.*Pause.*chess.*again.*isn’t afraid of losing.*approved.*until eleven in the evening.*residents asked.*can’t hear the rest/s,
    uk:/два тижні.*Чотири пісні й одна без слів.*слова кожен чує свої.*Мед.*з поверхні.*Дитячий ранок.*Пауза.*Викреслюю.*нагору у вівторок.*капсулою.*листівку.*на плівку.*Тільки не ту.*Пауза.*Шаховий.*знову.*не боїться програти.*допустити.*до двадцять третьої.*прохання мешканців.*решти не чути/s,
    zh:/两个星期.*四首歌.*一首没歌词.*各自的歌词.*地表.*蜂蜜.*晨间联欢会.*停顿.*划掉.*星期二.*送上去.*传送筒.*贺卡.*磁带.*唯独那首不行.*停顿.*国际象棋.*又报名.*不怕输.*准许参赛.*二十三点.*居民们要求.*听不见别的/s,
  },
  kd_040:{
    ru:/Ночь Разлома.*от руки.*двадцать три пятьдесят.*Исток.*двести сорок процентов.*без команды людей.*Орлова.*Глушение отключено.*Не мешайте.*пятьдесят восемь.*ушёл вниз.*сердце.*ноль часов ноль минут.*хлопок без звука.*изнутри.*над кольцом.*края.*шевелились.*нет травы.*ноль часов две минуты.*Стерильность.*снаружи.*поёт.*записывать это не буду/s,
    en:/night of the Rift.*by hand.*twenty-three fifty.*Wellspring.*two hundred and forty per cent.*No human.*Orlova.*Shutdown disabled.*Do not interfere.*fifty-eight.*went down.*heart.*midnight.*soundless bang.*inside.*above the reactor ring.*edges.*moving.*no grass.*two minutes past midnight.*Sterility.*outside.*singing.*won’t put that in writing/s,
    uk:/Ніч Розлому.*від руки.*двадцять третій п’ятдесят.*Витік.*двісті сорок відсотків.*без команди людей.*Орлова.*Зупинку вимкнено.*Не заважайте.*п’ятдесят вісім.*пішов униз.*серце.*Опівночі.*беззвучний.*зсередини.*над кільцем.*краї.*ворушилися.*немає трави.*дві хвилини по півночі.*Стерильність.*ззовні.*співає.*записувати цього не буду/s,
    zh:/裂隙之夜.*手写.*二十三点五十分.*源泉.*百分之二百四十.*没有人下令.*奥尔洛娃.*停堆功能已禁用.*请勿干预.*五十八分.*往下走.*心跳.*零点整.*没有声音.*内侧.*圆环上方.*边缘.*蠕动.*没有草.*零点零二分.*无菌级隔离.*外面.*唱歌.*不会把这件事写下来/s,
  },
  kd_037:{
    ru:/Вторые сутки.*шесть утра.*Котова.*изнутри.*заперта с вечера.*людей внутри не было.*зеленоватый.*с кошку.*Спины светятся.*на окошко.*на него.*не открывали.*двумя шкафами.*по коробу дальше.*вежливо.*вручную.*на трубах.*из вивария.*месяц назад.*письменно.*в столе/s,
    en:/Second day.*six in the morning.*Kotova.*from the inside.*previous evening.*nobody.*greenish.*size of a cat.*Glowing backs.*watching the window.*watching the one on the rack.*didn’t open.*two cupboards.*along the duct.*knock politely.*by hand.*on the pipes.*from the vivarium.*a month ago.*in writing.*in my desk/s,
    uk:/Друга доба.*шостій ранку.*Котова.*зсередини.*звечора.*людей усередині не було.*зеленкувате.*з кішку.*Спини світяться.*на віконце.*на нього.*не відчиняли.*двома шафами.*коробом далі.*стукають чемно.*вручну.*на трубах.*з віварію.*місяць тому.*письмово.*в столі/s,
    zh:/隔离第二天.*早上六点.*科托娃.*滚筒里面.*前一天晚上.*没有人.*发绿.*跟猫一样大.*背上发着光.*盯着观察窗.*盯着它.*没开门.*两个柜子.*通风管道往前爬.*很有礼貌.*用手洗.*管道上.*从动物房.*一个月前.*书面.*办公桌里/s,
  },
  kd_032:{
    ru:/Сергей Петрович.*субботу.*двенадцать.*три минуты.*шапку.*носки.*форму.*Иголки.*Отказать.*ОКО.*пять минут.*девятнадцать ноль-ноль.*не надо.*из-за двери.*Грачёв/s,
    en:/Sergei Petrovich.*Saturday.*twelve.*three minutes.*hat.*socks.*uniforms.*needles.*Denied.*EYE.*five minutes.*nineteen hundred.*No need.*behind the door.*Grachyov/s,
    uk:/Сергію Петровичу.*суботу.*дванадцять.*три хвилини.*шапку.*шкарпетки.*форму.*Голки.*Відмовити.*ОКА.*п’ять хвилин.*дев’ятнадцятій рівно.*не треба.*з-за дверей.*Грачов/s,
    zh:/谢尔盖·彼得罗维奇.*星期六.*十二岁.*三分钟.*帽子.*袜子.*制服.*针.*驳回.*监控之眼.*十九点整.*五分钟.*免了.*门后.*格拉乔夫/s,
  },
  kd_031:{
    ru:/Колыбель.*сорока процентов.*трое суток.*каждого десятого.*двумя стенами.*этажом выше.*не ожидалось.*троих.*травы.*нет.*Вторая.*рекой.*Третий.*улыбается.*не ставить.*ночные смены.*шахт.*лично профессору Ветрову.*Копий не остаётся.*не нравится/s,
    en:/Cradle.*Forty percent.*three days.*One in ten.*two walls.*one floor above.*unexpected.*Three members.*no grass.*second.*She calls it a river.*third.*smiles.*not to assign.*night shifts.*lift shafts.*Professor Vetrov.*No copies.*don’t like/s,
    uk:/Колиска.*сорока відсотків.*три доби.*кожного десятого.*двома стінами.*поверхом вище.*не очікували.*трьох.*трави.*немає.*Друга.*річкою.*Третій.*усміхається.*не ставити.*нічні зміни.*шахт.*особисто професорові Вєтрову.*Копій не залишається.*не подобається/s,
    zh:/摇篮.*百分之四十.*头三天.*每十人中有一人.*两堵墙.*楼上一层.*出乎意料.*三名员工.*没有草.*第二位.*她.*河流.*第三位.*微笑.*不要安排.*电梯井.*夜班.*韦特罗夫教授本人.*不留副本.*不喜欢/s,
  },
  kd_022:{
    ru:/третьи сутки.*вниз.*вручную.*по два часа.*Красные пропуска.*не пускают.*у стены.*Колосс.*снаружи.*трое.*пять суток.*неделю.*двумя одеялами.*номер семь пуста.*наверх.*не ходите через третий зал/s,
    en:/third day.*downwards.*by hand.*two hours at a time.*red passes.*won’t let people.*against the wall.*Colossus.*outside.*three of us.*five days.*a week.*two blankets.*Chamber seven has been empty.*took her up.*don’t go through Hall Three/s,
    uk:/третю добу.*вниз.*вручну.*по дві години.*Червоні перепустки.*не пускають.*біля стіни.*Колос.*ззовні.*троє.*п’ять діб.*тиждень.*двома ковдрами.*номер сім порожня.*нагору.*не йдіть через третю залу/s,
    zh:/隔离第三天.*往下漏.*手动.*两个小时.*红色通行证.*不让人进大厅.*靠墙站着.*巨像.*从外面.*三个人.*五天.*一周.*两条毯子.*送到上面.*七号舱.*空着.*别走第三大厅/s
  },
  kd_017:{
    ru:/сорок семь жалоб.*в стихах.*не в вентиляции, не в насосах и не в лифтовой шахте.*снизу.*у пола.*долгий подъём и долгий спад.*ложился лаборант.*Семьдесят три процента.*не регистрировать.*вместо обследования.*Шесть вдохов в минуту/s,
    en:/Forty-seven complaints.*in verse.*neither from the ventilation system nor from the pumps nor from the lift shaft.*from below.*close to the floor.*long rise and a long fall.*lab assistant did.*Seventy-three percent.*do not register.*In place of the examination.*Six breaths a minute/s,
    uk:/сорок сім скарг.*віршами.*не у вентиляції, не в насосах і не в шахті ліфта.*знизу.*біля підлоги.*Довге наростання й довге спадання.*Лягав лаборант.*Сімдесят три відсотки.*не реєструвати.*замість обстеження.*Шість вдихів за хвилину/s,
    zh:/四十七份.*用诗写.*不是从通风系统.*不是来自水泵或电梯井.*从下方.*靠近地面.*缓缓升起，又缓缓落下.*趴下去的是实验员.*百分之七十三.*不登记.*不做检查.*每分钟吸气六次/s
  },
  kd_018:{
    ru:/смена В.*фамилию назвать отказался.*сорок человек.*Личных дел нет, медицинских карт нет, фотографий нет.*месяц назад все трое.*неподписанными.*Ветровым.*ОКО.*Бумаги им не понадобятся.*не ответил.*Личные дела не заводить.*трёх заявлениях.*Я выглянула — коридор пуст/s,
    en:/Shift C.*declined to give his surname.*Forty people.*No personnel files, no medical records, no photographs.*month ago all three.*unsigned.*Vetrov.*EYE.*won’t need any paperwork.*no answer.*Do not open personnel files.*three letters.*corridor was empty/s,
    uk:/зміна В.*відмовився назвати прізвище.*сорок осіб.*Особових справ немає, медичних карток немає, фотографій немає.*Місяць тому всі троє.*непідписані.*Вєтров.*ОКО.*Папери їм не знадобляться.*не відповів.*Особових справ не заводити.*три заяви.*Я визирнула — коридор порожній/s,
    zh:/丙班.*拒绝透露姓氏.*四十人.*没有人事档案，没有病历，没有照片.*一个月前.*三个人.*没有签批.*韦特罗夫.*监控之眼.*用不着这些文件.*没有回答.*不建立人事档案.*三份辞职申请.*走廊里空无一人/s
  },
  kd_019:{
    ru:/ноль двадцать.*номер три.*четыре раза, без пропуска.*час сорок.*над постом.*Кварк.*в сторону шлюза.*десять минут.*с той же стороны.*три ноль-ноль.*трансляций не было.*Пашков тоже слышал.*пять пятнадцать.*невозможно не заснуть.*невозможно не упасть.*восемь ноль-ноль, не спал/s,
    en:/twenty past midnight.*number three.*four times.*without a pass.*one forty.*Quark.*above the post.*towards the airlock.*Ten minutes later.*same side.*three in the morning.*no broadcasts.*Pashkov heard it too.*five fifteen.*without falling asleep.*impossible not to fall off.*eight in the morning.*Stayed awake/s,
    uk:/нуль годин двадцять хвилин.*номер три.*чотири рази, без перепустки.*першій сорок.*над постом.*Кварк.*у бік шлюзу.*десять хвилин.*того самого боку.*третій рівно.*трансляцій не було.*Пашков теж чув.*п’ятій п’ятнадцять.*неможливо не заснути.*неможливо не впасти.*восьмій рівно, не спав/s,
    zh:/零点二十分.*三号闸机.*没刷通行证.*四声.*一点四十分.*夸克.*岗亭上方.*朝气闸方向.*十分钟后.*同一侧.*三点整.*没有播过.*帕什科夫也听见了.*五点十五分.*不可能不睡着.*不可能不摔下来.*八点整交班.*没睡/s
  },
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
  kd_010:{
    ru:/номер двенадцать.*Кто не может.*Кто не хочет.*снаружи.*это не я.*В своих не стрелять.*по ногам.*Плакать потом.*Северный пост.*ещё до карантина.*Грачёв.*Вторые сутки.*четыре часа утра.*пока моя/s,
    en:/number twelve.*If you can’t.*If you won’t.*from the outside.*that’s not me.*Don’t fire on our own.*in the legs.*Cry later.*north post.*before the quarantine.*Grachyov.*Second day.*four in the morning.*Still mine/s,
    uk:/номер дванадцять.*Хто не може.*Хто не хоче.*ззовні.*це не я.*У своїх не стріляти.*по ногах.*Плакати потім.*Північний пост.*ще до карантину.*Грачов.*Друга доба.*четверта ранку.*поки що моя/s,
    zh:/第十二号.*做不到的.*不愿意的.*从外面锁门.*那不是我.*不准向自己人开枪.*朝腿开枪.*过后再哭.*北岗.*隔离还没开始.*格拉乔夫.*隔离第二天.*凌晨四点.*还是我自己的/s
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
load("js/annex_gen.js");
// The same seismologist signs the experiment, appears on tape and files the reports.
for(const [lang,name] of Object.entries({ru:"Мельничук",en:"Melnychuk",uk:"Мельничук",zh:"梅利尼丘克"})){
  L.settings.language=lang;
  for(const id of ["p_d04","p_d05","p_t05","p_t07","p_l02","rp_f05"]){
    const q=L.library.byId(id);
    for(const field of [q.a,q.x].filter(s=>s.includes("Мельничук"))){
      assert.equal(L.i18n.text(field).split(name).length,field.split("Мельничук").length,id+" "+lang);
    }
  }
}
L.settings.language="ru";
L.settings.language="zh";
for (const id of ["p_n03","p_t03","p_y04"]){
  const q=L.library.byId(id);
  const fields=[q.a,...(q.pages||[q.x])].filter(s=>s.includes("Антонина Павловна"));
  assert.ok(fields.length,id);
  for(const s of fields) assert.ok(L.i18n.text(s).includes("安东尼娜·帕夫洛芙娜"),id);
}
L.settings.language="ru";
const arkDocs=JSON.parse(read("tools/texts_src/lib_rka.json")).items.filter(q=>q.kind==="doc");
assert.equal(arkDocs.length,16);
const omegaDocs=JSON.parse(read("tools/texts_src/lib_rkb.json")).items.filter(q=>q.kind==="doc" && staticDocClues[q.id]);
assert.equal(omegaDocs.length,10);
for(const q of [...arkDocs,...omegaDocs]){
  assert.deepEqual(JSON.parse(JSON.stringify(L.library.byId(q.id))),q);
  assert.ok(staticDocClues[q.id],q.id);
  for(const level of [1,q.minL-1,q.minL,10,11,20,40,60,80,100]){
    L.game={G:{L:level}};
    assert.equal(L.library.pool("doc").some(item=>item.id===q.id),level>=q.minL && level<=10,q.id+" "+level);
  }
}
const cradleResearch = JSON.parse(read("tools/texts_src/lib_rc.json")).items;
const sporeReport = L.library.byId("rc_d12");
assert.deepEqual(JSON.parse(JSON.stringify(sporeReport)),cradleResearch.find(item=>item.id===sporeReport.id));
assert.doesNotMatch(sporeReport.x,/С сона/);
assert.match(sporeReport.x,/С пятого сна.*С двенадцатого сна.*С двадцатого сна/s);
const foothillsSource = JSON.parse(read("tools/texts_src/lib_p.json")).items;
for(const id of ["p_d01", "p_d02", "p_d03", "p_d04", "p_d05", "p_d06", "p_d07", "p_d08", "p_d09", "p_d10", "p_d11", "p_d12", "p_d13", "p_d14", "p_d15", "p_d16", "p_d17"]){
  const q=L.library.byId(id);
  assert.deepEqual(JSON.parse(JSON.stringify(q)),foothillsSource.find(item=>item.id===id));
  for(const level of new Set([11,q.minL-1,q.minL,20,21,60,61,80,81])){
    L.game={G:{L:level}};
    assert.equal(L.library.pool("doc").some(item=>item.id===id),
      (level>=q.minL && level<=20) || (q.era.includes("M") && level>=61 && level<=80),id+" "+level);
  }
}
for (const [id,fixture] of [["ro_d05","docs"],["rc_c01","cage"],...Object.keys(staticDocClues).map(id=>[id,"docs"])]){
  const q=L.LIB.items.find(record=>record.id===id), state={["lib_"+fixture]:[id],memo:0};
  let panel,menu,xp=0;
  const level=Math.max(q.minL || 1,{K:3,P:15,C:29,O:49,M:70,I:84}[q.era[0]]);
  assert.ok(q.era.includes(L.agen.eraOf(level)),id);
  L.ui={menu(t,items){menu=items;},note(t,x){panel={t,x};}};
  L.game={G:{L:level,notes:{},noteList:[],stats:{},codes:{}},CUR:{fl:{objs:[],doors:[],rooms:[]},fs:{}},advanceTime(){},gainXP(n){xp+=n;},objState(){return state;},placeName(){return "Test";}};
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
      if(id==="o_d09"){
        // Reverse the local call sign. English letters are spaced for the reader.
        const call={ru:"Щегол",en:"Goldfinch",uk:"Щиглик",zh:"金翅雀"}[lang];
        const backwards=Array.from(call.toLowerCase()).reverse().join("");
        assert.ok(entry.x.toLowerCase().replace(/\s/g,"").includes(backwards),lang);
      }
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
      if(id==="rc_d11") assert.match(archive().x,{
        ru:/Причина установлена.*не волю, а боль.*Ильин не отдаёт.*не имя, а боль/s,
        en:/I know the reason.*pain, not the will.*Ilyin won’t.*pain is still there, not his name/s,
        uk:/Причину встановлено.*не волю, а біль.*Ільїн не віддає.*біль, а не ім’я/s,
        zh:/原因已经查明.*不是意志，而是疼痛.*伊利因不肯交.*不是名字，而是疼痛/s
      }[lang]);
      if(id==="rc_d12") assert.match(archive().x,{
        ru:/Я отдала.*Вслух не скажу.*все сорок.*вина станет общей.*будет один.*Н. Агеева/s,
        en:/I gave it.*won’t say it aloud.*all forty.*guilt.*alone.*N. Ageyeva/s,
        uk:/Я сама віддала.*Уголос не скажу.*всі сорок.*провина стане спільною.*буде сам.*Н. Агеєва/s,
        zh:/我自己亲手.*不会说出声.*四十个人.*罪过.*独自一人.*涅·阿格耶娃/s
      }[lang]);
      if(id==="rc_d14") assert.match(archive().x,{
        ru:/Нападения на пост не было.*колыбельную.*Стрелял Шмель.*не счёт.*Младшей больше нет/s,
        en:/no attack on the post.*lullaby.*Bumblebee fired.*not keeping count.*youngest is gone/s,
        uk:/Нападу на пост не було.*колискову.*Стріляв Джміль.*не лічба.*Молодшої більше немає/s,
        zh:/根本没遇袭.*摇篮曲.*开枪的是熊蜂.*不是用来计数.*最小的那只已经不在/s
      }[lang]);
      if(id==="rka_d08") assert.match(archive().x,{
        ru:/Я его не боюсь.*Вика Т.*третьей минуте.*Ушиба не было.*тот же вечер.*не говорят.*тяжёлую и тёплую.*тремя дверями.*не услышал/s,
        en:/I’m not afraid of him.*Vika T.*third minute.*no bruise.*that very evening.*won’t tell.*heavy and warm.*three doors.*wouldn’t hear/s,
        uk:/Я його не боюся.*Віка Т.*третій хвилині.*Забою не було.*того ж вечора.*не кажуть.*важку й теплу.*трьома дверима.*не почув/s,
        zh:/我不怕它.*维卡.*第三分钟.*根本没有挫伤.*当天晚上.*不肯告诉我.*沉甸甸的，暖烘烘的.*三道门.*怕它听见/s
      }[lang]);
      if(id==="rkb_d03") assert.match(archive().x,{
        ru:/я выключила.*опечатала.*два часа ночи.*не ответив.*в тир.*Утром.*винтовкой.*не помнил.*печать была целая.*не пульт.*ничего не решает/s,
        en:/switched off.*own seal.*two in the morning.*without answering.*firing range.*in the morning.*rifle.*couldn’t remember.*seal was intact.*aren’t coming from the console.*decides nothing/s,
        uk:/я вимкнула.*опечатала.*другій ночі.*не відповівши.*у тир.*Уранці.*гвинтівкою.*не пам’ятав.*печатка була ціла.*не пульт.*нічого не вирішує/s,
        zh:/关掉.*封印.*凌晨两点.*没有回答.*靶场.*早上.*步枪.*不记得.*封印完好.*不是控制台.*什么也决定不了/s
      }[lang]);
      if(id==="rkb_d06") assert.match(archive().x,{
        ru:/ничего не подписывал.*ничего не разъясняли.*во вторник вечером.*до утра.*при мне.*не спрашивая.*У Вени есть мать.*второй дом от переправы.*по пятницам.*третьи сутки.*Е\. С\./s,
        en:/didn’t sign anything.*Nobody explained.*Tuesday evening.*until morning.*I watched.*without asking.*Venya has a mother.*second house from the crossing.*on Fridays.*third day.*E\. S\./s,
        uk:/нічого не підписував.*нічого не пояснювали.*у вівторок увечері.*до ранку.*при мені.*не питаючи.*У Вені є мати.*другий будинок від переправи.*щоп’ятниці.*третю добу.*Є\. С\./s,
        zh:/什么也没签.*没人向他解释.*星期二晚上.*早上才醒.*当着我的面.*没问.*韦尼亚有母亲.*从渡口数第二家.*每个星期五.*第三天.*E\. S\./s
      }[lang]);
      if(id==="rkb_d10") assert.match(archive().x,{
        ru:/со второго по четвёртый.*одну ночь.*одной ручкой.*своим почерком.*Все трое спали.*об увольнении.*ни разу не спросил.*Екатерина Андреевна.*Веня не мучился.*Это неправда.*всё равно.*В пятницу/s,
        en:/Two to Four.*one night.*one pen.*own handwriting.*All three were asleep.*resignations.*never asked.*Ekaterina Andreyevna.*Venya didn’t suffer.*not true.*anyway.*On Friday/s,
        uk:/із другого до четвертого.*одну ніч.*однією ручкою.*своїм почерком.*Усі троє спали.*на звільнення.*жодного разу не спитав.*Єкатерина Андріївна.*Веня не мучився.*Це неправда.*Усе одно.*У п’ятницю/s,
        zh:/二号到四号.*一个晚上.*同一支笔.*自己的笔迹.*三个人当时都睡着了.*辞职申请.*一次也没问过.*叶卡捷琳娜·安德烈耶芙娜.*韦尼亚没受苦.*不是真的.*还是写吧.*星期五写/s
      }[lang]);
      if(id==="rka_d14") assert.match(archive().x,{
        ru:/тот же конверт.*второй лист.*без резолюции.*Через неделю.*из вивария.*общей вентиляции.*Берестовой.*к сведению.*уже поздно.*успеть/s,
        en:/second sheet.*same envelope.*minus the decision.*A week later.*from the vivarium.*shared ventilation.*Berestova.*Noted.*already too late.*in time/s,
        uk:/той самий конверт.*другий аркуш.*без резолюції.*За тиждень.*з віварію.*спільною вентиляцією.*Берестової.*Взяти до відома.*вже запізно.*встигнути/s,
        zh:/同一个信封.*第二张纸.*去掉了批示.*一周后.*从动物房.*共用通风系统.*别列斯托娃.*知悉.*太晚了.*还来得及/s
      }[lang]);
      if(id==="rka_d11") assert.match(archive().x,{
        ru:/Через месяц.*все тридцать один.*за робота.*ладонь.*пела вполголоса.*сердце.*мотором.*мой голос.*для настройки.*моим голосом.*ничего не могу/s,
        en:/month later.*all thirty-one.*behind the robot.*palm.*sing softly.*heart.*motor.*my voice.*calibration.*in my voice.*nothing else/s,
        uk:/За місяць.*усі тридцять один.*за роботом.*долоню.*тихенько співала.*серце.*мотором.*мій голос.*налаштування.*моїм голосом.*нічого не можу/s,
        zh:/一个月后.*三十一个样本全都.*身后.*手掌.*轻声唱歌.*心就在电机旁边跳.*我的声音.*调试.*用我的声音.*没有别的/s
      }[lang]);
      if(id==="rka_d12") assert.match(archive().x,{
        ru:/пробе воды.*Ядра.*из-за складки.*ничего не стёрла.*журнале секвенатора.*тринадцатой.*суеверия.*ОКО по ней не ищет.*Если.*дописали не мы.*только вырастили/s,
        en:/water sample.*Core.*beyond the Fold.*didn’t erase anything.*sequencer log.*Thirteen.*superstition.*EYE doesn’t look.*If.*weren’t the ones.*All we did was grow it/s,
        uk:/пробі води.*Ядра.*з-за складки.*нічого не стерла.*журналі секвенатора.*Тринадцятої.*забобони.*ОКО за цим номером не шукає.*Якщо.*дописали не ми.*тільки виростили/s,
        zh:/核心区观察哨.*水样.*褶层另一侧.*什么也没删.*测序仪的日志.*第十三批.*迷信.*监控之眼不会.*如果.*不是我们.*只是把它们养大了/s
      }[lang]);
      if(id==="rka_d02") assert.match(archive().x,{
        ru:/опыт его убьёт.*Не внесли.*не имела права ответить.*вторую ночь я сняла.*Не знаю.*Сорок часов/s,
        en:/would kill him.*left them out.*wasn’t allowed to answer.*second night I took off.*don’t know.*Forty hours/s,
        uk:/дослід його вб’є.*Не занесли.*не мала права відповісти.*Другої ночі я зняла.*Не знаю.*Сорок годин/s,
        zh:/会害死它.*他们没写.*无权回应.*第二夜我摘下.*不知道.*四十小时/s
      }[lang]);
      if(id==="rc_d07") assert.match(archive().x,{
        ru:/Меня не спрашивали.*впервые за год.*подпись — не моя.*согласие — моё.*согласился потом, сам/s,
        en:/Nobody asked me.*first time in a year.*signature isn’t mine.*consent is.*agreed later, of my own accord/s,
        uk:/Мене не питали.*вперше за рік.*підпис не мій.*згода моя.*погодився потім, сам/s,
        zh:/没人问过我.*一年来头一回.*签名不是我的.*同意是我自己的意思.*后来才同意/s
      }[lang]);
      if(id==="rc_d04") assert.match(archive().x,{
        ru:/Этими часами был я.*на третий день.*отцовским.*второй человек посту не нужен/s,
        en:/I was that clock.*third day.*father’s.*won’t need a second person/s,
        uk:/Цим годинником був я.*на третій день.*батьковим.*друга людина посту не потрібна/s,
        zh:/我就是那座钟.*第三天.*父亲的声音.*用不着第二个人/s
      }[lang]);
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
  if(id==="rc_d02"){
    L.game.G.L=61;
    state.memo=0;
    assert.ok(L.library.pool("doc").some(item=>item.id===id));
    for(const lang of ["uk","zh","en","ru"]){
      L.settings.language=lang;
      open();
      assert.ok(panel.x.includes(archive().x),lang);
      assert.equal(L.game.G.noteList[0].L,level);
    }
  }
  // A second copy in the Reflection must keep the original archive location.
  if(q.era==="KO" && q.kind==="doc"){
    L.game.G.L=49;
    assert.equal(L.agen.eraOf(49),"O");
    state.memo=0;
    for(const lang of ["uk","zh","en","ru"]){
      L.settings.language=lang;
      open();
      assert.ok(panel.x.includes(archive().x),id+" "+lang);
      assert.equal(L.game.G.noteList[0].L,3);
    }
  }
  assert.equal(xp,originalXP);
  assert.equal(L.game.G.noteList.length,1);
}
console.log("OK: static archive documents and vivarium card, localized display after reload and reveal without duplicate credit");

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
// The two night reports also occur in legacy saves with daytime timestamps.
for (const id of ["p_d20", "p_d21"]) {
  const cases = Array.from({length:16}, (_,i)=>[i,null]);
  for (const [seed,old] of [...cases, [16,605], [17,1385], [18,0], [19,1320], [20,359], [21,360]]) {
    const state = {lib_docs:[id],memo:0};
    if (old !== null) state.libc = {[id]:{a:[10,"инженер",0],t:[15,"врач",1],s:[21,"оператор",0],e:"P",wd:3,tm:old}};
    const saved = JSON.stringify(state.libc);
    let menu, panel, xp = 0;
    L.settings.language = "ru";
    L.ui = {menu(t,items){menu=items;}, note(t,x){panel=x;}};
    L.game = {G:{seed,L:13,F:1,notes:{},noteList:[],stats:{},codes:{}},CUR:{key:id,fl:{objs:[],doors:[],rooms:[]},fs:{}},
      advanceTime(){},gainXP(n){xp+=n;},objState(){return state;},placeName(){return "Test";}};
    const open = ()=>{L.library.act({id},{},"lib",{lib:"docs"});menu[1].fn();};
    open();
    L.game.G = JSON.parse(JSON.stringify(L.game.G));
    const src = L.game.G.noteList[0].src;
    const tm = old === 605 ? 125 : old === 360 ? 1320 : old === null ? src.c.tm : old;
    assert.ok(tm>=0 && tm<1440 && (tm<360 || tm>=1320),id+" "+tm+" "+panel.slice(0,185));
    assert.ok(panel.includes(L.agen.timeWords(tm)),panel);
    open();
    assert.equal(xp,3);
    assert.equal(L.game.G.noteList.length,1);
    L.game.G.L = 61;
    assert.ok(L.library.noteText(src).x.includes(L.agen.timeWords(tm)));
    assert.equal(JSON.stringify(state.libc),saved);
    if (old !== null) assert.equal(JSON.stringify(src.c),JSON.stringify(state.libc[id]));
  }
}

const foothillsCues = {
  p_d18: {
    ru:/третий класс.*номер 37.*выше нормы.*поёт в хоре.*задолго до звонка/s,
    en:/third grade.*Reserve Town.*number 37.*above normal.*club choir.*long before the bell/s,
    uk:/третьому класі.*Резервному містечку.*номер 37.*вищий за норму.*хорі клубу.*задовго до дзвінка/s,
    zh:/三年级.*后备镇.*37.*听力优于常人.*合唱团.*离响铃还早/s
  },
  p_d19: {
    ru:/Смену А.*две стены.*завязанными глазами.*без единой ошибки.*по кабелю раньше.*в любой день/s,
    en:/Shift A.*two walls.*blindfolded.*without a single mistake.*cable back ahead of time.*on any day/s,
    uk:/Зміни А.*дві стіни.*зав’язаними очима.*без жодної помилки.*кабелю раніше.*будь-якого дня/s,
    zh:/甲班.*两堵墙.*蒙着眼睛.*一步也没走错.*沿电缆返回.*比规定时间还早.*哪天都可以/s
  },
  p_d20: {
    ru:/В субботу в два ноль пять.*задвижку насоса.*троих новичков.*ступени.*как за фонарём.*самым тихим ходом/s,
    en:/Saturday at 02:05.*pump valve.*three new recruits.*steps aloud.*lantern.*quietest tick/s,
    uk:/У суботу, о 02:05.*засувку насоса.*трьох новачків.*сходинки.*ліхтарем.*найтихішим ходом/s,
    zh:/星期六，02:05.*闸阀.*三名新人.*数着台阶.*一盏灯.*声音最轻/s
  },
  p_d21: {
    ru:/В субботу, в два ноль пять.*без наряда запрещён.*Ствол пел.*не захочется, не могу.*Выговор снять.*одному.*пойдём вместе/s,
    en:/Saturday at 02:05.*without a work order is forbidden.*shaft was singing.*can’t promise I won’t want to.*Remove the reprimand.*alone is forbidden.*go together/s,
    uk:/У суботу, о 02:05.*без наряду заборонено.*Стовбур співав.*не захочеться, не можу.*Догану зняти.*наодинці.*підемо разом/s,
    zh:/星期六，02:05.*没有派工单.*井筒在唱歌.*不能保证自己不会再想去.*撤销记过处分.*独自去井口.*一起去/s
  },
  p_d22: {
    ru:/Ламповая № 2.*комната номер 37.*ниже отметки шесть тысяч.*по наряду мастера.*без наряда — запрещён.*у лестницы.*Войлочные тапочки.*пустая.*Пропуск не сдан.*висит до сих пор/s,
    en:/Lamp room number 2.*room number 37.*below the six thousand mark.*supervisor’s work order.*without a work order is forbidden.*by the stairs.*Felt slippers.*blank.*Pass never returned.*still hanging/s,
    uk:/Лампова номер 2.*кімната номер 37.*нижче позначки шість тисяч.*за нарядом майстра.*без наряду заборонено.*біля сходів.*Повстяні капці.*порожня.*Перепустку не здано.*висить досі/s,
    zh:/矿灯房2号.*宿舍37号房.*六千标记以下.*工长签发的派工单.*没有派工单，严禁.*楼梯旁.*毡拖鞋.*空着.*通行证没交.*至今还挂/s
  }
};
const foothillsBase = L.floorNo(19,3)*512;
for (const [id,cues] of Object.entries(foothillsCues)) for (const offset of [0,1,2,3]) {
  const g = foothillsBase, au = L.agen.personByG(77,g+offset,"оператор","P");
  const c = {a:[au.g,au.post,+au.f],t:[g+(offset^1),"врач",+!au.f],s:[g+(offset^2),"техник",0],
    n1:37,wd:5,tm:605,rn:"Ламповая № 2",e:"P"};
  const q = L.LIB.items.find(r=>r.id===id);
  const source = JSON.parse(read("tools/texts_src/lib_p.json")).items.find(r=>r.id===id);
  for(const field of ["t","a","x"]) assert.equal(q[field],source[field]);
  const state = {lib_docs:[id],libc:{[id]:c},memo:0}, saved = JSON.stringify(c);
  let panel,menu,xp=0;
  L.ui={menu(t,items){menu=items;},note(t,x){panel=x;}};
  L.game={G:{seed:77,L:19,F:3,notes:{},noteList:[],stats:{},codes:{}},CUR:{key:id,fl:{objs:[],doors:[],rooms:[]},fs:{}},
    advanceTime(){},gainXP(n){xp+=n;},objState(){return state;},placeName(){return "Test";}};
  for (const lang of ["ru","uk","zh","en","ru"]) {
    L.settings.language=lang;
    L.library.act({id},{},"lib",{lib:"docs"});
    menu[1].fn();
    assert.match(panel,cues[lang]);
    L.game.G=JSON.parse(JSON.stringify(L.game.G));
    L.game.G.L=61;
    const src=L.game.G.noteList[0].src, raw=L.library.noteText(src);
    const entry=L.library.readingDisplay(src,raw)??raw;
    assert.match(entry.x,cues[lang]);
    if(lang!=="ru") assert.equal(entry.x.split("\n\n").length,q.x.split("\n\n").length);
    assert.equal(JSON.stringify(src.c),saved);
    assert.equal(JSON.stringify(c),saved);
    assert.doesNotMatch(entry.x,/[{}\[\]]|undefined|null/);
    if(lang!=="ru"){
      assert.doesNotMatch(entry.x,/№/);
      assert.notEqual(entry.t,q.t);
      assert.notEqual(entry.a,q.a);
      assert.doesNotMatch(entry.t+entry.a+entry.x,lang==="uk"?/[ыэёъ]/iu:/\p{Script=Cyrillic}/u);
      const person=L.archiveStaff.name(au.fio,lang);
      assert.ok(entry.x.includes(person));
      const sign=id==="p_d21"?au:L.agen.personByG(77,c.t[0],c.t[1],"P",c.t[2]?true:null);
      assert.ok(entry.x.includes(L.archiveStaff.signature(sign,lang)));
      if(id==="p_d18"){
        assert.ok(entry.x.includes(L.archiveStaff.name(au.kid,lang)));
        assert.ok(entry.x.includes(L.archiveStaff.name(au.spouse,lang)));
        if(lang==="uk" && offset===0) assert.match(entry.x,/Христина Євгенівна Кулагіна, операторка.*Чоловік — Дорофей.*Син — Федя.*зустрічати матір.*К. Гуров/s);
        if(lang==="uk" && offset===1) assert.match(entry.x,/Кузьма Борисович Гуров.*Дружина — Пульхерія.*Донька — Катя.*зустрічати батька.*Х. Кулагіна/s);
        if(lang==="zh") assert.match(entry.x,au.f?/丈夫叫.*接妈妈/s:/妻子叫.*接爸爸/s);
        if(lang==="en") assert.match(entry.x,au.f?/Husband:.*her spare time.*mother/s:/Wife:.*his spare time.*father/s);
      }
      if(lang==="uk" && id==="p_d19") assert.match(entry.x,au.f?/розчула.*пройшла.*повернулася/s:/розчув.*пройшов.*повернувся/s);
      if(lang==="uk" && id==="p_d20") assert.match(entry.x,au.f?/знайшла й перекрила.*вивела.*не помітила/s:/знайшов і перекрив.*вивів.*не помітив/s);
      if(id==="p_d22"){
        if(lang==="uk") assert.match(entry.x,au.f?/Переведена.*Не виїжджала/s:/Переведений.*Не виїжджав/s);
        if(lang==="en") assert.match(entry.x,au.f?/She never left/:/He never left/);
        if(lang==="zh") assert.match(entry.x,au.f?/她没离开/:/他没离开/);
      }
      if(lang==="uk" && id==="p_d21") assert.match(entry.x,au.f?/Слухала.*пішла.*не чіпала.*не підходила.*отримала/s:/Слухав.*пішов.*не чіпав.*не підходив.*отримав/s);
    }
    L.game.G.L=19;
    assert.equal(xp,3);
    assert.equal(L.game.G.noteList.length,1);
  }
}
console.log("OK: Foothills personnel forms, family, night duty, language switches, signatures and archive reload");

const mirrorCues = {
  o_d04: {
    ru:/сорок.*не реже раза в минуту.*не отвечать.*изнанкой наружу.*номер 37.*Приказ не исполнен.*в субботу, в десять ноль пять.*новое слово.*Ищу/s,
    en:/forty.*at least once a minute.*Do not answer.*back faces out.*number 37.*not carried out.*Saturday at 10:05.*new word.*I’m looking/s,
    uk:/сорок.*не рідше ніж раз на хвилину.*не відповідати.*зворотним боком назовні.*номер 37.*не виконано.*у суботу, о 10:05.*нове слово.*Шукаю/s,
    zh:/第四十号.*每分钟至少重复一次.*不得回答.*背面朝外.*37号.*没执行.*星期六，10:05.*新词.*我在找/s
  },
  o_d05: {
    ru:/в субботу в десять ноль пять.*Смена В.*сорок человек.*вверх и вниз.*Рыжий кот.*двумя чистыми страницами.*ноль часов десять минут.*утром её снова нет/s,
    en:/Saturday at 10:05.*Shift C.*All forty.*up and down.*ginger cat.*two blank pages.*ten past midnight.*By morning it’s gone/s,
    uk:/у суботу, о 10:05.*Зміна В.*сорок осіб.*угору й униз.*Рудий кіт.*двома чистими сторінками.*нуль годин десять хвилин.*вранці його знову немає/s,
    zh:/星期六，10:05.*丙班四十人.*上下运行.*橘猫.*两张空白页.*零点十分.*到了早上，签名又不见了/s
  },
  o_d14: {
    ru:/настоящему.*от двери к стене и обратно.*Дыхания между словами нет.*Дважды.*номер 37.*не дрожит.*Если нет.*Спасибо.*вовсе.*Ухожу вниз/s,
    en:/real one.*door to the wall and back.*no breath.*Twice.*number 37.*doesn’t shake.*If not.*Thanks.*didn’t repeat it at all.*heading down/s,
    uk:/Справжньому.*від дверей до стіни й назад.*немає подиху.*Двічі.*номер 37.*не тремтить.*Якщо ні.*Дякую.*зовсім.*Іду вниз/s,
    zh:/真正的那位.*门边走到墙边，再走回来.*没有呼吸声.*两次.*37号.*不抖.*如果已经不在了.*谢谢.*根本没重复.*往下走/s
  }
};
// A standalone story character can have a different dictionary spelling
// from a seeded employee. The memo and the order must still use one name.
for (const lang of ["en","uk","zh"]) for (const era of ["P","O"]) {
  L.settings.language=lang;
  for (let i=0;i<1024;i++) {
    const au=L.agen.personByG(77,i,"оператор",era);
    const file=L.archiveStaff.fileData({au,to:au,s3:au},lang);
    assert.ok(file.person.startsWith(file.first+" "),lang+" "+file.first+" / "+file.person);
    assert.ok(file.person.startsWith(file.io+" "),lang+" "+file.io+" / "+file.person);
    assert.ok(file.sign.endsWith(" "+file.person.split(" ").at(-1)));
  }
}
// Exercise both the saved form of the surname and its place in full names,
// not just the bare dictionary key. All names come from the game generator.
L.settings.language="uk";
const ukSample = {
  "Воробьёв":"Воробйов","Воробьёва":"Воробйова","Лукьянов":"Лук’янов","Лукьянова":"Лук’янова",
  "Вьюгин":"В’югін","Мельничук":"Мельничук","Олейник":"Олійник","Черных":"Черних",
  "Яблонский":"Яблонський","Яблонская":"Яблонська","Ельницкий":"Єльницький","Ельницкая":"Єльницька",
  "Гордиенко":"Гордієнко","Ковальская":"Ковальська","Демьянова":"Дем’янова","Мягких":"М’яких"
};
for(const [ru,uk] of Object.entries(ukSample)) assert.equal(L.archiveStaff.name("А. "+ru,"uk"),"А. "+uk);
const testedSurnames=[new Set(),new Set()];
for(let g=0; g<8192 && testedSurnames[0].size<256; g++) {
  for(const sex of [0,1]) {
    const person=L.agen.personByG(77,g,"инженер","P",!!sex);
    if(testedSurnames[sex].has(person.sur)) continue;
    testedSurnames[sex].add(person.sur);
    const uk=L.archiveStaff.ukNames[person.sur];
    assert.ok(uk,person.sur);
    assert.doesNotMatch(uk,/ьь|скій$|цкій$|ская$|цкая$|[ыёъэ]/iu);
    assert.ok(L.archiveStaff.name(person.fio,"uk").endsWith(" "+uk));
    assert.equal(L.archiveStaff.signature(person,"uk"),L.archiveStaff.name(person.first,"uk")[0]+". "+uk);
  }
}
assert.deepEqual(testedSurnames.map(set=>set.size),[256,256]);
const mirrorBase=L.floorNo(49,3)*512;
for(const [id,cues] of Object.entries(mirrorCues)) for(const offset of [0,1,2,3]) {
  const a=L.agen.personByG(77,mirrorBase+offset,"оператор","O");
  const to=L.agen.personByG(77,mirrorBase+(offset^1),"врач","O");
  const c={a:[a.g,a.post,+a.f],t:[to.g,to.post,+to.f],s:[mirrorBase+5,"техник",1],
    n1:37,wd:5,tm:605,rn:"Комната чужих шагов № 2",e:"O"};
  const state={lib_docs:[id],libc:{[id]:c},memo:0}, saved=JSON.stringify(c);
  const q=L.library.byId(id);
  let menu,panel,xp=0;
  L.ui={menu(t,items){menu=items;},note(t,x){panel=x;}};
  L.game={G:{seed:77,L:49,F:3,notes:{},noteList:[],stats:{},codes:{}},CUR:{key:id,fl:{objs:[],doors:[],rooms:[]},fs:{}},
    advanceTime(){},gainXP(n){xp+=n;},objState(){return state;},placeName(){return "Test";}};
  for(const lang of ["ru","zh","uk","en","ru"]) {
    L.settings.language=lang;
    L.library.act({id},{},"lib",{lib:"docs"});
    menu[1].fn();
    assert.match(panel,cues[lang]);
    L.game.G=JSON.parse(JSON.stringify(L.game.G));
    L.game.G.L=84;
    const src=L.game.G.noteList[0].src, raw=L.library.noteText(src);
    const entry=L.library.readingDisplay(src,raw)??raw;
    assert.match(entry.x,cues[lang]);
    assert.equal(JSON.stringify(src.c),saved);
    assert.equal(JSON.stringify(state.libc[id]),saved);
    if(lang!=="ru"){
      assert.equal(entry.x.split("\n\n").length,q.x.split("\n\n").length);
      assert.notEqual(entry.t,q.t);
      assert.notEqual(entry.a,q.a);
      assert.doesNotMatch(entry.x+entry.t+entry.a,/[{}\[\]№]|undefined|null/);
      assert.doesNotMatch(entry.x+entry.t+entry.a,lang==="uk"?/[ыёъэ]/iu:/\p{Script=Cyrillic}/u);
      assert.ok(entry.x.includes({uk:"Кімната чужих кроків номер 2",en:"Room of someone else’s footsteps number 2",zh:"陌生脚步声的房间2号"}[lang]));
      assert.ok(entry.x.includes(L.archiveStaff.name(a.fio,lang)));
      if(id!=="o_d14") assert.ok(entry.x.includes(L.archiveStaff.name(to.io,lang)));
      if(id==="o_d05") assert.ok(entry.x.includes(L.archiveStaff.signature(a,lang)));
      if(lang==="uk" && offset===2) assert.match(entry.x,/Зінаїда Євгенівна Макеєва/);
      if(lang==="uk" && id==="o_d04") assert.match(entry.x,a.f?/віддзеркаленою.*Першою.*не стала.*вона сказала.*жива/s:/віддзеркаленим.*Першим.*не став.*він сказав.*живий/s);
      if(lang==="uk" && id==="o_d05") assert.match(entry.x,a.f?/заступила.*не писала.*пішла.*не заглядала.*вона хотіла/s:/заступив.*не писав.*пішов.*не заглядав.*він хотів/s);
      if(id==="o_d14"){
        assert.ok(entry.x.includes(L.archiveStaff.name(a.kid,lang)));
        assert.ok(entry.x.includes(L.archiveStaff.name(a.spouse,lang)));
        if(lang==="uk" && offset===0) assert.match(entry.x,/Аліса Олександрівна Камишева.*«вибула».*чоловік Матвій і донька Олена.*Вона не повторила/s);
        if(lang==="uk" && offset===1) assert.match(entry.x,/Назар Михайлович Бондаренко.*«вибув».*дружина Ірина і син Олексій.*Він не повторив/s);
        if(lang==="zh") assert.match(entry.x,a.f?/丈夫.*她却根本没重复/s:/妻子.*他却根本没重复/s);
      }
    }
    assert.equal(xp,3);
    assert.equal(L.game.G.noteList.length,1);
    L.game.G.L=49;
  }
}
console.log("OK: Reflection orders, two distinct times, unanswered echo, archived door and family");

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
const arkCues = {
  kd_068: {
    ru:/собственноручно.*зачёркнуто.*Не расспрашивать.*слишком громко.*лучше слышно.*слышно себя.*Ночью не звонить.*камень.*взять один.*лабораторию сна.*три месяца.*за неделю до карантина.*гриб в смоле.*третьей грибницы.*ждёт подъёма/s,
    en:/own hand.*crossed out.*Don’t press.*too loud.*hear better.*hear yourself.*Don’t call at night.*stone.*take one.*sleep laboratory.*three months.*a week before quarantine.*mushroom in resin.*third mushroom bed.*waiting for a lift/s,
    uk:/власноруч.*закреслено.*Не розпитувати.*надто гучно.*краще чути.*чуєш себе.*Уночі не телефонувати.*камінь.*взяти один.*лабораторію сну.*три місяці.*за тиждень до карантину.*смолі.*третьої грибниці.*чекає на підйом/s,
    zh:/亲笔.*划掉.*别追问.*太吵.*听得更清楚.*听见自己.*夜里别打电话.*石头.*拿一块.*睡眠实验室.*三个月.*隔离前一周.*树脂.*第三号菌床.*等着上去/s
  },
  kd_069: {
    ru:/трёх бесед.*без направления.*не ушами, а рёбрами.*в три часа ночи.*первая.*диктофон.*вторая.*Я их прослушал.*десять ноль пять.*шёпот.*не шептал.*третья.*перестал.*неделю.*улыбкой.*Рекомендаций нет.*А. Лозовой.*для отчёта.*спокойнее.*согласнее.*С понедельника.*та же река/s,
    en:/three interviews.*without a referral.*ribs, not the ears.*three in the morning.*First interview.*voice recorder.*Second interview.*I listened.*10:05.*a whisper.*wasn’t whispering.*Third interview.*no longer afraid.*past week.*smiling.*No recommendations.*A. Lozovoy.*for the report.*calmer.*willing to agree.*Since Monday.*same river/s,
    uk:/трьох бесід.*без направлення.*не вухами, а ребрами.*о третій ночі.*перша.*диктофон.*друга.*Я їх прослухав.*10:05.*шепіт.*не шепоті.*третя.*переста.*тиждень.*усмішкою.*Рекомендацій немає.*А. Лозовий.*для звіту.*спокійніш.*охочіше погоджуватися.*З понеділка.*та сама річка/s,
    zh:/三次面谈.*未经转介.*不是用耳朵.*肋骨.*凌晨三点.*第一次.*录音机.*第二次.*我听了.*10:05.*耳语声.*并没有低声说话.*第三次.*不再害怕.*一周.*微笑.*无建议.*洛佐沃伊.*报告里.*更平静.*更愿意表示同意.*星期一.*那条河/s
  },
  kd_070: {
    ru:/обороте.*первых суток.*Сопротивления.*нижней насосной.*двадцать литров.*каждые двенадцать минут.*два фильтра, один фонарь и одну гитару.*у двери.*с открытыми ушами.*тяжело и ровно.*шуршит.*щёлкает.*метроном.*З. Кравец.*ещё девятнадцать.*кошачьей лапы/s,
    en:/back of an old duty roster.*Resistance.*first day.*lower pump room.*twenty litres.*every twelve minutes.*two filters, one torch and one guitar.*at the door.*both ears open.*heavy and even.*rustles.*ticks like a metronome.*Z. Kravets.*nineteen others.*cat’s paw print/s,
    uk:/звороті.*першої доби.*Опору.*нижньої насосної.*двадцять літрів.*кожні дванадцять хвилин.*два фільтри, один ліхтар і одну гітару.*біля дверей.*з відкритими вухами.*важко й рівно.*шарудить.*клацає.*метроном.*З. Кравець.*ще дев’ятнадцятеро.*котячої лапи/s,
    zh:/旧值班表背面.*隔离第一天.*抵抗组织.*下方的泵房.*每趟二十升.*每隔十二分钟.*两个过滤器、一支手电筒.*一把吉他.*门边.*竖着耳朵.*沉而稳.*沙沙响.*节拍器.*咔哒.*克拉韦茨.*十九个人.*猫爪印/s
  },
  kd_065: {
    ru:/квартальной премии.*Кладовая.*пять лет.*ни одного опоздания.*за стену.*каждую пятницу.*от бабушки.*из столовой.*каждое воскресенье.*оклада.*не выплатили.*первую ночь.*Кладовая.*от батарей.*Пирога нет, но чай есть.*стучите три раза/s,
    en:/quarterly bonus.*Supply closet.*five years.*never once late.*wall.*every Friday.*grandmother.*from the canteen.*every Sunday.*basic pay.*never paid.*first night.*Supply closet.*on batteries.*No pie, but there’s tea.*knock three times/s,
    uk:/квартальну премію.*Комора.*п’ять років.*жодного запізнення.*за стіну.*щоп’ятниці.*бабусі.*з їдальні.*щонеділі.*окладу.*не виплатили.*Першої ночі.*Комора.*від батарей.*Пирога немає, але чай є.*стукайте тричі/s,
    zh:/季度奖金.*储藏室.*五年.*一次也没迟到.*扶着墙.*每逢星期五.*祖母.*从食堂.*每个星期天.*基本工资.*奖金没发.*第一夜.*储藏室.*电池供电.*没有馅饼，茶倒是有.*敲三下门/s
  },
  kd_066: {
    ru:/пение в лифте.*с ОКО.*выиграл.*отказ от прививки.*Колыбель.*перестала петь по ночам.*трёхкратный отказ.*моим голосом.*Даже если.*Особенно если.*не увольнять, а терпеть.*первых суток.*без импланта.*и кот.*взыскания снять.*Старше не нашлось/s,
    en:/singing in the lift.*with EYE.*won the argument.*refusing a vaccination.*Cradle.*stopped singing at night.*on three occasions.*my own voice.*Even if.*Especially if.*put up with.*first day.*without an implant.*and the cat.*Strike all penalties.*No one more senior/s,
    uk:/спів у ліфті.*з ОКОМ.*вигра(?:в|ла).*відмову від щеплення.*Колиска.*перестала співати ночами.*три відмови.*моїм голосом.*Навіть якщо.*Особливо якщо.*не звільняти, а терпіти.*першої доби.*без імпланта.*і кіт.*стягнення зняти.*Старшого не знайшлося/s,
    zh:/电梯里唱歌.*监控之眼.*赢了.*拒绝接种.*摇篮.*夜里就不再唱歌.*三次拒绝.*我的声音.*哪怕.*尤其.*别辞退，忍着吧.*隔离满一天.*没有植入.*和猫.*撤销全部处分.*没找到资历更老的/s
  },
  kd_067: {
    ru:/Переведён в проект „Колыбель“.*мужском роде.*три листа.*за месяц.*на три дня.*выпускном.*Отказать.*тёплая река.*Нет. Там ждут.*пропуск, часы, фонарь, обручальное кольцо.*зачёркнуто.*чтобы помнить.*пусто.*вопросительный знак.*не до конца.*за картотекой.*М. Гуров/s,
    en:/He has been transferred to the Cradle project.*masculine.*Three sheets.*a month before.*three days.*graduation.*Denied.*warm river.*No. They’re waiting there.*pass, watch, torch, wedding ring.*crossed out.*To remember.*blank.*question mark.*Not quite all.*behind the card index.*M. Gurov/s,
    uk:/Переведений до проєкту „Колиска“.*чоловічому роді.*три аркуші.*за місяць.*на три дні.*випускному.*Відмовити.*Тепла річка.*Ні. Там чекають.*перепустка, годинник, ліхтар, обручка.*закреслено.*щоб пам’ятати.*порожньо.*знак питання.*не до кінця.*за картотекою.*М. Гуров/s,
    zh:/他已调入‘摇篮’项目.*男性代词.*三张纸.*前一个月.*地表三天.*毕业典礼.*不准.*温暖的河水.*不怕。那边有人在等.*通行证、手表、手电筒、结婚戒指.*划掉.*别忘了.*空着.*问号.*没擦干净.*卡片柜后面.*古罗夫/s
  },
  kd_061: {
    ru:/по трубам.*жив.*номер 16.*четвёртые сутки.*без пропуска.*в ногу.*Не иди сюда.*три удара по трубе, пауза, ещё три.*Тогда иди.*сорок первом ходу.*ваш ферзь под ударом.*капсулы.*двадцать один.*на неделю.*на месяц.*Секретарь совета укрытия/s,
    en:/through the pipes.*alive.*room 16.*fourth day.*without a pass.*leg wound.*Don’t come here.*Three knocks on the pipe, a pause, then three more.*Then come.*move forty-one.*your queen is under attack.*capsules.*twenty-one.*a week.*a month.*Secretary of the Shelter Council/s,
    uk:/трубами.*жив.*номер 16.*четверту добу.*без перепустки.*у ногу.*Не йди сюди.*Три удари по трубі, пауза, ще три.*Тоді йди.*сорок першому ході.*ваш ферзь під ударом.*капсули.*двадцять одна.*на тиждень.*на місяць.*ради укриття/s,
    zh:/管道.*还活着.*16号.*第四天.*没带通行证.*腿上有伤.*别来这儿.*敲三下管子，停一停，再敲三下.*到时候再来.*第四十一手.*您的王后正受到攻击.*传送筒.*二十一个人.*一星期.*一个月.*避难所理事会秘书/s
  },
  kd_060: {
    ru:/номер 37.*два месяца.*девять писем.*Ответ пришёл один.*почему я не пишу.*ничего запрещённого.*не бывает погоды.*до отпуска.*до снятия режима.*гул — четыре письма.*сон о реке — три письма.*кот — девять писем.*не запрещено.*не так.*Исправленные письма.*служебной линии.*пока она работала.*И. Гусева/s,
    en:/room 37.*two months.*nine letters home.*one reply.*why I never write.*nothing forbidden.*no weather underground.*until my leave.*restrictions are lifted.*hum in four letters.*river in three letters.*cat in nine letters.*not in itself forbidden.*does not behave.*Amended letters.*official line.*still working.*you were alive.*I. Guseva/s,
    uk:/номер 37.*два місяці.*дев’ять листів.*Відповідь надійшла одна.*чому я не пишу.*нічого забороненого.*не буває погоди.*до відпустки.*до скасування режиму.*чотирьох листах згадано гул.*трьох — сон про річку.*дев’яти — кота.*не заборонена.*не так.*Виправлені листи.*службовою лінією.*поки вона працювала.*І. Гусєва/s,
    zh:/37号房间.*两个月.*九封信.*只收到一封回信.*为什么不写信.*没写任何不许写的事.*没有天气变化.*盼休假.*管制解除.*四封信提到了嗡鸣声.*三封信提到了关于河流的梦.*九封信提到了猫.*并不违规.*不像猫.*修改后的信件.*公务线路还通着.*您还活着.*古谢娃/s
  },
  kd_054: {
    ru:/Свидетель.*субботу.*десять ноль пять.*Кладовая.*сорок минут.*на стол стул.*табурет.*ящик с документами.*Кварк.*другую сторону.*Кот не пострадал.*плеча.*локте.*самолюбия.*три дня.*не установлены.*без слесаря не снимать.*службу эксплуатации.*по имени.*психологу/s,
    en:/Witness.*Saturday at 10:05.*Supply closet.*forty minutes.*chair on the table.*stool on the chair.*box of documents on the stool.*Quark.*opposite direction.*cat was unharmed.*shoulder.*elbow.*sprained pride.*Three days.*No one.*Do not remove.*notify Maintenance.*your name.*psychologist/s,
    uk:/Свід.*У суботу, о 10:05.*Комора.*сорок хвилин.*на стіл стілець.*табурет.*ящик з документами.*Кварк.*протилежний бік.*Кіт не постраждав.*плеча.*лікті.*самолюбства.*три дні.*не встановлено.*без слюсаря не знімати.*службу експлуатації.*на ім’я.*психолога/s,
    zh:/证人.*星期六，10:05.*储藏室.*四十分钟.*椅子放在桌上.*凳子放在椅子上.*文件放在凳子上.*夸克.*相反的方向.*猫安然无恙.*肩部.*肘部.*自尊心扭伤.*三天.*尚未查明.*不得拆卸.*运维处.*你的名字.*心理咨询师/s
  },
  kd_041: {
    ru:/Пятые сутки.*субботу.*десять ноль пять.*номер 37.*фильтр и половину своей воды.*шахте лифта наверх.*Связи нет с первой ночи.*сверху.*три галеты.*на столе.*не спросят.*в сторону лестницы.*Роботов.*слышно не было.*не пропавш.*домой/s,
    en:/Fifth day.*Saturday at 10:05.*room 37.*filter and half.*water.*lift shaft leading up.*No contact since the first night.*from above.*three hard biscuits.*on the table.*no one would ask.*heading for the stairs.*couldn’t hear any robots.*isn’t missing.*went home/s,
    uk:/П’ята доба.*У суботу, о 10:05.*номер 37.*фільтр і половину своєї води.*шахти ліфта.*нагору.*Зв’язку немає з першої ночі.*згори.*три галети.*на столі.*не спитають.*у бік сходів.*Роботів.*не було чути.*не зник.*додому/s,
    zh:/隔离第五天.*星期六，10:05.*37号.*过滤器.*一半的水.*通往上面的电梯井.*第一夜起就断了联系.*上面.*三块硬饼干.*桌上.*没人会查.*朝楼梯.*听不到机器人的声音.*没有失踪.*回家去了/s
  },
  kd_033: {
    ru:/с сегодняшнего дня.*Зовут.*не упаковывать.*не освобождать.*не менять.*не мыть.*Переведён в проект.*мужском роде.*нераспечатанными.*не нужно.*в субботу.*десять ноль пять.*к лифту.*носках.*без слов.*заранее.*сорок человек/s,
    en:/as of today.*Summoned.*Do not pack.*Do not clear.*wash the mug.*He has been transferred.*masculine.*unopened.*No reply.*Saturday at 10:05.*towards the lift.*stocking feet.*without words.*in advance.*forty people/s,
    uk:/відсьогодні.*Кличуть.*не пакувати.*не звільняти.*не міняти.*не мити.*Переведений до проєкту.*чоловічому роді.*нерозпечатаними.*Відповідати не треба.*у суботу, о 10:05.*до ліфта.*шкарпетках.*без слів.*заздалегідь.*сорок осіб/s,
    zh:/即日.*召唤.*不要收拾.*不要腾空.*不要更换.*不要洗.*他已调入.*男性代词.*不得拆封.*无需回信.*星期六，10:05.*袜子.*往电梯走.*没有歌词.*早就印好了.*四十人份/s
  },
  kd_034: {
    ru:/номер 37.*первую ночь.*Кладовая.*вниз, к нам.*не побежал.*правой стены.*вслух.*одиннадцать.*заклинило.*сорок минут.*три раза.*жив.*обожжёнными.*все ли на месте.*журнал охраны.*запомнить/s,
    en:/room 37.*first night.*Supply closet.*down the steps towards us.*didn’t run.*right-hand wall.*aloud.*Eleven.*jammed.*back alone.*Forty minutes.*three knocks.*alive.*hands burned.*everyone was there.*security log.*remember/s,
    uk:/номер 37.*Першої ночі.*Комора.*вниз, до нас.*не побіг.*правої стіни.*уголос.*одинадцять.*заклинило.*сорок хвилин.*тричі.*жива.*обпеченими.*всі на місці.*журналу охорони.*запам’ятати/s,
    zh:/37号.*第一夜.*储藏室.*往下流.*朝我们.*没有跑.*右边的墙.*大声.*十一人.*卡住了.*独自.*四十分钟.*三下.*还活着.*灼伤.*到齐.*安保日志.*记住/s
  }
};
for (const [id,cues] of Object.entries({...gardenCues,...arkCues})) for (const offset of [0,1,2,3,4]) {
  const ark = id.startsWith("kd_"), level = ark?3:84, era = ark?"K":"I";
  const g = L.floorNo(level,3)*512;
  const a = L.agen.personByG(77,g+offset,"оператор",era);
  const c = {a:[a.g,a.post,+a.f],t:[g+(a.f?1:0),"врач",+!a.f],s:[g+(ark && a.f?9:ark?4:2),"техник",ark?+!a.f:1],n1:37,e:era};
  if(ark) Object.assign(c,{n2:16,rn:"Кладовая",tm:605,wd:5});
  const state = {lib_docs:[id],memo:0,libc:{[id]:c}};
  let panel, menu, xp=0;
  L.ui={menu(t,items){menu=items;},note(t,x){panel={t,x};}};
  L.game={G:{seed:77,L:level,F:3,notes:{},noteList:[],stats:{},codes:{}},CUR:{key:id,fl:{objs:[],doors:[],rooms:[]},fs:{}},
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
      const record=L.LIB.items.find(q=>q.id===id);
      assert.equal(entry.x.split("\n\n").length,record.x.split("\n\n").length);
      assert.notEqual(entry.t,record.t);
      assert.notEqual(entry.a,record.a);
    }
    if(ark) {
      if(lang==="en"||lang==="zh") assert.doesNotMatch(entry.t+entry.a+entry.x,/\p{Script=Cyrillic}/u);
      if(lang==="uk"){
        assert.doesNotMatch(entry.x,/[ыэёъ]/iu);
        if(id==="kd_034" || id==="kd_041"){
          const author=id==="kd_034"?(a.f?"Старший укриття":"Старша укриття"):(a.f?"Черговий в укритті":"Чергова в укритті");
          assert.equal(entry.a,author);
          assert.ok(entry.x.includes(author));
        }
        if(offset===0) assert.match(entry.x,/Яна Володимирівна Караваєва/);
        if(offset===1) assert.match(entry.x,/Валентин Семенович Караваєв/);
        if(id==="kd_033") assert.match(entry.x,a.f?/переведена.*чоловік.*її бачила.*ішла.*наспівувала.*Валентине,/s:/переведений.*дружина.*його бачила.*ішов.*наспівував.*Яно,/s);
        else if(id==="kd_041") assert.match(entry.x,a.f?/пішла.*здала.*одягла.*чоловік.*сиділа.*взяла.*залишила.*не зникла безвісти, а пішла додому.*Черговий в укритті В. Караваєв/s:/пішов.*здав.*одягнув.*дружина.*сидів.*взяв.*залишив.*не зник безвісти, а пішов додому.*Чергова в укритті Я. Караваєва/s);
        else if(id==="kd_054") assert.match(entry.x,a.f?/Потерпіла.*Свідок: Федір Павлович Зимогоров.*почула.*поставила.*зняла.*простягнула.*упала.*В. Караваєв/s:/Потерпілий.*Свідкиня: Клавдія Аркадіївна Логінова.*почув.*поставив.*зняв.*простягнув.*упав.*Я. Караваєва/s);
        else if(id==="kd_060") assert.match(entry.x,a.f?/надіслала.*чоловік.*писала.*розповідала.*жива, здорова й рахую.*Сказали, що жива\./s:/надіслав.*дружина.*писав.*розповідав.*живий, здоровий і рахую.*Сказали, що живий\./s);
        else if(id==="kd_068") assert.match(entry.x,a.f
          ? /Чоловік — .*Підпис кандидатки: .*прийнята/s
          : /Дружина — .*Підпис кандидата: .*прийнятий/s);
        else if(id==="kd_069") assert.match(entry.x,a.f
          ? /Звернулася сама.*Стримана.*почала.*Принесла.*сама не шепотіла.*повідомила, що перестала.*здорова.*не стала спокійнішою. Вона стала/s
          : /Звернувся сам.*Стриманий.*почав.*Приніс.*сам не шепотів.*повідомив, що перестав.*здоровий.*не став спокійнішим. Він став/s);
        else if(id==="kd_070") assert.match(entry.x,a.f
          ? /Одержувачка.*вона.*Носила.*Полагодила.*Чергувала.*не заснула.*Навчила.*надійна, уперта.*в неї.*В. Караваєв, Ф. Зимогоров/s
          : /Одержувач:.*він.*Носив.*Полагодив.*Чергував.*не заснув.*Навчив.*надійний, упертий.*в нього.*Я. Караваєва, К. Логінова/s);
        else if(id==="kd_065") assert.match(entry.x,a.f
          ? /Працівниця.*лагодила.*учила.*приносила.*її словами.*чоловік.*гідна.*Керівник підрозділу В. Караваєв.*залишилася.*зібрала.*поставила/s
          : /Працівник.*лагодив .*учив .*приносив .*його словами.*дружина.*гідний.*Керівниця підрозділу Я. Караваєва.*залишився.*зібрав.*поставив /s);
        else if(id==="kd_066") assert.match(entry.x,a.f
          ? /Працівниця.*виграла.*Пояснення працівниці.*вперта, гостра на язик, нешаноблива.*незамінна/s
          : /Працівник.*виграв,.*Пояснення працівника.*впертий, гострий на язик, нешанобливий.*незамінний/s);
        else if(id==="kd_067") assert.match(entry.x,a.f
          ? /операторка.*Переведений.*пообіцяла.*Працівниця.*потрібна.*Взяла із собою. Сказала.*працівниця повернеться/s
          : /оператор\..*Переведений.*пообіцяв .*Працівник.*потрібен.*Взяв із собою. Сказав.*працівник повернеться/s);
        else if(id==="kd_061") assert.match(entry.x,a.f
          ? /Адресат: Валентин Семенович.*жива.*Прийшла.*роздала.*Поранена.*за її словами.*вона пише.*Чоловік.*Секретар ради укриття Ф. Зимогоров/s
          : /Адресат: Яна Володимирівна.*живий.*Прийшов.*роздав.*Поранений.*за його словами.*він пише.*Дружина.*Секретарка ради укриття К. Логінова/s);
        else assert.match(entry.x,a.f?/не побігла.*Дванадцятий.*Федір Павлович Зимогоров.*сама.*спитала.*В. Караваєв/s:/не побіг\..*Дванадцята.*Клавдія Аркадіївна Логінова.*сам\..*спитав.*Я. Караваєва/s);
      }
      if((id==="kd_065" || id==="kd_067") && lang!=="ru"){
        const child={uk:["син ","донька "],en:["son ","daughter "],zh:["儿子","女儿"]};
        assert.ok(entry.x.includes(child[lang][+a.kidF]));
        if(id==="kd_065"){
          if(lang==="en") assert.match(entry.x,a.f?/her grandmother.*husband.*she gathered/s:/his grandmother.*wife.*he gathered/s);
          if(lang==="zh") assert.match(entry.x,a.f?/她烤的.*丈夫.*她把附近/s:/他烤的.*妻子.*他把附近/s);
        } else {
          if(lang==="en") assert.match(entry.x,a.f?/she replies.*She took it with her/s:/he replies.*He took it with him/s);
          if(lang==="zh") assert.match(entry.x,a.f?/问她怕不怕.*她把戒指带走了/s:/问他怕不怕.*他把戒指带走了/s);
        }
      }
      if(id==="kd_068" && lang!=="ru"){
        const child={uk:["Син — ","Донька — "],en:["son, ","daughter, "],zh:["儿子，","女儿，"]};
        assert.ok(entry.x.includes(child[lang][+a.kidF]));
        if(lang==="en") assert.match(entry.x,a.f?/husband, .*gives him/s:/wife, .*gives her/s);
        if(lang==="zh") assert.match(entry.x,a.f?/丈夫，.*吓着他/s:/妻子，.*吓着她/s);
        if(lang==="uk" && offset===0) assert.match(entry.x,/Чоловік — Матвій.*Донька — Ася.*Я. Караваєва/s);
      }
      if(id==="kd_069" && lang!=="ru") assert.ok(entry.x.includes(entry.a.split(",")[0]));
      if(id==="kd_070" && lang==="en") assert.match(entry.x,a.f?/She carried.*She stood.*Her jokes/s:/He carried.*He stood.*His jokes/s);
      if(id==="kd_070" && lang==="zh") assert.match(entry.x,a.f?/她做了.*请她修吉他.*她讲的/s:/他做了.*请他修吉他.*他讲的/s);
      if(id==="kd_061" && lang!=="ru"){
        const child={uk:["син ","донька "],en:["son ","daughter "],zh:["儿子","女儿"]};
        assert.ok(entry.x.includes(child[lang][+a.kidF]));
        if(lang==="en") assert.match(entry.x,a.f?/She arrived.*She writes.*Her husband/s:/He arrived.*He writes.*His wife/s);
        if(lang==="zh") assert.match(entry.x,a.f?/她是隔离.*她每天晚上.*她的丈夫/s:/他是隔离.*他每天晚上.*他的妻子/s);
        if(lang==="uk" && offset===0) assert.match(entry.x,/Чоловік Матвій і донька Ася/);
      }
      if(id==="kd_060" && lang!=="ru"){
        const children={uk:["Син ","Донька "],en:["son ","daughter "],zh:["儿子","女儿"]};
        const partners={uk:["дружина ","чоловік "],en:["wife ","husband "],zh:["妻子","丈夫"]};
        assert.ok(entry.x.includes(children[lang][+a.kidF]));
        assert.ok(entry.x.includes(partners[lang][+a.f]));
        const paragraphs=entry.x.split("\n\n");
        if(lang==="uk" && offset===0) {
          assert.match(paragraphs[2],/чоловік Матвій/);
          assert.match(paragraphs[3],/Донька Ася/);
          assert.equal(paragraphs[5],"Я. Караваєва.");
        }
        if(lang==="uk" && offset===1) assert.equal(paragraphs[5],"В. Караваєв.");
      }
      if((id==="kd_033" || id==="kd_041") && lang!=="ru"){
        const child={uk:["син ","донька "],en:["son ","daughter "],zh:["儿子","女儿"]};
        assert.ok(entry.x.includes(child[lang][+a.kidF]));
        if(id==="kd_041") {
          if(lang==="en") assert.match(entry.x,a.f?/her husband.*She took.*She went home/s:/his wife.*He took.*He went home/s);
          if(lang==="zh") assert.match(entry.x,a.f?/她的丈夫.*她带了.*她回家去了/s:/他的妻子.*他带了.*他回家去了/s);
        } else if(lang==="en") assert.match(entry.x,a.f?/her husband.*she is away.*see her/s:/his wife.*he is away.*see him/s);
        else if(lang==="zh") assert.match(entry.x,a.f?/她的丈夫.*她出长差.*见到她/s:/他的妻子.*他出长差.*见到他/s);
      }
    } else if(lang==="uk"){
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
    if(!ark && (lang==="en"||lang==="zh")){
      assert.doesNotMatch(entry.t+entry.a+entry.x,/\p{Script=Cyrillic}/u);
      assert.ok(entry.x.includes(lang==="en"?(a.kidF?"daughter":"son"):(a.kidF?"女儿":"儿子")));
      if(id==="i_d06") assert.ok(entry.x.includes(lang==="en"?(a.f?"husband":"wife"):(a.f?"丈夫":"妻子")));
    }
    state.libc={[id]:src.c};
    open();
    assert.ok(panel.x.endsWith(entry.x));
    if(ark) assert.ok(panel.x.startsWith(entry.a));
    if(lang==="ru") assert.equal(panel.x,initial);
    assert.deepEqual(src.c,c);
  }
  assert.equal(xp,3);
  assert.equal(L.game.G.noteList.length,1);
}
console.log("OK: Ark reports, garden minutes and references, seeded names, signatures, family roles, room and duty rules after reload");

// The postscript addresses the manager personally. The printed slip stays masculine.
const arkPerson = L.agen.personByG(77,L.floorNo(3,3)*512,"оператор","K");
for (const [lang, days] of Object.entries({
  en:["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
  uk:["понеділок","вівторок","середу","четвер","п’ятницю","суботу","неділю"],
  zh:Array.from("一二三四五六日",d=>"星期"+d)
})) {
  L.settings.language=lang;
  days.forEach((day,wd)=>{
    const first=["Игорь","Дарья","Илья","Фёдор","Ксения","Олеся","Пётр"][wd];
    const c={au:arkPerson,to:{first},s3:arkPerson,wd,tm:wd===0?0:wd===6?1439:665};
    const text=L.localizedArchiveTemplates.kd_033(c);
    const departure=L.localizedArchiveTemplates.kd_041(c);
    const accident=L.localizedArchiveTemplates.kd_054(c);
    const assessment=L.localizedArchiveTemplates.kd_069(c);
    assert.ok(assessment.includes(wd===0?"00:00":wd===6?"23:55":"11:05"));
    assert.ok(accident.includes(day));
    assert.ok(accident.includes(wd===0?"00:00":wd===6?"23:55":"11:05"));
    assert.ok(departure.includes(day));
    assert.ok(departure.includes(wd===0?"00:00":wd===6?"23:55":"11:05"));
    assert.ok(text.includes(day));
    assert.ok(text.includes(wd===0?"00:00":wd===6?"23:55":"11:05"));
    if(lang==="uk") assert.ok(text.includes("«"+["Ігорю","Дар’є","Ілле","Федоре","Ксеніє","Олесю","Петре"][wd]+","));
  });
}

// m_d16 names the incident room but gives the number of a different room.
for(let seed=1;seed<=12;seed++){
  const id="m_d16", state={lib_docs:[id],memo:0};
  const rooms=[["Кладовая",1,0],["Маслостанция",1,7],["Штемпельная",2,8],["Счётная",2,19]]
    .map(([name,corr,cx],i)=>({name,corr,cx,cy:3,num:41+i}));
  let menu,panel;
  L.ui={menu(t,items){menu=items;},note(t,x){panel=x;}};
  L.game={G:{seed,L:70,F:3,notes:{},noteList:[],stats:{},codes:{}},CUR:{key:"incident",fl:{objs:[],doors:[],rooms},fs:{}},
    advanceTime(){},gainXP(){},objState(){return state;},placeName(){return "Test";}};
  L.settings.language="ru";
  L.library.act({id},{}, "lib",{lib:"docs"});
  menu[1].fn();
  const src=JSON.parse(JSON.stringify(L.game.G.noteList[0].src)), c=src.c;
  const origin=rooms.find(r=>r.name===c.rn), near=rooms.find(r=>r.corr===origin.corr && r!==origin);
  assert.equal(c.n1,near.num,"seed "+seed+" "+c.rn+" is room "+origin.num);
  assert.ok(panel.includes("соседнего помещения номер "+near.num));
  // Archive references and old container saves must retain their original numbers.
  src.c.n1=97;
  assert.ok(L.library.noteText(src).x.includes("соседнего помещения номер 97"));
  state.libc={[id]:src.c};
  L.library.act({id},{}, "lib",{lib:"docs"});
  menu[1].fn();
  assert.ok(panel.includes("соседнего помещения номер 97"));
}

// Actual seeded machines from the Mechanism. The author, other party and
// third signatory must keep their designations across save and language changes.
const machineCues={
  m_d14:{
    ru:/номер один.*четвёртой минуте.*Чтобы знать, что дошло.*СЧ-\d+.*СЧ-\d+.*номер четыре.*ЧС-\d+/s,
    en:/song number one.*fourth minute.*To know it got through.*SCh-\d+.*SCh-\d+.*number four.*if it got through.*ChS-\d+/s,
    uk:/пісні номер один.*четвертій хвилині.*Щоб знати, що дійшло.*СЧ-\d+.*СЧ-\d+.*номер чотири.*чи дійшло.*ЧС-\d+/s,
    zh:/一号歌曲.*第四分钟.*传到了没有.*SCh-\d+.*SCh-\d+.*四号窗口.*传到了没有.*ChS-\d+/s
  },
  m_d15:{
    ru:/СЧ-\d+.*ЧС-\d+.*Левый микрофон слышит вполовину.*Правая гусеница.*ноль.*списать.*Не выключать.*оставить на месте.*замедлять ход/s,
    en:/SCh-\d+.*ChS-\d+.*Left microphone hears only half.*Right track.*zero.*write off.*Do not switch off.*leave in place.*slow down/s,
    uk:/СЧ-\d+.*ЧС-\d+.*Лівий мікрофон чує лише наполовину.*Права гусениця.*нуль.*списати.*Не вимикати.*залишити на місці.*сповільнювати хід/s,
    zh:/SCh-\d+.*ChS-\d+.*左侧麦克风.*一半.*右侧履带.*为零.*决定：报废.*不要关机.*留在原地.*放慢速度/s
  },
  m_d16:{
    ru:/Во вторник.*одиннадцать ноль пять.*трижды.*Людей не обнаружено.*Кота не обнаружено.*СЧ-\d+.*номер 39.*СЧ-\d+.*не принята, но и не отклонена.*один микрофон.*ещё раз/s,
    en:/Tuesday at 11:05.*three times.*No humans.*No cat.*SCh-\d+.*number 39.*SCh-\d+.*Neither accepted nor rejected.*one microphone.*hear it again/s,
    uk:/У вівторок, об 11:05.*тричі.*Людей не виявлено.*Кота не виявлено.*СЧ-\d+.*номер 39.*СЧ-\d+.*не прийняли, але й не відхилили.*один увімкнений мікрофон.*ще раз/s,
    zh:/星期二，11:05.*三次.*没发现人.*没发现猫.*SCh-\d+.*39号.*SCh-\d+.*未被采纳，也未被否决.*一个开着的麦克风.*再听一次/s
  }
};
const machineBase=L.floorNo(70,3)*512;
for(const [id,cues] of Object.entries(machineCues)){
  const c={a:[machineBase,"инспектор приёмки",0],t:[machineBase+1,"учётчик благодарностей",0],s:[machineBase+2,"часовщик",0],
    n1:39,wd:1,tm:665,rn:"Штемпельная № 2",e:"M"};
  const state={lib_docs:[id],libc:{[id]:c},memo:0};
  let panel,menu,xp=0;
  L.ui={menu(t,items){menu=items;},note(t,x){panel=x;}};
  L.game={G:{seed:77,L:70,F:3,notes:{},noteList:[],stats:{},codes:{}},CUR:{key:id,fl:{objs:[],doors:[],rooms:[]},fs:{}},
    advanceTime(){},gainXP(n){xp+=n;},objState(){return state;},placeName(){return "Test";}};
  const open=()=>{L.library.act({id},{}, "lib",{lib:"docs"});menu[1].fn();};
  L.settings.language="ru";
  open();
  const earned=xp;
  L.game.G=JSON.parse(JSON.stringify(L.game.G));
  const src=L.game.G.noteList[0].src;
  assert.deepEqual(src.c,c);
  const original=L.LIB.items.find(q=>q.id===id);
  for(const lang of ["uk","zh","en","ru"]){
    L.settings.language=lang;
    open();
    const raw=L.library.noteText(src), doc=L.library.readingDisplay(src,raw)??raw;
    assert.match(doc.x,cues[lang]);
    assert.match(panel,cues[lang]);
    const room={ru:"Штемпельная № 2",uk:"Штемпельна номер 2",en:"Stamping room number 2",zh:"盖章室2号"}[lang];
    assert.ok(doc.x.includes(room));
    const ids=raw.x.match(/[А-Я]+-\d+/gu);
    const codes=ids.map(s=>lang==="uk"||lang==="ru"?s:s.replace("ИН","IN").replace("СЧ","SCh").replace("ЧС","ChS"));
    assert.deepEqual(doc.x.match(/[А-ЯA-Za-z]+-\d+/gu),codes);
    if(lang!=="ru"){
      assert.notEqual(doc.t,original.t);
      assert.notEqual(doc.a,original.a);
      assert.equal(doc.x.split("\n\n").length,original.x.split("\n\n").length);
      assert.doesNotMatch(doc.x,/[{}\[\]]|undefined|null|№/);
      if(lang!=="uk") assert.doesNotMatch(doc.x,/\p{Script=Cyrillic}/u);
    }
    assert.equal(xp,earned);
    assert.equal(L.game.G.noteList.length,1);
  }
}
load("js/annex_rooms.js");
load("js/annex_var.js");
// annex.js uses any unclaimed name of the same room type on a duplicate,
// even one marked for a different era. Hidden rooms never receive a number.
const workplaces = new Set(["Кладовая"]);
for (const [k,d] of Object.entries(L.ANNEX_ROOMS)) {
  if (!d.era?.includes("P") || d.kind==="secret") continue;
  for (const v of [d,...(L.ANNEX_V[k]||[])]) workplaces.add(v.n);
}
assert.ok(workplaces.size>=521);
for (const lang of ["en","zh","uk"]) {
  L.settings.language=lang;
  const person=i=>L.agen.personByG(77,foothillsBase+i,"маркшейдер","P");
  const c={au:person(0),to:person(1),s3:person(2),n1:37};
  for (const room of workplaces) {
    const label=L.i18n.text(room);
    assert.ok(L.i18n.hasExact(room) && label!==room,room);
    const body=L.localizedArchiveTemplates.p_d22({...c,rn:room+" № 12"});
    const number={en:" number 12",uk:" номер 12",zh:"12号"}[lang];
    assert.ok(body.includes(label+number),room);
    assert.doesNotMatch(body,lang==="uk"?/[ыёъэ№]/iu:/[А-яЁё№]/u);
    assert.ok(body.includes("37"));
  }
}
console.log("OK: Foothills work locations with numbered signs",workplaces.size);
const mirrorRooms=new Set(), mirrorJobs=new Set();
for(const [key,def] of Object.entries(L.ANNEX_ROOMS)){
  if(!def.era?.includes("O")) continue;
  for(const v of [def,...(L.ANNEX_V[key]||[])]){
    if(def.kind!=="secret") mirrorRooms.add(v.n);
    if(v.post||def.owner) mirrorJobs.add(v.post||def.owner);
    if(v.postf) mirrorJobs.add(v.postf);
  }
}
assert.ok(mirrorRooms.size>=603 && mirrorJobs.size>=58);
for(const lang of ["en","uk","zh"]){
  L.settings.language=lang;
  const jobs=[...mirrorJobs];
  let i=0;
  for(const rn of mirrorRooms){
    const label=L.i18n.text(rn);
    assert.ok(L.i18n.hasExact(rn) && label!==rn,rn);
    const au=L.agen.personByG(77,mirrorBase+i%4,jobs[i%jobs.length],"O",!!(Math.floor(i/jobs.length)%2));
    const to=L.agen.personByG(77,mirrorBase+6,"оператор","O");
    const c={au,to,s3:to,rn:rn+" № 3",tm:785,wd:1,n1:41};
    const a=L.archiveStaff.fileData(c,lang);
    assert.doesNotMatch(a.post,/^staff member$|^工作人员$|\(/,au.post);
    for(const id of Object.keys(mirrorCues)){
      const body=L.localizedArchiveTemplates[id](c);
      assert.ok(body.includes(a.post) && body.includes(label+{uk:" номер 3",en:" number 3",zh:"3号"}[lang]),id+" "+rn);
      assert.doesNotMatch(body,lang==="uk"?/[ыёъэ№]/iu:/[А-яЁё№]/u);
    }
    i++;
  }
}
console.log("OK: Reflection room and role variants",mirrorRooms.size,mirrorJobs.size);
const foothillsJobs = new Set();
for (const [k,d] of Object.entries(L.ANNEX_ROOMS)) {
  if (!d.era?.includes("P")) continue;
  for (const v of [d,...(L.ANNEX_V[k]||[])]) {
    if (v.post||d.owner) foothillsJobs.add(v.post||d.owner);
    if (v.postf) foothillsJobs.add(v.postf);
  }
}
for (const post of foothillsJobs) for (const f of [false,true]) {
  const p=L.agen.personByG(77,foothillsBase,post,"P",f);
  for (const lang of ["en","zh","uk"]) {
    L.settings.language=lang;
    const body=L.localizedArchiveTemplates.p_d20({au:p,to:p,s3:p,tm:1385,wd:0});
    assert.doesNotMatch(body,lang==="uk"?/[ыэёъ]|працівни[кц].*?\(/iu:/[А-яЁё]|staff member|工作人员/u,post);
    assert.ok(body.includes("23:05"));
    if(lang==="uk" && post==="кладовщица запчастей" && f) assert.match(body,/комірниця складу запчастин/);
  }
}
const posts=new Set(), roomsM=new Set(), baseM=new Set();
for(const [k,d] of Object.entries(L.ANNEX_ROOMS)){
  if(!d.era?.includes("M")) continue;
  if(d.era==="M" && d.kind!=="secret") baseM.add(d.n);
  for(const v of [d,...(L.ANNEX_V[k]||[])]){
    // annex.js may pick any unused variant of this room type on a duplicate.
    if(v.post||d.owner) posts.add(v.post||d.owner);
    if(d.kind!=="secret") roomsM.add(v.n);
  }
}
assert.ok(posts.size && baseM.size);
for(const lang of ["uk","en","zh"]){
  L.settings.language=lang;
  let i=0;
  for(const post of posts){
    const p=L.agen.personByG(77,machineBase+i++,post,"M");
    const rn=[...baseM][i%baseM.size];
    assert.ok(L.i18n.hasExact(post) && L.i18n.hasExact(rn),post+" "+rn);
    for(const id of Object.keys(machineCues)){
      const body=L.localizedArchiveTemplates[id]({au:p,to:p,s3:p,rn,tm:0,wd:6,n1:91});
      assert.ok(body.includes(L.i18n.text(post)) && body.includes(L.i18n.text(rn)));
      assert.doesNotMatch(body,lang==="uk"?/[ыэёъ]/iu:/\p{Script=Cyrillic}/u);
    }
  }
}
console.log("Mechanism: roles",posts.size,"base rooms",baseM.size,"room labels without exact keys",[...roomsM].filter(s=>!L.i18n.hasExact(s)).length,"of",roomsM.size);
// Check the variant signs, including the suffix added by annex.js when a name repeats.
const machine=L.agen.personByG(77,machineBase,"инспектор тишины","M");
for(const lang of ["en","uk","zh"]){
  L.settings.language=lang;
  for(const rn of roomsM){
    assert.ok(L.i18n.hasExact(rn),rn);
    const translated=L.i18n.text(rn);
    assert.ok(translated.trim(),rn);
    // Both languages spell this sign identically. It still requires an exact key.
    if(lang==="uk" && rn==="Будка Сторожа") assert.equal(translated,rn);
    else assert.notEqual(translated,rn);
    assert.doesNotMatch(translated,lang==="uk"?/[ыэёъ]/iu:/\p{Script=Cyrillic}/u);
    if(lang==="zh") assert.match(translated,/\p{Script=Han}/u);
    for(const suffix of [""," № 12"]){
      const place=translated+(suffix?{en:" number 12",uk:" номер 12",zh:"12号"}[lang]:"");
      assert.equal(L.i18n.text(rn+suffix),place);
      const c={au:machine,to:machine,s3:machine,rn:rn+suffix,n1:45,wd:6,tm:1439};
      for(const id of Object.keys(machineCues)){
        const body=L.localizedArchiveTemplates[id](c);
        assert.ok(body.includes(place),id+" "+lang+" "+place);
        assert.doesNotMatch(body,/№|undefined|\uFFFD/);
        if(id==="m_d16") assert.match(body,/23:55.*45/s);
      }
    }
  }
}

L.settings.language="zh";
assert.match(L.i18n.text(L.library.byId("rc_d10").a),/塔季扬娜·贝洛娃/);
assert.match(L.i18n.text(L.library.byId("rc_d09").x),/计时岗/);
for(const item of L.LIB.items) {
  for(const key of ["a","x","hid","t"]){
    if(!item[key] || !/Белов[ауыо]|пост[ауе]? измерения времени/i.test(item[key])) continue;
    assert.doesNotMatch(L.i18n.text(item[key]),/别洛娃|计时哨/,item.id+" "+key);
  }
}
L.settings.language="ru";

// The pen label, photograph and feeding tape name the same animal.
L.settings.language="zh";
for (const id of ["rka_c05","rka_p04","ks_032"]) {
  const q=L.library.byId(id);
  for (const source of [q.t,q.x,...q.x.split("\n\n")]) {
    if (!source.includes("Гидра")) continue;
    const display=L.i18n.text(source);
    assert.equal(display.split("九头蛇").length,source.split("Гидра").length,id+" Hydra");
  }
}
L.settings.language="ru";

L.settings.language="zh";
for(const q of L.LIB.items) {
  for(const source of [q.a,q.x,q.hid]) {
    if(!source || !/Ольга (Викторовна|Лаптева)/.test(source)) continue;
    assert.doesNotMatch(L.i18n.text(source),/奥莉加/,q.id);
  }
}
assert.match(L.i18n.text(L.library.byId("ks_032").a),/奥尔加·拉普捷娃/);
assert.match(L.i18n.text(L.library.byId("rka_d09").x),/奥尔加·维克托罗芙娜/);
L.settings.language="ru";

// Kotlyar’s log and the linked reports identify the same tank farm.
L.settings.language="zh";
assert.match(L.i18n.text(L.library.byId("ks_070").t),/储罐区.*五号罐/);
for (const id of ["rka_d12","rka_d16"]) {
  assert.match(L.i18n.text(L.library.byId(id).x),/储罐区五号罐/,id);
}
L.settings.language="ru";

L.settings.language="uk";
for (const [id,key] of [["ks_066","a"],["ro_p01","a"],["rkb_d08","x"]]) {
  assert.match(L.i18n.text(L.library.byId(id)[key]),/«Відлуння»/,id);
}
L.settings.language="ru";

L.settings.language="uk";
for (const field of ["t","x"]) {
  assert.match(L.i18n.text(L.library.byId("rkb_c05")[field]),/Леонід Ігнатійович Рощин/);
}
for (const source of [
  "«Эхо»: Рецептура — в химическом журнале «Эхо».",
  "«Эхо»: тетрадь прочитана целиком и легла в архив документов."
]) {
  assert.match(L.i18n.text(source),/^«Відлуння»/);
}
L.settings.language="ru";
