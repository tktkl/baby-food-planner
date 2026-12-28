export function getSeason(date) {
  const month = date.getMonth() + 1;
  if ([3, 4, 5].includes(month)) return "春季";
  if ([6, 7, 8].includes(month)) return "夏季";
  if ([9, 10, 11].includes(month)) return "秋季";
  return "冬季";
}

export function getSeasonalIngredients(date) {
  const season = getSeason(date);
  return {
    春季: "菠菜、莴笋、豌豆、草莓、枇杷",
    夏季: "冬瓜、南瓜、玉米、桃子、西瓜",
    秋季: "莲藕、山药、胡萝卜、梨、柚子",
    冬季: "白菜、萝卜、芋头、橙子、苹果",
  }[season];
}

export function getDefaultWeather() {
  return {
    city: "长沙",
    temperature: null,
    condition: "天气信息暂不可用",
    season: getSeason(new Date()),
    seasonalIngredients: getSeasonalIngredients(new Date()),
  };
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

export async function getWeather() {
  const fallback = getDefaultWeather();
  try {
    const response = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=28.2282&longitude=112.9388&current=temperature_2m,weather_code&timezone=Asia%2FShanghai",
      { signal: AbortSignal.timeout(7000) },
    );
    if (!response.ok) throw new Error("weather request failed");
    const data = await response.json();
    return {
      ...fallback,
      temperature: Math.round(data.current?.temperature_2m ?? 0),
      condition: weatherLabel(data.current?.weather_code),
    };
  } catch {
    return fallback;
  }
}
