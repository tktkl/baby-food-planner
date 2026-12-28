import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const DEFAULT_PROMPT = `请为一岁宝宝设计一天的辅食菜单，包含早餐、午餐、下午三点水果加餐和晚餐。

要求：
1. 满足一岁宝宝生长发育所需，关注食材种类丰富和营养搭配。
2. 参考中国居民膳食建议、卫健委相关建议和世界卫生组织婴幼儿喂养建议。
3. 早餐简单、有营养，包含鸡蛋类食物。
4. 午餐必须包含一份主食，搭配肉类或鱼类和至少一种蔬菜，形成主食、蛋白质和蔬菜的完整搭配，并适合自主进食训练。主食优先选择软饭、粥、面条、土豆、红薯、南瓜等适合一岁宝宝的软烂食物，不能只推荐肉菜或蔬菜。
5. 晚餐清淡、好消化，尽量不安排肉类，避免积食，仍要根据需要搭配软烂主食和蔬菜。
6. 结合湖南长沙当天的天气、季节和当地当季蔬菜水果。
7. 烹饪方式尽量使用蒸、煮、炖、焖，少用煎炒。
8. 兼顾口味，让宝宝容易接受。
9. 所有食材都要处理成一岁宝宝适合的软烂程度。
10. 避免整颗坚果、过硬食物、容易噎住的食物和高盐高糖调味；蜂蜜一岁以内不吃，坚果必须磨粉，红枣必须去核。
11. 每道菜输出菜名、餐次、食材、做法、口感、自主进食建议、过敏原和适龄提示，并明确主食类食材。

食养方向要求：
1. 每道菜选择 1 个主要食养方向，最多增加 1 个次要方向。可选方向：养脾胃、清内火、追身高、补铁、好消化、增食欲。
2. “养脾胃”落实为软烂、清淡、易消化和合理主食搭配，可选山药、小米、南瓜、莲子（去芯煮烂）、少量芡实、少量红枣（去核）。
3. “清内火”落实为清淡、补水、应季蔬果和少油少盐，可选熟白萝卜、冬瓜、蒸梨、少量百合、少量绿豆煮烂；一岁宝宝仍以温热熟食为主，不能长期吃寒凉生冷。
4. “追身高”落实为蛋白质、钙、铁、锌和维生素 D 相关食物搭配，如山药、黑豆（煮烂）、黑芝麻或核桃（磨粉）、鲈鱼、鸡蛋、奶、豆腐、深色蔬菜；表述为“支持骨骼生长所需营养”，不承诺长高。
5. “补铁”优先红肉、蛋黄、少量猪肝（每周少量）、黑木耳（切碎）、少量红枣，搭配富含维生素 C 的蔬果。
6. “好消化”优先小米、山药、南瓜、熟白萝卜、少量山楂，做法软烂、蒸煮为主。
7. “增食欲”可用少量山楂、陈皮，以及番茄、南瓜、玉米、红枣（少量），通过颜色和天然味道增加食欲。
8. 中医儿科食养只作为食材搭配和妈妈熟悉的表达方式，现代营养要求优先，不能因为食养标签让宝宝忌口蛋、肉、奶等生长必需食物。
9. 只使用普通食材和少量药食同源食材，可用名单：山药、莲子、芡实、红枣、山楂、陈皮、黑芝麻、核桃、百合、绿豆、赤小豆、薏苡仁、枸杞。不得推荐中药材、中成药、凉茶、偏方或保健品。
10. 每道菜必须输出 benefitTags（1 个主要方向，最多 1 个次要方向）、nutritionHighlights（1 到 3 个营养重点）、benefitSummary（一句具体说明）、tcmPrinciple（一句中医儿科食养思路）。
11. 不使用治疗、治愈、去火、降火、长高、增高、疗效等表述。`;

