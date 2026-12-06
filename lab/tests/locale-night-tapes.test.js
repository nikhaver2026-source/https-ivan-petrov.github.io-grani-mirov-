// Run with node lab/tests/locale-night-tapes.test.js. Tests text sent to readers,
// not device speech quality or recorded audio playback.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const L = {settings: {}};
const ctx = vm.createContext({window: {LAB: L}});
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const load = file => vm.runInContext(read(file), ctx, {filename: file});
load('js/library_texts.js');
for (const [,file] of read('index.html').matchAll(/<script src="(js\/locale[^"]+\.js)"/g)) {
  if (file === "js/locale-ark-museum.js" || file === "js/locales.js" || file === "js/locale-library-legacy.js" || file.startsWith("js/locale-tapes-")) load(file);
}
const clues = {
  ru: ['Эхо','три','Дыхание','Семь','Вода','Там река'],
  en: ['Echo','four','Breathing','Nine','Water','river'],
  uk: ['Луна','чотири','Дихання','Сім','Вода','Там річка'],
  zh: ['回声','两个字','呼吸声','三个字','水','河']
};
const translate = s => L.i18n.text(s);
load('js/library.js');
L.game = {G:{lib:{read:{}}}, advanceTime() {}};
let shown;
L.ui = {note(title,body) { shown = {title,body}; }};
const allTapes = L.LIB.items.filter(item => item.kind === 'tape');
const originalArk = allTapes.filter(q => q.id.startsWith('ks_'));
assert.equal(allTapes.length, 53);
assert.equal(originalArk.length, 14);
for (const item of allTapes) {
  for (const key of [item.t, item.a, item.x, ...item.x.split('\n\n')])
    assert.ok(L.i18n.hasExact(key), item.id + ': missing catalogue entry');
}
for (const item of originalArk) {
  const {id} = item;
  const original = JSON.stringify(item);
  for (const language of ['ru','en','uk','zh','ru']) {
    L.settings.language = language;
    const paragraphs = item.x.split('\n\n');
    for (const source of [item.t,item.a,...paragraphs]) {
      const value = translate(source);
      assert.ok(value.trim(), id);
      if (language === 'ru') assert.equal(value,source);
      else if (!(language === 'uk' && ['«…сорок».','«А вода?»','Пауза.'].includes(source))) assert.notEqual(value,source,language+' '+source);
      if (language === 'en' || language === 'zh') assert.doesNotMatch(value,/\p{Script=Cyrillic}/u);
      assert.doesNotMatch(value,/\uFFFD|undefined|\[object Object\]/);
    }
    const archive = translate(item.x);
    assert.equal(archive,paragraphs.map(translate).join('\n\n'));
    const ref = JSON.parse(JSON.stringify({note:'lib',lib:id}));
    const raw = L.library.noteText(ref);
    const display = L.library.readingDisplay(ref,raw);
    if (language === 'ru') {
      assert.equal(display,null);
      assert.equal(raw.x,item.x.replace(/\n\n/g,' '));
    } else {
      assert.equal(display.x,archive);
      assert.equal(display.t,translate(item.t));
      assert.equal(display.a,translate(item.a));
    }
    // Replay an already discovered reel through the actual reader.
    L.game.G.lib.read[id] = 1;
    shown = null;
    L.library.readText(item,null);
    const expected = display || raw;
    assert.ok(shown.title.includes(expected.t));
    assert.ok(shown.body.includes(expected.a));
    assert.ok(shown.body.replace(/\s+/g," ").endsWith(expected.x.replace(/\s+/g," ")), id+language);
    if (language === 'en' || language === 'zh')
      assert.doesNotMatch(shown.title + shown.body,/\p{Script=Cyrillic}/u);
    const continuity = {
      ru:[/вверх, вверх, вниз/,/три раза.*Свет в конце смены/s,/двадцать девятый.*Три с половиной.*номер семь.*полтора метра.*ноте соль/s],
      en:[/up, up, down/,/knock three times.*Light at the End of the Shift/s,/Twenty-Nine.*Three and a half.*Candidate Seven.*metre and a half.*below G/s],
      uk:[/вгору, вгору, вниз/,/стукають тричі.*Світло наприкінці зміни/s,/двадцять дев’ята.*Три з половиною.*номер сім.*півтора метра.*нижче за соль/s],
      zh:[/往上、再往上、往下/,/敲三下.*下班前的灯火/s,/二十九号.*三米半.*七号.*一米半.*比 G 稍低/s]
    }[language];
    const clueIndex = ['ks_026','ks_035','ks_031'].indexOf(id);
    if (clueIndex >= 0) assert.match(archive, continuity[clueIndex], id+language);
    const words = clues[language];
    for (const word of id === 'ks_030' ? words.slice(0,4) : id === 'ks_033' ? words.slice(4) : [])
      assert.ok(archive.includes(word),language+' '+word);
    assert.equal(JSON.stringify(item),original);
  }
  console.log(id,'passed title, credits, paragraphs, archive and language round trip');
}
