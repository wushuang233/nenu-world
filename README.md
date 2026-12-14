# 林风同游｜部署与维护

**让同学点开同一个网址，用昵称、邀请码进校，约在二号门见。** 这是《净月微光·林风》R6e 的独立联机版。只需 Jingyue-Willow-Server.zip 这一包即可部署，不用旧版 HTML、Local 包或 Blender。服务端不渲染 3D，不需要独立显卡、Node.js 或数据库。适合邀请熟人，不是对陌生人开放注册的商业游戏平台。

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
scp Jingyue-Willow-Server.zip ubuntu@203.0.113.10:~/
ssh ubuntu@203.0.113.10
```

下文除第 6 节外在服务器执行。全程用同一个普通账号管理文件，只有系统和 Docker 操作才用 sudo，避免配置文件权限错位。

```sh
sudo apt-get update
sudo apt-get install -y python3 unzip curl ca-certificates
cd ~
unzip Jingyue-Willow-Server.zip
cd Jingyue-Willow-Server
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
3. 甲按 K 切换人物再走一段，乙应看到移动和造型变化。WASD 移动、Shift 跑、空格跳；触屏用摇杆和按钮。点击「同游」互发中文。点 × 或在输入框按 Esc 收起聊天，再用 M。
4. 甲按 M 或点地图去图书馆，走到入口按 E 或点入馆。室外的乙应看不见甲。乙也进馆并走开两步，两人应重新相见。**文字全房间可见**，不按楼层和空间隔离。
5. 一方点「退出登录」，另一方应见附近人数减少。两种网络都能进入再发更多邀请。

**同步范围**：室外、图书馆、一食堂、二食堂、体育馆五个空间分别显示人物。同一空间 120 米内按距离显示至多 12 名同伴，发送游戏坐标、朝向、造型、移动模式和跳跃高度，不读取手机真实定位。骑行和推车有状态标识，不是共享同一辆车。车辆归属、球类得分、天气、收藏不做全服同步。不是服务器裁决运动的竞技游戏。

## 5. 房主管理

在服务器宿主机执行 `cd ~/Jingyue-Willow-Server`，不用进入容器，不需开管理端口。以下**按需选一条**，不要整表连跑。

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

在本机**另外解压一份**，在解压出的 Jingyue-Willow-Server 目录内打开终端。下例适用 Mac / Linux，使用 Python 3.12，Ubuntu 若缺 venv 先装 python3-venv。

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
| `client/campus.src.html`、`room.js` | 3D 主循环、输入与交互；联机聊天、重连、同伴外观 |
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

**先看带宽，再看内存。** 这版游戏页约 14.54 MB，压缩传输约 9.90 MB；登录图另约 0.47 MB。20 人首次进入仅游戏页约 198 MB。若服务器实际总出站只有 10 Mbps，光传完这些页面理论上也要约 158 秒；可以分批进入或临时提高出站带宽。后续房间状态约每秒更新 10 次，未改变时合并广播。3D 渲染、纹理和大部分内存都在玩家设备上。

本地 Python 3.12 / [aiohttp 3.14.5](https://pypi.org/project/aiohttp/3.14.5/) 独立虚拟环境实测：20 个协议客户端在 8 秒内一共发送 1,600 份移动状态，游戏服务进程 RSS 采样峰值约 31 MiB。未计入操作系统、Docker、Caddy、浏览器、同时下载大页面，也不是长时间公网容量保证。建议先请 2 人、再 8 人，确认网速和容器资源再加人。服务限制 2～32 人，默认 24，限额不等于达标人数。

- 在第 6 节独立开发副本执行 `.venv/bin/python tests/check.py`。它用临时副本和新测试码，检查登录、gzip、触发人数上限、聊天、管理权限、近距离、切换室内、退出与 20 人模拟，不改线上设置。
- 可选浏览器复测：启动第 6 节开发服务，另开一个终端，在同目录用 `.venv/bin/python -m pip install playwright` 和 `.venv/bin/python -m playwright install chromium` 装测试工具。使用测试码设置临时环境变量 WILLOW_TEST_CODE，再用 `.venv/bin/python tests/browser.py`。只在独立演练房间运行，不要拿真实邀请码测试。脚本控制渲染步进，不用于评估帧率。
- 已做本机 Caddy HTTPS/WSS 双浏览器与触屏模拟、应用依赖独立安装、Compose 配置解析及 Caddy 配置校验。未实际在公网申请证书、构建运行 Docker 容器或使用不同运营商的真机。完成第 3、4 节才算正式上线。

## 9. 故障排查

- **打不开 / 证书错误**：核对 A、AAAA 和安全组，确认 80、443 由该 Caddy 监听；看 `sudo docker compose logs --tail=100 edge`。不要教朋友跳过证书警告。
- **502 / unhealthy**：看 `sudo docker compose logs --tail=100 game`，检查 .env 的 UID/GID 与 `id -u`、`id -g`，确保启动账号可读取 private/room.json，不要改成全员可读。依赖下载失败先排查镜像仓库、PyPI 和主机出站网络。
- **能进页面但一直重连**：必须用初始化时的同一个 HTTPS 域名，浏览器允许本站 Cookie；确保代理没有拦截 /courtyard 的 WebSocket 升级、没有缓存 /session 和 /play。不要直接用 IP 访问。
- **已经在另一标签登录**：关闭旧标签，点回入口重试；同电脑双人需两个独立浏览器配置。多人共用出口连续输错码时可能限流，等一分钟再试。
- **聊天正常但看不到人**：确认在同一栋楼内或都在室外、距离小于 120 米，走开两步防止位置重叠，拖动镜头看看旁边。视野只画最近 12 人。
- **加载慢或画面卡**：等第一次着色器编译，打开硬件加速；桌面室外按 L 切轻量档。站点可打开不等于客户端 WebGL 可用。

