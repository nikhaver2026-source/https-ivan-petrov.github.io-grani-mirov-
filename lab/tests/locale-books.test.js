// Run the real bookshelf and archive resolver with stub speech and game state.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const L = {settings:{}}, ctx = vm.createContext({window:{LAB:L}});
const run = f => vm.runInContext(read(f), ctx, {filename:f});
const fixtures = /^js\/(?:locales|locale-library-legacy|locale-archive-docs|locale-diary-ark|locale-diary-wellspring|locale-diary-reflection|locale-ark-museum|locale-films-foothills|locale-photos-cradle|locale-books-.+)\.js$/;
run("js/library_texts.js");
run("js/annex_texts.js");
for(const [,f] of read("index.html").matchAll(/<script src="([^"]+\.js)"/g)) if(fixtures.test(f)) run(f);
run("js/library.js");
// Use the real era boundaries before the per-book fixtures stub them.
run("js/annex_gen.js");
// The Ark editions travel to other depths. Exercise actual pool membership,
// first read, saved source and repeat without changing a book's era.
const arkStories=JSON.parse(read("tools/texts_src/lib_kf.json")).items;
const storyClues={
  kf_001:{
    ru:/двадцать лет.*девятый вагон.*в шестом часу.*третьего купе.*незабудкой.*нафталином и гвоздикой.*половине третьего.*метроном.*Нам два.*мне один.*три куска сахару.*угля.*гвоздика.*кто не спит/s,
    en:/twenty years.*carriage nine.*between five and six.*compartment three.*forget-me-not.*mothballs and cloves.*half past two.*metronome.*Two for us.*one glass for me.*three lumps of sugar.*coal.*cloves.*who isn’t asleep/s,
    uk:/двадцять років.*дев’ятому вагоні.*між п’ятою й шостою.*третього купе.*незабудкою.*нафталіном і гвоздикою.*пів на третю.*метроном.*Нам дві.*мені одну.*три грудочки цукру.*вугілля.*гвоздика.*хто не спить/s,
    zh:/二十年.*九号车厢.*五点多.*三号包厢.*勿忘我.*樟脑丸和丁香.*凌晨两点半.*节拍器.*给我们两杯.*给我一杯.*三块方糖.*煤.*丁香.*只有没睡着的人/s
  },
};
for(const [id,clues] of Object.entries(storyClues)){
  const book=arkStories.find(q=>q.id===id);
  assert.deepEqual(JSON.parse(JSON.stringify(L.library.byId(id))),book);
  let menu,panel,xp=0,minutes=0,neuro=0;
  const state={lib_shelf:[id]};
  L.ui={menu(t,items){menu=items;},note(t,x,_a,opts){panel={t,x,opts};}};
  L.game={G:{L:1,F:2,stats:{},notes:{},noteList:[]},CUR:{fl:{},fs:{}},
    objState:()=>state,placeName:()=>"Shelf",gainXP(n){xp+=n;},
    advanceTime(n){minutes+=n;},bodyApply(d){neuro+=d.neuro;}};
  const readStory=()=>{
    L.library.act({id:"ark-book"},{},"lib",{lib:"shelf"});
    menu[1].fn();
  };
  L.settings.language="ru";
  readStory();
  const saved=JSON.stringify(L.game.G);
  assert.equal(xp,4+Math.min(8,Math.round(book.x.length/450)));
  const firstXP=xp;
  const duration=Math.max(2,Math.min(30,Math.round(book.x.length/380)));
  assert.equal(minutes,duration);
  assert.equal(neuro,-10);
  assert.equal(L.game.G.stats.books,1);
  const tr=L.i18n.text;
  for(const level of [1,10,11,20,21,40,41,60,61,80,81,100]){
    L.game.G=JSON.parse(saved);
    const g=L.game.G;
    g.L=level;
    const expected=level<=40||book.era.includes(L.agen.eraOf(level));
    assert.equal(L.library.pool("book").some(q=>q.id===id),expected,id+" "+level);
    const before=JSON.stringify(g);
    const src=g.noteList[0].src;
    assert.deepEqual(src,{note:"lib",lib:id});
    const original=L.library.noteText(src);
    for(const lang of ["en","uk","zh","ru"]){
      L.settings.language=lang;
      const entry=L.library.readingDisplay(src,original)??original;
      const prior=minutes;
      readStory();
      assert.equal(minutes-prior,duration);
      assert.equal(xp,firstXP);
      assert.equal(neuro,-10);
      assert.equal(JSON.stringify(g),before);
      assert.ok(menu[1].label.includes(tr(book.t))&&menu[1].label.includes(tr(book.a)));
      assert.ok(panel.t.includes(tr(book.t))&&panel.x.includes(tr(book.a)));
      assert.ok(panel.x.endsWith(entry.x));
      assert.match(entry.x,clues[lang]);
      if(lang==="ru")continue;
      assert.equal(entry.speechLocale,lang);
      assert.equal(panel.opts.speechLocale,lang);
      for(const key of [book.t,book.a,book.x,...book.x.split("\n\n")])assert.ok(L.i18n.hasExact(key),key);
      assert.equal(tr(book.x),book.x.split("\n\n").map(tr).join("\n\n"));
      assert.ok(entry.x.endsWith(tr(book.x)));
      if(level<=10)assert.equal(entry.x,tr(book.x));
      const all=menu[1].label+panel.t+panel.x;
      assert.doesNotMatch(all,lang==="uk"?/[ыэёъ]/iu:/\p{Script=Cyrillic}/u);
      assert.doesNotMatch(all,/[\u200B\uFEFF\uFFFD]/u);
    }
  }
}
for (const [level,first,second] of [[10,false,false],[11,true,true],[20,true,true],[21,false,false],[61,false,true],[81,false,false]]) {
  L.game={G:{L:level}};
  const ids=L.library.pool("book").map(q=>q.id);
  assert.equal(ids.includes("p_b01"),first);
  assert.equal(ids.includes("p_b02"),second);
  assert.equal(ids.includes("p_b03"),second);
  assert.equal(ids.includes("p_b04"),first);
  assert.equal(ids.includes("p_b05"),second);
  assert.equal(ids.includes("p_b06"),first);
  assert.equal(ids.includes("p_b07"),first || level===81);
  assert.equal(ids.includes("p_b08"),first);
  assert.equal(ids.includes("p_b09"),first);
  assert.equal(ids.includes("p_b10"),second);
  assert.equal(ids.includes("p_b11"),first || level===81);
  assert.equal(ids.includes("p_b12"),first);
  assert.equal(ids.includes("p_b13"),first);
  assert.equal(ids.includes("p_b14"),first || level===81);
  assert.equal(ids.includes("p_b15"),first);
  assert.equal(ids.includes("p_b16"),first);
  assert.equal(ids.includes("p_b17"),first || level===81);
  assert.equal(ids.includes("p_b18"),second);
  assert.equal(ids.includes("p_b19"),first);
  assert.equal(ids.includes("p_b20"),second);
  assert.equal(ids.includes("p_b21"),second);
  assert.equal(ids.includes("p_b22"),first || level===81);
}
for (const [level, bothDepths, lateOnly] of [
  [60,false,false], [61,true,false], [67,true,false], [68,true,true],
  [80,true,true], [81,true,false], [100,true,false]
]) {
  L.game={G:{L:level}};
  for (const lang of ["ru","en","uk","zh"]) {
    L.settings.language=lang;
    const ids=L.library.pool("book").map(q=>q.id);
    assert.equal(ids.includes("m_b18"),bothDepths,level+" "+lang);
    assert.equal(ids.includes("m_b19"),lateOnly,level+" "+lang);
  }
}

// The original and its Reflection retelling are distinct annex books.
for (const language of ["ru", "en", "uk", "zh"]) {
  const ix = ["ru", "en", "uk", "zh"].indexOf(language);
  const pair = ["a_b01", "a_b19"];
  const titles = [
    ["Скрипучая ступенька","The Creaking Step","Скрипуча сходинка","吱呀作响的台阶"],
    ["Ступенька скрипучая","The Step, Creaking","Сходинка скрипуча","台阶，吱呀作响"]
  ];
  const byline = ["Вера Лагутина","Vera Lagutina","Віра Лагутіна","薇拉·拉古蒂娜"];
  const witness = ["Я просто никого не перебиваю","I just don’t interrupt anyone","Я просто нікого не перебиваю","我只是不打断别人"];
  const reply = ["Вы видите больше, чем все мы","You see more than the rest of us","Ви бачите більше, ніж усі ми","您看见的比我们谁都多"];
  const step = ["Седьмая ступенька","The seventh step","Сьома сходинка","第七级台阶"];
  const left = ["Левая нога","His left foot","Ліва нога","左脚"];
  const right = ["правую ногу, а не на левую","his right leg, not his left","праву ногу, а не на ліву","右腿，不是左腿"];
  let menu, panel, xp=0, calm=0;
  const shelf={lib_shelf:[]};
  L.ui={menu(t,items){menu={t,items};},note(t,x){panel={t,x};}};
  L.game={G:{L:1,lib:{read:{},cnt:{}},notes:{},noteList:[],stats:{}},CUR:{fl:{},fs:{}},advanceTime(){},gainXP(n){xp+=n;},bodyApply(d){calm+=d.neuro;},objState(){return shelf;},placeName(){return "Shelf";}};
  L.settings.language=language;
  const open=()=>L.library.act({id:"annex-editions"},{},"lib",{lib:"shelf"});
  assert.ok(L.library.pool("book").some(b=>b.id===pair[0]));
  assert.ok(!L.library.pool("book").some(b=>b.id===pair[1]));
  L.game.G.L=41;
  assert.ok(pair.every(id=>L.library.pool("book").some(b=>b.id===id)));
  for (const [j,id] of pair.entries()) {
    const book=L.library.byId(id);
    assert.equal(book.cat,"detective");
    assert.ok(L.i18n.hasExact(book.t) && L.i18n.hasExact(book.a) && L.i18n.hasExact(book.x));
    shelf.lib_shelf=[id];
    L.game.G.L=j===0?1:41;
    open();
    assert.ok(menu.items[1].label.includes(titles[j][ix]));
    menu.items[1].fn();
    assert.ok(panel.x.includes(witness[ix]) && panel.x.includes(reply[ix]));
    assert.equal(panel.x.indexOf(witness[ix]) < panel.x.indexOf(reply[ix]),j===1);
    assert.ok(j===0?panel.x.includes(step[ix]) && panel.x.includes(left[ix]):panel.x.includes(right[ix]));
    assert.equal(L.game.G.lib.cnt.detective,j+1);
  }
  assert.equal(calm,-20);
  assert.ok(xp>0);
  L.game.G=JSON.parse(JSON.stringify(L.game.G));
  assert.equal(L.game.G.noteList.length,2);
  const before=xp;
  L.settings.language=["en","uk","zh","ru"][ix];
  const swapped=["ru","en","uk","zh"].indexOf(L.settings.language);
  for (const [j,id] of pair.entries()) {
    const src=L.game.G.noteList.find(n=>n.src.lib===id).src;
    const raw=L.library.noteText(src), out=L.library.readingDisplay(src,raw)||raw;
    assert.equal(out.t,titles[j][swapped]);
    assert.equal(out.a,byline[swapped]);
    assert.equal(out.x.indexOf(witness[swapped])<out.x.indexOf(reply[swapped]),j===1);
    assert.ok(j===0?out.x.includes(step[swapped]) && out.x.includes(left[swapped]):out.x.includes(right[swapped]));
    if (L.settings.language!=="ru") assert.equal(out.speechLocale,L.settings.language);
    shelf.lib_shelf=[id];open();menu.items[1].fn();
  }
  assert.equal(xp,before);
  assert.equal(calm,-20);
  assert.equal(L.game.G.lib.cnt.detective,2);
  assert.equal(L.game.G.noteList.length,2);
}

// The annex sound books keep their sound sequences and archive identities.

