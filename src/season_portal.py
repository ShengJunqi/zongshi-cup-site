"""Build the public season entrance and keep older published URLs accessible."""
from html import escape
from pathlib import Path


NAV = (
    ("index.html", "首页"), ("season-2/", "赛制与奖金"), ("schedule.html", "赛程"),
    ("standings.html", "当前积分"), ("market.html", "选手市场"),
)


def brand_assets(prefix=""):
    return (
        f'<link rel="icon" type="image/svg+xml" href="{prefix}assets/zongshi-logo.svg">\n'
        f'<link rel="stylesheet" href="{prefix}assets/site-brand.css">'
    )


def brand_image(prefix="", size=36):
    return (
        f'<img class="site-logo" src="{prefix}assets/zongshi-logo.svg" '
        f'width="{size}" height="{size}" alt="">'
    )


def layout(title, description, active, content):
    navigation = "".join(
        f'<a href="{url}"' + (' aria-current="page"' if url == active else "") + f'>{label}</a>'
        for url, label in NAV
    )
    brand = f'<a class="brand" href="index.html">{brand_image()}<b>宗师杯</b></a>'
    if active != "index.html":
        brand = (
            '<div class="site-brand-group">'
            '<a class="site-back" href="./" aria-label="返回首页">返回</a>'
            f'{brand}</div>'
        )
    return f'''<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>{escape(title)} · 宗师杯</title><meta name="description" content="{escape(description)}">
<link rel="stylesheet" href="assets/season.css">
{brand_assets()}
</head><body>
<a class="skip" href="#main">跳到正文</a>
<header class="mast"><div class="mast-inner">{brand}
<nav class="mastnav" aria-label="主导航">{navigation}</nav>
<a class="entry-link" href="join/">报名入口</a></div></header>
<main id="main">{content}</main>
<footer class="foot"><div><b>宗师杯</b><span>学生自办 · 王者荣耀国服</span></div>
<nav aria-label="更多资料"><a href="event.html">赛事概览</a><a href="season-2/#coverage">参赛工具</a>
<a href="videos.html">往届视频</a><a href="history.html">历史档案</a>
<a href="sources.html">数据来源</a></nav></footer>
</body></html>
'''


def homepage():
    return layout("S2 冬季赛", "宗师杯 S2 冬季赛报名、赛制、赛程、禁选与赛后复盘。", "index.html", '''
<section class="arena" aria-labelledby="season-heading"><div class="arena-copy">
<p class="kicker">王者荣耀国服 <span></span> 学生赛事</p>
<h1 id="season-heading">宗师杯 <em>S2</em><small>冬季赛</small></h1>
<p class="intro">国际高中生、大学生、留学生及交换生同场竞技。个人和队伍都可以报名。</p>
<div class="actions"><a class="button gold" href="join/">个人与队伍报名</a>
<a class="button outline" href="season-2/">参赛规则</a>
<a class="button outline" href="join/#wechat-group">赛事微信群</a></div></div></section>
<div class="shell">
<dl class="season-numbers"><div><dt>常规赛 · 北京时间</dt><dd>12.18 <i>—</i> 12.27</dd></div>
<div><dt>赛事总奖池</dt><dd><i>¥</i> 8,000</dd></div>
<div><dt>组内单循环</dt><dd>BO3</dd></div></dl>
<section class="tools" aria-label="赛事工具">
<a href="schedule.html"><h2>赛程日历</h2><p>按共同空闲时段分组，查看赛事阶段与日期。</p></a>
<a href="standings.html"><h2>当前积分</h2><p>开赛后查主赛小组积分和个人赏金榜。</p></a>
<a href="market.html"><h2>选手市场</h2><p>个人报名找队，查看队伍招募与后续补强安排。</p></a>
<a href="nat.html"><h2>NAT 暑校</h2><p>了解校外课程、先修课抵免和转学分流程。</p></a>
</section>
<section class="archive-block"><div><p class="kicker">赛事档案</p><h2>往届赛事</h2></div>
<div class="archive-links"><a href="matches/s2-first.html">擂台赛首局战报</a><a href="videos.html">比赛录像与宣传片</a>
<a href="stats.html">历史单场数据</a><a href="players/fangshan-de-qiu.html">选手档案</a></div></section>
</div>''')


