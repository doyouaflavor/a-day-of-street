/**
 * 結局：三個章、稱號，以及一句這一局的回顧。
 * 稱號依「這一局怎麼過的」決定，從上往下取第一個符合的；門檻是遊戲設定（見 rules.js 與 tools/simulate.mjs）。
 */
import {RULES} from './rules.js';

// 隱藏組合：題目索引 → 選項；第三題不限（沿用舊版的彩蛋）
const SECRET_CHOICES = {0: 'A', 1: 'A', 3: 'A', 4: 'A', 5: 'B'};

/** 三個章。seal 是章上的一個字。 */
export function getStamps(game){
    const {stamps} = RULES;
    return [
        {
            key: 'lights', seal: '燈', name: '點亮街頭',
            goal: `點亮 ${stamps.lights} 盞燈`,
            text: `客人買得甘願，點亮了 ${game.lights} 盞燈`,
            now: `這次 ${game.lights} 盞`,
            done: game.lights >= stamps.lights,
        },
        {
            key: 'regulars', seal: '熟', name: '有人記得你',
            goal: `認識 ${stamps.regulars} 位熟客`,
            text: `認識了 ${game.regulars} 位熟客`,
            now: `這次 ${game.regulars} 位`,
            done: game.regulars >= stamps.regulars,
        },
        {
            key: 'calm', seal: '穩', name: '看得懂臉色',
            goal: `被嚷嚷不超過 ${stamps.yells} 次`,
            text: game.countRedeyeYellPeople ? `被嚷嚷 ${game.countRedeyeYellPeople} 次` : '沒有被嚷嚷過',
            now: `這次 ${game.countRedeyeYellPeople} 次`,
            done: game.countRedeyeYellPeople <= stamps.yells,
        },
    ];
}

/** 所有稱號，依優先順序。test(game, stamps) 符合就用；why(game) 是結局上的說明。 */
export const TITLES = [
    {
        key: 'principal', title: '街頭校長', hidden: true,
        test: game => Object.entries(SECRET_CHOICES)
            .every(([index, name]) => game.selected[index]?.option.name === name),
        why: () => '你找到了隱藏的組合',
    },
    {
        key: 'full', title: '做好做滿的頭家',
        test: game => game.countDealedPeople >= 85,
        why: game => `一天成交了 ${game.countDealedPeople} 次`,
    },
    {
        key: 'chorus', title: '一呼百應的頭家',
        test: game => game.groupCalls >= 18,
        why: game => `有 ${game.groupCalls} 次一聲就叫來好幾位`,
    },
    {
        key: 'lighter', title: '點亮街頭的人',
        test: (game, stamps) => stamps.every(({done}) => done),
        why: () => '三個章都蓋到了',
    },
    {
        key: 'waited', title: '有人等的攤位',
        test: game => game.countRegularDeals >= 10,
        why: game => `熟客回來找了你 ${game.countRegularDeals} 次`,
    },
    {
        key: 'back', title: '收了攤又回來的人',
        test: game => game.policeVisits >= 2,
        why: game => `被關切了 ${game.policeVisits} 次，還是把這一天做完`,
    },
    {
        key: 'spoken', title: '把難處說出口的人',
        test: game => game.build.sympathy === true && game.countBadMindPeople >= 6,
        why: game => `今天有 ${game.countBadMindPeople} 位客人買得不太甘願`,
    },
    {
        key: 'reader', title: '看得懂臉色的頭家',
        test: game => game.countRedeyeYellPeople === 0 && game.countDealedPeople >= 30,
        why: () => '整天沒有被嚷嚷過',
    },
    {
        key: 'wind', title: '隨風而逝的小販',
        test: game => game.countMissPeople > game.countDealedPeople,
        why: game => `有 ${game.countMissPeople} 位看見了你，卻沒等到你開口`,
    },
    {
        key: 'out', title: '今天也出門了的人',
        test: () => true,
        why: () => '把這一天好好做完了',
    },
];

export function getResult(game){
    const stamps = getStamps(game);
    const found = TITLES.find(({test}) => test(game, stamps));
    return {
        key: found.key,
        title: found.title,
        why: found.why(game),
        stamps,
        recap: `今天有 ${game.allPeopleCount} 個人從你面前走過，其中 ${game.countDealedPeople} 次有人停下來買了東西。`,
    };
}
