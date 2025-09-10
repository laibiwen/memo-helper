<template>
  <div class="memo-list-page">
    <!-- 搜索栏 -->
    <div class="search-bar">
      <input
        type="text"
        v-model="searchKeyword"
        @input="handleSearch"
        placeholder="搜索备忘录..."
      />
      <i class="fas fa-search"></i>
    </div>

    <!-- 过滤器 -->
    <div class="memo-filters">
      <button
        v-for="filter in filters"
        :key="filter.key"
        :class="['filter-btn', { active: currentFilter === filter.key }]"
        @click="handleFilterChange(filter.key)"
      >
        {{ filter.label }}
      </button>
    </div>

    <!-- 统计信息 -->
    <div class="memo-stats" :key="`stats-${memos.length}-${stats.total}-${refreshTrigger}`">
      <div class="stat-item">
        <span class="stat-label">总计</span>
        <span class="stat-value">{{ stats.total }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">今日</span>
        <span class="stat-value">{{ stats.today }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">已完成</span>
        <span class="stat-value">{{ stats.completed }}</span>
      </div>
      <div class="stat-item">
        <span class="stat-label">重要</span>
        <span class="stat-value">{{ stats.important }}</span>
      </div>
    </div>

    <!-- 备忘录列表 -->
    <div
      class="memo-list"
      v-if="!isLoading"
      :key="`${currentFilter}-${filteredMemos.length}`"
    >
      <div v-if="filteredMemos.length === 0" class="empty-state">
        <i class="fas fa-sticky-note"></i>
        <p>{{ getEmptyMessage() }}</p>
        <button class="btn btn-primary" @click="$router.push('/add-memo')">
          创建备忘录
        </button>
      </div>

      <div
        v-for="memo in filteredMemos"
        :key="memo.id"
        :class="[
          'memo-item',
          `priority-${memo.priority}`,
          { completed: memo.completed },
        ]"
      >
        <div class="memo-header">
          <div class="memo-title-section">
            <h3 class="memo-title">{{ memo.title }}</h3>
            <div class="memo-badges">
              <span :class="['priority-badge', `priority-${memo.priority}`]">
                {{ getPriorityLabel(memo.priority) }}
              </span>
              <span class="category-badge">{{
                getCategoryLabel(memo.category)
              }}</span>
            </div>
          </div>
          <div class="memo-actions">
            <button
              class="action-btn complete-btn"
              :class="{ completed: memo.completed }"
              @click="handleToggleComplete(memo)"
              :title="memo.completed ? '标记为未完成' : '标记为已完成'"
            >
              <i
                :class="
                  memo.completed ? 'fas fa-check-circle' : 'far fa-circle'
                "
              ></i>
            </button>
            <button class="action-btn" @click="editMemo(memo)" title="编辑">
              <i class="fas fa-edit"></i>
            </button>
            <button
              class="action-btn"
              @click="deleteMemoWithConfirm(memo)"
              title="删除"
            >
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>

        <div class="memo-content">
          <p>{{ memo.content }}</p>
        </div>

        <div class="memo-meta">
          <div class="meta-left">
            <span class="create-time">
              <i class="fas fa-clock"></i>
              {{ formatDate(memo.createdAt) }}
            </span>
            <span v-if="memo.reminderTime" class="reminder-time">
              <i class="fas fa-bell"></i>
              {{ formatDate(memo.reminderTime) }}
            </span>
            <!-- 显示下一次提醒时间 -->
            <span v-if="memo.isRecurring && memo.nextReminderTime" class="next-reminder-time">
              <i class="fas fa-bell"></i>
              下次: {{ formatNextReminderTime(memo.nextReminderTime) }}
            </span>
          </div>
          <div class="meta-right">
            <span v-if="memo.updatedAt !== memo.createdAt" class="update-time">
              已更新 {{ formatDate(memo.updatedAt) }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="isLoading" class="loading-state">
      <i class="fas fa-spinner fa-spin"></i>
      <p>加载中...</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, inject, computed, nextTick } from "vue";
import { useRouter } from "vue-router";
import { useMemoStore } from "../stores/memo";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/zh-cn";

dayjs.extend(relativeTime);
dayjs.locale("zh-cn");

const router = useRouter();
const memoStore = useMemoStore();
const showModal = inject("showModal");
const showToast = inject("showToast");

const {
  isLoading,
  searchKeyword,
  createDefaultMemos,
  setFilter,
  setSearchKeyword,
  toggleComplete,
  deleteMemo,
  loadMemos,
} = memoStore;

// 强制刷新触发器
const refreshTrigger = ref(0);
const forceRefresh = () => {
  refreshTrigger.value++;
};

// 使用响应式引用获取数据，确保实时更新
const memos = computed(() => {
  // 依赖刷新触发器，强制重新计算
  refreshTrigger.value;
  return memoStore.memos;
});

const stats = computed(() => {
  // 依赖刷新触发器，强制重新计算
  refreshTrigger.value;
  return memoStore.stats;
});

const currentFilter = computed(() => memoStore.currentFilter);

// 使用 computed 获取过滤后的备忘录，确保响应性
const filteredMemos = computed(() => {
  // 强制依赖所有相关状态
  const filter = memoStore.currentFilter;
  const memos = memoStore.memos;
  const keyword = memoStore.searchKeyword;

  console.log("MemoList计算过滤结果:", filter, "数据量:", memos.length);

  // 直接调用 store 的 filteredMemos
  const result = memoStore.filteredMemos;
  console.log("MemoList得到过滤结果:", result.length);
  return result;
});

// 过滤器配置
const filters = ref([
  { key: "all", label: "全部" },
  { key: "today", label: "今天" },
  { key: "week", label: "本周" },
  { key: "important", label: "重要" },
  { key: "completed", label: "已完成" },
]);

// 处理完成状态切换
const handleToggleComplete = async (memo) => {
  try {
    // 先保存原始状态
    const originalStatus = memo.completed;
    
    console.log('开始切换完成状态:', memo.title, '原始状态:', originalStatus)
    console.log('切换前统计数据:', {
      total: stats.value.total,
      completed: stats.value.completed,
      today: stats.value.today,
      important: stats.value.important
    })
    
    // 切换状态
    const updatedMemo = await toggleComplete(memo.id);
    if (updatedMemo) {
      // 根据原始状态显示正确的消息
      const newStatus = originalStatus ? "未完成" : "已完成";
      showToast(`备忘录已标记为${newStatus}`, "success");
      
      // 强制刷新统计数据
      forceRefresh();
      
      // 等待下一个tick确保统计数据更新
      await nextTick()
      
      console.log('切换后统计数据:', {
        total: stats.value.total,
        completed: stats.value.completed,
        today: stats.value.today,
        important: stats.value.important
      })
    } else {
      showToast("找不到指定的备忘录", "error");
    }
  } catch (error) {
    console.error("更新状态失败:", error);
    showToast("更新状态失败，请重试", "error");
  }
};

// 处理搜索
const handleSearch = () => {
  setSearchKeyword(searchKeyword.value);
};

// 处理过滤器变更
const handleFilterChange = async (filterKey) => {
  console.log("=== 开始切换过滤器 ===");
  console.log("切换过滤器:", filterKey, "当前过滤器:", currentFilter.value);

  // 设置过滤器
  setFilter(filterKey);
  console.log("过滤器已更新为:", currentFilter.value);

  // 强制触发重新渲染
  await nextTick();

  console.log("更新后的过滤结果数量:", filteredMemos.value.length);

  // 如果还是没有数据，再强制一次
  if (filteredMemos.value.length === 0 && filterKey === "completed") {
    console.log("强制检查已完成的任务:");
    const manualFiltered = memoStore.memos.filter(
      (memo) => memo.completed === true
    );
    console.log("手动过滤结果:", manualFiltered.length, "条");
    manualFiltered.forEach((memo) => {
      console.log(`- ${memo.title}: completed=${memo.completed}`);
    });
  }

  console.log("=== 过滤器切换完成 ===");
};

// 编辑备忘录
const editMemo = (memo) => {
  router.push(`/edit-memo/${memo.id}`);
};

// 删除备忘录（带确认）
const deleteMemoWithConfirm = async (memo) => {
  showModal(
    "删除备忘录",
    `确定要删除备忘录"${memo.title}"吗？此操作不可撤销。`,
    async () => {
      try {
        console.log('开始删除备忘录:', memo.title, 'ID:', memo.id)
        console.log('删除前统计数据:', {
          total: stats.value.total,
          completed: stats.value.completed,
          today: stats.value.today,
          important: stats.value.important
        })
        
        const success = await deleteMemo(memo.id);
        if (success !== false) {
          showToast("备忘录已删除", "success");
          
          // 强制刷新统计数据
          forceRefresh();
          
          // 等待下一个tick确保统计数据更新
          await nextTick()
          
          console.log('删除后统计数据:', {
            total: stats.value.total,
            completed: stats.value.completed,
            today: stats.value.today,
            important: stats.value.important
          })
        } else {
          showToast("找不到要删除的备忘录", "error");
        }
      } catch (error) {
        console.error('删除失败:', error)
        showToast("删除失败，请重试", "error");
      }
    }
  );
};

// 格式化日期
const formatDate = (dateString) => {
  return dayjs(dateString).format("YYYY-MM-DD HH:mm");
};

// 格式化下一次提醒时间
const formatNextReminderTime = (dateTime) => {
  const nextTime = dayjs(dateTime);
  const now = dayjs();
  
  // 如果下一次提醒时间在一小时内
  if (nextTime.diff(now, 'minute') <= 60) {
    const minutes = nextTime.diff(now, 'minute');
    if (minutes <= 0) {
      return '即将提醒';
    } else if (minutes === 1) {
      return '1分钟后';
    } else {
      return `${minutes}分钟后`;
    }
  }
  
  // 如果下一次提醒时间在今天
  if (nextTime.isSame(now, "day")) {
    return "今天 " + nextTime.format("HH:mm");
  } else if (nextTime.isSame(now.add(1, "day"), "day")) {
    return "明天 " + nextTime.format("HH:mm");
  } else {
    return nextTime.format("MM-DD HH:mm");
  }
};

// 获取优先级标签
const getPriorityLabel = (priority) => {
  const labels = {
    low: "低",
    medium: "中",
    high: "高",
  };
  return labels[priority] || "中";
};

// 获取分类标签
const getCategoryLabel = (category) => {
  const labels = {
    work: "工作",
    personal: "个人",
    study: "学习",
    other: "其他",
  };
  return labels[category] || "其他";
};

// 获取空状态消息
const getEmptyMessage = () => {
  if (searchKeyword.value) {
    return "没有找到匹配的备忘录";
  }
  if (currentFilter.value === "completed") {
    return "还没有已完成的备忘录";
  }
  if (currentFilter.value === "important") {
    return "还没有重要的备忘录";
  }
  return "还没有任何备忘录，创建第一个吧！";
};

// 重置示例数据（临时调试用）
const resetData = async () => {
  if (confirm("确定要重置所有数据并生成新的示例数据吗？")) {
    console.log("=== 开始重置数据 ===");

    // 清除 localStorage
    localStorage.removeItem("memos");
    console.log("已清除 localStorage");

    // 重新创建示例数据
    await createDefaultMemos();
    console.log("已创建新的示例数据");

    // 重新加载数据
    await loadMemos();
    console.log("已重新加载数据");

    // 重置过滤器为默认值
    setFilter("all");
    console.log("已重置过滤器");

    // 等待下一个 tick
    await nextTick();

    console.log("重置后的数据数量:", memoStore.memos.length);
    console.log(
      "重置后的数据:",
      memoStore.memos.map((m) => ({
        title: m.title,
        completed: m.completed,
        completedType: typeof m.completed,
      }))
    );

    console.log("=== 数据重置完成 ===");
    showToast("数据已重置，请测试过滤功能", "success");
  }
};

// 开发环境下暴露重置函数到全局
if (process.env.NODE_ENV === "development") {
  window.resetMemoData = resetData;

  // 暴露强制刷新函数
  window.forceRefresh = () => {
    console.log("强制刷新过滤结果");
    forceRefresh();
    // 重置过滤器为当前值，触发重新计算
    const current = currentFilter.value;
    setFilter("all");
    nextTick(() => {
      setFilter(current);
    });
  };
  
  // 暴露统计数据刷新函数
  window.refreshStats = () => {
    console.log("刷新统计数据");
    forceRefresh();
    console.log("当前统计数据:", {
      total: stats.value.total,
      completed: stats.value.completed,
      today: stats.value.today,
      important: stats.value.important
    });
  };
}

// 页面挂载时不重复加载数据（已在App.vue中加载）
onMounted(() => {
  // 如果数据为空且不在加载中，则加载数据
  if (memoStore.memos.length === 0 && !memoStore.isLoading) {
    console.log("MemoList: 数据为空，开始加载...");
    loadMemos();
  } else {
    console.log(
      "MemoList: 数据已存在，跳过加载，当前数量:",
      memoStore.memos.length
    );
  }
});
</script>

<style scoped>
.memo-list-page {
  padding: 0;
}

.search-bar {
  position: relative;
  margin-bottom: 24px;
}

.search-bar input {
  width: 100%;
  padding: 14px 50px 14px 20px;
  border: 2px solid var(--border-color);
  border-radius: 25px;
  font-size: 14px;
  background: var(--bg-primary);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.search-bar input:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 4px var(--primary-light), 0 4px 16px rgba(74, 144, 226, 0.2);
  transform: translateY(-1px);
}

.search-bar i {
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-secondary);
}

