<template>
  <q-page class="flex flex-center bg-gradient-to-br from-pink-100 to-purple-100">
    <div class="migration-container">
      <div class="text-center q-mb-xl">
        <div class="text-h4 text-pink-600 q-mb-sm">数据迁移</div>
        <div class="text-subtitle1 text-grey-600">将本地数据同步到云端</div>
      </div>

      <q-card class="migration-card">
        <q-card-section>
          <div v-if="!migrationStarted && hasLocalData">
            <div class="text-h6 q-mb-md">检测到本地数据</div>
            <p class="text-body2 text-grey-600 q-mb-lg">
              我们检测到您的设备上有本地存储的数据。是否要将这些数据迁移到云端？
              迁移后，您的数据将在所有设备间同步。
            </p>
            
            <div class="q-gutter-md">
              <q-btn
                label="开始迁移"
                color="pink"
                @click="startMigration"
                :loading="migrating"
              />
              <q-btn
                label="跳过迁移"
                flat
                color="grey"
                @click="skipMigration"
              />
            </div>
          </div>

          <div v-else-if="!migrationStarted && !hasLocalData">
            <div class="text-center">
              <q-icon name="cloud_done" size="64px" color="green" class="q-mb-md" />
              <div class="text-h6 q-mb-md">无需迁移</div>
              <p class="text-body2 text-grey-600 q-mb-lg">
                未检测到本地数据，您可以直接开始使用云端同步功能。
              </p>
              <q-btn
                label="开始使用"
                color="pink"
                @click="goToApp"
              />
            </div>
          </div>

          <div v-else-if="migrating">
            <div class="text-h6 q-mb-md">正在迁移数据...</div>
            <q-linear-progress
              :value="migrationProgress"
              color="pink"
              class="q-mb-md"
            />
            <div class="text-caption text-grey-600">
              {{ migrationStatus }}
            </div>
          </div>

          <div v-else-if="migrationCompleted">
            <div class="text-center">
              <q-icon 
                :name="migrationSuccess ? 'check_circle' : 'error'" 
                :color="migrationSuccess ? 'green' : 'red'" 
                size="64px" 
                class="q-mb-md" 
              />
              <div class="text-h6 q-mb-md">
                {{ migrationSuccess ? '迁移完成' : '迁移失败' }}
              </div>
              
              <div v-if="migrationSuccess" class="q-mb-lg">
                <p class="text-body2 text-grey-600 q-mb-md">
                  数据迁移成功！您的数据现在已同步到云端。
                </p>
                <div class="migration-summary">
                  <div class="row q-gutter-md">
                    <div class="col">
                      <q-chip color="green" text-color="white" icon="book">
                        日记: {{ migrationResults.diaries?.success || 0 }}
                      </q-chip>
                    </div>
                    <div class="col">
                      <q-chip color="blue" text-color="white" icon="movie">
                        媒体: {{ migrationResults.media?.success || 0 }}
                      </q-chip>
                    </div>
                    <div class="col">
                      <q-chip color="purple" text-color="white" icon="star">
                        愿望: {{ migrationResults.wishes?.success || 0 }}
                      </q-chip>
                    </div>
                    <div class="col">
                      <q-chip color="orange" text-color="white" icon="event">
                        纪念日: {{ migrationResults.anniversaries?.success || 0 }}
                      </q-chip>
                    </div>
                  </div>
                </div>
              </div>

              <div v-else class="q-mb-lg">
                <p class="text-body2 text-red-600 q-mb-md">
                  数据迁移过程中出现错误，请重试或联系支持。
                </p>
                <q-btn
                  label="重试迁移"
                  color="pink"
                  @click="retryMigration"
                />
              </div>

              <q-btn
                v-if="migrationSuccess"
                label="开始使用"
                color="pink"
                @click="goToApp"
              />
            </div>
          </div>
        </q-card-section>
      </q-card>
    </div>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { DataMigration } from '../utils/migration'

const router = useRouter()
const $q = useQuasar()

const hasLocalData = ref(false)
const migrationStarted = ref(false)
const migrating = ref(false)
const migrationCompleted = ref(false)
const migrationSuccess = ref(false)
const migrationProgress = ref(0)
const migrationStatus = ref('')
const migrationResults = ref({})

onMounted(() => {
  checkLocalData()
})

const checkLocalData = () => {
  const dataMigration = new DataMigration()
  hasLocalData.value = dataMigration.hasLocalData()
}

const startMigration = async () => {
  migrationStarted.value = true
  migrating.value = true
  migrationProgress.value = 0
  migrationStatus.value = '准备迁移数据...'

  try {
    // 模拟进度更新
    const progressInterval = setInterval(() => {
      if (migrationProgress.value < 0.9) {
        migrationProgress.value += 0.1
      }
    }, 500)

    migrationStatus.value = '正在迁移数据到云端...'
    const dataMigration = new DataMigration()
    const results = await dataMigration.migrateAllData()
    
    clearInterval(progressInterval)
    migrationProgress.value = 1
    migrationStatus.value = '迁移完成'
    
    migrationResults.value = results
    migrationSuccess.value = true
    
    // 清理本地数据
    dataMigration.clearLocalData()
    
    $q.notify({
      type: 'positive',
      message: '数据迁移成功！'
    })
  } catch (error) {
    console.error('迁移失败:', error)
    migrationSuccess.value = false
    migrationStatus.value = '迁移失败: ' + error.message
    
    $q.notify({
      type: 'negative',
      message: '数据迁移失败: ' + error.message
    })
  } finally {
    migrating.value = false
    migrationCompleted.value = true
  }
}

const retryMigration = () => {
  migrationStarted.value = false
  migrationCompleted.value = false
  migrationSuccess.value = false
  migrationProgress.value = 0
  migrationStatus.value = ''
  migrationResults.value = {}
}

const skipMigration = () => {
  $q.dialog({
    title: '确认跳过',
    message: '跳过迁移将丢失本地数据，确定要继续吗？',
    cancel: true,
    persistent: true
  }).onOk(() => {
    goToApp()
  })
}

const goToApp = () => {
  router.push('/diary')
}
</script>

<style scoped>
.migration-container {
  width: 100%;
  max-width: 600px;
  padding: 20px;
}

.migration-card {
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
}

.migration-summary {
  background: rgba(236, 72, 153, 0.1);
  border-radius: 8px;
  padding: 16px;
}

.bg-gradient-to-br {
  background: linear-gradient(to bottom right, #fce7f3, #f3e8ff);
  min-height: 100vh;
}
</style>