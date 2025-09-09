@echo off
chcp 65001 >nul
echo ===== 数据目录修复验证脚本 =====
echo.

echo 1. 检查当前开发环境数据状态...
if exist "data\" (
    echo    ✓ 开发环境 data 目录存在
    dir "data\" /B 2>nul
) else (
    echo    ⚠ 开发环境 data 目录不存在
)
echo.

echo 2. 检查用户数据目录...
echo    Windows 用户数据目录通常位于：
echo    %APPDATA%\MemoHelper\data\
echo.
set "USER_DATA_DIR=%APPDATA%\MemoHelper\data"
if exist "%USER_DATA_DIR%" (
    echo    ✓ 用户数据目录存在: %USER_DATA_DIR%
    dir "%USER_DATA_DIR%" /B 2>nul
) else (
    echo    ⚠ 用户数据目录不存在: %USER_DATA_DIR%
    echo    （这是正常的，应用首次运行时会自动创建）
)
echo.

echo 3. 测试数据目录逻辑...
echo    运行简单的 Node.js 测试来验证路径逻辑：
echo.

node -e "
const path = require('path');
const fs = require('fs');

// 模拟 Electron app 对象
const mockApp = {
  isPackaged: false, // 开发模式
  getPath: (type) => {
    if (type === 'userData') {
      return process.env.APPDATA + '\\\\MemoHelper';
    }
  }
};

// 测试开发模式路径
console.log('开发模式数据路径:', path.join(__dirname, 'data'));

// 测试生产模式路径  
const userDataPath = mockApp.getPath('userData');
console.log('生产模式用户数据路径:', userDataPath);
console.log('生产模式数据目录:', path.join(userDataPath, 'data'));

// 检查目录是否可以创建
try {
  const testDir = path.join(__dirname, 'test-data-temp');
  fs.mkdirSync(testDir, { recursive: true });
  fs.rmSync(testDir, { recursive: true });
  console.log('✓ 目录创建测试通过');
} catch (error) {
  console.log('✗ 目录创建测试失败:', error.message);
}
"

echo.
echo 4. 关键信息说明...
echo    - 开发模式：数据保存在项目目录的 data 文件夹
echo    - 生产模式：数据保存在用户数据目录（%APPDATA%\MemoHelper\data）
echo    - 这样可以避免在打包后的 asar 文件中写入数据的问题
echo.

echo ===== 验证完成 =====
echo 现在您可以重新构建应用进行测试
pause