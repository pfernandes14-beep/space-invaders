// =====================================================================
// VARIÁVEIS GLOBAIS E CONFIGURAÇÕES DE JOGO
// =====================================================================

// Variável para a imagem da nave do JOGADOR
let naveImg;
// Variável para a imagem da nave do INIMIGO
let inimigoImg;
// ⚡ NOVO: Variável para a imagem da EXPLOSÃO
let explosaoImg;
// ⭐️ CHEFÃO: Variável para a imagem do CHEFÃO
let bossImg;
let boss = null; // Objeto Chefão - inicializado como null

// Variáveis da nave do jogador
let nave;
let naveVelocidade = 6;
let naveCor;

// Variáveis para as balas do jogador
let balas = [];
let balaVelocidade = -9;
let tempoUltimoTiro = 0;
const intervaloTiro = 200;

// Variáveis dos inimigos
let inimigos = [];
const inimigoLargura = 80;
const inimigoAltura = 80;
let inimigoVelocidadeBase = 1.5;
let spawnIntervaloBase = 1200;
let tempoUltimoSpawn = 0;

// Variáveis para as balas dos inimigos
let balasInimigas = [];
let balaInimigaVelocidadeBase = 3;
let chanceTiroInimigoBase = 0.003;

// Efeitos Visuais
let explosaoParticulas = [];
let explosoes = [];
let estrelas = [];

// Variáveis de Estado
let pontuacao = 0;
let nivelDificuldade = 1;
// Estados: 'start_screen', 'playing', 'game_over', 'level_up'
let gameState = 'start_screen';
let tempoInicioNivel = 0;
const duracaoTransicaoNivel = 2000;


// =====================================================================
// FUNÇÕES DE SETUP, PRELOAD E DRAW
// =====================================================================

function preload() {
  // Carrega as imagens
  naveImg = loadImage('retro-pixel-art-nave-espacial-com-estilo-retro-arcade-para-design-de-jogos-de-video_1292377-15279-Photoroom.png');
  inimigoImg = loadImage('pixel-art-alien-em-ufo-nave-espacial-design-de-ativos-de-jogo_466450-2074-Photoroom.png');
  explosaoImg = loadImage('bang-explosion-pixel-art-game-style-illustration-retro-55868952-Photoroom.png');

  // ⭐️ IMAGEM DO CHEFÃO ATUALIZADA
  bossImg = loadImage('6e44134be3ab31cf5e5784c2ba080907-Photoroom.png');
}

function setup() {
  createCanvas(600, 800);
  naveCor = color(0, 255, 150);
  nave = new Nave(width / 2, height - 60);
  textAlign(CENTER, CENTER);
  rectMode(CENTER);

  // Inicializa o fundo de estrelas
  for (let i = 0; i < 100; i++) {
    estrelas.push(new Estrela());
  }
}

function draw() {
  background(20, 20, 50);

  // Fundo dinâmico
  desenharEstrelas();

  if (gameState === 'start_screen') {
    exibirTelaInicial();
  } else if (gameState === 'playing') {

    aplicarDificuldade();

    // Lógica principal do jogo
    nave.mover();
    nave.mostrar();

    gerenciarBalas();
    gerenciarBalasInimigas();

    // ⭐️ Lógica do Chefão
    if (boss) {
      boss.mover();
      boss.mostrar();

      // Chefão atira
      if (random(1) < 0.01 && boss.chegouAoDestino) {
        balasInimigas.push(new BalaInimiga(boss.x - 30, boss.y + boss.altura / 2));
        balasInimigas.push(new BalaInimiga(boss.x + 30, boss.y + boss.altura / 2));
      }
    }

    // ⭐️ ALTERAÇÃO: Lógica dos inimigos normais SEMPRE ativa (mesmo com o boss)
    gerenciarInimigos();

    // Spawna novos inimigos
    // A taxa de spawn é controlada pelas variáveis de dificuldade.
    if (millis() - tempoUltimoSpawn > inimigoSpawnRate()) {
      let x = random(inimigoLargura / 2, width - inimigoLargura / 2);
      inimigos.push(new Inimigo(x, 0 - inimigoAltura));
      tempoUltimoSpawn = millis();
    }

    // Tiros dos inimigos
    for (let inimigo of inimigos) {
      if (random(1) < chanceTiroInimigo()) {
        balasInimigas.push(new BalaInimiga(inimigo.x, inimigo.y + inimigo.altura / 2));
      }
    }
    // ⭐️ FIM DA ALTERAÇÃO

    verificarColisoes();
    verificarColisaoNave();

    // Gerencia e desenha explosões
    gerenciarExplosoes();
    gerenciarExplosoesImagem();

    // Exibe as informações
    exibirInformacoes();

    if (boss) {
      exibirVidaBoss();
    }
  } else if (gameState === 'level_up') {
    exibirTransicaoNivel();
  } else if (gameState === 'game_over') {
    exibirGameOver();
  }
}

