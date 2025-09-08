import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/memos'
  },
  {
    path: '/memos',
    name: 'MemoList',
    component: () => import('../views/MemoList.vue')
  },
  {
    path: '/add-memo',
    name: 'AddMemo',
    component: () => import('../views/AddMemo.vue')
  },
  {
    path: '/edit-memo/:id',
    name: 'EditMemo',
    component: () => import('../views/EditMemo.vue')
  },
  {
    path: '/reminders',
    name: 'Reminders',
    component: () => import('../views/Reminders.vue')
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('../views/Settings.vue')
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

export default router