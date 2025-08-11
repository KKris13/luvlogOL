<template>
  <q-page class="wish-page">
    <!-- 筛选器 -->
    <div class="filter-section">
      <q-select
        v-model="userFilter"
        :options="userFilterOptions"
        label="按创建者筛选"
        outlined
        dense
        class="user-filter-select"
        clearable
        behavior="menu"
      />
    </div>

    <!-- 愿望列表 -->
    <div class="content-section">
      <div v-if="filteredWishes.length === 0" class="empty-state">
        <q-icon name="star" class="empty-icon" />
        <p class="empty-text">还没有愿望记录</p>
        <p class="empty-hint">点击右上角 + 号添加心愿清单吧</p>
      </div>

      <div v-else class="wish-list">
        <div
          v-for="wish in filteredWishes"
          :key="wish.id"
          :class="['wish-card', { 'wish-completed': wish.completed }]"
        >
          <div class="wish-content">
            <div class="wish-header">
              <q-checkbox
                :model-value="wish.completed"
                @update:model-value="toggleWish(wish.id)"
                color="primary"
                class="wish-checkbox"
              />
              <div class="wish-info">
                <div :class="['wish-title', { 'wish-title-completed': wish.completed }]">
                  {{ wish.title }}
                </div>
                <div :class="['wish-description', { 'wish-description-completed': wish.completed }]">
                  {{ wish.description }}
                </div>
              </div>
            </div>

            <div class="wish-meta">
              <div class="meta-left">
                <div class="difficulty-badge">
                  <q-chip
                    :style="{ backgroundColor: getDifficultyColor(wish.difficulty), color: 'white' }"
                    size="sm"
                    class="difficulty-chip"
                  >
                    {{ getDifficultyLabel(wish.difficulty) }}
                  </q-chip>
                </div>
                <div class="creator-info">
                  <div class="creator-avatar" :style="{ backgroundColor: getCreator(wish.creator_id)?.color || '#ff9a9e' }">
                    {{ getCreator(wish.creator_id)?.avatar || '👤' }}
                  </div>
                  <span class="creator-name">{{ getCreator(wish.creator_id)?.name || '未知用户' }} 创建</span>
                </div>
              </div>
              <div class="wish-dates">
                <span class="date-text">{{ formatDate(wish.created_at) }}</span>
                <span v-if="wish.completed && wish.completed_at" class="completed-text">
                  · 已完成
                </span>
              </div>
            </div>
          </div>

          <div class="wish-actions">
            <q-btn flat dense color="primary" @click="editWish(wish)" class="action-btn">
              编辑
            </q-btn>
            <q-btn flat dense color="negative" @click="deleteWish(wish.id)" class="action-btn">
              删除
            </q-btn>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加/编辑对话框 -->
    <q-dialog v-model="showAddDialog" persistent class="wish-dialog">
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">{{ editingWish ? '编辑愿望' : '添加愿望' }}</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <q-input
            v-model="wishForm.title"
            label="愿望标题"
            outlined
            class="form-input"
          />

          <q-input
            v-model="wishForm.description"
            label="愿望描述"
            type="textarea"
            rows="3"
            outlined
            class="form-input"
          />

          <div class="difficulty-section">
            <div class="section-label">实现难度</div>
            <div class="difficulty-options">
              <div
                v-for="option in difficultyOptions"
                :key="option.value"
                :class="['difficulty-option', { 'difficulty-selected': wishForm.difficulty === option.value }]"
                @click="wishForm.difficulty = option.value"
              >
                <div class="difficulty-dot" :style="{ backgroundColor: getDifficultyColor(option.value) }"></div>
                <span class="difficulty-text">{{ option.label }}</span>
              </div>
            </div>
          </div>
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="取消" @click="closeDialog" class="cancel-btn" />
          <q-btn
            label="保存"
            color="primary"
            @click="saveWish"
            class="save-btn"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script>
import { defineComponent, ref, computed, onMounted, onUnmounted } from 'vue'
import { useWishStore } from '../stores/wish'
import { useAuthStore } from '../stores/auth'
import { useQuasar } from 'quasar'

