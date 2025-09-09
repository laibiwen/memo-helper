@echo off
echo 测试系统托盘功能...

echo.
echo 🎯 系统托盘功能测试
echo =====================================
echo 此测试将启动应用并验证托盘功能
echo.

echo 测试步骤：
echo 1. 启动应用
echo 2. 点击窗口关闭按钮（X）
echo 3. 检查系统托盘是否出现图标
echo 4. 右键托盘图标查看菜单
echo 5. 双击托盘图标恢复窗口
echo.

echo 预期行为：
echo ✅ 关闭窗口时应用不退出
echo ✅ 系统托盘出现备忘录助手图标
echo ✅ 首次最小化显示提示气泡
echo ✅ 托盘右键菜单包含：显示主窗口、新建备忘录、退出应用
echo ✅ 双击托盘图标可恢复主窗口
echo.

echo 开始测试...
call npm run dev

pause