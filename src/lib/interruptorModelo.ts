// EL INTERRUPTOR DEL MODELO ÚNICO -G3, METODO-2026-12, 3.12 y 4.2-.
//
// Se lee AQUÍ y en ningún otro lugar: useSeguidor decide con esto si crea el modelo, y TeleprompterView
// solo pregunta si recibió uno. Apagado -lo que va en toda construcción sin VITE_MOTOR_MODELO=1-, la app
// es exactamente la de hoy: el modelo ni se crea. Encendido, el modelo manda el renglón de la pantalla y
// el seguidor de hoy sigue corriendo al lado -la pastilla, el registro y los gestos lo siguen usando-.
// Vite reemplaza import.meta.env.VITE_MOTOR_MODELO por el texto al armar, como VITE_SIGO_MOTOR en App.tsx.
export const MOTOR_MODELO: boolean = import.meta.env.VITE_MOTOR_MODELO === '1'
