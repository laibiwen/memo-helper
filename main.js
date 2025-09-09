const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  ipcMain,
  Notification,
  dialog,
} = require("electron");
const path = require("path");
const fs = require("fs");
const cron = require("node-cron");

// 保存应用的引用
let mainWindow;
let tray = null;
let reminderTasks = new Map(); // 存储提醒任务

// 创建系统托盘
function createTray() {
  const iconPath = path.join(__dirname, "assets/icon.ico");
  tray = new Tray(iconPath);
  
  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示主窗口',
      click: () => {
        mainWindow.show();
        if (mainWindow.isMinimized()) {
          mainWindow.restore();
        }
        mainWindow.focus();
      }
    },
    {
      label: '新建备忘录',
      click: () => {
        mainWindow.show();
        mainWindow.webContents.send('menu-new-memo');
      }
    },
    { type: 'separator' },
    {
      label: '退出应用',
      click: () => {
        app.isQuiting = true;
        app.quit();
      }
    }
  ]);
  
  tray.setToolTip('备忘录助手');
  tray.setContextMenu(contextMenu);
  
  // 双击托盘图标显示主窗口
  tray.on('double-click', () => {
    mainWindow.show();
    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }
    mainWindow.focus();
  });
}

// 创建主窗口
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: "备忘录助手",
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      enableRemoteModule: true,
    },
    icon: path.join(__dirname, "assets/icon.ico"),
    show: false, // 先不显示，等待加载完成
    titleBarStyle: "default",
  });

  // 加载主页面
  const isDev = process.argv.includes("--dev") || !app.isPackaged;

  if (isDev) {
    // 开发模式下加载本地服务器
    mainWindow.loadURL("http://localhost:3000");
  } else {
    // 生产模式下先加载测试页面，然后可以切换到主应用
    const testMode = process.argv.includes('--test');
    const iconTestMode = process.argv.includes('--icon-test');
    
    if (iconTestMode) {
      // 加载图标测试页面
      const iconTestPath = path.join(__dirname, "icon-test.html");
      console.log('加载图标测试页面:', iconTestPath);
      mainWindow.loadFile(iconTestPath);
    } else if (testMode) {
      // 加载测试页面
      const testPath = path.join(__dirname, "test.html");
      console.log('加载测试页面:', testPath);
      mainWindow.loadFile(testPath);
    } else {
      // 加载主应用
      const indexPath = path.join(__dirname, "dist/index.html");
      console.log('加载主应用:', indexPath);
      mainWindow.loadFile(indexPath);
    }
    
    // 添加错误处理
    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
      console.error('页面加载失败:', errorCode, errorDescription);
    });
  }

  // 窗口准备就绪时显示
  mainWindow.once("ready-to-show", () => {
    console.log('窗口准备就绪，开始显示');
    mainWindow.show();
  });

  // 窗口关闭事件 - 最小化到托盘
  mainWindow.on('close', (event) => {
    if (!app.isQuiting) {
      event.preventDefault();
      mainWindow.hide();
      
      // 首次最小化时显示提示
      if (!mainWindow.hasShownTrayTip) {
        tray.displayBalloon({
          iconType: 'info',
          title: '备忘录助手',
          content: '应用已最小化到系统托盘，双击托盘图标可以重新打开。'
        });
        mainWindow.hasShownTrayTip = true;
      }
      
      return false;
    }
  });

  // 添加加载完成事件
  mainWindow.webContents.once('dom-ready', () => {
    console.log('DOM 加载完成');
  });

  // 添加加载事件监听
  mainWindow.webContents.on('did-finish-load', () => {
    console.log('页面加载完成');
  });

  // 开发模式下打开开发者工具
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  // 添加 IPC 监听器用于打开开发者工具
  ipcMain.on('open-dev-tools', () => {
    if (mainWindow) {
      mainWindow.webContents.openDevTools();
    }
  });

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
              message: "备忘录助手 (MemoHelper) v1.0.0",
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
  createTray();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    } else {
      mainWindow.show();
    }
  });
});

// 所有窗口关闭时的处理
app.on("window-all-closed", () => {
  // 在 Windows 和 Linux 上，即使所有窗口都关闭了，也保持应用运行（托盘模式）
  if (process.platform === "darwin") {
    app.quit();
  }
  // Windows 和 Linux 不退出，保持托盘运行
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
          // 循环提醒 - 检查备忘录是否完成
          const task = cron.schedule(
            recurringPattern,
            async () => {
              // 重新加载备忘录数据检查完成状态
              try {
                const filePath = path.join(__dirname, "data", "memos.json");
                if (fs.existsSync(filePath)) {
                  const data = fs.readFileSync(filePath, "utf8");
                  const memos = JSON.parse(data);
                  const memo = memos.find((m) => m.id === id);

                  // 只有未完成的备忘录才继续提醒
                  if (memo && !memo.completed) {
                    showNotification(title, content, id);
                  } else if (memo && memo.completed) {
                    // 如果已完成，停止重复提醒
                    if (reminderTasks.has(id)) {
                      reminderTasks.get(id).destroy();
                      reminderTasks.delete(id);
                    }
                  }
                }
              } catch (error) {
                console.error("检查备忘录状态失败:", error);
              }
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
            showNotification(title, content, id);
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
function showNotification(title, body, memoId = null) {
  if (Notification.isSupported()) {
    const notification = new Notification({
      title: title || "备忘录提醒",
      body: body || "您有一个备忘录提醒",
      icon: path.join(__dirname, "assets/icon.ico"),
      sound: true,
      urgency: "normal",
      timeoutType: "default",
      actions: memoId
        ? [
            {
              type: "button",
              text: "查看备忘录",
            },
            {
              type: "button",
              text: "标记完成",
            },
          ]
        : [],
    });

    notification.show();

    // 点击通知时聚焦到主窗口
    notification.on("click", () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) {
          mainWindow.restore();
        }
        mainWindow.focus();

        // 如果有memoId，跳转到对应的备忘录
        if (memoId) {
          mainWindow.webContents.send("navigate-to-memo", memoId);
        }
      }
    });

    // 处理通知按钮点击事件
    notification.on("action", async (event, index) => {
      if (index === 1 && memoId) {
        // 标记完成按钮
        try {
          // 加载备忘录数据
          const filePath = path.join(__dirname, "data", "memos.json");
          if (fs.existsSync(filePath)) {
            const data = fs.readFileSync(filePath, "utf8");
            const memos = JSON.parse(data);
            const memoIndex = memos.findIndex((m) => m.id === memoId);

            if (memoIndex !== -1) {
              // 标记为已完成
              memos[memoIndex].completed = true;
              memos[memoIndex].updatedAt = new Date().toISOString();

              // 保存数据
              fs.writeFileSync(filePath, JSON.stringify(memos, null, 2));

              // 取消该备忘录的重复提醒
              if (reminderTasks.has(memoId)) {
                reminderTasks.get(memoId).destroy();
                reminderTasks.delete(memoId);
              }

              // 通知渲染进程更新数据
              if (mainWindow) {
                mainWindow.webContents.send("memo-completed", memoId);
              }
            }
          }
        } catch (error) {
          console.error("标记完成失败:", error);
        }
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
