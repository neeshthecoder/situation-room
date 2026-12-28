# Spec

Everything in `design/reference.html` is a snapshot from 28 December 2026. Its headlines, prices, weather and pictures must all be replaced with live data.

## Header, left to right

1. Greeting, by Avaneesh's local time: "Good morning, Avaneesh" 5:00 to 11:59, "Good afternoon" 12:00 to 16:59, "Good evening" 17:00 to 20:59, "Good night" 21:00 to 4:59.
2. Day, date and time, updating each minute.
3. City, temperature and conditions for the current location. Ask for location once, remember it, and allow a city to be typed instead.
4. Stock ticker, moving slowly left in a seamless loop (one pass in about 110 seconds). It pauses on hover and keyboard focus, and clicking it scrolls to markets. With reduced motion on, it stays still and can be scrolled by hand.

There is no app name in the header.

## Video and map

One large video on the left, with the world map and headlines on the right. Under 1180 px wide they stack: video, map, headlines. On phones the map scrolls sideways.

**Channels**

- Al Jazeera English (Doha), NBC News Now and Bloomberg (New York), BBC News and Sky News (London), France 24 (Paris), Euronews (Lyon), DW News (Berlin), CNA (Singapore). CNA replaced TaiwanPlus, which had stopped streaming, on 28 December 2026.
- Each has a thumbnail on the map with a line to its city. Clicking one plays it and turns its thumbnail and line red. Positions are in `POS` in `src/design.js`.
- One video plays at a time, in the official YouTube embedded player. YouTube allows only one autoplaying player per page. Thumbnails are YouTube's stills, with no play buttons on them.
- The switch to a new channel is immediate. YouTube's own title and pause button show for about 4 seconds, and nothing can prevent that.
- Starts muted, since browsers block autoplay with sound. The last channel is remembered, and so is the sound setting, which returns at the first click.
- Under the video: channel, city, local time and "Turn sound on". There is no "Open on YouTube" link.
- A live stream's video ID can change, so it is found from the channel's permanent ID, never hard-coded.
- If a channel is offline or blocks embedding, the screen says so and links to YouTube. Backups to suggest: ABC News Live, CBS News 24/7.
- Under the map: the top headline from the channel's region, and two more. All linked.

**Story dots**

- A yellow dot marks where a current headline is happening. Up to 16, and none for a story with no clear place.
- Hovering shows the headline. Clicking puts the story under the map, turns the dot red, and switches to a live channel that covers the region. Clicking a channel clears the story.
- Places come from matching the headline against the list in `src/places.js`. No paid AI service without approval.
- The map is 840 by 414: `x = (lon + 128) * 3`, `y = (78 - lat) * 3`. `world.svg` is drawn 25% taller and is flattened to fit.

## Headlines

- The top bar stays in view while scrolling. On phones only the ticker does.
- Six columns: Washington, Middle East, Europe, Asia, AI, Deals. Five stories each.
- Every headline opens its article in a new tab, with the outlet's name underneath.
- AI means news about AI companies and the industry (Nvidia, OpenAI, Google, chips, policy). Leave out routine model releases.
- Deals means mergers, acquisitions and takeovers.
- Sources should be neutral, or slightly left-leaning at most. Use outlets with reporters of their own, not aggregators or blogs. Several links in the reference are to small sites; do not carry those over.
- Use publishers' RSS feeds where they exist and their terms allow it. Propose a source list per desk, confirm each feed works, and get it approved before building on it.
- Remove duplicates of the same story. Refresh about every 10 minutes, on the server.

## Markets, below the headlines

- Watchlist: name, last, change, percent. Sort by name or percent, remove a row, add any US ticker by search. Save it. Starting list is in the reference.
- US sectors: treemap sized by S&P 500 weight, coloured by performance, with Day, Week, Month (to date) and Year (to date). Colour scale limits are 2%, 4% and 20% for Day, Week and Year; use 8% for Month.
- Three tables: oil, currencies and bitcoin; US indexes and rates; this week's economic calendar. Asia indexes, the Russell 2000 and S&P futures were removed on 28 December 2026, for lack of a free live source.
- Always show how old prices are, in the note at the bottom.
- Free market data has limits on symbols, delay and requests. Check current limits before choosing a provider, and report anything the free tier cannot cover.

## Where it runs

Decided 28 December 2026: on Avaneesh's Mac, as an app. No login, because only this Mac can reach it.

- `npm run app` builds "Situation Room" from `mac/` and puts it in Applications. Run it again after any change to the code.
- The app starts its own server at `localhost:5180`, and stops it when the window closes.
- Keys, watchlist and last good answers are in `~/Library/Application Support/Situation Room/`, so rebuilding does not touch them.
- If it goes online later, a Cloudflare version is ready in `worker/` and `wrangler.jsonc`. It refuses everyone until Cloudflare Access is set up. GitHub Pages cannot run it: it has no server, so nowhere to keep keys or fetch news.

## Milestones

1. The page, matching the reference with its snapshot data.
2. Live video, after testing all nine channels for embedding.
3. Live headlines, after the source list is approved.
4. Live markets and weather.
5. The Mac app.
