import {mountRecap} from './recap.js?v=12'
import {mountSpending} from './spending.js?v=8'
import {renderHabitTools, bindHabitTools} from './habit-tools.js?v=9'
import {categories, categorize, dateKey, initial, repeat, total} from './budget.js'
const $ = selector => document.querySelector(selector)
const main = $('main')
const modal = $('dialog')
const icon = name => `<i data-lucide="${name}" aria-hidden="true"></i>`
const escape = value => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const money = value => '₹' + (value/100).toLocaleString('en-IN',{maximumFractionDigits:2})
const cents = value => Math.round(Number(value)*100)
const displayDate = day => new Date(day+'T12:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'})
const route = () => location.hash.slice(1) || 'home'
let pageData
const key = 'pilot:demo'
let timer
let filter = 'All'
const refreshIcons = () => window.lucide?.createIcons()
function notify(message) {
  clearTimeout(timer)
  $('#notice').textContent = message
  $('#notice').hidden = false
  timer = setTimeout(()=>$('#notice').hidden = true,4000)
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
const brand = `<a class="brand" href="#home"><b>${icon('send')}</b>PocketPilot</a>`
function navigation() {
  const tabs = [['dashboard','Overview','layout-grid'],['expenses','Expenses','receipt-text'],['goal','Savings','piggy-bank']]
  const inApp = tabs.some(([id]) => id === route())
  document.body.classList.toggle('workspace', inApp)
  const menu = tabs.map(([id,title,symbol]) =>
    `<a href="#${id}" ${route()===id?'aria-current="page"':''}>${icon(symbol)}${title}</a>`).join('')
  const demoButton = '<a class="btn" href="#dashboard">Try the demo</a>'
  $('nav').innerHTML = brand + (inApp
    ? `<div class="tabs">${menu}${action('add','Add expense','btn quick','plus')}</div>`
    : `<div class="links">${demoButton}</div>`)
}
function balance(data, preview=false) {
  const spent = total(data.entries.filter(e=>e.date.startsWith(dateKey().slice(0,7))))
  const remaining = data.budget-spent
  const percent = data.budget ? Math.round(spent/data.budget*100) : 0
  const label = !data.budget?'Monthly budget':remaining<0?'Over budget':'Left this month'
  return `<section class="balance">
    <div class="row"><span>${label}</span>${preview?icon('wallet'):action('budget',data.budget?'Edit budget':'Set budget','subtle','pencil')}</div>
    <strong>${money(data.budget ? Math.abs(remaining) : 0)}</strong>
    <div class="meter"><div style="width:${Math.min(100,percent)}%"></div></div>
    <div class="row"><span>${money(spent)} spent</span><span>${money(data.budget)} budget</span></div></section>`
}
function weeklyChart(entries) {
  const days = Array.from({length:7},(_,index)=>{
    const date = dateKey(index-6)
    return {date, amount:total(entries.filter(item=>item.date===date))}
  })
  const max = Math.max(1,...days.map(day=>day.amount))
  const bars = days.map(({amount,date})=>{
    const day = new Date(date+'T12:00').toLocaleDateString('en-IN',{weekday:'short'})
    return `<div class="bar" tabindex="0" aria-label="${day} ${money(amount)}"><span style="height:${Math.max(3,amount/max*100)}%"></span><small>${day}</small><b>${money(amount)}</b></div>`
  }).join('')
  return `<section class="card chart"><div class="row"><h2>Last 7 days</h2><b>${money(total(days))}</b></div><div class="bars">${bars}</div></section>`
}
function home() {
  const demo = initial(true)
  const demoLink = `<a class="btn" href="#dashboard">Try the demo${icon('arrow-up-right')}</a>`
  const slot = '<div class="phone-slot" aria-hidden="true"></div>'
  const screen = (title,body) => `<div class="screen">
    <div class="row screen-title"><b>${title}</b>${icon('circle-user-round')}</div>
    ${body}
    <div class="row previewNav">${icon('layout-grid')}${icon('receipt-text')}${icon('piggy-bank')}${icon('plus')}</div>
  </div>`
  const purchases = demo.entries.slice(0,4).map(item=>`
    <div class="mini-entry"><span class="symbol">${icon(categories[item.category][0])}</span>
    <div>${item.title}<small>${item.category}</small></div><b>${money(item.amount)}</b></div>`).join('')
  return `<div class="tour">
    <div class="device phone" data-device="phone" inert aria-hidden="true">
      <div class="device-frame"><div class="speaker"></div>
      ${screen('Overview',balance(demo,true)+weeklyChart(demo.entries))}
      ${screen('Expenses',`<div class="mini-list">${purchases}</div>`)}
      ${screen('Weekly coach',`<div class="mini-coach">${icon('coffee')}<h3>Campus coffee</h3><strong>₹340</strong><p>Four coffees this week</p></div><div class="mini-tip">One coffee less. ₹85 toward your goal</div>`)}
      ${screen('Savings',`<div class="mini-coach">${icon('headphones')}<h3>New headphones</h3><strong>₹1,600</strong><p>of ₹4,000 saved</p><div class="meter"><div style="width:40%"></div></div></div><div class="mini-tip">${icon('calendar-check')}Weekly check-in</div>`)}
      </div>
      <div class="device-keyboard"></div><div class="device-stand"></div>
    </div>
    <section class="hero">
      ${slot}
      <div class="intro"><span class="kicker">${icon('graduation-cap')} Student budget coach</span>
      <h1>A student budget, <em>one purchase at a time</em></h1>
      <p>Coffee after class. Bus fare. Another food delivery. See what’s left this month, and what you could set aside for those headphones.</p>
      <div class="buttons">${demoLink}</div></div>
    </section>
    <section class="chapter">
      ${slot}
      <div class="copy"><span class="kicker">${icon('receipt-text')} Your month in view</span>
      <h2>Where did the week’s money go?</h2>
      <p>Start with your monthly limit. Each purchase comes off the balance, so you can check what’s left before the next one. PocketPilot suggests a category; correct it when it gets one wrong.</p>
      <p>A costly Friday? Check the seven-day chart, then look through your expenses by category.</p></div>
    </section>
    <section class="chapter reverse">
      ${slot}
      <div class="copy"><span class="kicker">A weekly habit</span>
      <h2>Four coffees. ₹340.</h2>
      <ol><li>Set a monthly budget in Overview</li><li>Add a purchase: say, an ₹85 campus coffee</li><li>Check your weekly coach for repeat purchases. One fewer coffee next week could leave ₹85 for your savings goal</li></ol></div>
    </section>
    <section class="chapter">
      ${slot}
      <div class="copy"><span class="kicker">${icon('graduation-cap')} Between classes</span>
      <h2>Bus pass first. Headphones next.</h2>
      <p>The commute, hostel meals, a part-time paycheck: your budget has a few jobs to do. Pick something you want to save for alongside the everyday spending.</p>
      <p>Give it a target. Record the money you set aside, and add a weekly calendar reminder if it helps you keep at it.</p></div>
    </section>
    <section class="closing"><h2>What are you saving for?</h2>
      <p>Try the sample budget and swap in your own numbers. Your entries stay in this browser.</p>
      <div class="buttons">${demoLink}</div>
    </section>
  </div>`
}
function goal() {
  const {goal,target,saved} = pageData
  return `<section class="card savings"><div class="row"><h2>${icon("target")} Savings goal</h2>${action('goal',target?'Edit':'Set a goal','plain')}</div>
    ${target?`<h3>${escape(goal)}</h3><div class="row"><b>${money(saved)} of ${money(target)}</b><span>${Math.floor(saved/target*100)}%</span></div><div class="meter"><div style="width:${Math.min(100,saved/target*100)}%"></div></div>
    ${saved>=target?'<b>Goal reached</b>':action('deposit','Record savings','outline','plus')}`:'<p>Headphones, a trip home, a little breathing room. Name your goal and set an amount</p>'}</section>`
}
function coaching() {
  const week = pageData.entries.filter(e=>e.date>=dateKey(-6) && e.date<=dateKey())
  const group = repeat(week)
  const due = !pageData.checkin || pageData.checkin<=dateKey(-7)
  return `<section class="card coach"><h2>Weekly coach</h2><p>${group?`${escape(group[0].title)} came up ${group.length} times this week: <b>${money(total(group))}</b> in all. One fewer purchase at that pace could leave about <b>${money(Math.round(total(group)/group.length))}</b> for your goal.`:`${money(total(week))} logged in the past 7 days. Keep adding purchases; when one repeats, you’ll see it here.`}</p>
  ${due?action('check','Finish weekly check-in','outline','check'):`<p>Last check-in on ${displayDate(pageData.checkin)}</p>`}
  ${action('calendar','Weekly calendar reminder','plain','calendar-plus')}</section>`
}
function expenses(full) {
  const entries = pageData.entries.filter(e=>!full || filter==='All'||e.category===filter).sort((a,b)=>b.date.localeCompare(a.date))
  return `<section class="card transactions"><div class="row"><h2>${full?'All expenses':'Recent expenses'}</h2>${full?`<select aria-label="Filter category" id="filter">${['All',...Object.keys(categories)].map(c=>`<option ${c===filter?'selected':''}>${c}</option>`).join('')}</select>`:'<a href="#expenses" data-do="all-expenses">View all</a>'}</div>
  ${entries.slice(0,full?undefined:5).map(e=>`<button class="entry" data-do="edit" data-id="${e.id}"><span class="symbol ${e.category}">${icon(categories[e.category][0])}</span><span>${escape(e.title)}<small>${e.category} · ${displayDate(e.date)}</small></span><b>${money(e.amount)}</b>${icon('chevron-right')}</button>`).join('')||'<p>No expenses here yet. Choose Add expense to record a purchase.</p>'}</section>`
}
function workspace() {
  const title = {dashboard:'Overview',expenses:'Expenses',goal:'Savings'}[route()]
  const recapLink = route()==='dashboard' ? '<a class="outline recap-link" href="#recap">Month in review</a>' : ''
  return `<div class="row heading"><div><small>Demo workspace · ${new Date().toLocaleDateString('en-IN',{month:'long',year:'numeric'})}</small><h1>${title}</h1></div><div class="overview-actions">${recapLink}${action('add','Add expense','btn','plus')}</div></div>
  ${route()==='dashboard'?`<div class="grid overview">${balance(pageData)}<section class="card spending-panel" aria-labelledby="spending-activity-title"></section><section class="card category-panel" aria-labelledby="spending-categories-title"></section>${renderHabitTools(pageData, {money, escape})}${expenses(false)}<div class="stack">${goal()}${coaching()}</div></div>`:route()==='expenses'?expenses(true):`<div class="grid">${goal()}${coaching()}</div>`}
  ${action('sample','Reset demo','plain','rotate-ccw')}`
}
function input(name,title,value='',type='text',extra='') {
  return `<label>${title}<input name="${name}" type="${type}" required value="${escape(value)}" ${extra}></label>`
}
let destroyTour
function render() {
  destroyTour?.()
  destroyTour = undefined
  load()
  navigation()
  const page = route()
  main.innerHTML = page==='recap'?'<section class="recap" aria-label="Month in review"></section>':['dashboard','expenses','goal'].includes(page)?workspace():page==='terms'?
    `<section class="card terms"><h1>Terms & privacy</h1><h2>Using PocketPilot</h2><p>PocketPilot helps you review your spending and plan a budget. Its suggestions depend on the entries you add, so check the amounts and categories. Recording savings updates your progress; it does not move money.</p><h2>Demo data</h2><p>Your expenses, goals and check-ins are saved in this browser. Anyone with access to the browser’s storage may be able to read them. Clearing site data deletes these local records. Do not enter bank passwords or card numbers.</p><h2>Reminders</h2><p>The reminder downloads as a calendar file. Import it to create a weekly event, then use your calendar to change its alerts or delete it.</p><a href="#home">Back to home</a></section>`:home()
  if (page === 'dashboard') {
    mountSpending(main, pageData.entries, {
      money, displayDate, escape,
      openCategory(category) {
        filter = category
        location.hash = 'expenses'
      }
    })
    bindHabitTools(main, pageData, {money})
  }
  if (page === 'recap') mountRecap(main.querySelector('.recap'), pageData.entries, {money, escape, displayDate})
  refreshIcons()
  const tour = main.querySelector('.tour')
  if (tour) import('./tour.js?v=10').then(({mountTour}) => {
    if (tour.isConnected) destroyTour = mountTour(tour)
  })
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
      `<label>Category<select name="category">${Object.keys(categories).map(c=>`<option ${c===(item?.category||'Other')?'selected':''}>${c}</option>`).join('')}</select></label>`+
      input('date','Date',item?.date||dateKey(),'date',`max="${dateKey()}"`)]
  }
  const [title,body] = fields[kind]
  modal.innerHTML = `<form><div class="row"><h2>${title}</h2>${action('close','Cancel','plain')}</div>${body}<button class="btn wide">Save</button>${item?action('delete','Delete expense','plain'):''}</form>`
  const form = modal.querySelector('form')
  if (kind==='add') {
    let automatic = !item
    form.elements.category.onchange = ()=> automatic=false
    form.elements.title.oninput = event=>{
      if(automatic) form.elements.category.value=categorize(event.target.value,pageData.entries)
    }
    if(item) form.querySelector('[data-do="delete"]').onclick = ()=>{
      if(confirm('Delete this expense?')) {
        pageData.entries=pageData.entries.filter(e=>e!==item)
        save()
      }
    }
  }
  form.onsubmit = event=>{
    event.preventDefault()
    const data = Object.fromEntries(new FormData(form))
    if (data.title!==undefined && !data.title.trim()) return form.elements.title.focus()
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
  form.querySelector('input').focus()
}
function calendar() {
  const start = dateKey(7).replaceAll('-','')
  const stamp = new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//PocketPilot//Student Coach//EN','BEGIN:VEVENT',
    'UID:'+crypto.randomUUID()+'@pocketpilot','DTSTAMP:'+stamp,'DTSTART:'+start+'T180000','DURATION:PT15M','RRULE:FREQ=WEEKLY',
    'SUMMARY:PocketPilot weekly budget check-in','BEGIN:VALARM','TRIGGER:-PT5M','ACTION:DISPLAY','DESCRIPTION:Review your spending and savings',
    'END:VALARM','END:VEVENT','END:VCALENDAR','']
  const anchor=document.createElement('a')
  anchor.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar'}))
  anchor.download='PocketPilot-weekly.ics'
  anchor.click()
  setTimeout(()=>URL.revokeObjectURL(anchor.href),2000)
  notify('Reminder downloaded. Import the file into your calendar to add the weekly check-in.')
}
document.addEventListener('click', event=>{
  const button = event.target.closest('[data-do]')
  if(!button) return
  const kind = button.dataset.do
  if(['budget','goal','add','deposit','edit'].includes(kind)) edit(kind==='edit'?'add':kind,button.dataset.id)
  if(kind==='all-expenses') filter = 'All'
  if(kind==='close') modal.close()
  if(kind==='sample' && confirm('Replace your demo changes with the sample budget?')) {
    pageData=initial(true)
    save()
  }
  if(kind==='check') {
    pageData.checkin=dateKey()
    save()
  }
  if(kind==='calendar') calendar()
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
  render()
  window.scrollTo(0,0)
}
render()
