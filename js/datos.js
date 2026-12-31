// ACCESO A DATOS: el único archivo que usa localStorage.
//
// Todas las funciones públicas son asíncronas (se usan con await). Cuando haya
// servidor, se cambia el interior de cada una por un fetch() y las pantallas
// siguen igual. El servidor tendrá que repetir las comprobaciones de permisos.

const Datos = (() => {
  const CLAVE_DATOS = 'pasarLista.datos';
  const CLAVE_SESION = 'pasarLista.cuenta';

  // ---------- Funciones internas ----------

  function escribir(bd) {
    localStorage.setItem(CLAVE_DATOS, JSON.stringify(bd));
  }

  function leer() {
    const texto = localStorage.getItem(CLAVE_DATOS);
    if (texto) {
      try {
        const bd = JSON.parse(texto);
        if (bd.version === 2) return bd;
      } catch (e) { /* datos estropeados: se vuelven a crear abajo */ }
    }
    const nueva = crearDatosPrueba();
    escribir(nueva);
    return nueva;
  }

  function nuevoId(bd, letra) {
    bd.siguienteId += 1;
    return letra + bd.siguienteId;
  }

  function hoy() {
    return fechaATexto(new Date());
  }

  function horaActual() {
    return new Date().toTimeString().slice(0, 5);
  }

  function exigir(condicion, mensaje) {
    if (!condicion) throw new Error(mensaje || 'No tienes permiso para ver o hacer esto.');
  }

  function buscar(tabla, id) {
    const fila = tabla.find(x => x.id === id);
    exigir(fila, 'No se ha encontrado lo que buscabas.');
    return fila;
  }

  function sesion(bd) {
    const usuario = bd.usuarios.find(u => u.id === localStorage.getItem(CLAVE_SESION));
    exigir(usuario, 'Elige una cuenta para entrar.');
    return usuario;
  }

  // Abre la base de datos y comprueba que la cuenta dirige esa escuela.
  function abrirEscuela(escuelaId) {
    const bd = leer();
    const escuela = buscar(bd.escuelas, escuelaId);
    exigir(Permisos.dirigirEscuela(sesion(bd), escuela));
    return { bd, escuela };
  }

  // Igual, a partir de un grupo: para cambiar el grupo o sus niños.
  function abrirGrupo(grupoId) {
    const grupo = buscar(leer().grupos, grupoId);
    const { bd, escuela } = abrirEscuela(grupo.escuelaId);
    return { bd, escuela, grupo: buscar(bd.grupos, grupoId) };
  }

  // Abre la lista de un grupo: aquí también pueden entrar sus monitores.
  function abrirLista(grupoId, fecha) {
    const bd = leer();
    const usuario = sesion(bd);
    const grupo = buscar(bd.grupos, grupoId);
    const escuela = buscar(bd.escuelas, grupo.escuelaId);
    exigir(Permisos.usarLista(usuario, grupo, escuela));
    const lista = bd.listas.find(l => l.grupoId === grupoId && l.fecha === fecha) || null;
    return { bd, usuario, grupo, escuela, lista, dirige: Permisos.dirigirEscuela(usuario, escuela) };
  }

  function porNombre(a, b) {
    return (a.nombre + ' ' + (a.apellidos || '')).localeCompare(b.nombre + ' ' + (b.apellidos || ''), 'es');
  }

  function ninosActivos(bd, grupoId) {
    return bd.ninos.filter(n => n.grupoId === grupoId && n.activo).sort(porNombre);
  }

  // Los niños de una lista con su marca. En una lista guardada salen los que
  // había ese día; si hoy se añade un niño después de guardar, sale sin marcar.
  function filasDeLista(bd, grupo, fecha, lista) {
    const fila = (nino, marca) => ({
      ninoId: nino.id, nombre: nino.nombre, apellidos: nino.apellidos,
      estado: marca ? marca.estado : null, hora: marca ? marca.hora : null
    });
    if (!lista) return ninosActivos(bd, grupo.id).map(n => fila(n, null));

    const filas = bd.marcas.filter(m => m.listaId === lista.id)
      .map(m => fila(buscar(bd.ninos, m.ninoId), m));
    if (fecha === hoy()) {
      const listasDeHoy = bd.listas.filter(l => l.fecha === fecha).map(l => l.id);
      const yaMarcados = new Set(bd.marcas.filter(m => listasDeHoy.includes(m.listaId)).map(m => m.ninoId));
      ninosActivos(bd, grupo.id).filter(n => !yaMarcados.has(n.id)).forEach(n => filas.push(fila(n, null)));
    }
    return filas.sort(porNombre);
  }

  // Quien llega tarde cuenta como que ha venido.
  function contar(filas) {
    const cuantos = estado => filas.filter(f => f.estado === estado).length;
    const presentes = cuantos('presente');
    const tarde = cuantos('tarde');
    return { total: filas.length, presentes, tarde, vienen: presentes + tarde, faltas: cuantos('falta'), sinMarcar: cuantos(null) };
  }

  // Devuelve por qué no se puede pasar lista en una fecha, o null si se puede.
  function impedimento(escuela, fecha) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return 'fecha';
    if (fecha > hoy()) return 'futuro';
    if (fecha < escuela.inicio) return 'antes';
    if (fecha > escuela.fin) return 'despues';
    return null;
  }

  function nombresMonitores(bd, grupo) {
    return grupo.monitorIds.map(id => buscar(bd.usuarios, id).nombre);
  }

  const ESTADOS = ['presente', 'falta', 'tarde'];

  function limpiar(texto, que) {
    const limpio = String(texto || '').trim().replace(/\s+/g, ' ');
    exigir(limpio, 'Falta ' + que + '.');
    exigir(limpio.length <= 80, 'El texto es demasiado largo.');
    return limpio;
  }

  // La escuela en la que ya trabaja una persona (en el prototipo, solo una).
  function escuelaDePersona(bd, usuarioId) {
    return bd.escuelas.find(e =>
      e.coordActividadId === usuarioId || e.coordMonitoresId === usuarioId || e.monitorIds.includes(usuarioId)) || null;
  }

  // ---------- Funciones que usan las pantallas ----------

  return {
    hoy,

    // Cuentas
    async verCuentas() {
      const bd = leer();
      return bd.usuarios.map(u => {
        const grupo = bd.grupos.find(g => g.monitorIds.includes(u.id));
        const escuela = escuelaDePersona(bd, u.id);
        return { ...u, grupo: grupo ? grupo.nombre : null, escuela: escuela ? escuela.nombre : null };
      });
    },

    async usuarioActual() {
      const id = localStorage.getItem(CLAVE_SESION);
      return leer().usuarios.find(u => u.id === id) || null;
    },

    // Lo que se escribe solo se compara: no se guarda ni se envía a ningún sitio.
    async entrar(correo, clave) {
      const usuario = leer().usuarios.find(u => u.correo === String(correo).trim().toLowerCase());
      exigir(usuario && clave === CLAVE_PRUEBA, 'El correo o la contraseña no son correctos.');
      localStorage.setItem(CLAVE_SESION, usuario.id);
    },

    async salir() {
      localStorage.removeItem(CLAVE_SESION);
    },

    async restaurarDatosPrueba() {
      escribir(crearDatosPrueba());
      localStorage.removeItem(CLAVE_SESION);
    },

    // Dónde trabaja la cuenta: { escuelaId, grupoId }
    async verMiSitio() {
      const bd = leer();
      const usuario = sesion(bd);
      const escuela = escuelaDePersona(bd, usuario.id);
      const grupo = bd.grupos.find(g => g.monitorIds.includes(usuario.id));
      return { escuelaId: escuela ? escuela.id : null, grupoId: grupo ? grupo.id : null };
    },

    // Listas
    async verLista(grupoId, fecha) {
      const { bd, usuario, grupo, escuela, lista, dirige } = abrirLista(grupoId, fecha);
      const filas = filasDeLista(bd, grupo, fecha, lista);
      return {
        grupoId, grupo: grupo.nombre, monitores: nombresMonitores(bd, grupo),
        escuelaId: escuela.id, escuela: escuela.nombre, inicio: escuela.inicio, fin: escuela.fin,
        fecha, esHoy: fecha === hoy(), impedimento: impedimento(escuela, fecha),
        guardada: lista ? { por: buscar(bd.usuarios, lista.guardadaPorId).nombre, hora: lista.hora } : null,
        filas, cuenta: contar(filas),
        puedeCorregir: dirige && !!lista,
        puedePasar: !lista && !impedimento(escuela, fecha) && (dirige || fecha === hoy()),
        borrador: bd.borradores[usuario.id + '|' + grupoId + '|' + fecha] || {}
      };
    },

    // Guarda lo marcado a medias, por si el móvil cierra la página.
    async guardarBorrador(grupoId, fecha, marcas) {
      const { bd, usuario } = abrirLista(grupoId, fecha);
      bd.borradores[usuario.id + '|' + grupoId + '|' + fecha] = marcas;
      escribir(bd);
    },

    // marcas: { idDelNiño: 'presente', 'falta' o 'tarde' }
    async guardarLista(grupoId, fecha, marcas) {
      const { bd, usuario, grupo, escuela, lista, dirige } = abrirLista(grupoId, fecha);
      exigir(!lista, 'Esta lista ya está guardada.');
      exigir(!impedimento(escuela, fecha), 'No se puede pasar lista en esa fecha.');
      exigir(dirige || fecha === hoy(), 'Solo puedes pasar la lista de hoy.');
      const ninos = ninosActivos(bd, grupo.id);
      exigir(ninos.length > 0, 'Este grupo no tiene niños.');
      exigir(ninos.every(n => ESTADOS.includes(marcas[n.id])), 'Quedan niños sin marcar.');

      const nueva = { id: nuevoId(bd, 'l'), grupoId, fecha, guardadaPorId: usuario.id, hora: horaActual() };
      bd.listas.push(nueva);
      ninos.forEach(n => bd.marcas.push({ listaId: nueva.id, ninoId: n.id, estado: marcas[n.id], hora: null }));
      Object.keys(bd.borradores).filter(c => c.endsWith('|' + grupoId + '|' + fecha)).forEach(c => delete bd.borradores[c]);
      escribir(bd);
    },

    // Para el niño que aparece después de guardar la lista. Solo el monitor,
    // el mismo día y si constaba como falta. Guarda la hora a la que se marca.
    async marcarLlegaTarde(grupoId, fecha, ninoId) {
      const { bd, usuario, grupo, lista } = abrirLista(grupoId, fecha);
      exigir(Permisos.esMonitorDelGrupo(usuario, grupo), 'Solo el monitor usa este botón. Tú puedes corregir la marca.');
      exigir(lista, 'Esta lista todavía no está guardada.');
      exigir(fecha === hoy(), 'Solo se puede marcar "Llega tarde" el mismo día.');
      const marca = bd.marcas.find(m => m.listaId === lista.id && m.ninoId === ninoId);
      exigir(marca && marca.estado === 'falta', 'Solo se puede usar en un niño marcado como falta.');
      marca.estado = 'tarde';
      marca.hora = horaActual();
      escribir(bd);
    },

    // Corrección de una lista guardada: solo coordinadores y administrador.
    async corregirMarca(grupoId, fecha, ninoId, estado) {
      const { bd, grupo, lista, dirige } = abrirLista(grupoId, fecha);
      exigir(dirige);
      exigir(lista, 'Esta lista todavía no está guardada.');
      exigir(ESTADOS.includes(estado), 'Esa marca no es válida.');
      const fila = filasDeLista(bd, grupo, fecha, lista).find(f => f.ninoId === ninoId);
      exigir(fila, 'Ese niño no está en esta lista.');
      const marca = bd.marcas.find(m => m.listaId === lista.id && m.ninoId === ninoId);
      if (marca) Object.assign(marca, { estado, hora: null });
      else bd.marcas.push({ listaId: lista.id, ninoId, estado, hora: null });
      escribir(bd);
    },

    // Resumen de todos los grupos de una escuela en una fecha.
    async verResumen(escuelaId, fecha) {
      const { bd, escuela } = abrirEscuela(escuelaId);
      const grupos = bd.grupos.filter(g => g.escuelaId === escuelaId).sort(porNombre).map(g => {
        const lista = bd.listas.find(l => l.grupoId === g.id && l.fecha === fecha) || null;
        return {
          id: g.id, nombre: g.nombre, monitores: nombresMonitores(bd, g),
          guardada: lista ? lista.hora : null, cuenta: contar(filasDeLista(bd, g, fecha, lista))
        };
      });
      return { escuela, fecha, esHoy: fecha === hoy(), impedimento: impedimento(escuela, fecha), grupos };
    },

    // Días con listas guardadas, del más reciente al más antiguo (sin contar hoy).
    async verDiasDeGrupo(grupoId) {
      const { bd, grupo } = abrirLista(grupoId, hoy());
      return bd.listas.filter(l => l.grupoId === grupoId && l.fecha < hoy())
        .sort((a, b) => b.fecha.localeCompare(a.fecha))
        .map(l => ({ fecha: l.fecha, cuenta: contar(filasDeLista(bd, grupo, l.fecha, l)) }));
    },

    async verDiasDeEscuela(escuelaId) {
      const { bd, escuela } = abrirEscuela(escuelaId);
      const grupos = bd.grupos.filter(g => g.escuelaId === escuelaId);
      const dias = {};
      bd.listas.filter(l => l.fecha < hoy()).forEach(l => {
        const grupo = grupos.find(g => g.id === l.grupoId);
        if (!grupo) return;
        const dia = dias[l.fecha] = dias[l.fecha] || { fecha: l.fecha, listas: 0, filas: [] };
        dia.listas += 1;
        dia.filas.push(...filasDeLista(bd, grupo, l.fecha, l));
      });
      return {
        escuela, totalGrupos: grupos.length,
        dias: Object.values(dias).sort((a, b) => b.fecha.localeCompare(a.fecha))
          .map(d => ({ fecha: d.fecha, listas: d.listas, cuenta: contar(d.filas) }))
      };
    },

    // Grupos y niños
    async verGrupos(escuelaId) {
      const { bd, escuela } = abrirEscuela(escuelaId);
      return {
        escuela,
        grupos: bd.grupos.filter(g => g.escuelaId === escuelaId).sort(porNombre).map(g => ({
          id: g.id, nombre: g.nombre, monitores: nombresMonitores(bd, g), ninos: ninosActivos(bd, g.id).length
        }))
      };
    },

    async verGrupo(grupoId) {
      const { bd, escuela, grupo } = abrirGrupo(grupoId);
      const ninos = ninosActivos(bd, grupoId);
      return {
        escuela, grupo, ninos,
        monitores: escuela.monitorIds.map(id => {
          const u = buscar(bd.usuarios, id);
          const actual = bd.grupos.find(g => g.monitorIds.includes(id));
          return { id, nombre: u.nombre, grupoId: actual ? actual.id : null, grupo: actual ? actual.nombre : null };
        }).sort(porNombre),
        otrosGrupos: bd.grupos.filter(g => g.escuelaId === escuela.id && g.id !== grupoId).sort(porNombre),
        sePuedeQuitar: ninos.length === 0 && !bd.listas.some(l => l.grupoId === grupoId)
      };
    },

    async crearGrupo(escuelaId, nombre) {
      const { bd } = abrirEscuela(escuelaId);
      const limpio = limpiar(nombre, 'el nombre del grupo');
      exigir(!bd.grupos.some(g => g.escuelaId === escuelaId && g.nombre.toLowerCase() === limpio.toLowerCase()), 'Ya hay un grupo con ese nombre.');
      const grupo = { id: nuevoId(bd, 'g'), escuelaId, nombre: limpio, monitorIds: [] };
      bd.grupos.push(grupo);
      escribir(bd);
      return grupo.id;
    },

    async renombrarGrupo(grupoId, nombre) {
      const { bd, grupo } = abrirGrupo(grupoId);
      const limpio = limpiar(nombre, 'el nombre del grupo');
      exigir(!bd.grupos.some(g => g.escuelaId === grupo.escuelaId && g.id !== grupoId && g.nombre.toLowerCase() === limpio.toLowerCase()), 'Ya hay un grupo con ese nombre.');
      grupo.nombre = limpio;
      escribir(bd);
    },

    // Un grupo admite varios monitores; cada monitor está en un solo grupo.
    async asignarMonitores(grupoId, monitorIds) {
      const { bd, escuela, grupo } = abrirGrupo(grupoId);
      exigir(monitorIds.every(id => escuela.monitorIds.includes(id)), 'Ese monitor no es de esta escuela.');
      bd.grupos.forEach(g => { g.monitorIds = g.monitorIds.filter(id => !monitorIds.includes(id)); });
      grupo.monitorIds = [...monitorIds];
      escribir(bd);
    },

    async quitarGrupo(grupoId) {
      const { bd } = abrirGrupo(grupoId);
      exigir(!bd.ninos.some(n => n.grupoId === grupoId && n.activo) && !bd.listas.some(l => l.grupoId === grupoId),
        'Solo se puede quitar un grupo sin niños y sin listas guardadas.');
      bd.grupos = bd.grupos.filter(g => g.id !== grupoId);
      escribir(bd);
    },

    // nuevos: [{ nombre, apellidos }]. Devuelve cuántos se han añadido.
    async anadirNinos(grupoId, nuevos) {
      const { bd } = abrirGrupo(grupoId);
      const clave = n => (n.nombre + ' ' + n.apellidos).toLowerCase();
      const existentes = new Set(ninosActivos(bd, grupoId).map(clave));
      let anadidos = 0;
      nuevos.forEach(n => {
        const nino = { nombre: limpiar(n.nombre, 'el nombre'), apellidos: limpiar(n.apellidos, 'los apellidos de ' + n.nombre) };
        if (existentes.has(clave(nino))) return;
        existentes.add(clave(nino));
        bd.ninos.push({ id: nuevoId(bd, 'n'), grupoId, ...nino, activo: true });
        anadidos += 1;
      });
      escribir(bd);
      return anadidos;
    },

    async cambiarNino(ninoId, { nombre, apellidos, grupoId }) {
      const { bd, escuela } = abrirGrupo(buscar(leer().ninos, ninoId).grupoId);
      exigir(buscar(bd.grupos, grupoId).escuelaId === escuela.id, 'Ese grupo no es de esta escuela.');
      const nino = buscar(bd.ninos, ninoId);
      nino.nombre = limpiar(nombre, 'el nombre');
      nino.apellidos = limpiar(apellidos, 'los apellidos');
      nino.grupoId = grupoId;
      escribir(bd);
    },

    // No se borra: deja de estar activo y sigue saliendo en los días anteriores.
    async quitarNino(ninoId) {
      const { bd } = abrirGrupo(buscar(leer().ninos, ninoId).grupoId);
      buscar(bd.ninos, ninoId).activo = false;
      escribir(bd);
    },

    // Escuelas y personas: solo administrador
    async verEscuelas() {
      const bd = leer();
      exigir(Permisos.gestionarEscuelas(sesion(bd)));
      const nombre = id => id ? buscar(bd.usuarios, id).nombre : null;
      return bd.escuelas.map(e => ({
        ...e, coordActividad: nombre(e.coordActividadId), coordMonitores: nombre(e.coordMonitoresId),
        grupos: bd.grupos.filter(g => g.escuelaId === e.id).length
      }));
    },

    async verPersonas() {
      const bd = leer();
      exigir(Permisos.gestionarEscuelas(sesion(bd)));
      return bd.usuarios.map(u => {
        const escuela = escuelaDePersona(bd, u.id);
        return { ...u, escuelaId: escuela ? escuela.id : null, escuela: escuela ? escuela.nombre : null };
      }).sort(porNombre);
    },

    async crearPersona(nombre, rol) {
      const bd = leer();
      exigir(Permisos.gestionarEscuelas(sesion(bd)));
      exigir(NOMBRES_ROL[rol], 'Elige qué hará esta persona.');
      const id = nuevoId(bd, 'u');
      const limpio = limpiar(nombre, 'el nombre');
      let correo = correoPrueba(limpio);
      if (correo.startsWith('@') || bd.usuarios.some(u => u.correo === correo)) correo = id + correo;
      bd.usuarios.push({ id, nombre: limpio, rol, correo });
      escribir(bd);
    },

    // Con id cambia la escuela; sin id crea una nueva. Devuelve el id.
    async guardarEscuela(id, datos) {
      const bd = leer();
      exigir(Permisos.gestionarEscuelas(sesion(bd)));
      const escuela = id ? buscar(bd.escuelas, id) : { id: nuevoId(bd, 'e') };
      const nombre = limpiar(datos.nombre, 'el nombre de la escuela');
      exigir(['Verano', 'Pascua', 'Navidad'].includes(datos.temporada), 'Elige la temporada.');
      exigir(datos.inicio && datos.fin, 'Faltan las fechas.');
      exigir(datos.inicio <= datos.fin, 'La fecha de fin es anterior a la de inicio.');
      const comprobar = (usuarioId, rol) => {
        const u = buscar(bd.usuarios, usuarioId);
        const otra = escuelaDePersona(bd, usuarioId);
        exigir(u.rol === rol, u.nombre + ' no puede ocupar ese puesto.');
        exigir(!otra || otra.id === escuela.id, u.nombre + ' ya está en otra escuela.');
      };
      if (datos.coordActividadId) comprobar(datos.coordActividadId, 'coord_actividad');
      if (datos.coordMonitoresId) comprobar(datos.coordMonitoresId, 'coord_monitores');
      datos.monitorIds.forEach(m => comprobar(m, 'monitor'));

      Object.assign(escuela, {
        nombre, temporada: datos.temporada, inicio: datos.inicio, fin: datos.fin,
        coordActividadId: datos.coordActividadId || null, coordMonitoresId: datos.coordMonitoresId || null,
        monitorIds: [...datos.monitorIds]
      });
      if (!id) bd.escuelas.push(escuela);
      // Quien deja la escuela deja también su grupo.
      bd.grupos.filter(g => g.escuelaId === escuela.id).forEach(g => {
        g.monitorIds = g.monitorIds.filter(m => escuela.monitorIds.includes(m));
      });
      escribir(bd);
      return escuela.id;
    }
  };
})();
