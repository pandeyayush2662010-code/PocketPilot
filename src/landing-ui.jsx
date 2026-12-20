import {useEffect, useRef, useState} from 'react'
import {flushSync} from 'react-dom'
import {createRoot} from 'react-dom/client'
import {Button} from '@astryxdesign/core/Button'
import {Collapsible} from '@astryxdesign/core/Collapsible'
import {Heading} from '@astryxdesign/core/Heading'
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl'
import {HStack, VStack} from '@astryxdesign/core/Stack'
import {Text} from '@astryxdesign/core/Text'
import {Theme} from '@astryxdesign/core/theme'
import {dateKey, initial, money as formatMoney, monthPace, repeat, shares, total} from '../public/budget.js'
import {animateCounts} from '../public/count-up.js'
import {defaultThemeSlug, themes} from './astryx-themes.js'

const theme = themes[defaultThemeSlug]
const sections = [['features', 'How it works'], ['tools', 'Money tools'], ['students', 'Who it’s for'], ['faq', 'FAQ']]
const views = [
  {id: 'overview', label: 'Overview', link: '#dashboard'},
  {id: 'coach', label: 'Weekly coach', link: '#dashboard/coach'},
  {id: 'recap', label: 'Monthly recap', link: '#recap'}
]
const students = [
  {id: 'commuter', label: 'Commuting', title: 'Can I cover the ride home?', body: 'Set aside your fare and see what’s left.', item: 'Metro pass', amount: '₹350'},
  {id: 'hostel', label: 'Living in a hostel', title: 'What’s left after rent?', body: 'Log rent and mess fees before making weekend plans.', item: 'Hostel rent', amount: '₹2,500'},
  {id: 'first', label: 'First budget', title: 'Can I save for headphones?', body: 'Set a goal and track what you’ve saved.', item: 'Headphones goal', amount: '₹4,000'}
]
const tries = [['Coffee', 8500], ['Movie night', 28000], ['New shoes', 105000]]
const tools = [
  ['Safe to Spend', 'Hold back rent and essentials, then see your daily amount until the next allowance.', '₹781 a day'],
  ['Mess Pass Math', 'Compare a mess pass with paying per meal for the meals you’ll really eat.', 'Saves ₹160'],
  ['Reimbursement Limbo', 'Keep track of club prints and lab supplies that someone still owes you for.', '₹730 owed']
]
const questions = [
  ['Do I need an account?', 'The demo opens with a sample budget. No account needed.'],
  ['Where are my entries saved?', 'In this browser. Clearing site data deletes your entries.'],
  ['Does SemSpend connect to my bank?', 'No. You log expenses and savings yourself, so it never asks for bank details.'],
  ['Can I use my own numbers?', 'Yes. Choose “Start with my own budget” to clear the sample and set your monthly limit.'],
  ['Does it work on my phone?', 'Yes. Open the same link in your phone’s browser. Entries stay on the device you log them on.'],
  ['How does the monthly recap work?', 'Six cards show your total, categories, biggest spends and repeat purchases. Copy or download the summary.']
]

function CountValue({value, integer = false}) {
  const formatted = integer ? String(value) : formatMoney(value)
  return (
    <>
      <span className="motion-visually-hidden">{formatted}</span>
      <span aria-hidden="true" data-count-to={value} data-count-format={integer ? 'number' : 'money'}>{formatted}</span>
    </>
  )
}

function useVisibleCounts(ref, selection) {
  useEffect(() => {
    const container = ref.current
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Observe the active pane only. All panes stay mounted for the crossfade.
    const panel = container.querySelector('.landing-panel[aria-hidden="false"]') || container
    if (!window.IntersectionObserver) return animateCounts(panel, formatMoney)
    let stop
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      stop = animateCounts(panel, formatMoney)
      observer.disconnect()
    }, {threshold: .16})
    observer.observe(panel)
    return () => {
      observer.disconnect()
      stop?.()
    }
  }, [ref, selection])
}

function Trust() {
  return (
    <ul className="landing-trust">
      <li>No sign-up</li><li>No bank login</li><li>Entries stay in your browser</li>
    </ul>
  )
}

function Actions() {
  return (
    <HStack className="landing-hero-actions" gap={3} hAlign="center" wrap="wrap">
      <Button className="landing-action landing-cta" href="#dashboard" label="Try the demo" variant="primary" size="lg" />
      <Button className="landing-action landing-second" href="#dashboard/own" label="Start with my own budget" variant="secondary" size="lg" />
    </HStack>
  )
}

function breakdownOf(entries) {
  const sums = new Map()
  for (const entry of entries) sums.set(entry.category, (sums.get(entry.category) || 0) + entry.amount)
  const rows = [...sums].sort((a, b) => b[1] - a[1])
  const percents = shares(rows.map(([, amount]) => amount))
  return rows.map(([category, amount], index) => ({category, amount, percent: percents[index]}))
}

