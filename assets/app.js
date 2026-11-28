/* ================= CUDABook App ================= */
(function () {
  const D = window.DB;
  const NS = 'cb';
  const memoryStore = new Map();
  let storageWarningShown = false;
  function warnStorage(message) {
    if (storageWarningShown) return;
    storageWarningShown = true;
    toast(message);
  }
  const store = {
    get(k, d) {
      try {
        const value = localStorage.getItem(NS + ':' + k);
        if (value === null) return memoryStore.has(k) ? memoryStore.get(k) : d;
        const parsed = JSON.parse(value);
        memoryStore.set(k, parsed);
        return parsed;
      } catch (error) {
        warnStorage('本地存储不可用或数据损坏；更改仅在本次会话中保留。');
        return memoryStore.has(k) ? memoryStore.get(k) : d;
      }
    },
    set(k, v) {
      memoryStore.set(k, v);
      try { localStorage.setItem(NS + ':' + k, JSON.stringify(v)); }
      catch (error) { warnStorage('本地存储不可用；更改仅在本次会话中保留。'); }
    }
  };
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sectionAnchorId = sectionId => `section-${String(sectionId).replace(/\./g, '-')}`;
  function chapterHref(chapterId, sectionId) {
    const chapter = D.chapters.find(item => item.id === chapterId);
    if (!chapter) return 'chapters.html#chapter-catalog';
    const section = chapter.sections.find(item => item.n === sectionId);
    const params = new URLSearchParams({ open: chapter.id });
    if (section) params.set('section', section.n);
    return `chapters.html?${params.toString()}#${section ? sectionAnchorId(section.n) : chapter.id}`;
  }

  const NAV = [
    ['index.html', '首页', 'home'],
    ['chapters.html', '知识体系', 'chapters'],
    ['kernel.html', '算子实验', 'kernel'],
    ['bench.html', '跑分库', 'bench'],
    ['matrix.html', '矩阵', 'matrix'],
    ['resources.html', '资源库', 'resources']
  ];
  const PAGE = document.body.dataset.page || 'home';

  /* ---------- theme ---------- */
  function syncThemeColor(theme) {
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#06070b' : '#f6f7fb';
  }
  function initTheme() {
    const saved = store.get('theme', 'dark');
    const t = saved === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    syncThemeColor(t);
    return t;
  }
  function toggleTheme() {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    syncThemeColor(t);
    store.set('theme', t);
    const button = $('#themeBtn');
    if (button) {
      button.setAttribute('aria-label', t === 'dark' ? '切换到浅色主题' : '切换到深色主题');
      button.setAttribute('aria-pressed', String(t === 'light'));
    }
  }

  /* ---------- header / footer ---------- */
  function buildHeader() {
    const host = $('#app-header');
    if (!host) return;
    host.innerHTML = `
      <a class="skip-link" href="#main-content">跳到主要内容</a>
      <header class="hdr">
        <div class="hdr-in">
          <a class="brand" href="index.html" aria-label="CUDABook 首页"><img class="brand-icon" src="assets/brand-mark.svg" alt=""><span class="brand-wordmark">CUDA<span class="grad">Book</span></span></a>
          <nav class="nav" aria-label="主导航">${NAV.map(([u, l, k]) => `<a href="${u}" class="${PAGE === k ? 'on' : ''}"${PAGE === k ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
          <div class="hdr-right">
            <button class="search-trig" id="searchTrig" type="button" aria-label="搜索章节、算子与资源" aria-haspopup="dialog">
              <span class="search-label">搜索章节 / 算子 / 资源</span><span class="search-icon" aria-hidden="true">⌕</span><span class="kbd" aria-hidden="true">${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'}</span>
            </button>
            <button class="icon-btn bookmark-trig" id="bookmarkTrig" type="button" aria-label="打开学习中心：学习进度与书签" title="学习中心">
              <span aria-hidden="true">☆</span><span class="bookmark-badge" id="bookmarkBadge" hidden></span>
            </button>
            <button class="share-btn" id="shareTrig" type="button" aria-label="分享当前页面"><span aria-hidden="true">↗</span> 分享</button>
            <button class="icon-btn" id="themeBtn" type="button" title="切换主题" aria-label="${document.documentElement.dataset.theme === 'dark' ? '切换到浅色主题' : '切换到深色主题'}" aria-pressed="${document.documentElement.dataset.theme === 'light'}">◐</button>
          </div>
        </div>
      </header>`;
    $('#themeBtn').addEventListener('click', toggleTheme);
    $('#searchTrig').addEventListener('click', openSearch);
    $('#bookmarkTrig').addEventListener('click', openLearningPanel);
    $('#shareTrig').addEventListener('click', shareSite);
  }
  async function shareSite() {
    if (location.protocol === 'file:') {
      toast('请先部署站点，再分享公开网址');
      return;
    }
    const shareData = { title: document.title, text: 'CUDABook · 算子算法与大模型系统性能', url: location.href };
    try {
      if (navigator.share) await navigator.share(shareData);
      else await copyText(location.href);
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Share failed:', error);
        toast('分享失败，请复制地址栏中的链接');
      }
    }
  }
  function buildFooter() {
    const host = $('#app-footer');
    if (!host) return;
    host.innerHTML = `
      <footer class="ftr">
        <div class="ftr-in">
          <div class="ftr-brand">
            <div class="brand"><img class="brand-icon" src="assets/brand-mark.svg" alt=""><span class="brand-wordmark">CUDA<span class="grad">Book</span></span></div>
            <p>面向 GPU 算子优化、异构计算与大模型系统性能，提供 24 章课程、工程案例和可复现实验；示例数据与设备实测明确区分。</p>
          </div>
          <div class="ftr-column">
            <h4>课程与实验</h4>
            <div class="ftr-links">
              <a href="chapters.html#chapter-catalog">24 章课程目录</a><a href="kernel.html">算子优化实验</a><a href="chapters.html?open=c16&amp;section=16.2#section-16-2">DispatchKey · 第 16.2 节</a>
            </div>
          </div>
          <div class="ftr-column">
            <h4>工具与资源</h4>
            <div class="ftr-links">
              <a href="matrix.html">环境兼容矩阵</a><a href="bench.html">性能基准库</a><a href="resources.html#resList">开源项目与文档</a>
            </div>
          </div>
          <div class="ftr-column">
            <h4>关于 CUDABook</h4>
            <div class="ftr-about">
              <p>GPU 算子与大模型系统性能的学习与实践。</p>
              <div class="ftr-contact-row">
                <a class="ftr-issue" href="https://github.com/cudabook/site/issues/new" target="_blank" rel="noopener noreferrer" aria-label="在 GitHub Issues 提交内容勘误、建议与功能反馈">
                  GitHub 反馈 <span aria-hidden="true">↗</span>
                </a>
                <a class="ftr-contact ftr-email" href="mailto:ascend@cudabook.com" aria-label="邮件联系：ascend@cudabook.com">ascend@cudabook.com</a>
              </div>
            </div>
          </div>
        </div>
        <div class="ftr-btm">
          <span>© 2026 CUDABook · 开源 GPU 技术知识库</span>
          <span class="mono">built for reproducible numbers</span>
        </div>
      </footer>`;
  }

  let learningPanel, learningBackdrop, learningReturnFocus;
  function bookmarkCatalog() {
    return [
      ...D.chapters.map(c => ({
        id: 'chapter:' + c.id,
        type: `第 ${c.n} 章`,
        title: c.title,
        desc: `${c.sections[0]?.n || ''} · ${c.sections[0]?.t || c.gate}`,
        href: chapterHref(c.id, c.sections[0]?.n)
      })),
      ...D.kernels.map(k => ({
        id: 'kernel:' + k.id,
        type: '算子实验',
        title: k.name,
        desc: k.sub,
        href: `kernel.html#${encodeURIComponent(k.id)}`
      })),
      ...D.resources.map(r => ({
        id: 'resource:' + r.url,
        type: r.cat,
        title: r.name,
        desc: r.desc,
        href: r.url,
        external: true
      }))
    ];
  }
  function bookmarkSet() {
    const saved = store.get('bookmarks', []);
    const validIds = new Set(bookmarkCatalog().map(item => item.id));
    return new Set(Array.isArray(saved) ? saved.filter(id => typeof id === 'string' && validIds.has(id)) : []);
  }
  function bookmarkControl(id, title, saved = bookmarkSet()) {
    const active = saved.has(id);
    return `<button class="chip bookmark-toggle ${active ? 'on' : ''}" type="button" data-bookmark="${esc(id)}" data-bookmark-title="${esc(title)}" aria-pressed="${active}" aria-label="${active ? '从书签中移除' : '添加到书签'}：${esc(title)}">
      <span class="bookmark-icon" aria-hidden="true">${active ? '★' : '☆'}</span><span class="bookmark-label">${active ? '已收藏' : '加入书签'}</span>
    </button>`;
  }
  function syncBookmarkButtons() {
    const saved = bookmarkSet();
    $$('[data-bookmark]').forEach(button => {
      const active = saved.has(button.dataset.bookmark);
      button.classList.toggle('on', active);
      button.setAttribute('aria-pressed', String(active));
      button.setAttribute('aria-label', `${active ? '从书签中移除' : '添加到书签'}：${button.dataset.bookmarkTitle}`);
      const icon = $('.bookmark-icon', button);
      const label = $('.bookmark-label', button);
      if (icon) icon.textContent = active ? '★' : '☆';
      if (label) label.textContent = active ? '已收藏' : '加入书签';
    });
  }
  function updateBookmarkList() {
    const list = $('#bookmarkList');
    if (!list) return;
    const catalogue = bookmarkCatalog();
    const saved = bookmarkSet();
    const items = [...saved].reverse().map(id => catalogue.find(item => item.id === id)).filter(Boolean);
    list.innerHTML = items.length ? items.map(item => `
      <article class="bookmark-item">
        <a class="bookmark-item-link" href="${esc(item.href)}"${item.external ? ' target="_blank" rel="noopener noreferrer"' : ''}>
          <span class="bookmark-item-type">${esc(item.type)}</span>
          <strong>${esc(item.title)}</strong>
          <span class="bookmark-item-desc">${esc(item.desc)}</span>
        </a>
        <button class="bookmark-remove" type="button" data-unbookmark="${esc(item.id)}" aria-label="从书签中移除：${esc(item.title)}">移除</button>
      </article>`).join('') : '<p class="bookmark-empty">还没有收藏内容。浏览章节、算子实验或资源库时，点击“加入书签”即可保存到这里。</p>';
    const count = $('#bookmarkTotal');
    if (count) count.textContent = `${items.length} 项`;
    const badge = $('#bookmarkBadge');
    if (badge) {
      badge.hidden = items.length === 0;
      badge.textContent = items.length > 99 ? '99+' : String(items.length);
    }
    const trigger = $('#bookmarkTrig');
    if (trigger) trigger.setAttribute('aria-label', `打开学习中心：学习进度与书签（${items.length} 项书签）`);
    syncBookmarkButtons();
  }
  function updateLearningPanel() {
    updateProgressRing();
    const skill = skillProgress();
    const skillLabel = $('#learningSkillLabel');
    if (skillLabel) skillLabel.textContent = `能力自评：${skill.done} / ${skill.total} 项（${skill.percent}%）`;
    updateBookmarkList();
  }
  function toggleBookmark(id) {
    const item = bookmarkCatalog().find(entry => entry.id === id);
    if (!item) {
      console.error('Cannot update unknown bookmark:', id);
      toast('无法更新此书签，请刷新页面后重试');
      return;
    }
    const saved = bookmarkSet();
    const removing = saved.has(id);
    removing ? saved.delete(id) : saved.add(id);
    store.set('bookmarks', [...saved]);
    updateBookmarkList();
    toast(removing ? '已从书签移除' : '已加入书签');
  }
  function buildLearningPanel() {
    learningBackdrop = document.createElement('div');
    learningBackdrop.className = 'drawer-bg';
    learningBackdrop.setAttribute('aria-hidden', 'true');
    learningPanel = document.createElement('aside');
    learningPanel.className = 'drawer learning-drawer';
    learningPanel.id = 'learningDrawer';
    learningPanel.setAttribute('role', 'dialog');
    learningPanel.setAttribute('aria-modal', 'true');
    learningPanel.setAttribute('aria-labelledby', 'learningTitle');
    learningPanel.setAttribute('aria-hidden', 'true');
    learningPanel.inert = true;
    learningPanel.innerHTML = `
      <button class="icon-btn close" type="button" aria-label="关闭学习中心">×</button>
      <div class="kicker">LEARNING SPACE</div>
      <h2 id="learningTitle">学习中心</h2>
      <p class="learning-storage-note">进度与书签仅保存在此浏览器中，不会上传或跨设备同步。清除本站数据后将无法恢复。</p>
      <section class="learning-section" aria-labelledby="learningProgressTitle">
        <div class="learning-section-head">
          <h3 id="learningProgressTitle">学习进度</h3>
          <a href="chapters.html">查看章节 →</a>
        </div>
        <div class="learning-progress">
          <div class="ring" data-ring style="--p:0"><b>0%</b></div>
          <div>
            <strong id="learningProgressLabel">0 / 24 章已完成</strong>
            <p id="learningSkillLabel">能力自评：0 / 32 项</p>
            <a class="chip" id="continueLearning" href="chapters.html">开始学习 →</a>
          </div>
        </div>
      </section>
      <section class="learning-section" aria-labelledby="bookmarkTitle">
        <div class="learning-section-head">
          <h3 id="bookmarkTitle">我的书签</h3>
          <span class="muted mono" id="bookmarkTotal" role="status" aria-live="polite">0 项</span>
        </div>
        <div class="bookmark-list" id="bookmarkList"></div>
      </section>`;
    document.body.append(learningBackdrop, learningPanel);
    $('.close', learningPanel).addEventListener('click', closeLearningPanel);
    learningBackdrop.addEventListener('click', closeLearningPanel);
    learningPanel.addEventListener('click', e => {
      const remove = e.target.closest('[data-unbookmark]');
      if (remove) {
        toggleBookmark(remove.dataset.unbookmark);
        ($('[data-unbookmark]', learningPanel) || $('.close', learningPanel))?.focus();
        return;
      }
      if (e.target.closest('.bookmark-item-link')) closeLearningPanel();
    });
    document.addEventListener('click', e => {
      const button = e.target.closest('[data-bookmark]');
      if (button) toggleBookmark(button.dataset.bookmark);
    });
    updateLearningPanel();
  }
  function openLearningPanel() {
    if (!learningPanel) return;
    closeSearch();
    learningReturnFocus = $('#bookmarkTrig');
    learningPanel.inert = false;
    learningPanel.setAttribute('aria-hidden', 'false');
    learningPanel.classList.add('on');
    learningBackdrop.classList.add('on');
    document.body.classList.add('drawer-open');
    updateLearningPanel();
    $('.close', learningPanel).focus();
  }
  function closeLearningPanel() {
    if (!learningPanel?.classList.contains('on')) return;
    learningPanel.classList.remove('on');
    learningBackdrop.classList.remove('on');
    learningPanel.setAttribute('aria-hidden', 'true');
    learningPanel.inert = true;
    document.body.classList.remove('drawer-open');
    (learningReturnFocus?.isConnected ? learningReturnFocus : $('#bookmarkTrig'))?.focus();
  }

  /* ---------- toast ---------- */
  let toastEl;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(() => toastEl.classList.remove('on'), 1800);
  }

  /* ---------- search ---------- */
  let smEl, smInput, smRes, searchReturnFocus, selIdx = 0, results = [];
  function buildSearch() {
    smEl = document.createElement('div');
    smEl.className = 'sm';
    smEl.setAttribute('role', 'dialog');
    smEl.setAttribute('aria-modal', 'true');
    smEl.setAttribute('aria-label', '站内搜索');
    smEl.setAttribute('aria-hidden', 'true');
    smEl.inert = true;
    smEl.innerHTML = `<div class="sm-box">
        <div class="sm-top">
          <input id="smInput" aria-label="搜索章节、算子和资源" placeholder="搜索：Dispatcher / FA2 / MoE / TileLang …" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="smRes" aria-expanded="true">
          <button class="sm-close" type="button" aria-label="关闭搜索">×</button>
        </div>
        <div class="sm-res" id="smRes" role="listbox" aria-label="搜索结果"></div>
        <div style="padding:10px 20px;font-size:11.5px;color:var(--mut);display:flex;gap:14px" class="mono">
          <span>↑↓ 选择</span><span>Enter 跳转</span><span>Esc 关闭</span></div>
      </div>`;
    document.body.appendChild(smEl);
    smInput = $('#smInput', smEl); smRes = $('#smRes', smEl);
    smEl.addEventListener('click', e => { if (e.target === smEl) closeSearch(); });
    $('.sm-close', smEl).addEventListener('click', closeSearch);
    smInput.addEventListener('input', () => runSearch(smInput.value));
    smInput.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' && results.length) { selIdx = Math.min(selIdx + 1, results.length - 1); paintSel(); e.preventDefault(); }
      if (e.key === 'ArrowUp' && results.length) { selIdx = Math.max(selIdx - 1, 0); paintSel(); e.preventDefault(); }
      if (e.key === 'Enter' && results[selIdx]) {
        e.preventDefault();
        $$('.sm-item', smRes)[selIdx]?.click();
      }
    });
    smRes.addEventListener('click', e => {
      if (e.target.closest('.sm-item')) closeSearch();
    });
  }
  function index() {
    const out = [];
    D.chapters.forEach(c => {
      out.push({
        k: `第 ${c.n} 章`,
        t: c.title,
        d: `${c.tags.join(' · ')} · ${c.level}`,
        href: chapterHref(c.id),
        s: c.title + c.tags.join('')
      });
      c.sections.forEach(section => out.push({
        k: `第 ${c.n} 章 · 第 ${section.n} 节`,
        t: section.t,
        d: c.title,
        href: chapterHref(c.id, section.n),
        s: `${section.n} ${section.t} ${c.title}`
      }));
    });
    D.kernels.forEach(k => out.push({ k: '算子', t: k.name, d: k.sub, href: 'kernel.html#' + k.id, s: k.name + k.sub }));
    D.resources.forEach(r => out.push({ k: '资源', t: r.name, d: r.desc, href: r.url, s: r.name + r.desc + r.cat, ext: 1 }));
    return out;
  }
  const IDX = index();
  function openSearch() {
    closeLearningPanel();
    searchReturnFocus = document.activeElement;
    smEl.inert = false;
    smEl.classList.add('on');
    smEl.setAttribute('aria-hidden', 'false');
    smInput.value = '';
    runSearch('');
    smInput.focus();
  }
  function closeSearch() {
    if (!smEl.classList.contains('on')) return;
    smEl.classList.remove('on');
    smEl.setAttribute('aria-hidden', 'true');
    smEl.inert = true;
    (searchReturnFocus?.isConnected ? searchReturnFocus : $('#searchTrig'))?.focus();
  }
  function runSearch(q) {
    const k = q.trim().toLowerCase();
    results = (k ? IDX.filter(x => (x.t + x.d).toLowerCase().includes(k) || (x.s || '').toLowerCase().includes(k)) : IDX.slice(0, 8)).slice(0, 12);
    selIdx = 0;
    smRes.innerHTML = results.length ? results.map((r, i) => `
      <a class="sm-item ${i === 0 ? 'sel' : ''}" id="sm-item-${i}" role="option" aria-selected="${i === 0}" data-i="${i}" href="${esc(r.href)}"${r.ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>
        <span class="k">${esc(r.k)}</span>
        <div><div class="t">${esc(r.t)}${r.ext ? ' ↗' : ''}</div><div class="d">${esc(r.d)}</div></div>
      </a>`).join('') : `<div style="padding:26px 20px;color:var(--mut);font-size:13px">没有匹配，试试 “GEMM”“PrivateUse1”“MoE”</div>`;
    smInput.setAttribute('aria-activedescendant', results.length ? 'sm-item-0' : '');
  }
  function paintSel() {
    const items = $$('.sm-item', smRes);
    items.forEach((el, i) => {
      const selected = i === selIdx;
      el.classList.toggle('sel', selected);
      el.setAttribute('aria-selected', String(selected));
    });
    const selected = items[selIdx];
    smInput.setAttribute('aria-activedescendant', selected ? selected.id : '');
    if (selected) selected.scrollIntoView({ block: 'nearest' });
  }

  /* ---------- reveal / counters ---------- */
  function observeReveal() {
    if (!('IntersectionObserver' in window)) { $$('.reveal').forEach(el => el.classList.add('in')); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .01, rootMargin: '0px 0px -4% 0px' });
    $$('.reveal').forEach(el => io.observe(el));
    setTimeout(() => $$('.reveal').forEach(el => { const r = el.getBoundingClientRect(); if (r.top < innerHeight * 1.2) el.classList.add('in'); }), 400);
  }
  function countUp() {
    $$('[data-count]').forEach(el => {
      const to = +el.dataset.count, t0 = performance.now(), dur = 1100;
      const step = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(to * e) + (el.dataset.suffix || ''); if (p < 1) requestAnimationFrame(step); };
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) el.textContent = to + (el.dataset.suffix || '');
      else requestAnimationFrame(step);
    });
  }

  /* ---------- copy ---------- */
  function bindCopy(root) {
    $$('[data-copy]', root || document).forEach(b => b.addEventListener('click', () => copyText(b.dataset.copy)));
  }
  async function copyText(text) {
    let clipboardError;
    try {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          toast('已复制');
          return;
        } catch (error) {
          clipboardError = error;
        }
      }
      const active = document.activeElement;
      const field = document.createElement('textarea');
      field.value = text;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      let copied = false;
      try { copied = document.execCommand('copy'); }
      finally {
        field.remove();
        if (active?.isConnected) active.focus();
      }
      if (!copied) throw clipboardError || new Error('Clipboard copy command was rejected');
      toast('已复制');
    } catch (error) {
      console.error('Clipboard copy failed:', error);
      toast('复制失败，请检查浏览器权限或手动复制');
    }
  }

  /* ---------- chapters ---------- */
  function progressSet() {
    const saved = store.get('progress', []);
    const validIds = new Set(D.chapters.map(c => c.id));
    return new Set(Array.isArray(saved) ? saved.filter(id => validIds.has(id)) : []);
  }
  function renderChapterFigure(id, figure) {
    const labels = figure.nodes;
    const splitLabel = label => {
      if (label.includes('|')) return label.split('|');
      const chars = Array.from(label);
      if (chars.length <= 14) return [label];
      const midpoint = Math.ceil(chars.length / 2);
      return [chars.slice(0, midpoint).join(''), chars.slice(midpoint).join('')];
    };
    let drawing;
    if (figure.kind === 'roofline') {
      drawing = `<path class="figure-axis" d="M110 28V210H880"/>
        <path class="figure-curve" d="M150 190L540 58H840"/>
        <text class="figure-label" x="195" y="160">带宽上界</text>
        <text class="figure-label" x="685" y="46">计算峰值</text>
        <circle class="figure-point" cx="420" cy="99" r="9"/>
        <text class="figure-label" x="432" y="96">${esc(labels[1])}</text>
        <text class="figure-small" x="114" y="20">性能</text>
        <text class="figure-small" x="820" y="235">算术强度 →</text>
        <text class="figure-small" x="120" y="229">低</text><text class="figure-small" x="837" y="229">高</text>`;
    } else if (figure.kind === 'matrix') {
      const matrix = (x, y, title, highlight) => `<text class="figure-label" x="${x + 42}" y="${y - 10}" text-anchor="middle">${esc(title)}</text>
        ${Array.from({length: 16}, (_, i) => {
          const cx = x + (i % 4) * 22, cy = y + Math.floor(i / 4) * 22;
          return `<rect class="${highlight && i % 5 === 0 ? 'figure-cell active' : 'figure-cell'}" x="${cx}" y="${cy}" width="19" height="19" rx="3"/>`;
        }).join('')}`;
      drawing = `${matrix(100, 82, labels[0], false)}
        <text class="figure-symbol" x="226" y="134">×</text>
        ${matrix(278, 82, labels[1], false)}
        <path class="figure-arrow" d="M390 132H500"/>
        ${matrix(575, 82, labels[3], true)}
        <text class="figure-label" x="490" y="174" text-anchor="middle">${esc(labels[2])}</text>`;
    } else if (figure.kind === 'stack') {
      const count = labels.length, boxHeight = Math.min(34, 178 / count);
      drawing = labels.map((label, index) => {
        const y = 22 + index * (boxHeight + 4);
        const lines = splitLabel(label);
        return `<rect class="figure-node layer-${index % 4}" x="230" y="${y}" width="500" height="${boxHeight}" rx="7"/>
          <text class="figure-label" x="480" y="${y + boxHeight / 2 + (lines.length > 1 ? -2 : 5)}" text-anchor="middle">${lines.map((line, lineIndex) => `<tspan x="480" dy="${lineIndex ? 14 : 0}">${esc(line)}</tspan>`).join('')}</text>`;
      }).join('');
    } else {
      const count = labels.length, boxWidth = Math.min(190, 820 / count);
      const gap = (920 - count * boxWidth) / (count + 1);
      drawing = labels.map((label, index) => {
        const x = gap + index * (boxWidth + gap), y = figure.kind === 'timeline' ? 77 : 91;
        const lines = splitLabel(label);
        const center = x + boxWidth / 2;
        const text = lines.map((line, lineIndex) => `<tspan x="${center}" dy="${lineIndex ? 16 : 0}">${esc(line)}</tspan>`).join('');
        const arrow = index < count - 1
          ? `<path class="figure-arrow" d="M${x + boxWidth + 3} 121H${x + boxWidth + gap - 5}"/>`
          : '';
        const timeline = figure.kind === 'timeline'
          ? `<rect class="figure-track" x="${x}" y="168" width="${boxWidth}" height="12" rx="6"/><rect class="figure-bar" x="${x}" y="168" width="${boxWidth * (0.48 + 0.1 * (index % 3))}" height="12" rx="6"/>`
          : '';
        return `${arrow}<rect class="figure-node" x="${x}" y="${y}" width="${boxWidth}" height="60" rx="10"/>
          <text class="figure-label" x="${center}" y="${y + (lines.length > 1 ? 24 : 36)}" text-anchor="middle">${text}</text>${timeline}`;
      }).join('');
    }
    return `<figure class="chapter-figure" data-kind="${esc(figure.kind)}">
      <svg viewBox="0 0 960 250" role="img" aria-labelledby="${id}-figure-title ${id}-figure-desc" xmlns="http://www.w3.org/2000/svg">
        <title id="${id}-figure-title">${esc(figure.title)}</title>
        <desc id="${id}-figure-desc">${esc(figure.alt)}</desc>
        ${drawing}
      </svg><figcaption><b>${esc(figure.title)}</b>${esc(figure.caption)}</figcaption>
    </figure>`;
  }
  function renderChapterTable(table) {
    return `<div class="chapter-table-wrap"><table class="chapter-table">
      <caption>${esc(table.caption)}</caption>
      <thead><tr>${table.headers.map(header => `<th scope="col">${esc(header)}</th>`).join('')}</tr></thead>
      <tbody>${table.rows.map(row => `<tr>${row.map((cell, index) => `<${index ? 'td' : 'th'}${index ? '' : ' scope="row"'}>${esc(cell)}</${index ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  }
  function renderTextbookMaterials(content, depth = 4) {
    return `${(content.equations || []).map(equation => `<figure class="book-equation">
      <figcaption>${esc(equation.label)}</figcaption>
      <div class="equation-math"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block">${equation.mathml}</math></div>
      <p>${esc(equation.explanation)}</p>
    </figure>`).join('')}
    ${content.figure ? `<figure class="book-figure">
      <img src="${esc(content.figure.src)}" alt="${esc(content.figure.alt)}" loading="lazy" decoding="async">
      <figcaption>${esc(content.figure.caption)}</figcaption>
    </figure>` : ''}
    ${content.table ? renderChapterTable(content.table) : ''}
    ${(content.workedExamples || []).map(example => `<section class="book-example">
      <h${Math.min(depth + 1, 6)}>${esc(example.title)}</h${Math.min(depth + 1, 6)}>
      <p><b>条件</b>${esc(example.given)}</p>
      <ol>${example.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
      <p><b>结论与边界</b>${esc(example.conclusion)}</p>
    </section>`).join('')}
    ${content.commonErrors ? `<section class="book-callout"><b>常见误判</b><ul>${content.commonErrors.map(error => `<li>${esc(error)}</li>`).join('')}</ul></section>` : ''}`;
  }
  function topicHasFigure(topics, src) {
    return topics.some(topic => topic.figure?.src === src
      || topicHasFigure([...(topic.sections || []), ...(topic.subsectionsContinued || [])], src));
  }
  function renderTextbookTopic(topic, depth = 4) {
    const heading = `h${Math.min(depth, 6)}`;
    const childTopics = [...(topic.sections || []), ...(topic.subsectionsContinued || [])];
    return `<section class="book-topic">
      <${heading}>${esc(topic.heading)}</${heading}>
      ${(topic.paragraphs || []).map(paragraph => `<p>${esc(paragraph)}</p>`).join('')}
      ${renderTextbookMaterials(topic, depth)}
      ${childTopics.map(child => renderTextbookTopic(child, depth + 1)).join('')}
    </section>`;
  }
  function renderTextbookSectionMaterials(section) {
    const figure = section.figure && !topicHasFigure(section.sections, section.figure.src)
      ? section.figure
      : null;
    if (!(section.equations?.length || figure || section.table || section.workedExamples?.length || section.commonErrors?.length)) return '';
    return `<section class="book-topic book-section-materials">${renderTextbookMaterials({ ...section, figure })}</section>`;
  }
  function renderTextbookChapter(book) {
    const glossary = {
      caption: '本章符号与计量口径',
      headers: ['符号', '定义'],
      rows: book.notation
    };
    const sections = book.sections.map(section => `<details class="book-section">
      <summary><span>${esc(section.id)}</span><b>${esc(section.title)}</b><span>展开教材正文</span></summary>
      <div class="book-section-body">
        <p class="book-purpose">${esc(section.purpose)}</p>
        ${section.sections.map(topic => renderTextbookTopic(topic)).join('')}
        ${renderTextbookSectionMaterials(section)}
        ${section.lab ? `<section class="book-lab">
          <h4>${esc(section.lab.title)}</h4><p>${esc(section.lab.goal)}</p>
          ${section.lab.setup ? `<h5>环境与准备</h5><ul>${section.lab.setup.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}
          ${section.lab.commands?.map(command => `<pre class="book-command"><code>${esc(command)}</code></pre>`).join('') || ''}
          <h5>操作步骤</h5><ol>${section.lab.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol>
          ${section.lab.expected ? `<h5>预期观察（不是性能保证）</h5><ul>${section.lab.expected.map(item => `<li>${esc(item)}</li>`).join('')}</ul>` : ''}
          <h5>验收标准</h5><ul>${section.lab.acceptance.map(item => `<li>${esc(item)}</li>`).join('')}</ul>
          ${section.lab.limitations ? `<p class="book-note"><b>实验边界</b>${esc(section.lab.limitations)}</p>` : ''}
        </section>` : ''}
        ${section.exercises?.length ? `<section class="book-exercises">
          <h4>练习与参考解答</h4>
          ${section.exercises.map((exercise, index) => `<details class="book-exercise">
            <summary><span>${String(index + 1).padStart(2, '0')}</span>${esc(exercise.question)}<span>查看解答</span></summary>
            <p>${esc(exercise.answer)}</p>
          </details>`).join('')}
        </section>` : ''}
      </div>
    </details>`).join('');
    const project = book.chapterProject;
    return `<article class="textbook-chapter">
      <header class="textbook-header">
        <p class="textbook-kicker">CHAPTER ${esc(book.chapterId.toUpperCase())} · 深度教材 · 预计 ${esc(book.estimatedStudyHours)} 小时</p>
        <h3>${esc(book.title)}</h3><p class="textbook-subtitle">${esc(book.subtitle)}</p>
        <p>${esc(book.readingGuide)}</p>
      </header>
      ${book.resources?.length ? `<section class="book-resources"><h4>本地实验资源</h4>
        ${book.resources.map(resource => `<a class="chip" href="${esc(resource.path)}" download>${esc(resource.label)}</a><p>${esc(resource.description)}</p>`).join('')}
      </section>` : ''}
      <div class="book-outcomes">
        <section><h4>学习成果</h4><ul>${book.outcomes.map(item => `<li>${esc(item)}</li>`).join('')}</ul></section>
        <section><h4>先修要求与实验条件</h4><ul>${book.prerequisites.map(item => `<li>${esc(item)}</li>`).join('')}</ul></section>
      </div>
      ${book.roadmap?.length ? `<section class="book-roadmap"><h4>本章推理路径</h4>
        <ol>${book.roadmap.map(([label, explanation]) => `<li><b>${esc(label)}</b><span>${esc(explanation)}</span></li>`).join('')}</ol>
      </section>` : ''}
      ${renderChapterTable(glossary)}
      <div class="book-section-list">${sections}</div>
      <section class="book-project">
        <h4>${esc(project.title)}</h4>
        <ul>${project.deliverables.map(item => `<li>${esc(item)}</li>`).join('')}</ul>
        ${renderChapterTable({caption: '综合项目评分量表', headers: ['维度', '权重', '达标证据'], rows: project.rubric})}
      </section>
      <section class="book-references">
        <h4>参考资料与版本说明</h4>
        <ol>${book.references.map(reference => `<li><a href="${esc(reference.url)}" target="_blank" rel="noopener noreferrer">${esc(reference.title)}</a><span>${esc(reference.use)}</span></li>`).join('')}</ol>
        <p>${esc(book.editorialNote)}</p>
      </section>
    </article>`;
  }
  const chapterTextbookCache = new Map();
  const chapterTextbookRequests = new Map();
  async function loadChapterTextbook(chapterId, chapter) {
    const path = window.CHAPTER_TEXTBOOK_INDEX?.[chapterId];
    if (!path) return;
    const panel = $(`[data-chapter-textbook="${chapterId}"]`, chapter);
    if (!panel || panel.dataset.status === 'loaded' || panel.dataset.status === 'loading') return;
    panel.dataset.status = 'loading';
    panel.setAttribute('aria-busy', 'true');
    panel.innerHTML = '<p class="book-loading" role="status">正在加载本章教材正文…</p>';
    try {
      let request = chapterTextbookRequests.get(chapterId);
      if (!request) {
        request = fetch(path).then(response => {
          if (!response.ok) throw new Error(`Chapter content request failed (${response.status}): ${path}`);
          return response.json();
        }).then(book => {
          if (book.chapterId !== chapterId || !Array.isArray(book.sections)) {
            throw new Error(`Invalid textbook payload for ${chapterId}`);
          }
          return book;
        }).finally(() => chapterTextbookRequests.delete(chapterId));
        chapterTextbookRequests.set(chapterId, request);
      }
      const book = chapterTextbookCache.get(chapterId) || await request;
      if (!panel.isConnected) return;
      const chapterData = D.chapters.find(item => item.id === chapterId);
      const expected = chapterData?.sections.map(section => section.n) || [];
      const received = book.sections.map(section => section.id);
      if (expected.length !== received.length || expected.some((id, index) => id !== received[index])) {
        throw new Error(`Textbook section coverage mismatch for ${chapterId}`);
      }
      panel.innerHTML = renderTextbookChapter(book);
      chapterTextbookCache.set(chapterId, book);
      panel.dataset.status = 'loaded';
      panel.setAttribute('aria-busy', 'false');
      $$('details', panel).forEach(detail => detail.addEventListener('toggle', () => {
        if (chapter.classList.contains('open')) {
          const body = $('.ch-body', chapter);
          body.style.maxHeight = body.scrollHeight + 40 + 'px';
        }
      }));
    } catch (error) {
      console.error(`Unable to load chapter textbook ${chapterId}:`, error);
      if (!panel.isConnected) return;
      panel.dataset.status = 'error';
      panel.setAttribute('aria-busy', 'false');
      panel.innerHTML = `<div class="book-load-error" role="alert">
        <p>教材正文加载失败：${esc(error.message || String(error))}</p>
        <button class="chip" type="button" data-textbook-retry>重试加载</button>
      </div>`;
      $('[data-textbook-retry]', panel).addEventListener('click', () => loadChapterTextbook(chapterId, chapter));
    } finally {
      if (chapter.classList.contains('open')) {
        const body = $('.ch-body', chapter);
        body.style.maxHeight = body.scrollHeight + 40 + 'px';
      }
    }
  }
  function renderChapters() {
    const wrap = $('#chapterList'); if (!wrap) return;
    const locationLabel = $('#chapterLocation');
    const setChapterLocation = (chapter, section, warning = false) => {
      if (!locationLabel) return;
      if (!chapter) {
        locationLabel.textContent = '当前位置：请选择章节；展开后可按编号查看小节，分享链接也会保留具体定位。';
        delete locationLabel.dataset.chapter;
        delete locationLabel.dataset.section;
        return;
      }
      const sectionLabel = section ? ` · 第 ${section.n} 节：${section.t}` : '';
      locationLabel.textContent = `${warning ? '链接中的小节编号未找到。' : '当前位置：'}第 ${chapter.n} 章：${chapter.title}${sectionLabel}`;
      locationLabel.dataset.chapter = chapter.id;
      if (section) locationLabel.dataset.section = section.n;
      else delete locationLabel.dataset.section;
    };
    const syncChapterUrl = (chapter, section) => {
      const url = new URL(location.href);
      if (chapter) {
        url.searchParams.set('open', chapter.id);
        if (section) url.searchParams.set('section', section.n);
        else url.searchParams.delete('section');
        url.hash = section ? sectionAnchorId(section.n) : chapter.id;
      } else {
        url.searchParams.delete('open');
        url.searchParams.delete('section');
        if (/^#(?:c\d+|section-\d+-\d+)$/.test(url.hash)) url.hash = 'chapter-catalog';
      }
      history.replaceState(history.state, '', url);
    };
    let filterPart = 'all';
    const build = (preserveOpen = false) => {
      const openIds = new Set(preserveOpen ? $$('.chapter.open', wrap).map(ch => ch.dataset.id) : []);
      const openSections = new Set(preserveOpen ? $$('.lesson[open]', wrap).map(lesson => lesson.dataset.section) : []);
      const done = progressSet();
      const bookmarks = bookmarkSet();
      const list = D.chapters.filter(c => filterPart === 'all' || c.part === filterPart);
      wrap.innerHTML = list.map(c => `
        <article class="chapter" id="${c.id}" data-id="${c.id}">
          <button class="ch-head" type="button" aria-expanded="false" aria-controls="${c.id}-panel">
            <span class="ch-n">${String(c.n).padStart(2, '0')}</span>
            <span class="ch-title">${esc(c.title)}
              <span class="tag ${c.level.toLowerCase()}">${c.level}</span>
              ${done.has(c.id) ? '<span class="tag" style="color:var(--ok);border-color:rgba(74,222,128,.4)">已完成</span>' : ''}
            </span>
            <span class="ch-meta"><span class="tag">${c.cards}</span><span class="tag">${c.time}</span></span>
            <span class="ch-toggle">▾</span>
          </button>
          <div class="ch-body" id="${c.id}-panel" aria-hidden="true" inert>
            <div class="ch-inner">
              <nav class="chapter-section-nav" aria-label="第 ${c.n} 章小节目录">
                <b>本章小节</b>
                <div>${c.sections.map(section => `<a data-section="${esc(section.n)}" href="${esc(chapterHref(c.id, section.n))}">${esc(section.n)} · ${esc(section.t)}</a>`).join('')}</div>
              </nav>
              ${(() => {
                const guide = window.CHAPTER_GUIDES[c.id];
                const bridge = window.CHAPTER_BRIDGES[c.id];
                const figure = window.CHAPTER_FIGURES[c.id];
                const equation = window.CHAPTER_EQUATIONS[c.id];
                const table = window.CHAPTER_TABLES[c.id];
                const quiz = window.CHAPTER_QUIZZES[c.id];
                if (!guide) throw new Error(`Missing chapter guide for ${c.id}`);
                if (!bridge) throw new Error(`Missing learning bridge for ${c.id}`);
                if (!figure || !equation || !table || !quiz) throw new Error(`Missing teaching material for ${c.id}`);
                return `<section class="chapter-guide" aria-label="本章学习与实验指南">
                  <div class="guide-goal"><b>学习目标</b><p>${esc(guide.goal)}</p></div>
                  <div class="guide-lab"><b>实验步骤</b><ol>${guide.steps.map(step => `<li>${esc(step)}</li>`).join('')}</ol></div>
                  <div class="guide-bridge"><b>前置依赖</b><p>${esc(bridge.prereq)}</p><b>知识衔接</b><p>${esc(bridge.bridge)}</p></div>
                  <div class="guide-result"><b>交付物</b><p>${esc(guide.output)}</p><b>边界提醒</b><p>${esc(guide.caution)}</p></div>
                  <div class="guide-protocol"><b>实验记录规范</b><p>记录设备型号与拓扑、驱动/固件、编译器和框架版本、完整命令与编译参数、输入 shape/dtype/stride、随机种子、预热与重复次数、原始样本、正确性容差及 profiler 配置。将首次编译/分配与稳态分开；不得把本页演示值写成目标设备实测结果。</p></div>
                  <nav class="guide-refs" aria-label="本章一手参考资料"><b>一手资料</b>${guide.refs.map(([title, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>`).join('')}</nav>
                </section>`;
              })()}
              ${window.CHAPTER_TEXTBOOK_INDEX?.[c.id] ? `<div class="chapter-textbook-slot" data-chapter-textbook="${c.id}" data-status="idle" aria-live="polite">
                <p>展开章节时加载独立教材正文；包含逐节推导、实验方案、练习和参考解答。</p>
              </div>` : ''}
              ${(() => {
                const figure = window.CHAPTER_FIGURES[c.id];
                const equation = window.CHAPTER_EQUATIONS[c.id];
                const table = window.CHAPTER_TABLES[c.id];
                const quiz = window.CHAPTER_QUIZZES[c.id];
                return `<section class="chapter-teaching" aria-label="本章图示、公式与自测">
                  ${renderChapterFigure(c.id, figure)}
                  <section class="equation-card" aria-label="关键公式">
                    <h3>${esc(equation.label)}</h3>
                    <div class="equation-math"><math xmlns="http://www.w3.org/1998/Math/MathML" display="block">${equation.math}</math></div>
                    <p>${esc(equation.note)}</p>
                  </section>
                  ${renderChapterTable(table)}
                  <section class="chapter-quiz" aria-label="本章自测">
                    <h3>自测与答案</h3>
                    ${quiz.map(([question, answer], index) => `<details class="quiz-item">
                      <summary><span>${String(index + 1).padStart(2, '0')}</span>${esc(question)}<span class="quiz-cue">展开解析</span></summary>
                      <p>${esc(answer)}</p>
                    </details>`).join('')}
                  </section>
                </section>`;
              })()}
              <div class="sec-list">${c.sections.map(s => {
                const lesson = window.LESSONS[s.n];
                if (!lesson) throw new Error(`Missing lesson content for section ${s.n}`);
                const depth = window.LESSON_DEPTH[s.n];
                if (!depth) throw new Error(`Missing technical deep dive for section ${s.n}`);
                const example = window.LESSON_EXAMPLES[s.n];
                if (!example) throw new Error(`Missing worked example for section ${s.n}`);
                return `<details class="lesson" id="${sectionAnchorId(s.n)}" data-section="${esc(s.n)}" data-chapter-label="第 ${c.n} 章 · ${esc(c.title)}">
                  <summary><span class="sn">${s.n}</span><span class="lesson-title">${esc(s.t)}</span><span class="lesson-cue">推导与实践</span></summary>
                  <div class="lesson-body">
                    <p>${esc(lesson.body)}</p>
                    <p><b>技术拆解</b>${esc(depth)}</p>
                    <p><b>算例 / 工程案例</b>${esc(example)}</p>
                    <p><b>实践路径</b>${esc(lesson.practice)}</p>
                    <p><b>验收要点</b>${esc(lesson.check)}</p>
                  </div>
                </details>`;
              }).join('')}</div>
              <div class="gate"><b>章门</b> · ${esc(c.gate)}</div>
              <div class="chapter-actions">
                <button class="chip ${done.has(c.id) ? 'on' : ''}" type="button" aria-label="${done.has(c.id) ? '取消' : '标记'}第 ${c.n} 章${done.has(c.id) ? '已完成' : '为已完成'}" aria-pressed="${done.has(c.id)}" data-mark="${c.id}" style="display:inline-flex;gap:8px;align-items:center">
                  <span aria-hidden="true">${done.has(c.id) ? '✓' : '○'}</span> ${done.has(c.id) ? '取消已完成' : '标记为已完成'}
                </button>
                ${bookmarkControl('chapter:' + c.id, `第 ${c.n} 章：${c.title}`, bookmarks)}
                <a class="chip" href="kernel.html">去算子页看对应实验 →</a>
                <a class="chip" href="resources.html">相关开源资源 →</a>
              </div>
            </div>
          </div>
        </article>`).join('');
      openSections.forEach(section => {
        const lesson = $(`.lesson[data-section="${section}"]`, wrap);
        if (lesson) lesson.open = true;
      });
      openIds.forEach(id => {
        const ch = $(`#${id}`, wrap);
        if (!ch) return;
        ch.classList.add('open');
        const head = $('.ch-head', ch), body = $('.ch-body', ch);
        head.setAttribute('aria-expanded', 'true');
        body.setAttribute('aria-hidden', 'false');
        body.removeAttribute('inert');
        body.style.maxHeight = body.scrollHeight + 40 + 'px';
        loadChapterTextbook(id, ch);
      });
      $$('.chapter', wrap).forEach(ch => {
        const head = $('.ch-head', ch), body = $('.ch-body', ch);
        head.addEventListener('click', () => {
          const open = ch.classList.toggle('open');
          body.style.maxHeight = open ? body.scrollHeight + 40 + 'px' : '0px';
          body.setAttribute('aria-hidden', String(!open));
          body.toggleAttribute('inert', !open);
          head.setAttribute('aria-expanded', String(open));
          if (open) {
            const chapter = D.chapters.find(item => item.id === ch.dataset.id);
            setChapterLocation(chapter, null);
            syncChapterUrl(chapter, null);
            loadChapterTextbook(ch.dataset.id, ch);
          } else if (locationLabel?.dataset.chapter === ch.dataset.id) {
            setChapterLocation(null, null);
            syncChapterUrl(null, null);
          }
        });
      });
      $$('.chapter-section-nav a', wrap).forEach(link => link.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const chapterElement = link.closest('.chapter');
        const lesson = chapterElement && $(`#${sectionAnchorId(link.dataset.section)}`, chapterElement);
        if (!chapterElement || !lesson) return;
        event.preventDefault();
        lesson.open = true;
        const chapter = D.chapters.find(item => item.id === chapterElement.dataset.id);
        const section = chapter?.sections.find(item => item.n === lesson.dataset.section);
        if (chapter && section) {
          setChapterLocation(chapter, section);
          syncChapterUrl(chapter, section);
        }
        requestAnimationFrame(() => {
          const summary = $('summary', lesson);
          summary.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
          summary.focus({ preventScroll: true });
        });
      }));
      $$('details', wrap).forEach(detail => detail.addEventListener('toggle', () => {
        const chapter = detail.closest('.chapter.open');
        if (chapter) {
          const body = $('.ch-body', chapter);
          body.style.maxHeight = body.scrollHeight + 40 + 'px';
          if (detail.matches('.lesson') && detail.open) {
            const chapterData = D.chapters.find(item => item.id === chapter.dataset.id);
            const section = chapterData?.sections.find(item => item.n === detail.dataset.section);
            if (section) {
              setChapterLocation(chapterData, section);
              syncChapterUrl(chapterData, section);
            }
          } else if (detail.matches('.lesson') && !detail.open &&
              locationLabel?.dataset.chapter === chapter.dataset.id &&
              locationLabel?.dataset.section === detail.dataset.section) {
            const chapterData = D.chapters.find(item => item.id === chapter.dataset.id);
            setChapterLocation(chapterData, null);
            syncChapterUrl(chapterData, null);
          }
        }
      }));
      $$('[data-mark]', wrap).forEach(el => el.addEventListener('click', () => {
        const s = progressSet(); const id = el.dataset.mark;
        s.has(id) ? s.delete(id) : s.add(id); store.set('progress', [...s]);
        build(true); updateProgressRing();
        $(`[data-mark="${id}"]`, wrap)?.focus();
      }));
    };
    $$('.chip[data-part]').forEach(b => b.addEventListener('click', () => {
      $$('.chip[data-part]').forEach(x => {
        x.classList.remove('on');
        x.setAttribute('aria-pressed', 'false');
      });
      b.classList.add('on');
      b.setAttribute('aria-pressed', 'true');
      filterPart = b.dataset.part;
      build();
      setChapterLocation(null, null);
      syncChapterUrl(null, null);
    }));
    build();
    const params = new URLSearchParams(location.search);
    const requestedChapter = D.chapters.find(chapter => chapter.id === params.get('open'));
    const hashId = location.hash.slice(1);
    const hashSection = D.chapters.flatMap(chapter => chapter.sections.map(section => ({ chapter, section })))
      .find(item => sectionAnchorId(item.section.n) === hashId);
    const sectionId = params.get('section');
    const requestedSection = sectionId
      ? D.chapters.flatMap(chapter => chapter.sections.map(section => ({ chapter, section })))
        .find(item => item.section.n === sectionId)
      : hashSection;
    const chapter = requestedSection?.chapter || requestedChapter;
    const el = chapter ? document.getElementById(chapter.id) : null;
    if (el) {
      el.classList.add('open');
      const head = $('.ch-head', el), body = $('.ch-body', el);
      body.style.maxHeight = body.scrollHeight + 40 + 'px';
      body.setAttribute('aria-hidden', 'false');
      body.removeAttribute('inert');
      head.setAttribute('aria-expanded', 'true');
      const lesson = requestedSection ? $(`#${sectionAnchorId(requestedSection.section.n)}`, el) : null;
      if (lesson) lesson.open = true;
      setChapterLocation(
        chapter,
        requestedSection?.section || null,
        Boolean(sectionId && !requestedSection)
      );
      const loadRequest = loadChapterTextbook(chapter.id, el);
      const scrollTarget = lesson ? $('summary', lesson) : head;
      Promise.resolve(loadRequest).then(() => requestAnimationFrame(() => {
        scrollTarget.scrollIntoView({
          block: 'start',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
        });
        scrollTarget.focus({ preventScroll: true });
      }));
    } else if (params.has('open')) {
      if (locationLabel) locationLabel.textContent = `未找到章节「${params.get('open')}」，请使用下方目录选择章节。`;
    } else {
      setChapterLocation(null, null);
    }
    window.addEventListener('resize', () => {
      $$('.chapter.open', wrap).forEach(ch => {
        const body = $('.ch-body', ch);
        body.style.maxHeight = body.scrollHeight + 40 + 'px';
      });
    });
  }
  function updateProgressRing() {
    const rings = $$('[data-ring]'); if (!rings.length) return;
    const completed = progressSet();
    const done = completed.size, total = D.chapters.length, p = Math.round(done / total * 100);
    rings.forEach(r => { r.style.setProperty('--p', p); $('b', r).textContent = p + '%'; });
    const lab = $('#ringLabel'); if (lab) lab.textContent = `${done} / ${total} 章已完成`;
    const learningLabel = $('#learningProgressLabel');
    if (learningLabel) learningLabel.textContent = `${done} / ${total} 章已完成`;
    const next = D.chapters.find(chapter => !completed.has(chapter.id));
    const continueLink = $('#continueLearning');
    if (continueLink) {
      continueLink.href = next ? chapterHref(next.id, next.sections[0]?.n) : 'chapters.html#chapter-catalog';
      continueLink.textContent = next ? `继续：第 ${next.n} 章 · ${next.sections[0]?.n} →` : '全部完成 · 回顾章节 →';
    }
  }
  function skillProgress(saved = store.get('skills', {})) {
    const values = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
    const total = D.skills.reduce((sum, skill) => sum + skill.levels.length, 0);
    const done = D.skills.reduce((sum, skill, index) => sum + skill.levels.filter((_, level) => values[index + '-' + level]).length, 0);
    return { done, total, percent: total ? Math.round(done / total * 100) : 0 };
  }

  /* ---------- kernel page ---------- */
  function renderKernels() {
    const tabs = $('#kTabs'), panel = $('#kPanel'); if (!tabs) return;
    tabs.innerHTML = D.kernels.map((k, i) => `<button type="button" data-k="${k.id}" class="${i === 0 ? 'on' : ''}" aria-pressed="${i === 0}">${esc(k.name)}</button>`).join('');
    const paint = (id) => {
      const k = D.kernels.find(x => x.id === id) || D.kernels[0];
      const bookmarks = bookmarkSet();
      panel.innerHTML = `
        <div class="grid g2" style="align-items:start">
          <div>
            <div class="kicker">${esc(k.name)}</div>
            <h2 style="margin:10px 0 8px">${esc(k.sub)}</h2>
            <p class="lead" style="margin:0 0 18px">${esc(k.peak)}</p>
            <div class="badge-row"><span class="badge acc mono">${esc(k.shape)}</span><span class="badge mono">阶梯 · % of peak</span></div>
            <div class="kernel-actions">${bookmarkControl('kernel:' + k.id, k.name, bookmarks)}</div>
            <div class="ladder" style="margin-top:22px">
              ${k.ladder.map((r, i) => `
                <button type="button" class="rung" data-rung aria-expanded="false">
                  <span class="rn">${i + 1}. ${esc(r.n)}</span>
                  <span class="bar"><span class="fill" data-w="${Math.min(100, r.pct / Math.max(...k.ladder.map(x => x.pct)) * 100)}"></span></span>
                  <span class="px">${r.pct}%</span>
                  <span class="rung-note">${esc(r.note)}</span>
                </button>`).join('')}
            </div>
            <div class="codebox" style="margin-top:22px">
              <header><span>核心代码</span><button class="copy" data-copy="${esc(k.code)}">复制</button></header>
              <pre>${esc(k.code)}</pre>
            </div>
            <div style="margin-top:16px"><a class="btn btn-ghost" href="${k.link}" target="_blank" rel="noopener">官方实现参考 ↗</a></div>
          </div>
          <div>
            <div class="card">
              <div class="num">PITFALLS</div>
              <h3 style="margin:10px 0 12px">踩坑清单</h3>
              <ul style="margin:0;padding-left:18px;color:var(--txt-2);font-size:13.6px;display:grid;gap:9px">
                ${k.pits.map(p => `<li>${esc(p)}</li>`).join('')}
              </ul>
            </div>
            <div class="card" style="margin-top:16px">
              <div class="num">HOW TO READ</div>
              <h3 style="margin:10px 0 10px">这张表怎么用</h3>
              <p>不要看最高那一格，看<b style="color:var(--txt)">相邻两级的增量</b>：增量突然变小的那一级，就是该卡的瓶颈位置。把它和 <a style="color:var(--acc)" href="chapters.html?open=c01&amp;section=1.1#section-1-1">第 1.1 节 Roofline</a> 一起看，才知道是算力到顶还是带宽到顶。</p>
            </div>
            <div class="notice" style="margin-top:16px"><div><b>口径</b><div style="margin-top:6px">百分比为同一卡、同一精度、同一 shape 下相对该基线实现的比值；换卡换形状都必须重测，不可跨卡比较。</div></div></div>
          </div>
        </div>`;
      $$('.rung', panel).forEach(r => r.addEventListener('click', () => {
        const open = r.classList.toggle('open');
        r.setAttribute('aria-expanded', String(open));
      }));
      requestAnimationFrame(() => $$('.fill', panel).forEach((f, i) => {
        const setWidth = () => { f.style.width = f.dataset.w + '%'; };
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) setWidth();
        else setTimeout(setWidth, 80 + i * 90);
      }));
      bindCopy(panel);
    };
    tabs.addEventListener('click', e => {
      const b = e.target.closest('button[data-k]'); if (!b) return;
      $$('button', tabs).forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
      paint(b.dataset.k); history.replaceState(null, '', '#' + b.dataset.k);
    });
    const hash = location.hash.replace('#', '');
    const start = D.kernels.some(k => k.id === hash) ? hash : D.kernels[0].id;
    $$('button', tabs).forEach(x => {
      const active = x.dataset.k === start;
      x.classList.toggle('on', active);
      x.setAttribute('aria-pressed', String(active));
    });
    paint(start);
    $$('.chip[data-kjump]').forEach(c => c.addEventListener('click', () => {
      $$('button', tabs).forEach(x => {
        const active = x.dataset.k === c.dataset.kjump;
        x.classList.toggle('on', active);
        x.setAttribute('aria-pressed', String(active));
      });
      paint(c.dataset.kjump);
      $('#kPanel').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }));
  }

  /* ---------- bench ---------- */
  function renderBench() {
    const body = $('#benchBody'); if (!body) return;
    const state = { card: 'all', dtype: 'all', op: 'all', q: '', sort: 'pct', dir: -1 };
    let visibleRows = [];
    const collator = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' });
    const uniq = k => [...new Set(D.bench.map(r => r[k]))];
    const sel = (id, key, label) => {
      const el = $('#' + id); if (!el) return;
      el.innerHTML = `<option value="all">全部${label}</option>` + uniq(key).map(v => `<option value="${v}">${v}</option>`).join('');
      el.setAttribute('aria-label', `按${label}筛选`);
      el.addEventListener('change', () => { state[key === 'card' ? 'card' : key] = el.value; paint(); });
    };
    sel('fCard', 'card', '卡型'); sel('fDtype', 'dtype', '精度'); sel('fOp', 'op', '算子');
    const q = $('#fQ');
    if (q) {
      q.setAttribute('aria-label', '搜索跑分记录');
      q.addEventListener('input', () => { state.q = q.value.trim().toLowerCase(); paint(); });
    }
    $$('th[data-sort]').forEach(th => th.addEventListener('click', () => {
      const k = th.dataset.sort;
      state.dir = state.sort === k ? -state.dir : -1; state.sort = k; paint();
    }));
    function updateSortHeaders() {
      $$('th[data-sort]').forEach(th => {
        const active = th.dataset.sort === state.sort;
        th.setAttribute('aria-sort', active ? (state.dir === 1 ? 'ascending' : 'descending') : 'none');
        const button = $('button', th);
        if (button) button.textContent = th.dataset.label + (active ? (state.dir === 1 ? ' ↑' : ' ↓') : '');
      });
    }
    function paint() {
      let rows = D.bench.filter(r =>
        (state.card === 'all' || r.card === state.card) &&
        (state.dtype === 'all' || r.dtype === state.dtype) &&
        (state.op === 'all' || r.op === state.op) &&
        (!state.q || Object.values(r).join(' ').toLowerCase().includes(state.q)));
      rows.sort((a, b) => {
        const av = a[state.sort], bv = b[state.sort];
        const order = typeof av === 'number' && typeof bv === 'number' ? av - bv : collator.compare(String(av), String(bv));
        return order * state.dir;
      });
      visibleRows = rows;
      const maxPct = Math.max(...D.bench.map(r => r.pct));
      body.innerHTML = rows.map(r => `
        <tr>
          <td>${esc(r.op)}</td>
          <td class="mono">${esc(r.card)}</td>
          <td>${esc(r.dtype)}</td>
          <td class="mono" style="color:var(--mut)">${esc(r.shape)}</td>
          <td>${esc(r.impl)}</td>
          <td class="num">${r.ms.toFixed(2)}</td>
          <td class="num">${r.pct.toFixed(1)}%</td>
          <td><span class="mini"><i style="width:${Math.min(100, r.pct / maxPct * 100)}%"></i></span></td>
        </tr>`).join('') || `<tr><td colspan="8" style="padding:30px;color:var(--mut)">没有匹配结果</td></tr>`;
      const cnt = $('#benchCount'); if (cnt) cnt.textContent = rows.length + ' 条';
      updateSortHeaders();
    }
    paint();
    const dl = $('#csvBtn');
    if (dl) dl.addEventListener('click', () => {
      const fields = ['op', 'card', 'dtype', 'shape', 'impl', 'ms', 'pct'];
      const csvCell = value => {
        let text = String(value ?? '');
        if (/^[\t\r ]*[=+\-@]/.test(text)) text = "'" + text;
        return '"' + text.replace(/"/g, '""') + '"';
      };
      const csv = [fields, ...visibleRows.map(row => fields.map(field => row[field]))]
        .map(row => row.map(csvCell).join(',')).join('\r\n');
      const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'cudabook-bench.csv'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast(`已导出当前筛选的 ${visibleRows.length} 条记录`);
    });
  }

  /* ---------- matrix ---------- */
  function renderMatrix() {
    const env = $('#envBody'); if (env) {
      env.innerHTML = D.matrix.rows.map(r => `<tr><th scope="row" class="mono">${esc(r.name)}</th>${r.cells.map(c => `<td><span class="cell ${c}" title="${esc(D.matrix.notes[c])}">${esc(D.matrix.notes[c])}</span></td>`).join('')}</tr>`).join('');
      const head = $('#envHead'); if (head) head.innerHTML = `<th scope="col">框架 / 工具</th>${D.matrix.cols.map(c => `<th scope="col">${esc(c)}</th>`).join('')}`;
    }
    const sk = $('#skillBox'); if (sk) {
      const loaded = store.get('skills', {});
      const saved = loaded && typeof loaded === 'object' && !Array.isArray(loaded) ? loaded : {};
      const paint = () => {
        sk.innerHTML = D.skills.map((s, si) => `
          <div class="skill-row">
            <span>${esc(s.name)}</span>
            ${s.levels.map((lv, li) => `<button type="button" class="skill-box ${saved[si + '-' + li] ? 'on' : ''}" data-s="${si}-${li}" aria-label="${esc(s.name)}：${esc(lv)}" aria-pressed="${Boolean(saved[si + '-' + li])}" title="${esc(lv)}">✓</button>`).join('')}
          </div>`).join('');
        $$('.skill-box', sk).forEach(b => b.addEventListener('click', () => {
          const key = b.dataset.s; saved[key] = !saved[key]; store.set('skills', saved); paint(); ring();
          $(`.skill-box[data-s="${key}"]`, sk)?.focus();
        }));
        ring();
      };
      const ring = () => {
        const { done, total, percent } = skillProgress(saved);
        const r = $('#skillRing'); if (r) { r.style.setProperty('--p', percent); $('b', r).textContent = percent + '%'; }
        const l = $('#skillLabel'); if (l) l.textContent = done + ' / ' + total + ' 项';
        const learningLabel = $('#learningSkillLabel');
        if (learningLabel) learningLabel.textContent = `能力自评：${done} / ${total} 项（${percent}%）`;
      };
      paint();
    }
  }

  /* ---------- resources ---------- */
  function renderResources() {
    const wrap = $('#resList'); if (!wrap) return;
    const cats = [...new Set(D.resources.map(r => r.cat))];
    const chips = $('#resCats');
    const count = $('#resCount');
    const clear = $('#resClear');
    const inp = $('#resQ');
    chips.innerHTML = `<button type="button" class="chip on" data-c="all" aria-pressed="true">全部 ${D.resources.length}</button>` +
      cats.map(c => {
        const categoryCount = D.resources.filter(r => r.cat === c).length;
        return `<button type="button" class="chip" data-c="${esc(c)}" aria-pressed="false">${esc(c)} ${categoryCount}</button>`;
      }).join('');
    let cat = 'all', q = '';
    const paint = () => {
      const bookmarks = bookmarkSet();
      const rows = D.resources.filter(r => (cat === 'all' || r.cat === cat) && (!q || (r.name + r.desc + r.cat).toLowerCase().includes(q)));
      wrap.innerHTML = rows.map(r => `
        <div class="res">
          <div>
            <div class="n">${esc(r.name)} <span class="tag">${esc(r.ch)}</span></div>
            <div class="d">${esc(r.desc)}</div>
            <div class="u">${esc(r.url)}</div>
          </div>
          <div class="res-actions">
            ${bookmarkControl('resource:' + r.url, r.name, bookmarks)}
            <a class="chip" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">打开 ↗</a>
            <button type="button" class="chip" data-copy="${esc(r.url)}">复制链接</button>
          </div>
        </div>`).join('') || `<div style="padding:30px;color:var(--mut)">没有匹配资源</div>`;
      if (count) count.textContent = `显示 ${rows.length} / ${D.resources.length} 条`;
      if (clear) clear.hidden = !q;
      bindCopy(wrap);
    };
    chips.addEventListener('click', e => {
      const b = e.target.closest('.chip[data-c]'); if (!b) return;
      $$('.chip[data-c]', chips).forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); cat = b.dataset.c; paint();
    });
    if (inp) inp.addEventListener('input', () => { q = inp.value.trim().toLowerCase(); paint(); });
    if (clear) clear.addEventListener('click', () => {
      if (inp) inp.value = '';
      q = '';
      paint();
      inp?.focus();
    });
    paint();
  }

  /* ---------- home ---------- */
  function renderHome() {
    const resourceCount = D.resources.length;
    const statCounts = {
      chapters: D.chapters.length,
      layers: D.layers.length,
      kernels: D.kernels.length,
      resources: resourceCount
    };
    $$('[data-stat]').forEach(stat => {
      const count = statCounts[stat.dataset.stat];
      const value = $('b[data-count]', stat);
      if (value && Number.isInteger(count)) value.dataset.count = String(count);
      if (value) stat.setAttribute('aria-label', `${count} ${stat.dataset.stat === 'chapters' ? '章课程目录' : stat.dataset.stat === 'layers' ? '层软件栈导航' : stat.dataset.stat === 'kernels' ? '类算子实验' : '条开源资源与官方文档'}`);
    });
    $$('[data-count-resource]').forEach(el => { el.dataset.count = String(resourceCount); });
    const resourceHeading = $('#resourceHeading');
    if (resourceHeading) resourceHeading.textContent = `${resourceCount} 条精选资源入口`;
    const lm = $('#layerMap');
    if (lm) {
      lm.innerHTML = D.layers.map(l => `<a class="layer reveal" href="${esc(chapterHref(l.ch, l.section))}" aria-label="${esc(l.lv)} ${esc(l.nm)}，第 ${esc(l.section)} 节">
        <div class="lv">${l.lv}</div><div class="nm">${esc(l.nm)}</div><div class="ds">${esc(l.ds)} · ${esc(l.section)} →</div></a>`).join('');
    }
    const pg = $('#partGrid');
    if (pg) {
      pg.innerHTML = D.parts.map(p => {
        const chs = D.chapters.filter(c => c.part === p.id);
        const hours = chs.reduce((a, c) => a + (parseInt(c.time, 10) || 0), 0);
        if (!chs.length) return '';
        return `<a class="card reveal" href="${esc(chapterHref(chs[0].id, chs[0].sections[0]?.n))}">
          <div class="num" style="color:${p.color}">PART ${p.range}</div>
          <h3 style="margin:10px 0 6px">${esc(p.name)}</h3>
          <p>${esc(p.desc)}</p>
          <div style="margin-top:14px;display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <span class="tag mono">CH ${chs[0].n}–${chs[chs.length - 1].n} · ${chs.length} 章</span>
            <span class="tag mono">≈ ${hours} h</span>
            ${chs.slice(0, 2).map(c => `<span class="tag">${esc(c.title.length > 10 ? c.title.slice(0, 10) + '…' : c.title)}</span>`).join('')}
            ${chs.length > 2 ? `<span class="tag">+${chs.length - 2}</span>` : ''}
          </div>
        </a>`;
      }).join('');
    }
    const feat = $('#featCh');
    if (feat) {
      const featured = [
        ['c06', '6.10'], ['c09', '9.3'], ['c16', '16.5'],
        ['c22', '22.1'], ['c11', '11.6'], ['c19', '19.1']
      ];
      feat.innerHTML = featured.map(([id, sectionId]) => {
        const c = D.chapters.find(x => x.id === id);
        if (!c) return '';
        const section = c.sections.find(item => item.n === sectionId);
        return `<a class="card reveal" href="${esc(chapterHref(c.id, sectionId))}">
          <div class="num">CH ${String(c.n).padStart(2, '0')} · ${c.level}</div>
          <h3 style="margin:10px 0 8px">${esc(c.title)}</h3>
          ${section ? `<p class="featured-section">${esc(section.n)} · ${esc(section.t)}</p>` : ''}
          <p>${esc(c.gate)}</p>
          <div style="margin-top:14px"><span class="tag">${c.time}</span> <span class="tag">${c.cards}</span></div>
        </a>`;
      }).join('');
    }
    const rl = $('#resTeaser');
    if (rl) {
      rl.innerHTML = D.resources.slice(0, 6).map(r => `<a class="res reveal" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">
        <div><div class="n">${esc(r.name)}</div><div class="d">${esc(r.desc)}</div></div><div class="u">↗</div></a>`).join('');
    }
  }

  /* ---------- boot ---------- */
  function boot() {
    initTheme();
    buildHeader();
    buildFooter();
    buildSearch();
    buildLearningPanel();
    bindCopy();
    const p = PAGE;
    if (p === 'home') renderHome();
    if (p === 'chapters') { renderChapters(); updateProgressRing(); }
    if (p === 'kernel') renderKernels();
    if (p === 'bench') renderBench();
    if (p === 'matrix') renderMatrix();
    if (p === 'resources') renderResources();
    observeReveal();
    countUp();
    document.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
      if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName) && !document.activeElement.isContentEditable) { e.preventDefault(); openSearch(); }
      if (smEl.classList.contains('on') && e.key === 'Tab') {
        const focusable = $$('input, a[href], button', smEl).filter(el => !el.disabled);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
      if (learningPanel?.classList.contains('on') && e.key === 'Tab') {
        const focusable = $$('a[href], button', learningPanel).filter(el => !el.disabled);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
      if (e.key === 'Escape') { closeSearch(); closeLearningPanel(); }
    });
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
