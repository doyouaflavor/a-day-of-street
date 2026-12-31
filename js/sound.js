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

/**
 * 沒有音檔的短提示音，用振盪器直接合成：[波形, 音量, [頻率 Hz, 開始秒, 長度秒], ...]。
 * 聲音只是輔助，所有資訊在畫面上都看得到。
 */
const TONES = {
    hmm: ['triangle', 0.16, [247, 0, 0.09], [233, 0.1, 0.12]],          // 有人在打量你
    redeye: ['square', 0.07, [311, 0, 0.1], [262, 0.11, 0.1], [208, 0.22, 0.2]], // 眼紅了
    miss: ['sine', 0.12, [392, 0, 0.08], [294, 0.08, 0.16]],            // 沒等到，走了
    tired: ['sine', 0.14, [131, 0, 0.07]],                             // 還在喘
    chat: ['sine', 0.14, [523, 0, 0.09], [659, 0.1, 0.14]],             // 想聊兩句
    regular: ['sine', 0.16, [523, 0, 0.09], [659, 0.09, 0.09], [784, 0.18, 0.22]], // 多了一位熟客
    visit: ['sine', 0.14, [659, 0, 0.09], [784, 0.1, 0.16]],            // 熟客回來了
    crowd: ['triangle', 0.14, [392, 0, 0.07], [494, 0.07, 0.07], [587, 0.14, 0.18]], // 一次來了好幾位
    wave: ['sine', 0.14, [784, 0, 0.14], [659, 0.16, 0.24]],            // 出站的叮咚
    police: ['sine', 0.13, [1568, 0, 0.12], [1760, 0.13, 0.12], [1568, 0.26, 0.12], [1760, 0.39, 0.2]], // 哨音
};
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

    /** 合成一個短提示音。 */
    tone([type, volume, ...notes]){
        const now = this.context.currentTime;
        for(const [frequency, start, length] of notes){
            const oscillator = this.context.createOscillator();
            const gain = this.context.createGain();
            oscillator.type = type;
            oscillator.frequency.value = frequency;
            gain.gain.setValueAtTime(0, now + start);
            gain.gain.linearRampToValueAtTime(volume, now + start + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + start + length);
            oscillator.connect(gain).connect(this.output);
            oscillator.start(now + start);
            oscillator.stop(now + start + length + 0.02);
        }
    }

    async play(name){
        if(!this.context) return;
        if(TONES[name]){
            if(this.context.state === 'running') this.tone(TONES[name]);
            return;
        }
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
