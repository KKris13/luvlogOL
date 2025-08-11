import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import MainLayout from '../layouts/MainLayout.vue'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../pages/LoginPage.vue'),
    meta: { requiresGuest: true }
  },
  {
    path: '/profile-select',
    name: 'ProfileSelect',
    component: () => import('../pages/ProfileSelectPage.vue'),
    meta: { requiresAuth: true, requiresNoProfile: true }
  },
  {
    path: '/migration',
    name: 'Migration',
    component: () => import('../pages/MigrationPage.vue'),
    meta: { requiresAuth: true, requiresProfile: true }
  },
  {
    path: '/',
    component: MainLayout,
    meta: { requiresAuth: true, requiresProfile: true },
    children: [
      {
        path: '',
        redirect: '/diary'
      },
      {
        path: '/diary',
        name: 'Diary',
        component: () => import('../pages/DiaryPage.vue')
      },
      {
        path: '/media',
        name: 'Media',
        component: () => import('../pages/MediaPage.vue')
      },
      {
        path: '/wish',
        name: 'Wish',
        component: () => import('../pages/WishPage.vue')
      },
      {
        path: '/anniversary',
        name: 'Anniversary',
        component: () => import('../pages/AnniversaryPage.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 路由守卫
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  // 等待认证状态初始化
  if (!authStore.user && !authStore.loading) {
    await authStore.initialize()
  }

  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiresGuest = to.matched.some(record => record.meta.requiresGuest)
  const requiresProfile = to.matched.some(record => record.meta.requiresProfile)
  const requiresNoProfile = to.matched.some(record => record.meta.requiresNoProfile)

  // 需要游客状态（未登录）
  if (requiresGuest && authStore.isAuthenticated) {
    if (authStore.isProfileSelected) {
      next('/diary')
    } else {
      next('/profile-select')
    }
    return
  }

  // 需要登录
  if (requiresAuth && !authStore.isAuthenticated) {
    next('/login')
    return
  }

  // 需要选择身份
  if (requiresProfile && !authStore.isProfileSelected) {
    next('/profile-select')
    return
  }

  // 不能已选择身份
  if (requiresNoProfile && authStore.isProfileSelected) {
    next('/diary')
    return
  }

  next()
})

export default router