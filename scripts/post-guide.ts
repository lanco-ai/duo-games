import {games,gameGroup,gameGroups} from "../shared/catalog"
import {goals} from "../shared/postcard"
import {writeFileSync} from "node:fs"
const changes:Record<string,string>={
"tide-chess":"异步对局提前结束，未用的岛牌会退回背包。实时对局可以一起挑战牌型收集。",
"talk-cards":"同屏也能轮流换卡，试试留下共同喜欢的问题。",
"draw-guess":"交换画笔，连续猜对从第二题起每题加一分。",
"mind-meld":"揭晓后留出阅读时间，超时还有一次延长机会。",
"know-me":"每题揭晓都有讨论提示，想想哪次选择最出乎意料。",
gomoku:"结算明确谁兑现小约定，还能挑战斜线连五。",
"red-thread":"随时看见掉落与救援次数，一起找更稳的攀登路线。",
"my-eyes":"踩陷阱只退几步，撞开的门不会再被画成墙。",
"love-slots":"挑战看两个人完成的甜蜜任务数，不看运气和币数。",
"heart-bounce":"连击每满五次额外加五分。",
"puck-sling":"区分到时领先和真正清台，连续对战累计胜局。",
"puzzle-us":"边拼边看各自贡献，按难度提示两人各自的目标块数。",
heartbeat:"同步判定看两人打点的时间差，也看各自拍准了没有。",
survival:"提问者可以用场景道具暗示相同图标的选项。",
"spot-difference":"轮换找出下一处不同，就多两秒。",
"coop-kitchen":"高关卡订单来得更快，最多四单。无尽模式漏五单后正常结算。",
"couple-ludo":"让步送出较大的骰子，近路成功进四格、失败退两格。",
"hide-seek":"四轮轮换，双方各藏两次。脚步和可疑点不再直接锁定藏身处。",
"couple-jump":"蓄力补偿网络延迟，接力模式落在中心也能收心。"
}
const esc=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>两个人的游戏小册 · 二人世界</title>
<style>body{margin:auto;padding:22px 5vw 70px;max-width:940px;background:#fff8ed;color:#553d34;font:16px/1.65 system-ui,sans-serif}h1{font-size:clamp(24px,5vw,36px);margin:15px 0}nav{display:flex;gap:10px;flex-wrap:wrap;position:sticky;top:0;background:#fff8edee;padding:10px 0}a{padding:9px 14px;border-radius:24px;background:#38675d;color:white;text-decoration:none}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:14px}article{border-radius:20px;padding:16px;background:white;border:1px solid #eed7bf;box-shadow:0 4px #f3dfc8}h2{scroll-margin-top:130px}h3{margin:0}small{color:#407265}b{color:#a13d47}p{margin:8px 0}aside{background:#ffeadc;padding:18px;border-radius:20px}</style>
<h1>两个人的游戏小册</h1><p>101 款小游戏 · 还有一座半途岛</p>
<aside>今晚先玩一局心有灵犀，再试试双人厨房，最后去华科打卡拍合影。进房间搜索游戏名，就能邀请 TA。<p>正常结算收一枚印章，达成挑战拿金章。选「再来一局」接着计分，最多三局，一方先赢两局就结束。回大厅重置这组比分，邮册留在房间里。</p><b>半途岛 · 双生花</b><p>收下第一枚印章后，两岸种同一种作物，趁作物还在生长时帮 TA 浇水。剩余时间减半，收成再多一份。</p></aside>
<nav><a href="./">去玩</a>${gameGroups.map(g=>'<a href="#'+g+'">'+g+'</a>').join('')}</nav>
${gameGroups.map(group=>'<h2 id="'+group+'">'+group+'</h2><section>'+games.filter(g=>gameGroup(g)===group).map(g=>'<article><h3>'+g.emoji+' '+esc(g.name)+'</h3><small>'+(g.devices==="both"?"一台也能玩":"两台设备")+' · '+g.duration+'</small><p>'+esc(changes[g.id]||"新玩法 · "+g.tagline)+'</p><b>金章 · '+esc(goals[g.id][0])+'</b></article>').join("")+'</section>').join("")}</html>`
writeFileSync("web/public/together.html",html)
