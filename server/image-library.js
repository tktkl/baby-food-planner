import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const ILLUSTRATIONS = [
  { key: "egg", emoji: "🍳", keywords: ["鸡蛋", "蛋羹", "蒸蛋", "蛋饼", "蛋黄", "蛋花", "蛋"] },
  { key: "boiled-egg", emoji: "🥚", keywords: ["水煮蛋", "溏心蛋"] },
  { key: "porridge", emoji: "🥣", keywords: ["粥", "小米", "燕麦", "米糊", "糊"] },
  { key: "noodles", emoji: "🍜", keywords: ["面条", "软面", "面"] },
  { key: "pasta", emoji: "🍝", keywords: ["意面", "通心粉", "蝴蝶面", "螺旋面"] },
  { key: "dumpling", emoji: "🥟", keywords: ["饺子", "馄饨", "包子", "烧卖"] },
  { key: "rice", emoji: "🍚", keywords: ["米饭", "软饭", "饭团"] },
  { key: "fried-rice", emoji: "🍛", keywords: ["炒饭", "烩饭", "盖饭", "焖饭", "饭"] },
  { key: "chicken", emoji: "🍗", keywords: ["鸡肉", "鸡胸", "鸡腿", "鸡"] },
  { key: "beef", emoji: "🥩", keywords: ["牛肉", "猪肉", "瘦肉", "肉末", "排骨", "猪肝", "肝", "肉"] },
  { key: "fish", emoji: "🐟", keywords: ["鳕鱼", "鲈鱼", "三文鱼", "鱼"] },
  { key: "shrimp", emoji: "🦐", keywords: ["虾"] },
  { key: "fish-ball", emoji: "🍥", keywords: ["鱼丸", "鱼糕", "丸子", "团子"] },
  { key: "soup", emoji: "🍲", keywords: ["汤", "煲", "羹"] },
  { key: "stew", emoji: "🥘", keywords: ["炖", "焖", "烩菜"] },
  { key: "pancake", emoji: "🥞", keywords: ["松饼", "小饼", "蒸饼", "发面饼", "饼"] },
  { key: "bread", emoji: "🍞", keywords: ["馒头", "面包", "吐司", "发糕"] },
  { key: "pudding", emoji: "🍮", keywords: ["布丁", "奶冻", "蒸糕", "米糕", "糕"] },
  { key: "waffle", emoji: "🧇", keywords: ["华夫", "格子饼"] },
  { key: "bento", emoji: "🍱", keywords: ["套餐", "便当", "什锦"] },
  { key: "salad", emoji: "🥗", keywords: ["沙拉", "凉拌", "杂蔬"] },
  { key: "pumpkin", emoji: "🎃", keywords: ["南瓜"] },
  { key: "broccoli", emoji: "🥦", keywords: ["西兰花", "花菜", "菜花"] },
  { key: "carrot", emoji: "🥕", keywords: ["胡萝卜", "白萝卜", "萝卜"] },
  { key: "tomato", emoji: "🍅", keywords: ["番茄", "西红柿"] },
  { key: "potato", emoji: "🥔", keywords: ["土豆", "芋头"] },
  { key: "sweet-potato", emoji: "🍠", keywords: ["红薯", "紫薯", "山药"] },
  { key: "corn", emoji: "🌽", keywords: ["玉米"] },
  { key: "greens", emoji: "🥬", keywords: ["菠菜", "青菜", "油菜", "白菜", "娃娃菜", "生菜", "蔬菜", "菜", "冬瓜", "丝瓜", "黄瓜", "豆角"] },
  { key: "mushroom", emoji: "🍄", keywords: ["香菇", "蘑菇", "菌"] },
  { key: "beans", emoji: "🫘", keywords: ["豆腐", "豆干", "毛豆", "豌豆", "豆"] },
  { key: "milk", emoji: "🥛", keywords: ["酸奶", "牛奶", "奶酪", "奶"] },
  { key: "cheese", emoji: "🧀", keywords: ["芝士"] },
  { key: "apple", emoji: "🍎", keywords: ["苹果"] },
  { key: "pear", emoji: "🍐", keywords: ["梨"] },
  { key: "banana", emoji: "🍌", keywords: ["香蕉"] },
  { key: "orange", emoji: "🍊", keywords: ["橙", "橘子", "橘", "柚子"] },
  { key: "strawberry", emoji: "🍓", keywords: ["草莓"] },
  { key: "blueberry", emoji: "🫐", keywords: ["蓝莓"] },
  { key: "grape", emoji: "🍇", keywords: ["葡萄"] },
  { key: "watermelon", emoji: "🍉", keywords: ["西瓜"] },
  { key: "peach", emoji: "🍑", keywords: ["桃子", "桃"] },
  { key: "kiwi", emoji: "🥝", keywords: ["猕猴桃", "奇异果"] },
  { key: "cherry", emoji: "🍒", keywords: ["樱桃", "车厘子"] },
  { key: "mango", emoji: "🥭", keywords: ["芒果"] },
  { key: "pineapple", emoji: "🍍", keywords: ["菠萝", "凤梨"] },
  { key: "avocado", emoji: "🥑", keywords: ["牛油果", "鳄梨"] },
  { key: "coconut", emoji: "🥥", keywords: ["椰"] },
  { key: "nut", emoji: "🥜", keywords: ["花生", "核桃", "芝麻", "坚果"] },
  { key: "lemon", emoji: "🍋", keywords: ["柠檬"] },
  { key: "mixed", emoji: "🥗", keywords: [] },
];

