# Menos saltos falsos en el motor modelo · informe (15-12-2026)

Rama `motor-ventana` desde `motor-modelo` en 72e965c. PR a `motor-modelo`. Nada se mezcla sin el sí de Javier.

## Resumen

1. El banco ya ve los saltos del motor. Con el motor de hoy marca como falsos los de 40:48 y 68:51 de la lectura de 80 min y los dos a 92 de toma-34-min, como pedía la prueba.
2. A+B (vuelta de 60 s y piso de evidencia 10) pasa la regla y queda encendido: los saltos falsos bajan de 6 a 5 en la lectura de 80 min (189 s lejos → 157 s) y de 31 a 29 en las tomas largas, sin perder ni atrasar un salto bueno. Los otros grupos quedan iguales.
3. La ventana (salto lejano solo a lo que se ve, nada hacia atrás) baja mucho más en la lectura de 80 min: de 5 a 3 falsos y de 157 s a 17 s lejos. Pero no pasa la regla en ninguno de sus ajustes, así que queda en el código apagada (`VENTANA: 0`).
4. Hay dos ajustes. Pareja (`VENTANA_RAZON` 1), suma en las tomas largas un falso nuevo (217 → 235, en dos tomas) y una improvisación con salto. Bajando con la distancia (0,998), atrasa 0,6 s el salto bueno de 14:04 en la lectura de 80 min. Cuál prender, si alguno, lo decide Javier.
5. Hay 7 protecciones del motor viejo con su prueba, y cada una falla si se rompe la regla. Con la ventana apagada, el modelo por defecto no cumple la 1 (nada lejano hacia atrás) ni la 2 (adelante, solo lo que se ve). Dos reglas viejas más no se cumplen y quedan solo anotadas.

## Tabla grupo por grupo

Columnas: saltos buenos y falsos, segundos con la pantalla lejos en los falsos, buenos perdidos y atrasados frente a hoy (más de 0,25 s), relecturas e improvisaciones con un movimiento lejano de la pantalla, atraso medio en palabras y porcentaje de renglón vivo. «+ventana» es la ventana con `VENTANA_RAZON` 0,998 encima de A+B; «parejo» es la misma con 1.

| grupo | variante | buenos | falsos | s falsos | perdidos | atrasados | relecturas c/ salto | improvisaciones c/ salto | atraso med | vivo % |
|---|---|---|---|---|---|---|---|---|---|---|
| Español (28) | hoy | 0 | 0 | 0 | - | - | 0 de 2 | 0 de 0 | 1,0 | 59 |
| Español (28) | +A+B | 0 | 0 | 0 | 0 | 0 | 0 de 2 | 0 de 0 | 1,0 | 59 |
| Español (28) | +ventana | 0 | 0 | 0 | 0 | 0 | 0 de 2 | 0 de 0 | 1,0 | 59 |
| Español (28) | parejo | 0 | 0 | 0 | 0 | 0 | 0 de 2 | 0 de 0 | 1,0 | 59 |
| Inglés (13) | hoy | 7 | 0 | 0 | - | - | 0 de 2 | 1 de 5 | -5,3 | 57 |
| Inglés (13) | +A+B | 7 | 0 | 0 | 0 | 0 | 0 de 2 | 1 de 5 | -5,3 | 57 |
| Inglés (13) | +ventana | 6 | 0 | 0 | 0 | 0 | 0 de 2 | 0 de 5 | -7,8 | 56 |
| Inglés (13) | parejo | 6 | 0 | 0 | 0 | 0 | 0 de 2 | 0 de 5 | -7,8 | 56 |
| Larralde (5) | hoy | 0 | 0 | 0 | - | - | 0 de 0 | 0 de 0 | 0,6 | 76 |
| Larralde (5) | +A+B | 0 | 0 | 0 | 0 | 0 | 0 de 0 | 0 de 0 | 0,6 | 76 |
| Larralde (5) | +ventana | 0 | 0 | 0 | 0 | 0 | 0 de 0 | 0 de 0 | 0,6 | 76 |
| Larralde (5) | parejo | 0 | 0 | 0 | 0 | 0 | 0 de 0 | 0 de 0 | 0,6 | 76 |
| Largas (3) | hoy | 23 | 31 | 769,7 | - | - | 2 de 65 | 7 de 232 | -0,8 | 61 |
| Largas (3) | +A+B | 21 | 29 | 754,4 | 0 | 0 | 1 de 65 | 7 de 232 | -2,5 | 61 |
| Largas (3) | +ventana | 20 | 29 | 715,6 | 0 | 0 | 1 de 65 | 6 de 232 | -2,8 | 61 |
| Largas (3) | parejo | 20 | 30 | 756,5 | 0 | 0 | 1 de 65 | 8 de 232 | -2,9 | 61 |
| Lectura de 80 min | hoy | 9 | 6 | 188,6 | - | - | | | 51,7 | 74 |
| Lectura de 80 min | +A+B | 8 | 5 | 157,3 | 0 | 0 | | | 46,1 | 74 |
| Lectura de 80 min | +ventana | 6 | 3 | 16,8 | 0 | 1 (14:04, 0,6 s) | | | 5,3 | 77 |
| Lectura de 80 min | parejo | 6 | 3 | 16,8 | 0 | 0 | | | 5,2 | 77 |

