import * as T from './lib/three.js'
import {glass} from './display.js'

// Begin in the projected coordinates of the glass and finish in screen pixels.
export function makeField(display,camera,renderer) {
  const layer=new T.Scene()
  const uniforms={
    picture:display.uniforms.picture,seconds:{value:0},
    size:{value:new T.Vector2()},center:{value:new T.Vector2()},
    axisX:{value:new T.Vector2()},axisY:{value:new T.Vector2()}
  }
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,transparent:true,
    vertexShader:`varying vec2 screen;
      void main(){
        screen=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`varying vec2 screen;
      uniform vec2 size,center,axisX,axisY;
      uniform float seconds;
      uniform sampler2D picture;
      float grain(vec2 n) {
        vec3 v=fract(n.xyy*vec3(.0823,.1137,.0779));
        v+=dot(v,v.zxy+13.31);
        return fract((v.y+v.z)*v.x);
      }
      void main() {
        vec2 pos=(screen-.5)*size;
        float t=seconds;
        float settle=smoothstep(.58,1.09,t);
        float pitch=min(size.x/111.,size.y/94.);
        mat2 basis=mat2(axisX/48.,axisY/24.);
        vec2 original=inverse(basis)*(pos-center);
        vec2 grid=mix(original,pos/pitch,settle);
        vec2 address=floor(grid);
        vec2 point=address+.5;
        float jitter=grain(address);
        float r=length(grid-point);
        float aa=clamp(.57*fwidth(grid.x),.026,.29);
        float bulb=1.-smoothstep(.405-aa,.405+aa,r);
        float halo=exp(-4.8*r*r);
        vec2 edge=abs(original)-vec2(43.,19.);
        float d=length(max(edge,0.))+min(max(edge.x,edge.y),0.)-4.7;
        float sweep=smoothstep(.62,1.105,t);
        float wave=d-sweep*sweep*170.+1.65*(jitter-.5);
        float opacity=smoothstep(.53,.695,t)*(1.-smoothstep(-.36,.5,wave));
        if(opacity<.001) discard;
        vec3 blue=vec3(.143,.442,1.);
        vec3 mint=vec3(.272,1.,.82);
        vec3 gold=vec3(1.,.77,.15);
        vec3 ivory=vec3(1.,.945,.708);
        float vignette=1.-.56*dot(pos/size,pos/size);
        vec3 unlit=vec3(.06,.093,.159)*(.7+.5*jitter);
        vec3 color=(vec3(.017,.033,.082)+unlit*bulb)*vignette;
        float edgeLight=1.-smoothstep(0.,3.6,abs(wave+1.));
        float wake=1.-smoothstep(0.,6.,abs(wave+5.));
        float echo=1.-smoothstep(0.,4.,abs(wave+12.));
        float flare=smoothstep(.545,.73,t);
        vec3 front=mix(blue,mint,wake)*(.78*wake+.34*echo)+ivory*edgeLight;
        color+=front*(bulb+.34*halo+.052)*(.55+.54*jitter)*flare;
        vec2 uv=point/vec2(96.,48.)+.5;
        if(uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.){
          vec3 ink=texture2D(picture,uv).rgb;
          float gleam=1.-smoothstep(0.,7.,abs(point.x-((t-1.47)*224.)));
          color+=ink*(bulb+.28*halo+.063)*(1.+gleam*.33);
        }
        float open=smoothstep(1.985,2.55,t);
        vec2 q=abs(point*pitch/size)*2.;
        float iris=mix(length(q)*.7071,max(q.x,q.y),.54);
        float border=(iris-1.32*open+.13)*min(size.x,size.y)/pitch+jitter*2.-1.;
        float pass=smoothstep(1.98,2.14,t);
        float rim=1.-smoothstep(.2,4.,abs(border-2.));
        color+=mix(gold,ivory,rim*.65)*rim*(bulb+.28*halo+.048)*pass*(.6+.45*jitter);
        color+=blue*pass*(1.-smoothstep(.0,4.,abs(border-7.)))*bulb*.45;
        gl_FragColor=vec4(color,opacity*smoothstep(-.85,.68,border));
      }`
  })
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),material)
  screen.frustumCulled=false
  layer.add(screen)
  renderer.compile(layer,camera)
  return (time,point,w,h)=>{
    const {size,center,axisX,axisY}=uniforms
    uniforms.seconds.value=time/1000
    size.value.set(w,h)
    const [x,y]=point(0,glass.y,glass.z+.088)
    const [right,ry]=point(glass.w/2,glass.y,glass.z)
    const [up,uy]=point(0,glass.y+glass.h/2,glass.z)
    center.value.set(x-w/2,h/2-y)
    axisX.value.set(right-x,y-ry)
    axisY.value.set(up-x,y-uy)
    renderer.autoClear=time>=1100
    renderer.render(layer,camera)
    renderer.autoClear=true
  }
}