def event():
    return layout("赛事概览", "报名、主赛、个人赏金赛与往届赛事。", "season-2/", '''
<div class="shell inner"><p class="kicker">宗师杯 S2</p><h1>赛事概览</h1>
<p class="intro">主赛和个人赏金赛同期开打，分别设置队伍奖与个人奖。</p>
<div class="feature-row"><article><h2>主赛</h2><p>各队先登记可用时段，赛务按共同空档分组。常规赛组内单循环 BO3，季后赛 BO5，总决赛 BO7。</p>
<dl class="facts"><div><dt>常规赛开赛</dt><dd>12 月 18 日晚</dd></div><div><dt>前八队奖池</dt><dd>6,000 元</dd></div></dl>
<a class="textlink" href="season-2/">查看晋级与队奖规则</a></article>
<article><h2>个人赏金赛</h2><p>开赛首日起按预约时段配队。每位选手从 1,000 分打起，可以登记主、次分路和计划场数。</p>
<dl class="facts"><div><dt>榜单领奖顺序</dt><dd>总榜、败者组榜、分路榜</dd></div><div><dt>个人奖池</dt><dd>2,000 元</dd></div></dl>
<a class="textlink" href="season-2/">查看个人赏金规则</a></article></div>
<div class="actions"><a class="button gold" href="join/">进入报名网站</a><a class="button outline" href="schedule.html">查看赛程</a></div>
<p class="archive-note"><a href="history-event.html">查看上次网站中存档的赛事介绍</a></p></div>''')


def schedule():
    return layout("赛程日历", "常规赛、赏金赛和季后赛日期，均按北京时间。", "schedule.html", '''
<div class="shell inner"><p class="kicker">宗师杯 S2 · 北京时间（UTC+8）</p><h1>赛程日历</h1>
<p class="intro">队员先报可用时段，再由赛务确认分组和场次。个人赏金赛从首个比赛日开始。</p>
<ol class="time-list">
<li><div class="date">12.18 <i>晚</i></div><div><h2>主赛开赛 · 个人赏金赛开放</h2><p>周五晚开打；个人选手可预约时段、场数与主次分路。</p></div></li>
<li><div class="date">12.18 <i>—</i> 12.27</div><div><h2>常规赛</h2><p>按各队共同空档组内单循环 BO3。四队组每队打三场，三队组每队打两场。</p></div></li>
<li><div class="date">12.28 <i>—</i> 01.02</div><div><h2>季后赛</h2><p>除季军赛与决赛外，其余主赛在 2027 年 1 月 3 日前结束。</p></div></li>
<li><div class="date later">另行公布</div><div><h2>季军赛与总决赛</h2><p>季军赛 BO5，总决赛 BO7。确切时间以双方确认的对阵为准。</p></div></li>
</ol><div class="actions"><a class="button gold" href="join/#availability">填写队伍时段</a><a class="button outline" href="season-2/">查看完整赛制</a></div>
<p class="archive-note"><a href="history-schedule.html">往届赛程与战报</a></p></div>''')


def videos():
    return layout("往届视频", "宗师杯官方账号已公开的宣传片和比赛录像。", "", '''
<div class="shell inner"><p class="kicker">宗师杯 · 影像档案</p><h1>往届视频</h1>
<p class="intro">从宗师杯自己的 B 站账号查看首届赛事与比赛录像。</p>
<div class="feature-row"><article><h2>第一届赛事宣传片</h2>
<p>国际学生的串子办的比赛？宗师杯 S1 6.1 日截止报名！全片 2 分 48 秒。</p>
<div class="actions"><a class="button gold" href="https://www.bilibili.com/video/BV1jPGf6ZEM3/">在 B 站观看</a></div></article>
<article><h2>第一届比赛回放</h2><p>回看第一轮实况；更多已发布的视频可在赛事账号中按投稿时间查看。</p>
<div class="actions"><a class="button outline" href="https://www.bilibili.com/video/BV1DRE86QEaT/">第一轮回放</a>
<a class="button outline" href="https://space.bilibili.com/486709734/video">赛事账号</a></div></article></div>
<p class="archive-note"><a href="history-videos.html">查看往期剪辑素材索引</a></p></div>''')


def standings():
    return layout("当前积分", "宗师杯主赛小组积分和个人赏金榜。", "standings.html", '''
<div class="shell inner">
  <h1>当前积分</h1><p class="intro">比赛将于北京时间 12 月 18 日晚开始。</p>
  <section class="league-table" aria-labelledby="group-standings">
    <h2 id="group-standings">主赛小组积分</h2>
    <div class="standings-scroll" role="region" aria-label="主赛小组积分表" tabindex="0">
      <table>
        <thead><tr><th scope="col">名次</th><th scope="col">小组</th><th scope="col">队伍</th>
        <th scope="col">已赛</th><th scope="col">大场积分</th><th scope="col">净胜小局</th><th scope="col">胜局平均用时</th></tr></thead>
        <tbody><tr class="standings-empty"><td colspan="7">暂无已公布的主赛积分</td></tr></tbody>
      </table>
    </div>
  </section>
  <section class="league-table" aria-labelledby="bounty-standings">
    <h2 id="bounty-standings">个人赏金榜</h2>
    <div class="standings-scroll" role="region" aria-label="个人赏金积分表" tabindex="0">
      <table>
        <thead><tr><th scope="col">名次</th><th scope="col">选手</th><th scope="col">分路</th>
        <th scope="col">已赛</th><th scope="col">积分</th></tr></thead>
        <tbody><tr class="standings-empty"><td colspan="5">暂无已公布的个人积分</td></tr></tbody>
      </table>
    </div>
  </section>
  <div class="actions"><a class="button outline" href="schedule.html">看赛程</a><a class="button outline" href="season-2/#groups">看积分规则</a></div>
</div>''')


