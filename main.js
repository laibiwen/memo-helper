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

// 计算下一次 cron 执行时间
function getNextCronExecution(cronPattern) {
  try {
    // 验证 cron 表达式
    if (!cron.validate(cronPattern)) {
      return null;
    }
    
    // 解析 cron 表达式
    const parts = cronPattern.trim().split(/\s+/);
    if (parts.length !== 5) {
      return null;
    }
    
    const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;
    const now = new Date();
    const next = new Date(now);
    
    // 简化的计算逻辑，处理常见情况
    if (minute.startsWith('*/')) {
      // 每 N 分钟执行
      const interval = parseInt(minute.substring(2));
      const currentMinute = now.getMinutes();
      const nextMinute = Math.ceil((currentMinute + 1) / interval) * interval;
      
      if (nextMinute >= 60) {
        next.setHours(next.getHours() + 1);
        next.setMinutes(nextMinute - 60);
      } else {
        next.setMinutes(nextMinute);
      }
      next.setSeconds(0);
      next.setMilliseconds(0);
    } else if (minute === '*') {
      // 每分钟执行
      next.setMinutes(next.getMinutes() + 1);
      next.setSeconds(0);
      next.setMilliseconds(0);
    } else {
      // 特定分钟
      const targetMinute = parseInt(minute);
      next.setMinutes(targetMinute);
      next.setSeconds(0);
      next.setMilliseconds(0);
      
      if (next <= now) {
        if (hour === '*' || hour.startsWith('*/')) {
          next.setHours(next.getHours() + 1);
        } else {
          next.setDate(next.getDate() + 1);
        }
      }
    }
    
    return next;
  } catch (error) {
    console.error('计算下一次 cron 执行时间失败:', error);
    return null;
  }
}

// 更新备忘录的下一次提醒时间
function updateNextReminderTime(memoId, cronPattern) {
  try {
    const nextTime = getNextCronExecution(cronPattern);
    if (!nextTime) {
      console.warn(`[主进程] 无法计算下一次提醒时间: ${cronPattern}`);
      return;
    }
    
    const dataPath = ensureDataDirectory();
    const filePath = path.join(dataPath, "memos.json");
    
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, "utf8");
      const memos = JSON.parse(data);
      const memoIndex = memos.findIndex(m => m.id === memoId);
      
      if (memoIndex !== -1) {
        memos[memoIndex].nextReminderTime = nextTime.toISOString();
        memos[memoIndex].updatedAt = new Date().toISOString();
        
        fs.writeFileSync(filePath, JSON.stringify(memos, null, 2));
        console.log(`[主进程] 已更新下一次提醒时间: ${nextTime.toISOString()}`);
      }
    }
  } catch (error) {
    console.error(`[主进程] 更新下一次提醒时间失败:`, error);
  }
}

// 保存应用的引用
let mainWindow;
let tray = null;
let reminderTasks = new Map(); // 存储提醒任务

// 全局错误处理
process.on("uncaughtException", (error) => {
  console.error("==== 未捕获的异常 ====", error);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("==== 未处理的 Promise 拒绝 ====", reason);
});

// 监听应用事件
app.on("before-quit", () => {
  console.log("应用即将退出");
  app.isQuiting = true;
});

app.on("will-quit", (event) => {
  console.log("应用将要退出");
});

app.on("window-all-closed", () => {
  console.log("所有窗口已关闭");
  // 在 Windows 和 Linux 上，即使所有窗口都关闭了，也保持应用运行（托盘模式）
  if (process.platform === "darwin") {
    app.quit();
  }
  // Windows 和 Linux 不退出，保持托盘运行
});

app.on("activate", () => {
  console.log("应用被激活");
});

app.on("ready", () => {
  console.log("应用已准备就绪");
});

// 创建系统托盘
function createTray() {
  const iconPath = path.join(__dirname, "assets/icon.ico");
  tray = new Tray(iconPath);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "显示主窗口",
      click: () => {
        mainWindow.show();
        if (mainWindow.isMinimized()) {
          mainWindow.restore();
        }
        mainWindow.focus();
      },
    },
    {
      label: "新建备忘录",
      click: () => {
        mainWindow.show();
        mainWindow.webContents.send("menu-new-memo");
      },
    },
    { type: "separator" },
    {
      label: "退出应用",
      click: () => {
        app.isQuiting = true;
        app.quit();
      },
    },
  ]);

  tray.setToolTip("备忘录助手");
  tray.setContextMenu(contextMenu);

  // 双击托盘图标显示主窗口
  tray.on("double-click", () => {
    mainWindow.show();
    if (mainWindow.isMinimized()) {
      mainWindow.restore();
    }
    mainWindow.focus();
  });
}

