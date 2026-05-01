import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box, Typography, Paper, Button, Grid, Chip, Stack,
  FormControl, Select, MenuItem,
  CircularProgress, Alert, Divider, Card, CardContent,
} from '@mui/material';
import StarIcon            from '@mui/icons-material/Star';
import CheckCircleIcon     from '@mui/icons-material/CheckCircle';
import HourglassTopIcon    from '@mui/icons-material/HourglassTop';
import CancelIcon          from '@mui/icons-material/Cancel';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth }         from '../context/AuthContext';
import api                 from '../utils/api';

const NAVY = '#1A2332';
const TEAL = '#00796B';

const CONDITION_LABELS = {
  diabetes: 'Diabetes', cardio: 'Cardiology', mental_health: 'Mental Health',
  maternal: 'Maternal Care', oncology: 'Oncology', respiratory: 'Respiratory',
  ortho: 'Orthopaedics', paediatric: 'Paediatrics', general: 'General',
};

const CONDITION_COLORS = {
  diabetes:     { border: '#3b82f6', chip: '#dbeafe', chipText: '#1e40af' },
  cardio:       { border: '#ef4444', chip: '#fee2e2', chipText: '#991b1b' },
  mental_health:{ border: '#8b5cf6', chip: '#ede9fe', chipText: '#5b21b6' },
  maternal:     { border: '#ec4899', chip: '#fce7f3', chipText: '#9d174d' },
  oncology:     { border: '#f97316', chip: '#ffedd5', chipText: '#9a3412' },
  respiratory:  { border: '#06b6d4', chip: '#cffafe', chipText: '#155e75' },
  ortho:        { border: '#84cc16', chip: '#ecfccb', chipText: '#3f6212' },
  paediatric:   { border: '#f59e0b', chip: '#fef3c7', chipText: '#92400e' },
  general:      { border: '#94a3b8', chip: '#f1f5f9', chipText: '#475569' },
};

const DURATION_LABELS = { ongoing: 'Ongoing', '3_months': '3 Months', '6_months': '6 Months', '1_year': '1 Year' };

const TIER_COLORS = {
  silver: { bg: '#f0f0f0', text: '#555',    accent: '#94a3b8', starColor: '#94a3b8' },
  gold:   { bg: '#fef3c7', text: '#92400e', accent: '#d97706', starColor: '#d97706' },
};

const STATUS_COLOR = {
  pending:   { bg: '#fef3c7', text: '#92400e' },
  approved:  { bg: '#d1fae5', text: '#065f46' },
  active:    { bg: '#dbeafe', text: '#1e40af' },
  rejected:  { bg: '#fee2e2', text: '#991b1b' },
  cancelled: { bg: '#f3f4f6', text: '#6b7280' },
};

const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
const fmtPrice = (v) => `â‚¹${Number(v || 0).toLocaleString('en-IN')}`;

