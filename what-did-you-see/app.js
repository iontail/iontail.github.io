import {openAnswers} from './access.js'
import {ticketCards} from './ticket-cards.js'
import {pinField,updatePin,requestTicket} from './ticket-lock.js'
import {readyProjector,feedFilm} from './projector.js'
import {roles,clockAt,accepts,programFor,validate,ladder,newGame,advance,standings,endPhase,resizeTeams,partner,activeTicket,ticketRounds,quota,canPick,reserve} from './engine.js'
import {icon,friend,crew,colors} from './pixels.js'
import {badgeIcon,ticketInfo,ticketBadge,ticketRack,marqueeTitle,masthead,loading,transfer} from './arcade.js'
import {dial,mountDial,jolt} from './stopwatch.js'
import {pauseCard,drawPause} from './interlude.js'
import {stopTick} from './ticking.js'
import {soundKey,showVolume,closeVolume,syncSound,unlockAudio,chime,tick as playBeat} from './sound.js'
import {lobby,resumeLobby,enterMenu} from './lobby.js'
import {openPlayer} from './player.js'
import qr from './lib/qr.js'

const $=selector=>document.querySelector(selector)
const all=selector=>[...document.querySelectorAll(selector)]
const screen=$('#game')
const params=new URLSearchParams(location.search)
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const category={folder:'./movie-kit/',object:'영화 제목'}
const key='cinema.v1.'
const html=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(name,label,type='',value='')=>`<button type="button" class="btn ${type}" data-act="${name}" data-val="${value}">${label}</button>`
const back=(label='처음으로',action='home')=>btn(action,badgeIcon(action==='home'?'home':'back')+label,'minor')
const small=(name,label,val='')=>btn(name,label,'minor',val)
const logo=`<span class="wordmark">${badgeIcon('camera')}너 뭐 봤어<span>?</span></span>`
const scoreButton=()=>btn('scores',badgeIcon('cup')+'현재 점수','score-key')
const settingsButton=()=>btn('settings',badgeIcon('gear')+'진행 관리','settings-key')
const pause=ms=>new Promise(resolve=>setTimeout(resolve,reduce.matches?0:ms))
let mode,g,p,pack,deck,answers,posters,readPin,halls,host,busy=false,task=0,timer,activeClock,draft='',toastTimer
function say(message) {
  clearTimeout(toastTimer)
  $('#message').textContent=message
  toastTimer=setTimeout(()=>$('#message').textContent='',2800)
}
function view(content, type='') {
  clearTimeout(timer)
  stopTick()
  closeVolume()
  activeClock=null
  task++
  screen.className=type
  screen.innerHTML=content
  window.scrollTo(0,0)
  screen.focus({preventScroll:true})
}
function top(left, right='') {
  return `<header class="bar"><div>${left}</div><div>${right}${soundKey()}</div></header>`
}
function stage(content, type='') {
  return `<section class="stage ${type}">${content}</section>`
}

const loads=new Map()
function loadClue(id, role) {
  const clue=pack.questions[id].clues[role]
  if (!loads.has(clue.src)) {
    const image = new Image()
    image.src = category.folder+clue.src
    const ready=image.decode().then(()=>image).catch(error=>{loads.delete(clue.src); throw error})
    loads.set(clue.src,ready)
  }
  return loads.get(clue.src)
}
function preload(id,list=roles) {
  return Promise.all(list.map(role=>loadClue(id,role)))
}
function pictures(id,list=roles,kind='photos',covered=false) {
  return `<div class="${kind}">${list.map(role=>{
    const clue=pack.questions[id].clues[role]
    const i=roles.indexOf(role)
    const content=covered
      ?`<div class="blind" role="img" aria-label="${role} 사진 가림"><span>${friend(i)}<b>?</b></span></div>`
      :`<img src="${category.folder+clue.src}" alt="${html(clue.alt)}" decoding="sync">`
    return `<figure style="--tint:${colors[i]}"><figcaption>${role}</figcaption>${content}</figure>`
  }).join('')}</div>`
}
function clock(record,onChange) {
  let phase, renderDial, lastDial, lastBeat, ended=false
  const tick=()=>{
    clearTimeout(timer)
    if(document.hidden)return
    const now=clockAt(record.start)
    if (phase!==now.phase) {
      const first=phase===undefined
      phase=now.phase
      lastBeat=undefined
      if(mode==='player')closeVolume()
      stopTick()
      onChange(phase,first)
      if (!first) chime(phase==='intermission'?'shutter':'talk')
    }
    if (phase==='intermission') {
      drawPause($('.interlude canvas'),now.left,reduce.matches)
      timer=setTimeout(tick,Math.min(reduce.matches?100:33,now.left))
      return
    }
    const el=$('.dial')
    if (!el) return
    if (el!==lastDial) {
      lastDial=el
      renderDial=mountDial(el)
    }
    renderDial(now)
    // Resynchronise at the next boundary, even after a slow frame or a skipped phase.
    const step=now.left<=3000?250:now.left<=10000?500:1000
    const beat=Math.ceil(now.left/step)*step
    if (beat && beat!==lastBeat && (lastBeat!==undefined || beat<=10000)) {
      playBeat(beat)
      if(beat<=10000&&!reduce.matches)jolt(el,beat)
    }
    lastBeat=beat
    if (!now.left&&!ended) {
      stopTick()
      ended=true
      screen.classList.add('time-up')
      all('.prompt').forEach(n=>n.textContent='대표 한 명이 답을 발표해 줘!')
      all('[data-act="finish-talk"]').forEach(n=>n.remove())
      const next=$('.student-next')
      if(next) next.classList.add('gold')
    }
    if (now.left) timer=setTimeout(tick,Math.min(80,now.left%step||step))
  }
  activeClock=tick
  tick()
}
function skipPhase(phase) {
  const student=mode==='player'
  if(student&&phase==='talk')return
  const record=student?p:g
  if(!record.start || (!student&&g.stage!=='round'))return
  if(endPhase(record,phase)) {
    if(student)sessionStorage.setItem(seatKey(),JSON.stringify(p))
    activeClock?.()
  }
}
const early=watching=>watching?
  btn('finish-watch',icon('next')+'토의 시작','step-key'):
  btn('finish-talk',icon('next')+'발표로 넘어가기','step-key')
