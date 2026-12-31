/** 第一次進街頭的四步教學：文字與要框出的目標。什麼時候出現由 game.js 決定。 */
import {showHints} from './hints.js';

function tutorialSteps(level, game, view){
    const {name} = game;
    const master = () => view.master;
    const person = index => () => view.personElement(game.people[index]);

    return [
        [
            {target: master, text: `${name}是一名街賣者，正在熙熙攘攘的路上販賣商品!!`},
            {target: master, text: `點擊${name}時，就會對附近的人進行叫賣。喊完要喘口氣，腳下的圈滿了才能再喊`},
            {target: master, text: '現在點擊看看'},
        ],
        [
            {target: person(0), text: '這是路人'},
            {target: person(0), text: `當路人頭上出現「看見」符號時，點一下${name}，所有看見的路人會一起走過來跟${name}消費。符號外面的圈走完，他就離開了。`},
            {target: master, text: '現在點擊看看。'},
        ],
        [
            {target: person(1), text: '這個人眼紅了。這時叫賣的話，他會大聲嚷嚷，把想買的人嚇走；被嚷嚷太多次，警察就會來關切。平常要等他頭上的圈走完、離開了再叫賣。'},
            {target: master, text: '這次先叫一聲，看看會發生什麼事。'},
        ],
        [
            {target: master, text: '每隔一段時間會出現選擇，不同選擇會影響你的環境變因。'},
            {target: () => view.warningElement(), text: '在進入選擇題之前，會出現預告符號。'},
            {target: () => view.timeline, text: '隨著時間的推演，日光的更迭，你必須努力在黑夜來臨前賺取夠多的錢。'},
            {target: master, text: '客人買得甘願，牆上就會亮起一盞燈。有人買完想聊兩句時先別叫賣，聊完他就會記得你。'},
            {target: master, text: '現在就來挑戰如何能在一天內賺取最多錢吧!!'},
        ],
    ][level];
}

export function runTutorial(level, game, view, sounds, onSeen){
    const finish = () => {
        onSeen?.();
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
