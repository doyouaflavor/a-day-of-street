---
name: 街頭創業家的一天
description: 人生百味的三分鐘街賣體驗遊戲：一張會動的田野資訊圖。
colors:
  street-teal: "#3FAA96"
  street-teal-deep: "#2F8777"
  paper-cream: "#FFF0E3"
  pavement-sand: "#EEDAC6"
  ink-brown: "#764143"
  line-brown: "#774242"
  stall-red: "#DB534B"
  coin-yellow: "#F7D767"
  chalk-white: "#F0F8FF"
  pill-red: "#DE574B"
  pill-red-rim: "#FFB2B2"
  signal-orange: "#F28138"
  slate-teal: "#486E74"
  focus-orange: "#FF9900"
  token-teal: "#39AB96"
  token-alert: "#E56969"
  ground-shadow: "#CCB59E"
  art-sky: "#94CEE2"
  art-sun: "#FAE38F"
  art-amber: "#FBB03B"
  art-terracotta: "#E0957B"
  art-sage: "#C7CB99"
  art-denim: "#778AB8"
  sky-dawn: "#FDE9DC"
  sky-noon: "#FFF6DE"
  sky-rain: "#DCE3E4"
  sky-dusk: "#FAD7B8"
  sky-night: "#4F5B82"
  ground-night: "#8B8798"
  muted-line: "#B5A096"
typography:
  display:
    fontFamily: "'PingFang TC', 'LiHei Pro', 'Microsoft JhengHei', 'Noto Sans TC', 'Noto Sans CJK TC', sans-serif"
    fontSize: "clamp(34px, 11vw, 45px)"
    fontWeight: 700
    lineHeight: 1.3
  headline:
    fontFamily: "'PingFang TC', 'LiHei Pro', 'Microsoft JhengHei', 'Noto Sans TC', 'Noto Sans CJK TC', sans-serif"
    fontSize: "25px"
    fontWeight: 400
    lineHeight: 1.3
  title:
    fontFamily: "'PingFang TC', 'LiHei Pro', 'Microsoft JhengHei', 'Noto Sans TC', 'Noto Sans CJK TC', sans-serif"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: 1.5
  body:
    fontFamily: "'PingFang TC', 'LiHei Pro', 'Microsoft JhengHei', 'Noto Sans TC', 'Noto Sans CJK TC', sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "'PingFang TC', 'LiHei Pro', 'Microsoft JhengHei', 'Noto Sans TC', 'Noto Sans CJK TC', sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  sm: "3px"
  md: "8px"
  tab: "10px"
  pill: "30px"
  full: "50%"
spacing:
  xs: "5px"
  sm: "10px"
  md: "20px"
  lg: "30px"
  xl: "50px"
components:
  button-primary:
    backgroundColor: "{colors.stall-red}"
    textColor: "#FFFFFF"
    rounded: "{rounded.pill}"
    padding: "8px 30px"
  option-pill:
    backgroundColor: "{colors.pill-red}"
    textColor: "#FFFFFF"
    rounded: "{rounded.pill}"
    height: "38px"
    width: "148px"
  option-pill-hover:
    backgroundColor: "#C9453A"
  effect-chip:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.ink-brown}"
    rounded: "{rounded.sm}"
    padding: "5px"
  tab-button:
    backgroundColor: "{colors.street-teal}"
    textColor: "#FFFFFF"
    rounded: "{rounded.tab}"
    height: "40px"
    padding: "0 14px"
  dashboard:
    backgroundColor: "{colors.street-teal}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    height: "60px"
  dashboard-score:
    backgroundColor: "{colors.street-teal-deep}"
    textColor: "#FFFFFF"
    width: "156px"
  next-bar:
    backgroundColor: "{colors.slate-teal}"
    textColor: "#FFFFFF"
    typography: "{typography.headline}"
    padding: "20px"
  result-button:
    backgroundColor: "{colors.stall-red}"
    textColor: "{colors.chalk-white}"
    width: "185px"
    padding: "10px"
  status-chip:
    backgroundColor: "{colors.street-teal-deep}"
    textColor: "#FFFFFF"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: "30px"
    padding: "0 10px"
  banner:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.ink-brown}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "6px 18px"
  float-label:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.ink-brown}"
    rounded: "{rounded.pill}"
    padding: "1px 10px"
  float-label-money:
    backgroundColor: "{colors.coin-yellow}"
    textColor: "{colors.ink-brown}"
  stamp-card:
    backgroundColor: "{colors.paper-cream}"
    textColor: "{colors.ink-brown}"
    rounded: "{rounded.md}"
    padding: "14px 8px"
  stamp-seal:
    textColor: "{colors.stall-red}"
    rounded: "{rounded.full}"
    size: "56px"