function home() {
  clearAdmin()
  mode='home'
  if (location.search) history.replaceState(null,'',location.pathname)
  document.title='너 뭐 봤어? | 4인 협동 영화 추리 게임'
  view('', 'lobby-host')
  if (!resumeLobby(screen)) lobby(screen)
  else syncSound()
}

async function rip(el) {
  if (reduce.matches || !el) return
  const r=el.getBoundingClientRect()
  const dx=innerWidth/2-r.left-r.width/2, dy=innerHeight/2-r.top-r.height/2
  el.style.zIndex=5
  el.closest('.tickets').classList.add('tearing')
  const dest=`translate(${dx}px,${dy}px) scale(1.16) rotate(-4deg)`
  await el.animate([{transform:getComputedStyle(el).transform},{transform:dest}],{duration:420,fill:'forwards',easing:'cubic-bezier(.2,.8,.2,1)'}).finished
  if (!el.isConnected) return
  chime('ticket')
  el.querySelector('.tear').animate([{transform:'translate(0,0)'},{transform:'translate(75%,45%) rotate(26deg)',opacity:0}],{duration:320,fill:'forwards'})
  await pause(330)
}

const homeKey=`<button type="button" class="btn player-home" data-act="home" aria-label="메인 화면으로" title="메인 화면으로">${badgeIcon('home')}</button>`
const playerTop=(left,right)=>top(homeKey+left,right)
function playerTickets(session) {
  if (location.search) history.replaceState(null,'',location.pathname)
  const manualId=sessionStorage.getItem(key+'manual') || Date.now().toString(36)
  sessionStorage.setItem(key+'manual',manualId)
  p=session?{size:session.manual?1:session.size,id:session.id,manual:session.manual}:{size:1,id:manualId,manual:true}
  halls=ticketRounds(deck,p.size)
  showTickets()
}
function showTickets() {
  readyProjector()
  mode='player'
  view(playerTop('',logo)+stage(`${marqueeTitle('티켓 선택')}
    <p>티켓을 고르고 비밀번호를 입력해.</p>
    ${ticketRack(halls)}`,'selection manual'),'night reel-room')
}
function seatKey() {
  return `${key}seat.${p.id}.v3.${p.size}.${p.hall}.${p.index}`
}
const readSeat=()=>JSON.parse(sessionStorage.getItem(seatKey())||'null')
const playerId=()=>halls[p.hall][p.index]
const badge=()=>ticketBadge(activeTicket(p),p.index+1,p.manual&&p.index<2?0:halls[p.hall].length)
function ticketParams(game) {
  const data=new URLSearchParams({ticket:activeTicket(game)+1,q:game.index+1,size:game.size,game:game.id,v:3})
  if(game.manual)data.set('manual','1')
  return data
}
function chooseRole(index,role=null) {
  mode='player'
  p.index=index
  const saved=readSeat()
  p.role=saved?.start?saved.role:role
  p.start=saved?.start||null
  history.replaceState(null,'','?'+ticketParams(p))
  if(p.start)return playerRound()
  if(p.role)return playerReady()
  sessionStorage.removeItem(seatKey())
  const seats=roles.map((role,i)=>`<button data-act="seat" data-val="${role}" class="seat" style="--i:${i};--tint:${colors[i]}">
    <span class="seat-back"></span>${friend(i)}<b>${role}</b></button>`).join('')
  view(playerTop(back('티켓 선택','player-halls'),badge())+stage(`${marqueeTitle('자리 선택')}
    <p>진행자가 정해 준 알파벳을 눌러.</p><div class="seats">${seats}</div>`,'seat-stage'),'night')
}
function playerReady() {
  const index=roles.indexOf(p.role)
  sessionStorage.setItem(seatKey(),JSON.stringify(p))
  preload(playerId(),[p.role]).catch(()=>{})
  view(playerTop(back('자리 바꾸기','change'),badge())+stage(`<div class="spot" style="--tint:${colors[index]}">${friend(index)}</div>
    <h1><em style="color:${colors[index]}">${p.role}번</em> 준비 완료!</h1>
    ${btn('start',icon('play')+'단서 보기','gold jumbo')}`,'ready'),'night')
}
function playerSteps() {
  const switchTicket=p.index===1&&(p.manual||p.size===2)
  const partnerButton=switchTicket
    ?btn('paired-player',ticketInfo(partner(p.hall)).name+'으로'+icon('next'),'student-next')
    :''
  if(switchTicket&&!p.manual)return partnerButton
  const next=p.index+1<halls[p.hall].length
    ?btn('next-player','다음 문제'+icon('next'),'student-next')
    :btn('home','메인으로'+icon('next'),'student-next')
  return next+partnerButton
}
function playerRound() {
  const id=playerId(),seat=roles.indexOf(p.role)
  view('','night')
  clock(p,(phase,first)=>{
    const header=playerTop(`<span class="player-name" style="--tint:${colors[seat]}">${friend(seat)} ${p.role}번</span>`,badge())
    if(phase==='intermission'){
      screen.className='night between'
      screen.innerHTML=header+pauseCard
      return
    }
    const watching=phase==='watch'
    screen.className=`night ${watching?'watch':'discuss'}`
    screen.innerHTML=header+(watching?
      `<section class="solo">${pictures(id,[p.role],'one-photo')}<div class="solo-clock">${dial()}
        ${early(true)}</div></section>` :
      stage(`${marqueeTitle('너 뭐 봤어?')}${dial()}${crew('chatting')}
        <p class="prompt">각자 본 걸 말로 설명해 봐!</p>
        <div class="student-steps">${playerSteps()}</div>`,first?'':'talk-entry'))
  })
}
async function beginRound(button) {
  const player=mode==='player'
  if (player?p.start:g.stage!=='ready') return
  const token=task
  button.disabled=true
  const original=button.innerHTML
  button.innerHTML='<i class="busy-pixels"></i>사진 준비 중'
  try {
    await preload(player?playerId():currentId(),player?[p.role]:roles)
    await new Promise(requestAnimationFrame)
    if (token!==task) return
    if (player) {
      p.start=Date.now()
      sessionStorage.setItem(seatKey(),JSON.stringify(p))
      playerRound()
    } else {
      g.start=Date.now()
      g.stage='round'
      draft=''
      drawGame()
    }
    chime('ready')
  } catch (error) {
    button.disabled=false
    button.innerHTML=original
    say('사진을 불러오지 못했어. 연결을 확인하고 다시 눌러 줘.')
    console.warn(error)
  }
}
function confirmAction(title,copy,act,label,val='') {
  const dialog=document.createElement('dialog')
  dialog.innerHTML=`<h2>${title}</h2>${copy?`<p>${copy}</p>`:''}<div class="row">${small('cancel','돌아가기')}${btn(act,label,'blue',val)}</div>`
  showPanel(dialog)
}
function joinLink() {
  const url=new URL(location.pathname, location.origin)
  if (host) url.host=host
  url.search=ticketParams(g)
  return url.href
}
function qrCode(url) {
  const code=qr(0,'M')
  code.addData(url)
  code.make()
  return `<div class="qr" role="img" aria-label="플레이어 입장 QR 코드">${code.createSvgTag({cellSize:5,margin:20,scalable:true})}</div>`
}
function linkTools() {
  return `<div class="link-tools"><label for="entry-url">휴대폰 입장 링크</label>
    <div><input id="entry-url" readonly value="${html(joinLink())}">${small('copy','복사')}</div></div>`
}
async function copyLink() {
  try {await navigator.clipboard.writeText(joinLink())}
  catch {
    $('#entry-url').select()
    if (!document.execCommand('copy')) return say('선택한 주소를 복사해 줘.')
  }
  say('입장 링크를 복사했어.')
}

