<template>
  <div class="flex flex-center bg-gradient-to-br from-pink-100 to-purple-100">
    <div class="profile-container">
      <div class="text-center q-mb-xl">
        <div class="text-h4 text-pink-600 q-mb-sm">选择你的身份</div>
        <div class="text-subtitle1 text-grey-600">选择你是哪一位，开始记录美好时光</div>
      </div>

      <div class="row q-gutter-lg justify-center">
        <div class="col-auto">
          <q-card
            class="profile-card cursor-pointer"
            :class="{ 'selected': selectedProfile === 'user1' }"
            @click="selectProfile('user1')"
          >
            <q-card-section class="text-center">
              <div class="avatar-container q-mb-md">
                <div
                  class="avatar"
                  :style="{ backgroundColor: authStore.couple?.user1_profile?.color || '#ff9a9e' }"
                >
                  {{ authStore.couple?.user1_profile?.avatar || '👤' }}
                </div>
              </div>
              <div class="text-h6">{{ authStore.couple?.user1_profile?.name || '用户1' }}</div>
            </q-card-section>
          </q-card>
        </div>

        <div class="col-auto">
          <q-card
            class="profile-card cursor-pointer"
            :class="{ 'selected': selectedProfile === 'user2' }"
            @click="selectProfile('user2')"
          >
            <q-card-section class="text-center">
              <div class="avatar-container q-mb-md">
                <div
                  class="avatar"
                  :style="{ backgroundColor: authStore.couple?.user2_profile?.color || '#a8e6cf' }"
                >
                  {{ authStore.couple?.user2_profile?.avatar || '👥' }}
                </div>
              </div>
              <div class="text-h6">{{ authStore.couple?.user2_profile?.name || '用户2' }}</div>
            </q-card-section>
          </q-card>
        </div>
      </div>

      <div class="text-center q-mt-xl">
        <q-btn
          label="确认选择"
          color="pink"
          size="lg"
          :disabled="!selectedProfile"
          @click="confirmSelection"
        />
      </div>

      <div class="text-center q-mt-md">
        <q-btn
          label="退出登录"
          flat
          color="grey"
          @click="logout"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const $q = useQuasar()
const authStore = useAuthStore()

const selectedProfile = ref('')

const selectProfile = (profileId) => {
  selectedProfile.value = profileId
}

const confirmSelection = () => {
  if (selectedProfile.value) {
    authStore.selectProfile(selectedProfile.value)
    $q.notify({
      type: 'positive',
      message: '身份选择成功！'
    })
    router.push('/diary')
  }
}

const logout = async () => {
  await authStore.signOut()
  router.push('/login')
}
</script>

<style scoped>
.profile-container {
  width: 100%;
  max-width: 600px;
  padding: 20px;
}

.profile-card {
  width: 200px;
  border-radius: 16px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

.profile-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.profile-card.selected {
  border: 3px solid #ec4899;
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(236, 72, 153, 0.3);
}

.avatar-container {
  display: flex;
  justify-content: center;
}

.avatar {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  color: white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.bg-gradient-to-br {
  background: linear-gradient(to bottom right, #fce7f3, #f3e8ff);
  min-height: 100vh;
}
</style>