/**
 * 六道題目的選項、效果與知識說明。
 * description 與 information 是原作的題目文字與田野資料，除非有新的田野內容，否則不要改寫。
 *
 * 每個選項：
 * - effectInfo：選項下方的一句效果說明
 * - tip：選完後的玩法提示（這個選項在街頭上要注意什麼）
 * - effect(b)：改動「攤位條件」b（見 createBuild），實際的規則在 game.js、數值在 rules.js
 * - requires(b)：回傳 false 時這個選項不能選，locked 是畫面上顯示的原因
 */
import {RULES} from './rules.js';

/** 一局開始時的攤位條件。選項的 effect 會改這個物件。 */
export function createBuild(){
    return {
        role: 0,                 // 1 身障者、2 街友、3 老人家
        group: null,             // true 集團、false 獨立
        product: '',             // flower, gum, goods, lottery
        venue: '',               // mrt, road, night
        method: '',              // board, loud, quiet
        sympathy: null,          // true 訴諸同情、false 不訴諸同情
        price: RULES.startPrice, // 一筆成交的金額
        sawAdd: 0,               // 加在「看見」機率上
        sawMult: 1,              // 乘在「看見」機率上
        sawSteps: 1,             // 「看見」持續時間的倍率
        peopleMult: 1,           // 路人數量的倍率
        redeyeMult: 1,           // 眼紅機率的倍率
        cooldownMult: 1,         // 喘氣時間的倍率
        buyerSpeed: 1,           // 被叫到的人走過來的速度倍率
        chatChance: RULES.chat.chance,
        chatSteps: 1,            // 聊天時間的倍率
        strikes: RULES.strikes,  // 被嚷嚷幾次會有警察來
        policeSteps: RULES.policeSteps,
    };
}

