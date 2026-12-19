// Adaptador local. Sustituir leer, procesar y confirmar al disponer de la API.
// No hay OCR, llamadas de red ni almacenamiento persistente.
const documentos = (() => {
  const tipos = ['Orden de compra','Carta Gantt','Especificaciones técnicas','Cubicación',
    'Subcontrato','Guía de despacho','Correo de proveedor','Inventario','Planimetría','Otro']
  const reglas = [/\boc\b|orden(?:es)? de compra/, /gantt|programa|planificaci[oó]n|tareas/,
    /eett|especificaciones/, /cubicaci|metrado|requerimientos/, /subcontrat/,
    /despacho|recepciones/, /correo|mensajes|^de:/m, /inventario|materiales|kardex/, /planimetr|\bplanos?\b|l[aá]mina/]
  const base = name => name.replace(/\.[^.]+$/, '').replace(/[ _-]+(?:v(?:ersión|ersion)?[ ._-]*\d+|rev[ ._-]*\d+|\(\d+\)|copia)$/i,'')
  const clave = ref => ref.toLowerCase().replace(/[ _-]+/g,' ').trim()
  const espera = ms => new Promise(resolve => setTimeout(resolve,ms))

  async function leer(file, progress) {
    if (!file.size) throw Error('Archivo vacío. Reemplázalo por uno con contenido.')
    if (file.size > 20000000) throw Error('Supera los 20 MB. Reduce el tamaño.')
    const ext = file.name.split('.').pop().toLowerCase()
    if (!['pdf','xlsx','xls','csv','txt','docx','jpg','jpeg','png'].includes(ext))
      throw Error('Formato no admitido. Reemplaza el archivo.')
    const reader = new FileReader()
    const buffer = await new Promise((resolve,reject) => {
      reader.onprogress = e => progress(Math.round(e.loaded/file.size*100))
      reader.onload = () => resolve(reader.result)
      reader.onerror = () => reject(Error('No se pudo leer el archivo. Inténtalo de nuevo.'))
      reader.readAsArrayBuffer(file)
    })
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),
      n => n.toString(16).padStart(2,'0')).join('')
    const text = new TextDecoder().decode(buffer.slice(0,65536))
    const signatures = {pdf:'%PDF-',docx:'PK',xlsx:'PK',png:'\x89PNG',jpg:'\xff\xd8',jpeg:'\xff\xd8',xls:'\xd0\xcf'}
    const head = String.fromCharCode(...new Uint8Array(buffer,0,Math.min(8,file.size)))
    if (signatures[ext] && !head.startsWith(signatures[ext]))
      throw Error('El contenido no coincide con el formato. Revisa el archivo.')
    return {hash,ext,text:signatures[ext] ? '' : text,partial:buffer.byteLength>65536}
  }

  function extraer(name,{text,ext,partial,hash}) {
    const known=demoObra.buscar(hash)
    if (known) return {data:known,notes:[]}
    const gantt=hash==='2163c684fc9fdc1e32e78d474199835f796a1e122d0b45967e918a47dea09406'
    const e4=gantt || (text.includes('OB-24,D101,PUE,2026-03-10,IZQ,4') &&
      text.includes('OB-24,D102,PUE,2026-03-11,DER,4'))
    const order=text.match(/\bOC-SIM-\d{3}\b/i)?.[0].toUpperCase()
    const sku=text.match(/Asunto:.*?\/\s*([A-Z]{3})/i)?.[1].toUpperCase()
    const link={order,sku,e4}
    const field = label => text.match(new RegExp('^'+label+'[ :]+(.+)$','im'))?.[1].trim() || ''
    const source = (name+'\n'+text).toLowerCase().replaceAll('_',' ')
    const kind = (/^De:/im.test(text) ? tipos[6] : e4 ? tipos[1] : null) || tipos.find(t => t.toLowerCase() === field('Tipo').toLowerCase()) ||
      tipos[reglas.findIndex(r => r.test(source))] || ''
    const work = (gantt && "OB-24") || field('Obra') || text.match(/\bOB-\d+\b/i)?.[0].toUpperCase() || ''
    const date = text.match(/entrega[^\n]*?(\d{4}-\d\d-\d\d)/i)?.[1] || field('Entrega')
    link.issued = field('Emisión')
    const ref = field('Referencia') || base(name)
    const lines = text.trim().split(/\r?\n/)
    const summary = (e4 && (gantt?'168 tareas · ':'')+'Puertas · D101 el 10 mar y D102 el 11 mar') || field('Resumen') || (ext==='csv' && lines.length>1 ?
      (partial?'Muestra de ':'')+(lines.length-1)+' filas · '+lines[0].slice(0,150) :
      lines.find(l => /entrega en bodega/i.test(l))?.replace(/ el \d{4}-\d\d-\d\d\.?$/i,'.').slice(0,300) || '')
    const data = {kind,work,ref,date,summary}
    const notes = []
    if (!text) notes.push('Sin extracción binaria en la demo. Completa los campos.')
    if (partial && text) notes.push('Lectura parcial. Verifica el contenido.')
    if (new Set(text.match(/\bOB-\d+\b/gi)).size>1) notes.push('Hay varias obras en el documento.')
    return {data,notes,source:link}
  }
  function faltas({kind,work,date,ref,summary},source={}) {
    const errors = []
    if (!kind) errors.push('Indica el tipo.')
    if (!ref.trim()) errors.push('Falta la referencia.')
    if (work!=='OB-24') errors.push(work?'La obra no coincide con OB-24.':'Falta la obra.')
    if (!summary.trim()) errors.push('Falta el resumen.')
    if (date && source.issued && date < source.issued) errors.push('La entrega es anterior a la emisión.')
    if ((kind===tipos[0] || date || (kind===tipos[6] && source.order)) && (!/^\d{4}-\d\d-\d\d$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date))
      errors.push('Indica una fecha de entrega válida.')
    return errors
  }
  async function procesar(file,content,progress) {
    // Progreso simulado del servicio de extracción.
    for (const n of [15,45,75,100]) { await espera(175); progress(n) }
    return extraer(file.name,content)
  }
  return {leer,procesar,extraer,faltas,tipos,clave,ejemplos:demoObra.ejemplos,
    confirmar: items => items.map(({name,data,hash,version,source})=>({name,...data,hash,version,...source}))}
})()
