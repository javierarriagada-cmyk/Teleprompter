// EL MODELO ÚNICO -G3, METODO-2026-12, sección 3-. Port de teleprom/Motor de Sigo/metodo-2026-12/modelo.ts.
//
// Un solo estado -cuánta probabilidad tiene cada lugar del guion, leyendo o improvisando-, más el ritmo y
// la voz. -G6- Es el único motor de la voz: motorModelo.ts lo envuelve en la interfaz de la vista, y todo lo
// que la pantalla pide -renglón, subrayado, pastilla, barra, ventana, registro y gestos- sale de aquí. Antes:
// «Encendido con el interruptor del modelo reemplaza, para la pantalla, a la correa, el freno, la inercia, las
// ventanas y los techos del motor de hoy. El motor de hoy NO se borra: los dos conviven, y apagado el
// interruptor este archivo ni se usa en la app.» El interruptor y el motor viejo salieron en G6.
// Fuentes: el seguimiento de partituras con HMM -Raphael 1999, Cont 2010- y su versión con errores,
// repeticiones y saltos arbitrarios en O(N) -Nakamura y otros 2016-.
//
// Diferencias con el prototipo, todas pedidas por la orden G3:
//   - importa de ./tokensGuion -desde G6; antes de ./seguidor- y ./cifras, no de una ruta del PC;
//   - sin E_MAX -era P_OIR / F_MIN- ni LAT_PARCIAL_MS -estaba en 0-: quedan los 22 parámetros de 3.12;
//   - SALTA2 deja de ser parámetro: es 0,3 × SALTA1, como dice 3.12;
//   - las cifras pasan a palabras solo en castellano: en inglés y portugués una cifra es una palabra;
//   - recolocar(token) -el arrastre del texto- y reiniciar() -Parar, o un punto nuevo en LISTO-.
import type { Guion } from '../datos/modelo'
// -G6- tokenizarGuion y normalizar pasaron a tokensGuion.ts al borrarse el seguidor viejo. Antes:
// import { tokenizarGuion, normalizar } from './seguidor'
import { tokenizarGuion, normalizar } from './tokensGuion'
// -G6- la comparación por sonido del inglés, la misma que usaba el seguidor viejo
import { suenanParecido } from './fonetica'
import { cifraEnPalabras } from './cifras'

