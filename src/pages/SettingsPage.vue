<template>
  <q-page class="settings-page">
    <div class="content-section">
      <!-- 用户管理 -->
      <div class="settings-section">
        <div class="section-title">空间用户管理</div>
        <div class="settings-list">
          <div class="settings-item" @click="manageUsers">
            <div class="item-content">
              <q-icon name="people" class="item-icon" />
              <div class="item-info">
                <div class="item-title">管理空间用户</div>
                <div class="item-desc">添加、编辑或删除空间用户</div>
              </div>
            </div>
            <q-icon name="chevron_right" class="item-arrow" />
          </div>

          <div class="settings-item" @click="switchUser">
            <div class="item-content">
              <q-icon name="person" class="item-icon" />
              <div class="item-info">
                <div class="item-title">切换当前用户</div>
                <div class="item-desc">当前：{{ currentUser?.name || '未选择' }}</div>
              </div>
            </div>
            <q-icon name="chevron_right" class="item-arrow" />
          </div>
        </div>
      </div>

      <!-- 数据管理 -->
      <div class="settings-section">
        <div class="section-title">数据管理</div>
        <div class="settings-list">
          <div class="settings-item" @click="exportData">
            <div class="item-content">
              <q-icon name="download" class="item-icon" />
              <div class="item-info">
                <div class="item-title">导出数据</div>
                <div class="item-desc">备份所有数据到本地文件</div>
              </div>
            </div>
            <q-icon name="chevron_right" class="item-arrow" />
          </div>

          <div class="settings-item" @click="importData">
            <div class="item-content">
              <q-icon name="upload" class="item-icon" />
              <div class="item-info">
                <div class="item-title">导入数据</div>
                <div class="item-desc">从备份文件恢复数据</div>
              </div>
            </div>
            <q-icon name="chevron_right" class="item-arrow" />
          </div>

          <div class="settings-item" @click="clearData">
            <div class="item-content">
              <q-icon name="delete_forever" class="item-icon danger" />
              <div class="item-info">
                <div class="item-title danger">清空所有数据</div>
                <div class="item-desc">删除所有本地存储的数据</div>
              </div>
            </div>
            <q-icon name="chevron_right" class="item-arrow" />
          </div>
        </div>
      </div>

      <!-- 个性化设置 -->
      <div class="settings-section">
        <div class="section-title">个性化</div>
        <div class="settings-list">
          <div class="settings-item" @click="manageCustomEmojis">
            <div class="item-content">
              <q-icon name="emoji_emotions" class="item-icon" />
              <div class="item-info">
                <div class="item-title">自定义表情管理</div>
                <div class="item-desc">管理日记中的自定义表情</div>
              </div>
            </div>
            <q-icon name="chevron_right" class="item-arrow" />
          </div>
        </div>
      </div>

      <!-- 关于 -->
      <div class="settings-section">
        <div class="section-title">关于</div>
        <div class="settings-list">
          <div class="settings-item">
            <div class="item-content">
              <q-icon name="info" class="item-icon" />
              <div class="item-info">
                <div class="item-title">版本信息</div>
                <div class="item-desc">LoveLog v1.0.0</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 用户管理对话框 -->
    <q-dialog v-model="showUserDialog" persistent class="user-dialog">
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">空间用户管理</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <div class="user-list">
            <div
              v-for="user in users"
              :key="user.id"
              class="user-item"
            >
              <div class="user-avatar" :style="{ backgroundColor: user.color }">
                {{ user.avatar }}
              </div>
              <div class="user-info">
                <div class="user-name">{{ user.name }}</div>
                <div class="user-status" v-if="currentUser?.id === user.id">当前用户</div>
              </div>
              <div class="user-actions">
                <q-btn flat dense icon="edit" size="sm" @click="editUser(user)" />
                <q-btn flat dense icon="delete" size="sm" color="negative" @click="deleteUser(user.id)" v-if="users.length > 1" />
              </div>
            </div>
          </div>

          <q-btn
            flat
            icon="add"
            label="添加用户"
            color="primary"
            @click="showAddUserDialog = true"
            class="add-user-btn"
          />
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="关闭" @click="showUserDialog = false" class="cancel-btn" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- 添加/编辑用户对话框 -->
    <q-dialog v-model="showAddUserDialog" persistent class="add-user-dialog">
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">{{ editingUser ? '编辑用户' : '添加用户' }}</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <q-input
            v-model="userForm.name"
            label="用户名称"
            outlined
            class="form-input"
          />

          <div class="avatar-section">
            <div class="section-label">选择头像</div>
            <div class="avatar-grid">
              <div
                v-for="avatar in avatarOptions"
                :key="avatar"
                :class="['avatar-option', { 'avatar-selected': userForm.avatar === avatar }]"
                @click="userForm.avatar = avatar"
              >
                {{ avatar }}
              </div>
            </div>
          </div>

          <div class="color-section">
            <div class="section-label">选择主题色</div>
            <div class="color-grid">
              <div
                v-for="color in colorOptions"
                :key="color"
                :class="['color-option', { 'color-selected': userForm.color === color }]"
                :style="{ backgroundColor: color }"
                @click="userForm.color = color"
              ></div>
            </div>
          </div>
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="取消" @click="closeAddUserDialog" class="cancel-btn" />
          <q-btn
            label="保存"
            color="primary"
            @click="saveUser"
            class="save-btn"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- 切换用户对话框 -->
    <q-dialog v-model="showSwitchUserDialog" persistent class="switch-user-dialog">
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">切换用户</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <div class="user-list">
            <div
              v-for="user in users"
              :key="user.id"
              :class="['user-item', 'clickable', { 'current-user': currentUser?.id === user.id }]"
              @click="switchToUser(user.id)"
            >
              <div class="user-avatar" :style="{ backgroundColor: user.color }">
                {{ user.avatar }}
              </div>
              <div class="user-info">
                <div class="user-name">{{ user.name }}</div>
                <div class="user-status" v-if="currentUser?.id === user.id">当前用户</div>
              </div>
              <q-icon name="check" v-if="currentUser?.id === user.id" color="primary" />
            </div>
          </div>
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="取消" @click="showSwitchUserDialog = false" class="cancel-btn" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- 自定义表情管理对话框 -->
    <q-dialog v-model="showEmojiDialog" persistent class="emoji-dialog">
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">自定义表情管理</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <div v-if="customEmojis.length === 0" class="empty-state">
            <q-icon name="emoji_emotions" class="empty-icon" />
            <p class="empty-text">还没有自定义表情</p>
          </div>

          <div v-else class="emoji-list">
            <div
              v-for="(emoji, index) in customEmojis"
              :key="index"
              class="emoji-item"
            >
              <span class="emoji-display">{{ emoji }}</span>
              <q-btn
                flat
                dense
                round
                icon="delete"
                color="negative"
                size="sm"
                @click="removeCustomEmoji(index)"
                class="delete-btn"
              />
            </div>
          </div>
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="关闭" @click="showEmojiDialog = false" class="cancel-btn" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script>
import { defineComponent, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useUserStore } from '../stores/user'

