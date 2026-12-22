import {ticketInfo,ticketCount,badgeIcon} from './arcade.js'
import {icon} from './pixels.js'
import {readTicketPin} from './access.js'

const hint='티켓을 누르면 번호가 10초 동안 보여.'
function card(i) {
  const {name,shape,style,sign}=ticketInfo(i)
  return `<button type="button" class="pin-card" data-shape="${shape}" style="${style}" aria-pressed="false">
    <span class="card-name">${sign}${name}</span>
    <span class="card-pin" aria-live="polite" aria-atomic="true"></span>
    <span class="card-action">${icon('show')}보기</span>
  </button>`
}

export function ticketCards(answers,controls) {
  const panel=document.createElement('dialog')
  panel.id='ticket-cards'
  panel.setAttribute('aria-labelledby','cards-name')
  panel.innerHTML=`<h2 id="cards-name">${badgeIcon('lock')}티켓 비밀번호</h2>
    <p role="status">${hint}</p>
    <div class="pin-grid">${Array.from({length:ticketCount},(_,i)=>card(i)).join('')}</div>
    <div class="row">${controls}</div>`
  const status=panel.querySelector('[role=status]')
  let selection
  function mask() {
    status.textContent=hint
    if(!selection)return
    const {button,timer}=selection
    selection=null
    clearTimeout(timer)
    button.setAttribute('aria-pressed','false')
    button.querySelector('.card-pin').textContent=''
    button.querySelector('.card-action').innerHTML=icon('show')+'보기'
  }
  panel.onclick=async e=>{
    const button=e.target.closest('.pin-card')
    const toggle=button===selection?.button
    mask()
    if(!button||toggle)return
    const current=selection={button}
    const action=button.querySelector('.card-action')
    button.setAttribute('aria-pressed','true')
    action.textContent='확인 중'
    try {
      const pin=await readTicketPin(answers,button.dataset.shape)
      if(current!==selection||!panel.open||!panel.isConnected)return
      button.querySelector('.card-pin').textContent=pin
      action.innerHTML=icon('hide')+'가리기'
      current.timer=setTimeout(mask,10000)
    } catch {
      if(current!==selection)return
      mask()
      status.textContent='번호를 불러오지 못했어. 다시 눌러 줘.'
    }
  }
  panel.onfocusin=e=>{if(selection&&e.target!==selection.button)mask()}
  panel.addEventListener('close',mask)
  panel.addEventListener('cancel',mask)
  panel.addEventListener('mask',mask)
  panel.querySelector('[data-act=cancel]').autofocus=true
  return panel
}

function maskCards() {
  document.querySelector('#ticket-cards')?.dispatchEvent(new Event('mask'))
}
window.addEventListener('blur',maskCards)
document.addEventListener('visibilitychange',maskCards)
window.addEventListener('pagehide',maskCards)
