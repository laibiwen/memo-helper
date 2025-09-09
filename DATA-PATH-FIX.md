# 数据目录问题修复说明

## 问题描述

在打包后的 Electron 应用中出现 `ENOTDIR, not a directory` 错误，这是因为：

1. **asar 包限制**：打包后的应用代码被封装在 `app.asar` 文件中，这是一个只读的归档文件
2. **路径问题**：原来的代码试图在应用安装目录 (`__dirname`) 下创建 `data` 文件夹
3. **权限问题**：在生产环境中，应用安装目录通常是只读的，不允许写入文件

## 解决方案

### 1. 动态路径选择

修改 `ensureDataDirectory()` 函数，根据应用状态选择不同的数据存储路径：

```javascript
function ensureDataDirectory() {
  let dataPath;
  const isDev = !app.isPackaged;
  
  if (isDev) {
    // 开发模式：使用项目目录下的 data 文件夹
    dataPath = path.join(__dirname, "data");
  } else {
    // 生产模式：使用用户数据目录
    const userDataPath = app.getPath('userData');
    dataPath = path.join(userDataPath, "data");
  }
  
  // ... 目录创建和验证逻辑
}
```

### 2. 路径说明

- **开发模式** (`!app.isPackaged`)：
  - 数据目录：`项目根目录/data/`
  - 适用于开发和调试时使用

- **生产模式** (`app.isPackaged`)：
  - 数据目录：`%APPDATA%/MemoHelper/data/`
  - Windows 典型路径：`C:\Users\用户名\AppData\Roaming\MemoHelper\data\`
  - 这是标准的用户数据存储位置

### 3. 修复效果

修复后的应用将：

✅ 在开发环境中正常保存数据到项目目录
✅ 在生产环境中保存数据到用户数据目录  
✅ 避免 asar 包权限问题
✅ 符合 Electron 应用最佳实践
✅ 支持多用户环境（每个用户有独立的数据）

## 验证方法

### 开发环境验证
```bash
npm run dev
# 数据将保存在 项目目录/data/
```

### 生产环境验证
```bash
npm run build
# 运行打包后的应用
# 数据将保存在 %APPDATA%/MemoHelper/data/
```

## 用户数据位置

不同操作系统的用户数据目录：

- **Windows**: `%APPDATA%/MemoHelper/data/`
- **macOS**: `~/Library/Application Support/MemoHelper/data/`  
- **Linux**: `~/.config/MemoHelper/data/`

## 注意事项

1. **数据迁移**：如果用户之前安装过应用，可能需要提供数据迁移功能
2. **备份策略**：用户数据目录的数据需要用户自行备份
3. **卸载清理**：卸载应用时，用户数据不会自动删除（这是标准行为）

## 相关文件

- `main.js`: 主进程文件，包含修复后的数据目录逻辑
- `.gitignore`: 排除开发环境的 `data/` 目录
- 用户数据文件：
  - `memos.json`: 备忘录数据
  - `settings.json`: 应用设置