for (const [id, markers, missing] of [
  ["a_b03", {
    ru: /кап:.*Шур-шур:.*Тук-тук:.*бабушкин комод.*Мама!/s,
    en: /Plip:.*Scritch, scratch:.*Thump, thump:.*Grandma’s chest of drawers.*Mum!/s,
    uk: /кап:.*Шурх-шурх:.*Тук-тук:.*бабусин комод.*Мамо!/s,
    zh: /滴答.*沙沙.*怦怦.*奶奶的抽屉柜.*妈妈！/s
  }, [61,81]],
  ["a_b04", {
    ru: /Звонец скальный.*эхо.*Чечётка карнизная.*связка ключей.*гони отару вниз.*Вьюрок ледниковый.*нисходящая трель.*возможно, это вы/s,
    en: /Rock bellbird.*echo.*Ledge redpoll.*bunch of keys.*drive the flock down.*Glacier finch.*falling trill.*It might be you/s,
    uk: /Скельний дзвінець.*луна.*Карнизна чечітка.*в’язка ключів.*жени отару вниз.*Льодовиковий в’юрок.*спадна трель.*можливо, це ви/s,
    zh: /岩铃鸟.*回响.*岩檐朱顶雀.*一串钥匙.*把羊赶下山.*冰川雀.*由高到低.*那个来人也许就是你/s
  }, [61]]
]) {
  const book=L.library.byId(id);
  const shelf={lib_shelf:[id]};
  const tr=L.i18n.text;
  for(const language of ["ru","en","uk","zh"]){
    let menu,panel,xp=0;
    L.settings.language=language;
    L.ui={menu(t,items){menu=items;},note(t,x,a,opts){panel={t,x,opts};}};
    L.game={G:{L:1,stats:{},notes:{},noteList:[]},CUR:{fl:{},fs:{}},
      objState:()=>shelf,placeName:()=>"Shelf",gainXP(n){xp+=n;},
      advanceTime(){},bodyApply(){}};
    for(const level of [1,11,21,41,61,81]){
      L.game.G.L=level;
      assert.equal(L.library.pool("book").some(q=>q.id===id),!missing.includes(level),id+" "+level);
    }
    L.game.G.L=1;
    const readAnnex=()=>L.library.act({id:"annex-sound"},{},"lib",{lib:"shelf"});
    readAnnex();
    assert.ok(menu[1].label.includes(tr(book.t))&&menu[1].label.includes(tr(book.a)));
    menu[1].fn();
    assert.match(panel.x,markers[language]);
    assert.ok(xp>0);
    const firstXP=xp;
    L.game.G=JSON.parse(JSON.stringify(L.game.G));
    assert.equal(L.game.G.noteList.length,1);
    const src=L.game.G.noteList[0].src;
    assert.deepEqual(src,{note:"lib",lib:id});
    for(const lang of ["ru","en","uk","zh"]){
      L.settings.language=lang;
      const original=L.library.noteText(src);
      const localized=L.library.readingDisplay(src,original)??original;
      assert.equal(localized.t,tr(book.t));
      assert.equal(localized.a,tr(book.a));
      assert.equal(localized.x.replace(/\s+/g," "),tr(book.x).replace(/\s+/g," "));
      assert.match(localized.x,markers[lang]);
      assert.equal(tr(book.x),book.x.split("\n\n").map(tr).join("\n\n"));
      if(lang!=="ru"){
        for(const key of [book.t,book.a,book.x,...book.x.split("\n\n")])assert.ok(L.i18n.hasExact(key),key);
        assert.equal(localized.speechLocale,lang);
      }
      readAnnex(); menu[1].fn();
      assert.ok(panel.x.replace(/\s+/g," ").endsWith(localized.x.replace(/\s+/g," ")));
      if(lang!=="ru")assert.equal(panel.opts.speechLocale,lang);
      assert.equal(L.game.G.noteList.length,1);
      assert.equal(xp,firstXP);
    }
  }
}
// Annex poetry and science fiction: speech locale and saved source must survive a switch.
{
  const expected = {"a_b02":[["Тетрадь в клетку","Squared Notebook","Зошит у клітинку","方格笔记本"],["Римма Осокина","Rimma Osokina","Римма Осокіна","丽玛·奥索金娜"],["«Ночной гость». Всю ночь стучался дождь в окно, и в дом впустили мы его. Он сел у печки, как давно ушедший сын, — и ничего не говорил, а только пел по вёдрам, кружкам и тазам, и каждый гвоздь в стене звенел, как будто вторил голосам. А утром — солнце, тишина, и лишь в ведёрке на крыльце дрожит последняя волна и солнце плавает в кольце.\n\n«Как узнают дом». Дом узнаешь не глазами: по скрипучей половице, по тому, как пахнет пламя, по негромкой песне спицы, по шагам отца в прихожей, по ворчанью старой печки. Он тебя узнает тоже — по шагам у самой речки. Сколько б ты ни шёл по свету, дом услышит издалёка, и калитка песню эту запоёт тебе с порога.\n\n«Ночью». Ты спишь. Я слушаю дыханье, как сторож слушает прибой. Весь мир — одно твоё молчанье и тёплый ветер над тобой. А если ты проснёшься ночью и позовёшь — я буду тут, как в книге, где последней строчкой всегда кого-то очень ждут. Пусть где-то спорят и торопят, пусть ночь гудит, как провода, — я сторожу твой тихий шёпот и не уйду. И никогда.","“Night Visitor.” All night the rain knocked at the pane, so we let it in. It sat by the stove like a son long gone. Not a word from it. It only sang across pails and mugs and basins, and every nail in the wall rang back, as if to join the voices. In the morning: sun, silence. Only in the little pail on the porch does the last ripple tremble, with the sun afloat inside its ring.\n\n“How You Know Home.” You know home without your eyes: by the creak of a board, the smell of a flame, the soft song of a knitting needle, your father’s steps in the hall, the old stove grumbling. Home knows you too, by your footfall down by the river. However far the world has taken you, home will hear you from afar, and at the threshold the little gate will sing this song to you.\n\n“At Night.” You sleep. I listen to your breathing as a watchman listens to the surf. The whole world is your silence and the warm wind above you. If you wake in the night and call, I’ll be here, as in a book whose last line always finds someone still waiting. Let people elsewhere argue and hurry; let the night hum like wires. I’ll keep watch over your quiet whisper. I won’t leave. Not ever.","«Нічний гість». Усю ніч дощ стукав у вікно, і ми впустили його до хати. Він сів біля печі, мов син, що давно пішов. І ні слова не сказав, тільки співав по відрах, кухлях і тазах, а кожен цвях у стіні дзвенів, ніби підхоплював голоси. А вранці — сонце, тиша. Лиш у відерці на ґанку тремтить остання хвиля, і сонце плаває в її кільці.\n\n«Як упізнають дім». Дім упізнаєш не очима: за скрипом мостини, за запахом полум’я, за тихою піснею спиці, за батьковими кроками в передпокої, за бурчанням старої печі. Він тебе теж упізнає — за кроками біля самої річки. Хоч скільки світом ти ходи, дім почує здалеку, і хвіртка заспіває тобі з порога цю пісню.\n\n«Уночі». Ти спиш. Я слухаю твоє дихання, як сторож слухає прибій. Увесь світ — твоє мовчання й теплий вітер над тобою. А як прокинешся вночі й покличеш, я буду тут, як у книжці, де в останньому рядку на когось завжди дуже чекають. Хай десь сперечаються й кваплять, хай ніч гуде, мов дроти, — я стережу твій тихий шепіт і не піду. Ніколи.","《夜客》。雨敲了一夜的窗，我们便放它进屋。它坐在炉边，像个离家已久的儿子，一句话也不说，只在桶里、杯里、盆里唱歌。墙上每一颗钉子都响起来，仿佛在应和。清晨，阳光，寂静。只有门廊的小桶里还颤着最后一道涟漪，太阳浮在波纹的圆圈里。\n\n《怎样认出家》。认出家不用眼睛：凭地板的吱呀声，凭火苗的气味，凭织针低低的歌，凭父亲在过道里的脚步，凭老炉子的嘟囔。家也认得你，凭你在河边的脚步。不管你在世上走过多远，家远远地就会听见你，院门会在门槛边把这支歌唱给你。\n\n《夜里》。你睡了。我听着你的呼吸，像守夜人听着海浪拍岸。整个世界只剩你的沉默，和你身上拂过的暖风。要是你夜里醒来，喊一声，我就在这儿，像一本书的最后一行，总有个人被深深地等候。任别处争吵催促，任夜像电线一样低鸣，我守着你轻轻的耳语，不会走。永远不会。"]],"a_b08":[["Маяк на обратной стороне","Beacon on the Far Side","Маяк на зворотному боці","月背灯塔"],["Всеволод Корх","Vsevolod Korkh","Всеволод Корх","弗谢沃洛德·科尔赫"],["Смотритель Ефимов жил на маяке у кратера Безмолвия шестой год. Маяк стоял на краю Луны, там, где кончаются карты, и светил кораблям, идущим от дальних рудников: три вспышки, пауза, три вспышки. Звука в пустоте нет, и Ефимов сам придумал маяку голос. Каждый вечер он прижимал ладонь к тёплой стене башни и чувствовал, как гудит в ней лампа. «Работаешь, старик», — говорил он. Башня молча работала.\n\nОднажды ночью — а ночь на Луне длится две недели — лампа погасла. Запасной не было: грузовик с запчастями опаздывал на месяц. Ефимов отключил всё, что можно, чтобы сберечь батареи, надел скафандр и сидел в темноте, слушая единственное, что было слышно, — своё дыхание в шлеме и редкие щелчки остывающего металла. Где-то в черноте шёл корабль, и на нём не знали, что маяк ослеп.\n\nТогда Ефимов взял ручной фонарь, поднялся на вершину башни и стал светить сам: три вспышки, пауза, три вспышки. Руки мёрзли даже сквозь перчатки, батарея садилась, а он считал вслух, чтобы не сбиться, и его голос звучал только для него самого. Через одиннадцать часов корабль прошёл мимо скал, мигнул в ответ бортовыми огнями и ушёл к Земле.\n\nЧерез месяц с грузовиком пришло письмо. Капитан писал: «Ваш маяк в ту ночь светил как-то иначе. Не ровно, а будто живой. Штурман клянётся, что видел, как он дышит». Ефимов прочёл письмо вслух — башне, конечно. Новая лампа загудела под ладонью. «Слышишь, старик, — сказал смотритель, — нас похвалили». И ему показалось, что башня гудит чуть громче обычного.","Yefimov was in his sixth year as keeper of the beacon at Silence Crater. It stood on the edge of the Moon, where the charts ran out, and signalled ships coming in from the distant mines: three flashes, a pause, three flashes. There is no sound in a vacuum, so Yefimov made up a voice for his beacon. Every evening he pressed his palm against the tower’s warm wall and felt the hum of the lamp. “Still working, old friend,” he would say. The tower worked on in silence.\n\nOne night—and on the Moon a night lasts two weeks—the lamp went out. There was no spare. The cargo hauler bringing parts was a month late. Yefimov shut down everything he could to save the batteries, put on his suit and sat in the dark. The only sounds were his breathing inside the helmet and the odd tick of cooling metal. Out there in the black, a ship was on its way. No one aboard knew the beacon had gone dark.\n\nSo Yefimov took a hand torch, climbed to the top of the tower and sent the signal himself: three flashes, a pause, three flashes. His hands grew cold even through the gloves, the battery was running down, and he counted out loud to keep his place. His voice was for his ears alone. Eleven hours later the ship cleared the rocks, blinked its running lights in reply and headed for Earth.\n\nA month later a letter came with the hauler. The captain wrote: “Your beacon shone differently that night. Not as steadily. It was almost as if it were alive. The navigator swears he saw it breathing.” Naturally, Yefimov read the letter aloud to the tower. The new lamp hummed beneath his palm. “Hear that, old friend?” the keeper said. “They liked our work.” And the tower seemed to hum a little louder than usual.","Доглядач Єфімов шостий рік жив на маяку біля кратера Безмовності. Маяк стояв на краю Місяця, там, де кінчаються карти, і світив кораблям, що йшли з далеких копалень: три спалахи, пауза, три спалахи. У порожнечі звуку немає, тож Єфімов сам вигадав маякові голос. Щовечора він притискав долоню до теплої стіни вежі й відчував, як у ній гуде лампа. «Працюєш, старий», — казав він. Вежа мовчки працювала.\n\nОднієї ночі — а ніч на Місяці триває два тижні — лампа згасла. Запасної не було: вантажівка із запчастинами запізнювалася на місяць. Єфімов вимкнув усе, що міг, аби зберегти заряд, надягнув скафандр і сидів у темряві. Було чути тільки власне дихання в шоломі та поодинокі клацання металу, що холонув. Десь у пітьмі летів корабель, і на борту не знали, що маяк осліп.\n\nТоді Єфімов узяв ручний ліхтарик, піднявся на верхівку вежі й сам почав подавати сигнал: три спалахи, пауза, три спалахи. Руки мерзли навіть у рукавицях, батарея сідала, а він рахував уголос, щоб не збитися. Свій голос чув тільки він. Через одинадцять годин корабель минув скелі, блимнув у відповідь бортовими вогнями й полетів до Землі.\n\nЧерез місяць вантажівка привезла листа. Капітан писав: «Ваш маяк тієї ночі світив якось інакше. Не рівно, а наче живий. Штурман запевняє, що бачив, як він дихає». Єфімов прочитав листа вголос — вежі, звісно. Нова лампа загуділа під долонею. «Чуєш, старий, — сказав доглядач. — Нас похвалили». І йому здалося, що вежа гуде трохи голосніше, ніж завжди.","这是叶菲莫夫住在寂静陨石坑旁灯塔里的第六年。灯塔立在月球的边沿，再往前，地图上就没路了。它给从远处矿区驶来的飞船打信号：闪三下，停一停，再闪三下。真空里没有声音，叶菲莫夫就自己给灯塔想了个声音。每天晚上，他把手掌贴在温热的塔壁上，感受灯在里面嗡嗡振动。“还在干活呀，老伙计。”他说。灯塔一声不吭地干着活。\n\n有一夜——月球上的一夜有两个星期那么长——灯灭了。没有备用灯，送零件的货船已经晚了一个月。叶菲莫夫关掉能关的一切，好省下电池的电，穿上航天服，坐在黑暗里。能听到的只有头盔里自己的呼吸，还有金属冷却时偶尔发出的一两声轻响。漆黑中有一艘飞船正驶来，船上没人知道灯塔已经瞎了。\n\n于是叶菲莫夫拿了把手电筒，爬上塔顶，自己打起信号：闪三下，停一停，再闪三下。隔着手套，手还是冻得发僵，电池也快没电了。他怕数错，就大声数，只有自己听得见。十一小时后，飞船绕过岩石，闪了闪舷灯作答，驶向地球。\n\n一个月后，货船带来一封信。船长写道：“那天夜里，你的灯塔亮得跟平时不一样。不那么稳，倒像是活的。领航员发誓说，他看见它在呼吸。”叶菲莫夫把信念出了声，当然，是念给塔听的。新灯在他掌下嗡嗡作响。“听见没，老伙计？”守塔人说，“他们夸咱们呢。”他觉得，灯塔的嗡鸣比平时响了一点。"]]};
  for (const [start,language] of ["ru","en","uk","zh"].entries()) {
    let menu,panel,xp=0,calm=0;
    const shelf={lib_shelf:[]};
    L.ui={menu(t,items){menu=items;},note(t,x,_a,opts){panel={t,x,opts};}};
    L.game={G:{L:1,lib:{read:{},cnt:{}},notes:{},noteList:[],stats:{}},CUR:{fl:{},fs:{}},advanceTime(){},gainXP(n){xp+=n;},bodyApply(d){calm+=d.neuro;},objState(){return shelf;},placeName(){return "Shelf";}};
    const open=()=>L.library.act({id:"annex-far-side"},{},"lib",{lib:"shelf"});
    function readEdition(id,i) {
      const [titles,names,bodies]=expected[id];
      shelf.lib_shelf=[id];
      open();assert.ok(menu[1].label.includes(titles[i]) && menu[1].label.includes(names[i]));
      menu[1].fn();
      assert.ok(panel.t.includes(titles[i]));
      assert.ok(panel.x.replace(/\s+/gu," ").includes(bodies[i].replace(/\s+/gu," ")), `${id} ${i} body: ${panel.x.slice(0,180)} … ${panel.x.slice(-260)}`);
      if(i!==0) assert.equal(panel.opts.speechLocale,["ru","en","uk","zh"][i]);
    }
    L.settings.language=language;
    for(const id of Object.keys(expected)) {
      assert.ok(L.library.pool("book").some(b=>b.id===id));
      const b=L.library.byId(id);
      assert.ok([b.t,b.a,b.x,...b.x.split("\n\n")].every(key=>L.i18n.hasExact(key)));
      assert.equal(L.i18n.text(b.x),b.x.split("\n\n").map(t=>L.i18n.text(t)).join("\n\n"));
      readEdition(id,start);
    }
    assert.equal(L.game.G.noteList.length,2);
    assert.ok(xp>0);assert.equal(calm,-22);
    const firstXP=xp;
    L.game.G=JSON.parse(JSON.stringify(L.game.G));
    const next=(start+1)%4;
    L.settings.language=["ru","en","uk","zh"][next];
    for(const [id,[titles,names,bodies]] of Object.entries(expected)){
      const src=L.game.G.noteList.find(n=>n.src.lib===id).src;
      const raw=L.library.noteText(src),out=L.library.readingDisplay(src,raw)||raw;
      assert.equal(out.t,titles[next]);assert.equal(out.a,names[next]);assert.equal(out.x.replace(/\s+/gu," "),bodies[next].replace(/\s+/gu," "));
      readEdition(id,next);
    }
    assert.equal(xp,firstXP);assert.equal(calm,-22);assert.equal(L.game.G.noteList.length,2);
  }
}
// Two annex volumes: exact authored rows and language-neutral saved source.
{
 const expected = {"a_b09":[["Как писать письма, которых ждут","How to Write Letters People Look Forward To","Як писати листи, на які чекають","怎样写一封让人盼着收到的信"],["Изольда Перова","Izolda Perova","Ізольда Перова","伊佐尔达·佩罗娃"],["Урок первый. Начинайте не с себя. «У меня всё хорошо» — самая пустая фраза на свете: её пишут и счастливые, и несчастные. Начните с того, что вы увидели или услышали сегодня. С воробья на подоконнике, с соседа, который опять поёт в ванной, с запаха свежего хлеба в булочной. Тот, кому вы пишете, ждёт не отчёта. Он хочет хотя бы на минуту оказаться рядом с вами.\n\nУрок второй. Пишите звуками. Глаза читателя заняты вашими строчками, а слух его свободен — займите и его. Скрип калитки, гудок поезда вдалеке, дождь по стеклу, ворчание закипающего чайника. Одна такая подробность стоит страницы описаний. Вот хороший пример из письма моряка матери: «Ночью было так тихо, что я слышал, как ты меня ждёшь».\n\nУрок третий. Заканчивайте вопросом. Письмо без вопроса — как дверь без ручки: на него трудно ответить. Спросите о чём-нибудь маленьком и настоящем: зацвела ли черёмуха под окном, нашлась ли кошка, удался ли пирог. И никогда не пишите «не жди ответа». Ответа ждут всегда, даже когда говорят, что не ждут.\n\nНа полях этой страницы кто-то написал карандашом: «Про погоду писать нечего, про работу нельзя, про то, где я, тоже нельзя. Остаются звуки. Хорошо, что их у нас много». Чуть ниже, другим почерком, приписано: «Напиши ей про кота. Про кота можно». А в самом низу, совсем мелко, третьей рукой: «Написал про кота. Она ответила длинным письмом. Спасибо».","Lesson one. Don’t start with yourself. “I’m doing fine” is the emptiest phrase in the world: happy people write it, and so do unhappy people. Start with something you saw or heard today. The sparrow on the windowsill, the neighbour singing in the bathroom again, the smell of fresh bread at the bakery. The person you’re writing to isn’t waiting for a report. They just want to be there beside you, even for a minute.\n\nLesson two. Write in sounds. Your reader’s eyes are busy with your words, but their ears are free. Give them something to hear. The creak of a gate, a distant train whistle, rain on glass, the grumble of a kettle coming to the boil. One detail like that is worth a page of description. Here’s a good example from a sailor’s letter to his mother: “It was so quiet last night I could hear you waiting for me.”\n\nLesson three. End with a question. A letter without a question is like a door without a handle: it’s hard to answer. Ask about something small and real. Has the bird cherry outside the window blossomed? Did the cat turn up? Did the pie come out well? And never write, “Don’t expect a reply.” People always wait for one, even when they say they don’t.\n\nSomeone wrote in pencil in the margin of this page: “Nothing to say about the weather. Can’t write about work or where I am. That leaves sounds. Good thing we have plenty of those.” A little lower, in a different hand: “Tell her about the cat. You can write about the cat.” And at the very bottom, in a third hand, quite tiny: “I wrote about the cat. She sent a long letter back. Thanks.”","Урок перший. Не починайте із себе. «У мене все добре» — найпорожніша фраза на світі: її пишуть і щасливі, і нещасні. Почніть із того, що сьогодні побачили або почули. З горобця на підвіконні, із сусіда, який знову співає у ванній, із запаху свіжого хліба в пекарні. Той, кому ви пишете, чекає не звіту. Він хоче хоча б на хвилину опинитися поруч із вами.\n\nУрок другий. Пишіть звуками. Очі читача зайняті вашими рядками, а слух вільний — дайте йому щось почути. Рипіння хвіртки, далекий гудок потяга, дощ по шибці, бурчання чайника, що от-от закипить. Одна така подробиця варта цілої сторінки описів. Ось вдалий приклад із листа моряка до матері: «Уночі було так тихо, що я чув, як ти на мене чекаєш».\n\nУрок третій. Закінчуйте запитанням. Лист без запитання — як двері без ручки: на нього важко відповісти. Запитайте про щось мале й справжнє: чи зацвіла черемха під вікном, чи знайшлася кішка, чи вдався пиріг. І ніколи не пишіть «не чекай відповіді». Відповіді чекають завжди, навіть коли кажуть, що не чекають.\n\nНа полях цієї сторінки хтось написав олівцем: «Про погоду писати нічого, про роботу не можна, про те, де я, теж не можна. Лишаються звуки. Добре, що їх у нас багато». Трохи нижче іншим почерком дописано: «Напиши їй про кота. Про кота можна». А в самому низу, зовсім дрібно, третьою рукою: «Написав про кота. Вона відповіла довгим листом. Дякую».","第一课。别从自己说起。“我一切都好”是世上最空洞的一句话：过得好的人这么写，过得不好的人也这么写。从今天看到或听到的事写起吧。比如窗台上的麻雀、又在浴室里唱歌的邻居，或者面包店里新出炉的面包香。收信人等的不是一份汇报。哪怕只有一分钟，对方也想像是坐在你身边。\n\n第二课。把声音写进信里。读信人的眼睛忙着看你写的字，耳朵却还空着，也给耳朵一点东西吧。小门的吱呀声、远处火车的汽笛、雨点打在玻璃上的声音、快烧开的水壶咕嘟作响。一个这样的细节，抵得上一整页描写。一个水手写给母亲的信里有句好话：“夜里静得很，我都能听见你在等我。”\n\n第三课。结尾问个问题。没有问题的信就像没有把手的门，让人不知道怎么回。问一件小小的、实实在在的事：窗外的稠李开花了吗？猫找到了吗？馅饼烤得怎么样？千万别写“不用等回信”。人总会等回信的，嘴上说不等也一样。\n\n这页的空白处有人用铅笔写道：“天气没什么可写，工作不能写，人在哪儿也不能写。只剩下声音了。还好我们这儿声音多。”稍往下，有人用另一种笔迹补了一句：“写信告诉她猫的事吧。猫可以写。”最底下还有第三种笔迹，字小得很：“写了猫的事。她回了我一封很长的信。谢谢。”"]],"a_b10":[["Загадки для долгой дороги","Riddles for the Long Road","Загадки для довгої дороги","长途路上的谜语"],["Собрал Евсей Кривоносов","Collected by Yevsey Krivonosov","Зібрав Євсей Кривоносов","叶夫谢伊·克里沃诺索夫辑录"],["От собирателя. Эти загадки я записывал в поездах, на переправах и у костров, от попутчиков, которые не называли своих имён. Загадывайте их в дороге, когда за окном темно и говорить больше не о чем. Загадка первая: без языка, а отвечает, без рук, а всё назад отдаёт, в лесу живёт и в горах живёт, а увидеть его никто не может. Загадка вторая: чем больше из неё берёшь, тем больше она становится.\n\nЗагадка третья: её нельзя увидеть и нельзя потрогать, но стоит назвать её по имени — и её уже нет. Загадка четвёртая: ходят всю жизнь, а с места не сходят, стучат, а в дверь не просятся. Загадка пятая: один говорит, двое глядят, двое слушают. Загадка шестая: сам не видит, а другим дорогу кажет. Загадка седьмая: по крыше ходит, а ног не имеет, в окно стучит, а войти не смеет. Загадка восьмая: днём и ночью стучит, а никто ему не отворяет.\n\nОтгадки. Первая — эхо. Вторая — яма. Третья — тишина. Четвёртая — часы. Пятая — язык, глаза и уши. Шестая — фонарь, хотя один старый моряк уверял меня, что маяк, и я не стал с ним спорить. Седьмая — дождь. Восьмая — сердце. Если на восьмую вы ответили «часы», не огорчайтесь: так отвечает почти каждый. Часы и сердце — родня, только сердце не нужно заводить.","A note from the collector. I wrote these riddles down on trains, at crossings and by campfires, from fellow travellers who never gave their names. Ask them on the road when it’s dark outside and there’s nothing left to talk about. First riddle: it has no tongue yet it answers, no hands yet it gives everything back. It lives in the woods and in the mountains, but no one can see it. Second riddle: the more you take out of it, the bigger it gets.\n\nThird riddle: you can’t see it or touch it, but say its name and it’s gone. Fourth riddle: it goes its whole life without moving from its spot, and it ticks without asking to come in. Fifth riddle: one speaks, two look and two listen. Sixth riddle: it cannot see, yet it shows others the way. Seventh riddle: it walks the roof without feet and knocks at the window but dares not enter. Eighth riddle: it knocks night and day, but no one opens the door.\n\nAnswers. First, an echo. Second, a hole. Third, silence. Fourth, a clock. Fifth, the tongue, the eyes and the ears. Sixth, a lantern, though an old sailor swore it was a lighthouse, and I didn’t argue. Seventh, rain. Eighth, the heart. If you said “a clock” to the eighth one, don’t worry. Almost everyone does. Clocks and hearts are kin, except you don’t have to wind a heart.","Від збирача. Ці загадки я записував у потягах, на переправах і біля вогнищ від попутників, які не називали своїх імен. Загадуйте їх у дорозі, коли за вікном темно й говорити більше нема про що. Перша загадка: без язика, а відповідає, без рук, а все назад віддає, у лісі живе й у горах живе, а побачити його ніхто не може. Друга загадка: що більше з неї береш, то більшою вона стає.\n\nТретя загадка: її не можна побачити й не можна торкнутися, але варто назвати її на ім’я — і її вже немає. Четверта загадка: ходить усе життя, а з місця не рушає, стукає, а у двері не проситься. П’ята загадка: один говорить, двоє дивляться, двоє слухають. Шоста загадка: сам не бачить, а іншим дорогу показує. Сьома загадка: по даху ходить, а ніг не має, у вікно стукає, а зайти не сміє. Восьма загадка: вдень і вночі стукає, а ніхто йому не відчиняє.\n\nВідгадки. Перша — відлуння. Друга — яма. Третя — тиша. Четверта — годинник. П’ята — язик, очі й вуха. Шоста — ліхтар, хоча один старий моряк запевняв мене, що маяк, і я не став із ним сперечатися. Сьома — дощ. Восьма — серце. Якщо на восьму ви відповіли «годинник», не засмучуйтеся: так відповідає майже кожен. Годинник і серце — рідня, тільки серце не треба заводити.","编者的话。这些谜语是我在火车上、渡口和篝火旁记下来的，都是同行的旅人讲的，他们没留下姓名。赶路时，如果窗外一片漆黑，话又说完了，就出几道吧。第一道：没有舌头却会回答，没有双手却什么都能还给你。它住在树林里，也住在山里，可谁也看不见它。第二道：从它里面拿走的越多，它就变得越大。\n\n第三道：看不见，也摸不着，可只要喊出它的名字，它就不见了。第四道：一辈子都在走，却从不挪地方；敲得响，却不是来叫门的。第五道：一个说，两个看，两个听。第六道：自己看不见，却能给别人指路。第七道：没有脚，却在屋顶上走；敲窗户，却不敢进来。第八道：白天黑夜都在敲，却没人给它开门。\n\n谜底。第一道是回声。第二道是坑。第三道是寂静。第四道是钟。第五道是舌头、眼睛和耳朵。第六道是提灯，不过有个老水手硬说是灯塔，我没有跟他争。第七道是雨。第八道是心脏。第八道要是答了“钟”，也别懊恼，几乎人人都这么答。钟和心脏是亲戚，只不过心脏不用上发条。"]]};
 for (const [start, language] of ["ru","en","uk","zh"].entries()) {
  let menu,panel,xp=0,neuro=0;
  const shelf={lib_shelf:[]};
  L.ui={menu(t,items){menu=items;},note(t,x,_a,opts){panel={t,x,opts};}};
  L.game={G:{L:1,lib:{read:{},cnt:{}},notes:{},noteList:[],stats:{}},CUR:{fl:{},fs:{}},
    advanceTime(){},gainXP(n){xp+=n;},bodyApply(d){neuro+=d.neuro;},objState(){return shelf;},placeName(){return "Shelf";}};
  const normalized=s=>s.replace(/\s+/gu," ");
  function readEdition(id,i) {
    const [titles,names,bodies]=expected[id];
    shelf.lib_shelf=[id];
    L.library.act({id:"annex-letters-road"},{},"lib",{lib:"shelf"});
    assert.ok(menu[1].label.includes(titles[i]) && menu[1].label.includes(names[i]));
    menu[1].fn();
    assert.ok(panel.t.includes(titles[i]));
    assert.ok(normalized(panel.x).includes(normalized(bodies[i])), id+" "+i);
    if(i!==0) assert.equal(panel.opts.speechLocale,["ru","en","uk","zh"][i]);
  }
  L.settings.language=language;
  for(const id of Object.keys(expected)){
    assert.ok(L.library.pool("book").some(b=>b.id===id));
    const b=L.library.byId(id);
    for(const k of [b.t,b.a,b.x,...b.x.split("\n\n")]) assert.ok(L.i18n.hasExact(k),id);
    assert.equal(L.i18n.text(b.x),b.x.split("\n\n").map(t=>L.i18n.text(t)).join("\n\n"));
    readEdition(id,start);
  }
  assert.equal(L.game.G.noteList.length,2);
  assert.ok(xp>0);assert.equal(neuro,-26);
  const initialXP=xp;
  L.game.G=JSON.parse(JSON.stringify(L.game.G));
  const next=(start+1)%4;
  L.settings.language=["ru","en","uk","zh"][next];
  for(const [id,[titles,names,bodies]] of Object.entries(expected)){
    const src=L.game.G.noteList.find(n=>n.src.lib===id).src;
    const raw=L.library.noteText(src),out=L.library.readingDisplay(src,raw)||raw;
    assert.equal(out.t,titles[next]);assert.equal(out.a,names[next]);
    assert.equal(normalized(out.x),normalized(bodies[next]));
    readEdition(id,next);
  }
  assert.equal(xp,initialXP);assert.equal(neuro,-26);assert.equal(L.game.G.noteList.length,2);
 }
}
for(const id of ["c_b01","c_b02","c_b03","c_b04","c_b05","c_b06","c_b07","c_b08","c_b09","c_b10","c_b11","c_b12","c_b13","c_b14","c_b15","c_b16","c_b17","c_b18","c_b19","c_b20","c_b21","c_b22","c_b23","c_b24","i_b01","i_b02","i_b03","i_b04","i_b05","i_b06","i_b07","i_b08","i_b09","i_b10","i_b11","i_b12","i_b13","i_b14","i_b15","i_b16","i_b17","i_b18","i_b19","i_b20","i_b21","i_b22","o_b01","o_b02","o_b03","o_b04","o_b05","o_b06","o_b07","o_b08","o_b09","o_b10","o_b11","o_b12","o_b13","o_b14","o_b15","o_b16","o_b17","o_b18","o_b19","o_b20","o_b21","o_b22","o_b23","o_b24","m_b01","m_b02","m_b03","m_b04","m_b05","m_b06","m_b07","m_b08","m_b09","m_b10","m_b11","m_b12","m_b13","m_b14","m_b15","m_b16","m_b17","m_b18","m_b19","m_b20","m_b21","m_b22","m_b23","m_b24","p_b01","p_b02","p_b03","p_b04","p_b05","p_b06","p_b07","p_b08","p_b09","p_b10","p_b11","p_b12","p_b13","p_b14","p_b15","p_b16","p_b17","p_b18","p_b19","p_b20","p_b21","p_b22"]){
  const book = L.LIB.items.find(q=>q.id===id);
  const post = L.LIB.items.find(q=>q.kind==="photo" && q.x.includes("Назовёт седьмой"));
  const perkOnly=["med","acoustic","manual","trade","shoot","blast"].includes(book.cat);
  const calmReward=book.cat==="humor"?-16:(book.cat==="tech"||book.cat==="science"||perkOnly)?0:(book.cat==="nature"||book.cat==="children"||book.cat==="philosophy"||book.cat==="detective")?-10:["songs","fiction","poetry"].includes(book.cat)?-12:(book.cat==="cook"||book.cat==="memoir")?-8:-6;
  let xp=0, calm=0, menu, panel;
  const state={lib_shelf:[book.id]};
  const shelfLevel=id.startsWith("p_b")?11:id.startsWith("m_b")?Math.max(61,book.minL||0):42;
  L.agen={eraOf:n=>n===11?"P":n>=61 && n<=80?"M":n===42?"C":"I"};
  L.UI={};
  L.ui={menu(t,items){menu={t:L.i18n.text(t),items};},note(t,x){panel={t,x};}};
  L.game={G:{L:shelfLevel,lib:{read:{},cnt:{}},notes:{},noteList:[],stats:{}},CUR:{fl:{},fs:{}},advanceTime(){},gainXP(n){xp+=n;},bodyApply(d){calm+=d.neuro;},objState(){return state;},placeName(){return "Shelf";}};
  const open=()=>L.library.act({id:"shelf-test"},{},"lib",{lib:"shelf"});
  let workshopChecks=0;
  L.workshop=book.cat==="tech"?{unknownPick(){workshopChecks++;return null;}}:undefined;
  L.settings.language="en";
  open();
  assert.match(menu.items[0].label,/Books: 1\. Read: 0\./);
  menu.items[1].fn();
  if(perkOnly) assert.doesNotMatch(panel.x,/Echo:/);
  else assert.match(panel.x, book.cat==="tech"?/Echo: Nothing new for the workshop\./:book.cat==="science"?/Echo: Science books left to read before intelligence increases: 4\./:/Echo: The book helps you relax\./);
  assert.ok(xp>0);
  if (id==="m_b07" || id==="m_b08") {
    assert.equal(book.cat,"manual");
    assert.equal(xp,12); // 4 base, 5 for length and the manual bonus of 3.
    assert.equal(L.game.G.lib.cnt.manual,1);
  }
  if(id.startsWith("p_b")){
    const source=JSON.parse(read("tools/texts_src/lib_p.json")).items.find(q=>q.id===id);
    assert.deepEqual(JSON.parse(JSON.stringify(book)),source);
    if(id==="p_b21") assert.equal(xp,15);
    if(id==="p_b22") assert.equal(xp,9);
  }
  if(["p_b01","p_b02","p_b03","p_b04","p_b11","p_b12"].includes(id)){
    // The original Russian text lengths awarded 8 and 9 XP before editing.
    assert.equal(xp,{"p_b01":8,"p_b02":9,"p_b03":8,"p_b04":9,"p_b11":8,"p_b12":9}[id]);
  }
  const originalXP=xp;
  assert.equal(calm,calmReward);
  L.game.G=JSON.parse(JSON.stringify(L.game.G));
  const saved=JSON.stringify(L.game.G);
  const src=L.game.G.noteList[0].src;
  const cue={ru:"Назовёт седьмой",en:"Seven will name it",uk:"Назве сьомий",zh:"七号会为这里命名"};
  for(const lang of ["en","uk","zh","ru","en"]){
    L.settings.language=lang;
    L.game.G.L=250;
    open();
    const label=menu.items[1].label;
    const raw=L.library.noteText(src), display=L.library.readingDisplay(src,raw)??raw;
    if(id==="c_b03"){
      const order={
        ru:/второй куплет.*сорок первой улице.*Седьмая.*без названия.*тридцать седьмом.*Наоборот\.$/s,
        en:/second verse.*forty-first street.*Seventh Street.*no name.*thirty-seven.*Quite the opposite\.$/s,
        uk:/другий куплет.*сорок першій вулиці.*Сьома.*без назви.*тридцять сьомому.*Навпаки\.$/s,
        zh:/第二段.*第四十一条街.*第七街.*没有名字.*第三十七个.*恰恰相反。$/s
      };
      assert.match(display.x,order[lang]);
    } else if(id==="c_b04" || id==="c_b05"){
      const soundAndCount=id==="c_b04"?{
        ru:/выше и чаще.*низко и сонно.*двое.*трое.*двадцать девятый.*полтора сна/s,
        en:/higher and more often.*low and sleepy.*Two.*Three.*twenty-ninth.*a sleep and a half/s,
        uk:/вище й частіше.*низько й сонно.*двоє.*троє.*двадцять дев’ятий.*півтора сну/s,
        zh:/又尖又密.*低下去.*两只.*三只.*第二十九觉.*一觉半/s
      }:{
        ru:/Двести.*три сна.*глухо.*звенит чисто.*шипит.*одной ноте.*глушит шаги.*глушит звук.*сутки/s,
        en:/Two hundred.*three sleeps.*muffled.*rings clear.*hisses.*single note.*muffles footsteps.*swallows sound.*twenty-four hours/s,
        uk:/Двісті.*три сни.*глухо.*задзвенить чисто.*сичить.*одній ноті.*приглушує кроки.*глушить довкола.*добу/s,
        zh:/两百.*三觉.*声音闷.*清脆.*嘶嘶响.*同一个音.*压低脚步声.*吞掉周围声音.*一天一夜/s
      };
      assert.match(display.x,soundAndCount[lang]);
    } else if(id==="c_b06" || id==="c_b07"){
      const clues=id==="c_b06"?{
        ru:/сон пятый.*ещё с двумя.*тридцать шесть и шесть.*низкое.*Колыбельную не пойте.*высокая нота и поползла вверх.*втроём.*вчетвером/s,
        en:/fifth sleep.*two others.*thirty-six point six.*hum something low.*Don’t sing a lullaby.*high note that climbs.*three.*four/s,
        uk:/п’ятий сон.*ще з двома.*тридцять шість і шість.*гудіть щось низьке.*Колискової не співайте.*висока нота й поповзла вгору.*втрьох.*вчотирьох/s,
        zh:/第五觉.*另外两条.*三十六点六度.*轻轻哼点低音.*别唱摇篮曲.*一个高音，还越升越高.*三条.*四条/s
      }:{
        ru:/сорок домов.*шагов шесть.*своя.*узлом на каждом шаге.*раз — я дома, два — зайди, три — что-то случилось.*Сорок раз не стучите/s,
        en:/forty houses.*six paces.*own note.*knot at every pace.*one means ‘I’m home’, two means ‘come in’, three means ‘something’s happened’.*Don’t knock forty times/s,
        uk:/сорок будинків.*кроків із шість.*свою.*вузлом на кожному кроці.*раз — я вдома, два — заходь, три — щось сталося.*Сорок разів не стукайте/s,
        zh:/四十栋房子.*大约六步.*有自己的音.*每隔一步打一个结.*一下“我在家”，两下“进来”，三下“出事了”。.*别敲四十下/s
      };
      assert.match(display.x,clues[lang]);
    } else if(id==="c_b08"){
      const passage={
        ru:/метроном.*тройным перестуком.*последний шаг у неё всегда тише.*целую минуту.*не слушайте дольше одной песни.*ниже человеческого голоса.*назовите своё имя/is,
        en:/metronome.*triple tap.*last step is always quieter.*full minute.*don’t listen for longer than a song.*lower than a human voice.*say your name/is,
        uk:/метроном.*потрійним перестуком.*останній її крок завжди тихіший.*цілу хвилину.*не слухайте довше за одну пісню.*нижчий за людський голос.*назвіть своє ім’я/is,
        zh:/节拍器.*三下叩响.*最后一下总要轻些.*整整一分钟.*别听过一首歌.*比人声还低.*说出自己的名字/s
      };
      assert.match(display.x,passage[lang]);
    } else if(id==="c_b09"){
      const passage={
        ru:/коротко и низко.*с бульканьем.*сначала стук, потом дребезг.*гудит дольше.*полпесни.*отстукивай в ответ.*ключ на четырнадцать/is,
        en:/short and low.*gurgle.*a knock, then a rattle.*hums longer.*half a song.*tap back.*fourteen-millimetre/is,
        uk:/коротко й низько.*з булькотом.*спершу стук, потім деренчання.*гуде довше.*пів пісні.*відстукуй у відповідь.*ключ на чотирнадцять/is,
        zh:/又短又低.*咕噜.*先一声闷响，再一阵颤响.*嗡得久.*半首歌.*你也敲一下回他.*十四毫米/s
      };
      assert.match(display.x,passage[lang]);
      assert.equal(workshopChecks,2);
    } else if(id==="c_b10"){
      const tuning={
        ru:/сухой соли.*соль сбежится в линии.*звонкая соль.*берите глухую.*поднять ноту.*с краёв.*опустить.*на середину.*стукнуть трижды.*не должны звучать одинаково/is,
        en:/dry salt.*gather into lines.*don’t use ringing salt.*use dull salt.*file the edges.*raise the pitch.*lower it.*onto the middle.*knock three times.*must not sound the same/is,
        uk:/сухої солі.*сіль збереться в лінії.*дзвінка сіль.*беріть глуху.*підвищити ноту.*краї пластини.*знизити.*на середину.*стукніть тричі.*не повинні звучати однаково/is,
        zh:/干盐.*盐粒会聚成一条条线.*别用响盐.*用哑盐.*调高.*锉铜板的边.*调低.*正中.*敲三下.*不能响出同一个音/s
      };
      assert.match(display.x,tuning[lang]);
      assert.equal(workshopChecks,2);
    } else if(id==="c_b11"){
      const science={
        ru:/Спичка зашипела.*не дала никакого света.*два ящика.*едва проклюнулся.*ниже на полтона и чуть длиннее/is,
        en:/It hissed.*there was no light.*Two boxes.*barely sprouted.*a semitone lower and a little longer/is,
        uk:/Сірник засичав.*не дав ні крихти світла.*два ящики.*ледь проклюнулася.*на пів тону нижча й трохи довша/is,
        zh:/火柴嘶嘶响.*没出一点光.*同一包种子种两箱.*勉强冒芽.*低半个音，拖得也稍长一点/s
      };
      assert.match(display.x,science[lang]);
      assert.equal(L.game.G.lib.cnt.science,1);
    } else if(id==="c_b12"){
      const river={
        ru:/Тридцать шесть и шесть.*первый сон река текла к Порогу.*второй — от Порога.*третий — во все стороны.*седьмой.*закружилась на месте.*щиколотку.*колено.*грудь.*не больше троих и не дольше одной песни/is,
        en:/Thirty-six point six.*first sleep.*towards the Threshold.*second.*flowed away.*third.*all directions.*seventh.*spun on the spot.*ankles.*knees.*chest.*no more than three people, and no longer than one song/is,
        uk:/Тридцять шість і шість.*перший сон річка текла до Порога.*другий — від Порога.*третій — на всі боки.*сьомий.*закрутилася на місці.*щиколотку.*коліно.*груди.*не більше трьох і не довше за одну пісню/is,
        zh:/三十六点六度.*第一觉，河朝门槛流.*第二觉，它从门槛往外流.*第三觉，它同时朝四面八方流.*第七觉.*原地打转.*脚踝.*膝盖.*胸口.*最多三个人，待上一首歌就得出来/s
      };
      assert.match(display.x,river[lang]);
      assert.equal(L.game.G.lib.cnt.science,1);
    } else if(id==="c_b13"){
      const signals={
        ru:/Первое: позовите.*считая до десяти.*ближайшую стену три раза.*под счёт, а не под песню.*время называйте человека по имени.*на сорока/is,
        en:/First: call out.*count to ten.*knock three times on the nearest wall.*steady count, not to a song.*keep saying the person’s name.*forty people/is,
        uk:/Перше: покличте.*рахуючи до десяти.*тричі постукайте в найближчу стіну.*під рівний рахунок, а не під пісню.*весь час називайте її на ім’я.*на сорока/is,
        zh:/第一步，叫人.*数到十.*敲离你最近的墙三下.*按自己的数拍，不要跟着歌走.*一直叫对方的名字.*四十个人/s
      };
      assert.match(display.x,signals[lang]);
      assert.equal(L.game.G.lib.cnt.med,1);
    } else if(id==="c_b14"){
      const lore={
        ru:/Две смолы и биогель.*полынь вешать, а не пить.*чай — не лекарство.*Одна ложка.*две.*три — Хор.*глухую соль в рот не брать, только звонкую.*снимает жар.*снимает память/is,
        en:/Two portions of resin and.*biogel.*hang it up; don’t drink it.*tea isn’t medicine.*One spoonful.*two.*three is the Choir.*don’t put dull salt in your mouth.*Ringing salt only.*brings down a fever.*takes away your memory/is,
        uk:/Дві порції смоли й біогель.*полин вішати, а не пити.*чай — не ліки.*Одна ложка.*дві.*три — Хор.*глуху сіль до рота не брати, лише дзвінку.*збиває жар.*забирає пам’ять/is,
        zh:/两份树脂配上.*生物凝胶.*苦艾是挂的，不是喝的.*茶不是药.*一勺.*两勺.*三勺就是合唱团.*哑盐别入口，只用响盐.*退烧.*抹掉记忆/s
      };
      assert.match(display.x,lore[lang]);
      assert.equal(L.game.G.lib.cnt.med,1);
    } else if(id==="c_b15"){
      const cues={
        ru:/посередине пролёта.*ближе к свае.*поперечину.*по середине.*каждые шесть минут.*не ходи через звенящую траву.*Спокойное сердце.*испуганное — добычей/is,
        en:/halfway between two stilts.*closer to a stilt.*crossbar.*Keep to the middle.*every six minutes.*stay off the ringing grass.*calm heart.*frightened one means prey/is,
        uk:/посередині прольоту.*ближче до палі.*поперечину.*Іди посередині.*кожні шість хвилин.*не йди дзвінкою травою.*Спокійне серце.*налякане — здобиччю/is,
        zh:/两根桩中间.*往桩边落.*踩横档.*走中间.*每六分钟.*别踩响草.*跳得稳.*就是猎物/s
      };
      assert.match(display.x,cues[lang]);
      assert.equal(L.game.G.lib.cnt.acoustic,1);
    } else if(id==="c_b16"){
      const echoes={
        ru:/коротко и высоко.*длинный и низкий.*глуше и позже.*не отвечает вовсе.*пятьдесят.*сто.*на полтона ниже и чуть дольше/is,
        en:/short, high answer.*long and low.*more faintly and later.*doesn’t answer at all.*fifty paces.*hundred paces.*a semitone lower and a little longer/is,
        uk:/коротко й високо.*довгий і низький.*глухіше й пізніше.*не відповідає зовсім.*п’ятдесят.*сто.*на пів тону нижчим і трохи довшим/is,
        zh:/又短又高.*又长又低.*回得闷，也回得晚.*根本不回话.*五十步.*一百步.*低半个音，还稍长一点/s
      };
      assert.match(display.x,echoes[lang]);
      assert.equal(L.game.G.lib.cnt.acoustic,1);
    } else if(id==="c_b17"){
      const roll={
        ru:/сорок пар.*Песня у печи.*Перекличка.*Тридцать семь — и тишина.*Тридцать восемь.*Тридцать девять.*Сорок.*Колыбельная для сома.*пойте вразнобой/is,
        en:/forty pairs of boots.*Song by the Stove.*Roll Call.*Thirty-seven. Not a sound.*Thirty-eight.*Thirty-nine.*Forty.*Lullaby for the Catfish.*don’t sing in unison/is,
        uk:/сорок пар.*Пісня біля печі.*Перекличка.*Тридцять сім — ніде ні звука.*Тридцять вісім.*Тридцять дев’ять.*Сорок.*Колискова для сома.*співайте не в лад/is,
        zh:/四十双靴.*炉边歌.*点名.*三十七，没动静.*三十八.*三十九.*四十.*给鲶鱼的摇篮曲.*别唱得太齐/s
      };
      assert.match(display.x,roll[lang]);
      assert.equal(L.game.G.lib.cnt.songs,1);
    } else if(id==="c_b18"){
      const rhythms={
        ru:/Кружка.*Олегу.*Стена.*Я замёрзла.*Без слов.*шаг — пауза — шаг, шаг — пауза.*наоборот. Починились/is,
        en:/The Mug.*For Oleg.*The Wall.*I’m Cold.*Without Words.*step, pause, step, step, pause.*the opposite. We’d fixed ourselves/is,
        uk:/Кухоль.*Олегові.*Стіна.*Я змерзла.*Без слів.*крок — пауза — крок, крок — пауза.*навпаки. Полагодилися/is,
        zh:/杯子.*给奥列格.*墙.*我冷.*没有词.*一步，停，一步、一步，停.*正相反。我们把自己修好了/s
      };
      assert.match(display.x,rhythms[lang]);
      assert.equal(L.game.G.lib.cnt.songs,1);
    } else if(id==="c_b19"){
      // Physical brass letters are unchanged, including Ы and the final Я.
      const sequence=body=>body.match(/(?:^|\n\n|(?:\. |。))([А-Я])\s*(?:—|\(|（)/gu)?.map(m=>m.match(/[А-Я]/u)[0]).join("");
      assert.equal(sequence(L.i18n.text(book.x)),"АБВГДЕЖЗИКМНОПРСТУХШЩЫЭЯ");
      const counts={
        ru:/больше троих.*Домов сорок.*Одеял сорок одно.*Двое улыбнулись/s,
        en:/No more than three.*Forty houses.*Forty-one blankets.*Two smiled/s,
        uk:/не більше трьох.*Домів сорок.*Ковдр сорок одна.*двоє всміхнулися/s,
        zh:/最多三个人.*四十栋.*四十一条.*两个人笑了/s
      };
      assert.match(display.x,counts[lang]);
      assert.equal(L.game.G.lib.cnt.children,1);
    } else if(["c_b20","c_b21","c_b22","c_b23","c_b24"].includes(id)){
      const cues={
        c_b20:{
          ru:/куда поют.*бумажный и прохладный.*мёрзли ноги.*тихо-тихо.*два солнца/s,
          en:/direction people sing.*paper and felt cool.*feet were cold.*ever so softly.*two suns/s,
          uk:/куди співають.*паперовий і прохолодний.*мерзли ноги.*тихо-тихо.*два сонця/s,
          zh:/歌往哪儿唱.*纸做的，凉凉的.*脚却冷冰冰的.*怕吵醒她.*两个太阳/s
        },
        c_b21:{
          ru:/одной ноте.*глаз.*не было.*«Я».*на трёх.*подчеркнула.*два раза/s,
          en:/same note.*eyes she didn’t have.*‘I.’.*three notes instead of one.*underlined.*twice/s,
          uk:/одній ноті.*очі, яких у неї не було.*«Я».*а на трьох.*двічі підкреслила/s,
          zh:/同一个音.*根本没有的眼睛.*“我。”.*三个音.*两道线/s
        },
        c_b22:{
          ru:/по одному.*на один вдох.*сорок человек.*одну песню.*На один вдох.*«Я»/s,
          en:/one at a time.*for one breath.*forty people.*one song.*For one breath.*‘I.’/s,
          uk:/по одному.*на один вдих.*сорок людей.*одну пісню.*На один вдих.*«Я»/s,
          zh:/一次放一个人.*一口气的工夫.*四十个人.*同一首歌.*一口气的工夫.*“我。”/s
        },
        c_b24:{
          ru:/Я здесь.*Мы.*Мне страшно.*Нам тепло.*сорок уст.*Я — Варя.*Я — Седых.*Я — здесь.*сорок раз.*Сорок первый/s,
          en:/I’m here.*We.*I’m scared.*We’re warm.*forty mouths.*I’m Varya.*I’m Sedykh.*I’m here.*forty times.*forty-first/s,
          uk:/Я тут.*Ми.*Мені страшно.*Нам тепло.*сорок уст.*Я — Варя.*Я — Сєдих.*Я — тут.*сорок разів.*сорок перший/s,
          zh:/我在这里.*我们.*我害怕.*我们很暖.*四十张嘴.*我是瓦莉娅.*我是谢德赫.*我在这里.*四十次.*第四十一次/s
        },
        c_b23:{
          ru:/Двумя ровными ударами.*раз — «я дома».*два — «спокойного сна».*короткий и длинный — «как ты\?».*три коротких — «у меня пирог».*короткий и длинный/s,
          en:/Two even, quiet knocks.*One knock from Zina meant ‘I’m home’.*Two meant ‘sleep well’.*one short and one long meant ‘how are you\?’.*three short knocks meant ‘I’ve got pie’.*one short knock and one long/s,
          uk:/Двома рівними, негучними ударами.*раз — «я вдома».*два — «спокійного сну».*короткий і довгий — «як ти\?».*три короткі — «у мене пиріг».*короткий і довгий/s,
          zh:/轻轻的两声.*敲一下，意思是“我在家”。.*敲两下，意思是“睡个好觉”。.*一短一长是“你好吗？”.*三下短的是“我有馅饼”.*一短一长/s
        }
      };
      assert.match(display.x,cues[id][lang]);
      assert.equal(L.game.G.lib.cnt[book.cat],1);
    } else if(id==="i_b01"){
      const bees={
        ru:/сорок семь.*тянет «ля».*полная пчела звенит на полтона ниже.*высоко.*на два оборота меньше.*тысячу шагов.*сорок седьмом/s,
        en:/forty-seven.*holds an A.*full bee rings a semitone lower.*rings high.*two turns short.*thousand paces.*forty-seventh/s,
        uk:/сорок сім.*тягне «ля».*Повна дзвенить на пів тону нижче.*високо.*на два оберти менше.*тисячу кроків.*сорок сьомому/s,
        zh:/四十七个蜂箱.*A 音.*满载的低半音.*空着的音又高.*差两圈.*一千步.*第四十七号/s
      };
      assert.match(display.x,bees[lang]);
      assert.equal(L.game.G.lib.cnt.nature,1);
    } else if(id==="i_b02"){
      const moss={
        ru:/сорока горшках.*за месяц выросли вдвое.*Через неделю.*трёх видов.*Шепчущий.*Гудящий.*Помнящий.*нельзя топтать в обуви.*после первого звона.*после второго/s,
        en:/forty pots.*doubled in a month.*In a week.*three kinds.*Whispering moss.*Humming moss.*Memory moss.*in shoes.*after the first ring.*After the second/s,
        uk:/сорока горщиках.*за місяць розрісся вдвічі.*За тиждень.*трьох видів.*Шепітний.*Гудливий.*Мох, що пам’ятає.*у взутті не ходити.*після першого дзвону.*Після другого/s,
        zh:/四十盆.*一个月就长了一倍.*过了一星期.*有三种.*低语苔.*嗡鸣苔.*记忆苔.*不要穿鞋踩.*第一声.*第二声/s
      };
      assert.match(display.x,moss[lang]);
      assert.equal(L.game.G.lib.cnt.nature,1);
    } else if(id==="i_b03"){
      const kitchen={
        ru:/спелое яблоко.*глухо, неспелое — звонко.*три колыбельные.*кожица.*шипеть.*две горсти.*снизу затрещит.*ногтем.*перестаёт шуметь.*петь ровно/s,
        en:/ripe apple answers with a dull sound; an unripe one rings.*three lullabies.*skin begins to hiss.*two handfuls.*crackles underneath.*fingernail.*stops making a racket.*sing steadily/s,
        uk:/стигле.*глухо, нестигле — дзвінко.*три колискові.*шкірка тихенько засичить.*дві жмені.*знизу затріщить.*нігтем.*перестає шуміти.*рівно співати/s,
        zh:/熟的声音闷，生的声音脆.*三首摇篮曲.*果皮轻轻嘶嘶响.*两把面粉.*底下噼啪一响.*指甲.*锅不再闹哄哄.*稳稳地唱/s
      };
      assert.match(display.x,kitchen[lang]);
      assert.equal(L.game.G.lib.cnt.cook,1);
    } else if (id==="i_b04") {
      assert.match(display.x,{
        ru:/поливать и подрезать.*не снимать.*тёплыми.*Пузыри не прокалывать.*выше сердца.*не отвечает, но дышит.*на бок.*не дышит.*фальшиво/s,
        en:/water and prune.*leave the cloth in place.*warm.*Don’t burst.*above the heart.*don’t answer but they’re breathing.*their side.*aren’t breathing.*out of tune/s,
        uk:/поливала й підрізала.*не знімати.*теплими.*Пухирі не проколювати.*вище серця.*не відповідає, але дихає.*на бік.*не дихає.*фальшивлю/s,
        zh:/浇水、修枝.*不要揭掉.*暖的.*别挑破水泡.*比心脏高.*没反应，但还有呼吸.*侧卧.*没有呼吸.*跑调/s
      }[lang]);
      assert.equal(L.game.G.lib.cnt.med,1);
    } else if (id==="i_b05") {
      assert.match(display.x,{
        ru:/мёд — не на раны.*чуть вперёд, а не назад.*Пять колыбельных.*ребёнок.*четыре.*взрослый.*десять или пятнадцать.*не ковырять.*сильнее, а не слабее.*Младенцам мёд не давать вовсе.*пол поднимается.*терпение/s,
        en:/never for wounds.*forwards, not back.*Five lullabies.*child.*four.*grown-up.*ten or fifteen minutes.*don’t dig.*more instead of less.*No honey at all for babies.*floor coming up.*patience/s,
        uk:/не на рани.*вперед, а не назад.*П’ять колискових.*дитина.*чотири.*дорослий.*десять чи п’ятнадцять.*не колупати.*дужче, а не менше.*Немовлятам меду не давати зовсім.*підлога піднімається.*терпіння/s,
        zh:/别往伤口上抹.*往前倾.*别往后仰.*孩子唱.*五首.*大人唱.*四首.*十到十五分钟.*别抠.*反倒更疼.*婴儿一点蜂蜜也不能给.*地板升起来.*耐心/s
      }[lang]);
      assert.equal(L.game.G.lib.cnt.med,1);
    } else if (id==="i_b06") {
      const knocks={
        ru:/Три коротких, три длинных, три коротких/g,
        en:/Three short, three long, three short/g,
        uk:/Три короткі, три довгі, три короткі/g,
        zh:/三短、三长、三短/g
      };
      assert.equal([...display.x.matchAll(knocks[lang])].length,2);
      assert.match(display.x,{ru:/через сорок одну секунду/,en:/in forty-one seconds/,uk:/за сорок одну секунду/,zh:/四十一秒/}[lang]);
    } else if (id==="i_b07") {
      assert.match(display.x,{
        ru:/двадцати трёх сорока.*песня идёт вниз.*на высокой ноте.*котёл начинает подпевать.*сорок банок.*пятеро.*На тысяче/s,
        en:/23:40.*tune goes down.*high note.*starts to sing along.*forty tins.*five of us.*At a thousand/s,
        uk:/23:40.*мелодія йде вниз.*високій ноті.*казан починає підспівувати.*сорок бляшанок.*п’ятеро.*На тисячі/s,
        zh:/23点40分.*调子往下走.*高音一响.*锅开口跟着唱.*四十罐.*挤了五个.*数到一千/s
      }[lang]);
    } else if (id==="i_b08") {
      assert.match(display.x,{
        ru:/двадцати трёх сорока.*пятнадцати лет.*двадцать ноль-ноль.*на один больше.*седьмые сутки.*одиннадцать.*Двое.*сорок первый.*стук.*три дня или три года.*пёс, вторым — Коля/s,
        en:/23:40.*fifteen.*20:00.*One more answer.*seventh day.*Eleven more.*Two left early.*forty-first.*Knocking.*three days or three years.*dog ran across first.*Kolya went second/s,
        uk:/23:40.*п’ятнадцятирічний.*20:00.*на один більше.*сьому добу.*одинадцятеро.*Двоє.*сорок перший.*стукіт.*три дні або три роки.*пес, другим Коля/s,
        zh:/23点40分.*十五岁.*20点整.*多一个.*第七天.*十一人.*两人.*第四十一次.*敲击声.*三天，或者三年.*是狗.*第二个是科利亚/s
      }[lang]);
    } else if (id==="i_b09") {
      assert.match(display.x,{
        ru:/трёхсот сорока.*вчетверо с лишним.*пяти километров.*поделённое пополам.*туда и обратно.*Ответ на удар приходит раньше удара/s,
        en:/three hundred and forty.*more than four times.*five kilometres.*halve it.*there and back.*answer to a strike arrives before the strike/s,
        uk:/триста сорок.*більш ніж учетверо.*п’ять кілометрів.*поділи навпіл.*туди й назад.*відповідь на удар приходить раніше за удар/is,
        zh:/三百四十米.*四倍多.*五公里.*再除以二.*跑的是来回.*还没敲下去，回应已经到了/s
      }[lang]);
    } else if (id==="i_b10") {
      assert.match(display.x,{
        ru:/Чем глубже ствол, тем ниже нота.*камертон «ля».*сорок одну секунду.*октавой ниже.*сто раз/s,
        en:/deeper the borehole, the lower the note.*A tuning fork.*forty-one seconds.*an octave lower.*a hundred times/s,
        uk:/глибший стовбур, то нижча нота.*камертон «ля».*сорок одну секунду.*на октаву нижче.*сто разів/s,
        zh:/孔越深，音越低.*A 音音叉.*四十一秒.*低一个八度.*一百次/s
      }[lang]);
    } else if (id==="i_b11") {
      assert.match(display.x,{
        ru:/четырёх минут.*сорок лет.*две секунды.*сто двадцать раз.*двадцать три сорок.*Пыль молчит.*шестьдесят два.*но не память/s,
        en:/four minutes.*forty years.*two seconds.*hundred and twenty times.*23:40.*Dust keeps quiet.*sixty-two.*but not memory/s,
        uk:/чотирьох хвилин.*сорок років.*дві секунди.*сто двадцять разів.*23:40.*Пил мовчить.*шістдесят два.*але не пам’ять/s,
        zh:/四分钟.*四十年.*约两秒.*一百二十个来回.*23点40分.*灰不出声.*六十二.*却留不住记忆/s
      }[lang]);
    } else if (id==="i_b12") {
      assert.match(display.x,{
        ru:/Заглушку.*не было выключателя.*Дыра и дверь.*Сорок лет.*Это была не рана/s,
        en:/Stopper.*have no switch.*A hole and a door.*forty years.*It wasn’t a wound/s,
        uk:/Заглушку.*не було вимикача.*Діра й двері.*сорок років.*Це була не рана/s,
        zh:/封堵器.*没有开关.*洞和门.*四十年.*那不是伤口/s
      }[lang]);
    } else if (id==="i_b13") {
      assert.match(display.x,{
        ru:/ячейки номер один.*тихо щёлкало.*первую ночь.*не к свету, а к песне.*за сутки на ладонь.*два низа.*Колыбель.*не годы, а песни.*ровно.*тревожно/s,
        en:/compartment number one.*clicked softly.*first night.*song instead of the light.*palm’s breadth a day.*two downs.*Cradle.*songs, not years.*steady.*uneasy/s,
        uk:/комірки номер один.*тихенько клацала.*першу ніч.*не до світла, а до пісні.*на долоню за добу.*два низи.*Колиску.*не роки, а пісні.*рівно.*тривожно/s,
        zh:/特别储格一号.*轻轻咔哒.*第一夜.*不是光，是歌.*一天挪一掌宽.*两个下面.*摇篮.*不是年，是歌.*声稳.*声就不安了/s
      }[lang]);
    } else if (id==="i_b14") {
      assert.match(display.x,{
        ru:/Смена А.*голосом реки.*Учитель.*не вернулся.*Ухо.*садовником.*Омегу.*сторожем.*второй голос не опаздывает.*мимо Смены А, мимо учителя, мимо уха, мимо Омеги и мимо меня/s,
        en:/Shift A.*voice of the river.*teacher.*never came back.*Ear.*gardener.*Omega.*guard.*second voice isn’t late.*Shift A, my teacher, the Ear, Omega and me/s,
        uk:/Зміна А.*голосом річки.*Учитель.*не повернувся.*Вухо.*садівником.*Омегу.*сторожем.*другий голос не запізнюється.*повз зміну А, повз учителя, повз Вухо, повз Омегу й повз мене/s,
        zh:/甲班.*河的声音.*老师.*再没回来.*耳朵.*园丁.*欧米伽.*门槛.*第二声部没有来晚.*甲班、老师、那只耳朵、欧米伽，还有我/s
      }[lang]);
    } else if (id==="i_b15") {
      assert.match(display.x,{
        ru:/где звенит — там пол, где шепчет — туда не надо.*дольше минуты.*подходить вдвоём/s,
        en:/where it rings, there’s a floor.*Where it whispers, don’t go.*more than one minute.*going there in pairs/s,
        uk:/де дзвенить, там підлога; де шепоче, туди не треба.*довше хвилини.*підходити вдвох/s,
        zh:/清脆的响声，哪儿就有地板.*只有低语，就别往哪儿去.*超过一分钟.*两个人结伴/s
      }[lang]);
    } else if (id==="i_b16") {
      assert.match(display.x,{
        ru:/к Камню.*к Машине.*к Дереву.*наполовину.*сорок человек, собака и мальчишка.*настил звенит/s,
        en:/to Stone.*to Machine.*to Tree.*half hear.*forty people, a dog and a boy.*walkway ringing/s,
        uk:/до Каменя.*до Машини.*до Дерева.*наполовину.*сорок людей, собака й хлопчина.*настил дзвенить/s,
        zh:/石头跟前.*机器跟前.*树跟前.*听得见你一半.*四十个人、一条狗、一个男孩.*栈道响/s
      }[lang]);
    } else if (id==="i_b17") {
      assert.match(display.x,{
        ru:/Первый куплет, вечерний.*Второй, утренний.*Третий поёт только сама река.*Четвёртого куплета нет.*второй — ниже.*Три — покороче, три — дольше, и снова.*Раз — канат, два — шаг, три — вдох, четыре/s,
        en:/first verse, the evening one.*morning verse.*Only the river sings the third.*no fourth verse.*second lower.*Three short, three long, then short three more.*One, the rope; two, a step; three, breathe in; four/s,
        uk:/Перший куплет, вечірній.*Другий, ранковий.*Третій співає тільки сама річка.*Четвертого куплету немає.*другий нижчий.*Три короткі, три довгі й коротких ще три.*Раз — канат, два — крок, три — вдих, чотири/s,
        zh:/第一段是傍晚唱的.*第二段是清早唱的.*第三段只有河自己唱.*没有第四段.*第二声部低一些.*三短、三长、又三短.*一是绳，二是步，三吸气，四/s
      }[lang]);
    } else if(id==="i_b18"){
      assert.match(display.x,{
        ru:/на одном дыхании.*Неделю.*двадцать шесть имён.*ре минором/s,
        en:/in one breath.*A week.*twenty-six names.*D minor/s,
        uk:/на одному подиху.*Тиждень.*двадцять шість імен.*ре мінором/s,
        zh:/一口气.*一星期.*二十六个名字.*D 小调/s
      }[lang]);
    } else if(id==="i_b19"){
      assert.match(display.x,{
        ru:/сорок голосов и собачий лай.*три удара на строчку.*а ты своя.*а ты свой.*Обратно, милый, не вожу/s,
        en:/forty voices and a dog barking.*three knocks to a line.*my girl.*my boy.*I don’t ferry back/s,
        uk:/сорок голосів і собачий гавкіт.*три удари на рядок.*а ти своя.*а ти свій.*Назад, мій любий, не вожу/s,
        zh:/四十个声音，还有狗叫.*每行敲三下.*姑娘.*小伙子.*不渡回头客/s
      }[lang]);
    } else if(id==="i_b20"){
      assert.match(display.x,{
        ru:/размером с яблоко.*через сутки, чужим голосом.*Тихий шаг не оседает.*полную горсть.*во второй — ничего/s,
        en:/the size of an apple.*a day later in somebody else’s voice.*A quiet step doesn’t settle.*whole handful.*second time, nothing/s,
        uk:/завбільшки з яблуко.*за добу повертається чужим голосом.*Тихий крок не осідає.*повну жменю.*другого — нічого/s,
        zh:/苹果大小.*一天后用别人的嗓音回来.*轻轻的脚步什么也不留下.*满满一把.*一团也没有/s
      }[lang]);
    } else if(id==="i_b21"){
      assert.match(display.x,{
        ru:/трёхсот песен, ребёнку — двухсот.*мох запоминает шаги.*на втором куплете.*одну песню, две, не больше.*Тиша/s,
        en:/three hundred songs.*two hundred for a child.*moss remembers footsteps.*second verse.*One song, two at most.*Tisha/s,
        uk:/трьохсот пісень, дитині — двохсот.*мох запам’ятовує кроки.*на другому куплеті.*одну пісню, дві, не більше.*Тіша/s,
        zh:/大人三百首.*小孩两百首.*苔藓会记住脚步声.*唱到第二段.*一首歌，两首顶多.*季沙/s
      }[lang]);
    } else if(id==="i_b22"){
      assert.match(display.x,{
        ru:/иногда течёт вверх.*гладкая и звенит.*мох помнит ожоги.*ровная нота.*дребезг.*тишина.*два оборота меньше.*Прежде чем чинить — выключите/s,
        en:/flows uphill.*smooth and rings.*Moss remembers burns.*steady note.*rattle.*silence.*two turns short.*Before you mend anything, switch it off/s,
        uk:/іноді тече вгору.*гладеньке й дзвенить.*мох пам’ятає опіки.*рівна нота.*деренчить.*тихо.*два оберти менше.*Перш ніж лагодити, вимкніть/s,
        zh:/有时往上流.*光滑.*清脆的响声.*苔藓记得烫伤.*音稳.*发颤.*没声.*少拧两圈.*动手修之前先关掉/s
      }[lang]);
    } else if(id==="o_b01"){
      assert.match(display.x,{
        ru:/пятого июня.*третьем перроне.*опоздал на шесть часов.*Сорок коротких глав — сорок встреч.*глава сороковая.*Глава первая.*минута в минуту.*поезд опоздал на шесть часов.*пусть поезд опоздает/s,
        en:/fifth of June.*platform three.*six hours late.*Forty short chapters, forty meetings.*chapter forty.*Chapter one.*to the minute.*six hours late.*Let the train be late/s,
        uk:/п’ятого червня.*третьому пероні.*запізнився на шість годин.*Сорок коротких розділів — сорок зустрічей.*із сорокового розділу.*Перший розділ.*хвилина в хвилину.*шість годин.*хай потяг запізниться/s,
        zh:/六月五日.*三号站台.*晚点了六个小时.*四十个短章，四十次见面.*开篇就是第四十章.*第一章在全书的最后.*一分钟不差.*晚点了六个小时.*让火车晚点吧/s
      }[lang]);
      if(lang!=="ru") assert.equal(display.x.split("\n\n").slice(1).length,5);
    } else if(id==="o_b04"){
      assert.match(display.x,{
        ru:/двенадцать глав.*через год после кражи.*Часы на кухне тикают.*стружки.*две горелые спички.*Состав преступления отсутствует/s,
        en:/twelve chapters.*a year after the theft.*clock is ticking.*pine shaving.*Two burnt matches.*No grounds for a finding of guilt/s,
        uk:/дванадцять розділів.*через рік після крадіжки.*цокає годинник.*соснової стружки.*два обгорілі сірники.*Склад злочину відсутній/s,
        zh:/十二章.*失窃一年后.*钟在滴答作响.*松木刨花.*两根烧过的火柴.*不构成犯罪/s
      }[lang]);
      if(lang!=="ru") assert.equal(display.x.split("\n\n").slice(1).length,4);
    } else if(id==="o_b02"){
      assert.match(display.x,{
        ru:/сорок лет.*два звонка — вверх.*три звонка — вниз.*Гармонь в этой книге так и не заиграла.*обвела его дважды: «Два»/s,
        en:/forty years.*rang twice, up.*rang three times, down.*accordion never played.*circled it twice: ‘Two/s,
        uk:/сорок років.*два дзвінки — вгору.*три дзвінки — униз.*Гармошка в цій книзі так і не заграла.*обвела двічі: «Два»/s,
        zh:/四十年.*两声铃，往上.*三声铃，往下.*手风琴始终没响.*圈了两遍：「二/s
      }[lang]);
    } else if(id==="o_b03"){
      assert.match(display.x,{
        ru:/Агнии, которая не видит.*гравием.*«Я его вижу».*Ефима, который глохнет.*полвека.*плиты.*«Я его слышу».*Л\. Я\./s,
        en:/a blind girl.*gravel.*‘I can see it,’.*losing his hearing.*half a century.*smooth slabs.*‘I can hear it,’.*L\. Y\./s,
        uk:/Агнії, яка не бачить.*гравієм.*«Я його бачу».*Юхима, який утрачає слух.*пів століття.*плити.*«Я його чую».*Л\. Я\./s,
        zh:/失明的小姑娘阿格尼娅.*碎石.*我看见它了.*渐渐听不见.*半个世纪.*石板.*我听见它了.*L\. Y\./s
      }[lang]);
    } else if(id==="o_b15"){
      assert.match(display.x,{
        ru:/выпуклыми точками.*первый звук.*сорок лет.*первым — никогда.*читайте шёпотом.*шахматы с зеркалом/s,
        en:/raised dots.*the first sound.*forty years.*never first.*in a whisper.*chess with a mirror/s,
        uk:/опуклими крапками.*перший звук.*сорок літ.*першим — ніколи.*читайте пошепки.*в шахи з дзеркалом/s,
        zh:/凸点.*第一个声音.*四十年.*从不先开口.*请轻声念.*跟镜子下国际象棋/s
      }[lang]);
    } else if(id==="o_b05"){
      assert.match(display.x,{
        ru:/пачек было пять.*годовое жалованье.*шаги были в тапочках.*и все сухие.*отставали на десять минут.*пять минут ходу.*радиоприёмника.*Подозреваемый рыжий/s,
        en:/there were five bundles.*year’s wages.*someone in slippers.*all dry.*ten minutes slow.*five-minute walk.*waits for the time signal.*Suspect ginger/s,
        uk:/пачок було п’ять.*річна платня.*ішли в капцях.*і всі сухі.*відставав на десять хвилин.*п’ять хвилин пішки.*сигналу точного часу.*Підозрюваний рудий/s,
        zh:/五捆钞票.*一年的工资.*穿着拖鞋.*一双也没湿.*慢了十分钟.*要五分钟.*等电台报时.*嫌疑人一身橘毛/s
      }[lang]);
      assert.equal((display.x.match({ru:/Ответ:/g,en:/Answer:/g,uk:/Відповідь:/g,zh:/答案：/g}[lang])||[]).length,4);
    } else if(id==="o_b06"){
      // The mirror reverses seven semantic units, not the words inside them.
      const units={"ru":["Мы — последние","и неправда, что","нас кто-то услышит","Я твёрдо знаю","здесь ничего не растёт","и глупо думать, что","однажды наступит утро"],"en":["We are the last","and it isn’t true that","someone will hear us","I know for certain","nothing grows here","and it’s foolish to think that","one day morning will come"],"uk":["Ми — останні","і неправда, що","нас хтось почує","Я точно знаю","тут нічого не росте","і нерозумно думати, що","колись настане ранок"],"zh":["我们是最后一批人","谁说","会有人听见我们","我心里清楚","这里什么都长不出来","别傻到以为","总有一天会天亮"]};
      const normalize=s=>s.toLowerCase().replace(/[\p{P}\s]/gu,"");
      const paragraphs=L.i18n.text(book.x).split("\n\n");
      assert.ok(normalize(paragraphs[0]).includes(normalize(units[lang].join(""))));
      assert.ok(normalize(paragraphs[1]).includes(normalize(units[lang].slice().reverse().join(""))));
      const details={
        ru:/в ноябре.*в марте.*помидоры.*жёлтый цветок.*гудок.*генератор.*большая пчела/s,
        en:/in November.*in March.*tomatoes.*yellow flower.*whistle.*generator.*great bee/s,
        uk:/в листопаді.*в березні.*помідори.*жовту квітку.*гудок.*генератор.*велика бджола/s,
        zh:/十一月.*三月.*番茄.*黄花.*鸣笛.*发电机.*大蜜蜂/s
      };
      assert.match(display.x,details[lang]);
    } else if(id==="o_b07"){
      assert.match(display.x,{
        ru:/кукушкой.*чайника.*залаяла собака.*даже колодец ответил.*«Котёнок, который потерял мяу».*нашло другого/s,
        en:/cuckoo clock.*kettle.*dog barked.*even the well answered.*The Kitten That Lost Its Meow.*finds a different one/s,
        uk:/годинника із зозулею.*чайника.*загавкав пес.*криниця відгукнулася.*«Кошеня, яке загубило няв».*знайшло інше/s,
        zh:/布谷钟.*水壶.*狗一叫.*连井也应了一声.*《弄丢了喵的小猫》.*找到另一只/s
      }[lang]);
    } else if(id==="o_b08"){
      assert.match(display.x,{
        ru:/Первым просыпается будильник.*Даша трёт.*лампа.*кран.*чайник.*кукушка.*кот на печке.*Не криком. Песней.*тихонько.*обнявшись.*закрытыми глазами/s,
        en:/alarm clock wakes up first.*Dasha rubs.*lamp.*tap.*kettle.*cuckoo.*cat on the stove.*Don’t shout. Sing.*soft, lilting.*each other’s arms.*eyes shut/s,
        uk:/Першим прокидається будильник.*Даша тре.*лампа.*кран.*чайник.*зозуля.*кіт на печі.*Не криком. Піснею.*тихесенько.*обійнявшись.*заплющеними очима/s,
        zh:/第一个醒来的是闹钟.*达莎揉揉.*灯醒了.*水龙头醒了.*水壶醒了.*布谷鸟.*炉子上的猫.*别喊。唱首歌.*轻轻地.*抱在一起.*闭着眼睛/s
      }[lang]);
    } else if(id==="o_b09"){
      assert.match(display.x,{
        ru:/сначала смех.*утром она свежая.*вечером в столовой тоже гречка.*считать ковром.*три часа.*тапочки.*наверх или вниз.*отдел закроют.*развернуть.*пополам.*предисловие.*сначала смеёшься/s,
        en:/First the laughter.*morning it’s fresh.*buckwheat in the evening too.*classify as a rug.*three hours.*slippers.*up or down.*close our department.*unfold.*in half.*foreword.*First you laugh/s,
        uk:/Спершу сміх.*вранці вона свіжа.*ввечері в їдальні теж гречка.*вважати килимом.*три години.*капці.*угору чи вниз.*відділ закриють.*розгорнути.*навпіл.*передмова.*Спочатку смієшся/s,
        zh:/先是笑声.*早上那顿是新做的.*晚上食堂也吃荞麦粥.*按地毯处理.*三小时.*拖鞋.*上楼还是下楼.*部门就得关门.*展开.*对折.*前言.*先笑/s
      }[lang]);
    } else if(id==="o_b10"){
      assert.match(display.x,{
        ru:/Тридцать лет.*не выдавал.*двести сорок штук.*двести сорок одна.*сорок пар ботинок.*кота ещё раз.*два гвоздя.*Гвоздей не вернули.*звяк, шорох, звяк.*Верните хотя бы ведро.*Возьмите хотя бы ведро.*Взял/s,
        en:/thirty years.*never issued.*Two hundred and forty of them.*two hundred and forty-one.*forty pairs of boots.*cat back again.*two nails.*didn’t bring back the nails.*clink, a rustle, a clink.*bring back the bucket.*take the bucket.*I took it/s,
        uk:/Тридцять років.*не видавав.*двісті сорок штук.*двісті сорок один.*сорок пар черевиків.*кота ще раз.*два цвяхи.*Цвяхів не повернули.*дзень, шурх, дзень.*Поверніть хоча б відро.*Візьміть хоча б відро.*Узяв/s,
        zh:/三十年.*没发过.*二百四十个.*二百四十一个.*四十双靴子.*又把猫还了一遍.*两枚钉子.*钉子没还.*叮当，沙沙，叮当.*至少把桶还回来.*至少把桶拿走.*拿走了/s
      }[lang]);
    } else if(id==="o_b11"){
      assert.match(display.x,{
        ru:/секунды две.*правую педаль.*той же нотой.*целиком.*ближе к краю.*не замирать.*двенадцать тактов.*одиннадцать есть.*двенадцатого нет.*полгода.*эхо приходит раньше ноты.*Не иди.*не верь/s,
        en:/two seconds.*right pedal.*same note.*whole foot.*near the edge.*don’t freeze.*Twelve bars.*Eleven are there.*twelfth isn’t.*six months.*echo comes before the note.*Don’t follow.*never trust/s,
        uk:/зо дві секунди.*праву педаль.*тією самою нотою.*всю стопу.*ближче до краю.*не завмирати.*Дванадцять тактів.*одинадцять є.*дванадцятого немає.*пів року.*луна приходить раніше за ноту.*Не йди.*не вір/s,
        zh:/两秒钟左右.*右边的踏板.*同一个音.*整个脚掌.*贴近边缘.*别僵.*十二小节.*十一小节.*还缺第十二小节.*半年.*回声比琴音先到.*别朝最先.*别信/s
      }[lang]);
    } else if(id==="o_b12"){
      assert.match(display.x,{
        ru:/Своя, потом пострадавшего.*десять секунд.*на бок.*Не дышит.*обеими руками.*раза два в секунду.*выше раны.*сразу запиши время.*только если.*Спирта не давать.*не горячей.*два сустава.*если они целы.*Проверяй каждого.*Своих не оставляют/s,
        en:/Yours, then the casualty’s.*ten seconds.*their side.*not breathing.*both hands.*twice a second.*above the wound.*time straight away.*Only give.*No alcohol.*never hot.*above and below.*if the legs are uninjured.*Check every single one.*We don’t leave our own behind/s,
        uk:/Твоя, потім постраждалого.*Десять секунд.*на бік.*Не дихає.*обома руками.*двічі на секунду.*вище рани.*одразу запиши час.*тільки якщо.*Спиртного не давати.*не гарячою.*два суглоби.*якщо вони цілі.*Перевіряй кожного.*Своїх не залишають/s,
        zh:/先顾自己的安全.*再顾伤员.*十秒钟.*侧卧.*没有呼吸.*双手.*每秒大约两次.*伤口上方.*立刻记下时间.*只有人清醒.*别给酒喝.*水不能烫.*上下两个关节.*双腿没受伤.*每一个都要检查.*不能丢下自己人/s
      }[lang]);
    } else if(id==="o_b13"){
      assert.equal(workshopChecks,2);
      assert.match(display.x,{
        ru:/Тридцать лет.*пять вещей.*Без земли.*отключай и замыкай.*полсотни.*кошачьим усом.*одну сторону.*ночью.*на слух.*задом наперёд.*Кварц.*не громкое, а новое.*Щегол — всем.*Приём/s,
        en:/thirty years.*five things.*Without an earth.*disconnect the aerial and earth it.*Fifty turns.*cat’s whisker.*one way.*at night.*by ear.*backwards.*quartz.*new, not what’s loud.*Goldfinch to all stations.*Over/s,
        uk:/Тридцять років.*п’ять речей.*Без заземлення.*від’єднуй антену й заземлюй.*пів сотні.*котячим вусом.*один бік.*вночі.*на слух.*задом наперед.*Кварц.*не гучне, а нове.*Щиглик — усім.*Прийом/s,
        zh:/三十年.*五样东西.*不接地.*断开天线，把天线接地.*五十圈.*猫须.*一个方向.*夜里.*耳朵听.*倒着.*石英.*新声音.*金翅雀呼叫各台.*请回答/s
      }[lang]);
    } else if(id==="o_b14"){
      assert.match(display.x,{
        ru:/тридцать лет.*Осина.*Берёза.*Сосна.*Дуб.*Тростник.*близко вода.*Стеклянная лиана.*три метра.*машины слышат.*Не трогать.*корнем вверх.*восьмой.*к тёплой воде.*к настоящему они шуршат тише.*не рвите.*Полейте/s,
        en:/thirty years.*Aspen.*Birch.*Pine.*Oak.*Reed.*water is close.*Glass vine.*three metres.*machines hear.*Do not touch.*root upwards.*Leaf eight.*warm water.*more softly in the direction.*don’t pick it.*Water it/s,
        uk:/тридцять років.*Осика.*Береза.*Сосна.*Дуб.*Очерет.*близько вода.*Скляна ліана.*три метри.*машини чують.*Не чіпати.*коренем догори.*восьмий.*до теплої води.*У бік справжнього воно шурхотить тихіше.*не зривайте.*Полийте/s,
        zh:/三十年.*山杨.*桦树.*松树.*橡树.*芦苇.*水就不远了.*玻璃藤.*三米.*机器听得见.*别碰.*根朝上.*第八片.*温暖的水.*真实事物的方向，沙沙声更轻.*别摘.*浇点水/s
      }[lang]);
    } else if(id==="o_b16"){
      assert.match(display.x,{
        ru:/Я слышу закат.*В пять лет.*Шесть выпуклых точек.*сорок лет.*«тишина».*ловушка.*слушателя/s,
        en:/hear the sunset.*five.*Hello.*Six raised dots.*forty years.*silence.*trap.*attentive listener/s,
        uk:/чую, як воно сідає.*п’ять років.*Агов.*Шість опуклих крапок.*сорок років.*тиша.*пастка.*слухача/s,
        zh:/听得见日落.*五岁.*喂.*六个凸点.*四十年.*寂静.*圈套.*听我说话/s
      }[lang]);
    } else if(id==="o_b17"){
      assert.match(display.x,{
        ru:/Двадцать лет.*четыре с лишним.*под слоем — почти нет.*секунду.*семьсот пятьдесят.*две.*полтора километра.*быстрее ответ, тем ближе стена.*замирай.*не возвращается.*пока не ответят/s,
        en:/twenty years.*more than four times.*Below it they barely can.*a second.*seven hundred and fifty metres.*Two seconds.*kilometre and a half.*sooner.*closer the wall.*freeze.*never comes back.*until I get an answer/s,
        uk:/Двадцять років.*чотири з лишком.*під шаром — майже ні.*секунду.*сімсот п’ятдесят.*дві.*півтора кілометра.*швидша відповідь, то ближча стіна.*завмирай.*не повертається.*доки не дадуть відповіді/s,
        zh:/二十年.*四倍多.*下面.*几乎听不见.*一秒.*七百五十米.*两秒.*一点五公里.*越快.*越近.*一动不动.*再也没回来.*直到有回应/s
      }[lang]);
    } else if(id==="o_b18"){
      assert.match(display.x,{
        ru:/Шестой.*Роман.*Седьмой.*секунду и больше.*двух шагах.*двадцати.*с пятки на носок.*у стены.*заклёпок.*Замирайте.*Не идите на первый звук.*Дождитесь второго/s,
        en:/sixth.*Roman.*seventh.*second or more.*two paces.*twenty paces.*heel to toe.*close to the wall.*rivets.*Freeze.*Don’t follow the first sound.*Wait for the second/s,
        uk:/Шостий.*Роман.*Сьомий.*секунду й довше.*два кроки.*двадцять.*з п’яти на носок.*біля стіни.*заклепок.*Завмирайте.*Не йдіть на перший звук.*Дочекайтеся другого/s,
        zh:/第六本.*罗曼.*第七本.*一秒.*更久.*两步.*二十步.*脚跟.*脚尖.*靠墙.*铆钉.*停住别动.*别跟着第一声走.*等第二声/s
      }[lang]);
    } else if(id==="o_b19"){
      assert.match(display.x,{
        ru:/раньше, чем увидел.*третий раз.*находила стену.*Не жди.*Я всегда жду.*Пора куда, Марк.*наверх.*вниз.*не заперта.*не зашёл.*Пора куда, Марк.*без вдоха.*пора — к тебе/s,
        en:/before I saw.*third time.*finding the wall.*Don’t wait.*I always wait.*Time to go where, Mark.*ran up.*went down.*unlocked.*didn’t go in.*Time to go where, Mark.*no intake of breath.*time to go to you/s,
        uk:/раніше, ніж побачив.*втретє.*знаходила стіну.*Не чекай.*Я завжди чекаю.*Куди пора, Марку.*нагору.*униз.*не замкнені.*Не зайшов.*Куди пора, Марку.*немає вдиху.*Пора до тебе/s,
        zh:/先听见她.*才看见她.*三遍.*都是墙.*别等我.*我一直等着.*该去哪儿了，马克.*往上跑.*往下走.*门没锁.*没进去.*该去哪儿了，马克.*少了一口吸气声.*该去你身边了/s
      }[lang]);
    } else if(id==="o_b20"){
      assert.match(display.x,{
        ru:/Ветров.*Ковчег.*Отражение.*на полволны.*сорок секунд.*в обе стороны.*не в людях.*Протокол писал я.*на девятый.*Сорок секунд.*На тридцатой.*нарочно.*тише и не похож.*порядок/s,
        en:/Vetrov.*Ark.*Reflection.*half a wavelength.*forty seconds.*either way.*not with the people.*I wrote the protocol.*ninth floor.*Forty seconds.*thirtieth second.*Deliberately.*quieter one.*never sounds quite the same twice.*procedure/s,
        uk:/Вєтров.*Ковчег.*Відображення.*пів хвилі.*сорок секунд.*в обидва боки.*не в людях.*Протокол писав я.*дев’ятий поверх.*Сорок секунд.*На тридцятій.*Навмисне.*тихіший і щоразу звучить інакше.*порядок/s,
        zh:/韦特罗夫.*方舟.*镜像.*半个波长.*四十秒.*两边都能走.*错不在人.*规程是我写的.*第九层.*四十秒.*第三十秒.*故意的.*声音较轻、每次听来都不一样.*规矩/s
      }[lang]);
    } else if(id==="o_b21"){
      assert.match(display.x,{
        ru:/одним словом.*росток.*отражение.*Анна Ланская.*Не понял.*дважды.*номер семь.*Смотрите на меня.*кто тогда говорит.*Немного/s,
        en:/one word.*shoot.*reflection.*Anna Lanskaya.*didn’t understand.*twice.*Number Seven.*Look at me.*who’s speaking.*A little/s,
        uk:/одним словом.*паросток.*відображення.*Анна Ланська.*Не зрозумів.*двічі.*номер сім.*Дивіться на мене.*хто ж тоді говорить.*Трохи/s,
        zh:/一个词.*嫩芽.*倒影.*安娜·兰斯卡娅.*没听懂.*两道线.*七号分身.*看着我.*说话的到底是谁.*就一点/s
      }[lang]);
    } else if(id==="o_b22"){
      assert.match(display.x,{
        ru:/к трём.*Сверху вниз.*Котси.*Вера.*Матвей.*Я — в эфире.*Лидия.*Тихон.*Роман.*на полтона выше.*всегда вторым.*Попугаем.*не отвечать.*сразу менять место.*изнанкой.*Приём/s,
        en:/towards three.*top down.*Kotsi.*Vera.*Matvey.*I’m on the air.*Lidia.*Tikhon.*Roman.*semitone higher.*speaks second.*Parrot.*Don’t answer.*move at once.*back facing out.*Over/s,
        uk:/до третьої.*Згори вниз.*Котсі.*Віра.*Матвій.*Я в ефірі.*Лідія.*Тихон.*Роман.*пів тону вище.*завжди другим.*Папугою.*не відповідати.*одразу міняти місце.*зворотним боком назовні.*Прийом/s,
        zh:/三点.*从上往下.*科齐.*薇拉.*马特维.*我在电台.*莉季娅.*季洪.*罗曼.*高了半音.*第二个开口.*鹦鹉.*别回应.*立刻换地方.*反面朝外.*请回答/s
      }[lang]);
    } else if(id==="o_b23"){
      assert.match(display.x,{
        ru:/тридцать суток.*не в той.*через неделю.*не дольше двадцати минут.*не холодно.*не пейте кофе.*выдох будет длиннее вдоха.*дважды.*три раза.*ушёл вниз.*утро мы назначим сами/s,
        en:/thirty days.*wrong capsule.*a week.*no longer than twenty minutes.*not cold.*or drink coffee.*longer to breathe out than to breathe in.*Twice.*three times.*went down.*ourselves when morning comes/s,
        uk:/тридцять діб.*не в тій.*За тиждень.*не довше двадцяти хвилин.*не холодно.*не пийте кави.*видих буде довшим за вдих.*Двічі.*тричі.*пішов униз.*ранок ми призначимо самі/s,
        zh:/三十天.*换了一个舱.*一个星期.*别超过二十分钟.*不能冷.*别喝.*咖啡.*呼气要比吸气长.*两次.*三下.*往下走.*我们自己定/s
      }[lang]);
    } else if(id==="o_b24"){
      assert.match(display.x,{
        ru:/три.*правую руку.*Это не так.*переднее и заднее.*Левую перчатку.*левых аминокислот.*правые.*мятой.*тмином.*только гипотеза.*не всходят.*из-за свода.*меньше/s,
        en:/three.*right hand.*It doesn’t.*front and back.*left glove.*left-handed amino acids.*right-handed.*mint.*caraway.*only a hypothesis.*never sprout.*beyond the vault.*less/s,
        uk:/троє.*праву руку.*Це не так.*перед і зад.*Ліву рукавичку.*лівих амінокислот.*праві.*м’ятою.*кмином.*лише гіпотеза.*не проростає.*з-за склепіння.*менше/s,
        zh:/三个人.*右手.*其实不对.*前后.*左手手套.*左手型氨基酸.*右手型.*薄荷.*葛缕子.*只是假说.*发不了芽.*穹顶那边.*要少/s
      }[lang]);
    } else if(id==="m_b01"){
      assert.match(display.x,{
        ru:/забыли назвать адрес.*Литейную.*Склады памяти.*Палату Сторожа.*четвёртый раз.*сорок минут.*никогда ничего.*пятнышко масла.*Пустое письмо.*перечитывал.*одиночество.*долетает/s,
        en:/forgot to say the address.*Foundry.*Memory Stores.*Watchman’s Chamber.*fourth time.*Forty minutes.*never had any mail.*spot of oil.*blank letter.*read it over again.*loneliness.*gets there/s,
        uk:/забули назвати адресу.*Ливарні.*Сховищ пам’яті.*Палати Сторожа.*вчетверте.*Сорок хвилин.*ніколи нічого.*плямка мастила.*Порожній лист.*перечитував.*самотність.*долітає/s,
        zh:/忘了念地址.*铸造厂.*记忆仓库.*守卫厅.*第四回.*四十分钟.*从来没收到.*油渍.*空白的信.*重读.*孤独.*飞到/s
      }[lang]);
    } else if(id==="m_b02"){
      assert.match(display.x,{
        ru:/четыре брата.*шёпотом.*старшего, второго и себя.*Гость один.*двадцать пять процентов.*на минуту.*сорок раз.*сорок первый раз ничего не изменит.*не уходит.*не спорят.*на обороте.*вслух.*грустный конец/s,
        en:/four brothers.*whispers.*eldest, the second and himself.*One guest.*twenty-five per cent.*for a minute.*forty times.*forty-first time won’t change.*doesn’t leave.*aren’t arguing.*back of this page.*aloud.*sad ending/s,
        uk:/четверо братів.*Пошепки.*найстаршого, другого й себе.*Гість один.*двадцять п’ять відсотків.*на хвилину.*сорок разів.*сорок перший раз нічого не змінить.*не йде.*не сперечаються.*на звороті.*вголос.*сумний кінець/s,
        zh:/兄弟四个.*压低了嗓门.*老大、老二和自己.*客人一位.*百分之二十五.*一分钟.*四十遍.*第四十一遍也不会.*却没走.*没吵嘴.*背面.*念出声来.*结局再伤心/s
      }[lang]);
    } else if(id==="m_b03"){
      assert.match(display.x,{
        ru:/сорок два варианта.*триста динамиков шепчут триста снов.*третьего разряда.*Будить запрещено.*спящая хочет проснуться.*чуть тише.*не просыпаясь.*соседнем ряду.*сорок процентов.*сорок процентов/s,
        en:/forty-two versions.*three hundred speakers whisper three hundred dreams.*grade three.*Waking sleepers is forbidden.*Does the sleeper want to wake up.*turned down.*without waking up.*next row.*forty per cent.*forty per cent/s,
        uk:/сорок два варіанти.*триста динаміків шепочуть триста снів.*третього розряду.*Будити заборонено.*спляча хоче прокинутися.*трохи тихіше.*не прокидаючись.*сусідньому ряду.*сорок відсотків.*сорок відсотків/s,
        zh:/四十二个版本.*三百个扬声器低声讲着三百个梦.*三级维修工.*禁止唤醒.*自己想醒吗.*调低了一点点.*没有醒.*旁边那一排.*百分之四十.*百分之四十/s
      }[lang]);
    } else if(id==="m_b04"){
      assert.match(display.x,{
        ru:/четвёртой минуте.*номер шесть.*с микрофонами.*с лампочкой.*двенадцать.*вдоль стены.*Ты звенишь.*не споткнулся.*до самой площади.*остановитесь и послушайте.*Идите на звон/s,
        en:/fourth minute.*number six.*with microphones.*light bulb.*twelve.*along the wall.*hear you ringing.*without stumbling once.*to the square.*stop and listen.*Follow that sound/s,
        uk:/четвертій хвилині.*номер шість.*з мікрофонами.*з лампочкою.*дванадцяту.*понад стіною.*Ти дзвениш.*не спіткнувся.*до самої площі.*зупиніться й послухайте.*Ідіть на дзвін/s,
        zh:/第四分钟.*六号.*麦克风.*灯泡.*十二下.*贴着墙.*细细的鸣响.*一次也没绊着.*送到广场.*停下来听一听.*循着那声音走/s
      }[lang]);
    } else if(id==="m_b05"){
      assert.match(display.x,{
        ru:/двести сорок кружек.*двумя руками.*какао.*валерьянки.*Лучшей маме.*мама.*ни один человек.*варежки.*горсть речного песка.*никогда не видела.*Ждать.*ещё не началась/s,
        en:/two hundred and forty mugs.*both hands.*cocoa.*valerian.*World’s Best Mum.*Mum.*no human.*mittens.*handful of river sand.*never seen.*Waiting.*hasn’t started yet/s,
        uk:/двісті сорок кухлів.*обома руками.*какао.*валер’янки.*Найкращій мамі.*мама.*жодна людина.*рукавиці.*жменю річкового піску.*ніколи не бачив.*Чекати.*ще не почалася/s,
        zh:/二百四十只杯子.*两只手.*可可.*缬草.*最好的妈妈.*妈妈.*从来没有人.*连指手套.*一把河沙.*从没见过.*等待.*还没开始/s
      }[lang]);
    } else if(id==="m_b06"){
      assert.match(display.x,{
        ru:/чуть позже и чуть ниже.*за одну ночь.*дождь.*шаги.*первый.*не люблю.*второй.*по самые окна.*третий.*дыхание.*чуть позже и чуть ниже.*уже двое.*допишите четвёртый.*окно номер четыре.*закрыто на учёт.*бумагу выдают/s,
        en:/a little later and a little lower.*single night.*rain.*footsteps.*Ending one.*don’t like it.*Ending two.*up to the windows.*Ending three.*breathing.*a little later and a little lower.*two of them.*write a fourth.*window number four.*closed for stocktaking.*give out paper/s,
        uk:/трохи пізніше й трохи нижче.*за одну ніч.*дощ.*кроки.*перша.*не люблю.*друга.*по самі вікна.*третя.*подих.*трохи пізніше й трохи нижче.*уже двоє.*допишіть четверту.*віконце номер чотири.*зачинене на переоблік.*папір видають/s,
        zh:/稍晚一点，音调稍低一点.*一夜之间.*雨.*脚步声.*第一个结局.*不喜欢.*第二个结局.*涨到窗户.*第三个结局.*呼吸声.*稍晚一点，音调稍低一点.*两个在听.*添上第四个.*四号窗口.*窗口关着.*纸照发/s
      }[lang]);
    } else if(id==="m_b07"){
      assert.match(display.x,{
        ru:/первая.*третья.*щелчок, шелест, короткий звонок.*дважды.*пятая.*вместе с ним.*никогда.*восьмая.*четыре процента быстрее.*одиннадцатая.*круг.*последняя.*вне очереди.*Пометка ОКО/s,
        en:/One.*Three.*click, a rustle, a short ring.*twice.*Five.*takes him along.*Cleaners never.*Eight.*four per cent faster.*Eleven.*circle.*Final article.*without queuing.*Note from EYE/s,
        uk:/перша.*третя.*Клацання, шелест, короткий дзвінок.*двічі.*п’ята.*разом із ним.*ніколи.*восьма.*чотири відсотки швидше.*одинадцята.*коло.*остання.*поза чергою.*Примітка ОКА/s,
        zh:/第一条.*第三条.*咔哒.*沙沙.*叮一声.*两遍.*第五条.*一起优先.*从不优先.*第八条.*快百分之四.*第十一条.*圈.*最后一条.*免排队.*监控之眼/s
      }[lang]);
    } else if(id==="m_b08"){
      assert.match(display.x,{
        ru:/откачивает.*впереди.*нагнетает.*сзади.*до щелчка.*адрес.*пояском вперёд.*Не толкать.*свист.*выше.*под уклон.*стук.*до сорока.*диспетчеру номер трубы.*одной ноте.*ремонтника.*Кота.*не доставать.*Один поясок.*Два.*Три.*не быстрее.*громче.*три смены.*Колыбель.*с песком/s,
        en:/draws air out ahead.*forces it in behind.*until it clicks.*address.*felt belt first.*Don’t push.*whistle rises in pitch.*downhill.*thud.*count to forty.*dispatcher the tube number.*single note.*repairman.*Do not take the cat.*One belt.*Two.*Three.*usual speed.*louder.*three shifts.*Cradle.*with sand/s,
        uk:/відкачує.*перед капсулою.*нагнітає.*позаду.*до клацання.*адресу.*паском уперед.*Не штовхайте.*свист стає вищим.*під ухил.*стукіт.*до сорока.*диспетчерові номер труби.*одній ноті.*ремонтника.*Не діставайте кота.*Один пасок.*Два.*Три.*не швидше.*гучніше.*три зміни.*Колиски.*з піском/s,
        zh:/前方抽走空气.*后方打进空气.*咔哒.*地址.*毡带.*先放进去.*别推.*哨音越来越高.*往下滑.*咚.*数到四十.*管道编号报给调度员.*同一个音.*维修工.*别把猫.*一道环带.*两道.*三道.*一样快.*更响.*三个班次.*摇篮.*沙子/s
      }[lang]);
    } else if(id==="m_b09"){
      assert.match(display.x,{
        ru:/до того.*глухой звук — масло.*звонкий — воздух.*булькающий — вода.*первой.*за двоих.*взял и не записал.*записал и не дал.*цену первым не называть.*не обманывать.*КР-12.*кот берёт сам/s,
        en:/before it is rolled.*dull thud means oil.*clear ring means air.*gurgle means water.*first barrel out.*signed for two.*took something and made no entry.*made an entry and handed nothing over.*Never name a price first.*Do not cheat.*KR-12.*cat helps himself/s,
        uk:/перш ніж.*Глухий звук — олива.*дзвінкий — повітря.*булькотіння — вода.*першою і видають.*за двох.*узяв і не записав.*записав і не видав.*не називати ціни першим.*не обманювати.*КР-12.*Кіт бере сам/s,
        zh:/然后才能.*发闷的是油.*响亮的是空气.*咕噜咕噜响的是水.*先到的那桶先发.*两个人的名.*拿了东西却没记账.*记了账却没把东西发出去.*不要先开价.*不许骗.*KR-12.*猫会自己拿/s
      }[lang]);
    } else if(id==="m_b10"){
      assert.match(display.x,{
        ru:/шесть шагов.*принять, осмотреть, описать, взвесить, поставить на место, выдать квитанцию.*размер в ладонях.*Сказочник к описи не допускается.*к вещи, а не к полке.*одна перчатка.*без строки — излишек.*без вещи — недостача.*Читающий не трогает.*Второй — вещи.*большинство/s,
        en:/six steps.*Receive it, inspect it, describe it, weigh it, put it in its place, issue a receipt.*palm widths.*Storyteller is barred.*to the item, never to the shelf.*one glove.*without an entry is a surplus.*without an item is a shortfall.*reader does no touching.*second goes to the item.*Most compartments/s,
        uk:/шість кроків.*Прийняти, оглянути, описати, зважити, поставити на місце, видати квитанцію.*розмір у долонях.*Казкаря до складання опису не допускати.*до речі, а не до полиці.*одна рукавичка.*без рядка — надлишок.*без речі — нестача.*той не торкається.*Другий — самій речі.*більшість/s,
        zh:/六道手续.*接收，检查，描述，称重，归位，开收据.*几个手掌.*不得让说书人.*不能系在搁板上.*一只手套.*有物无账算盈余.*有账无物算短缺.*念的人不摸.*第二份给物品本身.*大多数/s
      }[lang]);
    } else if(id==="m_b11" || id==="m_b12"){
      const clues=id==="m_b11" ? {
        ru:/пара варежек.*считай дважды.*плюс пришедшее, минус ушедшее.*поправочную.*песок курьера.*Ожидаемый — один/is,
        en:/pair of mittens.*count twice.*plus what came in, minus what went out.*correct it.*courier’s sand.*One is awaited/s,
        uk:/Пара рукавиць.*рахуй двічі.*плюс те, що надійшло, мінус те, що вибуло.*коригувальний.*пісок кур’єра.*Чекають на одного/s,
        zh:/一双连指手套.*数两遍.*加上进来的，减去出去的.*另记一笔作更正.*信使的沙子.*被等待的只有一个/s
      } : {
        ru:/Цена — это.*Ценность — то.*первая цена — не последняя.*двести сорок кружек.*«моё».*цифры начинают плакать/is,
        en:/A price is.*Value is.*first price isn’t the last.*two hundred and forty mugs.*“Mine\.”.*numbers cry/s,
        uk:/Ціна — це.*Цінність — те.*перша ціна — не остання.*двохсот сорока кухлів.*«Моє».*цифри починають плакати/s,
        zh:/价格是两个人.*价值是一个人.*头一个价不是最后的价.*二百四十只杯子.*“我的”.*数字弄哭/s
      };
      assert.match(display.x,clues[lang]);
    } else if(id==="m_b13"){
      assert.match(display.x,{
        ru:/честная.*одна вторая.*одна четвёртая.*одна восьмая.*не могут случиться вместе.*десять раз.*семь.*пять раз подряд.*шестой бросок.*одна вторая.*Не принял.*только в конце.*Гарантий нет.*Он дошёл.*надежду я округляю вверх/s,
        en:/fair coin.*one half.*one quarter.*one eighth.*cannot happen together.*ten times.*seven heads.*five tails in a row.*sixth toss.*one half.*He didn’t.*only at the end.*No guarantees.*He got there.*rounded hope up/s,
        uk:/монета чесна.*одна друга.*одна четверта.*одна восьма.*не можуть відбутися разом.*десять разів.*сім разів.*п’ять разів поспіль.*Шосте підкидання.*одна друга.*Не прийняв.*лише наприкінці.*Гарантій немає.*Він дійшов.*надію я округлюю в більший бік/s,
        zh:/均匀的硬币.*二分之一.*四分之一.*八分之一.*不能同时发生.*十次.*七次.*连续五次反面.*第六次.*二分之一.*他没接受.*只在最后取整.*没有保证.*他走到了.*希望.*向上取整/s
      }[lang]);
    } else if(id==="m_b14"){
      assert.match(display.x,{
        ru:/девять вечера.*мотор.*моста.*половине девятого.*пятницу.*четверть десятого.*сорок два туда, сорок два обратно.*полтора часа, из них час.*В десять.*радио.*валенки.*грузовиком ещё в семь.*не застав.*Её ждали дома.*в больнице.*Хранить всегда/s,
        en:/nine in the evening.*engine.*bridge.*half past eight.*Friday.*quarter past.*forty-two there, forty-two back.*hour and a half.*one hour.*At ten.*radio.*felt boots.*lorry.*seven.*Finding her out.*waiting for her at home.*hospital.*Keep forever/s,
        uk:/дев’ятій вечора.*мотор.*мосту.*пів на дев’яту.*п’ятницю.*чверть на десяту.*сорок два туди, сорок два назад.*півтори години, з них година.*О десятій.*радіо.*валянки.*вантажівкою ще о сьомій.*Не застав.*На неї чекали вдома.*лікарні.*Зберігати завжди/s,
        zh:/晚上九点.*发动机.*桥边.*八点半.*星期五.*九点一刻.*去四十二步，回四十二步.*一个半小时，其中一小时.*十点.*收音机.*毡靴.*卡车.*七点.*她不在.*家里有人等着她.*医院.*永久保存/s
      }[lang]);
    } else if(id==="m_b15"){
      const poems = L.i18n.text(book.x).split("\n\n").slice(1);
      const lines = poems.map(p=>p.split(/ \/ |／/));
      assert.deepEqual(lines.map(v=>v.length), [8,8,12]);
      // Remove the title and marginalia before counting the first poem.
      const first = lines[0];
      first[0] = first[0].replace(/^.*?[.。]\s*/u,"");
      first[7] = first[7].split(/ На полях| In the margin|页边/u)[0];
      if (lang!=="en") {
        const syllables = lang==="zh" ? /\p{Script=Han}/gu : /[аеёиієїоуыэюя]/giu;
        assert.deepEqual(first.map(line=>line.match(syllables).length),[8,9,8,9,8,9,8,9]);
      }
      assert.match(display.x,{
        ru:/Не читать.*кольцо.*Под горой.*Я не плачу.*восемь, девять, восемь, девять.*опереться.*не надо отправлять.*Не отправлено.*Дошло до меня.*рыжий кот.*первым.*на шорох.*Автор не найден.*в каждой строчке/s,
        en:/Do not read.*Coffee rings.*Under the Mountain.*I am not crying.*eight, nine, eight, nine.*lean on.*Needn’t Be Sent.*Not sent.*It reached me.*ginger cat.*first out.*rustle.*Author not found.*every line/s,
        uk:/Не читати.*кавових кілець.*Під горою.*я не плачу.*вісім, дев’ять, вісім, дев’ять.*спертися.*не треба надсилати.*Не надіслано.*До мене дійшло.*рудий кіт.*вийде першим.*шурхіт.*Автора не знайдено.*кожному рядку/s,
        zh:/请勿翻阅.*咖啡印.*山下.*我没有哭.*八、九、八、九.*依靠.*不用寄出的信.*未寄出.*我收到了.*橘猫.*先出来.*沙沙声.*未找到作者.*每一行/s
      }[lang]);
    } else if(id==="m_b16"){
      assert.match(display.x,{
        ru:/два яйца.*пол-литра.*ложку сахара.*полтора.*две ложки масла.*полчаса.*три пальца.*отдыхает.*в середину.*ровно и сердито.*сильный.*слабый.*Три яйца.*вдвое.*Три кислых яблока.*минут сорок.*Первые полчаса дверцу не открывайте.*горячая вода.*чаю/s,
        en:/two eggs.*half a litre.*tablespoon of sugar.*glass and a half.*two spoonfuls of oil.*half an hour.*three fingers.*resting.*centre.*steadily and angrily.*too hot.*too cool.*three eggs.*doubled.*three tart apples.*about forty minutes.*Don’t open.*first half hour.*hot water.*tea/s,
        uk:/два яйця.*пів літра.*ложку цукру.*півтори.*дві ложки олії.*пів години.*трьома пальцями.*відпочиває.*середину.*рівно й сердито.*засильний.*заслабкий.*Три яйця.*вдвічі.*трьох кислих яблук.*хвилин сорок.*Перші пів години дверцят не відчиняйте.*гаряча вода.*чаю/s,
        zh:/两个鸡蛋.*半升.*一汤匙糖.*一杯半.*两勺油.*半小时.*三根手指.*休息.*中央.*嘶嘶响.*太大.*太小.*三个鸡蛋.*两倍.*三个酸苹果.*四十分钟左右.*头半小时别开.*热水.*喝茶/s
      }[lang]);
    } else if(id==="m_b17"){
      assert.match(display.x,{
        ru:/подписали трое.*списал комиссию.*заседает на табуретке.*по две.*Внедрить.*Отменить.*был всегда.*табличку унесли.*потолком.*скрепки.*ноль.*три случая.*КЛ-27.*КЛ-27.*Подозревается Сторож/s,
        en:/Three people signed.*wrote off the committee.*sitting on the stool.*two each.*Implement.*Cancel.*always been without light.*taken the sign.*ceiling.*paper clips.*zero.*Three instances.*KL-27.*KL-27.*Watchman is suspected/s,
        uk:/підписали троє.*списав комісію.*засідає на табуретці.*по дві.*Впровадити.*Скасувати.*завжди був.*табличку забрали.*стелею.*скріпки.*нуль.*три випадки.*КЛ-27.*КЛ-27.*Під підозрою Сторож/s,
        zh:/三个人签了字.*把委员会也报废了.*凳子上开会.*每人交了两个.*推行.*撤销.*一直就没灯.*牌子让人拿走了.*天花板.*回形针.*投诉为零.*三次笑声.*KL-27.*KL-27.*怀疑是守卫/s
      }[lang]);
    } else if(id==="m_b18"){
      assert.match(display.x,{
        ru:/несколько дней.*просто поливаю.*на голос.*день-другой.*не сеял.*запретил.*не в песне.*корень раньше листа.*микрофон.*самый тихий звук/s,
        en:/a few days.*just water them.*follows a voice.*a day or two.*didn’t sow.*forbade.*less to do with the song.*root before the leaf.*microphone.*quietest sound/s,
        uk:/за кілька днів.*просто поливаю.*на голос.*день-два.*не сіяв.*заборонив.*не в пісні.*Корінь раніше за листок.*мікрофон.*найтихіший звук/s,
        zh:/过几天.*只管浇水.*循着人声.*一两天.*不是我种的.*我不许.*也许和歌声没什么关系.*根先于叶.*麦克风.*最轻的声音/s
      }[lang]);
    } else if(id==="m_b19"){
      assert.match(display.x,{
        ru:/Одуванчик.*Пшеница.*лебеда.*Завтра.*Послезавтра.*ночь Разлома.*угроза.*не стал спорить.*одной строкой.*Ферме.*без берегов.*соседний ряд.*кроме себя.*под сомнением/s,
        en:/dandelion.*Wheat.*orache.*Tomorrow.*day after.*night of the Rift.*threat.*didn’t argue.*single line.*Farm.*without banks.*next row.*except himself.*under doubt/s,
        uk:/Кульбаба.*Пшениця.*лобода.*Завтра.*Післязавтра.*ніч Розлому.*загроза.*не став сперечатися.*одним рядком.*Фермі.*без берегів.*сусідній рядок.*крім себе.*Під сумнівом/s,
        zh:/蒲公英.*麦子.*滨藜.*明天.*后天.*裂隙之夜.*威胁.*没跟他争辩.*一行.*农场.*没有岸.*旁边的另一行.*自己以外.*疑问底下/s
      }[lang]);
    } else if(id==="m_b20"){
      assert.match(display.x,{
        ru:/даже если оружие разряжено.*Звук — ещё не цель.*не уборщик.*за целью.*чуть вперёд.*после выдоха.*не дёргают.*Считай выстрелы.*не стреляю никогда.*турелям.*пункт устава.*то и другое/s,
        en:/even if the weapon is unloaded.*sound alone is no target.*cleaner is hardly to blame.*behind the target.*slightly forward.*after breathing out.*without jerking.*Count your shots.*never fire a shot.*turrets.*clause in the regulations.*both/s,
        uk:/навіть якщо зброя розряджена.*Звук — це ще не ціль.*не прибиральник.*за ціллю.*трохи перенеси вперед.*після видиху.*не смикають.*Лічи постріли.*ніколи не стріляю.*турелям.*пункт статуту.*І те, і те/s,
        zh:/哪怕武器已经退了弹.*光有声音还算不上目标.*不是清洁工.*目标后面.*稍微前移.*呼气之后.*不能猛地一勾.*记住自己开了几枪.*从不开枪.*炮塔.*条例中的一条.*两者都是/s
      }[lang]);
    } else if(id==="m_b21"){
      assert.match(display.x,{
        ru:/ошибается один раз.*не ошибается.*через смену.*через две.*а не с памятью.*не трогают.*тем же путём.*не дёргают.*Работает один.*тихо пищат.*не беги.*потерь ноль, пользы ноль.*забор/s,
        en:/only one mistake.*no mistakes.*One shift.*Two shifts.*never their memory.*Never touch.*way you came.*Never tug.*One works.*faint beep.*don’t run.*Losses, zero. Benefit, zero.*fence/s,
        uk:/помиляється один раз.*не помиляється.*За зміну.*за дві.*не покладається на пам’ять.*не чіпають.*тим самим шляхом.*не смикають.*Працює один.*тихо пищать.*не біжи.*Втрат нуль, користі нуль.*паркан/s,
        zh:/一次错.*不犯错.*过一个班次.*过两个班次.*不能凭记忆.*不碰.*原路退回.*不能扯.*一个人操作.*轻轻嘀一声.*别跑.*损失为零，效益为零.*栅栏/s
      }[lang]);
    } else if(id==="m_b22"){
      assert.equal(workshopChecks,2);
      assert.match(display.x,{
        ru:/чугун садится мало.*сталь.*литник.*прибыль.*фальшиво.*сухими.*пар.*глухо молчит.*непрерывной.*Света у нас.*ЛТ-9.*дверей жилого сектора.*допоёт/s,
        en:/Cast iron shrinks little.*steel.*sprue.*riser.*rings false.*dry.*steam.*dull silence.*continuous.*no light here.*LT-9.*doors of the residential sector.*finish its song/s,
        uk:/чавуну усадка мала.*сталі.*ливник.*надлив.*фальшиво.*сухими.*парою.*глухо мовчить.*безперервним.*Світла в нас.*ЛТ-9.*дверей житлового сектора.*доспіває/s,
        zh:/铸铁收缩得少.*钢.*浇道.*冒口.*走调.*干燥.*蒸汽.*闷不作声.*均匀连贯.*没有光.*LT-9.*居住区的门.*把歌唱完/s
      }[lang]);
    } else if(id==="m_b23"){
      assert.equal(workshopChecks,2);
      assert.match(display.x,{
        ru:/четыре раза.*тонко.*Стук.*Щелчок.*Свист.*обесточь.*Не включать.*слева направо.*справа налево.*крест-накрест.*только на такой же.*погладь.*Две секунды.*ста сорока.*до самого включения/s,
        en:/four times.*high, thin.*knock.*click.*whistle.*Cut the power.*Do not switch on.*left to right.*right to left.*criss-cross.*one just like it.*stroke its casing.*Two seconds.*a hundred and forty.*switched back on/s,
        uk:/чотири рази.*тонко.*Стукіт.*Клацає.*Свист.*вимкни живлення.*Не вмикати.*зліва направо.*справа наліво.*навхрест.*тільки на такий самий.*погладь.*Дві секунди.*ста сорока.*до самого ввімкнення/s,
        zh:/四次.*又尖又细.*敲击声.*咔哒.*哨声.*断电.*禁止合闸.*从左到右.*从右到左.*对角交叉.*只能换一样的.*摸摸.*两秒钟.*一百四十台.*重新开机/s
      }[lang]);
    } else if(id==="m_b24"){
      assert.match(display.x,{
        ru:/тремя сотнями.*полутора часов.*четыре или пять.*прохлада.*тёплые ноги.*клевета на счёт.*Не трясти.*не будить вовсе.*без рук.*минут двадцать.*больше часа.*нельзя.*до конца/s,
        en:/three hundred.*an hour and a half.*four or five.*cool room.*warm feet.*slander against counting.*Don’t shake.*Never wake.*Don’t touch.*twenty minutes.*over an hour.*answer is no.*to the end/s,
        uk:/трьох сотень людей.*півтори години.*чотири або п’ять.*прохолода.*ноги мають бути теплі.*наклеп на лічбу.*Не трусіть.*не будіть узагалі.*Руками не торкайтеся.*хвилин двадцять.*понад годину.*Відповідь — ні.*до кінця/s,
        zh:/三百名.*一个半小时.*四到五波.*凉爽.*脚却要暖.*对计数的诽谤.*别摇晃.*千万不要叫醒.*别用手碰.*二十分钟左右.*超过一小时.*答案是不能.*做到最后/s
      }[lang]);
    } else if(id==="p_b01"){
      assert.equal(workshopChecks,2);
      assert.match(display.x,{
        ru:/следить за приборами.*безопасного места.*матери.*трёх родов.*проседает.*приподними.*стих.*трещину.*кружки.*сбавь обороты.*по две и по три.*крестом.*неделю.*дважды/s,
        en:/eye on the gauges.*safe spot.*mother’s voice.*three kinds.*drops in pitch.*Lift.*dies away.*crack.*Mugs.*Slow the rotation.*two or three.*chalk cross.*a week.*twice/s,
        uk:/стежити за приладами.*безпечного місця.*матері.*трьох видів.*знижується.*підніми.*стихло.*тріщину.*кухлі.*Зменш оберти.*по дві й по три.*хрестиком.*тиждень.*двічі/s,
        zh:/别忘了看仪表.*安全的地方.*母亲的声音.*三种.*音调往下沉.*提起.*沙沙声停了.*裂缝.*杯子.*降低转速.*两根或三根.*粉笔打个叉.*一星期.*两回/s
      }[lang]);
    } else if(id==="p_b02"){
      assert.equal(workshopChecks,2);
      assert.match(display.x,{
        ru:/без иглы.*прибавка давления.*площадь.*за десяток качков.*шипение и бульканье.*Никогда не отворачивайте.*свист.*запах.*роса.*Остановите насос.*сбросьте давление.*убедитесь.*полоской бумаги.*предохранительный клапан.*две тонны держит тонну.*не подкрадывается/s,
        en:/without a needle.*increase in pressure.*area.*ten strokes.*hissing and bubbling.*Never unscrew.*whistle.*smell.*dew.*Stop the pump.*release the pressure.*make sure.*strip of paper.*pressure relief valve.*two tonnes holds one tonne.*never sneaks up/s,
        uk:/без голки.*приріст тиску.*площа.*десять рухів.*шипіння й булькання.*Ніколи не відкручуйте.*свист.*запах.*роса.*Зупиніть насос.*скиньте тиск.*переконайтеся.*смужкою паперу.*запобіжний клапан.*дві тонни тримає тонну.*не підкрадається/s,
        zh:/不带针头.*压强的增量.*面积.*摇十下.*嘶嘶声和咕嘟声.*绝对不能拧开.*哨声.*热油味.*油珠.*先停泵.*再泄压.*确认.*纸条.*安全阀.*两吨.*托住一吨.*从不悄悄靠近/s
      }[lang]);
    } else if(id==="p_b03"){
      assert.match(display.x,{
        ru:/шелестом.*визжит.*низко.*остановите.*тонко.*после полной остановки.*не меряйте.*щёлкает.*дважды.*один раз.*третий год.*точность.*скорость.*доволен/s,
        en:/rustle.*squeals.*low growl.*Stop the lathe.*high note.*stop completely.*never measure.*clicks.*twice.*once.*three years.*Precision.*speed.*happy/s,
        uk:/шелестом.*вищить.*низько.*Зупиніть.*тонко.*після повної зупинки.*не міряйте.*клацає.*Двічі.*один раз.*третій рік.*точність.*швидкість.*задоволений/s,
        zh:/沙沙作响.*尖叫.*低低.*停机.*高音.*完全停稳.*绝不能.*咔哒响.*量两遍.*切一刀.*快三年.*精度.*速度.*高兴/s
      }[lang]);
    } else if(id==="p_b04"){
      assert.match(display.x,{
        ru:/полдня.*Газ и проводку оставь мастеру.*Перекройте воду.*выньте их.*у самого уха.*Выньте батарейки.*на ночь верёвкой.*работать нельзя.*от себя.*никогда не заменяйте.*того же номинала.*электрика/s,
        en:/half a day.*Leave gas and wiring.*Turn off the water.*take them out.*next to your ear.*Take out the batteries.*rope overnight.*Never use an axe.*away from you.*Never replace.*same rating.*electrician/s,
        uk:/пів дня.*Газ і проводку залиш майстрові.*Перекрийте воду.*вийміть їх.*біля самого вуха.*Вийміть батарейки.*на ніч мотузкою.*працювати не можна.*від себе.*ніколи не замінюйте.*того самого номіналу.*електрика/s,
        zh:/半天.*燃气和电线.*专业师傅.*先关水.*取出来.*耳边.*取出电池.*绳子捆紧.*不能再用.*远离自己.*绝不能.*相同额定值.*电工/s
      }[lang]);
    } else if(id==="p_b05"){
      assert.match(display.x,{
        ru:/снизу вверх.*ниже, то старше.*трёх родов.*не расплавившись.*кварца.*шпата.*слюды.*сотню метров.*три градуса.*охлаждать долото.*керн.*метр за метром.*граниту.*песчанику.*сланцу.*три разных голоса/s,
        en:/bottom up.*lower is older.*three kinds.*without ever melting.*quartz.*feldspar.*mica.*three degrees.*hundred metres.*cool the bit.*core.*metre by metre.*granite.*sandstone.*slate.*three different voices/s,
        uk:/знизу вгору.*нижче, те старіше.*трьох видів.*не розплавившись.*кварцу.*шпату.*слюди.*сто метрів.*три градуси.*охолоджувати долото.*керн.*метр за метром.*граніту.*пісковику.*сланцю.*три різні голоси/s,
        zh:/从下往上.*越靠下，年代越久远.*三大类.*没有熔化.*石英.*长石.*云母.*一百米.*三度.*给钻头降温.*岩芯.*一米接一米.*花岗岩.*砂岩.*板岩.*三种不同的嗓音/s
      }[lang]);
    } else if(id==="p_b06"){
      assert.match(display.x,{
        ru:/микросейсмами.*на цыпочках.*продольные.*быстрее всех.*поперечные.*позже.*тем больше разрыв.*дважды в сутки.*несколько десятков сантиметров.*вдох, выдох.*число, час, прибор.*Записывайте всё/s,
        en:/microseisms.*tiptoe.*longitudinal.*fastest.*transverse.*later.*longer the gap.*Twice a day.*several tens of centimetres.*In, out.*date, the hour, the instrument.*Write it all down/s,
        uk:/мікросейсмами.*навшпиньки.*поздовжні.*найшвидше.*поперечні.*пізніше.*більший проміжок.*Двічі на добу.*кілька десятків сантиметрів.*Вдих, видих.*Дата, година, прилад.*Записуйте все/s,
        zh:/微震.*踮着脚.*纵波.*最快.*横波.*相隔越久.*每天起伏两次.*几十厘米.*吸气，呼气.*日期、时间、仪器.*全都记下来/s
      }[lang]);
    } else if(id==="p_b07"){
      assert.match(display.x,{
        ru:/треть километра.*вчетверо.*пять.*шесть километров.*низко.*высоко.*коротко и глухо.*стетоскоп.*эхо.*проверяла.*далёкую воду.*шаги.*может ли порода помнить звуки/s,
        en:/third of a kilometre.*four times.*five.*six kilometres.*low note.*high.*short, dull.*stethoscope.*echo.*checked.*distant water.*footsteps.*Can rock remember sounds/s,
        uk:/третину кілометра.*вчетверо.*п’ять.*шість кілометрів.*низько.*високо.*коротко й глухо.*стетоскоп.*луна.*перевіряла.*далеку воду.*кроки.*Чи може порода пам’ятати звуки/s,
        zh:/三分之一公里.*四倍.*五公里.*六公里.*音就低.*音就高.*短促发闷.*听诊器.*回声.*检验过.*远处水声.*脚步.*岩石能记住声音吗/s
      }[lang]);
    } else if(id==="p_b08"){
      assert.match(display.x,{
        ru:/сотни и тысячи лет.*дном и крышей.*родник.*железом.*серой.*записывают особо.*тихий стук.*посмотреть, то есть послушать.*не пейте сырой.*не заходите без нужды.*вчетверо быстрее.*вода и рыбы/s,
        en:/hundreds or even thousands of years.*floor and roof.*spring.*iron.*sulphur.*separate record.*quiet tap.*to see.*to listen.*Never drink.*untreated.*Stay out.*four times as fast.*water and the fish/s,
        uk:/сотні й тисячі років.*дном і дахом.*джерело.*залізом.*сіркою.*записують окремо.*тихий стукіт.*подивитися, тобто послухати.*не пийте сирою.*без потреби не заходьте.*вчетверо швидше.*вода й риби/s,
        zh:/几百年.*几千年.*地板和屋顶.*泉水.*铁味.*硫磺味.*另外记下来.*轻轻敲.*看看.*听听.*再清也别直接喝.*没有必要就别踏进.*四倍.*水和鱼/s
      }[lang]);
    } else if(id==="p_b09"){
      assert.match(display.x,{
        ru:/не научит вас взрывать.*Один длинный.*предупреждение.*Два коротких.*взрыв.*Три коротких.*отбой.*никто не выходит.*Особенно.*не дёргают.*остановись, не трогай, послушай.*тихо звенит.*последним/s,
        en:/won’t teach you how to blow things up.*One long whistle.*warning.*Two short whistles.*blast.*Three short whistles.*all-clear.*nobody comes out.*Especially.*Don’t tug.*Stop. Don’t touch it. Listen.*faint twang.*last to leave/s,
        uk:/не навчить вас підривати.*Один довгий.*попередження.*Два короткі.*вибух.*Три короткі.*відбій.*ніхто не виходить.*Особливо.*не смикають.*зупинися, не чіпай, послухай.*тихо дзвенить.*останнім/s,
        zh:/不会教你怎么搞爆破.*一声长哨.*预警.*两声短哨.*爆破.*三声短哨.*解除警戒.*谁也不许出来.*尤其是.*不能拉线.*停下，别碰，听.*轻轻响一声.*最后一个离开/s
      }[lang]);
    } else if(id==="p_b10"){
      assert.match(display.x,{
        ru:/вниз волну.*отбоя.*никто не подходит.*неделю.*макароны.*трактор.*взрыв откладывают.*Песок.*глина.*известняк.*гранит.*дважды.*позже, тише и протяжнее.*помеху.*слишком хорошо/s,
        en:/wave down.*all-clear.*nobody goes near.*a week.*macaroni.*tractor.*blast is put off.*Sand.*Clay.*Limestone.*Granite.*two answers.*later, quieter and more drawn out.*interference.*all too well/s,
        uk:/вниз хвилю.*відбою.*ніхто не підходить.*тиждень.*макарони.*трактор.*вибух відкладають.*Пісок.*глина.*вапняк.*граніт.*двічі.*пізніше, тихіше й протяжніше.*заваду.*аж надто добре/s,
        zh:/一道波送到地下.*解除警戒.*谁也不能靠近.*一个星期.*通心粉.*拖拉机.*推迟.*沙子.*黏土.*石灰岩.*花岗岩.*两次.*隔了很久.*更轻.*拖得更长.*干扰.*太清楚了/s
      }[lang]);
    } else if(id==="p_b11"){
      assert.match(display.x,{
        ru:/не грозит опасность.*позовите на помощь.*Плотно прижмите.*обучены.*запишите время.*выше и ниже.*двадцать минут.*пот льёт.*экстренную помощь.*обмахивайте.*Пить не давайте.*не кричите.*за руку/s,
        en:/you’re safe.*call for help.*clean cloth.*trained.*write down the time.*above and below.*twenty minutes.*dripping with sweat.*emergency help.*fan them.*Don’t give them anything to drink.*don’t shout.*Hold their hand/s,
        uk:/нічого не загрожує.*покличте на допомогу.*чисту тканину.*навчили.*запишіть час.*вище й нижче.*двадцять хвилин.*піт тече.*екстрену допомогу.*обмахуйте.*Пити не давайте.*не кричіть.*за руку/s,
        zh:/自己安全.*再呼救.*干净的布.*训练.*记下.*时间.*上下的关节.*二十分钟.*大汗淋漓.*呼叫急救.*扇风.*什么都别给他喝.*别凑到耳边喊.*握住他的手/s
      }[lang]);
    } else if(id==="p_b12"){
      assert.match(display.x,{
        ru:/дважды.*не кутайте.*не заставляйте.*вперёд, а не назад.*минут на десять.*двадцать минут.*батарейку.*Не вызывайте рвоту.*не давайте есть или пить.*не бледнеет.*не может наклонить.*боль в груди.*не обидимся/s,
        en:/twice.*Don’t bundle.*Don’t make them eat.*forwards, never back.*ten minutes.*twenty minutes.*battery.*Don’t make the child vomit.*Don’t give them anything to eat or drink.*doesn’t fade.*can’t bend.*chest pain.*won’t mind/s,
        uk:/двічі.*не кутайте.*не змушуйте.*вперед, а не назад.*хвилин на десять.*двадцять хвилин.*батарейку.*Не викликайте блювання.*не давайте їсти чи пити.*не блідне.*не може нахилити.*біль у грудях.*не образимося/s,
        zh:/读两遍.*别裹.*别强迫.*向前倾.*别往后仰.*十分钟左右.*二十分钟.*电池.*不要催吐.*别给孩子吃.*别给孩子喝.*不褪色.*没法低头.*胸口疼.*不会生气/s
      }[lang]);
    } else if(id==="p_b13"){
      assert.match(display.x,{
        ru:/сотню шагов.*с пятки на носок.*ближе к опорам.*сначала слушай, потом шагай.*медленно/s,
        en:/a hundred paces.*heel to toe.*close to the supports.*Listen first, then step.*slowly/s,
        uk:/сотню кроків.*з п’яти на носок.*ближче до опор.*Спершу слухай, тоді ступай.*повільно/s,
        zh:/一百步.*从脚跟平稳地移到脚尖.*靠近支架.*先听，再迈步.*慢慢转头/s
      }[lang]);
    } else if(id==="p_b14"){
      assert.match(display.x,{
        ru:/Митьку.*метр, прошли и два.*Спи, моя смена.*Спи, моя смена.*Рыжий Кварц.*Митя — вторым голосом/s,
        en:/Mitya.*one, we drilled him two.*Sleep, my shift.*Sleep, my shift.*Ginger Quartz.*Mitya on harmony/s,
        uk:/Митька.*метр, пройшли і два.*Спи, моя зміно.*Спи, моя зміно.*Рудий Кварц.*Митя другим голосом/s,
        zh:/米佳.*一米，又钻到两米.*睡吧，她听得见你.*睡吧，她听得见你.*橘猫石英.*米佳唱第二声部/s
      }[lang]);
    } else if(id==="p_b15"){
      assert.match(display.x,{
        ru:/компас.*кварц с рассветом.*Тальк.*гипс.*кальцит.*флюорит.*апатит.*шпат.*кварц.*Рудой.*горы не стесняются/s,
        en:/compass.*quartz with the dawn.*talc.*gypsum.*calcite.*fluorite.*apatite.*feldspar.*Quartz.*Rudaya.*mountains aren’t shy/s,
        uk:/компас.*кварц зі світанком.*Тальк.*гіпс.*Кальцит.*флюорит.*апатит.*шпат.*кварц.*Рудої.*Гори ж не соромляться/s,
        zh:/罗盘.*朝霞的石英.*滑石.*石膏.*方解石.*萤石.*磷灰石.*长石.*石英.*鲁达娅.*山可从来不害臊/s
      }[lang]);
    } else if(id==="p_b16"){
      assert.match(display.x,{
        ru:/три часа ночи.*три с лишним километра.*правый сапог.*Влево.*вправо и промой, не дёргай.*полчаса.*десять.*пятку/s,
        en:/three in the morning.*over three kilometres.*right boot.*left.*right and flush her out.*Don’t yank.*Half an hour.*ten years.*heel/s,
        uk:/третій ночі.*понад три кілометри.*правий чобіт.*Ліворуч.*праворуч і промий, не смикай.*пів години.*десять.*п’яту/s,
        zh:/凌晨三点.*三公里多.*右脚的靴子.*往左.*往右.*再冲洗，别猛拽.*半小时.*十来年.*脚后跟/s
      }[lang]);
    } else if(id==="p_b17"){
      assert.match(display.x,{
        ru:/Устя.*три лета.*два дня.*второй вечер.*никто больше не смеялся.*приборами.*Вода помнит/s,
        en:/Ustya.*three summers.*two days.*second evening.*No one laughed.*instruments.*Water remembers/s,
        uk:/Устя.*три літа.*два дні.*другий вечір.*Ніхто більше не сміявся.*приладами.*Вода пам’ятає/s,
        zh:/乌斯佳.*三个夏天.*两天.*第二天傍晚.*再也没人笑了.*仪器.*水记得/s
      }[lang]);
    } else if(id==="p_b18"){
      assert.match(display.x,{
        ru:/в среду.*в четверг.*два коротких.*один длинный.*неделю.*взял выше.*не дышать.*утром.*будет ветер/s,
        en:/Wednesday.*Thursday.*Two short.*a long.*a week.*went higher.*not to breathe.*morning.*be the wind/s,
        uk:/середу.*четвер.*Два короткі.*один довгий.*тиждень.*взяв вище.*не дихати.*уранці.*буде вітер/s,
        zh:/星期三.*星期四.*短短地吐两口气.*长长地吐一口.*一个星期.*比我们高.*屏着气.*早晨.*当它是风/s
      }[lang]);
    } else if(id==="p_b19"){
      assert.match(display.x,{
        ru:/третьему классу.*Без пропуска не повезу.*без глаз.*по воде не стучите.*диктант.*пение.*Мария Ильинична/s,
        en:/third graders.*without a pass.*no eyes.*don’t slap the water.*Dictation.*singing.*Maria Ilyinichna/s,
        uk:/третьому класу.*Без перепустки не повезу.*без очей.*по воді не стукайте.*диктант.*співи.*Марія Іллівна/s,
        zh:/三年级.*没通行证.*没有眼睛.*千万别拍打水面.*明天听写.*后天唱歌.*玛丽娅·伊利尼奇娜/s
      }[lang]);
    } else if(id==="p_b20"){
      assert.match(display.x,{
        ru:/девять.*десять.*пришла.*пришёл.*с пятки на носок.*тише, позже.*тор… тор.*один удар — да, два — нет, три — позови маму.*три коротких, три длинных, три коротких.*всегда.*мы здесь/s,
        en:/Nine.*Ten.*girl we chose.*my lad.*heel to toe.*Softer, a little later.*Tor… tor.*One knock means yes, two mean no, three mean fetch Mum.*Three short, three long, three short.*always.*we’re here/s,
        uk:/дев’ять.*десять.*прийшла.*прийшов.*з п’яти на носок.*Тихіше, пізніше.*Тор… тор.*Один удар — так, два — ні, три — поклич маму.*Три короткі, три довгі, три короткі.*завжди.*ми тут/s,
        zh:/九.*十.*小女娃.*小伙子.*脚跟.*脚尖.*轻一点.*晚一点.*盘……盘.*敲一下是“是”，两下是“不是”，三下是“去叫妈妈”.*三短，三长，三短.*一定要回应.*我们在这儿/s
      }[lang]);
    } else if(id==="p_b21"){
      assert.match(display.x,{
        ru:/Глеб Андреевич Ростовцев.*полтора месяца.*Студёного.*Ефим Глотов.*больше десяти километров.*шесть тысяч метров.*сорок квартир.*полкилометра.*гидростанцию.*геотермальную/s,
        en:/Gleb Andreyevich Rostovtsev.*a month and a half.*Studyony.*Yefim Glotov.*over ten kilometres.*six thousand metres.*Forty flats.*half kilometre.*hydroelectric.*geothermal/s,
        uk:/Гліб Андрійович Ростовцев.*півтора місяця.*Студьоного.*Юхим Глотов.*понад десять кілометрів.*шість тисяч метрів.*Сорок квартир.*пів кілометра.*гідроелектростанцію.*геотермальну/s,
        zh:/格列布·安德烈耶维奇·罗斯托夫采夫.*一个半月.*斯图焦内伊.*叶菲姆·格洛托夫.*超过十公里.*六千米.*四十套住房.*半公里.*水电站.*地热发电站/s
      }[lang]);
    } else if(id==="p_b22"){
      assert.match(display.x,{
        ru:/с пяти лет.*четверть часа.*четверть часа.*три квартала.*ритм.*ничего не взяли.*сейсмопосту ночью.*клеть/s,
        en:/since I was five.*quarter of an hour.*quarter of an hour.*three blocks.*rhythm.*take nothing.*night watch at the seismic station.*cage/s,
        uk:/із п’яти років.*чверть години.*чверть години.*три квартали.*ритм.*нічого не взяли.*сейсмічному посту вночі.*кліть/s,
        zh:/五岁.*一刻钟.*一刻钟.*三条街.*节奏.*什么也不拿.*地震监测岗值夜班.*罐笼/s
      }[lang]);
    } else assert.ok(display.x.includes(cue[lang]));
    if(id==="c_b02") {
      const order={
        ru:/Сон тридцатый.*Ворон и Шмель.*Сон тридцать второй.*Сон тридцать пятый.*Сон сороковой.*Кварк.*Сон сорок четвёртый/s,
        en:/Thirtieth sleep.*Raven and Bumblebee.*Thirty-second sleep.*Thirty-fifth sleep.*Fortieth sleep.*Quark.*Forty-fourth sleep/s,
        uk:/Сон тридцятий.*Ворон і Джміль.*Сон тридцять другий.*Сон тридцять п’ятий.*Сон сороковий.*Кварку.*Сон сорок четвертий/s,
        zh:/第三十觉.*渡鸦和熊蜂.*第三十二觉.*第三十五觉.*第四十觉.*夸克.*第四十四觉/s
      };
      assert.match(display.x,order[lang]);
    }
    assert.ok(L.i18n.text(post.x).includes(cue[lang]));
    const title=L.i18n.text(book.t), author=L.i18n.text(book.a);
    assert.ok(label.includes(title) && label.includes(author));
    menu.items[1].fn();
    assert.ok(panel.t.includes(title));
    assert.ok(panel.x.includes(author) && panel.x.endsWith(display.x));
    if(lang!=="ru"){
      for(const k of [book.t,book.a,book.x,...book.x.split("\n\n")]) assert.ok(L.i18n.hasExact(k),k);
      assert.equal(L.i18n.text(book.x),book.x.split("\n\n").map(L.i18n.text).join("\n\n"));
      assert.equal(id.startsWith("i_b")?display.x:display.x.split("\n\n").slice(1).join("\n\n"),L.i18n.text(book.x));
    }
    if(lang==="zh"||lang==="en") assert.doesNotMatch(menu.t+label+(id==="c_b19"?panel.t:panel.x),/\p{Script=Cyrillic}/u);
    assert.equal(xp,originalXP);
    assert.equal(calm,calmReward);
    L.game.G.L=shelfLevel;
    assert.equal(JSON.stringify(L.game.G),saved);
  }
  // An Ark edition of the same fixture exercises book placement from above.
  // Keep the published book metadata unchanged.
  const actualEra=book.era;
  book.era="K";
  try {
    const floorEras={42:"C",12:"P",80:"O",140:"M",250:"I"};
    L.agen={eraOf:n=>floorEras[n]};
    const editions={
      12:[/Ark library’s stamp/,/штамп бібліотеки «Ковчега»/,/方舟图书馆的印章/],
      42:[/spine has been reglued/,/корінець підклеєно/,/书脊重新粘过/],
      80:[/printed in mirror writing/,/надруковано дзеркально/,/镜像印刷/],
      140:[/Memory Stores inventory number/,/інвентарний номер Сховищ пам’яті/,/记忆仓库的库存编号/],
      250:[/dry leaves/,/сухе листя/,/干枯的树叶/]
    };
    for(const [depth,expected] of Object.entries(editions)){
      L.game.G.L=Number(depth);
      for(const [i,lang] of ["en","uk","zh"].entries()){
        L.settings.language=lang;
        const archive=L.library.readingDisplay(src,L.library.noteText(src));
        assert.match(archive.x.split("\n\n")[0],expected[i]);
        open(); menu.items[1].fn();
        assert.ok(panel.x.endsWith(archive.x));
      }
      assert.equal(xp,originalXP);
      assert.equal(calm,calmReward);
    }
  } finally { book.era=actualEra; }
  if(["c_b11","m_b13","p_b05","p_b06","p_b07","p_b08"].includes(id)){
    L.agen={eraOf:()=>actualEra[0]};
    const thresholds=[[4,0,1],[11,1,2],[20,2,3],[21,3,3]];
    const localizedMind={ru:/интеллект 11/,en:/Intelligence: 11/,uk:/Інтелект: 11/,zh:/智力：11/};
    const finalNotice={ru:/Больше книги о науке/,en:/won’t raise your intelligence any further/,uk:/більше не підвищать інтелект/,zh:/不会再提高智力/};
    for(const [count,bonuses,expected] of thresholds){
      for(const lang of ["ru","en","uk","zh"]){
        L.settings.language=lang;
        L.game.G=JSON.parse(saved);
        L.game.G.lib={read:{},cnt:{science:count},mind:bonuses};
        open(); menu.items[1].fn();
        assert.equal(L.game.G.lib.cnt.science,count+1);
        assert.equal(L.game.G.lib.mind,expected);
        if(expected>bonuses){
          assert.equal(L.game.G.mind,11);
          assert.match(panel.x,localizedMind[lang]);
          if(expected===3) assert.match(panel.x,finalNotice[lang]);
          else assert.doesNotMatch(panel.x,finalNotice[lang]);
        } else assert.equal(L.game.G.mind,undefined);
      }
    }
  }
}

// A fresh library record: three distinct shelf reads, not seeded counters.
run("js/ach.js");
run("js/supply.js");
for (const lang of ["ru","en","uk","zh"]) {
  L.settings.language=lang;
  L.agen={eraOf:()=>"M"};
  L.dk=()=>({});
  // Stable price fixture, with enough headroom to observe the rounded bonus.
  L.ITEMS={trial_ration:{kind:"food",price:30}};
  L.SELL_K={food:0.35};
  let menu, panel, xp=0, journal=[];
  const ids=["m_b09","m_b10","m_b11","m_b12"], opts={lib:"shelf"};
  const state={lib_shelf:[ids[0]]};
  L.UI={};
  L.ui={menu(t,items){menu=items;},note(t,x){panel=x;}};
  L.game={G:{L:64,inv:{trial_ration:1},notes:{},noteList:[],stats:{}},CUR:{fl:{},fs:{}},
    advanceTime(){},plural(n,a,b,c){return n===1?a:b;},gainXP(n){xp+=n;},journal(msg){journal.push(msg);},objState(){return state;},placeName(){return "Shelf";}};
  const price=()=>L.supply.itemSellPrice("trial_ration",null,false);
  const read=id=>{state.lib_shelf=[id]; L.library.act({id:"shelf-trader"},{},"lib",opts); menu[1].fn();};
  assert.equal(price(),11);
  for(const [i,id] of ids.entries()){
    read(id);
    assert.equal(L.game.G.lib.cnt.trade,i+1);
    assert.equal(L.ach.has("trader"),i>=2);
    assert.equal(price(),i>=2?12:11);
    if(i===2) assert.match(panel,{ru:/Новое умение «Купец»/,en:/New skill.*Merchant/i,uk:/Нове вміння.*Купець/i,zh:/新技能.*商人/}[lang]);
    const before=xp;
    L.game.G=JSON.parse(JSON.stringify(L.game.G));
    read(id);
    assert.equal(xp,before);
    assert.equal(L.game.G.lib.cnt.trade,i+1);
    assert.equal(price(),i>=2?12:11);
  }
  assert.equal(journal.filter(s=>s.includes("Умение из книг: «Купец»")).length,1);
}

console.log("OK: all twenty-four Cradle books, twenty-two Wellspring books, Reflection, Memory Stores and selected Foothills books, sound clues, five edition notices, original rewards and archive reopening");
