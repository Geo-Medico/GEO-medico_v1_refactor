import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Container, Typography, Card, CardContent, Button, Chip,
  Grid, Paper, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, CircularProgress, Alert, Divider, Stack,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Rating,
} from '@mui/material';
import {
  Science as ScienceIcon,
  Star as StarIcon,
  CheckCircle as CheckIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

// ── colour constants ─────────────────────────────────────────────────────────
const TEAL       = '#00796B';
const TEAL_LIGHT = '#E0F2F1';
const NAVY       = '#1A2332';
const GRAY       = '#6B7A8D';
const BG         = '#F7F9FC';

// ── status config ────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  pending:         { label: 'Awaiting Selection', color: '#E65100', bg: '#FFF3E0' },
  consented:       { label: 'Lab Selected',       color: '#1565C0', bg: '#E3F2FD' },
  report_uploaded: { label: 'Report Ready',       color: '#6A1B9A', bg: '#F3E5F5' },
  completed:       { label: 'Completed',          color: '#2E7D32', bg: '#E8F5E9' },
  cancelled:       { label: 'Cancelled',          color: '#757575', bg: '#F5F5F5' },
};

export default function LabConsent({ embedded = false }) {
  const { user } = useAuth();

  const [requests, setRequests]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');

  // ── lab selection dialog ─────────────────────────────────────────────────
  const [selectOpen, setSelectOpen]         = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [labs, setLabs]                     = useState([]);
  const [labsLoading, setLabsLoading]       = useState(false);
  const [chosenLab, setChosenLab]           = useState(null);
  const [selecting, setSelecting]           = useState(false);

  // ── rating dialog ─────────────────────────────────────────────────────────
  const [ratingOpen, setRatingOpen]         = useState(false);
  const [ratingRequest, setRatingRequest]   = useState(null);
  const [ratingValue, setRatingValue]       = useState(0);
  const [ratingComment, setRatingComment]   = useState('');
  const [ratingSubmitting, setRatingSubmitting] = useState(false);

  // ── fetch consent requests ────────────────────────────────────────────────
  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/lab-consent', { params: { patientId: user.id } });
      setRequests(res.data.requests || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load lab consent requests.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  // ── real-time updates via SSE ─────────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem('token') || '';
    const es = new EventSource(`/api/lab-consent/stream?token=${encodeURIComponent(token)}`);
    ['lab_consent_created', 'lab_consent_selected', 'lab_consent_report_uploaded',
     'lab_consent_completed', 'lab_rated'].forEach((evt) => {
      es.addEventListener(evt, fetchRequests);
    });
    return () => es.close();
  }, [fetchRequests]);

  // ── mark request as complete (patient viewed report) ─────────────────────
  const handleComplete = async (reqId) => {
    try {
      await api.post(`/lab-consent/${reqId}/complete`);
      fetchRequests();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to mark as complete.');
    }
  };

  // ── open lab selection dialog ─────────────────────────────────────────────
  const openLabSelection = async (req) => {
    setSelectedRequest(req);
    setChosenLab(null);
    setSelectOpen(true);
    setLabsLoading(true);
    try {
      const res = await api.get('/lab-consent/labs');
      setLabs(res.data.labs || []);
    } catch {
      setError('Failed to load available labs.');
    } finally {
      setLabsLoading(false);
    }
  };

  // ── confirm lab selection + give consent ──────────────────────────────────
  const handleConfirmSelection = async () => {
    if (!chosenLab) return;
    setSelecting(true);
    try {
      await api.post(`/lab-consent/${selectedRequest.id}/select-lab`, {
        labProviderId: chosenLab.id,
        discountApplied: chosenLab.discount_percent || null,
      });
      setSelectOpen(false);
      fetchRequests();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to confirm lab selection.');
    } finally {
      setSelecting(false);
    }
  };

  // ── open rating dialog ────────────────────────────────────────────────────
  const openRating = (req) => {
    setRatingRequest(req);
    setRatingValue(0);
    setRatingComment('');
    setRatingOpen(true);
  };

  // ── submit rating ─────────────────────────────────────────────────────────
  const handleRatingSubmit = async () => {
    if (!ratingValue) return;
    setRatingSubmitting(true);
    try {
      await api.post('/lab-ratings', {
        labProviderId:       ratingRequest.selected_lab_provider_id,
        patientId:           user.id,
        labConsentRequestId: ratingRequest.id,
        rating:              ratingValue,
        comment:             ratingComment || null,
      });
      setRatingOpen(false);
      fetchRequests();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit rating.');
    } finally {
      setRatingSubmitting(false);
    }
  };

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <Box sx={embedded ? {} : { bgcolor: BG, minHeight: '100vh', py: 3 }}>
      <Container maxWidth="lg">

        {!embedded && (
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <ScienceIcon sx={{ fontSize: 32, color: TEAL }} />
              <Box>
                <Typography variant="h5" sx={{ fontWeight: 700, color: NAVY }}>Lab Tests</Typography>
                <Typography variant="body2" sx={{ color: GRAY }}>
                  Choose a diagnostic lab and give consent for prescribed tests
                </Typography>
              </Box>
            </Box>
            <Button
              size="small" startIcon={<RefreshIcon />}
              onClick={fetchRequests} disabled={loading}
              sx={{ color: TEAL }}
            >
              Refresh
            </Button>
          </Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>
        )}

        {/* content */}
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress sx={{ color: TEAL }} />
          </Box>
        ) : requests.length === 0 ? (
          <Paper elevation={0} sx={{ p: 6, borderRadius: 3, border: '1px solid #E8EDF2', textAlign: 'center' }}>
            <ScienceIcon sx={{ fontSize: 56, color: '#E0E0E0', mb: 2 }} />
            <Typography variant="h6" sx={{ color: GRAY, mb: 1 }}>No lab test requests</Typography>
            <Typography variant="body2" sx={{ color: GRAY }}>
              Your doctor will send lab test requests here when tests are needed.
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={2}>
            {requests.map((req) => {
              const cfg = STATUS_CONFIG[req.status] || { label: req.status, color: GRAY, bg: '#F5F5F5' };
              return (
                <Card key={req.id} elevation={0} sx={{ borderRadius: 3, border: '1px solid #E8EDF2' }}>
                  <CardContent>

                    {/* top row: request id + status */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: NAVY }}>
                          Lab Request #{req.id}
                          {req.doctor_name && (
                            <Typography component="span" variant="body2" sx={{ color: GRAY, ml: 1 }}>
                              — Dr. {req.doctor_name}
                            </Typography>
                          )}
                        </Typography>
                        {req.apmt_ref && (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.25, mb: 0.25 }}>
                            <Chip
                              label={req.apmt_ref}
                              size="small"
                              sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.75rem', bgcolor: '#E3F2FD', color: '#1565C0', letterSpacing: 0.5 }}
                            />
                            {req.apmt_date && (
                              <Typography variant="caption" sx={{ color: GRAY }}>
                                {new Date(req.apmt_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                              </Typography>
                            )}
                          </Box>
                        )}
                        <Typography variant="caption" sx={{ color: GRAY }}>
                          Requested: {new Date(req.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </Typography>
                      </Box>
                      <Chip
                        label={cfg.label}
                        size="small"
                        sx={{ bgcolor: cfg.bg, color: cfg.color, fontWeight: 700 }}
                      />
                    </Box>

                    {/* prescribed lab tests */}
                    {req.labs?.length > 0 && (
                      <Box sx={{ mb: 1.5 }}>
                        <Typography variant="body2" sx={{ color: GRAY, fontWeight: 600, mb: 0.5 }}>
                          Prescribed Tests:
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {req.labs.map((l) => (
                            <Chip
                              key={l.id}
                              label={l.name}
                              size="small"
                              sx={{ bgcolor: TEAL_LIGHT, color: TEAL, fontWeight: 600 }}
                            />
                          ))}
                        </Box>
                      </Box>
                    )}

                    {/* selected lab summary (post-consent) */}
                    {req.selected_lab_name && (
                      <Box sx={{ bgcolor: '#F1F8E9', borderRadius: 2, p: 1.5, mb: 1.5, border: '1px solid #C5E1A5' }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: '#33691E' }}>
                          Selected Lab: {req.selected_lab_name}
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 0.5 }}>
                          {req.discount_applied > 0 && (
                            <Typography variant="caption" sx={{ color: '#558B2F' }}>
                              Discount applied: {req.discount_applied}%
                            </Typography>
                          )}
                          {req.consent_given_at && (
                            <Typography variant="caption" sx={{ color: GRAY }}>
                              Consented: {new Date(req.consent_given_at).toLocaleDateString('en-IN')}
                            </Typography>
                          )}
                          {req.selected_lab_avg_rating && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <StarIcon sx={{ fontSize: 13, color: '#FFA000' }} />
                              <Typography variant="caption" sx={{ color: GRAY }}>
                                {req.selected_lab_avg_rating} ({req.selected_lab_rating_count} reviews)
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      </Box>
                    )}

                    {/* notes */}
                    {req.notes && (
                      <Typography variant="caption" sx={{ color: GRAY, display: 'block', mb: 1.5 }}>
                        Note: {req.notes}
                      </Typography>
                    )}

                    {/* action buttons */}
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                      {req.status === 'pending' && (
                        <Button
                          variant="contained" size="small"
                          onClick={() => openLabSelection(req)}
                          sx={{ bgcolor: TEAL, '&:hover': { bgcolor: '#00574B' }, fontWeight: 600, borderRadius: 2 }}
                        >
                          Choose a Lab
                        </Button>
                      )}
                      {req.report_url && (
                        <Button
                          variant="outlined" size="small"
                          component="a" href={req.report_url} target="_blank" rel="noopener noreferrer"
                          sx={{ borderColor: '#6A1B9A', color: '#6A1B9A', fontWeight: 600, borderRadius: 2 }}
                        >
                          View Report
                        </Button>
                      )}
                      {req.status === 'report_uploaded' && (
                        <Button
                          variant="contained" size="small" startIcon={<CheckIcon />}
                          onClick={() => handleComplete(req.id)}
                          sx={{ bgcolor: '#2E7D32', '&:hover': { bgcolor: '#1B5E20' }, fontWeight: 600, borderRadius: 2 }}
                        >
                          Mark Complete
                        </Button>
                      )}
                      {req.status === 'completed' && !req.patient_rated && (
                        <Button
                          variant="outlined" size="small" startIcon={<StarIcon />}
                          onClick={() => openRating(req)}
                          sx={{ borderColor: '#FFA000', color: '#E65100', fontWeight: 600, borderRadius: 2 }}
                        >
                          Rate this Lab
                        </Button>
                      )}
                    </Box>

                  </CardContent>
                </Card>
              );
            })}
          </Stack>
        )}

        {/* ══════ Lab Selection Dialog ══════ */}
        <Dialog
          open={selectOpen}
          onClose={() => { if (!selecting) setSelectOpen(false); }}
          maxWidth="md" fullWidth
        >
          <DialogTitle sx={{ fontWeight: 700, color: NAVY }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <ScienceIcon sx={{ color: TEAL }} />
              Choose a Diagnostic Lab
            </Box>
          </DialogTitle>
          <Divider />
          <DialogContent sx={{ pt: 2 }}>
            {labsLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress sx={{ color: TEAL }} />
              </Box>
            ) : labs.length === 0 ? (
              <Typography sx={{ color: GRAY, textAlign: 'center', py: 4 }}>
                No empaneled labs available at the moment.
              </Typography>
            ) : (
              <>
                {/* Prescribed tests section — shown above the lab list */}
                {selectedRequest?.labs?.length > 0 && (
                  <Box sx={{ mb: 2, p: 1.5, bgcolor: '#E8F5E9', borderRadius: 2, border: '1px solid #C8E6C9' }}>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: '#2E7D32', mb: 1 }}>
                      🧪 Tests to be performed at the selected lab:
                    </Typography>
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                      {selectedRequest.labs.map((l) => (
                        <Chip
                          key={l.id}
                          label={l.name}
                          size="small"
                          sx={{ bgcolor: TEAL_LIGHT, color: TEAL, fontWeight: 600 }}
                        />
                      ))}
                    </Box>
                  </Box>
                )}
                <Typography variant="body2" sx={{ color: GRAY, mb: 2 }}>
                  Click a row to select your preferred lab. Confirm to give consent.
                </Typography>
                <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #E0E0E0', borderRadius: 2 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: TEAL_LIGHT }}>
                        <TableCell sx={{ fontWeight: 700, color: NAVY }}>Lab Name</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: NAVY }}>Specialization</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: NAVY }}>Rating</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: NAVY }}>Discount</TableCell>
                        <TableCell sx={{ fontWeight: 700, color: NAVY }}>Address</TableCell>
                        <TableCell />
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {labs.map((lab) => {
                        const isChosen = chosenLab?.id === lab.id;
                        return (
                          <TableRow
                            key={lab.id}
                            hover
                            onClick={() => setChosenLab(lab)}
                            sx={{
                              cursor: 'pointer',
                              bgcolor: isChosen ? '#E0F2F1' : undefined,
                              outline: isChosen ? `2px solid ${TEAL}` : undefined,
                            }}
                          >
                            <TableCell sx={{ fontWeight: 600, color: NAVY }}>{lab.name}</TableCell>
                            <TableCell sx={{ color: GRAY }}>{lab.specialization || '—'}</TableCell>
                            <TableCell>
                              {lab.avg_rating ? (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                  <StarIcon sx={{ fontSize: 14, color: '#FFA000' }} />
                                  <Typography variant="body2">{lab.avg_rating}</Typography>
                                  <Typography variant="caption" sx={{ color: GRAY }}>({lab.rating_count})</Typography>
                                </Box>
                              ) : (
                                <Typography variant="caption" sx={{ color: GRAY }}>No ratings yet</Typography>
                              )}
                            </TableCell>
                            <TableCell>
                              {lab.discount_percent > 0 ? (
                                <Chip
                                  label={`${lab.discount_percent}% off`} size="small"
                                  sx={{ bgcolor: '#FFF3E0', color: '#E65100', fontWeight: 700 }}
                                />
                              ) : '—'}
                            </TableCell>
                            <TableCell sx={{ color: GRAY, fontSize: '0.75rem' }}>{lab.address || lab.city || '—'}</TableCell>
                            <TableCell sx={{ width: 32 }}>
                              {isChosen && <CheckIcon sx={{ color: TEAL, fontSize: 20 }} />}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </TableContainer>
              </>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2, gap: 1 }}>
            <Button onClick={() => setSelectOpen(false)} disabled={selecting}>Cancel</Button>
            <Button
              variant="contained"
              disabled={!chosenLab || selecting}
              onClick={handleConfirmSelection}
              sx={{ bgcolor: TEAL, '&:hover': { bgcolor: '#00574B' }, fontWeight: 600 }}
            >
              {selecting
                ? <CircularProgress size={18} color="inherit" />
                : `Confirm — ${chosenLab?.name || 'Select a lab'}`}
            </Button>
          </DialogActions>
        </Dialog>

        {/* ══════ Rating Dialog ══════ */}
        <Dialog
          open={ratingOpen}
          onClose={() => { if (!ratingSubmitting) setRatingOpen(false); }}
          maxWidth="xs" fullWidth
        >
          <DialogTitle sx={{ fontWeight: 700, color: NAVY }}>
            Rate {ratingRequest?.selected_lab_name || 'Lab'}
          </DialogTitle>
          <Divider />
          <DialogContent sx={{ pt: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
              <Rating
                value={ratingValue}
                onChange={(_, v) => setRatingValue(v)}
                size="large"
              />
            </Box>
            <TextField
              fullWidth multiline rows={3} size="small"
              placeholder="Share your experience (optional)"
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
            />
          </DialogContent>
          <DialogActions sx={{ p: 2, gap: 1 }}>
            <Button onClick={() => setRatingOpen(false)} disabled={ratingSubmitting}>Cancel</Button>
            <Button
              variant="contained"
              disabled={!ratingValue || ratingSubmitting}
              onClick={handleRatingSubmit}
              sx={{ bgcolor: '#FFA000', '&:hover': { bgcolor: '#FF8F00' }, fontWeight: 600 }}
            >
              {ratingSubmitting
                ? <CircularProgress size={18} color="inherit" />
                : 'Submit Rating'}
            </Button>
          </DialogActions>
        </Dialog>

      </Container>
    </Box>
  );
}
