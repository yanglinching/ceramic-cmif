window.CERAMIC_DATA = (() => {
  const dimensions = [
    {
      id: "texture",
      number: "01",
      name: "肌理",
      en: "SURFACE TEXTURE",
      color: "#3472c9",
      pale: "#e5f0ff",
      question: "表面留下了怎样的触感线索？",
      subtitle: "颗粒、压痕与厚薄，先被手读到",
      copy: "粗陶颗粒、手作压痕、釉面起伏与胎体厚薄，让表面不只被看见，也被触觉先行感知；圆润边缘让这种亲近更自然。",
      feeling: "可触 · 温润 · 手作 · 亲近",
      boundary: "肌理不等于粗糙或土气，重点是表面起伏、触觉反馈与制作痕迹。",
      keywords: ["颗粒起伏", "手作压痕", "触感温度"]
    },
    {
      id: "plain",
      number: "02",
      name: "素面",
      en: "QUIET SURFACE",
      color: "#3d8bc8",
      pale: "#e4f5fc",
      question: "少一点装饰后，比例与光是否更清楚？",
      subtitle: "单色、留白，让轮廓和光影说话",
      copy: "白瓷、浅色釉、少图案与大面积留白减少视觉噪音；薄胎和低对比让器形、比例与光线成为主要表现。",
      feeling: "纯净 · 从容 · 克制 · 轻盈",
      boundary: "素面不等于单调，关键在比例、留白、釉色层次与表面的控制。",
      keywords: ["素白留白", "单色低饰", "薄胎光影"]
    },
    {
      id: "ornament",
      number: "03",
      name: "彩饰",
      en: "COLOUR & ORNAMENT",
      color: "#656ac8",
      pale: "#ececff",
      question: "色彩、纹样与光泽如何叠合成表情？",
      subtitle: "彩釉、纹饰与精工，把器物表情做满",
      copy: "彩釉、描金、彩绘、贴塑与满工纹样形成高密度视觉；对称器型和强釉色又进一步强化陈设感与仪式感。",
      feeling: "明艳 · 精工 · 丰盛 · 仪式",
      boundary: "彩饰不等于元素堆砌，重点是色彩关系、纹样组织、工艺完整度与光泽控制。",
      keywords: ["彩釉光泽", "密集纹样", "描金彩绘"]
    },
    {
      id: "geometry",
      number: "04",
      name: "几何",
      en: "GEOMETRIC ORDER",
      color: "#3b6da9",
      pale: "#e4eff8",
      question: "折面、棱线与重复结构是否一眼可读？",
      subtitle: "切面、秩序，让结构本身成为造型",
      copy: "切面、折线、薄边、网格和重复构件建立清晰边界与秩序；低装饰表面让比例、角度与结构关系直接显现。",
      feeling: "清晰 · 严谨 · 稳定 · 有秩序",
      boundary: "几何不等于尖锐生硬，重点是结构可读、比例准确、重复有节奏。",
      keywords: ["折面结构", "成套秩序", "重复构件"]
    },
    {
      id: "construct",
      number: "05",
      name: "新构",
      en: "REINVENTION",
      color: "#2b5bbd",
      pale: "#e3ecff",
      question: "它是否提出新的形态或观念？",
      subtitle: "曲面、悬挑，把结构变成观点",
      copy: "连续曲面、悬挑、层叠、功能仿生与观念并置打破常规器型；形态开始回应身体动作、环境变化或技术语境。",
      feeling: "好奇 · 惊叹 · 自由 · 思辨",
      boundary: "新构不等于猎奇，关键是形态、结构与观念之间要有逻辑。",
      keywords: ["结构重组", "曲面变形", "表面响应"]
    }
  ];

  const cases = [
    {
      id: "01", title: "灰白镂空把手杯", dim: "construct", secondary: "plain", branch: "结构重组", era: "modern", stream: "五维观察", tags: ["镂空", "负形", "一体把手"],
      blurb: "把手不是附加件，而是杯壁向内回卷后留下的负形。视线穿过镂空，结构本身成为造型。",
      detail: "杯壁与把手被组织成同一个连续体：实体围出杯腔，负形承担握持。它把“连接”从零件关系变成形态关系。"
    },
    {
      id: "02", title: "海芋花形高脚器", dim: "construct", secondary: "plain", branch: "曲面变形", era: "modern", stream: "五维观察", tags: ["花冠", "细足", "连续轮廓"],
      blurb: "花冠般的开口与细足连成一条连续轮廓，柔软与支撑在同一件器物上达成平衡。",
      detail: "从花冠到细足没有明显拼装节点，视觉重量集中在上部，支撑却被压得很轻，因此呈现近似悬浮的姿态。"
    },
    {
      id: "03", title: "白瓷叶形把手杯", dim: "plain", secondary: "construct", branch: "素白留白", era: "modern", stream: "五维观察", tags: ["素白", "叶形悬挑", "光影"],
      blurb: "通体素白，以叶形悬挑把手带来一点结构趣味；主要气质仍是留白、光影与克制比例。",
      detail: "把手像一片从杯身长出的叶子，但并未用强烈装饰争夺注意。光线沿白瓷表面滑动，轮廓和留白成为主体。"
    },
    {
      id: "04", title: "光感温变陶瓷壁饰", dim: "construct", secondary: "ornament", branch: "表面响应", era: "modern", stream: "生活日用 / 墙面装饰", tags: ["温变", "墙面", "色彩响应"], caution: "温变过程与制作说明沿用项目资料，未在本页扩展为具体参数。",
      blurb: "九枚圆形壁饰以分瓣、波纹与色块回应环境变化；它把陶瓷从静态陈设推向会“回应”的墙面。",
      detail: "同一组圆面内部采用不同分区：折瓣、放射纹、波带与色块彼此独立，却通过“受环境触发而变化”统一成一组表面实验。"
    },
    {
      id: "05", title: "浮游山影浅褐杯", dim: "texture", secondary: "geometry", branch: "砂感肌理", era: "modern", stream: "五维观察", tags: ["暖褐", "颗粒", "山影"],
      blurb: "暖褐釉色与细颗粒形成近似砂岩的手感，山影般的起伏让日常杯具多了一层可触摸的地貌。",
      detail: "杯身以层叠起伏模拟山形，浅褐表面保留细密颗粒。它不靠图案说明自然，而让触感与层理直接承担联想。"
    },
    {
      id: "06", title: "浮游山影深灰杯", dim: "texture", secondary: "geometry", branch: "砂感肌理", era: "modern", stream: "五维观察 / 同系列变体", tags: ["深灰", "颗粒", "多视图"],
      blurb: "与 05 同属山影系列，深灰釉色把层叠起伏压得更安静，颗粒手感仍然清晰。",
      detail: "多视图展示了同一设计从不同角度看到的山形层理。它和 05 共享形态逻辑，差别主要在明度与表面的沉静程度。"
    },
    {
      id: "07", title: "参数化白瓷花器", dim: "construct", secondary: "plain", branch: "曲面变形", era: "modern", stream: "五维观察", tags: ["参数化", "白瓷", "连续曲面"],
      blurb: "连续折转的白色曲面把参数化形态压进一件可站立的花器，外轮廓像被风拉起的薄片。",
      detail: "曲面在受控规则下反复偏移、折叠，既保留生成逻辑，也形成明确的器口、腹部与落地点。08 号结构图是它的配图。"
    },
    {
      id: "08", title: "参数化白瓷花器结构图", dim: "construct", secondary: "plain", branch: "曲面变形", era: "modern", stream: "07 的结构配图", tags: ["结构图", "参数化", "配图"],
      blurb: "结构图把 07 的起伏曲面拆成可读的生成关系，帮助理解形态如何从规则走向器物。",
      detail: "与实拍图共用一个案例位置：实拍负责呈现光影与材质，结构图负责解释曲面的组织方式。"
    },
    {
      id: "09", title: "黄褐连续提梁壶", dim: "construct", secondary: "texture", branch: "结构重组", era: "modern", stream: "五维观察", tags: ["提梁", "连续轮廓", "黄褐"],
      blurb: "提梁、盖钮与壶嘴被组织成一条连续的黄褐色轮廓，传统壶式因此有了更流畅的读法。",
      detail: "提梁不再只是跨在壶上的构件，而是与盖钮、壶嘴形成节奏连贯的线。它借用传统壶式，却重新安排了结构关系。"
    },
    {
      id: "10", title: "黑陶折面茶具组", dim: "geometry", secondary: "ornament", branch: "成套秩序", era: "modern", stream: "五维观察", tags: ["黑陶", "折面", "成套"],
      blurb: "成套黑陶以折面代替圆滑过渡，壶、杯与承盘在一致的切面语言中形成秩序。",
      detail: "每件器物都有不同功能，却共享相近的棱线角度与低装饰表面。成组观看时，重复的切面比单件轮廓更有力量。"
    },
    {
      id: "11", title: "黑陶折面壶", dim: "geometry", secondary: "ornament", branch: "折面结构", era: "modern", stream: "五维观察", tags: ["黑陶", "棱线", "折面"],
      blurb: "低装饰的深色壶体由多组切面构成，棱线在光下清晰标出转折，结构先于纹样被看见。",
      detail: "壶嘴、把手与壶身都被切面逻辑统一。深色表面减少颜色干扰，让边界、比例和转折成为主要信息。"
    },
    {
      id: "12", title: "棕褐方形器皿组", dim: "texture", secondary: "geometry", branch: "手作痕迹", era: "modern", stream: "五维观察", tags: ["方体", "棕褐", "手作压痕"],
      blurb: "保留方体轮廓与手作压痕，棕褐釉色带出土壤感；规整外形与不完全均匀的表面并置。",
      detail: "四件器皿以方圆之间的体量排列。手作痕迹没有破坏方体秩序，反而让规整轮廓显得更可亲近。"
    },
    {
      id: "13", title: "元青白釉花卉纹高足杯", dim: "plain", secondary: "texture", branch: "单色低饰", era: "ancient", stream: "古代对照", tags: ["青白釉", "高足", "低对比"],
      blurb: "青白釉色浅淡，花卉纹样压低对比，细高足把视线托起，古器也显得轻净。",
      detail: "纹饰并未消失，而是与釉色保持接近的明度。浅釉、薄感和高足比例共同把“素面”从现代极简中分离出来。"
    },
    {
      id: "14", title: "隋青釉鹦鹉杯", dim: "texture", secondary: "geometry", branch: "亲和握持", era: "ancient", stream: "古代对照", tags: ["青釉", "动物造型", "圆弧"],
      blurb: "圆弧杯身与温润青釉构成亲和握持感，鹦鹉造型让动物雕塑与实用容器合为一体。",
      detail: "器身饱满、边缘圆钝，触觉上的亲近先于纹饰发生。动物形象被收进杯体轮廓，没有削弱器物的实用感。"
    },
    {
      id: "15", title: "清粉彩绿里花形杯 · 正面", dim: "ornament", secondary: "construct", branch: "密集纹样", era: "ancient", stream: "古代对照", tags: ["粉彩", "花形杯", "贴塑"],
      blurb: "花瓣式杯口与粉彩贴塑带来高密度细节，礼仪性陈设的气质从正面完整展开。",
      detail: "正面视图让花形口沿与器身装饰左右展开。15 与 16 在旧表中记为同一件器物的不同视角，本页保留两幅图像便于对照。"
    },
    {
      id: "16", title: "清粉彩绿里花形杯 · 侧俯", dim: "ornament", secondary: "construct", branch: "彩釉光泽", era: "ancient", stream: "古代对照 / 15 的另一视角", tags: ["粉彩", "釉色", "侧俯"],
      blurb: "从侧俯视角看，花形杯口、耳饰与彩绘形成层层叠叠的精工表面。",
      detail: "俯视角度突出杯口起伏与釉面光泽，侧向则交代耳饰的体量。它与 15 为同一器物的另一观察角度。"
    },
    {
      id: "17", title: "唐三彩把杯", dim: "texture", secondary: "geometry", branch: "亲和握持", era: "ancient", stream: "古代对照", tags: ["唐三彩", "环形把手", "厚实杯体"],
      blurb: "厚实杯体、环形把手与流釉色彩，让这件古器同时具备握持友好与热烈表情。",
      detail: "杯壁与把手都显得厚实可靠，流釉色彩又带来温度。它提醒我们：肌理并不拒绝鲜明颜色，关键是触感与体量的友好。"
    },
    {
      id: "18", title: "元蓝釉描金爵杯", dim: "ornament", secondary: "geometry", branch: "彩釉光泽", era: "ancient", stream: "古代对照", tags: ["蓝釉", "描金", "礼器"],
      blurb: "深蓝釉与金彩形成强烈对比，礼器形制和精工装饰共同拉开身份距离。",
      detail: "爵杯的礼器属性、深蓝釉与金色细节彼此强化。它的彩饰并非来自纹样堆叠，而是材质对比与仪式形制的合谋。"
    },
    {
      id: "19", title: "无杯底把杯", dim: "construct", secondary: "plain", branch: "结构重组", era: "modern", stream: "五维观察", tags: ["无杯底", "连续把手", "支撑"],
      blurb: "把手向下延伸，直接参与底部支撑；杯身、把手与落地关系被重新组织。",
      detail: "杯底不再独立承担全部支撑，环形把手向下回环并与底面形成稳定关系。一个熟悉的杯形因此出现了新的结构读法。"
    },
    {
      id: "20", title: "留坯三杯组图", dim: "texture", secondary: "geometry", branch: "留坯三杯", era: "modern", stream: "合图源文件 / 21 · 22 与折山杯", tags: ["三杯", "粗陶", "合图"],
      blurb: "三只留坯杯共享粗陶质感，却以抱石、折山、月窝三种形体分别回应手、棱线与拇指。",
      detail: "合图把三种取向放在同一背景中：21 抱石杯偏手作痕迹，20-02 折山杯偏折面结构，22 月窝杯偏亲和握持。"
    },
    {
      id: "21", title: "留坯抱石杯", dim: "texture", secondary: "plain", branch: "手作痕迹", era: "modern", stream: "五维观察", tags: ["粗陶", "压痕", "米灰"],
      blurb: "米灰粗陶表面留有手作压痕，圆钝体量像一块被掌心温热的石头。",
      detail: "杯体不追求机械对称，指压留下的轻微起伏记录制作过程。触感上的朴拙与轮廓上的圆润共同构成亲近感。"
    },
    {
      id: "22", title: "留坯月窝杯", dim: "texture", secondary: "geometry", branch: "亲和握持", era: "modern", stream: "五维观察", tags: ["拇指凹位", "圆润", "握持"],
      blurb: "杯身留出拇指凹位，圆润轮廓顺着握持动作生长，亲和感直接写在形态里。",
      detail: "凹位不是装饰图案，而是手在使用时留下的位置提示。它把身体动作转成器形，让“好握”成为可见的结构。"
    },
    {
      id: "23", title: "捏形分茶器", dim: "construct", secondary: "texture", branch: "结构重组", era: "modern", stream: "五维观察", tags: ["捏形", "分茶", "握持"],
      blurb: "捏合出的不规则器身与把手合为一体，握持位置同时暗示倾倒与出水的方向。",
      detail: "器身像被手指直接捏出，握持、倾倒与出水被合并在同一姿态中。它把使用动作写进造型，而不是藏进说明。"
    },
    {
      id: "24", title: "元青花龙纹罐", dim: "ornament", secondary: "geometry", branch: "密集纹样", era: "ancient", stream: "古代对照", tags: ["元青花", "龙纹", "多层边饰"],
      blurb: "青花多层边饰与龙纹填满器表，纹样密度和完整器形共同形成彩饰的陈设感。",
      detail: "口沿、肩部、腹部与近足处分层组织纹样，视觉信息密集却有清楚边界。完整器形让满工装饰保持仪式性。"
    },
    {
      id: "25", title: "元青花三足炉式器", dim: "geometry", secondary: "ornament", branch: "重复构件", era: "ancient", stream: "古代对照", tags: ["三足", "重复", "青花"],
      blurb: "三足与分层纹带建立重复秩序，青花装饰没有遮蔽骨架，结构仍一眼可读。",
      detail: "三足形成稳定的重复节奏，纹带沿器身分层展开。它把彩饰与几何秩序放在同一件古器上。"
    },
    {
      id: "26", title: "北宋钧窑长颈瓶", dim: "plain", secondary: "texture", branch: "单色低饰", era: "ancient", stream: "古代对照", tags: ["钧窑", "天青釉", "长颈"],
      blurb: "天青釉与修长颈腹比例构成安静轮廓，釉色和光线成为主体。",
      detail: "几乎没有额外装饰，长颈、肩线与腹部曲线决定整体气质。单色釉在不同光线中产生细微变化，素面因此并不单调。"
    },
    {
      id: "27", title: "故宫盖碗图一", dim: "ornament", secondary: "plain", branch: "故宫盖碗合图", era: "ancient", stream: "古代对照 / 三件合图", tags: ["盖碗", "粉彩", "合图"],
      blurb: "三只盖碗并列：绿地花鸟、粉彩莲蓬与黄地团寿，分别呈现满工纹样、彩釉光泽与礼仪色彩。",
      detail: "合图把三件彩饰盖碗放进同一画面。它们共享盖碗形制，却以绿地、粉彩、黄地红蝠等不同表面建立差异。"
    },
    {
      id: "28", title: "故宫盖碗图二", dim: "ornament", secondary: "plain", branch: "故宫盖碗合图", era: "ancient", stream: "古代对照 / 三件合图", tags: ["盖碗", "酱釉", "合图"],
      blurb: "珊瑚红白梅、定窑酱釉与青花御制诗文，三种釉色与装饰密度形成清晰对照。",
      detail: "三件盖碗中，定窑酱釉偏素面单色，另外两件偏彩饰纹样。合图既展示差异，也保留同属盖碗谱系的秩序。"
    },
    {
      id: "29", title: "清孔雀绿釉花觚", dim: "ornament", secondary: "geometry", branch: "彩釉光泽", era: "ancient", stream: "古代对照", tags: ["孔雀绿", "花觚", "中轴对称"],
      blurb: "高饱和孔雀绿覆盖中轴对称器形，釉面光泽强化了仪式感和陈设属性。",
      detail: "器形沿中轴展开，外撇口部与收束腰部形成清楚节奏。强釉色与完整光泽让精工感先于细节被感知。"
    },
    {
      id: "30", title: "现代陶瓷九宫格", dim: "ornament", secondary: "construct", branch: "现代陶瓷九宫格", era: "modern", stream: "合图源文件 / 曲面与纹样实验", tags: ["九宫格", "卷瓣", "实验器形"], caution: "30-4 虹彩花形高足器与 30-8 蓝白卷瓣高足器的出处、材质仍待核，本页沿用项目工作名称。",
      blurb: "九件现代实验器物以卷瓣、层叠、条纹、折面与壳体探索曲面变形的多种可能。",
      detail: "合图按三行三列组织。彩饰枝暂取 30-4 的虹彩高足器与 30-8 的蓝白卷瓣器；其他格位更多落在新构的曲面变形与折面语言中。"
    },
    {
      id: "31", title: "折纸船咖啡杯 · 手持", dim: "texture", secondary: "geometry", branch: "亲和握持", era: "modern", stream: "五维观察", tags: ["折纸船", "咖啡杯", "手持"],
      blurb: "手持场景把折纸船的折面结构转成可握持的日常杯具，手与器的比例关系清晰可见。",
      detail: "折面原本提示纸的轻薄，却被转成可盛装咖啡的稳定杯体。手持图让尺寸、握持与日常语境同时出现。"
    },
    {
      id: "32", title: "折纸船咖啡杯 · 场景", dim: "texture", secondary: "geometry", branch: "亲和握持", era: "modern", stream: "31 的替换视角", tags: ["折纸船", "场景", "同款"],
      blurb: "同一杯款的场景视角，主体更简洁，让折纸船轮廓与桌面语境同时成立。",
      detail: "与 31 共用一个案例位置。去掉手持遮挡后，杯口、杯身折面和杯把关系更容易辨认。"
    },
    {
      id: "33", title: "折纸船咖啡杯 · 说明图", dim: "texture", secondary: "geometry", branch: "亲和握持", era: "modern", stream: "31 的结构配图", tags: ["折纸船", "空杯", "说明图"],
      blurb: "去掉场景后，杯口折线与纸船轮廓更清楚，是理解 31 的结构配图。",
      detail: "空杯状态让注意力集中到形体：折线从杯口向杯身延展，杯把像纸船的一部分向外翻出。"
    },
    {
      id: "34", title: "白瓷扭转生长器", dim: "construct", secondary: "plain", branch: "曲面变形", era: "modern", stream: "五维观察 / 候选", tags: ["扭转", "悬挑", "白瓷"],
      blurb: "白瓷薄片从底部向上卷曲、扭转并悬挑，像生长中的叶片，也像被冻结的动作。",
      detail: "底部较稳，越向上越轻，末端悬挑使重心感发生偏移。连续曲面把“生长”表达成可见的方向性。"
    },
    {
      id: "35", title: "松鼠卷尺陶瓷器", dim: "construct", secondary: "plain", branch: "功能仿生", era: "modern", stream: "五维观察 / 候选", tags: ["功能仿生", "松鼠", "卷尺"], caution: "陶瓷部位与材质归属仍待核，本页沿用项目工作名称。",
      blurb: "松鼠与橡果形态被转译成卷尺的使用动作，功能仿生让日常工具带上叙事。",
      detail: "动物姿态、尾巴与卷尺结构发生对应，使用动作成为造型的一部分。若后续核验材质不符，该案例应替换。"
    },
    {
      id: "36", title: "翠鸟图钉陶瓷器", dim: "construct", secondary: "plain", branch: "功能仿生", era: "modern", stream: "生活日用 / 家居制品", tags: ["图钉", "翠鸟", "家居小物"], caution: "鸟身陶瓷材质仍待核；若无法确认，计划改用有明确来源的陶瓷家居件。",
      blurb: "翠鸟停在细枝上的姿态被压缩成图钉/小物尺度，功能仿生与家居趣味并置。",
      detail: "它连接新构的仿生语言与生活日用的家居小物分支。本页保留为待核候选，不把材质判断写成定论。"
    },
    {
      id: "37", title: "清雍正天蓝釉龙耳瓶", dim: "ornament", secondary: "construct", branch: "彩釉光泽", era: "ancient", stream: "古代对照", tags: ["天蓝釉", "龙耳", "陈设"],
      blurb: "天蓝釉配成对龙耳，单色釉的安静与陈设器型的威仪同时成立。",
      detail: "龙耳以对称方式拉开轮廓，单色天蓝釉没有密集纹样，却通过完整釉面和礼器尺度形成精工感。"
    },
    {
      id: "38", title: "明钧窑玫瑰紫釉盘", dim: "plain", secondary: "texture", branch: "单色低饰", era: "ancient", stream: "古代对照", tags: ["钧窑", "玫瑰紫", "盘"],
      blurb: "盘形舒展，玫瑰紫釉在明暗间流动，器表颜色本身成为观看中心。",
      detail: "没有多余装饰，视线落在圆形轮廓和釉色变化上。盘形越简单，釉面在光下的层次越显得完整。"
    },
    {
      id: "39", title: "清浇黄釉盖罐", dim: "ornament", secondary: "geometry", branch: "彩釉光泽", era: "ancient", stream: "古代对照", tags: ["黄釉", "盖罐", "对称轮廓"],
      blurb: "饱满高亮的单色黄釉覆盖对称轮廓，简洁造型因釉面的完整度显得精工。",
      detail: "盖、肩、腹与底围绕中轴形成稳定比例。单色并不削弱彩饰的表现力，均匀而明亮的釉面反而更强调器物完整度。"
    },
    {
      id: "40", title: "清淡黄釉撇口瓶", dim: "plain", secondary: "texture", branch: "单色低饰", era: "ancient", stream: "古代对照", tags: ["淡黄釉", "撇口瓶", "比例"],
      blurb: "浅淡黄釉与撇口、收肩的比例相配，少装饰让轮廓和光感更突出。",
      detail: "釉色轻、纹饰少，瓶口向外舒展，肩线收敛至细颈。观看重点由装饰转向比例与光在曲面上的移动。"
    },
    {
      id: "41", title: "清瓜皮绿釉龙纹花盆", dim: "ornament", secondary: "geometry", branch: "密集纹样", era: "ancient", stream: "古代对照", tags: ["瓜皮绿", "龙纹", "暗刻"],
      blurb: "瓜皮绿釉之下压着云龙暗刻，纹样密集却不喧闹，靠肌理层次形成鲜明的彩饰表情。",
      detail: "纹样与底色处在接近的色域，需要借助高光与侧面观看才能读出。它把“密集”藏在釉下，而非用强对比直接展示。"
    },
    {
      id: "42", title: "清粉青釉莲花口瓶", dim: "ornament", secondary: "construct", branch: "密集纹样", era: "ancient", stream: "古代对照", tags: ["粉青釉", "莲花口", "浮雕"],
      blurb: "粉青釉、莲花口、浮雕与耳饰层层叠加，器形以完整的精工细节制造距离感。",
      detail: "口沿、耳饰与腹部浮雕形成多个细节中心，却仍围绕器形中轴组织。繁复没有失控，是彩饰枝的重要特征。"
    },
    {
      id: "43", title: "冰山茶具 · 黑蓝组图", dim: "geometry", secondary: "ornament", branch: "成套秩序", era: "modern", stream: "五维观察 / 候选", tags: ["冰山", "黑蓝", "折面"],
      blurb: "黑蓝两组茶具共享冰山折面，重复的切面把成套秩序表达得更直接。",
      detail: "与 44 暂按同系列处理，但外观存在差异，原始出处仍待核。画面并置让配色变化与共同折面逻辑同时可见。"
    },
    {
      id: "44", title: "冰山茶具 · 全套", dim: "geometry", secondary: "ornament", branch: "成套秩序", era: "modern", stream: "五维观察", tags: ["冰山", "茶席", "全套"],
      blurb: "壶、杯、承盘以统一折面和配色组成完整茶席，单个器物汇成清晰系统。",
      detail: "不同尺寸的器物按使用关系围合，切面角度与蓝白配色保持一致。成套时，秩序感来自重复，也来自功能分工。"
    },
    {
      id: "45", title: "佛龛电路陶瓷装置", dim: "construct", secondary: "ornament", branch: "观念装置", era: "modern", stream: "五维观察", tags: ["观念装置", "佛龛", "电路"],
      blurb: "佛龛轮廓、陶瓷壳体与电路符号并置，让信仰图像与技术语言在同一装置中互相提问。",
      detail: "它不以单一器皿为中心，而以整组装置建立意义。佛龛的仪式结构与电路的理性秩序并置，使“新构”从形态推进到观念层。"
    },
    {
      id: "46", title: "蓝色科技陶瓷瓶", dim: "construct", secondary: "plain", branch: "曲面变形", era: "modern", stream: "五维观察 / 候选", tags: ["扭转", "蓝白", "科技感"], caution: "成型工艺与原始出处仍待核，本页仅依据可见轮廓作观察。",
      blurb: "蓝白纹理沿扭转瓶身流动，连续的曲面让器物看起来像正在旋转。",
      detail: "瓶身轮廓在中段收紧、上下错位，蓝白纹样顺着曲面方向延伸，进一步强化旋转和速度感。"
    }
  ];

  const studies = {
    style: [
      { label: "时尚个性", value: 57.14, color: "#2f67c8" },
      { label: "简约", value: 46.43, color: "#438fd0" },
      { label: "复古", value: 35.71, color: "#7074ce" },
      { label: "山水田园", value: 25.0, color: "#4b9cc1" },
      { label: "其他", value: 3.57, color: "#9b87c9" }
    ],
    scores: {
      lightness: {
        title: "明度",
        hint: "浅色比深色平均高 2.538 分",
        rows: [
          { label: "深", value: 3.537, color: "#35578c" },
          { label: "中", value: 4.638, color: "#6488b8" },
          { label: "浅", value: 6.075, color: "#8bbce4" }
        ]
      },
      hue: {
        title: "色系",
        hint: "暖色比中性色高 0.816 分",
        rows: [
          { label: "中性", value: 4.342, color: "#7186a8" },
          { label: "暖色", value: 5.158, color: "#bc96ba" }
        ]
      },
      pattern: {
        title: "图案",
        hint: "无图案比有图案高 0.584 分",
        rows: [
          { label: "有图案", value: 4.458, color: "#7479c2" },
          { label: "无图案", value: 5.042, color: "#3d91b1" }
        ]
      }
    },
    touch: [
      { label: "自然纹理饰面", seconds: 326, count: 96, share: 40.4, color: "#2f679d" },
      { label: "缎面", seconds: 166, count: 35, share: 20.6, color: "#4f84b6" },
      { label: "哑光面", seconds: 123, count: 25, share: 15.2, color: "#6d9fc9" },
      { label: "亮面", seconds: 81, count: 18, share: 10.0, color: "#8aafd3" },
      { label: "粗糙饰面", seconds: 67, count: 16, share: 8.3, color: "#7486bd" },
      { label: "抛光面", seconds: 44, count: 11, share: 5.5, color: "#a18ab8" }
    ]
  };

  const featuredIds = cases.map((item) => item.id);

  return { dimensions, cases, studies, featuredIds };
})();
