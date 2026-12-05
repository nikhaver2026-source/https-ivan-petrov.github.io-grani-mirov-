/* The Fourth Horn: optional chapters of the Ark's night shift.
   Locale order: Russian, English, Ukrainian, Simplified Chinese.
   Critical evidence appears in words. Audio cues supply atmosphere, not exclusive information. */
(function (LAB) {
"use strict";
LAB.fourthHornContent = [
{
  id:"canteen", minDepth:1, motif:"kitchen",
  title:["Вторая кружка","The Second Mug","Друге горнятко","第二只杯子"],
  intro:[
    "Ночная столовая. Вера Седых ставит на сушилку целую кружку и щербатую. Стук из старой трубы заставляет её вскинуть голову: брат всегда мешал сахар именно так. Эту кухню заперли девятнадцать лет назад. Слесарь Павел вставляет найденный ключ переклички и уходит к мойке. За его спиной падает створка. Следом, впервые за много лет, звучит четвёртый гудок.",
    "Night canteen. Vera Sedykh sets a whole mug and a chipped one on the drying rack. A sound in the old speaking tube makes her look up: her brother always stirred his sugar like that. His kitchen was locked nineteen years ago. Pavel the fitter inserts the roll-call key he found and goes to the washroom. The shutter slams behind him. For the first time in years, a fourth horn sounds.",
    "Нічна їдальня. Віра Сєдих ставить на сушарку ціле горнятко й надщерблене. Від стукоту в старій переговорній трубі вона підводить голову: брат завжди так розмішував цукор. Ту кухню замкнули дев’ятнадцять років тому. Слюсар Павло вставляє знайдений ключ переклички й іде до мийної. За ним падає заслінка. Уперше за багато років лунає четвертий гудок.",
    "深夜食堂。薇拉·谢德赫把一只完好的杯子和一只缺口杯放上沥水架。旧传声管里传来敲击，她猛然抬头：哥哥搅糖时就是这个节奏。那头的厨房已经锁了十九年。钳工帕维尔插上找来的点名钥匙，去查看洗涤间。闸门在他身后落下。多年未响的第四声汽笛随即响起。"
  ],
  scenes:[
    {
      id:"cups", cue:"knock",
      title:["Две линии","Two Lines","Дві лінії","两条线路"],
      text:["Вера отодвигает сахарницу. Ложка за стеной стучит как прежде. У соседней трубы тот, кто кашляет, просит не говорить громко: ведро рядом с ним дребезжит от каждого слова.","Vera moves the sugar bowl. The spoon behind the wall keeps tapping. At the next tube, someone coughs and asks you to speak softly: a nearby bucket rattles with every word.","Віра відсуває цукорницю. Ложка за стіною стукає, як і раніше. У сусідній трубі хтось кашляє й просить говорити тихіше: цебро поряд деренчить від кожного слова.","薇拉挪开糖罐，墙后的勺子依旧敲响。隔壁传声管里有人咳嗽，请你小声一点：旁边的铁桶被每句话震得发颤。"],
      puzzle:{
        kind:"evidence",
        prompt:["Какая линия реагирует на то, что вы делаете прямо сейчас?","Which line responds to what you are doing right now?","Яка лінія реагує на те, що ви робите саме зараз?","哪条线路会回应你此刻做出的动作？"],
        clues:[
          ["Первая линия: три удара ложки звучат через одинаковые промежутки, даже когда вопрос меняется.","Line one: the same three spoon taps repeat at the same intervals, even when you change the question.","Перша лінія: три однакові удари ложки повторюються з тими самими проміжками, хоч би про що ви запитали.","一号线路：无论换什么问题，勺子总以相同的间隔敲三下。"],
          ["Вторая линия: голос называет ведро с тугой дужкой. Вы нащупываете ведро через окошко, один раз царапаете край и спрашиваете, что изменилось. Голос отвечает: «По ведру скребнули один раз».","Line two: the voice mentions a bucket with a stiff handle. You find it through the hatch, scrape its rim once and ask what just happened. The voice replies, ‘Someone scraped the bucket once.’","Друга лінія: голос згадує цебро з тугою дужкою. Ви намацуєте його крізь віконце, один раз шкрябаєте край і питаєте, що змінилося. Голос відповідає: «Хтось один раз шкрябнув цебро».","二号线路：对方说有只提手卡住的铁桶。你从小窗摸到它，在桶沿刮了一下，问刚才发生了什么。对方答：‘有人刮了一下铁桶。’"]
        ],
        choices:[["Первая, с ложкой","Line one, with the spoon","Перша, з ложкою","一号，勺子声"],["Вторая, с ведром","Line two, with the bucket","Друга, із цебром","二号，铁桶声"],["Обе: голоса звучат правдоподобно","Both: the voices sound convincing","Обидві: голоси звучать правдоподібно","两条都是，声音都很像真人"]],
        answer:1,
        explanation:["Павел отвечает не просто на знакомый вопрос: он замечает только что сделанный вами звук. Первая линия повторяет удары и не реагирует на происходящее.","Pavel isn’t merely answering a familiar question: he notices the sound you just made. Line one repeats its taps without reacting to what happens now.","Павло не просто відповідає на знайоме запитання: він помічає звук, який ви щойно видали. Перша лінія повторює удари й не реагує на те, що відбувається зараз.","帕维尔不只是回答熟悉的问题，他听出了你刚刚制造的声音。一号线路只会反复播放那几个敲击声，对现场变化毫无反应。"]
      }
    },
    {
      id:"shutter", cue:"radio",
      title:["Передатчик на одну ночь","One Transmitter for the Night","Один передавач на ніч","只够用一晚的发报器"],
      text:["Павел говорит, что услышал за собой ещё один шаг, хотя стоял неподвижно. Запасной проход открыт, но из мойки через него можно выйти только за проводником. Вера уже держит щербатую кружку у уха.","Pavel says he heard a footstep behind him while he was standing still. The service passage is open, but he needs a guide to reach it from the washroom. Vera already has the chipped mug to her ear.","Павло каже, що почув позаду крок, хоч сам стояв нерухомо. Службовий прохід відкритий, але з мийної до нього можна дістатися лише за провідником. Віра вже притиснула надщерблене горнятко до вуха.","帕维尔说，自己站着没动，身后却响了一步。备用通道没锁，但要从洗涤间过去，得有人引路。薇拉已经把缺口杯贴在耳边。"],
      puzzle:{
        kind:"deduction",
        prompt:["Что позволит вывести Павла, если передатчик останется у Веры?","How can you lead Pavel out if Vera keeps the transmitter?","Як вивести Павла, якщо передавач залишиться у Віри?","如果把发报器留给薇拉，怎样带帕维尔出来？"],
        clues:[
          ["На щите две строки: «Грузовая створка заперта». «Запасной пеший проход свободен».","The panel lists two notices: Freight shutter locked. Emergency foot passage clear.","На щиті два повідомлення: «Вантажну заслінку замкнено». «Запасний піший прохід вільний».","面板上有两行字：货运闸门锁定；备用步行通道畅通。"],
          ["Павел слышит шаги рядом, даже когда переговорная труба отключена.","Pavel can hear nearby footsteps even when the speaking tube is disconnected.","Павло чує кроки поряд навіть після від’єднання переговорної труби.","即使传声管断开，帕维尔也听得见近处的脚步。"]
        ],
        choices:[["Подать сигнал через отключённую трубу","Signal through the disconnected tube","Подати сигнал через від’єднану трубу","从已经断开的管子里发信号"],["Открыть грузовую створку голосом","Open the freight shutter by voice","Відчинити вантажну заслінку голосом","靠喊话打开货运闸门"],["Дойти до мойки и провести Павла пешком","Walk to the washroom and guide Pavel out","Дійти до мийної й вивести Павла пішки","走到洗涤间，亲自带帕维尔出去"]],
        answer:2,
        explanation:["Вера может слушать запись, а Павел будет идти за вашими шагами по свободному проходу.","Vera can hear the recording while Pavel follows your footsteps through the clear passage.","Віра може слухати запис, а Павло піде за вашими кроками вільним проходом.","薇拉可以听完录音；帕维尔则跟着你的脚步从畅通的通道出来。"]
      },
      decision:{
        prompt:["Кому отдать передатчик до утра?","Who gets the transmitter until morning?","Кому залишити передавач до ранку?","今晚把发报器留给谁？"],
        choices:[
          {id:"pavel",tag:"duty",label:["Отдать Павлу: он проведёт припозднившихся","Give it to Pavel so he can guide the late arrivals","Віддати Павлові: він проведе тих, хто запізнився","给帕维尔，让他给晚归的人引路"],result:["Павел проводит троих. Утром Вера ставит второй чайник для вернувшейся смены. Трубу она не трогает.","Pavel guides three people in. By morning Vera puts a second kettle on for the returning shift. She leaves the tube alone.","Павло приводить трьох. На світанку Віра ставить другий чайник для зміни, що повернулася. Труби вона не чіпає.","帕维尔领回三个人。天亮时，薇拉为归来的夜班又烧了一壶水。她没有再碰那根管子。"]},
          {id:"vera",tag:"mercy",label:["Оставить Вере: вывести Павла пешком","Let Vera listen and lead Pavel out on foot","Залишити Вірі, а Павла вивести пішки","留给薇拉，亲自走路带帕维尔出来"],result:["Павел выходит за вами и оставляет у мойки ручную метку. Вера дослушивает ленту. «Я помнила, сколько он клал сахара. А как смеялся, уже начала забывать».","Pavel follows you out and leaves a hand marker by the washroom. Vera listens to the end. “I remembered how much sugar he took. I was starting to forget how he laughed.”","Павло виходить за вами й лишає біля мийної рельєфну мітку. Віра дослуховує стрічку. «Я пам’ятала, скільки він клав цукру. А як сміявся, уже почала забувати».","帕维尔跟你走出来，在洗涤间留下了可触摸的路标。薇拉听完了录音。‘我还记得他放几勺糖，却快忘了他怎么笑了。’"]}
        ]
      }
    }
  ],
  close:["Архивная помета Веры: «У четвёртого гудка только одно значение. Неучтённый человек остался внизу». Павел нашёл ответвление на садовом посту.","Vera’s archive note: “The fourth horn meant only one thing. Someone was still below and not on the count.” Pavel found a branch line to the garden post.","Архівна позначка Віри: «Четвертий гудок означав одне. Хтось залишився внизу, а в списку його немає». Павло знайшов відгалуження до садового поста.","薇拉在档案里写道：‘第四声汽笛只有一个意思。下面还留着一个没有点到的人。’帕维尔找到了一条通往花园岗亭的分线。"]
},
{
  id:"garden", minDepth:3, motif:"water",
  title:["Снять колокольцы","Take Down the Bells","Зняти дзвіночки","摘下铃铛"],
  intro:["Стеклянный сад Колыбели. Нина переливает воду из чаши в чашу, и стеклянные листья отзываются тонким звоном. Деревья она называет по именам тех, кто их посадил. У дерева Антона с ветки осыпаются сухие косточки. «Шаг назад», говорит Нина. «Плоды у него ещё зелёные».","The Cradle’s glass garden. Nina pours water from bowl to bowl and the glass leaves ring. She calls the trees by the names of those who planted them. Dry fruit stones fall from Anton’s tree. “One step back,” Nina says. “Its fruit is still green.”","Скляний сад Колиски. Ніна переливає воду з миски в миску, і скляне листя тонко дзвенить. Дерева вона називає іменами тих, хто їх посадив. З Антонового дерева сиплються сухі кісточки. «Крок назад», каже Ніна. «Плоди на ньому ще зелені».","摇篮区的玻璃花园。妮娜把水从一只碗倒进另一只，玻璃叶片随之轻响。她用种树人的名字称呼每棵树。安东那棵树上突然落下干果核。‘后退一步，’妮娜说，‘果子还没熟。’"],
  scenes:[
    {
      id:"greenhouse", cue:"water",
      title:["За тёплым тамбуром","Beyond the Warm Airlock","За теплим тамбуром","暖门厅后面"],
      text:["За перегородкой слышен шелест, похожий на мокрое пальто. Складень расправляется только после звона. За спиной Нина держит за рукав ребёнка, который родился в саду и ни разу не слышал дождя.","Behind the partition something rustles like a wet coat. The Fold opens out only when it hears a ring. Behind you, Nina holds the sleeve of a child who was born here and has never heard rain.","За перегородкою щось шелестить, наче мокре пальто. Складанець розправляється тільки після дзвону. Позаду Ніна тримає за рукав дитину, що народилася в саду й жодного разу не чула дощу.","隔板后面传来湿外套似的窸窣声。折身怪只在听见铃响时伸展开。你身后，妮娜拉着一个孩子的衣袖。孩子出生在园子里，从没听过雨。"],
      puzzle:{
        kind:"route",
        prompt:["Как провести группу, не тревожа Складня и сохранив ветви?","How can you lead the group through without disturbing the Fold or removing the branches?","Як провести групу, не розбудивши Складанця й не знімаючи гілок?","怎样既保住树枝，又带所有人避开折身怪？"],
        clues:[
          ["Прямая галерея: касание перил встряхивает звенящие ветви.","Straight gallery: brushing the rail shakes the ringing branches.","Пряма галерея: дотик до поручня струшує дзвінкі гілки.","直走长廊：碰到扶手就会摇响树枝。"],
          ["Водосборник: мостки разобраны. Тёплый тамбур: открыт сухой обход, на нём люди проходят по одному.","Catchment: its footboards are missing. Warm airlock: the dry bypass is open and fits one person at a time.","Водозбірник: містки розібрані. Теплий тамбур: сухий обхід відкритий, пройти ним можна по одному.","集水池：过桥木板已拆。暖门厅：有条干燥的绕路，但每次只能过一人。"]
        ],
        choices:[["Через водосборник всей группой","Cross the catchment as a group","Через водозбірник усією групою","全体走集水池"],["Через тёплый тамбур по одному","Use the warm airlock one at a time","Через теплий тамбур по одному","从暖门厅逐个通过"],["Через прямую галерею, держась за перила","Take the straight gallery, holding the rail","Прямою галереєю, тримаючись за поручень","扶着扶手穿过直走长廊"]],
        answer:1,
        explanation:["Тамбур обходит звенящие ветви; узкий проход требует идти по одному.","The airlock bypasses the ringing branches. Its narrow path takes only one person at a time.","Тамбур оминає дзвінкі гілки; вузьким проходом ідуть по одному.","门厅绕开了会响的树枝，但路太窄，只能一个接一个走。"]
      }
    },
    {
      id:"clay", cue:"water",
      title:["Глухая грядка","The Quiet Bed","Тиха грядка","安静的苗床"],
      text:["У грядки стоят глиняные чаши. Нина предлагает тихий маяк: капли будут отбивать размер, пока ветви молчат. Настроить его можно на слух по ударам или по описанию контрольной ленты.","Clay bowls stand by the bed. Nina has an idea for a quiet beacon: let the drops mark a rhythm while the branches stay silent. Set it by tapping along with the beats, or use the written description of the test strip.","Біля грядки стоять глиняні миски. Ніна пропонує тихий маяк: краплі відбиватимуть ритм, поки гілки мовчать. Налаштуйте його на слух за ударами або за описом контрольної стрічки.","苗床边摆着陶碗。妮娜提议装一个安静的信标：树枝不响时，就让滴水打拍子。可以听着节拍调试，也可以按测试带的文字说明调试。"],
      puzzle:{
        kind:"rhythm",
        prompt:["Отбейте ритм перелива, чтобы чаши отвечали без звона ветвей.","Match the spill tray’s beat so the bowls can answer without ringing the branches.","Відбийте ритм переливу, щоб миски відповідали без дзвону гілок.","跟上滴水的节拍，让陶碗在树枝不响时也能回应。"],
        clues:[
          ["Звуковой режим: три раза подряд нажмите пробел или коснитесь экрана одним пальцем в момент очередного короткого низкого удара. Без звука выберите вариант по контрольной ленте.","Audio mode: press Space or tap with one finger as each of three consecutive short, low beats begins. To play without sound, use the test-strip option.","Звуковий режим: тричі поспіль натисніть пробіл або торкніться екрана одним пальцем у мить чергового короткого низького удару. Без звуку оберіть варіант за контрольною стрічкою.","听声模式：连续三次在短促低音刚响时按空格或单指轻触。无需用到声音时，可以选择按测试带作答。"]
        ],
        choices:[],
        answer:0,
        explanation:["Капли теперь слышны у развилки, но до галереи их звук не доходит.","You can hear the drops at the junction now, but not out in the gallery.","Краплі тепер чути на розвилці, але до галереї звук не долинає.","现在路口能听见滴水，长廊那头却听不见。"]
      },
      decision:{
        prompt:["Как вывести оставшихся жителей?","How will you bring out the remaining residents?","Як вивести решту мешканців?","怎样带余下的居民出去？"],
        choices:[
          {id:"branches",tag:"mercy",label:["Сохранить ветви, пройти обходом по одному","Keep the branches and use the bypass one at a time","Зберегти гілки й пройти обхід по одному","保住树枝，从绕路逐个通过"],result:["Последней выходит Нина. Сад ещё звенит, и у воды слышно чашу. Нина зовёт ребёнка послушать, как первый плод падает в ладонь.","Nina comes out last. The garden still rings, with a bowl audible by the water. She calls the child to listen as the first fruit falls into her hand.","Останньою виходить Ніна. Сад іще дзвенить, а біля води чути миску. Ніна кличе дитину послухати, як перший плід падає їй у долоню.","妮娜最后出来。园子仍在轻响，水边能听见陶碗。她叫孩子过来，听第一颗果子落进手心。"]},
          {id:"bowls",tag:"duty",label:["Снять ветви, провести группу по прямой и оставить чаши","Remove the branches, take the direct route and leave the bowls","Зняти гілки, провести групу навпростець і залишити миски","摘去树枝，带大家走直路，用陶碗留下路标"],result:["Группа выходит вместе. На месте ветвей теперь негромкие чаши; после работы ребёнок говорит, что капли похожи на шаги, которые никуда не уходят.","Everyone comes out together. Quiet bowls take the branches’ place. Afterwards the child says the drops sound like footsteps that never go anywhere.","Група виходить разом. Замість гілок тепер тихі миски. Після роботи дитина каже, що краплі схожі на кроки, які нікуди не йдуть.","大家一起走了出来。响枝的位置换上轻声滴水的陶碗。干完活，孩子说这些水滴像脚步，却哪儿也不去。"]}
        ]
      }
    }
  ],
  close:["Нина передаёт в радиорубку прогноз: «У нас дождь, четыре капли в минуту». Сразу после неё голос с той стороны поправляет: «Пять». Семён не произносил ни слова.","Nina sends the radio room a forecast: “Rain here, four drops a minute.” A voice on the other end corrects her at once: “Five.” Semyon hasn’t said a word.","Ніна передає до радіорубки прогноз: «У нас дощ, чотири краплі за хвилину». Голос на тому боці відразу виправляє: «П’ять». Семен не сказав жодного слова.","妮娜给电台发天气预报：‘园里下雨，每分钟四滴。’对面立刻纠正：‘五滴。’谢苗一句话也没说。"]
},
{
  id:"radio", minDepth:6, motif:"radio",
  title:["Пауза перед именем","The Pause Before the Name","Пауза перед ім’ям","名字前的停顿"],
  intro:["Радиорубка Отражения. Семён хранит последнее дежурство сестры на ленте в жестяной коробке. На крышке карандашом: «Девять минут, не стирать». Нина только что передала прогноз. Микрофон выключен, но в наушниках кто-то считает её капли своим голосом.","Reflection’s radio room. Semyon keeps his sister’s last shift on tape in a tin. In pencil on its lid: Nine minutes. Do not erase. Nina has just sent her forecast. The microphone is off, but someone in the headphones is counting her drops in their own voice.","Радіорубка Відображення. Семен зберігає запис останньої зміни сестри в бляшанці. На кришці олівцем: «Дев’ять хвилин, не стирати». Ніна щойно передала прогноз. Мікрофон вимкнено, та в навушниках хтось лічить її краплі своїм голосом.","映像区的电台。谢苗把妹妹最后一次值班的录音带收在铁盒里。盒盖上用铅笔写着：‘九分钟，不要擦除。’妮娜刚发来天气预报。麦克风已经关了，耳机里却有人用自己的声音数着她的水滴。"],
  scenes:[
    {
      id:"tape",cue:"radio",
      title:["Неподвижная катушка","The Motionless Reel","Нерухома котушка","静止的线轴"],
      text:["«Я на посту», говорит сестра Семёна на ленте. Потом он нажимает стоп. Катушка неподвижна. Через паузу кто-то так близко набирает воздух, что Семён машинально отодвигается.","“I’m at my post,” says Semyon’s sister on the tape. Then he presses stop. The reel stands still. After a pause someone draws breath so close that Semyon flinches back.","«Я на посту», каже сестра Семена на стрічці. Тоді він натискає «стоп». Котушка нерухома. Після паузи хтось так близько вдихає, що Семен мимоволі відсахується.","‘我在岗上，’谢苗的妹妹在录音中说。他按下停止键，线轴不再转动。停顿之后，有人在极近处吸了一口气，谢苗不由自主地往后缩。"],
      puzzle:{
        kind:"voices",
        prompt:["Какой фрагмент не мог воспроизвестись с этой ленты?","Which fragment couldn’t have played back from this tape?","Який фрагмент не міг відтворитися з цієї стрічки?","哪段声音不可能是这卷磁带放出来的？"],
        clues:[
          ["Голос сестры каждый раз начинается на отметке 118. При перемотке счётчик двигается.","His sister’s line starts at count 118 every time. The counter moves when the tape rewinds.","Репліка сестри щоразу починається на позначці 118. Під час перемотування лічильник рухається.","妹妹的话每次都从计数器的118开始。倒带时计数器会动。"],
          ["Вдох появляется после остановки, когда независимый счётчик застыл на отметке 121. В разные прогоны пауза разной длины.","The breath comes after the stop, with the independent counter frozen at 121. The pause is a different length each time.","Вдих чути після зупинки, коли незалежний лічильник завмер на 121. Щоразу пауза триває по-різному.","吸气声在停机后才响起，这时独立计数器停在121。每次停顿的长度都不同。"]
        ],
        choices:[["Слова сестры на отметке 118","His sister’s words at count 118","Слова сестри на позначці 118","计数118处妹妹的话"],["Вдох после остановки","The breath after the stop","Вдих після зупинки","停机后的吸气声"],["Сама пауза на ленте","The pause on the tape itself","Сама пауза на стрічці","磁带本身的空白"]],
        answer:1,
        explanation:["Неподвижная лента не воспроизводит вдох. Он приходит по другому каналу; кто там и жив ли он, пока неизвестно.","A motionless tape can’t play that breath. It comes through a different channel. Who is there, and whether they’re alive, remains unknown.","Нерухома стрічка не відтворює вдиху. Він іде іншим каналом; хто там і чи живий він, поки невідомо.","静止的磁带不可能放出那一声吸气。声音来自另一条线路。至于那头是谁、是不是活人，目前不知道。"]
      }
    },
    {
      id:"sideband", cue:"machine",
      title:["Буквы в боковой полосе","Letters in the Sideband","Літери в бічній смузі","边带里的字母"],
      text:["На пульте две дорожки, но только одна помечена контрольной подписью. Пять ячеек помнят по тону и букве. Тона расставят знаки по местам; слово ещё придётся прочесть по правилу шифра. Подпись позволит внизу отличить архив от нового ответа.","The console has two tracks but only one bears a control signature. Five slots each hold a tone and a letter. Put the tones in order, then read the recovered word using the cipher rule. The signature lets the lower posts tell archive playback from a new reply.","На пульті дві доріжки, але лише одна має контрольний підпис. У кожній з п’яти комірок є тон і літера. Тони розставлять знаки по місцях; слово ще треба прочитати за правилом шифру. Підпис допоможе внизу відрізнити архів від нової відповіді.","操作台有两条声轨，只有一条带校验签名。五个格位各存一个音调和一个字母。先按音高排好字母，再按密码规则解出词。到了下层，这个签名能区分档案录音和新回应。"],
      puzzle:{
        kind:"cipher",word:{ru:"АРХИВ",en:"TAPES",uk:"АРХІВ",zh:"SHENG|声|shēng"},
        prompt:["Восстановите контрольное слово фонотеки по тонам и шифру.","Recover the sound archive’s control word using the tones and the cipher.","Відновіть контрольне слово фонотеки за тонами й шифром.","根据音调和密码还原音档库的校验词。"],
        clues:[["Буква закреплена за своим тоном: при перестановке двигаются оба. Правило шифра можно повторить.","A letter stays with its tone when you swap slots. You can repeat the cipher rule.","Літера закріплена за своїм тоном: під час перестановки рухаються обидва. Правило шифру можна повторити.","每个字母固定在相应的音调上，交换格位时两者一起移动。密码规则可以重听。"]],
        choices:[],answer:0,
        explanation:["Архив получает помету чтения. Теперь сохранённый голос нельзя спутать с вызовом живого поста.","The archive now has its playback marker. The recorded voice no longer passes for a call from a live post.","Архів отримує позначку відтворення. Тепер збережений голос не сплутаєш із викликом живого поста.","音档加上了回放标记。录音不再会被误认成真人岗亭的呼叫。"]
      },
      decision:{
        prompt:["Семён разрешает сделать отдельную копию. Что передать станции?","Semyon agrees to a separate copy. What will you send to the station?","Семен дозволяє зробити окрему копію. Що передати станції?","谢苗同意另做一份副本。你要把什么发给车站？"],
        choices:[
          {id:"signature",tag:"truth",label:["Передать контрольный фрагмент без личного разговора","Send a control excerpt without the private conversation","Передати контрольний фрагмент без особистої розмови","只发送校验片段，不发送私人谈话"],result:["Станция получает проверяемую запись. Семён сам подписывает конверт для семьи: «Открыть, когда захотите».","The station receives a verifiable recording. Semyon addresses the family’s envelope himself: “Open when you want to.”","Станція отримує запис, який можна перевірити. Семен сам підписує конверт для родини: «Відкрийте, коли захочете».","车站收到可核验的录音。谢苗亲自在给家人的信封上写道：‘想听的时候再打开。’"]},
          {id:"silence",tag:"mercy",label:["Передать письменное заключение, не посылать ни одной записи","Send a written finding, with no audio attached","Передати письмовий висновок без жодного запису","只发送书面结论，不发送任何录音"],result:["Семён прячет коробку в фонотеке. Яна получает бумагу и знает, как провести собственную проверку без чужого голоса.","Semyon puts the tin away in the sound archive. Yana gets the report and knows how to run her own check without anyone else’s voice.","Семен ховає бляшанку у фонотеці. Яна отримує висновок і знає, як перевірити сигнал без чужого голосу.","谢苗把铁盒收进音档库。雅娜收到报告，知道不用别人的声音也能自己检验。"]}
        ]
      }
    }
  ],
  close:["Из радиожурнала: «Минута тишины. Живым постам оставить окно». После этой строки Яна впервые за смену выключает музыку на пустой платформе.","Radio log: “One minute of silence. Leave the channel open for live posts.” Yana reads the line and turns off the music on the empty platform for the first time that shift.","З радіожурналу: «Хвилина тиші. Живим постам лишити вікно». Після цього запису Яна вперше за зміну вимикає музику на порожній платформі.","电台日志：‘静默一分钟，给真人岗亭留出通话窗口。’雅娜读完这一条，第一次在这班岗上关掉了空月台的音乐。"]
},
{
  id:"station", minDepth:10, motif:"station",
  title:["Следующий вагон пуст","The Next Car Is Empty","Наступний вагон порожній","下一节车厢是空的"],
  intro:["Пересадочная станция Механизма. Диспетчер Яна объявляет пустой вагон и тут же замолкает: подножка просела, будто кто-то очень тяжёлый перенёс на неё ногу. На платформу капает масло, но у вагона нет масляного контура. Из-под рельса доносится первый щелчок. За ним второй.","The Mechanism’s transfer station. Dispatcher Yana calls an empty car and abruptly stops: its step sank as if someone very heavy had put a foot on it. Oil drips onto the platform, though the car has no oil circuit. One click comes from beneath the rail. Then a second.","Пересадкова станція Механізму. Диспетчерка Яна оголошує порожній вагон і раптом замовкає: підніжка просіла, наче на неї ступив хтось дуже важкий. На платформу крапає мастило, хоча у вагона немає мастильного контуру. З-під рейки долинає перше клацання. За ним друге.","机枢区换乘站。调度员雅娜刚广播说这是空车厢，便突然住声：踏板沉了下去，仿佛什么很重的东西踩上了一脚。机油滴在站台上，可这节车厢没有油路。铁轨下响了一声咔嗒。接着是第二声。"],
  scenes:[
    {
      id:"scales",cue:"machine",
      title:["Вес неучтённого","The Unlisted Weight","Неврахована вага","账外的重量"],
      text:["Яна просит сверить ведомость с показаниями двух пар весов. От показаний зависит, какой путь выдержит состав. Вагон стоит, а нижний край двери медленно выгибается наружу.","Yana asks you to compare the manifest with two sets of scales. The readings determine which track can bear the train. The car is standing still, but the bottom of the door slowly bows outward.","Яна просить звірити відомість із показами двох пар ваг. Від них залежить, яка колія втримає потяг. Вагон стоїть, а нижній край дверей поволі вигинається назовні.","雅娜请你核对清单和两组轨道秤。哪条线路承得住列车，要看读数。车厢静止不动，门的下缘却慢慢往外鼓起。"],
      puzzle:{
        kind:"balance",
        prompt:["Сколько килограммов нагрузки не учтено в ведомости?","How many kilograms are missing from the manifest?","Скільки кілограмів не враховано у відомості?","清单漏记了多少千克？"],
        clues:[
          ["В ведомости общий вес пустых вагонов вместе с заявленным грузом: 680 килограммов.","The manifest gives 680 kilograms for the empty cars and declared cargo combined.","У відомості сумарна вага порожніх вагонів із заявленим вантажем: 680 кілограмів.","清单显示：空车厢与已申报货物总重680千克。"],
          ["Передние весы показывают 420 килограммов, задние 380. Сумма обеих пар и есть вес всего состава.","The front scales read 420 kilograms, the rear scales 380. Add the two for the whole train’s weight.","Передні ваги показують 420 кілограмів, задні 380. Сума обох показів і є вагою всього потяга.","前秤420千克，后秤380千克。两者之和就是整列车的重量。"]
        ],
        choices:[["40 килограммов","40 kilograms","40 кілограмів","40千克"],["120 килограммов","120 kilograms","120 кілограмів","120千克"],["180 килограммов","180 kilograms","180 кілограмів","180千克"]],
        answer:1,
        explanation:["Две пары весов дают 800. В ведомости 680. Разница 120 килограммов.","Together the scales read 800. The manifest says 680. The difference is 120 kilograms.","Разом ваги дають 800. У відомості 680. Різниця становить 120 кілограмів.","两组秤合计800千克，清单是680千克，相差120千克。"]
      }
    },
    {
      id:"siding",cue:"station",
      title:["Два щелчка под рельсом","Two Clicks Under the Rail","Два клацання під рейкою","铁轨下的两声咔嗒"],
      text:["Сцепщик тянет нагруженную платформу к боковой стене. Он отпускает её, как только она перестаёт катиться. Яна держит в руке ручку красного фонаря и ждёт, пока вы назовёте безопасный манёвр.","The Coupler pulls the loaded platform toward the side wall. It lets go the moment the platform stops moving. Yana holds the handle of the red lantern and waits for you to call a safe manoeuvre.","Зчіпник тягне навантажену платформу до бічної стіни. Щойно вона спиняється, він відпускає. Яна тримає ручку червоного ліхтаря й чекає, доки ви назвете безпечний маневр.","连挂怪把载货平台往侧墙拖。平台一停，它就松手。雅娜握着红色信号灯的提手，等你说出一个安全的办法。"],
      puzzle:{
        kind:"evidence",
        prompt:["Что сделать первым, чтобы Сцепщик отпустил платформу и люди успели укрыться?","What do you do first so the Coupler lets go and people can take cover?","Що зробити спершу, аби Зчіпник відпустив платформу, а люди встигли сховатися?","怎样先让连挂怪松手，让大家来得及躲起来？"],
        clues:[
          ["Сцепщик тянется только за тяжёлым грузом в движении; стоящий состав он не держит.","The Coupler goes after heavy cargo in motion; it doesn’t hold a stationary train.","Зчіпник тягнеться лише за важким вантажем у русі; нерухомий потяг він не тримає.","连挂怪只抓移动中的重货，列车一停它便不抓了。"],
          ["Пеший боковой карман за ограждением свободен. До ремонта никто не должен стоять на путях.","The recess behind the barrier is clear on foot. Nobody should be on the track while repairs are under way.","Піша ніша за огорожею вільна. Під час ремонту ніхто не має стояти на колії.","护栏后的避车凹间能步行到达。检修期间不能有人站在轨道上。"]
        ],
        choices:[["Разогнать нагруженную платформу","Accelerate the loaded platform","Розігнати навантажену платформу","给载货平台加速"],["Подойти к сцепке, пока вагон движется","Approach the coupling while the car is moving","Підійти до зчіпки, поки вагон рухається","车厢还在动时靠近挂钩"],["Остановить состав и отойти в карман","Stop the train and move to the recess","Спинити потяг і відійти в нішу","停下列车，退到避车凹间"]],
        answer:2,
        explanation:["Стоп лишает Сцепщика движения, на которое он реагирует. За ограждением можно дождаться, пока он отойдёт.","A stop takes away the movement that attracts it. From behind the barrier you can wait for it to move off.","Зупинка прибирає рух, на який реагує Зчіпник. За огорожею можна дочекатися, поки він відійде.","停下后就没有引它过来的动静。大家可以在护栏后等它离开。"]
      },
      decision:{
        prompt:["Яна готова открыть одну ветку. Что важнее довезти сейчас?","Yana can open one branch. What needs to get through now?","Яна може відкрити одну гілку. Що треба доправити зараз?","雅娜只能开一条支线。眼下先送什么？"],
        choices:[
          {id:"passengers",tag:"mercy",label:["Отцепить грузовой вагон и отправить людей сейчас","Uncouple the freight car and send the passengers now","Відчепити вантажний вагон і відправити людей зараз","摘下货车厢，先送乘客走"],result:["Пассажир в тихом вагоне впервые отпускает поручень. Ящики Яна отмечает в описи, чтобы их приняли позже.","A passenger in the quiet car lets go of the handrail for the first time. Yana marks the crates for collection later.","Пасажир у тихому вагоні вперше відпускає поручень. Яна позначає ящики в описі, щоб їх забрали згодом.","安静车厢里，有位乘客终于松开扶手。雅娜在清单上标出留下的箱子，等之后再收。"]},
          {id:"freight",tag:"duty",label:["Увести весь состав по ремонтной ветке, люди подождут в укрытии","Divert the whole train via the repair branch; shelter the passengers while they wait","Спрямувати весь потяг ремонтною гілкою; люди зачекають в укритті","整列车改走检修支线，乘客先在避车处等候"],result:["Груз цел, но час ожидания никому не вернуть. Яна садится рядом с людьми и называет каждую прошедшую минуту без станционного гудка.","The freight is safe, but nobody gets the hour back. Yana sits with the passengers and calls out each passing minute without using the station horn.","Вантаж цілий, але години очікування нікому не повернути. Яна сідає з людьми й називає кожну хвилину без станційного гудка.","货保住了，可等掉的那一个小时还不回来。雅娜坐到乘客身边，不用站里的汽笛，亲口报过每一分钟。"]}
        ]
      }
    }
  ],
  close:["В одном из ящиков медная бирка с литейного двора: «Рукавицы возвратить Алле. Не считать по звону». Последнюю фразу кто-то процарапал уже после отгрузки.","One crate holds a brass tag from the foundry yard: Return the gloves to Alla. Do not count by the ringing. The last line was scratched in after dispatch.","В одному ящику є латунна бирка з ливарного двору: «Рукавиці повернути Аллі. За дзвоном не рахувати». Другий рядок видряпали вже після відправлення.","一只箱里有铸造场的黄铜牌：‘手套交还阿拉。不要按响声计数。’最后一句是在货发走后才刻上去的。"]
},
{
  id:"foundry", minDepth:15, motif:"machine",
  title:["Руки ночной смены","Hands of the Night Shift","Руки нічної зміни","夜班的手"],
  intro:["Литейный двор Истока. Под навесом висят полые отливки рабочих рукавиц. У каждой внутри жетон. Алла называет владельцев без номеров: тот, кто шил пуговицы; та, кто успевала к первому свистку. Когда вы пересекаете двор, три рукавицы сжимаются подряд. Шаги за спиной принадлежат одному.","The Wellspring’s foundry yard. Hollow casts of work gloves hang under the shelter, each with a token inside. Alla names their owners without numbers: the one who sewed on buttons, the one who always made the first whistle. As you cross the yard, three gloves close in succession. Only one person’s footsteps follow you.","Ливарний двір Витоку. Під навісом висять порожнисті відливки робочих рукавиць. У кожній жетон. Алла називає власників без номерів: той, хто пришивав ґудзики; та, що встигала до першого свистка. Коли ви перетинаєте двір, три рукавиці стискаються одна за одною. Позаду крокує хтось один.","源泉区铸造场。棚下吊着空心的工人手套铸件，每只里面都有一枚工牌。阿拉不用号码称呼主人：那个给人缝扣子的；那个总赶在第一声哨响前到的。你穿过院子时，三只手套接连攥紧。背后却只有一个人的脚步。"],
  scenes:[
    {
      id:"tags",cue:"knock",
      title:["Пять бирок на крюке","Five Tags on a Hook","П’ять бирок на гаку","挂钩上的五块牌"],
      text:["Алла ставит перед вами мёртвую форму. На боковом крюке пять плоских бирок с разным тоном. На каждой выдавлена буква. Табель запирается этими буквами: нижняя по тону идёт первой. Жетоны за спиной звенят снова; мёртвая форма не отвечает.","Alla sets a dead mould in front of you. Five flat tags of different pitches hang from its side hook. Each has a stamped letter. Those letters unlock the register, lowest pitch first. The tokens ring behind you again. The dead mould makes no sound.","Алла ставить перед вами мертву форму. На бічному гаку п’ять пласких бирок із різною висотою звуку. На кожній вибито літеру. Цими літерами відмикають табель: найнижчий тон перший. Позаду знову дзвенять жетони. Мертва форма мовчить.","阿拉把一具哑模摆在你面前。侧钩上有五块音高各异的薄牌，每块都压着一个字母。名册用这些字母解锁，最低音排在最前。背后的工牌又响起来，哑模一声不吭。"],
      puzzle:{
        kind:"hybrid",word:{ru:"СМЕНА",en:"SHIFT",uk:"ЗМІНА",zh:"ZHENG|证|zhèng"},
        prompt:["Упорядочьте пять звенящих бирок от низкого звука к высокому и прочитайте буквы.","Order the five ringing tags from lowest to highest and read their letters.","Розташуйте п’ять дзвінких бирок від найнижчого тону до найвищого й прочитайте літери.","把五块牌按音高从低到高排列，再读出字母。"],
        clues:[["У каждой бирки свой тон и своя буква. Перестановка сохраняет эту пару.","Each tag has its own tone and letter. Swapping keeps the pair together.","У кожної бирки свій тон і своя літера. Під час перестановки пара не роз’єднується.","每块牌对应一个音调和一个字母，交换时二者不会分开。"]],
        choices:[],answer:0,
        explanation:["Табель открыт. Звон жетонов во дворе сам по себе не подтверждает ни одного имени.","The register is open. The ringing in the yard does not, by itself, confirm a single name.","Табель відкрито. Сам по собі дзвін жетонів у дворі не підтверджує жодного імені.","名册打开了。院里的工牌再响，也不能单凭声音确认任何一个名字。"]
      }
    },
    {
      id:"log",cue:"machine",
      title:["Табель выхода","The Exit Register","Табель виходу","离场登记簿"],
      text:["Пустотелый задевает соседнюю форму. Алла перестаёт двигаться: оно тянется к тому, что звенит. Вы оба ждёте за мёртвой отливкой. Когда во дворе становится тихо, Алла кладёт рядом журнал выхода и список предметов, найденных на песке.","The Hollow brushes the next mould. Alla stops moving: it reaches for whatever rings. You both wait behind the dead cast. When the yard goes quiet, Alla lays the exit register beside the list of objects found in the sand.","Порожнистий зачіпає сусідню форму. Алла завмирає: воно тягнеться до всього, що дзвенить. Ви обоє чекаєте за мертвою відливкою. Коли у дворі тихшає, Алла кладе табель виходу поряд з описом речей, знайдених на піску.","空壳碰到旁边的铸模。阿拉立刻不动了：它会伸手去抓任何发出响声的东西。你们一起躲在哑模后等它走远。院子安静下来，阿拉把离场簿放在沙地拾物清单旁。"],
      puzzle:{
        kind:"deduction",
        prompt:["Чей выход подтверждён двумя независимыми источниками?","Whose departure is confirmed by two independent sources?","Чий вихід підтверджують два незалежні джерела?","谁的离场得到了两项独立证据的确认？"],
        clues:[
          ["В табеле есть подписи Лиды и Бориса. Третья строка пуста.","The register has Lida’s and Boris’s signatures. Its third line is blank.","У табелі є підписи Ліди й Бориса. Третій рядок порожній.","登记簿上有莉达和鲍里斯的签名，第三行是空白。"],
          ["Дежурная у ворот записала только Лиду. На песке нашли рукавицу Бориса, а не самого Бориса.","The gate attendant logged only Lida. Boris’s glove was found in the sand, not Boris himself.","Чергова біля воріт записала лише Ліду. На піску знайшли рукавицю Бориса, а не самого Бориса.","门岗只登记了莉达。在沙地找到的是鲍里斯的手套，不是鲍里斯本人。"]
        ],
        choices:[["Бориса","Boris’s","Бориса","鲍里斯"],["Обоих","Both","Обох","两人都确认了"],["Лиды","Lida’s","Ліди","莉达"]],
        answer:2,
        explanation:["У Лиды есть подпись и наблюдение у ворот. Для Бориса находка рукавицы не доказывает выхода.","Lida has both a signature and a witness at the gate. A glove does not prove Boris left.","Щодо Ліди є і підпис, і свідчення біля воріт. Знайдена рукавиця не доводить, що Борис вийшов.","莉达既签了名，也被门岗亲眼看到。找到手套不能证明鲍里斯已经离开。"]
      },
      decision:{
        prompt:["Что Алле сделать с личными свидетельствами смены?","What should Alla do with the shift’s personal accounts?","Що Аллі робити з особистими свідченнями зміни?","阿拉应该如何处理夜班的个人记录？"],
        choices:[
          {id:"public",tag:"truth",label:["Открыть список подтверждённых выходов; личные записи оставить закрытыми","Publish the confirmed departures; keep personal recordings sealed","Відкрити список підтверджених виходів; особисті записи лишити закритими","公开已确认离场的名单，继续封存个人录音"],result:["У ворот больше не передают слух, что вышли все. Алла дописывает возле Бориса: «Нет подтверждения». Не «погиб».","At the gate, people stop saying everyone made it out. Next to Boris, Alla writes “Unconfirmed,” not “Dead.”","Біля воріт більше не переказують чутку, що вийшли всі. Біля імені Бориса Алла дописує: «Не підтверджено». Не «загинув».","门口不再流传所有人都出来了的说法。阿拉在鲍里斯名字旁写的是‘尚未确认’，不是‘死亡’。"]},
          {id:"families",tag:"mercy",label:["Поговорить с семьями по одной и дать им самим решать, слушать ли записи","Speak to families one by one and let them decide whether to listen","Поговорити з родинами окремо й дати їм самим вирішити, чи слухати","逐户交谈，让家属自己决定要不要听录音"],result:["Одна семья просит запись. Другая берёт рабочую куртку с тёплой пуговицей. Алла не задаёт больше вопросов.","One family asks for a recording. Another takes a work jacket with a warm button. Alla asks no more questions.","Одна родина просить запис. Інша забирає робочу куртку із теплим ґудзиком. Алла більше нічого не питає.","一户人家要了录音，另一户只带走一件扣子还温热的工作外套。阿拉没有再问。"]}
        ]
      }
    }
  ],
  close:["В табеле приёмной Алла находит пустую строку между двумя сменами. Под ней от руки: «Не заполнять. Если кто-то назовёт себя из этой строки, позовите второго дежурного».","In the reception register Alla finds a blank line between two shifts. Beneath it, handwritten: “Leave blank. If someone calls from this line, fetch a second attendant.”","У табелі приймальні Алла знаходить порожній рядок між двома змінами. Під ним рукою написано: «Не заповнювати. Як хтось назветься з цього рядка, покличте другого чергового».","阿拉在接待处的登记簿上发现两班之间有一行空白。下面有人手写：‘不要填。若有人从此行报上姓名，再叫一名值班员来。’"]
},
{
  id:"reception", minDepth:25, motif:"knock",
  title:["До последнего ответа","Until the Last Reply","До останньої відповіді","直到最后一声回答"],
  intro:["Приёмная нулевой смены в Разломе. Сначала исчезает скрип скамьи, потом шелест табелей, потом дыхание за стеклом. В тишине голос произносит вашу фамилию раньше, чем вы открываете рот. Журнал всё ещё говорит правду, и маяк выхода не меняет своего места.","Zero Shift reception, in the Rift. First the bench stops creaking, then the registers stop rustling, then the breathing behind the glass falls silent. A voice says your surname before you open your mouth. The log still tells the truth, and the exit beacon stays put.","Приймальня нульової зміни в Розломі. Спершу зникає скрип лави, потім шелест табелів, а тоді дихання за склом. У тиші голос вимовляє ваше прізвище раніше, ніж ви розтуляєте рота. Журнал досі каже правду, а маяк виходу не змінює місця.","裂隙里的零班接待处。长椅先不响了，接着没了登记簿的沙沙声，最后连玻璃后的呼吸也消失了。寂静里有个声音叫出你的姓，比你开口还早。日志仍然可信，出口信标还在原地。"],
  scenes:[
    {
      id:"empty-chair",cue:"knock",
      title:["Один свободный стул","One Empty Chair","Один вільний стілець","一把空椅子"],
      text:["Дежурный без места шевелит ручку закрытой боковой двери. Три раза. У стены стоит стул для опоздавшего связного. Голос из кабины требует сесть на него и ждать, пока дверь откроется. Ручной распределитель работает, а за ним остаётся проход.","The Attendant Without a Seat moves the shut side door’s handle. Three times. A chair by the wall is waiting for a late courier. A voice from the booth orders you to sit until the door opens. The manual switchboard works, and there is a passage behind it.","Черговий без місця ворушить ручку зачинених бічних дверей. Тричі. Біля стіни стоїть стілець для зв’язкового, який запізнився. Голос із кабіни наказує сісти й чекати, доки двері відчиняться. Ручний розподільник працює, а за ним є прохід.","无座值班员晃了晃锁着的侧门把手。一共三下。墙边有把椅子，是给迟到的联络员留的。话务间里传出命令，要你坐下等门开。手动分线台仍在运作，后面还有一条通道。"],
      puzzle:{
        kind:"route",
        prompt:["Каким путём дойти до работающего поста и не доверяться голосу из кабины?","Which route gets you to the working post without relying on the booth voice?","Яким шляхом дістатися до робочого поста, не покладаючись на голос із кабіни?","哪条路能不听信话务间里的声音，直接到还在工作的岗位？"],
        clues:[
          ["Журнал: «Распределитель доступен из зала. Проход за ним открыт». «Боковая дверь по вызову не открывается».","The log reads: “Switchboard accessible from the hall. Passage behind it open. Side door does not open on call.”","У журналі: «До розподільника можна пройти із зали. Прохід за ним відкритий». «Бічні двері від виклику не відчиняються».","日志：‘从大厅能到分线台，台后通道畅通。侧门不会响应呼叫。’"],
          ["Маяк выхода слышен за распределителем. Ручка боковой двери качается рядом с пустым стулом.","The exit beacon is audible beyond the switchboard. The side door’s handle moves beside the empty chair.","Маяк виходу чути за розподільником. Ручка бічних дверей ворушиться біля порожнього стільця.","出口信标在分线台背后响起。侧门把手就在空椅子旁边晃动。"]
        ],
        choices:[["Сесть у боковой двери","Sit by the side door","Сісти біля бічних дверей","坐在侧门边"],["Пройти через зал к ручному распределителю","Cross the hall to the manual switchboard","Пройти залою до ручного розподільника","穿过大厅，走到手动分线台"],["Повторить фамилию, чтобы кабина открылась","Repeat your surname so the booth unlocks","Повторити прізвище, щоб кабіна відчинилася","复述自己的姓，让话务间开门"]],
        answer:1,
        explanation:["Журнал и неподвижный маяк независимо указывают на распределитель. Кабина и боковая дверь не нужны.","The log and the fixed beacon independently confirm the switchboard route. You need neither the booth nor the side door.","Журнал і нерухомий маяк незалежно вказують на розподільник. Кабіна й бічні двері не потрібні.","日志和固定的信标都指向分线台。不用进话务间，也不用开侧门。"]
      }
    },
    {
      id:"signature",cue:"radio",
      title:["Письмо без фамилии","A Letter Without a Surname","Лист без прізвища","没有姓氏的信"],
      text:["Распределитель щёлкает дважды. В первом гнезде ответ, слишком похожий на вас. Во втором тихий женский голос просит передать письмо тому, кто помнит, как зиму хранить в глиняной чаше. Письмо можно сохранить не вскрывая.","The switchboard clicks twice. The first jack gives you a reply that sounds too much like you. In the second, a quiet woman asks you to deliver a letter to someone who remembers how to keep winter in a clay bowl. You can keep the letter sealed.","Розподільник клацає двічі. У першому гнізді відповідь надто схожа на ваш голос. У другому тиха жінка просить передати лист тому, хто пам’ятає, як зберегти зиму в глиняній мисці. Лист можна лишити запечатаним.","分线台咔嗒响了两次。第一个插口的回应和你的声音太像了。第二个里，低声说话的女人请你把一封信交给还记得怎样用陶碗藏住冬天的人。信可以不拆。"],
      puzzle:{
        kind:"voices",
        prompt:["Кому адресовано письмо и как это узнать, не вскрывая его?","Who is the letter for, and how can you tell without opening it?","Кому адресовано листа і як дізнатися про це, не розкриваючи його?","信是给谁的？不拆开怎样能确认？"],
        clues:[
          ["Примета в записке Нины: «Храню зиму в глиняной чаше». Так она называет первый лёд, который собирает в своём саду.","Nina’s note reads: “I keep winter in a clay bowl.” That’s what she calls the first ice she gathers in the garden.","Прикмета в записці Ніни: «Зберігаю зиму в глиняній мисці». Так вона називає перший лід, який збирає у своєму саду.","妮娜的便条写着：‘我把冬天藏进陶碗。’她说的是自己在园里采下的第一片薄冰。"],
          ["Яна указала вагонное окно, Вера — щербатую кружку. Глиняные чаши ни одна не упоминала.","Yana named a car window, Vera a chipped mug. Neither mentioned clay bowls.","Яна назвала вікно вагона, Віра — надщерблене горнятко. Про глиняні миски жодна не згадала.","雅娜提到车厢的窗，薇拉提到缺口杯。两人都没说过陶碗。"]
        ],
        choices:[["Вере, по упоминанию посуды","Vera, because it mentions a vessel","Вірі, бо йдеться про посуд","给薇拉，因为提到了器皿"],["Нине, по точному совпадению приметы","Nina, because the description matches exactly","Ніні, бо прикмета точно збігається","给妮娜，暗记完全吻合"],["Яне, она ведёт пересадку","Yana, since she runs the transfer station","Яні, бо вона веде пересадку","给雅娜，她负责换乘"]],
        answer:1,
        explanation:["Описание сада совпадает только с записью Нины. Письмо можно передать ей запечатанным.","Only Nina’s entry matches the description of the garden. You can give her the letter sealed.","Опис саду збігається лише із записом Ніни. Листа можна передати їй запечатаним.","只有妮娜的记录与花园的暗记完全吻合。把信原封不动交给她就好。"]
      },
      decision:{
        prompt:["Связной подошёл к стулу. С чего начать новую смену?","The courier has reached the chair. How should the new shift begin?","Зв’язковий підійшов до стільця. З чого почати нову зміну?","联络员走到了椅子旁。新一班从什么开始？"],
        choices:[
          {id:"courier",tag:"mercy",label:["Дать связному отдохнуть и передать Нине письмо лично","Let the courier rest and deliver Nina’s letter yourself","Дати зв’язковому відпочити й передати листа Ніні особисто","让联络员休息，由你亲手把信交给妮娜"],result:["Человек садится, не дожидаясь распоряжения из кабины. Обыкновенный скрип скамьи возвращается. Вы убираете письмо во внутренний карман.","The courier sits without waiting for an order from the booth. The bench gives an ordinary creak again. You put the letter in an inside pocket.","Людина сідає, не чекаючи наказу з кабіни. Звичайний скрип лави повертається. Ви ховаєте листа у внутрішню кишеню.","联络员没等话务间下命令就坐下了。长椅又发出普通的吱呀声。你把信收进内袋。"]},
          {id:"register",tag:"duty",label:["Поставить живого связного на пост, письмо сохранить запечатанным","Put the live courier on duty and keep the letter sealed","Поставити живого зв’язкового на пост, лишивши листа запечатаним","让真人联络员接岗，把信继续封存"],result:["Связной говорит своё имя один раз. Никакой второй голос не повторяет. Для Нины он заводит отдельную строку с пометой «Лично в руки».","The courier says their name once. No second voice repeats it. They make a separate entry for Nina: “To be delivered by hand.”","Зв’язковий називає своє ім’я один раз. Інший голос не повторює. Для Ніни він заводить окремий рядок із позначкою «Особисто в руки».","联络员只报了一遍自己的名字，没有第二个声音跟念。他给妮娜单开一行，注明‘亲手交付’。"]},
          {id:"witness",tag:"truth",label:["С согласия связного занести оба ответа в журнал, письмо не вскрывать","Record both answers with the courier’s consent and leave the letter sealed","За згодою зв’язкового внести обидві відповіді до журналу, листа не розкривати","征得联络员同意后记录两次应答，保留信件封口"],result:["В журнале остаются две дорожки. На одной отклик без паузы, на другой связной переспрашивает, кому отнести письмо. Обе можно переслушать и сверить; письмо уходит Нине запечатанным.","The log keeps two tracks: a reply without a pause, and the courier asking who should receive the letter. Both can be replayed and compared. Nina’s letter goes on still sealed.","У журналі залишаються дві доріжки: відгук без паузи й запитання зв’язкового, кому віднести листа. Обидві можна переслухати й звірити. Лист до Ніни йде запечатаним.","日志保留了两条声轨：一条是不带停顿的应答，另一条是联络员询问信该交给谁。两条都可以回放比对。信仍封着，送往妮娜那里。"]}
        ]
      }
    }
  ],
  close:["Ручной распределитель ждёт окончательного решения. За стеклом снова слышно дыхание. На этот раз дежурный рядом с вами тоже его слышит и молча снимает наушники.","The manual switchboard waits for your final decision. There’s breathing behind the glass again. This time the attendant beside you hears it too and silently takes off their headphones.","Ручний розподільник чекає остаточного рішення. За склом знову чути дихання. Цього разу черговий поряд теж його чує й мовчки знімає навушники.","手动分线台等待最后的决定。玻璃后又响起呼吸。这一次，你身旁的值班员也听见了，默默摘下耳机。"]
}
];
})(window.LAB);