function CategoryBar({entries}) {
  const rows = breakdownOf(entries)
  return (
    <VStack gap={3}>
      <span className="landing-stack" aria-hidden="true">
        {rows.map(row => <i key={row.category} className={'cat-' + row.category} style={{flexGrow: row.amount}} />)}
      </span>
      <ul className="landing-legend" aria-label="Spending by category">
        {rows.map(row => <li key={row.category} className={'cat-' + row.category}>{row.category}<b>{row.percent}%</b></li>)}
      </ul>
    </VStack>
  )
}

function Preview({sample}) {
  const [selected, setSelected] = useState('overview')
  const [picked, setPicked] = useState([])
  const panels = useRef(null)
  useVisibleCounts(panels, selected)
  const habit = repeat(sample.entries)
  const days = Array.from({length: 7}, (_, index) => {
    const date = dateKey(index - 6)
    return {day: new Date(date + 'T12:00').toLocaleDateString('en-IN', {weekday: 'short'}),
      amount: total(sample.entries.filter(entry => entry.date === date))}
  })
  const max = Math.max(...days.map(day => day.amount), 1)
  const extra = picked.reduce((sum, name) => sum + tries.find(item => item[0] === name)[1], 0)
  const spent = total(sample.entries.filter(entry => entry.date.startsWith(dateKey().slice(0, 7)))) + extra
  const pace = monthPace(sample.budget, spent)
  const toggle = name => setPicked(list => list.includes(name) ? list.filter(item => item !== name) : [...list, name])
  return (
    <VStack className="landing-preview" gap={0} as="section" aria-label="Interactive product preview" id="preview">
      <HStack className="landing-preview-header" hAlign="between" vAlign="center" gap={2}>
        <Text weight="semibold">SemSpend</Text>
        <Text type="supporting" color="secondary">Sample budget</Text>
      </HStack>
      <VStack className="landing-preview-content" gap={5}>
        <SegmentedControl value={selected} onChange={setSelected} label="Preview view" size="sm">
          {views.map(item => <SegmentedControlItem key={item.id} value={item.id} label={item.label} />)}
        </SegmentedControl>
        <VStack className="landing-panel-stack" gap={0} ref={panels}>
          {views.map(view => (
            <VStack className="landing-preview-view landing-panel" key={view.id} gap={4}
              inert={view.id !== selected} aria-hidden={view.id !== selected}>
              {view.id === 'overview' && (
                <HStack className="landing-overview" gap={4}>
                  <VStack gap={3} className={'landing-balance ' + pace.status}>
                    <VStack gap={1}>
                      <Text type="supporting">{pace.left < 0 ? 'Over budget' : 'Left this month'}</Text>
                      <strong aria-live="polite">{formatMoney(Math.abs(pace.left))}</strong>
                      <Text type="supporting" color="secondary">
                        {pace.left > 0 ? `${formatMoney(pace.perDay)} a day for ${pace.daysLeft} more ${pace.daysLeft === 1 ? 'day' : 'days'}` : 'Nothing left this month'}
                      </Text>
                    </VStack>
                    <VStack gap={2} className="landing-try" role="group" aria-label="Try a purchase">
                      <Text type="supporting" weight="semibold">Thinking of buying something? Tap it.</Text>
                      <HStack gap={2} wrap="wrap">
                        {tries.map(([name, price]) => (
                          <button type="button" key={name} aria-pressed={picked.includes(name)} onClick={() => toggle(name)}>
                            {name} <b>{formatMoney(price)}</b>
                          </button>
                        ))}
                      </HStack>
                    </VStack>
                  </VStack>
                  <VStack className="landing-chart-panel" gap={3} vAlign="between">
                    <Text weight="semibold">Last 7 days</Text>
                    <ol className="landing-chart" aria-label="Daily spending over the last seven days">
                      {days.map(({day, amount}) => <li key={day} aria-label={day + ' ' + formatMoney(amount)}>
                        <span className="landing-chart-value">{formatMoney(amount)}</span>
                        <i aria-hidden="true" style={{'--share': amount / max}} />
                        <Text type="supporting" color="secondary">{day}</Text>
                      </li>)}
                    </ol>
                  </VStack>
                </HStack>
              )}
              {view.id === 'coach' && (
                <VStack className="landing-preview-receipt" gap={3}>
                  <Text type="supporting" color="secondary">Repeat purchase this week</Text>
                  <Heading level={3}>{habit[0].title}, {habit.length} times</Heading>
                  <strong><CountValue value={total(habit)} /></strong>
                  <Text>Skip one and keep about {formatMoney(Math.round(total(habit) / habit.length))} for your headphones.</Text>
                </VStack>
              )}
              {view.id === 'recap' && (
                <VStack className="landing-preview-receipt" gap={3}>
                  <Text type="supporting" color="secondary">Where the sample budget went</Text>
                  <strong><CountValue value={total(sample.entries)} /></strong>
                  <CategoryBar entries={sample.entries} />
                </VStack>
              )}
              <a className="landing-inline-link" href={view.link}>Open {view.label.toLowerCase()} <span aria-hidden="true">→</span></a>
            </VStack>
          ))}
        </VStack>
      </VStack>
    </VStack>
  )
}

