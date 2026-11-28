export const errorHandler = (err, req, res, next) => {
  console.error(`[AWS SBG Error] ${req.method} ${req.url} ->`, err);

  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size limit exceeded. Please upload a smaller file.'
      });
    }
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`
    });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    return res.status(400).json({
      success: false,
      message: messages.join(', ')
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A duplicate record already exists in the database.'
    });
  }

  const statusCode = res.statusCode !== 200 && res.statusCode !== 204 ? res.statusCode : 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
};
