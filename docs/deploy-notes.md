# 部署与运维细节

> 本文件只写服务器、DNS、证书等环境事实。**任何口令、密钥都不写在这里**，由站主单独传递。

## 1. 服务器

| 项 | 值 |
|---|---|
| 公网 IP | `43.143.31.75`（腾讯云轻量应用服务器，上海） |
| 系统 | OpenCloudOS |
| Web 服务器 | Nginx 1.29.8 |
| 站点根 | `/var/www/pxmill` |
| 站点配置 | `/etc/nginx/conf.d/pxmill.conf` |
| SSH | 端口 22，用户 `root`，口令制 |
| 面板 | 宝塔（系统防火墙由宝塔的 `YJ-FIREWALL-INPUT` 链管理） |

已开放端口：`80`、`443`、`22`。安全组与系统防火墙均放行，无需再改动。

## 2. Nginx 配置要点

`pxmill.conf` 由 Certbot 管理，包含两个 server 块：

- `:80` → `return 301 https://$host$request_uri`（强制跳 HTTPS）
- `:443` → `root /var/www/pxmill`，证书
  `/etc/letsencrypt/live/pxmill.com/fullchain.pem`

改动配置后必须验证：

```bash
nginx -t && systemctl reload nginx
```

## 3. DNS（DNSPod）

| 主机记录 | 类型 | 值 | 状态 |
|---|---|---|---|
| `@` | A | `43.143.31.75` | 已生效 |
| `www` | A | `43.143.31.75` | **待添加** |

`www` 加好后需要在服务器上把证书扩容到两个域名：

```bash
certbot --nginx -d pximill.com -d www.pximill.com --expand
```

再决定统一跳转方向（建议 `www` 301 到主域，或反之，只保留一个规范域名）。

## 4. HTTPS 证书

- 签发方式：Let's Encrypt，`certbot 2.8.0` + nginx 插件
- 证书路径：`/etc/letsencrypt/live/pxmill.com/`
- 有效期：至 2027-03-11，已配置自动续期（systemd timer）
- 验证续期：`certbot renew --dry-run`（已实测通过）

## 5. ICP 备案

- 备案号：`苏ICP备2026098379号`
- 位置：`src/index.html` 页脚，外链 `https://beian.miit.gov.cn/`
- 备案号必须长期保留在首页可见位置，不得删除或隐藏。

## 6. 部署流程

1. 本地改 `src/`，`python -m http.server 8080 --directory src` 预览
2. `python scripts/deploy.py` 同步到 `/var/www/pxmill`
3. `curl -s -o /dev/null -w "%{http_code}" https://pxmill.com/` 应返回 `200`
4. 手机 4G/5G 复测一次

## 7. 排障速查

| 现象 | 命令 / 处理 |
|---|---|
| 打不开、超时 | `ss -lntp \| grep -E ':(80\|443)'` 看 Nginx 是否在听 |
| 502 / 403 | `tail -50 /var/log/nginx/error.log` |
| 证书过期 | `certbot certificates`；`certbot renew --force-renewal` |
| 证书续期失败 | 确认 80 端口可被外网访问（HTTP-01 挑战依赖它） |
| 磁盘满 | `du -sh /var/www/pxmill`，清理旧备份 |
| 配置改坏 | `nginx -t` 报错时按提示回滚 `pxmill.conf`，再 `reload` |

## 8. 备份建议

线上内容与仓库 `src/` 一致，**仓库即备份**。服务器上不要保留多份历史副本；如需临时备份，放 `/var/www/_backup_日期` 并定期清理，避免被 `deploy.py` 误认为站点内容（脚本只镜像 `/var/www/pxmill`，不会动同级目录）。
