// LOS TEXTOS DEL SITIO EN PORTUGUÉS DE BRASIL -orden portugues-sitio, Javier, 2026-10-24-.
//
// Mismas claves que textos/es.js y en.js: armar.mjs arma /pt, /pt/privacidade, /pt/suporte,
// /pt/ajuda y /pt/excluir-conta con las mismas plantillas que los otros dos idiomas. Si falta
// una clave, el armado se para.
//
// SE ESCRIBE, NO SE TRADUCE -como el inglés, y P5 de docs/portugues.txt-: portugués de Brasil,
// con «você», el mismo tono de es.js. Los términos son los del glosario de docs/portugues.txt
// -rama portugues-app, sección 4-, que manda: roteiro, take, Ler, Gravar, legendas,
// Configurações, Excluir conta, backup, celular -y no «telefone»-, «o Sigo» y «o app».
//
// LA PRIVACIDAD Y LA PÁGINA PARA BORRAR LA CUENTA dicen EXACTAMENTE lo mismo que en español,
// punto por punto y en el mismo orden: es lo que revisa Google Play. Donde una frase no tiene
// forma natural en portugués, se reescribió sin cambiar lo que promete.
//
// LA AYUDA SIN FOTOS POR AHORA: las de sitio/fuente/capturas muestran la app en español. Ninguna
// sección lleva imagen ni alt; cada una deja su captura descrita, como salió el manual al
// principio -armar.mjs, «LAS FOTOS VAN DESPUÉS»-. Las fotos en portugués llegan con la ficha
// de Play, desde la app en portugués.

