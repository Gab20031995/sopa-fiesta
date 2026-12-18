# 🔎 Sopa Fiesta

https://gab20031995.github.io/sopa-fiesta/

Sopa de letras en grupo: la **pantalla grande** (TV, proyector o laptop) muestra la carrera y cada jugador busca las palabras en **su teléfono**. **Sin límite de jugadores**: gana el primero que encuentre todas. Todo corre en el navegador, sin instalar nada.

## Cómo jugar

1. Abre la página del juego en la computadora conectada al proyector o TV.
2. Cada jugador escanea el **código QR** con su teléfono (o entra a la dirección que aparece y escribe el código de sala de 4 letras).
3. Escribe tu nombre y toca **Unirme**. El primer jugador es el líder 👑: elige las opciones y toca **¡Empezar!** (también se puede desde la pantalla).
4. En tu teléfono, **desliza el dedo** desde la primera hasta la última letra de una palabra. También puedes tocar la primera letra y luego la última.

### Opciones
| Opción | Valores |
|---|---|
| Tablero | 👥 **Mismo tablero** para todos · 🧩 **Un tablero distinto** para cada jugador (todos con la misma cantidad de palabras) |
| Tema | 🎲 **Azar** (mezcla de todos los temas) o un tema: Animales, Frutas y verduras, Países, Comida, Navidad, Deportes, Profesiones, Objetos de la casa, Naturaleza, Cuerpo humano, Transportes, Música, Colores y formas |
| Palabras | 6, 8, 10, 12 o 15 |
| Dificultad | Fácil (→ ↓) · Normal (→ ↓ ↘ ↗) · Difícil (las 8 direcciones, también al revés) |
| Tiempo | Sin tiempo, 2, 3, 5, 8 o 12 minutos |

### Quién gana
- El **primero en encontrar todas** sus palabras gana al instante.
- Si se juega **con tiempo** y nadie termina, gana quien tenga **más palabras** al acabarse el reloj (si empatan, quien llegó primero a esa cantidad).
- El botón **Terminar** de la pantalla corta la partida y gana quien va adelante.

### Pantalla principal
- **Carrera** con la barra de avance de cada jugador.
- En modo *mismo tablero* muestra el tablero y la lista de palabras con puntitos de colores de quién ya encontró cada una (sin revelar dónde están). Al terminar se marcan todas las respuestas.
- Avisos en vivo cuando alguien encuentra una palabra.

Los jugadores que llegan tarde pueden unirse a una partida en curso.

## Cómo funciona

- Sitio 100 % estático (HTML + JavaScript), ideal para **GitHub Pages**.
- Teléfono ↔ pantalla por **WebRTC** usando [PeerJS](https://peerjs.com/) y su servidor público gratuito de señalización.
- La pantalla grande es quien genera los tableros y revisa cada palabra.
- Funciona mejor con todos en la misma red Wi-Fi, aunque también sirve por datos móviles.

## Desarrollo local

```bash
python3 -m http.server 8080
# abre http://localhost:8080
```

Para probar sin internet puedes correr tu propio PeerServer (`npx peerjs --port 9000`) y abrir `http://localhost:8080/?afpeer=localhost:9000`.

Puedes agregar temas o palabras en `js/words.js`.

Librerías incluidas en `lib/` (licencia MIT): PeerJS 1.5.5, qrcode-generator.
