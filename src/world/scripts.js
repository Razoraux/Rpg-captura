// Diálogos e eventos. Cada script é uma função assíncrona que recebe a API do jogo.
// Nomes de pessoas e lugares são deste universo e podem ser trocados à vontade.
import { CFG } from '../config.js';

export const SCRIPTS = {
  async portao(g) {
    await g.say('Melhor não entrar na grama alta sem uma criatura para me proteger.');
    await g.movePlayer('down');
  },

  async bau_barraco(g) {
    if (g.flags.bau_barraco) { await g.say('O baú está vazio. Só sobrou poeira.'); return; }
    g.flags.bau_barraco = true;
    g.give('lamina', 1);
    g.give('pao', 2);
    await g.say('Você abriu o baú velho.');
    await g.say('Pegou a Lâmina de Extração e 2 Pães Duros.');
    await g.say('A lâmina era do seu pai. É tudo o que restou dele.');
  },

  async roedor(g, { event }) {
    await g.say('Um pequeno roedor revira o entulho atrás de comida. As costelas aparecem sob o pelo.');
    await g.say('Ele congela quando te vê, mas não foge. Está fraco demais.');
    const c = await g.choose(['Dividir o pão', 'Deixar para lá'], { cancel: 1 });
    if (c === 1) { await g.say('Você se afasta. O roedor volta a cavar o entulho.'); return; }
    if (g.count('pao') > 0) { g.give('pao', -1); await g.say('Você parte o Pão Duro e joga metade para ele.'); }
    else await g.say('Você não tem pão, mas divide o pouco que leva no bolso.');
    await g.say('O roedor come rápido, sem tirar os olhos de você.');
    await g.wait(300);
    await g.say('Duas aves de fuligem descem gritando, querendo roubar a comida!');
    await g.say('Você se põe na frente e espanta as duas com os braços.');
    await g.wait(300);
    await g.say('Quando você se vira, o roedor está sentado aos seus pés.');
    const r = g.addCreature('rapino', 3, { friendship: CFG.FRIENDSHIP.STARTER_START, origin: 'companheiro' });
    g.flags.tem_companheiro = true;
    g.world.removeEvent(event.id);
    g.onPartyChanged();
    g.sfx('caught');
    await g.say(`O Rapino decidiu te seguir!`);
    const n = await g.choose(['Dar um nome', 'Chamar de Rapino'], { cancel: 1 });
    if (n === 0) {
      const name = await g.panels.askName('Qual vai ser o nome dele?');
      r.nick = name.slice(0, 12);
      g.onPartyChanged();
      await g.say(`${r.nick} mexe as orelhas. Parece ter gostado.`);
    }
    await g.say('Ele ainda é fraco. Precisa de comida, cuidado e treino.');
  },

  async atendente(g) {
    const f = g.flags;
    if (!f.tem_companheiro) {
      await g.say('Bom dia. O Posto trata criaturas de graça para quem mora na vila.', { speaker: 'Atendente' });
      await g.say('Você não tem nenhuma, né? Vi um roedor magrinho fuçando as ruínas a sudeste.');
      return;
    }
    if (!f.job_remedio) {
      await g.say('Olha só, arrumou companhia! Escuta, preciso de um favor.');
      await g.say('Leva este remédio para Dona Ilda, na casa da janela tapada, a oeste.');
      await g.say('Em troca te dou uns Laços de Captura que sobraram aqui.');
      f.job_remedio = true;
      await g.say('Você guardou o remédio da Dona Ilda.');
      return;
    }
    if (f.job_entregue && !f.job_pago) {
      f.job_pago = true;
      await g.say('Entregou? Obrigada. Ela não sai mais de casa desde que o Caio sumiu.');
      g.give('laco', 5); g.give('curativo', 2); g.money(20);
      g.sfx('coin');
      await g.say('Você recebeu 5 Laços de Captura, 2 Curativos e 20 moedas.');
      await g.say('Para capturar, enfraqueça a criatura selvagem e use o laço pela mochila na batalha.');
      await g.say('Quanto menos PV ela tiver, mais fácil prender. Mas cuidado: um golpe forte demais pode matar.');
      await g.say('Se a equipe encher, a captura vai direto para a reserva. O computador fica ali, à direita.');
      return;
    }
    if (f.job_remedio && !f.job_entregue) await g.say('Dona Ilda ainda espera o remédio. A casa fica a oeste.');
    await g.say('Quer que eu trate sua equipe?');
    const c = await g.choose(['Tratar', 'Agora não'], { cancel: 1 });
    if (c === 1) { await g.say('Volte quando precisar. Não espere demais.'); return; }
    await g.say('Deixa comigo.', { auto: 500 });
    await g.healAnimation();
    g.healParty();
    await g.say('Pronto! Sua equipe está recuperada.');
    await g.say('Ferimentos, sequelas, tudo tratado. Só não consigo trazer ninguém de volta...');
  },

  async ilda(g) {
    const f = g.flags;
    if (f.job_remedio && !f.job_entregue) {
      f.job_entregue = true;
      await g.say('Remédio? Foi a moça do Posto que mandou? Que gentileza.', { speaker: 'Dona Ilda' });
      await g.say('Meu filho, Caio, ia assumir a arena do vale. Uma semana antes da cerimônia, sumiu.');
      await g.say('Dizem que se juntou ao sindicato. Eu não acredito. Não o meu menino.');
      await g.say('O campeão também desapareceu, sabia? Logo depois de ganhar o título. Ninguém fala disso.');
      await g.say('Volte ao Posto. Ela vai te pagar o que prometeu.');
      return;
    }
    if (f.job_entregue) {
      await g.say('O Caio deixava a janela aberta para eu ver o movimento. Tapei. Não aguento olhar.');
      return;
    }
    await g.say('Quem é? Ah... é você, criança dos Vasques. Como cresceu.', { speaker: 'Dona Ilda' });
    await g.say('Não tenho nada para te dar, meu bem. Nem comida.');
  },

  async pc(g) {
    await g.say('Você ligou o computador de reservas.', { auto: 300 });
    await g.panels.pc();
  },

  async comerciante(g) {
    await g.say('Venda do Ondino. Tem pouco, mas é honesto.', { speaker: 'Ondino' });
    const c = await g.choose(['Comprar e vender', 'Conversar', 'Sair'], { cancel: 2 });
    if (c === 0) { await g.panels.shop(['laco', 'curativo', 'pao']); await g.say('Volte sempre. Se voltar vivo.'); }
    if (c === 1) {
      await g.say('Compro pena, pelo, cascalho... tudo que sai das criaturas. O pessoal da cidade paga bem.');
      await g.say('Dá para viver de caça. Mas se matar demais, a trilha fica vazia e o pessoal da vila torce o nariz.');
    }
  },

  async operario(g) {
    await g.say('Estamos levantando a escola de novo. Terceira vez.', { speaker: 'Josué' });
    await g.say('Na guerra usavam criaturas para derrubar parede. Hoje usamos para erguer. Ironia, né?');
  },

  async menina(g) {
    if (!g.flags.tem_companheiro) { await g.say('Você não tem criatura? Eu não entraria na grama alta assim!', { speaker: 'Lua' }); return; }
    await g.say('As aves de fuligem vivem na trilha. Os chacais de brasa só aparecem às vezes.', { speaker: 'Lua' });
    await g.say('Se ouvir um rosnado com cheiro de queimado, corre.');
  },

  async velho_ruinas(g) {
    await g.say('Isto aqui era a padaria. Eu trabalhava aqui.', { speaker: 'Seu Bento' });
    await g.say('Ninguém sabe direito quem começou a guerra. Só quem terminou: o conselho.');
    await g.say('E desde então são eles que decidem tudo. Até quem pode virar campeão.');
  },

  async mural(g) {
    await g.say('Mural da vila. Vários papéis presos com pregos tortos.');
    const c = await g.choose(['Desaparecido', 'Aviso', 'Posto'], { cancel: null });
    if (c === 0) await g.say('"DESAPARECIDO: Caio Ventura, 22 anos. Visto pela última vez na estrada do vale. Falar com Ilda."');
    if (c === 1) await g.say('"CUIDADO: homens de lenço vermelho roubando criaturas na estrada leste. Não enfrente sozinho."');
    if (c === 2) await g.say('"Posto de Tratamento: gratuito para moradores de Rescaldo. Trazemos de volta quem ainda respira."');
  },
};
