/**
 * 遊戲規則與主迴圈。這個檔案不碰 DOM：
 * 畫面、音效、教學都透過 hooks 通知外面（見 main.js），所以也能在 Node 裡直接跑（tools/simulate.mjs）。
 *
 * 街頭上只有一個動作：叫賣。規則摘要（數值都在 rules.js）：
 * - 一聲叫賣會讓所有「看見」的人一起走過來買；喊完要喘口氣，暫時不能再喊。
 * - 有人「眼紅」時叫賣，想買的人會全被嚇跑，並記一次嚷嚷；累積幾次後要先收攤避一避。
 * - 買得甘願的人有時會想聊兩句，這時不叫賣、等他聊完，他就成為之後會自己回來的熟客。
 */
import {createQuestions, createBuild} from './data.js';
import {Person} from './person.js';
import {getResult} from './title.js';
import {PERSON, MASTER} from './world.js';
import {RULES, PHASES, STEP_MS, STEPS_PER_SECOND, SEGMENTS, SEGMENT_STEPS, WARNING_STEPS} from './rules.js';

const MAX_FRAME_MS = 250; // 分頁切走再回來時，不要一次補跑太多步
const NO_RATES = {newPeople: 0, saw: 0, redeye: 0, move: 0, idleToLeave: 0, mindToGood: 1, speed: 1};

export class Game {
    /**
     * @param hooks stateChanged()、render()、sound(name)、stopSound(name)、fx(type, data)、tutorial(level)、finished()
     * @param options.rng 回傳 0–1 亂數的函式（模擬與測試時可以換成固定種子）
     * @param options.skipTutorial 已經看過教學，直接開始
     */
    constructor(world, hooks, {rng = Math.random, skipTutorial = false} = {}){
        this.world = world;
        this.hooks = hooks;
        this.rng = rng;
        this.skipTutorial = skipTutorial;
        this.name = '';
        this.timers = new Set();
        this.reset();
    }

    /** 開新的一局。名字會留著，其他全部重來。 */
    reset(){
        this.stopLoop();
        this.timers.forEach(clearTimeout);
        this.timers.clear();

        this.state = 'ready'; // ready, question, answer, street, ending
        this.data = createQuestions();
        this.build = createBuild();
        this.index = 0;       // 目前是第幾題；回到街頭時已經加一，所以街頭是第 index - 1 段
        this.selected = [];
        this.people = [];
        this.pause = false;
        this.warning = false;
        this.arrow = false;

        // 教學
        this.active = false;   // 教學結束、正式開始計時
        this.tutStep = -1;
        this.tutBusy = false;  // 這一步的動作已經觸發，正在等下一步
        this.locked = false;   // 教學提示顯示中，不能叫賣

        // 時間
        this.clock = 0;        // 正式開始後過了幾步
        this.segStep = 0;      // 這一段過了幾步
        this.stepClock = 0;
        this.rates = NO_RATES;
        this.event = null;     // 這一段正在發生的天氣或人潮（PHASES 裡的 event）

        // 叫賣
        this.cooldown = 0;
        this.cooldownTotal = 0;
        this.crowdSteps = 0;   // 「熱鬧」還剩幾步
        this.crowdLevel = 0;   // 這次熱鬧是幾個人一起來造成的

        // 嚷嚷與收攤
        this.strikes = 0;
        this.lockout = 0;      // 收攤避一避還剩幾步
        this.lockoutTotal = 0;

        // 熟客與同情
        this.regulars = 0;
        this.visits = [];      // 這一段熟客回來的時間（第幾步），由小到大
        this.heat = 1;         // 訴諸同情時「看見」的倍率，每成交一筆就降一點

        // 場地
        this.redLight = false;
        this.waveLeft = 0;     // 出站的這一波還有幾個人沒出來

        // 成績
        this.income = 0;
        this.lights = 0;       // 買得甘願的成交數，畫面上是一盞一盞的燈
        this.result = null;
        this.final_title = '';
        this.segStats = {deals: 0, income: 0};
        this.lastSegment = null;

        // 統計（結局與成績回報用；名稱沿用舊版）
        this.allPeopleCount = 0;
        this.countDealedPeople = 0;
        this.countRedeyeYellPeople = 0; // 被嚷嚷幾次
        this.countGetOutPeople = 0;     // 被嚇跑幾位
        this.countMissPeople = 0;       // 看見了但沒等到叫賣就走掉
        this.countGoodMindPeople = 0;
        this.countBadMindPeople = 0;
        this.countRegularDeals = 0;
        this.countChatBroken = 0;
        this.shouts = 0;
        this.emptyShouts = 0;
        this.maxCall = 0;               // 一聲最多叫到幾位
        this.groupCalls = 0;            // 一聲叫到兩位以上的次數
        this.policeVisits = 0;
    }

