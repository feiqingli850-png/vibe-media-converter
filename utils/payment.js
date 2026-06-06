const { monetization } = require("./config");
const { grantPlan } = require("./account");

function purchasePlan(plan) {
  if (monetization.paymentMode === "dev") {
    grantPlan(plan);

    return Promise.resolve({
      mode: "dev",
      note: "开发调试模式下已直接发放权益。"
    });
  }

  if (!monetization.wechatPayEnabled) {
    return Promise.reject(new Error("支付尚未配置。请先接入微信支付商户与下单云函数。"));
  }

  return Promise.reject(new Error("当前版本尚未接入真实下单云函数。"));
}

module.exports = {
  purchasePlan
};
