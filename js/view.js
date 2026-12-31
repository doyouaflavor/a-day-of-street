/** 把 Game 的狀態畫到網頁上。 */
import {config} from './config.js';
import {shareUrl} from './share.js';
import {TITLES} from './title.js';

const $ = id => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
const MAX_FLOATS = 6;     // 同時最多幾個飄字
const MAX_LIGHTS = 96;    // 畫面上最多畫幾盞燈
const OPTION_GUARD_MS = 600; // 選擇題出現後這段時間不接受點擊，免得上一段叫賣的最後一下誤選

const BODIES = ['img/v2/person.svg', 'img/v2/person-b.svg', 'img/v2/person-c.svg', 'img/v2/person-d.svg'];
const VENUES = {mrt: 'img/v2/venue-mrt.svg', road: 'img/v2/venue-road.svg', night: 'img/v2/venue-night.svg'};

function el(tag, className, ...children){
    const node = document.createElement(tag);
    if(className) node.className = className;
    node.append(...children);
    return node;
}

function image(src, className = ''){
    const img = el('img', className);
    img.src = src;
    img.alt = '';
    img.draggable = false;
    return img;
}

/** 重新播放某個 class 帶的動畫。 */
function replay(node, className){
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
}

export class View {
    constructor(){
        this.scenes = document.querySelectorAll('[data-scene]');
        this.stage = $('stage');
        this.master = $('master');
        this.timeline = $('timeline');
        this.people = new Map(); // Person → 畫面元素
        this.bannerQueue = [];
        this.bannerNow = null;
        this.bannerTimer = 0;
        this.bannerPaused = false;
        this.liveAt = 0;
        this.shownLights = 0;
        for(const node of [this.master, this.stage, $('score')]){
            node.addEventListener('animationend', event => node.classList.remove(event.animationName));
        }
        this.renderLinks();
    }

    renderLinks(){
        for(const link of document.querySelectorAll('[data-link]')){
            setLink(link, config[link.dataset.link]);
        }
        $('ending-links').replaceChildren(...config.endingLinks.map(({label, url, highlight}) => {
            const link = el('a', 'btn-result' + (highlight ? ' btn-yellow' : ''), label);
            setLink(link, url);
            return link;
        }));
    }

    /** 首頁的手帳：玩過一次之後才出現。 */
    renderBook(book){
        $('book').hidden = book.plays === 0;
        const visible = TITLES.filter(({hidden}) => !hidden).length;
        const got = book.titles.filter(key => TITLES.some(title => title.key === key && !title.hidden)).length;
        $('book-line').textContent = `創業手帳：過了 ${book.plays} 天，最好的一天收入 ${book.best} 元，拿過 ${got}／${visible} 種稱號`;
        $('replay-tutorial').checked = false;
    }

    /** 換場景時呼叫一次。 */
    showScene(game, book){
        for(const scene of this.scenes) scene.hidden = scene.dataset.scene !== game.state;
        if(game.state === 'ready') this.renderBook(book);
        if(game.state === 'question') this.renderQuestion(game, book);
        if(game.state === 'answer') this.renderAnswer(game);
        if(game.state === 'street') this.renderStreet(game);
        if(game.state === 'ending') this.renderEnding(game);
        if(game.state !== 'street') this.clearStreet();
        document.body.dataset.now = game.state;
        scrollTo(0, 0);
        this.render(game);
        this.focusScene(game.state);
    }

    /** 換場景後把鍵盤焦點帶過去：街頭是叫賣鈕，其他是該場景標了 data-focus 的標題。 */
    focusScene(state){
        const target = state === 'street'
            ? this.master
            : document.querySelector(`[data-scene="${state}"] [data-focus]`);
        target?.focus({preventScroll: true});
    }

    renderQuestion(game, book){
        const {name, description, options} = game.question;
        const last = game.lastSegment;
        const shownAt = performance.now();
        $('recap').hidden = !last;
        if(last) $('recap').textContent = `剛才的${last.name}：成交 ${last.deals} 次，收入 ${last.income} 元`;
        $('question-text').textContent = `${name}. ${description}`;
        $('options').replaceChildren(...options.map(option => {
            const locked = game.isLocked(option);
            const small = el('source');
            small.media = '(max-width: 767px)';
            small.srcset = option.rwd_img;
            const text = el('span', 'option-text', `${option.name}.${option.value}`);
            const button = el('button', 'option',
                el('picture', 'option-img', small, image(option.img)),
                el('span', 'option-label', text,
                    el('span', 'option-effect', locked ? option.locked : option.effectInfo)));
            button.type = 'button';
            button.dataset.option = option.name;
            if(locked){
                button.disabled = true;
                button.classList.add('locked');
            }else{
                if(book.plays > 0 && !book.hasTried(game.index, option.name)){
                    text.append(el('span', 'option-new', '沒試過'));
                }
                button.onclick = () => {
                    if(performance.now() - shownAt >= OPTION_GUARD_MS) game.choose(option);
                };
            }
            return button;
        }));
    }

