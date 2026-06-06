const { monetization } = require("./config");

const STORAGE_KEY = "media_converter_account_state_v1";

function getTodayKey() {
  const now = new Date();
  const month = `${now.getMonth() + 1}`.padStart(2, "0");
  const day = `${now.getDate()}`.padStart(2, "0");

  return `${now.getFullYear()}-${month}-${day}`;
}

function createDefaultState() {
  return {
    quotaDate: "",
    freeRemaining: 0,
    rewardRemaining: 0,
    packageCredits: 0,
    membershipExpiresAt: 0,
    totalProcessed: 0,
    lastPlanId: ""
  };
}

function syncDailyQuota(state) {
  const todayKey = getTodayKey();

  if (state.quotaDate !== todayKey) {
    state.quotaDate = todayKey;
    state.freeRemaining = monetization.dailyFreeCredits;
    state.rewardRemaining = monetization.dailyRewardCredits;
  }

  return state;
}

function saveState(state) {
  wx.setStorageSync(STORAGE_KEY, state);
}

function hasMembership(state) {
  return Number(state.membershipExpiresAt || 0) > Date.now();
}

function getAccountState() {
  const cached = wx.getStorageSync(STORAGE_KEY);
  const state = syncDailyQuota({
    ...createDefaultState(),
    ...(cached || {})
  });

  saveState(state);
  return state;
}

function getAvailableCredits(state) {
  if (hasMembership(state)) {
    return "unlimited";
  }

  return Math.max(0, state.freeRemaining) + Math.max(0, state.rewardRemaining) + Math.max(0, state.packageCredits);
}

function determineUsageMode(state, adEnabled) {
  if (monetization.paymentMode === "dev") return "dev";
  if (hasMembership(state)) return "member";
  if (state.freeRemaining > 0) return "free";
  if (state.packageCredits > 0) return "package";
  if (adEnabled && state.rewardRemaining > 0) return "reward";

  return "paywall";
}

function consumeUsage(mode) {
  const state = getAccountState();

  if (mode === "dev") {
    state.totalProcessed += 1;
    saveState(state);
    return state;
  }

  if (mode === "free") {
    state.freeRemaining = Math.max(0, state.freeRemaining - 1);
  } else if (mode === "package") {
    state.packageCredits = Math.max(0, state.packageCredits - 1);
  } else if (mode === "reward") {
    state.rewardRemaining = Math.max(0, state.rewardRemaining - 1);
  } else if (mode !== "member") {
    throw new Error(`Unknown usage mode: ${mode}`);
  }

  state.totalProcessed += 1;
  saveState(state);

  return state;
}

function grantPlan(plan) {
  const state = getAccountState();

  if (plan.benefitType === "membership") {
    const durationDays = Number(plan.membershipDays || monetization.membershipDurationDays || 30);
    const base = Math.max(Date.now(), Number(state.membershipExpiresAt || 0));
    state.membershipExpiresAt = base + durationDays * 24 * 60 * 60 * 1000;
  } else {
    state.packageCredits += Number(plan.credits || 0);
  }

  state.lastPlanId = plan.id;
  saveState(state);

  return state;
}

function formatMembershipExpiry(timestamp) {
  if (!timestamp || timestamp <= Date.now()) return "";

  const date = new Date(timestamp);
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${month}-${day}`;
}

function buildAccountView(state, adEnabled) {
  const usageMode = determineUsageMode(state, adEnabled);
  const totalCredits = monetization.paymentMode === "dev" ? "不限次" : getAvailableCredits(state);

  return {
    ...state,
    hasMembership: hasMembership(state),
    membershipExpiryLabel: formatMembershipExpiry(state.membershipExpiresAt),
    usageMode,
    totalCredits,
    freeRemainingLabel: `${state.freeRemaining} 次`,
    rewardRemainingLabel: adEnabled ? `${state.rewardRemaining} 次` : "未开启",
    packageCreditsLabel: `${state.packageCredits} 次`
  };
}

module.exports = {
  buildAccountView,
  consumeUsage,
  determineUsageMode,
  getAccountState,
  grantPlan
};
