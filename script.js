/* ==========================================================================
   VIDEOJUEGO EDUCATIVO: POLICÍA VS. NÚMEROS
   Lenguaje: JavaScript Puro (ES6+) + HTML5 Canvas + Web Audio API
   ========================================================================== */

// --------------------------------------------------------------------------
// 1. CONFIGURACIÓN GENERAL Y CONSTANTES DEL ESCENARIO
// --------------------------------------------------------------------------
const CONFIG = {
    ANCHO_CANVAS: 1000,
    ALTO_CANVAS: 520,
    TOTAL_CARRILES: 5,
    Y_INICIO_CALLE: 155,      // Donde empiezan los 5 carriles
    ALTO_CARRIL: 68,          // Altura exacta de cada carril
    X_ENTRADA_BANCO: 118,     // Límite izquierdo: si un ladrón llega aquí, escapa
    X_POLICIA: 165,           // Posición horizontal fija del policía
    DURACION_PARTIDA: 180,    // 3 minutos (180 segundos efectivos)
    DURACION_MISION: 20,      // 20 segundos efectivos por misión (9 misiones = 180s)
    DURACION_TRANSICION: 2.0, // 2 segundos de pausa educativa entre misiones
    VIDAS_INICIALES: 3,
    CLAVE_RECORD: "policia_vs_numeros_record_v1"
};

// Configuración de las 3 fases ambientales (1 minuto efectivo cada una)
const FASES_AMBIENTALES = [
    {
        id: "manana",
        nombre: "MAÑANA",
        icono: "☀️",
        velocidadBase: 115,        // píxeles por segundo
        intervaloAparicion: 2.1,   // segundos entre ciudadanos
        maxSimultaneos: 5
    },
    {
        id: "tarde",
        nombre: "TARDE",
        icono: "🌇",
        velocidadBase: 155,
        intervaloAparicion: 1.55,
        maxSimultaneos: 7
    },
    {
        id: "noche",
        nombre: "NOCHE",
        icono: "🌙",
        velocidadBase: 200,
        intervaloAparicion: 1.15,
        maxSimultaneos: 9
    }
];

// --------------------------------------------------------------------------
// 2. FUNCIONES MATEMÁTICAS INDEPENDIENTES (9 CATEGORÍAS)
// --------------------------------------------------------------------------

/**
 * 1. Números naturales: enteros positivos utilizados para contar (1, 2, 3, 4...).
 */
function esNatural(n) {
    return Number.isInteger(n) && n >= 1;
}

/**
 * 2. Números pares: números enteros divisibles entre 2 (incluye 0 y negativos).
 */
function esPar(n) {
    return Number.isInteger(n) && n % 2 === 0;
}

/**
 * 3. Números impares: números enteros que no son divisibles entre 2.
 */
function esImpar(n) {
    return Number.isInteger(n) && Math.abs(n % 2) === 1;
}

/**
 * 4. Múltiplos de 3: números enteros divisibles exactamente entre 3.
 */
function esMultiploDe3(n) {
    return Number.isInteger(n) && n % 3 === 0;
}

/**
 * 5. Múltiplos de 5: números enteros divisibles exactamente entre 5.
 */
function esMultiploDe5(n) {
    return Number.isInteger(n) && n % 5 === 0;
}

/**
 * 6. Números primos: naturales mayores que 1 con exactamente dos divisores positivos.
 */
function esPrimo(n) {
    if (!Number.isInteger(n) || n <= 1) return false;
    if (n === 2) return true;
    if (n % 2 === 0) return false;
    const limite = Math.sqrt(n);
    for (let i = 3; i <= limite; i += 2) {
        if (n % i === 0) return false;
    }
    return true;
}

/**
 * 7. Números compuestos: naturales mayores que 1 con más de dos divisores positivos.
 */
function esCompuesto(n) {
    return Number.isInteger(n) && n > 1 && !esPrimo(n);
}

/**
 * 8. Números enteros: negativos, cero y positivos sin parte decimal.
 */
function esEntero(n) {
    return Number.isInteger(n);
}

/**
 * 9. Números decimales: números con parte decimal no nula (ej. 1.5, 2.75).
 */
function esDecimal(n) {
    return typeof n === "number" && !Number.isNaN(n) && !Number.isInteger(n);
}