---

# Design System: 街頭創業家的一天

## Overview

**Creative North Star: "會動的田野筆記"**

這個遊戲看起來像一本田野調查筆記裡的資訊圖活了過來。底色是暖米色的紙，路面是再深一階的沙色，一條咖啡色的線把牆和地分開。人物與物件是扁平的向量線稿：咖啡色的圓頭描邊、平塗的粉彩色塊、主角背後墊一顆大圓。介面則用街頭招牌的青綠色，像一塊掛在畫面上方的看板。

它的語氣是溫和、平視、帶一點俏皮。街賣者不是被憐憫的對象，路人也沒有臉孔上的善惡，只有頭上的對話泡泡說出他們此刻的狀態。畫面密度低，一次只要玩家看懂一件事：誰看見我了、誰在眼紅、今天過了多久。

這份文件記錄的是 2015 年美術定下、重寫版沿用的系統，以及新玩法在同一套語言裡加上的東西（`img/v2/` 的路人、泡泡、場地與道具）。之後新增的圖與動態，都要讓人看不出是後來加的。

**Key Characteristics:**
- 扁平向量線稿：咖啡色描邊、圓頭線端、粉彩平塗，沒有漸層與陰影。
- 暖米色的紙與沙色路面是世界；青綠色是介面；紅色只給「要你按下去」的東西。
- 路人沒有表情，狀態全部寫在頭上的泡泡裡；泡泡外面的圈是剩下的時間。
- 一天的時間寫在牆的顏色上：從清晨的粉米色走到入夜的靛藍。
- 版面是固定座標的舞台（寬版 960×600），整塊等比縮放。
- 文字是系統內建的繁體中文黑體，不載入網路字型。

## Colors

暖色的紙面上放一塊冷色的招牌：世界是米、沙、咖啡，介面是青綠，行動是紅。

### Primary
- **街牌青綠** (`street-teal`)：頁面底色、儀表板、分頁鈕、選單。它是「介面」的顏色，只要是遊戲世界以外的框架就用它。
- **深街牌綠** (`street-teal-deep`)：儀表板裡的收入欄、選單底、提示層的主要按鈕。永遠和街牌青綠成對出現，表示同一塊板子上凹下去的一格。

### Secondary
- **攤位紅** (`stall-red`)：主要行動（登記創業、重新遊玩、結局稱號的底）。
- **藥丸紅** (`pill-red`) 與 **粉紅框** (`pill-red-rim`)：選擇題的選項名牌，紅底加 4px 粉紅外框。
- **零錢黃** (`coin-yellow`)：時間軸已經走過的部分、成交時跳出的硬幣。它代表「賺到了」與「時間過了」，不拿來當一般強調色。

### Tertiary
- **招呼橘** (`signal-orange`)：知識說明頁的選項效果列。
- **石板青** (`slate-teal`)：知識說明頁底部的 NEXT 長條。
- **聚焦橘** (`focus-orange`)：鍵盤焦點外框，3px、外推 2px，全站一致。

