/**
 * 音效（Web Audio）。瀏覽器規定要有使用者操作才能出聲，所以第一次點擊或按鍵時才啟用；
 * 檔案會先下載好，啟用後再解碼。
 */
const FILES = {
    coin: 'button25.mp3',
    coin_bad: 'cancel2.mp3',
    bark: 'b_061.mp3',
    saw: 'b_017.mp3',
    sell: 'lay.mp3',
    click: 'bubble-burst1.mp3',
    click2: 'button70.mp3',
    alert: 'button36.mp3',
    tut_next: 'hito_ge_paku01.mp3',
    gong: 'ata_a11.mp3',
    gongong: 'gong-played1.mp3',
};
const LOOPS = new Set(['alert']);
const STORAGE_KEY = 'street-muted';
const LATE_MS = 400; // 還在解碼時按下的音效，超過這個時間就不補播

export class SoundBoard {
    constructor(){
        this.muted = readMuted();
        this.playing = new Map(); // 只記錄會循環的音效
        this.files = Object.fromEntries(Object.entries(FILES).map(([name, file]) => [
            name,
            fetch('sound/' + file)
                .then(response => response.ok ? response.arrayBuffer() : null)
                .catch(() => null), // 音效載不到不影響遊戲
        ]));

        // iOS 接電話或切換 App 後會停掉音效，所以每次操作都確認一次
        for(const type of ['pointerup', 'keydown', 'click']){
            addEventListener(type, () => this.unlock(), {capture: true, passive: true});
        }
        document.addEventListener('visibilitychange', () => {
            if(!this.context) return;
            if(document.hidden) this.context.suspend().catch(() => {});
            else this.context.resume().catch(() => {});
        });
    }

    unlock(){
        if(!this.context){
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if(!AudioContext) return;
            this.context = new AudioContext();
            this.output = this.context.createGain();
            this.output.gain.value = this.muted ? 0 : 1;
            this.output.connect(this.context.destination);
            this.buffers = Object.fromEntries(Object.entries(this.files).map(([name, file]) => [
                name,
                file.then(data => data && this.context.decodeAudioData(data)).catch(() => null),
            ]));
        }
        if(this.context.state !== 'running') this.context.resume().catch(() => {});
    }

    async play(name){
        if(!this.context) return;
        const loop = LOOPS.has(name);
        const token = {};
        if(loop){
            this.stop(name);
            this.playing.set(name, token);
        }
        const askedAt = performance.now();
        const buffer = await this.buffers[name];
        if(!buffer) return;
        if(loop ? this.playing.get(name) !== token : performance.now() - askedAt > LATE_MS) return;
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        source.loop = loop;
        source.connect(this.output);
        source.start();
        token.source = source;
    }

    stop(name){
        this.playing.get(name)?.source?.stop();
        this.playing.delete(name);
    }

    toggleMute(){
        this.muted = !this.muted;
        if(this.output) this.output.gain.value = this.muted ? 0 : 1;
        try{
            localStorage.setItem(STORAGE_KEY, this.muted ? '1' : '0');
        }catch{ /* 無痕模式等情況存不了就算了 */ }
        return this.muted;
    }
}

function readMuted(){
    try{
        return localStorage.getItem(STORAGE_KEY) === '1';
    }catch{
        return false;
    }
}
