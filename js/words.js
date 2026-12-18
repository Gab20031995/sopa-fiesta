// Banco de palabras por tema. Se muestran con tilde en la lista,
// pero en la sopa van sin tilde (la Ñ se mantiene).
export const CATEGORIES = [
  { id: 'animales', name: 'Animales', icon: '🐾', list: [
    'Elefante', 'Jirafa', 'Cocodrilo', 'Mariposa', 'Murciélago', 'Pingüino', 'Tiburón', 'Delfín', 'Camaleón',
    'Canguro', 'Armadillo', 'Colibrí', 'Tucán', 'Perezoso', 'Lagartija', 'Hormiga', 'Pulpo', 'Medusa', 'Búho',
    'Flamenco', 'Ardilla', 'Tortuga', 'Mapache', 'Jaguar', 'Ballena', 'Caballo', 'Conejo', 'Gorila', 'Zorro',
    'Lechuza', 'Cebra', 'Hipopótamo', 'Rinoceronte', 'Iguana', 'Pantera', 'Oveja', 'Gallina', 'Ratón', 'Abeja',
  ] },
  { id: 'frutas', name: 'Frutas y verduras', icon: '🍓', list: [
    'Manzana', 'Banano', 'Naranja', 'Fresa', 'Sandía', 'Melón', 'Piña', 'Mango', 'Papaya', 'Uvas', 'Cereza',
    'Durazno', 'Limón', 'Guayaba', 'Kiwi', 'Coco', 'Mandarina', 'Aguacate', 'Tomate', 'Zanahoria', 'Lechuga',
    'Pepino', 'Cebolla', 'Brócoli', 'Papa', 'Chayote', 'Elote', 'Ayote', 'Remolacha', 'Espinaca', 'Pimiento',
    'Rábano', 'Frambuesa', 'Ciruela', 'Granadilla', 'Maracuyá', 'Pera', 'Higo',
  ] },
  { id: 'paises', name: 'Países', icon: '🌎', list: [
    'Argentina', 'Venezuela', 'Guatemala', 'Nicaragua', 'Colombia', 'Ecuador', 'Uruguay', 'Paraguay', 'Honduras',
    'Panamá', 'México', 'España', 'Portugal', 'Japón', 'Australia', 'Marruecos', 'Egipto', 'Tailandia', 'Noruega',
    'Chile', 'Perú', 'Bolivia', 'Cuba', 'Brasil', 'Canadá', 'Francia', 'Italia', 'Alemania', 'Grecia', 'China',
    'India', 'Rusia', 'Suecia', 'Irlanda', 'Kenia', 'Turquía', 'Holanda', 'Polonia',
  ] },
  { id: 'comida', name: 'Comida', icon: '🍕', list: [
    'Tamales', 'Ceviche', 'Empanada', 'Tortilla', 'Arroz', 'Frijoles', 'Pizza', 'Hamburguesa', 'Espagueti',
    'Lasaña', 'Sopa', 'Ensalada', 'Pollo', 'Queso', 'Helado', 'Galleta', 'Pastel', 'Chocolate', 'Pan', 'Huevo',
    'Tacos', 'Burrito', 'Nachos', 'Sushi', 'Paella', 'Picadillo', 'Olla', 'Natilla', 'Mantequilla', 'Miel',
    'Yogur', 'Cereal', 'Panqueque', 'Gallopinto', 'Arepa', 'Pupusa', 'Churro', 'Flan',
  ] },
  { id: 'navidad', name: 'Navidad', icon: '🎄', list: [
    'Árbol', 'Regalo', 'Estrella', 'Esfera', 'Portal', 'Pesebre', 'Reyes', 'Pastores', 'Villancico', 'Tamal',
    'Rompope', 'Campana', 'Corona', 'Nieve', 'Reno', 'Trineo', 'Duende', 'Calcetín', 'Chimenea', 'Galletas',
    'Luces', 'Guirnalda', 'Muérdago', 'Abrazo', 'Familia', 'Posada', 'Aguinaldo', 'Brindis', 'Cena', 'Ángel',
    'Vela', 'Lazo', 'Juguete', 'Alegría', 'Paz', 'Diciembre', 'Pascua', 'Turrón',
  ] },
  { id: 'deportes', name: 'Deportes', icon: '⚽', list: [
    'Fútbol', 'Baloncesto', 'Tenis', 'Natación', 'Ciclismo', 'Atletismo', 'Boxeo', 'Karate', 'Judo', 'Golf',
    'Béisbol', 'Voleibol', 'Surf', 'Rugby', 'Esgrima', 'Remo', 'Patinaje', 'Esquí', 'Ajedrez', 'Gimnasia',
    'Maratón', 'Escalada', 'Hockey', 'Balón', 'Raqueta', 'Portero', 'Gol', 'Árbitro', 'Medalla', 'Trofeo',
    'Cancha', 'Estadio', 'Equipo', 'Carrera', 'Salto', 'Penal',
  ] },
  { id: 'profesiones', name: 'Profesiones', icon: '👩‍🔧', list: [
    'Doctor', 'Maestra', 'Bombero', 'Policía', 'Abogado', 'Ingeniero', 'Cocinero', 'Piloto', 'Enfermera',
    'Carpintero', 'Pintor', 'Músico', 'Actor', 'Dentista', 'Granjero', 'Panadero', 'Cartero', 'Plomero',
    'Mecánico', 'Científico', 'Periodista', 'Fotógrafo', 'Arquitecto', 'Veterinario', 'Bailarín', 'Escritor',
    'Astronauta', 'Jardinero', 'Pescador', 'Barbero', 'Juez', 'Chef', 'Sastre', 'Programador',
  ] },
  { id: 'casa', name: 'Objetos de la casa', icon: '🏠', list: [
    'Silla', 'Mesa', 'Cama', 'Sofá', 'Lámpara', 'Espejo', 'Ventana', 'Puerta', 'Cuchara', 'Tenedor', 'Cuchillo',
    'Plato', 'Vaso', 'Taza', 'Olla', 'Sartén', 'Nevera', 'Horno', 'Almohada', 'Cobija', 'Toalla', 'Jabón',
    'Escoba', 'Cortina', 'Alfombra', 'Reloj', 'Televisor', 'Teléfono', 'Llave', 'Cepillo', 'Ducha', 'Armario',
    'Gaveta', 'Escalera', 'Licuadora', 'Plancha',
  ] },
  { id: 'naturaleza', name: 'Naturaleza', icon: '🌋', list: [
    'Volcán', 'Montaña', 'Río', 'Playa', 'Océano', 'Bosque', 'Selva', 'Desierto', 'Cascada', 'Lago', 'Isla',
    'Nube', 'Lluvia', 'Trueno', 'Relámpago', 'Arcoíris', 'Sol', 'Luna', 'Estrella', 'Viento', 'Tormenta',
    'Flor', 'Árbol', 'Hoja', 'Raíz', 'Piedra', 'Arena', 'Ola', 'Valle', 'Cueva', 'Glaciar', 'Pradera', 'Laguna',
    'Huracán', 'Neblina', 'Rocío',
  ] },
  { id: 'cuerpo', name: 'Cuerpo humano', icon: '🫀', list: [
    'Cabeza', 'Cabello', 'Frente', 'Ojos', 'Nariz', 'Boca', 'Dientes', 'Lengua', 'Oreja', 'Cuello', 'Hombro',
    'Brazo', 'Codo', 'Muñeca', 'Mano', 'Dedos', 'Pecho', 'Espalda', 'Cintura', 'Rodilla', 'Pierna', 'Tobillo',
    'Pie', 'Corazón', 'Pulmón', 'Cerebro', 'Hueso', 'Músculo', 'Sangre', 'Piel', 'Estómago', 'Hígado', 'Riñón',
    'Ceja', 'Mejilla', 'Barbilla',
  ] },
  { id: 'transporte', name: 'Transportes', icon: '🚗', list: [
    'Carro', 'Autobús', 'Avión', 'Barco', 'Tren', 'Bicicleta', 'Moto', 'Taxi', 'Camión', 'Helicóptero',
    'Submarino', 'Cohete', 'Tranvía', 'Metro', 'Velero', 'Canoa', 'Patineta', 'Ambulancia', 'Tractor', 'Yate',
    'Globo', 'Lancha', 'Ferry', 'Carreta', 'Patines', 'Scooter', 'Camioneta', 'Furgoneta', 'Avioneta', 'Kayak',
  ] },
  { id: 'musica', name: 'Música', icon: '🎸', list: [
    'Guitarra', 'Piano', 'Violín', 'Batería', 'Flauta', 'Trompeta', 'Saxofón', 'Arpa', 'Marimba', 'Tambor',
    'Maracas', 'Acordeón', 'Ukelele', 'Bajo', 'Clarinete', 'Trombón', 'Melodía', 'Ritmo', 'Canción', 'Coro',
    'Orquesta', 'Concierto', 'Cantante', 'Nota', 'Acorde', 'Salsa', 'Merengue', 'Cumbia', 'Bachata', 'Rock',
    'Reggae', 'Bolero', 'Tango', 'Ópera',
  ] },
  { id: 'colores', name: 'Colores y formas', icon: '🎨', list: [
    'Rojo', 'Azul', 'Verde', 'Amarillo', 'Naranja', 'Morado', 'Rosado', 'Blanco', 'Negro', 'Gris', 'Celeste',
    'Café', 'Dorado', 'Plateado', 'Turquesa', 'Violeta', 'Beige', 'Fucsia', 'Círculo', 'Cuadrado', 'Triángulo',
    'Rombo', 'Óvalo', 'Estrella', 'Corazón', 'Hexágono', 'Cubo', 'Esfera', 'Cono', 'Pirámide', 'Espiral',
  ] },
];

// Quita tildes y diéresis pero conserva la Ñ; deja solo letras A-Z y Ñ.
export function norm(s) {
  return String(s).toUpperCase()
    .replace(/Ñ/g, '\u0001')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0001/g, 'Ñ')
    .replace(/[^A-ZÑ]/g, '');
}
