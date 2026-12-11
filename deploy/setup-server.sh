#!/usr/bin/env bash
# 拾级英语 · 服务器一键部署 + 自动更新
# 用法（在服务器上以 root 执行）：
#   bash deploy/setup-server.sh https://github.com/你的用户名/仓库名.git main
# 可选环境变量：
#   MODE=pull|webhook|both   自动更新方式，默认 pull（每 5 分钟 git pull，无需对外开放额外端口）
#   SITE_DIR=/var/www/stepup-english
#   LISTEN_PORT=80
#   WEBHOOK_PORT=8099        仅 webhook 模式使用，只监听 127.0.0.1，由 nginx 反代
set -euo pipefail

REPO_URL="${1:-}"
BRANCH="${2:-main}"
MODE="${MODE:-pull}"
SITE_DIR="${SITE_DIR:-/var/www/stepup-english}"
LISTEN_PORT="${LISTEN_PORT:-80}"
WEBHOOK_PORT="${WEBHOOK_PORT:-8099}"
SERVICE_USER="${SERVICE_USER:-root}"

[ "$(id -u)" -eq 0 ] || { echo "请用 root 运行"; exit 1; }
[ -n "$REPO_URL" ] || { echo "缺少仓库地址。用法: bash deploy/setup-server.sh <repo-url> [branch]"; exit 1; }
case "$MODE" in pull|webhook|both) ;; *) echo "MODE 只能是 pull / webhook / both"; exit 1 ;; esac

log() { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }

# ---------- 1. 依赖 ----------
log "检查依赖 (git / nginx)"
if command -v apt-get >/dev/null 2>&1; then
  PKG="apt"; export DEBIAN_FRONTEND=noninteractive
  apt-get update -y
  apt-get install -y git nginx curl
  [ "$MODE" = "pull" ] || apt-get install -y nodejs
elif command -v dnf >/dev/null 2>&1; then
  PKG="dnf"; dnf install -y git nginx curl
  [ "$MODE" = "pull" ] || dnf install -y nodejs
elif command -v yum >/dev/null 2>&1; then
  PKG="yum"; yum install -y git nginx curl
  [ "$MODE" = "pull" ] || yum install -y nodejs
else
  echo "无法识别包管理器（需要 apt/dnf/yum）"; exit 1
fi
command -v git >/dev/null && command -v nginx >/dev/null || { echo "git / nginx 安装失败"; exit 1; }

# ---------- 2. 拉取代码 ----------
log "同步站点代码到 $SITE_DIR ($BRANCH)"
if [ -d "$SITE_DIR/.git" ]; then
  git -C "$SITE_DIR" fetch origin "$BRANCH"
  git -C "$SITE_DIR" checkout "$BRANCH"
  git -C "$SITE_DIR" reset --hard "origin/$BRANCH"
else
  if [ -d "$SITE_DIR" ] && [ -n "$(ls -A "$SITE_DIR" 2>/dev/null)" ]; then
    echo "目录 $SITE_DIR 已存在且不是 git 仓库；为避免覆盖已有内容，脚本已停止。请换一个 SITE_DIR，或先手动清空该目录。"; exit 1
  fi
  mkdir -p "$(dirname "$SITE_DIR")"
  git clone --branch "$BRANCH" "$REPO_URL" "$SITE_DIR"
fi
[ -f "$SITE_DIR/index.html" ] || { echo "仓库根目录没有 index.html，请确认仓库内容后重试"; exit 1; }
chmod -R a+rX "$SITE_DIR"
if [ "$PKG" = "apt" ]; then WEB_USER=www-data; else WEB_USER=nginx; fi
chown -R "$SERVICE_USER":"$WEB_USER" "$SITE_DIR" 2>/dev/null || true

# ---------- 3. nginx ----------
log "配置 nginx"
if [ -d /etc/nginx/sites-available ]; then
  NGINX_SITE=/etc/nginx/sites-available/stepup-english
  mkdir -p /etc/nginx/sites-enabled
  NGINX_LINK=/etc/nginx/sites-enabled/stepup-english
else
  NGINX_SITE=/etc/nginx/conf.d/stepup-english.conf
  NGINX_LINK="$NGINX_SITE"
fi
# 没有 IPv6 的机器写 listen [::]:80 会导致 nginx 绑定失败
if ip -6 route get 2001:4860:4860::8888 >/dev/null 2>&1; then
  V6_LINE="    listen [::]:${LISTEN_PORT} default_server;"
else
  V6_LINE=""
fi
cat > "$NGINX_SITE" <<EOF
server {
    listen ${LISTEN_PORT} default_server;
${V6_LINE}
    server_name _;

    root ${SITE_DIR};
    index index.html;

    # 站点目录同时是 git 工作区：版本库元数据和部署脚本不对外暴露
    location ~ /\.(git|github|gitattributes|gitignore) { return 404; }
    location ^~ /deploy/ { return 404; }

    location = / { add_header Cache-Control "no-store"; }
    location ~* \.html\$ { add_header Cache-Control "no-store"; }
    location ~* \.(js|css|png|jpg|jpeg|webp|svg|woff2?)\$ {
        expires 10m;
        add_header Cache-Control "public";
    }
    location / { try_files \$uri \$uri/ =404; }
EOF
if [ "$MODE" != "pull" ]; then
  cat >> "$NGINX_SITE" <<EOF
    location = /github-webhook {
        proxy_pass http://127.0.0.1:${WEBHOOK_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Hub-Signature-256 \$http_x_hub_signature_256;
        proxy_set_header X-GitHub-Event \$http_x_github_event;
        proxy_read_timeout 30s;
    }
EOF
fi
cat >> "$NGINX_SITE" <<EOF
    access_log /var/log/nginx/stepup-english.access.log;
    error_log  /var/log/nginx/stepup-english.error.log;
}
EOF
if [ "$NGINX_LINK" != "$NGINX_SITE" ]; then ln -sf "$NGINX_SITE" "$NGINX_LINK"; fi