.memo-filters {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.filter-btn {
  padding: 10px 18px;
  background: var(--bg-primary);
  border: 2px solid var(--border-color);
  border-radius: 25px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  font-size: 13px;
  font-weight: 500;
  position: relative;
  overflow: hidden;
}

.filter-btn:hover {
  background: var(--primary-light);
  border-color: var(--primary-color);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(74, 144, 226, 0.2);
}

.filter-btn.active {
  background: var(--primary-color);
  color: var(--text-white);
  border-color: var(--primary-color);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(74, 144, 226, 0.3);
}

.memo-stats {
  display: flex;
  gap: 16px;
  margin-bottom: 24px;
  padding: 20px;
  background: linear-gradient(
    135deg,
    var(--bg-primary) 0%,
    var(--bg-secondary) 100%
  );
  border-radius: 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  border: 1px solid var(--border-light);
}

.stat-item {
  text-align: center;
  flex: 1;
  padding: 8px;
  border-radius: 12px;
  transition: all 0.3s ease;
}

.stat-item:hover {
  background: rgba(74, 144, 226, 0.05);
  transform: translateY(-2px);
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

.memo-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.memo-item {
  background: var(--bg-primary);
  border-radius: 12px;
  padding: 20px;
  box-shadow: var(--shadow-sm);
  transition: all 0.4s ease;
  border-left: 4px solid var(--border-color);
  position: relative;
  overflow: hidden;
}

.memo-item:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
  border-left-width: 6px;
}

.memo-item.completed {
  opacity: 0.85;
  background: var(--bg-secondary);
  border-left-color: var(--success-color) !important;
  transform: scale(0.98);
}

.memo-item.completed:hover {
  opacity: 1;
  transform: translateY(-2px) scale(1);
}

.memo-item.completed::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    135deg,
    transparent 40%,
    rgba(40, 167, 69, 0.1) 50%,
    transparent 60%
  );
  opacity: 0;
  animation: completedShine 0.6s ease-out;
}

