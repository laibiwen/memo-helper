<template>
  <div class="reminders-page">
    <!-- 统计卡片 -->
    <div class="reminder-stats">
      <div class="stat-card">
        <h3>今日提醒</h3>
        <span class="stat-number">{{ todayReminders }}</span>
        <i class="fas fa-calendar-day"></i>
      </div>
      <div class="stat-card">
        <h3>本周提醒</h3>
        <span class="stat-number">{{ weekReminders }}</span>
        <i class="fas fa-calendar-week"></i>
      </div>
      <div class="stat-card">
        <h3>活跃提醒</h3>
        <span class="stat-number">{{ activeReminders }}</span>
        <i class="fas fa-bell"></i>
      </div>
      <div class="stat-card">
        <h3>重复提醒</h3>
        <span class="stat-number">{{ recurringReminders }}</span>
        <i class="fas fa-redo"></i>
      </div>
    </div>

    <!-- 提醒列表 -->
    <div class="reminder-content">
      <div class="reminder-header">
        <h3>提醒列表</h3>
        <div class="reminder-filters">
          <button
            v-for="filter in filters"
            :key="filter.key"
            :class="['filter-btn', { active: currentFilter === filter.key }]"
            @click="currentFilter = filter.key"
          >
            {{ filter.label }}
          </button>
        </div>
      </div>

      <div v-if="filteredReminders.length === 0" class="empty-state">
        <i class="fas fa-bell-slash"></i>
        <p>{{ getEmptyMessage() }}</p>
        <button class="btn btn-primary" @click="$router.push('/add-memo')">
          创建带提醒的备忘录
        </button>
      </div>

      <div class="reminder-list">
        <div
          v-for="reminder in filteredReminders"
          :key="reminder.id"
          :class="[
            'reminder-item',
            {
              'reminder-today': isToday(reminder.reminderTime),
              'reminder-overdue': isOverdue(reminder.reminderTime),
              'reminder-recurring': reminder.isRecurring,
            },
          ]"
        >
          <div class="reminder-main">
            <div class="reminder-content">
              <h4 class="reminder-title">{{ reminder.title }}</h4>
              <p class="reminder-text">{{ reminder.content || "无内容" }}</p>

              <div class="reminder-meta">
                <div class="reminder-time">
                  <i class="fas fa-clock"></i>
                  <span>{{ formatReminderTime(reminder.reminderTime) }}</span>
                  <span v-if="reminder.isRecurring" class="recurring-badge">
                    <i class="fas fa-redo"></i>
                    重复
                  </span>
                </div>
                
                <!-- 显示下一次提醒时间 -->
                <div v-if="reminder.isRecurring && reminder.nextReminderTime" class="next-reminder-time">
                  <i class="fas fa-bell"></i>
                  <span>下次提醒: {{ formatNextReminderTime(reminder.nextReminderTime) }}</span>
                </div>
                
                <div class="reminder-category">
                  <span
                    :class="['category-badge', `category-${reminder.category}`]"
                  >
                    {{ getCategoryLabel(reminder.category) }}
                  </span>
                  <span
                    :class="['priority-badge', `priority-${reminder.priority}`]"
                  >
                    {{ getPriorityLabel(reminder.priority) }}
                  </span>
                </div>
              </div>
            </div>

            <div class="reminder-actions">
              <button
                class="action-btn"
                @click="editReminder(reminder)"
                title="编辑"
              >
                <i class="fas fa-edit"></i>
              </button>
              <button
                class="action-btn"
                @click="testReminder(reminder)"
                title="测试提醒"
              >
                <i class="fas fa-bell"></i>
              </button>
              <button
                class="action-btn danger"
                @click="cancelReminderWithConfirm(reminder)"
                title="取消提醒"
              >
                <i class="fas fa-times"></i>
              </button>
            </div>
          </div>

          <!-- 时间状态指示器 -->
          <div class="reminder-status">
            <div v-if="isOverdue(reminder.reminderTime)" class="status-overdue">
              <i class="fas fa-exclamation-triangle"></i>
              已过期
            </div>
            <div
              v-else-if="isToday(reminder.reminderTime)"
              class="status-today"
            >
              <i class="fas fa-calendar-day"></i>
              今日提醒
            </div>
            <div
              v-else-if="isUpcoming(reminder.reminderTime)"
              class="status-upcoming"
            >
              <i class="fas fa-clock"></i>
              {{ getTimeUntil(reminder.reminderTime) }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useMemoStore } from "../stores/memo";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import isSameOrBefore from "dayjs/plugin/isSameOrBefore";
