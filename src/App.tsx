/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  FileText, 
  Trash2, 
  Shuffle, 
  Download, 
  Plus, 
  Loader2,
  CheckCircle2,
  AlertCircle,
  Image as ImageIcon
} from 'lucide-react';
import { cn } from './lib/utils';
import { Question, Exam } from './types';
import { processImageToQuestion } from './services/gemini';
// @ts-ignore
import html2pdf from 'html2pdf.js';

export default function App() {
  const [files, setFiles] = useState<{ file: File; preview: string; id: string }[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [examTitle, setExamTitle] = useState("Đề thi trắc nghiệm mới");
  const [currentStep, setCurrentStep] = useState<'upload' | 'review' | 'export'>('upload');
  const [processingNote, setProcessingNote] = useState('');
  const [processingStats, setProcessingStats] = useState({ retries: 0, failed: 0 });

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files)
        .filter((file: File) => file.type.startsWith('image/'))
        .map((file: File) => ({
          file,
          preview: URL.createObjectURL(file),
          id: Math.random().toString(36).substring(7)
        }));
      setFiles(prev => [...prev, ...newFiles]);
    }
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const [processingProgress, setProcessingProgress] = useState({ current: 0, total: 0 });

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const getRateLimitWaitMs = (error: unknown): number | null => {
    const message = error instanceof Error ? error.message : String(error);
    if (!message.includes('429')) return null;

    const jsonStart = message.indexOf('{');
    if (jsonStart === -1) return 10000;

    try {
      const payload = JSON.parse(message.slice(jsonStart));
      const resetRaw = payload?.error?.metadata?.headers?.['X-RateLimit-Reset'];
      const resetNumeric = Number(resetRaw);
      if (!Number.isFinite(resetNumeric) || resetNumeric <= 0) return 10000;
      const resetMs = resetNumeric > 1_000_000_000_000 ? resetNumeric : resetNumeric * 1000;
      return Math.max(2000, Math.min(65000, resetMs - Date.now() + 500));
    } catch {
      return 10000;
    }
  };

  const processImages = async () => {
    if (files.length === 0) return;

    type QueueItem = {
      fileItem: { file: File; preview: string; id: string };
      index: number;
      retryCount: number;
    };

    const createPlaceholderQuestion = (fileItem: { preview: string; id: string }, message?: string): Question => ({
      id: fileItem.id,
      originalImage: fileItem.preview,
      questionText: message || "Lỗi: Không thể xử lý ảnh này. Vui lòng nhập thủ công.",
      options: [{ label: 'A', text: '' }, { label: 'B', text: '' }, { label: 'C', text: '' }, { label: 'D', text: '' }],
    });

    const toQuestion = (fileItem: { preview: string; id: string }, result: Partial<Question>): Question => ({
      id: fileItem.id,
      originalImage: fileItem.preview,
      questionText: result.questionText || "Không thể trích xuất nội dung",
      options: result.options || [],
      correctAnswers: result.correctAnswers || []
    });

    setIsProcessing(true);
    setProcessingProgress({ current: 0, total: files.length });
    setProcessingNote('Khởi tạo hàng đợi xử lý...');
    setProcessingStats({ retries: 0, failed: 0 });

    const processedQuestions: Array<Question | null> = new Array(files.length).fill(null);
    const MAX_RETRIES_PER_FILE = 2;
    let adaptiveBatchSize = 2;
    let stableCycles = 0;
    let completedCount = 0;
    let retryTotal = 0;
    let failedTotal = 0;

    try {
      const queue: QueueItem[] = files.map((fileItem, index) => ({ fileItem, index, retryCount: 0 }));

      while (queue.length > 0) {
        const batch = queue.splice(0, adaptiveBatchSize);
        const statusText = adaptiveBatchSize === 1
          ? `Đang xử lý tuần tự (${completedCount}/${files.length}) để tránh quá quota...`
          : `Đang xử lý song song nhẹ (${completedCount}/${files.length})...`;
        setProcessingNote(statusText);

        const batchResults = await Promise.all(batch.map(async (item) => {
          try {
            const base64 = await fileToBase64(item.fileItem.file);
            const result = await processImageToQuestion(base64, item.fileItem.file.type);
            return { type: 'success' as const, item, question: toQuestion(item.fileItem, result) };
          } catch (err) {
            console.error(`Error processing file ${item.fileItem.file.name}:`, err);
            const waitMs = getRateLimitWaitMs(err);
            if (waitMs && item.retryCount < MAX_RETRIES_PER_FILE) {
              return { type: 'retry' as const, item, waitMs };
            }

            return {
              type: 'failed' as const,
              item,
              question: createPlaceholderQuestion(item.fileItem)
            };
          }
        }));

        let sawRateLimit = false;
        let maxWaitMs = 0;

        for (const result of batchResults) {
          if (result.type === 'success' || result.type === 'failed') {
            processedQuestions[result.item.index] = result.question;
            completedCount += 1;
          } else {
            sawRateLimit = true;
            maxWaitMs = Math.max(maxWaitMs, result.waitMs);
            queue.push({
              ...result.item,
              retryCount: result.item.retryCount + 1
            });
            retryTotal += 1;
            setProcessingStats((prev) => ({ ...prev, retries: prev.retries + 1 }));
          }
        }

        const failedNow = batchResults.filter((result) => result.type === 'failed').length;
        if (failedNow > 0) {
          failedTotal += failedNow;
          setProcessingStats((prev) => ({ ...prev, failed: prev.failed + failedNow }));
        }

        setProcessingProgress({ current: completedCount, total: files.length });

        if (sawRateLimit) {
          adaptiveBatchSize = 1;
          stableCycles = 0;
          const waitMs = Math.max(3000, Math.min(65000, maxWaitMs || 10000));
          setProcessingNote(`Đang chờ quota reset ~${Math.ceil(waitMs / 1000)}s...`);
          await sleep(waitMs);
        } else {
          stableCycles += 1;
          if (adaptiveBatchSize === 1 && stableCycles >= 3) {
            adaptiveBatchSize = 2;
            stableCycles = 0;
          }
        }
      }

      const finalizedQuestions = processedQuestions.map((question, index) => {
        if (question) return question;
        return createPlaceholderQuestion(files[index], "Lỗi: Bỏ sót ảnh do ngắt quãng xử lý. Vui lòng nhập thủ công.");
      });

      setQuestions(finalizedQuestions);
      setCurrentStep('review');

      setProcessingStats({ retries: retryTotal, failed: failedTotal });

      if (failedTotal > 0) {
        alert(`Đã hoàn tất với ${failedTotal} ảnh lỗi. Bạn có thể chỉnh thủ công ở bước kiểm tra.`);
      }
    } catch (error) {
      console.error(error);
      alert("Có lỗi nghiêm trọng xảy ra. Vui lòng thử lại với số lượng ảnh ít hơn.");
    } finally {
      setProcessingNote('');
      setIsProcessing(false);
    }
  };

  const shuffleQuestions = () => {
    setQuestions(prev => [...prev].sort(() => Math.random() - 0.5));
  };

  const exportToPDF = async () => {
    const element = document.getElementById('exam-pdf-template');
    if (!element) return;

    const opt = {
      margin: [15, 15] as [number, number],
      filename: `${examTitle}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc: Document) => {
          const styles = clonedDoc.querySelectorAll('style, link[rel="stylesheet"]');
          styles.forEach((style) => style.remove());
        }
      },
      jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
    };

    try {
      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error('PDF export failed:', error);
      alert('Không thể xuất PDF lúc này. Vui lòng thử lại sau.');
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-5xl mx-auto">
      <header className="mb-12 text-center">
        <motion.h1 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-4xl font-bold tracking-tight text-zinc-900 mb-2"
        >
          AI Quiz Generator
        </motion.h1>
        <p className="text-zinc-500">Tạo đề thi trắc nghiệm từ hình ảnh chỉ trong vài giây</p>
      </header>

      {/* Stepper */}
      <div className="flex justify-center mb-12">
        <div className="flex items-center space-x-4">
          <StepItem active={currentStep === 'upload'} completed={currentStep !== 'upload'} label="Tải ảnh" icon={<Upload size={18} />} />
          <div className="w-12 h-px bg-zinc-200" />
          <StepItem active={currentStep === 'review'} completed={currentStep === 'export'} label="Kiểm tra" icon={<FileText size={18} />} />
          <div className="w-12 h-px bg-zinc-200" />
          <StepItem active={currentStep === 'export'} completed={false} label="Xuất bản" icon={<Download size={18} />} />
        </div>
      </div>

      <AnimatePresence mode="wait">
        {currentStep === 'upload' && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-8"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div 
                className="border-2 border-dashed border-zinc-300 rounded-3xl p-10 text-center hover:border-zinc-400 transition-colors cursor-pointer bg-white group"
                onClick={() => document.getElementById('file-upload')?.click()}
              >
                <input 
                  type="file" 
                  id="file-upload" 
                  multiple 
                  accept="image/*" 
                  className="hidden" 
                  onChange={onFileChange}
                />
                <div className="bg-zinc-100 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 text-zinc-600 group-hover:bg-zinc-200 transition-colors">
                  <Plus size={28} />
                </div>
                <h3 className="text-lg font-medium mb-1">Chọn hình ảnh</h3>
                <p className="text-zinc-500 text-sm">Chọn lẻ từng file ảnh</p>
              </div>

              <div 
                className="border-2 border-dashed border-zinc-300 rounded-3xl p-10 text-center hover:border-zinc-400 transition-colors cursor-pointer bg-white group"
                onClick={() => document.getElementById('folder-upload')?.click()}
              >
                <input 
                  type="file" 
                  id="folder-upload" 
                  // @ts-ignore
                  webkitdirectory=""
                  directory=""
                  multiple 
                  className="hidden" 
                  onChange={onFileChange}
                />
                <div className="bg-zinc-100 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-4 text-zinc-600 group-hover:bg-zinc-200 transition-colors">
                  <Upload size={28} />
                </div>
                <h3 className="text-lg font-medium mb-1">Chọn cả thư mục</h3>
                <p className="text-zinc-500 text-sm">Tải toàn bộ ảnh trong folder</p>
              </div>
            </div>

            {files.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {files.map((f) => (
                  <div key={f.id} className="relative group aspect-square rounded-xl overflow-hidden border border-zinc-200">
                    <img src={f.preview} alt="preview" className="w-full h-full object-cover" />
                    <button 
                      onClick={() => removeFile(f.id)}
                      className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-center pt-4">
              <button
                disabled={files.length === 0 || isProcessing}
                onClick={processImages}
                className={cn(
                  "px-8 py-3 rounded-full font-medium flex items-center space-x-2 transition-all",
                  files.length > 0 ? "bg-zinc-900 text-white hover:bg-zinc-800" : "bg-zinc-200 text-zinc-400 cursor-not-allowed"
                )}
              >
                {isProcessing ? (
                  <div className="flex flex-col items-center">
                    <div className="flex items-center space-x-2 mb-1">
                      <Loader2 className="animate-spin" size={20} />
                      <span>Đang xử lý: {processingProgress.current}/{processingProgress.total} câu</span>
                    </div>
                    <div className="w-48 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                      <motion.div 
                        className="h-full bg-zinc-900"
                        initial={{ width: 0 }}
                        animate={{ width: `${(processingProgress.current / processingProgress.total) * 100}%` }}
                      />
                    </div>
                    {processingNote && (
                      <span className="text-xs text-zinc-200 mt-2">{processingNote}</span>
                    )}
                    {(processingStats.retries > 0 || processingStats.failed > 0) && (
                      <span className="text-xs text-zinc-300 mt-1">
                        Retry: {processingStats.retries} • Lỗi: {processingStats.failed}
                      </span>
                    )}
                  </div>
                ) : (
                  <>
                    <span>Tiếp tục</span>
                    <Plus size={20} />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {currentStep === 'review' && (
          <motion.div
            key="review"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <div className="flex items-center justify-between mb-8">
              <input 
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                className="text-2xl font-bold bg-transparent border-b border-transparent hover:border-zinc-300 focus:border-zinc-900 focus:outline-none px-2 py-1 transition-all w-full max-w-md"
              />
              <div className="flex space-x-2">
                <button 
                  onClick={shuffleQuestions}
                  className="p-2 text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors"
                  title="Trộn câu hỏi"
                >
                  <Shuffle size={20} />
                </button>
                <button 
                  onClick={() => setCurrentStep('upload')}
                  className="px-4 py-2 text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors"
                >
                  Quay lại
                </button>
                <button 
                  onClick={() => setCurrentStep('export')}
                  className="px-6 py-2 bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors"
                >
                  Hoàn tất
                </button>
              </div>
            </div>

            <div className="space-y-6">
              {questions.map((q, idx) => (
                <div key={q.id} className="glass-card p-6 flex flex-col md:flex-row gap-6">
                  <div className="w-full md:w-1/3 aspect-video md:aspect-square rounded-xl overflow-hidden border border-zinc-100 bg-zinc-50">
                    <img src={q.originalImage} alt="original" className="w-full h-full object-contain" />
                  </div>
                  <div className="flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <span className="bg-zinc-100 text-zinc-600 text-xs font-bold px-2 py-1 rounded uppercase tracking-wider">Câu {idx + 1}</span>
                    </div>
                    <textarea 
                      value={q.questionText}
                      onChange={(e) => {
                        const newQs = [...questions];
                        newQs[idx].questionText = e.target.value;
                        setQuestions(newQs);
                      }}
                      className="w-full bg-transparent border-none focus:ring-0 text-lg font-medium p-0 resize-none"
                      rows={2}
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = q.correctAnswers?.includes(opt.label);
                        return (
                        <div 
                          key={optIdx} 
                          className={cn(
                            "flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer",
                            isSelected 
                              ? "bg-green-50 border-green-200 ring-1 ring-green-200" 
                              : "bg-zinc-50 border-zinc-100 hover:border-zinc-200"
                          )}
                          onClick={() => {
                            const newQs = [...questions];
                            const currentAnswers = newQs[idx].correctAnswers || [];
                            if (currentAnswers.includes(opt.label)) {
                              newQs[idx].correctAnswers = currentAnswers.filter(a => a !== opt.label);
                            } else {
                              newQs[idx].correctAnswers = [...currentAnswers, opt.label];
                            }
                            setQuestions(newQs);
                          }}
                        >
                          <span className={cn(
                            "font-bold w-6",
                            isSelected ? "text-green-600" : "text-zinc-400"
                          )}>{opt.label}</span>
                          <input 
                            value={opt.text}
                            onChange={(e) => {
                              e.stopPropagation();
                              const newQs = [...questions];
                              newQs[idx].options[optIdx].text = e.target.value;
                              setQuestions(newQs);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-transparent border-none focus:ring-0 p-0 w-full text-sm"
                          />
                          {isSelected && (
                            <CheckCircle2 size={16} className="text-green-500 shrink-0" />
                          )}
                        </div>
                      )})}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {currentStep === 'export' && (
          <motion.div
            key="export"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-12 space-y-8"
          >
            <div className="bg-green-50 text-green-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 size={40} />
            </div>
            <div>
              <h2 className="text-2xl font-bold mb-2">Đề thi đã sẵn sàng!</h2>
              <p className="text-zinc-500">Bạn đã hoàn thành việc tạo đề thi với {questions.length} câu hỏi.</p>
            </div>

            <div className="flex flex-col md:flex-row justify-center gap-4 max-w-md mx-auto">
              <button 
                onClick={exportToPDF}
                className="flex-1 bg-zinc-900 text-white px-8 py-4 rounded-2xl font-bold flex items-center justify-center space-x-2 hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-200"
              >
                <Download size={20} />
                <span>Tải PDF</span>
              </button>
              <button 
                onClick={() => setCurrentStep('review')}
                className="flex-1 bg-white border border-zinc-200 text-zinc-900 px-8 py-4 rounded-2xl font-bold hover:bg-zinc-50 transition-all"
              >
                Chỉnh sửa lại
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden PDF Template */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-10000px',
          top: 0,
          opacity: 0,
          pointerEvents: 'none'
        }}
      >
        <div id="exam-pdf-template" style={{ 
          backgroundColor: '#ffffff', 
          color: '#000000',
          padding: '32px',
          fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
          <h1 style={{
            fontSize: '30px',
            fontWeight: 'bold',
            textAlign: 'center',
            marginBottom: '48px',
            textTransform: 'uppercase'
          }}>{examTitle}</h1>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            {questions.map((q, idx) => (
              <div key={q.id} style={{ pageBreakInside: 'avoid', marginBottom: '24px' }}>
                <p style={{ fontWeight: 'bold', fontSize: '18px', marginBottom: '12px' }}>Câu {idx + 1}: {q.questionText}</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginLeft: '16px' }}>
                  {q.options.map((opt, optIdx) => (
                    <p key={optIdx} style={{ fontSize: '16px' }}>
                      <span style={{ fontWeight: 'bold', marginRight: '8px' }}>{opt.label}.</span>
                      {opt.text}
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="html2pdf__page-break"></div>
          
          <div style={{ marginTop: '48px' }}>
            <h2 style={{
              fontSize: '24px',
              fontWeight: 'bold',
              textAlign: 'center',
              marginBottom: '32px',
              textTransform: 'uppercase'
            }}>Bảng đáp án</h2>
            <div style={{
              display: 'grid', 
              gridTemplateColumns: 'repeat(5, 1fr)', 
              gap: '16px', 
              maxWidth: '512px',
              margin: '0 auto',
              padding: '24px',
              border: '1px solid #000000'
            }}>
              {questions.map((q, idx) => (
                <div key={idx} style={{ 
                  display: 'flex', 
                  alignItems: 'center',
                  justifyContent: 'center', 
                  paddingBottom: '8px',
                  borderBottom: '1px solid #d4d4d8'
                }}>
                  <span style={{ fontWeight: 'bold', marginRight: '8px' }}>{idx + 1}.</span>
                  <span style={{ fontSize: '18px' }}>{q.correctAnswers?.length ? q.correctAnswers.join(', ') : "---"}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepItem({ active, completed, label, icon }: { active: boolean; completed: boolean; label: string; icon: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center space-y-2">
      <div className={cn(
        "w-10 h-10 rounded-full flex items-center justify-center transition-all",
        active ? "bg-zinc-900 text-white ring-4 ring-zinc-100" : 
        completed ? "bg-green-500 text-white" : "bg-zinc-100 text-zinc-400"
      )}>
        {completed ? <CheckCircle2 size={18} /> : icon}
      </div>
      <span className={cn(
        "text-xs font-medium",
        active ? "text-zinc-900" : "text-zinc-400"
      )}>{label}</span>
    </div>
  );
}
