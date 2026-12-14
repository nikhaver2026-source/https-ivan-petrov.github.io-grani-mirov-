/* ════════════════════════════════════════════════════════════════════
   «Подземная лаборатория» — мини-игры и головоломки на слух.
   Взлом (повторить сигналы свайпами), настройка магнетронного резонатора
   (убрать биения двух тонов), стабилизация позитронной ловушки (касаться
   в такт пульсу), кодовый замок (четыре диска), схема реле (погасить все
   реле, переключая и соседей), подбор ключа ОКО (быки и коровы на слух),
   настройка частот (расставить тона по высоте), звуковой замок (сыграть
   услышанную мелодию). Пока идёт мини-игра, жесты получает она. Отмена —
   два пальца вниз или «Назад».
   ════════════════════════════════════════════════════════════════════ */
(function () {
"use strict";
var LAB = window.LAB, S = LAB.settings;
function say(t, o) { LAB.say(t, o); }
function sayq(t) { LAB.say(t, { interrupt: false }); }
/* (после 4.5, нелогичность) число и слово — со склонением: «четыре ноты», «три точных касания», «22 биения» */
function pl(n, a, b, c) { n = Math.abs(n) % 100; if (n >= 11 && n <= 14) return c; var m = n % 10; return m === 1 ? a : (m >= 2 && m <= 4 ? b : c); }
var cur = null;

/* Короткий тон: частота, длительность, панорама, тембр. */
/* (звучит через единый обработчик звука; тоны головоломок слышны и при
   выключенных эффектах; с 1.3 — свой канал «Сигналы головоломок», громче
   интерфейса, а музыка и фон на время головоломки стихают) */
function tone(f, dur, pan, type, vol, when) {
  if (!LAB.Sound) return;
  puzzleDuck();
  return LAB.Sound.tone(f, dur, { type: type || "sine", pan: pan, vol: vol == null ? 0.16 : vol, when: when, attack: 0.015, hold: true, force: true, bus: "puzzle", prio: 4 });
}
/* Пока идёт головоломка (и паузы между её частями), мир звучит тише. */
var duckOn = false;
function puzzleDuck() {
  var on = !!cur || gapOn;
  if (on === duckOn) return;
  duckOn = on;
  if (LAB.AE && LAB.AE.setPuzzle) LAB.AE.setPuzzle(on);
}
/* (3.5) приглушение мира переключается там, где головоломка начинается и кончается
   (прежде — опросом раз в 150 мс всю игру, и в меню, и в фоне) */
function finish(ok, val, quiet, away) {
  var c = cur;
  if (!c) return;
  cur = null; puzzleDuck();
  if (c.cleanup) LAB.safe(c.cleanup);
  if (LAB.ui && LAB.ui.refresh) LAB.ui.refresh();
  if (!quiet) LAB.UI[ok ? "ok" : "error"](); /* (5.0) глобус, что остановился сам, — не ошибка: без сигнала */
  if (c.cb) setTimeout(function () {
    var status=val !== undefined ? val : ok;
    if(c.orderResult)c.cb(status,away,c.orderResult);
    else c.cb(status,away);
  }, 30);
  if (ok && !c.practice && LAB.tutor && c.type !== "spin") LAB.tutor.ev("puzzle"); /* (5.0) пойманный глобус — не головоломка: подсказки о замках не нужно */
  if (ok && !c.practice && LAB.stats && c.type) LAB.stats.deed("mini_" + c.type); /* (после 4.6) практика: взлом — интеллект, ритм — ловкость */
}
var lastCancel = 0;
function cancel(silent) {
  if (!cur) return;
  /* (3.5) отойти можно, пока не ошиблись: прерванная после ошибок игра — провал, иначе
     отмена стирала бы промахи и штраф (мина не взрывалась, взлом не поднимал тревогу,
     и новая попытка начиналась с полными жизнями) */
  var c0 = cur, dirty = c0.type === "hack" ? c0.tries < (c0.tries0 || c0.tries) : (c0.tries || 0) > 0 || (c0.misses || 0) > 0 || (c0.errs || 0) > 0;
  lastCancel = dirty ? 0 : Date.now();
  var quiet = cur.type === "ext" && cur.quiet; /* занятие без исхода (инструмент): уйти — не провал */
  if (!silent && !quiet) say(cur.board ? LAB.signalOrder.tr("leave") : cur.name + (dirty ? ": прервано — но ошибки уже сделаны, это провал." : ": прервано."));
  finish(quiet ? true : false, cur.type === "code" ? null : (quiet ? true : false), !!cur.board, cur.board ? !dirty : undefined);
}
/* Внешнее занятие с перехватом жестов (1.6): музыкальный инструмент и т. п.
   ext: { name, handler(g), cleanup, cb, quiet, back } — quiet: уход не
   считается провалом; back() — «Назад» занятие не прерывает, если вернула
   true (2.0: инструмент на весь экран уводят только четыре пальца). */
function start(ext) {
  cur = { type: "ext", name: ext.name || "Занятие", cb: ext.cb, handler: ext.handler, cleanup: ext.cleanup, quiet: !!ext.quiet, back: ext.back || null }; puzzleDuck();
}

/* ════════ ВЗЛОМ: повторить сигналы ════════
   (2.0) У каждого сигнала своя цифра: вверх — 1, вправо — 2, вниз — 3,
   влево — 4. Комбинация звучит вместе с цифрами, ввод — тоже; с
   клавиатуры сигнал можно ввести и цифрой. После верного повтора
   добавляется ещё один сигнал, и комбинация звучит заново. */
var HACK_TONES = { U: { f: 988, pan: 0, w: "вверх", n: 1 }, R: { f: 659, pan: 0.9, w: "вправо", n: 2 }, D: { f: 262, pan: 0, w: "вниз", n: 3 }, L: { f: 523, pan: -0.9, w: "влево", n: 4 } };
var SIG_NUM = ["", "один", "два", "три", "четыре"], NUM_SIG = { 1: "U", 2: "R", 3: "D", 4: "L" };
var SIG_STEP = 0.7; /* между сигналами: слышно и звук, и его цифру */
/* Сигнал и его цифра. */
function playSig(d, when) {
  var h = HACK_TONES[d];
  if (!h) return;
  var c = cur, w = SIG_NUM[h.n];
  var voice = tone(h.f, 0.32, h.pan, "triangle", 0.2, when);
  if(voice && c && c.signalAudio){
    c.signalAudio=c.signalAudio.filter(function(h){return !h.stopped;});
    c.signalAudio.push(voice);
  }
  var sayIt = function () { if (cur === c) say(w); };
  if (when > 0) setTimeout(sayIt, when * 1000 + 60); else sayIt();
}
function ownSignalAudio(c){
  c.signalAudio=[];
  c.cleanup=function(){c.signalAudio.forEach(function(h){if(h.stop)h.stop();});c.signalAudio=[];};
}
/* Комбинация с цифрами; когда отзвучит — fn. */
function playSeq(seq, start, fn) {
  seq.forEach(function (d, i) { playSig(d, start + i * SIG_STEP); });
  if (fn) setTimeout(fn, (start + seq.length * SIG_STEP) * 1000);
}
/* Свайп или цифра от 1 до 4 — сигнал; иначе null. */
function sigOf(g) {
  if (g.kind === "swipe" && g.n === 1) return g.dir;
  if (g.kind === "digit" && NUM_SIG[g.d]) return NUM_SIG[g.d];
  return null;
}
function sigHelp() { return "высокий — вверх, один; справа — вправо, два; низкий — вниз, три; слева — влево, четыре"; }
function hack(len, cb, opts) {
  opts = opts || {};
  len = Math.max(3, Math.min(9, len || 4));
  var seq = [], dirs = ["U", "D", "L", "R"];
  for (var i = 0; i < len; i++) seq.push(dirs[Math.floor(Math.random() * 4)]);
  /* четыре попытки (1.6): ошибка не губит взлом сразу — раунд звучит заново; четвёртая ошибка — защита сработала, и ОКО шлёт проверку */
  cur = { type: "hack", name: opts.title || "Взлом", cb: cb, seq: seq, round: Math.min(3, len), pos: 0, replays: 1, busy: true, tries: (opts.tries || 4) + (LAB.implants ? Math.round(LAB.implants.stat("tries")) : 0), noOko: !!opts.noOko }; puzzleDuck();
  var start=cur;
  ownSignalAudio(start);
  cur.tries0 = cur.tries; /* (3.5) сколько попыток было: отмена после ошибок — провал */
  say((opts.title || "Взлом") + ". Сигналов: " + len + ". Попыток: " + cur.tries + ". У каждого сигнала своя цифра: " + sigHelp() + ". " + LAB.K("Слушайте комбинацию и повторяйте её свайпами; после каждого верного повтора добавляется ещё один сигнал. Касание — повторить комбинацию.", "Слушайте комбинацию и повторяйте её стрелками или цифрами от 1 до 4; после каждого верного повтора добавляется ещё один сигнал. Пробел — повторить комбинацию, Escape — отойти."), { interrupt: true });
  waitSpeech(function () { if(cur===start)playRound(); });
}
function playRound() {
  var c = cur; if (!c || c.type !== "hack") return;
  c.busy = true; c.pos = 0;
  playSeq(c.seq.slice(0, c.round), 0.25, function () { if (cur === c) { c.busy = false; tone(1500, 0.06, 0, "sine", 0.1); } });
}
function hackGesture(g) {
  var c = cur;
  if (g.kind === "tap" && g.n === 1) {
    if (c.busy) return;
    if (c.replays > 0) { c.replays--; playRound(); } else say("Повторов больше нет. Вспоминайте.");
    return;
  }
  var sg = sigOf(g);
  if (!sg || c.busy) return;
  var want = c.seq[c.pos];
  playSig(sg, 0);
  if (sg !== want) {
    c.tries--;
    if (c.tries > 0) {
      /* ошибка: раунд с начала, попыток меньше */
      c.busy = true; c.pos = 0;
      tone(180, 0.2, 0, "sawtooth", 0.1);
      setTimeout(function () { if (cur !== c) return; say("Неверно. Осталось попыток: " + c.tries + ". Сигналы ещё раз."); setTimeout(function () { if (cur === c) playRound(); }, 900); }, 350);
      return;
    }
    c.busy = c.done = true;
    setTimeout(function () { if (cur !== c) return; say("Неверно. Попытки кончились: защита сработала."); hackFailed(c); finish(false); }, 350);
    return;
  }
  c.pos++;
  if (c.pos < c.round) return;
  if (c.round >= c.seq.length) { c.busy = c.done = true; setTimeout(function () { if (cur === c) finish(true); }, 300); return; }
  c.round++; c.replays = 1; c.busy = true;
  /* верно: к комбинации добавляется ещё один сигнал — она звучит заново */
  setTimeout(function () { if (cur !== c) return; tone(1320, 0.08, 0, "sine", 0.12); say("Верно. Ещё сигнал."); waitSpeech(function () { if(cur===c)setTimeout(function(){if(cur===c)playRound();},250); }); }, 300);
}

/* Четыре ошибки подряд: ОКО пеленгует взлом и шлёт проверку — роботов или дрон (не всегда: иногда «Эхо» успевает оборвать сигнал). */
function hackFailed(c) {
  if (c.noOko || !LAB.oko || !LAB.game || !LAB.game.G) return;
  var g = LAB.game.G;
  if (Math.random() < 0.7) { LAB.safe(function () { LAB.oko.event("hack_fail", { x: g.x, y: g.y }); }); sayq("Канал запеленгован: к вам идёт проверка."); }
  else sayq("«Эхо» оборвало канал до пеленга: проверки не будет.");
}

/* ════════ НАСТРОЙКА РЕЗОНАТОРА: убрать биения ════════ */
function tune(cb, opts) {
  opts = opts || {};
  var AE = LAB.AE; AE.ensure();
  var f0 = 220, sign = Math.random() < 0.5 ? -1 : 1;
  var delta = sign * (opts.hard ? 9 + Math.random() * 7 : 5 + Math.random() * 6);
  var c = { type: "tune", name: "Настройка резонатора", cb: cb, f0: f0, delta: delta, step: opts.hard ? 0.5 : 1, tries: 0, limit: 6 };
  cur = c; puzzleDuck();
  /* два тона с биениями — особый звук единого обработчика */
  var hv = LAB.Sound && LAB.Sound.custom("tune", "puzzle", function (x, bus) {
    var g = x.createGain(); g.gain.value = 0; g.connect(bus);
    var o1 = x.createOscillator(), o2 = x.createOscillator();
    o1.type = "sine"; o2.type = "sine";
    o1.frequency.value = f0; o2.frequency.value = f0 + delta;
    o1.connect(g); o2.connect(g); o1.start(); o2.start();
    g.gain.linearRampToValueAtTime(0.09, x.currentTime + 0.6);
    c.o2 = o2; c.g = g;
    return function () { try { g.gain.setTargetAtTime(0, x.currentTime, 0.1); o1.stop(x.currentTime + 0.5); o2.stop(x.currentTime + 0.5); } catch (e) { /* */ } };
  });
  if (hv) c.cleanup = function () { hv.stop(); };
  /* (после 4.5, нелогичность) сколько раз можно зафиксировать мимо — сказано (прежде шестая неудача
     перегревала резонатор без предупреждения, и попытки не назывались) */
  say("Настройка резонатора. Слышите, как звук дрожит? Это биения двух тонов. " + LAB.K("Свайп вверх или вниз — подстроить второй тон, влево или вправо — грубо. Когда дрожь исчезнет, коснитесь дважды. Касание — подсказка.", "Стрелки вверх и вниз — подстроить второй тон, влево и вправо — грубо. Когда дрожь исчезнет, нажмите Enter. Пробел — подсказка.") + " Попыток зафиксировать: " + c.limit + ".", { interrupt: true });
}
function tuneSet() {
  var c = cur;
  if (c.o2) c.o2.frequency.setTargetAtTime(c.f0 + c.delta, LAB.AE.ctx.currentTime, 0.05);
}
function tuneGesture(g) {
  var c = cur;
  if (g.kind === "swipe" && g.n === 1) {
    var st = g.dir === "U" ? c.step : g.dir === "D" ? -c.step : g.dir === "R" ? 3 : -3;
    var before = Math.abs(c.delta);
    c.delta = Math.max(-25, Math.min(25, c.delta + st));
    tuneSet();
    var after = Math.abs(c.delta);
    /* (3.7, нелогичность) писк «ближе — дальше» — подсказка игры: молчит, только когда подсказки «только по запросу»
       (прежде его гасила настройка «Подсказки», теперь это «Подсказки об управлении в окнах» — не о резонаторе) */
    if (!LAB.tutor || LAB.tutor.level() >= 1) LAB.UI.blip(after < before ? 1100 : 500, 0.05, 0.06);
    return;
  }
  if (g.kind === "tap" && g.n === 1) {
    var b = Math.abs(c.delta);
    say(b < 0.8 ? LAB.K("Дрожи почти нет. Фиксируйте двойным касанием.", "Дрожи почти нет. Фиксируйте: Enter.") : b < 2.5 ? "Биения редкие — " + b.toFixed(0) + " в секунду. Совсем рядом." : b < 6 ? "Биения частые: около " + Math.round(b) + " в секунду." : "Звук дрожит сильно: " + Math.round(b) + " " + pl(Math.round(b), "биение", "биения", "биений") + " в секунду.");
    return;
  }
  if (g.kind === "dtap" && g.n === 1) {
    if (Math.abs(c.delta) < 0.8) { say("Резонатор настроен."); finish(true); return; }
    c.tries++;
    if (c.tries >= c.limit) { say("Ещё дрожит. Попытки кончились: резонатор перегрелся. Попробуйте позже."); finish(false); return; }
    say("Ещё дрожит. " + (c.delta > 0 ? "Второй тон выше нужного — " + LAB.K("свайп вниз.", "стрелка вниз.") : "Второй тон ниже нужного — " + LAB.K("свайп вверх.", "стрелка вверх.")) + " Осталось попыток: " + (c.limit - c.tries) + ".");
  }
}

/* ════════ ПОЗИТРОННАЯ ЛОВУШКА: в такт пульсу ════════ */
function rhythm(n, cb, opts) {
  opts=opts||{};
  var c = { type: "rhythm", name: opts.title || "Стабилизация ловушки", cb: cb, need: Math.max(3, n || 3), streak: 0, misses: 0, period: 950, gap: 950, beatN: 0, hitN: -1, next: 0, raw: true, timer: null, ready: false };
  cur = c; puzzleDuck();
  if(opts.intro)say(opts.intro,{interrupt:true});
  else say(c.name + ". Слушайте пульс поля и " + LAB.K("касайтесь экрана одним пальцем точно в такт. Нужно " + c.need + " " + pl(c.need, "точное касание", "точных касания", "точных касаний") + " подряд.", "нажимайте пробел точно в такт. Нужно " + c.need + " " + pl(c.need, "точное нажатие", "точных нажатия", "точных нажатий") + " подряд.") + " Три промаха — выброс.", { interrupt: true });
  waitSpeech(function () {
    if (cur !== c) return;
    c.ready = true;
    var AE = LAB.AE; AE.ensure();
    var beat = function () {
      if (cur !== c) return;
      c.last = performance.now(); c.beatN++;
      c.gap = c.period; /* через сколько прозвучит следующий удар: укороченный такт — со следующего */
      tone(70, 0.22, 0, "sine", 0.24); tone(140, 0.12, 0, "triangle", 0.09);
      c.timer = setTimeout(beat, c.gap);
    };
    c.cleanup = function () { clearTimeout(c.timer); };
    beat();
  });
}
/* Задержка вывода звука (у Bluetooth-наушников — до трёхсот миллисекунд):
   удар слышен позже, чем запланирован, — меряем от того, когда он прозвучал. */
function outLatency() {
  var cx = LAB.AE && LAB.AE.ctx;
  var l = cx ? (cx.outputLatency || 0) + (cx.baseLatency || 0) : 0;
  return Math.max(0, Math.min(0.4, l)) * 1000;
}
function rhythmDown(t) {
  var c = cur;
  if (!c.ready) return;
  var now = t || performance.now(), lat = outLatency();
  /* (после 4.5, нелогичность) касание относится к ближайшему удару, и за удар засчитывается одно: прежде
     три быстрых касания на одном ударе давали «три точных касания подряд», и ловушка решалась без
     ритма; второе касание того же удара — промах. И до следующего удара — тот такт, что уже идёт
     (прежде — укороченный после попадания, и окно касания сдвигалось на 40 мс раньше удара) */
  var since = now - (c.last + lat), to = c.gap - since;
  var off = Math.min(Math.abs(since), Math.abs(to)), beatI = Math.abs(since) <= Math.abs(to) ? c.beatN : c.beatN + 1;
  var inWin = off <= 140 + Math.min(60, lat * 0.25);
  if (inWin && beatI !== c.hitN) {
    c.hitN = beatI;
    c.streak++;
    tone(1320 + c.streak * 80, 0.07, 0, "sine", 0.14);
    if (c.streak >= c.need) { clearTimeout(c.timer); c.done = true; setTimeout(function () { if (cur !== c) return; say("Ловушка стабильна."); finish(true); }, 250); return; } /* итог решён: лишнее касание его не перебьёт */
    c.period = Math.max(620, c.period - 40);
  } else {
    c.streak = 0; c.misses++;
    tone(180, 0.18, 0, "sawtooth", 0.1);
    if (c.misses >= 3) { clearTimeout(c.timer); finish(false); return; }
    sayq(inWin ? LAB.K("Лишнее касание: на удар — одно.", "Лишнее нажатие: на удар — одно.") : since >= 0 && since < c.gap / 2 ? "Поздно." : "Рано.");
  }
}

/* ════════ КОДОВЫЙ ЗАМОК: четыре диска ════════ */
function code(cb, opts) {
  opts = opts || {};
  /* (3.0) opts.pin — пароль компьютера: те же четыре позиции, но слова про цифры, а не про диски */
  cur = { type: "code", name: opts.title ? opts.title + (opts.pin ? "" : ": кодовый замок") : "Кодовый замок", cb: cb, d: [0, 0, 0, 0], i: 0, w: opts.pin ? "Цифра" : "Диск" }; puzzleDuck();
  say((opts.title ? opts.title + ". " : "") + (opts.pin ? "Пароль — четыре цифры. " : "Кодовый замок. Четыре диска. ") + LAB.K("Свайп вверх или вниз — цифра, вправо или влево — следующая или прошлая позиция, двойное касание — ввести " + (opts.pin ? "пароль" : "код") + ". Касание — повторить набранное, два пальца вниз — отойти.", "Стрелки вверх и вниз — цифра, вправо и влево — следующая или прошлая позиция, цифры от 0 до 9 — набрать сразу, Enter — ввести " + (opts.pin ? "пароль" : "код") + ". Пробел — повторить набранное, Escape — отойти.") + " " + (opts.pin ? "Цифра" : "Диск") + " 1: 0.", { interrupt: true });
}
function codeGesture(g) {
  var c = cur;
  if (g.kind === "swipe" && g.n === 1) {
    if (g.dir === "U" || g.dir === "D") {
      c.d[c.i] = (c.d[c.i] + (g.dir === "U" ? 1 : 9)) % 10;
      tone(600 + c.d[c.i] * 60, 0.05, 0, "square", 0.05);
      say(String(c.d[c.i]));
    } else {
      c.i = (c.i + (g.dir === "R" ? 1 : 3)) % 4;
      tone(900, 0.04, 0, "sine", 0.08);
      say((c.w || "Диск") + " " + (c.i + 1) + ": " + c.d[c.i]);
    }
    return;
  }
  /* клавиатура: цифра сразу ставится на диск, и набор идёт к следующему */
  if (g.kind === "digit") {
    c.d[c.i] = g.d;
    tone(600 + g.d * 60, 0.05, 0, "square", 0.05);
    if (c.i < 3) { c.i++; say(String(g.d)); }
    else say(g.d + ". Набрано: " + c.d.join(" ") + ". Enter — ввести " + (c.w === "Цифра" ? "пароль" : "код") + ".");
    return;
  }
  if (g.kind === "tap" && g.n === 1) { say("Набрано: " + c.d.join(" ") + ". " + (c.w || "Диск") + " " + (c.i + 1) + "."); return; }
  if (g.kind === "dtap" && g.n === 1) { var v = c.d.join(""); finish(true, v); }
}

/* ════════ СХЕМА РЕЛЕ: погасить все реле ════════
   Реле стоят в ряд слева направо; у каждого свой тон и своя сторона.
   Горящие реле звучат аккордом. Переключить реле — переключаются и оба
   соседа (в кольце — по кругу). Нужно, чтобы все погасли: аккорд стих. */
var REL_F = [262, 294, 330, 392, 440, 523, 587, 659];
function relays(n, cb, opts) {
  opts = opts || {};
  n = Math.max(3, Math.min(8, n || 4));
  var st = [], i, seed = opts.seed == null ? Math.floor(Math.random() * 1e9) : opts.seed;
  var rnd = LAB.Rng ? LAB.Rng("relays", seed) : { int: function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); } };
  for (i = 0; i < n; i++) st.push(false);
  var supplied=Number(opts.limit);
  var c = { type: "relays", name: opts.title || "Схема реле", cb: cb, n: n, st: st, pos: 0, ring: !!opts.ring, moves: 0, limit: supplied>0 && isFinite(supplied) ? Math.max(1,Math.floor(supplied)) : n * 3 + 2 };
  /* Construct from the all-off state. For a short move budget use distinct
     switches within that budget, so applying the same switches solves it.
     A zero combination or exhausted generator must not invent a state. */
  var target = Math.min(n,c.limit);
  for(var attempt=0;attempt<40 && !st.some(Boolean);attempt++){
    var available=[];
    for(i=0;i<n;i++)available.push(i);
    var presses=rnd.int(1,target);
    for(i=0;i<presses;i++){
      var at=rnd.int(0,available.length-1);
      relayPress(c,available.splice(at,1)[0]);
    }
  }
  if(!st.some(Boolean))relayPress(c,rnd.int(0,n-1));
  cur = c; puzzleDuck();
  say((opts.title || "Схема реле") + ". Реле: " + n + (c.ring ? ", замкнуты в кольцо" : "") + ". Горящие реле звучат. Переключая реле, вы переключаете и соседей. Погасите все. " +
    LAB.K("Свайп влево и вправо — выбрать реле, двойное касание — переключить, касание — послушать схему.", "Стрелки влево и вправо — выбрать реле, Enter — переключить, пробел — послушать схему, Escape — отойти.") + " Ходов не больше " + c.limit + ".", { interrupt: true });
  waitSpeech(function () { if (cur === c) relayChord(c, true); });
}
function relayPress(c, i) {
  var flip = [i, i - 1, i + 1];
  flip.forEach(function (j) {
    if (c.ring) j = (j + c.n) % c.n;
    if (j >= 0 && j < c.n) c.st[j] = !c.st[j];
  });
}
function relayPan(c, i) { return c.n > 1 ? -0.9 + 1.8 * i / (c.n - 1) : 0; }
function relayChord(c, speak) {
  var on = [];
  /* аккорд горящих реле: чем больше голосов, тем тише каждый — канал головоломок громкий, аккорд не хрипит */
  var nOn = c.st.filter(function (v) { return v; }).length, rv = 0.11 * Math.min(1, 3 / Math.max(1, nOn));
  c.st.forEach(function (v, i) { if (v) { on.push(i + 1); tone(REL_F[i], 0.9, relayPan(c, i), "triangle", rv, i * 0.07); } });
  if (!on.length) tone(1700, 0.08, 0, "sine", 0.1);
  if (speak) sayq(on.length ? "Горят: " + on.join(", ") + "." : "Все погашены.");
}
function relaysGesture(g) {
  var c = cur;
  if (g.kind === "swipe" && g.n === 1 && (g.dir === "L" || g.dir === "R")) {
    c.pos = Math.max(0, Math.min(c.n - 1, c.pos + (g.dir === "R" ? 1 : -1)));
    var v = c.st[c.pos];
    if (v) tone(REL_F[c.pos], 0.25, relayPan(c, c.pos), "triangle", 0.15); else tone(180, 0.05, relayPan(c, c.pos), "square", 0.06);
    say("Реле " + (c.pos + 1) + (v ? ", горит" : ", погашено"));
    return;
  }
  if (g.kind === "tap" && g.n === 1) { relayChord(c, true); return; }
  if (g.kind === "dtap" && g.n === 1) {
    relayPress(c, c.pos); c.moves++;
    tone(900, 0.04, relayPan(c, c.pos), "square", 0.08);
    if (!c.st.some(function (v) { return v; })) { c.done = true; setTimeout(function () { if (cur !== c) return; tone(523, 0.15, 0, "sine", 0.14); tone(784, 0.3, 0, "sine", 0.14, 0.15); say("Схема погашена."); finish(true); }, 250); return; }
    setTimeout(function () { if (cur === c) relayChord(c, false); }, 200);
    if (c.moves >= c.limit) { c.done = true; setTimeout(function () { if (cur !== c) return; say("Ходы кончились: схема перегрелась."); finish(false); }, 900); }
  }
}

