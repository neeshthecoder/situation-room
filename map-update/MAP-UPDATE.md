# Map update

A design change to an app that is already partly built. It replaces one section: the nine-screen video wall at the top becomes a world map beside a single video screen. This is a swap, not a rebuild.

`reference-map.html` is the new source of truth for that section only. It runs from a double-click. The screenshots show the whole page for context.

## What changes

- The video wall section, and nothing else on the page.

## What must not change

- The header, headline columns, markets section, and their styling.
- Feed fetching, caching, API routes, environment variables, saved settings, and any code already written for later milestones.
- Dependencies. The map is one SVG file, so no mapping library is needed.

If the swap seems to need a change outside the video section, stop and explain why first.

## Reuse what exists

Keep the existing channel list, the code that finds each live video, the YouTube player, the offline handling and the local-time logic. The wall and the map should use the same channel data. Add only each channel's map position.

## Order of work

1. **Protect the current work.** Finish or pause the current task at a point where the app runs. Commit it, tag it `before-map`, and create a branch called `map`.
2. **Plan.** List the files that will be added, edited and left alone. Wait for approval.
3. **Map and channels.** Build the new section as its own component beside the old one, with a single setting that chooses which one shows. Copy `assets/world.svg` into the app. Do not delete the old wall yet.
4. **Check.** Compare with `map-desktop-1440.png` and `map-phone-390.png`. Confirm headlines still load, their links work, and the ticker, watchlist and sector map behave as before. Run any existing tests.
5. **Story dots.** Start only once live headlines work, because the dots are built from them. Until then, show no dots rather than fake ones.
6. **Clean up.** After approval, remove the old wall and the setting, merge the branch, then update `SPEC.md`, `CLAUDE.md` and `design/` so they describe the map and no longer mention nine screens.

To undo everything before step 6, switch back to the previous branch or flip the setting.

## How it behaves

The map is on the left (840 parts) and the video on the right (600 parts), the same height. On narrow screens the video goes under the map, and the map scrolls sideways.

**Channels**

- Al Jazeera English (Doha), NBC News Now and Bloomberg (New York), BBC News and Sky News (London), France 24 (Paris), Euronews (Lyon), DW News (Berlin), TaiwanPlus (Taipei).
- Each has a thumbnail on the map with a line to its city. Clicking one plays it on the right and turns its thumbnail and line red. Positions are in `POS` in the reference.
- Only one video plays at a time, in the official YouTube embedded player. Thumbnails are still images from YouTube, refreshed now and then. The drawings in `design/assets/` are stand-ins, except `world.svg`, which is the final map.
- Start muted, since browsers block autoplay with sound. Remember the last channel and, after a click, the sound setting.
- A live stream's video ID can change, so find the current one from the channel instead of hard-coding it.
- If a channel is offline or blocks embedding, say so on the screen and link to YouTube. Backups to suggest: ABC News Live, CBS News 24/7, CNA.
- Under the video: channel, city, local time, the top headline from its region, and two more. All linked.

**Story dots**

- A yellow dot marks where a current headline is happening. Up to about 16, never for a story with no clear place.
- Hovering shows the headline. Clicking puts that story under the video, turns the dot red, and switches to the channel that best covers the region. Clicking a channel clears the chosen story.
- While headlines are read aloud, the matching dot turns red, without changing the channel.
- Finding a story's place: match place names in the headline and summary against a list of cities and countries. Leave the dot out when unsure. No paid AI service without approval.
- Work out positions from longitude and latitude on the 840 by 517.5 map: `x = (lon + 128) * 3`, `y = (78 - lat) * 3.75`. Nudge dots that would overlap each other or sit under a thumbnail.