// LOS 22 PARÁMETROS -3.12-. Cada uno tiene un significado que se puede medir; los valores de partida son
// los del prototipo y los cambios de G3 llevan su «Antes:» con el número medido que los justifica.
export const PARAM = {
  // 1. transiciones: qué puede pasar entre una palabra oída y la siguiente -suman ~1; se normaliza igual-
  SIG: 0.8, //            era la palabra siguiente del guion
  // -G3- Antes: SALTA1: 0.05. Con 0,08 una palabra que Vosk no oyó se recupera antes: toma 6, tarde 16 → 15,1 %
  // y peor atraso −9,3 → −8,5; toma 5, peor atraso −8,8 → −6,7; toma 7, renglón 57,7 → 58,3 %. Lo único que
  // empeoró: toma 5, quieto 2,6 → 2,7 % -ver informe-G3.md, tabla de cambios, paso 5-.
  SALTA1: 0.08, //        se comió una palabra -o Vosk no la oyó-; comerse dos vale 0,3 de esto
  // -G3- Antes: SOBRA: 0.04. Una palabra que no se parece a nada pesa E_OTRA en todos lados, así que con 0,04
  // «seguir» -0,8 × 0,1- le ganaba a «sobra» y la pantalla avanzaba con cada palabra que Vosk inventaba: la
  // cita corta de 6 palabras pasaba al renglón siguiente con «sobre» -desvío +1,7-. Con 0,08 quedan las 4
  // citas cortas en su renglón y el tiempo quieto baja en 5 de las 7 tomas -toma 1: 4,0 → 2,1 %; toma 7 sube
  // 2,4 → 2,5-.
  SOBRA: 0.08, //         palabra de más suelta: repetición, muletilla
  SALIR: 0.02, //         empieza a improvisar
  ATRAS: 0.03, //         relee: vuelve hasta ATRAS_MAX palabras
  // -G3- Antes: LEJOS: 0.0001. Con 0,001 el mejor lugar cruza antes al párrafo nuevo: saltos 10 → 11 de 14 y
  // citas largas que vuelven 4 → 5 de 7; literal, frase repetida y pausa no cambiaron en ninguna toma.
  // -G4- B1. Contado en la vara de las 13 lecturas -7 tomas, ventana-1, ventana-2, largas-: 13 saltos lejanos en
  // 8357 pasos desde lectura = 0,00156. Ninguna fila de 4.3 empeoró -ver informe-G4.md, tabla B1-.
  // Antes: LEJOS: 0.001
  LEJOS: 0.00156, //      salta a cualquier parte del guion -párrafo, página-
  SEGUIR_FUERA: 0.85, //  improvisando, sigue improvisando
  // -G4- B1. Contado: de 321 pasos desde fuera, 8 vuelven lejos = 0,0249. Ninguna fila de 4.3 empeoró.
  // Antes: VOLVER_LEJOS: 0.002
  VOLVER_LEJOS: 0.0249, // termina de improvisar y retoma en otra parte
  // 2. pesos: cuánto pesa cada coincidencia -razón de verosimilitud contra una palabra cualquiera-
  // -G4- B1. Contado: 7371 exactas de 8432 palabras del guion dichas = 0,874. Ninguna fila de 4.3 empeoró.
  // Antes: P_OIR: 0.8
  P_OIR: 0.874, //        Vosk oye bien una palabra del guion -medido: 85-89 % exactas-
  F_MIN: 0.002, //        frecuencia mínima: una palabra única pesa a lo más P_OIR / F_MIN
  E_PARECIDA: 0.3, //     parecida -4 letras o más-: 30 % de la exacta
  E_OTRA: 0.1, //         no se parece: Vosk la cambió por otra
  // 3. tiempo y voz
  RITMO_INICIAL: 2.3, //  palabras por segundo de voz, hasta que llega el primer FINAL con 3 palabras
  // -G3- Antes: EXTRA_MAX: 0.7. Con la regla del renglón nuevo con voz -mostrar- el adelanto ya no empuja de
  // renglón en las pausas, y 0,9 baja el tiempo quieto en las 7 tomas -toma 5: 2,7 → 2,5 %- y el retomar
  // -toma 7: 521 → 401 ms-; ningún otro número de 4.3 empeoró.
  EXTRA_MAX: 0.9, //      cuánto puede ir la pantalla delante de la última palabra oída
  RITMO_FACTOR: 0.85, //  fracción del ritmo con que se adelanta: adelantarse se nota más que ir medio paso atrás
  VOZ_FACTOR: 3, //       hay voz si el volumen pasa 3 veces el piso de los últimos 15 s
  RMS_MIN: 0.0005, //     y además este mínimo: con el micrófono mudo el piso es casi 0
  // 4. pantalla -3.10-
  ALCANCE: 4, //          -G3b- la pantalla avanza a lo más 4 veces el ritmo del lector: alcanza sin saltar. Antes: no existía, como las 2 siguientes
  ALCANCE_LIBRE: 2, //    -G3b- hasta 2 palabras de una vez no se frenan: es el paso normal de un parcial
  PALABRAS_VUELTA: 1, //  -G3b- palabras desde que el mejor lugar saltó que bastan para volver adonde estaba el lector
  CERCA: 8, //            hasta 8 palabras adelante se sigue sin pedir confirmación
  ATRAS_VISIBLE: 12, //   hacia atrás, hasta 12 palabras -lo que se ve arriba- no se mueve nunca
  CONF_SEGUIR: 0.5, //    masa a ±2 del mejor lugar para moverse
  CONF_SALTO: 0.9, //     y para un salto lejano
  // -G3- Antes: PALABRAS_SALTO: 6. Con 6, solo 2 de 14 saltos llegaban al renglón nuevo en 3 s -mediana 4,1 s- y
  // solo 2 de 7 citas largas volvían al hueco en 3 s. Se cuentan desde que el mejor lugar ya saltó -que pide 1 a
  // 3 palabras-: con 2 el salto se cree a la 3.ª-5.ª palabra del lugar nuevo, y una cita corta -hasta 6- ya
  // terminó cuando llega esa palabra, por el retraso de Vosk. Saltos 2 → 10 de 14; literal sin cambios.
  // -G3b- Antes: solo PALABRAS_SALTO: 2. Con eso bastaban dos palabras que calzaran lejos para creer un salto:
  // improvisacion-1795395279018-1, de la palabra 188 a la 247 a los 93,8 s, por «estamos condenados a», que el
  // guion tiene de verdad en 244-246 -419 de eExacta al saltar, sin ATRAS_EVIDENCIA-. Ahora el salto pide
  // además EVIDENCIA_SALTO.
  // Medido en las tomas -saltos en 3 s de 14, citas cortas quietas de 4, largas que vuelven de 7, saltos falsos en
  // las 10 improvisaciones-. Solo evidencia, en eExacta sumada: 300 → 11, 3, -, 1; 600 → 8, 3, 2; 1000 → 2. Solo
  // evidencia en logaritmo -3 a 6-: el salto falso no se va con ningún umbral. Las dos juntas -2 palabras y
  // evidencia, con la vuelta de mostrar y ATRAS_EVIDENCIA-, en palabras únicas: 1 a 1,5 → 10, 4, 7, 1; 1,625 y
  // 1,8 → 10, 4, 7, 0; 2 → 9; 2,2 y 2,5 → 8. Se usa 1,8: lejos del salto falso -que junta entre 1,5 y 1,625- y
  // de la pérdida de saltos. Con 1 palabra en vez de 2 -sin ATRAS_EVIDENCIA-: 11, 3 -«Sócrates habría» mueve la
  // pantalla-, 7, 0.
  // PALABRAS_SALTO: 2 //    palabras seguidas, en orden y con confianza, que confirman un salto lejano
  PALABRAS_SALTO: 2, //   palabras desde que el mejor lugar saltó, y además...
  EVIDENCIA_SALTO: 1.8, // -G3b- ...la evidencia del lugar nuevo: la suma de eExacta de las palabras que calzan
  //                      ahí desde el salto, en palabras únicas -una palabra que el guion tiene una sola vez vale
  //                      1: P_OIR / F_MIN = 400, o P_OIR × S si el guion es corto-. «Que» o «a» valen 0,03 a 0,1.
  //                      Dos raras -2- confirman; cuatro frecuentes -0,5 en la
  //                      prueba de G3b- no. Antes: no existía
  // -G4- B3. Volver a releer lo recién leído es mucho más probable que saltar a un lugar cualquiera: con ATRAS y
  // ATRAS_RAZON, volver 13 a 20 sub-palabras vale ATRAS × 0,15 × 0,85^(13 a 19) ≈ 1e-4 a 5e-4 por palabra, y
  // un lugar lejano cualquiera LEJOS / S ≈ 1,6e-6 -S ~ 1000-: 100 a 300 veces más, lo que vale una palabra única
  // -P_OIR / F_MIN ≈ 437-. La relectura pide una palabra única menos que el salto: 1,8 − 0,8 = 1, y
  // PALABRAS_VUELTA. Antes: no existía; la relectura pedía lo mismo que un salto lejano
  EVIDENCIA_RELEE: 1, //  evidencia que basta para volver a una relectura de hasta ATRAS_MAX
  ATRAS_EVIDENCIA: 3, //  -G3b- al saltar el mejor lugar, también cuentan hasta 3 palabras anteriores que calzan
  //                      justo antes. Antes: no existía
  // 5. -motor-ventana, 15-12-2026- LOS SALTOS FALSOS DE LA LECTURA DE 80 MINUTOS. Tres cambios chicos, cada uno con
  // su parámetro; el valor de cada uno es el medido -informe en docs/mediciones/motor-ventana/-. Con VUELTA_MS y
  // K_EVIDENCIA en Infinity y VENTANA en 0 el modelo es el de 72e965c.
  // A. LA VUELTA CADUCA. La vuelta -mostrar- no caducaba nunca: en toma-34-min la guardada a los 82.509 ms dejó
  // saltar a 92 con 1 sola palabra a los 1.149.101 y 1.202.493, 18 minutos después. Antes: no existía -sin límite-
  VUELTA_MS: 60000, //    la vuelta vale 60 s desde que se guardó
  // B. LA PALABRA ÚNICA TIENE TOPE DE VECES, SOLO EN LA EVIDENCIA. Con un guion de 14.244 palabras toda palabra
  // que aparece hasta 28 veces pesaba como única -F_MIN × S-: la cita de los 40:48 -«tierra» 16 veces, «nace» 20-
  // juntó 2,16 y saltó. Con K, la evidencia usa max(cuenta/S, min(F_MIN, K/S)): solo cambia con más de K / F_MIN =
  // 5000 sub-palabras. Las emisiones del filtro no cambian. Antes: no existía -como Infinity-
  // -motor-banda-producto, 18-12-2026- SALE K_EVIDENCIA. Con la banda el piso de la evidencia no cambia nada.
  // Medido en el estudio de la banda -17-12, punto j-: sin él, idéntico en los 91
  // casos sintéticos, en todo el banco y en las lecturas del 17-12 y de 80 minutos. Javier probó en el teléfono la
  // banda sin él -K_EVIDENCIA: Infinity, el prototipo aprobado-. Antes:
  // K_EVIDENCIA: 10,
  // C. EL SALTO LEJANO SOLO VA A LO QUE SE VE. El término lejano -LEJOS y VOLVER_LEJOS, paso- se repartía igual en
  // todo el guion. Ahora hacia atrás vale 0 -atrás queda la relectura de ATRAS_MAX y, más atrás, el dedo- y hacia
  // adelante solo va al texto que está en pantalla por debajo de la pantalla del modelo -verRango-, bajando con
  // la distancia. Medido en 101 tomas -vara, 15-12-2026-: 104 relecturas, todas de 17 palabras o menos; los
  // 12 saltos naturales hacia adelante, de 6 a 29 palabras; los 4 saltos falsos de la lectura de 80 minutos,
  // hacia atrás, por citas de unas 4 palabras. Antes: no existía -como 0-
  // Apagada -0- mientras no pase la regla para aceptar del encargo: en la lectura de 80 minutos bajó los saltos
  // falsos de 5 a 3 -157 s lejos a 17- sin perder ni atrasar un salto bueno, pero parejo -VENTANA_RAZON 1- sumó en las
  // tomas largas un salto falso -217 → 235 en toma-25 y toma-30- y una improvisación con salto, y bajando con la distancia
  // atrasa 0,6 s el salto bueno de 14:04 -782 → 812- de esa lectura. Antes: no existía -como 0-
  // -15-12-2026- Prendida con VENTANA_RAZON 0,998 por decisión de Javier: 0,6 s en un salto bueno contra 95 s con la
  // pantalla en el comienzo -40:48-, y vuelve la regla vieja de no saltar lejos hacia atrás. Antes: VENTANA: 0
  // -motor-banda-producto, 18-12-2026- SALE LA VENTANA. La banda la contiene: el salto lejano va solo adelante, hasta lo
  // que se ve -verRango- y con tope -BANDA_ADELANTE, que hace de VENTANA_TOPE-. Con la banda prendida este camino no
  // se usaba: paso() tomaba la rama de la banda primero. VENTANA_DENSIDAD y VENTANA_RAZON se quedan: la banda reparte
  // el salto lejano con ellas. Antes:
  // VENTANA: 1, //          1: el salto lejano solo a lo que se ve; 0: a todo el guion, como antes
  VENTANA_DENSIDAD: 1, // en la primera sub-palabra de la ventana, cuántas veces lo que valía cada lugar -LEJOS / S-
  // Con 1 -parejo- las tres tomas largas -toma-25, 30 y 34 min- tuvieron 30 saltos falsos y 8 improvisaciones con
  // salto; con 0,998, 0,995 o 0,99 -lo cercano vale más-, 29 y 6. En la lectura de 80 minutos 0,99 atrasa dos saltos
  // buenos -8:28 en 0,5 s y 14:04 en 0,6 s- y 0,998 uno -14:04-. Antes: no existía.
  VENTANA_RAZON: 0.998, // cuánto queda por cada sub-palabra más lejos: 1 es parejo en toda la ventana
  // -motor-banda-producto- SALE: sin lo que se ve, la banda llega a BANDA_ADELANTE. Antes:
  // VENTANA_SIN_RANGO: 100, // sub-palabras adelante si la vista no mandó qué se ve: el modelo sigue igual
  // -15-12-2026, Javier- TOPE ADELANTE: además de lo que se ve, el salto lejano no pasa de VENTANA_TOPE sub-palabras.
  // Medido en 101 tomas -vara-: los saltos buenos hacia adelante van de 6 a 29 palabras; en la lectura de 80 minutos
  // se veían unas 140 y el salto falso de las 40:06 -2429 → 2550, 121- cabía. Antes: no existía -lo que se ve-
  // -motor-banda-producto- SALE: el tope es BANDA_ADELANTE, también 60. Antes:
  // VENTANA_TOPE: 60,
  // 6. -motor-banda, 17-12-2026- LA BANDA. PROTOTIPO PARA MEDIR, rama motor-banda: no es parte del producto. Con
  // BANDA en 0 el modelo es el de b1db191, sin ningún cambio. Con BANDA en 1 el estado del filtro -R y F, paso-
  // existe solo en un tramo alrededor del ancla: BANDA_ATRAS sub-palabras atrás y BANDA_ADELANTE adelante; fuera
  // de él vale 0. El tramo se mueve con el ancla; más lejos se va con el dedo -recolocar-, que pone el ancla donde
  // se tocó. El salto lejano -LEJOS, VOLVER_LEJOS- se reparte solo hacia adelante dentro del tramo, como lo hacía
  // la ventana -VENTANA_RAZON por sub-palabra-; hacia atrás queda la relectura de ATRAS_MAX, recortada al tramo.
  // Por qué 20 y 60: en 101 tomas -vara, 15-12-2026- las 104 relecturas fueron de 17 palabras o menos y solo 3
  // vueltas pasaron de 20 -reinicios de 38, 109 y 127-; los 12 saltos naturales adelante, de 6 a 29; VENTANA_TOPE 60
  // no perdió ningún salto bueno en la lectura de 80 minutos. Se miden también otros tramos -informe «Informe motor
  // banda - 17-12.md» en Drive, carpeta «Sigo - Duet», fuera del repositorio-. Antes: no existía -como 0-
  // -motor-banda-producto, 18-12-2026- LA BANDA ES EL MOTOR: el único camino, sin interruptor ni variantes. Es el
  // prototipo que Javier probó y aprobó en su teléfono -20 atrás, 60 adelante, anclada en lo mostrado, el salto
  // adelante hasta lo que se ve, con la vuelta en el tramo, sin la alternativa B ni el piso de la evidencia-, limpio:
  // hace exactamente lo mismo, cuadro por cuadro, en los 91 casos, en todo el banco, en la lectura de 80 minutos y en
  // sus 7 lecturas del 17-12 -medido el 18-12; los 91 casos quedan vigilados en motor-banda-foto.test.ts-. Por qué
  // se apagó el motor de antes: en su lectura del
  // 17-12 -1797526540202- una cita de memoria del primer verso llevó la pantalla de 113 a 25 a los 88,7 s; con la
  // banda la pantalla se queda. Por qué 60 y no 100: con 100, la lectura 1797550361510 llevó la pantalla 98 palabras
  // adelante con una cita -14 → 112 en 12,4 s-; con 60 no pasa.
  // Antes -las opciones del estudio, motor-banda ea64503-:
  // BANDA: 0, //            1: el filtro solo existe en el tramo; 0: en todo el guion, como antes
  //   Sale: siempre prendida. Con 0 el motor era el de b1db191, el del 17-12.
  // BANDA_ANCLA: 0, //      0: la pantalla del modelo -disp-; 1: el mejor lugar del modelo -cStar-
  //   Sale: siempre lo mostrado. Anclada en cStar fallaban 6 de los 91 casos contra 4: la banda se arrastraba con la
  //   cita -el mejor lugar retrocede un poco, la banda lo sigue y la cita entra-.
  // BANDA_VISIBLE: 0, //    1: además, el salto adelante solo hasta lo último que se ve -verRango-, como la ventana
  //   Sale: siempre prendida. Javier usa la ventana flotante, a veces muy chica: con 1 el salto adelante llega solo a lo
  //   que se ve; en pantalla completa da lo mismo que 20/60 -sus 5 lecturas de pantalla completa y los 91 casos-.
  // BANDA_VUELTA: 1, //     1: el tramo incluye la vuelta de un salto adelante -banda-; 0: no
  //   Sale: siempre prendida. Sin la vuelta en el tramo fallaban 10 de los 91 casos en vez de 4 -6 citas adelante
  //   más: la pantalla quedaba de 26 a 46 palabras adelante y no volvía-.
  // BANDA_B: 0, //          > 0: alternativa B -crearModeloB-, sub-palabras en orden fuera del tramo para irse allá
  //   Sale: con 35 seguía 8 citas lejanas; con 55, en el banco, lo mismo que la banda sola, y costaba 3,5 veces más
  //   en el guion de 14 mil palabras -3,09 ms por palabra oída contra 0,79-.
  BANDA_ATRAS: 20, //     sub-palabras atrás del ancla
  BANDA_ADELANTE: 60, //  sub-palabras adelante del ancla
}
export type Param = typeof PARAM

