# 变现接入说明

当前项目保留了轻量变现原型，默认处于开发调试模式，不会真实扣费。

## 当前模式

配置位置：`utils/config.js`

```js
monetization: {
  paymentMode: "dev",
  wechatPayEnabled: false
}
```

`paymentMode: "dev"` 时：

- 转换不扣次数
- 套餐按钮只用于预览界面
- 购买套餐会直接发放本地权益

## 激励视频广告

1. 在微信流量主后台创建激励视频广告位。
2. 将广告位 ID 写入 `rewardedVideoAdUnitId`。
3. 真机测试完整观看、关闭广告、失败重试和次数发放。

## 次数包和会员

当前套餐配置在 `utils/config.js` 的 `plans` 数组中。上线前请确认：

- 套餐名称
- 价格文案
- 次数或会员天数
- 退款和售后说明
- 用户协议里的收费条款

## 微信支付

正式收费前需要补：

- 微信支付商户号
- 下单云函数
- 支付回调验签
- 权益发放记录
- 订单查询与异常补偿

完成后再将：

```js
paymentMode: "live",
wechatPayEnabled: true
```

## 开源建议

开源仓库默认保留变现 UI 原型即可，不要提交真实商户号、支付证书、API 密钥或生产订单配置。
