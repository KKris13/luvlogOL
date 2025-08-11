import { supabase } from './supabase'

/**
 * 数据迁移工具 - 将本地 localStorage 数据迁移到 Supabase
 */
export class DataMigration {
  constructor() {
    // 不在构造函数中初始化 authStore，而是在需要时动态获取
  }

  /**
   * 获取认证 store
   */
  getAuthStore() {
    const { useAuthStore } = require('../stores/auth')
    return useAuthStore()
  }

  /**
   * 执行完整的数据迁移
   */
  async migrateAllData() {
    const authStore = this.getAuthStore()

    if (!authStore.isAuthenticated || !authStore.getCoupleId()) {
      throw new Error('用户未登录或未设置情侣账号')
    }

    const results = {
      diaries: { success: 0, failed: 0, errors: [] },
      media: { success: 0, failed: 0, errors: [] },
      wishes: { success: 0, failed: 0, errors: [] },
      anniversaries: { success: 0, failed: 0, errors: [] }
    }

    try {
      // 迁移日记数据
      await this.migrateDiaries(results.diaries)

      // 迁移媒体数据
      await this.migrateMedia(results.media)

      // 迁移愿望数据
      await this.migrateWishes(results.wishes)

      // 迁移纪念日数据
      await this.migrateAnniversaries(results.anniversaries)

      return results
    } catch (error) {
      console.error('数据迁移失败:', error)
      throw error
    }
  }

  /**
   * 迁移日记数据
   */
  async migrateDiaries(result) {
    const authStore = this.getAuthStore()
    const localDiaries = this.getLocalData('lovelog_diaries')
    if (!localDiaries || localDiaries.length === 0) return

    for (const diary of localDiaries) {
      try {
        // 转换数据格式
        const migratedDiary = {
          couple_id: authStore.getCoupleId(),
          title: diary.title,
          content: diary.content,
          date: diary.date,
          mood: diary.mood || '',
          photos: diary.photos || [],
          author_id: diary.authorId || diary.author_id || 'user1',
          created_at: diary.createdAt || diary.created_at || new Date().toISOString()
        }

        // 插入到 Supabase
        const { data, error } = await supabase
          .from('diaries')
          .insert(migratedDiary)
          .select()
          .single()

        if (error) throw error

        // 迁移评论
        if (diary.comments && diary.comments.length > 0) {
          await this.migrateDiaryComments(data.id, diary.comments)
        }

        result.success++
      } catch (error) {
        console.error('迁移日记失败:', diary, error)
        result.failed++
        result.errors.push({ item: diary, error: error.message })
      }
    }
  }

  /**
   * 迁移日记评论
   */
  async migrateDiaryComments(diaryId, comments) {
    for (const comment of comments) {
      try {
        const migratedComment = {
          diary_id: diaryId,
          content: comment.content,
          author_id: comment.authorId || comment.author_id || 'user1',
          reply: comment.reply || null,
          created_at: comment.createdAt || comment.created_at || new Date().toISOString()
        }

        const { error } = await supabase
          .from('diary_comments')
          .insert(migratedComment)

        if (error) throw error
      } catch (error) {
        console.error('迁移评论失败:', comment, error)
      }
    }
  }

  /**
   * 迁移媒体数据
   */
  async migrateMedia(result) {
    const authStore = this.getAuthStore()
    const localMedia = this.getLocalData('lovelog_media')
    if (!localMedia || localMedia.length === 0) return

    for (const media of localMedia) {
      try {
        const migratedMedia = {
          couple_id: authStore.getCoupleId(),
          name: media.name,
          type: media.type,
          creator: media.creator || '',
          rating: media.rating || 5,
          notes: media.notes || '',
          viewers: media.viewers || (media.recorderId ? [media.recorderId] : []),
          status: media.status || (media.completedDate ? 'completed' : 'want_to_watch'),
          progress: media.progress || (media.status === 'completed' ? 100 : 0),
          want_to_watch_date: media.wantToWatchDate || null,
          start_date: media.startDate || null,
          completed_date: media.completedDate || null,
          recorder_id: media.recorderId || media.recorder_id || 'user1',
          created_at: media.createdDate || media.created_at || new Date().toISOString()
        }

        const { error } = await supabase
          .from('media')
          .insert(migratedMedia)

        if (error) throw error
        result.success++
      } catch (error) {
        console.error('迁移媒体失败:', media, error)
        result.failed++
        result.errors.push({ item: media, error: error.message })
      }
    }
  }

  /**
   * 迁移愿望数据
   */
  async migrateWishes(result) {
    const authStore = this.getAuthStore()
    const localWishes = this.getLocalData('lovelog_wishes')
    if (!localWishes || localWishes.length === 0) return

    for (const wish of localWishes) {
      try {
        const migratedWish = {
          couple_id: authStore.getCoupleId(),
          title: wish.title,
          description: wish.description || '',
          difficulty: wish.difficulty || 'medium',
          completed: wish.completed || false,
          completed_date: wish.completedDate || wish.completed_date || null,
          creator_id: wish.creatorId || wish.creator_id || 'user1',
          created_at: wish.createdDate || wish.created_at || new Date().toISOString()
        }

        const { error } = await supabase
          .from('wishes')
          .insert(migratedWish)

        if (error) throw error
        result.success++
      } catch (error) {
        console.error('迁移愿望失败:', wish, error)
        result.failed++
        result.errors.push({ item: wish, error: error.message })
      }
    }
  }

  /**
   * 迁移纪念日数据
   */
  async migrateAnniversaries(result) {
    const authStore = this.getAuthStore()
    const localAnniversaries = this.getLocalData('lovelog_anniversaries')
    if (!localAnniversaries || localAnniversaries.length === 0) return

    for (const anniversary of localAnniversaries) {
      try {
        const migratedAnniversary = {
          couple_id: authStore.getCoupleId(),
          name: anniversary.name,
          date: anniversary.date,
          description: anniversary.description || '',
          photo: anniversary.photo || '',
          created_at: anniversary.createdDate || anniversary.created_at || new Date().toISOString()
        }

        const { error } = await supabase
          .from('anniversaries')
          .insert(migratedAnniversary)

        if (error) throw error
        result.success++
      } catch (error) {
        console.error('迁移纪念日失败:', anniversary, error)
        result.failed++
        result.errors.push({ item: anniversary, error: error.message })
      }
    }
  }

  /**
   * 获取本地存储数据
   */
  getLocalData(key) {
    try {
      const data = localStorage.getItem(key)
      return data ? JSON.parse(data) : null
    } catch (error) {
      console.error('读取本地数据失败:', key, error)
      return null
    }
  }

  /**
   * 清理本地数据（迁移成功后）
   */
  clearLocalData() {
    const keys = [
      'lovelog_diaries',
      'lovelog_media', 
      'lovelog_wishes',
      'lovelog_anniversaries',
      'lovelog_users',
      'lovelog_current_user'
    ]

    keys.forEach(key => {
      localStorage.removeItem(key)
    })
  }

  /**
   * 检查是否有本地数据需要迁移
   */
  hasLocalData() {
    const keys = ['lovelog_diaries', 'lovelog_media', 'lovelog_wishes', 'lovelog_anniversaries']
    return keys.some(key => {
      const data = this.getLocalData(key)
      return data && data.length > 0
    })
  }
}

export const dataMigration = new DataMigration()