@keyframes completedShine {
  0% {
    opacity: 0;
    transform: translateX(-100%);
  }
  50% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: translateX(100%);
  }
}

.memo-item.priority-high {
  border-left-color: var(--danger-color);
}

.memo-item.priority-medium {
  border-left-color: var(--warning-color);
}

.memo-item.priority-low {
  border-left-color: var(--success-color);
}

.memo-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.memo-title-section {
  flex: 1;
}

.memo-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.memo-item.completed .memo-title {
  text-decoration: line-through;
  color: var(--text-secondary);
}

.memo-item.completed .memo-content {
  color: var(--text-muted);
}

.memo-item.completed .memo-badges {
  opacity: 0.6;
}

/* 已完成备忘录的操作提示 */
.memo-item.completed .memo-header::after {
  content: "已完成 - 仍可编辑";
  position: absolute;
  top: -20px;
  right: -20px;
  font-size: 10px;
  color: var(--success-color);
  background: rgba(40, 167, 69, 0.1);
  padding: 2px 6px;
  border-radius: 4px;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.memo-item.completed:hover .memo-header::after {
  opacity: 1;
}

.memo-header {
  position: relative;
}

.memo-badges {
  display: flex;
  gap: 8px;
}

.priority-badge,
.category-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 12px;
  font-weight: 500;
}

