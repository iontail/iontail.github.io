export const roles = ['A', 'B', 'C', 'D']
export const observation = 60000
export const discussion = 180000
export const intermission = 4000
export const talkStart = observation + intermission

export function clockAt(start, now = Date.now()) {
  const elapsed = Math.max(0, now - start)
  const watching = elapsed < observation
  if (!watching && elapsed < talkStart) {
    return {phase:'intermission', watching, left:talkStart-elapsed, text:''}
  }
  const phase = watching ? 'watch' : 'talk'
  const duration = watching ? observation : discussion
  const left = Math.max(0, (watching ? observation : talkStart + discussion) - elapsed)
  const seconds = Math.ceil(left / 1000)
  const pad = n => String(n).padStart(2, '0')
  return { phase, watching, left, seconds, portion: left / duration, text: `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}` }
}

export function accepts(item, guess) {
  const clean = s => s.normalize('NFKC').toLowerCase().replace(/[\p{P}\s~+<=>|^]/gu, '')
  const input = clean(guess)
  return !!input && [item.answer, ...item.aliases].some(name => clean(name) === input)
}

export function programFor(pack) {
  return pack.sections.map(section=>section.questions)
}

export const partner=i=>i%2===0?i+1:i-1
export const activeTicket=game=>game.size===2&&game.index===2?partner(game.hall):game.hall

// A paired turn uses two questions from the chosen ticket and one from its partner.
export function ticketRounds(deck,size) {
  if(size===1)return deck
  return deck.map(([first,second],i)=>[first,second,deck[partner(i)][0]])
}

// The registration slot determines the quota, regardless of the ladder order.
export function quota(halls,seat) {
  return halls.map(row=>row.length).sort((a,b)=>b-a)[seat]
}
export function canPick(game,halls,i) {
  return game.stage==='halls' && Number.isInteger(i) && !game.used.includes(i)
    && halls[i]?.length===quota(halls,game.draw.order[game.turn])
}
export function reserve(game,halls) {
  if(!canPick(game,halls,game.picked))return false
  game.hall=game.picked
  game.used.push(game.hall)
  if(game.size===2)game.used.push(partner(game.hall))
  game.picked=null
  game.index=0
  game.stage='ready'
  return true
}

export function validate(pack, groups, teams) {
  if (!teams.length || teams.some(name => !name.trim())) return '모든 조의 이름을 적어 줘.'
  if (new Set(teams.map(name => name.trim().toLowerCase())).size !== teams.length) return '조 이름을 서로 다르게 적어 줘.'
  const ids = groups.flat()
  if (groups.length < teams.length) return `한 조에 티켓 한 장씩 필요해. 지금은 티켓이 ${groups.length}장뿐이야.`
  if (groups.length !== 6 || groups.some(row => row.length < 2 || row.length > 3) ||
    ids.length !== Object.keys(pack.questions).length || new Set(ids).size !== ids.length ||
    ids.some(id => !roles.every(role => pack.questions[id]?.clues?.[role]?.src))) return '문제와 사진 구성을 확인해 줘.'
  return ''
}

function shuffle(list) {
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// Port of Ladder.Route. Draw and score the same crossings.
export function ladder(count) {
  const seats = Array.from({length: count}, (_, i) => i)
  const top = shuffle(seats), bottom = shuffle(seats)
  const rungs = count === 1 ? [] : Array.from({length: Math.max(7, count * 2 + 1)}, () => Math.floor(Math.random() * (count - 1)))
  const routes = top.map((seat, start) => {
    let col = start
    const points = [[col, 0]]
    rungs.forEach((left, i) => {
      if (col !== left && col !== left + 1) return
      const step = col === left ? 1 : -1
      const row = i + 1 - .14 * step
      points.push([col, row], [col += step, row])
    })
    points.push([col, rungs.length + 1])
    return {seat, rank: bottom[col], points}
  })
  const order = routes.slice().sort((a,b) => a.rank - b.rank).map(r => r.seat)
  return {top, bottom, rungs, routes, order}
}

export function newGame(teams = ['1조','2조','3조'], size = 2) {
  return {id: Date.now().toString(36), stage: 'setup', size, teams, turn: 0, used: [], hall: null, index: 0, marks: {}, hidden: false}
}

export function standings(game,halls) {
  const entries = Object.values(game.marks)
  const table = game.teams.map((name, seat) => {
    const records = entries.filter(r => r.seat === seat)
    const limit = quota(halls,seat)
    const score = records.filter(r => r.correct).length
    return {seat, name, total: records.length, score, limit, rate: score / limit}
  }).sort((a,b) => b.rate - a.rate)
  return table.map(r => ({...r, rank: table.findIndex(other => other.rate === r.rate) + 1}))
}

export function advance(game, halls) {
  if (game.stage !== 'reveal' || !game.marks[halls[game.hall][game.index]]) return
  game.start = null
  game.hidden = false
  game.revealedAt = null
  if (++game.index < halls[game.hall].length) {
    game.stage = 'ready'
  } else {
    game.index = 0
    game.hall = null
    game.stage = ++game.turn === game.teams.length ? 'end' : 'halls'
  }
}

// Advance a single phase with the same persisted clock used for normal expiry.
export function endPhase(record,phase,now=Date.now()) {
  const clock=clockAt(record.start,now)
  if (!clock.left || phase!==clock.phase || phase==='intermission') return false
  record.start=now-(clock.watching ? observation : talkStart+discussion)
  return true
}

export function resizeTeams(game,count) {
  const removed=game.reserve??=[]
  while (game.teams.length>count) removed.unshift(game.teams.pop())
  while (game.teams.length<count) {
    let n=game.teams.length+1
    while(game.teams.includes(n+'조')) n++
    game.teams.push(removed.length?removed.shift():n+'조')
  }
  game.size=count>3?1:2
}
