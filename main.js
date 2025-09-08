const {
  app,
  BrowserWindow,
  Menu,
  ipcMain,
  Notification,
  dialog,
} = require("electron");
const path = require("path");
const fs = require("fs");
const cron = require("node-cron");

// 保存应用的引用
let mainWindow;
let reminderTasks = new Map(); // 存储提醒任务

// 创建主窗口
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true,
    },
    icon: path.join(__dirname, "assets/icon.png"),
    show: false, // 先不显示，等待加载完成
    titleBarStyle: "default",
  });

  // 加载主页面
  const isDev = process.argv.includes("--dev") || !app.isPackaged;

  if (isDev) {
    // 开发模式下加载本地服务器
    mainWindow.loadURL("http://localhost:3000");
  } else {
    // 生产模式下加载打包后的文件
    mainWindow.loadFile("dist/index.html");
  }

  // 窗口准备就绪时显示
  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  // 开发模式下打开开发者工具
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  // 创建菜单
  createMenu();
}

// 创建应用菜单
function createMenu() {
  const template = [
    {
      label: "文件",
      submenu: [
        {
          label: "新建备忘录",
          accelerator: "CmdOrCtrl+N",
          click: () => {
            mainWindow.webContents.send("menu-new-memo");
          },
        },
        {
          type: "separator",
        },
        {
          label: "退出",
          accelerator: process.platform === "darwin" ? "Cmd+Q" : "Ctrl+Q",
          click: () => {
            app.quit();
          },
        },
      ],
    },
    {
      label: "编辑",
      submenu: [
        { role: "undo", label: "撤销" },
        { role: "redo", label: "重做" },
        { type: "separator" },
        { role: "cut", label: "剪切" },
        { role: "copy", label: "复制" },
        { role: "paste", label: "粘贴" },
      ],
    },
    {
      label: "视图",
      submenu: [
        { role: "reload", label: "重新加载" },
        { role: "forcereload", label: "强制重新加载" },
        { role: "toggledevtools", label: "开发者工具" },
        { type: "separator" },
        { role: "resetzoom", label: "实际大小" },
        { role: "zoomin", label: "放大" },
        { role: "zoomout", label: "缩小" },
        { type: "separator" },
        { role: "togglefullscreen", label: "切换全屏" },
      ],
    },
    {
      label: "帮助",
      submenu: [
        {
          label: "关于",
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: "info",
              title: "关于备忘录助手",
              message: "备忘录助手 v1.0.0",
              detail: "一个类似敬业签的桌面备忘录应用，支持提醒功能。",
            });
          },
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// 应用准备就绪
app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// 所有窗口关闭时退出应用（macOS除外）
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// IPC 通信处理
// 保存备忘录数据
ipcMain.handle("save-memos", async (event, memos) => {
  try {
    const dataPath = path.join(__dirname, "data");
    if (!fs.existsSync(dataPath)) {
      fs.mkdirSync(dataPath, { recursive: true });
    }

    const filePath = path.join(dataPath, "memos.json");
    // 确保数据可以被序列化
    const dataToSave = Array.isArray(memos) ? memos : [];
    fs.writeFileSync(filePath, JSON.stringify(dataToSave, null, 2));
    return { success: true };
  } catch (error) {
    console.error("保存备忘录失败:", error);
    return { success: false, error: error.message };
  }
});

// 加载备忘录数据
ipcMain.handle("load-memos", async () => {
  try {
    const filePath = path.join(__dirname, "data", "memos.json");
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, "utf8");
      return JSON.parse(data);
    }
    return [];
  } catch (error) {
    console.error("加载备忘录失败:", error);
    return [];
  }
});

// 设置提醒
ipcMain.handle("set-reminder", async (event, reminder) => {
  try {
    const { id, title, content, reminderTime, isRecurring, recurringPattern } =
      reminder;

    // 取消之前的提醒任务
    if (reminderTasks.has(id)) {
      reminderTasks.get(id).destroy();
      reminderTasks.delete(id);
    }

    // 创建新的提醒任务
    if (reminderTime) {
      const reminderDate = new Date(reminderTime);
      const now = new Date();

      if (reminderDate > now) {
        if (isRecurring && recurringPattern) {
          // 循环提醒
          const task = cron.schedule(
            recurringPattern,
            () => {
              showNotification(title, content);
            },
            {
              scheduled: false,
            }
          );

          task.start();
          reminderTasks.set(id, task);
        } else {
          // 一次性提醒
          const delay = reminderDate.getTime() - now.getTime();
          const timeoutId = setTimeout(() => {
            showNotification(title, content);
            reminderTasks.delete(id);
          }, delay);

          reminderTasks.set(id, {
            destroy: () => clearTimeout(timeoutId),
          });
        }
      }
    }

    return { success: true };
  } catch (error) {
    console.error("设置提醒失败:", error);
    return { success: false, error: error.message };
  }
});

// 取消提醒
ipcMain.handle("cancel-reminder", async (event, id) => {
  try {
    if (reminderTasks.has(id)) {
      reminderTasks.get(id).destroy();
      reminderTasks.delete(id);
    }
    return { success: true };
  } catch (error) {
    console.error("取消提醒失败:", error);
    return { success: false, error: error.message };
  }
});

// 显示通知
function showNotification(title, body) {
  if (Notification.isSupported()) {
    const notification = new Notification({
      title: title || "备忘录提醒",
      body: body || "您有一个备忘录提醒",
      icon: path.join(__dirname, "assets/icon.png"),
      sound: true,
    });

    notification.show();

    // 点击通知时聚焦到主窗口
    notification.on("click", () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) {
          mainWindow.restore();
        }
        mainWindow.focus();
      }
    });
  }
}

// 处理应用退出
app.on("before-quit", () => {
  // 清理所有提醒任务
  reminderTasks.forEach((task) => {
    if (task.destroy) {
      task.destroy();
    }
  });
  reminderTasks.clear();
});

// 保存设置
ipcMain.handle("save-settings", async (event, settings) => {
  try {
    const dataPath = path.join(__dirname, "data");
    if (!fs.existsSync(dataPath)) {
      fs.mkdirSync(dataPath, { recursive: true });
    }

    const filePath = path.join(dataPath, "settings.json");
    fs.writeFileSync(filePath, JSON.stringify(settings, null, 2));
    return { success: true };
  } catch (error) {
    console.error("保存设置失败:", error);
    return { success: false, error: error.message };
  }
});

// 加载设置
ipcMain.handle("load-settings", async () => {
  try {
    const filePath = path.join(__dirname, "data", "settings.json");
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, "utf8");
      return JSON.parse(data);
    }
    return null;
  } catch (error) {
    console.error("加载设置失败:", error);
    return null;
  }
});

// 文件对话框
ipcMain.handle("save-file-dialog", async (event, options) => {
  try {
    const result = await dialog.showSaveDialog(mainWindow, options);
    return result;
  } catch (error) {
    console.error("文件保存对话框失败:", error);
    return { canceled: true };
  }
});

ipcMain.handle("open-file-dialog", async (event, options) => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, options);
    return result;
  } catch (error) {
    console.error("文件打开对话框失败:", error);
    return { canceled: true };
  }
});
