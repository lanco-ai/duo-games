# 二人世界 · 双人游戏

两个人在各自的手机或电脑上，一起玩聊天卡、画画猜词、默契问答、五子棋、红线攀登、迷宫、颠爱心、拼图、节奏，以及求生欲·双人版、各看一半、双人厨房、心动棋、房间里的秘密、双人跳一跳和桌上弹射冰球。游戏按聊天、合作、较量、动作分组，卡片标明设备要求。

界面采用卡通场景、小动物角色和本地字体。界面改造说明见 [TOON-REDESIGN.md](docs/TOON-REDESIGN.md)，此前审核和回归记录见 [AUDIT-20261024.md](docs/AUDIT-20261024.md)。

玩法重做按 [P1–P7 方案](docs/REDESIGN-PLAN.md) 分阶段实现，已与桌上弹射冰球一起发布到 IP 主站；进度与验证见 [执行记录](docs/REDESIGN-PROGRESS.md)。

已部署：[打开二人世界](http://182.61.60.223:8790/)。一人创建房间，把邀请链接发给另一人即可。当前 IP 主站及回退记录见 [2026-10-28 部署说明](docs/IP-DEPLOYMENT-20261028.md)，此前域名站的历史记录见 [DEPLOYMENT.md](DEPLOYMENT.md)。

## 本地运行

需要 Node.js 22.13+（本次使用 22.23.2）。

```bash
npm ci
npm run build
npm start
```

访问 `http://127.0.0.1:8790/`。两个独立浏览器配置或无痕窗口分别建房、加入，即可体验双人流程。服务默认只监听 127.0.0.1；同一浏览器里的同一房间凭证只有一个页面能保持在线。

开发时分别执行 `npm run dev:server` 和 `npm run dev`，访问 Vite 提供的本机地址。

## 已实现

- 首页、邀请加入页、大厅、简介和设置、准备与倒计时、游戏内通用界面、结算、双方确认再来一局。
- 6 位房间码、两个固定座位、随机凭证、单座位连接接管、一次性换设备链接、解散与 30 天过期清理。
- 服务器权威状态机、200 个动作 ID 去重、状态版本校验、断线暂停 60 秒、重连恢复、心跳和时钟同步。
- 聊天、表情、网络延迟、声音开关、剪贴板降级、保存结算图片、轻量调试信息。
- 深夜聊天卡四套卡组，每套 40 张；轮流抽卡、同时翻牌、下一张与跳过、独立收藏、问答本、已聊卡片去重。
- SQLite 保存房间资料、凭证摘要、收藏、已聊卡片、问答本和结果。正在进行的对局只放内存；进程重启后回大厅并提示。

- 其余九款：420 个画词、150 道默契题；四个攀登关卡与无尽模式；六关角色互换迷宫；双人交替接球；24/48/96/150 块拼图及私有照片上传；三首 Web Audio 生成音乐和设备校准。
- 六款重做游戏提供秘密选择与猜心、各看一半的找茬、连续移动与分工烹饪、双骰决策与共同终点、有房间线索及反制能力的躲藏、独立落点判定的接力／同步跳跃；配有关卡、星级、解锁和纪念卡。
- 桌上弹射冰球：两人同时把冰球弹过中间小门，先清空自己半场获胜；可选 2/3/5 分钟，时间到时剩得少的赢。服务器按快照和弹射列表回放判定。
- 厨房、心动棋、躲藏、跳跃和限时默契挑战支持在房间中选择「在这台设备上双人玩」，另一座位由本设备持有独立凭证；秘密输入通过遮挡与交接保护，具体设备要求见游戏卡片。
- 节拍支持三档难度、长按和接力音符；颠爱心可收集加宽星星；迷宫可画短暂引路轨迹；五子棋可选黑方三三／四四禁手；默契雷达按本局有标签的回答统计，未覆盖维度留空。
- 「你懂我吗」可选择五秒同步盲答；「深夜聊天卡」可选择真心话大冒险模式，使用转盘、骰子或鬼牌抽取题目与挑战。联机模式下，盲答揭晓前的答案和躲藏位置只发送到对应座位。
- 81 款小游戏，加上原有 19 款共 100 款：棋类、纸牌骰子、聊天打字、手速反应和合作谜题。每款是 `shared/mini/games/` 里的一个规则模块，共用一个服务器引擎和一套画面，按「聊天／合作／较量／动作」分组；`tests/unit/mini-games.test.ts` 让每款都用机器人玩到结束，并检查画面只提供合法操作。
- 画廊保存笔画回放、灵犀链和完成的拼图，支持 PNG 与长按保存；战绩、自定义回忆词/题目和双方确认的小约定。
- 未揭晓答案、画手谜底、行者地图均按座位裁剪。图片、图库、重连日志通过房间凭证读取，上传总量每房间最多 20 MiB。

## 配置

| 变量 | 默认值 | 用途 |
|---|---|---|
| `PORT` | `8790` | HTTP 和 WebSocket 共用端口 |
| `BASE_PATH` | `/` | 路径前缀；构建和运行时必须一致，如 `/duo/` |
| `DATA_DIR` | `./data` | SQLite 数据目录 |
| `DUO_LAG_MS` | `0` | 服务端每个方向的人工消息延迟，毫秒 |
| `TRUST_PROXY` | `0` | 仅当可信反向代理覆盖 `X-Real-IP` 时设为 `1` |

子路径构建及运行：

```bash
BASE_PATH=/duo/ npm run build
BASE_PATH=/duo/ DATA_DIR=./data npm start
```

WebSocket 使用第一帧 `hello` 鉴权；HTTP 私密接口使用 `Authorization: Bearer`。普通邀请 URL 不含凭证。换设备链接的短期秘密放在 URL fragment，仅使用一次，10 分钟后失效。

`?lag=300&jitter=40` 在浏览器传输层的收、发两端注入延迟，并保持消息顺序。两台浏览器需各自带上参数。`?debug=1` 显示 RTT、时钟偏差、双人延迟与状态版本。一线牵会显示实际回滚次数、最大深度、冻结次数和输入延迟。

## 验证

```bash
npm run typecheck
npm test
npm run build
npm run check:size
node scripts/check-physics.mjs
node --disable-warning=ExperimentalWarning scripts/check-subpath.mjs
npx playwright install chromium --only-shell
npm run test:e2e
```

测试单进程串行运行。E2E 使用独立临时 SQLite 目录及 8791 端口，不触碰日常数据。测试结果和设备验证限制见 [DELIVERY.md](DELIVERY.md)，截图在 `docs/evidence/`。

## 生产部署

正式站是 http://182.61.60.223:8790/ 。`duo-games.service` 以独立非 root 用户运行并开机自启：程序在 `/opt/lancoai/duo-games`（跟踪 `main`），Node 监听 `127.0.0.1:18790`，nginx 对外提供 8790；数据在 `/var/lib/duo-games`。服务器通过只读部署密钥从 GitHub 拉取。

更新：

```bash
cd /opt/lancoai/duo-games
bash deploy/update.sh --dry-run   # 只构建并列出会变化的文件
bash deploy/update.sh             # 发布并重启
```

脚本在临时目录构建，先放入新的带哈希资源并保留旧资源，再原子替换 `server.js` 和首页入口，最后重启。重启会让进行中的对局回到大厅。

HTTPS 入口是 https://182.61.60.223:8443/（nginx 用本机的 Let's Encrypt IP 证书，转发到同一个 Node 服务）。服务配置里的 `PUBLIC_ORIGIN` 让“换设备链接”指向这个地址；8790 暂时保留，因为房间凭证按地址分开保存。

手机提醒用 Web Push，密钥放在 `/var/lib/duo-games/push-keys.json`，不进仓库；文件不存在时提醒功能自动隐藏。首次生成：

```bash
sudo -u duo-games node scripts/push-keys.mjs https://182.61.60.223:8443/ /var/lib/duo-games/push-keys.json
systemctl restart duo-games
```

换密钥会让所有设备的提醒失效，脚本因此拒绝覆盖已有文件。服务器只向 Apple、Google、Mozilla、Microsoft 的推送服务发请求；国内服务器连不上 Google，所以安卓 Chrome 收不到提醒。iPhone 要先“添加到主屏幕”再开启提醒；桌面 App 和 Safari 不共享存储，在旧页面生成换设备链接，粘贴到桌面 App 的房间码输入框即可接管房间。

生产运行只依赖 `ws`，其余包只用于构建。早期域名站 `lancoai.site/duo/` 的部署记录见 [DEPLOYMENT.md](DEPLOYMENT.md)。

日志不输出房间凭证、聊天内容和回答。浏览器里的凭证等同房间钥匙；没有账号找回服务。已经清空浏览器数据且没有原设备换设备链接时，无法恢复原座位。

2026-10-24 红绳及一线牵逻辑修复见 [修复说明](docs/ROPE-FIX-20261024.md)。可在 [独立测试站](https://lancoai.site/duo-preview/) 新建房间试玩，测试数据与正式站分开保存。
