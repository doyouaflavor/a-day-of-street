/**
 * 所有可以調的數值都在這裡。單位「步」是一個遊戲步（1/30 秒）。
 * 這些都是遊戲設定，不是田野調查的數據；畫面上不要把它們寫成事實。
 * 改完請跑 `node tools/simulate.mjs` 看各種組合與玩法的收入有沒有失衡。
 */
export const STEPS_PER_SECOND = 30;
export const STEP_MS = 1000 / STEPS_PER_SECOND;
export const SEGMENTS = 6;                               // 一局有幾段街頭
export const SEGMENT_STEPS = 30 * STEPS_PER_SECOND;      // 每段 30 秒
export const WARNING_STEPS = 3 * STEPS_PER_SECOND;       // 進入下一題前幾秒出現預告

export const RULES = {
    // 每一步、每一位路人的機率
    base: {
        newPeople: 0.034,    // 有新的路人走進來
        saw: 0.003,          // 路過的人「看見」你（選項的加成加在這上面，再一起乘 sawScale）
        redeye: 0.004,      // 路過的人開始打量你（之後會眼紅）
        move: 0.01,          // 站著的人換個位置
        idleToLeave: 0.02,   // 路過的人離開
        mindToGood: 0.97,    // 成交時買得甘願
    },
    sawScale: 0.8,           // 「看見」機率的總倍率，調整整體節奏用
    startPrice: 10,
    openingPeople: 3,        // 一天剛開始時，街上已經有幾位路人          // 還沒選商品前，一筆成交的金額

    // 叫賣
    shoutCooldown: 48,       // 喊完要喘口氣
    emptyShout: 0.5,         // 沒有人在看卻叫賣：有這個機率引來一位路人打量你
    callSpeed: 8,            // 被叫到的人走過來的速度（一般路人是 3–7）
    callSpacing: 46,         // 同時走來的人，彼此錯開的距離

    // 路人的三種倒數
    sawSteps: [54, 104],     // 「看見」持續多久
    hmmSteps: 26,            // 打量多久之後變成眼紅（這段時間叫賣還是安全的）
    redeyeSteps: [60, 90],   // 眼紅持續多久
    yellSteps: 30,           // 嚷嚷多久才離開

    // 一聲叫到兩位以上：街上變熱鬧，更多人注意到你
    crowd: {steps: 110, saw: 1.5, sawBig: 1.9, bigAt: 3},

    // 熟客：買得甘願的人偶爾會想聊兩句，聊完就記得你
    chat: {chance: 0.2, steps: 90},
    regular: {
        cap: 6,
        returnChance: 0.7,   // 每一段，每位熟客回來的機率
        visitWindow: [60, 720],
    },

    // 眼紅的人嚷嚷的次數累積到這個數字，就會有警察來關切，要先收攤避一避
    strikes: 3,
    policeSteps: 150,

    // 選項帶來的特殊效果
    flowerScent: 0.35,       // 玉蘭花：成交時，最近的路人被花香吸引的機率
    lotteryAgain: 0.3,       // 彩券：客人再買一張的機率
    gumWalkIn: 0.65,          // 口香糖：看見的人不用叫賣就自己走過來的機率
    loud: {saw: 0.5, hmm: 0.06}, // 大聲叫賣：每喊一聲，路過的人看見你／開始打量你的機率
    sympathy: {start: 3.2, perDeal: 0.04, floor: 1, mindToGood: 0.6},
    noSympathy: {saw: 1.2, returnChance: 1, extraVisit: false},

    // 場地的節奏
    mrt: {every: 240, announce: 30, size: 5},          // 車站：每隔一陣子出站一波人
    road: {cycle: 270, red: 100, saw: 3},              // 馬路：紅燈時大家停下來

    // 結局的三個章
    stamps: {lights: 50, regulars: 4, yells: 1},
};

/**
 * 一天六段的天色與天氣。event 的 from、to 是該段開始後的秒數。
 * people：路人數量的倍率；cooldown：喘氣時間的倍率；speed：路人走路速度的倍率。
 */
export const PHASES = [
    {key: 'dawn', name: '清晨', people: 0.95},
    {key: 'morning', name: '上午', people: 1},
    {key: 'noon', name: '正午', people: 1,
        event: {type: 'heat', name: '悶熱', hint: '天氣好熱，喊完要喘比較久', from: 8, to: 22, cooldown: 1.45}},
    {key: 'afternoon', name: '午後', people: 1,
        event: {type: 'rain', name: '雷陣雨', hint: '下雨了，路上的人變少、走得也快', from: 6, to: 18, people: 0.45, speed: 1.35}},
    {key: 'dusk', name: '傍晚', people: 1,
        event: {type: 'rush', name: '下班人潮', hint: '下班時間，人變多了', from: 5, to: 25, people: 1.6}},
    {key: 'night', name: '入夜', people: 1},
];
