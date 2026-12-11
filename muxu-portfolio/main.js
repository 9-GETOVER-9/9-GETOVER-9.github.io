const elements = {
  wood: { glyph: '木', en: 'WOOD / 01', title: '持续学习，也持续生长。', body: '英语学习、产品设计、AI 工具，我常从自己真实遇到的问题开始。学习不只停在输入，我会把理解转成笔记、流程或能运行的作品。', link: '走进我的书架', href: 'books.html', accent: '#426c54' },
  fire: { glyph: '火', en: 'FIRE / 02', title: '把好奇心说出来、做出来。', body: '我会把研究和尝试整理成容易理解的表达。从一个问题出发，写下思路，再让它变成能被别人看见、讨论和改进的内容。', link: '看实践札记', href: 'writing.html', accent: '#ae5c3f' },
  earth: { glyph: '土', en: 'EARTH / 03', title: '复盘，让每一步留下痕迹。', body: '我习惯记录做过什么、哪里卡住、下一次要怎么改。复盘让散落的经历慢慢形成方法，也帮助我在变化中继续向前。', link: '看我的成长路径', href: 'growth.html', accent: '#8d7651' },
  metal: { glyph: '金', en: 'METAL / 04', title: '把想法培育成真实产品。', body: 'CET Listening Studio 是一个例子：从自己的听力学习需要出发，做出网站，再围绕练习、复习与解析不断调整。我关心的是它能否被长期使用。', link: '看听力项目', href: 'projects.html', accent: '#827459' },
  water: { glyph: '水', en: 'WATER / 05', title: '先理解人，再理解需求。', body: '我能从自己的学习体验发现问题，也知道个人经验有边界。未来要让产品帮助更多人，需要观察真实使用、听取反馈，让判断保持流动。', link: '了解我', href: 'about.html', accent: '#4a7383' },
};

const tabs = [...document.querySelectorAll('.element-tab')];
const panel = document.querySelector('#element-panel');
function showElement(key, focus = false) {
  const item = elements[key];
  const active = tabs.find(tab => tab.dataset.element === key);
  if (!item || !active || !panel) return;
  tabs.forEach(tab => {
    const selected = tab === active;
    tab.classList.toggle('is-active', selected);
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  panel.classList.add('is-changing');
  panel.style.setProperty('--element-accent', item.accent);
  panel.setAttribute('aria-labelledby', active.id);
  panel.querySelector('.element-glyph').textContent = item.glyph;
  panel.querySelector('.element-en').textContent = item.en;
  panel.querySelector('h3').textContent = item.title;
  panel.querySelector('.element-content > p:not(.element-en)').textContent = item.body;
  const link = panel.querySelector('.element-content a');
  link.href = item.href;
  link.firstChild.textContent = `${item.link} `;
  if (focus) active.focus();
  window.setTimeout(() => panel.classList.remove('is-changing'), 240);
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => showElement(tab.dataset.element));
  tab.addEventListener('keydown', event => {
    const next = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (index - 1 + tabs.length) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    showElement(tabs[next].dataset.element, true);
  });
});

const menuToggle = document.querySelector('.menu-toggle');
const mobileMenu = document.querySelector('.mobile-menu');
const menuLinks = [...document.querySelectorAll('.menu-sheet a')];
function setMenuOpen(open, restoreFocus = true) {
  PortfolioMotion.setMenu(mobileMenu, menuToggle, open, restoreFocus);
}
menuToggle.addEventListener('click', () => setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true'));
document.querySelector('.menu-overlay').addEventListener('click', () => setMenuOpen(false));
menuLinks.forEach(link => link.addEventListener('click', () => setMenuOpen(false, false)));
document.addEventListener('keydown', event => {
  if (mobileMenu.hidden) return;
  if (event.key === 'Escape') { setMenuOpen(false); return; }
  if (event.key !== 'Tab') return;
  const first = menuLinks[0], last = menuLinks[menuLinks.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
window.addEventListener('resize', () => { if (window.innerWidth > 1050 && !mobileMenu.hidden) setMenuOpen(false, false); });

const themeToggle = document.querySelector('.theme-toggle');
let savedTheme;
try { savedTheme = localStorage.getItem('portfolio-theme'); } catch (_) { /* Optional preference. */ }
if (savedTheme === 'dark') { document.documentElement.dataset.theme = 'dark'; themeToggle.setAttribute('aria-pressed', 'true'); }
themeToggle.addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  themeToggle.setAttribute('aria-pressed', String(dark));
  themeToggle.setAttribute('aria-label', dark ? '切换浅色模式' : '切换深色模式');
  try { localStorage.setItem('portfolio-theme', dark ? 'dark' : 'light'); } catch (_) { /* Optional preference. */ }
});

const archiveProjects = [
  ['酒店数据采集', '数据工程', '围绕酒店与房型信息做自动化采集，重点处理异常、断点续跑和数据结构化。'],
  ['AI × 心理学 / RAG', '研究中', '探索如何组织复杂资料与检索证据；目前仍是研究方向，不作为已完成产品。'],
  ['企业微信数据同步工具', '业务自动化', '把跨表核对与同步整理成可预览、可追踪的轻量工具。'],
  ['AI 特刊选题发现系统', 'AI 工作流', '将资料检索、证据核验与交付整理成可复用的研究流程。'],
  ['学术出版数据处理工具集', '数据工具', '整合批量查询、统计与 Excel 报告，降低重复处理成本。'],
  ['期刊特刊数据自动统计工具', '浏览器自动化', '自动采集、交叉校验，并输出可交接的表格。'],
  ['期刊目录批量查询工具', '桌面应用', '批量查询期刊信息并回填表格，保留可复核结果。'],
  ['学术质控数据自动比对工具', '质量控制', '解析结构化数据与 PDF 内容，生成可追踪的差异结果。'],
  ['论文评论批量监测工具', '数据采集', '批量检查公开评论状态，并保存可继续执行的本地记录。'],
  ['文献分析数据采集与填表工具', '浏览器扩展', '采集分析页面字段，整理成可复用的表格数据。'],
];
const archiveGrid = document.querySelector('#archive-grid');
archiveProjects.forEach(([title, type, summary]) => {
  const article = document.createElement('article');
  const tag = document.createElement('span'); tag.className = 'mono'; tag.textContent = type;
  const heading = document.createElement('h3'); heading.textContent = title;
  const body = document.createElement('p'); body.textContent = summary;
  article.append(tag, heading, body);
  archiveGrid.append(article);
});
