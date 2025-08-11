// 数据导出导入工具类
export class DataManager {
  // 导出所有数据
  static exportData() {
    const data = {
      diaries: JSON.parse(localStorage.getItem('lovelog_diaries') || '[]'),
      media: JSON.parse(localStorage.getItem('lovelog_media') || '[]'),
      wishes: JSON.parse(localStorage.getItem('lovelog_wishes') || '[]'),
      anniversaries: JSON.parse(localStorage.getItem('lovelog_anniversaries') || '[]'),
      exportDate: new Date().toISOString(),
      version: '1.0'
    }
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `lovelog_backup_${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // 导入数据
  static importData(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result)
          
          // 验证数据格式
          if (!data.diaries || !data.media || !data.wishes || !data.anniversaries) {
            throw new Error('数据格式不正确')
          }

          // 导入数据到localStorage
          localStorage.setItem('lovelog_diaries', JSON.stringify(data.diaries))
          localStorage.setItem('lovelog_media', JSON.stringify(data.media))
          localStorage.setItem('lovelog_wishes', JSON.stringify(data.wishes))
          localStorage.setItem('lovelog_anniversaries', JSON.stringify(data.anniversaries))
          
          resolve(data)
        } catch (error) {
          reject(error)
        }
      }
      reader.onerror = () => reject(new Error('文件读取失败'))
      reader.readAsText(file)
    })
  }

  // 处理图片文件转换为base64
  static fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  // 验证图片文件
  static validateImageFile(file, maxSize = 20 * 1024 * 1024) { // 默认20MB
    if (!file.type.startsWith('image/')) {
      throw new Error('请选择图片文件')
    }
    if (file.size > maxSize) {
      throw new Error('图片大小不能超过20MB')
    }
    return true
  }
}