import { Text, View } from 'react-native';
import { Card, Heading, Logo, Notice, P, Screen, SectionHead } from '@/components/ui';
import { colors } from '@/theme';

const FEATURES = [
  'Criar, aceitar e concluir compromissos com comprovante',
  'Cadastrar medicamentos fictícios, horários e saldo',
  'Confirmar doses e compras, com atualização de estoque',
  'Anexar PDF ou fotografar receitas pelo celular',
  'Receber lembretes do celular mesmo com o app fechado',
];

export default function About() {
  return (
    <Screen>
      <Heading title="O projeto" subtitle="Um protótipo para testar a coordenação entre pessoas que dividem o cuidado." />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Logo size={64} />
          <Text style={{ fontSize: 34, color: colors.green, fontWeight: '800', letterSpacing: -1.2 }}>Cuidaí</Text>
        </View>
        <P style={{ fontSize: 17 }}>Compromissos, rotina de medicamentos, documentos e histórico em um aplicativo de demonstração.</P>
        <SectionHead title="O que esta versão permite testar" small />
        {FEATURES.map(f => <P key={f}>•  {f}</P>)}
      </Card>
      <Card>
        <SectionHead title="Base e limites" />
        <P>O fluxo foi escolhido com base em seis entrevistas familiares do TCC. Ainda não houve teste deste protótipo com usuários.</P>
        <P>Qualquer familiar pode cadastrar e atualizar cuidados. O filtro separa pai, mãe e outras pessoas cuidadas. Esta versão guarda os dados só neste celular, sem conta, servidor ou sincronização entre familiares.</P>
        <Notice>Use apenas dados fictícios. Anexos e registros ficam no armazenamento do aplicativo e são apagados ao desinstalá-lo.</Notice>
      </Card>
    </Screen>
  );
}
