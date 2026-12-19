// Test the real newspaper reader and archive resolver, with a stub speech UI.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const L = {settings:{}}, ctx = vm.createContext({window:{LAB:L}});
const run = f => vm.runInContext(read(f), ctx, {filename:f});
const fixtures = /^js\/(?:locales|locale-library-legacy|locale-diary-ark|locale-ark-museum|locale-films-foothills|locale-photos-cradle|locale-papers-.+)\.js$/;
run("js/library_texts.js");
for (const [,file] of read("index.html").matchAll(/<script src="([^"]+\.js)"/g)) if (fixtures.test(file)) run(file);
run("js/library.js");

const issues = L.LIB.items.filter(q => q.kind === "paper");
assert.equal(issues.length,33);
const state = {lib_paper:[]}, days = {xp:0, neuro:0};
let menu, note;
L.UI = {};
L.ui = {note(t,x){note={t,x};},menu(t,items){menu={t:L.i18n.text(t),items};}};
L.game = {G:{lib:{read:{}},notes:{},noteList:[],stats:{}},CUR:{fl:{},fs:{}},objState(){return state;},advanceTime(){},gainXP(x){days.xp+=x;},bodyApply(d){days.neuro+=d.neuro;},placeName(){return "Newspaper stand";}};
const stand = {id:"newspaper-stand"};
function open(){L.library.act(stand,{},"lib",{lib:"paper"});}
L.settings.language = "en";
open();
assert.match(menu.items[0].label,/binding threads/);
state.lib_paper = issues.map(q => q.id);
open();
assert.match(menu.items[0].label,/Issues: 33\. Read: 0\./);
for (const item of menu.items.slice(1)) item.fn();
assert.equal(days.xp,66);
assert.equal(days.neuro,-165);
assert.equal(L.game.G.noteList.length,33);
L.game.G = JSON.parse(JSON.stringify(L.game.G));

