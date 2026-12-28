// Polymarket questions: what to show and how to choose
export default {
  // Always shown, and first. Use the last part of the address: polymarket.com/event/THIS-PART
  pinned: [],
  // How many questions each group gets, and the Polymarket topics it is chosen from
  groups: [
    { name: 'world', count: 4, topics: ['geopolitics', 'world'], not: ['finance', 'commodities', 'economy'] },
    { name: 'us politics', count: 2, topics: ['politics'] },
    { name: 'economy', count: 2, topics: ['economy'] },
    { name: 'ai and tech', count: 2, topics: ['ai', 'big-tech'] }
  ],
  minTraded: 250000, // dollars, on the question itself
  chance: [3, 97],
  minDays: 7, // leave out questions about to end
  nearDays: 90, // of several dates, take the one closest to this far away
  // Politics questions with one of these topics are about other countries, unless they also have the US one
  foreign: ['geopolitics', 'world', 'world-elections', 'global-elections'],
  home: 'united-states',
  leaveOutTopics: ['sports', 'esports', 'games', 'crypto', 'crypto-prices', 'pop-culture', 'celebrities', 'mentions', 'mention-markets', 'tweets-markets'],
  leaveOutWords: /\b(say|says|said|mentions?|tweets?|posts?|bitcoin|btc|ethereum|solana|crypto|token|airdrop|rental price|album|movie|oscars?|grammys?|aliens?)\b/i
};