def market():
    return layout("选手市场", "宗师杯个人报名找队与比赛补强。", "market.html", '''
<div class="shell inner"><h1>选手市场</h1>
  <p class="intro">找到缺你这个分路的队伍，就可以申请入队。也可以登录后开启“允许队长邀请我”。队长请先登录，再查看可邀请的选手。</p>
  <div class="actions"><a class="button gold" href="join/#enroll">个人报名找队</a>
  <a class="button outline" href="join/#account-title">队长管理名单和招募</a></div>
  <section class="market" aria-labelledby="market-title">
    <h2 id="market-title">正在招募的队伍</h2>
    <label id="market-filter" hidden>按分路筛选 <select id="market-lane"><option value="">全部分路</option></select></label>
    <p id="market-status" role="status" aria-live="polite">正在加载招募信息…</p>
    <div id="market-teams" class="feature-row"></div>
    <noscript><p>启用 JavaScript 后可查看招募，或直接从报名入口提交个人资料。</p></noscript>
  </section>
  <p class="archive-note">已经拿到队长的入队码？直接去报名页选「凭码入队」。已经个人报名的选手，先用自己的登录码登录，再输入入队码。</p>
  <p class="archive-note">季后赛补强另按<a class="textlink" href="season-2/#groups">赛事规则</a>执行。</p>
  <script type="module" src="join/market.js?v=20261204"></script>
</div>''')


def nat():
    return layout("NAT 暑校", "NAT 暑校与大学校外转学分项目介绍。", "", '''
<div class="shell inner"><p class="kicker">宗师杯赛事合作</p><h1>NAT 暑校</h1>
  <p class="intro">NAT 提供校外暑期课程项目。顾问可协助选课、获取课程大纲、准备本校审课材料，并安排成绩单寄送。</p>
  <div class="actions">
    <a class="button gold" href="https://www.natcourse.com/" rel="external noreferrer">NAT 暑校官网</a>
    <a class="button outline" href="https://www.natcourse.com/pages/sign/index.html" rel="external noreferrer">官方申报流程</a>
  </div>
  <div class="feature-row">
    <article><h2>高三毕业后</h2><p>确定大学和专业后，可以拿暑课大纲问学校，能否抵掉某门基础先修。确认可抵、修完取得学分后，有机会更早选后续专业课。</p></article>
    <article><h2>大学在读期间</h2><p>可以比较校内暑课和校外课程，把学校认可的一门通识或先修课安排到暑假。</p></article>
  </div>
  <section class="partner-checklist" aria-labelledby="credit-steps">
    <h2 id="credit-steps">转学分怎么走</h2>
    <ol>
      <li>先明确想抵的本校课号，向 NAT 索取对应课程大纲。</li>
      <li>请本校确认能否抵指定课程、最低成绩要求，以及是否计入本校 GPA。</li>
      <li>按认可的课程修读，完成后通过官方成绩单申请转学分。</li>
    </ol>
    <a class="textlink" href="https://www.natcourse.com/pages/tuition/index.html" rel="external noreferrer">NAT 学费与退款须知</a>
  </section>
  <section class="partner-checklist" aria-labelledby="writing-credit">
    <h2 id="writing-credit">读过 IB English B 或 A-Level 英语？</h2>
    <p>有些美国大学会另行审核写作要求，入学后仍可能需要参加写作分级或修读写作课。想用校外课程抵免，可以先问学校是否认可，以及具体能抵哪门课。</p>
    <a class="textlink" href="https://lsadvising.berkeley.edu/reading-composition" rel="external noreferrer">查看 UC Berkeley 的写作要求</a>
  </section>
</div>''')


def write_season_pages(site: Path):
    for name, renderer in (
        ("index", homepage), ("event", event), ("schedule", schedule), ("videos", videos),
        ("standings", standings), ("market", market), ("nat", nat),
    ):
        (site / (name + ".html")).write_text(renderer(), encoding="utf-8")


def historical_copy(content):
    for original, archived in (("index", "history"), ("event", "history-event"), ("schedule", "history-schedule")):
        content = content.replace(f'href="{original}.html"', f'href="{archived}.html"')
    return content.replace('<main class="wrap">', '<main class="wrap"><aside class="notice">'
                           '历史站点存档 · 2026 年 10 月。<a href="index.html">返回本届赛事首页</a></aside>')
