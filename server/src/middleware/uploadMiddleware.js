import multer from 'multer';

const storage = multer.memoryStorage();

const singleMulter = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.originalname.toLowerCase().endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file format. Only PDF files are accepted.'));
    }
  }
}).fields([
  { name: 'certificateFile', maxCount: 1 },
  { name: 'pdf', maxCount: 1 },
  { name: 'quizPdf', maxCount: 1 },
  { name: 'file', maxCount: 1 }
]);

export const singlePdfUpload = (req, res, next) => {
  singleMulter(req, res, (err) => {
    if (err) return next(err);
    if (req.files) {
      req.file =
        req.files['certificateFile']?.[0] ||
        req.files['pdf']?.[0] ||
        req.files['quizPdf']?.[0] ||
        req.files['file']?.[0] ||
        null;
    }
    next();
  });
};

const bulkMulter = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = file.originalname.toLowerCase();
    const isZip = file.fieldname === 'zipFile' || file.fieldname === 'zip';
    const isCsv = file.fieldname === 'csvFile' || file.fieldname === 'csv';
    if (isZip && (ext.endsWith('.zip') || file.mimetype.includes('zip') || file.mimetype.includes('octet-stream'))) {
      cb(null, true);
    } else if (isCsv && (ext.endsWith('.csv') || file.mimetype.includes('csv') || file.mimetype.includes('text'))) {
      cb(null, true);
    } else {
      cb(new Error(`Unexpected file format for field "${file.fieldname}". Accepted: .zip and .csv`));
    }
  }
}).fields([
  { name: 'zipFile', maxCount: 1 },
  { name: 'zip', maxCount: 1 },
  { name: 'csvFile', maxCount: 1 },
  { name: 'csv', maxCount: 1 }
]);

export const bulkUploadMiddleware = (req, res, next) => {
  bulkMulter(req, res, (err) => {
    if (err) return next(err);
    if (req.files) {
      if (!req.files.zipFile && req.files.zip) req.files.zipFile = req.files.zip;
      if (!req.files.csvFile && req.files.csv) req.files.csvFile = req.files.csv;
    }
    next();
  });
};

export const replacePdfUpload = singlePdfUpload;
export const quizPdfUpload = singlePdfUpload;