/* ════════ ПОДБОР КЛЮЧА: быки и коровы на слух ════════
   Ключ — несколько разных цифр от 1 до 6. После каждой попытки: сколько
   цифр на своём месте (высокие сигналы) и сколько есть, но не на месте
   (низкие сигналы). */
/* (3.7) «пять разных цифр», «три разные цифры», «одна цифра» — словами и с верным склонением (прежде «5 разные цифры») */
function keyDigits(n) {
  var w = ["ноль", "одна", "две", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять", "десять"][n] || String(n);
  var m10 = n % 10, m100 = n % 100, one = m10 === 1 && m100 !== 11, few = m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14);
  return w + (one ? (n === 1 ? " цифра" : " разная цифра") : few ? " разные цифры" : " разных цифр");
}
function bulls(len, cb, opts) {
  opts = opts || {};
  len = Math.max(3, Math.min(5, len || 3));
  var pool = [1, 2, 3, 4, 5, 6], key = [];
  for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
  key = pool.slice(0, len);
  var c = { type: "bulls", name: opts.title || "Подбор ключа", cb: cb, key: key, len: len, d: [], i: 0, tries: 0, limit: opts.limit || (len === 3 ? 9 : len === 4 ? 11 : 13), hist: [] };
  for (var k = 0; k < len; k++) c.d.push(k + 1);
  cur = c; puzzleDuck();
  say(LAB.dot(opts.title || "Подбор ключа") + " Ключ — " + keyDigits(len) + " от одной до шести. После каждой попытки высокий сигнал — цифра на своём месте, низкий — цифра есть, но не там. " +
    LAB.K("Свайп вверх и вниз — цифра, влево и вправо — позиция, двойное касание — проверить, касание — что набрано и прошлые попытки.", "Стрелки вверх и вниз — цифра, влево и вправо — позиция, цифры от 1 до 6 — набрать сразу, Enter — проверить, пробел — что набрано и прошлые попытки, Escape — отойти.") + " Попыток: " + c.limit + ".", { interrupt: true });
}
function bullsGesture(g) {
  var c = cur;
  if (g.kind === "swipe" && g.n === 1) {
    c.fresh = false; /* позицию выбрали сами — цифра встанет туда */
    if (g.dir === "U" || g.dir === "D") { c.d[c.i] = ((c.d[c.i] - 1 + (g.dir === "U" ? 1 : 5)) % 6) + 1; tone(500 + c.d[c.i] * 80, 0.05, 0, "square", 0.05); say(String(c.d[c.i])); }
    else { c.i = (c.i + (g.dir === "R" ? 1 : c.len - 1)) % c.len; tone(900, 0.04, 0, "sine", 0.08); say("Позиция " + (c.i + 1) + ": " + c.d[c.i]); }
    return;
  }
  /* (после 4.5, нелогичность) после проверки новая попытка цифрами набирается с первой позиции: прежде
     курсор оставался на последней, и набранные «4 5 6» превращались в «1 2 6» */
  if (g.kind === "digit") { if (g.d >= 1 && g.d <= 6) { if (c.fresh) { c.fresh = false; c.i = 0; } c.d[c.i] = g.d; tone(500 + g.d * 80, 0.05, 0, "square", 0.05); if (c.i < c.len - 1) { c.i++; say(String(g.d)); } else say(g.d + ". Набрано: " + c.d.join(" ") + "."); } return; }
  /* (после 4.5, просьба автора: «проверь, чтобы эта головоломка выполнялась логично») ключ выводят из
     всех прошлых попыток, а не из последних: касание называет каждую, по номерам (прежде — только
     четыре последние, а попыток бывает до тринадцати) */
  if (g.kind === "tap" && g.n === 1) { say("Набрано: " + c.d.join(" ") + ". " + (c.hist.length ? "Было: " + c.hist.map(function (h, i) { return "попытка " + (i + 1) + ": " + h; }).join("; ") + "." : "Попыток ещё не было.") + " Осталось попыток: " + (c.limit - c.tries) + "."); return; }
  if (g.kind === "dtap" && g.n === 1) {
    var uniq = c.d.filter(function (v, i, a) { return a.indexOf(v) === i; });
    if (uniq.length < c.len) { say("Цифры ключа не повторяются. Наберите разные."); return; }
    c.tries++;
    var exact = 0, near = 0;
    c.d.forEach(function (v, i) { if (c.key[i] === v) exact++; else if (c.key.indexOf(v) >= 0) near++; });
    for (var a = 0; a < exact; a++) tone(1320, 0.12, 0, "sine", 0.14, a * 0.18);
    for (var b = 0; b < near; b++) tone(330, 0.14, 0, "triangle", 0.14, (exact + b) * 0.18);
    if (!exact && !near) tone(150, 0.25, 0, "sawtooth", 0.08);
    c.hist.push(c.d.join(" ") + ": на месте " + exact + ", не на месте " + near);
    c.fresh = true;
    if (exact === c.len) { c.done = true; setTimeout(function () { if (cur !== c) return; say("Ключ подобран: " + c.d.join(" ") + "."); finish(true); }, 300 + c.len * 180); return; }
    var left = c.limit - c.tries;
    if (left <= 0) c.done = true;
    setTimeout(function () {
      if (cur !== c) return;
      if (left <= 0) { say("На месте " + exact + ", не на месте " + near + ". Попытки кончились: ключ сменился."); finish(false); return; }
      say("На месте " + exact + ", не на месте " + near + ". Осталось попыток: " + left + ".");
    }, 250 + (exact + near) * 180);
  }
}

