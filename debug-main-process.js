// 主进程重复提醒深度调试脚本
const fs = require('fs');
const path = require('path');
const cron = require('node-cron');

console.log('===== 主进程重复提醒深度调试 =====');
console.log('当前时间:', new Date().toISOString());

// 模拟 Electron app 对象
const mockApp = {
  isPackaged: false,
  getPath: (type) => {
    if (type === 'userData') {
      return path.join(process.env.APPDATA, 'MemoHelper');
    }
  }
};

// 模拟 ensureDataDirectory 函数
function ensureDataDirectory() {
  let dataPath;
  try {
    const isDev = !mockApp.isPackaged;
    
    if (isDev) {
      dataPath = path.join(__dirname, "data");
      console.log("[调试] 开发模式 - 数据目录:", dataPath);
    } else {
      const userDataPath = mockApp.getPath('userData');
      dataPath = path.join(userDataPath, "data");
      console.log("[调试] 生产模式 - 数据目录:", dataPath);
    }
  } catch (error) {
    console.warn("[调试] 获取数据目录失败:", error.message);
    dataPath = path.join(__dirname, "data");
  }

  console.log("[调试] 最终数据目录:", dataPath);
  return dataPath;
}

// 检查数据文件
function analyzeDataFiles() {
  console.log('\n=== 数据文件分析 ===');
  
  const dataPath = ensureDataDirectory();
  const memosPath = path.join(dataPath, 'memos.json');
  
  console.log('数据文件路径:', memosPath);
  console.log('文件是否存在:', fs.existsSync(memosPath));
  
  if (fs.existsSync(memosPath)) {
    try {
      const data = fs.readFileSync(memosPath, 'utf8');
      console.log('文件内容长度:', data.length);
      
      const memos = JSON.parse(data);
      console.log('备忘录总数:', memos.length);
      
      const recurringMemos = memos.filter(memo => memo.isRecurring);
      console.log('重复提醒数量:', recurringMemos.length);
      
      recurringMemos.forEach((memo, index) => {
        console.log(`\n重复提醒 ${index + 1}:`);
        console.log('  ID:', memo.id);
        console.log('  标题:', memo.title);
        console.log('  提醒时间:', memo.reminderTime);
        console.log('  重复模式:', memo.recurringPattern);
        console.log('  完成状态:', memo.completed);
        console.log('  创建时间:', memo.createdAt);
        
        // 检查提醒时间是否有效
        if (memo.reminderTime) {
          const reminderDate = new Date(memo.reminderTime);
          const now = new Date();
          console.log('  提醒时间对象:', reminderDate);
          console.log('  是否未来时间:', reminderDate > now);
          console.log('  时间差(分钟):', Math.round((reminderDate - now) / (1000 * 60)));
        }
        
        // 验证 cron 表达式
        if (memo.recurringPattern) {
          try {
            const isValid = cron.validate(memo.recurringPattern);
            console.log('  Cron表达式有效:', isValid);
            
            if (isValid) {
              console.log('  Cron表达式解析:', memo.recurringPattern);
              // 尝试创建测试任务
              try {
                const testTask = cron.schedule(memo.recurringPattern, () => {
                  console.log('测试任务执行 - 这不会真实运行');
                }, { scheduled: false });
                console.log('  任务创建成功');
                testTask.destroy();
              } catch (taskError) {
                console.log('  任务创建失败:', taskError.message);
              }
            }
          } catch (cronError) {
            console.log('  Cron表达式验证失败:', cronError.message);
          }
        }
      });
      
      return recurringMemos;
    } catch (error) {
      console.error('数据文件解析失败:', error.message);
      return [];
    }
  } else {
    console.log('数据文件不存在');
    return [];
  }
}

// 测试通知功能
function testNotificationCapability() {
  console.log('\n=== 通知功能测试 ===');
  
  // 检查 node-cron 版本和功能
  try {
    const cronPackage = require('node-cron/package.json');
    console.log('node-cron 版本:', cronPackage.version);
  } catch (error) {
    console.log('无法获取 node-cron 版本');
  }
  
  // 测试 cron 表达式
  const testPatterns = [
    '*/5 * * * *',  // 每5分钟
    '*/1 * * * *',  // 每1分钟
    '0 * * * *',    // 每小时
  ];
  
  testPatterns.forEach(pattern => {
    console.log(`测试模式: ${pattern}`);
    try {
      const isValid = cron.validate(pattern);
      console.log('  有效性:', isValid);
      
      if (isValid) {
        // 创建测试任务
        const task = cron.schedule(pattern, () => {
          console.log(`[${new Date().toISOString()}] 测试任务执行: ${pattern}`);
        }, { scheduled: false });
        
        console.log('  任务对象创建成功');
        task.destroy();
      }
    } catch (error) {
      console.log('  测试失败:', error.message);
    }
  });
}

