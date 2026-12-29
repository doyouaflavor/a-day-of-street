/** 結局稱號 = 前綴（買得不甘願的人數）＋ 中段（成交人數）＋ 後綴（總分或特殊組合） */

const FIRST_NAMES = ['', '街頭的', '隨風而逝的', '自由的'];
const FIRST_NAME_MANY_BAD = '可憐的';
const MIDDLE_NAMES = ['吟遊', '噴水', '絕地', '神秘', '做好做滿', '天使'];

// 總分上限（含）對應的後綴。舊版剛好 1000 分時哪一段都不算，稱號會缺後半；
// 其他分界（1500、2000、2500）都是「剛好等於」算在較低那段，所以 1000 也比照算「小販」。
const LAST_NAMES = [
    [1000, '小販'],
    [1500, '商人'],
    [2000, '走路工'],
    [2500, '逃給'],
    [Infinity, '總裁'],
];
const SECRET_LAST_NAME = '校長';
const SECRET_CHOICES = {0: 'A', 1: 'A', 3: 'A', 4: 'A', 5: 'B'}; // 題目索引 → 選項；第三題不限

export function getFinalTitle(game){
    const first = game.countBadMindPeople >= 20
        ? FIRST_NAME_MANY_BAD
        : FIRST_NAMES[game.countBadMindPeople % 4];
    const middle = MIDDLE_NAMES[game.countDealedPeople % 6];
    const isSecret = Object.entries(SECRET_CHOICES)
        .every(([index, name]) => game.selected[index].option.name === name);
    const last = isSecret
        ? SECRET_LAST_NAME
        : LAST_NAMES.find(([max]) => game.total_score <= max)[1];
    return first + middle + last;
}
