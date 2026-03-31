import React, { useState } from 'react';
import {
  Paper,
  Box,
  Typography,
  TextField,
  Button,
  Stack,
  Chip,
  CircularProgress,
  Alert,
} from '@mui/material';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import ScienceIcon from '@mui/icons-material/Science';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';

const specialtyChips = ['Respiratory', 'Cardiology', 'Neurology', 'Dermatology', 'General'];

const DoctorAIAgent = ({ doctorName, initialSymptoms = '', onSuggestion, onFieldsChange }) => {
  const [symptoms, setSymptoms] = useState(initialSymptoms || '');
  const [history, setHistory] = useState('');
  const [medications, setMedications] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');

  // Keep symptoms in sync when opened from different appointments
  React.useEffect(() => {
    setSymptoms(initialSymptoms || '');
    if (onFieldsChange) {
      onFieldsChange({ symptoms: initialSymptoms || '', history, medications });
    }
  }, [initialSymptoms]);

  const updateFields = (next) => {
    if (onFieldsChange) {
      onFieldsChange({
        symptoms: next.symptoms ?? symptoms,
        history: next.history ?? history,
        medications: next.medications ?? medications,
      });
    }
  };

  const runAgent = async () => {
    if (!symptoms && !history) {
      setError('Add symptoms or history first.');
      return;
    }
    setLoading(true);
    setError('');
    setAnswer('');
    try {
      const res = await fetch('/api/llm/clinical', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symptoms, history, medications, doctorName }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || 'Request failed');
      }
      const data = await res.json();
      const text = (data?.plan || '').trim() || 'No recommendation generated.';
      setAnswer(text);
      if (onSuggestion) onSuggestion(text);
    } catch (err) {
      setError(`Dr Om unavailable: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (value) => {
    setHistory((prev) => (prev ? `${prev}\n${value}` : value));
  };

  return (
    <Paper sx={{ p: 3, borderRadius: 3 }}>
      <Stack direction="row" alignItems="center" spacing={1} mb={2}>
        <SmartToyIcon color="primary" />
        <Typography variant="h6">Dr Om · AI assistant for doctors</Typography>
      </Stack>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Provide symptoms and relevant history. Output is guidance only; you remain the clinician of record.
      </Typography>

      <Stack spacing={2}>
        <TextField
          label="Symptoms"
          placeholder="e.g., fever, productive cough, chest tightness"
          multiline
          minRows={2}
          value={symptoms}
          onChange={(e) => {
            setSymptoms(e.target.value);
            updateFields({ symptoms: e.target.value });
          }}
        />
        <TextField
          label="Past history / findings"
          placeholder="Recent labs, vitals, chronic conditions, exam findings"
          multiline
          minRows={3}
          value={history}
          onChange={(e) => {
            setHistory(e.target.value);
            updateFields({ history: e.target.value });
          }}
        />
        <TextField
          label="Current meds / allergies"
          placeholder="List active medications, allergies, or none"
          multiline
          minRows={2}
          value={medications}
          onChange={(e) => {
            setMedications(e.target.value);
            updateFields({ medications: e.target.value });
          }}
        />

        <Stack direction="row" spacing={1} flexWrap="wrap">
          {specialtyChips.map((chip) => (
            <Chip
              key={chip}
              label={chip}
              icon={<ScienceIcon />}
              onClick={() => {
                quickFill(`${chip}: relevant chronic issues or prior events.`);
                updateFields({ history: `${history ? `${history}\n` : ''}${chip}: relevant chronic issues or prior events.` });
              }}
            />
          ))}
        </Stack>

        <Stack direction="row" spacing={2} alignItems="center">
          <Button
            variant="contained"
            startIcon={<MedicalServicesIcon />}
            onClick={runAgent}
            disabled={loading}
          >
            {loading ? 'Thinking...' : 'Generate plan'}
          </Button>
          <Typography variant="caption" color="text.secondary">
            Powered by Dr Om · AI clinical assistant
          </Typography>
        </Stack>

        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}>
            <CircularProgress size={22} />
          </Box>
        )}

        {error && <Alert severity="error">{error}</Alert>}
        {answer && (
          <Alert severity="info" sx={{ whiteSpace: 'pre-wrap' }}>
            {answer}
          </Alert>
        )}
      </Stack>
    </Paper>
  );
};

export default DoctorAIAgent;
