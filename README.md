# NENU World · 净月微光（晚风联机版）

东北师范大学净月校区 3D 联机漫游世界。打开浏览器、输入昵称与邀请码即可进校，和同学约在二号门碰头、一起骑车穿行紫光桥、逛图书馆/食堂/体育馆、打卡校园挑战。

服务端纯 Python (`aiohttp`) + Caddy，**无需独立显卡、Node.js 或数据库**，单机 2 核 2G 即可稳定运行。

---

## 核心特性

- **三维净月校园**：还原二号门、旭日广场、钟楼、紫光桥、图书馆、一/二食堂、体育馆、东西区田径场与学生公寓区，支持日夜切换与室内入馆漫游。
- **实时联机同游（`willow.v2`）**：邀请制房间（默认上限 24 人，支持 2～32 人），同步角色位置、朝向、造型、骑行/推车状态及全房间文字聊天。
- **交互式游戏地图**：按 `M` 打开校园地图，实时显示自己朝向、在线同伴、共享单车与挑战目标，**直接点击地标、同伴或任意空地即可传送**。
- **校园小挑战**：内置「风线计时 · 紫光桥」骑行计时与「净月邮戳 · 三处留念」集章玩法。
- **轻量化加载优化**：构建期对 3D 模型做量化 + 差分压缩（传输体积由 9.9 MB 降至 **2.5 MB**），拆分独立哈希资源开启永久浏览器强缓存（二次进入秒开），配合柳叶动画加载进度条。

---

## 操作说明

| 按键 / 手势 | 功能 |
|---|---|
| `WASD` / 左摇杆 | 移动（`Shift` 奔跑，`Space` 跳跃/刹车） |
| 鼠标移动（默认开启）/ 拖动 | 旋转镜头并控制步行、骑车与推车转向（`X` 开关鼠标控制，`C` 镜头回正，滚轮缩放） |
| `E` / `F` / `Q` | 上下自行车或互动 / 路旁放车 / 快速下车 |
| `M` | 打开 / 关闭全屏交互式校园地图（支持拖动平移、滚轮/双指缩放、点击传送） |
| 长按 `Tab` | 查看在线玩家列表与状态 |
| `Enter` / `/` | 打开 MC 风格聊天条（回车发送并自动收起，支持滚动翻看记录） |
| `U` / `K` / `Z` | 校园任务栏 / 切换男女角色 / 全屏横屏切换 |
| `T` / `Y` / `P` / `V` / `H` | 日夜时段 / 下雨 / 取景拍照 / 全校俯瞰 / 显隐界面 |
| `Esc` | 打开游戏设置（音效、画质、按键提示开关、鼠标控制与按键映射） |

---

## 快速部署

### 方式一：云服务器 IP + 80 端口直接部署（默认配置）

适用于没有域名、希望直接通过 `http://<服务器IP>/` 访问的场景。需要服务器已安装 Docker 与 Docker Compose，并在云安全组放行 **TCP 80**（无需开放 8878）。

```bash
git clone https://github.com/wushuang233/nenu-world.git
cd nenu-world

# 1. 初始化房间（替换为你的服务器公网 IP），邀请码仅显示一次请妥善保存
python3 manage.py init <你的服务器IP> --limit 24

# 2. 构建并启动服务（自动压缩 3D 模型并启动 game + edge 容器）
sudo docker compose up -d --build

# 3. 检查运行状态
sudo docker compose ps
curl -fsS "http://<你的服务器IP>/healthz"
```

健康检查返回 `{"ok": true}` 后，把 `http://<你的服务器IP>/` 和邀请码发给同学即可游玩。

> 若宿主机 80 端口已被 Nginx/Apache 占用，先停止占用服务（如 `sudo systemctl stop nginx`）或整合反向代理（需支持 `/courtyard` 的 WebSocket 升级且不缓存 `/session` 与 `/play`）。

### 方式二：绑定域名 + 自动 HTTPS 部署

如果有已解析到本机公网 IP 的域名（安全组放行 **TCP 80、443**）：

1. 在 `compose.yaml` 中删除 `game.environment.WILLOW_HTTP`，并在 `edge.ports` 中添加 `"443:443"`。
2. 将 `Caddyfile` 修改为：
   ```caddyfile
   {
       admin off
       servers {
           protocols h1 h2
       }
   }
   {$SITE_HOST} {
       request_body {
           max_size 2048
       }
       reverse_proxy game:8878 {
           header_up X-Willow-Client {remote_host}
       }
   }
   ```
3. 执行初始化并启动：
   ```bash
   python3 manage.py init play.example.com --limit 24
   sudo docker compose up -d --build
   ```

### 方式三：本机开发预览（无需 Docker）

需要 Python 3.12+：

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python manage.py init --dev
.venv/bin/python build.py
.venv/bin/python server.py --dev
```

Windows PowerShell 将 `.venv/bin/python` 替换为 `.\.venv\Scripts\python.exe`。启动后访问 `http://127.0.0.1:8878/`，用终端打印的测试码即可体验（可开两个不同浏览器或无痕窗口测试双人联机）。

---

## 房主管理

在宿主机项目目录直接执行（无需进容器，改动约 1～2 秒热生效）：

| 需求 | 命令 |
|---|---|
| 查看当前上限、聊天开关与有效邀请码编号 | `python3 manage.py list` |
| 补发新邀请码（旧码继续有效） | `python3 manage.py invite` |
| 收回指定邀请码并断开对应玩家 | `python3 manage.py revoke <6位码编号>` |
| 废止全部旧码、全员下线并生成新码 | `python3 manage.py rotate` |
| 禁言 / 解除禁言 | `python3 manage.py mute <玩家编号>` / `unmute` |
| 踢出某玩家本次登录 | `python3 manage.py kick <玩家编号>` |
| 关闭 / 开启全房间聊天 | `python3 manage.py chat off` / `on` |
| 调整在线人数上限（2～32） | `python3 manage.py limit 24` |
| 查看日志 / 启停服务 | `sudo docker compose logs --tail=60 game edge` / `stop` / `start` |

> 请勿公开或提交 `.env` 与 `private/room.json`（已列入 `.gitignore`）。

---

## 项目结构

```text
├── server.py             # aiohttp 联机后端（会话、位置/单车同步、聊天、静态资源）
├── manage.py             # 房主命令行管理工具（邀请码、禁言、踢人、限流）
├── build.py              # 构建入口（打包页面、gzip 压缩、生成 CSP 脚本摘要）
├── client/
│   ├── campus.src.html   # 3D 主场景、加载进度条与交互式游戏地图
│   ├── room.js           # 联机 WebSocket（willow.v2）、同伴渲染与聊天面板
│   ├── control.js        # 角色与骑行控制
│   ├── quests.js         # 紫光桥计时与净月邮戳挑战
│   ├── student.js / gait.js / venues.js / sports.js / daylight.js / tide.js / botany.js
│   ├── pack.py           # 3D 模型量化压缩与资源打包脚本
│   └── Jingyue.glb       # 校园 3D 静态模型
├── public/               # 登录入口页与封面图
├── art/                  # 可编辑带骨骼角色 GLB 与建筑/道路核对资料
├── tests/                # 协议与浏览器自动化测试脚本
├── Dockerfile / compose.yaml / Caddyfile
```

---

## 许可与致谢

- 本项目为非官方三维校园漫游作品，仅供交流体验，非测绘或导航成果。
- 地理底图参考 © OpenStreetMap contributors（ODbL 1.0），详见 `art/SOURCES.md`。
- 前端依赖 Three.js 与 Noto 字体，许可文件见 `client/` 目录。
