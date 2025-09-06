import React, { useEffect, useState } from 'react';
import { Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import logger from '../utils/logger';

const API_URL = 'http://localhost:5000/shorturls/';

export default function StatsPage() {
  const [stats, setStats] = useState([]);

  useEffect(() => {
    // Get all shortLinks from sessionStorage
    const shortened = JSON.parse(sessionStorage.getItem('shortened') || '[]');
    const codes = shortened.map(s => {
      const match = s.shortLink && s.shortLink.match(/\/([a-zA-Z0-9]+)$/);
      return match ? match[1] : null;
    }).filter(Boolean);
    Promise.all(
      codes.map(code =>
        fetch(API_URL + code)
          .then(res => res.json())
          .then(data => ({ code, ...data }))
          .catch(() => ({ code, error: true }))
      )
    ).then(arr => {
      setStats(arr);
      logger('Stats loaded', arr);
    });
  }, []);

  return (
    <Box>
      <Typography variant="h5" gutterBottom>Shortened URL Statistics</Typography>
      {stats.length === 0 && <Typography>No URLs found.</Typography>}
      {stats.map((stat, idx) => (
        <Paper key={idx} sx={{ p: 2, mt: 2 }}>
          {stat.error ? (
            <Typography color="error">Error loading stats for {stat.code}</Typography>
          ) : (
            <>
              <Typography>Shortcode: <b>{stat.code}</b></Typography>
              <Typography>Original URL: <a href={stat.url} target="_blank" rel="noopener noreferrer">{stat.url}</a></Typography>
              <Typography>Created: {new Date(stat.createdAt).toLocaleString()}</Typography>
              <Typography>Expiry: {new Date(stat.expiry).toLocaleString()}</Typography>
              <Typography>Total Clicks: {stat.clickCount}</Typography>
              <TableContainer component={Paper} sx={{ mt: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Timestamp</TableCell>
                      <TableCell>Referrer</TableCell>
                      <TableCell>Location</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {stat.clicks && stat.clicks.length > 0 ? stat.clicks.map((click, i) => (
                      <TableRow key={i}>
                        <TableCell>{new Date(click.timestamp).toLocaleString()}</TableCell>
                        <TableCell>{click.referrer || '-'}</TableCell>
                        <TableCell>{click.location || '-'}</TableCell>
                      </TableRow>
                    )) : (
                      <TableRow>
                        <TableCell colSpan={3}>No clicks yet.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </>
          )}
        </Paper>
      ))}
    </Box>
  );
}
