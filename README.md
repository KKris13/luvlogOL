# LoveLog - 恋爱日常记录应用

一款轻量级的恋爱日常记录应用，帮助情侣记录美好时光。

## 功能特性

- 📖 **恋爱日记** - 记录每日的甜蜜时光
- 🎬 **影音书记录** - 记录一起看过的电影、电视剧和书籍
- ⭐ **愿望清单** - 记录彼此的心愿和梦想
- 💕 **纪念日倒计时** - 重要日子提醒，不错过每个特殊时刻

## 技术栈

- **前端框架**: Vue 3 + Vite
- **UI组件库**: Quasar Framework
- **状态管理**: Pinia
- **路由**: Vue Router
- **数据存储**: localStorage (离线版本)

## 快速开始

### 安装依赖

```bash
npm install
```

### 开发环境运行

```bash
npm run dev
```

应用将在 `http://localhost:3000` 启动

### 构建生产版本

```bash
npm run build
```

## 项目结构

```
src/
├── components/          # 公共组件
├── layouts/            # 布局组件
│   └── MainLayout.vue  # 主布局（包含底部导航）
├── pages/              # 页面组件
│   ├── DiaryPage.vue   # 日记页面
│   ├── MediaPage.vue   # 影音书页面
│   ├── WishPage.vue    # 愿望清单页面
│   └── AnniversaryPage.vue # 纪念日页面
├── router/             # 路由配置
│   └── index.js
├── stores/             # 状态管理
│   ├── diary.js        # 日记数据管理
│   ├── media.js        # 影音书数据管理
│   ├── wish.js         # 愿望数据管理
│   └── anniversary.js  # 纪念日数据管理
├── App.vue             # 根组件
└── main.js             # 入口文件
```

## 数据存储

当前版本使用 `localStorage` 进行本地数据存储，数据结构如下：

- `lovelog_diaries` - 日记数据
- `lovelog_media` - 影音书数据
- `lovelog_wishes` - 愿望清单数据
- `lovelog_anniversaries` - 纪念日数据

## 后续计划

- [ ] 添加照片上传功能
- [ ] 接入 Firebase 实现云端同步
- [ ] 支持用户注册登录
- [ ] 双人互动功能
- [ ] 打包为 Android APK

## 开发说明

本项目采用移动端优先的响应式设计，主要针对手机端使用体验进行优化。