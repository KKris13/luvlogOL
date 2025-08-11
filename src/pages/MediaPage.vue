<template>
  <q-page class="media-page">
    <!-- 分类筛选 -->
    <div class="filter-section">
      <div class="filter-tabs">
        <div
          v-for="tab in filterTabs"
          :key="tab.value"
          :class="['filter-tab', { 'filter-tab-active': currentFilter === tab.value }]"
          @click="currentFilter = tab.value"
        >
          <q-icon :name="tab.icon" class="tab-icon" />
          <span class="tab-label">{{ tab.label }}</span>
        </div>
      </div>

      <!-- 状态筛选 -->
      <div class="status-filter-section">
        <q-select
          v-model="statusFilter"
          :options="statusFilterOptions"
          label="按状态筛选"
          outlined
          dense
          class="status-filter-select"
          clearable
          behavior="menu"
        />
      </div>

      <!-- 用户筛选 -->
      <div class="user-filter-section">
        <q-select
          v-model="userFilter"
          :options="userFilterOptions"
          label="按观看者筛选"
          outlined
          dense
          class="user-filter-select"
          clearable
          behavior="menu"
        />
      </div>
    </div>

    <!-- 媒体列表 -->
    <div class="content-section">
      <div v-if="filteredMedia.length === 0" class="empty-state">
        <q-icon name="movie" class="empty-icon" />
        <p class="empty-text">还没有记录</p>
        <p class="empty-hint">点击右上角 + 号添加你们一起看过的内容吧</p>
      </div>

      <div v-else class="media-list">
        <div
          v-for="media in filteredMedia"
          :key="media.id"
          class="media-card"
        >
          <div class="media-content">
            <div class="media-header">
              <div class="media-info">
                <div class="media-name">{{ media.name }}</div>
                <div class="media-meta">
                  <q-chip
                    :style="{ backgroundColor: getTypeColor(media.type), color: 'white' }"
                    size="sm"
                    class="type-chip"
                  >
                    {{ getTypeLabel(media.type) }}
                  </q-chip>
                  <q-chip
                    :style="{ backgroundColor: getStatusColor(media.status), color: 'white' }"
                    size="sm"
                    class="status-chip"
                  >
                    {{ getStatusLabel(media.status) }}
                  </q-chip>
                  <span v-if="media.creator" class="creator-text">
                    {{ getCreatorLabel(media.type) }}：{{ media.creator }}
                  </span>
                </div>

                <!-- 观看者信息 -->
                <div class="viewers-info">
                  <div class="viewers-avatars">
                    <div
                      v-for="viewerId in media.viewers"
                      :key="viewerId"
                      class="viewer-avatar"
                      :style="{ backgroundColor: getViewer(viewerId)?.color || '#ff9a9e' }"
                    >
                      {{ getViewer(viewerId)?.avatar || '👤' }}
                    </div>
                  </div>
                  <span class="viewers-text">
                    {{ getViewersText(media.viewers) }}
                  </span>
                </div>

                <!-- 进度信息 -->
                <div v-if="media.status === 'watching' && media.progress > 0" class="progress-info">
                  <q-linear-progress
                    :value="media.progress / 100"
                    color="primary"
                    size="8px"
                    class="progress-bar"
                  />
                  <span class="progress-text">{{ media.progress }}%</span>
                </div>

                <!-- 日期信息 -->
                <div class="date-info">
                  <div v-if="media.wantToWatchDate" class="date-item">
                    <q-icon name="bookmark" size="xs" />
                    <span>想看：{{ formatDate(media.wantToWatchDate) }}</span>
                  </div>
                  <div v-if="media.startDate" class="date-item">
                    <q-icon name="play_arrow" size="xs" />
                    <span>开始：{{ formatDate(media.startDate) }}</span>
                  </div>
                  <div v-if="media.completedDate" class="date-item">
                    <q-icon name="check_circle" size="xs" />
                    <span>完成：{{ formatDate(media.completedDate) }}</span>
                  </div>
                </div>

                <div v-if="media.notes" class="media-notes">
                  {{ media.notes }}
                </div>
              </div>
              <div class="media-rating">
                <q-rating
                  v-model="media.rating"
                  readonly
                  size="sm"
                  color="amber"
                  class="rating-stars"
                />
              </div>
            </div>
          </div>

          <div class="media-actions">
            <q-btn flat dense color="primary" @click="editMedia(media)" class="action-btn">
              编辑
            </q-btn>
            <q-btn
              flat
              dense
              color="secondary"
              @click="updateStatus(media)"
              class="action-btn"
            >
              更新状态
            </q-btn>
            <q-btn flat dense color="negative" @click="deleteMedia(media.id)" class="action-btn">
              删除
            </q-btn>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加/编辑对话框 -->
    <q-dialog v-model="showAddDialog" persistent class="media-dialog">
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">{{ editingMedia ? '编辑记录' : '添加记录' }}</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <q-input
            v-model="mediaForm.name"
            label="名称"
            outlined
            class="form-input"
          />

          <q-select
            v-model="mediaForm.type"
            :options="typeOptions"
            option-value="value"
            option-label="label"
            emit-value
            map-options
            label="类型"
            outlined
            class="form-input"
            behavior="menu"
          />

          <q-input
            v-model="mediaForm.creator"
            :label="getCreatorLabel(mediaForm.type)"
            outlined
            class="form-input"
          />

          <!-- 观看者选择 -->
          <div class="viewers-section">
            <div class="section-label">观看者</div>
            <q-option-group
              v-model="mediaForm.viewers"
              :options="viewerOptions"
              type="checkbox"
              class="viewers-checkbox"
            />
          </div>

          <!-- 状态选择 -->
          <q-select
            v-model="mediaForm.status"
            :options="statusOptions"
            option-value="value"
            option-label="label"
            emit-value
            map-options
            label="观看状态"
            outlined
            class="form-input"
            behavior="menu"
          />

          <!-- 进度设置（仅在观看中时显示） -->
          <div v-if="mediaForm.status === 'watching'" class="progress-section">
            <div class="section-label">观看进度</div>
            <q-slider
              v-model="mediaForm.progress"
              :min="0"
              :max="100"
              :step="5"
              label
              label-always
              class="progress-slider"
            />
          </div>

          <!-- 日期设置 -->
          <div class="dates-section">
            <q-input
              v-if="mediaForm.status === 'want_to_watch' || mediaForm.wantToWatchDate"
              v-model="mediaForm.wantToWatchDate"
              label="想看日期"
              type="date"
              outlined
              class="form-input"
            />

            <q-input
              v-if="mediaForm.status === 'watching' || mediaForm.status === 'completed' || mediaForm.startDate"
              v-model="mediaForm.startDate"
              label="开始日期"
              type="date"
              outlined
              class="form-input"
            />

            <q-input
              v-if="mediaForm.status === 'completed' || mediaForm.completedDate"
              v-model="mediaForm.completedDate"
              label="完成日期"
              type="date"
              outlined
              class="form-input"
            />
          </div>

          <div class="rating-section">
            <div class="section-label">评分</div>
            <q-rating
              v-model="mediaForm.rating"
              size="lg"
              color="amber"
              class="rating-input"
            />
          </div>

          <q-input
            v-model="mediaForm.notes"
            label="备注"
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
            @click="saveMedia"
            class="save-btn"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- 状态更新对话框 -->
    <q-dialog v-model="showStatusDialog" persistent class="status-dialog">
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">更新观看状态</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <div class="current-status">
            <span class="current-label">当前状态：</span>
            <q-chip
              :style="{ backgroundColor: getStatusColor(statusForm.currentStatus), color: 'white' }"
              size="sm"
            >
              {{ getStatusLabel(statusForm.currentStatus) }}
            </q-chip>
          </div>

          <q-select
            v-model="statusForm.newStatus"
            :options="statusOptions"
            option-value="value"
            option-label="label"
            emit-value
            map-options
            label="新状态"
            outlined
            class="form-input"
            behavior="menu"
          />

          <q-input
            v-model="statusForm.date"
            label="日期"
            type="date"
            outlined
            class="form-input"
          />

          <div v-if="statusForm.newStatus === 'watching'" class="progress-section">
            <div class="section-label">观看进度</div>
            <q-slider
              v-model="statusForm.progress"
              :min="0"
              :max="100"
              :step="5"
              label
              label-always
              class="progress-slider"
            />
          </div>
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="取消" @click="closeStatusDialog" class="cancel-btn" />
          <q-btn
            label="更新"
            color="primary"
            @click="saveStatusUpdate"
            class="save-btn"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script>
