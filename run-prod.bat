@echo off
echo 运行生产模式（主应用）...

echo.
echo 1. 检查必要文件...
if not exist dist\index.html (
    echo 错误：dist\index.html 不存在，请先运行构建！
    echo 运行命令：npm run build:vue
    pause
    exit /b 1
)

echo.
echo 2. 启动应用（生产模式 - 主应用）...
echo 注意：这将直接加载 Vue 应用
echo.

set NODE_ENV=production
call npx electron .

pause