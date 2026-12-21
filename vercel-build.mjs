import {cpSync,readFileSync,writeFileSync} from 'node:fs'
cpSync('web','public',{recursive:true})
const html=readFileSync('web/index.html','utf8')
writeFileSync('public/index.html',html.slice(0,html.indexOf('<aside'))+'<div id="login"></div><script type="module" src="/login.js"></script></html>')
writeFileSync('public/workspace.html',html.slice(html.indexOf('<aside'),html.indexOf('<script')))

