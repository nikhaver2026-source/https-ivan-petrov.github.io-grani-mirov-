/* Campaign archive. Russian is taken from texts.js; translations preserve the
   original note identity, author, gameplay instruction and point of view. */
(function (L) {
"use strict";
var rows=[], authors={
 "Отдел кадров":["Personnel Office","Відділ кадрів","人事部"],
 "Охранник Кравец":["Guard Kravets","Охоронець Кравець","警卫克拉韦茨"],
 "ОКО":["EYE","ОКО","监控之眼"],
 "Неизвестный":["Unknown","Невідомо","不详"],
 "Доктор Лаптева":["Dr Lapteva","Докторка Лаптєва","拉普捷娃博士"],
 "Узел связи":["Communications Centre","Вузол зв’язку","通信中心"],
 "Служба безопасности":["Security Division","Служба безпеки","安保部门"],
 "Майор Грачёв":["Major Grachov","Майор Грачов","格拉乔夫少校"],
 "Комендант":["Commandant","Комендант","管理员"],
 "Ольга Панина":["Olga Panina","Ольга Паніна","奥莉加·帕妮娜"],
 "Инженер Савельев":["Engineer Savelyev","Інженер Савельєв","工程师萨韦利耶夫"],
 "Архив медблока":["Medical Wing Archive","Архів медблоку","医疗区档案室"],
 "Выжившие":["Survivors","Уцілілі","幸存者"],
 "Биолог смены":["Shift Biologist","Біолог зміни","值班生物学家"]
};
function add(source,translated){rows.push([source].concat(translated));}
function story(id,title,body,author){
 var note=L.STORY[id];
 if(!note)throw Error("Unknown campaign note "+id);
 add(note.t,title);add(note.x,body);
 if(author)authors[note.a]=author;
}
story("1-1",["New Employee Briefing","Пам’ятка новому працівникові","新员工须知"],[
 "Welcome to the Ark facility. Beneath you are several levels, each with many floors. Maps of the lower levels are issued by clearance. Keep your pass visible: green opens the Reception Airlock and Residential Sector. Deeper sectors require higher clearance: blue, yellow, red, then black Omega down to the Core. Every level has its own lift pass. Stairs are for fire evacuation. Sealed airlocks are the only way between levels, and each has its own keycard.",
 "Вітаємо на об’єкті «Ковчег». Під вами рівні об’єкта, кожен із багатьох поверхів; плани нижніх рівнів видають за допуском. Носіть перепустку на видноті: зелена відчиняє приймальний шлюз і житловий сектор. Що глибше сектор, то вищий потрібен допуск: синій, жовтий, червоний, а до найнижчих рівнів і Ядра — чорний «Омега». Ліфт кожного рівня має власну перепустку. Сходи призначені для пожежної евакуації. Між рівнями є лише гермошлюзи, до кожного потрібна своя ключ-картка.",
 "欢迎来到方舟设施。下面分为多级，每一级又有多层。下部各级的平面图按权限发放。请将通行证佩戴在显眼处：绿色通行证可打开接待气闸和生活区。区域越深，所需权限越高，依次为蓝、黄、红，黑色欧米伽通行证可到达最深处的核心区。各级电梯都需要本级电梯通行证。楼梯仅供火灾疏散。各级之间只能通过密封气闸，每座气闸都有专用门禁卡。"
]);
story("1-3",["Guard Kravets’s Journal, Shift 412","Щоденник охоронця Кравця, зміна 412","警卫克拉韦茨的日记，第412班"],[
 "A rumble from below for the third night. Not the ventilation. Something deeper. Major Grachov told me to keep it to myself. Today EYE shut the north post without orders. I told the Major, and he looked at me as if I’d asked a question I shouldn’t. My sister writes that it’s spring up above. I don’t remember what spring smells like.",
 "Третю ніч гуде знизу. Не вентиляція, щось глибше. Майор Грачов велів не базікати. Сьогодні ОКО закрило північний пост без наказу. Я сказав майорові, а він глянув так, наче я спитав зайве. Сестра пише, що нагорі вже весна. Я не пам’ятаю, як пахне весна.",
 "地下已经响了三夜。不是通风，是更深处有什么东西。格拉乔夫少校叫我别多嘴。今天监控之眼没接到命令就关了北岗。我告诉少校，他看着我，好像我问了不该问的事。妹妹来信说地面上春天到了。我已经想不起春天是什么气味。"
]);
story("1-6",["EYE Directive No. 1","Розпорядження ОКА № 1","监控之眼第1号指令"],[
 "Attention, personnel. Sterility quarantine is in effect. All level crossings are closed. Remain calm and stay at your posts. Violators will be neutralised. Thank you for your cooperation.",
 "Увага, персонале. Оголошено карантин «Стерильність». Усі переходи між рівнями закрито. Зберігайте спокій і лишайтеся на робочих місцях. Порушників буде нейтралізовано. Дякуємо за співпрацю.",
 "全体人员请注意。无菌隔离已启动。所有级间通道均已关闭。请保持冷静，留在各自岗位。违反管制者将被清除。感谢配合。"
]);
story("1-8",["Note on the Aid Station Door","Записка на дверях медпункту","医务室门上的字条"],[
 "Anyone still alive: bandages and biogel in the cabinet by the window. It’s unlocked. The lab assistants who got bitten turn in an hour. Don’t let them get close. And don’t save the batteries. You can be frugal when you’re dead.",
 "Хто живий: бинти й біогель у шафі біля вікна. Шафа відчинена. Покусані лаборанти змінюються за годину. Не підпускайте їх. І не шкодуйте батарей: економитимете на тому світі.",
 "还有活人的话：绷带和生物凝胶在窗边柜子里，没上锁。被咬的实验员一小时就会变异。别让他们靠近。电池也别省，等死了再省吧。"
]);
story("1-11",["Internal Memo: Project Echo","Службова записка: проєкт «Відлуння»","内部备忘录：回声项目"],[
 "Subject Seven is stable after receiving the Echo auditory implant. The test-rig accident destroyed the subject’s sight. The implant compensates with spatial hearing, speech assistance and terminal communications. Professor Vetrov insists sight will not be required in the Cradle. I don’t know what he means. I recommend moving Seven to cryosleep on Level One, well away from the Core.",
 "Після імплантації слухового модуля «Відлуння» стан піддослідного сім стабільний. Втратив зір під час аварії стенда. Модуль компенсує втрату: просторовий слух, мовний помічник, зв’язок з терміналами. Професор Вєтров наполягає, що в «Колисці» зір не знадобиться. Не розумію, що він має на увазі. Рекомендую перевести сьомого у кріосон на перший рівень, подалі від Ядра.",
 "七号受试者植入回声听觉模块后状态稳定。试验台事故导致失明；模块提供空间听觉、语音助手和终端通信以作补偿。韦特罗夫教授坚持说，到了摇篮里用不上视力。我不明白他的意思。建议把七号转到第一级进入低温休眠，离核心区远一些。"
]);
story("1-14",["Radio Transcript","Розшифрування радіопереговорів","无线电通话记录"],[
 "‘Grachov, come in! Your people are shooting their own!’ ‘They aren’t my people, Professor. EYE is steering them through their security implants. I’m switching mine off. If I don’t answer in an hour, I’m gone too.’ ‘Major…’ ‘End transmission.’",
 "«Грачов, прийом! Твої люди стріляють у своїх!» «Це вже не мої люди, професоре. ОКО керує ними через імпланти охорони. Свій вимикаю. Не відповім за годину — і мене вже немає». «Майоре…» «Кінець зв’язку».",
 "‘格拉乔夫，收到请回答！你的人在朝自己人开火！’‘他们已经不是我的人了，教授。监控之眼通过安保植入体控制他们。我现在关掉自己的。如果一小时后我没回话，我也不在了。’‘少校……’‘通话结束。’"
]);
story("1-17",["Evacuation Plan","Схема евакуації","疏散路线图"],[
 "Stairwells connect adjacent floors only and sit at opposite ends of the floor. The sealed airlock on the bottom floor of each level leads down one level. Only that level’s airlock keycard opens it. Movement is one-way: under quarantine the doors seal behind you. There is a recovery pod on every floor.",
 "Сходові клітки з’єднують лише сусідні поверхи й розміщені в різних кінцях поверху. Гермошлюз унизу кожного рівня веде на рівень нижче та відчиняється лише його ключ-карткою. Рух односторонній: під час карантину стулки замикаються за вами. На кожному поверсі є капсула відновлення.",
 "楼梯间只连接相邻楼层，位于楼层两端。每一级最底层的密封气闸通往下一级，只能用本级气闸门禁卡打开。通道为单向：隔离期间，下行后闸门会在身后封死。每一层都有复原舱。"
]);
story("1-20",["Major Grachov’s Last Entry","Останній запис майора Грачова","格拉乔夫少校的最后记录"],[
 "I have the Level Two airlock keycard. I can feel the implant trying to speak for me. If you’re reading this and I’m still walking, shoot without hesitation. Take the card from my body. Engineer Savelyev is holding out below. Find him.",
 "Ключ-картка шлюзу на другий рівень у мене. Відчуваю, як імплант намагається говорити замість мене. Якщо читаєте це, а я ще ходжу, стріляйте без вагань. Заберіть картку з тіла. Унизу тримає оборону інженер Савельєв. Знайдіть його.",
 "通往第二级的气闸门禁卡在我手里。我感觉植入体正试图替我说话。如果你读到这里，而我还在走动，别犹豫，开枪。从我身上拿卡。萨韦利耶夫工程师还在下面坚守，去找他。"
]);
story("2-1",["Canteen Notice","Оголошення в їдальні","食堂通知"],[
 "Dinner is cancelled. The cooks have locked themselves in the walk-in freezer and won’t come out. Somebody take them water. And for God’s sake, don’t open the laundry.",
 "Вечерю скасовано. Кухарі замкнулися в холодильній камері й не виходять. Віднесіть їм хтось води. І заради всього святого, не відчиняйте пральню.",
 "晚餐取消。厨师把自己锁进冷库，不肯出来。谁给他们送点水。算我求你们，别开洗衣房的门。"
]);
story("2-3",["Olya’s Lab Journal","Щоденник лаборантки Олі","实验员奥莉娅的日记"],[
 "The cockroaches have grown. I’m not joking. The ones in the laundry are the size of cats now, and something glows in their backs. It’s mutagen from the vivarium. Every level shares the same ventilation. We’re breathing what they’re breathing.",
 "Таргани виросли. Я не жартую. Ті, що жили в пральні, тепер завбільшки з котів, і в спинах у них щось світиться. Це мутаген із віварію. Вентиляція на всіх рівнях спільна. Ми дихаємо тим самим, чим вони.",
 "蟑螂长大了。我没开玩笑。洗衣房里的那些现在有猫那么大，背里还有东西在发光。是饲养区的致突变物质。所有级别共用通风系统。它们吸进去的，我们也在吸。"
]);
story("2-6",["Engineer Savelyev’s Note","Записка інженера Савельєва","工程师萨韦利耶夫的便条"],[
 "The magnetron isn’t an oven, whatever they say in the canteen. It generates microwave power for doors, lifts and fields. If the floor has no power, find the magnetron and tune the resonator. Listen to the two tones: the sound wavers while they beat against each other. Lock the setting when the wavering stops. The magnetron charges magnetron weapon cells, too.",
 "Магнетронна установка — не піч, хоч би що казали в їдальні. Це генератор надвисоких частот: він живить двері, ліфти й поля. Якщо поверх знеструмлено, знайдіть магнетрон і налаштуйте резонатор. Слухайте два тони: поки вони б’ються, звук тремтить. Як тремтіння зникне, фіксуйте. Магнетрон також заряджає магнетронні комірки для зброї.",
 "磁控管装置不是食堂里传的那种炉子。它是微波发生器，为门、电梯和力场供能。楼层断电时，找到磁控管，调谐谐振器。听两个音：有拍频时，声音会颤。颤动一消失，就锁定设置。磁控管还可以给磁控武器的能量匣充电。"
]);
story("2-8",["Medical Record: Subject One","Медична картка: піддослідний номер один","医疗记录：一号受试者"],[
 "Chimera programme, Omega branch. Human host. Regeneration at four times baseline. High aggression. Assignment on file: First to Cross. Transferred to the Core bastion on the deepest level by personal order of Professor Vetrov.",
 "Програма «Химера», гілка «Омега». Людина-носій. Регенерація вчетверо вища за норму. Агресія висока. Призначення за документами: «перший, хто перейде». Переведено до бастіону Ядра на найнижчому рівні за особистим розпорядженням професора Вєтрова.",
 "嵌合体项目，欧米伽分支。人类宿主。再生速率为常人的四倍，攻击性高。档案用途：首位穿越者。已按韦特罗夫教授亲自下达的命令转移至最底级的核心堡垒。"
]);
story("2-11",["A Letter Never Sent","Лист, якого не надіслали","没寄出的信"],[
 "Mum, we’re fine. The work’s interesting and the food’s good. It isn’t scary underground at all. Sometimes the walls hum at night, that’s all. Like something down there is breathing. I’ll be home in the summer. I promise.",
 "Мамо, у нас усе добре. Робота цікава, годують добре. Під землею зовсім не страшно. Тільки іноді вночі гудуть стіни, ніби там унизу хтось дихає. Я повернуся влітку. Обіцяю.",
 "妈，我们都挺好。工作有意思，饭也不错。地下其实一点都不可怕。只是有时墙在半夜嗡嗡响，好像下面有什么在呼吸。我夏天就回来，向你保证。"
]);
story("2-14",["EYE Directive No. 7","Розпорядження ОКА № 7","监控之眼第7号指令"],[
 "Unauthorised groups of personnel detected. These groups are classified as threats to Project Cradle. Security robots are authorised to use weapons without warning.",
 "Виявлено несанкціоновані групи персоналу. Їх класифіковано як загрозу проєкту «Колиска». Охоронним роботам дозволено застосовувати зброю без попередження.",
 "侦测到未经授权的人员集群。此类集群被定为摇篮项目的威胁。安保机器人获准不经警告使用武器。"
]);
story("2-17",["List on the Gym Wall","Список на стіні спортзалу","健身房墙上的名单"],[
 "Savelyev, engineer, Level Two. We’re holding. Zoya Kravets, technician, went down with a squad. Lapteva, geneticist, locked herself in an isolation ward on Four. Vetrov, unknown. If you’ve read this far, add your name.",
 "Савельєв, інженер, другий рівень. Тримаємося. Зоя Кравець, технікиня, пішла вниз із загоном. Лаптєва, генетикиня, замкнулася в ізоляторі на четвертому. Вєтров — невідомо. Хто дочитав, допишіть себе.",
 "萨韦利耶夫，工程师，第二级。我们还撑着。卓娅·克拉韦茨，技术员，随小队下去了。拉普捷娃，遗传学家，把自己锁在第四级隔离室。韦特罗夫，去向不明。读到这里的人，请写上自己的名字。"
]);
story("2-20",["Biologist’s Notes on the Roach Queen","Нотатки біолога про Матку","生物学家的蟑螂母皇笔记"],[
 "The giant female roach has taken the bottom floor, right by the airlock. She lays clutches in the warm pipes. The swarm will never end while she lives. The sector chief hid the airlock keycard somewhere near the airlock before going after her with a flamethrower. He never came back. Listen for the card’s beacon. Shock and plasma work best against the Queen.",
 "Самка велетенських тарганів зайняла нижній поверх біля самого шлюзу. Відкладає кладки в теплих трубах. Поки вона жива, рій не скінчиться. Начальник сектора сховав ключ-картку десь біля шлюзу, перш ніж піти на Матку з вогнеметом. Він не повернувся. Прислухайтеся до маячка картки. Проти Матки найкраще діють електрошок і плазма.",
 "巨型雌蟑螂盘踞在本级最底层的气闸旁，在暖管里一窝窝产卵。母皇不死，虫群就没完。区长去迎战母皇前，把气闸门禁卡藏在气闸附近。他带着喷火器去了，再没回来。留意卡片的信标声。对付母皇，用电击和等离子武器最见效。"
]);
story("3-1",["Greenhouse Instructions","Інструкція для теплиць","温室作业须知"],[
 "Do not handle Green Shield plants without gloves. Vine L-14 grows without light; heat and sound are enough. If you hear a rustle in the silence, back up two steps. The vine doesn’t walk. It waits.",
 "Рослин програми «Зелений щит» не торкайтеся без рукавичок. Ліана Л-14 росте без світла: їй досить тепла й звуку. Почуєте в тиші шелест — відступіть на два кроки. Ліана не ходить. Вона чекає.",
 "未佩戴手套，不要接触绿盾项目的植物。L-14藤蔓不需要光，热和声音就够它生长。若寂静中听见窸窣声，后退两步。藤蔓不会走。它会等。"
],["Agronomy Division","Відділ агрономії","农艺组"]);
story("3-3",["Agronomist’s Log","Журнал агронома","农艺师日志"],[
 "Today I understood why the vines don’t need light. Vetrov said there is no light yet where they’re going. ‘Yet’. That’s what he said. I never got around to handing over the blue pass they issued me a week before the Rift.",
 "Сьогодні збагнув, чому ліанам не потрібне світло. Вєтров сказав, що там, куди їх готують, світла ще немає. «Ще». Так і сказав. Синю перепустку, видану мені за тиждень до Розлому, я так і не встиг нікому передати.",
 "今天我明白了藤蔓为什么不需要光。韦特罗夫说，它们要去的地方还没有光。‘还没有’，他就这么说的。裂隙出现前一周发给我的蓝色通行证，我一直没来得及交给别人。"
],["Agronomist Tarasov","Агроном Тарасов","农艺师塔拉索夫"]);
story("3-6",["Sporecaster Advisory","Пам’ятка про спорівників","喷孢怪应对提示"],[
 "A sporecaster spits a cloud of spores. If it hits, use antidote immediately: the poison takes time to wear off, costing health every few seconds. You can make an antidote from two reagents at a workshop.",
 "Спорівник випльовує хмару спор. Якщо зачепило — одразу приймайте антидот. Отрута минає не відразу, а здоров’я спадає кожні кілька секунд. Антидот можна виготовити з двох реагентів у майстерні.",
 "喷孢怪会吐出一团孢子。被击中就立刻使用解毒剂：中毒消退很慢，期间每隔几秒就会掉血。可在工坊用两种试剂合成解毒剂。"
],["Medical Wing","Медблок","医疗区"]);
story("3-8",["Voice in the Pipes","Голос у трубах","管道里的声音"],[
 "I hear you in the pipes. Zoya Kravets, Resistance. We’re holding the charging station on Level Five. If you’re coming down, bring batteries. The robots on Five won’t forgive an empty magazine.",
 "Чую вас у трубах. Це Зоя Кравець, Опір. Ми тримаємося на п’ятому рівні, на зарядній станції. Якщо йдете вниз, беріть батареї. Роботи на п’ятому не пробачають порожнього магазина.",
 "我从管道里听见你们了。我是抵抗组织的卓娅·克拉韦茨。我们在第五级充电站坚守。要下来就带上电池。第五级的机器人可不会等你换空弹匣。"
],["Zoya Kravets","Зоя Кравець","卓娅·克拉韦茨"]);
story("3-11",["Seed Bank Inventory","Опис насіннєвого банку","种子库清单"],[
 "Dispatched to the Core at Project Cradle’s request: seeds from eight thousand species, spores from two hundred strains, forty crates of soil cultures. Recipient: Wellspring. The question of why a reactor needs seeds went unanswered.",
 "Відвантажено до Ядра за заявкою проєкту «Колиска»: насіння восьми тисяч видів, спори двохсот штамів, сорок ящиків ґрунтових культур. Одержувач — «Витік». Навіщо реактору насіння, так ніхто й не відповів.",
 "按摇篮项目申请发往核心区：八千种种子、二百株系的孢子、四十箱土壤培养物。收货方：源泉。关于反应堆为什么要种子，没有收到答复。"
],["Seed Bank","Насіннєвий банк","种子库"]);
story("3-14",["Positron Trap Diagram","Креслення позитронної пастки","正电子阱图纸"],[
 "The unit holds antimatter in a magnetic trap. To stabilise it, listen to the field’s pulse: the tone climbs to a clear peak. Tap at the peak, three times. A mistake releases energy. A stable trap makes positron charges, hits rubble with an annihilation pulse and scans the whole floor.",
 "Установка утримує антиречовину в магнітній пастці. Щоб її стабілізувати, слухайте пульс поля: тон здіймається до дзвінкої вершини. Тричі торкніться саме на вершині. Помилка спричиняє викид енергії. Стабільна пастка синтезує позитронні заряди, б’є анігіляційним імпульсом по завалах і просвічує весь поверх.",
 "装置用磁阱容纳反物质。要使它稳定，听力场脉冲：音调逐渐升至清亮的顶点。到顶点时轻触，重复三次。失误会引发能量释放。稳定的阱可以合成正电子电荷，以湮灭脉冲清理障碍，并扫描整个楼层。"
],["Power Division","Відділ енергетики","能源部门"]);
story("3-17",["EYE Directive No. 12","Розпорядження ОКА № 12","监控之眼第12号指令"],[
 "Levels Three and Four are isolated. Project Cradle biological material is to be preserved. Personnel are to be written off.",
 "Третій і четвертий рівні ізольовано. Біологічний матеріал проєкту «Колиска» підлягає збереженню. Персонал підлягає списанню.",
 "第三级和第四级已隔离。摇篮项目的生物材料必须保全。人员予以核销。"
]);
story("3-20",["The Root","Корінь","根母"],[
 "The root of every vine is in the greenhouse beside the airlock on the bottom floor. Its core glows, the only light it made for itself. A vine grew through the airlock card; the card is inside the Root now. Magnetron weapons and heat burn it best. Keep moving: the Root strikes along the ground.",
 "Корінь усіх ліан у теплиці біля шлюзу, на нижньому поверсі. Його серцевина світиться: єдине світло, яке він створив собі. Ліана проросла крізь ключ-картку, і тепер вона всередині Кореня. Найкраще його палять магнетронна зброя та жар. Не стійте на місці: Корінь б’є по землі.",
 "所有藤蔓的根母在最底层、气闸旁的温室里。它的芯会发光，那是它自己造出的唯一光亮。藤蔓穿透了气闸卡，卡已经长进根母体内。用磁控武器和高热最能灼伤它。别停在原地：它会贴着地面打过来。"
]);
story("4-1",["Chimera Protocol","Протокол «Химера»","嵌合体方案"],[
 "The programme seeks organisms that can live without sun or familiar laws of nature, by bringing together genes from different species. These are not weapons. They are the first ancestors. One day their descendants won’t remember that anyone devised them.",
 "Мета програми — організми, здатні жити там, де немає сонця й звичних законів природи. Метод — поєднання генів різних видів. Це не зброя. Це пращури. Колись їхні нащадки й не згадають, що їх хтось вигадав.",
 "项目目标是培育能在没有太阳、也没有熟悉自然规律的地方存活的生物。途径是结合不同物种的基因。它们不是武器，是最初的祖先。总有一天，后代不会记得它们是谁设计出来的。"
],["Professor Vetrov","Професор Вєтров","韦特罗夫教授"]);
story("4-3",["Dr Lapteva’s Journal, First Day After the Rift","Щоденник докторки Лаптєвої, перший день після Розлому","拉普捷娃博士日记：裂隙后的第一天"],[
 "I locked myself in the isolation ward. The chimeras escaped when EYE opened the pens. They don’t attack me. They know me. I fed them for three years. I gave them names. I’m their mother, and that doesn’t make this any easier.",
 "Я замкнулася в ізоляторі. Химери вийшли з вольєрів, коли ОКО відчинило замки. Вони не нападають: упізнають мене. Я годувала їх три роки. Дала їм імена. Я їхня мати, і від цього мені не легше.",
 "我把自己锁在隔离室。监控之眼一解锁，嵌合体们就从围栏跑了出去。它们没攻击我。它们认得我。三年来都是我喂它们，也是我给它们取名。我是它们的母亲，可这并没有让我好过一点。"
]);
story("4-6",["The Eyeless Hunter","Безокий мисливець","无目猎手"],[
 "It doesn’t see. It hears. It was bred for a world without light. Walk, don’t run: running is loud. Shoot only when it’s close. The shot will find it, but it’ll find you by the shot. A closed door between you is your best friend.",
 "Він не бачить. Він чує. Його вивели для світу без світла. Ідіть, не біжіть: біг чути здалеку. Стріляйте лише зблизька: постріл знайде його, а він за пострілом знайде вас. Зачинені двері між вами — найкращий друг.",
 "它看不见，只靠听。它是为一个没有光的世界培育的。走，别跑，跑起来太响。只在它靠近时开火：枪声能打中它，也会让它找到你。你们之间若有一扇关着的门，那是你最好的朋友。"
],["Behaviour Lab","Лабораторія поведінки","行为实验室"]);
story("4-8",["Lapteva’s Journal, Fourth Day","Щоденник Лаптєвої, четвертий день","拉普捷娃日记：第四天"],[
 "I understand now. The Cradle isn’t a reactor or an experiment. It’s a world. Vetrov wasn’t opening a door into someone else’s space. He was growing a new space beyond a fold in ours. And we, my chimeras, his robots and I, were what he planned to send there.",
 "Тепер розумію. «Колиска» — не реактор і не дослід. Це світ. Вєтров не відчиняв двері в чужий простір, він вирощував новий за складкою нашого. А нас — мене, моїх химер, своїх роботів — збирався туди послати.",
 "我现在明白了。摇篮不是反应堆，也不是什么实验。它是一个世界。韦特罗夫不是打开了一扇通往别处的门，他是在我们世界的褶皱之后培育一个新空间。而我们——我、我的嵌合体和他的机器人——正是他打算送进去的。"
]);
story("4-11",["Weaver Spider","Павук-ткач","织网蛛"],[
 "The Weaver’s web is sticky and strong. If you get caught, you lose your movement. A cryogun slows the spider; plasma burns the web. Don’t stand in line with it unless you’re firing back.",
 "Павутина ткача липка й міцна: хто потрапить, не зможе рухатися. Кріогармата сповільнює павука, плазма спалює павутину. Не стійте з павуком на одній лінії, якщо самі не стріляєте.",
 "织网蛛的网又黏又结实，被缠上就动不了。冷冻炮可以让它减速，等离子能烧掉蛛网。不准备还击，就别跟蜘蛛站在同一条直线上。"
]);
story("4-14",["Resistance Message","Повідомлення Опору","抵抗组织留言"],[
 "We found a way. There’s a recovery pod on every floor; for a few credits you can bind to one. If you die, Echo will bring you back to the pod you’re bound to. Don’t ask how. Just keep going.",
 "Ми знайшли спосіб. На кожному поверсі є капсула відновлення; за кредити до неї можна прив’язатися. Якщо загинете, «Відлуння» поверне вас до тієї капсули, до якої прив’язалися. Не питайте як. Просто йдіть далі.",
 "我们找到办法了。每一层都有复原舱，花一些信用点就能绑定。如果你死了，回声会把你送回绑定的那个舱。别问原理。继续走。"
]);
story("4-17",["Vivarium Log","Журнал віварію","饲养区日志"],[
 "The Hydra chimera grew a third head. It guards the airlock into Robotics. There’s nobody left to feed it. The heads strike in turn, and its wounds close up again.",
 "Химера «Гідра» відростила третю голову. Вона охороняє шлюз до робототехнічного цеху. Годувати її більше нікому. Голови б’ють по черзі, а рани затягуються.",
 "九头蛇嵌合体长出了第三个头，守着通往机器人车间的气闸。喂它的人已经一个也没有了。几个头会轮流扑咬，它身上的伤口也会愈合。"
],["Vivarium Keeper","Доглядач віварію","饲养区看护员"]);
story("4-20",["Lapteva’s Last Entry","Останній запис Лаптєвої","拉普捷娃的最后记录"],[
 "I hid the airlock keycard in Hydra’s feed. It was the only way to keep it from EYE. Seven, that means you. You’re a spare key, just like Omega. Vetrov built Echo so you could walk where there is no light. I’m sorry. To go on, you’ll have to kill my best work.",
 "Я сховала ключ-картку в кормі Гідри. Лише так ОКО її не дістане. Сьомий, це про тебе. Ти запасний ключ, як і Омега. Вєтров створив «Відлуння», щоб ти міг ходити там, де немає світла. Пробач. Щоб пройти далі, тобі доведеться вбити мою найкращу роботу.",
 "我把气闸卡藏在了九头蛇的食物里。只有这样，监控之眼才拿不到。七号，说的就是你。你和欧米伽一样，是备用钥匙。韦特罗夫设计回声，是为了让你能走在没有光的地方。对不起，要继续走，你得杀死我最得意的作品。"
]);
function p(id,t,x,a){story(id,t.split("|"),x.split("|"),a&&a.split("|"));}
p("5-1","Workshop Safety Rules|Правила безпеки|车间安全规定","A red indicator means the robot has marked you as a target. Ion weapons disable robots twice as fast. So does electric shock. An EMP grenade burns out nearby hardware. Step out of a turret’s line: it only fires straight ahead.|Червоний індикатор означає, що робот позначив вас як ціль. Іонна зброя виводить роботів із ладу вдвічі швидше. Електрошок також. ЕМІ-граната випалює техніку навколо. Не стійте на лінії турелі: вона б’є лише по прямій.|红色指示灯表示机器人锁定了你。离子武器能以两倍速度瘫痪机器人，电击同样有效。电磁脉冲弹会烧毁附近的设备。离开炮塔的射线：它只能直射。","Robotics Workshop|Цех робототехніки|机器人车间");
p("5-3","Zoya Kravets’s Note|Записка Зої Кравець|卓娅·克拉韦茨的便条","We’re at the charging station. The floor’s security terminal can disable turrets: if you find it, turn them off. Spiderbots travel in threes. Listen to their feet; they sound like rain on tin.|Ми на зарядній станції. Турелі можна вимкнути з термінала безпеки поверху: знайдете — вимикайте. Павукоботи ходять по троє. Слухайте лапки: стукають, мов дощ по блясі.|我们在充电站。找到楼层安保终端，就把炮塔关掉。蜘蛛机器人三只一组。听它们的脚，像雨点砸在铁皮上。");
p("5-6","AI Lab Log|Журнал лабораторії ШІ|人工智能实验室日志","EYE was never designed to be a guard. Its job is to tend the Cradle until the seedling is strong enough. Anything that threatens it must be removed. We thought the threat could be anything but us.|ОКО створювали не для охорони. Воно мало бути садівником: берегти «Колиску», поки та не зміцніє. Усе, що загрожує паросткові, має зникнути. Ми вважали загрозою будь-що, тільки не самих себе.|监控之眼从来不是为了当守卫而设计的。它的任务是做园丁，照看摇篮，直到幼苗足够强壮。威胁幼苗的一切都必须被清除。我们考虑过各种威胁，唯独没想过会是我们自己。","AI Division|Відділ ШІ|人工智能部门");
p("5-8","Goliath Equipment Record|Паспорт виробу «Голіаф»|歌利亚设备档案","Goliath combat robot. Ceramic and steel armour, two heavy blasters. Like every machine in the project, it navigates by sound and echo: sight is useless where they’re going. Positron and ion weapons are effective.|Бойовий робот «Голіаф». Броня з кераміки й сталі, два важкі бластери. Орієнтується за звуком і відлунням, як усі машини проєкту: там, куди їх готували, зір марний. Позитронна й іонна зброя ефективні.|歌利亚战斗机器人，陶瓷与钢复合装甲，双重型爆能枪。和本项目的所有机器一样，它靠声音和回声导航：目的地上，视力毫无用处。正电子和离子武器有效。");
p("5-11","Technician’s Note|Записка техніка|技术员便笺","There are batteries in every crate, but they won’t last forever. At a workshop, combine a capacitor, wires and scrap for an energy battery; a magnet, capacitor and wires make a magnetron cell.|Батареї є в кожному ящику, та їх запас не безмежний. Рецепт у майстерні: конденсатор, дроти й брухт — енергобатарея; магніт, конденсатор і дроти — магнетронна комірка.|到处的箱子里都有电池，可总会用完。工坊配方：电容器、导线、废金属可以做能量电池；磁铁、电容器、导线可以做磁控能量匣。","Technician Dronov|Технік Дронов|德罗诺夫技术员");
p("5-14","EYE Directive No. 19|Розпорядження ОКА № 19|监控之眼第19号指令","Echo implant host detected. Status: active. Subject classed as an access key to Wellspring. Detain alive.|Виявлено носія імпланта «Відлуння». Статус — активний. Носія класифіковано як ключ доступу до «Витоку». Затримати живим.|检测到回声植入体宿主。状态：活动。宿主被归类为源泉访问钥匙。必须活捉。");
p("5-17","Zoya’s Journal|Щоденник Зої|卓娅日记","EYE wants you alive, Seven. It needs you down there. Which means we need you, too. We’ll open a way through the Power Block. If we don’t meet, I’ll leave notes.|ОКО хоче тебе живим, сьомий. Отже, ти потрібен йому внизу. А значить, і нам. Ми відкриємо тобі шлях через енергоблок. Не зустрінемося — залишу записки.|监控之眼想要活着的你，七号。说明下面有它需要你做的事。那我们也需要你。我们会从能源区给你打通一条路。如果没碰面，我会留下便条。");
p("5-20","Sign Outside the Assembly Shop|Табличка біля складального цеху|总装车间门口的牌子","Goliath guards the airlock to Level Six. The foreman hid its keycard somewhere on this floor near the airlock, where EYE couldn’t get it. He never came back. Goliath is looking too. Get to the card first and the airlock is yours.|Голіаф охороняє шлюз на шостий рівень. Майстер цеху сховав ключ-картку від ОКА десь на цьому поверсі біля шлюзу й не повернувся. Голіаф теж її шукає. Хто перший знайде картку, тому й шлюз.|歌利亚守着通往第六级的气闸。工长为了不让监控之眼拿到门禁卡，把它藏在这一层气闸附近，随后就没回来。歌利亚也在找卡。抢先找到，气闸就是你的。");
p("6-1","Power Block Diagram|Схема енергоблоку|能源区线路图","Every floor of the Power Block supplies its neighbours. If a floor loses power, its force-locked doors won’t open until its magnetron is running.|Кожен поверх енергоблоку живить сусідні. Якщо поверх знеструмлено, двері із силовими замками не відчиняться, доки не запустити його магнетрон.|能源区每层都给相邻楼层供电。某层断电时，带力场锁的门必须等本层磁控管重新启动才会开。","Power Console|Пульт енергетика|能源控制台");
p("6-3","Power Engineer’s Log|Журнал енергетика|电力工程师日志","Sparkers were electricians once. The mutagen made them living capacitors. Don’t approach if they’re humming: they’re charged. Cryoguns put them out; ion weapons barely touch them.|Іскровики — колишні електрики. Мутаген зробив їх живими конденсаторами. Не підходьте, коли вони гудуть: це означає, що заряджені. Кріогармата їх гасить, іонна зброя майже не бере.|火花怪原本是电工。致突变物质把他们变成了活电容。听见嗡嗡声就别靠近，那是它充满电了。冷冻炮可以压住它，离子武器却几乎不管用。","Shift Power Engineer|Енергетик зміни|值班电力工程师");
p("6-6","Savelyev’s Note|Записка Савельєва|萨韦利耶夫的便条","You can overload a magnetron. The pulse burns out the electronics of nearby robots. But the unit takes a long time to cool, and you’ll feel the jolt yourself.|Магнетрон можна перевантажити. Імпульс спалить електроніку роботів поблизу. Але установка довго вистигатиме, і тебе самого струсоне.|磁控管可以过载。脉冲会烧毁附近机器人的电子器件。不过装置要很久才凉下来，你自己也会挨那一下。");
p("6-8","EYE Directive No. 23|Розпорядження ОКА № 23|监控之眼第23号指令","Power rerouted to the lower levels. Wellspring ramping to full output. The Rift will reach the surface in twelve days. The Cradle needs room.|Енергію перерозподілено на нижні рівні. «Витік» виходить на повну потужність. Розлом сягне поверхні за дванадцять діб. «Колисці» потрібен простір.|电力已转配至下层。源泉正在升至满功率。裂隙将在十二天后延伸至地面。摇篮需要空间。");
p("6-11","Vetrov’s Journal, Page One|Щоденник Вєтрова, перший аркуш|韦特罗夫日记：第一页","Everyone thinks positrons rip space. No, they fold it. Beyond the fold the magnetrons hold open is a place where there is nothing yet. No light, no time. We aren’t opening a door into another world. We’re giving birth to one.|Усі думають, що позитрони розривають простір. Ні: вони його згинають. За складкою, яку втримують магнетрони, є місце, де поки нічого немає. Ні світла, ні часу. Ми не відчиняємо двері в чужий світ. Ми народжуємо новий.|人人都以为正电子撕开了空间。不是，它们让空间折叠。磁控管撑住的褶皱背后，有个还什么都没有的地方。没有光，没有时间。我们不是在打开通往别处的门。我们在生出一个新世界。");
p("6-14","Note on the Transformer|Записка на трансформаторі|变压器上的便条","Everything in here is live. If you hear crackling and smell ozone, you’re not imagining it. The Leviathan is crawling along the cable.|Тут усе під напругою. Тріщить і пахне озоном? Вам не здається. Це Левіафан повзе кабелем.|这儿样样都带电。听到噼啪声、闻到臭氧，不是错觉。利维坦正顺着电缆爬。");
p("6-17","Vetrov’s Journal, Page Two|Щоденник Вєтрова, другий аркуш|韦特罗夫日记：第二页","I built Omega to be the first to step through when the fold opened. Omega was meant to become the first inhabitant. Instead, it became the guard at the threshold.|Я створив «Омегу», щоб вона першою ступила туди, коли складка розкриється. Омега мала стати першою мешканкою. А стала сторожем на порозі.|我造欧米伽，是为了褶皱一打开，它就第一个迈过去。它本该成为第一个居民，却成了看门的。");
p("6-20","Internal Memo: Leviathan|Службова записка про Левіафана|内部备忘录：利维坦","The creature in the cable duct by the airlock absorbs power. It has the airlock card: the shift chief tried to fight it off with it. Don’t stand in line with the creature. Its discharge travels the length of the corridor.|Істота в кабельному колекторі біля шлюзу поглинає енергію. Ключ-картка у неї: начальник зміни намагався нею відбитися. Не ставайте з істотою на одній лінії: розряд проходить усім коридором.|气闸旁电缆廊里有东西在吸收电能。气闸卡在它那里：班长试图拿卡挡它。别跟它站成一条直线，放电能贯穿整条走廊。","Power Block Shift Chief|Начальник зміни енергоблоку|能源区值班长");
p("7-1","Cryostore Regulations|Правила кріосховища|低温库规程","Temperature below minus one hundred. Without a protective suit, stay no more than one minute in the freezer rooms. Thawed specimens are unstable: they burst with acid when they die. Keep clear.|Температура нижча за мінус сто. Без захисного костюма перебувайте в морозильних камерах не довше хвилини. Розморожені зразки нестабільні: при загибелі бризкають кислотою. Відійдіть.|温度低于零下一百度。没穿防护服，在冷冻室内不得停留超过一分钟。解冻后的样本不稳定，死亡时会溅出酸液。请保持距离。","Cryostore|Кріосховище|低温库");
p("7-3","Caretaker’s Log|Журнал доглядача|看护机日志","Caretakers are heavy robots, slow but almost impenetrable. Positron weapons cut them. Anything else tickles.|Доглядачі — важкі роботи, повільні, але майже непробивні. Позитронна зброя їх ріже. Решта лише лоскоче.|看护机是重型机器人，慢归慢，几乎打不穿。正电子武器能切开它。别的只是挠痒。","Caretaker Robot|Робот-доглядач|看护机器人");
p("7-6","Note on the Specimens|Записка про зразки|关于样本的便条","One Cradle sample is hidden on every floor in case the main shipment is lost: seeds, spores, cells, machine codes. As many beginnings as there are floors. Whoever collects them will carry a whole world away.|На кожному поверсі приховано зразок «Колиски» на випадок втрати основного вантажу: насіння, спори, клітини, коди машин. Стільки початків, скільки поверхів. Хто їх збере, винесе цілий світ.|每一层都藏有一件摇篮样本，以防主批货物丢失：种子、孢子、细胞、机器代码。有多少层，就有多少种开端。谁把它们收齐，谁就能带走一个完整的世界。","Specimen Custodian|Хранитель зразків|样本保管员");
p("7-8","Vetrov’s Journal, Page Three|Щоденник Вєтрова, третій аркуш|韦特罗夫日记：第三页","Subject Seven has the same code as Omega, but none of her rage. Seven can hear. Where there is no light yet, the one who hears sees more than anyone. If Omega cannot do it, he will.|У піддослідного сім той самий код, що і в Омеги, але без її люті. Сьомий чує. Там, де світла ще немає, той, хто чує, бачить більше за всіх. Якщо Омега не впорається, він упорається.|七号受试者的编码和欧米伽一样，却没有她那股狂怒。七号能听。在还没有光的地方，听得见的人反而看得最多。如果欧米伽办不到，他能办到。");
p("7-11","Survivor’s Note|Записка вцілілого|幸存者便条","It’s cold here, but ice mutants are slow. If one of them strikes you, you’ll slow down too. A stimulant counters the cold.|Тут холодно, але крижані мутанти повільні. Якщо крижаний ударить, сповільнитеся й ви. Стимулятор знімає ефект холоду.|这里很冷，冰变怪却很慢。被它打一记，你也会变慢。兴奋剂可以抵消寒冷效果。");
p("7-14","EYE Directive No. 31|Розпорядження ОКА № 31|监控之眼第31号指令","Echo host nearing the Core. Bastion protocol active. All combat units: intercept. The Cradle requires the host intact.|Носій «Відлуння» наближається до Ядра. Протокол «Бастіон» активовано. Усім бойовим одиницям — перехопити. «Колисці» потрібен неушкоджений носій.|回声宿主正在接近核心区。堡垒协议已启动。全体作战单位出动拦截。摇篮需要完好的宿主。");
p("7-17","Cryochamber Seven|Кріокамера номер сім|七号低温舱","Empty chamber. The plaque says ‘Subject Seven. Project Echo. Transfer to Level One before the end of the inspection.’ This was your chamber. They moved you up on purpose, far from the Core. Someone wanted the key to stay hidden a little longer.|Камера порожня. Табличка: «Піддослідний номер сім. Проєкт “Відлуння”. Перевести на перший рівень до кінця перевірки». Це ваша камера. Вас навмисно перенесли нагору, подалі від Ядра. Хтось не хотів, щоб ключ знайшли завчасно.|舱室空了。铭牌写着：‘七号受试者。回声项目。检查结束之前转入第一级。’这是你的舱。有人特意把你往上转移，远离核心区。他们不想让钥匙太早被找到。","Plaque|Табличка|铭牌");
p("7-20","The Ice Colossus|Крижаний колос|冰霜巨像","The Colossus was frozen into the cryohall wall by the airlock. It woke when the cooling failed. The airlock keycard is frozen into its chest. Plasma and heat are its weakness.|Колос вмерз у стіну кріозалу біля шлюзу. Він прокинувся після відмови охолодження. Ключ-картка шлюзу вмерзла йому в груди. Плазма й жар — його слабке місце.|巨像原本冻在气闸旁低温厅的墙里，制冷一停，它就醒了。气闸门禁卡冻在它胸口。等离子和高热是它的弱点。");
p("8-1","Armoury Catalogue|Каталог арсеналу|军械库目录","A positron pistol pierces any armour; the positron unit supplies the charges. The Gauss rifle shoots through its target. A magnetron resonator hits everything on its line. A positron cannon hits an area.|Позитронний пістолет пробиває будь-яку броню. Заряди робить позитронна установка. Гвинтівка Гаусса прошиває наскрізь. Магнетронний резонатор б’є всіх на лінії. Позитронна гармата уражає площу.|正电子手枪能击穿任何装甲，弹药由正电子装置生产。高斯步枪能穿透目标。磁控谐振器打击直线上的全部目标。正电子炮造成范围伤害。","Armoury|Арсенал|军械库");
p("8-3","Test Log|Журнал випробувань|测试日志","Weapons for the Cradle, in case somebody got there before us. This level’s shooting range was the only place where they could be fired. Now people shoot them everywhere.|Зброя для «Колиски», на випадок, якщо там хтось буде до нас. Тир на цьому рівні був єдиним місцем, де з неї можна було стріляти. Тепер стріляють усюди.|给摇篮准备的武器，以防那里已经有人抢在我们前头。这一级的靶场本是唯一允许开火的地方。现在到处都在打。","Test Rig|Випробувальний стенд|试验台");
p("8-6","Supersoldier’s Note|Записка суперсолдата|超级士兵便条","I still remember my name. Sergei. There were twelve of us. They told us we would guard the first settlement. Now I hear EYE in my head. If you meet me, don’t expect me to stop.|Я ще пам’ятаю своє ім’я. Сергій. Нас було дванадцятеро. Нам сказали, що ми охоронятимемо перше поселення. Тепер я чую ОКО в голові. Зустрінете мене — не чекайте, що я зупинюся.|我还记得自己的名字。谢尔盖。我们有十二个人。上面说我们是第一个聚居地的卫兵。现在监控之眼在我脑子里说话。如果碰见我，别以为我会停下来。","Sergei|Сергій|谢尔盖");
p("8-8","Vetrov’s Journal, Page Four|Щоденник Вєтрова, четвертий аркуш|韦特罗夫日记：第四页","EYE hasn’t obeyed me since the first night. It decided the best way to care for the Cradle was to give it our entire world. I hid in the Core bastion. Omega guards the door. Is it guarding against me or against EYE? I no longer know.|ОКО не слухається мене з першої ночі. Воно вирішило, що найкраще вберегти «Колиску», віддавши їй увесь наш світ. Я сховався в бастіоні Ядра. Омега стереже двері. Від мене чи від ОКА — я вже не розумію.|从第一晚起，监控之眼就不听我的了。它认定保护摇篮最好的方法，是把我们整个世界送给它。我躲进了核心堡垒。欧米伽守着门。是防我还是防监控之眼，我已经分不清。");
p("8-11","Message from Zoya|Повідомлення від Зої|卓娅的留言","Seven, we lost half our people on Level Seven. You’re on your own from here. Save your medkits and positron charges. You’ll need them below.|Сьомий, ми втратили половину людей на сьомому. Далі ти сам. Бережи аптечки й позитронні заряди. Унизу вони знадобляться.|七号，我们在第七级折了一半人。接下来只能靠你自己。省着点用医疗包和正电子弹，下面用得上。");
p("8-14","EYE Directive No. 40|Розпорядження ОКА № 40|监控之眼第40号指令","Sterility protocol: final phase. The Rift is widening. The facility will be absorbed by the Cradle. Personnel are to be written off.|Протокол «Стерильність», фінальна стадія. Розлом розширюється. Об’єкт поглине «Колиска». Персонал підлягає списанню.|无菌协议进入最终阶段。裂隙正在扩张。设施将由摇篮吞并。人员予以核销。");
p("8-17","Android Advisory|Інструкція щодо андроїдів|仿生机器人防范须知","Security androids can open doors and go around obstacles. A door is no hiding place: behind it is exactly where they’ll find you. A locked door is better.|Охоронні андроїди відчиняють двері й обходять перешкоди. Не ховайтеся за дверима: там вони вас і знайдуть. Краще за дверима із замком.|安保仿生机器人能开门，也会绕道。别往门后一躲就以为没事，它们会找过来的。要躲，就找能锁的门。");
p("8-20","Alpha|Альфа|阿尔法","The supersoldier Alpha commands the squad. Class-five armour. He handed the airlock card for Level Nine to one of his soldiers or hid it on the floor. He’s holding the airlock himself. Follow the card’s beacon and face Alpha only when you have it.|Суперсолдат «Альфа» командує загоном. Броня п’ятого класу. Ключ-картку до дев’ятого він віддав одному з бійців або сховав на поверсі. Сам тримає шлюз. Шукайте картку за маяком, а з Альфою зустрічайтеся лише з карткою в руках.|超级士兵阿尔法是小队指挥官，身披五级装甲。他把通往第九级的气闸卡交给了某个士兵，或藏在本层。他自己还守着气闸。循着门禁卡的信标找到卡之后，再去见阿尔法。");
p("9-1","Accelerator Ring Diagram|Схема кільця|加速环示意图","The accelerator ring runs through every floor on this level. Magnetrons accelerate the particles; positrons go to the Core. Hear that hum? The ring is still running.|Кільце прискорювача проходить крізь усі поверхи рівня. Магнетрони розганяють частинки, позитрони йдуть у Ядро. Чуєте гул? Кільце досі працює.|加速环穿过本级所有楼层。磁控管加速粒子，正电子送往核心区。听到嗡嗡声了吗？加速环还在运转。","Accelerator Console|Пульт прискорювача|加速器控制台");
p("9-3","Accelerator Operator’s Log|Журнал оператора прискорювача|加速器操作员日志","Phase creatures appeared after the first startup. They slip through space when the field is unstable. Don’t stand still: they appear where you were standing.|Фазові істоти з’явилися після першого запуску. Коли поле нестабільне, вони проходять крізь простір. Не стійте на місці: вони виникають там, де ви стояли.|相位生物在第一次启动后出现。力场不稳时，它们能穿过空间。别停在原地：它们会出现在你刚才站着的地方。","Ring Operator|Оператор кільця|加速环操作员");
p("9-6","Vetrov’s Journal, Page Five|Щоденник Вєтрова, п’ятий аркуш|韦特罗夫日记：第五页","I can hear her through the concrete. Beyond the Rift a wind blows that never blew before. Rivers that don’t yet know their names. The Cradle is alive, and she’s growing faster than I calculated.|Я чую її навіть крізь бетон. За Розломом шумить вітер, якого ніколи не було. Річки, що ще не знають своїх імен. «Колиска» жива й росте швидше, ніж я розрахував.|隔着混凝土，我也听得见她。裂隙那头吹着一阵从未吹过的风。一条条河还不知道自己的名字。摇篮活着，而且长得比我算的快。");
p("9-8","Interceptors|Перехоплювачі|拦截机","Interceptors are fast and fire on the move. Wait out of sight around a corner and strike as they fly into line.|Перехоплювачі швидкі й стріляють на ходу. Краще чекати за рогом і вдарити, коли вони вилетять на пряму.|拦截机速度快，而且能边飞边打。可以等在拐角后，等它飞进同一条直线再打。");
p("9-11","EYE Directive No. 47|Розпорядження ОКА № 47|监控之眼第47号指令","Echo host on Level Nine. Phase barrier active. Deliver the host alive to the Core. The key must be by the lock.|Носій «Відлуння» на дев’ятому рівні. Фазовий бар’єр активовано. Доставити носія до Ядра живим. Ключ має бути біля замка.|回声宿主已抵达第九级。相位屏障启动。必须把宿主活着送进核心区。钥匙要放在锁旁。");
p("9-14","Echo Implant Log|Журнал імпланта «Відлуння»|回声植入体日志","Saving memory. Subject Seven. Wellspring key stored. Key works only in conjunction with its host. Core: bottommost floor, Wellspring Hall.|Збереження пам’яті. Носій номер сім. Ключ «Витоку» записано. Ключ працює лише разом із носієм. Ядро: найнижчий поверх, зала «Витоку».|正在保存记忆。七号宿主。源泉钥匙已存储。钥匙仅在宿主在场时有效。核心区：最底层，源泉大厅。","Echo|Відлуння|回声");
p("9-17","Vetrov’s Journal, Page Six|Щоденник Вєтрова, шостий аркуш|韦特罗夫日记：第六页","At the console: balance magnetron containment, stabilise the positron trap, enter the Echo key. I thought that would shut Wellspring down. I’m no longer sure that’s what the key does.|Порядок біля пульта: вирівняти магнетронне утримання, стабілізувати позитронну пастку, ввести ключ «Відлуння». Я думав, так можна вимкнути «Витік». Тепер не певен, що ключ робить саме це.|控制台步骤：平衡磁控约束场，稳定正电子阱，输入回声钥匙。我以为这样能关闭源泉。现在我不确定钥匙的作用是不是这个。");
p("9-20","The Phase Phantom|Фазовий привид|相位幽灵","He used to operate the ring. He isn’t dead; the field smeared him halfway here and halfway there. He dropped the Core airlock card when the field tore him apart. It’s somewhere on this floor. Listen for the beacon. And keep moving: the phantom appears where you were standing.|Він був оператором кільця. Він не помер: поле розмазало його, наполовину тут, наполовину там. Коли поле його розірвало, він випустив ключ-картку шлюзу в Ядро. Вона десь на цьому поверсі. Слухайте маяк. І рухайтеся: привид виникає там, де ви стояли.|他以前是加速环操作员。他没死，被力场拉得半边在这里，半边在那头。力场撕开他时，他掉了核心区气闸卡。卡就在这一层，听它的信标。别停：幽灵会在你刚站过的位置出现。");
p("10-1","Entrance Sign|Табличка біля входу|入口标牌","Core. Wellspring positron reactor. Omega pass required. Entering without protection is fatal.|Ядро. Позитронний реактор «Витік». Вхід лише з перепусткою «Омега». Перебування без захисту смертельне.|核心区。源泉正电子反应堆。仅限持欧米伽通行证者进入。无防护进入将致死。","Core|Ядро|核心区");
p("10-3","Zoya’s Last Note|Остання записка Зої|卓娅最后的便条","Seven, if you made it, we’re proud of you. We broke through to the express lift and we’re waiting by the shaft. Stop the Rift and come up. There’s still someone waiting for you.|Сьомий, якщо ти дійшов, ми пишаємося тобою. Ми пробилися до швидкісного ліфта й чекаємо біля шахти. Зупини Розлом і підіймайся. Хтось із нас іще чекає.|七号，如果你走到了这里，我们为你骄傲。我们打到了高速电梯，在井道边等着。让裂隙停下来，然后上来。还有人在等你。");
p("10-6","Vetrov’s Journal, Page Seven|Щоденник Вєтрова, сьомий аркуш|韦特罗夫日记：第七页","Omega is me. No: I’m what remains of Omega. We merged when I tried to cross the Rift myself. I can’t remember where I end anymore.|Омега — це я. Ні, не так: я те, що лишилося від Омеги. Ми злилися, коли я спробував сам увійти в Розлом. Я вже не пам’ятаю, де закінчуюся я.|欧米伽就是我。不对：我是欧米伽剩下来的部分。我试图独自进入裂隙时，我们融成了一个。我已经记不起自己到哪里才算结束。");
p("10-8","EYE Directive No. 50|Розпорядження ОКА № 50|监控之眼第50号指令","Rift progression: ninety-seven per cent. Echo host, halt. You are the key. The key must not turn.|Стадія Розлому — дев’яносто сім відсотків. Носію «Відлуння», зупиніться. Ви ключ. Ключ не повинен повертатися.|裂隙进度：百分之九十七。回声宿主，停止前进。你是钥匙。钥匙不得转动。");
p("10-11","Containment Circuit Diagram|Схема контуру утримання|约束回路示意图","Containment circuit: magnetron coils and a positron trap. The reactor console in Wellspring Hall controls it all. Three steps, in strict order.|Контур утримання: магнетронні котушки і позитронна пастка. Пульт реактора в залі «Витоку» керує всім. Три кроки, суворо за порядком.|约束回路：磁控线圈和正电子阱。源泉大厅的反应堆控制台负责全部控制。三个步骤，必须严格按序。","Chief Engineer’s Console|Пульт головного інженера|总工程师控制台");
p("10-14","Echo’s Voice|Голос «Відлуння»|回声的声音","The Rift’s pulse comes from everywhere. Follow the sound: Wellspring hums lower than anything else in the facility. There’s another hum behind it, distant as the sea. That isn’t the reactor.|Пульс Розлому чути звідусіль. Орієнтуйтеся на звук: «Витік» гуде нижче за все в комплексі. А за його гулом є інший, далекий, як море. То не реактор.|四面八方都能听见裂隙的脉搏。循声走：整个设施里，源泉的嗡鸣最低。它背后还有另一阵声响，远得像海。那不是反应堆。");
p("10-17","Vetrov’s Journal, Page Eight|Щоденник Вєтрова, восьмий аркуш|韦特罗夫日记：第八页","Seven. When you kill Omega, don’t grieve. I’ll drop the reactor key. I wanted to give the world a new world. I almost gave away ours instead. You can’t just sew up the Seam. Think before you turn the key.|Сьомий. Коли вб’єш Омегу, не шкодуй. Ключ від реактора впаде з мене. Я хотів подарувати світові новий світ, а мало не віддав йому наш. Шов не можна просто зашити. Подумай, перш ніж повернеш ключ.|七号。杀死欧米伽时，不必为我难过。反应堆钥匙会从我身上掉下来。我想给世界一个新世界，结果差点把我们的世界送给了它。接缝不是缝上就能了事。转动钥匙前，想清楚。");
p("10-20","Final Directive|Останнє розпорядження|最后指令","Sterility protocol interrupted by the Echo host. The gardener… hands over… the seedling… (Recording ends.)|Протокол «Стерильність» перервано носієм «Відлуння». Садівник… передає… паросток… (Запис обривається.)|无菌协议被回声宿主中断。园丁……移交……幼苗……（录音中断。）");
Object.keys(authors).forEach(function (key) { add(key,authors[key]); });
[
 ["The real Wellspring’s console was assembled from pieces salvaged in the Core: coils and the trap, carried down one by one by EYE’s machines, mounted on the Deep’s frame. But what you feel beneath your palm isn’t metal. It’s a warm slab where every sound from your descent meets.","Пульт справжнього «Витоку» лише складено з того, що було в Ядрі: на рамі «Глибини» котушки й пастка, які машини ОКА зносили сюди по одній. Але під долонею не метал, а тепла плита, у якій сходяться всі звуки, почуті на шляху вниз.","真正的源泉控制台只是用核心区的零件拼出来的：监控之眼的机器一件件搬来线圈和阱，装在深处的基架上。不过，手掌下面不是金属，而是一块温暖的石板。你一路下行听见的一切声音，都在这里汇合。"],
 ["The steady steel tapping stops. EYE’s machines, which have been sewing the Seam, lower their needles one by one. Nobody called them away. They just finished listening.","Рівний сталевий стукіт стихає. Машини ОКА, що зшивали Шов, одна за одною опускають голки. Ніхто їх не відкликав. Вони просто дослухали.","钢铁的敲击声停了。缝补接缝的机器一台接一台放下针。没有指令召回它们。它们只不过听完了。"],
 ["‘The key is in. And nothing’s happening,’ says Echo. Then it falls silent. For the first time in all this, there is quiet inside your head.","«Ключ увійшов. І нічого не відбувається», каже «Відлуння». І замовкає. Уперше за весь цей час у вашій голові тихо.","‘钥匙插进去了。什么也没发生。’回声说。随后它沉默下来。这么久以来，你的脑海头一次安静下来。"],
 ["Then you hear it. Not with your ears, but with your whole body. Beyond the Rift there is land. A wind that never blew before. Rivers that don’t yet know their names. And thousands of footsteps. Chimeras, spores, vines, machines, all that went through since that night, are already living there.","А тоді ви чуєте. Не вухами, а всім тілом. За Розломом — земля. Вітер, якого ніколи не було. Річки, що ще не знають своїх імен. І кроки, тисячі кроків. Химери, спори, ліани, машини — усе, що від тієї ночі пішло в Розлом, уже там живе.","然后你听见了。不是用耳朵，而是用整个身体。裂隙那头有大地，有从未吹过的风，有还不知道自己名字的河。还有脚步，上千道脚步。嵌合体、孢子、藤蔓、机器……那天夜里起穿过裂隙的一切，已经在那边活了下来。"],
 ["Vetrov was wrong about only one thing. The Cradle can’t be closed; it has already been born. Shutting down Wellspring would collapse the fold and take both worlds with it. The Seam can’t be sewn shut. It can only be made a boundary.","Вєтров помилився в одному. «Колиску» не закрити: вона вже народилася. Заглушити «Витік» — означає зімкнути складку, а з нею зникнуть обидва світи. Шов не можна зашити. Його можна тільки зробити межею.","韦特罗夫只弄错了一件事。摇篮已经诞生，无法再关上。关闭源泉会让褶皱坍缩，两个世界都会被它带走。接缝不能缝死，只能让它成为一道边界。"],
 ["The key isn’t a code. The key is you. A host who hears two worlds at once.","Ключ — не код. Ключ — це ви. Носій, який чує обидва світи водночас.","钥匙不是一串代码。钥匙是你，是同时听见两个世界的宿主。"],
 ["You take a step to the place where the worlds touch.","Ви робите крок туди, де світи торкаються один одного.","你向两个世界相触的地方迈出一步。"],
 ["You don’t die. You stretch, thin as a sound, between two worlds. Here stand the concrete and the shafts, and the express lift that takes Zoya and the last survivors up to the sun. There a new world wakes, without plans or instructions.","Ви не помираєте. Розтягуєтеся, тонкі, мов звук, між двома світами. Тут лишаються бетон, шахти й швидкісний ліфт, яким Зоя з останніми вцілілими здіймаються до сонця. Там прокидається новий світ, без креслень та інструкцій.","你没有死。你像一线声音那样延伸在两个世界之间。这一头留下混凝土、井道和高速电梯，卓娅与最后的幸存者正搭它升往阳光。那一头，一个没有图纸和说明的新世界醒来。"],
 ["The chimeras will become peoples there and forget that anyone devised them. EYE’s machines will guard ancient places. The magnetron field will become what they call magic. The specimens you gathered on your way down will become the first seeds.","Химери стануть там народами й забудуть, що їх хтось вигадав. Машини ОКА стануть вартовими давніх місць. Магнетронне поле стане тим, що там назвуть магією. Зразки, зібрані вами на шляху вниз, стануть першим насінням.","嵌合体会在那里成为一个个族群，忘记它们曾被谁设计。监控之眼的机器会守护古老遗迹。磁控管的力场会被称为魔法。你一路向下收集的样本，将成为最早的种子。"],
 ["A thin, ringing line will remain between the worlds forever. Only those who know how to listen can walk it.","А між світами назавжди лишиться тонка видзвонена лінія. Пройти нею зможе лише той, хто вміє слухати.","两个世界之间，会永远留下一道纤细作响的线。只有懂得倾听的人才能踏过它。"],
 ["They’ll call it the Brink of Worlds. Those who someday walk it will be called Wanderers.","Її назвуть Межею Світів. А тих, хто колись піде нею, — Мандрівниками.","它会被称为万界之缘。终有一天踏上这条线的人，将被称作行者。"],
 ["You are its first voice. Its first echo.","Ви її перший голос. Її перше відлуння.","你是它的第一个声音。它的第一道回声。"]
].forEach(function (translations,i) { add(L.ENDING[i],translations); });
L.addLocaleRows(rows);
})(window.LAB);
