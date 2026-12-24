import type { PhraseTable } from "../types";

// Languages in other scripts carry a romanisation: [text, reading].
// Japanese and Chinese mark word boundaries with spaces; the interface removes them.
// Original content written for Vorbelo. Not yet reviewed by native teachers.

export const ja: PhraseTable = {
  hello: ["こんにちは", "konnichiwa"], goodMorning: ["おはよう ございます", "ohayō gozaimasu"], goodEvening: ["こんばんは", "konbanwa"], goodbye: ["さようなら", "sayōnara"],
  howAreYou: ["お元気 です か。", "o-genki desu ka"], fineThanks: ["元気 です。 ありがとう ございます。", "genki desu. arigatō gozaimasu"], seeYouTomorrow: ["また 明日！", "mata ashita"],
  whatsYourName: ["お名前 は 何 です か。", "o-namae wa nan desu ka"], myNameIs: ["私 の 名前 は アナ です。", "watashi no namae wa Ana desu"], niceToMeet: ["はじめまして。", "hajimemashite"],
  whereFrom: ["ご出身 は どちら です か。", "go-shusshin wa dochira desu ka"], iAmFrom: ["ルーマニア から 来ました。", "Rūmania kara kimashita"], doYouSpeak: ["英語 を 話せます か。", "eigo o hanasemasu ka"], iSpeakLittle: ["少し 話せます。", "sukoshi hanasemasu"],
  please: ["お願い します", "onegai shimasu"], thankYou: ["ありがとう ございます", "arigatō gozaimasu"], youreWelcome: ["どういたしまして", "dō itashimashite"], sorry: ["すみません", "sumimasen"], yes: ["はい", "hai"], no: ["いいえ", "iie"],
  iDontUnderstand: ["わかりません。", "wakarimasen"], canYouRepeat: ["もう 一度 お願い します。", "mō ichido onegai shimasu"],
  one: ["一", "ichi"], two: ["二", "ni"], three: ["三", "san"], four: ["四", "yon"], five: ["五", "go"], ten: ["十", "jū"], howMuch: ["いくら です か。", "ikura desu ka"],
  water: ["水", "mizu"], coffee: ["コーヒー", "kōhī"], tea: ["お茶", "ocha"], bread: ["パン", "pan"], milk: ["牛乳", "gyūnyū"], apple: ["りんご", "ringo"], iLikeCoffee: ["コーヒー が 好き です。", "kōhī ga suki desu"],
  aCoffeePlease: ["コーヒー を 一つ お願い します。", "kōhī o hitotsu onegai shimasu"], twoTeas: ["お茶 を 二つ お願い します。", "ocha o futatsu onegai shimasu"], withMilk: ["ミルク は 入れます か。", "miruku wa iremasu ka"], anythingElse: ["他 に 何か あります か。", "hoka ni nanika arimasu ka"],
  thatsAll: ["以上 です。 ありがとう ございます。", "ijō desu. arigatō gozaimasu"], theBill: ["お会計 を お願い します。", "o-kaikei o onegai shimasu"], delicious: ["とても おいしい です！", "totemo oishii desu"],
  mother: ["母", "haha"], father: ["父", "chichi"], sister: ["姉", "ane"], brother: ["兄", "ani"], friend: ["友達", "tomodachi"],
  thisIsMother: ["こちら は 私 の 母 です。", "kochira wa watashi no haha desu"], iHaveBrother: ["兄 が 一人 います。", "ani ga hitori imasu"],
  station: ["駅", "eki"], hotel: ["ホテル", "hoteru"], toilet: ["トイレ", "toire"], left: ["左", "hidari"], right: ["右", "migi"],
  whereStation: ["駅 は どこ です か。", "eki wa doko desu ka"], itsLeft: ["左側 に あります。", "hidarigawa ni arimasu"],
  today: ["今日", "kyō"], tomorrow: ["明日", "ashita"], yesterday: ["昨日", "kinō"], now: ["今", "ima"], monday: ["月曜日", "getsuyōbi"],
  whatTime: ["今 何時 です か。", "ima nanji desu ka"], threeOclock: ["三時 です。", "sanji desu"],
};