import { defineComponent, ref, computed, onMounted, onUnmounted } from 'vue'
import { useMediaStore } from '../stores/media'
import { useAuthStore } from '../stores/auth'
import { useQuasar } from 'quasar'

export default defineComponent({
  name: 'MediaPage',
  setup() {
    const mediaStore = useMediaStore()
    const authStore = useAuthStore()
    const $q = useQuasar()
    const showAddDialog = ref(false)
    const showStatusDialog = ref(false)
    const editingMedia = ref(null)
    const currentFilter = ref('all')
    const statusFilter = ref(null)
    const userFilter = ref(null)

    const mediaForm = ref({
      name: '',
      type: 'movie',
      creator: '',
      rating: 5,
      notes: '',
      viewers: [],
      status: 'want_to_watch',
      progress: 0,
      wantToWatchDate: '',
      startDate: '',
      completedDate: ''
    })

    const statusForm = ref({
      mediaId: null,
      currentStatus: '',
      newStatus: '',
      date: '',
      progress: 0
    })

    // 筛选标签
    const filterTabs = [
      { label: '全部', value: 'all', icon: 'apps' },
      { label: '电影', value: 'movie', icon: 'movie' },
      { label: '电视剧', value: 'tv', icon: 'tv' },
      { label: '书籍', value: 'book', icon: 'menu_book' }
    ]

    const typeOptions = [
      { label: '电影', value: 'movie' },
      { label: '电视剧', value: 'tv' },
      { label: '书籍', value: 'book' }
    ]

    const statusOptions = [
      { label: '想看', value: 'want_to_watch' },
      { label: '在看', value: 'watching' },
      { label: '已看完', value: 'completed' }
    ]

    // 状态筛选选项
    const statusFilterOptions = computed(() => {
      return statusOptions.map(option => ({
        label: option.label,
        value: option.value
      }))
    })

    // 观看者选项
    const viewerOptions = computed(() => {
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

    // 获取观看者信息
    const getViewer = (viewerId) => {
      if (!authStore.couple) return null
      if (viewerId === 'user1') {
        return authStore.couple.user1_profile
      } else if (viewerId === 'user2') {
        return authStore.couple.user2_profile
      }
      return null
    }

    // 获取观看者文本
    const getViewersText = (viewers) => {
      if (!viewers || viewers.length === 0) return '无观看者'
      const viewerNames = viewers.map(id => getViewer(id)?.name || '未知用户')
      return viewerNames.join('、')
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

    // 筛选后的媒体列表
    const filteredMedia = computed(() => {
      if (!mediaStore.mediaList || !Array.isArray(mediaStore.mediaList)) {
        return []
      }

      let filtered = [...mediaStore.mediaList]

      // 按类型筛选
      if (currentFilter.value !== 'all') {
        filtered = filtered.filter(media => media.type === currentFilter.value)
      }

      // 按状态筛选
      if (statusFilter.value) {
        const statusValue = statusFilter.value.value || statusFilter.value
        filtered = filtered.filter(media => media.status === statusValue)
      }

      // 按用户筛选
      if (userFilter.value) {
        const userValue = userFilter.value.value || userFilter.value
        filtered = filtered.filter(media =>
          media.viewers?.includes(userValue) || media.recorder_id === userValue
        )
      }

      return filtered.sort((a, b) => {
        const aDate = a.completed_date || a.start_date || a.want_to_watch_date || a.created_at
        const bDate = b.completed_date || b.start_date || b.want_to_watch_date || b.created_at
        return new Date(bDate) - new Date(aDate)
      })
    })

    // 获取类型标签
    const getTypeLabel = (type) => {
      const option = typeOptions.find(opt => opt.value === type)
      return option ? option.label : type
    }

    // 获取状态标签
    const getStatusLabel = (status) => {
      const option = statusOptions.find(opt => opt.value === status)
      return option ? option.label : status
    }

    // 获取创作者标签
    const getCreatorLabel = (type) => {
      const labels = {
        movie: '导演',
        tv: '导演',
        book: '作者'
      }
      return labels[type] || '创作者'
    }

    // 获取类型颜色
    const getTypeColor = (type) => {
      const colors = {
        movie: '#2196f3',
        tv: '#4caf50',
        book: '#ff9800'
      }
      return colors[type] || '#999'
    }

    // 获取状态颜色
    const getStatusColor = (status) => {
      const colors = {
        want_to_watch: '#9c27b0',
        watching: '#ff9800',
        completed: '#4caf50'
      }
      return colors[status] || '#999'
    }

    // 格式化日期
    const formatDate = (dateString) => {
      if (!dateString) return ''
      const date = new Date(dateString)
      return date.toLocaleDateString('zh-CN', {
        month: 'short',
        day: 'numeric'
      })
    }

    // 保存媒体记录
    const saveMedia = async () => {
      if (!mediaForm.value.name.trim()) {
        $q.notify({
          type: 'warning',
          message: '请填写名称',
          position: 'top'
        })
        return
      }

      if (!mediaForm.value.viewers || mediaForm.value.viewers.length === 0) {
        $q.notify({
          type: 'warning',
          message: '请选择至少一个观看者',
          position: 'top'
        })
        return
      }

      try {
        // 根据状态自动设置日期
        const now = new Date().toISOString().split('T')[0]
        if (mediaForm.value.status === 'want_to_watch' && !mediaForm.value.wantToWatchDate) {
          mediaForm.value.wantToWatchDate = now
        } else if (mediaForm.value.status === 'watching' && !mediaForm.value.startDate) {
          mediaForm.value.startDate = now
        } else if (mediaForm.value.status === 'completed') {
          if (!mediaForm.value.completedDate) {
            mediaForm.value.completedDate = now
          }
          mediaForm.value.progress = 100
        }

        const mediaData = {
          ...mediaForm.value,
          recorder_id: authStore.currentProfile?.id || mediaForm.value.viewers[0]
        }

        if (editingMedia.value) {
          await mediaStore.updateMedia(editingMedia.value.id, mediaData)
        } else {
          await mediaStore.addMedia(mediaData)
        }

        closeDialog()

        $q.notify({
          type: 'positive',
          message: editingMedia.value ? '记录更新成功' : '记录添加成功',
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

    // 编辑媒体记录
    const editMedia = (media) => {
      editingMedia.value = media
      mediaForm.value = {
        ...media,
        viewers: media.viewers || (media.recorder_id ? [media.recorder_id] : [])
      }
      showAddDialog.value = true
    }

    // 更新状态
    const updateStatus = (media) => {
      statusForm.value = {
        mediaId: media.id,
        currentStatus: media.status,
        newStatus: media.status,
        date: new Date().toISOString().split('T')[0],
        progress: media.progress || 0
      }
      showStatusDialog.value = true
    }

    // 保存状态更新
    const saveStatusUpdate = async () => {
      try {
        const media = mediaStore.mediaList.find(m => m.id === statusForm.value.mediaId)
        if (!media) return

        // 更新媒体记录
        const updateData = {
          ...media,
          status: statusForm.value.newStatus,
          progress: statusForm.value.newStatus === 'watching' ? statusForm.value.progress :
                   statusForm.value.newStatus === 'completed' ? 100 : 0
        }

        // 根据新状态设置对应日期
        if (statusForm.value.newStatus === 'want_to_watch' && !updateData.want_to_watch_date) {
          updateData.want_to_watch_date = statusForm.value.date
        } else if (statusForm.value.newStatus === 'watching' && !updateData.start_date) {
          updateData.start_date = statusForm.value.date
        } else if (statusForm.value.newStatus === 'completed' && !updateData.completed_date) {
          updateData.completed_date = statusForm.value.date
        }

        await mediaStore.updateMedia(statusForm.value.mediaId, updateData)
        closeStatusDialog()

        $q.notify({
          type: 'positive',
          message: '状态更新成功',
          position: 'top'
        })
      } catch (error) {
        $q.notify({
          type: 'negative',
          message: '更新失败：' + error.message,
          position: 'top'
        })
      }
    }

    // 删除媒体记录
    const deleteMedia = async (id) => {
      $q.dialog({
        title: '确认删除',
        message: '确定要删除这条记录吗？',
        cancel: true,
        persistent: true
      }).onOk(async () => {
        try {
          await mediaStore.deleteMedia(id)
          $q.notify({
            type: 'positive',
            message: '记录删除成功',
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
      editingMedia.value = null
      mediaForm.value = {
        name: '',
        type: 'movie',
        creator: '',
        rating: 5,
        notes: '',
        viewers: [],
        status: 'want_to_watch',
        progress: 0,
        wantToWatchDate: '',
        startDate: '',
        completedDate: ''
      }
    }

    // 关闭状态对话框
    const closeStatusDialog = () => {
      showStatusDialog.value = false
      statusForm.value = {
        mediaId: null,
        currentStatus: '',
        newStatus: '',
        date: '',
        progress: 0
      }
    }

    // 监听全局添加事件
    const handleGlobalAdd = () => {
      showAddDialog.value = true
    }

    onMounted(async () => {
      window.addEventListener('add-item', handleGlobalAdd)

      // 加载媒体数据
      if (authStore.isAuthenticated && authStore.isProfileSelected) {
        await mediaStore.loadFromDatabase()
      }
    })

    onUnmounted(() => {
      window.removeEventListener('add-item', handleGlobalAdd)
    })

    return {
      filteredMedia,
      showAddDialog,
      showStatusDialog,
      editingMedia,
      currentFilter,
      statusFilter,
      userFilter,
      mediaForm,
      statusForm,
      filterTabs,
      typeOptions,
      statusOptions,
      statusFilterOptions,
      viewerOptions,
      userFilterOptions,
      getViewer,
      getViewersText,
      getTypeLabel,
      getStatusLabel,
      getCreatorLabel,
      getTypeColor,
      getStatusColor,
      formatDate,
      saveMedia,
      editMedia,
      updateStatus,
      saveStatusUpdate,
      deleteMedia,
      closeDialog,
      closeStatusDialog
    }
  }
})
</script>

<style scoped>
.media-page {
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

.filter-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.filter-tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  padding: 12px 8px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: #f5f5f5;
}

.filter-tab:hover {
  background: #e0e0e0;
}

.filter-tab-active {
  background: rgba(255, 154, 158, 0.1);
  border: 2px solid #ff9a9e;
}

.tab-icon {
  font-size: 20px;
  color: #999;
  margin-bottom: 4px;
  transition: color 0.2s ease;
}

.filter-tab-active .tab-icon {
  color: #ff9a9e;
}

.tab-label {
  font-size: 12px;
  color: #666;
  transition: color 0.2s ease;
}

.filter-tab-active .tab-label {
  color: #ff9a9e;
  font-weight: 500;
}

.status-filter-section,
.user-filter-section {
  margin-top: 12px;
}

.status-filter-select,
.user-filter-select {
  width: 100%;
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

/* 媒体列表 */
.media-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 20px;
}

.media-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s ease;
}

.media-card:active {
  transform: scale(0.98);
}

.media-content {
  margin-bottom: 12px;
}

.media-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.media-info {
  flex: 1;
  margin-right: 16px;
}

.media-name {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.media-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.type-chip,
.status-chip {
  font-size: 11px;
  height: 20px;
  border: none !important;
}

.type-chip :deep(.q-chip__content),
.status-chip :deep(.q-chip__content) {
  color: white !important;
  background-color: inherit !important;
}

.creator-text {
  font-size: 12px;
  color: #999;
}

/* 观看者信息 */
.viewers-info {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.viewers-avatars {
  display: flex;
  gap: 4px;
}

.viewer-avatar {
  width: 20px;
  height: 20px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  color: white;
}

.viewers-text {
  font-size: 12px;
  color: #666;
}

/* 进度信息 */
.progress-info {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.progress-bar {
  flex: 1;
}

.progress-text {
  font-size: 12px;
  color: #666;
  min-width: 35px;
}

/* 日期信息 */
.date-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 8px;
}

.date-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #666;
}

.date-item .q-icon {
  color: #999;
}

.media-notes {
  font-size: 14px;
  color: #666;
  line-height: 1.5;
}

.media-rating {
  text-align: center;
  min-width: 80px;
}

.rating-stars {
  margin-bottom: 4px;
}

/* 操作按钮 */
.media-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid #f0f0f0;
  flex-wrap: wrap;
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
  max-height: 80vh;
  overflow-y: auto;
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

/* 观看者选择 */
.viewers-section {
  margin-bottom: 16px;
}

.section-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.viewers-checkbox {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* 进度选择 */
.progress-section {
  margin-bottom: 16px;
}

.progress-slider {
  margin-top: 8px;
}

/* 日期设置 */
.dates-section {
  margin-bottom: 16px;
}

/* 评分选择 */
.rating-section {
  margin-bottom: 16px;
}

.rating-input {
  display: flex;
  justify-content: center;
}

/* 状态对话框 */
.current-status {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}

.current-label {
  font-size: 14px;
  color: #666;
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