/* ════════ НАСТРОЙКА ЧАСТОТ: расставить тона по высоте ════════
   Тона перепутаны. Свайп вверх меняет тон под курсором местами с соседом
   справа. Расставьте от низкого слева к высокому справа. */
/* orderMode "hybrid" / "cipher": five pitch-letter pairs; optionally opts.word
   specifies a localized five-letter target. On successful acknowledgement the
   callback receives (true, undefined, {mode, word, letters, shift}). */
function sortTones(n, cb, opts) {
  opts = opts || {};
  n = Math.max(3, Math.min(7, n || 4));
  var order=LAB.signalOrder, board=order && order.create(n,opts);
  if(board){
    var p={type:"sort",name:board.name,cb:cb,arr:board.arr,n:n,pos:0,swaps:0,limit:board.limit,board:board,practice:!!opts.practice};
    p.cleanup=function(){stopSortAudio(p);};
    cur=p; puzzleDuck();
    var help=board.pair?LAB.K(order.tr("pairTouch"),order.tr("pairKeys")):LAB.K(order.tr(board.letter?"touch":"toneTouch"),order.tr(board.letter?"keys":"toneKeys"));
    var pitchHelp=board.pair && order.pitchLabels() ? " "+order.tr("pitchLabelsHelp") : "";
    say(p.name+". "+(board.letter?order.read(p):board.prompt)+pitchHelp+" "+help,{interrupt:true,speechLocale:order.lang()});
    if(!board.letter)waitSpeech(function(){if(cur===p && !p.played)sortPlay(p);});
    return;
  }
  var base = [220, 262, 311, 370, 440, 523, 622].slice(0, n), arr = base.slice();
  do { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; } } while (arr.every(function (v, k) { return v === base[k]; }));
  var c = { type: "sort", name: opts.title || "Настройка частот", cb: cb, arr: arr, n: n, pos: 0, swaps: 0, limit: opts.limit || n * 3 };
  cur = c; puzzleDuck();
  say((opts.title || "Настройка частот") + ". Тонов: " + n + ", они перепутаны. Расставьте их от низкого слева к высокому справа. " +
    LAB.K("Свайп влево и вправо — выбрать тон, свайп вверх — поменять его местами с соседом справа, касание — проиграть все, двойное касание — проверить.", "Стрелки влево и вправо — выбрать тон, стрелка вверх — поменять с соседом справа, пробел — проиграть все, Enter — проверить, Escape — отойти.") + " Перестановок не больше " + c.limit + ".", { interrupt: true });
  waitSpeech(function () { if (cur === c) sortPlay(c); });
}
function stopSortAudio(c) {
  (c.audio||[]).forEach(function(h){if(h)h.stop();});
  c.audio=[];
  c.audioSerial=(c.audioSerial||0)+1;
  clearTimeout(c.audioTimer);
}
function pairAudio(c,places,phrase) {
  stopSortAudio(c); c.played=true;
  var order=LAB.signalOrder, speech={interrupt:true,speechLocale:order.lang()};
  /* Muting the puzzle bus must not hide the ordering clue. Use one replay
     caption/utterance for the current row, with no waits for inaudible tones. */
  if(order.muted()){
    say(places.map(function(pos){return order.position(c,pos);}).join(". ")+(phrase?". "+phrase:""),speech);
    return;
  }
  var i=0,serial=c.audioSerial,checkSince=Date.now();
  function alive(){return cur===c && c.audioSerial===serial;}
  function next(){
    if(!alive())return;
    /* Never lay a tone over a spoken label. A new gesture invalidates this
       queue and can replay any pair immediately, without stale labels. */
    if(LAB.Speech.busy()){if(Date.now()-checkSince<10000)c.audioTimer=setTimeout(next,80);return;}
    if(i===places.length){if(phrase)say(phrase,speech);return;}
    var pos=places[i++], label=order.position(c,pos);
    sortTone(c,c.arr[pos],0.27,0,0.17);
    c.audioTimer=setTimeout(function(){
      if(!alive())return;
      say(label,speech);
      checkSince=Date.now();
      c.audioTimer=setTimeout(next,190);
    },300);
  }
  next();
}
function sortTone(c,f,d,pan,vol,when) {
  var h=tone(f,d,pan,"triangle",vol,when);
  if(c.board)c.audio.push(h);
}
function sortPlay(c) {
  if(c.board && c.board.pair){
    pairAudio(c,c.arr.map(function(f,i){return i;}),LAB.signalOrder.tr("remaining")+" "+(c.limit-c.swaps)+".");
    return;
  }
  if(c.board && c.board.letter){say(LAB.signalOrder.read(c));return;}
  if(c.board){stopSortAudio(c);c.played=true;}
  c.arr.forEach(function(f,i){sortTone(c,f,0.3,c.n>1?-0.8+1.6*i/(c.n-1):0,0.15,i*0.38);});
}
function readPairResult(c) {
  var order=LAB.signalOrder;
  say(order.resultText(c.board)+" "+LAB.K(order.tr("reviewTouch"),order.tr("reviewKeys")),{interrupt:true});
}
function pairStage(c,g) {
  var order=LAB.signalOrder,b=c.board;
  if(c.phase==="reveal"){
    if(g.n===1 && g.kind==="tap")readPairResult(c);
    if(g.n===1 && g.kind==="dtap"){c.orderResult=order.result(b);finish(true);}
    return;
  }
  if(g.n!==1)return;
  if(g.kind==="tap"){say(order.clue(b,c.answer),{interrupt:true});return;}
  if(g.kind==="swipe" && (g.dir==="L" || g.dir==="R")){
    c.answer=(c.answer+b.choices.length+(g.dir==="R"?1:-1))%b.choices.length;
    say(order.choice(b,c.answer),{interrupt:true});
    return;
  }
  if(g.kind==="dtap"){
    if(b.choices[c.answer]!==b.word){LAB.UI.error();say(order.tr("cipherWrong")+" "+order.clue(b,c.answer),{interrupt:true});return;}
    c.phase="reveal";readPairResult(c);
  }
}
function sortGesture(g) {
  var c = cur;
  var order=LAB.signalOrder, letters=c.board && c.board.letter, pair=c.board && c.board.pair;
  if(c.phase){pairStage(c,g);return;}
  if(c.board && !letters){stopSortAudio(c);c.played=true;}
  if (g.kind === "swipe" && g.n === 1) {
    if (g.dir === "L" || g.dir === "R") {
      c.pos=Math.max(0,Math.min(c.n-1,c.pos+(g.dir==="R"?1:-1)));
      if(letters){say(order.position(c,c.pos));return;}
      if(pair){pairAudio(c,[c.pos]);return;}
      sortTone(c,c.arr[c.pos],0.3,0,0.16);
      sayq((c.board?order.tr("slot"):"Тон")+" "+(c.pos+1)); return;
    }
    if (g.dir === "U" || g.dir === "D") {
      if (c.pos >= c.n - 1) { say(c.board ? order.tr(letters?"edge":"toneEdge") : "Справа соседа нет. Выберите тон левее."); return; }
      var t = c.arr[c.pos]; c.arr[c.pos] = c.arr[c.pos + 1]; c.arr[c.pos + 1] = t; c.swaps++;
      if(letters){LAB.UI.click();say(order.position(c,c.pos)+". "+order.position(c,c.pos+1)+". "+order.tr("remaining")+" "+(c.limit-c.swaps)+".");}
      else if(pair){pairAudio(c,[c.pos,c.pos+1],order.tr("remaining")+" "+(c.limit-c.swaps)+".");}
      else {sortTone(c,c.arr[c.pos],0.2,-0.3,0.15);sortTone(c,c.arr[c.pos+1],0.2,0.3,0.15,0.22);}
      if (c.swaps >= c.limit && !sorted(c)) { if(pair)stopSortAudio(c);c.done = true; setTimeout(function () { if (cur !== c) return; say(c.board?order.tr("exhausted"):"Перестановки кончились: настройка сбилась."); finish(false); }, 700); }
      return;
    }
  }
  if (g.kind === "tap" && g.n === 1) { sortPlay(c); return; }
  if (g.kind === "dtap" && g.n === 1) {
    if (sorted(c)) {
      if(pair){
        if(c.board.shift){
          c.phase="cipher"; c.answer=0;
          say(order.clue(c.board,c.answer)+" "+LAB.K(order.tr("cipherTouch"),order.tr("cipherKeys")),{interrupt:true});
        } else {c.phase="reveal";readPairResult(c);}
        return;
      }
      c.done=true;
      if(letters){finish(true);return;}
      sortPlay(c);
      setTimeout(function(){if(cur!==c)return;if(!c.board)say("Частоты выстроены.");finish(true);},c.n*380+200);
    }
    else if(c.board){LAB.UI.error();say(letters?order.tr("wrong")+" "+order.read(c):order.tr("toneWrong"));}
    else { tone(160, 0.25, 0, "sawtooth", 0.08); say("Ещё не по порядку. Послушайте все тона: " + LAB.K("касание.", "пробел.")); } /* (3.7) на клавиатуре — пробел */
  }
}
function sorted(c) { if(c.board)return c.arr.every(function(v,i){return v===c.board.goal[i];}); for (var i = 1; i < c.n; i++) if (c.arr[i] < c.arr[i - 1]) return false; return true; }