// Catálogo maestro de las 9 categorías matemáticas con sus reglas y textos educativos
const CATEGORIAS_MATEMATICAS = [
    {
        id: "naturales",
        nombre: "Números Naturales",
        orden: "¡CAPTURA LOS NÚMEROS NATURALES!",
        explicacion: "Son los números enteros positivos usados para contar: 1, 2, 3, 4...",
        evaluar: esNatural,
        generarObjetivo: () => enteroAleatorio(1, 30),
        generarDistractor: () => {
            const opciones = [0, -1, -4, -7, -12, 1.5, 2.4, 3.75];
            return opciones[enteroAleatorio(0, opciones.length - 1)];
        },
        explicarCaso: (n, correcto) => correcto
            ? `¡Correcto! ${n} es un número natural porque es entero y positivo.`
            : `¡Cuidado! ${n} no es natural (los naturales empiezan en 1 y no tienen decimales).`
    },
    {
        id: "pares",
        nombre: "Números Pares",
        orden: "¡ATRAPA LOS NÚMEROS PARES!",
        explicacion: "Son números enteros divisibles entre 2 (incluye el 0 y pares negativos).",
        evaluar: esPar,
        generarObjetivo: () => {
            const pares = [-8, -4, -2, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 24];
            return pares[enteroAleatorio(0, pares.length - 1)];
        },
        generarDistractor: () => {
            const impares = [-5, -3, -1, 1, 3, 5, 7, 9, 11, 13, 15, 17, 21, 2.4];
            return impares[enteroAleatorio(0, impares.length - 1)];
        },
        explicarCaso: (n, correcto) => correcto
            ? `¡Correcto! El ${n} es par porque es divisible exactamente entre 2.`
            : `¡Cuidado! El ${n} no es par${esImpar(n) ? ", es impar" : ""}.`
    },
    {
        id: "impares",
        nombre: "Números Impares",
        orden: "¡DETÉN A LOS NÚMEROS IMPARES!",
        explicacion: "Son números enteros que no son divisibles exactamente entre 2.",
        evaluar: esImpar,
        generarObjetivo: () => {
            const impares = [-7, -5, -3, -1, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];
            return impares[enteroAleatorio(0, impares.length - 1)];
        },
        generarDistractor: () => {
            const pares = [-6, -2, 0, 2, 4, 6, 8, 10, 12, 14, 16, 20, 3.5];
            return pares[enteroAleatorio(0, pares.length - 1)];
        },
        explicarCaso: (n, correcto) => correcto
            ? `¡Correcto! El ${n} es impar porque al dividirlo entre 2 sobra 1.`
            : `¡Cuidado! El ${n} no es impar${esPar(n) ? ", es par" : ""}.`
    },
    {
        id: "multiplos3",
        nombre: "Múltiplos de 3",
        orden: "¡DETÉN A LOS MÚLTIPLOS DE 3!",
        explicacion: "Son enteros que se obtienen al multiplicar 3 por otro número entero.",
        evaluar: esMultiploDe3,
        generarObjetivo: () => {
            const mult3 = [-9, -6, -3, 0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30];
            return mult3[enteroAleatorio(0, mult3.length - 1)];
        },
        generarDistractor: () => {
            const noMult3 = [-4, -2, 1, 2, 4, 5, 7, 8, 10, 11, 13, 14, 16, 19, 20];
            return noMult3[enteroAleatorio(0, noMult3.length - 1)];
        },
        explicarCaso: (n, correcto) => correcto
            ? `¡Correcto! ${n} es múltiplo de 3 porque ${n} ÷ 3 = ${n / 3} exacto.`
            : `¡Cuidado! ${n} no es múltiplo de 3 porque no es divisible entre 3.`
    },
    {
        id: "multiplos5",
        nombre: "Múltiplos de 5",
        orden: "¡CAPTURA LOS MÚLTIPLOS DE 5!",
        explicacion: "Son enteros divisibles entre 5; siempre terminan en 0 o en 5.",
        evaluar: esMultiploDe5,
        generarObjetivo: () => {
            const mult5 = [-15, -10, -5, 0, 5, 10, 15, 20, 25, 30, 35, 40, 45];
            return mult5[enteroAleatorio(0, mult5.length - 1)];
        },
        generarDistractor: () => {
            const noMult5 = [-7, -3, 1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 14, 18, 22, 24];
            return noMult5[enteroAleatorio(0, noMult5.length - 1)];
        },
        explicarCaso: (n, correcto) => correcto
            ? `¡Correcto! ${n} es múltiplo de 5 porque termina en 0 o 5.`
            : `¡Cuidado! ${n} no es divisible exactamente entre 5.`
    },
    {
        id: "primos",
        nombre: "Números Primos",
        orden: "¡BUSCA LOS NÚMEROS PRIMOS!",
        explicacion: "Naturales mayores que 1 con solo dos divisores: el 1 y ellos mismos.",
        evaluar: esPrimo,
        generarObjetivo: () => {
            const primos = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
            return primos[enteroAleatorio(0, primos.length - 1)];
        },
        generarDistractor: () => {
            // Incluye el 1 y compuestos comunes para reforzar el aprendizaje
            const noPrimos = [1, 4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 25];
            return noPrimos[enteroAleatorio(0, noPrimos.length - 1)];
        },
        explicarCaso: (n, correcto) => {
            if (correcto) return `¡Correcto! ${n} es primo (solo se divide entre 1 y ${n}).`;
            if (n === 1) return `¡Cuidado! El 1 NO es primo porque solo tiene un divisor.`;
            return `¡Cuidado! ${n} no es primo porque tiene más de dos divisores.`;
        }
    },
    {
        id: "compuestos",
        nombre: "Números Compuestos",
        orden: "¡CAPTURA LOS NÚMEROS COMPUESTOS!",
        explicacion: "Naturales mayores que 1 que tienen más de dos divisores positivos.",
        evaluar: esCompuesto,
        generarObjetivo: () => {
            const compuestos = [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 22, 24, 25];
            return compuestos[enteroAleatorio(0, compuestos.length - 1)];
        },
        generarDistractor: () => {
            const noCompuestos = [1, 2, 3, 5, 7, 11, 13, 17, 19, 23];
            return noCompuestos[enteroAleatorio(0, noCompuestos.length - 1)];
        },
        explicarCaso: (n, correcto) => {
            if (correcto) return `¡Correcto! ${n} es compuesto porque tiene más de dos divisores.`;
            if (n === 1) return `¡Cuidado! El 1 no es primo ni compuesto.`;
            return `¡Cuidado! ${n} es primo, no compuesto.`;
        }
    },
    {
        id: "enteros",
        nombre: "Números Enteros",
        orden: "¡ATRAPA LOS NÚMEROS ENTEROS!",
        explicacion: "Incluye negativos, cero y positivos sin parte decimal (ej. -4, 0, 9).",
        evaluar: esEntero,
        generarObjetivo: () => {
            const enteros = [-12, -9, -5, -3, -1, 0, 1, 4, 7, 11, 15, 22];
            return enteros[enteroAleatorio(0, enteros.length - 1)];
        },
        generarDistractor: () => generarDecimalValido(),
        explicarCaso: (n, correcto) => correcto
            ? `¡Correcto! ${n} es un número entero porque no tiene parte decimal.`
            : `¡Cuidado! ${n} tiene parte decimal, por lo tanto no es entero.`
    },
    {
        id: "decimales",
        nombre: "Números Decimales",
        orden: "¡IDENTIFICA LOS NÚMEROS DECIMALES!",
        explicacion: "Son números que poseen una parte decimal distinta de cero (ej. 1.5, 2.75).",
        evaluar: esDecimal,
        generarObjetivo: () => generarDecimalValido(),
        generarDistractor: () => enteroAleatorio(-8, 25),
        explicarCaso: (n, correcto) => correcto
            ? `¡Correcto! ${n} es decimal porque tiene parte fraccionaria después del punto.`
            : `¡Cuidado! ${n} es un número entero, no tiene parte decimal.`
    }
];

// --------------------------------------------------------------------------
// 3. SISTEMA DE SONIDO SINTETIZADO (WEB AUDIO API)
// --------------------------------------------------------------------------
class SintetizadorSonido {
    constructor() {
        this.activo = true;
        this.ctx = null;
    }

