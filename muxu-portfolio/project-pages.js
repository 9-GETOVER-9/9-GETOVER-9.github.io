const themeButton = document.querySelector('.theme-toggle');
try {
  if (localStorage.getItem('portfolio-theme') === 'dark') document.documentElement.dataset.theme = 'dark';
} catch (_) { /* The page remains usable when storage is unavailable. */ }
if (themeButton) {
  const syncThemeLabel = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    themeButton.setAttribute('aria-pressed', String(dark));
    themeButton.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式');
  };
  syncThemeLabel();
  themeButton.addEventListener('click', () => {
    document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('portfolio-theme', document.documentElement.dataset.theme); } catch (_) { /* Optional preference. */ }
    syncThemeLabel();
  });
}

const menuButton = document.querySelector('.menu-toggle');
const mobileMenu = document.querySelector('.mobile-menu');
const menuLinks = [...document.querySelectorAll('.menu-sheet a')];
if (menuButton && mobileMenu) {
  const setMenu = (open, restoreFocus = true) => {
    PortfolioMotion.setMenu(mobileMenu, menuButton, open, restoreFocus);
  };
  menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  mobileMenu.querySelector('.menu-overlay')?.addEventListener('click', () => setMenu(false));
  menuLinks.forEach(link => link.addEventListener('click', () => setMenu(false, false)));
  document.addEventListener('keydown', event => {
    if (mobileMenu.hidden) return;
    if (event.key === 'Escape') { setMenu(false); return; }
    if (event.key !== 'Tab') return;
    const first = menuLinks[0], last = menuLinks[menuLinks.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 1050 && !mobileMenu.hidden) setMenu(false, false); });
}