    get question(){
        return this.data[this.index];
    }

    /** 目前在街頭的第幾段（0–5）。 */
    get segment(){
        return Math.max(0, Math.min(SEGMENTS - 1, this.index - 1));
    }

    get phase(){
        return PHASES[this.segment];
    }

    get countdown(){
        return SEGMENTS * SEGMENT_STEPS / STEPS_PER_SECOND;
    }

    /** 這一局還剩幾秒；-1 代表還沒開始計時（教學中）。 */
    get currentTime(){
        if(!this.active) return -1;
        return Math.ceil((SEGMENTS * SEGMENT_STEPS - this.clock) / STEPS_PER_SECOND);
    }

    // ---- 流程 ----

    start(name){
        this.name = name || '你';
        this.setState('question');
        this.hooks.sound('click');
    }

    isLocked(option){
        return Boolean(option.requires && !option.requires(this.build));
    }

    choose(option){
        if(this.state !== 'question' || this.isLocked(option)) return;
        this.selected.push({question: this.question, option});
        option.effect(this.build);
        if(this.build.sympathy) this.heat = RULES.sympathy.start;
        this.setState('answer');
        this.hooks.sound('click2');
    }

    next(){
        if(this.state !== 'answer') return;
        this.hooks.sound('click2');
        this.index++;
        this.setState('street');
        if(this.active){
            this.beginSegment();
        }else if(this.skipTutorial){
            this.finishTutorial();
        }else{
            this.showTutorial(0);
        }
    }

    replay(){
        this.hooks.stopSound('alert');
        this.reset();
        this.hooks.stateChanged();
    }

    /** 教學結束、開始計時後才能暫停。 */
    get canPause(){
        return this.state === 'street' && this.active;
    }

    togglePause(){
        this.pause = !this.pause;
        if(this.pause){
            this.stopLoop();
            this.hooks.stopSound('alert');
        }else{
            if(this.warning) this.hooks.sound('alert');
            this.startLoop();
        }
        this.hooks.render();
    }

    setState(state){
        this.state = state;
        this.hooks.stateChanged();
    }

    // ---- 教學 ----

    /** 停下街道並顯示第 level 步的提示；看完後外面會呼叫 resumeTutorial 或 finishTutorial。 */
    showTutorial(level){
        this.tutStep = level;
        this.stopLoop();
        this.locked = true;
        if(level === 1 || level === 2){
            const {right, bottom} = this.world.region;
            const person1 = new Person(1, right * 0.1, bottom * 0.4, this.rng);
            const person2 = new Person(2, right * 0.5, bottom * 0.6, this.rng);
            person1.vel = person2.vel = 7;
            person1.look = 0;
            person2.look = 1;
            if(level === 2) person2.wait('redeye', -1); // 不會自己消失
            this.people = [person1, person2];
        }
        if(level === 3){
            this.people = [];
            this.warning = true;
        }
        this.hooks.render();
        this.later(() => this.hooks.tutorial(level), 500);
    }

    resumeTutorial(){
        if(this.tutStep > 0) this.people[0].wait('saw', -1);
        this.tutBusy = false;
        this.locked = false;
        this.arrow = true;
        this.startLoop();
        this.hooks.render();
    }

