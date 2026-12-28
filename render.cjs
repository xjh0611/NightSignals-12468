'use strict';
const fs=require('node:fs');
const draw=require('./scene.js');
const score=require('./score.js');
const {createCanvas}=require('@napi-rs/canvas');
const canvas=createCanvas(1280,720),ctx=canvas.getContext('2d');
const stills=[0,12,16,47,48,383];
fs.mkdirSync('frames',{recursive:true});
for(let f=0;f<score.frames;f++){
  if(process.argv.includes('--stills')&&!stills.includes(f))continue;
  draw(ctx,f);
  if(stills.includes(f))fs.writeFileSync('frames/'+f+'.png',canvas.toBuffer('image/png'));
  if(!process.argv.includes('--stills')){
    const bytes=canvas.data();
    let sent=0;
    while(sent<bytes.length)sent+=fs.writeSync(1,bytes,sent,bytes.length-sent);
  }
}
