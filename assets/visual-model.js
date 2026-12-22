/* Offline, hand-built anatomy in world coordinates. Each case uses the same
   perspective camera; cut surfaces and moving tracers rotate with the model. */
(() => {
  "use strict";

  const TAU = 2 * Math.PI;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const add = (a, b) => a.map((value, i) => value + b[i]);
  const sub = (a, b) => a.map((value, i) => value - b[i]);
  const scale = (v, k) => v.map(value => value * k);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
  const unit = v => scale(v, 1 / (Math.hypot(...v) || 1));
  const rgb = hex => [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16));
  const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const light = unit([-.36, .68, .76]);
  const shaded = (color, normal) => {
    const k = .82 + .21 * dot(normal, light);
    return 'rgb(' + color.map(v => Math.round(clamp(v * k + 8, 0, 255))).join(',') + ')';
  };

  function scene() {
    return { shapes: [], labels: [], flows: [] };
  }

  function face(model, pts, normal, color) {
    model.shapes.push({ pts, color: shaded(color, normal) });
  }

  // Sample rings perpendicular to the curve. All three models keep their
  // longitudinal cut facing the opening between transverse angles 0 and pi.
  function frame(curve, t) {
    const axis = unit(sub(curve(Math.min(1, t + .001)), curve(Math.max(0, t - .001))));
    const side = unit(cross([0, 0, 1], axis));
    return { center: curve(t), side, front: unit(cross(axis, side)) };
  }

  function radial(f, angle) {
    return add(scale(f.side, Math.cos(angle)), scale(f.front, Math.sin(angle)));
  }

  function ringPoint(f, angle, r) {
    return add(f.center, scale(radial(f, angle), r));
  }

  function shell(model, curve, config) {
    const { count = 24, sides = 24, start = 0, end = 1,
      lo = 0, hi = TAU, outer, inner, skin, lining, cut, bands } = config;
    const rings = [];
    for (let i = 0; i <= count; i++) {
      const t = mix(start, end, i / count), f = frame(curve, t);
      const ring = { outside: [], inside: [], normals: [] };
      for (let j = 0; j <= sides; j++) {
        const a = mix(lo, hi, j / sides);
        ring.normals.push(radial(f, a));
        ring.outside.push(ringPoint(f, a, outer(t, a)));
        if (inner) ring.inside.push(ringPoint(f, a, inner(t, a)));
      }
      rings.push(ring);
    }
    function cutFace(p1,p2,q1,q2,n) {
      if(!bands) {
        face(model,[p1,p2,q2,q1],n,cut);
        return;
      }
      let a=q1,b=q2;
      for(const [fraction,color] of bands) {
        const c=add(q1,scale(sub(p1,q1),fraction));
        const d=add(q2,scale(sub(p2,q2),fraction));
        face(model,[a,b,d,c],n,color);
        a=c;b=d;
      }
    }
    for (let i = 0; i < count; i++) {
      const a = rings[i], b = rings[i + 1];
      for (let j = 0; j < sides; j++) {
        const n = unit(add(a.normals[j], a.normals[j + 1]));
        face(model, [a.outside[j], a.outside[j+1], b.outside[j+1], b.outside[j]], n, skin);
        if (inner) face(model, [a.inside[j], a.inside[j+1], b.inside[j+1], b.inside[j]], scale(n,-1), lining);
      }
      if (inner && hi - lo < TAU - .001) {
        for (const j of [0, sides]) {
          const n = unit(cross(sub(b.outside[j],a.outside[j]),a.normals[j]));
          cutFace(a.outside[j],b.outside[j],a.inside[j],b.inside[j],scale(n,j === 0 ? -1 : 1));
        }
      }
    }
    if (inner) {
      for (const i of [0, count]) {
        const r = rings[i];
        const t = i ? end : start;
        const n = unit(sub(curve(clamp(t+.001,0,1)),curve(clamp(t-.001,0,1))));
        for (let j = 0; j < sides; j++) {
          cutFace(r.outside[j],r.outside[j+1],r.inside[j],r.inside[j+1],scale(n,i ? 1 : -1));
        }
      }
    }
  }

  function surface(model, point, colorAt, latitudes = 15, longitudes = 32) {
    const grid = Array.from({ length: latitudes + 1 }, (_, i) =>
      Array.from({ length: longitudes + 1 }, (_, j) => point(i / latitudes, j / longitudes)));
    for (let i = 0; i < latitudes; i++) {
      for (let j = 0; j < longitudes; j++) {
        const pts = [grid[i][j], grid[i][j+1], grid[i+1][j+1], grid[i+1][j]];
        const normal = unit(cross(sub(pts[2],pts[0]),sub(pts[1],pts[3])));
        face(model, pts, normal, colorAt((i+.5)/latitudes, (j+.5)/longitudes));
      }
    }
  }

  function ellipsoid(model, center, radii, color, irregular = 0) {
    surface(model, (v, u) => {
      const a = TAU * u, b = (v - .5) * Math.PI;
      const r = 1 + irregular * Math.sin(3*a + 2*b) * Math.cos(2*b);
      return add(center, [radii[0]*Math.cos(b)*Math.cos(a)*r, radii[1]*Math.sin(b)*r, radii[2]*Math.cos(b)*Math.sin(a)*r]);
    }, () => color, 10, 20);
  }

  function curveLine(model, curve, color, width, samples = 32) {
    for (let i = 0; i < samples; i++) {
      model.shapes.push({ pts: [curve(i/samples),curve((i+1)/samples)], color, width });
    }
  }

  function trace(model, position, count, style) {
    model.flows.push({ position, count, style });
  }

  function coronary(s) {
    const model = scene(), muscle = rgb('#c78077'), ischemic = rgb('#907789');
    // Rounded epicardial muscle specimen, with superficial muscle fibres
    // following its visible face and a perfusion change downstream.
    const musclePoint = (v,u) => {
      const a=TAU*u, b=(v-.5)*Math.PI, cb=Math.cos(b);
      const x=1.96*cb*Math.cos(a);
      return [x, -.50+.53*Math.sin(b)-.10*x*x/3.85, .86*cb*Math.sin(a)];
    };
    surface(model,musclePoint,(v,u) => {
      const x=musclePoint(v,u)[0];
      return blend(muscle,ischemic,s*clamp((x-.02)/.92,0,1));
    },20,42);
    for (let i=0; i<6; i++) {
      curveLine(model,t=>{
        const u=mix(.125,.407,t), v=.44+i*.048+.09*Math.sin(t*2.7+i*.24);
        return add(musclePoint(v,u),[0,.006,.012]);
      }, 'rgba(140,76,81,.35)', .007);
    }
    const artery = t => [mix(-1.62,1.60,t), .20+.11*Math.sin(t*Math.PI)-.11*t, .12+.18*Math.sin(t*4.5)];
    const radius = t => .34-.06*t+.014*Math.sin(t*4);
    const healthyRadius = t => radius(t)-.065;
    for (const t of [.22,.74]) {
      const o=ringPoint(frame(artery,t),2.64,radius(t)-.04);
      shell(model,k=>[o[0]+k*.49, o[1]-.32*k-.16*k*k, o[2]+.28*Math.sin(1.8*k)],{
        count:12,sides:10,outer:k=>.102-.075*k,skin:rgb('#cb796b')});
    }
    shell(model,artery,{count:38,sides:23,lo:2.66,hi:TAU-.27,outer:radius,inner:healthyRadius,
      skin:rgb('#d97865'),lining:rgb('#ae686c'),cut:rgb('#f4b79a'),
      bands:[[.24,rgb('#f5c7a8')],[.78,rgb('#dd8d78')],[1,rgb('#efb698')]]});
    const lesionT=.49, lesionCenter=artery(lesionT);
    if(s>.005) {
      // Acute thrombus adheres to the far wall and projects into the lumen.
      const center=add(lesionCenter,[0,-.13*(1-s*.68),-.15*(1-s*.72)]);
      ellipsoid(model,center,[.06+.39*s,.028+.219*s,.036+.215*s],rgb('#913c55'),.09);
    }
    trace(model,(i,time)=>{
      const t=(i/15+time*(.16-.095*s))%1;
      if(t>lesionT && ((i*7)%15+.5)/15>1-.96*s) return null;
      const f=frame(artery,t), lane=((i*11)%7)/7-.5;
      const skirt=Math.exp(-Math.pow((t-lesionT)/.095,2))*s;
      return {point:add(f.center,add(scale(f.side,lane*.19+skirt*.16),scale(f.front,.095+skirt*.08))),
        r:.046, angle:-.14+lane, elongation:1.5};
    },15,'blood');
    model.labels=[
      ['Coronary artery',ringPoint(frame(artery,.17),2.67,radius(.17)),'#c46154','top'],
      [s>.005?'Thrombus':'Open lumen',artery(lesionT),s>.005?'#913c55':'#b07169','top'],
      ['Distal myocardium',musclePoint(.44,.12),'#a7666d','bottom']
    ];
    return model;
  }

  function bezier(a,b,c,d) {
    return t => {
      const u=1-t;
      return a.map((v,i)=>u*u*u*v+3*u*u*t*b[i]+3*u*t*t*c[i]+t*t*t*d[i]);
    };
  }

  function embolism(s) {
    const model=scene();
    for (const side of [-1,1]) {
      const lungPoint=(v,u)=>{
        const a=TAU*u, b=(v-.5)*Math.PI;
        const envelope=Math.pow(Math.max(0, Math.cos(b)),.62)*mix(1.12,.66,v);
        const center=mix(1.06,.79,v);
        const medial = Math.max(0,-side*Math.cos(a));
        const hilumIndent = (.16+(side===1?.19:0))*Math.exp(-Math.pow((v-.44)/.21,2))*medial;
        const x=side*center + envelope*.88*Math.cos(a) + side*hilumIndent;
        return [x,1.44*Math.sin(b)-.04, -.33+envelope*.55*Math.sin(a)];
      };
      surface(model,lungPoint,()=>rgb('#e0b2a9'),22,39);
      curveLine(model,t=>add(lungPoint(.29+.34*t,side>0?.36-.31*t:.14+.31*t),[0,0,.009]),'#c19b92',.014);
    }
    const trunk=bezier([-.28,-1.17,.57],[-.37,-.55,.84],[-.14,.02,.83],[.06,.34,.56]);
    const left=bezier(trunk(1),[-.26,.42,.52],[-.53,.43,.46],[-.79,.36,.39]);
    const right=bezier(trunk(1),[.30,.56,.40],[.53,.52,.44],[.76,.40,.39]);
    const leftLower=bezier(left(1),[-.92,.15,.44],[-1.12,-.27,.44],[-1.44,-.73,.32]);
    const rightLower=bezier(right(1),[.95,.19,.49],[1.08,-.29,.46],[1.43,-.73,.32]);
    const leftUpper=bezier(left(1),[-.90,.58,.34],[-1.15,.71,.27],[-1.38,.83,.18]);
    const rightUpper=bezier(right(1),[.86,.55,.38],[1.08,.76,.28],[1.32,.87,.16]);
    const base=rgb('#5799ad'), lining=rgb('#397589'), cut=rgb('#b1d9d7');
    function vessel(curve,r1,r2) {
      const radius=t=>mix(r1,r2,t);
      shell(model,curve,{count:16,sides:16,lo:2.77,hi:TAU+.32,outer:radius,
        inner:t=>radius(t)*.76,skin:base,lining,cut});
    }
    vessel(trunk,.295,.255);
    vessel(left,.21,.145); vessel(right,.21,.15);
    vessel(leftLower,.135,.068); vessel(rightLower,.145,.070);
    vessel(leftUpper,.11,.050); vessel(rightUpper,.11,.050);
    for(const [curve,side] of [[leftLower,-1],[rightLower,1],[leftUpper,-1],[rightUpper,1]]) {
      const o=curve(.57), lower=curve===leftLower || curve===rightLower;
      vessel(bezier(o,add(o,[side*.11,.005,0]),add(o,[side*.24,-.13,-.03]),add(o,[side*.33,lower?-.24:.10,-.07])),.071,.026);
    }
    const lesionT=.34, lesionPoint=rightLower(lesionT);
    if(s>.005) {
      ellipsoid(model,add(lesionPoint,[0,0,.020]),[.027+.103*s,.04+.154*s,.026+.095*s],rgb('#913c55'),.11);
    }
    function flow(curve,n,rate,size,affected=false) {
      trace(model,(i,time)=>{
        const t=(i/n+rate*time)%1;
        if(affected && t>lesionT && ((i*3)%n+.5)/n>1-.98*s) return null;
        return {point:add(curve(t),[.009*Math.sin(i*21),0,.032]),r:size,elongation:1.12,angle:.12};
      },n,'perfusion');
    }
    flow(trunk,7,.23,.047);
    flow(left,4,.40,.034); flow(right,4,.40,.034);
    flow(leftLower,8,.25,.034); flow(rightLower,8,.25-.12*s,.034,true);
    flow(leftUpper,5,.34,.029); flow(rightUpper,5,.34,.029);
    model.labels=[
      ['Pulmonary trunk',trunk(.37),'#487f93','bottom'],
      [s>.005?'Embolus':'Patent branch',lesionPoint,s>.005?'#913c55':'#5799ad','top'],
      ['Distal branch',rightLower(.92),'#5799ad','bottom']
    ];
    return model;
  }

  function airway(s) {
    const model=scene(), curve=t=>[mix(-1.36,1.33,t),.085*Math.cos(t*Math.PI)-.03,.90*(t-.5)];
    const outside=t=>.75-.09*s+.025*Math.cos(t*TAU);
    const inside=(t,a)=>.57-.30*s+.018*Math.cos(2*TAU*t)-(.015+.037*s)*Math.cos(8*a+1.5*t);
    const skin=rgb('#e6ad87'),lining=rgb('#b17d6d'),cut=rgb('#f1bc96');
    const bands=[[.18,rgb('#eebda3')],[.62,rgb('#e6ad87')],[.80,rgb('#b6745b')],[1,cut]];
    // The near collar is intact, preserving a transverse view of the lumen.
    shell(model,curve,{count:23,sides:42,start:0,end:.80,lo:2.28,hi:TAU-.18,
      outer:outside,inner:inside,skin,lining,cut,bands});
    shell(model,curve,{count:8,sides:58,start:.80,end:1,outer:outside,inner:inside,skin,lining,cut,bands});
    for(let band=0;band<6;band++) {
      const t=.05+.155*band, half=.027;
      const whole=t-half>.80;
      shell(model,curve,{count:3,sides:31,start:t-half,end:t+half,
        lo:whole?0:2.28,hi:whole?TAU:TAU-.18,
        outer:(k,a)=>outside(k)+.012+.026*Math.sin(Math.PI*clamp((k-t+half)/(2*half),0,1)),
        skin:rgb('#ae644f')});
    }
    for(let i=0;i<11;i++) {
      const a=mix(2.34,TAU-.25,i/10);
      curveLine(model,t=>ringPoint(frame(curve,t),a,inside(t,a)-.006),'rgba(157,97,82,.40)',.012);
    }
    // Tidal movement reverses smoothly with each half cycle. The smaller
    // excursion and fewer tracers convey restricted ventilation qualitatively.
    trace(model,(i,time)=>{
      if(((i*7)%18+.5)/18>1-.64*s) return null;
      const lane=((i*5)%17)/17, a=TAU*lane, amplitude=.23-.15*s;
      const t=(i/18+.5+amplitude*Math.sin(time*1.6))%1;
      const r=inside(t,a)*(.35+.25*((i*3)%7)/7);
      return {point:ringPoint(frame(curve,t),a,r),r:.043,angle:-.15,elongation:1.7};
    },18,'air');
    model.labels=[
      ['Smooth muscle',ringPoint(frame(curve,.36),2.30,outside(.36)+.02),'#ae644f','top'],
      ['Lumen',curve(1),'#558d94','top'],
      ['Airway wall',ringPoint(frame(curve,.97),2.65,outside(.97)-.045),'#c48163','bottom']
    ];
    return model;
  }

  // A cutaway shows particle movement across two compartments. Rates are
  // relative teaching cues; the slider does not represent an insulin dose.
  function insulinTransport(action, kind) {
    const model=scene();
    const hepatic=kind==="ketone", potassium=kind==="potassium";
    const cellColor=hepatic?"#ba8270":"#c28472", fluidColor="#94bfcc";
    const cellSide=hepatic?-1:1;
    for(const side of [-1,1]){
      const color=rgb(side===cellSide?cellColor:fluidColor);
      const x=side*1.45, z=-.14, back=-.42;
      face(model,[[0,-.59,z],[x,-.59,z],[x,.59,z],[0,.59,z]],[0,0,1],color);
      face(model,[[x,-.59,z],[x,.59,z],[x,.59,back],[x,-.59,back]],[side,0,0],color);
      face(model,[[0,-.59,z],[x,-.59,z],[x,-.59,back],[0,-.59,back]],[0,-1,0],color);
      face(model,[[0,.59,z],[x,.59,z],[x,.59,back],[0,.59,back]],[0,1,0],color);
    }
    curveLine(model,t=>[0,mix(-.59,.59,t),-.08],"#765149",.028,1);
    if(hepatic){
      // Ketones originate inside the hepatocyte before export to blood.
      ellipsoid(model,[-1.02,.02,-.05],[.32,.22,.13],rgb("#986348"));
      curveLine(model,t=>[mix(-1.23,-.83,t),.10*Math.sin(2*TAU*t),.086],"#edcca0",.018,24);
    }else{
      for(const y of [-.33,0,.33]){
        ellipsoid(model,[0,y,-.01],[.11,.095,.10],rgb(potassium?"#536783":"#376c65"));
      }
    }
    const activity=hepatic?1-action:action;
    const count=4+Math.round(activity*14);
    trace(model,(i,time)=>{
      const phase=(i/count+time*(.16+.20*activity))%1;
      const lane=(i%3-1)*.33;
      const start=hepatic?-1.02:-1.36;
      return {point:[mix(start,1.36,phase),hepatic?lane*phase:lane,.16],r:.047,angle:0,elongation:1};
    },count,kind);
    model.labels=[
      [hepatic?"Hepatocyte":"Extracellular fluid",[-1.18,.47,-.13],hepatic?cellColor:fluidColor,"top"],
      [hepatic?"Circulation":"Muscle cell",[1.18,.47,-.13],hepatic?fluidColor:cellColor,"top"],
      [hepatic?"Mitochondrion":potassium?"Na⁺/K⁺ pump":"GLUT4",hepatic?[-1.06,-.08,.07]:[0,-.33,.09],"#69574b","bottom"]
    ];
    return model;
  }

  // Cutaway through a ventricular myocyte membrane during recovery.
  function repolarization(key){
    const model=scene();
    for(const side of [-1,1]){
      for(let i=-14;i<=14;i++){
        const x=i*.12;
        if([-1,0,1].some(c=>Math.abs(c-x)<.26))continue;
        for(const z of [-.23,0,.23]){
          const y=side*.15;
          curveLine(model,t=>[x,y*t,z],"#bd936c",.043,1);
          surface(model,(v,u)=>[x+.061*Math.sin(v*Math.PI)*Math.cos(u*TAU),
            y+.063*Math.cos(v*Math.PI),z+.066*Math.sin(v*Math.PI)*Math.sin(u*TAU)],
            ()=>rgb("#d8b687"),5,8);
        }
      }
    }
    const reduced=["drug","stack","k","pause","two"].includes(key)?-1:key==="one"?0:null;
    for(const x of [-1,0,1]){
      const sodium=x===1,blocked=x===reduced,late=key==="three"&&sodium;
      const color=blocked?"#a64146":sodium?"#bf7538":"#406f86";
      for(const offset of [-1,1]){
        surface(model,(v,u)=>{
          const w=.095+.026*Math.cos(v*TAU);
          return [x+offset*.174+w*Math.cos(u*TAU),.65*(v-.5),.22*Math.sin(u*TAU)];
        },()=>rgb(color),9,14);
      }
      if(sodium&&!late)ellipsoid(model,[x,0,0],[.12,.076,.13],rgb("#795439"));
      if(blocked)ellipsoid(model,[x,.16,0],[.075,.055,.068],rgb("#f6c1a9"));
      const count=sodium?(late?5:0):blocked?2:6;
      if(count)trace(model,(i,time)=>{
        const t=(i/count+time*.42)%1;
        return {point:[x+.036*Math.sin(t*TAU),(.5-t)*(sodium?1:-1)*1.42,.13],
          r:.044,angle:0,elongation:1};
      },count,sodium?"sodium":"potassium");
    }
    model.labels=[
      ["IKr · hERG",[-1,.26,.12],reduced===-1?"#a64146":"#406f86","top"],
      ["Late Na⁺",[1,.26,.12],"#bf7538","top"],
      ["IKs · KCNQ1",[0,-.26,.12],reduced===0?"#a64146":"#406f86","bottom"]
    ];
    return model;
  }
  const builders={
    coronary,embolism,airway,
    "insulin-dka":s=>insulinTransport(s,"potassium"),
    "insulin-basal":s=>insulinTransport(s,"ketone"),
    "insulin-meal":s=>insulinTransport(s,"glucose")
  };
  const transportCamera={yaw:-9,pitch:10,spanX:3.65,spanY:1.95};
  const cameraDefaults={
    qt:{yaw:-10,pitch:16,spanX:3.95,spanY:1.98},
    "insulin-dka":transportCamera,"insulin-basal":transportCamera,"insulin-meal":transportCamera,
    coronary: { yaw:-16,pitch:19,spanX:4.65,spanY:2.16 },
    embolism: { yaw:-4,pitch:7,spanX:4.5,spanY:3.32 },
    airway: { yaw:-33,pitch:16,spanX:3.85,spanY:2.42 }
  };
  const tracerPaint={
    sodium:["#8e4325","#db773c","#ffe0a0"],
    potassium:['#493865','#7661aa','#ded0fb'],
    ketone:['#76491b','#bc792a','#ffe4a2'],
    glucose:['#204f46','#357e70','#c5f6df'],
    blood:['#992f43','#e96763','#ffc0a2'],
    perfusion:['#306379','#a0e1df','#e4fbf3'],
    air:['#437f91','#99d8df','#e6fcfa']
  };

  function createPhysiologyView(canvas) {
    const ctx=canvas.getContext('2d');
    const plate=document.createElement('canvas');
    const plateContext=plate.getContext('2d');
    // Screen-space bins limit each moving tracer's depth test to the
    // handful of anatomy faces directly behind/in front of that tracer.
    const tileSize=30;
    let columns=0, tiles=[];
    let id='coronary', severity=.55, model=builders[id](severity);
    let yaw=0, pitch=0, visible=true, playing=false, destroyed=false;
    let width=0,height=0,pixelRatio=1,request=0,lastFrame=null,elapsed=0,dirty=true;
    let staticItems=[], labels=[], project;
    const radians=Math.PI/180;

    function updateProjection() {
      const view=cameraDefaults[id];
      const a=(view.yaw+yaw)*radians,b=(view.pitch+pitch)*radians;
      const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
      const mapped=new Map();
      function coordinates(point) {
        const [x,y,z]=point;
        const xx=ca*x+sa*z, zz=ca*z-sa*x;
        const yy=cb*y-sb*zz, depth=sb*y+cb*zz, perspective=8.2/(8.2-depth);
        return [xx*perspective,yy*perspective,depth,perspective];
      }
      for(const shape of model.shapes) {
        for(const point of shape.pts) {
          if(mapped.has(point)) continue;
          const data=coordinates(point);
          mapped.set(point,data);
          minX=Math.min(minX,data[0]);maxX=Math.max(maxX,data[0]);
          minY=Math.min(minY,data[1]);maxY=Math.max(maxY,data[1]);
        }
      }
      const unitSize=Math.max(1,Math.min(width/view.spanX,(height-52)/view.spanY,
        (width-28)/(maxX-minX),(height-74)/(maxY-minY)));
      const centerX=width*.5-unitSize*(minX+maxX)*.5;
      const centerY=height*.5+unitSize*(minY+maxY)*.5;
      function viewport(p) {
        return [centerX+unitSize*p[0],centerY-unitSize*p[1],p[2],unitSize*p[3]];
      }
      // Project shared mesh vertices once whenever the camera changes.
      for(const [point,data] of mapped) mapped.set(point,viewport(data));
      const camera=point=>mapped.get(point)||viewport(coordinates(point));
      project=point=>viewport(coordinates(point));
      staticItems=model.shapes.map(shape=>{
        const pts=shape.pts.map(camera);
        return {pts,color:shape.color,width:shape.width,depth:pts.reduce((sum,p)=>sum+p[2],0)/pts.length};
      }).sort((a,b)=>a.depth-b.depth);
      labels=model.labels.map(([text,point,color,side])=>({text,p:camera(point),color,side}));
      columns=Math.max(1,Math.ceil(width/tileSize));
      const rows=Math.max(1,Math.ceil(height/tileSize));
      tiles=Array.from({length:columns*rows},()=>[]);
      for(const item of staticItems) {
        if(item.width) continue;
        const xs=item.pts.map(p=>p[0]), ys=item.pts.map(p=>p[1]);
        const col0=clamp(Math.floor(Math.min(...xs)/tileSize),0,columns-1);
        const col1=clamp(Math.floor(Math.max(...xs)/tileSize),0,columns-1);
        const row0=clamp(Math.floor(Math.min(...ys)/tileSize),0,rows-1);
        const row1=clamp(Math.floor(Math.max(...ys)/tileSize),0,rows-1);
        item.nearest=Math.max(...item.pts.map(p=>p[2]));
        for(let row=row0;row<=row1;row++) for(let col=col0;col<=col1;col++) tiles[row*columns+col].push(item);
      }
      paintPlate();
      dirty=false;
    }

    function paintShape(item) {
      const pts=item.pts;
      plateContext.beginPath();
      plateContext.moveTo(pts[0][0],pts[0][1]);
      for(let i=1; i<pts.length; i++) plateContext.lineTo(pts[i][0],pts[i][1]);
      plateContext.strokeStyle=item.color;
      if(item.width) {
        plateContext.lineWidth=Math.max(.45,item.width*pts[0][3]);
        plateContext.stroke();
      } else {
        plateContext.closePath();
        plateContext.fillStyle=item.color;
        plateContext.fill();
        // Hairline overlap closes subpixel seams between adjacent faces.
        plateContext.lineWidth=.60;
        plateContext.stroke();
      }
    }

    function behindAnatomy(p) {
      const [x,y,z]=p;
      const list=tiles[Math.floor(y/tileSize)*columns+Math.floor(x/tileSize)];
      if(!list) return false;
      for(let index=list.length-1;index>=0;index--) {
        const item=list[index], pts=item.pts;
        if(item.nearest<=z+.01) continue;
        const a=pts[0], dx=x-a[0], dy=y-a[1];
        for(let j=2;j<pts.length;j++) {
          const b=pts[j-1], c=pts[j];
          const bx=b[0]-a[0], by=b[1]-a[1], cx=c[0]-a[0], cy=c[1]-a[1];
          const det=bx*cy-by*cx;
          if(Math.abs(det)<1e-5) continue;
          const u=(dx*cy-dy*cx)/det, v=(bx*dy-by*dx)/det;
          if(u>=0 && v>=0 && u+v<=1 && a[2]+u*(b[2]-a[2])+v*(c[2]-a[2])>z+.01) return true;
        }
      }
      return false;
    }

    function paintTracer(item) {
      const [x,y,,k]=item.p, r=Math.max(1.05,item.r*k);
      const [outline,base,glint]=tracerPaint[item.style];
      ctx.beginPath();
      ctx.ellipse(x,y,r*item.elongation,r*.81,item.angle,0,TAU);
      ctx.fillStyle=base; ctx.fill();
      ctx.lineWidth=clamp(r*.18,.48,1.0);ctx.strokeStyle=outline;ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x-r*.18,y-r*.18,r*.49,r*.16,item.angle,0,TAU);
      ctx.fillStyle=glint;ctx.fill();
    }

    function paintLabels() {
      const compact=width<420,fontSize=compact?10:11;
      ctx.font='600 '+fontSize+'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textBaseline='middle';
      const margin=compact?10:16, lineHeight=21;
      for(const group of ['top','bottom']) {
        const row=labels.filter(label=>label.side===group).sort((a,b)=>a.p[0]-b.p[0]);
        row.forEach((entry,index)=>{
          const [x,y]=entry.p, textWidth=ctx.measureText(entry.text).width;
          const alignLeft=row.length>1?index===0:x<width/2;
          const tx=alignLeft?margin:width-margin-textWidth;
          const ty=group==='top'?margin+lineHeight/2:height-margin-lineHeight/2;
          const ex=clamp(x,tx+4,tx+textWidth-4);
          const ey=ty+(group==='top'?8:-8);
          ctx.lineWidth=.9; ctx.strokeStyle='rgba(75,79,68,.58)';
          ctx.beginPath();ctx.moveTo(x,y);
          ctx.lineTo(ex,ey+(group==='top'?5:-5));ctx.lineTo(ex,ey);ctx.stroke();
          ctx.beginPath();ctx.arc(x,y,2.8,0,TAU);
          ctx.fillStyle=entry.color;ctx.fill();ctx.strokeStyle='#fffaf0';ctx.stroke();
          ctx.fillStyle='rgba(250,247,238,.94)';
          ctx.fillRect(tx-3,ty-lineHeight/2,textWidth+6,lineHeight);
          ctx.fillStyle='#394942';ctx.fillText(entry.text,tx,ty+.3);
        });
      }
    }

    function paintPlate() {
      if(plate.width!==canvas.width) plate.width=canvas.width;
      if(plate.height!==canvas.height) plate.height=canvas.height;
      plateContext.setTransform(pixelRatio,0,0,pixelRatio,0,0);
      const bg=plateContext.createRadialGradient(width*.46,height*.40,0,width*.5,height*.47,Math.max(width,height)*.63);
      bg.addColorStop(0,'#fffcf4');bg.addColorStop(1,'#f5f2e8');
      plateContext.fillStyle=bg;plateContext.fillRect(0,0,width,height);
      plateContext.lineJoin='round';plateContext.lineCap='round';
      for(const item of staticItems) paintShape(item);
    }

    function draw() {
      if(!ctx || !plateContext || !width || !height) return;
      if(dirty) updateProjection();
      ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
      ctx.drawImage(plate,0,0,width,height);
      const tracers=[];
      for(const flow of model.flows) {
        for(let i=0;i<flow.count;i++) {
          const result=flow.position(i,elapsed);
          if(!result) continue;
          const p=project(result.point);
          if(!behindAnatomy(p)) tracers.push({...result,p,depth:p[2],style:flow.style});
        }
      }
      tracers.sort((a,b)=>a.depth-b.depth);
      for(const tracer of tracers) paintTracer(tracer);
      paintLabels();
    }

    function active() {
      return !destroyed && visible && !document.hidden;
    }

    function frameTick(now) {
      request=0;
      if(!active()) {lastFrame=null;return;}
      if(playing && lastFrame!==null && now-lastFrame<32 && !dirty) {
        schedule();return;
      }
      if(playing && lastFrame!==null) elapsed+=Math.min(.1,(now-lastFrame)/1000);
      lastFrame=playing?now:null;
      draw();
      if(playing) schedule();
    }

    function schedule() {
      if(active()&&!request) request=requestAnimationFrame(frameTick);
    }
    function stop() {
      if(request) cancelAnimationFrame(request);
      request=0;lastFrame=null;
    }
    function resize() {
      if(!active()) return;
      const rect=canvas.getBoundingClientRect();
      const nextW=rect.width,nextH=rect.height,nextRatio=clamp(window.devicePixelRatio||1,1,2);
      if(nextW<=0||nextH<=0) return;
      if(width!==nextW||height!==nextH||pixelRatio!==nextRatio) {
        width=nextW;height=nextH;pixelRatio=nextRatio;
        canvas.width=Math.max(1,Math.round(width*pixelRatio));
        canvas.height=Math.max(1,Math.round(height*pixelRatio));
        dirty=true;
      }
      schedule();
    }
    function visibilityChanged() {
      if(active()) resize(); else stop();
    }
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
    if(observer) observer.observe(canvas);
    window.addEventListener('resize',resize);
    document.addEventListener('visibilitychange',visibilityChanged);
    resize();
    return {
      setQT(key) {
        id="qt";model=repolarization(key);elapsed=0;dirty=true;schedule();
      },
      setModel(value) {
        if(!Object.hasOwn(builders,value)||id===value)return;
        id=value;model=builders[id](severity);elapsed=0;dirty=true;schedule();
      },
      setSeverity(value) {
        if(id==="qt"||!Number.isFinite(value)) return;
        const next=clamp(value,0,1);
        if(next===severity) return;
        severity=next;model=builders[id](severity);dirty=true;schedule();
      },
      setOrientation(yawDegrees,pitchDegrees) {
        if(!Number.isFinite(yawDegrees)||!Number.isFinite(pitchDegrees)) return;
        yaw=yawDegrees%360;pitch=clamp(pitchDegrees,-85,85);dirty=true;schedule();
      },
      setPlaying(value) {
        playing=Boolean(value);lastFrame=null;schedule();
      },
      setVisible(value) {
        visible=Boolean(value);visibilityChanged();
      },
      destroy() {
        destroyed=true;stop();if(observer)observer.disconnect();
        window.removeEventListener('resize',resize);
        document.removeEventListener('visibilitychange',visibilityChanged);
      }
    };
  }
  window.createPhysiologyView=createPhysiologyView;
})();
