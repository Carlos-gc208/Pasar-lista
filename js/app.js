// ARRANQUE: decide qué pantalla toca según la dirección (#/...) y qué hace
// cada botón. No lee ni guarda nada por su cuenta: todo pasa por datos.js.

const $ = selector => document.querySelector(selector);
let usuario = null;
let turno = 0;          // evita que una pantalla lenta tape a otra más nueva
let marcas = {};        // lo marcado en la lista que se está pasando

// ---------- Avisos y preguntas ----------

function avisar(texto, esError) {
  const caja = $('#aviso');
  caja.textContent = texto;
  caja.className = 'visible' + (esError ? ' error' : '');
  clearTimeout(avisar.reloj);
  avisar.reloj = setTimeout(() => { caja.className = ''; }, 3000);
}

// Muestra una pregunta con botones. Devuelve el valor elegido, o null si se cancela.
function preguntar(titulo, texto, opciones, cerrar = 'Cancelar') {
  const d = $('#dialogo');
  d.innerHTML = `<h2 id="dialogo-titulo">${esc(titulo)}</h2><p>${esc(texto)}</p>
    ${opciones.map((o, i) => `<button class="boton ${o.clase || 'principal'}" data-opcion="${i}">${esc(o.texto)}</button>`).join('')}
    <button class="boton suave" data-opcion="no">${esc(cerrar)}</button>`;
  return new Promise(resolver => {
    let elegido = null;
    d.onclick = e => {
      const boton = e.target.closest('[data-opcion]');
      if (!boton) return;
      elegido = boton.dataset.opcion === 'no' ? null : opciones[boton.dataset.opcion].valor;
      d.close();
    };
    d.onclose = () => resolver(elegido);
    d.showModal();
  });
}

function confirmar(titulo, texto, boton, clase) {
  return preguntar(titulo, texto, [{ texto: boton, valor: true, clase }]);
}

function informar(titulo, texto) {
  return preguntar(titulo, texto, [], 'Entendido');
}

// ---------- Navegación ----------

function ir(ruta) {
  if (location.hash === '#/' + ruta) return pintar();
  location.hash = '#/' + ruta;
}

// Pantalla inicial de cada rol.
async function rutaInicial() {
  if (usuario.rol === 'admin') return 'escuelas';
  const sitio = await Datos.verMiSitio();
  if (usuario.rol === 'monitor') return sitio.grupoId ? 'lista/' + sitio.grupoId + '/' + Datos.hoy() : 'sin-sitio';
  return sitio.escuelaId ? 'resumen/' + sitio.escuelaId + '/' + Datos.hoy() : 'sin-sitio';
}

function pintarPantalla([nombre, a, b]) {
  switch (nombre) {
    case 'sin-sitio': return Pantallas.sinSitio(usuario);
    case 'lista': return Pantallas.lista(a, b, usuario);
    case 'dias-grupo': return Pantallas.diasGrupo(a);
    case 'resumen': return Pantallas.resumen(a, b);
    case 'dias': return Pantallas.dias(a);
    case 'grupos': return Pantallas.grupos(a);
    case 'grupo': return Pantallas.grupo(a);
    case 'nino': return Pantallas.nino(a, b);
    case 'escuelas': return Pantallas.escuelas();
    case 'escuela': return Pantallas.escuela(a);
    case 'personas': return Pantallas.personas();
    default: throw new Error('Esta pantalla no existe.');
  }
}