import "dayjs/locale/zh-cn";

dayjs.extend(relativeTime);
dayjs.extend(isSameOrBefore);
dayjs.locale("zh-cn");

const router = useRouter();
const memoStore = useMemoStore();
const showModal = inject("showModal");
const showToast = inject("showToast");

const currentFilter = ref("all");

// 过滤器配置
const filters = ref([
  { key: "all", label: "全部" },
  { key: "today", label: "今日" },
  { key: "upcoming", label: "即将到来" },
  { key: "overdue", label: "已过期" },
  { key: "recurring", label: "重复提醒" },
]);

// 获取有提醒的备忘录
const remindersData = computed(() => {
  return memoStore.memos.filter((memo) => memo.reminderTime);
});

// 过滤后的提醒
const filteredReminders = computed(() => {
  let filtered = remindersData.value;

  switch (currentFilter.value) {
    case "today":
      return filtered.filter((reminder) => isToday(reminder.reminderTime));
    case "upcoming":
      return filtered.filter(
        (reminder) =>
          !isOverdue(reminder.reminderTime) && !isToday(reminder.reminderTime)
      );
    case "overdue":
      return filtered.filter((reminder) => isOverdue(reminder.reminderTime));
    case "recurring":
      return filtered.filter((reminder) => reminder.isRecurring);
    default:
      return filtered;
  }
});

// 统计数据
const todayReminders = computed(
  () => remindersData.value.filter((r) => isToday(r.reminderTime)).length
);

const weekReminders = computed(
  () =>
    remindersData.value.filter(
      (r) =>
        dayjs(r.reminderTime).isAfter(dayjs().subtract(1, "day")) &&
        dayjs(r.reminderTime).isBefore(dayjs().add(7, "day"))
    ).length
);

const activeReminders = computed(
  () => remindersData.value.filter((r) => !isOverdue(r.reminderTime)).length
);

const recurringReminders = computed(
  () => remindersData.value.filter((r) => r.isRecurring).length
);

// 时间判断函数
const isToday = (dateTime) => {
  return dayjs(dateTime).isSame(dayjs(), "day");
};

const isOverdue = (dateTime) => {
  return dayjs(dateTime).isBefore(dayjs()) && !isToday(dateTime);
};

const isUpcoming = (dateTime) => {
  return (
    dayjs(dateTime).isAfter(dayjs()) &&
    dayjs(dateTime).isBefore(dayjs().add(7, "day"))
  );
};

// 格式化提醒时间
const formatReminderTime = (dateTime) => {
  const reminderDay = dayjs(dateTime);
  const now = dayjs();

  if (reminderDay.isSame(now, "day")) {
    return "今天 " + reminderDay.format("HH:mm");
  } else if (reminderDay.isSame(now.add(1, "day"), "day")) {
    return "明天 " + reminderDay.format("HH:mm");
  } else if (reminderDay.isSame(now.subtract(1, "day"), "day")) {
    return "昨天 " + reminderDay.format("HH:mm");
  } else {
    return reminderDay.format("MM-DD HH:mm");
  }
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

// 获取距离时间
const getTimeUntil = (dateTime) => {
  return dayjs(dateTime).fromNow();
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

// 获取优先级标签
const getPriorityLabel = (priority) => {
  const labels = {
    low: "低",
    medium: "中",
    high: "高",
  };
  return labels[priority] || "中";
};

// 编辑提醒
const editReminder = (reminder) => {
  router.push(`/edit-memo/${reminder.id}`);
};

// 测试提醒
const testReminder = (reminder) => {
  if (window.isElectron) {
    try {
      // 发送测试通知
      showToast(`测试提醒: ${reminder.title}`, "info");

      // 可以在这里添加实际的通知测试逻辑
      if (window.Notification && window.Notification.permission === "granted") {
        new window.Notification(reminder.title, {
          body: reminder.content || "备忘录提醒",
          icon: "assets/logo.webp",
        });
      }
    } catch (error) {
      console.error("测试提醒失败:", error);
      showToast("测试提醒失败", "error");
    }
  } else {
    showToast("提醒功能仅在桌面应用中可用", "warning");
  }
};

// 取消提醒（带确认）
const cancelReminderWithConfirm = (reminder) => {
  showModal("取消提醒", `确定要取消"${reminder.title}"的提醒吗？`, async () => {
    try {
      await memoStore.updateMemo(reminder.id, {
        reminderTime: null,
        isRecurring: false,
        recurringPattern: null,
      });
      showToast("提醒已取消", "success");
    } catch (error) {
      showToast("取消提醒失败，请重试", "error");
    }
  });
};

// 获取空状态消息
const getEmptyMessage = () => {
  switch (currentFilter.value) {
    case "today":
      return "今日没有提醒";
    case "upcoming":
      return "没有即将到来的提醒";
    case "overdue":
      return "没有过期的提醒";
    case "recurring":
      return "没有重复提醒";
    default:
      return "还没有设置任何提醒";
  }
};

// 页面挂载时加载数据
onMounted(() => {
  memoStore.loadMemos();
});
</script>

<style scoped>
.reminders-page {
  padding: 0;
}

.reminder-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 32px;
}

.stat-card {
  background: var(--bg-primary);
  padding: 24px;
  border-radius: 12px;
  text-align: center;
  box-shadow: var(--shadow-sm);
  position: relative;
  overflow: hidden;
}

.stat-card::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 4px;
  background: var(--primary-color);
}

