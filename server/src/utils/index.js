// Server utility helpers
export const formatApiResponse = (success, message, data = {}) => ({
  success,
  message,
  ...data
});

export const formatPagination = (page, limit, total) => ({
  page: Number(page),
  limit: Number(limit),
  total,
  pages: Math.ceil(total / Number(limit))
});
