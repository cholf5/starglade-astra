/* Starglade language support: Simplified Chinese and English.
   The game is a built release, so this layer translates the rendered UI
   in place. It never touches game state or the simulated match. */
(function () {
  'use strict';

  var KEY = 'starglade.lang';
  var SUPPORTED = ['zh-CN', 'en'];
  var DATA = (window.STARGLADE_I18N && window.STARGLADE_I18N['zh-CN']) || {};
  var ATTRS = ['aria-label', 'title', 'placeholder', 'alt', 'data-tip'];
  var SKIP_SELECTOR = '[data-i18n-skip],script,style,noscript,svg';
  var exact = new Map();
  var exactLower = new Map();
  var srcMap = new WeakMap();   // text node -> English source
  var outMap = new WeakMap();   // text node -> last value we wrote
  var attrState = new WeakMap(); // element -> {attr: {src, out}}

  function fold(value) {
    return String(value)
      .replace(/\u2019/g, "'")
      .replace(/\u2018/g, "'")
      .replace(/\u201c/g, '"')
      .replace(/\u201d/g, '"');
  }

  Object.keys(DATA).forEach(function (key) {
    if (DATA[key]) {
      var folded = fold(key);
      exact.set(folded, DATA[key]);
      if (!exactLower.has(folded.toLowerCase())) exactLower.set(folded.toLowerCase(), DATA[key]);
    }
  });

  function detectLanguage() {
    var params = new URLSearchParams(location.search);
    var query = params.get('lang');
    if (query) {
      if (/^zh/i.test(query)) return 'zh-CN';
      if (/^en/i.test(query)) return 'en';
    }
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    if (saved && SUPPORTED.indexOf(saved) !== -1) return saved;
    var list = (navigator.languages && navigator.languages.length)
      ? navigator.languages
      : [navigator.language || 'en'];
    for (var i = 0; i < list.length; i++) {
      if (/^zh\b/i.test(list[i])) return 'zh-CN';
    }
    return 'en';
  }

  var lang = detectLanguage();

  function trExact(text) {
    var folded = fold(text);
    var hit = exact.get(folded);
    if (hit == null) hit = exactLower.get(folded.toLowerCase());
    return hit == null ? null : hit;
  }

  function trPart(text) {
    var hit = trExact(text);
    return hit == null ? text : hit;
  }

  var POSITIONS = {
    'Upper lane': '上路', 'Crossing': '中路', 'Gardens': '野区',
    'Lower carry': '下路核心', 'Lower support': '下路辅助'
  };

  // Sentences assembled from live values. Each rule returns Chinese or null.
  var RULES = [
    [/^([\d.,]+)\s+gold\s*·\s*([\d.,]+)\s+experience$/i, function (m) { return m[1] + ' 金币 · ' + m[2] + ' 经验'; }],
    [/^([\d.,]+)\s+pilots?,\s*page\s+(\d+)\s+of\s+(\d+)$/i, function (m) { return m[1] + ' 名英雄，第 ' + m[2] + ' / ' + m[3] + ' 页'; }],
    [/^([\d.,]+)\s+pilots?$/i, function (m) { return m[1] + ' 名英雄'; }],
    [/^([\d.]+)\s+mana\s*·\s*([\d.]+)s$/i, function (m) { return m[1] + ' 法力 · ' + m[2] + ' 秒'; }],
    [/^([\d.]+)\s+mana$/i, function (m) { return m[1] + ' 法力'; }],
    [/^([QWERDFB])\s*·\s*(.+)$/, function (m) { return m[1] + ' · ' + (translateCore(m[2]) || m[2]); }],
    [/^Rank\s+(\d+)$/i, function (m) { return '等级 ' + m[1]; }],
    [/^(Upgrade|Learn)\s+(.+)$/i, function (m) { return (m[1].toLowerCase() === 'upgrade' ? '升级 ' : '学习 ') + (translateCore(m[2]) || trPart(m[2])); }],
    [/^([\d.]+)s cooldown$/i, function (m) { return m[1] + ' 秒冷却'; }],
    [/^Ready · ([\d.]+)s cooldown$/i, function (m) { return '就绪 · ' + m[1] + ' 秒冷却'; }],
    [/^([\d.]+)\s*\/\s*([\d.]+)\s+experience to level\s+(\d+)$/i, function (m) { return m[1] + ' / ' + m[2] + ' 经验升至 ' + m[3] + ' 级'; }],
    [/^\+([\d.]+)\s+health\/s$/i, function (m) { return '+' + m[1] + ' 生命/秒'; }],
    [/^\+([\d.]+)\s+mana\/s$/i, function (m) { return '+' + m[1] + ' 法力/秒'; }],
    [/^Recommended for\s+(.+)$/i, function (m) { return '推荐给 ' + trPart(m[1]); }],
    [/^Press Ctrl \+\s+(.+?)\s+or use the \+ button\.$/i, function (m) { return '按 Ctrl + ' + m[1] + '，或点击 + 按钮。'; }],
    [/^Search\s+([\d.,]+)$/i, function (m) { return '搜索 ' + m[1] + ' 名英雄'; }],
    [/^([\d.,]+)\s+bots$/i, function (m) { return m[1] + ' 个机器人'; }],
    [/^(.+?)\s*·\s*5v5$/, function (m) { return trPart(m[1]) + ' · 5v5'; }],
    [/^(.+?)\s*·\s*(\d{2}:\d{2})\s*·\s*(.+?)\s+bots$/i, function (m) { return trPart(m[1]) + ' · ' + m[2] + ' · ' + trPart(m[3]) + '机器人'; }],
    [/^(.+?)\s*·\s*(\d{2}:\d{2})$/, function (m) { return trPart(m[1]) + ' · ' + m[2]; }],
    [/^(.+?)\s*·\s*(.+)$/, function (m) {
      if (POSITIONS[m[2]] || POSITIONS[m[1]]) return trPart(m[1]) + ' · ' + trPart(m[2]);
      return null;
    }],
    [/^Restart as\s+(.+)$/i, function (m) { return '以 ' + trPart(m[1]) + ' 重新开始'; }],
    [/^View\s+(.+)$/i, function (m) { return '查看 ' + trPart(m[1]); }],
    [/^Preview\s+(.+)$/i, function (m) { return '预览 ' + trPart(m[1]); }],
    [/^Choose\s+(.+)$/i, function (m) { return '选择 ' + trPart(m[1]); }],
    [/^Inspect\s+(.+)$/i, function (m) { return '查看 ' + trPart(m[1]); }],
    [/^Use\s+(.+)$/i, function (m) { return '使用 ' + trPart(m[1]); }],
    [/^(.+?)\s*\(([QWERDFB])\)$/, function (m) { var n = trPart(m[1]); return n + ' (' + m[2] + ')'; }],
    [/^(.+?)\. Use the move stick or right-click to move and attack\. Use the ability controls to cast\.$/, function (m) { return trPart(m[1]) + '。使用移动摇杆或右键移动与攻击。使用技能按钮施法。'; }],
    [/^Rank up\s+(.+)$/i, function (m) { return '升级 ' + trPart(m[1]); }],
    [/^Rank\s+(\d+)\s*\/\s*(\d+)$/i, function (m) { return '等级 ' + m[1] + ' / ' + m[2]; }],
    [/^Level\s+(\d+)$/i, function (m) { return '等级 ' + m[1]; }],
    [/^Unlocks at level\s+(\d+)$/i, function (m) { return '等级 ' + m[1] + ' 解锁'; }],
    [/^Ready in\s+([\d.]+)s$/i, function (m) { return m[1] + ' 秒后就绪'; }],
    [/^([\d.]+)s left$/i, function (m) { return '剩余 ' + m[1] + ' 秒'; }],
    [/^Respawning in\s+([\d.]+)s$/i, function (m) { return m[1] + ' 秒后复活'; }],
    [/^Ultimate in\s+([\d.]+)s$/i, function (m) { return '大招 ' + m[1] + ' 秒后就绪'; }],
    [/^([\d.,]+)\s+more gold needed$/i, function (m) { return '还需 ' + m[1] + ' 金币'; }],
    [/^Right-click to sell for\s+([\d.,]+)\s+gold$/i, function (m) { return '右键出售，获得 ' + m[1] + ' 金币'; }],
    [/^Select\s+(.+?)\s+to sell$/i, function (m) { return '选择 ' + trPart(m[1]) + ' 出售'; }],
    [/^Sell\s*·\s*([\d.,]+)g$/i, function (m) { return '出售 · ' + m[1] + ' 金币'; }],
    [/^([\d.,]+)\s+fps$/i, function (m) { return m[1] + ' 帧/秒'; }],
    [/^([\d.,]+)\s+skill points?$/i, function (m) { return m[1] + ' 技能点'; }],
    [/^([\d.,]+)\s+healing$/i, function (m) { return m[1] + ' 治疗'; }],
    [/^([\d.,]+)\s+shield$/i, function (m) { return m[1] + ' 护盾'; }],
    [/^([\d.,]+)\s+([a-z]+)\s+damage$/i, function (m) { return m[1] + ' 点' + (m[2] === 'magic' ? '魔法' : m[2] === 'physical' ? '物理' : '') + '伤害'; }],
    [/^([\d.,]+)\s*\/\s*([\d.,]+)$/i, function () { return null; }],
    [/^Save all Pilots, music and voices on this device\. Up to\s+([\d.,]+)\s*MB\.?$/i, function (m) { return '将全部英雄、音乐和语音保存到此设备。最多占用 ' + m[1] + ' MB。'; }],
    [/^([\d.,]+)\s*MB\s+left\. Keep Settings open\.$/i, function (m) { return '还剩 ' + m[1] + ' MB。请保持设置打开。'; }],
    [/^Paused\. ([\d.,]+)\s*MB\s+left to save\.$/i, function (m) { return '已暂停。还需保存 ' + m[1] + ' MB。'; }],
    [/^Up to\s+([\d.,]+)\s*MB\.?$/i, function (m) { return '最多 ' + m[1] + ' MB'; }],
    [/^([\d.,]+)\s*MB\s+left\.?$/i, function (m) { return '剩余 ' + m[1] + ' MB'; }],
    [/^([\d.,]+)\s*MB\s+left to save\.?$/i, function (m) { return '还需保存 ' + m[1] + ' MB'; }],
    [/^(\d+)\s*\/\s*(\d+)$/, function () { return null; }]
  ];

  function translateCore(core) {
    var hit = trExact(core);
    if (hit != null) return hit;
    for (var i = 0; i < RULES.length; i++) {
      var m = core.match(RULES[i][0]);
      if (m) {
        var out = RULES[i][1](m);
        if (out != null) return out;
      }
    }
    return null;
  }

  function shouldSkip(el) {
    return !el || !el.closest || !!el.closest(SKIP_SELECTOR);
  }

  function translateNode(node) {
    var value = node.nodeValue;
    if (!value) return;
    var lead = value.match(/^\s*/)[0];
    var trail = value.match(/\s*$/)[0];
    var core = value.slice(lead.length, value.length - trail.length);
    if (!core) return;
    if (lang === 'en') {
      var src = srcMap.get(node);
      if (src != null && outMap.get(node) === value) {
        node.nodeValue = lead + src + trail;
        srcMap.delete(node);
        outMap.delete(node);
      }
      return;
    }
    if (outMap.get(node) === value) return;
    var zh = translateCore(core);
    if (zh == null || zh === core) return;
    srcMap.set(node, core);
    var out = lead + zh + trail;
    outMap.set(node, out);
    node.nodeValue = out;
  }

  function translateAttr(el, name) {
    var value = el.getAttribute(name);
    if (!value) return;
    var state = attrState.get(el);
    if (!state) { state = Object.create(null); attrState.set(el, state); }
    var prev = state[name];
    if (lang === 'en') {
      if (prev && prev.out === value) el.setAttribute(name, prev.src);
      return;
    }
    if (prev && prev.out === value) return;
    var source = value;
    var out = null;
    if (name === 'data-tip' && /^text\//.test(value)) {
      var inner = value.slice(5);
      var zh = translateCore(inner);
      if (zh != null && zh !== inner) out = 'text/' + zh;
    } else {
      var zh2 = translateCore(value);
      if (zh2 != null && zh2 !== value) out = zh2;
    }
    if (out == null) return;
    state[name] = { src: source, out: out };
    el.setAttribute(name, out);
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) {
      if (!shouldSkip(root.parentElement)) translateNode(root);
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.nodeType === 1) {
      if (shouldSkip(root)) return;
      for (var a = 0; a < ATTRS.length; a++) translateAttr(root, ATTRS[a]);
    }
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      if (!shouldSkip(node.parentElement)) translateNode(node);
    }
    if (root.querySelectorAll) {
      var all = root.querySelectorAll('*');
      for (var i = 0; i < all.length; i++) {
        if (shouldSkip(all[i])) continue;
        for (var j = 0; j < ATTRS.length; j++) translateAttr(all[i], ATTRS[j]);
      }
    }
  }

  function applyAll() {
    if (!document.body) return;
    walk(document.body);
  }

  var LANGUAGE_COPY = {
    'zh-CN': { title: '语言', desc: '选择菜单、英雄和设置中使用的语言。', aria: '语言' },
    'en': { title: 'Language', desc: 'Choose the language for menus, Pilots and settings.', aria: 'Language' }
  };

  function languageRow() {
    var row = document.createElement('div');
    row.className = 'sky-row sky-stack i18n-language';
    row.setAttribute('data-i18n-skip', '');
    row.innerHTML =
      '<div class="sky-desc"><b></b><p></p></div>' +
      '<div class="sky-choice" role="group">' +
      '<button type="button" data-lang="zh-CN">简体中文</button>' +
      '<button type="button" data-lang="en">English</button>' +
      '</div>';
    row.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-lang]');
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      setLanguage(button.getAttribute('data-lang'));
    });
    row.addEventListener('pointerdown', function (event) { event.stopPropagation(); });
    return row;
  }

  function updateRow(row) {
    var copy = LANGUAGE_COPY[lang] || LANGUAGE_COPY['en'];
    var title = row.querySelector('.sky-desc b');
    var desc = row.querySelector('.sky-desc p');
    var group = row.querySelector('.sky-choice');
    if (title && title.textContent !== copy.title) title.textContent = copy.title;
    if (desc && desc.textContent !== copy.desc) desc.textContent = copy.desc;
    if (group && group.getAttribute('aria-label') !== copy.aria) group.setAttribute('aria-label', copy.aria);
    var buttons = row.querySelectorAll('button[data-lang]');
    for (var i = 0; i < buttons.length; i++) {
      var pressed = String(buttons[i].getAttribute('data-lang') === lang);
      if (buttons[i].getAttribute('aria-pressed') !== pressed) buttons[i].setAttribute('aria-pressed', pressed);
    }
  }

  function ensureLanguageRows() {
    var dialogs = document.querySelectorAll('dialog.sky-dialog');
    for (var i = 0; i < dialogs.length; i++) {
      var dialog = dialogs[i];
      if (!dialog.open) continue;
      var sheet = dialog.querySelector('#sky-sheet');
      if (!sheet) continue;
      var row = sheet.querySelector('.i18n-language');
      if (!row) row = languageRow();
      if (sheet.firstElementChild !== row) sheet.insertBefore(row, sheet.firstChild);
      updateRow(row);
    }
  }

  function setLanguage(next) {
    if (SUPPORTED.indexOf(next) === -1 || next === lang) return;
    lang = next;
    try { localStorage.setItem(KEY, next); } catch (e) {}
    document.documentElement.lang = next;
    document.documentElement.setAttribute('data-language', next);
    applyAll();
    ensureLanguageRows();
    document.dispatchEvent(new CustomEvent('starglade:language', { detail: next }));
  }


  function installCanvasText() {
    var proto = window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype;
    if (!proto || proto.__stargladeI18n) return;
    var fill = proto.fillText;
    proto.fillText = function (text, x, y, maxWidth) {
      if (lang === 'zh-CN' && typeof text === 'string') {
        if (text === 'Victory') text = '胜利';
        else if (text === 'Defeat') text = '失败';
      }
      return arguments.length > 3
        ? fill.call(this, text, x, y, maxWidth)
        : fill.call(this, text, x, y);
    };
    proto.__stargladeI18n = true;
  }

  var observer = new MutationObserver(function (mutations) {
    for (var i = 0; i < mutations.length; i++) {
      var mut = mutations[i];
      if (mut.type === 'characterData') {
        translateNode(mut.target);
      } else if (mut.type === 'attributes') {
        translateAttr(mut.target, mut.attributeName);
      } else {
        for (var j = 0; j < mut.addedNodes.length; j++) walk(mut.addedNodes[j]);
      }
    }
    if (document.querySelector('dialog.sky-dialog[open]')) ensureLanguageRows();
  });

  function boot() {
    installCanvasText();
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-language', lang);
    applyAll();
    ensureLanguageRows();
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ATTRS
    });
  }

  window.STARGLADE_LANGUAGE = {
    get current() { return lang; },
    set: setLanguage,
    translate: translateCore,
    untranslated: function () {
      var found = [];
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
      var node;
      while ((node = walker.nextNode())) {
        if (shouldSkip(node.parentElement)) continue;
        var text = node.nodeValue.trim();
        if (!text || !/[A-Za-z]{2}/.test(text)) continue;
        if (translateCore(text) == null && !/^\d/.test(text)) found.push(text);
      }
      return found;
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