En la lectura de 80 min la vara no cuenta relecturas ni improvisaciones por toma (no está en el banco), por eso esas columnas quedan vacías.

### Por qué bajan los «buenos» sin que se pierda ninguno

Los buenos que faltan son vueltas desde un salto falso que ya no ocurre. Ejemplos:

- toma-34-min: 19:17 y 20:05, que volvían de 92.
- Lectura de 80 min: 12:45, 16:01 y 69:20.

En inglés hay dos más, 3:11 y 3:19 de 6b354819. Siguen al reinicio de 127 palabras, que quedó para el dedo.

`compararBuenos` revisa cada salto bueno de hoy contra la pantalla de la variante y da 0 perdidos en todos los grupos.

## Regla para aceptar, cambio por cambio

**A+B, vuelta de 60 s y piso de evidencia 10: aceptado.**

- Baja los falsos: en la lectura de 80 min, 6 → 5 y 188,6 → 157,3 s (se va 68:51); en las largas, 31 → 29 y 769,7 → 754,4 s (se van 947 → 92 y 971 → 92 de toma-34-min).
- No pierde ni atrasa ningún salto bueno.
- Ningún grupo empeora: las relecturas con salto en las largas bajan de 2 a 1, y el resto queda igual.

**La ventana, con `VENTANA_RAZON` 0,998: fuera (apagada).**

- Baja los falsos: en la lectura de 80 min, 5 → 3 y 157,3 → 16,8 s, y se van 15:51 y el de 40:48 (la cita a 105, 95 s lejos). En las largas, 29 → 29, 754,4 → 715,6 s y 7 → 6 improvisaciones con salto.
- Atrasa un salto bueno: 14:04, 782 → 812, en la lectura de 80 min, por 595 ms.
- Con 0,995 da lo mismo. Con 0,99 atrasa también 8:28 (403 → 431) por 489 ms.

**La ventana pareja, con `VENTANA_RAZON` 1: fuera.**

- En la lectura de 80 min cumple las tres condiciones: 5 → 3 falsos, 157,3 → 16,8 s, y ningún bueno perdido ni atrasado.
- Empeora el grupo de tomas largas frente a A+B: 29 → 30 falsos, 754,4 → 756,5 s y 7 → 8 improvisaciones con salto.
- El falso nuevo es 217 → 235, en toma-25-min a las 4:37 (11,1 s lejos) y en toma-30-min a las 4:51 (11,1 s). Es el mismo pasaje: el lector vuelve a releer unas 13 palabras atrás y la pantalla se va 18 adelante. Sin el término lejano hacia atrás, el modelo no alcanza esa relectura cuando ya se creía más adelante.

Las dos ventanas quedan en el código con su parámetro. Con `VENTANA: 1` y `VENTANA_RAZON` 1 o 0,998 se prenden tal como se midieron.

## La ventana del salto lejano

Hacia atrás el término lejano vale cero: queda solo la relectura local de `ATRAS_MAX`. Hacia adelante, el término lejano va solo al texto en pantalla desde la línea del modelo hasta la última palabra que se ve, y baja `VENTANA_RAZON` por cada sub-palabra. Lo mismo vale para la vuelta de una improvisación (`VOLVER_LEJOS`).

El rango llega desde la vista en cada cuadro. Viene de `rangoVisible` en `renglones.ts`, con lo que tapan los controles en la ventana flotante. En el banco y en la repetición sale de las filas de renglones del registro. Si no llega, o es viejo, el modelo usa 100 sub-palabras adelante (`VENTANA_SIN_RANGO`) y sigue.

Las pruebas del rango:

- cambia al rotar;
- cambia con el tamaño de letra;
- en la ventana flotante no cuenta lo que tapan los controles;
- sin renglones no hay rango y el modelo sigue.

### Saltos hacia adelante de la lectura de 80 min, uno por uno

