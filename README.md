# PocketPilot · EC1 Student Budget Coach

PocketPilot opens directly into a sample budget. Expense edits, savings and weekly check-ins are saved in the current browser. PocketPilot uses a local Naive Bayes model to suggest expense categories from the purchase name and earlier labels.

## Run locally

From this folder, run:

    python3 -m http.server 4411 --bind 127.0.0.1 --directory public

Open http://localhost:4411 and choose Try the demo. The browser uses the prebuilt assets in public.

## Demo walkthrough

Choose **Try the demo**. Log a ₹25 bus ticket and check the suggested Travel category. The dashboard compares 7-day and 30-day spending, shows where expenses went, and lets you preview a purchase or estimate how skipping a repeat purchase could help a goal.

Open **Month in review** for the full-screen recap. Choose **Sample month** for an example, then download the final summary as a PNG or copy it as text. **Reset demo** restores the initial sample budget.

## Background

The supplied React Bits Dither component lives in src/Dither.jsx. Edit src/background.jsx for the wave settings. Run npm ci and npm run build to rebuild the background assets before publishing. The generated assets are included in public.

## Landing page tour

The device preview uses Three.js CSS3DRenderer in src/tour.js. Its frame morphs from phone to tablet, laptop and desktop monitor as the sample screens change with the scroll position. Reduced-motion preferences switch the tour to static section previews. Run npm run build after editing the tour.


## Third-party components

The React Bits Dither component and the licenses for bundled dependencies are documented in [licenses/](licenses/). PocketPilot uses React, Three.js, Lucide and DM Sans.