// Menú de cada rol. El administrador tiene además el de la escuela que mira.
async function menu(partes) {
  const [nombre, a, b] = partes;
  const hoy = Datos.hoy();
  const enlaces = [];
  if (usuario.rol === 'monitor') {
    const { grupoId } = await Datos.verMiSitio();
    if (grupoId) {
      enlaces.push(['lista/' + grupoId + '/' + hoy, 'Hoy', nombre === 'lista' && b === hoy]);
      enlaces.push(['dias-grupo/' + grupoId, 'Días anteriores', nombre === 'dias-grupo' || (nombre === 'lista' && b !== hoy)]);
    }
    return enlaces;
  }
  let escuelaId = (await Datos.verMiSitio()).escuelaId;
  if (usuario.rol === 'admin') {
    enlaces.push(['escuelas', 'Escuelas', ['escuelas', 'escuela'].includes(nombre)]);
    escuelaId = null;
    if (['resumen', 'dias', 'grupos'].includes(nombre)) escuelaId = a;
    if (nombre === 'lista') escuelaId = (await Datos.verLista(a, b)).escuelaId;
    if (['grupo', 'nino'].includes(nombre)) escuelaId = (await Datos.verGrupo(a)).escuela.id;
    if (!escuelaId) enlaces.push(['personas', 'Personas', nombre === 'personas']);
  }
  if (escuelaId) {
    const esDia = nombre === 'resumen' || nombre === 'lista';
    enlaces.push(['resumen/' + escuelaId + '/' + hoy, 'Hoy', esDia && b === hoy]);
    enlaces.push(['dias/' + escuelaId, 'Días anteriores', nombre === 'dias' || (esDia && b !== hoy)]);
    enlaces.push(['grupos/' + escuelaId, 'Grupos', ['grupos', 'grupo', 'nino'].includes(nombre)]);
  }
  return enlaces;
}