// =====================================================================
// FUNÇÕES DE TELA E INTERAÇÃO
// =====================================================================

function exibirTelaInicial() {
  fill(0, 0, 0, 150);
  rect(width / 2, height / 2, width, height);

  fill(0, 255, 150);
  textSize(50);
  text('SPACE INVADERS', width / 2, height / 2 - 170);

  fill(255);
  textSize(24);
  text('Selecione o Modo de Jogo', width / 2, height / 2 - 70);

  // Botões/Opções Dificuldade Normal
  desenharBotao('FÁCIL', 1, width / 2, height / 2 - 20, 20);
  desenharBotao('MÉDIO', 2, width / 2, height / 2 + 30, 20);
  desenharBotao('DIFÍCIL', 3, width / 2, height / 2 + 80, 20);

  // ⭐️ NOVO BOTÃO CHEFÃO
  desenharBotao('MODO CHEFÃO', 4, width / 2, height / 2 + 160, 24, true);

  textSize(16);
  text('Controles: SETAS para mover, ESPAÇO para atirar', width / 2, height - 50);
}

// ⭐️ Modificado para aceitar destaque (isBoss)
function desenharBotao(texto, nivel, x, y, tamanho, isBoss = false) {
  let w = 150;
  let h = 40;
  let isHover = mouseX > x - w / 2 && mouseX < x + w / 2 && mouseY > y - h / 2 && mouseY < y + h / 2;

  // Cor de fundo do botão
  if (isHover) {
    fill(255, 150);
  } else {
    // Destaque para o botão Chefão
    fill(isBoss ? color(200, 50, 50) : color(50, 50, 100));
  }
  rect(x, y, w, h, 5);

  // Cor do texto
  fill(isBoss ? color(255, 255, 255) : color(255, 255, 0));
  textSize(tamanho);
  text(texto, x, y + 5);
}

function mousePressed() {
  if (gameState === 'start_screen') {
    let w = 150;
    let h = 40;
    let x = width / 2;

    // Posições Y para clique
    let yFacil = height / 2 - 20;
    let yMedio = height / 2 + 30;
    let yDificil = height / 2 + 80;
    let yBoss = height / 2 + 160;

    // Verifica cliques
    if (mouseX > x - w / 2 && mouseX < x + w / 2 && mouseY > yFacil - h / 2 && mouseY < yFacil + h / 2) {
      iniciarJogoComDificuldade(1);
    }
    else if (mouseX > x - w / 2 && mouseX < x + w / 2 && mouseY > yMedio - h / 2 && mouseY < yMedio + h / 2) {
      iniciarJogoComDificuldade(2);
    }
    else if (mouseX > x - w / 2 && mouseX < x + w / 2 && mouseY > yDificil - h / 2 && mouseY < yDificil + h / 2) {
      iniciarJogoComDificuldade(3);
    }
    // ⭐️ Lógica de clique do Chefão
    else if (mouseX > x - w / 2 && mouseX < x + w / 2 && mouseY > yBoss - h / 2 && mouseY < yBoss + h / 2) {
      iniciarJogoComDificuldade(4);
    }
  }
}