export default defineComponent({
  name: 'WishPage',
  setup() {
    const wishStore = useWishStore()
    const authStore = useAuthStore()
    const $q = useQuasar()
    const showAddDialog = ref(false)
    const editingWish = ref(null)
    const userFilter = ref(null)

    const wishForm = ref({
      title: '',
      description: '',
      difficulty: 'medium'
    })

    // 难度选项
    const difficultyOptions = [
      { label: '简单', value: 'easy' },
      { label: '中等', value: 'medium' },
      { label: '困难', value: 'hard' }
    ]

    // 获取创建者信息
    const getCreator = (creatorId) => {
      if (!authStore.couple) return null
      if (creatorId === 'user1') {
        return {
          id: 'user1',
          ...authStore.couple.user1_profile
        }
      } else if (creatorId === 'user2') {
        return {
          id: 'user2',
          ...authStore.couple.user2_profile
        }
      }
      return null
    }

    // 用户筛选选项
    const userFilterOptions = computed(() => {
      if (!authStore.couple) return []
      return [
        {
          label: `${authStore.couple.user1_profile.avatar} ${authStore.couple.user1_profile.name}`,
          value: 'user1'
        },
        {
          label: `${authStore.couple.user2_profile.avatar} ${authStore.couple.user2_profile.name}`,
          value: 'user2'
        }
      ]
    })

    // 筛选后的愿望列表
    const filteredWishes = computed(() => {
      if (!wishStore.wishes || !Array.isArray(wishStore.wishes)) {
        return []
      }

      let filtered = [...wishStore.wishes]

      // 按用户筛选
      if (userFilter.value) {
        const userValue = userFilter.value.value || userFilter.value
        filtered = filtered.filter(wish => wish.creator_id === userValue)
      }

      return filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    })

    // 获取难度标签
    const getDifficultyLabel = (difficulty) => {
      const option = difficultyOptions.find(opt => opt.value === difficulty)
      return option ? option.label : '中等'
    }

    // 获取难度颜色
    const getDifficultyColor = (difficulty) => {
      const colors = {
        easy: '#4caf50',
        medium: '#ff9800',
        hard: '#f44336'
      }
      return colors[difficulty] || '#ff9800'
    }

    // 格式化日期
    const formatDate = (dateString) => {
      const date = new Date(dateString)
      return date.toLocaleDateString('zh-CN', {
        month: 'short',
        day: 'numeric'
      })
    }

    // 切换愿望完成状态
    const toggleWish = async (id) => {
      try {
        await wishStore.toggleWish(id)
      } catch (error) {
        $q.notify({
          type: 'negative',
          message: '更新失败：' + error.message,
          position: 'top'
        })
      }
    }

    // 保存愿望
    const saveWish = async () => {
      if (!wishForm.value.title.trim() || !wishForm.value.description.trim()) {
        $q.notify({
          type: 'warning',
          message: '请填写愿望标题和描述',
          position: 'top'
        })
        return
      }

      if (!authStore.currentProfile) {
        $q.notify({
          type: 'warning',
          message: '请先选择当前用户身份',
          position: 'top'
        })
        return
      }

      try {
        const wishData = {
          ...wishForm.value,
          creator_id: authStore.currentProfile.id
        }

        if (editingWish.value) {
          await wishStore.updateWish(editingWish.value.id, wishData)
        } else {
          await wishStore.addWish(wishData)
        }

        closeDialog()

        $q.notify({
          type: 'positive',
          message: editingWish.value ? '愿望更新成功' : '愿望添加成功',
          position: 'top'
        })
      } catch (error) {
        $q.notify({
          type: 'negative',
          message: '保存失败：' + error.message,
          position: 'top'
        })
      }
    }

    // 编辑愿望
    const editWish = (wish) => {
      editingWish.value = wish
      wishForm.value = {
        title: wish.title,
        description: wish.description,
        difficulty: wish.difficulty || 'medium'
      }
      showAddDialog.value = true
    }

    // 删除愿望
    const deleteWish = async (id) => {
      $q.dialog({
        title: '确认删除',
        message: '确定要删除这个愿望吗？',
        cancel: true,
        persistent: true
      }).onOk(async () => {
        try {
          await wishStore.deleteWish(id)
          $q.notify({
            type: 'positive',
            message: '愿望删除成功',
            position: 'top'
          })
        } catch (error) {
          $q.notify({
            type: 'negative',
            message: '删除失败：' + error.message,
            position: 'top'
          })
        }
      })
    }

    // 关闭对话框
    const closeDialog = () => {
      showAddDialog.value = false
      editingWish.value = null
      wishForm.value = {
        title: '',
        description: '',
        difficulty: 'medium'
      }
    }

    // 监听全局添加事件
    const handleGlobalAdd = () => {
      showAddDialog.value = true
    }

    onMounted(async () => {
      window.addEventListener('add-item', handleGlobalAdd)

      // 加载愿望数据
      if (authStore.isAuthenticated && authStore.isProfileSelected) {
        await wishStore.loadFromDatabase()
      }
    })

    onUnmounted(() => {
      window.removeEventListener('add-item', handleGlobalAdd)
    })

    return {
      filteredWishes,
      showAddDialog,
      editingWish,
      userFilter,
      wishForm,
      difficultyOptions,
      userFilterOptions,
      getCreator,
      getDifficultyLabel,
      getDifficultyColor,
      formatDate,
      toggleWish,
      saveWish,
      editWish,
      deleteWish,
      closeDialog
    }
  }
})
</script>