const LEGACY_PROMPT_WITH_LUNCH_STAPLE = `请为一岁宝宝设计一天的辅食菜单，包含早餐、午餐、下午三点水果加餐和晚餐。

要求：
1. 满足一岁宝宝生长发育所需，关注食材种类丰富和营养搭配。
2. 参考中国居民膳食建议、卫健委相关建议和世界卫生组织婴幼儿喂养建议。
3. 早餐简单、有营养，包含鸡蛋类食物。
4. 午餐必须包含一份主食，搭配肉类或鱼类和至少一种蔬菜，形成主食、蛋白质和蔬菜的完整搭配，并适合自主进食训练。主食优先选择软饭、粥、面条、土豆、红薯、南瓜等适合一岁宝宝的软烂食物，不能只推荐肉菜或蔬菜。
5. 晚餐清淡、好消化，尽量不安排肉类，避免积食，仍要根据需要搭配软烂主食和蔬菜。
6. 结合湖南长沙当天的天气、季节和当地当季蔬菜水果。
7. 烹饪方式尽量使用蒸、煮、炖、焖，少用煎炒。
8. 兼顾口味，让宝宝容易接受。
9. 所有食材都要处理成一岁宝宝适合的软烂程度。
10. 避免整颗坚果、过硬食物、容易噎住的食物和高盐高糖调味。
11. 每道菜输出菜名、餐次、食材、做法、口感、自主进食建议、过敏原和适龄提示，并明确主食类食材。`;

const MEALS = ["早餐", "午餐", "下午水果加餐", "晚餐"];
const COUNTS = [4, 6, 8, 10];
const STORAGE = {
  prompt: "baby-food-prompt",
  menu: "baby-food-current-menu",
  favorites: "baby-food-favorites",
  tab: "baby-food-active-tab",
};

const BENEFIT_META = {
  养脾胃: { type: "digestive", subtitle: "软烂好消化", tcmPrinciple: "用山药、小米、南瓜等温和食材，做到软烂、清淡、好消化。", highlights: ["温和易消化", "软烂主食"] },
  清内火: { type: "cooling", subtitle: "清淡补水", tcmPrinciple: "用熟白萝卜、冬瓜、蒸梨等清淡食材，搭配应季蔬果，少油少盐。", highlights: ["清淡补水", "应季蔬果"] },
  追身高: { type: "growth", subtitle: "骨骼生长营养", tcmPrinciple: "用山药、黑豆、黑芝麻、鱼蛋奶等食材，搭配蛋白质和矿物质。", highlights: ["优质蛋白", "钙", "铁"] },
  补铁: { type: "iron", subtitle: "铁和优质蛋白", tcmPrinciple: "用红肉、蛋黄、少量猪肝搭配富含维生素 C 的蔬菜水果。", highlights: ["铁", "优质蛋白"] },
  好消化: { type: "easy", subtitle: "软嫩易入口", tcmPrinciple: "用小米、山药、南瓜等软烂食材，蒸煮为主，吃起来更舒服。", highlights: ["软烂", "蒸煮"] },
  增食欲: { type: "appetite", subtitle: "色香味更丰富", tcmPrinciple: "用番茄、南瓜、少量山楂等天然食材，通过颜色和口感增加食欲。", highlights: ["天然味道", "色彩丰富"] },
};

const MEAL_DEFAULT_BENEFIT = {
  早餐: "养脾胃",
  午餐: "追身高",
  下午水果加餐: "清内火",
  晚餐: "好消化",
};

function normalizeMealName(meal) {
  const text = typeof meal === "string" ? meal.trim() : "";
  if (text.includes("加餐") || text.includes("水果")) return "下午水果加餐";
  if (text.includes("早餐")) return "早餐";
  if (text.includes("午餐")) return "午餐";
  if (text.includes("晚餐")) return "晚餐";
  return meal;
}