function iniciarJogoComDificuldade(nivelInicial) {
  // Limpa e reinicia variáveis
  pontuacao = 0;
  nivelDificuldade = 1; // Reinicia para 1, será ajustado abaixo
  inimigos = [];
  balas = [];
  balasInimigas = [];
  explosaoParticulas = [];
  explosoes = [];
  nave = new Nave(width / 2, height - 60);
  boss = null;

  // Ajusta as variáveis BASE
  if (nivelInicial === 1) { // FÁCIL
    inimigoVelocidadeBase = 1.0;
    spawnIntervaloBase = 1500;
    chanceTiroInimigoBase = 0.002;
    nivelDificuldade = 1;
  } else if (nivelInicial === 2) { // MÉDIO (Padrão)
    inimigoVelocidadeBase = 1.5;
    spawnIntervaloBase = 1200;
    chanceTiroInimigoBase = 0.003;
    nivelDificuldade = 1;
  } else if (nivelInicial === 3) { // DIFÍCIL
    inimigoVelocidadeBase = 2.0;
    spawnIntervaloBase = 900;
    chanceTiroInimigoBase = 0.004;
    nivelDificuldade = 1;
  }
  // ⭐️ ALTERAÇÃO: MODO CHEFÃO com Minions
  else if (nivelInicial === 4) {
    // Define um nível de dificuldade alto para os inimigos pequenos (aumenta a velocidade, spawn rate e chance de tiro)
    nivelDificuldade = 3;

    // Configurações para os inimigos pequenos no modo Chefão
    inimigoVelocidadeBase = 2.0;
    spawnIntervaloBase = 1000;
    chanceTiroInimigoBase = 0.004;

    // CORREÇÃO: Cria o objeto Chefão com vida aumentada (para compensar os minions)
    // (x, y, largura, altura, vida)
    boss = new Boss(width / 2, -200, 250, 250, 350);
  }
  // ⭐️ FIM DA ALTERAÇÃO

  // Inicia o jogo
  gameState = 'playing';
}

function exibirTransicaoNivel() {
  if (millis() - tempoInicioNivel > duracaoTransicaoNivel) {
    gameState = 'playing';
    return;
  }

  fill(0, 0, 0, 150);
  rect(width / 2, height / 2, width, height);

  fill(255, 255, 0);
  textSize(50);
  text('NÍVEL ' + nivelDificuldade, width / 2, height / 2 - 20);

  fill(255);
  textSize(24);
  text('DIFICULDADE AUMENTADA!', width / 2, height / 2 + 30);
}

function exibirGameOver() {
  textAlign(CENTER, CENTER);
  fill(255, 50, 50);

  // MENSAGEM DE FIM DE JOGO DINÂMICA
  textSize(60);
  // Se boss for null E pontuação for alta E o último modo foi Boss, assume-se vitória
  let gameOverText = (boss === null && pontuacao >= 500 && nivelDificuldade >= 3) ? 'CHEFE DERROTADO!' : 'FIM DE JOGO';
  text(gameOverText, width / 2, height / 2 - 80);

  fill(255);
  textSize(30);
  text('Pontuação Final: ' + pontuacao, width / 2, height / 2);
  fill(0, 255, 150);
  textSize(24);
  text('Pressione R para Voltar ao Menu', width / 2, height / 2 + 60);
}

// ⭐️ FUNÇÃO: Exibe a barra de vida do Chefão
function exibirVidaBoss() {
  if (boss === null) return;

  let barX = 50;
  let barY = 50;
  let barW = width - 100;
  let barH = 20;

  let vidaPercentual = max(0, boss.vida) / boss.vidaMaxima;
  let vidaAtualW = barW * vidaPercentual;

  // Fundo da barra
  fill(50, 50, 50);
  rect(barX, barY, barW, barH);

  // Barra de vida
  fill(255, 0, 0);
  rect(barX, barY, vidaAtualW, barH);

  // Texto
  fill(255);
  textSize(16);
  textAlign(CENTER, CENTER);
  text('CHEFÃO', width / 2, barY + barH / 2);
}

