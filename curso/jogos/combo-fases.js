/* =========================================================
   JC-01 "Overclock Match" — as fases
   mapa: uma linha por fileira do tabuleiro
     .  casa comum          #  buraco (não existe)
     v  vírus (1 camada)    V  vírus (2 camadas)
     b  bloco corrompido    B  bloco corrompido duplo
     f  arquivo para baixar já no começo
     w  worm (desde a fase 26): ocupa a casa como um bloco e se copia se a jogada não destruir nenhum
   obj: o que precisa fazer para vencer
     pontos: N (na escala de 13.000)  · coletar: { peça: quantidade }
     esp: { listras, sobrecarga, nuvem } (especiais a criar)
     virus: true (limpar todos) · blocos: true (quebrar todos) · arquivos: N (baixar N arquivos)
     worms: true (eliminar todos os worms; desde a fase 26)
   Regra: um tipo de objetivo novo só entra nas fases novas criadas junto com ele (as antigas não mudam).
   mov: jogadas · cores: quantos tipos de peça (5 ou 6)
   teto: pontos brutos que valem 13.000 (calibrado com o robô de teste)
   Peças: 0 cartão de memória · 1 cursor · 2 chip · 3 pendrive · 4 disquete · 5 monitor
   Para criar mais fases, é só acrescentar objetos no fim da lista.
   ========================================================= */
