<template>
  <q-page class="anniversary-page">
    <!-- 最近纪念日倒计时卡片 -->
    <div v-if="nextAnniversary" class="countdown-section">
      <div class="countdown-card">
        <div class="countdown-content">
          <div class="countdown-title">{{ nextAnniversary.name }}</div>
          <div class="countdown-number">
            {{ Math.abs(getDaysUntil(nextAnniversary.date)) }}
          </div>
          <div class="countdown-text">
            {{ getCountdownText(nextAnniversary.date) }}
          </div>
          <div class="countdown-date">
            {{ formatDate(nextAnniversary.date) }}
          </div>
          <!-- 纪念日照片 -->
          <div v-if="nextAnniversary.photo" class="countdown-photo">
            <img
              :src="nextAnniversary.photo"
              alt="纪念日照片"
              @click="showPhotoDialog(nextAnniversary.photo)"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 纪念日列表 -->
    <div class="content-section">
      <div v-if="sortedAnniversaries.length === 0" class="empty-state">
        <q-icon name="favorite" class="empty-icon" />
        <p class="empty-text">还没有纪念日记录</p>
        <p class="empty-hint">点击右上角 + 号添加重要日子吧</p>
      </div>

      <div v-else class="anniversary-list">
        <div
          v-for="anniversary in sortedAnniversaries"
          :key="anniversary.id"
          class="anniversary-card"
        >
          <div class="anniversary-content">
            <div class="anniversary-header">
              <div class="anniversary-info">
                <div class="anniversary-name">{{ anniversary.name }}</div>
                <div class="anniversary-date">{{ formatDate(anniversary.date) }}</div>
                <div v-if="anniversary.description" class="anniversary-description">
                  {{ anniversary.description }}
                </div>
              </div>
              <div class="anniversary-countdown">
                <div :class="['countdown-days', { 'countdown-future': getDaysUntil(anniversary.date) >= 0 }]">
                  {{ Math.abs(getDaysUntil(anniversary.date)) }}
                </div>
                <div class="countdown-label">
                  {{ getCountdownText(anniversary.date) }}
                </div>
              </div>
            </div>

            <!-- 纪念日照片 -->
            <div v-if="anniversary.photo" class="anniversary-photo">
              <img
                :src="anniversary.photo"
                alt="纪念日照片"
                @click="showPhotoDialog(anniversary.photo)"
              />
            </div>
          </div>

          <div class="anniversary-actions">
            <q-btn flat dense color="primary" @click="editAnniversary(anniversary)" class="action-btn">
              编辑
            </q-btn>
            <q-btn flat dense color="negative" @click="deleteAnniversary(anniversary.id)" class="action-btn">
              删除
            </q-btn>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加/编辑对话框 -->
    <q-dialog v-model="showAddDialog" persistent class="anniversary-dialog">
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">{{ editingAnniversary ? '编辑纪念日' : '添加纪念日' }}</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <q-input
            v-model="anniversaryForm.name"
            label="纪念日名称"
            outlined
            class="form-input"
          />

          <q-input
            v-model="anniversaryForm.date"
            label="日期"
            type="date"
            outlined
            class="form-input"
          />

          <!-- 照片上传 -->
          <div class="photo-section">
            <div class="section-label">纪念照片</div>
            <q-file
              v-model="selectedFile"
              accept="image/*"
              outlined
              label="选择一张照片"
              @update:model-value="handleFileSelect"
              class="photo-upload"
            >
              <template v-slot:prepend>
                <q-icon name="photo_camera" />
              </template>
            </q-file>

            <!-- 照片预览 -->
            <div v-if="anniversaryForm.photo" class="photo-preview">
              <img :src="anniversaryForm.photo" alt="预览" />
              <q-btn
                round
                size="xs"
                color="negative"
                icon="close"
                class="photo-remove-btn"
                @click="removePhoto"
              />
            </div>
          </div>

          <q-input
            v-model="anniversaryForm.description"
            label="描述（可选）"
            type="textarea"
            rows="3"
            outlined
            class="form-input"
          />
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="取消" @click="closeDialog" class="cancel-btn" />
          <q-btn
            label="保存"
            color="primary"
            @click="saveAnniversary"
            :loading="saving"
            class="save-btn"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- 照片查看对话框 -->
    <q-dialog v-model="showPhotoViewDialog" class="photo-view-dialog">
      <q-card class="photo-view-card">
        <q-card-section class="photo-view-content">
          <img :src="currentPhoto" class="photo-view-image" />
        </q-card-section>
        <q-card-actions align="center">
          <q-btn flat label="关闭" @click="showPhotoViewDialog = false" color="white" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script>