Revisé todos los saltos hacia adelante del motor de hoy. Todos los destinos estaban en pantalla. La pantalla mostraba 23 renglones hacia abajo y 0 hacia arriba, con «donde lees» supuesto arriba.

| hora | salto | ¿se veía? | ¿bueno? |
|---|---|---|---|
| 8:28 | 403 → 431 | sí | sí |
| 12:07 | 656 → 679 | sí | no. El lector parafraseaba (656, 665, 676) y llegó a 679 8,5 s después: la pantalla se adelantó. |
| 12:45 | 624 → 717 | sí | vuelta desde el falso de 12:43 |
| 14:04 | 782 → 812 | sí | sí |
| 16:01 | 837 → 950 | sí | vuelta desde el falso de 15:51 |
| 32:04 | 1945 → 1958 | sí | sí |
| 40:06 | 2429 → 2550 | sí, 19 renglones abajo; se veía hasta 2574 | **no**. La vara no tiene ninguna palabra leída ahí. El lector releía 2420-2428 e improvisaba; a las 40:31 citó un pasaje cerca de 100 y a las 41:20 volvió a 2413. |
| 47:29 | 2688 → 2726 | sí | sí |
| 69:20 | 4075 → 4138 | sí | vuelta desde el falso de 68:51 |
| 70:14 | 4187 → 4204 | sí | sí |
| 73:24 | 4429 → 4442 | sí | sí |

Los buenos de verdad son 6: 8:28, 14:04, 32:04, 47:29, 70:14 y 73:24. Las otras tres entradas marcadas «vuelta» regresan de un salto falso. 2429 → 2550, que el encargo contaba entre los 7 buenos, fue un salto falso. Con la ventana sigue ocurriendo, porque el destino se veía, pero dura 6,9 s en vez de 41,8 s: la pantalla vuelve a 2428 a las 40:13.

### Los 3 reinicios de pasaje, que quedan para el dedo

| toma | reinicio | hoy | con ventana |
|---|---|---|---|
| toma-30-min, 15:32 | 109 palabras atrás (855 → 736) | la sigue a los 2 s (857 → 741) | se queda quieta 11 s y vuelve a 762 a las 15:43, cuando el lector ya iba ahí |
| toma-30-min, 16:26 | 38 palabras atrás (876 → 837) | la sigue a los 2,0 s (880 → 843) | la sigue a los 2,9 s (880 → 845). 38 se alcanza con dos relecturas locales seguidas. |
| ingles-27-sep, 6b354819, 3:03 | 127 palabras atrás (247 → 119) | la sigue a los 0,7 s (252 → 122) | se queda en 252 17,8 s y vuelve a 178 a las 3:21, donde el lector ya iba |

Con la ventana, la pantalla no sigue un reinicio de más de 20 palabras de una vez. Lo alcanza después, encadenando relecturas locales mientras el lector avanza.

## Las protecciones del motor viejo, con su prueba

Fuente: `seguidor.ts` y `avance.ts` antes de 517d236. Pruebas en `src/pruebas/motor-ventana.test.ts`. Cada una se rompió a propósito para ver que falla.

| # | regla vieja | en el modelo | prueba | al romperla |
|---|---|---|---|---|
| 1 | hacia atrás solo la frase + 5 palabras (`VENTANA_ATRAS`) | a medias, y solo con `VENTANA: 1`: el lejano hacia atrás vale 0 (`ventanaLejos`, `ATRAS_MAX` 20), pero las relecturas locales encadenadas igual llevan más atrás, de a poco | un lector vuelve 100 y relee: en 3 s la pantalla no va más de 22 atrás | `VENTANA` 0 → falla |
| 2 | adelante a lo más 40 palabras (`VENTANA_ADELANTE`) | solo con `VENTANA: 1`: solo lo que se ve (`verRango`) | 400 adelante no se sigue; 60 a la vista, en 3 s o menos | `VENTANA` 0 → falla |
| 2b | — | sin rango de la vista el modelo sigue (`VENTANA_SIN_RANGO`) | sin rango: 60 sí, 400 no, la lectura de corrido igual | `VENTANA` 0 → falla |
| 3 | un parcial no salta más de 5 con palabras solo parecidas; pide 2 idénticas | sí: `PALABRAS_SALTO` y `EVIDENCIA_SALTO`, que suman solo lo idéntico (`eExacta`) | 4 parecidas 30 adelante no mueven la pantalla | `PALABRAS_SALTO` y `EVIDENCIA_SALTO` en 0 → falla |
| 4 | la correa: el texto no se adelanta a lo oído (`adelantoMaximo`) | sí: `EXTRA_MAX` 0,9 | con voz y sin palabras 8 s, la pantalla no pasa 1 palabra de lo oído | `EXTRA_MAX` 50 → falla («expected 8.13 ≤ 1») |
| 5 | «PERO NUNCA HACIA ATRÁS» de a poco | sí: `mostrar` solo mueve con `d >= 0 && seguro` | el reconocedor corrige de 6 a 4 palabras y la pantalla no vuelve | `if (seguro)` → falla |
| 6 | el reloj del motor no va para atrás | sí: una hora vieja devuelve lo mismo | `mostrar` con hora vieja, con voz | `if (seguro)` → falla |
| 7 | el arranque pide más de una palabra | sí: `leyendo >= 2` | una palabra sola no arranca la pantalla | `leyendo >= 1` → falla |

