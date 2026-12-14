# 净月微光 · 晚风｜校园同游部署与玩法

这是从《林风同游》改出的新版本，不替你改正在运行的服务器，也不覆盖旧源码。服务包可从零部署，也可把原有邀请名单迁过去。另附的 **Jingyue-Willow-Evening.html** 是纯离线版，直接下载后用 Chrome / Edge 打开，和本 ZIP 中的多人玩法分开；离线版不会尝试联网。

## 先试「晚风」的新操作

- **电脑步行**：W/A/S/D 按视角方向前、左、后、右移动。人物会转向脚下运动方向，镜头不会被带着转。拖动画面转镜头，C 回正到身后；X 可选鼠标跟看（X 或 Esc 退出），在 M 菜单可切换镜头上下反转。滚轮调距离，进到墙边时镜头暂时缩近，离开后再拉开。Shift 跑，空格跳。
- **骑车**：W/S 前进或倒推，A/D 转把，空格刹车，E 骑、推、停车，F 在合适的路边放车。转把与脚步的 WASD 意思不同。骑车时镜头默认跟随路线，手动看四周后会暂时松开跟随，C 随时回正。
- **手机**：左摇杆移动，画面右边拖镜头；骑车时左摇杆左右控转把，右手可按住踩踏或刹车。还可以用左摇杆向前推来踩踏。点「横屏」会尝试全屏并请求横向；浏览器不允许时关闭手机方向锁，自己横过来，界面照样重排。不会把竖屏画面硬旋转 90°。参考 [ScreenOrientation.lock 的兼容行为](https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock)。
- 点「挑战」或按 U：**风线计时** 从一号门往西骑、过紫光桥，按顺序穿过六道标记；第一道开始计时，最后一道结算。换场景、下车或传送中断这一趟。**净月邮戳** 走到星华公寓、紫光桥和图书馆门厅的印记旁，点盖章或按 E。只到地图地点不会自动盖章。个人最快时间和邮戳存在本浏览器，不是全服排行。浏览器禁止本地存储时只保留本次会话。
- 联机时同伴真正坐在车上，车架颜色、转把、车身倾斜和踩踏会同步；观者按位移转动轮子。推行时车显示在同伴身侧，不是站着滑过去。车辆停位和租借权仍是各浏览器各自的，不是共享租车系统。