(function (root) {
  const P8 = ['........', '........', '........', '........', '........', '........', '........', '........'];
  const ZONAS = [
    { nome: 'Placa-mãe', cor: '34, 197, 94' },
    { nome: 'Memória RAM', cor: '59, 130, 246' },
    { nome: 'Rede Wi-Fi', cor: '168, 85, 247' },
    { nome: 'Nuvem', cor: '14, 165, 233' },
    { nome: 'Servidor Central', cor: '244, 63, 94' },
    { nome: 'Firewall', cor: '249, 115, 22' },
  ];
  const FASES = [
    // ---------- Placa-mãe ----------
    { mov: 18, cores: 5, mapa: P8, obj: { pontos: 3000 }, dica: 'Arraste uma peça para o lado para juntar 3 iguais.' },
    { mov: 20, cores: 5, mapa: P8, obj: { coletar: { 0: 18, 1: 18 } }, dica: 'Junte cartões de memória e cursores até zerar o contador.' },
    { mov: 22, cores: 5, mapa: ['........', '........', '..vvvv..', '.vvvvvv.', '.vvvvvv.', '..vvvv..', '........', '........'], obj: { virus: true }, dica: 'Combine peças em cima dos vírus turquesa para limpar o sistema.' },
    { mov: 20, cores: 5, mapa: P8, obj: { esp: { listras: 3 } }, dica: 'Junte 4 iguais em fila para criar uma Varredura, que limpa a linha ou a coluna inteira.' },
    { mov: 24, cores: 5, mapa: ['........', '........', '........', '..bbbb..', '..bbbb..', '........', '........', '........'], obj: { blocos: true }, dica: 'Os blocos corrompidos quebram quando você combina peças do lado deles.' },
    // ---------- Memória RAM ----------
    { mov: 26, cores: 5, mapa: ['#..f...#', '........', '........', '........', '........', '........', '........', '#......#'], obj: { arquivos: 2 }, arqTela: 2, dica: 'Leve os arquivos até embaixo do tabuleiro para baixá-los.' },
    { mov: 22, cores: 5, mapa: P8, obj: { esp: { sobrecarga: 3 } }, dica: 'Junte peças em formato de L ou T para criar uma Sobrecarga, que explode em volta.' },
    { mov: 38, cores: 5, mapa: ['vvvvvvvv', 'v......v', 'v.VVVV.v', 'v.V..V.v', 'v.V..V.v', 'v.VVVV.v', 'v......v', 'vvvvvvvv'], obj: { virus: true }, dica: 'Os vírus escuros têm duas camadas: limpe duas vezes.' },
    { mov: 20, cores: 5, mapa: ['###..###', '##....##', '#......#', '........', '........', '#......#', '##....##', '###..###'], obj: { pontos: 4000 }, dica: 'Faça combinações em cadeia para multiplicar os pontos.' },
    { mov: 28, cores: 5, mapa: ['..f..f..', '........', '........', 'b.b..b.b', '........', '........', '........', '........'], obj: { arquivos: 3, blocos: true }, dica: 'Quebre os blocos para abrir caminho aos arquivos.' },
    // ---------- Rede Wi-Fi ----------
    { mov: 40, cores: 5, mapa: ['vvv##vvv', 'vvv##vvv', 'vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv', 'vvv##vvv', 'vvv##vvv'], obj: { virus: true }, dica: 'Use Varreduras para limpar muitos vírus de uma vez.' },
    { mov: 28, cores: 5, mapa: ['........', '.BBBBBB.', '.B....B.', '.B....B.', '.B....B.', '.B....B.', '.BBBBBB.', '........'], obj: { blocos: true }, dica: 'Os blocos duplos precisam de dois golpes.' },
    { mov: 25, cores: 5, mapa: P8, obj: { esp: { nuvem: 1, sobrecarga: 2 } }, dica: 'Junte 5 iguais em fila para criar a Nuvem: troque-a com uma peça e todas daquele tipo somem.' },
    { mov: 40, cores: 5, mapa: ['.f.##.f.', '...##...', '........', '........', '........', '........', '...##...', '...##...'], obj: { arquivos: 3 }, dica: 'Os arquivos só saem pela parte de baixo de cada coluna.' },
    { mov: 33, cores: 5, mapa: ['........', '........', '..b..b..', '........', 'VVVVVVVV', 'VVVVVVVV', 'vvvvvvvv', 'vvvvvvvv'], obj: { virus: true, blocos: true }, dica: 'Combine Varredura com Sobrecarga para uma limpeza gigante.' },
    // ---------- Nuvem ----------
    { mov: 25, cores: 6, mapa: P8, obj: { pontos: 4000 }, dica: 'Agora são 6 tipos de peça: procure as combinações com calma.' },
    { mov: 28, cores: 6, mapa: P8, obj: { coletar: { 0: 25, 4: 25 } }, dica: 'Uma Nuvem trocada com um cartão de memória leva todos os cartões do tabuleiro.' },
    { mov: 40, cores: 6, mapa: ['vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv'], obj: { virus: true }, dica: 'Comece pelos cantos: são os lugares mais difíceis.' },
    { mov: 36, cores: 6, mapa: ['...f....', '..B..B..', '........', 'B..BB..B', '........', '..B..B..', '........', '........'], obj: { blocos: true, arquivos: 2 }, dica: 'Abra caminho para os arquivos descerem.' },
    { mov: 46, cores: 5, mapa: ['..f..f..', '........', '........', '..VVVV..', '.VVVVVV.', '.VVVVVV.', 'VVVVVVVV', 'VVVVVVVV'], obj: { virus: true, arquivos: 2 }, dica: 'Os arquivos ajudam: abra espaço embaixo e eles descem sozinhos.' },
    // ---------- Servidor Central ----------
    { mov: 30, cores: 6, mapa: P8, obj: { esp: { listras: 4, sobrecarga: 2 } }, dica: 'Planeje: olhe o tabuleiro antes de mexer.' },
    { mov: 30, cores: 6, mapa: ['........', 'BBBBBBBB', '........', 'BB....BB', 'BB....BB', '........', '........', '........'], obj: { blocos: true }, dica: 'As Varreduras atravessam os blocos e quebram todos na linha.' },
    { mov: 56, cores: 6, mapa: ['vvvvvvvv', 'VVVVVVVV', 'VV####VV', 'VV#..#VV', 'VV#..#VV', 'VV####VV', 'VVVVVVVV', 'vvvvvvvv'], obj: { virus: true }, dica: 'Duas Sobrecargas juntas explodem uma área enorme.' },
    { mov: 50, cores: 6, mapa: ['.f#..#f.', '........', '........', '#......#', '........', '........', '........', '..#..#..'], obj: { arquivos: 4 }, arqTela: 2, dica: 'Quatro arquivos: deixe as colunas livres.' },
    { mov: 54, cores: 6, mapa: ['f......f', '..BBBB..', '........', 'vv....vv', 'VVVbbVVV', 'VVVVVVVV', 'vvvvvvvv', 'vvvvvvvv'], obj: { virus: true, blocos: true, arquivos: 2 }, dica: 'A última fase da zona: o Servidor Central precisa de tudo o que você aprendeu.' },
    // ---------- Firewall (novo objetivo: worms) ----------
    { mov: 16, cores: 5, mapa: ['........', '.ww.....', '.w......', '........', '........', '......w.', '.....ww.', '........'], obj: { worms: true }, dica: 'Worms se copiam! Destrua pelo menos um pedaço a cada jogada, senão ele se espalha para uma casa vizinha.' },
    { mov: 23, cores: 5, mapa: ['w......w', '........', '........', 'vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv', '........', 'w......w'], obj: { worms: true, virus: true }, dica: 'Worms nos cantos e vírus no meio: não deixe os worms crescerem enquanto limpa.' },
    { mov: 26, cores: 6, mapa: ['........', '.BB..BB.', '........', '...ww...', '...ww...', '........', '.BB..BB.', '........'], obj: { worms: true, blocos: true }, dica: 'Uma Sobrecarga perto do worm quebra vários pedaços de uma vez.' },
    { mov: 24, cores: 5, mapa: ['.f....f.', '........', '........', 'w..ww..w', '........', '........', '........', '........'], obj: { worms: true, arquivos: 2 }, dica: 'Os worms travam a descida dos arquivos: abra caminho por eles.' },
    { mov: 46, cores: 6, mapa: ['ww....ww', 'w......w', '..VVVV..', '..VbbV..', '..VbbV..', '..VVVV..', 'w......w', 'ww....ww'], obj: { worms: true, virus: true, blocos: true }, dica: 'O ataque final ao Firewall: quatro ninhos de worms, vírus duplos e blocos no centro.' },
  ];
  // teto (pontos brutos que valem 13.000): a mediana de um robô que joga bem cada fase.
  // Um aluno que joga com calma fica perto de 3 estrelas; Superstar e Megastar pedem combos e especiais
  const TETO = [39900, 48800, 40400, 38800, 40400, 42200, 51500, 67700, 25800, 49900, 51700, 48800, 43700, 64200, 68100, 20500, 25500, 66000, 37300, 58000, 32400, 30800, 35200, 50500, 56800,
    24500, 49800, 26800, 50300, 47600]; // 26–30 (Firewall): 0,92 × mediana do robô (a mesma proporção das fases antigas)
  FASES.forEach((f, i) => { f.n = i + 1; f.zona = Math.floor(i / 5); f.teto = TETO[i] || 10000; });
  const api = { FASES, ZONAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HC_comboFases = api;
})(typeof window !== 'undefined' ? window : globalThis);
