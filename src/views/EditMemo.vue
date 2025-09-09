<template>
  <div class="edit-memo-page">
    <div v-if="isLoading" class="loading-state">
      <i class="fas fa-spinner fa-spin"></i>
      <p>加载中...</p>
    </div>

    <div v-else-if="!memo" class="error-state">
      <i class="fas fa-exclamation-triangle"></i>
      <p>备忘录不存在</p>
      <button class="btn btn-primary" @click="$router.push('/memos')">
        返回列表
      </button>
    </div>

    <div v-else class="memo-form">
      <form @submit.prevent="handleSubmit">
        <div class="form-group">
          <label for="memo-title">标题 *</label>
          <input
            type="text"
            id="memo-title"
            v-model="formData.title"
            :class="{ error: errors.title }"
            placeholder="请输入备忘录标题..."
          />
          <span v-if="errors.title" class="error-message">{{
            errors.title
          }}</span>
        </div>

        <div class="form-group">
          <label for="memo-content">内容</label>
          <textarea
            id="memo-content"
            v-model="formData.content"
            rows="8"
            placeholder="请输入备忘录内容..."
          ></textarea>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="memo-priority">优先级</label>
            <select id="memo-priority" v-model="formData.priority">
              <option value="low">低</option>
              <option value="medium">中</option>
              <option value="high">高</option>
            </select>
          </div>

          <div class="form-group">
            <label for="memo-category">分类</label>
            <select id="memo-category" v-model="formData.category">
              <option value="work">工作</option>
              <option value="personal">个人</option>
              <option value="study">学习</option>
              <option value="other">其他</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="checkbox-label">
            <input type="checkbox" v-model="formData.completed" />
            已完成
          </label>
        </div>

        <div class="reminder-section">
          <h3><i class="fas fa-bell"></i> 提醒设置</h3>
          <div class="form-group">
            <label class="checkbox-label">
              <input
                type="checkbox"
                v-model="enableReminder"
                @change="onReminderToggle"
              />
              启用提醒
            </label>
          </div>

          <div v-if="enableReminder" class="reminder-options">
            <div style="display: flex; flex-direction: column; gap: 12px">
              <label for="reminder-datetime">提醒时间</label>
              <el-date-picker
                v-model="reminderDateTime"
                type="datetime"
                placeholder="选择提醒时间"
                :disabled-date="disabledDate"
                format="YYYY-MM-DD HH:mm"
                value-format="YYYY-MM-DD HH:mm"
                size="large"
                style="width: 322px"
              />

              <label class="checkbox-label">
                <input type="checkbox" v-model="formData.isRecurring" />
                重复提醒
              </label>
            </div>

            <div v-if="formData.isRecurring" class="recurring-options">
              <div class="form-group">
                <label for="recurring-pattern">重复频率</label>
                <select
                  id="recurring-pattern"
                  v-model="formData.recurringPattern"
                >
                  <option value="*/5 * * * *">每5分钟（未完成时）</option>
                  <option value="*/10 * * * *">每10分钟（未完成时）</option>
                  <option value="*/30 * * * *">每30分钟（未完成时）</option>
                  <option value="0 * * * *">每小时</option>
                  <option value="0 9 * * *">每天 9:00</option>
                  <option value="0 9 * * 1">每周一 9:00</option>
                  <option value="0 9 1 * *">每月1号 9:00</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div class="form-actions">
          <button
            type="submit"
            class="btn btn-primary"
            :disabled="isSubmitting"
          >
            <i class="fas fa-save"></i>
            {{ isSubmitting ? "保存中..." : "保存更改" }}
          </button>
          <button type="button" class="btn btn-secondary" @click="handleCancel">
            <i class="fas fa-times"></i>
            取消
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject, onMounted, watch } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useMemoStore } from "../stores/memo";
import dayjs from "dayjs";

const router = useRouter();
const route = useRoute();
const memoStore = useMemoStore();
const showToast = inject("showToast");

const memo = ref(null);
const isLoading = ref(true);

// 表单数据
const formData = ref({
  title: "",
  content: "",
  priority: "medium",
  category: "other",
  completed: false,
  isRecurring: false,
  recurringPattern: "*/5 * * * *",
});

// 提醒相关
const enableReminder = ref(false);
const reminderDateTime = ref("");

// 表单验证错误
const errors = ref({});

// 提交状态
const isSubmitting = ref(false);

// 最小日期（今天）
const minDate = computed(() => {
  return dayjs().format("YYYY-MM-DD");
});

// 禁用过期日期
const disabledDate = (time) => {
  return time.getTime() < Date.now() - 8.64e7; // 禁用今天之前的日期
};

