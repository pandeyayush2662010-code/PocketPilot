import {dateKey, repeat, total} from './budget.js'

export function habitWeeks(gap, price, frequency) {
  return Math.ceil(Math.max(0, gap) / (price * frequency))
}

function weeklyHabit(entries) {
  const start = dateKey(-6)
  const end = dateKey()
  return repeat(entries.filter(entry => entry.date >= start && entry.date <= end))
}

function monthBalance(data) {
  const month = dateKey().slice(0, 7)
  return data.budget - total(data.entries.filter(entry => entry.date.startsWith(month)))
}

function purchaseResult(balance, amount, money) {
  const left = balance - amount
  return left < 0 ? `You’d be ${money(-left)} over budget this month.` : `You’d have ${money(left)} left this month.`
}

function habitResult(data, price, frequency, money) {
  const weeks = habitWeeks(data.target - data.saved, price, frequency)
  return `Putting aside ${money(price * frequency)} a week would reach your “${data.goal}” goal in ${weeks} ${weeks === 1 ? 'week' : 'weeks'}.`
}

export function renderHabitTools(data, {money, escape}) {
  const group = weeklyHabit(data.entries)
  let habit = '<p>Log a repeat purchase this week to see what skipping one could free up.</p>'
  if (group && !data.target) habit = '<p>Set a savings goal to see how much sooner you might reach it.</p>'
  if (data.target && data.saved >= data.target) habit = '<p>You’ve already covered your goal.</p>'
  else if (group && data.target) {
    const price = Math.round(total(group) / group.length)
    if (price > 0) habit = `<p>${escape(group[0].title)} averaged ${money(price)} per purchase this week. See what you’d save by skipping a few.</p>
      <label>Purchases skipped per week <select data-frequency>${Array.from({length:Math.min(7,group.length)},(_,index)=>index+1).map(n=>`<option>${n}</option>`).join('')}</select></label>
      <output data-habit-output aria-live="polite">${escape(habitResult(data, price, 1, money))}</output>`
  }
  const balance = monthBalance(data)
  const plan = data.budget > 0 ? `<p>${balance < 0 ? 'You’re '+money(-balance)+' over budget' : 'You have '+money(balance)+' left'} this month. Try a cost before you spend.</p>
    <label>Planned cost (₹) <input type="number" min="0" step="0.01" inputmode="decimal" placeholder="0" data-cost></label>
    <output data-plan-output aria-live="polite"></output>` : '<p>Set a monthly budget to try a purchase against it.</p>'
  return `<section class="habit-tools" id="what-if" aria-label="Budget what-ifs"><header><h2>What if?</h2><p>Try a spending or savings scenario before you decide.</p></header>
    <div class="habit-columns"><article><h3>Skip a repeat purchase</h3>${habit}</article><article><h3>Pencil in a purchase</h3>${plan}</article></div></section>`
}

export function bindHabitTools(root, data, {money}) {
  const frequency = root.querySelector('[data-frequency]')
  if (frequency) {
    const group = weeklyHabit(data.entries)
    const price = Math.round(total(group) / group.length)
    frequency.onchange = () => {
      root.querySelector('[data-habit-output]').textContent = habitResult(data, price, Number(frequency.value), money)
    }
  }
  const cost = root.querySelector('[data-cost]')
  if (cost) cost.oninput = () => {
    const amount = Math.round(cost.valueAsNumber * 100)
    const result = root.querySelector('[data-plan-output]')
    if (!cost.validity.valid || (cost.value && !Number.isSafeInteger(amount))) result.textContent = 'Enter a positive cost or zero, with up to two decimal places.'
    else result.textContent = cost.value ? purchaseResult(monthBalance(data), amount, money) : ''
  }
}
