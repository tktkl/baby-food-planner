const BENEFIT_DIRECTIONS = {
  养脾胃: {
    type: "digestive",
    subtitle: "软烂好消化",
    tcmPrinciple: "用山药、小米、南瓜等温和食材，做到软烂、清淡、好消化。",
    highlights: ["温和易消化", "软烂主食"],
  },
  清内火: {
    type: "cooling",
    subtitle: "清淡补水",
    tcmPrinciple: "用熟白萝卜、冬瓜、蒸梨等清淡食材，搭配应季蔬果，少油少盐。",
    highlights: ["清淡补水", "应季蔬果"],
  },
  追身高: {
    type: "growth",
    subtitle: "骨骼生长营养",
    tcmPrinciple: "用山药、黑豆、黑芝麻、鱼蛋奶等食材，搭配蛋白质和矿物质。",
    highlights: ["优质蛋白", "钙", "铁"],
  },
  补铁: {
    type: "iron",
    subtitle: "铁和优质蛋白",
    tcmPrinciple: "用红肉、蛋黄、少量猪肝搭配富含维生素 C 的蔬菜水果。",
    highlights: ["铁", "优质蛋白"],
  },
  好消化: {
    type: "easy",
    subtitle: "软嫩易入口",
    tcmPrinciple: "用小米、山药、南瓜等软烂食材，蒸煮为主，吃起来更舒服。",
    highlights: ["软烂", "蒸煮"],
  },
  增食欲: {
    type: "appetite",
    subtitle: "色香味更丰富",
    tcmPrinciple: "用番茄、南瓜、少量山楂等天然食材，通过颜色和口感增加食欲。",
    highlights: ["天然味道", "色彩丰富"],
  },
};

const MEAL_DEFAULT_BENEFIT = {
  早餐: "养脾胃",
  午餐: "追身高",
  下午水果加餐: "清内火",
  晚餐: "好消化",
};

const PROHIBITED_BENEFIT_TERMS = [
  "治疗", "治愈", "根治", "疗效", "去火", "降火", "长高", "增高", "促长",
  "中成药", "偏方", "凉茶", "七星茶", "保婴丹",
  "金银花", "菊花", "淡竹叶", "鸡内金", "麦芽", "谷芽", "阿胶", "蜂王浆",
  "人参", "黄芪", "党参", "鹿茸", "三七", "甘草", "薄荷", "茯苓", "肉桂",
  "丁香", "砂仁", "藿香", "莱菔子", "蒲公英", "马齿苋", "鱼腥草", "胖大海",
];

const SYSTEM_PROMPT = "你是一位熟悉婴幼儿辅食、中国家庭烹饪和中医儿科食养思路的营养顾问。严格遵守用户给出的年龄、食材安全和餐次要求。午餐必须包含适合一岁宝宝的软烂主食，并和蛋白质、蔬菜组成完整搭配。下午水果加餐保持简单：1 到 2 种应季水果洗净去皮去核切好即可，不需要蒸煮或复杂搭配。文中提到的食材只是示例，不是固定配方；注意蛋白质、主食、蔬菜、水果和做法的轮换与多样性，不要把鸡蛋、鸡肉等当成每餐必选，也不要每份早餐都放鸡蛋。中医食养只作为食材搭配和妈妈熟悉的表达方式，必须以现代婴幼儿营养要求为底线：只使用常见普通食材和少量药食同源食材，不得推荐中药材、中成药、凉茶、偏方或保健品；不得出现治疗、治愈、去火、降火、长高、增高、疗效等表述；不得因为食养标签让宝宝忌口蛋、肉、奶等生长必需食物；蜂蜜一岁以内不吃，坚果必须磨粉，红枣必须去核。";

