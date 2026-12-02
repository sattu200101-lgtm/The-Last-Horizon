import React from 'react';
import { DialogueChoice, DialogueNode } from '../game/types';

interface DialogueModalProps {
  node: DialogueNode;
  bondLevel?: number;
  onSelectChoice: (choice: DialogueChoice) => void;
  onAdvance: (nextId: string) => void;
  onClose: () => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  node,
  bondLevel,
  onSelectChoice,
  onAdvance,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between pointer-events-none">
      {/* Subtle cinematic top letterbox bar */}
      <div className="h-12 bg-black/85 border-b border-white/10 flex items-center justify-between px-6 pointer-events-auto">
        <span className="text-xs text-slate-300 tracking-wide">
          {node.speaker} · {node.speakerTitle}
        </span>
        {typeof bondLevel === 'number' && (
          <span className="text-xs font-mono tabular-nums text-amber-300">Bond Rank {bondLevel}</span>
        )}
      </div>

      {/* Bottom dialogue box */}
      <div className="bg-[#0a0e16]/95 border-t border-amber-300/25 px-6 py-6 md:px-14 pointer-events-auto">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-baseline justify-between mb-2">
            <h3 className="font-display text-lg font-semibold text-amber-200">{node.speaker}</h3>
            <span className="text-xs text-slate-400">{node.speakerTitle}</span>
          </div>
          <p className="text-sm md:text-base text-slate-100 leading-relaxed mb-5">{node.text}</p>

          {node.choices && node.choices.length > 0 ? (
            <div className="flex flex-col gap-2">
              {node.choices.map((ch, idx) => (
                <button
                  key={idx}
                  onClick={() => onSelectChoice(ch)}
                  className="text-left px-4 py-2.5 rounded-lg bg-white/5 hover:bg-amber-400/20 border border-white/10 hover:border-amber-300/50 text-sm text-amber-50 transition-colors cursor-pointer"
                >
                  {idx + 1}. {ch.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex justify-end">
              <button
                onClick={() => (node.nextNodeId ? onAdvance(node.nextNodeId) : onClose())}
                className="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
              >
                {node.nextNodeId ? 'Continue' : 'Close'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
