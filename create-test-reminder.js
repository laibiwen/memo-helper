// 创建测试重复提醒备忘录
const fs = require('fs');
const path = require('path');

console.log('===== 创建测试重复提醒备忘录 =====');

// 确保数据目录存在
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
  console.log('创建数据目录:', dataDir);
}

// 创建测试备忘录
const testMemo = {
  id: 'recurring-test-' + Date.now(),
  title: '重复提醒测试 - ' + new Date().toLocaleTimeString(),
  content: '这是一个测试重复提醒功能的备忘录，每1分钟提醒一次',
  priority: 'high',
  category: 'other',
  completed: false,
  reminderTime: new Date(Date.now() + 60000).toISOString(), // 1分钟后开始
  isRecurring: true,
  recurringPattern: '*/1 * * * *', // 每1分钟提醒一次（便于测试）
  nextReminderTime: new Date(Date.now() + 60000).toISOString(), // 下一次提醒时间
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
    console.log('读取现有备忘录数量:', memos.length);
  } catch (error) {
    console.log('读取现有数据失败，使用空数组:', error.message);
  }
}

// 清理之前的测试备忘录
memos = memos.filter(memo => !memo.id.startsWith('recurring-test-'));
console.log('清理旧测试数据后数量:', memos.length);

// 添加新的测试备忘录
memos.unshift(testMemo);

// 保存数据
fs.writeFileSync(memosPath, JSON.stringify(memos, null, 2));

console.log('=== 测试备忘录创建成功 ===');
console.log('ID:', testMemo.id);
console.log('标题:', testMemo.title);
console.log('提醒时间:', testMemo.reminderTime);
console.log('重复模式:', testMemo.recurringPattern);
console.log('数据文件:', memosPath);
console.log('==========================');
console.log('');

// 计算预期提醒时间
const firstReminder = new Date(Date.now() + 60000);
const secondReminder = new Date(Date.now() + 120000);
const thirdReminder = new Date(Date.now() + 180000);

console.log('预期提醒时间：');
console.log('第1次提醒:', firstReminder.toLocaleTimeString());
console.log('第2次提醒:', secondReminder.toLocaleTimeString());
console.log('第3次提醒:', thirdReminder.toLocaleTimeString());
console.log('');

console.log('下一步：');
console.log('1. 运行 "npm run dev" 启动应用');
console.log('2. 观察控制台日志，查找重复提醒相关信息');
console.log('3. 等待1分钟后观察是否收到第一次通知');
console.log('4. 如果收到通知，说明重复提醒功能正常工作');
console.log('5. 可以在应用中将此备忘录标记为完成来停止提醒');

console.log('');
console.log('重要提示：');
console.log('- 确保 Windows 通知权限已开启');
console.log('- 应用启动后会自动加载重复提醒任务');
console.log('- 查看控制台中 "[主进程] 初始化重复提醒任务" 的日志');
console.log('- 查看控制台中 "[主进程] 执行循环提醒检查" 的日志');