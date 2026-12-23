"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const lab = { K: (_touch, desktop) => desktop, desktop: true, ITEMS: {}, PARTS: [] };
const ctx = vm.createContext({ window: { LAB: lab }, document: { getElementById: () => null },
  setTimeout: () => 1, clearTimeout: () => {}, requestAnimationFrame: () => {}, console });
// Match the game's catalogue order, including authors shared with other media.
const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
const catalogues = Array.from(html.matchAll(/src="js\/(locale[^"]+)\.js"/g), m => m[1]);
for (const f of ["engine", "texts", "library_texts", ...catalogues, "library", "ui"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../js", f + ".js"), "utf8"), ctx, { filename: f + ".js" });
}

const speech = lab.Speech, synth = [];
let voice, src;
lab.AE.ensure = () => true;
lab.AE.setDuck = () => {};
lab.AE.ctx = {
  createBuffer: () => ({ duration: 0.001, getChannelData: () => new Float32Array(1) }),
  createBufferSource: () => (src = { connect() {}, start() {}, stop() {} })
};
speech.backend = "espeak";
speech.espSt = "ready";
speech.esp = {
  set_voice(v) { voice = v; }, set_rate() {}, set_pitch() {}, get_samplerate() { return 22050; },
  synthesize(t, data) { synth.push({ voice, input: t, chunk: speech.cur.text, locale: speech.cur.item.speechLocale }); data(new Int16Array(1)); }
};
function finish() {
  for (let i = 0; speech.cur; ++i) {
    assert.ok(i < 100, "speech queue did not drain");
    src.onended();
  }
  return synth.splice(0);
}
function checkUk(chunks) {
  assert.ok(chunks.length > 0);
  for (const c of chunks) {
    assert.equal(c.voice, "uk");
    assert.equal(c.locale, "uk");
    assert.equal(c.input, c.chunk);
  }
  return chunks.map(c => c.input).join(" ");
}
let room = {}, xp = 0;
lab.settings.language = "uk";
lab.agen = { eraOf: () => "C" };
lab.game = {
  G: { L: 12, F: 1, tut: {}, notes: {}, noteList: [], stats: {}, weapons: [], armors: [], implants: [], inv: {}, ammo: {}, samples: {} },
  entered: true, CUR: { fl: { objs: [], doors: [], rooms: [] }, fs: {} },
  advanceTime() {}, gainXP(n) { xp += n; }, bodyApply() {}, objState: () => room, placeName: () => "Test",
  activeQuests: () => [], docInfo: n => ({ ...n, ...lab.library.noteText(n.src) }),
  archivedNoteForDisplay(n, raw) { raw = raw || this.docInfo(n); return lab.library.readingDisplay(n.src, raw) || raw; }
};
function select(match) {
  const w = lab.ui.top();
  w.i = w.items.findIndex(match);
  assert.ok(w.i >= 0, w.title);
  lab.ui.activate();
  return finish();
}
function readAt(id, fixture, context) {
  lab.ui.closeAll();
  room = { ["lib_" + fixture]: [id], memo: 0 };
  if (context) room.libc = { [id]: context };
  lab.library.act({ id: "speech-test" }, {}, "lib", { lib: fixture });
  finish();
  const w = lab.ui.top();
  w.i = 1;
  lab.ui.activate();
  return finish();
}
const clue = /двох крапок|дві крапки/iu;
function checkSign(chunks) {
  const line = checkUk(chunks);
  assert.match(line, /[іїє]/u);
  assert.match(line, /«ё»/u);
  assert.match(line, clue);
}
checkSign(readAt("c_e05", "exhibit"));
assert.equal(lab.game.G.noteList[0].id, "lib:c_e05");
const savedXP = xp;
lab.game.G = JSON.parse(JSON.stringify(lab.game.G));
assert.ok(!Object.hasOwn(lab.game.G.noteList[0].src, "speechLocale"), "speech locale is not persisted in saves");
lab.ui.closeAll();
lab.ui.inventory(0, true);
select(it => it.label.startsWith("Архив документов"));
select(it => it.id === "archive-all");
checkSign(select(it => it.label.includes("Перша табличка")));
assert.equal(xp, savedXP);

const w = lab.ui.top();
const clueIndex = w.items.findIndex(it => typeof it.label === "string" && it.label.includes("«ё»"));
assert.ok(clueIndex >= 0);
lab.ui.move(clueIndex - w.i);
assert.match(checkUk(finish()), /«ё»/u);
assert.match(checkUk(select(it => it.label.includes("«ё»"))), /«ё»/u);

for (const [id, fixture] of [["c_p01", "paper"], ["c_b19", "shelf"]]) checkUk(readAt(id, fixture));

// The implicit path still detects a genuinely Russian fallback and standalone
// self-names in the picker, even while the interface is Ukrainian.
lab.ui.closeAll();
lab.say("Здесь не было русского перевода. Шёпот, съём и выход.");
assert.ok(finish().every(c => c.voice === "ru"));
for (const [label, expected] of [["Русский", "ru"], ["English", "en"], ["Українська", "uk"], ["简体中文", "cmn"]]) {
  lab.say(label + ".");
  const spoken = finish();
  assert.equal(spoken.length, 1);
  assert.equal(spoken[0].voice, expected);
}
console.log("OK: Ukrainian exhibit, newspaper and alphabet book, archive reload, swipes, unchanged synth input and picker/fallback");

// Exercise the same menu and note reader with a document from each narrator.
for (const id of ["rka_d01","rka_d02","rka_d03","rka_d04","rka_d05","rka_d06","rka_d07","rka_d08","rka_d09","rka_d10","rka_d11","rka_d12","rka_d13","rka_d14","rka_d15","rka_d16","rkb_d01","rkb_d02","rkb_d03","rkb_d04","rkb_d05","rkb_d06","rkb_d07","rkb_d08","rkb_d09","rkb_d10","rkb_d11","rkb_d12","rkb_d13","rkb_d14","rkb_d15","rkb_d16","rm_d01","rm_d02","rm_d03","rm_d04","rm_d05","rm_d06","rm_d07","rm_d08","rm_d09","rm_d10","rm_d11","rm_d12","rm_d13","rm_d14","rm_d15","rm_d16","ro_d01","ro_d02","ro_d03","ro_d04","ro_d06","ro_d07","ro_d08","ro_d09","ro_d10","ro_d11","ro_d12","ro_d13","ro_d14","ro_d15","ro_d16","rp_d01","rp_d02","rp_d03","rp_d04","rp_d05","rp_d06","rp_d07","rp_d08","rp_d09","rp_d10","rp_d11","rp_d12","rp_d13","rp_d14","rp_d15","rp_d16","rc_d01","rc_d02","rc_d03","rc_d04","rc_d05","rc_d06","rc_d07","rc_d08","rc_d09","rc_d10","rc_d11","rc_d12","rc_d13","rc_d14","rc_d15","rc_d16","p_d01", "p_d02", "p_d03", "p_d04", "p_d05", "p_d06", "p_d07", "p_d08", "p_d09", "p_d10", "p_d11", "p_d12", "p_d13", "p_d14", "p_d15", "p_d16", "p_d17", "kd_001", "kd_002", "kd_003", "kd_004", "kd_005", "kd_006", "kd_007", "kd_008", "kd_009", "kd_010", "kd_011", "kd_012", "kd_013", "kd_014", "kd_015", "kd_016", "kd_017", "kd_018", "kd_019", "kd_020", "kd_021", "kd_022", "kd_029", "kd_030", "kd_031", "kd_032", "kd_035", "kd_036", "kd_037", "kd_038", "kd_039", "kd_040", "kd_042", "kd_043", "kd_044", "kd_045", "kd_046", "kd_047", "kd_048", "kd_049", "kd_050", "kd_051", "kd_052", "kd_053", "kd_055", "kd_056", "kd_057", "kd_058", "kd_059", "kd_062", "kd_063", "kd_064", "m_d09", "m_d10", "m_d13", "m_d05", "m_d06", "m_d07", "m_d08", "m_d11", "m_d12", "m_d01", "m_d02", "m_d03", "m_d04", "o_d01", "o_d02", "o_d03", "o_d07", "o_d08", "o_d09", "o_d10", "o_d11", "o_d12", "o_d13", "o_d06", "kd_026", "kd_027", "kd_028", "kd_023", "kd_024", "kd_025", "ri_d07", "ri_d08", "ri_d09", "ri_d10", "ri_d11", "ri_d12", "ri_d13", "ri_d14", "ri_d15", "ri_d16", "i_d01", "i_d02", "i_d03", "i_d04", "i_d07", "i_d08", "i_d09", "i_d10"]) {
  const q = lab.LIB.items.find(record => record.id === id);
  lab.agen.eraOf = () => q.era[0];
  const initialLevel=lab.game.G.L;
  const cradle = id.startsWith("rc_d");
  const arkDoc=/^rk[ab]_d/.test(id);
  const mechanismDoc=id.startsWith("rm_d");
  const reflectionDoc=id.startsWith("ro_d");
  const foothillDoc=id.startsWith("rp_d");
  if (cradle || id.startsWith("p_d") || arkDoc || mechanismDoc || reflectionDoc || foothillDoc) lab.game.G.L=q.minL;
  const checkReader = (language, revealed) => {
    lab.settings.language = language;
    const chunks = readAt(id, "docs");
    assert.ok(chunks.length, id);
    for (const c of chunks) {
      assert.equal(c.voice, language === "zh" ? "cmn" : language, id);
      assert.equal(c.locale, language, id);
      assert.equal(c.input, c.chunk, id);
    }
    const spoken = chunks.map(c => c.input).join(" ").replace(/\s+/g, "");
    if (id === "p_d08") {
      const quote=lab.i18n.text(q.x).match(/[“«]([^”»]+)[”»]/u)[1].replace(/\s+/g,"");
      assert.equal(spoken.split(quote).length-1,2,"Both occurrences must reach speech in "+language);
    }
    if (q.hid) assert.equal(spoken.includes(lab.i18n.text(q.hid).replace(/\s+/g, "")), revealed);
    for (const field of [q.t, q.a, q.x]) {
      const translated = lab.i18n.text(field);
      if (id==="rkb_d05" && language==="uk" && field===q.a) {
        assert.ok(lab.i18n.hasExact(field),id);
        assert.equal(translated,"ОКО",id);
      } else assert.notEqual(translated, field, id);
      assert.ok(spoken.includes(translated.replace(/\s+/g, "")), id + " " + language + " " + field.slice(0, 24));
    }
  };
  for (const language of ["en", "uk", "zh"]) checkReader(language, false);
  if (foothillDoc || reflectionDoc || mechanismDoc || arkDoc || cradle || id.startsWith("p_d")) {
    const earned=xp;
    lab.game.G=JSON.parse(JSON.stringify(lab.game.G));
    lab.game.G.L=foothillDoc ? (q.era==="PM" ? 80 : 20) : reflectionDoc ? (q.era==="OM" ? 80 : 60) : mechanismDoc ? 80 : arkDoc ? 10 : q.era.includes("M") ? 61 : cradle ? 40 : 20;
    lab.agen.eraOf=()=>q.era.slice(-1);
    for (const language of ["zh","uk","en"]) checkReader(language, false);
    assert.equal(xp,earned);
    lab.game.G.L=(arkDoc || mechanismDoc || reflectionDoc || foothillDoc) ? q.minL : initialLevel;
  }
  if (q.era === "KO") {
    lab.agen.eraOf = () => "O";
    for (const language of ["zh", "en", "uk"]) checkReader(language, false);
  }
  if (q.hid) {
    assert.equal(lab.library.reveal(id).x, lab.i18n.text(q.hid));
    lab.game.G = JSON.parse(JSON.stringify(lab.game.G));
    for (const language of ["uk", "zh", "en"]) checkReader(language, true);
  }
  if (arkDoc || mechanismDoc || reflectionDoc || foothillDoc) lab.game.G.L=initialLevel;
}
console.log("OK: Archive document reader passes localized titles, authors and bodies to the chosen synth voice");

// The linked document is found by a Russian surname in the source. All visible
// fields and the spoken link must use the language selected after the reload.
lab.ui.closeAll();
const signs = [
  {ru:"Шахматная комната РУ-4 № 2",en:"RU-4’s chess room number 2",uk:"Шахова кімната РУ-4 номер 2",zh:"RU-4 的国际象棋室2号"},
  {ru:"Камера при реакторе «Котси» № 2",en:"Chamber by the Kotsi reactor number 2",uk:"Камера біля реактора «Котсі» номер 2",zh:"科齐反应堆旁的房间2号"}
];
const saved = JSON.parse(JSON.stringify(lab.game.G));
const findRecord = id => saved.noteList.find(n => n.id === "lib:" + id);
saved.noteList = [
  { ...findRecord("kd_016"), L: 3, F: 12, dname: "«Ковчег»", pl: "помещение «" + signs[1].ru + "»" },
  { ...findRecord("ri_d10"), L: 84, F: 9, dname: "«Исток»", pl: "коридор у двери «Кладовая»" }
];
const beforeArchive = JSON.stringify(saved.noteList), beforeXP = xp;
lab.game.G = JSON.parse(JSON.stringify(saved));
const expected = {
  en: [/Archive documents.*The Wellspring.*level 84, floor 9.*corridor by the door to Supply closet/i, /Related: “Observation Record.*Professor Vetrov/],
  uk: [/Архівні документи.*Витік.*рівень 84, поверх 9.*коридор біля дверей приміщення «Комора»/, /Пов’язаний документ: «Карта спостереження.*Професор Вєтров/],
  zh: [/档案文件.*源泉.*第 84 级，第 9 层.*通往储藏室的门旁走廊/, /关联文档：《观察记录.*韦特罗夫教授/],
  ru: [/Документы архива.*Исток.*уровень 84, этаж 9.*коридор у двери Кладовая/, /Связано: Карта наблюдения.*Профессор Ветров/]
};
function checkVoice(chunks, language) {
  assert.ok(chunks.length);
  for (const c of chunks) assert.equal(c.voice, language === "zh" ? "cmn" : language, c.input);
  const line = chunks.map(c => c.input).join(" ");
  if (language === "en" || language === "zh") assert.doesNotMatch(line, /\p{Script=Cyrillic}/u);
  return line;
}
function archiveMenu() {
  lab.ui.closeAll();
  lab.ui.inventory(0, true);
  select(it => it.label.startsWith("Архив документов"));
}
for (const lang of ["en", "uk", "zh", "ru"]) {
  lab.settings.language = lang;
  const tr = lab.i18n.text;
  const title = id => tr(lab.LIB.items.find(q => q.id === id).t);
  archiveMenu();
  const heard = checkVoice(select(it => it.id === "archive-all"), lang);
  assert.match(heard, expected[lang][0]);
  const entry = lab.ui.top().items.find(it => it.label.includes(title("kd_016")));
  assert.ok(entry.label.includes(tr("Дирекция объекта")));
  assert.ok(entry.label.includes(tr("уровень 3, этаж 12")));
  const room = signs[1][lang];
  assert.ok(entry.label.includes(room),entry.label);
  const src={note:"libhid",w:"сейфа",n:27,r:signs[1].ru,c:"0074"};
  const secret=lab.library.readingDisplay(src,lab.library.noteText(src)) || lab.library.noteText(src);
  assert.ok(secret.x.includes(room),secret.x);
  assert.match(secret.x,/27.*0 0 7 4/);
  checkVoice(select(it => it === entry), lang);
  const w = lab.ui.top();
  const at = w.items.findIndex(it => it.label.includes(title("ri_d10")));
  assert.ok(at >= 0);
  lab.ui.move(at - w.i);
  assert.match(checkVoice(finish(), lang), expected[lang][1]);
  checkVoice(select(it => it === w.items[at]), lang);
  assert.equal(lab.game.G.lastDoc, "lib:ri_d10");
  for (const [group, key] of [["По глубине", "«Ковчег»"], ["По категории", "Документы архива"], ["По автору", "Профессор Ветров"]]) {
    archiveMenu();
    checkVoice(select(it => it.label === group), lang);
    assert.ok(lab.ui.top().items.some(it => it.label.startsWith(tr(key) + ": ")), group + " " + lang);
  }
  assert.equal(JSON.stringify(lab.game.G.noteList), beforeArchive);
  assert.equal(xp, beforeXP);
}
console.log("OK: archive metadata, depth, category, author, linked navigation and speech after language changes");

for (const file of ["data", "world", "annex_gen"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../js", file + ".js"), "utf8"), ctx);
}
Object.assign(lab.game.G, { seed: 77, L: 3, F: 3 });
lab.agen.eraOf = () => "K";
const base = lab.floorNo(3, 3) * 512;
for (const id of ["o_d04","o_d05","o_d14","p_d18","p_d19","p_d20","p_d21","p_d22","kd_033", "kd_034", "kd_041", "kd_054", "kd_060", "kd_061", "kd_065", "kd_066", "kd_067", "kd_068", "kd_069", "kd_070"]) for (const signer of [0,1]) {
  const foothills = id.startsWith("p_d");
  const mirror = id.startsWith("o_d");
  lab.game.G.L = mirror ? 49 : foothills ? 19 : 3;
  lab.agen.eraOf = () => mirror ? "O" : foothills ? "P" : "K";
  const personBase = mirror || foothills ? lab.floorNo(lab.game.G.L,3)*512 : base;
  const c = { a: [personBase, "оператор", 1], t: [personBase+1, "врач", signer], s: [personBase+2, "техник", 0],
    wd: 5, tm: 605, rn: mirror ? "Комната чужих шагов № 2" : foothills ? "Ламповая № 2" : "Кладовая", n1: 37, n2: 16, e: lab.agen.eraOf() };
  if (id==="p_d22") {
    lab.settings.language="ru";
    const spoken=readAt(id,"docs",c).map(chunk=>chunk.input).join(" ");
    assert.match(spoken,/Ламповая номер 2.*комната номер 37/s);
    assert.doesNotMatch(spoken,/№/);
  }
  for (const lang of ["uk", "zh", "en"]) {
    lab.settings.language = lang;
    const chunks = readAt(id, "docs", c);
    const ref = { note: "lib", lib: id, c };
    const item = lab.library.readingDisplay(ref, lab.library.noteText(ref));
    if (lang === "uk" && signer && (id === "kd_034" || id === "kd_041")) {
      assert.equal(item.a, id === "kd_041" ? "Чергова в укритті" : "Старша укриття");
      assert.ok(chunks.map(c=>c.input).join(" ").includes(item.a));
    }
    assert.ok(chunks.length > 1);
    for (const chunk of chunks) {
      assert.equal(chunk.locale, lang);
      assert.equal(chunk.voice, lang === "zh" ? "cmn" : lang);
      assert.equal(chunk.input, chunk.chunk);
    }
    const spokenText = chunks.map(c => c.input).join("").replace(/\s/g, "");
    if (id==="p_d22") {
      assert.ok(spokenText.includes({en:"Lamproomnumber2",uk:"Лампованомер2",zh:"矿灯房2号"}[lang]));
      assert.doesNotMatch(spokenText,/№/);
    }
    if (id==="p_d20" || id==="p_d21") assert.match(spokenText,/02:05/);
    for (const field of [item.t, item.a, item.x]) assert.ok(spokenText.includes(field.replace(/\s/g, "")), id + lang);
  }
}
console.log("OK: seeded personnel and shelter reports reach the selected voice in full");

lab.agen.eraOf = () => "M";
lab.game.G.L = 70;
const machineBase = lab.floorNo(70, 3) * 512;
for (const sign of signs) for (const id of ["m_d14","m_d15","m_d16"]) {
  const c={a:[machineBase,"инспектор приёмки",0],t:[machineBase+1,"учётчик благодарностей",0],s:[machineBase+2,"часовщик",0],
    n1:39,wd:1,tm:665,rn:sign.ru,e:"M"};
  for (const lang of ["en","uk","zh"]) {
    lab.settings.language=lang;
    const chunks=readAt(id,"docs",c);
    const roomLabel=sign[lang];
    assert.ok(chunks.map(x=>x.input).join(" ").includes(roomLabel),id+" "+lang);
    const ref={note:"lib",lib:id,c};
    const item=lab.library.readingDisplay(ref,lab.library.noteText(ref));
    assert.ok(chunks.length>1);
    for(const chunk of chunks){
      assert.equal(chunk.locale,lang);
      assert.equal(chunk.voice,lang==="zh"?"cmn":lang);
      assert.equal(chunk.input,chunk.chunk);
    }
    const spoken=chunks.map(x=>x.input).join("").replace(/\s/g,"");
    for(const field of [item.t,item.a,item.x]) assert.ok(spoken.includes(field.replace(/\s/g,"")),id+" "+lang);
  }
}

// Read from the shelves after loading a save in another language.
const reflectionBooks = lab.LIB.items.filter(q=>q.kind==="book" && /^o_b[0-9]+$/.test(q.id));
const wellspringBooks = lab.LIB.items.filter(q=>q.kind==="book" && /^i_b[0-9]+$/.test(q.id));
assert.equal(reflectionBooks.length,24);
assert.equal(wellspringBooks.length,22);
const memoryBooks = ["m_b01","m_b02","m_b03","m_b04","m_b05","m_b06","m_b07","m_b08","m_b09","m_b10","m_b11","m_b12","m_b13","m_b14","m_b15","m_b16","m_b17","m_b18","m_b19","m_b20","m_b21","m_b22","m_b23","m_b24"].map(id=>lab.LIB.items.find(q=>q.id===id));
const foothillsBooks = ["p_b01","p_b02","p_b03","p_b04","p_b05","p_b06","p_b07","p_b08","p_b09","p_b10","p_b11","p_b12","p_b13","p_b14","p_b15","p_b16","p_b17","p_b18","p_b19","p_b20","p_b21","p_b22"].map(id=>lab.library.byId(id));
// A sentence-ending quote belongs to the current utterance, even when
// a following sentence is long enough to start a new speech buffer.
for (const [lang, end, next] of [
  ["en", "“Ease off.”", "The driller shrugged."],
  ["uk", "«Хто там?»", "Старий озирнувся."],
  ["ru", "«Стой!».", "Он остановился."],
  ["zh", "“慢点。”", "司钻耸耸肩。"],
  ["zh", "「谁？」", "没人回答。"]
]) {
  const prefix = (lang === "zh" ? "响" : lang === "en" ? "a" : "а").repeat(158);
  const chunks = speech._chunk(prefix + end + next, lang);
  assert.deepEqual(Array.from(chunks), [prefix + end, next]);
}
assert.equal(foothillsBooks.length,22);
assert.deepEqual(foothillsBooks.map(q=>q.id),Array.from(lab.LIB.items.filter(q=>q.kind==="book" && q.id.startsWith("p_b")),q=>q.id).sort());
for (const book of [...reflectionBooks,...wellspringBooks,...memoryBooks,...foothillsBooks]) {
  lab.agen.eraOf = () => book.era[0];
  lab.game.G.L = book.minL || (book.era[0]==="P" ? 11 : 61);
  const id = book.id;
  let earned;
  for (const lang of ["en", "uk", "zh", "ru", "en"]) {
    lab.settings.language = lang;
    const chunks = readAt(id, "shelf");
    const spoken = checkVoice(chunks, lang).replace(/\s+/g, "");
    // Russian uses the default locale and normalises quotation marks and dashes.
    const forVoice = text => lang === "ru" ? speech.espClean(text, "ru") : text;
    for (const chunk of chunks) {
      assert.doesNotMatch(chunk.chunk, /^[”»」』]/u, id+" "+lang);
      assert.equal(chunk.locale, lang === "ru" ? null : lang);
      assert.equal(chunk.input, forVoice(chunk.chunk));
    }
    if (id==="m_b15") {
      assert.match(lab.i18n.text(book.x),/ \/ |／/);
      assert.doesNotMatch(spoken, /[\/／]/);
      assert.match(spoken,{
        en:/dreamsdrawnigh,.*tin,downpipe/,
        uk:/цісни,приходять/,
        ru:/каксны,приходят/,
        zh:/成吨寂静，花岗岩/
      }[lang]);
    }
    for (const field of [book.t, book.a, book.x]) {
      if (id==="m_b15" && field===book.x) {
        const verse = s => s.replace(/[\s,，/／]/gu,"");
        assert.ok(verse(spoken).includes(verse(forVoice(lab.i18n.text(field)))),lang);
        continue;
      }
      assert.ok(spoken.includes(forVoice(lab.i18n.text(field)).replace(/\s+/g, "")), id + " " + lang);
    }
    if (earned == null) earned = xp;
    assert.equal(xp, earned);
    lab.game.G = JSON.parse(JSON.stringify(lab.game.G));
    const entries = lab.game.G.noteList.filter(n => n.src?.lib === id);
    assert.equal(entries.length, 1);
    const ref = entries[0].src;
    assert.equal(lab.library.noteText(ref).t, book.t);
    if (id==="m_b15") {
      ctx.document.body = { setAttribute() {} };
      lab.ui.setScreen("menu");
      archiveMenu();
      select(it => it.id === "archive-all");
      const opened = select(it => it.label.includes(lab.i18n.text(book.t)));
      assert.doesNotMatch(checkVoice(opened,lang),/[\/／]/);
      const w = lab.ui.top();
      const k = w.items.findIndex(it => / \/ |／/.test(it.label));
      assert.ok(k>=0);
      lab.ui.move(k-w.i);
      assert.doesNotMatch(checkVoice(finish(),lang),/[\/／]/);
      for (const key of ["repeat","all"]) {
        lab.ui.key(key);
        assert.doesNotMatch(checkVoice(finish(),lang),/[\/／]/);
      }
      assert.equal(xp,earned);
    }
    const display = lab.library.readingDisplay(ref, lab.library.noteText(ref));
    if (lang === "ru") {
      assert.equal(display, null);
      assert.equal(lab.library.noteText(ref).x, book.x.replace(/\s+/g, " ").trim());
      continue;
    }
    assert.equal(display.speechLocale, lang);
    assert.equal(display.x, lab.i18n.text(book.x));
  }
}

for (const id of ["c_b17","c_b18","c_b24","m_p03"]) {
  lab.agen.eraOf = () => id==="m_p03" ? "M" : "C";
  lab.game.G.L = id==="m_p03" ? 61 : 30;
  for (const lang of ["ru","en","uk","zh"]) {
    lab.settings.language = lang;
    const heard = checkVoice(readAt(id,id==="m_p03"?"paper":"shelf"),lang);
    assert.doesNotMatch(heard, /[\/／]/,id+" "+lang);
  }
}
lab.ui.closeAll();
lab.settings.language="en";
lab.ui.note("Ratios","Use 1 / 2 and 3/4.",null,{speechLocale:"en"});
assert.ok(checkVoice(finish(),"en").includes("1 / 2 and 3/4"));
lab.ui.closeAll();
console.log("OK: verse pauses on the shelf, in the archive and on repeat, arithmetic unchanged");

lab.agen.eraOf = () => "O";
lab.game.G.L = 49;
// Match the game's bodyApply message and load the real perk catalogue.
// An empty bodyApply stub and missing achievements hide both trailing notices.
vm.runInContext(fs.readFileSync(path.join(__dirname, "../js/ach.js"), "utf8"), ctx);
lab.ach.ev = () => {};
lab.game.plural = (n, one, few) => n === 1 ? one : few;
lab.game.bodyApply = (d, messages) => messages.push("Нейронагрузка " + (50 + d.neuro) + ".");
lab.game.journal = t => lab.game.G.journal.unshift("День 14, 09:05 — " + t);
function freshReader(language, category, count, perks = {}) {
  lab.settings.language = language;
  Object.assign(lab.game.G, { notes:{}, noteList:[], journal:[], perks, lib:{cnt:{[category]: count}} });
}
// Verify the complete story reaches the synthesizer, including the last clue.
const arkMysteries=["kf_001"];
lab.agen.eraOf=()=>"K";
lab.game.G.L=3;
for(const lang of ["en","uk","zh","ru"]){
  freshReader(lang,"detective",0);
  for(const [i,id] of arkMysteries.entries()){
    const q=lab.library.byId(id);
    const compact=s=>s.replace(/[^\p{L}\p{N}]/gu,"");
    const text=compact(lab.i18n.text(q.x));
    const first=checkVoice(readAt(id,"shelf"),lang);
    assert.ok(compact(first).includes(text),lang+" "+id+" first");
    const after=xp;
    lab.game.G=JSON.parse(JSON.stringify(lab.game.G));
    const again=checkVoice(readAt(id,"shelf"),lang);
    assert.ok(compact(again).includes(text),lang+" "+id+" repeat");
    archiveMenu();
    select(it=>it.id==="archive-all");
    const replay=checkVoice(select(it=>it.label.includes(lab.i18n.text(q.t))),lang);
    assert.ok(compact(replay).includes(text),lang+" "+id+" archive");
    assert.equal(lab.game.G.lastDoc,"lib:"+id);
    assert.equal(xp,after);
    assert.equal(lab.game.G.lib.cnt.detective,i+1);
    assert.equal(lab.game.G.noteList.length,i+1);
    assert.equal(lab.game.G.perks.searcher,i<2?undefined:1);
    assert.equal(lab.game.G.journal.length,i<2?0:1);
  }
}
lab.agen.eraOf = () => "M";
lab.game.G.L = 61;
for (const [id, category, value] of [
  ["p_b14","songs",38], ["p_b15","songs",38],
  ["p_b16","fiction",38], ["p_b17","fiction",38], ["p_b18","fiction",38],
  ["p_b19","children",40], ["p_b20","children",40],
  ["p_b21","history",44], ["p_b22","memoir",42],
  ["m_b14","fiction",38], ["m_b15","poetry",38],
  ["m_b16","cook",42], ["m_b17","humor",34],
  ["m_b18","nature",40], ["m_b19","philosophy",40], ["m_b24","sleep",44]
]) {
  const era = lab.library.byId(id).era[0];
  lab.agen.eraOf = () => era;
  lab.game.G.L = lab.library.byId(id).minL || (era === "P" ? 11 : 61);
  for (const lang of ["ru","en","uk","zh"]) {
    freshReader(lang,category,0);
    const label = {ru:"Нейронагрузка ",en:"Neural strain: ",uk:"Нейронавантаження: ",zh:"神经负荷为"}[lang];
    const before = xp;
    const first = checkVoice(readAt(id,"shelf"),lang);
    assert.ok(first.includes(label + value),id+" "+lang+" "+first.slice(-140));
    assert.ok(xp > before);
    const after = xp;
    lab.game.G = JSON.parse(JSON.stringify(lab.game.G));
    if (id === "m_b18") {
      lab.agen.eraOf = () => "I";
      lab.game.G.L = 81;
    }
    const repeat = checkVoice(readAt(id,"shelf"),lang);
    if (id === "m_b18") {
      assert.match(repeat,{ru:/сухими листьями/,en:/dry leaves/,uk:/сухе листя/,zh:/干枯的树叶/}[lang]);
      lab.agen.eraOf = () => "M";
      lab.game.G.L = 61;
    }
    assert.ok(!repeat.includes(label));
    assert.equal(xp,after);
    assert.equal(lab.game.G.lib.cnt[category],1);
  }
}
lab.agen.eraOf = () => "O";
lab.game.G.L = 49;
for (const lang of ["en","uk","zh","ru"]) {
  freshReader(lang, "humor", 0);
  const effect = checkVoice(readAt("o_b10","shelf"),lang);
  assert.match(effect, {en:/Neural strain.*34/,uk:/Нейронавантаження.*34/,zh:/神经负荷.*34/,ru:/Нейронагрузка 34/}[lang]);
  const skill = {en:"Keen Instinct",uk:"Чуття",zh:"敏锐直觉",ru:"Чутьё"}[lang];
  for (const n of [0,1,2]) {
    freshReader(lang, "detective", n);
    const heard = checkVoice(readAt("o_b04","shelf"),lang);
    assert.ok(heard.includes(skill),lang);
    if (n<2) {
      assert.ok(heard.includes(String(2-n)));
      if (lang === "ru") assert.ok(heard.includes(n === 0 ? "Ещё 2 детектива" : "Ещё 1 детектив"));
      assert.ok(!lab.game.G.perks.searcher);
    } else {
      assert.equal(lab.game.G.perks.searcher,1);
      assert.deepEqual(lab.game.G.journal,["День 14, 09:05 — Умение из книг: «Чутьё»."]);
      const again=checkVoice(readAt("o_b04","shelf"),lang);
      assert.ok(!again.includes(skill));
      assert.equal(lab.game.G.journal.length,1);
    }
  }
  freshReader(lang,"detective",2,{searcher:1});
  const known=checkVoice(readAt("o_b04","shelf"),lang);
  assert.match(known,{en:/already have/,uk:/У вас уже є/,zh:/已掌握/,ru:/у вас уже есть/}[lang]);
  assert.equal(lab.game.G.journal.length,0);
}

const journalEntries = Object.values(lab.ach.PERKS).map(p => "День 14, 09:05 — Умение из книг: «" + p.n + "».");
lab.game.G.journal = JSON.parse(JSON.stringify(journalEntries));
for (const lang of ["uk", "zh", "ru", "en"]) {
  lab.settings.language = lang;
  const tr = lab.i18n.text;
  for (const [i, p] of Object.values(lab.ach.PERKS).entries()) {
    assert.ok(lab.i18n.hasExact(p.n) && lab.i18n.hasExact(p.d),p.n);
    const label = tr(journalEntries[i]);
    assert.ok(label.includes("14") && label.includes("09:05") && label.includes(tr(p.n)),label);
    if(lang==="en"||lang==="zh")assert.doesNotMatch(label+tr(p.d),/\p{Script=Cyrillic}/u);
    if(lang==="uk")assert.doesNotMatch(label+tr(p.d),/[ыэёъ]/iu);
  }
  lab.ui.closeAll();
  lab.ui.inventory(0,true);
  select(it => it.label === "Журнал");
  const first = checkVoice(select(it => it.label === journalEntries[0]), lang);
  assert.ok(first.includes(tr(lab.ach.PERKS.searcher.n)), first);
  assert.deepEqual(lab.game.G.journal,journalEntries);
}

for (const [id, genre, limit, key] of [
  ["m_b24", "sleep", 3, "sleeper"],
  ["p_b13", "acoustic", 3, "quiet"],
  ["p_b11", "med", 4, "medic"], ["p_b12", "med", 4, "medic"],
  ["p_b09", "blast", 3, "sapper"], ["p_b10", "blast", 3, "sapper"],
  ["m_b20", "shoot", 3, "sharp"], ["m_b21", "blast", 3, "sapper"],
  ["m_b09", "trade", 3, "trader"], ["m_b10", "trade", 3, "trader"],
  ["o_b11", "acoustic", 3, "quiet"], ["o_b17", "acoustic", 3, "quiet"], ["o_b18", "acoustic", 3, "quiet"], ["o_b12", "med", 4, "medic"],
  ["i_b04", "med", 4, "medic"], ["i_b05", "med", 4, "medic"], ["o_b23", "sleep", 3, "sleeper"]
]) {
  const book = lab.library.byId(id);
  lab.agen.eraOf = () => book.era[0];
  lab.game.G.L = book.minL || ({M:61,O:49,I:81,P:11})[book.era[0]];
  const skill = lab.ach.PERKS[key];
  for (const lang of ["ru","en","uk","zh"]) {
    for (let n=0; n<limit; n++) {
      freshReader(lang,genre,n);
      const spoken = checkVoice(readAt(id,"shelf"),lang);
      const name = lab.i18n.text(skill.n);
      const tail = spoken.slice(spoken.lastIndexOf(name));
      assert.ok(spoken.includes(name), id + " " + lang);
      assert.equal(lab.game.G.lib.cnt[genre],n+1);
      if (n+1===limit) {
        // checkVoice inserts a space between chunks, including after a Chinese full stop.
        const joined = s => lang==="zh" ? s.replace(/。 +/g,"。") : s;
        assert.ok(joined(tail).includes(joined(lab.i18n.text(skill.d))),tail);
        assert.equal(lab.game.G.perks[key],1);
        assert.equal(lab.game.G.journal.length,1);
        const awarded = JSON.stringify(lab.game.G.journal);
        lab.game.G = JSON.parse(JSON.stringify(lab.game.G));
        const repeat = checkVoice(readAt(id,"shelf"),lang);
        assert.equal(JSON.stringify(lab.game.G.journal),awarded);
        assert.equal(lab.game.G.lib.cnt[genre],limit);
        assert.ok(!joined(repeat).includes(joined(lab.i18n.text(skill.d))));
      } else {
        const left = limit-n-1;
        const phrase = {en:"Books left to unlock "+name+": "+left, uk:"залишилося прочитати книжок: "+left,
          zh:"再读"+left+"本书",ru:"Ещё "+left+" книг"}[lang];
        assert.ok(spoken.includes(phrase),spoken.slice(-180));
        assert.equal(lab.game.G.perks[key],undefined);
      }
    }
  }
}

// The same surveyor’s book appears at both depths. Only the third distinct
// title earns the perk. Keep its journal entry in the original save language.
for (const lang of ["ru","en","uk","zh"]) {
  freshReader(lang,"blast",0);
  const next={ru:"zh",zh:"uk",uk:"en",en:"ru"}[lang];
  const route=[
    [11,"P","p_b09",1,lang], [12,"P","p_b10",2,next],
    [61,"M","p_b10",2,lang], [62,"M","m_b21",3,lang], [63,"M","m_b21",3,next]
  ];
  for (const [level,era,id,count,language] of route) {
    lab.game.G = JSON.parse(JSON.stringify(lab.game.G));
    lab.game.G.L=level;
    lab.agen.eraOf=()=>era;
    lab.settings.language=language;
    assert.ok(lab.library.pool("book").some(q=>q.id===id));
    const before=xp;
    const line=checkVoice(readAt(id,"shelf"),language);
    if(level===61 || level===63) assert.equal(before,xp);
    assert.equal(lab.game.G.lib.cnt.blast,count);
    assert.equal(lab.game.G.noteList.length,count);
    assert.equal(!!lab.game.G.perks.sapper,count===3);
    assert.equal(lab.game.G.journal.length,Number(count===3));
    if(level===62) assert.ok(line.includes(lab.i18n.text(lab.ach.PERKS.sapper.n)));
  }
  const [entry]=lab.game.G.journal;
  assert.equal(entry,"День 14, 09:05 — Умение из книг: «Сапёр».");
  assert.ok(lab.i18n.text(entry).includes(lab.i18n.text(lab.ach.PERKS.sapper.n)));
}

// A second copy of Travina's book in the Wellspring must not count as
// the fourth medical title. Change languages between reads and reload.
for (const lang of ["ru","en","uk","zh"]) {
  freshReader(lang,"med",0);
  const next={ru:"en",en:"zh",zh:"uk",uk:"ru"}[lang];
  const route=[
    [11,"P","p_b11",1,lang], [12,"P","p_b12",2,next],
    [49,"O","o_b12",3,lang], [81,"I","p_b11",3,next],
    [82,"I","i_b04",4,lang], [84,"I","i_b05",5,next]
  ];
  for (const [level,era,id,count,language] of route) {
    lab.game.G = JSON.parse(JSON.stringify(lab.game.G));
    lab.game.G.L=level;
    lab.agen.eraOf=()=>era;
    lab.settings.language=language;
    assert.ok(lab.library.pool("book").some(q=>q.id===id));
    const before=xp;
    const line=checkVoice(readAt(id,"shelf"),language);
    if(level===81) assert.equal(before,xp);
    assert.equal(lab.game.G.lib.cnt.med,count);
    assert.equal(lab.game.G.noteList.length,count);
    assert.equal(!!lab.game.G.perks.medic,count>=4);
    assert.equal(lab.game.G.journal.length,Number(count>=4));
    if(level===82) assert.ok(line.includes(lab.i18n.text(lab.ach.PERKS.medic.n)));
  }
  const [entry]=lab.game.G.journal;
  assert.equal(entry,"День 14, 09:05 — Умение из книг: «Полевой медик».");
  assert.ok(lab.i18n.text(entry).includes(lab.i18n.text(lab.ach.PERKS.medic.n)));
}

// The achievement summary shares the actual skill catalogue with books.
for (const lang of ["en","uk","zh","ru"]) {
  for (const perks of [{},{medic:1,quiet:1}]) {
    freshReader(lang,"med",0,perks);
    lab.game.G.ach={c:{},d:{floor5:1}};
    lab.ui.closeAll();
    lab.ach.menu();
    const summary=checkVoice(finish(),lang);
    assert.ok(summary.includes("1") && summary.includes(String(lab.ach.LIST.length)));
    if (lang==="uk") assert.match(summary,/Отримано 1 із/);
    const last=lab.ui.top().items.at(-1);
    assert.match(typeof last.label==="function"?last.label():last.label,
      {ru:/Скрытых достижений/,en:/Hidden achievements/,uk:/Прихованих досягнень/,zh:/隐藏成就/}[lang]);
    lab.ui.activate();
    const heard=checkVoice(finish(),lang);
    if (!perks.medic) {
      assert.match(heard,{ru:/Умений пока нет/,en:/No skills yet/,uk:/Умінь поки немає/,zh:/尚未获得技能/}[lang]);
    } else {
      assert.match(heard,{ru:/бинты.*17 процентов/,en:/bandages.*17 per cent/,uk:/бинти.*17 відсотків/,zh:/绷带.*百分之十七/}[lang]);
      for(const key of Object.keys(perks)){
        const skill=lab.i18n.text(lab.ach.PERKS[key].n);
        assert.ok(summary.includes(skill) && heard.includes(skill),lang);
      }
    }
  }
}

// Check scientific works before and after the thresholds and at the cap.
for (const lang of ["ru", "en", "uk", "zh"]) {
  const thresholds = [5, 12, 21];
  const earned = count => thresholds.filter(x => x <= count).length;
  const words = text => text.replace(/[\s,—]/gu, "");
  for (const id of ["o_b20", "o_b24", "m_b13", "p_b05", "p_b06", "p_b07", "p_b08"]) for (const n of [3, 4, 5, 10, 11, 12, 19, 20, 21]) {
    const book = lab.library.byId(id);
    lab.agen.eraOf = () => book.era[0];
    lab.game.G.L = book.minL || ({M:61,O:49,P:11})[book.era[0]];
    freshReader(lang, "science", n);
    const g = lab.game.G;
    g.lib.mind = earned(n);
    g.mind = 10 + g.lib.mind;
    const spoken = checkVoice(readAt(id,"shelf"),lang);
    const cap = lab.i18n.text("Больше книги о науке интеллекта не прибавят — дальше он растёт от дел и очков уровня.");
    assert.equal(words(spoken).includes(words(cap)), n === 20, spoken.slice(-230)+" | "+cap);
    if (thresholds.includes(n+1)) {
      const gain = lab.archiveLabel("Прочитанное складывается в голове: интеллект {mind}.", {mind:10 + earned(n+1)});
      assert.ok(words(spoken).includes(words(gain)),spoken.slice(-180));
    } else if (n < 21) {
      const left = thresholds[earned(n)] - n - 1;
      const phrase = {ru:"Ещё "+left+" ",en:"intelligence increases: "+left,
        uk:"підвищення інтелекту: "+left,zh:"还需阅读"+left+"本科学书籍"}[lang];
      assert.ok(words(spoken).includes(words(phrase)),spoken.slice(-180));
    }
    checkVoice(readAt(id,"shelf"),lang);
    assert.equal(g.lib.cnt.science,n+1);
    assert.equal(g.lib.mind,earned(n+1));
    assert.equal(g.mind,10 + earned(n+1));
  }
}

// Read distinct titles in depth order, with a language change and a reload at
// every step. The library must count each title once, even in a second era.
{
  const savedAgen = lab.agen;
  vm.runInContext(fs.readFileSync(path.join(__dirname,"../js/annex_gen.js"),"utf8"),ctx);
  const sequence = [
    [11,"p_b05"],[12,"p_b06"],[13,"p_b07"],[14,"p_b08"],
    [22,"c_b11"],[23,"c_b12"],[46,"o_b20"],[49,"o_b24"],
    [66,"m_b13"],[82,"i_b09"],[83,"i_b10"],[85,"i_b11"]
  ];
  const langs=["ru","en","uk","zh"];
  for (let offset=0;offset<langs.length;offset++) {
    freshReader(langs[offset],"science",0);
    lab.game.G.mind=10;
    for (const [i,[level,id]] of sequence.entries()) {
      const lang=langs[(i+offset)%4];
      lab.settings.language=lang;
      lab.game.G.L=level;
      assert.ok(lab.library.pool("book").some(q=>q.id===id),id);
      const line=checkVoice(readAt(id,"shelf"),lang);
      const bonus=Number(i>=4)+Number(i>=11);
      assert.equal(lab.game.G.mind,10+bonus);
      if (i===4 || i===11) {
        const gain=lab.archiveLabel("Прочитанное складывается в голове: интеллект {mind}.",{mind:10+bonus});
        const clean=s=>s.replace(/[\s,—]/gu,"");
        assert.ok(clean(line).includes(clean(gain)),line.slice(-160));
      }
      const awarded=xp;
      lab.game.G=JSON.parse(JSON.stringify(lab.game.G));
      lab.settings.language=langs[(i+offset+1)%4];
      checkVoice(readAt(id,"shelf"),lab.settings.language);
      assert.equal(xp,awarded);
      assert.equal(lab.game.G.lib.cnt.science,i+1);
      assert.equal(lab.game.G.mind,10+bonus);
      assert.equal(lab.game.G.noteList.length,i+1);
    }
    const prior=xp;
    assert.ok(lab.library.pool("book").some(q=>q.id==="p_b07"));
    const line=checkVoice(readAt("p_b07","shelf"),lab.settings.language);
    assert.match(line,{ru:/сухими листьями/,en:/dry leaves/,uk:/сухе листя/,zh:/干枯的树叶/}[lab.settings.language]);
    assert.equal(lab.game.G.mind,12);
    assert.equal(lab.game.G.lib.cnt.science,12);
    assert.equal(xp,prior);
    assert.equal(lab.game.G.noteList.length,12);
  }
  lab.agen=savedAgen;
}

// Register the workshop catalogue in game order. Use the real recipe selection,
// blueprint unlock and journal paths, including names containing inner quotes.
for (const file of ["b1","b2","b3","b4","b5","deep","deep_sys","d6","d7","d8","d9","d10","d11","d12","d13","d14","d15","depths","goods","medic","arms","traps","workshop","repair","implants","arsenal","chem","chemlab","mastery","forge","exo","drone-catalog","drone"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../js", file + ".js"), "utf8"), ctx, { filename:file + ".js" });
}
const spokenName = s => s.replace(/[«»“”\s]/gu, "");
const bookBlueprints = lab.RECIPES.filter(r=>r.bp && lab.workshop.tierOf(r)<=4);
assert.ok(bookBlueprints.some(r=>r.id==="o_r_stopframe"));
for (const id of ["o_b13","m_b22","m_b23","p_b01","p_b02","p_b03","p_b04"]) for (const lang of ["en","uk","zh","ru"]) {
  const book = lab.library.byId(id);
  lab.agen.eraOf = () => book.era[0];
  lab.game.G.L = book.minL || ({M:61,O:49,P:11})[book.era[0]];
  freshReader(lang,"tech",0);
  lab.game.G.bp = {};
  const picked = lab.workshop.unknownPick(lab.game.G.L>20 ? 3 : 2,"book:"+id);
  const line = checkVoice(readAt(id,"shelf"),lang);
  const prefix = {en:"Echo: New workshop blueprint",uk:"Відлуння»: Нова схема майстерні",zh:"回声”：获得工坊新图纸",ru:"Эхо: Новая схема мастерской"}[lang];
  assert.ok(line.includes(prefix),line.slice(-240));
  assert.equal(line.split(prefix.split(/[:：]/)[0] + (lang==="zh"?"：":":")).length,2,line.slice(-240));
  assert.ok(spokenName(line).includes(spokenName(lab.i18n.text(picked.n))),line.slice(-180));
  assert.ok(line.includes(lab.i18n.text(lab.workshop.clsName(picked))));
  assert.equal(lab.game.G.bp[picked.id],1);
  assert.equal(lab.game.G.journal.length,1);
  const saved = JSON.stringify(lab.game.G);
  lab.game.G = JSON.parse(saved);
  const [entry] = lab.game.G.journal;
  assert.ok(entry.includes(book.t) && entry.includes(picked.n));
  for (const language of ["ru","en","uk","zh"]) {
    lab.settings.language = language;
    const shown = lab.i18n.text(entry);
    assert.ok(shown.includes(lab.i18n.text(book.t)) && shown.includes(lab.i18n.text(picked.n)),shown);
  }
  lab.settings.language = lang;
  assert.equal(JSON.stringify(lab.game.G),saved);
  if (id==="p_b02" || id==="p_b03") {
    lab.agen.eraOf = () => "M";
    lab.game.G.L = 61;
  }
  const beforeRepeat = xp;
  const again = checkVoice(readAt(id,"shelf"),lang);
  assert.ok(!spokenName(again).includes(spokenName(lab.i18n.text(picked.n))));
  assert.ok(!again.includes(prefix));
  assert.equal(xp,beforeRepeat);
  assert.equal(lab.game.G.lib.cnt.tech,1);
  assert.deepEqual(Object.keys(lab.game.G.bp),[picked.id]);
  assert.equal(lab.game.G.journal.length,1);
}

const radioBook = lab.LIB.items.find(b=>b.id==="o_b13");
const otherBook = lab.LIB.items.find(b=>b.id==="c_b09");
for(const rc of bookBlueprints) {
  const kind = lab.workshop.clsName(rc);
  assert.ok(lab.i18n.hasExact(rc.n) && lab.i18n.hasExact(kind),rc.id);
  lab.game.G.bp = {};
  lab.game.G.journal = [];
  lab.workshop.learn(rc.id,"Схема — из книги «"+radioBook.t+"».",true);
  const saved = JSON.stringify(lab.game.G.journal);
  const [raw] = JSON.parse(saved);
  assert.equal(raw,"День 14, 09:05 — Схема: «"+rc.n+"» — Схема — из книги «"+radioBook.t+"».");
  for (const lang of ["en","uk","zh","ru"]) {
    lab.settings.language = lang;
    const tr=lab.i18n.text;
    for (const book of [radioBook,otherBook]) {
      const label=tr(raw.replace(radioBook.t,book.t));
      assert.ok(label.includes(tr(rc.n)) && label.includes(tr(book.t)),label);
      assert.match(label,/14.*09:05/);
      if(lang==="en" || lang==="zh")assert.doesNotMatch(label,/\p{Script=Cyrillic}/u);
      if(lang==="uk")assert.doesNotMatch(label,/[ыэёъ]/iu);
    }
  }
  assert.equal(JSON.stringify(lab.game.G.journal),saved);
}
console.log("OK: technical book unlocks and journal translations for",bookBlueprints.length,"blueprints");

// Mark's diary and the calibration log identify the same Anya as the book.
// Check only linked scenes. Other people may share her first name.
freshReader("zh","memoir",0);
const anya = "阿尼娅";
for (const [id, fixture] of [
  ["o_b19","shelf"], ["ks_031","tape"], ["ks_078","labbook"],
  ["o_n04","paper"], ["o_t09","tape"], ["ro_d05","docs"],
  ["ro_s05","specimen"], ["ro_p01","photo"]
]) {
  const spoken = checkVoice(readAt(id,fixture),"zh").replace(/\s/gu,"");
  assert.ok(spoken.includes(anya),id+" "+spoken.slice(-160));
  assert.doesNotMatch(spoken,/安妮娅|安尼娅|安雅|安娅/);
}
for (const id of ["ro_d05","ro_l04"]) {
  const hidden = lab.LIB.items.find(q=>q.id===id).hid;
  assert.ok(lab.i18n.text(hidden).includes(anya),id);
}
const diary = lab.LIB.items.find(q=>q.id==="o_y05");
const cabin = lab.NOTES_L[2].find(q=>q.t==="Записка в каюте");
const memoir = lab.i18n.text(lab.LIB.items.find(q=>q.id==="o_b19").x);
const question = "该去哪儿了，马克？";
assert.equal(memoir.split(question).length,3);
assert.ok(Object.values(diary).flat().some(line=>typeof line==="string" &&
  lab.i18n.text(line).includes(anya+"的回响问：“"+question)));
assert.ok(lab.i18n.text(cabin.x).startsWith(anya+"，"));
for(const line of ["晚饭在冰箱里。别等我。","我一直等着。"]) {
  assert.ok(memoir.includes(line) && lab.i18n.text(cabin.x).includes(line),line);
}

for (const lang of ["zh","en","uk"]) {
  freshReader(lang,"memoir",0);
  for (const id of ["ro_d05","ro_l04"]) {
    const q = lab.LIB.items.find(q=>q.id===id);
    const hidden = lab.i18n.text(q.hid).replace(/\s/gu,"");
    const fixture = q.kind === "doc" ? "docs" : "labbook";
    const hear = () => checkVoice(readAt(id,fixture),lang).replace(/\s/gu,"");
    assert.ok(!hear().includes(hidden),id);
    const ref = lab.game.G.noteList.find(n=>n.src.lib===id).src;
    const view = () => lab.library.readingDisplay(ref,lab.library.noteText(ref)).x.replace(/\s/gu,"");
    assert.ok(!view().includes(hidden),id);
    lab.game.G.lib.rev = {[id]:1};
    assert.ok(hear().includes(hidden) && view().includes(hidden),id);
  }
  for (const q of lab.LIB.items.filter(q=>q.kind==="labbook")) {
    // Reopen each notebook without rolling another formula reward.
    lab.game.G.lib.read[q.id] = 1;
    const speechLine = checkVoice(readAt(q.id,"labbook"),lang).replace(/\s/gu,"");
    assert.ok(speechLine.includes(lab.i18n.text(q.t).replace(/\s/gu,"")),q.id+" "+lang+" "+speechLine.slice(0,120));
  }
}
console.log("OK: Anya in linked records, revealed text and lab notebook titles");

// Force a single unknown recipe while leaving the in-game level checks,
// notebook roll, reward, saved knowledge and speech queue in place.
const chemistry = lab.chem;
const formulas = chemistry.RC.filter(rc=>rc.f && chemistry.outOk(rc));
const journalId = "ks_078";
let roll = 1;
while (roll < 1000 && (lab.hash32("lab:"+journalId+":"+roll) >>> 0) % 100 >= 45) roll++;
assert.ok(roll < 1000);
function lastFormula(lang,level,target) {
  freshReader(lang,"chem",0);
  const state = lab.game.G;
  state.L = level;
  state.seed = roll;
  state.chem = {known:Object.fromEntries(formulas.filter(rc=>rc!==target).map(rc=>[rc.id,1]))};
}
const deepFormula = formulas.find(rc=>rc.deep);
assert.ok(deepFormula && formulas.some(rc=>!rc.deep && rc.minG));
lastFormula("ru",100,deepFormula);
readAt(journalId,"labbook");
assert.equal(chemistry.known(deepFormula),false,"deep formula learned above the depth boundary");
for (const lang of ["en","uk","zh","ru"]) {
  for (const rc of formulas) {
    lastFormula(lang,rc.deep?101:49,rc);
    const name = chemistry.outName(rc);
    const branch = chemistry.BR[rc.br].n;
    assert.ok(lab.i18n.hasExact(name) && lab.i18n.hasExact(branch),rc.id);
    const clean = s=>s.replace(/[“”«»\s]/gu,"");
    const line = clean(checkVoice(readAt(journalId,"labbook"),lang));
    assert.equal(chemistry.known(rc),true,rc.id);
    const result = clean(lab.i18n.text(name));
    const title = clean(lab.i18n.text(lab.LIB.items.find(q=>q.id===journalId).t));
    assert.ok(line.indexOf(title)<line.indexOf(result) && line.includes(title),rc.id);
    assert.equal(line.split(result).length,2,rc.id);
    assert.ok(line.includes(clean(lab.i18n.text(branch))),rc.id);
    assert.ok(line.slice(line.indexOf(result)).match(new RegExp(rc.lv+".*"+rc.st)),rc.id);
    assert.equal(line.includes({en:"purified",uk:"очищеного",zh:"提纯",ru:"очищенного"}[lang]),!!rc.minG,rc.id);
    lab.game.G = JSON.parse(JSON.stringify(lab.game.G));
    assert.equal(chemistry.known(rc),true);
    assert.ok(!clean(checkVoice(readAt(journalId,"labbook"),lang)).includes(result),rc.id);
  }
}
console.log("OK: first and repeat notebook reads with",formulas.length,"formulas in four languages");

// Only the effect is under test here. The source book may still be in Russian.
for (const lang of ["en","uk","zh","ru"]) {
  for (const target of [chemistry.RCBY.e_cells,null]) {
    assert.notEqual(target,undefined);
    lastFormula(lang,49,target);
    lab.game.G.lib.cnt.chem = 2;
    const speechText = readAt("kn_025","shelf").map(c=>c.input).join(" ").replace(/[«»“”\s]/gu,"");
    const clean = key=>lab.i18n.text(key).replace(/[«»“”\s]/gu,"");
    const name = clean(target ? chemistry.outName(target) : "Рецептуры из этой книги вы уже знаете.");
    const skill = clean(lab.ach.PERKS.lungs.n);
    assert.ok(speechText.includes(name) && speechText.lastIndexOf(skill)>speechText.indexOf(name),speechText.slice(-220));
    assert.equal(lab.game.G.perks.lungs,1);
    if (target) assert.ok(chemistry.known(target));
  }
}

// A pretranslated paragraph may contain exact Russian dictionary keys. Display,
// focus and repeat must keep those words, but localise the window controls.
lab.ui.closeAll();
ctx.document.body = { setAttribute() {} };
const list = {children:[], set innerHTML(value){ this.children=[]; }, appendChild(li){ this.children.push(li); }};
const elements = { win:{}, winTitle:{}, winList:list };
ctx.document.getElementById = id=>elements[id] || null;
ctx.document.createElement = ()=>({addEventListener(){}});
lab.ui.setScreen("menu");
for (const [lang,title,paragraph,position,close] of [
  ["uk","Щоденник","Потроху, по ковтку, часто. Три дзвінки — вниз — і тиша.","Пункт 1 із 2","Закрити"],
  ["en","Diary","The sign says «Назад».","Item 1 of 2","Close"],
  ["zh","日记","牌子上写着“Назад”。","第1项，共2项","关闭"],
  ["ru","Дневник","Негромко, но часто.","Пункт 1 из 2","Закрыть"]
]) {
  lab.settings.language = lang;
  lab.ui.note(title,paragraph,null,{speechLocale:lang});
  const hear = () => {
    const chunks=finish();
    assert.ok(chunks.length && chunks.every(c=>c.voice===(lang==="zh"?"cmn":lang)),lang);
    return chunks.map(c=>c.input).join("").replace(/\s/gu,"");
  };
  const check = response=>assert.ok(response.includes(paragraph.replace(/\s/gu,"")),response);
  check(hear());
  assert.equal(list.children[0].textContent,paragraph);
  assert.equal(list.children[1].textContent,close);
  lab.ui.key("repeat");
  const repeated=hear();
  check(repeated);
  assert.ok(repeated.includes(position.replace(/\s/gu,"")),repeated);
  lab.ui.gesture({kind:"swipe",n:1,dir:"U"});
  assert.equal(hear(),repeated);
  lab.ui.key("last");
  assert.equal(hear(),close);
  lab.ui.key("first");
  check(hear());
  lab.ui.gesture({kind:"tap",n:1});
  check(hear());
  lab.ui.key("all");
  const all=hear();
  check(all);
  assert.ok(all.includes(close),all);
  assert.doesNotMatch(all, /[。！？]\./u);
  lab.ui.closeAll();
  // Interrupt an active note instead of waiting for the last sentence.
  lab.ui.note(title, paragraph.repeat(30), null, {speechLocale:lang});
  assert.ok(speech.noteBusy());
  synth.length = 0;
  lab.ui.gesture({kind:"swipe", n:1, dir:"R"});
  const current = lab.ui.top().items[1].label;
  assert.equal(hear(), current.replace(/\s/gu,""));
  assert.ok(!speech.noteBusy());
  lab.ui.closeAll();
}
console.log("OK: localised note text, position and controls with keyboard and gestures");

// Use the actual era boundaries for card eligibility. Opening a fixture
// directly would otherwise bypass minL and hide an unavailable card.
vm.runInContext(fs.readFileSync(path.join(__dirname,"../js/annex_gen.js"),"utf8"),ctx);
const cageCards = lab.LIB.items.filter(q => q.kind === "cage");
const eligible = new Set();
for (let level=1; level<=100; level++) {
  lab.game.G.L = level;
  const pool = new Set(lab.library.pool("cage").map(q => q.id));
  for (const q of cageCards) {
    const expected = q.era.includes(lab.agen.eraOf(level)) && level >= (q.minL || 1);
    assert.equal(pool.has(q.id),expected,q.id+" level "+level);
    if (expected) eligible.add(q.id);
  }
}
assert.equal(eligible.size,cageCards.length);
for (const era of new Set(cageCards.map(q=>q.era))) {
  const cards = cageCards.filter(q=>q.era===era);
  lab.game.G.L = Math.max(...cards.map(q=>q.minL || 1));
  freshReader("en","cage",0);
  const available = new Set(lab.library.pool("cage").map(q=>q.id));
  for (const q of cards) assert.ok(available.has(q.id),q.id);
  let earnedForCards;
  for (const lang of ["en","zh","uk","en"]) {
    lab.settings.language = lang;
    for (const q of cards) {
      const chunks = readAt(q.id,"cage");
      const line = checkVoice(chunks,lang).replace(/\s/gu,"");
      for (const chunk of chunks) {
        assert.equal(chunk.locale,lang);
        assert.equal(chunk.input,chunk.chunk);
      }
      for (const field of [q.t,q.a,q.x]) {
        const tr = lab.i18n.text(field);
        if (lang==="uk" && field===q.a && field==="Форпост «Альфа»") {
          assert.ok(lab.i18n.hasExact(field));
          assert.equal(tr,field);
        } else assert.notEqual(tr,field);
        assert.ok(line.includes(tr.replace(/\s/gu,"")),q.id+" "+lang+" "+field.slice(0,22));
      }
    }
    if (earnedForCards === undefined) earnedForCards = xp;
    assert.equal(xp,earnedForCards);
    lab.game.G = JSON.parse(JSON.stringify(lab.game.G));
  }
  console.log("OK: "+era+" cage cards and authors reach each selected voice after reload");
}

vm.runInContext(fs.readFileSync(path.join(__dirname, "../js", "input.js"), "utf8"),ctx);
lab.settings.language="uk";
let caption={textContent:""};
ctx.document.getElementById=id=>id==="caption"?caption:null;
const phrase="Над російською літерою «ё» бракувало двох крапок: вийшла «е».";
const source=lab.library.byId("c_e05");
assert.ok(lab.i18n.text(source.x).includes(phrase));
lab.say(phrase,{speechLocale:"uk",prelocalized:true});
const original=finish();
assert.ok(original.length);
assert.ok(original.every(c=>c.voice==="uk"&&c.locale==="uk"));
assert.equal(caption.textContent,phrase);
lab.input.repeat();
const replay=finish();
assert.deepEqual(replay.map(c=>c.input),original.map(c=>c.input));
assert.ok(replay.length && replay.every(c=>c.voice==="uk"&&c.locale==="uk"),
  "Repeat must preserve the original Ukrainian voice and not relocalize the caption");

lab.input.repeat();
assert.ok(finish().every(c=>c.voice==="uk"&&c.locale==="uk"));
lab.showCaption("Здесь не было русского перевода. Шёпот, съём и выход.");
lab.input.repeat();
const fallback=finish();
assert.ok(fallback.length && fallback.every(c=>c.voice==="ru"&&c.locale===null));

// An event held while a note is being read becomes the next repeatable caption.
speech.noteReading = true;
speech.reading = true;
lab.say("Читаємо далі.", {note:true, prelocalized:true, speechLocale:"uk"});
lab.say(phrase, {prelocalized:true, speechLocale:"uk"});
assert.equal(speech.later.length,1);
const deferred=finish();
assert.ok(deferred.some(c=>c.locale==="uk"&&c.input.includes("«ё»")));
assert.equal(caption.textContent,phrase);
lab.input.repeat();
assert.deepEqual(finish().map(c=>c.input),original.map(c=>c.input));
// Only replay metadata matching the displayed text can be reused.
caption.textContent="Шёпот, съём и выход.";
lab.input.repeat();
assert.ok(finish().every(c=>c.voice==="ru"&&c.locale===null));
console.log("OK: global repeat retains the caption's locale, including deferred speech and fallback");
