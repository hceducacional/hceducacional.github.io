/* =========================================================
   LIÇÃO 03 — Teclas D, E e I (30 níveis)
   Só os dados ficam aqui; quem desenha e roda os níveis é o curso/licao.js (o mesmo para todas as lições).
   Tudo usa só as teclas já aprendidas (F, J, Espaço, U, R e K) mais as novas (D, E e I).

   Curva de aprendizagem:
   1. Descoberta (1–4) ......... D (médio esquerdo em casa), E (médio esquerdo sobe) e I (médio direito sobe),
                                 em estilos que as Lições 01 e 02 não usam no começo (Máquina de escrever, Dominós,
                                 Roda-gigante e Painel do aeroporto); depois duplas que vão e voltam da casa.
   2. Primeiras palavras de verdade (6–8)
                                 Com D, E e I já dá para escrever palavras reais: eu, de, rei, deu, fui, rede, ferir…
   3. A sombra ganha mais letras (10 em diante)
      Na sombra das palavras, agora D, E e I também aparecem como eles mesmos (junto com U, R e K);
      as outras letras seguem a regra da Lição 01 (mão esquerda → F, mão direita → J).
      Ex.: "um dia de cada vez" → "uj dif de ffdf fef".
   4. Consolidação: textos mais longos, sprint, a ponte para a Lição 04 e o desafio final.
   Estilos nesta lição (acervo DG): Máquina de escrever, Dominós, Roda-gigante, Painel, Cofre, Ligue os pontos,
   Varal de luzes, Pipoca na panela, Quadro revelado, Lanterna no escuro e Fogos — nenhum repete em dois níveis.
   Minijogos do acervo (MJ) entre os níveis: Varredura Hacker, Travessia dos Balões, Fila de Ancoragem,
   Corrida das Teclas, Resgate das Teclinhas, Palavras das Estrelas, Duelo no Penhasco, Saltos na Rede,
   Grande Prêmio das Teclas e Patrulha das Palavras — todos sorteando só F, J, U, R, K, D, E, I e Espaço.
   ========================================================= */