const currentId = () => halls[g.hall]?.[g.index]
const seat = () => g.draw.order[g.turn]
const team = () => html(g.teams[seat()])
const nameWidth = () => g.teams.some(name=>name.length>7)?' long-names':''
function clearAdmin(keepGame=false) {
  if(!keepGame)g=null
  answers=null
  readPin=null
  posters?.close()
  posters=null
  draft=''
}
function lockAdmin(temporary=false) {
  clearAdmin(temporary)
  mode='lock'
  document.title='관리자 모드 | 너 뭐 봤어?'
  if (location.search!=='?admin') history.replaceState(null,'','?admin')
  const body=window.crypto?.subtle?`<form id="access" method="post" autocomplete="off">
    <label for="password">비밀번호 숫자 4자리</label>
    ${pinField('password','access-error')}
    <div id="access-error" role="alert"></div>
    <button type="submit" class="btn gold">${temporary?'잠금 해제':'입장하기'} ${icon('next')}</button>
  </form>`:`<p class="restricted">진행자 노트북에서 로컬 주소로 열거나 HTTPS로 접속해 줘.</p>`
  view(top(back(),logo)+stage(`<div class="lock-art">${badgeIcon('lock')}</div>
    ${marqueeTitle(temporary?'관리자 잠금':'관리자 모드')}${body}`,'access-stage'),'night')
  if (matchMedia('(pointer:fine)').matches) $('#password')?.focus({preventScroll:true})
}
async function unlockAdmin(form) {
  const button=form.querySelector('button')
  if (button.disabled||mode!=='lock')return
  const input=form.querySelector('input')
  const error=form.querySelector('[role=alert]')
  const label=button.innerHTML
  const password=input.value
  if(!/^[0-9]{4}$/.test(password))return
  input.value=''
  form.querySelectorAll('.pin i').forEach(cell=>cell.classList.remove('set'))
  input.disabled=button.disabled=true
  input.removeAttribute('aria-invalid')
  error.textContent=''
  button.innerHTML='<i class="busy-pixels"></i>확인 중'
  try {
    const result=await openAnswers(category.folder+'answers.json',password)
    if (!form.isConnected)return
    const start=()=>{
      if (!form.isConnected)return
      if(!g) {
        // Retire old browser saves only after a successful host login.
        localStorage.removeItem(key+'control')
        g=newGame()
      }
      answers=result.answers
      readPin=result.readPin
      posters=result.posters
      mode='admin'
      document.title='진행자 | 너 뭐 봤어?'
      drawGame()
    }
    chime('ready')
    if (g?.stage==='round')start()
    else await transfer('',start,{quick:true})
  } catch (e) {
    if (!form.isConnected)return
    error.textContent=e.name==='OperationError'?'비밀번호가 맞지 않아. 다시 입력해 줘.':'정답 파일과 연결 상태를 확인해 줘.'
    button.innerHTML=label
    input.disabled=button.disabled=false
    input.setAttribute('aria-invalid','true')
    input.focus({preventScroll:true})
  }
}
function drawGame() {
  halls=ticketRounds(deck,g.size)
  const renderers={setup,ladder:drawLadder,halls:ticketChoice,ready:hostReady,round:hostRound,reveal:showAnswer,end:ending}
  renderers[g.stage]()
}
function adminTop() {
  return top(back(),scoreButton()+settingsButton())
}
function roundTop() {
  const meta=`<div class="round-info"><span class="player-name" style="--tint:${colors[seat()]}">${friend(seat())}<b>${team()}</b></span>${ticketBadge(activeTicket(g),g.index+1,halls[g.hall].length)}</div>`
  return top(meta,scoreButton()+settingsButton())
}