function Landing({sample}) {
  const [audience, setAudience] = useState(students[0].id)
  const monthCard = useRef(null)
  useVisibleCounts(monthCard)
  const left = monthPace(sample.budget, total(sample.entries.filter(entry => entry.date.startsWith(dateKey().slice(0, 7))))).left
  return (
    <Theme theme={theme} mode="dark">
      <article className="landing" aria-label="SemSpend home">
        <header className="landing-header">
          <nav className="landing-shell landing-nav" aria-label="Main navigation">
            <a href="#home" className="landing-brand"><span className="brand-mark" aria-hidden="true">₹</span>SemSpend</a>
            <HStack className="landing-nav-links" gap={5} as="ul">
              {sections.map(([id, label]) => <li key={id}><a href={'#home/' + id}>{label}</a></li>)}
            </HStack>
            <Button className="landing-action landing-cta" href="#dashboard" label="Try the demo" variant="primary" size="md" />
          </nav>
        </header>

        <section className="landing-hero" aria-labelledby="landing-title">
          <VStack className="landing-shell landing-hero-copy" gap={5} hAlign="center">
            <Heading level={1} id="landing-title" className="landing-title" textWrap="balance">Know what’s left<br />before you spend.</Heading>
            <Text as="p" className="landing-lede" color="secondary" textWrap="balance">
              A budget for hostel and campus life. Log a purchase in seconds and see what you can still spend each day.
            </Text>
            <VStack gap={4} hAlign="center">
              <Actions />
              <Trust />
            </VStack>
          </VStack>
          <VStack className="landing-hero-stage" gap={0} hAlign="center">
            <picture className="landing-campus" aria-hidden="true">
              <img src="campus-panorama.webp" alt="" width="1920" height="818" fetchPriority="high" />
            </picture>
            <Preview sample={sample} />
          </VStack>
        </section>

        <section id="features" className="landing-band landing-light" data-landing-reveal="" aria-labelledby="features-title">
          <VStack className="landing-shell" gap={8}>
            <Heading level={2} id="features-title" className="landing-heading" textWrap="balance">How it works</Heading>
            <ol className="landing-steps">
              <li>
                <span className="landing-step-number" aria-hidden="true">1</span>
                <Heading level={3}>Set a monthly limit</Heading>
                <Text as="p">Start with what you can spend this month.</Text>
                <span className="landing-fragment" aria-hidden="true">Monthly limit<b>{formatMoney(sample.budget)}</b></span>
              </li>
              <li>
                <span className="landing-step-number" aria-hidden="true">2</span>
                <Heading level={3}>Log what you spend</Heading>
                <Text as="p">Type a name and SemSpend suggests the category.</Text>
                <span className="landing-fragment" aria-hidden="true"><span>Canteen lunch <em className="cat-Food">Food</em></span><b>₹135</b></span>
              </li>
              <li>
                <span className="landing-step-number" aria-hidden="true">3</span>
                <Heading level={3}>Check what’s left</Heading>
                <Text as="p">Spot repeat purchases and watch your savings grow.</Text>
                <span className="landing-fragment" aria-hidden="true">Left this month<b>{formatMoney(Math.max(0, left))}</b></span>
              </li>
            </ol>
          </VStack>
        </section>

        <section id="tools" className="landing-band" data-landing-reveal="" aria-labelledby="tools-title">
          <HStack className="landing-shell landing-split" gap={10} vAlign="center">
            <VStack className="landing-chapter-copy" gap={4}>
              <Heading level={2} id="tools-title" className="landing-heading" textWrap="balance">Sums students actually do</Heading>
              <Text as="p" color="secondary">Can I last until my allowance? Is the mess pass worth it? Who still owes me?</Text>
              <Button className="landing-action landing-second" href="#dashboard/studio" label="Open the money tools" variant="secondary" size="lg" />
            </VStack>
            <ul className="landing-tools">
              {tools.map(([name, body, figure]) => (
                <li key={name}>
                  <VStack gap={1}><Heading level={3}>{name}</Heading><Text color="secondary">{body}</Text></VStack>
                  <b>{figure}<small>example</small></b>
                </li>
              ))}
            </ul>
          </HStack>
        </section>

        <section className="landing-band landing-recap-band" data-landing-reveal="" aria-labelledby="landing-recap-title">
          <HStack className="landing-shell landing-split" gap={10} vAlign="center">
            <VStack className="landing-month-card" ref={monthCard} gap={5}>
              <HStack hAlign="between" gap={2}><Text weight="semibold">SemSpend</Text><Text type="supporting">Sample budget</Text></HStack>
              <VStack gap={1}><Text type="supporting">Logged spending</Text><strong><CountValue value={total(sample.entries)} /></strong></VStack>
              <CategoryBar entries={sample.entries} />
              <Text type="supporting" color="secondary">{sample.entries.length} purchases across {breakdownOf(sample.entries).length} categories</Text>
            </VStack>
            <VStack className="landing-chapter-copy" gap={4}>
              <Heading level={2} id="landing-recap-title" className="landing-heading" textWrap="balance">Your month on six cards</Heading>
              <Text as="p" color="secondary">See where the money went, your biggest spend and the habit worth changing. Save the summary as an image.</Text>
              <Button className="landing-action landing-second" href="#recap" label="Explore the recap" variant="secondary" size="lg" />
            </VStack>
          </HStack>
        </section>

        <section className="landing-band landing-audience" data-landing-reveal="" id="students" aria-labelledby="students-title">
          <HStack className="landing-shell landing-split" gap={10} vAlign="center">
            <VStack className="landing-chapter-copy" gap={4}>
              <Heading level={2} id="students-title" className="landing-heading" textWrap="balance">Who it’s for</Heading>
              <SegmentedControl value={audience} onChange={setAudience} label="Student situation" size="sm">
                {students.map(item => <SegmentedControlItem key={item.id} value={item.id} label={item.label} />)}
              </SegmentedControl>
            </VStack>
            <VStack className="landing-scenario landing-panel-stack" gap={0}>
              {students.map(student => (
                <VStack className="landing-panel" key={student.id} gap={4}
                  inert={student.id !== audience} aria-hidden={student.id !== audience}>
                  <Heading level={3}>{student.title}</Heading>
                  <Text as="p" color="secondary">{student.body}</Text>
                  <HStack className="landing-scenario-row" hAlign="between" gap={3}>
                    <Text>{student.item}</Text><Text weight="semibold">{student.amount}</Text>
                  </HStack>
                </VStack>
              ))}
            </VStack>
          </HStack>
        </section>

        <section className="landing-band landing-light landing-faq" data-landing-reveal="" id="faq" aria-labelledby="faq-title">
          <HStack className="landing-shell landing-split" gap={10} vAlign="start">
            <VStack className="landing-chapter-copy" gap={4}>
              <Heading level={2} id="faq-title" className="landing-heading" textWrap="balance">Before you start</Heading>
            </VStack>
            <Theme theme={theme} mode="light">
              <VStack className="landing-questions" gap={0}>
              {questions.map(([question, answer]) => (
                <Collapsible key={question} className="landing-question" trigger={question} defaultIsOpen={false}>
                  <Text as="p" color="secondary">{answer}</Text>
                </Collapsible>
              ))}
              </VStack>
            </Theme>
          </HStack>
        </section>

        <section className="landing-outro" data-landing-reveal="" aria-labelledby="outro-title">
          <VStack className="landing-shell landing-outro-copy" gap={5} hAlign="center">
            <Heading level={2} id="outro-title" className="landing-heading" textWrap="balance">Will it last till month end?</Heading>
            <Text as="p" color="secondary">Set a limit, log today’s first purchase and find out.</Text>
            <Actions />
            <Trust />
          </VStack>
        </section>

        <footer className="landing-footer landing-shell">
          <a href="#home" className="landing-brand"><span className="brand-mark" aria-hidden="true">₹</span>SemSpend</a>
          <HStack gap={4} wrap="wrap">
            <a href="#terms">Terms &amp; privacy</a>
            <a href="https://commons.wikimedia.org/wiki/File:IITCampusPano.JPG">Campus photo by Arne Hückelheim</a>
            <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>
          </HStack>
        </footer>
      </article>
    </Theme>
  )
}

function revealOnScroll(container) {
  const targets = container.querySelectorAll('[data-landing-reveal]')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  if (!window.IntersectionObserver || reducedMotion.matches) return null

  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue
      target.dataset.landingReveal = 'visible'
      observer.unobserve(target)
    }
  }, {rootMargin: '0px 0px -10% 0px'})

  for (const target of targets) {
    target.dataset.landingReveal = 'pending'
    observer.observe(target)
  }
  return observer
}

export function mountLanding(container) {
  const root = createRoot(container)
  flushSync(() => root.render(<Landing sample={initial(true)} />))
  const observer = revealOnScroll(container)
  return () => {
    observer?.disconnect()
    root.unmount()
  }
}
