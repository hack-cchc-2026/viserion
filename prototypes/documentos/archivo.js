// Biblioteca en memoria. El selector simula identidades, no autentica usuarios.
function actor() {
  return {role:$('role').value, at:new Date().toISOString()}
}
function stamp(event) {
  return event.role+' · '+new Date(event.at).toLocaleString('es-CL',{dateStyle:'short',timeStyle:'short'})
}
function snapshot(r) {
  const {name,file,hash,data,source,version,comments,verified,created,state}=r
  return {name,file,hash,data,source,version,comments,verified,created,state}
}
function archive(r,previous) {
  r.history=[...previous.history,snapshot(previous)]
  r.version=previous.version+1
  r.created=actor()
  r.comments=[]
  r.verified=null
}
function matches(r) {
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const query=normalize($('query').value.trim())
  const category=$('category').value
  const versions=[r,...r.history]
  const status=$('check').value
  if (category && r.data?.kind!==category) return false
  if (status==='verified' && !r.verified) return false
  if (status==='unverified' && (r.verified || r.state!=='done')) return false
  if (status==='review' && r.state!=='review') return false
  if (status==='comment' && !versions.some(v=>v.comments.length)) return false
  return !query || versions.some(v=>normalize([v.name,v.data?.ref,v.data?.summary,
    ...v.comments.flatMap(c=>[c.text,c.section])].join(' ')).includes(query))
}
function clearFilters() {
  for (const id of ['query','category','check']) $(id).value=''
}
let selected, originalURL
function openRecord(r) {
  selected=r
  $('versions').replaceChildren()
  for (const v of [r,...r.history.slice().reverse()]) {
    $('versions').add(new Option('v'+v.version+(v===r?' · Actual':' · Histórica')+
      (v.verified?' · Verificada':''),v.version))
  }
  showVersion()
  $('record').showModal()
}
function currentVersion() {
  return selected.history.find(v=>v.version===Number($('versions').value)) || selected
}
function showVersion(keepDraft=false) {
  const v=currentVersion()
  const d=v.data
  if (!keepDraft) $('annotate').reset()
  $('docName').textContent=v.name
  if (originalURL) URL.revokeObjectURL(originalURL)
  originalURL=URL.createObjectURL(v.file)
  $('download').href=originalURL
  $('download').download=v.name
  const details=$('details')
  details.replaceChildren()
  details.append(el('strong','', [d.kind || 'Sin categoría',d.ref,d.work,d.date].filter(Boolean).join(' · ')),
    el('p','',d.summary || 'Sin resumen'),el('p','meta','Registrado por '+stamp(v.created)))
  if (v.verified) details.append(el('p','done','Verificado por '+stamp(v.verified)))
  else details.append(el('p','review',v.state==='done'?'Sin verificar':'Requiere revisión de datos'))
  if (/\.(csv|txt)$/i.test(v.name)) {
    const preview=el('details','preview')
    preview.append(el('summary','',v.file.size>65536?'Consultar primeros 64 KB':'Consultar contenido'))
    const text=el('pre','','Leyendo…')
    preview.append(text)
    details.append(preview)
    v.file.slice(0,65536).text().then(value=>{text.textContent=value})
      .catch(()=>{text.textContent='No se pudo leer el archivo. Descarga el original para consultarlo.'})
  }
  $('recordActions').hidden=v!==selected
  $('verify').disabled=!!v.verified || v.state!=='done'
  $('verify').textContent=v.verified?'Verificada':'Verificar versión'
  $('correct').textContent=v.state==='review'?'Revisar datos':'Editar datos'
  $('version').disabled=!!v.parent
  showComments()
}
function showComments() {
  const thread=$('thread')
  thread.replaceChildren()
  const v=currentVersion()
  if (!v.comments.length) thread.append(el('p','meta','Sin comentarios en esta versión.'))
  for (const c of v.comments) {
    const entry=el('div','entry')
    entry.append(el('div','meta',stamp(c)))
    if (c.section) entry.append(el('strong','',c.section))
    entry.append(el('div','',c.text))
    thread.append(entry)
  }
}
function setupLibrary() {
  for (const kind of api.tipos) $('category').add(new Option(kind,kind))
  for (const id of ['role','category','check','query']) $(id).oninput=render
  $('dismiss').onclick=()=>$('record').close()
  $('record').onclose=()=>URL.revokeObjectURL(originalURL)
  $('versions').onchange=()=>showVersion()
  $('correct').onclick=()=>{ $('record').close();openEditor(selected) }
  $('version').onclick=()=>{ $('record').close();pick(selected) }
  $('verify').onclick=()=>{
    if (currentVersion()!==selected || selected.state!=='done' || selected.verified) return
    selected.verified=actor()
    $('versions').selectedOptions[0].textContent+=' · Verificada'
    showVersion(true)
    render()
  }
  $('annotate').onsubmit=e=>{
    e.preventDefault()
    const text=$('comment').value.trim()
    if (!text) return $('comment').focus()
    currentVersion().comments.push({...actor(),text,section:$('location').value.trim()})
    e.target.reset()
    showComments()
    render()
  }
}
