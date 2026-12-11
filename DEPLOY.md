# 部署与自动更新指南

本站是纯静态前端（`index.html` / `app.js` / `styles.css` / `data.js`），任何能放静态文件的服务器都可以跑，不需要数据库和后端。

## 〇、当前部署状态（2026-12-11 已验证）

| 项目 | 值 |
| --- | --- |
| 仓库 | `https://github.com/zzzzaxin/SJ-English`（public，分支 `main`） |
| 服务器 | 华为云 Debian 12，nginx 1.22.1，站点目录 `/var/www/stepup-english` |
| 访问地址 | `http://183.87.151.165/`（80 端口已放行，外网实测 200） |
| 自动更新 | **GitHub Actions 已生效**（push 触发，十几秒上线）；同时保留 systemd 每 5 分钟 `git pull --ff-only` 兜底，服务名 `stepup-pull.timer` |
| 站点加固 | nginx 已屏蔽 `/.git`、`/.github`、`/deploy/`（站点目录就是 git 工作区，避免部署脚本被公网读到） |
| Actions Secrets | `DEPLOY_SSH_HOST` / `DEPLOY_SSH_USER` / `DEPLOY_SSH_KEY` / `DEPLOY_PATH` 四个已写入 |
| 已完成的手动步骤 | `.github/workflows/deploy.yml` 已在网页创建（fine-grained token 无权改动该目录，只能手建），4 个 Secrets 已写入并验证可用 |

即时生效（推送后十几秒）与 5 分钟轮询可以共存。不想要轮询就关掉：

```bash
systemctl disable --now stepup-pull.timer stepup-pull.service
```

## 一、把代码推到 GitHub（版本管理）

```powershell
cd english-learning-dashboard
git init -b main
git add .
git commit -m "Initial commit: StepUp English"
git remote add origin https://github.com/你的用户名/仓库名.git
git push -u origin main
```

之后每次改动就是 `git add -A && git commit -m "说明" && git push`。
想回看历史或回滚：

```bash
git log --oneline
git checkout <commit号> -- app.js   # 只恢复某个文件
```

## 二、部署到自己的服务器（nginx）

在服务器上以 root 执行（脚本可重复运行，不会覆盖已有站点目录以外的东西）：

```bash
bash deploy/setup-server.sh https://github.com/你的用户名/仓库名.git main
```

脚本会：装 git/nginx → 把仓库克隆到 `/var/www/stepup-english` → 写 nginx 站点并停用发行版默认站点 → 放行本机防火墙 80 → 安装自动更新。

**华为云一定要在控制台「安全组」放行 80（和之后的 443）入方向**，否则外网打不开，这跟服务器内部防火墙是两回事。

### 三种自动更新方式

| 方式 | 生效速度 | 需要开放 | 需要配置 |
| --- | --- | --- | --- |
| 定时拉取（默认） | ≤5 分钟 | 无额外端口 | 无 |
| GitHub Webhook | 秒级 | 无额外端口（走 nginx 的 80） | 仓库加一个 webhook |
| GitHub Actions 推送部署 | 秒级 | 服务器 22 端口对 GitHub 开放 | 仓库加 4 个 Secret |

**方式 1：定时 `git pull`（默认，最省事）**

```bash
MODE=pull bash deploy/setup-server.sh <repo-url> main
systemctl status stepup-pull.timer        # 确认定时器在跑
journalctl -u stepup-pull.service -n 50   # 看每次拉取结果
```

**方式 2：Webhook（推上去立刻更新）**

```bash
MODE=webhook bash deploy/setup-server.sh <repo-url> main
```

脚本会生成 `/etc/stepup-webhook.secret` 并打印它。然后到 GitHub 仓库：
Settings → Webhooks → Add webhook

- Payload URL：`http://服务器IP/github-webhook`
- Content type：`application/json`
- Secret：脚本打印的那串
- Events：选 **Just the push event**

接收器只监听 `127.0.0.1:8099`，外部只能通过 nginx 的 `/github-webhook` 访问，并且必须带正确的 HMAC-SHA256 签名才会执行 `git pull`。
日志：`journalctl -u stepup-webhook.service -n 50`

**方式 3：GitHub Actions（推荐，推送后十几秒生效）**

GitHub 主动 SSH 到服务器执行 `git pull`，服务器不需要被 GitHub 之外的来源访问。工作流模板是 `deploy/deploy-workflow.yml`，因为 fine-grained token 不允许改动 `.github/workflows/` 目录，需要在网页上手动创建一次：

1. 打开仓库 → **Actions** → **New workflow** → **set up a workflow yourself** → 文件名保持 `deploy.yml` → 把 `deploy/deploy-workflow.yml` 的内容整段粘进去 → **Commit changes**。
2. 把部署公钥装到服务器（root 执行一次，替换 `公钥内容`）：

   ```bash
   install -d -m 700 ~/.ssh && echo '公钥内容' >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys && echo OK
   ```

3. 仓库 Settings → Secrets and variables → Actions → New repository secret，添加 4 个：

   | Secret 名 | 值 |
   | --- | --- |
   | `DEPLOY_SSH_HOST` | 服务器地址，例如 `183.87.151.165` |
   | `DEPLOY_SSH_USER` | `root` |
   | `DEPLOY_SSH_KEY` | 部署**私钥**的完整内容（`-----BEGIN OPENSSH PRIVATE KEY-----` 开头） |
   | `DEPLOY_PATH` | `/var/www/stepup-english` |

之后每次 `git push`，Actions 会自动登录服务器拉取最新代码。运行记录在仓库 Actions 标签页，失败原因（连不上、目录不存在、非快进冲突）都能直接看到。

## 三、只想免费托管，不买服务器

GitHub Pages 也能直接跑这个站点：仓库 Settings → Pages → Source 选 `Deploy from a branch`，分支 `main` / `/ (root)`，保存后访问 `https://你的用户名.github.io/仓库名/`。
注意：学习记录存在浏览器 `localStorage`，换域名或换浏览器记录不会跟着走，记得用「学习设置 → 导出 JSON 备份」。

## 四、常见问题

- **改了代码网页没变**：先 `git -C /var/www/stepup-english log --oneline -1` 看服务器有没有真的拉到新提交；拉到了就是浏览器缓存，html 已设 `no-store`，硬刷新一次。
- **`git pull` 报 conflict**：服务器上的文件不该手改。`git -C /var/www/stepup-english fetch origin && git -C /var/www/stepup-english reset --hard origin/main` 恢复。
- **502 / 403**：多为 SELinux 或权限，`chmod -R a+rX /var/www/stepup-english && restorecon -R /var/www/stepup-english`，再看 `/var/log/nginx/stepup-english.error.log`。
- **想上 HTTPS**：有域名的话 `dnf install certbot python3-certbot-nginx`（Ubuntu 用 apt），然后 `certbot --nginx -d 你的域名`。
