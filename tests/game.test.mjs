/**
 * 規則的自動測試。不需要安裝任何東西：node --test tests/
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../js/game.js';
import {Person} from '../js/person.js';
import {computeWorld} from '../js/world.js';
import {createQuestions, createBuild} from '../js/data.js';
import {getResult, getStamps, TITLES} from '../js/title.js';
import {RULES, PHASES, SEGMENTS, SEGMENT_STEPS, WARNING_STEPS} from '../js/rules.js';

function seeded(seed){
    return () => {
        seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}

/** 建一局已經跳過教學的遊戲；events 會記下所有 fx。 */
function newGame({seed = 1, rng} = {}){
    const events = [];
    const hooks = {
        stateChanged(){}, render(){}, sound(){}, stopSound(){}, tutorial(){}, finished(){},
        fx: (type, data) => events.push({type, ...data}),
    };
    const game = new Game(computeWorld(1280, 800), hooks, {rng: rng ?? seeded(seed), skipTutorial: true});
    game.events = events;
    return game;
}

/** 選到第 count 題並進入街頭，不跑任何一步。 */
function enterStreet(game, choices){
    game.start('測試');
    choices.split('').forEach((name, i) => {
        if(i > 0) game.endSegment();
        game.choose(game.question.options.find(option => option.name === name));
        game.next();
    });
}

/** 在街道範圍裡放一位指定狀態的路人。 */
function place(game, state, steps = 60, x = 200){
    const person = new Person(++game.allPeopleCount, x, game.world.region.top + 50, () => 0.5);
    if(state !== 'idle') person.wait(state, steps);
    game.people.push(person);
    return person;
}

function playAll(game, choices, policy){
    game.start('測試');
    for(const name of choices){
        game.choose(game.question.options.find(option => option.name === name));
        game.next();
        for(let s = 0; s < SEGMENT_STEPS + 5 && game.state === 'street'; s++){
            if(policy(game)) game.shout();
            game.step();
        }
    }
}

const reflex = game => game.people.some(p => p.state === 'saw') && !game.people.some(p => p.state === 'redeye');

test('題目：六題，每個選項都有效果說明', () => {
    const questions = createQuestions();
    assert.equal(questions.length, SEGMENTS);
    assert.equal(PHASES.length, SEGMENTS);
    for(const question of questions){
        assert.ok(question.information.length > 50);
        for(const option of question.options){
            assert.ok(option.effectInfo);
            assert.equal(typeof option.effect, 'function');
        }
    }
});

test('選項的限制：彩券只有身障者能選；日用品與夜市要加入集團', () => {
    const [, , products, venues] = createQuestions();
    const option = (list, name) => list.options.find(o => o.name === name);
    const build = createBuild();
    build.role = 2;
    build.group = false;
    assert.equal(option(products, 'D').requires(build), false);
    assert.equal(option(products, 'C').requires(build), false);
    assert.equal(option(venues, 'C').requires(build), false);
    build.role = 1;
    build.group = true;
    assert.equal(option(products, 'D').requires(build), true);
    assert.equal(option(products, 'C').requires(build), true);
    assert.equal(option(venues, 'C').requires(build), true);
});

test('不能選被鎖住的選項', () => {
    const game = newGame();
    enterStreet(game, 'BA');
    game.endSegment();
    const lottery = game.question.options.find(o => o.name === 'D');
    assert.equal(game.isLocked(lottery), true);
    game.choose(lottery);
    assert.equal(game.state, 'question');
    assert.equal(game.selected.length, 2);
});

test('一聲叫賣會叫來所有看見的人，然後要喘口氣', () => {
    const game = newGame();
    enterStreet(game, 'A');
    const a = place(game, 'saw'), b = place(game, 'saw', 60, 500), c = place(game, 'idle', 0, 700);
    game.shout();
    assert.equal(a.state, 'walk-deal');
    assert.equal(b.state, 'walk-deal');
    assert.equal(c.state, 'idle');
    assert.notDeepEqual(a.target, b.target, '兩個人不會站在同一點');
    assert.equal(game.cooldown, RULES.shoutCooldown);
    assert.equal(game.groupCalls, 1);
    assert.ok(game.crowdSteps > 0, '一次來兩位，街上變熱鬧');

    const d = place(game, 'saw');
    game.shout();
    assert.equal(d.state, 'saw', '還在喘，叫不到人');
    assert.equal(game.events.at(-1).type, 'tired');
    assert.equal(game.shouts, 1);
});