// 创建主窗口
function createWindow() {
  console.log("开始创建主窗口...");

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
  console.log("应用环境:", isDev ? "开发模式" : "生产模式");
  console.log("命令行参数:", process.argv);
  console.log("应用打包状态:", app.isPackaged);
  console.log("当前工作目录:", __dirname);

  if (isDev) {
    // 开发模式下加载本地服务器
    const devUrl = "http://localhost:3000";
    console.log("加载开发服务器:", devUrl);
    mainWindow.loadURL(devUrl).catch((err) => {
      console.error("加载开发服务器失败:", err);
      // 如果开发服务器不可用，显示错误页面
      mainWindow
        .loadFile(path.join(__dirname, "error.html"))
        .catch((e) => console.error("加载错误页面失败:", e));
    });
  } else {
    // 生产模式下先加载测试页面，然后可以切换到主应用
    const testMode = process.argv.includes("--test");
    const iconTestMode = process.argv.includes("--icon-test");

    if (iconTestMode) {
      // 加载图标测试页面
      const iconTestPath = path.join(__dirname, "icon-test.html");
      console.log("加载图标测试页面:", iconTestPath);
      console.log("图标测试页面是否存在:", fs.existsSync(iconTestPath));
      mainWindow.loadFile(iconTestPath).catch((err) => {
        console.error("加载图标测试页面失败:", err);
        loadMainApp();
      });
    } else if (testMode) {
      // 加载测试页面
      const testPath = path.join(__dirname, "test.html");
      console.log("加载测试页面:", testPath);
      console.log("测试页面是否存在:", fs.existsSync(testPath));
      mainWindow.loadFile(testPath).catch((err) => {
        console.error("加载测试页面失败:", err);
        loadMainApp();
      });
    } else {
      // 加载主应用
      loadMainApp();
    }
  }

  // 加载主应用的函数
  function loadMainApp() {
    const indexPath = path.join(__dirname, "dist/index.html");
    console.log("尝试加载主应用:", indexPath);
    console.log("主应用文件是否存在:", fs.existsSync(indexPath));

    if (fs.existsSync(indexPath)) {
      mainWindow
        .loadFile(indexPath)
        .then(() => {
          console.log("主应用加载成功");
        })
        .catch((err) => {
          console.error("加载主应用失败:", err);
          showErrorMessage("应用加载失败", `无法加载主应用：${err.message}`);
        });
    } else {
      console.error("主应用文件不存在:", indexPath);
      showErrorMessage("文件缺失", "主应用文件不存在，请重新安装应用。");
    }
  }

  // 显示错误消息
  function showErrorMessage(title, message) {
    const errorHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>错误 - 备忘录助手</title>
        <style>
          body { 
            font-family: 'Microsoft YaHei', sans-serif; 
            text-align: center; 
            padding: 50px; 
            background: #f5f5f5;
          }
          .error-container {
            background: white;
            padding: 40px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            max-width: 500px;
            margin: 0 auto;
          }
          .error-icon { font-size: 48px; color: #ff6b6b; margin-bottom: 20px; }
          h1 { color: #333; margin-bottom: 20px; }
          p { color: #666; margin-bottom: 30px; line-height: 1.5; }
          .btn { 
            background: #007bff; 
            color: white; 
            padding: 10px 20px; 
            border: none; 
            border-radius: 4px; 
            cursor: pointer;
            margin: 0 10px;
          }
          .btn:hover { background: #0056b3; }
        </style>
      </head>
      <body>
        <div class="error-container">
          <div class="error-icon">⚠️</div>
          <h1>${title}</h1>
          <p>${message}</p>
          <button class="btn" onclick="location.reload()">重试</button>
          <button class="btn" onclick="require('electron').ipcRenderer.send('open-dev-tools')">开发者工具</button>
        </div>
        <script>
          console.log('错误页面加载完成');
          console.log('错误信息:', '${title}: ${message}');
        </script>
      </body>
      </html>
    `;

    mainWindow.loadURL(
      `data:text/html;charset=UTF-8,${encodeURIComponent(errorHtml)}`
    );
  }

  // 添加错误处理
  mainWindow.webContents.on(
    "did-fail-load",
    (event, errorCode, errorDescription, validatedURL) => {
      console.error("页面加载失败:");
      console.error("  错误代码:", errorCode);
      console.error("  错误描述:", errorDescription);
      console.error("  URL:", validatedURL);

      // 如果主应用加载失败，尝试显示错误信息
      if (validatedURL.includes("index.html")) {
        showErrorMessage(
          "加载失败",
          `应用加载失败（错误代码：${errorCode}）\n${errorDescription}`
        );
      }
    }
  );

  // 捕获未处理的异常
  mainWindow.webContents.on("crashed", () => {
    console.error("渲染进程崩溃");
    showErrorMessage("应用崩溃", "应用意外崩溃，请重试或联系技术支持。");
  });

  // 窗口准备就绪时显示
  mainWindow.once("ready-to-show", () => {
    console.log("窗口准备就绪，开始显示");
    mainWindow.show();
  });

  // 窗口关闭事件 - 最小化到托盘
  mainWindow.on("close", (event) => {
    if (!app.isQuiting) {
      event.preventDefault();
      mainWindow.hide();

      // 首次最小化时显示提示
      if (!mainWindow.hasShownTrayTip) {
        tray.displayBalloon({
          iconType: "info",
          title: "备忘录助手",
          content: "应用已最小化到系统托盘，双击托盘图标可以重新打开。",
        });
        mainWindow.hasShownTrayTip = true;
      }

      return false;
    }
  });

  // 添加加载完成事件
  mainWindow.webContents.once("dom-ready", () => {
    console.log("DOM 加载完成");
  });

  // 添加加载事件监听
  mainWindow.webContents.on("did-finish-load", () => {
    console.log("页面加载完成");
  });

  // 开发模式下打开开发者工具
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  // 添加 IPC 监听器用于打开开发者工具
  ipcMain.on("open-dev-tools", () => {
    if (mainWindow) {
      mainWindow.webContents.openDevTools();
    }
  });

  // 创建菜单
  createMenu();

  console.log("主窗口创建完成");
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
app
  .whenReady()
  .then(() => {
    console.log("==== Electron 应用启动 ====");
    console.log("应用版本:", app.getVersion());
    console.log("应用路径:", app.getAppPath());
    console.log("用户数据目录:", app.getPath("userData"));
    console.log("是否为打包应用:", app.isPackaged);
    console.log("平台:", process.platform);
    console.log("架构:", process.arch);

    // 检查通知支持和权限
    console.log("==== 通知功能检查 ====");
    console.log("系统通知支持:", Notification.isSupported());

    if (Notification.isSupported()) {
      console.log("系统支持通知功能");

      // 在 Windows 上，可以尝试显示一个欢迎通知
      if (process.platform === "win32") {
        try {
          setTimeout(() => {
            console.log("尝试发送欢迎通知...");
            const welcomeResult = showNotification(
              "备忘录助手",
              "应用已启动，通知功能正常工作！"
            );
            if (welcomeResult) {
              console.log("欢迎通知发送成功");
            } else {
              console.log("欢迎通知发送失败");
            }
          }, 2000); // 延迟2秒发送，等待应用完全加载
        } catch (error) {
          console.error("欢迎通知发送失败:", error);
        }
      }
    } else {
      console.warn("系统不支持通知功能");
    }

    // 确保数据目录存在
    try {
      const dataPath = ensureDataDirectory();
      console.log("应用启动时数据目录验证完成:", dataPath);

      // 初始化数据文件
      const initResult = initializeDataFiles();
      if (initResult) {
        console.log("数据文件初始化成功");
      } else {
        console.warn("数据文件初始化失败，但继续启动应用");
      }
    } catch (error) {
      console.error("应用启动时数据目录创建失败:", error);
      // 即使数据目录创建失败，也继续启动应用，让用户知道问题
    }

    // 检查关键文件
    const criticalFiles = ["assets/icon.ico", "package.json", "main.js"];

    criticalFiles.forEach((file) => {
      const filePath = path.join(__dirname, file);
      const exists = fs.existsSync(filePath);
      console.log(`检查文件 ${file}:`, exists ? "✓ 存在" : "✗ 不存在");
      if (!exists && file === "assets/icon.ico") {
        console.warn("警告: 图标文件缺失，可能影响应用显示");
      }
    });

    console.log("==== 开始创建窗口和托盘 ====");

    try {
      createWindow();
      createTray();
      console.log("窗口和托盘创建成功");
      
      // 初始化重复提醒任务
      setTimeout(() => {
        initializeRecurringReminders();
      }, 3000); // 延迟3秒初始化，等待应用完全启动
    } catch (error) {
      console.error("创建窗口或托盘失败:", error);
    }

    app.on("activate", () => {
      console.log("应用被激活");
      if (BrowserWindow.getAllWindows().length === 0) {
        console.log("没有窗口，重新创建");
        createWindow();
      } else {
        console.log("显示已有窗口");
        mainWindow.show();
      }
    });

    console.log("==== 应用初始化完成 ====");
  })
  .catch((error) => {
    console.error("==== 应用启动失败 ====", error);
  });

// 所有窗口关闭时的处理（已在上面定义）

// IPC 通信处理
// 确保数据目录存在的辅助函数
function ensureDataDirectory() {
  // 在打包后的应用中，使用用户数据目录而不是应用安装目录
  let dataPath;
  try {
    // 检查是否是开发模式
    const isDev = !app.isPackaged;

    if (isDev) {
      // 开发模式：使用项目目录下的 data 文件夹
      dataPath = path.join(__dirname, "data");
      console.log("[主进程] 开发模式 - 数据目录:", dataPath);
    } else {
      // 生产模式：使用用户数据目录
      const userDataPath = app.getPath("userData");
      dataPath = path.join(userDataPath, "data");
      console.log("[主进程] 生产模式 - 用户数据目录:", userDataPath);
      console.log("[主进程] 生产模式 - 数据目录:", dataPath);
    }
  } catch (error) {
    // 如果获取用户数据目录失败，使用默认路径
    console.warn("[主进程] 获取用户数据目录失败，使用默认路径:", error.message);
    dataPath = path.join(__dirname, "data");
  }

  console.log("[主进程] 检查数据目录:", dataPath);

  try {
    // 检查路径是否存在
    const stats = fs.existsSync(dataPath) ? fs.statSync(dataPath) : null;

    if (!stats) {
      console.log("[主进程] 数据目录不存在，开始创建:", dataPath);
      fs.mkdirSync(dataPath, { recursive: true });
      console.log("[主进程] 数据目录创建成功");
    } else if (!stats.isDirectory()) {
      console.log("[主进程] 发现同名文件，非目录，删除后重新创建");
      fs.unlinkSync(dataPath);
      fs.mkdirSync(dataPath, { recursive: true });
      console.log("[主进程] 数据目录重新创建成功");
    } else {
      console.log("[主进程] 数据目录已存在且有效");
    }

    // 验证目录权限
    fs.accessSync(dataPath, fs.constants.R_OK | fs.constants.W_OK);
    console.log("[主进程] 数据目录权限验证通过");

    return dataPath;
  } catch (error) {
    console.error("[主进程] 数据目录处理失败:", error);
    throw new Error(`数据目录创建或验证失败: ${error.message}`);
  }
}

// 初始化数据文件的辅助函数
function initializeDataFiles() {
  try {
    console.log("[主进程] ===== 开始初始化数据文件 =====");

    const dataPath = ensureDataDirectory();

    // 初始化 memos.json
    const memosPath = path.join(dataPath, "memos.json");
    if (!fs.existsSync(memosPath)) {
      console.log("[主进程] 创建初始备忘录数据文件:", memosPath);
      const initialMemos = [];
      fs.writeFileSync(
        memosPath,
        JSON.stringify(initialMemos, null, 2),
        "utf8"
      );
      console.log("[主进程] 备忘录数据文件创建成功");
    } else {
      // 验证现有文件是否有效
      try {
        const data = fs.readFileSync(memosPath, "utf8");
        const parsed = JSON.parse(data);
        if (!Array.isArray(parsed)) {
          console.log("[主进程] 备忘录数据文件格式无效，重新初始化");
          fs.writeFileSync(memosPath, JSON.stringify([], null, 2), "utf8");
        } else {
          console.log(
            "[主进程] 备忘录数据文件已存在且有效，数量:",
            parsed.length
          );
        }
      } catch (error) {
        console.log("[主进程] 备忘录数据文件损坏，重新初始化:", error.message);
        fs.writeFileSync(memosPath, JSON.stringify([], null, 2), "utf8");
      }
    }

    // 初始化 settings.json
    const settingsPath = path.join(dataPath, "settings.json");
    if (!fs.existsSync(settingsPath)) {
      console.log("[主进程] 创建初始设置数据文件:", settingsPath);
      const initialSettings = {
        theme: "light",
        fontSize: "medium",
        notifications: true,
        autoStart: false,
        minimizeToTray: true,
        language: "zh-CN",
        created: new Date().toISOString(),
        version: "1.0.0",
      };
      fs.writeFileSync(
        settingsPath,
        JSON.stringify(initialSettings, null, 2),
        "utf8"
      );
      console.log("[主进程] 设置数据文件创建成功");
    } else {
      // 验证现有文件是否有效
      try {
        const data = fs.readFileSync(settingsPath, "utf8");
        const parsed = JSON.parse(data);
        if (!parsed || typeof parsed !== "object") {
          console.log("[主进程] 设置数据文件格式无效，重新初始化");
          const defaultSettings = {
            theme: "light",
            fontSize: "medium",
            notifications: true,
            autoStart: false,
            minimizeToTray: true,
            language: "zh-CN",
            updated: new Date().toISOString(),
            version: "1.0.0",
          };
          fs.writeFileSync(
            settingsPath,
            JSON.stringify(defaultSettings, null, 2),
            "utf8"
          );
        } else {
          console.log("[主进程] 设置数据文件已存在且有效");
          // 确保必要的字段存在
          const requiredFields = ["theme", "fontSize", "notifications"];
          let needsUpdate = false;

          requiredFields.forEach((field) => {
            if (!(field in parsed)) {
              console.log(`[主进程] 设置文件缺少字段: ${field}，添加默认值`);
              switch (field) {
                case "theme":
                  parsed.theme = "light";
                  break;
                case "fontSize":
                  parsed.fontSize = "medium";
                  break;
                case "notifications":
                  parsed.notifications = true;
                  break;
              }
              needsUpdate = true;
            }
          });

          if (needsUpdate) {
            parsed.updated = new Date().toISOString();
            fs.writeFileSync(
              settingsPath,
              JSON.stringify(parsed, null, 2),
              "utf8"
            );
            console.log("[主进程] 设置文件已更新缺失字段");
          }
        }
      } catch (error) {
        console.log("[主进程] 设置数据文件损坏，重新初始化:", error.message);
        const defaultSettings = {
          theme: "light",
          fontSize: "medium",
          notifications: true,
          autoStart: false,
          minimizeToTray: true,
          language: "zh-CN",
          created: new Date().toISOString(),
          version: "1.0.0",
        };
        fs.writeFileSync(
          settingsPath,
          JSON.stringify(defaultSettings, null, 2),
          "utf8"
        );
      }
    }

    console.log("[主进程] ===== 数据文件初始化完成 =====");
    return true;
  } catch (error) {
    console.error("[主进程] ===== 数据文件初始化失败 =====", error);
    return false;
  }
}

// 初始化重复提醒任务
function initializeRecurringReminders() {
  try {
    console.log('[主进程] ===== 初始化重复提醒任务 =====');
    
    // 获取数据文件
    const dataPath = ensureDataDirectory();
    const filePath = path.join(dataPath, "memos.json");
    
    console.log('[主进程] 数据文件路径:', filePath);
    console.log('[主进程] 文件是否存在:', fs.existsSync(filePath));
    
    if (!fs.existsSync(filePath)) {
      console.log('[主进程] 数据文件不存在，跳过初始化');
      return;
    }
    
    // 读取备忘录数据
    const data = fs.readFileSync(filePath, 'utf8');
    const memos = JSON.parse(data);
    
    console.log('[主进程] 总备忘录数量:', memos.length);
    
    // 筛选出需要重复提醒的备忘录
    const recurringMemos = memos.filter(memo => 
      memo.isRecurring && 
      memo.reminderTime && 
      memo.recurringPattern && 
      !memo.completed
    );
    
    console.log('[主进程] 未完成的重复提醒数量:', recurringMemos.length);
    
    // 为每个重复提醒创建任务
    recurringMemos.forEach((memo, index) => {
      console.log(`[主进程] 初始化重复提醒 ${index + 1}:`);
      console.log('  ID:', memo.id);
      console.log('  标题:', memo.title);
      console.log('  提醒时间:', memo.reminderTime);
      console.log('  重复模式:', memo.recurringPattern);
      
      // 检查提醒时间是否有效
      const reminderDate = new Date(memo.reminderTime);
      const now = new Date();
      
      console.log('  提醒时间是否有效:', reminderDate > now);
      
      // 设置重复提醒
      const reminderConfig = {
        id: memo.id,
        title: memo.title,
        content: memo.content,
        reminderTime: memo.reminderTime,
        isRecurring: memo.isRecurring,
        recurringPattern: memo.recurringPattern
      };
      
      // 调用设置提醒的函数
      console.log(`[主进程] 为备忘录 "${memo.title}" 设置重复提醒...`);
      
      // 验证 cron 表达式
      if (!cron.validate(memo.recurringPattern)) {
        console.error(`[主进程] 无效的 cron 表达式: ${memo.recurringPattern}`);
        return;
      }
      
      // 计算并设置下一次提醒时间
      const nextReminderTime = getNextCronExecution(memo.recurringPattern);
      if (nextReminderTime) {
        console.log('  下一次提醒时间:', nextReminderTime.toISOString());
        updateNextReminderTime(memo.id, memo.recurringPattern);
      }
      
      // 创建重复提醒任务
      const task = cron.schedule(
        memo.recurringPattern,
        async () => {
          try {
            console.log(`[主进程] ===== 执行初始化的重复提醒 =====`);
            console.log(`[主进程] 检查时间: ${new Date().toISOString()}`);
            console.log(`[主进程] 提醒ID: ${memo.id}`);
            
            // 重新检查备忘录状态
            const currentDataPath = ensureDataDirectory();
            const currentFilePath = path.join(currentDataPath, "memos.json");
            
            if (fs.existsSync(currentFilePath)) {
              const currentData = fs.readFileSync(currentFilePath, "utf8");
              const currentMemos = JSON.parse(currentData);
              const currentMemo = currentMemos.find(m => m.id === memo.id);
              
              if (currentMemo && !currentMemo.completed) {
                console.log(`[主进程] 发送重复提醒通知: ${memo.title}`);
                const notificationResult = showNotification(memo.title, memo.content || '备忘录提醒', memo.id);
                console.log(`[主进程] 通知发送结果: ${notificationResult}`);
                // 更新下一次提醒时间
                updateNextReminderTime(memo.id, memo.recurringPattern);
              } else if (currentMemo && currentMemo.completed) {
                console.log(`[主进程] 备忘录已完成，停止重复提醒: ${memo.id}`);
                if (reminderTasks.has(memo.id)) {
                  const taskToStop = reminderTasks.get(memo.id);
                  if (taskToStop.stop) {
                    taskToStop.stop();
                  }
                  reminderTasks.delete(memo.id);
                }
              } else {
                console.log(`[主进程] 备忘录不存在: ${memo.id}`);
              }
            }
          } catch (error) {
            console.error(`[主进程] 执行重复提醒时出错: ${memo.id}`, error);
          }
        },
        { scheduled: false }
      );
      
      // 启动任务
      task.start();
      reminderTasks.set(memo.id, task);
      
      console.log(`[主进程] 重复提醒任务已设置: ${memo.title}`);
    });
    
    console.log(`[主进程] 初始化完成，当前活动提醒任务数量: ${reminderTasks.size}`);
    console.log('[主进程] ===== 重复提醒初始化完成 =====');
  } catch (error) {
    console.error('[主进程] 初始化重复提醒任务失败:', error);
  }
}

// 创建测试重复提醒
ipcMain.handle("create-test-recurring-reminder", async (event, data) => {
  try {
    console.log('[主进程] 创建测试重复提醒')
    
    const testReminder = {
      id: 'test-reminder-' + Date.now(),
      title: data?.title || '测试重复提醒',
      content: data?.content || '这是一个测试的重复提醒，默认每5分钟提醒一次。',
      reminderTime: new Date(Date.now() + 60000).toISOString(), // 1分钟后开始
      isRecurring: true,
      recurringPattern: '*/5 * * * *' // 每5分钟
    };
    
    console.log('[主进程] 测试提醒配置:', JSON.stringify(testReminder, null, 2))
    
    // 设置提醒
    const result = await ipcMain.handleOnce('set-reminder', null, testReminder);
    
    if (result.success) {
      console.log('[主进程] 测试重复提醒创建成功')
      
      // 保存测试备忘录到数据文件
      const dataPath = ensureDataDirectory();
      const filePath = path.join(dataPath, "memos.json");
      
      let memos = [];
      if (fs.existsSync(filePath)) {
        const data = fs.readFileSync(filePath, "utf8");
        memos = JSON.parse(data);
      }
      
      // 添加测试备忘录
      const testMemo = {
        id: testReminder.id,
        title: testReminder.title,
        content: testReminder.content,
        priority: 'medium',
        category: 'other',
        completed: false,
        reminderTime: testReminder.reminderTime,
        isRecurring: testReminder.isRecurring,
        recurringPattern: testReminder.recurringPattern,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      memos.push(testMemo);
      fs.writeFileSync(filePath, JSON.stringify(memos, null, 2));
      
      console.log('[主进程] 测试备忘录已保存')
      
      return {
        success: true,
        message: '测试重复提醒创建成功，将在1分钟后开始每5分钟提醒一次',
        reminderId: testReminder.id
      };
    } else {
      return { success: false, error: '测试提醒设置失败' };
    }
  } catch (error) {
    console.error('[主进程] 创建测试重复提醒失败:', error)
    return { success: false, error: error.message };
  }
});

// 测试通知功能
ipcMain.handle("test-notification", async (event, data) => {
  try {
    console.log("[主进程] 收到测试通知请求:", data);

    const title = data?.title || "测试通知";
    const body =
      data?.body || "这是一个测试通知，用于验证通知功能是否正常工作。";
    const memoId = data?.memoId || null;

    const result = showNotification(title, body, memoId);

    if (result) {
      console.log("[主进程] 测试通知发送成功");
      return { success: true, message: "通知发送成功" };
    } else {
      console.log("[主进程] 测试通知发送失败");
      return { success: false, message: "通知发送失败" };
    }
  } catch (error) {
    console.error("[主进程] 测试通知异常:", error);
    return { success: false, error: error.message };
  }
});

// 保存备忘录数据
ipcMain.handle("save-memos", async (event, memos) => {
  try {
    console.log("[主进程] ===== 开始保存备忘录数据 =====");
    console.log("[主进程] 输入数据类型:", typeof memos);
    console.log("[主进程] 输入数据是否为数组:", Array.isArray(memos));
    console.log(
      "[主进程] 数据数量:",
      Array.isArray(memos) ? memos.length : "invalid"
    );

    // 数据类型检查和转换
    if (!Array.isArray(memos)) {
      console.warn("[主进程] 输入数据不是数组，转换为空数组");
      memos = [];
    }

    // 确保数据目录存在
    const dataPath = ensureDataDirectory();
    const filePath = path.join(dataPath, "memos.json");

    console.log("[主进程] 目标文件路径:", filePath);

    // 数据序列化测试
    let jsonString;
    try {
      jsonString = JSON.stringify(memos, null, 2);
      console.log("[主进程] 数据序列化成功，字符串长度:", jsonString.length);
    } catch (jsonError) {
      console.error("[主进程] 数据序列化失败:", jsonError);
      throw new Error(`数据序列化失败: ${jsonError.message}`);
    }

    // 备份现有数据
    if (fs.existsSync(filePath)) {
      try {
        const backupPath = path.join(
          dataPath,
          `memos.json.backup.${Date.now()}`
        );
        fs.copyFileSync(filePath, backupPath);
        console.log("[主进程] 已备份原数据到:", backupPath);

        // 清理旧备份文件（保留最近5个）
        const backupFiles = fs
          .readdirSync(dataPath)
          .filter((file) => file.startsWith("memos.json.backup."))
          .sort((a, b) => {
            const aTime = parseInt(a.split(".").pop());
            const bTime = parseInt(b.split(".").pop());
            return bTime - aTime; // 降序排列
          });

        if (backupFiles.length > 5) {
          for (let i = 5; i < backupFiles.length; i++) {
            const oldBackupPath = path.join(dataPath, backupFiles[i]);
            fs.unlinkSync(oldBackupPath);
            console.log("[主进程] 清理旧备份文件:", backupFiles[i]);
          }
        }
      } catch (backupError) {
        console.warn("[主进程] 备份失败，但继续保存:", backupError.message);
      }
    }

    // 写入数据
    try {
      fs.writeFileSync(filePath, jsonString, "utf8");
      console.log("[主进程] 数据写入文件成功");
    } catch (writeError) {
      console.error("[主进程] 文件写入失败:", writeError);
      throw new Error(`文件写入失败: ${writeError.message}`);
    }

    // 验证保存结果
    try {
      const verifyData = fs.readFileSync(filePath, "utf8");
      const verifyMemos = JSON.parse(verifyData);
      console.log("[主进程] 验证保存结果成功");
      console.log("[主进程] 验证数据数量:", verifyMemos.length);

      if (verifyMemos.length !== memos.length) {
        throw new Error(
          `数据验证失败: 期望${memos.length}条，实际${verifyMemos.length}条`
        );
      }
    } catch (verifyError) {
      console.error("[主进程] 数据验证失败:", verifyError);
      throw new Error(`数据验证失败: ${verifyError.message}`);
    }

    console.log("[主进程] ===== 备忘录数据保存完成 =====");
    return { success: true };
  } catch (error) {
    console.error("[主进程] ===== 保存备忘录失败 =====", error);
    console.error("[主进程] 错误堆栈:", error.stack);
    return { success: false, error: error.message, stack: error.stack };
  }
});

// 加载备忘录数据
ipcMain.handle("load-memos", async () => {
  try {
    console.log("[主进程] ===== 开始加载备忘录数据 =====");

    // 确保数据目录存在
    const dataPath = ensureDataDirectory();
    const filePath = path.join(dataPath, "memos.json");

    console.log("[主进程] 数据文件路径:", filePath);
    console.log("[主进程] 文件是否存在:", fs.existsSync(filePath));

    if (!fs.existsSync(filePath)) {
      console.log("[主进程] 数据文件不存在，返回空数组");
      return [];
    }

    // 检查文件是否为目录（避免 ENOTDIR 错误）
    const stats = fs.statSync(filePath);
    if (stats.isDirectory()) {
      console.error("[主进程] 发现目标路径是目录而非文件:", filePath);
      throw new Error("数据文件路径指向了一个目录");
    }

    console.log("[主进程] 文件存在且有效，开始读取");
    console.log("[主进程] 文件大小:", stats.size, "字节");

    let data;
    try {
      data = fs.readFileSync(filePath, "utf8");
      console.log("[主进程] 文件读取成功，内容长度:", data.length);
    } catch (readError) {
      console.error("[主进程] 文件读取失败:", readError);
      throw new Error(`文件读取失败: ${readError.message}`);
    }

    // 检查文件是否为空
    if (!data || data.trim() === "") {
      console.log("[主进程] 数据文件为空，返回空数组");
      return [];
    }

    let parsedData;
    try {
      parsedData = JSON.parse(data);
      console.log("[主进程] JSON 解析成功");
    } catch (parseError) {
      console.error("[主进程] JSON 解析失败:", parseError);
      console.error("[主进程] 文件内容预览:", data.substring(0, 200));

      // 尝试从备份恢复
      const backupFiles = fs
        .readdirSync(dataPath)
        .filter((file) => file.startsWith("memos.json.backup."))
        .sort((a, b) => {
          const aTime = parseInt(a.split(".").pop());
          const bTime = parseInt(b.split(".").pop());
          return bTime - aTime;
        });

      if (backupFiles.length > 0) {
        console.log("[主进程] 尝试从最新备份恢复:", backupFiles[0]);
        try {
          const backupPath = path.join(dataPath, backupFiles[0]);
          const backupData = fs.readFileSync(backupPath, "utf8");
          parsedData = JSON.parse(backupData);
          console.log("[主进程] 从备份恢复成功");
        } catch (backupError) {
          console.error("[主进程] 备份恢复也失败:", backupError);
          return [];
        }
      } else {
        console.log("[主进程] 没有可用的备份文件，返回空数组");
        return [];
      }
    }

    // 数据类型检查和修复
    if (!Array.isArray(parsedData)) {
      console.warn("[主进程] 数据不是数组格式，类型:", typeof parsedData);
      if (parsedData && typeof parsedData === "object") {
        // 如果是对象，尝试转换为数组
        if (parsedData.memos && Array.isArray(parsedData.memos)) {
          console.log("[主进程] 检测到嵌套的 memos 数组，提取数据");
          parsedData = parsedData.memos;
        } else {
          console.log("[主进程] 无法转换为数组，返回空数组");
          return [];
        }
      } else {
        console.log("[主进程] 数据类型无效，返回空数组");
        return [];
      }
    }

    console.log("[主进程] 数据加载成功，数量:", parsedData.length);

    // 数据一致性检查
    if (parsedData.length > 0) {
      console.log("[主进程] 数据列表预览:");
      parsedData.slice(0, 3).forEach((memo, index) => {
        if (memo && typeof memo === "object") {
          console.log(
            `  ${index + 1}. ${memo.title || "无标题"} - 完成: ${
              memo.completed
            }`
          );
        } else {
          console.log(`  ${index + 1}. 无效数据项:`, typeof memo);
        }
      });
      if (parsedData.length > 3) {
        console.log(`  ... 还有 ${parsedData.length - 3} 条数据`);
      }
    }

    console.log("[主进程] ===== 备忘录数据加载完成 =====");
    return parsedData;
  } catch (error) {
    console.error("[主进程] ===== 加载备忘录失败 =====", error);
    console.error("[主进程] 错误堆栈:", error.stack);
    return [];
  }
});

// 设置提醒
ipcMain.handle("set-reminder", async (event, reminder) => {
  try {
    const { id, title, content, reminderTime, isRecurring, recurringPattern } =
      reminder;

    console.log(`[主进程] ===== 设置提醒开始 =====`);
    console.log(`[主进程] 提醒ID: ${id}`);
    console.log(`[主进程] 标题: ${title}`);
    console.log(`[主进程] 提醒时间: ${reminderTime}`);
    console.log(`[主进程] 是否重复: ${isRecurring}`);
    console.log(`[主进程] 重复模式: ${recurringPattern}`);

    // 取消之前的提醒任务
    if (reminderTasks.has(id)) {
      console.log(`[主进程] 取消已存在的提醒任务: ${id}`);
      const existingTask = reminderTasks.get(id);
      if (existingTask.stop) {
        existingTask.stop();
      }
      if (existingTask.destroy) {
        existingTask.destroy();
      }
      reminderTasks.delete(id);
    }

    // 创建新的提醒任务
    if (reminderTime) {
      const reminderDate = new Date(reminderTime);
      const now = new Date();
      
      console.log(`[主进程] 当前时间: ${now.toISOString()}`);
      console.log(`[主进程] 提醒时间: ${reminderDate.toISOString()}`);
      console.log(`[主进程] 时间差(分钟): ${Math.round((reminderDate - now) / (1000 * 60))}`);

      // 对于重复提醒，即使提醒时间是过去时间也要设置，因为它会按 cron 模式执行
      if (isRecurring && recurringPattern) {
        // 验证 cron 表达式
        if (!cron.validate(recurringPattern)) {
          console.error(`[主进程] 无效的 cron 表达式: ${recurringPattern}`);
          return { success: false, error: '无效的重复模式' };
        }
        
        // 循环提醒 - 立即开始按 cron 模式执行
        console.log(`[主进程] 设置循环提醒 ID:${id}, 模式:${recurringPattern}`);
        console.log(`[主进程] 重复提醒会立即开始按设定频率执行`);
        
        // 计算并设置下一次提醒时间
        const nextReminderTime = getNextCronExecution(recurringPattern);
        if (nextReminderTime) {
          console.log(`[主进程] 下一次提醒时间: ${nextReminderTime.toISOString()}`);
          updateNextReminderTime(id, recurringPattern);
        }
        
        const task = cron.schedule(
          recurringPattern,
          async () => {
            // 重新加载备忘录数据检查完成状态
            try {
              console.log(`[主进程] ===== 执行循环提醒检查 =====`);
              console.log(`[主进程] 检查时间: ${new Date().toISOString()}`);
              console.log(`[主进程] 提醒ID: ${id}`);
              
              // 使用新的数据目录逻辑
              const dataPath = ensureDataDirectory();
              const filePath = path.join(dataPath, "memos.json");
              console.log(`[主进程] 数据文件路径: ${filePath}`);
              console.log(`[主进程] 文件是否存在: ${fs.existsSync(filePath)}`);
              
              if (fs.existsSync(filePath)) {
                const data = fs.readFileSync(filePath, "utf8");
                const memos = JSON.parse(data);
                const memo = memos.find((m) => m.id === id);
                
                console.log(`[主进程] 总备忘录数量: ${memos.length}`);
                console.log(`[主进程] 找到目标备忘录: ${memo ? '是' : '否'}`);
                
                if (memo) {
                  console.log(`[主进程] 备忘录标题: ${memo.title}`);
                  console.log(`[主进程] 完成状态: ${memo.completed}`);
                  console.log(`[主进程] 是否重复提醒: ${memo.isRecurring}`);
                }

                // 只有未完成的备忘录才继续提醒
                if (memo && !memo.completed) {
                  console.log(`[主进程] 条件满足，发送提醒通知: ${title}`);
                  const notificationResult = showNotification(title, content, id);
                  console.log(`[主进程] 通知发送结果: ${notificationResult}`);
                  
                  if (notificationResult) {
                    console.log(`[主进程] ✓ 重复提醒成功发送`);
                    // 更新下一次提醒时间
                    updateNextReminderTime(id, recurringPattern);
                  } else {
                    console.log(`[主进程] ✗ 重复提醒发送失败`);
                  }
                } else if (memo && memo.completed) {
                  // 如果已完成，停止重复提醒
                  console.log(`[主进程] 备忘录已完成，停止重复提醒: ${id}`);
                  if (reminderTasks.has(id)) {
                    const taskToStop = reminderTasks.get(id);
                    if (taskToStop.stop) {
                      taskToStop.stop();
                    }
                    reminderTasks.delete(id);
                    console.log(`[主进程] 重复提醒任务已清理`);
                  }
                } else {
                  console.log(`[主进程] 备忘录不存在，继续等待: ${id}`);
                }
              } else {
                console.error(`[主进程] 数据文件不存在: ${filePath}`);
              }
              
              console.log(`[主进程] ===== 循环提醒检查完成 =====`);
            } catch (error) {
              console.error(`[主进程] 检查备忘录状态失败: ${id}`, error);
            }
          },
          {
            scheduled: true // 立即启动
          }
        );

        console.log(`[主进程] 循环提醒任务已启动`);
        reminderTasks.set(id, task);
        
        console.log(`[主进程] 当前活动提醒任务数量: ${reminderTasks.size}`);
        console.log(`[主进程] 循环提醒设置完成`);
      } else if (reminderDate > now) {
        // 一次性提醒 - 只有未来时间才设置
        console.log(`[主进程] 设置一次性提醒`);
        const delay = reminderDate.getTime() - now.getTime();
        console.log(`[主进程] 延迟时间(毫秒): ${delay}`);
        
        const timeoutId = setTimeout(() => {
          console.log(`[主进程] 执行一次性提醒: ${title}`);
          showNotification(title, content, id);
          reminderTasks.delete(id);
        }, delay);

        reminderTasks.set(id, {
          stop: () => {
            console.log(`[主进程] 清理一次性提醒: ${id}`);
            clearTimeout(timeoutId);
          },
          destroy: () => {
            console.log(`[主进程] 销毁一次性提醒: ${id}`);
            clearTimeout(timeoutId);
          }
        });
      } else {
        console.log(`[主进程] 一次性提醒时间已过期，跳过设置`);
      }
    } else {
      console.log(`[主进程] 没有设置提醒时间`);
    }

    console.log(`[主进程] ===== 设置提醒完成 =====`);
    return { success: true };
  } catch (error) {
    console.error("[主进程] 设置提醒失败:", error);
    return { success: false, error: error.message };
  }
});

// 取消提醒
ipcMain.handle("cancel-reminder", async (event, id) => {
  try {
    console.log(`[主进程] 取消提醒: ${id}`);
    if (reminderTasks.has(id)) {
      const task = reminderTasks.get(id);
      if (task.stop) {
        task.stop();
      }
      if (task.destroy) {
        task.destroy();
      }
      reminderTasks.delete(id);
      console.log(`[主进程] 提醒任务已取消: ${id}`);
    } else {
      console.log(`[主进程] 未找到提醒任务: ${id}`);
    }
    return { success: true };
  } catch (error) {
    console.error("取消提醒失败:", error);
    return { success: false, error: error.message };
  }
});

// 显示通知
function showNotification(title, body, memoId = null) {
  console.log("[主进程] ===== 开始显示系统通知 =====");
  console.log("[主进程] 通知标题:", title);
  console.log("[主进程] 通知内容:", body);
  console.log("[主进程] 备忘录ID:", memoId);

  // 检查通知支持
  console.log("[主进程] 系统是否支持通知:", Notification.isSupported());

  if (!Notification.isSupported()) {
    console.error("[主进程] 系统不支持通知功能");
    return false;
  }

  try {
    // 获取适当的图标路径
    let iconPath;
    const isDev = !app.isPackaged;

    if (isDev) {
      // 开发模式：使用相对路径
      iconPath = path.join(__dirname, "assets/icon.ico");
    } else {
      // 生产模式：使用 nativeImage 或者不设置图标
      try {
        iconPath = path.join(
          process.resourcesPath,
          "app.asar.unpacked",
          "assets",
          "icon.ico"
        );
        if (!fs.existsSync(iconPath)) {
          // 如果图标不存在，尝试其他路径
          iconPath = path.join(__dirname, "assets/icon.ico");
          if (!fs.existsSync(iconPath)) {
            console.warn("[主进程] 找不到通知图标，使用默认图标");
            iconPath = null; // 使用默认系统图标
          }
        }
      } catch (error) {
        console.warn("[主进程] 获取图标路径失败:", error.message);
        iconPath = null;
      }
    }

    console.log("[主进程] 通知图标路径:", iconPath);

    // 创建通知配置
    const notificationConfig = {
      title: title || "备忘录提醒",
      body: body || "您有一个备忘录提醒",
      sound: true,
      urgency: "normal",
      timeoutType: "default",
    };

    // 只有在图标存在时才设置图标
    if (iconPath && fs.existsSync(iconPath)) {
      notificationConfig.icon = iconPath;
    }

    // 添加操作按钮（只在有 memoId 时）
    if (memoId) {
      notificationConfig.actions = [
        {
          type: "button",
          text: "查看备忘录",
        },
        {
          type: "button",
          text: "标记完成",
        },
      ];
    }

    console.log(
      "[主进程] 通知配置:",
      JSON.stringify(notificationConfig, null, 2)
    );

    // 创建通知
    const notification = new Notification(notificationConfig);

    console.log("[主进程] 通知对象创建成功");

    // 显示通知
    notification.show();
    console.log("[主进程] 通知已显示");

    // 点击通知时聚焦到主窗口
    notification.on("click", () => {
      console.log("[主进程] 通知被点击");
      if (mainWindow) {
        if (mainWindow.isMinimized()) {
          mainWindow.restore();
        }
        mainWindow.show();
        mainWindow.focus();

        // 如果有memoId，跳转到对应的备忘录
        if (memoId) {
          console.log("[主进程] 发送导航事件:", memoId);
          mainWindow.webContents.send("navigate-to-memo", memoId);
        }
      }
    });

    // 处理通知按钮点击事件
    notification.on("action", async (event, index) => {
      console.log("[主进程] 通知按钮点击:", index, "memoId:", memoId);
      if (index === 1 && memoId) {
        // 标记完成按钮
        try {
          console.log("[主进程] 开始处理标记完成操作, memoId:", memoId);

          // 使用新的数据目录逻辑
          const dataPath = ensureDataDirectory();
          const filePath = path.join(dataPath, "memos.json");
          console.log("[主进程] 数据文件路径:", filePath);

          if (fs.existsSync(filePath)) {
            console.log("[主进程] 数据文件存在，开始读取");
            const data = fs.readFileSync(filePath, "utf8");
            const memos = JSON.parse(data);
            console.log("[主进程] 当前数据中共有", memos.length, "条备忘录");

            const memoIndex = memos.findIndex((m) => m.id === memoId);
            console.log("[主进程] 找到备忘录索引:", memoIndex);

            if (memoIndex !== -1) {
              console.log(
                "[主进程] 找到备忘录，原始状态:",
                memos[memoIndex].completed
              );
              // 标记为已完成
              memos[memoIndex].completed = true;
              memos[memoIndex].updatedAt = new Date().toISOString();
              console.log("[主进程] 更新后的状态:", memos[memoIndex].completed);

              // 保存数据
              console.log("[主进程] 开始保存数据到文件...");
              fs.writeFileSync(filePath, JSON.stringify(memos, null, 2));
              console.log("[主进程] 数据保存成功");

              // 验证保存结果
              const verifyData = fs.readFileSync(filePath, "utf8");
              const verifyMemos = JSON.parse(verifyData);
              const verifyMemo = verifyMemos.find((m) => m.id === memoId);
              console.log(
                "[主进程] 验证保存结果 - 备忘录状态:",
                verifyMemo ? verifyMemo.completed : "未找到"
              );

              // 取消该备忘录的重复提醒
              if (reminderTasks.has(memoId)) {
                console.log("[主进程] 取消重复提醒任务");
                reminderTasks.get(memoId).destroy();
                reminderTasks.delete(memoId);
              }

              // 通知渲染进程更新数据 - 但不要让它重新加载数据
              if (mainWindow) {
                console.log("[主进程] 发送更新事件给渲染进程");
                // 发送一个不同的事件，避免重新加载
                mainWindow.webContents.send(
                  "memo-completed-from-notification",
                  memoId
                );
              }

              console.log("[主进程] 标记完成操作完成");
            } else {
              console.log("[主进程] 未找到指定的备忘录");
            }
          } else {
            console.log("[主进程] 数据文件不存在");
          }
        } catch (error) {
          console.error("[主进程] 标记完成失败:", error);
        }
      }
    });

    // 错误处理
    notification.on("failed", (error) => {
      console.error("[主进程] 通知发送失败:", error);
    });

    notification.on("close", () => {
      console.log("[主进程] 通知已关闭");
    });

    console.log("[主进程] ===== 系统通知设置完成 =====");
    return true;
  } catch (error) {
    console.error("[主进程] ===== 显示通知失败 =====", error);
    return false;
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
    console.log("[主进程] 开始保存设置数据");

    // 确保数据目录存在
    const dataPath = ensureDataDirectory();
    const filePath = path.join(dataPath, "settings.json");

    console.log("[主进程] 设置文件路径:", filePath);

    // 数据验证
    if (!settings || typeof settings !== "object") {
      throw new Error("设置数据格式无效");
    }

    const jsonString = JSON.stringify(settings, null, 2);
    fs.writeFileSync(filePath, jsonString, "utf8");

    console.log("[主进程] 设置数据保存成功");
    return { success: true };
  } catch (error) {
    console.error("[主进程] 保存设置失败:", error);
    return { success: false, error: error.message };
  }
});

// 加载设置
ipcMain.handle("load-settings", async () => {
  try {
    console.log("[主进程] 开始加载设置数据");

    // 确保数据目录存在
    const dataPath = ensureDataDirectory();
    const filePath = path.join(dataPath, "settings.json");

    console.log("[主进程] 设置文件路径:", filePath);

    if (!fs.existsSync(filePath)) {
      console.log("[主进程] 设置文件不存在，返回 null");
      return null;
    }

    // 检查是否为文件
    const stats = fs.statSync(filePath);
    if (stats.isDirectory()) {
      console.error("[主进程] 设置路径是目录而非文件");
      throw new Error("设置文件路径指向了一个目录");
    }

    const data = fs.readFileSync(filePath, "utf8");
    if (!data || data.trim() === "") {
      console.log("[主进程] 设置文件为空");
      return null;
    }

    const parsedData = JSON.parse(data);
    console.log("[主进程] 设置数据加载成功");
    return parsedData;
  } catch (error) {
    console.error("[主进程] 加载设置失败:", error);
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
