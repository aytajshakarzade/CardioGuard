const fs=require('node:fs');
const {buildSync}=require('esbuild');
buildSync({entryPoints:['src/viewer.js'],bundle:true,minify:true,outfile:'public/viewer.js',target:'es2021'});
for(const name of ['latin','latin-ext']){
  fs.copyFileSync('node_modules/@fontsource-variable/manrope/files/manrope-'+name+'-wght-normal.woff2','public/'+name+'.woff2');
}
fs.copyFileSync('node_modules/@fontsource-variable/manrope/LICENSE','public/Manrope-LICENSE.txt');
fs.copyFileSync('node_modules/three/LICENSE','public/Three-LICENSE.txt');
