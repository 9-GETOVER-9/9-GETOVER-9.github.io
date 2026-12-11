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
  cet: { type: '学习产品 / 金 × 木', title: 'CET Listening Studio', description: '从自己的英语学习需求出发，持续做成可使用的网站。把四六级、新概念与雅思练习、听写、跟读、错题重练和 FSRS 间隔复习放进学习路径，再按使用中的问题调整。', tags: ['听力练习', '复习流程', '持续迭代'], link: ['访问学习网站', 'https://www.listening.website/'] },
  anki: { type: '学习数据 / 土 × 木', title: 'Anki 每卡复习统计', description: '为自己的复习复盘制作插件：按卡片汇总答题历史，导出近 14 天的易错候选。安装包已完成，并在临时牌组中验证。', tags: ['Anki 插件', '学习数据', 'CSV'] },
  reading: { type: 'AI 带练 / 木 × 水', title: '雅思阅读训练 Skill', description: '把已有阅读资料组织成带来源的题型指南，让 AI 按步骤带练、解释错因并安排复测。本地工具已验证，提分效果尚未验证。', tags: ['AI 带练', '来源索引', '本地工具'] },
  hotel: { type: '数据工程', title: '酒店数据采集', description: '围绕酒店与房型信息做自动化采集，重点处理异常、断点续跑和数据结构化。', tags: ['自动化', '数据结构化'] },
  rag: { type: '研究方向', title: 'AI × 心理学 / RAG', description: '探索如何组织复杂资料与检索证据；目前仍是研究方向，不作为已完成产品。', tags: ['RAG', '知识组织', '研究中'] },
  sync: { type: '业务自动化', title: '企业微信数据同步', description: '把跨表核对与同步整理成可预览、可追踪的轻量工具。', tags: ['数据核对', '同步'] },
  topic: { type: 'AI 工作流', title: 'AI 特刊选题发现', description: '将资料检索、证据核验与交付整理成可复用的研究流程。', tags: ['检索', '证据核验'] },
  academic: { type: '数据工具', title: '学术出版数据处理', description: '整合批量查询、统计与 Excel 报告，降低重复处理成本。', tags: ['数据处理', 'Excel'] },
  quality: { type: '质量控制', title: '学术质控自动比对', description: '解析结构化数据与 PDF 内容，生成可追踪的差异结果。', tags: ['比对', '质控'] },
  journal: { type: '浏览器自动化', title: '期刊目录批量查询', description: '批量查询期刊信息并回填表格，保留可复核结果。', tags: ['批量查询', '表格'] },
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
    if (data.link) {
      const a = document.createElement('a'); a.href = data.link[1]; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = `${data.link[0]} ↗`; links.append(a);
    }
    PortfolioMotion.openDialog(projectDialog, card);
  }));
}

const noteData = {
  listening: ['学习产品', '为什么我一直在改一个听力网站？', '因为自己也是学习者，我知道某些不顺手的瞬间会反复出现。持续改进让我更认真地理解需求；下一步也需要真实使用反馈，不能只凭自己的判断。', '木'],
  output: ['方法', '学习之后，留下些什么？', '读书、看资料、试新工具之后，我希望至少留下一个能回看的输出：一段总结、一个流程，或者一个小作品。', '土'],
  users: ['产品判断', '从“我想要”走向“别人能用”', '自己的需求是很好的起点，但不等于所有人的需求。把作品放到真实场景里，观察别人遇到的阻碍，才能继续验证它的价值。', '水'],
};
let currentNote = noteData.listening;
const noteDialog = document.querySelector('#note-dialog');
document.querySelectorAll('[data-note]').forEach((button, index) => button.addEventListener('click', () => {
  currentNote = noteData[button.dataset.note];
  if (!currentNote) return;
  document.querySelector('#note-title').textContent = currentNote[1];
  document.querySelector('#note-summary').textContent = currentNote[2];
  document.querySelector('#note-category').textContent = currentNote[0];
  document.querySelector('#note-index').textContent = `0${index + 1} / 03`;
  document.querySelector('.editorial-glyph').textContent = currentNote[3];
  document.querySelector('.editorial-feature > .mono').textContent = `当前选中 / 0${index + 1}`;
  PortfolioMotion.refresh(document.querySelector('.editorial-feature'), true);
  PortfolioMotion.refresh(document.querySelector('.editorial-glyph'));
  document.querySelector('.editorial-feature').setAttribute('aria-live', 'polite');
  document.querySelectorAll('[data-note]').forEach(other => { other.classList.toggle('is-active', other === button); other.setAttribute('aria-pressed', String(other === button)); });
}));
if (noteDialog) {
  document.querySelector('.note-read').addEventListener('click', () => {
    noteDialog.querySelector('#note-dialog-category').textContent = currentNote[0];
    noteDialog.querySelector('#note-dialog-title').textContent = currentNote[1];
    noteDialog.querySelector('#note-dialog-body').textContent = currentNote[2];
    PortfolioMotion.openDialog(noteDialog, document.querySelector('.note-read'));
  });
}
