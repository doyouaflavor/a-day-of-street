/**
 * 無畫面模擬：用幾種「玩家」跑很多局，看各種選項組合的收入、熟客、嚷嚷次數有沒有失衡。
 *   node tools/simulate.mjs            每種玩家 × 每種組合各跑 12 局
 *   node tools/simulate.mjs 40         每種組合跑 40 局
 *   node tools/simulate.mjs 40 mobile  用手機直拿的畫面大小
 *
 * 玩家：
 * - spam    一直連點，什麼都不看
 * - reflex  看到有人「看見」就點（反應約 0.3 秒），有人眼紅就不點
 * - patient 會等人多一點再叫、有人在打量時搶先叫、客人想聊天時先不叫
 * 模擬的是固定策略，不等於真人；數值定案前仍要實際玩。
 */
import {Game} from '../js/game.js';
import {computeWorld} from '../js/world.js';
import {createQuestions} from '../js/data.js';
import {SEGMENTS, SEGMENT_STEPS} from '../js/rules.js';

const runs = Number(process.argv[2]) || 12;
const mobile = process.argv[3] === 'mobile';
const world = mobile ? computeWorld(375, 667) : computeWorld(1280, 800);

function mulberry32(seed){
    return () => {
        seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

const POLICIES = {
    spam: () => () => true,
    reflex(){
        let wait = -1;
        return game => {
            const saw = game.people.some(p => p.state === 'saw');
            const red = game.people.some(p => p.state === 'redeye' && p.total - p.timer > 6);
            if(!saw || red){ wait = -1; return false; }
            if(wait < 0) wait = 9;
            return --wait <= 0;
        };
    },
    patient(){
        let wait = -1;
        return game => {
            const saws = game.people.filter(p => p.state === 'saw');
            const red = game.people.some(p => p.state === 'redeye' && p.total - p.timer > 6);
            if(!saws.length || red){ wait = -1; return false; }
            const urgent = saws.some(p => p.left < 0.4);
            const hmm = game.people.some(p => p.state === 'hmm');
            const chat = game.people.find(p => p.state === 'chat');
            const want = urgent || hmm || (saws.length >= 2 && !chat)
                || (saws.length >= 1 && !chat && game.rates.newPeople < 0.03);
            if(chat && !saws.some(p => p.left < 0.25)){ wait = -1; return false; }
            if(!want){ wait = -1; return false; }
            if(wait < 0) wait = 6;
            return --wait <= 0;
        };
    },
};

function play(choices, policyName, seed){
    const rng = mulberry32(seed);
    const hooks = {stateChanged(){}, render(){}, sound(){}, stopSound(){}, fx(){}, tutorial(){}, finished(){}};
    const game = new Game(world, hooks, {rng, skipTutorial: true});
    const policy = POLICIES[policyName]();
    game.start('模擬');
    for(let i = 0; i < SEGMENTS; i++){
        const option = game.question.options.find(o => o.name === choices[i]);
        if(!option || game.isLocked(option)) return null;
        game.choose(option);
        game.next();
        for(let s = 0; s < SEGMENT_STEPS + 5 && game.state === 'street'; s++){
            if(policy(game)) game.shout();
            game.step();
        }
    }
    if(game.state !== 'ending') throw new Error('沒有走到結局：' + choices.join('') + ' ' + game.state);
    return game;
}

const letters = createQuestions().map(q => q.options.map(o => o.name));
function* combos(prefix = []){
    if(prefix.length === letters.length){ yield prefix; return; }
    for(const letter of letters[prefix.length]) yield* combos([...prefix, letter]);
}

const FIELDS = {
    income: g => g.income, deals: g => g.countDealedPeople, lights: g => g.lights,
    regulars: g => g.regulars, regDeals: g => g.countRegularDeals, yells: g => g.countRedeyeYellPeople,
    police: g => g.policeVisits, miss: g => g.countMissPeople, shouts: g => g.shouts,
    group: g => g.groupCalls, people: g => g.allPeopleCount,
};
const mean = list => list.reduce((a, b) => a + b, 0) / (list.length || 1);
const pad = (value, width) => String(value).padStart(width);

const all = {}; // policy → [{choices, game}]
let seed = 1;
for(const policyName of Object.keys(POLICIES)){
    all[policyName] = [];
    for(const choices of combos()){
        for(let i = 0; i < runs; i++){
            const game = play(choices, policyName, seed++);
            if(!game) break;
            all[policyName].push({choices, game});
        }
    }
}

console.log(`畫面 ${world.width}×${world.height}${mobile ? '（手機）' : ''}，每種組合 ${runs} 局，共 ${all.reflex.length} 局／玩家\n`);
console.log('玩家      ' + Object.keys(FIELDS).map(k => pad(k, 9)).join(''));
for(const [policyName, list] of Object.entries(all)){
    console.log(policyName.padEnd(10) + Object.values(FIELDS).map(f => pad(mean(list.map(({game}) => f(game))).toFixed(1), 9)).join(''));
}

for(const policyName of ['reflex', 'patient']){
    const list = all[policyName];
    console.log(`\n【${policyName}】每個選項的平均（其他題取所有可行組合）`);
    console.log('選項            income  deals lights regulars yells police  miss');
    createQuestions().forEach((question, q) => {
        for(const option of question.options){
            const sub = list.filter(({choices}) => choices[q] === option.name).map(({game}) => game);
            if(!sub.length) continue;
            const cols = ['income', 'deals', 'lights', 'regulars', 'yells', 'police', 'miss']
                .map(k => pad(mean(sub.map(FIELDS[k])).toFixed(k === 'income' ? 0 : 1), 7)).join('');
            console.log(`Q${q + 1}${option.name} ${option.value.padEnd(6, '　')}${cols}`);
        }
    });
}

for(const policyName of Object.keys(POLICIES)){
    const list = all[policyName];
    const stampRate = [0, 1, 2].map(i => mean(list.map(({game}) => game.result.stamps[i].done ? 1 : 0)));
    const titles = {};
    for(const {game} of list) titles[game.result.title] = (titles[game.result.title] || 0) + 1;
    console.log(`\n【${policyName}】三個章達成率：` + stampRate.map(r => Math.round(r * 100) + '%').join('、'));
    console.log(Object.entries(titles).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${Math.round(n / list.length * 100)}%`).join('；'));
}

const byCombo = {};
for(const {choices, game} of all.patient){
    (byCombo[choices.join('')] ||= []).push(game.income);
}
const ranked = Object.entries(byCombo).map(([k, v]) => [k, Math.round(mean(v))]).sort((a, b) => b[1] - a[1]);
console.log('\n【patient】收入最高的組合：' + ranked.slice(0, 6).map(([k, v]) => `${k} ${v}`).join('、'));
console.log('【patient】收入最低的組合：' + ranked.slice(-6).map(([k, v]) => `${k} ${v}`).join('、'));
