/* ================= CudaBook App ================= */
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
          <a class="brand" href="index.html"><span class="mark">CB</span><span>Cuda<span class="grad">Book</span></span></a>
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
    const shareData = { title: document.title, text: 'CudaBook · 算子算法与大模型系统性能', url: location.href };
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
          <div>
            <div class="brand" style="margin-bottom:10px"><span class="mark">CB</span><span>Cuda<span class="grad">Book</span></span></div>
            <p style="margin:0;max-width:30ch">算子算法与大模型系统性能 · 24 章体系 · 演示数据明确标注，实测数据记录口径。</p>
          </div>
          <div>
            <h4>体系</h4>
            <a href="chapters.html">24 章目录</a><a href="kernel.html">算子实验</a><a href="matrix.html">环境矩阵</a>
          </div>
          <div>
            <h4>数据</h4>
            <a href="bench.html">跑分库</a><a href="resources.html">开源资源</a><a href="chapters.html?open=c16">底层入口</a>
          </div>
          <div>
            <h4>联系与说明</h4>
            <p style="margin:0;font-size:12.5px">独立技术笔记站，与 NVIDIA 无隶属或授权关系。CUDA 为 NVIDIA 商标，本站仅指其技术后端。</p>
            <p style="margin:10px 0 0;font-size:12.5px">开源协作与内容反馈：<a class="ftr-contact" href="mailto:ascend@gudabook.com">ascend@gudabook.com</a></p>
          </div>
        </div>
        <div class="ftr-btm">
          <span>© 2026 CudaBook · 开源 GPU 技术知识库</span>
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
        desc: c.gate,
        href: `chapters.html?open=${encodeURIComponent(c.id)}`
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
    D.chapters.forEach(c => out.push({ k: '第 ' + c.n + ' 章', t: c.title, d: c.tags.join(' · ') + ' · ' + c.level, href: 'chapters.html?open=' + c.id, s: c.title + c.tags.join('') + c.sections.map(x => x.t).join('') }));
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
  function renderChapters() {
    const wrap = $('#chapterList'); if (!wrap) return;
    let filterPart = 'all';
    const build = (preserveOpen = false) => {
      const openIds = new Set(preserveOpen ? $$('.chapter.open', wrap).map(ch => ch.dataset.id) : []);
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
              <ul class="sec-list">${c.sections.map(s => `<li><span class="sn">${s.n}</span><span>${esc(s.t)}</span></li>`).join('')}</ul>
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
      openIds.forEach(id => {
        const ch = $(`#${id}`, wrap);
        if (!ch) return;
        ch.classList.add('open');
        const head = $('.ch-head', ch), body = $('.ch-body', ch);
        head.setAttribute('aria-expanded', 'true');
        body.setAttribute('aria-hidden', 'false');
        body.removeAttribute('inert');
        body.style.maxHeight = body.scrollHeight + 40 + 'px';
      });
      $$('.chapter', wrap).forEach(ch => {
        const head = $('.ch-head', ch), body = $('.ch-body', ch);
        head.addEventListener('click', () => {
          const open = ch.classList.toggle('open');
          body.style.maxHeight = open ? body.scrollHeight + 40 + 'px' : '0px';
          body.setAttribute('aria-hidden', String(!open));
          body.toggleAttribute('inert', !open);
          head.setAttribute('aria-expanded', String(open));
        });
      });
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
      filterPart = b.dataset.part; build();
    }));
    build();
    const open = new URLSearchParams(location.search).get('open');
    if (open) {
      const chapter = D.chapters.find(c => c.id === open);
      const el = chapter ? document.getElementById(chapter.id) : null;
      if (el) {
        el.classList.add('open');
        const head = $('.ch-head', el), body = $('.ch-body', el);
        body.style.maxHeight = body.scrollHeight + 40 + 'px';
        body.setAttribute('aria-hidden', 'false');
        body.removeAttribute('inert');
        head.setAttribute('aria-expanded', 'true');
        el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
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
      continueLink.href = next ? `chapters.html?open=${encodeURIComponent(next.id)}` : 'chapters.html';
      continueLink.textContent = next ? `继续：第 ${next.n} 章 →` : '全部完成 · 回顾章节 →';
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
              <p>不要看最高那一格，看<b style="color:var(--txt)">相邻两级的增量</b>：增量突然变小的那一级，就是该卡的瓶颈位置。把它和 <a style="color:var(--acc)" href="chapters.html?open=c01">roofline</a> 一起看，才知道是算力到顶还是带宽到顶。</p>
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
    $$('[data-count-resource]').forEach(el => { el.dataset.count = String(resourceCount); });
    const resourceHeading = $('#resourceHeading');
    if (resourceHeading) resourceHeading.textContent = `${resourceCount} 条精选资源入口`;
    const lm = $('#layerMap');
    if (lm) {
      lm.innerHTML = D.layers.map(l => `<a class="layer reveal" href="chapters.html?open=${encodeURIComponent(l.ch)}">
        <div class="lv">${l.lv}</div><div class="nm">${esc(l.nm)}</div><div class="ds">${esc(l.ds)}</div></a>`).join('');
    }
    const pg = $('#partGrid');
    if (pg) {
      pg.innerHTML = D.parts.map(p => {
        const chs = D.chapters.filter(c => c.part === p.id);
        const hours = chs.reduce((a, c) => a + (parseInt(c.time, 10) || 0), 0);
        if (!chs.length) return '';
        return `<a class="card reveal" href="chapters.html?open=${encodeURIComponent(chs[0].id)}">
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
      const ids = ['c06', 'c09', 'c16', 'c22', 'c11', 'c19'];
      feat.innerHTML = ids.map(id => {
        const c = D.chapters.find(x => x.id === id);
        if (!c) return '';
        return `<a class="card reveal" href="chapters.html?open=${encodeURIComponent(c.id)}">
          <div class="num">CH ${String(c.n).padStart(2, '0')} · ${c.level}</div>
          <h3 style="margin:10px 0 8px">${esc(c.title)}</h3>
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
