import multer from "multer";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "image/heic",
  "image/heif",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB per image
    files: 8,
  },
  fileFilter: (req, file, cb) => {
    if (
      ALLOWED_MIME_TYPES.has(file.mimetype?.toLowerCase()) ||
      file.mimetype?.startsWith("image/")
    ) {
      cb(null, true);
      return;
    }
    const err = new Error(
      `Unsupported file type (${file.mimetype || "unknown"}). Please upload an image.`
    );
    err.statusCode = 400;
    cb(err);
  },
});

function createMulterMiddleware(multerHandler) {
  return (req, res, next) => {
    multerHandler(req, res, (err) => {
      if (!err) {
        next();
        return;
      }

      if (err instanceof multer.MulterError) {
        const error = new Error(
          err.code === "LIMIT_FILE_SIZE"
            ? "Each image must be 5 MB or smaller."
            : err.code === "LIMIT_FILE_COUNT"
              ? "You can upload up to 8 images at once."
              : err.message
        );
        error.statusCode = 400;
        next(error);
        return;
      }

      err.statusCode = err.statusCode || 400;
      next(err);
    });
  };
}

export const uploadProductImagesMiddleware = createMulterMiddleware(
  upload.array("images", 8)
);

export const uploadSingleImageMiddleware = createMulterMiddleware(
  upload.single("image")
);
