import { defineStore } from "pinia";
import { ref, computed, watchEffect } from "vue";
import { v4 as uuidv4 } from "uuid";
import dayjs from "dayjs";

export const useMemoStore = defineStore("memo", () => {
  // 备忘录数据
  const memos = ref([]);
  const isLoading = ref(false);

  // 过滤器状态
  const currentFilter = ref("all");
  const searchKeyword = ref("");

  // 创建默认示例数据
  const createDefaultMemos = async () => {
    const now = new Date()
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    
    console.log('=== 创建默认示例数据 ===')
    console.log('今天:', now.toISOString())
    console.log('昨天:', yesterday.toISOString())
    
    memos.value = [
      {
        id: uuidv4(),
        title: '欢迎使用备忘录助手',
        content: '这是一个示例备忘录，您可以点击编辑或删除它。',
        priority: 'medium',
        category: 'other',
        completed: false, // 确保是布尔值
        reminderTime: null,
        isRecurring: false,
        recurringPattern: null,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      },
      {
        id: uuidv4(),
        title: '重要任务',
        content: '这是一个高优先级的任务。',
        priority: 'high',
        category: 'work',
        completed: false, // 确保是布尔值
        reminderTime: null,
        isRecurring: false,
        recurringPattern: null,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      },
      {
        id: uuidv4(),
        title: '已完成的任务',
        content: '这个任务已经完成了。',
        priority: 'low',
        category: 'personal',
        completed: true, // 确保是布尔值
        reminderTime: null,
        isRecurring: false,
        recurringPattern: null,
        createdAt: yesterday.toISOString(),
        updatedAt: now.toISOString()
      },
      {
        id: uuidv4(),
        title: '今天的任务',
        content: '这是今天创建的任务。',
        priority: 'medium',
        category: 'work',
        completed: false, // 确保是布尔值
        reminderTime: null,
        isRecurring: false,
        recurringPattern: null,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      },
      {
        id: uuidv4(),
        title: '今天已完成的任务',
        content: '这是今天完成的任务。',
        priority: 'high',
        category: 'personal',
        completed: true, // 确保是布尔值
        reminderTime: null,
        isRecurring: false,
        recurringPattern: null,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      }
    ]
    
    // 验证数据类型
    console.log('创建的示例数据:')
    memos.value.forEach((memo, index) => {
      console.log(`  ${index + 1}. ${memo.title}: completed=${memo.completed} (类型: ${typeof memo.completed})`)
    })
    
    // 保存示例数据
    localStorage.setItem('memos', JSON.stringify(memos.value))
    console.log('已保存到 localStorage')
    console.log('=== 示例数据创建完成 ===')
  }

  // 获取过滤后的备忘录
  const filteredMemos = computed(() => {
    // 强制依赖当前过滤器和数据
    const filter = currentFilter.value
    const memosData = memos.value
    const keyword = searchKeyword.value
    
    console.log('=== 过滤器计算开始 ===')
    console.log('当前过滤器:', filter)
    console.log('原始数据数量:', memosData?.length || 0)
    
    // 确保 memos.value 是一个数组
    if (!Array.isArray(memosData)) {
      console.log('备忘录数据未初始化，返回空数组')
      return []
    }
    
    let filtered = memosData;
    console.log('初始数据详情:', filtered.map(m => ({ 
      title: m.title, 
      completed: m.completed, 
      completedType: typeof m.completed,
      priority: m.priority, 
      createdAt: m.createdAt?.substring(0, 10) || 'unknown'
    })))

    // 根据搜索关键词过滤
    if (keyword) {
      const keywordLower = keyword.toLowerCase();
      filtered = filtered.filter(
        (memo) =>
          memo.title.toLowerCase().includes(keywordLower) ||
          memo.content.toLowerCase().includes(keywordLower)
      );
      console.log('按搜索关键词过滤后:', filtered.length, '条')
    }

    // 根据过滤器过滤
    let result;
    const today = dayjs();
    console.log('今天的日期:', today.format('YYYY-MM-DD'))
    
    switch (filter) {
      case "today":
        console.log('=== 今天过滤器逻辑 ===')
        result = filtered.filter((memo) => {
          const memoDate = dayjs(memo.createdAt)
          const isToday = memoDate.isSame(today, "day")
          console.log(`  ${memo.title}: 创建时间=${memoDate.format('YYYY-MM-DD')}, 是否今天=${isToday}`)
          return isToday
        });
        console.log('今天的备忘录:', result.length, '条')
        break;
      case "week":
        const weekAgo = today.subtract(7, "day")
        console.log('一周前的日期:', weekAgo.format('YYYY-MM-DD'))
        result = filtered.filter((memo) => {
          const memoDate = dayjs(memo.createdAt)
          const isThisWeek = memoDate.isAfter(weekAgo)
          console.log(`  ${memo.title}: 创建时间=${memoDate.format('YYYY-MM-DD')}, 是否本周=${isThisWeek}`)
          return isThisWeek
        });
        console.log('本周的备忘录:', result.length, '条')
        break;
      case "important":
        console.log('=== 重要过滤器逻辑 ===')
        result = filtered.filter((memo) => {
          const isImportant = memo.priority === "high"
          console.log(`  ${memo.title}: priority=${memo.priority}, 是否重要=${isImportant}`)
          return isImportant
        });
        console.log('重要的备忘录:', result.length, '条')
        break;
      case "completed":
        console.log('=== 已完成过滤器逻辑 ===')
        console.log('过滤已完成任务，原始数据:', filtered.map(m => ({ 
          title: m.title, 
          completed: m.completed, 
          type: typeof m.completed,
          value: String(m.completed)
        })))
        result = filtered.filter((memo) => {
          // 严格检查完成状态
          const isCompleted = memo.completed === true || memo.completed === 'true' || memo.completed === 1
          console.log(`  ${memo.title}: completed=${memo.completed} (类型: ${typeof memo.completed}), 转换结果: ${isCompleted}`)
          return isCompleted
        });
        console.log('已完成的备忘录:', result.length, '条')
        console.log('已完成的备忘录详情:', result.map(m => ({ title: m.title, completed: m.completed })))
        break;
      default:
        result = filtered;
        console.log('所有备忘录:', result.length, '条')
        break;
    }
    
    console.log('=== 过滤器计算结束 ===')
    console.log('过滤后的备忘录数量:', result.length)
    
    // 添加排序逻辑：未完成的排在前面，然后按优先级排序，最后按更新时间排序
    console.log('=== 开始排序 ===')
    const priorityOrder = { 'high': 3, 'medium': 2, 'low': 1 }
    
    const sortedResult = result.sort((a, b) => {
      // 首先按完成状态排序（未完成的排在前面）
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1
      }
      
      // 然后按优先级排序（高优先级在前）
      const priorityDiff = (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0)
      if (priorityDiff !== 0) {
        return priorityDiff
      }
      
      // 最后按更新时间倒序（最新的在前）
      return new Date(b.updatedAt) - new Date(a.updatedAt)
    })
    
    console.log('排序后的备忘录:', sortedResult.map(m => ({ 
      title: m.title, 
      priority: m.priority, 
      completed: m.completed,
      updatedAt: m.updatedAt?.substring(0, 10) 
    })))
    console.log('=== 排序完成 ===')
    
    console.log('最终返回的备忘录数量:', sortedResult.length)
    console.log('最终返回的备忘录:', sortedResult.map(m => m.title))
    return sortedResult;
  });

  // 获取统计数据 - 强制响应式更新
  const stats = computed(() => {
    // 确保 memos.value 是一个数组
    const memosArray = memos.value;
    if (!Array.isArray(memosArray)) {
      console.log('stats计算: memos不是数组，返回默认值')
      return {
        total: 0,
        completed: 0,
        today: 0,
        important: 0
      }
    }
    
    console.log('stats计算开始: 当前数据量=', memosArray.length)
    console.log('当前过滤器:', currentFilter.value) // 确保依赖当前过滤器
    
    const total = memosArray.length
    const completed = memosArray.filter((memo) => memo.completed === true).length
    const today = memosArray.filter((memo) =>
      dayjs(memo.createdAt).isSame(dayjs(), "day")
    ).length
    const important = memosArray.filter((memo) => memo.priority === "high").length
    
    const result = {
      total,
      completed,
      today,
      important
    }
    
    console.log('stats计算结果:', result)
    return result
  });

  // 加载备忘录数据
  const loadMemos = async () => {
    isLoading.value = true
    try {
      console.log('开始加载备忘录数据...')
      console.log('当前环境:', window.isElectron ? 'Electron' : '浏览器')
      
      if (window.isElectron) {
        const { ipcRenderer } = window.require('electron')
        const data = await ipcRenderer.invoke('load-memos')
        console.log('从主进程加载数据:', data)
        console.log('主进程数据类型:', typeof data, '是否为数组:', Array.isArray(data))
        memos.value = Array.isArray(data) ? data : []
        console.log('设置后的 memos.value 数量:', memos.value.length)
      } else {
        // 浏览器环境下使用localStorage
        const data = localStorage.getItem('memos')
        console.log('从 localStorage 加载数据:', data)
        console.log('localStorage 数据类型:', typeof data)
        
        if (data) {
          const parsedData = JSON.parse(data)
          console.log('解析后的数据:', parsedData)
          console.log('解析数据类型:', typeof parsedData, '是否为数组:', Array.isArray(parsedData))
          
          // 检查数据结构是否正确
          if (Array.isArray(parsedData) && parsedData.length > 0) {
            console.log('数据结构正确，进行数据迁移')
            // 数据迁移：确保 completed字段是布尔值
            const migratedData = parsedData.map(memo => ({
              ...memo,
              completed: Boolean(memo.completed),
              priority: memo.priority || 'medium',
              category: memo.category || 'other'
            }))
            
            memos.value = migratedData
            console.log('从 localStorage 加载现有数据:', migratedData.length, '条')
            console.log('数据迁移后的第一条记录:', migratedData[0])
          } else if (Array.isArray(parsedData) && parsedData.length === 0) {
            console.log('localStorage 中数据为空数组，不创建示例数据')
            memos.value = []
          } else {
            console.log('localStorage 中的数据格式不正确，重新创建示例数据')
            // 清除错误数据
            localStorage.removeItem('memos')
            // 创建新的示例数据
            await createDefaultMemos()
          }
        } else {
          // 初次使用，创建一些示例数据
          console.log('初次使用，创建示例数据')
          await createDefaultMemos()
        }
      }
      
      console.log('加载完成，共', memos.value.length, '条备忘录')
      console.log('备忘录详情:', memos.value.map(m => ({ title: m.title, completed: m.completed, priority: m.priority })))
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
      console.log('开始保存备忘录数据，当前数量:', memos.value.length)
      console.log('要保存的数据:', memos.value.map(m => ({ id: m.id, title: m.title })))
      
      if (window.isElectron) {
        const { ipcRenderer } = window.require("electron");
        // 将响应式数组转换为纯数据对象，避免克隆错误
        const plainMemos = JSON.parse(JSON.stringify(memos.value));
        console.log('转换为纯数据对象，数量:', plainMemos.length)
        
        const result = await ipcRenderer.invoke("save-memos", plainMemos);
        console.log('主进程保存结果:', result)
      } else {
        console.log('使用 localStorage 保存数据')
        const dataToSave = JSON.stringify(memos.value)
        console.log('序列化后的数据长度:', dataToSave.length)
        localStorage.setItem("memos", dataToSave);
        
        // 验证保存的数据
        const saved = localStorage.getItem("memos")
        const parsed = JSON.parse(saved)
        console.log('验证保存结果，数量:', parsed.length)
      }
      
      console.log('保存备忘录数据成功')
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
      console.log('当前备忘录数量（添加前）:', memos.value.length)
      
      // 添加到数组开头
      memos.value.unshift(newMemo)
      
      console.log('添加到数组后，当前备忘录数量:', memos.value.length)
      console.log('添加后的数组内容:', memos.value.map(m => ({ id: m.id, title: m.title })))
      
      // 保存数据
      console.log('开始保存数据...')
      await saveMemos()
      console.log('保存数据完成')
      
      // 验证保存后数据是否还存在
      console.log('保存后验证，当前备忘录数量:', memos.value.length)
      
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
      const oldMemo = { ...memos.value[index] }
      
      // 检查提醒相关字段是否发生变化
      const reminderFieldsChanged = (
        updates.reminderTime !== undefined || 
        updates.isRecurring !== undefined || 
        updates.recurringPattern !== undefined
      )
      
      // 检查完成状态是否发生变化
      const completedChanged = updates.completed !== undefined && updates.completed !== oldMemo.completed
      
      console.log('更新备忘录:', id, '变更字段:', Object.keys(updates))
      console.log('提醒字段是否变化:', reminderFieldsChanged)
      console.log('完成状态是否变化:', completedChanged)
      
      // 直接更新属性，保持响应式
      Object.keys(updates).forEach(key => {
        memos.value[index][key] = updates[key]
      })
      memos.value[index].updatedAt = new Date().toISOString()
      
      try {
        await saveMemos()
        
        // 如果提醒相关字段发生变化，需要重新设置提醒
        if (reminderFieldsChanged) {
          console.log('检测到提醒字段变化，重新设置提醒')
          
          // 先取消原有提醒
          await cancelReminder(id)
          
          // 如果有新的提醒设置且未完成，则设置新提醒
          const updatedMemo = memos.value[index]
          if (updatedMemo.reminderTime && !updatedMemo.completed) {
            console.log('设置新的提醒:', {
              time: updatedMemo.reminderTime,
              isRecurring: updatedMemo.isRecurring,
              pattern: updatedMemo.recurringPattern
            })
            await setReminder(updatedMemo)
          } else {
            console.log('不需要设置提醒，原因:', {
              hasReminderTime: !!updatedMemo.reminderTime,
              isCompleted: updatedMemo.completed
            })
          }
        }
        
        // 如果只是完成状态发生变化（不涉及提醒时间修改）
        if (completedChanged && !reminderFieldsChanged) {
          console.log('检测到完成状态变化，更新提醒状态')
          
          if (updates.completed) {
            // 已完成，取消所有提醒
            console.log('备忘录已完成，取消提醒')
            await cancelReminder(id)
          } else {
            // 从完成改为未完成，重新设置提醒
            const updatedMemo = memos.value[index]
            if (updatedMemo.reminderTime) {
              console.log('备忘录重新激活，重新设置提醒')
              await setReminder(updatedMemo)
            }
          }
        }
        
        console.log('备忘录更新完成:', {
          id: id,
          title: memos.value[index].title,
          reminderTime: memos.value[index].reminderTime,
          isRecurring: memos.value[index].isRecurring,
          completed: memos.value[index].completed
        })
        
        return memos.value[index]
      } catch (error) {
        // 如果保存失败，回滚数据
        console.error('保存失败，回滚数据:', error)
        memos.value[index] = oldMemo
        throw error
      }
    }
    return null
  }

  // 删除备忘录
  const deleteMemo = async (id) => {
    console.log('开始删除备忘录:', id)
    console.log('删除前数据量:', memos.value.length)
    
    const index = memos.value.findIndex((memo) => memo.id === id);
    if (index !== -1) {
      const deletedMemo = memos.value[index]
      console.log('找到要删除的备忘录:', {
        title: deletedMemo.title,
        index: index,
        hasReminder: !!deletedMemo.reminderTime,
        isRecurring: deletedMemo.isRecurring
      })
      
      // 先取消提醒（在删除数据之前）
      if (deletedMemo.reminderTime) {
        console.log('删除备忘录时取消其提醒')
        await cancelReminder(id);
      }

      // 从数组中删除
      memos.value.splice(index, 1);
      console.log('删除后数据量:', memos.value.length)
      
      // 保存数据
      await saveMemos();
      
      console.log('删除完成，最终数据量:', memos.value.length)
      return true
    } else {
      console.log('未找到要删除的备忘录:', id)
      return false
    }
  };

  // 切换完成状态
  const toggleComplete = async (id) => {
    const index = memos.value.findIndex((memo) => memo.id === id)
    if (index !== -1) {
      // 直接更新状态，保持响应式
      const wasCompleted = memos.value[index].completed
      const newCompleted = !memos.value[index].completed
      
      console.log('切换完成状态:', {
        id: id,
        title: memos.value[index].title,
        from: wasCompleted,
        to: newCompleted
      })
      
      memos.value[index].completed = newCompleted
      memos.value[index].updatedAt = new Date().toISOString()
      
      try {
        // 保存更改
        await saveMemos()
        
        // 根据新的完成状态更新提醒
        const memo = memos.value[index]
        
        if (newCompleted) {
          // 从未完成改为已完成，取消所有提醒
          console.log('备忘录已完成，取消所有提醒')
          await cancelReminder(id)
        } else {
          // 从已完成改为未完成，重新设置提醒
          if (memo.reminderTime) {
            console.log('备忘录重新激活，重新设置提醒:', {
              reminderTime: memo.reminderTime,
              isRecurring: memo.isRecurring,
              recurringPattern: memo.recurringPattern
            })
            await setReminder(memo)
          } else {
            console.log('备忘录没有设置提醒时间，不需要重新设置提醒')
          }
        }
        
        console.log('完成状态切换成功:', {
          id: id,
          completed: memo.completed,
          hasReminder: !!memo.reminderTime
        })
        
        return memos.value[index]
      } catch (error) {
        // 如果保存失败，回滚状态
        console.error('切换完成状态失败，回滚状态:', error)
        memos.value[index].completed = wasCompleted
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
    console.log('设置过滤器从', currentFilter.value, '到', filter)
    currentFilter.value = filter
    console.log('过滤器已更新，当前值:', currentFilter.value)
    
    // 强制触发响应性更新
    console.log('强制触发filteredMemos重新计算')
  }

  // 添加监听器来调试响应性
  watchEffect(() => {
    console.log('watchEffect触发: 当前过滤器=', currentFilter.value, ', 数据量=', memos.value.length)
  })

  // 设置搜索关键词
  const setSearchKeyword = (keyword) => {
    searchKeyword.value = keyword;
  };

  // 根据ID获取备忘录
  const getMemoById = (id) => {
    return memos.value.find((memo) => memo.id === id);
  };

  // 验证数据持久化的函数
  const verifyPersistence = async () => {
    console.log('=== 验证数据持久化 ===')
    console.log('当前内存中的数据数量:', memos.value.length)
    
    if (window.isElectron) {
      try {
        const { ipcRenderer } = window.require('electron')
        const savedData = await ipcRenderer.invoke('load-memos')
        console.log('从文件加载的数据数量:', savedData ? savedData.length : 0)
        
        if (savedData && Array.isArray(savedData)) {
          console.log('文件中的数据:')
          savedData.forEach((memo, index) => {
            console.log(`  ${index + 1}. ${memo.title} - 完成状态: ${memo.completed}`)
          })
        } else {
          console.log('文件中没有有效数据')
        }
      } catch (error) {
        console.error('验证主进程数据失败:', error)
      }
    } else {
      try {
        const stored = localStorage.getItem('memos')
        if (stored) {
          const parsed = JSON.parse(stored)
          console.log('localStorage 中的数据数量:', parsed.length)
          console.log('localStorage 中的数据:')
          parsed.forEach((memo, index) => {
            console.log(`  ${index + 1}. ${memo.title} - 完成状态: ${memo.completed}`)
          })
        } else {
          console.log('localStorage 中没有数据')
        }
      } catch (error) {
        console.error('验证 localStorage 数据失败:', error)
      }
    }
    console.log('=== 验证结束 ===')
  }
  
  // 暴露验证函数到全局
  window.verifyMemoPersistence = verifyPersistence

  // 调试工具函数
  const debugStorage = () => {
    console.log('=== 存储调试信息 ===')
    console.log('当前环境:', window.isElectron ? 'Electron' : '浏览器')
    console.log('当前 memos.value 数量:', memos.value.length)
    console.log('当前 memos.value 内容:', memos.value.map(m => ({ id: m.id, title: m.title, completed: m.completed })))
    
    if (!window.isElectron) {
      const stored = localStorage.getItem('memos')
      if (stored) {
        const parsed = JSON.parse(stored)
        console.log('localStorage 中的数据数量:', parsed.length)
        console.log('localStorage 中的数据:', parsed.map(m => ({ id: m.id, title: m.title, completed: m.completed })))
      } else {
        console.log('localStorage 中没有数据')
      }
    }
    console.log('=== 调试信息结束 ===')
  }
  
  // 暴露调试函数到全局
  window.debugMemoStorage = debugStorage

  return {
    memos,
    isLoading,
    currentFilter,
    searchKeyword,
    filteredMemos,
    stats,
    loadMemos,
    createDefaultMemos,
    addMemo,
    updateMemo,
    deleteMemo,
    toggleComplete,
    setFilter,
    setSearchKeyword,
    getMemoById,
    debugStorage, // 添加调试函数
    verifyPersistence, // 添加验证函数
  };
});
