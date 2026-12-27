import {games,gameGroup,gameGroups} from "../shared/catalog"
import {goals} from "../shared/postcard"
import {writeFileSync} from "node:fs"
const changes:Record<string,string>={
"tide-chess":"实时对局中先选牌与港口，点亮格选目标。每港含两列，该港有得分棋就能收两分运费。撞港时只有得分棋较多者收运费，数量一样都落空。第五回合起不能连走同一港。第九回合起按港内得分棋数加一收运费，最多四分。异步桌不争港。",
"talk-cards":"同屏也能轮流换卡，试试留下共同喜欢的问题。",
"draw-guess":"猜方在选词时给出蓝色第一笔，画方续接两端再让 TA 猜词。",
"mind-meld":"先各选一枚词贝，揭开后联想同一个词。选到同一枚会补充探测。",
"know-me":"主持人选展厅，两人分别作答。越靠后的题，星星奖励和风险越高。",
"gomoku":"五连或取够三对都能赢。用己方两子夹住连续两枚敌子，收走这对。初期横竖夹，满十手也能斜夹。选点时红叉标出会取走的子。移星同样可以夹取。悔棋要双方同意，取走的棋子和花对数一起还原。",
"red-thread":"两人站稳同时长按合跃或 F，再左右调落点。达到下次高度后重新充能。",
"my-eyes":"引路人选金边灯号，行者跟着点同一符号，再走进紫色渡口抄近路。",
"love-slots":"挑战看两个人完成的甜蜜任务数，不看运气和币数。",
"heart-bounce":"连击每满五次额外加五分。",
"puck-sling":"区分到时领先和真正清台，连续对战累计胜局。",
"puzzle-us":"边拼边看各自贡献，按难度提示两人各自的目标块数。",
"heartbeat":"爱心和星敲中鼓，普通音符敲对应侧。每段合拍达标点灯加分。",
"survival":"先暗选装备，同款才生效。帐篷保护失误，燃料补能，烟花加分。",
"spot-difference":"拖动滑块比对，一人点图圈出不同，搭档限时选出变化类型。",
"coop-kitchen":"选订单发食材，搭档限时加工装盘。再走到餐盘取菜，送到出餐口。",
"couple-ludo":"让步送出较大的骰子，近路成功进四格、失败退两格。",
"hide-seek":"首个干扰会挂门铃。搜查者点门换房，跨房扣时，轻行能避铃一次。",
"couple-jump":"领航选飞行高度，起跳者按住蓄力松开落台。穿环集三颗宝石可跳级。"
}
const esc=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>两个人的游戏小册 · 二人世界</title>
<style>body{margin:auto;padding:22px 5vw 70px;max-width:940px;background:#fff8ed;color:#553d34;font:16px/1.65 system-ui,sans-serif}h1{font-size:clamp(24px,5vw,36px);margin:15px 0}nav{display:flex;gap:10px;flex-wrap:wrap;position:sticky;top:0;background:#fff8edee;padding:10px 0}a{padding:9px 14px;border-radius:24px;background:#38675d;color:white;text-decoration:none}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:14px}article{border-radius:20px;padding:16px;background:white;border:1px solid #eed7bf;box-shadow:0 4px #f3dfc8}h2{scroll-margin-top:130px}h3{margin:0}small{color:#407265}b{color:#a13d47}p{margin:8px 0}aside{background:#ffeadc;padding:18px;border-radius:20px}</style>
<h1>两个人的游戏小册</h1><p>101 款小游戏 · 还有一座半途岛</p>
<aside>今晚先玩一局心有灵犀，再试试双人厨房，最后去华科打卡拍合影。进房间搜索游戏名，就能邀请 TA。<p>正常结算收一枚印章，达成挑战拿金章。选「再来一局」接着计分，最多三局，一方先赢两局就结束。回大厅重置这组比分，邮册留在房间里。</p><b>半途岛 · 双生花</b><p>收下第一枚印章后，两岸种同一种作物，趁作物还在生长时帮 TA 浇水。剩余时间减半，收成再多一份。</p></aside>
<nav><a href="./">去玩</a>${gameGroups.map(g=>'<a href="#'+g+'">'+g+'</a>').join('')}</nav>
${gameGroups.map(group=>'<h2 id="'+group+'">'+group+'</h2><section>'+games.filter(g=>gameGroup(g)===group).map(g=>'<article><h3>'+g.emoji+' '+esc(g.name)+'</h3><small>'+(g.devices==="both"?"一台也能玩":"两台设备")+' · '+g.duration+'</small><p>'+esc(changes[g.id]||"新玩法 · "+g.tagline)+'</p><b>金章 · '+esc(goals[g.id][0])+'</b></article>').join("")+'</section>').join("")}</html>`
writeFileSync("web/public/together.html",html)
