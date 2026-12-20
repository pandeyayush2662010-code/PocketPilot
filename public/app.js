import {renderStudentTools, bindStudentTools} from './student-tools.js?v=6'
import {mountSpending} from './spending.js?v=12'
import {renderHabitTools, bindHabitTools} from './habit-tools.js?v=11'
import {categories, categorize, dateKey, initial, money, monthSheet, repeat, shortRupees, total, weekdays} from './budget.js'
const $ = selector => document.querySelector(selector)
const main = $('main')
const modal = $('dialog')
const icon = name => `<i data-lucide="${name}" aria-hidden="true"></i>`
const escape = value => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const cents = value => Math.round(Number(value)*100)
const displayDate = day => new Date(day+'T12:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'})
const route = () => location.hash.slice(1).split('/')[0] || 'home'
let pageData
const key = 'pilot:demo'
let timer
let filter = 'All'
const refreshIcons = () => window.lucide?.createIcons()
function notify(message, undo) {
  clearTimeout(timer)
  const notice = $('#notice')
  notice.textContent = message
  if (undo) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = 'Undo'
    button.onclick = () => {
      undo()
      save()
      notify('Undone')
    }
    notice.append(button)
  }
  notice.hidden = false
  timer = setTimeout(()=>notice.hidden = true, undo ? 7000 : 4000)
}
// A styled replacement for window.confirm.
function ask(title, body, label, onYes) {
  modal.innerHTML = `<form><h2>${title}</h2><p>${body}</p><div class="dialog-actions">${action('close','Cancel','outline')}<button class="btn accent">${label}</button></div></form>`
  modal.setAttribute('aria-label', title)
  modal.querySelector('form').onsubmit = event => {
    event.preventDefault()
    onYes()
  }
  modal.showModal()
}
const toolsKey = 'semspend:student-tools'
function startOwn() {
  ask('Start your own budget?', 'This clears the sample expenses, goal and reimbursements from this browser. You can bring the sample back with Reset demo.', 'Clear and start', () => {
    pageData = {...initial(false), own: true}
    try {localStorage.setItem(toolsKey, JSON.stringify({reimbursements: [], essentials: 0}))} catch {}
    save()
    edit('budget')
  })
}
function save() {
  try {localStorage.setItem(key, JSON.stringify(pageData))}
  catch {notify('Browser storage is unavailable. Changes will last until you reload.')}
  modal.close()
  render()
}
function load() {
  if (pageData) return
  try {pageData = JSON.parse(localStorage.getItem(key))} catch {pageData = null}
  pageData ||= initial(true)
}
const action = (id,label,css='',symbol='') => `<button type="button" class="${css}" data-do="${id}">${symbol?icon(symbol):''}${label}</button>`
const brand = `<a class="brand" href="#home"><span class="brand-mark" aria-hidden="true">₹</span>SemSpend</a>`
function navigation() {
  const tabs = [['dashboard','Overview','layout-grid'],['expenses','Expenses','receipt-text'],['goal','Savings','piggy-bank'],['recap','Recap','chart-pie']]
  const inApp = ['dashboard','expenses','goal'].includes(route())
  document.body.classList.toggle('workspace', inApp)
  const menu = tabs.map(([id,title,symbol]) =>
    `<a href="#${id}" ${route()===id?'aria-current="page"':''}>${icon(symbol)}${title}</a>`).join('')
  const demoButton = '<a class="btn accent" href="#dashboard">Try the demo</a>'
  $('nav').innerHTML = brand + (inApp
    ? `<div class="tabs">${menu}${action('add','Add expense','btn quick','plus')}</div>`
    : `<div class="links">${demoButton}</div>`)
}
const monthSpent = data => total(data.entries.filter(e=>e.date.startsWith(dateKey().slice(0,7))))
// Purchases logged more than once, offered as one-tap entries.
function usuals(entries) {
  const groups = new Map()
  for (const entry of [...entries].sort((a,b)=>b.date.localeCompare(a.date))) {
    const name = entry.title.trim().toLowerCase()
    if (!groups.has(name)) groups.set(name, {latest: entry, count: 0})
    groups.get(name).count++
  }
  return [...groups.values()].filter(group=>group.count>1).sort((a,b)=>b.count-a.count).slice(0,3).map(group=>group.latest)
}
function balance(data) {
  if (!data.budget) return `<section class="balance empty"><div><h2>Set your monthly budget</h2><p>Enter what you can spend this month. SemSpend shares what’s left over the days left.</p></div>${action('budget','Set budget','btn accent','plus')}</section>`
  const {cells, blanks, pace, spent} = monthSheet(data.entries, data.budget)
  const month = new Date().toLocaleDateString('en-IN',{month:'long'})
  const status = {
    ok: ['circle-check', `On track: ${pace.used}% spent with ${pace.elapsed}% of ${month} gone`],
    fast: ['triangle-alert', `Spending fast: ${pace.used}% spent with ${pace.elapsed}% of ${month} gone`],
    over: ['octagon-alert', `${money(-pace.left)} over your ${money(data.budget)} budget`]
  }[pace.status]
  const perDay = pace.left > 0
    ? `${money(pace.perDay)} a day for ${pace.daysLeft === 1 ? 'the last day' : `the last ${pace.daysLeft} days`}`
    : 'Nothing left to spend this month'
  const chips = usuals(data.entries).map(e=>`<button type="button" class="chip" data-do="repeat" data-id="${escape(e.id)}">${icon('plus')}${escape(e.title)} <b>${money(e.amount)}</b></button>`).join('')
  const sheet = weekdays.map(d=>`<li class="weekday" aria-hidden="true">${d}</li>`).join('')
    + '<li class="blank" aria-hidden="true"></li>'.repeat(blanks)
    + cells.map(c=>`<li class="day ${c.kind}" aria-label="${c.day} ${month}: ${money(c.amount)} ${c.kind==='past'?'spent':'to spend'}"><span aria-hidden="true">${c.day}</span><b aria-hidden="true">${shortRupees(c.amount)}</b></li>`).join('')
  return `<section class="balance ${pace.status}">
    <div class="balance-main">
      <span class="balance-label">${pace.left<0?'Over budget':`Left for ${month}`}</span>
      <div class="balance-figure"><strong>${money(Math.abs(pace.left))}</strong><p>${perDay}</p></div>
      <div class="meter" role="img" aria-label="${pace.used}% of budget spent, ${pace.elapsed}% of the month gone"><div style="width:${Math.min(100,pace.used)}%"></div><i style="left:${pace.elapsed}%" title="Today"></i></div>
      <p class="pace">${icon(status[0])}${status[1]}</p>
      <p class="meter-labels">${money(spent)} of ${money(data.budget)} spent ${action('budget','Edit budget','subtle','pencil')}</p>
      ${chips?`<div class="usuals" role="group" aria-label="Log a usual purchase for today"><span>Log again today</span>${chips}</div>`:''}
    </div>
    <div class="balance-sheet">
      <ol class="sheet ${pace.status}" aria-label="${month}, day by day">${sheet}</ol>
      <p class="sheet-key"><span class="key-past">Spent</span><span class="key-left">Yours to spend, per day</span></p>
    </div></section>`
}
function goal() {
  const {goal,target,saved} = pageData
  if (!target) return `<section class="card savings" id="goal"><h2>${icon("target")} Savings goal</h2><p>Headphones, a trip home, a little breathing room. Name it and set an amount.</p>${action('goal','Set a goal','outline','plus')}</section>`
  const percent = Math.floor(saved/target*100)
  const done = saved >= target
  return `<section class="card savings" id="goal"><div class="row"><h2>${icon("target")} Savings goal</h2>${action('goal','Edit','plain')}</div>
    <div class="goal-body"><div class="ring ${done?'done':''}" style="--value:${Math.min(100,percent)}" role="img" aria-label="${percent}% saved"><span>${percent}%</span></div>
    <div><h3>${escape(goal)}</h3><p><b>${money(saved)}</b> of ${money(target)}</p><p class="to-go">${done?'Goal reached. Nice work.':`${money(target-saved)} to go`}</p></div></div>
    ${done?'':`<div class="quick-save" role="group" aria-label="Record savings">${[10000,50000].filter(step=>step<target-saved).map(step=>`<button type="button" class="chip" data-do="save-step" data-step="${step}">+ ${money(step)}</button>`).join('')}${action('deposit','Other amount','outline')}</div>`}</section>`
}
function coaching() {
  const week = pageData.entries.filter(e=>e.date>=dateKey(-6) && e.date<=dateKey())
  const group = repeat(week)
  const due = !pageData.checkin || pageData.checkin<=dateKey(-7)
  const advice = group
    ? `<b>${escape(group[0].title)}</b> came up ${group.length} times this week, <b>${money(total(group))}</b> in all. Skipping one would keep about <b>${money(Math.round(total(group)/group.length))}</b> for your goal.`
    : week.length ? `${money(total(week))} logged in the past 7 days. Keep adding purchases; when one repeats, you’ll see it here.`
    : 'Nothing logged in the past 7 days. Add a purchase and your weekly pattern shows up here.'
  return `<section class="card coach" id="coach"><h2>${icon('lightbulb')} Weekly coach</h2><p>${advice}</p>
  ${due?action('check','Finish weekly check-in','outline','check'):`<p class="done-line">${icon('circle-check')} Checked in on ${displayDate(pageData.checkin)}</p>`}
  ${action('calendar','Add a weekly reminder','plain','calendar-plus')}</section>`
}
function entryRow(e) {
  return `<button type="button" class="entry" data-do="edit" data-id="${escape(e.id)}"><span class="symbol cat-${escape(e.category)}">${icon((categories[e.category]||categories.Other)[0])}</span><span>${escape(e.title)}<small>${escape(e.category)}, ${displayDate(e.date)}</small></span><b>${money(e.amount)}</b>${icon('chevron-right')}</button>`
}
function dayName(day) {
  if (day === dateKey()) return 'Today'
  if (day === dateKey(-1)) return 'Yesterday'
  return new Date(day+'T12:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'})
}
function expenses(full) {
  const entries = pageData.entries.filter(e=>!full || filter==='All'||e.category===filter).sort((a,b)=>b.date.localeCompare(a.date))
  const none = `<div class="empty-state">${icon('receipt-text')}<p>${full&&filter!=='All'?`No ${escape(filter)} expenses yet.`:'No expenses yet. Your first one takes a few seconds.'}</p>${action('add','Add expense','btn accent','plus')}</div>`
  if (!full) return `<section class="card transactions"><div class="row"><h2>Recent expenses</h2><a href="#expenses" data-do="all-expenses">View all</a></div>${entries.slice(0,5).map(entryRow).join('')||none}</section>`
  const days = new Map()
  for (const e of entries) days.set(e.date, [...(days.get(e.date)||[]), e])
  return `<section class="card transactions"><div class="row"><div><h2>${filter==='All'?'All expenses':`${escape(filter)} expenses`}</h2><small>${entries.length} ${entries.length===1?'purchase':'purchases'} · ${money(total(entries))}, all dates</small></div>
  <select aria-label="Filter category" id="filter">${['All',...Object.keys(categories)].map(c=>`<option value="${c}" ${c===filter?'selected':''}>${c==='All'?'All categories':c}</option>`).join('')}</select></div>
  ${[...days].map(([day,list])=>`<h3 class="day row"><span>${dayName(day)}</span><span>${money(total(list))}</span></h3>${list.map(entryRow).join('')}`).join('')||none}</section>`
}
function workspace() {
  const title = {dashboard:'Overview',expenses:'Expenses',goal:'Savings'}[route()]
  const recapLink = route()==='dashboard' ? `<a class="outline" href="#recap">${icon('chart-pie')}Month in review</a>` : ''
  return `<div class="heading"><div><h1>${title}</h1><p>${pageData.own?'Your budget':'Sample budget'}, ${new Date().toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</p></div><div class="heading-actions">${recapLink}${action('add','Add expense','btn accent','plus')}</div></div>
  ${route()==='dashboard'?`${balance(pageData)}<div class="grid overview"><section class="card spending-panel" aria-labelledby="spending-activity-title"></section><section class="card category-panel" aria-labelledby="spending-categories-title"></section>${renderHabitTools(pageData, {money, escape})}${expenses(false)}<div class="stack">${goal()}${coaching()}</div></div>${renderStudentTools()}`:route()==='expenses'?expenses(true):`<div class="grid pair">${goal()}${coaching()}</div>`}
  <div class="workspace-end">${pageData.own?'':`<p>Looking around? Swap the sample for your own numbers whenever you like.</p>${action('own','Start my own budget','outline','arrow-right')}`}${action('sample',pageData.own?'Load sample budget':'Reset demo','plain','rotate-ccw')}</div>`
}
function input(name,title,value='',type='text',extra='') {
  return `<label>${title}<input name="${name}" type="${type}" required value="${escape(value)}" ${extra}></label>`
}
let disposeInteractivePage
let renderedPage
let enteredPage
function render() {
  disposeInteractivePage?.()
  disposeInteractivePage = undefined
  load()
  navigation()
  const page = route()
  const pageTitle = {dashboard:'Overview',expenses:'Expenses',goal:'Savings',recap:'Month in review',terms:'Terms & privacy'}[page]
  document.title = pageTitle ? `${pageTitle} · SemSpend` : 'SemSpend · Student Budget Coach'
  renderedPage = page
  main.classList.toggle('entering', enteredPage !== page)
  enteredPage = page
  const isLanding = !['dashboard', 'expenses', 'goal', 'terms', 'recap'].includes(page)
  document.body.classList.toggle('home-page', isLanding)
  main.innerHTML = page==='recap'?'<section class="recap" aria-label="Month in review"></section>':['dashboard','expenses','goal'].includes(page)?workspace():page==='terms'?
    `<section class="card terms"><h1>Terms & privacy</h1><h2>Using SemSpend</h2><p>SemSpend helps you review your spending and plan a budget. Its suggestions depend on the entries you add, so check the amounts and categories. Recording savings updates your progress; it does not move money.</p><h2>Your data</h2><p>Your expenses, goals, check-ins, money-tool figures and reimbursements are saved only in this browser. SemSpend has no account and does not send your entries anywhere. Anyone with access to the browser’s storage may be able to read them. Clearing site data deletes these local records. Do not enter bank passwords or card numbers.</p><h2>Reminders</h2><p>The reminder downloads as a calendar file. Import it to create a weekly event, then use your calendar to change its alerts or delete it.</p><a href="#home">Back to home</a></section>`: '<section id="landing-root" aria-label="SemSpend"><p class="landing-loading">Loading SemSpend… <a href="#dashboard">Open the demo</a></p></section>'
  if (page === 'dashboard') {
    mountSpending(main, pageData.entries, {
      money, displayDate, escape,
      openCategory(category) {
        filter = category
        location.hash = 'expenses'
      }
    })
    bindHabitTools(main, pageData, {money})
    bindStudentTools(main, pageData, {money, escape})
  }
  const recap = main.querySelector('.recap')
  const landing = main.querySelector('#landing-root')
  if (recap || landing) {
    const styles = document.createElement('link')
    styles.rel = 'stylesheet'
    styles.href = 'recap-controls.css?v=4'
    document.head.append(styles)
    const target = recap || landing
    disposeInteractivePage = () => styles.remove()
    const module = recap ? import('./recap.js?v=21') : import('./landing-ui.js?v=13')
    module.then(ui => {
      if (!target.isConnected) return
      const unmount = recap
        ? ui.mountRecap(recap, pageData.entries, {money, escape, displayDate})
        : ui.mountLanding(landing)
      disposeInteractivePage = () => {
        unmount()
        styles.remove()
      }
      if (landing) scrollLanding()
    }).catch(error => {
      if (!target.isConnected) return
      console.error(error)
      const message = target.querySelector('p')
      if (message) message.firstChild.textContent = 'The landing page could not load. '
      else target.textContent = 'The review could not load. Reload the page to try again.'
    })
  }
  refreshIcons()
  openSection()
}
// Links such as #dashboard/coach scroll to that part of the dashboard.
function openSection() {
  const [page, part] = location.hash.slice(1).split('/')
  if (page !== 'dashboard' || !part) return
  history.replaceState(null, '', '#dashboard')
  if (part === 'own') {
    if (!pageData.own) startOwn()
    else if (!pageData.budget) edit('budget')
    return
  }
  const section = document.getElementById(part)
  if (!section) return
  section.scrollIntoView()
  section.querySelector('h2')?.setAttribute('tabindex','-1')
  section.querySelector('h2')?.focus({preventScroll:true})
}
function scrollLanding(animate = false) {
  const smooth = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches
  const behavior = smooth ? 'smooth' : 'instant'
  const target = location.hash.slice(1).split('/')[1]
  if (target) document.getElementById(target)?.scrollIntoView({behavior})
  else window.scrollTo({top: 0, behavior})
}
function amount(name,label,value,min=0.01) {
  return input(name,label,value || min===0 ? value/100:'','number',`min="${min}" max="100000000" step="0.01" placeholder="0.00"`)
}
function edit(kind,id) {
  const item = pageData.entries.find(e=>e.id===id)
  const {budget,goal,saved,target} = pageData
  const fields = {
    budget:['Monthly budget',amount('budget','Monthly limit (₹)',budget)],
    goal:['Savings goal',input('title','What are you saving for?',goal,'text','maxlength="60"')+amount('target','Target (₹)',target)+amount('saved','Already saved (₹)',saved,0)],
    deposit:['Record savings',amount('deposit','Amount set aside (₹)')],
    add:[item?'Edit expense':'Add expense',input('title','Purchase',item?.title||'','text','maxlength="70" placeholder="e.g. Bus fare"')+
      amount('amount','Amount (₹)',item?.amount)+
      `<label>Category<select name="category">${Object.keys(categories).map(c=>`<option ${c===(item?.category||'Other')?'selected':''}>${c}</option>`).join('')}</select>${item?'':'<small>Picked from the name as you type. Change it anytime.</small>'}</label>`+
      input('date','Date',item?.date||dateKey(),'date',`max="${dateKey()}"`)]
  }
  const [title,body] = fields[kind]
  const submit = {budget:'Save budget',goal:'Save goal',deposit:'Record savings',add:item?'Save changes':'Add expense'}[kind]
  modal.innerHTML = `<form><div class="row"><h2>${title}</h2>${action('close','Cancel','plain')}</div>${body}<button class="btn accent wide">${submit}</button>${item?action('delete','Delete expense','plain wide','trash-2'):''}</form>`
  const form = modal.querySelector('form')
  if (kind==='add') {
    let automatic = !item
    form.elements.category.onchange = ()=> automatic=false
    form.elements.title.oninput = event=>{
      if(automatic) form.elements.category.value=categorize(event.target.value,pageData.entries)
    }
    if(item) form.querySelector('[data-do="delete"]').onclick = ()=>{
      const index = pageData.entries.indexOf(item)
      pageData.entries.splice(index, 1)
      save()
      notify(`Deleted ${item.title}`, () => pageData.entries.splice(index, 0, item))
    }
  }
  form.elements.title?.addEventListener('input', event => event.target.setCustomValidity(''))
  form.onsubmit = event=>{
    event.preventDefault()
    const data = Object.fromEntries(new FormData(form))
    if (data.title!==undefined && !data.title.trim()) {
      form.elements.title.setCustomValidity('Type a name, not only spaces.')
      return form.elements.title.reportValidity()
    }
    if (kind==='add') {
      const entry = {...data,title:data.title.trim(),amount:cents(data.amount),id:id||crypto.randomUUID()}
      if(item) Object.assign(item,entry)
      else pageData.entries.unshift(entry)
      filter='All'
    }
    if(kind==='budget') pageData.budget=cents(data.budget)
    if(kind==='goal') Object.assign(pageData,{goal:data.title.trim(),target:cents(data.target),saved:cents(data.saved)})
    if(kind==='deposit') pageData.saved+=cents(data.deposit)
    save()
    notify({add:item?'Expense updated':'Expense added',budget:'Monthly budget updated',goal:'Savings goal saved',deposit:pageData.saved>=pageData.target?'Goal reached':'Savings recorded'}[kind])
  }
  modal.setAttribute('aria-label',title)
  modal.showModal()
  refreshIcons()
  form.querySelector('input').focus()
}
function calendar() {
  const start = dateKey(7).replaceAll('-','')
  const stamp = new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SemSpend//Student Coach//EN','BEGIN:VEVENT',
    'UID:'+crypto.randomUUID()+'@semspend','DTSTAMP:'+stamp,'DTSTART:'+start+'T180000','DURATION:PT15M','RRULE:FREQ=WEEKLY',
    'SUMMARY:SemSpend weekly budget check-in','BEGIN:VALARM','TRIGGER:-PT5M','ACTION:DISPLAY','DESCRIPTION:Review your spending and savings',
    'END:VALARM','END:VEVENT','END:VCALENDAR','']
  const anchor=document.createElement('a')
  anchor.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar'}))
  anchor.download='semspend-weekly.ics'
  anchor.click()
  setTimeout(()=>URL.revokeObjectURL(anchor.href),2000)
  notify('Reminder downloaded. Import the file into your calendar to add the weekly check-in.')
}
document.addEventListener('click', event=>{
  const sectionLink = event.target.closest('.landing a[href^="#home"]')
  if (sectionLink?.hash === location.hash && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault()
    scrollLanding(true)
    return
  }
  const button = event.target.closest('[data-do]')
  if(!button) return
  const kind = button.dataset.do
  if(['budget','goal','add','deposit','edit'].includes(kind)) edit(kind==='edit'?'add':kind,button.dataset.id)
  if(kind==='all-expenses') filter = 'All'
  if(kind==='close') modal.close()
  if(kind==='sample') ask('Load the sample budget?', 'This replaces the expenses, goal and reimbursements saved in this browser.', 'Load sample', () => {
    pageData=initial(true)
    try {localStorage.removeItem(toolsKey)} catch {}
    filter='All'
    save()
    notify('Sample budget loaded')
  })
  if(kind==='own') startOwn()
  if(kind==='repeat') {
    const source = pageData.entries.find(e=>e.id===button.dataset.id)
    if (!source) return
    const entry = {...source, id:crypto.randomUUID(), date:dateKey()}
    pageData.entries.unshift(entry)
    save()
    notify(`Added ${entry.title}, ${money(entry.amount)}`, () => pageData.entries = pageData.entries.filter(e=>e!==entry))
    main.querySelector(`[data-do="repeat"][data-id="${entry.id}"]`)?.focus({preventScroll:true})
  }
  if(kind==='save-step') {
    const step = Number(button.dataset.step)
    pageData.saved += step
    save()
    notify(pageData.saved>=pageData.target ? 'Goal reached' : `${money(step)} saved. ${money(pageData.target-pageData.saved)} to go`, () => pageData.saved -= step)
  }
  if(kind==='check') {
    pageData.checkin=dateKey()
    save()
    notify('Weekly check-in done. See you next week.')
  }
  if(kind==='calendar') calendar()
})
modal.addEventListener('mousedown', event => {
  const box = modal.getBoundingClientRect()
  const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom
  if (event.target === modal && outside) modal.close()
})
document.addEventListener('change',event=>{
  if(event.target.id==='filter') {
    filter=event.target.value
    render()
    $('#filter').focus()
  }
})
window.onhashchange=()=>{
  modal.close()
  if (renderedPage === 'home' && route() === 'home') scrollLanding(true)
  else {
    window.scrollTo(0, 0)
    render()
  }
}
render()
