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

  // Ver la lista de un grupo, pasarla y marcar "Llega tarde".
  usarLista(usuario, grupo, escuela) {
    return this.dirigirEscuela(usuario, escuela) ||
      (usuario.rol === 'monitor' && grupo.monitorIds.includes(usuario.id));
  }
};
