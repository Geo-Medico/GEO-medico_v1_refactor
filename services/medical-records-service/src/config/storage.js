const { Storage } = require('@google-cloud/storage');

let storage = null;
let bucket = null;

const initStorage = () => {
  if (process.env.NODE_ENV === 'production' && process.env.GCS_BUCKET) {
    storage = new Storage();
    bucket = storage.bucket(process.env.GCS_BUCKET);
  }
};

const uploadFile = async (file, patientId) => {
  if (!bucket) {
    console.log('Cloud Storage not configured, file upload skipped');
    return null;
  }

  try {
    const fileName = `${patientId}/${Date.now()}_${file.originalname}`;
    const blob = bucket.file(fileName);
    
    const blobStream = blob.createWriteStream({
      resumable: false,
      metadata: {
        contentType: file.mimetype,
      },
    });

    return new Promise((resolve, reject) => {
      blobStream.on('error', (err) => reject(err));
      blobStream.on('finish', () => {
        const publicUrl = `https://storage.googleapis.com/${bucket.name}/${blob.name}`;
        resolve(publicUrl);
      });
      blobStream.end(file.buffer);
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    throw error;
  }
};

const deleteFile = async (fileUrl) => {
  if (!bucket || !fileUrl) return;

  try {
    const fileName = fileUrl.split(`${bucket.name}/`)[1];
    if (fileName) {
      await bucket.file(fileName).delete();
    }
  } catch (error) {
    console.error('Error deleting file:', error);
  }
};

initStorage();

module.exports = { uploadFile, deleteFile };
