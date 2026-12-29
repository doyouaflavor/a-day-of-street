/**
 * 遊戲規則與主迴圈。這個檔案不碰 DOM：
 * 畫面、音效、教學都透過 hooks 通知外面（見 main.js）。
 */
import {createQuestions} from './data.js';
import {Person} from './person.js';
import {getFinalTitle} from './title.js';
import {PERSON, MASTER} from './world.js';

const STEP_MS = 33;       // 一個遊戲步的時間；下面的機率都是「每一步」的機率
const COUNTDOWN = 180;    // 一局的秒數
const WARNING_BEFORE = 3; // 進入選擇題前幾秒出現預告
const MAX_FRAME_MS = 250; // 分頁切走再回來時，不要一次補跑太多步

export class Game {
    constructor(world, hooks){
        this.world = world;
        this.hooks = hooks;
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
        this.index = 0;
        this.selected = [];
        this.role = 0;
        this.total_score = 0;
        this.deal_score = 10;
        this.final_title = '';
        this.countdown = COUNTDOWN;
        this.currentTime = -1; // -1 代表還沒開始計時（教學中）
        this.people = [];
        this.pause = false;
        this.warning = false;
        this.arrow = false;

        this.afterTut = false;
        this.tutStep = -1;
        this.tutBusy = false;  // 這一步的動作已經觸發，正在等下一步
        this.locked = false;   // 教學提示顯示中，不能叫賣

        this.allPeopleCount = 0;
        this.countDealedPeople = 0;
        this.countRedeyeYellPeople = 0;
        this.countGetOutPeople = 0;
        this.countMissPeople = 0;
        this.countGoodMindPeople = 0;
        this.countBadMindPeople = 0;

        // 選項的 effect 會改這兩組數值。教學期間 threshold 全是 0，路人不會自己行動；
        // 教學結束後兩者是同一個物件。
        this.defaultThreshold = {
            newPeople: 0.04,
            saw: 0.003,
            redeye: 0.001,
            move: 0.01,
            idleToLeave: 0.02,
            sawToLeave: 0.001, // 舊版就沒有用到
            mindToGood: 0.97,
        };
        this.threshold = {newPeople: 0, saw: 0, redeye: 0, move: 0, idleToLeave: 0, sawToLeave: 0, mindToGood: 1};
        this.stepClock = 0;
        this.secondClock = 0;
    }

    get question(){
        return this.data[this.index];
    }

    // ---- 流程 ----

    start(name){
        this.name = name || '你';
        this.setState('question');
        this.hooks.sound('click');
    }

    choose(option){
        if(this.state !== 'question') return;
        this.selected.push({question: this.question, option});
        option.effect(this);
        this.setState('answer');
        this.hooks.sound('click2');
    }

