<template>
  <div class="settings-page">
    <!-- 通知设置 -->
    <div class="settings-section">
      <h3><i class="fas fa-bell"></i> 通知设置</h3>
      <div class="setting-item">
        <label class="switch-label">
          <input 
            type="checkbox" 
            v-model="settings.enableNotifications"
            @change="updateSettings"> 
          <span class="switch-slider"></span>
          启用桌面通知
        </label>
        <p class="setting-description">允许应用发送桌面通知提醒</p>
      </div>
      
      <div class="setting-item">
        <label class="switch-label">
          <input 
            type="checkbox" 
            v-model="settings.enableSound"
            @change="updateSettings"> 
          <span class="switch-slider"></span>
          启用提醒声音
        </label>
        <p class="setting-description">提醒时播放声音</p>
      </div>

      <div class="setting-item">
        <label class="switch-label">
          <input 
            type="checkbox" 
            v-model="settings.enableBadge"
            @change="updateSettings"> 
          <span class="switch-slider"></span>
          显示提醒徽章
        </label>
        <p class="setting-description">在应用图标上显示未读提醒数量</p>
      </div>
    </div>

    <!-- 主题设置 -->
    <div class="settings-section">
      <h3><i class="fas fa-palette"></i> 主题设置</h3>
      <div class="setting-item">
        <label for="theme-select">选择主题：</label>
        <select 
          id="theme-select" 
          v-model="settings.theme"
          @change="updateSettings">
          <option value="light">浅色主题</option>
          <option value="dark">深色主题</option>
          <option value="auto">跟随系统</option>
        </select>
        <p class="setting-description">选择应用的显示主题</p>
      </div>

      <div class="setting-item">
        <label for="font-size-select">字体大小：</label>
        <select 
          id="font-size-select" 
          v-model="settings.fontSize"
          @change="updateSettings">
          <option value="small">小</option>
          <option value="medium">中</option>
          <option value="large">大</option>
        </select>
        <p class="setting-description">调整应用中文字的大小</p>
      </div>
    </div>

    <!-- 语言设置 -->
    <div class="settings-section">
      <h3><i class="fas fa-language"></i> 语言设置</h3>
      <div class="setting-item">
        <label for="language-select">选择语言：</label>
        <select 
          id="language-select" 
          v-model="settings.language"
          @change="updateSettings">
          <option value="zh-CN">简体中文</option>
          <option value="en-US">English</option>
        </select>
        <p class="setting-description">选择应用界面语言</p>
      </div>
    </div>

    <!-- 自动启动设置 -->
    <div class="settings-section">
      <h3><i class="fas fa-rocket"></i> 启动设置</h3>
      <div class="setting-item">
        <label class="switch-label">
          <input 
            type="checkbox" 
            v-model="settings.autoStart"
            @change="updateSettings"> 
          <span class="switch-slider"></span>
          开机自动启动
        </label>
        <p class="setting-description">系统启动时自动运行应用</p>
      </div>
      
      <div class="setting-item">
        <label class="switch-label">
          <input 
            type="checkbox" 
            v-model="settings.minimizeToTray"
            @change="updateSettings"> 
          <span class="switch-slider"></span>
          最小化到系统托盘
        </label>
        <p class="setting-description">关闭窗口时最小化到系统托盘而不退出</p>
      </div>
    </div>

    <!-- 数据管理 -->
    <div class="settings-section">
      <h3><i class="fas fa-database"></i> 数据管理</h3>
      
      <div class="setting-item">
        <div class="data-stats">
          <div class="stat-item">
            <span class="stat-label">备忘录数量</span>
            <span class="stat-value">{{ memoCount }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">提醒数量</span>
            <span class="stat-value">{{ reminderCount }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">数据大小</span>
            <span class="stat-value">{{ dataSize }}</span>
          </div>
        </div>
      </div>

      <div class="setting-item">
        <div class="data-actions">
          <button class="btn btn-secondary" @click="exportData">
            <i class="fas fa-download"></i> 导出数据
          </button>
          <button class="btn btn-secondary" @click="importData">
            <i class="fas fa-upload"></i> 导入数据
          </button>
        </div>
        <p class="setting-description">备份或恢复您的备忘录数据</p>
      </div>
      
      <div class="setting-item">
        <button class="btn btn-danger" @click="clearAllDataWithConfirm">
          <i class="fas fa-trash"></i> 清空所有数据
        </button>
        <p class="setting-description">⚠️ 此操作将删除所有备忘录和提醒，请谨慎操作</p>
      </div>
    </div>

    <!-- 关于应用 -->
    <div class="settings-section">
      <h3><i class="fas fa-info-circle"></i> 关于应用</h3>
      <div class="about-info">
        <div class="app-logo">
          <i class="fas fa-sticky-note"></i>
        </div>
        <div class="app-details">
          <h4>备忘录助手</h4>
          <p>版本: {{ appVersion }}</p>
          <p>基于 Electron + Vue3 开发</p>
          <p>一个简洁高效的桌面备忘录应用</p>
        </div>
      </div>
      
      <div class="setting-item">
        <div class="about-actions">
          <button class="btn btn-secondary" @click="checkUpdate">
            <i class="fas fa-sync"></i> 检查更新
          </button>
          <button class="btn btn-secondary" @click="openGithub">
            <i class="fab fa-github"></i> 项目主页
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { useAppStore } from '../stores/app'
import { useMemoStore } from '../stores/memo'

const appStore = useAppStore()
const memoStore = useMemoStore()
const showModal = inject('showModal')
const showToast = inject('showToast')

// 设置数据
const settings = ref({
  enableNotifications: true,
  enableSound: true,
  enableBadge: true,
  theme: 'light',
  fontSize: 'medium',
  language: 'zh-CN',
  autoStart: false,
  minimizeToTray: false
})

// 应用版本
const appVersion = ref('1.0.0')

// 统计数据
const memoCount = computed(() => memoStore.memos.length)
const reminderCount = computed(() => 
  memoStore.memos.filter(memo => memo.reminderTime).length
)
const dataSize = computed(() => {
  const dataStr = JSON.stringify(memoStore.memos)
  const bytes = new Blob([dataStr]).size
  return formatBytes(bytes)
})

// 格式化字节大小
const formatBytes = (bytes) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 更新设置
const updateSettings = async () => {
  try {
    appStore.updateSettings(settings.value)
    
    // 应用主题变更
    if (settings.value.theme !== 'auto') {
      document.documentElement.setAttribute('data-theme', settings.value.theme)
    } else {
      // 跟随系统主题
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light')
    }
    
    // 应用字体大小变更
    document.documentElement.setAttribute('data-font-size', settings.value.fontSize)
    
    showToast('设置已保存', 'success')
  } catch (error) {
    console.error('保存设置失败:', error)
    showToast('保存设置失败', 'error')
  }
}

// 导出数据
const exportData = async () => {
  try {
    const data = {
      memos: memoStore.memos,
      settings: settings.value,
      exportTime: new Date().toISOString(),
      version: appVersion.value
    }
    
    const dataStr = JSON.stringify(data, null, 2)
    const blob = new Blob([dataStr], { type: 'application/json' })
    
    if (window.isElectron) {
      // Electron环境下使用文件对话框
      const { ipcRenderer } = window.require('electron')
      const result = await ipcRenderer.invoke('save-file-dialog', {
        defaultPath: `memo-backup-${new Date().toISOString().split('T')[0]}.json`,
        filters: [{ name: 'JSON Files', extensions: ['json'] }]
      })
      
      if (result.filePath) {
        const fs = window.require('fs')
        fs.writeFileSync(result.filePath, dataStr)
        showToast('数据导出成功', 'success')
      }
    } else {
      // 浏览器环境下使用下载
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `memo-backup-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      showToast('数据导出成功', 'success')
    }
  } catch (error) {
    console.error('导出数据失败:', error)
    showToast('导出数据失败', 'error')
  }
}

// 导入数据
const importData = async () => {
  try {
    if (window.isElectron) {
      // Electron环境
      const { ipcRenderer } = window.require('electron')
      const result = await ipcRenderer.invoke('open-file-dialog', {
        filters: [{ name: 'JSON Files', extensions: ['json'] }],
        properties: ['openFile']
      })
      
      if (result.filePaths && result.filePaths.length > 0) {
        const fs = window.require('fs')
        const dataStr = fs.readFileSync(result.filePaths[0], 'utf8')
        await processImportData(dataStr)
      }
    } else {
      // 浏览器环境
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json'
      
      input.onchange = (event) => {
        const file = event.target.files[0]
        if (file) {
          const reader = new FileReader()
          reader.onload = async (e) => {
            await processImportData(e.target.result)
          }
          reader.readAsText(file)
        }
      }
      
      input.click()
    }
  } catch (error) {
    console.error('导入数据失败:', error)
    showToast('导入数据失败', 'error')
  }
}

// 处理导入数据
const processImportData = async (dataStr) => {
  try {
    const data = JSON.parse(dataStr)
    
    if (data.memos && Array.isArray(data.memos)) {
      showModal(
        '导入数据确认',
        `将导入 ${data.memos.length} 条备忘录，这将覆盖现有数据。确定继续吗？`,
        async () => {
          // 清空现有数据并导入新数据
          memoStore.memos.splice(0)
          memoStore.memos.push(...data.memos)
          await memoStore.saveMemos()
          
          // 导入设置
          if (data.settings) {
            settings.value = { ...settings.value, ...data.settings }
            await updateSettings()
          }
          
          showToast(`成功导入 ${data.memos.length} 条备忘录`, 'success')
        }
      )
    } else {
      showToast('无效的备份文件格式', 'error')
    }
  } catch (error) {
    showToast('备份文件解析失败', 'error')
  }
}

// 清空所有数据（带确认）
const clearAllDataWithConfirm = () => {
  showModal(
    '清空所有数据',
    '此操作将删除所有备忘录和提醒，且无法恢复。确定要继续吗？',
    async () => {
      try {
        memoStore.memos.splice(0)
        await memoStore.saveMemos()
        showToast('所有数据已清空', 'success')
      } catch (error) {
        showToast('清空数据失败', 'error')
      }
    }
  )
}

// 检查更新
const checkUpdate = () => {
  showToast('当前已是最新版本', 'info')
}

// 打开GitHub
const openGithub = () => {
  if (window.isElectron) {
    const { shell } = window.require('electron')
    shell.openExternal('https://github.com')
  } else {
    window.open('https://github.com', '_blank')
  }
}

// 加载设置
const loadSettings = async () => {
  try {
    const savedSettings = appStore.settings
    if (savedSettings) {
      settings.value = { ...settings.value, ...savedSettings }
    }
  } catch (error) {
    console.error('加载设置失败:', error)
  }
}

// 页面挂载时加载数据
onMounted(() => {
  loadSettings()
  memoStore.loadMemos()
})
</script>

<style scoped>
.settings-page {
  max-width: 800px;
  padding: 0;
}

.settings-section {
  background: var(--bg-primary);
  padding: 24px;
  border-radius: 12px;
  margin-bottom: 24px;
  box-shadow: var(--shadow-sm);
}

.settings-section h3 {
  margin-bottom: 20px;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border-light);
  padding-bottom: 12px;
  font-size: 18px;
}

.settings-section h3 i {
  margin-right: 8px;
  color: var(--primary-color);
}

.setting-item {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border-light);
}

.setting-item:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.switch-label {
  display: flex;
  align-items: center;
  cursor: pointer;
  margin-bottom: 4px;
  font-weight: 500;
}

.switch-label input[type="checkbox"] {
  display: none;
}

.switch-slider {
  position: relative;
  width: 44px;
  height: 24px;
  background-color: var(--border-color);
  border-radius: 12px;
  margin-right: 12px;
  transition: background-color 0.3s ease;
}

.switch-slider::before {
  content: '';
  position: absolute;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background-color: var(--text-white);
  top: 2px;
  left: 2px;
  transition: transform 0.3s ease;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
}

.switch-label input:checked + .switch-slider {
  background-color: var(--primary-color);
}

.switch-label input:checked + .switch-slider::before {
  transform: translateX(20px);
}

.setting-description {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 4px 0 0 0;
  line-height: 1.4;
}

.setting-item label:not(.switch-label) {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: var(--text-primary);
}

.setting-item select {
  padding: 8px 12px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  background: var(--bg-primary);
  color: var(--text-primary);
  font-size: 14px;
  min-width: 150px;
}

.data-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 16px;
  padding: 16px;
  background: var(--bg-secondary);
  border-radius: 8px;
  margin-bottom: 16px;
}

.stat-item {
  text-align: center;
}

.stat-label {
  display: block;
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.stat-value {
  font-size: 20px;
  font-weight: bold;
  color: var(--primary-color);
}

.data-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.btn {
  padding: 10px 16px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.btn-secondary {
  background-color: var(--secondary-color);
  color: var(--text-white);
}

.btn-secondary:hover {
  background-color: #5a6268;
}

.btn-danger {
  background-color: var(--danger-color);
  color: var(--text-white);
}

.btn-danger:hover {
  background-color: #c82333;
}

.about-info {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: var(--bg-secondary);
  border-radius: 8px;
  margin-bottom: 16px;
}

.app-logo i {
  font-size: 48px;
  color: var(--primary-color);
}

.app-details h4 {
  margin: 0 0 8px 0;
  color: var(--text-primary);
  font-size: 18px;
}

.app-details p {
  margin: 0;
  color: var(--text-secondary);
  font-size: 13px;
  line-height: 1.4;
}

.about-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

@media (max-width: 768px) {
  .settings-section {
    padding: 16px;
  }
  
  .data-stats {
    grid-template-columns: 1fr;
  }
  
  .data-actions,
  .about-actions {
    flex-direction: column;
  }
  
  .about-info {
    flex-direction: column;
    text-align: center;
  }
}

/* 深色主题样式 */
[data-theme="dark"] {
  --bg-primary: #1e1e1e;
  --bg-secondary: #2d2d2d;
  --bg-tertiary: #3d3d3d;
  --text-primary: #ffffff;
  --text-secondary: #b0b0b0;
  --text-muted: #808080;
  --border-color: #404040;
  --border-light: #353535;
}

/* 字体大小变体 */
[data-font-size="small"] {
  font-size: 12px;
}

[data-font-size="large"] {
  font-size: 16px;
}
</style>