/* ════════════════════════════════════════════════════════════════════
   «Подземная лаборатория» — экраны и окна.
   Пролог (вправо — дальше, влево — назад, вверх — пропустить), главное
   меню (Начать игру — с выбора режима сложности, Пролог, Загрузить игру,
   Руководство, Настройки), настройки (синтезатор, громкость музыки — свайп
   вверх и вниз), окно
   персонажа (три пальца вверх: здоровье, заряд, «Сохранить игру» на три
   слота, «Выход»), инвентарь (три пальца вниз, по разделам), мастерская,
   импланты, записки, финал. В окнах: свайп вправо и влево — пункты,
   двойное касание — выбрать, вверх и вниз — значение у ползунка,
   два пальца вниз — закрыть окно.
   ════════════════════════════════════════════════════════════════════ */
(function () {
"use strict";
var LAB = window.LAB, S = LAB.settings;
function loc(t) { return LAB.i18n.text(t); }
function say(t, o) {
  var line = o && o.prelocalized ? t : loc(t);
  if (o && o.verse) line = LAB.library.verseSpeech(line);
  LAB.say(line, o);
}
function sayq(t) { LAB.say(t, { interrupt: false }); }
/* (3.7, нелогичность) склейка фраз: точка — только если на конце ещё нет знака (LAB.dot, engine.js) */
function dot(s) { return LAB.dot(s); }
function gm() { return LAB.game; }
function G() { return LAB.game.G; }
function $(id) { return document.getElementById(id); }
function A(name) { var a = LAB.atmos; if (a && typeof a[name] === "function") { var args = Array.prototype.slice.call(arguments, 1); try { return a[name].apply(a, args); } catch (e) { console.warn(e); } } return null; }

var screen = "boot";
var stack = [];
var page = null; /* листаемые страницы: пролог, финал */

/* ════════ ОКНА ════════ */
function itemText(it) {
  var l = typeof it.label === "function" ? it.label() : it.label;
  if (it.kind === "slider" || it.kind === "choice" || it.kind === "toggle") l += ": " + valueText(it);
  if (it.disabled && !it.info) l += " — недоступно";
  return l;
}
function displayItem(it) {
  var text = itemText(it);
  return it.speech && it.speech.prelocalized ? text : loc(text);
}
function positionSpeech(w) {
  var count = loc("Пункт {current} из {total}").replace("{current}", w.i + 1).replace("{total}", w.items.length);
  var it = w.items[w.i], speech = w.note && w.items[0].speech;
  var title = speech ? w.title : loc(w.title);
  var separator = LAB.i18n.code() === "zh" ? "：" : ": ";
  say(dot(title) + " " + count + separator + displayItem(it), speech);
}
function valueText(it) {
  var v = it.get();
  if (it.kind === "toggle") return v ? "включено" : "выключено";
  if (it.kind === "choice") { var o = it.options.filter(function (x) { return x.v === v; })[0]; return o ? o.label : String(v); }
  if (it.fmt) return it.fmt(v);
  return String(v);
}
function top() { return stack.length ? stack[stack.length - 1] : null; }
/* (3.5) Окно помнит, каким был мир, когда его открыли: этаж и место героя, опыт,
   кредиты, вещи, заряды, оружие, броня, здоровье, найденные тайники. Пока окно открыто,
   мир стоит, так что меняется он только действиями героя. Окно снова наверху, а мир
   изменился (в окне поверх что-то взяли, купили, вскрыли, вылечили): окно, которое
   умеет собраться заново (rebuild), собирается — числа в пунктах новые; не умеет —
   закрывается вслед за верхним: его пункты устарели, и старый пункт мог бы дать ту же
   награду ещё раз. */
function stamp() {
  var g = gm() && gm().entered ? G() : null;
  if (!g) return "";
  return [g.L, g.F, g.x, g.y, g.xp, g.lvl, g.credits, g.hp, JSON.stringify(g.inv || {}), JSON.stringify(g.ammo || {}), (g.weapons || []).length, (g.armors || []).length, (g.stats && g.stats.secrets) || 0].join("|");
}
/* Отметка окна — когда действие, открывшее его, закончилось (в конце задачи): действие
   могло после menu() ещё что-то менять (сборка модуля открывает шаг 2 и начисляет опыт),
   и окно не должно сразу считаться устаревшим. */
function settle(w) { var f = function () { if (w.stamp == null) w.stamp = stamp(); }; if (typeof Promise !== "undefined") Promise.resolve().then(f); else setTimeout(f, 0); }
/* Собрать окно заново; пустой список — false (окно закрывают) */
function rebuildWin(t) {
  var its = (t.rebuild() || []).filter(Boolean);
  if (!its.length) return false;
  /* (5.0, просьба игрока) фокус — на той же вещи, даже если строки сдвинулись (sameFocus); вещь кончилась —
     на соседней вещи, а не на «Назад» */
  var old = { items: t.items || [], i: t.i || 0 }, was = old.items[old.i];
  t.items = its; t.i = Math.max(0, Math.min(was ? sameFocus(old, its) : t.i, its.length - 1)); t.stamp = stamp();
  var isBack = function (it) { return /^(Назад|Отойти|Отмена)$/.test(String(itemText(it))); };
  if (t.i > 0 && t.i === its.length - 1 && isBack(its[t.i]) && was && !isBack(was)) t.i--;
  return true;
}
/* (3.5) Окно сверху — заново, когда мир изменили не его пункты (сон в капсуле, музыка
   доиграла): числа в пунктах новые, отметка тоже. */
function rebuildTop() {
  var t = top(); if (!t || t.root) return;
  if (t.rebuild) { if (rebuildWin(t)) render(); }
  else if (t.stamp != null) t.stamp = stamp(); /* (3.5) окно без сборщика (чтение в капсуле): мир изменил таймер капсулы, а не пункт другого окна */
}
/* Окно снова наверху: с rebuild — собирается заново (пусто — закрывается),
   без rebuild и устаревшее — закрывается; и так до первого живого окна. */
function reveal() {
  var st = stamp(), t = top();
  while (t && !t.root && !t.note) {
    if (t.rebuild ? rebuildWin(t) : (t.stamp == null || t.stamp === st)) return;
    stack.pop(); if (t.onClose) LAB.safe(t.onClose); t = top();
  }
}
/* (3.7, нелогичность) Окно заменяют окном с тем же заголовком (пункт «Назад» открывает родителя заново,
   выбор голоса — настройки): фокус — на том же пункте, что был у прежнего окна, как после Escape, а не на
   первом. Тот же пункт — по метке id, по тексту; число в нём сменилось («Еда и напитки: 3» — «: 2») — по
   тексту без чисел; значение сменилось («Голос синтезатора: …») — по началу до двоеточия или тире. Из
   нескольких подходящих — ближайший к прежнему месту; не нашёлся (вещь выбросили, продали последнюю) — прежнее
   место, как после Escape: следующий пункт, а не начало списка. */
function sameFocus(old, items) {
  var it0 = old.items[old.i];
  if (!it0) return 0;
  var txt = function (it) { return LAB.safe(function () { return String(itemText(it)); }, ""); };
  var t0 = txt(it0), texts = items.map(txt);
  var num = function (t) { return t.replace(/\d+([.,]\d+)?/g, "#"); };
  var head = function (t) { return t.split(/:| — /)[0].trim(); };
  var near = function (ok) { var b = -1; texts.forEach(function (t, k) { if (ok(t, k) && (b < 0 || Math.abs(k - old.i) < Math.abs(b - old.i))) b = k; }); return b; };
  var k = it0.id != null ? near(function (t, j) { return items[j].id === it0.id; }) : -1;
  if (k < 0) k = near(function (t) { return t === t0; });
  if (k < 0) k = near(function (t) { return num(t) === num(t0); });
  if (k < 0 && head(t0).length >= 3) k = near(function (t) { return head(t) === head(t0); });
  if (k < 0) k = Math.min(old.i, items.length - 1);
  return k;
}
/* (3.7, нелогичность) подсказка об управлении окнами до начала игры (главное меню, настройки, руководство)
   звучит один раз за запуск: отметка записи (G.tut.win) есть только в игре, и прежде в меню она звучала в каждом окне */
var menuHint = false;
function menu(title, items, opts) {
  opts = opts || {};
  items = (items || []).filter(Boolean);
  if (!items.length) return;
  /* то же окно уже открыто ниже (пункт «Назад» открывает родителя заново) —
     заменяем его, а не копим: «назад» и пункт «Назад» ведут в одно место */
  var old = null;
  for (var si = stack.length - 1; si >= 0; si--) if (stack[si].title === title && !stack[si].root) { old = stack[si]; stack.splice(si); break; }
  var f0 = opts.focus != null ? opts.focus : old ? sameFocus(old, items) : 0;
  var w = { title: title, items: items, i: Math.max(0, Math.min(items.length - 1, f0 || 0)), keep: !!opts.keep, root: !!opts.root, rebuild: opts.rebuild || null, onClose: opts.onClose || null, onFocus: opts.onFocus || null, silentOpen: !!opts.silent, intro: opts.intro || "", puzzle: !!opts.puzzle, stamp: null };
  stack.push(w);
  settle(w);
  if (LAB.input && LAB.input.stopAll) LAB.input.stopAll(); /* ходьба и очередь с удержания — стоп */
  LAB.UI.open();
  render();
  var hl = LAB.tutor ? LAB.tutor.level() : 2, inGame = !!(gm() && gm().entered);
  if (!w.silentOpen) {
    /* (3.7, нелогичность) без двойных знаков: «Что нового?. …», «Здоровье 100 из 100.. Стрелки…» */
    var hint = !opts.noHint && S.verbose && hl >= 1 && (hl >= 3 || (inGame ? !G().tut.win : !menuHint));
    var said = dot(title) + " " + (w.intro ? dot(w.intro) + " " : "") + itemText(w.items[w.i]);
    say(hint ? dot(said) + LAB.K(" Свайп вправо и влево — пункты, двойное касание — выбрать, два пальца вниз — закрыть.", " Стрелки вверх и вниз — пункты, Enter — выбрать, Escape — закрыть.") : said);
    if (inGame) G().tut.win = 1; else if (hint) menuHint = true;
  }
  /* (1.5) окну важно, какой пункт перед игроком: книги капсулы считают прочитанные страницы */
  if (w.onFocus) LAB.safe(function () { w.onFocus(w.i); });
  return w;
}
function closeTop(silent) {
  var w = top();
  if (!w || w.root) return false;
  /* окно записки закрыли (Escape, «назад», два пальца вниз) — чтение
     обрывается и больше не продолжается */
  if (w.note) LAB.Speech.endNote();
  var quiet = LAB.Speech.noteBusy(); /* записка ещё читается — без объявлений */
  stack.pop();
  if (w.onClose) LAB.safe(w.onClose);
  reveal();
  if (!silent) LAB.UI.close();
  render();
  var t = top();
  if (t && !silent) {
    if (!quiet) say(dot(t.title) + " " + itemText(t.items[t.i]));
  } else if (!t && !silent && !quiet && screen === "game") say("Игра.");
  return true;
}
function closeAll() {
  while (stack.length && !top().root) { var w = stack.pop(); if (w.note) LAB.Speech.endNote(); if (w.onClose) LAB.safe(w.onClose); }
  render();
}
function layer() {
  if (screen !== "game") return "screen";
  return stack.length ? top() : null;
}
function activate() {
  var w = top(); if (!w) return;
  var it = w.items[w.i];
  if (!it) return;
  if (it.kind === "toggle") { it.set(!it.get()); LAB.UI.click(); say(itemText(it) + (it.descOf ? ". " + it.descOf(it.get()) : "")); render(); return; }
  if (it.kind === "choice") { cycle(it, 1); return; }
  /* ползунок с действием (4.1: «Выбросить вещь» — сколько штук) выполняется, как пункт; простой — подсказывает */
  if (it.kind === "slider" && !it.fn) { say(itemText(it) + LAB.K(". Свайп вверх — больше, вниз — меньше.", ". Стрелка вправо — больше, влево — меньше.")); return; }
  if (it.disabled) { LAB.UI.error(); say(it.why || "Недоступно."); return; }
  /* «Отойти», «Назад», «Отмена» без действия — закрыть окно и сказать, где вы */
  if (it.close || (/^(Отойти|Назад|Отмена)$/.test(String(it.label)) && String(it.fn).replace(/\s+/g, "") === "function(){}")) { if (!closeTop()) LAB.UI.error(); return; }
  /* (3.5) мир изменился, пока окно было открыто (не его пунктом). Окно с rebuild
     собирается заново; выбранный пункт остался прежним — выполняется, иначе окно
     называет себя заново. Окно без rebuild старый пункт не выполняет: оно закрывается. */
  if (!w.root && !w.note && w.stamp && w.stamp !== stamp()) {
    var was = itemText(it), tt;
    if (w.rebuild && rebuildWin(w)) {
      var j = -1; w.items.forEach(function (x, k) { if (j < 0 && itemText(x) === was) j = k; });
      render();
      if (j < 0) { LAB.UI.error(); say("Здесь всё изменилось. " + dot(w.title) + " " + itemText(w.items[w.i])); return; }
      w.i = j; it = w.items[j];
      if (it.disabled) { LAB.UI.error(); say(it.why || "Недоступно."); return; }
    } else {
      LAB.UI.error(); stack.splice(stack.indexOf(w), 1); if (w.onClose) LAB.safe(w.onClose); reveal(); render(); tt = top();
      say("Здесь всё уже изменилось: откройте окно заново." + (tt ? " " + dot(tt.title) + " " + itemText(tt.items[tt.i]) : ""));
      return;
    }
  }
  LAB.UI.click();
  /* (3.7, нелогичность) строка-сведение без своего действия («Журнал пуст», «Деталей нет», «Брони нет»)
     называет себя: прежде молчала. И строка-сведение окна не закрывает (keep), даже без пометки keep */
  if ((it.info || it.keep) && String(it.fn).replace(/\s+/g, "") === "function(){}") { say(itemText(it)); return; }
  var keep = w.keep || it.keep || it.info, n0 = LAB.Speech.sayN || 0;
  /* пункт выполняется, пока его окно ещё открыто: открыл новое окно — это
     остаётся под ним (жест «назад» вернёт сюда); не открыл — окно закрывается */
  LAB.safe(function () { it.fn(); });
  var wi = stack.indexOf(w);
  if (!keep && !w.root && wi >= 0 && top() === w) {
    stack.splice(wi, 1); reveal(); render();
    if ((LAB.Speech.sayN || 0) === n0 && !(LAB.mini && LAB.mini.active())) {
      var t = top();
      if (t) say(dot(t.title) + " " + itemText(t.items[t.i])); else if (screen === "game") say("Игра.");
    }
  }
  if (keep && top() === w && w.rebuild) { if (rebuildWin(w)) render(); else { stack.splice(stack.indexOf(w), 1); if (w.onClose) LAB.safe(w.onClose); reveal(); render(); } }
  /* окно осталось наверху: что изменилось, изменилось его же пунктом — оно в курсе */
  if (top() === w) w.stamp = stamp();
}
function move(step) {
  var w = top(); if (!w) return;
  var n = w.items.length;
  if (!n) return;
  w.i = (w.i + step + n) % n;
  LAB.UI.move();
  render();
  if (w.onFocus) {
    LAB.safe(function () { w.onFocus(w.i); });
    /* (3.5) мир изменило само окно (страница в капсуле лечит): окно в курсе, оно не устарело */
    if (top() === w && w.stamp != null) w.stamp = stamp();
  }
  /* записка читается, а игрок сам пошёл по её абзацам: общее чтение обрывается,
     и звучит выбранный абзац (прежде ходили молча, и на компьютере это выглядело
     как зависание: стрелки нажимаются, а ответа нет, пока не нажать Ctrl) */
  if (w.note && LAB.Speech.noteBusy()) LAB.Speech.endNote();
  say(itemText(w.items[w.i]), w.items[w.i].speech);
}
function cycle(it, step) {
  var opts = it.options, cur = it.get(), k = 0;
  for (var i = 0; i < opts.length; i++) if (opts[i].v === cur) k = i;
  k = (k + step + opts.length) % opts.length;
  it.set(opts[k].v);
  LAB.UI.click();
  /* значение и его описание — одной фразой: описание не теряется */
  say(valueText(it) + (it.descOf ? ". " + it.descOf(it.get()) : ""));
  render();
}
function adjust(it, dir) {
  if (it.kind === "slider") {
    var v;
    /* (4.1) ползунок со своими шагами (it.steps, по возрастанию): соседний шаг, у края — край */
    if (it.steps && it.steps.length) {
      var st = it.steps, cur = it.get(), k = 0;
      for (var si = 0; si < st.length; si++) if (st[si] <= cur) k = si;
      v = st[Math.max(0, Math.min(st.length - 1, k + (dir > 0 ? 1 : -1)))];
    } else {
      v = it.get() + (dir > 0 ? it.step : -it.step);
      v = Math.max(it.min, Math.min(it.max, Math.round(v * 100) / 100));
    }
    it.set(v);
    LAB.UI.move();
    say(valueText(it));
    render();
    return true;
  }
  if (it.kind === "choice") { cycle(it, dir > 0 ? 1 : -1); return true; }
  if (it.kind === "toggle") { it.set(dir > 0); LAB.UI.click(); say(itemText(it) + (it.descOf ? ". " + it.descOf(it.get()) : "")); render(); return true; }
  return false;
}
function readAll() {
  var w = top(); if (!w) return;
  /* пункт, что кончается точкой или другим знаком, второй точки не получает («ступени.. 2.») */
  var speech = w.note && w.items[0].speech;
  if (w.note && LAB.Speech.noteBusy()) LAB.Speech.endNote();
  var lines = w.items.map(function (it, i) {
    return (i + 1) + ". " + dot(speech ? displayItem(it) : itemText(it));
  });
  say(dot(w.title) + " " + lines.join(" "), speech);
}

/* ════════ ОТРИСОВКА (для зрячих помощников) ════════
   (3.6) Страница меняется, только когда меняется то, что на ней: каждое изменение
   страницы — работа для Chromium, а на компьютере с чтецом экрана — и для чтеца.
   Прежде окно пересобиралось целиком, а строки состояния переписывались при каждом
   обновлении, даже когда в них ничего не менялось. */
var shown = { w: null, key: "", i: -1 };
function setText(el, t) { if (el && el.textContent !== t) el.textContent = t; }
function render() {
  var box = $("win"), list = $("winList"), tt = $("winTitle");
  if (!box) return;
  var w = top();
  if (!w) { if (!box.hidden) box.hidden = true; shown.w = null; return; }
  if (box.hidden) box.hidden = false;
  setText(tt, w.items[0].speech && w.items[0].speech.prelocalized ? w.title : loc(w.title));
  var texts = w.items.map(function (it) { return displayItem(it) + (it.disabled ? "\u0001" : ""); }), key = w.title + "\u0002" + texts.join("\u0003");
  if (shown.w !== w || shown.key !== key || list.children.length !== w.items.length) {
    list.innerHTML = "";
    w.items.forEach(function (it, i) {
      var li = document.createElement("li");
      li.textContent = displayItem(it);
      if (it.lang) li.lang=it.lang;
      if (it.disabled) li.className = "off";
      li.addEventListener("click", function () { w.i = i; render(); activate(); });
      list.appendChild(li);
    });
    shown.w = w; shown.key = key; shown.i = -1;
  }
  if (shown.i !== w.i) {
    for (var k = 0; k < list.children.length; k++) {
      var c = list.children[k], want = (k === w.i ? "cur" : "") + (w.items[k] && w.items[k].disabled ? (k === w.i ? " off" : "off") : "");
      if (c.className !== want) c.className = want;
    }
    shown.i = w.i;
    var cur = list.children[w.i];
    if (cur && cur.scrollIntoView) { try { cur.scrollIntoView({ block: "nearest" }); } catch (e) { /* */ } }
  }
}
function refresh() {
  if (screen !== "game" || !gm() || !gm().entered || !gm().CUR.fl) return;
  var g = G(), w = gm().curWeapon();
  var hp = $("hudHp"), wp = $("hudWeapon"), pl = $("hudPlace");
  if (hp) { setText(hp, "❤ " + g.hp + "/" + g.hpMax + (g.st.shield ? " 🛡" + g.st.shield : "")); var hc = g.hp < g.hpMax * 0.3 ? "#ff6b6b" : ""; if (hp.labColor !== hc) { hp.labColor = hc; hp.style.color = hc; } }
  setText(wp, (g.drawn ? "⚔ " : "") + (w ? (w.ammo === "none" ? w.name : w.name + " " + w.charge + "/" + w.cap) : "—"));
  setText(pl, "Ур. " + g.L + " · эт. " + g.F + " · " + (gm().roomAt(g.x, g.y) ? gm().roomAt(g.x, g.y).name : "коридор"));
  drawMapSoon();
  if (top()) render();
}
/* (2.0) Карта на экране перерисовывается раз за кадр, сколько бы раз её ни
   просили (шаг, попадание, такт), а в облегчённом режиме — не чаще раза в
   полторы секунды: весь этаж — десятки тысяч клеток. */
var mapReq = false, mapAt = 0;
function drawMapSoon() {
  if (mapReq) return;
  mapReq = true;
  var go = function () { mapReq = false; mapAt = Date.now(); if (screen === "game" && gm() && gm().CUR && gm().CUR.fl) LAB.safe(drawMap); };
  var frame = function () { if (window.requestAnimationFrame) window.requestAnimationFrame(go); else setTimeout(go, 16); };
  var wait = S.lite ? 1500 - (Date.now() - mapAt) : 0;
  if (wait > 0) setTimeout(frame, wait); else frame();
}
function drawMap() {
  var cv = $("map");
  if (!cv || !cv.getContext || !gm().CUR.fl) return;
  var CUR = gm().CUR, fl = CUR.fl, W = LAB.W, H = LAB.H;
  var cs = Math.max(4, Math.floor(Math.min(cv.clientWidth || 340, 520) / W));
  if (cv.width !== W * cs) cv.width = W * cs;
  if (cv.height !== H * cs) cv.height = H * cs;
  var c = cv.getContext("2d");
  c.fillStyle = "#06070c"; c.fillRect(0, 0, cv.width, cv.height);
  for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
    var i = y * W + x;
    if (!CUR.seen || !CUR.seen[i]) continue;
    var t = fl.t[i];
    if (t === LAB.T.WALL) continue;
    c.fillStyle = t === LAB.T.DOOR ? (CUR.fs.doors[fl.doorAt[i].id] === 2 ? "#3d7" : "#c84") : t === LAB.T.CORR ? "#2a3040" : "#39415a";
    c.fillRect(x * cs, y * cs, cs - 1, cs - 1);
  }
  fl.objs.forEach(function (o) { if (CUR.seen && CUR.seen[o.y * W + o.x]) { c.fillStyle = "#8ab"; c.fillRect(o.x * cs + 1, o.y * cs + 1, cs - 3, cs - 3); } });
  if (LAB.combat) LAB.combat.visibleFoes(12).forEach(function (f) { c.fillStyle = f.calm ? "#999" : "#f44"; c.fillRect(f.x * cs + 1, f.y * cs + 1, cs - 3, cs - 3); });
  c.fillStyle = "#ffd84a"; c.fillRect(G().x * cs, G().y * cs, cs - 1, cs - 1);
}
LAB.showCaption = function (text, speech) {
  var el = $("caption");
  if (!el) return;
  el.textContent = text;
  el._labReplay = speech ? { text: el.textContent, speech: speech } : null;
};

/* ════════ ЭКРАНЫ ════════ */
function setScreen(s) {
  screen = s;
  document.body.setAttribute("data-screen", s);
  var hud = $("hud"); if (hud) hud.hidden = s !== "game";
  var pv = $("pageView"); if (pv) pv.hidden = !(s === "prologue" || s === "ending" || s === "boot" || s === "story");
}
function showGame() {
  stack = [];
  page = null;
  setScreen("game");
  render();
  A("music", "game");
  if (LAB.combat) LAB.combat.start();
  refresh();
}

/* Листаемые страницы. */
function showPage(pages, i, opts) {
  page = { pages: pages, i: i, opts: opts || {} };
  var p = loc(pages[i]);
  $("pageTitle").textContent = loc(page.opts.title || "");
  $("pageText").textContent = p;
  $("pageHint").textContent = loc(page.opts.hint || "");
  say((i === 0 && page.opts.title ? page.opts.title + ". " : "") + p + (i === pages.length - 1 && page.opts.lastHint ? " " + page.opts.lastHint : ""));
}
function pageGesture(g) {
  if (!page) return false;
  if (g.kind === "swipe" && g.n === 1) {
    if (g.dir === "R") {
      if (page.i < page.pages.length - 1) { LAB.UI.move(); showPage(page.pages, page.i + 1, page.opts); }
      else { var d = page.opts.done; page = null; if (d) d(); }
      return true;
    }
    if (g.dir === "L") { if (page.i > 0) { LAB.UI.move(); showPage(page.pages, page.i - 1, page.opts); } else LAB.UI.error(); return true; }
    if (g.dir === "U" && page.opts.skip !== false) { var d2 = page.opts.done; page = null; LAB.UI.close(); if (d2) d2(); return true; }
  }
  if (g.kind === "tap" || g.kind === "dtap") { showPage(page.pages, page.i, page.opts); return true; }
  /* (3.5) финал с итогами (skip: false) «назад» не пропускает — как и Escape */
  if (g.kind === "back") { if (page.opts.skip === false) { LAB.UI.error(); return true; } var d3 = page.opts.done; page = null; if (d3) d3(); return true; }
  return true;
}

/* Пролог. Новая игра всегда начинается с него (newGame — после последней
   страницы или пропуска); из главного меню его можно послушать ещё раз. */
function prologue(mode) {
  var startNew = mode === "new";
  stack = [];
  render();
  setScreen("prologue");
  A("music", "prologue");
  showPage(LAB.PROLOGUE_LOCALE[LAB.i18n.code()] || LAB.PROLOGUE, 0, {
    title: LAB.TITLE + ". Пролог",
    hint: LAB.K("Свайп вправо — дальше, влево — назад, вверх — пропустить.", "Стрелка вправо или Enter — дальше, влево — назад, Escape — пропустить."),
    lastHint: startNew ? LAB.K("Свайп вправо — начать игру.", "Стрелка вправо или Enter — начать игру.") : LAB.K("Свайп вправо — в главное меню.", "Стрелка вправо или Enter — в главное меню."),
    done: function () { LAB.store.set("lab_prologue_seen", "1"); if (startNew) gm().newGame(); else mainMenu(); }
  });
  sayq(LAB.K("Свайп вправо — дальше, влево — назад, вверх — пропустить пролог.", "Стрелка вправо или Enter — дальше, влево — назад, Escape — пропустить пролог."));
}
/* Страницы истории посреди игры: конец и начало блока, сцена у пульта. Мир ждёт. */
function pages(list, opts) {
  opts = opts || {};
  stack = [];
  render();
  setScreen("story");
  if (gm()) gm().paused = true;
  showPage(list, 0, {
    title: opts.title || "",
    hint: LAB.K("Свайп вправо — дальше, влево — назад, вверх — пропустить.", "Стрелка вправо или Enter — дальше, влево — назад, Escape — пропустить."),
    lastHint: LAB.K("Свайп вправо — дальше в игру.", "Стрелка вправо или Enter — дальше в игру."),
    done: function () { if (gm()) gm().paused = false; if (opts.done) opts.done(); else showGame(); }
  });
}

function mainMenu(silentIntro) {
  if (LAB.capsule && LAB.capsule.reset) LAB.safe(LAB.capsule.reset); /* музыка капсулы стихает */
  if (gm() && gm().entered) { gm().autosave(); gm().entered = false; }
  if (gm()) { gm().session = (gm().session || 0) + 1; gm().paused = false; gm().descending = false; }
  LAB.safe(function () { LAB.Speech.later = []; LAB.Speech.held = []; clearTimeout(LAB.Speech.heldTimer); LAB.Speech.heldTimer = null; });
  if (LAB.combat) LAB.combat.stop();
  A("stopWorld");
  stack = [];
  page = null;
  setScreen("menu");
  A("music", "menu");
  $("pageTitle").textContent = LAB.TITLE;
  $("pageText").textContent = LAB.SUBTITLE;
  var mm = [
    { label: "Начать игру", fn: startGame },
    { label: "Пролог", fn: function () { prologue("menu"); } },
    { label: "Загрузить игру", fn: function () { loadMenu(); } },
    { label: "Руководство", fn: function () { if (LAB.guide) LAB.guide.open(); } },
    { label: "Что нового?", fn: function () { if (LAB.news) LAB.news.open(); } },
    { label: "Настройки", fn: function () { settingsMenu(); } }
  ];
  /* (3.0) в приложении (Android, компьютер) — закрыть его; вкладку браузера закрывают сами */
  if (window.LabTTS && window.LabTTS.exitApp) mm.push({ label: "Выход", fn: function () { LAB.safe(function () { LAB.Speech.stop && LAB.Speech.stop(); }); try { window.LabTTS.exitApp(); } catch (e) { /* */ } } });
  menu(LAB.TITLE + ". Главное меню", mm, { root: true, intro: freshNote(), keep: false });
}
/* Первый запуск новой версии, после которой старые записи стёрты, — сказать об этом один раз;
   (2.0) так же — когда сборка начинает прохождение заново. */
function freshNote() {
  var fs0 = LAB.freshStart, rr = LAB.restartRun;
  /* (3.6) записи прежней версии перенесены (engine.js): сказать, что изменится при загрузке */
  if (fs0 && fs0.kept && !fs0.wiped && !fs0.said && !(rr && rr.wiped)) {
    fs0.said = true;
    /* (3.8) по выпуску мира самих записей (game.js, savesRebuilt); не прочесть — по номеру версии */
    var rb = gm() && gm().savesRebuilt ? gm().savesRebuilt() : null;
    if (rb === false || (rb === null && LAB.verNum(fs0.from) >= LAB.WORLD_SINCE)) return "Это новая версия игры — " + LAB.VERSION + ". Сохранения прежней версии остались: загрузите запись и играйте дальше с того же места. Настройки остались прежними. Что изменилось — в главном меню, в разделе «Что нового?».";
    return "Это новая версия игры — " + LAB.VERSION + ". Сохранения прежней версии остались: загрузите запись — этажи построены заново, и вы начнёте у входа на свой этаж с прежним уровнем, оружием, бронёй, вещами, кредитами и пропусками; поручения выживших сняты. Настройки остались прежними. Что изменилось — в главном меню, в разделе «Что нового?».";
  }
  if (fs0 && fs0.wiped && !fs0.said) {
    fs0.said = true;
    /* (2.2) сменилась и версия, и прохождение — хватит одного сообщения */
    if (rr) rr.said = true;
    return "Это новая версия игры — " + LAB.VERSION + ". Сохранения прежних версий сброшены: в игре много нового, и её проходят заново, с самого начала. Настройки остались прежними. Что изменилось — пункт «Что нового?».";
  }
  if (rr && rr.wiped && !rr.said) {
    rr.said = true;
    return "В этой сборке игра начинается заново: прежнее прохождение и сохранения сброшены — в комплексе многое изменилось, и пройти его стоит с самого начала, с пролога. Настройки остались прежними. Что изменилось — пункт «Что нового?».";
  }
  /* слабое устройство: один раз подсказать про облегчённый режим */
  if (!S.lite && weakDevice() && !LAB.store.get("lab_lite_hint")) {
    LAB.store.set("lab_lite_hint", "1");
    return (LAB.desktop ? "У этого компьютера" : "У этого телефона") + " немного памяти или ядер процессора. Если игра будет запаздывать, включите облегчённый режим: «Настройки», пункт «Облегчённый режим».";
  }
  return "";
}
/* Слабое устройство: мало памяти (2 ГБ и меньше) или ядер (два и меньше);
   приложение для Android само говорит, что телефон слабый. */
function weakDevice() {
  try {
    if (window.LabTTS && window.LabTTS.lowRam && String(window.LabTTS.lowRam()) === "1") return true;
    var dm = +navigator.deviceMemory || 0, hc = +navigator.hardwareConcurrency || 0;
    return (dm > 0 && dm <= 2) || (hc > 0 && hc <= 2);
  } catch (e) { return false; }
}
/* Облегчённый режим включён или выключен. Что изменилось, окно скажет
   вместе со значением (descOf). */
function liteSet(v) {
  S.lite = v ? 1 : 0; LAB.saveSettings();
  if (LAB.AE.applyLite) LAB.AE.applyLite();
}
function okoOn() { return LAB.i18n.code() === "ru" && !!(LAB.okoVoice && LAB.okoVoice.ready && LAB.okoVoice.ready()); }
function okoVoiceDesc(v) {
  if (v === "tts") return "Слова ОКО читает синтезатор игры, как и всё остальное.";
  return (v === "f" ? "ОКО говорит записанным женским голосом и о себе — в женском роде." : "ОКО говорит записанным мужским голосом.") +
    " Реплики с номером этажа или названием помещения читает синтезатор. Текст любой реплики — в истории объявлений.";
}
function liteDesc(v) {
  /* частота звука выбирается при запуске: устройство уже работает с другой — нужен перезапуск */
  var rate = !!LAB.AE.ctx && LAB.AE.liteCtx !== !!v;
  return v ? "Дальние спокойные машины думают реже, и их шагов издалека не слышно; отзвука помещений нет; звуков одновременно меньше; карта на экране рисуется реже; в памяти меньше готовых этажей. Игра та же: машин столько же, сохранения общие." + (rate ? " Звук станет ещё легче — 22 килогерца, записи в моно — после перезапуска игры." : "")
    : "Полная подробность мира и звука." + (rate ? " Полное качество звука — после перезапуска игры." : "");
}
/* (2.2, просьба игрока) Звук в фоне: что будет, когда вы уйдёте в другое
   окно или приложение. */
function bgDesc(v) {
  if (v) return "Ушли в другое " + (LAB.desktop ? "окно" : "приложение") + " или свернули игру — она ждёт вас, а звук звучит тише" + (LAB.desktop ? "; окно не сворачивается" : "") + ". Вернулись — звук как прежде.";
  return (LAB.desktop ? "Ушли в другое окно — окно игры сворачивается и ждёт вас, звук выключен." : "Свернули игру или ушли в другое приложение — она ждёт вас, звук выключен.") + " Вернулись — звук снова звучит.";
}
function startGame() {
  /* автозапись пройденной игры продолжать нечего — сразу новая игра; (4.5) кроме пройденной у «Истока»,
     пока он был дном: под ним теперь глубины, и такая запись продолжается в Разлом (game.js, riftResume) */
  var ai = gm().slotInfo("auto"), hasAuto = !!ai && (!ai.done || gm().riftResumable(ai)); /* (4.5) пройденная у «Истока» — продолжается в Разлом */
  if (hasAuto) {
    menu("Начать новую игру?", [
      { label: "Да, начать сначала. Автозапись заменится, слоты 1, 2 и 3 останутся", fn: function () { okoAsk(); } },
      { label: "Продолжить с автозаписи: " + gm().slotText("auto").replace("Автозапись: ", ""), fn: function () { if (!gm().loadSlot("auto")) reopenMain(); } },
      { label: "Отмена", fn: function () { reopenMain(); } }
    ]);
    return;
  }
  okoAsk();
}
/* (голос ОКО, просьба автора: «когда игрок будет начинать игру, игра будет спрашивать, каким
   голосом ОКО будет говорить; при загрузке сохранения голос будет выбираться автоматически; если
   что, игрок сможет изменить его в настройках») Новая игра начинается с голоса ОКО — когда он
   записан целиком (okoOn): мужской, женский или синтезатор игры. Курсор — на голосе из настроек;
   на каждом голосе звучит его образец (okovoice.js, preview), как только меню договорит. Выбор —
   в настройки (S.okoVoice), оттуда — в запись новой игры (game.js, applyVoice); дальше — режим
   сложности. «Назад» из режима сложности возвращает сюда. Пока голос записан не весь, вопроса нет. */
var OKO_ASK = [
  { v: "m", label: "Мужской голос" },
  { v: "f", label: "Женский голос: о себе ОКО говорит в женском роде" },
  { v: "tts", label: "Синтезатор игры: слова ОКО читает тот же голос, что и всё остальное" }
];
function okoAsk() {
  if (!okoOn()) { diffMenu(); return; }
  var V = LAB.okoVoice, cur = V.voice();
  menu("Новая игра: голос ОКО", OKO_ASK.map(function (o) {
    return { label: o.label, fn: function () { S.okoVoice = o.v; LAB.saveSettings(); V.stop(); diffMenu(); } };
  }).concat([{ label: "Назад", fn: function () {} }]), {
    focus: Math.max(0, OKO_ASK.map(function (o) { return o.v; }).indexOf(cur)),
    intro: "Каким голосом будет говорить ОКО? На каждом голосе звучит его образец. Сменить голос можно и потом, в настройках.",
    /* образец ждёт, пока меню договорит, — и долгое вступление окна тоже */
    onFocus: function (i) { V.preview(OKO_ASK[i] ? OKO_ASK[i].v : "tts", 40000); },
    onClose: function () { V.stop(); }
  });
}
/* (2.6) Режим сложности выбирают только здесь — в начале новой игры, один раз
   на всю игру: во время игры его не сменить. Сохранение помнит свой режим;
   другой режим — только новой игрой. Выбор — с подробностями и подтверждением. */
function diffMenu() {
  var order = LAB.DIFF_ORDER || [1, 2, 3], cur = order.indexOf(S.difficulty || 1);
  menu("Новая игра: режим сложности", order.map(function (k) {
    return { label: LAB.DIFF[k].n + ": " + (LAB.DIFF[k].tag || ""), fn: function () { diffConfirm(k); } };
  }).concat([{ label: "Назад", fn: function () {} }]), {
    focus: cur >= 0 ? cur : 0,
    intro: "Режим выбирают сейчас, один раз на всю игру: во время игры его не сменить. Сохранение помнит режим, в котором его сделали; чтобы сыграть в другом режиме, начните новую игру."
  });
}
function diffConfirm(k) {
  var d = LAB.DIFF[k];
  /* (3.0) и тут же — как идёт бой: обычный или пошаговый; тоже на всю игру */
  var go = function (tb) { return function () { S.difficulty = k; S.turnBased = tb ? 1 : 0; LAB.saveSettings(); prologue("new"); }; };
  menu("Режим «" + d.n + "»", [
    { label: "Начать игру: обычный бой — враги действуют сами, не дожидаясь вас", fn: go(false) },
    { label: "Начать игру: пошаговый бой — враги ходят только после вас, а всё дороже", fn: go(true) },
    { label: "Выбрать другой режим", close: true, fn: function () {} }
  ], { intro: d.desc + " " + TB_INTRO, focus: S.turnBased ? 1 : 0 });
}
/* (3.7, нелогичность) и о сроках: в пошаговом бою они идут ходами (такт — ход), а игра называет их секундами */
var TB_TIME = "Сроки ОКО и действие вещей — глушилок, стимуляторов, защиты — в пошаговом бою идут ходами: где игра называет секунды, считайте по два ваших хода на секунду.";
var TB_INTRO = "Бой выбирают здесь же, на всю игру. Пошаговый бой: враги ходят только после ваших действий, а перезарядка, смена оружия, лечение, обыск, броски и импланты стоят ходов. Зато всё дороже: цены выше на четверть, скупка, кредиты, добыча и лечебные припасы скромнее, энергобатарея падает с врага на одного позже, у капсулы прибытия их на одну меньше. " + TB_TIME;
/* Пункт «Назад», «Отмена» в окнах главного меню: окно пункта ещё сверху — закрыть
   его, и прозвучит то окно, куда вернулись (прежде называлось закрываемое) */
function reopenMain() {
  var t = top();
  if (t && !t.root) { closeTop(); return; }
  if (screen === "menu" && !t) mainMenu(true); else if (t) say(dot(t.title) + " " + itemText(t.items[t.i]));
}

function loadMenu() {
  var keys = ["auto", 1, 2, 3];
  var items = keys.map(function (k) {
    var info = gm().slotInfo(k);
    return { label: gm().slotText(k), disabled: !info || (!!info.done && !gm().riftResumable(info)), why: info ? "Игра пройдена до конца: начните новую." : "Слот пуст.", fn: function () { if (!gm().loadSlot(k)) reopenMain(); } };
  });
  /* резервные копии: прежнее содержимое слота до последней записи */
  keys.forEach(function (k) {
    var t = gm().slotText(k, true);
    if (t) items.push({ label: t, fn: function () { if (!gm().loadSlot(k, true)) reopenMain(); } });
  });
  /* (3.7) записи занимают память устройства, а её не бесконечно: ненужную можно удалить */
  if (keys.some(function (k) { return LAB.store.get(gm().slotKey(k)) || LAB.store.get(gm().slotKey(k) + "_bak"); })) items.push({ label: "Удалить ненужную запись, чтобы освободить память", fn: function () { deleteSlotMenu(); } });
  menu("Загрузить игру", items.concat([{ label: "Назад", fn: function () { reopenMain(); } }]));
}
/* (3.7) Удалить запись: выбрать место — и подтвердить «Да» или «Нет». Запись удаляется вместе
   с её резервной копией; после — снова окно «Загрузить игру». */
function deleteSlotMenu() {
  var keys = ["auto", 1, 2, 3], items = [];
  keys.forEach(function (k) {
    var key = gm().slotKey(k);
    if (!LAB.store.get(key) && !LAB.store.get(key + "_bak")) return;
    var name = k === "auto" ? "автозапись" : "запись слота " + k;
    var what = gm().slotInfo(k) ? gm().slotText(k) : (k === "auto" ? "Автозапись" : "Слот " + k) + ": " + (LAB.store.get(key) ? "запись не читается" : "только резервная копия");
    items.push({ label: "Удалить — " + what, fn: function () {
      menu("Удалить " + name + "?", [
        { label: "Да, удалить " + name + " вместе с её резервной копией", fn: function () {
          var ok = gm().deleteSlot(k);
          if (ok) { LAB.UI.ok(); say(name.charAt(0).toUpperCase() + name.slice(1) + " удалена."); } else { LAB.UI.error(); say("Не удалось удалить запись."); }
          loadMenu();
        } },
        { label: "Нет, оставить", close: true, fn: function () {} }
      ], { intro: what + "." });
    } });
  });
  if (!items.length) { say("Удалять нечего: записей нет."); return; }
  menu("Удалить запись", items.concat([{ label: "Назад", fn: function () { loadMenu(); } }]));
}
function saveMenu() {
  menu("Сохранить игру", [1, 2, 3].map(function (k) {
    return { label: gm().slotText(k), fn: function () {
      if (gm().slotInfo(k)) {
        menu("Перезаписать слот " + k + "?", [
          { label: "Да, записать поверх", fn: function () { gm().saveSlot(k); } },
          { label: "Нет", fn: function () { saveMenu(); } }
        ]);
      } else gm().saveSlot(k);
    } };
  }).concat([{ label: "Назад", fn: function () {} }]));
}

/* ════════ НАСТРОЙКИ ════════ */
/* (3.7, нелогичность) Голоса не приложения для компьютера — голоса телефона (приложение для Android, браузер
   телефона) или браузера (браузер на компьютере): прежде и на компьютере звучало «голос телефона» */
function voicesOf() { return !LAB.desktop && (!!window.LabTTS || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || "")) ? "телефона" : "браузера"; }
function settingsMenu() {
  var Sp = LAB.Speech, dev = voicesOf();
  var ttsOpts = LAB.desktop ?
    [{ v: "auto", label: "Автоматически: голос чтеца экрана или установленный русский синтезатор" }, { v: "system", label: "Голос компьютера, выбранный в списке голосов" }, { v: "espeak", label: "Встроенный eSpeak" }] :
    [{ v: "auto", label: "Автоматически: голос " + dev + ", если он говорит по-русски" }, { v: "system", label: "Системный синтезатор " + dev }, { v: "espeak", label: "Встроенный eSpeak" }];
  var items = [
    {id:"language",label:"Языки",fn:function(){LAB.i18n.picker(false);}},
    { kind: "choice", label: "Синтезатор речи", options: ttsOpts, get: function () { return S.tts; }, set: function (v) { S.tts = v; LAB.saveSettings(); Sp.choose(); } },
    { label: function () { return "Голос синтезатора: " + (S.tts === "espeak" ? "встроенный eSpeak" : S.voice ? voiceTitle(S.voice) : autoVoiceName()); }, fn: voiceMenu },
    /* (голос ОКО) okovoice.js: выбранный голос сразу звучит образцом; (3.7) пока записаны не все
       реплики, голоса ОКО в игре нет — и его настроек тоже (menu отбрасывает пустые пункты) */
    okoOn() && { kind: "choice", label: "Голос ОКО", options: [{ v: "m", label: "мужской" }, { v: "f", label: "женский" }, { v: "tts", label: "синтезатор игры, как прежде" }],
      get: function () { return S.okoVoice || "m"; }, set: function (v) {
        S.okoVoice = v; LAB.saveSettings();
        /* сменили во время игры — запомнит и запись этой игры (game.js, applyVoice) */
        if (gm() && gm().entered && G()) { G().okoVoice = v; if (gm().autosaveSoon) gm().autosaveSoon(); }
        if (LAB.okoVoice) LAB.okoVoice.preview(v);
      }, descOf: okoVoiceDesc },
    okoOn() && { kind: "toggle", label: "Сбои и шёпот в голосе ОКО", get: function () { return !!S.okoFx; }, set: function (v) { S.okoFx = v ? 1 : 0; LAB.saveSettings(); },
      descOf: function (v) { return v ? "Изредка ОКО заикается, теряет звук, заговаривает обрывком старой программы; перед зловещими словами — обратное эхо, после — ответный шёпот." : "ОКО говорит ровно, без сбоев и шёпота."; } },
    { kind: "slider", label: "Скорость речи", min: 0, max: 100, step: 5, get: function () { return S.ratePct == null ? 50 : +S.ratePct; }, set: function (v) { S.ratePct = v; S.rate = LAB.rateFromPct(v); LAB.saveSettings(); }, fmt: function (v) { return Math.round(v) + " процентов" + (v === 50 ? ", обычная" : ""); } },
    /* (после 4.6) жесты: какое действие на каком жесте, пауза двойного касания, удержание, длина свайпа (gestures.js) */
    LAB.gestures && { label: "Управление: жесты и чувствительность касаний", fn: function () { LAB.gestures.controlsMenu(); } },
    /* (2.6) режим сложности выбирают только в начале новой игры (diffMenu); здесь — какой он у этой игры;
       (3.7, нелогичность) строка-сведение окна не закрывает (keep) */
    { label: function () { return gm() && gm().entered ? "Режим сложности этой игры: " + LAB.dk().n.toLowerCase() + ". Он выбран в начале игры и не меняется" : "Режим сложности выбирают в начале новой игры: «Начать игру» в главном меню"; }, info: true, keep: true, fn: function () {
      if (gm() && gm().entered) say(LAB.dk().n + ". " + LAB.dk().desc + " Во время игры режим не меняется: чтобы сыграть в другом, начните новую игру. Сохранение помнит режим, в котором его сделали.");
      else say("Режим сложности выбирают, когда начинают новую игру, — один раз на всю игру. Сохранение помнит режим, в котором его сделали.");
    } },
    vol("Громкость музыки", "musicVol"),
    vol("Громкость звуков", "fxVol"),
    vol("Громкость атмосферы", "ambVol"),
    vol("Громкость маяков", "beaconVol"),
    vol("Громкость речи", "voiceVol"),
    /* (3.7, нелогичность) вибрация — только там, где есть чем вибрировать (телефон): на компьютере пункт был, а толку нет */
    LAB.canVib() && tog("Вибрация", "haptics"),
    /* (3.0) пошаговый бой, как и режим сложности, выбирают в начале новой игры; здесь — какой он у этой игры */
    { label: function () { return gm() && gm().entered ? "Бой в этой игре: " + (S.turnBased ? "пошаговый" : "обычный") + ". Выбран в начале игры и не меняется" : "Пошаговый или обычный бой выбирают в начале новой игры, вместе с режимом сложности"; }, info: true, keep: true, fn: function () {
      say(gm() && gm().entered ? (S.turnBased ? "Пошаговый бой: враги ходят только после ваших действий, а всё дороже. " + TB_TIME : "Обычный бой: враги действуют сами, не дожидаясь вас.") + " Сменить нельзя: для другого боя начните новую игру." : TB_INTRO);
    } },
    tog("Двери без замка открываются сами", "autoDoors"),
    tog("Читать записки сразу", "autoRead"),
    /* (3.7, нелогичность) включили посреди игры — eSpeak догружается сразу (прежде — только при запуске игры) */
    { kind: "toggle", label: "Голос робота у машин", get: function () { return !!S.robotVoice; }, set: function (v) { S.robotVoice = v ? 1 : 0; LAB.saveSettings(); if (v) LAB.safe(function () { LAB.Speech.loadESpeak(); }); } },
    /* (3.7, нелогичность) имя — по делу: настройка гасит только подсказку об управлении в окнах (прежде — «Подсказки»,
       хотя подсказками игры правит «Частота подсказок») */
    tog("Подсказки об управлении в окнах", "verbose"),
    tog("Субтитры звуков на экране", "subtitles"),
    { kind: "choice", label: LAB.desktop ? "Облегчённый режим для слабых компьютеров" : "Облегчённый режим для слабых телефонов",
      options: [{ v: 0, label: "выключен" }, { v: 1, label: "включён" }],
      get: function () { return S.lite ? 1 : 0; }, set: function (v) { liteSet(v); }, descOf: liteDesc },
    { kind: "toggle", label: "Приглушать звук в фоне", get: function () { return !!S.bgDim; }, set: function (v) { S.bgDim = v ? 1 : 0; LAB.saveSettings(); }, descOf: bgDesc },
    { label: "Микшер: каналы звука, низкие частоты, диапазон громкости", fn: mixerMenu },
    { kind: "choice", label: "Режим навигатора", options: [
        { v: "full", label: "подробный: путь и повороты по шагам" }, { v: "brief", label: "краткий: сколько шагов и куда сначала" },
        { v: "beacon", label: "по звуку: маяк навигатора впереди на пути" }, { v: "free", label: "свободный: путь только по запросу" }],
      get: function () { return S.navMode || "full"; }, set: function (v) { S.navMode = v; LAB.saveSettings(); if (gm() && gm().navStop) gm().navStop(); } },
    { kind: "choice", label: "Частота подсказок", options: [{ v: 0, label: "только по запросу" }, { v: 1, label: "редко" }, { v: 2, label: "обычно" }, { v: 3, label: "часто" }],
      get: function () { return S.hints == null ? 2 : +S.hints; }, set: function (v) { S.hints = v; LAB.saveSettings(); },
      descOf: function (v) { return ["Сами подсказки молчат: всё — по запросу и в руководстве.", "Подсказки — только о новом, напоминаний почти нет.", "Подсказки о новом и редкие напоминания, если вы долго стоите.", "Подсказки о новом, о том, как пользоваться окнами, и частые напоминания."][v] || ""; } },
    tog("Обучение: подсказки шагов", "tutor"),
    { label: "Обучение: повторить последнюю подсказку", keep: true, fn: function () { if (LAB.tutor && gm() && gm().entered) LAB.tutor.repeat(); else say("Обучение идёт в игре: подсказки звучат, когда встречаете новое."); } },
    { label: "Обучение: начать заново", keep: true, fn: function () { if (LAB.tutor && gm() && gm().entered) LAB.tutor.reset(); else say("Начните игру: обучение идёт в ней."); } },
    { kind: "choice", label: "Уведомление об автозаписи", options: [{ v: 0, label: "без уведомления" }, { v: 1, label: "мягкий звук" }, { v: 2, label: "звук и голос" }],
      get: function () { return S.saveNote == null ? 1 : +S.saveNote; }, set: function (v) { S.saveNote = v; LAB.saveSettings(); } },
    { label: "Назад", fn: function () { if (screen === "menu") reopenMain(); } }
  ];
  menu("Настройки", items, { intro: LAB.K("Свайп вверх и вниз меняет значение.", "Стрелки вправо и влево меняют значение.") });
}
/* Микшер: каналы громкости, низкие частоты, динамический диапазон. */
function mixerMenu() {
  var items = [
    vol("Речь", "voiceVol"),
    okoOn() && vol("Голос ОКО: его записанные слова, вдобавок к громкости речи", "okoVol"),
    vol("Окружение: фон уровня и помещений", "ambVol"),
    vol("Интерфейс: окна и сигналы", "uiVol"),
    vol("Сигналы головоломок: тоны взлома, реле, замков — на время головоломки музыка и фон стихают", "puzzleVol"),
    LAB.signalOrder && tog(LAB.signalOrder.tr("pitchLabels"), "puzzlePitchLabels"),
    vol("Оружие: ваши выстрелы и удары", "weapVol"),
    vol("Противники: роботы, твари, турели, камеры", "foeVol"),
    vol("Музыка", "musicVol"),
    vol("Тревоги и сирены", "alarmVol"),
    vol("Маяки предметов", "beaconVol"),
    { kind: "slider", label: "Пространственные эффекты: отзвук помещений", min: 0, max: 1.5, step: 0.1, get: function () { return S.spaceVol == null ? 1 : +S.spaceVol; }, set: function (v) { S.spaceVol = Math.round(v * 10) / 10; LAB.saveSettings(); LAB.AE.applyVolumes(); }, fmt: function (v) { return Math.round(v * 100) + " процентов" + (Math.round(v * 10) === 10 ? ", как задумано" : v === 0 ? ", сухо" : ""); } },
    vol("Отзвук коридоров: за несколько шагов до прохода или двери слышно, с какой стороны коридор", "corrVol"),
    vol("Все звуковые эффекты вместе", "fxVol"),
    { kind: "slider", label: "Низкие частоты", min: -12, max: 9, step: 3, get: function () { return +S.bass || 0; }, set: function (v) { S.bass = v; LAB.saveSettings(); if (LAB.AE.applyMix) LAB.AE.applyMix(); }, fmt: function (v) { return v === 0 ? "как записано" : (v > 0 ? "плюс " : "минус ") + Math.abs(v) + " " + LAB.plural(Math.abs(v), "децибел", "децибела", "децибел"); } }, /* (3.7) «плюс 3 децибела» */
    { kind: "choice", label: "Динамический диапазон", options: [{ v: 0, label: "широкий: громкое громче, тихое тише" }, { v: 1, label: "обычный" }, { v: 2, label: "сжатый: тихое слышно, громкое не оглушает — для наушников и тихой игры" }],
      get: function () { return S.drc == null ? 1 : +S.drc; }, set: function (v) { S.drc = v; LAB.saveSettings(); if (LAB.AE.applyMix) LAB.AE.applyMix(); } },
    { label: "Назад", fn: settingsMenu }
  ];
  menu("Микшер", items, { intro: "Речь, интерфейс и маяки идут мимо низких частот: бас не закрывает слова и сигналы. " + LAB.K("Свайп вверх и вниз меняет значение.", "Стрелки вправо и влево меняют значение.") });
}
function vol(label, key) {
  return { kind: "slider", label: label, min: 0, max: 1, step: 0.05, get: function () { return S[key] == null ? 1 : +S[key]; }, set: function (v) { S[key] = v; LAB.saveSettings(); LAB.AE.applyVolumes(); if (key === "fxVol" || key === "uiVol") LAB.UI.blip(700, 0.06, 0.1); if (key === "musicVol" && LAB.atmos) A("musicVolume"); }, fmt: function (v) { return Math.round(v * 100) + " процентов"; } };
}
function tog(label, key) {
  return { kind: "toggle", label: label, get: function () { return !!S[key]; }, set: function (v) { S[key] = v ? 1 : 0; LAB.saveSettings(); LAB.AE.applyVolumes(); } };
}
/* Имя голоса для игрока: у голосов других движков телефона id — «движок::голос». */
function voiceTitle(id) {
  var v = LAB.Speech.listVoices().filter(function (x) { return x.id === id; })[0];
  return v ? v.name : String(id).replace(/^[^:]*::/, "");
}
function autoVoiceName() {
  var a = LAB.Speech.listVoices().filter(function (v) { return v.auto; })[0];
  return a ? "сам выбирается — " + a.name : "по умолчанию";
}
function voiceMenu() {
  /* телефон: прочие движки речи поднимаются позже основного — голоса перечитываются при каждом
     открытии списка, а не только при запуске игры */
  if (!LAB.desktop) LAB.Speech.refreshBridge();
  var vs = LAB.Speech.listVoices();
  if (LAB.desktop) { desktopVoiceMenu(vs); return; }
  var ru = vs.filter(function (v) { return /^ru/i.test(v.lang); });
  var list = (ru.length ? ru : vs).slice(0, 60);
  if (!list.length) { say("Голосов " + voicesOf() + " не найдено. Игра говорит встроенным eSpeak."); settingsMenu(); return; }
  menu("Голос синтезатора", list.map(function (v) {
    /* выбранный голос телефона — и синтезатор телефона: игра говорит им и после перезапуска,
       даже если основной движок телефона по-русски не говорит (как на компьютере) */
    return { label: v.name, fn: function () { S.tts = "system"; LAB.saveSettings(); LAB.Speech.setVoice(v.id); setTimeout(function () { say("Так звучит этот голос. Подземная лаборатория."); settingsMenu(); }, 200); } };
  }).concat([{ label: "Назад", fn: settingsMenu }]));
}
/* Компьютер: все голоса, что стоят у игрока, — голос NVDA, голос JAWS,
   RHVoice и eSpeak NG из NVDA, сторонние голоса SAPI 5. Голосов Microsoft
   нет. Сначала русские, потом остальные; в конце — встроенный eSpeak и
   «Перечитать голоса компьютера» (запустили NVDA или поставили синтезатор). */
