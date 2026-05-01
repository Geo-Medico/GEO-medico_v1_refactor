import React, { useState, useEffect, useRef } from 'react';
import { Autocomplete, TextField, Stack, CircularProgress } from '@mui/material';

const API = 'https://countriesnow.space/api/v0.1';

// Simple in-memory cache so repeated opens don't re-fetch
const cache = {};

async function postJSON(url, body) {
  const key = url + JSON.stringify(body);
  if (cache[key]) return cache[key];
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  cache[key] = data;
  return data;
}

async function getJSON(url) {
  if (cache[url]) return cache[url];
  const res = await fetch(url);
  const data = await res.json();
  cache[url] = data;
  return data;
}

/**
 * CountryStateCitySelect
 * Props:
 *   country, state, city  — current values (strings)
 *   onChange({ country, state, city })  — called whenever any value changes
 *   size  — MUI TextField size ('small' | 'medium'), default 'small'
 */
export default function CountryStateCitySelect({ country = '', state = '', city = '', onChange, size = 'small' }) {
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);

  const mountedRef = useRef(true);
  useEffect(() => { mountedRef.current = true; return () => { mountedRef.current = false; }; }, []);

  // Load country list once
  useEffect(() => {
    getJSON(`${API}/countries/iso`)
      .then((d) => {
        if (!mountedRef.current) return;
        const list = Array.isArray(d.data) ? d.data.map((c) => c.name).sort() : [];
        setCountries(list);
      })
      .catch(() => {});
  }, []);

  // Load states when country changes
  useEffect(() => {
    if (!country) { setStates([]); setCities([]); return; }
    setLoadingStates(true);
    setCities([]);
    postJSON(`${API}/countries/states`, { country })
      .then((d) => {
        if (!mountedRef.current) return;
        setStates(Array.isArray(d.data?.states) ? d.data.states.map((s) => s.name).sort() : []);
      })
      .catch(() => { if (mountedRef.current) setStates([]); })
      .finally(() => { if (mountedRef.current) setLoadingStates(false); });
  }, [country]);

  // Load cities when state changes
  useEffect(() => {
    if (!country || !state) { setCities([]); return; }
    setLoadingCities(true);
    postJSON(`${API}/countries/state/cities`, { country, state })
      .then((d) => {
        if (!mountedRef.current) return;
        setCities(Array.isArray(d.data) ? d.data.sort() : []);
      })
      .catch(() => { if (mountedRef.current) setCities([]); })
      .finally(() => { if (mountedRef.current) setLoadingCities(false); });
  }, [country, state]);

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
      {/* Country */}
      <Autocomplete
        fullWidth
        freeSolo
        options={countries}
        value={country || null}
        onChange={(_, v) => onChange({ country: v || '', state: '', city: '' })}
        onInputChange={(_, v, reason) => {
          if (reason === 'input') onChange({ country: v, state: '', city: '' });
        }}
        renderInput={(params) => (
          <TextField {...params} label="Country" size={size} placeholder="e.g. India, USA, UK" />
        )}
      />

      {/* State */}
      <Autocomplete
        fullWidth
        freeSolo
        options={states}
        value={state || null}
        disabled={!country}
        loading={loadingStates}
        onChange={(_, v) => onChange({ country, state: v || '', city: '' })}
        onInputChange={(_, v, reason) => {
          if (reason === 'input') onChange({ country, state: v, city: '' });
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label="State / Province"
            size={size}
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {loadingStates ? <CircularProgress size={14} /> : null}
                  {params.InputProps.endAdornment}
                </>
              ),
            }}
          />
        )}
      />

      {/* City */}
      <Autocomplete
        fullWidth
        freeSolo
        options={cities}
        value={city || null}
        disabled={!state}
        loading={loadingCities}
        onChange={(_, v) => onChange({ country, state, city: v || '' })}
        onInputChange={(_, v, reason) => {
          if (reason === 'input') onChange({ country, state, city: v });
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label="City"
            size={size}
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {loadingCities ? <CircularProgress size={14} /> : null}
                  {params.InputProps.endAdornment}
                </>
              ),
            }}
          />
        )}
      />
    </Stack>
  );
}