export const zh: PhraseTable = {
  hello: ["你好", "nǐ hǎo"], goodMorning: ["早上 好", "zǎoshang hǎo"], goodEvening: ["晚上 好", "wǎnshang hǎo"], goodbye: ["再见", "zàijiàn"],
  howAreYou: ["您 好 吗？", "nín hǎo ma"], fineThanks: ["我 很 好， 谢谢。", "wǒ hěn hǎo, xièxie"], seeYouTomorrow: ["明天 见！", "míngtiān jiàn"],
  whatsYourName: ["您 叫 什么 名字？", "nín jiào shénme míngzi"], myNameIs: ["我 叫 安娜。", "wǒ jiào Ānnà"], niceToMeet: ["很 高兴 认识 您。", "hěn gāoxìng rènshi nín"],
  whereFrom: ["您 是 哪 国 人？", "nín shì nǎ guó rén"], iAmFrom: ["我 是 罗马尼亚 人。", "wǒ shì Luómǎníyà rén"], doYouSpeak: ["您 会 说 英语 吗？", "nín huì shuō Yīngyǔ ma"], iSpeakLittle: ["我 会 说 一点儿。", "wǒ huì shuō yìdiǎnr"],
  please: ["请", "qǐng"], thankYou: ["谢谢", "xièxie"], youreWelcome: ["不客气", "bú kèqi"], sorry: ["不好意思", "bù hǎoyìsi"], yes: ["是", "shì"], no: ["不是", "bú shì"],
  iDontUnderstand: ["我 听 不 懂。", "wǒ tīng bù dǒng"], canYouRepeat: ["请 您 再 说 一遍。", "qǐng nín zài shuō yí biàn"],
  one: ["一", "yī"], two: ["二", "èr"], three: ["三", "sān"], four: ["四", "sì"], five: ["五", "wǔ"], ten: ["十", "shí"], howMuch: ["多少 钱？", "duōshao qián"],
  water: ["水", "shuǐ"], coffee: ["咖啡", "kāfēi"], tea: ["茶", "chá"], bread: ["面包", "miànbāo"], milk: ["牛奶", "niúnǎi"], apple: ["苹果", "píngguǒ"], iLikeCoffee: ["我 喜欢 喝 咖啡。", "wǒ xǐhuan hē kāfēi"],
  aCoffeePlease: ["请 给 我 一杯 咖啡。", "qǐng gěi wǒ yì bēi kāfēi"], twoTeas: ["请 给 我 两杯 茶。", "qǐng gěi wǒ liǎng bēi chá"], withMilk: ["要 加 牛奶 吗？", "yào jiā niúnǎi ma"], anythingElse: ["还 要 别的 吗？", "hái yào biéde ma"],
  thatsAll: ["就 这些， 谢谢。", "jiù zhèxiē, xièxie"], theBill: ["请 帮 我 买单。", "qǐng bāng wǒ mǎidān"], delicious: ["非常 好吃！", "fēicháng hǎochī"],
  mother: ["妈妈", "māma"], father: ["爸爸", "bàba"], sister: ["姐姐", "jiějie"], brother: ["哥哥", "gēge"], friend: ["朋友", "péngyou"],
  thisIsMother: ["这 是 我 妈妈。", "zhè shì wǒ māma"], iHaveBrother: ["我 有 一个 哥哥。", "wǒ yǒu yí ge gēge"],
  station: ["车站", "chēzhàn"], hotel: ["酒店", "jiǔdiàn"], toilet: ["洗手间", "xǐshǒujiān"], left: ["左", "zuǒ"], right: ["右", "yòu"],
  whereStation: ["车站 在 哪里？", "chēzhàn zài nǎlǐ"], itsLeft: ["在 左边。", "zài zuǒbian"],
  today: ["今天", "jīntiān"], tomorrow: ["明天", "míngtiān"], yesterday: ["昨天", "zuótiān"], now: ["现在", "xiànzài"], monday: ["星期一", "xīngqīyī"],
  whatTime: ["现在 几点？", "xiànzài jǐ diǎn"], threeOclock: ["现在 三点。", "xiànzài sān diǎn"],
};