    renderAnswer(game){
        const {option, question} = game.selected.at(-1);
        $('answer-value').textContent = option.value;
        $('answer-effect').textContent = option.effectInfo;
        $('answer-img').src = option.img;
        $('answer-tip').hidden = !option.tip;
        $('answer-tip').textContent = option.tip ? `接下來在街頭：${option.tip}` : '';
        $('answer-content').innerHTML = question.information; // 內容只來自 data.js
    }

    renderStreet(game){
        const {build} = game;
        $('master-img').src = `img/street-role-${build.role}.png`;
        $('steps').replaceChildren(...game.data.map((_, index) => {
            const step = el('span', 'step');
            if(game.selected[index]){
                step.classList.add('done');
                step.append(image(game.selected[index].option.rwd_img));
            }else if(index === game.selected.length){
                const point = image('img/game/point@1x.png', 'step-point');
                point.dataset.hintExtra = '';
                step.append(point);
            }
            return step;
        }));

        // 選擇留在街上看得見的東西
        const venue = $('venue');
        venue.hidden = !build.venue;
        if(build.venue) venue.src = VENUES[build.venue];
        $('traffic').toggleAttribute('hidden', build.venue !== 'road');
        $('prop-board').hidden = build.method !== 'board';
        $('prop-sign').hidden = build.sympathy !== true;
        this.stage.dataset.method = build.method;
        this.setPhase(game);
    }

    setPhase(game){
        this.stage.dataset.phase = game.phase.key;
        this.setEvent(game.event);
    }

    setEvent(event){
        this.stage.dataset.event = event?.type ?? '';
        this.phaseEvent = event;
    }

    renderEnding(game){
        const {result} = game;
        $('ending-img').src = game.selected[0].option.img;
        $('ending-name').textContent = game.name;
        $('ending-title').textContent = result.title;
        $('ending-why').textContent = result.why;
        $('stamps').replaceChildren(...result.stamps.map(({seal, name, goal, text, now, done}) =>
            el('li', 'stamp' + (done ? ' done' : ''),
                el('span', 'stamp-seal', seal),
                el('span', 'stamp-name', name),
                el('span', 'stamp-text', done ? text : `${goal}（${now}）`))));
        $('ending-score').textContent = game.income;
        $('ending-deals').textContent = game.countDealedPeople;
        $('ending-regulars').textContent = game.regulars;
        $('ending-lights').textContent = game.lights;
        $('ending-lights-row').replaceChildren(
            ...Array.from({length: Math.min(game.lights, MAX_LIGHTS)}, () => el('i')));
        $('ending-recap').textContent = result.recap;
        $('ending-best').textContent = '';
        $('share-message').replaceChildren();
        $('ending-choices').replaceChildren(...game.selected.map(({question, option}) =>
            el('li', 'choice',
                el('span', 'choice-question', question.name),
                el('span', 'choice-answer', `${option.name} ${option.value}`),
                el('span', 'choice-effect', option.effectInfo))));
    }

    /** 結局：手帳記完之後補上的一行。 */
    showRecord({newBest, newTitle}, book){
        const parts = [];
        if(newBest) parts.push('收入破了自己的紀錄');
        if(newTitle && book.plays > 1) parts.push('第一次拿到這個稱號');
        const visible = TITLES.filter(({hidden}) => !hidden).length;
        const got = book.titles.filter(key => TITLES.some(title => title.key === key && !title.hidden)).length;
        parts.push(`手帳裡的稱號 ${got}／${visible}`);
        $('ending-best').textContent = parts.join('　');
    }

    showShareMessage(result){
        const box = $('share-message');
        box.replaceChildren();
        if(result === 'copied') box.append('已複製遊戲連結，貼給朋友吧！');
        if(result === 'manual'){
            const input = el('input');
            input.readOnly = true;
            input.value = shareUrl();
            input.setAttribute('aria-label', '遊戲連結');
            box.append('請複製這個連結：', input);
            input.select();
        }
    }

