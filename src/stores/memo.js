import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { v4 as uuidv4 } from "uuid";
import dayjs from "dayjs";

export const useMemoStore = defineStore("memo", () => {
  // 备忘录数据
  const memos = ref([]);
  const isLoading = ref(false);

  // 过滤器状态
  const currentFilter = ref("all");
  const searchKeyword = ref("");

  // 获取过滤后的备忘录
  const filteredMemos = computed(() => {
    let filtered = memos.value;

    // 根据搜索关键词过滤
    if (searchKeyword.value) {
      const keyword = searchKeyword.value.toLowerCase();
      filtered = filtered.filter(
        (memo) =>
          memo.title.toLowerCase().includes(keyword) ||
          memo.content.toLowerCase().includes(keyword)
      );
    }

    // 根据过滤器过滤
    switch (currentFilter.value) {
      case "today":
        return filtered.filter((memo) =>
          dayjs(memo.createdAt).isSame(dayjs(), "day")
        );
      case "week":
        return filtered.filter((memo) =>
          dayjs(memo.createdAt).isAfter(dayjs().subtract(7, "day"))
        );
      case "important":
        return filtered.filter((memo) => memo.priority === "high");
      case "completed":
        return filtered.filter((memo) => memo.completed);
      default:
        return filtered;
    }
  });

  // 获取统计数据
  const stats = computed(() => ({
    total: memos.value.length,
    completed: memos.value.filter((memo) => memo.completed).length,
    today: memos.value.filter((memo) =>
      dayjs(memo.createdAt).isSame(dayjs(), "day")
    ).length,
    important: memos.value.filter((memo) => memo.priority === "high").length,
  }));

  // 加载备忘录数据
  const loadMemos = async () => {
    isLoading.value = true
    try {
      console.log('开始加载备忘录数据...')
      
      if (window.isElectron) {
        const { ipcRenderer } = window.require('electron')
        const data = await ipcRenderer.invoke('load-memos')
        console.log('从主进程加载数据:', data)
        memos.value = Array.isArray(data) ? data : []
      } else {
        // 浏览器环境下使用localStorage
        const data = localStorage.getItem('memos')
        console.log('从 localStorage 加载数据:', data)
        
        if (data) {
          memos.value = JSON.parse(data)
        } else {
          // 初次使用，创建一些示例数据
          memos.value = [
            {
              id: uuidv4(),
              title: '欢迎使用备忘录助手',
              content: '这是一个示例备忘录，您可以点击编辑或删除它。',
              priority: 'medium',
              category: 'other',
              completed: false,
              reminderTime: null,
              isRecurring: false,
              recurringPattern: null,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            }
          ]
          // 保存示例数据
          localStorage.setItem('memos', JSON.stringify(memos.value))
        }
      }
      
      console.log('加载完成，共', memos.value.length, '条备忘录')
    } catch (error) {
      console.error('加载备忘录失败:', error)
      memos.value = [] // 确保有默认值
    } finally {
      isLoading.value = false
    }
  }

  // 保存备忘录数据
  const saveMemos = async () => {
    try {
      if (window.isElectron) {
        const { ipcRenderer } = window.require("electron");
        // 将响应式数组转换为纯数据对象，避免克隆错误
        const plainMemos = JSON.parse(JSON.stringify(memos.value));
        await ipcRenderer.invoke("save-memos", plainMemos);
      } else {
        localStorage.setItem("memos", JSON.stringify(memos.value));
      }
    } catch (error) {
      console.error("保存备忘录失败:", error);
      throw error;
    }
  };

  // 添加备忘录
  const addMemo = async (memoData) => {
    try {
      const newMemo = {
        id: uuidv4(),
        title: memoData.title || '',
        content: memoData.content || '',
        priority: memoData.priority || 'medium',
        category: memoData.category || 'other',
        completed: false,
        reminderTime: memoData.reminderTime || null,
        isRecurring: memoData.isRecurring || false,
        recurringPattern: memoData.recurringPattern || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
      
      console.log('添加新备忘录:', newMemo)
      
      // 添加到数组开头
      memos.value.unshift(newMemo)
      
      // 保存数据
      await saveMemos()
      
      // 如果设置了提醒，注册提醒
      if (newMemo.reminderTime) {
        await setReminder(newMemo)
      }
      
      console.log('备忘录添加成功，当前总数:', memos.value.length)
      return newMemo
    } catch (error) {
      console.error('添加备忘录失败:', error)
      throw error
    }
  }

  // 更新备忘录
  const updateMemo = async (id, updates) => {
    const index = memos.value.findIndex((memo) => memo.id === id)
    if (index !== -1) {
      const oldMemo = memos.value[index]
      
      // 直接更新属性，保持响应式
      Object.keys(updates).forEach(key => {
        memos.value[index][key] = updates[key]
      })
      memos.value[index].updatedAt = new Date().toISOString()
      
      try {
        await saveMemos()
        
        // 更新提醒设置
        if (updates.reminderTime !== undefined) {
          if (updates.reminderTime) {
            await setReminder(memos.value[index])
          } else {
            await cancelReminder(id)
          }
        }
        
        return memos.value[index]
      } catch (error) {
        // 如果保存失败，回滚数据
        memos.value[index] = oldMemo
        throw error
      }
    }
    return null
  }

  // 删除备忘录
  const deleteMemo = async (id) => {
    const index = memos.value.findIndex((memo) => memo.id === id);
    if (index !== -1) {
      // 取消提醒
      await cancelReminder(id);

      memos.value.splice(index, 1);
      await saveMemos();
    }
  };

  // 切换完成状态
  const toggleComplete = async (id) => {
    const index = memos.value.findIndex((memo) => memo.id === id)
    if (index !== -1) {
      // 直接更新状态，保持响应式
      memos.value[index].completed = !memos.value[index].completed
      memos.value[index].updatedAt = new Date().toISOString()
      
      try {
        // 保存更改
        await saveMemos()
        return memos.value[index]
      } catch (error) {
        // 如果保存失败，回滚状态
        memos.value[index].completed = !memos.value[index].completed
        throw error
      }
    }
    return null
  }

  // 设置提醒
  const setReminder = async (memo) => {
    if (window.isElectron && memo.reminderTime) {
      try {
        const { ipcRenderer } = window.require("electron");
        // 确保传递纯数据对象
        const reminderData = {
          id: memo.id,
          title: memo.title,
          content: memo.content || "",
          reminderTime: memo.reminderTime,
          isRecurring: memo.isRecurring || false,
          recurringPattern: memo.recurringPattern || null,
        };
        await ipcRenderer.invoke("set-reminder", reminderData);
      } catch (error) {
        console.error("设置提醒失败:", error);
      }
    }
  };

  // 取消提醒
  const cancelReminder = async (id) => {
    if (window.isElectron) {
      try {
        const { ipcRenderer } = window.require("electron");
        await ipcRenderer.invoke("cancel-reminder", id);
      } catch (error) {
        console.error("取消提醒失败:", error);
      }
    }
  };

  // 设置过滤器
  const setFilter = (filter) => {
    currentFilter.value = filter;
  };

  // 设置搜索关键词
  const setSearchKeyword = (keyword) => {
    searchKeyword.value = keyword;
  };

  // 根据ID获取备忘录
  const getMemoById = (id) => {
    return memos.value.find((memo) => memo.id === id);
  };

  return {
    memos,
    isLoading,
    currentFilter,
    searchKeyword,
    filteredMemos,
    stats,
    loadMemos,
    addMemo,
    updateMemo,
    deleteMemo,
    toggleComplete,
    setFilter,
    setSearchKeyword,
    getMemoById,
  };
});