    iniciarContexto() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume();
        }
    }

    tocarTono(frecuencia, duracion, tipo = "sine", volumen = 0.15, retardo = 0) {
        if (!this.activo) return;
        this.iniciarContexto();
        if (!this.ctx) return;

        const ahora = this.ctx.currentTime + retardo;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = tipo;
        osc.frequency.setValueAtTime(frecuencia, ahora);

        gain.gain.setValueAtTime(volumen, ahora);
        gain.gain.exponentialRampToValueAtTime(0.001, ahora + duracion);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(ahora);
        osc.stop(ahora + duracion);
    }

    capturaCorrecta() {
        this.tocarTono(523.25, 0.11, "triangle", 0.18, 0);     // Do5
        this.tocarTono(659.25, 0.11, "triangle", 0.18, 0.08);  // Mi5
        this.tocarTono(783.99, 0.18, "triangle", 0.20, 0.16);  // Sol5
    }

    capturaIncorrecta() {
        this.tocarTono(220, 0.16, "sawtooth", 0.15, 0);
        this.tocarTono(165, 0.24, "sawtooth", 0.15, 0.12);
    }

    escapeLadron() {
        this.tocarTono(440, 0.14, "square", 0.12, 0);
        this.tocarTono(330, 0.14, "square", 0.12, 0.13);
        this.tocarTono(220, 0.26, "square", 0.14, 0.26);
    }

    cambioMision() {
        this.tocarTono(440, 0.1, "sine", 0.15, 0);
        this.tocarTono(587.33, 0.18, "sine", 0.18, 0.09);
    }

    cambioFase() {
        this.tocarTono(392.00, 0.14, "triangle", 0.18, 0);
        this.tocarTono(493.88, 0.14, "triangle", 0.18, 0.12);
        this.tocarTono(587.33, 0.14, "triangle", 0.18, 0.24);
        this.tocarTono(783.99, 0.30, "triangle", 0.20, 0.36);
    }

    victoria() {
        const notas = [523.25, 659.25, 783.99, 1046.50];
        notas.forEach((n, i) => {
            this.tocarTono(n, 0.22, "triangle", 0.2, i * 0.13);
        });
    }

    derrota() {
        const notas = [392.00, 349.23, 329.63, 261.63];
        notas.forEach((n, i) => {
            this.tocarTono(n, 0.25, "sawtooth", 0.14, i * 0.18);
        });
    }
}

const sonido = new SintetizadorSonido();

// --------------------------------------------------------------------------
// 4. ESTADO GLOBAL DEL VIDEOJUEGO
// --------------------------------------------------------------------------
const estado = {
    enEjecucion: false,
    pausado: false,
    enTransicion: false,
    tiempoTransicionRestante: 0,

    // Variables de progreso
    puntos: 0,
    vidas: CONFIG.VIDAS_INICIALES,
    record: 0,
    tiempoEfectivo: 0,         // De 0 a 180 segundos
    tiempoMisionActual: 0,     // De 0 a 20 segundos
    indiceFaseActual: 0,       // 0: Mañana, 1: Tarde, 2: Noche

    // Misiones aleatorias
    colaMisiones: [],
    indiceMisionActual: 0,
    misionesCompletadas: [],

    // Entidades del juego
    policia: {
        carril: 2,             // Carril actual (0 a 4)
        yActual: 0,            // Posición vertical interpolada para movimiento suave
        ancho: 54,
        alto: 58,
        animacionCaptura: 0
    },
    ciudadanos: [],
    efectosVisuales: [],       // Popups de +1, -1, sirenas y destellos
    temporizadorSpawn: 0,
    ultimoTimestamp: 0,
    idAnimacion: null
};

// --------------------------------------------------------------------------
// 5. REFERENCIAS AL DOM Y CANVAS
// --------------------------------------------------------------------------
const canvas = document.getElementById("canvas-juego");
const ctx = canvas.getContext("2d");

const pantallas = {
    inicio: document.getElementById("pantalla-inicio"),
    juego: document.getElementById("pantalla-juego"),
    resultados: document.getElementById("pantalla-resultados")
};

const dom = {
    recordInicio: document.getElementById("record-inicio"),
    modalInstrucciones: document.getElementById("modal-instrucciones"),
    hudVidas: document.getElementById("hud-vidas"),
    hudPuntos: document.getElementById("hud-puntos"),
    hudTiempo: document.getElementById("hud-tiempo"),
    hudFase: document.getElementById("hud-fase"),
    hudProgresoMision: document.getElementById("hud-progreso-mision"),
    hudMisionTitulo: document.getElementById("hud-mision-titulo"),
    hudMisionPista: document.getElementById("hud-mision-pista"),
    barraFeedback: document.getElementById("barra-feedback"),
    textoFeedback: document.getElementById("texto-feedback"),
    overlayTransicion: document.getElementById("overlay-transicion"),
    transicionFaseAviso: document.getElementById("transicion-fase-aviso"),
    transicionNumero: document.getElementById("transicion-numero"),
    transicionTitulo: document.getElementById("transicion-titulo"),
    transicionExplicacion: document.getElementById("transicion-explicacion"),
    progresoTransicionFill: document.getElementById("progreso-transicion-fill"),
    overlayPausa: document.getElementById("overlay-pausa"),
    btnSonido: document.getElementById("btn-sonido"),
    btnPausa: document.getElementById("btn-pausa")
};