    /** 街道上每一格畫面都會呼叫。 */
    render(game){
        if(game.state !== 'street') return;
        const started = game.canPause;
        $('score').textContent = game.income;
        $('arrow').hidden = !game.arrow;
        $('menu-button').hidden = !started;
        $('pause-menu').hidden = !game.pause;
        this.stage.classList.toggle('paused', game.pause);
        this.stage.classList.toggle('warning', game.warning);
        this.stage.inert = game.pause;
        this.pauseBanner(game.pause);

        // 每過一題，黃線會多跳過一個圓圈的寬度（算式在 game.css 的 .bar-fill）
        const passed = started ? game.countdown - game.currentTime : 0;
        this.timeline.style.setProperty('--progress', passed / game.countdown);
        this.timeline.style.setProperty('--passed', Math.floor(passed / (game.countdown / game.data.length)));

        // 喘口氣的圈：0 是剛喊完，1 是可以再喊
        const ready = game.cooldown <= 0;
        this.master.classList.toggle('resting', !ready);
        this.master.style.setProperty('--breath', ready ? 1 : 1 - game.cooldown / game.cooldownTotal);

        // 收攤避一避
        const closed = game.lockout > 0;
        $('closed').hidden = !closed;
        this.stage.classList.toggle('closed-now', closed);
        if(closed) $('closed').style.setProperty('--left', game.lockout / game.lockoutTotal);

        // 同情的效果越來越弱，牌子也跟著變淡
        if(game.build.sympathy){
            $('prop-sign').style.setProperty('--heat', Math.min(1, (game.heat - 1) / 2.2));
        }

        this.renderStatus(game);
        this.renderLights(game.lights);
        this.renderPeople(game.people);
    }

    renderStatus(game){
        const event = game.event;
        // 窄版放不下「午後・雷陣雨」，有事件時只寫事件名
        const compact = this.stage.classList.contains('compact');
        const label = !event ? game.phase.name : compact ? event.name : `${game.phase.name}・${event.name}`;
        if($('phase-name').textContent !== label) $('phase-name').textContent = label;

        const regulars = $('regulars');
        regulars.hidden = game.regulars === 0;
        if($('regular-count').textContent !== String(game.regulars)){
            $('regular-count').textContent = game.regulars;
            regulars.setAttribute('aria-label', `熟客 ${game.regulars} 位`);
        }

        const strikes = $('strikes');
        const key = `${game.strikes}/${game.build.strikes}`;
        strikes.hidden = game.strikes === 0;
        if(strikes.dataset.key !== key){
            strikes.dataset.key = key;
            strikes.setAttribute('aria-label', `被嚷嚷 ${game.strikes} 次，${game.build.strikes} 次就得收攤`);
            // 寬版排一列哨子；窄版放不下，改成一個哨子加「2/4」
            const whistle = on => {
                const mark = image('img/v2/icon-whistle.svg', on ? 'on' : '');
                mark.width = mark.height = 20;
                return mark;
            };
            strikes.replaceChildren(
                el('span', 'strike-row', ...Array.from({length: game.build.strikes}, (_, i) => whistle(i < game.strikes))),
                el('span', 'strike-short', whistle(true), `${game.strikes}/${game.build.strikes}`));
        }
    }

    renderLights(count){
        const box = $('lights');
        const shown = Math.min(count, MAX_LIGHTS);
        if(shown < this.shownLights){
            box.replaceChildren();
            this.shownLights = 0;
        }
        while(this.shownLights < shown){
            box.append(el('i'));
            this.shownLights++;
        }
    }

    renderPeople(people){
        const present = new Set(people);
        for(const [person, node] of this.people){
            if(!present.has(person)){
                node.remove();
                this.people.delete(person);
            }
        }
        for(const person of people){
            let node = this.people.get(person);
            if(!node){
                node = this.createPerson(person);
                this.people.set(person, node);
                $('people').append(node);
            }
            const {x, y} = person.position;
            node.style.transform = `translate(${x}px, ${y}px)`;
            node.style.zIndex = Math.max(0, Math.round(y)); // 越近的人蓋在越前面

            const token = person.mind
                || (person.kind === 'regular' && person.state === 'walk-deal' ? 'heart' : person.state);
            if(node.dataset.token !== token){
                node.dataset.token = token;
                replay(node, 'pop');
            }
            // 倒數環：看見與眼紅是越來越少，聊天是越來越滿
            const left = person.state === 'chat' ? 1 - person.left : person.left;
            node.style.setProperty('--left', left.toFixed(3));
            node.classList.toggle('urgent', person.state === 'saw' && person.left < 0.3);
            node.classList.toggle('shaking', person.shaking);
            node.classList.toggle('walking', person.action === 'walk');
        }
    }