function normalizeFoodItem(item) {
  const meal = normalizeMealName(item.meal);
  const fallbackLabel = MEAL_DEFAULT_BENEFIT[meal] || "养脾胃";
  const labels = [];
  for (const tag of Array.isArray(item.benefitTags) ? item.benefitTags : []) {
    const rawLabel = typeof tag === "string" ? tag : tag?.label;
    const label = typeof rawLabel === "string" ? rawLabel.trim() : "";
    if (BENEFIT_META[label] && !labels.includes(label)) labels.push(label);
    if (labels.length === 2) break;
  }
  if (!labels.length) labels.push(fallbackLabel);
  const primary = BENEFIT_META[labels[0]];
  const rawHighlights = Array.isArray(item.nutritionHighlights)
    ? item.nutritionHighlights
      .filter((entry) => typeof entry === "string" && entry.trim())
      .map((entry) => entry.trim())
    : [];
  return {
    ...item,
    meal,
    benefitTags: labels.map((label) => ({
      label,
      subtitle: BENEFIT_META[label].subtitle,
      type: BENEFIT_META[label].type,
    })),
    nutritionHighlights: rawHighlights.length
      ? [...new Set(rawHighlights)].slice(0, 3)
      : primary.highlights,
    benefitSummary: item.benefitSummary || `${primary.subtitle}，适合作为一岁宝宝日常食养参考。`,
    tcmPrinciple: item.tcmPrinciple || primary.tcmPrinciple,
  };
}

function getInitialPrompt() {
  const savedPrompt = localStorage.getItem(STORAGE.prompt);
  if (!savedPrompt) return DEFAULT_PROMPT;
  const legacyLunchRule = "午餐营养均衡，包含肉类或鱼类，并适合自主进食训练";
  if (savedPrompt.includes(legacyLunchRule) && !savedPrompt.includes("午餐必须包含一份主食")) return DEFAULT_PROMPT;
  if (savedPrompt.trim() === LEGACY_PROMPT_WITH_LUNCH_STAPLE.trim()) return DEFAULT_PROMPT;
  return savedPrompt;
}

