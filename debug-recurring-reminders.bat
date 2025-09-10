@echo off
chcp 65001 >nul
echo ===== 重复提醒调试脚本 =====
echo.

echo 正在检查重复提醒相关状态...
echo.

echo 1. 检查数据文件状态...
echo.

:: 检查开发环境数据
if exist "data\memos.json" (
    echo ✓ 开发环境备忘录数据文件存在
    echo 内容预览：
    type "data\memos.json" | findstr /i "recurring\|reminder" 2>nul || echo   未找到重复提醒相关配置
) else (
    echo ⚠ 开发环境备忘录数据文件不存在
)

echo.

:: 检查用户数据目录
set "USER_DATA_DIR=%APPDATA%\MemoHelper\data"
if exist "%USER_DATA_DIR%\memos.json" (
    echo ✓ 用户数据目录备忘录文件存在
    echo 位置：%USER_DATA_DIR%\memos.json
    echo 内容预览：
    type "%USER_DATA_DIR%\memos.json" | findstr /i "recurring\|reminder" 2>nul || echo   未找到重复提醒相关配置
) else (
    echo ⚠ 用户数据目录备忘录文件不存在
)

echo.
echo 2. 检查重复提醒配置...

node -e "
const fs = require('fs');
const path = require('path');

console.log('=== 数据文件详细分析 ===');

// 检查开发环境数据
const devDataPath = path.join(__dirname, 'data', 'memos.json');
if (fs.existsSync(devDataPath)) {
  try {
    const devData = JSON.parse(fs.readFileSync(devDataPath, 'utf8'));
    console.log('开发环境数据：');
    console.log('  总数：', devData.length);
    
    const recurringMemos = devData.filter(memo => memo.isRecurring);
    console.log('  重复提醒数量：', recurringMemos.length);
    
    recurringMemos.forEach((memo, index) => {
      console.log(\"  重复提醒 ${index + 1}:\");
      console.log('    标题：', memo.title);
      console.log('    提醒时间：', memo.reminderTime);
      console.log('    重复模式：', memo.recurringPattern);
      console.log('    完成状态：', memo.completed);
      console.log('    创建时间：', memo.createdAt);
    });
  } catch (error) {
    console.log('开发环境数据解析失败：', error.message);
  }
} else {
  console.log('开发环境数据文件不存在');
}

// 检查用户数据目录
const userDataPath = path.join(process.env.APPDATA, 'MemoHelper', 'data', 'memos.json');
if (fs.existsSync(userDataPath)) {
  try {
    const userData = JSON.parse(fs.readFileSync(userDataPath, 'utf8'));
    console.log('\\n用户数据目录：');
    console.log('  总数：', userData.length);
    
    const recurringMemos = userData.filter(memo => memo.isRecurring);
    console.log('  重复提醒数量：', recurringMemos.length);
    
    recurringMemos.forEach((memo, index) => {
      console.log(\"  重复提醒 ${index + 1}:\");
      console.log('    标题：', memo.title);
      console.log('    提醒时间：', memo.reminderTime);
      console.log('    重复模式：', memo.recurringPattern);
      console.log('    完成状态：', memo.completed);
      console.log('    创建时间：', memo.createdAt);
    });
  } catch (error) {
    console.log('用户数据目录数据解析失败：', error.message);
  }
} else {
  console.log('用户数据目录数据文件不存在');
}

console.log('\\n=== 时间检查 ===');
console.log('当前时间：', new Date().toISOString());
console.log('5分钟前：', new Date(Date.now() - 5 * 60 * 1000).toISOString());
console.log('5分钟后：', new Date(Date.now() + 5 * 60 * 1000).toISOString());
"

echo.
echo 3. 检查 Windows 通知设置...
echo.
echo Windows 通知设置检查：
powershell -Command "
Write-Host '检查系统通知设置...'
try {
    \$notificationSettings = Get-WinUserLanguageList
    Write-Host '通知功能可用'
} catch {
    Write-Host '通知功能检查失败：' \$_.Exception.Message
}

Write-Host '检查应用通知权限...'
Write-Host '请手动检查以下设置：'
Write-Host '1. Windows设置 -> 系统 -> 通知和操作'
Write-Host '2. 确保\"获取来自应用和其他发送者的通知\"已开启'
Write-Host '3. 在应用列表中找到\"MemoHelper\"或\"Electron\"并确保通知已启用'
"

echo.
echo 4. 生成测试计划...
echo.
echo 建议的测试步骤：
echo.
echo [步骤1] 手动创建重复提醒备忘录：
echo   - 打开应用 "npm run dev"
echo   - 点击"新建备忘录"
echo   - 设置标题："测试重复提醒 - %time%"
echo   - 内容："测试每5分钟重复提醒功能"
echo   - 启用提醒：勾选
echo   - 提醒时间：当前时间 + 2分钟
echo   - 重复提醒：勾选
echo   - 重复频率：选择"每5分钟（未完成时）"
echo   - 保存备忘录
echo.
echo [步骤2] 观察控制台日志：
echo   - 注意查看主进程和渲染进程的日志
echo   - 特别关注"[主进程] 设置循环提醒"的日志
echo   - 查看"[主进程] 执行循环提醒检查"的日志
echo.
echo [步骤3] 等待和验证：
echo   - 2分钟后应收到第一次提醒
echo   - 7分钟后应收到第二次提醒
echo   - 12分钟后应收到第三次提醒
echo.
echo [步骤4] 如果仍无通知，运行深度调试：
echo   - 运行 "node debug-main-process.js"
echo   - 检查详细的任务调度状态
echo.

echo.
echo ===== 调试完成 =====
echo 如需进一步调试，请运行: debug-main-process.js
pause