    finishTutorial(){
        this.people = [];
        this.warning = false;
        this.arrow = false;
        this.locked = false;
        this.tutBusy = false;
        this.active = true;
        this.beginSegment();
        this.hooks.render();
    }

    // ---- 一段街頭的開始與結束 ----

    beginSegment(){
        this.segStep = 0;
        this.segStats = {deals: 0, income: 0};
        this.warning = false;
        this.event = null;
        this.redLight = false;
        this.waveLeft = 0;
        this.scheduleRegulars();
        this.rates = this.computeRates();
        // 一天剛開始時街上先有幾個人，不用對著空街等
        if(this.segment === 0 && !this.people.length){
            for(let i = 0; i < RULES.openingPeople; i++) this.addPerson(true);
        }
        this.hooks.fx('phase', {phase: this.phase, segment: this.segment});
        this.startLoop();
    }

    /** 決定這一段哪些熟客會回來、什麼時候到。訴諸同情的那一段，熟客不會出現。 */
    scheduleRegulars(){
        this.visits = [];
        const {sympathy} = this.build;
        if(sympathy === true) return;
        const sure = sympathy === false;
        const chance = sure ? RULES.noSympathy.returnChance : RULES.regular.returnChance;
        for(let i = 0; i < this.regulars; i++){
            if(this.rng() < chance) this.visits.push(this.randomInt(RULES.regular.visitWindow));
            if(sure && RULES.noSympathy.extraVisit) this.visits.push(this.randomInt(RULES.regular.visitWindow));
        }
        this.visits.sort((a, b) => a - b);
    }

    endSegment(){
        this.leaveStreet();
        this.lastSegment = {...this.segStats, name: this.phase.name};
        if(this.segment === SEGMENTS - 1){
            this.result = getResult(this);
            this.final_title = this.result.title;
            this.setState('ending');
            this.hooks.sound('gongong');
            this.hooks.finished();
        }else{
            this.setState('question');
            this.hooks.sound('gong');
        }
    }

    leaveStreet(){
        this.stopLoop();
        this.warning = false;
        this.cooldown = 0;
        this.lockout = 0;    // 收攤不跨段：看完下一題回來就能做生意
        this.crowdSteps = 0;
        this.crowdLevel = 0;
        if(this.event) this.hooks.fx('event', {event: this.event, on: false});
        this.event = null;
        if(this.redLight) this.hooks.fx('light', {red: false});
        this.redLight = false;
        this.hooks.stopSound('alert');
    }

    // ---- 主迴圈 ----

    startLoop(){
        this.stopLoop();
        this.running = true;
        if(typeof requestAnimationFrame !== 'function') return; // 在 Node 裡由外面直接呼叫 step()
        let last = null;
        const frame = now => {
            this.frameId = requestAnimationFrame(frame);
            const elapsed = last === null ? 0 : Math.min(now - last, MAX_FRAME_MS);
            last = now;
            this.advance(elapsed);
            this.hooks.render();
        };
        this.frameId = requestAnimationFrame(frame);
    }

