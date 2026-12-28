import express from "express";
import { loadEnvFile } from "node:process";

try {
  loadEnvFile();
} catch {
  // 本地没有 .env 时继续使用系统环境变量。
}

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(express.json({ limit: "1mb" }));

const defaultWeather = {
  city: "长沙",
  temperature: null,
  condition: "天气信息暂不可用",
  season: getSeason(new Date()),
  seasonalIngredients: getSeasonalIngredients(new Date()),
};

function getSeason(date) {
  const month = date.getMonth() + 1;
  if ([3, 4, 5].includes(month)) return "春季";
  if ([6, 7, 8].includes(month)) return "夏季";
  if ([9, 10, 11].includes(month)) return "秋季";
  return "冬季";
}

function getSeasonalIngredients(date) {
  const season = getSeason(date);
  return {
    春季: "菠菜、莴笋、豌豆、草莓、枇杷",
    夏季: "冬瓜、南瓜、玉米、桃子、西瓜",
    秋季: "莲藕、山药、胡萝卜、梨、柚子",
    冬季: "白菜、萝卜、芋头、橙子、苹果",
  }[season];
}

function apiConfig() {
  return {
    baseUrl: (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, ""),
    key: process.env.OPENAI_API_KEY,
    chatModel: process.env.OPENAI_CHAT_MODEL,
    imageModel: process.env.OPENAI_IMAGE_MODEL,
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

async function getWeather() {
  try {
    const response = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=28.2282&longitude=112.9388&current=temperature_2m,weather_code&timezone=Asia%2FShanghai",
      { signal: AbortSignal.timeout(7000) },
    );
    if (!response.ok) throw new Error("weather request failed");
    const data = await response.json();
    return {
      ...defaultWeather,
      temperature: Math.round(data.current?.temperature_2m ?? 0),
      condition: weatherLabel(data.current?.weather_code),
    };
  } catch {
    return defaultWeather;
  }
}

function weatherLabel(code) {
  if (code === 0) return "晴";
  if ([1, 2].includes(code)) return "晴间多云";
  if (code === 3) return "阴天";
  if ([45, 48].includes(code)) return "雾";
  if ([51, 53, 55, 56, 57].includes(code)) return "毛毛雨";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "小雨";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "降雪";
  if ([95, 96, 99].includes(code)) return "雷雨";
  return "多云";
}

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

function sanitizeBenefitText(value, fallback) {
  if (typeof value !== "string" || !value.trim()) return fallback;
  const text = value.trim();
  if (PROHIBITED_BENEFIT_TERMS.some((term) => text.includes(term))) return fallback;
  return text;
}

function normalizeBenefit(item) {
  const fallbackLabel = MEAL_DEFAULT_BENEFIT[item.meal] || "养脾胃";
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
  const rawHighlights = Array.isArray(item.nutritionHighlights)
    ? item.nutritionHighlights
      .filter((entry) => typeof entry === "string" && entry.trim())
      .map((entry) => entry.trim())
    : [];
  const nutritionHighlights = rawHighlights.length
    ? [...new Set(rawHighlights)].slice(0, 3)
    : primary.highlights;
  const summaryFallback = `${(item.ingredients || []).slice(0, 2).join("、") || "当季食材"}搭配，${primary.subtitle}，适合作为一岁宝宝日常食养参考。`;
  return {
    ...item,
    benefitTags,
    nutritionHighlights,
    benefitSummary: sanitizeBenefitText(item.benefitSummary, summaryFallback),
    tcmPrinciple: sanitizeBenefitText(item.tcmPrinciple, primary.tcmPrinciple),
  };
}

function createPrompt({ prompt, count, weather, meal, existingMenu }) {
  const mealInstruction = meal
    ? `只生成“${meal}”餐次的 ${count} 道新菜品。不要生成其他餐次。`
    : `生成早餐、午餐、下午三点水果加餐和晚餐，共 ${count} 道菜品。`;
  return `${prompt}\n\n当前环境：湖南长沙，${weather.season}，${weather.condition}，${weather.temperature ?? "未知"}℃。当季食材参考：${weather.seasonalIngredients}。\n${mealInstruction}\n已有菜单（请避免重复）：${JSON.stringify(existingMenu || [])}\n\n食养字段要求：\n- benefitTags：1 个主要食养方向，最多增加 1 个次要方向，只能从「养脾胃、清内火、追身高、补铁、好消化、增食欲」中选择，格式为 {"label":"养脾胃","subtitle":"软烂好消化","type":"digestive"}。\n- nutritionHighlights：1 到 3 个具体营养重点，例如 ["优质蛋白","铁"]。\n- benefitSummary：一句话说明这道菜为什么适合这个食养方向，不使用治疗、去火、长高、增高、疗效等表述。\n- tcmPrinciple：一句话中医儿科食养思路，只使用普通食材和「山药、莲子、芡实、红枣、山楂、陈皮、黑芝麻、核桃、百合、绿豆、赤小豆、薏苡仁、枸杞」这类药食同源食材，不使用中药材、中成药、凉茶或偏方。\n- 中医食养只作为食材搭配和妈妈熟悉的表达方式，现代营养要求优先，不能因为食养标签让宝宝忌口蛋、肉、奶等生长必需食物；蜂蜜一岁以内不吃，坚果必须磨粉，红枣必须去核。\n\n严格只返回 JSON 数组，不要 Markdown，不要解释。每项字段必须包含 id、meal、name、summary、ingredients、method、texture、fingerFoodAdvice、allergens、ageAdvice、cookingMethod、imagePrompt、benefitTags、nutritionHighlights、benefitSummary、tcmPrinciple。`;
}

function normalizeMeal(meal) {
  const text = typeof meal === "string" ? meal.trim() : "";
  if (text.includes("加餐") || text.includes("水果")) return "下午水果加餐";
  if (text.includes("早餐")) return "早餐";
  if (text.includes("午餐")) return "午餐";
  if (text.includes("晚餐")) return "晚餐";
  return meal;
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
        {
          role: "system",
          content: "你是一位熟悉婴幼儿辅食、中国家庭烹饪和中医儿科食养思路的营养顾问。严格遵守用户给出的年龄、食材安全和餐次要求。午餐必须包含适合一岁宝宝的软烂主食，并和蛋白质、蔬菜组成完整搭配。中医食养只作为食材搭配和妈妈熟悉的表达方式，必须以现代婴幼儿营养要求为底线：只使用常见普通食材和少量药食同源食材，不得推荐中药材、中成药、凉茶、偏方或保健品；不得出现治疗、治愈、去火、降火、长高、增高、疗效等表述；不得因为食养标签让宝宝忌口蛋、肉、奶等生长必需食物；蜂蜜一岁以内不吃，坚果必须磨粉，红枣必须去核。",
        },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) throw new Error(`模型请求失败：${response.status}`);
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("模型没有返回菜单内容");
  const parsed = JSON.parse(content);
  const menu = Array.isArray(parsed) ? parsed : parsed.menu;
  if (!Array.isArray(menu)) throw new Error("模型返回的菜单格式不正确");
  return menu.map((item) => normalizeBenefit({ ...item, meal: normalizeMeal(item.meal) }));
}

