<template>
  <q-layout view="lHh Lpr lFf" class="wechat-layout">
    <!-- 顶部导航栏 -->
    <q-header class="header-bar">
      <q-toolbar class="toolbar-content">
        <!-- 当前用户信息 -->
        <div class="current-user-info" @click="showUserSwitcher">
          <div class="user-avatar" :style="{ backgroundColor: currentProfile?.color || '#ff9a9e' }">
            {{ currentProfile?.avatar || '👤' }}
          </div>
          <span class="user-name">{{ currentProfile?.name || '未选择用户' }}</span>
        </div>

        <q-toolbar-title class="page-title">
          {{ currentPageTitle }}
        </q-toolbar-title>

        <!-- 右上角功能按钮 -->
        <div class="header-actions">
          <q-btn
            flat
            round
            icon="add"
            @click="handleAdd"
            class="add-btn"
            size="md"
          />
          <q-btn
            flat
            round
            icon="more_vert"
            class="more-btn"
            size="md"
          >
            <q-menu>
              <q-list style="min-width: 120px">
                <q-item clickable v-close-popup @click="goToMigration" v-if="hasLocalData">
                  <q-item-section avatar>
                    <q-icon name="cloud_upload" />
                  </q-item-section>
                  <q-item-section>数据迁移</q-item-section>
                </q-item>
                <q-item clickable v-close-popup @click="exportData">
                  <q-item-section avatar>
                    <q-icon name="download" />
                  </q-item-section>
                  <q-item-section>导出数据</q-item-section>
                </q-item>
                <q-item clickable v-close-popup @click="showAbout">
                  <q-item-section avatar>
                    <q-icon name="info" />
                  </q-item-section>
                  <q-item-section>关于</q-item-section>
                </q-item>
                <q-separator />
                <q-item clickable v-close-popup @click="logout">
                  <q-item-section avatar>
                    <q-icon name="logout" />
                  </q-item-section>
                  <q-item-section>退出登录</q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </div>
      </q-toolbar>
    </q-header>

    <!-- 主内容区域 -->
    <q-page-container class="main-container">
      <router-view @add-item="handleAdd" />
    </q-page-container>

    <!-- 底部TabBar -->
    <q-footer class="footer-bar">
      <div class="tab-container">
        <div
          v-for="tab in tabs"
          :key="tab.name"
          :class="['tab-item', { 'tab-active': currentTab === tab.name }]"
          @click="navigateToTab(tab.path)"
        >
          <q-icon
            :name="tab.icon"
            :class="['tab-icon', { 'tab-icon-active': currentTab === tab.name }]"
          />
          <div :class="['tab-label', { 'tab-label-active': currentTab === tab.name }]">
            {{ tab.label }}
          </div>
        </div>
      </div>
    </q-footer>

    <!-- 用户切换对话框 -->
    <q-dialog v-model="showUserSwitchDialog" persistent class="user-switch-dialog">
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">切换用户身份</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <div class="user-list">
            <div
              v-for="profile in profiles"
              :key="profile.id"
              :class="['user-item', 'clickable', { 'current-user': currentProfile?.id === profile.id }]"
              @click="switchToProfile(profile.id)"
            >
              <div class="user-avatar" :style="{ backgroundColor: profile.color }">
                {{ profile.avatar }}
              </div>
              <div class="user-info">
                <div class="user-name">{{ profile.name }}</div>
                <div class="user-status" v-if="currentProfile?.id === profile.id">当前身份</div>
              </div>
              <q-icon name="check" v-if="currentProfile?.id === profile.id" color="primary" />
            </div>
          </div>

          <div class="switch-tip">
            <q-icon name="info" color="primary" size="sm" />
            <span>点击头像可快速切换身份</span>
          </div>

          <div class="couple-info">
            <div class="couple-email">
              <q-icon name="email" size="sm" />
              <span>{{ authStore.user?.email }}</span>
            </div>
          </div>
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="取消" @click="showUserSwitchDialog = false" class="cancel-btn" />
          <q-btn flat label="编辑资料" @click="editProfile" class="settings-btn" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- 编辑资料对话框 -->
    <q-dialog v-model="showEditProfileDialog" persistent>
      <q-card class="dialog-card">
        <q-card-section class="dialog-header">
          <div class="dialog-title">编辑个人资料</div>
        </q-card-section>

        <q-card-section class="dialog-content">
          <q-form @submit="saveProfile" class="q-gutter-md">
            <q-select
              v-model="editingProfileId"
              :options="profileOptions"
              label="选择要编辑的用户"
              outlined
            />

            <q-input
              v-model="editForm.name"
              label="姓名"
              outlined
              :rules="[val => !!val || '请输入姓名']"
            />

            <q-input
              v-model="editForm.avatar"
              label="头像 (emoji)"
              outlined
              placeholder="👤"
            />

            <q-input
              v-model="editForm.color"
              label="主题颜色"
              outlined
              placeholder="#ff9a9e"
            />

            <div class="preview-section">
              <div class="preview-label">预览:</div>
              <div class="user-preview">
                <div class="user-avatar" :style="{ backgroundColor: editForm.color }">
                  {{ editForm.avatar }}
                </div>
                <span>{{ editForm.name }}</span>
              </div>
            </div>
          </q-form>
        </q-card-section>

        <q-card-actions class="dialog-actions">
          <q-btn flat label="取消" @click="cancelEdit" class="cancel-btn" />
          <q-btn
            flat
            label="保存"
            @click="saveProfile"
            class="settings-btn"
            :loading="authStore.loading"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-layout>