const FIELD_REQUIREMENTS = `食养字段要求：
- benefitTags：1 个主要食养方向，最多增加 1 个次要方向，只能从「养脾胃、清内火、追身高、补铁、好消化、增食欲」中选择，格式为 {"label":"养脾胃","subtitle":"软烂好消化","type":"digestive"}。
- ingredients：字符串数组，每项写食材名称和用量，例如 ["紫薯 50 克","无糖酸奶 80 克"]，不要使用对象。
- allergens：字符串数组，例如 ["牛奶"]。
- nutritionHighlights：1 到 3 个具体营养重点，例如 ["优质蛋白","铁"]。
- benefitSummary：一句话说明这道菜为什么适合这个食养方向，不使用治疗、去火、长高、增高、疗效等表述。
- tcmPrinciple：一句话中医儿科食养思路，只使用普通食材和「山药、莲子、芡实、红枣、山楂、陈皮、黑芝麻、核桃、百合、绿豆、赤小豆、薏苡仁、枸杞」这类药食同源食材，不使用中药材、中成药、凉茶或偏方。
- 中医食养只作为食材搭配和妈妈熟悉的表达方式，现代营养要求优先，不能因为食养标签让宝宝忌口蛋、肉、奶等生长必需食物；蜂蜜一岁以内不吃，坚果必须磨粉，红枣必须去核。

严格只返回 JSON 数组，不要 Markdown，不要解释。每项字段必须包含 id、meal、name、summary、ingredients、method、texture、fingerFoodAdvice、allergens、ageAdvice、cookingMethod、imagePrompt、benefitTags、nutritionHighlights、benefitSummary、tcmPrinciple。`;

function apiConfig() {
  return {
    baseUrl: (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, ""),
    key: process.env.OPENAI_API_KEY,
    chatModel: process.env.OPENAI_CHAT_MODEL,
  };
}

function requireKey() {
  const config = apiConfig();
  if (!config.key || !config.chatModel) {
    const error = new Error("服务端尚未配置 OPENAI_API_KEY 或 OPENAI_CHAT_MODEL");
    error.status = 503;
    throw error;
  }
  return config;
}

export function normalizeMeal(meal) {
  const text = typeof meal === "string" ? meal.trim() : "";
  if (text.includes("加餐") || text.includes("水果")) return "下午水果加餐";
  if (text.includes("早餐")) return "早餐";
  if (text.includes("午餐")) return "午餐";
  if (text.includes("晚餐")) return "晚餐";
  return meal;
}

function sanitizeBenefitText(value, fallback) {
  if (typeof value !== "string" || !value.trim()) return fallback;
  const text = value.trim();
  if (PROHIBITED_BENEFIT_TERMS.some((term) => text.includes(term))) return fallback;
  return text;
}

export function normalizeBenefit(item) {
  const meal = normalizeMeal(item.meal);
  const ingredients = toStringArray(item.ingredients);
  const allergens = toStringArray(item.allergens);
  const fallbackLabel = MEAL_DEFAULT_BENEFIT[meal] || "养脾胃";
  const labels = [];
  for (const tag of Array.isArray(item.benefitTags) ? item.benefitTags : []) {
    const rawLabel = typeof tag === "string" ? tag : tag?.label;
    const label = typeof rawLabel === "string" ? rawLabel.trim() : "";
    if (BENEFIT_DIRECTIONS[label] && !labels.includes(label)) labels.push(label);
    if (labels.length === 2) break;
  }
  if (!labels.length) labels.push(fallbackLabel);
  const primary = BENEFIT_DIRECTIONS[labels[0]];
  const benefitTags = labels.map((label) => ({
    label,
    subtitle: BENEFIT_DIRECTIONS[label].subtitle,
    type: BENEFIT_DIRECTIONS[label].type,
  }));
  const rawHighlights = toStringArray(item.nutritionHighlights);
  const nutritionHighlights = rawHighlights.length
    ? [...new Set(rawHighlights)].slice(0, 3)
    : primary.highlights;
  const summaryFallback = `${ingredients.slice(0, 2).join("、") || "当季食材"}搭配，${primary.subtitle}，适合作为一岁宝宝日常食养参考。`;
  return {
    ...item,
    meal,
    ingredients,
    allergens,
    benefitTags,
    nutritionHighlights,
    benefitSummary: sanitizeBenefitText(item.benefitSummary, summaryFallback),
    tcmPrinciple: sanitizeBenefitText(item.tcmPrinciple, primary.tcmPrinciple),
  };
}