/* ════════ ЗВУКОВОЙ ЗАМОК: сыграть известную мелодию ════════
   Мелодию игрок слышал на радиоприёмнике; «Эхо» может напомнить её раз. */
function melody(seq, cb, opts) {
  opts = opts || {};
  var c = { type: "melody", name: opts.title || "Звуковой замок", cb: cb, seq: seq.split(""), pos: 0, replays: opts.replays == null ? 1 : opts.replays, busy: true, mirror: !!opts.mirror };
  ownSignalAudio(c);
  c.remind = c.replays > 0;
  cur = c; puzzleDuck();
  /* (после 4.5, нелогичность) «четыре ноты», а не «4 нот»; что одна фальшивая нота сбрасывает мелодию —
     сказано; и если напомнить мелодию «Эхо» не может (древний узел без подсказок), касание этого не
     обещает (прежде обещало, а на касание отвечало «больше не напомнит») */
  var mem = "Напомнить её «Эхо» не сможет: играйте по памяти.";
  say((opts.title || "Звуковой замок") + ". Сыграйте мелодию: " + c.seq.length + " " + pl(c.seq.length, "нота", "ноты", "нот") + ". Одна фальшивая нота сбрасывает всю мелодию. " + (c.mirror ? "Замок зеркальный: левое и правое поменяны местами. " : "") + "У каждого звука своя цифра: " + sigHelp() + ". " +
    (c.remind ? LAB.K("Играйте свайпами. Касание — «Эхо» напомнит мелодию.", "Играйте стрелками или цифрами от 1 до 4. Пробел — «Эхо» напомнит мелодию, Escape — отойти.") : LAB.K("Играйте свайпами. " + mem, "Играйте стрелками или цифрами от 1 до 4. " + mem + " Escape — отойти.")), { interrupt: true });
  waitSpeech(function () { if (cur === c) { c.busy = false; tone(1500, 0.06, 0, "sine", 0.1); } });
}
function melodyGesture(g) {
  var c = cur;
  if (g.kind === "tap" && g.n === 1) {
    if (c.busy) return;
    if (c.replays <= 0) { say(c.remind ? "«Эхо» больше не напомнит. Вспоминайте." : "Напомнить мелодию «Эхо» не может: играйте по памяти."); return; }
    c.replays--; c.busy = true; c.pos = 0;
    playSeq(c.seq, 0.2, function () { if (cur === c) { c.busy = false; tone(1500, 0.06, 0, "sine", 0.1); } });
    return;
  }
  var sg = sigOf(g);
  if (!sg || c.busy) return;
  var want = c.seq[c.pos];
  if (c.mirror) want = want === "L" ? "R" : want === "R" ? "L" : want;
  playSig(sg, 0);
  if (sg !== want) { c.done = true; setTimeout(function () { if (cur !== c) return; say("Фальшь. Замок сбросил мелодию."); finish(false); }, 350); return; }
  c.pos++;
  if (c.pos >= c.seq.length) { c.done = true; setTimeout(function () { if (cur === c) finish(true); }, 300); }
}

