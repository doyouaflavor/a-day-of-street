/** 之後可能要換的網址與文字都集中在這裡。url 留空字串時，按鈕會保留位置但不能點。 */
export const config = {
    // 正式網址，分享時用這個。換網址時，index.html 的 og:url、og:image 也要一起改。
    siteUrl: 'https://doyouaflavor.github.io/a-day-of-street/',

    // 首頁左上角「人生百味」（舊版的連結就是空的）
    homeUrl: '',

    // 首頁與選單裡的「回報意見」
    feedbackUrl: 'https://docs.google.com/forms/d/14aCYSKBP61mnE_dy07YokfY1c-IDtnSu7UfSCEkpU_Q/viewform',

    // 結局頁下方的按鈕。【待 owner 更新】都是 2016 年的連結，先照舊保留。
    endingLinks: [
        {label: '更多關於街賣的知識', url: 'http://doyouaflavor.blogspot.tw'},
        {label: '尋找街賣攻略和彩蛋(準備中)', url: 'http://doyouaflavor.blogspot.tw'},
        {label: 'FlyingV 贊助街賣計劃', url: 'https://www.flyingv.cc/project/9420', highlight: true},
    ],
};
