import {ticketInfo,badgeIcon} from './arcade.js'
import {icon} from './pixels.js'
import {verifyTicket} from './access.js'

export function pinField(id,error) {
  return `<div class="pin">
    <input id="${id}" type="password" inputmode="numeric" enterkeyhint="go" minlength="4" maxlength="4" pattern="[0-9]{4}" required autocomplete="off" spellcheck="false" aria-describedby="${error}">
    <i aria-hidden="true"></i><i aria-hidden="true"></i><i aria-hidden="true"></i><i aria-hidden="true"></i>
  </div>`
}

export function updatePin(input) {
  input.value=input.value.replace(/\D/g,'').slice(0,4)
  input.removeAttribute('aria-invalid')
  input.form.querySelector('[role=alert]').textContent=''
  input.parentElement.querySelectorAll('i').forEach((cell,i)=>cell.classList.toggle('set',i<input.value.length))
}

export function requestTicket(screen,index,next=false) {
  const ticket=ticketInfo(index)
  const panel=document.createElement('dialog')
  panel.id='ticket-lock'
  panel.setAttribute('aria-labelledby','ticket-title')
  panel.style.cssText=ticket.style
  panel.innerHTML=`<form autocomplete="off" novalidate>
    <div class="ticket-print">
      <h2 id="ticket-title">${ticket.sign} ${ticket.name}</h2>
      <span>${badgeIcon('lock')}</span>
    </div>
    ${next?'<strong>다음 문제로 넘어가기</strong>':''}
    <label for="ticket-password">비밀번호 숫자 4자리</label>
    ${pinField('ticket-password','ticket-error')}
    <div id="ticket-error" role="alert"></div>
    <div class="ticket-actions">
      <button type="button" class="btn minor">돌아가기</button>
      <button type="submit" class="btn gold">${next?'다음 문제':'입장하기'} ${icon('next')}</button>
    </div>
  </form>`
  const form=panel.querySelector('form')
  const input=form.querySelector('input')
  const submit=form.querySelector('[type=submit]')
  const message=form.querySelector('[role=alert]')
  const label=submit.innerHTML
  let admitted=false
  function fail(text) {
    input.readOnly=submit.disabled=false
    submit.innerHTML=label
    input.setAttribute('aria-invalid','true')
    message.textContent=text
    input.focus({preventScroll:true})
  }
  form.onsubmit=async event=>{
    event.preventDefault()
    if(submit.disabled)return
    const pin=input.value
    if(!/^\d{4}$/.test(pin))return fail('숫자 4자리를 입력해 줘.')
    input.value=''
    updatePin(input)
    input.readOnly=submit.disabled=true
    submit.innerHTML='<i class="busy-pixels"></i>확인 중'
    try {
      const ok=await verifyTicket(ticket.shape,pin)
      if(!panel.open)return
      if(!ok)return fail('비밀번호가 맞지 않아. 다시 입력해 줘.')
      admitted=true
      panel.close()
    } catch {
      if(panel.open)fail('연결을 확인하고 다시 시도해 줘.')
    }
  }
  form.querySelector('[type=button]').onclick=()=>panel.close()
  // Keep the input and both actions above the phone keyboard.
  const viewport=window.visualViewport
  function fit() {
    const h=viewport?.height??innerHeight
    const top=viewport?.offsetTop??0
    panel.style.top=top+'px'
    panel.style.bottom=Math.max(0,innerHeight-h-top)+'px'
    panel.style.maxHeight=Math.max(96,h-24)+'px'
    panel.classList.toggle('compact',h<545)
    panel.classList.toggle('short',h<302)
    panel.classList.toggle('wide',h<286&&innerWidth>=490)
  }
  input.autofocus=true
  screen.append(panel)
  fit()
  viewport?.addEventListener('resize',fit)
  viewport?.addEventListener('scroll',fit)
  panel.showModal()
  return new Promise(resolve=>{
    panel.onclose=()=>{
      viewport?.removeEventListener('resize',fit)
      viewport?.removeEventListener('scroll',fit)
      panel.remove()
      resolve(admitted)
    }
  })
}
