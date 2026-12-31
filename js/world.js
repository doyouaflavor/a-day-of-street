/**
 * 依可用的畫面大小算出街道的座標系統。遊戲邏輯只用這裡的座標，畫面再整體乘上 scale。
 * - 寬版（768px 以上）：高固定 600，寬最多 960；視窗比較矮時整體縮小。
 * - 窄版：直接用螢幕大小，太矮時（例如手機橫放）才縮小。
 */
export const PERSON = {width: 172, height: 220}; // 含頭上符號的範圍，沿用舊版
export const MASTER = {width: 120, height: 160};
export const COMPACT_MAX = 767; // 要和 game.css 的 @media 一致

export function computeWorld(viewWidth, viewHeight){
    const compact = viewWidth <= COMPACT_MAX;
    const minHeight = compact ? 480 : 600;
    const scale = Math.min(1, viewHeight / minHeight);
    const width = Math.min(960, viewWidth / scale);
    const height = compact ? Math.max(480, viewHeight) : 600;
    return {
        compact, scale, width, height,
        // 牆與地面交界的那條線
        horizon: compact ? 162 : 302,
        // 路人活動的範圍
        region: compact
            ? {left: 0, top: 180, right: width, bottom: height - 26}
            : {left: 0, top: 300, right: width, bottom: 600},
        // 街賣者左上角的位置
        master: {x: (width - MASTER.width) / 2, y: compact ? 90 : 185},
    };
}
