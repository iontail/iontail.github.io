const TAU = 2 * Math.PI;

async function load(file) {
  const image = new Image();
  image.src = new URL(file, import.meta.url);
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

function pool(c, x, y, w, h, tint) {
  c.save();
  c.translate(x,y);
  c.scale(w,h);
  const radial = c.createRadialGradient(0,0,0,0,0,1);
  radial.addColorStop(0,tint);
  radial.addColorStop(1,"transparent");
  c.fillStyle = radial;
  c.fillRect(-1,-1,2,2);
  c.restore();
}

// Light scattered by dust expands from a finite aperture.
function beam(tint, spread) {
  const canvas = document.createElement("canvas");
  canvas.width = 360;
  canvas.height = 360;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(360,360);
  for (let j=0;j<360;j++) {
    const y = j/360;
    for (let i=0;i<360;i++) {
      const x = (i/360-.5) / (.109 + spread*y);
      const value = Math.exp(-(x**4)) * (1-y)**2 / (1+2*y);
      image.data.set([...tint,Math.round(value*245)],(j*360+i)*4);
    }
  }
  ctx.putImageData(image,0,0);
  return canvas;
}

export async function createCellar() {
  const [archive,vanes,pendant] = await Promise.all([
    load("sublevel.webp"), load("vanes.webp"), load("pendant.webp")
  ]);
  const canvas = document.createElement("canvas");
  canvas.className = "cellar";
  canvas.setAttribute("aria-hidden","true");
  const c = canvas.getContext("2d",{alpha:false});
  const cone = beam([235,165,91],.49);
  const rays = beam([128,182,195],.34);
  const specks = Array.from({length:180},(_,i) => ({
    x: (i*.61803)%1, y: (i*.75488)%1, depth: (i*.45662)%1
  }));
  let w,h,desk,wall,fan,shade;

  function resize(width,height,button) {
    const res = Math.min(devicePixelRatio, 1580/Math.max(width,height));
    w = canvas.width = Math.round(width*res);
    h = canvas.height = Math.round(height*res);
    const portrait = width<=height;
    const tableTop = Math.min(height*.804, button.offsetTop + button.offsetWidth/8*2.87);
    desk = Math.round(tableTop*res);
    const sh = h * (portrait ? 1.17 : 1.068);
    const sw = Math.max(w*1.032,sh*1672/941);
    const left = Math.min(-.012*w, (portrait ? .122 : .173)*w - sw*313/1672);
    const top = Math.min(-.015*h, desk-sh*700/941);
    wall = [left,top,sw,sh];
    fan = [left+313*sw/1672,top+134*sh/941,67*sw/1672,67*sh/941];
    shade = portrait ? [w*.547,h*.067,Math.min(.125*h,.306*w)] :
      [w*.352,h*.171,Math.min(.211*h,.139*w)];
  }

  function drawFan(time) {
    const [x,y,rx,ry] = fan;
    const spin = time*.886 + Math.sin(time*.84)*.067;
    c.save();
    c.translate(x,y);
    c.scale(rx/67,ry/67);
    c.beginPath();
    c.arc(0,0,67,0,TAU);
    c.clip();
    // The rotor turns behind the fixed painted slats.
    c.beginPath();
    for (let i=-3;i<5;i++) c.rect(-68,i*16-1,136,9);
    c.clip();
    c.rotate(spin);
    c.globalCompositeOperation="multiply";
    c.globalAlpha=.94;
    if (vanes) c.drawImage(vanes,-67,-67,134,134);
    c.restore();
    c.save();
    c.globalCompositeOperation="lighter";
    pool(c,x,y,rx*2.38,ry*2.17,"#399e9756");
    c.translate(x,y);
    c.rotate(-.923);
    for(let i=0;i<3;i++) {
      c.globalAlpha = .087+.082*Math.sin(spin*5+i*2.09);
      c.drawImage(rays,-ry*(3.66+i*.54),-ry*.21,ry*8.4,ry*8.12);
    }
    c.restore();
  }

  function drawLamp(time,swing,light) {
    const [x,y,size] = shade;
    const arm = y+.155*h;
    const angle = -.116*swing;
    const lightX = x-Math.sin(angle)*arm;
    const deskX = lightX-Math.sin(angle)*(desk-y)*1.69;
    c.save();
    c.globalCompositeOperation="lighter";
    c.globalAlpha=light;
    pool(c,deskX,desk+(h-desk)*.41,h*.397,(h-desk)*.54,"#b8753638");
    c.restore();
    c.save();
    c.translate(x,y-arm);
    c.rotate(angle);
    c.fillStyle = "#100d08";
    c.fillRect(-size*.018,0,size*.036,arm-size*.761);
    c.fillStyle = "#c18d525c";
    c.fillRect(-size*.015,0,size*.006,arm-size*.788);
    c.translate(0,arm);
    c.save();
    c.globalCompositeOperation="lighter";
    c.globalAlpha = .194*light;
    c.drawImage(cone,-size*1.55,0,size*3.1,desk-y);
    c.restore();
    c.globalAlpha = .996;
    if (pendant) c.drawImage(pendant,-size*.5,-size*.805,size,size);
    c.globalCompositeOperation="lighter";
    c.globalAlpha=light*.59;
    pool(c,0,0,size*.915,size*.826,"#c5753577");
    pool(c,0,.016*size,size*.55,size*.217,"#ffad5299");
    c.restore();

    // Most motes are only visible while crossing one of the two beams.
    c.fillStyle="#ffe8b3";
    for (const s of specks) {
      const py = (s.y+time*(.011+.012*s.depth))%1;
      const px = (s.x+.021*Math.sin(time*.61+s.y*21)+time*.009)%1;
      const y1 = py*desk, x1=px*w;
      const beamX = lightX + (deskX-lightX)*py;
      const near = Math.max(0,1-Math.abs(x1-beamX)/(.12*h+y1*.53));
      const far = Math.max(0,1-Math.abs(x1-fan[0]-y1*.69)/(.32*h));
      c.globalAlpha = (.044+near*.62*light+far*.29)*s.depth;
      c.beginPath();
      c.arc(x1,y1,h*(.00044+.00142*s.depth*s.depth),0,TAU);
      c.fill();
    }
    c.globalAlpha=1;
  }

  function draw(time,x,y,push) {
    const swing = .86*Math.sin(time*1.663+.44)+.14*Math.sin(time*2.13);
    const light = .96+.023*Math.sin(time*4.45)+.013*Math.sin(time*22);
    c.fillStyle="#0b1516";
    c.fillRect(0,0,w,h);
    c.save();
    c.translate(-x*h*.01,-y*h*.0075);
    c.translate(w*.55,h*.64);
    c.scale(1+.068*push,1+.068*push);
    c.translate(-w*.55,-h*.64);
    if (archive) {
      c.drawImage(archive,...wall);
      drawFan(time);
      c.save();
      c.globalCompositeOperation="overlay";
      pool(c,w*(.24+swing*.12),desk*.66,h*.46,h*.66,"#efb762ba");
      c.restore();
    }
    c.fillStyle = "#030a0b63";
    c.fillRect(...wall);
    c.restore();
    drawLamp(time,swing,light);
    return swing;
  }
  return {canvas,resize,draw};
}

// Keep the room alive with the still receiver on devices without WebGL.
export async function showPosterRoom(entrance, reduced) {
  const room = await createCellar();
  const button = entrance.querySelector(".enter-room");
  entrance.append(room.canvas);
  let frame, last = 0;
  function tick(now) {
    if (now-last > 40) {
      room.draw(now/1000,0,0,0);
      last = now;
    }
    if (!reduced.matches) frame = requestAnimationFrame(tick);
  }
  function resize() {
    cancelAnimationFrame(frame);
    const w = entrance.clientWidth, h = entrance.clientHeight;
    if (!w || !h) return;
    room.resize(w,h,button);
    room.draw(0,0,0,0);
    if (!reduced.matches) frame = requestAnimationFrame(tick);
  }
  new ResizeObserver(resize).observe(entrance);
  reduced.addEventListener("change",resize);
}
