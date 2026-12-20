# SemSpend · EC1 Student Budget Coach

SemSpend is a student budget coach with a sample budget you can try from the landing page. Expense edits, savings and weekly check-ins are saved in the current browser. SemSpend uses a local Naive Bayes model to suggest expense categories from the purchase name and earlier labels.

## Run locally

From this folder, run:

    npm ci
    npm run build
    python3 -m http.server 4411 --bind 127.0.0.1 --directory public

Open http://localhost:4411 and choose Try the demo. The build writes the Astryx assets to public.

## Demo walkthrough

Choose **Try the demo** for the sample budget, or **Start with my own budget** to clear it and set your own limit. The top card shows what is left this month, the amount per day, and whether spending is ahead of the calendar. **Log again today** records a usual purchase in one tap, with Undo.

Log a ₹25 bus ticket and check the suggested Travel category. The dashboard compares 7-day and 30-day spending, shows where expenses went, and lets you preview a purchase or estimate how skipping a repeat purchase could help a goal.

Open **Month in review** for the full-screen recap. Choose **Sample month** for an example, then download the final summary as a PNG or copy it as text. **Reset demo** restores the initial sample budget.

## Landing page

The landing page is built with Astryx in `src/landing-ui.jsx`. Its interactive product preview uses sample spending data. The campus panorama is [IITCampusPano.JPG by Arne Hückelheim](https://commons.wikimedia.org/wiki/File:IITCampusPano.JPG) under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The image is resized and converted to WebP, then shown tinted to match the site.

## Third-party components

SemSpend uses React, Astryx, Lucide and DM Sans. See [licenses/](licenses/) for bundled license notices.
