// Run directly with Node. Exercise the real library with deterministic game services.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = f => fs.readFileSync(require('node:path').join(__dirname,'..',f),'utf8');
let menu, shown, spoken, xp;
let era, level;
const fresh = () => ({L:level,F:1,notes:{},noteList:[],stats:{}});
const L = {settings:{}, agen:{eraOf:()=>era}, Rng:()=>({shuffle(){}}),
  game:{G:fresh(),objState:o=>o,placeName:()=>'',advanceTime(){},gainXP:n=>xp+=n},
  ui:{menu:(title,items,opt)=>{menu={title,items,opt}},note:(title,x)=>{shown={title,x}}},
  say:s=>{spoken=s}};
const ctx=require('node:vm').createContext({window:{LAB:L}});
function load(f){require('node:vm').runInContext(read(f),ctx,{filename:f});}
load('js/library_texts.js');
for(const [,f] of read('index.html').matchAll(/<script src="(js\/locale[^"]+\.js)"/g))
  if(/^js\/locale(s|-(ark-museum|tapes-memory|diary-wellspring|labbooks-foothills|photos-.*))\.js$/.test(f))load(f);
load('js/library.js');
const languages=['ru','en','uk','zh'];
const open=ids=>L.library.act({lib_photo:ids},null,'lib',{lib:'photo'});
const flat=s=>s.replace(/\s+/g,' ');
const clues = {
  ru:['справа, а здесь она слева','Седьмого крестика нет','си-бемоль','Первое марта','семь вложенных кругов'],
  en:['on the right. Here it’s on the left','no seventh cross','B flat','first of March','seven circles'],
  uk:['праворуч, а тут вони ліворуч','Сьомого хрестика немає','сі-бемоль','Перше березня','сім кіл'],
  zh:['右边，照片里却在左边','没有第七个叉','降西音','三月一日','第七层圆圈']
};
const memoryClues = {
  ru:['тремя тумблерами','Держи край','Пока','четырнадцать из четырнадцати','В галерее сухо'],
  en:['three switches','Hold this end','Yet.','fourteen out of fourteen','The gallery is dry'],
  uk:['трьома тумблерами','Тримай край','Поки що','чотирнадцятеро з чотирнадцяти','У галереї сухо'],
  zh:['三个拨动开关','抓住这头','暂时','十四人中有十四人','回廊很干燥']
};
const wellspringClues = {
  ru:['сорок лет и три дня','Глеб, иди к ним','первая ночь складки','Не бойся нас','ещё не наступила'],
  en:['forty years and three days','Gleb, go to them','first night of the Fold','Don’t be afraid of us','hasn’t come yet'],
  uk:['сорок років і три дні','Глібе, іди до них','перша ніч складки','Не бійся нас','ще не настала'],
  zh:['四十年零三天','格列布，去找他们','褶层的第一夜','别怕我们','那一天还没有到来']
};
for ([era,level] of [['P',15],['C',30],['O',51],['M',74],['I',89],['K',9]]) {
  const photos=L.LIB.items.filter(q=>q.kind==='photo' && q.era.includes(era));
  const total=era==='K'?10:era==='I'?6:5;
  assert.equal(photos.length,total);
  for(const lang of languages){
    L.settings.language=lang;
    L.game.G=fresh(); xp=0;
    open([]);
    menu.items[0].fn();
    assert.equal(spoken,menu.items[0].label);
    const labels=[menu.title,spoken];
    open(photos.map(q=>q.id));
    for(const [i,q] of photos.entries()){
      const tr=L.i18n.text;
      for(const s of [q.t,q.a,q.x,...q.x.split('\n\n')]){
        assert.ok(L.i18n.hasExact(s),q.id);
        if(lang==='ru')assert.equal(tr(s),s);
        else assert.notEqual(tr(s),s);
      }
      assert.equal(tr(q.x),q.x.split('\n\n').map(tr).join('\n\n'));
      if(era==='O' || era==='M' || q.id.startsWith('ri_f')) {
        const index=Number(q.id.slice(-2))-1;
        assert.ok(tr(q.x).includes((era==='I' ? wellspringClues : era==='M' ? memoryClues : clues)[lang][index]),lang+' '+q.id);
      }
      if(q.id==='rm_p02'){
        // The sleeper repeats the words heard on the Dream Farm recording.
        const echo=memoryClues[lang][1].toLowerCase();
        const tape=L.library.byId('m_t02');
        assert.ok(tr(tape.x).toLowerCase().includes(echo),lang+' missing shared line');
        for(const number of {
          ru:['сорок четыре','сорок пять'], en:['forty-four','forty-five'],
          uk:['сорок чотири','сорок п’ять'], zh:['四十四号','四十五号']
        }[lang]) assert.ok(tr(q.x).includes(number),number);
      }
      if(q.id==='ri_f02'){
        const line=wellspringClues[lang][1];
        const diary=L.LIB.items.find(d=>d.kind==='diary'&&d.pages?.some(p=>p.includes('Глеб, иди к ним')));
        const entry=diary.pages.find(p=>p.includes('Глеб, иди к ним'));
        assert.ok(tr(entry).includes(line),lang+' shared diary line');
        for(const date of {
          ru:['Двенадцатое октября','двадцать три сорок','Тринадцатое'],
          en:['12 October','23:40','Thirteenth'],
          uk:['Дванадцяте жовтня','двадцять третя сорок','Тринадцяте'],
          zh:['十月十二日','二十三点四十分','十三日']
        }[lang]) assert.ok(tr(q.x).includes(date),lang+' '+date);
      }
      if(q.id==='rp_f01'){
        const name={ru:'Белк',en:'Belka',uk:'Білк',zh:'别尔卡'}[lang];
        const hidden=L.library.byId('rp_l01').hid;
        assert.ok(tr(hidden).includes(name) && tr(q.x).includes(name),lang+' vivarium name');
      }
      if(q.id==='rp_f02' || q.id==='rp_f04' || q.id==='rp_f05'){
        const expected={
          ru:[['меньше минуты'],['Двенадцать из двенадцати','крайний справа'],['шестьдесят']],
          en:[['less than a minute'],['Twelve out of twelve','far right'],['sixty']],
          uk:[['менше хвилини'],['Дванадцятеро з дванадцяти','крайній праворуч'],['шістдесят']],
          zh:[['不到一分钟'],['十二人','最右边'],['六十次']]
        }[lang][['rp_f02','rp_f04','rp_f05'].indexOf(q.id)];
        for(const clue of expected)assert.ok(tr(q.x).includes(clue),lang+' '+q.id);
      }
      if(q.id==='rp_f03'){
        for(const clue of {
          ru:['одиннадцатое марта','Бур','без номера'],
          en:['11 March','Bur','no number'],
          uk:['одинадцяте березня','Бур','без номера'],
          zh:['三月十一日','布尔','没有号码']
        }[lang]) assert.ok(tr(q.x).includes(clue),lang+' '+clue);
      }
      const arkClues={
        rka_p01:['Ручеёк','Little Brook','Струмочок','小溪'],
        rka_p03:['Бас и Тучка','Bass and Little Cloud','Бас і Хмарка','低音和小云'],
        rkb_f01:['Седьмой','Seven','Сьомий','七号'],
        rkb_f03:['сорок шесть шагов','Forty-six steps','сорок шість кроків','四十六步'],
        rkb_f05:['Двенадцатые сутки','Day twelve','Дванадцята доба','第十二天']
      };
      if(arkClues[q.id])assert.ok(tr(q.x).includes(arkClues[q.id][languages.indexOf(lang)]),lang+' '+q.id);
      const photoTitle=tr(q.t).replace(/^Снимок: /,'');
      const item=menu.items[i+1];
      assert.doesNotMatch(item.label,/Снимок: «Снимок:/);
      assert.ok(item.label.includes(photoTitle));
      item.fn();
      if(q.id==='rp_f01') assert.ok(!shown.x.includes(tr(L.library.byId('rp_l01').hid)));
      assert.ok(shown.title.includes(photoTitle));
      assert.ok(shown.x.includes(tr(q.a)));
      assert.ok(flat(shown.x).endsWith(flat(tr(q.x))));
      const seen=menu.opt.rebuild()[i+1];
      assert.notEqual(seen.label,item.label);
      seen.fn();
      labels.push(item.label,seen.label,shown.title,shown.x);
    }
    labels.push(menu.opt.rebuild()[0].label);
    assert.match(labels.at(-1),new RegExp(total+'.*'+total));
    for(const label of labels){
      assert.doesNotMatch(label,/\{\w+\}|undefined|\uFFFD/);
      if(lang==='en'||lang==='zh')assert.doesNotMatch(label,/\p{Script=Cyrillic}/u);
      if(lang==='uk')assert.doesNotMatch(label,/[ыэъё]/i);
    }
    assert.equal(xp,4*total);
    assert.equal(L.game.G.noteList.length,total);
    const save=JSON.stringify(L.game.G);
    L.game.G=JSON.parse(save);
    for(const next of [...languages,lang]){
      L.settings.language=next;
      for(const {src} of L.game.G.noteList){
        const q=L.library.byId(src.lib),raw=L.library.noteText(src);
        const view=L.library.readingDisplay(src,raw)||raw;
        assert.equal(view.t,L.i18n.text(q.t));
        assert.equal(view.a,L.i18n.text(q.a));
        assert.equal(flat(view.x),flat(L.i18n.text(q.x)));
      }
    }
    assert.equal(JSON.stringify(L.game.G),save);
    L.game.G=fresh();xp=0;
    const developed=L.library.develop(total);
    assert.equal(developed.length,total);
    for(const [i,q] of photos.entries()){
      assert.equal(developed[i].t,L.i18n.text(q.t));
      assert.equal(developed[i].x,flat(L.i18n.text(q.x)));
    }
    assert.equal(L.library.develop(5).length,0);
    assert.equal(xp,3*total);
    console.log(era,lang,'passed board, reading, rewards, saved archive references and developing');
  }
}
