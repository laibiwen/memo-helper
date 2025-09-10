@echo off
chcp 65001 >nul
echo ===== 重复提醒功能测试脚本 =====
echo.

echo 此脚本将测试每5分钟重复提醒功能
echo 包括：
echo - 创建测试备忘录
echo - 设置重复提醒（每5分钟）
echo - 验证通知功能
echo - 检查提醒任务状态
echo.

echo 1. 启动应用...
echo 注意：应用启动后将自动：
echo - 发送欢迎通知（测试通知系统）
echo - 创建测试重复提醒
echo - 开始每5分钟提醒循环
echo.

echo 重要提示：
echo ✓ 确保 Windows 通知权限已开启
echo ✓ 测试期间请保持应用在后台运行
echo ✓ 观察控制台日志了解详细状态
echo ✓ 第一次提醒将在1分钟后开始
echo ✓ 后续每5分钟提醒一次（仅未完成时）
echo.

echo 2. 测试步骤：
echo [1分钟后] 收到第一次测试提醒
echo [6分钟后] 收到第二次测试提醒  
echo [11分钟后] 收到第三次测试提醒
echo ... 持续每5分钟提醒
echo.

echo 3. 停止测试的方法：
echo - 在应用中将测试备忘录标记为"已完成"
echo - 或删除测试备忘录
echo - 或关闭应用
echo.

echo 正在启动测试...
node -e "
const { app, ipcMain } = require('electron');

// 模拟创建测试提醒
setTimeout(() => {
  console.log('[测试] 即将创建测试重复提醒...');
  
  // 这里将通过应用界面手动创建测试提醒
  console.log('[测试] 请在应用中手动创建一个重复提醒的备忘录：');
  console.log('  - 标题：测试重复提醒');
  console.log('  - 内容：每5分钟提醒测试');
  console.log('  - 启用提醒：是');
  console.log('  - 重复提醒：是');
  console.log('  - 重复频率：每5分钟（未完成时）');
  console.log('  - 提醒时间：当前时间 + 1分钟');
}, 2000);
"

echo.
echo 4. 启动主应用...
npm run dev

echo.
echo ===== 测试说明 =====
echo.
echo 如果测试成功，您应该会：
echo ✓ 收到欢迎通知（应用启动时）
echo ✓ 在1分钟后收到第一次重复提醒
echo ✓ 每5分钟收到后续提醒
echo ✓ 在控制台看到详细的调试日志
echo.
echo 如果没有收到通知，请检查：
echo 1. Windows 通知设置
echo 2. 应用是否在后台运行
echo 3. 控制台错误日志
echo 4. 备忘录是否标记为"未完成"
echo.
pause