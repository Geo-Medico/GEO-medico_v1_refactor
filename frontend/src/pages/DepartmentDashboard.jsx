import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Stack,
  Grid,
  Card,
  CardContent,
  Alert,
  Button,
  Chip,
  Box,
  Divider,
  LinearProgress,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
} from '@mui/material';
import deptApi from '../utils/deptApi';
import SymptomBookingBot from '../components/SymptomBookingBot';

const toSlug = (name) => (name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Decode deptId from JWT (client-side, no verification needed — backend still verifies).
// This ensures stale localStorage values don't cause 403s.
const getDeptIdFromToken = (token) => {
  try { return JSON.parse(atob(token.split('.')[1])).departmentId; } catch { return null; }
};

const DepartmentDashboard = () => {
  const { departmentSlug } = useParams();
  const navigate = useNavigate();
  const deptDisplayName = localStorage.getItem('deptDepartmentName') || departmentSlug;
  // Derive deptId from the signed JWT — always authoritative over stale localStorage
  const storedDeptId = getDeptIdFromToken(localStorage.getItem('deptToken')) || localStorage.getItem('deptDepartmentId');
  const [stats, setStats] = useState({
    beds: 0, bedsOccupied: 0, bedsAvailable: 0,
    appointments: 0, appointmentsActive: 0, appointmentsCompleted: 0, appointmentsDischarged: 0,
    doctors: 0,
  });
  const [billing, setBilling] = useState(null);
  const [billingLoading, setBillingLoading] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });
  const tokenRef = useRef(null);

  useEffect(() => {
    const token = localStorage.getItem('deptToken');
    const storedName = localStorage.getItem('deptDepartmentName');
    const storedSlug = localStorage.getItem('deptDepartmentSlug') || toSlug(storedName);
    if (!token || storedSlug !== departmentSlug) {
      const p = window.location.pathname;
      const isHospitalCtx = p.startsWith('/hospital/dashboard/') || (p.includes('/hospital/') && p.includes('/dashboard/'));
      navigate(isHospitalCtx ? '/hospital/dashboard' : `/department/${departmentSlug}/login`);
      return;
    }
    // Always sync localStorage with the authoritative JWT value
    const jwtDeptId = getDeptIdFromToken(token);
    if (jwtDeptId) localStorage.setItem('deptDepartmentId', String(jwtDeptId));
    tokenRef.current = token;
    loadStats(token);
    loadBilling(token);

    // Auto-refresh every 30s + on tab focus
    const interval = setInterval(() => loadStats(tokenRef.current), 30000);
    const onVisible = () => { if (document.visibilityState === 'visible') loadStats(tokenRef.current); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); };
  }, [departmentSlug, navigate]);

  const loadStats = async (token) => {
    const storedDeptId = getDeptIdFromToken(token) || localStorage.getItem('deptDepartmentId');
    if (!token || !storedDeptId) return;
    try {
      const res = await deptApi.get(`/department-dashboard/${storedDeptId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStats({
        beds:                   res.data?.bedsTotal          ?? res.data?.beds ?? 0,
        bedsOccupied:           res.data?.bedsOccupied       ?? 0,
        bedsAvailable:          res.data?.bedsAvailable      ?? 0,
        appointments:           res.data?.appointments       ?? 0,
        appointmentsActive:     res.data?.appointmentsActive ?? 0,
        appointmentsCompleted:  res.data?.appointmentsCompleted ?? 0,
        appointmentsDischarged: res.data?.appointmentsDischarged ?? 0,
        doctors:                res.data?.doctors ?? 0,
      });
    } catch (err) {
      const message = err.response?.data?.error || 'Failed to load department dashboard';
      setStatus({ type: 'error', message });
    }
  };

  const loadBilling = async (token) => {
    const deptId = getDeptIdFromToken(token) || localStorage.getItem('deptDepartmentId');
    if (!token || !deptId) return;
    setBillingLoading(true);
    try {
      const res = await deptApi.get(`/dept-billing/dept/${deptId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBilling(res.data);
    } catch (err) {
      console.error('Failed to load billing', err);
    } finally {
      setBillingLoading(false);
    }
  };

  const handleSignOut = () => {
    ['deptToken', 'deptDepartmentId', 'deptDepartmentName', 'deptHospitalName', 'deptDepartmentSlug', 'deptUserRole', 'deptUserId'].forEach((k) => localStorage.removeItem(k));
    navigate('/hospital/dashboard');
  };

  const statCards = [
    {
      label: 'Beds',
      value: stats.beds,
      chips: [
        { label: `${stats.bedsOccupied} Occupied`, color: 'error' },
        { label: `${stats.bedsAvailable} Available`, color: 'success' },
      ],
    },
    {
      label: "Today's Appointments",
      value: stats.appointments,
      chips: [
        { label: `${stats.appointmentsActive} Active`, color: 'primary' },
        { label: `${stats.appointmentsCompleted} Done`, color: 'success' },
        { label: `${stats.appointmentsDischarged} Discharged`, color: 'default' },
      ],
    },
    { label: 'Doctors', value: stats.doctors, chips: [] },
  ];

  return (
    <Container maxWidth="md">
      <Stack spacing={3}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h4">Department Dashboard</Typography>
          <Button variant="text" onClick={() => navigate(`/hospital/departments/${storedDeptId}`)}>
            Back to hospital view
          </Button>
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {deptDisplayName}
        </Typography>

        <Paper sx={{ p: 2.5 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} useFlexGap flexWrap="wrap">
            <Button variant="contained" onClick={() => navigate(`/hospital/departments/${storedDeptId}`)}>
              Doctors / Providers
            </Button>
            <Button variant="outlined" onClick={() => navigate(`/department/${departmentSlug}/appointments`)}>
              Appointments
            </Button>
            <Button variant="outlined" onClick={() => navigate(`/records?departmentId=${storedDeptId}`)}>
              Records
            </Button>
            <Button variant="outlined" onClick={() => navigate(`/billing?departmentId=${storedDeptId}`)}>
              Billing
            </Button>
            <Button variant="text" onClick={() => navigate('/hospital/admin')}>
              Back to Hospital Admin
            </Button>
            <Button variant="outlined" color="error" onClick={handleSignOut}>
              Sign Out from Department
            </Button>
          </Stack>
        </Paper>

        {status.message && <Alert severity={status.type === 'error' ? 'error' : 'success'}>{status.message}</Alert>}

        <Grid container spacing={2}>
          {statCards.map((c) => (
            <Grid item xs={12} sm={4} key={c.label}>
              <Card>
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary">
                    {c.label}
                  </Typography>
                  <Typography variant="h4" sx={{ my: 0.5 }}>{c.value}</Typography>
                  {c.chips && c.chips.length > 0 && (
                    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                      {c.chips.map((chip) => (
                        <Chip key={chip.label} label={chip.label} size="small" color={chip.color} variant="outlined" />
                      ))}
                    </Stack>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Notes
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Stats refresh automatically every 30 seconds and when you switch back to this tab.
          </Typography>
        </Paper>

        {/* ── Billing & Subscription Panel ────────────────────── */}
        <Paper sx={{ p: 3 }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
            <Typography variant="h6">💳 Billing &amp; Subscription</Typography>
            <Box sx={{ flex: 1 }} />
            <Button size="small" variant="outlined" onClick={() => loadBilling(tokenRef.current)} disabled={billingLoading}>
              Refresh
            </Button>
          </Stack>

          {billingLoading && <Typography variant="body2" color="text.secondary">Loading billing data…</Typography>}

          {!billingLoading && !billing && (
            <Alert severity="info" sx={{ borderRadius: 2 }}>No subscription data available. Contact your hospital admin to subscribe this department.</Alert>
          )}

          {billing && (
            <Stack spacing={3}>
              {/* Current Subscription */}
              <Box>
                <Typography variant="subtitle2" gutterBottom>Current Subscription</Typography>
                {billing.subscription ? (
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="flex-start">
                      <Box sx={{ flex: 1 }}>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                          <Typography variant="subtitle1" fontWeight={700}>
                            {billing.subscription.plan_name}
                          </Typography>
                          <Chip
                            label={billing.subscription.plan_tier}
                            size="small"
                            color={billing.subscription.plan_tier === 'ENTERPRISE' ? 'secondary' : billing.subscription.plan_tier === 'PREMIUM' ? 'primary' : 'info'}
                          />
                          <Chip
                            label={billing.subscription.subscription_status}
                            size="small"
                            color={billing.subscription.subscription_status === 'ACTIVE' ? 'success' : 'error'}
                            variant="outlined"
                          />
                        </Stack>
                        <Typography variant="body2" color="text.secondary">
                          Valid: {new Date(billing.subscription.start_date).toLocaleDateString('en-IN')} →{' '}
                          {new Date(billing.subscription.end_date).toLocaleDateString('en-IN')}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Next billing: {billing.subscription.next_billing_date
                            ? new Date(billing.subscription.next_billing_date).toLocaleDateString('en-IN')
                            : '—'}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Last payment</Typography>
                        <Typography variant="h6" color="primary.main" fontWeight={700}>
                          ₹{Number(billing.subscription.amount_paid || 0).toLocaleString('en-IN')}
                        </Typography>
                      </Box>
                    </Stack>
                  </Paper>
                ) : (
                  <Alert severity="info" sx={{ borderRadius: 2 }}>
                    No active subscription for this department. Please contact your hospital admin to subscribe.
                  </Alert>
                )}
              </Box>

              {/* Usage vs Limits */}
              {billing.subscription && (
                <Box>
                  <Typography variant="subtitle2" gutterBottom>Usage vs Limits</Typography>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Stack spacing={1.5}>
                      {[{
                        label: 'Appointments this month',
                        used: billing.usage?.appointments_this_month || 0,
                        limit: billing.subscription.max_monthly_appointments || 500,
                      }, {
                        label: 'Staff (department users)',
                        used: billing.usage?.total_staff || 0,
                        limit: billing.subscription.max_staff || 50,
                      }].map((item) => {
                        const pct = Math.min(100, Math.round((item.used / item.limit) * 100));
                        return (
                          <Box key={item.label}>
                            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.3 }}>
                              <Typography variant="body2">{item.label}</Typography>
                              <Typography variant="body2" color={pct > 80 ? 'error.main' : 'text.secondary'}>
                                {item.used} / {item.limit} ({pct}%)
                              </Typography>
                            </Stack>
                            <LinearProgress
                              variant="determinate"
                              value={pct}
                              color={pct > 80 ? 'error' : pct > 60 ? 'warning' : 'primary'}
                              sx={{ borderRadius: 4, height: 8 }}
                            />
                          </Box>
                        );
                      })}
                    </Stack>
                  </Paper>
                </Box>
              )}

              {/* Financial Summary */}
              <Box>
                <Typography variant="subtitle2" gutterBottom>Financial Summary (Last 30 Days)</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 1.5 }}>
                  {[
                    { label: 'Revenue', value: billing.financial?.total_revenue || 0, color: 'success.main' },
                    { label: 'Collected', value: billing.financial?.collected || 0, color: 'primary.main' },
                    { label: 'Pending', value: billing.financial?.pending || 0, color: 'warning.main' },
                    { label: 'Platform Fees', value: billing.financial?.platform_fees || 0, color: 'text.secondary' },
                    { label: 'Net Profit', value: billing.financial?.net_profit || 0, color: (billing.financial?.net_profit || 0) >= 0 ? 'success.main' : 'error.main' },
                  ].map((card) => (
                    <Paper key={card.label} variant="outlined" sx={{ p: 1.5, borderRadius: 2, textAlign: 'center' }}>
                      <Typography variant="caption" color="text.secondary" display="block">{card.label}</Typography>
                      <Typography variant="subtitle1" fontWeight={700} sx={{ color: card.color }}>
                        ₹{Number(card.value).toLocaleString('en-IN')}
                      </Typography>
                    </Paper>
                  ))}
                </Box>

                {/* Revenue by source */}
                {billing.financial?.revenue_by_source?.length > 0 && (
                  <Box sx={{ mt: 1.5 }}>
                    <Typography variant="caption" color="text.secondary" gutterBottom>Revenue breakdown</Typography>
                    <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
                      {billing.financial.revenue_by_source.map((src) => (
                        <Chip
                          key={src.source}
                          label={`${src.source.replace(/_/g, ' ')}: ₹${Number(src.amount).toLocaleString('en-IN')}`}
                          size="small"
                          variant="outlined"
                        />
                      ))}
                    </Stack>
                  </Box>
                )}
              </Box>

              {/* Recent Invoices */}
              {billing.invoices?.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" gutterBottom>Recent Invoices</Typography>
                  <Box sx={{ overflowX: 'auto' }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell><strong>Invoice #</strong></TableCell>
                          <TableCell align="right"><strong>Amount</strong></TableCell>
                          <TableCell><strong>Description</strong></TableCell>
                          <TableCell><strong>Status</strong></TableCell>
                          <TableCell><strong>Due Date</strong></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {billing.invoices.map((inv) => (
                          <TableRow key={inv.invoice_number} hover>
                            <TableCell>{inv.invoice_number}</TableCell>
                            <TableCell align="right">₹{Number(inv.total_amount || 0).toLocaleString('en-IN')}</TableCell>
                            <TableCell>{inv.description || '—'}</TableCell>
                            <TableCell>
                              <Chip
                                label={inv.status}
                                size="small"
                                color={inv.status === 'PAID' ? 'success' : inv.status === 'OVERDUE' ? 'error' : 'default'}
                                variant="outlined"
                              />
                            </TableCell>
                            <TableCell>
                              {inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : '—'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Box>
                </Box>
              )}
            </Stack>
          )}
        </Paper>
      </Stack>
      <SymptomBookingBot
        departmentId={storedDeptId}
        departmentName={deptDisplayName}
      />
    </Container>
  );
};

export default DepartmentDashboard;
