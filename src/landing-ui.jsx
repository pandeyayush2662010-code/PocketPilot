import {useEffect, useRef, useState} from 'react'
import {flushSync} from 'react-dom'
import {createRoot} from 'react-dom/client'
import {Button} from '@astryxdesign/core/Button'
import {Collapsible} from '@astryxdesign/core/Collapsible'
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl'
import {Theme} from '@astryxdesign/core/theme'
import {dateKey, initial, money, monthSheet, repeat, shares, shortRupees, total, weekdays} from '../public/budget.js'
import {animateCounts} from '../public/count-up.js'
import {defaultThemeSlug, themes} from './astryx-themes.js'

const theme = themes[defaultThemeSlug]
const sections = [['features', 'How it works'], ['tools', 'Money tools'], ['students', 'Who it’s for'], ['faq', 'FAQ']]
const tries = [['Coffee', 8500], ['Movie night', 28000], ['New shoes', 105000]]
const tools = [
  ['pink', 'Safe to Spend', 'Can I last until my allowance?', 'Hold back rent and essentials, then see your daily amount.', '₹781', 'a day until the next allowance'],
  ['mint', 'Mess Pass Math', 'Is the mess pass worth it?', 'Compare the pass with paying for the meals you’ll really eat.', '₹160', 'saved by paying per meal'],
  ['sky', 'Reimbursement Limbo', 'Who still owes me?', 'Track club prints and lab supplies someone owes you for.', '₹730', 'waiting to be paid back']
]
const students = [
  {id: 'commuter', label: 'Commuting', title: 'Can I cover the ride home?', body: 'Set aside your fare and see what’s left.', item: 'Metro pass', amount: '₹350'},
  {id: 'hostel', label: 'Living in a hostel', title: 'What’s left after rent?', body: 'Log rent and mess fees before making weekend plans.', item: 'Hostel rent', amount: '₹2,500'},
  {id: 'first', label: 'First budget', title: 'Can I save for headphones?', body: 'Set a goal and track what you’ve saved.', item: 'Headphones goal', amount: '₹4,000'}
]
const views = [
  {id: 'overview', label: 'Month', link: '#dashboard', open: 'Open overview'},
  {id: 'week', label: '7 days', link: '#dashboard', open: 'Open spending activity'},
  {id: 'coach', label: 'Coach', link: '#dashboard/coach', open: 'Open weekly coach'},
  {id: 'recap', label: 'Recap', link: '#recap', open: 'Open monthly recap'}
]
const questions = [
  ['Do I need an account?', 'No. The demo opens with a sample budget straight away.'],
  ['Where are my entries saved?', 'In this browser. Clearing site data deletes your entries.'],
  ['Does SemSpend connect to my bank?', 'No. You log expenses and savings yourself, so it never asks for bank details.'],
  ['Can I use my own numbers?', 'Yes. Choose “Start with my own budget” to clear the sample and set your monthly limit.'],
  ['Does it work on my phone?', 'Yes. Open the same link in your phone’s browser. Entries stay on the device you log them on.'],
  ['How does the monthly recap work?', 'Six screens show your total, categories, biggest spends and repeat purchases. Copy or download the summary.']
]

// Numbers count up the first time they scroll into view.
function useVisibleCounts(ref, selection) {
  useEffect(() => {
    const container = ref.current
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const panel = container.querySelector('.l-view[aria-hidden="false"]') || container
    if (!window.IntersectionObserver) return animateCounts(panel, money)
    let stop
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      stop = animateCounts(panel, money)
      observer.disconnect()
    }, {threshold: .16})
    observer.observe(panel)
    return () => {
      observer.disconnect()
      stop?.()
    }
  }, [ref, selection])
}

function Count({value, integer = false}) {
  const formatted = integer ? String(value) : money(value)
  return (
    <>
      <span className="motion-visually-hidden">{formatted}</span>
      <span aria-hidden="true" data-count-to={value} data-count-format={integer ? 'number' : 'money'}>{formatted}</span>
    </>
  )
}

function Trust() {
  return <ul className="l-trust"><li>No sign-up</li><li>No bank login</li><li>Entries stay in your browser</li></ul>
}

