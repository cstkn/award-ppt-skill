# AwardSlide · 评奖评优答辩 PPT Skill

**让评委看见你的成绩，记住你的故事。**

把评分表、讲稿、照片和获奖记录整理成一场讲得清、看得懂的答辩。你可以从一堆材料开始，也可以交给 Codex 一份改过很多次的 PPT，只精修其中两页。

*An agent skill for award presentations, from evidence and storytelling to editable PowerPoint slides.*

[快速开始](#快速开始) · [使用示例](#使用示例) · [更多案例](#更多案例) · [搭配工具](#搭配工具) · [更新日志](CHANGELOG.md)

| 《在彼此的故事里》 · 章名初稿 | 同一章节 · 润色后 |
| :---: | :---: |
| [![左下角花枝和中央章名，章序置于标题上方](examples/chapter-before.jpg)](examples/chapter-before.jpg) | [![章序移入书签，题签承托章名，副标题下方展开书页](examples/chapter-after.jpg)](examples/chapter-after.jpg) |

这场班级答辩把三章串成了一个故事，**彼此看见 → 相携成章 → 留有回响**。初稿里的“彼此看见”有意境，评委还得等讲者解释这一章讲什么。第二版补上“以真诚凝聚你我，以同心涵养班风”，把章序放进书签，让翻开的书页接住整套稿的主题。

这两张图来自同一份答辩的不同制作阶段。换一个项目，可以沿用“章名点题、副标题交代内容”的做法，另选适合自己的画面。

## 快速开始

适合奖学金、个人荣誉、优秀班集体、社团和团队评优。论文、专利或竞赛可以用来说明贡献。毕业答辩、论文答辩和技术评审另有侧重。

### 安装到 Codex

安装了 Node.js 后，在终端执行以下命令。

```sh
npx skills add cstkn/award-ppt-skill --skill award-ppt -a codex -g
```

也可以[下载仓库 ZIP](https://github.com/cstkn/award-ppt-skill/archive/refs/heads/master.zip)，解压后在包含本 README 的目录打开 Codex，直接发给它这句话。

> 请将当前仓库的 `skills/award-ppt` 完整安装到我的 Codex 用户技能目录 `~/.agents/skills/award-ppt`。如果已有同名目录，先告诉我差异。安装后检查 SKILL.md、参考资料和脚本是否齐全。

在 Codex 输入 `$`，选择 `award-ppt`。未显示时可重启 Codex，详见 [Codex Skills](https://developers.openai.com/codex/skills/)。从 `awards-defense-ppt` 升级请看[迁移说明](CHANGELOG.md#旧用户迁移)。

### 第一次使用

把评选通知和现有材料放进项目目录，试试这段话。

```text
$award-ppt 我要参加校级奖学金答辩，限时 4 分钟。评分表、简历和证书都在当前目录。
先告诉我，哪两件事最值得讲，分别有什么证据，哪项个人贡献还需要我补充。
给两条主线并推荐一条。先停在这里，等我选好再做样页。
```

这一轮只需要 AwardSlide。你可以先看它选了什么、舍弃了什么、理由是否成立，再决定是否进入制作。

## 使用示例

| 你手上有什么 | 可以直接这样说 |
| --- | --- |
| 学校指定模板 | `$award-ppt 保留母版、校徽和栏目顺序。把材料填进模板，装不下的地方先给我两种取舍。` |
| 已定讲稿 | `$award-ppt 沿用我的讲稿和章节标题。逐段标出屏幕上该出现的证据、翻页位置和需要停留的画面。` |
| 两版手改稿 | `$award-ppt 我在旧版换了照片，新版改了数据。先列差异，再把换过的照片合进新版，另存一份。` |
| 几页看着太素 | `$award-ppt 只润色第 6、9 页。保留图文位置和动画，调整边框、标题层级、图注与衬底，先给前后对照。` |
| 明天就要上台 | `$award-ppt 按口播顺序检查数字、照片、字体和点击节奏。标出现场还要试播的地方，先别改文件。` |

### 做一套新稿时

1. **选主线。** 对照评分表，分清团队成果和个人贡献。把关键数字的时间、单位和来源核清楚，再拟主标题、章节名和每页小标题。
2. **先看最难的一页。** 没有固定模板时，先用 ImageGen 试封面和信息最密的正文页。选定方向后看整稿缩略图，再用 HTML 预览图层、平滑切换和点击顺序。
3. **备齐素材，试做实页。** 拆出艺术字、曲线裁图、图标、纹样和透明衬底。先在目标放映软件中验证复杂页的文字能改、照片能换、动作能接上，再批量制作。
4. **对照交付。** 同尺寸比较预览和成稿，检查跨页字体比例、导航、细线和裁切。完整制作默认交付可编辑 PPTX 和静态预览，说明哪些效果已实播、哪些还需要现场确认。

已有模板、初稿或明确的修改范围时，从相关步骤接着做。只要讲稿、样页或审阅意见，也可以到那里为止。

## 更多案例

**同一组实践材料，讲过程还是讲反馈？** 如果评委关心“怎么做”，时间线更方便追踪各阶段的工作。如果要解释“反馈如何改变了下一次行动”，可以把画面重心放在反馈和改进之间。

| 按时间展开 · 纪实画册 | 按反馈组织 · 作品展陈 |
| :---: | :---: |
| [![拍摄、采访与回访沿时间主轴排列](examples/01-team-direction-a.png)](examples/01-team-direction-a.png) | [![作品、反馈和后续行动构成循环](examples/02-team-direction-b.png)](examples/02-team-direction-b.png) |

另看 [个人奖项与本人贡献](examples/03-personal-awards.png) · [多项职责如何支撑同一目标](examples/04-collective-mechanism.png)。这四张是 AI 生成的构图预览，人物、数字和证书均为示意。

**想看动效？** 下载 [《海岸手记》离线演示](examples/preview.html)，用浏览器打开，按 ← / → 逐步播放。它展示了同一个预览组件怎样承载不同画面。制作自己的预览时，复制 [preview-kit](skills/award-ppt/assets/preview-kit/) 并替换图层即可。PowerPoint 的平滑切换和实际点击仍需在放映软件里核对。

## 搭配工具

以下工具按需安装。命令使用 [skills CLI](https://github.com/vercel-labs/skills)，需要 Node.js 和 npx。

### 要制作可编辑 PPTX，推荐 PPT Master

AwardSlide 负责选材、叙事、页面设计和验收。需要从头绘制时，可把确认过的页面方案和独立素材交给 [PPT Master](https://github.com/hugohe3/ppt-master)。已有 PPTX 的局部修改优先保留原生对象和动画。

```sh
npx skills add hugohe3/ppt-master --skill ppt-master -a codex -g
```

安装完 Skill 文件，还要按 [PPT Master 安装说明](https://github.com/hugohe3/ppt-master/blob/main/docs/faq.md) 在它的技能目录安装 `requirements.txt` 中的 Python 依赖。

> $award-ppt 按确认好的 HTML 预览和素材清单，用 $ppt-master 先试制最复杂的一页。给我看渲染对照，说明哪些文字能改、哪些图片能换。

### 要一起想清楚主线，搭配 grill-me

[grill-me](https://github.com/mattpocock/skills/blob/main/skills/productivity/grill-me/SKILL.md) 是提问入口，由 [grilling](https://github.com/mattpocock/skills/blob/main/skills/productivity/grilling/SKILL.md) 负责追问。建议一起安装。

```sh
npx skills add mattpocock/skills --skill grill-me --skill grilling -a codex -g
```

> $grill-me 先读评分表和材料，再问我最影响主线选择的问题。每次给出你的建议。方向定下来后，用 $award-ppt 整理成逐页提纲。

## 深入使用

[Skill 入口](skills/award-ppt/SKILL.md) · [制作流程](skills/award-ppt/references/production-workflow.md) · [17 类结构图](skills/award-ppt/references/page-layouts.md) · [动效设计](skills/award-ppt/references/motion-design.md) · [PPTX 只读检查](skills/award-ppt/references/review-and-delivery.md) · [更新日志](CHANGELOG.md)
