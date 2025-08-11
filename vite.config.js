import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { quasar, transformAssetUrls } from '@quasar/vite-plugin'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue({
      template: { transformAssetUrls }
    }),
    quasar({
      // 暂时移除 sassVariables 配置以避免导入错误
      // sassVariables: 'src/quasar-variables.sass'
    })
  ],
  server: {
    host: '0.0.0.0',
    port: 3000
  }
})