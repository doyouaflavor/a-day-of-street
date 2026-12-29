/** 第一次進街頭的四步教學：文字與要框出的目標。什麼時候出現由 game.js 決定。 */
import {showHints} from './hints.js';

function tutorialSteps(level, game, view){
    const {name} = game;
    const master = () => view.master;
    const person = index => () => view.personElement(game.people[index]);

    return [
        [
            {target: master, text: `${name}是一名街賣者，正在熙熙攘攘的路上販賣商品!!`},
            {target: master, text: `點擊${name}時，就會對附近的人進行叫賣`},
            {target: master, text: '現在點擊看看'},
        ],
        [
            {target: person(0), text: '這是路人'},
            {target: person(0), text: `當路人頭上有出現「看見」符號時，點一下${name}，路人會走過來跟${name}消費。`},
            {target: master, text: '現在點擊看看。'},
        ],
        [
            {target: person(1), text: '這個人眼紅了，這時叫賣的話，他會大聲嚷嚷叫警察把想買的人嚇走。'},
            {target: master, text: '現在叫賣看看。'},
        ],
        [
            {target: master, text: '每隔一段時間會出現選擇，不同選擇會影響你的環境變因。'},
            {target: () => view.warningElement(), text: '在進入選擇題之前，會出現預告符號。'},
            {target: () => view.timeline, text: '隨著時間的推演，日光的更迭，你必須努力在黑夜來臨前賺取夠多的錢。'},
            {target: master, text: '現在就來挑戰如何能在一天內賺取最多錢吧!!'},
        ],
    ][level];
}

export function runTutorial(level, game, view, sounds){
    const finish = () => {
        game.finishTutorial();
        view.focusScene('street');
        sounds.play('tut_next');
    };
    showHints(tutorialSteps(level, game, view), {
        onStep: () => sounds.play('tut_next'),
        onSkip: finish,
        onDone: level === 3 ? finish : () => {
            game.resumeTutorial();
            view.focusScene('street');
            sounds.play('tut_next');
        },
    });
}
