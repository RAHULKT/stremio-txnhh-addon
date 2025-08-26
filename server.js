// Simple Stremio addon for TXNHH - Mobile Edition
const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const cors = require('cors');

const app = express();
app.use(cors());

const WEBSITE_URL = 'https://www.txnhh.com';
const WEBSITE_NAME = 'TXNHH';

// Manifest endpoint
app.get('/manifest.json', (req, res) => {
  res.json({
    id: 'org.stremio.txnhh-addon',
    version: '1.0.0',
    name: 'TXNHH Addon',
    description: 'Stremio addon for TXNHH Chinese content',
    resources: ['catalog', 'meta', 'stream'],
    types: ['movie', 'series'],
    idPrefixes: ['txnhh_']
  });
});

// Catalog endpoint
app.get('/catalog/movie/txnhh-movies.json', async (req, res) => {
  try {
    const { data } = await axios.get(`${WEBSITE_URL}/list/1.html`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15'
      }
    });
    
    const $ = cheerio.load(data);
    const metas = [];
    
    $('.v_list li').each((i, elem) => {
      const title = $(elem).find('.v_name a').text().trim();
      const href = $(elem).find('.v_name a').attr('href');
      const poster = $(elem).find('.v_img img').attr('src');
      const idMatch = href ? href.match(/\/(\d+)\.html/) : null;
      
      if (title && idMatch) {
        metas.push({
          id: `txnhh_${idMatch[1]}`,
          type: 'movie',
          name: title,
          poster: poster ? `${WEBSITE_URL}${poster}` : null,
          description: `Content from ${WEBSITE_NAME}`
        });
      }
    });
    
    res.json({ metas });
  } catch (error) {
    res.json({ metas: [] });
  }
});

// Stream endpoint
app.get('/stream/:type/:id.json', async (req, res) => {
  const id = req.params.id.replace('txnhh_', '');
  
  try {
    const { data } = await axios.get(`${WEBSITE_URL}/view/${id}.html`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15'
      }
    });
    
    const $ = cheerio.load(data);
    const iframeSrc = $('iframe').attr('src');
    
    if (iframeSrc) {
      res.json({
        streams: [{
          title: 'TXNHH Stream',
          url: iframeSrc.startsWith('http') ? iframeSrc : `${WEBSITE_URL}${iframeSrc}`,
          behaviorHints: {
            notWebReady: false
          }
        }]
      });
    } else {
      res.json({ streams: [] });
    }
  } catch (error) {
    res.json({ streams: [] });
  }
});

// Meta endpoint (simplified)
app.get('/meta/:type/:id.json', async (req, res) => {
  const id = req.params.id.replace('txnhh_', '');
  
  try {
    const { data } = await axios.get(`${WEBSITE_URL}/view/${id}.html`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15'
      }
    });
    
    const $ = cheerio.load(data);
    const title = $('.v_name').text().trim();
    const poster = $('.v_pic img').attr('src');
    
    res.json({
      meta: {
        id: req.params.id,
        type: req.params.type,
        name: title || `TXNHH Content ${id}`,
        poster: poster ? `${WEBSITE_URL}${poster}` : null,
        description: `Content from ${WEBSITE_NAME}`
      }
    });
  } catch (error) {
    res.json({ meta: null });
  }
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`TXNHH Stremio Addon running on port ${PORT}`);
});