/* ════════ СИНХРОНИЗАЦИЯ: два механизма в такт ════════
   Слева бьёт ведущий механизм — ровно; справа ведомый — быстрее или
   медленнее. Свайп вверх — ведомый быстрее, вниз — медленнее. Когда такты
   сходятся, зубья сами входят в зацепление: оба удара звучат как один,
   сдвоенный. Тогда — двойное касание: сцепить. Сцепили вразнобой —
   зубья скрежещут, ведомый сбивается; три раза — механизмы встали. Касание —
   «Эхо» подскажет, спешит ведомый или отстаёт (дважды). */
function sync(cb, opts) {
  opts = opts || {};
  var pA = 900, off = (Math.random() < 0.5 ? -1 : 1) * (120 + Math.floor(Math.random() * 4) * 40);
  var c = { type: "sync", name: opts.title || "Синхронизация", cb: cb, pA: pA, pB: pA + off, step: 40, tries: 0, limit: opts.limit || 3, hints: 2, ready: false, aligned: false, tA: 0 };
  cur = c; puzzleDuck();
  /* (после 4.5, нелогичность) сколько попыток сцепить и подсказок — сказано сразу (прежде узнавалось после
     первого скрежета, а о двух подсказках — когда они кончались) */
  say((opts.title || "Синхронизация") + ". Слева — ведущий механизм, справа — ведомый. " + LAB.K("Свайп вверх — ведомый быстрее, вниз — медленнее. Когда удары сольются в один, двойное касание — сцепить. Касание — подсказка.", "Стрелка вверх — ведомый быстрее, вниз — медленнее. Когда удары сольются в один, Enter — сцепить. Пробел — подсказка, Escape — отойти.") + " Попыток сцепить: " + c.limit + ", подсказок: " + c.hints + ".", { interrupt: true });
  waitSpeech(function () {
    if (cur !== c) return;
    c.ready = true;
    var a = function () { if (cur !== c) return; c.tA = performance.now(); tone(147, 0.14, -0.85, "square", 0.17); c.timerA = setTimeout(a, c.pA); };
    var b = function () {
      if (cur !== c) return;
      tone(c.aligned ? 147 : 294, 0.12, c.aligned ? 0.85 : 0.85, "triangle", 0.16);
      var next = c.pB;
      /* такты сошлись — ведомый подтягивается к удару ведущего */
      if (!c.aligned && Math.abs(c.pB - c.pA) <= 20) { c.aligned = true; c.pB = c.pA; next = Math.max(30, c.pA - ((performance.now() - c.tA) % c.pA)); }
      c.timerB = setTimeout(b, next);
    };
    c.cleanup = function () { clearTimeout(c.timerA); clearTimeout(c.timerB); };
    a(); c.timerB = setTimeout(b, 260 + Math.floor(Math.random() * 300));
  });
}
function syncGesture(g) {
  var c = cur;
  if (!c.ready) return;
  if (g.kind === "swipe" && g.n === 1 && (g.dir === "U" || g.dir === "D")) {
    if (c.aligned) { tone(1500, 0.05, 0, "sine", 0.08); return; } /* в зацеплении — не трогать */
    c.pB = Math.max(450, Math.min(1500, c.pB + (g.dir === "U" ? -c.step : c.step)));
    tone(g.dir === "U" ? 880 : 440, 0.04, 0.6, "sine", 0.06);
    return;
  }
  if (g.kind === "tap" && g.n === 1) {
    if (c.hints <= 0) { say("Подсказок больше нет: слушайте удары."); return; }
    c.hints--;
    var d = c.pB - c.pA;
    say(c.aligned ? "Удары слились: можно сцеплять." : Math.abs(d) <= 60 ? (d > 0 ? "Ведомый чуть отстаёт." : "Ведомый чуть спешит.") : d > 0 ? "Ведомый отстаёт." : "Ведомый спешит.");
    return;
  }
  if (g.kind === "dtap" && g.n === 1) {
    if (c.aligned) { c.done = true; tone(523, 0.15, 0, "sine", 0.14); tone(784, 0.3, 0, "sine", 0.14, 0.15); setTimeout(function () { if (cur !== c) return; say("Механизмы сцеплены: идут в такт."); finish(true); }, 300); return; }
    c.tries++;
    tone(110, 0.35, 0, "sawtooth", 0.12);
    if (c.tries >= c.limit) { c.done = true; setTimeout(function () { if (cur !== c) return; say("Зубья скрежещут: механизмы встали."); finish(false); }, 400); return; }
    c.pB = c.pA + (Math.random() < 0.5 ? -1 : 1) * (120 + Math.floor(Math.random() * 3) * 40);
    say("Скрежет: зубья не в зацеплении, ведомый сбился. Попыток осталось: " + (c.limit - c.tries) + ".");
  }
}

