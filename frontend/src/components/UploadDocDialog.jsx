import React, { useState, useRef } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Box, Typography, LinearProgress, Alert,
  Paper, Divider, IconButton, Chip,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CloseIcon from '@mui/icons-material/Close';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import api from '../utils/api';

const STEPS = ['Uploading file', 'Extracting text', 'AI structuring', 'Saving record'];

const UploadDocDialog = ({ open, onClose, patientId, onSuccess }) => {
  const [file,        setFile]        = useState(null);
  const [step,        setStep]        = useState(-1);   // -1 = idle, 0-3 = progress, 4 = done
  const [error,       setError]       = useState('');
  const [result,      setResult]      = useState(null);
  const inputRef = useRef();

  const reset = () => {
    setFile(null);
    setStep(-1);
    setError('');
    setResult(null);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setError('');
    setResult(null);
    setStep(-1);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const f = e.dataTransfer.files?.[0];
    if (f) {
      setFile(f);
      setError('');
      setResult(null);
      setStep(-1);
    }
  };

  const handleUpload = async () => {
    if (!file || !patientId) return;
    setError('');
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('patientId', String(patientId));

    try {
      setStep(0); // uploading
      // Small delay so user sees progress step 0
      await new Promise((r) => setTimeout(r, 300));
      setStep(1); // extracting
      await new Promise((r) => setTimeout(r, 300));
      setStep(2); // AI structuring — this is the slow part

      const res = await api.post('/prescriptions/upload-doc', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 120000, // 2 min for Ollama
      });

      setStep(3); // saving
      await new Promise((r) => setTimeout(r, 200));
      setStep(4); // done
      setResult(res.data.record);
      if (onSuccess) onSuccess(res.data.record);
    } catch (err) {
      setStep(-1);
      const msg = err.response?.data?.error || err.message || 'Upload failed';
      setError(msg);
    }
  };

  const fileExt = file?.name?.split('.').pop()?.toLowerCase();
  const fileIcon = fileExt === 'pdf' ? '📄' : fileExt === 'txt' ? '📝' : '🖼️';

  return (
    <Dialog open={open} onClose={step >= 0 && step < 4 ? undefined : handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CloudUploadIcon color="primary" />
          <Typography fontWeight={700}>Upload Document</Typography>
        </Box>
        <IconButton size="small" onClick={handleClose} disabled={step >= 0 && step < 4}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <Divider />

      <DialogContent sx={{ pt: 2.5 }}>
        {/* File drop zone */}
        {step < 0 && !result && (
          <>
            <Paper
              variant="outlined"
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => inputRef.current?.click()}
              sx={{
                border: '2px dashed',
                borderColor: file ? 'primary.main' : 'grey.300',
                borderRadius: 3,
                p: 3,
                textAlign: 'center',
                cursor: 'pointer',
                bgcolor: file ? 'primary.50' : 'grey.50',
                transition: 'all 0.2s',
                '&:hover': { borderColor: 'primary.main', bgcolor: 'primary.50' },
              }}
            >
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,text/plain,image/png,image/jpeg"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              {file ? (
                <Box>
                  <Typography fontSize={32}>{fileIcon}</Typography>
                  <Typography fontWeight={600} sx={{ mt: 0.5 }}>{file.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {(file.size / 1024).toFixed(1)} KB · {file.type || 'unknown type'}
                  </Typography>
                  <Chip
                    label="Click to change file"
                    size="small"
                    sx={{ mt: 1, color: 'primary.main', borderColor: 'primary.main' }}
                    variant="outlined"
                  />
                </Box>
              ) : (
                <Box>
                  <InsertDriveFileIcon sx={{ fontSize: 48, color: 'grey.400', mb: 1 }} />
                  <Typography fontWeight={600} color="text.secondary">
                    Drag & drop or click to select a file
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    Supported: PDF · TXT · PNG · JPG (max 10 MB)
                  </Typography>
                </Box>
              )}
            </Paper>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 2, lineHeight: 1.6 }}>
              The document will be:
              <br />• <b>Text extracted</b> automatically (OCR for images, parsed for PDF)
              <br />• <b>AI-structured</b> into a formatted prescription / medical record
              <br />• <b>Saved</b> to your prescriptions — visible to you and your doctor
            </Typography>
          </>
        )}

        {/* Progress */}
        {step >= 0 && step < 4 && (
          <Box sx={{ mt: 1 }}>
            <LinearProgress variant="determinate" value={(step / 3) * 100} sx={{ borderRadius: 2, height: 8, mb: 2 }} />
            {STEPS.map((label, i) => (
              <Box key={label} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
                <Box sx={{
                  width: 20, height: 20, borderRadius: '50%',
                  bgcolor: i < step ? 'success.main' : i === step ? 'primary.main' : 'grey.300',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, color: 'white', fontWeight: 700, flexShrink: 0,
                }}>
                  {i < step ? '✓' : i + 1}
                </Box>
                <Typography
                  variant="body2"
                  fontWeight={i === step ? 700 : 400}
                  color={i < step ? 'success.main' : i === step ? 'primary.main' : 'text.disabled'}
                >
                  {label}
                  {i === 2 && step === 2 && (
                    <span style={{ fontSize: 11, marginLeft: 6, color: '#888' }}>
                      (AI structuring may take 30–60 seconds…)
                    </span>
                  )}
                </Typography>
              </Box>
            ))}
          </Box>
        )}

        {/* Success result */}
        {step === 4 && result && (
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <CheckCircleOutlineIcon color="success" />
              <Typography fontWeight={700} color="success.main">
                Document processed and saved!
              </Typography>
            </Box>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, maxHeight: 260, overflowY: 'auto', bgcolor: '#fafffe' }}>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: 12 }}>
                {result.prescription_text}
              </Typography>
            </Paper>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              Saved as prescription on {result.visit_date} · Source: {result.original_filename}
            </Typography>
          </Box>
        )}

        {/* Error */}
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        {step === 4 ? (
          <Button onClick={handleClose} variant="contained">Close</Button>
        ) : (
          <>
            <Button onClick={handleClose} disabled={step >= 0 && step < 4}>Cancel</Button>
            <Button
              onClick={handleUpload}
              variant="contained"
              disabled={!file || (step >= 0 && step < 4)}
              startIcon={<CloudUploadIcon />}
            >
              {step >= 0 && step < 4 ? 'Processing…' : 'Upload & Process'}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default UploadDocDialog;