function setup() {
  const count=g.teams.length
  const options=[3,4,5,6]
  const limits=g.teams.map((_,i)=>quota(halls,i))
  if(count<3) options.unshift(count)
  view(adminTop()+stage(`<div class="register">
    <div class="register-title">${masthead()}${marqueeTitle('조 등록')}</div>
    <div class="roll">
      <div class="count-line"><label for="team-count">참가 조 수</label>
        <div class="count-key"><select id="team-count" aria-label="참가 조 수">${options.map(n=>`<option value="${n}" ${count===n?'selected':''}>${n}조</option>`).join('')}</select>${icon('next')}</div>
        ${limits.at(-1)!==limits[0]?'<span class="rank-rule">정답률로 순위 결정</span>':''}
      </div>
      <div class="team-inputs">${g.teams.map((name,i)=>`<div style="--tint:${colors[i]}">${friend(i)}<input value="${html(name)}" maxlength="12" aria-label="${i+1}번째 조 이름" data-team="${i}" aria-describedby="quota-${i}" autocomplete="off"><span class="team-quota" id="quota-${i}" data-limit="${limits[i]}">${limits[i]}문제</span><button data-act="remove" data-val="${i}" aria-label="${i+1}번째 조 삭제" ${count===1?'disabled':''}>${icon('close')}</button></div>`).join('')}</div>
      <div class="row">${small('add',icon('add')+'조 추가')}${btn('draw','사다리타기'+icon('next'),'gold')}</div>
      <p id="warn" role="status"></p>
    </div></div>`,'setup'),'night setup-room')
  validateSetup()
}
function validateSetup() {
  const msg=validate(pack,deck,g.teams)
  $('#warn').textContent=msg
  $('[data-act="draw"]').disabled=!!msg
  $('[data-act="add"]').disabled=g.teams.length>=6
  return !msg
}
function drawLadder() {
  const {top:from,bottom,rungs,routes,order}=g.draw
  const n=from.length
  const columns=list=>list.map(x=>`<span>${x}</span>`).join('')
  const x=col=>1000*(col+.5)/n,y=row=>360*row/(rungs.length+1)
  const grid=from.map((_,i)=>`M${x(i)} 0V360`).join('')+rungs.map((left,i)=>`M${x(left)} ${y(i+1)}H${x(left+1)}`).join('')
  const paths=routes.map(({seat,points})=>`<path class="route" stroke="${colors[seat]}" d="M${points.map(([col,row])=>[x(col),y(row)].join(',')).join(' L')}"/>`).join('')
  view(adminTop()+stage(`${marqueeTitle('진행 순서 추첨')}
    <div class="ladder${nameWidth()}" style="--n:${n}">
      <div class="track">
        <div class="columns">${columns(from.map(i=>`<b style="color:${colors[i]}">${html(g.teams[i])}</b>`))}</div>
        <div class="rails"><svg class="paths" viewBox="0 0 1000 360" preserveAspectRatio="none"><path stroke="#495b8b" d="${grid}"/>${paths}</svg>${routes.map(r=>friend(r.seat,'runner')).join('')}</div>
        <div class="columns ranks">${columns(bottom.map(i=>i+1))}</div>
      </div>
      <div class="orders">${order.map((i,rank)=>`<div style="--rank:${rank};--tint:${colors[i]}"><b>${rank+1}</b>${friend(i)}<span>${html(g.teams[i])}</span></div>`).join('')}</div>
    </div>
    ${btn('to-halls','티켓 선택'+icon('next'),'gold draw-next')}`,'draw-stage'),'night')
  const token=task, board=$('.ladder')
  const markers=all('.runner')
  const tracks=all('.route').map(path=>({path,length:path.getTotalLength()}))
  function frame() {
    if (task!==token) return
    const fraction=reduce.matches?1:Math.max(0,Math.min(1,(Date.now()-g.drawStart)/3000))
    tracks.forEach(({path,length},i)=>{
      path.style.strokeDasharray=`${length*fraction} ${length+1}`
      const position=path.getPointAtLength(length*fraction)
      markers[i].style.left=position.x/10+'%'
      markers[i].style.top=position.y/3.6+'%'
    })
    if (fraction<1) requestAnimationFrame(frame)
    else {
      board.classList.add('landed')
      $('.draw-next')?.classList.add('available')
    }
  }
  frame()
}
function pickCue(){
  if(g.size===1)return `${quota(halls,seat())}문제 티켓을 골라 줘.`
  if(g.picked==null)return '첫 티켓에서 2문제, 짝 티켓에서 1문제를 풀어.'
  return `3번 문제는 ${ticketInfo(partner(g.picked)).name}으로 이어져.`
}
function ticketChoice() {
  readyProjector()
  const label=g.picked==null?'티켓 확정':ticketInfo(g.picked).name+' 확정'
  view(adminTop()+stage(`<h1>${friend(seat())}<span>${team()} 차례!</span></h1>
    <p class="ticket-cue">${pickCue()}</p>${ticketRack(halls,g.used,g.picked,i=>canPick(g,halls,i))}
    ${btn('confirm-hall',label+icon('ticket'),'gold')}`,'selection'),'night reel-room')
  $('[data-act="confirm-hall"]').disabled=g.picked==null
}
function hostReady() {
  preload(currentId()).catch(()=>{})
  const info=ticketInfo(activeTicket(g))
  const first=g.turn===0&&g.index===0
  let cue=`휴대폰에서 ${info.name}을 고르고 비밀번호를 입력해.`
  if(first)cue='휴대폰으로 QR을 찍고 비밀번호를 입력한 뒤 자리를 골라 줘.'
  else if(activeTicket(g)!==g.hall)cue=`휴대폰에서 ‘${info.name}으로’를 누르고 새 비밀번호를 입력해.`
  else if(g.index)cue='휴대폰에서 ‘다음 문제’를 눌러. 자리는 그대로야.'
  view(roundTop()+stage(`<div class="checkin ${first?'':'on-deck'}">
    <div style="${info.style}">${crew()}<h1><span>${info.sign} ${info.name}</span> ${g.index+1}번 문제</h1>
    <p>${cue}</p>
    ${btn('start',icon('play')+'단서 보기','gold jumbo')}</div>
    ${first?`<div class="pass">${qrCode(joinLink())}${linkTools()}</div>`:''}
    </div>`,'room'),'night')
}

