# Hanzala Musa: website and booking demo

A working demo by Experius for Hanzala Musa, certified personal trainer and kickboxing coach in Dhaka. Sample content and sample bookings; not the live site. Items marked "to confirm" wait for his answers.

## Pages
`index.html`, `programs.html`, `fight-training.html`, `about.html`, `contact.html`, `book.html` (booking flow) and `dashboard.html` (coach view, sample data).

## Run locally
`python server.py` then open http://127.0.0.1:4630. Locally, a booking made on a phone shows on the laptop dashboard.

On Vercel there is no server, so bookings and schedule changes are kept in the visitor's own browser: book and then open the dashboard in the same browser. **Reset demo** on the dashboard clears them.

## Edit
Edit `src/pages/*.html`, then `python build.py` to rebuild the public pages. `dashboard.html` is edited directly. Booking rules and sample data: `js/data.js`.

## Notes
- Every page is `noindex`, and `vercel.json` adds an `X-Robots-Tag` header, so search engines skip the demo.
- The WhatsApp button opens his real, published number. Don't send test messages from it.
- Photos are his own, from hanzalamusa.com and his public Facebook page.