function desktopVoiceMenu(vs, focus) {
  var ru = vs.filter(function (v) { return /^ru/i.test(v.lang); }), other = vs.filter(function (v) { return !/^ru/i.test(v.lang); });
  var pick = function (v) {
    S.tts = "system"; LAB.saveSettings();
    LAB.Speech.setVoice(v.id);
    setTimeout(function () { say("Так звучит этот голос. Подземная лаборатория."); settingsMenu(); }, 250);
  };
  var items = ru.concat(other).slice(0, 300).map(function (v) {
    var cur = S.tts !== "espeak" && (S.voice ? S.voice === v.id : v.auto);
    return { label: v.name + (v.engine ? ", " + v.engine : "") + (/^ru/i.test(v.lang) ? "" : ", язык " + v.lang) + (cur ? " — сейчас говорит" : ""), fn: function () { pick(v); } };
  });
  if (!vs.length) items.push({ label: "Голосов компьютера не найдено: нет NVDA, JAWS и сторонних синтезаторов. Игра говорит встроенным eSpeak.", info: true, keep: true, fn: function () { say(LAB.desktop && window.LabDesktop && window.LabDesktop.ttsDiag ? "Почему: " + window.LabDesktop.ttsDiag() : "Голосов нет."); } });
  items.push({ label: "Встроенный eSpeak NG — идёт вместе с игрой" + (S.tts === "espeak" ? " — сейчас говорит" : ""), fn: function () { S.tts = "espeak"; LAB.saveSettings(); LAB.Speech.choose(); setTimeout(function () { say("Так звучит встроенный eSpeak. Подземная лаборатория."); settingsMenu(); }, 250); } });
  items.push({ label: "Выбирать голос самому: сначала голос запущенного чтеца экрана, NVDA или JAWS", fn: function () {
    S.tts = "auto"; S.voice = ""; LAB.saveSettings();
    /* пустое имя — голос выбирается сам и дальше: запустят NVDA или JAWS — заговорит он */
    if (window.LabTTS && window.LabTTS.setVoice) { try { window.LabTTS.setVoice(""); } catch (e) { /* */ } }
    LAB.Speech.choose(); setTimeout(function () { say("Голос выбирается сам. Сейчас: " + autoVoiceName().replace("сам выбирается — ", "") + "."); settingsMenu(); }, 250); } });
  /* (3.5) голоса ищутся до 15 секунд: список открывается заново, только если игрок
     всё ещё в нём — ушёл в игру или в другое окно — просто прозвучит число голосов */
  items.push({ label: "Перечитать голоса компьютера", keep: true, fn: function () {
    var D = window.LabDesktop;
    if (!D || !D.ttsRestart) { desktopVoiceMenu(LAB.Speech.listVoices()); return; }
    say("Ищу голоса компьютера…");
    var here = top(), reopen = function (list) { if (top() === here) { closeTop(true); desktopVoiceMenu(list); } };
    D.ttsRestart().then(function (r) {
      setTimeout(function () {
        LAB.Speech.refreshBridge();
        var list = LAB.Speech.listVoices();
        say("Голосов найдено: " + list.length + "." + (r && r.ready ? "" : " Почему мало: " + (r && r.diag || "")));
        reopen(list);
      }, 600);
    }).catch(function () { reopen(LAB.Speech.listVoices()); });
  } });
  items.push({ label: "Назад", fn: settingsMenu });
  menu("Голоса компьютера: " + vs.length, items, { focus: focus || 0 });
}