function Cta({second = 'Start with my own budget'}) {
  return (
    <div className="l-actions">
      <Button className="l-button l-primary" href="#dashboard" label="Try the demo" variant="primary" size="lg" />
      <Button className="l-button l-secondary" href="#dashboard/own" label={second} variant="secondary" size="lg" />
    </div>
  )
}

function Hero({sample}) {
  const [picked, setPicked] = useState([])
  const [selected, setSelected] = useState('overview')
  const panels = useRef(null)
  useVisibleCounts(panels, selected)
  const extra = picked.reduce((sum, name) => sum + tries.find(item => item[0] === name)[1], 0)
  const {cells, blanks, pace} = monthSheet(sample.entries, sample.budget, extra)
  const month = new Date().toLocaleDateString('en-IN', {month: 'long'})
  const toggle = name => setPicked(list => list.includes(name) ? list.filter(item => item !== name) : [...list, name])
  const habit = repeat(sample.entries)
  const week = Array.from({length: 7}, (_, index) => {
    const date = dateKey(index - 6)
    return {day: new Date(date + 'T12:00').toLocaleDateString('en-IN', {weekday: 'short'}),
      amount: total(sample.entries.filter(entry => entry.date === date))}
  })
  const max = Math.max(...week.map(day => day.amount), 1)
  return (
    <section className="l-hero" aria-labelledby="landing-title">
      <div className="l-wrap l-hero-grid">
        <div className="l-hero-copy">
          <h1 id="landing-title">Know what’s left before you spend.</h1>
          <p>A budget for hostel and campus life. Every day left in the month gets its own amount, so you know what today can take.</p>
          <Cta />
          <Trust />
        </div>
        <section className="l-book" id="preview" aria-label="Interactive product preview">
          <div className="l-book-head"><span>SemSpend</span><span className="l-sample">Sample budget</span></div>
          <SegmentedControl value={selected} onChange={setSelected} label="Preview view" size="md">
            {views.map(item => <SegmentedControlItem key={item.id} value={item.id} label={item.label} />)}
          </SegmentedControl>
          <div className="l-views" ref={panels}>
            {views.map(view => (
              <div className="l-view" key={view.id} inert={view.id !== selected} aria-hidden={view.id !== selected}>
                {view.id === 'overview' && (<>
                  <div className="l-left">
                    <span>{pace.left < 0 ? 'Over budget' : `Left for ${month}`}</span>
                    <strong aria-live="polite">{money(Math.abs(pace.left))}</strong>
                    <small>{pace.left > 0 ? `${money(pace.perDay)} a day for ${pace.daysLeft} ${pace.daysLeft === 1 ? 'day' : 'days'}` : 'Nothing left this month'}</small>
                  </div>
                  <ol className={'sheet ' + pace.status} aria-label={`${month}, day by day`}>
                    {weekdays.map(day => <li key={day} className="weekday" aria-hidden="true">{day}</li>)}
                    {Array.from({length: blanks}, (_, index) => <li key={'blank' + index} className="blank" aria-hidden="true" />)}
                    {cells.map(cell => (
                      <li key={cell.day} className={'day ' + cell.kind} style={{'--i': cell.day}}
                        aria-label={`${cell.day} ${month}: ${money(cell.amount)} ${cell.kind === 'past' ? 'spent' : 'to spend'}`}>
                        <span aria-hidden="true">{cell.day}</span>
                        <b aria-hidden="true" key={cell.amount}>{shortRupees(cell.amount)}</b>
                      </li>
                    ))}
                  </ol>
                  <p className="sheet-key"><span className="key-past">Spent</span><span className="key-left">Yours to spend, per day</span></p>
                  <div className="l-try" role="group" aria-label="Try a purchase">
                    <span>Buying something? Tap it and watch the days change.</span>
                    <div>
                      {tries.map(([name, price]) => (
                        <button type="button" key={name} aria-pressed={picked.includes(name)} onClick={() => toggle(name)}>
                          {name} <b>{money(price)}</b>
                        </button>
                      ))}
                    </div>
                  </div>
                </>)}
                {view.id === 'week' && (<>
                  <h3>Last 7 days</h3>
                  <strong className="l-figure"><Count value={total(week.map(day => ({amount: day.amount})))} /></strong>
                  <ol className="l-bars" aria-label="Daily spending over the last seven days">
                    {week.map(({day, amount}) => <li key={day} aria-label={day + ' ' + money(amount)}>
                      <b aria-hidden="true">{money(amount)}</b>
                      <i aria-hidden="true" style={{'--share': amount / max}} />
                      <span aria-hidden="true">{day}</span>
                    </li>)}
                  </ol>
                </>)}
                {view.id === 'coach' && (<>
                  <h3>{habit[0].title}, {habit.length} times</h3>
                  <strong className="l-figure"><Count value={total(habit)} /></strong>
                  <ul className="l-repeats">
                    {habit.map(entry => <li key={entry.id}><span>{new Date(entry.date + 'T12:00').toLocaleDateString('en-IN', {weekday: 'long', day: 'numeric', month: 'short'})}</span><b>{money(entry.amount)}</b></li>)}
                  </ul>
                  <p>Skip one and keep about {money(Math.round(total(habit) / habit.length))} for your headphones.</p>
                </>)}
                {view.id === 'recap' && (<>
                  <h3>Where the sample budget went</h3>
                  <strong className="l-figure"><Count value={total(sample.entries)} /></strong>
                  <CategoryBar entries={sample.entries} />
                </>)}
                <a className="l-link" href={view.link}>{view.open}</a>
              </div>
            ))}
          </div>
        </section>
      </div>
    </section>
  )
}

