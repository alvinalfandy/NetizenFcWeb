// Lapangan: satu bidang, semua garis dan lapisan data digambar di shader.
import { DataTexture, LinearFilter, Mesh, NoColorSpace, PlaneGeometry, RedFormat, ShaderMaterial, UnsignedByteType, Vector2, Vector3, Vector4, type Texture } from 'three';
import type { Light } from './players';

export const HEAT_W = 105, HEAT_H = 68;
const FIELD = /* glsl */ `
float box(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
// Jarak ke garis lapangan terdekat, dalam meter.
float marks(vec2 p, out float dots){
  vec2 q=abs(p); float d=abs(box(p,vec2(52.5,34.)));
  d=min(d,max(q.x,q.y-34.)); d=min(d,abs(length(p)-9.15));
  d=min(d,abs(box(q-vec2(44.25,0.),vec2(8.25,20.16)))); d=min(d,abs(box(q-vec2(49.75,0.),vec2(2.75,9.16))));
  float arc=abs(length(q-vec2(41.5,0.))-9.15); d=min(d,q.x<36.?arc:9.);
  float c=abs(length(q-vec2(52.5,34.))-1.); d=min(d,q.x<52.5&&q.y<34.?c:9.);
  dots=min(length(p),length(q-vec2(41.5,0.)))-.16; return d;
}`;

export class Pitch {
  mesh: Mesh; uniforms; heat: DataTexture; heatData = new Uint8Array(HEAT_W * HEAT_H);
  constructor(light: Light, time: { value: number }, noise: Texture) {
    this.heat = new DataTexture(this.heatData, HEAT_W, HEAT_H, RedFormat, UnsignedByteType); this.heat.minFilter = this.heat.magFilter = LinearFilter; this.heat.colorSpace = NoColorSpace;
    this.uniforms = {
      ...light, uTime: time, uNoise: { value: noise }, uHeat: { value: this.heat }, uHeatOn: { value: 0 }, uA: { value: new Vector3() }, uB: { value: new Vector3() }, uLine: { value: new Vector3() }, uOut: { value: new Vector3() },
      uTex: { value: 1 }, uVig: { value: 1 }, uFog: { value: 1 }, uEye: { value: new Vector2() }, uLook: { value: 0 }, uView: { value: 0 }, uReach: { value: 90 }, uSeen: { value: new Vector3(0.09, 0.55, 0.3) }, uHalf: { value: new Vector4(0, 0, 0, 0) }, uSheet: { value: 0 },
    };
    const g = new PlaneGeometry(240, 190); g.rotateX(-Math.PI / 2);
    this.mesh = new Mesh(g, new ShaderMaterial({
      glslVersion: '300 es', uniforms: this.uniforms,
      vertexShader: `out vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: /* glsl */ `precision highp float; in vec3 vW; out vec4 frag;
uniform sampler2D uNoise,uHeat; uniform float uHeatOn,uTex,uVig,uFog,uTime,uLook,uView,uReach,uSheet; uniform vec3 uA,uB,uLine,uOut,uSky,uSeen; uniform vec2 uEye;
${FIELD}
vec3 ramp(float t){ return mix(mix(vec3(.05,.16,.42),vec3(.0,.62,.86),smoothstep(0.,.35,t)),mix(vec3(.98,.86,.28),vec3(1.,.36,.12),smoothstep(.62,1.,t)),smoothstep(.3,.7,t)); }
void main(){
  vec2 p=vW.xz; float fw=length(fwidth(p))*.62; float dist=length(vW-cameraPosition);
  float in_=1.-smoothstep(-.02,.02+fw,box(p,vec2(54.6,36.2)));
  float s=p.x/5.25; float f=fract(s); float w=clamp(fw/5.25*1.5,.004,.5); float band=mod(floor(s),2.); float e=smoothstep(0.,w,f)*(1.-smoothstep(1.-w,1.,f)); band=mix(.5,band,e);
  vec3 c=mix(uOut,mix(uA,uB,band),in_);
  vec4 n1=texture(uNoise,p*.021), n2=texture(uNoise,p*.31), n3=texture(uNoise,p*1.9);
  float near=1.-smoothstep(6.,26.,dist);
  c*=1.+uTex*((n1.r-.5)*.34+(n2.g-.5)*.26+(n3.g-.5)*near*.5);
  float r=length(p/vec2(66.,50.)); c*=mix(1.,mix(1.12,.5,smoothstep(.2,1.35,r)),uVig);
  float dots; float d=marks(p,dots); float hw=max(.062,fw*.55); float ln=(1.-smoothstep(hw-fw*.5,hw+fw*.6,d))*mix(1.,.6,smoothstep(.1,.5,fw)); ln=max(ln,1.-smoothstep(0.,fw+.02,dots));
  ln*=1.-uTex*.22*n3.g*near;
  if(uHeatOn>.001){ float h=texture(uHeat,vec2(p.x/105.+.5,-p.y/68.+.5)).r; float k=smoothstep(.03,.22,h)*step(abs(p.x),52.5)*step(abs(p.y),34.); float iso=abs(fract(h*8.)-.5); c=mix(c,ramp(h)*(1.-.18*smoothstep(.42,.5,iso)),k*uHeatOn*.86); }
  if(uView>.001){
    vec2 q=p-uEye; float l=length(q); float a=abs(atan(-q.y,q.x)-uLook); a=min(a,6.2831853-a);
    float ang=smoothstep(2.0944+.6/max(l,.6)*.05,2.0944-.012,a); float in2=max(ang,1.-smoothstep(3.9,4.05,l)); in2*=1.-smoothstep(uReach-2.,uReach,l);
    float edge=(1.-smoothstep(0.,max(.05,fw),abs(a-2.0944)*l))*step(4.,l)*step(l,uReach); edge=max(edge,(1.-smoothstep(0.,max(.05,fw),abs(l-4.)))*step(2.0944,a)); edge=max(edge,1.-smoothstep(0.,.35+fw,abs(l-uReach)));
    vec3 lit=mix(uSeen*.82,uSeen,band)*(1.+(n2.g-.5)*.3)*mix(1.25,.7,smoothstep(0.,48.,l));
    c=mix(c,lit,in2*uView*step(abs(p.x),54.)*step(abs(p.y),35.6)); c=mix(c,vec3(.5,1.,.75),edge*uView*.9);
  }
  c=mix(c,uLine,ln*step(abs(p.x),53.)*step(abs(p.y),34.5));
  c=mix(c,uSky,smoothstep(70.,150.,dist)*uFog*(1.-in_*.6));
  frag=vec4(c,1.);
}`,
    }));
    this.mesh.frustumCulled = false;
  }
}
export { FIELD };
