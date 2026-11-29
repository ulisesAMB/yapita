const RECETAS = {
  huminta: { nombre: 'Huminta', util: 'olla', ings: ['choclo', 'queso', 'anis', 'hoja'], icono: '🌽',
    desc: 'Con la olla: choclo, queso, anís y hoja de choclo para envolver.' },
  sopa: { nombre: 'Sopa de maní', util: 'olla', ings: ['mani', 'carne', 'papa', 'fideo'], icono: '🥣',
    desc: 'Con la olla: maní, carne, papa y se acaba con fideo.' },
  api: { nombre: 'Api con pastel', util: 'sarten', ings: ['masa', 'queso', 'maiz', 'canela'], icono: '🥧',
    desc: 'Con el sartén: masa y queso para el pastel, maíz morado y canela para el api.' },
  tranca: { nombre: 'Trancapecho', util: 'sarten', ings: ['pan', 'carne', 'arroz', 'huevo'], icono: '🥪',
    desc: 'Con el sartén: pan, carne, arroz para rellenar y un huevo.' },
};

const CARTAS = {
  carne:  { nombre: 'Carne', tipo: 'ing', icono: '🥩', cant: 5 },
  queso:  { nombre: 'Queso', tipo: 'ing', icono: '🧀', cant: 5 },
  llajua: { nombre: 'Llajua', tipo: 'ing', icono: '🌶️', cant: 5, desc: 'Comodín: cuenta como cualquier ingrediente que te falte.' },
  papa:   { nombre: 'Papa', tipo: 'ing', icono: '🥔', cant: 3 },
  choclo: { nombre: 'Choclo', tipo: 'ing', icono: '🌽', cant: 3 },
  hoja:   { nombre: 'Hoja de choclo', tipo: 'ing', icono: '🍃', cant: 3 },
  anis:   { nombre: 'Anís', tipo: 'ing', icono: '✳️', cant: 3 },
  mani:   { nombre: 'Maní', tipo: 'ing', icono: '🥜', cant: 3 },
  fideo:  { nombre: 'Fideo', tipo: 'ing', icono: '🍜', cant: 3 },
  pan:    { nombre: 'Pan', tipo: 'ing', icono: '🥖', cant: 3 },
  arroz:  { nombre: 'Arroz', tipo: 'ing', icono: '🍚', cant: 3 },
  huevo:  { nombre: 'Huevo', tipo: 'ing', icono: '🥚', cant: 3 },
  masa:   { nombre: 'Masa', tipo: 'ing', icono: '🫓', cant: 3 },
  maiz:   { nombre: 'Maíz morado', tipo: 'ing', icono: '🍇', cant: 3 },
  canela: { nombre: 'Canela', tipo: 'ing', icono: '🪵', cant: 3 },
  olla:     { nombre: 'Olla', tipo: 'util', icono: '🍲', cant: 4, desc: 'Utensilio para Huminta o Sopa de maní. Una vez puesto no se cambia.' },
  sarten:   { nombre: 'Sartén', tipo: 'util', icono: '🍳', cant: 4, desc: 'Utensilio para Trancapecho o Api con pastel. Una vez puesto no se cambia.' },
  cuchillo: { nombre: 'Cuchillo', tipo: 'cuchillo', icono: '🔪', cant: 5, desc: 'Cierra tu receta y GANAS. Se baja el turno siguiente a completar la receta.' },
  sal:     { nombre: 'Exceso de sal', tipo: 'poder', icono: '🧂', cant: 5, desc: 'Elimina 1 ingrediente puesto de cualquier jugador.' },
  sobras:  { nombre: 'Sobras', tipo: 'poder', icono: '🥡', cant: 3, desc: 'Toma la carta que quieras del mazo de descarte.' },
  nueva:   { nombre: 'Nueva receta', tipo: 'poder', icono: '📜', cant: 3, desc: 'Alza la carta de arriba o de abajo del descarte o del mazo principal.' },
  yapita:  { nombre: 'Yapita', tipo: 'poder', icono: '🎁', cant: 2, desc: 'Nombra una carta: todos los que la tengan te la deben dar.' },
  coima:   { nombre: 'Coima', tipo: 'poder', icono: '💸', cant: 3, desc: 'Roba 1 carta al azar de la mano de otro jugador.' },
  moscas:     { nombre: 'Moscas', tipo: 'evento', icono: '🪰', cant: 1, desc: 'Todos descartan 1 ingrediente puesto (o 1 carta de la mano si no tienen).' },
  infestacion:{ nombre: 'Infestación', tipo: 'evento', icono: '🐀', cant: 1, desc: 'Quien la alzó descarta toda su mano y alza la misma cantidad.' },
  fuga:       { nombre: 'Fuga de gas', tipo: 'evento', icono: '🔥', cant: 1, desc: '¡Todos ponen la mano en el descarte! El último pierde toda su mano.' },
  nevera:     { nombre: 'Nevera vacía', tipo: 'evento', icono: '🧊', cant: 1, desc: 'Se mezclan el mazo y el descarte y se forma un nuevo descarte.' },
  reemplazo:  { nombre: 'Reemplazo', tipo: 'evento', icono: '🔄', cant: 1, desc: 'Todos pasan su mano al jugador de la izquierda.' },
};

const TIPO_NOMBRE = { ing: 'Ingrediente', util: 'Utensilio', cuchillo: 'Utensilio final', poder: 'Poder', evento: 'Evento' };

function recetasQueUsan(k) {
  return Object.keys(RECETAS).filter(r => RECETAS[r].ings.includes(k)).map(r => RECETAS[r].nombre);
}

if (typeof module !== 'undefined') module.exports = { RECETAS, CARTAS, TIPO_NOMBRE, recetasQueUsan };
