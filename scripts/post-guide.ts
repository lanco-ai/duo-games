import { games, gameGroup, gameGroups } from "../shared/catalog";
import { goals } from "../shared/postcard";
import { writeFileSync } from "node:fs";
const changes: Record<string, string> = {
  "fate-tarot":
    "一人选牌，另一人猜。每轮交换身份，猜中三次通关。猜牌时等对方锁定就能用星光排除一张错牌。",
  "animal-tavern":
    "轮流偷偷倒果汁，允许多报或少报一格。选「叫板」后若溢出就得分，猜错送分。接杯后正好八格你赢，溢出则对手赢。每人整局可用一次技能，只有两种可能时能直接看出实倒量。",
  "tide-chess":
    "实时对局中先选牌与港口，点亮格选目标。每港含两列，该港有得分棋就能收两分运费。撞港时只有得分棋较多者收运费，数量一样都落空。第五回合起不能连走同一港。第九回合起按港内得分棋数加一收运费，最多四分。异步桌不争港。",
  "talk-cards": "同屏也能轮流换卡，试试留下共同喜欢的问题。",
  "draw-guess": "猜方在选词时给出蓝色第一笔，画方续接两端再让 TA 猜词。",
  "mind-meld": "先各选一枚词贝，揭开后联想同一个词。选到同一枚会补充探测。",
  "know-me": "主持人选展厅，两人分别作答。越靠后的题，星星奖励和风险越高。",
  gomoku:
    "五连或取够三对都能赢。用己方两子夹住连续两枚敌子，收走这对。初期横竖夹，满十手也能斜夹。选点时红叉标出会取走的子。移星同样可以夹取。悔棋要双方同意，取走的棋子和花对数一起还原。",
  "red-thread":
    "两人站稳同时长按合跃或 F，再左右调落点。达到下次高度后重新充能。",
  "my-eyes": "引路人选金边灯号，行者跟着点同一符号，再走进紫色渡口抄近路。",
  "love-slots": "挑战看两个人完成的甜蜜任务数，不看运气和币数。",
  "heart-bounce": "连击每满五次额外加五分。",
  "puck-sling": "区分到时领先和真正清台，连续对战累计胜局。",
  "puzzle-us": "边拼边看各自贡献，按难度提示两人各自的目标块数。",
  heartbeat: "爱心和星敲中鼓，普通音符敲对应侧。每段合拍达标点灯加分。",
  survival: "先暗选装备，同款才生效。帐篷保护失误，燃料补能，烟花加分。",
  "spot-difference": "拖动滑块比对，一人点图圈出不同，搭档限时选出变化类型。",
  "coop-kitchen":
    "选订单发食材，搭档限时加工装盘。再走到餐盘取菜，送到出餐口。",
  "couple-ludo": "让步送出较大的骰子，近路成功进四格、失败退两格。",
  "hide-seek": "首个干扰会挂门铃。搜查者点门换房，跨房扣时，轻行能避铃一次。",
  "couple-jump":
    "领航选飞行高度，起跳者按住蓄力松开落台。穿环集三颗宝石可跳级。",
};
const esc = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const header = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#e5e5de">
<title>双人邮册 · 二人世界</title>
<style>
*{box-sizing:border-box}
html{scroll-padding-top:84px}
body{margin:0 auto;padding:clamp(12px,3vw,34px) clamp(12px,3vw,30px) 54px;max-width:1020px;color:#3c4144;background:radial-gradient(circle at 2px 2px,#7a603613 1px,transparent 1.1px) 0 0/16px 16px,linear-gradient(#dbdfdc,#faf3e6 60%,#f6f0e4) fixed;font:15px/1.65 system-ui,sans-serif}
header,article{padding:18px;border-radius:22px;background:#fffdf5;border:1px solid white;box-shadow:0 14px 28px -18px #61492342,0 2px 6px #613a140b}
header{text-align:center}
h1,h2,h3,a{color:#425e77}
h1{font:600 clamp(26px,6vw,38px) "Kaiti SC",KaiTi,serif;letter-spacing:.1em;margin:0}
p{margin:7px 0}
header p{color:#72644f;margin-bottom:0}
nav{display:flex;align-items:center;justify-content:center;gap:5px;position:sticky;top:0;z-index:1;margin:12px auto;background:#fffdf5ed;backdrop-filter:blur(10px);padding:9px;border-radius:20px;max-width:580px;box-shadow:0 5px 15px #61492312}
a{text-decoration:none}
nav a{flex:1;text-align:center;white-space:nowrap;font-size:14px;font-weight:600;padding:7px 0;border-radius:12px}
nav a:hover,nav a:first-child{background:#425e77;color:white}
details{max-width:720px;margin:14px auto 0;border-top:1px dashed #85673440;padding-top:12px;text-align:left}
summary{cursor:pointer;color:#425e77;text-align:center;font-weight:600}
section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:13px}
article{display:flex;flex-direction:column;gap:5px}
article p{margin:5px 0 10px}
h2{font-size:21px;margin:24px 3px 10px}
h3{margin:0;font-size:18px}
h3 span{color:#ab8046;font-size:13px;font-weight:500;letter-spacing:.05em}
small{color:#736f67}
article b{font-size:13px;color:#826335;border-top:1px dashed #85673436;padding-top:10px;margin-top:auto}
article a{font-size:14px;font-weight:600;margin-top:4px;width:100%;display:block;text-align:center;padding:8px 0;background:#edf0ed;border-radius:12px}
article a:hover{background:#dce2df}
@media(min-width:720px){article a{padding:6px 0}}
</style>
</head>
<body>
<header>
<h1>双人邮册</h1>
<p>${games.length} 款小游戏 · 和 TA 一起盖章</p>
<details>
<summary>印章、连局和半途岛怎么解锁？</summary>
<p>正常结算收一枚印章，达成挑战拿金章。选「再来一局」接着计分，最多三局，一方先赢两局就结束。回大厅会重置这组比分，邮册留在房间里。</p>
<p>收下第一枚印章后，在半途岛两岸种同一种作物。趁它还在生长时帮 TA 浇水，剩余时间减半，收成再多一份。</p>
</details>
</header>
<nav><a href="./">回首页</a>${gameGroups.map((g) => '<a href="#' + g + '">' + g + "</a>").join("")}</nav>`;
let number = 0;
const shelves = gameGroups
  .map((group) => {
    const cards = games
      .filter((g) => gameGroup(g) === group)
      .map((g) => {
        const order = String(++number).padStart(2, "0");
        return `<article>
<h3><span>${order}</span> ${esc(g.name)}</h3>
<small>${g.devices === "both" ? "一台也能玩" : "两台设备"} · ${esc(g.duration)}</small>
<p>${esc(changes[g.id] || g.tagline)}</p>
<b>金章 · ${esc(goals[g.id][0])}</b>
<a href="./#play/${g.id}" aria-label="查看${esc(g.name)}玩法">查看玩法 →</a>
</article>`;
      })
      .join("\n");
    return `<h2 id="${group}">${group}</h2><section>\n${cards}\n</section>`;
  })
  .join("\n");
writeFileSync(
  "web/public/together.html",
  header + "\n" + shelves + "\n</body></html>\n",
);