// 模拟设置重复提醒
function simulateSetRecurringReminder(memo) {
  console.log('\n=== 模拟设置重复提醒 ===');
  console.log('备忘录:', memo.title);
  console.log('提醒时间:', memo.reminderTime);
  console.log('重复模式:', memo.recurringPattern);
  
  try {
    const reminderDate = new Date(memo.reminderTime);
    const now = new Date();
    
    console.log('当前时间:', now.toISOString());
    console.log('提醒时间:', reminderDate.toISOString());
    console.log('时间比较:', reminderDate > now ? '未来时间' : '过去时间');
    
    if (reminderDate > now && memo.isRecurring && memo.recurringPattern) {
      console.log('满足重复提醒条件，创建 cron 任务...');
      
      const task = cron.schedule(memo.recurringPattern, () => {
        console.log(`[${new Date().toISOString()}] 模拟执行重复提醒: ${memo.title}`);
        
        // 模拟检查备忘录状态
        const dataPath = ensureDataDirectory();
        const filePath = path.join(dataPath, "memos.json");
        
        if (fs.existsSync(filePath)) {
          try {
            const data = fs.readFileSync(filePath, "utf8");
            const memos = JSON.parse(data);
            const currentMemo = memos.find(m => m.id === memo.id);
            
            if (currentMemo && !currentMemo.completed) {
              console.log(`  -> 发送通知: ${memo.title}`);
              return true;
            } else {
              console.log(`  -> 备忘录已完成或不存在，停止提醒`);
              return false;
            }
          } catch (error) {
            console.log(`  -> 数据读取失败: ${error.message}`);
            return false;
          }
        } else {
          console.log(`  -> 数据文件不存在`);
          return false;
        }
      }, { scheduled: false });
      
      console.log('Cron 任务创建成功');
      
      // 启动任务进行短暂测试
      console.log('启动任务进行 30 秒测试...');
      task.start();
      
      setTimeout(() => {
        console.log('停止测试任务');
        task.destroy();
        console.log('测试完成');
      }, 30000);
      
      return true;
    } else {
      console.log('不满足重复提醒条件');
      if (!(reminderDate > now)) console.log('  - 提醒时间不是未来时间');
      if (!memo.isRecurring) console.log('  - 不是重复提醒');
      if (!memo.recurringPattern) console.log('  - 没有重复模式');
      return false;
    }
  } catch (error) {
    console.error('模拟设置重复提醒失败:', error.message);
    return false;
  }
}

// 主要执行流程
async function main() {
  try {
    // 分析数据文件
    const recurringMemos = analyzeDataFiles();
    
    // 测试通知功能
    testNotificationCapability();
    
    // 如果有重复提醒，进行模拟测试
    if (recurringMemos.length > 0) {
      console.log(`\n发现 ${recurringMemos.length} 个重复提醒，开始模拟测试...`);
      
      for (let i = 0; i < recurringMemos.length; i++) {
        const memo = recurringMemos[i];
        console.log(`\n--- 测试重复提醒 ${i + 1} ---`);
        await simulateSetRecurringReminder(memo);
        
        // 短暂延迟
        if (i < recurringMemos.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
    } else {
      console.log('\n没有发现重复提醒，建议创建测试备忘录');
      console.log('请运行以下步骤：');
      console.log('1. 启动应用: npm run dev');
      console.log('2. 创建新备忘录');
      console.log('3. 设置提醒时间为 2 分钟后');
      console.log('4. 启用重复提醒');
      console.log('5. 选择"每5分钟（未完成时）"');
      console.log('6. 保存并等待提醒');
    }
    
    console.log('\n=== 调试完成 ===');
    
  } catch (error) {
    console.error('调试过程中发生错误:', error);
  }
}

// 运行主流程
main().catch(console.error);