</template>

<script>
import { defineComponent, ref, computed, watch, onMounted, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useQuasar } from 'quasar'
import { DataMigration } from '../utils/migration'

export default defineComponent({
  name: 'MainLayout',
  setup() {
    const route = useRoute()
    const router = useRouter()
    const authStore = useAuthStore()
    const $q = useQuasar()

    const currentTab = ref('diary')
    const showUserSwitchDialog = ref(false)
    const showEditProfileDialog = ref(false)
    const editingProfileId = ref('user1')
    const hasLocalData = ref(false)

    const editForm = reactive({
      name: '',
      avatar: '',
      color: '',
      avatarImage: '' // 添加头像图片字段
    })

    // 添加用于处理头像上传的变量
    const avatarFile = ref(null)

    // Tab配置
    const tabs = [
      { name: 'diary', label: '日记', icon: 'edit_note', path: '/diary' },
      { name: 'media', label: '影音书', icon: 'movie', path: '/media' },
      { name: 'wish', label: '愿望', icon: 'star', path: '/wish' },
      { name: 'anniversary', label: '纪念日', icon: 'favorite', path: '/anniversary' }
    ]

    // 计算属性
    const currentProfile = computed(() => authStore.currentProfile)

    const profiles = computed(() => {
      if (!authStore.couple) return []
      return [
        { id: 'user1', ...authStore.couple.user1_profile },
        { id: 'user2', ...authStore.couple.user2_profile }
      ]
    })

    const profileOptions = computed(() => [
      { label: authStore.couple?.user1_profile?.name || '用户1', value: 'user1' },
      { label: authStore.couple?.user2_profile?.name || '用户2', value: 'user2' }
    ])

    const currentPageTitle = computed(() => {
      const tabMap = {
        '/diary': '恋爱日记',
        '/media': '影音书记录',
        '/wish': '愿望清单',
        '/anniversary': '纪念日'
      }
      return tabMap[route.path] || 'LoveLog'
    })

    // 监听路由变化
    watch(() => route.path, (newPath) => {
      if (newPath.includes('/diary')) currentTab.value = 'diary'
      else if (newPath.includes('/media')) currentTab.value = 'media'
      else if (newPath.includes('/wish')) currentTab.value = 'wish'
      else if (newPath.includes('/anniversary')) currentTab.value = 'anniversary'
    }, { immediate: true })

    // 监听编辑用户ID变化
    watch(editingProfileId, (newId) => {
      if (authStore.couple) {
        const profile = newId === 'user1'
          ? authStore.couple.user1_profile
          : authStore.couple.user2_profile

        editForm.name = profile.name
        editForm.avatar = profile.avatar
        editForm.color = profile.color
      }
    })

    // 方法
    const navigateToTab = (path) => {
      router.push(path)
    }

    const showUserSwitcher = () => {
      showUserSwitchDialog.value = true
    }

    const switchToProfile = (profileId) => {
      authStore.selectProfile(profileId)
      showUserSwitchDialog.value = false

      $q.notify({
        type: 'positive',
        message: `已切换到：${currentProfile.value.name}`,
        position: 'top'
      })
    }

    const editProfile = () => {
      showUserSwitchDialog.value = false
      showEditProfileDialog.value = true

      // 初始化编辑表单
      if (authStore.couple) {
        const profile = authStore.couple.user1_profile
        editForm.name = profile.name
        editForm.avatar = profile.avatar
        editForm.color = profile.color
      }
    }

    const cancelEdit = () => {
      showEditProfileDialog.value = false
    }

    const saveProfile = async () => {
      try {
        const success = await authStore.updateProfile(editingProfileId.value, {
          name: editForm.name,
          avatar: editForm.avatar,
          color: editForm.color
        })

        if (success) {
          showEditProfileDialog.value = false
          $q.notify({
            type: 'positive',
            message: '资料更新成功！'
          })
        } else {
          $q.notify({
            type: 'negative',
            message: '更新失败，请重试'
          })
        }
      } catch (error) {
        $q.notify({
          type: 'negative',
          message: '更新失败：' + error.message
        })
      }
    }

    const handleAdd = () => {
      window.dispatchEvent(new CustomEvent('add-item'))
    }

    const goToMigration = () => {
      router.push('/migration')
    }

    const exportData = async () => {
      try {
        // 从各个 store 获取数据
        const { useDiaryStore } = await import('../stores/diary')
        const { useMediaStore } = await import('../stores/media')
        const { useWishStore } = await import('../stores/wish')
        const { useAnniversaryStore } = await import('../stores/anniversary')

        const diaryStore = useDiaryStore()
        const mediaStore = useMediaStore()
        const wishStore = useWishStore()
        const anniversaryStore = useAnniversaryStore()

        const data = {
          diaries: diaryStore.diaries,
          media: mediaStore.mediaList,
          wishes: wishStore.wishes,
          anniversaries: anniversaryStore.anniversaries,
          couple: authStore.couple,
          exportDate: new Date().toISOString()
        }

        const dataStr = JSON.stringify(data, null, 2)
        const dataBlob = new Blob([dataStr], { type: 'application/json' })
        const url = URL.createObjectURL(dataBlob)

        const link = document.createElement('a')
        link.href = url
        link.download = `lovelog_backup_${new Date().toISOString().split('T')[0]}.json`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)

        URL.revokeObjectURL(url)

        $q.notify({
          type: 'positive',
          message: '数据导出成功！'
        })
      } catch (error) {
        console.error('导出数据失败:', error)
        $q.notify({
          type: 'negative',
          message: '导出失败：' + error.message
        })
      }
    }

    const showAbout = () => {
      $q.dialog({
        title: '关于 LoveLog',
        message: `
          <div style="text-align: center;">
            <div style="font-size: 48px; margin-bottom: 16px;">💕</div>
            <div style="font-size: 18px; font-weight: bold; margin-bottom: 8px;">LoveLog v2.0</div>
            <div style="color: #666; margin-bottom: 16px;">记录你们的美好时光</div>
            <div style="font-size: 14px; color: #999;">
              现已支持云端同步<br/>
              数据安全 · 多设备访问
            </div>
          </div>
        `,
        html: true,
        ok: '确定'
      })
    }

    const logout = async () => {
      $q.dialog({
        title: '确认退出',
        message: '确定要退出登录吗？',
        cancel: true,
        persistent: true
      }).onOk(async () => {
        await authStore.signOut()
        $q.notify({
          type: 'positive',
          message: '已退出登录'
        })
        router.push('/login')
      })
    }

    const checkLocalData = () => {
      const dataMigration = new DataMigration()
      hasLocalData.value = dataMigration.hasLocalData()
    }

    onMounted(() => {
      checkLocalData()
    })

    return {
      currentTab,
      currentPageTitle,
      currentProfile,
      profiles,
      profileOptions,
      tabs,
      showUserSwitchDialog,
      showEditProfileDialog,
      editingProfileId,
      editForm,
      hasLocalData,
      authStore,
      navigateToTab,
      showUserSwitcher,
      switchToProfile,
      editProfile,
      cancelEdit,
      saveProfile,
      handleAdd,
      goToMigration,
      exportData,
      showAbout,
      logout
    }
  }
})
</script>