const projectData = {
  cet: { type: '学习产品 / 金 × 木', title: 'CET Listening Studio', description: '从自己的英语学习需求出发，持续做成可使用的网站。把四六级、新概念与雅思练习、听写、跟读、错题重练和 FSRS 间隔复习放进学习路径，再按使用中的问题调整。', tags: ['听力练习', '复习流程', '持续迭代'], caseHref: 'listening-case.html', link: ['访问学习网站', 'https://www.listening.website/'] },
  'cet6-desktop': {
    type: 'Windows 本地应用 / 金 × 木',
    title: '六级听力训练',
    description: '把整套作答、错题片段重听、答案句定位和逐篇精听接起来。听看训练目录覆盖 39 套、273 篇，保留逐词播放提示、练习自评与复习记录。',
    tags: ['Electron', '听看分离', 'FSRS', '本地进度'],
    caseHref: 'cet6-desktop.html',
  },
  anki: { type: '学习数据 / 土 × 木', title: 'Anki 每卡复习统计', description: '为自己的复习复盘制作插件：按卡片汇总答题历史，导出近 14 天的易错候选。安装包已完成，并在临时牌组中验证。', tags: ['Anki 插件', '学习数据', 'CSV'] },
  reading: { type: 'AI 带练 / 木 × 水', title: '雅思阅读训练 Skill', description: '把已有阅读资料组织成带来源的题型指南，让 AI 按步骤带练、解释错因并安排复测。本地工具已验证，提分效果尚未验证。', tags: ['AI 带练', '来源索引', '本地工具'] },
  hotel: { type: '数据工程', title: '酒店数据采集', description: '围绕酒店与房型信息做自动化采集，重点处理异常、断点续跑和数据结构化。', tags: ['自动化', '数据结构化'] },
  rag: { type: '研究方向', title: 'AI × 心理学 / RAG', description: '探索如何组织复杂资料与检索证据；目前仍是研究方向，不作为已完成产品。', tags: ['RAG', '知识组织', '研究中'] },
  sync: { type: '业务自动化', title: '企业微信数据同步', description: '把跨表核对与同步整理成可预览、可追踪的轻量工具。', tags: ['数据核对', '同步'] },
  topic: { type: 'AI 工作流', title: 'AI 特刊选题发现', description: '将资料检索、证据核验与交付整理成可复用的研究流程。', tags: ['检索', '证据核验'] },
  academic: { type: '数据工具', title: '学术出版数据处理', description: '整合批量查询、统计与 Excel 报告，降低重复处理成本。', tags: ['数据处理', 'Excel'] },
  quality: { type: '质量控制', title: '学术质控自动比对', description: '解析结构化数据与 PDF 内容，生成可追踪的差异结果。', tags: ['比对', '质控'] },
  journal: { type: '浏览器自动化', title: '期刊目录批量查询', description: '批量查询期刊信息并回填表格，保留可复核结果。', tags: ['批量查询', '表格'] },
  'cet-coach': { type: '四六级学习 / AI 带练', title: 'CET AI Coach', description: '把四六级学习中的诊断、专项训练、复习与进度看板连接成连续的学习记录。项目以 Claude Code Skills 和本地学习数据为基础。', tags: ['CET-4 / CET-6', '学习流程', '本地数据'], link: ['查看 GitHub 仓库', 'https://github.com/9-GETOVER-9/-cet-ai-coach'] },
  'psych-prep': { type: '考研学习平台', title: '312 心理学考研备考平台', description: '以七科知识框架为入口，组织原创样题练习和反馈，帮助备考者找到下一步学习内容。', tags: ['七科导航', '原创样题', '练习反馈'], link: ['查看 GitHub 仓库', 'https://github.com/9-GETOVER-9/9-GETOVER-9.github.io'] },
  'scala-site': { type: '学习产品', title: 'Scala 学习站', description: '把课程阅读、知识总结与互动练习放在同一条学习路径上，提供课程导航、课程总结和练习内容。', tags: ['课程导航', '知识总结', '互动练习'], link: ['查看 GitHub 仓库', 'https://github.com/9-GETOVER-9/scala_learning_site'] },
  'urban-analysis': { type: '多模态分析 / 本地 Demo', title: '城市街景多模态分析', description: '将街景图片转换为可解释的结构化标签，连接视觉分析与城市研究。仓库说明使用 Python 与 Qwen-VL。', tags: ['Python', 'Qwen-VL', '结构化标签'], link: ['查看 GitHub 仓库', 'https://github.com/9-GETOVER-9/urban-image-multimodal-analysis'] },
  'baidu-export': { type: '浏览器工具', title: '百度网盘文稿与字幕批量导出', description: '按课程目录整理网盘中的文稿与字幕，并导出为 Markdown ZIP；支持失败追踪和课程缓存管理。', tags: ['文稿归档', '字幕导出', 'Markdown'], link: ['查看 GitHub 仓库', 'https://github.com/9-GETOVER-9/baidu-netdisk-transcript-exporter'] },
  'x-tracker': { type: 'Chrome 扩展', title: 'X 发帖与回复统计', description: '记录当前浏览器中 X 账号发布的帖子与回复，并用日历、周期统计和活动热力图回看发布节奏。', tags: ['本地记录', '周期统计', '热力图'], link: ['查看 GitHub 仓库', 'https://github.com/9-GETOVER-9/x-post-tracker-zh'] },
  'x-scheduler': { type: 'Chrome 扩展', title: 'X 批量排期', description: '用表格、CSV 导入或手动编辑整理待发布内容，在浏览器中管理发帖计划。', tags: ['内容排期', 'CSV 导入', '中文界面'], link: ['查看 GitHub 仓库', 'https://github.com/9-GETOVER-9/x-batch-scheduler-zh'] },
  'obsidian-x': { type: 'Obsidian 插件维护', title: 'X Article in Obsidian', description: '在 Obsidian 中写文章、预览排版并将图文送入 X 草稿。这是基于 Icy-Cat 原版的个人维护版本，仓库保留原作者署名与 MIT 许可。', tags: ['Obsidian', 'Markdown', '开源维护'], link: ['查看维护仓库', 'https://github.com/9-GETOVER-9/x-article-in-obsidian'] },
  'ziwei-engine': { type: '开源项目维护', title: '紫微斗数排盘与研习工作台', description: '围绕排盘计算与经典研习整理的工作台，强调结果来源可查。该仓库基于上游开源项目维护。', tags: ['排盘引擎', '研习工作台', '开源维护'], link: ['查看维护仓库', 'https://github.com/9-GETOVER-9/ziwei-doushu'] },
  'rag-portfolio': { type: '个人作品集', title: 'AI / RAG Portfolio', description: '以项目实践组织技术方向与作品展示的 React 作品集，采用 TypeScript、Tailwind CSS 与 Vite。', tags: ['React', 'TypeScript', 'Vite'], link: ['查看 GitHub 仓库', 'https://github.com/9-GETOVER-9/ai-rag-portfolio'] },
};
const projectDialog = document.querySelector('#project-dialog');
if (projectDialog) {
  document.querySelectorAll('[data-project]').forEach(card => card.addEventListener('click', () => {
    const data = projectData[card.dataset.project];
    if (!data) return;
    const preview = card.querySelector('.dna-thumb');
    if (preview) projectDialog.querySelector('.dialog-art').replaceChildren(preview.cloneNode(true));
    projectDialog.querySelector('.dialog-type').textContent = data.type;
    projectDialog.querySelector('#dialog-title').textContent = data.title;
    projectDialog.querySelector('.dialog-description').textContent = data.description;
    projectDialog.querySelector('.dialog-tags').replaceChildren(...data.tags.map(tag => { const span = document.createElement('span'); span.textContent = tag; return span; }));
    const links = projectDialog.querySelector('.dialog-links');
    links.replaceChildren();
    if (data.caseHref) {
      const caseLink = document.createElement('a');
      caseLink.href = data.caseHref;
      caseLink.textContent = '阅读完整案例';
      links.append(caseLink);
    }
    if (data.link) {
      const a = document.createElement('a'); a.href = data.link[1]; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = `${data.link[0]} ↗`; links.append(a);
    }
    PortfolioMotion.openDialog(projectDialog, card);
  }));
}

