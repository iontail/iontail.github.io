export const colors = ['#ff704b','#5cebc1','#ffcf39','#86baff','#ff97bc','#f5f1dd']
const shades = ['#d93b2e','#16ae97','#f08a22','#476be2','#d35483','#a6afc5']
const shapes = [
  [
    '  ##        ##  ',
    '  ###      ###  ',
    '  #++######++#  ',
    ' ############## ',
    ' ############## ',
    '################',
    '################',
    '################',
    '################',
    '##++########++##',
    ' ########w##### ',
    '  ############  ',
    '   ssssssssss   ',
    '   ###    ###   ',
  ],[
    '   ###    ###   ',
    '  ###### ###### ',
    ' #########s#### ',
    ' ############## ',
    '################',
    '################',
    '################',
    '################',
    '################',
    '##++########++##',
    ' ####s####s#### ',
    '  ####ssss####  ',
    '   ssssssssss   ',
    '  ####    ####  ',
  ],[
    '     ##  ##     ',
    '      ####      ',
    '    ########    ',
    '   ##########   ',
    '  ############  ',
    ' ############## ',
    ' ############## ',
    ' ############## ',
    ' ############## ',
    '#####ssssss#####',
    '#####wsssw######',
    '  ############  ',
    '   ##########   ',
    '    ss    ss    ',
  ],[
    '   ##      ##   ',
    '  ####    ####  ',
    '  ####    ####  ',
    '  ############  ',
    ' ############## ',
    ' ############## ',
    '################',
    '################',
    '################',
    '##++########++##',
    ' ######ww###### ',
    ' ######ww###### ',
    '  ssssssssssss  ',
    '   ###    ###   ',
  ]
]
const eyeArt = [
  [' ##  ',' ### ',' ### ',' ##  '],
  [' ##  ','#### ','#### ',' ##  '],
  ['    ',' ## ','####','#  #'],
  [' ###',' ###',' ###',' ###']
]
export const iconPaths = {
  pause:'M2 1H6V15H2ZM10 1H14V15H10Z',
  fit:'M1 5H5V1H7V7H1ZM9 1H11V5H15V7H9ZM1 9H7V15H5V11H1ZM9 9H15V11H11V15H9Z',
  play:'M3 1H5V2H7V3H9V4H11V5H13V6H15V10H13V11H11V12H9V13H7V14H5V15H3Z',
  next:'M1 6H9V2H11V4H13V6H15V10H13V12H11V14H9V10H1Z',
  back:'M15 6H7V2H5V4H3V6H1V10H3V12H5V14H7V10H15Z',
  star:'M7 0H9V3H10V5H16V7H14V9H12V11H13V15H11V14H9V13H7V14H5V15H3V11H4V9H2V7H0V5H6V3H7Z',
  spark:'M7 0H9V4H11V6H13V7H16V9H13V10H11V12H9V16H7V12H5V10H3V9H0V7H3V6H5V4H7Z',
  close:'M2 1H4V3H6V5H10V3H12V1H14V5H12V7H10V9H12V11H14V15H12V13H10V11H6V13H4V15H2V11H4V9H6V7H4V5H2Z',
  fullscreen:'M1 1H7V3H3V7H1ZM9 1H15V7H13V3H9ZM1 9H3V13H7V15H1ZM13 9H15V15H9V13H13Z',
  sound:'M0 6H3V4H5V2H8V14H5V12H3V10H0ZM10 5H12V11H10ZM12 2H14V4H16V12H14V14H12V12H14V4H12Z',
  mute:'M0 6H3V4H5V2H8V14H5V12H3V10H0ZM10 5H12V7H14V5H16V7H14V9H16V11H14V9H12V11H10V9H12V7H10Z',
  hide:'M1 1H3V3H5V5H7V7H9V9H11V11H13V13H15V15H13V14H11V13H6V12H4V11H2V9H0V7H2V6H4V8H3V9H5V10H7V11H9V10H7V8H5V6H3V4H1ZM7 3H11V4H13V5H15V7H16V9H14V10H13V8H14V7H12V6H10V5H8V4H7Z',
  show:'M0 7H2V5H4V4H6V3H10V4H12V5H14V7H16V9H14V11H12V12H10V13H6V12H4V11H2V9H0ZM2 7V9H4V10H6V11H10V10H12V9H14V7H12V6H10V5H6V6H4V7ZM6 6H10V10H6Z',
  check:'M0 7H3V9H5V11H7V9H9V7H11V5H13V3H16V7H14V9H12V11H10V13H8V15H4V13H2V11H0Z',
  question:'M3 0H13V2H15V8H13V9H11V10H9V11H5V8H7V7H10V6H11V3H5V6H1V2H3ZM5 13H9V16H5Z',
  ticket:'M0 2H16V7H14V9H16V14H0V9H2V7H0ZM4 5V11H10V5ZM11 4V6H12V4ZM11 7V9H12V7ZM11 10V12H12V10Z',
  add:'M6 1H10V6H15V10H10V15H6V10H1V6H6Z',
  home:'M6 1H10V3H12V5H14V7H16V9H14V15H9V10H7V15H2V9H0V7H2V5H4V3H6Z',
  crown:'M0 3H2V5H4V7H6V4H7V1H9V4H10V7H12V5H14V3H16V11H0ZM1 12H15V15H1Z',
  gear:'M6 0H10V2H12V3H14V6H16V10H14V13H12V14H10V16H6V14H4V13H2V10H0V6H2V3H4V2H6ZM6 6V10H10V6Z',
  replay:'M2 1H4V4H6V2H12V4H14V6H16V12H14V14H12V16H5V14H3V12H7V13H11V12H13V7H11V5H7V7H9V9H2Z'
}
export function icon(name) {
  return `<svg class="icon i-${name}" aria-hidden="true" viewBox="0 0 16 16"><path fill="currentColor" fill-rule="evenodd" d="${iconPaths[name]}"/></svg>`
}

export function sprite(i, blink = false, look = 0, happy = false) {
  const cells = shapes[i % 4].map(row => row.split(''))
  const eyes = blink ? ['    ','    ','### ','    '] : happy || (i % 4 === 2) ? eyeArt[2] : eyeArt[i % 4]
  for (const [y,row] of eyes.entries()) {
    for (const [x,v] of [...row].entries()) {
      if (v === ' ') continue
      for (const offset of [3,9]) cells[y+5][offset+x+look] = 'e'
    }
  }
  return cells
}

export function paint(i, cell) {
  return ({'#':colors[i],s:shades[i],'+':'#ffa89a',e:'#111d38',w:'#fffbea'})[cell]
}

export function friend(i, extra = '') {
  const paths = {}
  sprite(i).forEach((row,y) => row.forEach((cell,x) => {
    const color = cell === 'e' ? colors[i] : paint(i,cell)
    if (!color) return
    paths[color] = (paths[color] || '') + `M${x} ${y}h1v1h-1Z`
    if (cell === 'e') paths.eye = (paths.eye || '') + `M${x} ${y}h1v1h-1Z`
  }))
  return `<svg class="friend f${i} ${extra}" style="--i:${i}" aria-hidden="true" viewBox="0 0 16 14" shape-rendering="crispEdges">${Object.entries(paths).map(([color,d])=>`<path ${color === 'eye' ? 'class="eyes" fill="#111d38"' : `fill="${color}"`} d="${d}"/>`).join('')}</svg>`
}
export const crew = (kind = '') => `<div class="crew ${kind}" aria-hidden="true">${[0,1,2,3].map(i=>`<span style="--i:${i}">${friend(i)}</span>`).join('')}</div>`