const cues = {
  ru:[/Все сорок.*четырнадцать.*тридцать один/s,/не больше троих.*не дольше одной песни/s,/Сорок первое одеяло.*выпускайте четвёртый/s,/Назовёт седьмой.*второй куплет/s,/сорок первой улице.*«Седьмая».*номер один/s],
  en:[/All forty.*fourteen-millimetre.*thirty-one/s,/No more than three.*no longer than one song/s,/forty-first blanket.*issue four/s,/Seven will name it.*second verse/s,/forty-first street.*Seventh Street.*Number One/s],
  uk:[/Усі сорок.*чотирнадцять.*тридцять один/s,/не більш як утрьох.*не довше ніж на одну пісню/s,/Сорок перша ковдра.*видавайте четвертий/s,/Назве сьомий.*другий куплет/s,/сорок першій вулиці.*«Сьома».*номер один/s],
  zh:[/四十个人.*十四毫米.*三十一度/s,/一次最多三人.*不超过一首歌/s,/第四十一条毯子.*第四期/s,/七号会为这里命名.*第二段/s,/第四十一条街.*第七街.*一号/s]
};
const gardenCues = {
  ru:[/сорок одна яблоня.*раз в полторы минуты/s,/полметра вверх.*полметра вниз.*щёлкнет дважды.*сорок седьмого улья.*Как растёт мох/s,/раз в полторы минуты.*на два голоса.*сто девять/s],
  en:[/forty-one apple trees.*once every minute and a half/s,/half a metre upwards.*half a metre downwards.*two clicks.*hive forty-seven.*The moss growing/s,/once every minute and a half.*in two parts.*one hundred and nine/s],
  uk:[/сорок одна яблуня.*раз на півтори хвилини/s,/пів метра вгору.*пів метра вниз.*клацне двічі.*сорок сьомого вулика.*Як росте мох/s,/раз на півтори хвилини.*на два голоси.*сто дев’ять/s],
  zh:[/四十一棵苹果树.*每隔一分半钟敲一下/s,/往上长了半米.*往下长了半米.*咔哒两声.*四十七号蜂箱.*苔藓生长的声音/s,/每隔一分半钟敲一下.*两个声部.*一百零九个名字/s]
};
const mechanismCues = {
  ru:[/три недели.*двенадцать маслобаров.*четыре депо.*Смена В/s,/сорок корпусов.*тридцать пятая победа.*двенадцатом ходу/s,/у семерых.*у сорока одного.*сон о реке.*триста/s,/минуту двенадцать секунд.*в двух шагах.*четыре минуты.*Задержать нельзя отпустить.*номер семь/s,/пять раз.*сорок минут.*девяносто четыре процента.*ноль процентов.*в шесть вечера/s],
  en:[/three weeks.*twelve oil bars.*four courier depots.*Shift C/s,/forty casings.*thirty-fifth time.*move twelve/s,/seven people.*forty-one different dreamers.*river dream.*three hundred/s,/one minute twelve seconds.*within two steps.*four minutes.*Detain not release.*Pendulum Seven/s,/five times.*forty minutes.*ninety-four percent.*zero percent.*six in the evening/s],
  uk:[/три тижні.*дванадцять мастилобарів.*чотири кур’єрські депо.*Зміна В/s,/сорок корпусів.*тридцять п’ята перемога.*дванадцятому ході/s,/у сімох.*у сорока одного.*сон про ріку.*триста/s,/хвилину дванадцять секунд.*за два кроки.*чотири хвилини.*Затримати не можна відпустити.*номер сім/s,/п’ять разів.*сорок хвилин.*дев’яносто чотири відсотки.*нуль відсотків.*шостій вечора/s],
  zh:[/三周.*十二间机油酒吧.*四座信使车库.*丙班/s,/四十副机壳.*第三十五次.*第十二步/s,/七人.*四十一人.*梦着一条河.*三百个/s,/一分十二秒.*仅两步.*四分钟.*扣留不得放行.*七号钟摆/s,/下雨五次.*四十分钟.*百分之九十四.*百分之零.*傍晚六点/s]
};
const reflectionCues = {
  ru:[/сорок второй.*Смена В.*Ничего этого не было.*сорок пар/s,/тринадцатым.*шестеро.*двенадцать тактов.*сорок минут.*такого выпуска не было/s,/тридцать пятым.*одна сосиска в месяц.*Ни одна из этих новостей не случилась/s,/сорок восьмым.*Ночь прошла спокойно.*спокойно… спокойно.*Щегол/s],
  en:[/issue forty-two.*Shift C.*None of this happened.*forty pairs/s,/issue thirteen.*All six.*twelve-bar.*forty minutes.*no such issue upstairs/s,/thirty-fifth.*one sausage per month.*None of these stories happened/s,/forty-eighth.*The night passed peacefully.*peacefully… peacefully.*Goldfinch/s],
  uk:[/сорок другий.*Зміна В.*Нічого цього не було.*сорок пар/s,/тринадцятий.*шестеро.*дванадцять тактів.*сорок хвилин.*такого випуску не було/s,/тридцять п’ятим.*одна сосиска на місяць.*Жодна з цих новин не сталася/s,/сорок восьмим.*Ніч минула спокійно.*спокійно… спокійно.*Щиглик/s],
  zh:[/第四十二期.*丙班.*这些事都没发生.*四十双/s,/第十三期.*六名.*十二小节.*四十分钟.*上面没有这一期/s,/第三十五期.*每月一根香肠.*这些新闻一件也没发生/s,/第四十八期.*一夜平静.*平静……平静.*金翅雀/s]
};
const foothillsCues = {
  ru:[/шесть тысяч метров.*больше десяти километров.*двух банок.*плюс восемнадцать/s,/две тонны.*поднимает тонну.*только голоса.*после второй смены/s,/Смену А.*сорок человек.*Дмитрий Глотов.*четверть тона вниз/s,/двадцать два ученика.*четверо новеньких.*тридцать семь градусов/s,/Смена А готова.*Сорок человек.*середину марта.*тридцать человек/s,/Третьи сутки.*конец будущей недели.*двадцати трёх часов.*двадцать один час/s],
  en:[/six-thousand-metre mark.*over ten kilometres.*two tins.*eighteen degrees/s,/two tonnes.*lifts one.*only its foreman’s voice.*after second shift/s,/Shift A.*forty people.*Dmitri Glotov.*a quarter tone flat/s,/twenty-two pupils.*four of them new arrivals.*thirty-seven degrees/s,/Shift A is ready.*Forty people.*mid-March.*Thirty people/s,/three days.*end of next week.*eleven at night.*nine in the evening/s],
  uk:[/шість тисяч метрів.*понад десять кілометрів.*дві бляшанки.*плюс вісімнадцять/s,/дві тонни.*підіймає одну.*лише голосу.*після другої зміни/s,/Зміни А.*сорок людей.*Дмитро Глотов.*чверть тону вниз/s,/двадцять два учні.*четверо новеньких.*тридцять сім градусів/s,/Зміна А готова.*Сорок людей.*середину березня.*тридцять людей/s,/Третю добу.*наприкінці наступного тижня.*двадцять третьої години.*двадцять першій годині/s],
  zh:[/六千米大关.*十公里以上.*限购两罐.*零上十八度/s,/重两吨.*能抬一吨.*只听自家工长的声音.*第二班下班后/s,/甲班.*四十个人.*德米特里·格洛托夫.*低四分之一音/s,/二十二名学生.*四名.*三十七度/s,/甲班准备就绪.*四十个人.*三月中旬.*三十人/s,/第三天.*下周末.*每晚十一点.*晚九点/s]
};
const arkCues = {
  ru:[/одна смена.*трижды.*шесть чужих.*по зелёной полосе/s,/тридцать первого.*три килограмма двести.*падающую лампочку/s,/четверть века.*первую лампу.*герань цвела.*три — два.*пять минут/is,/РУ-4.*Наблюдал.*пятом баке.*нет динамиков.*пятница/s,/Соня Волынцева.*двадцать три рисунка.*нет второго берега.*Ответ: гора/s,/по средам.*не отвечайте.*гула нет.*фонд.*Рассвет/s,/в семь утра.*до шестнадцати.*Соня Волынцева.*три недели.*ровно на минуту/s,/без слов.*Басов в хоре по-прежнему двое.*особому графику.*незапечатанными.*В среду.*РУ-4/s,/два часа.*сороковом ходу.*Заметка снята.*с девяти утра до пяти вечера/is,/третьего уровня.*четверг.*Стерильность.*Дальше полоса не набрана/s],
  en:[/one shift.*three times.*there are six.*green stripe/s,/thirty-first.*three kilos two hundred grams.*falling light bulb/s,/quarter of a century.*first lamp.*in bloom.*three–two.*five minutes/s,/RU-4.*Observed.*tank five.*no speakers.*Friday/s,/Sonya Volyntseva.*twenty-three pictures.*no opposite bank.*Answer: the mountain/s,/on Wednesdays.*don’t answer.*there is no hum.*Dawn Foundation/s,/seven on Monday.*under sixteen.*Sonya Volyntseva.*three weeks.*exactly one minute/s,/wordless.*only two basses.*special schedule.*unsealed.*Wednesday.*RU-4/s,/two hours.*move forty.*item has been withdrawn.*nine in the morning to five in the afternoon/s,/Level Three.*Thursday.*Sterility.*rest of the page was never set/s],
  uk:[/одна зміна.*тричі.*шість чужих.*зеленою смугою/s,/тридцять першого.*три кілограми двісті.*лампочку, що падає/s,/чверть століття.*першу лампу.*Герань цвіла.*три — два.*п’ять хвилин/s,/РУ-4.*Спостерігав.*п’ятому баку.*немає динаміків.*п’ятниця/s,/Соня Волинцева.*двадцять три малюнки.*немає другого берега.*Відповідь: гора/s,/щосереди.*не відповідайте.*гулу немає.*фонду.*Світанок/s,/сьомій ранку.*до шістнадцяти.*Соня Волинцева.*три тижні.*рівно на хвилину/s,/без слів.*Басів у хорі досі двоє.*особливим графіком.*незапечатаними.*У середу.*РУ-4/s,/дві години.*сороковому ході.*Замітку знято.*дев’ятої ранку до п’ятої вечора/s,/третього рівня.*четвер.*Стерильність.*Далі шпальту не набрано/s],
  zh:[/一个班组.*回声响了三遍.*六顶.*沿地上的绿线/s,/三十一号.*三公斤二百克.*掉下来的灯泡/s,/二十五岁.*第一盏灯.*花正开着.*三比二.*五分钟/s,/RU-4.*看过.*五号槽.*没有扬声器.*周五/s,/索尼娅·沃伦采娃.*二十三幅画.*没有对岸.*谜底：山/s,/周三.*别答应.*没有嗡鸣.*黎明.*基金会/s,/周一早上七点.*十六岁以下.*索尼娅·沃伦采娃.*三周.*整整一分钟/s,/没有歌词.*两个男低音.*特殊安排.*请勿封口.*周三.*RU-4/s,/两个小时.*第四十步.*稿件奉管理处之命撤下.*上午九点到下午五点/s,/第三层.*周四.*无菌.*余下的部分没有排完/s]
};
const post = L.LIB.items.find(q => q.kind === "photo" && q.x.includes("Назовёт седьмой"));
assert.ok(post);
const sign = {ru:"Назовёт седьмой",en:"Seven will name it",uk:"Назве сьомий",zh:"七号会为这里命名"};
for (const lang of ["ru","en","uk","zh","ru"]) {
  L.settings.language=lang;
  open();
  assert.match(menu.items[0].label,/33.*33/);
  assert.ok(L.i18n.text(post.x).includes(sign[lang]));
  for (const q of issues) {
    const ref=L.game.G.noteList.find(n=>n.src.lib===q.id).src;
    const raw=L.library.noteText(ref), display=L.library.readingDisplay(ref,raw);
    const body=L.i18n.text(q.x);
    if(lang==="zh" && q.era.startsWith("P")){
      assert.match(L.i18n.text(q.a),/“深层”设施/);
      if(q.x.includes("завода «Глубина»")) assert.ok(body.includes("“深层”工厂"));
    }
    for(const k of [q.t,q.a,q.x,...q.x.split("\n\n")]) assert.ok(L.i18n.hasExact(k),q.id);
    assert.equal(body,q.x.split("\n\n").map(L.i18n.text).join("\n\n"));
    assert.match(body,(q.era==="K" ? arkCues[lang][Number(q.id.slice(3))-13] : {C:cues,I:gardenCues,M:mechanismCues,O:reflectionCues,P:foothillsCues}[q.era[0]][lang][Number(q.id.at(-1))-1]),q.id+" "+lang);
    assert.equal(display?.x??raw.x, lang==="ru"?q.x.replace(/\n\n/g," "):body);
    const item=menu.items.find(item=>item.label.includes(L.i18n.text(q.t)));
    assert.ok(item,q.id+" "+lang);
    item.fn();
    assert.ok(note.t.includes(L.i18n.text(q.t)));
    assert.ok(note.x.includes(L.i18n.text(q.a)));
    assert.ok(note.x.endsWith(display?.x??raw.x));
    if(lang==="en"||lang==="zh") assert.doesNotMatch(menu.t+item.label+note.t+note.x,/\p{Script=Cyrillic}/u);
  }
  assert.equal(days.xp,66);
  assert.equal(days.neuro,-165);
  assert.equal(L.game.G.noteList.length,33);
}
console.log("OK: 33 Cradle, Wellspring, Mechanism, Reflection, Foothills and Ark issues, language switching and archive reopen, photo clue, reading counters and one-time effects");
