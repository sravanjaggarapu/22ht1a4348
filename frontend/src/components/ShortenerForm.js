import React, { useState } from 'react';
import { Box, TextField, Button, Grid, Typography, Paper } from '@mui/material';
import logger from '../utils/logger';

const API_URL = 'http://localhost:5000/shorturls';

function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

function isValidShortcode(code) {
  return /^[a-zA-Z0-9]{4,16}$/.test(code);
}

const initialInputs = Array(5).fill({ url: '', shortcode: '', validity: '' });

export default function ShortenerForm() {
  const [inputs, setInputs] = useState(initialInputs);
  const [results, setResults] = useState([]);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleChange = (idx, field, value) => {
    const newInputs = inputs.map((input, i) =>
      i === idx ? { ...input, [field]: value } : input
    );
    setInputs(newInputs);
  };

  const validate = () => {
    const errs = inputs.map((input) => {
      if (!input.url) return 'URL required';
      if (!isValidUrl(input.url)) return 'Invalid URL';
      if (input.shortcode && !isValidShortcode(input.shortcode)) return 'Shortcode must be alphanumeric (4-16)';
      if (input.validity && (!Number.isInteger(Number(input.validity)) || Number(input.validity) <= 0)) return 'Validity must be a positive integer';
      return '';
    });
    setErrors(errs);
    return errs.every(e => !e);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setResults([]);
    try {
      const promises = inputs.filter(i => i.url).map(input =>
        fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: input.url,
            validity: input.validity ? Number(input.validity) : undefined,
            shortcode: input.shortcode || undefined,
          })
        })
        .then(async res => {
          const data = await res.json();
          if (!res.ok) throw new Error(data.message || 'Error');
          return data;
        })
        .catch(err => ({ error: err.message }))
      );
      const resArr = await Promise.all(promises);
      setResults(resArr);
      logger('Shorten results', resArr);
      // Save to sessionStorage for stats page
      const prev = JSON.parse(sessionStorage.getItem('shortened') || '[]');
      sessionStorage.setItem('shortened', JSON.stringify([...prev, ...resArr.filter(r => r.shortLink)]));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Typography variant="h5" gutterBottom>Shorten up to 5 URLs</Typography>
      <Grid container spacing={2}>
        {inputs.map((input, idx) => (
          <Grid item xs={12} key={idx}>
            <Paper sx={{ p: 2 }}>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={5}>
                  <TextField
                    label="Long URL"
                    fullWidth
                    value={input.url}
                    onChange={e => handleChange(idx, 'url', e.target.value)}
                    error={!!errors[idx] && errors[idx].includes('URL')}
                    helperText={errors[idx] && errors[idx].includes('URL') ? errors[idx] : ''}
                  />
                </Grid>
                <Grid item xs={6} md={3}>
                  <TextField
                    label="Custom Shortcode (optional)"
                    fullWidth
                    value={input.shortcode}
                    onChange={e => handleChange(idx, 'shortcode', e.target.value)}
                    error={!!errors[idx] && errors[idx].includes('Shortcode')}
                    helperText={errors[idx] && errors[idx].includes('Shortcode') ? errors[idx] : ''}
                  />
                </Grid>
                <Grid item xs={6} md={2}>
                  <TextField
                    label="Validity (min, optional)"
                    fullWidth
                    value={input.validity}
                    onChange={e => handleChange(idx, 'validity', e.target.value)}
                    error={!!errors[idx] && errors[idx].includes('Validity')}
                    helperText={errors[idx] && errors[idx].includes('Validity') ? errors[idx] : ''}
                  />
                </Grid>
              </Grid>
            </Paper>
          </Grid>
        ))}
      </Grid>
      <Box mt={2}>
        <Button type="submit" variant="contained" disabled={loading}>Shorten URLs</Button>
      </Box>
      <Box mt={4}>
        {results.length > 0 && (
          <>
            <Typography variant="h6">Results</Typography>
            {results.map((res, idx) => (
              <Paper key={idx} sx={{ p: 2, mt: 1 }}>
                {res.error ? (
                  <Typography color="error">Error: {res.error}</Typography>
                ) : (
                  <>
                    <Typography>Short Link: <a href={res.shortLink} target="_blank" rel="noopener noreferrer">{res.shortLink}</a></Typography>
                    <Typography>Expiry: {res.expiry}</Typography>
                  </>
                )}
              </Paper>
            ))}
          </>
        )}
      </Box>
    </Box>
  );
}
