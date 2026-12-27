// Build Vite modules for Pages and one inline module for file://.
// Only the install command may write to the Pages repository.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {chmodSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, writeFileSync} from 'node:fs'
import {dirname, join} from 'node:path'
import {build} from 'vite'

process.chdir(import.meta.dirname)
const SLUG='eyra'
const target='../pages/worlds/'+SLUG
const species='bell buoy fan glimmer helix lantern manta plash plumb sailwing veilor'.split(' ')
const licenses=['three','ibm-plex-mono','manrope'].map(name=>'licenses/'+name+'.txt')
const files=['eyra.svg',...licenses,...species.map(name=>'atlas/'+name+'.jpg')]
const manifest='work/web.sha256.json'
const asset=/^assets\/(?:(?:index|three)-[\w-]{8}\.js|index-[\w-]{8}\.css|(?:manrope-(?:latin|latin-ext|cyrillic|cyrillic-ext|vietnamese|greek)-wght|ibm-plex-mono-latin-500)-normal-[\w-]{8}\.woff2?)$/
const digest=data=>createHash('sha256').update(data).digest('hex')
const stat=file=>lstatSync(file,{throwIfNoEntry:false})
const read=file=>{assert(stat(file)?.isFile(),file);return readFileSync(file)}
const directory=dir=>assert(stat(dir)?.isDirectory(),dir)

// Reject symlinks, unlisted files, and unexpected subdirectories.
function inspect(dir,publicOnly=false){
  directory(dir)
  const list=[]
  function visit(sub){
    for(const entry of readdirSync(join(dir,sub),{withFileTypes:true})){
      const name=sub+entry.name
      if(entry.isDirectory()){
        assert(['atlas','licenses'].includes(name)||(!publicOnly&&name==='assets'),name)
        visit(name+'/')
      }else{
        assert(entry.isFile()&&(files.includes(name)||(!publicOnly&&(name==='index.html'||asset.test(name)))),name)
        list.push(name)
      }
    }
  }
  visit('')
  return list.sort()
}
function hashes(dir){
  return Object.fromEntries(inspect(dir).map(name=>[name,digest(read(join(dir,name)))]))
}
function install(dir,data){
  const staged=mkdtempSync('work/new-'+SLUG+'-')
  for(const [name,bytes] of data){
    if(/\.(js|css|html|svg|txt)$/.test(name))
      assert(!/(?:file:\/\/|\/Users\/|github_pat_|ghp_[a-zA-Z0-9]{24,})/.test(bytes.toString()),name)
    mkdirSync(dirname(join(staged,name)),{recursive:true})
    writeFileSync(join(staged,name),bytes)
  }
  const expected=hashes(staged)
  chmodSync(staged,0o755)
  if(stat(dir)){
    inspect(dir)
    renameSync(dir,join(mkdtempSync('work/previous-'),dir==='dist'?'dist':SLUG))
  }
  renameSync(staged,dir)
  assert.deepEqual(hashes(dir),expected)
  return expected
}
async function bundle(mode,define={}){
  const {output}=await build({mode,define,build:{write:false,copyPublicDir:false}})
  return new Map(output.map(f=>[f.fileName,Buffer.from(f.type==='chunk'?f.code:f.source)]))
}
async function standalone(web){
  const uri=(name,type)=>'data:'+type+';base64,'+web.get(name).toString('base64')
  const atlas=Object.fromEntries(species.map(id=>[id,uri('atlas/'+id+'.jpg','image/jpeg')]))
  const result=await bundle('offline',{__EYRA_ATLAS__:JSON.stringify(atlas)})
  const source=name=>{
    const value=result.get(name).toString()
    result.delete(name)
    return value
  }
  const html=source('index.html')
    .replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/,
      (_,name)=>'<script type="module">'+source(name).replace(/<\/script/gi,'<\\/script')+'</script>')
    .replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/,
      (_,name)=>'<style>'+source(name)+'</style>')
    .replaceAll('./eyra.svg',uri('eyra.svg','image/svg+xml'))
    .replace('</body>',()=>'<script type="text/plain" id="licenses">\n'+licenses.map(f=>web.get(f).toString()).join('\n')+'</script>\n</body>')
  assert.equal(result.size,0,'Unexpected standalone assets: '+[...result.keys()])
  assert(!/(?:src|href)="\.\/(?:assets|atlas)\/|url\(\.\//.test(html))
  return html
}

if(!stat('work'))mkdirSync('work')
directory('work')
if(process.argv[2]==='install'){
  for(const dir of ['../pages','../pages/worlds'])directory(dir)
  read('../pages/.nojekyll')
  const actual=hashes('dist')
  assert.deepEqual(actual,JSON.parse(read(manifest)),'dist differs from the checked build')
  install(target,new Map(Object.keys(actual).map(name=>[name,read('dist/'+name)])))
  console.log(target,Object.keys(actual).length,'verified files')
}else{
  assert.deepEqual(inspect('public',true),[...files].sort())
  const web=await bundle('production')
  for(const name of web.keys())assert(name==='index.html'||asset.test(name),name)
  for(const name of files)web.set(name,read('public/'+name))
  const html=await standalone(web)
  const expected=install('dist',web)
  const stage=mkdtempSync('work/local-')
  const offline=SLUG+'.html'
  writeFileSync(join(stage,'new.html'),html)
  if(stat(offline)){
    assert(stat(offline).isFile())
    renameSync(offline,join(stage,offline))
  }
  renameSync(join(stage,'new.html'),offline)
  writeFileSync(join(stage,'hashes.json'),JSON.stringify(expected,null,2)+'\n')
  renameSync(join(stage,'hashes.json'),manifest)
  console.log(offline,Buffer.byteLength(html),'bytes, dist/',web.size,'files')
}
