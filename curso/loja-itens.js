/* =========================================================
   PLATAFORMA DE INFORMÁTICA — LOJA DE ITENS: catálogo, inventário e poderes
   ---------------------------------------------------------
   PARA EDITAR A LOJA, MEXA SÓ NO "CATÁLOGO" LOGO ABAIXO:
   - personagens: imagem (PNG/WebP sem fundo), nome, preço, cores do cartão e o poder
     (um dos PODERES), quanto tempo ele dura (dur, em segundos) e quanto tempo leva para recarregar (recarga).
   - avatares: nome, preço e o desenho. Por enquanto são desenhos gerados (av: cor do fundo, pele, cabelo…);
     para trocar por uma imagem pronta, troque "av" por img: 'assets/…/arquivo.webp'.
   - parabens: estilos da palavra "Parabéns!" da tela final das lições. O visual de cada um está em
     curso/parabens.css (classe hcpb-<estilo>).
   Preços em moedas HC (Saldo HC). Um item novo só precisa de um id que ainda não exista.
   A tela da loja fica em curso/loja.js e loja.css; os poderes são ligados no motor das lições (curso/licao.js).

   O que o aluno comprou e o que está equipado fica salvo no aparelho e na conta
   (tabela informatica_progresso, linha "loja-itens"). Comprar usa HC_cash.spend (curso/plataforma.js).
   ========================================================= */
