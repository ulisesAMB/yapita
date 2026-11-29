// ===== PERSONAJES DE YAPITA: dibujos SVG con expresiones, perfiles y frases =====
// Expresiones: normal · feliz · enojado · sorpresa · triste · risa

const PERSONAJES = [
  { id: 'justita', nombre: 'Doña Justita', titulo: 'La casera de la mesa', color: '#f6c343',
    personalidad: 'Tierna y amable… hasta que le tocan la olla. Ahí se vuelve prepotente y graciosa.',
    frase: '¡Pasito, pasito, wawita! Pero no me toques mi olla, ¿ya?' },
  { id: 'teresa', nombre: 'Maria Galindo', titulo: 'Activista de la cocina', color: '#8e5bd6',
    personalidad: 'Graciosa pero peleona por lo justo. Es la que más grita y nadie le gana un debate.',
    frase: '¡Esta receta también es de lucha, compañeras!' },
  { id: 'vale', nombre: 'Sarah Andrea', titulo: 'Tiktoker de las recetas', color: '#ff8fb1',
    personalidad: 'Gritona, fresca y divertida. Graba todo y hace reír a la mesa entera.',
    frase: '¡Holaaa, mis amores! Hoy cocinamos en vivoooo 📱' },
  { id: 'tono', nombre: ' Carlos Marquina', titulo: 'Comunicador del barrio', color: '#4f8ee8',
    personalidad: 'El más divertido y carismático. Sarcástico, narra cada jugada como noticiero.',
    frase: 'Última hora: yo gano y ustedes lloran. Adelante, estudios.' },
  { id: 'nico', nombre: 'Kaplex', titulo: 'Youtuber de pocas palabras', color: '#2a9d8f',
    personalidad: 'Reservado. Habla poco, pero cuando habla, todos escuchan.',
    frase: '…' },
  { id: 'chalo', nombre: 'Kencha Medina', titulo: 'Empresario con mala suerte', color: '#e76f51',
    personalidad: 'Sarcástico, pícaro y con chistes de doble sentido. La vida le pega, pero él se ríe.',
    frase: 'Tengo una empresa, un maletín… y cero suerte. ¡Pero mucho sabor!' },
];

