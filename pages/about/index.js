const { appProfile, featureFlags, monetization, rewardedVideoAdUnitId } = require("../../utils/config");

function collectPendingProfileItems(profile) {
  const mapping = [
    { key: "operatorName", label: "主体名称" },
    { key: "contactEmail", label: "联系邮箱" },
    { key: "supportContact", label: "客服/售后联系方式" }
  ];

  return mapping
    .filter((item) => String(profile[item.key] || "").includes("请填写"))
    .map((item) => item.label);
}

Page({
  data: {
    appProfile,
    videoEnabled: featureFlags.videoEnabled !== false,
    adReady: Boolean(rewardedVideoAdUnitId),
    paymentMode: monetization.paymentMode,
    payReady: monetization.paymentMode === "live" && monetization.wechatPayEnabled,
    pendingProfileItems: collectPendingProfileItems(appProfile)
  }
});
