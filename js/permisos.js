// PERMISOS: qué puede hacer cada rol. Es el único sitio donde se decide.
// datos.js pregunta aquí antes de leer o cambiar cualquier cosa.

const NOMBRES_ROL = {
  admin: 'Administrador',
  coord_actividad: 'Coordinador de la actividad',
  coord_monitores: 'Coordinador de monitores',
  monitor: 'Monitor'
};

const Permisos = {
  esAdmin(usuario) {
    return usuario.rol === 'admin';
  },

  // Crear escuelas, elegir su equipo y dar de alta personas.
  gestionarEscuelas(usuario) {
    return this.esAdmin(usuario);
  },

  // Ver y dirigir una escuela: resumen, grupos, niños y corrección de listas.
  // Los dos coordinadores tienen exactamente los mismos permisos.
  dirigirEscuela(usuario, escuela) {
    return this.esAdmin(usuario) ||
      (usuario.rol === 'coord_actividad' && escuela.coordActividadId === usuario.id) ||
      (usuario.rol === 'coord_monitores' && escuela.coordMonitoresId === usuario.id);
  },

  // Ver la lista de un grupo y pasarla.
  usarLista(usuario, grupo, escuela) {
    return this.dirigirEscuela(usuario, escuela) ||
      this.esMonitorDelGrupo(usuario, grupo);
  },

  // Botón "Llega tarde" de una lista ya guardada: solo sus monitores.
  // Coordinadores y administrador cambian ese estado al corregir la lista.
  esMonitorDelGrupo(usuario, grupo) {
    return usuario.rol === 'monitor' && grupo.monitorIds.includes(usuario.id);
  }
};