import { defineComponent, ref, computed, onMounted, onUnmounted } from 'vue'
import { useAnniversaryStore } from '../stores/anniversary'
import { useAuthStore } from '../stores/auth'
import { DataManager } from '../utils/dataManager'
import { useQuasar } from 'quasar'

export default defineComponent({
  name: 'AnniversaryPage',
  setup() {
    const anniversaryStore = useAnniversaryStore()
    const authStore = useAuthStore()
    const $q = useQuasar()
    const showAddDialog = ref(false)
    const editingAnniversary = ref(null)
    const saving = ref(false)
    const selectedFile = ref(null)
    const showPhotoViewDialog = ref(false)
    const currentPhoto = ref('')

    const anniversaryForm = ref({
      name: '',
      date: '',
      description: '',
      photo: ''
    })

    // 按日期排序的纪念日列表
    const sortedAnniversaries = computed(() => {
      if (!anniversaryStore.anniversaries || !Array.isArray(anniversaryStore.anniversaries)) {
        return []
      }

      return [...anniversaryStore.anniversaries].sort((a, b) => {
        const daysA = Math.abs(getDaysUntil(a.date))
        const daysB = Math.abs(getDaysUntil(b.date))
        return daysA - daysB
      })
    })

    // 最近的纪念日（优先显示即将到来的，如果没有则显示最近过去的）
    const nextAnniversary = computed(() => {
      if (!anniversaryStore.anniversaries || anniversaryStore.anniversaries.length === 0) return null

      // 先找即将到来的纪念日
      const upcoming = anniversaryStore.anniversaries.filter(a => getDaysUntil(a.date) >= 0)
      if (upcoming.length > 0) {
        return upcoming.reduce((closest, current) => {
          const closestDays = getDaysUntil(closest.date)
          const currentDays = getDaysUntil(current.date)
          return currentDays < closestDays ? current : closest
        })
      }

      // 如果没有即将到来的，找最近过去的
      const past = anniversaryStore.anniversaries.filter(a => getDaysUntil(a.date) < 0)
      if (past.length > 0) {
        return past.reduce((closest, current) => {
          const closestDays = Math.abs(getDaysUntil(closest.date))
          const currentDays = Math.abs(getDaysUntil(current.date))
          return currentDays < closestDays ? current : closest
        })
      }

      return null
    })

    // 计算距离天数
    const getDaysUntil = (dateString) => {
      const today = new Date()
      const targetDate = new Date(dateString)

      // 重置时间为0点，只比较日期
      today.setHours(0, 0, 0, 0)
      targetDate.setHours(0, 0, 0, 0)

      const diffTime = targetDate - today
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

      return diffDays
    }

    // 获取倒计时文本
    const getCountdownText = (dateString) => {
      const days = getDaysUntil(dateString)
      if (days === 0) {
        return '今天就是纪念日！'
      } else if (days > 0) {
        return '天后'
      } else {
        return '已经过去'
      }
    }

    // 格式化日期
    const formatDate = (dateString) => {
      const date = new Date(dateString)
      return date.toLocaleDateString('zh-CN', {
        month: 'short',
        day: 'numeric'
      })
    }

    // 处理文件选择
    const handleFileSelect = async (file) => {
      if (!file) return

      saving.value = true
      try {
        DataManager.validateImageFile(file)
        anniversaryForm.value.photo = await DataManager.fileToBase64(file)

        $q.notify({
          type: 'positive',
          message: '照片上传成功',
          position: 'top'
        })
      } catch (error) {
        $q.notify({
          type: 'negative',
          message: error.message,
          position: 'top'
        })
      } finally {
        saving.value = false
        selectedFile.value = null
      }
    }

    // 移除照片
    const removePhoto = () => {
      anniversaryForm.value.photo = ''
    }

    // 显示照片
    const showPhotoDialog = (photo) => {
      currentPhoto.value = photo
      showPhotoViewDialog.value = true
    }

    // 保存纪念日
    const saveAnniversary = async () => {
      if (!anniversaryForm.value.name.trim() || !anniversaryForm.value.date) {
        $q.notify({
          type: 'warning',
          message: '请填写纪念日名称和日期',
          position: 'top'
        })
        return
      }

      try {
        if (editingAnniversary.value) {
          await anniversaryStore.updateAnniversary(editingAnniversary.value.id, anniversaryForm.value)
        } else {
          await anniversaryStore.addAnniversary(anniversaryForm.value)
        }

        closeDialog()

        $q.notify({
          type: 'positive',
          message: editingAnniversary.value ? '纪念日更新成功' : '纪念日添加成功',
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

    // 编辑纪念日
    const editAnniversary = (anniversary) => {
      editingAnniversary.value = anniversary
      anniversaryForm.value = { ...anniversary }
      showAddDialog.value = true
    }

    // 删除纪念日
    const deleteAnniversary = async (id) => {
      $q.dialog({
        title: '确认删除',
        message: '确定要删除这个纪念日吗？',
        cancel: true,
        persistent: true
      }).onOk(async () => {
        try {
          await anniversaryStore.deleteAnniversary(id)
          $q.notify({
            type: 'positive',
            message: '纪念日删除成功',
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
      editingAnniversary.value = null
      selectedFile.value = null
      anniversaryForm.value = {
        name: '',
        date: '',
        description: '',
        photo: ''
      }
    }

    // 监听全局添加事件
    const handleGlobalAdd = () => {
      showAddDialog.value = true
    }

    onMounted(async () => {
      window.addEventListener('add-item', handleGlobalAdd)

      // 加载纪念日数据
      if (authStore.isAuthenticated && authStore.isProfileSelected) {
        await anniversaryStore.loadFromDatabase()
      }
    })

    onUnmounted(() => {
      window.removeEventListener('add-item', handleGlobalAdd)
    })

    return {
      sortedAnniversaries,
      nextAnniversary,
      showAddDialog,
      editingAnniversary,
      anniversaryForm,
      saving,
      selectedFile,
      showPhotoViewDialog,
      currentPhoto,
      getDaysUntil,
      getCountdownText,
      formatDate,
      handleFileSelect,
      removePhoto,
      showPhotoDialog,
      saveAnniversary,
      editAnniversary,
      deleteAnniversary,
      closeDialog
    }
  }
})
</script>

<style scoped>
.anniversary-page {
  background-color: #f7f7f7;
  min-height: 100vh;
}

/* 倒计时卡片 */
.countdown-section {
  padding: 16px;
  margin-bottom: 8px;
}

.countdown-card {
  background: linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%);
  border-radius: 16px;
  box-shadow: 0 4px 12px rgba(255, 154, 158, 0.3);
  overflow: hidden;
}

.countdown-content {
  padding: 24px;
  text-align: center;
  color: white;
}

.countdown-title {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 16px;
}

.countdown-number {
  font-size: 48px;
  font-weight: bold;
  margin-bottom: 8px;
}

.countdown-text {
  font-size: 16px;
  margin-bottom: 8px;
  opacity: 0.9;
}

.countdown-date {
  font-size: 14px;
  opacity: 0.8;
  margin-bottom: 16px;
}

.countdown-photo {
  display: flex;
  justify-content: center;
}

.countdown-photo img {
  max-width: 200px;
  max-height: 150px;
  border-radius: 12px;
  object-fit: cover;
  cursor: pointer;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

/* 内容区域 */
.content-section {
  padding: 0 16px;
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

/* 纪念日列表 */
.anniversary-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 20px;
}

.anniversary-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s ease;
}

.anniversary-card:active {
  transform: scale(0.98);
}

.anniversary-content {
  margin-bottom: 12px;
}

.anniversary-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.anniversary-info {
  flex: 1;
  margin-right: 16px;
}

.anniversary-name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 4px;
}

.anniversary-date {
  font-size: 12px;
  color: #999;
  margin-bottom: 8px;
}

.anniversary-description {
  font-size: 14px;
  color: #666;
  line-height: 1.5;
}

.anniversary-countdown {
  text-align: center;
  min-width: 60px;
}

.countdown-days {
  font-size: 20px;
  font-weight: 600;
  color: #999;
  margin-bottom: 2px;
}

.countdown-future {
  color: #ff9a9e;
}

.countdown-label {
  font-size: 11px;
  color: #999;
}

.anniversary-photo {
  margin-top: 12px;
  text-align: center;
}

.anniversary-photo img {
  max-width: 100%;
  max-height: 200px;
  border-radius: 8px;
  object-fit: cover;
  cursor: pointer;
}

/* 操作按钮 */
.anniversary-actions {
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

/* 照片上传 */
.photo-section {
  margin-bottom: 16px;
}

.section-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.photo-upload {
  margin-bottom: 12px;
}

.photo-preview {
  position: relative;
  width: 120px;
  height: 120px;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid #e0e0e0;
}

.photo-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.photo-remove-btn {
  position: absolute;
  top: -4px;
  right: -4px;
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

/* 照片查看对话框 */
.photo-view-card {
  background: rgba(0, 0, 0, 0.9);
  border-radius: 0;
}

.photo-view-content {
  padding: 0;
  display: flex;
  justify-content: center;
  align-items: center;
}

.photo-view-image {
  max-width: 100%;
  max-height: 80vh;
  object-fit: contain;
}
</style>