export default defineComponent({
  name: 'SettingsPage',
  setup() {
    const router = useRouter()
    const $q = useQuasar()
    const userStore = useUserStore()

    const showEmojiDialog = ref(false)
    const showUserDialog = ref(false)
    const showAddUserDialog = ref(false)
    const showSwitchUserDialog = ref(false)
    const customEmojis = ref([])
    const users = ref([])
    const currentUser = ref(null)
    const editingUser = ref(null)

    const userForm = ref({
      name: '',
      avatar: '👤',
      color: '#ff9a9e'
    })

    const avatarOptions = ['👤', '👥', '😊', '😍', '🥰', '😘', '🤗', '😎', '🤔', '😇', '🙂', '😄']
    const colorOptions = ['#ff9a9e', '#a8e6cf', '#ffd93d', '#6bcf7f', '#4d79a4', '#9b59b6', '#e74c3c', '#f39c12']

    // 加载数据
    const loadData = () => {
      users.value = userStore.getUsers()
      currentUser.value = userStore.getCurrentUser()

      const stored = localStorage.getItem('lovelog_custom_emojis')
      if (stored) {
        customEmojis.value = JSON.parse(stored)
      }
    }

    // 用户管理
    const manageUsers = () => {
      loadData()
      showUserDialog.value = true
    }

    // 切换用户
    const switchUser = () => {
      loadData()
      showSwitchUserDialog.value = true
    }

    const switchToUser = (userId) => {
      userStore.setCurrentUser(userId)
      currentUser.value = userStore.getCurrentUser()
      showSwitchUserDialog.value = false

      // 触发全局用户更新事件，通知主布局更新
      window.dispatchEvent(new CustomEvent('user-updated'))

      $q.notify({
        type: 'positive',
        message: `已切换到用户：${currentUser.value.name}`,
        position: 'top'
      })
    }

    // 编辑用户
    const editUser = (user) => {
      editingUser.value = user
      userForm.value = {
        name: user.name,
        avatar: user.avatar,
        color: user.color
      }
      showAddUserDialog.value = true
    }

    // 保存用户
    const saveUser = () => {
      if (!userForm.value.name.trim()) {
        $q.notify({
          type: 'warning',
          message: '请输入用户名称',
          position: 'top'
        })
        return
      }

      if (editingUser.value) {
        userStore.updateUser(editingUser.value.id, userForm.value)

        // 如果更新的是当前用户，需要更新当前用户信息
        if (currentUser.value && editingUser.value.id === currentUser.value.id) {
          userStore.setCurrentUser(editingUser.value.id)
          currentUser.value = userStore.getCurrentUser()
        }

        $q.notify({
          type: 'positive',
          message: '用户更新成功',
          position: 'top'
        })
      } else {
        userStore.addUser(userForm.value)
        $q.notify({
          type: 'positive',
          message: '用户添加成功',
          position: 'top'
        })
      }

      closeAddUserDialog()
      loadData()

      // 触发全局用户更新事件，通知主布局更新
      window.dispatchEvent(new CustomEvent('user-updated'))
    }

    // 删除用户
    const deleteUser = (userId) => {
      $q.dialog({
        title: '确认删除',
        message: '确定要删除这个用户吗？删除后相关数据仍会保留。',
        cancel: true,
        persistent: true,
        color: 'negative'
      }).onOk(() => {
        userStore.deleteUser(userId)
        loadData()

        // 触发全局用户更新事件，通知主布局更新
        window.dispatchEvent(new CustomEvent('user-updated'))

        $q.notify({
          type: 'positive',
          message: '用户删除成功',
          position: 'top'
        })
      })
    }

    const closeAddUserDialog = () => {
      showAddUserDialog.value = false
      editingUser.value = null
      userForm.value = {
        name: '',
        avatar: '👤',
        color: '#ff9a9e'
      }
    }

    // 导出数据 - 支持图片压缩包
    const exportData = async () => {
      try {
        // 动态导入JSZip
        const JSZip = (await import('https://cdn.skypack.dev/jszip')).default
        const zip = new JSZip()

        // 收集所有数据（不包含base64图片）
        const diariesData = JSON.parse(localStorage.getItem('lovelog_diaries') || '[]')
        const mediaData = JSON.parse(localStorage.getItem('lovelog_media') || '[]')
        const wishesData = JSON.parse(localStorage.getItem('lovelog_wishes') || '[]')
        const anniversariesData = JSON.parse(localStorage.getItem('lovelog_anniversaries') || '[]')
        const customEmojisData = JSON.parse(localStorage.getItem('lovelog_custom_emojis') || '[]')
        const usersData = JSON.parse(localStorage.getItem('lovelog_users') || '[]')

        // 处理日记中的图片
        const processedDiaries = []
        let imageIndex = 0

        for (const diary of diariesData) {
          const processedDiary = { ...diary }
          if (diary.photos && diary.photos.length > 0) {
            processedDiary.photoFiles = []
            for (const photo of diary.photos) {
              if (photo.startsWith('data:image/')) {
                const imageFileName = `image_${imageIndex}.jpg`
                // 将base64转换为blob并添加到zip
                const base64Data = photo.split(',')[1]
                zip.file(`images/${imageFileName}`, base64Data, { base64: true })
                processedDiary.photoFiles.push(imageFileName)
                imageIndex++
              }
            }
            delete processedDiary.photos // 移除原始base64数据
          }
          processedDiaries.push(processedDiary)
        }

        const exportData = {
          diaries: processedDiaries,
          media: mediaData,
          wishes: wishesData,
          anniversaries: anniversariesData,
          customEmojis: customEmojisData,
          users: usersData,
          exportDate: new Date().toISOString()
        }

        // 添加数据文件到zip
        zip.file('data.json', JSON.stringify(exportData, null, 2))

        // 生成zip文件
        const zipBlob = await zip.generateAsync({ type: 'blob' })

        // 创建下载链接
        const url = URL.createObjectURL(zipBlob)
        const link = document.createElement('a')
        link.href = url
        link.download = `lovelog_backup_${new Date().toISOString().split('T')[0]}.zip`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)

        URL.revokeObjectURL(url)

        $q.notify({
          type: 'positive',
          message: '数据导出成功（ZIP格式）',
          position: 'top'
        })
      } catch (error) {
        console.error('导出失败:', error)
        $q.notify({
          type: 'negative',
          message: '导出失败，请重试',
          position: 'top'
        })
      }
    }

    // 导入数据 - 支持压缩包和JSON
    const importData = () => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.zip,.json'
      input.onchange = async (event) => {
        const file = event.target.files[0]
        if (file) {
          try {
            if (file.name.endsWith('.zip')) {
              await importFromZip(file)
            } else if (file.name.endsWith('.json')) {
              await importFromJSON(file)
            } else {
              $q.notify({
                type: 'warning',
                message: '请选择.zip或.json格式的文件',
                position: 'top'
              })
            }
          } catch (error) {
            console.error('导入数据失败:', error)
            $q.notify({
              type: 'negative',
              message: '导入失败，请检查文件格式',
              position: 'top'
            })
          }
        }
      }
      input.click()
    }

    // 从ZIP文件导入
    const importFromZip = async (file) => {
      const JSZip = (await import('https://cdn.skypack.dev/jszip')).default
      const zip = await JSZip.loadAsync(file)

      // 读取数据文件
      const dataFile = zip.file('data.json')
      if (!dataFile) {
        throw new Error('ZIP文件中未找到data.json')
      }

      const dataContent = await dataFile.async('text')
      const data = JSON.parse(dataContent)

      // 处理图片文件
      if (data.diaries) {
        for (const diary of data.diaries) {
          if (diary.photoFiles && diary.photoFiles.length > 0) {
            diary.photos = []
            for (const fileName of diary.photoFiles) {
              const imageFile = zip.file(`images/${fileName}`)
              if (imageFile) {
                const imageBlob = await imageFile.async('blob')
                const reader = new FileReader()
                const base64 = await new Promise((resolve) => {
                  reader.onload = () => resolve(reader.result)
                  reader.readAsDataURL(imageBlob)
                })
                diary.photos.push(base64)
              }
            }
            delete diary.photoFiles
          }
        }
      }

      // 保存数据
      if (data.diaries) localStorage.setItem('lovelog_diaries', JSON.stringify(data.diaries))
      if (data.media) localStorage.setItem('lovelog_media', JSON.stringify(data.media))
      if (data.wishes) localStorage.setItem('lovelog_wishes', JSON.stringify(data.wishes))
      if (data.anniversaries) localStorage.setItem('lovelog_anniversaries', JSON.stringify(data.anniversaries))
      if (data.customEmojis) localStorage.setItem('lovelog_custom_emojis', JSON.stringify(data.customEmojis))
      if (data.users) localStorage.setItem('lovelog_users', JSON.stringify(data.users))

      $q.notify({
        type: 'positive',
        message: 'ZIP数据导入成功，即将刷新页面',
        position: 'top'
      })

      setTimeout(() => {
        window.location.reload()
      }, 1000)
    }

    // 从JSON文件导入
    const importFromJSON = async (file) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result)

          if (data.diaries) localStorage.setItem('lovelog_diaries', JSON.stringify(data.diaries))
          if (data.media) localStorage.setItem('lovelog_media', JSON.stringify(data.media))
          if (data.wishes) localStorage.setItem('lovelog_wishes', JSON.stringify(data.wishes))
          if (data.anniversaries) localStorage.setItem('lovelog_anniversaries', JSON.stringify(data.anniversaries))
          if (data.customEmojis) localStorage.setItem('lovelog_custom_emojis', JSON.stringify(data.customEmojis))
          if (data.users) localStorage.setItem('lovelog_users', JSON.stringify(data.users))

          $q.notify({
            type: 'positive',
            message: 'JSON数据导入成功，即将刷新页面',
            position: 'top'
          })

          setTimeout(() => {
            window.location.reload()
          }, 1000)
        } catch (error) {
          throw new Error('JSON文件格式错误')
        }
      }
      reader.readAsText(file)
    }

    // 清空数据
    const clearData = () => {
      $q.dialog({
        title: '确认清空',
        message: '此操作将删除所有数据，且无法恢复。确定要继续吗？',
        cancel: true,
        persistent: true,
        color: 'negative'
      }).onOk(() => {
        localStorage.removeItem('lovelog_diaries')
        localStorage.removeItem('lovelog_media')
        localStorage.removeItem('lovelog_wishes')
        localStorage.removeItem('lovelog_anniversaries')
        localStorage.removeItem('lovelog_custom_emojis')
        localStorage.removeItem('lovelog_users')
        localStorage.removeItem('lovelog_current_user')

        $q.notify({
          type: 'positive',
          message: '数据已清空，即将刷新页面',
          position: 'top'
        })

        setTimeout(() => {
          window.location.reload()
        }, 1000)
      })
    }

    // 管理自定义表情
    const manageCustomEmojis = () => {
      const stored = localStorage.getItem('lovelog_custom_emojis')
      if (stored) {
        customEmojis.value = JSON.parse(stored)
      }
      showEmojiDialog.value = true
    }

    // 删除自定义表情
    const removeCustomEmoji = (index) => {
      customEmojis.value.splice(index, 1)
      localStorage.setItem('lovelog_custom_emojis', JSON.stringify(customEmojis.value))

      $q.notify({
        type: 'positive',
        message: '表情已删除',
        position: 'top'
      })
    }

    onMounted(() => {
      loadData()
    })

    return {
      showEmojiDialog,
      showUserDialog,
      showAddUserDialog,
      showSwitchUserDialog,
      customEmojis,
      users,
      currentUser,
      editingUser,
      userForm,
      avatarOptions,
      colorOptions,
      exportData,
      importData,
      clearData,
      manageCustomEmojis,
      removeCustomEmoji,
      manageUsers,
      switchUser,
      switchToUser,
      editUser,
      saveUser,
      deleteUser,
      closeAddUserDialog
    }
  }
})
</script>