async function pintar() {
  const miTurno = ++turno;
  let html, cabecera = '';
  try {
    usuario = await Datos.usuarioActual();
    if (!usuario) {
      html = await Pantallas.cuentas();
    } else {
      const ruta = location.hash.slice(2);
      if (!ruta || (ruta === 'sin-sitio' && await rutaInicial() !== ruta)) {
        return location.replace('#/' + await rutaInicial());
      }
      const partes = ruta.split('/').map(decodeURIComponent);
      let enlaces;
      try {
        html = await pintarPantalla(partes);
        enlaces = await menu(partes);
      } catch (error) {
        html = vacio('No puedes ver esta pantalla', error.message, '<button class="boton principal" data-accion="inicio">Ir a mi inicio</button>');
        enlaces = [];
      }
      cabecera = `<div class="cuenta"><p><strong>${esc(usuario.nombre)}</strong><span>${NOMBRES_ROL[usuario.rol]}</span></p>
          <button data-accion="salir">Cambiar de cuenta</button></div>
        ${enlaces.length ? `<nav aria-label="Menú">${enlaces.map(([r, t, activo]) => `<a href="#/${esc(r)}"${activo ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>` : ''}`;
    }
  } catch (error) {
    console.error(error);
    html = vacio('No se han podido abrir los datos', 'Comprueba que el navegador permite guardar datos y que no estás en modo privado.');
  }
  if (miTurno !== turno) return;
  $('#cabecera').innerHTML = cabecera;
  $('#contenido').innerHTML = html;
  if ($('#pasar')) {
    marcas = {};
    document.querySelectorAll('#pasar .marca[aria-pressed="true"]').forEach(b => {
      marcas[b.closest('[data-nino]').dataset.nino] = b.dataset.estado;
    });
    actualizarContador();
  }
}

// Hace un cambio, avisa y vuelve a pintar. Si falla, enseña el motivo.
async function hacer(cambio, mensaje, rutaDespues) {
  try {
    const resultado = await cambio();
    if (rutaDespues) ir(typeof rutaDespues === 'function' ? rutaDespues(resultado) : rutaDespues);
    else await pintar();
    avisar(typeof mensaje === 'function' ? mensaje(resultado) : mensaje);
  } catch (error) {
    avisar(error.message, true);
  }
}

// ---------- Pasar lista ----------

function actualizarContador() {
  const total = document.querySelectorAll('#pasar [data-nino]').length;
  const faltan = total - Object.keys(marcas).length;
  $('#contador').textContent = faltan ? 'Te ' + (faltan === 1 ? 'queda 1 niño' : 'quedan ' + faltan + ' niños') + ' por marcar' : 'Todos marcados';
  $('#guardar').disabled = faltan > 0;
}

// ---------- Entrada ----------

async function entrarCon(correo, clave) {
  try {
    await Datos.entrar(correo, clave);
    usuario = await Datos.usuarioActual();
    ir(await rutaInicial());
    scrollTo(0, 0);
  } catch (error) {
    avisar(error.message, true);
  }
}

// ---------- Botones ----------

const ACCIONES = {
  entrar: d => entrarCon(d.correo, CLAVE_PRUEBA),
  'ver-cuentas'() {
    $('#cuentas').scrollIntoView();
    $('#cuentas').focus({ preventScroll: true });
  },
  'ver-clave'(d, boton) {
    const campo = $('[name="clave"]');
    const mostrar = campo.type === 'password';
    campo.type = mostrar ? 'text' : 'password';
    boton.setAttribute('aria-pressed', mostrar);
  },
  olvidada: () => informar('Contraseña de prueba', 'Todas las cuentas de prueba usan la contraseña «' + CLAVE_PRUEBA + '». Recuperarla por correo llegará con el servidor.'),
  google: () => informar('Todavía no disponible', 'Entrar con Google necesita el servidor. En el prototipo, usa una cuenta de prueba.'),
  telefono: () => informar('Todavía no disponible', 'Entrar con el teléfono necesita el servidor. En el prototipo, usa una cuenta de prueba.'),
  registro: () => informar('Las cuentas las crea el administrador', 'En el prototipo, usa una de las cuentas de prueba.'),
  async salir() {
    await Datos.salir();
    history.replaceState(null, '', '#/');
    await pintar();
    scrollTo(0, 0);
  },
  async inicio() {
    ir(await rutaInicial());
  },
  async restaurar() {
    if (await confirmar('¿Restaurar los datos de prueba?', 'Se borrará todo lo que se haya cambiado en este móvil.', 'Sí, restaurar', 'peligro')) {
      await hacer(() => Datos.restaurarDatosPrueba(), 'Datos de prueba restaurados');
    }
  },
  async marcar(d, boton) {
    const fila = boton.closest('[data-nino]');
    marcas[fila.dataset.nino] = d.estado;
    fila.querySelectorAll('.marca').forEach(b => b.setAttribute('aria-pressed', b === boton));
    actualizarContador();
    const { grupo, fecha } = $('#pasar').dataset;
    try { await Datos.guardarBorrador(grupo, fecha, marcas); } catch (error) { avisar(error.message, true); }
  },
  async 'guardar-lista'() {
    const { grupo, fecha } = $('#pasar').dataset;
    const valores = Object.values(marcas);
    const cuantos = estado => valores.filter(v => v === estado).length;
    const cierre = usuario.rol === 'monitor' ? ' Después de guardar no podrás cambiarla, solo marcar «Llega tarde» si aparece alguien que faltaba.' : '';
    if (await confirmar('¿Guardar la lista?', plural(cuantos('presente'), 'presente', 'presentes') + ', ' + plural(cuantos('falta'), 'falta', 'faltas') + ' y ' + plural(cuantos('tarde'), 'llega tarde', 'llegan tarde') + '.' + cierre, 'Sí, guardar')) {
      await hacer(() => Datos.guardarLista(grupo, fecha, { ...marcas }), 'Lista guardada');
      scrollTo(0, 0);
    }
  },
  async 'llega-tarde'(d) {
    const [, grupo, fecha] = location.hash.slice(2).split('/');
    if (await confirmar('¿' + d.nombre + ' ha llegado tarde?', 'Contará como que ha venido y se apuntará la hora. Si te equivocas, tendrá que corregirlo un coordinador.', 'Sí, ha llegado tarde', 'tarde')) {
      await hacer(() => Datos.marcarLlegaTarde(grupo, fecha, d.id), d.nombre + ': llegada tarde apuntada');
    }
  },
  async corregir(d) {
    const [, grupo, fecha] = location.hash.slice(2).split('/');
    const opciones = [
      { texto: 'Presente', valor: 'presente', clase: 'presente' },
      { texto: 'Falta', valor: 'falta', clase: 'peligro' },
      { texto: 'Llegó tarde', valor: 'tarde', clase: 'tarde' }
    ].filter(o => o.valor !== d.estado);
    const estado = await preguntar('Corregir a ' + d.nombre, d.estado ? 'Ahora consta como ' + { presente: 'presente', falta: 'falta', tarde: 'llegada tarde' }[d.estado] + '. Cambiar a:' : 'Todavía no tiene marca. Poner:', opciones);
    if (estado) await hacer(() => Datos.corregirMarca(grupo, fecha, d.id, estado), 'Marca de ' + d.nombre + ' corregida');
  },
  async 'quitar-nino'(d) {
    if (await confirmar('¿Quitar a ' + d.nombre + '?', 'Dejará de salir en las listas nuevas.', 'Sí, quitar', 'peligro')) {
      await hacer(() => Datos.quitarNino(d.id), d.nombre + ' ya no está en el grupo', 'grupo/' + d.grupo);
    }
  },
  async 'quitar-grupo'(d) {
    if (await confirmar('¿Quitar este grupo?', 'Está vacío y no tiene listas guardadas.', 'Sí, quitar', 'peligro')) {
      await hacer(() => Datos.quitarGrupo(d.id), 'Grupo quitado', 'grupos/' + d.escuela);
    }
  }
};

// ---------- Formularios ----------

// "Apellidos, Nombre" por línea. Sin coma no se sabe dónde acaba el nombre.
function leerNinosPegados(texto) {
  return texto.split('\n').map(l => l.trim()).filter(Boolean).map(linea => {
    const partes = linea.split(/[,;\t]/).map(p => p.trim()).filter(Boolean);
    if (partes.length !== 2) throw new Error('Revisa esta línea: «' + linea + '». Escríbela así: Apellidos, Nombre');
    return { apellidos: partes[0], nombre: partes[1] };
  });
}

const FORMULARIOS = {
  entrar: f => entrarCon(f.get('correo'), f.get('clave')),
  'ir-a-dia': (f, d) => ir('resumen/' + d.escuela + '/' + f.get('fecha')),
  'crear-grupo': (f, d) => hacer(() => Datos.crearGrupo(d.escuela, f.get('nombre')), 'Grupo creado', id => 'grupo/' + id),
  'renombrar-grupo': (f, d) => hacer(() => Datos.renombrarGrupo(d.grupo, f.get('nombre')), 'Nombre cambiado'),
  monitores: (f, d) => hacer(() => Datos.asignarMonitores(d.grupo, f.getAll('monitor')), 'Monitores guardados'),
  'anadir-nino': (f, d) => hacer(() => Datos.anadirNinos(d.grupo, [{ nombre: f.get('nombre'), apellidos: f.get('apellidos') }]),
    n => n ? 'Niño añadido' : 'Ese niño ya estaba en el grupo'),
  'pegar-ninos': (f, d) => hacer(async () => {
    const nuevos = leerNinosPegados(f.get('texto'));
    return { total: nuevos.length, anadidos: await Datos.anadirNinos(d.grupo, nuevos) };
  }, r => plural(r.anadidos, 'niño añadido', 'niños añadidos') + (r.total > r.anadidos ? '. ' + plural(r.total - r.anadidos, 'ya estaba', 'ya estaban') : '')),
  'cambiar-nino': (f, d) => hacer(() => Datos.cambiarNino(d.id, { nombre: f.get('nombre'), apellidos: f.get('apellidos'), grupoId: f.get('grupo') }),
    'Cambios guardados', 'grupo/' + f.get('grupo')),
  'crear-persona': f => hacer(() => Datos.crearPersona(f.get('nombre'), f.get('rol')), 'Persona añadida'),
  escuela: (f, d) => hacer(() => Datos.guardarEscuela(d.id || null, { ...Object.fromEntries(f), monitorIds: f.getAll('monitor') }),
    d.id ? 'Cambios guardados' : 'Escuela creada', 'escuelas')
};

document.addEventListener('click', e => {
  const boton = e.target.closest('[data-accion]');
  if (boton) ACCIONES[boton.dataset.accion](boton.dataset, boton);
});

document.addEventListener('submit', e => {
  const form = e.target.closest('[data-formulario]');
  if (!form) return;
  e.preventDefault();
  FORMULARIOS[form.dataset.formulario](new FormData(form), form.dataset);
});

window.addEventListener('hashchange', async () => { await pintar(); scrollTo(0, 0); });

// Si la web se queda abierta hasta el día siguiente, al volver se abre la lista nueva.
let ultimoDia = Datos.hoy();
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || ultimoDia === Datos.hoy()) return;
  ultimoDia = Datos.hoy();
  if (usuario) ir(await rutaInicial());
});

pintar();
