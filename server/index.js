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

function createPrompt({ prompt, count, weather, meal, existingMenu }) {
  const mealInstruction = meal
    ? `只生成“${meal}”餐次的 ${count} 道新菜品。不要生成其他餐次。`
    : `生成早餐、午餐、下午三点水果加餐和晚餐，共 ${count} 道菜品。`;
  return `${prompt}\n\n当前环境：湖南长沙，${weather.season}，${weather.condition}，${weather.temperature ?? "未知"}℃。当季食材参考：${weather.seasonalIngredients}。\n${mealInstruction}\n已有菜单（请避免重复）：${JSON.stringify(existingMenu || [])}\n\n严格只返回 JSON 数组，不要 Markdown，不要解释。每项字段必须包含 id、meal、name、summary、ingredients、method、texture、fingerFoodAdvice、allergens、ageAdvice、cookingMethod、imagePrompt。`;
}

function normalizeMeal(meal) {
  if (["下午加餐", "水果加餐", "下午水果", "下午水果加餐"].includes(meal)) return "下午水果加餐";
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
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "你是一位熟悉婴幼儿辅食和中国家庭烹饪的营养顾问。严格遵守用户给出的年龄、食材安全和餐次要求。午餐必须包含适合一岁宝宝的软烂主食，并和蛋白质、蔬菜组成完整搭配。",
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
  return menu.map((item) => ({ ...item, meal: normalizeMeal(item.meal) }));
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
