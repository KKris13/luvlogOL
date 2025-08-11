<template>
  <div class="flex flex-center bg-gradient-to-br from-pink-100 to-purple-100">
    <div class="login-container">
      <div class="text-center q-mb-lg">
        <div class="text-h4 text-pink-600 q-mb-sm">💕 LoveLog</div>
        <div class="text-subtitle1 text-grey-600">记录你们的美好时光</div>
      </div>

      <q-card class="login-card">
        <q-card-section>
          <q-tabs v-model="tab" class="text-pink-600" align="justify">
            <q-tab name="login" label="登录" />
            <q-tab name="register" label="注册" />
          </q-tabs>

          <q-separator />

          <q-tab-panels v-model="tab" animated>
            <!-- 登录面板 -->
            <q-tab-panel name="login">
              <q-form @submit="handleLogin" class="q-gutter-md">
                <q-input
                  v-model="loginForm.email"
                  type="email"
                  label="邮箱"
                  outlined
                  :rules="[val => !!val || '请输入邮箱', val => /.+@.+\..+/.test(val) || '请输入有效邮箱']"
                >
                  <template v-slot:prepend>
                    <q-icon name="email" />
                  </template>
                </q-input>

                <q-input
                  v-model="loginForm.password"
                  :type="showPassword ? 'text' : 'password'"
                  label="密码"
                  outlined
                  :rules="[val => !!val || '请输入密码']"
                >
                  <template v-slot:prepend>
                    <q-icon name="lock" />
                  </template>
                  <template v-slot:append>
                    <q-icon
                      :name="showPassword ? 'visibility_off' : 'visibility'"
                      class="cursor-pointer"
                      @click="showPassword = !showPassword"
                    />
                  </template>
                </q-input>

                <q-btn
                  type="submit"
                  label="登录"
                  color="pink"
                  class="full-width"
                  :loading="authStore.loading"
                />
              </q-form>
            </q-tab-panel>

            <!-- 注册面板 -->
            <q-tab-panel name="register">
              <q-form @submit="handleRegister" class="q-gutter-md">
                <q-input
                  v-model="registerForm.email"
                  type="email"
                  label="邮箱"
                  outlined
                  :rules="[val => !!val || '请输入邮箱', val => /.+@.+\..+/.test(val) || '请输入有效邮箱']"
                >
                  <template v-slot:prepend>
                    <q-icon name="email" />
                  </template>
                </q-input>

                <q-input
                  v-model="registerForm.password"
                  :type="showPassword ? 'text' : 'password'"
                  label="密码"
                  outlined
                  :rules="[val => !!val || '请输入密码', val => val.length >= 6 || '密码至少6位']"
                >
                  <template v-slot:prepend>
                    <q-icon name="lock" />
                  </template>
                  <template v-slot:append>
                    <q-icon
                      :name="showPassword ? 'visibility_off' : 'visibility'"
                      class="cursor-pointer"
                      @click="showPassword = !showPassword"
                    />
                  </template>
                </q-input>

                <q-input
                  v-model="registerForm.confirmPassword"
                  :type="showPassword ? 'text' : 'password'"
                  label="确认密码"
                  outlined
                  :rules="[
                    val => !!val || '请确认密码',
                    val => val === registerForm.password || '两次密码不一致'
                  ]"
                >
                  <template v-slot:prepend>
                    <q-icon name="lock" />
                  </template>
                </q-input>

                <div class="text-subtitle2 q-mt-md q-mb-sm">设置两人的个人资料</div>

                <div class="row q-gutter-md">
                  <div class="col">
                    <q-input
                      v-model="registerForm.user1Name"
                      label="用户1姓名"
                      outlined
                      :rules="[val => !!val || '请输入姓名']"
                    />
                    <q-input
                      v-model="registerForm.user1Avatar"
                      label="用户1头像"
                      outlined
                      placeholder="👤"
                    />
                    <q-input
                      v-model="registerForm.user1Color"
                      label="用户1颜色"
                      outlined
                      placeholder="#ff9a9e"
                    />
                  </div>
                  <div class="col">
                    <q-input
                      v-model="registerForm.user2Name"
                      label="用户2姓名"
                      outlined
                      :rules="[val => !!val || '请输入姓名']"
                    />
                    <q-input
                      v-model="registerForm.user2Avatar"
                      label="用户2头像"
                      outlined
                      placeholder="👥"
                    />
                    <q-input
                      v-model="registerForm.user2Color"
                      label="用户2颜色"
                      outlined
                      placeholder="#a8e6cf"
                    />
                  </div>
                </div>

                <q-btn
                  type="submit"
                  label="注册"
                  color="pink"
                  class="full-width"
                  :loading="authStore.loading"
                />
              </q-form>
            </q-tab-panel>
          </q-tab-panels>
        </q-card-section>
      </q-card>

      <div v-if="authStore.error" class="text-center q-mt-md">
        <q-banner class="bg-red-1 text-red-8">
          {{ authStore.error }}
        </q-banner>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const $q = useQuasar()
const authStore = useAuthStore()

const tab = ref('login')
const showPassword = ref(false)

const loginForm = reactive({
  email: '',
  password: ''
})

const registerForm = reactive({
  email: '',
  password: '',
  confirmPassword: '',
  user1Name: '',
  user1Avatar: '👤',
  user1Color: '#ff9a9e',
  user2Name: '',
  user2Avatar: '👥',
  user2Color: '#a8e6cf'
})

const handleLogin = async () => {
  const result = await authStore.signIn(loginForm.email, loginForm.password)
  
  if (result.success) {
    $q.notify({
      type: 'positive',
      message: '登录成功！'
    })
    router.push('/profile-select')
  } else {
    $q.notify({
      type: 'negative',
      message: result.error || '登录失败'
    })
  }
}

const handleRegister = async () => {
  const result = await authStore.signUp(registerForm.email, registerForm.password, {
    user1Name: registerForm.user1Name,
    user1Avatar: registerForm.user1Avatar,
    user1Color: registerForm.user1Color,
    user2Name: registerForm.user2Name,
    user2Avatar: registerForm.user2Avatar,
    user2Color: registerForm.user2Color
  })
  
  if (result.success) {
    if (result.needsVerification) {
      $q.notify({
        type: 'positive',
        message: '注册成功！请检查邮箱并点击验证链接，然后返回登录',
        timeout: 5000
      })
    } else {
      $q.notify({
        type: 'positive',
        message: '注册成功！'
      })
    }
    tab.value = 'login'
  } else {
    $q.notify({
      type: 'negative',
      message: result.error || '注册失败'
    })
  }
}
</script>

<style scoped>
.login-container {
  width: 100%;
  max-width: 500px;
  padding: 20px;
}

.login-card {
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.bg-gradient-to-br {
  background: linear-gradient(to bottom right, #fce7f3, #f3e8ff);
  min-height: 100vh;
}
</style>