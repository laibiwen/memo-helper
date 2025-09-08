<template>
  <div class="modal-overlay active" @click="handleOverlayClick">
    <div class="modal" @click.stop>
      <div class="modal-header">
        <h3>{{ title }}</h3>
        <button class="modal-close" @click="$emit('cancel')">&times;</button>
      </div>
      <div class="modal-body">
        <p>{{ message }}</p>
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary" @click="$emit('confirm')">确定</button>
        <button class="btn btn-secondary" @click="$emit('cancel')">取消</button>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    default: '确认操作'
  },
  message: {
    type: String,
    default: '确定要执行此操作吗？'
  }
})

const emit = defineEmits(['confirm', 'cancel'])

const handleOverlayClick = () => {
  // 点击遮罩层关闭模态框
  emit('cancel')
}
</script>