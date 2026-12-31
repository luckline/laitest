(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const paths = {
    school:'M2 8 12 3l10 5-10 5L2 8Zm4 2v6q6 5 12 0v-6m4-2v8',
    code:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
    globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z',
    home:'M3 11 12 3l9 8v10h-6v-7H9v7H3Z',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
    pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    building:'M3 21h18M5 21V3h10v18m0-12h5v12M9 7h2m-2 4h2m-2 4h2',
    case:'M3 7h18v13H3zM8 7V4h8v3M3 12q9 4 18 0M12 12v3',
    reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6', save:'M6 3h12v18l-6-4-6 4Z',
    link:'M14 4h6v6M20 4 10 14M10 5H4v15h15v-6',
    check:'M4 12l5 5 11-11', close:'M6 6l12 12M6 18 18 6',
    light:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4',
    copy:'M9 9h12v12H9ZM5 15H3V3h12v2'
  };
  const icon = key => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[key]+'"/></svg>';
  document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
  const esc = str => String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const external = (url,label,cls='') => '<a href="'+esc(url)+'" class="'+cls+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' '+icon('link')+'</a>';
  const mobile = matchMedia('(max-width:800px)');
  const params = new URLSearchParams(location.search);
  const teaching = params.get('category')==='teacher';
  const categoryLink = document.querySelector(teaching?'[data-category=teacher]':'[data-category=qa]');
  categoryLink.dataset.view='all';
  categoryLink.setAttribute('aria-current','page');
  if(teaching) {
    document.body.classList.add('teaching');
    document.title='天津职校教师社招 · Luckline 求职';
    document.querySelector('link[rel=canonical]').href='https://laitest.tech/jobs?category=teacher';
    document.querySelector('h1').textContent='天津职校教师社招';
    document.querySelector('.sub').innerHTML='计算机 · 信息技术<span>，面向社会人员的中职、技工学校与高职教师岗位。</span>';
    document.querySelector('#channels h2').textContent='按授课方向找机会';
    document.querySelector('#channels>p').textContent='搜索天津职业院校的教师招聘公告。请核对岗位表中的招聘对象、教师资格、专业代码和后续截止通知，排除限应届岗位及培训机构。';
    $('q').placeholder='搜学校、课程或证书';
    $('fields').setAttribute('aria-label','授课方向');
    document.querySelector('[data-mode=live]').textContent='社招公告';
    document.querySelector('[data-mode=archive]').hidden=false;
    $('city').setAttribute('aria-label','区域或意向校区');
    $('city').options[0].text='全部区域';
    $('type').setAttribute('aria-label','学校类型');
    $('type').replaceChildren(new Option('学校类型',''));
    $('level').setAttribute('aria-label','教龄要求');
    $('level').replaceChildren(new Option('教龄要求',''),new Option('未列年限','unknown'),new Option('要求教龄','teaching'));
    $('order').replaceChildren(new Option('最近发布','date'),new Option('教龄从低到高','years'),new Option('即将截止','end'));
  }
  const topics = teaching ? {
    '计算机':'天津 职业学校 计算机教师 社会招聘',
    '信息技术':'天津 中职 信息技术教师 公开招聘',
    '程序设计':'天津 职业院校 Python 专业课教师 招聘',
    '计算机网络':'天津 职业学校 计算机网络 实训教师 招聘',
    '办公应用':'天津 中职 办公软件 计算机教师 招聘'
  } : {
    '支付':'支付 测试开发工程师', '电商':'电商 测试开发工程师', 'CRM':'CRM 测试经理',
    '商业化':'商业化 测试开发', '广告':'广告系统 测试开发', '金融交易':'交易系统 测试开发',
    'AI 测试':'AI 测试开发', '软件测评':'软件测评 测试经理', '系统软件':'资深测试开发工程师',
    '企业软件':'自动化测试 质量经理', '金融科技':'金融科技 测试开发', '零售':'零售 测试经理'
  };
  const sites = teaching ? [
    ['高校人才网 · 天津中职','查找中专、职高和技师学院的专业课教师，留意社招条件。','https://m.gaoxiaojob.com/rczhaopin/tianjin/zhongzhi_zyzhongzhijiaoshi'],
    ['天津政务网 · 学校名录','在教育分类查找中职和高职学校，核对办学性质、地址与官方联系方式。','https://www.tj.gov.cn/zwgk/ggqsydwxxgk/'],
    ['天津职业大学','查阅高职教师岗位表、招聘对象和专业能力考核安排。','https://rsc.tjtc.edu.cn/gkzp1.htm'],
    ['天津工业职业学院','同时查看公开招聘方案和分岗位报名截止通知。','https://hrc.pctj.edu.cn/gkzp.htm'],
    ['天津商务职业学院','留意计算机类专业课岗位的企业经历和高级职称条件。','https://rsc.tcc1955.edu.cn/gkzp.htm'],
    ['天津音乐学院 · 人事处','在招聘方案中查找附属中等音乐学校的文化课、信息技术教师。','https://rsc.tjcm.edu.cn/gkzp/zpfa.htm']
  ] : [
    ['国聘','国企和央企社招，关注支付、清算和交易系统。','https://www.iguopin.com/job'],
    ['北京市人社局','查找市属事业单位公开招聘，留意户籍、年龄和报名期限。','https://rsj.beijing.gov.cn/xxgk/gkzp/'],
    ['中国农业银行','选择社会招聘，关注农银金科和测试开发岗。','https://career.abchina.com/'],
    ['中国中化','在中化数智的社招职位里查找质量控制和自动化。','https://sinochem.hotjob.cn/SU610b91ee0dcad4106ff11c21/pb/social.html?orgCode=0%2F5'],
    ['Apple 招聘','搜索 Quality Engineer、SDET 和 Apple Pay，核对工作地点。','https://jobs.apple.com/zh-cn/search'],
    ['渣打银行','在中国地区搜索 Test Automation、QA 和 Testing。','https://jobs.standardchartered.com/'],
    ['猎聘 · 北京测试','关注测试架构师、测试专家、资深测试开发和质量负责人。','https://www.liepin.com/city-bj/career/ceshi/'],
    ['BOSS 直聘 · 北京测试研发','按职位名称反查用人单位，区分直签和项目驻场。','https://www.zhipin.com/zhaopin/95b334c1b07c1c730nd809y5Fw~~/'],
    ['汇丰招聘','搜索 Test Lead、SDET 或 Quality Engineering。','https://apply.careers.hsbc.com/']
  ];
  const localKey=teaching?'luckline.jobs.teachers.v1':'luckline.jobs.v1';
  let records={saved:[],applied:[]}, roles=[], view='all', mode='live', direction='', topic=Object.keys(topics)[0], selected='', toastTimer;
  const clock = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'});
  const cnDate = () => clock.format(new Date());
  const expired = j => j.deadline && j.deadline<cnDate();
  const bucket = j => {
    if(expired(j)) return teaching?'archive':'pending';
    return j.pending?'pending':'live';
  };
  const senior = j => j.lead || j.years>=5 || /高级|资深|专家/.test(j.title);
  const areas = j => j.fields.map(field=>j.related?.includes(field)?field+' 相关':field);
  const years = j => j.yearsLabel || (j.years ? j.years+' 年以上' : '年限未注明');
  const isSaved = id => records.saved.includes(id);
  const isApplied = id => records.applied.includes(id);

  function message(text) {
    const toast=$('toast');
    if($('sheet').open) $('sheet').append(toast); else document.body.append(toast);
    toast.textContent=text;
    toast.hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>toast.hidden=true,2000);
  }
  function toggle(key,id) {
    const ids=records[key], adding=!ids.includes(id);
    records[key]=adding ? [...ids,id] : ids.filter(x=>x!==id);
    try {
      localStorage.setItem(localKey,JSON.stringify(records));
      message(key==='saved'?(adding?'已收藏到当前浏览器':'已取消收藏'):(adding?'已标记投递，未发送简历':'已取消投递标记'));
    } catch { message('浏览器限制存储，标记仅本页有效'); }
    if(!adding && (view==='saved' || mode==='applied')) $('sheet').close();
    render();
  }
  function status(j) {
    if(expired(j)) return '已截止';
    if(j.pending) return '待复核';
    if(j.deadline) return '<span class="urgent">'+(j.deadline===cnDate()?'今天截止':j.deadline+' 截止')+'</span>';
    if(j.rolling) return '招满即止';
    return teaching?'未列截止日 · 先确认余缺':'官网职位';
  }
  function byLevel(j) {
    const v=$('level').value;
    if(!v) return true;
    if(v==='teaching') return j.years>0;
    if(v==='lead') return j.lead;
    if(v==='senior') return senior(j);
    if(v==='unknown') return j.years===null;
    return j.years>=Number(v);
  }
  function results(target=mode) {
    const terms=$('q').value.trim().toLowerCase().split(/\s+/);
    const order=$('order').value;
    const filtered=roles.filter(j=>{
      if(view==='saved') { if(!isSaved(j.id)) return false; }
      else if(target==='applied') { if(!isApplied(j.id)) return false; }
      else if(bucket(j)!==target) return false;
      const text=[j.title,j.company,j.original,j.type,j.city,j.work,j.require,j.certificate,j.source,...j.fields,...j.skills].join(' ').toLowerCase();
      return terms.every(t=>text.includes(t)) && j.city.includes($('city').value)
        && (!$('type').value || j.type===$('type').value) && byLevel(j)
        && (!direction || j.fields.includes(direction));
    });
    return filtered.sort((a,b)=>{
      if(order==='years') return (a.years||0)-(b.years||0);
      if(order==='exp') return (b.years||0)-(a.years||0);
      if(order==='date') return (b.date||'').localeCompare(a.date||'');
      if(order==='end') return (a.deadline||'9999').localeCompare(b.deadline||'9999');
      return Number(b.city.includes('北京'))-Number(a.city.includes('北京'));
    });
  }
  function roleMark(j) {
    const symbol=teaching?'school':j.type==='外企'?'globe':j.lead?'building':'code';
    return '<span class="role-mark" data-icon-type="'+symbol+'">'+icon(symbol)+'</span>';
  }
  function jobtop(j) {
    return '<span class="jobtop">'+esc(j.company)+'<span class="orgtype" data-type="'+esc(j.type)+'">'+esc(j.type)+'</span></span>';
  }
  const meta = j => '<span class="meta"><span>'+icon('pin')+esc(j.location||j.city)+'</span><span>'+esc(years(j))+'</span><span>'+esc(j.degree)+'</span></span>';
  function teacherInfo(j) {
    if(!teaching) return '';
    return '<span class="job-note"><time datetime="'+esc(j.date)+'">'+esc(j.date)+(j.platform?' 收录':' 发布')+'</time> · '+esc(j.certificate)+'</span>';
  }
  function saveButton(j,full=false) {
    const marked=isSaved(j.id);
    return '<button class="save '+(full?'action':'')+'" data-save="'+j.id+'" aria-label="收藏'+esc(j.title)+'" aria-pressed="'+marked+'">'+icon('save')+(full?(marked?'已收藏':'收藏'):'')+'</button>';
  }
  function card(j) {
    return '<article class="job'+(selected===j.id?' selected':'')+'"><button class="jobmain" data-id="'+j.id+'" aria-pressed="'+(selected===j.id)+'">'+
      roleMark(j)+'<strong>'+esc(j.title)+'</strong>'+jobtop(j)+meta(j)+teacherInfo(j)+
      '<span class="row"><span class="domain">'+esc(areas(j).join(' · '))+'</span>'+(isApplied(j.id)?'<span class="done">已投递</span>':'')+
      '<span>'+status(j)+'</span></span></button>'+saveButton(j)+'</article>';
  }
  function detail(j) {
    const sent=isApplied(j.id), closed=bucket(j)!=='live';
    const date=j.date&&!teaching?' · '+j.date+(j.platform?' 平台收录':' 发布'):'';
    return '<div class="inside"><div class="company-row">'+roleMark(j)+jobtop(j)+'</div>'+'<h2>'+esc(j.title)+'</h2>'+
      (j.original?'<p class="original">'+esc(j.original)+'</p>':'')+meta(j)+teacherInfo(j)+
      '<div class="tags">'+[...areas(j),...j.skills].map(t=>'<span class="tag">'+esc(t)+'</span>').join('')+'</div>'+
      (closed||teaching?'<p class="warning">'+status(j)+(closed?' · '+esc(j.note):'')+'</p>':'')+
      '<div class="actions">'+external(j.url,closed?'查看记录':'查看招聘原文','btn')+saveButton(j,true)+
      (closed&&!sent?'':'<button class="action" aria-pressed="'+sent+'" data-sent="'+j.id+'">'+icon('check')+(sent?'已投递':'标为已投')+'</button>')+'</div>'+
      '<div class="copyline"><h3>工作内容</h3><p>'+esc(j.work)+'</p><h3>任职要求</h3><p>'+esc(j.require)+'</p>'+
      (j.salary?'<p>参考薪资 '+esc(j.salary)+'</p>':'')+'</div>'+
      '<div class="focus"><h3>'+icon('light')+(teaching&&closed?'后续关注':'投递建议')+'</h3><p>'+esc(j.focus)+'</p></div>'+
      '<div class="source">'+external(j.url,j.source)+esc(date)+' · '+status(j)+
      (closed?'':'<p>'+esc(j.note)+'</p>')+(j.apply?external(j.apply,j.applyLabel||'单位招聘入口'):'')+'</div></div>';
  }
  function showDetails(j) {
    const sheet=$('sheet');
    if(!j || mobile.matches) $('panel').replaceChildren();
    $('panel').hidden=!j || mobile.matches;
    if(!j){sheet.close();return;}
    if(!mobile.matches) $('panel').innerHTML=detail(j);
    if(sheet.open) $('sheet-body').innerHTML=detail(j);
  }
  function render() {
    document.querySelectorAll('nav [data-view]').forEach(el=>{
      if(el.dataset.view===view) el.setAttribute('aria-current','page'); else el.removeAttribute('aria-current');
    });
    $('saved-count').textContent=roles.filter(j=>isSaved(j.id)).length;
    $('channels').hidden=view!=='channels';
    $('board').hidden=view==='channels';
    if(view==='channels') { renderTopic(); return; }
    document.querySelector('.modes').hidden=view==='saved';
    document.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===mode));
    document.querySelectorAll('[data-field]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.field===direction));
    const items=results();
    const current=items.find(j=>j.id===selected)||items[0];
    selected=current?.id||'';
    $('result-heading').innerHTML='共 <strong>'+items.length+'</strong> 个职位';
    $('list').innerHTML=items.map(card).join('');
    showDetails(current);
    $('empty').hidden=!!items.length;
    const pending=mode==='pending' && view!=='saved';
    const pendingCount=results('pending').length;
    const archived=teaching?results('archive').length:0;
    if(teaching) document.querySelector('[data-mode=archive]').textContent='已截止'+(archived?' · '+archived:'');
    document.querySelector('.modes [data-mode="pending"]').textContent='待复核'+(pendingCount?' · '+pendingCount:'');
    $('note').textContent=teaching && mode==='archive'?'往期报名已结束，仅供了解学校、资格要求和招聘时间。':
      pending?(teaching?'公告时效或余缺尚待核实，请先向学校确认。':'仅留存平台待核实的线索及已截止公告，不计入默认列表。'):'收藏和投递标记只保存在当前浏览器。标记不会提交简历，申请请到招聘原文办理。';
    if(!items.length){
      const title=view==='saved'?'暂无符合条件的收藏':mode==='applied'?'暂无符合条件的投递记录':'暂未找到匹配职位';
      const reference=view==='all' && mode==='live' ?
        (pendingCount?'<button data-mode="pending">查看 '+pendingCount+' 条待复核记录</button>':'')+
        (archived?'<button data-mode="archive">查看 '+archived+' 条往期公告</button>':''):'';
      $('empty').innerHTML='<h3>'+title+'</h3><p>'+(direction?'暂未核实符合当前条件的'+esc(direction)+'岗位。可到招聘渠道继续搜索。':'试试放宽筛选条件，或返回全部职位。')+'</p>'+reference+'<button data-view="all">查看全部职位</button><button data-view="channels">去招聘渠道 '+icon('link')+'</button>';
    }
  }
  function renderTopic() {
    document.querySelectorAll('[data-topic]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.topic===topic));
    const keyword=topics[topic], query=encodeURIComponent(keyword);
    const links=teaching?
      external('https://www.baidu.com/s?wd='+query,'百度搜索','btn')+
      external('https://www.bing.com/search?q='+query,'必应搜索','action')+
      external('https://www.zhipin.com/web/geek/job?city=101030100&query='+encodeURIComponent(topic+'教师'),'BOSS 直聘','action'):
      external('https://www.liepin.com/zhaopin/?city=010&dq=010&key='+query,'猎聘','btn')+
      external('https://www.zhipin.com/web/geek/job?city=101010100&query='+query,'BOSS 直聘','action')+
      external('https://www.zhaopin.com/sou/jl530/?kw='+query+'&kt=3','智联招聘','action');
    $('query-links').innerHTML='<div class="query"><strong>'+(teaching?'':'北京 · ')+esc(keyword)+'</strong><button data-action="copy">'+icon('copy')+'复制关键词</button></div><div class="actions">'+links+'</div>';
  }
  function clear() {
    for(const id of ['q','city','level','type']) $(id).value='';
    $('order').selectedIndex=0; direction='';selected='';
    $('fields').scrollLeft=0;
  }
  function init(data) {
    roles=data.roles;
    try {
      const saved=JSON.parse(localStorage.getItem(localKey));
      for(const key of Object.keys(records)) if(Array.isArray(saved?.[key])) records[key]=saved[key];
    } catch { /* In-memory marks remain available without browser storage. */ }
    $('checked').textContent=data.checked.replaceAll('-','.')+' 核对';
    if(teaching) new Set(roles.map(j=>j.type)).forEach(type=>$('type').add(new Option(type,type)));
    new Set(roles.flatMap(j=>j.city.split('、'))).forEach(city=>$('city').add(new Option(city,city)));
    const chips=(arr,key)=>arr.map(t=>'<button type="button" data-'+key+'="'+esc(t)+'">'+esc(t||'全部方向')+'</button>').join('');
    $('fields').innerHTML=chips(['',...Object.keys(topics)],'field');
    $('topics').innerHTML=chips(Object.keys(topics),'topic');
    $('sites').innerHTML=sites.map(([name,desc,url])=>'<a class="site" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer"><strong>'+esc(name)+icon('link')+'</strong><p>'+esc(desc)+'</p></a>').join('');
    $('filters').onsubmit=e=>e.preventDefault();
    $('filters').oninput=()=>{selected='';render();};
    $('filters').onreset=e=>{e.preventDefault();clear();render();};
    $('order').onchange=()=>{selected='';render();};
    document.addEventListener('click',async e=>{
      const button=e.target.closest('button');
      if(!button) return;
      const d=button.dataset;
      if(d.view) {
        if(d.view==='channels' && direction) topic=direction;
        view=d.view;mode='live';clear();render();window.scrollTo(0,0);
      } else if(d.mode) {mode=d.mode;selected='';render();}
      else if(d.field!==undefined) {direction=d.field;selected='';render();}
      else if(d.topic){topic=d.topic;renderTopic();}
      else if(d.action==='copy'){
        try{await navigator.clipboard.writeText(topics[topic]);message('已复制搜索关键词');}
        catch{message('请长按关键词复制');}
      }
      else if(d.action==='close') $('sheet').close();
      else if(d.save || d.sent) toggle(d.save?'saved':'applied',d.save||d.sent);
      else if(d.id){
        selected=d.id;
        document.querySelectorAll('[data-id]').forEach(b=>{
          const match=b.dataset.id===selected;
          b.closest('article').classList.toggle('selected',match);
          b.setAttribute('aria-pressed',match);
        });
        if(mobile.matches){$('sheet').showModal();$('sheet').scrollTop=0;}
        showDetails(roles.find(j=>j.id===selected));
        if(!mobile.matches && $('panel').getBoundingClientRect().top<0) $('panel').scrollIntoView();
      }
    });
    mobile.addEventListener('change',()=>{$('sheet').close();render();});
    let today=cnDate();
    function checkDate(){
      if(cnDate()===today) return;
      today=cnDate(); $('sheet').close(); render();
    }
    document.addEventListener('visibilitychange',checkDate);
    setInterval(checkDate,60000);
    const start=params.get('job');
    const entry=roles.find(j=>j.id===start);
    if(entry) {selected=start; mode=bucket(entry);}
    render();
    if(entry && mobile.matches) $('list').querySelector('[aria-pressed=true][data-id]')?.click();
    $('load').hidden=true;
  }
  fetch(teaching?'/jobs/teachers.json':'/jobs/roles.json',{cache:'no-cache'}).then(r=>{
    if(!r.ok) throw new Error('职位列表读取失败');
    return r.json();
  }).then(init).catch(()=>{
    $('load').innerHTML='职位暂时无法读取，<a href="'+esc(location.href)+'">重新加载</a>';
  });
})();
