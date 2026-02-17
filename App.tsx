
import React, { useState, useCallback, useRef } from 'react';
import { 
  DndContext, 
  closestCenter, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  DragEndEvent 
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  rectSortingStrategy 
} from '@dnd-kit/sortable';
import { 
  FileImage, 
  Plus, 
  RefreshCcw, 
  Download, 
  Trash2, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Github
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { ImageItem, AppStatus } from './types';
import { SortableImage } from './components/SortableImage';

const App: React.FC = () => {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // DND Kit Sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newImages: ImageItem[] = Array.from(files).map((file: File) => ({
      id: Math.random().toString(36).substring(2, 9),
      url: URL.createObjectURL(file),
      file: file,
      name: file.name
    }));

    setImages(prev => [...prev, ...newImages]);
    setStatus(AppStatus.IDLE);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (id: string) => {
    setImages(prev => {
      const filtered = prev.filter(img => img.id !== id);
      const removed = prev.find(img => img.id === id);
      if (removed) URL.revokeObjectURL(removed.url);
      return filtered;
    });
  };

  const clearAll = () => {
    images.forEach(img => URL.revokeObjectURL(img.url));
    setImages([]);
    setStatus(AppStatus.IDLE);
  };

  const reloadPage = () => {
    window.location.reload();
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      setImages((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const generatePDF = async () => {
    if (images.length === 0) return;
    setStatus(AppStatus.PROCESSING);
    setErrorMessage(null);

    try {
      const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      for (let i = 0; i < images.length; i++) {
        const image = images[i];
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(image.file);
        });

        if (i > 0) {
          doc.addPage();
        }
        doc.addImage(base64Data, 'JPEG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
      }

      doc.save(`documento_${new Date().getTime()}.pdf`);
      setStatus(AppStatus.SUCCESS);
      setTimeout(() => setStatus(AppStatus.IDLE), 3000);
    } catch (err) {
      console.error(err);
      setStatus(AppStatus.ERROR);
      setErrorMessage('Erro ao gerar o PDF. Verifique suas imagens.');
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="bg-indigo-600 p-2 rounded-lg text-white shadow-indigo-200 shadow-lg">
                <FileImage size={24} />
              </div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
                Conversor para PDF
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={reloadPage}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                title="Atualizar site"
              >
                <RefreshCcw size={18} />
                <span className="hidden sm:inline">Atualizar Site</span>
              </button>
              <a 
                href="https://github.com" 
                target="_blank" 
                rel="noreferrer"
                className="p-2 text-slate-400 hover:text-slate-900 transition-colors"
              >
                <Github size={20} />
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        {/* Welcome Section / Hero */}
        {images.length === 0 && (
          <div className="text-center py-16 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="inline-flex items-center justify-center p-4 bg-indigo-50 rounded-full mb-6">
              <Plus className="text-indigo-600" size={32} />
            </div>
            <h2 className="text-3xl font-extrabold text-slate-900 mb-4">
              Crie documentos PDF a partir de suas fotos
            </h2>
            <p className="text-slate-600 max-w-lg mx-auto mb-8 text-lg">
              Adicione múltiplas imagens, organize-as na ordem correta e gere um arquivo PDF profissional em poucos cliques.
            </p>
            
            <label className="inline-flex items-center gap-2 px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-2xl shadow-xl shadow-indigo-200 transition-all transform hover:-translate-y-1 active:scale-95 cursor-pointer">
              <Plus size={20} />
              Selecionar Imagens
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                multiple
                accept="image/*"
                onChange={handleFileChange}
              />
            </label>
            <p className="mt-4 text-xs text-slate-400">Totalmente gratuito e processado localmente no seu navegador</p>
          </div>
        )}

        {/* Workspace */}
        {images.length > 0 && (
          <div className="space-y-6 animate-in fade-in duration-500">
            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="text-sm font-medium text-slate-600">
                  <span className="text-indigo-600 font-bold">{images.length}</span> fotos prontas
                </div>
                <button
                  onClick={clearAll}
                  className="flex items-center gap-1 text-xs font-semibold text-red-500 hover:text-red-600 transition-colors"
                >
                  <Trash2 size={14} />
                  Limpar lista
                </button>
              </div>

              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl transition-all cursor-pointer">
                  <Plus size={16} />
                  Adicionar mais
                  <input
                    type="file"
                    className="hidden"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                  />
                </label>
                
                <button
                  onClick={generatePDF}
                  disabled={status === AppStatus.PROCESSING}
                  className={`
                    flex items-center gap-2 px-6 py-2 rounded-xl text-white font-bold transition-all
                    ${status === AppStatus.PROCESSING 
                      ? 'bg-slate-400 cursor-not-allowed' 
                      : 'bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-100 transform active:scale-95'
                    }
                  `}
                >
                  {status === AppStatus.PROCESSING ? (
                    <Loader2 className="animate-spin" size={20} />
                  ) : (
                    <Download size={20} />
                  )}
                  {status === AppStatus.PROCESSING ? 'Convertendo...' : 'Baixar PDF'}
                </button>
              </div>
            </div>

            {/* Status Messages */}
            {status === AppStatus.ERROR && (
              <div className="flex items-center gap-3 p-4 bg-red-50 text-red-700 rounded-xl border border-red-100 animate-in bounce-in">
                <AlertCircle size={20} />
                <span className="text-sm font-medium">{errorMessage}</span>
              </div>
            )}

            {status === AppStatus.SUCCESS && (
              <div className="flex items-center gap-3 p-4 bg-green-50 text-green-700 rounded-xl border border-green-100 animate-in slide-in-from-top-2">
                <CheckCircle2 size={20} />
                <span className="text-sm font-medium">Conversão concluída! O download iniciará em instantes.</span>
              </div>
            )}

            {/* Grid Container */}
            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 min-h-[400px]">
              <div className="mb-4 flex items-center gap-2 text-slate-400 text-[10px] uppercase tracking-widest font-bold">
                <RefreshCcw size={12} className="opacity-60" />
                Dica: Arraste as fotos para mudar a ordem das páginas
              </div>
              
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={images.map(img => img.id)}
                  strategy={rectSortingStrategy}
                >
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {images.map((image) => (
                      <SortableImage
                        key={image.id}
                        image={image}
                        onRemove={removeImage}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            </div>
          </div>
        )}
      </main>

      {/* Floating Footer */}
      <footer className="fixed bottom-6 left-0 right-0 flex justify-center pointer-events-none">
        <div className="glass-panel px-6 py-3 rounded-full shadow-xl border border-white/50 pointer-events-auto flex items-center gap-4 text-xs font-medium text-slate-500">
          <span className="flex items-center gap-1.5"><CheckCircle2 size={14} className="text-indigo-500" /> Seguro & Privado</span>
          <div className="w-1 h-1 rounded-full bg-slate-300" />
          <span>Conversor para PDF © {new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
