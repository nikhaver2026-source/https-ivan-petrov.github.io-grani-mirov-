"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm");
const api = {}, events = {}, sent = [], ended = [], timers = new Map();
let now = 0, seq = 0;
const electron = {
  contextBridge: { exposeInMainWorld: (name, value) => { api[name] = value; } },
  ipcRenderer: { on: (key, cb) => { events[key] = cb; }, sendSync: () => ({ state: "ready" }),
    send: (...args) => sent.push(args) }
};
vm.runInNewContext(fs.readFileSync(require.resolve("../desktop/preload.js"),"utf8"), {
  require: name => { assert.equal(name, "electron"); return electron; },
  process: { platform: "win32" }, performance: { now: () => now },
  setTimeout: (fn, delay) => { timers.set(++seq, {fn, at: now + delay}); return seq; },
  clearTimeout: id => timers.delete(id)
});
function tick(ms) {
  now += ms;
  for (const [id, entry] of timers) if (entry.at <= now) {
    timers.delete(id);
    entry.fn();
  }
}
const t = api.LabTTS;
assert.equal(api.LabDesktop.version,"Альфа 7.0");
const done = id => events["lab-tts-end"](null, "done", id);
t.speak("Раз",1,1,"intro");
assert.equal(sent.length,1);
done("intro");
t.onEnd((kind,id) => ended.push([kind,id]));
assert.deepEqual(ended,[["done","intro"]]);
sent.length = 0;
for (let i = 1; i <= 15; ++i) {
  t.stop(); t.speak("Пункт " + i,1.5,0.8,"u"+i); tick(40);
}
t.stop(); t.speak("Готово.",1.5,0.8,"u16");
done("u1");
assert.ok(t.isSpeaking());
assert.deepEqual(sent,[["lab-tts-speak","Пункт 1",1.5,0.8,"u1"],["lab-tts-stop"]]);
tick(75);
assert.deepEqual(sent[2],["lab-tts-speak","Готово.",1.5,0.8,"u16"]);
done("u16"); done("u16");
assert.deepEqual(ended,[["done","intro"],["done","u16"]]);
assert.ok(!t.isSpeaking());
t.speak("Следующая",1,1,"a"); assert.equal(sent.at(-1)[4],"a");
t.stop(); t.speak("Отмена",1,1,"b"); t.stop(); tick(100);
assert.equal(sent.at(-1)[0],"lab-tts-stop");
assert.ok(!t.isSpeaking() && !timers.size);
console.log("OK: immediate speech, rapid interruptions, last completion, stale callbacks and silence");
