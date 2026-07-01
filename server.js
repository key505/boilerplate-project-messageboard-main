'use strict';

require('dotenv').config();

const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const helmet = require('helmet');
const { MongoClient } = require('mongodb');

const apiRoutes = require('./routes/api.js');
const fccTestingRoutes = require('./routes/fcctesting.js');
const runner = require('./test-runner');

const app = express();

// =========================
// SECURITY HEADERS (FCC FIX)
// =========================
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"]
      }
    },
    referrerPolicy: { policy: "same-origin" }
  })
);

// DNS PREFETCH FIX (FCC REQUIREMENT)
app.use((req, res, next) => {
  res.setHeader("X-DNS-Prefetch-Control", "off");
  next();
});

// =========================
// MIDDLEWARE
// =========================
app.use('/public', express.static(process.cwd() + '/public'));
app.use(cors({ origin: '*' }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// =========================
// FRONTEND ROUTES
// =========================
app.route('/b/:board/')
  .get((req, res) => {
    res.sendFile(process.cwd() + '/views/board.html');
  });

app.route('/b/:board/:threadid')
  .get((req, res) => {
    res.sendFile(process.cwd() + '/views/thread.html');
  });

app.route('/')
  .get((req, res) => {
    res.sendFile(process.cwd() + '/views/index.html');
  });

// FCC testing routes
fccTestingRoutes(app);

// =========================
// MONGODB CONNECTION
// =========================
const client = new MongoClient(process.env.DB);
let db;

async function start() {
  try {
    await client.connect();
    db = client.db('messageboard');

    console.log('MongoDB conectado');

    // Pass DB to API routes
    apiRoutes(app, db);

    // 404 handler
    app.use((req, res) => {
      res.status(404).type('text').send('Not Found');
    });

    const listener = app.listen(process.env.PORT || 3000, () => {
      console.log('Your app is listening on port ' + listener.address().port);

      if (process.env.NODE_ENV === 'test') {
        console.log('Running Tests...');
        setTimeout(() => {
          try {
            runner.run();
          } catch (e) {
            console.error(e);
          }
        }, 1500);
      }
    });

  } catch (err) {
    console.error('Error MongoDB:', err);
  }
}

start();

module.exports = app;