function CategoryBar({entries}) {
  const sums = new Map()
  for (const entry of entries) sums.set(entry.category, (sums.get(entry.category) || 0) + entry.amount)
  const rows = [...sums].sort((a, b) => b[1] - a[1])
  const percents = shares(rows.map(([, amount]) => amount))
  return (
    <div>
      <span className="l-stack" aria-hidden="true">
        {rows.map(([category, amount]) => <i key={category} className={'cat-' + category} style={{flexGrow: amount}} />)}
      </span>
      <ul className="l-legend" aria-label="Spending by category">
        {rows.map(([category], index) => <li key={category} className={'cat-' + category}>{category}<b>{percents[index]}%</b></li>)}
      </ul>
    </div>
  )
}

function Landing({sample}) {
  const [audience, setAudience] = useState(students[0].id)
  const habit = repeat(sample.entries)
  const recap = useRef(null)
  useVisibleCounts(recap)
  return (
    <Theme theme={theme} mode="light">
      <article className="landing" aria-label="SemSpend home">
        <header className="l-header">
          <nav className="l-wrap l-nav" aria-label="Main navigation">
            <a href="#home" className="brand"><span className="brand-mark" aria-hidden="true">₹</span>SemSpend</a>
            <ul>{sections.map(([id, label]) => <li key={id}><a href={'#home/' + id}>{label}</a></li>)}</ul>
            <Button className="l-button l-primary" href="#dashboard" label="Try the demo" variant="primary" size="md" />
          </nav>
        </header>

        <Hero sample={sample} />

        <section id="features" className="l-section" aria-labelledby="features-title">
          <div className="l-wrap">
            <h2 id="features-title">Three steps, then it does the maths</h2>
            <ol className="l-steps">
              <li>
                <h3>Set a monthly limit</h3>
                <p>Start with what you can spend this month.</p>
                <span aria-hidden="true">Monthly limit<b>{money(sample.budget)}</b></span>
              </li>
              <li>
                <h3>Log what you spend</h3>
                <p>Type a name and SemSpend suggests the category. Usual purchases take one tap.</p>
                <span aria-hidden="true"><span>Canteen lunch <em className="cat-Food">Food</em></span><b>₹135</b></span>
              </li>
              <li>
                <h3>Check what’s left</h3>
                <p>See what you can spend each day, spot repeat purchases and watch your savings grow.</p>
                <span aria-hidden="true">Left this month<b>{money(Math.max(0, monthSheet(sample.entries, sample.budget).pace.left))}</b></span>
              </li>
            </ol>
          </div>
        </section>

        <section id="tools" className="l-section l-tint" aria-labelledby="tools-title">
          <div className="l-wrap">
            <h2 id="tools-title">Sums students actually do</h2>
            <ul className="l-tickets">
              {tools.map(([color, name, question, body, figure, meaning]) => (
                <li key={name} className={color}>
                  <h3>{name}</h3>
                  <p><b>{question}</b> {body}</p>
                  <div><strong>{figure}</strong><span>{meaning}</span><small>Example</small></div>
                </li>
              ))}
            </ul>
            <Button className="l-button l-secondary" href="#dashboard/studio" label="Open the money tools" variant="secondary" size="lg" />
          </div>
        </section>

        <section className="l-section l-ink" aria-labelledby="landing-recap-title">
          <div className="l-wrap l-split">
            <div>
              <h2 id="landing-recap-title">See your month, then change one habit</h2>
              <p>The sample has {habit[0].title.toLowerCase()} {habit.length} times for {money(total(habit))}. Skip one and keep about {money(Math.round(total(habit) / habit.length))} for your goal.</p>
              <p>The recap shows where the money went, in six screens you can save or share.</p>
              <div className="l-actions">
                <Button className="l-button l-primary" href="#recap" label="Explore the recap" variant="primary" size="lg" />
                <Button className="l-button l-secondary" href="#dashboard/coach" label="See the weekly coach" variant="secondary" size="lg" />
              </div>
            </div>
            <div className="l-recap" ref={recap}>
              <span><span>Logged spending</span><span>Sample budget</span></span>
              <strong><Count value={total(sample.entries)} /></strong>
              <CategoryBar entries={sample.entries} />
              <small><Count value={sample.entries.length} integer /> purchases across <Count value={new Set(sample.entries.map(entry => entry.category)).size} integer /> categories</small>
            </div>
          </div>
        </section>

        <section id="students" className="l-section" aria-labelledby="students-title">
          <div className="l-wrap l-split">
            <div>
              <h2 id="students-title">Who it’s for</h2>
              <SegmentedControl value={audience} onChange={setAudience} label="Student situation" size="md">
                {students.map(item => <SegmentedControlItem key={item.id} value={item.id} label={item.label} />)}
              </SegmentedControl>
            </div>
            <div className="l-panels">
              {students.map(student => (
                <div className="l-panel" key={student.id} inert={student.id !== audience} aria-hidden={student.id !== audience}>
                  <h3>{student.title}</h3>
                  <p>{student.body}</p>
                  <span><span>{student.item}</span><b>{student.amount}</b></span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="l-section l-tint" aria-labelledby="faq-title">
          <div className="l-wrap l-split l-faq">
            <h2 id="faq-title">Questions before you start</h2>
            <div className="l-questions">
              {questions.map(([question, answer]) => (
                <Collapsible key={question} className="l-question" trigger={question} defaultIsOpen={false}>
                  <p>{answer}</p>
                </Collapsible>
              ))}
            </div>
          </div>
        </section>

        <div className="l-campus" aria-hidden="true">
          <img src="campus-panorama.webp" alt="" width="1920" height="818" loading="lazy" />
        </div>

        <section className="l-outro" aria-labelledby="outro-title">
          <div className="l-wrap">
            <h2 id="outro-title">Will it last till month end?</h2>
            <p>Set a limit, log today’s first purchase and find out.</p>
            <Cta />
            <Trust />
          </div>
        </section>

        <footer className="l-wrap l-footer">
          <a href="#home" className="brand"><span className="brand-mark" aria-hidden="true">₹</span>SemSpend</a>
          <ul>
            <li><a href="#terms">Terms &amp; privacy</a></li>
            <li><a href="https://commons.wikimedia.org/wiki/File:IITCampusPano.JPG">Campus photo by Arne Hückelheim</a></li>
            <li><a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a></li>
          </ul>
        </footer>
      </article>
    </Theme>
  )
}

export function mountLanding(container) {
  const root = createRoot(container)
  flushSync(() => root.render(<Landing sample={initial(true)} />))
  return () => root.unmount()
}
