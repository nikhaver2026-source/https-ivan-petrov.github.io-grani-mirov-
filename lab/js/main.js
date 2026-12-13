/* ════════════════════════════════════════════════════════════════════
   «Подземная лаборатория» — запуск.
   В браузере первое касание будит звук, потом —
   главное меню; новая игра начинается с пролога.
   ════════════════════════════════════════════════════════════════════ */
(function () {
"use strict";
var LAB = window.LAB;
var started = false;
/* (после 4.1) все файлы загружены — дно глубин считается заново: глубокий блок, подключённый раньше
   своих врагов (mutants.js идёт после файлов блоков), при загрузке казался неготовым, и игра
   обрывалась на предыдущем блоке */
if (LAB.deepLevelsN) LAB.deepLevelsN();
/* (2.0) все блоки подключены — списки тварей и машин уровней дополнены (world.js) */
if (LAB.enrichLevelFoes) LAB.enrichLevelFoes();

function start(e) {
  if (started) return;
  started = true;
  /* касание, которое разбудило звук, жестом не считается (клавиша — уже отработала) */
  if (e && e.type === "pointerdown" && LAB.input && LAB.input.swallow) LAB.input.swallow();
  LAB.AE.ensure();
  try { if (LAB.AE.ctx && LAB.AE.ctx.state === "suspended") LAB.AE.ctx.resume(); } catch (x) { /* */ }
  LAB.Sound.preload(LAB.SOUND_CORE || []);
  setTimeout(function () { LAB.Sound.preload(LAB.SOUND_ALL || []); }, 4000);
  /* пролог звучит в начале новой игры («Начать игру»); сначала — главное меню */
  if(LAB.i18n.first())LAB.i18n.picker(true);
  else {LAB.i18n.apply();LAB.ui.mainMenu();}
}

window.addEventListener("error", function (e) {
  try { if (window.LabTTS && window.LabTTS.log) window.LabTTS.log("error " + (e && e.message) + " @" + (e && e.filename) + ":" + (e && e.lineno)); } catch (x) { /* */ }
});
function boot() {
  LAB.safe(function () { if (LAB.registerSounds) LAB.registerSounds(); });
  LAB.Speech.init();
  LAB.input.init();
  LAB.ui.setScreen("boot");
  var t = document.getElementById("pageTitle"), x = document.getElementById("pageText"), h = document.getElementById("pageHint");
  var first=LAB.i18n.first(),tx=LAB.i18n.text;
  if (t) t.textContent = first?LAB.i18n.prompt:tx(LAB.TITLE);
  if (x) x.textContent = first?"Русский · English · Українська · 简体中文":tx(LAB.SUBTITLE+". Игра для незрячих и для тех, кто играет на слух.");
  if (h) h.textContent = first?LAB.K("Tap the screen to begin.","Press any key to begin."):tx(LAB.K("Коснитесь экрана, чтобы начать.", "Нажмите любую клавишу, чтобы начать."));
  if(first)document.documentElement.lang="en-GB";
  else LAB.i18n.apply();
  var pad = document.getElementById("pad");
  if (pad) pad.addEventListener("pointerdown", start, { once: true });
  document.addEventListener("keydown", function kd(e) { document.removeEventListener("keydown", kd); start(e); });
  /* телефон говорит и без касания — подскажем, что делать */
  setTimeout(function () { if (!started && !LAB.i18n.first()) LAB.say(LAB.TITLE + ". " + LAB.K("Коснитесь экрана, чтобы начать.", "Нажмите любую клавишу, чтобы начать.")); }, 900);
  /* Компьютер и Android WebView разрешают звук без жеста. На чистой
     установке Android сразу озвучиваем английский выбор языка, не оставляя
     незрячего игрока на молчащем экране. Обычный браузер всё ещё ждёт жеста. */
  var androidSpeech = !LAB.desktop && window.LabTTS && typeof window.LabTTS.speak === "function";
  if (LAB.desktop || (first && androidSpeech)) setTimeout(function () { start(null); }, 500);
  /* Уход в фон — звонок, свёрнутое окно, (2.2) другое окно или приложение:
     игра записывает себя, мир стоит, речь молчит. (2.2, просьба игрока) Звук —
     по флажку «Приглушать звук в фоне»: снят — звук выключается, а окно на
     компьютере ещё и сворачивается; стоит — звук звучит тише, окно остаётся.
     Вернулись — звук и речь снова. Причин несколько (страница скрыта, окно без
     фокуса или свёрнуто, приложение на паузе): игра в фоне, пока есть хоть одна. */
  var resume0 = window.labResume, why = {}, minT = 0;
  /* приложение для Android: уход в фон — его onPause, а фокус окна теряется
     и от шторки уведомлений */
  var app = !!window.LabTTS && !LAB.desktop;
  /* компьютер, говорит чтец экрана (NVDA, JAWS): речь не обрывать — при смене
     окна чтец замолкает сам и читает новое окно, а обрыв заглушил бы и это */
  var viaReader = function () {
    var Sp = LAB.Speech;
    if (!LAB.desktop || !Sp || Sp.residentAudio || Sp.backend !== "android" || !Sp.listVoices) return false;
    var id = LAB.settings.voice, v = Sp.listVoices().filter(function (x) { return id ? x.id === id : x.auto; })[0];
    return !!(v && /^чтец экрана/.test(v.engine || ""));
  };
  var toBg = function (on) {
    var AE = LAB.AE, dim = !!LAB.settings.bgDim;
    LAB.bg = on;
    if (on) {
      if (LAB.game && LAB.game.entered) LAB.game.autosave();
      LAB.safe(function () { if (LAB.input) LAB.input.stopAll(); });
      LAB.safe(function () { if (LAB.combat && LAB.combat.stopFire) LAB.combat.stopFire(); });
      LAB.safe(function () { var Sp = LAB.Speech; if (!Sp) return; if (viaReader()) { Sp.queue = []; Sp.later = []; Sp.held = []; } else if (Sp.hush) Sp.hush(); });
      LAB.safe(function () { if (AE.setBgDim) AE.setBgDim(dim); });
      if (!dim) { try { if (AE.ctx) AE.ctx.suspend(); } catch (e) { /* */ } }
      /* (3.0) компьютер: без звука в фоне окно засыпает — таймеры страницы редеют, кадры не рисуются */
      if (!dim) LAB.safe(function () { if (window.LabDesktop && window.LabDesktop.bgThrottle) window.LabDesktop.bgThrottle(true); });
    } else {
      LAB.safe(function () { if (window.LabDesktop && window.LabDesktop.bgThrottle) window.LabDesktop.bgThrottle(false); });
      LAB.safe(function () { if (AE.setBgDim) AE.setBgDim(false); });
      try { if (AE.ctx) AE.ctx.resume(); } catch (e) { /* */ }
      if (resume0) LAB.safe(resume0);
    }
  };
  var bgSet = function (k, on) {
    if (on) why[k] = 1; else delete why[k];
    var any = false, r;
    for (r in why) any = true;
    if (any !== !!LAB.bg) toBg(any);
    /* компьютер: окно без фокуса полсекунды (не мелькнуло) — свернуть, если звук в фоне выключен */
    clearTimeout(minT);
    if (why.blur && LAB.desktop && !LAB.settings.bgDim && window.LabDesktop && window.LabDesktop.minimize)
      minT = setTimeout(function () { if (why.blur && !LAB.settings.bgDim) LAB.safe(function () { window.LabDesktop.minimize(); }); }, 500);
  };
  /* для главного процесса компьютера (свернули, развернули окно) и для самопроверки */
  window.labBgSet = function (k, on) { if (!LAB.selftesting) bgSet(String(k), !!on); };
  window.labBgReset = function () { why = {}; clearTimeout(minT); if (LAB.bg) toBg(false); };
  document.addEventListener("visibilitychange", function () { bgSet("hidden", document.hidden); });
  /* (3.5) на компьютере фокус и сворачивание окна сообщает главный процесс (labBgSet):
     второй, страничный слушатель фокуса дублировал его, а с задержкой связи между
     процессами при быстром Alt+Tab туда и обратно возвращал игру в фон уже после
     возврата — и обрывал речь */
  if (!app && !LAB.desktop) {
    window.addEventListener("blur", function () { if (!LAB.selftesting) bgSet("blur", true); });
    window.addEventListener("focus", function () { bgSet("blur", false); });
  }
  /* нажали клавишу или коснулись — игра на экране, что бы ни сказали события окна
     (3.5: и после паузы приложения — в фоне касаний не бывает; речь в фоне ждёт,
     и застрявший фон оставил бы игру без голоса). (3.6) Кроме свёрнутого окна на
     компьютере: свёрнутое окно Windows может остаться активным и получать клавиши, и
     нажатие будило звук в свёрнутой игре. Свёрнуто ли окно, знает главный процесс —
     он сверяет это раз в секунду (labBgSet), а клавиши в свёрнутое окно не пускает. */
  ["pointerdown", "keydown"].forEach(function (ev) { window.addEventListener(ev, function () { if ((why.blur || why.min || why.pause) && !document.hidden && !(LAB.desktop && why.min)) { delete why.min; delete why.pause; bgSet("blur", false); } }, true); });
  window.labPause = function () { bgSet("pause", true); return LAB.settings.bgDim || LAB.selftesting ? 1 : 0; };
  window.labResume = function () { delete why.blur; bgSet("pause", false); };
  /* для проверок: в приложении — отметка в журнале устройства */
  window.LAB_READY = true;
  try { if (window.LabTTS && window.LabTTS.log) window.LabTTS.log("ready " + LAB.TITLE + " " + LAB.VERSION + ", звуков: " + Object.keys(LAB.SND || {}).length); } catch (e) { /* */ }
}

/* Самопроверка на устройстве: её зовёт приложение по ключу запуска lab_selftest
   (проверка APK на эмуляторах Android 9 и новее). Итог — в журнал устройства. */
LAB.selftest = function () {
  var log = function (m) { try { if (window.LabTTS && window.LabTTS.log) window.LabTTS.log(m); } catch (e) { /* */ } try { console.log(m); } catch (e2) { /* */ } };
  var fails = [];
  var step = function (name, fn) { try { fn(); } catch (e) { fails.push(name + ": " + (e && e.message)); } };
  log("selftest start; webview " + navigator.userAgent);
  /* (2.2) окно самопроверки может быть без фокуса — уход в фон ей не мешает */
  LAB.selftesting = true;
  if (window.labBgReset) window.labBgReset();
  step("start", function () { start({ type: "pointerdown" }); });
  step("newgame", function () { LAB.game.newGame(); });
  var G = LAB.game.G;
  step("walk", function () { var d = ["N", "E", "S", "W"]; for (var i = 0; i < 80; i++) LAB.game.tryMove(d[Math.floor(Math.random() * 4)], false); });
  step("weapon", function () { LAB.game.toggleDraw(); LAB.combat.fire("N", false); LAB.game.reload(); LAB.game.switchWeapon(1); LAB.game.toggleDraw(); });
  step("windows", function () { LAB.ui.character(); LAB.ui.closeAll(); LAB.ui.inventory(); LAB.ui.closeAll(); LAB.ui.implants(); LAB.ui.closeAll(); });
  step("save", function () { if (!LAB.game.saveSlot(1)) throw new Error("не записалось"); });
  step("load", function () { if (!LAB.game.loadSlot(1)) throw new Error("не загрузилось"); });
  step("navigate", function () { LAB.game.navigate(false); LAB.game.navigate(true); LAB.game.lookAround(); });
  step("oko", function () { if (LAB.oko) { LAB.oko.event("camera"); LAB.oko.event("turret_off"); LAB.oko.tick(); } });
  var floors = 0;
  /* Обход этажей: первый уровень целиком, дальше — три этажа уровня (первый,
     один из средних и последний, со стражем и шлюзом). На компьютере и в
     браузере — каждый уровень; на телефоне — до Ядра каждый, глубже — первый
     и последний уровень каждого блока и каждый пятый (все уровни целиком
     проверяет генератор при сборке, tests/world.test.js). */
  var phone = !!window.LabTTS && !LAB.desktop;
  /* (после 4.1) ниже сотого уровней сотни тысяч: в обходе — начало и конец каждого глубокого блока и
     начала его первых полос (секторов), а не каждый уровень */
  var deepSet = {};
  if (LAB.blockRange && LAB.DEEP_FIRST) for (var nb = LAB.DEEP_FIRST; nb <= LAB.DEEP_LAST; nb++) {
    var R = LAB.blockRange(nb), bl = Math.max(1, Math.round(R.size / 40));
    [R.from, R.from + 1, R.from + bl, R.from + 2 * bl, R.from + 3 * bl, R.to - 1, R.to].forEach(function (x) { deepSet[x] = 1; });
  }
  var deepPick = function (L) { return L > 100 ? !!deepSet[L] || L === LAB.LEVELS_N : L <= 11 || !phone || L === LAB.LEVELS_N || L % 5 === 0 || L % 20 === 1; };
  /* обход — без звука: сотни этажей подряд, иначе игра закажет музыку и
     голоса каждого уровня разом (памяти телефона не хватит). И по уровню за
     раз: между уровнями страница передыхает и убирает мусор прошлых этажей —
     сотни этажей одним куском раздували память процесса страницы (32-битной
     Windows не хватало адресного пространства, эмулятор телефона задыхался).
     Такты врагов на время обхода стоят: этажи ведёт сам обход, как и раньше. */
  var heap = function () { try { return performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) + " МБ" : "?"; } catch (e) { return "?"; } };
  var tourLevel = function (L) {
    if (L % 10 === 1) log("selftest tour: уровень " + L + ", этажей " + floors + ", память " + heap());
    var list = L === 1 ? [] : [1, (L % 18) + 2, LAB.floorCount(L)];
    if (L === 1) for (var f0 = 1; f0 <= LAB.floorCount(L); f0++) list.push(f0);
    for (var i = 0; i < list.length; i++) {
      var F = list[i];
      LAB.game.enterFloor(L, F, F === 1 && L > 1 ? "gatedown" : "down", true);
      for (var k = 0; k < 4; k++) LAB.combat.tick();
      LAB.game.lookAround();
      if (F === LAB.floorCount(L) && LAB.combat.turretsLeft()) { LAB.combat.turretsOurs(); LAB.combat.tick(); LAB.combat.turretsOff(); LAB.combat.tick(); }
      G = LAB.game.G; G.dead = false; G.hp = G.hpMax;
      floors++;
    }
  };
  var tourL = 1;
  var tourNext = function () {
    try {
      LAB.combat.stop();
      while (tourL <= LAB.LEVELS_N && !deepPick(tourL)) tourL++;
      if (tourL <= LAB.LEVELS_N) { tourLevel(tourL++); setTimeout(tourNext, 0); return; }
      LAB.Sound.setQuiet(false);
      LAB.game.enterFloor(1, 1, "start", true);
    } catch (e) { fails.push("tour: " + (e && e.message)); }
    LAB.Sound.setQuiet(false);
    if (LAB.ui.screen && LAB.ui.screen() === "game") LAB.combat.start();
    afterTour();
  };
  var afterTour = function () {
    step("audio", function () { LAB.Sound.preload(["step_plate", "bump_wall", "bcn_gatecard"]); });
    /* Музыка и фон уровня — из памяти. Проверяется уровень, где стоит герой:
       музыку прошлых уровней игра сама выгружает. Ждём декодирования до 40 с. */
    var cur = LAB.game.G.L, musId = "mus_l" + cur, ambId = LAB.LEVELS[cur].amb || "amb_l" + cur, t0 = Date.now();
    var allBad = function (id) { var d = LAB.Bank.defs[id]; return !!d && d.f.every(function (f) { return LAB.Bank.bad[f]; }); };
    /* Слышно ли музыку на динамике телефона: доля звука выше 350 Гц (фильтр
       верхних частот второго порядка по 20 с записи). Гул ниже 350 Гц динамик
       телефона не играет — такую музыку игрок не слышит вовсе. */
    var hearDb = function (buf) {
      var d = buf.getChannelData(0), sr = buf.sampleRate, n = Math.min(d.length, Math.floor(sr * 20)), s0 = Math.floor((d.length - n) / 2);
      var w = 2 * Math.PI * 350 / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * Math.SQRT1_2), a0 = 1 + al;
      var b0 = (1 + cs) / 2 / a0, b1 = -(1 + cs) / a0, b2 = b0, a1 = -2 * cs / a0, a2 = (1 - al) / a0;
      var x1 = 0, x2 = 0, y1 = 0, y2 = 0, ex = 0, ey = 0;
      for (var i = s0; i < s0 + n; i++) { var x = d[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; ex += x * x; ey += y * y; }
      return ex > 0 ? Math.round(100 * Math.log(ey / ex + 1e-12) / Math.LN10) / 10 : -99;
    };
    var finish = function () {
      var audio = LAB.Bank.ready("step_plate") && LAB.Bank.ready("bump_wall");
      var musicOk = false, secs = Math.round((Date.now() - t0) / 100) / 10, hear = -99, playing = false, buf = null;
      try {
        var f0 = LAB.Bank.defs[musId] && LAB.Bank.defs[musId].f[0];
        buf = f0 ? LAB.Bank.bufs[f0] : null;
        if (buf) hear = hearDb(buf);
        /* музыку должна включить сама игра — проверяется то, что звучит, а не только загрузка */
        var mn = LAB.atmos && LAB.atmos.musicNow ? LAB.atmos.musicNow() : null;
        playing = !!(mn && mn.id === musId && mn.on);
        musicOk = !!buf && buf.duration > 30 && playing && hear >= -12;
      } catch (e) { musicOk = false; }
      var ambOk = LAB.Bank.ready(ambId);
      if (!musicOk) fails.push("музыка не играет" + (allBad(musId) ? " (ошибка декодирования)" : !buf ? " (не успела за " + secs + " с)" : !playing ? " (игра её не включила)" : " (на динамике не слышно: " + hear + " дБ выше 350 Гц)"));
      if (!ambOk) fails.push("фон уровня не декодировался" + (allBad(ambId) ? " (ошибка декодирования)" : ""));
      var tts = "";
      try { tts = window.LabTTS ? window.LabTTS.status() + (window.LabTTS.hasRussian() ? ", русский есть" : ", русского нет") : "нет моста"; } catch (e) { tts = "?"; }
      if (!audio) fails.push("звук не декодировался");
      /* компьютер: голосов Microsoft нет — без голосов игрока говорит встроенный eSpeak */
      if (LAB.desktop && LAB.Speech.backend === "espeak" && LAB.Speech.espSt !== "ready") fails.push("встроенный eSpeak не поднялся");
      log((fails.length ? "selftest FAIL: " + fails.join(" | ") : "selftest ok") + "; этажей: " + floors + "; звук: " + (audio ? "да" : "нет") + "; музыка: " + (musicOk ? "да, " + musId + " за " + secs + " с, на динамике " + hear + " дБ выше 350 Гц" : "нет") + "; речь: " + tts + "; движок речи: " + LAB.Speech.backend + (LAB.Speech.backend === "espeak" ? " (" + LAB.Speech.espSt + ")" : "") + (burstRes ? "; " + burstRes : ""));
      LAB.ui.mainMenu();
    };
    /* Компьютер, голос моста (голоса игрока): серия быстрых действий — каждое
       обрывает речь и начинает новую длинную фразу, — потом короткая фраза. Она
       должна прозвучать сразу, а не после хвоста фраз, которые уже не нужны
       (прежде мост синтезировал их все по очереди, и речь отставала на секунды). */
    var burstRes = "";
    var burst = function (next) {
      var Sp = LAB.Speech, st = "";
      try { st = window.LabTTS ? window.LabTTS.status() : ""; } catch (e) { st = ""; }
      if (!(LAB.desktop && Sp.backend === "android" && st === "ready")) { next(); return; }
      var long = "Проверка речи: длинная фраза, которую игрок обрывает, не дослушав, потому что уже идёт дальше по коридору к лестнице";
      var n = 0, t0b = 0, lastId = null, fin = false, D0 = window.LabTTSDone, E0 = window.LabTTSError;
      var end = function (res, bad) {
        if (fin) return; fin = true; window.LabTTSDone = D0; window.LabTTSError = E0;
        burstRes = res; if (bad) fails.push(res); next();
      };
      window.LabTTSDone = function (id) { if (D0) D0(id); if (lastId && id === lastId) { var s = (Date.now() - t0b) / 1000; end("речь после быстрых действий: " + s.toFixed(1) + " с", s > 8); } };
      window.LabTTSError = function (id) { if (E0) E0(id); if (lastId && id === lastId) end("речь после быстрых действий: сбой фразы", true); };
      var step = function () {
        if (n++ < 15) { Sp.userAct(); LAB.say(long + ", номер " + n + "."); setTimeout(step, 40); return; }
        Sp.userAct(); LAB.say("Готово."); t0b = Date.now(); lastId = Sp.cur && Sp.cur.id;
        if (!lastId) { end("речь после быстрых действий: фраза не пошла", true); return; }
        setTimeout(function () { end("речь после быстрых действий: нет конца фразы за 12 с", true); }, 12000);
      };
      step();
    };
    var poll = function () {
      var ok = LAB.Bank.ready(musId) && LAB.Bank.ready(ambId) && LAB.Bank.ready("step_plate") && LAB.Bank.ready("bump_wall");
      var espWait = LAB.desktop && LAB.Speech.backend === "espeak" && LAB.Speech.espSt === "loading";
      if ((ok && !espWait) || allBad(musId) || Date.now() - t0 > 40000) { burst(finish); return; }
      setTimeout(poll, 500);
    };
    setTimeout(poll, 3000);
  };
  LAB.Sound.setQuiet(true);
  setTimeout(tourNext, 0);
};

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
LAB.start = start;
})();
