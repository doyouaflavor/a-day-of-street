/** 路人：只管狀態與走路，畫面由 view.js 負責。 */

const SAW_MIN = 30;     // 「看見」持續的最短、最長時間（單位：遊戲步，一步 33ms）
const SAW_MAX = 90;
const REDEYE_WAIT = 30; // 「眼紅」持續的時間
const YELL_TIME = 30;   // 停下來嚷嚷的時間，約一秒

export class Person {
    constructor(id, x, y){
        this.id = id;
        this.position = {x, y};
        this.target = {x: 0, y: 0};
        this.vel = Math.random() * 4 + 3;
        this.action = 'stop';   // stop, walk, kill
        this.state = 'idle';    // idle, saw, redeye, walk-deal, leave；'' 代表眼紅後被叫賣、正要離開
        this.waitInterval = 0;
        this.sawInterval = 0;
        this.yellInterval = 0;  // 眼紅的人被叫賣後，嚷嚷多久才離開
        this.mind = '';         // '', good, bad
        this.shaking = false;
    }

    goto(x, y){
        this.target = {x, y};
        this.action = 'walk';
    }

    see(){
        this.state = 'saw';
        this.sawInterval = Math.floor(Math.random() * (SAW_MAX - SAW_MIN) + SAW_MIN);
    }

    getJealous(){
        this.state = 'redeye';
        this.waitInterval = REDEYE_WAIT;
    }

    yell(){
        this.state = '';
        this.action = 'stop';
        this.shaking = true;
        this.yellInterval = YELL_TIME;
    }

    comeToBuy({x, y}){
        this.state = 'walk-deal';
        this.goto(x, y);
    }

    leave({x, y}){
        this.state = 'leave';
        this.goto(x, y);
    }

    move(){
        if(this.action !== 'walk') return;
        const arrivedX = this.step('x');
        const arrivedY = this.step('y');
        if(arrivedX && arrivedY){
            this.action = this.state === 'leave' ? 'kill' : 'stop';
        }
    }

    /** 往目標走一步；回傳「走之前」是否已經在目標上。 */
    step(axis){
        const distance = this.target[axis] - this.position[axis];
        if(Math.abs(distance) <= this.vel){
            this.position[axis] = this.target[axis];
        }else{
            this.position[axis] += this.vel * Math.sign(distance);
        }
        return distance === 0;
    }
}