### Neutral
- **紙米** (`paper-cream`)：首頁、選項區、街頭的牆面。
- **路面沙** (`pavement-sand`)：街頭的地面。
- **墨咖啡** (`ink-brown`)：米色紙面上的文字、輸入框的框線。
- **線稿咖啡** (`line-brown`)：所有插圖的描邊、牆與地的分界線、泡泡外的倒數圈、飄字與提示句的框。它和墨咖啡只差一點點，是原圖檔裡量到的顏色；畫線用這個，寫字用墨咖啡。CSS 裡是 `--ink`。
- **淡線** (`muted-line`)：還沒蓋到的章、沒成交的飄字。表示「這裡本來可以有東西」。
- **粉筆白** (`chalk-white`)：青綠底上的文字。
- **地影** (`ground-shadow`)：街賣者腳下的橢圓影子，唯一的「陰影」，而且是畫出來的。

### 插圖用色
`token-teal`、`token-alert`、`art-sky`、`art-sun`、`art-amber`、`art-terracotta`、`art-sage`、`art-denim` 只出現在插圖裡，不拿來做介面底色。泡泡是白底加 `token-teal` 外框；「看見」的眼睛用 `token-teal`，「眼紅」的星芒用 `token-alert`；成交後泡泡整顆填滿 `token-teal`。路人的衣服從 `art-sky`、`art-sun`、`art-terracotta`、`art-sage`、`art-denim` 與粉紅裡挑，一個人身上不超過三種顏色。

### 天色
街頭的牆與地會跟著一天的六段換色，1.5 秒慢慢過去。只有牆與地變色；人、泡泡、街賣者、儀表板不跟著變，才看得清楚。

| 時段 | 牆 | 地 |
| --- | --- | --- |
| 清晨 | `sky-dawn` | `pavement-sand` |
| 上午 | `paper-cream` | `pavement-sand` |
| 正午 | `sky-noon`（悶熱時 `#FFF1C4`） | `#F2E0C8` |
| 午後 | `#F6EDE2`（雷陣雨時 `sky-rain`） | `#EAD8C6`（雨時 `#D6CCC0`） |
| 傍晚 | `sky-dusk` | `#E8C6AA` |
| 入夜 | `sky-night` | `ground-night` |

### Named Rules
**線只有一種顏色。** 插圖的描邊一律是線稿咖啡，不用純黑，也不依物件換色。

**紅色是邀請。** 攤位紅與藥丸紅只給可以按的主要行動。警告與危險用 `token-alert` 的眼睛泡泡表達，不把整個畫面染紅。

**狀態不只靠顏色。** 每一種泡泡的輪廓都不一樣：看見是水滴形、打量是虛線、眼紅是星芒、想聊是方的對話框。色覺不同的人只看形狀也分得出來，而且每個狀態出現時都有自己的聲音。

**零錢黃是「得到了」。** 收入的飄字、硬幣、時間軸走過的部分、甘願的客人點亮的燈，都是零錢黃。除此之外不用它。

## Typography

**Display / Body Font:** 系統繁體中文黑體（PingFang TC、Microsoft JhengHei、Noto Sans TC，最後退到 sans-serif）

**Character:** 沒有個性的字，是刻意的。畫面的個性全部交給插圖，文字像資訊圖旁邊的圖說，乾淨、好讀、不搶戲。

### Hierarchy
- **Display**（700，clamp(34px, 11vw, 45px)）：只有首頁的遊戲名稱。
- **Headline**（400，25px）：NEXT 長條這種一個詞的大按鈕。
- **Title**（700，19px）：知識說明的小標、結局稱號、名字輸入框。
- **Body**（400，15–16px，行高 1.5–1.6）：題目、首頁說明、選項效果。知識說明內文是 14px。
- **Label**（400，14px）：窄版的選項效果、儀表板的小字。

### Named Rules
**不載入字型。** 遊戲不連到任何外部網站，字型也一樣。

**數字要站穩。** 會跳動的數字（收入、倒數）用 `font-variant-numeric: tabular-nums`，位數改變時旁邊的東西不能跟著晃。

## Layout

