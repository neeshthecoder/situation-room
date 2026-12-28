// Serves the app with the map or the old wall showing, whatever src/design.js says
export const use = (page, mode) => page.route('**/src/design.js*', async r => {
  const a = await r.fetch(), body = (await a.text()).replace(/VIDEO = (['"])\w+\1/, `VIDEO = "${mode}"`);
  if (!body.includes(`VIDEO = "${mode}"`)) throw new Error('VIDEO setting not found');
  await r.fulfill({ response: a, body });
});