test('有人眼紅時叫賣：想買的人被嚇跑，記一次嚷嚷', () => {
    const game = newGame();
    enterStreet(game, 'A');
    const buyer = place(game, 'saw');
    const jealous = place(game, 'redeye', 60, 500);
    game.shout();
    assert.equal(buyer.state, 'leave');
    assert.equal(buyer.mind, 'bad');
    assert.equal(jealous.state, 'yell');
    assert.equal(game.strikes, 1);
    assert.equal(game.countRedeyeYellPeople, 1);
    assert.equal(game.countGetOutPeople, 1);
});

test('還在打量（還沒眼紅）時叫賣是安全的', () => {
    const game = newGame();
    enterStreet(game, 'A');
    const buyer = place(game, 'saw');
    place(game, 'hmm', 20, 500);
    game.shout();
    assert.equal(buyer.state, 'walk-deal');
    assert.equal(game.strikes, 0);
});

test('被嚷嚷到上限：警察來關切，要先收攤，收攤時不能叫賣', () => {
    const game = newGame();
    enterStreet(game, 'A');
    for(let i = 0; i < RULES.strikes; i++){
        game.cooldown = 0;
        game.people = [];
        place(game, 'redeye');
        game.shout();
    }
    assert.equal(game.policeVisits, 1);
    assert.equal(game.strikes, 0);
    assert.equal(game.lockout, RULES.policeSteps);
    assert.ok(game.people.some(p => p.kind === 'police'));

    game.cooldown = 0;
    const buyer = place(game, 'saw');
    game.shout();
    assert.equal(buyer.state, 'saw');
    for(let i = 0; i < RULES.policeSteps; i++) game.step();
    assert.equal(game.lockout, 0);
    assert.ok(game.events.some(e => e.type === 'police-end'));
});

test('集團：多撐一次嚷嚷，收攤也比較快', () => {
    const game = newGame();
    enterStreet(game, 'AB');
    assert.equal(game.build.strikes, RULES.strikes + 1);
    assert.ok(game.build.policeSteps < RULES.policeSteps);
});

test('聊完就成為熟客；聊到一半叫賣就只是一般客人', () => {
    const game = newGame({rng: () => 0.01}); // 亂數很小：一定買得甘願、一定想聊
    enterStreet(game, 'A');
    game.rates = {...game.rates, newPeople: 0};
    const buyer = place(game, 'saw');
    buyer.position = game.spot(0, 1);
    buyer.comeToBuy(game.spot(0, 1), 8);
    game.updatePerson(buyer);
    game.updatePerson(buyer);
    assert.equal(buyer.state, 'chat');
    assert.equal(game.income, RULES.startPrice);
    for(let i = 0; i < RULES.chat.steps; i++) game.updatePerson(buyer);
    assert.equal(game.regulars, 1);
    assert.equal(buyer.mind, 'heart');

    const second = place(game, 'saw');
    second.wait('chat', 50);
    game.shout();
    assert.equal(second.state, 'leave');
    assert.equal(game.regulars, 1);
    assert.equal(game.countChatBroken, 1);
});

test('熟客：一般的段落有機會回來；訴諸同情時不出現；不訴諸同情時全部回來', () => {
    const game = newGame();
    enterStreet(game, 'A');
    game.regulars = 4;
    game.build.sympathy = true;
    game.scheduleRegulars();
    assert.equal(game.visits.length, 0);
    game.build.sympathy = false;
    game.scheduleRegulars();
    assert.equal(game.visits.length, 4);
    assert.deepEqual([...game.visits].sort((a, b) => a - b), game.visits);
});

test('熟客自己走過來買，不用叫賣，也不會被嚇跑', () => {
    const game = newGame();
    enterStreet(game, 'A');
    game.addRegular();
    const regular = game.people.at(-1);
    assert.equal(regular.state, 'walk-deal');
    place(game, 'redeye');
    game.shout();
    assert.equal(regular.state, 'walk-deal');
    for(let i = 0; i < 400 && game.countRegularDeals === 0; i++) game.updatePerson(regular);
    assert.equal(game.countRegularDeals, 1);
    assert.equal(regular.mind, 'good');
});

test('訴諸同情：一開始很多人看見，每成交一筆就少一點', () => {
    const game = newGame();
    enterStreet(game, 'ABAAAA');
    assert.equal(game.build.sympathy, true);
    assert.equal(game.heat, RULES.sympathy.start);
    const before = game.computeRates().saw;
    const buyer = place(game, 'saw');
    game.deal(buyer);
    assert.ok(game.heat < RULES.sympathy.start);
    assert.ok(game.computeRates().saw < before);
    for(let i = 0; i < 200; i++) game.deal(place(game, 'saw'));
    assert.equal(game.heat, RULES.sympathy.floor);
});

