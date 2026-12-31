// PANTALLAS: cada función pide lo que necesita a datos.js y devuelve HTML.
// Los botones llevan data-accion="..." y los formularios data-formulario="...";
// lo que hace cada uno está en app.js.

// Evita que un nombre escrito por alguien se interprete como HTML.
function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function aDate(fecha) {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(a, m - 1, d);
}

// "Miércoles, 30 de diciembre de 2026"
function fechaLarga(fecha) {
  const t = aDate(fecha).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return t[0].toUpperCase() + t.slice(1);
}

// "30/12/2026"
function fechaCorta(fecha) {
  return fecha.split('-').reverse().join('/');
}

function plural(n, uno, varios) {
  return n + ' ' + (n === 1 ? uno : varios);
}

const ICONOS = {
  presente: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  falta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
  tarde: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/></svg>',
  abajo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg>',
  ojo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  persona: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/></svg>',
  telefono: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18h2"/></svg>'
};

function etiqueta(fila) {
  if (!fila.estado) return '<span class="etiqueta sin-marcar">Sin marcar</span>';
  const texto = { presente: 'Presente', falta: 'Falta', tarde: 'Llegó tarde' }[fila.estado];
  return `<span class="etiqueta ${fila.estado}">${ICONOS[fila.estado]}${texto}${fila.hora ? ' · ' + esc(fila.hora) : ''}</span>`;
}

function nombreNino(n) {
  return `<span class="nombre"><strong>${esc(n.nombre)}</strong> <span>${esc(n.apellidos)}</span></span>`;
}

// Tres cifras: han venido, de ellos tarde, y faltas.
function cifras(c) {
  return `<dl class="cifras">
    <div class="presente"><dt>Han venido</dt><dd>${c.vienen}</dd></div>
    <div class="tarde"><dt>Llegaron tarde</dt><dd>${c.tarde}</dd></div>
    <div class="falta"><dt>Faltan</dt><dd>${c.faltas}</dd></div>
  </dl>`;
}

function vacio(titulo, texto, boton) {
  return `<section class="vacio"><h2>${esc(titulo)}</h2><p>${esc(texto)}</p>${boton || ''}</section>`;
}

function textoImpedimento(motivo, inicio, fin) {
  return {
    fecha: 'Esa fecha no es válida.',
    futuro: 'Ese día todavía no ha llegado.',
    antes: 'La escuela empieza el ' + fechaCorta(inicio) + '.',
    despues: 'La escuela terminó el ' + fechaCorta(fin) + '.'
  }[motivo];
}

function volver(ruta, texto) {
  return `<a class="volver" href="#/${ruta}">‹ ${esc(texto)}</a>`;
}

function opcion(valor, texto, elegido) {
  return `<option value="${esc(valor)}"${valor === elegido ? ' selected' : ''}>${esc(texto)}</option>`;
}

