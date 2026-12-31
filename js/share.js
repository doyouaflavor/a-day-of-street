/** 分享成績：優先用手機／瀏覽器內建的分享選單，沒有的話複製連結。 */
import {config} from './config.js';

export function shareUrl(){
    return config.siteUrl || location.origin + location.pathname;
}

/** 回傳 'shared'、'cancelled'、'copied' 或 'manual'（兩種都不行，請玩家自己複製）。 */
export async function shareResult(game){
    const url = shareUrl();
    if(navigator.share){
        try{
            await navigator.share({
                title: '人生百味〈街頭創業家的一天〉',
                text: `${game.name}在街頭創業過了一天：賺到 ${game.income} 元，認識了 ${game.regulars} 位熟客，稱號是「${game.final_title}」`,
                url,
            });
            return 'shared';
        }catch(error){
            if(error.name === 'AbortError') return 'cancelled';
        }
    }
    try{
        await navigator.clipboard.writeText(url);
        return 'copied';
    }catch{
        return 'manual';
    }
}
