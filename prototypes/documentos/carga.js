const $ = id => document.getElementById(id)
const api = documentos
const paths = {
  pick:'M12 5v14M5 12h14',
  examples:'M8 3v10M3 8h10M17 12v8m-4-4h8M18 3v4m-2-2h4',
  edit:'m4 16 12-12 4 4-12 12H4zM14 6l4 4',
  replace:'M3 7h17l-4-4M21 17H4l4 4',
  retry:'M4 11a8 8 0 1 1 2 7M4 4v7h7',
  remove:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  folder:'M2 6q0-2 2-2h6l2 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zM3 10h18'
}
function icon(key) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('width','19')
  svg.setAttribute('height','19')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  svg.innerHTML = '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="'+paths[key]+'"/>'
  return svg
}
function el(tag,cls,text='') {
  const node = document.createElement(tag)
  node.className = cls
  node.textContent = text
  return node
}
for (const id of ['pick','examples']) $(id).prepend(icon(id))
const labels = {pending:'Pendiente',processing:'Procesando',done:'Completado',review:'Requiere revisión',error:'Error'}
const rows = []
let replacing, editing, busy = false
function action(key,title,fn,row) {
  const b = el('button','icon '+key)
  b.title = title
  b.setAttribute('aria-label',title+' · '+row.name)
  b.append(icon(key))
  b.onclick = fn
  return b
}
function conflict(row) {
  if (row.parent && rows.includes(row.parent)) return row.parent
  return rows.find(r=>r!==row && r.state==='done' && r.data.kind===row.data.kind &&
    api.clave(r.data.ref)===api.clave(row.data.ref))
}
function notes(row) {
  if (!row.data) return []
  const prev = conflict(row)
  return [...(prev?['Nueva versión de '+prev.name+'. La anterior quedará en el historial.']:[]),
    ...row.notes,...api.faltas(row.data,row.source)]
}
function renderRow(r) {
  const {state,data} = r
  const file = el('div','file')
  const info = el('div','info')
  const title = el(data?'button':'span','name',r.name)
  if (data) title.onclick = () => openRecord(r)
  const detail = [data?.kind || (data?'Tipo sin identificar':null),
    r.error || data?.summary || r.phase, data?.date].filter(Boolean)
  info.append(title,el('div','meta',detail.join(' · ')))
  if (data) {
    const count=r.history.reduce((n,v)=>n+v.comments.length,r.comments.length)
    const record=el('button','recordLink','v'+r.version+' · '+
      (r.verified?'Verificada':state==='done'?'Por verificar':'En revisión')+
      ' · '+count+(count===1?' comentario':' comentarios')+' →')
    record.onclick=()=>openRecord(r)
    info.append(record)
  }
  if (state==='review') {
    const review=el('button','link','Revisar →')
    review.onclick=()=>openEditor(r)
    info.append(el('div','meta review',notes(r).join(' ')),review)
  }
  if (state==='processing') {
    const bar = el('progress','')
    bar.max = 100
    bar.value = r.progress
    bar.setAttribute('aria-label',r.phase+' '+r.name)
    info.append(bar)
  }
  const ext = r.name.split('.').pop().slice(0,4).toLowerCase()
  const actions = el('div','actions')
  if (data) actions.append(action('edit','Revisar y corregir',()=>openEditor(r),r))
  actions.append(action('replace',data && !r.parent?'Subir versión':'Reemplazar',()=>pick(r),r))
  if (!['processing','pending'].includes(state)) actions.append(action('retry','Reprocesar',()=>{
    enqueue([r.file],r,true)
  },r))
  if ($('role').selectedIndex===0 || !data || r.parent) actions.append(action('remove','Eliminar',()=>{
    if (rows.some(x=>x.parent===r)) return alert('Resuelve la nueva versión antes de eliminar el documento.')
    if (data && !confirm('¿Eliminar '+r.name+' con sus versiones y comentarios?')) return
    remove(r);render()
  },r))
  const status = el('span','state '+state,labels[state]+(state==='processing'?' '+r.progress+'%':''))
  file.append(el('span','format '+ext,ext.toUpperCase()),info,status,actions)
  r.node.replaceChildren(file)
}
function render() {
  const ready = rows.filter(r=>r.state==='done').length
  $('drop').classList.toggle('compact',!!rows.length)
  insight($('insight'),api.confirmar(rows.filter(r=>r.data)))
  $('examples').hidden=rows.some(r=>r.example)
  $('filters').hidden=!rows.length
  const shown=rows.filter(matches)
  $('count').textContent = shown.length
  $('confirm').disabled = !rows.length || ready!==rows.length
  $('status').textContent = rows.length ? ready+' de '+rows.length+' listos · '+rows.filter(r=>r.verified).length+' verificados' : ''
  $('queue').querySelector('.empty')?.remove()
  if (!shown.length) {
    const empty = el('div','empty',rows.length?'Sin coincidencias':'Aún no hay archivos')
    if (rows.length) {
      const reset=el('button','link','Limpiar filtros')
      reset.onclick=()=>{clearFilters();render()}
      empty.append(reset)
    }
    empty.prepend(icon('folder'))
    $('queue').append(empty)
  }
  for (const r of rows) {
    r.node.hidden=!shown.includes(r)
    if (!r.node.isConnected) $('queue').append(r.node)
    renderRow(r)
  }
}
function remove(r) {
  rows.splice(rows.indexOf(r),1)
  r.node.remove()
}
function enqueue(files,prev,retry=false,example=false) {
  clearFilters()
  for (const file of files) {
    const r = {file,name:file.name,state:'pending',node:el('article',''),version:1,example,
      created:actor(),history:[],comments:[],verified:null,retry}
    if (prev && rows.includes(prev)) {
      if (prev.data && !prev.parent) {
        if (rows.some(x=>x.parent===prev)) return alert('Ya existe una versión pendiente de revisión.')
        r.parent=prev
        r.version=prev.version+1
        rows.push(r)
        continue
      }
      r.parent=prev.parent
      r.example=prev.example
      r.version=prev.version
      rows[rows.indexOf(prev)] = r
      prev.node.replaceWith(r.node)
      prev = null
    } else rows.push(r)
  }
  render()
  run()
}
// La cola serializa la identificación para no admitir dos copias simultáneas.
async function run() {
  if (busy) return
  busy = true
  try {
    let r
    while ((r=rows.find(item=>item.state==='pending'))) {
      r.state='processing'
      function progress(phase,n) {
        r.phase=phase
        r.progress=n
        if (rows.includes(r)) renderRow(r)
      }
      try {
        progress('Cargando',0)
        const content = await api.leer(r.file,n=>progress('Cargando',n))
        if (!rows.includes(r)) continue
        const duplicate = rows.find(other=>!(r.retry && r.parent===other) &&
          (other.hash===content.hash || other.history.some(v=>v.hash===content.hash)))
        if (duplicate) throw Error('Duplicado de '+duplicate.name+'. Elimina esta copia o reemplázala.')
        r.hash=content.hash
        progress('Analizando',0)
        const result = await api.procesar(r.file,content,n=>progress('Analizando',n))
        if (!rows.includes(r)) continue
        Object.assign(r,result)
        if (!r.parent) r.parent=conflict(r)
        if (r.parent) r.version=r.parent.version+1
        const discrepancy=demoObra.cruce(api.confirmar(rows.filter(x=>x.data)))
        if (discrepancy) {
          const mail=rows.find(x=>x.hash===discrepancy.mail.hash)
          if (!mail.edited && !mail.notes.includes('Verifica la nueva fecha.')) {
            mail.notes.push('Verifica la nueva fecha.')
            mail.state='review'
            mail.verified=null
          }
        }
        r.state=notes(r).length?'review':'done'
      } catch (err) {
        r.state='error'
        r.error=err.message
        delete r.hash
      }
      render()
    }
  } finally { busy=false }
}
function pick(r) {
  replacing=r
  $('files').multiple=!r
  $('files').value=''
  $('files').click()
}
$('pick').onclick=()=>pick()
$('files').onchange=e=>enqueue(e.target.files,replacing)
$('examples').onclick=()=>enqueue(api.ejemplos(),null,false,true)
const drop=$('drop')
window.ondragover=window.ondrop=e=>e.preventDefault()
drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')}
drop.ondragleave=e=>{if (!drop.contains(e.relatedTarget)) drop.classList.remove('drag')}
drop.ondrop=e=>{
  e.preventDefault()
  drop.classList.remove('drag')
  enqueue(e.dataTransfer.files)
}
const fields=$('form').elements
fields.kind.add(new Option('Selecciona el tipo',''))
for (const t of api.tipos) fields.kind.add(new Option(t,t))
function openEditor(r) {
  editing=r
  $('filename').textContent=r.name
  $('issue').textContent=notes(r).join(' ') || 'Verifica la información antes de continuar.'
  $('warning').textContent=''
  for (const [key,value] of Object.entries(r.data)) fields.namedItem(key).value=value
  $('save').textContent=conflict(r)?'Validar nueva versión':'Validar y guardar'
  const oc=rows.find(x=>x.data?.kind==='Orden de compra' && x.data.ref===r.source?.order)
  if (oc && !r.data.work) {
    fields.work.value=oc.data.work
    $('issue').textContent+=' Sugerimos '+oc.data.work+' por la referencia '+oc.data.ref+'. Confirma que corresponde a esta obra.'
  }
  $('editor').showModal()
}
$('close').onclick=()=>$('editor').close()
$('form').onsubmit=e=>{
  e.preventDefault()
  const data=Object.fromEntries(new FormData(e.target))
  const errors=api.faltas(data,editing.source)
  if (errors.length) { $('warning').textContent=errors.join(' ');return }
  const match=rows.find(r=>r!==editing && r.state==='done' && r.data.kind===data.kind &&
    api.clave(r.data.ref)===api.clave(data.ref))
  if (match && match!==editing.parent && (editing.parent || editing.history.length || editing.verified || editing.comments.length)) {
    $('warning').textContent='La referencia ya pertenece a otro documento. Usa una referencia distinta.'
    return
  }
  const prev=editing.parent || match
  if (prev) {
    if (!confirm('¿Guardar como nueva versión de '+prev.name+' y conservar la anterior?')) return
    const comments=editing.comments
    archive(editing,prev)
    editing.comments=comments
    editing.parent=null
    for (const r of rows) if (r.parent===prev) r.parent=editing
    remove(prev)
  } else if (Object.keys(data).some(k=>data[k]!==editing.data[k])) {
    archive(editing,editing)
  }
  Object.assign(editing,{data,notes:[],state:'done',edited:true})
  $('editor').close()
  render()
}
$('confirm').onclick=()=>{
  const items=api.confirmar(rows)
  $('results').replaceChildren()
  const alert=el('div','notice')
  insight(alert,items,true)
  $('center').querySelector('.notice')?.remove()
  $('results').before(alert)
  for (const item of items) {
    const card=el('article','')
    card.append(el('h2','',item.ref),el('p','',[item.kind,item.summary,item.date].filter(Boolean).join(' · ')))
    $('results').append(card)
  }
  $('upload').hidden=true
  $('center').hidden=false
  $('center').querySelector('h1').focus()
  window.scrollTo(0,0)
}
$('back').onclick=()=>{
  $('center').hidden=true
  $('upload').hidden=false
  $('pick').focus()
}
function insight(container,items,decision=false) {
  const match=demoObra.cruce(items)
  container.hidden=!match
  container.replaceChildren()
  if (!match) return
  const {oc,mail,days,e4}=match
  const fmt=d=>d.split('-').reverse().join('/')
  container.append(el('strong','',oc.ref+' · '+days+(days===1?' día de diferencia':' días de diferencia')),
    el('p','', 'La orden indica entrega el '+fmt(oc.date)+' y el proveedor informa el '+fmt(mail.date)+
      (mail.sku?' para '+mail.sku:'')+'. El aviso no aumenta las existencias.'))
  if (decision && e4) {
    container.append(el('p','','D101 requiere 4 kits izquierdos el 10 de marzo. En el inventario simulado de OB-24 hay 0 izquierdos y 4 derechos.'),
      el('p','','Propuesta para el jefe de terreno: verificar que D102 esté liberado, adelantar sus puertas al 10 y mover D101 al 11, sujeto a recepción. Intercambiar también las revisiones.'))
  }
  if (!decision) {
    const row=rows.find(r=>r.hash===mail.hash)
    const b=el('button','link',row.state==='review'?'Revisar aviso del proveedor →':'Editar aviso del proveedor')
    b.onclick=()=>openEditor(row)
    container.append(b)
  }
}
setupLibrary()
render()
if (location.hash==='#demo') $('examples').click()
