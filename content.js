/* ============================================================
   أبو القطط — content: texts, palette, monsters, level specs
   ============================================================ */
'use strict';

const I18N = {
  ar: {
    dir: 'rtl',
    tag: 'كل قطة بتقع، الأب بيكبر',
    play: 'العب',
    levels: 'المستويات',
    howto: 'طريقة اللعب',
    chooseLevel: 'اختار المستوى',
    back: 'رجوع',
    resume: 'كمّل',
    restart: 'من الأول',
    menu: 'القائمة',
    paused: 'وقف مؤقت',
    levelDone: 'خلصت المستوى',
    next: 'اللي بعده',
    victoryTitle: 'خلصت الجولة',
    victoryText: 'قتلت أم الوحوش، والجيش وصل لآخر الجبل. تقدر تكمّل في الوضع اللا نهائي: موجات من غير آخر، والقوة بتتراكم من مستوى للتاني.',
    endless: 'الوضع اللا نهائي',
    hearts: 'القلوب',
    army: 'الجيش',
    power: 'القوة',
    level: 'مستوى',
    rotate: 'لف الموبايل بالعرض عشان تلعب',
    credit: 'لعبة ويب — تشتغل أوفلاين',
    ctlJumpT: 'النطة',
    ctlJump: 'دوسة واحدة. طول الدوسة بيحدد ارتفاع النطة: دوسة سريعة نطة قصيرة، ودوسة لـ0.25 ثانية نطة كاملة.',
    ctlSlamT: 'الانقضاض',
    ctlSlam: 'وأنت في الهوا اسحب لتحت. الأب بينزل بسرعة ويعمل دبّة على الأرض، ضرر مضاعف في دايرة قطرها 120 بكسل، وبيوقف الوحوش الأرضية ثانية.',
    ctlRoarT: 'الزئير',
    ctlRoar: 'اسحب لفوق واستمر. الجيش بيرجع يلتم حواليك وبيسيب الهجوم. أول ما تشيل صباعك بيهجم تاني.',
    ctlArmyT: 'الجيش',
    ctlArmy: 'القطط بتمشي وراك في طابور وتهجم لوحدها على أقرب وحش. كل قطة بتموت بتديك نقطة قوة.',
    ctlPowerT: 'القوة',
    ctlPower: 'كل نقطة بتكبّرك وتزوّد ضررك. كل 10 نقط بتزود قلب. السقف 30 نقطة في المستوى.',
    ctlKeysT: 'على الكمبيوتر',
    ctlKeys: 'Space أو كليك للنطة، سهم تحت أو S للانقضاض، سهم فوق أو W مع الاستمرار للزئير.',
    zone1: 'الوادي',
    zone2: 'الغابة',
    zone3: 'الجبل',
    wave: 'موجة',
    births: 'ولادات',
    gate: 'البوابة',
    youDied: 'الأب تعب',
    backToCheckpoint: 'رجوع لنقطة الحفظ',
    bossName: 'أم الوحوش',
    bossIncoming: 'أم الوحوش جاية',
    cleared: 'خلصتها',
    locked: 'مقفول',
    m_thorny: 'الشوكي',
    m_crawler: 'الزاحف',
    m_flyer: 'الطاير',
    m_stone: 'الحجري',
    m_springer: 'النابض',
    m_boss: 'أم الوحوش',
    m_mini: 'زاحف صغير',
    statArmy: 'أكبر جيش',
    statPower: 'القوة',
    statTime: 'الوقت',
    newRecord: 'أحسن نتيجة',
    hint1: 'دوس عشان تنط فوق الحاجز',
    hint2: 'اسحب لتحت في الهوا للانقضاض',
    hint3: 'اسحب لفوق واستمر للزئير',
    hint4: 'لمس الأنثى عشان تولد 5 قطط',
    music: 'الموسيقى',
    sound: 'الصوت',
    on: 'شغال',
    off: 'مقفول',
    total: 'المجموع'
  },
  en: {
    dir: 'ltr',
    tag: 'Every kitten that falls makes the father stronger',
    play: 'Play',
    levels: 'Levels',
    howto: 'How to play',
    chooseLevel: 'Choose a level',
    back: 'Back',
    resume: 'Resume',
    restart: 'Restart',
    menu: 'Menu',
    paused: 'Paused',
    levelDone: 'Level cleared',
    next: 'Next',
    victoryTitle: 'Run complete',
    victoryText: 'The Mother of Monsters is down and the army reached the end of the mountain. Endless mode is open: waves with no finish, and power carries over.',
    endless: 'Endless mode',
    hearts: 'Hearts',
    army: 'Army',
    power: 'Power',
    level: 'Level',
    rotate: 'Turn your phone sideways to play',
    credit: 'A web game — plays offline',
    ctlJumpT: 'Jump',
    ctlJump: 'One tap. How long you hold sets the height: a quick tap is a short hop, holding 0.25s gives the full jump.',
    ctlSlamT: 'Slam',
    ctlSlam: 'While in the air, swipe down. The father drops fast and pounds the ground, double damage in a 120px circle, and stuns ground monsters for a second.',
    ctlRoarT: 'Roar',
    ctlRoar: 'Swipe up and keep holding. The army gathers around you and stops attacking. Let go and it charges back in.',
    ctlArmyT: 'The army',
    ctlArmy: 'Kittens follow in a queue and attack the nearest monster on their own. Every kitten that dies gives the father a power point.',
    ctlPowerT: 'Power',
    ctlPower: 'Each point makes him bigger and hits harder. Every 10 points adds a heart. The cap is 30 points per level.',
    ctlKeysT: 'On desktop',
    ctlKeys: 'Space or click to jump, Down or S to slam, Up or W held to roar.',
    zone1: 'The Valley',
    zone2: 'The Forest',
    zone3: 'The Mountain',
    wave: 'Wave',
    births: 'Births',
    gate: 'Gate',
    youDied: 'The father is worn out',
    backToCheckpoint: 'Back to the checkpoint',
    bossName: 'Mother of Monsters',
    bossIncoming: 'The Mother of Monsters is coming',
    cleared: 'Cleared',
    locked: 'Locked',
    m_thorny: 'Thornback',
    m_crawler: 'Crawler',
    m_flyer: 'Snatcher',
    m_stone: 'Stonehide',
    m_springer: 'Springer',
    m_boss: 'Mother of Monsters',
    m_mini: 'Small crawler',
    statArmy: 'Biggest army',
    statPower: 'Power',
    statTime: 'Time',
    newRecord: 'Best score',
    hint1: 'Tap to jump over the barrier',
    hint2: 'Swipe down in the air to slam',
    hint3: 'Swipe up and hold to roar',
    hint4: 'Touch the female to birth 5 kittens',
    music: 'Music',
    sound: 'Sound',
    on: 'On',
    off: 'Off',
    total: 'Total'
  }
};

