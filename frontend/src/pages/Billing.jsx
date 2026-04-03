import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Grid,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import { format } from 'date-fns';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const Billing = () => {
  const { t } = useTranslation();
  const [subscriptions, setSubscriptions] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    fetchBillingData();
  }, []);

  const fetchBillingData = async () => {
    try {
      const [subsResponse, transResponse] = await Promise.all([
        api.get('/subscriptions', { params: { userId: user.id } }),
        api.get('/billing/transactions', { params: { userId: user.id } }),
      ]);
      setSubscriptions(subsResponse.data.subscriptions);
      setTransactions(transResponse.data.transactions);
    } catch (error) {
      console.error('Error fetching billing data:', error);
    }
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" gutterBottom>
          {t('billing.title')}
        </Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              {t('billing.subscriptions')}
            </Typography>
            {subscriptions.length > 0 ? (
              subscriptions.map((sub) => (
                <Box key={sub.id} sx={{ mb: 2 }}>
                  <Typography variant="body1">
                    {sub.plan} - ${sub.amount} / {sub.billing_cycle}
                  </Typography>
                  <Chip
                    label={sub.status}
                    size="small"
                    color={sub.status === 'active' ? 'success' : 'default'}
                  />
                </Box>
              ))
            ) : (
              <Typography variant="body2" color="text.secondary">
                {t('billing.noSubscriptions')}
              </Typography>
            )}
          </Paper>
        </Grid>

        <Grid item xs={12}>
          <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
            {t('billing.transactions')}
          </Typography>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>{t('billing.col.date')}</TableCell>
                  <TableCell>{t('billing.col.type')}</TableCell>
                  <TableCell>{t('billing.col.amount')}</TableCell>
                  <TableCell>{t('billing.col.status')}</TableCell>
                  <TableCell>{t('billing.col.reference')}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {transactions.map((transaction) => (
                  <TableRow key={transaction.id}>
                    <TableCell>
                      {format(new Date(transaction.created_at), 'PP')}
                    </TableCell>
                    <TableCell>{transaction.type}</TableCell>
                    <TableCell>
                      ${transaction.amount} {transaction.currency}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={transaction.status}
                        size="small"
                        color={
                          transaction.status === 'completed' ? 'success' : 'default'
                        }
                      />
                    </TableCell>
                    <TableCell>{transaction.transaction_ref}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {transactions.length === 0 && (
            <Paper sx={{ p: 3, textAlign: 'center', mt: 2 }}>
              <Typography variant="body2" color="text.secondary">
                No transactions found.
              </Typography>
            </Paper>
          )}
        </Grid>
      </Grid>
    </Container>
  );
};

export default Billing;
