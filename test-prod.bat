@echo off
echo 运行生产模式调试...

echo.
echo 1. 检查必要文件...
if not exist dist\index.html (
    echo 错误：dist\index.html 不存在，请先运行构建！
    echo 运行命令：npm run build:vue
    pause
    exit /b 1
)

echo.
echo 2. 启动应用（测试模式）...
echo 注意：这将先加载测试页面，然后可以切换到主应用
echo.

set NODE_ENV=production
call npx electron . --test

pause