const questions = [
    {
        name: "Q1 創業家角色",
        description: "虛擬是美好的，因為我們有得選擇。請選擇你的街頭創業家屬性",
        options: [
            {
                name: 'A',
                value: '身障者',
                img: 'img/1-disable.png',
                rwd_img: 'img/mobile-1-disable.png',
                effectInfo: '消費機率高',
                tip: '',
                effect(b){
                    b.role = 1;
                    b.sawAdd += 0.008;
                },
            },
            {
                name: 'B',
                value: '街友',
                img: 'img/1-homeless.png',
                rwd_img: 'img/mobile-1-homeless.png',
                effectInfo: '消費機率低',
                tip: '',
                effect(b){
                    b.role = 2;
                    b.sawAdd += 0.006;
                },
            },
            {
                name: 'C',
                value: '老人家',
                img: 'img/1-oldman.png',
                rwd_img: 'img/mobile-1-oldman.png',
                effectInfo: '消費機率中等',
                tip: '',
                effect(b){
                    b.role = 3;
                    b.sawAdd += 0.007;
                },
            },
        ],
        information: "<div class='answer-bottom-line'><div class='data-img img-answer-search'></div><div class='answer-title'>弱勢狀態時選擇成為街頭者的原因，多來自於經濟、工作形式、以及環境三種考量。</div></div><div class='answer-section'><div class='data-img img-answer-a1-money'></div> <h3>經濟</h3><p>經濟考量是弱勢者選擇街賣最普遍的原因。然而，壓力未必只有個人生計。如一位街賣者受訪時所說：「若不需負擔媽媽看護費用，我自己是可以過的」。</p></div><div class='answer-section'><div class='data-img img-answer-a1-people'></div><h3>工作形式</h3><p>街賣者因為生理上或家庭上的問題，無法從事一般公司的工作型態，而街賣擁有的自由度或彈性，就成為他們的選擇。受訪街賣者曾提到無法負荷先前工作上的肢體負荷，所以選擇離開。</p></div><div class='answer-section'><div class='data-img img-answer-a1-home'></div><h3>環境</h3><p>相對於一般的工作環境，街賣環境可能遇到更多的同理者（即使仍有少數還抱歧視心態的民眾），這樣溫暖的環境氛圍也是特定個案青睞街賣行業的原因之一。</p></div>",
    },
    {
        name: "Q2 獨立或集團",
        description: "初次在街頭創業，你想加入集團合作還是獨立自強呢？",
        options: [
            {
                name: 'A',
                value: '獨立',
                img: 'img/2-individual.png',
                rwd_img: 'img/mobile-2-individual.png',
                effectInfo: '生活較自由，客人容易記得你',
                tip: '買得開心的客人有時會想聊兩句。這時先別叫賣，聊完他就會記得你。',
                effect(b){
                    b.group = false;
                    b.chatChance *= 1.5;
                },
            },
            {
                name: 'B',
                value: '集團',
                img: 'img/2-group.png',
                rwd_img: 'img/mobile-2-group.png',
                effectInfo: '商品與場地選擇多，有夥伴照應',
                tip: '被嚷嚷太多次，就得先收攤避一避。有夥伴幫忙，可以多撐一次，也回來得快。',
                effect(b){
                    b.group = true;
                    b.strikes += 1;
                    b.policeSteps *= 0.6;
                },
            },
        ],
        information: "<div class='answer-section-title'><div class='data-img img-answer-search'></div><p>許多人對於街賣集團有著許多疑問，人生百味團隊實地走訪了台北兩個團體，發現其多為合作社或一般公司形式進行，有些為出外打拚的身障者提供正餐與住宿，有些因交通安全考量提供接送。</p></div><div class='answer-section'><div class='data-img img-answer-a2-img' role='img' aria-label='示意圖：握手圖示標著「合作社」，大樓圖示標著「一般公司」，後面用一條線接到刀叉、房子、汽車三個圖示。'></div></div>\
<div class='answer-section'><div class='data-img img-answer-a2-img2' role='img' aria-label='示意圖：大小不一的圓圈，其中三個寫著「THE BIG ISSUE TAIWAN」、「地瓜媽媽」、「人生百味」，其他是空白的。'></div><p class='answer-float-left answer-upper-line'>台北地區目前有六至七個街賣團體，此外更有大誌、華山地瓜媽媽、人生百味等</p></div>\
<div class='answer-section'><p class='answer-upper-line'>獨立與團體街賣各有優劣勢，但街頭並不只屬於行人，也屬於暫時住宿者，以及在街頭上討生活的人們。</p></div>",
    },
    {
        name: "Q3 商品",
        description: "身為一個街頭創業家，身上帶些商品也是合情合理的，你會選擇販賣什麼呢？",
        options: [
            {
                name: 'A',
                value: '玉蘭花',
                img: 'img/3-flower.png',
                rwd_img: 'img/mobile-3-flower.png',
                effectInfo: '一串 25 元，花香會引人注意',
                tip: '每賣出一串，旁邊的路人可能被花香吸引。',
                effect(b){
                    b.product = 'flower';
                    b.price = 25;
                },
            },
            {
                name: 'B',
                value: '口香糖',
                img: 'img/3-gum.png',
                rwd_img: 'img/mobile-3-gum.png',
                effectInfo: '一包 20 元，順手就買',
                tip: '有些人看見了就順手來買，不用等你叫賣。',
                effect(b){
                    b.product = 'gum';
                    b.price = 20;
                    b.sawMult *= 1.5;
                    b.buyerSpeed = 1.6;
                },
            },
            {
                name: 'C',
                value: '日用品',
                img: 'img/3-tissue.png',
                rwd_img: 'img/mobile-3-tissue.png',
                effectInfo: '單價約 50 元，客人會考慮比較久',
                tip: '看見你的人比較少，但他們會多停一下。',
                requires: b => b.group !== false,
                locked: '獨立經營時沒有這個選項',
                effect(b){
                    b.product = 'goods';
                    b.price = 50;
                    b.sawMult *= 0.38;
                    b.sawSteps *= 1.4;
                },
            },
            {
                name: 'D',
                value: '彩券',
                img: 'img/3-lottery.png',
                rwd_img: 'img/mobile-3-lottery.png',
                effectInfo: '一張 20 元，有人會再買一張',
                tip: '運氣好的時候，一位客人會買兩張。',
                requires: b => b.role === 1,
                locked: '這次的角色沒有這個選項',
                effect(b){
                    b.product = 'lottery';
                    b.price = 20;
                },
            },
        ],
        information: "<div class='answer-section-title'><div class='data-img img-answer-search'></div><p>目前市面上的街頭商品，多以玉蘭花、彩券與日用品為主。<br>由於無法大量批發，以及每月能販售的數量有限，為了維持生計多會將價格訂得高於市價。但也因此產生被消費者認為太貴且品質不清楚，而不願意購買的困境。</p>\
<div class='answer-section'><div class='data-img img-answer-a3-img' role='img' aria-label='示意圖：兩堆疊起來的物品被打上紅色叉，標著「無法大量批發」；箭頭指向「高於市價」和「數量有限」兩個圖示。下方有一個人，旁邊是兩個問號和「品質」兩個字。'></div></div>",
    },
    {
        name: "Q4 場地",
        description: "選擇販賣地點非常重要的，請問你覺得哪裡街賣最舒服？",
        options: [
            {
                name: 'A',
                value: '車站出口',
                img: 'img/4-MRT.png',
                rwd_img: 'img/mobile-4-MRT.png',
                effectInfo: '人一波一波地來，眼紅的人也多',
                tip: '聽到出站的聲音，就準備迎接一波人。',
                effect(b){
                    b.venue = 'mrt';
                    b.peopleMult *= 0.75;
                    b.redeyeMult *= 1.5;
                },
            },
            {
                name: 'B',
                value: '馬路上',
                img: 'img/4-street.png',
                rwd_img: 'img/mobile-4-street.png',
                effectInfo: '人潮較少，紅燈時大家會停下來',
                tip: '紅燈亮起時，多等幾個人看見你再叫賣。',
                effect(b){
                    b.venue = 'road';
                    b.peopleMult *= 0.7;
                },
            },
            {
                name: 'C',
                value: '夜市',
                img: 'img/4-nightmarket.png',
                rwd_img: 'img/mobile-4-nightmarket.png',
                effectInfo: '人潮多，但容易遭人忽視',
                tip: '人很多，但看見你的時間很短，要叫得快。',
                requires: b => b.group !== false,
                locked: '獨立經營時沒有這個選項',
                effect(b){
                    b.venue = 'night';
                    b.peopleMult *= 1.6;
                    b.sawMult *= 0.72;
                    b.sawSteps *= 0.6;
                    b.redeyeMult *= 0.7;
                },
            },
        ],
        information: "<div class='answer-section-title'><div class='data-img img-answer-search'></div><p>街賣者多為身體行動較不便者，因此選擇地點時機能與人潮同樣重要。廁所、飲水機回家交通的便利性都是十分重要的考量。</p>\
<p>另外有分流動或定點兩種賣法，不一定會每日出現在同點。人氣街賣者就像POP-UP SHOP一樣，撞見時會充滿驚喜呢。<div class='data-img img-answer-a4-img' role='img' aria-label='示意圖：「POP-UP SHOP」字樣，旁邊是一個地圖定位標記，上方有三道放射狀的記號。'></div></p></div>",
    },
    {
        name: "Q5 販售方式",
        description: "傍晚人潮正多，你會怎麼宣傳讓自己生意興隆？",
        options: [
            {
                name: 'A',
                value: '製作看板',
                img: 'img/5-board.png',
                rwd_img: 'img/mobile-5-board.png',
                effectInfo: '客人會多看兩眼',
                tip: '「看見」的倒數變長，可以等更多人再一起叫。',
                effect(b){
                    b.method = 'board';
                    b.sawMult *= 1.4;
                    b.sawSteps *= 1.5;
                },
            },
            {
                name: 'B',
                value: '大聲叫賣',
                img: 'img/5-loudly.png',
                rwd_img: 'img/mobile-5-loudly.png',
                effectInfo: '喊一聲就有人注意，也容易惹人眼紅',
                tip: '每喊一聲，路過的人都可能看過來，也可能開始打量你。',
                effect(b){
                    b.method = 'loud';
                    b.redeyeMult *= 1.2;
                },
            },
            {
                name: 'C',
                value: '安靜等客',
                img: 'img/5-silence.png',
                rwd_img: 'img/mobile-5-silence.png',
                effectInfo: '喘得快，也比較少人眼紅',
                tip: '喊完很快就能再喊，聊天也比較快聊完。',
                effect(b){
                    b.method = 'quiet';
                    b.cooldownMult *= 0.55;
                    b.redeyeMult *= 0.4;
                    b.sawMult *= 1.1;
                    b.chatSteps *= 0.7;
                },
            },
        ],
        information: "<div class='answer-section-title'><div class='data-img img-answer-search'></div><p>許多人常認為，街賣是一份低門檻的工作，所以才會有許多弱勢者從事，但低技術門檻的工作比比皆是，超過九成過去有其他工作經驗。</p>\
<p>且街賣也絕非低門檻的工作，夏天早上悶熱、下午暴雨，冬天賣到四肢冰冷，天氣再熱也不敢喝太多水，因為行動不方便，而廁所距離很遠，吃飯要找無障礙空間，被警察取締，還要面對面向路人推銷忍耐冷潮熱諷，若不是有高度的覺悟與毅力，絕對撐不了幾天就放棄了。</p></div>",
    },
    {
        name: "Q6 同情心銷售",
        description: "競爭好激烈啊！！會放大決請大家發揮愛心以同情購買嗎？",
        options: [
            {
                name: 'A',
                value: '是',
                img: 'img/6-Sympathy.png',
                rwd_img: 'img/mobile-6-Sympathy.png',
                effectInfo: '買的人變多，但會越來越少',
                tip: '每成交一筆，下一位就更難被打動；有些人買得不甘願。這一段熟客不會出現。',
                effect(b){
                    b.sympathy = true;
                },
            },
            {
                name: 'B',
                value: '否',
                img: 'img/6-noSympathy.png',
                rwd_img: 'img/mobile-6-noSympathy.png',
                effectInfo: '熟客會回來找你',
                tip: '記得你的熟客，這一段都會回來。',
                effect(b){
                    b.sympathy = false;
                    b.sawMult *= RULES.noSympathy.saw;
                },
            },
        ],
        information: "<div class='answer-section-title'><div class='data-img img-answer-search'></div><p>以同情的基礎的銷售，就好像是一種捐款，必需不斷的向消費者傳達自身「匱乏」的訊息才能得到生活所需的收入，因此買賣雙方其實很難形成真誠的關係，並且一旦讓消費者明顯的感覺到，你生活改善了，很有可能就造成這樣收入的減少甚至是終止。</p>\
<p>另一方面，對於是否需要渲染同情，街賣者心中其實也充滿矛盾。除了怕破壞隱性的同情關係之外，也可能是因擔心弄巧成拙影響收入。這類矛盾與壓抑的心態，自然會阻礙街賣者與消費者做更深的互動。</p></div>",
    },
];

/** 每一局都從原始資料重新複製一份。 */
export function createQuestions(){
    return questions.map(question => ({
        ...question,
        options: question.options.map(option => ({...option})),
    }));
}