.stat-card h3 {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.stat-number {
  display: block;
  font-size: 32px;
  font-weight: bold;
  color: var(--primary-color);
  margin-bottom: 8px;
}

.stat-card i {
  font-size: 24px;
  color: var(--primary-light);
}

.reminder-content {
  background: var(--bg-primary);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.reminder-header {
  padding: 24px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.reminder-header h3 {
  margin: 0;
  color: var(--text-primary);
}

.reminder-filters {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.filter-btn {
  padding: 6px 12px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 12px;
}

.filter-btn:hover {
  background: var(--bg-tertiary);
}

.filter-btn.active {
  background: var(--primary-color);
  color: var(--text-white);
  border-color: var(--primary-color);
}

.reminder-list {
  max-height: 600px;
  overflow-y: auto;
}

.reminder-item {
  padding: 20px 24px;
  border-bottom: 1px solid var(--border-light);
  transition: all 0.3s ease;
}

.reminder-item:hover {
  background: var(--bg-secondary);
}

.reminder-item:last-child {
  border-bottom: none;
}

.reminder-item.reminder-today {
  border-left: 4px solid var(--info-color);
}

.reminder-item.reminder-overdue {
  border-left: 4px solid var(--danger-color);
}

.reminder-item.reminder-recurring {
  border-left: 4px solid var(--success-color);
}

.reminder-main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.reminder-content {
  flex: 1;
  margin-right: 16px;
  padding: 16px;
}

.reminder-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 4px;
}

.reminder-text {
  color: var(--text-secondary);
  margin-bottom: 12px;
  line-height: 1.5;
}

.reminder-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.reminder-time {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--text-secondary);
}

.recurring-badge {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--success-color);
}

.next-reminder-time {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--info-color);
  background: rgba(25, 118, 210, 0.1);
  padding: 4px 8px;
  border-radius: 4px;
  margin-top: 4px;
}

.next-reminder-time i {
  font-size: 10px;
}

.reminder-category {
  display: flex;
  gap: 8px;
}

.category-badge,
.priority-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 12px;
  font-weight: 500;
}

.category-badge {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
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

.reminder-actions {
  display: flex;
  gap: 4px;
}

.action-btn {
  background: none;
  border: none;
  padding: 8px;
  cursor: pointer;
  border-radius: 6px;
  color: var(--text-secondary);
  transition: all 0.3s ease;
}

.action-btn:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

.action-btn.danger:hover {
  background: var(--danger-color);
  color: var(--text-white);
}

.reminder-status {
  font-size: 12px;
}

.status-overdue,
.status-today,
.status-upcoming {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 4px;
  font-weight: 500;
}

.status-overdue {
  background: #fee;
  color: var(--danger-color);
}

.status-today {
  background: #e3f2fd;
  color: var(--info-color);
}

.status-upcoming {
  background: var(--bg-tertiary);
  color: var(--text-secondary);
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-secondary);
}

.empty-state i {
  font-size: 48px;
  margin-bottom: 16px;
  color: var(--text-muted);
}

.empty-state p {
  font-size: 16px;
  margin-bottom: 24px;
}

@media (max-width: 768px) {
  .reminder-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .reminder-main {
    flex-direction: column;
    gap: 12px;
  }

  .reminder-actions {
    align-self: flex-end;
  }

  .reminder-meta {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
