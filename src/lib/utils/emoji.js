// Full emoji shortcode catalogue for Chazter.
// Primary catalogue: GitHub's open-source gemoji dataset mirrored as a
// compact, CORS-enabled JSON file. The local fallback keeps core emoji usable
// when the network is unavailable.
export const FALLBACK_EMOJI = [
  ['grinning','😀'],['smiley','😃'],['smile','😄'],['laughing','😆'],['joy','😂'],['rofl','🤣'],
  ['wink','😉'],['heart_eyes','😍'],['thinking','🤔'],['cry','😢'],['angry','😡'],['scream','😱'],
  ['nerd','🤓'],['sunglasses','😎'],['party','🥳'],['robot','🤖'],['wave','👋'],['victory','✌️'],
  ['thumbsup','👍'],['thumbsdown','👎'],['clap','👏'],['raised_hands','🙌'],['pray','🙏'],['muscle','💪'],
  ['eyes','👀'],['fire','🔥'],['sparkles','✨'],['star','⭐'],['100','💯'],['heart','❤️'],
  ['broken_heart','💔'],['tada','🎉'],['gift','🎁'],['crown','👑'],['trophy','🏆'],['soccer','⚽'],
  ['basketball','🏀'],['cricket','🏏'],['video_game','🎮'],['computer','💻'],['phone','📱'],
  ['music','🎵'],['microphone','🎤'],['zap','⚡'],['sunny','☀️'],['moon','🌙'],['rainbow','🌈'],
  ['cherry_blossom','🌸'],['coffee','☕'],['pizza','🍕'],['cake','🎂'],['cat','🐱'],['dog','🐶'],
  ['panda_face','🐼'],['unicorn','🦄'],['rocket','🚀'],['earth_americas','🌎'],['india','🇮🇳'],['skull','💀'],
].map(([name, emoji]) => ({ name, emoji, aliases: [name], description: name.replaceAll('_',' ') }));

let cataloguePromise;
export function loadEmojiCatalog() {
  if (!cataloguePromise) {
    cataloguePromise = fetch('https://staticdata.dev/v1/emoji-shortcodes.min.json')
      .then((response) => {
        if (!response.ok) throw new Error('Emoji catalogue request failed');
        return response.json();
      })
      .then((payload) => {
        const records = Array.isArray(payload) ? payload : Object.values(payload || {});
        const normalized = records.flatMap((item) => {
          const emoji = item?.emoji || item?.unicode || item?.glyph;
          const rawAliases = item?.aliases || item?.shortcodes || item?.short_names || [];
          const aliases = (Array.isArray(rawAliases) ? rawAliases : [rawAliases])
            .map((alias) => String(alias).replace(/^:|:$/g, '').toLowerCase())
            .filter(Boolean);
          const fallbackName = item?.name || item?.shortcode || item?.description || '';
          if (!aliases.length && fallbackName) aliases.push(String(fallbackName).toLowerCase().replace(/[^a-z0-9_+-]+/g, '_'));
          if (!emoji || !aliases.length) return [];
          const description = String(item?.description || item?.name || '').toLowerCase();
          const tags = Array.isArray(item?.tags) ? item.tags.join(' ').toLowerCase() : '';
          return [{ emoji, name: aliases[0], aliases: [...new Set(aliases)], description, tags }];
        });
        const byEmoji = new Map();
        for (const item of normalized) {
          const previous = byEmoji.get(item.emoji);
          if (previous) {
            previous.aliases = [...new Set([...previous.aliases, ...item.aliases])];
            previous.tags += ' ' + item.tags;
          } else byEmoji.set(item.emoji, item);
        }
        if (!byEmoji.size) throw new Error('Emoji catalogue was empty');
        return [...byEmoji.values()];
      })
      .catch(() => FALLBACK_EMOJI);
  }
  return cataloguePromise;
}

export function searchEmoji(catalogue, query) {
  const normalized = String(query || '').trim().toLowerCase();
  if (!normalized) return catalogue.slice(0, 12);
  return catalogue.filter((item) =>
    item.aliases.some((alias) => alias.includes(normalized)) ||
    String(item.description || '').includes(normalized) ||
    String(item.tags || '').includes(normalized)
  );
}