test('換場景前三秒不會再有人眼紅', () => {
    const game = newGame();
    enterStreet(game, 'A');
    game.segStep = SEGMENT_STEPS - WARNING_STEPS + 1;
    assert.equal(game.computeRates().redeye, 0);
    game.segStep = 10;
    assert.ok(game.computeRates().redeye > 0);
});

test('馬路上：紅燈時大家停下來', () => {
    const game = newGame();
    enterStreet(game, 'AAAB');
    const {cycle, red} = RULES.road;
    for(let i = 0; i < cycle - red; i++) game.step();
    assert.equal(game.redLight, true);
    assert.equal(game.rates.idleToLeave, 0);
    for(let i = 0; i < red; i++) game.step();
    assert.equal(game.redLight, false);
});

test('整局可以玩到結局，同一個亂數種子結果相同', () => {
    for(const choices of ['AAAAAB', 'ABCCBA', 'BBBBCA', 'CADBAB'.replace('D', 'A'), 'ABDACB']){
        const a = newGame({seed: 7}), b = newGame({seed: 7});
        playAll(a, choices, reflex);
        playAll(b, choices, reflex);
        assert.equal(a.state, 'ending', choices);
        assert.equal(a.clock, SEGMENTS * SEGMENT_STEPS);
        assert.equal(a.currentTime, 0);
        assert.equal(a.income, b.income);
        assert.ok(a.income > 0);
        assert.equal(a.countDealedPeople, a.countGoodMindPeople + a.countBadMindPeople);
        assert.equal(a.lights, a.countGoodMindPeople);
        assert.ok(a.result.title && a.result.why && a.result.recap);
        assert.equal(a.result.stamps.length, 3);
        assert.equal(a.final_title, a.result.title);
    }
});

test('一直連點比看準時機差很多', () => {
    let spam = 0, careful = 0;
    for(let seed = 1; seed <= 8; seed++){
        const a = newGame({seed}), b = newGame({seed});
        playAll(a, 'CBABAB', () => true);
        playAll(b, 'CBABAB', reflex);
        spam += a.income;
        careful += b.income;
    }
    assert.ok(spam < careful * 0.75, `連點 ${spam}，看準時機 ${careful}`);
});

test('稱號：隱藏組合與三個章', () => {
    const game = newGame();
    playAll(game, 'AAAAAB', reflex);
    assert.equal(getResult(game).key, 'principal');

    const other = newGame();
    playAll(other, 'BBAAAB', reflex);
    other.lights = RULES.stamps.lights;
    other.regulars = RULES.stamps.regulars;
    other.countRedeyeYellPeople = 0;
    assert.ok(getStamps(other).every(({done}) => done));
    assert.equal(getResult(other).key, 'lighter');
    assert.equal(new Set(TITLES.map(({key}) => key)).size, TITLES.length);
    assert.equal(TITLES.at(-1).test(other, []), true, '最後一個稱號一定符合');
});

test('倒數環的比例', () => {
    const person = new Person(1, 0, 0, () => 0.5);
    person.wait('saw', 10);
    assert.equal(person.left, 1);
    for(let i = 0; i < 5; i++) person.tick();
    assert.equal(person.left, 0.5);
    person.wait('saw', -1);
    assert.equal(person.left, 1, '負數代表不倒數');
    assert.equal(person.tick(), false);
});

test('一天剛開始時街上已經有幾位路人', () => {
    const game = newGame();
    enterStreet(game, 'A');
    assert.equal(game.people.length, RULES.openingPeople);
    assert.ok(game.people.every(person => game.isInRegion(person)));
});

test('收攤不會帶到下一段', () => {
    const game = newGame();
    enterStreet(game, 'A');
    game.callPolice();
    assert.ok(game.lockout > 0);
    game.endSegment();
    assert.equal(game.lockout, 0);
    assert.equal(game.crowdSteps, 0);
});

test('沒人看見時亂喊引來的打量，會標明是喊出來的', () => {
    const game = newGame({rng: () => 0.01});
    enterStreet(game, 'A');
    game.rates = game.computeRates();
    game.shout();
    const hmm = game.events.find(event => event.type === 'hmm');
    assert.ok(hmm, '亂數很小時一定引來打量');
    assert.equal(hmm.annoyed, true);
});

test('重玩之後是乾淨的一局', () => {
    const game = newGame();
    playAll(game, 'ABCBAA', reflex);
    game.replay();
    for(const key of ['income', 'lights', 'regulars', 'strikes', 'lockout', 'clock', 'countDealedPeople', 'policeVisits']){
        assert.equal(game[key], 0, key);
    }
    assert.equal(game.people.length, 0);
    assert.equal(game.redLight, false);
    assert.equal(game.build.sympathy, createBuild().sympathy);
});
