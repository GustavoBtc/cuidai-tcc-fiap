import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { confirmAction } from '@/lib/confirm';
import { LibraryDocMeta, openDoc } from '@/components/domain';
import { Button, Card, Empty, Heading, Notice, P, RecipientChip, Screen, SectionHead } from '@/components/ui';
import { deleteFiles } from '@/lib/files';
import { recipientName, removeLibraryDoc, shown, toggleTaskDoc } from '@/lib/logic';
import { useStore } from '@/store';
import { colors } from '@/theme';

export default function Documents() {
  const { state, update, openSheet, toast } = useStore();
  const library = state.libraryDocs.filter(d => shown(state, d.recipientId)).slice().reverse();
  const items = state.tasks.filter(t => shown(state, t.recipientId)).flatMap(t => t.documents.map(d => ({ t, d })));

  const remove = (id: string, name: string) =>
    confirmAction('Remover arquivo', `Remover “${name}”?`, 'Remover',
      () => { let uris: string[] = []; if (update(s => { uris = removeLibraryDoc(s, id); })) deleteFiles(uris); });

  return (
    <Screen careBar>
      <Heading title="Documentos" subtitle="Arquivos fictícios salvos somente neste celular."
        action={<Button icon="cloud-upload-outline" title="Enviar PDF ou foto" onPress={() => openSheet({ kind: 'document' })} />} />
      <Card>
        <SectionHead title="Repositório" right={<P muted small>{library.length} arquivo(s)</P>} />
        {library.length ? library.map(d => (
          <View key={d.id} style={s.item}>
            <Ionicons name={d.mimeType === 'application/pdf' ? 'document-text-outline' : 'image-outline'} size={24} color={colors.green} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={s.name}>{d.name}</Text>
              <RecipientChip name={recipientName(state, d.recipientId)} />
              <LibraryDocMeta doc={d} />
            </View>
            <View style={{ gap: 2 }}>
              <Button small variant="ghost" title="Abrir" onPress={() => openDoc(d, toast)} />
              <Button small variant="ghost" title="Remover" onPress={() => remove(d.id, d.name)} />
            </View>
          </View>
        )) : <Empty>Nenhum arquivo enviado.</Empty>}
      </Card>
      <Card>
        <SectionHead title="Itens necessários por compromisso" />
        {items.length ? items.map(({ t, d }) => (
          <View key={t.id + d.id} style={s.item}>
            <Pressable style={s.check} disabled={t.status === 'done'} onPress={() => update(x => toggleTaskDoc(x, t.id, d.id))}
              accessibilityRole="checkbox" accessibilityState={{ checked: d.checked, disabled: t.status === 'done' }} accessibilityLabel={d.name}>
              <Ionicons name={d.checked ? 'checkbox' : 'square-outline'} size={22} color={colors.green} />
              <View style={{ flex: 1 }}>
                <Text style={[s.name, d.checked && s.done]}>{d.name}</Text>
                <P muted small>{recipientName(state, t.recipientId)} · {t.title}</P>
              </View>
            </Pressable>
            <Button small variant="ghost" title="Ver tarefa" onPress={() => router.push({ pathname: '/compromisso/[id]', params: { id: t.id } })} />
          </View>
        )) : <Empty>Nenhum item indicado.</Empty>}
      </Card>
      <Notice>Use apenas documentos fictícios. Os arquivos ficam somente neste celular: não há backup nem sincronização entre familiares.</Notice>
    </Screen>
  );
}

const s = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 11 },
  check: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 },
  name: { fontSize: 15, fontWeight: '700', color: colors.ink },
  done: { textDecorationLine: 'line-through', color: colors.muted },
});
