# API Free Fire · Salas, resultados e perfis | Lobbito

## [▶ Abrir demonstração online da Lobbito API](https://dennerewerton.github.io/FF-Salas-API/)

Simule uma sala, [veja um resultado](https://dennerewerton.github.io/FF-Salas-API/#resultados) ou [consulte um perfil de exemplo](https://dennerewerton.github.io/FF-Salas-API/#perfis). A demonstração usa dados fictícios e funciona sem download, cadastro ou chave.

**[Obter minha chave na Lobbito](https://api.lobbito.com.br/painel#integracao)** · [Ver planos e cotas](https://api.lobbito.com.br/#precos) · [Documentação da API](https://api.lobbito.com.br/docs)

Organize um treino 2x2, abra uma sala de Battle Royale ou confira o perfil de um jogador pelo UID. Este portal em português usa a [**Lobbito API**](https://api.lobbito.com.br/) para criar salas personalizadas de Free Fire, receber resultados por webhook e consultar estatísticas da região BR.

[![Abrir a demonstração da Lobbito API com uma sala de Free Fire 2x2 no mapa Bermuda](docs/portal.jpg)](https://dennerewerton.github.io/FF-Salas-API/)

## O que você pode fazer

| Quero | No portal | Na Lobbito |
| --- | --- | --- |
| Criar uma sala de Free Fire | Em **Nova sala**, escolha Contra Squad de 1x1 a 4x4 ou Battle Royale Solo, Dupla ou Esquadrão. Ajuste mapa, senha e regras de personagens e pets. | [API de salas](https://api.lobbito.com.br/docs#criar-sala) |
| Acompanhar o resultado da partida | Abra **Histórico** para ver a sala ou **Resultados** para receber notificações. Confira vencedor, empate, classificação e estatísticas disponíveis. | [Resultados](https://api.lobbito.com.br/docs#resultado) · [Webhooks](https://api.lobbito.com.br/docs#webhooks) |
| Consultar ID do Free Fire BR | Em **Perfis**, informe o UID para ver nick, nível, curtidas, bio, guilda, ranque e estatísticas disponíveis por modo. | [Consultar no painel](https://api.lobbito.com.br/painel#perfis) · [API de perfis](https://api.lobbito.com.br/docs#consultar-perfil) |

<details>
<summary><strong>Ver um resultado de Battle Royale com classificação e abates</strong></summary>

![Exemplo fictício de resultado do Free Fire com colocação por equipe, abates, mortes e dano](docs/resultado.jpg)
</details>

<details>
<summary><strong>Ver um perfil de Free Fire por UID</strong></summary>

![Perfil fictício com dados do jogador, guilda e estatísticas de Solo, Dupla e Esquadrão](docs/perfil.jpg)
</details>

## Testar sem chave

1. [**Abra a demonstração online**](https://dennerewerton.github.io/FF-Salas-API/) e escolha o modo e o formato da partida.
2. Clique em **Simular criação** e, quando a sala estiver pronta, em **Iniciar partida**.
3. Em **Resultados**, clique em **Ver resultado**. Em **Perfis**, use o ID de exemplo ou digite outro UID válido.

A simulação acontece no navegador e não consome cota da Lobbito. Atualize a página para recomeçar. Para testar offline, [baixe o ZIP](https://github.com/dennerewerton/FF-Salas-API/archive/refs/heads/main.zip), extraia a pasta e abra `public/index.html`.

## Usar a API da Lobbito

Para criar salas e consultar jogadores reais, [acesse o painel da Lobbito](https://api.lobbito.com.br/painel) ou inicie o servidor do portal. Se já extraiu o ZIP, basta executar `npm start` na pasta que contém o arquivo `package.json`.

O único requisito é o [Node.js 22.13 ou superior](https://nodejs.org/pt/download). Para começar pelo Git, execute os comandos abaixo.

```sh
git clone https://github.com/dennerewerton/FF-Salas-API.git
cd FF-Salas-API
npm start
```

Abra [o portal local](http://127.0.0.1:3080/). O botão **Testar sem chave** também está disponível nessa versão.

1. [Gere uma chave no painel](https://api.lobbito.com.br/painel#integracao). Se estiver na demonstração, abra **Demonstração** e clique em **Sair da demonstração**.
2. Em **Conectar API**, informe a chave apenas em uma instalação sua ou de confiança. Nunca publique a chave no GitHub ou no código do navegador.
3. Em **Nova sala**, revise o resumo e clique em **Criar sala**. Aguarde a confirmação e use **Copiar acesso** para enviar o ID e a senha aos jogadores.

Para acompanhar uma partida sem lista de inscritos, deixe **Acompanhar o resultado pela Lobbito** marcado e use **Iniciar partida** no portal. A aba **Histórico** funciona sem webhook. Para receber os resultados mesmo com o navegador fechado, siga o [guia de configuração do webhook](docs/GUIA.md#receber-resultados-por-webhook).

**Quer integrar a API a um bot de salas Free Fire para Discord, site de guilda ou sistema de campeonatos?** Veja as [rotas públicas de salas, resultados e perfis](docs/GUIA.md#integrar-com-a-api-publica) e os [exemplos de integração da Lobbito](https://api.lobbito.com.br/docs).

## Dúvidas frequentes

**Onde encontro minha cota gratuita?** O [painel da Lobbito](https://api.lobbito.com.br/painel) mostra o saldo da conta. Confira as [condições do plano Free](https://api.lobbito.com.br/#precos) antes de criar salas ou consultar jogadores reais.

**Posso consultar o mesmo UID mais de uma vez?** Sim. Use de 6 a 13 dígitos, sem zero inicial. Cada consulta bem-sucedida consome uma unidade da franquia de perfis, inclusive para um ID repetido.

**O que faço se a conexão cair durante a criação?** Reconecte a mesma conta e use **Verificar pedido** quando a opção aparecer. O portal consulta o protocolo existente para evitar uma segunda sala.

[Guia de uso e hospedagem](docs/GUIA.md) · [Documentação oficial](https://api.lobbito.com.br/docs) · [Conheça a Lobbito API](https://api.lobbito.com.br/)

Projeto independente, sem afiliação com a Garena.
