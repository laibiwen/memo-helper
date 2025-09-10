@echo off
chcp 65001 >nul
echo ===== 快速重复提醒测试 =====
echo.

echo 这个脚本将创建一个每1分钟重复提醒的测试备忘录
echo 用于快速验证重复提醒功能是否正常工作
echo.

echo 步骤：
echo 1. 启动应用
echo 2. 等待2分钟观察是否收到通知
echo 3. 检查控制台日志
echo.

echo 正在启动应用...
start "备忘录助手" cmd /c "npm run dev"

echo.
echo 等待应用启动完成...
timeout /t 5 /nobreak >nul

echo.
echo 发送创建测试备忘录的请求...

:: 创建一个简单的 Node.js 脚本来创建测试数据
node -e "
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// 确保数据目录存在
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// 创建测试备忘录
const testMemo = {
  id: 'quick-test-' + Date.now(),
  title: '快速重复提醒测试',
  content: '这是一个测试重复提醒功能的备忘录，每1分钟提醒一次',
  priority: 'high',
  category: 'other',
  completed: false,
  reminderTime: new Date(Date.now() + 60000).toISOString(), // 1分钟后开始
  isRecurring: true,
  recurringPattern: '*/1 * * * *', // 每1分钟提醒一次
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

// 读取现有数据
const memosPath = path.join(dataDir, 'memos.json');
let memos = [];
if (fs.existsSync(memosPath)) {
  try {
    const data = fs.readFileSync(memosPath, 'utf8');
    memos = JSON.parse(data);
  } catch (error) {
    console.log('读取现有数据失败，使用空数组');
  }
}

// 添加测试备忘录
memos.unshift(testMemo);

// 保存数据
fs.writeFileSync(memosPath, JSON.stringify(memos, null, 2));

console.log('=== 测试备忘录已创建 ===');
console.log('ID:', testMemo.id);
console.log('标题:', testMemo.title);
console.log('提醒时间:', testMemo.reminderTime);
console.log('重复模式:', testMemo.recurringPattern);
console.log('数据文件:', memosPath);
console.log('=========================');
console.log('');
console.log('请观察以下时间点是否收到通知：');
const firstReminder = new Date(Date.now() + 60000);
const secondReminder = new Date(Date.now() + 120000);
const thirdReminder = new Date(Date.now() + 180000);
console.log('第1次提醒:', firstReminder.toLocaleTimeString());
console.log('第2次提醒:', secondReminder.toLocaleTimeString());
console.log('第3次提醒:', thirdReminder.toLocaleTimeString());
console.log('');
console.log('如果收到通知，说明重复提醒功能正常工作！');
console.log('可以在应用中将备忘录标记为完成来停止提醒。');
"

echo.
echo ===== 测试说明 =====
echo.
echo 测试备忘录已创建，将在以下时间提醒：
echo - 1分钟后：第一次提醒
echo - 2分钟后：第二次提醒  
echo - 3分钟后：第三次提醒
echo - 持续每分钟提醒...
echo.
echo 如果收到通知：
echo ✓ 重复提醒功能正常工作
echo ✓ 可以在应用中标记完成来停止提醒
echo.
echo 如果没有收到通知：
echo ✗ 检查控制台日志中的错误信息
echo ✗ 检查 Windows 通知权限设置
echo ✗ 运行 debug-recurring-reminders.bat 进行详细诊断
echo.
echo 测试完成后，请在应用中删除测试备忘录
echo.
pause