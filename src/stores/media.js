import { defineStore } from 'pinia'
import { supabase, TABLES } from '../utils/supabase'
import { useAuthStore } from './auth'

export const useMediaStore = defineStore('media', {
  state: () => ({
    mediaList: [],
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
          .from(TABLES.MEDIA)
          .select('*')
          .eq('couple_id', authStore.getCoupleId())
          .order('created_at', { ascending: false })

        if (error) throw error

        this.mediaList = data || []
      } catch (error) {
        console.error('Load media error:', error)
        this.error = error.message
      } finally {
        this.loading = false
      }
    },

    // 获取所有媒体记录
    async getMedia() {
      await this.loadFromDatabase()
      return this.mediaList.sort((a, b) => {
        // 按最新活动日期排序
        const aDate = a.completed_date || a.start_date || a.want_to_watch_date || a.created_at
        const bDate = b.completed_date || b.start_date || b.want_to_watch_date || b.created_at
        return new Date(bDate) - new Date(aDate)
      })
    },

    // 添加媒体记录
    async addMedia(mediaData) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      this.loading = true
      try {
        const newMedia = {
          couple_id: authStore.getCoupleId(),
          name: mediaData.name,
          type: mediaData.type, // movie, tv, book
          creator: mediaData.creator || '', // 导演/作者
          rating: mediaData.rating || 5,
          notes: mediaData.notes || '',
          viewers: mediaData.viewers || [], // 观看者ID数组
          status: mediaData.status || 'want_to_watch', // want_to_watch, watching, completed
          progress: mediaData.progress || 0, // 观看进度百分比
          want_to_watch_date: mediaData.wantToWatchDate || null, // 想看日期
          start_date: mediaData.startDate || null, // 开始观看日期
          completed_date: mediaData.completedDate || null, // 完成日期
          recorder_id: mediaData.recorderId || authStore.getCurrentUserId(), // 记录者ID
          created_at: new Date().toISOString()
        }

        const { data, error } = await supabase
          .from(TABLES.MEDIA)
          .insert(newMedia)
          .select()
          .single()

        if (error) throw error

        // 添加到本地状态
        this.mediaList.unshift(data)
        return data
      } catch (error) {
        console.error('Add media error:', error)
        this.error = error.message
        throw error
      } finally {
        this.loading = false
      }
    },

    // 更新媒体记录
    async updateMedia(id, mediaData) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      this.loading = true
      try {
        const updateData = {
          name: mediaData.name,
          type: mediaData.type,
          creator: mediaData.creator || '',
          rating: mediaData.rating,
          notes: mediaData.notes,
          viewers: mediaData.viewers || [],
          status: mediaData.status,
          progress: mediaData.progress || 0,
          want_to_watch_date: mediaData.wantToWatchDate,
          start_date: mediaData.startDate,
          completed_date: mediaData.completedDate
        }

        const { data, error } = await supabase
          .from(TABLES.MEDIA)
          .update(updateData)
          .eq('id', id)
          .eq('couple_id', authStore.getCoupleId())
          .select()
          .single()

        if (error) throw error

        // 更新本地状态
        const index = this.mediaList.findIndex(media => media.id === id)
        if (index !== -1) {
          this.mediaList[index] = data
        }

        return data
      } catch (error) {
        console.error('Update media error:', error)
        this.error = error.message
        throw error
      } finally {
        this.loading = false
      }
    },

    // 删除媒体记录
    async deleteMedia(id) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      try {
        const { error } = await supabase
          .from(TABLES.MEDIA)
          .delete()
          .eq('id', id)
          .eq('couple_id', authStore.getCoupleId())

        if (error) throw error

        // 更新本地状态
        const index = this.mediaList.findIndex(media => media.id === id)
        if (index !== -1) {
          this.mediaList.splice(index, 1)
        }

        return true
      } catch (error) {
        console.error('Delete media error:', error)
        this.error = error.message
        return false
      }
    },

    // 根据用户ID获取媒体记录
    getMediaByUser(userId) {
      return this.mediaList.filter(media =>
        media.viewers?.includes(userId) || media.recorder_id === userId
      ).sort((a, b) => {
        const aDate = a.completed_date || a.start_date || a.want_to_watch_date || a.created_at
        const bDate = b.completed_date || b.start_date || b.want_to_watch_date || b.created_at
        return new Date(bDate) - new Date(aDate)
      })
    },

    // 根据类型获取媒体记录
    getMediaByType(type) {
      return this.mediaList.filter(media => media.type === type)
    },

    // 根据状态获取媒体记录
    getMediaByStatus(status) {
      return this.mediaList.filter(media => media.status === status)
    },

    // 根据ID获取媒体记录
    getMediaById(id) {
      return this.mediaList.find(media => media.id === id)
    },

    // 更新媒体状态
    async updateMediaStatus(id, status, date = null) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      try {
        const updateData = { status }

        // 根据状态更新对应日期
        if (status === 'want_to_watch') {
          updateData.want_to_watch_date = date || new Date().toISOString().split('T')[0]
        } else if (status === 'watching') {
          updateData.start_date = date || new Date().toISOString().split('T')[0]
        } else if (status === 'completed') {
          updateData.completed_date = date || new Date().toISOString().split('T')[0]
          updateData.progress = 100
        }

        const { data, error } = await supabase
          .from(TABLES.MEDIA)
          .update(updateData)
          .eq('id', id)
          .eq('couple_id', authStore.getCoupleId())
          .select()
          .single()

        if (error) throw error

        // 更新本地状态
        const index = this.mediaList.findIndex(media => media.id === id)
        if (index !== -1) {
          this.mediaList[index] = data
        }

        return data
      } catch (error) {
        console.error('Update media status error:', error)
        this.error = error.message
        return null
      }
    },

    // 订阅实时更新
    subscribeToChanges() {
      const authStore = useAuthStore()
      if (!authStore.getCoupleId()) return

      const subscription = supabase
        .channel('media_changes')
        .on('postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: TABLES.MEDIA,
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