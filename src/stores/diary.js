import { defineStore } from 'pinia'
import { supabase, TABLES } from '../utils/supabase'
import { useAuthStore } from './auth'

export const useDiaryStore = defineStore('diary', {
  state: () => ({
    diaries: [],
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
          .from(TABLES.DIARIES)
          .select(`
            *,
            comments:diary_comments(*)
          `)
          .eq('couple_id', authStore.getCoupleId())
          .order('date', { ascending: false })

        if (error) throw error

        this.diaries = data || []
      } catch (error) {
        console.error('Load diaries error:', error)
        this.error = error.message
      } finally {
        this.loading = false
      }
    },

    // 获取所有日记
    async getDiaries() {
      await this.loadFromDatabase()
      return this.diaries
    },

    // 添加日记
    async addDiary(diaryData) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated || !authStore.getCurrentUserId()) {
        throw new Error('用户未登录')
      }

      this.loading = true
      try {
        const newDiary = {
          couple_id: authStore.getCoupleId(),
          title: diaryData.title,
          content: diaryData.content,
          date: diaryData.date ? new Date(diaryData.date).toISOString() : new Date().toISOString(),
          mood: diaryData.mood || '',
          photos: diaryData.photos || [],
          author_id: authStore.getCurrentUserId(),
          created_at: new Date().toISOString()
        }

        const { data, error } = await supabase
          .from(TABLES.DIARIES)
          .insert(newDiary)
          .select()
          .single()

        if (error) throw error

        // 添加到本地状态
        this.diaries.unshift({ ...data, comments: [] })
        return data
      } catch (error) {
        console.error('Add diary error:', error)
        this.error = error.message
        throw error
      } finally {
        this.loading = false
      }
    },

    // 更新日记
    async updateDiary(id, diaryData) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      this.loading = true
      try {
        const updateData = {
          title: diaryData.title,
          content: diaryData.content,
          date: diaryData.date ? new Date(diaryData.date).toISOString() : undefined,
          mood: diaryData.mood || '',
          photos: diaryData.photos || []
        }

        const { data, error } = await supabase
          .from(TABLES.DIARIES)
          .update(updateData)
          .eq('id', id)
          .eq('couple_id', authStore.getCoupleId())
          .select()
          .single()

        if (error) throw error

        // 更新本地状态
        const index = this.diaries.findIndex(diary => diary.id === id)
        if (index !== -1) {
          this.diaries[index] = { ...this.diaries[index], ...data }
        }

        return data
      } catch (error) {
        console.error('Update diary error:', error)
        this.error = error.message
        throw error
      } finally {
        this.loading = false
      }
    },

    // 添加留言
    async addComment(diaryId, commentData) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated || !authStore.getCurrentUserId()) {
        throw new Error('用户未登录')
      }

      try {
        const newComment = {
          diary_id: diaryId,
          content: commentData.content,
          author_id: authStore.getCurrentUserId(),
          created_at: new Date().toISOString()
        }

        const { data, error } = await supabase
          .from(TABLES.DIARY_COMMENTS)
          .insert(newComment)
          .select()
          .single()

        if (error) throw error

        // 添加到本地状态
        const diaryIndex = this.diaries.findIndex(diary => diary.id === diaryId)
        if (diaryIndex !== -1) {
          if (!this.diaries[diaryIndex].comments) {
            this.diaries[diaryIndex].comments = []
          }
          this.diaries[diaryIndex].comments.push(data)
        }

        return data
      } catch (error) {
        console.error('Add comment error:', error)
        this.error = error.message
        throw error
      }
    },

    // 添加回复
    async addReply(diaryId, commentId, replyData) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated || !authStore.getCurrentUserId()) {
        throw new Error('用户未登录')
      }

      try {
        const reply = {
          content: replyData.content,
          author_id: authStore.getCurrentUserId(),
          created_at: new Date().toISOString()
        }

        const { data, error } = await supabase
          .from(TABLES.DIARY_COMMENTS)
          .update({ reply })
          .eq('id', commentId)
          .eq('diary_id', diaryId)
          .select()
          .single()

        if (error) throw error

        // 更新本地状态
        const diaryIndex = this.diaries.findIndex(diary => diary.id === diaryId)
        if (diaryIndex !== -1 && this.diaries[diaryIndex].comments) {
          const commentIndex = this.diaries[diaryIndex].comments.findIndex(comment => comment.id === commentId)
          if (commentIndex !== -1) {
            this.diaries[diaryIndex].comments[commentIndex].reply = reply
          }
        }

        return reply
      } catch (error) {
        console.error('Add reply error:', error)
        this.error = error.message
        throw error
      }
    },

    // 删除回复
    async deleteReply(diaryId, commentId) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      try {
        const { data, error } = await supabase
          .from(TABLES.DIARY_COMMENTS)
          .update({ reply: null })
          .eq('id', commentId)
          .eq('diary_id', diaryId)
          .select()
          .single()

        if (error) throw error

        // 更新本地状态
        const diaryIndex = this.diaries.findIndex(diary => diary.id === diaryId)
        if (diaryIndex !== -1 && this.diaries[diaryIndex].comments) {
          const commentIndex = this.diaries[diaryIndex].comments.findIndex(comment => comment.id === commentId)
          if (commentIndex !== -1) {
            this.diaries[diaryIndex].comments[commentIndex].reply = null
          }
        }

        return true
      } catch (error) {
        console.error('Delete reply error:', error)
        this.error = error.message
        return false
      }
    },

    // 删除留言
    async deleteComment(diaryId, commentId) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      try {
        const { error } = await supabase
          .from(TABLES.DIARY_COMMENTS)
          .delete()
          .eq('id', commentId)
          .eq('diary_id', diaryId)

        if (error) throw error

        // 更新本地状态
        const diaryIndex = this.diaries.findIndex(diary => diary.id === diaryId)
        if (diaryIndex !== -1 && this.diaries[diaryIndex].comments) {
          const commentIndex = this.diaries[diaryIndex].comments.findIndex(comment => comment.id === commentId)
          if (commentIndex !== -1) {
            this.diaries[diaryIndex].comments.splice(commentIndex, 1)
          }
        }

        return true
      } catch (error) {
        console.error('Delete comment error:', error)
        this.error = error.message
        return false
      }
    },

    // 删除日记
    async deleteDiary(id) {
      const authStore = useAuthStore()
      if (!authStore.isAuthenticated) {
        throw new Error('用户未登录')
      }

      try {
        const { error } = await supabase
          .from(TABLES.DIARIES)
          .delete()
          .eq('id', id)
          .eq('couple_id', authStore.getCoupleId())

        if (error) throw error

        // 更新本地状态
        const index = this.diaries.findIndex(diary => diary.id === id)
        if (index !== -1) {
          this.diaries.splice(index, 1)
        }

        return true
      } catch (error) {
        console.error('Delete diary error:', error)
        this.error = error.message
        return false
      }
    },

    // 根据用户ID获取日记
    getDiariesByUser(userId) {
      return this.diaries.filter(diary => diary.author_id === userId)
    },

    // 根据ID获取日记
    getDiaryById(id) {
      return this.diaries.find(diary => diary.id === id)
    },

    // 订阅实时更新
    subscribeToChanges() {
      const authStore = useAuthStore()
      if (!authStore.getCoupleId()) return

      // 订阅日记变化
      const diarySubscription = supabase
        .channel('diary_changes')
        .on('postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: TABLES.DIARIES,
            filter: `couple_id=eq.${authStore.getCoupleId()}`
          },
          () => {
            this.loadFromDatabase()
          }
        )
        .subscribe()

      // 订阅评论变化
      const commentSubscription = supabase
        .channel('comment_changes')
        .on('postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: TABLES.DIARY_COMMENTS
          },
          () => {
            this.loadFromDatabase()
          }
        )
        .subscribe()

      return () => {
        supabase.removeChannel(diarySubscription)
        supabase.removeChannel(commentSubscription)
      }
    }
  }
})