// 加载备忘录数据
const loadMemo = async () => {
  const memoId = route.params.id;
  memo.value = memoStore.getMemoById(memoId);

  if (!memo.value) {
    // 如果store中没有数据，尝试重新加载
    await memoStore.loadMemos();
    memo.value = memoStore.getMemoById(memoId);
  }

  if (memo.value) {
    // 填充表单数据
    formData.value = {
      title: memo.value.title,
      content: memo.value.content || "",
      priority: memo.value.priority,
      category: memo.value.category,
      completed: memo.value.completed || false,
      isRecurring: memo.value.isRecurring || false,
      recurringPattern: memo.value.recurringPattern || "0 9 * * *",
    };

    // 设置提醒信息
    if (memo.value.reminderTime) {
      enableReminder.value = true;
      const reminderMoment = dayjs(memo.value.reminderTime);
      reminderDateTime.value = reminderMoment.format("YYYY-MM-DD HH:mm");
    }
  }

  isLoading.value = false;
};

// 提醒切换处理
const onReminderToggle = () => {
  if (!enableReminder.value) {
    reminderDateTime.value = "";
    formData.value.isRecurring = false;
  } else {
    // 默认设置为明天上午9点
    reminderDateTime.value = dayjs().add(1, "day").format("YYYY-MM-DD HH:mm");
  }
};

// 表单验证
const validateForm = () => {
  errors.value = {};

  if (!formData.value.title.trim()) {
    errors.value.title = "请输入标题";
  }

  if (enableReminder.value) {
    if (!reminderDateTime.value) {
      showToast("请设置提醒时间", "error");
      return false;
    }

    const reminderMoment = dayjs(reminderDateTime.value);
    if (reminderMoment.isBefore(dayjs())) {
      showToast("提醒时间不能早于当前时间", "error");
      return false;
    }
  }

  return Object.keys(errors.value).length === 0;
};

// 提交表单
const handleSubmit = async () => {
  if (!validateForm()) {
    return;
  }

  isSubmitting.value = true;

  try {
    const updateData = {
      ...formData.value,
      reminderTime: enableReminder.value
        ? dayjs(reminderDateTime.value).toISOString()
        : null,
    };

    await memoStore.updateMemo(memo.value.id, updateData);

    showToast("备忘录已更新", "success");
    router.push("/memos");
  } catch (error) {
    console.error("更新备忘录失败:", error);
    showToast("更新失败，请重试", "error");
  } finally {
    isSubmitting.value = false;
  }
};

// 取消操作
const handleCancel = () => {
  router.push("/memos");
};

// 页面挂载时加载数据
onMounted(() => {
  loadMemo();
});
</script>

<style scoped>
.edit-memo-page {
  max-width: 800px;
}

.loading-state,
.error-state {
  text-align: center;
  padding: 60px 20px;
  color: var(--text-secondary);
}

.loading-state i,
.error-state i {
  font-size: 48px;
  margin-bottom: 16px;
  color: var(--text-muted);
}

.loading-state p,
.error-state p {
  font-size: 16px;
  margin-bottom: 24px;
}

.memo-form {
  background: var(--bg-primary);
  padding: 32px;
  border-radius: 12px;
  box-shadow: var(--shadow-sm);
}

.form-group {
  margin-bottom: 24px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: var(--text-primary);
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 12px;
  border: 1px solid var(--border-color);
  border-radius: 6px;
  font-size: 14px;
  transition: all 0.3s ease;
  font-family: inherit;
}

.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 3px var(--primary-light);
}

.form-group input.error {
  border-color: var(--danger-color);
  box-shadow: 0 0 0 3px rgba(220, 53, 69, 0.1);
}

.form-group textarea {
  resize: vertical;
  min-height: 120px;
}

.error-message {
  display: block;
  color: var(--danger-color);
  font-size: 12px;
  margin-top: 4px;
}

.checkbox-label {
  display: flex !important;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  margin-bottom: 0 !important;
  font-weight: normal !important;
}

.checkbox-label input[type="checkbox"] {
  width: auto;
  margin: 0;
}

.reminder-section {
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 24px;
  margin: 24px 0;
  background: var(--bg-secondary);
}

.reminder-section h3 {
  margin-bottom: 16px;
  color: var(--text-primary);
  font-size: 16px;
}

.reminder-section h3 i {
  margin-right: 8px;
  color: var(--primary-color);
}

.reminder-options,
.recurring-options {
  margin-top: 16px;
  padding-left: 24px;
  border-left: 2px solid var(--primary-light);
}

.form-actions {
  display: flex;
  gap: 16px;
  margin-top: 32px;
  padding-top: 24px;
  border-top: 1px solid var(--border-color);
}

.btn {
  padding: 12px 24px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background-color: var(--primary-color);
  color: var(--text-white);
}

.btn-primary:hover:not(:disabled) {
  background-color: var(--primary-hover);
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.btn-secondary {
  background-color: var(--secondary-color);
  color: var(--text-white);
}

.btn-secondary:hover {
  background-color: #5a6268;
}

@media (max-width: 768px) {
  .memo-form {
    padding: 24px 16px;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .form-actions {
    flex-direction: column;
  }

  .reminder-options,
  .recurring-options {
    padding-left: 16px;
  }
}
</style>