街頭是一個固定座標的舞台：寬版高 600、寬最多 960，視窗比較矮時整塊等比縮小；窄版（767px 以下）直接用螢幕大小，高度不足 480 才縮小。所有遊戲座標都在這個舞台裡計算，`js/world.js` 是唯一的來源。

- 斷點只有兩個：寬度 767px 以下是窄版；高度 560px 以下是手機橫放。
- 寬版時遊戲畫面在視窗裡垂直置中，最大寬度 960px（結局頁 1280px）。
- 舞台由上到下分成牆與地，交界的高度是 `world.horizon`（寬版 302、窄版 162）。場地的景物（車站、公車站牌、夜市攤位）、路燈、紅綠燈都「站」在這條線上；路人只在線以下走動。
- 儀表板固定在舞台上緣：寬版是 60px 高、下緣圓角的一塊板子，裡面是收入欄、太陽、六個圓圈的時間軸、月亮；窄版縮成 50px 的細條，收入欄掛在它下面。
- 儀表板下緣掛著一排小牌子（時段與天氣、熟客人數、被嚷嚷的次數），再往下是一條掛燈的線。提示句寬版出現在牌子下方，窄版出現在畫面下緣，不擋住街賣者。
- 選擇題寬版是等寬的直欄，插圖置中、名牌對齊在同一條水平線；窄版改成一列一個選項，左圖右字。
- 知識說明寬版是 37.5% 的圖卡加上文字欄；窄版上下堆疊。
- 間距的節奏是 5、10、20、30、50px。

## Elevation & Depth

這個世界是平的。沒有 `box-shadow`，沒有漸層，沒有模糊（暫停時整個舞台模糊是唯一的例外，用來表示「時間停了」）。

深度用兩個方法表達：街上的人依 y 座標排序，越靠近玩家的蓋在越前面；街賣者腳下有一塊畫出來的橢圓地影。

入夜後路燈會亮：那是燈頭後面一塊半透明的零錢黃圓形，平塗、沒有模糊，和地影是同一種畫法。

唯一用到陰影的地方是教學提示層：白色說明框有一層 `0 2px 12px rgb(0 0 0 / .4)`，後面的畫面用 55% 的黑遮住。它是疊在遊戲之外的說明，所以可以不遵守世界的規則。

### Named Rules
**畫出來的影子。** 需要落地感時，畫一塊 `ground-shadow` 的橢圓，不用 CSS 陰影。

## Shapes

形狀的語言是「圓」。人的頭是圓的，時間軸是圓圈，選項名牌是兩端全圓的藥丸，插圖主角背後墊一顆大圓，泡泡是圓的加一個尖角。

- 描邊：線稿咖啡，線端與轉角都是圓的。粗細跟著圖的大小走：場地與道具 2px、路人 1.4px（配合原本的角色圖）、泡泡 2.4–3.2px、牆與地的分界線 3px。
- 圓角：藥丸 22–30px（等於高度的一半）；儀表板與分頁鈕只圓一邊（8–10px），像掛在邊緣的板子；選單與提示框 3–5px。
- 邊框：名牌 4px 粉紅框；時間軸圓圈 3px 青綠框；輸入框 2px 墨咖啡框；飄字、提示句、收攤告示 2px 線稿咖啡框。
- 章是圓的：蓋到的是 3px 攤位紅實線、歪 8 度；還沒蓋到的是 2px 淡線虛線、擺正。
- 不用斜角、不用不規則的有機形狀、不用玻璃質感。

## Components

### 選項（選擇題）
整格都可以按。上面是插圖（寬版 230–350px 寬，窄版 120px 方形版本），下面是紅色藥丸名牌「A.身障者」，名牌下方接一張白底的效果說明。滑過時插圖微微變亮、名牌變深。

### 儀表板
畫面上方的青綠色看板，是街頭場景裡唯一的介面。左邊深綠格子是收入，中間是從太陽到月亮的時間軸：白色的線被零錢黃一點一點填滿，六個圓圈在答完該題後放進選項的小圖。進入下一題前三秒，下一個圓圈底下會有一顆點上下跳。

