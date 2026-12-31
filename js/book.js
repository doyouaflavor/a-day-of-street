/**
 * 創業手帳：只存在這台裝置的瀏覽器裡（localStorage），不會上傳，也不存玩家的名字。
 * 記錄看過教學沒有、最好的收入、拿過哪些稱號、選過哪些選項。存不了（例如無痕模式）就當作沒有。
 */
const STORAGE_KEY = 'street-book';

function read(){
    try{
        const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if(data && typeof data === 'object') return data;
    }catch{ /* 讀不到就用空白的 */ }
    return {};
}

export class Book {
    constructor(){
        const data = read();
        this.tutorial = data.tutorial === true;                 // 看過教學了
        this.plays = Number.isFinite(data.plays) ? data.plays : 0;
        this.best = Number.isFinite(data.best) ? data.best : 0; // 最好的收入
        this.titles = Array.isArray(data.titles) ? data.titles.filter(key => typeof key === 'string') : [];
        this.tried = Array.isArray(data.tried) ? data.tried.filter(key => typeof key === 'string') : [];
    }

    save(){
        try{
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                tutorial: this.tutorial, plays: this.plays, best: this.best,
                titles: this.titles, tried: this.tried,
            }));
        }catch{ /* 存不了就算了 */ }
    }

    sawTutorial(){
        if(this.tutorial) return;
        this.tutorial = true;
        this.save();
    }

    hasTried(questionIndex, optionName){
        return this.tried.includes(questionIndex + optionName);
    }

    /** 一局結束時記下來；回傳這一局有沒有破紀錄、稱號是不是第一次拿到。 */
    record(game){
        const newBest = this.plays > 0 && game.income > this.best;
        const newTitle = !this.titles.includes(game.result.key);
        this.plays++;
        this.best = Math.max(this.best, game.income);
        if(newTitle) this.titles.push(game.result.key);
        game.selected.forEach(({option}, index) => {
            if(!this.hasTried(index, option.name)) this.tried.push(index + option.name);
        });
        this.save();
        return {newBest, newTitle};
    }
}
