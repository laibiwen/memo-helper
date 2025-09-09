@echo off
chcp 65001 >nul
echo ===== 系统通知功能测试脚本 =====
echo.

echo 1. 检查 Windows 通知设置...
echo    请确保以下设置已开启：
echo    - Windows 设置 > 系统 > 通知和操作 > 通知 = 开启
echo    - 允许应用显示通知 = 开启
echo    - 如果应用已安装，请检查具体应用的通知权限
echo.

echo 2. 测试说明...
echo    - 应用启动2秒后会自动发送一个欢迎通知
echo    - 如果看到通知，说明系统通知功能正常
echo    - 如果没有通知，请检查系统设置或防火墙
echo.

echo 3. 常见问题排查...
echo    问题1: 通知不显示
echo    解决: 检查 Windows 通知设置，确保通知功能已开启
echo.
echo    问题2: 图标不显示
echo    解决: 这是正常现象，打包后的应用可能使用默认图标
echo.
echo    问题3: 通知按钮不工作
echo    解决: 点击通知本身，而不是按钮区域
echo.

echo 4. 启动应用进行测试...
echo    注意观察：
echo    - 启动后的欢迎通知
echo    - 控制台中的详细日志信息
echo    - 通知的点击响应
echo.

echo 正在启动测试...
node main.js --test

echo.
echo ===== 测试完成 =====
echo.
echo 如果没有看到通知，请检查：
echo 1. Windows 通知设置是否开启
echo 2. 控制台日志中的错误信息
echo 3. 系统是否有安全软件阻止通知
echo.
pause