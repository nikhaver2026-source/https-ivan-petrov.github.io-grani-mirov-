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
  if(/^js\/locale(s|-(ark-museum|tapes-memory|photos-.*))\.js$/.test(f))load(f);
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
for ([era,level] of [['C',30],['O',51],['M',74]]) {
  const photos=L.LIB.items.filter(q=>q.kind==='photo' && q.era===era);
  assert.equal(photos.length,5);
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
      if(era==='O' || era==='M') {
        const index=Number(q.id.slice(-2))-1;
        assert.ok(tr(q.x).includes((era==='M' ? memoryClues : clues)[lang][index]),lang+' '+q.id);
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
      const item=menu.items[i+1];
      assert.ok(item.label.includes(tr(q.t)));
      item.fn();
      assert.ok(shown.title.includes(tr(q.t)));
      assert.ok(shown.x.includes(tr(q.a)));
      assert.ok(flat(shown.x).endsWith(flat(tr(q.x))));
      const seen=menu.opt.rebuild()[i+1];
      assert.notEqual(seen.label,item.label);
      seen.fn();
      labels.push(item.label,seen.label,shown.title,shown.x);
    }
    labels.push(menu.opt.rebuild()[0].label);
    assert.match(labels.at(-1),/5.*5/);
    for(const label of labels){
      assert.doesNotMatch(label,/\{\w+\}|undefined|\uFFFD/);
      if(lang==='en'||lang==='zh')assert.doesNotMatch(label,/\p{Script=Cyrillic}/u);
      if(lang==='uk')assert.doesNotMatch(label,/[ыэъё]/i);
    }
    assert.equal(xp,20);
    assert.equal(L.game.G.noteList.length,5);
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
    const developed=L.library.develop(5);
    assert.equal(developed.length,5);
    for(const [i,q] of photos.entries()){
      assert.equal(developed[i].t,L.i18n.text(q.t));
      assert.equal(developed[i].x,flat(L.i18n.text(q.x)));
    }
    assert.equal(L.library.develop(5).length,0);
    assert.equal(xp,15);
    console.log(era,lang,'passed board, reading, rewards, saved archive references and developing');
  }
}