/* ════════ ОКНО ПЕРСОНАЖА (три пальца вверх) ════════ */
function character() {
  if (!gm().entered) return;
  menu("Персонаж", characterItems(), { rebuild: characterItems });
}
function characterItems() {
  var lines = gm().characterText();
  var items = lines.map(function (t) { return { label: t, keep: true, fn: function () { say(t); } }; });
  /* (после 4.1) прокатный комплект Полигона: модули можно сдать самому, чтобы не платить */
  var gd = G() && G().deep, rent = gd && gd.rent && gd.rent.mods;
  if (rent && rent.length) items.push({ label: "Прокатный комплект: " + rent.length + " " + gm().plural(rent.length, "модуль", "модуля", "модулей"), fn: function () {
    var its = (gd.rent.mods || []).map(function (m, i) { return { label: "Сдать «" + m.n + "» — плата " + m.fee + " за смену. " + (m.desc || ""), fn: function () { LAB.deepSys.returnRent(i); } }; });
    its.push({ label: "Назад", fn: function () {} });
    menu("Прокатный комплект", its);
  } });
  /* (после 4.6) характеристики: очки за уровень и практика (stats.js) */
  if (LAB.stats && LAB.stats.S()) items.push({ label: "Характеристики" + (LAB.stats.S().pts ? ": очков для распределения " + LAB.stats.S().pts : ": сила, ловкость, телосложение, интеллект, харизма"), fn: function () { LAB.stats.menu(); } });
  items.push({label:LAB.fogTrace.tr("title"),fn:LAB.fogTrace.open});
  if(LAB.fourthHorn)items.push({id:"fourth-horn",label:LAB.fourthHorn.label(),fn:function(){LAB.fourthHorn.open();}});
  items.push({ label: "Сохранить игру", fn: saveMenu });
  items.push({ label: "Настройки", fn: settingsMenu });
  items.push({ label: "Руководство", fn: function () { if (LAB.guide) LAB.guide.open(); } });
  if (LAB.tutor) items.push({ label: "Обучение: повторить подсказку. " + LAB.tutor.progress(), keep: true, fn: function () { LAB.tutor.repeat(); } });
  items.push({ label: "Выход", fn: exitMenu });
  return items;
}
function exitMenu() {
  var items = [{ label: "Выйти в главное меню. Игра сохранится в автозапись", fn: function () { gm().autosave(); mainMenu(); } }];
  if (window.LabTTS && window.LabTTS.exitApp) items.push({ label: "Закрыть приложение. Игра сохранится в автозапись", fn: function () { gm().autosave(); try { window.LabTTS.exitApp(); } catch (e) { /* */ } } });
  items.push({ label: "Отмена", fn: function () {} });
  menu("Выход", items);
}

