// ============================================
// JOWAN GROUP — Daraja (M-Pesa) backend
// Handles OAuth token generation + STK Push
// ============================================

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('../')); // serves the frontend files in dev

const {
  DARAJA_ENV,               // "sandbox" or "production"
  CONSUMER_KEY,
  CONSUMER_SECRET,
  SHORTCODE,                // Paybill / Till number (sandbox default: 174379)
  PASSKEY,                  // Lipa Na M-Pesa Online Passkey
  CALLBACK_URL,             // Publicly reachable HTTPS URL for Daraja to call back
  PORT = 4000
} = process.env;

const BASE_URL = DARAJA_ENV === 'production'
  ? 'https://api.safaricom.co.ke'
  : 'https://sandbox.safaricom.co.ke';

// ---- 1. Get OAuth access token ----
async function getAccessToken() {
  const auth = Buffer.from(`${CONSUMER_KEY}:${CONSUMER_SECRET}`).toString('base64');

  const { data } = await axios.get(
    `${BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${auth}` } }
  );

  return data.access_token;
}

// ---- 2. Build the Lipa Na M-Pesa password (Shortcode + Passkey + Timestamp, base64) ----
function buildPassword(timestamp) {
  return Buffer.from(`${SHORTCODE}${PASSKEY}${timestamp}`).toString('base64');
}

function getTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return (
    d.getFullYear().toString() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds())
  );
}

// ---- 3. STK Push endpoint — called by the website's "Pay via M-Pesa" button ----
app.post('/api/stkpush', async (req, res) => {
  try {
    const { phone, amount, item } = req.body;

    if (!phone || !amount) {
      return res.status(400).json({ errorMessage: 'Phone and amount are required.' });
    }

    const accessToken = await getAccessToken();
    const timestamp = getTimestamp();
    const password = buildPassword(timestamp);

    const payload = {
      BusinessShortCode: SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.round(Number(amount)),
      PartyA: phone,               // customer's phone, format 2547XXXXXXXX
      PartyB: SHORTCODE,
      PhoneNumber: phone,
      CallBackURL: CALLBACK_URL,   // Daraja will POST the result here
      AccountReference: 'JOWAN GROUP',
      TransactionDesc: item ? `Payment for ${item}` : 'JOWAN GROUP purchase'
    };

    const { data } = await axios.post(
      `${BASE_URL}/mpesa/stkpush/v1/processrequest`,
      payload,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    // data includes ResponseCode "0" on a successful push (not a successful payment yet —
    // the actual payment result arrives at CALLBACK_URL below)
    res.json(data);
  } catch (err) {
    console.error(err.response?.data || err.message);
    res.status(500).json({
      errorMessage: err.response?.data?.errorMessage || 'STK push failed. Check server logs.'
    });
  }
});

// ---- 4. Callback endpoint — Daraja posts the final payment result here ----
app.post('/api/mpesa/callback', (req, res) => {
  const callback = req.body?.Body?.stkCallback;

  if (callback) {
    if (callback.ResultCode === 0) {
      const items = callback.CallbackMetadata?.Item || [];
      const amount = items.find(i => i.Name === 'Amount')?.Value;
      const receipt = items.find(i => i.Name === 'MpesaReceiptNumber')?.Value;
      const phone = items.find(i => i.Name === 'PhoneNumber')?.Value;

      console.log(`✅ Payment received: KSh ${amount} from ${phone}, receipt ${receipt}`);
      // TODO: mark the order as paid in your database here
    } else {
      console.log(`❌ Payment failed or cancelled: ${callback.ResultDesc}`);
    }
  }

  // Daraja just needs a 200 response — it doesn't read the body
  res.json({ ResultCode: 0, ResultDesc: 'Received' });
});

app.listen(PORT, () => {
  console.log(`JOWAN GROUP backend running on http://localhost:${PORT} (${DARAJA_ENV || 'sandbox'} mode)`);
});
