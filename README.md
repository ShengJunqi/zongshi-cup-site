# 宗师杯赛事网站

## S2 冬季赛官网

[赛事首页](https://shengjunqi.github.io/zongshi-cup-site/) · [报名入口](https://shengjunqi.github.io/zongshi-cup-site/join/) · [赛制与奖金](https://shengjunqi.github.io/zongshi-cup-site/season-2/) · [转播与 BP](https://shengjunqi.github.io/zongshi-cup-site/broadcast/) · [赛后数据](https://shengjunqi.github.io/zongshi-cup-site/data/) · [英雄图鉴](https://shengjunqi.github.io/zongshi-cup-site/heroes/)

本届在北京时间 12 月 18 日晚开赛，常规赛打到 12 月 27 日。除季军赛、决赛外，主赛在 2027 年 1 月 3 日前完成。赛事采用《王者荣耀》国服。报名状态及回执入口请以报名页面提示为准。

`main` 的 [site/](site/) 保留可独立托管的整站版本。GitHub Pages 从 [gh-pages](https://github.com/ShengJunqi/zongshi-cup-site/tree/gh-pages) 根目录发布。运行 `python src/build_site.py` 重新生成首页、赛程和历史比赛页面；分区功能的 HTML、CSS、JavaScript 在对应目录直接维护。发布时同步 `site/` 到 `gh-pages`，勿复制私有报名库或填写记录。

## 往届建设档案

> 网站从「历史战报展示」调整为「宗师杯的持续办赛入口」：了解赛事 → 查看公告与赛程 → 参加比赛 → 查看结果与个人档案 → 继续参赛。
> 当前阶段：**M1 样板**（2026-10-31 起）｜主视觉：**A 夜战金**（Jason 拍板）

## 先看这里

| 文件 | 内容 |
|---|---|
| `docs/00_版本与审核索引_20261031.md` | **版本与审核对账入口**；防按旧文件开工 |
| `docs/01_整体大纲_20261031.md` | v0.3 执行基线：定位、三类赛事方向、A 主视觉、分工与边界 |
| `docs/02_事实与来源清单_20261031.md` | 页面数字的来源与确认状态 |
| `docs/03_决策清单_20261031.md` | 已定 / 建议 / 待讨论 + 负责人 + 影响范围 |
| `docs/04_数据契约_v0.1_20261031.md` | 赛事 / 阶段 / 对阵 / 单局 / 选手 / 队伍 / 名单最小契约 |
| `docs/05_评分设计备忘录_20261031.md` | 评分先定用途，不写公式 |
| `docs/06_参赛者访谈提纲与记录表_20261031.md` | 5–8 人两轮访谈 + 记录表 |
| `docs/07_外部对接需求清单_20261031.md` | 视频/建模/事实侧需求单；每项标明是否阻塞 M1 |
| `reviews/` | Codex 审核记录（每条对应 commit） |

## 当前要做什么（M1）

只做 5 个页面/入口，**不批量生成全部选手页**：

1. 首页（公告与近期赛事、下一场/待公布、近期赛果、选手入口）；
2. 赛事详情页（公告、规则状态、简版赛程）；
3. 一篇真实单场战报（赏金赛第一把）；
4. 一个样板选手页；
5. 来源页。

交付时附 **320 / 390 / 430 三档手机截图** + **一张 1080×1440 分享卡**。

## 本地预览

- 视觉方向（已选 A）：双击 `mockups/style_a.html`；B/C 为存档备选，见 `mockups/README.md`。
- 生成后的样板页面在 `site/`（M1 产出，待生成）。

## 协作与审核

| 角色 | 职责 |
|---|---|
| Jason | 目标、赛制取舍、视觉选择、公开范围、重大争议拍板 |
| GPT | 总体规划、拆任务、控制范围、整合意见 |
| DeepSeek | 主执行：计划、数据整理、页面实现、修复、GitHub |
| Codex | 数据契约/代码/移动端审核与最终复核；可阻断实质问题；审美建议服从 A 风格 |

审核输出 `PASS / CHANGES`，每个问题标证据、影响、关闭条件，区分阻断 / 应修 / 可选；记录对应 commit。

## 红线

- 不编战绩 / 胜率 / 奖金 / 日期；未确认写「待公布 / 待核实」。
- 只公开游戏昵称与游戏数据；不公开真实姓名 / 学校；选手可要求隐藏 / 删除。
- 已有赏金赛与未来赏金赛不是同一套规则；S1/S2 不自动解释为正式赛季。
- 未校准模型不叫「预测胜率」。

## 数据来源（现有）

- S1 六维：37 条记录 / 32 个唯一昵称 / 每人 1–2 场（合并候选未确认）。
- 赏金赛第一把：10 人，比分 3:17，6:03 基地被摧毁。
- HOK Camp 英雄榜：120 英雄；源日期 2026-10-16，抓取 2026-10-28。
- 视频：四分钟复盘 57.6s、开头样片 57s（原创音乐 + 字幕，非现场音）。

## M1 样板（2026-10-31，Codex PASS @ `dec7816`）

- 生成：`python src/prepare_data.py` → `python src/build_site.py` → `python src/take_shots.py`
- 本地预览：双击 `site/index.html`（五个入口：首页 / 赛事 / 赛程 / 战报 / 样板选手 / 来源）
- 截图：`shots/{index,event,schedule,match,player,sources}-320|390|430.png`、`shots/summary-390.png`、`shots/share-card-1080x1440.png`
- 纪律：concept 赛事只显示「筹备方案，尚未公布」；无确认日期显示「待公布」；视频未授权不嵌入；本轮只有 1 个样板选手页。
- 公开范围：sample 只含 S2 第一把（游戏昵称与游戏数据）、不含 S1 全量、不含视频；S1 名单与视频授权仍需 Jason 确认。

## 仓库

本地预览：双击 `site/index.html` ｜ 在线预览（GitHub Pages）：https://shengjunqi.github.io/zongshi-cup-site/ ｜ 源码：https://github.com/ShengJunqi/zongshi-cup-site

公开范围：网站公开、源码公开、选手资料公开是三个不同范围；先检查内容再推进公开招聘，不凭旧计划假定可部署。
