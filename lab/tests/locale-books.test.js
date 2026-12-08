// Run the real bookshelf and archive resolver with stub speech and game state.
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const L = {settings:{}}, ctx = vm.createContext({window:{LAB:L}});
const run = f => vm.runInContext(read(f), ctx, {filename:f});
const fixtures = /^js\/(?:locales|locale-library-legacy|locale-diary-ark|locale-ark-museum|locale-films-foothills|locale-photos-cradle|locale-books-.+)\.js$/;
run("js/library_texts.js");
for(const [,f] of read("index.html").matchAll(/<script src="([^"]+\.js)"/g)) if(fixtures.test(f)) run(f);
run("js/library.js");
const book = L.LIB.items.find(q=>q.id==="c_b01");
const post = L.LIB.items.find(q=>q.kind==="photo" && q.x.includes("Назовёт седьмой"));
let xp=0, calm=0, menu, panel;
const state={lib_shelf:[book.id]};
L.agen={eraOf:n=>n===42?"C":"I"};
L.UI={};
L.ui={menu(t,items){menu={t:L.i18n.text(t),items};},note(t,x){panel={t,x};}};
L.game={G:{L:42,lib:{read:{},cnt:{}},notes:{},noteList:[],stats:{}},CUR:{fl:{},fs:{}},advanceTime(){},gainXP(n){xp+=n;},bodyApply(d){calm+=d.neuro;},objState(){return state;},placeName(){return "Shelf";}};
const open=()=>L.library.act({id:"shelf-test"},{},"lib",{lib:"shelf"});
L.settings.language="en";
open();
assert.match(menu.items[0].label,/Books: 1\. Read: 0\./);
menu.items[1].fn();
assert.match(panel.x,/Echo: The book helps you relax\./);
assert.ok(xp>0);
const originalXP=xp;
assert.equal(calm,-6);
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
  assert.ok(display.x.includes(cue[lang]));
  assert.ok(L.i18n.text(post.x).includes(cue[lang]));
  const title=L.i18n.text(book.t), author=L.i18n.text(book.a);
  assert.ok(label.includes(title) && label.includes(author));
  menu.items[1].fn();
  assert.ok(panel.t.includes(title));
  assert.ok(panel.x.includes(author) && panel.x.endsWith(display.x));
  if(lang!=="ru"){
    for(const k of [book.t,book.a,book.x,...book.x.split("\n\n")]) assert.ok(L.i18n.hasExact(k),k);
    assert.equal(L.i18n.text(book.x),book.x.split("\n\n").map(L.i18n.text).join("\n\n"));
    assert.equal(display.x.split("\n\n").slice(1).join("\n\n"),L.i18n.text(book.x));
  }
  if(lang==="zh"||lang==="en") assert.doesNotMatch(menu.t+label+panel.x,/\p{Script=Cyrillic}/u);
  assert.equal(xp,originalXP);
  assert.equal(calm,-6);
  L.game.G.L=42;
  assert.equal(JSON.stringify(L.game.G),saved);
}
console.log("OK: the first Cradle chronicle, shared clue, shelf and reopened archive with original rewards and edition context");
