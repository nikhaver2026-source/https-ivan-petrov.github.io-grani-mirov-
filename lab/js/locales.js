/* Translation catalogue for player-facing strings. Keep original strings and
   game identifiers unchanged; uncovered content falls back to Russian. */
(function(L){
"use strict";
var codes=["ru","en","uk","zh"],tags=["ru-RU","en-GB","uk-UA","zh-CN"];
var names=["Русский","English","Українська","简体中文"];
var prompt="Which language would you like to play in?";
var dict=Object.create(null), preview=false;
function addRows(rows){
 if(!Array.isArray(rows))return;
 rows.forEach(function(row){
  if(!Array.isArray(row)||row.length!==4||row.some(function(v){return typeof v!=="string"||!v.trim();}))return;
  dict[row[0]]=row;
  if(row[0]!==row[0].trim())dict[row[0].trim()]=row;
 });
}
L.addLocaleRows=addRows;
L.addTapeTranslation=function(title, author, paragraphs){
  L.addLocaleRows([title, author]);
  L.addLocaleRows(paragraphs);
  // The player reads individual paragraphs. The archive also needs the full transcript.
  L.addLocaleRows([title.map(function(_, language){
    return paragraphs.map(function(row){ return row[language]; }).join("\n\n");
  })]);
};
[
  ["Подземная лаборатория", "Underground Laboratory", "Підземна лабораторія", "地下实验室"],
  ["Объект «Ковчег»", "The Ark Facility", "Об’єкт «Ковчег»", "方舟设施"],
  ["Главное меню", "Main menu", "Головне меню", "主菜单"],
  ["Начать игру", "Start game", "Почати гру", "开始游戏"],
  ["Пролог", "Prologue", "Пролог", "序章"],
  ["Загрузить игру", "Load game", "Завантажити гру", "载入游戏"],
  ["Руководство", "Game guide", "Посібник", "游戏指南"],
  ["Что нового?", "What’s new?", "Що нового?", "更新内容"],
  ["Настройки", "Settings", "Налаштування", "设置"],
  ["Выход", "Quit", "Вихід", "退出游戏"],
  ["Назад", "Back", "Назад", "返回"],
  ["Пункт {current} из {total}", "Item {current} of {total}", "Пункт {current} із {total}", "第{current}项，共{total}项"],
  ["Закрыть", "Close", "Закрити", "关闭"],
  ["Языки", "Language", "Мова", "语言"],
  ["Недоступно", "Unavailable", "Недоступно", "不可用"],
  ["включено", "On", "Увімкнено", "开启"],
  ["выключено", "Off", "Вимкнено", "关闭"],
  ["Да", "Yes", "Так", "是"],
  ["Нет", "No", "Ні", "否"],
  ["Журнал", "Journal", "Журнал", "日志"],
  ["Рюкзак", "Backpack", "Наплічник", "背包"],
  ["Персонаж", "Character", "Персонаж", "角色"],
  ["Пауза", "Pause", "Пауза", "暂停"],
  ["Продолжить игру", "Resume game", "Продовжити гру", "继续游戏"],
  ["Сохранить игру", "Save game", "Зберегти гру", "保存游戏"],
  ["Игра", "Game", "Гра", "游戏"],
  ["Север", "North", "Північ", "北"],
  ["Юг", "South", "Південь", "南"],
  ["Запад", "West", "Захід", "西"],
  ["Восток", "East", "Схід", "东"],
  ["Новая игра", "New game", "Нова гра", "新游戏"],
  ["режим сложности", "difficulty", "рівень складності", "难度"],
  ["голос ОКО", "EYE voice", "голос ОКА", "监控之眼语音"],
  ["Синтезатор речи", "Speech engine", "Синтезатор мовлення", "语音合成引擎"],
  ["Скорость речи", "Speech rate", "Швидкість мовлення", "语速"],
  ["Голос синтезатора", "Speech voice", "Голос синтезатора", "合成语音"],
  ["Микшер", "Audio mixer", "Мікшер", "混音器"],
  ["Управление: жесты и чувствительность касаний", "Controls: gestures and touch sensitivity", "Керування: жести й чутливість дотиків", "操作：手势与触摸灵敏度"],
  ["Микшер: каналы звука, низкие частоты, диапазон громкости", "Audio mixer: channels, bass, and dynamic range", "Аудіомікшер: канали звуку, низькі частоти й динамічний діапазон", "混音器：音频通道、低音与动态范围"],
  ["Частота подсказок", "Hint frequency", "Частота підказок", "提示频率"],
  ["Режим навигатора", "Navigator mode", "Режим навігатора", "导航模式"],
  ["Приглушать звук в фоне", "Lower audio when the game is in the background", "Приглушувати звук гри у фоновому режимі", "游戏在后台时降低音量"],
  ["Уведомление об автозаписи", "Autosave notification", "Сповіщення про автозбереження", "自动保存提示"],
  ["звук и голос", "Chime and voice", "Сигнал і голос", "提示音与语音"],
  ["мягкий звук", "Soft chime", "Тихий сигнал", "轻柔提示音"],
  ["без уведомления", "No notification", "Без сповіщення", "不提示"],
  ["только по запросу", "On request only", "Лише за запитом", "仅在请求时"],
  ["редко", "Rarely", "Рідко", "较少"],
  ["обычно", "Normal", "Зазвичай", "正常"],
  ["часто", "Often", "Часто", "经常"],
  ["Свайп вправо и влево — пункты, двойное касание — выбрать, два пальца вниз — закрыть.", "Swipe left or right to browse, double-tap to select, and swipe down with two fingers to close.", "Гортайте ліворуч або праворуч. Подвійний дотик обирає пункт, рух двома пальцями вниз закриває меню.", "左右轻扫浏览，轻点两下选择，双指下扫关闭。"],
  ["Стрелки вверх и вниз — пункты, Enter — выбрать, Escape — закрыть.", "Use the up and down arrows to browse, Enter to select and Escape to close.", "Стрілки вгору й униз перемикають пункти, Enter обирає, Escape закриває.", "上下方向键浏览，回车选择，Esc 关闭。"],
  ["Свайп вверх и вниз меняет значение.", "Swipe up or down to change the value.", "Гортайте вгору або вниз, щоб змінити значення.", "上下轻扫可更改设置。"],
  ["Стрелки вправо и влево меняют значение.", "Use the left or right arrow to change the value.", "Стрілки праворуч і ліворуч змінюють значення.", "左右方向键可更改设置。"],
  ["Коснитесь экрана, чтобы начать.", "Tap the screen to begin.", "Торкніться екрана, щоб почати.", "轻触屏幕开始。"],
  ["Нажмите любую клавишу, чтобы начать.", "Press any key to begin.", "Натисніть будь-яку клавішу, щоб почати.", "按任意键开始。"],
  ["Игра для незрячих и для тех, кто играет на слух.", "An audio game for blind players and anyone who plays by sound.", "Звукова гра для незрячих гравців і всіх, хто грає на слух.", "一款为盲人玩家及所有喜欢听声游玩的玩家打造的音频游戏。"],
  ["Операции комплекса", "Facility operations", "Операції комплексу", "设施任务"],
  ["Громкость речи", "Speech volume", "Гучність мовлення", "语音音量"],
  ["Громкость музыки", "Music volume", "Гучність музики", "音乐音量"],
  ["Громкость эффектов", "Effects volume", "Гучність ефектів", "音效音量"],
  ["Звуковые эффекты", "Sound effects", "Звукові ефекти", "音效"],
  ["Субтитры", "Subtitles", "Субтитри", "字幕"],
  ["Встроенный eSpeak", "Built-in eSpeak", "Вбудований eSpeak", "内置 eSpeak"],
  ["Пусто", "Empty", "Порожньо", "空"],
  ["Загрузка…", "Loading…", "Завантаження…", "正在加载…"],
  ["Язык синтезатора", "Speech language", "Мова синтезатора", "语音语言"],
  ["Назад в игру", "Return to game", "Повернутися до гри", "返回游戏"],
  ["Дальше", "Continue", "Далі", "继续"],
  ["Отмена", "Cancel", "Скасувати", "取消"],
  ["Выйти", "Exit", "Вийти", "退出"],
  ["Игровое поле: жесты и клавиши", "Game area: touch gestures and keyboard", "Ігрове поле: жести й клавіші", "游戏区域：触摸手势与键盘"],
  ["Свайп вправо — дальше, влево — назад, вверх — пропустить.", "Swipe right to continue, left to go back, or up to skip.", "Гортайте праворуч, щоб продовжити, ліворуч, щоб повернутися, або вгору, щоб пропустити.", "右扫继续，左扫返回，上扫跳过。"],
  ["Стрелка вправо или Enter — дальше, влево — назад, Escape — пропустить.", "Press Right Arrow or Enter to continue, Left Arrow to go back, or Escape to skip.", "Стрілка праворуч або Enter продовжує, стрілка ліворуч повертає, Escape пропускає.", "右方向键或回车继续，左方向键返回，Esc 跳过。"],
  ["Свайп вправо — дальше в игру.", "Swipe right to enter the game.", "Гортайте праворуч, щоб увійти в гру.", "右扫进入游戏。"],
  ["Стрелка вправо или Enter — дальше в игру.", "Press Right Arrow or Enter to enter the game.", "Натисніть стрілку праворуч або Enter, щоб увійти в гру.", "按右方向键或回车进入游戏。"],
  ["Автоматически: голос чтеца экрана или установленный русский синтезатор", "Automatic: screen reader or installed Russian speech engine", "Автоматично: голос програми екранного доступу або встановлений російський синтезатор", "自动：屏幕阅读器或已安装的俄语合成引擎"],
  ["Голос компьютера, выбранный в списке голосов", "Computer voice selected in the voice list", "Голос комп’ютера, вибраний у списку", "语音列表中选定的电脑语音"],
  ["Громкость звуков", "Sound effects volume", "Гучність звукових ефектів", "音效音量"],
  ["Громкость атмосферы", "Ambient sound volume", "Гучність звуків оточення", "环境音量"],
  ["Громкость маяков", "Beacon volume", "Гучність маяків", "信标音量"],
  ["Вибрация", "Vibration", "Вібрація", "振动"],
  ["Двери без замка открываются сами", "Open unlocked doors automatically", "Автоматично відчиняти незамкнені двері", "自动打开未锁的门"],
  ["Читать записки сразу", "Read notes automatically", "Одразу читати записки", "自动朗读笔记"],
  ["Голос робота у машин", "Robotic voice for machines", "Роботизований голос машин", "为机器使用机器人语音"],
  ["Подсказки об управлении в окнах", "Menu control hints", "Підказки з керування в меню", "菜单操作提示"],
  ["Субтитры звуков на экране", "On-screen sound captions", "Екранні субтитри звуків", "屏幕音效字幕"],
  ["Облегчённый режим для слабых компьютеров", "Low-performance mode for computers", "Полегшений режим для слабких комп’ютерів", "低配置电脑模式"],
  ["Облегчённый режим для слабых телефонов", "Low-performance mode for phones", "Полегшений режим для слабких телефонів", "低配置手机模式"],
  ["подробный: путь и повороты по шагам", "Detailed: step-by-step directions and turns", "Докладний: маршрут і повороти покроково", "详细：逐步播报路线与转弯"],
  ["краткий: сколько шагов и куда сначала", "Brief: distance and first turn", "Стислий: скільки кроків і куди спочатку", "简洁：步数与起始方向"],
  ["по звуку: маяк навигатора впереди на пути", "Audio: a guiding beacon ahead", "Звуковий: маяк попереду на маршруті", "听声：前方导航信标"],
  ["свободный: путь только по запросу", "Manual: directions on request", "Вільний: маршрут лише за запитом", "手动：仅在请求时导航"],
  ["Обучение: подсказки шагов", "Tutorial hints", "Навчальні підказки", "教学提示"],
  ["Обучение: повторить последнюю подсказку", "Tutorial: repeat the last hint", "Навчання: повторити останню підказку", "教学：重复上一条提示"],
  ["Обучение: начать заново", "Restart the tutorial", "Почати навчання заново", "重新开始教学"],
  ["включён", "On", "Увімкнено", "开启"],
  ["выключен", "Off", "Вимкнено", "关闭"],
  ["недоступно", "Unavailable", "Недоступно", "不可用"],
  ["Голос ОКО", "EYE voice", "Голос ОКА", "监控之眼语音"],
  ["Сбои и шёпот в голосе ОКО", "Glitches and whispers in EYE’s voice", "Збої та шепіт у голосі ОКА", "监控之眼语音中的故障与低语"],
  ["ОКО", "EYE", "ОКО", "监控之眼"],
  ["Эхо", "Echo", "Відлуння", "回声"],
  ["Пошаговый или обычный бой выбирают в начале новой игры, вместе с режимом сложности", "Choose turn-based or real-time combat when starting a new game, along with difficulty", "Покроковий бій або бій у реальному часі обирають на початку нової гри разом із рівнем складності", "开始新游戏时，可同时选择难度以及回合制或即时战斗"],
  ["Режим сложности выбирают в начале новой игры: «Начать игру» в главном меню", "Choose the difficulty when you select Start game from the main menu", "Рівень складності обирають у головному меню після вибору «Почати гру»", "在主菜单选择开始游戏时设定难度"],
  ["Синтезатор для выбранного языка", "Speech engine for the selected language", "Синтезатор для обраної мови", "所选语言的语音引擎"],
  ["Свайп вправо — дальше, влево — назад, вверх — пропустить пролог.","Swipe right to continue, left to go back, or up to skip the prologue.","Гортайте праворуч, щоб продовжити, ліворуч, щоб повернутися, або вгору, щоб пропустити пролог.","右扫继续，左扫返回，上扫跳过序章。"],
  ["Стрелка вправо или Enter — дальше, влево — назад, Escape — пропустить пролог.","Press Right Arrow or Enter to continue, Left Arrow to go back, or Escape to skip the prologue.","Стрілка праворуч або Enter продовжує, стрілка ліворуч повертає, Escape пропускає пролог.","右方向键或回车继续，左方向键返回，Esc 跳过序章。"],
  ["Свайп вправо — начать игру.","Swipe right to start the game.","Гортайте праворуч, щоб почати гру.","右扫开始游戏。"],
  ["Стрелка вправо или Enter — начать игру.","Press Right Arrow or Enter to start the game.","Натисніть стрілку праворуч або Enter, щоб почати гру.","按右方向键或回车开始游戏。"],
  ["Свайп вправо — в главное меню.","Swipe right to return to the main menu.","Гортайте праворуч, щоб повернутися до головного меню.","右扫返回主菜单。"],
  ["Стрелка вправо или Enter — в главное меню.","Press Right Arrow or Enter to return to the main menu.","Натисніть стрілку праворуч або Enter, щоб повернутися до головного меню.","按右方向键或回车返回主菜单。"],
].forEach(function(row){dict[row[0]]=row;});
function code(){
 var c=preview?"en":L.settings.language;
 return codes.indexOf(c)<0?"ru":c;
}
function tag(){return tags[codes.indexOf(code())];}
function line(s){
 var i=codes.indexOf(code());
 if(dict[s])return dict[s][i]||s;
 var end=/([.!?…])$/.exec(s);
 if(end && dict[s.slice(0,-1)]){
  var bare=dict[s.slice(0,-1)][i];
  return bare+(i===3?({".":"。","!":"！","?":"？","…":"…"}[end[1]]):end[1]);
 }
 if(end && dict[s.slice(0,-1)+"."])return dict[s.slice(0,-1)+"."][i];
 return s;
}
function steps(n,locale){
 if(locale==="en")return n+(+n===1?" step":" steps");
 if(locale==="zh")return n+" 步";
 if(locale==="uk"){
  var last=+n%10, teen=+n%100;
  return n+(teen>=11&&teen<=14?" кроків":last===1?" крок":last>=2&&last<=4?" кроки":" кроків");
 }
 return n+" шагов";
}
var routeDirections={
 "вперёд":["forward","уперед","向前"],"назад":["back","назад","向后"],
 "влево":["left","ліворуч","向左"],"вправо":["right","праворуч","向右"],
 "на север":["north","на північ","向北"],"на юг":["south","на південь","向南"],
 "на восток":["east","на схід","向东"],"на запад":["west","на захід","向西"]
};
addRows([
 ["Безопасная зона.","Safe zone.","Безпечна зона.","安全区。"],
 ["Рядом ничего не слышно.","You hear nothing nearby.","Поруч нічого не чути.","附近没有任何声响。"],
 ["В помещении пусто.","The room is empty.","У приміщенні порожньо.","房间里空无一物。"],
 ["Выходов не видно.","No exits in sight.","Виходів не видно.","看不到出口。"]
]);
// Directions in game.relDir are relative to the player, unlike compass routes.
var roomBearings={
 "рядом":["nearby","поруч","就在旁边"],
 "впереди":["ahead","попереду","前方"],"сзади":["behind you","позаду","后方"],
 "слева":["to your left","ліворуч","左侧"],"справа":["to your right","праворуч","右侧"],
 "впереди слева":["ahead on the left","попереду ліворуч","左前方"],
 "впереди справа":["ahead on the right","попереду праворуч","右前方"],
 "сзади слева":["behind you on the left","позаду ліворуч","左后方"],
 "сзади справа":["behind you on the right","позаду праворуч","右后方"]
};
// Room lists use commas both within the name and between objects. A bearing
// followed by its step count (or "nearby") marks the end of an entry.
var roomLists={
 "На полу":["On the floor","На підлозі","地上"],
 "Здесь":["Here","Тут","周围"],
 "Опасность":["Danger","Небезпека","危险"],
 "Под потолком":["Near the ceiling","Під стелею","天花板下"],
 "Живые":["People","Люди","人员"]
};
function roomLabel(name,lang,i){
 if(dict[name])return line(name);
 var cash=/^(\d+) кредит(?:а|ов)?$/.exec(name);
 if(cash){
  var n=+cash[1],last=n%10,teen=n%100;
  if(lang==="zh")return cash[1]+" 信用点";
  if(lang==="en")return cash[1]+(n===1?" credit":" credits");
  return cash[1]+(teen>=11&&teen<=14?" кредитів":last===1?" кредит":last>=2&&last<=4?" кредити":" кредитів");
 }
 var model=/^(.+) ЭП-(\d+)$/.exec(name);
 if(model&&dict[model[1]])return line(model[1])+[" EP-"," ЕП-"," EP-"][i]+model[2];
 return clauses(name,lang);
}
function roomList(s,lang,i){
 var list=/^(На полу|Здесь|Опасность|Под потолком|Живые): (.+)([.!])$/.exec(s);
 if(!list)return s;
 var rest=list[2],out=[];
 while(rest){
  var entry=/^(.+?) (рядом|(?:впереди|сзади)(?: слева| справа)?|слева|справа)(?:, (\d+) (?:шаг|шага|шагов))?(, обесточена)?(, |$)/.exec(rest);
  if(!entry||!!entry[3]===(entry[2]==="рядом")||/[.!?]/.test(entry[1]))return s;
  var name=roomLabel(entry[1],lang,i),where=roomBearings[entry[2]][i],distance=entry[3]?steps(entry[3],lang):"";
  var item=lang==="zh"?(distance?where+distance+"处":"旁边")+"有"+name:name+" "+where+(distance?", "+distance:"");
  out.push(item+(entry[4]?[", no power",", знеструмлена","，已断电"][i]:""));
  rest=rest.slice(entry[0].length);
 }
 return roomLists[list[1]][i]+(lang==="zh"?"：":": ")+out.join(lang==="zh"?"。":"; ")+(lang==="zh"?(list[3]==="!"?"！":"。"):list[3]);
}
function roomNavigation(s,locale,i){
 var near=/^Дверь (впереди|сзади|слева|справа)(, открыта)?\.$/.exec(s);
 if(near)return ["Door ","Двері ",""][i]+roomBearings[near[1]][i]+
  (near[2]?[", open.",", відчинені.","有一扇开着的门。"][i]:[".",".","有门。"][i]);
 if(!/^Выходы: [^.]+\.$/.test(s))return s;
 var exits=s.slice("Выходы: ".length,-1).split("; "),out=[];
 var states={"открытая":["open","відчинені","开着"],"закрыта":["closed","зачинені","关着"],"заперта":["locked","замкнені","已上锁"]};
 for(var k=0;k<exits.length;k++){
  var m=/^(дверь|проход в коридор) ([а-я ]+)(?:, (\d+) (?:шаг|шага|шагов))?(?:, (открытая|закрыта|заперта))?$/.exec(exits[k]);
  if(!m||!roomBearings[m[2]]||(m[1]==="дверь")!==!!m[4])return s;
  var where=roomBearings[m[2]][i], distance=m[3]?steps(m[3],locale):"";
  if(locale==="zh"){
   var place=distance?where+distance+"处":"旁边";
   out.push(place+(m[4]?"的门"+states[m[4]][i]:"有通往走廊的通道"));
  }else{
   var what=m[4]?["door","двері"][i]:["passage to the corridor","прохід у коридор"][i];
   out.push(what+" "+where+(distance?", "+distance:"")+(m[4]?", "+states[m[4]][i]:""));
  }
 }
 return ["Exits: ","Виходи: ","出口："][i]+out.join(locale==="zh"?"。":"; ")+(locale==="zh"?"。":".");
}
/* Exact generated pressure-puzzle sentences, including the same tank letters
   in the condition, controls and feedback. Internal tank IDs stay unchanged. */
function valveSentence(s,lang,i){
 var id=function(x){return i===1?x:"ABCD"["АБВГ".indexOf(x)];};
 var tank=function(x){return ["tank "+id(x),"бак "+id(x),id(x)+" 罐"][i];};
 var end=i===2?"。":".", join=i===2?"，":", ";
 var names=function(s){return s.replace(/[АБВГ]/g,id);};
 var effects=function(s){return s.replace(/в баке ([АБВГ]) (плюс|минус) (\d+)/g,function(_,t,sign,n){
  return [tank(t)+" "+(sign==="плюс"?"plus":"minus")+" "+n,"у баку "+id(t)+" "+(sign==="плюс"?"плюс":"мінус")+" "+n,tank(t)+(sign==="плюс"?" 加 ":" 减 ")+n][i];
 });};
 var m=/^Баки: ([АБВГ](?:, [АБВГ])+)\.$/.exec(s);
 if(m)return ["Tanks: ","Баки: ","罐："][i]+names(m[1])+end;
 m=/^(Давление по манометрам сейчас|Нужно): (в баке [АБВГ] — \d+(?:(?:, | и )в баке [АБВГ] — \d+)*)\.$/.exec(s);
 if(m)return (m[1]==="Нужно"?["Target pressure: ","Потрібний тиск: ","目标压力："]:["Current gauge readings: ","Поточні покази манометрів: ","当前压力读数："])[i]+m[2].split(/, | и /).map(function(t){var x=/в баке ([АБВГ]) — (\d+)/.exec(t);return tank(x[1])+": "+x[2];}).join(join)+end;
 m=/^Клапаны: (клапан \d+ — в баке .+)\.$/.exec(s);
 if(m)return ["Valves: ","Клапани: ","阀门："][i]+m[1].replace(/клапан (\d+) — /g,function(_,n){return ["valve "+n+": ","клапан "+n+": ","阀门 "+n+"："][i];}).split("; ").map(effects).join(i===2?"；":"; ")+end;
 m=/^Если давление нигде не упадёт ниже нуля, но хотя бы в одном баке превысит (\d+), сработает аварийный сброс: все клапаны закроются, а давление вернётся к исходному\.$/.exec(s);
 if(m)return ["If no tank would go below zero but any tank would go above "+m[1]+", the system resets: all valves close and pressure returns to its starting values.","Якщо тиск у жодному баку не впаде нижче нуля, але в будь-якому перевищить "+m[1]+", спрацює аварійне скидання: усі клапани закриються, а тиск повернеться до початкових значень.","如果没有罐的压力会降到零以下，但有罐的压力会超过 "+m[1]+"，系统就会紧急复位：所有阀门关闭，压力恢复到初始值。"][i];
 m=/^Клапан (\d+): (в баке .+) — (открыт|закрыт)$/.exec(s);
 if(m)return ["Valve "+m[1]+": ","Клапан "+m[1]+": ","阀门 "+m[1]+"："][i]+effects(m[2])+" — "+(m[3]==="открыт"?["open","відкрито","开启"]:["closed","закрито","关闭"])[i];
 m=/^Клапан (\d+) (открыт|закрыт)\.$/.exec(s);
 if(m)return ["Valve "+m[1]+" "+(m[2]==="открыт"?"opened":"closed")+".","Клапан "+m[1]+(m[2]==="открыт"?" відкрито.":" закрито."),"阀门 "+m[1]+(m[2]==="открыт"?" 已开启。":" 已关闭。")][i];
 m=/^Давление: ((?:[АБВГ] — \d+)(?:, [АБВГ] — \d+)*)\.$/.exec(s);
 if(m)return ["Pressure: ","Тиск: ","压力："][i]+m[1].replace(/([АБВГ]) — (\d+)/g,function(_,t,n){return tank(t)+": "+n;})+end;
 m=/^Давление: ((?:бак [АБВГ] — \d+, нужно \d+)(?:; бак [АБВГ] — \d+, нужно \d+)*)\.$/.exec(s);
 if(m)return ["Pressure: ","Тиск: ","压力："][i]+m[1].replace(/бак ([АБВГ]) — (\d+), нужно (\d+)/g,function(_,t,n,g){return tank(t)+": "+n+["; target ","; потрібно ","，目标 "][i]+g;})+end;
 m=/^Давление в баках: ((?:[АБВГ] \d+ из \d+)(?:, [АБВГ] \d+ из \d+)*)$/.exec(s);
 if(m)return ["Tank pressure: ","Тиск у баках: ","各罐压力："][i]+m[1].replace(/([АБВГ]) (\d+) из (\d+)/g,function(_,t,n,g){return tank(t)+": "+n+[" of "," із "," / "][i]+g;});
 m=/^Открыт(?:ы)? клапан(?:ы)? (\d+(?:(?:, | и )\d+)*)\.$/.exec(s);
 if(m)return ["Open valves: ","Відкриті клапани: ","已开启阀门："][i]+m[1].replace(/ и /g,join)+end;
 m=/^Клапан не (закрыть|открыть): в баке ([АБВГ]) всего (\d+), ниже нуля давление не опустить\.$/.exec(s);
 if(m)return ["Cannot "+(m[1]==="закрыть"?"close":"open")+" the valve: "+tank(m[2])+" has only "+m[3]+". Pressure cannot go below zero.","Не можна "+(m[1]==="закрыть"?"закрити":"відкрити")+" клапан: у баку "+id(m[2])+" лише "+m[3]+". Тиск не може впасти нижче нуля.","无法"+(m[1]==="закрыть"?"关闭":"开启")+"阀门："+tank(m[2])+"的压力只有 "+m[3]+"，不能降到零以下。"][i];
 m=/^Бак ([АБВГ]): давление (\d+) при пределе (\d+)\.$/.exec(s);
 if(m)return [tank(m[1])+": pressure "+m[2]+", limit "+m[3]+".",tank(m[1])+": тиск "+m[2]+", межа "+m[3]+".",tank(m[1])+"：压力 "+m[2]+"，上限 "+m[3]+"。"][i];
 m=/^Бак ([АБВГ]): давление (\d+), а нужно (\d+)\.$/.exec(s);
 if(m)return [tank(m[1])+": pressure "+m[2]+", target "+m[3]+".",tank(m[1])+": тиск "+m[2]+", потрібно "+m[3]+".",tank(m[1])+"：压力 "+m[2]+"，目标 "+m[3]+"。"][i];
 return s;
}
function numeric(s,locale){
 var i=codes.indexOf(locale)-1;
 var valve=valveSentence(s,locale,i); if(valve!==s)return valve;
 var attempts=/^Осталось попыток: (\d+)\.$/.exec(s);
 if(attempts)return ["Attempts remaining: "+attempts[1]+".","Залишилося спроб: "+attempts[1]+".","剩余尝试次数："+attempts[1]+"。"][i];
 // Sliding board instructions: preserve generated counts and tile positions.
 var grid=/^На щите управления рамка: (\d+) ряда по (\d+) ячейки\.$/.exec(s);
 if(grid)return ["The control panel has a board with "+grid[1]+" rows of "+grid[2]+" cells each.","На щиті керування рамка: "+grid[1]+" ряди по "+grid[2]+" клітинки.","控制面板上的棋盘有"+grid[1]+"行，每行"+grid[2]+"格。"][i];
 var lim=/^Лимит сдвигов: (\d+)\.$/.exec(s);
 if(lim)return ["Move limit: "+lim[1]+".","Ліміт ходів: "+lim[1]+".","步数上限："+lim[1]+"。"][i];
 var board=/^(Сейчас: |Нужно: |Рамка в начальном положении: )((?:ряд \d+ — (?:\d+|пусто)(?:, (?:\d+|пусто))*(?:; |(?=\.)))+)\.$/.exec(s);
 if(board){
  var lead={"Сейчас: ":["Current layout: ","Поточне розташування: ","当前布局："],"Нужно: ":["Target layout: ","Потрібне розташування: ","目标布局："],"Рамка в начальном положении: ":["Starting layout: ","Початкове розташування: ","初始布局："]}[board[1]][i];
  var rows=board[2].replace(/ряд (\d+) — /g,function(_,n){return ["row "+n+": ","ряд "+n+": ","第"+n+"行："][i];}).replace(/пусто/g,["empty","порожньо","空"][i]);
  return lead+rows+(locale==="zh"?"。":".");
 }
 // Journal entries stay in Russian in the save and follow the active language on replay.
 var blueprint=/^День (\d+), (\d\d:\d\d) — Схема: «(.+)» — Схема — из книги «(.+)»\.$/.exec(s);
 if(blueprint && dict[blueprint[3]] && dict[blueprint[4]]){
  var item=line(blueprint[3]), book=line(blueprint[4]);
  if(locale==="zh")return "第"+blueprint[1]+"天，"+blueprint[2]+"。图纸："+item+"。出自《"+book+"》。";
  if(locale==="uk")return "День "+blueprint[1]+", "+blueprint[2]+". Схема: "+item+". Із книжки «"+book+"».";
  return "Day "+blueprint[1]+", "+blueprint[2]+". Blueprint: "+item+". From the book “"+book+"”.";
 }
 var perk=/^День (\d+), (\d\d:\d\d) — Умение из книг: «([^»]+)»\.$/.exec(s);
 if(perk && dict[perk[3]]){
  var skill=line(perk[3]);
  if(locale==="zh")return "第"+perk[1]+"天，"+perk[2]+"。从书中学会了“"+skill+"”。";
  if(locale==="uk")return "День "+perk[1]+", "+perk[2]+". Уміння з книжок: «"+skill+"».";
  return "Day "+perk[1]+", "+perk[2]+". Skill learned from books: "+skill+".";
 }
 if(/^(На полу|Здесь|Опасность|Под потолком|Живые): /.test(s))return roomList(s,locale,i);
 if(s.startsWith("Выходы: ")||s.startsWith("Дверь "))return roomNavigation(s,locale,i);
 var nav=/^(До этой двери )?всего (\d+) (?:шаг|шага|шагов): (.+)\.$/i.exec(s);
 if(nav){
  var tail=nav[3], more=/, и дальше$/.test(tail);
  if(more)tail=tail.slice(0,-10);
  var segments=tail.split(", затем "), out=[];
  for(var k=0;k<segments.length;k++){
   var seg=/^(\d+) (?:шаг|шага|шагов) (.+)$/.exec(segments[k]);
   if(!seg||!routeDirections[seg[2]])return s;
   out.push(locale==="zh"?routeDirections[seg[2]][i]+steps(seg[1],locale):steps(seg[1],locale)+" "+routeDirections[seg[2]][i]);
  }
  var lead=nav[1]?["To this door: ","До цих дверей: ","到这扇门共 "]:["Total: ","Усього: ","共 "];
  return lead[i]+steps(nav[2],locale)+": "+out.join([", then ",", потім ","，然后"][i])+(more?[", and then continue",", далі йдіть за маршрутом","，再继续前进"][i]:"")+(locale==="zh"?"。":".");
 }
 var a=/^Здоровье (полное: )?(\d+) из (\d+)([.!]?)$/.exec(s);
 if(a){
  if(locale==="zh")return (a[1]?"生命值已满：":"生命值：")+a[2]+" / "+a[3]+(a[4]?"。":"");
  return (a[1]?["Health is full: ","Здоров’я повне: "][i]:["Health: ","Здоров’я: "][i])+a[2]+" "+["of","із"][i]+" "+a[3]+a[4];
 }
 var b=/^(\d+(?:[.,]\d+)?) процент(?:ов|а)?(, обычная)?$/.exec(s);
 if(b)return b[1]+"%"+(b[2]?[", standard rate",", звичайна швидкість","，正常速度"][i]:"");
 var location=/^([Уу])ровень (\d+), этаж (\d+)([.!]?)$/.exec(s);
 if(location)return (location[1]==="у"?["level ","рівень ","第 "][i]:["Level ","Рівень ","第 "][i])+location[2]+[", floor ",", поверх "," 级，第 "][i]+location[3]+(locale==="zh"?" 层":"")+location[4];
 var slot=/^(Слот) (\d+)([.!?]?)$/.exec(s);
 if(slot)return ["Save slot ","Слот збереження ","存档位 "][i]+slot[2]+slot[3];
 var d=/^(\d+) (?:шаг|шага|шагов)([.!]?)$/.exec(s);
 return d?steps(d[1],locale)+d[2]:s;
}
function clauses(s,lang){
 var p=s.split(/(: | — |, )/);
 for(var j=0;j<p.length;j+=2){
  var k=p[j],v=line(k);
  if(v===k)v=numeric(k,lang);
  p[j]=v;
 }
 return p.join("");
}
function localSentence(s,lang){
 var ws=/^(\s*)([\s\S]*?)(\s*)$/.exec(s);
 var k=ws[2],v=line(k);
 if(v===k)v=numeric(k,lang);
 if(v===k){
  v=k.replace(/«([^«»]{2,140})»/g,function(all,name){
   var read=line(name);return read===name?all:(lang==="uk"?"«"+read+"»":"“"+read+"”");
  });
  v=clauses(v,lang);
 }
 return ws[1]+v+ws[3];
}
function text(s){
 var lang=code();
 if(typeof s!=="string"||lang==="ru"||!s||!/[А-Яа-яЁё]/.test(s))return s;
 if(dict[s])return line(s);
 // Duplicate room signs in saved archive locations and hidden code notes.
 if(s.includes(" № ")){
  var sign=/^(.+) № (\d+)$/.exec(s);
  if(sign && dict[sign[1]])return line(sign[1])+(lang==="zh"?sign[2]+"号":(lang==="uk"?" номер ":" number ")+sign[2]);
 }
 // A numbered plaque can contain several sentences inside one pair of quotes.
 if(s.includes("Помещение ")){
  s=s.replace(/Табличка: «Помещение (\d+)\. ([^.«»]+)\. ([^«»]+)»\.?/g,function(all,n,name,warning){
   if(!dict[name]||!dict[warning]||!/[!?]$/.test(warning))return all;
   if(lang==="zh")return "铭牌：“"+n+"号房间。"+line(name)+"。"+line(warning)+"”";
   if(lang==="uk")return "Табличка: «Приміщення "+n+". "+line(name)+". "+line(warning)+"»";
   return "Plaque: “Room "+n+". "+line(name)+". "+line(warning)+"”";
  });
 }
 var num=numeric(s,lang);
 if(num!==s)return num;
 // Read whole authored phrases first, even when they contain punctuation.
 // Unmatched text falls back to smaller components; untouched parts retain
 // exact spacing, numbers and names. Game data and save records stay Russian.
 var chunks=s.match(/[^.!?…。！？\n]+(?:[.!?…。！？]+[»”"]?)?[^\S\n]*|[.!?…。！？\n]+/g);
 if(!chunks || chunks.join("")!==s)return localSentence(s,lang);
 var out="";
 for(var i=0;i<chunks.length;){
  var j=Math.min(chunks.length,i+8),prefix="", key="";
  for(;j>i;j--){
   prefix=chunks.slice(i,j).join("");key=prefix.trim();
   if(dict[key])break;
  }
  if(j>i){out+=localSentence(prefix,lang);i=j;}
  else out+=localSentence(chunks[i++],lang);
 }
 return out;
}
function speechCode(s){
 var key=String(s||"").trim().replace(/[.!?…。！？]$/,"");
 var label=names.indexOf(key);
 if(label>=0)return codes[label];
 var c=code();
 if((c==="en"||c==="zh")&&/[А-Яа-яЁё]{2}/.test(s)&&!/[一-鿿]/.test(s))return "ru";
 if(c==="uk"&&/[ъыэё]/i.test(s))return "ru";
 return c;
}
function apply(){
 document.documentElement.lang=tag(); document.title=text(L.TITLE);
 var pad=document.getElementById("pad");
 if(pad)pad.setAttribute("aria-label",L.desktop?text(L.TITLE):text("Игровое поле: жесты и клавиши"));
}
function choose(i,first){
 L.Speech.hush();
 if(L.okoVoice && L.okoVoice.stop)L.okoVoice.stop();
 L.settings.language=codes[i]; L.settings.languageChosen=1;
 preview=false; apply(); L.saveSettings();
 if(first)L.ui.mainMenu();
 else {L.ui.closeTop(true); L.ui.settings();}
}
function picker(first){
 if(first){preview=true;apply();L.ui.setScreen("menu");}
 L.ui.menu(first?prompt:"Языки",names.map(function(n,i){
  return {id:codes[i],label:n,lang:tags[i],fn:function(){choose(i,first);}};
 }),{root:!!first,focus:first?1:codes.indexOf(code()),noHint:!!first,
   intro:first?L.K("Swipe left or right, then double-tap to choose.","Use the up and down arrows, then press Enter."):""});
}
L.i18n={text:text,code:code,tag:tag,speechCode:speechCode,apply:apply,
 hasExact:function(s){return !!dict[s];},
 first:function(){return !L.settings.languageChosen;},prompt:prompt,picker:picker};
})(window.LAB);