### 街賣者（叫賣鈕）
舞台中央的角色本身就是按鈕（120×160），腳下有地影。按下去時角色抖動一下（tada），腳下擴散出兩圈青綠的橢圓聲波。教學時頭上有一支上下浮動的箭頭。

喊完要喘口氣：腳下出現一圈橢圓，青綠色的線沿著它補滿，滿了就消失，表示可以再喊。喘的時候頭旁邊有三道弧線一呼一吸。這時候按下去，角色只會左右晃一下。

玩家的選擇會留在街賣者身邊：做了看板，左邊立一塊黃色的 A 字板；訴諸同情，右邊插一支愛心牌子，客人越買越多、它就越淡。

### 路人與泡泡
路人是圓頭、沒有表情的小人（120×154），有四種衣著；熟客圍著圍巾、提著袋子，一眼認得出來。狀態只用頭上 62×67 的泡泡表示，每一種的輪廓都不同：

| 泡泡 | 狀態 | 圖 |
| --- | --- | --- |
| 沒有泡泡 | 只是路過 | |
| 白底青綠框的水滴、青綠色眼睛 | 看見你了 | `img/game/like.svg` |
| 虛線的泡泡、三個點 | 在打量你，快要眼紅了 | `img/v2/token-hmm.svg` |
| 紅色星芒、裡面一隻皺眉的眼睛 | 眼紅了 | `img/v2/token-redeye.svg` |
| 整顆青綠、錢幣符號 | 正走過來買 | `img/v2/token-coming.svg` |
| 方的對話框、空心愛心 | 買完想聊兩句 | `img/v2/token-chat.svg` |
| 方的對話框、實心愛心 | 熟客 | `img/v2/token-heart.svg` |
| 整顆青綠、笑臉 | 買得甘願 | `img/game/bought.svg` |
| 整顆青綠、苦臉 | 買得不甘願，或被嚇跑 | `img/game/bad-mood.svg` |
| 淡色的泡泡、一道弧線 | 沒等到，走了 | `img/v2/token-miss.svg` |

會過期的狀態（看見、眼紅、聊天）外面有一圈 3px 的倒數環，從頂端順時針走。看見與眼紅是越走越少；聊天是越走越滿。看見的環是線稿咖啡，眼紅的是紅色，聊天的是陶土色。看見只剩三成時，泡泡會左右搖。

泡泡出現或換成另一種時，從底部的尖角彈出來（0.18 秒）。

### 飄字
事情發生的地方冒出一顆白底的小藥丸，往上飄一秒後消失：成交是零錢黃底的「+25」，沒等到是淡色的「走了」，多了熟客是綠字的「記得你了」，被嚷嚷是紅字的「嚇跑 2 位」。畫面上同時最多六顆。

### 小牌子與提示句
儀表板下緣掛著深綠色的小牌子：時段與天氣（「午後・雷陣雨」）、熟客人數（愛心加數字）、被嚷嚷的次數（一排哨子，亮起來的是已經被嚷嚷的；窄版放不下，改成一個哨子加「2/4」，有事件時時段牌只寫事件名）。小圖示墊一塊米色圓底，在深綠上才看得清楚。

提示句是一顆白底的長藥丸，一次一句，字越多留越久（約 2 到 4.5 秒），用來說明第一次遇到的事（「他想聊兩句。先別叫賣，聊完他就會記得你」）。同一句說明在同一次開啟裡只說一次；輪到它時事情已經過了就先不說，留到下次。玩法說明排在時段、紅燈這類消息前面。

### 燈
每一位買得甘願的客人，在牆上那條線掛上一顆 8px 的零錢黃圓點。那條線從小牌子的右邊開始，不被牌子蓋住。它不是分數，是這一天留下來的東西；結局頁會把同一串燈再排一次。

### 場地與天氣
場地的景物是 300×220 的 SVG，底邊就是牆與地的交界。路燈在右邊，入夜會亮。馬路場地多一支紅綠燈，紅燈時上面那顆變紅。下雨是整片斜線圖樣往左下移動。