    createPerson(person){
        const ring = document.createElementNS(SVG, 'svg');
        ring.setAttribute('class', 'token-ring');
        ring.setAttribute('viewBox', '0 0 84 84');
        const circle = document.createElementNS(SVG, 'circle');
        circle.setAttribute('cx', 42);
        circle.setAttribute('cy', 42);
        circle.setAttribute('r', 39);
        circle.setAttribute('pathLength', 1);
        ring.append(circle);

        const token = el('span', 'person-token', ring);
        token.dataset.hintExtra = '';
        const body = person.kind === 'regular' ? 'img/v2/person-regular.svg'
            : person.kind === 'police' ? 'img/v2/police.svg'
            : BODIES[person.look % BODIES.length];
        const node = el('div', 'person', token, image(body, 'person-body'));
        node.dataset.kind = person.kind;
        return node;
    }

    personElement(person){
        return this.people.get(person);
    }

    /** 離開街頭時清掉只屬於那一刻的東西。 */
    clearStreet(){
        $('floats').replaceChildren();
        this.bannerQueue = [];
        this.bannerNow = null;
        this.bannerPaused = false;
        clearTimeout(this.bannerTimer);
        this.bannerTimer = 0;
        $('banner').hidden = true;
        $('weather').className = 'weather';
        // 場景被藏起來時動畫不會播完，沒清掉的話回來會重播一次
        for(const node of this.master.querySelectorAll('.wave, .coin')) node.remove();
        this.master.classList.remove('tada', 'nope');
        this.stage.classList.remove('jolt', 'red-light');
        $('score').classList.remove('bump');
        $('regulars').classList.remove('bump');
    }

    /** 進入選擇題前的預告符號：寬版是圓圈下跳動的點，窄版是閃爍的驚嘆號。 */
    warningElement(){
        const mark = $('warning-mark');
        return mark.offsetParent ? mark : this.timeline.querySelector('.step-point').parentElement;
    }

    // ---- 一瞬間的回饋 ----

    /**
     * 畫面上方的一句話，一次一句；同時念給螢幕報讀器聽。
     * priority：0 一般消息、1 玩法說明、2 現在就得知道的事（警察來了）。
     *           數字大的排前面；比正在顯示的那句重要，就直接換掉它。
     * still()：輪到它時再問一次，回傳 false 表示事情已經過了，不顯示。
     * onShow()：真的顯示出來時才呼叫。
     * ttl：排隊超過這麼多毫秒就不顯示了。
     */
    banner(text, {priority = 0, still, onShow, ttl = Infinity} = {}){
        if(this.bannerNow?.text === text || this.bannerQueue.some(entry => entry.text === text)) return;
        const entry = {text, priority, still, onShow, expires: performance.now() + ttl};
        if(!priority){
            // 一般消息最多排兩則，舊的先丟
            const news = this.bannerQueue.filter(other => !other.priority);
            if(news.length >= 2) this.bannerQueue.splice(this.bannerQueue.indexOf(news[0]), 1);
        }
        const at = this.bannerQueue.findIndex(other => other.priority < priority);
        this.bannerQueue.splice(at < 0 ? this.bannerQueue.length : at, 0, entry);
        if(this.bannerPaused) return;
        if(!this.bannerNow || priority > this.bannerNow.priority) this.nextBanner();
    }

    nextBanner(){
        clearTimeout(this.bannerTimer);
        this.bannerTimer = 0;
        let entry;
        do{
            entry = this.bannerQueue.shift();
        }while(entry && (performance.now() > entry.expires || entry.still?.() === false));
        this.bannerNow = entry ?? null;
        const node = $('banner');
        if(!entry){
            node.hidden = true;
            return;
        }
        entry.onShow?.();
        node.textContent = entry.text;
        node.hidden = false;
        replay(node, 'show');
        $('announcer').textContent = entry.text;
        // 字越多留越久
        this.bannerTimer = setTimeout(() => this.nextBanner(), Math.min(4500, 1400 + entry.text.length * 110));
    }

