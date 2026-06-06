const { uploadMedia, convertMedia } = require("../../utils/api");
const { rewardedVideoAdUnitId, monetization, featureFlags } = require("../../utils/config");
const {
  buildAccountView,
  consumeUsage,
  determineUsageMode,
  getAccountState
} = require("../../utils/account");
const { purchasePlan } = require("../../utils/payment");

let rewardedVideoAd = null;

const MODE_LABEL_MAP = {
  dev: "开发模式不限次",
  member: "会员不限次",
  free: "今日免费 1 次",
  package: "消耗次数包",
  reward: "看广告再得 1 次",
  paywall: "请先购买套餐"
};

const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "bmp", "gif", "heic", "heif"];
const VIDEO_EXTENSIONS = ["mp4", "mov", "m4v", "webm", "avi", "mkv"];
const IMAGE_FORMATS = [
  { label: "JPG", value: "jpg", desc: "照片通用" },
  { label: "PNG", value: "png", desc: "保留透明" },
  { label: "WEBP", value: "webp", desc: "体积更小" },
  { label: "AVIF", value: "avif", desc: "高压缩" }
];
const VIDEO_FORMATS = [
  { label: "MP4", value: "mp4", desc: "通用播放" },
  { label: "MOV", value: "mov", desc: "剪辑友好" },
  { label: "WEBM", value: "webm", desc: "网页友好" }
];
const RESOLUTION_OPTIONS = [
  { label: "原尺寸", value: "original" },
  { label: "1080p", value: "1080p" },
  { label: "720p", value: "720p" }
];

function getExtension(filePath) {
  const cleanPath = String(filePath || "").split("?")[0];
  if (!cleanPath.includes(".")) return "";
  return cleanPath.split(".").pop().toLowerCase();
}

function detectMediaType(file, rawType) {
  if (rawType === "image" || rawType === "video") {
    return rawType;
  }

  const fileType = String((file && file.fileType) || "").toLowerCase();
  if (fileType === "image" || fileType === "video") {
    return fileType;
  }

  const mimeType = String((file && file.type) || "").toLowerCase();
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";

  const extension = getExtension(file && file.tempFilePath);
  if (VIDEO_EXTENSIONS.includes(extension)) return "video";
  if (IMAGE_EXTENSIONS.includes(extension)) return "image";

  return "image";
}

function getSourceFormat(mediaPath, mediaType) {
  const extension = getExtension(mediaPath);
  if (extension) return extension.toUpperCase();
  return mediaType === "video" ? "VIDEO" : "IMAGE";
}

