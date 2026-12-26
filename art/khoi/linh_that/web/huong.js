const fs=require('fs');let t=fs.readFileSync('/tmp/web/chup.js','utf8');
t=t.replace("for(const q of process.argv.slice(3)){","await g.evaluate(()=>{R.setPixelRatio(1);R.setSize(560,576)});for(const h of process.argv.slice(3)){for(let i=0;i<80;i+=1){const u=await g.evaluate(([h,t])=>{nhin(h*45,38,0,1,0,1.12);dat('di',t);return anh()},[+h,i/60]);fs.writeFileSync(`${O}/h${h}_${i}.png`,Buffer.from(u.split(',')[1],'base64'))}}for(const q of []){");
fs.writeFileSync('/tmp/web/chup_h.js',t);
