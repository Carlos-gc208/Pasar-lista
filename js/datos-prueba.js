// DATOS DE PRUEBA. Todas las personas de este archivo son inventadas.

// La misma contraseña para todas las cuentas. No protege nada: solo sirve para
// enseñar la pantalla de entrada. Las de verdad se guardarán cifradas en el servidor.
const CLAVE_PRUEBA = 'demo';

// "Álex Moreno" -> "alex.moreno@prueba.example" (.example no existe en Internet)
function correoPrueba(nombre) {
  return nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '') + '@prueba.example';
}

// Convierte una fecha en texto AAAA-MM-DD usando la hora del móvil.
function fechaATexto(d) {
  const dos = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate());
}

function sumarDias(fecha, dias) {
  const [a, m, d] = fecha.split('-').map(Number);
  return fechaATexto(new Date(a, m - 1, d + dias));
}

// Los últimos días de lunes a viernes anteriores a la fecha indicada.
function diasLaborablesAnteriores(fecha, cuantos) {
  const dias = [];
  let f = fecha;
  while (dias.length < cuantos) {
    f = sumarDias(f, -1);
    const [a, m, d] = f.split('-').map(Number);
    const diaSemana = new Date(a, m - 1, d).getDay();
    if (diaSemana !== 0 && diaSemana !== 6) dias.push(f);
  }
  return dias;
}

function crearDatosPrueba() {
  const hoy = fechaATexto(new Date());
  const mes = Number(hoy.slice(5, 7));
  const temporada = mes === 12 || mes === 1 ? 'Navidad' : mes === 3 || mes === 4 ? 'Pascua' : 'Verano';

  const usuarios = [
    { id: 'u1', nombre: 'Elena Robles', rol: 'admin' },
    { id: 'u2', nombre: 'Marcos Vidal', rol: 'coord_actividad' },
    { id: 'u3', nombre: 'Nuria Campos', rol: 'coord_monitores' },
    { id: 'u4', nombre: 'Álex Moreno', rol: 'monitor' },
    { id: 'u5', nombre: 'Sara Pons', rol: 'monitor' },
    { id: 'u6', nombre: 'Iván Soler', rol: 'monitor' },
    { id: 'u7', nombre: 'Lucía Ferrer', rol: 'monitor' },
    { id: 'u8', nombre: 'Dani Prieto', rol: 'monitor' }
  ].map(u => ({ ...u, correo: correoPrueba(u.nombre) }));

  const escuelas = [{
    id: 'e1', nombre: 'Escuela Los Almendros', temporada,
    inicio: sumarDias(hoy, -10), fin: sumarDias(hoy, 21),
    coordActividadId: 'u2', coordMonitoresId: 'u3',
    monitorIds: ['u4', 'u5', 'u6', 'u7', 'u8']
  }];

  const grupos = ['Búhos', 'Delfines', 'Linces', 'Nutrias', 'Zorros'].map((nombre, i) => ({
    id: 'g' + (i + 1), escuelaId: 'e1', nombre, monitorIds: ['u' + (i + 4)]
  }));

  const nombres = ('Adrián Aitana Bruno Carla Diego Emma Gael Inés Hugo Julia ' +
    'Abril Biel Candela Darío Elsa Fabio Gala Héctor Irene Jorge ' +
    'Alma Berta César Clara Enzo Eva Guille Hanna Izan Jana ' +
    'Aroa Blanca Celia Dylan Erik Fátima Gonzalo Helena Ismael Kira ' +
    'Ainhoa Álvaro Cloe David Elia Félix Greta Iker Leo Mara').split(' ');
  const apellidos = ('Alonso Blasco Cano Durán Esteve Fuentes Gil Herrero Ibáñez Jurado ' +
    'Lara Marín Navarro Ortiz Pastor Quiles Rey Santos Torres Vega').split(' ');
  const ninos = nombres.map((nombre, i) => ({
    id: 'n' + (i + 1), grupoId: 'g' + (Math.floor(i / 10) + 1), nombre,
    apellidos: apellidos[(i * 7) % 20] + ' ' + apellidos[(i * 3 + 5 + Math.floor(i / 20)) % 20],
    activo: true
  }));

  // Tres días anteriores ya guardados, con algunas faltas y retrasos.
  const listas = [];
  const marcas = [];
  diasLaborablesAnteriores(hoy, 3).forEach((fecha, d) => {
    grupos.forEach((grupo, g) => {
      const listaId = 'l' + (listas.length + 1);
      listas.push({ id: listaId, grupoId: grupo.id, fecha, guardadaPorId: grupo.monitorIds[0], hora: '12:0' + (g + 1) });
      ninos.filter(n => n.grupoId === grupo.id).forEach((nino, i) => {
        let estado = 'presente';
        if (i === (g + d * 3) % 10 || (g === 2 && i === 9)) estado = 'falta';
        if (i === (g * 2 + d + 4) % 10 && (g + d) % 2 === 0) estado = 'tarde';
        marcas.push({ listaId, ninoId: nino.id, estado, hora: estado === 'tarde' ? '12:' + (25 + g * 4) : null });
      });
    });
  });

  return { version: 2, usuarios, escuelas, grupos, ninos, listas, marcas, borradores: {}, siguienteId: 1000 };
}