// =====================================================================
// LÓGICA DE DIFICULDADE DINÂMICA
// =====================================================================

function aplicarDificuldade() {
  // A dificuldade só escala com a pontuação se não estiver no modo boss (que tem nível fixo)
  if (boss === null) {
    let novoNivel = floor(pontuacao / 300) + 1;

    if (novoNivel !== nivelDificuldade) {
      nivelDificuldade = novoNivel;
      gameState = 'level_up';
      tempoInicioNivel = millis();
    }
  }
}

function inimigoVelocidadeAtual() {
  // Ajusta a velocidade baseada no nível atual (seja ele dinâmico ou o fixo do boss)
  return inimigoVelocidadeBase + (nivelDificuldade - 1) * 0.5;
}

function inimigoSpawnRate() {
  // Ajusta a taxa de spawn baseada no nível atual
  return max(300, spawnIntervaloBase - (nivelDificuldade - 1) * 50);
}

function chanceTiroInimigo() {
  // Ajusta a chance de tiro baseada no nível atual
  return chanceTiroInimigoBase + (nivelDificuldade - 1) * 0.001;
}

// =====================================================================
// FUNÇÕES DE GERENCIAMENTO DE OBJETOS E COLISÕES
// =====================================================================

function desenharEstrelas() {
  for (let estrela of estrelas) {
    estrela.mover();
    estrela.mostrar();
  }
}

function gerenciarExplosoes() {
  for (let i = explosaoParticulas.length - 1; i >= 0; i--) {
    explosaoParticulas[i].mover();
    explosaoParticulas[i].mostrar();
    if (explosaoParticulas[i].isFinished()) {
      explosaoParticulas.splice(i, 1);
    }
  }
}

function gerenciarExplosoesImagem() {
  for (let i = explosoes.length - 1; i >= 0; i--) {
    explosoes[i].mostrar();
    if (explosoes[i].isFinished()) {
      explosoes.splice(i, 1);
    }
  }
}

function gerenciarBalas() {
  for (let i = balas.length - 1; i >= 0; i--) {
    balas[i].mover();
    balas[i].mostrar();
    if (balas[i].y < 0) {
      balas.splice(i, 1);
    }
  }
}

function gerenciarBalasInimigas() {
  for (let i = balasInimigas.length - 1; i >= 0; i--) {
    balasInimigas[i].mover();
    balasInimigas[i].mostrar();
    if (balasInimigas[i].y > height) {
      balasInimigas.splice(i, 1);
    }
  }
}

function gerenciarInimigos() {
  for (let i = inimigos.length - 1; i >= 0; i--) {
    inimigos[i].mover();
    inimigos[i].mostrar();

    if (inimigos[i].y > height) {
      inimigos.splice(i, 1);
    }
  }
}

function keyPressed() {
  if (gameState === 'playing') {
    if (key === ' ' && millis() - tempoUltimoTiro > intervaloTiro) {
      // Tiro duplo
      balas.push(new Bala(nave.x - 5, nave.y - 15));
      balas.push(new Bala(nave.x + 5, nave.y - 15));
      tempoUltimoTiro = millis();
    }
  } else if (gameState === 'game_over') {
    if (key === 'r' || key === 'R') {
      gameState = 'start_screen';
      reiniciarVariaveis();
    }
  }
}

function reiniciarVariaveis() {
  pontuacao = 0;
  nivelDificuldade = 1;
  inimigos = [];
  balas = [];
  balasInimigas = [];
  explosaoParticulas = [];
  explosoes = [];
  nave = new Nave(width / 2, height - 60);
  boss = null;
}

