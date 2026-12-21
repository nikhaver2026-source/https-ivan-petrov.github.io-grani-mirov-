/* ════════════════════════════════════════════════════════════════════
   «Подземная лаборатория» — игра: состояние, этажи, движение, вещи,
   двери, действия у предметов, лифты и лестницы, сохранения, время,
   задания, уровни героя. Бой и враги — combat.js, звук мира — atmos.js,
   окна — ui.js, жесты — input.js.
   ════════════════════════════════════════════════════════════════════ */
(function () {
"use strict";
var LAB = window.LAB, S = LAB.settings;
var T = LAB.T;
function say(t, o) { LAB.say(t, o); }
function sayq(t) { LAB.say(t, { interrupt: false }); }
function A(name) { var a = LAB.atmos; if (a && typeof a[name] === "function") { var args = Array.prototype.slice.call(arguments, 1); try { return a[name].apply(a, args); } catch (e) { console.warn(e); } } return null; }
function UIx(name) { var u = LAB.ui; if (u && typeof u[name] === "function") { var args = Array.prototype.slice.call(arguments, 1); try { return u[name].apply(u, args); } catch (e) { console.warn(e); } } return null; }

/* ── слова ── */
function plural(n, a, b, c) { n = Math.abs(n) % 100; if (n >= 11 && n <= 14) return c; var m = n % 10; return m === 1 ? a : (m >= 2 && m <= 4 ? b : c); }
function stepsW(n) { return n + " " + plural(n, "шаг", "шага", "шагов"); }
LAB.plural = plural; LAB.stepsW = stepsW;
var DIRS = LAB.DIRS;

/* ════════ СОСТОЯНИЕ ════════ */
/* Версия мира: этажи построены заново (широкие коридоры, тайные комнаты с
   двумя выходами, турели у дверей) — старые записи этажей к ним не подходят. */
var WORLD_V = 7; /* (3.7) седьмой выпуск мира: обстановка по смыслу помещений — урожай только в садах и теплицах, ценности не под подушками, термометр по помещению, обесточенное без работающего электрического, правила расстановки по вещи, а не по слову; жители «Подножия» глубже Ядра; тайный пропуск — у носителя (world.js, annex.js, fixtures*.js); (3.6) шестой выпуск мира: помещения и кабинеты на всех глубинах втрое просторнее, обстановки больше — книги, бумаги, звук и связь (world.js, annex.js, library.js); (3.5) тела погибших и выжившие чаще; (3.2) с третьего блока этажи просторнее */
/* (2.1) Стартовый набор — с ним носитель выходит из капсулы: монтировка и
   заряженный бластер «Искра» (выбран он), надетый защитный комбинезон
   «Ковчег», бинт, походный ремнабор, сухпаёк и кредиты на первую покупку.
   Десять аптечек и десять энергобатарей лежат у капсулы — четыре стопки
   по пять (world.js, шаг 12). */
function newState(seed) {
  var suit = LAB.makeArmor("suit", 1, 1, "a_start_suit");
  return {
    v: 1, worldV: WORLD_V, seed: seed, diff: LAB.DIFF[S.difficulty] ? S.difficulty : 1, tb: S.turnBased ? 1 : 0, L: 1, F: 1, x: 0, y: 0, face: "N",
    hp: 100, hpMax: 100, str: 10, agi: 10, con: 10, mind: 10, cha: 10, /* (после 4.6) телосложение — stats.js */
    en: 30, enMax: 30, lvl: 1, xp: 0, credits: 40,
    weapons: [LAB.makeWeapon("crowbar", 1, 0, 1, "w_start_crowbar"), LAB.makeWeapon("spark", 1, 0, 1, "w_start_spark")], wi: 1, drawn: false,
    armor: suit, armors: [suit], loadRig: 0,
    ammo: { energy: 0, magnetron: 0, positron: 0 },
    inv: { bandage: 1, fieldkit: 1, ration: 1 }, keys: {}, tier: 0, elev: {}, gate: {}, core: false, cores: {}, codes: {}, melodies: {}, blockSeen: {},
    notes: {}, noteList: [], samples: {}, implants: ["scan", "echo"], faction: null, crafted: 0, bp: {}, bpNpc: {},
    quests: [], givers: {}, journal: [], fs: {}, maxF: { 1: 1 }, visited: {}, /* этаж 1-1 отмечает enterFloor: он и первый в счёте этажей */
    checkpoint: null, day: 1, min: 8 * 60, event: "norm", eventUntil: 8 * 60 + 90,
    st: { poison: 0, slow: 0, shield: 0, haste: 0, cloak: 0, web: 0, jam: 0, deaf: 0, antitox: 0, bleed: 0, navjam: 0 },
    /* тело героя: сытость, бодрость, токсины, нейронагрузка (0–100) */
    /* раствор криокапсулы кормил спящего: герой просыпается сытым (1.5) */
    body: { food: 85, wake: 85, tox: 0, neuro: 0, lv: {} },
    stats: { kills: 0, steps: 0, secrets: 0, deaths: 0, shots: 0, hits: 0, notes: 0, ms: 0, saves: 0 },
    tut: {}, done: false, noise: 0
  };
}
var G = newState("lab");
var CUR = { fl: null, fs: null, foes: [], key: "", room: -9, seen: null, focus: null, lastBump: 0, lastBumpKey: "" };
var game = {
  get G() { return G; }, CUR: CUR, entered: false, paused: false,
  plural: plural, stepsW: stepsW
};
LAB.game = game;

/* ════════ ЭТАЖ ════════ */
function fsFor(L, F) {
  var k = L + "-" + F;
  if (!G.fs[k]) G.fs[k] = { doors: {}, taken: {}, foes: {}, objs: {}, drops: [], dseq: 0, power: false, rubble: false, lockdown: false, turrets: true, mapped: false, seen: "", secrets: {}, robots: false };
  return G.fs[k];
}
game.fsFor = fsFor;
function idx(x, y) { return y * LAB.W + x; }
function roomAt(x, y) { var r = CUR.fl.room[idx(x, y)]; return r >= 0 ? CUR.fl.rooms[r] : null; }
game.roomAt = roomAt;
function cellType(x, y) { return LAB.inb(x, y) ? CUR.fl.t[idx(x, y)] : T.WALL; }
function objAt(x, y) { return LAB.inb(x, y) ? CUR.fl.objAt[idx(x, y)] || null : null; }
function npcAt(x, y) { var n = CUR.fl.npcs; for (var i = 0; i < n.length; i++) if (n[i].x === x && n[i].y === y) return n[i]; return null; }
function foeAt(x, y) { var f = LAB.combat ? LAB.combat.foes() : CUR.foes; for (var i = 0; i < f.length; i++) if (!f[i].dead && f[i].x === x && f[i].y === y) return f[i]; return null; }
function doorAt(x, y) { return cellType(x, y) === T.DOOR ? CUR.fl.doorAt[idx(x, y)] : null; }
game.objAt = objAt; game.npcAt = npcAt; game.foeAt = foeAt; game.doorAt = doorAt;

function doorOpen(d) { return CUR.fs.doors[d.id] === 2; }
function secretFound(d) { return !!CUR.fs.secrets[d.id]; }
/* Проходимость клетки для героя */
function passable(x, y) {
  var tt = cellType(x, y);
  if (tt === T.WALL) return false;
  if (tt === T.DOOR) return doorOpen(CUR.fl.doorAt[idx(x, y)]);
  if (objAt(x, y) || npcAt(x, y)) return false;
  return true;
}
game.passable = passable;

/* Видимые вещи этажа: с пола (если не взяты) и выпавшие. */
function floorItems() {
  var out = [], fs = CUR.fs;
  CUR.fl.items.forEach(function (it) { if (!fs.taken[it.id]) out.push(it); });
  fs.drops.forEach(function (it) { if (!fs.taken[it.id]) out.push(it); });
  return out;
}
game.floorItems = floorItems;
function itemsAt(x, y) { return floorItems().filter(function (it) { return it.x === x && it.y === y; }); }

/* Видели ли клетку (для карты и навигатора). */
function markSeen() {
  if (!CUR.seen) return;
  var fl = CUR.fl, r = roomAt(G.x, G.y);
  CUR.seen[idx(G.x, G.y)] = 1;
  if (r) {
    for (var y = r.y0 - 1; y <= r.y1 + 1; y++) for (var x = r.x0 - 1; x <= r.x1 + 1; x++) if (LAB.inb(x, y)) CUR.seen[idx(x, y)] = 1;
  } else {
    var rr = 1 + (LAB.implants ? Math.round(LAB.implants.stat("map")) : 0); /* (2.0) чип картографа */
    for (var dy = -rr; dy <= rr; dy++) for (var dx = -rr; dx <= rr; dx++) if (LAB.inb(G.x + dx, G.y + dy)) CUR.seen[idx(G.x + dx, G.y + dy)] = 1;
  }
}
function encodeSeen(arr) {
  if (!arr) return "";
  var s = "", byte = 0, n = 0;
  for (var i = 0; i < arr.length; i++) { byte |= (arr[i] ? 1 : 0) << (i % 8); if (i % 8 === 7) { s += String.fromCharCode(byte); byte = 0; n++; } }
  if (arr.length % 8) s += String.fromCharCode(byte);
  /* (3.7) повторы сжаты: «~A1z.» — знак и сколько раз подряд (по основанию 36). Карта мало
     разведанного этажа — сотня знаков вместо шести с половиной тысяч в записи игры */
  try { return btoa(s).replace(/(.)\1{4,}/g, function (m, c) { return "~" + c + m.length.toString(36) + "."; }); } catch (e) { return ""; }
}
function decodeSeen(b64) {
  var arr = new Uint8Array(LAB.W * LAB.H);
  if (!b64) return arr;
  try {
    if (b64.indexOf("~") >= 0) b64 = b64.replace(/~(.)([0-9a-z]+)\./g, function (m, c, n) { return new Array(parseInt(n, 36) + 1).join(c); }); /* (3.7) запись прежних версий — без «~» */
    var s = atob(b64);
    for (var i = 0; i < arr.length; i++) arr[i] = (s.charCodeAt(i >> 3) >> (i % 8)) & 1;
  } catch (e) { /* */ }
  return arr;
}
function syncFloorState() {
  if (!CUR.fs) return;
  CUR.fs.seen = encodeSeen(CUR.seen);
  if (LAB.combat && LAB.combat.syncFoes) LAB.combat.syncFoes();
}

/* Свободная клетка рядом с предметом обстановки. */
function freeNear(o, pref) {
  var order = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  if (pref) order.unshift(pref);
  for (var i = 0; i < order.length; i++) {
    var x = o.x + order[i][0], y = o.y + order[i][1];
    if (cellType(x, y) === T.ROOM && !objAt(x, y) && !npcAt(x, y) && !foeAt(x, y)) return [x, y];
  }
  /* в крайнем случае — любая свободная клетка комнаты */
  var r = CUR.fl.rooms[o.room];
  for (var yy = r.y0; yy <= r.y1; yy++) for (var xx = r.x0; xx <= r.x1; xx++) if (!objAt(xx, yy) && !npcAt(xx, yy) && !foeAt(xx, yy)) return [xx, yy];
  return [o.x, o.y];
}
function findObj(type) { var o = CUR.fl.objs; for (var i = 0; i < o.length; i++) if (o[i].type === type) return o[i]; return null; }

/* Вход на этаж. how: start, down (сверху по лестнице), up (снизу), elev, gatedown (через шлюз), load, respawn. */
function enterFloor(L, F, how, silent) {
  if (CUR.fs) {
    if (G.fs[CUR.key] === CUR.fs && !game.loading && how !== "start") {
      if (G.L !== L || G.F !== F) {
        if (LAB.rift) LAB.rift.leave();
        if (LAB.haunt) LAB.haunt.leave();
      }
      CUR.fs.environment = { id: G.event, until: G.day * 1440 + G.eventUntil };
    }
    syncFloorState();
  }
  G.stair = null;
  G.L = L; G.F = F;
  /* (1.5) достижения: новые этажи и уровни */
  G.visited = G.visited || {};
  var firstVisit = !G.visited[L + "-" + F];
  if (firstVisit) { G.visited[L + "-" + F] = 1; if (LAB.ach) { LAB.ach.ev("floor", 1); LAB.ach.ev("level", L); } }
  /* (3.5) номер захода на этаж: задание «разведать» засчитывает заход после того, как его взяли */
  G.visitSeq = (G.visitSeq || 0) + 1; G.lastVisit = G.lastVisit || {}; G.lastVisit[L + "-" + F] = G.visitSeq;
  var fl = LAB.getFloor(G.seed, L, F), fs = fsFor(L, F);
  CUR.fl = fl; CUR.fs = fs; CUR.key = L + "-" + F; CUR.room = -9; CUR.focus = null; CUR.corr = -1;
  CUR.seen = decodeSeen(fs.seen);
  enterEnvironment(fs, how);
  if (LAB.medic) LAB.medic.enterFloor(fl); /* (2.6) лечебные припасы и батареи у капсулы — по режиму */
  if (LAB.combat) LAB.combat.loadFoes();
  if (LAB.combat && LAB.combat.fixDrops) LAB.combat.fixDrops(); /* (3.0) добыча на обстановке — рядом, на пол */
  if (LAB.traps) LAB.traps.enterFloor();
  if (LAB.stash) LAB.stash.enterFloor();
  /* (3.7) привязка из записи прежнего мира: этаж построен заново — место и капсула
     прежней планировки не годятся; привязка переходит к капсуле этого этажа */
  var cpx = G.checkpoint;
  if (cpx && cpx.fix && cpx.L === L && cpx.F === F) {
    /* привязаться можно и к криокапсуле пробуждения (wake); капсулы нет — место у входа на этаж */
    var cco = cpx.cap ? findObj("capsule") || findObj("wake") : null, cso = cco || findObj("capsule") || findObj("wake") || findObj("gate_sealed") || findObj("stairs_up") || findObj("elevator");
    var csp = cso ? freeNear(cso) : null;
    if (csp) { cpx.x = csp[0]; cpx.y = csp[1]; }
    cpx.cap = cco ? cco.id : null;
    delete cpx.fix;
  }
  var spot = null, o;
  if (how === "down" || how === "start") { o = findObj("stairs_up") || findObj("wake") || findObj("gate_sealed"); spot = freeNear(o); }
  else if (how === "up") { o = findObj("stairs_down"); spot = freeNear(o); }
  else if (how === "elev") { o = findObj("elevator"); spot = freeNear(o); }
  else if (how === "gatedown") { o = findObj("gate_sealed"); spot = freeNear(o); }
  else if (how === "restart") { o = findObj("capsule") || findObj("wake") || findObj("gate_sealed") || findObj("stairs_up"); spot = freeNear(o); }
  else if (how === "respawn" && G.checkpoint && G.checkpoint.L === L && G.checkpoint.F === F) { spot = [G.checkpoint.x, G.checkpoint.y]; if (!passable(spot[0], spot[1])) { o = findObj("capsule") || findObj("stairs_up") || findObj("gate_sealed") || findObj("elevator"); spot = freeNear(o); } }
  else if (how === "load") { spot = [G.x, G.y]; if (!passable(spot[0], spot[1])) { o = findObj("stairs_up") || findObj("elevator") || findObj("wake") || findObj("gate_sealed"); spot = freeNear(o); } }
  if (!spot) { o = findObj("elevator"); spot = freeNear(o); }
  G.x = spot[0]; G.y = spot[1];
  G.maxF[L] = Math.max(G.maxF[L] || 0, F);
  navStop(); /* навигатор ведёт только по своему этажу */
  if (suffocating()) lowerWeaponForAir();
  if (firstVisit) { if (L > 10 && L <= 100) tutor("seam"); else if (L <= 10 && (how === "down" || how === "gatedown")) tutor("sector"); } /* (после 4.1) ниже Истока — не Шов */
  markSeen();
  A("enterFloor", L, F);
  A("setEvent", game.eventLike(G.event), true);
  if (LAB.Sound && LAB.Sound.updatePositions) LAB.Sound.updatePositions();
  if (LAB.oko) LAB.oko.event("floor", { how: how });
  if (how === "gatedown" && LAB.oko) LAB.oko.event("enter");
  if (!silent) {
    var lev = LAB.LEVELS[L];
    var head = (how === "gatedown" || how === "start") ? "Уровень " + L + ", " + lev.name + ". " + lev.desc + " Этаж " + F + "." : "Уровень " + L + ", этаж " + F + ".";
    /* (2.0) мастерская этажа — с первого прихода: навигатор знает дорогу */
    if (firstVisit && fl.shop && how !== "respawn" && how !== "restart" && how !== "load") head += " На этаже мастерская: навигатор приведёт к станкам.";
    /* (3.6) и химический стол — где он, с номером помещения */
    var chl0 = firstVisit && how !== "respawn" && how !== "restart" && how !== "load" ? fl.objs.filter(function (o) { return o.type === "chemlab"; })[0] : null, rmC = chl0 && chl0.room >= 0 ? fl.rooms[chl0.room] : null;
    if (rmC) head += " Химический стол — " + (rmC.num ? "помещение " + rmC.num + " («" + rmC.name + "»)" : "«" + rmC.name + "»") + ": навигатор знает дорогу.";
    if (how === "respawn") head = (G.checkpoint && G.checkpoint.cap ? "«Эхо» вернуло вас к капсуле восстановления, к которой вы привязаны." : "«Эхо» вернуло вас к началу уровня.") + " Уровень " + L + ", этаж " + F + ".";
    if (how === "restart") head = "«Эхо» вернуло вас к началу уровня: привязки к капсуле на этом уровне не было. Уровень " + L + ", этаж " + F + ".";
    say(head);
    if (G.event !== "norm") sayq(environmentText());
    roomCheck(true);
  } else roomCheck(false, false, true);
  if (LAB.combat) LAB.combat.wake();
  if (Q()) Q().onFloor(silent); /* (3.6) цели поручений на этом этаже */
  UIx("refresh");
  autosave();
}
game.enterFloor = enterFloor;

/* ════════ ОПИСАНИЯ ════════ */
/* (2.5) замеченная ловушка в хранилище слышна в его имени: «Шкафчик, с ловушкой» (plain — без пометки) */
function objName(o, plain) {
  var n = objName0(o);
  if (!plain && n && LAB.stash && LAB.stash.knownTrap && LAB.stash.knownTrap(o)) n += ", с ловушкой";
  if (!plain && n && o.rankLock && G.L > 100) n += ", по допуску"; /* (после 4.1) хранилище по допуску (deep_floor.js) */
  return n;
}
function placedName(o) {
  var name = objName(o);
  return o.wallFrom && !/ на стен(?:е|ах)(?:,|$)/.test(name) ? name + " на стене" : name;
}
function objName0(o) {
  if (!o) return "";
  if (o.type === "terminal") return TERM_N[o.sub] || "Терминал";
  if (o.type === "hq") return "Штаб: " + LAB.FACTIONS[o.faction].n;
  if (o.type === "comp" && LAB.COMPS) return (LAB.COMPS[o.kind] || LAB.COMPS.archive).n;
  if (o.type === "fx" && LAB.FIX && LAB.FIX.T[o.fx]) { var pn = LAB.plants && LAB.plants.nameOf ? LAB.plants.nameOf(o) : null; return pn || LAB.FIX.T[o.fx].n; } /* (после 4.0) растение — по виду */
  if ((o.type === "stairs_down" || o.type === "stairs_up") && LAB.deepStairName && G.L > 100) { var sn = LAB.deepStairName(G.L, o.type === "stairs_down"); if (sn) return sn + (stairBlocked(o) ? ", под завалом" : ""); } /* (после 4.1) лестница комплекса */
  if (o.type === "stairs_down" && stairBlocked(o)) return "Лестница вниз (завалена)";
  if (o.type === "stairs_up" && stairBlocked(o)) return "Лестница вверх (завалена)";
  /* (3.7, нелогичность) настоящий Исток — не реактор; (4.5) на сотом пульт «Истока» уже не финал, а финал на
     самом дне — у пульта Ядра Разлома: имя — как в заголовке окна пульта (reactorMenu) */
  if (o.type === "reactor") {
    var rUsed = G.done || !!(G.cores && G.cores["used" + G.L]);
    var rName = riftRoot() ? "Пульт Ядра Разлома" : trueSource() ? "Пульт «Истока»" : "";
    if (rName) return rName + (rUsed ? " (ключ повёрнут)" : "");
    if (rUsed) return "Пульт реактора (ключ повёрнут)";
  }
  if (o.type === "gate_sealed" && seamBottom()) return G.L === 101 ? "Сомкнувшийся край Разлома" : "Сомкнувшийся край Шва"; /* (3.7, нелогичность) пришли Швом, а не шлюзом */
  return LAB.OBJ[o.type] ? LAB.OBJ[o.type].n : o.type;
}
game.objName = objName;
/* (3.0) Завал на лестнице: разобран — лестница как лестница (rubble.js). */
function stairBlocked(o) { return !!(o && o.blocked) && (!LAB.rubble || LAB.rubble.blocked(o)); }
game.stairBlocked = stairBlocked;
/* (3.7, нелогичность) профессия — в роде жителя: «Певчая Хора Нина Соколова» (LAB.profName, data.js) */
function npcRole(n) { return LAB.i18n.text(LAB.profName ? LAB.profName(n) : n.prof); }
function npcName(n) {
  var name = LAB.residentLocale.displayName(n);
  if (n.robot) return name;
  return LAB.i18n.code() === "zh" ? npcRole(n) + "，" + name : npcRole(n) + " " + name;
}
game.npcName = npcName;

function lockText(d) {
  var lk = d.lock;
  if (!lk) return "дверь без замка";
  if (lk.type === "card") return "картридер, нужен " + LAB.TIERS[lk.tier].n.toLowerCase();
  if (lk.type === "key") return "замок под ключ: " + lk.keyName.replace("Ключ от двери: ", "ключ от помещения «") + (lk.keyName.indexOf("«") < 0 ? "»" : "");
  if (lk.type === "code") return "кодовый замок на четыре цифры";
  /* (3.7, нелогичность) замок, который уже не держит, — так и называется: прежде после подачи питания,
     расчистки и снятия блокировки дверь описывалась по-старому */
  var fsL = CUR && CUR.fs ? CUR.fs : {};
  if (lk.type === "power") return fsL.power ? "силовой замок, питание подано" : "силовой замок, этаж обесточен";
  if (lk.type === "rubble") return fsL.rubble ? "проход расчищен от обломков" : "проход завален обломками";
  if (lk.type === "lockdown") return fsL.lockdown ? "блокировка охраны снята" : "блокировка охраны";
  if (lk.type === "gate") return LAB.isReactorLevel(G.L) ? (riftRoot() ? "гермодверь Ядра Разлома, нужен ключ Ядра Разлома" : trueSource() ? "гермодверь «Истока», нужен ключ настоящего «Истока»" : "гермодверь реактора, нужен ключ доступа к «Истоку»") : "гермодверь шлюза, нужна шлюзовая ключ-карта уровня " + G.L;
  if (lk.type === "riddle") return "голосовой замок с загадкой";
  if (lk.type === "circuit") return "электронный замок: схема реле";
  if (lk.type === "melody") return "звуковой замок: открывается мелодией";
  if (lk.type === "hazard") return "санпропускник горячей камеры: пускает только в защитном костюме";
  if (lk.type === "logic") return "логический замок: " + (LAB.puzzles ? LAB.puzzles.nameOf(lk.kind) : "задача");
  if (lk.type === "rank" && LAB.deepSys) return LAB.deepSys.rankText(lk); /* (после 4.1) дверь с допуском Переклички */
  return "заперто";
}
game.lockText = lockText;

/* Почему дверь не открыть (пусто — можно). */
function okoLockLeft(d) { var fs = CUR.fs, t = fs.okoLock && fs.okoLock[d.id]; return t ? Math.max(0, Math.ceil((t - (fs.okoT || 0)) / 2)) : 0; }
game.okoLockLeft = okoLockLeft;
/* Мелодия замка — своя у каждой двери каждого этажа (номера дверей повторяются от этажа к этажу). */
function melKey(id) { return G.L + "-" + G.F + "-" + id; }
function doorBlock(d) {
  var lk = d.lock, fs = CUR.fs;
  var ol = okoLockLeft(d);
  if (ol > 0 && fs.doors[d.id] !== 2) return "Аварийная блокировка ОКО: ещё " + ol + " " + plural(ol, "секунда", "секунды", "секунд") + ". Замок можно взломать.";
  /* санпропускник проверяет костюм каждый раз, пока дверь закрыта (1.5) */
  if (lk && lk.type === "hazard" && fs.doors[d.id] !== 2) return LAB.zones ? LAB.zones.hazardBlock(d) : "Нужен защитный костюм.";
  if (!lk || fs.doors[d.id] === 1 || fs.doors[d.id] === 2) return "";
  if (lk.type === "secret") return secretFound(d) ? "" : "стена";
  if (lk.type === "card") return G.tier >= lk.tier ? "" : "Нужен " + LAB.TIERS[lk.tier].n.toLowerCase() + ".";
  if (lk.type === "key") return G.keys[lk.key] ? "" : "Нужен ключ: «" + lk.keyName.replace("Ключ от двери: ", "") + "».";
  if (lk.type === "code") return "Нужен код из четырёх цифр.";
  if (lk.type === "power") return fs.power ? "" : "Нет питания. Запустите магнетронную установку этажа.";
  if (lk.type === "rubble") return fs.rubble ? "" : "Проход завален. Расчистить может аннигиляционный импульс позитронной установки.";
  if (lk.type === "lockdown") return fs.lockdown ? "" : "Блокировка охраны. Снимите её на терминале безопасности этажа.";
  if (lk.type === "gate") return (LAB.isReactorLevel(G.L) ? hasCore(G.L) : G.gate[G.L]) ? "" : (LAB.isReactorLevel(G.L) ? (riftRoot() ? "Нужен ключ Ядра Разлома: он у стража этого этажа." : trueSource() ? "Нужен ключ настоящего «Истока»: он у стража этого этажа." : "Нужен ключ доступа к реактору «Исток»: он у стража этого этажа.") : "Нужна шлюзовая ключ-карта уровня " + G.L + ": " + (LAB.LEVELS[G.L].card === "hidden" ? "её спрятали где-то на этом этаже — слушайте маяк ключ-карты." : "её носит страж этого этажа."));
  if (lk.type === "riddle") return (fs.riddleWait && fs.riddleWait[d.id] > (fs.okoT || 0)) ? "Голосовой замок молчит после неверного ответа. Подождите." : "Голосовой замок задаёт загадку.";
  if (lk.type === "circuit") return "Схема реле горит. Погасите её.";
  if (lk.type === "logic") return "Замок ждёт решения задачи: " + (LAB.puzzles ? LAB.puzzles.nameOf(lk.kind) : "головоломка") + ".";
  if (lk.type === "rank") return LAB.deepSys ? LAB.deepSys.rankBlock(lk) : "Заперто.";
  if (lk.type === "melody") return G.melodies[melKey(d.id)] ? "Замок ждёт мелодию. «Эхо» её помнит." : "Замок ждёт мелодию. Её проигрывает радиоприёмник где-то на этом этаже.";
  return "Заперто.";
}
game.doorBlock = doorBlock;
game.doorOpen = doorOpen;
/* (3.7, нелогичность) почему запертая дверь откроется — по её замку: прежде «Пропуск есть» звучало
   и у двери под ключ, и у кодовой, уже открытой */
function openNote(d) {
  var lk = d.lock, fs = CUR.fs;
  if (!lk) return "Можно открыть";
  if (fs.doors[d.id] === 1 || fs.doors[d.id] === 2) return "Замок открыт";
  if (lk.type === "card") return "Пропуск есть";
  if (lk.type === "key") return "Ключ есть";
  if (lk.type === "gate") return LAB.isReactorLevel(G.L) ? "Ключ доступа есть" : "Ключ-карта есть";
  if (lk.type === "power") return "Питание подано";
  if (lk.type === "rubble") return "Проход расчищен";
  if (lk.type === "lockdown") return "Блокировка снята";
  if (lk.type === "secret") return "Тайник вскрыт";
  if (lk.type === "rank") return "Допуск есть";
  return "Можно открыть";
}
/* Ключ «Истока» этого уровня (на 10-м — от стража Ядра, на самом нижнем — свой). */
function hasCore(L) { return !!((G.cores && G.cores[L]) || (L === 10 && G.core)); }
game.hasCore = hasCore;
/* (3.7, нелогичность) На последнем уровне — не реактор, а сам Исток («Ниже — Исток. Не реактор», b5.js):
   зал, пульт, гермодверь, ключ и навигатор называют его так (зал — тип source, world.js). */
function trueSource(L) { L = L || G.L; return (LAB.isFinalLevel(L) || L === 100) && L !== 10 && !(LAB.isRiftRoot && LAB.isRiftRoot(L)); } /* (после 4.1) настоящий Исток — всегда на сотом */
game.trueSource = trueSource;
/* (после 4.1) самое дно — Ядро Разлома, последний уровень последнего глубокого блока: финал там */
function riftRoot(L) { L = L || G.L; return !!(LAB.isRiftRoot && LAB.isRiftRoot(L)); }
game.riftRoot = riftRoot;
/* (3.7, нелогичность) На первом уровне под Ядром приходят не шлюзом, а Швом из-под реактора (descend, seam):
   наверху не створки, а сомкнувшийся край Шва (помещение прибытия — дно Шва, тип seamin, world.js). */
function seamBottom(L) { L = L || G.L; return L > 1 && LAB.isReactorLevel(L - 1) && !LAB.isFinalLevel(L - 1); }
game.seamBottom = seamBottom;

function itemName(it) {
  switch (it.kind) {
    case "ammo": return LAB.AMMO[it.ammo].n + (it.n > 1 ? ", " + it.n + " шт." : "");
    case "item": return LAB.ITEMS[it.item].n + (it.n > 1 ? ", " + it.n + " шт." : "");
    case "credits": return it.n + " " + plural(it.n, "кредит", "кредита", "кредитов");
    case "weapon": return it.w.name;
    case "pass": return LAB.TIERS[it.tier].n;
    case "elevpass": return "Пропуск лифта уровня " + it.L;
    case "gatepass": return it.core ? (riftRoot(it.L || G.L) ? "Ключ Ядра Разлома" : trueSource(it.L || G.L) ? "Ключ настоящего «Истока»" : "Ключ доступа к реактору «Исток»") : "Шлюзовая ключ-карта уровня " + it.L;
    case "armor": return it.a.name + ", защита " + LAB.armorDef(it.a);
    case "frame": return LAB.exo ? LAB.exo.frameName(it.f) : "Экзокаркас";
    case "key": return it.n;
    case "trialtoken": return "Жетон испытания";
    case "note": return "Записка «" + noteText(it).t + "»";
    case "sample": return it.sid >= 2000 ? "Образец глубин" : "Образец «Колыбели» номер " + (it.sid + 1); /* (после 4.1) ниже Истока — образцы глубин */
    case "chip": return "Чип импланта «" + implantDef(it.implant).n + "»";
  }
  return "Вещь";
}
game.itemName = itemName;
/* (3.7, нелогичность) звук подбора и маяк — по виду вещи: прежде всё, что не деталь и не лекарство, звенело
   склянкой стимулятора — хлеб и тушёнка, слиток и медаль, кусачки, капканы, турели, модули оружия, домкрат;
   а обоймы пуль, картечь и газовый баллон звучали зарядкой батареи. Еда — шуршит («food»: atmos.js берёт
   запись бумаги, маяк — автоматов с едой на своей высоте), ценности — звенят монетой, железо (ловушки, мины,
   турели, домкрат, физические заряды) — пластиной, инструменты, модули и средства защиты — деталью,
   жетон погибшего — ключом; живые заряды (иглы, споровые капсулы) — деталью */
var KIND_ORG_AMMO = { k_needle: 1, k_capsule: 1 };
function itemKind(it) {
  if (it.kind === "ammo") return it.ammo === "energy" ? "bat" : it.ammo === "magnetron" ? "mag" : it.ammo === "positron" ? "pos" : KIND_ORG_AMMO[it.ammo] ? "part" : LAB.physAmmo && LAB.physAmmo(it.ammo) ? "plate" : "bat";
  if (it.kind === "item") {
    var k = it.item;
    if (k === "medkit_s" || k === "medkit_l" || /^medkit_|^nanomed$|^bandage|^herb_/.test(k)) return "med";
    if (k === "stim" || k === "antidote" || k === "energy_d") return "stim";
    if (k === "emp" || k === "noise" || k === "c_blast") return "gren";
    if (k === "plate" || k === "repairkit" || k === "wrepair" || k === "fieldkit" || k === "engkit") return "plate"; /* ремкомплекты звенят железом */
    if (LAB.ITEMS[k] && LAB.ITEMS[k].kind === "implant") return "chip";
    if (k === "decoder" || k === "lockpick" || /^pick_/.test(k) || k === "jammer" || k === "sonar" || k === "okokey") return "decoder";
    var dd = LAB.ITEMS[k];
    if (dd && dd.kind === "food") return "food";
    if (dd && (dd.kind === "valuable" || dd.cat === "valuable")) return k === "badge" ? "key" : "cr";
    if (dd && (dd.kind === "trap" || dd.kind === "deploy" || dd.rubble)) return "plate";
    if (dd && (dd.kind === "tool" || dd.kind === "wmodule" || dd.cat === "protect")) return "part";
    if (dd && dd.kind !== "part") return dd.fx && dd.fx.heal ? "med" : dd.kind === "throw" ? "gren" : "stim";
    return "part";
  }
  if (it.kind === "credits") return "cr";
  if (it.kind === "elevpass") return "liftpass";
  if (it.kind === "gatepass") return it.core ? "corekey" : "gatecard";
  return it.kind; /* weapon, armor, pass, key, note, sample, chip */
}
game.itemKind = itemKind;
function implantDef(id) { for (var i = 0; i < LAB.IMPLANTS.length; i++) if (LAB.IMPLANTS[i].id === id) return LAB.IMPLANTS[i]; return LAB.IMPLANTS[0]; }
game.implantDef = implantDef;

/* Колода текстов: записки и почтовые ящики — без повторов, пока колода не
   кончится; порядок тасуется от зерна игры. */
function deckDraw(key, n) {
  G.decks = G.decks || {};
  var d = G.decks[key];
  if (!d || d.n !== n || d.i >= d.order.length) {
    var round = d && d.n === n ? d.round + 1 : 0, order = [];
    for (var i = 0; i < n; i++) order.push(i);
    LAB.Rng(G.seed, "deck:" + key + ":" + round).shuffle(order);
    d = G.decks[key] = { n: n, i: 0, order: order, round: round };
  }
  return d.order[d.i++];
}
function deckLeft(key, n) { var d = G.decks && G.decks[key]; return !d || d.n !== n ? n : d.order.length - d.i; }
game.deckDraw = deckDraw;
game.deckLeft = deckLeft;
/* Записка персонала: своя для уровня или общая для комплекса — из колоды. */
function staffNote(it, h, L, F) {
  L = L || G.L; F = F || G.F;
  var nid = L + "-" + F + "-" + it.id;
  G.noteIdx = G.noteIdx || {};
  var own = (LAB.NOTES_L && LAB.NOTES_L[L]) || [], gl = staffPool(L > 10 ? LAB.blockOf(L) : 0);
  var gk = "note:g" + (L > 10 ? LAB.blockOf(L) : "");
  if (!G.noteIdx[nid]) {
    var useOwn = own.length && deckLeft("note:" + L, own.length) > 0 && (h % 3 !== 0 || deckLeft(gk, gl.length) <= 0);
    G.noteIdx[nid] = useOwn ? ["L", L, deckDraw("note:" + L, own.length)] : ["g", L > 10 ? LAB.blockOf(L) : 0, deckDraw(gk, gl.length)];
  }
  var ref = G.noteIdx[nid];
  var n = ref[0] === "L" ? ((LAB.NOTES_L[ref[1]] || [])[ref[2]]) : staffPool(ref[1])[ref[2]];
  if (!n) n = gl[h % gl.length];
  return { t: n.t, x: n.x, a: n.a || "" };
}
/* Записки персонала: до Ядра — общие для «Ковчега», глубже — свои у блока. */
function staffPool(b) {
  if (b == null) b = G.L > 10 ? LAB.blockOf(G.L) : 0;
  var B = b ? LAB.BLOCKS[b] : null;
  return B && B.staff && B.staff.length ? B.staff : LAB.STAFF_NOTES;
}
function noteText(it, L, F) {
  L = L || G.L; F = F || G.F;
  var h = LAB.hash32(it.id + ":" + L + ":" + F);
  if (it.note === "story") {
    var s = LAB.storyAt ? LAB.storyAt(it.L || L, it.F || F) : LAB.STORY[(it.L || L) + "-" + (it.F || F)]; /* (после 4.1) ниже сотого — вехи и секторы блока */
    if (s) return { t: s.t, x: s.x, a: s.a, story: true };
    return staffNote(it, h, L, F);
  }
  if (it.note === "staff") return staffNote(it, h, L, F);
  if (it.note === "code") return LAB.codeNote(it.code, it.room, h);
  if (it.note === "safe") return LAB.safeNote(it.code, it.room, h);
  if (it.note === "pcpin" && LAB.pinNote) return LAB.pinNote(it.code, it.room, h);
  if (it.note === "cutcode" && LAB.deepSys) return LAB.deepSys.cutNote(it, h); /* (после 4.1) код замка среза */
  if (it.note === "formula" && LAB.chem) return LAB.chem.noteText(it, h); /* (3.0) лабораторный журнал с рецептурой */
  if (it.note === "secret") return LAB.secretNote(it.room, it.side, h);
  if (it.note === "depth" && LAB.depths) return LAB.depths.noteText(it, L, F);
  if (it.note === "agen" && LAB.agen) return LAB.agen.noteText(it); /* записки кабинетов: из частей, с людьми этажа (1.5) */
  if (it.note === "lib" && LAB.library) return LAB.library.noteText(it); /* (3.6) книги, дела, газеты, записи — по ссылке на библиотеку */
  if (it.note === "curio" && LAB.curios) return LAB.curios.noteText(it); /* (5.0) записки глобусов и аквариумов */
  if (it.note === "riddle") { var rd = riddleFor(it.rid, it.L || L); return LAB.riddleNote ? LAB.riddleNote(rd, it.room, h) : { t: "Отгадка", x: "Замок помещения «" + it.room + "»: ответ — «" + rd.a[0] + "»." }; }
  /* (3.7) документы, прежде хранившиеся полным текстом: письма, документы и журналы компьютеров
     (office.js), журналы терминалов (termText), письма почтовых ящиков, служебные записки и
     тайнопись (library.js) — по ссылке; источника нет (данные игры изменились) — null */
  var rk = REF_KIND[it.note];
  if (rk) { try { return rk === "office" ? (LAB.office && LAB.office.noteText ? LAB.office.noteText(it) : null) : rk === "lib" ? (LAB.library && LAB.library.noteText ? LAB.library.noteText(it) : null) : termText(it, L, F); } catch (e) { console.warn(e); return null; } }
  return { t: "Записка", x: "Неразборчиво." };
}
game.noteText = noteText;
var REF_KIND = { pcmail: "office", pcdoc: "office", pclog: "office", term: "term", fxtx: "lib", libmemo: "lib", libhid: "lib" };
/* Записки в записи игры хранятся ссылкой — откуда текст (src), а не самим
   текстом: иначе к глубоким уровням запись разрастается до мегабайт. Текст
   собирается заново по ссылке; (3.7) так же — письма, документы и журналы
   (archiveRef). Полным текстом — только записи прежних версий, которые не
   удалось перевести в ссылку (compactArchive), и документы проверок. */
var noteCache = {};
function noteFull(n) {
  if (n.x != null) return { t: n.t, x: n.x, a: n.a || "" };
  // Hidden writing can become visible after the first visit to the archive.
  var doc = n.src && n.src.note === "lib" && LAB.library && LAB.library.byId(n.src.lib);
  var live = doc && doc.hid;
  if (!live && noteCache[n.id]) return noteCache[n.id];
  var r = n.src ? noteText(n.src, n.L, n.F) : null;
  if (!r) r = { t: n.t || "Записка", x: "Текст не сохранился.", a: n.a || "" };
  if (!r.a) r.a = n.a || "";
  if (!live) noteCache[n.id] = r;
  return r;
}
game.noteFull = noteFull;
/* The display copy is regenerated at read time; raw note text/metadata still
   drives archive links, lock validation, migration and saved references. */
function noteForDisplay(source, level, floor, raw) {
  if (!source || !LAB.clueLocale || LAB.i18n.code() === "ru") return raw;
  var h = LAB.hash32(source.id + ":" + level + ":" + floor);
  return LAB.clueLocale.display(source, h, raw, function () {
    return riddleFor(source.rid, source.L || level);
  });
}
function archivedNoteForDisplay(n, raw) {
  var original = raw || noteFull(n);
  var reading = n.src && LAB.library && LAB.library.readingDisplay && LAB.library.readingDisplay(n.src, original);
  if (reading) return reading;
  if (n.src && n.src.note === "term" && LAB.clueLocale && LAB.i18n.code() !== "ru") {
    var display = termText(n.src, n.L, n.F, LAB.i18n.text);
    if (display) return display;
  }
  return noteForDisplay(n.src, n.L, n.F, original);
}
game.archivedNoteForDisplay = archivedNoteForDisplay;
/* ── АРХИВ ДОКУМЕНТОВ ──
   Всё найденное — записки, письма, документы и журналы компьютеров,
   фрагменты памяти — заносится в архив: название, автор, место, глубина,
   категория. Поиск — по глубине, категории, автору, первой букве. */
var DOC_CATS = ["Личные записи", "Свидетельства", "Технические журналы", "Отчёты безопасности", "Исследовательские заметки", "Протоколы экспериментов", "Приказы", "Служебные записки", "Сообщения о поломках", "Переписка", "Записи переговоров", "Архивы персонала", "Секретные документы", "Противоречащие официальной версии", "Документы", "Журналы терминалов", "Загадки и испытания", "Повреждённые записи", "Фрагменты памяти комплекса", "Записи последовательностей", "Книги", "Документы архива", "Газеты", "Магнитофонные записи", "Дневники", "Микрофильмы", "Музейные таблички", "Лабораторные журналы"];
game.DOC_CATS = DOC_CATS;
function docCat(src, nt) {
  var k = src && src.note, a = String((nt && nt.a) || "").toLowerCase(), dk = src && src.dk;
  if (k === "depth" && nt && nt.cat) return nt.cat;
  if (k === "depth") return { cradle: "Протоколы экспериментов", node: "Записи последовательностей", memory: "Фрагменты памяти комплекса", mirror: "Повреждённые записи" }[dk] || "Документы";
  if (k === "story") return "Свидетельства";
  if (k === "code" || k === "safe") return "Служебные записки";
  if (k === "secret") return "Сообщения о поломках";
  if (k === "riddle") return "Загадки и испытания";
  if (/инженер|техник|механик|энергетик|наладчик|монтаж|смен/.test(a)) return "Технические журналы";
  if (/охран|безопасн|пост|караул|вахт/.test(a)) return "Отчёты безопасности";
  if (/директор|руковод|комендант|начальник|приказ/.test(a)) return "Приказы";
  if (/учён|лаборант|биолог|химик|физик|исследов|научн|профессор|доктор|академик|генетик/.test(a)) return "Исследовательские заметки";
  return "Личные записи";
}
game.docCat = docCat;
/* Записать в архив документ с готовым текстом (письмо, документ компьютера, журнал). */
function archiveAdd(id, t, x, a, cat) {
  if (G.notes[id]) return false;
  G.notes[id] = 1;
  G.noteList.push({ id: id, t: t, x: x, a: a || "", L: G.L, F: G.F, pl: placeName(G.x, G.y), cat: cat || "Документы" });
  return true;
}
game.archiveAdd = archiveAdd;
/* (3.7) Записать в архив документ ссылкой: письма, документы и журналы компьютеров, журналы
   терминалов, письма почтовых ящиков, служебные записки и тайнопись прежде ложились в запись
   полным текстом, и к сотому этажу запись доходила до мегабайта, а потом переставала
   сохраняться. Теперь в записи — откуда документ (src), место и глубина; название, автор,
   текст и категория собираются заново (noteText). Тот же текст уже в архиве (письмо той же
   переписки с другого компьютера, тот же журнал) — второй раз не заносится: «dup», и номер
   документа в прочитанные не идёт — запись не растёт и от повторов. */
function srcKey(s) {
  var k = s && REF_KIND[s.note];
  if (!k) return "";
  try { return k === "office" ? (LAB.office && LAB.office.srcKey ? LAB.office.srcKey(s) : "") : k === "lib" ? (LAB.library && LAB.library.srcKey ? LAB.library.srcKey(s) : "") : termKey(s); } catch (e) { return ""; }
}
function archived(key) {
  if (!key) return null;
  for (var i = 0; i < G.noteList.length; i++) { var n = G.noteList[i]; if (n.src && REF_KIND[n.src.note] && srcKey(n.src) === key) return n; }
  return null;
}
function archiveRef(id, src, code) {
  if (G.notes[id]) return false;
  if (archived(srcKey(src))) return "dup";
  G.notes[id] = 1;
  var e = { id: id, src: src, L: G.L, F: G.F, pl: placeName(G.x, G.y) };
  if (code) e.code = code;
  G.noteList.push(e);
  return true;
}
game.archiveRef = archiveRef;
/* Сведения документа для архива: категория (у старых записей — по виду), место, глубина, кратко. */
function docInfo(n) {
  var nf = noteFull(n), cat = n.cat || nf.cat || (n.id && n.id.indexOf("mail:") === 0 ? "Переписка" : docCat(n.src, nf));
  var dpt = LAB.depths ? LAB.depths.depthOf(n.L || 1) : 0, dname = LAB.depths ? LAB.depths.names[dpt] : "";
  var mm = String(nf.x || "").match(/^[\s\S]*?[.!?…](\s|$)/), first = (mm ? mm[0] : String(nf.x || "")).trim();
  if (first.length > 110) first = first.slice(0, 107).replace(/\s+\S*$/, "") + "…";
  return { t: nf.t || n.t, a: nf.a || n.a || "", x: nf.x || "", cat: cat, depth: dpt, dname: dname, pl: n.pl || "", sum: first };
}
game.docInfo = docInfo;
/* Загадка для замка или панели ОКО: из загадок блока, иначе из общих. */
function riddleFor(rid, L) {
  L = L || G.L;
  var b = LAB.blockOf(L);
  var pool = L <= 10 ? (LAB.RIDDLES_BASE || []) : (LAB.RIDDLES || []).filter(function (r) { return r.b === b; });
  if (!pool.length) pool = LAB.RIDDLES_BASE || [];
  if (!pool.length) pool = LAB.RIDDLES || [];
  return pool[(rid >>> 0) % pool.length] || { q: "Что слышно лучше всего в полной тишине?", a: ["своё сердце", "ветер", "шаги", "море"], hint: "Оно стучит у вас в груди." };
}
game.riddleFor = riddleFor;

function curWeapon() { return G.weapons[G.wi] || G.weapons[0] || null; }
game.curWeapon = curWeapon;
function weaponLine(w) {
  if (!w) return "без оружия";
  var c = w.cond != null && w.cond < 70 ? ", состояние " + Math.round(w.cond) + " из 100" : "";
  if (w.ammo === "none") return w.name + c;
  return w.name + ", заряд " + w.charge + " из " + w.cap + c;
}
game.weaponLine = weaponLine;

/* Защита: надетая броня (с пластинами) и опыт героя. */
function armorValue() {
  var a = Math.round(LAB.armorDef(G.armor) * (LAB.mastery && G.armor ? LAB.mastery.defK(G.armor) : 1)) + Math.floor(G.lvl / 3); /* (после 4.6) брак сборки: слабый шов */
  if (LAB.exo) a += LAB.exo.defBonus(); /* (после 4.6) экзокаркас: накладки и рама */
  /* (2.0) чип кожного панциря и наноброня */
  if (LAB.implants) a += Math.round(LAB.implants.stat("armor")) + (G.st.nanoT > 0 ? G.st.nano || 0 : 0);
  if (G.faction === "sec") a = Math.round(a * 1.15);
  if (LAB.deepSys && G.L > 100) a += LAB.deepSys.defBonus(); /* (после 4.1) прокатный бронемодуль Полигона */
  return a;
}
game.armorValue = armorValue;
/* Какую долю урона этого вида гасит броня. */
function armorRes(t) {
  var r = G.armor ? LAB.ARMORS[G.armor.base].res : null, b = (r && r[t]) || 0, ex = LAB.exo ? LAB.exo.res(t) : 0;
  return ex ? Math.max(b, Math.min(0.9, b + ex)) : b; /* (после 4.6) накладки каркаса — сверх брони, не выше 0,9 */
}
game.armorRes = armorRes;
function armorSpecial(k) { return !!(G.armor && LAB.ARMORS[G.armor.base].special === k); }
game.armorSpecial = armorSpecial;
function armorLine(a) {
  if (!a) return "без брони";
  var d = LAB.ARMORS[a.base], res = [];
  for (var t in d.res) res.push(LAB.ATK_T[t] + " " + Math.round(d.res[t] * 100) + "%");
  var c = LAB.armorCond(a);
  return a.name + ": защита " + LAB.armorDef(a) + (c < 100 ? ", состояние " + Math.round(c) + " из 100" + (c < 50 ? " — держит хуже" : "") : "") + ", пластин " + (a.up || 0) + " из 5" + (res.length ? ", стойкость: " + res.join(", ") : "") + (d.special ? ", особенность: " + LAB.ARMOR_SPECIAL[d.special] : "");
}
game.armorLine = armorLine;
function equipArmor(i) {
  var a = G.armors[i];
  if (!a) return;
  if (G.armor && G.armor.id === a.id) { say("Эта броня уже на вас."); return; }
  if (LAB.combat && LAB.combat.danger()) { say("Переодеваться в бою нельзя."); return; }
  G.armor = a;
  A("play", "armor_on");
  say("Надето: " + armorLine(a) + ".");
  if (LAB.load) LAB.load.after(); /* (после 4.6) надетая весит вполовину, силовая — держит груз */
  UIx("refresh");
  autosaveSoon();
}
game.equipArmor = equipArmor;
function removeArmor() {
  if (!G.armor) { say("Брони на вас нет."); return; }
  G.armor = null;
  A("play", "armor_off");
  say("Броня снята.");
  if (LAB.load) LAB.load.after();
  UIx("refresh");
}
game.removeArmor = removeArmor;
/* (3.5) Что даст разбор — словами, до разбора: в меню брони, оружия и у верстака. */
/* (3.5) Собранное у верстака (a.rcNeed, w.rcNeed) разбирается не богаче рецепта: деталь по
   две и больше — половина, одиночная — через раз. Прежде разбор только что собранного
   давал лом, микросхему и батарею сверх того, что в него вложили. */
function halfRecipe(need) { var sure = {}, maybe = {}; for (var k in need) { if (need[k] > 1) sure[k] = Math.floor(need[k] / 2); else maybe[k] = 1; } return { sure: sure, maybe: maybe }; }
function rollHalf(need) { var h = halfRecipe(need), out = {}, k; for (k in h.sure) out[k] = h.sure[k]; for (k in h.maybe) if (Math.random() < 0.5) out[k] = (out[k] || 0) + 1; return out; }
function maybeText(h) { var m = Object.keys(h.maybe).map(function (k) { return LAB.ITEMS[k] ? LAB.ITEMS[k].n.toLowerCase() : k; }); return m.length ? "; может найтись: " + m.join(", ") : ""; }
function scrapArmorGain(a) {
  var d = LAB.ARMORS[a.base], out = a.rcNeed ? halfRecipe(a.rcNeed).sure : { scrap: 2 + Math.floor(d.def / 3) };
  if (!a.rcNeed && d.depth >= 3) out.ceramic = 1;
  if (!a.rcNeed && d.depth >= 7) out.supercond = 1;
  if (a.up) out.plate = a.up;
  return out;
}
function gainText(parts) { var s = []; for (var k in parts) if (parts[k]) s.push((LAB.ITEMS[k] ? LAB.ITEMS[k].n.toLowerCase() : k) + " " + parts[k]); return s.join(", "); }
function scrapArmorText(a) { return (gainText(scrapArmorGain(a)) || "почти ничего") + (a.rcNeed ? maybeText(halfRecipe(a.rcNeed)) : ""); }
game.scrapArmorText = scrapArmorText;
/* (3.7, нелогичность) Из чего сделано найденное оружие. Есть схема сборки — половина её деталей, как
   у собранного. Нет — по устройству: живое (жало, железа, клешня, копьё улья) и праща — без лома и
   микросхем; механика без питания (стволы на пулях, дроби, иглах и газе, клинки, молоты) — только
   лом; на батареях и зарядах, током и лучом — лом и микросхемы. Прежде праще и хлысту давали
   микросхему, двустволке — аккумуляторную ячейку и сервопривод. */
var SALV_LIVE = { k_sting: 1, k_acidgland: 1, i_omegaclaw: 1, k_hivespear: 1, k_sling: 1 };
var WRC = null;
function weaponRecipe(base) {
  if (!WRC) { WRC = {}; (LAB.RECIPES || []).forEach(function (r) { var o = String(r.out || ""); if (o.indexOf("weapon:") === 0 && !WRC[o.slice(7)]) WRC[o.slice(7)] = r.need; }); }
  return WRC[base] || null;
}
function salvKind(w) { var b = LAB.WEAPONS[w.base] || {}; return SALV_LIVE[w.base] ? "live" : !LAB.physAmmo(w.ammo) || b.dt === "shock" || b.dt === "laser" || w.base === "vibro" ? "elec" : "mech"; }
function salvBase(w) { var r = w.rank || 0, k = salvKind(w); return k === "live" ? {} : k === "mech" ? { scrap: 2 + r } : { scrap: 2 + r, chip: Math.floor((1 + r) / 2) }; }
game.salvKind = salvKind;
function scrapWeaponText(w) {
  var full = w.ammo !== "none" && w.charge > 0 && w.charge >= w.cap / 2 ? ", " + (LAB.AMMO[w.ammo] ? LAB.AMMO[w.ammo].n.toLowerCase() : "заряд") + " 1 — магазин заполнен больше чем наполовину" : "";
  var mods = LAB.workshop && LAB.workshop.used && LAB.workshop.used(w) ? "; модули вернутся в запас" : "";
  var rc = w.rcNeed || weaponRecipe(w.base);
  if (rc) { var hw = halfRecipe(rc); return "около половины деталей " + (w.rcNeed ? "сборки" : "по схеме") + ": " + (gainText(hw.sure) || "почти ничего") + (!w.rcNeed && (w.rank || 0) >= 4 ? ", экспериментальный компонент 1" : "") + maybeText(hw) + full + mods; }
  var b = LAB.WEAPONS[w.base] || {}, may = [], sk = salvKind(w);
  var t = sk === "live" ? "почти ничего: оно живое, деталей в нём нет" : gainText(salvBase(w));
  t += full;
  if (sk === "elec" && !LAB.physAmmo(w.ammo)) may.push("аккумуляторная ячейка");
  if (b.cls === "laser" || b.cls === "blaster") may.push("линза");
  if (b.cls === "kinetic" && sk === "elec") may.push("сервопривод");
  if ((w.rank || 0) >= 4 && sk !== "live") t += ", экспериментальный компонент 1";
  return t + (may.length ? "; может найтись: " + may.join(", ") : "") + mods;
}
game.scrapWeaponText = scrapWeaponText;
function scrapArmor(i) {
  var a = G.armors[i];
  if (!a) return;
  if (G.armor && G.armor.id === a.id) { say("Сначала снимите эту броню."); return; }
  G.armors.splice(i, 1);
  var gain = scrapArmorGain(a);
  if (a.rcNeed) { var hm = rollHalf(a.rcNeed); gain = {}; for (var hk in hm) gain[hk] = hm[hk]; if (a.up) gain.plate = a.up; }
  for (var k in gain) G.inv[k] = (G.inv[k] || 0) + gain[k];
  A("play", "pry");
  say("Разобрано: " + a.name + ". Получено: " + gainText(gain) + ".");
  UIx("refresh");
}
game.scrapArmor = scrapArmor;
/* Вставить бронепластину в надетую броню. */
function installPlate() {
  if (!G.armor) { say("Пластину некуда вставить: наденьте броню."); return false; }
  if ((G.armor.up || 0) >= 5) { say("В этой броне уже пять пластин из пяти — больше не войдёт, пластина осталась в рюкзаке. Её можно вставить в другую броню или разобрать у верстака: " + (LAB.workshop && LAB.workshop.salvText ? LAB.workshop.salvText("plate") : "вернёт часть деталей") + "."); return false; }
  if (!(G.inv.plate > 0)) { say("Бронепластин нет. Их собирают в мастерской из металлолома и керамокомпозита, а пресс выправляет из четырёх кусков металлолома и куска керамокомпозита."); return false; }
  G.inv.plate--; G.armor.up = (G.armor.up || 0) + 1;
  A("play", "pick_plate");
  say("Пластина вставлена: в броне " + G.armor.up + " из 5. Защита " + LAB.armorDef(G.armor) + "." + (G.armor.up >= 5 ? " Больше пластин в эту броню не войдёт." : ""));
  UIx("refresh");
  return true;
}
game.installPlate = installPlate;

/* ════════ ЖУРНАЛ, ВРЕМЯ, ОПЫТ ════════ */
function clock() { var m = Math.floor(G.min % 60), h = Math.floor(G.min / 60) % 24; return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m; }
game.clock = clock;
function journal(t) {
  G.journal.unshift("День " + G.day + ", " + clock() + " — " + t);
  if (G.journal.length > 80) G.journal.pop();
}
game.journal = journal;
function advanceTime(min, asleep) {
  if (!(min > 0)) return;
  var incident = currentIncident();
  var affected = incident ? Math.min(min, Math.max(0, G.eventUntil - G.min)) : 0;
  if (affected > 0) bodyMinutes(affected, asleep, G.event);
  if (affected < min) bodyMinutes(min - affected, asleep);
  G.min += min;
  while (G.min >= 24 * 60) { G.min -= 24 * 60; G.day++; G.eventUntil -= 24 * 60; }
  if (G.min >= G.eventUntil) rollEvent();
  /* доставка заказов с поверхности и облучение в особых зонах (1.5) */
  if (LAB.supply) LAB.supply.tick();
  if (LAB.zones && !asleep) LAB.zones.minutes(min);
  if (Q()) Q().onTime(); /* (3.6) сроки поручений: премия «быстро», срочная помощь */
  if (LAB.plants) LAB.plants.minutes(); /* (после 4.0) действие плода кончилось — сказать и отдать откат */
}
game.advanceTime = advanceTime;

/* (3.6) Когда не до отдыха. Отдых, тренировка и прочие долгие дела пропускают время
   одним махом: рядом враг — отдыха нет, как и прежде; на этаже тревога — тоже, пока ОКО
   прочёсывает этаж и пока каратели идут по следу. Тревогу ОКО снимает само («Тревога
   снята», «Замена — в штатном режиме»), и тогда отдыхать снова можно (просьба игрока:
   «пока есть тревога, отдыхать нельзя; когда ОКО сменило патруль — можно»).
   Возвращает причину словами или null. */
function restBlock() {
  var cb = LAB.combat, lv = LAB.oko && LAB.oko.level ? LAB.oko.level() : 0;
  if (cb && cb.danger && cb.danger()) return "Не до отдыха: рядом опасность.";
  if (lv >= 2 && lv <= 5) return "Не до отдыха: на этаже тревога — подождите, пока ОКО её снимет.";
  if (lv === 6) return "Не до отдыха: ОКО прочёсывает этаж — тревога ещё не снята.";
  if (cb && cb.strikers && cb.strikers().some(function (q) { return !q.ambush; })) return "Не до отдыха: каратели ОКО идут по вашему следу — подождите, пока ОКО их отзовёт.";
  return null;
}
game.restBlock = restBlock;

/* ════════ ТЕЛО ГЕРОЯ ════════
   Сытость падает со временем (каждый шаг — минута), но медленно (1.5,
   просьба игрока: прежде голод приходил за этаж-другой): от полной
   сытости до «проголодались» — полторы тысячи шагов, до голода — больше
   двух тысяч; герой просыпается сытым. Голодному импланты не
   восстанавливают энергию, истощение отнимает здоровье. Бодрость падает
   без сна: уставшему труднее целиться; капсула, кофе и стимуляторы бодрят.
   Токсины копятся от ядов, химии, несвежей еды и стимуляторов и понемногу
   выводятся сами; антидот, сорбент и большая аптечка выводят их сразу:
   при сильной интоксикации подташнивает (точность ниже), при тяжёлой —
   токсины отнимают здоровье. Нейронагрузка растёт от нейростимуляторов и
   имплантов и спадает за секунды: при перегрузке импланты дороже, при
   критической — отключаются, пока нагрузка не спадёт.
   Облучение (1.5) копится в радиоактивных помещениях (zones.js), само
   почти не спадает — его выводят антирадин, раствор «Чистота»,
   наноаптечка, дезактивационный душ и сон в капсуле; при лучевой болезни
   мутит и импланты восстанавливаются медленнее, при тяжёлой — облучение
   отнимает здоровье. */
function body() {
  var b = G.body;
  if (!b) b = G.body = { food: 85, wake: 85, tox: 0, neuro: 0, rad: 0, lv: {} };
  if (!b.lv) b.lv = {};
  if (b.rad == null) b.rad = 0;
  return b;
}
function clampBody(b) {
  b.food = Math.max(0, Math.min(100, b.food)); b.wake = Math.max(0, Math.min(100, b.wake));
  b.tox = Math.max(0, Math.min(100, b.tox)); b.neuro = Math.max(0, Math.min(100, b.neuro));
  b.rad = Math.max(0, Math.min(100, b.rad || 0));
}
/* Ступени: [порог, слово, предупреждение при переходе вниз (к худшему)]. */
var LIGHT_INTOXICATION = 20;
var BODY_STEPS = {
  food: [[80, "сыты"], [50, "сытость в норме"], [25, "проголодались", "Вы проголодались: энергия имплантов восстанавливается медленнее. Поешьте: еда — в автоматах с едой, на кухнях и в столовых."], [10, "голод", "Голод: энергия имплантов почти не восстанавливается."], [1, "сильный голод", "Сильный голод: энергия имплантов не восстанавливается, скоро голод начнёт отнимать здоровье."], [0, "истощение", "Истощение: голод отнимает здоровье. Срочно поешьте."]],
  wake: [[70, "бодры"], [40, "бодрость в норме"], [20, "устали", "Вы устали: руки дрожат, целиться труднее. Отдохните в капсуле восстановления или выпейте кофе."], [5, "сильная усталость", "Сильная усталость: точность заметно ниже. Нужен сон или стимулятор."], [0, "валитесь с ног", "Вы валитесь с ног от усталости."]],
  tox: [[80, "тяжёлая интоксикация", "Тяжёлая интоксикация: токсины отнимают здоровье. Антидот, сорбент или большая аптечка!"], [50, "интоксикация", "Интоксикация: подташнивает, целиться труднее. Антидот или энтеросорбент выведут токсины."], [LIGHT_INTOXICATION, "лёгкая интоксикация"], [0, "токсинов нет"]],
  neuro: [[85, "критическая нейронагрузка", "Нейроперегрузка: импланты отключились, пока нагрузка не спадёт. Поможет нейроблокатор."], [60, "нейроперегрузка", "Нейронагрузка высокая: импланты тратят больше энергии."], [30, "нейронагрузка повышена"], [0, "нейронагрузка в норме"]],
  rad: [[90, "смертельная доза", "Смертельная доза облучения: здоровье тает. Немедленно антирадин или раствор «Чистота» — и прочь из зоны!"], [70, "тяжёлая лучевая болезнь", "Тяжёлая лучевая болезнь: облучение отнимает здоровье. Выведите его: антирадин, раствор «Чистота», дезактивационный душ."], [45, "лучевая болезнь", "Лучевая болезнь: мутит, руки дрожат, импланты восстанавливаются медленнее. Уходите из зоны облучения."], [20, "лёгкое облучение", "Во рту металлический привкус: лёгкое облучение. В зоне излучения долго не стойте."], [0, "облучения нет"]]
};
/* Ступень параметра: для сытости и бодрости — чем выше, тем лучше; для
   токсинов и нейронагрузки — наоборот (ступени идут от худшей). */
function bodyStep(k) {
  var b = body(), v = Math.round(b[k]), arr = BODY_STEPS[k];
  for (var i = 0; i < arr.length; i++) if (v >= arr[i][0]) return i;
  return arr.length - 1;
}
function bodyWord(k) { return BODY_STEPS[k][bodyStep(k)][1]; }
function bodyBad(k) { var i = bodyStep(k); return k === "food" || k === "wake" ? i >= 2 : k === "rad" ? i <= 2 : i <= 1; }
/* Предупредить, если параметр перешёл на ступень хуже. */
function bodyWarn() {
  var b = body();
  ["food", "wake", "tox", "neuro", "rad"].forEach(function (k) {
    var i = bodyStep(k), was = b.lv[k];
    b.lv[k] = i;
    if (was == null || was === i) return;
    var worse = k === "food" || k === "wake" ? i > was : i < was, msg = BODY_STEPS[k][i][2];
    if (worse && msg) { LAB.say(msg, { prio: "event", keep: true }); if (k === "food" && i >= 3) A("play", "stomach_growl"); if ((k === "tox" && i <= 1) || (k === "rad" && i <= 2)) A("play", "cough"); if (k === "wake" && i >= 3) A("play", "yawn"); }
  });
}
game.bodyWarn = bodyWarn;
var starve = 0;
/* Минут (шагов) на единицу сытости: прежде было 9 — голод приходил слишком быстро. */
var HUNGER_MIN = 30;
game.HUNGER_MIN = HUNGER_MIN;
function bodyMinutes(min, asleep, event) {
  var b = body();
  var mk = (1 - (LAB.implants ? LAB.implants.stat("metab") : 0)) * (LAB.dk().body || 1);
  if (asleep) {
    b.food = Math.max(0, b.food - min / HUNGER_MIN * mk * 0.55);
    b.tox = Math.max(0, b.tox - min / 4);
    b.rad = Math.max(0, b.rad - min / 40);
    return;
  }
  b.food -= min / HUNGER_MIN * mk * (event === "heat" ? 1.85 : 1);
  /* выспались в капсуле (восемь часов и больше) — бодрость какое-то время падает вдвое медленнее */
  b.wake -= min / 12 * (G.st.restedMin > 0 ? 0.5 : 1) * mk * (LAB.stats ? LAB.stats.K.wake() : 1) *
    (LAB.load ? LAB.load.wakeK() : 1) * (event === "heat" ? 1.65 : 1);
  if (LAB.stats) LAB.stats.minutes(min, event); /* (после 4.6) регенерация: вне боя здоровье возвращается само */
  if (LAB.load) LAB.load.minutes(); /* (после 4.6) кончилась аренда соседней ячейки — сказать */
  if (G.st.restedMin > 0) G.st.restedMin = Math.max(0, G.st.restedMin - min);
  if (b.tox > 0) b.tox -= min / (b.food >= 50 ? 4 : 6);
  if (b.rad > 0) b.rad -= min / 180; /* радионуклиды выводятся сами очень медленно */
  if (event === "smoke" || event === "airloss") breathe(min, event, b);
  clampBody(b);
  /* истощение: голод отнимает здоровье, но не убивает */
  if (b.food <= 0) { starve += min; while (starve >= 6) { starve -= 6; if (G.hp > 1) { G.hp--; UIx("refresh"); } } } else starve = 0;
  bodyWarn();
}
/* Такт боя (полсекунды; по ходам — ход): нейронагрузка спадает, тяжёлая
   интоксикация отнимает здоровье. */
var bodyTickN = 0;
function bodyTick() {
  var b = body();
  bodyTickN++;
  if (bodyTickN % 4 === 0 && b.neuro > 0) b.neuro = Math.max(0, b.neuro - 1);
  /* (3.7, нелогичность) долг за покой, отданный зеркальному лекарю (medic.js), тает вместе с нагрузкой */
  if (b.nerveN > 0 && b.neuro < b.nerveN) { b.nerveCr = b.neuro > 0 ? Math.round(b.nerveCr * b.neuro / b.nerveN) : 0; b.nerveN = b.neuro > 0 ? b.neuro : 0; }
  if (b.tox >= 80 && bodyTickN % 6 === 0) {
    G.hp -= b.tox >= 100 ? 2 : 1;
    A("play", "poison_tick");
    if (G.hp <= 0) { G.hp = 0; UIx("refresh"); die(); return; }
  }
  /* тяжёлая лучевая болезнь отнимает здоровье, смертельная доза — вдвое быстрее */
  if (b.rad >= 70 && bodyTickN % (b.rad >= 90 ? 4 : 8) === 0) {
    G.hp -= b.rad >= 90 ? 2 : 1;
    A("play", "poison_tick");
    if (G.hp <= 0) { G.hp = 0; UIx("refresh"); die(); return; }
  }
  if (bodyTickN % 4 === 0) bodyWarn();
}
game.bodyTick = bodyTick;
/* Сколько тактов на единицу энергии имплантов (0 — не восстанавливается). */
function enRegen() {
  var b = body();
  if (b.food < 10 || b.neuro >= 85) return 0;
  var k = b.rad >= 45 ? 2 : 1; /* лучевая болезнь: импланты восстанавливаются вдвое медленнее */
  if (LAB.implants) k *= 1 - LAB.implants.stat("recharge"); /* (2.0) чип рекуперации */
  if (b.food < 25) return Math.max(1, Math.round(16 * k));
  if (b.food < 50) return Math.max(1, Math.round(9 * k));
  return Math.max(1, Math.round((b.food >= 80 ? 5 : 6) * k));
}
game.enRegen = enRegen;
/* Насколько хуже точность: усталость, тошнота, нейроперегрузка. */
function aimPenalty() {
  var b = body(), p = 0;
  if (b.wake < 5) p += 0.12; else if (b.wake < 20) p += 0.06;
  if (b.tox >= 80) p += 0.1; else if (b.tox >= 50) p += 0.06;
  if (b.neuro >= 85) p += 0.05;
  if (b.rad >= 70) p += 0.08; else if (b.rad >= 45) p += 0.04;
  /* тренировки на стрельбище и умение «Твёрдая рука» (1.5) */
  var tr = G.train ? Math.min(5, G.train.aimPts || 0) * 0.01 : 0; /* (3.5) ступени тира */
  if (LAB.ach && LAB.ach.has("sharp")) p *= 0.6;
  return p - tr;
}
game.aimPenalty = aimPenalty;
/* Применить к телу: еда, питьё, лекарства. Возвращает фразы итога. */
function bodyApply(d, msg) {
  var b = body(), v;
  /* (3.0) фармаколог второй ступени: стимуляторы без передозировки, токсинов от них вдвое меньше (chem.js, SPECS) */
  var pharm = !!(d.overdose && LAB.chem && LAB.chem.noOverdose());
  if (d.overdose && b.tox >= 70 && !pharm) {
    G.hp = Math.max(1, G.hp - 15); G.st.slow = Math.max(G.st.slow || 0, 6);
    A("play", "heartbeat");
    msg.push("Передозировка: сердце колотится, в глазах темнеет. Минус 15 здоровья, вы замедлены.");
  }
  if (d.shock && b.neuro >= 75) {
    G.hp = Math.max(1, G.hp - 10); G.st.deaf = Math.max(G.st.deaf || 0, 6); b.neuro = 100;
    A("deafen", 3000);
    msg.push("Нейрошок: в ушах звенит, импланты отключились. Минус 10 здоровья.");
  }
  if (d.food) { v = b.food; b.food += d.food; clampBody(b); if (b.food > v) msg.push("Сытость " + Math.round(b.food) + "."); }
  if (d.wake) { v = b.wake; b.wake += d.wake; clampBody(b); if (Math.round(b.wake) !== Math.round(v)) msg.push("Бодрость " + Math.round(b.wake) + "."); }
  if (d.detox && b.tox > 0) { b.tox -= d.detox; clampBody(b); msg.push(b.tox > 0 ? "Токсины " + Math.round(b.tox) + "." : "Токсины выведены."); }
  if (d.tox) {
    /* (3.7) вдохнутое (air) держит фильтр, съеденное и яд в крови — только антитоксин */
    if ((d.air ? G.st.antitox > 0 : G.st.atoxIn > 0) && !d.overdose) msg.push(d.air ? "Фильтр не пропустил пары." : "Антитоксин не дал отраве подействовать.");
    else { b.tox += d.tox * (pharm ? 0.5 : 1) * (1 - (LAB.implants ? LAB.implants.stat("antitox") : 0)) * (LAB.stats ? LAB.stats.K.tox() : 1); clampBody(b); msg.push("Токсины " + Math.round(b.tox) + "."); }
  }
  if (d.neuro) { v = b.neuro; b.neuro += d.neuro > 0 && LAB.stats ? d.neuro * LAB.stats.K.neuro() : d.neuro; clampBody(b); if (d.neuro > 0 && LAB.stats) LAB.stats.neuro(b.neuro - v); if (Math.round(b.neuro) !== Math.round(v)) msg.push("Нейронагрузка " + Math.round(b.neuro) + "."); }
  if (d.stopBleed && G.st.bleed) { G.st.bleed = 0; msg.push("Кровотечение остановлено."); }
  if (d.halfPoison && G.st.poison) { G.st.poison = Math.floor(G.st.poison / 2); msg.push("Яд слабеет."); }
  if (d.undeaf && G.st.deaf) { G.st.deaf = 0; msg.push("Звон в ушах стих."); }
  /* облучение: лекарства выводят (rad меньше нуля), фонящие вещи добавляют; йодид калия — защита на время */
  if (d.rad) {
    v = b.rad; b.rad += d.rad; clampBody(b);
    if (d.rad < 0) msg.push(v > 0 ? (b.rad > 0 ? "Облучение " + Math.round(b.rad) + "." : "Облучение выведено.") : "Облучения не было.");
    else msg.push("Облучение " + Math.round(b.rad) + ".");
  }
  if (d.radBlock) { G.st.radBlock = Math.max(G.st.radBlock || 0, d.radBlock); msg.push("Щитовидная железа защищена: облучение вдвое слабее на " + Math.round(d.radBlock / 120) + " " + plural(Math.round(d.radBlock / 120), "минуту", "минуты", "минут") + "."); }
  bodyWarn();
  return msg;
}
game.bodyApply = bodyApply;
/* Кратко о теле: только то, что требует внимания (для окна состояния и T). */
function bodyAlerts() {
  var out = [];
  ["food", "wake", "tox", "neuro", "rad"].forEach(function (k) { if (bodyBad(k)) out.push(bodyWord(k)); });
  if (G.st.bleed) out.push("кровотечение");
  if (G.st.parasite > 0) out.push("клещ-кровосос");
  return out;
}
game.bodyAlerts = bodyAlerts;
/* Здоровье и всё тело (1.5): три пальца вправо, K на клавиатуре. Сначала здоровье,
   бодрость и сытость, потом остальное. */
function bodyStatus() {
  if (!game.entered) return;
  var b = body(), st = [];
  if (G.st.poison) st.push("отравление"); if (G.st.bleed) st.push("кровотечение"); if (G.st.slow) st.push("замедление"); if (G.st.deaf) st.push("звон в ушах"); if (G.st.antitox) st.push(G.st.atoxIn > 0 ? "антитоксин действует" : "фильтр противогаза действует"); if (G.st.radBlock) st.push("йодид калия защищает");
  if (G.st.trapHeld > 0) st.push("нога в ловушке");
  if (LAB.stash) st = st.concat(LAB.stash.status()); /* (2.5) клещ, метка улья */
  if (LAB.plants) st = st.concat(LAB.plants.states()); /* (после 4.0) прибавки от плодов */
  var hpw = G.hp >= G.hpMax * 0.8 ? "в порядке" : G.hp >= G.hpMax * 0.5 ? "ранены" : G.hp >= G.hpMax * 0.25 ? "тяжело ранены" : "при смерти";
  say("Здоровье " + G.hp + " из " + G.hpMax + ": " + hpw + (G.st.shield ? ", щит " + G.st.shield : "") + ". Бодрость " + Math.round(b.wake) + ": " + bodyWord("wake") + ". Сытость " + Math.round(b.food) + ": " + bodyWord("food") + ". Токсины " + Math.round(b.tox) + ": " + bodyWord("tox") + ". Нейронагрузка " + Math.round(b.neuro) + ": " + bodyWord("neuro") + ". Облучение " + Math.round(b.rad) + ": " + bodyWord("rad") + "." + (LAB.chem && LAB.chem.mut() >= 1 ? " " + LAB.chem.mutLine() : "") + " Энергия имплантов " + G.en + " из " + G.enMax + "." + (G.armor ? " Броня: " + armorWord() + "." : "") + (st.length ? " Состояние: " + st.join(", ") + "." : ""));
}
game.bodyStatus = bodyStatus;
function armorWord() { var a = G.armor; return a ? a.name + ", защита " + LAB.armorDef(a) : ""; }
/* Кредиты (1.5): три пальца влево, B на клавиатуре. */
function creditsStatus() {
  if (!game.entered) return;
  var n = G.credits || 0, cap = LAB.capsule && LAB.capsule.bindPrice ? LAB.capsule.bindPrice(G.L, G.F) : 0;
  say("Кредиты: " + n + "." + (cap ? " Привязка к капсуле восстановления на этом этаже стоит " + cap + " " + plural(cap, "кредит", "кредита", "кредитов") + "." : ""));
}
game.creditsStatus = creditsStatus;
/* Поесть (G на клавиатуре): еда из рюкзака, которая лучше утолит голод. */
function FOODS() { return Object.keys(LAB.ITEMS).filter(function (k) { return LAB.ITEMS[k].kind === "food"; }); }
function eatBest() {
  if (!game.entered) return;
  var b = body(), all = FOODS().filter(function (k) { return G.inv[k] > 0; });
  /* (3.7) суп-концентрат без кипятка не едят (useItem): его — только у чайника, самовара или крана */
  var have = all.filter(function (k) { return LAB.ITEMS[k].hot !== "only"; });
  if (!all.length) { LAB.UI.error(); say("Еды нет. Еду продают автоматы с едой и повара среди выживших; бывает она в ящиках на кухнях и в столовых."); return; }
  if (!have.length) { LAB.UI.error(); say("Из еды — только суп-концентрат: его заливают кипятком у чайника, у самовара или из крана автомата с едой."); return; }
  if (b.food >= 90 && G.en >= G.enMax) { say("Вы сыты: сытость " + Math.round(b.food) + "."); return; }
  var need = 100 - b.food, best = null, bs = -1e9;
  have.forEach(function (k) {
    var d = LAB.ITEMS[k], f = d.hot === "dry" ? Math.round((d.food || 0) / 2) : d.food || 0;
    /* лучше то, что утолит голод почти без остатка; при полной сытости — то, что даёт энергию;
       сухую лапшу — в последнюю очередь: в кипятке она сытнее */
    var sc = need > 8 ? -Math.abs(need - f) + (d.stale ? -6 : 0) + (d.hot === "dry" ? -4 : 0) : (d.en || 0) - f;
    if (sc > bs) { bs = sc; best = k; }
  });
  useItem(best);
}
game.eatBest = eatBest;
/* Звук еды: обёртка, хруст, жевание, банка, таблетки. */
function eatSound(kind) {
  if (kind === "wrap") { A("play", "food_wrapper"); setTimeout(function () { A("play", "eat_crunch"); }, 650); }
  else if (kind === "crunch") A("play", "eat_crunch");
  else if (kind === "can") { A("play", "can_open"); setTimeout(function () { A("play", "eat_chew"); }, 700); }
  else if (kind === "pills") A("play", "pills_rattle");
  else if (kind === "gulp" || kind === "sip") A("play", kind === "gulp" ? "drink_gulp" : "drink_sip");
  else A("play", "eat_chew");
}
game.eatSound = eatSound;
function eventList() { var b = LAB.blockOf(G.L); return LAB.EVENTS.concat(G.L > 10 && LAB.EVENTS_B[b] ? LAB.EVENTS_B[b] : []); }
function currentIncident() { return LAB.EVENTS.find(function (e) { return e.id === G.event && e.minutes; }); }
var RESERVE_EVENTS = { reboot: "power", smoke: "air", airloss: "air" }, RESERVE_DURATION = 0.6;
function incidentReserve(id) {
  return CUR.fs && CUR.fs.reserve && !!CUR.fs.reserve[RESERVE_EVENTS[id]];
}
game.installReserve = function (kind) {
  if (!CUR.fs || (kind !== "power" && kind !== "air")) return false;
  var reserve = CUR.fs.reserve || (CUR.fs.reserve = {});
  if (reserve[kind]) return false;
  reserve[kind] = true;
  if (RESERVE_EVENTS[G.event] === kind && G.eventUntil > G.min) G.eventUntil = G.min + Math.ceil((G.eventUntil - G.min) * RESERVE_DURATION);
  return true;
};
function enterEnvironment(fs, how) {
  if (game.loading || how === "load" || how === "start") {
    if (!G.event) G.event = "norm";
    if (!Number.isFinite(G.eventUntil)) G.eventUntil = G.min + 45;
    return;
  }
  var state = fs.environment;
  if (state && state.until > G.day * 1440 + G.min) {
    G.event = state.id;
    G.eventUntil = state.until - G.day * 1440;
  } else {
    G.event = "norm";
    G.eventUntil = G.min + 24 + LAB.hash32(G.seed + ":environment:" + CUR.key) % 21;
  }
}
var GRID_OBJECTS = { elevator: 1, terminal: 1, okoterm: 1, pc: 1, comp: 1, radio: 1, supply: 1,
  vending: 1, medvend: 1, medst: 1, coffee: 1, drinks: 1, snacks: 1, charger: 1, chemlab: 1,
  implantlab: 1, magnetron: 1, positron: 1, powergrid: 1, incubator: 1, mirrorterm: 1, syncgate: 1 };
var GRID_FIXTURES = { lamp: 1, redlamp: 1, vent: 1, hood: 1, stove: 1, screens: 1, monitors: 1, copier: 1,
  speaker: 1, intercom: 1, xray: 1, lightbox: 1, projector: 1, testbooth: 1, fridge: 1, coldroom: 1, washer: 1 };
var GRID_NOTICE = "Питание этажа восстанавливается. Прибор временно отключён.";
game.gridOffline = function () { return G.event === "reboot"; };
game.gridNotice = GRID_NOTICE;
function gridDevice(o) { return !!(o.type === "fx" ? GRID_FIXTURES[o.fx] : GRID_OBJECTS[o.type]); }
var LIMITED_HEARING = 4;
var HEARING_HAZARDS = { dark: 1, surge: 1, steam: 1, quake: 1, reboot: 1, smoke: 1, cold: 1, heat: 1, airloss: 1 };
game.hearingRange = function () {
  if (G.st.poison > 0 || Math.round(body().tox) >= LIGHT_INTOXICATION) return LIMITED_HEARING;
  var id = G.event;
  if (!id || id === "norm") return Infinity;
  if (HEARING_HAZARDS[id]) return LIMITED_HEARING;
  var events = G.L > 10 && LAB.EVENTS_B[LAB.blockOf(G.L)];
  return events && events.some(function (e) { return e.id === id && HEARING_HAZARDS[e.like]; }) ? LIMITED_HEARING : Infinity;
};
game.canHear = function (x, y) { return Math.abs(x - G.x) + Math.abs(y - G.y) <= game.hearingRange(); };
function hearingText() {
  return game.hearingRange() === LIMITED_HEARING ? "Звуки предметов слышны в пределах четырёх шагов." : "";
}
game.coldFactor = function () { return G.event === "cold" && !armorSpecial("frost") ? 1.55 : 1; };
var AIR_MINUTES = 12;
function airGear() {
  if (!G.airGear) G.airGear = { on: false, oxygen: 0 };
  if (!(G.inv.airmask > 0)) G.airGear.on = false;
  if (!Number.isFinite(G.airGear.oxygen) || G.airGear.oxygen < 0) G.airGear.oxygen = 0;
  return G.airGear;
}
function breathingGear() {
  var air = airGear();
  return air.on && (air.oxygen > 0 || G.inv.oxygen_tank > 0);
}
game.breathingGear = breathingGear;
function suffocating() { return G.event === "airloss" && !breathingGear(); }
function lowerWeaponForAir() {
  if (!G.drawn) return;
  G.drawn = false;
  if (LAB.combat) LAB.combat.stopFire();
  A("play", "w_holster");
  sayq("Вы опустили оружие, чтобы отдышаться.");
}
function weaponAirOk() {
  if (!suffocating()) return true;
  lowerWeaponForAir();
  sayOnce("airweapon", "Вы задыхаетесь и не можете пользоваться оружием. Наденьте маску с кислородом или выйдите с этажа.", 4000);
  return false;
}
game.weaponAirOk = weaponAirOk;
function airText() {
  var air = airGear();
  return "Маска " + (air.on ? "надета" : "снята") + ". Кислорода в баллоне на " +
    Math.ceil(air.oxygen) + " мин. Запасных баллонов " + (G.inv.oxygen_tank || 0) + ".";
}
function connectAir(air) {
  if (!air.on || air.oxygen > 0 || !(G.inv.oxygen_tank > 0)) return false;
  G.inv.oxygen_tank--;
  air.oxygen = AIR_MINUTES;
  return true;
}
function useAirGear(id) {
  var air = airGear();
  if (id === "airmask") {
    air.on = !air.on;
    if (air.on && (G.event === "airloss" || G.event === "smoke")) connectAir(air);
  } else if (!air.on) { say("Сначала наденьте дыхательную маску."); return false; }
  else if (!connectAir(air)) { say(airText()); return false; }
  say(airText());
  if (suffocating()) lowerWeaponForAir();
  UIx("refresh");
  autosaveSoon();
  return true;
}
function breathe(min, event, b) {
  if (event === "smoke" && G.st.antitox > 0) return;
  var air = airGear(), connected = false;
  while (air.on && min > 0) {
    if (!(air.oxygen > 0)) {
      if (!connectAir(air)) break;
      connected = true;
    }
    var used = Math.min(min, air.oxygen);
    air.oxygen -= used;
    min -= used;
  }
  if (connected) sayq("Подключён кислородный баллон. " + airText());
  if (event === "smoke") {
    if (min > 0) b.tox += min * (armorSpecial("antitox") ? 0.8 : 2.1);
    return;
  }
  if (!suffocating()) { air.shortfall = 0; return; }
  lowerWeaponForAir();
  if (!(min > 0)) return;
  b.wake -= min * 0.75;
  var damage = (air.shortfall || 0) + min * 2;
  var lost = Math.min(Math.floor(damage), Math.max(0, G.hp - 1));
  air.shortfall = damage % 1;
  if (lost) {
    G.hp -= lost;
    G.lastHurt = Date.now();
    A("hurt", "air", lost);
    UIx("refresh");
  }
  sayOnce("lowair", "Вы задыхаетесь. Наденьте дыхательную маску с баллоном или покиньте этаж.", 14000);
}
function environmentText() {
  var ev = eventList().find(function (e) { return e.id === G.event; });
  if (!ev) return "";
  var t = ev.n + ".";
  if (ev.minutes) t += " До конца примерно " + Math.max(0, Math.ceil(G.eventUntil - G.min)) + " мин. " + ev.desc;
  if (incidentReserve(G.event)) t += " Резервный контур сокращает длительность сбоя.";
  if (G.event === "airloss" || G.event === "smoke" || G.airGear) t += " " + airText();
  var hearing = hearingText();
  if (hearing) t += " " + hearing;
  return t;
}
game.environmentText = environmentText;
function environmentMenu() {
  function rows() {
    var items = [{ label: environmentText(), info: true, fn: function () { say(environmentText()); } }];
    if (G.inv.airmask > 0) items.push({ label: airGear().on ? "Снять дыхательную маску" : "Надеть дыхательную маску",
      keep: true, fn: function () { useAirGear("airmask"); } });
    if (G.inv.oxygen_tank > 0) items.push({ label: "Подключить кислородный баллон", keep: true, fn: function () { useAirGear("oxygen_tank"); } });
    if (currentIncident()) items.push({ label: "Подождать до 5 минут комплекса", keep: true, fn: function () {
      var blocked = restBlock();
      if (blocked) { say(blocked); return; }
      advanceTime(Math.min(5, Math.max(0.01, G.eventUntil - G.min)));
      turns(2, "wait");
      autosaveSoon();
    } });
    return items.concat({ label: "Назад", close: true });
  }
  UIx("menu", "Обстановка этажа", rows(), { keep: true, rebuild: rows });
}
game.environmentMenu = environmentMenu;
game.eventLike = function (id) { var e = eventList().filter(function (q) { return q.id === id; })[0]; return e ? (e.like || e.id) : id; };
function rollEvent() {
  var depth = LAB.depth(G.L, G.F), list = eventList(), w = {};
  list.forEach(function (e) { if (!e.after || depth >= e.after) w[e.id] = e.w; });
  /* Между авариями есть время для лечения и пополнения запасов. */
  if (currentIncident()) w = { norm: 1 };
  var tot = 0, k; for (k in w) tot += w[k];
  var x = Math.random() * tot, pick = "norm";
  for (k in w) { x -= w[k]; if (x < 0) { pick = k; break; } }
  var ev = list.find(function (e) { return e.id === pick; });
  var span = ev && ev.minutes;
  var length = span ? span[0] + Math.floor(Math.random() * (span[1] - span[0] + 1)) : 40 + Math.floor(Math.random() * 90);
  G.eventUntil = G.min + (incidentReserve(pick) ? Math.ceil(length * RESERVE_DURATION) : length);
  if (pick === G.event) return;
  G.event = pick;
  if (pick === "airloss" && suffocating()) lowerWeaponForAir();
  if (pick === "reboot" && LAB.kitchen) LAB.kitchen.powerLost();
  if (LAB.Sound && LAB.Sound.updatePositions) LAB.Sound.updatePositions();
  A("setEvent", ev && ev.like ? ev.like : pick);
  if (pick !== "norm" && ev) {
    LAB.sub("⚠️ " + ev.n);
    sayq(["Обстановка: " + ev.n.toLowerCase() + ".", ev.desc, hearingText()].filter(Boolean).join(" "));
  }
  else sayq("Обстановка: штатный режим.");
}
function gainXP(n, why) {
  if (!n) return;
  G.xp += n;
  if (LAB.drone && n > 0) LAB.drone.onXP(n); /* (после 4.6) дрон-спутник растёт вместе с героем */
  var lv = false, lvTail = "", ptsBefore = LAB.stats && LAB.stats.S().pts || 0;
  while (G.xp >= LAB.xpNeed(G.lvl)) {
    G.xp -= LAB.xpNeed(G.lvl); G.lvl++; lv = true;
    /* (после 4.6) здоровья с уровнем — пять, ещё по пять даёт каждая единица телосложения (stats.js);
       характеристики не растут сами — уровень даёт очки, игрок вкладывает их в окне «Характеристики» */
    G.hpMax += 5; G.hp = G.hpMax; G.enMax += G.enMax < 240 ? 3 : 1; G.en = G.enMax;
    lvTail = LAB.stats ? LAB.stats.onLevel() : "";
  }
  if (lv) {
    var ptsGained = LAB.stats && LAB.stats.S().pts - ptsBefore || 0;
    if (ptsGained && !/^ Очко характеристик/.test(lvTail)) lvTail = " Свободных очков характеристик теперь " + LAB.stats.S().pts + "." + lvTail;
    LAB.UI.fanfare(); LAB.vib([60, 80, 60]);
    /* (3.7) keep: следующий жест игрока очищает очередь речи (engine.js, userAct) — важное
       сообщение не теряется, а звучит, когда игрок замрёт */
    say("Новый уровень героя: " + G.lvl + ". Здоровье и энергия выросли." + lvTail, { interrupt: false, keep: true });
    journal("Уровень героя " + G.lvl + ".");
  }
  UIx("refresh");
}
game.gainXP = gainXP;

/* ════════ ВЕЩИ ════════ */
function giveItem(it, quiet) {
  var phrase = itemName(it), extra = "";
  if (LAB.deepSys) LAB.deepSys.got(it); /* (после 4.1) нормы смены и испытание «найти» */
  switch (it.kind) {
    case "trialtoken": break; /* жетон испытания: сдаётся стенду сразу */
    case "ammo": G.ammo[it.ammo] = (G.ammo[it.ammo] || 0) + (it.n || 1); break;
    case "frame": G.frames = G.frames || []; G.frames.push(it.f); break; /* (после 4.6) выброшенный каркас — обратно */
    case "item":
      G.inv[it.item] = (G.inv[it.item] || 0) + (it.n || 1);
      /* (3.7, нелогичность) выброшенное своё собранное (dropItem) и подобранное — снова собранное: иначе
         «собрать — бросить — поднять» снимало потолок скупки собранного (supply.js, craftN) */
      if (it.crafted) { G.craftN = G.craftN || {}; G.craftN[it.item] = (G.craftN[it.item] || 0) + Math.min(it.crafted, it.n || 1); }
      if (it.item === "plate" && !G.tut.plate && hintsOn()) { G.tut.plate = 1; extra = " Пластину вставляют в надетую броню: инвентарь, раздел «Броня»."; }
      /* (после 4.6) инженерные находки: подсказка один раз */
      if (it.item === "kv_ctrl" && !G.tut.kvCtrl && hintsOn()) { G.tut.kvCtrl = 1; extra = " Из блока управления у верстака собирают дрона-спутника: «Инженерное дело»."; }
      if ((it.item === "kv_ncore" || it.item === "kv_bcore") && !G.tut.kvCore && hintsOn()) { G.tut.kvCore = 1; extra = " Ядро вживляют в оружие у стенда опытной серии: «Инженерное дело» у верстака."; }
      break;
    case "armor":
      G.armors.push(it.a);
      if (!G.armor) { G.armor = it.a; extra = " Надето сразу. Защита " + LAB.armorDef(it.a) + "."; }
      else {
        var cur = LAB.armorDef(G.armor), nw = LAB.armorDef(it.a);
        extra = " Защита " + nw + (nw > cur ? ", выше надетой (" + cur + ")" : nw < cur ? ", ниже надетой (" + cur + ")" : ", как у надетой") + ". Надеть — инвентарь, раздел «Броня».";
      }
      break;
    case "credits": if (LAB.implants && LAB.implants.stat("loot")) { it.n = Math.round(it.n * (1 + LAB.implants.stat("loot"))); phrase = itemName(it); } G.credits += it.n; break; /* (2.0) чип старателя: и в словах — сколько на деле */
    case "weapon":
      LAB.fixCap(it.w); /* (2.2) оружие из прежней записи — с новой ёмкостью */
      var upgFix = LAB.workshop && LAB.workshop.fixUpg ? LAB.workshop.fixUpg(it.w, G.inv) : ""; /* (3.7) батареи с него — в рюкзак */
      G.weapons.push(it.w);
      if (LAB.oko && LAB.oko.react) later(function () { LAB.oko.react("weapon"); }, 2500);
      if (!G.tut.weapon && hintsOn()) { G.tut.weapon = 1; extra = LAB.K(" Сменить оружие — " + LAB.gw("nextW", "двойное касание двумя пальцами") + ". Вынуть — " + LAB.gw("draw", "касание тремя пальцами") + "."," Выбрать оружие — Q и E или цифры от 1 до 9. Достать — R."); }
      if (upgFix) extra += " " + upgFix;
      break;
    case "pass":
      if (it.tier > G.tier) { G.tier = it.tier; extra = " Теперь открываются двери с картридером " + LAB.TIERS[it.tier].short + (it.tier > 1 ? " и ниже." : "."); }
      break;
    case "elevpass": G.elev[it.L] = true; extra = " Лифт уровня " + it.L + " теперь ваш."; break;
    case "gatepass": if (it.core) { G.cores = G.cores || {}; G.cores[it.L || G.L] = true; if ((it.L || G.L) === 10) G.core = true; } else G.gate[it.L] = true; extra = it.core ? (riftRoot(it.L || G.L) ? " Гермодверь Ядра Разлома откроется." : trueSource(it.L || G.L) ? " Гермодверь «Истока» откроется." : " Гермодверь реактора «Исток» откроется.") : " Гермошлюз на уровень ниже теперь откроется. Помните: назад пути не будет."; break;
    case "key": G.keys[it.key] = it.n; break;
    case "note": {
      var nt = noteText(it), nid = G.L + "-" + G.F + "-" + it.id;
      if (!G.notes[nid]) {
        G.notes[nid] = 1;
        /* ссылка на текст — само описание записки (без места на полу): по нему текст собирается заново */
        var src = JSON.parse(JSON.stringify(it)); delete src.x; delete src.y; delete src.kind;
        var dcat = docCat(src, nt);
        /* (3.7) название, автор и категория собираются по ссылке (noteFull, docInfo) — в записи их не хранить */
        G.noteList.push({ id: nid, src: src, L: G.L, F: G.F, code: it.note === "safe" || it.note === "pcpin" || it.note === "code" ? it.code : undefined, pl: placeName(G.x, G.y) });
        G.stats.notes++; gainXP(4);
        if (LAB.ach) LAB.ach.ev("note", 1);
        if (LAB.workshop) LAB.workshop.fromDoc(nid, dcat);
        if (LAB.chem) LAB.chem.fromNote(it); /* (3.0) рецептура из лабораторного журнала */
        /* записок из кабинетов — тысячи: в архиве хранятся последние шестьсот, чтобы запись игры не разрасталась */
        if (it.note === "agen") {
          var agn = 0; for (var qi = G.noteList.length - 1; qi >= 0; qi--) if (G.noteList[qi].src && G.noteList[qi].src.note === "agen" && ++agn > 600) G.noteList.splice(qi, 1);
        }
      }
      if (it.code) G.codes[it.code] = it.room;
      break;
    }
    case "sample":
      if (!G.samples[it.sid]) { G.samples[it.sid] = 1; G.enMax += 2; G.en = Math.min(G.enMax, G.en + 10); gainXP(20); extra = " Собрано образцов: " + Object.keys(G.samples).length + ". Энергия имплантов выросла."; if (LAB.oko) LAB.oko.event("sample"); }
      break;
    case "chip":
      /* (2.0) вживляется сам, если есть место; иначе — в рюкзак */
      if (LAB.implants) extra = LAB.implants.pickup(it.implant);
      else if (G.implants.indexOf(it.implant) < 0) G.implants.push(it.implant);
      break;
  }
  if (!quiet) { A("pickup", itemKind(it)); if (it.kind !== "note") tutor("pickup"); }
  /* (после 4.6) груз: ступень сменилась — сказать после слов о находке (load.js) */
  if (LAB.load) setTimeout(function () { LAB.safe(function () { LAB.load.after(); }); }, 0);
  return phrase + (/[.!?…]$/.test(phrase) ? "" : ".") + extra;
}
game.giveItem = giveItem;

/* Подобрать всё на клетке героя — сразу, без касаний. */
function autoPickup() {
  var here = itemsAt(G.x, G.y);
  if (!here.length) return;
  var parts = [], notes = [], refused = [];
  here.forEach(function (it) {
    /* (после 4.6) груз: то, с чем не сдвинуться, остаётся на полу (load.js) */
    var wt = LAB.load ? LAB.load.floorWt(it) : 0;
    if (wt > 0 && !LAB.load.canTake(wt)) { refused.push({ it: it, w: wt }); return; }
    CUR.fs.taken[it.id] = 1;
    parts.push(giveItem(it));
    if (it.kind === "note") notes.push(it);
    if (it.kind === "weapon" && !G.tut.wpnPick) G.tut.wpnPick = 1;
  });
  if (refused.length) { A("play", LAB.SND && LAB.SND.pack_heavy ? "pack_heavy" : "ui_error"); say(LAB.load.refuseText(refused[0].it, refused[0].w) + (refused.length > 1 ? " Тяжёлого на полу ещё: " + (refused.length - 1) + "." : "") + " Сбросьте лишнее или оставьте его в ячейке хранения у капсулы и верстака.", { interrupt: false }); }
  if (!parts.length) return;
  say("Подобрано: " + parts.join(" "), { interrupt: false });
  LAB.vib(15);
  /* Записка открывается окном: мир ждёт, текст дочитывается до конца. */
  if (notes.length && S.autoRead && !(LAB.combat && LAB.combat.danger())) {
    var nt = noteForDisplay(notes[0], G.L, G.F, noteText(notes[0]));
    var tr = LAB.i18n.text;
    UIx("note", "«" + tr(nt.t) + "»", (nt.a ? tr(nt.a) + ". " : "") + tr(nt.x) + (notes.length > 1 ? " " + tr("Остальные записки — в инвентаре, «Архив документов».") : ""), null, { queue: true });
  } else if (notes.length) sayq("Прочитать записку — инвентарь, «Архив документов».");
  checkQuests();
  UIx("refresh");
  autosaveSoon();
}
game.autoPickup = autoPickup;

/* ════════ ДВИЖЕНИЕ ════════
   Шаг — без слов: куда идёте, вы и так знаете. Слышно шаги по полу уровня,
   удар о стену (металл), скрип двери. Речь — только когда есть что сказать:
   дверь заперта, впереди враг, рядом предмет. */
/* (после 4.6) подсказки «Двойное касание — …» называют жест, на котором действие сейчас (gestures.js) */
function dtapW() { return ucf(LAB.gw("interact", "двойное касание")); }
var lastMove = 0, pendingStep = null;
game.lastMoveAt = function () { return lastMove; };
function tryMove(dir, run) {
  if (!game.entered || game.paused || G.done) return false;
  if (LAB.ui && LAB.ui.layer()) return false;
  var now = Date.now();
  /* (после 4.6) груз: неподъёмный — ни шагу; перегруз — шаг реже (load.js) */
  if (LAB.load && !LAB.load.canMove()) return false;
  var minGap = run ? Math.round(180 * (LAB.exo ? LAB.exo.runGapK() : 1) * (LAB.load ? LAB.load.gapK() : 1)) : (LAB.load ? LAB.load.stepGap() : 0); /* (после 4.6) приводы ног каркаса */
  if (G.st.slow > 0) minGap = Math.max(minGap, 420);
  if (game.coldFactor() > 1) minGap = Math.round(Math.max(minGap, run ? 180 : 300) * game.coldFactor());
  if (now - lastMove < minGap) {
    /* (после 4.6) перегруз: шаг реже, но свайп не пропадает молча — один шаг ждёт своей очереди
       (иначе незрячий игрок сбивается со счёта шагов) */
    if (!run && !pendingStep && (game.coldFactor() > 1 || (LAB.load && LAB.load.stepGap() > 0))) pendingStep = setTimeout(function () { pendingStep = null; tryMove(dir, false); }, minGap - (now - lastMove) + 5);
    return false;
  }
  if (G.st.web > 0) { A("play", "web_stuck"); sayq("Вы в паутине. Рвёте её..."); G.st.web = Math.max(0, G.st.web - 1); return false; }
  /* (1.5) ловушка держит: каждый рывок ослабляет её хватку */
  if (G.st.trapHeld > 0) { A("play", "web_stuck"); G.st.trapHeld = Math.max(0, G.st.trapHeld - 2); if (G.st.trapHeld) sayOnce("trapheld", "Ловушка держит. Вырываетесь...", 1500); else sayq("Вы вырвались."); return false; }
  var d = DIRS[dir]; if (!d) return false;
  if (G.stair) return stairStep(dir, run);
  G.face = dir;
  var nx = G.x + d[0], ny = G.y + d[1];
  var tt = cellType(nx, ny);
  /* (1.5) ходьба с удержанием останавливается перед известной ловушкой; отдельный шаг — наступаете */
  if (run && LAB.traps) { var kt = LAB.traps.knownAt(nx, ny); if (kt) { LAB.say("Стоп: впереди " + LAB.traps.nameOf(kt) + ". Шагните отдельно, если хотите на неё наступить.", { prio: "urgent" }); return false; } }
  var f = foeAt(nx, ny);
  if (LAB.fogTrace && LAB.fogTrace.owned(f)) {
    LAB.fogTrace.sfx("fold"); sayOnce("turretPass",LAB.fogTrace.tr("pass"),1600); f=null;
  }
  /* ящик-ловушка раскрывается, если в него упереться */
  if (f && f.disguised && LAB.combat.unmask) { LAB.combat.unmask(f); return false; }
  /* спокойная машина (перепрошитая, ваша, уборщик) уступает дорогу: меняетесь местами */
  if (f && (f.calm || f.ally || f.neutral) && !(f.beh && f.beh.indexOf("stationary") >= 0)) { f.x = G.x; f.y = G.y; f.room = CUR.fl.room[idx(G.x, G.y)]; f = null; }
  if (f) { bumpFocus({ type: "foe", ref: f, dir: dir }); A("bump"); sayOnce("foe" + f.id, f.name + " вплотную! " + LAB.K("Выньте оружие — " + LAB.gw("draw", "касание тремя пальцами") + ".", "Достаньте оружие — R, бейте стрелками.")); return false; }
  if (tt === T.WALL) {
    var sd = hiddenSecretAt(nx, ny);
    A("bumpWall", dir); LAB.vib(25);
    if (sd) { bumpFocus({ type: "secret", ref: sd, dir: dir }); sayOnce("wall" + nx + "," + ny, "Из щели у пола тянет сквозняком. " + LAB.K(dtapW() + " — простучать стену.", "Enter — простучать стену.")); }
    else {
      var fixture = objAt(nx, ny);
      if (fixture && fixture.wallFrom && touchesObject(fixture, G.x, G.y)) {
        bumpFocus({ type: "obj", ref: fixture, dir: dir });
        sayOnce("wallfixture" + fixture.id, placedName(fixture) + ". " +
          LAB.K(dtapW() + " — осмотреть.", "Enter — осмотреть."));
      } else wallDoorHint(dir, nx, ny);
    }
    return false;
  }
  if (tt === T.DOOR) {
    var door = CUR.fl.doorAt[idx(nx, ny)];
    if (door.lock && door.lock.type === "secret" && !secretFound(door)) {
      /* изнутри тайного хода потайная дверь видна: это выход */
      if (cellType(G.x, G.y) === T.CORR && LAB.corrOf(CUR.fl, G.x, G.y) && LAB.corrOf(CUR.fl, G.x, G.y).id === door.corr) {
        CUR.fs.secrets[door.id] = 1; A("play", "secret_open"); bumpFocus({ type: "door", ref: door, dir: dir });
        sayOnce("inner" + door.id, "Изнутри видна потайная дверь — выход из тайного хода. " + LAB.K(dtapW() + " — открыть.", "Enter — открыть."));
        return false;
      }
      A("bumpWall", dir); LAB.vib(25); bumpFocus({ type: "secret", ref: door, dir: dir }); sayOnce("wall" + nx + "," + ny, "Из щели у пола тянет сквозняком. " + LAB.K(dtapW() + " — простучать стену.", "Enter — простучать стену.")); return false;
    }
    if (!doorOpen(door)) {
      var why = doorBlock(door);
      bumpFocus({ type: "door", ref: door, dir: dir });
      if (!door.lock && S.autoDoors) { openDoor(door, true); }
      else {
        A("play", door.lock ? "door_locked" : "door_knock");
        var txt, sg = doorSign(door);
        if (!door.lock) txt = "Закрытая дверь." + sg + " " + LAB.K(dtapW() + " — открыть.", "Enter — открыть.");
        else txt = "Дверь: " + lockText(door) + "." + sg + (why ? " " + why + LAB.K(" " + dtapW() + " — действия.", " Enter — действия.") : LAB.K(" " + openNote(door) + ": двойное касание — открыть.", " " + openNote(door) + ": Enter — открыть."));
        sayOnce("door" + door.id, txt);
        tutor("door");
        if (!G.tut.door && door.lock && hintsOn()) { G.tut.door = 1; sayq(LAB.K(LAB.gw("interact", "У запертой двери коснитесь экрана одним пальцем дважды: появятся действия.", "У запертой двери — %: появятся действия."), "У запертой двери нажмите Enter: появятся действия.")); }
        return false;
      }
    }
  }
  var o = objAt(nx, ny), n = npcAt(nx, ny);
  if (o) {
    bumpFocus({ type: "obj", ref: o, dir: dir });
    A("bumpSoft", o);
    sayOnce("obj" + o.id, objName(o) + LAB.K(". " + dtapW() + " — действия.", ". Enter — действия."));
    if (!G.tut.obj && hintsOn()) { G.tut.obj = 1; sayq("К предметам подходят вплотную. " + LAB.K(LAB.gw("interact", "Двойное касание одним пальцем — список действий.", "Список действий — %."), "Enter — список действий.")); }
    return false;
  }
  if (n) {
    bumpFocus({ type: "npc", ref: n, dir: dir });
    A("npcHello", n);
    sayOnce("npc" + n.id, npcName(n) + LAB.K(". " + dtapW() + " — поговорить.", ". Enter — поговорить."));
    return false;
  }
  /* шаг */
  lastMove = now;
  var from = [G.x, G.y];
  G.x = nx; G.y = ny;
  G.stats.steps++;
  if (LAB.stats) LAB.stats.step(); /* (после 4.6) выносливость; с тяжёлым грузом — сила и телосложение */
  var loud = (armorSpecial("strength") ? 2 : 0) + (LAB.exo ? LAB.exo.stepNoise(run) : 0) +
    (LAB.load ? LAB.load.noise() : 0) + (LAB.drone ? LAB.drone.motionNoise() : 0), quiet = armorSpecial("stealth");
  G.noise = Math.max(G.noise, Math.round(((run ? 6 : 3) + loud) * (quiet ? 0.5 : 1)));
  if (LAB.drone) LAB.drone.onStep();
  if (LAB.exo) LAB.exo.onStep(run); /* (после 4.6) приводы едят заряд аккумулятора */
  advanceTime((run ? 0.6 : 1) * game.coldFactor());
  if (LAB.rift) LAB.rift.step();
  if (G.dead) return true;
  CUR.focus = null;
  A("step", surfaceAt(nx, ny), run, tt === T.DOOR);
  if (tt === T.DOOR) tutor("door");
  if (tt === T.DOOR) A("doorPass", CUR.fl.doorAt[idx(nx, ny)]);
  markSeen();
  autoPickup();
  roomCheck(false, run);
  if (LAB.haunt) LAB.haunt.step(from, run);
  if (G.dead) return true;
  announceNear();
  corridorTurn(dir);
  doorAutoClose();
  checkQuests();
  navFollowStep();
  if (LAB.combat) LAB.combat.afterPlayerMove(from);
  UIx("refresh");
  return true;
}
game.tryMove = tryMove;

var lastSay = {};
/* Подсказки звучат, если в настройках не выбрано «только по запросу». */
function hintsOn() { return LAB.tutor ? LAB.tutor.hintsOn() : true; }
game.hintsOn = hintsOn;
function tutor(id) { if (LAB.tutor) LAB.tutor.ev(id); }
function sayOnce(key, text, gap) {
  var now = Date.now();
  if (lastSay[key] && now - lastSay[key] < (gap || 2500)) { return; }
  lastSay[key] = now;
  say(text);
}
function bumpFocus(f) { CUR.focus = f; CUR.lastBump = Date.now(); }

/* Стена, а дверь в этой же стене рядом: сказать, на сколько шагов она в стороне. */
function wallDoorHint(dir, nx, ny) {
  var d = DIRS[dir], side = d[0] ? ["N", "S"] : ["W", "E"];
  for (var k = 1; k <= 3; k++) {
    for (var j = 0; j < 2; j++) {
      var q = DIRS[side[j]], wx = nx + q[0] * k, wy = ny + q[1] * k;
      var dr = doorAt(wx, wy);
      if (dr && !hiddenSecretAt(wx, wy) && passableRoute(G.x, G.y, side[j], k)) {
        sayOnce("walldoor" + nx + "," + ny, "Стена. Дверь — " + (k === 1 ? "на шаг " : k === 2 ? "на два шага " : "на три шага ") + LAB.DIRTO[side[j]] + ".", 5000);
        return;
      }
    }
  }
}
/* Можно ли пройти вбок на k клеток (до двери в той же стене). */
function passableRoute(x, y, sd, k) {
  var q = DIRS[sd];
  for (var i = 1; i <= k; i++) if (!passable(x + q[0] * i, y + q[1] * i)) return false;
  return true;
}
/* Коридоры прямые, в четыре шага шириной (3.2: с третьего блока — шире). Входя в коридор, «Эхо» говорит,
   куда он ведёт и что в конце; в самом коридоре — где вы поперёк него. */
function corridorTurn(dir) {
  var cor = LAB.corrOf(CUR.fl, G.x, G.y);
  if (!cor || cellType(G.x, G.y) === T.DOOR) { CUR.corr = -1; return; }
  if (CUR.corr === cor.id) return;
  CUR.corr = cor.id;
  sayq(corridorText(cor, true));
}
function corridorEnds(cor) {
  var d = CUR.fl.doors.filter(function (q) { return q.id === cor.door; })[0];
  var m = cor.mouth[0];
  return { door: d, mouth: m };
}
/* Описание коридора: в какую сторону до двери и до прохода, что за ними. */
function corridorText(cor, entering) {
  var e = corridorEnds(cor), parts = [];
  var hdir = function (x, y) { var dx = x - G.x, dy = y - G.y; return cor.axis === "h" ? (dx > 0 ? "E" : "W") : (dy > 0 ? "S" : "N"); };
  var hsteps = function (x, y) { return cor.axis === "h" ? Math.abs(x - G.x) : Math.abs(y - G.y); };
  var across = cor.axis === "h" ? G.y - cor.y0 : G.x - cor.x0;
  var sideA = cor.axis === "h" ? "N" : "W", sideB = cor.axis === "h" ? "S" : "E";
  /* (3.2) с третьего блока коридоры шире (world.js, GROW) */
  var cw = LAB.corrW ? LAB.corrW(cor) : LAB.CORR_W;
  var cn = LAB.deepCorrName ? LAB.deepCorrName(G.L, cor) : null; /* (после 4.1) в глубоких блоках — галереи и переходы */
  parts.push(entering ? (cn || "Коридор") + ", шириной в " + ({ 4: "четыре шага", 5: "пять шагов", 6: "шесть шагов", 7: "семь шагов", 8: "восемь шагов" }[cw] || cw + " шагов") + "." : (cn || "Коридор") + ".");
  var cap = function (t) { return t.replace(/^./, function (c) { return c.toUpperCase(); }); };
  var doorDir = null;
  if (e.door && !(e.door.lock && e.door.lock.type === "secret" && !secretFound(e.door))) {
    var dr = CUR.fl.rooms[e.door.room], ds = hsteps(e.door.x, e.door.y);
    doorDir = hdir(e.door.x, e.door.y);
    parts.push(ds <= 1 ? "Дверь — рядом" + (dr && dr.sign ? ": «" + dr.sign + "»" : "") + "." : cap(LAB.DIRTO[doorDir]) + " — " + stepsW(ds) + " до двери" + (dr && dr.sign ? " «" + dr.sign + "»" : "") + ".");
  }
  var mr = CUR.fl.rooms[cor.mouthRoom];
  if (e.mouth && mr) {
    var ms = hsteps(e.mouth[0], e.mouth[1]);
    var md = ms === 0 ? (doorDir ? LAB.OPP[doorDir] : null) : hdir(e.mouth[0], e.mouth[1]);
    parts.push(ms <= 1 ? (md ? cap(LAB.DIRN[md]) + " — " : "Рядом — ") + "проход в помещение «" + mr.name + "»." : cap(LAB.DIRTO[md]) + " — " + stepsW(ms) + " до прохода в помещение «" + mr.name + "».");
  }
  /* (1.5) двери кабинетов в стенах коридора */
  if (cor.annex && cor.annex.length && LAB.zones) { var an = LAB.zones.corridorNote(cor); if (an) parts.push(an); }
  /* в широком коридоре — ещё «ближе к стене»: середина там — одна клетка или две */
  var midLo = (cw - 1) >> 1, midHi = cw >> 1;
  if (!entering) parts.push(across === 0 ? "Вы у стены " + LAB.DIRN[sideA] + "." : across === cw - 1 ? "Вы у стены " + LAB.DIRN[sideB] + "." : cw <= 4 || (across >= midLo && across <= midHi) ? "Вы посередине." : "Вы ближе к стене " + LAB.DIRN[across < midLo ? sideA : sideB] + ".");
  return parts.join(" ");
}
game.corridorText = corridorText;

/* Подошли вплотную к предмету или выжившему — назвать его один раз.
   У лифта, лестницы, терминала, установки — сразу подсказка про действия. */
var nearSaid = {};
function announceNear() {
  var out = [];
  ["N", "E", "S", "W"].forEach(function (k) {
    var dd = DIRS[k], x = G.x + dd[0], y = G.y + dd[1];
    var o = objAt(x, y), n = npcAt(x, y);
    if (o) {
      var key = CUR.key + ":" + o.id, now = Date.now();
      if (nearSaid[key] && now - nearSaid[key] < 20000) return;
      nearSaid[key] = now;
      var opened = (LAB.CONTAINERS || ["crate", "locker", "desk", "corpse", "safe"]).indexOf(o.type) >= 0 && objState(o).open;
      out.push(objName(o) + (opened ? ", пусто" : "") + " " + LAB.DIRN[k]);
    }
    if (n) {
      var keyn = CUR.key + ":" + n.id, now2 = Date.now();
      if (nearSaid[keyn] && now2 - nearSaid[keyn] < 20000) return;
      nearSaid[keyn] = now2;
      out.push(npcName(n) + " " + LAB.DIRN[k]);
    }
    /* дверь рядом, а вы в коридоре — прочитать табличку */
    var dr = doorAt(x, y);
    if (dr && !hiddenSecretAt(x, y) && cellType(G.x, G.y) === T.CORR) {
      var rm = CUR.fl.rooms[dr.room], keyd = CUR.key + ":sign:" + dr.id, now3 = Date.now();
      if (!rm || !rm.sign || (nearSaid[keyd] && now3 - nearSaid[keyd] < 20000)) return;
      nearSaid[keyd] = now3;
      out.push("Дверь " + LAB.DIRN[k] + (doorOpen(dr) ? ", открыта" : "") + ". Табличка: «" + rm.sign + "»");
    }
  });
  if (!out.length) return;
  A("near");
  sayq(out.join(". ") + "." + (G.tut.near || !hintsOn() ? "" : LAB.K(" " + dtapW() + " — действия.", " Enter — действия.")));
  G.tut.near = 1;
  tutor("object");
}
game.announceNear = announceNear;

/* Под ногами — пол уровня: у каждого уровня свой металл; (3.0) часть коридоров —
   бетонные, в части помещений — деревянный или бетонный пол (floors.js). */
function surfaceAt(x, y) {
  var own = LAB.floors && CUR.fl ? LAB.floors.at(CUR.fl, x, y) : null;
  return own || LAB.LEVELS[G.L].surf;
}
game.surfaceAt = surfaceAt;

function hiddenSecretAt(x, y) {
  var d = doorAt(x, y);
  if (d && d.lock && d.lock.type === "secret" && !secretFound(d)) return d;
  return null;
}

/* Смена помещения: рассказать, куда пришли. */
function roomCheck(full, run, mute) {
  var r = roomAt(G.x, G.y), id = r ? r.id : (cellType(G.x, G.y) === T.DOOR ? -2 : -1);
  if (id === CUR.room && !full) return;
  var prev = CUR.room;
  CUR.room = id;
  if (mute) { A("setRoom", id >= 0 ? r : null); CUR.room = -9; return; }
  if (id === -2) return; /* в дверном проёме */
  if (id === -1) { if (prev !== -1) { A("setRoom", null); tutor("corridor"); } return; }
  A("setRoom", r);
  if (r.type === "secret") CUR.fl.doors.forEach(function (d) { if (d.lock && d.lock.type === "secret" && (d.other === r.id || d.room === r.id)) CUR.fs.secrets[d.id] = 1; });
  var first = !CUR.fs.objs["room" + r.id];
  CUR.fs.objs["room" + r.id] = 1;
  if (first && r.annex && LAB.ach) LAB.ach.ev("room", 1);
  if (first && LAB.deepSys) LAB.deepSys.visit(); /* (после 4.1) норма смены «обход» */
  /* (2.0) важное помещение (оружейная, пост охраны, серверная, хранилище) — ОКО это замечает */
  if (first && r.annex && LAB.garrison && LAB.oko && LAB.oko.react && LAB.garrison.CAT[LAB.garrison.category(r)].imp >= 3) LAB.oko.react("vault", { room: r.name });
  /* (2.3) безопасная зона у капсулы — так и сказать при входе */
  var parts = [r.name + "." + (CUR.fs.haven && CUR.fs.haven[r.id] ? " Безопасная зона." : "")];
  if (first || full) {
    parts.push(r.desc || LAB.ROOMS[r.type].desc);
    var ex = roomExits(r);
    if (ex) parts.push(ex);
  }
  var stuff = roomStuff(r, !(first || full), false, !full && LAB.floorGrow && LAB.floorGrow(G.L) ? 8 : 0);
  if (stuff) parts.push(stuff);
  if (run && !first) parts = [parts[0]];
  sayq(parts.join(" "));
  questRoom(r); /* (3.5) вещь из поручения лежит здесь */
}
game.roomCheck = roomCheck;

function roomExits(r) {
  var out = [];
  /* двери в стенах этого помещения */
  r.doors.forEach(function (did) {
    var d = CUR.fl.doors[parseInt(did.slice(1), 10)];
    if (d.room !== r.id) return;
    if (d.lock && d.lock.type === "secret" && !secretFound(d)) return;
    var st = doorOpen(d) ? "открытая" : d.lock && doorBlock(d) ? "заперта" : "закрыта";
    /* где дверь относительно игрока: сторона и шаги — чтобы идти прямо к ней, а не в стену */
    out.push("дверь " + relDir(d.x, d.y) + ", " + st);
  });
  /* открытые проходы в коридоры */
  (r.mouths || []).forEach(function (ci) {
    var c = CUR.fl.corrs[ci]; if (!c) return;
    var dd = CUR.fl.doors.filter(function (q) { return q.id === c.door; })[0];
    if (dd && dd.lock && dd.lock.type === "secret" && !secretFound(dd) && r.type !== "secret") return;
    var m = c.mouth[0];
    out.push("проход в коридор " + relDir(m[0], m[1]));
  });
  return out.length ? "Выходы: " + out.join("; ") + "." : "";
}
function heard(o) { return game.canHear(o.x, o.y); }
function roomStuff(r, brief, itemsFirst, capN) {
  var objs = brief ? [] : CUR.fl.objs.filter(function (o) { return o.room === r.id && game.canHear(o.x, o.y); });
  /* (3.2) в просторных помещениях нижних глубин вещей много: при входе — ближние, остальное — «Осмотреться» */
  var more = 0;
  if (capN && objs.length > capN + 2) {
    objs = objs.slice().sort(function (a, b) { return Math.max(Math.abs(a.x - G.x), Math.abs(a.y - G.y)) - Math.max(Math.abs(b.x - G.x), Math.abs(b.y - G.y)); });
    more = objs.length - capN; objs = objs.slice(0, capN);
  }
  objs = objs.map(function (o) { return placedName(o) + " " + relDir(o.x, o.y); });
  var npcs = CUR.fl.npcs.filter(function (n) { return n.room === r.id && game.canHear(n.x, n.y); }).map(function (n) { return npcName(n) + " " + relDir(n.x, n.y); });
  var seenF = LAB.combat ? LAB.combat.visibleFoes(8).filter(heard) : [], camF = LAB.combat && LAB.combat.isCam ? seenF.filter(LAB.combat.isCam) : [];
  var foes = seenF.filter(function (f) { return camF.indexOf(f) < 0; }).map(function (f) { return f.name + " " + relDir(f.x, f.y); });
  /* (2.2) камеры — отдельно: их можно разбить */
  var cams = camF.map(function (f) { return f.name.split(",")[0].toLowerCase() + " " + relDir(f.x, f.y) + (f.camOff ? ", обесточена" : ""); });
  var items = floorItems().filter(function (it) { var rr = roomAt(it.x, it.y); return rr && rr.id === r.id && heard(it); }).map(function (it) { return itemName(it) + " " + relDir(it.x, it.y); });
  var s = [], floor = items.length ? "На полу: " + items.slice(0, 5).join(", ") + (items.length > 5 ? " и ещё " + (items.length - 5) : "") + "." : "";
  /* «Осмотреться»: сначала что лежит на полу, потом что стоит в помещении */
  if (itemsFirst && floor) s.push(floor);
  if (objs.length) s.push("Здесь: " + objs.join(", ") + (more ? " и ещё " + more + " " + plural(more, "вещь", "вещи", "вещей") + " — " + LAB.K("осмотритесь: " + LAB.gw("look", "два пальца вверх"), "осмотритесь: Tab") : "") + ".");
  var trapsL = LAB.traps ? LAB.traps.lookList(function (x, y) { var rr = roomAt(x, y); return rr && rr.id === r.id && game.canHear(x, y); }) : "";
  if (trapsL) s.push(trapsL);
  if (npcs.length) s.push("Живые: " + npcs.join(", ") + ".");
  if (!itemsFirst && floor) s.push(floor);
  if (cams.length) s.push("Под потолком: " + cams.join(", ") + ".");
  if (foes.length) s.push("Опасность: " + foes.join(", ") + "!");
  return s.join(" ");
}
function relDir(x, y) {
  var dx = x - G.x, dy = y - G.y, d = Math.max(Math.abs(dx), Math.abs(dy));
  if (!d) return "рядом";
  return LAB.dirWord(dx, dy).replace("здесь", "рядом") + ", " + stepsW(d);
}
game.relDir = relDir;
/* Где это на этаже — для журнала безопасности ОКО. */
function placeName(x, y) {
  var r = roomAt(x, y);
  if (r) return "помещение «" + r.name + "»";
  var c = LAB.corrOf(CUR.fl, x, y);
  if (c) { var d = CUR.fl.doors.filter(function (q) { return q.id === c.door; })[0], rr = d ? CUR.fl.rooms[d.room] : null; return "коридор у двери «" + (rr ? rr.name : "помещения") + "»"; }
  return "этаж";
}
game.placeName = placeName;

/* ════════ ОСМОТРЕТЬСЯ (два пальца вверх) ════════ */
function lookAround() {
  if (G.stair) { stairsInfo(); return; }
  if (!game.entered) return;
  /* порядок (1.5): что в помещении и где — потом проходы и двери — потом само помещение,
     в конце уровень и этаж. Любой жест обрывает речь: главное звучит первым. */
  var r = roomAt(G.x, G.y), parts = [];
  if (r) {
    var st = roomStuff(r, false, true);
    parts.push(st || (game.hearingRange() < Infinity ? "Рядом ничего не слышно." : "В помещении пусто."));
    var ex = roomExits(r); parts.push(ex || "Выходов не видно.");
    parts.push("Помещение: " + r.name + ". " + (r.desc || LAB.ROOMS[r.type].desc));
  } else if (LAB.corrOf(CUR.fl, G.x, G.y) && cellType(G.x, G.y) !== T.DOOR) {
    var cor = LAB.corrOf(CUR.fl, G.x, G.y), cs = corrStuff(cor);
    if (cs) parts.push(cs);
    var foesC = LAB.combat ? LAB.combat.visibleFoes(12).filter(heard) : [];
    if (foesC.length) parts.push("Опасность: " + foesC.map(function (f) { return f.name + " " + relDir(f.x, f.y); }).join(", ") + "!");
    parts.push(corridorText(cor, false));
  } else {
    var near = corrStuff(null);
    if (near) parts.push(near);
    var foes = LAB.combat ? LAB.combat.visibleFoes(10).filter(heard) : [];
    if (foes.length) parts.push("Опасность: " + foes.map(function (f) { return f.name + " " + relDir(f.x, f.y); }).join(", ") + "!");
    parts.push(cellType(G.x, G.y) === T.DOOR ? "Дверной проём." : "Коридор.");
    var ways = [];
    ["N", "E", "S", "W"].forEach(function (k) {
      var d = DIRS[k], nx = G.x + d[0], ny = G.y + d[1], tt = cellType(nx, ny);
      if (tt === T.CORR) ways.push(LAB.DIRN[k] + " — коридор");
      else if (tt === T.ROOM) { var rr = roomAt(nx, ny); ways.push(LAB.DIRN[k] + " — " + (rr ? rr.name : "помещение")); }
      else if (tt === T.DOOR) { var dd = CUR.fl.doorAt[idx(nx, ny)]; if (!(dd.lock && dd.lock.type === "secret" && !secretFound(dd))) ways.push(LAB.DIRN[k] + " — дверь" + (doorOpen(dd) ? ", открыта" : "")); }
    });
    parts.push(ways.length ? "Пути: " + ways.join("; ") + "." : "Тупик.");
  }
  /* сквозняк из тайника */
  var sd = nearSecret(2);
  if (sd) parts.push("Тянет сквозняком " + LAB.DIRFROM[sd.dir] + ".");
  if (G.event !== "norm") parts.push(environmentText());
  else if (game.hearingRange() < Infinity) parts.push(hearingText());
  parts.push("Уровень " + G.L + ", этаж " + G.F + ".");
  say(parts.join(" "));
  A("play", "scan_soft");
}
/* Что лежит и стоит в коридоре (или у дверного проёма) рядом с вами: вещи на полу,
   ловушки, о которых вы знаете, выжившие. cor — коридор или null (рядом, до 6 шагов). */
function corrStuff(cor) {
  var inC = function (x, y) { if (!game.canHear(x, y)) return false; if (cor) { var c2 = LAB.corrOf(CUR.fl, x, y); return c2 === cor; } return Math.max(Math.abs(x - G.x), Math.abs(y - G.y)) <= 6 && !roomAt(x, y); };
  var items = floorItems().filter(function (it) { return inC(it.x, it.y); }).map(function (it) { return itemName(it) + " " + relDir(it.x, it.y); });
  var objs = CUR.fl.objs.filter(function (o) { return o.room == null && inC(o.x, o.y) && Math.max(Math.abs(o.x - G.x), Math.abs(o.y - G.y)) <= 12; }).map(function (o) { return objName(o) + " " + relDir(o.x, o.y); });
  var npcs = CUR.fl.npcs.filter(function (n) { return inC(n.x, n.y); }).map(function (n) { return npcName(n) + " " + relDir(n.x, n.y); });
  var trapsL = LAB.traps ? LAB.traps.lookList(function (x, y) { return inC(x, y); }) : "";
  var s = [];
  if (items.length) s.push("На полу: " + items.slice(0, 5).join(", ") + (items.length > 5 ? " и ещё " + (items.length - 5) : "") + ".");
  if (objs.length) s.push("Здесь: " + objs.slice(0, 6).join(", ") + ".");
  if (trapsL) s.push(trapsL);
  if (npcs.length) s.push("Живые: " + npcs.join(", ") + ".");
  return s.join(" ");
}
game.lookAround = lookAround;

function nearSecret(rad) {
  var best = null;
  CUR.fl.doors.forEach(function (d) {
    if (!(d.lock && d.lock.type === "secret") || secretFound(d)) return;
    var dx = d.x - G.x, dy = d.y - G.y, dist = Math.abs(dx) + Math.abs(dy);
    if (dist <= rad && (!best || dist < best.dist)) best = { d: d, dist: dist, dir: Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "E" : "W") : (dy > 0 ? "S" : "N") };
  });
  return best;
}
game.nearSecret = nearSecret;

/* ════════ ЧТО РЯДОМ (касание одним пальцем) ════════ */
function touchesObject(o, x, y) {
  return o.wallFrom ? o.wallFrom[0] === x && o.wallFrom[1] === y : Math.abs(x - o.x) + Math.abs(y - o.y) === 1;
}
game.touchesObject = touchesObject;
function adjacentTargets() {
  var out = [];
  var order = [G.face, "N", "E", "S", "W"];
  var seen = {};
  order.forEach(function (k) {
    if (seen[k]) return; seen[k] = 1;
    var d = DIRS[k], x = G.x + d[0], y = G.y + d[1];
    var o = objAt(x, y), n = npcAt(x, y), dr = doorAt(x, y), f = foeAt(x, y);
    if (o && touchesObject(o, G.x, G.y)) out.push({ type: "obj", ref: o, dir: k });
    if (n) out.push({ type: "npc", ref: n, dir: k });
    if (dr) {
      if (dr.lock && dr.lock.type === "secret" && !secretFound(dr)) out.push({ type: "secret", ref: dr, dir: k });
      else out.push({ type: "door", ref: dr, dir: k });
    }
    if (f) out.push({ type: LAB.fogTrace && LAB.fogTrace.owned(f) ? "portable" : "foe", ref: f, dir: k });
    /* (1.5) ловушки вплотную */
    if (LAB.traps) LAB.traps.adjacent(x, y, k).forEach(function (q) { if (!out.some(function (o) { return o.ref === q.ref; })) out.push(q); });
  });
  var under=foeAt(G.x,G.y);
  if (LAB.fogTrace && LAB.fogTrace.owned(under)) out.push({type:"portable",ref:under,dir:null});
  /* и под ногами: только что поставленная ловушка ждёт, когда вы отойдёте */
  if (LAB.traps) LAB.traps.adjacent(G.x, G.y, null).forEach(function (q) { if (!out.some(function (o) { return o.ref === q.ref; })) out.push(q); });
  return out;
}
game.adjacentTargets = adjacentTargets;
function targetName(t) {
  if (t.type === "obj") return objName(t.ref);
  if (t.type === "npc") return npcName(t.ref);
  if (t.type === "door") return "Дверь: " + lockText(t.ref) + (doorOpen(t.ref) ? ", открыта" : "");
  if (t.type === "secret") return "Стена со сквозняком";
  if (t.type === "portable") return LAB.fogTrace.tr("own");
  if (t.type === "foe") return t.ref.name;
  if (t.type === "trap") return LAB.traps.targetName(t.ref);
  if (t.type === "turret") return t.ref.name + (t.ref.cut ? ", кабель перерезан" : t.ref.mine ? ", признала вас по ключу" : t.ref.ally ? ", перехвачена" : t.ref.calm ? ", обесточена" : ", под током");
  if (t.type === "camera") return t.ref.name.split(",")[0] + ", " + camWord(LAB.combat.camState(t.ref));
  return "";
}
/* Турели вплотную — и наискосок: к турели подходят по диагонали, вне её линии огня. */
function turretsNear() {
  var cb = LAB.combat;
  if (!cb || !cb.isTurret) return [];
  return cb.foes().filter(function (f) { return cb.isTurret(f) && Math.max(Math.abs(f.x - G.x), Math.abs(f.y - G.y)) <= 1; });
}
game.turretsNear = turretsNear;
/* Камеры вплотную (и наискосок): кожух и сервисный разъём под рукой. */
function camsNear() {
  var cb = LAB.combat;
  if (!cb || !cb.cams) return [];
  return cb.cams().filter(function (f) { return Math.max(Math.abs(f.x - G.x), Math.abs(f.y - G.y)) <= 1; });
}
game.camsNear = camsNear;
/* У самой камеры: петля через сервисный разъём, снять питание под кожухом,
   перепрошить. Быстрее, чем с терминала, но камеру надо обойти так, чтобы
   она смотрела в другую сторону. */
/* (3.5) Опыт за саботаж сети ОКО — один раз за каждое действие с каждой машиной
   (и с сетью этажа) на этаже: прежде петлю, обесточивание, перехват турелей и сброс
   тревоги гоняли по кругу — по десятку опыта в минуту без предела. */
function netXp(key, n) { var m = CUR.fs.netXp || (CUR.fs.netXp = {}); if (m[key]) return; m[key] = 1; gainXP(n); }
function cameraSabotage(f) {
  var cb = LAB.combat, k = cb.camState(f), dif = okoDiff(), items = [];
  var spotted = function () { if (LAB.oko) LAB.oko.event("camera", { x: G.x, y: G.y }); if (LAB.combat) LAB.combat.noise(6); };
  /* (2.2, просьба игрока) разбить — сразу и навсегда: ремонтнику чинить нечего, но удар слышно, а ОКО заметит, что камера замолчала */
  items.push({ label: "Разбить камеру: удар по объективу и кожуху — она ослепнет навсегда, но удар слышно, а ОКО заметит обрыв", fn: function () {
    UIx("closeAll");
    if (cb.smashCam(f)) say("Удар — объектив хрустит, кожух сорван, камера повисла на проводах. Она больше ничего не видит. ОКО заметит, что она замолчала, и пришлёт проверку.");
  } });
  if (k !== "off") items.push({ label: "Закольцевать запись: подключить петлю к сервисному разъёму (повторите сигналы)", fn: function () {
    UIx("closeAll");
    LAB.mini.hack(hackLength(1 + Math.floor(Math.min(G.L, 20) / 6) + dif), function (ok) {
      if (!ok && LAB.mini.wasCancelled && LAB.mini.wasCancelled()) { say("Вы отняли руки от разъёма. Камера ничего не заметила."); return; }
      if (!ok) { A("play", "term_err"); say("Разъём щёлкнул и сбросил петлю: камера доложила о вмешательстве."); spotted(); return; }
      var t = camTicks(150); cb.camSet(f, "loop", t); A("play", "term_ok"); netXp("cam" + f.id + "loop", 5);
      say("Петля подключена: примерно " + secs(t) + " эта камера показывает ОКО пустой коридор.");
      if (LAB.oko) LAB.oko.event("cam_loop", { x: f.x, y: f.y });
    }, { title: "Петля камеры" });
  } });
  /* изолированные кусачки (goods.js): на сигнал короче, и искры нет */
  var wcut = (G.inv.wirecutters || 0) > 0;
  if (k !== "off") items.push({ label: "Вскрыть кожух и снять питание: камера ослепнет, пока не придёт ремонтник" + (wcut ? " (изолированные кусачки — короче)" : ""), fn: function () {
    UIx("closeAll");
    LAB.mini.hack(hackLength(2 + Math.floor(Math.min(G.L, 20) / 5) + dif - (wcut ? 1 : 0)), function (ok) {
      if (!ok && LAB.mini.wasCancelled && LAB.mini.wasCancelled()) { say("Вы оставили кожух. Камера цела."); return; }
      if (!ok && wcut) { A("play", "term_err"); say("Кусачки соскользнули с жилы — камера дёрнулась и доложила о вмешательстве."); spotted(); return; }
      if (!ok) { A("play", "w_shock_crack"); say("Искра из кожуха — камера дёрнулась и доложила о вмешательстве."); spotted(); return; }
      cb.camSet(f, "off"); A("play", "power_off"); netXp("cam" + f.id + "off", 6); if (LAB.combat) LAB.combat.noise(4);
      say("Питание снято: камера " + relDir(f.x, f.y) + " ослепла. ОКО это заметит и пришлёт ремонтника.");
      if (LAB.oko) LAB.oko.event("cam_cut", { x: f.x, y: f.y });
    }, { title: "Кожух камеры" });
  } });
  if (k !== "off" && k !== "ours") items.push({ label: "Перепрошить через сервисный разъём: камера будет докладывать «чисто» и подсказывать вам (настройка частот)", fn: function () {
    UIx("closeAll");
    LAB.mini.sortTones(4 + Math.min(2, dif + Math.floor(G.L / 30)), function (ok) {
      if (!ok && LAB.mini.wasCancelled && LAB.mini.wasCancelled()) { say("Вы отключились от разъёма."); return; }
      if (!ok) { A("play", "term_err"); say("Прошивка не встала: камера доложила о сбое."); spotted(); return; }
      var t = camTicks(360); cb.camSet(f, "ours", t); A("play", "term_ok"); netXp("cam" + f.id + "ours", 10);
      say("Камера " + relDir(f.x, f.y) + " перепрошита: примерно " + secs(t) + " она докладывает ОКО «чисто», а вам говорит, кого видит.");
      if (LAB.oko) LAB.oko.event("cam_flash", { x: f.x, y: f.y });
    }, { title: "Прошивка камеры" });
  } });
  items.push({ label: "Осмотреть камеру", keep: true, fn: function () { say(cb.describe(f) + ". Сейчас она " + camWord(cb.camState(f)) + ". Подходить к камере лучше, пока она смотрит в другую сторону: поворот слышно по писку сервопривода."); } });
  items.push({ label: "Отойти", fn: function () {} });
  UIx("menu", f.name.split(",")[0], items);
}
game.cameraSabotage = cameraSabotage;
/* У самой турели: перерезать кабель питания (быстро, шумно — ОКО пришлёт
   ремонтника) или приложить служебный ключ ОКО. */
function turretSabotage(f) {
  var cb = LAB.combat, items = [];
  var cutter = (G.weapons || []).some(function (w) { return w && w.base === "cutter"; });
  var wcut = (G.inv.wirecutters || 0) > 0; /* изолированные кусачки: на сигнал короче, и током не бьёт */
  var live = !f.cut && !f.calm && !f.ally;
  if (!f.cut && !f.mine) items.push({ label: "Вскрыть кожух и перерезать кабель питания: повторите сигналы" + (cutter ? " (плазменный резак — короче)" : "") + (wcut ? " (изолированные кусачки — короче, и током не ударит)" : ""), fn: function () {
    UIx("closeAll");
    var n = hackLength(1 + Math.floor(Math.min(G.L, 20) / 5) + okoDiff() - (cutter ? 1 : 0) - (wcut ? 1 : 0));
    LAB.mini.hack(n, function (ok) {
      if (!ok && LAB.mini.wasCancelled && LAB.mini.wasCancelled()) { say("Вы отняли руки от кожуха. Турель цела."); return; }
      if (!ok && !live) { say("Не вышло: кабель цел. Турель обесточена — током не ударило."); return; }
      if (cb.cutTurret(f, !!ok, wcut)) netXp("tur" + f.id + "cut", 8);
    }, { title: "Кабель турели" });
  } });
  if ((G.inv.okokey || 0) > 0 && !f.cut && !f.mine) items.push({ label: "Приложить служебный ключ ОКО (" + G.inv.okokey + " шт.): турель признает вас своим", fn: function () {
    UIx("closeAll");
    G.inv.okokey--;
    if (!cb.mineTurret(f)) { G.inv.okokey++; say("Турель не принимает ключ."); return; }
    say("Ключ принят: " + f.name + " " + relDir(f.x, f.y) + " считает вас техником сети и бьёт по вашим врагам на своей линии. Контрвзлом её не вернёт — пока ОКО не отзовёт ключ.");
    netXp("tur" + f.id + "key", 6);
    if (LAB.oko) LAB.oko.event("okokey", { x: f.x, y: f.y });
  } });
  items.push({ label: "Осмотреть турель", keep: true, fn: function () { say(cb.describe(f) + ". Стреляет только по своей линии — по прямой вдоль ряда и столбца; наискосок она вас не достанет. После серии выстрелов перегревается на пару секунд."); } });
  items.push({ label: "Отойти", fn: function () {} });
  UIx("menu", f.name, items);
}
game.turretSabotage = turretSabotage;
/* Навигатор не ведёт: отражённый сигнал «Отражения» или глушилка робота рядом.
   Всегда с признаками — откуда помеха и как восстановить ориентацию. */
function navInterference() {
  return (LAB.depths && LAB.depths.navJam() > 0) || (LAB.combat && LAB.combat.jammed());
}
function navJammed() {
  var nj = LAB.depths ? LAB.depths.navJam() : 0;
  if (nj > 0) { A("play", "jam"); say("Навигатор сбит отражённым сигналом: в его сигнале эхо. Ещё " + Math.ceil(nj / 2) + " " + plural(Math.ceil(nj / 2), "секунда", "секунды", "секунд") + ". Маяки и стены не врут — ориентируйтесь по ним."); return true; }
  if (LAB.combat && LAB.combat.jammed()) {
    var jm = LAB.combat.jammer ? LAB.combat.jammer() : null;
    A("play", "jam");
    say("Навигатор глохнет: рядом робот с глушилкой" + (jm ? " — " + relDir(jm.x, jm.y) : "") + ". Уйдите за стену или дальше шести шагов, и навигатор снова заработает.");
    return true;
  }
  return false;
}
game.navJammed = navJammed;
function nearbyInfo() {
  if (G.stair) { stairsInfo(); return; }
  var t = adjacentTargets();
  if (!t.length) {
    var r = roomAt(G.x, G.y);
    say((r ? r.name : "Коридор") + ". Рядом пусто. Осмотреться — " + LAB.K(LAB.gw("look", "два пальца вверх") + ".", "Tab."));
    return;
  }
  say(t.map(function (q) { return targetName(q) + ", " + (q.dir ? LAB.DIRN[q.dir] : "под ногами"); }).join(". ") + LAB.K(". " + dtapW() + " — действия.", ". Enter — действия."));
}
game.nearbyInfo = nearbyInfo;

/* ════════ ДЕЙСТВИЯ (двойное касание одним пальцем) ════════ */
function interact() {
  if (game.paused || G.dead) return;
  if (G.stair) { stairsInfo(); return; }
  if (!game.entered || G.done && !findObj("express")) { if (G.done) { /* после финала */ } }
  var targets = adjacentTargets();
  var f = CUR.focus;
  if (f && (Date.now() - CUR.lastBump < 60000)) {
    var still = targets.filter(function (q) { return q.ref === f.ref; })[0];
    if (still) targets = [still].concat(targets.filter(function (q) { return q.ref !== f.ref; }));
  }
  targets = targets.filter(function (q) { return q.type !== "foe"; });
  turretsNear().forEach(function (t) { targets.push({ type: "turret", ref: t, dir: null }); });
  camsNear().forEach(function (c) { targets.push({ type: "camera", ref: c, dir: null }); });
  var nearTargets = function () {
    var ts = adjacentTargets().filter(function (q) { return q.type !== "foe"; });
    turretsNear().forEach(function (t) { ts.push({ type: "turret", ref: t, dir: null }); });
    camsNear().forEach(function (c) { ts.push({ type: "camera", ref: c, dir: null }); });
    return ts;
  };
  if (!targets.length) {
    var sec = nearSecret(1);
    if (sec) { secretMenu(sec.d); return; }
    say("Рядом ничего, с чем можно что-то сделать. Подойдите вплотную к двери, терминалу или установке.");
    LAB.UI.error();
    return;
  }
  if (targets.length > 1 && !(f && targets[0].ref === f.ref)) {
    /* (3.5) окно остаётся под окном выбранной вещи; вернулись к нему — список
       собирается заново: вскрытый тайник уже дверь, унесённого нет */
    var nearItems = function (list) {
      var it = list.map(function (q) {
        return { label: targetName(q) + " — " + (q.dir ? LAB.DIRN[q.dir] : q.type === "trap" ? "под ногами" : relDir(q.ref.x, q.ref.y)), fn: function () { openTarget(q); } };
      });
      return it.length ? it : [{ label: "Рядом больше ничего нет", close: true, fn: function () {} }];
    };
    UIx("menu", "Что рядом", nearItems(targets), { rebuild: function () { return nearItems(nearTargets()); } });
    return;
  }
  openTarget(targets[0]);
}
game.interact = interact;
function openTarget(q) {
  /* (3.5) пункт мог устареть, пока было открыто другое окно: тайник уже вскрыт — это дверь */
  if (q.type === "secret" && secretFound(q.ref)) q = { type: "door", ref: q.ref, dir: q.dir };
  /* закрытая дверь, которую можно открыть, — открывается сразу, без меню */
  if (q.type === "door" && !doorOpen(q.ref) && !doorBlock(q.ref)) {
    var lk = q.ref.lock;
    if (lk && lk.type === "card") A("play", "card_ok");
    if (lk && lk.type === "key") A("play", "door_unlock");
    if (lk && lk.type === "gate") A("play", "gate_card");
    openDoor(q.ref);
    return;
  }
  if (q.type === "door") doorMenu(q.ref, q.dir);
  else if (q.type === "secret") secretMenu(q.ref);
  else if (q.type === "obj") objMenu(q.ref);
  else if (q.type === "npc") npcMenu(q.ref);
  else if (q.type === "portable") LAB.fogTrace.turretMenu(q.ref);
  else if (q.type === "turret") turretSabotage(q.ref);
  else if (q.type === "camera") cameraSabotage(q.ref);
  else if (q.type === "trap" && LAB.traps) LAB.traps.trapMenu(q.ref);
}
game.openTarget = openTarget;

/* ── ДВЕРИ ──
   Все двери закрыты, пока игрок их не откроет. Открытая дверь закрывается
   сама, когда в проёме никого нет и игрок отошёл от неё. На двери со
   стороны коридора — табличка: номер помещения и название. */
function doorSign(d) {
  var r = CUR.fl.rooms[d.room];
  if (!r || !r.sign) return "";
  if (roomAt(G.x, G.y) === r) return " Дверь в коридор.";
  return " Табличка: «" + r.sign + "».";
}
game.doorSign = doorSign;
function doorOpened(d) { CUR.openT = CUR.openT || {}; CUR.openT[d.id] = Date.now(); }
game.doorOpened = doorOpened;
function doorAutoClose() {
  var fl = CUR.fl, fs = CUR.fs;
  if (!fl || !fs || !game.entered) return;
  var now = Date.now(), ot = CUR.openT || {};
  for (var i = 0; i < fl.doors.length; i++) {
    var d = fl.doors[i];
    if (fs.doors[d.id] !== 2 || d.kind === "secret" || d.kind === "rubble" || (d.lock && (d.lock.type === "secret" || d.lock.type === "rubble"))) continue;
    if (now - (ot[d.id] || 0) < 3000) continue;
    if (Math.abs(G.x - d.x) + Math.abs(G.y - d.y) < 2) continue;
    if (foeAt(d.x, d.y) || npcAt(d.x, d.y)) continue;
    fs.doors[d.id] = 1;
    A("doorClose", d);
  }
}
game.doorAutoClose = doorAutoClose;
function openDoor(d, auto) {
  CUR.fs.doors[d.id] = 2;
  doorOpened(d);
  /* запертую дверь открыли впервые — ОКО это отмечает */
  if (d.lock && d.lock.type !== "secret" && LAB.oko) { var od = CUR.fs.okoDoor || (CUR.fs.okoDoor = {}); if (!od[d.id]) { od[d.id] = 1; LAB.oko.event("door", { x: d.x, y: d.y }); } }
  A("doorOpen", d);
  if (!auto) say("Дверь открыта.");
  /* (3.5) опыт — за первое открытие двери с картридером, а не за каждое (прежде открыть-закрыть давало опыт без конца) */
  if (d.lock && d.lock.type === "card" && !auto) { var cx = CUR.fs.cardXp || (CUR.fs.cardXp = {}); if (!cx[d.id]) { cx[d.id] = 1; gainXP(2); } }
  if (LAB.combat) LAB.combat.noise(4);
  UIx("refresh");
  autosaveSoon();
}
game.openDoor = openDoor;
function closeDoor(d) {
  if (foeAt(d.x, d.y) || (G.x === d.x && G.y === d.y)) { say("В проёме кто-то стоит."); return; }
  CUR.fs.doors[d.id] = 1;
  A("doorClose", d);
  say("Дверь закрыта.");
}
function doorMenu(d, dir) {
  var items = [], why = doorBlock(d), lk = d.lock, open = doorOpen(d);
  var title = "Дверь: " + lockText(d);
  if (open) {
    items.push({ label: "Закрыть дверь", fn: function () { closeDoor(d); } });
  } else {
    items.push({ label: "Открыть", fn: function () {
      var w = doorBlock(d);
      if (!w) {
        if (lk && lk.type === "card") A("play", "card_ok");
        if (lk && lk.type === "key") A("play", "door_unlock");
        if (lk && lk.type === "gate") A("play", "gate_card");
        if (lk && lk.type === "hazard") { A("play", "ev_steam"); sayq("Рама санпропускника проверила костюм: зелёный свет."); }
        openDoor(d);
        if (lk && lk.type === "card") sayq("Пропуск принят.");
      } else {
        if (lk && lk.type === "card") A("play", "card_fail"); else A("play", "door_locked");
        say("Не открывается. " + w);
        if (lk && lk.type === "code") codeEntry(d);
      }
    } });
    /* Код игрок набирает сам: прочитать его можно в записке (инвентарь, «Архив документов»). */
    if (okoLockLeft(d) > 0) items.push({ label: "Взломать аварийную блокировку ОКО (повторите сигналы)", fn: function () {
      UIx("closeAll");
      LAB.mini.hack(hackLength(2 + Math.floor(Math.min(G.L, 20) / 5)), function (ok) {
        if (ok) { if (CUR.fs.okoLock) delete CUR.fs.okoLock[d.id]; A("play", "door_unlock"); openDoor(d); sayq("Блокировка ОКО снята. Дверь открыта."); }
        else if (walkedAway()) say("Вы отошли от замка. Блокировка ОКО держится, но ОКО ничего не заметило.");
        else { A("play", "term_err"); say("Сигналы сбились. Блокировка держится."); if (LAB.oko) LAB.oko.report("door", d.x, d.y, "seen"); }
      }, { title: "Замок двери" });
    } });
    if (lk && lk.type === "code" && why) {
      var dh = codeHint(lk.code, "door"); /* (3.0) первым пунктом — есть ли код в документах */
      items.unshift({ label: dh, info: true, keep: true, fn: function () { say(codeHint(lk.code, "door")); } });
      items.push({ label: "Набрать код", fn: function () { codeEntry(d); } });
      var dn = safeNoteFor(lk.code); if (dn) items.push({ label: "Перечитать записку с кодом", keep: true, fn: function () { say(archivedNoteForDisplay(dn).x || dn.t, { read: true }); } });
    } else if (lk && lk.type === "code") items.push({ label: "Набрать код", fn: function () { codeEntry(d); } });
    if (lk && lk.type === "riddle" && why) items.push({ label: "Выслушать загадку замка", fn: function () { riddleDoor(d); } });
    if (lk && lk.type === "circuit" && why) items.push({ label: "Погасить схему реле (головоломка)", fn: function () { circuitDoor(d); } });
    if (lk && lk.type === "logic" && why) items.push({ label: "Решить задачу замка: " + (LAB.puzzles ? LAB.puzzles.nameOf(lk.kind) : "головоломка"), fn: function () { logicDoor(d); } });
    if (lk && lk.type === "melody" && why) items.push({ label: G.melodies[melKey(d.id)] ? "Сыграть мелодию" : "Сыграть мелодию — сначала найдите её на радиоприёмнике", fn: function () { melodyDoor(d); } });
    /* (3.0) завал в проходе сносит и подрывной заряд — вместо позитронной установки (rubble.js) */
    if (lk && why && lk.type === "rubble" && LAB.rubble && LAB.chem && LAB.chem.blastOk()) items.push({ label: "Подорвать завал подрывным зарядом: шесть секунд, отойдите; слышно на весь этаж", fn: function () { LAB.rubble.blastDoor(d); } });
    /* (3.0) термит прожигает замок под ключ, код, пропуск и блокировку охраны — громко */
    if (lk && why && ["key", "card", "code", "lockdown"].indexOf(lk.type) >= 0 && LAB.chem && LAB.chem.thermiteOk()) items.push({ label: "Прожечь замок термитом. Громко: ОКО услышит", fn: function () { LAB.chem.burnDoor(d, function () { CUR.fs.doors[d.id] = 1; openDoor(d); }); } });
    /* (3.6) кислотная паста — тихо, полминуты; блокировку охраны (электроника) паста не берёт */
    if (lk && why && ["key", "card", "code"].indexOf(lk.type) >= 0 && LAB.chem && LAB.chem.pasteOk && LAB.chem.pasteOk()) items.push({ label: "Разъесть замок кислотной пастой. Тихо, полминуты", fn: function () { LAB.chem.pasteDoor(d, function () { CUR.fs.doors[d.id] = 1; openDoor(d); }); } });
    /* отмычка под цвет помещения (1.6): под ключ, код, пропуск и блокировку охраны */
    if (lk && why && ["key", "card", "code", "lockdown"].indexOf(lk.type) >= 0) {
      var pk0 = pickFor(d), havePk = G.inv[pk0] || 0;
      if (havePk > 0) items.push({ label: "Открыть отмычкой — " + PICKS[pk0] + " (" + havePk + " шт.)", fn: function () { usePick(d, pk0); } });
      else { var othersPk = Object.keys(PICKS).filter(function (k) { return (G.inv[k] || 0) > 0; }); if (othersPk.length) items.push({ label: "Отмычка не та: нужна " + PICKS[pk0] + ", у вас — " + othersPk.map(function (k) { return PICKS[k]; }).join(", "), info: true, keep: true, fn: function () { say("Для этой двери нужна " + PICKS[pk0] + " отмычка: " + lockText(d) + "."); } }); }
    }
    if (lk && (lk.type === "card" || lk.type === "code") && why) items.push({ label: "Взломать замок (мини-игра)", fn: function () { hackDoor(d); } });
    if (lk && lk.type === "card" && why && (G.inv.decoder || 0) > 0) items.push({ label: "Использовать декодер пропусков (" + G.inv.decoder + " шт.)", fn: function () { G.inv.decoder--; A("play", "card_ok"); openDoor(d); sayq("Декодер подобрал ключ. Дверь открыта."); } });
    if (lk && why && G.implants.indexOf("hack") >= 0 && ["card", "code", "lockdown", "key"].indexOf(lk.type) >= 0) items.push({ label: "Дистанционный взлом — имплант, " + implantCost("hack") + " энергии", fn: function () { if (spendEnergy("hack")) { A("play", "implant"); openDoor(d); sayq("Имплант открыл замок."); } } });
  }
  items.push({ label: "Осмотреть", fn: function () { say("Дверь " + (dir ? LAB.DIRN[dir] : "рядом") + ". " + capital(lockText(d)) + ". " + (open ? "Открыта." : (why || openNote(d) + ". Можно открыть."))); } });
  UIx("menu", title, items);
}
/* Голосовой замок: загадка; неверный ответ — тревога и подсказка, замок молчит минуту. */
function riddleDoor(d) {
  var fs = CUR.fs; fs.riddleWait = fs.riddleWait || {};
  /* (3.5) отгаданный замок второй раз не спрашивает: из старого окна двери верный ответ давал опыт снова */
  if (fs.doors[d.id]) { say("Голосовой замок уже открыт."); return; }
  /* ждать после неверного ответа — по тактам этажа (мир стоит, пока открыто окно), а не по часам */
  if (fs.riddleWait[d.id] > (fs.okoT || 0)) { say("Замок молчит после неверного ответа. Подождите немного."); return; }
  var rd = riddleFor(d.lock.rid, G.L);
  askRiddle(rd, "Голосовой замок", function (ok) {
    if (CUR.fs !== fs || fs.doors[d.id]) return;
    if (ok) { A("play", "code_ok"); CUR.fs.doors[d.id] = 1; openDoor(d); sayq("Ответ принят. Замок открыт."); gainXP(12); if (LAB.oko) LAB.oko.event("riddle_ok"); }
    else { A("play", "code_fail"); fs.riddleWait[d.id] = (fs.okoT || 0) + 90; say(LAB.i18n.text("Неверно. Замок завыл сиреной.") + " " + LAB.i18n.text("Подсказка") + ": " + (LAB.clueLocale ? LAB.clueLocale.riddle(rd).hint : rd.hint)); if (LAB.oko) LAB.oko.event("riddle_fail"); }
  });
}
/* Загадка: четыре ответа вперемешку. */
function askRiddle(rd, title, cb) {
  var shown = LAB.clueLocale ? LAB.clueLocale.riddle(rd) : rd;
  var opts = rd.a.map(function (a, i) { return { a: shown.a[i], ok: i === 0 }; });
  var r = LAB.Rng(G.seed, "rd:" + rd.q);
  r.shuffle(opts);
  A("play", "radio");
  UIx("menu", title + ": «" + shown.q + "»", opts.map(function (o) { return { label: o.a, fn: function () { cb(o.ok); } }; }).concat([{ label: "Отойти, не отвечая", fn: function () { say("Вы отходите. Замок ждёт."); } }]));
}
game.askRiddle = askRiddle;
/* Логический замок (1.6): задача из жизни комплекса, у каждой двери своя. */
function logicDoor(d) {
  UIx("closeAll");
  if (!LAB.puzzles) { say("Замок молчит."); return; }
  /* (3.6) попытки кончились — замок сменит задачу: та же задача снова дала бы попытки без конца */
  var ln = CUR.fs.lockN = CUR.fs.lockN || {};
  LAB.puzzles.open(d.lock.kind, d.lock.seed + 7919 * (ln[d.id] || 0), function (ok, away, fresh) {
    if (!ok && away) { if (fresh) ln[d.id] = (ln[d.id] || 0) + 1; return; } /* отошли: нетронутая задача ждёт, начатая сменится */
    if (ok) { A("play", "code_ok"); CUR.fs.doors[d.id] = 1; openDoor(d); sayq("Замок принял решение. Дверь открыта."); gainXP(14 + 8 * (d.lock.diff || 0)); }
    else { ln[d.id] = (ln[d.id] || 0) + 1; A("play", "term_err"); sayq("Замок не принял решение и сменил задачу: можно подойти снова."); if (LAB.combat) LAB.combat.noise(3); }
    if (LAB.oko && LAB.oko.react) LAB.oko.react(ok ? "puzzle_ok" : "puzzle_fail");
  }, { title: "Логический замок", diff: d.lock.diff });
}
/* (1.6) Отмычки — по виду помещения за дверью: жёлтая — служебные, синяя —
   серверные и узлы связи, красная — режимные и посты охраны, зелёная —
   медицинские блоки и лаборатории. Открывают дверь под ключ, код, пропуск
   или блокировку охраны без мини-игры; одна отмычка — одна дверь. */
var PICKS = { lockpick: "жёлтая", pick_b: "синяя", pick_r: "красная", pick_g: "зелёная" };
function pickFor(d) {
  var ri = d.lockChild != null && d.lockChild >= 0 ? d.lockChild : d.room;
  var rm = (CUR.fl.rooms && CUR.fl.rooms[ri]) || null;
  var t = rm ? String(rm.type || "") : "", nm = rm ? String(rm.name || "") : "";
  if (/server|comms|ailab|sequencer|switchboard|workroom|neuro|accdesk|chiefdesk|powerdesk|radio|telecom|x_serverniche|x_node|x_comms|x_switch|x_relay/.test(t) || /сервер|узел|узлов|связ|вычислит|данн|коммутац|радиорубк|телеметр|диспетч/i.test(nm)) return "pick_b";
  if (/arsenal|bastion|hq|guard|armor|ballistics|security|bunker|range|testbench|x_guardbooth|x_armory|x_security/.test(t) || /охран|арсенал|оружейн|режимн|бункер|стрельбищ|ОКО|безопасност|караул|допуск/i.test(nm)) return "pick_r";
  if (/med|surgery|isolator|genelab|incubator|vivarium|embryo|cloning|regen|sleeplab|lab|quarantine|decon|cryo|samples|x_medrec|x_lab|x_ward/.test(t) || /мед|лазарет|операц|изолятор|карантин|лаборатор|генет|инкубат|вивар|проб|реактив|крио|палат/i.test(nm)) return "pick_g";
  return "lockpick";
}
game.pickFor = pickFor;
game.PICKS = PICKS;
function usePick(d, pk) {
  if (!(G.inv[pk] > 0)) return;
  G.inv[pk]--; if (G.inv[pk] <= 0) delete G.inv[pk];
  A("play", "pry"); CUR.fs.doors[d.id] = 1; openDoor(d);
  sayq("Отмычка " + PICKS[pk] + " сработала: замок открыт." + (G.inv[pk] ? "" : " Отмычек этого цвета больше нет."));
  if (LAB.ach) LAB.ach.ev("pick", 1);
}
function circuitDoor(d) {
  UIx("closeAll");
  LAB.mini.relays(d.lock.n + (LAB.oko ? Math.min(1, LAB.oko.difficulty()) : 0), function (ok) {
    if (ok) { A("play", "code_ok"); CUR.fs.doors[d.id] = 1; openDoor(d); sayq("Схема погасла. Замок открыт."); gainXP(12); }
    else if (walkedAway()) say("Вы отошли от схемы. Замок как был.");
    else { A("play", "alarm_short"); say("Схема перегрелась. Попробуйте ещё раз."); if (LAB.combat) LAB.combat.noise(8); }
  }, { title: "Электронный замок", seed: d.lock.seed, ring: d.lock.n >= 6 });
}
function melodyDoor(d) {
  var m = G.melodies[melKey(d.id)];
  if (!m) { say("Мелодия неизвестна. Где-то на этом этаже радиоприёмник проигрывает её — найдите и прослушайте."); return; }
  UIx("closeAll");
  LAB.mini.melody(m, function (ok) {
    if (ok) { A("play", "code_ok"); CUR.fs.doors[d.id] = 1; openDoor(d); sayq("Мелодия совпала. Звуковой замок открыт."); gainXP(14); }
    else if (walkedAway()) say("Вы отошли от звукового замка.");
    else { A("play", "code_fail"); say("Замок не узнал мелодию. Ещё раз."); if (LAB.combat) LAB.combat.noise(6); }
  }, { title: "Звуковой замок", mirror: LAB.blockOf(G.L) === 3 });
}
function tryCode(d, code) {
  A("play", "keypad");
  if (code === d.lock.code) { A("play", "code_ok"); CUR.fs.doors[d.id] = 1; openDoor(d); sayq("Код принят."); }
  else { A("play", "code_fail"); say("Неверный код."); if (LAB.combat) LAB.combat.noise(5); }
}
function codeEntry(d) {
  UIx("closeAll");
  if (!LAB.mini) return;
  LAB.mini.code(function (code) { if (code) tryCode(d, code); }, { title: "Дверь" });
}
function hackDoor(d) {
  /* есть подходящая отмычка — предложить её вместо мини-игры (1.6) */
  var pk = pickFor(d);
  if ((G.inv[pk] || 0) > 0) {
    UIx("menu", "Взлом замка", [
      { label: "Открыть отмычкой — " + PICKS[pk] + " (" + G.inv[pk] + " шт.)", fn: function () { usePick(d, pk); } },
      { label: "Взламывать вручную: повторить сигналы", fn: function () { hackDoorMini(d); } },
      { label: "Назад", fn: function () {} }
    ]);
    return;
  }
  hackDoorMini(d);
}
function hackDoorMini(d) {
  var lv = d.lock.type === "card" ? d.lock.tier + 1 : 2 + Math.floor(G.L / 3);
  UIx("closeAll");
  LAB.mini.hack(hackLength(lv), function (ok) {
    if (ok) { A("play", "code_ok"); CUR.fs.doors[d.id] = 1; openDoor(d); sayq("Замок взломан."); gainXP(8); }
    else if (walkedAway()) say("Вы отняли руки от замка, не потревожив защиту.");
    else { A("play", "alarm_short"); say("Взлом не удался. Сработала тревога — враги рядом насторожились."); if (LAB.combat) LAB.combat.noise(10); }
  });
}
game.plural = plural;
game.doorMenu = doorMenu;
game.hackDoor = hackDoor;
game.roomAt = function (x, y) { return roomAt(x, y); };
game.hackLength = function (lv) { return hackLength(lv); };
game.autosaveSoon = function () { autosaveSoon(); };
game.openContainer = function (o) { openContainer(o); };
/* (3.5) отошли от мини-игры, не ошибившись (minigames.js, cancel): это не провал — без штрафа */
function walkedAway() { return !!(LAB.mini && LAB.mini.wasCancelled && LAB.mini.wasCancelled()); }
game.walkedAway = walkedAway;
function hackLength(lv) {
  var n = 3 + lv;
  if (LAB.heroStat("mind") >= 16) n--; /* (после 4.0) с прибавкой от плода */
  if (LAB.heroStat("mind") >= 24) n--;
  if (G.faction === "eng") n--;
  return Math.max(3, Math.min(9, n));
}
function secretMenu(d) {
  if (secretFound(d)) { doorMenu(d); return; } /* (3.5) тайник уже вскрыт — это просто дверь */
  UIx("menu", "Стена со сквозняком", [
    { label: "Простучать стену", fn: function () { revealSecret(d); } },
    { label: "Прислушаться", fn: function () { A("play", "draft"); say("За стеной пустота: звук шагов уходит в неё и возвращается глухим эхом."); } }
  ]);
}
function revealSecret(d) {
  /* (3.5) из старого окна «Что рядом» простучать можно было снова — и снова получить
     опыт и тайник в счёт: найденный тайник больше ничего не даёт */
  if (secretFound(d)) { say("Этот тайник уже вскрыт: проход открыт."); UIx("refresh"); return; }
  CUR.fs.secrets[d.id] = 1; CUR.fs.doors[d.id] = 2;
  G.stats.secrets++;
  if (LAB.ach) LAB.ach.ev("secret", 1);
  A("play", "secret_open");
  LAB.UI.fanfare();
  say("Панель поддалась — за ней тайный проход! Найдено тайников: " + G.stats.secrets + ".");
  journal("Найден тайник: уровень " + G.L + ", этаж " + G.F + ".");
  gainXP(25);
  checkQuests();
  UIx("refresh");
}
game.revealSecret = revealSecret;

/* ── ПРЕДМЕТЫ ОБСТАНОВКИ ── */
function objState(o) { var k = o.id; if (!CUR.fs.objs[k] || typeof CUR.fs.objs[k] !== "object") CUR.fs.objs[k] = {}; return CUR.fs.objs[k]; }
game.objState = objState;
function objMenu(o) {
  if (LAB.haunt && LAB.haunt.objMenu(o, function () { riftDeviceMenu(o); })) return;
  riftDeviceMenu(o);
}
function riftDeviceMenu(o) {
  if (LAB.rift && LAB.rift.objMenu(o, function () { operationDeviceMenu(o); })) return;
  operationDeviceMenu(o);
}
function operationDeviceMenu(o) {
  if (Q() && Q().operationTarget(o, function () { deviceMenu(o); })) return;
  deviceMenu(o);
}
function deviceMenu(o, standard) {
  if (game.gridOffline() && gridDevice(o)) { say(GRID_NOTICE); environmentMenu(); return; }
  if (!standard && Q() && Q().fieldTarget(o, function () { deviceMenu(o, true); })) return;
  var st = objState(o), name = objName(o), items = [];
  A("objUse", o);
  if (LAB.depths && LAB.depths.objMenu(o)) return; /* установки глубин под Ядром */
  if (LAB.deepSys && LAB.deepSys.objMenu(o)) return; /* (после 4.1) глубокие блоки: стенды испытаний, срезы, теневой торговец */
  if (LAB.zones && LAB.zones.objMenu(o)) return; /* кабинеты у коридоров: полки, доски, компьютеры, щиты (1.5) */
  if (o.type === "fx" && LAB.fixtures && LAB.fixtures.menu(o)) return; /* обстановка: диваны, турникеты, плиты… (1.5) */
  if (o.type === "corpse" && LAB.fixtures) { LAB.fixtures.corpseMenu(o); return; } /* тело: осмотреть, карманы, одежда, жетон */
  switch (o.type) {
    case "stairs_down": case "stairs_up": {
      if (stairBlocked(o) && LAB.rubble) { LAB.rubble.menu(o); return; } /* (3.0) завал: разобрать руками, домкратом или зарядом */
      var down = o.type === "stairs_down";
      items.push({ label: down ? "Спуститься по лестнице на этаж " + (G.F + 1) : "Подняться по лестнице на этаж " + (G.F - 1), fn: function () { useStairs(o); } });
      items.push({ label: "Прислушаться к пролёту", fn: function () { listenStairs(o); } });
      break;
    }
    case "gate_down":
      items.push({ label: G.gate[G.L] ? "Вставить шлюзовую ключ-карту и спуститься на уровень " + (G.L + 1) : "Спуститься на уровень " + (G.L + 1) + " — нужна шлюзовая ключ-карта", fn: function () { useGate(o); } });
      items.push({ label: "Прислушаться к шлюзу", fn: function () { A("play", "gate_hum"); say("За створками — гул шахты и далёкий лязг. Уровень " + (G.L + 1) + ": " + LAB.LEVELS[G.L + 1].name + ". Если спуститесь, шлюз за спиной запечатается."); } });
      break;
    case "gate_sealed":
      /* (3.7, нелогичность) под Ядром пришли Швом: наверху не створки шлюза, а сомкнувшийся край провала */
      if (seamBottom()) items.push({ label: G.L === 101 ? "Ощупать край Разлома" : "Ощупать край Шва", fn: function () { A("play", "gate_knock"); say(G.L === 101 ? "Край Разлома сомкнулся над головой: трещина затянулась камнем, и камень гудит голосом Истока. Наверх пути нет — только вниз." : "Край Шва сомкнулся над головой: скобы обрываются в камне, и камень гудит. Наверх пути нет — только вниз."); } });
      else items.push({ label: "Ощупать створки", fn: function () { A("play", "gate_knock"); say("Створки сведены намертво, засовы вошли в пазы. Наверх пути нет — только вниз."); } });
      break;
    case "elevator":
      items.push({ label: "Вызвать лифт", fn: function () { elevatorMenu(); } });
      break;
    case "wake":
      items.push({ label: "Ощупать капсулу", fn: function () { say("Ваша криокапсула. Крышка откинута, внутри ещё держится холод. На табличке выбито: «Испытуемый номер семь». Выход на поверхность закрыт карантином: путь один — вниз."); } });
      items.push({ label: "Отдохнуть в капсуле", fn: function () { LAB.capsule.menu(o); } });
      break;
    case "capsule": LAB.capsule.menu(o); return; /* музыка, чтение, сны (1.5) */
    case "supply": if (LAB.supply) { LAB.supply.postMenu(o); return; } break;
    case "terminal": terminalMenu(o); return;
    case "magnetron": magnetronMenu(o); return;
    case "positron": positronMenu(o); return;
    case "reactor": reactorMenu(o); return;
    case "express":
      items.push({ label: "Подняться на поверхность", fn: function () { UIx("ending", true); } });
      break;
    case "workbench": UIx("craft", o); return;
    case "chemlab": if (LAB.chem) { LAB.chem.open(o); return; } break; /* (3.0) химический стол */
    case "vending": vendingMenu(o); return;
    case "medst": medMenu(o); return;
    case "medvend": if (LAB.medic) { LAB.medic.vendMenu(o); return; } break; /* (2.6) у капсулы: аптечки и энергобатареи */
    case "charger": if (LAB.capsule) LAB.capsule.chargeMenu(true); return; /* (2.6) те же цены, что у капсулы */
    case "implantlab": if (LAB.implants) LAB.implants.station(o); return;
    case "hq": hqMenu(o); return;
    case "crate": case "locker": case "desk": case "corpse": case "safe":
      containerMenu(o); return;
    case "pc": if (LAB.office) { LAB.office.pcMenu(o); return; } break;
    case "radio": radioMenu(o); return;
    case "okoterm": okoMenu(o); return;
    case "puzzle": puzzleMenu(o); return;
    case "coffee": case "drinks": if (LAB.office) { LAB.office.drinkMenu(o); return; } break;
    case "snacks": if (LAB.office) { LAB.office.snackMenu(o); return; } break;
  }
  items.push({ label: "Осмотреть", fn: function () { say(LAB.fixtures ? LAB.fixtures.examine(o) : name + ". " + (LAB.OBJ[o.type] ? LAB.OBJ[o.type].desc : "")); } });
  UIx("menu", name, items);
}
game.objMenu = objMenu;

/* ── РАДИОПРИЁМНИК: эфир и мелодии звуковых замков ── */
function radioMenu(o) {
  var st = objState(o), items = [];
  A("play", "radio");
  if (o.melodyFor) items.push({ label: "Прослушать запись на плёнке", fn: function () {
    UIx("closeAll");
    say("Приёмник шипит, потом из него звучит короткая мелодия. Слушайте.");
    var mk0 = melKey(o.melodyFor);
    later(function () {
      var seq = o.melody.split("");
      var done = function () {
        G.melodies[mk0] = o.melody;
        say("«Эхо» запомнило мелодию: это ключ звукового замка двери «" + o.melodyRoom + "». У двери её надо сыграть самому — " + LAB.K("свайпами", "стрелками или цифрами") + ": " + LAB.mini.sigHelp() + ".");
      };
      /* (2.0) каждый звук — вместе со своей цифрой */
      LAB.mini.playSeq(seq, 0.3, function () { later(done, 300); });
    }, 2600);
  } });
  items.push({ label: "Слушать эфир", fn: function () { A("play", "radio"); say("Сквозь шум: " + rumor()); } });
  if(LAB.fourthHorn)items.push({id:"fourth-horn-radio",label:LAB.fourthHorn.radio(),fn:function(){LAB.fourthHorn.open();}});
  items.push({ label: "Осмотреть", fn: function () { say(LAB.OBJ.radio.desc); } });
  UIx("menu", "Радиоприёмник", items);
}
/* ── ГОВОРЯЩАЯ ПАНЕЛЬ ОКО: вопрос, разговор, глушение ── */
function okoMenu(o) {
  var st = objState(o), items = [];
  A("play", "term_on");
  items.push({ label: "Слушать ОКО", fn: function () { if (LAB.oko) LAB.oko.speak(Math.random() < 0.5 ? "taunt" : "riddle", true); } });
  if (!st.asked) items.push({ label: "Ответить на вопрос ОКО", fn: function () {
    /* (3.5) вопрос ОКО — одна попытка: из старого окна панели переспросить нельзя */
    if (st.asked) { say("ОКО уже задало свой вопрос и второй раз не спрашивает."); return; }
    var rd = riddleFor((o.seed || 7) + G.L * 31 + G.F, G.L);
    askRiddle(rd, "Вопрос ОКО", function (ok) {
      if (st.asked) return;
      st.asked = true;
      if (ok) {
        A("play", "term_ok");
        if (!CUR.fs.mapped) { mapFloor(); say("ОКО: «Верно». Панель передаёт в «Эхо» карту этажа. Подозрение ОКО к вам снизилось."); }
        else { var cr = LAB.credits(30, G.L, G.F); G.credits += cr; say("ОКО: «Верно». На ваш счёт переведено " + crW(cr) + ". Подозрение ОКО снизилось."); }
        gainXP(15); if (LAB.oko) LAB.oko.event("riddle_ok"); UIx("refresh");
      } else { A("play", "term_err"); say(LAB.i18n.text("ОКО: «Нет».") + " " + LAB.i18n.text("Подсказка, которую оно всё же даёт") + ": " + (LAB.clueLocale ? LAB.clueLocale.riddle(rd).hint : rd.hint)); if (LAB.oko) LAB.oko.event("riddle_fail"); }
    });
  } });
  if (!CUR.fs.okoBlind) items.push({ label: "Заглушить ОКО на этаже (взлом панели)", fn: function () {
    UIx("closeAll");
    LAB.mini.chain([
      function (next) { LAB.mini.bulls(3 + Math.min(1, okoDiff()), next, { title: "Ключ панели" }); },
      function (next) { LAB.mini.hack(hackLength(2 + Math.floor(Math.min(G.L, 20) / 4) + okoDiff()), next, { title: "Глушение" }); }
    ], function (ok) {
      if (!ok) { termFail(o, st, "Панель отвергла ключ."); return; }
      if (LAB.oko) LAB.oko.event("blind");
      A("play", "term_ok"); say("Панель замолчала. Камеры и уборщики этого этажа больше не докладывают ОКО."); gainXP(14);
    });
  } });
  items.push({ label: "Отойти", fn: function () { A("play", "term_off"); } });
  UIx("menu", "Панель ОКО", items);
}
/* ── СТЕНД С ГОЛОВОЛОМКОЙ: испытание на слух, за него — награда ── */
function puzzleMenu(o) {
  var st = objState(o);
  var hard=Math.min(3,Math.floor(G.L/20)), order=o.kind==="sort" && hard===1 && LAB.signalOrder;
  var boardId=order?[G.seed,G.L,G.F,o.id,o.seed].join("/"):null, mode=order && order.modeFor(boardId);
  if (st.solved) { say(order?order.tr("solved"):"Стенд погашен: испытание пройдено."); return; }
  var kinds = { sort: "настройка частот", relays: "схема реле", bulls: "подбор ключа", riddle: "загадка" };
  if (LAB.puzzles) for (var pk in LAB.puzzles.NAMES) kinds[pk] = LAB.puzzles.NAMES[pk];
  var dw = o.diff != null && LAB.puzzles && LAB.puzzles.hasDiff && LAB.puzzles.hasDiff(o.kind) ? ", " + ["простая", "средняя", "сложная"][o.diff] : "";
  UIx("menu", order?order.tr("stand")+": "+order.modeName(mode):"Стенд испытаний: " + (kinds[o.kind] || "головоломка") + dw, [
    { label: order?order.tr("start"):"Пройти испытание", fn: function () {
      var done = function (ok, away, fresh) {
        if (st.solved) return; /* (3.5) награда стенда — один раз */
        /* (3.6) просто отошли от задачи — не провал; начатая задача в следующий раз сменится */
        if (!ok && away) { if (fresh) st.pzN = (st.pzN || 0) + 1; return; }
        if (LAB.oko && LAB.oko.react) LAB.oko.react(ok ? "puzzle_ok" : "puzzle_fail");
        /* (3.6) попытки кончились — у стенда новая задача того же вида: задачи окна, реле и
           загадки — по зерну стенда (новое зерно — новая задача), настройка частот и подбор
           ключа и так всякий раз новые */
        if (!ok) { st.pzN = (st.pzN || 0) + 1; A("play", "term_err"); say(order?order.tr("retry"):"Стенд гаснет и снова загорается — с новой задачей: можно попробовать ещё раз."); return; }
        st.solved = true; A("play", "term_ok"); LAB.UI.fanfare(); gainXP(18 + 10 * (o.diff || 0)); checkQuests();
        var loot = (o.loot || []).slice(); loot.forEach(function (it, k) { if (!it.id) it.id = o.id + "-p" + k; });
        /* (2.0) за среднюю и сложную задачу — премия кредитами */
        var prize = o.diff ? LAB.credits(15 * o.diff, G.L, G.F) : 0;
        if (prize) G.credits += prize;
        var found=loot.map(function(it){return giveItem(it);}).join(" ");
        if(order)say(order.tr("won")+" "+(loot.length?order.tr("found")+": "+found:order.tr("empty"))+(prize?" "+order.tr("prize")+": "+prize+".":""));
        else say("Испытание пройдено! Лоток стенда открылся. " + (loot.length ? "Найдено: " + found : "Внутри пусто.") + (prize ? " Премия за сложность: " + prize + " " + plural(prize, "кредит", "кредита", "кредитов") + "." : ""));
        UIx("refresh"); autosaveSoon();
      };
      UIx("closeAll");
      if (o.kind === "sort") LAB.mini.sortTones(4 + hard, done, order?{orderMode:mode,boardId:boardId,attempt:st.pzN||0}:{title:"Настройка частот"});
      else if (o.kind === "relays") LAB.mini.relays(4 + hard, done, { title: "Схема реле", seed: (o.seed || 1) + 7919 * (st.pzN || 0) });
      else if (o.kind === "bulls") LAB.mini.bulls(3 + (hard >= 2 ? 1 : 0), done, { title: "Подбор ключа" });
      else if (LAB.puzzles && LAB.puzzles.has(o.kind)) LAB.puzzles.open(o.kind, (o.seed || 1) + 7919 * (st.pzN || 0), done, { title: "Стенд испытаний", diff: o.diff });
      else askRiddle(riddleFor((o.seed || 1) + 7919 * (st.pzN || 0), G.L), "Загадка стенда", done);
    } },
    { label: order?order.tr("inspect"):"Осмотреть", fn: function () { say(order?order.tr("help"):LAB.OBJ.puzzle.desc); } }
  ]);
}

function listenStairs(o) {
  var L = G.L, F = o.type === "stairs_down" ? G.F + 1 : G.F - 1;
  if (F < 1 || F > LAB.floorCount(L)) { say("Тишина."); return; }
  var fl = LAB.getFloor(G.seed, L, F);
  /* (3.7, нелогичность) слышно тех, кто там жив сейчас: зачищенный этаж молчит, а присланные ОКО — слышны
     (прежде считался исходный план этажа); и снизу — только у лестницы вниз */
  var fx = G.fs[L + "-" + F], dead = function (d) { var e = fx && fx.foes[d.id]; return !!(e && e.dead); };
  var n = fl.foes.filter(function (d) { return !dead(d); }).length + (fx && fx.spawned ? fx.spawned.filter(function (d) { return !dead(d); }).length : 0), txt;
  var from = o.type === "stairs_down" ? "Снизу" : "Сверху";
  if (stairBlocked(o)) txt = "Пролёт завален: сквозь обломки едва слышен гул.";
  else if (!n) txt = from + " тихо, только вентиляция.";
  else txt = n > 8 ? "Оттуда слышно много шагов и голосов тварей. Там опасно." : n > 4 ? "Слышно движение и рык. Там кто-то есть." : "Еле слышны редкие шорохи.";
  A("play", "draft");
  say(txt);
}

/* ════════ ЛЕСТНИЦА: спуск и подъём шагами ════════
   Игрок сам идёт по ступеням: вперёд — дальше по лестнице, назад — обратно
   на этаж. Два пролёта и площадка между ними; сколько ступеней — не
   говорится. Пока игрок на лестнице, этажи ждут: враги не ходят. */
function useStairs(o) {
  /* (3.0) лифт возит только туда, где вы уже были: завал разбирают на месте (rubble.js) */
  if (stairBlocked(o)) { A("play", "rubble_hit"); if (LAB.rubble) LAB.rubble.menu(o); else say("Лестница завалена."); return; }
  var ch = LAB.combat && LAB.combat.chaser();
  if (ch) { say("За вами гонятся вплотную: " + ch.name.split(",")[0].toLowerCase() + " " + relDir(ch.x, ch.y) + ". На лестнице догонит — сначала оторвитесь или отбейтесь."); return; }
  var down = o.type === "stairs_down";
  UIx("closeAll");
  /* один и тот же пролёт сверху и снизу — одинаковой длины */
  var r = LAB.Rng(G.seed, "stair:" + G.L + ":" + (down ? G.F : G.F - 1));
  var f1 = r.int(5, 7), f2 = r.int(5, 7);
  G.stair = { down: down, k: 0, n: f1 + f2, land: f1, x: G.x, y: G.y };
  if (LAB.Sound && LAB.Sound.updatePositions) LAB.Sound.updatePositions();
  A("stairEnter", down);
  say((down ? "Вы ступаете на лестницу вниз." : "Вы ступаете на лестницу вверх.") + (G.tut.stairWalk || !hintsOn() ? "" : LAB.K(" Свайп вверх — дальше по ступеням, вниз — обратно. Держите палец — идёте без остановки.", " W — дальше по ступеням, S — обратно. Держите клавишу — идёте без остановки.")));
  G.tut.stairWalk = 1;
}
game.useStairs = useStairs;
function stairStep(dir, run) {
  var s = G.stair, now = Date.now();
  if (now - lastMove < (run ? 240 : 110) * game.coldFactor()) return false;
  if (dir === "W" || dir === "E") { A("bumpRail"); sayOnce("rail", "Перила.", 3000); return false; }
  lastMove = now;
  s.k += dir === "N" ? 1 : -1;
  if (s.k < 0) {
    G.stair = null;
    A("step", surfaceAt(G.x, G.y), run, false);
    say("Вы сошли с лестницы.");
    return false;
  }
  A("stairStep", s.down, s.k, s.n);
  G.stats.steps++;
  if (LAB.stats) LAB.stats.step();
  if (LAB.drone) LAB.drone.onStep();
  if (LAB.exo) LAB.exo.onStep(run);
  if (s.k === s.land && dir === "N") sayOnce("landing", "Площадка. Лестница поворачивает.", 4000);
  if (s.k >= s.n) {
    var down = s.down;
    G.stair = null;
    enterFloor(G.L, down ? G.F + 1 : G.F - 1, down ? "down" : "up");
    if (down && G.F > 1 && !G.tut.stairs && hintsOn()) { G.tut.stairs = 1; sayq("Лестницы на каждом этаже — в разных концах. Навигатор — " + LAB.K(LAB.gw("nav", "два пальца вправо"), "клавиша N") + " — подскажет путь."); }
    return false;
  }
  return true;
}
game.onStairs = function () { return !!G.stair; };
function stairsInfo() { say("Вы на лестнице " + (G.stair.down ? "вниз" : "вверх") + (G.stair.k >= G.stair.land ? ", за площадкой" : "") + ". " + LAB.K("Свайп вверх — дальше, вниз — обратно.", "W — дальше, S — обратно.")); }
/* Шлюз вниз: только с шлюзовой ключ-картой этого уровня, назад — никогда. */
function useGate(o) {
  if (!G.gate[G.L]) {
    A("play", "card_fail");
    say("Считыватель шлюза мигает красным. Нужна шлюзовая ключ-карта уровня " + G.L + ": " + (LAB.LEVELS[G.L].card === "hidden" ? "её спрятали где-то на этом этаже — слушайте маяк ключ-карты." : "её носит страж этого этажа."));
    return;
  }
  var chg = LAB.combat && LAB.combat.chaser();
  if (chg) { say("Шлюз не откроется, пока вплотную враг: " + chg.name.split(",")[0].toLowerCase() + " " + relDir(chg.x, chg.y) + "."); return; }
  UIx("menu", "Спуск на уровень " + (G.L + 1), [
    { label: "Спуститься. Назад пути не будет", fn: function () { descend(o); } },
    { label: "Остаться на этом уровне", fn: function () { say("Ключ-карта при вас. Шлюз подождёт."); } }
  ]);
}
/* Отложенное действие текущей игры: если за это время игрок вышел в меню
   или загрузил другую запись, оно не сработает. */
game.session = 0;
function later(fn, ms) { var s0 = game.session; return setTimeout(function () { if (s0 !== game.session || !game.entered) return; fn(); }, ms); }
game.later = later;
/* Новая игра или загрузка: отложенные фразы и история объявлений прежней игры не звучат. */
function freshSession() {
  noteCache = {}; /* тексты записок — свои у каждой игры (новая игра после прежней) */
  LAB.safe(function () { LAB.Speech.later = []; LAB.Speech.held = []; clearTimeout(LAB.Speech.heldTimer); LAB.Speech.heldTimer = null; });
  LAB.safe(function () { if (LAB.history && LAB.history.clear) LAB.history.clear(); });
}
function descend(o, seam) {
  var L0 = G.L;
  UIx("closeAll");
  A("gate", true);
  game.paused = true; game.descending = true;
  say(seam && L0 === 100 ? "Вы спускаетесь в Разлом. Трещина звенит, как натянутая струна, камень под руками тёплый и дрожит, а гул Истока уходит вверх и становится тише с каждым шагом." : seam ? "Вы спускаетесь по скобам в колодец Шва. Гул обнимает со всех сторон, металл под руками тёплый." : "Ключ-карта принята. Створки расходятся. Вы входите в шлюзовую камеру — и она уходит вниз.");
  later(function () {
    game.paused = false;
    var left = G.quests.filter(function (q) { return !q.done && q.type !== "main" && q.L === L0 && !q.cross; }); /* (3.5) поручения «уровнем ниже» — с собой */
    var go = function () {
      if (G.L !== L0) return; /* уже спустились */
      /* прошлый уровень недостижим: его этажи больше не храним (только теперь, когда
         герой внизу: автозапись во время страниц истории не вернёт старый уровень) */
      forgetLevel(L0);
      /* (3.5) доклад с этажа этого уровня, до которого так и не дошли, — уже не передать */
      var lost = G.quests.filter(function (q) { return !q.done && q.type === "deep" && q.tL === L0; });
      lost.forEach(function (q) { q.done = true; q.failed = true; });
      G.quests = G.quests.filter(function (q) { return q.done || q.type === "main" || q.L !== L0 || q.cross; });
      game.descending = false;
      enterFloor(L0 + 1, 1, "gatedown");
      var c = freeNear(findObj("capsule") || findObj("gate_sealed"));
      G.checkpoint = { L: G.L, F: 1, x: c[0], y: c[1] };
      A("gateSeal");
      sayq(seam && L0 === 100 ? "Над головой с тихим звоном смыкается край Разлома. Наверх пути нет." : seam ? "Над головой с гулом сходится край Шва. Наверх пути нет." : "За спиной с грохотом сходятся створки. Засовы входят в пазы. Пути наверх больше нет.");
      if (left.length) sayq("Невыполненные задания уровня " + L0 + " остались наверху.");
      lost.forEach(function (q) { sayq("Доклад для " + q.giverName + " не передан: до этажа " + q.tF + " уровня " + q.tL + " вы так и не дошли."); journal("Не выполнено: " + q.short + "."); });
      gainXP(60);
      journal("Спуск на уровень " + G.L + ": " + LAB.LEVELS[G.L].name + ". Путь наверх закрыт.");
      mainQuest();
      UIx("levelBanner");
      autosave();
    };
    /* конец блока: прощальные страницы блока и вступление следующего */
    var b0 = LAB.blockOf(L0), b1 = LAB.blockOf(L0 + 1), pages = [];
    if (b1 !== b0) {
      var B0 = LAB.BLOCKS[b0], B1 = LAB.BLOCKS[b1];
      if (B0 && B0.outro && B0.outro.length) pages = pages.concat(B0.outro);
      if (B1 && B1.intro && B1.intro.length) pages = pages.concat(B1.intro);
      G.blockSeen[b1] = 1;
    }
    if (pages.length) UIx("pages", pages, { title: b1 !== b0 && LAB.BLOCKS[b1] ? "Блок " + (LAB.roman ? LAB.roman(b1) : b1) + ". " + LAB.BLOCKS[b1].name : "", done: function () { UIx("showGame"); go(); } });
    else go();
  }, 5200);
}
/* Пройденный уровень (шлюз закрылся за спиной): его этажей больше не будет. Из записи уходят их
   состояние, (3.7) отметки «прочитано» у их вещей («1-4-i7», «mail:1-4:o3:0») и известные коды
   (они от дверей, сейфов и компьютеров тех этажей): всё это копилось в записи без предела.
   Документы остаются в архиве. */
function forgetLevel(L0) {
  Object.keys(G.fs).forEach(function (k) { if (k.indexOf(L0 + "-") === 0) delete G.fs[k]; });
  var nk = new RegExp("(^|:)" + L0 + "-\\d+(-|:|$)");
  Object.keys(G.notes).forEach(function (k) { if (nk.test(k)) delete G.notes[k]; });
  G.codes = {};
}
game.forgetLevel = forgetLevel;
/* Главная цель: своя для каждой части пути. */
function mainQuest() {
  var q = G.quests.filter(function (x) { return x.type === "main"; })[0];
  if (!q) { q = { id: "main", giver: "main", giverName: "Эхо", type: "main", done: false }; G.quests.unshift(q); }
  var L = G.L, b = LAB.blockOf(L), B = LAB.BLOCKS[b];
  if (L <= 10) { q.short = "спуститься в Ядро и остановить Разлом"; q.text = "Спуститься в Ядро, на самый нижний уровень «Ковчега», и остановить Разлом у пульта реактора «Исток»."; }
  else if (b === 1) { q.short = "спуститься по Шву туда, откуда идёт гул"; q.text = "Ключ у пульта «Истока» не заглушил реактор, а раскрыл Шов. Спуститься по нему туда, откуда идёт гул."; }
  else if (L > 100) { q.short = "идти вниз, к Ядру Разлома: " + (B && B.name ? "«" + B.name + "»" : "глубже"); q.text = "Граница ляжет только там, где Разлом кончается: у его ядра, на самом дне. Идти вниз. Сейчас путь лежит через " + (B && B.name ? "«" + B.name + "»" : "неизвестные уровни") + ". Срезы в тайных комнатах и подсобках уводят вниз сразу на много уровней."; }
  else { q.short = "идти вниз: " + (B && B.name ? "«" + B.name + "»" : "глубже"); q.text = "Идти вниз, к Истоку. Сейчас путь лежит через " + (B && B.name ? "«" + B.name + "»" : "неизвестные уровни") + "."; }
  q.L = L; q.F = LAB.floorCount(L);
}
game.mainQuest = mainQuest;

function elevatorMenu() {
  if (game.gridOffline()) { say(GRID_NOTICE); environmentMenu(); return; }
  if (!G.elev[G.L]) { A("play", "card_fail"); say("Панель лифта мигает: «Нужен пропуск лифта уровня " + G.L + "». Пропуск лифта лежит на втором этаже уровня — на полу или у кого-то на этаже."); /* (3.7, нелогичность) чаще у машин и тварей, чем у сотрудников */ return; }
  /* лифт возит только на этажи, где вы уже были: остальные для него закрыты —
     туда спускаются по лестнице; сколько этажей всего, игрок узнаёт сам */
  var items = [], focus = 0;
  Object.keys(G.visited).filter(function (k) { return k.indexOf(G.L + "-") === 0 && G.visited[k]; })
    .map(function (k) { return Number(k.split("-")[1]); })
    .filter(function (f) { return Number.isInteger(f) && f >= 1 && f <= LAB.floorCount(G.L); })
    .sort(function (a, b) { return a - b; }).forEach(function (FF) {
      if (!liftOk(G.L, FF)) return;
      var here = FF === G.F;
      if (here) focus = items.length;
      items.push({ label: "Этаж " + FF + (here ? " — вы здесь" : ""), disabled: here, why: "Вы на этом этаже.", fn: function () { ride(FF); } });
    });
  items.push({ label: "Другие этажи — недоступно: лифт возит только туда, где вы уже были", info: true, keep: true, fn: function () { LAB.UI.error(); say("Недоступно. На этажах, где вы ещё не были, лифт не останавливается: туда спускаются по лестнице."); } });
  A("play", "elev_call");
  UIx("menu", "Лифт уровня " + G.L + " — выберите этаж", items, { focus: focus });
  if (!G.tut.elev && hintsOn()) { G.tut.elev = 1; sayq("Лифт везёт только на этажи, где вы уже были. Остальные для него недоступны: туда — по лестнице. " + LAB.K("Свайп вправо или влево — выбрать этаж, двойное касание — ехать.", "Стрелки вверх и вниз — выбрать этаж, Enter — ехать.")); }
}
/* Лифт едет только на этаж, где герой уже был. */
function liftOk(L, F) { return !!G.visited[L + "-" + F]; }
game.liftOk = liftOk;
game.elevatorMenu = elevatorMenu;
game.ride = function (F) { return ride(F); };
function ride(F) {
  if (game.gridOffline()) { say(GRID_NOTICE); return false; }
  if (!liftOk(G.L, F)) { LAB.UI.error(); say("Недоступно: на этаже " + F + " вы ещё не были. Лифт туда не поедет — спускайтесь по лестнице."); return false; }
  if (F === G.F) { say("Вы на этом этаже."); return false; }
  var che = LAB.combat && LAB.combat.chaser();
  if (che) { say("Двери лифта не закроются: вплотную " + che.name.split(",")[0].toLowerCase() + " " + relDir(che.x, che.y) + "."); return; }
  UIx("closeAll");
  var n = Math.abs(F - G.F);
  var ms = Math.min(5000, 1600 + n * 260);
  A("elevRide", ms);
  game.paused = true;
  say("Лифт едет на этаж " + F + ".");
  later(function () { game.paused = false; enterFloor(G.L, F, "elev"); }, ms);
}

/* ── ТЕРМИНАЛЫ ── */
function terminalProtected(o) {
  if (o.sub !== "sec" || G.L < 2) return false;
  return (LAB.hash32(o.id + CUR.key) % 3) === 0;
}
function terminalMenu(o) {
  tutor("terminal");
  var st = objState(o);
  A("play", "term_on");
  /* (3.5) после провала взлома терминал заблокирован минуту — и дольше, пока на этаже
     тревога и машины ищут взломщика: отсидеться рядом в кресле не выйдет */
  var lockAl = !!st.lockUntil && LAB.oko && LAB.oko.level && LAB.oko.level() >= 2;
  if (st.lockUntil && (st.lockUntil > Date.now() || lockAl)) { A("play", "term_err"); say(objName(o) + " заблокирован ОКО после неудачного взлома. " + (lockAl ? "Пока на этаже тревога и машины ищут взломщика, блокировку не снимут." : "Экран мигает: «Повторите позже».")); return; }
  if (st.lockUntil) st.lockUntil = 0;
  if (terminalProtected(o) && !st.hacked) {
    UIx("menu", objName(o) + " — защищён паролем", [
      { label: LAB.K("Взломать (повторите сигналы жестами)", "Взломать (повторите сигналы стрелками)"), fn: function () {
        UIx("closeAll");
        LAB.mini.hack(hackLength(1 + Math.floor(Math.min(G.L, 20) / 2) + okoDiff()), function (ok) {
          if (ok) { st.hacked = true; A("play", "term_ok"); gainXP(10); sayq("Доступ получен."); checkQuests(); if (LAB.oko) LAB.oko.event("terminal_hack", { x: o.x, y: o.y, o: o }); terminalMenu(o); }
          else termFail(o, st, "Доступ запрещён.");
        });
      } },
      /* (3.5) или подобрать пароль по словарю (puzzles3.js): терминал отвечает, сколько букв
         совпало. Три неверных — та же тревога и блокировка, что и при неудачном взломе.
         Отошли после неверной попытки — терминал меняет пароль и словарь: подсказки
         прошлого подхода не помогут, а попытки не копятся заново */
      LAB.puzzles && LAB.puzzles.has("termhack") ? { label: "Подобрать пароль по словарю (логическая задача)", fn: function () {
        UIx("closeAll");
        var dd = G.L <= 5 ? 0 : G.L <= 30 ? 1 : 2;
        LAB.puzzles.open("termhack", (LAB.hash32(o.id + ":" + CUR.key + ":" + (st.dictN || 0)) % 99991) + 1, function (ok, away, fresh) {
          if (ok) { st.hacked = true; A("play", "term_ok"); gainXP(10 + 4 * dd); sayq("Доступ получен."); checkQuests(); if (LAB.oko) LAB.oko.event("terminal_hack", { x: o.x, y: o.y, o: o }); terminalMenu(o); }
          else if (away) {
            if (fresh) { st.dictN = (st.dictN || 0) + 1; say("Вы отходите. Терминал записал попытку и сменил пароль: в следующий раз — другой словарь."); }
            else say("Вы отходите. Терминал ждёт пароля.");
          }
          else termFail(o, st, "Три неверных пароля.");
        }, { title: objName(o), diff: dd });
      } } : null,
      { label: "Отойти", fn: function () {} }
    ]);
    say(objName(o) + ". Терминал защищён паролем.");
    return;
  }
  var items = [];
  var iso = st.isoUntil && st.isoUntil > (CUR.fs.okoT || 0) ? Math.ceil((st.isoUntil - (CUR.fs.okoT || 0)) / 2) : 0;
  items.push({ label: "Журналы и сообщения", fn: function () { terminalLogs(o); } });
  if (Q()) {
    items.push({ label: "Полевые задания этажа", fn: function () { Q().fieldBoard(o); } });
    items.push({ label: "Операции комплекса", fn: function () { Q().operationBoard(o); } });
  }
  var riftBoard = LAB.rift && LAB.rift.boardRow(o);
  if (riftBoard) items.push(riftBoard);
  if (o.sub === "sec") items.push({ label: "Журнал безопасности ОКО: режим этажа — " + (LAB.oko ? LAB.oko.levelName() : "?"), fn: function () { UIx("note", "Журнал безопасности ОКО", "Режим этажа: " + (LAB.oko ? LAB.oko.levelName() : "?") + ". " + (LAB.oko ? LAB.oko.logText(14) : "")); } });
  /* (3.2) «Механизм»: Счетовод ОКО торгуется — передышка от волн или забытое подозрение за кредиты */
  if (o.sub === "sec" && LAB.okoForms && LAB.okoForms.dealsOpen()) items.push({ label: "Сделка со Счетоводом ОКО", fn: function () { LAB.okoForms.dealMenu(); } });
  /* карта этажа — только в терминалах безопасности и научных */
  if (o.sub === "sec" || o.sub === "sci") items.push({ label: CUR.fs.mapped ? "Карта этажа (уже загружена)" : "Загрузить карту этажа в навигатор", fn: function () {
    if (CUR.fs.mapped) { say("Карта этажа уже в «Эхо»: навигатор ведёт до лестниц и шлюза."); return; }
    mapFloor();
    A("play", "term_ok"); say("Карта этажа загружена в «Эхо». Теперь навигатор сразу описывает весь путь к лестницам, шлюзу и известным помещениям."); UIx("refresh");
  } });
  if (o.sub === "sec") {
    if (CUR.fl.lockList.some(function (c) { return CUR.fl.locks[c] && CUR.fl.locks[c].type === "lockdown"; }))
      items.push({ label: CUR.fs.lockdown ? "Блокировка дверей снята" : "Снять блокировку дверей (взлом протокола охраны)", fn: function () {
        if (CUR.fs.lockdown) { say("Блокировка уже снята."); return; }
        UIx("closeAll");
        LAB.mini.hack(hackLength(1 + Math.floor(Math.min(G.L, 20) / 3) + okoDiff()), function (ok) {
          if (!ok) { termFail(o, st, "Протокол охраны отверг команду."); return; }
          CUR.fs.lockdown = true; A("play", "term_ok"); A("play", "door_unlock");
          say("Блокировка охраны снята. Двери с блокировкой на этом этаже открываются."); gainXP(6); checkQuests();
          if (LAB.oko) LAB.oko.event("lockdown", { x: o.x, y: o.y });
        }, { title: "Протокол охраны" });
      } });
    /* (1.5) Оборонная сеть доступна всегда: камеры, турели, тревога. Прежде
       без турелей на этаже пункт был серым, а изоляция сегмента ОКО
       выключала все защитные функции — и казалось, что сеть не работает. */
    if (iso) items.push({ label: "Оборонная сеть: ОКО временно отрезало этот терминал (изоляция сегмента), вернёт его примерно через " + iso + " " + plural(iso, "секунду", "секунды", "секунд") + " игры. Обойти изоляцию или подождать", fn: function () { isoMenu(o, st); } });
    else items.push({ label: "Оборонная сеть этажа: " + defenseLine(), fn: function () { defenseMenu(o, st); } });
    if (!iso) items.push({ label: CUR.fs.robots ? "Роботы перепрошиты" : "Перепрошить роботов этажа (настройка частот и взлом)", fn: function () {
      if (CUR.fs.robots) { say("Роботы этажа уже не враждебны."); return; }
      UIx("closeAll");
      var dif = okoDiff();
      LAB.mini.chain([
        function (next) { LAB.mini.sortTones(4 + Math.min(3, Math.floor(G.L / 20) + dif), next, { title: "Частоты прошивки" }); },
        function (next) { LAB.mini.hack(hackLength(3 + Math.floor(Math.min(G.L, 20) / 2) + dif), next, { title: "Перепрошивка" }); }
      ], function (ok) {
        if (ok) {
          CUR.fs.robots = true;
          var rc = LAB.combat ? LAB.combat.robotsCalm() : { boss: 0, dropped: 0 };
          A("play", "term_ok");
          say("Прошивка ОКО на этом этаже переписана. Роботы этажа вас больше не трогают." + (rc.dropped ? " Перепрошитые машины выложили то, что несли: слушайте маяки вещей." : "") + (rc.boss ? " Страж уровня чужую прошивку не принял — он по-прежнему враг." : ""));
          gainXP(20); checkQuests(); if (LAB.oko) LAB.oko.event("robots", { x: o.x, y: o.y });
        }
        else termFail(o, st, "Перепрошивка сорвалась.");
      });
    } });
  }
  if (o.codeFor) items.push({ label: "Коды доступа этажа", fn: function () { G.codes[o.code] = o.codeRoom; A("play", "term_beep"); say("В базе кодов: дверь «" + o.codeRoom + "» — код " + o.code.split("").join(" ") + ". Код записан в инвентарь: «Пропуска и ключи», «Известные коды». Набирать его у двери — самому."); } });
  if (o.sub === "sci") items.push({ label: objState(o).data ? "Данные уже скачаны" : "Скачать исследовательские данные", fn: function () {
    if (st.data) { say("Данные уже скачаны."); return; }
    st.data = true; var cr = LAB.credits(15 + Math.min(G.L, 10) * 5, G.L, 1) ; G.credits += cr; A("play", "term_ok"); say("Данные проекта скопированы в «Эхо». За них дадут " + crW(cr) + " — уже начислено."); gainXP(8); checkQuests();
  } });
  if (o.sub === "eng") items.push({ label: "Состояние энергосистемы", fn: function () {
    var t = CUR.fl.needPower ? (CUR.fs.power ? "Питание этажа восстановлено." : "Этаж частично обесточен: силовые двери закрыты. Магнетронная установка ждёт настройки.") : "Питание этажа в норме.";
    if (CUR.fl.needRubble) t += CUR.fs.rubble ? " Завалы расчищены." : " Есть завал: его снесёт аннигиляционный импульс позитронной установки.";
    say(t);
  } });
  items.push({ label: "Связь: перехваченные переговоры", fn: function () { A("play", "radio"); say(rumor()); } });
  items.push({ label: "Выйти из терминала", fn: function () { A("play", "term_off"); } });
  UIx("menu", objName(o), items);
}
function okoDiff() { return LAB.oko ? LAB.oko.difficulty() : 0; }
/* Неудачный взлом: ОКО пеленгует, терминал блокируется на минуту. */
function termFail(o, st, why) {
  if (LAB.mini && LAB.mini.wasCancelled && LAB.mini.wasCancelled()) { say("Взлом прерван. Вы отошли от терминала до того, как защита сработала."); if (LAB.oko) LAB.oko.heat(2); return; }
  A("play", "term_err");
  st.lockUntil = Date.now() + 60000;
  say(why + " Сработала тревога: ОКО знает, где вы. Терминал заблокирован — на минуту и пока не кончится тревога.");
  CUR.fs.turretAlert = true;
  if (LAB.combat) LAB.combat.noise(14);
  if (LAB.oko) LAB.oko.event("hack_fail", { x: o.x, y: o.y });
}
function turretStatus() {
  var m = CUR.fs.turretMode;
  var fixing = CUR.fs.repairAt || (LAB.combat && LAB.combat.repairers && LAB.combat.repairers().length);
  return m === "off" ? "отключены" + (fixing ? ", ОКО шлёт ремонтника" : "") : m === "ours" ? "перехвачены, бьют по врагам" + (CUR.fs.counterAt ? ", ОКО готовит контрвзлом" : "") : "под контролем ОКО";
}
/* Оборонная сеть: отключить (схема реле питания) или перехватить (подбор
   ключа ОКО и схема реле). Сложность растёт с глубиной и с тем, как часто
   вы уже взламывали ОКО. */
function turretMenu(o, st) {
  var mode = CUR.fs.turretMode || "on", dif = okoDiff(), Lb = Math.min(20, ((G.L - 1) % 20) + 1), blk = LAB.blockOf(G.L);
  var nRel = Math.min(8, 4 + Math.floor(Lb / 8) + Math.floor(blk / 2) + (dif > 1 ? 1 : 0)), keyLen = Math.min(5, 3 + (blk >= 3 ? 1 : 0) + (dif >= 3 ? 1 : 0));
  var items = [];
  if (mode !== "off") items.push({ label: "Отключить турели: погасить схему реле питания (" + nRel + " реле)", fn: function () {
    UIx("closeAll");
    LAB.mini.relays(nRel, function (ok) {
      if (!ok) { termFail(o, st, "Схема питания перегрелась."); return; }
      if (LAB.combat) LAB.combat.turretsOff();
      CUR.fs.counterAt = 0;
      A("play", "power_off"); A("play", "term_ok"); say("Питание турелей этажа снято. Турели замолчали." + (LAB.oko && LAB.oko.difficulty() >= 1 ? " ОКО может запустить резервный контур: разомкните его здесь же." : "")); netXp("turoff", 10);
      if (LAB.oko) LAB.oko.event("turret_off", { x: o.x, y: o.y });
    }, { title: "Питание турелей", ring: nRel >= 6 });
  } });
  if (mode !== "ours") items.push({ label: "Перехватить турели: подобрать ключ ОКО (" + keyLen + " цифры) и погасить схему", fn: function () {
    UIx("closeAll");
    LAB.mini.chain([
      function (next) { LAB.mini.bulls(keyLen, next, { title: "Ключ оборонной сети" }); },
      function (next) { LAB.mini.relays(Math.max(3, nRel - 1), next, { title: "Схема опознавания своих", ring: nRel >= 7 }); }
    ], function (ok) {
      if (!ok) { termFail(o, st, "Оборонная сеть отвергла ключ."); return; }
      if (LAB.combat) LAB.combat.turretsOurs();
      CUR.fs.repairAt = 0;
      A("play", "term_ok"); say("Турели этажа ваши: теперь они бьют по роботам и тварям на своей линии. ОКО попытается вернуть их — перехват можно закрепить здесь же."); netXp("turours", 18);
      if (LAB.oko) LAB.oko.event("turret_hack", { x: o.x, y: o.y });
    });
  } });
  /* служебный ключ ОКО не отключает оборону целиком: он открывает команды
     отдельным турелям — по одной на ключ */
  if ((G.inv.okokey || 0) > 0 && LAB.combat) items.push({ label: "Служебный ключ ОКО (" + G.inv.okokey + " шт.): команда одной турели", fn: function () { keyTurretList(o); } });
  if (mode === "off" && CUR.fs.backupAt && !CUR.fs.cutHold) items.push({ label: "Разомкнуть резервный контур турелей: удержать ритм реле", fn: function () {
    UIx("closeAll");
    LAB.mini.rhythm(3 + Math.min(2, dif), function (ok) {
      if (!ok && walkedAway()) { say("Вы отошли от контура. Он под током, как и был."); return; }
      if (!ok) { say("Ритм сбился: резервный контур остался под током."); if (LAB.oko) LAB.oko.heat(4); return; }
      CUR.fs.cutHold = true; A("play", "term_ok"); say("Резервный контур разомкнут: турели не оживут сами. Ремонтников ОКО это не остановит.");
    });
  } });
  if (mode === "ours") items.push({ label: "Закрепить перехват: удержать ритм шифрования", fn: function () {
    UIx("closeAll");
    LAB.mini.rhythm(3 + Math.min(2, dif), function (ok) {
      if (!ok && walkedAway()) { say("Вы отошли от шифрования. Перехват держится, но не закреплён."); return; }
      if (!ok) { say("Ритм сбился. ОКО ближе к своим турелям."); if (LAB.oko) LAB.oko.heat(5); return; }
      A("play", "term_ok"); say("Шифрование удержано: ОКО отложило контрвзлом."); if (LAB.oko) LAB.oko.event("turret_hold");
    });
  } });
  items.push({ label: "Состояние сети", keep: true, fn: function () { say("Турелей на этаже: " + (LAB.combat ? LAB.combat.turretsLeft() : 0) + ". Сейчас: " + turretStatus() + ". " + (dif ? "ОКО усложнило протоколы после прошлых взломов." : "Протоколы обычные.")); } });
  items.push({ label: "Назад", fn: function () { defenseMenu(o, st); } });
  UIx("menu", "Турели этажа", items);
}
/* ── ОБОРОННАЯ СЕТЬ ЭТАЖА (1.5) ──
   Камеры (петля записи, снятое питание, перепрошивка), турели, тревога.
   Всё, что вы делаете с сетью, ОКО потом возвращает: петлю замечает,
   когда она кончается, чужую прошивку стирает проверкой целостности,
   к обесточенной камере шлёт ремонтника, сброшенную тревогу поднимает
   снова, если вас увидят. */
function camWord(k) { return k === "off" ? "обесточена" : k === "ours" ? "перепрошита, докладывает «чисто»" : k === "loop" ? "на петле записи" : "смотрит для ОКО"; }
function camLine() {
  var cb = LAB.combat, cs = cb && cb.cams ? cb.cams() : [], nb = cb && cb.camsBroken ? cb.camsBroken() : 0;
  if (!cs.length) return nb ? "камер нет: все " + nb + " разбиты" : "камер нет";
  var by = { on: 0, loop: 0, ours: 0, off: 0 };
  cs.forEach(function (f) { by[cb.camState(f)]++; });
  var p = [];
  if (by.on) p.push("смотрят " + by.on); if (by.loop) p.push("на петле " + by.loop); if (by.ours) p.push("ваших " + by.ours); if (by.off) p.push("обесточено " + by.off);
  if (nb) p.push("разбито " + nb);
  return cs.length + " " + plural(cs.length, "камера", "камеры", "камер") + " (" + p.join(", ") + ")";
}
function defenseLine() {
  var nT = LAB.combat ? LAB.combat.turretsLeft() : 0;
  return camLine() + "; " + (nT ? nT + " " + plural(nT, "турель", "турели", "турелей") + ", " + turretStatus() : "турелей нет") + (LAB.oko ? "; режим — " + LAB.oko.levelName() : "");
}
/* Сколько тактов ОКО (полсекунды) держится петля или прошивка: глубже и после частых взломов — меньше. */
function camTicks(base) { var dif = okoDiff(), blk = LAB.blockOf(G.L); return Math.max(40, Math.round(base * (1 - 0.08 * dif - 0.03 * (blk - 1)) + Math.random() * base * 0.25)); }
/* (3.7, нелогичность) в пошаговом бою такт ОКО — ход (combat.js, spendTurns): глушилка «на шестьдесят
   секунд» там действует сто двадцать ходов — и сроки называются ходами */
function secs(t) {
  if (S.turnBased) { var n = Math.max(1, Math.round(t)); return n + " " + plural(n, "ход", "хода", "ходов"); }
  var s = Math.round(t / 2); return s + " " + plural(s, "секунду", "секунды", "секунд");
}
function defenseMenu(o, st) {
  var cb = LAB.combat, items = [], nT = cb ? cb.turretsLeft() : 0, cs = cb && cb.cams ? cb.cams() : [];
  /* (2.2) чего на этаже нет — сведения, а не «недоступно»: сеть работает, управлять здесь просто нечем */
  if (cs.length) items.push({ label: "Камеры этажа: " + camLine(), fn: function () { camerasMenu(o, st); } });
  else items.push({ label: "Камеры: " + camLine() + " — управлять нечем", info: true, keep: true, fn: function () { say(cb && cb.camsBroken && cb.camsBroken() ? "Все камеры этажа разбиты: ОКО видит здесь только глазами машин." : "На этом этаже ОКО не повесило камер: оно видит только глазами машин и слышит датчиками."); } });
  if (nT) items.push({ label: "Турели этажа: " + nT + ", " + turretStatus(), fn: function () { turretMenu(o, st); } });
  else items.push({ label: "Турели: на этаже их нет — управлять нечем", info: true, keep: true, fn: function () { say("Турелей на этом этаже нет — ни отключать, ни перехватывать нечего. Камеры и тревога — здесь же."); } });
  var lv = LAB.oko ? LAB.oko.level() : 0;
  if (lv >= 2 && lv <= 5) items.push({ label: "Сбросить тревогу: подменить доклады сенсоров (подбор ключа и взлом)", fn: function () {
    UIx("closeAll");
    var dif = okoDiff();
    LAB.mini.chain([
      function (next) { LAB.mini.bulls(Math.min(5, 3 + (dif >= 2 ? 1 : 0)), next, { title: "Ключ сенсоров" }); },
      function (next) { LAB.mini.hack(hackLength(2 + Math.floor(Math.min(G.L, 20) / 4) + dif), next, { title: "Подмена докладов" }); }
    ], function (ok) {
      if (!ok) { termFail(o, st, "Сенсоры отвергли подмену."); return; }
      if (LAB.oko) { LAB.oko.setLevel(6, "доклады сенсоров подменены с терминала"); LAB.oko.event("alarm_reset", { x: o.x, y: o.y }); }
      A("play", "term_ok"); say("Доклады сенсоров подменены: ОКО потеряло вас и проверяет последнее место, где видело. Уходите оттуда — увидят снова, тревога вернётся."); netXp("reset", 12);
    });
  } });
  items.push({ label: "Состояние сети", keep: true, fn: function () { say("Оборонная сеть этажа: " + defenseLine() + ". " + (okoDiff() ? "ОКО усложнило протоколы после прошлых взломов." : "Протоколы обычные.")); } });
  items.push({ label: "Назад", fn: function () { terminalMenu(o); } });
  UIx("menu", "Оборонная сеть этажа", items);
}
/* Изоляция сегмента: подождать или обойти (взлом маршрутизации). */
function isoMenu(o, st) {
  var iso = st.isoUntil && st.isoUntil > (CUR.fs.okoT || 0) ? Math.ceil((st.isoUntil - (CUR.fs.okoT || 0)) / 2) : 0;
  if (!iso) { defenseMenu(o, st); return; }
  UIx("menu", "Сегмент изолирован", [
    { label: "Обойти изоляцию: перехватить маршрутизацию (взлом)", fn: function () {
      UIx("closeAll");
      LAB.mini.hack(hackLength(3 + Math.floor(Math.min(G.L, 20) / 3) + okoDiff()), function (ok) {
        if (!ok) { termFail(o, st, "Маршрутизатор отверг подмену."); return; }
        st.isoUntil = 0; A("play", "term_ok"); netXp("iso" + o.id, 8);
        if (LAB.oko) LAB.oko.event("iso_bypass", { x: o.x, y: o.y });
        say("Изоляция обойдена: терминал снова в оборонной сети. ОКО это заметило.");
        defenseMenu(o, st);
      }, { title: "Маршрутизация" });
    } },
    { label: "Подождать: ОКО вернёт терминал примерно через " + iso + " " + plural(iso, "секунду", "секунды", "секунд") + " игры — «Эхо» скажет, когда", fn: function () { say("Окно закрыто, время идёт. Когда ОКО вернёт терминал в оборонную сеть, «Эхо» скажет — и тогда подойдите к нему снова."); } },
    { label: "Назад", fn: function () { terminalMenu(o); } }
  ]);
}
/* Камеры этажа с терминала: все сразу или каждая по отдельности. */
function camerasMenu(o, st) {
  var cb = LAB.combat, cs = cb.cams().slice(), dif = okoDiff();
  cs.sort(function (a, b) { return (Math.abs(a.x - G.x) + Math.abs(a.y - G.y)) - (Math.abs(b.x - G.x) + Math.abs(b.y - G.y)); });
  var items = [];
  var live = cs.filter(function (f) { return cb.camState(f) !== "off"; });
  if (live.length) items.push({ label: "Закольцевать запись всех камер: ОКО на время видит пустые коридоры (частоты и взлом)", fn: function () {
    UIx("closeAll");
    LAB.mini.chain([
      function (next) { LAB.mini.sortTones(4 + Math.min(2, dif + Math.floor(G.L / 30)), next, { title: "Частоты видеопотока" }); },
      function (next) { LAB.mini.hack(hackLength(2 + Math.floor(Math.min(G.L, 20) / 3) + dif), next, { title: "Петля записи" }); }
    ], function (ok) {
      if (!ok) { termFail(o, st, "Видеосервер заметил подмену."); return; }
      var t = camTicks(110);
      cb.cams().forEach(function (f) { if (cb.camState(f) !== "off") cb.camSet(f, "loop", t); });
      A("play", "term_ok"); netXp("camsloop", 12); checkQuests();
      say("Запись всех камер этажа закольцована: примерно " + secs(t) + " ОКО видит пустые коридоры. Потом заметит петлю и перезапустит камеры.");
      if (LAB.oko) LAB.oko.event("cam_loop", { all: true, x: o.x, y: o.y });
    });
  } });
  if (live.length) items.push({ label: "Перепрошить все камеры этажа: докладывают «чисто» и подсказывают вам о машинах (ключ, частоты и взлом)", fn: function () {
    UIx("closeAll");
    LAB.mini.chain([
      function (next) { LAB.mini.bulls(Math.min(5, 3 + (dif >= 2 ? 1 : 0) + (G.L >= 40 ? 1 : 0)), next, { title: "Ключ видеосервера" }); },
      function (next) { LAB.mini.sortTones(5 + Math.min(2, dif), next, { title: "Частоты прошивки камер" }); },
      function (next) { LAB.mini.hack(hackLength(3 + Math.floor(Math.min(G.L, 20) / 2) + dif), next, { title: "Прошивка камер" }); }
    ], function (ok) {
      if (!ok) { termFail(o, st, "Прошивка камер сорвалась."); return; }
      var t = camTicks(300);
      cb.cams().forEach(function (f) { if (cb.camState(f) !== "off") cb.camSet(f, "ours", t); });
      A("play", "term_ok"); netXp("camsours", 20); checkQuests();
      say("Камеры этажа перепрошиты: примерно " + secs(t) + " они докладывают «чисто», а вам говорят, кого видят. Потом проверка целостности ОКО сотрёт прошивку.");
      if (LAB.oko) LAB.oko.event("cam_flash", { all: true, x: o.x, y: o.y });
    });
  } });
  cs.forEach(function (f) {
    var rr = roomAt(f.x, f.y); /* (2.2) камера в помещении — с его названием */
    items.push({ label: f.name.split(",")[0] + (rr ? " в помещении «" + rr.name + "»" : "") + " " + relDir(f.x, f.y) + ": " + camWord(cb.camState(f)), fn: function () { cameraRemote(o, st, f); } });
  });
  items.push({ label: "Назад", fn: function () { defenseMenu(o, st); } });
  UIx("menu", "Камеры этажа", items);
}
/* Одна камера с терминала. */
function cameraRemote(o, st, f) {
  var cb = LAB.combat, dif = okoDiff(), k = cb.camState(f), items = [];
  if (k !== "off") {
    items.push({ label: "Закольцевать её запись (взлом)", fn: function () {
      UIx("closeAll");
      LAB.mini.hack(hackLength(1 + Math.floor(Math.min(G.L, 20) / 4) + dif), function (ok) {
        if (!ok) { termFail(o, st, "Камера сбросила подключение."); return; }
        var t = camTicks(120); cb.camSet(f, "loop", t); A("play", "term_ok"); netXp("cam" + f.id + "loop", 5);
        say("Камера " + relDir(f.x, f.y) + " на петле: примерно " + secs(t) + " ОКО видит через неё пустой коридор.");
        if (LAB.oko) LAB.oko.event("cam_loop", { x: f.x, y: f.y });
      }, { title: "Петля камеры" });
    } });
    items.push({ label: "Снять питание камеры (схема реле): ослепнет, пока не придёт ремонтник", fn: function () {
      UIx("closeAll");
      LAB.mini.relays(Math.min(7, 4 + Math.floor(LAB.blockOf(G.L) / 2) + (dif > 1 ? 1 : 0)), function (ok) {
        if (!ok) { termFail(o, st, "Щиток камеры перегрелся."); return; }
        cb.camSet(f, "off"); A("play", "power_off"); A("play", "term_ok"); netXp("cam" + f.id + "off", 6);
        say("Питание камеры " + relDir(f.x, f.y) + " снято: она ослепла. ОКО пришлёт ремонтника — его можно встретить.");
        if (LAB.oko) LAB.oko.event("cam_cut", { x: f.x, y: f.y });
      }, { title: "Питание камеры" });
    } });
    if (k !== "ours") items.push({ label: "Перепрошить камеру: докладывает «чисто» и подсказывает вам (частоты и взлом)", fn: function () {
      UIx("closeAll");
      LAB.mini.chain([
        function (next) { LAB.mini.sortTones(4 + Math.min(2, dif), next, { title: "Частоты камеры" }); },
        function (next) { LAB.mini.hack(hackLength(2 + Math.floor(Math.min(G.L, 20) / 3) + dif), next, { title: "Прошивка камеры" }); }
      ], function (ok) {
        if (!ok) { termFail(o, st, "Прошивка камеры сорвалась."); return; }
        var t = camTicks(320); cb.camSet(f, "ours", t); A("play", "term_ok"); netXp("cam" + f.id + "ours", 10);
        say("Камера " + relDir(f.x, f.y) + " перепрошита: примерно " + secs(t) + " она докладывает ОКО «чисто», а вам говорит, кого видит.");
        if (LAB.oko) LAB.oko.event("cam_flash", { x: f.x, y: f.y });
      });
    } });
  }
  items.push({ label: "Состояние", keep: true, fn: function () { say(f.name.split(",")[0] + " " + relDir(f.x, f.y) + ": " + camWord(cb.camState(f)) + "."); } });
  items.push({ label: "Назад", fn: function () { camerasMenu(o, st); } });
  UIx("menu", f.name.split(",")[0] + " " + relDir(f.x, f.y), items);
}
/* Ключ ОКО на терминале: список турелей этажа — выбрать одну и дать ей команду. */
function keyTurretList(o) {
  var cb = LAB.combat, list = cb.foes().filter(function (f) { return cb.isTurret(f) && !f.cut && !f.mine; });
  if (!list.length) { say("Турелей, которым можно дать команду, на этаже нет."); return; }
  list.sort(function (a, b) { return (Math.abs(a.x - G.x) + Math.abs(a.y - G.y)) - (Math.abs(b.x - G.x) + Math.abs(b.y - G.y)); });
  UIx("menu", "Ключ ОКО: выберите турель", list.map(function (f) {
    var d = Math.abs(f.x - G.x) + Math.abs(f.y - G.y);
    return { label: f.name + ", " + stepsW(d) + ", " + (placeName(f.x, f.y) || relDir(f.x, f.y)) + (f.calm ? ", обесточена" : f.ally ? ", перехвачена" : ", под током"), fn: function () { keyTurretCmd(o, f); } };
  }));
}
function keyTurretCmd(o, f) {
  var cb = LAB.combat;
  UIx("menu", f.name + ": команда по ключу", [
    { label: "Перевести на ваши цели: бить тварей и машины, не носителя", fn: function () {
      if (!(G.inv.okokey > 0)) { say("Ключа нет."); return; }
      G.inv.okokey--;
      /* (3.5) турель не приняла ключ (перерезана, уже ваша) — ключ остаётся, опыта нет */
      if (!cb.mineTurret(f)) { G.inv.okokey++; say("Турель не принимает ключ."); return; }
      A("play", "card_ok"); A("play", "term_ok");
      say("Ключ техника принят: " + f.name + " — " + (placeName(f.x, f.y) || relDir(f.x, f.y)) + " — бьёт по вашим врагам на своей линии. Контрвзлом её не вернёт, пока ОКО не отзовёт ключ."); netXp("tur" + f.id + "key", 8);
      if (LAB.oko) LAB.oko.event("okokey", { x: f.x, y: f.y });
    } },
    { label: "Тихо снять с неё питание — как плановое обслуживание", fn: function () {
      if (!(G.inv.okokey > 0)) { say("Ключа нет."); return; }
      G.inv.okokey--;
      if (!cb.quietTurret(f)) { G.inv.okokey++; say("Турель не принимает ключ: с неё уже снято питание."); return; }
      A("play", "card_ok"); A("play", "power_off");
      say("Ключ техника принят: " + f.name + " обесточена «на обслуживание». Тревоги нет; ремонтник ОКО придёт нескоро."); netXp("tur" + f.id + "quiet", 6);
      if (LAB.oko) LAB.oko.event("turret_quiet", { x: f.x, y: f.y });
    } },
    { label: "Назад", fn: function () { keyTurretList(o); } }
  ]);
}
/* Карта этажа в «Эхо»: навигатор ведёт до цели целиком. */
function mapFloor() {
  CUR.fs.mapped = true; CUR.seen = CUR.seen || new Uint8Array(LAB.W * LAB.H);
  for (var i = 0; i < CUR.seen.length; i++) if (CUR.fl.t[i] !== T.WALL) CUR.seen[i] = 1;
  checkQuests();
}
game.mapFloor = mapFloor;
function terminalLogs(o) {
  var key = G.L + "-" + G.F;
  var story = LAB.storyAt ? LAB.storyAt(G.L, G.F) : LAB.STORY[key];
  /* (3.7) в архив — ссылкой (termText): история этажа, код двери, заявка о тайной двери, записка персонала */
  var src = { note: "term" };
  if (story) src.s = key;
  if (o.codeFor) { src.c = o.code; src.cr = o.codeRoom; G.codes[o.code] = o.codeRoom; }
  var sec = CUR.fl.doors.filter(function (d) { return d.lock && d.lock.type === "secret" && !secretFound(d); })[0];
  if (sec && LAB.hash32(o.id) % 2 === 0) src.sr = CUR.fl.rooms[sec.room].name;
  if (!story && !o.codeFor && src.sr == null) { var b = G.L > 10 ? LAB.blockOf(G.L) : 0, sp = staffPool(b); src.sp = b + "." + (LAB.hash32(o.id + key) % sp.length); }
  var nm = objName(o);
  if (o.sub && TERM_N[o.sub] === nm) src.u = o.sub; else if (nm !== "Терминал") src.a = nm;
  var tx = termText(src, G.L, G.F, LAB.i18n.text);
  A("play", "term_beep");
  archiveRef("term:" + key + ":" + o.id, src);
  UIx("note", "Журналы терминала", tx ? tx.x : "Журнал пуст.");
}
var TERM_N = { sec: "Терминал безопасности", sci: "Научный терминал", eng: "Инженерный терминал" };
/* Журналы терминала по ссылке: s — этаж с историей, c и cr — код двери и её помещение,
   sr — помещение, где сквозит из стены, sp — записка персонала («блок.номер»), u — вид
   терминала (a — его название, если оно другое). */
function termText(s, L, F, translate) {
  var tr = translate || function(x){return x;};
  var t = [], story = s.s ? (LAB.storyAt ? LAB.storyAt(+String(s.s).split("-")[0], +String(s.s).split("-")[1]) : LAB.STORY[s.s]) : null;
  if (s.s && !story) return null;
  if (story) t.push(tr("Запись") + ": «" + tr(story.t) + "». " + tr(story.x));
  var clues = translate && LAB.clueLocale && LAB.i18n.code() !== "ru" ? LAB.clueLocale : null;
  if (s.c) t.push(clues ? clues.terminalCode(s.cr, s.c) : "Служебная запись: код двери «" + s.cr + "» — " + String(s.c).split("").join(" ") + ".");
  if (s.sr != null) t.push(clues ? clues.terminalRepair(s.sr) : "Заявка на ремонт: «В помещении " + s.sr + " сквозит из стены. Проверить». Заявка не выполнена.");
  if (s.sp != null) { var p = String(s.sp).split("."), q = staffPool(+p[0])[+p[1]]; if (!q) return null; t.push(tr(q.x)); }
  return { t: "Журналы терминала, уровень " + (L || G.L) + ", этаж " + (F || G.F), x: t.join(" "), a: s.a || TERM_N[s.u] || "Терминал", cat: "Журналы терминалов" };
}
/* одинаковый текст — те же части; название терминала и место не в счёт */
function termKey(s) { return "t" + [s.s || "", s.c || "", s.cr || "", s.sr == null ? "" : s.sr, s.sp == null ? "" : s.sp].join("|"); }
/* Запись прежней версии: журнал терминала полным текстом — ссылкой, если текст по ней тот же. */
function termRef(n) {
  var x = String(n.x || ""), s = { note: "term" }, key = n.L + "-" + n.F, story = LAB.STORY[key], m;
  if (story) { var st0 = "Запись: «" + story.t + "». " + story.x; if (x.indexOf(st0) === 0) { s.s = key; x = x.slice(st0.length).replace(/^ /, ""); } }
  if ((m = /^Служебная запись: код двери «(.+?)» — ([\d ]+)\.(?: |$)/.exec(x))) { s.c = m[2].replace(/ /g, ""); s.cr = m[1]; x = x.slice(m[0].length); }
  if ((m = /^Заявка на ремонт: «В помещении (.+?) сквозит из стены\. Проверить»\. Заявка не выполнена\.(?: |$)/.exec(x))) { s.sr = m[1]; x = x.slice(m[0].length); }
  if (x) {
    if (s.s || s.c || s.sr != null) return null;
    for (var b = 0; b <= 5 && s.sp == null; b++) { var sp = staffPool(b); for (var i = 0; i < sp.length; i++) if (sp[i].x === x) { s.sp = b + "." + i; break; } }
    if (s.sp == null) return null;
  }
  var a = String(n.a || "");
  for (var u in TERM_N) if (TERM_N[u] === a) s.u = u;
  if (!s.u && a !== "Терминал") s.a = a;
  return s;
}
function rumor() {
  var R = [
    "— Седьмой проснулся. — Ты уверен? — Его капсула пуста. — Тогда ОКО скоро узнает.",
    "— Кто-нибудь слышит? Это пост восемь. Нас трое. Двери держат. Батареи кончаются.",
    "— Лифт третьего уровня ходит сам по себе. Кто-то вызывает его ночью.",
    "— Не трогайте синие ящики на складе. В них не детали.",
    "— Зоя, приём. Это Савельев. Магнетрон на шестом опять скачет, держи людей подальше.",
    "— ...повторяю: Ядро не отвечает. Если кто-то слышит — не спускайтесь ниже девятого без чёрного пропуска.",
    "— Они идут на звук. Говорите шёпотом. Шёпотом!",
    "— Я видел его — седьмого. Он идёт вниз. Один."
  ];
  var B = G.L > 10 ? LAB.blockData(G.L) : null;
  if (B && B.rumors && B.rumors.length) R = B.rumors;
  return R[Math.floor(Math.random() * R.length)];
}

/* ── МАГНЕТРОН ── */
/* (3.7, нелогичность) Установка — не вечный двигатель: у резонатора (у ловушки) — ресурс на несколько зарядок,
   заряды с установки скупают как собранные (craftN: потолок — по цене деталей рецепта), и заряжает она только
   на той глубине, где есть оружие под эти заряды (AMMO.depth). Прежде установка «заряжала» ячейки из ничего
   раз в два-три часа без конца, а позитронная уже с третьего уровня выдавала заряды по сто сорок кредитов:
   сон в капсуле и продажа печатали кредиты */
var MAG_MAX = 4, POS_MAX = 3;
function plantGive(ammo, n) {
  G.ammo[ammo] = (G.ammo[ammo] || 0) + n;
  G.craftN = G.craftN || {}; G.craftN["ammo:" + ammo] = (G.craftN["ammo:" + ammo] || 0) + n;
}
function magnetronMenu(o) {
  var st = objState(o), items = [];
  A("play", "mag_hum_short");
  if (!st.tuned) {
    items.push({ label: "Настроить резонатор (мини-игра на слух)", fn: function () {
      UIx("closeAll");
      LAB.mini.tune(function (ok) {
        if (ok) { st.tuned = true; A("play", "mag_on"); gainXP(12); say("Резонатор настроен. Установка вышла на режим."); magnetronMenu(o); }
        else say("Настройка прервана.");
      });
    } });
  } else {
    if (CUR.fl.needPower && !CUR.fs.power) items.push({ label: "Подать питание на этаж", fn: function () {
      CUR.fs.power = true; A("play", "power_on"); say("Питание подано. Силовые двери этажа открываются."); journal("Восстановлено питание этажа " + G.F + "."); gainXP(15); checkQuests(); UIx("refresh");
    } });
    var magD = LAB.AMMO.magnetron.depth || 1, magLeft = MAG_MAX - (st.made || 0);
    items.push({ label: "Зарядить магнетронные ячейки" + (G.L < magD ? "" : magLeft > 0 ? ": резонатор выдержит ещё " + magLeft + " " + plural(magLeft, "зарядку", "зарядки", "зарядок") : ": резонатор выработан"), fn: function () {
      if (G.L < magD) { say("На такой глубине резонатор держит только питание этажа: на заряд ячеек его мощности не хватает."); return; }
      if ((st.made || 0) >= MAG_MAX) { say("Резонатор выработан: магнетрон больше не выходит на режим заряда. Питание этажа и перегрузка ещё работают."); return; }
      if (st.cool && st.cool > G.min + G.day * 1440) { say("Установка остывает. Зарядить можно позже."); return; }
      st.cool = G.min + G.day * 1440 + 120; st.made = (st.made || 0) + 1;
      plantGive("magnetron", 2); A("play", "pick_mag"); say("Заряжено две магнетронные ячейки. Всего: " + G.ammo.magnetron + "." + (st.made >= MAG_MAX ? " Резонатор выработан: больше эта установка ячеек не зарядит." : ""));
    } });
    items.push({ label: "Перегрузка: ЭМИ-импульс по роботам рядом", fn: function () {
      if (st.over && st.over > G.min + G.day * 1440) { say("Установка ещё не остыла после перегрузки."); return; }
      st.over = G.min + G.day * 1440 + 360;
      A("play", "mag_overload");
      var n = LAB.combat ? LAB.combat.areaDamage(G.x, G.y, 6, 60 + LAB.Le(G.L) * 18, "emp") : 0;
      G.hp = Math.max(1, G.hp - Math.round(G.hpMax * 0.08));
      say("Импульс! " + (n ? "Задето целей: " + n + "." : "Роботов рядом не было.") + " Вас тоже тряхнуло.");
      UIx("refresh");
    } });
  }
  items.push({ label: "Осмотреть", fn: function () { say(LAB.OBJ.magnetron.desc + (st.tuned ? " Резонатор настроен." : " Резонатор сбит: биения двух тонов слышны даже без прибора.")); } });
  UIx("menu", "Магнетронная установка", items);
}
/* ── ПОЗИТРОН ── */
function positronMenu(o) {
  var st = objState(o), items = [];
  A("play", "pos_hum_short");
  if (!st.stable) {
    items.push({ label: "Стабилизировать ловушку (мини-игра на ритм)", fn: function () {
      UIx("closeAll");
      LAB.mini.rhythm(3, function (ok) {
        if (ok) { st.stable = true; A("play", "pos_ok"); gainXP(14); say("Ловушка стабильна. Антивещество держится ровно."); positronMenu(o); }
        else if (walkedAway()) say("Вы осторожно отступили от ловушки. Она гудит неровно, как и прежде.");
        else { A("play", "pos_fail"); G.hp = Math.max(1, G.hp - Math.round(G.hpMax * 0.12)); say("Выброс энергии! Ловушка сорвалась, вас обожгло. Попробуйте ещё раз."); UIx("refresh"); }
      });
    } });
  } else {
    if (CUR.fl.needRubble && !CUR.fs.rubble) items.push({ label: "Аннигиляционный импульс: снести завал", fn: function () {
      CUR.fs.rubble = true; A("play", "pos_pulse"); say("Вспышка без света, удар без звука — и далёкий грохот осыпающихся обломков. Завал на этаже расчищен."); gainXP(15); checkQuests();
      if (LAB.rubble) LAB.rubble.doorLoot("pulse"); /* (3.0) из-под обломков — находки */
    } });
    var posD = LAB.AMMO.positron.depth || 1, posLeft = POS_MAX - (st.made || 0);
    items.push({ label: "Синтезировать позитронный заряд" + (G.L < posD ? "" : posLeft > 0 ? ": ловушки хватит ещё на " + posLeft + " " + plural(posLeft, "заряд", "заряда", "зарядов") : ": ловушка истощена"), fn: function () {
      if (G.L < posD) { say("Ловушка этой установки слишком мала: антивещества хватает на импульс и томографию, а заряд для оружия она не удержит. Такие заряды синтезируют установки глубже."); return; }
      if ((st.made || 0) >= POS_MAX) { say("Ловушка истощена: на новый заряд антивещества не набрать. Импульс и томография ещё работают."); return; }
      if (st.cool && st.cool > G.min + G.day * 1440) { say("Ловушка восстанавливается. Позже."); return; }
      st.cool = G.min + G.day * 1440 + 180; st.made = (st.made || 0) + 1;
      plantGive("positron", 1); A("play", "pick_pos"); say("Позитронный заряд готов. Всего: " + G.ammo.positron + "." + (st.made >= POS_MAX ? " Ловушка истощена: больше эта установка зарядов не даст." : ""));
    } });
    items.push({ label: "Позитронная томография этажа", fn: function () {
      mapFloor();
      var n = CUR.fl.doors.filter(function (d) { return d.lock && d.lock.type === "secret" && !secretFound(d); }).length;
      var foes = LAB.combat ? LAB.combat.aliveCount() : 0;
      A("play", "scan");
      say("Томография: карта этажа загружена. Живых целей на этаже: " + foes + ". " + (n ? "Есть пустоты за стенами — тайник. Ищите сквозняк." : "Тайных пустот не найдено."));
      UIx("refresh");
    } });
  }
  items.push({ label: "Осмотреть", fn: function () { say(LAB.OBJ.positron.desc + (st.stable ? " Ловушка стабильна." : " Пульс поля неровный: ловушку нужно стабилизировать.")); } });
  UIx("menu", "Позитронная установка", items);
}

/* ── КОНТЕЙНЕРЫ ── */
function containerMenu(o) {
  var st = objState(o), name = objName(o), items = [];
  if (st.open) { say(name + ": пусто."); return; }
  /* (после 4.1) по допуску: без статуса — только осмотреть; силой и инструментом не вскрыть */
  var rbx = o.rankLock && LAB.deepSys && LAB.deepSys.boxBlock ? LAB.deepSys.boxBlock(o) : "";
  if (rbx) {
    items.push({ label: rbx, info: true, keep: true, fn: function () { say(rbx); } });
    items.push({ label: "Осмотреть", fn: function () { say((LAB.fixtures ? LAB.fixtures.examine(o) : name + ". " + LAB.OBJ[o.type].desc) + " На замке — считыватель допуска: он сверяется со списками Переклички."); } });
    UIx("menu", name, items); return;
  }
  if (o.type === "safe") {
    /* Сейф открывается только кодом, который игрок набирает сам; код — в записке. */
    /* (3.0) первым пунктом — есть ли код в документах; коротко */
    items.push({ label: codeHint(o.code, "safe"), info: true, keep: true, fn: function () { say(codeHint(o.code, "safe")); } });
    items.push({ label: "Набрать код", fn: function () { safeCode(o); } });
    var sn = safeNoteFor(o.code);
    if (sn) items.push({ label: "Перечитать записку с кодом", keep: true, fn: function () { say(archivedNoteForDisplay(sn).x || sn.t, { read: true }); } });
    /* (3.0) термит прожигает и сейф: громко, а жар портит часть бумаг и кредитов */
    if (LAB.chem && LAB.chem.thermiteOk()) items.push({ label: "Прожечь замок сейфа термитом. Громко, часть бумаг сгорит", fn: function () { LAB.chem.burnSafe(o, function () { openContainer(o); }); } });
    if (LAB.chem && LAB.chem.pasteOk && LAB.chem.pasteOk()) items.push({ label: "Разъесть замок сейфа кислотной пастой. Тихо, бумаги целы", fn: function () { LAB.chem.pasteSafe(o, function () { openContainer(o); }); } });
  } else if (o.type === "locker" && o.locked && !st.forced && (G.inv.toolkit || 0) > 0) {
    /* набор инструментов (goods.js): запертый шкафчик вскрывается тихо и всегда */
    items.push({ label: "Вскрыть замок шкафчика набором инструментов. Тихо", fn: function () {
      A("play", "door_unlock"); st.forced = true; openContainer(o); if (LAB.combat) LAB.combat.noise(1);
    } });
  } else if (o.type === "locker" && o.locked && !st.forced) {
    items.push({ label: "Вскрыть шкафчик силой", fn: function () {
      var hasBar = G.weapons.some(function (w) { return w.base === "crowbar"; });
      A("play", "pry");
      if (hasBar || LAB.heroStat("str") >= 14 || Math.random() < 0.4) { st.forced = true; openContainer(o); if (LAB.combat) LAB.combat.noise(6); }
      else { say("Не поддаётся. С монтировкой было бы проще."); if (LAB.combat) LAB.combat.noise(4); }
    } });
  } else {
    items.push({ label: o.type === "corpse" ? "Обыскать тело" : "Обыскать", fn: function () { openContainer(o); } });
  }
  items.push({ label: "Осмотреть", fn: function () { say(LAB.fixtures ? LAB.fixtures.examine(o) : name + ". " + LAB.OBJ[o.type].desc); } });
  UIx("menu", name, items);
}
/* Набор кода сейфа: четыре диска, свайпы вверх и вниз — цифра. */
function safeCode(o) {
  UIx("closeAll");
  if (!LAB.mini) return;
  LAB.mini.code(function (c) {
    if (!c) return;
    A("play", "keypad");
    if (c === o.code) { A("play", "code_ok"); openContainer(o); return; }
    var st = objState(o);
    st.fails = (st.fails || 0) + 1;
    A("play", "code_fail");
    say("Неверный код." + (st.fails >= 3 ? " Замок громко пищит — шум слышно по этажу." : " Проверьте записку."));
    if (LAB.combat) LAB.combat.noise(st.fails >= 3 ? 8 : 3);
  }, { title: "Сейф" });
}
/* (3.0) Подсказка у кодового замка — коротко: есть ли код в документах.
   what: "door" — дверь (можно взломать), "safe" — сейф, "pc" — пароль компьютера (можно взломать). */
function codeHint(code, what) {
  var n = code ? safeNoteFor(code) : null, pass = what === "pc";
  if (n) return (pass ? "Записка с паролем" : "Записка с кодом") + " — в ваших документах: «" + (archivedNoteForDisplay(n).t || n.t) + "». Сверьтесь с ней и " + (pass ? "введите пароль." : "наберите код."); /* (3.7) у документа-ссылки название собирается заново */
  if (what === "door" && code && G.codes[code]) return "Код этой двери вы знаете: он в ваших документах. Сверьтесь и наберите код.";
  return (pass ? "Пароля" : "Кода") + " у вас нет. Найдите записку с ним" + (what === "safe" ? " и приходите снова." : " — или взломайте.");
}
game.codeHint = codeHint;
game.noteForCode = function (code) { return code ? safeNoteFor(code) : null; };
/* Записка с кодом этого сейфа, если игрок её подобрал. */
function safeNoteFor(code) {
  var sp = String(code).split("").join(" ");
  for (var i = G.noteList.length - 1; i >= 0; i--) {
    var n = G.noteList[i];
    if (n.old) continue; /* записка прежнего мира: её коды — от этажей, которых больше нет */
    var nx = n.code === code ? "" : noteFull(n).x || "";
    if (n.code === code || nx.indexOf(sp) >= 0 || nx.indexOf(code) >= 0) return n;
  }
  return null;
}
function openContainer(o) {
  /* (3.5) обысканное — пусто: из старого окна «Обыскать» второй раз ничего не даёт
     (прежде та же добыча выдавалась снова) */
  if (objState(o).looted) { say(objName(o) + ": пусто, здесь уже искали."); return; }
  /* (после 4.1) хранилище по допуску (deep_floor.js): без нужного статуса в списках не открыть */
  var rbx = o.rankLock && LAB.deepSys && LAB.deepSys.boxBlock ? LAB.deepSys.boxBlock(o) : "";
  if (rbx) { A("play", "code_fail"); say(objName(o) + ". " + rbx); return; }
  /* (2.5) пакость в хранилище: ловушка, гнездо, шкафник (stash.js) */
  if (LAB.stash && LAB.stash.guard(o, function () { openContainer(o); })) return;
  var st = objState(o);
  st.open = true; st.looted = true;
  A("container", o.type);
  turns(1, "search"); if (G.dead) return; /* (2.6) пошаговый режим: обыск — ход */
  var loot = (o.loot || []).slice();
  /* (3.7) прибавка обыска (набор инструментов, вторая вещь холодильника — zones.js) хранится в
     состоянии этажа: её не теряет ни ловушка, перехватившая обыск, ни загрузка; одинаковое — одной стопкой */
  (st.xLoot || []).forEach(function (it) {
    var si = it.kind === "item" ? loot.map(function (x) { return x.kind === "item" && x.item === it.item; }).indexOf(true) : -1;
    if (si >= 0) loot[si] = Object.assign({}, loot[si], { n: (loot[si].n || 1) + (it.n || 1) }); else loot.push(it);
  });
  delete st.xLoot;
  loot.forEach(function (it, k) { if (!it.id) it.id = o.id + "-" + k; }); /* у каждой вещи свой номер: записки из ящиков не сливаются */
  if (o.type === "safe") { gainXP(10); if (LAB.ach) LAB.ach.ev("safe", 1); }
  if (!loot.length) { say(objName(o) + ": ничего полезного."); return; }
  var parts = loot.map(function (it) { return giveItem(it); });
  say("Найдено: " + parts.join(" "));
  checkQuests();
  UIx("refresh");
  autosaveSoon();
}

/* ── МАГАЗИНЫ И СЛУЖБЫ ── */
/* Рост цен с глубиной; (2.2) по режиму сложности — и сами цены (price), и то,
   как круто они растут с каждым блоком (pgrow). priceDepth — без режима:
   от него считается скупка (supply.js). */
function priceDepth() { return G.L <= 10 ? 1 + G.L * 0.12 : 1 + 0.15 * (LAB.wealth(G.L, G.F) - 1); }
/* (3.7, нелогичность) «Сопротивление»: дешевле продают выжившие (tradeItems, целители-люди в medic.js),
   а не терминалы, автоматы и станции — прежде скидка стояла здесь и дешевило всё */
function priceK() { var dk = LAB.dk(); return (dk.price || 1) * (1 + (priceDepth() - 1) * (dk.pgrow || 1)) * (LAB.deepSys ? LAB.deepSys.priceF() : 1); } /* (после 4.1) ниже сотого — по статусу в списках */
function resK() { return G.faction === "res" ? 0.8 : 1; }
game.resK = resK;
game.priceK = priceK;
game.priceDepth = priceDepth;
/* (3.5) Харизма: люди — выжившие и медики — уступают в цене, до двенадцати процентов при
   сорока, а скупая, платят чуть больше; автоматам, дроидам и терминалам она безразлична. */
/* (после 4.6) порог харизмы 25 — торговцы уступают охотнее (stats.js, K.buy и K.sell) */
function chaK() { return LAB.stats ? 1 - LAB.stats.K.buy() : 1 - Math.max(0, Math.min(30, LAB.heroStat("cha") - 10)) * 0.004; } /* (после 4.0) с прибавкой от плода */
function chaSellK() { return LAB.stats ? 1 + LAB.stats.K.sell() : 1 + Math.max(0, Math.min(30, LAB.heroStat("cha") - 10)) * 0.003; }
game.chaK = chaK;
game.chaSellK = chaSellK;
/* Торговый терминал: расходники, броня своей глубины, скупка деталей. */
function vendingMenu(o) {
  A("play", "vend");
  UIx("menu", "Торговый терминал", vendingItems(o), { keep: true, rebuild: function () { return vendingItems(o); } });
}
function vendingItems(o) {
  var goods = [["medkit_s", 1], ["bandage", 1], ["ammo:energy", 1], ["stim", 1], ["antidote", 1], ["sorbent", 1], ["energy_d", 1], ["neuroblock", 1], ["ration", 1], ["glucose", 1], ["emp", 1], ["plate", 1], ["noise", 1], ["filter", 1]];
  /* (3.7, нелогичность) ячейки и заряды — с той глубины, где появляется оружие под них (AMMO.depth):
     прежде магнетронные продавали с первого уровня, позитронные — с шестого */
  if (G.L >= (LAB.AMMO.magnetron.depth || 1)) goods.push(["ammo:magnetron", 1]);
  if (G.L >= (LAB.AMMO.positron.depth || 1)) goods.push(["ammo:positron", 1]);
  if (G.L >= 3) goods.push(["decoder", 1], ["lockpick", 1], ["pick_b", 1], ["pick_g", 1]);
  if (G.L >= 5) goods.push(["pick_r", 1]);
  if (G.L >= 4) goods.push(["jammer", 1]);
  if (G.L >= 6) goods.push(["medkit_l", 1], ["turret_kit", 1]);
  /* батареи и расходники своей глубины */
  for (var ak in LAB.AMMO) if (["energy", "magnetron", "positron"].indexOf(ak) < 0 && (LAB.AMMO[ak].depth || 1) <= G.L && LAB.Le(LAB.AMMO[ak].depth || 1) > LAB.Le(G.L) - 25) goods.push(["ammo:" + ak, 1]);
  /* (1.5) товары с разделом cat — еда, лекарства, защита, инструменты, ценности — у пунктов снабжения */
  /* (3.7, нелогичность) без повторов — отмычки уже в списке выше (прежде синяя, зелёная и красная звучали
     дважды) — и без вариантов химии: сорт выше первого и модификации — работа химического стола
     (LAB.chemVariant); прежде с третьего уровня в терминале было до двухсот строк составов всех сортов */
  var inGoods = {}; goods.forEach(function (x) { inGoods[x[0]] = 1; });
  for (var ik in LAB.ITEMS) { var idf = LAB.ITEMS[ik]; if (!inGoods[ik] && !LAB.chemVariant(idf) && idf.kind !== "part" && !idf.cat && idf.depth && idf.depth <= G.L && LAB.Le(idf.depth) > LAB.Le(G.L) - 20 && LAB.srcOk(idf, "buy")) goods.push([ik, 1]); }
  var items = goods.map(function (g) {
    var id = g[0], isAmmo = id.indexOf("ammo:") === 0, name = isAmmo ? LAB.AMMO[id.slice(5)].n : LAB.ITEMS[id].n;
    var base = isAmmo ? (LAB.AMMO[id.slice(5)].price || 40) : LAB.ITEMS[id].price;
    var p = Math.round(base * priceK() * (G.faction === "sec" && isAmmo ? 0.85 : 1));
    return { label: name + " — " + crW(p), fn: function () { buy(id, p); } }; /* (3.7) «34 кредита», а не «34 кредитов» */
  });
  /* броня: у каждого терминала свой выбор, под глубину уровня */
  var st = objState(o);
  if (!st.armor) {
    var r = LAB.Rng(G.seed, "vend:" + CUR.key + ":" + o.id);
    st.armor = [LAB.genArmor(r, G.L, G.F, { id: "va1_" + CUR.key + o.id }), LAB.genArmor(r, G.L, G.F, { min: Math.max(1, G.L - 1), id: "va2_" + CUR.key + o.id })];
  }
  st.armor.forEach(function (a, i) {
    if (!a) return;
    /* (3.7, нелогичность) цена — как у прилавка (supply.armorBuyPrice): с уровнем брони и режимом;
       прежде без них, и броню из терминала скупали дороже, чем она здесь стоила */
    var p = LAB.supply && LAB.supply.armorBuyPrice ? LAB.supply.armorBuyPrice(a) : Math.round(LAB.ARMORS[a.base].price * (G.L <= 10 ? 1 + 0.15 * (G.L - 1) : 0.6 + 0.4 * LAB.wealth(G.L, G.F)) * LAB.QUAL_MULT[a.qual]);
    items.push({ label: "Броня: " + armorLine(a) + " — " + crW(p), fn: function () {
      if (!st.armor[i]) { say("Уже продано."); return; }
      if (G.credits < p) { LAB.UI.error(); say("Не хватает кредитов: нужно " + p + ", у вас " + G.credits + "."); return; }
      G.credits -= p; var got = st.armor[i]; st.armor[i] = null;
      A("play", "buy");
      say("Куплено. " + giveItem({ kind: "armor", a: got }, true) + " Осталось " + crW(G.credits) + ".");
      UIx("refresh"); autosaveSoon();
    } });
  });
  /* скупка (1.5): всё, что несёте, — оружие, броня и комбинезоны, модули, детали, ценности, лекарства, еда */
  items.push({ label: "Продать: оружие, броню, детали, ценности и всё остальное", keep: false, fn: function () { UIx("closeTop", true); if (LAB.supply) LAB.supply.sellMenu({ who: "terminal", name: "Скупка торгового терминала" }, function () { vendingMenu(o); }); else sellMenu(); } });
  /* (3.7, нелогичность) строка-сведение, а не «недоступный пункт» («— недоступно» в конце); «41 кредит» */
  var info0 = "У вас " + crW(G.credits || 0);
  items.unshift({ label: info0, info: true, keep: true, fn: function () { say(info0 + "."); } });
  return items;
}
function sellMenu() {
  var items = sellItems();
  if (!items.length) { say("Продавать нечего."); return; }
  UIx("menu", "Скупка", items, { keep: true, rebuild: function () { var it = sellItems(); return it.length ? it : [{ label: "Продавать больше нечего", info: true, keep: true, fn: function () { say("Продавать больше нечего."); } }]; } });
}
function sellItems() {
  var items = [];
  LAB.PARTS.concat(["plate"]).forEach(function (pid) {
    var have = G.inv[pid] || 0; if (!have) return;
    var sp = Math.max(1, Math.round(LAB.ITEMS[pid].price * 0.5));
    items.push({ label: "Продать: " + LAB.ITEMS[pid].n + " (" + have + ") — " + sp, fn: function () { if (!(G.inv[pid] > 0)) { say("Больше нет."); return; } G.inv[pid]--; G.credits += sp; A("play", "buy"); say("Продано. Кредитов: " + G.credits + "."); } });
  });
  G.armors.forEach(function (a) {
    if (G.armor && G.armor.id === a.id) return;
    var sp = Math.round(LAB.ARMORS[a.base].price * 0.4 * LAB.QUAL_MULT[a.qual]);
    items.push({ label: "Продать броню: " + a.name + " — " + sp, fn: function () {
      var i = G.armors.indexOf(a); if (i < 0) { say("Уже продано."); return; }
      G.armors.splice(i, 1); G.credits += sp + (a.up ? a.up * (LAB.sellPrice && LAB.sellPrice.plate ? LAB.sellPrice.plate() : 30) : 0); A("play", "buy"); say("Продано. Кредитов: " + G.credits + ".");
    } });
  });
  return items;
}
function buy(id, p) {
  if (G.credits < p) { LAB.UI.error(); say("Не хватает кредитов: нужно " + p + ", у вас " + G.credits + "."); return; }
  G.credits -= p;
  if (id.indexOf("ammo:") === 0) G.ammo[id.slice(5)] = (G.ammo[id.slice(5)] || 0) + 1;
  else G.inv[id] = (G.inv[id] || 0) + 1;
  A("play", "buy");
  say("Куплено. Осталось " + crW(G.credits) + ".");
  UIx("refresh");
}
game.buy = buy;
function medMenu(o) {
  /* (2.6) и очистка крови, и снятие отравления дорожают с глубиной и по режиму */
  var miss = G.hpMax - G.hp, p = Math.max(10, Math.round(miss * 0.6 * priceK())), pt = Math.max(5, Math.round(20 * priceK())), pp = Math.max(4, Math.round(15 * priceK()));
  UIx("menu", "Медицинская станция", [
    { label: miss > 0 ? "Лечение до полного — " + crW(p) : "Вы здоровы", fn: function () {
      /* (3.5) цена — по ранам сейчас, а не тогда, когда открывали окно */
      miss = G.hpMax - G.hp; p = Math.max(10, Math.round(miss * 0.6 * priceK()));
      if (miss <= 0) { say("Сканер: повреждений нет."); return; }
      if (G.credits < p) { LAB.UI.error(); say("Не хватает кредитов: нужно " + p + "."); return; }
      G.credits -= p; G.hp = G.hpMax; G.st.poison = 0; G.st.bleed = 0; A("play", "heal"); say("Лечение завершено. Здоровье полное, кровотечение остановлено."); UIx("refresh");
    } },
    { label: "Очистка крови от токсинов — " + crW(pt) + " (токсинов " + Math.round(body().tox) + ")", fn: function () {
      if (body().tox < 1) { say("Токсинов нет."); return; }
      if (G.credits < pt) { say("Не хватает кредитов."); return; }
      G.credits -= pt; body().tox = 0; body().lv = {}; A("play", "heal"); say("Кровь очищена: токсинов нет.");
    } },
    { label: "Снять отравление — " + crW(pp), fn: function () {
      if (!G.st.poison) { say("Отравления нет."); return; }
      if (G.credits < pp) { say("Не хватает кредитов."); return; }
      G.credits -= pp; G.st.poison = 0; A("play", "heal"); say("Отравление снято.");
    } }
  ]);
}
function implantCost(id) { var c = implantDef(id).cost; if (G.faction === "sci") c = Math.round(c * 0.8); if (LAB.implants) c = Math.max(1, Math.round(c * LAB.implants.costK(id))); return c; }
game.implantCost = implantCost;
function spendEnergy(id) {
  var c = implantCost(id), b = body();
  var reserveOk = LAB.implants && LAB.implants.has(id, "reserve");
  if (reserveOk && b.neuro >= 85) c *= 2;
  else if (b.neuro >= 85) { LAB.UI.error(); A("play", "jam"); say("Нейроперегрузка: импланты не отвечают. Нагрузка " + Math.round(b.neuro) + " — подождите, пока спадёт ниже 85, или примите нейроблокатор."); return false; }
  if (b.neuro >= 60) c = Math.round(c * 1.5);
  if (G.en < c) { LAB.UI.error(); say("Не хватает энергии: нужно " + c + ", есть " + G.en + "." + (b.neuro >= 60 ? " При нейроперегрузке импланты тратят больше." : "")); return false; }
  G.en -= c;
  /* каждый имплант нагружает нервы */
  var nv0 = b.neuro;
  b.neuro = Math.min(100, b.neuro + Math.max(1, Math.round(implantDef(id).cost / 2 * (LAB.implants ? LAB.implants.neuroK(id) : 1) * (LAB.stats ? LAB.stats.K.neuro() : 1)))); /* (после 4.6) ментал */
  if (LAB.stats) LAB.stats.neuro(b.neuro - nv0);
  bodyWarn();
  UIx("refresh"); return true;
}
game.spendEnergy = spendEnergy;
function hqMenu(o) {
  var f = LAB.FACTIONS[o.faction];
  var items = [{ label: "Узнать о фракции", fn: function () { say(f.n + ". " + f.desc + " Выгода: " + f.perk); } }];
  /* (3.7, нелогичность) строка-сведение, а не «Вы уже в этой фракции — недоступно» */
  if (G.faction === o.faction) items.push({ label: "Вы уже в этой фракции", info: true, keep: true, fn: function () { say("Вы уже во фракции «" + f.n + "». " + f.perk); } });
  else items.push({ label: G.faction ? "Перейти во фракцию «" + f.n + "»" : "Вступить во фракцию «" + f.n + "»", fn: function () {
    /* (3.5) прибавка Научного совета — пока вы в нём: ушли — снимается, вернулись — снова */
    if (G.sciMind) { G.mind = Math.max(10, G.mind - G.sciMind); G.sciMind = 0; }
    G.faction = o.faction; if (o.faction === "sci") { G.mind += 2; G.sciMind = 2; } LAB.UI.fanfare(); say("Вы вступили во фракцию «" + f.n + "». " + f.perk); journal("Вступление во фракцию: " + f.n + "."); UIx("refresh");
  } });
  UIx("menu", "Штаб: " + f.n, items);
}

/* ── РЕАКТОР И ФИНАЛ ── */
function reactorMenu(o) {
  var st = objState(o);
  /* (после 4.1) запись, где финал у Истока уже прошли, — до глубоких блоков: ключ повёрнут, но гул не стих,
     и под пультом раскрывается Разлом — путь вниз, к его ядру */
  if (G.done && G.L === 100 && LAB.LEVELS_N > 100 && o.final === false) { G.done = false; st.mag = st.pos = st.key = true; journal("Гул под Истоком не стих: Разлом уходит ниже."); seamOpen(o, true); return; }
  if (G.done) { say("Пульт молчит. «Исток» спит."); return; }
  if (!o.final && st.key) { say(G.L === 100 ? "Ключ повёрнут. Под пультом раскрылся Разлом: спуск ниже — туда, где он начался." : "Ключ повёрнут. Под пультом раскрылся Шов: спуск ниже — там, где гул."); seamMenu(o); return; }
  var core = riftRoot() && LAB.DEEP_CORE_STEPS; /* (после 4.1) у Ядра Разлома — свои шаги: черта, перекличка, ключ */
  var steps = [
    { k: "mag", label: core ? core[0] : "Шаг первый: выровнять магнетронное удержание", run: function (cb) { LAB.mini.tune(cb, { hard: true }); } },
    { k: "pos", label: core ? core[1] : "Шаг второй: стабилизировать позитронную ловушку", run: function (cb) { LAB.mini.rhythm(core ? 5 : 4, cb); } },
    { k: "key", label: core ? core[2] : "Шаг третий: ввести ключ «Эхо»", run: function (cb) { LAB.mini.hack(core ? 10 : 9, cb, { title: "Ключ «Эхо»" }); } }
  ];
  var items = steps.map(function (s, i) {
    var done = !!st[s.k], allowed = i === 0 || st[steps[i - 1].k];
    return { label: s.label + (done ? " — выполнено" : allowed ? "" : " — сначала предыдущий шаг"), disabled: done || !allowed, fn: function () {
      if (done || !allowed) { say(done ? "Уже выполнено." : "Порядок важен: сначала предыдущий шаг."); return; }
      if (LAB.combat && LAB.combat.danger()) { say("Рядом враги. Пульт требует тишины."); return; }
      UIx("closeAll");
      s.run(function (ok) {
        if (!ok && walkedAway()) { say("Вы отняли руки от пульта. Шаг не начат — «Исток» гудит ровно."); return; }
        if (!ok) { A("play", "pos_fail"); G.hp = Math.max(1, G.hp - Math.round(G.hpMax * 0.1)); say("Сбой! Поле «Истока» хлестнуло по пульту. Попробуйте снова."); UIx("refresh"); return; }
        st[s.k] = true;
        A("play", "term_ok");
        if (s.k === "key") { if (o.final) finale(o); else seamOpen(o); }
        else { say(core && LAB.DEEP_CORE_OK ? LAB.DEEP_CORE_OK[i] : i === 0 ? "Удержание выровнено. Гул «Истока» стал ровнее." : "Ловушка замерла на вершине пульса. Остался ключ."); reactorMenu(o); }
      });
    } };
  });
  A("play", "reactor_hum_short");
  UIx("menu", riftRoot() ? "Пульт Ядра Разлома" : trueSource() ? "Пульт «Истока»" : "Пульт реактора «Исток»", items); /* (3.7, нелогичность) настоящий Исток — не реактор; (после 4.1) финал — у корня Разлома */
}
/* На 10-м уровне ключ не глушит «Исток», а сшивает: под пультом
   раскрывается Шов — путь глубже. Интерлюдия — из блока I. */
function seamOpen(o, back) {
  journal(G.L === 100 ? "Ключ «Эхо» повёрнут у пульта настоящего «Истока». Граница не легла: Разлом уходит ниже — его ядро на самом дне." : "Ключ «Эхо» повёрнут у пульта «Истока». Реактор не заглох — под ним раскрылся Шов.");
  G.cores["used" + G.L] = true;
  autosave();
  /* интерлюдия — у блока ниже (на десятом — блок I, на сотом — блок VI), прежде — только у блока I */
  var B = LAB.BLOCKS[LAB.blockOf(G.L + 1)], B0 = LAB.BLOCKS[LAB.blockOf(G.L)];
  /* (после 4.1) на сотом — интерлюдия движка (deep_texts.js): граница не легла, ядро Разлома — на самом дне */
  var pages = (back && G.L === 100 && LAB.DEEP_RESUME) || (G.L === 100 && LAB.DEEP_INTERLUDE) || (B && B.interlude && B.interlude[G.L]) || (B0 && B0.interlude && B0.interlude[G.L]) || [
    "Ключ поворачивается. «Эхо» замолкает — и вместо тишины приходит гул, но не сверху: снизу.",
    "«Исток» не глохнет. Он сшивает. Пол реакторного зала расходится, и под ним открывается колодец — старая скважина, раздвинутая складкой. Шов.",
    "Где-то наверху оживает скоростной лифт. Но Разлом не закрылся: его ядро — на самом дне, далеко внизу. Путь один — вниз."
  ];
  UIx("pages", pages, { title: G.L === 100 ? "Разлом" : "Шов", done: function () { UIx("showGame"); seamMenu(o); } });
}
function seamMenu(o) {
  if (LAB.LEVELS_N <= G.L) { finale(o); return; }
  var rift = G.L === 100;
  UIx("menu", rift ? "Разлом под Истоком" : "Шов под реактором", [
    { label: rift ? "Спуститься в Разлом. Назад пути не будет" : "Спуститься в Шов. Назад пути не будет", fn: function () { descend(o, true); } },
    { label: "Остаться на этом этаже", fn: function () { say(rift ? "Разлом звенит под ногами и ждёт." : "Шов гудит под ногами и ждёт."); } }
  ]);
}
function finale(o) {
  G.done = true;
  journal("Ключ «Эхо» повёрнут.");
  autosave();
  UIx("ending", false);
}
game.finale = finale;

/* ════════ ВЫЖИВШИЕ ════════ */
/* (3.7, нелогичность) память жителя — в состоянии этажа (fs.npc, по ключу жителя): прежде она жила в
   объекте этажа, и после загрузки записи или возврата на этаж, вытесненный из памяти, разговор
   начинался заново, а ОКО снова отзывалось о том же выжившем */
function npcMem(n) {
  var fs = CUR.fs;
  if (!fs || !n || !n.key) { if (n && !n.mem) n.mem = {}; return n ? n.mem : {}; }
  var m = fs.npc || (fs.npc = {});
  return m[n.key] || (m[n.key] = {});
}
/* реплика жителя: род ([м|ж]) и своё имя ({имя}, {фамилия} — «Меня зовут… {имя}») */
function npcLine(s, n) {
  var parts = String(n.n || "").split(" ");
  var translated = LAB.residentLocale.line(s), local = translated !== s;
  var first = n.first || parts[0] || "", last = n.last || parts.slice(1).join(" ");
  return gx(translated, n.female)
    .replace(/\{имя\}/g, local ? LAB.residentLocale.name(first) : first)
    .replace(/\{фамилия\}/g, local ? LAB.residentLocale.name(last) : last);
}
/* название профессии в середине фразы: строчная — только первая буква («боец «Альфы»», «лекарь смены В») */
function lowFirst(s) { s = String(s || ""); return s.charAt(0).toLowerCase() + s.slice(1); }
game.lowFirst = lowFirst;
/* архивариус хранит опись образцов (texts.js) — и рассказывает о ней */
function sampleTalk() {
  var have = Object.keys(G.samples || {}).length, it = CUR.fl.items.filter(function (x) { return x.kind === "sample"; })[0];
  var here = !it ? "" : (G.samples || {})[it.sid] ? "Образец этого этажа уже у вас." : CUR.fl.room[idx(it.x, it.y)] === CUR.fl.secret ? "Образец этого этажа — в тайной комнате: ищите потайной ход." : "Образец этого этажа ещё не найден.";
  var summary = LAB.residentLocale.label("Опись образцов. Вами найдено: {count}.", {count: have});
  return here ? summary + (LAB.i18n.code() === "zh" ? "" : " ") + LAB.i18n.text(here) : summary;
}
function npcMenu(n) {
  var items = [], mem = npcMem(n);
  /* (2.0) живой человек рядом с носителем — ОКО это не нравится; (3.7) один раз — и после загрузки тоже */
  if (!n.robot && !n.okoSaw && !mem.oko) { mem.oko = 1; n.okoSaw = 1; if (LAB.oko && LAB.oko.react) later(function () { LAB.oko.react("survivor"); }, 4000); }
  if (n.robot) {
    var rd = LAB.ROBOT_NPC[n.type] || {}, lines = LAB.ROBOT_LINES[n.type] || ["..."];
    /* (2.6) живые целители (улей, отражение) говорят не голосом машины; (3.7, нелогичность) реплики —
       по кругу, без повторов подряд: прежде случайные, и улей трижды подряд говорил одно и то же */
    items.push({ label: "Поговорить", fn: function () { var ti = (mem.t || 0) % lines.length; mem.t = (ti + 1) % lines.length; say(LAB.residentLocale.line(lines[ti]), { robot: !rd.alive }); } });
    /* (3.7, нелогичность) описание робота прежде не звучало нигде — теперь его можно осмотреть */
    if (rd.desc) items.push({ label: "Осмотреть", fn: function () { say(rd.desc); } });
    var tr = rd.trade, heals = !!(LAB.medic && LAB.medic.profileOf(n));
    if (heals) items.push({ label: "Лечение", fn: function () { LAB.medic.healMenu(n); } });
    /* (3.7, нелогичность) торгуют все роботы-торговцы — и деталями, и всем подряд, а не только батареями:
       прежде «Прохор», «Гроссмейстер» и Старый косарь обещали детали, а окна торговли у них не было;
       робот с лекарствами, который не лечит («Голубь»), их продаёт */
    if (tr && !heals) items.push({ label: "Торговля", fn: function () { tradeMenu(n, tr); } });
    if (n.type === "archivist") items.push({ label: "Спросить об образцах", fn: function () { say(sampleTalk(), { robot: true }); } });
  } else {
    items.push({ label: "Поговорить", fn: function () {
      var lines = LAB.STORIES[n.prof] || ["..."], ti = (mem.t != null ? mem.t : n.talk || 0) % lines.length;
      mem.t = n.talk = (ti + 1) % lines.length; /* следующая строка: первой звучит вступление */
      var line = npcLine(lines[ti], n);
      var lang = LAB.i18n.code(), name = LAB.residentLocale.displayName(n);
      say(name + (lang === "zh" ? "：" : ": ") + line, { resident: lang === "ru" ? LAB.residentVoice(n, line) : null });
    } });
    items.push({ label: "Спросить о себе", fn: function () {
      var Bk = G.L > 10 ? LAB.blockData(G.L) : null, life = Bk && Bk.life && Bk.life.length ? Bk.life : LAB.LIFE, view = Bk && Bk.view && Bk.view.length ? Bk.view : LAB.VIEW;
      var name = LAB.residentLocale.displayName(n), role = lowFirst(npcRole(n)), lang = LAB.i18n.code();
      var past = capital(npcLine(life[n.life % life.length], n));
      var opinion = npcLine(view[n.view % view.length], n);
      if (lang === "zh") say(name + "，" + role + "。" + past + "。 “" + opinion + "”");
      else say(name + ", " + role + ". " + past + ". " + (lang === "en" ? "“" + opinion + "”" : "«" + opinion + "»"));
    } });
    var q = G.quests.filter(function (qq) { return qq.giver === n.key && !qq.done; })[0];
    if (!q) items.push({ label: "Спросить о задании", fn: function () { takeQuest(n); } });
    /* (3.6) пока не сделано — как продвигается; сделано — сдать */
    else {
      var active = Q() && !Q().ready(q);
      var questLabel = LAB.residentLocale.label(active ? "Поручение: {job} — {progress}" : "Сдать задание: {job}", {
        job: LAB.i18n.text(q.short), progress: active ? LAB.i18n.text(Q().progress(q)) : ""
      });
      items.push({ label: questLabel, fn: function () { completeQuest(q, n); } });
    }
    courierItems(n).forEach(function (ci) { items.push(ci); }); /* (3.5) весточки сверху */
    var tr2 = LAB.PROFS[n.prof] && LAB.PROFS[n.prof].trade;
    /* (2.6) медики и целители глубин лечат: за кредиты и по-своему; (3.7, нелогичность) — только те, кто
       лечит (heal), а не всякий, кто торгует лекарствами */
    if (LAB.medic && LAB.medic.profileOf(n)) items.push({ label: "Лечение", fn: function () { LAB.medic.healMenu(n); } });
    if (tr2) items.push({ label: "Торговля", fn: function () { tradeMenu(n, tr2); } });
    if (LAB.workshop && LAB.workshop.isEng(n)) items.push({ label: "Спросить о мастерской", fn: function () { LAB.workshop.npcTip(n); } });
    var bdg = LAB.fixtures && LAB.fixtures.badgeItem ? LAB.fixtures.badgeItem(n) : null; if (bdg) items.push(bdg);
    items.push({ label: "Спросить дорогу", fn: function () { navigate(false, true); } });
  }
  /* (3.7, нелогичность) прощание — по виду робота (bye, data.js и блоки): прежде все прощались «Протокол помощи ожидает» */
  var rdx = n.robot ? LAB.ROBOT_NPC[n.type] || {} : null;
  items.push({ label: "Попрощаться", fn: function () { say(rdx ? rdx.bye || (rdx.alive ? "Вас провожают тихим гулом." : "До свидания.") : "Береги себя, седьмой.", { robot: !!rdx && !rdx.alive }); } });
  UIx("menu", npcName(n), items);
}
function capital(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
/* (3.7, нелогичность) речь жителя — в его роде: «[строил|строила]» (пол выжившего — n.female) */
function gx(s, fem) { return String(s || "").replace(/\[([^\]|]*)\|([^\]]*)\]/g, function (m, a, b) { return fem ? b : a; }); }
function tradeMenu(n, kind) {
  var build = function () { return tradeItems(n, kind); };
  UIx("menu", "Торговля: " + npcName(n), build(), { keep: true, rebuild: build });
}
var TRADE_GOODS = {
  med: ["medkit_s", "medkit_l", "bandage", "antidote", "sorbent", "stim", "neuroblock", "painkiller", "coagulant", "antirad", "iodine"],
  food: ["stew", "ration", "noodles", "crackers", "nuts", "choco", "glucose", "medkit_s", "bread", "porridge", "fishcan", "water"],
  parts: ["scrap", "wire", "chip", "cap", "lens", "magnet", "relay", "cell", "servo", "optic", "lead", "rubber"],
  ammo: ["ammo:energy", "ammo:magnetron", "ammo:slug", "emp", "wrepair", "fieldkit", "tape"],
  all: ["medkit_s", "bandage", "ration", "ammo:energy", "chip", "gel", "reagent", "cap", "relay", "wrepair", "repairkit", "respirator", "water"]
};
/* Что продаёт житель этого вида на глубине L (и quests.js: заказчик не просит то, что продаёт сам).
   (3.7, нелогичность) торговец зарядами продаёт и ячейки своей глубины (звуковые и фазовые в «Отражении»):
   прежде «Камертон» обещал их, а в окне были одни батареи. Торговец деталями — и детали глубин
   (гидроцилиндры, смолу, шестерни: LAB.PART_DEPTH) не выше двадцати уровней: прежде их не продавал
   никто, хотя «Прохор», «Речник» и «Гроссмейстер» их обещали. Детали и ячейки своего блока —
   с первого его уровня: на 41-м «Камертон» обещал фазовые ячейки, а их продавали с 44-го. */
function tradeGoods(kind, L) {
  L = Math.max(L || 1, 1);
  var goods = (TRADE_GOODS[kind] || TRADE_GOODS.all).slice(), own = {}, blk = L > 10 ? LAB.blockOf(L) : 0;
  var ownBlock = function (dp) { return blk > 0 && dp > 10 && LAB.blockOf(dp) === blk; };
  /* одноимённых в окне нет: «Реле» Механизма рядом с обычным «Реле» звучали бы одинаково */
  var named = {};
  goods.forEach(function (id) { var d0 = LAB.ITEMS[id]; if (d0) named[d0.n] = 1; });
  if (kind === "parts") for (var pk in LAB.PART_DEPTH) {
    var pd = LAB.PART_DEPTH[pk], pi = LAB.ITEMS[pk];
    if (pd <= 10 || pk === "proto" || !pi || !pi.price || pi.dronePart || goods.indexOf(pk) >= 0 || named[pi.n]) continue;
    if ((pd <= L && LAB.Le(pd) > LAB.Le(L) - 20) || ownBlock(pd)) { goods.push(pk); own[pk] = 1; }
  }
  if (kind === "ammo") for (var ak in LAB.AMMO) {
    var ad = LAB.AMMO[ak], dp = ad.depth || 1;
    if (["energy", "magnetron", "slug", "positron"].indexOf(ak) >= 0 || ad.loot === false) continue;
    if ((dp <= L && LAB.Le(dp) > LAB.Le(L) - 25) || ownBlock(dp)) { goods.push("ammo:" + ak); own["ammo:" + ak] = 1; }
  }
  /* (3.7) и всё прочее — по глубине */
  return goods.filter(function (id) { var d = id.indexOf("ammo:") === 0 ? LAB.AMMO[id.slice(5)] : LAB.ITEMS[id]; return !!d && (own[id] || (d.depth || 1) <= L); });
}
game.tradeGoods = tradeGoods;
function crW(p) { return p + " " + plural(p, "кредит", "кредита", "кредитов"); }
function tradeItems(n, kind) {
  var goods = tradeGoods(kind, G.L);
  var k = priceK() * (n.robot ? 1 : 0.9 * chaK() * resK());
  var items = goods.map(function (id) {
    var isAmmo = id.indexOf("ammo:") === 0, name = isAmmo ? LAB.AMMO[id.slice(5)].n : LAB.ITEMS[id].n;
    var base = isAmmo ? (LAB.AMMO[id.slice(5)].price || 40) : LAB.ITEMS[id].price;
    var p = Math.max(2, Math.round(base * k));
    /* (3.7, нелогичность) цена — с единицей: «— 25 кредитов», а не «— 25» */
    return { label: "Купить: " + name + " — " + crW(p), fn: function () { buy(id, p); } };
  });
  /* (1.5) продать можно всё: выживший своё берёт дороже */
  items.push({ label: "Продать: оружие, броню, детали, ценности и всё остальное", fn: function () {
    if (LAB.supply) LAB.supply.sellMenu({ who: "npc", npc: kind, robot: !!n.robot, name: "Скупка: " + npcName(n) }, function () { tradeMenu(n, kind); });
  } });
  /* (3.7, нелогичность) строка-сведение, не «недоступный пункт»; «1 кредит», а не «1 кредитов» */
  var info0 = "У вас " + crW(G.credits || 0);
  items.unshift({ label: info0, info: true, keep: true, fn: function () { say(info0 + "."); } });
  return items;
}

/* ════════ ЗАДАНИЯ ════════ */
/* (3.6) Поручения выживших — quests.js: без предела, каждое следующее тяжелее
   прежнего, с двумя путями на выбор, главами по ремеслу заказчика, развилками
   и доверием. Здесь — входы для остальной игры. */
function Q() { return LAB.quests || null; }
game.QUEST_ACTIVE = 3;
game.questStage = function (n) { return Q() ? Q().stage(n) : 0; };
function takeQuest(n) { if (Q()) Q().take(n); }
game.takeQuest = takeQuest;
function completeQuest(q, n) { if (Q()) Q().complete(q, n); }
game.completeQuest = completeQuest;
function activeQuests() { return Q() ? Q().active() : G.quests.filter(function (q) { return !q.done && q.type !== "main"; }); }
game.activeQuests = activeQuests;
game.abandonQuest = function (q) { return Q() ? Q().abandon(q) : false; };
game.rewardText = function (q) { return Q() ? Q().rewardText(q) : ""; };
game.questProgress = function (q) { return Q() ? Q().progress(q) : ""; };
game.reservedBadges = function () { return Q() ? Q().reservedBadges() : 0; };
/* весточки, посылки и помощь раненым — у того, кому они предназначены */
function courierItems(n) { return Q() ? Q().npcItems(n) : []; }
game.courierItems = courierItems;
/* вошли в помещение: вещь из поручения, осмотр этажа */
function questRoom(r) { if (Q()) Q().onRoom(r); }
function checkQuests() { if (Q()) Q().check(); }
game.checkQuests = checkQuests;

/* ════════ НАВИГАТОР (два пальца вправо) ════════
   Без карты этажа «Эхо» слышит, где лестница или шлюз, и ведёт к ним
   по участкам маршрута, выдавая новый участок у каждой двери. С картой
   сразу описывает весь маршрут. Остальные цели — известные игроку. */
var navIdx = 0, navLast = 0;
function known(o) { return !!(CUR.fs.mapped || (CUR.seen && CUR.seen[idx(o.x, o.y)])); }
function navTargets() {
  var list = [];
  var down = findObj("stairs_down") || findObj("gate_down") || findObj("reactor");
  var el = findObj("elevator"), up = findObj("stairs_up");
  if (down) list.push({ n: down.type === "stairs_down" ? (stairBlocked(down) ? "лестница вниз (завалена)" : "лестница вниз") : down.type === "gate_down" ? "гермошлюз на уровень ниже" : down.final ? "пульт «Истока»" : "пульт реактора", o: down, main: true }); /* (3.7) на последнем уровне — не реактор */
  /* (3.6) цели поручений на этом этаже: заказчик рассказал, где они */
  if (Q()) Q().navTargets().forEach(function (t) { list.push(t); });
  var riftTarget = LAB.rift && LAB.rift.nav();
  if (riftTarget) list.push(riftTarget);
  var hauntTarget = LAB.haunt && LAB.haunt.nav();
  if (hauntTarget) list.push(hauntTarget);
  /* (3.6) книжный шкаф, выбранный в библиотечном каталоге */
  if (LAB.library) LAB.library.navTargets().forEach(function (t) { list.push(t); });
  if (el && known(el)) list.push({ n: "лифт этажей", o: el });
  if (up && known(up)) list.push({ n: "лестница вверх", o: up });
  var gc = floorItems().filter(function (it) { return it.kind === "gatepass" && CUR.seen && CUR.seen[idx(it.x, it.y)]; })[0];
  if (gc) list.push({ n: itemName(gc).toLowerCase(), cell: [gc.x, gc.y] });
  var vend = nearestObj(["vending"], true); if (vend) list.push({ n: "торговый терминал", o: vend });
  var sn = nearestObj(["snacks"], true); if (sn && body().food < 60) list.push({ n: "автомат с едой", o: sn });
  /* (2.0) мастерскую этажа «Эхо» слышит с прибытия: станки гудят */
  var wb = nearestObj(["workbench"], true), shop = shopObj();
  if (!wb && shop) list.splice(1, 0, { n: "станки мастерской", o: shop, main: true });
  else if (wb) list.splice(wb === shop ? 1 : list.length, 0, { n: "мастерская", o: wb });
  /* (3.6, жалобы игроков) химический стол — «Эхо» слышит вытяжку с прибытия: ведёт постепенно, а с картой — до места */
  var chl = nearestObj(["chemlab"], false); if (chl) list.push({ n: "химический стол" + (chl.room >= 0 && CUR.fl.rooms[chl.room] && CUR.fl.rooms[chl.room].num ? ", помещение " + CUR.fl.rooms[chl.room].num : ""), o: chl, main: true });
  var cap = findObj("capsule"); if (cap && known(cap)) list.push({ n: "капсула восстановления", o: cap });
  var t = nearestObj(["terminal"], true); if (t) list.push({ n: "ближайший терминал", o: t });
  var m = nearestObj(["magnetron"], true); if (m && CUR.fl.needPower && !CUR.fs.power) list.push({ n: "магнетронная установка", o: m });
  var p = nearestObj(["positron"], true); if (p && CUR.fl.needRubble && !CUR.fs.rubble) list.push({ n: "позитронная установка", o: p });
  var rd = nearestObj(["radio"], true); if (rd && rd.melodyFor && !G.melodies[melKey(rd.melodyFor)]) list.push({ n: "радиоприёмник с мелодией", o: rd });
  var it = nearestItem(); if (it) list.push({ n: "ближайшая вещь: " + itemName(it).toLowerCase(), cell: [it.x, it.y] });
  var sup = nearestObj(["supply"], true); if (sup) list.push({ n: "пункт снабжения", o: sup });
  /* (1.5) в коридоре — его двери: кабинетов у стен бывает больше двадцати */
  var cr = LAB.corrOf(CUR.fl, G.x, G.y), cds = cr ? corridorDoors(cr) : [];
  if (cds.length) list.push({ n: "двери этого коридора: " + cds.length, doors: cds });
  return list;
}
/* Двери кабинетов в стенах коридора — ближние первыми; тайные — только найденные. */
function corridorDoors(cr) {
  return (cr.annex || []).map(function (id) { return CUR.fl.doors[parseInt(id.slice(1), 10)]; }).filter(function (d) {
    return d && !(d.lock && d.lock.type === "secret" && !secretFound(d));
  }).sort(function (a, b) { return (Math.abs(a.x - G.x) + Math.abs(a.y - G.y)) - (Math.abs(b.x - G.x) + Math.abs(b.y - G.y)); });
}
function doorFront(d) {
  var v = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (var i = 0; i < 4; i++) { var x = d.x + v[i][0], y = d.y + v[i][1]; if (cellType(x, y) === T.CORR) return [x, y]; }
  return [d.x, d.y];
}
function shopObj() { var id = CUR.fl && CUR.fl.shop; if (!id) return null; for (var i = 0; i < CUR.fl.objs.length; i++) if (CUR.fl.objs[i].id === id) return CUR.fl.objs[i]; return null; }
game.shopObj = shopObj;
function nearestObj(types, onlyKnown) {
  var best = null, bd = 1e9;
  CUR.fl.objs.forEach(function (o) { if (types.indexOf(o.type) < 0) return; if (onlyKnown && !known(o)) return; var d = Math.abs(o.x - G.x) + Math.abs(o.y - G.y); if (d < bd) { bd = d; best = o; } });
  return best;
}
function nearestItem() {
  var best = null, bd = 1e9;
  floorItems().forEach(function (it) {
    var r = roomAt(it.x, it.y); if (!r) return;
    var known2 = CUR.seen && CUR.seen[idx(it.x, it.y)];
    if (!known2) return;
    var d = Math.abs(it.x - G.x) + Math.abs(it.y - G.y); if (d < bd) { bd = d; best = it; } });
  return best;
}
/* Путь: по открытым дверям и тем, что можно открыть; запертые — до двери. */
function navSolid(x, y) { return !!(objAt(x, y) || npcAt(x, y) || LAB.solidAt(CUR.fl, x, y)); }
function navPassDoor(d) { return !doorBlock(d) && !(d.lock && d.lock.type === "secret" && !secretFound(d)); }
function routeTo(cell, goalObj) {
  function goal(x, y) {
    if (goalObj) return touchesObject(goalObj, x, y) && !navSolid(x, y);
    return x === cell[0] && y === cell[1] && !navSolid(x, y);
  }
  if (goal(G.x, G.y)) return [];
  return LAB.route(CUR.fl, CUR.fs, G.x, G.y, goal, { passDoor: navPassDoor, block: npcAt });
}
/* Ближайшая точка на пути: первая дверь или проход в другое пространство. */
function waypoint(path) {
  var here = spaceAt(G.x, G.y);
  for (var i = 0; i < path.length; i++) {
    var c = path[i], tt = cellType(c[0], c[1]);
    if (tt === T.DOOR) return { k: i + 1, what: "door", d: doorAt(c[0], c[1]) };
    var sp = spaceAt(c[0], c[1]);
    if (sp !== here) return { k: i + 1, what: sp.charAt(0) === "c" ? "corr" : "room", room: roomAt(c[0], c[1]) };
  }
  return null;
}
function spaceAt(x, y) { var r = roomAt(x, y); if (r) return "r" + r.id; var c = LAB.corrOf(CUR.fl, x, y); return c ? "c" + c.id : "x"; }
function navigate(cycle, fromNpc) {
  if (G.stair) { stairsInfo(); return; }
  if (!game.entered) return;
  if (navJammed()) return;
  var list = navTargets();
  if (!list.length) { say("Навигатору не на что указать."); return; }
  var now = Date.now();
  if (cycle && now - navLast < 4000) navIdx = (navIdx + 1) % list.length; else if (!cycle || now - navLast >= 4000) navIdx = 0;
  navLast = now;
  var tgt = list[navIdx % list.length];
  /* двери коридора — ведём к ближайшей; весь список — в окне навигатора */
  if (tgt.doors) {
    var dn = tgt.doors[0], rn = CUR.fl.rooms[dn.room];
    var nd = tgt.doors.length;
    tgt = { n: (rn && rn.sign ? rn.sign : "дверь кабинета") + (nd > 1 ? ", ближайшая из " + nd + " " + plural(nd, "двери", "дверей", "дверей") + " коридора" : ", единственная дверь коридора"), cell: doorFront(dn) };
  }
  navStop();
  var path = routeTo(tgt.cell, tgt.o);
  var more = list.length > 1 && !fromNpc ? LAB.K(" Ещё раз " + LAB.gw("nav", "два пальца вправо") + " — следующая цель.", " Ещё раз N — следующая цель.") : "";
  if (!path) {
    /* закрыто: путь до ближайшей запертой двери на пути */
    var p2 = LAB.route(CUR.fl, CUR.fs, G.x, G.y, function (x, y) { return tgt.o ? touchesObject(tgt.o, x, y) : (x === tgt.cell[0] && y === tgt.cell[1]); }, { passDoor: function (d) { return !(d.lock && d.lock.type === "secret" && !secretFound(d)); } });
    var blockDoor = null;
    if (p2) for (var i = 0; i < p2.length; i++) { var dd = doorAt(p2[i][0], p2[i][1]); if (dd && doorBlock(dd)) { blockDoor = dd; break; } }
    if (blockDoor) {
      var pd = LAB.route(CUR.fl, CUR.fs, G.x, G.y, function (x, y) { return x === blockDoor.x && y === blockDoor.y; }, { goalDoors: true, passDoor: function (d) { return !doorBlock(d) && !(d.lock && d.lock.type === "secret" && !secretFound(d)); } });
      var plain = blockDoor.lock && /^(card|key|code)$/.test(blockDoor.lock.type);
      var full = CUR.fs.mapped || fromNpc;
      var wp = !full && pd ? waypoint(pd) : null;
      if (wp && wp.k < pd.length) { var sub2 = pd.slice(0, wp.k); say("Цель: " + tgt.n + ". Дальше путь перекрыт запертой дверью. Ближайшая точка — " + wpName(wp) + ". " + navText(sub2) + more); A("navStart", sub2); navFollowStart(sub2[sub2.length - 1], null, wpName(wp)); return; }
      say("Цель: " + tgt.n + ". Путь перекрыт: " + lockText(blockDoor) + "." + (plain ? "" : " " + doorBlock(blockDoor)) + (pd && pd.length ? " До этой двери " + lowFirst(navText(pd)) : ""));
      if (pd && pd.length > 1) A("navStart", pd); else A("navPing", G.x, G.y);
      if (pd && pd.length >= 2) navFollowStart(pd[pd.length - 2], null, "запертая дверь"); /* ведём до клетки перед дверью */
    } else say("Цель: " + tgt.n + ". Пути не видно: возможно, за тайной дверью.");
    return;
  }
  if (!CUR.fs.mapped && !fromNpc && tgt.main) {
    var w = waypoint(path);
    if (w && w.k < path.length) {
      var sub = path.slice(0, w.k);
      say("Цель: " + tgt.n + ". Ближайшая точка — " + wpName(w) + ". " + navText(sub) +
        (navMode() === "free" ? " Дойдёте — спросите снова." : " У этой точки «Эхо» укажет следующий участок.") + more);
      A("navStart", sub);
      navFollowStart(tgt.cell, tgt.o, tgt.n, path, sub[sub.length - 1]);
      return;
    }
  }
  say((fromNpc ? "«Иди так»: " : "") + "Цель: " + tgt.n + ". " + navText(path) + more);
  A("navStart", path);
  navFollowStart(tgt.cell, tgt.o, tgt.n, path);
}
/* ── Режимы навигатора ──
   full — подробно: весь путь, потом по шагам — повороты и «цель близко»;
   brief — кратко: сколько шагов и куда сначала, потом только «цель рядом»;
   beacon — по звуку: маяк навигатора звучит впереди на пути, пока не дойдёте;
   free — свободно: путь только по запросу, без ведения. В бою подсказки
   короче. Ведение снимается у цели, на другом этаже и через три минуты. */
function navMode() { var m = S.navMode; return m === "brief" || m === "beacon" || m === "free" ? m : "full"; }
game.navMode = navMode;
function stepDir(c, px, py) { return c[0] > px ? "E" : c[0] < px ? "W" : c[1] > py ? "S" : "N"; }
function firstSeg(path) {
  var d0 = null, n = 0, px = G.x, py = G.y;
  for (var i = 0; i < path.length; i++) { var d = stepDir(path[i], px, py); if (d0 && d !== d0) break; d0 = d; n++; px = path[i][0]; py = path[i][1]; }
  return [d0, n];
}
/* (3.7) «Ближайшая точка — проход в коридор. Всего 11 шагов: …» и «До этой двери всего 11 шагов: …»
   (строчная — lowFirst выше) — прежде «…коридор: Всего 11 шагов: 6 шагов…»: заглавная после
   двоеточия и два двоеточия подряд */
function navText(path) {
  if (!path || !path.length) return "Вы на месте.";
  var mode = navMode();
  if (mode === "brief") { var sg = firstSeg(path); return "Всего " + stepsW(path.length) + ", сначала " + stepsW(sg[1]) + " " + LAB.DIRTO[sg[0]] + "."; }
  if (mode === "beacon") return "Всего " + stepsW(path.length) + ". Идите на звук маяка навигатора: он звучит впереди на пути.";
  return describePath(path);
}
var navFollow = null, navTimer = null;
function navStop() { navFollow = null; if (navTimer) { clearInterval(navTimer); navTimer = null; } }
function navFollowStart(cell, o, name, path, next) {
  navStop();
  var mode = navMode();
  if (mode === "free" || (!cell && !o)) return;
  path = path || routeTo(cell, o);
  if (!path || !path.length) return;
  navFollow = { cell: cell || null, o: o || null, name: name, mode: mode, key: CUR.key, t0: Date.now(),
    dir: firstSeg(path)[0], path: path, x: G.x, y: G.y, next: next, staged: !!next, blocked: false, near: false };
  navTimer = setInterval(function () { LAB.safe(navUpdate); }, 1300);
}
/* Герой уже у цели: рядом с вещью или на самой точке пути. */
function navAt(nf) {
  if (nf.o) return touchesObject(nf.o, G.x, G.y) || (!nf.o.wallFrom && G.x === nf.o.x && G.y === nf.o.y);
  return !!nf.cell && G.x === nf.cell[0] && G.y === nf.cell[1];
}
function navLive() {
  var nf = navFollow;
  if (!nf || !game.entered || nf.key !== CUR.key || Date.now() - nf.t0 > 180000) { navStop(); return null; }
  return nf;
}
function navUpdate() {
  var nf = navLive(); if (!nf) return;
  if (LAB.bg || game.paused || G.stair || (LAB.ui && LAB.ui.layer())) return; /* (3.5) в фоне маяк молчит */
  if (navAt(nf) || navInterference()) return;
  var p = followRoute(nf);
  if (p && p.length && nf.mode === "beacon") A("navPing", p[0][0], p[0][1]);
}
function followRoute(nf) {
  var p = nf.path;
  if (p && (G.x !== nf.x || G.y !== nf.y)) {
    p = p.length && p[0][0] === G.x && p[0][1] === G.y ? p.slice(1) : null;
  }
  if (p && nf.o) {
    var end = p[p.length - 1] || [G.x, G.y];
    if (!touchesObject(nf.o, end[0], end[1])) p = null;
  }
  if (p && p.some(function (c) {
    var d = doorAt(c[0], c[1]);
    return d ? !doorOpen(d) && !navPassDoor(d) : navSolid(c[0], c[1]);
  })) p = null;
  if (!p) p = routeTo(nf.cell, nf.o);
  nf.path = p; nf.x = G.x; nf.y = G.y;
  if (!p && !nf.blocked) sayq("Путь к цели перекрыт. «Эхо» продолжит вести, когда путь освободится.");
  if (p && nf.blocked) { nf.dir = null; sayq("Путь к цели снова открыт."); }
  nf.blocked = !p;
  return p;
}
/* После каждого шага: у цели — сказать; в подробном режиме — повороты. */
function navFollowStep() {
  var nf = navLive(); if (!nf) return;
  nf.t0 = Date.now();
  if (navInterference()) { nf.dir = null; return; }
  if (navAt(nf)) { navStop(); A("navPing", G.x, G.y); sayq("Вы у цели: " + nf.name + "."); return; }
  var p = followRoute(nf);
  if (!p || !p.length) return;
  var remaining = p.length;
  if (nf.staged && !CUR.fs.mapped) {
    var w = waypoint(p), sub = w ? p.slice(0, w.k) : p, next = sub[sub.length - 1];
    if (nf.mode !== "beacon" && nf.next && nf.next[0] === G.x && nf.next[1] === G.y) {
      sayq((w ? "Дальше — " + wpName(w) : "Остался последний участок") + ". " + navText(sub));
      nf.dir = firstSeg(p)[0];
    }
    nf.next = next;
    p = sub;
  }
  if (nf.mode !== "full") { if (remaining <= 2 && !nf.near) { nf.near = true; sayq("Цель рядом."); } return; }
  var sg = firstSeg(p), d0 = sg[0];
  if (d0 !== nf.dir) {
    var fight = LAB.combat && LAB.combat.danger && LAB.combat.danger();
    sayq(fight ? capital(LAB.DIRTO[d0]) + "." : "Теперь " + LAB.DIRTO[d0] + ", " + stepsW(sg[1]) + ".");
    nf.dir = d0;
  } else if (remaining === 3 && !nf.near) { nf.near = true; sayq("Цель близко: " + stepsW(3) + "."); }
}
game.navStop = navStop;
game.navFollow = function () { return navFollow; };
game._routeTo = function (cell, o) { return routeTo(cell, o); };
game.navigateTo = function (t) { return navigateTo(t); };
game._navPath = function () { return navFollow ? followRoute(navFollow) : null; };
function wpName(w) {
  if (w.what === "door") { var r = w.d && CUR.fl.rooms[w.d.room]; return "дверь" + (r && r.sign && roomAt(G.x, G.y) !== r ? " «" + r.sign + "»" : ""); }
  if (w.what === "corr") return "проход в коридор";
  return "вход в помещение" + (w.room ? " «" + w.room.name + "»" : "");
}
game.navigate = navigate;
function describePath(path) {
  if (!path || !path.length) return "Вы на месте.";
  var segs = [], px = G.x, py = G.y, cur = null, n = 0;
  path.forEach(function (c) {
    var d = c[0] > px ? "E" : c[0] < px ? "W" : c[1] > py ? "S" : "N";
    if (d === cur) n++; else { if (cur) segs.push([cur, n]); cur = d; n = 1; }
    px = c[0]; py = c[1];
  });
  if (cur) segs.push([cur, n]);
  var words = segs.slice(0, 4).map(function (s) { return stepsW(s[1]) + " " + LAB.DIRTO[s[0]]; });
  return "Всего " + stepsW(path.length) + ": " + words.join(", затем ") + (segs.length > 4 ? ", и дальше." : ".");
}

/* ════════ АПТЕЧКА, ОРУЖИЕ ════════ */
/* (2.6) Пошаговый режим: действие стоит ходов — мир успевает сделать столько тактов. */
function turns(n, why) { if (S.turnBased && LAB.combat && LAB.combat.spendTurns) LAB.combat.spendTurns(n, why); }
/* (2.6) Чем лечить раны: аптечки всех глубин, бинты, травяные сборы, наборы —
   без стимуляторов (передозировка) и того, что бьёт по нервам или тратит энергию. */
/* (3.7, нелогичность) лечение вещи — и в fx.heal: лекарства глубин (бальзам из смолы, тёплая вода Колыбели,
   нанобинт, сок первого дерева) лечат через useFx, и быстрое лечение их не видело — говорило «Аптечек нет»;
   кровь useFx останавливает и сам, когда лечит от тридцати */
function healOf(d) { return (d && (d.heal || (d.fx && d.fx.heal))) || 0; }
function cureOf(d) { return !!(d && (d.cure || (d.fx && d.fx.cure))); }
function stopsBleed(d) { return !!(d && (d.stopBleed || (d.fx && (d.fx.stopBleed || d.fx.heal >= 30)))); }
game.healOf = healOf;
function healMeds() {
  return Object.keys(G.inv).filter(function (id) {
    var d = LAB.ITEMS[id], h = healOf(d);
    return !!d && (G.inv[id] || 0) > 0 && d.kind === "use" && h > 0 && !d.overdose && !d.en && !(d.fx && d.fx.en) && !d.shock && (stopsBleed(d) || cureOf(d) || h >= 15);
  });
}
/* по ране: лишнего поменьше, но недолеченное весит больше — а при малом здоровье втрое */
function bestMed(list, miss, low) {
  var best = null, bs = 1e9;
  list.forEach(function (id) {
    var d = LAB.ITEMS[id], h = healOf(d);
    var sc = (h >= miss ? h - miss : (miss - h) * (low ? 3 : 1.5)) + (d.price || 0) * 0.01;
    if (sc < bs) { bs = sc; best = id; }
  });
  return best;
}
game.healMeds = healMeds;
function useMedkit() {
  if (!game.entered) return;
  var meds = healMeds(), low = G.hp < G.hpMax * 0.3, D = LAB.ITEMS;
  /* кровотечение — сначала бинт (самое малое, что останавливает кровь); тяжёлая интоксикация — антидот или сорбент */
  if (G.st.bleed && G.hp > G.hpMax * 0.3) {
    var stop = meds.filter(function (id) { return stopsBleed(D[id]) && healOf(D[id]) < 60; });
    if (stop.length) { stop.sort(function (a, b) { return healOf(D[a]) - healOf(D[b]) || (D[a].price || 0) - (D[b].price || 0); }); return useItem(stop[0]); }
  }
  if (G.st.poison && (G.inv.antidote || 0) > 0 && G.hp > G.hpMax * 0.35) return useItem("antidote");
  if (body().tox >= 50 && G.hp > G.hpMax * 0.35) { if ((G.inv.antidote || 0) > 0) return useItem("antidote"); if ((G.inv.sorbent || 0) > 0) return useItem("sorbent"); }
  var miss = G.hpMax - G.hp;
  if (miss <= 0 && !G.st.poison && !G.st.bleed) { say("Здоровье полное: " + G.hp + " из " + G.hpMax + "." + (body().neuro >= 60 && (G.inv.neuroblock || 0) > 0 ? " Нейронагрузку снимет нейроблокатор: инвентарь, «Аптечки и лекарства»." : "")); return; }
  /* отравлены — то, что снимает яд; кровит — то, что останавливает кровь; иначе — по ране */
  var pool = G.st.poison ? meds.filter(function (id) { return cureOf(D[id]); }) : [];
  if (!pool.length && G.st.bleed) pool = meds.filter(function (id) { return stopsBleed(D[id]); });
  if (!pool.length) pool = meds;
  var pick = pool.length ? bestMed(pool, Math.max(1, miss), low) : null;
  if (!pick && (G.inv.stim || 0) > 0) pick = "stim";
  else if (!pick && G.st.poison && (G.inv.antidote || 0) > 0) pick = "antidote";
  if (!pick) { LAB.UI.error(); say("Аптечек нет. Ищите их в комнатах, медпунктах и шкафах, купите у аптечного автомата у капсулы или соберите в мастерской из биогеля и реагента."); return; }
  useItem(pick);
}
game.useMedkit = useMedkit;
function useItem(id) {
  var d = LAB.ITEMS[id];
  if (!d || !(G.inv[id] > 0)) { say("Нет: " + (d ? d.n : id) + "."); return false; }
  if (id === "airmask" || id === "oxygen_tank") return useAirGear(id);
  if (LAB.deepSys && LAB.deepSys.useSpecial(id, d)) return false; /* (после 4.1) страховочная сбруя — у ствола среза */
  if (LAB.repair && LAB.repair.isKit(id)) return LAB.repair.use(id); /* (2.0) походные ремкомплекты */
  if (id === "lockcard" && LAB.load) return LAB.load.useCard(); /* (после 4.6) ключ-карта складской ячейки */
  if (d.kind === "implant" && LAB.implants) return LAB.implants.useChip(id); /* (2.0) чип импланта — вживить */
  if (d.kind === "trap" && LAB.traps) return LAB.traps.use(id);
  if (d.chem && LAB.chem) return LAB.chem.use(id); /* (3.0) составы химии: смазки, капсулы, мази, культуры, приманка */
  if (d.rubble && LAB.rubble) return LAB.rubble.use(id); /* (3.0) домкрат — под завал на лестнице */
  if (d.brew && LAB.kitchen) return LAB.kitchen.useItem(id); /* (3.0) чайный пакетик и кофе — у чайника (kitchen.js) */
  if (d.kind === "throw") {
    if (d.fx && d.fx.gren && LAB.combat) return LAB.combat.throwGrenade(id);
    if (id === "emp") { if (LAB.combat) LAB.combat.throwEmp(); return true; }
    if (d.fx && (d.fx.decoy || d.fx.blind) && LAB.workshop) return LAB.workshop.throwDevice(id);
    return throwItem(id, d.fx && d.fx.emp ? "emp" : "noise");
  }
  if (d.kind === "deploy" || (d.fx && d.fx.deploy)) {
    if (!LAB.combat) return false;
    var at = LAB.combat.deployTurret(d.fx && d.fx.deploy || 30, d.fx && d.fx.dmgK);
    if (!at) { say("Здесь турель не встанет: впереди занято."); return false; }
    G.inv[id]--;
    /* (3.7, нелогичность) без рода в глаголе: прежде «Переносной садовник раскрылась» */
    say("Раскрыто: " + d.n.charAt(0).toLowerCase() + d.n.slice(1) + ", " + relDir(at.x, at.y) + ". Ищет цели на своей линии. Выстрелов — " + (d.fx.deploy || 30) + "." + (d.fx.dmgK > 1 ? " Бьёт сильнее обычной." : ""));
    UIx("refresh"); return true;
  }
  if (d.fx && (d.fx.pick || d.fx.map || d.fx.jam || d.fx.antitox || d.fx.scan || d.fx.shield || d.fx.haste || d.fx.cloak || d.fx.heal || d.fx.en || d.fx.cure || d.fx.unslow || d.fx.food || d.fx.wake || d.fx.detox || d.fx.neuro || d.fx.stopBleed || d.fx.regen || d.fx.stitch || d.fx.memory || d.fx.antimut)) return useFx(id, d);
  if (id === "plate") return installPlate();
  if (id === "decoder") { say("Декодер применяется у двери с картридером: " + LAB.K(LAB.gw("interact", "двойное касание") + " у двери.", "Enter у двери.")); return false; }
  if (id === "okokey") { say("Служебный ключ ОКО прикладывают к турели вплотную — подходите наискосок, вне её линии огня — или к терминалу безопасности, раздел «Оборонная сеть»: " + LAB.K(LAB.gw("interact", "двойное касание") + " рядом.", "Enter рядом.")); return false; }
  if (d.kind === "part") { say("Это деталь для мастерской."); return false; }
  /* (1.5) инструменты не тратятся, ценности — на продажу, изолента — на камеру ОКО */
  /* (3.7, нелогичность) и всё, что лежит в «Ценностях» (cat valuable): жетон погибшего (kind misc) прежде
     шёл дальше, в «съесть», и пропадал от нажатия в окне ценностей */
  if (d.kind === "tool" || d.kind === "valuable" || d.cat === "valuable" || id === "tape") { if (LAB.zones && LAB.zones.useItem) return LAB.zones.useItem(id, d); say(d.n + ". " + d.desc); return false; }
  var food = d.kind === "food", sip = food && (d.eat === "gulp" || d.eat === "sip");
  /* (3.7, нелогичность) суп-концентрат и лапшу заливают кипятком (kitchen.js: чайник, самовар, кран автомата
     с едой): концентрат всухую не съесть, сухую лапшу — разве что погрызть: половина сытости, без тепла */
  if (d.hot === "only") { say(d.n + " — сухой порошок: его заливают кипятком у чайника, у самовара или из крана автомата с едой."); return false; }
  if (d.hot === "dry") d = dryFood(d);
  /* сытому еда не лезет, а питьё — всегда */
  if (food && !sip && body().food >= 100 && !d.en && !d.small) { say("Вы сыты: больше не лезет."); return false; } /* (после 4.0) горсть ягод, лист, стручок — и сытым */
  G.inv[id]--;
  if (G.craftN && G.craftN[id] > 0) G.craftN[id]--; /* (3.5) потрачена — считаем, что собранная */
  var msg = [];
  /* несвежая еда — токсины */
  if (food && d.stale && Math.random() < d.stale) { msg.push("Несвежее: подташнивает."); bodyApply({ tox: 15 }, msg); }
  var od = d.overdose && body().tox >= 70 && !(LAB.chem && LAB.chem.noOverdose()); /* передозировка: стимулятор не лечит, а бьёт по сердцу; (3.0) фармакологу не грозит */
  /* стакан из автомата лечит, как сам автомат: с глубиной больше — (3.5) той глубины, где куплен */
  var cupL = d.cup ? (G.cupL && G.cupL[id] && G.cupL[id].length ? G.cupL[id].shift() : G.L) : 0;
  /* (3.7, нелогичность) стакан под крышкой горячий с полчаса, остывший — слабее: прежде «не остывал» никогда */
  var cupT = d.cup && G.cupT && G.cupT[id] && G.cupT[id].length ? G.cupT[id].shift() : null;
  var cold = cupT != null && (G.day || 0) * 1440 + (G.min || 0) - cupT > 40;
  var hv = d.cup ? Math.round(d.heal * (1 + (LAB.Le(Math.min(cupL, G.L)) - 1) * 0.15) * (cold ? 0.6 : 1)) : d.heal;
  if (cold) { msg.push("Напиток остыл: греет и бодрит слабее."); d = coldCup(d); }
  if (hv && LAB.chem) hv = Math.round(hv * LAB.chem.healK(id, d)); /* (3.0) фармакология: лекарства в умелых руках лечат сильнее */
  if (d.heal && !od) { var before = G.hp; G.hp = Math.min(G.hpMax, G.hp + Math.round((/^medkit|^bandage/.test(id) && LAB.ach && LAB.ach.has("medic") ? Math.round(hv * 1.17) : hv) * (LAB.stats ? LAB.stats.K.heal() : 1))); if (LAB.stats) LAB.stats.healed(G.hp - before); /* (после 4.6) регенерация */ if (G.hp > before || !food) msg.push("Здоровье плюс " + (G.hp - before) + ", теперь " + G.hp + " из " + G.hpMax + "."); }
  if (d.en) { var e0 = G.en; G.en = Math.min(G.enMax, G.en + d.en); msg.push("Энергия имплантов " + G.en + (G.en > e0 ? "" : ", и так полная") + "."); }
  if (d.cure && G.st.poison) { G.st.poison = 0; msg.push("Отравление снято."); }
  if (LAB.stash) { var pc = LAB.stash.cure(id); if (pc) msg.push(pc); } /* (2.5) клещ из хранилища */
  if (d.unslow) { G.st.slow = 0; G.st.web = 0; }
  bodyApply(d, msg);
  if (LAB.chem) LAB.chem.afterUse(id); /* (3.0) мутагенные составы, сыворотка из взвеси, фармаколог */
  if (d.plantFruit && LAB.plants) LAB.plants.eat(id, d, msg); /* (после 4.0) плод: прибавка к характеристике, курс опытной линии, мутаген из тумана */
  if (food) eatSound(d.eat);
  else A("play", /^bandage|^coagulant$/.test(id) ? "bandage_tear" : /^herb_/.test(id) ? "eat_chew" : id === "sorbent" || id === "neuroblock" ? "pills_rattle" : id === "antidote" || id === "stim" || id === "energy_d" ? "inject" : "heal");
  say((food ? (sip ? "Вы выпили: " : "Вы съели: ") + d.n.charAt(0).toLowerCase() + d.n.slice(1) + ". " : d.n + ". ") + (d.x ? d.x + " " : "") + msg.join(" ") + " Осталось: " + (G.inv[id] || 0) + ".");
  if (LAB.oko && LAB.oko.react) LAB.oko.react(food ? (sip ? "drink" : "eat") : d.heal ? "heal" : "");
  UIx("refresh");
  if (food) autosaveSoon();
  /* (2.6) пошаговый режим: большая аптечка — перевязка и уколы, это два хода */
  var heavy = !food && (d.heal || 0) >= 60;
  turns(heavy ? 2 : 1, heavy ? "heal" : "");
  return true;
}
game.useItem = useItem;
/* (3.7) сухая лапша без кипятка: половина сытости, ни здоровья, ни бодрости */
function dryFood(d) { var c = {}; for (var k in d) c[k] = d[k]; c.food = Math.round((d.food || 0) / 2); delete c.heal; delete c.wake; c.x = "Всухомятку, без кипятка: сытнее она в кипятке."; return c; }
/* (3.7) остывший стакан: бодрость, сытость и энергия — на шесть десятых */
function coldCup(d) { var c = {}; for (var k in d) c[k] = d[k]; ["wake", "food", "en"].forEach(function (k) { if (c[k]) c[k] = Math.round(c[k] * 0.6); }); return c; }
/* Предметы с действием fx (мастерская и блоки). */
function useFx(id, d) {
  var fx = d.fx, msg = [];
  if (fx.pick) { say("Отмычку применяют у двери под ключ: " + LAB.K(LAB.gw("interact", "двойное касание") + " у двери.", "Enter у двери.")); return false; }
  if (fx.map) { mapFloor(); msg.push("Карта этажа загружена в «Эхо»: навигатор ведёт до целей целиком."); }
  /* (3.7, нелогичность) фраза — по самой вещи и с её временем (такт — полсекунды): прежде петля с песней, чужой
     жетон и бусина тишины тоже «включали глушилку», и не говорилось, надолго ли */
  if (fx.jam) { G.st.jam = Math.max(G.st.jam || 0, fx.jam); msg.push((id === "jammer" ? "Глушилка включена: к" : "К") + "амеры и датчики ОКО вас не видят — " + secs(fx.jam) + "."); }
  /* (3.7, нелогичность) респиратор и фильтр защищают дыхание — газ, споры, ядовитые пары (st.antitox);
     яд укуса и съеденное они не останавливают, и яд, что уже в крови, от маски не выходит. Антитоксин —
     лекарство (fx.cure): снимает отравление и на время гасит и вдохнутое, и то, что в крови (st.atoxIn) */
  if (fx.antitox) {
    G.st.antitox = Math.max(G.st.antitox || 0, fx.antitox);
    if (fx.cure) { G.st.atoxIn = Math.max(G.st.atoxIn || 0, fx.antitox); G.st.atoxSrc = "drug"; msg.push("Яды, споры и туман пока не действуют."); }
    else { if (!(G.st.atoxIn > 0)) G.st.atoxSrc = "mask"; msg.push("Дышите через фильтр: газ, споры и ядовитые пары пока не действуют. От укуса и от съеденного фильтр не спасёт."); }
  }
  if (fx.shield) { G.st.shield = Math.max(G.st.shield, fx.shield); G.st.shieldT = 40; msg.push("Щит: " + G.st.shield + "."); }
  if (fx.haste) { G.st.haste = Math.max(G.st.haste, fx.haste); msg.push("Ускорение."); }
  if (fx.cloak) { G.st.cloak = Math.max(G.st.cloak, fx.cloak); msg.push("Маскировка."); }
  if (fx.heal) { var b = G.hp; G.hp = Math.min(G.hpMax, G.hp + Math.round(fx.heal * (LAB.chem ? LAB.chem.healK(id, d) : 1) * (LAB.stats ? LAB.stats.K.heal() : 1))); if (LAB.stats) LAB.stats.healed(G.hp - b); msg.push("Здоровье плюс " + (G.hp - b) + ", теперь " + G.hp + " из " + G.hpMax + "."); }
  if (fx.en) { G.en = Math.min(G.enMax, G.en + fx.en); msg.push("Энергия " + G.en + "."); }
  if (fx.cure && G.st.poison) { G.st.poison = 0; msg.push("Отравление снято."); }
  if (fx.unslow) { G.st.slow = 0; G.st.web = 0; }
  if (fx.scan && LAB.combat && LAB.combat.useImplantFree) LAB.combat.useImplantFree("scan");
  if (fx.heal >= 30 && G.st.bleed) { G.st.bleed = 0; msg.push("Кровотечение остановлено."); }
  if (fx.cure) bodyApply({ detox: 25 }, msg);
  if (LAB.deepSys && (fx.regen || fx.stitch || fx.memory || fx.antimut)) LAB.deepSys.itemFx(id, d, msg); /* (после 4.1) отложенная регенерация, шов, вспышка памяти, антимутаген */
  bodyApply(fx, msg);
  G.inv[id]--;
  if (d.leaves && LAB.ITEMS[d.leaves]) { G.inv[d.leaves] = (G.inv[d.leaves] || 0) + 1; msg.push(LAB.ITEMS[d.leaves].n + " — в рюкзаке."); } /* (3.7) выпитый термос остаётся пустым */
  if (LAB.chem) LAB.chem.afterUse(id); /* (3.0) мутация от составов на мутагене, антимутагенное действие */
  A("play", fx.heal ? "heal" : fx.map ? "scan" : "inject");
  say(d.n + ". " + msg.join(" ") + " Осталось: " + (G.inv[id] || 0) + ".");
  UIx("refresh");
  return true;
}
/* (3.7, нелогичность) летит сама вещь — со своим именем, силой и остатком (combat.throwEmp, throwNoise): прежде
   ионная пыльца и логическая бомба подменялись ЭМИ-гранатой, а шашка, погремушка, колокольчики и будильник —
   шумовой приманкой */
function throwItem(id, kind) {
  if (!LAB.combat || !(G.inv[id] > 0)) return false;
  if (kind === "emp") { LAB.combat.throwEmp(id); return true; }
  return LAB.combat.throwNoise(id) !== false;
}
/* (3.7, нелогичность) Выбросить вещь из рюкзака: она ложится на пол у героя (fs.drops, как добыча с врага) и
   подбирается обратно, если отойти и снова наступить. Не выбрасывается то, что не продаётся (nosell: жетон
   погибшего ждут выжившие, стакан из автомата) и начатый многоразовый ремнабор, пока он один (остаток
   ремонтов на полу не хранится). Собранное своими руками ложится с меткой crafted: подобранное снова
   считается собранным (giveItem) — иначе «собрать, бросить, поднять» снимало бы потолок скупки. Прежде
   избавиться от вещи можно было лишь продажей — и контейнер с изотопом фонил в рюкзаке до пункта снабжения. */
function dropWhy(id) {
  var d = LAB.ITEMS[id];
  if (!d || !(G.inv[id] > 0)) return "Этого в рюкзаке нет.";
  /* (после 4.6) инженерные вещи и ключ-карта ячейки (cat eng) — выбрасываются и кладутся в ячейку: nosell у них
     только затем, чтобы их не было на прилавках снабжения */
  if (id === "airmask" && G.airGear && G.airGear.on && G.inv[id] === 1) return "Маска надета: сначала снимите её.";
  if (d.nosell && d.cat !== "eng") return d.n + " не выбрасывается: " + (d.cat === "valuable" ? "его ждут выжившие." : "это не на выброс.");
  if (LAB.repair && LAB.repair.isKit(id) && LAB.repair.opened && LAB.repair.opened(id) > 0 && G.inv[id] <= 1) return d.n + " начат: сначала доиспользуйте его.";
  return "";
}
/* (4.1) Сколько штук можно выбросить: начатый ремнабор остаётся в рюкзаке. */
function dropMax(id) {
  var held = G.inv[id] || 0;
  if (id === "airmask" && G.airGear && G.airGear.on) held--;
  if (LAB.repair && LAB.repair.isKit(id) && LAB.repair.opened && LAB.repair.opened(id) > 0) held--;
  return Math.max(0, held);
}
/* cnt: true — все, что можно; число — столько (4.1, ползунок в окне «Выбросить вещь»); иначе — одну. */
function dropItem(id, cnt) {
  if (!game.entered) return false;
  var why = dropWhy(id);
  if (why) { LAB.UI.error(); say(why); return false; }
  var d = LAB.ITEMS[id], held = G.inv[id], max = dropMax(id);
  var n = cnt === true ? max : typeof cnt === "number" && cnt > 0 ? Math.min(max, Math.floor(cnt)) : Math.min(1, max);
  if (n <= 0) { LAB.UI.error(); say(d.n + " начат: сначала доиспользуйте его."); return false; }
  /* сначала уходят найденные, потом собранные (как при продаже, supply.js) */
  var cH = G.craftN && G.craftN[id] ? Math.min(G.craftN[id], held) : 0, cD = Math.max(0, n - (held - cH));
  if (cD) G.craftN[id] -= cD;
  G.inv[id] = held - n; if (!(G.inv[id] > 0)) delete G.inv[id];
  var c = LAB.combat && LAB.combat.lootCell ? LAB.combat.lootCell(G.x, G.y) : [G.x, G.y], fs = CUR.fs;
  if (!fs.drops) fs.drops = [];
  var it = { kind: "item", item: id, n: n, id: "d" + (fs.dseq = (fs.dseq || 0) + 1), x: c[0], y: c[1] };
  if (cD) it.crafted = cD;
  fs.drops.push(it);
  A("dropLoot", c[0], c[1]);
  say("На полу" + (c[0] === G.x && c[1] === G.y ? " у ваших ног" : " " + relDir(c[0], c[1])) + ": " + d.n.charAt(0).toLowerCase() + d.n.slice(1) + (n > 1 ? ", " + n + " шт." : ".") + " Поднять — отойти и снова наступить." + (G.inv[id] ? " В рюкзаке ещё " + G.inv[id] + "." : ""));
  if (LAB.load) LAB.load.after(); /* (после 4.6) груз легче — ступень сказать */
  turns(1, "");
  UIx("refresh");
  autosaveSoon();
  return true;
}
game.dropItem = dropItem;
game.dropWhy = dropWhy;
game.dropMax = dropMax;

/* (4.1, просьба игрока) Выбросить можно и броню, и оружие: в окне «Выбросить вещь» одинаковые — одной
   строкой с ползунком (сколько выбросить), как вещи рюкзака. Одинаковые — те, что звучат одинаково:
   имя, защита, состояние и пластины у брони; имя, заряд, состояние и модули у оружия, — какую из
   них ни выбросить, разницы нет. Надетая броня и оружие в руках не выбрасываются (сначала снять или
   взять другое), стартовая монтировка — тоже: ею открывают шкафчики (как и при разборке). На полу броня
   и оружие лежат как есть — со своим состоянием, пластинами, модулями и зарядом — и подбираются
   обратно, как добыча (giveItem). */
function ucf(t) { t = String(t || ""); return t.charAt(0).toUpperCase() + t.slice(1); }
function lcf(t) { t = String(t || ""); return t.charAt(0).toLowerCase() + t.slice(1); }
function gearLine(kind, o) {
  if (kind === "armor") {
    var c = LAB.armorCond(o);
    return o.name + ", защита " + LAB.armorDef(o) + (c < 100 ? ", состояние " + Math.round(c) + " из 100" : "") + (o.up ? ", пластин " + o.up + " из 5" : "");
  }
  var ml = LAB.workshop && LAB.workshop.modsLine ? LAB.workshop.modsLine(o) : "";
  return weaponLine(o) + (ml ? ", модули: " + ml : "");
}
function gearWhy(kind, o) {
  if (kind === "armor") return G.armor && G.armor.id === o.id ? "надета — сначала снимите" : "";
  var held = G.weapons[G.wi];
  if (held && held.id === o.id) return "в руках — сначала возьмите другое оружие";
  if (o.id === "w_start_crowbar") return "монтировку лучше оставить: она открывает шкафчики";
  return "";
}
/* Строки окна «Выбросить вещь»: { kind: item | armor | weapon, key, label, n — сколько есть, max — сколько
   можно выбросить, why — почему нельзя }. Оружие, броня, потом вещи рюкзака по алфавиту. */
function dropGroups() {
  var out = [];
  [["weapon", G.weapons || []], ["armor", G.armors || []]].forEach(function (p) {
    var by = {};
    p[1].forEach(function (o) {
      var line = gearLine(p[0], o), why = gearWhy(p[0], o), key = p[0] + ":" + (why ? "id:" + o.id : line);
      var gr = by[key];
      if (!gr) { gr = by[key] = { kind: p[0], key: key, label: line, n: 0, max: 0, why: why, ids: [], wt: LAB.load ? (p[0] === "armor" ? LAB.load.armorWt(o) : LAB.load.weaponWt(o)) : 0 }; out.push(gr); }
      gr.n++; gr.ids.push(o.id);
      if (!why) gr.max++;
    });
  });
  /* (после 4.6) каркасы и батареи — тоже: с перегрузом без них не сдвинуться, а выхода не было */
  var on = LAB.exo && LAB.exo.worn ? LAB.exo.worn() : null;
  (G.frames || []).forEach(function (f) {
    var why = on && on.id === f.id ? "надет — сначала снимите" : "";
    out.push({ kind: "frame", key: "id:" + f.id, label: LAB.exo ? LAB.exo.frameName(f) : "Экзокаркас", n: 1, max: why ? 0 : 1, why: why, ids: [f.id], wt: LAB.load ? LAB.load.frameWt(f) : 0 });
  });
  Object.keys(G.ammo || {}).forEach(function (k) {
    var c = G.ammo[k] || 0;
    if (c > 0 && LAB.AMMO[k]) out.push({ kind: "ammo", key: k, label: LAB.AMMO[k].n, n: c, max: c, why: "", wt: LAB.load ? LAB.load.ammoWt(k) : 0 });
  });
  var ids = Object.keys(G.inv || {}).filter(function (k) { return G.inv[k] > 0 && LAB.ITEMS[k]; });
  ids.sort(function (a, b) { return LAB.ITEMS[a].n < LAB.ITEMS[b].n ? -1 : 1; });
  ids.forEach(function (k) {
    var why = dropWhy(k);
    out.push({ kind: "item", key: k, label: LAB.ITEMS[k].n, n: G.inv[k], max: why ? 0 : dropMax(k), why: why, wt: LAB.load ? LAB.load.itemWt(k) : 0 });
  });
  return out;
}
function dropGroup(kind, key, cnt) {
  if (!game.entered) return false;
  if (kind === "item") return dropItem(key, cnt);
  if (kind === "ammo") return dropAmmo(key, cnt);
  var gr = dropGroups().filter(function (q) { return q.kind === kind && q.key === key; })[0];
  if (!gr || !gr.max) { LAB.UI.error(); say(gr ? ucf(gr.label) + ": " + gr.why + "." : "Этого в рюкзаке уже нет."); return false; }
  var n = cnt === true ? gr.max : typeof cnt === "number" && cnt > 0 ? Math.min(gr.max, Math.floor(cnt)) : 1;
  var list = kind === "armor" ? G.armors : kind === "frame" ? G.frames : G.weapons, gone = gr.ids.slice(gr.ids.length - n);
  var c = LAB.combat && LAB.combat.lootCell ? LAB.combat.lootCell(G.x, G.y) : [G.x, G.y], fs = CUR.fs;
  if (!fs.drops) fs.drops = [];
  gone.forEach(function (oid) {
    var i = -1; list.forEach(function (o, k) { if (o.id === oid) i = k; });
    if (i < 0) return;
    var o = list.splice(i, 1)[0];
    if (kind === "weapon") { if (i < G.wi) G.wi--; if (G.wi >= G.weapons.length) G.wi = Math.max(0, G.weapons.length - 1); }
    var it = { kind: kind, id: "d" + (fs.dseq = (fs.dseq || 0) + 1), x: c[0], y: c[1] };
    it[kind === "armor" ? "a" : kind === "frame" ? "f" : "w"] = o;
    fs.drops.push(it);
  });
  A("dropLoot", c[0], c[1]);
  var left = gr.n - n;
  say("На полу" + (c[0] === G.x && c[1] === G.y ? " у ваших ног" : " " + relDir(c[0], c[1])) + ": " + lcf(gr.label) + (n > 1 ? "; " + n + " шт." : ".") + " Поднять — отойти и снова наступить." + (left > 0 ? " Таких в рюкзаке ещё " + left + "." : ""));
  if (LAB.load) LAB.load.after(); /* (после 4.6) груз легче — ступень сказать */
  turns(1, "");
  UIx("refresh");
  autosaveSoon();
  return true;
}
/* (после 4.6) батареи и заряды: на пол стопкой, поднимаются обратно, как добыча */
function dropAmmo(k, cnt) {
  var have = (G.ammo || {})[k] || 0;
  if (!have || !LAB.AMMO[k]) { LAB.UI.error(); say("Этого в рюкзаке уже нет."); return false; }
  var n = cnt === true ? have : typeof cnt === "number" && cnt > 0 ? Math.min(have, Math.floor(cnt)) : 1;
  G.ammo[k] = have - n;
  var c = LAB.combat && LAB.combat.lootCell ? LAB.combat.lootCell(G.x, G.y) : [G.x, G.y], fs = CUR.fs;
  if (!fs.drops) fs.drops = [];
  fs.drops.push({ kind: "ammo", ammo: k, n: n, id: "d" + (fs.dseq = (fs.dseq || 0) + 1), x: c[0], y: c[1] });
  A("dropLoot", c[0], c[1]);
  say("На полу" + (c[0] === G.x && c[1] === G.y ? " у ваших ног" : " " + relDir(c[0], c[1])) + ": " + lcf(LAB.AMMO[k].n) + (n > 1 ? ", " + n + " шт." : ".") + " Поднять — отойти и снова наступить." + (G.ammo[k] > 0 ? " Осталось " + G.ammo[k] + "." : ""));
  if (LAB.load) LAB.load.after();
  turns(1, "");
  UIx("refresh");
  autosaveSoon();
  return true;
}
game.dropGroups = dropGroups;
game.dropGroup = dropGroup;

function toggleDraw() {
  if (!game.entered) return;
  var w = curWeapon();
  if (!w) { say("Оружия нет."); return; }
  if (!G.drawn && !weaponAirOk()) return;
  G.drawn = !G.drawn;
  A("play", G.drawn ? "w_draw" : "w_holster");
  LAB.vib(G.drawn ? [20, 30, 20] : 15);
  if (G.drawn) say("Оружие наготове: " + weaponLine(w) + "." + ammoTail(w) + (LAB.load ? LAB.load.handNote(w) : "") + (G.tut.draw || !hintsOn() ? "" : LAB.K((w.rng <= 1 ? " Свайп одним пальцем — удар в ту сторону, свайп с удержанием — серия ударов." : " Свайп одним пальцем — выстрел в ту сторону, свайп с удержанием — очередь.") + " Ходить — уберите оружие тем же касанием тремя пальцами.",
    (w.rng <= 1 ? " Стрелки — удар в ту сторону, удержание стрелки — серия ударов." : " Стрелки — выстрел в ту сторону, удержание стрелки — очередь.") + " Ходить можно и с оружием: W A S D. Убрать оружие — снова R.")));
  else say("Оружие убрано. " + LAB.K("Свайп — шаг.", "W A S D — шаг, R — достать оружие."));
  G.tut.draw = 1;
  /* на экране жест с удержанием меняет смысл (шаг ↔ очередь) — удержание сбрасываем;
     на клавиатуре ходьба W A S D не зависит от оружия — только очередь стоп */
  if (LAB.keysMode) { if (LAB.combat && LAB.combat.stopFire) LAB.combat.stopFire(); }
  else if (LAB.input) LAB.input.stopAll();
  UIx("refresh");
  turns(1, "draw"); /* (2.6) пошаговый режим: ход */
}
game.toggleDraw = toggleDraw;
/* Четыре пальца, касание: коротко о главном. */
function quickStatus() {
  if (!game.entered) return;
  var w = curWeapon();
  var al = bodyAlerts();
  say("Здоровье " + G.hp + " из " + G.hpMax + (G.st.shield ? ", щит " + G.st.shield : "") + ". " + weaponLine(w) + "." + ammoTail(w) + (G.st.poison ? " Отравление." : "") + (al.length ? " Тело: " + al.join(", ") + "." : ""));
}
game.quickStatus = quickStatus;
/* Четыре пальца вверх (M на клавиатуре): окно целей навигатора. */
function navMenu() {
  if (!game.entered) return;
  if (navJammed()) return;
  var list = navTargets();
  if (!list.length) { say("Навигатору не на что указать."); return; }
  UIx("menu", "Навигатор", list.map(function (t) {
    if (t.doors) return { label: t.n, fn: function () {
      UIx("menu", "Двери коридора", t.doors.map(function (d) {
        var rm = CUR.fl.rooms[d.room], fc = doorFront(d), n = Math.abs(fc[0] - G.x) + Math.abs(fc[1] - G.y);
        var nm = rm && rm.sign ? rm.sign : "дверь кабинета";
        return { label: nm + " — " + relDir(d.x, d.y) + ", " + n + " " + plural(n, "шаг", "шага", "шагов") + (CUR.fs.objs["room" + d.room] ? ", вы там были" : ""), fn: function () { navigateTo({ n: nm, cell: fc }); } };
      }));
    } };
    return { label: t.n, fn: function () {
      var path = routeTo(t.cell, t.o);
      if (path && (CUR.fs.mapped || !t.main)) { say("Цель: " + t.n + ". " + describePath(path)); A("navStart", path); }
      else { navigateTo(t); navIdx = list.indexOf(t); navLast = Date.now(); } /* «следующая цель» — после выбранной: navigate(false) сбрасывает счёт на ноль */
    } };
  }));
}
game.navMenu = navMenu;
function navigateTo(t) { var keep = navTargets; navTargets = function () { return [t]; }; try { navigate(false); } finally { navTargets = keep; } }
function ammoTail(w) {
  if (!w || w.ammo === "none") return "";
  return " Запас: " + LAB.AMMO[w.ammo].n.toLowerCase() + " — " + (G.ammo[w.ammo] || 0) + ".";
}
function switchWeapon(step) {
  if (!game.entered) return;
  if (G.weapons.length < 2) { say("Другого оружия нет. " + weaponLine(curWeapon()) + "."); return; }
  G.wi = (G.wi + (step || 1) + G.weapons.length) % G.weapons.length;
  var w = curWeapon();
  A("play", "w_switch");
  say(weaponLine(w) + "." + ammoTail(w));
  UIx("refresh");
  turns(1, "switch"); /* (2.6) пошаговый режим: ход */
}
game.switchWeapon = switchWeapon;
function equipWeapon(i) {
  if (!G.weapons[i]) return;
  var was = G.wi;
  G.wi = i;
  A("play", "w_switch");
  say("В руках: " + weaponLine(curWeapon()) + "." + ammoTail(curWeapon()) + (LAB.load ? LAB.load.handNote(curWeapon()) : ""));
  UIx("refresh");
  if (was !== i) turns(1, "switch"); /* (2.6) пошаговый режим: ход */
}
game.equipWeapon = equipWeapon;
function scrapWeapon(i) {
  var w = G.weapons[i];
  if (!w) return;
  if (G.weapons.length <= 1) { say("Это последнее оружие."); return; }
  if (w.id === "w_start_crowbar") { say("Монтировку лучше оставить: она открывает шкафчики."); return; }
  G.weapons.splice(i, 1);
  if (i < G.wi) G.wi--; else if (i === G.wi) G.wi = 0; /* в руках остаётся то же оружие */
  if (G.wi >= G.weapons.length) G.wi = 0;
  var rc = w.rcNeed || weaponRecipe(w.base), got = rc ? rollHalf(rc) : salvBase(w);
  for (var gk in got) G.inv[gk] = (G.inv[gk] || 0) + got[gk];
  if (w.ammo !== "none" && w.charge > 0 && w.charge >= w.cap / 2) G.ammo[w.ammo] = (G.ammo[w.ammo] || 0) + 1;
  var more = LAB.workshop ? LAB.workshop.onScrap(w, !!w.rcNeed, !!rc) : "";
  A("play", "pry");
  say("Разобрано: " + w.name + ". Получено: " + (gainText(got) || "почти ничего") + "." + (more ? " " + more : ""));
  UIx("refresh");
}
game.scrapWeapon = scrapWeapon;
function reload() {
  if (!game.entered || !weaponAirOk()) return;
  var w = curWeapon();
  if (!w) return;
  if (w.ammo === "none") { say(capital(w.name) + " не требует батарей."); return; }
  if (w.charge >= w.cap) { say("Заряд полный: " + w.charge + " из " + w.cap + "."); return; }
  if (!(G.ammo[w.ammo] > 0)) { LAB.UI.error(); say("Нет запаса: " + LAB.AMMO[w.ammo].n.toLowerCase() + ". " + LAB.AMMO[w.ammo].desc); return; }
  G.ammo[w.ammo]--;
  w.charge = w.cap;
  A("play", w.ammo === "energy" ? "w_reload_e" : w.ammo === "magnetron" ? "w_reload_m" : "w_reload_p");
  if (LAB.combat) LAB.combat.reloadPause(Math.round((w.ammo === "positron" ? 1400 : 900) * (LAB.workshop ? LAB.workshop.reloadK(w) : 1) * game.coldFactor()));
  say("Перезаряжено: " + w.cap + " " + plural(w.cap, "выстрел", "выстрела", "выстрелов") + ". Осталось: " + LAB.AMMO[w.ammo].n.toLowerCase() + " — " + G.ammo[w.ammo] + ".");
  UIx("refresh");
  turns(w.ammo === "positron" ? 3 : 2, "reload"); /* (2.6) пошаговый режим: перезарядка — не мгновенно */
}
game.reload = reload;

/* ════════ МАСТЕРСКАЯ ════════ */
function needOf(rc) { return LAB.workshop ? LAB.workshop.needOf(rc) : rc.need; }
function canCraft(rc) { if (rc.minL && G.L < rc.minL) return false; var need = needOf(rc); for (var k in need) if ((G.inv[k] || 0) < need[k]) return false; return true; }
function craft(rc) {
  var why = LAB.workshop ? LAB.workshop.check(rc) : "";
  if (!why && rc.minL && G.L < rc.minL) why = "Это здесь не собрать: чертежей и оснастки на этой глубине нет.";
  if (!why && !canCraft(rc)) why = "Не хватает деталей: " + needText(rc) + ".";
  if (!why && LAB.mastery) why = LAB.mastery.before(rc); /* (после 4.6) тщательная работа — не под огнём */
  if (why) { LAB.UI.error(); say(why); return false; }
  var out = rc.out === "wmod" ? "m_power" : rc.out; /* прежний модуль усиления */
  var MS = LAB.mastery, ms = MS ? MS.begin(rc) : null, wb0 = LAB.workshop && LAB.workshop.near ? LAB.workshop.near() : null; /* (после 4.6) мастерство: качество и брак собранного */
  var need = needOf(rc), W = LAB.workshop;
  for (var k in need) G.inv[k] -= need[k];
  G.crafted++;
  if (LAB.ach) LAB.ach.ev("craft", 1);
  var armorMsg = "";
  var bonus = G.faction === "eng" && G.crafted % 3 === 0;
  /* (2.0) профиль верстака: «с запасом» и качество оружия и брони */
  var extra = W ? W.craftBonus(rc) : 0, qual = W ? W.craftQual() : 2, batchN = W ? W.craftTimes(rc) : 1;
  if (LAB.implants && LAB.implants.stat("craft") && Math.random() < LAB.implants.stat("craft") && !/^(armor|weapon):/.test(out)) extra++; /* (2.0) чип конструктора */
  if (LAB.implants) LAB.implants.crafted(rc);
  var times = batchN + (bonus ? 1 : 0) + extra;
  /* (3.5) собранное оружие и броня помнят рецепт и цену деталей: разбор — не богаче
     рецепта, скупка — не дороже полутора цен деталей (crafted); магазин собранного оружия
     пуст: батарея в сборку не входит, а разбор полного магазина возвращал её даром */
  var pv = 0, rn = {}, emptyMag = false;
  for (var nk in need) { rn[nk] = need[nk]; pv += ((LAB.ITEMS[nk] && LAB.ITEMS[nk].price) || 5) * need[nk]; }
  pv = Math.round(pv * priceK());
  for (var i = 0; i < times; i++) {
    if (out.indexOf("ammo:") === 0) { G.ammo[out.slice(5)] = (G.ammo[out.slice(5)] || 0) + 1; G.craftN = G.craftN || {}; G.craftN[out] = (G.craftN[out] || 0) + 1; }
    else if (out.indexOf("armor:") === 0) { var na = LAB.makeArmor(out.slice(6), LAB.foeLevel(G.L, G.F), qual); na.rcNeed = rn; na.crafted = pv; if (MS) MS.item(rc, na, true, wb0, ms); armorMsg = giveItem({ kind: "armor", a: na }, true); }
    else if (out.indexOf("weapon:") === 0) { var nw = LAB.makeWeapon(out.slice(7), LAB.foeLevel(G.L, G.F), 1, qual); nw.rcNeed = rn; nw.crafted = pv; if (MS) MS.item(rc, nw, false, wb0, ms); if (nw.ammo !== "none" && nw.cap) { nw.charge = 0; emptyMag = true; } armorMsg = giveItem({ kind: "weapon", w: nw }, true); }
    else { G.inv[out] = (G.inv[out] || 0) + 1; G.craftN = G.craftN || {}; G.craftN[out] = (G.craftN[out] || 0) + 1; } /* (3.5) сколько собрано своими руками — скупка (supply.js) */
  }
  if (emptyMag) armorMsg += " Магазин пуст: батарея в сборку не входит — перезарядите.";
  A("play", out.indexOf("armor:") === 0 || out.indexOf("weapon:") === 0 ? "craft_armor" : "craft");
  var msg = "Собрано: " + rc.n + (batchN > 1 ? " — партия из " + batchN : "") + (bonus ? " — и ещё одно, инженерная смекалка!" : "") + "." + (extra ? " " + W.specName() + ": вышло с запасом — плюс одно." : "") + (qual > 2 && (out.indexOf("armor:") === 0 || out.indexOf("weapon:") === 0) ? " Оружейный верстак: качество на ступень лучше." : "") + (armorMsg ? " " + armorMsg : "");
  if (MS) msg += MS.finish(rc, wb0, ms); /* (после 4.6) время тщательной работы, опыт мастерства, рачительность */
  if (LAB.workshop) LAB.workshop.afterCraft(rc, msg); else say(msg);
  gainXP(3);
  UIx("refresh");
  return true;
}
game.craft = craft;
function needText(rc) { if (LAB.workshop) return LAB.workshop.needText(rc); var s = []; for (var k in rc.need) s.push((LAB.ITEMS[k] ? LAB.ITEMS[k].n : k) + " " + (G.inv[k] || 0) + " из " + rc.need[k]); return s.join(", "); }
game.needText = needText;

/* ════════ СМЕРТЬ ════════ */
function die() {
  if (G.dead) return;
  G.dead = true;
  G.stats.deaths++;
  G.drawn = false;
  /* (3.5) окна этой жизни закрываются: их пункты не должны работать после
     возрождения (и тем более на другом этаже) */
  UIx("closeAll");
  if (LAB.input) LAB.input.stopAll();
  A("death");
  LAB.vib([200, 100, 300]);
  /* (2.3) в лёгком режиме гибель не стоит ни кредита (lose: 0) */
  var lk = LAB.dk().lose, lost = Math.round(G.credits * (lk != null ? lk : 0.15));
  G.credits -= lost;
  say("Вы погибли. «Эхо» удерживает сознание..." + (lost ? " Потеряно кредитов: " + lost + "." : " Кредиты при вас."));
  journal("Гибель на уровне " + G.L + ", этаж " + G.F + ".");
  game.paused = true;
  later(function () {
    G.dead = false; game.paused = false;
    G.hp = Math.round(G.hpMax * 0.6); G.st = { poison: 0, slow: 0, shield: 0, haste: 0, cloak: 0, web: 0, jam: 0, deaf: 0, antitox: 0, bleed: 0, navjam: 0 };
    var bd = body(); bd.tox = 0; bd.neuro = 0; bd.food = Math.max(bd.food, 60); bd.wake = Math.max(bd.wake, 50); bd.lv = {};
    /* (1.5) привязались к капсуле — возрождение у неё; нет — у начала уровня */
    var cp = G.checkpoint;
    UIx("closeAll");
    if (cp && cp.L === G.L) enterFloor(cp.L, cp.F, "respawn");
    else enterFloor(G.L, 1, "restart");
    if (LAB.combat) LAB.combat.calmAll();
    /* (2.0) ОКО видело, как носитель вернулся */
    later(function () { if (LAB.oko && LAB.oko.react) LAB.oko.react("revive"); }, 5000);
  }, 4200);
}
game.die = die;

/* ════════ СОХРАНЕНИЯ: три слота и автозапись ════════ */
var SLOT_KEYS = { 1: "lab_slot1", 2: "lab_slot2", 3: "lab_slot3", auto: "lab_auto" };
function snapshot() {
  syncFloorState();
  G.stats.ms += Date.now() - (game.t0 || Date.now()); game.t0 = Date.now();
  /* (3.7) сданные и сорванные поручения — в записи только то, что о них ещё спрашивают:
     чьё, какое, сдано или сорвано (счёт ступеней и доверия заказчика — quests.js, giver),
     главу; текст, шаги и награда сданного больше не нужны (в игре они остаются до выхода) */
  var qs = G.quests;
  G.quests = (qs || []).map(function (q) { return q && q.done && q.type !== "main" ? slimQuest(q) : q; });
  try {
    return JSON.stringify({ meta: { ver: LAB.VERSION, wv: WORLD_V, L: G.L, F: G.F, diff: G.diff, tb: G.tb ? 1 : 0, lvl: G.lvl, hp: G.hp, hpMax: G.hpMax, ms: G.stats.ms, date: Date.now(), samples: Object.keys(G.samples).length, done: G.done ? 1 : 0 }, g: G });
  } finally { G.quests = qs; }
}
var QUEST_KEEP = ["id", "giver", "giverName", "gf", "type", "done", "failed", "late", "echoed", "L", "F", "short", "tier", "chap"];
function slimQuest(q) { var o = {}; QUEST_KEEP.forEach(function (k) { if (q[k] !== undefined) o[k] = q[k]; }); return o; }
/* (3.7) Резервная копия большой записи не делается: две копии мегабайтной записи в каждом из
   четырёх мест не помещаются в память страницы, и сохранение отказывало. */
var BAK_MAX = 400000;
function saveSlot(n) {
  if (!game.entered || game.loading) return false;
  var snap = snapshot(), key = SLOT_KEYS[n], big = snap.length > BAK_MAX;
  /* прежняя запись слота — в резервную копию (если место есть и запись не слишком велика) */
  var prev = LAB.store.get(key);
  if (!big && prev && prev !== snap && prev.length <= BAK_MAX && validSave(prev)) LAB.store.set(key + "_bak", prev);
  var ok = LAB.store.set(key, snap);
  if (!ok && prev) { LAB.store.del(key + "_bak"); ok = LAB.store.set(key, snap); } /* не хватило места — копией жертвуем */
  /* (3.7) и копиями других мест: текущая игра важнее прежнего содержимого слотов */
  if (!ok) { for (var sk in SLOT_KEYS) LAB.store.del(SLOT_KEYS[sk] + "_bak"); ok = LAB.store.set(key, snap); }
  if (ok && big) LAB.store.del(key + "_bak"); /* копия устарела, а место нужнее */
  var free = " Запишите игру поверх ненужного слота или удалите лишние записи: главное меню, «Загрузить игру».";
  if (!ok && n === "auto" && Date.now() - (game.autoFailSaid || 0) > 120000) { game.autoFailSaid = Date.now(); sayq("Автозапись не удалась: память устройства переполнена." + free); }
  if (n !== "auto") {
    G.stats.saves++;
    if (ok) { LAB.UI.ok(); say("Игра сохранена в слот " + n + "."); }
    else { LAB.UI.error(); say("Не удалось сохранить: память устройства переполнена." + free); }
  }
  return ok;
}
game.saveSlot = saveSlot;
/* (3.7) Удалить запись места (слот или автозапись) вместе с её резервной копией — окно
   «Загрузить игру» (ui.js), с подтверждением: освободить память устройства. */
function deleteSlot(n) {
  var key = SLOT_KEYS[n];
  if (!key) return false;
  LAB.store.del(key); LAB.store.del(key + "_bak");
  return !LAB.store.get(key);
}
game.deleteSlot = deleteSlot;
game.slotKey = function (n) { return SLOT_KEYS[n]; };
/* Запись игры цела и подходит этой версии: проверяем до того, как заменить текущую игру. */
function validSave(raw) {
  var d;
  try { d = typeof raw === "string" ? JSON.parse(raw) : raw; } catch (e) { return null; }
  var g = d && d.g;
  if (!g || typeof g !== "object") return null;
  /* сохранение другой версии игры не загружается: каждую версию проходят заново;
     (3.6, просьба игрока) записи «Альфы 3.0» и новее загружаются — их переносит migrate */
  if (!d.meta || !LAB.keepsSave(d.meta.ver)) return null;
  if (!Number.isInteger(g.L) || !Number.isInteger(g.F) || g.L < 1 || g.L > LAB.LEVELS_N ||
      g.F < 1 || g.F > LAB.floorCount(g.L, g) || (LAB.verNum(d.meta.ver) < 7 && g.F > LAB.FLOORS_N)) return null;
  if (!Array.isArray(g.weapons) || !g.weapons.length || typeof g.seed !== "string") return null;
  if (typeof g.hp !== "number" || typeof g.hpMax !== "number" || !(g.hpMax > 0)) return null;
  if (g.fs && typeof g.fs !== "object") return null;
  return d;
}
game.validSave = validSave;
function slotInfo(n, bak) {
  var raw = LAB.store.get(SLOT_KEYS[n] + (bak ? "_bak" : ""));
  if (!raw) return null;
  try { var d = JSON.parse(raw); return d.meta; } catch (e) { return null; }
}
game.slotInfo = slotInfo;
/* (4.5) Запись, пройденная у «Истока», когда он был дном (до глубин): теперь под ним Разлом и комплексы
   Нижних. Такую запись загружают — черта не удержалась, гул не стих, и под пультом открывается спуск
   (riftResume). Запись, пройденная у Ядра Разлома, — пройдена до конца, как прежде. */
function riftResumable(m) { return !!(m && m.done && m.L === 100 && LAB.LEVELS_N > 100); }
game.riftResumable = riftResumable;
/* (3.8) Перестроятся ли этажи у сохранённых записей: true — хоть у одной другой выпуск мира (migrate
   поставит героя у входа на свой этаж), false — у всех нынешний, null — записей нет или их не прочесть.
   Главное меню (ui.js, freshNote) говорит по этому, а не по одному номеру версии: сборки одной версии
   бывали с разным выпуском мира. Выпуск — в сведениях записи (wv), у старых — в самой игре. */
function savesRebuilt() {
  var any = false, other = false;
  ["auto", 1, 2, 3].forEach(function (n) {
    var raw = LAB.store.get(SLOT_KEYS[n]);
    if (!raw) return;
    try {
      var d = JSON.parse(raw), wv = d.meta && d.meta.wv != null ? d.meta.wv : d.g && d.g.worldV;
      if (!d.meta || !LAB.keepsSave(d.meta.ver)) return;
      any = true; if (wv !== WORLD_V) other = true;
    } catch (e) { /* испорченная запись — не в счёт */ }
  });
  return any ? other : null;
}
game.savesRebuilt = savesRebuilt;
function slotText(n, bak) {
  var m = slotInfo(n, bak);
  var name = (n === "auto" ? "Автозапись" : "Слот " + n) + (bak ? ", резервная копия" : "");
  if (!m) return bak ? "" : name + ": пусто";
  if (m.done) return name + (riftResumable(m) ? ": пройдена у «Истока», но гул не стих — Разлом уходит ниже; уровень " : ": игра пройдена до конца, уровень ") + m.L + ", герой " + m.lvl + "-го уровня";
  var mins = Math.round((m.ms || 0) / 60000), h = Math.floor(mins / 60), mm = mins % 60;
  var dt = new Date(m.date);
  var dd = dt.getDate() + "." + (dt.getMonth() + 1 < 10 ? "0" : "") + (dt.getMonth() + 1) + ", " + dt.getHours() + ":" + (dt.getMinutes() < 10 ? "0" : "") + dt.getMinutes();
  var md = (LAB.DIFF[m.diff] ? ", " + LAB.DIFF[m.diff].n.toLowerCase() + " режим" : "") + (m.tb ? ", пошаговый бой" : "");
  return name + ": уровень " + m.L + ", этаж " + m.F + md + ", герой " + m.lvl + "-го уровня, здоровье " + m.hp + ", в игре " + (h ? h + " ч " : "") + mm + " мин, записано " + dd;
}
game.slotText = slotText;
/* (2.6) Режим сложности — свой у каждой игры: его выбирают в начале новой
   игры (ui.js, diffMenu), и он хранится в ней (G.diff). Во время игры его не
   сменить; загрузка записи возвращает режим, в котором её сохранили.
   (3.0) Так же — пошаговый бой (G.tb): выбирают вместе с режимом. */
function applyDiff() {
  if (!LAB.DIFF[G.diff]) G.diff = LAB.DIFF[S.difficulty] ? S.difficulty : 1;
  G.tb = G.tb ? 1 : 0;
  if (S.difficulty !== G.diff || (S.turnBased ? 1 : 0) !== G.tb) { S.difficulty = G.diff; S.turnBased = G.tb; LAB.saveSettings(); }
}
/* (голос ОКО) Голос ОКО — свой у каждой игры: его выбирают в начале новой игры (ui.js, okoAsk) и
   меняют в настройках (тогда и в этой игре); запись его помнит, и загрузка ставит его сама. В записи,
   сделанной, пока голоса ОКО в игре не было, голоса нет: он берётся из настроек и с этой поры
   запоминается. Пока голос записан не весь (okovoice.js, ready), помнить нечего. true — голос в
   настройках сменился: загрузка скажет, каким голосом ОКО говорит в этой игре. */
function applyVoice() {
  var V = LAB.okoVoice;
  if (!V || !V.ready || !V.ready()) return false;
  var v = G.okoVoice;
  if (v !== "m" && v !== "f" && v !== "tts") { G.okoVoice = V.voice(); return false; }
  if (S.okoVoice === v) return false;
  S.okoVoice = v; LAB.saveSettings();
  return true;
}
function voiceLine() {
  var v = S.okoVoice;
  return v === "f" ? "ОКО в этой игре говорит женским голосом." : v === "tts" ? "Слова ОКО в этой игре читает синтезатор." : "ОКО в этой игре говорит мужским голосом.";
}
function loadSlot(n, fromBak) {
  var key = SLOT_KEYS[n] + (fromBak ? "_bak" : "");
  var raw = LAB.store.get(key);
  if (!raw) { LAB.UI.error(); say(fromBak ? "Резервной копии нет." : "Слот пуст."); return false; }
  var d = validSave(raw);
  if (!d) { LAB.UI.error(); say("Запись повреждена или не подходит этой версии игры." + (!fromBak && LAB.store.get(SLOT_KEYS[n] + "_bak") ? " Есть резервная копия: «Загрузить игру», пункт «Резервная копия»." : "")); return false; }
  /* автозапись после финала: ключ повёрнут, мир стоит — продолжать нечего; (4.5) кроме финала у «Истока»,
     под которым теперь глубины: такая запись идёт дальше — в Разлом (riftResumable, riftResume) */
  var back = riftResumable({ done: d.g.done, L: d.g.L });
  if (d.g.done && !back) { LAB.UI.error(); say("Эта игра пройдена до конца: ключ «Эхо» повёрнут, «Исток» спит. Начните новую игру — слоты останутся."); return false; }
  /* загрузка с откатом: если запись не поднимется, прежняя игра остаётся как была */
  var prevG = G, prevEntered = game.entered, prevCUR = { fl: CUR.fl, fs: CUR.fs, key: CUR.key, seen: CUR.seen }, prevDiff = S.difficulty, prevTB = S.turnBased, prevVoice = S.okoVoice, voiceSet = false;
  game.loading = true;
  try {
    if (LAB.verNum(d.meta.ver) < 7 && d.g.L > 1 &&
        (d.g.F === LAB.FLOORS_N || (d.g.visited && d.g.visited[d.g.L + "-" + LAB.FLOORS_N]))) d.g.legacyGate = d.g.L;
    G = migrate(d.g);
    G.quests.forEach(function (q) { if (q.type === "main") q.F = LAB.floorCount(G.L); });
    var prior = G.chs && G.chs.milestones == null && !fromBak && validSave(LAB.store.get(SLOT_KEYS[n] + "_bak"));
    var legacyLvl = prior && prior.g.seed === G.seed && !prior.g.chs && prior.g.lvl <= G.lvl ? prior.g.lvl : 0;
    var restoredStats = LAB.stats ? LAB.stats.restoreMilestones(legacyLvl) : 0;
    if (back) G.done = false; /* (4.5) идти можно сразу: спуск — под пультом «Истока» */
    applyDiff();
    voiceSet = applyVoice(); /* (голос ОКО) голос этой игры — сам */
    if (Q()) Q().reset(); /* (3.5) задания записи объявляются заново */
    game.session++; game.paused = false; game.descending = false;
    if (LAB.office && LAB.office.clear) LAB.office.clear();
    freshSession();
    LAB.clearFloorCache();
    game.t0 = Date.now();
    game.entered = true;
    UIx("showGame");
    var how = G.relocate ? (G.L === 1 && G.F === 1 ? "start" : (G.F === 1 ? "gatedown" : "down")) : "load";
    var moved = !!G.relocate; /* (3.6) этажи прежней записи построены заново — сказать после загрузки */
    var movedFrom = G.relocFrom || 0; /* (3.7) с какого выпуска мира: что именно изменилось */
    G.relocate = false; delete G.relocFrom;
    enterFloor(G.L, G.F, how, true);
    /* (после 4.6) у вещей появился вес: запись прежней версии не должна встать как вкопанная (load.js, init) */
    if (LAB.load) LAB.load.init(true);
  } catch (e) {
    console.warn(e);
    game.loading = false;
    G = prevG; game.entered = prevEntered; CUR.fl = prevCUR.fl; CUR.fs = prevCUR.fs; CUR.key = prevCUR.key; CUR.seen = prevCUR.seen;
    if (S.difficulty !== prevDiff || S.turnBased !== prevTB) { S.difficulty = prevDiff; S.turnBased = prevTB; LAB.saveSettings(); } /* режим прежней игры — тоже прежний */
    if (S.okoVoice !== prevVoice) { S.okoVoice = prevVoice; LAB.saveSettings(); } /* и голос ОКО */
    LAB.clearFloorCache();
    if (prevEntered && CUR.fl && LAB.combat) { try { LAB.combat.loadFoes(); } catch (e2) { /* */ } }
    if (!prevEntered) UIx("mainMenu");
    LAB.UI.error(); say("Эту запись не удалось загрузить: она повреждена." + (!fromBak && LAB.store.get(SLOT_KEYS[n] + "_bak") ? " Попробуйте резервную копию слота." : ""));
    return false;
  }
  game.loading = false;
  autosave();
  var lev = LAB.LEVELS[G.L];
  say("Игра загружена. Уровень " + G.L + ", " + lev.name + ", этаж " + G.F + ". Здоровье " + G.hp + " из " + G.hpMax + ". " + weaponLine(curWeapon()) + "." + (voiceSet ? " " + voiceLine() : ""));
  if (G.upgNote) { sayq(G.upgNote); G.upgNote = null; }
  if (restoredStats) sayq("Восстановлены очки характеристик за пройденные уровни: " + restoredStats + ".");
  /* (3.7, нелогичность) помещения росли в шестом выпуске мира (3.6); в седьмом — только обстановка по
     назначению помещений: запись выпущенной 3.7 (шестой выпуск) просторнее не стала */
  if (moved && !back) sayq("Этажи комплекса перестроены: " + (movedFrom >= 6 ? "обстановка в помещениях расставлена заново, по их назначению." : "помещения стали просторнее, обстановки в них больше, и расставлена она по назначению помещений.") + " Вы у входа на свой этаж; уровень, оружие, броня, вещи, кредиты и пропуска — при вас, поручения выживших сняты.");
  roomCheck(true);
  if (back) riftResume();
  return true;
}
game.loadSlot = loadSlot;
/* (4.5) Запись, пройденная у «Истока» до глубин: на сотом уровне пульт «Истока» уже не финал. Ключ
   считается повёрнутым, и сразу — страницы «Разлом» (черта не удержалась, гул не стих) и выбор:
   спуститься или остаться на этаже; к пульту можно вернуться и потом. */
function riftResume() {
  journal("Гул под Истоком не стих: Разлом уходит ниже.");
  var o = CUR.fl && CUR.fl.objs.filter(function (q) { return q.type === "reactor" && q.final === false; })[0];
  if (!o) { sayq("Гул под Истоком не стих: Разлом уходит ниже. Спуск — под пультом «Истока»."); return; }
  var st = objState(o); st.mag = st.pos = st.key = true;
  seamOpen(o, true);
}
function migrate(g) {
  /* (3.6) запись без стартового набора больше не встречается: переносятся только записи
     «Альфы 3.0» и новее (engine.js, validSave), а набор в них уже есть */
  var base = newState(g.seed || "lab");
  /* (после 4.6) телосложения в прежних записях не было — до заполнения полей по умолчанию: рост
     ровный, как у прежних характеристик (прежние +10 здоровья за уровень его уже включают) */
  if (g.con === undefined) g.con = Math.min(40, 10 + Math.max(0, (g.lvl || 1) - 1));
  for (var k in base) if (g[k] === undefined) g[k] = base[k];
  if (!g.st) g.st = base.st;
  for (var k2 in base.st) if (g.st[k2] === undefined) g.st[k2] = 0;
  if (!g.body) g.body = base.body;
  for (var k3 in base.body) if (g.body[k3] === undefined) g.body[k3] = base.body[k3];
  g.dead = false;
  g.stair = null; /* запись на лестнице — снова у лестницы */
  if (!g.cores) g.cores = {};
  if (g.core) g.cores[10] = true;
  if (!g.melodies) g.melodies = {};
  for (var mk in g.melodies) if (!/^\d+-\d+-/.test(mk)) delete g.melodies[mk];
  if (!g.blockSeen) g.blockSeen = {};
  /* (3.7) архив прежних версий: документы полным текстом — ссылками, повторы — один раз */
  compactArchive(g);
  /* (3.7) этаж 1-1 прежде был отмечен заранее и в счёт вех «побывать на этажах» не попадал */
  if (g.ach && g.ach.c && g.visited) { var nv = Object.keys(g.visited).length; if ((g.ach.c.floor || 0) < nv) g.ach.c.floor = nv; }
  /* (3.7) id оружия прежде повторялись между запусками игры: у одинаковых в рюкзаке — новые */
  var wSeen = {};
  (g.weapons || []).forEach(function (w) { if (!w) return; if (wSeen[w.id]) w.id = w.id + "_" + Math.floor(Math.random() * 1e6).toString(36); wSeen[w.id] = 1; });
  /* модули усиления прежних версий — модули мощности */
  (g.weapons || []).forEach(function (w) { if (w && w.mods > 0 && !w.mod) w.mod = { power: w.mods }; });
  /* (2.2) ёмкость оружия — по новому правилу: «Искра» — тридцать, лучше оружие — больше */
  (g.weapons || []).forEach(function (w) { LAB.fixCap(w); });
  /* (3.7) ёмкость — только у верстака, до предела вида: батареи и модуль ёмкости
     сняты с оружия и лежат в рюкзаке, лишние ступени расточки вернули детали */
  if (LAB.workshop && LAB.workshop.fixUpg) {
    g.inv = g.inv || {};
    var upgSaid = (g.weapons || []).map(function (w) { return LAB.workshop.fixUpg(w, g.inv); }).filter(Boolean);
    if (upgSaid.length) g.upgNote = "Ёмкость оружия теперь поднимает только верстак, до предела каждого вида; батареи только заряжают. " + upgSaid.join(" ") + " Снятое в оружие не встаёт: его продают или разбирают у верстака на детали.";
  }
  /* (3.6) «Гемостат» слит с «Регенерацией»: импланты, чипы и схемы записи — к ней */
  if (LAB.implants && LAB.implants.fixSave) LAB.implants.fixSave(g);
  /* (3.6) тренировки записей до «Альфы 3.3»: счёт тренировок без предела — каждые три
     давали единицу; столько и засчитано из пяти, что дают тренажёр и тир (fixtures.js) */
  var tr = g.train;
  if (tr && tr.strPts == null && tr.str != null) tr.strPts = Math.min(5, Math.floor(tr.str / 3));
  if (tr && tr.aimPts == null && tr.aim != null) tr.aimPts = Math.min(5, Math.floor(tr.aim / 3));
  /* надетая броня — та же запись, что в списке брони (после загрузки это были копии) */
  if (g.armor && g.armors) {
    var am = g.armors.filter(function (a) { return a && a.id === g.armor.id; })[0];
    if (am) { for (var ak in g.armor) am[ak] = g.armor[ak]; g.armor = am; }
    else g.armors.push(g.armor);
  }
  if (g.worldV !== WORLD_V) {
    /* запись прежней версии: этажи построены заново — их состояние, ключи и коды
       сбрасываются, герой встаёт у входа на свой этаж; пропуска, оружие,
       броня, кредиты и прочитанные записки остаются */
    /* тексты записок-ссылок — собрать, пока колоды прежние */
    var G0 = G; G = g; noteCache = {};
    /* (3.7) документы-ссылки на тексты игры (REF_KIND) и записки кабинетов (agen: всё нужное — в самой
       ссылке и зерне игры) от этажей и колод не зависят — их не собирать: запись выросла бы на сотни тысяч знаков */
    (g.noteList || []).forEach(function (n) { if (n.x == null && n.src && !REF_KIND[n.src.note] && n.src.note !== "agen") { try { var r = noteFull(n); n.t = r.t; n.x = r.x; n.a = r.a; } catch (e) { /* */ } } });
    G = G0; noteCache = {};
    /* (3.7) прочитанное остаётся в архиве, но ключи записок — номера вещей на этаже
       («1-1-i5», «term:1-1:o3»): в новом мире те же номера у других вещей, и новая
       записка не попала бы в архив. Таким ключам — пометка прежнего мира; коды
       прежних этажей больше ничего не открывают */
    var FLK = /(^|:)\d+-\d+(-|:|$)/, wpre = "w" + (g.worldV || 0) + ":", ren = {}, nn = {};
    (g.noteList || []).forEach(function (n) { if (n && typeof n.id === "string" && FLK.test(n.id)) { ren[n.id] = wpre + n.id; n.id = ren[n.id]; n.old = 1; delete n.code; } });
    for (var nk in (g.notes || {})) nn[ren[nk] || (FLK.test(nk) ? wpre + nk : nk)] = 1;
    g.notes = nn;
    if (g.lastDoc && ren[g.lastDoc]) g.lastDoc = ren[g.lastDoc];
    g.fs = {}; g.keys = {}; g.codes = {}; g.decks = {}; g.noteIdx = {}; g.melodies = {};
    /* (3.6) поручения выживших — про помещения, тела и вещи прежних этажей: снимаются,
       главное остаётся; выжившие на новых этажах попросят о своём */
    g.quests = (g.quests || []).filter(function (q) { return q && q.type === "main"; });
    g.givers = {}; /* (3.6) и счёт сделанного у заказчиков: на новых этажах — новые люди */
    /* (3.7, нелогичность) и с каких тел сняты жетоны: запись — по номеру тела и этажу (fixtures.js), а номера
       тел в новом мире почти все те же (у трёх из четырёх), и поручение «найти тело» в новом мире было
       выполнено, едва взято. Сами жетоны остаются в рюкзаке — их по-прежнему можно отдать выжившим */
    g.badges = [];
    /* (3.6) награды, что ждали у выживших прежних этажей, — сразу в рюкзак: тех людей там больше нет */
    (g.pickups || []).forEach(function (p) { (p.gifts || []).forEach(function (it) { if (it.kind === "ammo") { if (!g.ammo) g.ammo = {}; g.ammo[it.ammo] = (g.ammo[it.ammo] || 0) + (it.n || 1); } else if (it.kind === "item" && it.item) { if (!g.inv) g.inv = {}; g.inv[it.item] = (g.inv[it.item] || 0) + (it.n || 1); } }); });
    g.pickups = [];
    /* привязка к капсуле — к той же на новом этаже (enterFloor найдёт её и место рядом) */
    if (g.checkpoint) g.checkpoint.fix = 1;
    g.relocFrom = g.worldV || 0; /* (3.7) сообщение после загрузки — по прежнему выпуску мира */
    g.worldV = WORLD_V; g.relocate = true;
  }
  return g;
}
game._migrate = migrate; /* для проверок: перенос прежней записи */
/* (3.7) Архив записи прежних версий: письма, документы и журналы компьютеров, журналы
   терминалов, письма почтовых ящиков, служебные записки и тайнопись хранились полным текстом.
   Такой документ становится ссылкой, только если по ссылке собирается слово в слово то же:
   название, автор, текст и категория (иначе остаётся как был). Точные повторы (то же название,
   тот же автор, тот же текст: то же письмо той же переписки с разных компьютеров, одно из двух
   писем почтовых ящиков) — один раз, первый найденный; прочитанными они остаются. */
function compactArchive(g) {
  var list = g.noteList || [], out = [], seen = {}, ren = {}, cut = 0;
  list.forEach(function (n) {
    if (!n || typeof n !== "object") return;
    if (n.x != null && !n.src) {
      var src = null, r = null;
      try { src = oldRef(n); r = src ? noteText(src, n.L, n.F) : null; } catch (e) { r = null; }
      if (r && r.t === n.t && r.x === n.x && (r.a || "") === (n.a || "")) {
        var tk = n.t + "\u0001" + (n.a || "") + "\u0001" + n.x;
        if (seen[tk]) { ren[n.id] = seen[tk]; cut++; return; }
        seen[tk] = n.id;
        /* категория — та, что была в архиве (docInfo): у писем с кодом её не было — «Переписка» по номеру */
        var cat0 = n.cat || (String(n.id).indexOf("mail:") === 0 ? "Переписка" : docCat(null, { t: n.t, x: n.x, a: n.a }));
        delete n.t; delete n.x; delete n.a; delete n.cat; delete n.story;
        n.src = src;
        if (cat0 !== r.cat) n.cat = cat0;
      }
    }
    out.push(n);
  });
  if (!cut && out.length === list.length) return;
  g.noteList = out;
  if (g.lastDoc && ren[g.lastDoc]) g.lastDoc = ren[g.lastDoc];
}
function oldRef(n) {
  var id = String(n.id || "").replace(/^w\d+:/, "");
  if (/^(mail|doc|log):/.test(id)) return LAB.office && LAB.office.refOld ? LAB.office.refOld(n) : null;
  if (/^(mailbox|libmemo|libhid):/.test(id)) return LAB.library && LAB.library.refOld ? LAB.library.refOld(n) : null;
  if (/^term:/.test(id)) return termRef(n);
  return null;
}
var autoTimer = null;
var autoNoteAt = 0;
function autosave() {
  if (!game.entered || G.dead || game.descending) return;
  var ok = saveSlot("auto");
  /* понятное уведомление: мягкий двойной сигнал, а если выбрано — и голосом; не чаще раза в двадцать секунд */
  var mode = S.saveNote == null ? 1 : +S.saveNote, now = Date.now();
  if (ok && mode > 0 && now - autoNoteAt > 20000) {
    autoNoteAt = now;
    LAB.UI.blip(880, 0.05, 0.035); setTimeout(function () { LAB.UI.blip(1175, 0.07, 0.035); }, 90);
    if (mode >= 2) sayq("Игра сохранена.");
  }
  return ok;
}
function autosaveSoon() { clearTimeout(autoTimer); autoTimer = setTimeout(autosave, 1500); }
game.autosave = autosave;

function newGame() {
  var seed = "lab-" + Date.now().toString(36) + "-" + Math.floor(Math.random() * 1e6).toString(36);
  G = newState(seed);
  applyDiff();
  applyVoice(); /* (голос ОКО) голос, выбранный в начале игры (ui.js, okoAsk), — в её запись */
  if (Q()) Q().reset();
  G.wakeSafe = 1; /* (2.1) безопасное пробуждение: в капсульном отсеке никто не тронет (combat.js) */
  G.loadInit = 1; if (LAB.load) LAB.load.reset(); /* (после 4.6) груз считается с начала игры */
  game.session++; game.paused = false; game.descending = false;
  if (LAB.office && LAB.office.clear) LAB.office.clear();
  freshSession();
  G.min = 6 * 60 + 40;
  LAB.clearFloorCache();
  game.t0 = Date.now();
  game.entered = true;
  UIx("showGame");
  enterFloor(1, 1, "start", true);
  say("Вы просыпаетесь в криокапсуле. Холод отпускает. «Эхо» включается: «Носитель номер семь, слышите меня? Зрение не восстановлено. Я буду вашими глазами. " + LAB.K("Шагайте свайпами. Осмотреться — два пальца вверх. " + dtapW() + " у предмета — действия", "Шагайте клавишами W A S D. Осмотреться — Tab. Enter у предмета — действия. Все клавиши — в руководстве, F1") + "»." );
  /* (2.1) стартовый набор: что при себе и что лежит у капсулы */
  var kitHint = hintsOn() ? LAB.K(" Достать оружие — " + LAB.gw("draw", "касание тремя пальцами") + ", сменить — " + LAB.gw("nextW", "двойное касание двумя пальцами") + ".", " Достать оружие — R, сменить — Q и E.") : "";
  if (kitHint) G.tut.weapon = 1;
  sayq("При вас монтировка и бластер «Искра» с полным зарядом, на вас защитный комбинезон «Ковчег». В рюкзаке бинт, походный ремнабор и сухпаёк. У капсулы лежат десять аптечек и десять энергобатарей, четыре стопки по пять, — заберите их." + kitHint + " Пока вы в капсульном отсеке, машины вас не тронут: соберитесь, прежде чем выходить.");
  tutor("start");
  roomCheck(true);
  journal("Пробуждение. Уровень 1, этаж 1.");
  mainQuest();
}
game.newGame = newGame;

/* Состояние для меню персонажа: сначала здоровье и заряд оружия. */
function characterText() {
  var w = curWeapon();
  var lines = [];
  lines.push("Здоровье " + G.hp + " из " + G.hpMax + ".");
  lines.push("Оружие" + (G.drawn ? " в руках" : " убрано") + ": " + weaponLine(w) + "." + ammoTail(w));
  lines.push("Броня: " + (G.armor ? armorLine(G.armor) : "нет") + ". Общая защита " + armorValue() + ".");
  if (LAB.deepSys && G.L > 100) lines.push(LAB.deepSys.statusLine()); /* (после 4.1) статус в списках, норма, прокат */
  lines.push("Батареи: энергобатареи " + (G.ammo.energy || 0) + ", магнетронные ячейки " + (G.ammo.magnetron || 0) + ", позитронные заряды " + (G.ammo.positron || 0) + ".");
  var bb = body();
  lines.push("Сытость " + Math.round(bb.food) + " из 100: " + bodyWord("food") + ". Бодрость " + Math.round(bb.wake) + ": " + bodyWord("wake") + ". Токсины " + Math.round(bb.tox) + ": " + bodyWord("tox") + ". Нейронагрузка " + Math.round(bb.neuro) + ": " + bodyWord("neuro") + ".");
  lines.push("Аптечки " + (G.inv.medkit_s || 0) + ", большие аптечки " + (G.inv.medkit_l || 0) + ", бинты " + (G.inv.bandage || 0) + ", стимуляторы " + (G.inv.stim || 0) + ", антидоты " + (G.inv.antidote || 0) + ", сорбенты " + (G.inv.sorbent || 0) + ", еды " + FOODS().reduce(function (a, k) { return a + (G.inv[k] || 0); }, 0) + ".");
  var st = [];
  if (G.st.poison) st.push("отравление"); if (G.st.bleed) st.push("кровотечение"); if (G.st.slow) st.push("замедление"); if (G.st.deaf) st.push("звон в ушах"); if (G.st.antitox) st.push(G.st.atoxIn > 0 ? "антитоксин" : "фильтр противогаза"); if (G.st.shield) st.push("силовой щит " + G.st.shield); if (G.st.haste) st.push("ускорение"); if (G.st.cloak) st.push("маскировка"); if (LAB.combat && LAB.combat.hidden && LAB.combat.hidden()) st.push("в укрытии"); if (LAB.stash) st = st.concat(LAB.stash.status()); if (LAB.plants) st = st.concat(LAB.plants.states());
  if (st.length) lines.push("Состояние: " + st.join(", ") + ".");
  lines.push("Энергия имплантов " + G.en + " из " + G.enMax + ". Уровень героя " + G.lvl + ", опыт " + G.xp + " из " + LAB.xpNeed(G.lvl) + ". " + (LAB.stats ? LAB.stats.charLine() : "Сила " + statTxt("str") + ", ловкость " + statTxt("agi") + ", интеллект " + statTxt("mind") + ", харизма " + statTxt("cha") + ".") + " Кредиты " + G.credits + ".");
  if (LAB.chem) lines.push(LAB.chem.line()); /* (3.0) ступени химии */
  if (LAB.traps && LAB.traps.stageCap && LAB.traps.stageCap() > 0 && LAB.traps.skillText) lines.push(LAB.traps.skillText()); /* (после 4.1) ловушечное дело — ниже Истока */
  if (LAB.load) lines.push(LAB.load.line()); /* (после 4.6) груз */
  if (LAB.mastery) { var mln = LAB.mastery.charLine(); if (mln) lines.push(mln); } /* (после 4.6) мастерство */
  if (LAB.exo) { var xln = LAB.exo.charLine(); if (xln) lines.push(xln); } /* (после 4.6) экзокаркас */
  if (LAB.drone) { var dln = LAB.drone.charLine(); if (dln) lines.push(dln); } /* (после 4.6) дрон-спутник */
  lines.push("Комплекс: уровень " + G.L + " «" + LAB.LEVELS[G.L].name + "», этаж " + G.F + ". Пропуск: " + (G.tier ? LAB.TIERS[G.tier].n.toLowerCase() : "нет") + ". Лифт этажей: " + (G.elev[G.L] ? "есть пропуск" : "нет пропуска") + ". " + (!LAB.isReactorLevel(G.L) ? "Шлюзовая ключ-карта уровня " + G.L + ": " + (G.gate[G.L] ? "есть" : "нет") : (riftRoot() ? "Ключ Ядра Разлома: " : "Ключ доступа к «Истоку»: ") + (hasCore(G.L) ? "есть" : "нет")) + "."); /* (после 4.1) на дне — Ядро Разлома, не Исток */
  lines.push("Образцов " + Object.keys(G.samples).length + ", тайников " + G.stats.secrets + ", записок " + G.stats.notes + ", побеждено врагов " + G.stats.kills + ". Режим сложности: " + LAB.dk().n.toLowerCase() + (S.turnBased ? ", бой пошаговый" : "") + ".");
  if (G.faction) lines.push("Фракция: " + LAB.FACTIONS[G.faction].n + ".");
  return lines;
}
game.characterText = characterText;
/* (после 4.0) характеристика в окне персонажа: с прибавкой от плода — «21 (плод: плюс 3, ещё 2 часа)» */
function statTxt(k) { return LAB.plants ? LAB.plants.statText(k) : String(G[k]); }
})();