const noteData = {
  plan: {
    glyph: '土',
    summary: '有一次作文写了很久，回头却说不清这一练解决了什么。我想给初稿设一个时间上限，留出订正的时间。晚上复盘，再写下明天一开始要改的那一步。',
    detail: '比如，先限时写一篇初稿，订正时挑出最想改的一个句子，第二天换个题目再用一次。我也想试着把这一步从晚间记录里提出来，让它在第二天开始学习时就能看到。',
  },
  recall: {
    glyph: '木',
    summary: '读《深度工作》时，我在想怎样保住一段完整的学习时间。到了《认知天性》，问题变成了隔几天还能不能把学过的东西想起来。',
    detail: '我想在一段专注时间里完成阅读，把没查的词先记在纸上。做完合上书，凭记忆写下文章主旨和自己误判的地方，再翻回原文核对。隔几天换一道题，看看能不能在新材料里认出同类问题。',
  },
  listening: {
    glyph: '木',
    summary: '因为自己也是学习者，我知道某些不顺手的瞬间会反复出现。持续改进让我更认真地理解需求。下一步也需要真实使用反馈。',
    detail: '一个具体问题是，单词看见时能认出来，放在自然语速的句子里却容易漏听。我想试一种连续听写练习：先做完整组，再统一看答案，把写错和犹豫的词分别留下，供之后复习和复测。',
  },
  output: {
    glyph: '土',
    summary: '读书、看资料、试新工具之后，我希望至少留下一个能回看的输出：一段总结、一个流程，或者一个小作品。',
  },
  users: {
    glyph: '水',
    summary: '自己的需求是很好的起点，但不等于所有人的需求。把作品放到真实场景里，观察别人遇到的阻碍，才能继续验证它的价值。',
  },
};
const noteDialog = document.querySelector('#note-dialog');
if (noteDialog) {
  const buttons = [...document.querySelectorAll('[data-note]')];
  const count = String(buttons.length).padStart(2, '0');
  const feature = document.querySelector('.editorial-feature');
  const glyph = document.querySelector('.editorial-glyph');
  const readButton = feature.querySelector('.note-read');
  let selected = buttons.find(button => button.classList.contains('is-active'));

  buttons.forEach((button, index) => button.addEventListener('click', () => {
    const note = noteData[button.dataset.note];
    const number = String(index + 1).padStart(2, '0');
    selected = button;
    document.querySelector('#note-title').textContent = button.querySelector('strong').textContent;
    document.querySelector('#note-summary').textContent = note.summary;
    document.querySelector('#note-category').textContent = button.querySelector('small').textContent;
    document.querySelector('#note-index').textContent = `${number} / ${count}`;
    glyph.textContent = note.glyph;
    feature.querySelector('.mono').textContent = `当前选中 / ${number}`;
    feature.setAttribute('aria-live', 'polite');
    buttons.forEach(other => {
      other.classList.toggle('is-active', other === button);
      other.setAttribute('aria-pressed', String(other === button));
    });
    PortfolioMotion.refresh(feature, true);
    PortfolioMotion.refresh(glyph);
  }));
  readButton.addEventListener('click', () => {
    const note = noteData[selected.dataset.note];
    const body = noteDialog.querySelector('#note-dialog-body');
    noteDialog.querySelector('#note-dialog-category').textContent = selected.querySelector('small').textContent;
    noteDialog.querySelector('#note-dialog-title').textContent = selected.querySelector('strong').textContent;
    const paragraphs = [note.summary, note.detail].filter(Boolean).map(copy => {
      const paragraph = document.createElement('p');
      paragraph.textContent = copy;
      return paragraph;
    });
    body.replaceChildren(...paragraphs);
    PortfolioMotion.openDialog(noteDialog, readButton);
  });
}