// --------------------------------------------------------------------------
// 6. FUNCIONES AUXILIARES (ALEATORIEDAD, STORAGE, FORMATO)
// --------------------------------------------------------------------------
function enteroAleatorio(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Genera números decimales con parte decimal no nula (nunca enteros con .00)
 */
function generarDecimalValido() {
    const parteEntera = enteroAleatorio(0, 15);
    const decimales = [0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8, 0.15, 0.35, 0.9];
    const dec = decimales[enteroAleatorio(0, decimales.length - 1)];
    return Number((parteEntera + dec).toFixed(2));
}

/**
 * Mezcla aleatoriamente las 9 categorías (Algoritmo Fisher-Yates)
 * Garantiza que aparezcan las 9 una sola vez sin repeticiones.
 */
function generarColaMisionesAleatoria() {
    const copia = [...CATEGORIAS_MATEMATICAS];
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
}

function obtenerCentroYCarril(indiceCarril) {
    return CONFIG.Y_INICIO_CALLE + indiceCarril * CONFIG.ALTO_CARRIL + CONFIG.ALTO_CARRIL / 2;
}

function formatearTiempo(segundosRestantes) {
    const seg = Math.max(0, Math.ceil(segundosRestantes));
    const min = Math.floor(seg / 60);
    const sec = seg % 60;
    return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function cargarRecord() {
    const guardado = localStorage.getItem(CONFIG.CLAVE_RECORD);
    estado.record = guardado ? parseInt(guardado, 10) || 0 : 0;
    dom.recordInicio.textContent = estado.record;
}

function guardarRecordSiSupera() {
    if (estado.puntos > estado.record) {
        estado.record = estado.puntos;
        localStorage.setItem(CONFIG.CLAVE_RECORD, String(estado.record));
    }
}

function mostrarPantalla(nombrePantalla) {
    Object.values(pantallas).forEach(p => p.classList.remove("activa"));
    pantallas[nombrePantalla].classList.add("activa");
}

function mostrarFeedback(mensaje, tipo = "neutral") {
    dom.textoFeedback.textContent = mensaje;
    dom.barraFeedback.className = `barra-feedback ${tipo}`;
}

// --------------------------------------------------------------------------
// 7. CONTROL DE FLUJO DE PARTIDA, MISIONES Y FASES
// --------------------------------------------------------------------------
function iniciarNuevaPartida() {
    sonido.iniciarContexto();

    // Reiniciar todas las variables de estado
    estado.enEjecucion = true;
    estado.pausado = false;
    estado.enTransicion = false;
    estado.tiempoTransicionRestante = 0;

    estado.puntos = 0;
    estado.vidas = CONFIG.VIDAS_INICIALES;
    estado.tiempoEfectivo = 0;
    estado.tiempoMisionActual = 0;
    estado.indiceFaseActual = 0;

    estado.colaMisiones = generarColaMisionesAleatoria();
    estado.indiceMisionActual = 0;
    estado.misionesCompletadas = [estado.colaMisiones[0]];

    estado.policia.carril = 2;
    estado.policia.yActual = obtenerCentroYCarril(2);
    estado.policia.animacionCaptura = 0;

    estado.ciudadanos = [];
    estado.efectosVisuales = [];
    estado.temporizadorSpawn = 0.4;

    dom.overlayPausa.classList.add("oculto");
    dom.overlayTransicion.classList.add("oculto");
    dom.btnPausa.textContent = "⏸️";

    actualizarHUD();
    mostrarPantalla("juego");

    // Lanzar aviso inicial de la primera misión (2 segundos)
    activarTransicionMision(false);

    if (estado.idAnimacion) cancelAnimationFrame(estado.idAnimacion);
    estado.ultimoTimestamp = performance.now();
    estado.idAnimacion = requestAnimationFrame(buclePrincipal);
}

/**
 * Muestra la tarjeta educativa de 2 segundos antes de iniciar cada misión.
 * Si coincide con el cambio de fase (minuto 1 o minuto 2), integra ambos avisos.
 */
function activarTransicionMision(huboCambioFase) {
    const mision = estado.colaMisiones[estado.indiceMisionActual];
    const fase = FASES_AMBIENTALES[estado.indiceFaseActual];

    estado.enTransicion = true;
    estado.tiempoTransicionRestante = CONFIG.DURACION_TRANSICION;

    if (huboCambioFase) {
        dom.transicionFaseAviso.textContent = `${fase.icono} ¡CAMBIO DE FASE: ${fase.nombre}! (Aumenta la velocidad)`;
        dom.transicionFaseAviso.classList.remove("oculto");
        sonido.cambioFase();
    } else {
        dom.transicionFaseAviso.classList.add("oculto");
        sonido.cambioMision();
    }

    dom.transicionNumero.textContent = `MISIÓN ${estado.indiceMisionActual + 1} DE 9`;
    dom.transicionTitulo.textContent = mision.orden;
    dom.transicionExplicacion.textContent = mision.explicacion;
    dom.progresoTransicionFill.style.width = "100%";

    dom.overlayTransicion.classList.remove("oculto");
    mostrarFeedback(`Misión ${estado.indiceMisionActual + 1}: ${mision.nombre} — ${mision.explicacion}`, "neutral");
}

function actualizarHUD() {
    const mision = estado.colaMisiones[estado.indiceMisionActual];
    const fase = FASES_AMBIENTALES[estado.indiceFaseActual];
    const tiempoRestante = CONFIG.DURACION_PARTIDA - estado.tiempoEfectivo;

    // Corazones de vida
    let corazones = "";
    for (let i = 0; i < CONFIG.VIDAS_INICIALES; i++) {
        corazones += i < estado.vidas ? "❤️" : "🖤";
    }
    dom.hudVidas.textContent = corazones;

    dom.hudPuntos.textContent = estado.puntos;
    dom.hudTiempo.textContent = formatearTiempo(tiempoRestante);
    dom.hudFase.textContent = `${fase.icono} ${fase.nombre}`;
    dom.hudProgresoMision.textContent = `Misión ${estado.indiceMisionActual + 1} / 9`;
    dom.hudMisionTitulo.textContent = mision.orden;
    dom.hudMisionPista.textContent = mision.explicacion;
}

function alternarPausa() {
    if (!estado.enEjecucion || estado.enTransicion) return;
    estado.pausado = !estado.pausado;

    if (estado.pausado) {
        dom.overlayPausa.classList.remove("oculto");
        dom.btnPausa.textContent = "▶️";
    } else {
        dom.overlayPausa.classList.add("oculto");
        dom.btnPausa.textContent = "⏸️";
        estado.ultimoTimestamp = performance.now();
    }
}

function finalizarPartida(victoria) {
    estado.enEjecucion = false;
    if (estado.idAnimacion) cancelAnimationFrame(estado.idAnimacion);

    guardarRecordSiSupera();
    cargarRecord();

    const faseAlcanzada = FASES_AMBIENTALES[estado.indiceFaseActual].nombre;

    if (victoria) {
        sonido.victoria();
        document.getElementById("resultado-icono").textContent = "🏆";
        document.getElementById("resultado-titulo").textContent = "¡MISIÓN CUMPLIDA, OFICIAL!";
        document.getElementById("resultado-mensaje").textContent =
            "¡Has protegido el banco durante todo tu turno! Otro policía acaba de llegar para relevarte y continuar la vigilancia.";
    } else {
        sonido.derrota();
        document.getElementById("resultado-icono").textContent = "🚨";
        document.getElementById("resultado-titulo").textContent = "¡EL BANCO HA SIDO VULNERADO!";
        document.getElementById("resultado-mensaje").textContent =
            "Te has quedado sin vidas antes de finalizar el turno. Revisa las definiciones matemáticas e inténtalo nuevamente.";
    }

    document.getElementById("res-puntos").textContent = `${estado.puntos} pts`;
    document.getElementById("res-record").textContent = `${estado.record} pts`;
    document.getElementById("res-tiempo").textContent = formatearTiempo(estado.tiempoEfectivo);
    document.getElementById("res-fase").textContent = faseAlcanzada;

    // Mostrar las categorías practicadas en esta partida
    const contenedorChips = document.getElementById("lista-categorias-practicadas");
    contenedorChips.innerHTML = "";
    document.getElementById("res-misiones-count").textContent = estado.misionesCompletadas.length;

    estado.misionesCompletadas.forEach((cat, idx) => {
        const chip = document.createElement("span");
        chip.className = "chip-cat";
        chip.textContent = `${idx + 1}. ${cat.nombre}`;
        contenedorChips.appendChild(chip);
    });

    mostrarPantalla("resultados");
}

// --------------------------------------------------------------------------
// 8. GENERACIÓN DE CIUDADANOS Y DETECCIÓN DE COLISIONES
// --------------------------------------------------------------------------
const PALETA_ROPA = ["#3b82f6", "#10b981", "#8b5cf6", "#ec4899", "#f97316", "#14b8a6", "#6366f1"];
const PALETA_PIEL = ["#fde68a", "#fed7aa", "#d97706", "#f5d0fe", "#e2e8f0"];

function generarCiudadano() {
    const fase = FASES_AMBIENTALES[estado.indiceFaseActual];
    if (estado.ciudadanos.length >= fase.maxSimultaneos) return;

    const mision = estado.colaMisiones[estado.indiceMisionActual];

    // Elegir un carril que no tenga un ciudadano recién aparecido demasiado cerca
    const carrilesDisponibles = [];
    for (let c = 0; c < CONFIG.TOTAL_CARRILES; c++) {
        const ocupadoCerca = estado.ciudadanos.some(
            ciu => ciu.carril === c && ciu.x > CONFIG.ANCHO_CANVAS - 160
        );
        if (!ocupadoCerca) carrilesDisponibles.push(c);
    }
    if (carrilesDisponibles.length === 0) return;

    const carrilElegido = carrilesDisponibles[enteroAleatorio(0, carrilesDisponibles.length - 1)];

    // 55% de probabilidad de generar un número que cumpla la misión actual, 45% ciudadano inocente
    const esObjetivo = Math.random() < 0.55;
    const numero = esObjetivo ? mision.generarObjetivo() : mision.generarDistractor();

    estado.ciudadanos.push({
        x: CONFIG.ANCHO_CANVAS + 35,
        carril: carrilElegido,
        y: obtenerCentroYCarril(carrilElegido),
        numero: numero,
        velocidad: fase.velocidadBase * (0.92 + Math.random() * 0.2),
        ancho: 52,
        alto: 56,
        colorRopa: PALETA_ROPA[enteroAleatorio(0, PALETA_ROPA.length - 1)],
        colorPiel: PALETA_PIEL[enteroAleatorio(0, PALETA_PIEL.length - 1)],
        tieneSombrero: Math.random() < 0.35,
        pasoAnim: Math.random() * Math.PI * 2
    });
}

function crearEfectoVisual(x, y, texto, color, tipo = "texto") {
    estado.efectosVisuales.push({
        x,
        y,
        texto,
        color,
        tipo,
        vida: 1.1,
        vidaMax: 1.1
    });
}

/**
 * Evalúa colisiones físicas reales en el mismo carril y llegada al banco.
 * IMPORTANTE: Evalúa dinámicamente contra la misión activa en ese instante.
 */
function verificarColisionesYLimites() {
    const misionActiva = estado.colaMisiones[estado.indiceMisionActual];
    const pol = estado.policia;

    for (let i = estado.ciudadanos.length - 1; i >= 0; i--) {
        const c = estado.ciudadanos[i];

        // 1. Verificar contacto físico con el policía (mismo carril + superposición horizontal)
        const mismoCarril = c.carril === pol.carril;
        const distanciaHorizontal = Math.abs(c.x - CONFIG.X_POLICIA);
        const umbralColision = (pol.ancho + c.ancho) * 0.44;

        if (mismoCarril && distanciaHorizontal <= umbralColision) {
            // Evaluar el número del ciudadano según la misión activa
            const perteneceAMision = misionActiva.evaluar(c.numero);
            const explicacion = misionActiva.explicarCaso(c.numero, perteneceAMision);

            pol.animacionCaptura = 0.35;

            if (perteneceAMision) {
                // CAPTURA CORRECTA: se revela identidad de ladrón
                estado.puntos += 1;
                sonido.capturaCorrecta();
                mostrarFeedback(explicacion, "exito");
                crearEfectoVisual(c.x, c.y - 20, "+1 ¡LADRÓN!", "#16a34a", "arresto");
            } else {
                // CAPTURA INCORRECTA: ciudadano inocente
                estado.vidas -= 1;
                sonido.capturaIncorrecta();
                mostrarFeedback(explicacion, "error");
                crearEfectoVisual(c.x, c.y - 20, "-1 VIDA (Inocente)", "#dc2626", "error");
            }

            estado.ciudadanos.splice(i, 1);
            actualizarHUD();

            if (estado.vidas <= 0) {
                finalizarPartida(false);
                return;
            }
            continue;
        }

        // 2. Verificar si el ciudadano cruza la entrada del banco (extremo izquierdo)
        if (c.x <= CONFIG.X_ENTRADA_BANCO) {
            const eraLadronActivo = misionActiva.evaluar(c.numero);

            if (eraLadronActivo) {
                // ESCAPE DE UN LADRÓN: pierde 1 vida y 2 puntos (mínimo 0)
                estado.vidas -= 1;
                estado.puntos = Math.max(0, estado.puntos - 2);
                sonido.escapeLadron();
                mostrarFeedback(
                    `¡ESCAPÓ UN LADRÓN! El número ${c.numero} pertenecía a "${misionActiva.nombre}". (-1 vida, -2 pts)`,
                    "error"
                );
                crearEfectoVisual(CONFIG.X_ENTRADA_BANCO + 30, c.y - 15, "¡ESCAPÓ! -2 pts", "#ef4444", "escape");
            }
            // Si es ciudadano inocente, entra al banco sin penalización

            estado.ciudadanos.splice(i, 1);
            actualizarHUD();

            if (estado.vidas <= 0) {
                finalizarPartida(false);
                return;
            }
        }
    }
}

// --------------------------------------------------------------------------
// 9. BUCLE PRINCIPAL DE ACTUALIZACIÓN (BASADO EN DELTA TIME)
// --------------------------------------------------------------------------
function buclePrincipal(timestamp) {
    if (!estado.enEjecucion) return;

    const dt = Math.min((timestamp - estado.ultimoTimestamp) / 1000, 0.1);
    estado.ultimoTimestamp = timestamp;

    if (!estado.pausado) {
        actualizarLogica(dt);
    }

    dibujarEscenarioCompleto();
    estado.idAnimacion = requestAnimationFrame(buclePrincipal);
}

function actualizarLogica(dt) {
    // Si estamos en la pausa educativa de 2 segundos entre misiones:
    // No avanza el temporizador, no se mueven personajes, no hay colisiones ni spawns.
    if (estado.enTransicion) {
        estado.tiempoTransicionRestante -= dt;
        const porcentaje = Math.max(0, (estado.tiempoTransicionRestante / CONFIG.DURACION_TRANSICION) * 100);
        dom.progresoTransicionFill.style.width = `${porcentaje}%`;

        if (estado.tiempoTransicionRestante <= 0) {
            estado.enTransicion = false;
            dom.overlayTransicion.classList.add("oculto");
        }
        return;
    }

    // 1. Avanzar tiempo efectivo de partida y misión
    estado.tiempoEfectivo += dt;
    estado.tiempoMisionActual += dt;

    // Verificar fin de los 3 minutos efectivos (Victoria)
    if (estado.tiempoEfectivo >= CONFIG.DURACION_PARTIDA) {
        estado.tiempoEfectivo = CONFIG.DURACION_PARTIDA;
        actualizarHUD();
        finalizarPartida(true);
        return;
    }

    // Verificar cambio de misión cada 20 segundos efectivos
    if (estado.tiempoMisionActual >= CONFIG.DURACION_MISION) {
        estado.tiempoMisionActual -= CONFIG.DURACION_MISION;
        estado.indiceMisionActual += 1;

        if (estado.indiceMisionActual >= estado.colaMisiones.length) {
            finalizarPartida(true);
            return;
        }

        estado.misionesCompletadas.push(estado.colaMisiones[estado.indiceMisionActual]);

        // Verificar si también corresponde cambio de fase ambiental (cada 3 misiones = 60s)
        const nuevaFase = Math.min(2, Math.floor(estado.indiceMisionActual / 3));
        const huboCambioFase = nuevaFase !== estado.indiceFaseActual;
        estado.indiceFaseActual = nuevaFase;

        actualizarHUD();
        // Al iniciar la transición, se detienen personajes y spawns en pantalla sin borrarlos
        activarTransicionMision(huboCambioFase);
        return;
    }

    // 2. Movimiento vertical suave del policía entre carriles
    const yObjetivoPolicia = obtenerCentroYCarril(estado.policia.carril);
    estado.policia.yActual += (yObjetivoPolicia - estado.policia.yActual) * Math.min(1, dt * 18);
    if (estado.policia.animacionCaptura > 0) {
        estado.policia.animacionCaptura = Math.max(0, estado.policia.animacionCaptura - dt);
    }

    // 3. Generación periódica de ciudadanos desde la derecha
    const faseActual = FASES_AMBIENTALES[estado.indiceFaseActual];
    estado.temporizadorSpawn -= dt;
    if (estado.temporizadorSpawn <= 0) {
        generarCiudadano();
        estado.temporizadorSpawn = faseActual.intervaloAparicion * (0.8 + Math.random() * 0.4);
    }

    // 4. Desplazamiento horizontal de derecha a izquierda de ciudadanos
    for (let i = 0; i < estado.ciudadanos.length; i++) {
        const c = estado.ciudadanos[i];
        c.x -= c.velocidad * dt;
        c.pasoAnim += dt * 9;
    }

    // 5. Actualizar efectos visuales flotantes
    for (let i = estado.efectosVisuales.length - 1; i >= 0; i--) {
        const ef = estado.efectosVisuales[i];
        ef.y -= 32 * dt;
        ef.vida -= dt;
        if (ef.vida <= 0) {
            estado.efectosVisuales.splice(i, 1);
        }
    }

    // 6. Verificar colisiones físicas y entradas al banco
    verificarColisionesYLimites();
    actualizarHUD();
}

// --------------------------------------------------------------------------
// 10. RENDERIZADO 2D EN CANVAS (ESCENARIO, BANCO, POLICÍA, CIUDADANOS)
// --------------------------------------------------------------------------
function dibujarEscenarioCompleto() {
    ctx.clearRect(0, 0, CONFIG.ANCHO_CANVAS, CONFIG.ALTO_CANVAS);

    dibujarCieloYCiudad();
    dibujarCalzadaYCarriles();
    dibujarBanco();

    // Ordenar entidades por carril para correcta superposición visual (profundidad 2.5D)
    const entidades = [
        { tipo: "policia", carril: estado.policia.carril, ref: estado.policia },
        ...estado.ciudadanos.map(c => ({ tipo: "ciudadano", carril: c.carril, ref: c }))
    ];
    entidades.sort((a, b) => a.carril - b.carril);

    for (const ent of entidades) {
        if (ent.tipo === "policia") {
            dibujarPolicia(ent.ref);
        } else {
            dibujarCiudadano(ent.ref);
        }
    }

    dibujarEfectosVisuales();
}

function dibujarCieloYCiudad() {
    const faseId = FASES_AMBIENTALES[estado.indiceFaseActual].id;
    const gradCielo = ctx.createLinearGradient(0, 0, 0, CONFIG.Y_INICIO_CALLE);

    if (faseId === "manana") {
        gradCielo.addColorStop(0, "#38bdf8");
        gradCielo.addColorStop(1, "#bae6fd");
    } else if (faseId === "tarde") {
        gradCielo.addColorStop(0, "#7c2d12");
        gradCielo.addColorStop(0.5, "#f97316");
        gradCielo.addColorStop(1, "#fde047");
    } else {
        gradCielo.addColorStop(0, "#090d16");
        gradCielo.addColorStop(1, "#1e293b");
    }

    ctx.fillStyle = gradCielo;
    ctx.fillRect(0, 0, CONFIG.ANCHO_CANVAS, CONFIG.Y_INICIO_CALLE);

    // Sol, atardecer o luna/estrellas
    if (faseId === "manana") {
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(880, 42, 24, 0, Math.PI * 2);
        ctx.fill();
    } else if (faseId === "tarde") {
        ctx.fillStyle = "#fb923c";
        ctx.beginPath();
        ctx.arc(840, 88, 30, 0, Math.PI * 2);
        ctx.fill();
    } else {
        // Estrellas y luna nocturna
        ctx.fillStyle = "#f8fafc";
        const estrellas = [[320, 25], [450, 40], [580, 20], [700, 35], [810, 22], [930, 45]];
        estrellas.forEach(([sx, sy]) => {
            ctx.beginPath();
            ctx.arc(sx, sy, 2, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(890, 38, 20, 0, Math.PI * 2);
        ctx.fill();
    }

    // Silueta de edificios urbanos de fondo
    const edificios = [
        { x: 240, w: 95, h: 95, colorDia: "#94a3b8", colorNoche: "#334155" },
        { x: 345, w: 120, h: 118, colorDia: "#64748b", colorNoche: "#1e293b" },
        { x: 475, w: 85, h: 82, colorDia: "#94a3b8", colorNoche: "#334155" },
        { x: 570, w: 130, h: 110, colorDia: "#64748b", colorNoche: "#1e293b" },
        { x: 710, w: 100, h: 90, colorDia: "#94a3b8", colorNoche: "#334155" },
        { x: 820, w: 140, h: 105, colorDia: "#64748b", colorNoche: "#1e293b" }
    ];

    edificios.forEach(ed => {
        const yEd = CONFIG.Y_INICIO_CALLE - ed.h;
        ctx.fillStyle = faseId === "noche" ? ed.colorNoche : ed.colorDia;
        ctx.fillRect(ed.x, yEd, ed.w, ed.h);
        ctx.strokeStyle = "#1e293b";
        ctx.lineWidth = 2;
        ctx.strokeRect(ed.x, yEd, ed.w, ed.h);

        // Ventanas de los edificios (iluminadas de tarde/noche)
        ctx.fillStyle = faseId === "manana" ? "#e0f2fe" : (faseId === "tarde" ? "#fef08a" : "#facc15");
        for (let wy = yEd + 14; wy < CONFIG.Y_INICIO_CALLE - 16; wy += 24) {
            for (let wx = ed.x + 14; wx < ed.x + ed.w - 18; wx += 26) {
                ctx.fillRect(wx, wy, 12, 14);
            }
        }
    });

    // Acera superior
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(0, CONFIG.Y_INICIO_CALLE - 14, CONFIG.ANCHO_CANVAS, 14);
    ctx.strokeStyle = "#1e293b";
    ctx.strokeRect(0, CONFIG.Y_INICIO_CALLE - 14, CONFIG.ANCHO_CANVAS, 14);
}

function dibujarCalzadaYCarriles() {
    const altoTotalCalzada = CONFIG.TOTAL_CARRILES * CONFIG.ALTO_CARRIL;
    const faseId = FASES_AMBIENTALES[estado.indiceFaseActual].id;

    // Asfalto principal
    ctx.fillStyle = faseId === "noche" ? "#1e293b" : "#334155";
    ctx.fillRect(0, CONFIG.Y_INICIO_CALLE, CONFIG.ANCHO_CANVAS, altoTotalCalzada);

    // Dibujar los 5 carriles horizontales claramente diferenciados
    for (let i = 0; i < CONFIG.TOTAL_CARRILES; i++) {
        const yCarril = CONFIG.Y_INICIO_CALLE + i * CONFIG.ALTO_CARRIL;

        // Sombreado alterno sutil para distinguir cada carril
        if (i % 2 === 0) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
            ctx.fillRect(0, yCarril, CONFIG.ANCHO_CANVAS, CONFIG.ALTO_CARRIL);
        }

        // Resaltar el carril activo donde está el policía
        if (i === estado.policia.carril) {
            ctx.fillStyle = "rgba(59, 130, 246, 0.18)";
            ctx.fillRect(CONFIG.X_ENTRADA_BANCO, yCarril, CONFIG.ANCHO_CANVAS - CONFIG.X_ENTRADA_BANCO, CONFIG.ALTO_CARRIL);
        }

        // Número de carril en el extremo derecho
        ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
        ctx.font = "bold 13px sans-serif";
        ctx.fillText(`CARRIL ${i + 1}`, CONFIG.ANCHO_CANVAS - 75, yCarril + 20);

        // Líneas discontinuas divisorias entre carriles
        if (i > 0) {
            ctx.save();
            ctx.strokeStyle = "#f8fafc";
            ctx.lineWidth = 3;
            ctx.setLineDash([22, 18]);
            ctx.beginPath();
            ctx.moveTo(CONFIG.X_ENTRADA_BANCO, yCarril);
            ctx.lineTo(CONFIG.ANCHO_CANVAS, yCarril);
            ctx.stroke();
            ctx.restore();
        }
    }

    // Acera inferior decorativa
    const yInferior = CONFIG.Y_INICIO_CALLE + altoTotalCalzada;
    ctx.fillStyle = "#94a3b8";
    ctx.fillRect(0, yInferior, CONFIG.ANCHO_CANVAS, CONFIG.ALTO_CANVAS - yInferior);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, yInferior);
    ctx.lineTo(CONFIG.ANCHO_CANVAS, yInferior);
    ctx.stroke();
}

function dibujarBanco() {
    const faseId = FASES_AMBIENTALES[estado.indiceFaseActual].id;
    const x = 0;
    const y = 75;
    const w = CONFIG.X_ENTRADA_BANCO;
    const h = CONFIG.ALTO_CANVAS - y - 20;

    // Estructura principal del banco en el extremo izquierdo
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);

    // Techo triangular clásico con letrero BANCO
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w + 10, y);
    ctx.lineTo(w / 2, y - 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#1e293b";
    ctx.font = "900 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BANCO", w / 2, y - 12);

    // Columnas arquitectónicas
    ctx.fillStyle = "#ffffff";
    [14, 48, 82].forEach(cx => {
        ctx.fillRect(cx, y + 10, 14, 70);
        ctx.strokeRect(cx, y + 10, 14, 70);
    });

    // Luces superiores del banco que se encienden en Tarde y Noche
    const lucesEncendidas = faseId !== "manana";
    [25, 60, 95].forEach(lx => {
        ctx.fillStyle = lucesEncendidas ? "#fde047" : "#94a3b8";
        ctx.beginPath();
        ctx.arc(lx, y + 92, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (lucesEncendidas) {
            ctx.fillStyle = "rgba(253, 224, 71, 0.22)";
            ctx.beginPath();
            ctx.arc(lx, y + 92, 18, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    // Gran puerta/entrada de bóveda a lo largo de los 5 carriles
    const yEntrada = CONFIG.Y_INICIO_CALLE + 6;
    const hEntrada = CONFIG.TOTAL_CARRILES * CONFIG.ALTO_CARRIL - 12;

    ctx.fillStyle = lucesEncendidas ? "#fef08a" : "#1e3a8a";
    ctx.fillRect(w - 26, yEntrada, 26, hEntrada);
    ctx.strokeRect(w - 26, yEntrada, 26, hEntrada);

    // Texto vertical ENTRADA
    ctx.save();
    ctx.translate(w - 13, yEntrada + hEntrada / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = lucesEncendidas ? "#1e293b" : "#ffffff";
    ctx.font = "900 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ENTRADA AL BANCO", 0, 5);
    ctx.restore();
}

function dibujarPolicia(pol) {
    const x = CONFIG.X_POLICIA;
    const y = pol.yActual;

    ctx.save();
    ctx.translate(x, y);

    // Efecto rebote al capturar
    if (pol.animacionCaptura > 0) {
        const escala = 1 + Math.sin(pol.animacionCaptura * 25) * 0.14;
        ctx.scale(escala, escala);
    }

    // Sombra en el suelo
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(0, 26, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cuerpo uniforme azul policial
    ctx.fillStyle = "#1d4ed8";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-18, -4, 36, 28, 8);
    ctx.fill();
    ctx.stroke();

    // Placa dorada en el pecho
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(7, 6, 5, 0, Math.PI * 2);
    ctx.fill();

    // Cabeza
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(0, -15, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gorra de policía
    ctx.fillStyle = "#1e3a8a";
    ctx.beginPath();
    ctx.roundRect(-16, -31, 32, 11, 4);
    ctx.fill();
    ctx.stroke();
    // Visera mirando hacia la derecha (donde vienen los ciudadanos)
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-4, -22, 24, 4);
    // Insignia de gorra
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.arc(4, -26, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Ojos expresivos mirando hacia la derecha
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(6, -15, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Sonrisa decidida
    ctx.beginPath();
    ctx.arc(5, -11, 4, 0.1 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    ctx.restore();
}

function dibujarCiudadano(c) {
    const balanceo = Math.sin(c.pasoAnim) * 2.5;

    ctx.save();
    ctx.translate(c.x, c.y + balanceo);

    // Sombra en el suelo
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.beginPath();
    ctx.ellipse(0, 26 - balanceo, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cuerpo del ciudadano
    ctx.fillStyle = c.colorRopa;
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-17, -4, 34, 27, 8);
    ctx.fill();
    ctx.stroke();

    // Cabeza
    ctx.fillStyle = c.colorPiel;
    ctx.beginPath();
    ctx.arc(0, -15, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cabello o sombrero opcional para variedad visual
    if (c.tieneSombrero) {
        ctx.fillStyle = "#475569";
        ctx.fillRect(-16, -27, 32, 5);
        ctx.fillRect(-10, -34, 20, 8);
        ctx.strokeRect(-10, -34, 20, 8);
    } else {
        ctx.fillStyle = "#1e293b";
        ctx.beginPath();
        ctx.arc(0, -18, 14, Math.PI, 0);
        ctx.fill();
    }

    // Ojos mirando hacia la izquierda (hacia el banco)
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(-5, -14, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Cartel blanco grande y de alto contraste con el número visible
    const textoNum = String(c.numero);
    const anchoCartel = Math.max(46, textoNum.length * 14 + 16);

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-anchoCartel / 2, -2, anchoCartel, 26, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.font = "900 18px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(textoNum, 0, 12);

    ctx.restore();
}

function dibujarEfectosVisuales() {
    for (const ef of estado.efectosVisuales) {
        const alfa = Math.max(0, ef.vida / ef.vidaMax);
        ctx.save();
        ctx.globalAlpha = alfa;

        // Si es un arresto, dibujar ícono de ladrón descubierto con antifaz
        if (ef.tipo === "arresto") {
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            ctx.roundRect(ef.x - 22, ef.y - 34, 44, 14, 6);
            ctx.fill();
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(ef.x - 9, ef.y - 27, 3, 0, Math.PI * 2);
            ctx.arc(ef.x + 9, ef.y - 27, 3, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.font = "900 16px sans-serif";
        ctx.textAlign = "center";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.strokeText(ef.texto, ef.x, ef.y);
        ctx.fillStyle = ef.color;
        ctx.fillText(ef.texto, ef.x, ef.y);
        ctx.restore();
    }
}

// --------------------------------------------------------------------------
// 11. EVENTOS DE TECLADO Y BOTONES DE INTERFAZ
// --------------------------------------------------------------------------
function moverPolicia(direccion) {
    // Bloquear controles durante pausa general o transición de 2 segundos
    if (!estado.enEjecucion || estado.pausado || estado.enTransicion) return;

    const nuevoCarril = estado.policia.carril + direccion;
    if (nuevoCarril >= 0 && nuevoCarril < CONFIG.TOTAL_CARRILES) {
        estado.policia.carril = nuevoCarril;
    }
}

document.addEventListener("keydown", (evento) => {
    if (evento.key === "ArrowUp") {
        evento.preventDefault();
        moverPolicia(-1);
    } else if (evento.key === "ArrowDown") {
        evento.preventDefault();
        moverPolicia(1);
    } else if (evento.key === "p" || evento.key === "P") {
        if (estado.enEjecucion) alternarPausa();
    }
});

// Botones de navegación y pantallas
document.getElementById("btn-jugar").addEventListener("click", iniciarNuevaPartida);
document.getElementById("btn-volver-jugar").addEventListener("click", iniciarNuevaPartida);
document.getElementById("btn-reiniciar-pausa").addEventListener("click", iniciarNuevaPartida);

document.getElementById("btn-volver-menu").addEventListener("click", () => {
    mostrarPantalla("inicio");
});

document.getElementById("btn-salir-inicio").addEventListener("click", () => {
    estado.enEjecucion = false;
    if (estado.idAnimacion) cancelAnimationFrame(estado.idAnimacion);
    mostrarPantalla("inicio");
});

// Modal de Instrucciones (accesible desde Inicio y desde el HUD del juego)
function abrirInstrucciones() {
    if (estado.enEjecucion && !estado.pausado && !estado.enTransicion) {
        alternarPausa();
    }
    dom.modalInstrucciones.classList.remove("oculto");
}

function cerrarInstrucciones() {
    dom.modalInstrucciones.classList.add("oculto");
}

document.getElementById("btn-instrucciones").addEventListener("click", abrirInstrucciones);
document.getElementById("btn-ayuda-juego").addEventListener("click", abrirInstrucciones);
document.getElementById("btn-cerrar-instrucciones").addEventListener("click", cerrarInstrucciones);
document.getElementById("btn-entendido").addEventListener("click", cerrarInstrucciones);

// Controles en pantalla de juego
dom.btnPausa.addEventListener("click", alternarPausa);
document.getElementById("btn-reanudar").addEventListener("click", alternarPausa);

dom.btnSonido.addEventListener("click", () => {
    sonido.activo = !sonido.activo;
    dom.btnSonido.textContent = sonido.activo ? "🔊" : "🔇";
    if (sonido.activo) sonido.iniciarContexto();
});

document.getElementById("btn-subir").addEventListener("click", () => moverPolicia(-1));
document.getElementById("btn-bajar").addEventListener("click", () => moverPolicia(1));

// Inicialización al cargar la página
cargarRecord();