/* ════════ ИНВЕНТАРЬ (три пальца вниз) ════════ */
/* (3.5) Окна инвентаря собираются заново (rebuild), когда к ним возвращаются:
   съели, вставили пластину, разобрали — числа в пунктах уже новые. */
/* (5.0, просьба игрока) Разделы инвентаря после применения вещи остаются открытыми (keep): съели, выпили
   лекарство, наложили бинт, перезарядили, бросили, применили имплант — окно раздела собирается заново на
   той же строке, а не выкидывает в общий список. Вещь кончилась — фокус на соседней строке. */
function inventory(focus, silent) {
  if (!gm().entered) return;
  var items = invItems(), o = { rebuild: invItems, silent: !!silent };
  /* focus — номер пункта или начало его названия («Задания»); (3.7, нелогичность) без него «Назад» из раздела
     возвращает на тот же раздел (menu: фокус прежнего окна инвентаря), а открытый заново — на первый */
  if (typeof focus === "string") { var fi = -1; items.forEach(function (it, i) { if (fi < 0 && it.label.indexOf(focus) === 0) fi = i; }); focus = fi < 0 ? 0 : fi; }
  if (focus != null) o.focus = focus;
  menu("Инвентарь", items, o);
}
/* (3.7, нелогичность) J — сразу окно заданий (прежде — инвентарь с фокусом на «Заданиях»); под ним молча
   открыт инвентарь на «Заданиях», рядом с «Журналом»: Escape и «Назад» ведут туда, как из любого раздела */