const sampleMenu = [
  {
    id: "breakfast-pumpkin-egg",
    meal: "早餐",
    name: "南瓜蒸蛋",
    summary: "软嫩香甜，早餐吃起来很舒服",
    ingredients: ["鸡蛋", "南瓜"],
    method: "南瓜蒸软后压泥，和蛋液及温水混合，隔水蒸熟。",
    texture: "软嫩",
    fingerFoodAdvice: "蒸好后切成小块，方便宝宝用勺子或手抓取。",
    allergens: ["鸡蛋"],
    ageAdvice: "确认宝宝已经分别尝试过鸡蛋和南瓜。",
    cookingMethod: "蒸",
    imagePrompt: "一岁宝宝辅食南瓜蒸蛋，真实食物摄影，浅色餐盘，温暖自然光",
    benefitTags: [{ label: "养脾胃", subtitle: "软烂好消化", type: "digestive" }],
    nutritionHighlights: ["优质蛋白", "β-胡萝卜素"],
    benefitSummary: "南瓜和鸡蛋口感软嫩，清淡好消化，适合作为早餐。",
    tcmPrinciple: "南瓜性温味甘，搭配鸡蛋做成蒸蛋，软烂好消化。",
    imageUrl: null,
  },
  {
    id: "lunch-chicken-balls",
    meal: "午餐",
    name: "南瓜鸡肉小丸子",
    summary: "软嫩易抓握，适合自主进食练习",
    ingredients: ["鸡胸肉", "南瓜", "西兰花"],
    method: "鸡肉剁碎后与南瓜泥混合，做成小丸子，和西兰花一起蒸熟。",
    texture: "软嫩",
    fingerFoodAdvice: "做成宝宝手指可抓握的大小，确认中心完全熟透。",
    allergens: [],
    ageAdvice: "鸡肉和西兰花都需要切碎或蒸到足够软。",
    cookingMethod: "蒸",
    imagePrompt: "适合一岁宝宝的南瓜鸡肉小丸子，真实食物摄影，明亮自然光",
    benefitTags: [
      { label: "追身高", subtitle: "骨骼生长营养", type: "growth" },
      { label: "补铁", subtitle: "铁和优质蛋白", type: "iron" },
    ],
    nutritionHighlights: ["优质蛋白", "铁", "锌"],
    benefitSummary: "鸡肉提供优质蛋白和铁、锌，南瓜增加甜味和胡萝卜素，适合作为午餐。",
    tcmPrinciple: "鸡肉搭配南瓜做成软丸子，帮助补充生长所需营养。",
    imageUrl: null,
  },
  {
    id: "snack-banana-pear",
    meal: "下午水果加餐",
    name: "香蕉蒸梨泥",
    summary: "细腻香甜，帮助补充当季水果",
    ingredients: ["香蕉", "梨"],
    method: "梨蒸软后压成泥，加入熟透香蕉一起搅拌。",
    texture: "细腻",
    fingerFoodAdvice: "也可以把软梨切成粗条，让宝宝练习抓握。",
    allergens: [],
    ageAdvice: "水果去皮去核，观察宝宝是否有过敏反应。",
    cookingMethod: "蒸",
    imagePrompt: "一岁宝宝水果加餐香蕉蒸梨泥，真实食物摄影，柔和奶油色背景",
    benefitTags: [{ label: "清内火", subtitle: "清淡补水", type: "cooling" }],
    nutritionHighlights: ["补水", "膳食纤维"],
    benefitSummary: "蒸梨和香蕉含水量高，口感细腻，适合作为下午水果加餐。",
    tcmPrinciple: "梨蒸熟后清润补水，搭配香蕉口感软甜，适合干燥时作为加餐。",
    imageUrl: null,
  },
  {
    id: "dinner-broccoli-noodles",
    meal: "晚餐",
    name: "西兰花山药软面",
    summary: "清淡软糯，晚上吃好消化",
    ingredients: ["西兰花", "山药", "宝宝面条"],
    method: "山药煮软压泥，西兰花切碎煮熟，加入面条煮到软烂。",
    texture: "软糯",
    fingerFoodAdvice: "面条剪短，西兰花切成很小的软碎粒。",
    allergens: ["小麦"],
    ageAdvice: "面条煮到容易用舌头压碎的程度。",
    cookingMethod: "煮",
    imagePrompt: "一岁宝宝晚餐西兰花山药软面，真实食物摄影，温暖家庭餐桌光线",
    benefitTags: [
      { label: "好消化", subtitle: "软嫩易入口", type: "easy" },
      { label: "养脾胃", subtitle: "软烂好消化", type: "digestive" },
    ],
    nutritionHighlights: ["软烂主食", "膳食纤维"],
    benefitSummary: "山药和面条煮到软烂，西兰花切碎，晚上吃清淡好消化。",
    tcmPrinciple: "山药搭配软面和西兰花，做法清淡，适合晚餐。",
    imageUrl: null,
  },
];