<style scoped>
.settings-page {
  background-color: #f7f7f7;
  min-height: 100vh;
}

.content-section {
  padding: 16px;
}

.settings-section {
  margin-bottom: 24px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #333;
  margin-bottom: 12px;
  padding-left: 4px;
}

.settings-list {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.settings-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  cursor: pointer;
  transition: background-color 0.2s ease;
  border-bottom: 1px solid #f0f0f0;
}

.settings-item:last-child {
  border-bottom: none;
}

.settings-item:hover {
  background-color: #f9f9f9;
}

.settings-item:active {
  background-color: #f0f0f0;
}

.item-content {
  display: flex;
  align-items: center;
  flex: 1;
}

.item-icon {
  font-size: 20px;
  color: #666;
  margin-right: 12px;
}

.item-icon.danger {
  color: #f44336;
}

.item-info {
  flex: 1;
}

.item-title {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  margin-bottom: 2px;
}

.item-title.danger {
  color: #f44336;
}

.item-desc {
  font-size: 12px;
  color: #999;
}

.item-arrow {
  font-size: 16px;
  color: #ccc;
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

/* 用户列表 */
.user-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 16px;
}

.user-item {
  display: flex;
  align-items: center;
  padding: 12px;
  background: #f9f9f9;
  border-radius: 8px;
  transition: all 0.2s ease;
}