function quests() {
  if (!gm().entered) return;
  closeAll();
  inventory("Задания", true);
  questsMenu();
}
function invItems() {
  var g = G();
  var cnt = function (ids) { return ids.reduce(function (a, k) { return a + (g.inv[k] || 0); }, 0); };
  var ammoN = Object.keys(g.ammo).reduce(function (a, k) { return a + (g.ammo[k] || 0); }, 0);
  var items = [
    { label: "Оружие: " + g.weapons.length, fn: weaponsMenu },
    { label: "Батареи и боеприпасы: " + ammoN, fn: ammoMenu },
    { label: "Аптечки и лекарства: " + cnt(medIds()), fn: medsMenu },
    { label: "Еда и напитки: " + cnt(foodIds()), fn: foodMenu },
    { label: "Броня и комбинезоны: " + g.armors.length + (g.armor ? ", надета" : ", не надета"), fn: armorMenu },
    { label: "Гранаты, пластины и устройства: " + cnt(gadgetIds()), fn: gadgetsMenu },
    { label: "Ловушки и мины: " + (LAB.traps ? LAB.traps.count() : 0), fn: function () { if (LAB.traps) LAB.traps.menu(); } },
    { label: "Защита и инструменты: " + cnt(catIds("protect").concat(catIds("tool"))), fn: toolsMenu },
    { label: "Ценности: " + cnt(catIds("valuable")), fn: valuablesMenu },
    { label: "Детали: " + cnt(LAB.PARTS), fn: partsMenu },
    { label: "Обстановка этажа", fn: function () { LAB.game.environmentMenu(); } },
    { label: "Химия: сырьё: " + (LAB.chem ? LAB.chem.matCount() : 0), fn: function () { if (LAB.chem) LAB.chem.invMenu(); } }, /* (3.0) */
    { label: "Модули оружия в запасе: " + cnt(modIds()), fn: modsMenu },
    LAB.forge ? LAB.forge.invLine() : null, /* (после 4.6) инженерное: каркас, дрон, ядра и заряды */
    { label: "Выбросить вещь из рюкзака", fn: dropMenu }, /* (3.7, нелогичность) прежде вещь можно было только продать */
    { label: "Пропуска и ключи", fn: passesMenu },
    { label: "Архив документов: " + g.noteList.length, fn: notesMenu },
    { label: "Задания: поручений " + gm().activeQuests().length + " из " + gm().QUEST_ACTIVE, fn: questsMenu },
    { label: "Журнал", fn: journalMenu },
    { label: "Достижения" + (LAB.ach && g.ach ? ": " + Object.keys(g.ach.d || {}).length + " из " + LAB.ach.LIST.length : ""), fn: function () { if (LAB.ach) LAB.ach.menu(); } },
    /* (3.7, нелогичность) счёт — как в «Кибернетике» (implants.countText): вживлённые, встроенные в «Эхо» сканер
       и эхолокация, чипы — порознь; прежде здесь «Импланты: 2», а там «Имплантов вживлено: 0» */
    { label: "Импланты: " + (LAB.implants && LAB.implants.countText ? LAB.implants.countText() : g.implants.length) + ", образцы: " + Object.keys(g.samples).length, fn: implants },
    { label: "Кредиты: " + g.credits, info: true, keep: true, fn: function () { say("Кредиты: " + g.credits + ". Тратятся в торговых терминалах и у выживших."); } },
    /* (после 4.6) груз: сколько несёте, предел, что тяжелее всего (load.js) */
    LAB.load && { label: LAB.load.line() + " Подробнее", info: true, keep: true, fn: function () { LAB.load.status(); } }
  ];
  return items.filter(Boolean);
}
function back(fn) { return { label: "Назад", fn: fn || function () { inventory(); } }; }
/* (3.7, нелогичность) Выбросить вещь: список всего, что лежит в рюкзаке (game.dropItem кладёт её на пол у героя);
   то, что выбросить нельзя, — с причиной.
   (4.1, просьба игрока) Сколько выбросить — ползунок, как в настройках: где одинаковых вещей несколько, свайп
   вверх и вниз (стрелки вправо и влево) выбирает, сколько, а двойное касание (Enter) выбрасывает. Шаг — по
   одной до десяти, дальше крупнее (dropSteps), последний шаг — все. В списке теперь и броня с оружием
   (game.dropGroups): одинаковые — одной строкой. После броска окно остаётся на месте и собирается заново
   (без повторного объявления — слышно, что легло на пол); выбранное число держится, пока окно открыто
   (dropPick), и не сбрасывается, если окно пересоберётся само. Прежде — «одну штуку» или «все». */