# Ubuntu 默认站点也监听 80，会让 server_name _ 冲突
if [ -e /etc/nginx/sites-enabled/default ]; then
  rm -f /etc/nginx/sites-enabled/default
  echo "已停用 nginx 默认站点"
fi
# RHEL/CentOS 的 conf.d/default.conf 同样占用 80 default_server
if [ -f /etc/nginx/conf.d/default.conf ]; then
  mv -f /etc/nginx/conf.d/default.conf /etc/nginx/conf.d/default.conf.disabled
  echo "已停用 /etc/nginx/conf.d/default.conf"
fi
# SELinux：保证静态文件可读，webhook 反代允许本机连接
if command -v restorecon >/dev/null 2>&1; then
  restorecon -R "$SITE_DIR" >/dev/null 2>&1 || true
fi
if command -v getenforce >/dev/null 2>&1 && [ "$(getenforce)" != "Disabled" ]; then
  setsebool -P httpd_can_network_connect 1 >/dev/null 2>&1 || true
fi
nginx -t
systemctl enable nginx >/dev/null 2>&1 || true
systemctl reload nginx 2>/dev/null || systemctl restart nginx

# ---------- 4. 自动更新：定时 git pull ----------
if [ "$MODE" = "pull" ] || [ "$MODE" = "both" ]; then
  log "安装 systemd 定时拉取（每 5 分钟）"
  cat > /etc/systemd/system/stepup-pull.service <<EOF
[Unit]
Description=StepUp English: pull latest code from GitHub
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
User=${SERVICE_USER}
ExecStart=/usr/bin/git -C ${SITE_DIR} pull --ff-only origin ${BRANCH}
TimeoutStartSec=60
EOF
  cat > /etc/systemd/system/stepup-pull.timer <<EOF
[Unit]
Description=Run stepup-pull every 5 minutes

[Timer]
OnBootSec=30s
OnUnitActiveSec=5min
AccuracySec=30s

[Install]
WantedBy=timers.target
EOF
  systemctl daemon-reload
  systemctl enable --now stepup-pull.timer
fi

# ---------- 5. 自动更新：GitHub webhook（可选，秒级） ----------
if [ "$MODE" = "webhook" ] || [ "$MODE" = "both" ]; then
  log "安装 webhook 秒级更新服务"
  command -v node >/dev/null || { echo "未安装 node，无法启用 webhook 模式"; exit 1; }
  SECRET_FILE=/etc/stepup-webhook.secret
  if [ ! -s "$SECRET_FILE" ]; then
    head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n' > "$SECRET_FILE"
    chmod 600 "$SECRET_FILE"
  fi
  cp -f "$SITE_DIR/deploy/webhook-server.js" /usr/local/bin/stepup-webhook.js
  cat > /etc/systemd/system/stepup-webhook.service <<EOF
[Unit]
Description=StepUp English: GitHub webhook receiver
After=network-online.target

[Service]
ExecStart=/usr/bin/env node /usr/local/bin/stepup-webhook.js
Environment=SITE_DIR=${SITE_DIR}
Environment=BRANCH=${BRANCH}
Environment=WEBHOOK_PORT=${WEBHOOK_PORT}
Environment=SECRET_FILE=${SECRET_FILE}
Restart=always
RestartSec=3
User=${SERVICE_USER}

[Install]
WantedBy=multi-user.target
EOF
  systemctl daemon-reload
  systemctl enable --now stepup-webhook.service
  nginx -t
  systemctl reload nginx || systemctl restart nginx
fi

# ---------- 6. 本机防火墙 ----------
if systemctl is-active --quiet firewalld 2>/dev/null; then
  log "放行 firewalld 端口 ${LISTEN_PORT}"
  firewall-cmd --permanent --add-port=${LISTEN_PORT}/tcp >/dev/null || true
  firewall-cmd --reload >/dev/null || true
fi
if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -q "Status: active"; then
  if ufw allow "${LISTEN_PORT}/tcp" >/dev/null; then echo "ufw 已放行 ${LISTEN_PORT}"; fi
fi

IP=$(curl -s --max-time 5 ifconfig.me 2>/dev/null || hostname -I | awk '{print $1}')
log "部署完成"
cat <<EOF
访问地址     : http://${IP}:${LISTEN_PORT}/   （通常直接 http://${IP}/）
站点目录     : ${SITE_DIR}
自动更新模式 : ${MODE}
EOF
if [ "$MODE" = "pull" ] || [ "$MODE" = "both" ]; then
  echo "定时拉取     : systemctl status stepup-pull.timer ; journalctl -u stepup-pull.service -n 50"
fi
if [ "$MODE" != "pull" ]; then
  echo "Webhook URL  : http://${IP}:${LISTEN_PORT}/github-webhook"
  echo "Webhook Secret: $(cat /etc/stepup-webhook.secret)"
  echo "在 GitHub 仓库 Settings -> Webhooks 里填上面两项，Content type 选 application/json，事件选 Just the push event。"
fi
echo "别忘了在华为云「安全组」里放行 ${LISTEN_PORT} 端口，否则外网访问不了。"
