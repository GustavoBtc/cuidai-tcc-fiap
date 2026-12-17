# Roadmap do Cuidaí

**Estado em 16/12/2026:** protótipo acadêmico interativo para a Entrega Parcial 04 do TCC. O projeto começou com o nome **Rede de Cuidado** e passou a se chamar **Cuidaí**. O prazo informado para a entrega é **18/12/2026**.

## Passo a passo do que foi feito

1. **Definição da proposta.** O grupo escolheu a coordenação do cuidado familiar de pessoas idosas como problema. Os materiais anteriores do TCC registram seis entrevistas familiares. Essas entrevistas ajudaram a escolher o fluxo, mas **ainda não houve teste deste protótipo com usuários**.
2. **Primeiro fluxo interativo.** Foi criado um HTML com visão geral, compromissos, calendário, família, documentos e histórico. Ele permite cadastrar uma tarefa, convidar um familiar, aceitar a responsabilidade, indicar substituto, concluir e compartilhar um resumo.
3. **Apresentação da Entrega 4.** Foi preparada uma primeira versão de pitch para até cinco minutos. Esse material anterior ainda usa a marca Rede de Cuidado e deve ser revisado antes de ser apresentado como Cuidaí.
4. **Documentos.** Foram acrescentados envio de PDF ou imagem, captura pelo celular e vínculo do arquivo com compromissos. Comprovantes de conclusão também entram no repositório de Documentos.
5. **Medicamentos.** Foi criado o cadastro com nome, pessoa cuidada, datas da prescrição, quantidade disponível, unidade, quantidade por dose, horários e observações. A tela de Medicamentos mostra saldo, horários e histórico.
6. **Rotina diária e visão geral.** As doses previstas e os compromissos do dia aparecem na Rotina diária; a Visão geral resume próximas doses e pendências. Confirmar uma dose registra o evento e reduz o saldo. Registrar uma compra aumenta o saldo e pode guardar um comprovante.
7. **Avisos de demonstração.** Foram incluídos teste de notificação, avisos enquanto a página está aberta e exportação de lembretes para calendário (`.ics`). O HTML não aciona o despertador nativo nem envia notificações persistentes com a página fechada.
8. **Cuidado compartilhado.** A restrição de cadastro à coordenadora foi retirada: qualquer familiar cadastrado pode criar e editar compromissos, medicamentos e documentos. Quem assume um compromisso registra sua conclusão.
9. **Mais de uma pessoa cuidada.** Foram adicionados cadastros separados para pessoas cuidadas, com Dona Lúcia e Sr. João como exemplos fictícios. O filtro permite ver uma pessoa ou todas. Compromissos, medicamentos, documentos e histórico ficam associados à pessoa correta.
10. **Nova identidade e link.** A marca mudou para **Cuidaí**. O símbolo circular das duas pessoas foi preparado a partir da arte enviada e colocado no protótipo. O site foi publicado em um link acessível para demonstração ao grupo.
11. **Receita no próprio cadastro.** O formulário de medicamento passou a aceitar PDF ou imagem da receita e foto pela câmera do celular. A receita fica vinculada ao medicamento e aparece em Documentos. É possível abrir ou trocar a receita depois.

## O que a versão atual demonstra

| Área | Funcionalidade |
| --- | --- |
| Família | Alternar entre familiares para simular criação e aceite de tarefas. |
| Pessoas cuidadas | Cadastrar várias pessoas; filtrar cada rotina ou ver todas. |
| Compromissos | Criar, convidar, aceitar, substituir, concluir e anexar comprovante. |
| Medicamentos | Cadastrar prescrição, anexar ou fotografar receita, acompanhar doses, compras e saldo. |
| Documentos | Guardar arquivos fictícios ligados a medicamento ou compromisso. |
| Alertas | Testar aviso com a página aberta e baixar lembretes de calendário. |

## Como o código funciona hoje

- O protótipo é feito em **HTML, CSS e JavaScript**, sem dependências de instalação.
- `abrir_cuidai.html` reúne todo o código e a imagem da marca em um arquivo. A pasta `codigo/` contém os mesmos componentes separados para facilitar a edição.
- Os registros de demonstração ficam no armazenamento local do navegador. Os arquivos são guardados localmente quando o navegador permite; o código tem uma alternativa limitada para arquivos pequenos.
- O link público entrega a **mesma interface** a todos, mas cada navegador mantém seus próprios registros. Ele **não** é um aplicativo multiusuário sincronizado.

## Próximas etapas recomendadas

### Para concluir a Entrega Parcial 04

1. Mostrar o protótipo ao grupo e conferir se o fluxo representa o cuidado que vocês querem apresentar.
2. Testar tarefas curtas com familiares, usando apenas dados fictícios: criar compromisso, assumir responsabilidade, cadastrar medicamento e localizar receita. Registrar quem participou, o que conseguiu fazer e onde houve dificuldade.
3. Atualizar o pitch de cinco minutos com o nome **Cuidaí**, a interface atual e os aprendizados reais dos testes. Não apresentar a interface como validada antes de realizar esses testes.
4. Revisar as hipóteses financeiras do material anterior antes de afirmar viabilidade ou captação.

### Para transformar a demonstração em produto de uso real

1. Criar login e autorização para cada familiar e cada pessoa cuidada.
2. Implementar banco de dados e armazenamento de arquivos com sincronização entre celulares, backup e controle de acesso.
3. Revisar privacidade e segurança antes de aceitar dados de saúde ou receitas reais.
4. Implementar notificações em segundo plano; estudar um aplicativo nativo se alarmes críticos forem necessários.
5. Fazer piloto com famílias e medir tarefas concluídas, falhas, utilidade percebida e disposição a pagar.

**Link do protótipo:** https://cuidai-prototipo-karen-2026.remotetang1025.chatgpt.site/