// Constantes de estructura, que no se afinan -3.12-: la relectura llega hasta 20 palabras atrás, con razón
// 0,85 -volver 1 es más probable que volver 20-, y el piso de la voz es el percentil 15 de las últimas 150
// muestras de volumen -unos 15 s: Vosk entrega una cada ~100 ms-.
const ATRAS_MAX = 20
const ATRAS_RAZON = 0.85
const VOZ_MUESTRAS = 150
// -G6, RESPUESTA-G6-1- LA MEMORIA DEL MODELO NO CRECE CON LA LECTURA. Lo pidió Javier: una lectura de una hora no
// puede ir juntando memoria.
// VOZ_MARGEN_MS: vozMs y vozAcum solo se consultan en mostrar, con vozHasta(ms) del cuadro y vozHasta(tUltima). La
// hora más vieja que se puede pedir es la menor entre tUltima, la del último cuadro y la de la muestra que llega; y
// un FINAL que llega después pone tUltima a lo más 2,3 s antes de su llegada -medido en las 13 grabaciones del
// banco; un parcial la pone en su propia hora-. Lo anterior a esa hora menos el margen ya no se consulta y se
// borra. El margen, 30 s, es más de 10 veces lo medido. VOZ_REVISAR: cada cuántas muestras se mira si hay algo
// para borrar.
const VOZ_MARGEN_MS = 30000
const VOZ_REVISAR = 1024
// CACHE_E_MAX: las emisiones de las palabras oídas son solo un caché -se recalculan igual-. La Larga 3 junta 890
// palabras distintas de ~10 KB cada una -S × 8 bytes-. Con el tope, al llenarse se vacía y se vuelve a llenar.
const CACHE_E_MAX = 256
const VOZ_PERCENTIL = 0.15
// comerse dos palabras es 0,3 veces tan probable como comerse una -3.12, SALTA2 = 0,3 × SALTA1-
const SALTA2_DE_SALTA1 = 0.3
// -G3- cuánto antes del comienzo de la palabra siguiente se queda la pantalla mientras no hay voz nueva -ver
// mostrar-: lo justo para que el renglón sea el de la palabra oída. No se afina: es una fracción de sub-palabra.
const FIN_DE_PALABRA = 0.001
// -G4- B2. VOSK CORRIGE EL PARCIAL. Un parcial nuevo puede reescribir las últimas palabras del anterior -«sexuales
// hadas» → «pero no como una»-, y el mejor lugar retrocede 1 a 3 sub-palabras sin que el lector haya vuelto
// atrás: Odisea en 179,1 s -404 → 401- borró la evidencia del salto natural de 173,2 s y desdeSalto. Hasta 3
// sub-palabras atrás es una corrección, no un salto: la cuenta sigue. No se afina: es el largo de lo que Vosk
// reescribe -1 a 3 palabras-. Antes: no existía; un retroceso de más de 2 -nuevasPalabras- o de 1 o más
// -sumarEvidencia- reiniciaba la cuenta.
const REVISION_PARCIAL = 3
// -G4- B2. UNA PALABRA MAL OÍDA NO CORTA LA CUENTA HACIA ATRÁS. Hume en 500,9 s: Vosk oyó «imposible sirvió
// imaginamos» por «imposible si lo imaginamos»; «sirvió» no calza y la cuenta de ATRAS_EVIDENCIA paraba ahí, sin
// sumar «imposible». Se tolera 1 palabra que no calza, en lugar de 1 o 2 del guion. No se afina: más de una ya
// no es una palabra mal oída. Antes: no existía; la cuenta paraba en la primera que no calzaba.
const ATRAS_FALLOS = 1

export type PalabraOida = { w: string; ini: number; fin: number }

export type Modelo = {
  N: number
  S: number
  oirParcial(texto: string, ms: number): void
  oirFinal(pal: PalabraOida[], ms: number): void
  oirVolumen(rms: number, ms: number): void
  mostrar(ms: number): number
  recolocar(token: number): void
  reiniciar(): void
  // -motor-ventana- C: la primera y la última palabra -token- que están en pantalla. Antes: no existía
  verRango(primera: number, ultima: number): void
  // -G3b- Antes: estado(): { cStar: number; conf: number; fuera: boolean; ritmo: number; vozActual: boolean; leyendo: number; desdeSalto: number }
  estado(): { cStar: number; conf: number; fuera: boolean; ritmo: number; vozActual: boolean; leyendo: number; desdeSalto: number; evidencia: number }
  // -G6, RESPUESTA-G6-1- El token de la última sub-palabra dicha, o null si todavía no se dijo ninguna. Es lo que
  // anota el registro -calce, desde/hasta- y lo que da ultimoCalce: subtitulos.ts espera un índice de token, y c*
  // cuenta sub-palabras -sin acotaciones, con las cifras en palabras-. Solo lee: no calcula nada.
  tokenDicho(): number | null
  // -G6, RESPUESTA-G6-1 punto 3b- Cuánto guarda el modelo: muestras de volumen -vozMs, vozAcum- y emisiones en el
  // caché -cacheE-. Solo lee: es para el test de la lectura de 60 minutos, que prueba que la memoria queda plana.
  memoria(): { voz: number; cacheE: number }
  // -motor-banda- prototipo: las veces que el tramo quedó vacío y el tramo de ahora, en sub-palabras. Antes: no existía
  // -motor-banda-producto- sin las relocaciones de la alternativa B, que salió. Para las pruebas y el banco.
  // Antes: banda?(): { rescates: number; tramo: [number, number]; relocaciones?: number }
  banda(): { rescates: number; tramo: [number, number] }
}

type Sub = { w: string; tok: number; frac: number }

// -motor-banda, 17-12-2026- leven y parecida se exportan para que los guiones sintéticos -sinteticoBanda.ts- midan
// con la misma regla del motor qué palabras le parecen iguales. No cambia nada del modelo. Antes: sin export
export function leven(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}
export function parecida(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 2) return false
  return leven(a, b) <= Math.max(1, Math.floor(Math.min(a.length, b.length) / 4))
}

