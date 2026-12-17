import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import type { StoredFile } from './logic';
import { uid } from './logic';

const MAX_SIZE = 10 * 1024 * 1024;
const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'];

export type PickedFile = { uri: string; name: string; mimeType: string; size?: number };

function guessMime(name: string, fallback = '') {
  const ext = name.split('.').pop()?.toLowerCase();
  const map: Record<string, string> = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' };
  return fallback || (ext ? map[ext] : '') || '';
}

function validate(f: PickedFile) {
  if (f.size && f.size > MAX_SIZE) throw Error('Use um arquivo fictício de até 10 MB.');
  if (!ALLOWED.includes(f.mimeType)) throw Error('Use PDF, JPG, PNG, WebP ou HEIC.');
  return f;
}

/** Abre o seletor de arquivos (PDF ou imagem). Devolve null se a pessoa cancelar. */
export async function pickDocument(): Promise<PickedFile | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], copyToCacheDirectory: true });
  if (r.canceled || !r.assets?.length) return null;
  const a = r.assets[0];
  return validate({ uri: a.uri, name: a.name, mimeType: guessMime(a.name, a.mimeType), size: a.size });
}

/** Tira uma foto com a câmera do celular. */
export async function takePhoto(): Promise<PickedFile | null> {
  const perm = Platform.OS === 'web' ? { granted: true } : await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) throw Error('Permita o uso da câmera nas configurações do celular.');
  const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
  if (r.canceled || !r.assets?.length) return null;
  const a = r.assets[0];
  const name = a.fileName || `foto-${Date.now()}.jpg`;
  return validate({ uri: a.uri, name, mimeType: guessMime(name, a.mimeType || 'image/jpeg'), size: a.fileSize });
}

/** Escolhe uma imagem da galeria. */
export async function pickFromGallery(): Promise<PickedFile | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
  if (r.canceled || !r.assets?.length) return null;
  const a = r.assets[0];
  const name = a.fileName || `imagem-${Date.now()}.jpg`;
  return validate({ uri: a.uri, name, mimeType: guessMime(name, a.mimeType || 'image/jpeg'), size: a.fileSize });
}

// ---------- Navegador (prévia no computador) ----------
// Na web não há pasta do app: o arquivo vira data URI e fica salvo junto com os dados do navegador.
const isWeb = Platform.OS === 'web';
const WEB_MAX = 2 * 1024 * 1024;

async function webToDataUri(uri: string): Promise<string> {
  const blob = await (await fetch(uri)).blob();
  if (blob.size > WEB_MAX) throw Error('No navegador, use um arquivo fictício de até 2 MB.');
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function webOpen(uri: string) {
  const blob = await (await fetch(uri)).blob();
  const url = URL.createObjectURL(blob);
  globalThis.open?.(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function webDownload(fileName: string, content: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const a = document.createElement('a');
  a.href = url; a.download = fileName; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function docsDir() {
  const dir = new Directory(Paths.document, 'cuidai-arquivos');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

/** Copia o arquivo escolhido para a pasta permanente do app. */
export async function storeFile(f: PickedFile): Promise<StoredFile> {
  if (isWeb) return { fileName: f.name, fileUri: await webToDataUri(f.uri), mimeType: f.mimeType };
  const safeName = f.name.replace(/[^\w.\-]+/g, '_');
  const dest = new File(docsDir(), `${uid()}-${safeName}`);
  await new File(f.uri).copy(dest);
  return { fileName: f.name, fileUri: dest.uri, mimeType: f.mimeType };
}

export function deleteFiles(uris: string[]) {
  if (isWeb) return;
  for (const uri of uris) {
    try { const f = new File(uri); if (f.exists) f.delete(); } catch { /* arquivo já removido */ }
  }
}

export function clearAllFiles() {
  if (isWeb) return;
  try { const dir = new Directory(Paths.document, 'cuidai-arquivos'); if (dir.exists) dir.delete(); } catch { /* nada a apagar */ }
}

/** Abre o arquivo com o visualizador do sistema; se não houver, oferece compartilhar. */
export async function openFile(f: StoredFile, title?: string) {
  if (isWeb) { await webOpen(f.fileUri); return; }
  const file = new File(f.fileUri);
  if (!file.exists) throw Error('Arquivo não encontrado neste celular.');
  try {
    if (await file.canPreview({ mimeType: f.mimeType })) { await file.preview({ title, mimeType: f.mimeType }); return; }
  } catch { /* cai para o compartilhamento */ }
  if (!(await Sharing.isAvailableAsync())) throw Error('Este celular não permite abrir o arquivo.');
  await Sharing.shareAsync(file.uri, { mimeType: f.mimeType, dialogTitle: title || f.fileName });
}

/** Grava um texto (ex.: .ics) e abre o compartilhamento para importar no calendário. */
export async function shareText(fileName: string, content: string, mimeType: string) {
  if (isWeb) { webDownload(fileName, content, mimeType); return; }
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(content);
  if (!(await Sharing.isAvailableAsync())) throw Error('Este celular não permite compartilhar arquivos.');
  await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: 'Adicionar ao calendário', UTI: 'public.calendar-event' });
}
