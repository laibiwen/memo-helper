import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAppStore = defineStore('app', () => {
  // 应用状态
  const isSearchVisible = ref(false)
  const searchKeyword = ref('')
  const currentTheme = ref('light')
  
  // 设置状态
  const settings = ref({
    enableNotifications: true,
    enableSound: true,
    theme: 'light',
    language: 'zh-CN'
  })

  // 切换搜索显示
  const toggleSearch = () => {
    isSearchVisible.value = !isSearchVisible.value
  }

  // 设置搜索关键词
  const setSearchKeyword = (keyword) => {
    searchKeyword.value = keyword
  }

  // 更新设置
  const updateSettings = (newSettings) => {
    settings.value = { ...settings.value, ...newSettings }
    // 保存到本地存储
    if (window.isElectron) {
      const { ipcRenderer } = window.require('electron')
      // 确保传递纯数据对象
      const plainSettings = JSON.parse(JSON.stringify(settings.value))
      ipcRenderer.invoke('save-settings', plainSettings)
    }
  }

  // 切换主题
  const toggleTheme = () => {
    const newTheme = currentTheme.value === 'light' ? 'dark' : 'light'
    currentTheme.value = newTheme
    updateSettings({ theme: newTheme })
  }

  return {
    isSearchVisible,
    searchKeyword,
    currentTheme,
    settings,
    toggleSearch,
    setSearchKeyword,
    updateSettings,
    toggleTheme
  }
})