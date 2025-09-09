# 应用配置说明

## 📱 当前图标配置

应用现在已经配置为使用 assets 目录中的 logo 图标文件：

### 产品信息
- **内部名称：** memo-helper
- **显示名称：** MemoHelper (备忘录助手)
- **窗口标题：** 备忘录助手
- **应用ID：** com.memo.desktop

## 🚀 应用特性

### 正式安装程序
- 支持选择安装位置
- 创建桌面快捷方式
- 添加到开始菜单
- 完整的卸载程序
- 中文安装界面

### 系统托盘集成
- 关闭窗口时最小化到托盘
- 双击托盘图标恢复窗口
- 右键托盘菜单快捷操作
- 常驻后台运行

### 图标文件映射

| 平台 | 用途 | 图标文件 | 格式要求 |
|------|------|----------|----------|
| **Windows** | 应用窗口图标 | `assets/icon.ico` | .ico 格式 |
| **Windows** | 系统通知图标 | `assets/icon.ico` | .ico 格式 |
| **Windows** | 安装程序图标 | `assets/icon.ico` | .ico 格式 |
| **macOS** | 应用包图标 | `assets/logo.jpeg` | .jpeg 格式 |
| **Linux** | AppImage 图标 | `assets/logo.jpeg` | .jpeg 格式 |

### 配置文件位置

1. **主进程配置** (`main.js`):
   ```javascript
   icon: path.join(__dirname, "assets/icon.ico")
   ```

2. **构建配置** (`package.json`):
   ```json
   "build": {
     "win": {
       "target": "nsis",
       "icon": "assets/icon.ico"
     },
     "mac": {
       "target": "dmg", 
       "icon": "assets/logo.jpeg"
     },
     "linux": {
       "target": "AppImage",
       "icon": "assets/logo.jpeg"
     }
   }
   ```

## 🛠️ 测试和构建

### 测试图标配置
运行图标测试脚本：
```bash
.\test-icons.bat
```

### 构建应用
运行完整构建（包含图标检查）：
```bash
.\build.bat
```

## 📋 图标文件要求

### Windows (.ico)
- 建议尺寸：16x16, 32x32, 48x48, 256x256
- 格式：ICO 格式
- 文件：`assets/icon.ico`

### macOS (.icns) 
- 建议尺寸：16x16 到 1024x1024 多个尺寸
- 格式：ICNS 格式（当前使用 JPEG 作为临时方案）
- 文件：`assets/logo.jpeg`

### Linux (.png)
- 建议尺寸：512x512 或 1024x1024
- 格式：PNG 格式（当前使用 JPEG）
- 文件：`assets/logo.jpeg`

## 🎯 优化建议

1. **创建专用的 .icns 文件用于 macOS**
2. **创建高质量的 .png 文件用于 Linux**
3. **确保所有图标尺寸一致且清晰**

## ✅ 当前状态

- ✅ Windows 图标配置完成 (.ico)
- ✅ macOS 图标配置完成 (.jpeg 临时)
- ✅ Linux 图标配置完成 (.jpeg 临时)
- ✅ 应用窗口图标配置完成
- ✅ 构建脚本包含图标检查

所有图标现在都使用您的 logo 文件！🎉