    /** 暫停時提示也停住；繼續後這一句重新算時間。 */
    pauseBanner(paused){
        if(paused === this.bannerPaused) return;
        this.bannerPaused = paused;
        clearTimeout(this.bannerTimer);
        this.bannerTimer = 0;
        if(paused){
            if(this.bannerNow) this.bannerQueue.unshift({...this.bannerNow, expires: Infinity});
            this.bannerNow = null;
        }else{
            this.nextBanner();
        }
    }

    /** 給螢幕報讀器的街頭狀況（有人看見、有人眼紅）。畫面上看不到；一般狀況最多每 2.5 秒說一次。 */
    announce(text, urgent = false){
        const now = performance.now();
        if(!urgent && now - this.liveAt < 2500) return;
        this.liveAt = now;
        $('street-live').textContent = text;
    }

    /** 在舞台座標 (x, y) 冒出一小段字，往上飄走。 */
    float(text, x, y, kind = ''){
        const box = $('floats');
        while(box.children.length >= MAX_FLOATS) box.firstChild.remove();
        const node = el('span', 'float ' + kind, text);
        node.style.left = x + 'px';
        node.style.top = y + 'px';
        node.onanimationend = () => node.remove();
        box.append(node);
    }

    floatAtMaster(text, kind){
        const {offsetLeft, offsetTop, offsetWidth} = this.master;
        // 窄版的街賣者緊貼著上方的牌子，飄字改從肩膀的高度冒出來
        const y = this.stage.classList.contains('compact') ? offsetTop + 44 : offsetTop - 6;
        this.float(text, offsetLeft + offsetWidth / 2, y, kind);
    }

    floatAtPerson(person, text, kind){
        this.float(text, person.position.x + 55, person.position.y - 40, kind);
    }

    shakeMaster(){
        replay(this.master, 'tada');
    }

    /** 叫賣的聲波：從腳下擴散出去的兩圈。 */
    shoutWave(big){
        for(const delay of [0, 120]){
            const wave = el('span', 'wave' + (big ? ' big' : ''));
            wave.style.animationDelay = delay + 'ms';
            wave.onanimationend = () => wave.remove();
            this.master.append(wave);
        }
    }

    dropCoin(){
        const coin = el('span', 'coin', '$');
        coin.onanimationend = () => coin.remove();
        this.master.append(coin);
        replay($('score'), 'bump');
    }

    /** game.js 通知發生了什麼事，這裡決定畫面怎麼反應。 */
    fx(type, data, game){
        switch(type){
            case 'phase':
                this.setPhase(game);
                break;
            case 'event':
                this.setEvent(data.on ? data.event : null);
                $('weather').className = 'weather' + (data.on ? ' ' + data.event.type : '');
                break;
            case 'light':
                this.stage.classList.toggle('red-light', data.red);
                break;
            case 'shout':
                this.shakeMaster();
                this.shoutWave(game.build.method === 'loud');
                if(data.crowd) this.floatAtMaster(`一次來了 ${data.called} 位`, 'good');
                break;
            case 'tired':
                this.master.classList.remove('tada'); // 兩個動畫都作用在同一張圖上，後面的會蓋掉搖頭
                replay(this.master, 'nope');
                break;
            case 'deal':
                this.dropCoin();
                this.floatAtMaster(data.again ? `再來一張 +${data.price}` : `+${data.price}`, data.happy ? 'money' : 'money dull');
                break;
            case 'miss':
                this.floatAtPerson(data.person, '走了', 'dull');
                break;
            case 'scare':
                replay(this.stage, 'jolt');
                if(data.count) this.floatAtMaster(`嚇跑 ${data.count} 位`, 'bad');
                break;
            case 'regular':
                this.floatAtPerson(data.person, '記得你了', 'good');
                replay($('regulars'), 'bump');
                break;
            case 'chat-broken':
                this.floatAtPerson(data.person, '下次再聊', 'dull');
                break;
            case 'scent':
                this.floatAtPerson(data.person, '好香', 'good');
                break;
        }
    }

    applyWorld({compact, scale, width, height, master, horizon}){
        this.stage.classList.toggle('compact', compact);
        const style = this.stage.style;
        style.width = width + 'px';
        style.height = height + 'px';
        style.transform = `scale(${scale}) translateX(-50%)`;
        style.setProperty('--horizon', horizon + 'px');
        style.setProperty('--scale', scale);
        this.master.style.left = master.x + 'px';
        this.master.style.top = master.y + 'px';
    }
}

function setLink(link, url){
    if(url) link.href = url;
    else link.removeAttribute('href');
    link.target = '_blank';
    link.rel = 'noopener';
}
