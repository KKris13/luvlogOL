import { createClient } from '@supabase/supabase-js'

// Supabase 配置
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// 数据库表名常量
export const TABLES = {
  COUPLES: 'couples',
  USERS: 'users',
  DIARIES: 'diaries',
  DIARY_COMMENTS: 'diary_comments',
  MEDIA: 'media',
  WISHES: 'wishes',
  ANNIVERSARIES: 'anniversaries'
}