.user-item.clickable {
  cursor: pointer;
}

.user-item.clickable:hover {
  background: #f0f0f0;
}

.user-item.current-user {
  background: rgba(255, 154, 158, 0.1);
  border: 2px solid #ff9a9e;
}

.user-avatar {
  width: 40px;
  height: 40px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  margin-right: 12px;
  color: white;
}

.user-info {
  flex: 1;
}

.user-name {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  margin-bottom: 2px;
}

.user-status {
  font-size: 12px;
  color: #ff9a9e;
}

.user-actions {
  display: flex;
  gap: 4px;
}

.add-user-btn {
  width: 100%;
  margin-top: 8px;
}

/* 头像选择 */
.avatar-section {
  margin-bottom: 16px;
}

.section-label {
  font-size: 14px;
  color: #666;
  margin-bottom: 8px;
}

.avatar-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 8px;
}

.avatar-option {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 20px;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.2s ease;
  background: #f5f5f5;
  border: 2px solid transparent;
}

.avatar-option:hover {
  background: #e0e0e0;
}

.avatar-selected {
  background: rgba(255, 154, 158, 0.1);
  border-color: #ff9a9e;
}

/* 颜色选择 */
.color-section {
  margin-bottom: 16px;
}

.color-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.color-option {
  width: 40px;
  height: 40px;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.2s ease;
  border: 3px solid transparent;
}

.color-option:hover {
  transform: scale(1.1);
}

.color-selected {
  border-color: #333;
  transform: scale(1.1);
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
}

.empty-icon {
  font-size: 48px;
  color: #ddd;
  margin-bottom: 12px;
}

.empty-text {
  font-size: 14px;
  color: #999;
  margin: 0;
}

.emoji-list {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.emoji-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px;
  background: #f9f9f9;
  border-radius: 8px;
  position: relative;
}

.emoji-display {
  font-size: 24px;
  margin-bottom: 8px;
}

.delete-btn {
  position: absolute;
  top: -4px;
  right: -4px;
}

.dialog-actions {
  padding: 0 20px 20px 20px;
  justify-content: center;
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