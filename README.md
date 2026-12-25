# 星萤远征 · Star Firefly Expedition

一款原创的网页游戏：驾驶科研飞船「萤火号」探索星海，结识、收容并培养「星灵」，用属性克制的回合制对战赢得各星球守护者的信任，最终抵达星渊，再向外环的六处新天地进发。

**在线试玩：<https://zhiqili-cg.github.io/star-firefly-expedition/>**

**语言 / Language**：中文与 English。首次打开时跟随浏览器语言，标题画面右上角和设置里可以随时切换；也可以直接打开 <https://zhiqili-cg.github.io/star-firefly-expedition/?lang=en>。An original game, playable in English: open the link above and it follows your browser language, or switch on the title screen.

**预告片：[demo/trailer.mp4](demo/trailer.mp4)**（118 秒，先是一场有来有回的战斗，再从新玩家的第一分钟开始）· 短版 [demo/trailer_short.mp4](demo/trailer_short.mp4) · English: [demo/trailer_en.mp4](demo/trailer_en.mp4), [short](demo/trailer_short_en.mp4)（20 秒）

## 玩法

- **探索**：飞船各舱室、星图、13 个地点（七颗主线星球与六处外环天地），点击移动，采集矿物，与居民交谈。
- **星灵**：140 只原创星灵，14 种属性（苔、潮、焰、雷、岩、风、星、普、霜、斗、影、械、毒、鸣），各有进化线和自己的故事；性格、学习力、资质让每一只都不同。
- **对战**：回合制，232 个招式，每个都有专属演出；属性克制、能力等级、异常状态、先手、连击、吸取；用萤光胶囊收容野生星灵。
- **联携**：两只合得来的星灵可以合击，共 68 组，各有名字和演出。
- **同行**：带一只星灵出门，它会在场景里用自己的本事：凝冰成桥、唤电开门、照亮暗处，找到别人到不了的地方。
- **天象**：每颗星球都有会改变场景和对战的天象，云鲸过境、双日同坠、天海倒悬，共 39 种。
- **裂隙巡航**：每次路线都不同的远征，沿分岔的路线图前进，途中挑选增益，一路打到裂隙深处。
- **成长与挑战**：主线两章与大量支线、各星球守护者、传说星灵与它们的试炼、试炼之塔、巡航员竞技场、宿敌。
- **更多**：采矿、翻牌、星灵小屋、挂坠、见闻录、手记、誓约、排行、每日签到与委托、勋章、特训舱、派遣。

## 运行

纯 HTML + JavaScript，没有构建步骤和外部依赖。画面全部由 Canvas 程序绘制，音乐与音效由 WebAudio 合成。

```bash
python3 -m http.server 8000   # 然后打开 http://localhost:8000
```

存档保存在浏览器本地；「设置」里可以导出和导入存档文本。

## 目录

- `index.html` 入口；`css/style.css` 界面样式
- `js/core.js` 内核（状态、数值、场景管理）；`js/data_*.js` 星灵与技能；`js/planets.js` 星球
- `js/battle*.js` 对战；`js/move_fx*.js` 招式演出；`model3d/` 星灵模型与渲染脚本；`js/scene_*.js` 场景；`js/x_*.js` 扩展玩法
- `SPEC.md` 模块接口约定；`tests/smoke.mjs` 无头浏览器冒烟测试；`tests/trailer.mjs` 预告片录制脚本

## 许可

游戏中的名称、角色、美术、剧情与音乐均为本项目原创。