    stopLoop(){
        if(this.running && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(this.frameId);
        this.running = false;
    }

    advance(ms){
        this.stepClock += ms;
        while(this.running && this.stepClock >= STEP_MS){
            this.stepClock -= STEP_MS;
            this.step();
        }
    }

    /** 一個遊戲步（1/30 秒）。 */
    step(){
        if(this.cooldown > 0) this.cooldown--;
        if(this.active) this.tickStreet();

        for(const person of this.people) this.updatePerson(person);

        const staying = this.people.filter(person => !person.dying);
        if(staying.length < this.people.length && !this.active && this.tutStep === 2){
            this.showTutorial(3);
            return;
        }
        // 由遠到近排序，畫面上近的人蓋在前面
        this.people = staying.sort((a, b) => a.position.y - b.position.y);

        if(!this.active) return;
        if(this.segStep === SEGMENT_STEPS - WARNING_STEPS){
            this.warning = true;
            this.hooks.sound('alert');
        }
        if(this.segStep >= SEGMENT_STEPS) this.endSegment();
    }

    /** 正式開始後每一步：時間、天氣、場地節奏、收攤、熟客與新路人。 */
    tickStreet(){
        this.clock++;
        this.segStep++;
        this.updateEvent();
        if(this.crowdSteps > 0 && --this.crowdSteps === 0) this.crowdLevel = 0;

        const open = this.lockout === 0;
        if(!open && --this.lockout === 0) this.hooks.fx('police-end', {});
        this.updateVenue(open);
        this.rates = this.computeRates();
        if(!open) return;

        while(this.visits.length && this.visits[0] <= this.segStep){
            this.visits.shift();
            this.addRegular();
        }
        if(this.rng() < this.rates.newPeople) this.addPerson();
        if(this.waveLeft > 0 && this.segStep % 6 === 0){
            this.waveLeft--;
            this.addPerson();
        }
    }

    updateEvent(){
        const event = this.phase.event;
        if(!event) return;
        const second = this.segStep / STEPS_PER_SECOND;
        const on = second >= event.from && second < event.to;
        if(on === Boolean(this.event)) return;
        this.event = on ? event : null;
        this.hooks.fx('event', {event, on});
    }

    updateVenue(open){
        const {venue} = this.build;
        if(venue === 'mrt'){
            const {every, announce, size} = RULES.mrt;
            const t = this.segStep % every;
            if(!open) return;
            if(t === every - announce) this.hooks.fx('wave-soon', {});
            if(t === 0){
                this.waveLeft = size;
                this.hooks.fx('wave', {});
            }
        }
        if(venue === 'road'){
            const {cycle, red} = RULES.road;
            const isRed = this.segStep % cycle >= cycle - red;
            if(isRed !== this.redLight){
                this.redLight = isRed;
                this.hooks.fx('light', {red: isRed});
            }
        }
    }

    /** 這一步各種事情發生的機率：基本值 × 選項 × 天氣 × 場地 × 熱鬧 × 同情。 */
    computeRates(){
        const {base} = RULES;
        const b = this.build;
        const event = this.event;
        let saw = (base.saw + b.sawAdd) * b.sawMult * RULES.sawScale;
        if(this.crowdSteps > 0){
            saw *= this.crowdLevel >= RULES.crowd.bigAt ? RULES.crowd.sawBig : RULES.crowd.saw;
        }
        if(b.sympathy) saw *= this.heat;
        if(this.redLight) saw *= RULES.road.saw;
        const ending = this.segStep > SEGMENT_STEPS - WARNING_STEPS; // 換場景前不再有人眼紅，免得來不及反應
        return {
            newPeople: base.newPeople * b.peopleMult * this.phase.people * (event?.people ?? 1),
            saw,
            redeye: ending ? 0 : base.redeye * b.redeyeMult,
            move: this.redLight ? 0 : base.move,
            idleToLeave: this.redLight ? 0 : base.idleToLeave,
            mindToGood: b.sympathy ? RULES.sympathy.mindToGood : base.mindToGood,
            speed: event?.speed ?? 1,
        };
    }

    /** inside：直接出現在街上（開場用），否則從畫面外走進來。 */
    addPerson(inside = false){
        this.allPeopleCount++;
        const y = this.randomY();
        const x = inside ? this.randomX() : this.rng() < 0.5 ? -200 : this.world.region.right + 200;
        const person = new Person(this.allPeopleCount, x, y, this.rng);
        person.goto(this.randomX(), y);
        this.people.push(person);
    }

    /** 熟客回來了：不用叫賣，自己走過來買，也不怕旁邊有人眼紅。 */
    addRegular(){
        this.allPeopleCount++;
        const x = this.rng() < 0.5 ? -PERSON.width : this.world.region.right;
        const person = new Person(this.allPeopleCount, x, this.randomY(), this.rng, 'regular');
        // 已經有人正走過來時，站到旁邊一格，才不會疊在同一點
        const coming = this.people.filter(other => other.state === 'walk-deal').length;
        person.comeToBuy(this.spot(coming, coming + 1), RULES.callSpeed);
        this.people.push(person);
        this.hooks.fx('regular-visit', {person});
    }

    updatePerson(person){
        const rates = this.rates;
        switch(person.state){
            case 'idle':
                if(person.kind !== 'normal' || !this.isInRegion(person)) break;
                // 一步只會發生一件事
                if(this.rng() < rates.idleToLeave){
                    this.sendAway(person);
                }else if(this.rng() < rates.redeye && !this.someoneWatching()){
                    person.wait('hmm', RULES.hmmSteps);
                    this.hooks.fx('hmm', {person});
                }else if(this.rng() < rates.saw){
                    this.makeSee(person);
                }
                break;
            case 'hmm':
                if(person.tick()){
                    person.wait('redeye', this.randomInt(RULES.redeyeSteps));
                    this.hooks.fx('redeye', {person});
                }
                break;
            case 'redeye':
                if(person.tick()){
                    this.sendAway(person);
                    this.hooks.fx('redeye-gone', {person});
                }
                break;
            case 'saw':
                if(person.tick()){
                    this.countMissPeople++;
                    person.mind = 'miss';
                    this.sendAway(person);
                    this.hooks.fx('miss', {person});
                }
                break;
            case 'chat':
                if(person.tick()) this.befriend(person);
                break;
            case 'yell':
                if(person.tick()) this.sendAway(person);
                break;
        }

        if(person.action === 'kill'){
            person.dying = true;
            return;
        }
        if(person.action === 'stop'){
            if(person.state === 'walk-deal'){
                this.deal(person);
            }else if(person.state === 'idle' && person.kind === 'normal' && this.rng() < rates.move){
                person.goto(this.randomX(), this.randomY());
            }
        }
        person.move(person.state === 'walk-deal' ? 1 : rates.speed);
    }

    /** 同一時間只會有一個人在打量或眼紅。 */
    someoneWatching(){
        return this.people.some(({state}) => state === 'hmm' || state === 'redeye' || state === 'yell');
    }

    makeSee(person){
        const b = this.build;
        // 口香糖：有些人看見了就順手來買，不用等你叫賣（旁邊有人眼紅時不會）
        if(b.product === 'gum' && !this.someoneWatching() && this.rng() < RULES.gumWalkIn){
            person.comeToBuy(this.spot(0, 1), RULES.callSpeed * b.buyerSpeed);
            this.hooks.fx('walk-in', {person});
            return;
        }
        person.wait('saw', Math.round(this.randomInt(RULES.sawSteps) * b.sawSteps));
        this.hooks.fx('saw', {person});
    }

    deal(person){
        const b = this.build;
        const regular = person.kind === 'regular';
        let price = b.price;
        const again = b.product === 'lottery' && this.rng() < RULES.lotteryAgain;
        if(again) price *= 2;
        const happy = !this.active || regular || this.rng() < this.rates.mindToGood;

        this.income += price;
        this.segStats.income += price;
        this.segStats.deals++;
        this.countDealedPeople++;
        if(regular) this.countRegularDeals++;
        if(happy){
            this.countGoodMindPeople++;
            this.lights++;
        }else{
            this.countBadMindPeople++;
        }
        person.mind = happy ? 'good' : 'bad';
        if(b.sympathy){
            this.heat = Math.max(RULES.sympathy.floor, this.heat - RULES.sympathy.perDeal);
        }
        this.hooks.fx('deal', {person, price, happy, again, regular});

        if(b.product === 'flower') this.spreadScent();

        const wantsChat = this.active && happy && !regular && b.sympathy !== true
            && this.regulars < RULES.regular.cap
            && !this.people.some(({state}) => state === 'chat')
            && this.rng() < b.chatChance;
        if(wantsChat){
            person.mind = '';
            person.wait('chat', Math.round(RULES.chat.steps * b.chatSteps));
            this.hooks.fx('chat', {person});
        }else{
            this.sendAway(person);
        }

        if(!this.active && this.tutStep === 1 && !this.tutBusy){
            this.tutBusy = true;
            this.later(() => this.showTutorial(2), 1000);
        }
    }

    /** 聊完了，他記得你了。 */
    befriend(person){
        this.regulars++;
        person.mind = 'heart';
        this.sendAway(person);
        this.hooks.fx('regular', {person, count: this.regulars});
    }

    /** 玉蘭花的香氣：離你最近的路人可能因此看過來。 */
    spreadScent(){
        const {x, y} = this.world.master;
        let nearest = null, best = Infinity;
        for(const person of this.people){
            if(person.state !== 'idle' || person.kind !== 'normal' || !this.isInRegion(person)) continue;
            const distance = Math.hypot(person.position.x - x, person.position.y - y);
            if(distance < best){
                best = distance;
                nearest = person;
            }
        }
        if(nearest && this.rng() < RULES.flowerScent){
            this.makeSee(nearest);
            this.hooks.fx('scent', {person: nearest});
        }
    }

    // ---- 叫賣 ----

    /** 點自己叫賣。 */
    shout(){
        if(this.state !== 'street' || this.pause || this.locked || this.lockout > 0) return;
        if(this.cooldown > 0){
            this.hooks.fx('tired', {});
            return;
        }
        const b = this.build;
        if(this.active){
            this.cooldownTotal = this.cooldown =
                Math.round(RULES.shoutCooldown * b.cooldownMult * (this.event?.cooldown ?? 1));
            this.shouts++;
        }
        this.arrow = false;
        if(!this.active && this.tutStep === 0 && !this.tutBusy){
            this.tutBusy = true;
            this.later(() => this.showTutorial(1), 1500);
        }

        // 正在聊天的客人被叫賣聲打斷，就只是一般的客人了
        const chatting = this.people.find(({state}) => state === 'chat');
        if(chatting){
            this.countChatBroken++;
            chatting.mind = 'good';
            this.sendAway(chatting);
            this.hooks.fx('chat-broken', {person: chatting});
        }

        const jealous = this.people.find(({state}) => state === 'redeye');
        if(jealous){
            this.scare(jealous);
        }else{
            const called = this.people.filter(({state}) => state === 'saw');
            called.forEach((person, i) => {
                person.mind = '';
                person.comeToBuy(this.spot(i, called.length), RULES.callSpeed * b.buyerSpeed);
            });
            if(b.method === 'loud') this.loudVoice();
            if(this.active){
                this.maxCall = Math.max(this.maxCall, called.length);
                if(called.length === 0){
                    this.emptyShouts++;
                    if(!chatting) this.annoy();
                }
                if(called.length >= 2){
                    this.groupCalls++;
                    this.crowdSteps = RULES.crowd.steps;
                    this.crowdLevel = called.length;
                }
            }
            this.hooks.fx('shout', {called: called.length, crowd: this.active && called.length >= 2});
        }
        this.hooks.render();
    }

    /** 沒有人在看卻叫賣：可能引來一位路人打量你。 */
    annoy(){
        if(this.rates.redeye <= 0 || this.someoneWatching() || this.rng() >= RULES.emptyShout) return;
        const idle = this.people.filter(person =>
            person.state === 'idle' && person.kind === 'normal' && this.isInRegion(person));
        if(!idle.length) return;
        const person = idle[Math.floor(this.rng() * idle.length)];
        person.wait('hmm', RULES.hmmSteps);
        this.hooks.fx('hmm', {person, annoyed: true});
    }

    /** 大聲叫賣：路過的人可能看過來，也可能開始打量你。 */
    loudVoice(){
        for(const person of this.people){
            if(person.state !== 'idle' || person.kind !== 'normal' || !this.isInRegion(person)) continue;
            const roll = this.rng();
            if(roll < RULES.loud.saw){
                this.makeSee(person);
            }else if(roll < RULES.loud.saw + RULES.loud.hmm && !this.someoneWatching() && this.rates.redeye > 0){
                person.wait('hmm', RULES.hmmSteps);
                this.hooks.fx('hmm', {person});
            }
        }
    }

    /** 有人眼紅時叫賣：他會嚷嚷，想買的人全被嚇跑。 */
    scare(jealous){
        let count = 0;
        for(const person of this.people){
            if(person.state !== 'saw') continue;
            person.mind = 'bad';
            this.sendAway(person);
            count++;
        }
        jealous.yell(RULES.yellSteps);
        if(this.active){
            this.countRedeyeYellPeople++;
            this.countGetOutPeople += count;
            this.strikes++;
        }
        this.hooks.fx('scare', {person: jealous, count, strikes: this.strikes, limit: this.build.strikes});
        if(this.active && this.strikes >= this.build.strikes) this.callPolice();
    }

    /** 被嚷嚷太多次，警察來關切：街上的人散開，先收攤避一避。 */
    callPolice(){
        this.policeVisits++;
        this.strikes = 0;
        this.lockoutTotal = this.lockout = Math.round(this.build.policeSteps);
        for(const person of this.people){
            if(person.state === 'leave' || person.state === 'yell') continue;
            if(person.state === 'saw') person.mind = 'miss';
            this.sendAway(person);
        }
        const {left, right, top} = this.world.region;
        const officer = new Person(++this.allPeopleCount, left - PERSON.width, top + 10, this.rng, 'police');
        officer.vel = 4.5;
        officer.leave({x: right, y: top + 10});
        this.people.push(officer);
        this.hooks.fx('police', {steps: this.lockout});
    }

    // ---- 小工具 ----

    /** 第 i 位（共 n 位）被叫到的人要走到哪裡：在你面前左右排開。 */
    spot(i, n){
        const {x, y} = this.world.master;
        const {left, right} = this.world.region;
        const offset = (i - (n - 1) / 2) * RULES.callSpacing;
        return {
            x: Math.max(left, Math.min(right - PERSON.width, x + offset)),
            y: y + MASTER.height / 2,
        };
    }

    /** 往比較近的那一邊走出畫面。 */
    sendAway(person){
        const {right} = this.world.region;
        const toLeft = person.position.x + PERSON.width / 2 < right / 2;
        person.leave({x: toLeft ? -PERSON.width : right, y: person.position.y});
    }

    isInRegion({position: {x, y}}){
        const {left, top, right, bottom} = this.world.region;
        return x > left && x < right - PERSON.width && y > top && y < bottom;
    }

    randomX(){
        const {left, right} = this.world.region;
        return this.rng() * (right - left - PERSON.width) + left;
    }

    randomY(){
        const {top, bottom} = this.world.region;
        return this.rng() * (bottom - top - PERSON.height) + top;
    }

    randomInt([min, max]){
        return Math.floor(this.rng() * (max - min + 1)) + min;
    }

    /** 這一局專用的 setTimeout；重新開始時會全部取消。 */
    later(fn, ms){
        const id = setTimeout(() => {
            this.timers.delete(id);
            fn();
        }, ms);
        this.timers.add(id);
    }

    /** 視窗大小改變：把路人的位置與目的地換算到新的座標。 */
    resize(world){
        const from = this.world.region, to = world.region;
        const scaleX = x => x * to.right / from.right;
        const scaleY = y => to.top + (y - from.top) * (to.bottom - to.top - PERSON.height) / (from.bottom - from.top - PERSON.height);
        for(const {position, target} of this.people){
            for(const point of [position, target]){
                point.x = scaleX(point.x);
                point.y = scaleY(point.y);
            }
        }
        this.world = world;
        const coming = this.people.filter(({state}) => state === 'walk-deal');
        coming.forEach((person, i) => {
            person.target = this.spot(i, coming.length);
        });
        for(const person of this.people){
            if(person.state === 'chat') person.position = this.spot(0, 1);
            if(person.state === 'leave'){
                person.target.x = person.target.x < to.right / 2 ? -PERSON.width : to.right;
            }
        }
        this.hooks.render();
    }
}
