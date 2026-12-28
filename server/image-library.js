import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const ILLUSTRATIONS = [
  { key: "egg", emoji: "🍳", from: "#fff1d4", to: "#fbe1dc", keywords: ["鸡蛋", "蛋羹", "蒸蛋", "蛋黄", "蛋"] },
  { key: "porridge", emoji: "🥣", from: "#fff3dc", to: "#fbe6d4", keywords: ["粥", "小米", "燕麦", "米糊", "糊"] },
  { key: "noodles", emoji: "🍜", from: "#fff1d6", to: "#f8e2cf", keywords: ["面条", "软面", "面", "馄饨", "饺子", "馒头", "饼"] },
  { key: "rice", emoji: "🍚", from: "#fff4dc", to: "#fbe8d8", keywords: ["米饭", "软饭", "饭团", "饭"] },
  { key: "chicken", emoji: "🍗", from: "#fff0d2", to: "#f9dfc5", keywords: ["鸡肉", "鸡胸", "鸡腿", "鸡"] },
  { key: "beef", emoji: "🥩", from: "#ffeadb", to: "#f6d5c9", keywords: ["牛肉", "猪肉", "瘦肉", "肉末", "排骨", "猪肝", "肝", "肉"] },
  { key: "fish", emoji: "🐟", from: "#e9f6f0", to: "#d8eef0", keywords: ["鳕鱼", "鲈鱼", "三文鱼", "鱼"] },
  { key: "shrimp", emoji: "🦐", from: "#ffeede", to: "#f9d9cf", keywords: ["虾"] },
  { key: "pumpkin", emoji: "🎃", from: "#fff0cf", to: "#fbdcc7", keywords: ["南瓜"] },
  { key: "broccoli", emoji: "🥦", from: "#eaf6e6", to: "#d9efd9", keywords: ["西兰花", "花菜", "菜花"] },
  { key: "carrot", emoji: "🥕", from: "#fff1dc", to: "#f9dfc2", keywords: ["胡萝卜", "白萝卜", "萝卜"] },
  { key: "tomato", emoji: "🍅", from: "#ffe9df", to: "#f7d6ce", keywords: ["番茄", "西红柿"] },
  { key: "potato", emoji: "🥔", from: "#f9f1dc", to: "#efdfc4", keywords: ["土豆", "芋头"] },
  { key: "yam", emoji: "🍠", from: "#fbeedb", to: "#f0d7c1", keywords: ["山药", "红薯", "紫薯", "莲藕", "藕"] },
  { key: "greens", emoji: "🥬", from: "#eef7e8", to: "#def0dc", keywords: ["菠菜", "青菜", "油菜", "白菜", "娃娃菜", "生菜", "蔬菜", "菜", "冬瓜", "丝瓜", "黄瓜", "豆角"] },
  { key: "corn", emoji: "🌽", from: "#fff4d6", to: "#f5e0b6", keywords: ["玉米"] },
  { key: "mushroom", emoji: "🍄", from: "#f7f0e6", to: "#eadcc9", keywords: ["香菇", "蘑菇", "菌"] },
  { key: "tofu", emoji: "🫘", from: "#f7f1e2", to: "#ece0c9", keywords: ["豆腐", "豆干", "毛豆", "豌豆", "豆"] },
  { key: "milk", emoji: "🥛", from: "#f2f7fb", to: "#e3eef7", keywords: ["酸奶", "牛奶", "奶酪", "奶"] },
  { key: "apple", emoji: "🍎", from: "#ffe9e3", to: "#f8d6d2", keywords: ["苹果"] },
  { key: "pear", emoji: "🍐", from: "#f3f6df", to: "#e6efcd", keywords: ["梨"] },
  { key: "banana", emoji: "🍌", from: "#fff7d8", to: "#f9e9b8", keywords: ["香蕉"] },
  { key: "orange", emoji: "🍊", from: "#fff1d9", to: "#fbe0b9", keywords: ["橙", "橘子", "橘", "柚子"] },
  { key: "strawberry", emoji: "🍓", from: "#ffe9e6", to: "#f9d5d3", keywords: ["草莓"] },
  { key: "blueberry", emoji: "🫐", from: "#eef1fb", to: "#dde3f5", keywords: ["蓝莓"] },
  { key: "grape", emoji: "🍇", from: "#f4edf9", to: "#e6dcf2", keywords: ["葡萄"] },
  { key: "watermelon", emoji: "🍉", from: "#ffeceb", to: "#f9d8d8", keywords: ["西瓜"] },
  { key: "mixed", emoji: "🥗", from: "#f0f7e9", to: "#ffe9dc", keywords: [] },
];

function buildSvg({ emoji, from, to }) {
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

export function pickIllustration(item) {
  const text = `${item?.name || ""} ${Array.isArray(item?.ingredients) ? item.ingredients.join(" ") : ""}`;
  for (const illustration of ILLUSTRATIONS) {
    if (illustration.keywords.some((keyword) => text.includes(keyword))) return illustration;
  }
  return ILLUSTRATIONS[ILLUSTRATIONS.length - 1];
}

export function imageUrlFor(key) {
  return `/generated/${key}.svg`;
}

export function attachLocalImages(items) {
  return items.map((item) => {
    const illustration = pickIllustration(item);
    return { ...item, imageKey: illustration.key, imageUrl: imageUrlFor(illustration.key) };
  });
}

export function ensureImageLibrary(directory) {
  mkdirSync(directory, { recursive: true });
  for (const illustration of ILLUSTRATIONS) {
    writeFileSync(path.join(directory, `${illustration.key}.svg`), buildSvg(illustration));
  }
  return ILLUSTRATIONS.map(({ key, emoji }) => ({ key, emoji, path: path.join(directory, `${key}.svg`) }));
}
