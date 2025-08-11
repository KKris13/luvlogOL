<template>
  <q-page class="diary-page">
    <!-- 筛选器 -->
    <div class="filter-section">
      <div class="filter-row">
        <q-select
          v-model="dateFilter"
          :options="dateFilterOptions"
          label="按日期筛选"
          outlined
          dense
          class="filter-select"
          clearable
          behavior="menu"
        />

        <q-select
          v-model="moodFilter"
          :options="moodFilterOptions"
          label="按心情筛选"
          outlined
          dense
          class="filter-select"
          clearable
          behavior="menu"
        />
        <q-select
          v-model="userFilter"
          :options="userFilterOptions"
          label="按用户筛选"
          outlined
          dense
          class="filter-select"
          clearable
          behavior="menu"
        />
      </div>

      <!-- 自定义时间范围筛选 -->
      <div class="custom-date-filter" v-if="dateFilter?.value === 'custom' || dateFilter === 'custom'">
        <div class="date-range-row">
          <q-input
            v-model="customStartDate"
            label="开始日期"
            type="date"
            outlined
            dense
            class="date-input"
          />
          <q-input
            v-model="customEndDate"
            label="结束日期"
            type="date"
            outlined
            dense
            class="date-input"
          />
        </div>
      </div>
    </div>

    <!-- 日记列表 -->
    <div class="content-section">
      <div v-if="filteredDiaries.length === 0" class="empty-state">
        <q-icon name="edit_note" class="empty-icon" />
        <p class="empty-text">还没有日记记录</p>
        <p class="empty-hint">点击右上角 + 号添加第一条日记吧</p>
      </div>

      <div v-else class="diary-list">
        <div
          v-for="diary in filteredDiaries"
          :key="diary.id"
          class="diary-card"
        >
          <div class="diary-header">
            <div class="diary-title">{{ diary.title }}</div>
            <div class="diary-meta">
              <div class="diary-author">
                <div class="author-avatar" :style="{ backgroundColor: getAuthor(diary.author_id)?.color || '#ff9a9e' }">
                  {{ getAuthor(diary.author_id)?.avatar || '👤' }}
                </div>
                <span class="author-name">{{ getAuthor(diary.author_id)?.name || '未知用户' }}</span>
              </div>
              <div class="diary-date">{{ formatDate(diary.date) }}</div>
            </div>
          </div>

          <div class="diary-content">
            <div class="mood-content-row">
              <span v-if="diary.mood" class="diary-mood">{{ diary.mood }}</span>
              <div class="diary-text">{{ diary.content }}</div>
            </div>

            <!-- 照片展示 -->
            <div v-if="diary.photos && diary.photos.length > 0" class="photo-grid">
              <div
                v-for="(photo, index) in diary.photos"
                :key="index"
                class="photo-item"
                @click="showPhotoDialog(photo)"
              >
                <img :src="photo" alt="日记照片" />
              </div>
            </div>
          </div>

          <!-- 留言区域 -->
          <div v-if="diary.comments && diary.comments.length > 0" class="comments-section">
            <div class="comments-title">留言 ({{ diary.comments.length }})</div>
            <div
              v-for="comment in diary.comments"
              :key="comment.id"
              class="comment-item"
            >
              <div class="comment-header">
                <div class="comment-author">
                  <div class="author-avatar small" :style="{ backgroundColor: getAuthor(comment.author_id)?.color || '#ff9a9e' }">
                    {{ getAuthor(comment.author_id)?.avatar || '👤' }}
                  </div>
                  <span class="author-name">{{ getAuthor(comment.author_id)?.name || '未知用户' }}</span>
                </div>
                <div class="comment-actions">
                  <span class="comment-time">{{ formatCommentTime(comment.created_at) }}</span>
                  <q-btn flat dense size="sm" icon="delete" color="negative" @click="deleteComment(diary.id, comment.id)" />
                </div>
              </div>
              <div class="comment-content">{{ comment.content }}</div>

              <!-- 回复 -->
              <div v-if="comment.reply" class="reply-item">
                <div class="reply-header">
                  <div class="comment-author">
                    <div class="author-avatar small" :style="{ backgroundColor: getAuthor(comment.reply.author_id)?.color || '#ff9a9e' }">
                      {{ getAuthor(comment.reply.author_id)?.avatar || '👤' }}
                    </div>
                    <span class="author-name">{{ getAuthor(comment.reply.author_id)?.name || '未知用户' }}</span>
                  </div>
                  <div class="reply-actions">
                    <span class="comment-time">{{ formatCommentTime(comment.reply.created_at) }}</span>
                    <q-btn flat dense size="sm" icon="delete" color="negative" @click="deleteReply(diary.id, comment.id)" />
                  </div>
                </div>
                <div class="comment-content">{{ comment.reply.content }}</div>
              </div>

              <!-- 回复按钮 -->
              <div v-if="!comment.reply" class="reply-actions">
                <q-btn flat dense size="sm" label="回复" color="primary" @click="showReplyDialog(diary.id, comment.id)" />
              </div>
            </div>
          </div>

          <div class="diary-actions">
            <q-btn flat dense color="primary" @click="showCommentDialog(diary.id)" class="action-btn">
              留言
            </q-btn>
            <q-btn flat dense color="primary" @click="editDiary(diary)" class="action-btn">
              编辑
            </q-btn>
            <q-btn flat dense color="negative" @click="deleteDiary(diary.id)" class="action-btn">
              删除
            </q-btn>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加/编辑对话框 -->
    <q-dialog v-model="showAddDialog" persistent class="diary-dialog">
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">{{ editingDiary ? '编辑日记' : '添加日记' }}</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <q-input
            v-model="diaryForm.title"
            label="标题"
            outlined
            class="form-input"
          />

          <q-input
            v-model="diaryForm.date"
            label="日期"
            type="date"
            outlined
            class="form-input"
          />

          <div class="mood-section">
            <div class="section-label">心情</div>
            <div class="mood-grid">
              <div
                v-for="mood in moodOptions"
                :key="mood.emoji"
                :class="['mood-item', { 'mood-selected': diaryForm.mood === mood.emoji }]"
                @click="diaryForm.mood = mood.emoji"
              >
                {{ mood.emoji }}
              </div>
              <!-- 自定义emoji输入 -->
              <div class="mood-item custom-mood" @click="showCustomEmojiInput = true">
                <q-icon name="add" />
              </div>
            </div>
            <!-- 自定义emoji输入框 -->
            <q-input
              v-if="showCustomEmojiInput"
              v-model="customEmoji"
              label="输入自定义emoji"
              outlined
              dense
              class="custom-emoji-input"
              @keyup.enter="addCustomEmoji"
            >
              <template v-slot:append>
                <q-btn flat dense icon="check" @click="addCustomEmoji" />
                <q-btn flat dense icon="close" @click="cancelCustomEmoji" />
              </template>
            </q-input>
          </div>

          <!-- 照片上传 -->
          <div class="photo-section">
            <div class="section-label">照片</div>
            <q-file
              v-model="selectedFiles"
              multiple
              accept="image/*"
              outlined
              label="选择照片（可多选）"
              @update:model-value="handleFileSelect"
              class="photo-upload"
            >
              <template v-slot:prepend>
                <q-icon name="photo_camera" />
              </template>
            </q-file>

            <!-- 照片预览 -->
            <div v-if="diaryForm.photos && diaryForm.photos.length > 0" class="photo-preview-grid">
              <div
                v-for="(photo, index) in diaryForm.photos"
                :key="index"
                class="photo-preview-item"
              >
                <img :src="photo" alt="预览" />
                <q-btn
                  round
                  size="xs"
                  color="negative"
                  icon="close"
                  class="photo-remove-btn"
                  @click="removePhoto(index)"
                />
              </div>
            </div>
          </div>

          <q-input
            v-model="diaryForm.content"
            label="内容"
            type="textarea"
            rows="4"
            outlined
            class="form-input"
          />
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="取消" @click="closeDialog" class="cancel-btn" />
          <q-btn
            label="保存"
            color="primary"
            @click="saveDiary"
            :loading="saving"
            class="save-btn"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- 留言对话框 -->
    <q-dialog v-model="showCommentDialogFlag" persistent class="comment-dialog">
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">添加留言</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <q-input
            v-model="commentForm.content"
            label="留言内容"
            type="textarea"
            rows="3"
            outlined
            class="form-input"
          />
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="取消" @click="closeCommentDialog" class="cancel-btn" />
          <q-btn
            label="发送"
            color="primary"
            @click="saveComment"
            class="save-btn"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- 回复对话框 -->
    <q-dialog v-model="showReplyDialogFlag" persistent class="reply-dialog">
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">回复留言</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <q-input
            v-model="replyForm.content"
            label="回复内容"
            type="textarea"
            rows="3"
            outlined
            class="form-input"
          />
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="取消" @click="closeReplyDialog" class="cancel-btn" />
          <q-btn
            label="发送"
            color="primary"
            @click="saveReply"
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
import { useDiaryStore } from '../stores/diary'
import { useAuthStore } from '../stores/auth'
import { DataManager } from '../utils/dataManager'
import { useQuasar } from 'quasar'

