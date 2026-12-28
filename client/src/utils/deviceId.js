const DEVICE_ID_KEY = 'aws_sbg_device_id';
let memoryDeviceId = null;

const generateDeviceId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
};

export const getOrCreateDeviceId = () => {
  if (memoryDeviceId) {
    return memoryDeviceId;
  }

  try {
    const existing = window.localStorage?.getItem(DEVICE_ID_KEY);
    if (existing && typeof existing === 'string' && existing.trim()) {
      memoryDeviceId = existing.trim();
      return memoryDeviceId;
    }

    const freshId = generateDeviceId();
    window.localStorage?.setItem(DEVICE_ID_KEY, freshId);
    memoryDeviceId = freshId;
    return freshId;
  } catch {
    // Keep a single ID in memory for the lifetime of the page if storage is blocked
    memoryDeviceId = generateDeviceId();
    return memoryDeviceId;
  }
};

export const getDeviceId = getOrCreateDeviceId;

export const clearDeviceId = () => {
  memoryDeviceId = null;
  try {
    window.localStorage?.removeItem(DEVICE_ID_KEY);
  } catch {
    // Ignore storage errors
  }
};
