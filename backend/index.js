const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const urlStore = require('./urlStore');
const logger = require('./logger');
const { nanoid } = require('nanoid');
const fetch = require('node-fetch');

const app = express();
const PORT = 5000;
const HOSTNAME = `localhost:${PORT}`;

app.use(cors());
app.use(bodyParser.json());
app.use(logger); // Use custom logger middleware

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

// POST /shorturls
app.post('/shorturls', (req, res) => {
  const { url, validity = 30, shortcode } = req.body;
  if (!url || !isValidUrl(url)) {
    return res.status(400).json({ message: 'Invalid or missing URL.' });
  }
  if (shortcode && !isValidShortcode(shortcode)) {
    return res.status(400).json({ message: 'Shortcode must be alphanumeric and 4-16 chars.' });
  }
  let code = shortcode;
  try {
    const { shortcode: finalCode, expiry } = urlStore.create({ url, validity, shortcode: code });
    return res.status(201).json({
      shortLink: `http://${HOSTNAME}/${finalCode}`,
      expiry: expiry.toISOString(),
    });
  } catch (e) {
    return res.status(409).json({ message: e.message });
  }
});

// GET /shorturls/:shortcode
app.get('/shorturls/:shortcode', (req, res) => {
  const { shortcode } = req.params;
  const stats = urlStore.getStats(shortcode);
  if (!stats) {
    return res.status(404).json({ message: 'Shortcode not found.' });
  }
  return res.json(stats);
});

// GET /:shortcode (redirect)
app.get('/:shortcode', async (req, res) => {
  const { shortcode } = req.params;
  const entry = urlStore.get(shortcode);
  if (!entry) {
    return res.status(404).json({ message: 'Shortcode not found.' });
  }
  const now = new Date();
  if (now > entry.expiry) {
    return res.status(410).json({ message: 'Short link expired.' });
  }
  // Get referrer and IP
  const referrer = req.get('referer') || null;
  const ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
  // Optionally, get location (mocked or use a free API)
  let location = 'Unknown';
  try {
    const geo = await fetch(`https://ipapi.co/${ip}/country_name/`).then(r => r.text());
    location = geo || 'Unknown';
  } catch {}
  urlStore.addClick(shortcode, {
    timestamp: new Date(),
    referrer,
    location,
  });
  res.redirect(entry.url);
});

app.use((req, res) => {
  res.status(404).json({ message: 'Not found.' });
});

app.listen(PORT, () => {
  // Do not use console.log, use logger if needed
});
