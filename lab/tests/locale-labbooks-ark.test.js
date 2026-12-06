#!/usr/bin/env node
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),lab={settings:{language:"ru"}},ctx=vm.createContext({window:{LAB:lab}});
for(const f of ["library_texts.js","locales.js","locale-ark-museum.js","locale-diary-ark.js","locale-diary-foothills.js","locale-labbooks-ark.js","locale-labbooks-foothills.js","locale-labbooks-cradle.js","locale-diary-reflection.js","locale-labbooks-reflection.js","locale-labbooks-memory.js","locale-labbooks-wellspring.js","locale-tapes-cradle.js","locale-tapes-memory.js","locale-tapes-wellspring.js","locale-tapes-reflection.js","locale-tapes-foothills.js"])
 vm.runInContext(fs.readFileSync(path.join(root,"js",f),"utf8"),ctx,{filename:f});
const entries=lab.LIB.items.filter(q=>q.kind==="labbook"&&/^ks_/.test(q.id)),snap=JSON.stringify(entries);
assert.equal(entries.length,10);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 const checks={
  en:[/03:00.*four seconds/,/four and a half seconds/,/semitone lower/,/RU-4/,/Subject Seven/,/Option four/],
  uk:[/03:00.*чотири секунди/,/чотири з половиною секунди/,/пів тону нижче/,/РУ-4/,/номер сім/,/Четвертий варіант/],
  zh:[/三点整.*四秒/,/四秒半/,/低了半音/,/RU-4/,/七号受试者/,/方案四/],
  ru:[/ноль три ноль-ноль.*четыре секунды/i,/четыре с половиной секунды/,/полтона ниже/,/РУ-4/,/номер семь/,/Вариант четвёртый/]
 }[lang];
 const [growth,tank,music,hydra,range,robot,power,sleep,silence,echo]=entries;
 [power.x,power.x,power.x,robot.x,echo.x,echo.x].forEach((key,i)=>assert.match(lab.i18n.text(key),checks[i]));
 assert.match(lab.i18n.text(silence.x),checks[0]);
 const cohort={
  en:[/Tank Five.*White, eyeless/s,/forty per cent taller/,/perfect fourth/,/Pod Seven.*Level One/s,/There’s a river/],
  uk:[/п’ятому резервуарі.*Білі, безокі/s,/сорок відсотків/,/чисту кварту/,/Капсула номер сім.*на першому рівні/s,/Там річка/],
  zh:[/五号罐.*白色，无眼/s,/高四成/,/纯四度/,/七号舱.*第一级/s,/那儿有条河/],
  ru:[/пятом баке.*Белые, без глаз/s,/сорок процентов/,/чистую кварту/,/Капсула номер семь.*на первом уровне/s,/Там река/]
 }[lang];
 [tank.x,growth.x,hydra.x,sleep.x,sleep.x].forEach((raw,i)=>assert.match(lab.i18n.text(raw),cohort[i]));
 const cyro=lab.LIB.items.find(q=>q.id==="ks_043"),greenhouse=lab.LIB.items.find(q=>q.id==="ks_037");
 assert.match(lab.i18n.text(cyro.pages[1]),cohort[4]);
 assert.match(lab.i18n.text(greenhouse.pages[3]),lang==="en"?/eyeless fish.*tank five/i:
  ({uk:/п’ятому резервуарі.*білі безокі риби/,zh:/五号罐.*白色的无眼鱼/,ru:/пятом баке.*белые рыбы без глаз/})[lang]);
 for(const r of entries){
  for(const k of [r.t,r.a,r.x]){
   assert.ok(lab.i18n.hasExact(k));
   if(lang==="ru")assert.equal(lab.i18n.text(k),k);else if(lang!=="uk"||k!==r.a)assert.notEqual(lab.i18n.text(k),k);
  }
  assert.equal(lab.i18n.text(r.x).split("\n\n").length,r.x.split("\n\n").length);
 }
}
assert.equal(JSON.stringify(entries),snap);
const medical=lab.LIB.items.filter(q=>q.kind==="labbook"&&/^rkb_l0[3-8]$/.test(q.id)),medicalSnap=JSON.stringify(medical);
assert.equal(medical.length,6);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 const checks={
  en:[/Subject Seven.*step seven/s,/Subject One, Omega/,/Room Three is empty.*Venya/,/seventy-six, ninety-two/,/Shift C/,/Room Three.*Venya/s],
  uk:[/номер сім.*На сьомому/s,/номер один.*«Омега»/,/Третій бокс порожній.*Веня/,/сімдесят шість.*дев’яносто два/,/зміну В/,/третій бокс.*Веня/s],
  zh:[/七号受试者.*第七步/s,/一号受试者，欧米伽/,/三号室是空的.*韦尼亚/,/七十六.*九十二/,/丙班/,/三号隔离室.*韦尼亚/s],
  ru:[/номер семь.*на седьмом/s,/номер один.*«Омега»/,/Бокс три пустой.*Веня/s,/семьдесят шесть.*девяносто два/,/смену В/,/бокс три.*Веня/s]
 }[lang];
 medical.forEach((q,i)=>{
  assert.ok(!q.tpl&&!q.hid);
  for(const k of [q.t,q.a,q.x]) {
   assert.ok(lab.i18n.hasExact(k),q.id+" missing translation");
   if(lang==="ru")assert.equal(lab.i18n.text(k),k);
   else assert.notEqual(lab.i18n.text(k),k);
  }
  const paragraphs=q.x.split("\n\n");
  const translated=lab.i18n.text(q.x);
  assert.equal(translated,paragraphs.map(x=>lab.i18n.text(x)).join("\n\n"));
  assert.match(translated,checks[i]);
  if(lang==="en"||lang==="zh")assert.doesNotMatch(translated,/[А-Яа-яЁё]/);
 });
}
assert.equal(JSON.stringify(medical),medicalSnap);
const hidden=lab.LIB.items.filter(q=>["rka_l06","rkb_l01","rkb_l02"].includes(q.id));
assert.equal(hidden.length,3);
for(const lang of ["ru","en","uk","zh"]){
 lab.settings.language=lang;
 for(const q of hidden){
  assert.ok(q.hid);
  for(const k of [q.t,q.a,q.x,q.hid])assert.ok(lab.i18n.hasExact(k),q.id);
  assert.ok(!lab.i18n.text(q.x).includes(lab.i18n.text(q.hid)));
  assert.equal(lab.i18n.text(q.x),q.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
 }
}

const night=lab.LIB.items.find(q=>q.id==="rka_l01");
const nightCopy=JSON.stringify(night);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 for(const key of [night.t,night.a,night.x,night.hid,...night.x.split("\n\n")]){
  assert.ok(lab.i18n.hasExact(key));
  const text=lab.i18n.text(key);
  if(lang==="ru")assert.equal(text,key);
  else assert.notEqual(text,key);
  assert.equal(lab.i18n.speechCode(text),lang);
 }
 const body=lab.i18n.text(night.x);
 assert.equal(body,night.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
 const [timing,secret]={
  en:[/03:00.*03:20.*05:00.*07:00/s,/cockroaches the size of your palm/],
  uk:[/03:00.*03:20.*05:00.*07:00/s,/таргани завбільшки з долоню/],
  zh:[/凌晨三点整.*三点二十分.*五点整.*七点整/s,/巴掌大的蟑螂/],
  ru:[/Ноль три ноль-ноль.*Ноль три двадцать.*Ноль пять.*Семь ноль-ноль/s,/тараканы с ладонь/]
 }[lang];
 assert.match(body,timing);
 assert.doesNotMatch(body,secret);
 assert.match(lab.i18n.text(night.hid),secret);
}
assert.equal(JSON.stringify(night),nightCopy);

const vivarium=lab.LIB.items.filter(q=>/^rka_l0[234578]$/.test(q.id));
assert.equal(vivarium.length,6);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 const clues={
  en:[/first litter.*seventy a minute/s,/a fourth apart.*left starts, right finishes/s,/Tank Three.*north side of the tank/s,/Creeper L-14.*it sang in his voice/s,/Accepted: three.*Accepted: thirty-one/s,/around three.*All three hearts.*Little Brook/s],
  uk:[/першого приплоду Баса.*сімдесяти за хвилину/s,/квартою.*ліва починає, права закінчує/s,/Третій акваріум.*північної стінки/s,/Ліана Л-14.*співала його голосом/s,/Прийнято: три.*Прийнято: тридцять одна/s,/близько третьої.*усі три серця.*Струмочок/s],
  zh:[/低音第一窝.*每分钟约七十下/s,/相隔四度.*左边起头，右边收尾/s,/三号缸.*水缸北壁/s,/藤蔓 L-14.*用他的声音唱了起来/s,/接受：三份.*接受：三十一份/s,/三点左右.*三个心跳.*小溪/s],
  ru:[/первого помёта Баса.*семидесяти в минуту/s,/квартой.*левая начинает, правая заканчивает/s,/Аквариум номер три.*северной стенке/s,/Лиана «Л-14».*пела его голосом/s,/Принято: три.*Принято: тридцать одна/s,/около трёх часов.*все три сердца.*Ручеёк/s]
 }[lang];
 vivarium.forEach((q,i)=>{
  for(const k of [q.t,q.a,q.x]) assert.ok(lab.i18n.hasExact(k),q.id);
  const translated=lab.i18n.text(q.x);
  assert.equal(translated,q.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
  assert.match(translated,clues[i]);
  if(lang==="en"||lang==="zh")assert.doesNotMatch(translated,/[А-Яа-яЁё]/);
  if(lang==="ru")assert.equal(translated,q.x);
 });
}
console.log("OK: six vivarium logs, character names and acoustic clues");
console.log("OK: six medical logs, consistent clues and original text");

const foothills=lab.LIB.items.filter(q=>/^p_l0[1-5]$|^rp_l0[56]$/.test(q.id));
const preservedSource=JSON.stringify(foothills);
assert.equal(foothills.length,7);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 const [core,rail,mud,lake,shaft,fish,sample]=foothills;
 const check={
  en:[/forty-one seconds/,/forty-one-second wave.*four minutes/s,/Twelve forty-five.*clockwise/,/Thirty-seven degrees.*Tikhonova’s note/s,/7,200 to 7,390.*7,400.*forty-one seconds/s,/thirty-seven degrees.*Fish Four/s,/Sample Twenty-Three.*six weeks/s],
  uk:[/сорок одну секунду/,/сорок одну секунду.*чотири хвилини/s,/За чверть перша.*за годинниковою стрілкою/,/тридцять сім градусів.*Тихонової/s,/7200 до 7390.*7400.*сорок одну секунду/s,/тридцять сім градусів.*Четверта особина/s,/зразка двадцять три.*шість тижнів/s],
  zh:[/四十一秒/,/四十一秒.*早四分钟/s,/零点四十五分.*顺时针/,/三十七度.*季霍诺娃批注/s,/7200 到 7390.*7400.*四十一秒/s,/三十七度.*四号鱼/s,/二十三号样品.*六周/s],
  ru:[/сорок одну секунду/,/сорок одну секунду.*четыре минуты/s,/Ноль сорок пять.*по часовой стрелке/,/тридцать семь градусов.*Пометка Тихоновой/s,/семи тысяч двухсот до семи тысяч трёхсот девяноста.*семь тысяч четыреста.*сорок одну секунду/s,/тридцать семь градусов.*Особь номер четыре/s,/образца двадцать три.*шесть недель/s]
 }[lang];
 [core,rail,mud,lake,shaft,fish,sample].forEach((q,i)=>{
  for(const key of [q.t,q.a,q.x])assert.ok(lab.i18n.hasExact(key),q.id);
  const body=lab.i18n.text(q.x);
  assert.equal(body,q.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
  assert.match(body,check[i]);
  if(lang==="ru")assert.equal(body,q.x);
  if(lang==="en"||lang==="zh")assert.doesNotMatch(body,/[А-Яа-яЁё]/);
 });
 assert.ok(lab.i18n.text(core.a).includes(lab.i18n.text("Нина Рудая")));
 const diary=lab.LIB.items.find(q=>q.kind==="diary"&&q.pages.some(page=>page.startsWith("Седьмое декабря. Ветров меняется")));
 const page=diary.pages.find(x=>x.startsWith("Седьмое декабря. Ветров меняется"));
 for(const name of {en:["Melnychuk","Vetrov"],uk:["Мельничук","Вєтров"],zh:["梅利尼丘克","韦特罗夫"],ru:["Мельничук","Ветров"]}[lang]){
  assert.ok(lab.i18n.text(page).includes(name));
  assert.ok(lab.i18n.text(rail.a).includes(name));
 }
}
assert.equal(JSON.stringify(foothills),preservedSource);
const rest=lab.LIB.items.filter(q=>/^rp_l0[123478]$/.test(q.id));
assert.equal(rest.length,6);
assert.equal(lab.LIB.items.filter(q=>q.kind==="labbook"&&/^(p_l|rp_l)/.test(q.id)).length,foothills.length+rest.length);
for (const lang of ["en","uk","zh","ru"]) {
 lab.settings.language=lang;
 const ink=rest.filter(q=>q.hid);
 assert.equal(ink.length,2);
 for(const q of rest){
  for(const key of [q.t,q.a,q.x,...(q.hid?[q.hid]:[])])assert.ok(lab.i18n.hasExact(key),q.id);
  const body=lab.i18n.text(q.x), secret=q.hid&&lab.i18n.text(q.hid);
  assert.equal(body,q.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
  if(secret)assert.ok(!body.includes(secret));
  if(lang==="ru")assert.equal(body,q.x);
  if(lang==="en"||lang==="zh")assert.doesNotMatch(body+(secret||""),/[А-Яа-яЁё]/);
 }
 const [vivarium,wake,eye,vetrov,clinic,hearing]=rest;
 const clue={
  en:[/Twenty-Seven woke a minute earlier/,/02:59.*03:00.*All twelve/s,/Line Six in time.*EYE-0/s,/sixty-four.*sixty.*03:00/s,/one to forty/,/three short, three long, three short/,/Belka.*two months ahead/s,/Room Six.*Number Nine/s],
  uk:[/двадцять сім прокинувся на хвилину раніше/,/02:59.*03:00.*Усі дванадцятеро/s,/Лінія шість — у такт.*Око-0/s,/шістдесят чотири.*шістдесят.*03:00/s,/від першої до сорокової/,/три короткі, три довгі, три короткі/,/Білка.*два місяці раніше/s,/шосту кімнату.*Дев’ятий/s],
  zh:[/二十七号早了一分钟/,/02:59.*03:00.*十二人/s,/六号线路与传感器串同步.*监控之眼-0/s,/六十四.*六十.*03:00/s,/一到四十号/,/三短、三长、三短/,/别尔卡.*早了两个月/s,/宿舍六号房.*九号/s],
  ru:[/двадцать седьмой проснулся на минуту раньше/,/Два пятьдесят девять.*Три ноль ноль.*Все двенадцать/s,/Линия шесть — в такт.*Око-0/s,/шестьдесят четыре.*шестьдесят.*три ноль ноль/s,/с первого по сороковой/,/три коротких, три длинных, три коротких/,/Белка.*два месяца раньше/s,/комнату шесть.*Номер девять/s]
 }[lang];
 [vivarium.x,wake.x,eye.x,vetrov.x,clinic.x,hearing.x,vivarium.hid,eye.hid].forEach((x,i)=>assert.match(lab.i18n.text(x),clue[i]));
}
console.log("OK: all thirteen Foothills logs, with two separate hidden entries");
console.log("OK: seven Foothills logs, consistent names, timings and depth marks");
const cradle=lab.LIB.items.filter(q=>/^c_l0[1-5]$|^rc_l0[23]$/.test(q.id));
const cradleSource=JSON.stringify(cradle);
assert.equal(cradle.length,7);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 const check={
  en:[/Too hot to hold/i,/Catfish content.*a quiet lullaby/s,/forty times.*thirty-seven.*another three/s,/Three sleeps later.*waist-high.*a hand’s breadth/s,/half a breath.*six minutes.*isn’t a deviation, but a voice/s,/First sleep.*Second sleep.*Third sleep/s,/Eighth sleep.*ten voices.*fourth from the edge/s],
  uk:[/горщик не втримати в руці/,/Сом задоволений.*тихо співає колискову/s,/Клацнув сорок.*тридцяти семи.*ще тричі/s,/За три сни.*по пояс.*на долоню/s,/пів вдиху.*шість хвилин.*не відхилення, а голос/s,/Перший сон.*Другий сон.*Третій сон/s,/Восьмий сон.*десятьма голосами.*четвертий скраю/s],
  zh:[/罐子烫得握不住/,/鲶鱼很满意.*轻轻唱摇篮曲/s,/四十声.*三十七.*又啪嗒了三声/s,/三觉后.*腰高.*高了一掌/s,/慢半拍.*六分钟.*自己的声音/s,/第一次入梦.*第二次入梦.*第三次入梦/s,/第八次入梦.*十个人齐声.*第四个/s],
  ru:[/горшок не удержать в руке/,/Сом доволен.*тихо поёт колыбельную/s,/Щёлкнул сорок.*тридцати семи.*ещё три раза/s,/Через три сна.*по пояс.*на ладонь/s,/полвдоха.*шесть минут.*не отклонение, а голос/s,/Сон первый.*Сон второй.*Сон третий/s,/Сон восьмой.*десятью голосами.*четвёртый с краю/s]
 }[lang];
 cradle.forEach((q,i)=>{
  for(const key of [q.t,q.a,q.x])assert.ok(lab.i18n.hasExact(key),q.id);
  const body=lab.i18n.text(q.x);
  assert.equal(body,q.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
  assert.match(body,check[i]);
  if(lang==="en"||lang==="zh")assert.doesNotMatch(body,/[А-Яа-яЁё]/);
  if(lang==="ru")assert.equal(body,q.x);
 });
}
assert.equal(JSON.stringify(cradle),cradleSource);
const cradleMore=lab.LIB.items.filter(q=>/^rc_l0[145678]$/.test(q.id));
assert.equal(cradleMore.length,6);
assert.equal(lab.LIB.items.filter(q=>q.kind==="labbook"&&/^(c_l|rc_l)/.test(q.id)).length,cradle.length+cradleMore.length);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 const check={
  en:[/Twelfth sleep.*forty at seventy-two/s,/frame|a thousandth of a second/i,/six times, paused, then six more/,/One day later by the entrance clock/,/Fourth spoonful.*on an A.*fifth spoonful/s,/Thirty-nine different pulses.*seventy-six/s,/was a lie.*seventy-six.*twenty-sixth sleep.*count me separately/s,/forty names.*thirty-nine.*behind the camera/s],
  uk:[/Дванадцятий сон.*сорока — сімдесят два/s,/тисячну частку секунди/,/шість разів, пауза, ще шість/,/За добу за годинником при вході/,/Четверта ложка.*ноті «ля».*п’яту ложку/s,/Тридцять дев’ять різних.*сімдесят шість/s,/Дванадцятий сон — неправда.*сімдесят шість.*двадцять шостого сну.*порахуйте мене окремо/s,/сорока іменами.*тридцять дев’ять.*за апаратом/s],
  zh:[/第十二次入梦.*四十个人都是七十二/s,/千分之一秒/,/六声，停一下，再来六声/,/按入口的钟算，一天后/,/第四勺.*A 音.*第五勺/s,/三十九个.*七十六/s,/是假的.*七十六.*第二十六次入梦.*把我单独数/s,/四十个名字.*三十九人.*相机后面/s],
  ru:[/Сон двенадцатый.*сорока — семьдесят два/s,/тысячную долю секунды/,/шесть раз, пауза, ещё шесть/,/Через день по часам у входа/,/Ложка четвёртая.*ноте «ля».*пятую ложку/s,/Тридцать девять разных.*семьдесят шесть/s,/двенадцатый — неправда.*семьдесят шесть.*двадцать шестому сну.*посчитайте меня отдельно/s,/сорока именами.*тридцать девять.*за аппаратом/s]
 }[lang];
 const keys=[...cradleMore.map(q=>q.x),cradleMore[0].hid,cradleMore[1].hid];
 keys.forEach((x,i)=>assert.match(lab.i18n.text(x),check[i]));
 for(const q of cradleMore){
  for(const k of [q.t,q.a,q.x,...(q.hid?[q.hid]:[])])assert.ok(lab.i18n.hasExact(k));
  const body=lab.i18n.text(q.x);
  assert.equal(body,q.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
  if(q.hid)assert.ok(!body.includes(lab.i18n.text(q.hid)));
  if(lang==="en"||lang==="zh")assert.doesNotMatch(body+(q.hid?lab.i18n.text(q.hid):""),/[А-Яа-яЁё]/);
  if(lang==="ru")assert.equal(body,q.x);
 }
}
console.log("OK: all thirteen Cradle logs, with pulse corrections kept in hidden ink");
console.log("OK: seven Cradle logs, numbered sleeps and acoustic clues intact");
const reflection=lab.LIB.items.filter(q=>/^ro_l0[125678]$/.test(q.id));
assert.equal(reflection.length,6);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 const check={
  en:[/three closed doors.*someone else’s boots.*gait/s,/minute twelve.*three knocks, a pause, three knocks.*three minutes early/s,/First of twelve.*half a second.*sixty-seven years.*eleven sessions/s,/30 June.*6 June.*20 May.*3 April/s,/a quarter of a second before.*first nineteen.*twentieth.*second click/s,/from three a.m. to midnight.*Three a.m.*Two a.m.*Midnight/s],
  uk:[/трьома зачиненими дверима.*чужих черевиках.*за ходою/s,/дванадцятій хвилині.*три удари, пауза, три удари.*на три хвилини раніше/s,/Перший із дванадцяти.*пів секунди.*шістдесят сім років.*одинадцять сеансів/s,/Тридцяте червня.*Шосте червня.*Двадцяте травня.*Третє квітня/s,/на чверть секунди раніше.*дев’ятнадцять.*двадцятий.*другого клацання/s,/від третьої ночі до опівночі.*Третя ночі.*Друга ночі.*Опівночі/s],
  zh:[/三道关着的门.*别人的靴子.*步态/s,/第十二分钟.*三下，停，三下.*提前三分钟/s,/十二次.*慢半秒.*六十七年.*剩下十一轮/s,/六月三十日.*六月六日.*五月二十日.*四月三日/s,/早四分之一秒.*前十九次.*第二十次.*第二声/s,/从凌晨三点到午夜.*凌晨三点.*凌晨两点.*午夜/s],
  ru:[/тремя закрытыми дверями.*чужих ботинках.*по походке/s,/двенадцатой минуте.*три удара, пауза, три удара.*на три минуты раньше/s,/первый из двенадцати.*полсекунды.*шестьдесят семь лет.*одиннадцать сеансов/s,/Тридцатое июня.*Шестое июня.*Двадцатое мая.*Третье апреля/s,/раньше звука на четверть секунды.*девятнадцать.*двадцатой.*второго щелчка/s,/от трёх ночи к полуночи.*Три часа ночи.*Два часа.*Полночь/s]
 }[lang];
 for(const [i,q] of reflection.entries()){
  for(const key of [q.t,q.a,q.x])assert.ok(lab.i18n.hasExact(key),q.id);
  const body=lab.i18n.text(q.x);
  assert.equal(body,q.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
  assert.match(body,check[i]);
  if(lang==="en"||lang==="zh")assert.doesNotMatch(body,/[А-Яа-яЁё]/);
  if(lang==="ru")assert.equal(body,q.x);
 }
 const kedrov=lab.i18n.text("Матвей Кедров, Эхо-2");
 const olshansky=lab.i18n.text("Тихон Ольшанский, Эхо-5");
 for(const [name,log] of [[kedrov,reflection[1]],[olshansky,reflection[2]]]){
  const surname={en:/Kedrov|Olshansky/,uk:/Кедров|Ольшанський/,zh:/凯德罗夫|奥尔尚斯基/,ru:/Кедров|Ольшанский/}[lang].exec(name);
  assert.ok(surname&&lab.i18n.text(log.x).includes(surname[0]));
 }
}
console.log("OK: six Reflection logs, backwards dates, calibration timings and acoustic clues");
const reflectionInk=lab.LIB.items.filter(q=>/^ro_l0[34]$/.test(q.id));
assert.equal(reflectionInk.length,2);
assert.equal(lab.LIB.items.filter(q=>q.kind==="labbook"&&/^ro_l/.test(q.id)).length,reflection.length+reflectionInk.length);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 const check={
  en:[/1 March.*2 March.*5 March/s,/half a second.*a semitone higher.*seven seconds.*Morse/s,/still had some sight.*Then we’ll help it along/s,/seventh frequency.*Tuning Fork.*Room Forty.*fourteen/s],
  uk:[/Перше березня.*Друге березня.*П’яте березня/s,/пів секунди.*пів тону.*сім секунд.*Морзе/s,/ще бачить.*допоможемо/s,/сьома частота.*Камертон.*бокс сорок.*чотирнадцять/s],
  zh:[/三月一日.*三月二日.*三月五日/s,/半秒.*半音.*七秒.*摩尔斯/s,/还有视力.*就帮一把/s,/第七频率.*音叉.*四十号隔间.*十四个/s],
  ru:[/Первое марта.*Второе марта.*Пятое марта/s,/полсекунды.*полтона.*семь секунд.*морзянкой/s,/зрение ещё есть.*поможем/s,/седьмая частота.*Камертон.*бокс сорок.*четырнадцать/s]
 }[lang];
 const keys=[...reflectionInk.map(q=>q.x),...reflectionInk.map(q=>q.hid)];
 keys.forEach((k,i)=>assert.match(lab.i18n.text(k),check[i]));
 for(const q of reflectionInk){
  for(const k of [q.t,q.a,q.x,q.hid])assert.ok(lab.i18n.hasExact(k));
  const body=lab.i18n.text(q.x),secret=lab.i18n.text(q.hid);
  assert.equal(body,q.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
  assert.ok(!body.includes(secret));
  if(lang==="en"||lang==="zh")assert.doesNotMatch(body+secret,/[А-Яа-яЁё]/);
  if(lang==="ru")assert.equal(body,q.x);
 }
}
console.log("OK: all eight Reflection logs, hidden ink separate from the source pages");
const memory=lab.LIB.items.filter(q=>/^m_l0[1-4]$|^rm_l0[134]$/.test(q.id));
assert.equal(memory.length,7);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 const check={
  en:[/forty times.*metronome.*Trial ten cancelled/s,/Rack Forty-Two.*twelve seconds.*second forty/s,/forty seedlings.*one minute every hour.*fifth box/s,/three contact microphones.*six breaths a minute/is,/Speaker Seven Hundred.*Chamber Eight.*forty more minutes.*Chamber Eleven.*Chamber Twenty/s,/Chamber Thirty-One.*third verse.*Recording erased/s,/03:08.*03:11.*07:40.*four and a half hours/s],
  uk:[/сорок разів.*метрономом.*номер десять скасовано/s,/номер сорок два.*дванадцять секунд.*сороковій секунді/s,/сорок паростків.*хвилині щогодини.*п’ятому ящику/s,/три контактні мікрофони.*Шість вдихів за хвилину/s,/номер сімсот.*Восьма камера.*сорок хвилин.*Одинадцята камера.*Двадцята камера/s,/камера тридцять один.*третьому куплеті.*Запис стерто/s,/03:08.*03:11.*07:40.*чотири з половиною години/s],
  zh:[/四十次.*节拍器.*第十号试验取消/s,/四十二号.*十二秒.*第四十秒/s,/四十株.*每小时一分钟.*第五箱/s,/三只麦克风.*每分钟六次呼吸/s,/七百号.*八号舱.*四十分钟.*十一号舱.*二十号舱/s,/三十一号舱.*第三段.*已删除录音/s,/03:08.*03:11.*07:40.*四个半小时/s],
  ru:[/сорок раз.*метроному.*номер десять отменён/s,/номер сорок два.*двенадцать секунд.*сороковой секунде/s,/сорок ростков.*минуте каждый час.*пятом ящике/s,/три контактных микрофона.*Шесть вдохов в минуту/s,/динамика семьсот.*Камера восемь.*сорок минут.*Камера одиннадцать.*Камера двадцать/s,/камера тридцать один.*третьем куплете.*Запись стёрта/s,/Три часа восемь минут.*Три часа одиннадцать минут.*Семь часов сорок минут.*четыре с половиной часа/s]
 }[lang];
 memory.forEach((q,i)=>{
  for(const key of [q.t,q.a,q.x])assert.ok(lab.i18n.hasExact(key),q.id);
  const body=lab.i18n.text(q.x);
  assert.equal(body,q.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
  assert.match(body,check[i]);
  if(lang==="en"||lang==="zh")assert.doesNotMatch(body,/[А-Яа-яЁё]/);
  if(lang==="ru")assert.equal(body,q.x);
 });
}
const memoryMore=lab.LIB.items.filter(q=>/^rm_l0[25678]$/.test(q.id));
assert.equal(memoryMore.length,5);
assert.equal(lab.LIB.items.filter(q=>q.kind==="labbook"&&/^(m_l|rm_l)/.test(q.id)).length,memory.length+memoryMore.length);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 const check={
  en:[/Forty-two people.*Eleven cried.*fortieth time/s,/Protocol One.*No purpose stated.*one chair/is,/Sharp-Eye, Quiet One, Tail and Fluff.*all six from vats seven through twelve/s,/zero to ten.*Zero.*four.*do you consent.*No/s,/sixty-two.*fifty-four.*seventy-four.*seventy-eight.*sixty-two/s,/Forty-two people.*thirty-eight recorded.*Four people/s,/I refused.*as I slept.*jingle your keys/s],
  uk:[/сорок двоє.*одинадцятеро.*сороковий раз/s,/протокол номер один.*Призначення не вказане.*Один стілець/s,/Зіркий, Тихоня, Хвіст, Пушинка.*з чанів від сьомого до дванадцятого/s,/від нуля до десяти.*Нуль.*чотири.*ви згодні.*Ні/s,/шістдесят два.*п’ятдесят чотири.*сімдесят чотири.*сімдесят вісім.*шістдесят два/s,/сорок двоє.*тридцять вісьмох.*Четверо/s,/Я відмовився.*мене, сплячого.*дзеленчіть ключами/s],
  zh:[/四十二人.*十一人.*第四十次/s,/记录一号.*未注明用途.*一把椅子/s,/锐眼、小安静、尾巴、毛团.*七至十二号槽/s,/零到十分.*零分.*四分.*同意参加.*不同意/s,/六十二次.*五十四次.*七十四.*七十八.*六十二/s,/四十二人.*三十八人.*四个人/s,/我拒绝了.*趁我睡着.*摇响钥匙/s],
  ru:[/сорок два.*одиннадцать.*сороковой раз/s,/протокол номер один.*Назначение в запросе не указано.*Стул — один/s,/Зоркий, Тихоня, Хвост, Пушинка.*чанов с седьмого по двенадцатый/s,/от нуля до десяти.*Ноль.*четыре.*согласны ли вы.*Нет/s,/шестьдесят два.*пятьдесят четыре.*семьдесят четыре.*семьдесят восемь.*шестьдесят два/s,/сорок два.*тридцать восемь.*Четверо/s,/Я отказался.*меня спящего.*звените ключами/s]
 }[lang];
 const ink=memoryMore.filter(q=>q.hid);
 assert.equal(ink.length,2);
 [...memoryMore.map(q=>q.x),...ink.map(q=>q.hid)].forEach((k,i)=>assert.match(lab.i18n.text(k),check[i]));
 for(const q of memoryMore){
  for(const key of [q.t,q.a,q.x,...(q.hid?[q.hid]:[])])assert.ok(lab.i18n.hasExact(key),q.id);
  const body=lab.i18n.text(q.x);
  assert.equal(body,q.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
  if(q.hid)assert.ok(!body.includes(lab.i18n.text(q.hid)));
  if(lang==="en"||lang==="zh")assert.doesNotMatch(body+(q.hid?lab.i18n.text(q.hid):""),/[А-Яа-яЁё]/);
  if(lang==="ru")assert.equal(body,q.x);
 }
}
console.log("OK: all twelve Memory Stores logs, numerical clues and hidden writing");
console.log("OK: seven Memory Stores logs, timings, gallery numbers and roles preserved");
console.log("OK: all ten original Ark lab logs, concordance with diaries and intact source");

const allLogs=lab.LIB.items.filter(q=>q.kind==="labbook");
assert.equal(allLogs.length,84);
assert.equal(allLogs.filter(q=>/^r?i_l/.test(q.id)).length,12);
const logSource=JSON.stringify(allLogs);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 for(const q of allLogs){
  for(const key of [q.t,q.a,q.x,...q.x.split("\n\n"),q.hid].filter(Boolean)){
   assert.ok(lab.i18n.hasExact(key),q.id);
   const t=lab.i18n.text(key);
   if(lang==="ru")assert.equal(t,key);
   // This byline has the same spelling in Russian and Ukrainian.
   else if(lang!=="uk"||key!=="Агроном Н. С. Тарасов")assert.notEqual(t,key);
   if(lang==="en"||lang==="zh")assert.doesNotMatch(t,/[А-Яа-яЁё]/);
   if(lang==="uk")assert.doesNotMatch(t,/[ыэъёЫЭЪЁ]/);
   assert.equal(lab.i18n.speechCode(t),lang);
  }
  const body=lab.i18n.text(q.x);
  assert.equal(body,q.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
  if(q.hid)assert.ok(!body.includes(lab.i18n.text(q.hid)),q.id);
 }
 assert.match(lab.i18n.text(allLogs.find(q=>q.id==="i_l02").x),{
  ru:/сорок одну секунду.*вдвое быстрее.*шишке/s,
  en:/forty-one seconds.*twice as fast.*pine cone/s,
  uk:/сорок одну секунду.*вдвічі швидше.*шишкою/s,
  zh:/四十一秒.*快了一倍.*松果/s
 }[lang]);
}
assert.equal(JSON.stringify(allLogs),logSource);
console.log("OK: all 84 logs, titles, authors, individual paragraphs, full text and hidden writing");

const reels=lab.LIB.items.filter(q=>/^[cimop]_t/.test(q.id)&&q.kind==="tape");
assert.equal(reels.length,39);
const reelSource=JSON.stringify(reels);
const identicalUkrainianReelKeys=new Set(["Роман Донцов"]);
for(const lang of ["en","uk","zh","ru"]){
 lab.settings.language=lang;
 for(const q of reels){
  for(const key of [q.t,q.a,q.x,...q.x.split("\n\n")]){
   assert.ok(lab.i18n.hasExact(key),q.id);
   const t=lab.i18n.text(key);
   if(lang==="ru")assert.equal(t,key);
   else if(lang!=="uk"||!identicalUkrainianReelKeys.has(key))assert.notEqual(t,key);
   if(lang==="en"||lang==="zh")assert.doesNotMatch(t,/[А-Яа-яЁё]/);
   if(lang==="uk")assert.doesNotMatch(t,/[ыэъёЫЭЪЁ]/);
   assert.equal(lab.i18n.speechCode(t),lang);
  }
  assert.equal(lab.i18n.text(q.x),q.x.split("\n\n").map(x=>lab.i18n.text(x)).join("\n\n"));
 }
 const lullaby=lab.i18n.text(reels.find(q=>q.id==="c_t05").x);
 assert.match(lullaby,{
  ru:/шесть нот.*полтона выше.*Два такта.*все сорок/s,
  en:/six notes.*semitone higher.*Two bars.*forty of us/s,
  uk:/шість нот.*пів тону вище.*Два такти.*всі сорок/s,
  zh:/六个音.*高了半音.*两个小节.*四十个人/s
 }[lang]);
 const dream=id=>lab.i18n.text(reels.find(q=>q.id===id).x);
 const clues={
  ru:[/Сорок тысяч один.*Сорок тысяч два/s,/сорок четыре.*Варвара Кузьмина.*три месяца/s,/одиннадцать минут/,/сто семнадцать.*двести четыре.*Через четыре минуты/s],
  en:[/Forty thousand and one.*Forty thousand and two/s,/Varvara Kuzmina.*forty-four.*three months/s,/eleven minutes/,/one hundred and seventeen.*two hundred and four.*Four minutes later/s],
  uk:[/Сорок тисяч один.*Сорок тисяч два/s,/сорок четвертій.*Варвара Кузьміна.*три місяці/s,/одинадцять хвилин/,/сто сімнадцять.*двісті чотири.*За чотири хвилини/s],
  zh:[/四万零一.*四万零二/s,/四十四号舱.*瓦尔瓦拉.*三个月/s,/十一分钟/,/一百一十七号.*二百零四号.*四分钟后/s]
 }[lang];
 ["m_t01","m_t04","m_t07","m_t08"].forEach((id,i)=>assert.match(dream(id),clues[i]));
 const [signal,song]={
  ru:[/три коротких, три длинных, три коротких/gi,/ре миноре.*полтона выше.*октавой ниже/s],
  en:[/three short, three long, three short/gi,/D minor.*semitone higher.*octave lower/s],
  uk:[/три короткі, три довгі, три короткі/gi,/ре мінорі.*пів тону вище.*октаву нижче/s],
  zh:[/三短，三长，三短/g,/D 小调.*高半音.*低了一个八度/s]
 }[lang];
 assert.equal(lab.i18n.text(reels.find(q=>q.id==="i_t02").x).match(signal).length,2);
 assert.match(lab.i18n.text(reels.find(q=>q.id==="i_t06").x),song);
 const reflectionChecks={
  ru:[/одиннадцать тактов.*На двенадцатом.*первый аккорд/s,/Стучу тремя.*Живой ответил бы двумя/s,/каждые семь секунд.*Через сорок секунд.*три мелких.*два раза.*один удар/s,/до двенадцати, вверх.*последний звучит первым.*Через двенадцать минут/s],
  en:[/eleven bars.*In the twelfth.*first chord/s,/knock three times.*would knock twice/s,/every seven seconds.*Forty seconds later.*three light.*twice.*one knock/s,/up to twelve.*last stroke sounding first.*Twelve minutes later/s],
  uk:[/одинадцять тактів.*На дванадцятому.*перший акорд/s,/Стукаю тричі.*відповів би двома/s,/кожні сім секунд.*За сорок секунд.*три дрібні.*двічі.*один удар/s,/До дванадцяти, вперед.*останній лунає першим.*За дванадцять хвилин/s],
  zh:[/十一小节.*第十二小节.*第一个和弦/s,/敲三下.*活人会回两下/s,/每七秒.*四十秒后.*三下轻的.*敲了两下.*回了一下/s,/往上数到十二.*最后一下最先响.*十二分钟后/s]
 }[lang];
 ["o_t01","o_t02","o_t06","o_t09"].forEach((id,i)=>assert.match(dream(id),reflectionChecks[i],id));
 const foothillsChecks={
  ru:[/семь тысяч триста.*Сорок одна секунда.*две секунды до удара/s,/Все сорок.*Сорок одна секунда.*три коротких, три длинных, три коротких/s,/Сорок минут.*сто семьдесят три/s],
  en:[/seven thousand three hundred.*Forty-one seconds.*two seconds before the impact/s,/All forty.*Forty-one seconds.*three short, three long, three short/s,/Forty minutes.*one hundred and seventy-three/s],
  uk:[/сім тисяч триста.*Сорок одна секунда.*дві секунди до удару/s,/Усі сорок.*Сорок одна секунда.*три короткі, три довгі, три короткі/s,/Сорок хвилин.*сто сімдесят третій/is],
  zh:[/七千三百.*四十一秒.*敲击前两秒/s,/四十个人.*四十一秒.*三短，三长，三短/s,/四十分钟.*第一百七十三次/s]
 }[lang];
 ["p_t04","p_t05","p_t07"].forEach((id,i)=>assert.match(dream(id),foothillsChecks[i],id));
}
assert.equal(JSON.stringify(reels),reelSource);
console.log("OK: 39 reels from Cradle, Reflection, Memory Stores, Wellspring and Foothills, repeated signals, pitch and archive paragraphs");

if(process.env.CHROMIUM_PATH)(async function(){
 const {chromium}=require("playwright"),http=require("node:http");
 const mime={".js":"application/javascript;charset=utf-8",".html":"text/html;charset=utf-8"};
 const server=http.createServer((req,res)=>{
  const file=path.resolve(root,"."+new URL(req.url,"http://localhost").pathname);
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
  res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"});fs.createReadStream(file).pipe(res);
 });
 let browser;
 try{
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--autoplay-policy=no-user-gesture-required"]});
  const p=await browser.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));
  await p.addInitScript(()=>localStorage.setItem("lab_settings",JSON.stringify({language:"en",languageChosen:1,turnBased:1,autoRead:1})));
  await p.goto("http://127.0.0.1:"+server.address().port+"/index.html");
  await p.waitForFunction(()=>window.LAB_READY===true);await p.keyboard.press("Space");
  await p.evaluate(()=>{
   LAB.game.newGame();LAB.Speech.hush();window.LABBOOK_SPEECH=[];
   const original=LAB.Speech._items;
   LAB.Speech._items=function(request,now,ttl){
    const items=original.call(this,request,now,ttl);
    LABBOOK_SPEECH.push(...items.map(item=>item.text));
    return items;
   };
   LAB.Speech.loadESpeak();
   const g=LAB.game,q=LAB.library.byId("ks_077");
   const seed=g.G.seed;
   // Exercise the earned-formula suffix as well as the document. A single
   // untranslated suffix used to make the whole English note sound Russian.
   let i=0;
   while((LAB.hash32("lab:"+q.id+":"+g.G.seed)>>>0)%100>=45)g.G.seed=String(seed)+":"+i++;
   const learn=LAB.chem.learn;LAB.chem.learn=()=>true;
   const desk={id:"loc-labbook-desk",room:0,x:g.G.x,y:g.G.y};
   g.objState(desk).lib_labbook=[q.id];LAB.library.act(desk,{},"lib",{lib:"labbook"});
   const menu=LAB.ui.top();
   if(!menu.items.some(x=>x.label.includes("Pages: 1, read: 0.")))throw Error("missing localized counter");
   menu.i=menu.items.findIndex(x=>x.label.includes("Anechoic Chamber Log"));
   if(menu.i<0)throw Error("missing localized title");
   LAB.Speech.hush(); // Skip the fixture menu announcement before reading the document.
   try{LAB.ui.activate();}finally{LAB.chem.learn=learn;g.G.seed=seed;}
  });
  await p.waitForFunction(()=>LAB.Speech.espSt==="ready",null,{timeout:22000});
  const voice=await p.evaluate(()=>{
   const first=LABBOOK_SPEECH.find(t=>/Anechoic Chamber Log.*Fedoseyeva/.test(t));
   if(!first)throw Error("Opening did not queue the translated byline: "+LABBOOK_SPEECH.join(" / "));
   const buffer=LAB.Speech.espBuffer(first,false);
   return {first,size:buffer&&buffer.length,language:LAB.i18n.speechCode(first),bonus:LABBOOK_SPEECH.join(" ")};
  });
  assert.equal(voice.language,"en",JSON.stringify(voice));
  assert.doesNotMatch(voice.first,/[А-Яа-яЁё]/);
  assert.match(voice.bonus,/formula in Echo’s chemistry journal/);
  assert.ok(voice.size>500,"The game's own eSpeak must produce speech for the queued line");
  const r=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui;
   const n=()=>g.G.noteList.find(x=>x.src&&x.src.lib==="ks_077");
   const before=JSON.stringify([n().src,g.noteFull(n())]);
   const sleep=LAB.library.byId("ks_076"),desk={id:"loc-labbook-sleep",room:0,x:g.G.x,y:g.G.y};
   u.closeAll();g.objState(desk).lib_labbook=[sleep.id];
   LAB.settings.language="uk";LAB.i18n.apply();
   LAB.library.act(desk,{},"lib",{lib:"labbook"});
   const menu=u.top();menu.i=menu.items.findIndex(x=>x.label.includes("Журнал програми тривалого сну"));
   if(menu.i<0)throw Error("missing sleep log");
   LAB.Speech.hush();u.activate();
   const sleepLive=u.top().items.map(x=>x.label).join(" ");
   u.closeAll();
   const roll=LAB.library.byId("rkb_l05"),post={id:"loc-medical-roll-call",room:0,x:g.G.x,y:g.G.y};
   g.objState(post).lib_labbook=[roll.id];
   LAB.library.act(post,{}, "lib",{lib:"labbook"});
   const rollMenu=u.top();
   rollMenu.i=rollMenu.items.findIndex(x=>x.label.includes("п’ята доба карантину"));
   if(rollMenu.i<0)throw Error("missing Ukrainian quarantine log");
   LAB.Speech.hush();u.activate();
   const rollLive=u.top().items.map(x=>x.label).join(" ");
   u.closeAll();if(!g.saveSlot(1)||!g.loadSlot(1))throw Error("save reload failed");
   const after=JSON.stringify([n().src,g.noteFull(n())]);
   LAB.settings.language="zh";LAB.i18n.apply();u.inventory();
   const take=test=>{
    const w=u.top();w.i=w.items.findIndex(test);
    if(w.i<0)throw Error("missing archive item");u.activate();
   };
   take(x=>x.label.startsWith("Архив документов"));take(x=>x.id==="archive-all");
   take(x=>x.label.includes("消声室日志")||x.label.includes("Журнал безэховой камеры"));
   const title=document.getElementById("winTitle").textContent,read=u.top().items.map(x=>x.label).join(" ");
   u.closeAll();u.inventory();take(x=>x.label.startsWith("Архив документов"));take(x=>x.id==="archive-all");
   take(x=>x.label.includes("长眠项目日志")||x.label.includes("Журнал программы длительного сна"));
   const sleepArchive=u.top().items.map(x=>x.label).join(" ");
   u.closeAll();u.inventory();take(x=>x.label.startsWith("Архив документов"));take(x=>x.id==="archive-all");
   take(x=>x.label.includes("隔离第五天")||x.label.includes("перекличка, пятые сутки"));
   const rollArchive=u.top().items.map(x=>x.label).join(" ");
   return {before,after,title,read,sleepLive,sleepArchive,rollLive,rollArchive};
  });
  assert.equal(r.before,r.after);
  assert.match(r.title,/消声室日志/);
  assert.match(r.read,/凌晨三点整/);
  assert.match(r.read,/消失了四秒/);
  assert.match(r.sleepLive,/Там річка/);
  assert.match(r.sleepArchive,/凌晨四点.*那儿有条河/);
  assert.match(r.rollLive,/Моїм голосом/);
  assert.match(r.rollArchive,/三号室是空的.*韦尼亚/);
  const secrets=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui,q=LAB.library.byId("rkb_l01");
   const render=()=>u.top().items.map(x=>x.label).join(" ");
   const language=code=>{LAB.settings.language=code;LAB.i18n.apply();};
   u.closeAll();language("en");
   const desk={id:"hidden-ink-desk",room:0,x:g.G.x,y:g.G.y};
   g.objState(desk).lib_labbook=[q.id];LAB.library.act(desk,{}, "lib",{lib:"labbook"});
   const w=u.top();
   w.i=w.items.findIndex(x=>x.label.includes("Friday Night Shift"));
   if(w.i<0)throw Error("missing quarantine log");
   LAB.Speech.hush();u.activate();
   const liveBefore=render();
   const n=g.G.noteList.find(x=>x.src&&x.src.lib===q.id);
   const sourceBefore=JSON.stringify(n.src);
   const displayBefore=g.archivedNoteForDisplay(n).x;
   const rawBefore=g.noteFull(n).x; // prime the cache before revealing
   u.closeAll();language("uk");
   g.G.inv.c_reveal=1;
   LAB.chemlab.revealMenu("item","c_reveal");
   const reveal=u.top();
   reveal.i=reveal.items.findIndex(x=>x.label.includes("Проявити: «Журнал ізолятора"));
   if(reveal.i<0)throw Error("missing localized reveal action");
   LAB.Speech.hush();u.activate();
   const revealed=render(),title=document.getElementById("winTitle").textContent;
   const rawAfter=g.noteFull(n).x,remaining=LAB.library.hiddenDocs().some(x=>x.id===q.id);
   const consumed=!g.G.inv.c_reveal;
   u.closeAll();if(!g.saveSlot(2)||!g.loadSlot(2))throw Error("hidden ink save reload failed");
   language("zh");u.inventory();
   const take=test=>{const m=u.top();m.i=m.items.findIndex(test);if(m.i<0)throw Error("cannot find archive entry");u.activate();};
   take(x=>x.label.startsWith("Архив документов"));take(x=>x.id==="archive-all");
   take(x=>x.label.includes("隔离病房日志：周五夜班")||x.label.includes("ночь с пятницы на субботу"));
   const hint=g.archivedNoteForDisplay({id:"fixture-secret-0074",L:g.G.L,F:g.G.F,code:"0074",src:{note:"libhid",w:"сейфа",n:12,r:"Vault",c:"0074"}});
   const reloaded=render(),sourceAfter=JSON.stringify(g.G.noteList.find(x=>x.src&&x.src.lib===q.id).src);
   return {liveBefore,displayBefore,rawBefore,revealed,title,rawAfter,remaining,consumed,reloaded,sourceBefore,sourceAfter,hint};
  });
  assert.match(secrets.liveBefore,/Use iodine vapour/);
  assert.match(secrets.displayBefore,/hasn’t been revealed yet/);
  for(const before of [secrets.liveBefore,secrets.displayBefore])assert.doesNotMatch(before,/What really happened|empty since two/);
  assert.doesNotMatch(secrets.rawBefore,/Как было/);
  assert.match(secrets.title,/Тайнопис/);
  assert.match(secrets.revealed,/Другий бокс порожній із другої/);
  assert.match(secrets.rawAfter,/Как было/);
  assert.equal(secrets.remaining,false);
  assert.equal(secrets.consumed,true);
  assert.match(secrets.reloaded,/二号室从两点起就是空的/);
  assert.equal(secrets.sourceBefore,secrets.sourceAfter);
  assert.match(secrets.hint.x,/12 号房间.*保险箱密码：0 0 7 4/);
  const feeder=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui,q=LAB.library.byId("rka_l07");
   u.closeAll();LAB.settings.language="en";LAB.i18n.apply();LABBOOK_SPEECH.length=0;
   const desk={id:"loc-machine-feeder",room:0,x:g.G.x,y:g.G.y};
   g.objState(desk).lib_labbook=[q.id];LAB.library.act(desk,{}, "lib",{lib:"labbook"});
   const menu=u.top();
   menu.i=menu.items.findIndex(x=>x.label.includes("Feeder Robot KM-3 Log"));
   if(menu.i<0)throw Error("missing feeder log");
   LAB.Speech.hush();u.activate();
   const opening=LABBOOK_SPEECH.find(x=>x.includes("Vivarium Feeder Robot KM-3"));
   if(!opening)throw Error("missing spoken byline");
   const n=g.G.noteList.find(x=>x.src&&x.src.lib===q.id);
   const en=g.archivedNoteForDisplay(n).x,speechLanguage=LAB.i18n.speechCode(opening);
   LAB.settings.language="zh";LAB.i18n.apply();
   const zh=g.archivedNoteForDisplay(n).x;
   return {opening,speechLanguage,en,zh,raw:g.noteFull(n).x};
  });
  assert.equal(feeder.speechLanguage,"en");
  assert.match(feeder.en,/Sound saved for calibration/);
  assert.match(feeder.zh,/声音判定为歌唱/);
  assert.match(feeder.raw,/Звук записан для настройки/);
  const strata=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui,q=LAB.library.byId("p_l05");
   u.closeAll();LAB.settings.language="zh";LAB.i18n.apply();LABBOOK_SPEECH.length=0;
   const desk={id:"loc-stratum-shaft",room:0,x:g.G.x,y:g.G.y};
   g.objState(desk).lib_labbook=[q.id];LAB.library.act(desk,{}, "lib",{lib:"labbook"});
   const menu=u.top();
   menu.i=menu.items.findIndex(x=>x.label.includes("竖井声波测井"));
   if(menu.i<0)throw Error("missing Chinese Foothills log");
   LAB.Speech.hush();u.activate();
   const opened=u.top().items.map(x=>x.label).join(" ");
   const spoken=LABBOOK_SPEECH.find(x=>x.includes("地球物理勘测队"));
   if(!spoken)throw Error("missing Chinese Foothills byline");
   const selected=LAB.i18n.speechCode(spoken);
   const n=g.G.noteList.find(x=>x.src&&x.src.lib===q.id);
   const snapshot=JSON.stringify(n.src);
   LAB.settings.language="en";LAB.i18n.apply();
   const en=g.archivedNoteForDisplay(n).x;
   LAB.settings.language="ru";LAB.i18n.apply();
   const ru=g.archivedNoteForDisplay(n).x;
   return {opened,selected,en,ru,snapshot,same:JSON.stringify(n.src)};
  });
  assert.equal(strata.selected,"zh");
  assert.match(strata.opened,/7400 刻度.*四十一秒后/);
  assert.match(strata.en,/At 7,400.*forty-one seconds later/);
  assert.match(strata.ru,/семь тысяч четыреста.*сорок одну секунду/);
  assert.equal(strata.snapshot,strata.same);
  const footInk=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui,q=LAB.library.byId("rp_l01");
   u.closeAll();LAB.settings.language="en";LAB.i18n.apply();LABBOOK_SPEECH.length=0;
   const desk={id:"loc-foothills-secret",room:0,x:g.G.x,y:g.G.y};
   g.objState(desk).lib_labbook=[q.id];
   LAB.library.act(desk,{}, "lib",{lib:"labbook"});
   let m=u.top();m.i=m.items.findIndex(x=>x.label.includes("Core Samples Series"));
   if(m.i<0)throw Error("missing Foothills vivarium log");
   LAB.Speech.hush();u.activate();
   const opening=LABBOOK_SPEECH.join(" ");
   const n=g.G.noteList.find(x=>x.src&&x.src.lib===q.id);
   const before=g.archivedNoteForDisplay(n).x;
   u.closeAll();LAB.settings.language="zh";LAB.i18n.apply();
   g.G.inv.c_reveal=1;LAB.chemlab.revealMenu("item","c_reveal");
   m=u.top();m.i=m.items.findIndex(x=>x.label.includes("柜边的笼子"));
   if(m.i<0)throw Error("missing translated Foothills reveal action");
   LAB.Speech.hush();u.activate();
   const revealed=u.top().items.map(x=>x.label).join(" ");
   LAB.settings.language="uk";LAB.i18n.apply();
   const after=g.archivedNoteForDisplay(n).x;
   return {opening,before,revealed,after};
  });
  assert.match(footInk.opening,/There are faint marks/);
  assert.match(footInk.before,/hasn’t been revealed/);
  assert.doesNotMatch(footInk.opening+footInk.before,/Belka|Stuzhin wrote/);
  assert.match(footInk.revealed,/别尔卡睡觉时头朝着我/);
  assert.match(footInk.after,/Тайнопис між рядками:.*Білка спала головою до мене/);
  const flock=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui,q=LAB.library.byId("c_l03");
   u.closeAll();LAB.settings.language="en";LAB.i18n.apply();LABBOOK_SPEECH.length=0;
   const desk={id:"loc-cradle-flock",room:0,x:g.G.x,y:g.G.y};
   g.objState(desk).lib_labbook=[q.id];LAB.library.act(desk,{}, "lib",{lib:"labbook"});
   const menu=u.top();menu.i=menu.items.findIndex(x=>x.label.includes("The Flock and the Clocks"));
   if(menu.i<0)throw Error("missing English Cradle log");
   LAB.Speech.hush();u.activate();
   const n=g.G.noteList.find(x=>x.src&&x.src.lib===q.id);
   const opening=LABBOOK_SPEECH.find(x=>x.includes("Stepan Volkov, Shift C Lookout"));
   if(!opening)throw Error("missing spoken Cradle author");
   const spoken=LAB.i18n.speechCode(opening);
   LAB.settings.language="zh";LAB.i18n.apply();
   const translated=g.archivedNoteForDisplay(n).x, original=g.noteFull(n).x;
   return {spoken,translated,original};
  });
  assert.equal(flock.spoken,"en");
  assert.match(flock.translated,/四十声.*三十七.*老低语翼.*三声/s);
  assert.match(flock.original,/сорок.*тридцати семи.*ещё три раза/s);
  const pulse=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui,q=LAB.library.byId("rc_l01");
   u.closeAll();LAB.settings.language="zh";LAB.i18n.apply();
   const desk={id:"loc-cradle-pulse",room:0,x:g.G.x,y:g.G.y};
   g.objState(desk).lib_labbook=[q.id];LAB.library.act(desk,{}, "lib",{lib:"labbook"});
   let menu=u.top();menu.i=menu.items.findIndex(x=>x.label.includes("丙班脉搏日志"));
   if(menu.i<0)throw Error("missing Cradle pulse log");
   LAB.Speech.hush();u.activate();
   const n=g.G.noteList.find(x=>x.src&&x.src.lib===q.id);
   const before=g.archivedNoteForDisplay(n).x;
   LAB.settings.language="en";LAB.i18n.apply();u.closeAll();g.G.inv.c_reveal=1;
   LAB.chemlab.revealMenu("item","c_reveal");
   menu=u.top();menu.i=menu.items.findIndex(x=>x.label.includes("Shift C Pulse Log"));
   if(menu.i<0)throw Error("missing reveal action");
   LAB.Speech.hush();u.activate();
   const revealed=u.top().items.map(x=>x.label).join(" ");
   LAB.settings.language="uk";LAB.i18n.apply();
   const after=g.archivedNoteForDisplay(n).x;
   return {before,revealed,after};
  });
  assert.match(pulse.before,/四十个人都是七十二/);
  assert.doesNotMatch(pulse.before,/第一句谎话/);
  assert.match(pulse.revealed,/Twelfth sleep was a lie.*Mine was seventy-six/);
  assert.match(pulse.after,/Тайнопис між рядками:.*У мене було сімдесят шість/s);
  const fork=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui,q=LAB.library.byId("ri_l01");
   function language(code){u.closeAll();LAB.settings.language=code;LAB.i18n.apply();}
   function select(title){
    const menu=u.top();
    menu.i=menu.items.findIndex(x=>x.label.includes(title));
    if(menu.i<0)throw Error("Missing tuning fork action: "+title);
    LAB.Speech.hush();u.activate();
   }
   language("en");
   const desk={id:"loc-fork",room:0,x:g.G.x,y:g.G.y};
   g.objState(desk).lib_labbook=[q.id];
   LAB.library.act(desk,{},"lib",{lib:"labbook"});
   select("A Tuning Fork in the Loop");
   const n=g.G.noteList.find(x=>x.src&&x.src.lib===q.id);
   const original=g.noteFull(n).x,source=JSON.stringify(n.src);
   language("uk");
   const before=g.archivedNoteForDisplay(n).x;
   g.G.inv.c_reveal=1;
   LAB.chemlab.revealMenu("item","c_reveal");
   select("Камертон у петлі");
   const revealed=u.top().items.map(x=>x.label).join(" ");
   language("zh");
   const after=g.archivedNoteForDisplay(n).x;
   language("en");
   const restored=g.noteFull(n).x;
   return {before,revealed,after,english:g.archivedNoteForDisplay(n).x,original,restored,
    stable:JSON.stringify(n.src)===source};
  });
  assert.match(fork.before,/за секунду до удару.*за шість/s);
  assert.doesNotMatch(fork.before,/колійний обхідник/);
  assert.match(fork.revealed,/колійний обхідник/);
  assert.match(fork.after,/父亲是铁路巡道工/);
  assert.match(fork.english,/My father was a track walker/);
  assert.doesNotMatch(fork.original,/путевой обходчик/);
  assert.match(fork.restored,/Камертон|камертон/);
  assert.match(fork.restored,/Тайнопись между строк:.*путевой обходчик/s);
  assert.ok(fork.stable);
  const reel=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui,q=LAB.library.byId("i_t02");
   LAB.settings.language="en";LAB.i18n.apply();
   function choose(fragment){
    const m=u.top();
    m.i=m.items.findIndex(x=>x.label.includes(fragment));
    if(m.i<0)throw Error("Missing "+fragment+" in "+m.items.map(x=>x.label));
    LAB.Speech.hush();u.activate();
   }
   function open(deck){
    u.closeAll();
    g.objState(deck).lib_tape=[q.id];
    LAB.library.act(deck,{},"lib",{lib:"tape"});
    return u.top().items.map(x=>x.label).join(" ");
   }
   let deck,labels;
   for(let i=0;i<100;i++){
    deck={id:"loc-reel-"+i,room:0,x:g.G.x,y:g.G.y};
    labels=open(deck);
    if(labels.includes("Tape broken"))break;
   }
   g.G.inv.splice=1;
   choose("Tape broken");
   LABBOOK_SPEECH.length=0;
   choose("Cut the ends diagonally");
   const speech=LABBOOK_SPEECH.join(" ");
   const n=g.G.noteList.find(x=>x.src&&x.src.lib===q.id);
   const original=g.noteFull(n).x;
   LAB.settings.language="zh";LAB.i18n.apply();
   const chinese=g.archivedNoteForDisplay(n).x,played=open(deck);
   choose("第四十一次联络");
   const replay=u.top().items.map(x=>x.label).join(" ");
   LAB.settings.language="uk";LAB.i18n.apply();
   return {labels,speech,chinese,played,replay,uk:g.archivedNoteForDisplay(n).x,
    intact:original===g.noteFull(n).x&&original.includes("Слышимость отличная"),rolls:g.G.inv.splice};
  });
  assert.match(reel.labels,/Reels: 1. Played: 0/);
  assert.match(reel.speech,/Lidia Kovrigina/);
  assert.match(reel.chinese,/三短，三长，三短/);
  assert.match(reel.played,/已听 1 盘.*第四十一次联络.*已听/);
  assert.match(reel.replay,/收听十分清晰/);
  assert.match(reel.uk,/Чутність відмінна/);
  assert.equal(reel.rolls,0);
  assert.ok(reel.intact);
  const cradle=await p.evaluate(()=>{
   const g=LAB.game,u=LAB.ui,q=LAB.library.byId("c_t05");
   u.closeAll();LAB.settings.language="uk";LAB.i18n.apply();
   const deck={id:"loc-cradle-reel",room:0,x:g.G.x,y:g.G.y};
   const state=g.objState(deck);
   state.lib_tape=[q.id];state["fix_"+q.id]=1;
   LAB.library.act(deck,{},"lib",{lib:"tape"});
   const menu=u.top();
   menu.i=menu.items.findIndex(x=>x.label.includes("Татова колискова"));
   if(menu.i<0)throw Error("Missing Ukrainian lullaby");
   LAB.Speech.hush();LABBOOK_SPEECH.length=0;u.activate();
   const spoken=LABBOOK_SPEECH.join(" ");
   const n=g.G.noteList.find(x=>x.src&&x.src.lib===q.id);
   const original=g.noteFull(n).x;
   u.closeAll();LAB.settings.language="zh";LAB.i18n.apply();
   return {spoken,original,translated:g.archivedNoteForDisplay(n).x};
  });
  assert.match(cradle.spoken,/Ірина Вєтрова/);
  assert.match(cradle.original,/все сорок/);
  assert.match(cradle.translated,/六个音.*高了半音.*四十个人/s);
  const checkReelShelf=async prefix=>p.evaluate(prefix=>{
   const g=LAB.game,u=LAB.ui;
   const ids=LAB.LIB.items.filter(q=>q.kind==="tape"&&q.id.startsWith(prefix)).map(q=>q.id);
   const deck={id:"archive-recordings-"+prefix,room:0,x:g.G.x,y:g.G.y};
   const state=g.objState(deck);
   state.lib_tape=ids;
   for(const id of ids)state["fix_"+id]=1;
   for(const id of ids){
    u.closeAll();LAB.settings.language="uk";LAB.i18n.apply();
    LAB.library.act(deck,{},"lib",{lib:"tape"});
    const q=LAB.library.byId(id),menu=u.top(),title=LAB.i18n.text(q.t);
    menu.i=menu.items.findIndex(x=>x.label.includes(title));
    if(menu.i<0)throw Error("Missing reel "+id);
    LAB.Speech.hush();LABBOOK_SPEECH.length=0;u.activate();
    if(!LABBOOK_SPEECH.join(" ").includes(LAB.i18n.text(q.a).split(",")[0]))throw Error("Missing spoken credit "+id);
   }
   u.closeAll();
   const previous=g.G;
   if(!g.saveSlot(2)||!g.loadSlot(2)||g.G===previous)throw Error("Reel archive did not reload: "+prefix);
   for(const lang of ["zh","en","uk","ru"]){
    LAB.settings.language=lang;LAB.i18n.apply();
    for(const id of ids){
     const n=g.G.noteList.find(x=>x.src&&x.src.lib===id),q=LAB.library.byId(id);
     const flat=x=>x.replace(/\s+/g," ").trim();
     if(!n||flat(g.archivedNoteForDisplay(n).x)!==flat(LAB.i18n.text(q.x)))throw Error(lang+" archive "+id);
     if(flat(g.noteFull(n).x)!==flat(q.x))throw Error("Original changed "+id);
    }
   }
   return ids.length;
  },prefix);
  assert.equal(await checkReelShelf("m_t"),8);
  assert.equal(await checkReelShelf("o_t"),9);
  assert.equal(await checkReelShelf("p_t"),8);
  assert.deepEqual(errors,[]);
  console.log("OK Chromium: translated page and count, real English eSpeak audio, Chinese archive, hidden writing gated and unchanged saves");
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
