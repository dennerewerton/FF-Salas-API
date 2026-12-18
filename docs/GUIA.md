# Guia do portal de Free Fire

[Voltar à vitrine](../README.md) · [Abrir o painel da Lobbito](https://api.lobbito.com.br/painel) · [Ver a documentação](https://api.lobbito.com.br/docs)

## Configurar a partida

Comece com **Predefinições** para escolher Duplas CS, 4x4 só capa com gelo infinito ou Esquadrão BR com 48 vagas. Ajuste o formato, o mapa e, em Battle Royale, a capacidade. Deixe a senha em branco para a API gerar uma ou digite de 4 a 8 números.

- **Bloqueio de personagens** restringe as habilidades ativas e passivas escolhidas. A aparência do personagem continua livre. Deixe pelo menos um personagem permitido.
- **Regras de pets** permite restringir o visual e a habilidade equipada separadamente. A disponibilidade depende do catálogo da Lobbito para o modo escolhido.
- **Opções avançadas** reúne o prazo para entrar, a referência da partida, as regras de Contra Squad, a inscrição dos jogadores e o acompanhamento do resultado.

Você pode cadastrar os IDs dos dois times de Contra Squad ou listar as equipes de Battle Royale, uma por linha. Com inscritos, ative o início automático se quiser começar quando todos estiverem prontos. Se houver uma restrição, veja na sala quais jogadores precisam ajustar suas escolhas. [Catálogos e regras de sala](https://api.lobbito.com.br/docs#restricoes-sala)

## Iniciar e consultar uma sala

1. Use **Copiar acesso** e compartilhe os dados apenas com os participantes.
2. Quando todos estiverem prontos, use **Iniciar partida**. Se a sala não tiver times cadastrados, inicie pelo portal para acompanhar o resultado.
3. Acompanhe a sala aberta ou volte a **Histórico → Ver sala**. Se o resultado estiver pendente, aguarde a conferência antes de registrar um vencedor.

**Cancelar sala** encerra a espera por jogadores e libera a vaga simultânea. A criação continua contando na cota.

Se um pedido falhar sem confirmação, use **Verificar pedido**. Em caso de reinício, reconecte a chave da mesma conta. Quando a Lobbito confirmar que o protocolo ainda não tem sala, **Encerrar pedido sem sala** permite cancelar esse pedido antes de tentar novamente.

<a id="integrar-com-a-api-publica"></a>
## Integrar com a API pública

A base é `https://api.lobbito.com.br/v1`. Autentique as chamadas no seu servidor com `Authorization: Bearer <chave>`. Use a [referência oficial](https://api.lobbito.com.br/docs#referencia) para conferir parâmetros e exemplos atualizados.

| Operação | Rota | Orientação |
| --- | --- | --- |
| Descobrir formatos e mapas | `GET /modes` | Use o catálogo da conta. |
| Criar sala | `POST /rooms` | Envie uma `Idempotency-Key` por pedido. Reutilize a mesma chave e os mesmos dados em caso de timeout. |
| Consultar sala ou resultado | `GET /rooms/{id}` | Use o `id` da API. O `roomId` é o código que o jogador usa no jogo. |
| Iniciar partida | `POST /rooms/{id}/start` | Para salas sem inscrição, solicite `autoResult: true` na criação e inicie pela API. |
| Consultar perfil | `GET /players/{uid}?region=BR` | Trate o UID como texto e considere que alguns dados podem estar indisponíveis. |

Por exemplo, um treino em duplas com acompanhamento de resultado usa este corpo em [criar sala](https://api.lobbito.com.br/docs#criar-sala).

```json
{
  "mode": "2x2",
  "autoResult": true,
  "joinTimeoutMinutes": 10
}
```

Com `201`, a sala está pronta. Com `202`, guarde o `id` e consulte a sala até a confirmação. Para recuperar um pedido sem resposta, veja a [documentação de idempotência](https://api.lobbito.com.br/docs#idempotencia).

Em `result.status`, use `CONFIRMED` para mostrar um vencedor, `DRAW` para empate e `PENDING` para indicar conferência. Em Contra Squad, confira `winner`. Em Battle Royale, confira `winnerTeamId` e a classificação disponível. [Resultados da API](https://api.lobbito.com.br/docs#resultado)

## Receber resultados por webhook

A aba **Resultados** exibe as últimas 50 salas com notificações de resultado da conta. O evento `room.finished` pode indicar uma vitória ou um empate. O evento `room.result_pending` indica que o resultado precisa de conferência. Use **Histórico** para consultar outras salas.

1. Hospede o portal em HTTPS, configure `PORTAL_ORIGIN` e conecte a chave da conta para consultar seu ID `acct_…` em **Resultados**.
2. Copie a URL exibida em **Configuração do webhook** e cadastre-a no painel da Lobbito. Ela usa o formato `https://seu-dominio/webhooks/lobbito/acct_…`.
3. Inclua o segredo `whsec_…` desse webhook em `LOBBITO_WEBHOOK_SECRETS` no ambiente do servidor. Use um segredo distinto por conta. O formato JSON é `{"acct_cliente01":"whsec_exemplo_substitua_pelo_segredo_real"}`.
4. Reinicie o portal com a configuração e use o botão de teste do webhook no painel da Lobbito. A aba **Resultados** mostra o horário em **Último teste recebido** quando o evento chega.

O servidor verifica a assinatura HMAC e o horário de cada entrega antes de gravá-la em SQLite. Reenvios com o mesmo identificador são reconhecidos, e uma notificação pendente que chega atrasada preserva o resultado já confirmado. A configuração e o segredo do webhook são independentes da chave de API usada para entrar no portal. [Documentação de webhooks da Lobbito](https://api.lobbito.com.br/docs#webhooks)

## Hospedar o portal

Para hospedar na ShardCloud, conecte o repositório GitHub. O manifesto `.shardcloud` inicia o serviço com Node.js 24. Configure a origem pública e use um volume persistente para SQLite. Mantenha uma instância por volume e limite o acesso aos bancos de dados da aplicação. Em outros serviços Node.js, execute `npm start` atrás de um proxy HTTPS. Configure o proxy para aceitar respostas de pelo menos 60 segundos. O envio inicial à Lobbito tem limite de 50 segundos.

| Variável | Uso |
| --- | --- |
| `PORT` | Porta HTTP interna. Padrão `3080`. |
| `HOST` | Endereço de escuta. Padrão `127.0.0.1` local ou `0.0.0.0` quando a hospedagem define `PORT`. |
| `PORTAL_ORIGIN` | Origem pública exata, por exemplo `https://salas.example.com`. HTTPS ativa o atributo `Secure` no cookie. |
| `SECURE_COOKIES` | Defina `true` em produção para exigir cookie seguro. |
| `LOBBITO_WEBHOOK_SECRETS` | Objeto JSON com os IDs `acct_…` e seus segredos `whsec_…`. Configure quando quiser receber webhooks. |
| `RELEASE_SHA` | SHA completo da versão em pacotes sem metadados do Git. A rota `/health` expõe o commit disponível, a impressão SHA-256 do código e a hora de início da instância. |
| `LOBBITO_ATTEMPTS_DB` | Banco SQLite de protocolos pendentes. O padrão é `data/lobbito-attempts.sqlite`. Use um volume persistente. |
| `LOBBITO_WEBHOOK_DB` | Caminho para o banco SQLite de resultados. O padrão é `data/lobbito-results.sqlite`. Use um caminho em volume persistente na hospedagem. |

A chave da API fica em memória durante a sessão, que dura duas horas. O navegador recebe um cookie de sessão `HttpOnly` e `SameSite=Strict`. Os protocolos pendentes ficam em SQLite por conta, com o identificador do pedido e da sala quando disponível. Reiniciar a instância encerra as sessões. Depois de reconectar a chave, o cliente pode consultar o mesmo pedido.

## Verificar

```sh
npm run check
npm test
```

Os testes usam respostas simuladas e entregas assinadas para validar conexão, separação de contas, catálogo, histórico, criação pendente, idempotência, ações da sala, resultados e persistência de webhooks.

## Créditos

A identidade visual segue a [Lobbito API](https://api.lobbito.com.br/). As fontes [Manrope](LICENSE-manrope.txt) e [Barlow Condensed](LICENSE-barlowcondensed.txt) são distribuídas sob a SIL Open Font License 1.1. As ilustrações foram geradas para o portal. As capturas mostram apenas dados de demonstração.
