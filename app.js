const { cloudEnvId } = require("./utils/config");

App({
  onLaunch() {
    if (wx.cloud) {
      wx.cloud.init({
        env: cloudEnvId || undefined,
        traceUser: true
      });
    }
  },

  globalData: {
    result: null
  }
});
