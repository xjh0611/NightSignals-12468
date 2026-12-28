'use strict';
// Night Signals. A deterministic 1280 x 720 stage shared by browser and encoder.
// Static plates are cached. The moving layers can be drawn in any frame order.
const draw = (() => {
  const W=1280, H=720, TAU=2*Math.PI;
  const music = typeof module==='undefined' ? score : require('./score.js');
  const lanterns=[
    {x:277,y:195,light:'#ffb456',stripe:'#dd5a39',shade:'#6b3040',dir:1,beats:3},
    {x:1003,y:212,light:'#50fafa',stripe:'#128c99',shade:'#114257',dir:-1,beats:4}
  ];
  const events=lanterns.map((_,i)=>music.events.filter(e=>e.side===i));
  const {sin,cos,exp,pow,PI}=Math;
  let c,seed=9,sky,coast;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  function stops(g,colors){
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  const grad=(y,h,...colors)=>stops(c.createLinearGradient(0,y,0,y+h),colors);
  const horizontal=(x,w,...colors)=>stops(c.createLinearGradient(x,0,x+w,0),colors);
  function box(x,y,w,h,color,a=1){
    c.globalAlpha=a; c.fillStyle=color; c.fillRect(x,y,w,h);
  }
  function oval(x,y,r,h,color,a=1){
    c.globalAlpha=a; c.fillStyle=color; c.beginPath();
    c.ellipse(x,y,r,h,0,0,TAU); c.fill();
  }
  function path(p){
    c.beginPath(); c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  }
  function poly(p,color,a=1){
    path(p); c.globalAlpha=a; c.fillStyle=color; c.closePath(); c.fill();
  }
  function line(p,color,w=1,a=1){
    path(p);c.globalAlpha=a;c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function ring(x,y,r,h,color,w=1,a=1){
    c.beginPath(); c.ellipse(x,y,r,h,0,0,TAU);
    c.globalAlpha=a; c.strokeStyle=color; c.lineWidth=w; c.stroke();
  }
  function halo(x,y,r,color,alpha=1,aspect=1){
    c.save(); c.translate(x,y); c.scale(1,aspect);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,color);g.addColorStop(.32,color+'79');g.addColorStop(1,color+'00');
    box(-r,-r,r*2,r*2,g,alpha); c.restore();
  }
  function glint(x,y,r,col,a=1){
    poly([x,y-r,x+.11*r,y-r*.15,x+.71*r,y,x+.11*r,y+.15*r,x,y+r,x-.11*r,y+r*.15,x-.71*r,y,x-.11*r,y-r*.15],col,a);
  }
  function layer(paint){
    const prev=c;
    const canvas=typeof document==='undefined'?require('@napi-rs/canvas').createCanvas(W,H):document.createElement('canvas');
    canvas.width=W;canvas.height=H;c=canvas.getContext('2d');c.lineJoin='round';
    paint();c=prev;return canvas;
  }
  function starsAndMoon(){
    seed=184;
    box(0,0,W,430,grad(0,420,'#040d28','#0c2850','#284777','#ac6682','#ff9e68'));
    halo(638,389,525,'#ff9975',.88,.62);
    halo(80,162,260,'#2482a8',.24); halo(1120,48,270,'#085896',.36);
    // Soft, stippled galactic arc behind the signal lights.
    for(let j=0;j<12000;j++){
      const x=random()*1280, d=(random()+random()+random()-1.5)*131;
      const y=310-x*.43+70*sin(x/460)+d;
      if(y<268)box(x,y,random()*1.7,.85,'#a1daf4',random()*.24);
    }
    for(let j=0;j<620;j++){
      const x=random()*1280,y=random()*302,r=.23+pow(random(),4)*1.25;
      oval(x,y,r,r,'#e6f6ff',(.2+.76*random())*(1-y/366));
    }
    halo(640,164,203,'#ffb887',.65);
    halo(640,164,90,'#ffe4aa',.7);
    for(let i of [82,99,125])ring(640,164,i,i,'#ffd6a8',.7,.23);
    oval(640,164,62,62,grad(102,124,'#fffde0','#fff1ce','#ffc998'));
    c.save(); c.clip();
    for(let j=0;j<61;j++){
      const x=575+random()*127,y=107+random()*116,r=2+random()**3*12;
      oval(x,y,r,r*.91,'#da8372',.025+random()*.075);
    }
    c.restore();
    for(let i=0;i<22500;i++)box(random()*1280,random()*420,1,1,'#fff1b6',random()*.075);
  }
  function clouds(t){
    seed=119;
    for(let i=0;i<40;i++){
      const x=random()*1580-160+sin(t+i)*24, y=169+random()*149;
      const w=52+random()*210, h=1+random()*6;
      const color=horizontal(x,w,'#e8847200','#ffad91','#f4ad9700');
      poly([x,y,x+w*.43,y-h,x+w*.46,y-h,x+w*.65,y-2*h,x+w*.81,y-h,x+w,y,x+w*.48,y+h*.4],color,.19+random()*.28);
    }
    for(let j=0;j<7;j++)box(526+sin(j*6.76)*42+sin(t+j)*16,201+j*4.6,130+35*cos(j),1.8,'#ffb88c',.61);
    for(let j=0;j<24;j++){
      let x=random()*1280,y=random()*198+13,a=.51+.41*sin(3*t+j);
      if(Math.abs(x-640)>85){halo(x,y,11,'#7adfcf',a*.56);glint(x,y,2+4*a,'#fffcdf',a)}
    }
    const sweep=(t/TAU*2+.79)%1;
    if(sweep<.22){
      const v=sweep/.22,x=1120-332*v,y=12+159*v,a=sin(v*PI);
      line([x,y,x+116,y-55.5],horizontal(x,116,'#fff7cc','#fff7cc00'),1.5,a);
      glint(x,y,5,'#fff4ce',a);
    }
  }
  function mountains(){
    seed=9931;
    const ridges=[
      [270,250,299,251,320,284,317,337,321,306,251,288,236,296,275,257,280],
      [315,279,316,298,317,341,319,350,363,343,326,297,326,309,314,300,278],
      [316,343,308,350,344,360,371,374,401,372,376,352,366,344,338,316,331],
      [368,360,361,383,377,379,402,414,428,411,405,391,375,376,361,350,354]
    ];
    ridges.forEach((heights,j)=>{
      let p=[];
      for(let i=0;i<16;i++){
        let from=heights[i],to=heights[i+1],x=i*80;
        for(let k=0;k<80;k+=3){
          let h=from+(to-from)*k/80+sin(PI*k/80)*(4*sin(.24*k+i)+random()*7);
          p.push(x+k,h);
        }
      }
      p.push(1280,heights[16],1280,423,0,423);
      let tones=[['#925679','#f6917c'],['#583f68','#af6375'],['#2b355e','#684467'],['#172e50','#263953']][j];
      poly(p,grad(274+j*27,140-j*27,...tones));
      c.save();c.clip();
      for(let i=0;i<16;i++){
        let x=i*80,y=heights[i];
        poly([x,y-8,x-15,y+19,x-10,y+17,x-45,y+49,x-24,y+35,x-105,y+81,x-84,y-28],i<8?'#2b285c':'#f6a090',.26);
      }
      c.restore();
    });
    for(let i=0;i<90;i++){
      let x=random()*1280,y=417-random()*8;
      if(Math.abs(x-640)>105){box(x,y,random()*3+1,1.8,'#ffd898',.4+random()*.6);halo(x,y,5,'#ff8144',.44)}
    }
  }
  function pine(x,y,h,tint){
    box(x-1,y-h,2,h,tint);
    for(let i=0;i<9;i++){
      const off=h*(i*.086),w=h*(.042+i*.015);
      poly([x,y-h+off,x-w,y-h+off+h*.21,x-w*.17,y-h+off+h*.17,x+w*1.1,y-h+off+h*.22],tint);
    }
  }
  function cottage(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size);
    box(-19,-20,50,20,'#9e6763');
    poly([-19,0,-19,-19,-5,-35,9,-19,9,0],'#e8ac7d');
    box(15,-38,5,16,'#161e3b');poly([-7,-35,21,-35,36,-17,7,-17],'#15203c');
    line([-23,-16,-6,-35,10,-16],'#081932',3);
    for(let k of [-10,-3,15,23]){box(k,-14,4,7,'#ffc370');halo(k+2,-11,10,'#ff8927',.48)}
    c.restore();
  }
  function coastPlate(){
    mountains();
    for(let [i,b] of lanterns.entries()){
      const {x,y,dir,stripe,shade}=b;
      c.save();c.translate(x,y);c.scale(dir,1);
      const base=391-y;
      // The rocky headlands, trees, path and keeper's house.
      c.save();c.translate(0,base);
      for(let k=-310;k<-75;k+=5+random()*10)pine(k,-5+(k+85)*.23,22+random()*84,'#101e36');
      poly([-300,-85,-213,-56,-150,-19,-110,-30,-12,6,5,58,-310,54],'#0d1d36');
      cottage(-87,7,1.08);cottage(-134,10,.77);
      for(let k=-180;k<-136;k+=8)pine(k,16,28+random()*36,'#08182d');
      for(let k=68;k<110;k+=6)pine(k,22,12+random()*23,'#10243c');
      poly([-310,-19,-95,5,-32,-4,46,0,74,12,114,18,138,44,170,52,181,66,-314,86],'#08172d');
      for(let k=0;k<52;k++){
        let rx=-290+random()*414,ry=Math.max(0,rx*.31)+random()*41+4;
        let w=9+random()*41;
        poly([rx-w,ry+16,rx-7,ry,rx+14,ry-2,rx+w,ry+17,rx-18,ry+21],'#101f35');
        poly([rx-10,ry+14,rx+14,ry-2,rx+w,ry+17,rx+8,ry+6],i?'#286073':'#794954',.46);
      }
      for(let k=0;k<40;k++){
        let rx=-286+random()*490,ry=67-rx*.042+random()*26,w=12+random()*52;
        poly([rx-w*.7,ry+4,rx-5,ry-7,rx+w*.14,ry-6,rx+w/2,ry+4],'#07172a');
        line([rx-w,ry+7,rx+w*.6,ry+6],'#6895aa',1.3,.57);
      }
      c.restore();
      // Banded tapered masonry with a curved lit face.
      const taper=h=>18+h*.112;
      const band=(top,end,ink)=>{
        let r=taper(top),q=taper(end);
        c.beginPath();c.moveTo(-r,top);c.quadraticCurveTo(0,top+6,r,top);
        c.lineTo(q,end);c.quadraticCurveTo(0,end+8,-q,end);c.closePath();
        c.fillStyle=ink;c.globalAlpha=1;c.fill();
      };
      band(22,base,horizontal(-40,80,'#283858','#5a5571','#d9987e','#ffdfac','#ffefa9'));
      for(let h of [51,113])band(h,h+30,horizontal(-35,70,'#1c2743',shade,stripe,stripe));
      for(let k=0;k<110;k++){
        let h=39+random()*(base-42),rx=(random()*2-1)*(taper(h)-5);
        box(rx,h,3+random()*4,1.65,'#161e3e',random()*.22);
      }
      for(let h of [36,91,151]){
        box(3,h,8,14,'#14213b');oval(7,h,4,4,'#14213b');
        box(4,h,4,10,'#ffd373',h===91?1:.25);
        box(0,h+14,13,2,'#142139');
      }
      band(base-6,base+3,'#18253b');
      poly([-35,22,-19,33,19,33,35,22],'#19233a');box(-39,16,78,8,'#09162b');
      line([-39,17,39,17],b.light,1.55,.58);
      box(-25,-19,50,34,'#111e34');
      box(-20,-15,40,28,b.light,.46);
      for(let k=-37;k<=37;k+=7.4)box(k,3,1.5,14,'#081932');
      box(-38,2,76,2,'#071629');box(-32,-21,64,5,'#091730');
      poly([-30,-20,-18,-31,-6,-36,0,-44,6,-36,18,-31,30,-20],'#0c1b35');
      poly([0,-40,4,-34,14,-31,27,-21,11,-21],stripe,.94);
      box(-1,-59,2,22,'#0d1930');oval(0,-59,2.5,2.5,b.light);
      c.restore();
    }
  }
  function ocean(t){
    seed=664;
    box(0,420,W,300,grad(420,300,'#be7d84','#235479','#103655','#082039','#031328'));
    for(let k=0;k<1200;k++){
      let d=random(),x=random()*1350-45,y=420+300*d**1.6;
      let shift=sin(4*t+k),w=3+random()*(14+47*d), h=.55+1.5*d;
      x+=11*shift;y+=d*2*sin(k+3*t);
      poly([x,y,x+w*.75,y-h,x+w,y,x+4,y+.52*h],k%3?'#66b9c9':'#041630',.04+random()*.23);
    }
    halo(640,436,158,'#ffb583',.61,.55);
    for(let j=0;j<242;j++){
      let z=random(),x=640+(random()-.5)*(75+260*z)+sin(3*t+j)*9;
      const y=421+z*250+2*cos(t*5+j),w=2+random()*(18+34*z);
      oval(x,y,w,.59+z*.8,'#ffdf9c',(.23+.6*random())*(1-z));
    }
  }
  function boat(t){
    const x=561+67*sin(t),y=435+1.4*sin(6*t);
    c.save();c.translate(x,y);c.rotate(.045*sin(6*t));
    poly([-16,0,18,-1,11,5,-11,5],'#121e34');line([2,0,2,-32],'#18263d',1.4);
    poly([0,-29,0,-3,-14,-3,-8,-14],'#fdd9aa');
    poly([4,-22,15,-4,4,-4],'#b14d50');
    c.restore();
    for(let i=0;i<8;i++)box(x-11+sin(5*t+i)*5,y+6+i*2,22-i*2,1.1,'#172945',.65-i*.076);
  }
  function rays(t,u,signals){
    // Separate landing zones converge only on a shared downbeat.
    let sync=exp(-u/6.4);
    for(let [i,{x,y,dir,light}] of lanterns.entries()){
      const {pulse,age}=signals[i];
      const tx=640-dir*(1-sync)*(162-29*sin(age*.23)),ty=488+13*sin(age*.19)*(1-sync);
      c.save();c.globalCompositeOperation='lighter';
      for(let k=0;k<4;k++){
        let w=9+15*k;
        let g=stops(c.createLinearGradient(x,y,tx,ty),[light,light+'ab',light+'63',light+'40']);
        poly([x-3,y+2,x+2,y-4,tx+w,ty-7,tx+w*.76,ty+3,tx-w,ty+7],g,(.046+.22*pulse)*(1-k*.22));
      }
      halo(x,y,117,light,.07+pulse*.4);halo(x,y,43,light,.18+pulse*.6);
      halo(tx,ty,85,light,.08+pulse*.55,.21);
      seed=88+i;
      for(let j=0;j<92;j++){
        let d=random(),w=3+random()*18,r=24+95*d;
        let rx=tx-dir*(97+64*sync)*d+(random()-.5)*r+7*sin(5*t+j);
        oval(rx,ty+d*113+random()*5,w,.65+random(),light,(.07+.61*pulse)*(1-d));
      }
      for(let j=0;j<23;j++){
        const d=(random()+t/TAU*5)%1;
        const px=x+(tx-x)*d+dir*d*17*sin(j*10);
        const py=y+(ty-y)*d+cos(j*4)*d*12;
        glint(px,py,1+random()*3.4,'#ffffcc',sin(PI*d)*pulse*.85);
      }
      c.restore();
      box(x-19,y-14,38,26,light,.12+.85*pulse);
      for(let j of [-19,-9,9,19])box(x+j-1,y-15,2,30,'#18233a',.93);
      halo(x,y,22,light,.5+.4*pulse);
      halo(x,y,47,'#fff6cc',pulse*.62,.16);
      oval(x,y,3+5*pulse,4+5*pulse,'#fffde4',.36+.64*pulse);
      glint(x,y,10+19*pulse,'#fffceb',pulse);
      // The sentry lights reflect below the ledges.
      for(let j=0;j<58;j++){
        let d=random(),rx=x+65*dir+(random()-.5)*(51+d*83)+8*cos(t*6+j);
        oval(rx,474+93*d,2+random()*13,.96,light,(1-d)*(.15+.72*pulse));
      }
    }
    halo(640,488,105,'#fff1ba',sync*.9,.46);
    if(u<24){
      for(let i=0;i<3;i++)ring(640,488,19+i*22+u*5,4+i*5+u*1.15,'#fff6d4',2.25-i*.46,sync**.71);
      for(let j=0;j<16;j++)glint(640+(43+u*5)*cos(j*4),486+(11+u*1.7)*sin(j*4)-u*1.9,2+3.1*(j%3==1),'#fff9b6',sync);
      glint(640,488,22*sync,'#fffedd');
    }
  }
  // Small synchronisation glyph and three independent counters. No UI in the film.
  function indicators(f,u,signals){
    box(0,514,W,206,grad(514,206,'#02112300','#021227aa','#020e21eb','#020b19'));
    const gold='#ffe6ad';
    for(let [i,b] of lanterns.entries()){
      const {x,beats,light}=b, {pulse,age}=signals[i];
      for(let k=0;k<beats;k++){
        let px=x+44*(k-(beats-1)/2),on=Math.floor(u*beats/48)===k;
        ring(px,607,8,8,light,1.5,on?1:.61);
        if(on){
          halo(px,607,23,light,.48+.25*pulse);
          oval(px,607,7.8,7.8,light);
          ring(px,607,12+7*(1-pulse),12+7*(1-pulse),light,1.6,pulse);
        }
      }
    }
    let round=Math.floor(f/48);
    for(let k=0;k<8;k++){
      let x=640+(k-3.5)*32;
      if(k===round)ring(x,607,10,10,gold,1.4);
      oval(x,607,5,5,gold,k<=round?1:.38);
    }
    // Twelve subdivisions show the least common pulse of 3 and 4.
    for(let i=0;i<48;i++){
      let x=160+i*20;
      const left=i%16===0,right=i%12===0;
      if(i%4===0)box(x-1,659,2,11,'#baddea',.5);
      else oval(x,664,1.3,1.3,'#9ec2d4',.47);
      if(left)box(x-2,646,4,13,lanterns[0].light);
      if(right)box(x-2,670,4,13,lanterns[1].light);
    }
    box(1119,656,2,17,gold,.6);
    const playhead=160+20*u;
    halo(playhead,664,23,gold,.35);oval(playhead,664,5,5,'#fffce1');
  }
  return function drawScene(ctx,frame){
    c=ctx;
    const f=((Math.floor(frame)%music.frames)+music.frames)%music.frames;
    const t=TAU*f/music.frames,u=f%music.cycle;
    const signals=events.map(track=>{
      const e=track.findLast(note=>note.frame<=f),age=f-e.frame;
      return {age,pulse:exp(-age/3.75)*(.5+.5*e.velocity)};
    });
    if(!sky){sky=layer(starsAndMoon);coast=layer(coastPlate)}
    c.save();c.scale(c.canvas.width/W,c.canvas.height/H);
    c.globalAlpha=1;c.drawImage(sky,0,0);clouds(t);ocean(t);
    c.globalAlpha=1;c.drawImage(coast,0,0);
    boat(t);rays(t,u,signals);indicators(f,u,signals);
    c.restore();
  };
})();
if(typeof module!=='undefined')module.exports=draw;