var dropPick = {};
function dropSteps(max) {
  var s = [], v;
  for (v = 1; v <= Math.min(10, max); v++) s.push(v);
  for (v = 15; v <= Math.min(50, max); v += 5) s.push(v);
  for (v = 60; v <= Math.min(100, max); v += 10) s.push(v);
  for (v = 150; v <= Math.min(500, max); v += 50) s.push(v);
  for (v = 600; v <= max; v += 100) s.push(v);
  if (s[s.length - 1] !== max) s.push(max);
  return s;
}
function cap1(t) { t = String(t || ""); return t.charAt(0).toUpperCase() + t.slice(1); }
function dropMenu() {
  dropPick = {};
  menu("Выбросить вещь", dropItems(), { rebuild: dropItems, intro: "Вещь ляжет на пол у ваших ног; поднять — отойти и снова наступить. " +
    LAB.K("Где одинаковых вещей несколько, сколько выбросить — свайп вверх или вниз, выбросить — двойное касание.", "Где одинаковых вещей несколько, сколько выбросить — стрелки вправо и влево, выбросить — Enter.") });
}
function dropItems() {
  /* что можно выбросить — сначала, строки «Нельзя» (в руках, надета, жетон) — в конце: окно открывается на деле */
  var groups = gm().dropGroups ? gm().dropGroups() : [];
  groups = groups.filter(function (gr) { return gr.max > 0; }).concat(groups.filter(function (gr) { return !gr.max; }));
  var items = groups.map(function (gr) {
    /* (после 4.6) вес — в конце строки: «сбросьте три кило» должно быть из чего выбрать */
    var id = "drop:" + gr.kind + ":" + gr.key, item = gr.kind === "item", name = cap1(gr.label), wt = gr.wt && LAB.load ? ", " + (gr.n > 1 ? "по " + LAB.load.kg(gr.wt) + " за штуку" : LAB.load.kg(gr.wt)) : "";
    if (!gr.max) return { id: id, label: name + (item || gr.n > 1 ? ": " + gr.n : "") + wt + ". Нельзя: " + gr.why, keep: true, fn: function () { LAB.UI.error(); say(item ? gr.why : cap1(gr.why) + "."); } };
    var rest = gr.n > gr.max ? (item ? " (в рюкзаке " + gr.n + ", начатый остаётся)" : " (всего " + gr.n + ")") : "";
    if (gr.max === 1) return { id: id, label: name + (item ? ": " + gr.n : "") + rest + wt, keep: true, fn: function () { gm().dropGroup(gr.kind, gr.key, 1); } };
    return {
      id: id, kind: "slider", label: name + rest + wt, min: 1, max: gr.max, step: 1, steps: dropSteps(gr.max), keep: true,
      get: function () { return Math.max(1, Math.min(gr.max, dropPick[id] || 1)); },
      set: function (v) { dropPick[id] = v; },
      fmt: function (v) { return "выбросить " + v + " из " + gr.max; },
      fn: function () { if (gm().dropGroup(gr.kind, gr.key, Math.max(1, Math.min(gr.max, dropPick[id] || 1)))) delete dropPick[id]; }
    };
  });
  if (!items.length) items.push({ label: "Рюкзак пуст: выбрасывать нечего.", info: true, keep: true, fn: function () {} });
  items.push(back());
  return items;
}
function weaponsMenu() { menu("Оружие", weaponsItems(), { rebuild: weaponsItems }); }
function weaponsItems() {
  var g = G();
  return g.weapons.map(function (w, i) {
    return { label: gm().weaponLine(w) + (i === g.wi ? " — в руках" : ""), fn: function () { weaponMenu(i); } };
  }).concat([back()]);
}
/* окно одного ствола помнит его по метке: оружие ниже по списку разобрали — номер сдвинулся */
function weaponMenu(i) {
  var w = G().weapons[i];
  if (!w) return;
  var id = w.id, build = function () { return weaponItems(id); };
  menu(w.name, build(), { rebuild: build });
}
function weaponItems(id) {
  var g = G(), i = -1;
  g.weapons.forEach(function (x, k) { if (x.id === id) i = k; });
  var w = g.weapons[i];
  if (!w) return [];
  var d = LAB.WEAPONS[w.base];
  return [
    { label: i === g.wi ? "Уже в руках" : "Взять в руки", fn: function () { gm().equipWeapon(i); } },
    /* (после 4.6) вес и нужная сила — до того, как взять в руки */
    LAB.load ? { label: LAB.load.weaponLine(w), info: true, keep: true, fn: function () { say(LAB.load.weaponLine(w)); } } : null,
    { label: "Осмотреть", fn: function () {
      var Wk = LAB.workshop, ml = Wk ? Wk.modsLine(w) : "";
      var pf = Wk ? Wk.profile(w) : "";
      say(w.name + ". " + d.desc + " Урон " + LAB.weaponDmg(w) + " (" + LAB.DTYPE_N[w.dt] + ")" + (w.cap ? ", заряд " + w.charge + " из " + w.cap : "") + ". " + (Wk ? pf.charAt(0).toUpperCase() + pf.slice(1) + " Состояние " + Math.round(Wk.cond(w)) + " из 100. " + (ml ? "Модули: " + ml + ". " : "") + "Гнёзд для модулей: " + Wk.slots(w) + ", занято " + Wk.used(w) + ". " : "Дальность " + w.rng + ". ") + LAB.RANKS[w.rank] + ".");
      weaponMenu(i); } },
  ].concat(LAB.forge ? LAB.forge.weaponExtra(w) : [], [ /* (после 4.6) мощность, сердечник, ресурс ствола, ядро, брак, конструкция */
    { label: "Разобрать на детали" + (i === g.wi ? " (оно в руках)" : "") + ": " + (gm().scrapWeaponText ? gm().scrapWeaponText(w) : "детали") + (w.core ? ". Ядро погибнет" : ""), fn: function () { gm().scrapWeapon(i); weaponsMenu(); } },
    back(weaponsMenu)
  ]).filter(Boolean);
}
function ammoMenu() {
  var w = gm().curWeapon();
  menu("Батареи и боеприпасы", ammoItems(), { rebuild: ammoItems, keep: true, intro: w && w.ammo !== "none" ? LAB.K("Двойное касание на нужной батарее — перезарядить оружие в руках.", "Enter на нужной батарее — перезарядить оружие в руках.") : "" });
}
function ammoItems() {
  var g = G(), w = gm().curWeapon();
  var kinds = ["energy", "magnetron", "positron"];
  Object.keys(g.ammo).forEach(function (k) { if (kinds.indexOf(k) < 0 && LAB.AMMO[k] && (g.ammo[k] > 0 || (w && w.ammo === k))) kinds.push(k); });
  var items = kinds.map(function (k) {
    return { label: LAB.AMMO[k].n + ": " + (g.ammo[k] || 0), fn: function () {
      if (w && w.ammo === k) gm().reload(); else say(LAB.AMMO[k].desc);
    } };
  });
  items.push(back());
  return items;
}
var MEDS = ["medkit_s", "medkit_l", "bandage", "antidote", "sorbent", "stim", "energy_d", "neuroblock"];
/* Вещи одного раздела (1.5): лекарства, защита, инструменты, ценности — по полю cat. */
function catIds(cat) { return Object.keys(LAB.ITEMS).filter(function (k) { return LAB.ITEMS[k].cat === cat; }); }
/* Лекарства: прежние — всегда в списке, новые — только те, что есть с собой. */
function medIds() { var g = G(); return MEDS.concat(catIds("med").filter(function (k) { return MEDS.indexOf(k) < 0 && g.inv[k] > 0; })); }
function medsMenu() { menu("Аптечки и лекарства", medsItems(), { rebuild: medsItems, keep: true }); }
function medsItems() {
  var g = G();
  return medIds().map(function (k) {
    return { label: LAB.ITEMS[k].n + ": " + (g.inv[k] || 0) + ". " + LAB.ITEMS[k].desc, fn: function () { gm().useItem(k); } };
  }).concat([{ label: "Состояние тела", keep: true, fn: function () { gm().bodyStatus(); } }, back()]);
}
/* Защита (респираторы, изолента) и инструменты (дозиметр, кусачки, набор): инструменты не тратятся. */
function toolsMenu() { menu("Защита и инструменты", toolsItems(), { rebuild: toolsItems, keep: true }); }
function toolsItems() {
  var g = G();
  var items = catIds("protect").concat(catIds("tool")).filter(function (k) { return g.inv[k] > 0; }).map(function (k) {
    var d = LAB.ITEMS[k];
    return { label: d.n + ": " + g.inv[k] + ". " + d.desc, fn: function () { gm().useItem(k); } };
  });
  if (!items.length) items.push({ label: "Ничего нет. Респираторы, изоленту, дозиметры и инструменты продают пункты снабжения и находят в кабинетах; респираторы и изоленту собирают у верстака.", info: true, keep: true, fn: function () {} });
  items.push(back());
  return items;
}
/* Ценности: часы, кольца, слитки, носители — их скупают пункты снабжения, торговые терминалы и выжившие. */
function valuablesMenu() {
  var g = G(), tot = 0;
  /* (3.7, нелогичность) то, что не продаётся (жетон погибшего, nosell), — без цены и не в сумме */
  catIds("valuable").forEach(function (k) { if (g.inv[k] > 0 && !LAB.ITEMS[k].nosell) tot += (LAB.sellPrice ? LAB.sellPrice.item(k, { who: "supply" }) : Math.round(LAB.ITEMS[k].price * 0.7)) * g.inv[k]; });
  menu("Ценности", valuablesItems(), { rebuild: valuablesItems, keep: true, intro: tot ? "Всё вместе стоит примерно " + tot + " " + LAB.plural(tot, "кредит", "кредита", "кредитов") + "." : "" }); /* (3.7) «примерно 41 кредит», не «около 41 кредитов» */
}
function valuablesItems() {
  var g = G();
  var items = catIds("valuable").filter(function (k) { return g.inv[k] > 0; }).map(function (k) {
    var d = LAB.ITEMS[k], p = d.nosell ? 0 : LAB.sellPrice ? LAB.sellPrice.item(k, { who: "supply" }) : Math.round(d.price * 0.7);
    return { label: d.n + ": " + g.inv[k] + ". " + (d.nosell ? "Не продаётся: отдайте выжившему. " : "Скупка — около " + p + " за штуку. ") + d.desc, keep: true, fn: function () { gm().useItem(k); } };
  });
  if (!items.length) items.push({ label: "Ценностей нет. Их находят в кабинетах, сейфах и тайниках, а продают в пунктах снабжения.", info: true, keep: true, fn: function () {} });
  items.push(back());
  return items;
}
function foodIds() { return Object.keys(LAB.ITEMS).filter(function (k) { return LAB.ITEMS[k].kind === "food"; }); }
/* Еда в рюкзаке: съесть; вверху — сколько сытости и энергии. */
function foodMenu() {
  var g = G(), b = g.body || { food: 0 };
  menu("Еда и напитки", foodItems(), { rebuild: foodItems, keep: true, intro: "Сытость " + Math.round(b.food) + " из 100, энергия имплантов " + g.en + " из " + g.enMax + "." });
}
function foodItems() {
  var g = G();
  var items = foodIds().filter(function (k) { return g.inv[k] > 0; }).map(function (k) {
    return { label: LAB.ITEMS[k].n + ": " + g.inv[k] + ". " + LAB.ITEMS[k].desc, fn: function () { gm().useItem(k); } };
  });
  if (!items.length) items.push({ label: "Еды нет. Её продают автоматы с едой и повара; бывает она на кухнях и в столовых.", info: true, keep: true, fn: function () {} });
  items.push(back());
  return items;
}
function armorMenu() { menu("Броня", armorItems(), { rebuild: armorItems }); }
function armorItems() {
  var g = G();
  var items = g.armors.map(function (a, i) {
    var on = g.armor && g.armor.id === a.id;
    return { label: gm().armorLine(a) + (on ? " — надета" : ""), fn: function () { armorItem(i); } };
  });
  if (!items.length) items.push({ label: "Брони нет. Её находят, покупают в торговых терминалах и собирают в мастерской.", info: true, keep: true, fn: function () {} });
  if (g.armor) items.push({ label: "Вставить бронепластину в надетую броню: в ней " + (g.armor.up || 0) + " из 5, в рюкзаке " + (g.inv.plate || 0) + ". Каждая — плюс десятая часть защиты", fn: function () { gm().installPlate(); armorMenu(); } });
  items.push(back());
  return items;
}
function armorItem(i) {
  var a = G().armors[i];
  if (!a) return;
  var id = a.id, build = function () { return armorOne(id); };
  menu(a.name, build(), { rebuild: build });
}
function armorOne(id) {
  var g = G(), i = -1;
  g.armors.forEach(function (x, k) { if (x.id === id) i = k; });
  var a = g.armors[i];
  if (!a) return [];
  var on = g.armor && g.armor.id === a.id;
  var d = LAB.ARMORS[a.base];
  return [
    on ? { label: "Снять", fn: function () { gm().removeArmor(); armorMenu(); } } : { label: "Надеть", fn: function () { gm().equipArmor(i); armorMenu(); } },
    { label: "Осмотреть", fn: function () { say(gm().armorLine(a) + ". " + d.desc); armorItem(i); } },
    { label: on ? "Разобрать на детали: сначала снимите" : "Разобрать на детали: " + (gm().scrapArmorText ? gm().scrapArmorText(a) : "детали"), fn: function () { gm().scrapArmor(i); armorMenu(); } },
    back(armorMenu)
  ];
}
/* Устройства: гранаты, пластины, самоделки мастерской и вещи блоков. */
function gadgetIds() {
  var ids = ["emp", "plate", "decoder", "fieldkit", "wrepair", "repairkit", "engkit", "noise", "turret_kit", "jammer", "lockpick", "filter", "sonar", "okokey", "decoy_e", "disruptor", "turret_kit2", "rub_jack"]; /* (3.0) домкрат — без depth, поэтому здесь явно */
  for (var k in LAB.ITEMS) { var d = LAB.ITEMS[k]; if (d.kind !== "part" && !d.cat && d.depth && ids.indexOf(k) < 0) ids.push(k); }
  return ids;
}
function gadgetsMenu() { menu("Гранаты, пластины и устройства", gadgetsItems(), { rebuild: gadgetsItems, keep: true }); }
function gadgetsItems() {
  var g = G();
  var items = [
    { label: "ЭМИ-граната: " + (g.inv.emp || 0) + ". Бросить вперёд по последнему направлению", fn: function () { if (LAB.combat) LAB.combat.throwEmp(); } },
    { label: "Бронепластина: " + (g.inv.plate || 0) + ". Вставить в надетую броню" + (g.armor ? ": в ней " + (g.armor.up || 0) + " из 5" : ": сначала наденьте броню"), fn: function () { gm().installPlate(); } },
    { label: "Декодер пропусков: " + (g.inv.decoder || 0), keep: true, fn: function () { say(LAB.ITEMS.decoder.desc + LAB.K(" Применяется у двери: двойное касание у двери.", " Применяется у двери: Enter у двери.")); } }
  ];
  gadgetIds().slice(3).forEach(function (k) {
    var d = LAB.ITEMS[k];
    if (!d || !(g.inv[k] > 0)) return;
    var kit = LAB.repair && LAB.repair.isKit(k);
    var verb = kit ? "Починить" : d.kind === "throw" ? "Бросить вперёд" : d.kind === "deploy" ? "Поставить впереди" : d.fx && d.fx.pick ? "Применяется у двери" : k === "okokey" ? "Применяется у турели и на терминале безопасности" : "Применить";
    items.push({ label: d.n + ": " + (kit ? LAB.repair.countText(k) : g.inv[k]) + ". " + verb + ". " + d.desc, fn: function () { gm().useItem(k); } });
  });
  items.push(back());
  return items;
}
function partsMenu() { menu("Детали", partsItems(), { rebuild: partsItems, keep: true }); }
function partsItems() {
  var g = G();
  var items = LAB.PARTS.filter(function (k) { return g.inv[k] > 0; }).map(function (k) {
    var line = LAB.workshop ? LAB.workshop.partLine(k) : LAB.ITEMS[k].n + ": " + g.inv[k];
    return { label: line, keep: true, fn: function () { say(LAB.ITEMS[k].desc + " " + line); } };
  });
  if (!items.length) items.push({ label: "Деталей нет. Ищите в ящиках, у роботов и на полу.", info: true, keep: true, fn: function () {} });
  if (LAB.workshop) items.push({ label: "Все детали этой глубины: где найти и для чего", fn: function () { LAB.workshop.partsGuide(); } });
  items.push(back());
  return items;
}
/* Запасные модули оружия: ставятся у верстака. */
function modIds() { return Object.keys(LAB.ITEMS).filter(function (k) { return LAB.ITEMS[k].kind === "wmodule"; }); }
function modsMenu() { menu("Модули оружия в запасе", modsItems(), { rebuild: modsItems, keep: true }); }
function modsItems() {
  var g = G();
  var items = modIds().filter(function (k) { return g.inv[k] > 0; }).map(function (k) {
    return { label: LAB.ITEMS[k].n + ": " + g.inv[k] + ". " + LAB.ITEMS[k].desc, keep: true, fn: function () { say(LAB.ITEMS[k].desc); } };
  });
  if (!items.length) items.push({ label: "Запасных модулей нет. Их собирают у верстака, раздел «Модули оружия», и снимают с оружия.", info: true, keep: true, fn: function () {} });
  items.push(back());
  return items;
}
function passesMenu() { menu("Пропуска и ключи", passesItems(), { rebuild: passesItems, keep: true }); }
function passesItems() {
  var g = G(), items = [];
  items.push({ label: "Пропуск доступа: " + (g.tier ? LAB.TIERS[g.tier].n : "нет"), keep: true, fn: function () { say(g.tier ? LAB.TIERS[g.tier].n + ": открывает двери с картридером этого цвета и ниже." : "Пропуска нет."); } });
  items.push({ label: "Пропуск лифта этажей уровня " + g.L + ": " + (g.elev[g.L] ? "есть" : "нет"), keep: true, fn: function () { say(g.elev[g.L] ? "Лифт этажей уровня " + g.L + " вас повезёт." : "Пропуск лифта лежит на втором этаже уровня."); } });
  if (!LAB.isReactorLevel(g.L)) items.push({ label: "Шлюзовая ключ-карта уровня " + g.L + ": " + (g.gate[g.L] ? "есть" : "нет"), keep: true, fn: function () { say(g.gate[g.L] ? "Гермошлюз на последнем этаже уровня откроется. Пройти можно только вниз." : "Ключ-карта — на последнем этаже уровня, у шлюза: у стража или спрятана."); } });
  else items.push({ label: (gm().riftRoot && gm().riftRoot(g.L) ? "Ключ Ядра Разлома" : gm().trueSource && gm().trueSource(g.L) ? "Ключ настоящего «Истока»" : "Ключ доступа к реактору «Исток»") + ": " + (gm().hasCore(g.L) ? "есть" : "нет"), info: true, keep: true, fn: function () {} }); /* (3.7, нелогичность) на последнем уровне — не реактор */
  Object.keys(g.keys).forEach(function (k) { items.push({ label: g.keys[k], keep: true, fn: function () { say(g.keys[k] + "."); } }); });
  var codes = Object.keys(g.codes);
  if (codes.length) items.push({ label: "Известные коды: " + codes.length, keep: true, fn: function () { say(codes.map(function (c) { return "«" + g.codes[c] + "» — " + c.split("").join(" "); }).join("; ") + "."); } });
  items.push(back());
  return items;
}
/* ── АРХИВ ДОКУМЕНТОВ: всё найденное, с поиском ── */
function archiveCitation(display) {
  var title = loc(display.t), lang = LAB.i18n.code();
  var quoted = lang === "zh" ? "《" + title + "》" : lang === "en" ? "“" + title + "”" : "«" + title + "»";
  return quoted + (display.a ? (lang === "zh" ? "，" : ", ") + loc(display.a) : "");
}
function archivePlace(place) {
  if (LAB.i18n.code() === "ru" || LAB.i18n.hasExact(place)) return loc(place);
  var room = /^(помещение|коридор у двери) «(.+)»$/.exec(place);
  if (!room) return loc(place);
  return LAB.archiveLabel(room[1] + " «{room}»", {room: loc(room[2])});
}
function docLabel(n, d) {
  var display = gm().archivedNoteForDisplay(n, d);
  var location = loc("уровень " + n.L + ", этаж " + n.F);
  return archiveCitation(display) + ". " + loc(d.cat) + ". " +
    (d.dname ? loc(d.dname) + ", " : "") + location + (d.pl ? ", " + archivePlace(d.pl) : "");
}
function openDoc(n, back) {
  var raw = gm().docInfo(n), links = docLinks(n, raw);
  G().lastDoc = n.id;
  var d = gm().archivedNoteForDisplay(n, raw);
  var field = function (text) { return d.speechLocale ? text : loc(text); };
  var author = d.a ? field(d.a) : "";
  note(field(d.t), (author ? dot(author.charAt(0).toUpperCase() + author.slice(1)) + " " : "") + field(d.x) + (links.length ? " " + loc("Связанных документов в архиве") + ": " + links.length + "." : ""), back, {
    speechLocale: d.speechLocale,
    verse: !!(n.src && n.src.lib && LAB.library && LAB.library.hasVerse && LAB.library.hasVerse(n.src.lib)),
    extra: links.map(function (l) {
      // Match on the source name above, but render the target in the active locale.
      var related = gm().archivedNoteForDisplay(l.n, l.d);
      return { label: LAB.archiveLabel("Связано: {document}", {document: archiveCitation(related)}),
        fn: function () { LAB.Speech.endNote(); openDoc(l.n, back); } };
    })
  });
}
/* Перекрёстные ссылки: документы архива, чьих авторов упоминает этот,
   и те, где упомянут его автор (по основе фамилии: «Лыков» — «Лыкова»). */