/* 12 fixed kitten colours — none of them appears on the father or the mothers */
const KITTEN_COLORS = [
  '#8b5a2b', // chocolate
  '#f3e2c0', // cream
  '#e0b878', // sand
  '#c8813f', // cinnamon
  '#d98c4a', // copper
  '#5a5f6b', // pale charcoal
  '#7d93a8', // blue grey
  '#b6a4d8', // lavender
  '#c9b458', // mustard
  '#8a9a5b', // olive
  '#e8735f', // coral
  '#3fa7a0'  // teal
];

const KITTEN_PATTERNS = ['stripes', 'spots', 'socks'];

const MOTHER_COLORS = ['#f4f4f4', '#9aa0a6', '#33363d', '#dff3ff'];
const FATHER_COLOR = '#f08a24';
const FATHER_STRIPE = '#c96a12';

const MONSTERS = {
  thorny:   { hp: 20,  speed: 95,  dmg: 10, range: 50,  rate: 1.2, color: '#7b5ea7', dark: '#4a3468', name: 'm_thorny' },
  crawler:  { hp: 15,  speed: 195, dmg: 10, range: 50,  rate: 1.2, color: '#4f9d69', dark: '#2f6b43', name: 'm_crawler' },
  flyer:    { hp: 12,  speed: 160, dmg: 10, range: 60,  rate: 4.0, color: '#4a90d9', dark: '#2b5d95', name: 'm_flyer' },
  stone:    { hp: 90,  speed: 62,  dmg: 25, range: 100, rate: 2.5, color: '#8a8f98', dark: '#565b64', name: 'm_stone' },
  springer: { hp: 18,  speed: 175, dmg: 10, range: 60,  rate: 2.0, color: '#d96a4a', dark: '#9c422a', name: 'm_springer' },
  mini:     { hp: 8,   speed: 210, dmg: 10, range: 50,  rate: 1.2, color: '#7cc48f', dark: '#3f7d55', name: 'm_mini' },
  boss:     { hp: 600, speed: 80,  dmg: 25, range: 150, rate: 2.0, color: '#5b3a63', dark: '#331e39', name: 'm_boss' }
};

/* Each level: zone (0 valley, 1 forest, 2 mountain), how many births,
   which monsters spawn, and a couple of per-level twists. */
const LEVEL_SPECS = [
  { zone: 0, births: 2, types: ['thorny'], obstacles: 4, pits: 1, speed: 1.0, hint: 'hint1' },
  { zone: 0, births: 2, types: ['crawler'], obstacles: 5, pits: 1, speed: 1.0, hint: 'hint3' },
  { zone: 0, births: 2, types: ['flyer'], obstacles: 6, pits: 2, speed: 1.0, hint: 'hint2' },
  { zone: 0, births: 2, types: ['stone', 'thorny'], obstacles: 7, pits: 2, speed: 1.0, hint: 'hint4' },
  { zone: 1, births: 3, types: ['springer', 'crawler'], obstacles: 8, pits: 3, speed: 1.0 },
  { zone: 1, births: 3, types: ['flyer', 'stone'], obstacles: 9, pits: 3, speed: 1.0 },
  { zone: 1, births: 3, types: ['thorny', 'crawler', 'flyer', 'stone', 'springer'], obstacles: 10, pits: 4, speed: 1.0 },
  { zone: 2, births: 3, types: ['thorny', 'crawler', 'springer'], obstacles: 11, pits: 4, speed: 1.0, moving: true },
  { zone: 2, births: 3, types: ['thorny', 'crawler', 'flyer', 'stone', 'springer'], obstacles: 12, pits: 4, speed: 1.25 },
  { zone: 2, births: 3, types: ['thorny', 'crawler', 'flyer', 'stone', 'springer'], obstacles: 8, pits: 2, speed: 1.0, boss: true }
];

const ZONES = [
  { sky: ['#8fd3f4', '#c9f0ff'], hill: '#79b86a', hill2: '#5e9e52', ground: '#4a7a3f', groundTop: '#63a052', fog: 'rgba(180,230,255,.25)', music: 0 },
  { sky: ['#4f7a5c', '#a8d9a0'], hill: '#3f6b4a', hill2: '#2f5238', ground: '#2e4a33', groundTop: '#3f6b45', fog: 'rgba(120,200,150,.18)', music: 1 },
  { sky: ['#7d9bc4', '#dfe9f5'], hill: '#6c7f9c', hill2: '#4f6076', ground: '#4a5262', groundTop: '#67718a', fog: 'rgba(220,235,255,.22)', music: 2 }
];
