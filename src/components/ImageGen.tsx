import React, { useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Image as ImageIcon, Wand2, Download, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const ImageGen: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim() || isLoading) return;
    setIsLoading(true);
    setImage(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: prompt }],
        },
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          setImage(`data:image/png;base64,${part.inlineData.data}`);
          break;
        }
      }
    } catch (error) {
      console.error("Image gen error:", error);
      alert("فشل إنشاء الصورة. يرجى التحقق من مفتاح API.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 p-6 space-y-6 overflow-y-auto text-right" dir="rtl">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto">
          <ImageIcon className="w-6 h-6 text-purple-600" />
        </div>
        <h2 className="text-xl font-bold text-slate-800">استوديو الصور الذكي</h2>
        <p className="text-sm text-slate-500">حول خيالك إلى لوحات فنية</p>
      </div>

      <div className="space-y-4">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="صف الصورة التي تريد إنشاؤها بالتفصيل..."
          className="w-full h-32 p-4 bg-white border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none shadow-sm text-right"
        />
        <button
          onClick={handleGenerate}
          disabled={isLoading || !prompt.trim()}
          className="w-full py-3 bg-purple-600 text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-purple-700 transition-colors disabled:opacity-50"
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              <Wand2 className="w-5 h-5" />
              إنشاء الصورة
            </>
          )}
        </button>
      </div>

      <AnimatePresence>
        {image && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative group rounded-2xl overflow-hidden shadow-xl border border-slate-200"
          >
            <img 
              src={image} 
              alt="Generated" 
              className="w-full aspect-square object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <a
                href={image}
                download="ai-image.png"
                className="p-3 bg-white rounded-full text-slate-800 hover:scale-110 transition-transform"
              >
                <Download className="w-6 h-6" />
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!image && !isLoading && (
        <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-2xl p-10 text-slate-400">
          <ImageIcon className="w-10 h-10 mb-2 opacity-20" />
          <p className="text-sm">ستظهر تحفتك الفنية هنا</p>
        </div>
      )}
    </div>
  );
};