export const ko: PhraseTable = {
  hello: ["안녕하세요", "annyeonghaseyo"], goodMorning: ["좋은 아침이에요", "joeun achimieyo"], goodEvening: ["좋은 저녁이에요", "joeun jeonyeogieyo"], goodbye: ["안녕히 가세요", "annyeonghi gaseyo"],
  howAreYou: ["어떻게 지내세요?", "eotteoke jinaeseyo"], fineThanks: ["잘 지내요, 감사합니다.", "jal jinaeyo, gamsahamnida"], seeYouTomorrow: ["내일 봐요!", "naeil bwayo"],
  whatsYourName: ["성함이 어떻게 되세요?", "seonghami eotteoke doeseyo"], myNameIs: ["제 이름은 아나예요.", "je ireumeun Anayeyo"], niceToMeet: ["만나서 반갑습니다.", "mannaseo bangapseumnida"],
  whereFrom: ["어디에서 오셨어요?", "eodieseo osyeosseoyo"], iAmFrom: ["저는 루마니아에서 왔어요.", "jeoneun Rumania-eseo wasseoyo"], doYouSpeak: ["영어 하세요?", "yeongeo haseyo"], iSpeakLittle: ["조금 할 수 있어요.", "jogeum hal su isseoyo"],
  please: ["부탁합니다", "butakamnida"], thankYou: ["감사합니다", "gamsahamnida"], youreWelcome: ["천만에요", "cheonmaneyo"], sorry: ["실례합니다", "sillyehamnida"], yes: ["네", "ne"], no: ["아니요", "aniyo"],
  iDontUnderstand: ["이해하지 못했어요.", "ihaehaji mothaesseoyo"], canYouRepeat: ["다시 한번 말씀해 주세요.", "dasi hanbeon malsseumhae juseyo"],
  one: ["하나", "hana"], two: ["둘", "dul"], three: ["셋", "set"], four: ["넷", "net"], five: ["다섯", "daseot"], ten: ["열", "yeol"], howMuch: ["얼마예요?", "eolmayeyo"],
  water: ["물", "mul"], coffee: ["커피", "keopi"], tea: ["차", "cha"], bread: ["빵", "ppang"], milk: ["우유", "uyu"], apple: ["사과", "sagwa"], iLikeCoffee: ["저는 커피를 좋아해요.", "jeoneun keopireul joahaeyo"],
  aCoffeePlease: ["커피 한 잔 주세요.", "keopi han jan juseyo"], twoTeas: ["차 두 잔 주세요.", "cha du jan juseyo"], withMilk: ["우유 넣을까요?", "uyu neoeulkkayo"], anythingElse: ["더 필요하신 거 있으세요?", "deo piryohasin geo isseuseyo"],
  thatsAll: ["그게 다예요, 감사합니다.", "geuge dayeyo, gamsahamnida"], theBill: ["계산서 주세요.", "gyesanseo juseyo"], delicious: ["정말 맛있어요!", "jeongmal masisseoyo"],
  mother: ["어머니", "eomeoni"], father: ["아버지", "abeoji"], sister: ["여동생", "yeodongsaeng"], brother: ["남동생", "namdongsaeng"], friend: ["친구", "chingu"],
  thisIsMother: ["이분은 제 어머니예요.", "ibuneun je eomeoniyeyo"], iHaveBrother: ["저는 남동생이 있어요.", "jeoneun namdongsaengi isseoyo"],
  station: ["역", "yeok"], hotel: ["호텔", "hotel"], toilet: ["화장실", "hwajangsil"], left: ["왼쪽", "oenjjok"], right: ["오른쪽", "oreunjjok"],
  whereStation: ["역이 어디예요?", "yeogi eodiyeyo"], itsLeft: ["왼쪽에 있어요.", "oenjjoge isseoyo"],
  today: ["오늘", "oneul"], tomorrow: ["내일", "naeil"], yesterday: ["어제", "eoje"], now: ["지금", "jigeum"], monday: ["월요일", "woryoil"],
  whatTime: ["지금 몇 시예요?", "jigeum myeot siyeyo"], threeOclock: ["세 시예요.", "se siyeyo"],
};