const Pantallas = {
  // ---------- Entrada ----------
  async cuentas() {
    const cuentas = await Datos.verCuentas();
    const bloques = [
      ['Administración', cuentas.filter(c => c.rol === 'admin')],
      ['Coordinación', cuentas.filter(c => c.rol.startsWith('coord'))],
      ['Monitores', cuentas.filter(c => c.rol === 'monitor')]
    ];
    return `<div class="entrada-arriba"><button class="desplegable" data-accion="ver-cuentas">Cuentas de prueba ${ICONOS.abajo}</button></div>
      <section class="entrada">
        <p class="marca-web">${ICONOS.presente}pasar lista</p>
        <h1>Iniciar sesión</h1>
        <p class="intro">Prototipo con cuentas inventadas. No escribas aquí tu contraseña real.</p>
        <form data-formulario="entrar">
          <input name="correo" type="email" required placeholder="Correo electrónico" aria-label="Correo electrónico" autocomplete="off" autocapitalize="none" spellcheck="false">
          <div class="clave"><input name="clave" type="password" required placeholder="Contraseña" aria-label="Contraseña" autocomplete="new-password">
            <button type="button" data-accion="ver-clave" aria-label="Mostrar la contraseña" aria-pressed="false">${ICONOS.ojo}</button></div>
          <button type="button" class="enlace" data-accion="olvidada">He olvidado mi contraseña</button>
          <button class="boton principal">Acceder</button>
        </form>
        <hr>
        <button class="boton otra" data-accion="google">${ICONOS.persona}Acceder con Google</button>
        <button class="boton otra" data-accion="telefono">${ICONOS.telefono}Acceder con teléfono</button>
        <p class="registro">¿Aún no tienes cuenta? <button class="enlace" data-accion="registro">Regístrate</button></p>
      </section>
      <section id="cuentas" tabindex="-1"><h2>Cuentas de prueba</h2>
      <p class="intro">Toca una para entrar directamente. También puedes escribir su correo arriba con la contraseña «${CLAVE_PRUEBA}».</p>
      ${bloques.map(([titulo, lista]) => `<h3>${titulo}</h3><ul class="tarjetas">${lista.map(c => `
        <li><button class="tarjeta" data-accion="entrar" data-correo="${esc(c.correo)}">
          <strong>${esc(c.nombre)}</strong>
          <span>${NOMBRES_ROL[c.rol]}${c.grupo ? ' · ' + esc(c.grupo) : ''}</span>
          <span class="correo">${esc(c.correo)}</span>
        </button></li>`).join('')}</ul>`).join('')}</section>
      <section class="aparte">
        <h2>Datos de prueba</h2>
        <p>Deja todo como al principio y borra lo que se haya cambiado en este móvil.</p>
        <button class="boton suave" data-accion="restaurar">Restaurar los datos de prueba</button>
      </section>`;
  },

  async sinSitio(usuario) {
    return usuario.rol === 'monitor'
      ? vacio('Todavía no tienes grupo', 'Cuando un coordinador te asigne a un grupo, aquí verás su lista.')
      : vacio('Todavía no tienes escuela', 'Cuando el administrador te asigne a una escuela, aquí verás sus grupos.');
  },

  // ---------- Lista de un grupo en un día ----------
  async lista(grupoId, fecha, usuario) {
    const l = await Datos.verLista(grupoId, fecha);
    const esMonitor = usuario.rol === 'monitor';
    const atras = !esMonitor ? volver('resumen/' + l.escuelaId + '/' + fecha, 'Todos los grupos')
      : l.esHoy ? '' : volver('dias-grupo/' + grupoId, 'Días anteriores');
    const cabeza = `${atras}<h1>${esc(l.grupo)}</h1><p class="fecha">${l.impedimento === 'fecha' ? '' : fechaLarga(fecha)}</p>`;

    if (l.guardada) {
      return cabeza + cifras(l.cuenta) +
        `<p class="nota">Guardada a las ${esc(l.guardada.hora)} por ${esc(l.guardada.por)}.
          ${esMonitor && l.esHoy ? 'Si llega un niño que faltaba, pulsa «Llega tarde». Para otro cambio, avisa a un coordinador.' : ''}</p>
        <ul class="ninos">${l.filas.map(f => `
          <li class="nino guardado ${f.estado || 'pendiente'}">${nombreNino(f)}${etiqueta(f)}
            ${esMonitor && l.esHoy && f.estado === 'falta' ? `<button class="boton tarde" data-accion="llega-tarde" data-id="${esc(f.ninoId)}" data-nombre="${esc(f.nombre)}">${ICONOS.tarde}Llega tarde</button>` : ''}
            ${l.puedeCorregir ? `<button class="boton suave" data-accion="corregir" data-id="${esc(f.ninoId)}" data-nombre="${esc(f.nombre)}" data-estado="${f.estado || ''}">${f.estado ? 'Corregir' : 'Marcar'}</button>` : ''}
          </li>`).join('')}</ul>`;
    }
    if (l.impedimento) return cabeza + vacio('No se puede pasar lista', textoImpedimento(l.impedimento, l.inicio, l.fin));
    if (!l.puedePasar) return cabeza + vacio('Ese día no se guardó la lista', 'Si hace falta completarla, avisa a un coordinador.');
    if (!l.filas.length) {
      return cabeza + vacio('Este grupo no tiene niños', esMonitor ? 'Avisa a un coordinador para que los añada.' : 'Añádelos para poder pasar lista.',
        esMonitor ? '' : `<a class="boton principal" href="#/grupo/${esc(grupoId)}">Añadir niños</a>`);
    }

    return cabeza + `<p class="nota">Marca a cada niño y pulsa «Guardar» al terminar.</p>
      <ul class="ninos" id="pasar" data-grupo="${esc(grupoId)}" data-fecha="${esc(fecha)}">${l.filas.map(f => `
        <li class="nino" data-nino="${esc(f.ninoId)}">${nombreNino(f)}
          <div class="marcar" role="group" aria-label="${esc(f.nombre + ' ' + f.apellidos)}">
            <button class="marca presente" data-accion="marcar" data-estado="presente" aria-pressed="${l.borrador[f.ninoId] === 'presente'}">${ICONOS.presente}Presente</button>
            <button class="marca falta" data-accion="marcar" data-estado="falta" aria-pressed="${l.borrador[f.ninoId] === 'falta'}">${ICONOS.falta}Falta</button>
            <button class="marca tarde" data-accion="marcar" data-estado="tarde" aria-pressed="${l.borrador[f.ninoId] === 'tarde'}">${ICONOS.tarde}Llega tarde</button>
          </div></li>`).join('')}</ul>
      <div class="barra-guardar"><p id="contador" aria-live="polite"></p>
        <button class="boton principal" id="guardar" data-accion="guardar-lista">Guardar</button></div>`;
  },

  async diasGrupo(grupoId) {
    const dias = await Datos.verDiasDeGrupo(grupoId);
    if (!dias.length) return '<h1>Días anteriores</h1>' + vacio('Aún no hay días guardados', 'Las listas aparecerán aquí a partir del día siguiente.');
    return `<h1>Días anteriores</h1><ul class="tarjetas">${dias.map(d => `
      <li><a class="tarjeta" href="#/lista/${esc(grupoId)}/${d.fecha}"><strong>${fechaLarga(d.fecha)}</strong>
        <span>Han venido ${d.cuenta.vienen} de ${d.cuenta.total}${d.cuenta.tarde ? ' (' + d.cuenta.tarde + ' tarde)' : ''}</span></a></li>`).join('')}</ul>`;
  },

  // ---------- Escuela: coordinadores y administrador ----------
  async resumen(escuelaId, fecha) {
    const r = await Datos.verResumen(escuelaId, fecha);
    const cabeza = `${r.esHoy ? '' : volver('dias/' + escuelaId, 'Días anteriores')}
      <h1>${esc(r.escuela.nombre)}</h1><p class="fecha">${r.impedimento === 'fecha' ? '' : fechaLarga(fecha)}</p>`;
    if (!r.grupos.length) {
      return cabeza + vacio('Esta escuela no tiene grupos', 'Crea el primero para añadir niños y monitores.',
        `<a class="boton principal" href="#/grupos/${esc(escuelaId)}">Crear un grupo</a>`);
    }
    const guardados = r.grupos.filter(g => g.guardada);
    if (r.impedimento && !guardados.length) return cabeza + vacio('No hay listas este día', textoImpedimento(r.impedimento, r.escuela.inicio, r.escuela.fin));
    const total = { vienen: 0, tarde: 0, faltas: 0 };
    guardados.forEach(g => Object.keys(total).forEach(k => { total[k] += g.cuenta[k]; }));
    return cabeza + cifras(total) +
      `<p class="nota">${guardados.length === r.grupos.length ? 'Todos los grupos han guardado su lista.' : 'Listas guardadas: ' + guardados.length + ' de ' + r.grupos.length + '.'}</p>
      <ul class="tarjetas">${r.grupos.map(g => `
        <li><a class="tarjeta ${g.guardada ? 'hecha' : 'por-hacer'}" href="#/lista/${esc(g.id)}/${fecha}">
          <strong>${esc(g.nombre)}</strong>
          <span>${g.monitores.length ? esc(g.monitores.join(', ')) : 'Sin monitor'}</span>
          ${g.guardada
            ? `<span class="mini"><b class="presente">${plural(g.cuenta.vienen, 'ha venido', 'han venido')}</b>${g.cuenta.tarde ? `<b class="tarde">${g.cuenta.tarde} tarde</b>` : ''}<b class="falta">${plural(g.cuenta.faltas, 'falta', 'faltas')}</b>${g.cuenta.sinMarcar ? `<b>${g.cuenta.sinMarcar} sin marcar</b>` : ''}</span>`
            : `<span class="mini"><b>Lista sin guardar · ${plural(g.cuenta.total, 'niño', 'niños')}</b></span>`}
        </a></li>`).join('')}</ul>`;
  },

  async dias(escuelaId) {
    const r = await Datos.verDiasDeEscuela(escuelaId);
    const ayer = sumarDias(Datos.hoy(), -1);
    return `<h1>Días anteriores</h1>
      ${r.escuela.inicio <= ayer ? `<form class="ficha en-linea" data-formulario="ir-a-dia" data-escuela="${esc(escuelaId)}">
        <label>Ir a una fecha<input type="date" name="fecha" required min="${r.escuela.inicio}" max="${ayer < r.escuela.fin ? ayer : r.escuela.fin}"></label>
        <button class="boton suave">Ver ese día</button></form>` : ''}
      ${r.dias.length ? `<ul class="tarjetas">${r.dias.map(d => `
        <li><a class="tarjeta" href="#/resumen/${esc(escuelaId)}/${d.fecha}"><strong>${fechaLarga(d.fecha)}</strong>
          <span>Han venido ${d.cuenta.vienen} de ${d.cuenta.total}${d.cuenta.tarde ? ' (' + d.cuenta.tarde + ' tarde)' : ''} · ${plural(d.listas, 'lista', 'listas')}</span></a></li>`).join('')}</ul>`
        : vacio('Aún no hay días guardados', 'Las listas aparecerán aquí a partir del día siguiente.')}`;
  },

  async grupos(escuelaId) {
    const r = await Datos.verGrupos(escuelaId);
    return `<h1>Grupos</h1><p class="fecha">${esc(r.escuela.nombre)}</p>
      ${r.grupos.length ? `<ul class="tarjetas">${r.grupos.map(g => `
        <li><a class="tarjeta" href="#/grupo/${esc(g.id)}"><strong>${esc(g.nombre)}</strong>
          <span>${plural(g.ninos, 'niño', 'niños')} · ${g.monitores.length ? esc(g.monitores.join(', ')) : 'Sin monitor'}</span></a></li>`).join('')}</ul>`
        : '<p class="nota">Todavía no hay grupos. Crea el primero aquí debajo.</p>'}
      <form class="ficha" data-formulario="crear-grupo" data-escuela="${esc(escuelaId)}">
        <h2>Crear un grupo</h2>
        <label>Nombre del grupo<input name="nombre" required maxlength="40" autocomplete="off"></label>
        <button class="boton principal">Crear grupo</button></form>`;
  },

  async grupo(grupoId) {
    const r = await Datos.verGrupo(grupoId);
    return `${volver('grupos/' + r.escuela.id, 'Grupos')}<h1>${esc(r.grupo.nombre)}</h1>
      <h2>Monitores</h2>
      ${r.monitores.length ? `<form class="ficha" data-formulario="monitores" data-grupo="${esc(grupoId)}">
        <p>Marca todos los que quieras. Cada monitor está en un solo grupo: si marcas a uno de otro grupo, se cambia a este.</p>
        ${r.monitores.map(m => `<label class="casilla"><input type="checkbox" name="monitor" value="${esc(m.id)}"${m.grupoId === grupoId ? ' checked' : ''}>
          <span><strong>${esc(m.nombre)}</strong> ${m.grupoId === grupoId ? 'En este grupo' : m.grupo ? 'Ahora en ' + esc(m.grupo) : 'Sin grupo'}</span></label>`).join('')}
        <button class="boton principal">Guardar monitores</button></form>`
        : '<p class="nota">Esta escuela aún no tiene monitores. Los elige el administrador.</p>'}
      <h2>Niños (${r.ninos.length})</h2>
      ${r.ninos.length ? `<ul class="tarjetas">${r.ninos.map(n => `
        <li><a class="tarjeta fina" href="#/nino/${esc(grupoId)}/${esc(n.id)}"><span><strong>${esc(n.nombre)}</strong> ${esc(n.apellidos)}</span></a></li>`).join('')}</ul>`
        : '<p class="nota">Este grupo aún no tiene niños.</p>'}
      <form class="ficha" data-formulario="anadir-nino" data-grupo="${esc(grupoId)}">
        <h2>Añadir un niño</h2>
        <label>Nombre<input name="nombre" required maxlength="80" autocomplete="off"></label>
        <label>Apellidos<input name="apellidos" required maxlength="80" autocomplete="off"></label>
        <button class="boton principal">Añadir niño</button></form>
      <form class="ficha" data-formulario="pegar-ninos" data-grupo="${esc(grupoId)}">
        <h2>Añadir varios de golpe</h2>
        <label>Un niño por línea, con los apellidos primero y una coma
          <textarea name="texto" rows="5" required placeholder="García López, María José&#10;Ruiz Vela, Tomás"></textarea></label>
        <button class="boton principal">Añadir todos</button></form>
      <form class="ficha" data-formulario="renombrar-grupo" data-grupo="${esc(grupoId)}">
        <h2>Cambiar el nombre del grupo</h2>
        <label>Nombre del grupo<input name="nombre" required maxlength="40" value="${esc(r.grupo.nombre)}" autocomplete="off"></label>
        <button class="boton suave">Cambiar nombre</button></form>
      ${r.sePuedeQuitar ? `<button class="boton peligro" data-accion="quitar-grupo" data-id="${esc(grupoId)}" data-escuela="${esc(r.escuela.id)}">Quitar este grupo</button>` : ''}`;
  },

  async nino(grupoId, ninoId) {
    const r = await Datos.verGrupo(grupoId);
    const n = r.ninos.find(x => x.id === ninoId);
    if (!n) return volver('grupo/' + grupoId, r.grupo.nombre) + vacio('Este niño ya no está en el grupo', 'Puede que se haya cambiado de grupo o quitado.');
    return `${volver('grupo/' + grupoId, r.grupo.nombre)}<h1>${esc(n.nombre)} ${esc(n.apellidos)}</h1>
      <form class="ficha" data-formulario="cambiar-nino" data-id="${esc(ninoId)}">
        <label>Nombre<input name="nombre" required maxlength="80" value="${esc(n.nombre)}" autocomplete="off"></label>
        <label>Apellidos<input name="apellidos" required maxlength="80" value="${esc(n.apellidos)}" autocomplete="off"></label>
        <label>Grupo<select name="grupo">${[r.grupo, ...r.otrosGrupos].map(g => opcion(g.id, g.nombre, grupoId)).join('')}</select></label>
        <button class="boton principal">Guardar cambios</button></form>
      <section class="aparte"><h2>Quitar del grupo</h2>
        <p>Dejará de salir en las listas nuevas. Seguirá apareciendo en las ya guardadas.</p>
        <button class="boton peligro" data-accion="quitar-nino" data-id="${esc(ninoId)}" data-nombre="${esc(n.nombre)}" data-grupo="${esc(grupoId)}">Quitar a ${esc(n.nombre)}</button></section>`;
  },

  // ---------- Administrador ----------
  async escuelas() {
    const escuelas = await Datos.verEscuelas();
    return `<h1>Escuelas</h1>
      ${escuelas.length ? escuelas.map(e => `<section class="ficha">
        <h2>${esc(e.nombre)}</h2>
        <p>${esc(e.temporada)} · del ${fechaCorta(e.inicio)} al ${fechaCorta(e.fin)}</p>
        <dl class="equipo"><dt>Coordinador de la actividad</dt><dd>${esc(e.coordActividad || 'Sin elegir')}</dd>
          <dt>Coordinador de monitores</dt><dd>${esc(e.coordMonitores || 'Sin elegir')}</dd>
          <dt>Equipo</dt><dd>${plural(e.monitorIds.length, 'monitor', 'monitores')}, ${plural(e.grupos, 'grupo', 'grupos')}</dd></dl>
        <a class="boton principal" href="#/resumen/${esc(e.id)}/${Datos.hoy()}">Ver listas y grupos</a>
        <a class="boton suave" href="#/escuela/${esc(e.id)}">Cambiar datos y equipo</a>
      </section>`).join('') : vacio('No hay escuelas', 'Crea la primera para empezar.')}
      <a class="boton principal" href="#/escuela/nueva">Crear una escuela</a>`;
  },

  async escuela(id) {
    const nueva = id === 'nueva';
    const personas = await Datos.verPersonas();
    const e = nueva ? { nombre: '', temporada: '', inicio: '', fin: '', coordActividadId: '', coordMonitoresId: '', monitorIds: [] }
      : (await Datos.verEscuelas()).find(x => x.id === id);
    if (!e) throw new Error('No se ha encontrado esa escuela.');
    const libre = p => !p.escuelaId || p.escuelaId === id;
    const selector = (nombre, titulo, rol, actual) => {
      const libres = personas.filter(p => p.rol === rol && libre(p));
      return `<label>${titulo}<select name="${nombre}">${opcion('', 'Sin elegir', actual || '')}${libres.map(p => opcion(p.id, p.nombre, actual)).join('')}</select></label>
        ${libres.length ? '' : '<p class="nota">No queda nadie libre para este puesto.</p>'}`;
    };
    const monitores = personas.filter(p => p.rol === 'monitor');
    return `${volver('escuelas', 'Escuelas')}<h1>${nueva ? 'Crear una escuela' : esc(e.nombre)}</h1>
      <p class="nota">¿Falta alguien? Añádelo antes en <a href="#/personas">Personas</a>.</p>
      <form class="ficha" data-formulario="escuela" data-id="${nueva ? '' : esc(id)}">
        <label>Nombre de la escuela<input name="nombre" required maxlength="80" value="${esc(e.nombre)}" autocomplete="off"></label>
        <label>Temporada<select name="temporada" required>${opcion('', 'Elige una', e.temporada)}${['Verano', 'Pascua', 'Navidad'].map(t => opcion(t, t, e.temporada)).join('')}</select></label>
        <label>Primer día<input type="date" name="inicio" required value="${esc(e.inicio)}"></label>
        <label>Último día<input type="date" name="fin" required value="${esc(e.fin)}"></label>
        ${selector('coordActividadId', 'Coordinador de la actividad', 'coord_actividad', e.coordActividadId)}
        ${selector('coordMonitoresId', 'Coordinador de monitores', 'coord_monitores', e.coordMonitoresId)}
        <fieldset><legend>Monitores</legend>${monitores.map(m => `
          <label class="casilla"><input type="checkbox" name="monitor" value="${esc(m.id)}"${e.monitorIds.includes(m.id) ? ' checked' : ''}${libre(m) ? '' : ' disabled'}>
            <span><strong>${esc(m.nombre)}</strong> ${libre(m) ? '' : 'Ya está en ' + esc(m.escuela)}</span></label>`).join('') || '<p>No hay monitores dados de alta.</p>'}</fieldset>
        <button class="boton principal">${nueva ? 'Crear escuela' : 'Guardar cambios'}</button></form>`;
  },

  async personas() {
    const personas = await Datos.verPersonas();
    return `<h1>Personas</h1>
      <form class="ficha" data-formulario="crear-persona"><h2>Añadir una persona</h2>
        <label>Nombre<input name="nombre" required maxlength="80" autocomplete="off"></label>
        <label>Qué hará<select name="rol" required>${opcion('', 'Elige una opción', '')}${['monitor', 'coord_actividad', 'coord_monitores', 'admin'].map(r => opcion(r, NOMBRES_ROL[r])).join('')}</select></label>
        <button class="boton principal">Añadir persona</button></form>
      <h2>Dadas de alta (${personas.length})</h2>
      <ul class="tarjetas">${personas.map(p => `<li class="tarjeta quieta"><strong>${esc(p.nombre)}</strong>
        <span>${NOMBRES_ROL[p.rol]}${p.rol === 'admin' ? '' : ' · ' + esc(p.escuela || 'Sin escuela')}</span><span class="correo">${esc(p.correo)}</span></li>`).join('')}</ul>`;
  }
};