export default {
  // Portada aprobada del PR #165: las claves anteriores se conservan para no perder historia.
  nuevaPortada: {
    "rotuloComun": "Um teleprompter<br>comum",
    "como": "Como funciona",
    "hablas": "Você fala. O&nbsp;Sigo segue você.",
    "esperaTitulo": "O Sigo espera por você.",
    "esperaTexto": "O texto avança com você e espera quando você faz uma&nbsp;pausa.",
    "subtitulosEscena": "As legendas usam as palavras do seu roteiro e o tempo da sua&nbsp;voz.",
    "videoKicker": "O vídeo",
    "videoTitulo": "Do roteiro ao vídeo.",
    "videoTexto": "As legendas usam as palavras do seu roteiro e o tempo da sua voz.",
    "videoReproducir": "Reproduzir o vídeo do Sigo",
    "videoPoster": "Prévia do vídeo do Sigo",
    "paraKicker": "Para que serve",
    "paraTitulo": "Para seus vídeos, aulas, palestras e&nbsp;apresentações.",
    "paraTexto": "Leia seu roteiro no seu ritmo enquanto grava um vídeo, prepara uma aula ou ensaia uma apresentação.",
    "videosTitulo": "Vídeos",
    // -22-11-2026- La tarjeta distingue los dos modos de grabar.
    // Antes: "videosTexto": "Grave com a câmera frontal ou traseira, na vertical ou na horizontal. Veja sua imagem atrás do texto, em uma janela que você pode mover, ou deixe a imagem oculta enquanto grava.",
    "videosTexto": "Grave no Sigo com a câmera frontal ou traseira, na vertical ou na horizontal, e escolha as legendas antes de salvar. Se preferir gravar com o app de câmera do celular, use a janela flutuante para ler seu roteiro enquanto o texto acompanha sua voz.",
    "videosEnlace": "Como usar a janela flutuante",
    "videosAlt": "Roteiro com a câmera em uma janela durante a gravação",
    "clasesTitulo": "Aulas",
    "clasesTexto": "Prepare o roteiro da sua aula e leia no seu ritmo. Quando você faz uma pausa, o texto espera.",
    "clasesAlt": "Roteiro de uma aula sobre o ciclo da água na tela de leitura do Sigo",
    "presentacionesTitulo": "Apresentações",
    "presentacionesTexto": "Ensaie sua apresentação sem gravar. Leia no seu ritmo, com o texto acompanhando sua voz.",
    "presentacionesAlt": "Roteiro de uma apresentação de resultados do trimestre na tela de leitura do Sigo",
    "ensayosTitulo": "Ensaios",
    "ensayosTexto": "Você também pode ler sem gravar, com velocidade fixa, até o texto sair com naturalidade.",
    "ensayosAlt": "Leitura com velocidade fixa, sem gravar",
    "appKicker": "O aplicativo de verdade",
    "appTitulo": "Leia, grave e exporte.",
    "appTexto": "Ajuste o tamanho do texto, a fonte, a largura e as cores. Use negrito, cores e destaques no roteiro.",
    "galeriaEtiqueta": "Capturas de tela do Sigo",
    "galeriaPosicion": "Posição do carrossel",
    "galeriaCaptura": "Captura {n} de {total}",
    "galeriaAlt1": "Sigo pronto para ler um roteiro com acompanhamento de voz",
    "galeriaAlt2": "Roteiro com a imagem da câmera em uma janela",
    "galeriaAlt3": "Vídeo com legendas",
    "galeriaAlt4": "Editor de roteiro com os botões Ler e Gravar",
    "galeriaAlt5": "Configurações com o modo Com a voz e a prévia",
    "galeriaAlt6": "Ajustes de leitura com velocidade fixa",
    "horizontalAlt": "Gravação na horizontal com o roteiro sobre a câmera",
    "horizontalTexto": "Grave na vertical ou na horizontal.",
    "guionesKicker": "Seus roteiros a salvo",
    "guionesTitulo": "Seus roteiros, com você.",
    "guionesTexto": "Escreva, cole um texto ou importe arquivos .txt, .md e .docx. Você pode usar o Sigo sem entrar em uma conta.",
    "guionesRespaldo": "Para fazer backup dos roteiros e recuperá-los em outro celular, entre com o Google.",
    "guionesAlt": "Ajustes com conta Google e backup dos roteiros",
    "planesTitulo": "Sigo grátis e Sigo+",
    "planesPregunta": "Posso usar o Sigo grátis em português e sem internet?",
    "planesSinConexion": "Sim. Na primeira vez, você precisa de conexão para baixar o idioma. Depois, pode ler o roteiro em português sem internet. O Sigo acompanha sua voz no próprio celular, e você pode usar o app sem criar uma conta.",
    "planesEnlace": "O que está incluído no Sigo grátis",
    // -25-12-2026, la 1.9, con el sí de Javier- Antes: «Os vídeos salvos pelo Sigo têm marca d’água.».
    "planesGratis": "No Sigo grátis, cada leitura com acompanhamento de voz, inclusive na janela flutuante, e cada gravação feita no Sigo têm um limite de tempo. Seus 3 primeiros vídeos são salvos sem marca d’água; os seguintes levam a marca. Confira no app os limites atuais, que podem mudar.",
    "planesPlus": "Com o Sigo+, você pode ler com acompanhamento de voz e gravar no Sigo sem limite de tempo, além de salvar seus vídeos sem marca d’água.",
    "planesTerminos": "Consulte os termos do Sigo e do Sigo+",
    // Única mención de la plataforma: cuando salga la versión para iPhone se cambia aquí
    "disponibilidad": "Disponível para Android.",
    "cierreDisponible": "Em breve no Google Play",
    "cierreInvita": "Experimente o Sigo antes do lançamento. Escreva para nós com o e-mail da sua conta Google e enviaremos o convite.",
    "cerrar": "Fechar",
    "muestra": "Aa",
    "contadorInicio": "1",
    "contadorTotal": "/ 6",
    "marca": "Sigo",
    "copyright": "© Sigo",
    "playAlt": "Disponível no Google Play",
    "playBoton": "Baixar no Google Play",
    "playAviso": "Google Play e o logotipo do Google Play são marcas da Google LLC.",
    // -quienes-somos, 20-12-2026- El enlace discreto a Quiénes somos, en el cierre de la portada.
    "quienesSomos": "Quem faz o Sigo",
    // -22-11-2026- La descripción breve coincide con la ficha de Play de este idioma.
    // Antes: "metaPublicada": "O Sigo é o teleprompter que acompanha sua voz: leia em voz alta e o texto avança com você. Quando você faz uma pausa, ele espera.",
    "metaPublicada": "Você fala, o Sigo segue você. Se você parar, o texto espera.",
    "ogPublicada": "O teleprompter que acompanha sua voz.",
    "activos": "/activos/pt"
},
  // Una ruta vacía omite el video: no se ofrece audio español en otro idioma.
  // -web-1.8, 23-12-2026- El video en portugues. Antes: video: { archivo: "" },
  video: { archivo: "/activos/video/sigo-1-8-pt.mp4" },
  // -web-1.8, 23-12-2026- LA PORTADA NUEVA. Los textos son los de Formacion -TEXTOS-EN-PT.md-; f1 a f5, las preguntas y las
  // pistas son las de «Te ayudo a empezar» de la app en este idioma. {0} a {3} son los huecos.
  web18: {
    f1: 'Quero mostrar para você {0}.',
    f2: 'Com isso, você pode {1}.',
    f3: 'Eu recomendo para {2}.',
    f4: 'O melhor: {3}.',
    f5: 'Se tiver interesse, me mande uma mensagem.',
    mk1: 'Quero mostrar para você',
    mk2: 'meu curso de fotografia.',
    mk3nota: '[sorria]',
    mk3: 'O melhor:',
    mk4: 'dá para aprender em um fim de semana.',
    mk5: 'Se tiver interesse, me mande uma mensagem.',
    cartel: '/activos/pt/cartel-1-8.webp',
    videoFrase: '',
    pregunta1: 'Não sabe',
    pregunta2: 'o que dizer?',
    preguntaTexto: 'Responda a quatro perguntas e seu roteiro fica pronto para você mudar como&nbsp;quiser.',
    saltar: 'Pular',
    q1: 'O que você vai mostrar?',
    q2: 'O que dá para fazer com isso?',
    q3: 'Para quem você recomenda?',
    q4: 'O que tem de especial?',
    r1: 'meu curso de fotografia',
    r2: 'tirar fotos melhores',
    r3: 'quem está começando',
    r4: 'dá para aprender em um fim de semana',
    h1: 'o que é',
    h2: 'fazer o quê',
    h3: 'quem',
    h4: 'o que tem de especial',
    marca1: 'Marque',
    marca2: 'o que importa.',
    marcaTexto: 'Negrito, cores e destaques. Suas anotações entre colchetes ou parênteses ficam fora da leitura e das&nbsp;legendas.',
    graba1: 'Grave',
    graba2: 'enquanto lê.',
    grabaTexto: 'Câmera frontal ou traseira, na vertical ou na horizontal, e o que você pausa fica fora do&nbsp;vídeo.',
    grabaAlt: 'O Sigo gravando: o roteiro avança em letras grandes e a câmera fica em uma janela pequena',
    encima1: 'Por cima',
    encima2: 'da sua câmera.',
    encimaTexto: 'Leia seu roteiro por cima da câmera do celular ou de outro app, e o texto acompanha sua&nbsp;voz.',
    encimaAlt: 'A janela flutuante do Sigo com o roteiro, sobre uma câmera que está gravando',
    para: 'Para vídeos, aulas, palestras e apresentações.',
    guia: 'Como se gravar lendo um roteiro',
    parar: 'Pausar a animação',
    seguir: 'Retomar a animação',
    gratis: 'Comece grátis.',
    gratis1: 'Sem conta e sem assinatura.',
    // -25-12-2026, la 1.9, con el sí de Javier- Antes: «com limite de tempo por sessão e marca d’água. No app».
    gratis2: 'Você lê com a sua voz e grava, com limite de tempo por sessão. Seus 3 primeiros vídeos saem sem marca d’água. No app você vê os limites atuais, que podem mudar.',
    gratis3: 'Com velocidade fixa e sem câmera, você lê sem limite de&nbsp;tempo.',
    plus: 'Com o Sigo+, sem limites.',
    plus1: 'Você lê com a sua voz e grava sem limite de&nbsp;tempo.',
    plus2: 'Seus vídeos são salvos sem marca&nbsp;d’água.',
    // -25-12-2026, la 1.9, con el sí de Javier- Antes: «plus3: 'Planos mensal e anual. As».
    plus3: 'Planos mensal e anual, ou um pagamento único. As condições aparecem antes da&nbsp;contratação.',
    guionesTexto: 'Escreva, cole um texto ou importe arquivos .txt, .md e .docx. Para fazer backup e recuperá-los em outro celular, entre com o&nbsp;Google.'
  },
  idioma: 'pt',
  // og:locale. El hreflang es «pt», sin país: así lo encuentra también Portugal -armar.mjs-.
  locale: 'pt_BR',
  // Las mismas rutas que ya usa la app en portugués.
  // -quienes-somos, 20-12-2026- Suma la página Sobre nós. Antes:
  // rutas: { guia: '/pt/gravar-video-lendo-um-roteiro', portada: '/pt', privacidad: '/pt/privacidade', terminos: '/pt/termos', soporte: '/pt/suporte', ayuda: '/pt/ajuda', borrarCuenta: '/pt/excluir-conta' },
  rutas: { guia: '/pt/gravar-video-lendo-um-roteiro', portada: '/pt', privacidad: '/pt/privacidade', terminos: '/pt/termos', soporte: '/pt/suporte', ayuda: '/pt/ajuda', borrarCuenta: '/pt/excluir-conta', quienesSomos: '/pt/sobre' },

  guia: {
    "titulo": "Como se gravar no celular enquanto lê um roteiro",
    "intro": "Você pode gravar no Sigo e adicionar legendas ou ler o roteiro por cima do app de câmera do celular com a janela flutuante.",
    "dentro": "Gravar no Sigo",
    "preparar": "Abra o roteiro e toque em <strong>Gravar</strong>. Escolha <strong>Com a voz</strong> e deixe o celular na altura dos olhos. Mantenha o texto perto da lente para olhar na direção da câmera enquanto lê.",
    "guardar": "Toque no círculo para iniciar a contagem de três segundos. Quando terminar, escolha as legendas no visualizador se quiser incluí-las e salve a gravação.",
    "camara": "Gravar com a câmera do celular",
    "flotar": "No Android, abra o roteiro no Sigo e toque em <strong>Ler</strong>. Escolha <strong>Com a voz</strong> e <strong>Janela flutuante</strong>. Na primeira vez, siga as instruções do app para ativar o serviço de acessibilidade do Sigo.",
    "grabar": "Inicie a leitura, abra o app de câmera e grave por lá. O app de câmera salva o vídeo sem as legendas nem a marca d’água do Sigo.",
    "enlaceAyuda": "Como configurar a janela flutuante"
  },

  meta: {
    // -portugues-sitio, 2026-10-24, decisión de Javier- El nombre del producto es el mismo que en la marca y en la
    // ficha de Play: «Sigo — Teleprompter de voz», aunque en portugués suene más natural «por voz». Antes:
    // titulo: 'Sigo — Teleprompter por voz',
    // -22-11-2026- Primera propuesta de título de la portada, con disponibilidad en el nombre.
    // Antes: titulo: 'Sigo — Teleprompter de voz',
    // decisión de Javier, 22-11-2026: sin plataforma, por la futura versión para iPhone
    // Antes: titulo: "Sigo — Teleprompter por voz para Android",
    titulo: 'Sigo — Teleprompter de voz',
    descripcion: 'O Sigo é o teleprompter que acompanha a sua voz: você lê em voz alta e o texto anda junto. Se você para, ele espera. Em breve no Google Play.',
    ogDescripcion: 'O teleprompter que acompanha a sua voz. Em breve no Google Play.',
    privacidadTitulo: 'Privacidade — Sigo',
    terminosTitulo: 'Termos de uso — Sigo',
    terminosDescripcion: 'O que o Sigo grátis e o Sigo+ incluem, como funciona a cobrança e como cancelar.',
    privacidadDescripcion: 'Como o Sigo trata seus roteiros, seus takes, sua voz e sua conta.',
    soporteTitulo: 'Suporte — Sigo',
    soporteDescripcion: 'Como avisar sobre um problema no Sigo, o teleprompter que acompanha a sua voz.',
    ayudaTitulo: 'Ajuda — Sigo',
    ayudaDescripcion: 'Como usar o Sigo: ler, gravar, pausar, legendas e mais.',
    borrarCuentaTitulo: 'Excluir conta — Sigo',
    borrarCuentaDescripcion: 'Como excluir sua conta do Sigo e o backup dos seus roteiros, pelo app ou sem ele.',
    // -quienes-somos, 20-12-2026- La página nueva. Sin el nombre: el nombre vive solo en quienesSomos.fundador.
    quienesSomosTitulo: 'Sobre nós — Sigo',
    quienesSomosDescripcion: 'Quem faz o Sigo, o teleprompter que acompanha a sua voz, por que ele existe e como falar com a gente.'
  },

  selector: { etiqueta: 'Idioma' },
  escenario: 'Sigo, cena por cena',
  capitulosEtiqueta: 'Capítulos',
  inicio: 'Sigo, início',

  // -22-11-2026- Decisión de Javier: la frase de marca vuelve a su redacción original.
  // Antes: entrada: { titular: 'O teleprompter que acompanha a&nbsp;sua&nbsp;voz.' },
  // Antes: entrada: { titular: "O teleprompter para Android que acompanha sua voz." },
  entrada: { titular: 'O teleprompter que acompanha a&nbsp;sua&nbsp;voz.' },

  e1: { capitulo: 'Ler', titular: 'Acompanha a sua voz.', bajada: 'Você fala e o texto anda junto. Sem tocar em nada.' },
  e2: { capitulo: 'Espera você', titular: 'Os outros correm. <span class="acento">O Sigo espera.</span>', bajada: 'Se você para para pensar, o texto espera. Quando volta a falar, ele continua junto.' },
  e3: { capitulo: 'Seu roteiro', titular: 'Seu roteiro, com intenção.', bajada: 'Marque o que você quer dizer com força. Pinte as mudanças de tom. Destaque o que não pode passar batido.' },
  e4: { capitulo: 'Gravar', titular: 'Olhando para a lente.', bajada: 'O texto fica logo abaixo da câmera: você olha para a lente, não para a tela. Pause quando quiser, e a pausa não fica no vídeo. Longe do celular, pause com a palma da mão.' },
  e5: { capitulo: 'Seu vídeo', titular: 'Legendas no ritmo da sua voz.', bajada: 'Ao terminar, seu vídeo vem com legendas no ritmo da sua voz e o filtro que você escolher. O que você vê é o que fica salvo.' },
  e6: { capitulo: 'Sem internet', titular: 'Sem internet.', bajada: 'A voz do seu idioma é baixada sozinha na primeira vez que você abre o Sigo. Depois funciona sem internet, e a sua voz não sai do celular.' },

  // Los tres estilos de subtítulos de la app, con los nombres del glosario.
  // -web-1.9, 25-12-2026- Tres de los siete estilos de la app 1.9, con sus nombres de src/textos/pt.ts. Antes:
  // estilos: { amarillo: 'Amarelo', rojo: 'Vermelho', formal: 'Formal' },
  estilos: { palabra: 'Palavra', luz: 'Luz', editorial: 'Editorial' },

  tarjetas: {
    espera: 'Você parou: o texto espera',
    corre: 'O outro continua correndo',
    negrita: 'Negrito',
    ambar: 'Âmbar',
    celeste: 'Azul-claro',
    salvia: 'Verde',
    destacado: 'Destaque',
    lente: 'A linha fica logo abaixo da lente',
    camara: 'A câmera, atrás do texto',
    avion: 'Modo avião. O texto continua.'
  },

  telefono: {
    sigo: 'Sigo',
    comun: 'Um teleprompter comum',
    espera: 'Espera você',
    escapa: 'Passou direto',
    avion: 'Modo avião'
  },

  cierre: { frase: 'O teleprompter que acompanha a sua&nbsp;voz.', disponible: 'Em breve no Google Play.' },

  // -quienes-somos, 20-12-2026- La línea «Hecho en Chile por …» del pie, con el enlace a Quiénes somos. {nombre}
  // sale de quienesSomos.fundador: el nombre está una sola vez. Antes:
  // pie: { privacidad: 'Privacidade', terminos: 'Termos', soporte: 'Suporte', ayuda: 'Ajuda', borrarCuenta: 'Excluir conta' },
  pie: { privacidad: 'Privacidade', terminos: 'Termos', soporte: 'Suporte', ayuda: 'Ajuda', borrarCuenta: 'Excluir conta', hechoEn: 'Feito no Chile por {nombre}', quienesSomos: 'Sobre nós' },

  // EL CORREO EN PORTUGUÉS es el del español -Javier, 22-10-2026, P4 de docs/portugues.txt-:
  // «Olá» y «hola» se parecen lo bastante, y no hace falta otro reenvío.
  correo: 'hola@sigoteleprompter.com',

  prueba: {
    // -franja, 01-11-2026- Ver textos/es.js. Antes: franja: 'O Sigo está em fase de testes.', franjaAccion: 'Seja um dos primeiros a usar&nbsp;→',
    franjaAccion: 'Seja um dos primeiros a testar&nbsp;→',
    cerrar: 'Fechar aviso',
    titulo: 'Experimente o Sigo antes de todo mundo',
    antesDelCorreo: 'Estamos convidando um grupo pequeno para usar o Sigo no Android antes do lançamento. Escreva para',
    despuesDelCorreo: 'com o e-mail da sua conta do Google, e enviamos o convite para você.'
  },

  // Punto por punto, en el mismo orden que es.js.
  privacidad: {
    titulo: 'Privacidade',
    puntos: [
      'Seus roteiros ficam no seu celular.<small>Se você entrar na sua conta, também existe um backup na nuvem: veja mais abaixo.</small>',
      'Seus takes também.<small>Se você salvar um na galeria, ele fica lá.</small>',
      'O Sigo usa o microfone para acompanhar a sua voz.<small>O reconhecimento de voz roda no celular. O áudio não é enviado a nenhum servidor.</small>',
      'O Sigo usa a câmera quando você a liga para se gravar.<small>O vídeo fica salvo no seu celular e não sai de lá.</small>',
      'Os gestos são reconhecidos no celular.<small>Nenhuma imagem sai dele.</small>',
      // Antes: 'Sigo no envía estadísticas de uso.'
      // Antes: 'O Sigo não usa o Firebase Analytics nem o Firebase Remote Config. O Firebase é usado para fazer login e guardar o backup dos roteiros; esses serviços transmitem os dados técnicos necessários para funcionar.'
      // -analytics-embudo, 30-11-2026, decisión de Javier- Sigo ahora usa Firebase Analytics -el embudo y el ID de publicidad para Google Ads-; el <small> ya no puede decir que el ID no identifica un dispositivo junto al ID de publicidad. Antes -hasta el 30-11-2026-: 'O Sigo não usa o Firebase Analytics. Usa o Firebase Remote Config para receber os limites de tempo da versão grátis.<small>O Firebase recebe um ID de instalação (FID) para escolher quais valores de configuração enviar ao Sigo. O ID identifica uma instalação e, por si só, não identifica uma pessoa nem um aparelho físico. <a href="https://firebase.google.com/support/privacy">Saiba mais sobre privacidade no Firebase</a>.</small>'
      // -consentimiento-ue, 01-12-2026, decisión de Javier- La frase de Firebase se parte en dos, suma los anuncios personalizados y el permiso en Europa, como en es.js. «nas Configurações», con artículo, como en el aviso de la app -pt.ts-. Antes: 'O Firebase recebe um ID de instância do app e o ID de publicidade do celular, e o Google Ads os usa para medir os anúncios do Sigo.'
      // -revisión del 188, 01-12-2026, frase aprobada por Javier- Vuelve «o de usar tus datos para anuncios» de la orden y se nombra la fila. Antes: 'antes de medir, e você pode mudar sua resposta quando quiser nas Configurações, em Sobre o Sigo.'
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «se uma leitura ou gravação é concluída e se».
      // -web-1.9, 25-12-2026- Antes: também usa o Firebase Remote Config para receber os limites de tempo da versão grátis.
      'O Sigo usa o Firebase Analytics para entender como o app é usado: se é aberto, se a permissão do microfone é concedida, se uma leitura ou gravação é concluída, se um vídeo é salvo ou compartilhado, com a duração aproximada e se leva marca-d’água, e se o Sigo+ é visto ou contratado. O Analytics também registra por conta própria dados técnicos e de uso: o modelo do celular, as versões do Android e do app, o país aproximado, o tempo de uso e as compras feitas no Google Play. O Firebase recebe um ID de instância do app e o ID de publicidade do celular. O Google Ads os usa para medir os anúncios do Sigo e para mostrar anúncios personalizados do Sigo a quem já o usou. Se você está no Espaço Econômico Europeu, no Reino Unido ou na Suíça, o Sigo pede sua permissão antes de medir ou de usar seus dados para anúncios, e você pode mudar sua resposta quando quiser nas Configurações, em Sobre o Sigo, “Privacidade e anúncios”. Só o ID de publicidade pode ser redefinido ou excluído, nas configurações do Android. O Firebase nunca recebe sua voz, o áudio, seus roteiros nem seus vídeos. O Sigo também usa o Firebase Remote Config para receber a configuração da versão grátis, como os limites de tempo e quantos vídeos são salvos sem marca-d’água.<small>O ID de instância é criado pelo Analytics no seu celular e muda se você reinstalar o Sigo ou apagar os dados dele. O Remote Config usa outro, o ID de instalação (FID), para escolher quais valores de configuração enviar ao Sigo. Nenhum dos dois contém seu nome ou seu e-mail. Já o ID de publicidade identifica seu celular para os serviços de publicidade até que você o redefina ou exclua. <a href="https://firebase.google.com/support/privacy">Saiba mais sobre privacidade no Firebase</a>.</small>',
      'Entrar com o Google é opcional.<small>O Sigo funciona por completo sem conta.</small>',
      'Se você entrar com o Google, o Sigo recebe seu e-mail, seu nome e um identificador da conta.<small>O Firebase também guarda o link da sua foto de perfil do Google, que o Sigo não usa nem mostra.</small>',
      'O backup dos seus roteiros fica no Firebase, do Google, na região de Santiago do Chile.<small>Seus roteiros viajam criptografados, e nenhuma outra conta pode lê-los.</small>',
      'O Firebase registra o endereço IP para impedir abusos.',
      'Se você assinar o Sigo+, o Google Play processa o pagamento. O Sigo não recebe nem vê os dados do seu cartão.',
      // -analytics-embudo, 30-11-2026- RevenueCat ahora recibe el ID de instancia de Firebase y le manda a Firebase las pruebas y las compras. Antes -hasta el 30-11-2026-: 'O RevenueCat verifica se o Sigo+ está ativo.<small>Para isso, processa o histórico de compras e o identificador usado pelo app: seu UID do Firebase se você entrou na conta, ou um identificador anônimo do RevenueCat se não entrou. O Sigo não envia seu nome nem seu e-mail. O RevenueCat pode receber dados de moeda e localidade para mostrar a oferta. <a href="https://www.revenuecat.com/privacy-policy">Leia a política de privacidade do RevenueCat</a>.</small>'
      'O RevenueCat verifica se o Sigo+ está ativo.<small>Para isso, processa o histórico de compras e o identificador usado pelo app: seu UID do Firebase se você entrou na conta, ou um identificador anônimo do RevenueCat se não entrou. O Sigo também passa a ele o ID de instância do Firebase Analytics, e o RevenueCat envia ao Firebase, com esse ID, os testes grátis, as compras e as demais mudanças da sua assinatura do Sigo+, para que o Google Ads meça os anúncios. O Sigo não envia seu nome nem seu e-mail. O RevenueCat pode receber dados de moeda e localidade para mostrar a oferta. <a href="https://www.revenuecat.com/privacy-policy">Leia a política de privacidade do RevenueCat</a>.</small>',
      'Os vídeos nunca saem do celular.',
      'Para excluir sua conta e o backup dos seus roteiros: <a href="/pt/excluir-conta">sigoteleprompter.com/pt/excluir-conta</a>.',
      'Este site não usa cookies de rastreamento nem ferramentas de análise.'
    ],
    contacto: 'Se tiver alguma dúvida, escreva para a gente.'
  },

  terminos: {
    titulo: 'Termos de uso',
    // -publicado el 26-10-2026, con el sí de Javier- Antes: vigencia: 'Em vigor desde &#123;&#123;FECHA&#125;&#125;',
    // -25-12-2026, la 1.9, con el sí de Javier- Antes: «vigencia: 'Em vigor desde 26 de outubro de 2026'».
    vigencia: 'Em vigor desde 25 de dezembro de 2026',
    secciones: [
      { titulo: 'Quem oferece o Sigo', parrafos: ['O Sigo é um teleprompter para Android que acompanha a sua voz. Sigo Teleprompter é um serviço de J. Arriagada, desenvolvedor independente no Chile.', 'Contato: <a href="mailto:hola@sigoteleprompter.com">hola@sigoteleprompter.com</a>.'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «Os vídeos têm marca-d’água.».
      { titulo: 'Usar o Sigo grátis', parrafos: ['A versão grátis limita o tempo de leitura com a voz e de gravação. Os 3 primeiros vídeos são salvos sem marca-d’água e os seguintes levam a marca. <small>Os limites atuais aparecem no app e podem mudar.</small>'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «Há planos mensal e anual. Você paga».
      { titulo: 'Sigo+', parrafos: ['O Sigo+ tira os limites de tempo para ler e gravar e permite salvar vídeos sem marca-d’água. Há planos mensal e anual, e um pagamento único. Você paga o preço e os impostos que o Google Play mostra para seu país.'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «todo mês ou ano, conforme o plano.'] },».
      { titulo: 'Cobrança', parrafos: ['O Google Play cobra pela sua conta do Google; o Sigo não recebe nem vê os dados do cartão. A assinatura renova automaticamente até você cancelar: todo mês ou ano, conforme o plano. O pagamento único é cobrado uma só vez e não se renova.'] },
      { titulo: 'Sigo+ para sempre', parrafos: ['Com o pagamento único, o Sigo+ não vence: é seu enquanto o Sigo estiver disponível. Ele fica na sua conta do Google Play e você o recupera em outro celular Android com “Restaurar compras”. Não tem teste grátis. Uma assinatura existente não é cancelada sozinha: cancele no Google Play.'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «7 dias grátis nos dois planos a».
      { titulo: 'Teste grátis de 7 dias', parrafos: ['O Google Play oferece 7 dias grátis nos planos mensal e anual a novos clientes que nunca tiveram aquela assinatura. A plataforma verifica se você tem direito e pede uma forma de pagamento. Cancele antes do fim dos 7 dias e não pagará; caso contrário, começa a cobrança recorrente pelo preço e frequência mostrados na compra.'] },
      // -25-12-2026, la 1.9, con el sí de Javier- Antes: «Configurações → “Sigo+ ativo · Gerenciar”».
      { titulo: 'Cancelar', parrafos: ['Cancele no Google Play → Assinaturas ou no Sigo: Configurações → Sigo+ → Gerenciar assinatura. Isso evita a renovação. O Sigo+ fica ativo até o fim do período pago, salvo indicação diferente do Google Play. Desinstalar não cancela.'] },
      { titulo: 'Reembolsos', parrafos: ['Peça reembolso ao Google Play conforme políticas que dependem do país, da data e da compra. <a href="https://support.google.com/googleplay/answer/15574908">Consulte as políticas</a>. Se houver erro na cobrança ou o Sigo+ não ativar, escreva para <a href="mailto:hola@sigoteleprompter.com">hola@sigoteleprompter.com</a>.'] },
      { titulo: 'Mudanças de preço', parrafos: ['O Google Play gerencia avisos e consentimento conforme as regras do seu país. Se você não aceitar um aumento quando solicitado, pode cancelar. <a href="https://support.google.com/googleplay/android-developer/answer/12154973">Regras de mudança de preço</a>.'] },
      { titulo: 'Seus roteiros e vídeos', parrafos: ['Seus roteiros e vídeos são seus. O Sigo não reivindica nem reutiliza seu conteúdo. Você responde por ele e por ter os direitos necessários.'] },
      { titulo: 'Uso correto', parrafos: ['Não use o Sigo ilegalmente, para prejudicar outras pessoas nem para burlar ou quebrar a cobrança.'] },
      { titulo: 'Sem garantias', parrafos: ['O reconhecimento de voz pode errar. Ao ler ao vivo, mantenha o texto por perto. Seus direitos legais continuam valendo.'] },
      { titulo: 'Responsabilidade', parrafos: ['Respondemos somente até onde a lei permitir. Estes termos não limitam nem excluem seus direitos obrigatórios como consumidor.'] },
      { titulo: 'Privacidade e conta', parrafos: ['Leia a <a href="/pt/privacidade">Política de privacidade</a>. Para excluir sua conta e o backup, acesse <a href="/pt/excluir-conta">Excluir conta</a>.'] },
      { titulo: 'Mudanças nestes termos', parrafos: ['Publicaremos as mudanças e datas aqui. Avisaremos você no app sobre mudanças importantes. A vigência aparece no início.'] },
      { titulo: 'Lei aplicável', parrafos: ['Vale a lei do Chile, sem retirar os direitos do consumidor no seu país.'] }
    ]
  },

  // Las mismas secciones que es.js, en el mismo orden. Sin imagen: ver arriba.
  ayuda: {
    titulo: 'Ajuda',
    intro: 'O Sigo acompanha a sua voz. Você lê em voz alta e o texto anda junto. Se você para, ele espera.',
    escribirnos: 'Como falar com a gente',
    secciones: [
      { enlaceGuia: true, titulo: 'Ler e gravar', parrafos: ['Abra um roteiro e toque em Ler ou Gravar. Na tela, toque no círculo para começar. Ele conta 3 segundos e começa.'], captura: '[CAPTURA: tela PRONTO de Gravar, com o círculo vermelho e a contagem de 3]' },
      { titulo: 'Pausar e parar', parrafos: ['Ao ler ou gravar, Pausar e Parar ficam escondidos. Toque no texto e eles aparecem. Com a voz, eles se escondem sozinhos depois de alguns segundos.', 'O que acontece durante a pausa não fica no vídeo. Em pausa, a lixeira descarta o take. O gesto de voltar do Android encerra o take e salva.'], captura: '[CAPTURA: lendo, com os controles à vista depois de tocar no texto]' },
      { titulo: 'Se o texto se adiantar', parrafos: ['Se você pular uma parte, arraste o texto com o dedo até onde você está. Ele continua dali. Antes de começar, também dá para arrastar e escolher de onde ele parte.'], captura: '[CAPTURA: PRONTO, com o texto arrastado para baixo]' },
      { titulo: 'Com a voz ou com velocidade fixa', parrafos: ['Antes de começar, toque na ficha que diz Com a voz e escolha Com a voz ou Velocidade fixa. Também dá para mudar em Configurações. Com a voz, o texto acompanha o que você diz. Com Velocidade fixa, ele sobe sozinho, na velocidade que você escolher.'], captura: '[CAPTURA: PRONTO, ficha do modo aberta com Com a voz / Velocidade fixa]' },
      { titulo: 'A câmera', parrafos: ['Em Gravar, você pode se ver Atrás do texto, em uma Janela pequena, ou com a câmera Oculta. A janela pode ser arrastada. Virar troca de câmera. Qualidade e Estabilizar ficam no painel de Configurações do take.'], captura: '[CAPTURA: PRONTO de Gravar, painel da câmera aberto com Atrás do texto, Janela pequena e Oculta]' },
      // -22-11-2026- Grabar con la cámara del teléfono requiere su propio recorrido de ayuda.
      {
        id: "ventana-flotante",
        titulo: "Como usar o Sigo por cima da câmera do seu celular",
        parrafos: ["No Android, abra seu roteiro no Sigo, toque em <strong>Ler</strong> e selecione <strong>Com a voz</strong> e <strong>Janela flutuante</strong> antes de começar. Na primeira vez, toque em <strong>Abrir Acessibilidade</strong>, ative “Sigo · janela flutuante” e volte ao Sigo. Inicie a leitura, abra o app de câmera do celular e grave por lá.", "O Sigo usa um serviço de acessibilidade para mostrar seu texto sobre outros apps e acompanhar sua voz enquanto você grava. Ele não lê a tela nem o que você digita, e sua voz não sai do celular.", "O app que você usa para gravar salva o vídeo. Essa gravação fica sem legendas e sem marca d’água do Sigo. Para adicionar legendas do Sigo, grave no Sigo e escolha as legendas no visualizador antes de salvar."],
        captura: "[CAPTURA: Roteiro do Sigo em uma janela flutuante sobre o app de câmera do celular, com os controles de gravação visíveis]",
        alt: "Roteiro do Sigo em uma janela flutuante sobre o app de câmera do celular, com os controles de gravação visíveis",
      },
      { titulo: 'Controle por gestos', parrafos: ['No painel da câmera, ative o Controle por gestos. Só funciona com a câmera frontal. A palma pausa ou continua. Para continuar, abaixe a mão e mostre de novo: ela conta 3 segundos. Em pausa, o V encerra o take.'], captura: '[CAPTURA: painel da câmera, linha Controle por gestos ativada]' },
      // -web-1.9, 25-12-2026- Antes: titulo: 'Legendas e filtro'
      { titulo: 'Legendas e filtros', parrafos: ['Você escolhe no visualizador, ao terminar o take, antes de salvar. Cada take começa sem legendas. Depois de salvo, não dá mais para colocar. O que você vê é o que fica salvo.'], captura: '[CAPTURA: visualizador de um take sem salvar, com Legendas e Filtro à vista]' },
      // -ayuda-album, 04-11-2026- Ver textos/es.js. Antes:
      // { titulo: 'Salvar e compartilhar', parrafos: ['Salvar deixa o take na galeria, em Filmes. Salvar e compartilhar abre o menu de compartilhar. Refazer grava de novo. Excluir pede confirmação.'], captura: '[CAPTURA: visualizador, linha com Salvar, Salvar e compartilhar, Refazer e Excluir]' },
      { titulo: 'Salvar e compartilhar', parrafos: ['Salvar deixa o take na galeria, no álbum Sigo. Salvar e compartilhar abre o menu de compartilhar. Refazer grava de novo. Excluir pede confirmação.'], captura: '[CAPTURA: visualizador, linha com Salvar, Salvar e compartilhar, Refazer e Excluir]' },
      // -web-1.8, 23-12-2026- Antes: «O que você escreve entre colchetes é uma anotação: aparece, mas não é lida.»
      { titulo: 'Seus roteiros', parrafos: ['Toque em + para criar um. Cole um texto ou abra um arquivo .txt, .md ou .docx. No editor, selecione o texto para negrito, cores e destaque. O que você escreve entre colchetes ou parênteses é uma anotação: aparece, mas não é lida nem entra nas legendas. O botão do idioma -ES, EN ou PT- é o idioma em que o Sigo escuta você. Toque nele para escolher outro.'], captura: '[CAPTURA: editor com texto selecionado e a barra de formatação]' },
      { titulo: 'Excluir e arquivar um roteiro', parrafos: ['Deslize a linha, mantenha pressionada, ou use o menu do editor. Ao excluir, aparece Desfazer. Os arquivados ficam em Arquivados.'], captura: '[CAPTURA: lista de roteiros, menu de uma linha com Arquivar e Excluir]' },
      { titulo: 'Atalhos', parrafos: ['Mantenha pressionado o ícone do Sigo no celular. Novo roteiro com o texto copiado cria um roteiro e cola o que estiver copiado. Gravar abre direto em Gravar o roteiro mais recente.'], captura: '[CAPTURA: tela inicial do Android, menu do ícone do Sigo com os dois atalhos]' },
      { titulo: 'Configurações', parrafos: ['Em Configurações você muda o tamanho do texto, a fonte, a largura, as cores, o espelhamento e mostrar tempo. Pela tela inicial do Sigo, você também muda o tema e o idioma do app.'], captura: '[CAPTURA: painel de Configurações pela tela inicial do Sigo, seções Leitura e Aparência]' },
      { titulo: 'Sem conexão', parrafos: ['A voz do seu idioma e os gestos são baixados uma vez. Depois funcionam sem internet. Se não houver conexão na primeira vez, o Sigo avisa e oferece Tentar de novo.'], captura: '[CAPTURA: aviso de sem conexão ao tentar ler sem a voz baixada]' },
      { titulo: 'Sua conta e o backup', parrafos: ['Com sua conta do Google, o Sigo faz backup dos seus roteiros e você os tem em todos os seus dispositivos. É opcional: sem conta, o Sigo funciona igual.', 'Para entrar, abra Configurações pela tela inicial do Sigo e toque em Continuar com o Google. Para sair, toque na sua conta no alto de Configurações e escolha Sair da conta. Seus roteiros continuam no celular.', 'Para excluí-la, toque na sua conta e escolha Excluir conta. Sua conta e o backup na nuvem são excluídos; os roteiros do celular não são tocados.'], captura: '[CAPTURA: Configurações pela tela inicial do Sigo, com o cartão da conta no alto: sem conta, Nunca perca um roteiro e Continuar com o Google; com conta, o e-mail e Backup concluído]' }
    ]
  },
  // -quienes-somos, 20-12-2026- LA PÁGINA SOBRE NÓS: lo mismo que es.js, quienesSomos.
  quienesSomos: {
    titulo: 'Sobre nós',
    queEsTitulo: 'O que é o Sigo',
    quienTitulo: 'Quem faz',
    fundador: 'Javier Arriagada',
    rol: 'Fundador e desenvolvedor',
    cargo: 'Fundador',
    independiente: 'O Sigo é um projeto independente, feito no Chile.',
    porQueTitulo: 'Por que existe',
    porQue: 'O Javier grava vídeos para o canal dele no YouTube e precisava de um teleprompter que o acompanhasse enquanto fala e o esperasse quando para para pensar. Foi assim que o Sigo nasceu.',
    contactoTitulo: 'Contato',
    enlacesTitulo: 'Links',
    play: 'Sigo no Google Play',
    crunchbase: 'Sigo no Crunchbase',
    fundadorFoto: ''
  },

  soporte: {
    titulo: 'Suporte',
    // -web-1.8, 23-12-2026- Antes: «Hoje ele é para celulares Android.»
    queEs: 'O Sigo é um teleprompter que acompanha a sua voz: você lê em voz alta e o texto anda junto. Hoje ele é para celulares e tablets Android.',
    avisa: 'Se algo não funcionar, escreva para a gente e conte:',
    puntos: ['Qual celular você usa.', 'Qual versão do Android ele tem.', 'O que você estava fazendo quando aconteceu.']
  },

  // LA PÁGINA PARA BORRAR LA CUENTA SIN LA APP, que pide Google Play: lo mismo que es.js, punto
  // por punto -cómo se hace, qué se borra, que no se deshace y cuánto demora-.
  borrarCuenta: {
    titulo: 'Excluir sua conta do Sigo',
    desdeLaApp: 'Pelo app: abra o Sigo, toque na sua conta no alto de Configurações, escolha Excluir conta e confirme. Sua conta e o backup dos seus roteiros na nuvem são excluídos na hora. Não é possível desfazer. Os roteiros do seu celular não são tocados.',
    sinLaApp: 'Sem o app: escreva para <a href="mailto:hola@sigoteleprompter.com">hola@sigoteleprompter.com</a> a partir do e-mail da sua conta do Google, com o assunto «Excluir minha conta do Sigo». Excluímos sua conta e o backup dos seus roteiros o quanto antes, em no máximo 7 dias, e avisamos você quando estiver feito.',
    queSeBorra: 'O que é excluído: sua conta do Sigo (seu e-mail, seu nome, o link da sua foto de perfil e o identificador da conta) e todo o backup dos seus roteiros. Não guardamos cópias.',
    // -borrar-cuenta-suscripcion, 31-10-2026- Mesma chave que es.js. Antes: (não existia).
    // -web-1.9, 25-12-2026- Antes: Também excluímos seu registro de compras na RevenueCat; o Google mantém o dele.'
    avisoSuscripcion: 'Se você tem o Sigo+, excluir sua conta não cancela a assinatura. Cancele no <a href="https://play.google.com/store/account/subscriptions">Google Play</a> para parar de pagar. Se você fez o pagamento único, sua compra fica na sua conta do Google Play e você pode restaurá-la. Também excluímos seu registro de compras na RevenueCat; o Google mantém o dele.'
  },

  // EL GUION DEL TELÉFONO -sitio/fuente/lectura.js-, escrito en portugués con los mismos formatos
  // que el de es.js: **negrito**, {ambar}...{/}, {celeste}...{/}, {salvia}...{/} -el verde- y
  // ==destaque==. Un párrafo por elemento.
  lectura: {
    guion: [
      'Hoje quero contar uma coisa **importante** para você. Ao gravar um vídeo, curto ou longo, ler de um papel sempre aparece. Agora eu leio, falo e {salvia}o texto me acompanha{/}. {ambar}Sem pressa.{/} {celeste}Sem perder o fio.{/} E o que não pode passar batido, ==eu marco em amarelo==.',
      'Se eu paro para pensar, o texto me espera. Quando volto a falar, ele continua comigo. Olho para a lente, não para a tela, e quem me vê sente que falo direto com ele.',
      'Se eu pauso, esse trecho não fica. Ao terminar, o vídeo já vem com as legendas. Compartilho assim, do jeito que saiu.'
    ],
    // Como en es.js: el último párrafo no se lee.
    parrafosLeidos: 2,
    // La pausa de pensar de E2, después de esta palabra tal como está escrita en el guion.
    pausaDespuesDe: 'pensar,',
    // Sin toma real todavía: la voz estimada, como en los otros dos idiomas.
    toma: null
  }
}
