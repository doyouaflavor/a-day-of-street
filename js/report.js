/**
 * 成績回報。目前「不會送出任何資料」，之後要接回時只需要改 submitReport。
 *
 * 舊版做法：結局與離開網頁時，用同步 XMLHttpRequest 以 GET 送到 Google 表單
 *   https://docs.google.com/forms/d/1pGHh6EeLxIp4AfbOfJr0qWNK75-T-dZW7auzidndHcM/formResponse
 * 每個欄位的參數名稱是 entry.<entry>，最後加上 submit=submit。
 *
 * 接回之前請先確認：
 * - 內容含玩家自己輸入的名字，要先決定是否收集、怎麼告知。
 * - 改用非同步的 fetch（mode: 'no-cors'）或 navigator.sendBeacon，不要用同步請求。
 * - 舊版第 10、11 欄疑似對調：註解寫「miss 量」的欄位送的是趕走人數，
 *   「趕走數量」送的是 miss 人數。下面照舊版實際送出的對應，用舊資料時要留意。
 */
export function buildReport(game){
    const choice = index => game.selected[index]?.option.name ?? '';
    return [
        {entry: 1275687024, label: '姓名', value: game.name},
        {entry: 248967896, label: '第一題', value: choice(0)},
        {entry: 1976142292, label: '第二題', value: choice(1)},
        {entry: 164500138, label: '第三題', value: choice(2)},
        {entry: 1577046484, label: '第四題', value: choice(3)},
        {entry: 1424987075, label: '第五題', value: choice(4)},
        {entry: 1114063609, label: '第六題', value: choice(5)},
        {entry: 714982201, label: '出現人數', value: game.allPeopleCount},
        {entry: 1610838322, label: '成交量', value: game.countDealedPeople},
        {entry: 444985876, label: '警察逼逼次數', value: game.countRedeyeYellPeople},
        {entry: 1449750782, label: 'miss量', value: game.countGetOutPeople},
        {entry: 71287881, label: '趕走數量', value: game.countMissPeople},
        {entry: 1921663805, label: '開心人數', value: game.countGoodMindPeople},
        {entry: 741409202, label: '不開心人數', value: game.countBadMindPeople},
        {entry: 370171931, label: '總分', value: game.total_score},
        {entry: 653881628, label: '稱號', value: game.final_title},
    ];
}

/** 每局結束時呼叫一次。目前刻意什麼都不做；要接回時在這裡送出 buildReport(game)。 */
export function submitReport(game){
}