    next(){
        if(this.state !== 'answer') return;
        this.hooks.sound('click2');
        this.index++;
        this.setState('street');
        if(this.afterTut){
            this.startLoop();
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
        return this.state === 'street' && this.currentTime > 0;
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
            const person1 = new Person(1, right * 0.1, bottom * 0.4);
            const person2 = new Person(2, right * 0.5, bottom * 0.6);
            person1.vel = person2.vel = 7;
            if(level === 2){
                person2.state = 'redeye';
                person2.waitInterval = -1; // 不會自己消失
            }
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
        if(this.tutStep > 0){
            this.people[0].state = 'saw';
            this.people[0].sawInterval = -1;
        }
        this.tutBusy = false;
        this.locked = false;
        this.arrow = true;
        this.startLoop();
        this.hooks.render();
    }

    finishTutorial(){
        this.people = [];
        this.currentTime = this.countdown;
        this.threshold = this.defaultThreshold;
        this.warning = false;
        this.arrow = false;
        this.afterTut = true;
        this.locked = false;
        this.startLoop();
        this.hooks.render();
    }

    // ---- 主迴圈 ----

    startLoop(){
        this.stopLoop();
        let last = null;
        const frame = now => {
            this.frameId = requestAnimationFrame(frame);
            const elapsed = last === null ? 0 : Math.min(now - last, MAX_FRAME_MS);
            last = now;
            this.advance(elapsed);
            this.hooks.render();
        };
        this.frameId = requestAnimationFrame(frame);
        this.running = true;
    }

    stopLoop(){
        if(this.running) cancelAnimationFrame(this.frameId);
        this.running = false;
    }

    advance(ms){
        this.stepClock += ms;
        while(this.running && this.stepClock >= STEP_MS){
            this.stepClock -= STEP_MS;
            this.step();
        }
        if(this.currentTime < 0) return;
        this.secondClock += ms;
        while(this.running && this.secondClock >= 1000){
            this.secondClock -= 1000;
            this.second();
        }
    }

    /** 每秒一次：倒數、預告、進入下一題或結局。 */
    second(){
        this.currentTime--;
        if(this.currentTime === 0){
            this.leaveStreet();
            this.final_title = getFinalTitle(this);
            this.setState('ending');
            this.hooks.sound('gongong');
            this.hooks.finished();
            return;
        }
        const left = this.currentTime % (this.countdown / this.data.length);
        if(left === WARNING_BEFORE){
            this.warning = true;
            this.hooks.sound('alert');
        }
        if(left === 0){
            this.leaveStreet();
            this.setState('question');
            this.hooks.sound('gong');
        }
    }

    leaveStreet(){
        this.stopLoop();
        this.warning = false;
        this.hooks.stopSound('alert');
    }

    /** 每 33ms 一次：路人出現、看見、眼紅、離開、成交。 */
    step(){
        // 嚷嚷完就離開。用遊戲步計時，暫停時才會一起停住
        for(const person of this.people){
            if(person.yellInterval > 0 && --person.yellInterval === 0){
                this.sendAway(person);
                this.countGetOutPeople++;
            }
        }

        if(Math.random() < this.threshold.newPeople) this.addPerson();

        for(const person of this.people) this.updatePerson(person);

        const staying = this.people.filter(person => !person.dying);
        if(staying.length < this.people.length && !this.afterTut && this.tutStep === 2){
            this.showTutorial(3);
            return;
        }
        // 由遠到近排序：叫賣時會先叫到最遠的那一位
        this.people = staying.sort((a, b) => a.position.y - b.position.y);
    }

    addPerson(){
        this.allPeopleCount++;
        const y = this.randomY();
        const x = Math.random() < 0.5 ? -200 : this.world.region.right + 200;
        const person = new Person(this.allPeopleCount, x, y);
        person.goto(this.randomX(), y);
        this.people.push(person);
    }

    updatePerson(person){
        const {threshold} = this;

        // 同一步可能同時中好幾個，後面的蓋過前面的（沿用舊版）
        if(person.state === 'idle' && this.isInRegion(person)){
            if(Math.random() < threshold.saw){
                person.see();
                this.hooks.sound('saw');
            }
            if(Math.random() < threshold.redeye){
                person.getJealous();
                this.hooks.sound('saw');
            }
            if(Math.random() < threshold.idleToLeave) this.sendAway(person);
        }
        if(person.state === 'redeye' && --person.waitInterval === 0){
            this.sendAway(person);
        }
        if(person.state === 'saw' && --person.sawInterval === 0){
            this.countMissPeople++;
            this.sendAway(person);
        }

        if(person.action === 'kill') person.dying = true;
        if(person.action === 'stop'){
            if(person.state === 'walk-deal') this.deal(person);
            if(Math.random() < threshold.move) person.goto(this.randomX(), this.randomY());
        }
        person.move();
    }

    deal(person){
        this.hooks.coin();
        this.total_score += this.deal_score; // 教學時的那一筆也算（沿用舊版）
        this.sendAway(person);
        const happy = Math.random() < this.threshold.mindToGood || !this.afterTut;
        person.mind = happy ? 'good' : 'bad';
        this.hooks.sound(happy ? 'coin' : 'coin_bad');
        if(this.afterTut){
            this.countDealedPeople++;
            if(happy) this.countGoodMindPeople++;
            else this.countBadMindPeople++;
        }else if(this.tutStep === 1 && !this.tutBusy){
            this.tutBusy = true;
            this.later(() => this.showTutorial(2), 1000);
        }
    }

    // ---- 叫賣 ----

    /** 點自己叫賣：有人眼紅就會把想買的人全嚇走，否則最遠的一位「看見」的人會過來買。 */
    shout(){
        if(this.state !== 'street' || this.pause || this.locked) return;
        this.hooks.sound('sell');
        this.hooks.shouted();
        this.arrow = false;
        if(!this.afterTut && this.tutStep === 0 && !this.tutBusy){
            this.tutBusy = true;
            this.later(() => this.showTutorial(1), 1500);
        }

        const jealous = this.people.find(person => person.state === 'redeye');
        if(jealous){
            this.scareEveryone(jealous);
        }else{
            const {x, y} = this.world.master;
            this.people.find(person => person.state === 'saw')
                ?.comeToBuy({x, y: y + MASTER.height / 2});
        }
        this.hooks.render();
    }

    scareEveryone(jealous){
        this.hooks.sound('bark');
        if(this.afterTut) this.countRedeyeYellPeople++;
        for(const person of this.people){
            if(person.state !== 'saw' && person.state !== 'redeye') continue;
            person.mind = 'bad';
            if(person === jealous){
                // 第一位眼紅的人先停下來嚷嚷，一秒後才離開
                person.yell();
            }else{
                this.sendAway(person);
                if(this.afterTut) this.countGetOutPeople++;
            }
        }
    }

    // ---- 小工具 ----

    sendAway(person){
        const x = Math.random() < 0.5 ? -PERSON.width : this.world.region.right;
        person.leave({x, y: person.position.y});
    }

    isInRegion({position: {x, y}}){
        const {left, top, right, bottom} = this.world.region;
        return x > left && x < right - PERSON.width && y > top && y < bottom;
    }

    randomX(){
        const {left, right} = this.world.region;
        return Math.random() * (right - left - PERSON.width) + left;
    }

    randomY(){
        const {top, bottom} = this.world.region;
        return Math.random() * (bottom - top - PERSON.height) + top;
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
        for(const person of this.people){
            if(person.state === 'walk-deal'){
                person.target = {x: world.master.x, y: world.master.y + MASTER.height / 2};
            }
            if(person.state === 'leave'){
                person.target.x = person.target.x < 0 ? -PERSON.width : to.right;
            }
        }
        this.hooks.render();
    }
}
