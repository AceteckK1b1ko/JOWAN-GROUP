# JOWAN GROUP Website

Truck repair & spare parts business site — frontend + M-Pesa payment backend.

## What's included

```
jowan-group/
├── index.html          Homepage
├── services.html        Full services list
├── parts.html            Spare parts catalog + M-Pesa payment modal
├── contact.html          Booking form / contact details
├── css/style.css         All styling
├── js/script.js          Nav, filters, payment modal, form handling
└── backend/
    ├── server.js         Express server — Daraja OAuth + STK Push
    ├── package.json
    └── .env.example      Copy to .env and fill in your credentials
```

## 1. Preview the site (no backend needed)

Just open `index.html` in a browser, or serve the folder locally:

```bash
cd jowan-group
npx serve .
```

Everything works except the "Pay via M-Pesa" button, which needs the backend running.

## 2. Set up the M-Pesa backend

You already found the right page — the Daraja **Authorization** endpoint your
backend calls automatically. You just need credentials and a couple of values:

1. Go to [developer.safaricom.co.ke](https://developer.safaricom.co.ke) → **My Apps**
   and create/select an app. Copy the **Consumer Key** and **Consumer Secret**.
2. For sandbox testing, get the test **Shortcode** and **Passkey** from
   [developer.safaricom.co.ke/test_credentials](https://developer.safaricom.co.ke/test_credentials)
   (Shortcode is usually `174379` for sandbox).
3. Install and configure:

```bash
cd backend
npm install
cp .env.example .env
# edit .env with your real values
```

4. Daraja needs a **public HTTPS URL** to send payment results to (`CALLBACK_URL`).
   While developing locally, use [ngrok](https://ngrok.com):

```bash
ngrok http 4000
# copy the https://xxxx.ngrok-free.app URL into .env as:
# CALLBACK_URL=https://xxxx.ngrok-free.app/api/mpesa/callback
```

5. Run the backend:

```bash
npm start
```

6. Open `parts.html` in a browser, click **Pay via M-Pesa** on any part, enter a
   Safaricom test phone number, and you should get an STK push prompt.

## 3. Going live (production)

- Switch `DARAJA_ENV=production` in `.env`
- Apply for a real Paybill/Till number and go-live approval on the Daraja portal
- Replace the sandbox `SHORTCODE` and `PASSKEY` with your production values
- Deploy the backend somewhere with a stable HTTPS URL (Render, Railway, a VPS, etc.)
  — `CALLBACK_URL` must point there
- Deploy the frontend as static files (Netlify, Vercel, S3, or the same server)
- **Never** put `CONSUMER_SECRET` or `PASSKEY` in any frontend file — they must only
  ever live in the backend's `.env`

## 4. Where to customize

- **Logo/name/colors** — `css/style.css`, `:root` variables at the top
- **Services list** — `services.html` and the homepage services grid
- **Parts catalog** — `parts.html`, each `.part-card` block (name, SKU, price,
  `data-part` / `data-price` attributes used by the payment modal)
- **Contact details** — `contact.html`
- **Booking form** — currently shows a confirmation message only; wire
  `bookingForm` in `js/script.js` to an email service (e.g. Formspree) or your
  own backend endpoint to actually receive submissions

## Notes on the design

The look is built around the workshop itself: a job-card motif in the hero,
a live "Bay Board" showing which service bays are occupied (real information,
not decoration), and part numbers set in monospace like a parts-bin label.
Colors are asphalt black, steel grey, and safety amber — drawn from hazard
signage and workshop equipment rather than a generic corporate palette.