(() => {
  const P = 'assets/menu-info/';
  const A = 'assets/avatares/';

  /* poderes que os personagens podem ter (o que cada um faz está no motor das lições, curso/licao.js: powerOn).
     tipo: tempo, protecao, xp ou moedas (os filtros da aba Personagens da loja) */
  const PODERES = {
    escudo: { tipo: 'protecao', nome: 'Escudo Firewall', desc: 'Você não perde vidas nem chances enquanto o escudo estiver ligado.', ico: 'shield' },
    magico: { tipo: 'protecao', nome: 'Teclado Mágico', desc: 'Qualquer tecla digitada conta como certa. Nos minijogos, os erros não contam.', ico: 'wand' },
    xp2: { tipo: 'xp', nome: 'XP em Dobro', desc: 'Cada acerto vale o dobro de XP.', ico: 'bolt' },
    xp3: { tipo: 'xp', nome: 'Tempestade de XP', desc: 'Cada acerto vale o triplo de XP.', ico: 'storm' },
    relogio: { tipo: 'tempo', nome: 'Relógio Parado', desc: 'O cronômetro da lição para de contar: o seu tempo final fica menor.', ico: 'clock' },
    cura: { tipo: 'protecao', nome: 'Cura Total', desc: 'Recupera na hora todas as vidas de um minijogo.', ico: 'heart' },
    ima: { tipo: 'moedas', nome: 'Ímã de Moedas', desc: 'Cada acerto rende 0,25 moeda HC no seu saldo.', ico: 'magnet' },
    combo: { tipo: 'xp', nome: 'Combo Digital', desc: 'Cada acerto seguido vale mais XP: 5, 10, 15 e até 20 por acerto. Um erro zera o combo.', ico: 'combo' },
    sobrecarga: { tipo: 'protecao', nome: 'Sobrecarga Glitch', desc: 'Escudo e XP em dobro ao mesmo tempo: você não perde vidas e cada acerto vale o dobro.', ico: 'cpu' },
    volta: { tipo: 'tempo', nome: 'Volta no Tempo', desc: 'Tira 15 segundos do cronômetro da lição na hora.', ico: 'rewind' },
    torcida: { tipo: 'protecao', nome: 'Grito da Torcida', desc: 'Seus erros não contam: não tiram XP nem precisão. A tecla certa continua valendo.', ico: 'megafone' },
    ima2: { tipo: 'moedas', nome: 'Ímã Turbo', desc: 'Cada acerto rende 9,50 moedas HC no seu saldo.', ico: 'magnet' },
    vr: { tipo: 'tempo', nome: 'Realidade Virtual', desc: 'O cronômetro para e cada acerto vale o dobro de XP.', ico: 'vr' },
    hacker: { tipo: 'protecao', nome: 'Acesso Root', desc: 'Hackeia a lição: qualquer tecla digitada vira a certa, nos minijogos os erros não contam e cada acerto vale o dobro de XP.', ico: 'code' },
  };

  /* ---------------------------- CATÁLOGO ---------------------------- */
  const CATALOGO = {
    personagens: [
      /* Preço pelo poder: quanto mais vantagem, mais caro. Sempre acima dos avatares (que são só visuais).
         Uma lição perfeita rende ~360 moedas: um Raro sai por umas 5 lições, um Épico por 8 a 10, um Lendário por 12 a 16.
         raridade: raro, epico ou lenda (cor e selo do cartão). Ordem: raridade e, dentro dela, tipo do poder (tempo, proteção, XP, moedas). */
      /* RAROS (1.500 a 1.900): poderes simples, que agem uma vez ou só no tempo */
      { id: 'p-diretor', nome: 'Diretor Neon', img: P + 'p-diretor-neon.webp', preco: 1500, raridade: 'raro', cores: ['#fde047', '#0891b2'], poder: 'volta', dur: 0, recarga: 90,
        frase: 'Chefe do relógio: com um estalo, o cronômetro volta atrás.' },
      { id: 'p-bia', /* id antigo mantido: quem já comprou continua com ela */ nome: 'Yumi Wi-Fi', img: P + 'p-bia-wifi.webp', preco: 1900, raridade: 'raro', cores: ['#67e8f9', '#1d56d6'], poder: 'relogio', dur: 30, recarga: 60,
        frase: 'Controla o tempo com um toque na tela.' },
      { id: 'p-bia-amor', nome: 'Bia Coração', img: P + 'perfil-sel.webp', preco: 1600, raridade: 'raro', cores: ['#fda4af', '#e11d48'], poder: 'cura', dur: 0, recarga: 120,
        frase: 'Um aceno dela e todos os corações voltam a bater.' },
      /* ÉPICOS (2.600 a 3.400): um poder forte de proteção, XP ou moedas */
      { id: 'p-duda', nome: 'Duda Torcida', img: P + 'p-duda-torcida.webp', preco: 2800, raridade: 'epico', cores: ['#f9a8d4', '#eab308'], poder: 'torcida', dur: 20, recarga: 70,
        frase: 'Com a torcida dela, nenhum erro conta contra você.' },
      { id: 'p-davi', nome: 'Davi Código', img: P + 'p-davi-codigo.webp', preco: 3000, raridade: 'epico', cores: ['#7dd3fc', '#ec4899'], poder: 'escudo', dur: 30, recarga: 60,
        frase: 'Programador de firewalls: nenhum vírus passa por ele.' },
      { id: 'p-leo', nome: 'Léo Turbo', img: P + 'aluno-celular.webp', preco: 2600, raridade: 'epico', cores: ['#7dd3fc', '#1d4ed8'], poder: 'xp2', dur: 30, recarga: 60,
        frase: 'Sempre conectado, acelera tudo o que você aprende.' },
      { id: 'p-lia', nome: 'Lia Tablet', img: P + 'p-lia-tablet.webp', preco: 3200, raridade: 'epico', cores: ['#67e8f9', '#c026d3'], poder: 'combo', dur: 25, recarga: 70,
        frase: 'Organiza tudo no tablet: cada acerto seguido vira um combo.' },
      { id: 'p-kai', nome: 'Kai Fone', img: P + 'progresso.webp', preco: 3400, raridade: 'epico', cores: ['#fde68a', '#f97316'], poder: 'ima', dur: 25, recarga: 90,
        frase: 'Escuta o barulhinho das moedas de longe.' },
      /* LENDÁRIOS (4.200 a 5.800): poderes em dobro, triplo ou combinados */
      { id: 'p-theo', nome: 'Theo VR', img: P + 'p-theo-vr.webp', preco: 4200, raridade: 'lenda', cores: ['#d9f99d', '#65a30d'], poder: 'vr', dur: 20, recarga: 90,
        frase: 'Entra na realidade virtual: o tempo para e o XP dobra.' },
      { id: 'p-glitch', nome: 'Glitch 07', img: P + 'p-glitch-07.webp', preco: 5200, raridade: 'lenda', cores: ['#5eead4', '#0f766e'], poder: 'sobrecarga', dur: 15, recarga: 100,
        frase: 'Armadura hackeada: proteção total e XP em dobro, ao mesmo tempo.' },
      { id: 'p-nova', nome: 'Nova Pixel', img: P + 'aluna-cabelo.webp', preco: 5800, raridade: 'lenda', cores: ['#d8b4fe', '#7c3aed'], poder: 'magico', dur: 20, recarga: 75,
        frase: 'Hacker das cores: transforma qualquer tecla na tecla certa.' },
      { id: 'p-kai-lenda', /* id antigo (era o Kai Lendário): quem já comprou continua com ele */ nome: 'Beto Bloco', img: P + 'p-beto-bloco.webp', preco: 4600, raridade: 'lenda', cores: ['#d9f99d', '#7c3aed'], poder: 'xp3', dur: 15, recarga: 90,
        frase: 'Montado bloco por bloco: cada acerto dele vale o triplo de XP.' },
      { id: 'p-mel', nome: 'Mel Gamer', img: P + 'p-mel-gamer.webp', preco: 5000, raridade: 'lenda', cores: ['#f0abfc', '#db2777'], poder: 'ima2', dur: 20, recarga: 120,
        frase: 'Joga valendo moedas: o ímã dela puxa 9,50 moedas a cada acerto.' },
      { id: 'p-renan', nome: 'Renan Cyber', img: P + 'p-renan-cyber.webp', preco: 6000, raridade: 'lenda', cores: ['#86efac', '#15803d'], poder: 'hacker', dur: 15, recarga: 110,
        frase: 'Hacker de óculos neon: invade qualquer sistema e reescreve as regras a favor de você.' },
    ],
    /* Avatares em imagem (assets/avatares/, 320 px). grupo: pessoas, bichos ou estilo (os filtros da loja).
       lenda: true = versão lendária (de ouro, bem mais cara). Cada normal vem seguido do seu lendário.
       oculto: true = saiu da loja, mas quem já comprou continua tendo e usando (os 10 desenhados antigos).
       Os desenhados (av) usam: bg (fundo 0–7), pele (0–5), cabelo (curto, longo, cacheado, espetado, coque, raspado),
       cor (do cabelo 0–9), roupa (0–7), olhos (pontos, feliz, grandes), boca (sorriso, aberto, o), extra (oculos, fone, bone, estrela ou nada) */
    avatares: [
      { id: 'av-rasta-zen', nome: 'Rasta Zen', preco: 150, grupo: 'pessoas', img: A + 'rasta-zen.webp' },
      { id: 'av-rasta-zen-ouro', nome: 'Rasta Zen de Ouro', preco: 1500, grupo: 'pessoas', img: A + 'rasta-zen-ouro.webp', lenda: true },
      { id: 'av-vovo-perola', nome: 'Vovó Pérola', preco: 280, grupo: 'pessoas', img: A + 'vovo-perola.webp' },
      { id: 'av-vovo-perola-ouro', nome: 'Vovó Pérola de Ouro', preco: 1750, grupo: 'pessoas', img: A + 'vovo-perola-ouro.webp', lenda: true },
      { id: 'av-lua-pastel', nome: 'Lua Pastel', preco: 320, grupo: 'pessoas', img: A + 'lua-pastel.webp' },
      { id: 'av-lua-pastel-ouro', nome: 'Lua Pastel de Ouro', preco: 2200, grupo: 'pessoas', img: A + 'lua-pastel-ouro.webp', lenda: true },
      { id: 'av-sabio-turbante', nome: 'Sábio Turbante', preco: 150, grupo: 'pessoas', img: A + 'sabio-turbante.webp' },
      { id: 'av-sabio-turbante-ouro', nome: 'Sábio Turbante de Ouro', preco: 2230, grupo: 'pessoas', img: A + 'sabio-turbante-ouro.webp', lenda: true },
      { id: 'av-neve-trancada', nome: 'Neve Trançada', preco: 190, grupo: 'pessoas', img: A + 'neve-trancada.webp' },
      { id: 'av-neve-trancada-ouro', nome: 'Neve Trançada de Ouro', preco: 2240, grupo: 'pessoas', img: A + 'neve-trancada-ouro.webp', lenda: true },
      { id: 'av-dj-barbudo', nome: 'DJ Barbudo', preco: 310, grupo: 'pessoas', img: A + 'dj-barbudo.webp' },
      { id: 'av-dj-barbudo-ouro', nome: 'DJ Barbudo de Ouro', preco: 1890, grupo: 'pessoas', img: A + 'dj-barbudo-ouro.webp', lenda: true },
      { id: 'av-jaci-raiz', nome: 'Jaci Raiz', preco: 290, grupo: 'pessoas', img: A + 'jaci-raiz.webp' },
      { id: 'av-jaci-raiz-ouro', nome: 'Jaci Raiz de Ouro', preco: 1630, grupo: 'pessoas', img: A + 'jaci-raiz-ouro.webp', lenda: true },
      { id: 'av-amira-floral', nome: 'Amira Floral', preco: 370, grupo: 'pessoas', img: A + 'amira-floral.webp' },
      { id: 'av-amira-floral-ouro', nome: 'Amira Floral de Ouro', preco: 1830, grupo: 'pessoas', img: A + 'amira-floral-ouro.webp', lenda: true },
      { id: 'av-tito-alegria', nome: 'Tito Alegria', preco: 290, grupo: 'pessoas', img: A + 'tito-alegria.webp' },
      { id: 'av-tito-alegria-ouro', nome: 'Tito Alegria de Ouro', preco: 2170, grupo: 'pessoas', img: A + 'tito-alegria-ouro.webp', lenda: true },
      { id: 'av-mestre-boina', nome: 'Mestre Boina', preco: 350, grupo: 'pessoas', img: A + 'mestre-boina.webp' },
      { id: 'av-mestre-boina-ouro', nome: 'Mestre Boina de Ouro', preco: 2090, grupo: 'pessoas', img: A + 'mestre-boina-ouro.webp', lenda: true },
      { id: 'av-black-power-rosa', nome: 'Black Power Rosa', preco: 360, grupo: 'pessoas', img: A + 'black-power-rosa.webp' },
      { id: 'av-black-power-rosa-ouro', nome: 'Black Power Rosa de Ouro', preco: 1720, grupo: 'pessoas', img: A + 'black-power-rosa-ouro.webp', lenda: true },
      { id: 'av-punk-pirata', nome: 'Punk Pirata', preco: 360, grupo: 'pessoas', img: A + 'punk-pirata.webp' },
      { id: 'av-punk-pirata-ouro', nome: 'Punk Pirata de Ouro', preco: 2080, grupo: 'pessoas', img: A + 'punk-pirata-ouro.webp', lenda: true },
      { id: 'av-coque-arco-iris', nome: 'Coque Arco-íris', preco: 300, grupo: 'pessoas', img: A + 'coque-arco-iris.webp' },
      { id: 'av-coque-arco-iris-ouro', nome: 'Coque Arco-íris de Ouro', preco: 1660, grupo: 'pessoas', img: A + 'coque-arco-iris-ouro.webp', lenda: true },
      { id: 'av-ze-bandana', nome: 'Zé Bandana', preco: 190, grupo: 'pessoas', img: A + 'ze-bandana.webp' },
      { id: 'av-ze-bandana-ouro', nome: 'Zé Bandana de Ouro', preco: 1100, grupo: 'pessoas', img: A + 'ze-bandana-ouro.webp', lenda: true },
      { id: 'av-sardinha-ruiva', nome: 'Sardinha Ruiva', preco: 310, grupo: 'pessoas', img: A + 'sardinha-ruiva.webp' },
      { id: 'av-sardinha-ruiva-ouro', nome: 'Sardinha Ruiva de Ouro', preco: 1200, grupo: 'pessoas', img: A + 'sardinha-ruiva-ouro.webp', lenda: true },
      { id: 'av-micanga-real', nome: 'Miçanga Real', preco: 150, grupo: 'pessoas', img: A + 'micanga-real.webp' },
      { id: 'av-micanga-real-ouro', nome: 'Miçanga Real de Ouro', preco: 1460, grupo: 'pessoas', img: A + 'micanga-real-ouro.webp', lenda: true },
      { id: 'av-priya-bindi', nome: 'Priya Bindi', preco: 380, grupo: 'pessoas', img: A + 'priya-bindi.webp' },
      { id: 'av-priya-bindi-ouro', nome: 'Priya Bindi de Ouro', preco: 1220, grupo: 'pessoas', img: A + 'priya-bindi-ouro.webp', lenda: true },
      { id: 'av-cachinho-de-inverno', nome: 'Cachinho de Inverno', preco: 260, grupo: 'pessoas', img: A + 'cachinho-de-inverno.webp' },
      { id: 'av-cachinho-de-inverno-ouro', nome: 'Cachinho de Inverno de Ouro', preco: 1110, grupo: 'pessoas', img: A + 'cachinho-de-inverno-ouro.webp', lenda: true },
      { id: 'av-vo-ternura', nome: 'Vó Ternura', preco: 380, grupo: 'pessoas', img: A + 'vo-ternura.webp' },
      { id: 'av-vo-ternura-ouro', nome: 'Vó Ternura de Ouro', preco: 2240, grupo: 'pessoas', img: A + 'vo-ternura-ouro.webp', lenda: true },
      { id: 'av-neon-no-fone', nome: 'Neon no Fone', preco: 330, grupo: 'pessoas', img: A + 'neon-no-fone.webp' },
      { id: 'av-neon-no-fone-ouro', nome: 'Neon no Fone de Ouro', preco: 1720, grupo: 'pessoas', img: A + 'neon-no-fone-ouro.webp', lenda: true },
      { id: 'av-suporte-tecnico', nome: 'Suporte Técnico', preco: 330, grupo: 'pessoas', img: A + 'suporte-tecnico.webp' },
      { id: 'av-suporte-tecnico-ouro', nome: 'Suporte Técnico de Ouro', preco: 1500, grupo: 'pessoas', img: A + 'suporte-tecnico-ouro.webp', lenda: true },
      { id: 'av-kofi-estampa', nome: 'Kofi Estampa', preco: 180, grupo: 'pessoas', img: A + 'kofi-estampa.webp' },
      { id: 'av-kofi-estampa-ouro', nome: 'Kofi Estampa de Ouro', preco: 1600, grupo: 'pessoas', img: A + 'kofi-estampa-ouro.webp', lenda: true },
      { id: 'av-nina-aurora', nome: 'Nina Aurora', preco: 200, grupo: 'pessoas', img: A + 'nina-aurora.webp' },
      { id: 'av-nina-aurora-ouro', nome: 'Nina Aurora de Ouro', preco: 1540, grupo: 'pessoas', img: A + 'nina-aurora-ouro.webp', lenda: true },
      { id: 'av-barba-beat', nome: 'Barba Beat', preco: 230, grupo: 'pessoas', img: A + 'barba-beat.webp' },
      { id: 'av-barba-beat-ouro', nome: 'Barba Beat de Ouro', preco: 2130, grupo: 'pessoas', img: A + 'barba-beat-ouro.webp', lenda: true },
      { id: 'av-sombra-arco-iris', nome: 'Sombra Arco-íris', preco: 240, grupo: 'pessoas', img: A + 'sombra-arco-iris.webp' },
      { id: 'av-sombra-arco-iris-ouro', nome: 'Sombra Arco-íris de Ouro', preco: 2050, grupo: 'pessoas', img: A + 'sombra-arco-iris-ouro.webp', lenda: true },
      { id: 'av-vo-trico', nome: 'Vô Tricô', preco: 280, grupo: 'pessoas', img: A + 'vo-trico.webp' },
      { id: 'av-vo-trico-ouro', nome: 'Vô Tricô de Ouro', preco: 1910, grupo: 'pessoas', img: A + 'vo-trico-ouro.webp', lenda: true },
      { id: 'av-lia-coque', nome: 'Lia Coque', preco: 140, grupo: 'pessoas', img: A + 'lia-coque.webp' },
      { id: 'av-lia-coque-ouro', nome: 'Lia Coque de Ouro', preco: 2020, grupo: 'pessoas', img: A + 'lia-coque-ouro.webp', lenda: true },
      { id: 'av-vovo-poeta', nome: 'Vovô Poeta', preco: 220, grupo: 'pessoas', img: A + 'vovo-poeta.webp' },
      { id: 'av-vovo-poeta-ouro', nome: 'Vovô Poeta de Ouro', preco: 1210, grupo: 'pessoas', img: A + 'vovo-poeta-ouro.webp', lenda: true },
      { id: 'av-pandinha-rubra', nome: 'Pandinha Rubra', preco: 290, grupo: 'bichos', img: A + 'pandinha-rubra.webp' },
      { id: 'av-pandinha-rubra-ouro', nome: 'Pandinha Rubra de Ouro', preco: 1780, grupo: 'bichos', img: A + 'pandinha-rubra-ouro.webp', lenda: true },
      { id: 'av-robo-ferrugem', nome: 'Robô Ferrugem', preco: 210, grupo: 'bichos', img: A + 'robo-ferrugem.webp' },
      { id: 'av-robo-ferrugem-ouro', nome: 'Robô Ferrugem de Ouro', preco: 1460, grupo: 'bichos', img: A + 'robo-ferrugem-ouro.webp', lenda: true },
      { id: 'av-moicano-nerd', nome: 'Moicano Nerd', preco: 260, grupo: 'bichos', img: A + 'moicano-nerd.webp' },
      { id: 'av-moicano-nerd-ouro', nome: 'Moicano Nerd de Ouro', preco: 1280, grupo: 'bichos', img: A + 'moicano-nerd-ouro.webp', lenda: true },
      { id: 'av-dino-descolado', nome: 'Dino Descolado', preco: 320, grupo: 'bichos', img: A + 'dino-descolado.webp' },
      { id: 'av-dino-descolado-ouro', nome: 'Dino Descolado de Ouro', preco: 2000, grupo: 'bichos', img: A + 'dino-descolado-ouro.webp', lenda: true },
      { id: 'av-astronauta-zero-g', nome: 'Astronauta Zero-G', preco: 340, grupo: 'bichos', img: A + 'astronauta-zero-g.webp' },
      { id: 'av-astronauta-zero-g-ouro', nome: 'Astronauta Zero-G de Ouro', preco: 1830, grupo: 'bichos', img: A + 'astronauta-zero-g-ouro.webp', lenda: true },
      { id: 'av-leao-pixel', nome: 'Leão Pixel', preco: 210, grupo: 'bichos', img: A + 'leao-pixel.webp' },
      { id: 'av-leao-pixel-ouro', nome: 'Leão Pixel de Ouro', preco: 1130, grupo: 'bichos', img: A + 'leao-pixel-ouro.webp', lenda: true },
      { id: 'av-ciclope-flor', nome: 'Ciclope Flor', preco: 390, grupo: 'bichos', img: A + 'ciclope-flor.webp' },
      { id: 'av-ciclope-flor-ouro', nome: 'Ciclope Flor de Ouro', preco: 2000, grupo: 'bichos', img: A + 'ciclope-flor-ouro.webp', lenda: true },
      { id: 'av-preguica-chill', nome: 'Preguiça Chill', preco: 230, grupo: 'bichos', img: A + 'preguica-chill.webp' },
      { id: 'av-preguica-chill-ouro', nome: 'Preguiça Chill de Ouro', preco: 1560, grupo: 'bichos', img: A + 'preguica-chill-ouro.webp', lenda: true },
      { id: 'av-polvo-dj', nome: 'Polvo DJ', preco: 260, grupo: 'bichos', img: A + 'polvo-dj.webp' },
      { id: 'av-polvo-dj-ouro', nome: 'Polvo DJ de Ouro', preco: 1640, grupo: 'bichos', img: A + 'polvo-dj-ouro.webp', lenda: true },
      { id: 'av-guerreira-neon', nome: 'Guerreira Neon', preco: 140, grupo: 'bichos', img: A + 'guerreira-neon.webp' },
      { id: 'av-guerreira-neon-ouro', nome: 'Guerreira Neon de Ouro', preco: 1610, grupo: 'bichos', img: A + 'guerreira-neon-ouro.webp', lenda: true },
      { id: 'av-bone-turbo', nome: 'Boné Turbo', preco: 300, grupo: 'bichos', img: A + 'bone-turbo.webp' },
      { id: 'av-bone-turbo-ouro', nome: 'Boné Turbo de Ouro', preco: 1800, grupo: 'bichos', img: A + 'bone-turbo-ouro.webp', lenda: true },
      { id: 'av-lontra-maga', nome: 'Lontra Maga', preco: 270, grupo: 'bichos', img: A + 'lontra-maga.webp' },
      { id: 'av-lontra-maga-ouro', nome: 'Lontra Maga de Ouro', preco: 2210, grupo: 'bichos', img: A + 'lontra-maga-ouro.webp', lenda: true },
      { id: 'av-lobo-rebelde', nome: 'Lobo Rebelde', preco: 150, grupo: 'bichos', img: A + 'lobo-rebelde.webp' },
      { id: 'av-lobo-rebelde-ouro', nome: 'Lobo Rebelde de Ouro', preco: 1640, grupo: 'bichos', img: A + 'lobo-rebelde-ouro.webp', lenda: true },
      { id: 'av-groove-afro', nome: 'Groove Afro', preco: 280, grupo: 'bichos', img: A + 'groove-afro.webp' },
      { id: 'av-groove-afro-ouro', nome: 'Groove Afro de Ouro', preco: 2120, grupo: 'bichos', img: A + 'groove-afro-ouro.webp', lenda: true },
      { id: 'av-pintor-pingo', nome: 'Pintor Pingo', preco: 360, grupo: 'bichos', img: A + 'pintor-pingo.webp' },
      { id: 'av-pintor-pingo-ouro', nome: 'Pintor Pingo de Ouro', preco: 2200, grupo: 'bichos', img: A + 'pintor-pingo-ouro.webp', lenda: true },
      { id: 'av-duende-folha', nome: 'Duende Folha', preco: 310, grupo: 'bichos', img: A + 'duende-folha.webp' },
      { id: 'av-duende-folha-ouro', nome: 'Duende Folha de Ouro', preco: 2220, grupo: 'bichos', img: A + 'duende-folha-ouro.webp', lenda: true },
      { id: 'av-coruja-sabia', nome: 'Coruja Sábia', preco: 270, grupo: 'bichos', img: A + 'coruja-sabia.webp' },
      { id: 'av-coruja-sabia-ouro', nome: 'Coruja Sábia de Ouro', preco: 1600, grupo: 'bichos', img: A + 'coruja-sabia-ouro.webp', lenda: true },
      { id: 'av-camaleao-rock', nome: 'Camaleão Rock', preco: 280, grupo: 'bichos', img: A + 'camaleao-rock.webp' },
      { id: 'av-camaleao-rock-ouro', nome: 'Camaleão Rock de Ouro', preco: 1430, grupo: 'bichos', img: A + 'camaleao-rock-ouro.webp', lenda: true },
      { id: 'av-dread-solar', nome: 'Dread Solar', preco: 390, grupo: 'bichos', img: A + 'dread-solar.webp' },
      { id: 'av-dread-solar-ouro', nome: 'Dread Solar de Ouro', preco: 1630, grupo: 'bichos', img: A + 'dread-solar-ouro.webp', lenda: true },
      { id: 'av-fenix', nome: 'Fênix', preco: 300, grupo: 'bichos', img: A + 'fenix.webp' },
      { id: 'av-fenix-ouro', nome: 'Fênix de Ouro', preco: 2280, grupo: 'bichos', img: A + 'fenix-ouro.webp', lenda: true },
      { id: 'av-macaco-malandro', nome: 'Macaco Malandro', preco: 270, grupo: 'bichos', img: A + 'macaco-malandro.webp' },
      { id: 'av-macaco-malandro-ouro', nome: 'Macaco Malandro de Ouro', preco: 1750, grupo: 'bichos', img: A + 'macaco-malandro-ouro.webp', lenda: true },
      { id: 'av-aviador-as', nome: 'Aviador Ás', preco: 280, grupo: 'bichos', img: A + 'aviador-as.webp' },
      { id: 'av-aviador-as-ouro', nome: 'Aviador Ás de Ouro', preco: 2130, grupo: 'bichos', img: A + 'aviador-as-ouro.webp', lenda: true },
      { id: 'av-coala-de-gorro', nome: 'Coala de Gorro', preco: 120, grupo: 'bichos', img: A + 'coala-de-gorro.webp' },
      { id: 'av-coala-de-gorro-ouro', nome: 'Coala de Gorro de Ouro', preco: 1830, grupo: 'bichos', img: A + 'coala-de-gorro-ouro.webp', lenda: true },
      { id: 'av-cervo-musgo', nome: 'Cervo Musgo', preco: 190, grupo: 'bichos', img: A + 'cervo-musgo.webp' },
      { id: 'av-cervo-musgo-ouro', nome: 'Cervo Musgo de Ouro', preco: 2080, grupo: 'bichos', img: A + 'cervo-musgo-ouro.webp', lenda: true },
      { id: 'av-buldogue-chefao', nome: 'Buldogue Chefão', preco: 160, grupo: 'bichos', img: A + 'buldogue-chefao.webp' },
      { id: 'av-buldogue-chefao-ouro', nome: 'Buldogue Chefão de Ouro', preco: 2140, grupo: 'bichos', img: A + 'buldogue-chefao-ouro.webp', lenda: true },
      { id: 'av-alien-visor', nome: 'Alien Visor', preco: 130, grupo: 'bichos', img: A + 'alien-visor.webp' },
      { id: 'av-alien-visor-ouro', nome: 'Alien Visor de Ouro', preco: 2000, grupo: 'bichos', img: A + 'alien-visor-ouro.webp', lenda: true },
      { id: 'av-diva-prisma', nome: 'Diva Prisma', preco: 280, grupo: 'bichos', img: A + 'diva-prisma.webp' },
      { id: 'av-diva-prisma-ouro', nome: 'Diva Prisma de Ouro', preco: 2230, grupo: 'bichos', img: A + 'diva-prisma-ouro.webp', lenda: true },
      { id: 'av-ogro-rabugento', nome: 'Ogro Rabugento', preco: 330, grupo: 'bichos', img: A + 'ogro-rabugento.webp' },
      { id: 'av-ogro-rabugento-ouro', nome: 'Ogro Rabugento de Ouro', preco: 1230, grupo: 'bichos', img: A + 'ogro-rabugento-ouro.webp', lenda: true },
      { id: 'av-gamer-lilas', nome: 'Gamer Lilás', preco: 340, grupo: 'estilo', img: A + 'gamer-lilas.webp' },
      { id: 'av-gamer-lilas-ouro', nome: 'Gamer Lilás de Ouro', preco: 1890, grupo: 'estilo', img: A + 'gamer-lilas-ouro.webp', lenda: true },
      { id: 'av-beat-trancado', nome: 'Beat Trançado', preco: 250, grupo: 'estilo', img: A + 'beat-trancado.webp' },
      { id: 'av-beat-trancado-ouro', nome: 'Beat Trançado de Ouro', preco: 1700, grupo: 'estilo', img: A + 'beat-trancado-ouro.webp', lenda: true },
      { id: 'av-bone-tutti-frutti', nome: 'Boné Tutti-Frutti', preco: 160, grupo: 'estilo', img: A + 'bone-tutti-frutti.webp' },
      { id: 'av-bone-tutti-frutti-ouro', nome: 'Boné Tutti-Frutti de Ouro', preco: 1710, grupo: 'estilo', img: A + 'bone-tutti-frutti-ouro.webp', lenda: true },
      { id: 'av-viseira-pop', nome: 'Viseira Pop', preco: 190, grupo: 'estilo', img: A + 'viseira-pop.webp' },
      { id: 'av-viseira-pop-ouro', nome: 'Viseira Pop de Ouro', preco: 2180, grupo: 'estilo', img: A + 'viseira-pop-ouro.webp', lenda: true },
      { id: 'av-esqui-laranja', nome: 'Esqui Laranja', preco: 150, grupo: 'estilo', img: A + 'esqui-laranja.webp' },
      { id: 'av-esqui-laranja-ouro', nome: 'Esqui Laranja de Ouro', preco: 1900, grupo: 'estilo', img: A + 'esqui-laranja-ouro.webp', lenda: true },
      { id: 'av-bandana-cool', nome: 'Rei da Bandana', preco: 340, grupo: 'estilo', img: A + 'bandana-cool.webp' },
      { id: 'av-bandana-cool-ouro', nome: 'Rei da Bandana de Ouro', preco: 1680, grupo: 'estilo', img: A + 'bandana-cool-ouro.webp', lenda: true },
      { id: 'av-ninja-arco-iris', nome: 'Ninja Arco-íris', preco: 330, grupo: 'estilo', img: A + 'ninja-arco-iris.webp' },
      { id: 'av-ninja-arco-iris-ouro', nome: 'Ninja Arco-íris de Ouro', preco: 1700, grupo: 'estilo', img: A + 'ninja-arco-iris-ouro.webp', lenda: true },
      { id: 'av-dj-de-oculos', nome: 'DJ de Óculos', preco: 340, grupo: 'estilo', img: A + 'dj-de-oculos.webp' },
      { id: 'av-dj-de-oculos-ouro', nome: 'DJ de Óculos de Ouro', preco: 2280, grupo: 'estilo', img: A + 'dj-de-oculos-ouro.webp', lenda: true },
      { id: 'av-rascunho', nome: 'Rascunho', preco: 290, grupo: 'estilo', img: A + 'rascunho.webp' },
      { id: 'av-rascunho-ouro', nome: 'Rascunho de Ouro', preco: 1420, grupo: 'estilo', img: A + 'rascunho-ouro.webp', lenda: true },
      { id: 'av-zoio', nome: 'Zóio', preco: 290, grupo: 'estilo', img: A + 'zoio.webp' },
      { id: 'av-zoio-ouro', nome: 'Zóio de Ouro', preco: 1610, grupo: 'estilo', img: A + 'zoio-ouro.webp', lenda: true },
      { id: 'av-lilas-retro', nome: 'Lilás Retrô', preco: 330, grupo: 'estilo', img: A + 'lilas-retro.webp' },
      { id: 'av-lilas-retro-ouro', nome: 'Lilás Retrô de Ouro', preco: 1490, grupo: 'estilo', img: A + 'lilas-retro-ouro.webp', lenda: true },
      { id: 'av-flor-de-afro', nome: 'Flor de Afro', preco: 290, grupo: 'estilo', img: A + 'flor-de-afro.webp' },
      { id: 'av-flor-de-afro-ouro', nome: 'Flor de Afro de Ouro', preco: 2120, grupo: 'estilo', img: A + 'flor-de-afro-ouro.webp', lenda: true },
      { id: 'av-gorro-rubi', nome: 'Gorro Rubi', preco: 320, grupo: 'estilo', img: A + 'gorro-rubi.webp' },
      { id: 'av-gorro-rubi-ouro', nome: 'Gorro Rubi de Ouro', preco: 1740, grupo: 'estilo', img: A + 'gorro-rubi-ouro.webp', lenda: true },
      { id: 'av-chiclete', nome: 'Chiclete', preco: 340, grupo: 'estilo', img: A + 'chiclete.webp' },
      { id: 'av-chiclete-ouro', nome: 'Chiclete de Ouro', preco: 1710, grupo: 'estilo', img: A + 'chiclete-ouro.webp', lenda: true },
      { id: 'av-panda-boss', nome: 'Panda Boss', preco: 370, grupo: 'estilo', img: A + 'panda-boss.webp' },
      { id: 'av-panda-boss-ouro', nome: 'Panda Boss de Ouro', preco: 2230, grupo: 'estilo', img: A + 'panda-boss-ouro.webp', lenda: true },
      { id: 'av-bandido-roxo', nome: 'Dr. Mistério', preco: 240, grupo: 'estilo', img: A + 'bandido-roxo.webp' },
      { id: 'av-bandido-roxo-ouro', nome: 'Dr. Mistério de Ouro', preco: 1650, grupo: 'estilo', img: A + 'bandido-roxo-ouro.webp', lenda: true },
      { id: 'av-topete-pink', nome: 'Topete Pink', preco: 180, grupo: 'estilo', img: A + 'topete-pink.webp' },
      { id: 'av-topete-pink-ouro', nome: 'Topete Pink de Ouro', preco: 1470, grupo: 'estilo', img: A + 'topete-pink-ouro.webp', lenda: true },
      { id: 'av-dread-glacial', nome: 'Dread Glacial', preco: 380, grupo: 'estilo', img: A + 'dread-glacial.webp' },
      { id: 'av-dread-glacial-ouro', nome: 'Dread Glacial de Ouro', preco: 1440, grupo: 'estilo', img: A + 'dread-glacial-ouro.webp', lenda: true },
      { id: 'av-emoji-raiz', nome: 'Emoji Raiz', preco: 120, grupo: 'estilo', img: A + 'emoji-raiz.webp' },
      { id: 'av-emoji-raiz-ouro', nome: 'Emoji Raiz de Ouro', preco: 1140, grupo: 'estilo', img: A + 'emoji-raiz-ouro.webp', lenda: true },
      { id: 'av-estrela-pop', nome: 'Estrela Pop', preco: 160, grupo: 'estilo', img: A + 'estrela-pop.webp' },
      { id: 'av-estrela-pop-ouro', nome: 'Estrela Pop de Ouro', preco: 1930, grupo: 'estilo', img: A + 'estrela-pop-ouro.webp', lenda: true },
      { id: 'av-mimico-neon', nome: 'Mímico Neon', preco: 310, grupo: 'estilo', img: A + 'mimico-neon.webp' },
      { id: 'av-mimico-neon-ouro', nome: 'Mímico Neon de Ouro', preco: 1680, grupo: 'estilo', img: A + 'mimico-neon-ouro.webp', lenda: true },
      { id: 'av-ninja-do-fone', nome: 'Ninja do Fone', preco: 370, grupo: 'estilo', img: A + 'ninja-do-fone.webp' },
      { id: 'av-ninja-do-fone-ouro', nome: 'Ninja do Fone de Ouro', preco: 1760, grupo: 'estilo', img: A + 'ninja-do-fone-ouro.webp', lenda: true },
      { id: 'av-algodao-doce', nome: 'Algodão-Doce', preco: 270, grupo: 'estilo', img: A + 'algodao-doce.webp' },
      { id: 'av-algodao-doce-ouro', nome: 'Algodão-Doce de Ouro', preco: 1560, grupo: 'estilo', img: A + 'algodao-doce-ouro.webp', lenda: true },
      { id: 'av-sombra-urbana', nome: 'Sombra Urbana', preco: 180, grupo: 'estilo', img: A + 'sombra-urbana.webp' },
      { id: 'av-sombra-urbana-ouro', nome: 'Sombra Urbana de Ouro', preco: 1430, grupo: 'estilo', img: A + 'sombra-urbana-ouro.webp', lenda: true },
      { id: 'av-pantera-cristal', nome: 'Pantera Cristal', preco: 340, grupo: 'estilo', img: A + 'pantera-cristal.webp' },
      { id: 'av-pantera-cristal-ouro', nome: 'Pantera Cristal de Ouro', preco: 1720, grupo: 'estilo', img: A + 'pantera-cristal-ouro.webp', lenda: true },
      { id: 'av-dragaozinho', nome: 'Dragãozinho', preco: 260, grupo: 'estilo', img: A + 'dragaozinho.webp' },
      { id: 'av-dragaozinho-ouro', nome: 'Dragãozinho de Ouro', preco: 1750, grupo: 'estilo', img: A + 'dragaozinho-ouro.webp', lenda: true },
      { id: 'av-estrelinha-disco', nome: 'Estrelinha Disco', preco: 360, grupo: 'estilo', img: A + 'estrelinha-disco.webp' },
      { id: 'av-estrelinha-disco-ouro', nome: 'Estrelinha Disco de Ouro', preco: 2150, grupo: 'estilo', img: A + 'estrelinha-disco-ouro.webp', lenda: true },
      { id: 'av-esquiador-prisma', nome: 'Esquiador Prisma', preco: 270, grupo: 'estilo', img: A + 'esquiador-prisma.webp' },
      { id: 'av-esquiador-prisma-ouro', nome: 'Esquiador Prisma de Ouro', preco: 2130, grupo: 'estilo', img: A + 'esquiador-prisma-ouro.webp', lenda: true },
      { oculto: true, id: 'av-gamer', nome: 'Gamer Azul', preco: 180, av: { bg: 0, pele: 1, cabelo: 'espetado', cor: 0, roupa: 3, olhos: 'pontos', boca: 'aberto', extra: 'fone' } },
      { oculto: true, id: 'av-estrela', nome: 'Estrelinha', preco: 150, av: { bg: 1, pele: 0, cabelo: 'longo', cor: 4, roupa: 4, olhos: 'grandes', boca: 'sorriso', extra: 'estrela' } },
      { oculto: true, id: 'av-crespo', nome: 'Crespo Neon', preco: 200, av: { bg: 2, pele: 4, cabelo: 'cacheado', cor: 0, roupa: 0, olhos: 'feliz', boca: 'aberto', extra: 'oculos' } },
      { oculto: true, id: 'av-sol', nome: 'Raio de Sol', preco: 160, av: { bg: 3, pele: 2, cabelo: 'coque', cor: 2, roupa: 6, olhos: 'pontos', boca: 'sorriso', extra: '' } },
      { oculto: true, id: 'av-roxo', nome: 'Mago Roxo', preco: 240, av: { bg: 4, pele: 3, cabelo: 'curto', cor: 6, roupa: 5, olhos: 'grandes', boca: 'o', extra: 'oculos' } },
      { oculto: true, id: 'av-surf', nome: 'Surfista Ciano', preco: 170, av: { bg: 5, pele: 1, cabelo: 'longo', cor: 3, roupa: 1, olhos: 'feliz', boca: 'sorriso', extra: 'bone' } },
      { oculto: true, id: 'av-rubi', nome: 'Rubi', preco: 220, av: { bg: 6, pele: 5, cabelo: 'cacheado', cor: 5, roupa: 7, olhos: 'grandes', boca: 'aberto', extra: 'estrela' } },
      { oculto: true, id: 'av-limao', nome: 'Hacker Limão', preco: 260, av: { bg: 7, pele: 2, cabelo: 'raspado', cor: 1, roupa: 2, olhos: 'pontos', boca: 'sorriso', extra: 'fone' } },
      { oculto: true, id: 'av-gelo', nome: 'Gelo Azul', preco: 200, av: { bg: 5, pele: 0, cabelo: 'espetado', cor: 9, roupa: 4, olhos: 'grandes', boca: 'aberto', extra: 'oculos' } },
      { oculto: true, id: 'av-cereja', nome: 'Cereja', preco: 190, av: { bg: 1, pele: 3, cabelo: 'coque', cor: 7, roupa: 0, olhos: 'feliz', boca: 'sorriso', extra: 'bone' } },
    
    ],
    /* estilo: classe hcpb-<estilo> em curso/parabens.css; fundo: cores da prévia na loja */
    parabens: [
      { id: 'pb-neon', nome: 'Neon Elétrico', preco: 350, estilo: 'neon', fundo: ['#1e1b4b', '#0f172a'], frase: 'Letras de neon que piscam como um letreiro.' },
      { id: 'pb-ouro', nome: 'Ouro Real', preco: 500, estilo: 'ouro', fundo: ['#7c2d12', '#431407'], frase: 'Ouro maciço com brilho correndo pelas letras.' },
      { id: 'pb-arco', nome: 'Arco-íris', preco: 300, estilo: 'arco', fundo: ['#2e1065', '#0c4a6e'], frase: 'Cada letra de uma cor, em onda.' },
      { id: 'pb-fogo', nome: 'Em Chamas', preco: 450, estilo: 'fogo', fundo: ['#450a0a', '#1c1917'], frase: 'A palavra pega fogo de tanta pontuação.' },
      { id: 'pb-glitch', nome: 'Glitch Hacker', preco: 400, estilo: 'glitch', fundo: ['#022c22', '#020617'], frase: 'Treme e se divide como uma tela invadida.' },
      { id: 'pb-chiclete', nome: 'Chiclete 3D', preco: 250, estilo: 'chiclete', fundo: ['#831843', '#3b0764'], frase: 'Letras gordinhas que pulam uma por uma.' },
      { id: 'pb-contorno', nome: 'Contorno', preco: 200, estilo: 'contorno', fundo: ['#0f172a', '#1e293b'], frase: 'Só o contorno, que se enche de luz.' },
    ],
    /* poderes dos jogos para celular: comprados em QUANTIDADE (cada compra = 1 unidade; usar gasta 1).
       jogo: código do jogo onde funcionam; img: a peça 3D que ilustra; ico: o desenho do botão no jogo */
    poderes: [
      { id: 'pw-martelo', nome: 'Caneta Laser', preco: 30, qtd: true, jogo: 'JC-01', cores: ['#c4b5fd', '#6d28d9'], ico: 'martelo', img: 'assets/jogos/combo/poderes/caneta.webp',
        frase: 'Apaga a peça que você escolher, sem gastar jogada. Se for um especial, ele dispara.' },
      { id: 'pw-embaralhar', nome: 'Desfragmentador', preco: 20, qtd: true, jogo: 'JC-01', cores: ['#7dd3fc', '#1d4ed8'], ico: 'embaralhar', img: 'assets/jogos/combo/poderes/hd.webp',
        frase: 'O HD gira e reorganiza todas as peças do tabuleiro. Desfragmentar é como o computador arruma os pedaços de arquivo espalhados no disco.' },
      { id: 'pw-pulso', nome: 'Pulso Elétrico', preco: 45, qtd: true, jogo: 'JC-01', cores: ['#fde68a', '#d97706'], ico: 'pulso', img: 'assets/jogos/combo/poderes/raio.webp',
        frase: 'Toque numa peça: ela solta uma descarga em cruz e limpa a linha e a coluna inteiras.' },
    ],
  };
  /* --------------------------------------------------------------- */

  const SLOTS = { personagens: 'personagem', avatares: 'avatar', parabens: 'parabens', poderes: null };
  /* HABILIDADES NO OVERCLOCK MATCH (jogo JC-01, curso/jogos/combo.js): cada personagem tem uma.
     Aparecem na vitrine da loja ("No Overclock Match") e no banner do personagem no topo da fase.
     tipo: pecas (mexe no tabuleiro), pontos (multiplica a pontuação), jogadas ou saldo (rende moedas HC).
     pecas: os tipos de peça que enchem a barra (0 Cartão, 1 Cursor, 2 Chip, 3 Pendrive, 4 Disquete);
     carga: quantas dessas peças o aluno estoura para a habilidade ficar pronta (raro 16, épico 20, lendário 30).
     Os outros números (n, x, moedas…) são os que o jogo usa no efeito. */
  const HABILIDADES_MATCH = {
    /* raros */
    'p-diretor': { nome: 'Rebobinar', tipo: 'jogadas', ico: 'rewind', pecas: [1, 4], carga: 16, jogadas: 3,
      desc: 'Volta a fita: devolve 3 jogadas para você continuar a fase.' },
    'p-bia': { nome: 'Sinal Wi-Fi', tipo: 'pecas', ico: 'wifi', pecas: [2, 3], carga: 16, linhas: 1,
      desc: 'As ondas de Wi-Fi acham a linha com mais peças do objetivo e estouram ela inteira.' },
    'p-bia-amor': { nome: 'Chuva de Corações', tipo: 'pecas', ico: 'heart', pecas: [0, 3], carga: 16, n: 3,
      desc: 'Corações caem no tabuleiro e 3 peças viram Varreduras, prontas para limpar linhas e colunas.' },
    /* épicos */
    'p-duda': { nome: 'Grito de Gol', tipo: 'pontos', ico: 'megafone', pecas: [0, 1], carga: 20, jogadas: 3, x: 2,
      desc: 'A torcida explode: as próximas 3 jogadas valem o dobro de pontos.' },
    'p-davi': { nome: 'Antivírus', tipo: 'pecas', ico: 'bug', pecas: [2, 4], carga: 20,
      desc: 'O antivírus varre o tabuleiro e apaga todas as peças de um tipo (o que falta no objetivo ou o que mais aparece).' },
    'p-leo': { nome: 'Cascata Turbo', tipo: 'pontos', ico: 'rocket', pecas: [1, 3], carga: 20, jogadas: 3, x: 3,
      desc: 'Nas próximas 3 jogadas, cada combinação em cascata (as que caem sozinhas) vale o triplo de pontos.' },
    'p-lia': { nome: 'Copiar e Colar', tipo: 'pecas', ico: 'copy', pecas: [1, 2], carga: 20, n: 7,
      desc: 'Copia a peça que mais aparece e cola em 7 lugares do tabuleiro, criando combinações em sequência.' },
    'p-kai': { nome: 'Batida das Moedas', tipo: 'saldo', ico: 'music', pecas: [0, 4], carga: 20, n: 8, moedas: 0.5,
      desc: 'O grave do fone estoura 8 peças e cada peça estourada rende 0,50 moeda HC no seu saldo.' },
    /* lendários */
    'p-theo': { nome: 'Disco Voador', tipo: 'pecas', ico: 'ufo', pecas: [0, 1, 2], carga: 30, n: 12,
      desc: 'Um disco voador sobrevoa o tabuleiro e sequestra 12 peças, de preferência as que faltam para o objetivo da fase.' },
    'p-glitch': { nome: 'Canhão de Plasma', tipo: 'pecas', ico: 'target', pecas: [2, 3, 4], carga: 30, tiros: 3, area: 3,
      desc: 'A armadura atira 3 rajadas no tabuleiro: cada uma explode um quadrado de 3×3 peças.' },
    'p-nova': { nome: 'Pixel Arco-íris', tipo: 'pecas', ico: 'wand', pecas: [0, 1, 3], carga: 30, tipos: 2,
      desc: 'Hackeia as cores: 2 tipos de peça viram um só e todas essas peças estouram de uma vez.' },
    'p-kai-lenda': { nome: 'Chuva de Blocos', tipo: 'pontos', ico: 'blocks', pecas: [0, 2, 4], carga: 30, linhas: 2, x: 3,
      desc: 'Blocos gigantes caem e esmagam as 2 linhas de baixo; a jogada seguinte vale o triplo de pontos.' },
    'p-mel': { nome: 'Jackpot', tipo: 'saldo', ico: 'coins', pecas: [1, 3, 4], carga: 30, n: 10, moedas: 1, x: 2,
      desc: 'Gira a roleta: estoura 10 peças, cada uma rende 1 moeda HC e a jogada seguinte vale o dobro de pontos.' },
    /* exclusiva do Renan Cyber (lendário hacker): a mais forte do jogo, carrega mais devagar */
    'p-renan': { nome: 'Invasão Root', tipo: 'pecas', ico: 'code', pecas: [1, 2, 4], carga: 36, especiais: 5,
      desc: 'Chuva de código no tabuleiro: o Renan ganha acesso root, acerta todos os vírus e blocos de uma vez, cria 5 peças especiais e detona tudo em cadeia.' },
  };
  CATALOGO.personagens.forEach((p) => { if (HABILIDADES_MATCH[p.id]) p.match = HABILIDADES_MATCH[p.id]; });

  const ALL = Object.entries(CATALOGO).flatMap(([cat, list]) => list.map((it) => ({ ...it, cat, slot: SLOTS[cat] })));
  const find = (id) => ALL.find((it) => it.id === id) || null;

  /* ---------- avatares desenhados (SVG) ---------- */
  const BG = [['#60a5fa', '#2563eb'], ['#f9a8d4', '#db2777'], ['#6ee7b7', '#059669'], ['#fcd34d', '#f97316'], ['#c4b5fd', '#7c3aed'], ['#67e8f9', '#0891b2'], ['#fda4af', '#e11d48'], ['#d9f99d', '#16a34a']];
  const PELE = ['#ffe0c2', '#f5c08a', '#e0a370', '#c68642', '#8d5524', '#5c3a21'];
  const CABELO = ['#1f1300', '#3b2314', '#7a4520', '#c2701f', '#f2c14e', '#e0475f', '#8b5cf6', '#2563eb', '#10b981', '#eef2ff'];
  const ROUPA = ['#2563eb', '#f97316', '#e11d48', '#10b981', '#7c3aed', '#facc15', '#0ea5e9', '#ec4899'];
  const shade = (h, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * (1 + k))))).map((v) => v.toString(16).padStart(2, '0')).join('');
  const HAIR = {
    curto: { f: 'M28 47C26 27 38 18 51 18c14 0 24 9 21 29-2-8-6-13-12-15-6 4-18 5-27 3-3 3-4 7-5 12Z' },
    longo: { b: 'M27 45C25 22 39 14 50 14c12 0 26 7 24 31l3 34c-6 2-11-2-13-8H36c-2 6-7 10-13 8Z', f: 'M28 45c0-18 12-26 23-26s22 8 21 26c-6-8-14-14-22-15-6 4-14 8-22 15Z' },
    cacheado: { circ: [[30, 36, 10], [38, 25, 11], [50, 21, 12], [62, 25, 11], [70, 36, 10], [26, 49, 8], [74, 49, 8], [29, 60, 7], [71, 60, 7]], f: 'M30 42c4-9 12-13 20-13s16 4 20 13c-6-4-13-5-20-5s-14 1-20 5Z' },
    espetado: { f: 'M27 46l3-22 7 6 4-14 7 10 6-12 4 12 8-8v12l8-4-2 20c-6-8-14-12-22-12s-17 4-23 12Z' },
    coque: { circ: [[33, 21, 8], [67, 21, 8]], f: 'M28 46C26 27 38 19 51 19c14 0 24 9 21 27-4-9-12-15-22-15s-18 6-22 15Z' },
    raspado: { f: 'M29 41c1-14 11-20 21-20s20 6 21 20c-7-6-35-6-42 0Z' },
  };
  function avatarSVG(it) {
    if (!it) return '';
    if (it.img) return `<img class="hc-av-fig" src="${it.img}" alt="" draggable="false" loading="lazy" decoding="async">`;
    const a = it.av || {};
    const [b1, b2] = BG[(a.bg || 0) % BG.length], sk = PELE[a.pele || 0], hc = CABELO[a.cor || 0], sh = ROUPA[(a.roupa || 0) % ROUPA.length];
    const H = HAIR[a.cabelo] || HAIR.curto, g = `ljav-${it.id}`;
    const eyes = a.olhos === 'feliz'
      ? `<path d="M38 49q4-5 8 0M54 49q4-5 8 0" fill="none" stroke="#1e1b2e" stroke-width="2.6" stroke-linecap="round"/>`
      : a.olhos === 'grandes'
        ? `<ellipse cx="42" cy="48" rx="4.6" ry="5.4" fill="#fff"/><ellipse cx="58" cy="48" rx="4.6" ry="5.4" fill="#fff"/><circle cx="42.6" cy="49" r="3" fill="#1e1b2e"/><circle cx="58.6" cy="49" r="3" fill="#1e1b2e"/><circle cx="43.6" cy="47.6" r="1" fill="#fff"/><circle cx="59.6" cy="47.6" r="1" fill="#fff"/>`
        : `<circle cx="42" cy="48" r="3.2" fill="#1e1b2e"/><circle cx="58" cy="48" r="3.2" fill="#1e1b2e"/><circle cx="43" cy="47" r="1" fill="#fff"/><circle cx="59" cy="47" r="1" fill="#fff"/>`;
    const mouth = a.boca === 'aberto'
      ? `<path d="M42 57q8 10 16 0Z" fill="#7f1d1d"/><path d="M45 60.5q5 3.5 10 0" fill="#fb7185"/>`
      : a.boca === 'o' ? `<ellipse cx="50" cy="59" rx="3" ry="3.6" fill="#7f1d1d"/>`
        : `<path d="M43 57q7 7 14 0" fill="none" stroke="#7f1d1d" stroke-width="2.6" stroke-linecap="round"/>`;
    const extra = {
      oculos: `<g fill="rgba(255,255,255,.28)" stroke="#111827" stroke-width="2.2"><rect x="34" y="42" width="14" height="11" rx="4"/><rect x="52" y="42" width="14" height="11" rx="4"/></g><path d="M48 46h4" stroke="#111827" stroke-width="2.2"/>`,
      fone: `<path d="M26 50c0-20 10-31 24-31s24 11 24 31" fill="none" stroke="#111827" stroke-width="4" stroke-linecap="round"/><rect x="22" y="44" width="9" height="15" rx="4" fill="${sh}" stroke="#111827" stroke-width="2"/><rect x="69" y="44" width="9" height="15" rx="4" fill="${sh}" stroke="#111827" stroke-width="2"/>`,
      bone: `<path d="M28 38c1-13 11-20 22-20s21 7 22 20Z" fill="${sh}"/><path d="M50 37h30c1 3-2 5-6 5H50Z" fill="${shade(sh, -.25)}"/><circle cx="50" cy="19" r="2.4" fill="${shade(sh, -.25)}"/>`,
      estrela: `<path d="M66 58l1.6 3.4 3.7.4-2.8 2.5.8 3.7-3.3-1.9-3.3 1.9.8-3.7-2.8-2.5 3.7-.4Z" fill="#facc15" stroke="#fff" stroke-width=".8"/>`,
    }[a.extra] || '';
    return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${b1}"/><stop offset="1" stop-color="${b2}"/></linearGradient></defs>
      <rect width="100" height="100" fill="url(#${g})"/><circle cx="80" cy="18" r="28" fill="#fff" opacity=".16"/><circle cx="14" cy="90" r="20" fill="#fff" opacity=".1"/>
      ${H.b ? `<path d="${H.b}" fill="${hc}"/>` : ''}${(H.circ || []).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${hc}"/>`).join('')}
      <path d="M15 101c2-20 16-29 35-29s33 9 35 29Z" fill="${sh}"/><path d="M40 73q10 9 20 0" fill="none" stroke="${shade(sh, -.3)}" stroke-width="3"/>
      <path d="M43 64h14v8q-7 5-14 0Z" fill="${shade(sk, -.14)}"/>
      <circle cx="29" cy="50" r="5" fill="${shade(sk, -.06)}"/><circle cx="71" cy="50" r="5" fill="${shade(sk, -.06)}"/>
      <ellipse cx="50" cy="47" rx="21" ry="23" fill="${sk}"/>
      ${H.f ? `<path d="${H.f}" fill="${hc}"/>` : ''}
      <path d="M37 41.5q5-3 9 0M54 41.5q5-3 9 0" fill="none" stroke="${shade(hc === '#eef2ff' ? '#94a3b8' : hc, -.1)}" stroke-width="2.2" stroke-linecap="round"/>
      ${eyes}<circle cx="36" cy="56" r="4" fill="#fb7185" opacity=".3"/><circle cx="64" cy="56" r="4" fill="#fb7185" opacity=".3"/>${mouth}${extra}</svg>`;
  }

  /* ---------- inventário salvo ---------- */
  const ID = 'loja-itens';
  const uid = () => auth?.user?.id || 'anon';
  const key = () => `hc:info:${uid()}:${ID}`;
  const read = () => { try { return JSON.parse(localStorage.getItem(key()) || 'null'); } catch { return null; } };
  const write = (d) => { try { localStorage.setItem(key(), JSON.stringify(d)); } catch {} };
  // qtd/uso: totais que só crescem de cada poder comprado em quantidade (quantos tem = qtd − uso)
  const cur = () => { const d = read() || {}; return { itens: d.itens || [], eq: { personagem: null, avatar: null, parabens: null, ...(d.eq || {}) }, eqAt: d.eqAt || 0, savedAt: d.savedAt || 0, qtd: d.qtd || {}, uso: d.uso || {}, vidas: d.vidas || null, marcas: d.marcas || [] }; };
  const online = () => auth?.user && typeof sb !== 'undefined' && sb;
  let timer = 0;
  const push = () => {
    clearTimeout(timer); timer = 0;
    const d = read(); if (!d || !online()) return;
    // o banco soma os itens comprados com os que já estavam na conta (script 21) e devolve a lista certa
    sb.from('informatica_progresso').upsert({ user_id: auth.user.id, licao: ID, dados: d, updated_at: new Date().toISOString() }).select('dados').maybeSingle()
      .then(({ data, error }) => { if (error) console.info('Loja de itens salva só neste aparelho:', error.message); else if (data?.dados) merge(data.dados); });
  };
  const save = (d) => { d.savedAt = Date.now(); write(d); if (!timer) timer = setTimeout(push, 1200); listeners.forEach((f) => f()); };
  const listeners = new Set();

  const owns = (id) => cur().itens.includes(id);
  /* compra: confere o saldo, gasta as moedas (HC_cash.spend) e guarda o item */
  /* quantos poderes daquele tipo o aluno tem */
  const quantos = (id) => { const d = cur(); return Math.max(0, (d.qtd[id] || 0) - (d.uso[id] || 0)); };
  /* usa um (no jogo); devolve false se não tiver */
  function usar(id) {
    if (quantos(id) < 1) return false;
    const d = cur(); d.uso = { ...d.uso, [id]: (d.uso[id] || 0) + 1 }; save(d);
    return true;
  }
  /* pacote: várias unidades de poderes de uma vez, por um preço com desconto. itens = { id: quantidade } */
  function buyPack(itens, preco, motivo = 'pacote') {
    const saldo = window.HC_cash?.get().saldo || 0;
    if (saldo < preco || !window.HC_cash.spend(preco, `loja:${motivo}`)) return { ok: false, motivo: 'saldo', falta: Math.round((preco - saldo) * 100) / 100 };
    const d = cur(), q = { ...d.qtd };
    for (const [id, n] of Object.entries(itens)) q[id] = (q[id] || 0) + n;
    d.qtd = q; save(d);
    return { ok: true };
  }

  /* ---------- vidas dos jogos para celular ----------
     5 vidas; cada uma que falta volta sozinha em 30 min. Compradas podem passar de 5 (aí não recarrega).
     Guardado como { n, t, at }: n = vidas em t (hora em que a contagem da próxima começou); at = última mudança */
  const VMAX = 5, VREC = 30 * 60 * 1000;
  function vidasAgora() {
    const v = cur().vidas, now = Date.now();
    if (!v) return { n: VMAX, max: VMAX, falta: 0, rec: VREC };
    let n = v.n, t = v.t;
    if (n < VMAX) { const k = Math.floor((now - t) / VREC); if (k > 0) { n = Math.min(VMAX, n + k); t += k * VREC; } }
    return { n, max: VMAX, falta: n >= VMAX ? 0 : Math.max(0, t + VREC - now), rec: VREC, t };
  }
  function setVidas(n) {
    const a = vidasAgora(), now = Date.now();
    // estava cheio e agora falta: a contagem da próxima começa agora; senão continua de onde estava
    const t = a.n >= VMAX || n >= VMAX ? now : a.t;
    const d = cur(); d.vidas = { n: Math.max(0, n), t, at: now }; save(d);
    return vidasAgora();
  }
  const perdeVida = () => { const a = vidasAgora(); if (a.n < 1) return false; setVidas(a.n - 1); return true; };
  const devolveVida = () => setVidas(vidasAgora().n + 1);
  function buyVidas(k, preco) {
    const saldo = window.HC_cash?.get().saldo || 0;
    if (saldo < preco || !window.HC_cash.spend(preco, `loja:vidas-${k}`)) return { ok: false, motivo: 'saldo', falta: Math.round((preco - saldo) * 100) / 100 };
    return { ok: true, vidas: setVidas(vidasAgora().n + k) };
  }

  /* marcas: coisas que só valem uma vez por aluno (ex.: curiosidade do jogo lida e paga). Devolve true se é nova */
  const temMarca = (k) => cur().marcas.includes(k);
  function marca(k) { if (temMarca(k)) return false; const d = cur(); d.marcas = [...d.marcas, k]; save(d); return true; }

  function buy(id) {
    const it = find(id); if (!it) return { ok: false, motivo: 'item' };
    if (it.qtd) { // poder em quantidade: cada compra soma 1
      const saldo = window.HC_cash?.get().saldo || 0;
      if (saldo < it.preco || !window.HC_cash.spend(it.preco, `loja:${id}`)) return { ok: false, motivo: 'saldo', falta: Math.round((it.preco - saldo) * 100) / 100 };
      const d = cur(); d.qtd = { ...d.qtd, [id]: (d.qtd[id] || 0) + 1 }; save(d);
      return { ok: true, tem: quantos(id) };
    }
    if (owns(id)) return { ok: true, ja: true };
    const saldo = window.HC_cash?.get().saldo || 0;
    if (saldo < it.preco) return { ok: false, motivo: 'saldo', falta: Math.round((it.preco - saldo) * 100) / 100 };
    if (!window.HC_cash.spend(it.preco, `loja:${id}`)) return { ok: false, motivo: 'saldo', falta: it.preco - saldo };
    const d = cur(); d.itens = [...d.itens, id]; save(d);
    return { ok: true };
  }
  /* equipa (ou, com id null, volta para o padrão daquele espaço) */
  function equip(slot, id) {
    if (id && (!owns(id) || find(id)?.slot !== slot)) return false;
    const d = cur(); d.eq[slot] = id || null; d.eqAt = Date.now(); save(d);
    return true;
  }
  const equipped = (slot) => { const id = cur().eq[slot]; return id && owns(id) ? find(id) : null; };

  /* junta com o que está na conta: os itens comprados somam (nenhum aparelho perde compra) e o equipado é o mais recente */
  function merge(remote) {
    if (!remote || !Array.isArray(remote.itens)) return false;
    const local = cur();
    const itens = [...new Set([...local.itens, ...remote.itens])];
    const useRemoteEq = (remote.eqAt || 0) > local.eqAt;
    // poderes em quantidade: fica o maior de cada total (comprados e usados), então nenhum aparelho perde nada
    const maxi = (a = {}, b = {}) => { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = Math.max(o[k] || 0, +v || 0); return o; };
    const qtd = maxi(local.qtd, remote.qtd), uso = maxi(local.uso, remote.uso);
    // vidas: fica a mudança mais recente (de qualquer aparelho)
    const vidas = (remote.vidas?.at || 0) > (local.vidas?.at || 0) ? remote.vidas : local.vidas;
    const marcas = [...new Set([...local.marcas, ...(remote.marcas || [])])];
    const d = { itens, eq: useRemoteEq ? { ...local.eq, ...remote.eq } : local.eq, eqAt: Math.max(local.eqAt, remote.eqAt || 0), savedAt: Math.max(local.savedAt, remote.savedAt || 0), qtd, uso, vidas, marcas };
    const mudouQ = JSON.stringify([qtd, uso, vidas]) !== JSON.stringify([local.qtd, local.uso, local.vidas]) || marcas.length !== local.marcas.length;
    const changed = itens.length !== local.itens.length || useRemoteEq || mudouQ;
    write(d);
    const maisQ = Object.keys(qtd).some((k) => qtd[k] > (remote.qtd?.[k] || 0)) || Object.keys(uso).some((k) => uso[k] > (remote.uso?.[k] || 0)) || (local.vidas?.at || 0) > (remote.vidas?.at || 0) || marcas.length > (remote.marcas || []).length;
    if (online() && (itens.length > remote.itens.length || local.eqAt > (remote.eqAt || 0) || maisQ)) push();
    if (changed) listeners.forEach((f) => f());
    return changed;
  }
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && timer) push(); });
  addEventListener('pagehide', () => { if (timer) push(); });

  /* ---------- o que as outras telas usam ---------- */
  /* foto do aluno dentro da Plataforma de Informática: o avatar equipado ou, sem ele, a foto do perfil */
  function avatar(p, cls = '') {
    const it = equipped('avatar');
    if (it) return `<span class="avatar hc-av-loja${it.img ? ' fig' : ''} ${cls}" aria-hidden="true">${avatarSVG(it)}</span>`;
    return typeof userAvatar === 'function' ? userAvatar(p, cls) : '';
  }
  /* classes do "Parabéns!" da tela final ('' = estilo padrão) */
  const parabensClass = () => { const it = equipped('parabens'); return it ? `hcpb hcpb-${it.estilo}` : ''; };
  /* personagem com o poder (para o motor das lições): o equipado ou, com id, o escolhido na tela de escolha da lição */
  const power = (id) => {
    const it = id ? (owns(id) ? find(id) : null) : equipped('personagem'); if (!it || it.slot !== 'personagem') return null;
    const pd = PODERES[it.poder]; if (!pd) return null;
    return { item: it, poder: { id: it.poder, ...pd, dur: it.dur || 0, recarga: it.recarga || 60 } };
  };

  /* estilos do "Parabéns!" (usados na loja e na tela final das lições) */
  if (!document.querySelector('link[data-hc-parabens]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = `curso/parabens.css?v=${window.HC_V || ''}`; l.dataset.hcParabens = '';
    document.head.append(l);
  }
  /* o avatar da loja tem o mesmo formato da foto (classe .avatar); o desenho ocupa tudo */
  if (!document.getElementById('hc-av-loja-css')) {
    const s = document.createElement('style'); s.id = 'hc-av-loja-css';
    // avatar em imagem (fig): só a figurinha recortada, sem círculo nem fundo
    s.textContent = '.avatar.hc-av-loja{overflow:hidden;background:#e2e8f0;padding:0}.avatar.hc-av-loja>svg,.avatar.hc-av-loja>img{display:block;width:100%;height:100%;object-fit:cover}'
      + '.avatar.hc-av-loja.fig{overflow:visible;background:none!important;box-shadow:none!important;border-color:transparent!important}.avatar.hc-av-loja.fig>img{object-fit:contain;filter:drop-shadow(0 2px 3px rgba(0,0,0,.25))}';
    document.head.append(s);
  }

  window.HC_loja = {
    ID, CATALOGO, PODERES, HABILIDADES_MATCH, ALL, find, owns, buy, buyPack, equip, quantos, usar, vidas: vidasAgora, perdeVida, devolveVida, buyVidas, marca, temMarca, equipped, merge, avatar, avatarSVG, parabensClass, power,
    get: cur, onChange: (f) => { listeners.add(f); return () => listeners.delete(f); }, flush: () => { if (timer) push(); },
    send: () => { if (read()) push(); }, // manda o inventário deste aparelho para a conta (quando a conta ainda não tem)
  };
})();
