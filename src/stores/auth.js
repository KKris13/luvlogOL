import { defineStore } from 'pinia'
import { supabase, TABLES } from '../utils/supabase'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null, // Supabase 用户
    couple: null, // 情侣账号信息
    currentProfile: null, // 当前使用的个人资料 (user1 或 user2)
    loading: false,
    error: null,
    pendingCoupleData: null // 临时存储注册时的情侣数据
  }),

  getters: {
    isAuthenticated: (state) => !!state.user,
    isProfileSelected: (state) => !!state.currentProfile,
    otherProfile: (state) => {
      if (!state.couple) return null
      return state.currentProfile?.id === state.couple.user1_id
        ? state.couple.user2_profile
        : state.couple.user1_profile
    }
  },

  actions: {
    // 初始化认证状态
    async initialize() {
      this.loading = true
      try {
        // 获取当前会话
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          this.user = session.user
          await this.loadCoupleData()

          // 从本地存储恢复当前选择的个人资料
          const savedProfile = localStorage.getItem('current_profile')
          if (savedProfile) {
            this.currentProfile = JSON.parse(savedProfile)
          }
        }

        // 监听认证状态变化
        supabase.auth.onAuthStateChange(async (event, session) => {
          if (event === 'SIGNED_IN' && session?.user) {
            this.user = session.user
            await this.loadCoupleData()
          } else if (event === 'SIGNED_OUT') {
            this.user = null
            this.couple = null
            this.currentProfile = null
            localStorage.removeItem('current_profile')
          }
        })
      } catch (error) {
        console.error('Auth initialization error:', error)
        this.error = error.message
      } finally {
        this.loading = false
      }
    },

    // 注册新的情侣账号
    async signUp(email, password, coupleData) {
      this.loading = true
      this.error = null

      try {
        // 1. 注册 Supabase 用户
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password
        })

        if (authError) throw authError

        if (authData.user) {
          // 2. 暂存情侣数据，等邮箱验证后再创建
          this.pendingCoupleData = coupleData
          localStorage.setItem('pending_couple_data', JSON.stringify(coupleData))

          return { success: true, user: authData.user, needsVerification: true }
        }
      } catch (error) {
        console.error('Sign up error:', error)
        this.error = error.message
        return { success: false, error: error.message }
      } finally {
        this.loading = false
      }
    },

    // 登录
    async signIn(email, password) {
      this.loading = true
      this.error = null

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password
        })

        if (error) throw error

        this.user = data.user
        await this.loadCoupleData()

        // 如果没有 couple 记录，尝试创建
        if (!this.couple) {
          await this.createCoupleIfNeeded()
        }

        return { success: true, user: data.user }
      } catch (error) {
        console.error('Sign in error:', error)
        this.error = error.message
        return { success: false, error: error.message }
      } finally {
        this.loading = false
      }
    },

    // 登出
    async signOut() {
      this.loading = true
      try {
        const { error } = await supabase.auth.signOut()
        if (error) throw error

        this.user = null
        this.couple = null
        this.currentProfile = null
        this.pendingCoupleData = null
        localStorage.removeItem('current_profile')
        localStorage.removeItem('pending_couple_data')
      } catch (error) {
        console.error('Sign out error:', error)
        this.error = error.message
      } finally {
        this.loading = false
      }
    },

    // 加载情侣数据
    async loadCoupleData() {
      if (!this.user) return

      try {
        const { data, error } = await supabase
          .from(TABLES.COUPLES)
          .select('*')
          .eq('auth_user_id', this.user.id)

        if (error && error.code !== 'PGRST116') {
          throw error
        }

        this.couple = data && data.length > 0 ? data[0] : null
      } catch (error) {
        console.error('Load couple data error:', error)
        this.error = error.message
      }
    },

    // 创建情侣记录（如果需要）
    async createCoupleIfNeeded() {
      if (!this.user || this.couple) return

      try {
        // 从本地存储或状态中获取情侣数据
        let coupleData = this.pendingCoupleData
        if (!coupleData) {
          const savedData = localStorage.getItem('pending_couple_data')
          if (savedData) {
            coupleData = JSON.parse(savedData)
          }
        }

        // 如果没有情侣数据，创建默认数据
        if (!coupleData) {
          coupleData = {
            user1Name: '用户1',
            user1Avatar: '👤',
            user1Color: '#ff9a9e',
            user2Name: '用户2',
            user2Avatar: '👥',
            user2Color: '#a8e6cf'
          }
        }

        const { data: coupleRecord, error: coupleError } = await supabase
          .from(TABLES.COUPLES)
          .insert({
            auth_user_id: this.user.id,
            user1_profile: {
              id: 'user1',
              name: coupleData.user1Name || '用户1',
              avatar: coupleData.user1Avatar || '👤',
              color: coupleData.user1Color || '#ff9a9e'
            },
            user2_profile: {
              id: 'user2',
              name: coupleData.user2Name || '用户2',
              avatar: coupleData.user2Avatar || '👥',
              color: coupleData.user2Color || '#a8e6cf'
            },
            created_at: new Date().toISOString()
          })
          .select()
          .single()

        if (coupleError) throw coupleError

        this.couple = coupleRecord

        // 清理临时数据
        this.pendingCoupleData = null
        localStorage.removeItem('pending_couple_data')

        return coupleRecord
      } catch (error) {
        console.error('Create couple error:', error)
        this.error = error.message
        return null
      }
    },

    // 选择当前使用的个人资料
    selectProfile(profileId) {
      if (!this.couple) return false

      if (profileId === 'user1') {
        this.currentProfile = {
          id: 'user1',
          ...this.couple.user1_profile
        }
      } else if (profileId === 'user2') {
        this.currentProfile = {
          id: 'user2', 
          ...this.couple.user2_profile
        }
      } else {
        return false
      }

      // 保存到本地存储
      localStorage.setItem('current_profile', JSON.stringify(this.currentProfile))
      return true
    },

    // 更新个人资料
    async updateProfile(profileId, profileData) {
      if (!this.couple) return false

      try {
        const updateData = {}
        if (profileId === 'user1') {
          updateData.user1_profile = {
            id: 'user1',
            ...profileData
          }
        } else if (profileId === 'user2') {
          updateData.user2_profile = {
            id: 'user2',
            ...profileData
          }
        }

        const { data, error } = await supabase
          .from(TABLES.COUPLES)
          .update(updateData)
          .eq('id', this.couple.id)
          .select()
          .single()

        if (error) throw error

        this.couple = data
        
        // 如果更新的是当前选中的个人资料，同步更新
        if (this.currentProfile?.id === profileId) {
          this.currentProfile = {
            id: profileId,
            ...profileData
          }
          localStorage.setItem('current_profile', JSON.stringify(this.currentProfile))
        }

        return true
      } catch (error) {
        console.error('Update profile error:', error)
        this.error = error.message
        return false
      }
    },

    // 获取情侣ID（用于数据关联）
    getCoupleId() {
      return this.couple?.id
    },

    // 获取当前用户ID
    getCurrentUserId() {
      return this.currentProfile?.id
    }
  }
})