Page({
  data: {
    mediaPath: "",
    mediaType: "",
    sourceFormat: "",
    targetImageFormat: "jpg",
    targetVideoFormat: "mp4",
    quality: 82,
    resolution: "original",
    stripMetadata: true,
    removeAudio: false,
    authorizedOnly: true,
    submitting: false,
    adEnabled: Boolean(rewardedVideoAdUnitId),
    adLoading: false,
    paymentMode: monetization.paymentMode,
    plans: monetization.plans,
    showPlans: false,
    purchaseLoading: false,
    showChecklist: false,
    showChecklistEntry: featureFlags.showLaunchChecklist !== false,
    usageModeLabel: MODE_LABEL_MAP.paywall,
    submitHelpText: "先上传图片或视频，再选择目标格式。",
    processTags: ["未上传素材"],
    mediaNotice: "",
    releaseChecklist: [],
    imageFormats: IMAGE_FORMATS,
    videoFormats: VIDEO_FORMATS,
    resolutionOptions: RESOLUTION_OPTIONS,
    canSubmit: false,
    account: {
      freeRemainingLabel: "0 次",
      rewardRemainingLabel: "0 次",
      packageCreditsLabel: "0 次",
      totalCredits: "不限次",
      usageMode: "dev",
      hasMembership: false,
      membershipExpiryLabel: ""
    }
  },

  onLoad() {
    this.initRewardedVideoAd();
    this.refreshAccountView();
  },

  onShow() {
    this.refreshAccountView();
  },

  onUnload() {
    if (rewardedVideoAd && typeof rewardedVideoAd.destroy === "function") {
      rewardedVideoAd.destroy();
    }
    rewardedVideoAd = null;
  },

  initRewardedVideoAd() {
    if (!rewardedVideoAdUnitId || !wx.createRewardedVideoAd) return;

    rewardedVideoAd = wx.createRewardedVideoAd({
      adUnitId: rewardedVideoAdUnitId
    });

    rewardedVideoAd.onError((error) => {
      console.warn("rewarded video ad error", error);
    });

    rewardedVideoAd.load().catch((error) => {
      console.warn("rewarded video ad preload failed", error);
    });
  },

  refreshAccountView() {
    const state = getAccountState();
    const account = buildAccountView(state, this.data.adEnabled);
    const canSubmit = Boolean(this.data.mediaPath && this.data.authorizedOnly && this.getTargetFormat());

    this.setData({
      account,
      usageModeLabel: MODE_LABEL_MAP[account.usageMode] || MODE_LABEL_MAP.paywall,
      canSubmit,
      processTags: this.buildProcessTags(),
      submitHelpText: this.buildSubmitHelpText(account.usageMode, canSubmit),
      mediaNotice: this.buildMediaNotice(),
      releaseChecklist: this.buildReleaseChecklist()
    });
  },

  buildReleaseChecklist() {
    const adReady = Boolean(rewardedVideoAdUnitId);
    const paymentReady = monetization.paymentMode === "live" && monetization.wechatPayEnabled;

    return [
      { key: "image", title: "图片格式转换", done: true, desc: "支持 JPG、PNG、WEBP、AVIF，质量参数会传给云函数处理。" },
      { key: "video", title: "视频格式转换", done: true, desc: "支持 MP4、MOV、WEBM，云函数会在有 FFmpeg 时完成转码。" },
      { key: "privacy", title: "隐私与短期存储", done: true, desc: "默认建议仅保存任务所需文件，并在 README 中声明数据处理边界。" },
      {
        key: "ads",
        title: "激励视频广告",
        done: adReady,
        desc: adReady ? "广告位已配置，后续只需真机验证完整观看与发放次数。" : "可选能力：需要在微信流量主后台创建广告位，并填入 adUnitId。"
      },
      {
        key: "payment",
        title: "微信支付下单",
        done: paymentReady,
        desc: paymentReady ? "当前配置已经切到正式付费态，下一步重点是真机验证下单与权益发放。" : "可选能力：当前仍是开发模式，正式上线前再接商户和下单云函数。"
      },
      { key: "oss", title: "开源申请材料", done: true, desc: "仓库已补 README、许可证、贡献说明和 Codex for OSS 申请草稿。" }
    ];
  },

  chooseMedia() {
    wx.chooseMedia({
      count: 1,
      mediaType: featureFlags.videoEnabled === false ? ["image"] : ["image", "video"],
      sourceType: ["album", "camera"],
      maxDuration: 120,
      success: (res) => {
        const file = res.tempFiles[0];
        const mediaType = detectMediaType(file, res.type);
        const mediaPath = file.tempFilePath;

        this.setData({
          mediaPath,
          mediaType,
          sourceFormat: getSourceFormat(mediaPath, mediaType)
        }, () => {
          this.refreshAccountView();
        });
      }
    });
  },

  getTargetFormat() {
    return this.data.mediaType === "video" ? this.data.targetVideoFormat : this.data.targetImageFormat;
  },

  selectImageFormat(event) {
    this.setData({
      targetImageFormat: event.currentTarget.dataset.value
    }, () => this.refreshAccountView());
  },

  selectVideoFormat(event) {
    this.setData({
      targetVideoFormat: event.currentTarget.dataset.value
    }, () => this.refreshAccountView());
  },

  selectResolution(event) {
    this.setData({
      resolution: event.currentTarget.dataset.value
    }, () => this.refreshAccountView());
  },

  onQualityChange(event) {
    this.setData({
      quality: Number(event.detail.value)
    }, () => this.refreshAccountView());
  },

  toggleStripMetadata(event) {
    this.setData({
      stripMetadata: typeof event.detail.value === "boolean" ? event.detail.value : !this.data.stripMetadata
    }, () => this.refreshAccountView());
  },

  toggleRemoveAudio(event) {
    this.setData({
      removeAudio: typeof event.detail.value === "boolean" ? event.detail.value : !this.data.removeAudio
    }, () => this.refreshAccountView());
  },

  toggleAuthorizedOnly() {
    this.setData({
      authorizedOnly: !this.data.authorizedOnly
    }, () => this.refreshAccountView());
  },

  buildProcessTags() {
    if (!this.data.mediaPath) {
      return ["未上传素材"];
    }

    const tags = [
      this.data.mediaType === "video" ? "视频素材" : "图片素材",
      `${this.data.sourceFormat || "源格式"} -> ${this.getTargetFormat().toUpperCase()}`,
      `质量 ${this.data.quality}`
    ];

    if (this.data.mediaType === "video") {
      tags.push(this.data.resolution === "original" ? "原分辨率" : this.data.resolution);
      if (this.data.removeAudio) tags.push("去除音轨");
    }

    if (this.data.stripMetadata) {
      tags.push("清理元数据");
    }

    return tags;
  },

  buildMediaNotice() {
    if (!this.data.mediaPath) return "";

    if (this.data.mediaType === "video") {
      return "视频转码依赖云函数里的 FFmpeg。部署时请安装依赖，并给云函数配置足够的内存与超时时间。";
    }

    if (this.data.targetImageFormat === "png") {
      return "PNG 适合保留透明背景，但文件通常会比 JPG 或 WEBP 更大。";
    }

    if (this.data.targetImageFormat === "avif") {
      return "AVIF 压缩率高，但部分旧设备或应用可能无法直接预览。";
    }

    return "JPG 适合照片，WEBP 适合网页和小体积分发。";
  },

  buildSubmitHelpText(usageMode, canSubmit) {
    if (!this.data.mediaPath) {
      return "先上传一张图片或一段视频，然后选择你想导出的目标格式。";
    }

    if (!this.data.authorizedOnly) {
      return "开始转换前需要勾选授权确认，避免误处理未授权素材。";
    }

    if (!canSubmit) {
      return "当前条件还没准备好，补齐素材或目标格式后就能开始转换。";
    }

    if (usageMode === "reward") {
      return "本次会先播放一次激励视频，完整看完后再开始转换。";
    }

    if (usageMode === "paywall") {
      return "免费次数已用完，当前需要购买次数包或会员后继续转换。";
    }

    if (usageMode === "dev") {
      return "当前是开发调试模式，这次转换不会扣减任何次数。";
    }

    return "转换完成后会进入结果页，你可以预览并保存到相册。";
  },

  showRewardedVideoAd() {
    if (!rewardedVideoAdUnitId) {
      return Promise.resolve();
    }

    if (!wx.createRewardedVideoAd || !rewardedVideoAd) {
      return Promise.reject(new Error("rewarded video ad is unavailable"));
    }

    this.setData({ adLoading: true });

    return new Promise((resolve, reject) => {
      const handleClose = (res) => {
        this.setData({ adLoading: false });

        if (rewardedVideoAd.offClose) {
          rewardedVideoAd.offClose(handleClose);
        }

        if ((res && res.isEnded) || res === undefined) {
          resolve();
          return;
        }

        reject(new Error("rewarded video ad was not completed"));
      };

      rewardedVideoAd.onClose(handleClose);

      rewardedVideoAd.show().catch(() => {
        rewardedVideoAd.load()
          .then(() => rewardedVideoAd.show())
          .catch((error) => {
            this.setData({ adLoading: false });

            if (rewardedVideoAd.offClose) {
              rewardedVideoAd.offClose(handleClose);
            }

            reject(error);
          });
      });
    });
  },

  async runTask() {
    const uploaded = await uploadMedia(this.data.mediaPath);

    return convertMedia({
      mediaUrl: uploaded.url,
      mediaId: uploaded.fileId,
      mediaType: this.data.mediaType,
      sourceFormat: this.data.sourceFormat,
      targetFormat: this.getTargetFormat(),
      quality: this.data.quality,
      resolution: this.data.resolution,
      stripMetadata: this.data.stripMetadata,
      removeAudio: this.data.removeAudio
    });
  },

  openPlans() {
    if (this.data.paymentMode === "dev") {
      wx.showToast({
        title: "当前为开发模式，套餐仅用于预览计费界面",
        icon: "none"
      });
    }

    this.setData({ showPlans: true });
  },

  openChecklist() {
    this.setData({ showChecklist: true });
  },

  closeChecklist() {
    this.setData({ showChecklist: false });
  },

  openPrivacy() {
    wx.navigateTo({
      url: "/pages/privacy/index"
    });
  },

  openAbout() {
    wx.navigateTo({
      url: "/pages/about/index"
    });
  },

  openTerms() {
    wx.navigateTo({
      url: "/pages/terms/index"
    });
  },

  closePlans() {
    this.setData({ showPlans: false });
  },

  async handlePurchase(event) {
    const { planId } = event.currentTarget.dataset;
    const plan = this.data.plans.find((item) => item.id === planId);

    if (!plan || this.data.purchaseLoading) return;

    this.setData({ purchaseLoading: true });

    try {
      const result = await purchasePlan(plan);

      wx.showToast({
        title: result.note || "购买成功",
        icon: "none"
      });

      this.setData({
        showPlans: false
      });
      this.refreshAccountView();
    } catch (error) {
      wx.showModal({
        title: "支付暂未完成",
        content: error.message || "请稍后重试",
        showCancel: false
      });
    } finally {
      this.setData({ purchaseLoading: false });
    }
  },

  async submitTask() {
    if (!this.data.canSubmit || this.data.submitting) return;
    const usageMode = determineUsageMode(getAccountState(), this.data.adEnabled);

    if (usageMode === "paywall") {
      this.openPlans();
      return;
    }

    this.setData({ submitting: true });

    try {
      if (usageMode === "reward") {
        await this.showRewardedVideoAd();
      }

      const result = await this.runTask();

      if (result.status !== "needs_config" && result.status !== "unsupported") {
        consumeUsage(usageMode);
      }

      getApp().globalData.result = {
        originalUrl: this.data.mediaPath,
        usageMode,
        accountSnapshot: buildAccountView(getAccountState(), this.data.adEnabled),
        processSummary: {
          sourceFormat: this.data.sourceFormat,
          targetFormat: this.getTargetFormat().toUpperCase(),
          quality: this.data.quality,
          resolution: this.data.resolution,
          stripMetadata: this.data.stripMetadata,
          removeAudio: this.data.removeAudio
        },
        ...result
      };

      this.refreshAccountView();

      wx.navigateTo({
        url: "/pages/result/result"
      });
    } catch (error) {
      const errorMessage = error && (error.errMsg || error.message)
        ? (error.errMsg || error.message)
        : "转换失败，请重试";

      console.error("submitTask failed", error);

      wx.showModal({
        title: usageMode === "reward" ? "转换未完成" : "转换失败",
        content: usageMode === "reward"
          ? `看广告或调用转换时失败：${errorMessage}`
          : errorMessage,
        showCancel: false
      });
    } finally {
      this.setData({ submitting: false });
    }
  }
});