(() => {
  const ESQ = 'qwertasdfgzxcvbáàâãäéèêë';
  const DIR = 'yiophjlçnmíìîóòôõöúùûü';
  const NOVAS = 'urkdei'; // estas aparecem como elas mesmas na sombra
  /* "Um dia de cada vez" → sombra "um dia de cada vez" e texto "uj dif de ffdf fef" */
  function sombra(frase) {
    const s = frase.toLowerCase().replace(/[^a-zà-üç ]/g, '').replace(/\s+/g, ' ').trim();
    const t = [...s].map((c) => (c === ' ' ? ' ' : NOVAS.includes(c) ? c : ESQ.includes(c) ? 'f' : DIR.includes(c) ? 'j' : '')).join('');
    return { sombra: s, texto: t };
  }
  const F = (o) => Object.assign(o, sombra(o.frase), { tipo: 'typing' });
  // palavras de verdade (só com F, J, U, R, K, D, E e I) para os minijogos de palavras
  const PALAVRAS = ['eu', 'de', 'ir', 'ri', 'rei', 'deu', 'fui', 'riu', 'rir', 'rede', 'fere', 'dure', 'jure', 'feri', 'ruir', 'ruiu', 'fiei', 'jurei', 'durei', 'ferir', 'feriu', 'fruir', 'kefir', 'urdir', 'diferir'];

  (window.HC_LICOES ||= {})['licao-3'] = {
    id: 'licao-3',
    numero: '03',
    titulo: 'Teclas D, E e I',
    teclas: ['e', 'd', 'r', 'f', ' ', 'j', 'u', 'i', 'k'],
    novas: ['d', 'e', 'i'], // as teclas que aparecem na capa da lição
    intro: 'Os dedos médios entram em cena: o médio esquerdo descansa no D e sobe até o E, e o médio direito, que já mora no K, sobe até o I. Com essas três letras, você já consegue escrever as primeiras palavras de verdade!',
    cards: [
      ['D, E e I', 'O médio esquerdo no D e no E, o médio direito no I, sempre voltando para casa (máquina de escrever, dominós, roda-gigante e outras cenas).'],
      ['Palavras de verdade', 'Eu, de, rei, rede, ferir… e a sombra das palavras agora mostra também o D, o E e o I.'],
      ['Minijogos', 'Resgate, Corrida, Estrelas, Balões, Varredura Hacker, Fila, Duelo, Saltos, Grande Prêmio e Patrulha.'],
    ],
    niveis: [
      /* 1 · DESCOBERTA (estilos diferentes das Lições 01 e 02) */
      { tipo: 'typing', titulo: 'Introdução à tecla D (médio esquerdo)', nova: 'd', maquina: true, dica: 'O dedo médio esquerdo descansa no D, ao lado do F. Cada letra certa é carimbada no papel, e o indicador não sai do F!', texto: 'd d d d fd fd df df dfd fdf' },
      { tipo: 'typing', titulo: 'Introdução à tecla E (médio esquerdo)', nova: 'e', domino: true, dica: 'O médio esquerdo sai do D, sobe um pouquinho até o E e volta. Cada toque certo derruba uma peça!', texto: 'e e e e de de ed ed ded ede' },
      { tipo: 'typing', titulo: 'Introdução à tecla I (médio direito)', nova: 'i', roda: true, dica: 'Agora o médio direito: sai do K, sobe até o I e volta. A cabine de baixo é a da vez!', texto: 'i i i i ki ki ik ik kik iki' },
      { tipo: 'typing', titulo: 'Subir e voltar para casa', painel: true, dica: 'Cada dupla sai de casa e volta, como as letras virando no painel do aeroporto.', texto: 'de ki ed ik fe ji di id re ui ei ie' },
      { tipo: 'resgate', titulo: 'Minijogo: Resgate das Teclinhas', dica: 'Digite a letra de cada teclinha antes que a nave-vírus a puxe para cima. Agora são nove teclas: salve todas!', meta: 15 },

      /* 2 · PRIMEIRAS PALAVRAS DE VERDADE */
      { tipo: 'typing', titulo: 'Primeiras palavras de verdade', cofre: true, dica: 'Agora são palavras de verdade! Cada palavra é uma senha: digite certinho e aperte Espaço para abrir o cofre.', texto: 'eu de ir rei deu fui riu rir' },
      { tipo: 'corrida', titulo: 'Minijogo: Corrida das Teclas', dica: 'Quando um vírus entrar na faixa verde, tecle a tecla dele e o robô dispara o laser. Quanto mais perto, melhor!', meta: 20 },
      { tipo: 'typing', titulo: 'Palavras de tamanhos diferentes', pontos: true, dica: 'Cada letra certa liga o próximo ponto. Curta ou longa, cada palavra ajuda a formar o desenho!', texto: 'e eu rei rede jurei ferir de fui kefir diferir' },
      { tipo: 'estrelas', titulo: 'Minijogo: Palavras das Estrelas', dica: 'Agora com palavras de verdade! Digite a palavra de uma estrela antes que o anel acabe, e Backspace troca de estrela.', meta: 10, palavras: PALAVRAS },

      /* 3 · A SOMBRA GANHA MAIS LETRAS */
      F({
        titulo: 'A sombra ganha mais letras', frase: 'Um dia de cada vez',
        dica: 'D, E e I você digita como são, junto com U, R e K. As outras letras seguem a regra: esquerda → F, direita → J.',
        apresenta: {
          tag: 'Novo desafio', titulo: 'A sombra ganha mais letras',
          texto: 'A sombra das palavras fica cada vez mais parecida com a frase de verdade: agora o D, o E e o I também aparecem como eles mesmos, junto com o U, o R e o K. As outras letras continuam virando F (mão esquerda) ou J (mão direita).',
          exemplo: sombra('um dia de'),
        },
      }),
      { tipo: 'baloes', titulo: 'Minijogo: Travessia dos Balões', dica: 'Tecle a letra do balão que brilha. O seu balão vai descendo: tecle a próxima antes que ele chegue às nuvens!', meta: 20 },
      F({ titulo: 'Sombra: os dedos certos', frase: 'Eu digito com os dedos certos', dica: 'Repare quantos D, E e I essa frase tem: eles aparecem de verdade na sombra.' }),
      { tipo: 'hacker', titulo: 'Minijogo: Varredura Hacker', dica: 'Tecle a tecla destacada antes que o tempo acabe. Nove teclas: olhe a letra e confie nos dedos!', meta: 12, velocidade: 1.7 },
      { tipo: 'typing', titulo: 'Varal de luzes', varal: true, dica: 'Cada letra certa acende uma lâmpada. Acenda o varal inteiro!', texto: 'rede fere dure jure ferir ruiu deu rei' },
      F({ titulo: 'Sombra: a decisão', frase: 'Ele decidiu ir de trem para a cidade', dica: 'Muitos D, E e I! O médio esquerdo trabalha bastante: volte sempre para o D.' }),
      { tipo: 'fila', titulo: 'Minijogo: Fila de Ancoragem', dica: 'Nove colunas! Tecle cada tecla quando ela chegar ao alvo. Meta: 50 acertos.', meta: 50 },
      { tipo: 'typing', titulo: 'Pipoca na panela', pipoca: true, dica: 'O milho da frente é o da vez: cada letra certa estoura uma pipoca. Encha o balde!', texto: 'kefir diferir urdir jurei durei fruir' },
      F({ titulo: 'Sombra: devagar e sempre', frase: 'Devagar e sempre se chega longe', dica: 'Precisão antes de velocidade: um toque certo vale mais do que três apressados.' }),
      { tipo: 'hacker', titulo: 'Minijogo: Varredura Hacker intermediária', dica: 'Os pacotes chegam mais rápido. Alterne entre as nove teclas sem olhar para baixo.', meta: 15, velocidade: 1.9 },
      { tipo: 'typing', titulo: 'Quadro revelado', quadro: 'montanha', dica: 'Cada letra certa revela um pedaço do quadro. Termine o texto para ver a imagem inteira!', texto: 'rir deu fiei feri ruir rede eu rei' },
      F({ titulo: 'Sombra: ler todo dia', frase: 'Quem lê todo dia escreve cada vez melhor', dica: 'A frase já passa da tela e corre como numa máquina de escrever. Olhe só para o cursor.' }),
      { tipo: 'duelo', titulo: 'Minijogo: Duelo no Penhasco', dica: 'Digite a palavra de cima: cada letra certa arremessa um orbe que empurra o monstro. Derrube-o do penhasco!', meta: 4, palavras: PALAVRAS },
      { tipo: 'typing', titulo: 'Lanterna no escuro', lanterna: true, dica: 'Siga a luz da lanterna, letra por letra.', texto: 'eu fui de rede ferir kefir jurei durei' },
      F({ titulo: 'Sombra: cada dedo na sua casa', frase: 'Cada dedo tem a sua casa e o seu caminho certo no teclado', dica: 'Um texto mais longo: relaxe os ombros e mantenha o mesmo ritmo do começo ao fim.' }),
      { tipo: 'saltos', titulo: 'Minijogo: Saltos na Rede', dica: 'Digite a palavra em cima de cada obstáculo antes de o robô chegar nele: assim ele pula por cima!', meta: 6, palavras: PALAVRAS },

      /* 4 · CONSOLIDAÇÃO */
      { tipo: 'typing', titulo: 'Sprint de ritmo', fogos: true, dica: 'Um pouco de velocidade: cada bloco é um foguete e o Espaço solta os fogos!', texto: 'eu eu de de rei rei deu deu fui fui ferir' },
      F({ titulo: 'Sombra: o que vem por aí', frase: 'Na próxima lição chegam o C, o G e o N', dica: 'Olhe a letra pequena do C, do G e do N: você já sabe de que lado cada uma vai ficar.' }),
      { tipo: 'gp', titulo: 'Minijogo: Grande Prêmio das Teclas', dica: 'Digite a frase para o seu robô correr. Cada letra certa é um passo rumo à linha de chegada!', ppm: 15, frases: ['eu fui de rede e jurei rir', 'rei deu kefir e riu de eu', 'eu jurei ferir e diferir'] },
      F({ titulo: 'O grande texto final', frase: 'Parabéns! Agora os seus dedos médios também sabem o caminho: o D e o E de um lado, o K e o I do outro. Com cada tecla nova, você escreve mais palavras de verdade', dica: 'A consolidação de tudo: o texto mais longo da lição, com as letras novas de verdade.' }),
      { tipo: 'nave', titulo: 'Desafio final: Patrulha das Palavras', dica: 'Digite a palavra de um asteroide antes que ele bata na nave. O dourado vale 4× os pontos, e Backspace troca de alvo.', meta: 15, palavras: PALAVRAS },
    ],
  };
})();