// ⭐️ Lógica de Colisão ajustada para Boss e Minions
function verificarColisoes() {
  // Usamos um índice reverso no loop de balas para remoção segura
  for (let i = balas.length - 1; i >= 0; i--) {
    let balaRemovida = false;
    let bala = balas[i];

    // 1. Colisão com Inimigos Normais (Minions)
    for (let j = inimigos.length - 1; j >= 0; j--) {
      let inimigo = inimigos[j];
      let d = dist(bala.x, bala.y, inimigo.x, inimigo.y);

      if (d < inimigo.largura / 2) {
        explosoes.push(new Explosao(inimigo.x, inimigo.y));

        for (let k = 0; k < 15; k++) {
          explosaoParticulas.push(new Particula(inimigo.x, inimigo.y, color(255, 165, 0)));
        }

        balas.splice(i, 1);
        inimigos.splice(j, 1);
        pontuacao += 10 * nivelDificuldade;
        balaRemovida = true;
        break; // A bala acertou, pode parar de checar outros inimigos
      }
    }

    // 2. Colisão com o Chefão
    // Checa APENAS se a bala não foi removida por um inimigo normal
    if (boss && !balaRemovida) {
      let d = dist(bala.x, bala.y, boss.x, boss.y);

      // Aumentei o raio de colisão para a nova imagem maior do boss
      if (d < boss.largura / 2.5) {
        explosoes.push(new Explosao(bala.x, bala.y));

        boss.vida -= 1;
        balas.splice(i, 1);

        // Verifica se o Chefão foi derrotado
        if (boss.vida <= 0) {
          for (let k = 0; k < 50; k++) {
            explosaoParticulas.push(new Particula(boss.x, boss.y, color(255, 0, 0)));
          }
          explosoes.push(new Explosao(boss.x, boss.y));

          boss = null;
          pontuacao += 500;
          gameState = 'game_over';
        }
      }
    }
  }
}

function verificarColisaoNave() {
  // Colisão com Inimigos Normais
  for (let inimigo of inimigos) {
    let d = dist(nave.x, nave.y, inimigo.x, inimigo.y);
    if (d < 45) {
      gameState = 'game_over';
      return; // Fim do jogo, não precisa checar mais
    }
  }

  // ⭐️ Colisão da Nave com o Chefão
  if (boss && boss.chegouAoDestino) {
    let d = dist(nave.x, nave.y, boss.x, boss.y);
    // Aumentei o raio de colisão para a nova imagem maior do boss
    if (d < 45 + boss.largura / 3) {
      gameState = 'game_over';
      return;
    }
  }

  // Colisão com Balas Inimigas
  for (let i = balasInimigas.length - 1; i >= 0; i--) {
    let bala = balasInimigas[i];
    let d = dist(nave.x, nave.y, bala.x, bala.y);
    if (d < 25) {
      balasInimigas.splice(i, 1);
      gameState = 'game_over';
      return;
    }
  }
}

function exibirInformacoes() {
  fill(255);
  textSize(20);
  textAlign(LEFT, TOP);
  text('PONTUAÇÃO: ' + pontuacao, 10, 10);

  // Exibe o nível mesmo no modo boss
  textAlign(RIGHT, TOP);
  fill(255, 255, 0);
  text('NÍVEL: ' + nivelDificuldade, width - 10, 10);
}

// =====================================================================
// CLASSES
// =====================================================================

class Estrela {
  constructor() {
    this.x = random(width);
    this.y = random(height);
    this.z = random(width);
    this.pZ = this.z;
  }

  mover() {
    this.z -= 10;
    if (this.z < 1) {
      this.z = width;
      this.x = random(width);
      this.y = random(height);
      this.pZ = this.z;
    }
  }

  mostrar() {
    fill(255);
    noStroke();
    let sx = map(this.x / this.z, 0, 1, 0, width);
    let sy = map(this.y / this.z, 0, 1, 0, height);
    let r = map(this.z, 0, width, 10, 0);
    ellipse(sx, sy, r, r);
  }
}