Dos reglas no se cumplen y solo quedan anotadas, como pidió el encargo. No se implementan:

- `VENTANA_LINEAS_ADELANTE` = 3: un parcial no buscaba más de 3 renglones adelante. El modelo no distingue parcial de final para el salto.
- El ancla de un parcial que ningún final confirma se soltaba a las 40 palabras, y un final sin calce no confirmaba el parcial. El modelo no tiene ancla de parcial: el final rehace el filtro.

## Pruebas sintéticas

`src/pruebas/sinteticoSaltos.ts` arma un guion de unas 14 mil palabras con citas de pasajes anteriores: 8000, 2500, 150 y 60 palabras atrás, y una de 3000 adelante. Cada cita va escrita en el guion y también dicha de memoria. Además hay:

- saltos adelante de 20 y 60 palabras, a la vista, que se deben seguir;
- un salto de 400, fuera de la vista, que no se debe seguir;
- una relectura de 15 palabras.

Todas pasan con la ventana. Las citas sintéticas no engañan ni al motor de hoy: probé palabras únicas, palabras comunes y 8, 30 y 60 palabras de improvisación antes. Quedan como pruebas de guarda, no como medida. Los saltos falsos reales están en las tomas.

## El banco ve los saltos (parte 1)

- `src/pruebas/saltosMotor.ts` clasifica cada movimiento de la pantalla: bueno, falso, reinicio, corrección, relectura o mano. Lo hace contra la vara (`scripts/vara.ts`).
- `scripts/saltos-motor.ts` (`npm run saltos`) corre hoy, +A+B y +ventana grupo por grupo, con `--variante`, `--grupos` y `--detalle`.
- En las tomas con arrastres anotados (`irAToken`) se repiten solo esos arrastres; en las viejas, ninguno.

Comprobado con el motor de hoy:

- lectura de 80 min: 40:48, 2556 → 105, falso, 95 s lejos; 68:51, 4128 → 4074, falso;
- toma-34-min: 19:09, 947 → 92, y 20:02, 971 → 92, los dos falsos.

## Lo que no se pudo medir, y lo que se supuso

- **La lectura de 80 min no tiene el tamaño de la pantalla.** Usé un alto de 871 px, 0 renglones arriba y 23 abajo. El alto de fila, unos 35,5 px, salió ajustado a las filas de renglones. «Donde lees» se supuso arriba.
- **Las tomas viejas sin filas de renglones.** Usan 800 px de alto supuesto con la letra de la toma. Si tampoco tienen letra, usan `VENTANA_SIN_RANGO`: 100 sub-palabras adelante.
- **Tomas sin arrastres anotados.** El arranque es donde estaba el teléfono en el último cuadro antes de la primera palabra oída.
- **La pantalla al rotar, al cambiar la letra y en la ventana flotante** está probada con renglones sintéticos. No hay tomas reales de esos casos.
- **El falso nuevo 217 → 235 de la ventana pareja** se puede arreglar dejando alcanzar relecturas un poco más largas. Eso toca más del filtro que el encargo, así que no lo probé.
- **Hay 8 lugares del guion largo donde los tres motores saltan de 10 a 20 palabras adelante antes de tiempo**, con 4 a 96 s de pantalla adelantada. Por ejemplo 201 → 216, 374 → 393 y 1138 → 1157, que se repiten en toma-25, 30 y 34. No cambian con ningún ajuste y quedan para otro encargo.
- **Español y Larralde no tienen saltos lejanos**, así que ahí ningún cambio mueve nada.

## Pruebas y comandos

- `npx tsc --noEmit` en verde.
- `npm run test`: todo en verde. Tres pruebas viejas de G3b (`g3b-modelo.test.ts`) miden la evidencia de un salto a 588 palabras; ahora corren con `VENTANA: 0`, con su comentario «Antes:».
- `npm run build` en verde.
- El registro de 80 min y su guion no están en la rama ni en el PR.