/* ════════ ГЛОБУС: остановить пальцем на метке (5.0, просьба автора) ════════
   Глобус раскручен и замедляется; раз в оборот под пальцем проходит метка — горы, крестик,
   булавка с флажком — и слышен её звук (cue). Касание экрана (пробел) в этот миг прижимает
   глобус, и палец ложится на метку. Касание одно: мимо — палец ложится на другое место; не
   коснулись — глобус останавливается сам. Задержка вывода звука учтена, как в ритме ловушки. */
function spin(opts, cb) {
  opts = opts || {};
  var c = { type: "spin", name: opts.title || "Глобус", cb: cb, raw: true, ready: false, done: false, timers: [], cueAt: [], next: 0,
    revs: Math.max(4, opts.revs || 9), p0: opts.p0 || 700, k: opts.k || 1.16, cue: opts.cue || "globe_bump", win: opts.win || 170 };
  cur = c; puzzleDuck();
  say(opts.intro || ("Глобус крутится. " + LAB.K("Коснитесь экрана", "Нажмите пробел") + " в тот миг, когда под пальцем пройдёт метка."));
  waitSpeech(function () {
    if (cur !== c) return;
    c.ready = true;
    if (LAB.AE && LAB.AE.ensure) LAB.AE.ensure();
    var play = function (id, o, f, d) {
      if (LAB.Bank && LAB.Bank.has && LAB.Bank.has(id) && LAB.atmos) LAB.atmos.play(id, o);
      else tone(f, d, 0, "triangle", 0.12); /* записи нет — тон, чтобы метку было слышно */
    };
    var P = c.p0, at = 0, ph = 0.35 + Math.random() * 0.4, t0 = performance.now();
    play("globe_push", { bus: "puzzle", gain: 0.9 }, 220, 0.12);
    for (var i = 0; i < c.revs; i++) {
      (function (rs, cueT, gain) {
        c.timers.push(setTimeout(function () { if (cur === c && !c.done) play("globe_rev", { bus: "puzzle", gain: 0.12 + 0.25 * gain, rate: 0.85 + 0.3 * gain }, 120, 0.05); /* шорох оборота тише метки: метку не спутать */ }, rs));
        c.timers.push(setTimeout(function () {
          if (cur !== c || c.done) return;
          c.cueAt.push(performance.now()); c.next = 0;
          play(c.cue, { bus: "puzzle", gain: 1 }, 1700, 0.05);
        }, cueT));
      })(at, at + ph * P, 1 - i / c.revs);
      at += P; P *= c.k;
    }
    /* ближайшая будущая метка — чтобы касание чуть раньше звука тоже засчитывалось */
    c.plan = []; var a2 = 0, P2 = c.p0; for (var j = 0; j < c.revs; j++) { c.plan.push(t0 + a2 + ph * P2); a2 += P2; P2 *= c.k; }
    c.timers.push(setTimeout(function () {
      if (cur !== c || c.done) return;
      c.done = true;
      play("globe_stop", { bus: "puzzle", gain: 0.6 }, 160, 0.1);
      setTimeout(function () { if (cur === c) finish(false, { hit: false, self: true }, true); }, 250);
    }, at + 150));
    c.cleanup = function () { c.timers.forEach(clearTimeout); };
  });
}
function spinDown(t) {
  var c = cur;
  if (!c.ready || c.done) return;
  var now = t || performance.now(), lat = outLatency(), heard = now - lat, best = 1e9;
  c.cueAt.forEach(function (x) { best = Math.min(best, Math.abs(heard - x)); });
  (c.plan || []).forEach(function (x) { if (x > heard) best = Math.min(best, Math.abs(heard - x)); });
  var hit = best <= c.win + Math.min(60, lat * 0.25);
  c.done = true; c.timers.forEach(clearTimeout);
  if (LAB.Bank && LAB.Bank.has && LAB.Bank.has("globe_stop") && LAB.atmos) LAB.atmos.play("globe_stop", { bus: "puzzle", gain: 1 });
  else tone(hit ? 880 : 180, 0.12, 0, hit ? "sine" : "sawtooth", 0.1);
  setTimeout(function () { if (cur === c) finish(hit, { hit: hit, off: Math.round(best) }); }, 220);
}

