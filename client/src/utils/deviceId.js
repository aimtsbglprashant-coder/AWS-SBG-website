export const getOrCreateDeviceId = () => {
    const KEY = 'aws_sbg_device_id';
    try {
      let id = localStorage.getItem(KEY);
      if (!id) {
        id =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
        localStorage.setItem(KEY, id);
      }
      return id;
    } catch {
      return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    }
  };
  