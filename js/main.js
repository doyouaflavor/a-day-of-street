/** 進入點：把規則（game）、畫面（view）、音效（sounds）接在一起。 */
import {Game} from './game.js';
import {View} from './view.js';
import {SoundBoard} from './sound.js';
import {computeWorld} from './world.js';
import {runTutorial} from './tutorial.js';
import {shareResult} from './share.js';
import {submitReport} from './report.js';

const $ = id => document.getElementById(id);
const frame = $('street');
const view = new View();
const sounds = new SoundBoard();
const measure = () => computeWorld(innerWidth, innerHeight);

const game = new Game(measure(), {
    stateChanged: () => view.showScene(game),
    render: () => view.render(game),
    sound: name => sounds.play(name),
    stopSound: name => sounds.stop(name),
    coin: () => view.dropCoin(),
    shouted: () => view.shakeMaster(),
    tutorial: level => runTutorial(level, game, view, sounds),
    finished: () => submitReport(game),
});

function resize(){
    const world = measure();
    frame.style.height = world.height * world.scale + 'px';
    view.applyWorld(world);
    game.resize(world);
}
addEventListener('resize', resize);
resize();

$('start-form').addEventListener('submit', event => {
    event.preventDefault();
    document.activeElement?.blur(); // 收起手機鍵盤
    game.start($('player-name').value.trim());
});
$('submit').disabled = false; // 程式載入完才開放，否則會變成瀏覽器原生送出、整頁重新載入
$('next').onclick = () => game.next();
$('master').onclick = () => game.shout();
$('dashboard').onclick = () => game.shout(); // 舊版點上方儀表板也算叫賣
function togglePause(){
    game.togglePause();
    if(game.pause) $('resume').focus();
    else view.focusScene('street');
}
$('menu-button').onclick = togglePause;
$('resume').onclick = togglePause;
addEventListener('keydown', event => {
    if(event.key === 'Escape' && !event.repeat && game.canPause) togglePause();
});
$('restart').onclick = () => game.replay();
$('replay').onclick = () => game.replay();
$('share').onclick = async () => view.showShareMessage(await shareResult(game));

const muteButton = $('mute');
function renderMute(){
    muteButton.setAttribute('aria-pressed', sounds.muted);
}
muteButton.onclick = () => {
    sounds.toggleMute();
    renderMute();
};
renderMute();
