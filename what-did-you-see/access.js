function decode(value) {
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(value)
  const text=atob(value), bytes=new Uint8Array(text.length)
  for(let i=0;i<text.length;i++)bytes[i]=text.charCodeAt(i)
  return bytes
}

export async function openAnswers(url,password) {
  const response=await fetch(url,{cache:'no-store'})
  if (!response.ok) throw Error('answers')
  const {format,rounds,salt,iv,data}=await response.json()
  if (format!=='film-v1'||rounds!==600000) throw Error('format')
  const crypto=window.crypto.subtle
  const bytes=new TextEncoder().encode(password.normalize('NFC'))
  const material=await crypto.importKey('raw',bytes,'PBKDF2',false,['deriveKey'])
  const key=await crypto.deriveKey(
    {name:'PBKDF2',hash:'SHA-256',salt:decode(salt),iterations:rounds},
    material,{name:'AES-GCM',length:256},false,['decrypt'])
  const clear=await crypto.decrypt({name:'AES-GCM',iv:decode(iv)},key,decode(data))
  const {answers,posterKey}=JSON.parse(new TextDecoder().decode(clear))
  const posterCipher=await crypto.importKey('raw',decode(posterKey),'AES-GCM',false,['decrypt'])
  return {answers,posters:posterStore(new URL('posters/',response.url),posterCipher)}
}

function posterStore(folder,key) {
  const cache=new Map()
  const abort=new AbortController()
  async function fetchPoster(id) {
    const response=await fetch(new URL(id+'.json',folder),{signal:abort.signal})
    if(!response.ok)throw Error('poster')
    const {iv,data,type}=await response.json()
    const params={name:'AES-GCM',iv:decode(iv),additionalData:new TextEncoder().encode(id)}
    const bytes=await crypto.subtle.decrypt(params,key,decode(data))
    if(abort.signal.aborted)return
    return URL.createObjectURL(new Blob([bytes],{type}))
  }
  return {
    load(id) {
      if(!cache.has(id))cache.set(id,fetchPoster(id).catch(()=>{cache.delete(id)}))
      return cache.get(id)
    },
    close() {
      abort.abort()
      for(const result of cache.values())result.then(src=>{if(src)URL.revokeObjectURL(src)})
      cache.clear()
    }
  }
}

export async function verifyTicket(shape,pin) {
  const response=await fetch('./movie-kit/ticket-locks.json',{cache:'no-store'})
  if(!response.ok)throw Error('tickets')
  const tickets=await response.json()
  const {salt,check}=tickets[shape]
  const bytes=new TextEncoder().encode(pin)
  const iterations=600000
  let result
  if(crypto.subtle) {
    const key=await crypto.subtle.importKey('raw',bytes,'PBKDF2',false,['deriveBits'])
    const params={name:'PBKDF2',hash:'SHA-256',salt:decode(salt),iterations}
    result=new Uint8Array(await crypto.subtle.deriveBits(params,key,256))
  } else {
    // Classroom phones can reach the local server over HTTP without Web Crypto.
    const {derive}=await import('./lib/pbkdf2.js')
    result=await derive(bytes,decode(salt),iterations)
  }
  return btoa(String.fromCharCode(...result))===check
}