function surStem(a) {
  var w = String(a || "").trim().split(/\s+/).pop() || "";
  if (!/^[А-ЯЁ][а-яё]{3,}$/.test(w)) return "";
  return w.slice(0, Math.max(4, w.length - 2));
}
function mentions(text, stem) { return !!stem && new RegExp("(^|[^А-Яа-яЁё])" + stem).test(String(text || "")); }
function docLinks(n, d) {
  var my = surStem(d.a), out = [];
  G().noteList.forEach(function (m) {
    if (m === n || m.id === n.id || out.length >= 4) return;
    var e = gm().docInfo(m), st = surStem(e.a);
    if (st === my) return; /* того же автора ищут «по автору» */
    if ((st && mentions(d.x, st)) || (my && mentions(e.x, my))) out.push({ n: m, d: e });
  });
  return out;
}
function docListMenu(title, list, back) {
  var items = list.slice().reverse().map(function (n) {
    var d = gm().docInfo(n);
    return { label: docLabel(n, d), fn: function () { openDoc(n, function () { docListMenu(title, list, back); }); } };
  });
  if (!items.length) items.push({ label: "Документов нет.", info: true, keep: true, fn: function () {} });
  items.push({ label: "Назад", fn: function () { (back || notesMenu)(); } });
  menu(title + ": " + list.length, items);
}
/* Сгруппировать по признаку: глубина, категория, автор, первая буква. */
function docGroups(title, keyOf) {
  var g = G(), groups = Object.create(null), order = [];
  g.noteList.forEach(function (n) {
    var k = keyOf(n, gm().docInfo(n)) || loc("без пометки");
    if (!groups[k]) { groups[k] = []; order.push(k); }
    groups[k].push(n);
  });
  order.sort(function (a, b) { return a.localeCompare(b, LAB.i18n.code()); });
  menu(title, order.map(function (k) {
    return { label: k + ": " + groups[k].length, fn: function () { docListMenu(k, groups[k], function () { docGroups(title, keyOf); }); } };
  }).concat([{ label: "Назад", fn: function () { notesMenu(); } }]));
}
function notesMenu() {
  var g = G(), last = g.lastDoc && g.noteList.filter(function (n) { return n.id === g.lastDoc; })[0];
  var items = [
    { id: "archive-all", label: LAB.archiveLabel("Все документы, новые сверху: {count}", {count: g.noteList.length}), fn: function () { docListMenu("Все документы", g.noteList, notesMenu); } },
    { label: "По глубине", fn: function () { docGroups("Документы по глубине", function (n, d) { return loc(d.dname || "«Ковчег»"); }); } },
    { label: "По категории", fn: function () { docGroups("Документы по категории", function (n, d) { return loc(d.cat); }); } },
    { label: "По автору", fn: function () {
      docGroups("Документы по автору", function (n, d) {
        var a = gm().archivedNoteForDisplay(n, d).a;
        return a ? loc(a).split(/[,，]/)[0] : loc("без подписи");
      });
    } },
    { label: "По первой букве названия", fn: function () { docGroups("Документы по первой букве", function (n, d) { var c = String(loc(gm().archivedNoteForDisplay(n, d).t) || "").replace(/^[«"„“\s]+/, "").charAt(0).toUpperCase(); return c ? LAB.archiveLabel("на «{letter}»", {letter:c}) : ""; }); } }
  ];
  if (last) items.push({ label: LAB.archiveLabel("Прослушать снова: «{title}»", {title: loc(gm().archivedNoteForDisplay(last).t)}), fn: function () { openDoc(last, notesMenu); } });
  if (!g.noteList.length) items = [{ label: "Документов пока нет. Записки, письма и журналы, которые вы найдёте, попадут сюда.", info: true, keep: true, fn: function () {} }];
  items.push(back());
  menu("Архив документов", items);
}
function questsMenu() { menu("Задания", questsItems(), { rebuild: questsItems }); }
function questsItems() {
  var g = G(), cap = gm().QUEST_ACTIVE, act = gm().activeQuests(), items = [];
  g.quests.forEach(function (q) { if (!q.done && q.type === "main") items.push({ label: "Главное: " + q.text, keep: true, fn: function () { say(q.text); } }); });
  /* (3.5) поручений сразу — не больше трёх; счёт — первой строкой после главного */
  var head = act.length ? "Взятых поручений — " + act.length + " из " + cap + "." + (act.length >= cap ? " Новых не дадут, пока одно не сдано или от него не отказались." : "") : "Поручений нет. Выжившие сами просят о помощи — спросите их; больше " + cap + " сразу не взять, а каждая следующая просьба того же человека труднее прежней.";
  items.push({ label: head, keep: true, fn: function () { say(head); } });
  /* (3.6) награды за поручения, сданные по связи: что ждёт, у кого и где */
  if (LAB.quests && LAB.quests.pickupLines) LAB.quests.pickupLines().forEach(function (t) { items.push({ label: t, keep: true, fn: function () { say(t); } }); });
  /* (3.6) строка — что сейчас делать и чем кончится; выбор — всё поручение: шаги с отметками, условия */
  act.forEach(function (q) {
    var Q = LAB.quests;
    items.push({ label: Q ? Q.line(q) : q.short + " — " + gm().questProgress(q) + ". " + gm().rewardText(q), keep: true, fn: function () { say(Q ? Q.details(q) : q.text || q.short); } });
  });
  var field = LAB.quests && LAB.quests.fieldQuestItem();
  if (field) items.push(field);
  var op = LAB.quests && LAB.quests.operationQuestItem();
  if (op) items.push(op);
  var rift = LAB.rift && LAB.rift.journalItem();
  if (rift) items.push(rift);
  var haunt = LAB.haunt && LAB.haunt.journalItem();
  if (haunt) items.push(haunt);
  if (act.length) items.push({ label: "Отказаться от поручения", fn: function () { abandonMenu(); } });
  items.push(back());
  return items;
}
/* Отказ — с подтверждением: доверие заказчика падает, новую просьбу он даст не сразу (3.6). */
function abandonMenu() {
  var build = function () {
    var items = gm().activeQuests().map(function (q) {
      return { label: q.short + ". Заказчик: " + q.giverName, fn: function () {
        menu("Отказаться: " + q.short + "?", [
          /* отказ сказан — оба окна закрываются молча, и сверху снова окно заданий */
          { label: "Да, отказаться: " + q.giverName + " огорчится, доверие упадёт, о новом попросит не сразу", fn: function () { if (gm().abandonQuest(q)) { closeTop(true); closeTop(true); } else closeTop(); } },
          { label: "Нет, оставить поручение", fn: function () { closeTop(); } }
        ]);
      } };
    });
    if (!items.length) items.push({ label: "Отказываться не от чего.", info: true, keep: true, fn: function () {} });
    items.push({ label: "Назад", fn: function () {} });
    return items;
  };
  menu("Отказаться от поручения", build(), { rebuild: build });
}
function journalMenu() { menu("Журнал", journalItems(), { rebuild: journalItems }); }
function journalItems() {
  var g = G();
  var items = g.journal.slice(0, 40).map(function (t) { return { label: t, keep: true, fn: function () { say(t); } }; });
  var haunt = LAB.haunt && LAB.haunt.journalItem();
  if (haunt) items.unshift(haunt);
  if (!items.length) items.push({ label: "Журнал пуст.", info: true, keep: true, fn: function () {} });
  items.push(back());
  return items;
}
/* Окно записки: пока оно открыто, мир ждёт, и текст дочитывается до конца,
   если игрок его не трогает. Свайп вправо и влево (стрелки на компьютере) —
   по абзацам: общее чтение обрывается, звучит выбранный абзац. «Закрыть» или
   два пальца вниз — назад.
   На компьютере — окно-диалог: Escape закрывает его, и чтение обрывается. */
function note(title, text, after, opts) {
  opts = opts || {};
  var parts = String(text).match(/[^.!?…。！？]+[.!?…。！？»”]*|[.!?…。！？]+/g) || [text];
  /* Chinese sentences carry more speech per written character. */
  var paras = [], curp = "", limit = LAB.i18n.code() === "zh" ? 100 : 220;
  parts.forEach(function (p) { if ((curp + p).length > limit && curp) { paras.push(curp.trim()); curp = p; } else curp += p; });
  if (curp.trim()) paras.push(curp.trim());
  var spoken = opts.speechLocale ? { speechLocale: opts.speechLocale, prelocalized: true } : undefined;
  if (opts.verse) { spoken = spoken || {}; spoken.verse = true; }
  var items = paras.map(function (p) { return { label: p, keep: true, speech: spoken, fn: function () { say(p, spoken); } }; });
  if (opts.extra) items = items.concat(opts.extra);
  items.push({ label: opts.closeLabel || "Закрыть", fn: function () { LAB.Speech.endNote(); if (after) after(); else if (!top() && screen === "game") say("Игра."); } });
  A("play", "paper");
  var w = menu(title, items, { silent: true, puzzle: !!opts.puzzle, onClose: opts.onClose });
  if (w) w.note = true;
  say(dot(title) + " " + text, { interrupt: !opts.queue, read: true, note: true, speechLocale: opts.speechLocale, prelocalized: !!opts.speechLocale, verse: opts.verse });
}

/* ════════ МАСТЕРСКАЯ ════════ */
/* Окно мастерской, рецепты, ремонт и разбор — workshop.js. */
function craft(o) { if (LAB.workshop) LAB.workshop.open(o); }

/* ════════ ИМПЛАНТЫ (четыре пальца, двойное касание) ════════ */
function implants() {
  if (!gm().entered) return;
  menu("Импланты", implantItems(), { rebuild: implantItems, keep: true });
}
function implantItems() {
  var g = G(), IM = LAB.implants;
  /* (2.0) сначала импланты, которые применяют; потом чипы — работают сами */
  var act = g.implants.filter(function (id) { return !(IM && IM.isChip(id)); }), pas = g.implants.filter(function (id) { return IM && IM.isChip(id); });
  var items = act.map(function (id) {
    var d = gm().implantDef(id), tg = IM ? IM.tag(id) : "";
    return { label: d.n + (tg ? ", " + tg : "") + ", " + gm().implantCost(id) + " энергии. " + d.desc, fn: function () { if (LAB.combat) LAB.combat.useImplant(id); } };
  });
  pas.forEach(function (id) { items.push({ label: "Чип: " + IM.line(id) + " Работает сам.", keep: true, fn: function () { say(IM.line(id)); } }); });
  /* чипы в рюкзаке: вживить; лишние — продать или разобрать у верстака */
  if (IM) IM.chips().forEach(function (k) {
    var it = LAB.ITEMS[k], dup = g.implants.indexOf(it.implant) >= 0;
    items.push({ label: it.n + " в рюкзаке: " + g.inv[k] + ". " + (dup ? "Такой уже вживлён — продать или разобрать у верстака" : "Вживить"), fn: function () { gm().useItem(k); } });
  });
  items.push({ label: "Энергия: " + g.en + " из " + g.enMax, keep: true, fn: function () { say("Энергия имплантов " + g.en + " из " + g.enMax + ". Понемногу восстанавливается сама, если вы сыты и нервы не перегружены. Образцы «Колыбели» расширяют запас."); } });
  if (IM) items.push({ label: IM.cyberText(), fn: function () { IM.cyberMenu(); } });
  return items;
}

/* ════════ НАВИГАТОР: список целей (четыре пальца вверх) ════════ */
function navMenu() { if (gm().entered) gm().navigate(false); }

/* ════════ ФИНАЛ ════════ */
function ending(win) {
  stack = [];
  render();
  setScreen("ending");
  if (LAB.combat) LAB.combat.stop();
  A("stopWorld");
  A("music", "ending");
  var g = G();
  var mins = Math.round((g.stats.ms + Date.now() - (gm().t0 || Date.now())) / 60000);
  var stats = "Итоги. В игре " + Math.floor(mins / 60) + " ч " + (mins % 60) + " мин. Уровень героя " + g.lvl + ". Побеждено врагов " + g.stats.kills + ". Тайников " + g.stats.secrets + ". Записок " + g.stats.notes + ". Образцов " + Object.keys(g.samples).length + ". Гибелей " + g.stats.deaths + ". Режим сложности: " + LAB.dk().n.toLowerCase() + ".";
  /* как вы прошли пять глубин — страница перед итогами */
  var epi = LAB.depths && LAB.depths.epilogue ? LAB.depths.epilogue() : "";
  /* (после 4.1) финал у Ядра Разлома на самом дне — свой (deep_texts.js) */
  var fin = g.L > 100 && LAB.ENDING_DEEP ? LAB.ENDING_DEEP : LAB.ENDING;
  var pages = fin.concat(epi ? [epi] : [], [stats, LAB.CREDITS_TEXT || "Конец. Спасибо, что слушали."]);
  showPage(pages, 0, {
    title: "Финал", skip: false,
    hint: LAB.K("Свайп вправо — дальше, влево — назад.", "Стрелка вправо или Enter — дальше, влево — назад."),
    lastHint: LAB.K("Свайп вправо — в главное меню.", "Стрелка вправо или Enter — в главное меню."),
    done: function () { mainMenu(); }
  });
}

/* ════════ БАННЕР УРОВНЯ ════════ */
function levelBanner() {
  var b = $("banner"); if (!b) return;
  var lev = LAB.LEVELS[G().L], B = G().L > 10 ? LAB.BLOCKS[LAB.blockOf(G().L)] : null;
  b.textContent = (B && B.name ? B.name + " · " : "") + "Уровень " + G().L + " · " + lev.name;
  b.hidden = false;
  setTimeout(function () { b.hidden = true; }, 4000);
}

/* ════════ ЖЕСТЫ В ОКНАХ И НА ЭКРАНАХ ════════ */
function gesture(g) {
  if (screen === "boot") return true;
  if (page) return pageGesture(g);
  var w = top();
  if (!w) return false;
  if (g.kind === "back") { if (!closeTop()) { if (screen === "menu") say("Главное меню. " + itemText(w.items[w.i])); } return true; }
  if (g.n === 1) {
    if (g.kind === "swipe") {
      if (g.dir === "R") { move(1); return true; }
      if (g.dir === "L") { move(-1); return true; }
      var it = w.items[w.i];
      if (g.dir === "U") {
        if (!adjust(it, 1)) {
          if (w.note && LAB.Speech.noteBusy()) LAB.Speech.endNote();
          positionSpeech(w);
        }
        return true;
      }
      if (g.dir === "D") { if (!adjust(it, -1)) { if (!closeTop()) LAB.UI.error(); } return true; }
    }
    if (g.kind === "dtap") { activate(); return true; }
    if (g.kind === "tap") { if (w.note && LAB.Speech.noteBusy()) LAB.Speech.endNote(); say(itemText(w.items[w.i]), w.items[w.i].speech); return true; }
    return true;
  }
  if (g.n === 2 && g.kind === "swipe" && g.dir === "D") { if (!closeTop()) LAB.UI.error(); return true; }
  if (g.n === 2 && g.kind === "swipe" && g.dir === "U") { readAll(); return true; }
  if (g.n === 2 && g.kind === "tap") { LAB.Speech.hush(); return true; }
  if (screen === "game" && g.n === 3 && g.kind === "swipe" && (g.dir === "U" || g.dir === "D")) {
    var want = g.dir === "U" ? "Персонаж" : "Инвентарь";
    if (w.title === want) closeTop(); else { closeAll(); if (g.dir === "U") character(); else inventory(); }
    return true;
  }
  return true;
}

/* ════════ КЛАВИАТУРА В ОКНАХ ════════
   Стрелки вверх и вниз — пункты, вправо и влево — значение, Enter — выбрать,
   пробел — повторить пункт, Tab — прочитать всё окно, Home и End — первый и
   последний пункт, Escape или Backspace — назад, C и I — персонаж и
   инвентарь (как три пальца вверх и вниз), F1 — руководство. */
function key(act) {
  if (screen === "boot") return true;
  var w = top();
  if (!w) return false;
  var it = w.items[w.i], n = w.items.length;
  /* записка читается, а игрок ходит по ней клавишами — чтение целиком уступает выбранному абзацу */
  if (w.note && LAB.Speech.noteBusy() && /^(next|prev|first|last|inc|dec|repeat)$/.test(act)) LAB.Speech.endNote();
  var quiet = false;
  switch (act) {
    case "next": move(1); return true;
    case "prev": move(-1); return true;
    case "first": case "last":
      w.i = act === "first" ? 0 : n - 1; LAB.UI.move(); render();
      if (!quiet) say(itemText(w.items[w.i]), w.items[w.i].speech);
      return true;
    case "inc": case "dec":
      if (!adjust(it, act === "inc" ? 1 : -1) && !quiet) positionSpeech(w);
      return true;
    case "select": activate(); return true;
    case "repeat": if (!quiet) positionSpeech(w); return true;
    case "all": readAll(); return true;
    case "hush": LAB.Speech.hush(); return true;
    case "histBack": LAB.history.show(-1); return true;
    case "histFwd": LAB.history.show(1); return true;
    case "back":
      if (!closeTop()) { if (screen === "menu") say("Главное меню. " + itemText(w.items[w.i])); else LAB.UI.error(); }
      return true;
    case "char": case "inv":
      if (screen !== "game") return true;
      var want = act === "char" ? "Персонаж" : "Инвентарь";
      if (w.title === want) closeTop(); else { closeAll(); if (act === "char") character(); else inventory(); }
      return true;
    /* (3.7, нелогичность) J и в окнах — окно заданий, как C и I; в самих заданиях — снова в игру (и инвентарь под ними закрывается) */
    case "quests":
      if (screen !== "game") return true;
      if (w.title === "Задания") { closeAll(); LAB.UI.close(); say("Игра."); } else quests();
      return true;
    case "guide":
      if (LAB.guide && w.title !== "Руководство") LAB.guide.open();
      return true;
  }
  return false;
}
function pageOpen() { return !!page; }

LAB.ui = {
  key: key, pageOpen: pageOpen,
  menu: menu, closeTop: closeTop, closeAll: closeAll, layer: layer, gesture: gesture, refresh: refresh, render: render,
  note: note, craft: craft, ending: ending, levelBanner: levelBanner, showGame: showGame, mainMenu: mainMenu, prologue: prologue, pages: pages,
  character: character, inventory: inventory, quests: quests, implants: implants, settings: settingsMenu, loadMenu: loadMenu, saveMenu: saveMenu,
  navMenu: navMenu, screen: function () { return screen; }, setScreen: setScreen, top: top, activate: activate, move: move,
  startGame: startGame, okoAsk: okoAsk, diffMenu: diffMenu, rebuildTop: rebuildTop,
  /* (3.0) открыта ли головоломка (её окно или окно внутри неё): ОКО тогда молчит */
  puzzleOpen: function () { return stack.some(function (w) { return w.puzzle; }); }
};
})();