/* Подождать, пока «Эхо» договорит инструкцию (но не дольше 9 секунд). */
function waitSpeech(fn) {
  var t0 = Date.now();
  var chk = function () {
    if (!LAB.Speech.busy() || Date.now() - t0 > 9000) { setTimeout(fn, 300); return; }
    setTimeout(chk, 150);
  };
  setTimeout(chk, 400);
}

/* Жесты — мини-игре. (2.2) Пауза между шагами цепочки длится, пока не начнётся
   следующий шаг, а не 800 мс: опоздавший таймер не пускает жесты в игру и не
   даёт миру сделать ход между двумя головоломками. */
var gapOn = false, gapCancel = false;
function gesture(g) {
  if (!cur) {
    /* пауза между шагами цепочки: жесты не уходят в игру */
    if (gapOn) { if ((g.kind === "swipe" && g.n === 2 && g.dir === "D") || g.kind === "back") { gapCancel = true; lastCancel = Date.now(); } return true; }
    return false;
  }
  if (cur.done) return true; /* итог уже решён — лишний жест его не перебьёт */
  if ((g.kind === "swipe" && g.n === 2 && g.dir === "D") || g.kind === "back") {
    if (cur.type === "ext" && cur.back && LAB.safe(cur.back)) return true;
    cancel(); return true;
  }
  if (g.kind === "down") { if (cur.type === "rhythm") rhythmDown(g.t); else if (cur.type === "spin") spinDown(g.t); return true; }
  if (cur.type === "rhythm" || cur.type === "spin") return true;
  if (cur.type === "ext") { if (cur.handler) LAB.safe(function () { cur.handler(g); }); return true; }
  if (cur.type === "hack") hackGesture(g);
  else if (cur.type === "tune") tuneGesture(g);
  else if (cur.type === "code") codeGesture(g);
  else if (cur.type === "relays") relaysGesture(g);
  else if (cur.type === "bulls") bullsGesture(g);
  else if (cur.type === "sort") sortGesture(g);
  else if (cur.type === "melody") melodyGesture(g);
  else if (cur.type === "sync") syncGesture(g);
  return true;
}