<style scoped>
.wechat-layout {
  background-color: #f7f7f7;
}

/* 顶部导航栏 */
.header-bar {
  background: linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.toolbar-content {
  padding: 0 16px;
  min-height: 56px;
  display: flex;
  align-items: center;
}

/* 当前用户信息 */
.current-user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 16px;
  transition: background-color 0.2s ease;
}

.current-user-info:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.current-user-info .user-avatar {
  width: 28px;
  height: 28px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: white;
  border: 2px solid rgba(255, 255, 255, 0.3);
}

.current-user-info .user-name {
  font-size: 12px;
  color: white;
  font-weight: 500;
  max-width: 60px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: white;
  text-align: center;
  flex: 1;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.add-btn, .more-btn {
  color: white;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 20px;
}

.add-btn:hover, .more-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

/* 主内容区域 */
.main-container {
  background-color: #f7f7f7;
  padding-bottom: 80px;
}

/* 底部TabBar */
.footer-bar {
  background: white;
  border-top: 1px solid #e5e5e5;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
}

.tab-container {
  display: flex;
  height: 60px;
  align-items: center;
  justify-content: space-around;
  padding: 0 8px;
}

.tab-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  padding: 8px 4px;
  cursor: pointer;
  transition: all 0.2s ease;
  border-radius: 8px;
}

