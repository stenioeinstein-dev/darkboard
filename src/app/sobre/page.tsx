import Link from 'next/link';
import { ArrowLeft, Sparkles, Code2, Heart } from 'lucide-react';

export default function SobrePage() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6 selection:bg-indigo-500/30 font-sans">
      <div className="max-w-xl w-full">
        {/* Voltar */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-zinc-400 hover:text-white transition-colors mb-8 group"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-medium tracking-wide">Voltar para a lousa</span>
        </Link>

        {/* Card Principal */}
        <div className="bg-zinc-900/50 border border-zinc-800/80 backdrop-blur-md rounded-3xl p-8 sm:p-10 shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)] relative overflow-hidden">

          {/* Efeitos de Fundo Blur */}
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-8">
            {/* Header */}
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-br from-zinc-100 to-zinc-400 bg-clip-text text-transparent mb-3">
                Sobre o Projeto
              </h1>
              <p className="text-zinc-400 text-lg leading-relaxed">
                Este é um aplicativo moderno e interativo de quadro branco, projetado com foco em performance, estilo e fluidez.
              </p>
            </div>

            {/* Desenvolvedor */}
            <div className="flex items-start gap-4 p-5 rounded-2xl bg-zinc-800/40 border border-zinc-700/50 shadow-inner group hover:bg-zinc-800/60 transition-all duration-300">
              <div className="p-3 rounded-xl bg-indigo-500/20 text-indigo-400 group-hover:bg-indigo-500/30 group-hover:scale-105 transition-all">
                <Code2 size={24} />
              </div>
              <div>
                <h2 className="text-sm font-medium text-zinc-400 mb-1 uppercase tracking-wider text-[11px]">Desenvolvido por</h2>
                <a
                  href="https://stenioeinsteindev.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xl font-semibold text-white hover:text-indigo-400 transition-colors underline decoration-indigo-500/30 underline-offset-4"
                >
                  Stênio Einstein
                </a>
              </div>
            </div>

            {/* Vibes */}
            <div className="flex items-start gap-4 p-5 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/20 shadow-inner group hover:border-indigo-500/40 transition-all duration-300">
              <div className="p-3 rounded-xl bg-purple-500/20 text-purple-400 shrink-0 group-hover:rotate-12 group-hover:scale-110 transition-all">
                <Sparkles size={24} />
              </div>
              <div>
                <h2 className="text-sm font-medium text-purple-300 mb-2 uppercase tracking-wider text-[11px]">Bastidores Criativos</h2>
                <p className="text-zinc-300 leading-relaxed font-medium">
                  É importante destacar que, para garantir o máximo de estilo, animações impecáveis e uma experiência de uso premium, algumas funcionalidades foram cuidadosamente{' '}
                  <span className="text-indigo-300 font-bold bg-indigo-500/20 px-2 py-0.5 rounded-md border border-indigo-500/30">
                    vibecodadas
                  </span> 🪄✨
                </p>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
