// This exercises the in-game Microfilm reader and the archive text resolver
// without real audio output. Run with: node lab/tests/locale-films.test.js
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const L = {settings:{}}, ctx = vm.createContext({window:{LAB:L}});
const root = path.resolve(__dirname, "..");
const read = f => fs.readFileSync(path.join(root,f),"utf8");
const fixtures = /^(?:js\/)(?:locales|locale-ark-museum|locale-diary-ark|locale-library-legacy|locale-films-.+)\.js$/;
const run = file => vm.runInContext(read(file),ctx,{filename:file});
run("js/library_texts.js");
for (const [,file] of read("index.html").matchAll(/<script src="([^"]+\.js)"/g)) if (fixtures.test(file)) run(file);
run("js/library.js");
const films = L.LIB.items.filter(q => q.kind==="film");
assert.equal(films.length,24);
const state = {lib_film: films.map(q=>q.id)};
const reader = {id:"test-reader"};
const ui = {};
const level = {fl:{needPower:true},fs:{power:1}};
let note, menu, alert;
L.UI = {error(){}};
L.say = s => { alert=L.i18n.text(s); };
L.ui = {note(t,x){note={t,x};},menu(title,items){menu={title:L.i18n.text(title),items};}};
let xp=0;
L.game = {G:{lib:{read:{}},notes:{},noteList:[],stats:{}},CUR:level,objState(){return state;},advanceTime(){},gainXP(n){xp+=n;},placeName(){return "Reader";}};
const original = JSON.stringify(films);
for(const q of films) {
  L.settings.language="en";
  L.library.readText(q,reader);
  assert.equal(L.game.G.notes["lib:"+q.id],1);
  assert.equal(L.game.G.noteList.at(-1).src.lib,q.id);
}
assert.equal(xp,films.length*10);
assert.equal(L.game.G.stats.notes,films.length);
// Persist just the game data, then open each archive link in all four locales.
L.game.G=JSON.parse(JSON.stringify(L.game.G));
const foothillsCues = {
  ru:[/семь тысяч четыреста.*сорок одну секунду.*две секунды до удара.*одиннадцать раз/s,/на один год.*больше десяти километров.*закрыт до весны/s,/четырёх тысяч.*сорок одна секунда.*восемь раз.*номер три/s,/Смена А.*сорока.*номер один/s,/четыре кадра.*третьи сутки.*самописец не выключать/is],
  en:[/seven thousand four hundred.*forty-one seconds.*two seconds before the blow.*eleven times/s,/one year.*over ten kilometres.*closed until spring/s,/four thousand.*forty-one-second.*eight times.*cabinet three/s,/forty facility staff known as Shift A.*Recorder One/s,/four frames.*Third day.*Do not switch off the recorder/s],
  uk:[/сім тисяч чотириста.*сорок одну секунду.*дві секунди до удару.*одинадцять разів/s,/на один рік.*понад десять кілометрів.*закритий до весни/s,/чотири тисячі.*сорок одна секунда.*вісім разів.*номер три/s,/сорока.*Зміна А.*номер один/s,/чотири кадри.*третю добу.*Самописець не вимикати/s],
  zh:[/七千四百.*四十一秒.*敲击前两秒.*十一次/s,/为期一年.*超过十公里.*封到春天/s,/四千多.*四十一秒.*连续八次.*三号机柜/s,/甲班.*四十名.*一号记录仪/s,/四帧.*第三天.*不得关闭记录仪/s]
};
const reflectionCues = {
  ru:[/сорок секунд.*одиннадцать минут.*двенадцать тактов.*три удара, повторён трижды.*сороковой минуте/s,/Подписи:.*номер четыре.*номер три.*Шапка, последним кадром/s,/связь не прерывалась.*ответы приняты, но не распознаны.*голос-помощник седьмому носителю не предусмотрен.*голос-помощник седьмому носителю предусмотрен/is,/программу слуховых модулей .*закрыть.*выдать голос-помощник.*Учредить.*голоса не предусматривать/s],
  en:[/forty seconds.*eleven minutes.*twelve bars.*three knocks.*repeated three times.*fortieth minute/s,/Signed:.*Wearer Four.*Wearer Three.*Heading, final frame/s,/Contact never ceased.*Replies received but not recognised.*No companion voice is planned.*A companion voice is planned/s,/shut down.*issue each wearer a companion voice.*Establish the programme.*provide no voice/s],
  uk:[/сорок секунд.*одинадцять хвилин.*дванадцять тактів.*три удари, повторені тричі.*сороковій хвилині/s,/Підписи:.*номер чотири.*номер три.*Заголовок на останньому кадрі/s,/Зв’язок не переривався.*Відповіді прийнято, але не розпізнано.*Голос-помічник для сьомого носія не передбачено.*Голос-помічник для сьомого носія передбачено/s,/програму слухових модулів .*закрити.*видати голос-помічник.*Заснувати.*голосу не передбачати/s],
  zh:[/四十秒.*十一分钟.*十二小节.*三下，重复了三次.*第四十分钟/s,/签名：.*四号佩戴者.*三号佩戴者.*最后一帧，文件抬头/s,/联络从未中断.*收到回应，但未能辨识.*第七位佩戴者不配语音助手.*第七位佩戴者配语音助手/s,/终止.*给每位佩戴者配备语音助手.*设立计划.*不配语音助手/s]
};
const memoryCues = {
  ru:[/Сорок микрофонов.*раньше удара.*Кадр девятый.*Кадр одиннадцатый.*пункт двенадцатый/s,/слышу.*Око.*ОКО, заглавными.*пометить нулём.*одно и то же слово/is,/Город сначала прозвучал.*Кружки — не трогать.*три недели.*Оставить место/s,/тридцать четыре года, звукорежиссёр.*первый уровень.*шесть вечера.*минуту двенадцать секунд.*Итог.*не может быть подведён/s],
  en:[/Forty microphones.*before the blow.*Frame nine.*Frame eleven.*item twelve/s,/I hear you.*Eye.*EYE, all caps.*with a zero.*the same word/s,/city made itself heard.*Mugs: leave alone.*three weeks.*Leave room/s,/thirty-four years old, sound engineer.*Level One.*six in the evening.*one minute twelve seconds.*No outcome can be recorded/s],
  uk:[/Сорок мікрофонів.*раніше за удар.*Кадр дев’ятий.*Кадр одинадцятий.*пункт дванадцятий/s,/Чую.*Око.*ОКО, великими літерами.*позначити нулем.*те саме слово/s,/Місто спершу прозвучало.*Горнятка — не чіпати.*три тижні.*Залишити місце/s,/тридцять чотири роки, звукорежисер.*перший рівень.*шостій вечора.*хвилину дванадцять секунд.*Підсумку не можна підбити/s],
  zh:[/四十支麦克风.*先于撞击.*第九帧.*第十一帧.*第十二项/s,/听得见.*眼.*大写的 EYE.*加个零.*同一个词/s,/先听见，后来才建成.*杯子，别动.*三周.*给后来的人留个地方/s,/三十四岁，录音师.*第一层.*傍晚六点.*一分十二秒.*无法作结/s]
};
const wellspringCues = {
  ru:[/кадры с первого по шестой.*сорок человек.*пятнадцати лет.*Они не погибли\. Они ушли/s,/двадцать лет.*по звуку шагов вес, рост и обувь.*пришли в чужих сапогах.*я его не бросил, я его берёг/s,/как настраивают струну.*Ключ не изготовлен.*слышит обе стороны сразу.*Ключ — идёт/s],
  en:[/frames one to six.*forty members.*fifteen.*They didn’t die\. They left/s,/twenty years old.*weight, height and footwear.*borrowed boots.*I didn’t abandon him\. I was looking after him/s,/tune a string.*It has not been made.*hears both sides at once.*The key is on its way/s],
  uk:[/кадри з першого по шостий.*сорок осіб.*п’ятнадцятирічного.*Вони не загинули\. Вони пішли/s,/двадцять років.*вагу, зріст і взуття.*чужих чоботях.*я його не покинув, я його беріг/s,/як налаштовують струну.*Ключ не виготовлено.*чує обидва боки водночас.*Ключ іде/s],
  zh:[/第一至第六帧.*四十人.*十五岁.*他们没死。他们走了/s,/二十岁.*体重、身高与鞋子.*别人的靴子.*我没有丢下他，我是在护着他/s,/像调一根弦.*钥匙尚未制成.*同时听见两边.*钥匙正在过来/s]
};
const sharedCandidate = {ru:/тридцать четыре года, звукорежиссёр/,en:/thirty-four years old, sound engineer/,uk:/тридцять чотири роки, звукорежисер/,zh:/三十四岁，录音师/};
const arkCues = {
  ru:/Ключ работает только вместе с носителем.*семь\. Выбыло: шесть.*папке номер один.*Никого.*в четверг.*Это была не авария/s,
  en:/key works only in conjunction with the wearer.*seven\. Lost: six.*restricted file one.*No one.*Thursday.*It wasn’t an accident/s,
  uk:/Ключ працює лише разом із носієм.*сім\. Вибуло: шість.*папці номер один.*Нікого.*в четвер.*Це не була аварія/s,
  zh:/钥匙只有与佩戴者配合时.*七名。失联：六名.*一号特别卷宗.*无人.*周四.*那不是事故/s
};
// Story cross-references: the same species count and shift, and numeric clues
// for the slowing array and the child's missed lift, in each translation.
const arkDetails = {
  ks_045: {
    ru:/понедельник.*двадцать два ребёнка.*двенадцать лет.*подъёмы не планируются/is,
    en:/Monday.*Twenty-two children.*twelve.*No lifts are scheduled/s,
    uk:/понеділок.*двадцять двох дітей.*дванадцять років.*Підйомів не заплановано/is,
    zh:/周一.*二十二名儿童.*十二岁.*没有升降班次/s
  },
  ks_046: {
    ru:/одиннадцать секунд.*ниже на терцию.*сорок минут.*восьми тысяч видов/s,
    en:/eleven seconds.*a third lower.*forty minutes.*eight thousand species/s,
    uk:/одинадцять секунд.*на терцію нижчим.*сорок хвилин.*восьми тисяч видів/s,
    zh:/十一秒.*低了一个三度.*四十分钟.*八千种/s
  },
  ks_049: {
    ru:/полтона.*одиннадцать минут.*ноль три ноль-ноль.*четыре секунды.*шесть.*девять.*шесть раз в минуту/s,
    en:/a semitone.*eleven minutes.*zero three hundred.*Four seconds.*six last week.*nine yesterday.*six times a minute/s,
    uk:/пів тону.*одинадцять хвилин.*третій нуль-нуль.*чотири секунди.*шість.*дев’ять.*шість разів на хвилину/s,
    zh:/半音.*十一分钟.*凌晨三点.*四秒.*六秒.*九秒.*每分钟六次/s
  }
};
const shiftName = {ru:/смен[аеуы] В/i,en:/Shift C/,uk:/Змін[аиу] В/i,zh:/丙班/};
for(const lang of ["ru","en","uk","zh","ru"]) {
  L.settings.language=lang;
  level.fs.power=0;
  menu=null;
  L.library.act(reader,{},"lib",{lib:"film",power:true});
  assert.equal(menu,null);
  assert.ok(alert);
  if(lang==="en"||lang==="zh") assert.doesNotMatch(alert,/\p{Script=Cyrillic}/u);
  alert=null; level.fs.power=1;
  L.library.act(reader,{},"lib",{lib:"film",power:true});
  assert.equal(menu.items.length,films.length+1);
  assert.match(menu.items[0].label,new RegExp(films.length+".*"+films.length));
  const linkFor=q=>L.game.G.noteList.find(n=>n.src.lib===q.id).src;
  for(const q of films){
    const ref=linkFor(q), raw=L.library.noteText(ref), translated=L.library.readingDisplay(ref,raw);
    const text=L.i18n.text(q.x);
    for(const k of [q.t,q.a,q.x,...q.x.split("\n\n")]) assert.ok(L.i18n.hasExact(k),q.id);
    assert.equal(text,q.x.split("\n\n").map(L.i18n.text).join("\n\n"));
    const cues={p:foothillsCues,o:reflectionCues,m:memoryCues,i:wellspringCues}[q.id[0]];
    if(cues) assert.match(text,cues[lang][Number(q.id.at(-1))-1],q.id+" "+lang);
    if(q.id==="ks_050"||q.id==="m_f04") assert.match(text,sharedCandidate[lang],q.id+" "+lang);
    if(q.id==="ks_050") assert.match(text,arkCues[lang],q.id+" "+lang);
    if(arkDetails[q.id]) assert.match(text,arkDetails[q.id][lang],q.id+" "+lang);
    if(["ks_048","ks_052"].includes(q.id)) assert.match(text,shiftName[lang],q.id+" "+lang);
    assert.equal(raw.x,q.x.replace(/\n\n/g," "));
    if(lang==="ru") assert.equal(translated,null);
    else assert.equal(translated.x,text);
    const title=L.i18n.text(q.t);
    const item=menu.items.find(item=>item.label.includes(title));
    assert.ok(item);
    item.fn();
    assert.ok(note.t.includes(title));
    assert.ok(note.x.includes(L.i18n.text(q.a)));
    assert.ok(note.x.endsWith(translated?.x||raw.x));
    if(lang==="en"||lang==="zh") assert.doesNotMatch(menu.title+item.label+note.t+note.x,/\p{Script=Cyrillic}/u);
  }
  assert.equal(JSON.stringify(films),original);
  assert.equal(L.game.G.noteList.length,films.length);
  assert.equal(xp,films.length*10);
}
console.log("OK: 24 microfilms from Foothills, Reflection, Memory Stores, Wellspring and the Ark, reader power, save data, replay credit and frame order");
