Page({
  data: {
    badgeText: "完成",
    titleText: "转换结果已生成",
    badgeClass: "badge-success",
    processSummary: {
      sourceFormat: "",
      targetFormat: "",
      quality: 82,
      resolution: "original",
      stripMetadata: true,
      removeAudio: false
    },
    account: {
      hasMembership: false,
      totalCredits: 0,
      membershipExpiryLabel: ""
    },
    result: {
      originalUrl: "",
      resultUrl: "",
      resultType: "image",
      note: ""
    }
  },

  onLoad() {
    const result = getApp().globalData.result;
    if (!result) {
      wx.redirectTo({
        url: "/pages/index/index"
      });
      return;
    }

    const statusMap = {
      succeeded: {
        badgeText: "完成",
        titleText: "转换结果已生成",
        badgeClass: "badge-success"
      },
      needs_config: {
        badgeText: "配置",
        titleText: "等待配置转换服务",
        badgeClass: "badge-warn"
      },
      unsupported: {
        badgeText: "提示",
        titleText: "当前类型暂未处理",
        badgeClass: "badge-warn"
      },
      timeout: {
        badgeText: "超时",
        titleText: "处理时间较久",
        badgeClass: "badge-warn"
      }
    };
    const statusView = statusMap[result.status] || statusMap.succeeded;

    this.setData({
      result,
      account: result.accountSnapshot || this.data.account,
      processSummary: result.processSummary || this.data.processSummary,
      ...statusView
    });
  },

  saveResult() {
    const { resultUrl, resultType } = this.data.result;
    const saveToAlbum = (filePath) => {
      const save = resultType === "video" ? wx.saveVideoToPhotosAlbum : wx.saveImageToPhotosAlbum;

      save({
        filePath,
        success: () => {
          wx.showToast({
            title: "已保存",
            icon: "success"
          });
        },
        fail: (error) => {
          const errorMessage = error && (error.errMsg || error.message) ? (error.errMsg || error.message) : "";

          if (errorMessage.includes("auth deny") || errorMessage.includes("authorize")) {
            wx.showToast({
              title: "请先授权相册权限",
              icon: "none"
            });
            return;
          }

          wx.showModal({
            title: "保存失败",
            content: errorMessage || "请稍后重试",
            showCancel: false
          });
        }
      });
    };

    if (resultUrl && resultUrl.startsWith("cloud://") && wx.cloud) {
      wx.showLoading({ title: "准备保存" });
      wx.cloud.downloadFile({
        fileID: resultUrl,
        success: (res) => saveToAlbum(res.tempFilePath),
        fail: (error) => {
          wx.showModal({
            title: "下载失败",
            content: (error && (error.errMsg || error.message)) || "请重试",
            showCancel: false
          });
        },
        complete: () => wx.hideLoading()
      });
      return;
    }

    if (resultUrl && /^https?:\/\//.test(resultUrl)) {
      wx.showLoading({ title: "准备保存" });
      wx.downloadFile({
        url: resultUrl,
        success: (res) => {
          if (res.statusCode >= 200 && res.statusCode < 300 && res.tempFilePath) {
            saveToAlbum(res.tempFilePath);
            return;
          }

          wx.showModal({
            title: "下载失败",
            content: `下载状态异常：${res.statusCode || "未知"}`,
            showCancel: false
          });
        },
        fail: (error) => {
          wx.showModal({
            title: "下载失败",
            content: (error && (error.errMsg || error.message)) || "请重试",
            showCancel: false
          });
        },
        complete: () => wx.hideLoading()
      });
      return;
    }

    if (resultUrl) {
      saveToAlbum(resultUrl);
      return;
    }

    wx.showModal({
      title: "保存失败",
      content: "当前结果地址无效，请重新处理一次。",
      showCancel: false
    });
  },

  goBack() {
    wx.navigateBack();
  },

  retryWithRefine() {
    wx.navigateBack();
  }
});