/* Цепочка испытаний: каждое следующее — после удачи прошлого. */
function chain(steps, cb) {
  var i = 0;
  var next = function (ok) {
    if (!ok) { cb(false); return; }
    if (i >= steps.length) { cb(true); return; }
    var s = steps[i++];
    if (i > 1) { LAB.UI.ok(); gapOn = true; gapCancel = false; puzzleDuck(); setTimeout(function () { gapOn = false; puzzleDuck(); if (gapCancel) { gapCancel = false; say("Прервано."); cb(false); return; } s(next); }, 700); } else s(next);
  };
  next(true);
}

LAB.mini = {
  hack: hack, tune: tune, rhythm: rhythm, sync: sync, spin: spin, code: code, relays: relays, bulls: bulls, sortTones: sortTones, melody: melody, chain: chain, gesture: gesture, cancel: cancel, start: start,
  /* (2.0) сигналы с цифрами: вверх 1, вправо 2, вниз 3, влево 4 — и для радиоприёмника */
  playSeq: playSeq, sigHelp: sigHelp, SIG_DIGIT: { U: 1, R: 2, D: 3, L: 4 },
  active: function () { return !!cur || gapOn; },
  wasCancelled: function () { return Date.now() - lastCancel < 1500; },
  _cur: function () { return cur; }, /* для проверок */
  raw: function () { return !!(cur && cur.raw); },
  name: function () { return cur ? cur.name : ""; }
};
})();
