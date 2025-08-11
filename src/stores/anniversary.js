import { defineStore } from 'pinia'
import { supabase, TABLES } from '../utils/supabase'
import { useAuthStore } from './auth'

export const useAnniversaryStore = defineStore('anniversary', {
  state: () => ({
    anniversaries: [],
    loading: false,
    error: null
  }),

  actions: {
    // 从 Supabase 加载数据
    async loadFromDatabase() {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated || !authStore.getCoupleId()) {
        return
      }

      this.loading = true
      try {
        const { data, error } = await supabase
          .from(TABLES.ANNIVERSARIES)
          .select('*')
          .eq('couple_id', authStore.getCoupleId())
          .order('date', { ascending: true })

        if (error) throw error

        this.anniversaries = data || []
      } catch (error) {
        console.error('Load anniversaries error:', error)
        this.error = error.message
      } finally {
        this.loading = false
      }
    },

    // 获取所有纪念日
    async getAnniversaries() {
      await this.loadFromDatabase()
      return this.anniversaries.sort((a, b) => new Date(a.date) - new Date(b.date))
    },

    // 添加纪念日
    async addAnniversary(anniversaryData) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      this.loading = true
      try {
        const newAnniversary = {
          couple_id: authStore.getCoupleId(),
          name: anniversaryData.name,
          date: anniversaryData.date,
          description: anniversaryData.description || '',
          photo: anniversaryData.photo || '',
          created_at: new Date().toISOString()
        }

        const { data, error } = await supabase
          .from(TABLES.ANNIVERSARIES)
          .insert(newAnniversary)
          .select()
          .single()

        if (error) throw error

        // 添加到本地状态
        this.anniversaries.push(data)
        this.anniversaries.sort((a, b) => new Date(a.date) - new Date(b.date))
        return data
      } catch (error) {
        console.error('Add anniversary error:', error)
        this.error = error.message
        throw error
      } finally {
        this.loading = false
      }
    },

    // 更新纪念日
    async updateAnniversary(id, anniversaryData) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      this.loading = true
      try {
        const updateData = {
          name: anniversaryData.name,
          date: anniversaryData.date,
          description: anniversaryData.description,
          photo: anniversaryData.photo || ''
        }

        const { data, error } = await supabase
          .from(TABLES.ANNIVERSARIES)
          .update(updateData)
          .eq('id', id)
          .eq('couple_id', authStore.getCoupleId())
          .select()
          .single()

        if (error) throw error

        // 更新本地状态
        const index = this.anniversaries.findIndex(anniversary => anniversary.id === id)
        if (index !== -1) {
          this.anniversaries[index] = data
        }

        return data
      } catch (error) {
        console.error('Update anniversary error:', error)
        this.error = error.message
        throw error
      } finally {
        this.loading = false
      }
    },

    // 删除纪念日
    async deleteAnniversary(id) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      try {
        const { error } = await supabase
          .from(TABLES.ANNIVERSARIES)
          .delete()
          .eq('id', id)
          .eq('couple_id', authStore.getCoupleId())

        if (error) throw error

        // 更新本地状态
        const index = this.anniversaries.findIndex(anniversary => anniversary.id === id)
        if (index !== -1) {
          this.anniversaries.splice(index, 1)
        }

        return true
      } catch (error) {
        console.error('Delete anniversary error:', error)
        this.error = error.message
        return false
      }
    },

    // 获取即将到来的纪念日
    getUpcomingAnniversaries(days = 30) {
      const today = new Date()
      const futureDate = new Date(today.getTime() + days * 24 * 60 * 60 * 1000)

      return this.anniversaries.filter(anniversary => {
        const anniversaryDate = new Date(anniversary.date)
        return anniversaryDate >= today && anniversaryDate <= futureDate
      }).sort((a, b) => new Date(a.date) - new Date(b.date))
    },

    // 获取最近的纪念日
    getNextAnniversary() {
      const today = new Date()

      const upcoming = this.anniversaries.filter(anniversary => {
        return new Date(anniversary.date) >= today
      })

      if (upcoming.length === 0) return null

      return upcoming.reduce((closest, current) => {
        const closestDate = new Date(closest.date)
        const currentDate = new Date(current.date)
        return currentDate < closestDate ? current : closest
      })
    },

    // 根据ID获取纪念日
    getAnniversaryById(id) {
      return this.anniversaries.find(anniversary => anniversary.id === id)
    },

    // 计算距离纪念日的天数
    getDaysUntil(date) {
      const today = new Date()
      const targetDate = new Date(date)

      // 重置时间为0点，只比较日期
      today.setHours(0, 0, 0, 0)
      targetDate.setHours(0, 0, 0, 0)

      const diffTime = targetDate - today
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

      return diffDays
    },

    // 订阅实时更新
    subscribeToChanges() {
      const authStore = useAuthStore()
      if (!authStore.getCoupleId()) return

      const subscription = supabase
        .channel('anniversary_changes')
        .on('postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: TABLES.ANNIVERSARIES,
            filter: `couple_id=eq.${authStore.getCoupleId()}`
          },
          () => {
            this.loadFromDatabase()
          }
        )
        .subscribe()

      return () => {
        supabase.removeChannel(subscription)
      }
    }
  }
})