const FALLBACK_KEYS = [
  "bento", "soup", "stew", "porridge", "pancake", "pudding",
  "dumpling", "waffle", "bread", "salad", "mixed",
];

const PALETTES = [
  ["#fff1d4", "#fbe1dc"],
  ["#fff3dc", "#fbe6d4"],
  ["#eaf6e6", "#d9efd9"],
  ["#e9f6f0", "#d8eef0"],
  ["#ffeede", "#f9d9cf"],
  ["#f7f0e6", "#eadcc9"],
  ["#fff7d8", "#f9e9b8"],
  ["#f2f7fb", "#e3eef7"],
  ["#f4edf9", "#e6dcf2"],
  ["#ffeceb", "#f9d8d8"],
  ["#f3f6df", "#e6efcd"],
  ["#fbeedb", "#f0d7c1"],
];

function buildSvg({ emoji }, index) {
  const [from, to] = PALETTES[index % PALETTES.length];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" role="img">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="400" height="300" fill="url(#bg)"/>
  <circle cx="52" cy="48" r="10" fill="#ffffff" opacity="0.5"/>
  <circle cx="346" cy="62" r="16" fill="#ffffff" opacity="0.38"/>
  <circle cx="352" cy="250" r="9" fill="#ffffff" opacity="0.45"/>
  <circle cx="200" cy="150" r="98" fill="#ffffff" opacity="0.55"/>
  <text x="200" y="196" font-size="128" text-anchor="middle">${emoji}</text>
</svg>
`;
}

function scoreIllustration(illustration, name, ingredients) {
  let score = 0;
  for (const keyword of illustration.keywords) {
    const keywordScore = name.includes(keyword) ? keyword.length * 3 + 2 : ingredients.includes(keyword) ? keyword.length : 0;
    if (keywordScore > score) score = keywordScore;
  }
  return score;
}

function rankIllustrations(item) {
  const name = item?.name || "";
  const ingredients = Array.isArray(item?.ingredients) ? item.ingredients.join(" ") : "";
  return ILLUSTRATIONS
    .map((illustration) => ({ illustration, score: scoreIllustration(illustration, name, ingredients) }))
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score);
}

export function pickIllustration(item) {
  const ranked = rankIllustrations(item);
  return ranked[0]?.illustration || ILLUSTRATIONS[ILLUSTRATIONS.length - 1];
}

export function imageUrlFor(key) {
  return `/generated/${key}.svg`;
}

export function attachLocalImages(items) {
  const used = new Set();
  return items.map((item) => {
    const ranked = rankIllustrations(item);
    let chosen = ranked.find((entry) => !used.has(entry.illustration.key))?.illustration;
    if (!chosen) {
      const fallbackKey = FALLBACK_KEYS.find((key) => !used.has(key));
      chosen = ILLUSTRATIONS.find((illustration) => illustration.key === fallbackKey);
    }
    if (!chosen) chosen = ranked[0]?.illustration || ILLUSTRATIONS[ILLUSTRATIONS.length - 1];
    used.add(chosen.key);
    return { ...item, imageKey: chosen.key, imageUrl: imageUrlFor(chosen.key) };
  });
}

export function ensureImageLibrary(directory) {
  mkdirSync(directory, { recursive: true });
  ILLUSTRATIONS.forEach((illustration, index) => {
    writeFileSync(path.join(directory, `${illustration.key}.svg`), buildSvg(illustration, index));
  });
  return ILLUSTRATIONS.map(({ key, emoji }) => ({ key, emoji, path: path.join(directory, `${key}.svg`) }));
}