.priority-badge.priority-high {
  background: #fee;
  color: var(--danger-color);
}

.priority-badge.priority-medium {
  background: #fff8e1;
  color: var(--warning-color);
}

.priority-badge.priority-low {
  background: #e8f5e8;
  color: var(--success-color);
}

.category-badge {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.memo-actions {
  display: flex;
  gap: 4px;
  position: relative;
  z-index: 10;
}

.memo-item.completed .memo-actions {
  opacity: 1;
}

.action-btn {
  background: none;
  border: none;
  padding: 8px;
  cursor: pointer;
  border-radius: 6px;
  color: var(--text-secondary);
  transition: all 0.3s ease;
  font-size: 16px;
}

.action-btn:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  transform: scale(1.1);
}

.action-btn.complete-btn {
  font-size: 18px;
}

.action-btn.complete-btn:hover {
  color: var(--success-color);
}

.action-btn.complete-btn.completed {
  color: var(--success-color);
}

.action-btn.complete-btn.completed:hover {
  color: var(--text-secondary);
}

/* 已完成备忘录的编辑和删除按钮样式 */
.memo-item.completed .action-btn:not(.complete-btn) {
  opacity: 0.8;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid var(--border-color);
  color: var(--text-primary);
}

.memo-item.completed .action-btn:not(.complete-btn):hover {
  opacity: 1;
  background: var(--bg-primary);
  color: var(--primary-color);
  transform: scale(1.1);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.memo-content {
  color: var(--text-secondary);
  margin-bottom: 16px;
  line-height: 1.6;
}

.memo-content p {
  margin: 0;
  word-break: break-word;
}

.memo-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: var(--text-muted);
}

.meta-left {
  display: flex;
  gap: 16px;
}

.create-time,
.reminder-time {
  display: flex;
  align-items: center;
  gap: 4px;
}

.reminder-time {
  color: var(--primary-color);
}

.next-reminder-time {
  color: var(--info-color);
  font-size: 11px;
  background: rgba(25, 118, 210, 0.1);
  padding: 2px 6px;
  border-radius: 3px;
}

.next-reminder-time i {
  font-size: 9px;
}

.empty-state,
.loading-state {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-secondary);
}

.empty-state i,
.loading-state i {
  font-size: 48px;
  margin-bottom: 16px;
  color: var(--text-muted);
}

.empty-state p,
.loading-state p {
  font-size: 16px;
  margin-bottom: 24px;
}

@media (max-width: 768px) {
  .memo-stats {
    flex-direction: column;
    gap: 12px;
  }

  .memo-header {
    flex-direction: column;
    gap: 12px;
  }

  .memo-actions {
    align-self: flex-end;
  }
}
</style>