手机参考 [Rockstar 官方页面的移动与镜头分离](https://play.google.com/store/apps/details?id=com.rockstargames.gtasa)，第三人称跟拍参考经典的[弹簧臂避障思路](https://docs.godotengine.org/en/stable/tutorials/3d/spring_arm.html)。没有使用 GTA 的代码、模型或声音。

## 已经部署过《林风》的人怎么更新

**不要在旧目录直接覆盖，也不要再跑 init 换邀请码。** 在新目录里解压、按 SHA256SUMS 校验。使用同一台服务器、同一普通用户，备份原目录，再把现有 `.env` 和 `private/` 复制到干净的新目录。按下面第 7 节的步骤先构建、停旧、启动新。保留项目名 `willow` 和原证书卷。配置兼容，旧邀请码继续有效；服务重启会让当前打开的玩家重新进一次。v1 页面和 v2 WebSocket 协议不混用，更新后请让同学刷新。

如果原先用自己的 Cloudflare Tunnel，不要为了更新玩家页面另外把端口开公网。沿用原域名和私有上游，保证新 `game` 服务被隧道访问到，外部 HTTPS 的 Host 和 `init` 域名匹配。隧道没改变就不必重建入口。我们没有替你登录云商或改线上配置。

## 从头部署

## 1. 准备服务器和域名

- 想先免费试：跳到第 6 节，用自己电脑的两个独立浏览器演练。
- 让远方同学一起玩：建议一台干净的 Ubuntu 24.04 LTS x86-64 云服务器，先按 2 核、2GB 内存、20GB 磁盘试跑。如果已有空闲机器先用现成的。这是起步建议，不是已实测的容量保证。
- 中国内地机房请先核对接入商要求、适用的备案及上线条件，再开通解析。参考[接入商备案说明](https://help.aliyun.com/zh/icp-filing/basic-icp-service/support/for-the-record-domain-faq/)。公开推广或收费前，还要核对素材与名称授权、内容治理和隐私要求。邀请码不是实名认证。
- 使用你自己能管理的**独立子域名**。下文的 `play.example.com` 必须替换，不是现成网址。给子域名添加 A 记录，指向服务器公网 IPv4；只有确实能通过 IPv6 访问时才加 AAAA。先用纯 DNS 解析，别开额外 CDN 或缓存代理。站点运行在域名根路径，不是 /game/ 子目录。
- 在云安全组和主机防火墙放行公网 **TCP 80、443**。SSH 只给你的管理地址。**不要开放 8878**。如已有宝塔、Nginx 或 Caddy 站点占用 80/443，不要直接停掉；换独立主机或请现有管理员整合代理。
- 服务器要能拉取 Docker 官方镜像和 PyPI 依赖。Caddy 处理 [HTTPS 自动签证书](https://caddyserver.com/docs/automatic-https)和 [WebSocket 反向代理](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy)。无需另买 WSS 证书。

## 2. 上传和安装

在自己电脑的 ZIP 下载目录打开终端。把示例账号和 IP 换成自己的 SSH 凭据；若云商要求密钥，在 scp 和 ssh 后加 `-i 密钥文件路径`。

```sh
scp Jingyue-Willow-Evening-Server.zip ubuntu@203.0.113.10:~/
ssh ubuntu@203.0.113.10
```

下文除第 6 节外在服务器执行。全程用同一个普通账号管理文件，只有系统和 Docker 操作才用 sudo，避免配置文件权限错位。

```sh
sudo apt-get update
sudo apt-get install -y python3 unzip curl ca-certificates
cd ~
unzip Jingyue-Willow-Evening-Server.zip
cd Jingyue-Willow-Evening-Server
sha256sum -c SHA256SUMS
sudo ss -ltnp '( sport = :80 or sport = :443 )'
```

校验应全部为 OK；最后一条若列出监听进程，先解决端口占用。**已有可用 Docker Engine 和 Compose 插件的机器直接跳到第 3 节。** 仅限全新 Ubuntu 24.04 主机、无既有软件源和 Docker 冲突包时，按下列命令配置官方源。其他系统请看 [Docker 官方安装指南](https://docs.docker.com/engine/install/ubuntu/)，不要混装。

```sh
sudo install -d -m 0755 /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod 0644 /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu noble stable" | sudo tee /etc/apt/sources.list.d/docker.list >/dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
```

## 3. 开服

先替换第一行的域名。不要带 https://、路径或端口，也不要填裸 IP。确认 getent 列出本机公网 IPv4。命令失败时先停下来排查，别重复初始化。

```sh
DOMAIN=play.example.com
getent ahostsv4 "$DOMAIN"
sudo docker compose version
sudo docker info >/dev/null
python3 manage.py init "$DOMAIN" --limit 24
```

`init` 只执行一次。终端会打印**编号**和**邀请码**。六位编号是供房主管理的；四段式邀请码才是发给朋友的。邀请码只显示一次，请先私下保存。`.env` 保存域名和运行用户；`private/room.json` 只存邀请码摘要及管理设置。不要分享这两个文件、终端截图或已初始化的整个目录。

```sh
sudo docker compose config --quiet
sudo docker compose up -d --build
sudo docker compose ps
sudo docker compose logs --tail=40 game edge
DOMAIN=$(sed -n 's/^SITE_HOST=//p' .env)
curl -fsS "https://$DOMAIN/healthz"
printf '\n浏览器入口：https://%s/\n' "$DOMAIN"
```

首次启动需要构建游戏页并拉取 Python 和 [Caddy 镜像](https://hub.docker.com/_/caddy)。game 健康后网关才启动；证书申请可能还要等一会儿。成功标志是 **game 为 healthy、edge 在运行，健康检查返回 {"ok": true}**。刚启动未就绪时稍后重试最后几条，别跳过证书验证。配置参考 [Compose 服务定义](https://docs.docker.com/reference/compose-file/services/)。

**发给同学**：把最后输出的 HTTPS 入口和邀请码私下发给朋友，不用给 ZIP。邀请码可多人重复使用，若希望能单独取消资格，按第 5 节给每人单独发码。收到的人填昵称与码、点「进入校园」即可。

## 4. 先双人验收

1. 用电脑普通窗口加手机移动网络，或者两个不同浏览器/配置文件。两个普通标签会共用同一个登录，第二个会提示已在使用。
2. 两人用不同昵称进二号门，点「同游」，确认 2 人在线、附近 1 人。人物相互重合时会暂时隐藏远端角色，走开两步就能重见；转动镜头可找身后的人。两人都点 × 收起聊天再用快捷键，以免把按键打进输入框。
3. 甲按 K 切换人物再走一段，乙应看到移动和造型变化。WASD 按画面方向移动、Shift 跑、空格跳、C 回正；触屏用摇杆与右侧拖动。点击「同游」互发中文。点 × 或在输入框按 Esc 收起聊天，再用 M。
4. 甲按 M 或点地图去图书馆，走到入口按 E 或点入馆。室外的乙应看不见甲。乙也进馆并走开两步，两人应重新相见。**文字全房间可见**，不按楼层和空间隔离。
5. 一方点「退出登录」，另一方应见附近人数减少。再在室外借车，让另一方看车架、车轮和踩踏。下车推行时，车应在玩家身边。两种网络都能进入再发更多邀请。

**同步范围**：室外、图书馆、一食堂、二食堂、体育馆五个空间分别显示人物。同一空间 120 米内按距离显示至多 12 名同伴，发送游戏坐标、朝向、造型、移动模式和跳跃高度，不读取手机真实定位。骑行和推车同步可见的车辆和角色动作，不是共享同一辆车。车辆归属、球类得分、天气、收藏不做全服同步。不是服务器裁决运动的竞技游戏。

## 5. 房主管理

在服务器宿主机执行 `cd ~/Jingyue-Willow-Evening-Server`，不用进入容器，不需开管理端口。以下**按需选一条**，不要整表连跑。

| 需要 | 命令 |
|---|---|
| 查上限、聊天开关、有效邀请码编号 | `python3 manage.py list` |
| 补发一张，旧码继续有效 | `python3 manage.py invite` |
| 收回指定码并断开用它登录的人 | `python3 manage.py revoke a1b2c3` |
| 所有码泄露，旧码全部作废、所有人下线并只留新码 | `python3 manage.py rotate` |
| 禁言 / 解除禁言 | `python3 manage.py mute 9abc12` / `python3 manage.py unmute 9abc12` |
| 取消某人本次登录 | `python3 manage.py kick 9abc12` |
| 全房间关闭 / 开启聊天 | `python3 manage.py chat off` / `python3 manage.py chat on` |
| 上限改成 12 人；已在线者不强退 | `python3 manage.py limit 12` |
| 查资源 / 近期日志 | `sudo docker stats --no-stream` / `sudo docker compose logs --tail=80 game edge` |
| 暂停 / 恢复 | `sudo docker compose stop` / `sudo docker compose start` |

a1b2c3 换成邀请码编号；9abc12 换成昵称旁的玩家编号。管理设置约一两秒载入。禁言与踢出针对本次登录，仍有有效码的人可以重登。要长期撤销某人的资格，事先按人发码再收回该码。最多 64 个有效码，不自动过期。登录最多 12 小时，服务进程重启需重登。昵称不唯一，认人请看编号。

每条消息最多 96 个字符，间隔至少 1.2 秒。浏览器保留最近 30 行；静音只影响自己的接收。默认后端不写聊天历史，其他玩家仍可自行记录，请别发隐私信息。
## 6. 先在本机演练（可选）

在本机**另外解压一份**，在解压出的 Jingyue-Willow-Evening-Server 目录内打开终端。下例适用 Mac / Linux，使用 Python 3.12，Ubuntu 若缺 venv 先装 python3-venv。

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python manage.py init --dev
.venv/bin/python build.py
.venv/bin/python server.py --dev
```

Windows PowerShell 用以下命令替代上面一组：

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py init --dev
.\.venv\Scripts\python.exe build.py
.\.venv\Scripts\python.exe server.py --dev
```

打开 **http://127.0.0.1:8878/** ，用终端显示的测试码加入，按第 4 节试两人，Ctrl+C 停服。不要把 127.0.0.1 发给朋友。重开只需启动最后一行，忘记码用 invite。演练配置只听本机，不与正式环境混用。要上服务器，重新上传未初始化的原始 ZIP，不要把开发服务暴露到公网。

## 7. 改源码、更新和回退

| 文件 | 改什么 |
|---|---|
| `public/index.html`、`public/avenue.jpg` | 入场页与游戏内实景截图 |
| `client/campus.src.html`、`control.js`、`quests.js` | 3D 主循环、跟拍、方向与触屏、过桥计时和邮戳 |
| `client/room.js` | 联机聊天、同伴的独立车架和动作、重连 |
| `client/student.js`、`gait.js` | 男女生、NPC 的程序化造型、骨架、走跑跳 |
| `client/venues.js`、`sports.js`、`daylight.js`、`tide.js`、`botany.js` | 室内、运动场、光照、水岸与树草 |
| `client/Jingyue.glb`、`build-scene.py`、`relief.cpp` 和 JSON | 校园静态模型、几何生成源码、C++ 浮雕、道路和点位 |
| `art/` | 两套可编辑带骨骼的角色 GLB、建筑与道路核对资料、许可与来源 |
| `server.py`、`manage.py` | Python 会话、同游、聊天、房主管理与邀请码 |
| `build.py`、`client/pack.py` | 生成实际游玩页、gzip 文件、CSP 脚本摘要 |
| `Dockerfile`、`compose.yaml`、`Caddyfile` | 构建、隔离网络、HTTPS 入口、持久证书卷 |

改客户端请编辑源文件，不要只改生成页，否则脚本摘要不匹配。开发机运行 `python3 build.py` 后重启开发进程。正式机更新前保存上一版原始 ZIP，在项目目录备份配置：

```sh
umask 077
tar -czf "$HOME/willow-settings-$(date +%Y%m%d-%H%M%S).tar.gz" .env private
```

在独立目录解压新版、校验；同一台主机、同一普通账号下用 `cp -a` 把原项目的 .env 和 private/ 复制到新目录（确认目标尚无这些文件），**不重新 init**。保持 `compose.yaml` 中的项目名 willow 和证书卷名不变。先在新目录完成构建，再在旧目录执行 `sudo docker compose stop`，最后在新目录启动：

```sh
sudo docker compose config --quiet
sudo docker compose build game
# 这里切到旧目录停服后再回新目录；接下来会断开已有会话
sudo docker compose up -d --force-recreate
sudo docker compose ps
DOMAIN=$(sed -n 's/^SITE_HOST=//p' .env)
curl -fsS "https://$DOMAIN/healthz"
```

如果新版本不能用，停掉新版本，在旧目录重新执行 `sudo docker compose up -d --build --force-recreate`，再做双人验收。回退前同步最新管理配置，避免误恢复已经收回的邀请码。不要执行带 `-v` 的 down，不然证书卷会被删除。配置备份不含证书卷；迁移机器时另行备份 Docker 的 Caddy 数据卷。不要把同一套内存房间横向扩成多个 game 副本，否则玩家会分在不同进程。

**美术二次开发（与部署无关）**：直接导入 `art/Jingyue-Student*.glb` 编辑绑定和动作，说明见 art/RIG.md。网页本身使用 JS 生成角色，修改 GLB 不会自动反写 JS。完整 Blender .blend 工作文件与独立动画采样导出器 rig-export.py 在同版 R6e Studio 工程；服务包内含生成场景的源码和已经生成的 GLB，不需要另下 Studio。若要从几何代码重烘，先复制工作目录，准备 C++17 编译器、Blender 4.3.2 与 Python 的 Shapely 2.2.0，再从根目录执行：

```sh
cd client
python3 lanes.py
python3 basin.py
python3 rebuild-relief.py
blender -b --factory-startup --python-exit-code 1 -P build-scene.py
python3 mesh-audit.py
cd ..
python3 build.py
```

保留原路网和种植点时可省略 lanes.py、basin.py。模型与碰撞修改需要一起验证。三维校园为非官方重建，不是导航或测绘成果。发布请保留 © OpenStreetMap contributors 及 ODbL 1.0 说明，并核对适用的衍生数据提供要求。来源在 art/SOURCES.md，Three.js、Noto 的许可在 client/。

## 8. 性能预估和测试

**先看带宽，再看内存。** 这版游戏页约 14.57 MB，压缩传输约 9.90 MB；登录图另约 0.47 MB。20 人首次进入仅游戏页约 198 MB。若服务器实际总出站只有 10 Mbps，光传完这些页面理论上也要约 158 秒；可以分批进入或临时提高出站带宽。后续房间状态约每秒更新 10 次，未改变时合并广播。3D 渲染、纹理和大部分内存都在玩家设备上。

本地 Python 3.12 / [aiohttp 3.14.5](https://pypi.org/project/aiohttp/3.14.5/) 独立虚拟环境实测：20 个协议客户端在 8 秒内一共发送 1,600 份移动状态，游戏服务进程 RSS 采样峰值约 31 MiB。未计入操作系统、Docker、Caddy、浏览器、同时下载大页面，也不是长时间公网容量保证。建议先请 2 人、再 8 人，确认网速和容器资源再加人。服务限制 2～32 人，默认 24，限额不等于达标人数。

- 在第 6 节独立开发副本执行 `.venv/bin/python tests/check.py`。它用临时副本和新测试码，检查登录、gzip、触发人数上限、聊天、管理权限、近距离、骑车数据、切换室内、退出与 20 人模拟，不改线上设置。
- 可选浏览器复测：启动第 6 节开发服务，另开一个终端，在同目录用 `.venv/bin/python -m pip install playwright` 和 `.venv/bin/python -m playwright install chromium` 装测试工具。使用测试码设置临时环境变量 WILLOW_TEST_CODE，再用 `.venv/bin/python tests/browser.py`。只在独立演练房间运行，不要拿真实邀请码测试。脚本控制渲染步进，不用于评估帧率。
- 本次在本机 Chromium 键鼠和 844×390 / 390×844 触屏模拟中检查了步行视角、触屏踩踏、地图和入室；双浏览器与协议测试对照了同伴骑行。Compose 和 Caddy 配置与前版方案相同，真机的 iOS／Safari 全屏、方向锁及公网延迟仍应由你的设备验一遍。完成第 3、4 节才算正式上线。

## 9. 故障排查

- **打不开 / 证书错误**：核对 A、AAAA 和安全组，确认 80、443 由该 Caddy 监听；看 `sudo docker compose logs --tail=100 edge`。不要教朋友跳过证书警告。
- **502 / unhealthy**：看 `sudo docker compose logs --tail=100 game`，检查 .env 的 UID/GID 与 `id -u`、`id -g`，确保启动账号可读取 private/room.json，不要改成全员可读。依赖下载失败先排查镜像仓库、PyPI 和主机出站网络。
- **能进页面但一直重连**：必须用初始化时的同一个 HTTPS 域名，浏览器允许本站 Cookie；确保代理没有拦截 /courtyard 的 WebSocket 升级、没有缓存 /session 和 /play。不要直接用 IP 访问。
- **已经在另一标签登录**：关闭旧标签，点回入口重试；同电脑双人需两个独立浏览器配置。多人共用出口连续输错码时可能限流，等一分钟再试。
- **聊天正常但看不到人**：确认在同一栋楼内或都在室外、距离小于 120 米，走开两步防止位置重叠，拖动镜头看看旁边。视野只画最近 12 人。
- **加载慢或画面卡**：等第一次着色器编译，打开硬件加速；桌面室外按 L 切轻量档。站点可打开不等于客户端 WebGL 可用。


