const API_BASE_URL = "";
const { cloudEnvId } = require("./config");

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function uploadMedia(filePath) {
  if (wx.cloud && cloudEnvId) {
    const extension = filePath.split(".").pop() || "tmp";
    const cloudPath = `uploads/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

    return wx.cloud.uploadFile({
      cloudPath,
      filePath
    }).then((res) => ({
      fileId: res.fileID,
      url: res.fileID
    }));
  }

  if (!API_BASE_URL) {
    return Promise.resolve({
      fileId: `local-${Date.now()}`,
      url: filePath
    });
  }

  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${API_BASE_URL}/media/upload`,
      filePath,
      name: "file",
      success: (res) => {
        try {
          resolve(JSON.parse(res.data));
        } catch (error) {
          reject(error);
        }
      },
      fail: reject
    });
  });
}

async function convertMedia(payload) {
  if (wx.cloud && cloudEnvId) {
    const result = await wx.cloud.callFunction({
      name: "convert-media",
      data: {
        ...payload
      }
    });

    return result.result;
  }

  if (!API_BASE_URL) {
    await delay(1800);
    return {
      taskId: `task-${Date.now()}`,
      status: "succeeded",
      resultUrl: payload.mediaUrl,
      resultType: payload.mediaType,
      outputFormat: payload.targetFormat,
      note: "当前为演示模式：已完成流程联调，部署 convert-media 云函数后会返回真实转换结果。"
    };
  }

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${API_BASE_URL}/media/convert`,
      method: "POST",
      data: payload,
      success: (res) => resolve(res.data),
      fail: reject
    });
  });
}

module.exports = {
  uploadMedia,
  convertMedia
};
