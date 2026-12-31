/**
 * 簡單的提示層：把畫面變暗、框出一個目標，旁邊放一段說明。
 * steps: [{target: () => Element, text}]
 * 最後一步按「我知道了」呼叫 onDone，中途按「跳過教學」呼叫 onSkip。
 */
const GAP = 14;    // 框與說明之間的距離
const MARGIN = 12; // 說明與螢幕邊緣的最小距離
const PADDING = 6; // 框比目標大一點

/** 目標的範圍，連同突出在外面的符號（標了 data-hint-extra 的子元素）一起算。 */
function visibleBox(element){
    if(!element) return null;
    const boxes = [element, ...element.querySelectorAll('[data-hint-extra]')]
        .map(node => node.getBoundingClientRect())
        .filter(({width}) => width > 0);
    if(!boxes.length) return null; // 目標目前沒有顯示
    const left = Math.min(...boxes.map(box => box.left));
    const top = Math.min(...boxes.map(box => box.top));
    return {
        left, top,
        width: Math.max(...boxes.map(box => box.right)) - left,
        height: Math.max(...boxes.map(box => box.bottom)) - top,
    };
}

export function showHints(steps, {onStep, onDone, onSkip}){
    const layer = document.getElementById('hints');
    const ring = layer.querySelector('.hint-ring');
    const box = layer.querySelector('.hint-box');
    const text = layer.querySelector('.hint-text');
    const dots = layer.querySelector('.hint-dots');
    const skipButton = layer.querySelector('.hint-skip');
    const nextButton = layer.querySelector('.hint-next');
    const main = document.querySelector('main');
    let index = 0;

    function close(){
        layer.hidden = true;
        main.inert = false; // 提示期間，後面的遊戲不能操作
        removeEventListener('resize', place);
        nextButton.onclick = skipButton.onclick = null;
    }

    function show(){
        text.textContent = steps[index].text;
        dots.replaceChildren(...steps.map((_, i) => {
            const dot = document.createElement('span');
            dot.className = i === index ? 'active' : '';
            return dot;
        }));
        skipButton.hidden = index === steps.length - 1;
        place();
        nextButton.focus({preventScroll: true});
        onStep();
    }

    function place(){
        const target = visibleBox(steps[index].target());
        if(!target) return;
        const top = target.top - PADDING, left = target.left - PADDING;
        const width = target.width + PADDING * 2, height = target.height + PADDING * 2;
        Object.assign(ring.style, {
            transform: `translate(${left}px, ${top}px)`, width: width + 'px', height: height + 'px',
        });

        const {offsetWidth, offsetHeight} = box;
        const clamp = (value, max) => Math.max(MARGIN, Math.min(value, max - MARGIN));
        const below = top + height + GAP;
        const fitsBelow = below + offsetHeight + MARGIN <= innerHeight;
        const y = clamp(fitsBelow ? below : top - GAP - offsetHeight, innerHeight - offsetHeight);
        const x = clamp(left + width / 2 - offsetWidth / 2, innerWidth - offsetWidth);
        box.style.transform = `translate(${x}px, ${y}px)`;
    }

    nextButton.onclick = () => {
        if(index < steps.length - 1){
            index++;
            show();
        }else{
            close();
            onDone();
        }
    };
    skipButton.onclick = () => {
        close();
        onSkip();
    };
    addEventListener('resize', place);
    layer.hidden = false;
    main.inert = true;
    show();
}