class Particula {
  constructor(x, y, cor) {
    this.x = x;
    this.y = y;
    this.vx = random(-2, 2);
    this.vy = random(-2, 2);
    this.alpha = 255;
    this.cor = cor;
  }

  mover() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= 5;
  }

  mostrar() {
    noStroke();
    fill(red(this.cor), green(this.cor), blue(this.cor), this.alpha);
    ellipse(this.x, this.y, 4, 4);
  }

  isFinished() {
    return this.alpha < 0;
  }
}

class Explosao {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.tempoCriacao = millis();
    this.duracao = 200;
    this.tamanho = 100;
  }

  mostrar() {
    let tempoDecorrido = millis() - this.tempoCriacao;
    if (tempoDecorrido < this.duracao) {
      let alpha = map(tempoDecorrido, 0, this.duracao, 255, 0);
      tint(255, alpha);
      imageMode(CENTER);
      image(explosaoImg, this.x, this.y, this.tamanho, this.tamanho);
      noTint();
    }
  }

  isFinished() {
    return millis() - this.tempoCriacao > this.duracao;
  }
}

class Nave {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.largura = 70;
    this.altura = 80;
  }

  mostrar() {
    imageMode(CENTER);
    image(naveImg, this.x, this.y, this.largura, this.altura);

    fill(255, 100, 0, 150);
    ellipse(this.x, this.y + 35, 15, 8);
  }

  mover() {
    if (keyIsDown(LEFT_ARROW) && this.x > this.largura / 2) {
      this.x -= naveVelocidade;
    }
    if (keyIsDown(RIGHT_ARROW) && this.x < width - this.largura / 2) {
      this.x += naveVelocidade;
    }
  }
}

class Bala {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.raio = 3;
    this.cor = color(255, 255, 255);
  }

  mostrar() {
    fill(255, 0, 200, 150);
    noStroke();
    ellipse(this.x, this.y + 5, this.raio * 2, this.raio * 4);
    fill(this.cor);
    ellipse(this.x, this.y, this.raio * 2);
  }

  mover() {
    this.y += balaVelocidade;
  }
}

class BalaInimiga {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.raio = 5;
    this.cor = color(255, 50, 50);
  }

  mostrar() {
    fill(this.cor);
    stroke(255, 150, 0);
    strokeWeight(1.5);
    ellipse(this.x, this.y, this.raio * 2);
  }

  mover() {
    this.y += balaInimigaVelocidadeBase;
  }
}

class Inimigo {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.largura = inimigoLargura;
    this.altura = inimigoAltura;
    this.cor = color(255, 50, 0);
  }

  mostrar() {
    imageMode(CENTER);
    image(inimigoImg, this.x, this.y, this.largura, this.altura);
  }

  mover() {
    this.y += inimigoVelocidadeAtual();
  }
}

// ⭐️ CLASSE CHEFÃO (BOSS)
class Boss {
  constructor(x, y, largura, altura, vida) {
    this.x = x;
    this.y = y;
    this.largura = largura;
    this.altura = altura;
    this.vidaMaxima = vida;
    this.vida = vida;
    this.chegouAoDestino = false;
    this.destinoY = 150;
    this.velocidade = 2;
    this.velLateral = 1.5;
    this.direcao = 1; // 1 para direita, -1 para esquerda
  }

  mostrar() {
    imageMode(CENTER);
    // Usa a imagem carregada com as dimensões especificadas no construtor
    image(bossImg, this.x, this.y, this.largura, this.altura);
  }

  mover() {
    // Desce até o destino
    if (!this.chegouAoDestino) {
      if (this.y < this.destinoY) {
        this.y += this.velocidade * 0.5;
      } else {
        this.y = this.destinoY;
        this.chegouAoDestino = true;
      }
    }

    // Movimento lateral após chegar
    if (this.chegouAoDestino) {
      this.x += this.velLateral * this.direcao;

      // Inverte a direção se atingir as bordas
      if (this.x > width - this.largura / 2 || this.x < this.largura / 2) {
        this.direcao *= -1;
      }
    }
  }
}