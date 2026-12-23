// DOS ESCENAS CON DOS MOMENTOS CADA UNA. -web-1.8, 23-12-2026-
//
// El scroll decide el momento; el cambio lo hace la hoja de estilos, con su propio tiempo. Por eso se ve igual
// bajando lento, de un salto con el teclado o subiendo: nunca queda a medio camino, y el titulo que sale se va
// antes de que entre el otro.
//
// Con movimiento reducido, sin JavaScript o en una pantalla muy baja -un telefono de lado-, los dos momentos
// quedan uno debajo del otro, completos y quietos.
//
// EL ESTADO INICIAL VIENE EN EL HTML: el primer momento a la vista y la clase «vivo» en <html>, puesta antes de pintar.
// Aca solo se mantiene. Y el relevo animado -clase «relevo»- es para quien baja mirando: en un salto grande -un enlace,
// recargar a mitad de pagina, volver atras- la escena se pone de una vez en su lugar, sin pasar por los de al medio.

const CAMBIO = 0.5
const PASOS = [0.12, 0.24, 0.36, 0.46]
const MARCAS = [0.57, 0.67, 0.79]
const ALTO_MINIMO = 560

export function iniciarMomentos() {
  const secciones = [...document.querySelectorAll('[data-momentos]')]
  if (!secciones.length) return
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const bucles = armarBucles(reducido)
  const partes = secciones.map((el) => ({
    el,
    momentos: [...el.querySelectorAll('.momento')],
    huecos: [...el.querySelectorAll('.hueco')],
    preguntas: [...el.querySelectorAll('.tp-preguntas > div')],
    avance: [...el.querySelectorAll('.tp-avance i')],
    clave: ''
  }))
  const raiz = document.documentElement
  let vivo = false
  let yPrevio = null

  function avanceDe(el) {
    const caja = el.getBoundingClientRect()
    return Math.min(1, Math.max(0, -caja.top / Math.max(1, caja.height - window.innerHeight)))
  }

  function poner(parte, momento, paso, marcas) {
    const clave = `${momento}-${paso}-${marcas}`
    if (parte.clave === clave) return
    parte.clave = clave
    parte.el.dataset.momento = momento
    parte.el.dataset.marcas = marcas
    parte.momentos.forEach((m, i) => m.classList.toggle('activo', i + 1 === momento))
    parte.huecos.forEach((h) => {
      h.classList.toggle('vacio', +h.dataset.n > paso)
      h.classList.toggle('activa', +h.dataset.n === paso)
    })
    const pregunta = Math.min(4, paso)
    parte.preguntas.forEach((q) => q.classList.toggle('ver', +q.dataset.n === pregunta))
    parte.avance.forEach((a, i) => a.classList.toggle('lleno', i < pregunta))
    bucles.revisar()
  }

  function mirar() {
    if (!vivo) return
    const y = window.scrollY
    raiz.classList.toggle('relevo', yPrevio !== null && Math.abs(y - yPrevio) < window.innerHeight * 0.5)
    yPrevio = y
    for (const parte of partes) {
      const p = avanceDe(parte.el)
      poner(parte, p < CAMBIO ? 1 : 2, 1 + PASOS.filter((x) => p >= x).length, MARCAS.filter((x) => p >= x).length)
    }
  }

  function medir() {
    vivo = !reducido && window.innerHeight >= ALTO_MINIMO
    // Antes: la clase iba en cada escena y recien aca, con sitio.js ya cargado.
    raiz.classList.toggle('vivo', vivo)
    yPrevio = null
    for (const parte of partes) {
      if (!vivo) { poner(parte, 0, 5, 3); parte.momentos.forEach((m) => m.classList.add('activo')) }
    }
    mirar()
    bucles.revisar()
  }

  // Con el teclado: si el foco cae en un enlace del momento que no se ve, la pagina va a ese momento.
  for (const parte of partes) {
    parte.el.addEventListener('focusin', (ev) => {
      const i = parte.momentos.findIndex((m) => m.contains(ev.target))
      if (!vivo || i < 0 || parte.momentos[i].classList.contains('activo')) return
      const arriba = parte.el.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: arriba + (i ? 0.8 : 0.2) * (parte.el.offsetHeight - window.innerHeight), behavior: 'instant' })
    })
  }

  window.addEventListener('scroll', mirar, { passive: true })
  window.addEventListener('resize', medir)
  medir()
}

// LAS LECTURAS EN VIDEO: la aplicacion leyendo, sin sonido. No se piden hasta que la escena esta cerca, corren solo
// mientras se ven y se pueden detener. Con movimiento reducido queda la imagen quieta.
function armarBucles(reducido) {
  const videos = [...document.querySelectorAll('[data-bucle]')]
  const boton = document.querySelector('[data-pausa]')
  const cerca = new Set()
  const visibles = new Set()
  let detenido = reducido

  function revisar() {
    for (const v of videos) {
      const momento = v.closest('.momento')
      const debe = visibles.has(v) && !detenido && (!momento || momento.classList.contains('activo'))
      if (debe && v.paused) {
        if (!v.src) v.src = v.dataset.src
        const r = v.play()
        // Si el navegador no deja correrlo solo -ahorro de bateria-, queda la imagen.
        if (r) r.catch((e) => console.info('Sigo: la lectura queda quieta.', e.name))
      } else if (!debe && !v.paused) v.pause()
    }
  }
  const alAcercarse = (v) => {
    if (cerca.has(v)) return
    cerca.add(v)
    v.poster = v.dataset.poster
  }
  if ('IntersectionObserver' in window) {
    const lejos = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { alAcercarse(e.target); lejos.unobserve(e.target) } }), { rootMargin: '900px 0px' })
    const vista = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) visibles.add(e.target); else visibles.delete(e.target) })
      revisar()
    }, { threshold: 0.2 })
    videos.forEach((v) => { lejos.observe(v); vista.observe(v) })
  } else videos.forEach(alAcercarse)
  // Al primer movimiento se piden las imagenes que faltan: quien salta directo a una escena la encuentra puesta.
  window.addEventListener('scroll', () => {
    videos.forEach(alAcercarse)
    document.querySelectorAll('.poster, .camara-otra img').forEach((i) => { i.loading = 'eager' })
  }, { passive: true, once: true })

  if (boton) {
    boton.hidden = reducido
    boton.addEventListener('click', () => {
      detenido = !detenido
      boton.classList.toggle('detenido', detenido)
      boton.setAttribute('aria-label', detenido ? boton.dataset.seguir : boton.dataset.parar)
      revisar()
    })
  }
  return { revisar }
}
