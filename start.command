#!/bin/bash
cd -- "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  if [ -x "$HOME/.local/bin/node" ]; then
    exec "$HOME/.local/bin/node" server.mjs --open
  fi
  echo '需要 Node.js 18 或更高版本。安装后重新双击此文件。'
  read -r -p '按回车退出。'
  exit 1
fi
exec node server.mjs --open
