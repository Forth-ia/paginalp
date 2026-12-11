/* Agenda para empresas (getforth.ai) — preguntas del formulario y regla de lead calificado.
   Lo usan el navegador (aprende/lead-form.js con linea "empresas") y el servidor
   (api/_lib/lead.js): cambia aquí las opciones o el criterio y ambos quedan alineados. */
(function (root) {
  'use strict';
  var QUESTIONS = {
    cargo: {
      label: '¿Cuál es su cargo?',
      options: {
        dueno: 'Dueño, socio o CEO',
        gerente: 'Gerente o director',
        lider: 'Líder de un área o equipo',
        otro: 'Otro cargo'
      }
    },
    tamano: {
      label: '¿Cuántas personas trabajan en la empresa?',
      options: {
        '1_10': '1 a 10',
        '11_50': '11 a 50',
        '51_200': '51 a 200',
        '201_mas': 'Más de 200'
      }
    },
    area: {
      label: '¿En qué área quiere aplicar IA primero?',
      options: {
        atencion: 'Atención al cliente',
        ventas: 'Ventas y seguimiento comercial',
        finanzas: 'Finanzas, contabilidad o cartera',
        operaciones: 'Operaciones, inventario o compras',
        personas: 'Recursos humanos o nómina',
        capacitacion: 'Capacitar a nuestro equipo en IA',
        no_claro: 'Todavía no lo tenemos claro'
      }
    },
    inicio: {
      label: '¿Cuándo quieren empezar?',
      options: {
        ya: 'Lo antes posible',
        este_mes: 'Este mes',
        '2_3_meses': 'En los próximos 2-3 meses',
        explorando: 'Por ahora solo estamos explorando'
      }
    }
  };

  // Mismo selector de país que la agenda del programa.
  var COUNTRIES = (root.aprendeQualify && root.aprendeQualify.COUNTRIES) || [
    ['Colombia', '57'], ['México', '52'], ['Argentina', '54'], ['Chile', '56'], ['Perú', '51'],
    ['Ecuador', '593'], ['Venezuela', '58'], ['Uruguay', '598'], ['Paraguay', '595'], ['Bolivia', '591'],
    ['Costa Rica', '506'], ['Panamá', '507'], ['Guatemala', '502'], ['El Salvador', '503'],
    ['Honduras', '504'], ['Nicaragua', '505'], ['República Dominicana', '1'], ['Puerto Rico', '1'],
    ['España', '34'], ['Estados Unidos', '1']
  ];

  // Calificado = quiere empezar en los próximos meses. El diagnóstico es gratis: cargo, tamaño y
  // área no descalifican, son contexto para la llamada y para el agente.
  function qualify(a) {
    return a.inicio !== 'explorando';
  }

  // Prioritario: quien decide (dueño o gerente), empresa de 11 personas o más y quiere empezar ya.
  // Solo ve los horarios de admin@getforth.ai y le llega un aviso por correo al calificar.
  function priority(a) {
    return qualify(a) && (a.cargo === 'dueno' || a.cargo === 'gerente') && a.tamano !== '1_10' &&
      (a.inicio === 'ya' || a.inicio === 'este_mes');
  }

  var api = { QUESTIONS: QUESTIONS, COUNTRIES: COUNTRIES, qualify: qualify, priority: priority, linea: 'empresas' };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.empresasQualify = api;
})(this);
