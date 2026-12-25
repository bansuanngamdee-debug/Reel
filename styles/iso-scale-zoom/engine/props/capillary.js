// capillary.js - translucent glass-like vessel tubes (fresnel edge darkening, dark rim line) + a funnel from a wide vessel.
import * as THREE from 'three';
export function glass(geo, c = '#F28C8C', e = '#5A1620') {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(c) }, e: { value: new THREE.Color(e) } },
    vertexShader: `varying vec3 vn; varying vec3 vv; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vn=normalize(normalMatrix*normal); vv=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 c; uniform vec3 e; varying vec3 vn; varying vec3 vv; void main(){ float f=1.-abs(dot(normalize(vn),vv)); vec3 col=mix(c, c*0.75, smoothstep(.4,.8,f)); float a=0.2+0.35*smoothstep(.5,.8,f); if(f>0.82){col=e;a=1.;} gl_FragColor=vec4(col,a); }` }));
  m.renderOrder = 5; return m;
}
export const glassTube = (curve, r, seg = 300, o) => glass(new THREE.TubeGeometry(curve, seg, r, 24, false), o?.c, o?.e);
