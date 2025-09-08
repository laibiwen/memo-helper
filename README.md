# 备忘录助手

一个基于 Electron + Vue3 开发的桌面备忘录应用，类似敬业签功能。

## 功能特性

### 📝 核心功能
- ✅ 创建、编辑、删除备忘录
- ✅ 分类管理（工作、个人、学习、其他）
- ✅ 优先级设置（高、中、低）
- ✅ 完成状态管理
- ✅ 搜索和过滤功能

### ⏰ 提醒功能
- ✅ 定时提醒设置
- ✅ 重复提醒（每天、每周、每月）
- ✅ 桌面通知
- ✅ 提醒管理界面

### 🎨 界面设计
- ✅ 现代化 UI 设计
- ✅ 响应式布局
- ✅ 深色/浅色主题切换
- ✅ 字体大小调节

### 💾 数据管理
- ✅ 本地数据存储
- ✅ 数据导出/导入
- ✅ 设置同步

## 技术栈

- **前端框架**: Vue 3 (Composition API)
- **桌面框架**: Electron
- **构建工具**: Vite
- **状态管理**: Pinia
- **路由**: Vue Router
- **样式**: CSS3 + CSS Variables
- **图标**: Font Awesome

## 快速开始

### 环境要求
- Node.js 16+
- npm 或 yarn

### 安装依赖
```bash
npm install
```

### 开发模式
```bash
npm run dev
```
这将同时启动 Vue 开发服务器和 Electron 应用。

### 构建应用
```bash
npm run build
```

### 打包应用
```bash
npm run pack
```

## 项目结构

```
electron-project/
├── main.js                 # Electron 主进程
├── package.json            # 项目配置
├── vite.config.js          # Vite 配置
├── index.html              # HTML 入口文件
├── src/                    # 源代码目录
│   ├── main.js            # Vue 应用入口
│   ├── App.vue            # 根组件
│   ├── router/            # 路由配置
│   ├── stores/            # Pinia 状态管理
│   ├── views/             # 页面组件
│   ├── components/        # 通用组件
│   ├── styles/            # 样式文件
│   └── utils/             # 工具函数
├── assets/                # 静态资源
└── data/                  # 本地数据存储
```

## 使用说明

### 创建备忘录
1. 点击侧边栏的"新建备忘录"或顶部的"快速添加"按钮
2. 填写标题和内容
3. 选择优先级和分类
4. 可选择性设置提醒时间
5. 点击保存

### 设置提醒
1. 在备忘录编辑页面勾选"启用提醒"
2. 设置提醒日期和时间
3. 可选择重复提醒模式
4. 保存后系统会在指定时间发送通知

### 数据管理
- 在设置页面可以导出备份数据
- 支持导入之前的备份文件
- 可清空所有数据（谨慎操作）

## 开发说明

### 主要组件

- **App.vue**: 主应用组件，包含导航和路由视图
- **MemoList.vue**: 备忘录列表页面
- **AddMemo.vue**: 新建备忘录页面
- **EditMemo.vue**: 编辑备忘录页面
- **Reminders.vue**: 提醒管理页面
- **Settings.vue**: 设置页面

### 状态管理

- **useAppStore**: 应用全局状态（主题、设置等）
- **useMemoStore**: 备忘录数据管理

### IPC 通信

主进程和渲染进程通过 IPC 进行通信：
- `save-memos`: 保存备忘录数据
- `load-memos`: 加载备忘录数据
- `set-reminder`: 设置提醒
- `cancel-reminder`: 取消提醒

## 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/新功能`)
3. 提交更改 (`git commit -am '添加新功能'`)
4. 推送到分支 (`git push origin feature/新功能`)
5. 创建 Pull Request

## 许可证

MIT License

## 联系方式

如有问题或建议，请提交 Issue。