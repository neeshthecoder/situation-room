# Spec

Everything in `design/reference.html` is a snapshot from 28 December 2026. Its headlines, prices, weather and pictures must all be replaced with live data.

## Header, left to right

1. Greeting, by Avaneesh's local time: "Good morning, Avaneesh" 5:00 to 11:59, "Good afternoon" 12:00 to 16:59, "Good evening" 17:00 to 20:59, "Good night" 21:00 to 4:59.
2. Day, date and time, updating each minute.
3. City, temperature and conditions for the current location. Ask for location once, remember it, and allow a city to be typed instead.
4. Stock ticker, moving slowly left in a seamless loop (one pass in about 110 seconds). It pauses on hover and keyboard focus, and clicking it scrolls to markets. With reduced motion on, it stays still and can be scrolled by hand.
5. "Read the headlines" button, red. It becomes "Stop reading" while it runs.

There is no app name in the header.

## Video wall

- One large screen and eight small ones. Clicking a small one swaps it with the large one.
- Channels: Al Jazeera English, NBC News Now, DW News, BBC News, Bloomberg, France 24, Sky News, Euronews, CNA (replaced TaiwanPlus, which had stopped streaming, on 28 December 2026).
- Use the official YouTube embedded player. The drawings in `design/assets/` are stand-ins, not final art.
- Everything starts muted, since browsers block autoplay with sound. Only the large screen can have sound, after a click.
- A live stream's video ID can change, so find the current one from the channel instead of hard-coding it.
- Nine players at once is heavy. Measure it. If it is slow, play the large screen and show still thumbnails on the small ones until clicked.
- If a channel blocks embedding or is offline, its tile keeps its place, says so, and links to YouTube. Backups to suggest: ABC News Live, CBS News 24/7.
- Under each channel: name, city, local time there, and a current headline from the matching desk, linked.

## Headlines

- Six columns: Washington, Middle East, Europe, Asia, AI, Deals. Five stories each.
- Every headline opens its article in a new tab, with the outlet's name underneath.
- AI means news about AI companies and the industry (Nvidia, OpenAI, Google, chips, policy). Leave out routine model releases.
- Deals means mergers, acquisitions and takeovers.
- Sources should be neutral, or slightly left-leaning at most. Use outlets with reporters of their own, not aggregators or blogs. Several links in the reference are to small sites; do not carry those over.
- Use publishers' RSS feeds where they exist and their terms allow it. Propose a source list per desk, confirm each feed works, and get it approved before building on it.
- Remove duplicates of the same story. Refresh about every 10 minutes, on the server.

## Read the headlines

- Use the browser's built-in speech (Web Speech API), which is free. Let Avaneesh pick from the voices on his device and remember the choice.
- Read column by column, saying the desk name first. Highlight the headline being read.
- Lower the large screen's volume while reading, then restore it.

## Markets, below the headlines

- Watchlist: name, last, change, percent. Sort by name or percent, remove a row, add any US ticker by search. Save it. Starting list is in the reference.
- US sectors: treemap sized by S&P 500 weight, coloured by performance, with Day, Week, Month and Year. The reference has no Month because the figures were missing; add it when real data is available. Colour scale limits are 2%, 4% and 20% for Day, Week and Year; use 8% for Month.
- Four tables: Asia indexes; oil, currencies and bitcoin; US indexes and rates; this week's economic calendar.
- Always show how old prices are, in the note at the bottom.
- Free market data has limits on symbols, delay and requests. Check current limits before choosing a provider, and report anything the free tier cannot cover.

## Login

One user, no sign-up page. Use an established authentication library or the host's own access control, not hand-written password handling.

## Milestones

1. The page, matching the reference with its snapshot data.
2. Live video, after testing all nine channels for embedding.
3. Live headlines, after the source list is approved.
4. Live markets and weather.
5. Read the headlines with voice choice.
6. Login and deployment.
