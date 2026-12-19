// Datos sintéticos OB-24. Respuestas del mock de extracción para los PDF y CSV
// de reagenda/output, identificados por SHA256SUMS, nunca por el nombre.
const demoObra = (() => {
  const ordenes = [
    ['a1fcf6cd1f106c7b3b81753fd9b40f9763533825e3bd52a4365c78080404a224','2026-02-27','44 EMP, 196 LIJ, 23 LAT y 21 ASE'],
    ['d13b4fdb8401a41f1f9f2b852e329c2b7a574d54cf8978468f6305f8575d2f42','2026-03-02','242 cajas de azulejos y 104 ADH'],
    ['6af0ddbba6635778f3f23332680a25d764ea9452ffa13a5c05452cfe9bd408b9','2026-03-05','456 SPC y 374 GUA'],
    ['534d584c12aa40e55955f0aa0e032aff587c77d34574a3645b129a219dcfc5c5','2026-03-05','22 BAN'],
    ['80f1503c1b006f1e353c9aec23eda255832d580ccccb4621e6a33ece28fd0f9d','2026-03-10','48 kits izquierdos y 40 derechos'],
    ['26b81a987c3552b706a9934309c8dcddfa419ab59a2e2eaf6a0599a6b46c74cb','2026-04-13','4 ESP']
  ]
  function buscar(hash) {
    const i = ordenes.findIndex(([h])=>h===hash)
    if (i<0) return null
    const [,date,description] = ordenes[i]
    return {kind:'Orden de compra',work:'OB-24',ref:'OC-SIM-00'+(i+1),date,
      summary:description+' · Proveedor P'+(i+1)}
  }
  function ejemplos() {
    const oc = buscar(ordenes[4][0])
    return [
      new File(['Obra: OB-24\nReferencia: '+oc.ref+'\nResumen: '+oc.summary+'\nEntrega: '+oc.date],oc.ref+'.txt'),
      new File(['obra,depto,partida,fecha,material,cantidad\nOB-24,D101,PUE,2026-03-10,IZQ,4\nOB-24,D102,PUE,2026-03-11,DER,4'],'Carta Gantt.csv'),
      new File(['De: SIM Bosque\nAsunto: OC-SIM-005 / IZQ / atraso\nSe retrasó el mecanizado izquierdo. El lote derecho sigue confirmado. Entrega en bodega de 48 kit el 2026-03-11.'],'Correo proveedor.txt')
    ]
  }
  function cruce(items) {
    for (const mail of items.filter(x=>x.kind==='Correo de proveedor' && x.date)) {
      const oc=items.find(x=>x.kind==='Orden de compra' && x.ref===mail.order && x.date)
      if (oc && mail.date>oc.date) {
        const days=Math.round((Date.parse(mail.date)-Date.parse(oc.date))/86400000)
        const e4=oc.ref==='OC-SIM-005' && mail.sku==='IZQ' && oc.date==='2026-03-10' &&
          mail.date==='2026-03-11' && items.some(x=>x.kind==='Carta Gantt' && x.e4)
        return {mail,oc,days,e4}
      }
    }
  }
  return {buscar,ejemplos,cruce}
})()