app.get("/api/health", (_request, response) => response.json({ ok: true }));

app.get("/api/weather", async (_request, response) => {
  response.json(await getWeather());
});

app.post("/api/menu/generate", async (request, response) => {
  try {
    const weather = request.body.weather || (await getWeather());
    const menu = await requestChat(createPrompt({
      prompt: request.body.prompt,
      count: request.body.count,
      weather,
      existingMenu: request.body.existingMenu,
    }));
    response.json({ menu });
  } catch (error) {
    response.status(error.status || 502).json({ error: error.message || "菜单生成失败" });
  }
});

app.post("/api/menu/refresh", async (request, response) => {
  try {
    const weather = request.body.weather || (await getWeather());
    const menu = await requestChat(createPrompt({
      prompt: request.body.prompt,
      count: request.body.count,
      weather,
      meal: request.body.meal,
      existingMenu: request.body.existingMenu,
    }));
    response.json({ menu });
  } catch (error) {
    response.status(error.status || 502).json({ error: error.message || "餐次刷新失败" });
  }
});

app.post("/api/images/generate", async (request, response) => {
  try {
    const config = requireKey();
    if (!config.imageModel) throw new Error("服务端尚未配置 OPENAI_IMAGE_MODEL");
    const result = await fetch(`${config.baseUrl}/images/generations`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.imageModel,
        prompt: `${request.body.imagePrompt}。适合手机菜谱卡片，干净明亮，真实食物摄影，不出现人物、文字和餐具上的品牌。`,
        size: "1024x1024",
        response_format: "url",
      }),
      signal: AbortSignal.timeout(120000),
    });
    if (!result.ok) throw new Error(`图片生成失败：${result.status}`);
    const data = await result.json();
    response.json({ imageUrl: data.data?.[0]?.url || null });
  } catch (error) {
    response.status(error.status || 502).json({ error: error.message || "图片生成失败" });
  }
});

app.listen(port, () => {
  console.log(`Baby food planner API listening on http://localhost:${port}`);
});