function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function App() {
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem(STORAGE.tab) || "recommend");
  const [prompt, setPrompt] = useState(getInitialPrompt);
  const [menu, setMenu] = useState(() => {
    const stored = readStorage(STORAGE.menu, sampleMenu);
    return (Array.isArray(stored) ? stored : sampleMenu).map(normalizeFoodItem);
  });
  const [favorites, setFavorites] = useState(() => {
    const stored = readStorage(STORAGE.favorites, []);
    return (Array.isArray(stored) ? stored : []).map(normalizeFoodItem);
  });
  const [count, setCount] = useState(8);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMeal, setLoadingMeal] = useState("");
  const [notice, setNotice] = useState("");
  const [promptOpen, setPromptOpen] = useState(false);
  const [draftPrompt, setDraftPrompt] = useState(prompt);
  const [selectedMeal, setSelectedMeal] = useState("全部");
  const [selectingFavorites, setSelectingFavorites] = useState(false);
  const [selectedFavoriteIds, setSelectedFavoriteIds] = useState([]);

  useEffect(() => {
    saveStorage(STORAGE.menu, menu);
  }, [menu]);

  useEffect(() => {
    saveStorage(STORAGE.favorites, favorites);
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem(STORAGE.tab, activeTab);
  }, [activeTab]);

  useEffect(() => {
    fetch("/api/weather")
      .then((response) => response.json())
      .then(setWeather)
      .catch(() => setWeather({ city: "长沙", condition: "今天也要好好吃饭", season: "当季" }));
  }, []);

  const favoriteIds = useMemo(() => new Set(favorites.map((item) => item.id)), [favorites]);
  const visibleItems = activeTab === "favorite" ? favorites : menu;
  const filteredItems = selectedMeal === "全部" ? visibleItems : visibleItems.filter((item) => item.meal === selectedMeal);

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3200);
  }

  async function copyDishName(name) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(name);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = name;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        textarea.remove();
      }
      showNotice(`已复制菜名：${name}`);
    } catch {
      showNotice("复制失败，请长按菜名手动复制");
    }
  }

  function toggleFavorite(item) {
    setFavorites((current) => {
      if (current.some((favorite) => favorite.id === item.id)) {
        showNotice("已取消收藏");
        return current.filter((favorite) => favorite.id !== item.id);
      }
      showNotice("已收藏这道菜");
      return [...current, item];
    });
  }

  function toggleFavoriteSelection(item) {
    setSelectedFavoriteIds((current) => current.includes(item.id)
      ? current.filter((id) => id !== item.id)
      : [...current, item.id]);
  }

  function clearFavoriteSelection() {
    setSelectingFavorites(false);
    setSelectedFavoriteIds([]);
  }

  function removeSelectedFavorites() {
    if (!selectedFavoriteIds.length) return;
    setFavorites((current) => current.filter((item) => !selectedFavoriteIds.includes(item.id)));
    showNotice(`已取消收藏 ${selectedFavoriteIds.length} 道菜`);
    clearFavoriteSelection();
  }

  function selectAllFavorites() {
    setSelectedFavoriteIds(favorites.map((item) => item.id));
  }

  async function generateMenu(meal = "", requestedCount = count) {
    setLoading(meal ? false : true);
    setLoadingMeal(meal);
    try {
      const endpoint = meal ? "/api/menu/refresh" : "/api/menu/generate";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          count: meal ? Math.max(1, Math.round(requestedCount / 4)) : requestedCount,
          prompt,
          weather,
          meal: meal || undefined,
          existingMenu: menu,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "生成失败");
      const nextItems = result.menu.map(normalizeFoodItem);
      const nextMenu = meal ? [...menu.filter((item) => item.meal !== meal), ...nextItems] : nextItems;
      setMenu(nextMenu);
      generateImages(nextItems);
      showNotice(meal ? `${meal}已换一批` : "今天的菜单准备好了");
    } catch (error) {
      showNotice(error.message || "暂时生成失败，请稍后重试");
    } finally {
      setLoading(false);
      setLoadingMeal("");
    }
  }

  async function generateImages(items) {
    await Promise.allSettled(items.map(async (item) => {
      if (!item.imagePrompt) return;
      const response = await fetch("/api/images/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imagePrompt: item.imagePrompt }),
      });
      if (!response.ok) return;
      const result = await response.json();
      if (!result.imageUrl) return;
      setMenu((current) => current.map((currentItem) => currentItem.id === item.id ? { ...currentItem, imageUrl: result.imageUrl } : currentItem));
      setFavorites((current) => current.map((favorite) => favorite.id === item.id ? { ...favorite, imageUrl: result.imageUrl } : favorite));
    }));
  }

  function savePrompt() {
    setPrompt(draftPrompt);
    localStorage.setItem(STORAGE.prompt, draftPrompt);
    setPromptOpen(false);
    showNotice("提示词已保存");
  }

  return (
    <div className="app-shell">
      <main className="page-content">
        <header className="top-header">
          <div>
            <p className="eyebrow">今天也要好好吃饭 <span>✦</span></p>
            <h1>小桂圆的辅食</h1>
          </div>
          <div className="mascot" aria-label="小桂圆">🍙</div>
        </header>

        <section className="weather-card">
          <div className="weather-icon">☁️</div>
          <div>
            <strong>{weather?.city || "长沙"} · {weather?.condition || "正在看天气"}</strong>
            <span>{weather?.temperature != null ? `${weather.temperature}℃ · ` : ""}{weather?.season || "当季食材"}推荐</span>
          </div>
          <span className="weather-leaf">🌿</span>
        </section>

        <section className="welcome-card">
          <div>
            <span className="welcome-label">今日小贴士</span>
            <h2>一口一口，吃出好身体</h2>
            <p>蒸煮为主，软软的更适合宝宝。</p>
          </div>
          <div className="welcome-art">🥕</div>
        </section>

        {activeTab === "recommend" && (
          <section className="toolbar" aria-label="菜单操作">
            <label className="count-picker">
              <span>今天想看</span>
              <select value={count} onChange={(event) => {
                const nextCount = Number(event.target.value);
                setCount(nextCount);
                generateMenu("", nextCount);
              }} disabled={loading}>
                {COUNTS.map((value) => <option key={value} value={value}>{value} 道菜</option>)}
              </select>
            </label>
            <button className="soft-button" onClick={() => generateMenu()} disabled={loading}>
              <span className={loading ? "spin" : ""}>&#8635;</span> {loading ? "准备中" : "换一批"}
            </button>
            <button className="prompt-button" onClick={() => { setDraftPrompt(prompt); setPromptOpen(true); }} aria-label="编辑提示词">&#9998;</button>
          </section>
        )}

        {activeTab === "favorite" && favorites.length > 0 && (
          <div className="favorite-toolbar">
            {!selectingFavorites ? (
              <button onClick={() => setSelectingFavorites(true)}>批量管理</button>
            ) : (
              <>
                <button onClick={selectedFavoriteIds.length === favorites.length ? () => setSelectedFavoriteIds([]) : selectAllFavorites}>
                  {selectedFavoriteIds.length === favorites.length ? "取消全选" : "全选"}
                </button>
                <span>已选 {selectedFavoriteIds.length} 道</span>
                <button className="cancel-select" onClick={clearFavoriteSelection}>完成</button>
              </>
            )}
          </div>
        )}

        <div className="meal-filter" role="tablist" aria-label="按餐次筛选">
          {["全部", ...MEALS].map((meal) => (
            <button key={meal} className={selectedMeal === meal ? "active" : ""} onClick={() => setSelectedMeal(meal)}>{meal}</button>
          ))}
        </div>

        {activeTab === "favorite" && favorites.length === 0 ? (
          <section className="empty-state">
            <div>⭐</div>
            <h2>还没有收藏的菜</h2>
            <p>看到喜欢的菜，点一下卡片底部的小星星吧。</p>
            <button className="primary-button" onClick={() => setActiveTab("recommend")}>去逛逛推荐</button>
          </section>
        ) : (
          <section className="menu-list">
            {(activeTab === "recommend" ? MEALS : [selectedMeal === "全部" ? "收藏的菜" : selectedMeal]).map((meal) => {
              const items = activeTab === "recommend" ? filteredItems.filter((item) => item.meal === meal) : filteredItems;
              if (!items.length) return null;
              return (
                <div className="meal-section" key={meal}>
                  <div className="meal-heading">
                    <div><span className="meal-dot">{meal === "早餐" ? "☀️" : meal === "午餐" ? "🍱" : meal === "下午水果加餐" ? "🍓" : "🌙"}</span><h2>{meal}</h2></div>
                    {activeTab === "recommend" && <button onClick={() => generateMenu(meal)} disabled={loadingMeal === meal}>{loadingMeal === meal ? "准备中" : "换一批"} ↻</button>}
                  </div>
                  <div className="cards">
                    {items.map((item) => <FoodCard key={item.id} item={item} favorite={favoriteIds.has(item.id)} onToggleFavorite={toggleFavorite} onCopyName={copyDishName} selecting={selectingFavorites} selected={selectedFavoriteIds.includes(item.id)} onToggleSelection={toggleFavoriteSelection} />)}
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>

      <nav className="bottom-nav" aria-label="底部导航">
        <button className={activeTab === "recommend" ? "active" : ""} onClick={() => { setActiveTab("recommend"); setSelectedMeal("全部"); clearFavoriteSelection(); }}><span>⌂</span>推荐</button>
        <button className={activeTab === "favorite" ? "active" : ""} onClick={() => { setActiveTab("favorite"); setSelectedMeal("全部"); }}><span>★</span>收藏{favorites.length > 0 && <b>{favorites.length}</b>}</button>
      </nav>

      {activeTab === "favorite" && selectingFavorites && selectedFavoriteIds.length > 0 && (
        <button className="batch-remove-button" onClick={removeSelectedFavorites}>取消收藏（{selectedFavoriteIds.length}）</button>
      )}

      {promptOpen && <div className="modal-backdrop" onClick={() => setPromptOpen(false)}>
        <section className="prompt-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
          <div className="modal-title"><div><span className="eyebrow">让菜单更懂你</span><h2>编辑提示词</h2></div><button onClick={() => setPromptOpen(false)}>×</button></div>
          <textarea value={draftPrompt} onChange={(event) => setDraftPrompt(event.target.value)} />
          <div className="modal-actions"><button className="text-button" onClick={() => setDraftPrompt(DEFAULT_PROMPT)}>恢复默认</button><button className="primary-button" onClick={savePrompt}>保存提示词</button></div>
        </section>
      </div>}

      {notice && <div className="notice">{notice}</div>}
    </div>
  );
}

function FoodCard({ item, favorite, onToggleFavorite, onCopyName, selecting, selected, onToggleSelection }) {
  return <article className="food-card">
    <div className="food-image">
      {item.imageUrl ? <img src={item.imageUrl} alt={item.name} /> : <div className="placeholder-art">{item.meal === "下午水果加餐" ? "🍐" : item.meal === "早餐" ? "🍳" : item.meal === "午餐" ? "🥦" : "🍜"}</div>}
      <span className="method-tag">{item.cookingMethod}</span>
    </div>
    <div className="food-copy">
      <div className="food-title-row">
        <h3>{item.name}</h3>
        <button className="copy-name-button" onClick={() => onCopyName(item.name)} aria-label={`复制菜名 ${item.name}`}>📋 复制</button>
      </div>
      <p>{item.summary}</p>
      <div className="benefit-box">
        <div className="benefit-head">
          <span className="benefit-label">食养方向</span>
          <div className="benefit-tags">
            {item.benefitTags.map((tag, index) => <span className={`benefit-tag ${index === 0 ? "primary" : "secondary"}`} key={tag.label}><strong>{tag.label}</strong><small>{tag.subtitle}</small></span>)}
          </div>
        </div>
        <p className="nutrition-line"><span className="benefit-label">营养重点</span>{item.nutritionHighlights.join(" · ")}</p>
      </div>
      <div className="ingredient-list">{(item.ingredients || []).slice(0, 3).map((ingredient) => <span key={ingredient}>{ingredient}</span>)}</div>
    </div>
    <div className="food-footer"><span>适合一岁宝宝 · {item.texture}</span>{selecting ? <button className={`favorite-button selection-button ${selected ? "selected" : ""}`} onClick={() => onToggleSelection(item)} aria-label={selected ? "取消选择" : "选择菜品"}>{selected ? "✓" : "○"}</button> : <button className={`favorite-button ${favorite ? "favorite" : ""}`} onClick={() => onToggleFavorite(item)} aria-label={favorite ? "取消收藏" : "收藏菜品"}>{favorite ? "★" : "☆"}</button>}</div>
    <details><summary>查看做法和提示</summary><div className="food-details"><p><strong>做法</strong>{item.method}</p><p><strong>食养说明</strong>{item.benefitSummary}</p><p><strong>中医食养思路</strong>{item.tcmPrinciple}</p><p><strong>自主进食</strong>{item.fingerFoodAdvice}</p><p><strong>过敏原</strong>{(item.allergens || []).join("、") || "暂无"}</p><p><strong>小提醒</strong>{item.ageAdvice}</p></div></details>
  </article>;
}

createRoot(document.getElementById("root")).render(<App />);
