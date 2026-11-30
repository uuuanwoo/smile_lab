# 素材与运行库

## 当前主界面资源

- `dist/assets/live-ui.svg`、`live-ui-clear.svg`：用户提供的手机画框与直播界面，两种状态用于清屏开关。
- `dist/assets/wealth-photo/`：用户提供的招财元素与福袋图片，经裁切与缩小后作为透明纹理复用。
- `dist/icon.svg`：与页面品牌一致的粉紫色笑脸矢量图标。

用户提供的素材没有在本仓库中被重新授予开源许可。此项目为互动设计原型。

## 第三方运行库

- MediaPipe Tasks Vision 0.10.21 与 Face Landmarker float16 v1：用于面部关键点和 blendshape 系数，见 `dist/vendor/THIRD_PARTY_NOTICES.md`。

主页面从本站加载运行库与模型，不依赖运行时第三方 CDN 下载。
