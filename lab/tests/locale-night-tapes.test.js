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
  if (file === "js/locales.js" || file === "js/locale-library-legacy.js" || file.startsWith("js/locale-tapes-")) load(file);
}
const clues = {
  ru: ['Эхо','три','Дыхание','Семь','Вода','Там река'],
  en: ['Echo','four','Breathing','Nine','Water','river'],
  uk: ['Луна','чотири','Дихання','Сім','Вода','Там річка'],
  zh: ['回声','两个字','呼吸声','三个字','水','河']
};
const translate = s => L.i18n.text(s);
for (const id of ['ks_030','ks_033']) {
  const item = L.LIB.items.find(q => q.id === id);
  const original = JSON.stringify(item);
  for (const language of ['ru','en','uk','zh','ru']) {
    L.settings.language = language;
    const paragraphs = item.x.split('\n\n');
    for (const source of [item.t,item.a,...paragraphs]) {
      const value = translate(source);
      assert.ok(value.trim(), id);
      if (language === 'ru') assert.equal(value,source);
      else if (!(language === 'uk' && source === '«…сорок».')) assert.notEqual(value,source,language+' '+source);
      if (language === 'en' || language === 'zh') assert.doesNotMatch(value,/\p{Script=Cyrillic}/u);
      assert.doesNotMatch(value,/\uFFFD|undefined|\[object Object\]/);
    }
    const archive = translate(item.x);
    assert.equal(archive,paragraphs.map(translate).join('\n\n'));
    const words = clues[language];
    for (const word of id === 'ks_030' ? words.slice(0,4) : words.slice(4))
      assert.ok(archive.includes(word),language+' '+word);
    assert.equal(JSON.stringify(item),original);
  }
  console.log(id,'passed title, credits, paragraphs, archive and language round trip');
}