export const ar: PhraseTable = {
  hello: ["مرحبًا", "marḥaban"], goodMorning: ["صباح الخير", "ṣabāḥ al-khayr"], goodEvening: ["مساء الخير", "masāʾ al-khayr"], goodbye: ["مع السلامة", "maʿa s-salāma"],
  howAreYou: ["كيف الحال؟", "kayfa l-ḥāl"], fineThanks: ["أنا بخير، شكرًا.", "anā bi-khayr, shukran"], seeYouTomorrow: ["أراك غدًا!", "arāk ghadan"],
  whatsYourName: ["ما اسمك؟", "mā smuk"], myNameIs: ["اسمي آنا.", "ismī Ānā"], niceToMeet: ["تشرفت بمعرفتك.", "tasharraftu bi-maʿrifatik"],
  whereFrom: ["من أين أنت؟", "min ayna ant"], iAmFrom: ["أنا من رومانيا.", "anā min Rūmāniyā"], doYouSpeak: ["هل تتحدث الإنجليزية؟", "hal tataḥaddath al-ingilīziyya"], iSpeakLittle: ["أتحدث قليلًا.", "ataḥaddath qalīlan"],
  please: ["من فضلك", "min faḍlik"], thankYou: ["شكرًا", "shukran"], youreWelcome: ["عفوًا", "ʿafwan"], sorry: ["عذرًا", "ʿudhran"], yes: ["نعم", "naʿam"], no: ["لا", "lā"],
  iDontUnderstand: ["أنا لا أفهم.", "anā lā afham"], canYouRepeat: ["هل يمكنك التكرار من فضلك؟", "hal yumkinuk at-takrār min faḍlik"],
  one: ["واحد", "wāḥid"], two: ["اثنان", "ithnān"], three: ["ثلاثة", "thalātha"], four: ["أربعة", "arbaʿa"], five: ["خمسة", "khamsa"], ten: ["عشرة", "ʿashara"], howMuch: ["بكم هذا؟", "bi-kam hādhā"],
  water: ["ماء", "māʾ"], coffee: ["قهوة", "qahwa"], tea: ["شاي", "shāy"], bread: ["خبز", "khubz"], milk: ["حليب", "ḥalīb"], apple: ["تفاحة", "tuffāḥa"], iLikeCoffee: ["أنا أحب القهوة.", "anā uḥibb al-qahwa"],
  aCoffeePlease: ["فنجان قهوة من فضلك.", "finjān qahwa min faḍlik"], twoTeas: ["كوبان من الشاي من فضلك.", "kūbān min ash-shāy min faḍlik"], withMilk: ["مع الحليب؟", "maʿa l-ḥalīb"], anythingElse: ["هل تريد شيئًا آخر؟", "hal turīd shayʾan ākhar"],
  thatsAll: ["هذا كل شيء، شكرًا.", "hādhā kull shayʾ, shukran"], theBill: ["الحساب من فضلك.", "al-ḥisāb min faḍlik"], delicious: ["إنه لذيذ جدًا!", "innahu ladhīdh jiddan"],
  mother: ["أم", "umm"], father: ["أب", "ab"], sister: ["أخت", "ukht"], brother: ["أخ", "akh"], friend: ["صديق", "ṣadīq"],
  thisIsMother: ["هذه هي أمي.", "hādhihi hiya ummī"], iHaveBrother: ["لدي أخ واحد.", "ladayya akh wāḥid"],
  station: ["محطة", "maḥaṭṭa"], hotel: ["فندق", "funduq"], toilet: ["حمام", "ḥammām"], left: ["يسار", "yasār"], right: ["يمين", "yamīn"],
  whereStation: ["أين توجد المحطة؟", "ayna tūjad al-maḥaṭṭa"], itsLeft: ["إنها على اليسار.", "innahā ʿalā l-yasār"],
  today: ["اليوم", "al-yawm"], tomorrow: ["غدًا", "ghadan"], yesterday: ["أمس", "ams"], now: ["الآن", "al-ān"], monday: ["الاثنين", "al-ithnayn"],
  whatTime: ["كم الساعة الآن؟", "kam as-sāʿa l-ān"], threeOclock: ["الساعة الثالثة.", "as-sāʿa th-thālitha"],
};

