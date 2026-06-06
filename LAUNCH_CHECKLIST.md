# Vibe 媒体转换发布检查清单

## 功能

- 图片上传可用
- 视频上传可用
- 图片格式转换可用
- 视频格式转换可用
- 质量滑杆参数生效
- 视频分辨率参数生效
- 去除音轨选项生效
- 结果页可预览图片和视频
- 保存到相册流程可用

## 云函数

- `convert-media` 已上传部署
- `cloudfunctions/convert-media/npm install` 已完成
- Sharp 可正常加载
- FFmpeg 可正常加载
- 云函数超时不低于 300 秒
- 云函数内存不低于 1024 MB
- 大文件上传限制已配置
- 源文件和结果文件有自动过期策略

## 小程序配置

- `utils/config.js` 中的 `cloudEnvId` 已替换为真实环境
- `appProfile.operatorName` 已替换为真实主体
- `appProfile.contactEmail` 已替换为真实邮箱
- `appProfile.supportContact` 已替换为真实联系方式
- `project.private.config.json` 未提交到 Git

## 合规

- 用户协议已补真实主体信息
- 隐私说明已补真实主体信息
- 上传前授权确认文案已保留
- 已明确禁止处理未授权、侵权、违法或涉密素材
- 已准备违规反馈或客服入口

## 开源

- README 已说明功能和部署方式
- LICENSE 已添加
- CONTRIBUTING 已添加
- SECURITY 已添加
- CODE_OF_CONDUCT 已添加
- Codex for OSS 申请草稿已添加到 `docs/codex-for-oss-application.md`
- GitHub 仓库公开后补截图或演示 GIF
