/** 路人：只管狀態、倒數與走路。規則在 game.js，畫面在 view.js。 */

export const LOOKS = 4; // 一般路人有幾種穿著，只是外觀

export class Person {
    /**
     * @param rng 回傳 0–1 亂數的函式
     * @param kind 'normal'、'regular'（熟客）或 'police'
     */
    constructor(id, x, y, rng = Math.random, kind = 'normal'){
        this.id = id;
        this.kind = kind;
        this.look = Math.floor(rng() * LOOKS);
        this.position = {x, y};
        this.target = {x, y};
        this.vel = rng() * 4 + 3;
        this.action = 'stop';   // stop, walk, kill
        // idle 路過、hmm 打量、redeye 眼紅、yell 嚷嚷、saw 看見、walk-deal 走過來買、chat 聊兩句、leave 離開
        this.state = 'idle';
        this.timer = 0;         // 目前這個狀態還剩幾步；負數代表不倒數（教學用）
        this.total = 0;         // 這個狀態一開始有幾步，畫倒數環用
        this.mind = '';         // '', good, bad, heart（成為熟客）, miss（沒等到就走了）
        this.shaking = false;
    }

    /** 倒數環剩下的比例，0–1。 */
    get left(){
        if(this.timer < 0 || this.total <= 0) return 1;
        return Math.max(0, Math.min(1, this.timer / this.total));
    }

    wait(state, steps){
        this.state = state;
        this.timer = this.total = steps;
    }

    /** 倒數一步；回傳 true 代表這一步剛好數完。 */
    tick(){
        return this.timer > 0 && --this.timer === 0;
    }

    goto(x, y){
        this.target = {x, y};
        this.action = 'walk';
    }

    yell(steps){
        this.wait('yell', steps);
        this.action = 'stop';
        this.shaking = true;
    }

    comeToBuy({x, y}, speed){
        this.state = 'walk-deal';
        this.vel = Math.max(this.vel, speed);
        this.goto(x, y);
    }

    leave({x, y}){
        this.state = 'leave';
        this.shaking = false;
        this.goto(x, y);
    }

    move(speed = 1){
        if(this.action !== 'walk') return;
        const arrivedX = this.stepAxis('x', speed);
        const arrivedY = this.stepAxis('y', speed);
        if(arrivedX && arrivedY){
            this.action = this.state === 'leave' ? 'kill' : 'stop';
        }
    }

    /** 往目標走一步；回傳「走之前」是否已經在目標上。 */
    stepAxis(axis, speed){
        const distance = this.target[axis] - this.position[axis];
        const vel = this.vel * speed;
        if(Math.abs(distance) <= vel){
            this.position[axis] = this.target[axis];
        }else{
            this.position[axis] += vel * Math.sign(distance);
        }
        return distance === 0;
    }
}