<style scoped>
.wish-page {
  background-color: #f7f7f7;
  min-height: 100vh;
}

/* 筛选器部分 */
.filter-section {
  background: white;
  padding: 16px;
  margin-bottom: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.user-filter-select {
  width: 100%;
}

/* 内容区域 */
.content-section {
  padding: 16px;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  background: white;
  border-radius: 12px;
  margin-top: 20px;
}

.empty-icon {
  font-size: 64px;
  color: #ddd;
  margin-bottom: 16px;
}

.empty-text {
  font-size: 16px;
  color: #666;
  margin: 0 0 8px 0;
}

.empty-hint {
  font-size: 14px;
  color: #999;
  margin: 0;
}

/* 愿望列表 */
.wish-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 20px;
}

.wish-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
}

.wish-card:active {
  transform: scale(0.98);
}

.wish-completed {
  opacity: 0.7;
  background-color: #f9f9f9;
}

.wish-content {
  margin-bottom: 12px;
}

.wish-header {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 12px;
}

.wish-checkbox {
  margin-top: 2px;
}

.wish-info {
  flex: 1;
}

.wish-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
  line-height: 1.4;
}

.wish-title-completed {
  text-decoration: line-through;
  color: #999;
}

.wish-description {
  font-size: 14px;
  color: #666;
  line-height: 1.5;
}

.wish-description-completed {
  text-decoration: line-through;
  color: #999;
}

.wish-meta {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
}

.meta-left {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.difficulty-badge {
  flex-shrink: 0;
}

.difficulty-chip {
  font-size: 11px;
  height: 20px;
}

.difficulty-chip .q-chip__content {
  color: white !important;
}

.difficulty-chip :deep(.q-chip__content) {
  color: white !important;
  background-color: inherit !important;
}

.creator-info {
  display: flex;
  align-items: center;
  gap: 6px;
}

.creator-avatar {
  width: 20px;
  height: 20px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  color: white;
}

.creator-name {
  font-size: 12px;
  color: #666;
}

.wish-dates {
  font-size: 12px;
  color: #999;
  text-align: right;
}

.date-text {
  color: #999;
}

.completed-text {
  color: #4caf50;
  font-weight: 500;
}

/* 操作按钮 */
.wish-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid #f0f0f0;
}

.action-btn {
  font-size: 13px;
  padding: 4px 12px;
}

/* 对话框样式 */
.dialog-card {
  width: 90vw;
  max-width: 400px;
  border-radius: 16px;
}

.dialog-header {
  padding: 20px 20px 0 20px;
}

.dialog-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
  text-align: center;
}

.dialog-content {
  padding: 20px;
}

.form-input {
  margin-bottom: 16px;
}

/* 难度选择 */
.difficulty-section {
  margin-bottom: 16px;
}

.section-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 12px;
}

.difficulty-options {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.difficulty-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: #f5f5f5;
}

.difficulty-option:hover {
  background: #e0e0e0;
}

.difficulty-selected {
  background: rgba(255, 154, 158, 0.1);
  border: 2px solid #ff9a9e;
}

.difficulty-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.difficulty-text {
  font-size: 14px;
  color: #333;
}

/* 对话框操作 */
.dialog-actions {
  padding: 0 20px 20px 20px;
  justify-content: space-between;
}

.cancel-btn {
  color: #999;
}

.save-btn {
  background: linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%);
  color: white;
  border-radius: 20px;
  padding: 8px 24px;
}
</style>