### 收攤告示
警察來關切時，街賣者變淡，畫面中央出現白底的告示與一條會縮短的青綠進度條。不閃紅光、不搖晃畫面超過一下。

### 集章卡（結局）
一張米色的卡，像筆記本裡的一頁：最上面是稱號的理由，接著三個圓章並排（燈、熟、穩），虛線以下是四個數字、一串燈與一句話的回顧。蓋到的章是攤位紅的單字、歪歪地蓋下去；沒蓋到的是淡色虛線圓圈，下面寫目標與這次的數字。結局的小字都放在這張卡上，不直接寫在青綠底上。

### 硬幣
成交時從街賣者身上跳出一顆零錢黃的圓，裡面一個白色的 `$`，半秒內往上飄 60px 後消失。

### 按鈕
- **主要按鈕**：攤位紅、白字、藥丸形，2px 淺粉紅框。
- **結果按鈕**：攤位紅的矩形，185px 寬；贊助連結改用琥珀色底。
- **分頁鈕**：青綠色、只有上緣圓角，貼在畫面下緣（回報意見、選單）。
- **NEXT 長條**：石板青、滿版寬、底下一個白色倒三角。

### 輸入框
白底、2px 墨咖啡框、藥丸形、文字置中。聚焦時用內側的聚焦橘光暈。

### 教學提示
畫面變暗，一個白框圈出目標，旁邊一張白色小卡寫一句話，下面是進度點與「跳過教學」「我知道了」。

### 動態
- 狀態改變時才動。會持續播放的只有在叫你注意的東西（教學箭頭、預告點、快走掉的泡泡、喘氣的弧線）與下雨。
- 動得短：泡泡彈出 0.18 秒、聲波 0.5 秒、飄字 1 秒、章蓋下去 0.35 秒。進場用 `cubic-bezier(.16, 1, .3, 1)`，不用彈跳。只有天色是慢的（1.5 秒）。
- 走路時身體上下 3px；站著不動。
- `prefers-reduced-motion: reduce` 時裝飾動畫全部關掉，飄字與硬幣改成原地淡出。倒數環與喘氣圈是資訊，照常顯示。

## Do's and Don'ts

### Do:
- **Do** 新的圖用 SVG 畫：線稿咖啡（`#774242`）描邊、圓頭線端、平塗色塊，顏色從上面的插圖用色裡挑。
- **Do** 會過期的狀態都給它一圈倒數環。玩家不該猜「他還會等多久」。
- **Do** 新的玩法事件同時給三種回饋：形狀（泡泡或飄字）、一個短音、第一次發生時的一句提示。
- **Do** 讓路人維持沒有表情，把情緒放在頭上的泡泡。新的狀態就設計新的泡泡，並且形狀要和既有的不同。
- **Do** 把介面留在青綠色的板子上，把世界留在米色與沙色裡。
- **Do** 讓可以按的東西至少 44×44px，並保留 3px 聚焦橘的鍵盤焦點。
- **Do** 每加一個動畫，就在 `prefers-reduced-motion` 區塊裡關掉它。
- **Do** 米色紙面上的文字用墨咖啡，青綠底上的文字用白色。

### Don't:
- **Don't** 用漸層、玻璃質感、發光或 CSS 陰影做深度。
- **Don't** 用純黑描邊，或依物件更換描邊顏色。
- **Don't** 把街賣者畫得可憐、把路人畫成壞人。眼紅的人只是頭上多了一顆泡泡。警察只是走過去，不追、不罰、不沒收。
- **Don't** 讓天色蓋到人與泡泡上（不要用整個舞台的濾鏡或半透明遮罩做夜晚）。
- **Don't** 把燈、章、熟客做成排行榜或及格線。它們是這一天的紀錄，不是考試。
- **Don't** 載入網路字型、圖示字型或任何外部資源。
- **Don't** 只用顏色區分狀態。
- **Don't** 改寫知識說明（`js/data.js` 的 `information`）與它的資訊圖，那是田野資料。