let _svgN = 0;
function caraSVG(expr) {
  const ojo = (x) => {
    switch (expr) {
      case 'feliz': return `<path d="M${x - 4} 48 q4 -5 8 0" stroke="#2b1a10" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
      case 'risa': return `<path d="M${x - 4} 47 q4 4 8 0" stroke="#2b1a10" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
      case 'sorpresa': return `<circle cx="${x}" cy="47" r="4" fill="#fff" stroke="#2b1a10" stroke-width="1.2"/><circle cx="${x}" cy="47" r="2.2" fill="#2b1a10"/>`;
      default: return `<ellipse cx="${x}" cy="47.5" rx="2.6" ry="3.3" fill="#2b1a10"/><circle cx="${x + .9}" cy="46.3" r=".9" fill="#fff"/>`;
    }
  };
  const ceja = {
    enojado: `<path d="M37 40 L46 43 M63 40 L54 43" stroke="#2b1a10" stroke-width="2.4" stroke-linecap="round"/>`,
    triste: `<path d="M37 42 L46 39.5 M63 42 L54 39.5" stroke="#2b1a10" stroke-width="2" stroke-linecap="round"/>`,
    sorpresa: `<path d="M37 38 q4.5 -3 9 0 M54 38 q4.5 -3 9 0" stroke="#2b1a10" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  }[expr] || `<path d="M38 41 q4 -2 8 0 M54 41 q4 -2 8 0" stroke="#2b1a10" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  const boca = {
    feliz: `<path d="M43 58 q7 8 14 0 z" fill="#8a2b2b"/><path d="M45 59.5 q5 3 10 0" stroke="#fff" stroke-width="1.6" fill="none"/>`,
    risa: `<path d="M41 56 q9 13 18 0 z" fill="#8a2b2b"/><path d="M46 62 q4 3 8 0 z" fill="#e76f7c"/>`,
    enojado: `<rect x="43" y="58" width="14" height="5" rx="2" fill="#fff" stroke="#2b1a10" stroke-width="1.3"/><path d="M43 60.5 h14" stroke="#2b1a10" stroke-width=".8"/>`,
    sorpresa: `<ellipse cx="50" cy="60" rx="3.6" ry="4.6" fill="#8a2b2b"/>`,
    triste: `<path d="M44 62 q6 -5 12 0" stroke="#2b1a10" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  }[expr] || `<path d="M44 58 q6 5 12 0" stroke="#2b1a10" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  const extra = expr === 'triste' ? `<path d="M60 51 q2 4 0 6 q-2 -2 0 -6" fill="#7cc8ff"/>`
    : expr === 'risa' ? `<path d="M35 50 q-2 4 0 6 q2 -2 0 -6 M65 50 q2 4 0 6 q-2 -2 0 -6" fill="#7cc8ff"/>`
    : expr === 'enojado' ? `<path d="M68 33 l4 -4 m-2 6 l5 -1 m-6 -3 l1 -5" stroke="#e63946" stroke-width="1.8" stroke-linecap="round"/>` : '';
  return ojo(42) + ojo(58) + ceja + boca + extra;
}

function personajeSVG(id, expr = 'normal') {
  const n = ++_svgN, P = PERSONAJES.find(p => p.id === id) || PERSONAJES[0];
  const piel = { justita: '#c98a5a', teresa: '#b9784f', vale: '#e7a77e', tono: '#d29a6e', nico: '#c8875b', chalo: '#dba277' }[id];
  const cabeza = (extraAtras = '', extraFrente = '') => `${extraAtras}
    <rect x="45" y="62" width="10" height="10" fill="${piel}"/>
    <ellipse cx="50" cy="50" rx="19" ry="21.5" fill="${piel}"/>
    <ellipse cx="31.5" cy="51" rx="3" ry="4.5" fill="${piel}"/><ellipse cx="68.5" cy="51" rx="3" ry="4.5" fill="${piel}"/>
    <circle cx="38" cy="55" r="3.6" fill="#ff7a7a" opacity=".35"/><circle cx="62" cy="55" r="3.6" fill="#ff7a7a" opacity=".35"/>
    <path d="M49 50 q-2 5 1 6" stroke="#8a5a3a" stroke-width="1.3" fill="none" stroke-linecap="round"/>
    ${caraSVG(expr)}${extraFrente}`;
  let cuerpo = '', pelo = '', frente = '', fondo = '';
  switch (id) {
    case 'justita':
      fondo = `<path d="M33 46 q-4 22 -2 44 h6 q-2 -22 2 -44z M67 46 q4 22 2 44 h-6 q2 -22 -2 -44z" fill="#1d1410"/>
               <circle cx="33" cy="90" r="2.6" fill="#e63946"/><circle cx="67" cy="90" r="2.6" fill="#e63946"/>`;
      cuerpo = `<path d="M14 100 q2 -26 36 -28 q34 2 36 28z" fill="#c1121f"/>
        <path d="M20 88 q30 -12 60 0" stroke="#f6c343" stroke-width="3" fill="none"/><path d="M18 93 q32 -12 64 0" stroke="#2a9d8f" stroke-width="3" fill="none"/>
        <path d="M17 98 q33 -12 66 0" stroke="#8338ec" stroke-width="3" fill="none"/><circle cx="50" cy="80" r="3" fill="#f6c343"/>`;
      pelo = `<path d="M31 46 q0 -20 19 -21 q19 1 19 21 q-6 -10 -19 -11 q-13 1 -19 11z" fill="#1d1410"/>
        <ellipse cx="50" cy="27" rx="25" ry="4.5" fill="#4a2f1c"/><path d="M38 27 q0 -17 12 -17 q12 0 12 17z" fill="#5b3a22"/>
        <path d="M38 23 h24" stroke="#2b1a10" stroke-width="2.5"/>`;
      frente = `<circle cx="31" cy="57" r="2" fill="#f6c343"/><circle cx="69" cy="57" r="2" fill="#f6c343"/>`;
      break;
    case 'teresa':
      cuerpo = `<path d="M14 100 q2 -26 36 -28 q34 2 36 28z" fill="#2f5d3a"/>
        <path d="M36 72 l14 14 l14 -14z" fill="#8e5bd6"/><path d="M44 74 l6 18 l6 -18z" fill="#2ec4b6"/>
        <circle cx="26" cy="90" r="4" fill="#f6c343"/><rect x="66" y="86" width="9" height="7" rx="1" fill="#e63946"/>`;
      pelo = `<path d="M30 52 q-3 -26 20 -27 q22 0 21 25 q-4 -6 -6 -14 q-8 6 -24 2 q-5 6 -11 14z" fill="#140d0a"/>
        <path d="M31 33 q19 -12 38 0 l-2 4 q-17 -9 -34 0z" fill="#8e5bd6"/>`;
      frente = `<g transform="translate(70 66) rotate(-25)"><path d="M0 0 l16 -7 v18 z" fill="#d9d9d9" stroke="#555" stroke-width="1"/><rect x="-5" y="-1" width="6" height="7" rx="1.5" fill="#555"/></g>`;
      break;
    case 'vale':
      fondo = [[30, 38, 10], [36, 26, 10], [50, 22, 11], [64, 26, 10], [70, 38, 10], [27, 52, 8], [73, 52, 8]]
        .map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? '#ff5d8f' : '#4cc9f0'}"/>`).join('');
      cuerpo = `<path d="M14 100 q2 -26 36 -28 q34 2 36 28z" fill="#ffd166"/><path d="M38 76 q12 8 24 0" stroke="#ef476f" stroke-width="3" fill="none"/>`;
      pelo = `<path d="M31 46 q2 -18 19 -19 q17 1 19 19 q-8 -8 -19 -9 q-11 1 -19 9z" fill="#ff5d8f"/>
        <path d="M29 48 q0 -28 21 -28 q21 0 21 28" stroke="#222" stroke-width="3.5" fill="none"/>
        <rect x="24" y="44" width="9" height="14" rx="4" fill="#4cc9f0" stroke="#222" stroke-width="1.5"/><rect x="67" y="44" width="9" height="14" rx="4" fill="#4cc9f0" stroke="#222" stroke-width="1.5"/>`;
      frente = `<circle cx="42" cy="47.5" r="6" fill="none" stroke="#222" stroke-width="1.6"/><circle cx="58" cy="47.5" r="6" fill="none" stroke="#222" stroke-width="1.6"/><path d="M48 47 h4" stroke="#222" stroke-width="1.6"/>
        <g transform="translate(70 70) rotate(15)"><rect width="11" height="19" rx="2.5" fill="#222"/><rect x="1.5" y="2" width="8" height="13" rx="1" fill="#7df9ff"/></g>`;
      break;
    case 'tono':
      cuerpo = `<path d="M14 100 q2 -26 36 -28 q34 2 36 28z" fill="#8b5e34"/>
        <path d="M24 82 v18 M34 77 v23 M66 77 v23 M76 82 v18 M16 90 h68" stroke="#5c3a1c" stroke-width="1.5"/>
        <path d="M42 72 l8 10 l8 -10z" fill="#fff"/><path d="M48 76 l2 16 l2 -16z" fill="#e63946"/>`;
      pelo = `<path d="M31 47 q-2 -22 19 -23 q19 0 20 18 q-9 -9 -22 -8 q-9 1 -17 13z" fill="#1d1410"/><path d="M44 26 q10 -3 22 6" stroke="#3a2a20" stroke-width="2" fill="none"/>`;
      frente = `<g transform="translate(64 64) rotate(30)"><rect x="0" y="6" width="5" height="18" rx="2" fill="#333"/><circle cx="2.5" cy="4" r="5" fill="#666"/><circle cx="2.5" cy="4" r="5" fill="none" stroke="#999" stroke-width=".8" stroke-dasharray="1.5 1.5"/></g>`;
      break;
    case 'nico':
      cuerpo = `<path d="M14 100 q2 -26 36 -28 q34 2 36 28z" fill="#6c757d"/>
        <path d="M34 74 q16 12 32 0" stroke="#495057" stroke-width="4" fill="none"/><path d="M44 80 v10 M56 80 v10" stroke="#f8f9fa" stroke-width="1.5"/>`;
      pelo = `<path d="M31 47 q0 -16 19 -18 q19 2 19 18 q-3 -6 -19 -7 q-16 1 -19 7z" fill="#2b1a10"/>
        <path d="M29 38 q2 -15 21 -16 q19 1 21 16z" fill="#e63946"/><path d="M27 38 h46" stroke="#b5171f" stroke-width="2"/><rect x="45" y="22" width="10" height="5" rx="2" fill="#b5171f"/>`;
      frente = `<g transform="translate(12 74)"><rect width="18" height="12" rx="2" fill="#222"/><circle cx="9" cy="6" r="4" fill="#444" stroke="#7df9ff" stroke-width="1.2"/><circle cx="15" cy="2.5" r="1.2" fill="#e63946"/></g>`;
      break;
    case 'chalo':
      cuerpo = `<path d="M14 100 q2 -26 36 -28 q34 2 36 28z" fill="#1d3557"/>
        <path d="M42 72 l8 12 l8 -12z" fill="#fff"/><path d="M49 76 l-4 18 l6 -3 l2 -15z" fill="#f6c343"/>
        <path d="M36 74 l14 14 M64 74 l-14 14" stroke="#14253d" stroke-width="2"/>`;
      pelo = `<path d="M31 50 q-1 -12 5 -17 q-3 9 0 16z M69 50 q1 -12 -5 -17 q3 9 0 16z" fill="#8d8d8d"/><path d="M42 30 q8 -4 16 0" stroke="#8d8d8d" stroke-width="1.5" fill="none"/>`;
      frente = `<path d="M38 57 q6 -6 12 -2 q6 -4 12 2 q-6 3 -12 0 q-6 3 -12 0z" fill="#5a3b2a"/>
        <g transform="translate(70 76)"><rect width="22" height="16" rx="2" fill="#6d4c41"/><rect x="7" y="-4" width="8" height="5" rx="1.5" fill="none" stroke="#6d4c41" stroke-width="2"/><rect x="3" y="6" width="6" height="5" fill="#a1887f" transform="rotate(-10 6 8)"/></g>`;
      break;
  }
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" class="pj-svg" data-n="${n}">
    <circle cx="50" cy="50" r="50" fill="${P.color}"/>
    ${fondo}${cuerpo}${cabeza('', '')}${pelo}${frente}</svg>`;
}

const FRASES = {
  justita: {
    utensilio: ['¡A ver, mi ollita de la suerte!', 'Esta olla tiene más años que ustedes, ¿ya?'],
    ingrediente: ['¡Con cariño se cocina, wawitas!', 'Esto va con amor… y con apuro.'],
    cuchillo: ['¡Listo, servido! ¿Quién quiere su platito?', '¡Ya está, ya está! A comer calladitos.'],
    sal: ['Perdoname, {nombre}, pero te pasaste de vivo(a).', '¡Toma tu sal, por atrevido(a)!'],
    yapita: ['¡Caserita, mi yapita pues!', 'Sin yapita no hay cariño, ¿ya?'],
    coima: ['Una propinita nomás, {nombre}…', 'Esto lo vi, me lo llevo.'],
    victima_sal: ['¡¿QUÉ?! ¡Mi comida, {nombre}! ¡Ahorita vas a ver!', '¡A mí no me haces eso, malcriado(a)!'],
    victima_coima: ['¡Ladrón(a)! ¡Devuélveme eso!', '¡Ay, mis cartitas!'],
    evento: ['¡Jesús, María y José!', '¡Ay, Diosito, qué es eso!'],
    ganar: ['¡Ya ven? La experiencia gana, wawitas!', '¡Sírvanse, que hay para todos… menos para {nombre}!'],
    perder: ['Bueno… la próxima les pego con el cucharón.', 'Hmm. Me distraje, nomás.'],
    golpe: ['¡Atrevido(a)! ¡Mi sombrero se movió!', '¡Ay! ¡Así no se trata a una señora!'],
    beso: ['¡Ay, qué cariñoso(a)!', 'Jijiji, ya, ya, sigamos cocinando.'],
    palmadita: ['Gracias, hijito(a). Tú sí eres buenito(a).'],
    risa: ['¡¿De qué te ríes, ah?!', 'Ríete nomás… ya vas a ver.'],
    aplauso: ['¡Gracias, gracias! Tengo mi club de fans.'],
  },
  teresa: {
    utensilio: ['¡Esta olla es del pueblo!', '¡La cocina también es un espacio de lucha!'],
    ingrediente: ['¡Un ingrediente más para la revolución!', '¡Sumamos, compañeras!'],
    cuchillo: ['¡Victoria popular!', '¡Se acabó la injusticia culinaria!'],
    sal: ['¡{nombre}, eso es acaparamiento! ¡Sal y justicia!', '¡Toma, por privilegiado(a)!'],
    yapita: ['¡Exijo mi yapita! ¡Es un derecho!', '¡Redistribución de cartas YA!'],
    coima: ['Esto es expropiación, {nombre}.', '¡Lo tuyo también es del pueblo!'],
    victima_sal: ['¡ESTO ES UN ATROPELLO, {nombre}!', '¡Voy a hacer marcha contra ti!'],
    victima_coima: ['¡Robo descarado! ¡Lo voy a denunciar!', '¡Asamblea de emergencia!'],
    evento: ['¡Esto es culpa del sistema!', '¡Exijo explicaciones!'],
    ganar: ['¡Ganamos todas, aunque gane yo!', '¡Nadie me gana un debate ni una receta!'],
    perder: ['¡Exijo recuento de cartas!', '¡Esto fue un fraude culinario!'],
    golpe: ['¡¿A MÍ?! ¡Te vas a enterar, {nombre}!', '¡Violencia en la mesa! ¡Lo anoto!'],
    beso: ['Bueno… la ternura también es resistencia.'],
    palmadita: ['Gracias, compa. Seguimos en la lucha.'],
    risa: ['¡¿Te ríes de la causa?!'],
    aplauso: ['¡Aplausos para el pueblo, no para mí!'],
  },
  vale: {
    utensilio: ['¡Holaaa, mis amores! Hoy cocinamos en vivooo 📱', '¡Denle like a mi olla!'],
    ingrediente: ['¡Esto se va a hacer viraaal!', '¡Miren qué rico, chicos!'],
    cuchillo: ['¡SE TERMINÓ, MIS AMOREEES!', '¡Récord mundial de cocina en vivo!'],
    sal: ['¡Sorry, {nombre}, el contenido manda!', '¡Plot twist! ¡Sal para ti!'],
    yapita: ['¡Yapitaaa para la creadora de contenido!', '¡Colaboración, chicos, colaboración!'],
    coima: ['¡Esto es un unboxing de tus cartas, {nombre}!'],
    victima_sal: ['¡NOOO! ¡Esto va directo a mis historias, {nombre}!', '¡Cancelado(a), {nombre}!'],
    victima_coima: ['¡¿Me robaste en vivo?! ¡Chicos, vieron eso!'],
    evento: ['¡AAAAH! ¡Graben esto!', '¡Esto es contenido puro!'],
    ganar: ['¡GANÉEEE! ¡Gracias a mis seguidores!', '¡Mil likes para mí!'],
    perder: ['Bueno… igual sale buen video.', '¡Sigan sintonizando, ya vuelvo!'],
    golpe: ['¡AY! ¡Eso no fue cute, {nombre}!'],
    beso: ['¡Aww! ¡Esto merece un dueto!'],
    palmadita: ['¡Gracias! Esto es lo que necesitaba 🥹'],
    risa: ['¡JAJAJA, yo también me río de mí!'],
    aplauso: ['¡Gracias, gracias, mi gente bonita!'],
  },
  tono: {
    utensilio: ['Última hora: entra una olla a la cancha.', 'Reportando desde la cocina: esto se pone bueno.'],
    ingrediente: ['Y el ingrediente cae… ¡exclusiva!', 'Les informo: voy ganando. Fuente: yo.'],
    cuchillo: ['Señoras y señores: ¡servido! Cambio y fuera.', 'Titular de mañana: “Toño los humilló”.'],
    sal: ['Breaking news: {nombre} pierde su comida. Qué pena. No.', 'Esto va con sal, para el rating.'],
    yapita: ['Exijo mi yapita en vivo y en directo.', 'Patrocinado por: mi yapita.'],
    coima: ['Esto no es robo, {nombre}, es periodismo de investigación.'],
    victima_sal: ['Interrumpimos la transmisión: {nombre} me arruinó la vida.', 'Perfecto. Justo lo que necesitaba. Gracias.'],
    victima_coima: ['Qué bonito. Me roban en horario estelar.'],
    evento: ['Alerta, alerta: esto no estaba en el guion.', '¡Corten! ¡Corten!'],
    ganar: ['Gané. Sorpresa para nadie.', 'Y así termina el programa: conmigo campeón.'],
    perder: ['Esta derrota fue patrocinada por la mala suerte.', 'No perdí. Estaba haciendo un reportaje.'],
    golpe: ['¡Ay! Agresión al periodismo, {nombre}.'],
    beso: ['Uy, me llevo eso para mi sección del corazón.'],
    palmadita: ['Gracias. El público me ama.'],
    risa: ['Riéte, pero en mi programa te bloqueo.'],
    aplauso: ['Sí, sí, ya sé que soy el mejor.'],
  },
  nico: {
    utensilio: ['…olla.', 'Bien.'], ingrediente: ['…', 'Uno más.'], cuchillo: ['Gg.', 'Listo. Suscríbanse.'],
    sal: ['Perdón, {nombre}. Estrategia.', '…sal.'], yapita: ['Yapita, porfa.'], coima: ['Gracias, {nombre}.'],
    victima_sal: ['…en serio, {nombre}.', 'Ok. Lo anoto.'], victima_coima: ['…bien jugado.'],
    evento: ['…uy.', 'Eso no lo vi venir.'], ganar: ['Gg, wp. Like y suscríbanse.', 'Tranqui. Era el plan.'],
    perder: ['Gg. La próxima.', '…ok.'], golpe: ['¿Por qué?'], beso: ['…gracias.'], palmadita: ['👍'],
    risa: ['…jaja.'], aplauso: ['Gracias. En serio.'],
  },
  chalo: {
    utensilio: ['Saqué mi sartén. Por fin algo me sale bien.', 'Esta sartén me la dio mi ex… junto con las deudas.'],
    ingrediente: ['Ingrediente puesto. Primera inversión que no pierdo.', 'Despacito, que lo bueno se hace lento.'],
    cuchillo: ['¡Gané! Anoten la fecha, no pasa seguido.', 'Por fin algo duro en mi vida que no es la suerte.'],
    sal: ['Sorry, {nombre}, negocios son negocios.', 'Toma tu sal; yo ya tengo bastante amargura.'],
    yapita: ['Una yapita, casera… la necesito más que el cariño.', 'En mi empresa también pido yapita al banco.'],
    coima: ['No es coima, {nombre}, es “aporte voluntario”.'],
    victima_sal: ['Claro, a mí. ¿A quién más le iba a pasar?', 'Mi comida, mi empresa, mi matrimonio… todo con sal.'],
    victima_coima: ['Llévatelo, {nombre}. Ya me acostumbré a perder.'],
    evento: ['Típico. Hasta la rata me eligió a mí.', 'Mi horóscopo dijo “cuidado”… y no le hice caso.'],
    ganar: ['¡Ganaaé! Que alguien me pellizque.', 'Hoy sí funcionó todo… y eso que no tomé mis vitaminas.'],
    perder: ['Perdí. Pero con estilo.', 'Normal. Mi suerte trabaja medio tiempo.'],
    golpe: ['Dale nomás, {nombre}, la vida ya me pegó más fuerte.'],
    beso: ['¿Un beso? Hace años que nadie… ¡digo, gracias!'],
    palmadita: ['Gracias. Es lo más cariñoso que me pasó este año.'],
    risa: ['Ríanse. Yo también me río de mí, es gratis.'],
    aplauso: ['¿Aplausos para mí? Debe ser un error.'],
  },
};
const FRASES_PICARAS = {
  justita: { ingrediente: ['Hay que ponerle todo, wawita, sin miedo.'], ganar: ['A mi edad todavía sé hacerlo rico, ¿ah?'], beso: ['¡Ay, atrevido(a)! Mi marido está mirando.'] },
  teresa: { sal: ['¡{nombre}, te echo sal por machista!'], ganar: ['¡Aquí la que manda en la cocina soy yo!'], beso: ['Bueno… consentido. Y solo esta vez.'] },
  vale: { ingrediente: ['¡Esto está más caliente que mis comentarios!'], beso: ['¡Uyyy, que se ponga picante el live!'] },
  tono: { ingrediente: ['Y entra completito… ¿o no, señores?'], ganar: ['Lo importante no es el tamaño de la olla, sino cómo la mueves.'], beso: ['Uf, esto ya no es para horario familiar.'] },
  nico: { beso: ['…¿otra vez?'], ganar: ['Le metí todo. Gg.'] },
  chalo: {
    utensilio: ['Mi sartén es chica, pero la sé mover.', 'No es el tamaño de la olla, es el sabor del cocinero.'],
    ingrediente: ['Despacito y con cariño… así me enseñaron.', 'Esto se pone espesito, ¿ah?'],
    cuchillo: ['Saqué el cuchillo… y esta vez sí funcionó.', 'Lo bueno se hace esperar… y yo me hice esperar bastante.'],
    yapita: ['Yapita, casera… pero de la buena, ¿ya?'],
    victima_sal: ['Uy, {nombre}, me lo echaste todo encima.'],
    beso: ['¿Eso fue un beso o una invitación, {nombre}?'],
    ganar: ['Hoy por fin terminé primero… y no me criticaron.'],
    perder: ['Llegué tarde otra vez. Mi señora dice que es costumbre.'],
  },
};

const PJ = {
  picaro: true,
  svg: personajeSVG,
  datos: id => PERSONAJES.find(p => p.id === id),
  frase(id, evento, nombre = '') {
    let lista = (FRASES[id] && FRASES[id][evento]) || [];
    const pic = this.picaro && FRASES_PICARAS[id] && FRASES_PICARAS[id][evento];
    if (pic && Math.random() < 0.55) lista = pic;
    if (!lista.length) return '';
    return lista[Math.floor(Math.random() * lista.length)].replace(/\{nombre\}/g, nombre);
  },
};
