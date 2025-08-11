import { defineStore } from 'pinia'

export const useUserStore = defineStore('user', {
  state: () => ({
    users: [],
    currentUser: null
  }),

  actions: {
    // 从localStorage加载数据
    loadFromStorage() {
      const storedUsers = localStorage.getItem('lovelog_users')
      const storedCurrentUser = localStorage.getItem('lovelog_current_user')
      
      if (storedUsers) {
        this.users = JSON.parse(storedUsers)
      }
      
      if (storedCurrentUser) {
        this.currentUser = JSON.parse(storedCurrentUser)
      }
      
      // 如果没有用户，创建默认用户
      if (this.users.length === 0) {
        this.initializeDefaultUsers()
      }
    },

    // 保存到localStorage
    saveToStorage() {
      localStorage.setItem('lovelog_users', JSON.stringify(this.users))
      localStorage.setItem('lovelog_current_user', JSON.stringify(this.currentUser))
    },

    // 初始化默认用户
    initializeDefaultUsers() {
      const defaultUsers = [
        {
          id: 'user1',
          name: '用户1',
          avatar: '👤',
          color: '#ff9a9e',
          createdAt: new Date().toISOString()
        },
        {
          id: 'user2',
          name: '用户2',
          avatar: '👥',
          color: '#a8e6cf',
          createdAt: new Date().toISOString()
        }
      ]
      
      this.users = defaultUsers
      this.currentUser = defaultUsers[0]
      this.saveToStorage()
    },

    // 获取所有用户
    getUsers() {
      this.loadFromStorage()
      return this.users
    },

    // 添加用户
    addUser(userData) {
      const newUser = {
        id: Date.now().toString(),
        name: userData.name,
        avatar: userData.avatar || '👤',
        color: userData.color || '#ff9a9e',
        createdAt: new Date().toISOString()
      }

      this.users.push(newUser)
      this.saveToStorage()
      return newUser
    },

    // 更新用户
    updateUser(id, userData) {
      const index = this.users.findIndex(user => user.id === id)
      if (index !== -1) {
        this.users[index] = {
          ...this.users[index],
          name: userData.name,
          avatar: userData.avatar,
          color: userData.color
        }
        this.saveToStorage()
        return this.users[index]
      }
      return null
    },

    // 删除用户
    deleteUser(id) {
      const index = this.users.findIndex(user => user.id === id)
      if (index !== -1) {
        this.users.splice(index, 1)
        // 如果删除的是当前用户，切换到第一个用户
        if (this.currentUser && this.currentUser.id === id) {
          this.currentUser = this.users.length > 0 ? this.users[0] : null
        }
        this.saveToStorage()
        return true
      }
      return false
    },

    // 设置当前用户
    setCurrentUser(userId) {
      const user = this.users.find(u => u.id === userId)
      if (user) {
        this.currentUser = user
        this.saveToStorage()
        return user
      }
      return null
    },

    // 获取当前用户
    getCurrentUser() {
      this.loadFromStorage()
      return this.currentUser
    },

    // 根据ID获取用户
    getUserById(id) {
      this.loadFromStorage()
      return this.users.find(user => user.id === id)
    }
  }
})