// -motor-banda-producto, 18-12-2026- SALE LA ALTERNATIVA B. Con 35 sub-palabras seguía 8 citas lejanas de los 91
// casos; con 55, en el banco, daba exactamente lo mismo que la banda sola y solo ayudaba en el reinicio de 110
// palabras -23,5 s contra 37,9-; costaba 3,5 veces más en el guion de 14 mil palabras. Javier aprobó la banda sin ella.
// Antes:
// // -motor-banda, 17-12-2026- ALTERNATIVA B, PROTOTIPO PARA MEDIR. La banda y, en paralelo, un segundo modelo sin
// // banda ni ventana -el salto lejano a todo el guion- que solo mira: si su mejor lugar queda fuera del tramo y avanza
// // en orden BANDA_B sub-palabras seguidas, con BANDA_B palabras oídas desde su último salto y sin improvisar -una cita
// // larga leída de corrido-, la banda se pone ahí, como con el dedo.
// // Con BANDA_B en 0 no existe. Antes: no existía
// function crearModeloB(guion: Guion | string, inicio: number, p: Param, idioma?: string): Modelo {
//   const m = crearModeloBase(guion, inicio, { ...p, BANDA_B: 0 }, idioma)
//   const g = crearModeloBase(guion, inicio, { ...p, BANDA: 0, BANDA_B: 0, VENTANA: 0 }, idioma)
//   let desde = Number.NaN // sub-palabra donde empezó la racha en orden del modelo global
//   let previo = Number.NaN
//   let relocaciones = 0
//   return {
//     ...m,
//     oirParcial: (t, ms) => {
//       m.oirParcial(t, ms)
//       g.oirParcial(t, ms)
//     },
//     oirFinal: (pal, ms) => {
//       m.oirFinal(pal, ms)
//       g.oirFinal(pal, ms)
//     },
//     oirVolumen: (r, ms) => {
//       m.oirVolumen(r, ms)
//       g.oirVolumen(r, ms)
//     },
//     verRango: (a, b) => {
//       m.verRango(a, b)
//       g.verRango(a, b)
//     },
//     recolocar: (tok) => {
//       m.recolocar(tok)
//       g.recolocar(tok)
//       desde = previo = Number.NaN
//     },
//     reiniciar: () => {
//       m.reiniciar()
//       g.reiniciar()
//       desde = previo = Number.NaN
//     },
//     mostrar: (ms) => {
//       g.mostrar(ms)
//       const eg = g.estado()
//       const c = eg.cStar
//       // la racha: el mejor lugar global avanza en orden -0 a 3 sub-palabras, o retrocede lo que el reconocedor corrige-
//       if (!Number.isFinite(previo) || c < previo - REVISION_PARCIAL || c > previo + 8) desde = c
//       previo = c
//       const tm = m.banda!().tramo
//       const fuera = c < tm[0] || c > tm[1]
//       if (!fuera) desde = c
//       else if (c - desde >= p.BANDA_B && eg.desdeSalto >= p.BANDA_B && eg.leyendo >= p.BANDA_B && !eg.fuera && eg.conf >= p.CONF_SALTO) {
//         const tok = g.tokenDicho()
//         if (tok !== null) {
//           m.recolocar(tok + 1)
//           relocaciones++
//           desde = c
//         }
//       }
//       return m.mostrar(ms)
//     },
//     banda: () => ({ ...m.banda!(), relocaciones })
//   }
// }
//
// guion: el de la app -con su idioma- o el texto del registro. inicio: el cero del audio de Vosk en el reloj
// de los eventos -las FINAL traen ms de audio-. En el banco es inicio_audio_en_registro; en la app los motores
// ya entregan las palabras en el reloj de performance.now() -ceroAudioPerf + start × 1000, ver
// palabrasConTiempo en motor/registroVoz.ts-, así que ahí inicio es 0. idioma: si no viene, el del guion; un
// guion de texto suelto se toma en castellano, como el prototipo.
// -motor-banda-producto- sin la alternativa B, crearModelo vuelve a ser el modelo. Antes:
// export function crearModelo(guion: Guion | string, inicio: number, p: Param = PARAM, idioma?: string): Modelo {
//   return p.BANDA > 0 && p.BANDA_B > 0 ? crearModeloB(guion, inicio, p, idioma) : crearModeloBase(guion, inicio, p, idioma)
// }
//
// function crearModeloBase(guion: Guion | string, inicio: number, p: Param = PARAM, idioma?: string): Modelo {
export function crearModelo(guion: Guion | string, inicio: number, p: Param = PARAM, idioma?: string): Modelo {
  const idiomaGuion = idioma ?? (typeof guion === 'string' ? 'es' : guion.idioma || 'es')
  const enCastellano = idiomaGuion.toLowerCase().startsWith('es')
  // -G6- EL INGLÉS COMPARA TAMBIÉN POR SONIDO, como el seguidor viejo -suenanParecido, fonetica.ts-: Vosk oye
  // «write these decks» por «read this text». Se decide una vez, aquí. En castellano y portugués no cambia nada.
  const enIngles = idiomaGuion === 'en'
  // -G6- Un guion de texto suelto se tokeniza con el idioma que se pasó, para que el guion y lo oído se
  // normalicen igual -palabrasDe, abajo-. Con un Guion completo manda su idioma, como antes; en castellano da lo
  // mismo -normalizar solo cambia con 'pt'-. Antes: const tokens = tokenizarGuion(guion)
  const tokens = tokenizarGuion(guion, idiomaGuion)
  const N = tokens.length
  // El guion como lo dice la voz: sin acotaciones y, en castellano, con las cifras en palabras -«1971» son 5:
  // mil novecientos setenta y uno-. En inglés y portugués cifraEnPalabras no sirve -da palabras castellanas-:
  // la cifra queda como una palabra.
  const L: Sub[] = []
  tokens.forEach((t, i) => {
    if (t.esAcotacion) return
    const partes = (enCastellano ? cifraEnPalabras(t.palabra) : null) ?? [t.palabra]
    partes.forEach((w, j) => L.push({ w, tok: i, frac: j / partes.length }))
  })
  const S = L.length
  const cuenta = new Map<string, number>()
  for (const s of L) cuenta.set(s.w, (cuenta.get(s.w) ?? 0) + 1)
  // Antes -prototipo-: Math.min(p.E_MAX, p.P_OIR / Math.max(f, p.F_MIN)). E_MAX valía P_OIR / F_MIN, que es
  // justo el tope que ya pone el max con F_MIN: el min no cambiaba nada y sobraba un nombre.
  const eExacta = new Float64Array(S)
  for (let k = 0; k < S; k++) eExacta[k] = p.P_OIR / Math.max(cuenta.get(L[k].w)! / S, p.F_MIN)
  // -G3b- lo que pesa una palabra que el guion tiene una sola vez: la unidad de EVIDENCIA_SALTO. Antes: no existía
  // -motor-ventana- B: con el piso de la evidencia -min(F_MIN, K_EVIDENCIA / S)-, solo para la evidencia. Con
  // K_EVIDENCIA = Infinity el piso es F_MIN, como antes. Antes: const eUnica = p.P_OIR / Math.max(1 / S, p.F_MIN)
  // -motor-banda-producto, 18-12-2026- sin K_EVIDENCIA el piso vuelve a ser F_MIN y el peso de la evidencia es
  // eExacta, número por número -con K_EVIDENCIA en Infinity, min(F_MIN, Infinity) = F_MIN-. Antes:
  // const pisoEvidencia = Math.min(p.F_MIN, p.K_EVIDENCIA / Math.max(1, S))
  // const eUnica = p.P_OIR / Math.max(1 / S, pisoEvidencia)
  // const eEvidencia = new Float64Array(S)
  // for (let k = 0; k < S; k++) eEvidencia[k] = p.P_OIR / Math.max(cuenta.get(L[k].w)! / S, pisoEvidencia)
  const eUnica = p.P_OIR / Math.max(1 / S, p.F_MIN)
  const unicas = [...cuenta.keys()]
  const idxU = new Map(unicas.map((u, i) => [u, i]))
  const subU = Int32Array.from(L.map((s) => idxU.get(s.w)!))
  const cacheE = new Map<string, Float64Array>()
  function emisiones(w: string): Float64Array {
    const hecha = cacheE.get(w)
    if (hecha) return hecha
    const clase = new Int8Array(unicas.length)
    for (let u = 0; u < unicas.length; u++) {
      const t = unicas[u]
      // -G6- en inglés, lo que suena parecido también es «parecida». Antes:
      // clase[u] = w === t ? 1 : w.length >= 4 && t.length >= 4 && parecida(w, t) ? 2 : 0
      clase[u] = w === t ? 1 : (w.length >= 4 && t.length >= 4 && parecida(w, t)) || (enIngles && suenanParecido(w, t)) ? 2 : 0
    }
    const e = new Float64Array(S)
    for (let k = 0; k < S; k++) {
      const c = clase[subU[k]]
      e[k] = c === 1 ? eExacta[k] : c === 2 ? p.E_PARECIDA * eExacta[k] : p.E_OTRA
    }
    // -G6, RESPUESTA-G6-1- con tope: al llenarse, el caché se vacía -CACHE_E_MAX-. Antes: solo cacheE.set(w, e)
    if (cacheE.size >= CACHE_E_MAX) cacheE.clear()
    cacheE.set(w, e)
    return e
  }
  const gAtras = Array.from({ length: ATRAS_MAX }, (_, b) => ((1 - ATRAS_RAZON) * Math.pow(ATRAS_RAZON, b)) / (1 - Math.pow(ATRAS_RAZON, ATRAS_MAX)))
  const volver = 1 - p.SEGUIR_FUERA - p.VOLVER_LEJOS
  const salta2 = SALTA2_DE_SALTA1 * p.SALTA1

  // Un paso del filtro: R[c] = prob. de estar leyendo con c sub-palabras ya dichas; F[c], improvisando después
  // de c. Costo O(S × 25): el salto a cualquier parte se suma una vez -Nakamura 2016-.
  // -motor-banda- t: el tramo de este paso. Al repetir un parcial desde el puesto de control -avanzar- cada palabra
  // usa el tramo que tuvo la primera vez, no el de la pantalla de ahora. Antes: sin t
  // -motor-banda-producto- t siempre viene: la banda es el motor. Antes: t?: [number, number]
  function paso(R: Float64Array, F: Float64Array, w: string, t: [number, number]): [Float64Array, Float64Array] {
    const e = emisiones(w)
    const R2 = new Float64Array(S + 1)
    const F2 = new Float64Array(S + 1)
    let totR = 0
    let totF = 0
    // -motor-banda- el tramo donde existe el filtro: todo el guion sin BANDA. Antes: el for iba de 0 a S
    // -motor-banda-producto- siempre el tramo. Antes: const [b0, b1] = p.BANDA > 0 ? (t ?? banda()) : [0, S]
    const [b0, b1] = t
    for (let c = b0; c <= b1; c++) {
      const a = R[c]
      const f = F[c]
      totR += a
      totF += f
      if (a > 1e-15) {
        if (c < S) R2[c + 1] += a * p.SIG * e[c]
        if (c + 1 < S) R2[c + 2] += a * p.SALTA1 * e[c + 1]
        if (c + 2 < S) R2[c + 3] += a * salta2 * e[c + 2]
        R2[c] += a * p.SOBRA
        F2[c] += a * p.SALIR
        for (let b = 1; b <= ATRAS_MAX && c - b >= 0; b++) R2[c - b + 1] += a * p.ATRAS * gAtras[b - 1] * e[c - b]
      }
      if (f > 1e-15) {
        F2[c] += f * p.SEGUIR_FUERA
        if (c < S) R2[c + 1] += f * volver * 0.7 * e[c]
        if (c >= 1) R2[c] += f * volver * 0.15 * e[c - 1]
        if (c + 1 < S) R2[c + 2] += f * volver * 0.15 * e[c + 1]
      }
    }
    // -motor-ventana- C: con VENTANA, el salto lejano solo va a lo que se ve -ventanaLejos, abajo-; cada lugar de la
    // ventana vale lo que valía en todo el guion -LEJOS / S- por VENTANA_DENSIDAD, y baja VENTANA_RAZON por
    // sub-palabra. Hacia atrás no va nada: lo de atrás es la relectura de ATRAS_MAX. Antes, sin condición:
    // const lejos = (totR * p.LEJOS + totF * p.VOLVER_LEJOS) / Math.max(1, S)
    // for (let k = 0; k < S; k++) R2[k + 1] += lejos * e[k]
    const lejos = (totR * p.LEJOS + totF * p.VOLVER_LEJOS) / Math.max(1, S)
    // -motor-banda- el salto lejano, solo adelante y dentro del tramo; con BANDA_VISIBLE, además hasta lo que se ve.
    // Después, lo que la relectura o el paso dejaron fuera del tramo se borra.
    // -motor-banda-producto, 18-12-2026- la banda es el único camino y siempre hasta lo que se ve -antes BANDA_VISIBLE 1-.
    // Sale el camino de la ventana: con la banda prendida no se usaba, y la banda hace lo mismo dentro del tramo -lo
    // que se ve, con tope BANDA_ADELANTE-. Antes:
    // if (p.BANDA > 0) {
    //   const k0 = Math.max(0, Math.min(S - 1, ancla()))
    //   let k1 = Math.min(S - 1, b1 - 1)
    //   if (p.BANDA_VISIBLE > 0 && rangoHasta >= k0) k1 = Math.min(k1, rangoHasta)
    //   ...lo mismo que abajo...
    // } else if (p.VENTANA > 0) {
    //   const [k0, k1] = ventanaLejos()
    //   let g = lejos * p.VENTANA_DENSIDAD
    //   for (let k = k0; k <= k1 && k < S; k++) {
    //     R2[k + 1] += g * e[k]
    //     g *= p.VENTANA_RAZON
    //   }
    // } else for (let k = 0; k < S; k++) R2[k + 1] += lejos * e[k]
    const k0 = Math.max(0, Math.min(S - 1, ancla()))
    let k1 = Math.min(S - 1, b1 - 1)
    // -motor-banda-producto- si la vista no mandó lo que se ve, o lo mandado quedó atrás de la pantalla del modelo, el
    // salto llega a BANDA_ADELANTE. Javier lee en la ventana flotante, a veces de 405 × 389: ahí manda lo que se ve.
    if (rangoHasta >= k0) k1 = Math.min(k1, rangoHasta)
    let g = lejos * p.VENTANA_DENSIDAD
    for (let k = k0; k <= k1; k++) {
      R2[k + 1] += g * e[k]
      g *= p.VENTANA_RAZON
    }
    for (let c = 0; c < b0; c++) R2[c] = F2[c] = 0
    for (let c = b1 + 1; c <= S; c++) R2[c] = F2[c] = 0
    let z = 0
    for (let c = 0; c <= S; c++) z += R2[c] + F2[c]
    // -motor-banda- si nada quedó en el tramo -no debería pasar: SOBRA deja algo donde estaba-, el lector está en el
    // ancla. Se cuenta, para el informe. Antes: no existía
    // -motor-banda-producto- siempre: la banda es el motor. Antes: if (p.BANDA > 0 && !(z > 0)) {
    if (!(z > 0)) {
      rescates++
      R2[Math.max(b0, Math.min(b1, ancla()))] = 1
      z = 1
    }
    for (let c = 0; c <= S; c++) {
      R2[c] /= z
      F2[c] /= z
    }
    return [R2, F2]
  }

  // Puesto de control en el último FINAL; cada parcial se re-aplica desde ahí -Vosk corrige sus parciales-,
  // guardando el estado tras cada palabra para no repetir el prefijo que no cambió.
  let cpR: Float64Array = new Float64Array(S + 1)
  let cpF: Float64Array = new Float64Array(S + 1)
  // -motor-banda- t: el tramo con que se dio cada paso. Antes: sin t
  // -motor-banda-producto- t siempre está. Antes: t?: [number, number]
  let cache: Array<{ w: string; R: Float64Array; F: Float64Array; t: [number, number] }> = []
  function avanzar(ws: string[]) {
    let i = 0
    while (i < cache.length && i < ws.length && cache[i].w === ws[i]) i++
    // -motor-banda- los tramos de los pasos que se van a repetir: el parcial corregido se vuelve a dar donde se dio,
    // aunque la pantalla ya haya avanzado con él. Antes: no existía
    const tramos = cache.map((x) => x.t)
    cache.length = i
    let R = i ? cache[i - 1].R : cpR
    let F = i ? cache[i - 1].F : cpF
    for (; i < ws.length; i++) {
      // -motor-banda-producto- siempre con tramo. Antes: const t = p.BANDA > 0 ? (tramos[i] ?? banda()) : undefined
      const t = tramos[i] ?? banda()
      ;[R, F] = paso(R, F, ws[i], t)
      cache.push({ w: ws[i], R, F, t })
    }
    return { R, F }
  }

  let R: Float64Array = cpR
  let F: Float64Array = cpF
  let cStar = 0
  let conf = 1
  let fuera = false
  let nEnFrase = 0
  // Palabras del comienzo de la frase en curso que no cuentan: las que ya se habían oído cuando la persona
  // arrastró el texto -recolocar-. Sin esto, el parcial siguiente re-aplicaría desde el lugar nuevo palabras
  // dichas en el viejo.
  let descartar = 0
  let tUltima = Number.NEGATIVE_INFINITY
  let ritmo = p.RITMO_INICIAL
  let tMostrar = Number.NaN // -G3b- hora del último mostrar, para el alcance. Antes: no existía
  let disp = 0
  let vozMs: number[] = []
  let vozAcum: number[] = []
  let ventana: number[] = []
  let vozActual = false
  // Dos contadores, por palabra oída -3.10-. 'leyendo': palabras seguidas fuera de la improvisación -tras
  // improvisar hacen falta 2 para mover la pantalla: un «de» o un «la» sueltos no la arrastran-.
  // 'desdeSalto': palabras desde que el mejor lugar dio un salto -más de 2 atrás o más de lo que alcanzan las
  // palabras nuevas-. Un salto lejano de la pantalla se cree solo con PALABRAS_SALTO: una cita corta no la
  // mueve. Quedarse atrás NO es un salto: si el mejor lugar avanzó en orden, se alcanza.
  let prevCStar = 0
  let desdeSalto = 1e9
  let leyendo = 0
  // -G3b- LA EVIDENCIA DEL LUGAR. Por cada palabra nueva se mira el mejor lugar después de oírla: si sigue en orden
  // desde el anterior -0 a 3 sub-palabras más-, la palabra suma su peso si calza ahí; si el mejor lugar saltó, la
  // cuenta vuelve a empezar con esa palabra. El peso es el que ya usa el filtro: eExacta, grande para una palabra
  // rara y chico para una frecuente -E_PARECIDA × eExacta si solo se parece-. Un salto lejano de la pantalla pide
  // EVIDENCIA_SALTO -mostrar-. Antes: se contaban palabras -desdeSalto ≥ PALABRAS_SALTO-, sin peso.
  let evidencia = 0
  let cPista = 0
  // -G3b- dónde estaba la pantalla antes del último salto lejano -ver mostrar-; NaN si no hay a dónde volver
  let vuelta = Number.NaN
  // -motor-ventana- A: la hora en que se guardó la vuelta -VUELTA_MS-. Antes: no existía
  let tVuelta = Number.NaN
  // -motor-ventana- C: la última sub-palabra que se ve en pantalla y la primera, como las mandó la vista
  // -verRango-; −1 si no mandó nada. Antes: no existía
  let rangoDesde = -1
  let rangoHasta = -1
  // -G4- B3: dónde volvió el mejor lugar en el último retroceso -ver mostrar-; NaN si no volvió atrás. Antes: no existía
  let inicioAtras = Number.NaN
  // -motor-banda- veces que el tramo quedó vacío -paso-. Antes: no existía
  let rescates = 0

  function ponerEn(c: number) {
    cpR = new Float64Array(S + 1)
    cpF = new Float64Array(S + 1)
    cpR[c] = 1
    cache = []
    R = cpR
    F = cpF
    cStar = c
    conf = 1
    fuera = false
    prevCStar = c
    disp = c
    desdeSalto = 1e9
    leyendo = 0
    tUltima = Number.NEGATIVE_INFINITY
    // -G3b- puesto a mano o recién creado: el lugar es seguro, como si hubiera juntado toda la evidencia
    evidencia = Number.POSITIVE_INFINITY
    cPista = c
    vuelta = Number.NaN
    tVuelta = Number.NaN // -motor-ventana- A. Antes: no existía
    inicioAtras = Number.NaN // -G4- B3. Antes: no existía
  }
  ponerEn(0)

  function resumir() {
    let best = 0
    let bv = -1
    let totF = 0
    for (let c = 0; c <= S; c++) {
      if (R[c] > bv) {
        bv = R[c]
        best = c
      }
      totF += F[c]
    }
    let cerca = 0
    for (let c = Math.max(0, best - 2); c <= Math.min(S, best + 2); c++) cerca += R[c]
    cStar = best
    conf = cerca
    fuera = totF > 0.5
  }
  function nuevasPalabras(n: number) {
    if (n <= 0) return
    const avance = cStar - prevCStar
    // -G4- B2: un retroceso de hasta REVISION_PARCIAL es Vosk corrigiendo el parcial -ver REVISION_PARCIAL-.
    // Antes: if (avance < -2 || avance > 2 * n + 2) desdeSalto = 0
    if (avance < -REVISION_PARCIAL || avance > 2 * n + 2) {
      desdeSalto = 0
      // -G4- B3: el lugar adonde volvió el lector, si volvió atrás -ver mostrar-. Antes: no se guardaba
      inicioAtras = avance < 0 ? cStar : Number.NaN
    } else desdeSalto += n
    leyendo = fuera ? 0 : leyendo + n
    // -G4- B2: tras una corrección de Vosk -retroceso de hasta REVISION_PARCIAL- el lugar de referencia sigue
    // siendo el de antes de la corrección: Odisea en 179,1 s bajó a 401 y el parcial siguiente, ya en 406, contaba
    // como un salto de 5 y reiniciaba desdeSalto. Antes: prevCStar = cStar
    if (avance >= 0 || avance < -REVISION_PARCIAL) prevCStar = cStar
  }
  // -G6- LO OÍDO SE NORMALIZA CON EL IDIOMA DEL GUION, como sus tokens: en portugués «ação» oído queda «acao»,
  // igual que en el guion; sin idioma quedaba «ao» y no calzaba. En castellano da lo mismo que antes.
  // Antes: const palabrasDe = (texto: string) => normalizar(texto).split(' ').filter(Boolean)
  const palabrasDe = (texto: string) => normalizar(texto, idiomaGuion).split(' ').filter(Boolean)

  // -G3b- el peso de la palabra w si calza en la sub-palabra que termina en c -la que se acaba de decir-.
  // Antes: no existía, como mejorDe y sumarEvidencia
  function peso(w: string, c: number): number {
    if (c <= 0 || c > S) return 0
    const t = L[c - 1].w
    // -G6- en inglés, lo que suena parecido pesa como «parecida» -E_PARECIDA-. Antes:
    // const e = w === t ? eExacta[c - 1] : w.length >= 4 && t.length >= 4 && parecida(w, t) ? p.E_PARECIDA * eExacta[c - 1] : 0
    // -motor-ventana- B: con el peso de la evidencia -eEvidencia, arriba-. Antes: con eExacta[c - 1] en los dos lugares
    // -motor-banda-producto- otra vez eExacta: sin K_EVIDENCIA eran iguales. Antes:
    // const e = w === t ? eEvidencia[c - 1] : (w.length >= 4 && t.length >= 4 && parecida(w, t)) || (enIngles && suenanParecido(w, t)) ? p.E_PARECIDA * eEvidencia[c - 1] : 0
    const e = w === t ? eExacta[c - 1] : (w.length >= 4 && t.length >= 4 && parecida(w, t)) || (enIngles && suenanParecido(w, t)) ? p.E_PARECIDA * eExacta[c - 1] : 0
    return e
  }
  function mejorDe(Rk: Float64Array): number {
    let best = 0
    let bv = -1
    for (let c = 0; c <= S; c++) if (Rk[c] > bv) { bv = Rk[c]; best = c }
    return best
  }
  // las palabras nuevas son ws[desde..], ya aplicadas: el R después de cada una está en cache[k]
  function sumarEvidencia(ws: string[], desde: number) {
    for (let k = Math.max(0, desde); k < ws.length && k < cache.length; k++) {
      const c = mejorDe(cache[k].R)
      const d = c - cPista
      const w = peso(ws[k], c)
      if (d >= 0 && d <= 3) {
        evidencia += w
      } else if (d < 0 && d >= -REVISION_PARCIAL) {
        // -G4- B2: Vosk corrigió el parcial -ver REVISION_PARCIAL-; la cuenta sigue, sin sumar la palabra
        // corregida. Antes: este caso caía en el siguiente y la cuenta volvía a empezar
      } else {
        // el mejor lugar saltó: la cuenta empieza con esta palabra y con las anteriores de la frase que calzan
        // justo antes, en orden -la palabra que hizo saltar al mejor lugar no es la primera del lugar nuevo-
        evidencia = w
        // -G4- B2: se tolera ATRAS_FALLOS palabra que no calza, en lugar de 1 o 2 del guion -ver ATRAS_FALLOS-.
        // Antes:
        // for (let j = 1; j <= p.ATRAS_EVIDENCIA && k - j >= 0; j++) {
        //   const wj = peso(ws[k - j], c - j)
        //   if (wj <= 0) break
        //   evidencia += wj
        // }
        let kk = k - 1
        let cc = c - 1
        let calzan = 0
        let fallos = 0
        while (calzan < p.ATRAS_EVIDENCIA && kk >= 0) {
          const wj = peso(ws[kk], cc)
          if (wj > 0) {
            evidencia += wj
            calzan++
            kk--
            cc--
            continue
          }
          if (fallos >= ATRAS_FALLOS || kk < 1) break
          // la palabra mal oída tapa 1 o 2 del guion: sigue la anterior, si calza justo antes de esas
          const tapa = peso(ws[kk - 1], cc - 1) > 0 ? 1 : peso(ws[kk - 1], cc - 2) > 0 ? 2 : 0
          if (!tapa) break
          fallos++
          kk--
          cc -= tapa
        }
      }
      cPista = c
    }
  }

  function oirParcial(texto: string, ms: number) {
    const ws = palabrasDe(texto)
    ;({ R, F } = avanzar(ws.slice(descartar)))
    resumir()
    // -G3b- la evidencia, palabra por palabra, de las palabras nuevas de este parcial
    if (ws.length > nEnFrase) sumarEvidencia(ws.slice(descartar), Math.max(nEnFrase, descartar) - descartar)
    // Antes -prototipo-: tUltima = ms - p.LAT_PARCIAL_MS, con LAT_PARCIAL_MS = 0. El adelanto cuenta desde
    // que llega el parcial -3.10-.
    if (ws.length > nEnFrase) {
      tUltima = ms
      nuevasPalabras(ws.length - Math.max(nEnFrase, descartar))
    }
    nEnFrase = ws.length
  }
  function oirFinal(pal: PalabraOida[], ms: number) {
    const todas = pal.flatMap((x) => palabrasDe(x.w))
    const ws = todas.slice(descartar)
    ;({ R, F } = avanzar(ws))
    // -G3b- antes de vaciar el caché: la evidencia de las palabras que el FINAL trae por primera vez
    sumarEvidencia(ws, Math.max(nEnFrase, descartar) - descartar)
    cpR = R
    cpF = F
    cache = []
    resumir()
    nuevasPalabras(todas.length - Math.max(nEnFrase, descartar))
    nEnFrase = 0
    descartar = 0
    const ult = pal[pal.length - 1]
    if (ult) tUltima = Number.isFinite(ult.fin) ? ult.fin + inicio : ms - 1000
    // ritmo: palabras por segundo de VOZ -sin silencios de más de 250 ms-
    if (pal.length >= 3 && Number.isFinite(pal[0].ini)) {
      let voz = 0
      for (let k = 0; k < pal.length; k++) {
        voz += pal[k].fin - pal[k].ini
        if (k && pal[k].ini - pal[k - 1].fin < 250) voz += Math.max(0, pal[k].ini - pal[k - 1].fin)
      }
      if (voz > 500) ritmo = Math.min(4.5, Math.max(1, 0.7 * ritmo + 0.3 * (pal.length / (voz / 1000))))
    }
  }
  function oirVolumen(rms: number, ms: number) {
    ventana.push(rms)
    if (ventana.length > VOZ_MUESTRAS) ventana.shift()
    const orden = [...ventana].sort((a, b) => a - b)
    const piso = orden[Math.floor(VOZ_PERCENTIL * (orden.length - 1))]
    vozActual = rms > Math.max(piso * p.VOZ_FACTOR, p.RMS_MIN)
    const prevMs = vozMs.length ? vozMs[vozMs.length - 1] : ms
    const prevAc = vozAcum.length ? vozAcum[vozAcum.length - 1] : 0
    vozMs.push(ms)
    vozAcum.push(prevAc + (vozActual ? ms - prevMs : 0))
    // -G6, RESPUESTA-G6-1- se borra lo que ya no se consulta -VOZ_MARGEN_MS-. Queda la última muestra anterior al
    // corte, porque vozHasta(t) busca la última muestra con hora <= t. vozAcum guarda la voz acumulada desde el
    // principio, así que lo que queda da los mismos valores. Antes: no se borraba nada.
    if (vozMs.length >= VOZ_REVISAR) {
      let corte = ms
      if (Number.isFinite(tUltima)) corte = Math.min(corte, tUltima)
      if (Number.isFinite(tMostrar)) corte = Math.min(corte, tMostrar)
      corte -= VOZ_MARGEN_MS
      let lo = 0
      let hi = vozMs.length - 1
      let i = -1
      while (lo <= hi) {
        const m = (lo + hi) >> 1
        if (vozMs[m] <= corte) {
          i = m
          lo = m + 1
        } else hi = m - 1
      }
      if (i > 0) {
        vozMs.splice(0, i)
        vozAcum.splice(0, i)
      }
    }
  }
  function vozHasta(t: number): number {
    let lo = 0
    let hi = vozMs.length - 1
    let i = -1
    while (lo <= hi) {
      const m = (lo + hi) >> 1
      if (vozMs[m] <= t) {
        i = m
        lo = m + 1
      } else hi = m - 1
    }
    if (i < 0) return 0
    const sigueVoz = i + 1 < vozMs.length ? vozAcum[i + 1] > vozAcum[i] : vozActual
    return vozAcum[i] + (sigueVoz ? t - vozMs[i] : 0)
  }
  const posDe = (c: number) => (c < S ? L[c].tok + L[c].frac : N)
  // -G6, RESPUESTA-G6-1- el token de la última sub-palabra dicha: la c*-ésima, L[floor(c*) − 1] -el entero de su
  // posDe-. null si c* no llega a una sub-palabra entera.
  function tokenDicho(): number | null {
    const k = Math.floor(cStar)
    return k >= 1 ? Math.floor(posDe(k - 1)) : null
  }
  function aToken(cf: number): number {
    const c0 = Math.max(0, Math.min(S, Math.floor(cf)))
    if (c0 >= S) return N
    const fr = Math.min(1, Math.max(0, cf - c0))
    return posDe(c0) + fr * (posDe(c0 + 1) - posDe(c0))
  }
  // la primera sub-palabra del token -o la siguiente que se dice, si el token es una acotación-
  // -motor-ventana- buscando por mitades: L va en orden de token, y verRango la pide en cada cuadro. Antes:
  // for (let k = 0; k < S; k++) if (L[k].tok >= token) return k
  // return S
  function subDeToken(token: number): number {
    let a = 0
    let b = S
    while (a < b) {
      const m = (a + b) >> 1
      if (L[m].tok >= token) b = m
      else a = m + 1
    }
    return a
  }

  // -motor-ventana- C. LO QUE SE VE: la vista manda la primera y la última palabra que están en pantalla -en Leer y
  // en la ventana flotante-. Si no las manda, o lo mandado ya quedó atrás de la pantalla del modelo, el salto
  // lejano va a VENTANA_SIN_RANGO sub-palabras adelante: el modelo nunca se queda sin seguir.
  // -motor-banda-producto, 18-12-2026- ahora lo usa la banda -paso-: el salto adelante llega hasta lo último que se ve,
  // con tope BANDA_ADELANTE; sin lo que se ve, o si quedó atrás, hasta BANDA_ADELANTE. rangoDesde ya no se usa en el
  // modelo -lo usaba ventanaLejos-; se guarda igual, por si la vista lo vuelve a necesitar.
  function verRango(primera: number, ultima: number) {
    if (!Number.isFinite(primera) || !Number.isFinite(ultima) || ultima < primera) {
      rangoDesde = -1
      rangoHasta = -1
      return
    }
    rangoDesde = subDeToken(Math.max(0, Math.floor(primera)))
    rangoHasta = subDeToken(Math.floor(ultima) + 1) - 1
  }
  // -motor-banda- el ancla del tramo y el tramo -[b0, b1], en sub-palabras-. Antes: no existía
  // -motor-banda-producto- siempre lo mostrado -antes BANDA_ANCLA 0-. Antes:
  // return p.BANDA_ANCLA > 0 ? cStar : Math.floor(disp)
  function ancla(): number {
    return Math.floor(disp)
  }
  function banda(): [number, number] {
    const a = ancla()
    let b0 = Math.max(0, a - p.BANDA_ATRAS)
    const b1 = Math.min(S, a + p.BANDA_ADELANTE)
    // -motor-banda- LA VUELTA QUEDA EN EL TRAMO. Si la pantalla saltó adelante -vuelta, mostrar- y el lector seguía
    // donde estaba -una cita de más adelante-, el tramo nuevo dejaba ese lugar afuera y la pantalla no volvía nunca:
    // con una cita de 30 a 55 adelante quedaba de 26 a 46 palabras adelante. Mientras la vuelta esté a
    // BANDA_ADELANTE + BANDA_ATRAS o menos detrás -el salto llega hasta BANDA_ADELANTE y la cita sigue un poco-,
    // el tramo llega hasta BANDA_ATRAS antes de ella. Más lejos, la vuelta ya no estira el tramo: tras un salto bueno
    // el tramo no crece hacia atrás sin fin. Antes: no existía
    // -motor-banda-producto- siempre -antes BANDA_VUELTA 1-. Antes:
    // if (p.BANDA_VUELTA > 0 && Number.isFinite(vuelta) && vuelta < disp && disp - vuelta <= p.BANDA_ADELANTE + p.BANDA_ATRAS)
    if (Number.isFinite(vuelta) && vuelta < disp && disp - vuelta <= p.BANDA_ADELANTE + p.BANDA_ATRAS)
      b0 = Math.min(b0, Math.max(0, Math.floor(vuelta) - p.BANDA_ATRAS))
    return [b0, b1]
  }
  // -motor-banda-producto, 18-12-2026- SALE ventanaLejos: el salto lejano lo reparte la banda -paso-, hasta lo que se
  // ve y con tope BANDA_ADELANTE. Con la banda prendida no se llamaba. Antes:
  // // Las sub-palabras adonde puede ir el salto lejano: desde la pantalla del modelo hasta la última que se ve.
  // function ventanaLejos(): [number, number] {
  //   const k0 = Math.max(0, Math.min(S - 1, Math.floor(disp)))
  //   const valido = rangoHasta >= k0 && rangoDesde <= k0 + p.VENTANA_SIN_RANGO
  //   // -15-12-2026- con el tope de VENTANA_TOPE. Antes: return [k0, Math.min(S - 1, k1)]
  //   const k1 = Math.min(valido ? rangoHasta : k0 + p.VENTANA_SIN_RANGO, k0 + p.VENTANA_TOPE)
  //   return [k0, Math.min(S - 1, k1)]
  // }

  // Lo que muestra la pantalla -3.10-: la posición más probable, adelantada por el ritmo mientras hay voz
  // -a lo más EXTRA_MAX-; nunca retrocede de a poco; un salto lejano solo con PALABRAS_SALTO palabras.
  function mostrar(ms: number): number {
    const seguro = !fuera && conf >= p.CONF_SEGUIR && leyendo >= 2
    let objetivo = cStar
    if (seguro && Number.isFinite(tUltima)) {
      objetivo = cStar + Math.min(p.EXTRA_MAX, (p.RITMO_FACTOR * ritmo * Math.max(0, vozHasta(ms) - vozHasta(tUltima))) / 1000)
      // -G3- EL RENGLÓN NUEVO EMPIEZA CON VOZ. c* es «cuántas palabras se dijeron»: oír la última palabra de un
      // renglón deja c* en la primera del siguiente, y la pantalla cambiaba de renglón aunque el lector siguiera
      // terminando esa palabra o hiciera la pausa del fin de la línea. Medido en la toma 5 -letra grande, 2,5
      // palabras por renglón-: 29 tramos adelantados, casi todos con el ancla en k+1,0 y la verdad en k+0,5.
      // Sin voz desde la última palabra oída la pantalla se queda al final de esa palabra; con 50 ms de voz -el
      // lector ya dice la siguiente- cruza. Antes: el objetivo era c* tal cual cuando aún no había voz.
      if (objetivo === cStar && cStar > 0) objetivo = cStar - FIN_DE_PALABRA
    }
    const d = objetivo - disp
    // -G4- B3. LA RELECTURA LARGA SE VE DESDE DONDE EMPEZÓ. El lector vuelve 13 a 16 palabras y relee; mientras
    // junta la evidencia sigue leyendo, y cuando la tiene ya está a menos de ATRAS_VISIBLE de la pantalla: Arte
    // poética en 122,3 s volvió 15 -c* 219 con la pantalla en 233,9- y a los 125,2 s, con la evidencia, estaba en
    // 223, a 11 de la pantalla: «cerca», y la pantalla no vuelve nunca de a poco. Llegaba recién cuando el lector
    // la alcanzaba, 7,8 s después. Ahora un retroceso del mejor lugar a más de ATRAS_VISIBLE de la pantalla sigue
    // siendo lejano mientras el objetivo esté detrás de ella, y pide lo mismo que cualquier salto lejano.
    // Antes: const lejos = d > p.CERCA || d < -p.ATRAS_VISIBLE
    // El retroceso termina cuando el objetivo alcanza la pantalla o cuando la pantalla ya volvió -más abajo-.
    if (d >= 0) inicioAtras = Number.NaN
    const atrasLejos = d < 0 && Number.isFinite(inicioAtras) && inicioAtras - disp < -p.ATRAS_VISIBLE
    const lejos = d > p.CERCA || d < -p.ATRAS_VISIBLE || atrasLejos
    if (!lejos) {
      // -G3b- EL ALCANCE NO ES UN SALTO. Cuando Vosk oye mal una palabra -«si que agallas» por «si callado»- el
      // modelo queda fuera y la pantalla se detiene; el lector sigue. Al volver a estar seguro, el objetivo
      // quedó 4 a 5 palabras adelante y la pantalla iba en un solo cuadro: 2 renglones de golpe. Esos fueron los
      // 3 saltos injustificados de lectura literal -toma 5 en 141,2 s, toma 7 en 27,2 s y 229,4 s-. Ninguno
      // venía de un FINAL con varias palabras: los tres vienen de un parcial tras un tramo «fuera». Ahora la
      // pantalla avanza a lo más ALCANCE veces el ritmo del lector -o ALCANCE_LIBRE palabras por cuadro, el paso de
      // un parcial-: alcanza en menos de un segundo, sin saltar. Saltos de literal 3 → 0; nada más cambió en 4.3.
      // Antes: if (d >= 0 && seguro) disp = objetivo // nunca hacia atrás de a poco
      if (d >= 0 && seguro) {
        const paso = Number.isFinite(tMostrar) ? (p.ALCANCE * ritmo * Math.max(0, ms - tMostrar)) / 1000 : d
        disp = Math.min(objetivo, disp + Math.max(paso, p.ALCANCE_LIBRE)) // nunca hacia atrás de a poco
      }
      // -G3b- Antes: } else if (seguro && conf >= p.CONF_SALTO && desdeSalto >= p.PALABRAS_SALTO) disp = objetivo
    } else if (seguro && conf >= p.CONF_SALTO) {
      // -G3b- VOLVER ES MÁS FÁCIL QUE IRSE. El lugar de donde la pantalla saltó -vuelta- es el más probable de
      // todos los lejanos: es donde el lector estaba, y así termina una cita larga. Volver ahí -hasta CERCA más
      // adelante, más lo que se leyó desde que el mejor lugar volvió- no pide evidencia y le basta
      // PALABRAS_VUELTA; ir a cualquier otro lugar lejano pide PALABRAS_SALTO y EVIDENCIA_SALTO. Un segundo salto
      // lejano -dentro de la cita- no cambia la vuelta: el lector sigue viniendo del mismo lugar.
      // -G4- B5. EL RANGO DE LA VUELTA TIENE TOPE. vuelta + CERCA + desdeSalto crecía sin límite: con la vuelta
      // guardada y muchas palabras leídas desde el último salto del mejor lugar, cualquier lugar adelante de la
      // vuelta pasaba por «volver» y saltaba con PALABRAS_VUELTA -1 palabra- en vez de pedir evidencia. Medido en
      // las 13 lecturas y las variantes de G2: sin el término -tope 0-, con tope 20 y sin tope, los números son
      // idénticos; no cambia nada medido. Se le pone tope CERCA: lo que el lector alcanza a leer desde que volvió
      // hasta que el modelo lo confirma -1 a 3 palabras con PALABRAS_VUELTA- cabe de sobra, y un lugar más allá ya
      // no es la vuelta. Antes:
      // const aLaVuelta = Number.isFinite(vuelta) && objetivo >= vuelta - 2 && objetivo <= vuelta + p.CERCA + desdeSalto
      // -motor-ventana- A: la vuelta vale VUELTA_MS desde que se guardó; después ya no es el lugar del lector.
      // Antes: no caducaba -toma-34-min, 948 → 92 a los 1.149.101 con la vuelta de los 82.509-.
      if (Number.isFinite(vuelta) && ms - tVuelta > p.VUELTA_MS) vuelta = Number.NaN
      const aLaVuelta = Number.isFinite(vuelta) && objetivo >= vuelta - 2 && objetivo <= vuelta + p.CERCA + Math.min(desdeSalto, p.CERCA)
      // -G4- B3: una relectura -el mejor lugar volvió hasta ATRAS_MAX detrás de la pantalla- pide PALABRAS_VUELTA y
      // EVIDENCIA_RELEE. Antes:
      // if (aLaVuelta ? desdeSalto >= p.PALABRAS_VUELTA : desdeSalto >= p.PALABRAS_SALTO && evidencia >= p.EVIDENCIA_SALTO * eUnica) {
      const relee = atrasLejos && disp - inicioAtras <= ATRAS_MAX
      const basta = aLaVuelta
        ? desdeSalto >= p.PALABRAS_VUELTA
        : relee
          ? desdeSalto >= p.PALABRAS_VUELTA && evidencia >= p.EVIDENCIA_RELEE * eUnica
          : desdeSalto >= p.PALABRAS_SALTO && evidencia >= p.EVIDENCIA_SALTO * eUnica
      if (basta) {
        // -motor-ventana- A: con la hora de la vuelta nueva. Antes, sin la hora:
        // vuelta = aLaVuelta ? Number.NaN : Number.isFinite(vuelta) ? vuelta : disp
        if (aLaVuelta) vuelta = Number.NaN
        else if (!Number.isFinite(vuelta)) {
          vuelta = disp
          tVuelta = ms
        }
        disp = objetivo
        inicioAtras = Number.NaN // -G4- B3: la pantalla ya fue. Antes: no existía
      }
    }
    tMostrar = ms // -G3b- la hora de este cuadro, para el alcance. Antes: no se guardaba
    return aToken(disp)
  }

  // EL ARRASTRE -irAToken en useSeguidor-. La persona dijo dónde está: todo pasa a «leyendo en ese token», con
  // la pantalla ahí. El ritmo y la voz se quedan: son de la persona, no del lugar. Lo que ya se oyó de la frase
  // en curso no cuenta -descartar-.
  function recolocar(token: number) {
    ponerEn(subDeToken(Math.max(0, Math.min(N, Math.floor(token)))))
    descartar = nEnFrase
  }
  // UNA TOMA NUEVA -reiniciarEn en useSeguidor: Parar, o un punto nuevo en LISTO-. Como recién creado.
  function reiniciar() {
    ponerEn(0)
    nEnFrase = 0
    descartar = 0
    ritmo = p.RITMO_INICIAL
    vozMs = []
    vozAcum = []
    ventana = []
    vozActual = false
  }

  return {
    N,
    S,
    oirParcial,
    oirFinal,
    oirVolumen,
    mostrar,
    recolocar,
    reiniciar,
    verRango,
    // -G3b- también la evidencia, en palabras únicas -como EVIDENCIA_SALTO-.
    // Antes: estado: () => ({ cStar, conf, fuera, ritmo, vozActual, leyendo, desdeSalto })
    estado: () => ({ cStar, conf, fuera, ritmo, vozActual, leyendo, desdeSalto, evidencia: evidencia / eUnica }),
    // -G6, RESPUESTA-G6-1-
    tokenDicho,
    // -G6, RESPUESTA-G6-1 punto 3b- Antes: no existía.
    memoria: () => ({ voz: vozMs.length, cacheE: cacheE.size }),
    // -motor-banda- solo para medir el prototipo. Antes: no existía
    // -motor-banda-producto- siempre el tramo. Antes: banda: () => ({ rescates, tramo: p.BANDA > 0 ? banda() : [0, S] })
    banda: () => ({ rescates, tramo: banda() })
  }
}
