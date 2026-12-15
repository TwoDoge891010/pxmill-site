# pximill.com 官网

「创新多媒体与数字内容 · 一站式定制」官网。纯静态站点，无框架、无构建、无第三方 CDN，Nginx 直接托管。

| 项 | 值 |
|---|---|
| 线上地址 | https://pxmill.com |
| 代码仓库 | https://github.com/TwoDoge891010/pxmill-site |
| 托管 | 腾讯云轻量服务器 `43.143.31.75`（OpenCloudOS + Nginx） |
| 站点根目录 | `/var/www/pxmill` |
| 结构 | `src/index.html` 入口页 + `src/deck.html` 28 页业务介绍 |

`src/` 里的内容**就是线上内容**，没有构建步骤，改完直接同步即可。

## 一、怎么拿到修改权限

- 仓库是**公开只读**的，任何人可以看代码、提 Issue / Pull Request。
- 要直接提交，请站主在仓库 `Settings → Collaborators` 里邀请你的 GitHub 账号。
- 服务器 SSH 口令由站主**单独**发给你，**不要**写进仓库、文档或提交记录。

## 二、目录结构

```
pxmill-site/
├── README.md                 本文件（对接与日常改站说明）
├── docs/deploy-notes.md      服务器 / DNS / HTTPS 细节与排障
├── scripts/deploy.py         部署脚本（Python，跨平台）
└── src/                      ★ 站点全部内容，直接对应线上
    ├── index.html            入口页：封面动效 + 五个服务方向
    ├── deck.html             28 页业务介绍（单文件，全部页面都在里面）
    ├── css/home.css          入口页样式
    ├── css/style.css         业务介绍样式
    ├── js/home.js            入口页动效（含封面 canvas）
    ├── js/app.js             业务介绍翻页逻辑
    ├── js/fx.js              动效工具函数
    └── assets/
        ├── img/              图片，以 WebP 为主（约 90 张）
        ├── team/             团队照片
        └── video/            MP4 演示视频（约 100 MB 总量）
```

## 三、本地预览

```powershell
python -m http.server 8080 --directory src
```

浏览器打开 http://127.0.0.1:8080/ 。改完先在本地看一遍，再上传。

## 四、改哪里

| 想改什么 | 改哪个文件 |
|---|---|
| 首页标题、副标题、五个服务方向 | `src/index.html` |
| 28 页正文（团队 / 客户 / 业务 / 交付） | `src/deck.html`，同一文件内按 `<section>` 分页 |
| 入口页配色、布局、动效 | `src/css/home.css`、`src/js/home.js` |
| 业务介绍配色、版式 | `src/css/style.css`、`src/js/app.js` |
| 换图片 | 放进 `src/assets/img/`；**同名替换**最省事，改名要同步改 HTML 引用 |
| 换视频 | 放进 `src/assets/video/`，建议 720p / H.264 / 单个 10 MB 以内 |
| 页脚备案号 | `src/index.html` 底部。备案号是法律要求，**不得删除或改动** |

约定：

- 图片优先 WebP，单张 < 500 KB；视频单文件 < 10 MB（手机流量友好）。
- 不引入第三方 CDN 或在线字体，断网或被墙时整站会失效。
- 新增页面要保持相对路径引用，站点没有打包流程，路径写错就是 404。

## 五、部署上线

### 方式 A：Python 脚本（Windows 推荐）

```powershell
pip install paramiko
$env:PXMILL_PASSWORD="<向站主要服务器口令>"

python scripts\deploy.py --dry-run   # 先看会改哪些文件
python scripts\deploy.py             # 增量同步，只传有变化的文件
python scripts\deploy.py --reload    # 同步后顺带 nginx -t 并重载
```

脚本行为：把 `src/` 镜像到 `/var/www/pxmill`，**删掉服务器上多出来的文件**。所以不要在服务器上手工放文件，会被清掉。

### 方式 B：rsync（macOS / Linux / Git Bash）

```bash
rsync -avz --delete src/ root@43.143.31.75:/var/www/pxmill/
```

### 上线后自检

```powershell
curl.exe -s -o NUL -w "https=%{http_code}`n" https://pxmill.com/
curl.exe -sI http://pxmill.com/ | Select-String 301
```

- 首页 200，业务介绍 `https://pxmill.com/deck.html` 能翻页
- 视频能播放、图片无坏图、页脚备案号仍在
- 用手机 4G/5G（关掉 WiFi）再打开一次

## 六、常见问题

| 现象 | 排查 |
|---|---|
| 改了没生效 | 强刷缓存（Ctrl+F5）；确认传的是 `src/` 根目录内容而不是 `src/src` |
| 403 / 404 | 确认 `/var/www/pxmill/index.html` 存在、权限 `644`、目录 `755` |
| 视频不播 | 编码用 H.264 + AAC，容器 MP4，加 faststart |
| 证书告警 | `certbot certificates` 看有效期，`certbot renew --dry-run` 测续期 |
| 首页能开但样式全丢 | 检查是否误删 `css/`、`js/`，或把整个 `src` 目录套进了下一层 |

更细的服务器参数、DNS 记录、证书路径见 [docs/deploy-notes.md](docs/deploy-notes.md)。