.tab-item:hover {
  background-color: #f5f5f5;
}

.tab-icon {
  font-size: 22px;
  color: #999;
  transition: color 0.2s ease;
  margin-bottom: 2px;
}

.tab-icon-active {
  color: #ff9a9e;
}

.tab-label {
  font-size: 11px;
  color: #999;
  font-weight: 400;
  transition: color 0.2s ease;
}

.tab-label-active {
  color: #ff9a9e;
  font-weight: 500;
}

.tab-active {
  background-color: rgba(255, 154, 158, 0.1);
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

.user-item .user-avatar {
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

.user-info .user-name {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  margin-bottom: 2px;
}

.user-status {
  font-size: 12px;
  color: #ff9a9e;
}

.switch-tip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: rgba(33, 150, 243, 0.1);
  border-radius: 6px;
  font-size: 12px;
  color: #666;
  margin-bottom: 12px;
}

.couple-info {
  padding: 8px 12px;
  background: rgba(255, 154, 158, 0.1);
  border-radius: 6px;
}

.couple-email {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #666;
}

.dialog-actions {
  padding: 0 20px 20px 20px;
  justify-content: space-between;
}

.cancel-btn {
  color: #999;
}

.settings-btn {
  color: #ff9a9e;
}

.preview-section {
  margin-top: 16px;
  padding: 12px;
  background: #f9f9f9;
  border-radius: 8px;
}

.preview-label {
  font-size: 12px;
  color: #666;
  margin-bottom: 8px;
}

.user-preview {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-preview .user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  color: white;
}
</style>