<template>
  <div class="app-container">
    <!-- 侧边栏导航 -->
    <nav class="sidebar">
      <div class="sidebar-header">
        <h1><i class="fas fa-sticky-note"></i> 备忘录助手</h1>
      </div>
      <ul class="nav-menu">
        <li v-for="item in menuItems" :key="item.path" 
            :class="['nav-item', { active: $route.path === item.path }]">
          <router-link :to="item.path">
            <i :class="item.icon"></i>
            <span>{{ item.name }}</span>
          </router-link>
        </li>
      </ul>
      <div class="sidebar-footer">
        <div class="user-info">
          <i class="fas fa-user-circle"></i>
          <span>用户</span>
        </div>
      </div>
    </nav>

    <!-- 主内容区 -->
    <main class="main-content">
      <!-- 头部工具栏 -->
      <header class="toolbar">
        <div class="toolbar-left">
          <h2 id="page-title">{{ currentPageTitle }}</h2>
        </div>
        <div class="toolbar-right">
          <button class="btn btn-primary" @click="handleQuickAdd">
            <i class="fas fa-plus"></i> 快速添加
          </button>
          <button class="btn btn-secondary" @click="toggleSearch">
            <i class="fas fa-search"></i>
          </button>
        </div>
      </header>

      <!-- 路由视图 -->
      <div class="content-area">
        <router-view />
      </div>
    </main>

    <!-- 全局模态框 -->
    <Modal v-if="showModal" 
           :title="modalData.title" 
           :message="modalData.message"
           @confirm="handleModalConfirm"
           @cancel="hideModal" />

    <!-- Toast 提示 -->
    <Toast v-if="showToast" 
           :message="toastMessage" 
           :type="toastType"
           @close="hideToast" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAppStore } from './stores/app'
import { useMemoStore } from './stores/memo'
import Modal from './components/Modal.vue'
import Toast from './components/Toast.vue'

const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const memoStore = useMemoStore()

// 菜单项配置
const menuItems = ref([
  { path: '/memos', name: '我的备忘录', icon: 'fas fa-list' },
  { path: '/add-memo', name: '新建备忘录', icon: 'fas fa-plus' },
  { path: '/reminders', name: '提醒管理', icon: 'fas fa-bell' },
  { path: '/settings', name: '设置', icon: 'fas fa-cog' }
])

// 计算当前页面标题
const currentPageTitle = computed(() => {
  const currentItem = menuItems.value.find(item => item.path === route.path)
  return currentItem ? currentItem.name : '备忘录助手'
})

// 模态框相关
const showModal = ref(false)
const modalData = ref({})

// Toast相关
const showToast = ref(false)
const toastMessage = ref('')
const toastType = ref('success')

// 快速添加备忘录
const handleQuickAdd = () => {
  router.push('/add-memo')
}

// 切换搜索
const toggleSearch = () => {
  appStore.toggleSearch()
}

// 显示模态框
const showModalDialog = (title, message, callback) => {
  modalData.value = { title, message, callback }
  showModal.value = true
}

// 隐藏模态框
const hideModal = () => {
  showModal.value = false
  modalData.value = {}
}

// 处理模态框确认
const handleModalConfirm = () => {
  if (modalData.value.callback) {
    modalData.value.callback()
  }
  hideModal()
}

// 显示Toast
const showToastMessage = (message, type = 'success') => {
  toastMessage.value = message
  toastType.value = type
  showToast.value = true
}

// 隐藏Toast
const hideToast = () => {
  showToast.value = false
}

// 监听来自主进程的菜单事件和初始化数据
onMounted(async () => {
  // 加载备忘录数据
  console.log('应用启动，开始加载数据...')
  await memoStore.loadMemos()
  
  if (window.isElectron) {
    const { ipcRenderer } = window.require('electron')
    
    // 监听菜单新建备忘录事件
    ipcRenderer.on('menu-new-memo', () => {
      router.push('/add-memo')
    })
    
    // 监听从通知中导航到备忘录
    ipcRenderer.on('navigate-to-memo', (event, memoId) => {
      router.push(`/edit-memo/${memoId}`)
    })
    
    // 监听从通知中完成备忘录（旧事件，保留兼容性）
    ipcRenderer.on('memo-completed', async (event, memoId) => {
      try {
        console.log('收到备忘录完成事件（旧）:', memoId)
        // 不要重新加载所有数据，只更新特定备忘录的状态
        await memoStore.toggleComplete(memoId)
        showToastMessage('备忘录已标记为已完成', 'success')
      } catch (error) {
        console.error('更新备忘录状态失败:', error)
        showToastMessage('更新失败', 'error')
      }
    })
    
    // 监听从通知中完成备忘录（新事件，不重新加载数据）
    ipcRenderer.on('memo-completed-from-notification', async (event, memoId) => {
      try {
        console.log('收到从通知完成的事件:', memoId)
        // 直接重新加载数据，因为主进程已经更新了文件
        await memoStore.loadMemos()
        showToastMessage('备忘录已标记为已完成', 'success')
      } catch (error) {
        console.error('重新加载数据失败:', error)
        showToastMessage('更新失败', 'error')
      }
    })
  }
})

// 提供给子组件使用的方法
provide('showModal', showModalDialog)
provide('showToast', showToastMessage)
</script>