export const ru: PhraseTable = {
  hello: ["Здравствуйте", "zdrávstvuyte"], goodMorning: ["Доброе утро", "dóbroye útro"], goodEvening: ["Добрый вечер", "dóbryy vécher"], goodbye: ["До свидания", "do svidániya"],
  howAreYou: ["Как у вас дела?", "kak u vas delá"], fineThanks: ["Хорошо, спасибо.", "khoroshó, spasíbo"], seeYouTomorrow: ["До завтра!", "do závtra"],
  whatsYourName: ["Как вас зовут?", "kak vas zovút"], myNameIs: ["Меня зовут Ана.", "menyá zovút Ána"], niceToMeet: ["Очень приятно.", "óchen priyátno"],
  whereFrom: ["Откуда вы?", "otkúda vy"], iAmFrom: ["Я из Румынии.", "ya iz Rumýnii"], doYouSpeak: ["Вы говорите по-английски?", "vy govoríte po-anglíyski"], iSpeakLittle: ["Я немного говорю.", "ya nemnógo govoryú"],
  please: ["Пожалуйста", "pozháluysta"], thankYou: ["Спасибо", "spasíbo"], youreWelcome: ["Не за что", "né za chto"], sorry: ["Извините", "izviníte"], yes: ["Да", "da"], no: ["Нет", "nyet"],
  iDontUnderstand: ["Я не понимаю.", "ya ne ponimáyu"], canYouRepeat: ["Повторите, пожалуйста.", "povtoríte, pozháluysta"],
  one: ["Один", "odín"], two: ["Два", "dva"], three: ["Три", "tri"], four: ["Четыре", "chetýre"], five: ["Пять", "pyat'"], ten: ["Десять", "désyat'"], howMuch: ["Сколько это стоит?", "skól'ko éto stóit"],
  water: ["Вода", "vodá"], coffee: ["Кофе", "kófe"], tea: ["Чай", "chay"], bread: ["Хлеб", "khleb"], milk: ["Молоко", "molokó"], apple: ["Яблоко", "yábloko"], iLikeCoffee: ["Я люблю кофе.", "ya lyublyú kófe"],
  aCoffeePlease: ["Один кофе, пожалуйста.", "odín kófe, pozháluysta"], twoTeas: ["Два чая, пожалуйста.", "dva cháya, pozháluysta"], withMilk: ["С молоком?", "s molokóm"], anythingElse: ["Что-нибудь ещё?", "chtó-nibud' yeshchyó"],
  thatsAll: ["Это всё, спасибо.", "éto vsyo, spasíbo"], theBill: ["Счёт, пожалуйста.", "schyot, pozháluysta"], delicious: ["Это очень вкусно!", "éto óchen' vkúsno"],
  mother: ["Мать", "mat'"], father: ["Отец", "otéts"], sister: ["Сестра", "sestrá"], brother: ["Брат", "brat"], friend: ["Друг", "drug"],
  thisIsMother: ["Это моя мама.", "éto moyá máma"], iHaveBrother: ["У меня есть брат.", "u menyá yest' brat"],
  station: ["Вокзал", "vokzál"], hotel: ["Гостиница", "gostínitsa"], toilet: ["Туалет", "tualét"], left: ["Налево", "nalévo"], right: ["Направо", "naprávo"],
  whereStation: ["Где находится вокзал?", "gde nakhóditsya vokzál"], itsLeft: ["Это слева.", "éto sléva"],
  today: ["Сегодня", "segódnya"], tomorrow: ["Завтра", "závtra"], yesterday: ["Вчера", "vcherá"], now: ["Сейчас", "seychás"], monday: ["Понедельник", "ponedél'nik"],
  whatTime: ["Который час?", "kotóryy chas"], threeOclock: ["Три часа.", "tri chasá"],
};
