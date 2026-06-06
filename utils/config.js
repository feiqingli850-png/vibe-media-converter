module.exports = {
  cloudEnvId: "",
  rewardedVideoAdUnitId: "",
  appProfile: {
    // 正式上线前请把下面 5 个字段替换成你的真实信息。
    serviceName: "Vibe 媒体转换",
    operatorName: "请填写你的主体名称",
    contactEmail: "请填写联系邮箱",
    supportContact: "请填写客服或售后联系方式",
    privacyEffectiveDate: "2026-05-25",
    serviceSummary: "提供图片和视频格式转换、压缩参数调整与结果保存能力。"
  },
  featureFlags: {
    // false: 首页仅开放图片转换；true: 同时开放图片和视频转换。
    videoEnabled: true,
    // true: 首页显示“上线清单”入口，方便继续跟进发布工作。
    showLaunchChecklist: true
  },
  monetization: {
    // dev: 调试态，购买套餐直接发放权益；live: 正式收费态。
    paymentMode: "dev",
    // 接好微信支付商户和下单云函数后再改成 true。
    wechatPayEnabled: false,
    dailyFreeCredits: 1,
    dailyRewardCredits: 1,
    membershipDurationDays: 30,
    plans: [
      {
        id: "credit-pack-10",
        title: "转换 10 次包",
        priceLabel: "9.9 元",
        badge: "入门",
        benefitType: "credits",
        credits: 10,
        summary: "适合低频格式转换"
      },
      {
        id: "credit-pack-30",
        title: "转换 30 次包",
        priceLabel: "19.9 元",
        badge: "热卖",
        benefitType: "credits",
        credits: 30,
        summary: "适合常规运营使用"
      },
      {
        id: "monthly-pro",
        title: "月卡会员",
        priceLabel: "29.9 元",
        badge: "推荐",
        benefitType: "membership",
        membershipDays: 30,
        summary: "会员期内转换不限次"
      }
    ]
  }
};
