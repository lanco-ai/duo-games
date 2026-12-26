export const animals = {
  棕熊: "brown-bear",
  大熊猫: "giant-panda",
  赤狐: "red-fox",
  考拉: "koala",
  白兔: "rabbit",
  企鹅: "penguin",
  金刚鹦鹉: "macaw",
  金鱼: "clownfish",
  老虎: "tiger",
  长颈鹿: "giraffe",
  大象: "elephant",
  斑马: "zebra",
  青蛙: "frog",
  瓢虫: "ladybug",
  蝴蝶: "butterfly",
  蜜蜂: "honeybee",
  火烈鸟: "flamingo",
  雄狮: "lion",
  松鼠: "squirrel",
  狐獴: "meerkat",
};
export const landscapes = {
  "中国·长城": "great-wall-of-china",
  "日本·富士山": "mount-fuji",
  "意大利·威尼斯": "venice-canal",
  "奥地利·哈尔施塔特": "hallstatt",
  "希腊·圣托里尼": "santorini",
  "意大利·布莱埃斯湖": "lago-di-braies",
};

export function isLandscape(image: string) {
  return Object.values(landscapes).some((slug) => image === "scene:" + slug);
}
