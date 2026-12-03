import React from 'react';
import { CodingLanguage } from '@/types';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface Language {
  id: CodingLanguage;
  label: string;
  icon: string;
}

const LANGUAGES: Language[] = [
  { id: 'python', label: 'Python 3',  icon: '🐍' },
  { id: 'cpp',    label: 'C++',       icon: '⚡' },
  { id: 'c',      label: 'C',         icon: '🔧' },
  { id: 'java',   label: 'Java',      icon: '☕' },
];

interface LanguageSelectorProps {
  value: CodingLanguage;
  onChange: (lang: CodingLanguage) => void;
  disabled?: boolean;
  className?: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  value, onChange, disabled, className,
}) => {
  const current = LANGUAGES.find(l => l.id === value);

  return (
    <Select
      value={value}
      onValueChange={(v) => onChange(v as CodingLanguage)}
      disabled={disabled}
    >
      <SelectTrigger
        className={cn(
          'h-8 w-[130px] bg-muted/50 border-border text-xs font-medium gap-1.5',
          className,
        )}
      >
        <span className="text-base leading-none">{current?.icon}</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="bg-popover border border-border">
        {LANGUAGES.map(lang => (
          <SelectItem key={lang.id} value={lang.id} className="text-sm cursor-pointer">
            <div className="flex items-center gap-2">
              <span>{lang.icon}</span>
              <span>{lang.label}</span>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