function formatTextEntry(entry) {
  if (typeof entry === "string") return entry.trim();
  if (typeof entry === "number") return String(entry);
  if (entry && typeof entry === "object") {
    const nameKey = ["name", "ingredient", "label", "food", "title", "text"].find(
      (key) => typeof entry[key] === "string" && entry[key].trim(),
    );
    if (nameKey) {
      const name = entry[nameKey].trim();
      const extraKey = ["amount", "quantity", "weight", "note", "description", "desc"].find(
        (key) => (typeof entry[key] === "string" && entry[key].trim()) || typeof entry[key] === "number",
      );
      const extra = extraKey ? String(entry[extraKey]).trim() : "";
      return extra ? `${name} ${extra}` : name;
    }
    return Object.values(entry)
      .filter((value) => typeof value === "string" || typeof value === "number")
      .map((value) => String(value).trim())
      .filter(Boolean)
      .join(" ")
      .trim();
  }
  return "";
}

function toStringArray(value) {
  const list = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[、,，;；]+/)
      : [];
  return list.map(formatTextEntry).filter((entry) => entry && entry !== "[object Object]");
}

function createMenuPrompt({ prompt, count, weather, meal, existingMenu }) {
  const total = Math.max(1, Math.min(10, Number(count) || 4));
  const mealInstruction = meal
    ? `只生成“${meal}”餐次的 ${total} 道新菜品。不要生成其他餐次。`
    : `生成早餐、午餐、下午三点水果加餐和晚餐，共 ${total} 道菜品。`;
  return `${prompt}\n\n当前环境：湖南长沙，${weather.season}，${weather.condition}，${weather.temperature ?? "未知"}℃。当季食材参考：${weather.seasonalIngredients}。\n${mealInstruction}\n已有菜单（请避免重复）：${JSON.stringify(existingMenu || [])}\n\n${FIELD_REQUIREMENTS}`;
}

function createBatchPrompt({ prompt, weather, existingNames }) {
  return `${prompt}\n\n当前环境：湖南长沙，${weather.season}，${weather.condition}，${weather.temperature ?? "未知"}℃。当季食材参考：${weather.seasonalIngredients}。\n预热批次：请生成一份完整的一日菜单，共 10 道菜，必须包含早餐 2 道、午餐 4 道、下午水果加餐 1 道、晚餐 3 道。\n同批次内菜名和主要食材不要重复；主食、蛋白质、蔬菜和做法要轮换，鸡蛋只是可选蛋白示例，不必每顿出现。午餐必须有软烂主食、肉类或鱼类、蔬菜；晚餐清淡好消化，尽量不安排肉类；下午水果加餐只安排 1 到 2 种应季水果，洗净去皮去核切好即可，不需要蒸煮或复杂搭配。\n近期已有菜名和主要食材（请避开菜名和主要食材组合，不要换汤不换药）：${JSON.stringify(existingNames || [])}\n\n${FIELD_REQUIREMENTS}`;
}

function parseMenuContent(content) {
  const text = content.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(text);
  } catch {
    const arrayStart = text.indexOf("[");
    const arrayEnd = text.lastIndexOf("]");
    if (arrayStart !== -1 && arrayEnd > arrayStart) return JSON.parse(text.slice(arrayStart, arrayEnd + 1));
    const objectStart = text.indexOf("{");
    const objectEnd = text.lastIndexOf("}");
    if (objectStart !== -1 && objectEnd > objectStart) return JSON.parse(text.slice(objectStart, objectEnd + 1));
    throw new Error("模型返回的内容不是合法 JSON");
  }
}

async function requestChat(prompt) {
  const config = requireKey();
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: config.chatModel,
      temperature: 0.8,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(150000),
  });
  if (!response.ok) throw new Error(`模型请求失败：${response.status}`);
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("模型没有返回菜单内容");
  const parsed = parseMenuContent(content);
  const menu = Array.isArray(parsed) ? parsed : parsed.menu;
  if (!Array.isArray(menu)) throw new Error("模型返回的菜单格式不正确");
  return menu.filter((item) => item && typeof item === "object").map((item) => normalizeBenefit(item));
}

export async function requestMenu(options) {
  return requestChat(createMenuPrompt(options));
}

export async function requestBatch({ prompt, weather, existingNames }) {
  return requestChat(createBatchPrompt({ prompt, weather, existingNames }));
}