function coverKey() {
  return btn('hide',icon(g.hidden?'show':'hide')+(g.hidden?'사진 다시 보기':'사진 가리기'),'cover-key')
}
function judgePanel() {
  const mark=g.marks[currentId()]
  if(mark) {
    return `<div class="judgment"><small>${html(mark.guess)}</small><h2>${mark.correct?'정답 · 1점':'오답 · 0점'}</h2>
      <div class="row">${small('flip',mark.correct?'오답으로 정정':'정답으로 정정')}${small('undo','판정 취소')}</div>
      ${btn('reveal','정답 공개'+icon('next'),'gold')}</div>`
  }
  return `<form id="guess"><label for="answer">발표한 ${category.object}</label>
    <input id="answer" type="text" maxlength="100" autocomplete="off" required value="${html(draft)}">
    <button class="btn gold" type="submit">${icon('check')}채점하기</button></form>`
}

function fillTools(watching) {
  const tools=$('.phase-tools')
  const canSkip=watching||(!g.marks[currentId()]&&clockAt(g.start).left)
  tools.innerHTML=(watching?crew():judgePanel())+
    `<div class="step-row">${canSkip?early(watching):''}</div>`
}
function hostPhotos() {
  return pictures(currentId(),roles,'photos',g.hidden)
}
function hostRound() {
  posters.load(currentId())
  view(roundTop(),'night host')
  clock(g,(phase,first)=>{
    if(!first)$('#ticket-cards[open]')?.close()
    screen.querySelector('.interlude,.showing')?.remove()
    if(phase==='intermission'){
      screen.insertAdjacentHTML('beforeend',pauseCard)
      return
    }
    const watching=phase==='watch'
    screen.insertAdjacentHTML('beforeend',`<section class="showing ${g.hidden?'concealed':''} ${watching?'':'debate'}">
      <div class="wall">${hostPhotos()}</div>
      <div class="control">${dial()}<div class="phase-tools"></div>
      <div class="cover-switch">${coverKey()}</div></div></section>`)
    if (!watching&&!first) $('.showing').classList.add('talk-entry')
    fillTools(watching)
  })
}
function toggleCover() {
  g.hidden=!g.hidden
  $('.showing').classList.toggle('concealed',g.hidden)
  $('.wall').innerHTML=hostPhotos()
  $('.cover-switch').innerHTML=coverKey()
}
function markAnswer(text) {
  if(g.stage!=='round'||clockAt(g.start).phase!=='talk'||g.marks[currentId()])return
  draft=text.trim()
  if(!draft)return say('발표한 제목을 입력해 줘.')
  const correct=accepts(answers[currentId()],draft)
  g.marks[currentId()]={seat:seat(),ticket:activeTicket(g),number:g.index+1,guess:draft,correct}
  fillTools(false)
}
function showAnswer() {
  const id=currentId()
  const title=answers[id].answer
  const correct=g.marks[id].correct
  const table=standings(g,halls)
  const next=g.index+1<halls[g.hall].length?'다음 문제':(g.turn+1<g.teams.length?'다음 조':'최종 순위')
  const animate=Date.now()-g.revealedAt<1000&&!reduce.matches
  const board=table.sort((a,b)=>a.seat-b.seat).map(({seat:i,name,score})=>`<span class="${i===seat()?'active':''}">${friend(i)}${html(name)} <b>${score-(i===seat()&&correct&&animate?1:0)}</b>점</span>`).join('')
  view(roundTop()+stage(`<div class="answer-spread">
      <button class="poster" data-act="poster" aria-label="${html(title)} 포스터 크게 보기" disabled>
        <span class="busy-pixels" aria-hidden="true"></span>
      </button>
      <div class="answer-head">
        <div class="answer-copy"><p>${correct?'정답이야!':'아쉬워, 정답은'}</p><h1>${html(title)}</h1></div>
        ${crew(correct?'cheer':'')}
      </div>
      ${pictures(id,roles,'film')}
    </div><div class="scores${nameWidth()}">${board}</div>
    <div class="row">${small('flip',correct?'오답으로 정정':'정답으로 정정')}${small('undo','판정 취소')}${btn('advance',next+icon('next'),'gold')}</div>`,'reveal '+(animate?'unfold':'')),'night')
  const poster=$('.poster')
  posters.load(id).then(src=>{
    if(!poster.isConnected)return
    if(!src) {
      poster.innerHTML=badgeIcon('camera')+'포스터를 불러올 수 없어'
      return
    }
    const image=new Image()
    image.alt=title+' 영화 포스터'
    image.src=src
    poster.replaceChildren(image)
    poster.disabled=false
  })
  if (animate && correct) {
    const target=$('.scores .active b'), end=target.getBoundingClientRect()
    const crewBox=$('.answer-head .crew').getBoundingClientRect()
    const x=crewBox.left+crewBox.width/2,y=crewBox.bottom
    const star=document.createElement('span')
    star.className='flying-star'
    star.style.left=x+'px'
    star.style.top=y+'px'
    star.innerHTML=icon('star')
    screen.append(star)
    const dx=end.left+end.width/2-x,dy=end.top+end.height/2-y
    star.animate([
      {transform:'translate(-50%,-50%) scale(0)',opacity:0},
      {transform:'translate(-50%,-82%) scale(1.16)',opacity:1,offset:.35},
      {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.42)`,opacity:1}
    ],{duration:840,delay:380,fill:'both',easing:'cubic-bezier(.2,.65,.45,1)'}).onfinish=()=>{
      star.remove()
      if (!target.isConnected) return
      target.textContent=Number(target.textContent)+1
      target.classList.add('hit')
      chime('success')
    }
  }
}
function ending() {
  const table=standings(g,halls)
  const winners=table.filter(row=>row.rank===1)
  const names=winners.map(row=>row.name).join(' · ')
  const title=names.length>24?`${winners.length}개 조 공동 우승!`:html(names)
  const caption=names.length>24?'최종 순위':(winners.length>1?'공동 우승':'우승')
  const rows=table.map(({name,seat,rank,score,limit,rate},i)=>`<li class="${rank===1?'winner':''}" style="--row:${i}"><b>${table.filter(t=>t.rank===rank).length>1?'공동 ':''}${rank}위</b>
    ${friend(seat)}<span>${html(name)}</span><span class="result-rate"><small>${score} / ${limit}문제</small> ${Math.round(rate*100)}%</span></li>`).join('')
  view(adminTop()+stage(`<div class="final-title">${icon('crown')}<p>정답률 기준 · ${caption}</p>
    <h1>${title}</h1></div>
    <ol class="credits${nameWidth()}">${rows}</ol>${crew('cheer')}
    ${btn('new','새 게임','gold')}`,'ending'),'night')
}
function openScores() {
  const panel=document.createElement('dialog')
  panel.className='scoreboard'
  panel.setAttribute('aria-labelledby','board-title')
  const rows=standings(g,halls).sort((a,b)=>a.seat-b.seat)
  panel.innerHTML=`<header><i></i><h2 id="board-title">${badgeIcon('cup')}현재 점수</h2>
    ${btn('cancel',icon('close')+'닫기','minor')}</header>
    <div class="score-grid count-${rows.length}${nameWidth()}">${rows.map(({name,seat:i,total,score,limit,rank})=>`<section class="standing ${score>0&&rank===1?'leader':''}" style="--tint:${colors[i]};--i:${i}">
      <h3>${friend(i)}<span>${html(name.trim()||i+1+'조')}</span></h3>
      <div class="digits"><strong>${score}</strong><b>점</b></div>
      <div class="stars" aria-label="${total}문제 도전">${Array.from({length:limit},(_,j)=>`<i class="${j<score?'won':j<total?'spent':''}">${icon('star')}</i>`).join('')}</div>
      <p>도전 ${total} / ${limit}</p>
    </section>`).join('')}</div>`
  showPanel(panel)
}
function showPanel(panel) {
  screen.append(panel)
  panel.onclose=()=>panel.remove()
  panel.showModal()
}
function manage() {
  if(mode!=='admin')return
  $('#ticket-cards[open]')?.close()
  const panel=document.createElement('dialog')
  const history=Object.entries(g.marks).filter(([id])=>id!==currentId())
  const previous=history.map(([id,mark])=>{
    return `<div><span>${html(g.teams[mark.seat])} · ${ticketInfo(mark.ticket).name} ${mark.number}번</span>
      ${small('review',mark.correct?'정답 · 1점':'오답 · 0점',id)}</div>`
  }).join('')
  const order=g.draw?.order||[]
  const teams=order.map((i,j)=>`<span>${j+1}. ${html(g.teams[i])}</span>`).join(' ')
  const rows=standings(g,halls).map(row=>`<div><b>${friend(row.seat)} ${html(row.name)}</b><span>${row.score}점 · 도전 ${row.total} / ${row.limit}</span></div>`).join('')
  panel.className='manager'
  panel.innerHTML=`<h2>진행 관리</h2>
    <div class="manager-tools">${btn('cards',icon('ticket')+'티켓 비밀번호','gold')}${btn('lock',badgeIcon('lock')+'관리자 잠금','minor lock-key')}</div>
    ${teams?`<p>${teams}</p>`:''}<div class="records">${rows}</div>
    ${g.hall!=null&&!$('#entry-url')?linkTools():''}
    ${previous?`<details><summary>이전 문제 판정 정정</summary><div class="records">${previous}</div></details>`:''}
    <div class="row">${small('new','새 게임')}${small('home','처음으로')}${btn('cancel','계속하기','blue')}</div>`
  showPanel(panel)
}

const actions={
  home() {
    $('dialog[open]')?.close()
    if(mode==='player'&&p.manual&&p.start&&clockAt(p.start).phase==='talk')sessionStorage.removeItem(key+'manual')
    return transfer('',home,{quick:true,reverse:true})
  },
  admin() {return enterMenu('admin',screen,lockAdmin,chime)},
  players() {return enterMenu('players',screen,()=>playerTickets(),chime)},
  practice(_,button) {return openPlayer(button)},
  fullscreen() {
    if (document.fullscreenElement)document.exitFullscreen()
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>say('이 브라우저에서는 전체화면을 쓸 수 없어.'))
    else say('이 브라우저에서는 전체화면을 쓸 수 없어.')
  },
  sound(_,button) {showVolume(button)},
  'player-halls'() {return transfer('',()=>playerTickets(p),{quick:true,reverse:true})},
  async pick(val,el) {
    if(mode==='admin') {
      if(!canPick(g,halls,+val))return
      g.picked=+val
      $('.ticket-cue').textContent=pickCue()
      all('.ticket').forEach(n=>{n.classList.toggle('chosen',n===el);n.setAttribute('aria-pressed',n===el)})
      const next=$('[data-act="confirm-hall"]')
      next.disabled=false
      next.innerHTML=ticketInfo(+val).name+' 확정'+icon('ticket')
    } else {
      if(!await requestTicket(screen,+val))return
      p.hall=+val
      el.classList.add('chosen')
      await rip(el)
      await feedFilm(el,screen,()=>chooseRole(0),chime)
    }
  },
  seat(val,button) {
    const from=button.querySelector('.friend').getBoundingClientRect()
    p.role=val
    playerReady()
    if (reduce.matches) return
    const spot=$('.spot')
    spot.style.animation='none'
    const hero=spot.querySelector('.friend')
    const end=hero.getBoundingClientRect()
    const dx=from.x-end.x+(from.width-end.width)/2
    const dy=from.y-end.y+(from.height-end.height)/2
    hero.animate([
      {transform:`translate(${dx}px,${dy}px) scale(${from.width/end.width})`},
      {transform:'translateY(-4%) scale(1.04)',offset:.78},
      {transform:'none'}
    ],{duration:520,easing:'cubic-bezier(.2,.8,.24,1)'})
  },
  change() {chooseRole(p.index)},
  start(_,button) {return beginRound(button)},
  'finish-watch'() {skipPhase('watch')},
  'finish-talk'() {skipPhase('talk')},
  'next-player'() {
    if(!halls[p.hall][p.index+1]||(p.size===2&&p.index===1))return
    return transfer('다음 문제 준비 중',()=>chooseRole(p.index+1,p.role),{quick:true})
  },
  async 'paired-player'() {
    if(p.index!==1||(!p.manual&&p.size!==2))return
    if(!await requestTicket(screen,partner(p.hall),true))return
    p.size=2
    halls=ticketRounds(deck,p.size)
    return transfer('다음 문제 준비 중',()=>chooseRole(2,p.role),{quick:true})
  },
  cancel() {$('dialog[open]').close()},
  lock() {
    $('dialog[open]')?.close()
    lockAdmin(true)
  },
  scores:openScores,
  settings:manage,
  cards() {
    if(mode!=='admin'||!answers)return
    $('.manager[open]')?.close()
    showPanel(ticketCards(readPin,small('settings',badgeIcon('back')+'진행 관리')+btn('cancel','닫기','gold')))
  },
  review(id) {
    const row=g.marks[id]
    if (!row || id===currentId()) return
    $('dialog').close()
    const verdict=row.correct?'오답 · 0점':'정답 · 1점'
    confirmAction('이전 판정을 바꿀까?',`${html(g.teams[row.seat])}의 답은 ‘${html(row.guess)}’였어. 정답은 ‘${html(answers[id].answer)}’이야.`,'correct-old',verdict+'으로 정정',id)
  },
  'correct-old'(id) {
    if (!g.marks[id] || id===currentId()) return
    g.marks[id].correct=!g.marks[id].correct
    drawGame()
    say('판정과 순위를 다시 계산했어.')
  },
  copy:copyLink,
  add() {
    if(g.teams.length>=6)return
    resizeTeams(g,g.teams.length+1)
    drawGame()
    all('[data-team]').at(-1).select()
  },
  remove(val) {
    if(g.teams.length===1)return
    g.teams.splice(+val,1)
    resizeTeams(g,g.teams.length)
    drawGame()
  },
  draw() {
    if(!validateSetup())return
    if(deck.flat().some(id=>!answers[id]?.answer))return say('문제에 해당하는 정답 파일을 확인해 줘.')
    g.teams=g.teams.map(t=>t.trim())
    g.draw=ladder(g.teams.length)
    g.stage='ladder'
    return transfer('',()=>{
      g.drawStart=Date.now()+(reduce.matches?0:170)
      drawGame()
    },{quick:true})
  },
  'to-halls'() {
    return transfer('',()=>{g.stage='halls';drawGame()},{quick:true})
  },
  async 'confirm-hall'() {
    if(!canPick(g,halls,g.picked))return
    const ticket=$('.chosen')
    await rip(ticket)
    await feedFilm(ticket,screen,()=>{
      if(reserve(g,halls))drawGame()
    },chime)
  },
  hide:toggleCover,
  flip() {
    const mark=g.marks[currentId()]
    mark.correct=!mark.correct
    if(g.stage==='reveal') {
      g.revealedAt=Date.now()
      drawGame()
    } else {
      fillTools(false)
    }
  },
  undo() {
    draft=g.marks[currentId()].guess
    delete g.marks[currentId()]
    if(g.stage==='round') {
      fillTools(false)
    } else {
      g.stage='round'
      drawGame()
    }
  },
  reveal() {
    if(!g.marks[currentId()])return
    return transfer('',()=>{
      g.stage='reveal'
      g.revealedAt=Date.now()
      drawGame()
    },{quick:true})
  },
  poster() {
    const panel=document.createElement('dialog')
    panel.className='poster-view'
    panel.setAttribute('aria-label','영화 포스터')
    panel.append($('.poster img').cloneNode())
    panel.insertAdjacentHTML('beforeend',small('cancel',icon('close')+'닫기'))
    panel.addEventListener('click',event=>{if(!event.target.closest('button'))panel.close()})
    showPanel(panel)
  },
  advance() {
    return transfer('',()=>{advance(g,halls);draft='';drawGame()},{quick:true,reverse:true})
  },
  new() {
    $('dialog[open]')?.close()
    confirmAction('새 게임을 시작할까?','조 이름만 남고 점수와 진행 순서, 티켓 사용 기록이 초기화돼.','reset','초기화')
  },
  reset() {g=newGame(g.teams,g.teams.length>3?1:2);draft='';drawGame()}
}
// A second pointer click can land on a different control after a stage swap.
let pointerClick=null
screen.addEventListener('click',event=>{
  const control=event.target.closest('button')
  if (!event.detail || !control || control.closest('#ticket-lock,.pin-card')) return
  const {timeStamp:t,clientX:x,clientY:y}=event
  const prev=pointerClick
  if (control.dataset.act!=='cancel' && prev && t-prev.t<380 && Math.hypot(x-prev.x,y-prev.y)<14) {
    event.preventDefault()
    event.stopImmediatePropagation()
    return
  }
  pointerClick={x,y,t}
},true)
let lastAction='', lastClick=0
screen.addEventListener('click',async event=>{
  const button=event.target.closest('button[data-act]')
  if (busy||!button||button.disabled) return
  const {act,val}=button.dataset
  const time=performance.now()
  if (lastAction===act && time-lastClick<320 && !['seat','pick','next-player','paired-player'].includes(act)) return
  lastAction=act
  lastClick=time
  busy=true
  try {
    if (act!=='sound') chime()
    await actions[act](val,button)
  } catch(error) {
    console.error(error)
    say('화면을 열지 못했어. 연결을 확인해 줘.')
  } finally {busy=false}
})
screen.addEventListener('input',e=>{
  if(e.target.matches('.pin input'))updatePin(e.target)
  if (e.target.id==='answer') draft=e.target.value
  if (e.target.hasAttribute('data-team')) {
    g.teams[+e.target.dataset.team]=e.target.value
    validateSetup()
  }
})
screen.addEventListener('submit',event=>{
  event.preventDefault()
  if (mode==='lock'&&event.target.id==='access')unlockAdmin(event.target)
  if (mode==='admin'&&event.target.id==='guess') markAnswer($('#answer').value)
})
document.addEventListener('keydown',e=>{
  if (!e.defaultPrevented&&e.key==='Escape'&&mode==='player') $('dialog[open]')?.close()
})
function resync() {
  if (document.hidden) {
    clearTimeout(timer)
    stopTick()
    if (mode==='player'&&p.start) document.body.classList.add('away')
    return
  }

  activeClock?.()
  document.body.classList.remove('away')
}
for (const name of ['pointerdown','keydown']) {
  document.addEventListener(name,()=>{
    if(activeClock)unlockAudio()
  })
}
document.addEventListener('visibilitychange',resync)
window.addEventListener('pageshow',resync)
window.addEventListener('pagehide',event=>{
  document.body.classList.add('away')
  if(event.persisted&&(mode==='admin'||mode==='lock'))lockAdmin()
})
screen.addEventListener('change',e=>{
  if(e.target.id!=='team-count'||mode!=='admin'||g.stage!=='setup')return
  const count=Number(e.target.value)
  if(![3,4,5,6].includes(count))return
  resizeTeams(g,count)
  chime()
  drawGame()
  $('#team-count').focus({preventScroll:true})
})
async function boot() {
  const response=await fetch(category.folder+'program.json?v=3',{cache:'no-store'})
  host=response.headers.get('X-Game-Host')
  pack=await response.json()
  deck=programFor(pack)
  if(params.has('admin'))lockAdmin()
  else if(params.has('ticket')||params.has('film')||params.has('hall')) {
    const manual=params.get('manual')==='1'||params.get('size')==='0'
    const ticket=Number(params.get('ticket')??params.get('film')??params.get('hall'))-1
    const q=Number(params.get('q')||1)-1
    const size=params.get('size')==='2'||(manual&&params.get('v')==='2'&&q===1)?2:1
    const old=params.get('v')!=='3'&&size===2
    const index=old&&q===1?2:q
    const legacy=old&&params.get('v')!=='2'
    const hall=legacy?2*ticket:size===2&&index===2?partner(ticket):ticket
    halls=ticketRounds(deck,size)
    if(!Number.isInteger(ticket)||!Number.isInteger(index)||!halls[hall]?.[index])return playerTickets()
    p={size,manual,hall,index,id:(params.get('game')||'manual').replace(/[^\w-]/g,'')}
    showTickets()
    if(!await requestTicket(screen,activeTicket(p)))return playerTickets(p)
    const saved=readSeat()
    if(saved?.start||reduce.matches)chooseRole(index,saved?.role)
    else {
      screen.innerHTML=loading('자리 준비 중')
      await pause(420)
      chooseRole(index,saved?.role)
    }
  } else home()
}
boot().catch(error=>{
  console.error(error)
  view(stage(`<h1>게임을 열 수 없어</h1><p>문제팩과 브라우저 저장 공간을 확인해 줘.</p>${btn('reload','다시 시도','gold')}`),'night')
  actions.reload=()=>location.reload()
})
