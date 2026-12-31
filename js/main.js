/** 進入點：把規則（game）、畫面（view）、音效（sounds）、手帳（book）接在一起。 */
import {Game} from './game.js';
import {View} from './view.js';
import {SoundBoard} from './sound.js';
import {Book} from './book.js';
import {computeWorld} from './world.js';
import {runTutorial} from './tutorial.js';
import {shareResult} from './share.js';
import {submitReport} from './report.js';

const $ = id => document.getElementById(id);
const frame = $('street');
const view = new View();
const sounds = new SoundBoard();
const book = new Book();
const measure = () => computeWorld(innerWidth, innerHeight);

/** 事件 → 音效。檔案音效與合成的短音（見 sound.js）都用名字播放。 */
const FX_SOUNDS = {
    saw: 'saw', hmm: 'hmm', redeye: 'redeye', miss: 'miss', tired: 'tired',
    chat: 'chat', regular: 'regular', 'regular-visit': 'visit', 'walk-in': 'saw',
    police: 'police', 'police-end': 'click', wave: 'wave', scent: 'saw',
};

/**
 * 第一次遇到某件事時，在畫面上方說明一次（每次開啟網頁各一次）。
 * 函式會收到事件資料，回傳要顯示的句子。
 */
const TIPS = {
    tired: () => '喊完要喘口氣，等腳下的圈滿了才能再喊',
    hmm: () => '有人在打量你。等他眼紅了，就先別叫賣',
    annoyed: () => '沒有人在看的時候叫賣，容易引來打量的眼光',
    chat: () => '他想聊兩句。先別叫賣，聊完他就會記得你',
    regular: () => '多了一位熟客，之後他會自己回來找你',
    'regular-visit': () => '熟客回來了，不用叫賣他也會過來',
    scare: ({limit}) => `被嚷嚷了。累積 ${limit} 次就得先收攤避一避`,
    'walk-in': () => '有人看見了就順手來買',
    scent: () => '花香讓旁邊的人看了過來',
    crowd: () => '一次來了好幾位，街上熱鬧起來，更多人會注意到你',
};
/** 輪到這句說明時，事情還在不在。已經過去的就留到下次再說。 */
const watching = () => game.people.some(person => person.state === 'hmm' || person.state === 'redeye');
const STILL = {
    tired: () => game.cooldown > 0,
    hmm: watching,
    annoyed: watching,
    chat: () => game.people.some(person => person.state === 'chat'),
    'regular-visit': () => game.people.some(person => person.kind === 'regular'),
};
const tipsShown = new Set();
/** 每次都會發生的消息（紅燈、列車到站）只說前幾次，之後看號誌就知道了。 */
const newsLeft = {light: 2, wave: 2};

function showTip(key, data){
    if(tipsShown.has(key) || !TIPS[key]) return;
    // 真的顯示出來才算說過：排隊時被清掉或過時的，下次還會再說
    view.banner(TIPS[key](data), {priority: 1, still: STILL[key], onShow: () => tipsShown.add(key)});
}

function onFx(type, data){
    view.fx(type, data, game);
    if(FX_SOUNDS[type]) sounds.play(FX_SOUNDS[type]);
    switch(type){
        case 'phase':
            if(game.build.sympathy === true){
                view.banner('你請大家發揮愛心。買的人越多，下一位就越難被打動', {priority: 2});
            }else if(game.build.sympathy === false && game.visits.length){
                view.banner('入夜了，記得你的人會回來', {ttl: 6000});
            }else{
                view.banner(data.phase.name, {ttl: 4000});
            }
            break;
        case 'event':
            if(data.on) view.banner(data.event.hint, {ttl: 5000});
            break;
        case 'light':
            if(data.red && newsLeft.light-- > 0){
                view.banner('紅燈了，大家停下來。多等幾個人看見你再叫賣', {ttl: 2500});
            }
            break;
        case 'wave-soon':
            if(newsLeft.wave-- > 0) view.banner('列車到站，一波人要出來了', {ttl: 2500});
            break;
        case 'saw':
        case 'walk-in':
            if(game.active){
                const count = game.people.filter(person => person.state === 'saw').length;
                if(count) view.announce(`${count} 個人看見你了`);
                showTip(type, data);
            }
            break;
        case 'redeye':
            view.announce('有人眼紅了，先別叫賣', true);
            break;
        case 'redeye-gone':
            if(!game.people.some(person => person.state === 'redeye')) view.announce('眼紅的人走了', true);
            break;
        case 'hmm':
            if(game.active) showTip(data.annoyed ? 'annoyed' : 'hmm', data);
            break;
        case 'shout':
            sounds.play('sell');
            if(data.crowd){
                sounds.play('crowd');
                showTip('crowd', data);
            }
            break;
        case 'deal':
            sounds.play(data.happy ? 'coin' : 'coin_bad');
            if(data.again) sounds.play('regular');
            break;
        case 'scare':
            sounds.play('sell');
            sounds.play('bark');
            if(game.active) showTip('scare', data);
            break;
        case 'police':
            view.announce('有人報了警，先收攤避一避', true); // 畫面中央的告示已經寫了，這裡只念給報讀器
            break;
        case 'police-end':
            view.banner('可以繼續做生意了', {ttl: 3000});
            break;
        default:
            if(game.active) showTip(type, data);
    }
}

const game = new Game(measure(), {
    stateChanged: () => view.showScene(game, book),
    render: () => view.render(game),
    sound: name => sounds.play(name),
    stopSound: name => sounds.stop(name),
    fx: onFx,
    tutorial: level => runTutorial(level, game, view, sounds, () => book.sawTutorial()),
    finished(){
        view.showRecord(book.record(game), book);
        submitReport(game);
    },
});
view.renderBook(book);
// 網址加上 ?debug 時，把內部物件放到 window.street，方便在主控台檢查與測試
if(new URLSearchParams(location.search).has('debug')) window.street = {game, view, book, sounds};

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
    game.skipTutorial = book.tutorial && !$('replay-tutorial').checked;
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
