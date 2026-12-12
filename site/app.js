/* Original, independent website logic. No external API calls or tracking. */
(function () {
  "use strict";
  var library = Array.isArray(window.ANTHROPIC_LIBRARY) ? window.ANTHROPIC_LIBRARY : [];
  var topic = "全部";
  var search = "";
  var kind = "all";
  var pageSize = 12;
  var shown = 12;
  var toastTimer = null;

  function e(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function external(url) {
    try {
      var p = new URL(url, location.href);
      if (p.protocol !== "https:" || !["www.anthropic.com","anthropic.com","claude.com","code.claude.com","github.com","www-cdn.anthropic.com","resources.anthropic.com"].includes(p.hostname)) return "#sources";
      return p.href;
    } catch (_) { return "#sources"; }
  }
  function notify(message) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {el.classList.remove("show");}, 2600);
  }
  function copyValue(value) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(value).then(function () { notify("已复制，可直接粘贴"); }, function () {fallbackCopy(value);});
    } else { fallbackCopy(value); }
  }
  function fallbackCopy(value) {
    var x=document.createElement("textarea");
    x.value=value;x.style.position="fixed";x.style.left="-9999px";
    document.body.appendChild(x);x.select();
    try {if(document.execCommand("copy")) notify("已复制，可直接粘贴");else notify("复制失败，请手动选择文字");}
    catch (_) {notify("复制失败，请手动选择文字");}
    x.remove();
  }
  document.addEventListener("click",function(ev){
    var b=ev.target.closest("[data-copy]");
    if(b){ev.preventDefault();copyValue(b.getAttribute("data-copy").replace(/&#10;/g,"\n"));}
  });

  var teams=[
    ["01","数据基础设施","诊断集群故障、处理数据、帮助新员工理解代码和上下游依赖。","用截图和日志排查 Kubernetes Pod IP 等问题；用 CLAUDE.md 梳理仓库规则，并帮助财务同事将需求转成查询。","准备一份脱敏日志和说明；要求 AI 先列根因假设、证据、只读命令。生产变更必须人工审批。","数据分析 / 运行手册","◈"],
    ["02","Claude Code 产品研发","用 AI 快速原型、读代码、运行测试和协助处理 PR。","探索代码库、原型迭代、测试驱动开发；不同风险等级决定人工监督程度。","给出单个可重现 Bug，要求先找文件，再写最小测试和补丁，最后审查 diff。","研发效率 / 测试","⌘"],
    ["03","安全工程","解释基础设施配置变更、产出排障文档并强化测试。","辅助 Terraform 变更审查、定位故障、编写 Runbook 和测试；不等于自动获批改线上资源。","提交已脱敏的 Terraform plan，让 AI 逐项列出权限、网络与删除风险；人工执行。","安全 / IaC","◎"],
    ["04","推理团队","快速理解陌生 ML 代码并补齐复杂边界测试。","辅助代码定位、Rust 等语言的测试迁移、理解模型推理相关实现及复现故障。","选一个小函数：先列边界条件，写测试，再交叉验证移植后的逻辑。","模型工程 / 测试","∴"],
    ["05","数据科学与可视化","从数据 Notebook 直接做出可以给他人用的交互看板。","非前端专家借助 Claude Code 创建 React/TypeScript 数据看板，推动临时研究产物产品化。","用虚构 CSV 做交互图表，并手动核对聚合数字、缺失值和极端值。","数据产品 / React","▧"],
    ["06","产品工程 / API Knowledge","让 Claude Code 成为定位代码问题的第一站。","在复杂仓库里找入口文件、调用链、依赖关系和需要看的最小文件集合，减少人工翻找。","先要求只读回答：功能在哪个文件，调用链是什么，附文件路径和可验证的引用。","代码检索 / 生产力","⌑"],
    ["07","增长营销","用专业子 Agent 生成广告标题与描述，辅助批量素材制作。","官方介绍 CSV 广告分析、标题 / 描述两个 subagent、Figma 批量创意及 Meta Ads MCP 探索。","先用项目内虚构 CSV 做 CTR/CPC 诊断，再分别写标题、描述并人工审核，不直接投放。","广告 / 获客","↗"],
    ["08","产品设计","把截图变成可操作原型，并提前发现状态与边界问题。","从 Figma / 页面截图走向可交互实现，辅助修改视觉样式、状态逻辑和 PR 修复。","拿一张授权截图，定义空/加载/成功/失败/无权限五状态，产出原型并逐屏检查。","交互设计 / 原型","◇"],
    ["09","强化学习工程","让 Claude 负责小型功能与测试，建立检查点和回滚流程。","辅助写功能、解释训练相关代码、测试调试与快速试错；强调失败后回退。","只给 AI 一项可在一两个文件里实现的任务，提交前跑测试，失败回退。","研发 / 迭代","⟳"],
    ["10","法务团队","让不会编程的业务人员也能把手工事务做成工具。","律师自行做请求分流、会议跟踪和无障碍沟通原型；后续公开资料还介绍 Skills + MCP 的法务审核。","用虚构法务事项做内部路由小工具，结果只作建议，不自动输出法律结论。","法务 / 非技术","§"]
  ];
  function renderTeams(){
    var target=document.getElementById("team-list");
    target.innerHTML=teams.map(function(t,index){
      return '<article class="team-card" id="team-'+(index+1)+'"><button class="team-trigger" type="button" aria-expanded="false" aria-controls="team-detail-'+index+'">'+
      '<div class="team-head"><span class="team-index">CASE '+e(t[0])+' / 10</span><span class="team-icon" aria-hidden="true">'+e(t[6])+'</span></div>'+
      '<h3>'+e(t[1])+'</h3><p class="team-summary">'+e(t[2])+'</p><span class="team-more">查看真实用法和复刻步骤 <span aria-hidden="true">↗</span></span></button>'+
      '<div id="team-detail-'+index+'" class="team-details" hidden><h4>官方公开方法</h4><p>'+e(t[3])+'</p><h4>我们的教学复刻（非官方 Prompt）</h4><p>'+e(t[4])+'</p><a href="https://www.anthropic.com/news/how-anthropic-teams-use-claude-code" target="_blank" rel="noopener noreferrer">查看官方访谈 ↗</a></div></article>';
    }).join("");
    target.addEventListener("click",function(ev){
      var btn=ev.target.closest(".team-trigger");if(!btn)return;
      var card=btn.closest(".team-card"),panel=card.querySelector(".team-details");
      var open=btn.getAttribute("aria-expanded")==="true";
      btn.setAttribute("aria-expanded",String(!open));panel.hidden=open;card.classList.toggle("is-open",!open);
    });
  }

  var methods=[
    ["单次调用","规则明确、输入小、输出能直接核对时，不必增加步骤。"],
    ["提示链","先核对事实，再生成总结；每步都应该有独立完成标准。"],
    ["路由分发","根据真实问题选择检索、数据、客服或其他专业处理器。"],
    ["并行工作者","多个独立资料源可以同时研究，但合并时要处理冲突。"],
    ["编排者与工作者","子任务不固定时，由主 Agent 动态拆解并监督交付。"],
    ["生成者与评估者","有客观评分标准时，让第二道环节验收和驱动改进。"]
  ];
  function renderMethods(){
    document.getElementById("method-list").innerHTML=methods.map(function(m,i){
      return '<div class="method-item"><div class="method-title"><span class="method-number">0'+(i+1)+'</span><span>'+e(m[0])+'</span></div><p>'+e(m[1])+'</p></div>';
    }).join("");
  }
  var paths={
    engineer:{
      no:"01 / TECH",title:"把一个 Bug 变成可验证的修复",
      desc:"从项目规则和调用链入手，不让 AI 盲目改代码。",
      steps:["打开项目，先读 README、CLAUDE.md 和相关测试。","要求列出根因假设及改动文件，先不写代码。","根据测试实施最小修改，检查 diff 与回退方案。"],
      prompt:"请先探索代码库，列出与【问题】有关的文件、证据、影响范围和测试方式。先不要修改。得到我确认后，完成最小改动并运行测试，报告结果与仍然未知的内容。",
      url:"https://code.claude.com/docs/en/best-practices",label:"阅读官方最佳实践"
    },
    founder:{
      no:"02 / BUSINESS",title:"先找到一个能省时间的真实流程",
      desc:"从企业的重复工作里选一个风险低、结果可验证的任务。",
      steps:["记录一个每周重复的流程：频率、输入、输出和耗时。","用虚构数据验证最小版本；能用脚本做就先用脚本。","记录人工审核时间、返工率、出错场景，再决定是否升级 Agent。"],
      prompt:"你是我的企业流程分析助手。请把【流程】拆成触发、输入、权限、动作、输出、验证。优先删除无效步骤，再比较普通脚本、单 Agent、多个 Agent 的成本和风险。不要自动操作真实账号。",
      url:"https://www.anthropic.com/research/building-effective-agents",label:"阅读 Agent 架构原理"
    },
    marketing:{
      no:"03 / GROWTH",title:"复刻 Anthropic 的广告分析与文案分工",
      desc:"用虚构广告表分析数据，再把标题和描述交给不同的创意职责。",
      steps:["先运行本仓库的广告 CSV 教学分析脚本。","分别生成标题与描述候选，不能编造效果和客户评价。","用审核清单过滤虚假承诺，小规模实验前人工审阅。"],
      prompt:"用虚构广告表中的 CTR、CPC 找出待优化候选。标题和描述分别独立生成，不重复原句。全部输出要给出真实卖点依据和假设；不要接入广告账号，不要自动投放。",
      url:"https://www.anthropic.com/news/how-anthropic-teams-use-claude-code",label:"阅读增长营销原始案例"
    },
    beginner:{
      no:"04 / BEGINNER",title:"30 分钟做出第一份 AI 文件交付",
      desc:"不要求会编程，先从一个自己理解的问题开始。",
      steps:["按官方 Quickstart 安装或使用受支持的入口。","写一份 TASK.md，告诉 AI 目标、限制与输出文件。","先看计划，再允许在练习目录内生成结果；最后核验文件。"],
      prompt:"请先读取 TASK.md，只复述目标、缺失信息和验收标准。先不要做任何修改。然后给我一个最少依赖的执行方案。未经确认，不运行有副作用的命令。",
      url:"https://code.claude.com/docs/en/quickstart",label:"官方 Quickstart"
    }
  };
  function renderPath(id){
    var p=paths[id]||paths.engineer;
    document.querySelectorAll(".path-tab").forEach(function(btn){
      var active=btn.dataset.path===id;btn.classList.toggle("is-active",active);
      btn.setAttribute("aria-selected",String(active));btn.setAttribute("tabindex",active?"0":"-1");
    });
    document.getElementById("path-panel").innerHTML='<div class="path-main"><span class="path-stepnum">'+e(p.no)+'</span><h3>'+e(p.title)+'</h3><p>'+e(p.desc)+'</p><ol class="steps">'+p.steps.map(function(s,i){return '<li><span>0'+(i+1)+'</span><span>'+e(s)+'</span></li>';}).join("")+'</ol></div>'+
    '<div class="path-side"><div class="label">复制下面的起始 Prompt</div><div class="path-code">'+e(p.prompt)+'</div><div class="path-actions"><button type="button" id="path-copy">复制实操指令 ↗</button><a href="'+external(p.url)+'" target="_blank" rel="noopener noreferrer">'+e(p.label)+' ↗</a></div></div>';
    document.getElementById("path-copy").addEventListener("click",function(){copyValue(p.prompt);});
  }
  var pathTabs=Array.from(document.querySelectorAll(".path-tab"));
  pathTabs.forEach(function(btn,index){
    btn.addEventListener("click",function(){renderPath(btn.dataset.path);});
    btn.addEventListener("keydown",function(event){
      var next;
      switch(event.key){
        case "ArrowRight": next=(index+1)%pathTabs.length; break;
        case "ArrowLeft": next=(index+pathTabs.length-1)%pathTabs.length; break;
        case "Home": next=0; break;
        case "End": next=pathTabs.length-1; break;
        default: return;
      }
      event.preventDefault();
      renderPath(pathTabs[next].dataset.path);
      pathTabs[next].focus();
    });
  });

  var topics=["全部","团队案例","Claude Code","Agent 设计","多 Agent","Skills","MCP 工具","Agent 记忆","Agent SDK","Hooks","Plugins","长任务","安全与评估","企业落地","真实配置","成本与优化","行业报告"];
  function renderTopics(){
    var buttons=document.querySelectorAll("#topic-bar [data-topic]");
    if(buttons.length){
      buttons.forEach(function(btn){
        var active=btn.dataset.topic===topic;
        btn.classList.toggle("is-selected",active);
        btn.setAttribute("aria-pressed",String(active));
      });
      return;
    }
    document.getElementById("topic-bar").innerHTML=topics.map(function(t){
      return '<button type="button" class="topic-chip'+(topic===t?' is-selected':'')+'" data-topic="'+e(t)+'" aria-pressed="'+(topic===t)+'">'+e(t)+'</button>';
    }).join("");
  }
  function sortValue(item){
    var date=item.date||"";
    return /^\d{4}-\d{2}/.test(date)?date:(date==="2026"?"2026-01-01":"0000");
  }
  function matched(){
    return library.filter(function(item){
      if(topic!=="全部"&&item.topic!==topic)return false;
      if(kind!=="all"&&item.type!==kind)return false;
      var haystack=[item.title,item.topic,item.description,item.type,item.date,item.url].join(" ").toLowerCase();
      return haystack.includes(search.toLowerCase());
    }).sort(function(a,b){
      if(b.weight!==a.weight)return b.weight-a.weight;
      var bd=sortValue(b),ad=sortValue(a);return bd<ad?-1:bd>ad?1:a.id.localeCompare(b.id);
    });
  }
  function renderSources(){
    if (!library.length) {
      document.getElementById("visible-count").textContent="资料库暂不可用";
      if (document.querySelector("#sources .load-note")) return;
      document.querySelectorAll('#sources').forEach(section => {
        section.querySelectorAll('input,select,button').forEach(control => { control.disabled = true; });
        const message = document.createElement('div');
        message.className = 'load-note';
        message.setAttribute('role','status');
        message.textContent = '官方资料目录未能加载。请检查网络连接后刷新页面。';
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.className = 'load-retry';
        retry.textContent = '刷新页面';
        retry.addEventListener('click', () => location.reload());
        message.append(retry);
        const heading = section.querySelector('.section-heading,.section-head');
        if (heading) heading.after(message);
        else section.prepend(message);
      });
      return;
    }
    var result=matched();
    document.getElementById("visible-count").textContent="找到 "+result.length+" / "+library.length+" 条原始资料";
    var active=result.slice(0,shown);
    document.getElementById("source-list").innerHTML=active.map(function(item){
      return '<article class="source-card"><div class="source-meta"><span class="source-type">'+e(item.type)+' · '+e(item.topic)+'</span><span>'+e(item.date)+'</span></div>'+
      '<h3>'+e(item.title)+'</h3><p>'+e(item.description)+'</p><div class="source-footer"><span>'+e(item.id)+' / ANTHROPIC PUBLIC</span><a href="'+external(item.url)+'" target="_blank" rel="noopener noreferrer" aria-label="查看原文 ↗ · '+e(item.title)+'">查看原文 ↗</a></div></article>';
    }).join("");
    document.getElementById("empty-state").hidden=result.length!==0;
    document.getElementById("show-more").hidden=shown>=result.length;
    renderTopics();
  }
  document.getElementById("library-search").addEventListener("input",function(e){search=e.target.value.trim();shown=pageSize;renderSources();});
  document.getElementById("library-type").addEventListener("change",function(e){kind=e.target.value;shown=pageSize;renderSources();});
  document.getElementById("topic-bar").addEventListener("click",function(ev){var btn=ev.target.closest("[data-topic]");if(!btn)return;topic=btn.dataset.topic;shown=pageSize;renderSources();});
  document.getElementById("show-more").addEventListener("click",function(){shown+=pageSize;renderSources();});
  document.getElementById("reset-sources").addEventListener("click",function(){
    search="";topic="全部";kind="all";shown=pageSize;
    document.getElementById("library-search").value="";
    document.getElementById("library-type").value="all";
    renderSources();
    document.getElementById("library-search").focus();
  });
  document.getElementById("export-sources").addEventListener("click",function(){
    try{
      if(!window.AgentSourceAudit)throw new Error("Exporter missing");
      var file=new Blob([window.AgentSourceAudit.exportText(matched())],{type:"text/plain;charset=utf-8"});
      var href=URL.createObjectURL(file);
      var link=document.createElement("a");
      link.href=href;link.download="agent-atlas-source-review.txt";
      document.body.appendChild(link);link.click();link.remove();
      setTimeout(function(){URL.revokeObjectURL(href);},1200);
      notify("已导出当前筛选结果，请逐条人工核实来源");
    }catch(_){notify("导出失败，请重试或使用官网原始链接");}
  });
  document.addEventListener("keydown",function(ev){
    if(ev.key==="/"&&document.activeElement.tagName!=="INPUT"&&document.activeElement.tagName!=="TEXTAREA"){
      ev.preventDefault();document.documentElement.classList.add("show-source");location.hash="sources";document.getElementById("library-search").focus({preventScroll:true});
    }
  });
  renderTeams();renderMethods();renderPath("engineer");renderSources();
  document.getElementById("resource-count").textContent=String(library.length);
})();


/* Bilingual task reader. The share link only carries the selected public example. */
;(() => {
  'use strict';
  const one = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  const langKey = 'anthropic-claude-code-agent-handbook.language';
  const params = new URLSearchParams(location.search);
  let saved = '';
  try { saved = localStorage.getItem(langKey) } catch {}
  const requested = params.get('lang');
  const valid = lang => ['zh', 'en'].includes(lang);
  let english = valid(requested) ? requested === 'en' : valid(saved) ? saved === 'en' :
      !/^zh(?:-|$)/i.test(navigator.language || 'zh');
  const t = (zh, en) => english ? en : zh;
  const current = new Map();
  const pick = (key, options) => {
    const index = options.indexOf(params.get(key));
    return index < 0 ? 0 : index;
  };
  const status = one('.book-pop');
  let delay;
  function say(message) {
    status.textContent = message;
    clearTimeout(delay);
    delay = setTimeout(() => { status.textContent = '' }, 3000);
  }
  const manual = one('.manual-copy');
  async function copy(value, result) {
    try {
      await navigator.clipboard.writeText(value);
      say(result || t('已复制，可直接粘贴','Copied to clipboard'));
    } catch {
      const field = manual.querySelector('textarea');
      field.value = value;
      field.rows = value.length < 50 ? 1 : 5;
      if (!manual.open) manual.showModal();
      field.focus();
      field.select();
    }
  }
  function choose(selector,fn) {
    const items = all(selector);
    return items.map((item,i) => {
      item.addEventListener('click', () => {
        items.forEach((el,j) => el.setAttribute('aria-pressed', String(j===i)));
        fn(i);
      });
      return item;
    });
  }
  const lang = one('.book-lang');
  const menu = one('.book-more');
  const toggle = one('.book-menu');
  function openMenu(show) {
    menu.hidden = !show;
    menu.classList.toggle('open', show);
    toggle.setAttribute('aria-expanded', String(show));
    toggle.querySelector('path').setAttribute('d', show ? 'M5 5l14 14M5 19L19 5' : 'M3 7h18M3 12h18M3 17h18');
    toggle.setAttribute('aria-label',show ? t('关闭菜单','Close menu') : t('打开菜单','Open menu'));
  }
  toggle.addEventListener('click', () => openMenu(menu.hidden));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) {
      openMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target) && !menu.hidden) openMenu(false);
    const wx = event.target.closest('.book-wechat, [data-copy-wechat], [data-wechat], [data-copy="wechat"], [data-copy="AIPMAndy"], #wechatCopy');
    if (wx) {
      event.preventDefault();
      event.stopImmediatePropagation();
      copy('AIPMAndy', t('已复制微信号 AIPMAndy','WeChat ID copied · AIPMAndy'));
    }
  },true);
  document.addEventListener('focusin', e => {
    if (!menu.hidden && !one('.book-bar').contains(e.target)) openMenu(false);
  });
  matchMedia('(min-width:1024px)').addEventListener('change', () => openMenu(false));
  one('.book-share').addEventListener('click', () => takeaway.share());
  all('[data-lesson-copy]').forEach(button => button.addEventListener('click', () => {
    copy(button.closest('.practice').querySelector('p').innerText);
  }));
  function showTarget(id) {
    const el = document.getElementById(id);
    if (!el) return;
    if (id==='edition' || el.closest('.original-source,.book-end')) root.classList.add('show-source');
    if (el.matches('details')) el.open = true;
    const detail = el.querySelector('details.lesson-detail');
    if (detail) detail.open = true;
    const trigger = el.querySelector('.team-trigger');
    if (trigger?.getAttribute('aria-expanded') === 'false') trigger.click();
  }
  document.addEventListener('click',event => {
    const anchor = event.target.closest('a[href^="#"]');
    if (anchor) showTarget(anchor.hash.slice(1));
  });
  window.addEventListener('hashchange',() => showTarget(location.hash.slice(1)));
  function jumpTo(id) {
    showTarget(id);
    const node = document.getElementById(id);
    if (!node) return;
    if (location.hash !== '#'+id) location.hash = id;
    node.tabIndex = -1;
    node.focus({preventScroll:true});
    node.scrollIntoView({block:'start'});
  }
  const cases = [
  [
    "2",
    "修复 Bug",
    "Fix a bug",
    "先写失败测试",
    "Reproduce the bug",
    "根据我提供的复现步骤，只读定位相关文件，列出最小失败测试。等我确认后再修改，返回变更差异和测试结果。",
    "Use my reproduction steps to locate the relevant files in read-only mode. Propose the smallest failing test. Wait for approval before editing, then show the diff and test output.",
    "repro.spec.ts"
  ],
  [
    "5",
    "数据看板",
    "Dashboard",
    "先验算一列数据",
    "Check a column by hand",
    "用虚构的订单 CSV 做一张可筛选的图。标出重复和缺失记录，写出计算公式，手算三行并和图表对照。",
    "Build a filterable chart with a fictional orders CSV. Flag duplicates and missing values, document the formula, and check three rows against the chart by hand.",
    "orders.csv"
  ],
  [
    "8",
    "交互原型",
    "Prototype",
    "先画出异常状态",
    "Design for failure",
    "根据已授权的界面草图，列出加载、空白、成功、失败和无权限五种状态。生成本地交互原型，逐一检查键盘操作。",
    "Use the approved sketch to list loading, empty, success, failure and permission states. Make a local prototype and test keyboard access for each state.",
    "preview.html"
  ],
  [
    "7",
    "广告分析",
    "Campaign",
    "先查分母，再改标题",
    "Check the denominator",
    "对虚构广告表按渠道汇总展示量、点击量与支出。重算点击率和单次点击成本，为低点击率渠道起草两种标题，只保留草稿。",
    "Group the fictional ad data by channel. Recompute click rate and cost per click from totals. Write two headlines for the weakest channel and keep them as drafts.",
    "drafts.md"
  ]
];

  const keys = cases.map(item => item[0]);
  let selected = pick('case', keys);
  const buttons = choose('.cases button',i => {selected = i;renderTask()});
  function renderTask() {
    const [id,,,name,translated,brief,translatedBrief,file] = cases[selected];
    current.set('case',id);
    buttons.forEach((b,j) => b.setAttribute('aria-pressed',String(selected===j)));
    one('.case-no').textContent = 'CASE ' + id.padStart(2,'0') + ' / 10';
    one('#case-title').textContent = t(name,translated);
    one('#case-input').textContent = t(brief,translatedBrief);
    one('#filename').textContent = file;
    one('#read-case').href = '#team-' + id;
    one('.rosette').style.transform = 'rotate(' + (selected*40) + 'deg)';
    takeaway.update();
  }
  one('#copy-case').addEventListener('click',() => copy(one('#case-input').textContent));

  // The companion index points to the same roles, chapter IDs and templates as the full edition.
  const entries = [
  [
    "Data infrastructure",
    "Review a redacted log. Rank three possible causes, cite the supporting lines and propose read-only checks. Leave production systems untouched."
  ],
  [
    "Product engineering",
    "Start with one reproducible bug. Identify the relevant files and write a failing test. Request approval before changing code and report the test result."
  ],
  [
    "Security engineering",
    "Read the sanitized configuration plan. Identify permission and network changes, document the affected resources and prepare questions for the owner. Do not apply the plan."
  ],
  [
    "Inference engineering",
    "Choose a small function, list boundary conditions and define the expected result for each. Compare the two implementations on identical inputs."
  ],
  [
    "Data visualization",
    "Use a fictional order CSV to make a filterable dashboard. State how missing items affect the totals and verify three rows by hand."
  ],
  [
    "Product engineering and API knowledge",
    "Trace one feature from its entry point to the data it uses. Cite paths and line numbers and leave the repository unchanged."
  ],
  [
    "Growth marketing",
    "Calculate click rates from total clicks and impressions in a fictional dataset. Draft two headlines for the weakest channel. Keep both as drafts."
  ],
  [
    "Product design",
    "Create an interactive prototype using an approved sketch. Include loading, empty, success, failure and permission states. Test them with a keyboard."
  ],
  [
    "Reinforcement learning",
    "Plan one change limited to two files. Define a checkpoint, test and rollback step. Report the evidence from each trial and note untested cases."
  ],
  [
    "Legal operations",
    "Use fictional requests to prototype a routing tool. Group them by deadline and owner. Flag missing facts for a qualified reviewer."
  ]
];
  const finder = one('#index-search');
  const list = one('#index-results');
  const more = one('#index-more');
  const tally = one('#index-tally');
  let limit = 5;
  function node(tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    return element;
  }
  function renderIndex() {
    const query = finder.value.trim().toLowerCase();
    const hits = entries.map(([title,brief],index)=>({title,brief,index})).filter(row =>
      (row.title+' '+row.brief).toLowerCase().includes(query)
    );
    const fragment = document.createDocumentFragment();
    hits.slice(0,limit).forEach(({title,brief,index}) => {
      const detail = document.createElement('details');
      const n = String(index+1).padStart(2,'0');
      const heading = node('summary',title);
      heading.prepend(node('span',n));
      const intro = node('p',brief);
      const action = node('button','Copy exercise');
      action.type='button';
      action.addEventListener('click',() => copy(title+'\n\n'+brief));
      const original = node('a','Full version in Chinese ↗');
      original.href='#team-'+(index+1);
      detail.append(heading,intro,action,original);
      fragment.append(detail);
    });
    list.replaceChildren(fragment);
    tally.textContent = hits.length ? hits.length + ' of ' + entries.length : 'No matches. Try a shorter term.';
    more.hidden = hits.length <= limit;
    more.textContent = 'Show all '+hits.length;
  }
  finder.addEventListener('input',()=>{limit=5;renderIndex()});
  one('#index-clear').addEventListener('click',()=>{
    finder.value='';
    limit=5;
    renderIndex();
    finder.focus();
  });
  more.addEventListener('click',()=>{
    limit=entries.length;
    renderIndex();
    list.querySelectorAll('summary')[5]?.focus();
  });
  renderIndex();

  // This exercise runs entirely on this page, including feedback and reset.
  const checkForm = one('#practice-check form');
  const result = checkForm.querySelector('.feedback');
  checkForm.addEventListener('submit', event => {
    event.preventDefault();
    const v = Object.fromEntries(new FormData(checkForm));
    const matches = Number(v.rate)===4 && v.zero==='2';
    result.textContent = matches ? "Correct. 40 clicks divided by 1,000 views gives 4%. A rate for Ad C is undefined because it has no views." : "Try again. Add the counts before dividing. Check whether a rate is defined when there are no views.";
    if (result.getBoundingClientRect().bottom > innerHeight) result.scrollIntoView({block:'nearest'});
  });
  checkForm.addEventListener('input', () => { result.textContent = '' });
  checkForm.addEventListener('reset', () => {
    result.textContent = '';
    checkForm.querySelector('input,select').focus();
  });
  all('.to-index,.end-index,.read-return a').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      link.closest('dialog')?.close();
      jumpTo('field-index');
    });
  });

  // Only public, enumerated examples go into URLs. Notes and checkmarks stay in memory.
  const takeaway=(() => {
    const edition="anthropic-claude-code-agent-handbook";
    const text=selector=>one(selector).textContent.trim();
    const shared=params.get('via')==='example';
    const origin=shared?'example':document.referrer.startsWith('https://aipmandy.github.io/FreeKit/')?'freekit':document.referrer?'referral':'direct';
    const recorded=new Set();
    function metric(name){
      if(recorded.has(name))return;
      recorded.add(name);
      const key='freekit.'+edition+'.'+origin+'.'+name;
      try{sessionStorage.setItem(key,String((Number(sessionStorage.getItem(key))||0)+1))}catch{}
      document.dispatchEvent(new CustomEvent('freekit:handbook',{detail:{edition,origin,name,language:t('zh','en')}}));
    }
    function sampleURL(){
      const address=new URL(one('link[rel="canonical"]').href);
      current.forEach((value,key)=>address.searchParams.set(key,value));
      address.searchParams.set('lang',t('zh','en'));
      address.searchParams.set('via','example');
      address.hash='take-home';
      return address.href;
    }
    function selection(){
      return [text('#case-title'),text('#case-input')];
    }
    function steps(){
      return [
        t("在副本里固定一份最小输入，记录当前结果和预期结果。", "Use a copy. Save a minimal input, the actual result and the expected result."),
        [
          t("预期失败的测试确实失败，修正后通过，旧测试保持通过。", "The test fails before the fix and passes after it. Existing tests still pass."),
          t("任选一列手算总数，筛选前后都与原表一致。", "Recalculate one column manually and match it to the source before and after filtering."),
          t("打开空白、失败和恢复三个状态，均能回到主流程。", "Check empty, failed and recovered states. Each must lead back to the task."),
          t("用同一时间窗口的点击和曝光重算点击率。曝光为零时标为不可计算。", "Recalculate clicks divided by impressions over the same period. Flag zero impressions as undefined.")
        ][selected],
        t("用相同输入再跑一次，留下前后证据和需要人工复查的差异。", "Run the same input again. Keep before and after evidence and flag any remaining differences.")
      ];
    }
    const sheet=one('#take-home');
    // Keep classic handbook controls usable if the browser still has an earlier page.
    if(!sheet)return {begin(){},update(){},share:()=>copy(sampleURL())};
    const open=document.createElement('button');
    open.id='take-open';
    open.type='button';
    open.setAttribute('aria-expanded','false');
    open.setAttribute('aria-controls','take-home');
    one(".desk .terminal").append(open);
    const get=id=>sheet.querySelector('#take-'+id);
    const boxes=Array.from(sheet.querySelectorAll('input[type="checkbox"]'));
    const draftFields=[get('goal'),get('issue')];
    let previous,missing=false;
    const name=()=>t("案例验收单", "Acceptance test");
    const topic=()=>t("AI 项目的作品集表达", "Presenting an AI project in a portfolio");
    function sum(){
      const count=boxes.filter(b=>b.checked).length;
      get('progress').textContent=count===3?t('已核对 3 项','All 3 checked'):t('已核对 ','Checked ')+count+' / 3';
      if(count===3)metric('checklist_complete');
    }
    function asText(){
      return [name()+' · '+text('#take-name'),text('#take-example'),'',
        ...steps().map((line,i)=>(boxes[i].checked?'[x] ':'[ ] ')+line),
        '',t('公开练习链接','Public exercise link'),sampleURL(),'Andy · FreeKit'].join('\n');
    }
    function clearDraft(){
      get('error').textContent='';
      draftFields.forEach(el=>el.removeAttribute('aria-invalid'));
      get('out').hidden=true;
      get('note').textContent='';
    }
    function update(){
      const key=JSON.stringify([...current]);
      if(key!==previous){
        boxes.forEach(el=>el.checked=false);
        if(previous!==undefined)missing=false;
        previous=key;
      }
      clearDraft();
      open.textContent=t("生成案例验收单", "Build a test plan")+'  ↓';
      const [title,body]=selection();
      get('name').textContent=title;
      get('example').textContent=body;
      get('type').textContent=name();
      get('scope').textContent=topic();
      const labels={
        back: t("↑ 返回任务", "↑ Back to task"),
        check: t("交付前核对", "Before you hand it over"),
        copy: t("复制记录", "Copy review"),
        save: t("下载 TXT", "Save TXT"),
        share: t("复制公开练习链接", "Copy exercise link"),
        safe: t("链接只打开公开示例，不含你的输入、勾选和咨询草稿。", "Links open a public example. Your inputs, checks and consultation draft stay private."),
        prepare: t("带着结果咨询 Andy", "Discuss your work with Andy"),
        fit: t("单次咨询前，先写清问题", "Plan a one-time consultation"),
        offer: t("如果还不确定下一步怎么做，可把目标和难点整理好，再到个人官网咨询。是否适合、费用、时长和交付范围由双方事先确认。", "If you need help deciding what to do next, prepare a question for Andy. Confirm fit, fees, duration and scope before booking."),
        privacy: t("这里只生成草稿，不联网提交。请隐去姓名、客户信息和内部数据。", "This draft stays on this page. Leave out names, client details and confidential data."),
        goal: t("你希望做出什么？（6–160 字）", "What do you want to achieve? (6–160 characters)"),
        issue: t("试过什么，卡在哪里？（6–160 字）", "What have you tried and where are you stuck? (6–160 characters)"),
        make: t("生成咨询草稿", "Prepare draft"),
        next: t("还未发送。复制后到官网选择单次咨询，粘贴到需求栏，确认再提交。", "Nothing has been sent. Copy the draft, select a one-time consultation on the Chinese form, paste it into the request field and review it before submitting."),
        copyNote: t("复制草稿", "Copy draft"),
        go: t("前往官网预约 ↗", "Open form (ZH) ↗")
      };
      sheet.querySelectorAll('[data-word]').forEach(el=>{el.textContent=labels[el.dataset.word]});
      steps().forEach((line,i)=>boxes[i].nextElementSibling.textContent=line);
      get('shared').hidden=!shared;
      get('shared').textContent=missing ?
        t('原示例已变更，已打开当前可用的练习。','That example has changed. You can use the current exercise instead.') :
        t('这是公开练习。请按你自己的情况核对。','This is a public exercise. Make your own checks below.');
      sum();
    }
    function reveal(focus){
      sheet.hidden=false;
      open.setAttribute('aria-expanded','true');
      if(focus){
        get('name').focus({preventScroll:true});
        sheet.scrollIntoView({block:'start'});
        metric('sheet_open');
      }
    }
    function begin(){
      metric('visit');
      if(shared||location.hash==='#take-home'){
        missing=shared && ([...current].some(([key,value])=>params.get(key)!==value) ||
          [...params.keys()].some(key=>!current.has(key)&&key!=='lang'&&key!=='via'&&!key.startsWith('utm_')));
        update();
        reveal(false);
        if(shared)metric('shared_open');
      }
    }
    open.addEventListener('click',()=>reveal(true));
    get('back').addEventListener('click',()=>{
      sheet.hidden=true;
      open.setAttribute('aria-expanded','false');
      open.focus({preventScroll:true});
      open.scrollIntoView({block:'center'});
    });
    boxes.forEach(box=>box.addEventListener('change',sum));
    async function copyHere(value,msg,event){
      await copy(value,msg);
      if(manual.open)return;
      metric(event);
      if(event==='result_copy' && boxes.every(b=>b.checked) && value===asText())metric('review_activated');
    }
    get('copy').addEventListener('click',()=>copyHere(asText(),t('已复制核对记录','Review copied'),'result_copy'));
    get('save').addEventListener('click',()=>{
      try{
        const temp=URL.createObjectURL(new Blob(['\uFEFF',asText()],{type:'text/plain;charset=utf-8'}));
        const file=document.createElement('a');
        file.download=edition+'-'+t('核对记录','review')+'.txt';
        file.href=temp;
        sheet.append(file);file.click();file.remove();
        setTimeout(()=>URL.revokeObjectURL(temp),4000);
        metric('download_requested');
        say(t('已请求下载。若未保存，请复制记录。','Download requested. You can also copy the review.'));
      }catch{say(t('浏览器无法下载，请使用复制。','Download unavailable. Use Copy instead.'))}
    });
    async function share(){
      await copyHere(sampleURL(),t('已复制公开示例链接','Public example link copied'),'share_link_copy');
    }
    get('share').addEventListener('click',share);
    get('ask').addEventListener('toggle',()=>{if(get('ask').open)metric('consult_open')});
    draftFields.forEach(field=>field.addEventListener('input',clearDraft));
    get('form').addEventListener('submit',e=>{
      e.preventDefault();
      clearDraft();
      const bad=draftFields.find(el=>el.value.trim().length<6);
      if(bad){
        bad.setAttribute('aria-invalid','true');
        get('error').textContent=t('请把目标和卡点各写满 6 个字符。','Use at least six characters each for your goal and obstacle.');
        bad.focus();
        return;
      }
      const [goal,issue]=draftFields.map(el=>el.value.trim());
      get('note').textContent=[t('希望单次咨询','One-time consultation request')+' · '+topic(),
        t('我用过的练习','Exercise')+' · '+name()+' / '+edition,
        t('入口','Source')+' · '+({example:t('分享练习','Public exercise'),freekit:'FreeKit',referral:t('外部链接','Referral'),direct:t('直接访问','Direct')})[origin],
        t('希望达成','Goal')+' · '+goal,t('目前的卡点','Obstacle')+' · '+issue,
        t('请先确认是否适合、时间和费用。','Please confirm fit, availability and fees first.')].join('\n');
      get('out').hidden=false;
      get('note').focus();
      metric('brief_ready');
    });
    get('copy-note').addEventListener('click',()=>copyHere(get('note').textContent,t('已复制，尚未发送','Copied. Nothing has been sent.'),'brief_copy'));
    get('consult').addEventListener('click',()=>metric('consult_form_open_requested'));
    return {begin,update,share};
  })();


  const title = document.title;
  const desc = one('meta[name="description"]');
  const summary = desc.content;
  function localize() {
    root.lang = t('zh-CN','en');
    lang.lang = t('en','zh-CN');
    lang.setAttribute('aria-label',t('EN · Switch to English','中文 · 切换到中文'));
    document.title = t(title,lang.dataset.title);
    desc.content = t(summary,lang.dataset.description);
    for (const key of ['title','description']) {
      const value = key==='title' ? document.title : desc.content;
      all('meta[property="og:'+key+'"],meta[name="twitter:'+key+'"]').forEach(el=>{el.content=value});
    }
    openMenu(false);
    all('[data-zh-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.zhLabel,el.dataset.enLabel)));
    renderTask();
  }
  lang.addEventListener('click', () => {
    english = !english;
    const code = t('zh','en');
    try { localStorage.setItem(langKey,code) } catch {}
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang',code);
      try {history.replaceState(history.state,'',url)} catch {}
    }
    root.classList.toggle('show-source',!!one('.original-source') && scrollY > one('.colophon').offsetTop);
    localize();
  });
  localize();
  takeaway.begin();
  if (location.hash) requestAnimationFrame(() => {
    const id = location.hash.slice(1);
    showTarget(id);
    document.getElementById(id)?.scrollIntoView({block:'start',behavior:'instant'});
  });
})();