export default defineComponent({
  name: 'DiaryPage',
  setup() {
    const diaryStore = useDiaryStore()
    const authStore = useAuthStore()
    const $q = useQuasar()
    const showAddDialog = ref(false)
    const editingDiary = ref(null)
    const saving = ref(false)
    const selectedFiles = ref(null)
    const showPhotoViewDialog = ref(false)
    const currentPhoto = ref('')
    const showCustomEmojiInput = ref(false)
    const customEmoji = ref('')

    // 留言相关
    const showCommentDialogFlag = ref(false)
    const showReplyDialogFlag = ref(false)
    const currentDiaryId = ref(null)
    const currentCommentId = ref(null)
    const commentForm = ref({ content: '' })
    const replyForm = ref({ content: '' })

    const diaryForm = ref({
      title: '',
      content: '',
      date: '',
      mood: '',
      photos: []
    })

    const dateFilter = ref(null)
    const moodFilter = ref(null)
    const userFilter = ref(null)
    const customStartDate = ref('')
    const customEndDate = ref('')

    // 心情选项
    const moodOptions = ref([
      { emoji: '😊', label: '开心' },
      { emoji: '😍', label: '甜蜜' },
      { emoji: '🥰', label: '幸福' },
      { emoji: '😘', label: '爱意' },
      { emoji: '😄', label: '快乐' },
      { emoji: '😌', label: '平静' },
      { emoji: '😔', label: '难过' },
      { emoji: '😭', label: '伤心' }
    ])

    // 获取作者信息
    const getAuthor = (authorId) => {
      if (!authStore.couple) return null
      if (authorId === 'user1') {
        return {
          id: 'user1',
          ...authStore.couple.user1_profile
        }
      } else if (authorId === 'user2') {
        return {
          id: 'user2',
          ...authStore.couple.user2_profile
        }
      }
      return null
    }

    // 日期筛选选项
    const dateFilterOptions = [
      { label: '今天', value: 'today' },
      { label: '本周', value: 'week' },
      { label: '本月', value: 'month' },
      { label: '本年', value: 'year' },
      { label: '自定义', value: 'custom' }
    ]

    // 心情筛选选项 - 使用computed以包含自定义表情
    const moodFilterOptions = computed(() => {
      return moodOptions.value.map(mood => ({
        label: mood.label === '自定义' ? mood.emoji : `${mood.emoji} ${mood.label}`,
        value: mood.emoji
      }))
    })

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

    // 筛选后的日记列表
    const filteredDiaries = computed(() => {
      if (!diaryStore.diaries || !Array.isArray(diaryStore.diaries)) {
        return []
      }

      let filtered = [...diaryStore.diaries]

      // 按日期筛选
      if (dateFilter.value) {
        const now = new Date()
        filtered = filtered.filter(diary => {
          const diaryDate = new Date(diary.date)
          switch (dateFilter.value.value || dateFilter.value) {
            case 'today':
              return diaryDate.toDateString() === now.toDateString()
            case 'week':
              const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay())
              return diaryDate >= weekStart
            case 'month':
              return diaryDate.getMonth() === now.getMonth() && diaryDate.getFullYear() === now.getFullYear()
            case 'year':
              return diaryDate.getFullYear() === now.getFullYear()
            case 'custom':
              if (!customStartDate.value || !customEndDate.value) return true
              const startDate = new Date(customStartDate.value)
              const endDate = new Date(customEndDate.value)
              return diaryDate >= startDate && diaryDate <= endDate
            default:
              return true
          }
        })
      }

      // 按心情筛选
      if (moodFilter.value) {
        const moodValue = moodFilter.value.value || moodFilter.value
        filtered = filtered.filter(diary => diary.mood === moodValue)
      }

      // 按用户筛选
      if (userFilter.value) {
        const userValue = userFilter.value.value || userFilter.value
        filtered = filtered.filter(diary => diary.author_id === userValue)
      }

      return filtered.sort((a, b) => new Date(b.date) - new Date(a.date))
    })

    // 获取今天的日期字符串
    const getTodayDate = () => {
      const today = new Date()
      return today.toISOString().split('T')[0]
    }

    // 格式化日期
    const formatDate = (dateString) => {
      const date = new Date(dateString)
      return date.toLocaleDateString('zh-CN', {
        month: 'short',
        day: 'numeric'
      })
    }

    // 格式化留言时间
    const formatCommentTime = (timestamp) => {
      if (!timestamp) return '未知时间'

      const date = new Date(timestamp)
      if (isNaN(date.getTime())) return '未知时间'

      const now = new Date()
      const diffMs = now - date
      const diffMins = Math.floor(diffMs / 60000)
      const diffHours = Math.floor(diffMs / 3600000)
      const diffDays = Math.floor(diffMs / 86400000)

      if (diffMins < 1) return '刚刚'
      if (diffMins < 60) return `${diffMins}分钟前`
      if (diffHours < 24) return `${diffHours}小时前`
      if (diffDays < 7) return `${diffDays}天前`
      return date.toLocaleDateString('zh-CN')
    }

    // 处理文件选择
    const handleFileSelect = async (files) => {
      if (!files || files.length === 0) return

      saving.value = true
      try {
        const photoPromises = Array.from(files).map(async (file) => {
          DataManager.validateImageFile(file)
          return await DataManager.fileToBase64(file)
        })

        const newPhotos = await Promise.all(photoPromises)
        diaryForm.value.photos = [...(diaryForm.value.photos || []), ...newPhotos]

        $q.notify({
          type: 'positive',
          message: `成功添加 ${newPhotos.length} 张照片`,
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
        selectedFiles.value = null
      }
    }

    // 移除照片
    const removePhoto = (index) => {
      diaryForm.value.photos.splice(index, 1)
    }

    // 显示照片
    const showPhotoDialog = (photo) => {
      currentPhoto.value = photo
      showPhotoViewDialog.value = true
    }

    // 保存日记
    const saveDiary = async () => {
      if (!diaryForm.value.title.trim() || !diaryForm.value.content.trim()) {
        $q.notify({
          type: 'warning',
          message: '请填写标题和内容',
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
        const diaryData = {
          ...diaryForm.value,
          author_id: authStore.currentProfile.id
        }

        if (editingDiary.value) {
          await diaryStore.updateDiary(editingDiary.value.id, diaryData)
        } else {
          await diaryStore.addDiary(diaryData)
        }

        closeDialog()

        $q.notify({
          type: 'positive',
          message: editingDiary.value ? '日记更新成功' : '日记添加成功',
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

    // 编辑日记
    const editDiary = (diary) => {
      editingDiary.value = diary
      diaryForm.value = {
        title: diary.title,
        content: diary.content,
        date: diary.date ? diary.date.split('T')[0] : getTodayDate(),
        mood: diary.mood || '',
        photos: diary.photos || []
      }
      showAddDialog.value = true
    }

    // 删除日记
    const deleteDiary = async (id) => {
      $q.dialog({
        title: '确认删除',
        message: '确定要删除这条日记吗？',
        cancel: true,
        persistent: true
      }).onOk(async () => {
        try {
          await diaryStore.deleteDiary(id)
          $q.notify({
            type: 'positive',
            message: '日记删除成功',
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

    // 留言相关功能
    const showCommentDialog = (diaryId) => {
      currentDiaryId.value = diaryId
      commentForm.value.content = ''
      showCommentDialogFlag.value = true
    }

    const closeCommentDialog = () => {
      showCommentDialogFlag.value = false
      currentDiaryId.value = null
      commentForm.value.content = ''
    }

    const saveComment = async () => {
      if (!commentForm.value.content.trim()) {
        $q.notify({
          type: 'warning',
          message: '请输入留言内容',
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
        await diaryStore.addComment(currentDiaryId.value, {
          content: commentForm.value.content,
          author_id: authStore.currentProfile.id
        })

        closeCommentDialog()

        $q.notify({
          type: 'positive',
          message: '留言添加成功',
          position: 'top'
        })
      } catch (error) {
        $q.notify({
          type: 'negative',
          message: '添加留言失败：' + error.message,
          position: 'top'
        })
      }
    }

    const showReplyDialog = (diaryId, commentId) => {
      currentDiaryId.value = diaryId
      currentCommentId.value = commentId
      replyForm.value.content = ''
      showReplyDialogFlag.value = true
    }

    const closeReplyDialog = () => {
      showReplyDialogFlag.value = false
      currentDiaryId.value = null
      currentCommentId.value = null
      replyForm.value.content = ''
    }

    const saveReply = async () => {
      if (!replyForm.value.content.trim()) {
        $q.notify({
          type: 'warning',
          message: '请输入回复内容',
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
        await diaryStore.addReply(currentDiaryId.value, currentCommentId.value, {
          content: replyForm.value.content,
          author_id: authStore.currentProfile.id
        })

        closeReplyDialog()

        $q.notify({
          type: 'positive',
          message: '回复添加成功',
          position: 'top'
        })
      } catch (error) {
        $q.notify({
          type: 'negative',
          message: '添加回复失败：' + error.message,
          position: 'top'
        })
      }
    }

    const deleteComment = async (diaryId, commentId) => {
      $q.dialog({
        title: '确认删除',
        message: '确定要删除这条留言吗？',
        cancel: true,
        persistent: true
      }).onOk(async () => {
        try {
          await diaryStore.deleteComment(diaryId, commentId)
          $q.notify({
            type: 'positive',
            message: '留言删除成功',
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

    const deleteReply = async (diaryId, commentId) => {
      $q.dialog({
        title: '确认删除',
        message: '确定要删除这条回复吗？',
        cancel: true,
        persistent: true
      }).onOk(async () => {
        try {
          await diaryStore.deleteReply(diaryId, commentId)
          $q.notify({
            type: 'positive',
            message: '回复删除成功',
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
      editingDiary.value = null
      selectedFiles.value = null
      diaryForm.value = {
        title: '',
        content: '',
        date: getTodayDate(),
        mood: '',
        photos: []
      }
      showCustomEmojiInput.value = false
      customEmoji.value = ''
    }

    // 添加自定义emoji
    const addCustomEmoji = () => {
      if (customEmoji.value.trim()) {
        const newEmoji = customEmoji.value.trim()

        // 保存到localStorage
        saveCustomEmoji(newEmoji)

        // 添加到当前选项中（如果不存在）
        if (!moodOptions.value.find(m => m.emoji === newEmoji)) {
          moodOptions.value.push({ emoji: newEmoji, label: '自定义' })
        }

        // 设置为当前选中的心情
        diaryForm.value.mood = newEmoji
        customEmoji.value = ''
        showCustomEmojiInput.value = false
      }
    }

    // 取消自定义emoji
    const cancelCustomEmoji = () => {
      customEmoji.value = ''
      showCustomEmojiInput.value = false
    }

    // 加载自定义表情
    const loadCustomEmojis = () => {
      const stored = localStorage.getItem('lovelog_custom_emojis')
      if (stored) {
        const customEmojis = JSON.parse(stored)
        // 将自定义表情添加到心情选项中
        customEmojis.forEach(emoji => {
          if (!moodOptions.value.find(m => m.emoji === emoji)) {
            moodOptions.value.push({ emoji, label: '自定义' })
          }
        })
      }
    }

    // 保存自定义表情到localStorage
    const saveCustomEmoji = (emoji) => {
      const stored = localStorage.getItem('lovelog_custom_emojis')
      let customEmojis = stored ? JSON.parse(stored) : []

      if (!customEmojis.includes(emoji)) {
        customEmojis.push(emoji)
        localStorage.setItem('lovelog_custom_emojis', JSON.stringify(customEmojis))
      }
    }

    // 监听全局添加事件
    const handleGlobalAdd = () => {
      diaryForm.value.date = getTodayDate()
      showAddDialog.value = true
    }

    onMounted(async () => {
      loadCustomEmojis()
      diaryForm.value.date = getTodayDate()
      window.addEventListener('add-item', handleGlobalAdd)

      // 加载日记数据
      if (authStore.isAuthenticated && authStore.isProfileSelected) {
        await diaryStore.loadFromDatabase()
      }
    })

    onUnmounted(() => {
      window.removeEventListener('add-item', handleGlobalAdd)
    })

    return {
      filteredDiaries,
      showAddDialog,
      editingDiary,
      diaryForm,
      saving,
      selectedFiles,
      showPhotoViewDialog,
      currentPhoto,
      showCustomEmojiInput,
      customEmoji,
      dateFilter,
      moodFilter,
      userFilter,
      moodOptions,
      dateFilterOptions,
      moodFilterOptions,
      userFilterOptions,
      customStartDate,
      customEndDate,
      // 留言相关
      showCommentDialogFlag,
      showReplyDialogFlag,
      commentForm,
      replyForm,
      getAuthor,
      formatDate,
      formatCommentTime,
      handleFileSelect,
      removePhoto,
      showPhotoDialog,
      saveDiary,
      editDiary,
      deleteDiary,
      closeDialog,
      addCustomEmoji,
      cancelCustomEmoji,
      loadCustomEmojis,
      saveCustomEmoji,
      // 留言功能
      showCommentDialog,
      closeCommentDialog,
      saveComment,
      showReplyDialog,
      closeReplyDialog,
      saveReply,
      deleteComment,
      deleteReply
    }
  }
})
</script>

<style scoped>
.diary-page {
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

.filter-row {
  display: flex;
  gap: 8px;
}

.filter-select {
  flex: 1;
}

/* 自定义时间范围筛选 */
.custom-date-filter {
  margin-top: 8px;
}

.date-range-row {
  display: flex;
  gap: 8px;
}

.date-input {
  margin-bottom: 16px;
}

.custom-date-input {
  margin-left: 8px;
  min-width: 150px;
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

/* 日记列表 */
.diary-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-bottom: 20px;
}

.diary-card {
  background: white;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: transform 0.2s ease;
}

.diary-card:active {
  transform: scale(0.98);
}

.diary-header {
  margin-bottom: 12px;
}

.diary-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 8px;
}

.diary-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.diary-author {
  display: flex;
  align-items: center;
  gap: 8px;
}

.author-avatar {
  width: 24px;
  height: 24px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: white;
}

.author-avatar.small {
  width: 20px;
  height: 20px;
  border-radius: 10px;
  font-size: 10px;
}

.author-name {
  font-size: 12px;
  color: #666;
}

.diary-date {
  font-size: 12px;
  color: #999;
}

.diary-content {
  margin-bottom: 12px;
}

.mood-content-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 12px;
}

.diary-mood {
  font-size: 20px;
  flex-shrink: 0;
}

.diary-text {
  font-size: 14px;
  line-height: 1.5;
  color: #666;
  white-space: pre-wrap;
  word-wrap: break-word;
  word-break: break-word;
}

/* 照片网格 */
.photo-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 12px;
}

.photo-item {
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
}

.photo-item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* 留言区域 */
.comments-section {
  margin: 16px 0;
  padding: 12px;
  background: #f9f9f9;
  border-radius: 8px;
}

.comments-title {
  font-size: 14px;
  font-weight: 600;
  color: #333;
  margin-bottom: 12px;
}

.comment-item {
  background: white;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 8px;
}

.comment-item:last-child {
  margin-bottom: 0;
}

.comment-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.comment-author {
  display: flex;
  align-items: center;
  gap: 6px;
}

.comment-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.comment-time {
  font-size: 11px;
  color: #999;
}

.comment-content {
  font-size: 13px;
  line-height: 1.4;
  color: #555;
}

/* 回复样式 */
.reply-item {
  margin-top: 8px;
  padding: 8px;
  background: #f5f5f5;
  border-radius: 6px;
  border-left: 3px solid #ff9a9e;
}

.reply-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.reply-actions {
  margin-top: 8px;
  text-align: right;
}

/* 操作按钮 */
.diary-actions {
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

/* 心情选择 */
.mood-section {
  margin-bottom: 16px;
}

.section-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.mood-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.mood-item {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 22px;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: #f5f5f5;
}

.mood-item:hover {
  background: #e0e0e0;
}

.mood-selected {
  background: #ff9a9e;
  transform: scale(1.1);
}

.custom-mood {
  background: #e0e0e0;
  color: #666;
}

.custom-mood:hover {
  background: #d0d0d0;
}

.custom-emoji-input {
  margin-top: 12px;
}

/* 照片上传 */
.photo-section {
  margin-bottom: 16px;
}

.photo-upload {
  margin-bottom: 12px;
}

.photo-preview-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.photo-preview-item {
  position: relative;
  aspect-ratio: 1;
  border-radius: 8px;
  overflow: hidden;
}

.photo-preview-item img {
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