export default function CarePlanBrowse() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { patientId } = useParams();

  const planUrl  = (planId) => patientId ? `/patient/${patientId}/careplan/${planId}` : `/care-plans/${planId}`;
  const backUrl  = patientId ? `/patient/${patientId}/dashboard` : '/dashboard';

  const userTier = (user?.subscriptionTier || 'silver').toLowerCase();
  const [tab,          setTab]          = useState(0);
  const [plans,        setPlans]        = useState([]);
  const [myEnrolments, setMyEnrolments] = useState([]);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');
  const [success,      setSuccess]      = useState('');
  const [enrollingId,  setEnrollingId]  = useState(null);

  // location + condition filters
  const [filterCountry,   setFilterCountry]   = useState('');
  const [filterState,     setFilterState]     = useState('');
  const [filterCity,      setFilterCity]      = useState('');
  const [filterCondition, setFilterCondition] = useState('');

  // geo data from CountriesNow API
  const [countryList,  setCountryList]  = useState([]);
  const [stateList,    setStateList]    = useState([]);
  const [cityList,     setCityList]     = useState([]);
  const [geoLoading,   setGeoLoading]   = useState(false);

  // healthcare conditions from NLM Clinical Tables API
  const [conditionList,     setConditionList]     = useState([]);
  const [conditionsLoading, setConditionsLoading] = useState(false);

  // load medical conditions from NLM Clinical Tables API (SNOMED-based) on mount
  useEffect(() => {
    setConditionsLoading(true);
    fetch('https://clinicaltables.nlm.nih.gov/api/conditions/v3/search?terms=&maxList=500')
      .then(r => r.json())
      .then(data => {
        // data[3] = [[displayName, synonyms, semanticType], ...]
        if (data && data[3] && data[3].length > 0) {
          setConditionList(data[3].map(item => item[0]).filter(Boolean).sort());
        } else {
          setConditionList(Object.values(CONDITION_LABELS).sort());
        }
      })
      .catch(() => { setConditionList(Object.values(CONDITION_LABELS).sort()); })
      .finally(() => setConditionsLoading(false));
  }, []);

  // load all countries once on mount
  useEffect(() => {
    fetch('https://countriesnow.space/api/v0.1/countries/positions')
      .then(r => r.json())
      .then(d => { if (d.data) setCountryList(d.data.map(c => c.name).sort()); })
      .catch(() => {});
  }, []);

  // load states when country changes
  useEffect(() => {
    setStateList([]); setCityList([]); setFilterState(''); setFilterCity('');
    if (!filterCountry) return;
    setGeoLoading(true);
    fetch('https://countriesnow.space/api/v0.1/countries/states', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: filterCountry }),
    })
      .then(r => r.json())
      .then(d => { if (d.data?.states) setStateList(d.data.states.map(s => s.name).sort()); })
      .catch(() => {})
      .finally(() => setGeoLoading(false));
  }, [filterCountry]);

  // load cities when state changes
  useEffect(() => {
    setCityList([]); setFilterCity('');
    if (!filterCountry || !filterState) return;
    setGeoLoading(true);
    fetch('https://countriesnow.space/api/v0.1/countries/state/cities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country: filterCountry, state: filterState }),
    })
      .then(r => r.json())
      .then(d => { if (d.data) setCityList([...d.data].sort()); })
      .catch(() => {})
      .finally(() => setGeoLoading(false));
  }, [filterCountry, filterState]);

  // â”€â”€ data â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const params = { tier: userTier };
      const res = await api.get('/care-plans', { params });
      setPlans(res.data);
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to load care plans');
    } finally {
      setLoading(false);
    }
  }, [userTier]);

  const loadMyEnrolments = useCallback(async () => {
    try {
      const res = await api.get('/care-plans/my/enrollments');
      setMyEnrolments(res.data);
    } catch {/* silent */}
  }, []);

  useEffect(() => { loadPlans(); }, [loadPlans]);
  useEffect(() => { loadMyEnrolments(); }, [loadMyEnrolments]);

  const enrol = async (planId) => {
    setEnrollingId(planId);
    try {
      await api.post(`/care-plans/${planId}/enroll`);
      setSuccess('Enrolment request submitted â€” the admin will review and approve it shortly.');
      loadMyEnrolments();
      setTimeout(() => setSuccess(''), 5000);
    } catch (e) {
      setError(e?.response?.data?.error || 'Enrolment failed');
    } finally {
      setEnrollingId(null);
    }
  };

  const enrolmentOf = (planId) => myEnrolments.find((e) => e.care_plan_id === planId);

  // client-side location + condition filter
  const visiblePlans = useMemo(() => plans.filter(p => {
    if (filterCountry && p.country && p.country !== filterCountry) return false;
    if (filterState   && p.state   && p.state   !== filterState)   return false;
    if (filterCity    && p.city    && p.city     !== filterCity)    return false;
    if (filterCondition) {
      const sel   = filterCondition.toLowerCase();
      const label = (CONDITION_LABELS[p.care_type] || p.care_type || '').toLowerCase();
      const pName = (p.name || '').toLowerCase();
      const pDesc = (p.description || '').toLowerCase();
      if (!sel.includes(label) && !label.includes(sel) && !pName.includes(sel) && !pDesc.includes(sel)) return false;
    }
    return true;
  }), [plans, filterCountry, filterState, filterCity, filterCondition]);

  const tc = TIER_COLORS[userTier] || TIER_COLORS.silver;

  // â”€â”€ Plan Card (screenshot design) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const PlanCard = ({ plan }) => {
    const cc  = CONDITION_COLORS[plan.care_type] || CONDITION_COLORS.general;
    const enr = enrolmentOf(plan.id);
    const dur = DURATION_LABELS[plan.duration] || plan.duration || 'Ongoing';

    return (
      <Card elevation={0} sx={{
        border: '1.5px solid #e5e7eb', borderRadius: 2.5,
        borderTop: `3px solid ${cc.border}`,
        height: '100%', display: 'flex', flexDirection: 'column',
        transition: 'box-shadow .15s, transform .15s',
        '&:hover': { boxShadow: '0 6px 24px rgba(0,0,0,.08)', transform: 'translateY(-2px)' },
        cursor: 'pointer',
      }} onClick={() => navigate(planUrl(plan.id))}>
        <CardContent sx={{ flexGrow: 1, p: 2.5 }}>
          {/* Top row: slug name + condition chip */}
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 1 }}>
            <Typography variant="body2" sx={{ fontFamily: 'monospace', color: '#374151', fontWeight: 600, lineHeight: 1.4, flex: 1, mr: 1 }}>
              {plan.name}
            </Typography>
            <Chip label={CONDITION_LABELS[plan.care_type] || plan.care_type}
              size="small"
              sx={{ bgcolor: cc.chip, color: cc.chipText, fontWeight: 600, fontSize: 11, height: 22, flexShrink: 0 }} />
          </Stack>

          {/* Tier badge */}
          <Box sx={{ mb: 2 }}>
            <Chip
              icon={<StarIcon sx={{ fontSize: '13px !important', color: `${tc.starColor} !important` }} />}
              label={plan.tier ? plan.tier.charAt(0).toUpperCase() + plan.tier.slice(1) : 'Silver'}
              size="small"
              sx={{ bgcolor: tc.bg, color: tc.text, fontWeight: 700, fontSize: 11, height: 24 }}
            />
          </Box>

          {/* Hospital */}
          {plan.hospital_name && (
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5, fontSize: 11 }}>
              ðŸ¥ {plan.hospital_name}
            </Typography>
          )}

          {/* Price */}
          <Box sx={{ mb: 0.5 }}>
            <Box sx={{ display: 'inline' }}>
              <Typography component="span" sx={{ fontSize: 26, fontWeight: 800, color: NAVY, lineHeight: 1 }}>
                {fmtPrice(plan.price_monthly)}
              </Typography>
              <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                /mo from
              </Typography>
            </Box>
          </Box>
          <Typography variant="caption" color="text.secondary">{dur}</Typography>
        </CardContent>

        {/* View Plan button */}
        <Box sx={{ px: 2.5, pb: 2.5 }}>
          <Button fullWidth variant="contained"
            sx={{ bgcolor: NAVY, color: '#fff', '&:hover': { bgcolor: '#0f172a' },
                  textTransform: 'none', borderRadius: 1.5, fontWeight: 600, py: 1 }}
            onClick={(e) => { e.stopPropagation(); navigate(planUrl(plan.id)); }}>
            View Plan
          </Button>
        </Box>
      </Card>
    );
  };

  // â”€â”€ layout â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: { xs: 2, md: 3 } }}>

      {/* Back button */}
      <Button size="small" onClick={() => navigate(backUrl)}
        sx={{ color: '#6b7280', mb: 2, textTransform: 'none', fontWeight: 500, pl: 0 }}>
        ← Back
      </Button>

      {/* â”€â”€ Personal header â”€â”€ */}
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" fontWeight={800} color={NAVY}>
            Welcome, {user?.firstName || user?.first_name || 'Patient'}
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.25, color: tc.starColor, fontWeight: 500 }}>
            <StarIcon sx={{ fontSize: 13, verticalAlign: 'middle', mr: 0.25 }} />
            {userTier.charAt(0).toUpperCase() + userTier.slice(1)} tier â€” showing {userTier} care plans
          </Typography>
        </Box>

      </Stack>

      {error   && <Alert severity="error"   sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

      {/* â”€â”€ Browse tab â”€â”€ */}
      {tab === 0 && (
        <>
          {/* Location + condition filter bar */}
          <Paper elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, p: 2, mb: 3 }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 1.5, letterSpacing: 1, textTransform: 'uppercase', fontSize: 10 }}>
              Filter Plans Near You
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              {/* Country */}
              <FormControl size="small" fullWidth>
                <Select displayEmpty value={filterCountry}
                  onChange={(e) => setFilterCountry(e.target.value)}
                  renderValue={(v) => v || 'All Countries'}
                  sx={{ fontSize: 13 }}>
                  <MenuItem value="">All Countries</MenuItem>
                  {countryList.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                </Select>
              </FormControl>
              {/* State */}
              <FormControl size="small" fullWidth disabled={!filterCountry || geoLoading}>
                <Select displayEmpty value={filterState}
                  onChange={(e) => { setFilterState(e.target.value); setFilterCity(''); }}
                  renderValue={(v) => v || (geoLoading ? 'Loading…' : 'All States')}
                  sx={{ fontSize: 13 }}>
                  <MenuItem value="">All States</MenuItem>
                  {stateList.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                </Select>
              </FormControl>
              {/* City/District */}
              <FormControl size="small" fullWidth disabled={!filterState || geoLoading}>
                <Select displayEmpty value={filterCity}
                  onChange={(e) => setFilterCity(e.target.value)}
                  renderValue={(v) => v || (geoLoading ? 'Loading…' : 'All Districts')}
                  sx={{ fontSize: 13 }}>
                  <MenuItem value="">All Districts</MenuItem>
                  {cityList.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                </Select>
              </FormControl>
              {/* Condition */}
              <FormControl size="small" fullWidth>
                <Select displayEmpty value={filterCondition} onChange={(e) => setFilterCondition(e.target.value)}
                  renderValue={(v) => v || (conditionsLoading ? 'Loading…' : 'All Conditions')}
                  sx={{ fontSize: 13 }}>
                  <MenuItem value="">All Conditions</MenuItem>
                  {conditionList.map(c => <MenuItem key={c} value={c}>{c}</MenuItem>)}
                </Select>
              </FormControl>
            </Stack>
          </Paper>

          {/* My Enrolments toggle */}
          {myEnrolments.length > 0 && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1.5 }}>
              <Button variant="text" size="small" onClick={() => setTab(1)}
                sx={{ color: TEAL, textTransform: 'none', fontWeight: 600, fontSize: 13 }}>
                My Enrolments ({myEnrolments.length}) →
              </Button>
            </Box>
          )}

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress sx={{ color: TEAL }} />
            </Box>
          ) : visiblePlans.length === 0 ? (
            <Paper elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, p: 7, textAlign: 'center' }}>
              <Typography variant="h6" color="text.secondary">No care plans available</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                No published {userTier} plans match your filter â€” try adjusting the filters above.
              </Typography>
            </Paper>
          ) : (
            <Grid container spacing={2}>
              {visiblePlans.map((plan) => (
                <Grid item xs={12} sm={6} md={4} key={plan.id}>
                  <PlanCard plan={plan} />
                </Grid>
              ))}
            </Grid>
          )}
        </>
      )}

      {/* â”€â”€ My Enrolments tab â”€â”€ */}
      {tab === 1 && (
        <>
          {myEnrolments.length === 0 ? (
            <Paper elevation={0} sx={{ border: '1px solid #e5e7eb', borderRadius: 2, p: 7, textAlign: 'center' }}>
              <Typography variant="h6" color="text.secondary">No enrolments yet</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                Browse plans and click "View Plan" to explore and enrol in a care programme.
              </Typography>
              <Button variant="outlined" sx={{ mt: 2, color: TEAL, borderColor: TEAL }} onClick={() => setTab(0)}>
                Browse Plans
              </Button>
            </Paper>
          ) : (
            <Stack spacing={2}>
              {myEnrolments.map((e) => {
                const tc2 = TIER_COLORS[e.tier] || TIER_COLORS.silver;
                const sc  = STATUS_COLOR[e.status] || {};
                const cc2 = CONDITION_COLORS[e.care_type] || CONDITION_COLORS.general;
                return (
                  <Paper key={e.id} elevation={0}
                    sx={{ border: `1.5px solid #e5e7eb`, borderLeft: `4px solid ${cc2.border}`, borderRadius: 2, p: 2, cursor: 'pointer',
                          '&:hover': { boxShadow: '0 2px 12px rgba(0,0,0,.07)' } }}
                    onClick={() => navigate(planUrl(e.care_plan_id))}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={1.5}>
                      <Box>
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.5, flexWrap: 'wrap' }}>
                          <Typography variant="subtitle1" fontWeight={700} color={NAVY} sx={{ fontFamily: 'monospace' }}>
                            {e.plan_name}
                          </Typography>
                          <Chip label={CONDITION_LABELS[e.care_type] || e.care_type} size="small"
                            sx={{ bgcolor: cc2.chip, color: cc2.chipText, fontWeight: 600, fontSize: 10, height: 20 }} />
                          <Chip
                            icon={<StarIcon sx={{ fontSize: '11px !important', color: `${tc2.starColor} !important` }} />}
                            label={e.tier ? e.tier.charAt(0).toUpperCase() + e.tier.slice(1) : 'Silver'} size="small"
                            sx={{ bgcolor: tc2.bg, color: tc2.text, fontWeight: 700, fontSize: 10, height: 20 }} />
                        </Stack>
                        <Stack direction="row" spacing={2} flexWrap="wrap" sx={{ mt: 0.5 }}>
                          <Typography variant="caption" color="text.secondary">
                            {fmtPrice(e.price_monthly)}/mo
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Enrolled: {fmtDate(e.enrolled_at)}
                          </Typography>
                          {e.hospital_name && <Typography variant="caption" color="text.secondary">ðŸ¥ {e.hospital_name}</Typography>}
                        </Stack>
                      </Box>
                      <Chip label={e.status.charAt(0).toUpperCase() + e.status.slice(1)} size="small"
                        sx={{ bgcolor: sc.bg || '#f3f4f6', color: sc.text || '#333', fontWeight: 600, minWidth: 90, justifyContent: 'center', flexShrink: 0 }} />
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>
          )}
        </>
      )}
    </Box>
  );
}
