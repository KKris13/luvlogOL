import { defineStore } from 'pinia'
import { supabase, TABLES } from '../utils/supabase'
import { useAuthStore } from './auth'

export const useWishStore = defineStore('wish', {
  state: () => ({
    wishes: [],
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
          .from(TABLES.WISHES)
          .select('*')
          .eq('couple_id', authStore.getCoupleId())
          .order('created_at', { ascending: false })

        if (error) throw error

        this.wishes = data || []
      } catch (error) {
        console.error('Load wishes error:', error)
        this.error = error.message
      } finally {
        this.loading = false
      }
    },

    // 获取所有愿望
    async getWishes() {
      await this.loadFromDatabase()
      return this.wishes.sort((a, b) => {
        // 未完成的排在前面，然后按创建时间排序
        if (a.completed !== b.completed) {
          return a.completed ? 1 : -1
        }
        return new Date(b.created_at) - new Date(a.created_at)
      })
    },

    // 添加愿望
    async addWish(wishData) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated || !authStore.getCurrentUserId()) {
        throw new Error('用户未登录')
      }

      this.loading = true
      try {
        const newWish = {
          couple_id: authStore.getCoupleId(),
          title: wishData.title,
          description: wishData.description,
          difficulty: wishData.difficulty || 'medium', // easy, medium, hard
          completed: false,
          created_at: new Date().toISOString(),
          completed_date: null,
          creator_id: authStore.getCurrentUserId()
        }

        const { data, error } = await supabase
          .from(TABLES.WISHES)
          .insert(newWish)
          .select()
          .single()

        if (error) throw error

        // 添加到本地状态
        this.wishes.unshift(data)
        return data
      } catch (error) {
        console.error('Add wish error:', error)
        this.error = error.message
        throw error
      } finally {
        this.loading = false
      }
    },

    // 更新愿望
    async updateWish(id, wishData) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      this.loading = true
      try {
        const updateData = {
          title: wishData.title,
          description: wishData.description,
          difficulty: wishData.difficulty || 'medium'
        }

        const { data, error } = await supabase
          .from(TABLES.WISHES)
          .update(updateData)
          .eq('id', id)
          .eq('couple_id', authStore.getCoupleId())
          .select()
          .single()

        if (error) throw error

        // 更新本地状态
        const index = this.wishes.findIndex(wish => wish.id === id)
        if (index !== -1) {
          this.wishes[index] = data
        }

        return data
      } catch (error) {
        console.error('Update wish error:', error)
        this.error = error.message
        throw error
      } finally {
        this.loading = false
      }
    },

    // 切换愿望完成状态
    async toggleWish(id) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      try {
        const wish = this.wishes.find(w => w.id === id)
        if (!wish) return null

        const updateData = {
          completed: !wish.completed,
          completed_date: !wish.completed ? new Date().toISOString() : null
        }

        const { data, error } = await supabase
          .from(TABLES.WISHES)
          .update(updateData)
          .eq('id', id)
          .eq('couple_id', authStore.getCoupleId())
          .select()
          .single()

        if (error) throw error

        // 更新本地状态
        const index = this.wishes.findIndex(wish => wish.id === id)
        if (index !== -1) {
          this.wishes[index] = data
        }

        return data
      } catch (error) {
        console.error('Toggle wish error:', error)
        this.error = error.message
        return null
      }
    },

    // 删除愿望
    async deleteWish(id) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      try {
        const { error } = await supabase
          .from(TABLES.WISHES)
          .delete()
          .eq('id', id)
          .eq('couple_id', authStore.getCoupleId())

        if (error) throw error

        // 更新本地状态
        const index = this.wishes.findIndex(wish => wish.id === id)
        if (index !== -1) {
          this.wishes.splice(index, 1)
        }

        return true
      } catch (error) {
        console.error('Delete wish error:', error)
        this.error = error.message
        return false
      }
    },

    // 根据用户ID获取愿望
    getWishesByUser(userId) {
      return this.wishes.filter(wish => wish.creator_id === userId).sort((a, b) => {
        if (a.completed !== b.completed) {
          return a.completed ? 1 : -1
        }
        return new Date(b.created_at) - new Date(a.created_at)
      })
    },

    // 获取已完成的愿望
    getCompletedWishes() {
      return this.wishes.filter(wish => wish.completed)
    },

    // 获取未完成的愿望
    getPendingWishes() {
      return this.wishes.filter(wish => !wish.completed)
    },

    // 根据ID获取愿望
    getWishById(id) {
      return this.wishes.find(wish => wish.id === id)
    },

    // 订阅实时更新
    subscribeToChanges() {
      const authStore = useAuthStore()
      if (!authStore.getCoupleId()) return

      const subscription = supabase
        .channel('wish_changes')
        .on('postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: TABLES.WISHES,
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