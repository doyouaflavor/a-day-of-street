/** 把 Game 的狀態畫到網頁上。 */
import {config} from './config.js';
import {shareUrl} from './share.js';

const $ = id => document.getElementById(id);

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

export class View {
    constructor(){
        this.scenes = document.querySelectorAll('[data-scene]');
        this.stage = $('stage');
        this.master = $('master');
        this.timeline = $('timeline');
        this.people = new Map(); // Person → 畫面元素
        this.master.addEventListener('animationend', event => {
            if(event.animationName === 'tada') this.master.classList.remove('tada');
        });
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

    /** 換場景時呼叫一次。 */
    showScene(game){
        for(const scene of this.scenes) scene.hidden = scene.dataset.scene !== game.state;
        if(game.state === 'question') this.renderQuestion(game);
        if(game.state === 'answer') this.renderAnswer(game);
        if(game.state === 'street') this.renderStreet(game);
        if(game.state === 'ending') this.renderEnding(game);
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

    renderQuestion(game){
        const {name, description, options} = game.question;
        $('question-text').textContent = `${name}. ${description}`;
        $('options').replaceChildren(...options.map(option => {
            const small = el('source');
            small.media = '(max-width: 767px)';
            small.srcset = option.rwd_img;
            const button = el('button', 'option',
                el('picture', 'option-img', small, image(option.img)),
                el('span', 'option-label',
                    el('span', 'option-text', `${option.name}.${option.value}`),
                    el('span', 'option-effect', option.effectInfo)));
            button.type = 'button';
            button.dataset.option = option.name;
            button.onclick = () => game.choose(option);
            return button;
        }));
    }

    renderAnswer(game){
        const {option, question} = game.selected.at(-1);
        $('answer-value').textContent = option.value;
        $('answer-effect').textContent = option.effectInfo;
        $('answer-img').src = option.img;
        $('answer-content').innerHTML = question.information; // 內容只來自 data.js
    }

    renderStreet(game){
        $('master-img').src = `img/street-role-${game.role}.png`;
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
    }

    renderEnding(game){
        $('ending-img').src = game.selected[0].option.img;
        $('ending-score').textContent = game.total_score;
        $('ending-title').textContent = game.final_title;
        $('share-message').replaceChildren();
        $('ending-choices').replaceChildren(...game.selected.map(({question, option}) =>
            el('li', 'choice',
                el('span', 'choice-question', question.name),
                el('span', 'choice-answer', `${option.name} ${option.value}`),
                el('span', 'choice-effect', option.effectInfo))));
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
        $('score').textContent = game.total_score;
        $('arrow').hidden = !game.arrow;
        $('menu-button').hidden = !started;
        $('pause-menu').hidden = !game.pause;
        this.stage.classList.toggle('paused', game.pause);
        this.stage.classList.toggle('warning', game.warning);
        this.stage.inert = game.pause;

        // 每過一題，黃線會多跳過一個圓圈的寬度（算式在 game.css 的 .bar-fill）
        const passed = started ? game.countdown - game.currentTime : 0;
        this.timeline.style.setProperty('--progress', passed / game.countdown);
        this.timeline.style.setProperty('--passed', Math.floor(passed / (game.countdown / game.data.length)));

        this.renderPeople(game.people);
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
                const token = el('span', 'person-token');
                token.dataset.hintExtra = '';
                node = el('div', 'person', token, image('img/person.png', 'person-body'));
                this.people.set(person, node);
                $('people').append(node);
            }
            const {x, y} = person.position;
            node.style.transform = `translate(${x}px, ${y}px)`;
            node.style.zIndex = Math.max(0, Math.round(y)); // 越近的人蓋在越前面
            node.dataset.token = person.mind || person.state;
            node.classList.toggle('shaking', person.shaking);
        }
    }

    personElement(person){
        return this.people.get(person);
    }

    /** 進入選擇題前的預告符號：寬版是圓圈下跳動的點，窄版是閃爍的驚嘆號。 */
    warningElement(){
        const mark = $('warning-mark');
        return mark.offsetParent ? mark : this.timeline.querySelector('.step-point').parentElement;
    }

    shakeMaster(){
        this.master.classList.remove('tada');
        void this.master.offsetWidth; // 讓瀏覽器重新開始播動畫
        this.master.classList.add('tada');
    }

    dropCoin(){
        const coin = el('span', 'coin', '$');
        coin.onanimationend = () => coin.remove();
        this.master.append(coin);
    }

    applyWorld({compact, scale, width, height, master}){
        this.stage.classList.toggle('compact', compact);
        const style = this.stage.style;
        style.width = width + 'px';
        style.height = height + 'px';
        style.transform = `scale(${scale}) translateX(-50%)`;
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
