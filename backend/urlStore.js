// In-memory store for URLs and analytics
const { nanoid } = require('nanoid');

class UrlStore {
  constructor() {
    this.urls = new Map(); // shortcode -> { url, createdAt, expiry, clicks: [] }
  }

  create({ url, validity = 30, shortcode }) {
    const now = new Date();
    const expiry = new Date(now.getTime() + validity * 60000);
    if (!shortcode) {
      shortcode = nanoid(6);
    }
    if (this.urls.has(shortcode)) {
      throw new Error('Shortcode already exists');
    }
    this.urls.set(shortcode, {
      url,
      createdAt: now,
      expiry,
      clicks: [],
    });
    return { shortcode, expiry };
  }

  get(shortcode) {
    return this.urls.get(shortcode);
  }

  exists(shortcode) {
    return this.urls.has(shortcode);
  }

  addClick(shortcode, clickData) {
    const entry = this.urls.get(shortcode);
    if (entry) {
      entry.clicks.push(clickData);
    }
  }

  getStats(shortcode) {
    const entry = this.urls.get(shortcode);
    if (!entry) return null;
    return {
      url: entry.url,
      createdAt: entry.createdAt,
      expiry: entry.expiry,
      clickCount: entry.clicks.length,
      clicks: entry.clicks,
    };
  }
}

module.exports = new UrlStore();
