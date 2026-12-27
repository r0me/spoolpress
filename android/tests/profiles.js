const fs=require('fs'),dir='app/src/main/assets/';
eval(fs.readFileSync(dir+'catalog.js','utf8')+';'+fs.readFileSync(dir+'app.js','utf8').split('let items')[0].split('\n').slice(1).join('\n')+`
for(let [path,line,min,max,colors] of snapshot)for(let [name,hex] of colors)
 console.log(encode({m:path.split('/')[1],line,hex},min||200,max||220,1000))`)
